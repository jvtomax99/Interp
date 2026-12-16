/* The sound of "My Day, explained", written in code: a slow pad, a soft plucked line, and small
   effects on the picture's beats (a whoosh into each scene, a tap, the reader's sweep, the two
   notifications, the calendar's events). It owes nothing to anyone. Frames below are the video's
   (src/MyDay.tsx, MYDAY_SCENES); change a scene's length there and here together.

     node my-day/sound.cjs            writes public/myday/sound.wav
*/
const fs = require('fs'), path = require('path');
const SR = 44100, FPS = 30;
const SCENES = {title: 140, sign: 380, shot: 760, alerts: 500, calendar: 500, privacy: 330, end: 240};
const at = {}; let total = 0; for (const k in SCENES) { at[k] = total; total += SCENES[k]; }
const N = Math.ceil(total / FPS * SR), Lc = new Float32Array(N), Rc = new Float32Array(N);
const sec = f => f / FPS, hz = m => 440 * Math.pow(2, (m - 69) / 12);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const add = (t, pan, fn, len) => { const i0 = Math.floor(t * SR), n = Math.floor(len * SR), l = Math.cos(pan * Math.PI / 2), r = Math.sin(pan * Math.PI / 2);
  for (let i = 0; i < n && i0 + i < N; i++) { if (i0 + i < 0) continue; const v = fn(i / SR, i); Lc[i0 + i] += v * l; Rc[i0 + i] += v * r; } };

// The pad: four chords, eight seconds each, each note three soft partials with a slow swell.
const CHORDS = [[50, 57, 61, 66, 69], [47, 54, 57, 62, 66], [43, 50, 54, 59, 62], [45, 52, 57, 61, 64]];   // Dmaj7, Bm7, Gmaj7, A
const BAR = 8, dur = total / FPS;
for (let b = 0; b * BAR < dur; b++) {
  const ch = CHORDS[b % 4], dark = b * BAR >= sec(at.alerts) - 2 && b * BAR < sec(at.calendar) - 2;
  ch.forEach((m, k) => { const f = hz(m + (dark && k > 2 ? -12 : 0)), det = 1 + (k - 2) * 0.0007;
    add(b * BAR - 1, 0.3 + k * 0.1, t => { const env = Math.min(1, t / 2.2) * Math.min(1, (BAR + 2.2 - t) / 2.2), w = 2 * Math.PI * f * det * t;
      return env * 0.034 * (Math.sin(w) + 0.35 * Math.sin(2 * w + 0.4) + 0.12 * Math.sin(3 * w)) * (0.85 + 0.15 * Math.sin(t * 1.3 + k)); }, BAR + 2.2); });
  add(b * BAR, 0.5, t => Math.min(1, t / 0.6) * Math.min(1, (BAR - t) / 1.5) * 0.07 * Math.sin(2 * Math.PI * hz(ch[0] - 12) * t), BAR);
}
// The plucked line: notes of the chord, a steady quiet pattern that rests in the title and thins at night.
const STEP = 0.3, PAT = [0, 2, 4, 3, 1, 3, 4, 2, 0, 3, 2, 4, 1, 4, 3, 2];
for (let s = 0, t = sec(at.sign) - 1.2; t < dur - 6; s++, t += STEP) {
  const ch = CHORDS[Math.floor(t / BAR) % 4], night = t >= sec(at.alerts) && t < sec(at.calendar);
  if (night && s % 2) continue; if (s % 16 === 15) continue;
  const f = hz(ch[PAT[s % 16]] + 12), vol = (night ? 0.05 : 0.075) * (s % 4 === 0 ? 1.25 : 1) * Math.min(1, (t - sec(at.sign) + 1.2) / 6);
  const pluck = (t2) => Math.exp(-t2 * 5.5) * Math.min(1, t2 * 400) * vol * (Math.sin(2 * Math.PI * f * t2) + 0.3 * Math.sin(4 * Math.PI * f * t2) * Math.exp(-t2 * 9));
  add(t, 0.35 + 0.3 * (s % 2), pluck, 1.2); add(t + 0.45, 0.8 - 0.6 * (s % 2), t2 => 0.32 * pluck(t2), 1.2);
}
// Effects.
const whoosh = (t, vol = 0.1) => { let y = 0; add(t - 0.35, 0.5, (x) => { const e = Math.sin(Math.PI * Math.min(1, x / 0.9)) ** 2, c = 0.02 + 0.1 * e; y += c * ((rnd() * 2 - 1) - y); return y * e * vol * 6; }, 0.9); };
const tap = t => add(t, 0.5, x => Math.exp(-x * 60) * 0.22 * Math.sin(2 * Math.PI * (900 - 2500 * x) * x), 0.08);
const ding = (t, a, b2) => { [[a, 0], [b2, 0.13]].forEach(([m, d]) => add(t + d, 0.5, x => Math.exp(-x * 4.5) * Math.min(1, x * 300) * 0.16 * (Math.sin(2 * Math.PI * hz(m) * x) + 0.4 * Math.sin(2 * Math.PI * hz(m) * 2.01 * x) * Math.exp(-x * 8)), 1.4)); };
const pop = (t, m) => add(t, 0.6, x => Math.exp(-x * 22) * 0.12 * Math.sin(2 * Math.PI * hz(m) * x), 0.25);
const chime = (t, notes, vol = 0.1) => notes.forEach((m, i) => add(t + i * 0.09, 0.3 + 0.1 * i, x => Math.exp(-x * 2.6) * Math.min(1, x * 200) * vol * Math.sin(2 * Math.PI * hz(m) * x), 2.4));
['sign', 'shot', 'alerts', 'calendar', 'privacy', 'end'].forEach(k => whoosh(sec(at[k])));
chime(sec(at.title + 22), [62, 66, 69, 74, 78], 0.09);
[52, 104, 512].forEach(f => tap(sec(at.shot + f))); tap(sec(at.calendar + 138));
// The reader's sweep over the email: a rising tone with a little grain, then a tick as each column is judged.
add(sec(at.shot + 110), 0.4, x => Math.sin(Math.PI * Math.min(1, x / 3.6)) * 0.035 * Math.sin(2 * Math.PI * (300 + 160 * x) * x) * (0.7 + 0.3 * Math.sin(x * 90)), 3.7);
for (let i = 0; i < 6; i++) pop(sec(at.shot + 215 + i * 6), [57, 54, 62, 66, 52, 50][i] + 12);
chime(sec(at.shot + 330), [66, 69, 74], 0.09); chime(sec(at.shot + 520), [62, 69, 74, 78], 0.1);
ding(sec(at.alerts + 60), 81, 86); ding(sec(at.alerts + 245), 83, 88);
add(sec(at.alerts + 246), 0.5, x => (x % 0.12 < 0.07 ? 1 : 0) * Math.exp(-x * 3) * 0.1 * Math.sin(2 * Math.PI * 82 * x), 0.5);   // the buzz
for (let i = 0; i < 4; i++) pop(sec(at.calendar + 170 + i * 9), [62, 66, 69, 74][i] + 12);
whoosh(sec(at.calendar + 300), 0.06); pop(sec(at.calendar + 314), 81);
[40, 70, 100].forEach((f, i) => pop(sec(at.privacy + f), [57, 61, 64][i] + 12));
chime(sec(at.end + 30), [62, 66, 69, 74, 78, 81], 0.1);

// A touch of room, a fade at each end, and out as 16-bit stereo.
const D1 = Math.floor(0.137 * SR), D2 = Math.floor(0.211 * SR);
for (let i = D2; i < N; i++) { Lc[i] += 0.22 * Rc[i - D1] * 0.9; Rc[i] += 0.22 * Lc[i - D2] * 0.9; }
const buf = Buffer.alloc(44 + N * 4); let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(Lc[i]), Math.abs(Rc[i]));
const gain = 0.8 / peak;
for (let i = 0; i < N; i++) { const t = i / SR, fade = Math.min(1, t / 0.8, (dur - t) / 3.5), soft = x => Math.tanh(x * 1.1) / Math.tanh(1.1);
  buf.writeInt16LE(Math.round(32767 * soft(Lc[i] * gain * fade)), 44 + i * 4); buf.writeInt16LE(Math.round(32767 * soft(Rc[i] * gain * fade)), 46 + i * 4); }
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const out = process.argv[2] || path.join(__dirname, '..', 'public', 'myday', 'sound.wav');
fs.mkdirSync(path.dirname(out), {recursive: true}); fs.writeFileSync(out, buf);
console.log(out, dur.toFixed(1) + ' s, peak before gain', peak.toFixed(3));
