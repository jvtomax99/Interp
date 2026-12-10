// The sound of "Between assignments", made from arithmetic alone: no samples,
// no library, nothing bought. It reads the same timeline the picture does, so
// every sound lands on its frame.
//
// `npm run between:sound` runs this file and writes public/between/sound.wav,
// which the composition plays. Change a beat in timeline.ts and run it again.
//
// node out/sound.cjs <out.wav> [level] [bed.wav] [bed level]: with a bed (a
// music track made elsewhere, already cut to the video's beat by
// between-assignments/fit-bed.py) the effects here play over that music
// instead of over the music written below. BETWEEN_ONLY=music in the
// environment writes the music below by itself.
//
// How it is laid out: small instruments (a key click, a bell, a pad, a kick)
// write into three mixes: dry, one sent to a room (reverb) and one sent to an
// echo. The score below plays them, section by section, in the video's order.

import {readFileSync, writeFileSync} from 'node:fs';
import {dice} from './shapes';
import {BAR, BEAT, FLIP, FPS, LAST, SAY, T, TERMINAL, TICK, TYPING} from './timeline';
import type {Said} from './timeline';

const SR = 48000;
const N = Math.ceil((T.end / FPS) * SR);
const at = (frame: number) => Math.round((frame / FPS) * SR);
const sec = (s: number) => Math.round(s * SR);
const hz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);      // a note number (69 = the A above middle C) as a pitch
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const die = dice(1207);
const white = () => die() * 2 - 1;

const BED = process.argv[4];                                   // a music bed to play instead of the music written here
const ALONE = process.env.BETWEEN_ONLY === 'music';            // or: write this music by itself, with no effects over it
let inMusic = false;

type Mix = {l: Float32Array; r: Float32Array};
const mix = (): Mix => ({l: new Float32Array(N), r: new Float32Array(N)});
const dry = mix(), room = mix(), echoSlow = mix(), echoFast = mix();      // two echoes: the list keeps its own time, everything after the dive keeps the fast beat's
type Sends = {dry?: number; room?: number; echo?: number};

// One sound: `fn` gives its value sample by sample; `pan` is -1 (left) to 1.
function voice(start: number, len: number, pan: number, to: Sends, fn: (i: number, t: number) => number){
  if (ALONE && !inMusic) return;
  const a = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4, gl = Math.cos(a), gr = Math.sin(a);
  const d = to.dry ?? 1, w = to.room ?? 0, e = to.echo ?? 0, echo = start < at(T.dive) ? echoSlow : echoFast;
  for (let i = 0; i < len; i++){
    const k = start + i;
    if (k >= N) break;
    const v = fn(i, i / SR);
    if (k < 0) continue;
    if (d){ dry.l[k] += v * gl * d; dry.r[k] += v * gr * d; }
    if (w){ room.l[k] += v * gl * w; room.r[k] += v * gr * w; }
    if (e){ echo.l[k] += v * gl * e; echo.r[k] += v * gr * e; }
  }
}
const rise = (t: number, a: number) => (t >= a ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * t) / a));       // a soft start, so nothing clicks

// ------------------------------------------------------------ instruments

// A key going down: a tick and a little knock.
function key(frame: number, gain = 1, bright = 0){
  const f0 = 1900 + die() * 1500 + bright * 1800, body = 170 + die() * 80, g = 2 * Math.sin((Math.PI * f0) / SR);
  let lp = 0, bp = 0;
  voice(at(frame) + Math.floor(die() * 160), sec(0.06), (die() - 0.5) * 0.5, {dry: 1, room: 0.1}, (_, t) => {
    const n = white() * Math.exp(-t * 800);
    lp += g * bp; const hp = n - lp - 0.6 * bp; bp += g * hp;
    return (bp * 0.55 + Math.sin(TAU * body * t) * Math.exp(-t * 120) * 0.3 * (1 - bright)) * 0.3 * gain;
  });
}
function typing(line: Said, gain = 1, bright = 0){
  for (let k = 1; k <= line.text.length; k++) if (line.text[k - 1] !== ' ' || k % 2) key(line.at + k / TYPING, gain * (0.75 + die() * 0.5), bright);
}

// The Hub speaking: two or three soft round notes.
function blip(frame: number, notes: number[], gain = 1){
  notes.forEach((n, k) => {
    const f = hz(n);
    voice(at(frame) + sec(0.075 * k), sec(0.6), 0, {dry: 1, room: 0.4, echo: 0.25}, (_, t) =>
      (Math.sin(TAU * f * t) + 0.22 * Math.sin(2 * TAU * f * t) * Math.exp(-t * 22)) * rise(t, 0.004) * Math.exp(-t * 8.5) * 0.11 * gain);
  });
}

// A small bell: the tick of a checkbox.
function bell(frame: number, note: number, gain = 1, pan = 0, long = 1){
  const f = hz(note), parts = [[1, 1, 3.2], [2.76, 0.4, 5.5], [5.4, 0.2, 9], [8.93, 0.08, 14]];
  voice(at(frame), sec(1.7 * long), pan, {dry: 1, room: 0.55, echo: 0.25}, (_, t) => {
    let v = 0;
    for (const [ratio, amp, fall] of parts) if (f * ratio < 15000) v += Math.sin(TAU * f * ratio * t) * amp * Math.exp((-t * fall) / long);
    return v * rise(t, 0.002) * 0.062 * gain;
  });
}

// A plucked note, for the running lines.
function pluck(frame: number, note: number, gain = 1, pan = 0, fall = 9, bright = 0.3){
  const f = hz(note);
  voice(at(frame), sec(Math.min(1.3, 5 / fall + 0.12)), pan, {dry: 1, room: 0.3, echo: 0.32}, (_, t) => {
    const ph = f * t, tri = 2 * Math.abs(2 * (ph - Math.floor(ph + 0.5))) - 1;
    return (tri * (1 - bright) + Math.sin(TAU * f * t) * 0.5 + Math.sin(2 * TAU * f * t) * bright * Math.exp(-t * fall * 1.5)) * rise(t, 0.003) * Math.exp(-t * fall) * 0.07 * gain;
  });
}

// The same idea, brighter, for the fast music: a saw wave through a filter that snaps shut. `open` is how bright, 0..1.
function zap(frame: number, note: number, gain = 1, pan = 0, open = 0.5){
  const inc = hz(note) / SR; let ph = die(), z1 = 0, z2 = 0;
  voice(at(frame), sec(0.42), pan, {dry: 1, room: 0.25, echo: 0.3}, (_, t) => {
    ph += inc; if (ph >= 1) ph -= 1;
    let v = 2 * ph - 1;
    if (ph < inc){ const x = ph / inc; v -= x + x - x * x - 1; } else if (ph > 1 - inc){ const x = (ph - 1) / inc; v -= x * x + x + x + 1; }
    const k = 1 - Math.exp((-TAU * (500 + (1800 + 5200 * open) * Math.exp(-t * 16))) / SR);
    z1 += k * (v - z1); z2 += k * (z1 - z2);
    return z2 * rise(t, 0.002) * Math.exp(-t * 9) * 0.1 * gain;
  });
}

// A line sung over the top: two saw waves a hair apart, trembling slightly once the note has settled.
function lead(from: number, to: number, note: number, gain = 1){
  const start = at(from), hold = at(to) - start, len = hold + sec(0.35);
  for (const [off, pan] of [[-0.07, -0.35], [0.07, 0.35]] as const){
    let ph = die(), z1 = 0, z2 = 0;
    voice(start, len, pan, {dry: 1, room: 0.45, echo: 0.35}, (i, t) => {
      const inc = hz(note + off + 0.12 * Math.sin(TAU * 5.5 * t) * Math.min(1, t / 0.25)) / SR;
      ph += inc; if (ph >= 1) ph -= 1;
      let v = 2 * ph - 1;
      if (ph < inc){ const x = ph / inc; v -= x + x - x * x - 1; } else if (ph > 1 - inc){ const x = (ph - 1) / inc; v -= x * x + x + x + 1; }
      const k = 1 - Math.exp((-TAU * 2600) / SR);
      z1 += k * (v - z1); z2 += k * (z1 - z2);
      return z2 * (i < hold ? rise(t, 0.03) : Math.exp((-(i - hold) / SR) * 14)) * 0.05 * gain;
    });
  }
}

// A held chord: three slightly mistuned saw waves a note, through a filter that can open or close.
function pad(from: number, to: number, notes: number[], gain = 1, o: {attack?: number; release?: number; cut?: [number, number]} = {}){
  const attack = o.attack ?? 0.3, release = o.release ?? 1.1, [c0, c1] = o.cut ?? [900, 1400];
  const start = at(from), hold = at(to) - start, len = hold + sec(release * 1.6);
  notes.forEach((n, idx) => {
    for (const [off, side] of [[-0.08, -0.7], [0.06, 0.7], [0, 0]] as const){
      const inc = hz(n + off) / SR; let ph = die(), z1 = 0, z2 = 0;
      voice(start, len, side * (idx % 2 ? 1 : -1), {dry: 1, room: 0.5}, (i, t) => {
        ph += inc; if (ph >= 1) ph -= 1;
        let s = 2 * ph - 1;
        if (ph < inc){ const x = ph / inc; s -= x + x - x * x - 1; } else if (ph > 1 - inc){ const x = (ph - 1) / inc; s -= x * x + x + x + 1; }
        const k = 1 - Math.exp((-TAU * lerp(c0, c1, Math.min(1, i / hold))) / SR);
        z1 += k * (s - z1); z2 += k * (z1 - z2);
        const a = i < hold ? rise(t, attack) : Math.exp((-(i - hold) / SR) * (4 / release));
        return z2 * a * 0.036 * gain;
      });
    }
  });
}

// A bass note. It has overtones on purpose: a phone's speaker cannot play the bottom one.
function bass(frame: number, note: number, frames: number, gain = 1){
  const f = hz(note), len = at(frame + frames) - at(frame);
  voice(at(frame), len + sec(0.06), 0, {dry: 1}, (i, t) => {
    const ph = TAU * f * t, end = i < len ? 1 : Math.max(0, 1 - (i - len) / sec(0.06));
    return (0.7 * Math.sin(ph) + 0.6 * Math.sin(2 * ph) * Math.exp(-t * 3) + 0.4 * Math.sin(3 * ph) * Math.exp(-t * 4) + 0.26 * Math.sin(4 * ph) * Math.exp(-t * 6) + 0.16 * Math.sin(5 * ph) * Math.exp(-t * 8) + 0.1 * Math.sin(6 * ph) * Math.exp(-t * 10)) * rise(t, 0.006) * Math.exp(-t * 2.4) * end * 0.17 * gain;
  });
}

function kick(frame: number, gain = 1){
  voice(at(frame), sec(0.3), 0, {dry: 1}, (_, t) => {
    const ph = TAU * (46 * t + (95 * (1 - Math.exp(-t * 36))) / 36);
    return (Math.sin(ph) * Math.exp(-t * 13) + Math.sin(ph * 2) * Math.exp(-t * 34) * 0.4 + Math.sin(ph * 4) * Math.exp(-t * 60) * 0.2 + white() * Math.exp(-t * 400) * 0.25) * rise(t, 0.0015) * 0.34 * gain;
  });
}
function hat(frame: number, gain = 1, pan = 0.2){
  let last = 0;
  voice(at(frame), sec(0.05), pan, {dry: 1, room: 0.1}, (_, t) => { const n = white(), v = n - last; last = n; return v * Math.exp(-t * 130) * 0.05 * gain; });
}
function clap(frame: number, gain = 1){
  const g = 2 * Math.sin((Math.PI * 1700) / SR); let lp = 0, bp = 0;
  voice(at(frame), sec(0.2), 0, {dry: 1, room: 0.35}, (_, t) => {
    const flutter = t < 0.03 ? 0.4 + 0.6 * Math.abs(Math.sin(TAU * 95 * t)) : 1;
    lp += g * bp; const hp = white() - lp - 0.9 * bp; bp += g * hp;
    return bp * flutter * Math.exp(-t * 26) * 0.1 * gain;
  });
}

// Moving air: noise through a filter whose pitch slides from one place to another.
function whoosh(from: number, to: number, o: {f: [number, number]; gain?: number; peak?: number; pan?: [number, number]; q?: number; room?: number; wobble?: number}){
  if (ALONE && !inMusic) return;
  const start = at(from), len = at(to) - start, peak = o.peak ?? 0.7, q = o.q ?? 0.8, pan = o.pan ?? [0, 0], fade = sec(0.004);
  let lp = 0, bp = 0;
  for (let i = 0; i < len; i++){
    const k = start + i; if (k < 0 || k >= N) continue;
    const x = i / len, t = i / SR;
    let fc = o.f[0] * Math.pow(o.f[1] / o.f[0], x);
    if (o.wobble) fc *= Math.pow(2, 0.7 * Math.sin(TAU * o.wobble * t));
    const g = 2 * Math.sin((Math.PI * Math.min(fc, 7000)) / SR);
    lp += g * bp; const hp = white() - lp - q * bp; bp += g * hp;
    const env = (x < peak ? Math.pow(x / peak, 2) : Math.pow((1 - x) / (1 - peak + 1e-6), 1.5)) * Math.min(1, (len - i) / fade);
    const a = ((lerp(pan[0], pan[1], x) + 1) * Math.PI) / 4, v = bp * env * 0.16 * (o.gain ?? 1), w = o.room ?? 0.35;
    dry.l[k] += v * Math.cos(a); dry.r[k] += v * Math.sin(a);
    room.l[k] += v * Math.cos(a) * w; room.r[k] += v * Math.sin(a) * w;
  }
}

// Something landing: a low drop and a burst of air.
function impact(frame: number, gain = 1){
  let z = 0;
  voice(at(frame), sec(1.5), 0, {dry: 1, room: 0.5}, (_, t) => {
    const ph = TAU * (34 * t + (60 * (1 - Math.exp(-t * 8))) / 8);
    z += 0.07 * (white() - z);
    return ((Math.sin(ph) + 0.4 * Math.sin(2 * ph) * Math.exp(-t * 5)) * Math.exp(-t * 3.4) * 0.5 + z * Math.exp(-t * 5.5) * 1.5) * rise(t, 0.003) * 0.42 * gain;
  });
}
function crash(frame: number, gain = 1){
  let last = 0;
  voice(at(frame), sec(1.6), 0, {dry: 1, room: 0.6}, (_, t) => { const n = white(), v = n - last * 0.85; last = n; return v * rise(t, 0.002) * Math.exp(-t * 3.6) * 0.035 * gain; });
}

// One beat of a heart: the first sound low and long, the second higher and short.
function thump(frame: number, gain = 1, second = false){
  const f0 = second ? 62 : 50;
  let knock = 0, knock2 = 0;                                      // a soft knock in the middle, which is the part a phone's speaker can play
  voice(at(frame), sec(0.26), 0, {dry: 1, room: 0.15}, (_, t) => {
    const ph = TAU * (f0 * t + (34 * (1 - Math.exp(-t * 42))) / 42);
    knock += 0.07 * (white() * Math.exp(-t * (second ? 70 : 50)) - knock); knock2 += 0.07 * (knock - knock2);
    return knock2 * 0.5 * gain + (Math.sin(ph) + 0.6 * Math.sin(2 * ph) * Math.exp(-t * 14) + 0.45 * Math.sin(4 * ph) * Math.exp(-t * 22) + 0.3 * Math.sin(6 * ph) * Math.exp(-t * 30)) * rise(t, 0.004) * Math.exp(-t * (second ? 25 : 17)) * 0.38 * gain;
  });
}

// A tone that climbs, trembling faster as it goes.
function climb(from: number, to: number, n0: number, n1: number, gain = 1){
  const start = at(from), len = at(to) - start; let ph = 0, wob = 0;
  voice(start, len, 0, {dry: 1, room: 0.5}, (i) => {
    const x = i / len, f = hz(lerp(n0, n1, x * x));
    ph += (TAU * f) / SR; wob += (TAU * lerp(5, 17, x)) / SR;
    return (Math.sin(ph) + 0.3 * Math.sin(2 * ph) + 0.12 * Math.sin(3 * ph)) * (0.72 + 0.28 * Math.sin(wob)) * x * x * Math.min(1, (len - i) / sec(0.005)) * 0.075 * gain;
  });
}

// The pager.
function beep(frame: number, note: number, seconds: number, gain = 1){
  const f = hz(note), len = sec(seconds);
  voice(at(frame), len, 0, {dry: 1, room: 0.2}, (i, t) =>
    (Math.sin(TAU * f * t) + 0.3 * Math.sin(3 * TAU * f * t)) * Math.min(1, i / sec(0.004), (len - i) / sec(0.006)) * 0.1 * gain);
}

// ---------------------------------------------------------------- harmony
// D minor: home, B flat, F, C. Each chord: its bass note, the held notes, the notes the running line picks from.
type Chord = {bass: number; pad: number[]; run: number[]};
const Dm: Chord = {bass: 38, pad: [50, 57, 62, 65], run: [62, 65, 69, 74, 76]};
const Bb: Chord = {bass: 34, pad: [46, 53, 62, 65], run: [62, 65, 70, 74, 69]};
const F: Chord = {bass: 41, pad: [53, 57, 60, 65], run: [60, 65, 69, 72, 77]};
const C: Chord = {bass: 36, pad: [48, 55, 60, 64], run: [60, 64, 67, 72, 74]};
const Gm: Chord = {bass: 43, pad: [55, 58, 62, 67], run: [62, 67, 70, 74, 79]};
const D: Chord = {bass: 38, pad: [50, 57, 62, 66, 69], run: [62, 66, 69, 74, 78]};

// ------------------------------------------------------------------ score
// Two layers. The effects always play: keys, the Hub's voice, ticks, air,
// hits, the heartbeat, the pager. The music (chords, bass, drums, the running
// lines) is made here as well, unless a music bed is named on the command
// line: then that file plays in its place and this music stays silent.
const music = (fn: () => void) => { if (BED) return; inMusic = true; fn(); inMusic = false; };

// The conversation: his keys, the Hub's voice.
const voices: [number, number[]][] = [
  [T.answer, [69, 74]], [T.here, [74, 72, 69]], [T.watch, [74, 81]], [T.heart + 84, [65, 69, 74]], [T.fly + 88, [69, 74]], [T.steps[1] + 6, [74, 77, 81]], [T.last, [69, 62]],
];
for (const l of [...TERMINAL, ...SAY, ...LAST]) if (l.typed) typing(l, l.who === 'you' ? 1 : 0.5, l.who === 'you' ? 0 : 1);
for (const [frame, notes] of voices) blip(frame, notes);

// The terminal: almost nothing, then the room starts to hum as the Hub decides to go on, and the camera goes in.
music(() => pad(T.here, T.landed + 10, [38, 45], 0.7, {attack: 2.2, release: 0.8, cut: [180, 700]}));
whoosh(T.zoom - 6, T.landed + 6, {f: [180, 3400], gain: 0.85, peak: 0.86, pan: [-0.3, 0.2]});
impact(T.landed, 0.45);

// The list: four bars, one a word. The lockup arrives on the bar, turns over on its third beat, and the row is ticked.
const bars = [...T.item, T.met], chords = [Dm, Bb, F, C], ticks = [74, 77, 81, 86];
music(() => pad(T.list, T.item[0], Dm.pad, 0.5, {attack: 1.2, release: 0.6, cut: [500, 900]}));
blip(T.list + 6, [81], 0.5);
for (let b = 0; b < 4; b++){
  const from = bars[b], to = bars[b + 1], beat = (to - from) / 4, ch = chords[b];
  music(() => {
    pad(from, to, ch.pad, 0.8, {attack: 0.25, release: 0.9, cut: [900 + 250 * b, 1500 + 450 * b]});
    bass(from, ch.bass, beat * 1.6, 0.7); bass(from + beat * 2, ch.bass, beat, 0.55); bass(from + beat * 3.5, ch.bass + 12, beat * 0.5, 0.4);
    if (b >= 1) for (const k of [0, 2]) kick(from + beat * k, 0.5);
    if (b >= 2) for (let k = 0; k < 4; k++) hat(from + beat * (k + 0.5), 0.8, k % 2 ? 0.3 : -0.3);
    for (let k = 0; k < 8; k++) if (b >= 1 || k % 2 === 0) pluck(from + (beat * k) / 2, ch.run[[0, 2, 1, 3, 2, 4, 3, 1][k]] + (b >= 2 ? 12 : 0), 0.85, k % 2 ? 0.45 : -0.45, 8, 0.3 + 0.1 * b);
  });
  whoosh(from - 5, from + 9, {f: [500, 2600], gain: 0.4, peak: 0.4, pan: [0.5, 0.1]});
  pluck(from, ch.run[0] - 12, 0.8, 0.1, 5);
  whoosh(from + FLIP - 2, from + FLIP + 5, {f: [900, 4200], gain: 0.32, peak: 0.5, pan: [0.2, 0.4]});
  pluck(from + FLIP, ch.run[2], 0.75, 0.3, 7, 0.5);
  bell(from + TICK, ticks[b], 0.9, -0.35);
}
bell(T.item[2] + 4, 93, 0.35, 0.4, 1.4); bell(T.item[2] + 7, 98, 0.25, 0.5, 1.4);      // the disc turns to glass
bell(T.item[3] + 4, 90, 0.3, 0.4, 1.4); bell(T.item[3] + 8, 93, 0.25, 0.3, 1.4);        // and the ball to a ring

// "That's the list." A full stop. Then "No.", and the room winds up round the ring.
music(() => { pad(T.met, T.no - 1, [50, 57, 62, 64], 0.75, {attack: 0.2, release: 0.14, cut: [1300, 700]}); bass(T.met, 38, 40, 0.8); });
[74, 81, 86].forEach((n, k) => bell(T.met + k * 4, n, 0.6, -0.2 + 0.2 * k));
blip(T.no, [57, 50], 1.5); thump(T.no, 0.8);
whoosh(T.dive - 4, T.through + 2, {f: [240, 3600], gain: 0.75, peak: 0.97, pan: [-0.6, 0.6], wobble: 1.6});
climb(T.dive, T.through, 50, 74, 0.9);
impact(T.through, 0.9);
whoosh(T.through, T.through + 44, {f: [4200, 260], gain: 0.7, peak: 0.08});

// Through the ring: the colour drains to dust (air turning slowly), then the tunnel of words: two bars that build to the name.
whoosh(T.through + 10, T.tunnel + 30, {f: [420, 900], gain: 0.55, peak: 0.5, pan: [-0.5, 0.5], wobble: 0.9, q: 0.5});
music(() => {
  pad(T.through + 8, T.tunnel, [38, 45, 50], 0.6, {attack: 0.8, release: 0.5, cut: [260, 520]});
  const half = T.tunnel + BAR, scale = [62, 65, 67, 69, 72];
  pad(T.tunnel, half, Bb.pad, 0.75, {attack: 0.3, release: 0.4, cut: [600, 1700]});
  pad(half, T.title, C.pad, 0.85, {attack: 0.2, release: 0.25, cut: [1100, 3200]});
  for (let b = 0, k = 0; b < 8; b++){
    const f = T.tunnel + b * BEAT, x = b / 8, notes = b < 4 ? 2 : 4, hits = b < 2 ? 0 : b < 6 ? 1 : b < 7 ? 2 : 4;
    for (let n = 0; n < notes; n++, k++){
      const step = k - 2 * Math.floor(k / 5);                                    // three up, two back: a line that keeps climbing
      zap(f + (n * BEAT) / notes, scale[step % 5] + 12 * Math.min(2, Math.floor(step / 5)) + (b >= 4 ? 2 : 0), 0.5 + 0.5 * x, k % 2 ? 0.5 : -0.5, 0.2 + 0.7 * x);
    }
    for (let n = 0; n < hits; n++) kick(f + (n * BEAT) / hits, 0.4 + 0.4 * x);          // one a beat, then two, then four
    for (let n = 0; n < (b < 4 ? 1 : 2); n++) bass(f + (n * BEAT) / 2, (b < 4 ? Bb.bass : C.bass) + ((b + n) % 2 ? 12 : 0), b < 4 ? BEAT * 0.9 : BEAT * 0.45, 0.55);
    if (b === 7) for (let n = 0; n < 4; n++) clap(f + (n * BEAT) / 4, 0.5 + 0.15 * n);
  }
});
whoosh(T.title - 46, T.title, {f: [700, 4400], gain: 0.7, peak: 0.98});

// The name in lights.
impact(T.title, 1.3); crash(T.title, 1.2);
music(() => {
  pad(T.title, T.sweep + 26, D.pad, 1.25, {attack: 0.03, release: 1.5, cut: [3600, 1400]});
  pad(T.title, T.sweep, [74, 78, 81], 0.8, {attack: 0.03, release: 1.2, cut: [6000, 2200]});
  for (const [k, n] of [[0, 62], [1, 66], [2, 69], [3, 74]] as const) zap(T.title + k * 0.4, n, 1.5, -0.45 + 0.3 * k, 1);
  bass(T.title, 38, 70, 1.1); bass(T.title + BAR, 38, 50, 0.6);
  [74, 78, 81, 86, 90].forEach((n, k) => bell(T.title + 2 + k * 5, n, 0.5, -0.5 + 0.25 * k, 1.5));
});
whoosh(T.sweep - 4, T.sweep + 46, {f: [4200, 5600], gain: 0.34, peak: 0.35, pan: [-0.7, 0.7], q: 0.4});       // it blows away as sand

// The heart: quiet, and a heartbeat every two beats of the music, in step with the picture. On the next one it bursts.
music(() => pad(T.heart + 6, T.burst, [50, 57], 0.5, {attack: 1.4, release: 0.3, cut: [380, 620]}));
[[4, 0.4], [3, 0.6], [2, 0.85], [1, 1]].forEach(([k, g]) => { const f = T.burst - 2 * BEAT * k; thump(f + 1, g); thump(f + 7.8, g * 0.8, true); });
whoosh(T.burst - 16, T.burst, {f: [700, 3600], gain: 0.6, peak: 0.99});

// The burst: sparks, which fall as the plan of a city. Then the towers go up, and on the bar line the flight begins.
impact(T.burst, 0.85);
whoosh(T.burst, T.burst + 24, {f: [2600, 280], gain: 0.8, peak: 0.2, pan: [-0.3, 0.3]});
for (let k = 0; k < 14; k++) bell(T.burst + 2 + die() * 22, [86, 88, 89, 93, 96, 98][Math.floor(die() * 6)], 0.26, die() * 1.6 - 0.8, 1.2);
climb(T.burst + 2 * BEAT, T.fly, 50, 74, 0.8);
whoosh(T.fly - 22, T.fly + 4, {f: [500, 5200], gain: 0.6, peak: 0.9, pan: [-0.2, 0.2], q: 0.5});
music(() => {
  pad(T.burst + 4, T.fly, Dm.pad, 0.55, {attack: 0.6, release: 0.3, cut: [500, 1800]});
  for (let b = 1; b < 4; b++) kick(T.burst + b * BEAT, 0.3 + 0.15 * b);
});

// A bar of the fast music: kick, bass in octaves, the running line, hats. `heat` is how hard it is driven, 0..1.
function drive(from: number, beats: number, ch: Chord, heat: number, o: {up?: number; claps?: boolean; double?: number; cut?: [number, number]} = {}){
  pad(from, from + beats * BEAT, ch.pad.map((n) => n + ((o.up ?? 0) >= 2 ? 12 : 0)), 0.75 + 0.45 * heat, {attack: 0.04, release: 0.3, cut: o.cut ?? [1100 + 1800 * heat, 1800 + 2800 * heat]});
  for (let b = 0; b < beats; b++){
    const f = from + b * BEAT;
    kick(f, 0.7 + 0.3 * heat);
    if (o.double && o.double >= 2) kick(f + BEAT / 2, 0.75);
    if (o.double && o.double >= 4){ kick(f + BEAT / 4, 0.6); kick(f + (BEAT * 3) / 4, 0.6); }
    bass(f + BEAT / 2, ch.bass + 12, BEAT * 0.45, 0.8); if (b % 2 === 0) bass(f, ch.bass, BEAT * 0.4, 0.5);
    if (o.claps && b % 2 === 1) clap(f, 0.9);
    for (let s = 0; s < 4; s++){
      if (s % 2 || heat > 0.5) hat(f + (s * BEAT) / 4, (s % 2 ? 1 : 0.5) * (0.6 + 0.6 * heat), s % 2 ? 0.35 : -0.35);
      zap(f + (s * BEAT) / 4, ch.run[(b * 4 + s) % ch.run.length] + 12 * Math.min(1, o.up ?? 0), 0.6 + 0.5 * heat, s % 2 ? 0.55 : -0.55, 0.25 + 0.7 * heat);
    }
  }
}

// The flight down the avenue: four bars, climbing. One block of the city goes by on every beat, left then right.
impact(T.fly, 0.8); crash(T.fly, 0.7);
music(() => {
  const plan: [Chord, number][] = [[Dm, 4], [F, 4], [Gm, 4], [Bb, 2], [C, 2]];
  let f = T.fly, n = 0;
  for (const [ch, beats] of plan){ drive(f, beats, ch, 0.2 + 0.1 * n, {up: n >= 2 ? 1 : 0, claps: n >= 1}); f += beats * BEAT; n++; }
  for (const [b0, b1, note] of [[8, 12, 74], [12, 14, 77], [14, 16, 76]] as const) lead(T.fly + b0 * BEAT, T.fly + b1 * BEAT - 1, note, 0.7);
});
whoosh(T.fly, T.wall, {f: [300, 3000], gain: 0.65, peak: 0.97, pan: [-0.4, 0.4], wobble: 0.7, q: 0.5});
for (let b = 1; b < 14; b++) whoosh(T.fly + b * BEAT - 4, T.fly + b * BEAT + 7, {f: [3400, 700], gain: 0.2, peak: 0.35, pan: b % 2 ? [-0.2, -0.9] : [0.2, 0.9], q: 0.6});
for (let g = T.into; g < T.wall - 1; g += lerp(3.25, 1.4, (g - T.into) / (T.wall - T.into))) hat(g, 1.1, 0);      // the rush at the end of the avenue
climb(T.into - 6, T.wall, 62, 86, 0.9);

// The wall: the beat lands, and each time the wall steps back there are more cards.
impact(T.wall, 1.1); crash(T.wall, 1);
music(() => {
  const plan: [Chord, number][] = [[Dm, 2], [Bb, 2], [F, 2], [C, 2]];
  let f = T.wall, n = 0;
  for (const [ch, beats] of plan){ drive(f, beats, ch, 0.6 + 0.08 * n, {up: 1, claps: true}); f += beats * BEAT; n++; }
  for (const [b0, b1, note] of [[0, 4, 77], [4, 6, 81], [6, 8, 79]] as const) lead(T.wall + b0 * BEAT, T.wall + b1 * BEAT - 1, note, 0.9);
});
T.steps.forEach((s, k) => { impact(s, 0.55); thump(s, 0.9, true); whoosh(s - 6, s + 12, {f: [3600, 500], gain: 0.5, peak: 0.3}); crash(s, 0.35 + 0.1 * k); });
for (let g = T.wall + 16; g < T.kal; g += lerp(5, 0.8, Math.pow((g - T.wall) / (T.kal - T.wall), 1.2)) * (0.6 + die() * 0.8)) key(g, 0.45, 1);     // cards turning over, more and more of them

// The kaleidoscope opens; the name starts to be written; everything doubles.
whoosh(T.kal - 8, T.kal + 22, {f: [500, 4400], gain: 0.6, peak: 0.45});
[74, 81, 86].forEach((n, k) => bell(T.kal + k * 2, n, 0.6, -0.4 + 0.4 * k, 1.3));
crash(T.kal, 0.7);
music(() => {
  const plan: [Chord, number, number][] = [[Dm, 2, 1], [F, 2, 1], [Bb, 2, 2], [C, 2, 2], [C, 1, 4]];
  let f = T.kal, n = 0;
  for (const [ch, beats, double] of plan){ drive(f, beats, ch, 0.8 + 0.05 * n, {up: n >= 2 ? 2 : 1, claps: true, double}); f += beats * BEAT; n++; }
  for (const [b0, b1, note] of [[0, 2, 86], [2, 4, 84], [4, 6, 86], [6, 8, 88], [8, 9, 91]] as const) lead(T.kal + b0 * BEAT, T.kal + b1 * BEAT - 1, note, 1);
});
impact(T.finale, 0.7);
climb(T.finale + 4, T.glitch + 2, 74, 93, 1.25);
whoosh(T.finale, T.glitch + 2, {f: [900, 4400], gain: 0.6, peak: 0.99});

// The pager: silence first (made below), then three beeps, twice.
for (const group of [0, 1]) for (let k = 0; k < 3; k++) beep(T.pager + group * 34 + k * 5.4, 98, 0.1, 1);
thump(T.pager, 0.9); thump(T.pager + 1, 0.5, true);

// Anyway. One note, then the calm of the end card, the tick, and the last word.
bell(T.anyway, 62, 0.9, 0, 2); bell(T.anyway, 69, 0.5, 0.2, 2);
pad(T.card, T.end - 24, [50, 57, 64, 66], 0.8, {attack: 1.1, release: 0.9, cut: [700, 1500]});
bass(T.card + 4, 38, 90, 0.7);
bell(T.tick, 81, 1, -0.2); bell(T.tick + 2, 86, 0.8, 0.2);
for (let k = 0; k < 16; k++) pluck(T.tick + 2 + die() * 16, [86, 88, 90, 93, 95, 98][Math.floor(die() * 6)], 0.28, die() * 1.8 - 0.9, 12, 0.5);   // confetti
whoosh(T.tick, T.tick + 14, {f: [3000, 6000], gain: 0.25, peak: 0.15});
bass(T.last, 38, 50, 0.8); bell(T.last + 2, 74, 0.6, 0, 1.6);

// ---------------------------------------------------------------- the room
const CUT = at(T.black);        // the cut to black: everything still ringing stops here

// Reverb: eight echoing delays and four smearing ones a side (the well-known Freeverb layout).
function reverb(x: Float32Array, spread: number){
  const out = new Float32Array(N), k = SR / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => ({buf: new Float32Array(Math.round((d + spread) * k)), i: 0, low: 0}));
  const alls = [556, 441, 341, 225].map((d) => ({buf: new Float32Array(Math.round((d + spread) * k)), i: 0}));
  const feedback = 0.86, damp = 0.28;
  for (let n = 0; n < N; n++){
    if (n === CUT){ for (const c of combs){ c.buf.fill(0); c.low = 0; } for (const a of alls) a.buf.fill(0); }
    const input = x[n] * 0.015; let s = 0;
    for (const c of combs){
      const y = c.buf[c.i]; s += y;
      c.low = y * (1 - damp) + c.low * damp;
      c.buf[c.i] = input + c.low * feedback;
      if (++c.i >= c.buf.length) c.i = 0;
    }
    for (const a of alls){
      const b = a.buf[a.i], y = -s + b;
      a.buf[a.i] = s + b * 0.5;
      if (++a.i >= a.buf.length) a.i = 0;
      s = y;
    }
    out[n] = s;
  }
  return out;
}
// Echo: the sound comes back on the left, then the right, then the left again, a little duller each time.
function bounce(x: Mix, frames: number){
  const d = at(frames), a = new Float32Array(N), b = new Float32Array(N); let dull = 0;
  for (let n = 0; n < N; n++){
    if (n === CUT){ a.fill(0, Math.max(0, n - d), n); b.fill(0, Math.max(0, n - d), n); dull = 0; }
    const backA = n >= d ? a[n - d] : 0, backB = n >= d ? b[n - d] : 0;
    dull += 0.4 * (backB - dull);
    a[n] = (x.l[n] + x.r[n]) * 0.7 + dull * 0.45;
    b[n] = backA;
  }
  return {l: a, r: b, d};
}

const wetL = reverb(room.l, 0), wetR = reverb(room.r, 23);
const slow = bounce(echoSlow, 16.5), fast = bounce(echoFast, (BEAT * 3) / 4);       // three quarters of a beat: the list's, then the fast one's
const out: Mix = mix();
for (let n = 0; n < N; n++){
  const el = (n >= slow.d ? slow.l[n - slow.d] : 0) + (n >= fast.d ? fast.l[n - fast.d] : 0);
  const er = (n >= slow.d ? slow.r[n - slow.d] : 0) + (n >= fast.d ? fast.r[n - fast.d] : 0);
  out.l[n] = dry.l[n] + wetL[n] * 3.2 + el * 0.6;
  out.r[n] = dry.r[n] + wetR[n] * 3.2 + er * 0.6;
}

// The music bed, if one was named: a 48 kHz, 16-bit, two-channel WAV whose
// first sample is the video's first frame. It is muffled and low under the
// terminal, opens up as the camera goes in, steps back for "That's the list."
// and for the heart, and stops with everything else at the cut to black.
if (BED){
  const file = readFileSync(BED);
  let fmt = -1, data = -1, size = 0;
  for (let p = 12; p + 8 <= file.length;){
    const id = file.toString('latin1', p, p + 4), len = file.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = p + 8;
    if (id === 'data'){ data = p + 8; size = Math.min(len, file.length - data); break; }
    p += 8 + len + (len % 2);
  }
  if (fmt < 0 || data < 0 || file.readUInt16LE(fmt) !== 1 || file.readUInt16LE(fmt + 2) !== 2 || file.readUInt32LE(fmt + 4) !== SR || file.readUInt16LE(fmt + 14) !== 16)
    throw new Error(`${BED}: the bed has to be a ${SR} Hz, 16-bit, two-channel WAV`);
  const count = Math.min(Math.floor(size / 4), at(T.black)), gain = Number(process.argv[5] ?? 1);
  const line = (f: number, a: number, b: number) => Math.min(1, Math.max(0, (f - a) / (b - a)));
  let l1 = 0, l2 = 0, r1 = 0, r2 = 0;
  for (let n = 0; n < count; n++){
    const f = (n / SR) * FPS;
    const l = file.readInt16LE(data + n * 4) / 32768, r = file.readInt16LE(data + n * 4 + 2) / 32768;
    l1 += 0.06 * (l - l1); l2 += 0.06 * (l1 - l2); r1 += 0.06 * (r - r1); r2 += 0.06 * (r1 - r2);      // what is under about 450 Hz: the music heard through a wall
    const open = line(f, T.zoom, T.landed);
    const level = lerp(0.6, 1, open) * (1 - 0.72 * line(f, T.met - 2, T.met + 8) * (1 - line(f, T.no - 8, T.no))) * (1 - 0.3 * line(f, T.heart, T.heart + 30) * (1 - line(f, T.burst - 6, T.burst)));
    out.l[n] += lerp(l2, l, open) * level * gain;
    out.r[n] += lerp(r2, r, open) * level * gain;
  }
}

// The break-up: for one beat the sound is chopped the way the picture is (the same two-frame slots), then cut dead.
{
  const g0 = at(T.glitch), g1 = at(T.black), slot = sec(2 / FPS), cut = dice(77);
  for (let s = g0; s < g1; s += slot){
    const x = (s - g0) / (g1 - g0), pick = cut(), end = Math.min(g1, s + slot);
    if (pick < 0.25 + 0.5 * x){ for (let n = s; n < end; n++){ out.l[n] = 0; out.r[n] = 0; } }                                  // a hole
    else if (pick < 0.75){ const piece = sec(0.018); for (let n = s + piece; n < end; n++){ out.l[n] = out.l[n - piece]; out.r[n] = out.r[n - piece]; } }   // a stutter
    else { const hold = 10; for (let n = s; n < end; n++) if ((n - s) % hold){ out.l[n] = out.l[n - 1]; out.r[n] = out.r[n - 1]; } }       // crushed
    if (cut() < 0.6){
      const f = 300 * Math.pow(2, Math.floor(cut() * 30) / 7), len = Math.floor((end - s) * (0.3 + cut() * 0.6)), pan = cut();
      for (let n = 0; n < len; n++){ const v = (Math.sin((TAU * f * n) / SR) > 0 ? 1 : -1) * 0.06 * Math.min(1, n / 60, (len - n) / 60); out.l[s + n] += v * (1 - pan); out.r[s + n] += v * pan; }
    }
  }
  for (let n = g1, stop = at(T.pager); n < stop; n++){ out.l[n] = 0; out.r[n] = 0; }
}

let rounded = 0;      // how many samples the limiter had to round off
// Finishing: nothing below hearing, gentle limiting, a fade at each end, and one overall level.
{
  const fadeIn = sec(0.05), fadeOut = sec(1.1), level = Number(process.argv[3] ?? 1);
  for (const ch of [out.l, out.r]){
    let lo = 0;
    for (let n = 0; n < N; n++){
      lo += 0.0037 * (ch[n] - lo);                                   // takes out what is under about 28 Hz
      let v = (ch[n] - lo) * 2.2 * level;
      v = Math.abs(v) < 0.5 ? v : Math.sign(v) * (0.5 + 0.38 * Math.tanh((Math.abs(v) - 0.5) / 0.38));     // clean up to half scale, rounded off above, never past 0.88
      if (Math.abs(v) > 0.5) rounded++;
      ch[n] = v * Math.min(1, n / fadeIn, (N - n) / fadeOut);
    }
  }
}

// A plain 16-bit stereo WAV.
const path = process.argv[2] ?? 'public/between/sound.wav';
const wav = Buffer.alloc(44 + N * 4);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
let peak = 0;
for (let n = 0; n < N; n++){
  const l = Math.max(-1, Math.min(1, out.l[n])), r = Math.max(-1, Math.min(1, out.r[n]));
  peak = Math.max(peak, Math.abs(l), Math.abs(r));
  wav.writeInt16LE(Math.round(l * 32767), 44 + n * 4); wav.writeInt16LE(Math.round(r * 32767), 46 + n * 4);
}
writeFileSync(path, wav);
console.log(`${path}: ${(N / SR).toFixed(2)} s, peak ${(20 * Math.log10(peak)).toFixed(1)} dB, ${((100 * rounded) / (2 * N)).toFixed(2)}% of samples rounded off by the limiter`);
