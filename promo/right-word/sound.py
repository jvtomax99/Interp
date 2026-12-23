"""The sound, made from nothing: rain, the room, the buzz, a click per tile, the word going through, a chord. python3 sound.py out.wav
Times come from scene.py's own frame numbers (24 a second)."""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, T = 48000, 14.0; N = int(SR*T); rng = np.random.default_rng(4); t = np.arange(N)/SR; F = lambda f: (f-1)/24
bp = lambda x, lo, hi, o=2: sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x); lp = lambda x, f, o=2: sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))
def put(s, at, pan=0., g=1., w=.35):
    i = int(at*SR); s = s[:max(0, N-i)]; a = (pan+1)*np.pi/4; st = np.stack([s*np.cos(a), s*np.sin(a)], 1)*g; dry[i:i+len(s)] += st; wet[i:i+len(s)] += st*w
def tone(f, d, a=.005, r=None, parts=((1, 1),), vib=0):
    n = int(d*SR); x = np.arange(n)/SR; s = sum(g*np.sin(2*np.pi*f*k*x+vib*np.sin(2*np.pi*4.6*x)) for k, g in parts); e = np.minimum(1, x/a)*np.exp(-x/(r or d/4)); e[-480:] *= np.linspace(1, 0, 480); return s*e
# rain on a window, thinning as it gets light
light = np.interp(t, [0, 6, 10, 14], [1, .9, .45, .25])
for c in (0, 1): dry[:, c] += (bp(rng.standard_normal(N), 900, 7000)*.020+lp(rng.standard_normal(N), 260)*.05)*light
for _ in range(330):
    at = rng.uniform(0, 13); f = rng.uniform(1400, 5200); put(tone(f, .05, .0006, .006), at, rng.uniform(-.9, .9), rng.uniform(.006, .035)*np.interp(at, [0, 13], [1, .25]), .5)
# the phone on the wood, twice
for f in (18, 32):
    d = .30; n = int(d*SR); x = np.arange(n)/SR; e = np.clip(np.minimum(x/.02, (d-x)/.04), 0, 1); z = np.sign(np.sin(2*np.pi*172*x))*.35+np.sin(2*np.pi*172*x)*.6+np.sin(2*np.pi*86*x)*.5+rng.standard_normal(n)*.05; put(lp(z, 900)*e, F(f)-.12, -.05, .17, .12)
# each letter lifting off, rising D minor pentatonic
bell = ((1, 1), (2, .35), (3.01, .16), (5.4, .06))
for i, hz in enumerate((293.66, 349.23, 392.0, 440.0, 523.25)):
    put(tone(hz*2, 1.6, .004, .34, bell), F(60+i*5), -.55+i*.1, .05, .9); n = int(.5*SR); put(bp(rng.standard_normal(n), 1200, 5000)*np.hanning(n), F(60+i*5), -.4, .03, .6)
# sixteen tiles: air as each flies, a click as it lands
sc = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0]
for k in range(16):
    a = F(94+k*2.5); n = int(1.1*SR); x = np.linspace(0, 1, n); put(bp(rng.standard_normal(n), 500, 2600)*np.sin(np.pi*x)**3*(.4+x), a, np.sin(k*.8)*.7, .035, .5)
    b = a+30/24; put(bp(rng.standard_normal(int(.03*SR)), 1800, 9000)*np.exp(-np.arange(int(.03*SR))/SR/.004), b, np.cos(k*.8)*.6, .42, .5); put(tone(sc[k % 8]*(4 if k > 7 else 2), .9, .001, .13, bell), b, np.cos(k*.8)*.6, .055, .8)
# the ring turns; the word goes through
a, z = F(154), F(218); n = int((z-a)*SR); x = np.linspace(0, 1, n); ph = np.cumsum(70+150*np.sin(np.pi*x)**2)/SR; put((np.sin(2*np.pi*ph)+.4*np.sin(4*np.pi*ph))*np.sin(np.pi*x)**1.5, a, 0, .13, .4)
sw = np.zeros(n); W = 2400; ns = rng.standard_normal(n+W)
for i in range(0, n-W, W//2): q = i/n; fc = 350+3200*np.sin(np.pi*q)**2; sw[i:i+W] += bp(ns[i:i+W], fc*.7, fc*1.4)*np.hanning(W)
put(sw*np.sin(np.pi*x)**1.2, a, 0, .22, .7)
# it locks
b = F(212); put(tone(73.4, .6, .001, .09), b, 0, .42, .3); put(bp(rng.standard_normal(2400), 1500, 8000)*np.exp(-np.arange(2400)/260), b, 0, .30, .6); put(tone(1174.7, 2.5, .002, .6, bell), b+.02, .3, .045, 1)
# underneath: a held D minor for the night, opening to F major as the light comes and "pain" arrives
def pad(fs, at, d, up, dn, g):
    n = int(d*SR); x = np.arange(n)/SR; e = np.clip(x/up, 0, 1)**1.5*np.clip((d-x)/dn, 0, 1)**1.3
    for k, f in enumerate(fs):
        for det, p in ((-.9, -.6), (.9, .6), (0, 0)): s = sum(np.sin(2*np.pi*(f*2**(det*4/1200))*h*x+rng.uniform(0, 6))/h**2.1 for h in range(1, 7)); put(s*e, at, p*(.5+k*.1), g/len(fs), .7)
pad([73.42, 110, 146.83, 174.61], .3, 9.4, 3.5, 1.6, .095); pad([87.31, 130.81, 174.61, 220, 261.63, 392.0], F(204), 14-F(204)-.05, 1.0, 2.6, .20)
for i, hz in enumerate((698.46, 880, 1046.5, 1396.9)): put(tone(hz, 3, .004, .8, bell), F(218)+i*.13, .2+i*.15, .05, 1)
for i, hz in enumerate((523.25, 698.46, 1046.5)): put(tone(hz, 2.6, .004, .7, bell), F(268)+i*.16, -.3+i*.3, .05, 1)
# a room around it
ir = rng.standard_normal((int(2.4*SR), 2))*np.exp(-np.arange(int(2.4*SR))/SR/.48)[:, None]; ir = np.stack([lp(ir[:, c], 5200) for c in (0, 1)], 1); ir /= np.sqrt((ir**2).sum(0))
m = dry+np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in (0, 1)], 1)*.9; m *= np.minimum(1, np.minimum(t/.25, (T-t)/.5))[:, None]
m = np.tanh(m/np.abs(m).max()*1.5)/np.tanh(1.5)*.82; print('peak', round(np.abs(m).max(), 2), 'rms by second', [round(float(np.sqrt((m[i*SR:(i+1)*SR]**2).mean())), 3) for i in range(14)]); wavfile.write(sys.argv[1], SR, (m*32767).astype(np.int16))
