"""Lays the narrator over the coded sound of "My Day, explained".

  python3 my-day/voice.py            reads out/myday-voice/*.mp3, writes public/myday/sound-voice.wav

The voice is seven made clips, one per scene (my-day/SCRIPT.md, "The narrator"): bought, so they
stay in out/ and are never in the repo. Each clip is cut into its sentences at the pauses, and a
sentence can be given its own start (seconds into its scene) so the words meet the picture.
The music drops to make room while he speaks. Needs numpy, and ffmpeg to read the clips.
"""
import subprocess, re, wave, os
import numpy as np
SR, FPS = 44100, 30
SCENES = dict(title=140, sign=380, shot=760, alerts=500, calendar=500, privacy=330, end=240)   # src/MyDay.tsx
# For each clip: its scene, then where each sentence starts. None = straight after the one before.
CUES = {
    '0title': ('title', [1.1, None],
        'This is My Day. Your cases, on your own phone.'),
    '1sign': ('sign', [1.0, 6.3],
        'The sign on top counts down to your next case, with the unit, the place and the provider. Under it is your whole day, with a warning when back-to-back cases are in different buildings.'),
    '2shot': ('shot', [0.9, 4.0, None, 7.5, 11.6, 14.4],
        "To set it up, send a screenshot of your assignment email. Your phone reads the picture by itself. It goes to no server, and no A.I. Patient names, record numbers and birth dates are left out. The provider's name is kept. You check each case, tap save, and your day is in."),
    '3alerts': ('alerts', [0.8, 2.4, 7.6, None],
        "Then it keeps you on time. Each morning, your day is on your Lock Screen. Before every case you get an alert, five to thirty minutes ahead, even with the Hub closed. Alerts are sealed on your phone, so the server can't read them."),
    '4calendar': ('calendar', [0.8, 3.5, 5.9, 9.4],
        "Want it in your calendar? Tap Subscribe, once. Your cases appear in your phone's Calendar. And when you add, move or delete a case in the Hub, the calendar follows by itself."),
    '5privacy': ('privacy', [1.3, None, None],
        "Sign in with your email, and your day follows you to every phone you use. Teammates never see it. And no patient information, ever."),
    '6end': ('end', [1.1, None, None],
        "My Day. It's on Home, and under More. Your own reminders, not the official H M H schedule."),
}
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, '..', 'out', 'myday-voice')
bedf = os.path.join(here, '..', 'public', 'myday', 'sound.wav')
out = os.path.join(here, '..', 'public', 'myday', 'sound-voice.wav')
w = wave.open(bedf); bed = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').reshape(-1, 2).astype(np.float64) / 32768; w.close()
voice = np.zeros(len(bed))
starts, t = {}, 0
for k, n in SCENES.items(): starts[k] = t / FPS; t += n

def sentences(x, text):
    """Cut the clip into the line's sentences: each cut is the pause nearest to where that sentence
    should end if he spoke every letter at the same speed."""
    win = int(0.02 * SR); rms = np.sqrt(np.convolve(x * x, np.ones(win) / win, 'same')); quiet = rms < 0.012
    said = np.nonzero(~quiet)[0]; first, last = said[0], said[-1]
    gaps, i = [], first
    while i < last:
        if quiet[i]:
            j = i
            while j < last and quiet[j]: j += 1
            if j - i > 0.12 * SR: gaps.append((i + j) // 2)
            i = j
        else: i += 1
    parts = re.findall(r'[^.?!]+[.?!]+', text.replace('A.I.', 'AI.')); total = sum(len(p) for p in parts); edges, done = [0], 0
    for p in parts[:-1]:
        done += len(p); want = first + (last - first) * done / total
        if not gaps: return None
        edges.append(min(gaps, key=lambda g: abs(g - want)))
    edges.append(len(x))
    return [x[edges[n]:edges[n + 1]] for n in range(len(parts))] if edges == sorted(set(edges)) else None

for clip, (scene, cues, text) in CUES.items():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(src, clip + '.mp3'), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    x = np.frombuffer(raw, dtype='<i2').astype(np.float64) / 32768
    x /= max(1e-6, np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2))) / 0.11        # every clip at the same loudness
    parts = sentences(x, text)
    if parts is None or len(parts) != len(cues): print(clip, ': pauses not found, played whole'); parts, cues = [x], [cues[0]]
    at = 0
    for p, c in zip(parts, cues):
        lead = np.argmax(np.abs(p) > 0.02) if c is not None else 0        # a set start means the first word, not its breath
        p = p[max(0, lead - int(0.03 * SR)):]
        if c is not None:
            if starts[scene] + c < at - 0.05: print(clip, f': the sentence at {c}s starts {at - starts[scene] - c:.2f}s late, the one before is still going')
            at = max(at, starts[scene] + c)
        i = int(at * SR); n = min(len(p), len(voice) - i); voice[i:i + n] += p[:n]
        print(f'{clip:10s} {at - starts[scene]:6.2f}s to {at - starts[scene] + len(p) / SR:6.2f}s of {SCENES[scene] / FPS:.1f}s'); at += len(p) / SR
# The music steps down under the voice and comes back in the gaps.
win = int(0.35 * SR); env = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(win) / win, 'same'); env = np.convolve(np.clip(env * 4, 0, 1), np.ones(win) / win, 'same')
mix = bed * (0.62 - 0.36 * env)[:, None] + voice[:, None]
mix = np.tanh(mix * 1.05) / np.tanh(1.05)
w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
print(out, 'peak', round(float(np.abs(mix).max()), 3))
