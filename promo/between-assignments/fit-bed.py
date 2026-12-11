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
  node out/sound.cjs public/between/sound.wav 1 out/bed.wav 1 544

(the last two: how loud the bed is, and the frame it comes in at, here the
Hub's "No."; the music written in sound.ts plays until then).

A track seldom has the video's shape as well as its beat. --cut lays it out
in pieces, bar by bar: which of its bars play from which frame, a bar repeated
where the video needs longer, a weak ending left out. See --help.

It does not guess where the drop is: it takes the beat nearest --drop-at
(39.87 seconds, where the plan asks for it) and prints what the low end does on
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
    ap.add_argument('--fly', type=int, default=1688, help='the frame the flight begins (T.fly in timeline.ts)')
    ap.add_argument('--drop-frame', type=int, help='the frame the drop goes on (default: --fly)')
    ap.add_argument('--drop-at', type=float, default=39.87, help='about where the drop is in the track, in seconds (default: where the plan asks for it). The beat nearest this is used.')
    ap.add_argument('--frames', type=int, default=2441, help='the length of the video, in frames')
    ap.add_argument('--level', type=float, default=0.08, help='how loud the drop should be in the file (root mean square)')
    ap.add_argument('--gain', type=float, help='do not measure the drop: multiply the track by this. For a second cut of the same video, give it the gain the first one printed, so the music is as loud in both.')
    ap.add_argument('--wide', action='store_true', help='look for the tempo up to 12%% away from 138.46 instead of 6%%')
    ap.add_argument('--cut', help='lay the track out in pieces instead of straight through: "544:0-6,908:6-16~,1688:23-26". Each piece is the video frame it starts on, then which of the track\'s own bars it plays (counted from 0). A ~ after a piece joins it to the one before with a slow crossfade (a held sound repeated); without it a join is a quick one just ahead of the bar line, and no join at all where the track simply carries on.')
    ap.add_argument('--drop-bar', type=int, default=23, help='which bar of the track the drop is on, its first being 0 (for --cut)')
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
    pad = np.concatenate([np.zeros((16, 2)), x, np.zeros((16, 2))])

    def read(pos):
        i0 = np.floor(pos).astype(np.int64)
        frac = pos - i0
        got = np.zeros((len(pos), 2))
        ok = (i0 >= 0) & (i0 < len(x))
        for k in range(-7, 9):
            dist = k - frac
            wgt = np.sinc(dist) * (0.5 + 0.5 * np.cos(np.pi * np.clip(dist / 8, -1, 1)))
            got += pad[np.clip(i0 + k + 16, 0, len(pad) - 1)] * (wgt * ok)[:, None]
        return got

    if not args.cut:
        out = read((drop + (np.arange(n_out) / SR - drop_frame / FPS) * speed) * SR)
        start = drop_frame - drop / speed * FPS
        print(f'  the track starts at frame {start:.1f} and ends at frame {start + seconds / speed * FPS:.1f} of {args.frames}')
    else:
        # In pieces. A bar of the track is four of its beats; played at `speed` that is four of the video's, 52 frames.
        bar_s, bar_frames = 4 * period_ms / 1000, 4 * BEAT_FRAMES
        pieces = []
        for item in args.cut.split(','):
            frame, _, bars = item.strip().rstrip('~').partition(':')
            first, _, last = bars.partition('-')
            first = int(first); last = int(last or first)
            pieces.append({'frame': int(frame), 'first': first, 'last': last, 'soft': item.strip().endswith('~'),
                           'end': int(frame) + (last - first + 1) * bar_frames})
        out = np.zeros((n_out, 2))
        HARD, SOFT, EDGE = 0.016, 0.2, 0.01           # seconds: a quick join, a slow one, and the fade at a loose end
        for j, p in enumerate(pieces):
            before = pieces[j - 1] if j else None
            after = pieces[j + 1] if j + 1 < len(pieces) else None
            if before and p['frame'] < before['end']:
                sys.exit(f"--cut: the piece at frame {p['frame']} starts before the one ahead of it ends (frame {before['end']})")
            t0, t1 = p['frame'] / FPS, p['end'] / FPS
            # how it comes in, and how it goes out: (from, to) in video seconds, or None where the track just carries on
            carries = lambda q, r: q is not None and r is not None and q['end'] == r['frame'] and q['last'] + 1 == r['first']
            touches = lambda q, r: q is not None and r is not None and q['end'] == r['frame']
            if carries(before, p): fade_in = None
            elif touches(before, p): fade_in = (t0 - SOFT / 2, t0 + SOFT / 2) if p['soft'] else (t0 - HARD, t0)
            else: fade_in = (t0, t0 + EDGE)
            if carries(p, after): fade_out = None
            elif touches(p, after): fade_out = (t1 - SOFT / 2, t1 + SOFT / 2) if after['soft'] else (t1 - HARD, t1)
            else: fade_out = (t1 - EDGE, t1)
            a = int(round((fade_in[0] if fade_in else t0) * SR)); b = int(round((fade_out[1] if fade_out else t1) * SR))
            a, b = max(0, a), min(n_out, b)
            t = np.arange(a, b) / SR
            got = read((drop + (p['first'] - args.drop_bar) * bar_s + (t - t0) * speed) * SR)
            gain = np.ones(len(t))
            if fade_in: gain *= np.sin(np.pi / 2 * np.clip((t - fade_in[0]) / (fade_in[1] - fade_in[0]), 0, 1))
            if fade_out: gain *= np.cos(np.pi / 2 * np.clip((t - fade_out[0]) / (fade_out[1] - fade_out[0]), 0, 1))
            out[a:b] += got * gain[:, None]
            how = 'carries on' if fade_in is None else ('slow join' if p['soft'] and touches(before, p) else 'quick join' if touches(before, p) else 'comes in')
            src = drop + (p['first'] - args.drop_bar) * bar_s
            print(f"  frames {p['frame']:5d} to {p['end']:5d}: bars {p['first']} to {p['last']} of the track ({src:6.2f} s to {src + (p['last'] - p['first'] + 1) * bar_s:6.2f} s), {how}")

    # 5. level: the drop at the loudness the mix expects
    a, b = int(drop_frame / FPS * SR), int(min(args.frames, drop_frame + 32 * BEAT_FRAMES) / FPS * SR)
    rms = np.sqrt((out[a:b] ** 2).mean())
    gain = args.gain if args.gain is not None else args.level / (rms + 1e-9)
    out *= gain
    if args.gain is not None:
        print(f'  level: gain {gain:.4f}, as asked; peak {20 * np.log10(np.abs(out).max() + 1e-9):.1f} dB')
    else:
        print(f'  level: the drop was {20 * np.log10(rms + 1e-9):.1f} dB, now {20 * np.log10(args.level):.1f} dB (gain {gain:.4f}); peak {20 * np.log10(np.abs(out).max() + 1e-9):.1f} dB')

    w = wave.open(args.out, 'wb')
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
    w.close()
    print(f'{args.out}: written, {n_out / SR:.2f} s')


if __name__ == '__main__':
    main()
