# How loud each made sound comes out next to the coded sound it stands in for.
# sound.ts can't be heard where it is made, so its levels are read: for each
# effect this writes the short cut's sound twice with that effect alone
# (BETWEEN_ONLY), once coded and once made (BETWEEN_SFX), and at every place a
# made sound played it compares the loudest twentieth of a second of the two.
# Three ways: everything; what is above 150 Hz (a laptop's speakers); and what is
# above 400 Hz (about where a phone's speaker starts). "x1.4" means the made one would have to be 1.4 times louder to match
# (as sound.ts has it now: its TRIM already counted). The metal hit and the
# floodlights have no twin, so they are measured against the coded hit.
#
#   python3 between-assignments/sfx-levels.py out/sfx [effect ...]     (from promo/)
import os, subprocess, sys, tempfile, wave
from statistics import median
import numpy as np

SR = 48000
sfx = os.path.abspath(sys.argv[1])
effects = sys.argv[2:] or ['boom', 'slam', 'lights', 'braam', 'whoosh', 'crash', 'sparkle', 'beat', 'popper', 'shutter', 'climb', 'buzz', 'firework']
tmp = tempfile.mkdtemp()
subprocess.run(['npx', 'esbuild', 'src/between/sound.ts', '--bundle', '--platform=node', '--format=cjs', '--outfile=out/sound.cjs', '--log-level=warning'], check=True)

# the two with no coded twin are set against the coded hit, at the same places
AGAINST = {'slam': 'boom', 'lights': 'boom'}

def write(effect, made):
    path = os.path.join(tmp, f'{effect}-{"made" if made else "coded"}.wav')
    env = {**os.environ, 'BETWEEN_CUT': '60', 'BETWEEN_ONLY': effect if made else AGAINST.get(effect, effect), 'BETWEEN_CALLS': '1'}
    if made: env['BETWEEN_SFX'] = sfx
    else: env.pop('BETWEEN_SFX', None)
    # a quarter of the level, so the limiter at the end never touches one effect by itself
    r = subprocess.run(['node', 'out/sound.cjs', path, '0.25'], env=env, capture_output=True, text=True, check=True)
    plays = [l.split('\t')[1:] for l in r.stderr.splitlines() if l.startswith('play\t')]
    with wave.open(path) as w: x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').reshape(-1, 2).astype(np.float64) / 32768
    return x, plays

def above(x, hz):
    f = np.fft.rfft(x, axis=0); k = np.fft.rfftfreq(len(x), 1 / SR)
    f *= np.clip((k - hz * 0.7) / (hz * 0.6), 0, 1)[:, None]
    return np.fft.irfft(f, n=len(x), axis=0)

def loudest(x, a, b):
    a = max(0, a - SR // 10); b = min(len(x), b + SR // 10); w = SR // 20
    e = (x[a:b] ** 2).sum(axis=1); c = np.concatenate([[0], np.cumsum(e)])
    if b - a <= w: return np.sqrt(c[-1] / max(1, 2 * (b - a)))
    return np.sqrt((c[w:] - c[:-w]).max() / (2 * w))

db = lambda v: 20 * np.log10(max(v, 1e-9))
for effect in effects:
    coded, _ = write(effect, False); made, plays = write(effect, True)
    if not plays: print(f'{effect}: no made sound played'); continue
    hc, hm = above(coded, 150), above(made, 150)
    pc, pm = above(coded, 400), above(made, 400)
    by = {}
    for _, name, a, b in plays: by.setdefault(name, []).append((int(a), int(b)))
    for name, spots in by.items():
        full = [loudest(coded, a, b) / max(loudest(made, a, b), 1e-9) for a, b in spots]
        laptop = [loudest(hc, a, b) / max(loudest(hm, a, b), 1e-9) for a, b in spots]
        phone = [loudest(pc, a, b) / max(loudest(pm, a, b), 1e-9) for a, b in spots]
        lvl = median(db(loudest(made, a, b)) for a, b in spots)
        r = lambda v: f'x{median(v):5.2f} ({min(v):.2f}-{max(v):.2f})'
        print(f'{effect:9s} {name:10s} {len(spots):3d} places  made at {lvl:6.1f} dB  match: all {r(full)}  over 150 Hz {r(laptop)}  over 400 Hz {r(phone)}', flush=True)
