#!/usr/bin/env python3
"""Cuts a music track to the beat of "Between assignments".

The video's music runs at one beat every 13 frames (138.46 beats a minute),
and its big moments sit on bar lines (timeline.ts). A track made somewhere
else is never exactly that, so this:

  1. measures the track's own tempo and where its beats fall,
  2. takes the beat its drop is on,
  3. plays it a hair faster or slower so one beat is exactly 13 frames, and
     slides it so the drop lands on the frame the flight begins,
  4. writes a 48 kHz WAV that starts on the video's first frame, at a level
     the mix expects. sound.ts takes that file as its music bed.

  python3 between-assignments/fit-bed.py track.mp3 out/bed.wav
  node out/sound.cjs public/between/sound.wav 1 out/bed.wav

It does not guess where the drop is: it takes the beat nearest --drop-at
(40 seconds, where the plan asks for it) and prints what the low end does on
the beats either side, so a wrong one shows and --drop-at can move it.

Needs numpy, and ffmpeg on the path to read anything that is not a WAV.
Speeding a track up or down this way moves its pitch with it: 1% is a sixth
of a semitone. Past 2% the script says so and stops, because by then it can
be heard.
"""
import argparse
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 48000
FPS = 30
BEAT_FRAMES = 13
BEAT = BEAT_FRAMES / FPS                    # seconds


def load(path):
    """Any sound file as float samples, 48 kHz, two channels."""
    def plain(p):
        try:
            with wave.open(p) as w:
                return (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (SR, 2, 2)
        except (wave.Error, EOFError):
            return False
    tmp = None
    if not plain(path):
        tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False).name
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', tmp], check=True)
    with wave.open(tmp or path) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    if tmp:
        os.unlink(tmp)
    return a.reshape(-1, 2)


def listen(mono):
    """Where notes and drum hits start, one value a millisecond: in the low end alone, and over all pitches.
    Also how loud the low end is."""
    spec = np.fft.rfft(mono)
    freq = np.fft.rfftfreq(len(mono), 1 / SR)
    starts, low_energy = [], None
    for lo, hi in ((30, 170), (170, 700), (700, 3000), (3000, 12000)):
        band = np.fft.irfft(spec * np.clip((freq - lo * 0.85) / (lo * 0.15), 0, 1) * np.clip((hi * 1.2 - freq) / (hi * 0.2), 0, 1), len(mono))
        energy = np.convolve(band * band, np.ones(240) / 240, 'same')[::48]          # smoothed over 5 ms
        level = np.log(energy + 1e-4 * energy.max() + 1e-12)
        rise = np.maximum(0, np.concatenate([[0, 0], level[4:] - level[:-4], [0, 0]]))
        starts.append(np.convolve(rise, np.hanning(9) / np.hanning(9).sum(), 'same'))
        if low_energy is None:
            low_energy = energy
    return starts[0], sum(starts), low_energy


def tempo_of(env, target, span):
    """The beat's length, in milliseconds: the gap at which `env` best repeats, counting 24 beats on."""
    e = env - env.mean()
    n = 1 << int(np.ceil(np.log2(2 * len(e))))
    acf = np.fft.irfft(np.abs(np.fft.rfft(e, n)) ** 2)[:len(e)]
    acf /= acf[0] + 1e-12
    grid = np.arange(target * (1 - span), target * (1 + span), 0.005)
    reach = min(24, int(0.6 * len(e) / (60000 / grid.min())))
    score = []
    for bpm in grid:
        lag = 60000 / bpm * np.arange(1, reach + 1)
        i = np.floor(lag).astype(int)
        score.append((acf[i] * (1 - (lag - i)) + acf[i + 1] * (lag - i)).sum())
    score = np.array(score)
    k = int(score.argmax())
    return 60000 / grid[k], score[k] / (np.median(np.abs(score)) + 1e-12)


def fold(env, start_ms, period_ms, beats):
    """`env` over a run of beats laid on top of each other: one beat long, a value a millisecond."""
    n = int(round(period_ms))
    out = np.zeros(n)
    for k in range(beats):
        a = start_ms + k * period_ms
        pos = a + np.arange(n) * (period_ms / n)
        i = np.floor(pos).astype(int)
        if i[0] < 0 or i[-1] + 1 >= len(env):
            continue
        out += env[i] * (1 - (pos - i)) + env[i + 1] * (pos - i)
    return np.convolve(np.concatenate([out[-6:], out, out[:6]]), np.hanning(13) / np.hanning(13).sum(), 'same')[6:-6]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('track')
    ap.add_argument('out')
    ap.add_argument('--fly', type=int, default=1220, help='the frame the flight begins (T.fly in timeline.ts)')
    ap.add_argument('--drop-frame', type=int, help='the frame the drop goes on (default: --fly)')
    ap.add_argument('--drop-at', type=float, default=40.0, help='about where the drop is in the track, in seconds (default: where the plan asks for it). The beat nearest this is used.')
    ap.add_argument('--frames', type=int, default=1960, help='the length of the video, in frames')
    ap.add_argument('--level', type=float, default=0.08, help='how loud the drop should be in the file (root mean square)')
    ap.add_argument('--wide', action='store_true', help='look for the tempo up to 12%% away from 138.46 instead of 6%%')
    args = ap.parse_args()
    drop_frame = args.drop_frame if args.drop_frame is not None else args.fly

    x = load(args.track)
    low, every, low_energy = listen(x.mean(axis=1))
    seconds = len(x) / SR
    print(f'{args.track}: {seconds:.2f} s')

    # 1. the tempo, from the 14 seconds after the drop: that is where the beat is plainest, and where it has to be exact
    target = 60 / BEAT
    a, b = int(max(0, args.drop_at) * 1000), int(min(seconds, args.drop_at + 14) * 1000)
    period_ms, clear = tempo_of(every[a:b], target, 0.12 if args.wide else 0.06)
    bpm = 60000 / period_ms
    speed = target / bpm                       # how fast the track is played so that a beat is 13 frames
    print(f'tempo {bpm:.3f} beats a minute (the video wants {target:.3f}); {clear:.1f} times clearer than the other tempos tried (under 3 is a guess)')
    print(f'  so it is played at {speed:.5f} of its speed; its pitch moves {1200 * np.log2(speed):+.1f} cents')
    if abs(speed - 1) > 0.02:
        sys.exit('That is more than 2% away: the pitch change would be heard. Ask for the music again at the right tempo, or stretch it with a tool that keeps the pitch.')

    # 2. where in each beat the hits fall: the low end's (the kick) if it is plain, or else everything's
    beats = int((b - a) / period_ms) - 1
    shape_low, shape_all = fold(low, a, period_ms, beats), fold(every, a, period_ms, beats)
    plain = shape_low.max() / (np.median(shape_low) + 1e-9)
    shape = shape_low if plain > 4 else shape_all
    k = int(shape.argmax())
    y0, y1, y2 = shape[k - 1], shape[k], shape[(k + 1) % len(shape)]
    peak = (k + 0.5 * (y0 - y2) / (y0 - 2 * y1 + y2 - 1e-12)) * period_ms / len(shape)
    other = int(shape_all.argmax()) * period_ms / len(shape_all)
    print(f'  the beat: from {"the low end" if plain > 4 else "all the hits"} ({plain:.1f} times its background); the other reading is {((other - peak + period_ms / 2) % period_ms) - period_ms / 2:+.0f} ms from it')
    grid0 = (a + peak) / 1000                  # one beat's time in the track
    n = round((args.drop_at - grid0) / (period_ms / 1000))
    drop = grid0 + n * period_ms / 1000
    print(f'  drop: the beat at {drop:.3f} s in the track (looked for near {args.drop_at:.2f} s)')

    # what the low end does on the beats round it, so a person can see where it comes in
    cells = []
    top = max(low_energy[int((drop + j * period_ms / 1000) * 1000):int((drop + (j + 1) * period_ms / 1000) * 1000)].mean() for j in range(-8, 8))
    for j in range(-8, 8):
        e = low_energy[int((drop + j * period_ms / 1000) * 1000):int((drop + (j + 1) * period_ms / 1000) * 1000)].mean() / (top + 1e-12)
        cells.append(('|' if j == 0 else '') + ' .:-=+*#%@'[min(9, int(e * 9.99))])
    print('  the low end, a beat at a time, eight before the drop and eight from it: ' + ''.join(cells) + '   (--drop-at moves it)')

    # how well the beat holds over the whole track: where the hits fall, eight beats at a time, against this grid
    worst, marks, first = 0.0, [], drop - int(drop / (period_ms / 1000)) * period_ms / 1000
    for j in range(int((seconds - first) / (period_ms / 1000) / 8)):
        start = (first + 8 * j * period_ms / 1000) * 1000
        sh = fold(low if plain > 4 else every, start - period_ms / 2, period_ms, 8)
        if sh.max() < 0.25 * shape.max() * 8 / beats:
            marks.append('.')
            continue
        off = (int(sh.argmax()) * period_ms / len(sh)) - period_ms / 2
        worst = max(worst, abs(off)) if abs(start / 1000 - drop) < 15 else worst
        marks.append(f'{off:+.0f}')
        if abs(start / 1000 - drop) < 0.01:
            marks[-1] = '[' + marks[-1] + ']'
    print('  hits against the grid, ms, eight beats at a time (a dot: too quiet to say; brackets: the drop): ' + ' '.join(marks))
    if worst > 25:
        print(f'  NOTE: within 15 s of the drop the beat is up to {worst:.0f} ms off this grid.')

    # 4. the fitted track: video time -> track time, read with a 16-point windowed sinc
    n_out = int(args.frames / FPS * SR)
    pos = (drop + (np.arange(n_out) / SR - drop_frame / FPS) * speed) * SR
    i0 = np.floor(pos).astype(np.int64)
    frac = pos - i0
    out = np.zeros((n_out, 2))
    pad = np.concatenate([np.zeros((16, 2)), x, np.zeros((16, 2))])
    ok = (i0 >= 0) & (i0 < len(x))
    for k in range(-7, 9):
        dist = k - frac
        wgt = np.sinc(dist) * (0.5 + 0.5 * np.cos(np.pi * np.clip(dist / 8, -1, 1)))
        out += pad[np.clip(i0 + k + 16, 0, len(pad) - 1)] * (wgt * ok)[:, None]
    start = drop_frame - drop / speed * FPS
    print(f'  the track starts at frame {start:.1f} and ends at frame {start + seconds / speed * FPS:.1f} of {args.frames}')

    # 5. level: the drop at the loudness the mix expects
    a, b = int(drop_frame / FPS * SR), int(min(args.frames, drop_frame + 32 * BEAT_FRAMES) / FPS * SR)
    rms = np.sqrt((out[a:b] ** 2).mean())
    gain = args.level / (rms + 1e-9)
    out *= gain
    print(f'  level: the drop was {20 * np.log10(rms + 1e-9):.1f} dB, now {20 * np.log10(args.level):.1f} dB (gain {gain:.3f}); peak {20 * np.log10(np.abs(out).max() + 1e-9):.1f} dB')

    w = wave.open(args.out, 'wb')
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
    w.close()
    print(f'{args.out}: written, {n_out / SR:.2f} s')


if __name__ == '__main__':
    main()
