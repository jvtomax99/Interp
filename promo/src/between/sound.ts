// The sound of "Between assignments", made from arithmetic alone: no samples,
// no library, nothing bought. It reads the same timeline the picture does, so
// every sound lands on its frame.
//
// `npm run between:sound` runs this file and writes public/between/sound.wav,
// which the composition plays. Change a beat in timeline.ts and run it again.
//
// node out/sound.cjs <out.wav> [level] [bed.wav] [bed level] [bed from]: with
// a bed (a music track made elsewhere, already cut to the video's beat by
// between-assignments/fit-bed.py) the effects here play over that music
// instead of over the music written below. "bed from" is the frame the bed
// begins at: before it, the music written here still plays. BETWEEN_ONLY=music
// in the environment writes the music below by itself.
//
// BETWEEN_SFX=<folder> plays the sound effects made by a model (ElevenLabs,
// 2026-12-12) in place of their coded twins, where the folder has them
// ("made sounds", below). Without it the sound is what arithmetic makes, the
// same to the sample as before they existed. BETWEEN_ONLY=<effect> (boom,
// whoosh, crash, ...) writes that effect by itself, to measure it.
//
// BETWEEN_CUT=60 in the environment makes the sound of the 60-second cut
// instead (the timeline's SHORT). Everything below is still placed by the long
// cut's frames: `at` puts each sound where its moment falls in the cut being
// made, a sound whose moment was left out is not made, and one that spans a
// stretch going by at twice the speed is half as long. That cut has no music
// of its own after "No.": written to the long cut's bars, it would come out
// in pieces. It wants a bed.
//
// How it is laid out: small instruments (a key click, a bell, a pad, a kick)
// write into three mixes: dry, one sent to a room (reverb) and one sent to an
// echo. The score below plays them, section by section, in the video's order.

import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {dice} from './shapes';
import {BAR, BEAT, BEEPS, BRAIN_LINE, CAMPUS, ER, CHART, FIGURES, FLASH, FLIP, FPS, GROWS, LAST, LONG, SHORT, STING, T, TERMINAL, TICK, TICKS60, TYPING, campusAt, namedAt, wordAt} from './timeline';
import type {Said} from './timeline';

const cut = process.env.BETWEEN_CUT === '60' ? SHORT : LONG;      // which length of the video this is the sound of
const SAY = cut.say;                                             // its lines, which are in its own frames
const SR = 48000;
const N = Math.ceil((cut.frames / FPS) * SR);
let raw = false;                                                // the flash-forward that opens the 60-second cut is written in that cut's own frames
const at = (frame: number) => Math.round(((raw ? frame : cut.own(frame)) / FPS) * SR);      // a moment of the long cut, as a sample of this cut's sound
const gone = (frame: number) => !raw && !cut.shows(frame);      // that moment was left out of this cut
// A sound with a length: all of it if it begins in the cut; from the next frame that is in the cut if it begins in
// a stretch that was left out and ends after it; none of it if it ends in there too.
const span = (from: number, to: number): [number, number] | null => {
  if (!gone(from)) return [from, to];
  const back = cut.long(cut.own(from));
  return to > back ? [back, to] : null;
};
const sec = (s: number) => Math.round(s * SR);
const hz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);      // a note number (69 = the A above middle C) as a pitch
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// The dice: everything left to chance here (a key's pitch, the hiss in a rush of air, which bell rings) is rolled with
// these, in the order the score asks. Both cuts play the same opening and the same ending, and a sound is only the
// same if it is rolled the same. So the 60-second cut, whose middle asks for fewer rolls, is told how many the long
// cut has made by the time it reaches each of three places (its last typed lines, "No." and the pager) and picks the dice up
// there: `step`. It finds out by running this file once more as the long cut with BETWEEN_DICE set, which makes no
// sound file and only counts. (These dice move on by the same amount at every roll, so a place in their run is a seed.)
const SEED = 1207, EACH = 0x6D2B79F5, COUNTING = !!process.env.BETWEEN_DICE;
let rolled = 0, roll = dice(SEED);
const die = () => { rolled++; return roll(); };
const white = () => die() * 2 - 1;
const places: Record<string, number> = {};
const told: Record<string, number> = cut.id === 'long' ? {} : JSON.parse(execFileSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)],
  {env: {...process.env, BETWEEN_CUT: '', BETWEEN_DICE: '1'}, encoding: 'utf8'}));
function step(place: string){
  if (cut.id === 'long'){ places[place] = rolled; return; }
  if (!(place in told)) throw new Error(`the long cut never said how many rolls it had made at "${place}"`);
  rolled = told[place]; roll = dice((SEED + Math.imul(rolled, EACH)) >>> 0);
}

const BED = process.argv[4];                                   // a music bed to play instead of the music written here
const BED_FROM = Number(process.argv[6] ?? 0);                 // the frame it comes in at: the music written here plays until then
const ALONE = process.env.BETWEEN_ONLY === 'music';            // or: write this music by itself, with no effects over it
const SOLO = ALONE ? '' : process.env.BETWEEN_ONLY ?? '';      // or one effect by itself (its name, as `tagged` gives it), to measure it
let playing = '';                                              // the effect whose sounds are being written ('' for the music and the rest)
let mute = false;                                              // roll a sound's dice and write nothing: a made sound is playing in its place
let inMusic = false;

type Mix = {l: Float32Array; r: Float32Array};
const mix = (): Mix => ({l: new Float32Array(N), r: new Float32Array(N)});
const dry = mix(), room = mix(), echoSlow = mix(), echoFast = mix();      // two echoes: the list keeps its own time, everything after the dive keeps the fast beat's
type Sends = {dry?: number; room?: number; echo?: number};

// One sound: `fn` gives its value sample by sample; `pan` is -1 (left) to 1.
function voice(start: number, len: number, pan: number, to: Sends, fn: (i: number, t: number) => number){
  if (ALONE && !inMusic) return;
  if (SOLO && playing !== SOLO) return;
  const a = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4, gl = Math.cos(a), gr = Math.sin(a);
  const d = to.dry ?? 1, w = to.room ?? 0, e = to.echo ?? 0, echo = start < at(T.dive) ? echoSlow : echoFast;
  for (let i = 0; i < len; i++){
    const k = start + i;
    if (k >= N) break;
    const v = fn(i, i / SR);
    if (k < 0 || mute) continue;
    if (d){ dry.l[k] += v * gl * d; dry.r[k] += v * gr * d; }
    if (w){ room.l[k] += v * gl * w; room.r[k] += v * gr * w; }
    if (e){ echo.l[k] += v * gl * e; echo.r[k] += v * gr * e; }
  }
}
const rise = (t: number, a: number) => (t >= a ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * t) / a));       // a soft start, so nothing clicks
// A wave rounded off at the top. That adds overtones, and overtones are what make a low note audible on a phone's speaker.
const soft = (x: number, drive: number) => Math.tanh(x * drive) / Math.tanh(drive);
// One step of a saw wave with its corners taken off (so it does not ring falsely at the top): `ph` is where it is in its cycle, `inc` how far it moves a sample.
const saw = (ph: number, inc: number) => {
  let v = 2 * ph - 1;
  if (ph < inc){ const x = ph / inc; v -= x + x - x * x - 1; } else if (ph > 1 - inc){ const x = (ph - 1) / inc; v -= x * x + x + x + 1; }
  return v;
};

// ------------------------------------------------------------ instruments

// A key going down: a tick, a little knock, the board under it, and the key coming back up a moment later.
function key(frame: number, gain = 1, bright = 0){
  if (gone(frame)) return;
  const f0 = 1900 + die() * 1500 + bright * 1800, body = 170 + die() * 80, g = 2 * Math.sin((Math.PI * f0) / SR);
  const board = 300 + die() * 90, up = sec(0.05 + die() * 0.03);
  let lp = 0, bp = 0;
  voice(at(frame) + Math.floor(die() * 160), sec(0.12), (die() - 0.5) * 0.5, {dry: 1, room: 0.1}, (i, t) => {
    const n = white() * (Math.exp(-t * 800) + (i > up ? 0.28 * Math.exp(-((i - up) / SR) * 900) : 0));
    lp += g * bp; const hp = n - lp - 0.6 * bp; bp += g * hp;
    return (bp * 0.55 + (Math.sin(TAU * body * t) * Math.exp(-t * 120) * 0.3 + Math.sin(TAU * board * t) * Math.exp(-t * 75) * 0.2) * (1 - bright)) * 0.3 * gain;
  });
}
// `own`: the line's frames are the cut's own (what is said after the terminal), not the long cut's.
function typing(line: Said, gain = 1, bright = 0, own = false){
  const rate = line.rate ?? TYPING;
  for (let k = 1; k <= line.text.length; k++) if (line.text[k - 1] !== ' ' || k % 2) key(own ? cut.long(line.at + k / rate) : line.at + k / rate, gain * (0.75 + die() * 0.5), bright);
}

// The Hub speaking: two or three soft round notes.
function blip(frame: number, notes: number[], gain = 1){
  if (gone(frame)) return;
  notes.forEach((n, k) => {
    const f = hz(n);
    voice(at(frame) + sec(0.075 * k), sec(0.6), 0, {dry: 1, room: 0.4, echo: 0.25}, (_, t) =>
      (Math.sin(TAU * f * t) + 0.22 * Math.sin(2 * TAU * f * t) * Math.exp(-t * 22)) * rise(t, 0.004) * Math.exp(-t * 8.5) * 0.11 * gain);
  });
}

// A small bell: the tick of a checkbox.
function bell(frame: number, note: number, gain = 1, pan = 0, long = 1){
  if (gone(frame)) return;
  const f = hz(note), parts = [[1, 1, 3.2], [2.76, 0.4, 5.5], [5.4, 0.2, 9], [8.93, 0.08, 14]];
  voice(at(frame), sec(1.7 * long), pan, {dry: 1, room: 0.55, echo: 0.25}, (_, t) => {
    let v = 0;
    for (const [ratio, amp, fall] of parts) if (f * ratio < 15000) v += Math.sin(TAU * f * ratio * t) * amp * Math.exp((-t * fall) / long);
    return v * rise(t, 0.002) * 0.062 * gain;
  });
}

// A plucked note, for the running lines.
function pluck(frame: number, note: number, gain = 1, pan = 0, fall = 9, bright = 0.3){
  if (gone(frame)) return;
  const f = hz(note);
  voice(at(frame), sec(Math.min(1.3, 5 / fall + 0.12)), pan, {dry: 1, room: 0.3, echo: 0.32}, (_, t) => {
    const ph = f * t, tri = 2 * Math.abs(2 * (ph - Math.floor(ph + 0.5))) - 1;
    return (tri * (1 - bright) + Math.sin(TAU * f * t) * 0.5 + Math.sin(2 * TAU * f * t) * bright * Math.exp(-t * fall * 1.5)) * rise(t, 0.003) * Math.exp(-t * fall) * 0.07 * gain;
  });
}

// The same idea, brighter, for the fast music: a saw wave through a filter that snaps shut. `open` is how bright, 0..1.
function zap(frame: number, note: number, gain = 1, pan = 0, open = 0.5){
  if (gone(frame)) return;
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
  const kept = span(from, to); if (!kept) return; [from, to] = kept;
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
  const kept = span(from, to); if (!kept) return; [from, to] = kept;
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
  if (gone(frame)) return;
  const f = hz(note), len = at(frame + frames) - at(frame);
  voice(at(frame), len + sec(0.06), 0, {dry: 1}, (i, t) => {
    const ph = TAU * f * t, end = i < len ? 1 : Math.max(0, 1 - (i - len) / sec(0.06));
    return (0.7 * Math.sin(ph) + 0.6 * Math.sin(2 * ph) * Math.exp(-t * 3) + 0.4 * Math.sin(3 * ph) * Math.exp(-t * 4) + 0.26 * Math.sin(4 * ph) * Math.exp(-t * 6) + 0.16 * Math.sin(5 * ph) * Math.exp(-t * 8) + 0.1 * Math.sin(6 * ph) * Math.exp(-t * 10)) * rise(t, 0.006) * Math.exp(-t * 2.4) * end * 0.17 * gain;
  });
}

function kick(frame: number, gain = 1){
  if (gone(frame)) return;
  voice(at(frame), sec(0.3), 0, {dry: 1}, (_, t) => {
    const ph = TAU * (46 * t + (95 * (1 - Math.exp(-t * 36))) / 36);
    return (Math.sin(ph) * Math.exp(-t * 13) + Math.sin(ph * 2) * Math.exp(-t * 34) * 0.4 + Math.sin(ph * 4) * Math.exp(-t * 60) * 0.2 + white() * Math.exp(-t * 400) * 0.25) * rise(t, 0.0015) * 0.34 * gain;
  });
}
function hat(frame: number, gain = 1, pan = 0.2){
  if (gone(frame)) return;
  let last = 0;
  voice(at(frame), sec(0.05), pan, {dry: 1, room: 0.1}, (_, t) => { const n = white(), v = n - last; last = n; return v * Math.exp(-t * 130) * 0.05 * gain; });
}
function clap(frame: number, gain = 1){
  if (gone(frame)) return;
  const g = 2 * Math.sin((Math.PI * 1700) / SR); let lp = 0, bp = 0;
  voice(at(frame), sec(0.2), 0, {dry: 1, room: 0.35}, (_, t) => {
    const flutter = t < 0.03 ? 0.4 + 0.6 * Math.abs(Math.sin(TAU * 95 * t)) : 1;
    lp += g * bp; const hp = white() - lp - 0.9 * bp; bp += g * hp;
    return bp * flutter * Math.exp(-t * 26) * 0.1 * gain;
  });
}

// Moving air: noise through a filter whose pitch slides from one place to another. Two things make it sound like
// something going past and not like a hiss: a short echo of itself whose delay slides (`jet`: the hollow sweep of a
// plane overhead), and a second lot of air heard only at the sides, so it is as wide as the picture.
function codedWhoosh(from: number, to: number, o: {f: [number, number]; gain?: number; peak?: number; pan?: [number, number]; q?: number; room?: number; wobble?: number; jet?: number}){
  if (ALONE && !inMusic) return;
  if (SOLO && playing !== SOLO) return;
  const kept = span(from, to); if (!kept) return; [from, to] = kept;
  const start = at(from), len = at(to) - start, peak = o.peak ?? 0.7, q = o.q ?? 0.8, pan = o.pan ?? [0, 0], fade = sec(0.004), jet = o.jet ?? 0.5;
  const line = new Float32Array(512);
  let lp = 0, bp = 0, lp2 = 0, bp2 = 0, w = 0;
  for (let i = 0; i < len; i++){
    const k = start + i;
    const x = i / len, t = i / SR;
    let fc = o.f[0] * Math.pow(o.f[1] / o.f[0], x);
    if (o.wobble) fc *= Math.pow(2, 0.7 * Math.sin(TAU * o.wobble * t));
    const g = 2 * Math.sin((Math.PI * Math.min(fc, 7000)) / SR);
    lp += g * bp; const hp = white() - lp - q * bp; bp += g * hp;
    lp2 += g * bp2; const hp2 = white() - lp2 - q * bp2; bp2 += g * hp2;
    line[w] = bp;
    const d = 26 + 200 * (0.5 + 0.5 * Math.cos(Math.PI * x)), d0 = Math.floor(d), back = line[(w - d0) & 511] * (1 - (d - d0)) + line[(w - d0 - 1) & 511] * (d - d0);
    w = (w + 1) & 511;
    if (k < 0 || k >= N || mute) continue;
    const env = (x < peak ? Math.pow(x / peak, 2) : Math.pow((1 - x) / (1 - peak + 1e-6), 1.5)) * Math.min(1, (len - i) / fade) * 0.16 * (o.gain ?? 1);
    const a = ((lerp(pan[0], pan[1], x) + 1) * Math.PI) / 4, v = (bp + jet * back) * env * (1 - 0.25 * jet), side = bp2 * env * 0.42, wet = o.room ?? 0.35;
    dry.l[k] += v * Math.cos(a) + side; dry.r[k] += v * Math.sin(a) - side;
    room.l[k] += (v * Math.cos(a) + side) * wet; room.r[k] += (v * Math.sin(a) - side) * wet;
  }
}

// Something landing: a low drop and a burst of air.
function impact(frame: number, gain = 1){
  if (gone(frame)) return;
  let z = 0;
  voice(at(frame), sec(1.5), 0, {dry: 1, room: 0.5}, (_, t) => {
    const ph = TAU * (34 * t + (60 * (1 - Math.exp(-t * 8))) / 8);
    z += 0.07 * (white() - z);
    return ((Math.sin(ph) + 0.4 * Math.sin(2 * ph) * Math.exp(-t * 5)) * Math.exp(-t * 3.4) * 0.5 + z * Math.exp(-t * 5.5) * 1.5) * rise(t, 0.003) * 0.42 * gain;
  });
}
function codedCrash(frame: number, gain = 1){
  if (gone(frame)) return;
  let last = 0;
  voice(at(frame), sec(1.6), 0, {dry: 1, room: 0.6}, (_, t) => { const n = white(), v = n - last * 0.85; last = n; return v * rise(t, 0.002) * Math.exp(-t * 3.6) * 0.035 * gain; });
}

// Something big landing: the hit of a film trailer. Six things at once: a note that drops to the bottom of hearing
// (rounded off, so a phone plays its overtones), a knock with its octave, the body of the blow (a burst of air between
// about 150 Hz and 1.3 kHz: the part of a hit a small speaker can play), a crack, a rumble out to either side, and air
// that hangs in the room afterwards. `long` stretches what rings on: 1 for a hit with space after it, less for one in a
// crowd. The lowest note is kept in check: it is what a limiter hears most and a phone hears least, and too much of it
// turns the rest of the hit down.
function codedBoom(frame: number, gain = 1, long = 1){
  if (gone(frame)) return;
  const start = at(frame);
  voice(start, sec(2.4 * long), 0, {dry: 1, room: 0.3}, (_, t) => {
    const drop = TAU * (37 * t + (70 * (1 - Math.exp(-t * 16))) / 16), knock = TAU * (64 * t + (150 * (1 - Math.exp(-t * 34))) / 34);
    return (soft(Math.sin(drop) * Math.exp((-t * 2.6) / long), 2.6) * 0.36 * Math.exp((-t * 1.1) / long)
      + soft(Math.sin(knock) + 0.55 * Math.sin(2 * knock) * Math.exp(-t * 24), 1.8) * Math.exp(-t * 13) * 0.6) * rise(t, 0.002) * 0.34 * gain;
  });
  let b1 = 0, b2 = 0;
  voice(start, sec(0.8 * long), 0, {dry: 1, room: 0.6}, (_, t) => {
    const n = white(); b1 += 0.16 * (n - b1); b2 += 0.02 * (n - b2);      // under about 1.3 kHz, less what is under about 150 Hz
    return (b1 - b2) * Math.exp((-t * 7) / long) * rise(t, 0.002) * 0.4 * gain;
  });
  let c1 = 0, c2 = 0; const gc = 2 * Math.sin((Math.PI * 2300) / SR);
  voice(start, sec(0.18), 0, {dry: 1, room: 0.5}, (_, t) => { c1 += gc * c2; const hp = white() - c1 - 0.9 * c2; c2 += gc * hp; return c2 * Math.exp(-t * 42) * 0.24 * gain; });
  for (const side of [-0.75, 0.75]){
    let z = 0, z2 = 0, air = 0;
    voice(start, sec(1.9 * long), side, {dry: 1, room: 0.7}, (_, t) => {
      const n = white();
      z += 0.035 * (n - z); z2 += 0.035 * (z - z2);                // what is under about 270 Hz
      air += 0.5 * (n - air);                                       // and, taken away from the noise, what is left at the very top
      return (z2 * Math.exp((-t * 4.2) / long) * 5.2 + (n - air) * Math.exp((-t * 6.5) / long) * 0.035) * rise(t, 0.004) * 0.42 * gain;
    });
  }
}

// A wall of low brass, the trailer's "braam": saw waves on a note, on the octave under it and on its fifth, a hair
// apart, driven hard, through a filter that snaps open and closes slowly. It sags a little in pitch as it dies.
function codedBraam(frame: number, note: number, seconds: number, gain = 1){
  if (gone(frame)) return;
  const start = at(frame), all = seconds * 1.5;
  for (const [off, pan, level] of [[-12.07, -0.5, 0.9], [-11.93, 0.5, 0.9], [0.06, -0.3, 1], [-0.06, 0.3, 1], [7.02, 0, 0.45], [12, 0, 0.3]] as const){
    let ph = die(), z1 = 0, z2 = 0;
    voice(start, sec(all), pan, {dry: 1, room: 0.45}, (_, t) => {
      const inc = hz(note + off - 0.5 * Math.pow(t / all, 2)) / SR;
      ph += inc; if (ph >= 1) ph -= 1;
      const open = Math.exp((-t * 2.2) / seconds), k = 1 - Math.exp((-TAU * (160 + 2600 * open * rise(t, 0.03))) / SR);
      z1 += k * (saw(ph, inc) - z1); z2 += k * (z1 - z2);
      return soft(z2 * (1 + 0.12 * Math.sin(TAU * 31 * t)), 2.4) * rise(t, 0.012) * Math.exp((-t * 2.6) / seconds) * Math.min(1, (all - t) / 0.02) * 0.06 * level * gain;
    });
  }
}

// A shimmer: dozens of tiny high notes from a chord, scattered across the picture, more of them early than late.
function codedSparkle(from: number, to: number, notes: number[], gain = 1, count = 36){
  const kept = span(from, to); if (!kept) return; [from, to] = kept;
  for (let k = 0; k < count; k++){
    const f = hz(notes[Math.floor(die() * notes.length)] + 12 * Math.floor(die() * 2)), when = Math.round(lerp(at(from), at(to), Math.pow(die(), 1.4))), pan = die() * 1.8 - 0.9, loud = 0.4 + die() * 0.6;
    voice(when, sec(0.5), pan, {dry: 1, room: 0.7, echo: 0.3}, (_, t) => (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 30)) * rise(t, 0.002) * Math.exp(-t * 14) * 0.03 * loud * gain);
  }
}

// A party popper: the crack, the puff of air, and then paper coming down on both sides, its hiss coming and going as the pieces turn over.
function codedPopper(frame: number, gain = 1, crack = true){
  if (gone(frame)) return;
  let last = 0, z = 0;
  (crack ? run : hush)(() => voice(at(frame), sec(0.16), 0, {dry: 1, room: 0.5}, (_, t) => {
    const n = white(), hp = n - last; last = n; z += 0.2 * (n - z);
    return (hp * Math.exp(-t * 130) * 0.5 + z * Math.exp(-t * 38) * 0.9 + Math.sin(TAU * (150 * t + (220 * (1 - Math.exp(-t * 60))) / 60)) * Math.exp(-t * 40) * 0.6) * 0.2 * gain;
  }));
  for (const side of [-0.7, 0.7]){
    let low = 0, flap = 0, next = 0, target = 0;
    voice(at(frame) + sec(0.05), sec(1.3), side, {dry: 1, room: 0.3}, (i, t) => {
      if (i >= next){ target = die(); next = i + sec(0.02 + die() * 0.035); }
      flap += 0.004 * (target - flap);
      const n = white(); low += 0.45 * (n - low);
      return (n - low) * flap * flap * Math.exp(-t * 2.6) * rise(t, 0.05) * 0.1 * gain;
    });
  }
}

// The black bars of the cinema screen closing in: a slide, and a clunk as they stop.
function codedShutter(from: number, to: number, gain = 1){
  const kept = span(from, to); if (!kept) return; [from, to] = kept;
  const start = at(from), len = at(to) - start; let lp = 0, bp = 0;
  voice(start, len, 0, {dry: 1, room: 0.3}, (i) => {
    const x = i / len, g = 2 * Math.sin((Math.PI * lerp(500, 1300, x)) / SR);
    lp += g * bp; const hp = white() - lp - 0.25 * bp; bp += g * hp;
    return bp * Math.sin(Math.PI * Math.min(1, x * 1.15)) * 0.05 * gain;
  });
  voice(at(to) - sec(0.01), sec(0.25), 0, {dry: 1, room: 0.4}, (_, t) => (soft(Math.sin(TAU * (58 * t + (90 * (1 - Math.exp(-t * 50))) / 50)), 2) * Math.exp(-t * 22) * 0.6 + white() * Math.exp(-t * 500) * 0.3) * 0.3 * gain);
}

// A fingertip on Dr. Smiley's head: a soft knock (he is not made of glass) and a bright note that says he felt it.
function tap(frame: number, note: number, gain = 1){
  if (gone(frame)) return;
  let z = 0, z2 = 0;
  voice(at(frame), sec(0.22), 0.1, {dry: 1, room: 0.35}, (_, t) => {
    const n = white(); z += 0.3 * (n - z); z2 += 0.05 * (n - z2);
    const knock = Math.sin(TAU * (190 * t + (260 * (1 - Math.exp(-t * 70))) / 70)) * Math.exp(-t * 38);
    return ((z - z2) * Math.exp(-t * 160) * 0.9 + soft(knock, 1.6) * 0.8) * rise(t, 0.001) * 0.3 * gain;
  });
  bell(frame, note, 0.7 * gain, 0.15, 0.7);
}

// A clock (round 16): a click that rings for a moment like a small piece of metal, the tock a little lower. `heavy` is
// the clunk of the clock being charged: lower, longer, with a knock under it a phone can play.
function codedTick(frame: number, gain = 1, tock = false, heavy = false){
  if (gone(frame)) return;
  const f0 = heavy ? 760 : tock ? 1320 : 1760, g = 2 * Math.sin((Math.PI * f0) / SR), q = heavy ? 0.05 : 0.02;
  let lp = 0, bp = 0;
  voice(at(frame), sec(heavy ? 0.3 : 0.12), heavy ? 0 : tock ? -0.12 : 0.12, {dry: 1, room: heavy ? 0.3 : 0.18}, (_, t) => {
    const n = t < 0.0004 ? Math.sin((Math.PI * t) / 0.0004) : 0;          // struck the same every time (no dice: each tick as loud as the last)
    lp += g * bp; const hp = n - lp - q * bp; bp += g * hp;
    const knock = heavy ? soft(Math.sin(TAU * (110 * t + (90 * (1 - Math.exp(-t * 60))) / 60)) * Math.exp(-t * 30), 1.5) : 0;
    return (bp * Math.exp(-t * (heavy ? 22 : 45)) * 0.3 + knock * 0.5) * rise(t, 0.0005) * 0.5 * gain;
  });
}

// One beat of a heart: the first sound low and long, the second higher and short. Rounded off, so there is more of it in the middle, where a phone can play it.
function thump(frame: number, gain = 1, second = false){
  if (gone(frame)) return;
  const f0 = second ? 62 : 50;
  let knock = 0, knock2 = 0;                                      // a soft knock in the middle, which is the part a phone's speaker can play
  voice(at(frame), sec(0.3), 0, {dry: 1, room: 0.22}, (_, t) => {
    const ph = TAU * (f0 * t + (34 * (1 - Math.exp(-t * 42))) / 42);
    knock += 0.07 * (white() * Math.exp(-t * (second ? 70 : 50)) - knock); knock2 += 0.07 * (knock - knock2);
    const tone = Math.sin(ph) + 0.6 * Math.sin(2 * ph) * Math.exp(-t * 14) + 0.45 * Math.sin(4 * ph) * Math.exp(-t * 22) + 0.3 * Math.sin(6 * ph) * Math.exp(-t * 30);
    return knock2 * 0.6 * gain + soft(tone * Math.exp(-t * (second ? 25 : 17)) * 0.6, 1.7) * rise(t, 0.004) * 0.4 * gain;
  });
}

// A tone that climbs, trembling faster as it goes.
function codedClimb(from: number, to: number, n0: number, n1: number, gain = 1){
  const kept = span(from, to); if (!kept) return; [from, to] = kept;
  const start = at(from), len = at(to) - start; let ph = 0, wob = 0;
  voice(start, len, 0, {dry: 1, room: 0.5}, (i) => {
    const x = i / len, f = hz(lerp(n0, n1, x * x));
    ph += (TAU * f) / SR; wob += (TAU * lerp(5, 17, x)) / SR;
    return (Math.sin(ph) + 0.3 * Math.sin(2 * ph) + 0.12 * Math.sin(3 * ph)) * (0.72 + 0.28 * Math.sin(wob)) * x * x * Math.min(1, (len - i) / sec(0.005)) * 0.075 * gain;
  });
  // and under it, an octave down, two saw waves a hair apart whose filter opens as they climb: an engine winding up
  for (const [off, pan] of [[-0.1, -0.5], [0.1, 0.5]] as const){
    let p2 = die(), z1 = 0, z2 = 0;
    voice(start, len, pan, {dry: 1, room: 0.4}, (i) => {
      const x = i / len, inc = hz(lerp(n0, n1, x * x) - 12 + off) / SR;
      p2 += inc; if (p2 >= 1) p2 -= 1;
      const k = 1 - Math.exp((-TAU * (300 + 5200 * x * x)) / SR);
      z1 += k * (saw(p2, inc) - z1); z2 += k * (z1 - z2);
      return z2 * x * x * Math.min(1, (len - i) / sec(0.005)) * 0.05 * gain;
    });
  }
}

// The pager: a hard electronic beep (nearly a square wave, so it cuts through anything), with the little chirp a cheap speaker gives each one.
function beep(frame: number, note: number, seconds: number, gain = 1){
  if (gone(frame)) return;
  const f = hz(note), len = sec(seconds);
  let ph = 0;
  voice(at(frame), len, 0, {dry: 1, room: 0.3}, (i, t) => {
    ph += (TAU * f * (1 - 0.03 * Math.exp(-t * 300))) / SR;
    return (Math.sin(ph) + 0.33 * Math.sin(3 * ph) + 0.2 * Math.sin(5 * ph)) * Math.min(1, i / sec(0.002), (len - i) / sec(0.006)) * 0.085 * gain;
  });
}
// And its motor, rattling on whatever it was left on: a low buzz in short pulses, each with a clack.
function codedBuzz(from: number, to: number, gain = 1){
  const kept = span(from, to); if (!kept) return; [from, to] = kept;
  const start = at(from), len = at(to) - start, g = 2 * Math.sin((Math.PI * 1500) / SR); let lp = 0, bp = 0;
  voice(start, len, 0, {dry: 1, room: 0.25}, (i, t) => {
    const cyc = (t * 172) % 1, pulse = cyc < 0.35 ? Math.sin((Math.PI * cyc) / 0.35) : 0;
    lp += g * bp; const hp = white() * pulse - lp - 0.7 * bp; bp += g * hp;
    const hum = soft(Math.sin(TAU * 172 * t) + 0.5 * Math.sin(TAU * 344 * t), 3);
    return (hum * 0.5 + bp * 0.9) * (0.75 + 0.25 * Math.sin(TAU * 11 * t)) * Math.min(1, i / sec(0.012), (len - i) / sec(0.02)) * 0.07 * gain;
  });
}

// A firework opening: a thud with air in it, crackle, and a few high sparks.
function codedFirework(frame: number, gain = 1, pan = 0, crackle = true){
  if (gone(frame)) return;
  let z = 0;
  (crackle ? run : hush)(() => {
    voice(at(frame), sec(0.5), pan, {dry: 1, room: 0.6}, (_, t) => {
      const ph = TAU * (70 * t + (90 * (1 - Math.exp(-t * 30))) / 30);
      z += 0.3 * (white() - z);
      return (Math.sin(ph) * Math.exp(-t * 16) * 0.5 + z * Math.exp(-t * 20) * 0.9) * rise(t, 0.002) * 0.3 * gain;
    });
    for (let k = 0; k < 9; k++) key(frame + 3 + die() * 16, 0.32 * gain, 1);
  });
  for (let k = 0; k < 3; k++) bell(frame + 1 + die() * 8, [93, 96, 98, 101][Math.floor(die() * 4)], 0.16 * gain, pan + die() * 0.4 - 0.2, 0.9);
}

// ------------------------------------------------------------ made sounds
// Sound effects made by a model (ElevenLabs' sound effects, 2026-12-12; SCRIPT.md, "The made sound effects", has the
// words each was made from). between-assignments/sfx.py turns the downloads into BETWEEN_SFX/<name>.f32: 48 kHz, two
// channels, floats. They are not in the repository, which is public. Where one is there it plays in its coded twin's
// place, at the level measured for it (TRIM); where it is not, the coded one plays, as before. The coded one still rolls
// its dice, writing nothing (`hush`), so every other sound is the same to the sample. Three keep the coded sound with
// them, because the made one is mostly deep sound, which a phone's speaker cannot play: the big hit (the coded one
// whole, the made one under it for depth and a longer tail), the heartbeat (the coded knock, the made beat under it)
// and the pager's rattle (the same); and the climbs stay notes in the key, softer, with the made rush of air under them.

// Each effect's name goes with what it writes, so one effect can be written by itself (BETWEEN_ONLY) and measured;
// BETWEEN_CALLS=1 lists where each was asked for, and where each made sound played (first sample, last sample), for
// between-assignments/sfx-levels.py.
const CALLS = !!process.env.BETWEEN_CALLS && !COUNTING, STRETCHES = new Set(['whoosh', 'sparkle', 'shutter', 'climb', 'buzz']);
function tagged<F extends (first: number, ...rest: never[]) => void>(name: string, f: F): F {
  return ((...a: unknown[]) => {
    const f0 = a[0] as number;
    if (CALLS){ const k = STRETCHES.has(name) ? span(f0, a[1] as number) : gone(f0) ? null : [f0, f0]; if (k) process.stderr.write(`call\t${name}\t${at(k[0])}\t${at(k[1])}\n`); }
    const was = playing; playing = name;
    try { (f as unknown as (...x: unknown[]) => void)(...a); } finally { playing = was; }
  }) as unknown as F;
}
function hush(f: () => void){ const was = mute; mute = true; try { f(); } finally { mute = was; } }
const run = (f: () => void) => f();

const SFX = process.env.BETWEEN_SFX ?? '';
// on: where it starts to sound; end: where it stops; top: its loudest moment; starts: where each sound in it begins (all in seconds)
type Made = {name: string; l: Float32Array; r: Float32Array; n: number; on: number; end: number; top: number; starts: number[]};
const shelf: Record<string, Made | null> = {};
function made(name: string): Made | null {
  if (!SFX) return null;
  if (name in shelf) return shelf[name];
  let m: Made | null = null;
  try {
    const b = readFileSync(`${SFX}/${name}.f32`), f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = f.length >> 1;
    const l = new Float32Array(n), r = new Float32Array(n);
    for (let i = 0; i < n; i++){ l[i] = f[2 * i]; r[i] = f[2 * i + 1]; }
    const w = sec(0.01), level: number[] = [];                  // its level, a hundredth of a second at a time
    for (let i = 0; i + w <= n; i += w){ let s = 0; for (let j = i; j < i + w; j++) s += l[j] * l[j] + r[j] * r[j]; level.push(Math.sqrt(s / (2 * w))); }
    const most = Math.max(...level), near = (i: number) => (level[i - 1] ?? 0) + level[i] + (level[i + 1] ?? 0);
    let a = 0, z = level.length - 1, top = 0;
    while (a < z && level[a] < 0.1 * most) a++;
    while (z > a && level[z] < 0.1 * most) z--;
    for (let i = 0; i < level.length; i++) if (near(i) > near(top)) top = i;
    const starts: number[] = [];
    for (let i = 1; i < level.length; i++) if (level[i] > 0.25 * most && level[i - 1] <= 0.25 * most && (!starts.length || i * 0.01 - starts[starts.length - 1] > 0.12)) starts.push(i * 0.01);
    m = {name, l, r, n, on: a * 0.01, end: (z + 1) * 0.01, top: top * 0.01 + 0.005, starts};
    if (CALLS) process.stderr.write(`made\t${name}\t${m.on}\t${m.end}\t${m.top}\t${starts.join(',')}\n`);
  } catch { m = null; }
  return (shelf[name] = m);
}
// Plays a made sound from `from` to `until` (seconds into it) so that its moment `mark` falls on the video's sample
// `at0`. `back` plays it backwards (`from`, `until` and `mark` are then times in the backward sound); `rate` above 1
// plays it faster and higher. A fade at each end so nothing clicks; `pan` moves it from one side to the other; `low`
// takes out what is under that pitch (Hz), for a sound whose depth would only blur the mix.
type Play = {mark?: number; from?: number; until?: number; gain?: number; room?: number; pan?: [number, number]; back?: boolean; rate?: number; fadeIn?: number; fadeOut?: number; shape?: (t: number) => number; low?: number};
function play(m: Made, at0: number, o: Play = {}){
  if (ALONE && !inMusic) return;
  if (SOLO && playing !== SOLO) return;
  const rate = o.rate ?? 1, from = Math.max(0, o.from ?? 0), until = Math.min(m.n / SR, o.until ?? m.n / SR), mark = o.mark ?? 0;
  if (until <= from) return;
  const start = at0 + Math.round(((from - mark) / rate) * SR), count = Math.floor(((until - from) / rate) * SR);
  const fi = Math.max(1, sec(o.fadeIn ?? 0.004)), fo = Math.max(1, sec(o.fadeOut ?? 0.01)), g = o.gain ?? 1, w = o.room ?? 0.3, pan = o.pan ?? [0, 0];
  if (CALLS) process.stderr.write(`play\t${playing}\t${m.name}\t${start}\t${start + count}\n`);
  const read = (ch: Float32Array, x: number) => { const q = o.back ? m.n - 1 - x : x; return q >= 0 && q < m.n ? ch[q] : 0; };
  const cutLow = o.low ? 1 - Math.exp((-TAU * o.low) / SR) : 0, z = [0, 0, 0, 0];
  const below = (x: number, c: number) => { if (!cutLow) return x; z[c] += cutLow * (x - z[c]); const h = x - z[c]; z[c + 2] += cutLow * (h - z[c + 2]); return h - z[c + 2]; };
  for (let i = 0; i < count; i++){
    const k = start + i; if (k < 0) continue; if (k >= N) break;
    const pos = from * SR + i * rate, j = Math.floor(pos), part = pos - j;
    const env = Math.min(1, i / fi, (count - i) / fo) * g * (o.shape ? o.shape(i / SR) : 1);
    const p = Math.max(-1, Math.min(1, lerp(pan[0], pan[1], i / count))), gl = p > 0 ? 1 - p : 1, gr = p < 0 ? 1 + p : 1;
    const v = below(read(m.l, j) * (1 - part) + read(m.l, j + 1) * part, 0) * env * gl, u = below(read(m.r, j) * (1 - part) + read(m.r, j + 1) * part, 1) * env * gr;
    dry.l[k] += v; dry.r[k] += u; room.l[k] += v * w; room.r[k] += u * w;
  }
}
const vary = (frame: number, by: number) => 1 - by + 2 * by * ((frame * 0.6180339887) % 1);      // a little faster or slower each time, so a sound used again is not a copy

// How loud each made sound plays. Written by itself, its loudest twentieth of a second at each place it is used is
// matched to its coded twin's there (the middle of those), three ways: all of it, above 150 Hz (a laptop) and above
// 400 Hz (a phone); where those disagree, a phone comes first. Measured
// 2026-12-12 with between-assignments/sfx-levels.py. The metal hit and the floodlights have no twin: on a phone the
// metal is about as loud as the coded hit with it, and the lights a little over half.
const TRIM: Record<string, number> = {hit: 0.28, metal: 0.5, braam: 0.7, whoosh: 0.44, whooshBig: 0.95, riser: 0.24, crash: 0.19, sparkle: 1, heartbeat: 0.8, lights: 0.45, shutters: 0.08, buzz: 0.25, fireworks: 0.22, popper: 0.12};

// The names the score uses: each plays the made sound if there is one, and its coded twin if not.
const boom = tagged('boom', (frame: number, gain = 1, long = 1) => {
  const m = made('hit');
  if (!m || gone(frame)){ codedBoom(frame, gain, long); return; }
  codedBoom(frame, gain, long);                                                           // all of it: its middle is what a phone plays
  play(m, at(frame), {mark: m.on, from: m.on - 0.005, until: m.on + 3.2 * long, fadeOut: 0.8 * long, gain: gain * TRIM.hit, room: 0.3});
});
// A heavier hit, of metal, where the picture slams: the wall, each step it takes back, the kaleidoscope, the pager. Made only.
const slam = tagged('slam', (frame: number, gain = 1) => {
  const m = made('metal'); if (!m || gone(frame)) return;
  play(m, at(frame), {mark: m.on, from: m.on - 0.005, gain: gain * TRIM.metal, room: 0.4, fadeOut: 0.3});
});
// Floodlights coming on with the name. Made only.
const lights = tagged('lights', (frame: number, gain = 1) => {
  const m = made('lights'); if (!m || gone(frame)) return;
  play(m, at(frame), {mark: m.on, from: m.on - 0.01, gain: gain * TRIM.lights, room: 0.5, fadeOut: 0.3});
});
// The brass is in D, as the coded one is (sfx.py raised it from C), and dies away as the coded one does.
const braam = tagged('braam', (frame: number, note: number, seconds: number, gain = 1) => {
  const m = made('braam');
  if (!m || gone(frame)){ codedBraam(frame, note, seconds, gain); return; }
  hush(() => codedBraam(frame, note, seconds, gain));
  play(m, at(frame), {mark: m.on, from: m.on, until: m.on + seconds * 1.5, fadeIn: 0.012, fadeOut: 0.02, gain: gain * TRIM.braam, room: 0.45, shape: (t) => Math.exp((-t * 2.6) / seconds)});
});
// A rush of air. One that passes, swells into a hit or falls away after one is made: the fast one up to 0.8 s, the big
// one up to 3 s. A swell is the made sound played backwards, its dying away becoming the swell, with its loudest moment
// where the coded one's is. A long one that wobbles stays coded: it keeps moving for as long as it is asked to. What is
// under 120 Hz is taken out of them: the coded air has none, and on every swell it would only blur the hits.
const whoosh = tagged('whoosh', (from: number, to: number, o: Parameters<typeof codedWhoosh>[2]) => {
  const kept = span(from, to), big = made('whooshBig'), small = made('whoosh');
  const dur = kept ? (at(kept[1]) - at(kept[0])) / SR : 0;
  if (!kept || !big || !small || o.wobble || dur > 3){ codedWhoosh(from, to, o); return; }
  hush(() => codedWhoosh(from, to, o));
  const m = dur <= 0.8 ? small : big, peak = o.peak ?? 0.7, rate = vary(from, 0.08), at0 = at(kept[0]) + Math.round(peak * dur * SR);
  const gain = (o.gain ?? 1) * TRIM[m === small ? 'whoosh' : 'whooshBig'], room = o.room ?? 0.35, pan = o.pan ?? [0, 0], before = peak * dur * rate, after = (1 - peak) * dur * rate;
  if (peak >= 0.7){
    const mark = m.n / SR - m.top;
    play(m, at0, {back: true, mark, rate, from: mark - before, until: mark + after, fadeIn: Math.min(0.3, before / 3), fadeOut: Math.max(0.004, Math.min(0.05, after / 2)), gain, room, pan, low: 120});
  } else play(m, at0, {mark: m.top, rate, from: m.top - before, until: m.top + after, fadeIn: Math.min(0.1, before / 2 + 0.004), fadeOut: Math.min(0.25, after / 3), gain, room, pan, low: 120});
});
const crash = tagged('crash', (frame: number, gain = 1) => {
  const m = made('crash');
  if (!m || gone(frame)){ codedCrash(frame, gain); return; }
  hush(() => codedCrash(frame, gain));
  play(m, at(frame), {mark: m.on, from: m.on, until: m.on + 2.2, fadeOut: 0.6, rate: vary(frame, 0.04), gain: gain * TRIM.crash, room: 0.6});
});
const sparkle = tagged('sparkle', (from: number, to: number, notes: number[], gain = 1, count = 36) => {
  const m = made('sparkle'), kept = span(from, to);
  if (!m || !kept){ codedSparkle(from, to, notes, gain, count); return; }
  hush(() => codedSparkle(from, to, notes, gain, count));
  const dur = (at(kept[1]) - at(kept[0])) / SR;
  play(m, at(kept[0]), {mark: m.on, from: m.on, until: m.on + dur + 0.4, fadeOut: 0.5, gain: gain * TRIM.sparkle, room: 0.7});
});
// A heartbeat: the made one's first beat cut in two, its first sound and its second, each where the coded one plays,
// with the coded knock, whole, over it.
const beat = tagged('beat', (frame: number, gain = 1, second = 0) => {
  const m = made('heartbeat');
  if (!m || gone(frame) || m.starts.length < 2){ thump(frame, gain, !!second); return; }
  thump(frame, gain, !!second);                                                           // the knock a phone can play
  const [a, b] = m.starts;
  play(m, at(frame), second ? {mark: b, from: b - 0.02, until: b + 0.45, fadeOut: 0.15, gain: gain * TRIM.heartbeat, room: 0.22}
    : {mark: a, from: a - 0.02, until: b - 0.03, fadeOut: 0.05, gain: gain * TRIM.heartbeat, room: 0.22});
});
// The popper's bang is made; the paper coming down after it stays coded.
const popper = tagged('popper', (frame: number, gain = 1) => {
  const m = made('popper');
  if (!m || gone(frame)){ codedPopper(frame, gain); return; }
  codedPopper(frame, gain, false);
  play(m, at(frame), {mark: m.on, from: m.on - 0.003, gain: gain * TRIM.popper, room: 0.5, fadeOut: 0.2});
});
// The bars closing: the made clunk lands where the coded one does, as they stop.
const shutter = tagged('shutter', (from: number, to: number, gain = 1) => {
  const m = made('shutters'), kept = span(from, to);
  if (!m || !kept){ codedShutter(from, to, gain); return; }
  hush(() => codedShutter(from, to, gain));
  const dur = (at(kept[1]) - at(kept[0])) / SR;
  play(m, at(kept[1]), {mark: m.on, from: m.on - dur, fadeIn: 0.05, fadeOut: 0.2, gain: gain * TRIM.shutters, room: 0.3});
});
// The climbs stay notes in the key, a little softer, with the made rush of air under them, which stops dead on the hit.
const climb = tagged('climb', (from: number, to: number, n0: number, n1: number, gain = 1) => {
  const m = made('riser'), kept = span(from, to);
  if (!m || !kept){ codedClimb(from, to, n0, n1, gain); return; }
  codedClimb(from, to, n0, n1, gain * 0.6);
  const dur = (at(kept[1]) - at(kept[0])) / SR;
  play(m, at(kept[1]), {mark: m.end, from: m.end - dur, until: m.end, fadeIn: Math.min(0.3, dur / 3), fadeOut: 0.005, gain: gain * TRIM.riser, room: 0.5});
});
// The pager rattling on the desk: the coded rattle, and under it a piece of the made buzz (a low hum, which a phone
// barely plays) as long as each rattle.
const buzz = tagged('buzz', (from: number, to: number, gain = 1) => {
  const m = made('buzz'), kept = span(from, to);
  if (!m || !kept){ codedBuzz(from, to, gain); return; }
  codedBuzz(from, to, gain);                                                              // the rattle a phone can play
  const dur = (at(kept[1]) - at(kept[0])) / SR, s = m.on + 0.1;
  play(m, at(kept[0]), {mark: s, from: s, until: s + dur, fadeIn: 0.012, fadeOut: 0.02, gain: gain * TRIM.buzz, room: 0.25});
});
// A firework's bang and crackle are made, each a little higher or lower than the last; its high sparks stay coded,
// because they are notes in the key.
const tick = tagged('tick', codedTick);
const firework = tagged('firework', (frame: number, gain = 1, pan = 0) => {
  const m = made('fireworks');
  if (!m || gone(frame)){ codedFirework(frame, gain, pan); return; }
  codedFirework(frame, gain, pan, false);
  play(m, at(frame), {mark: m.on, from: m.on, until: m.on + 1.3, fadeOut: 0.5, rate: vary(frame, 0.12), gain: gain * TRIM.fireworks, room: 0.6, pan: [pan, pan]});
});

// ---------------------------------------------------------------- harmony
// D minor: home, B flat, F, C. Each chord: its bass note, the held notes, the notes the running line picks from.
type Chord = {bass: number; pad: number[]; run: number[]};
const Dm: Chord = {bass: 38, pad: [50, 57, 62, 65], run: [62, 65, 69, 74, 76]};
const Bb: Chord = {bass: 34, pad: [46, 53, 62, 65], run: [62, 65, 70, 74, 69]};
const F: Chord = {bass: 41, pad: [53, 57, 60, 65], run: [60, 65, 69, 72, 77]};
const C: Chord = {bass: 36, pad: [48, 55, 60, 64], run: [60, 64, 67, 72, 74]};
const Gm: Chord = {bass: 43, pad: [55, 58, 62, 67], run: [62, 67, 70, 74, 79]};
const D: Chord = {bass: 38, pad: [50, 57, 62, 66, 69], run: [62, 66, 69, 74, 78]};
// and D major's own, for the campus by day: G, B minor, A
const G: Chord = {bass: 43, pad: [55, 59, 62, 67], run: [62, 67, 71, 74, 79]};
const Bm: Chord = {bass: 35, pad: [47, 54, 59, 62], run: [59, 62, 66, 71, 74]};
const A: Chord = {bass: 33, pad: [45, 52, 57, 61], run: [57, 61, 64, 69, 73]};

// ------------------------------------------------------------------ score
// Two layers. The effects always play: keys, the Hub's voice, ticks, air,
// hits, the heartbeat, the pager. The music (chords, bass, drums, the running
// lines) is made here as well, unless a music bed is named on the command
// line: then that file plays in its place, from the frame it begins at, and
// this music stays silent from there on. Each stretch of music says where it starts.
// (The 60-second cut has none of this music after "No.", bed or no bed: see the top of the file.)
const music = (from: number, fn: () => void) => { if (BED ? from >= BED_FROM : cut.id !== 'long' && from >= T.no) return; inMusic = true; fn(); inMusic = false; };
const both = (fn: () => void) => { inMusic = true; fn(); inMusic = false; };      // music written here that a bed is glad of as well: it plays either way

// The conversation: his keys, the Hub's voice.
// The Hub's lines after "No." each get a few notes as they appear ("That's the list." and "No." have their own sounds below).
// THIRD: the written music is in D minor (its third is F). The bed that was made for this cut holds a D all the way and
// brings in a major third (F sharp) with its beat, from the chart on; the notes that sound over that stretch take it.
const THIRD = BED ? 78 : 77;
const TUNES: Record<string, number[]> = {
  'Watch this.': [74, 81], 'Corazón. In 3D.': [65, 69, 74], 'Too cute.': [72, 69], 'The real one.': [62, 69], 'It comes with a body.': [69, 72, 77], '30 parts, named in Spanish.': [72, 77, 81],
  'Exploded view.': [74, 81], 'Fine.': [69, 62], 'Oh, and I have a face.': [74, THIRD, 81], 'Double-tap my head.': [81, 81, 86], [BRAIN_LINE]: [62, 69, 74, THIRD],
  'Your campus grows as you practice.': [74, 78, 81, 86], 'Almost there.': [81, 78], 'There.': [78, 86], 'I did.': [69, 74], 'Have them all.': [74, THIRD, 81],
};
const spoken = SAY.filter((l) => l.who === 'hub' && !l.typed && l.at > cut.own(T.no));      // (the lines are in this cut's frames)
for (const l of spoken) if (!TUNES[l.text]) throw new Error(`the Hub says "${l.text}" and there is no tune for it`);
const voices: [number, number[]][] = [[T.answer, [69, 74]], [T.here, [74, 72, 69]], ...spoken.map((l) => [cut.long(l.at), TUNES[l.text]] as [number, number[]]), [T.last, [69, 62]]];
const type = (l: Said, own: boolean) => { if (l.typed) typing(l, l.who === 'you' ? 1 : 0.5, l.who === 'you' ? 0 : 1, own); };
for (const l of TERMINAL) type(l, false);
for (const l of SAY) type(l, true);
step('the last lines');                                         // from here both cuts roll alike: the last lines' keys, then the opening's sounds
for (const l of LAST) type(l, false);
for (const [frame, notes] of voices) blip(frame, notes);

// The terminal: almost nothing, then the room starts to hum as the Hub decides to go on, and the camera goes in.
music(T.here, () => pad(T.here, T.landed + 10, [38, 45], 0.7, {attack: 2.2, release: 0.8, cut: [180, 700]}));
whoosh(T.zoom - 6, T.landed + 6, {f: [180, 3400], gain: 0.85, peak: 0.86, pan: [-0.3, 0.2]});
impact(T.landed, 0.45);

// The list: four bars, one a word, each bar quicker than the last (its beat is a quarter of however long the word
// runs, so the music speeds up with the words: 87 beats a minute, then 104, 122 and 147). The lockup arrives on the
// bar, turns over on its third beat, and the row is ticked.
const bars = [...T.item, T.met], chords = [Dm, Bb, F, C], ticks = [74, 77, 81, 86];
music(T.list, () => pad(T.list, T.item[0], Dm.pad, 0.5, {attack: 1.2, release: 0.6, cut: [500, 900]}));
blip(T.list + 6, [81], 0.5);
for (let b = 0; b < 4; b++){
  const from = bars[b], to = bars[b + 1], beat = (to - from) / 4, ch = chords[b];
  music(from, () => {
    pad(from, to, ch.pad, 0.8, {attack: 0.25, release: 0.9, cut: [900 + 250 * b, 1500 + 450 * b]});
    bass(from, ch.bass, beat * 1.6, 0.7); bass(from + beat * 2, ch.bass, beat, 0.55); bass(from + beat * 3.5, ch.bass + 12, beat * 0.5, 0.4);
    if (b >= 1) for (const k of [0, 2]) kick(from + beat * k, 0.5);
    if (b >= 2) for (let k = 0; k < 4; k++) hat(from + beat * (k + 0.5), 0.8, k % 2 ? 0.3 : -0.3);
    for (let k = 0; k < 8; k++) if (b >= 1 || k % 2 === 0) pluck(from + (beat * k) / 2, ch.run[[0, 2, 1, 3, 2, 4, 3, 1][k]] + (b >= 2 ? 12 : 0), 0.85, k % 2 ? 0.45 : -0.45, 8, 0.3 + 0.1 * b);
  });
  whoosh(from - 5, from + 9, {f: [500, 2600], gain: 0.4, peak: 0.4, pan: [0.5, 0.1]});
  pluck(from, ch.run[0] - 12, 0.8, 0.1, 5);
  const flip = wordAt(b, FLIP);
  whoosh(flip - 2, flip + 5, {f: [900, 4200], gain: 0.32 + 0.05 * b, peak: 0.5, pan: [0.2, 0.4]});
  pluck(flip, ch.run[2], 0.75, 0.3, 7, 0.5);
  thump(flip, 0.22 + 0.1 * b);                                   // the knock, harder with each word
  bell(wordAt(b, TICK), ticks[b], 0.9, -0.35);
}
bell(wordAt(2, 4), 93, 0.35, 0.4, 1.4); bell(wordAt(2, 4) + 3, 98, 0.25, 0.5, 1.4);    // the disc turns to glass
bell(wordAt(3, 4), 90, 0.3, 0.4, 1.4); bell(wordAt(3, 4) + 4, 93, 0.25, 0.3, 1.4);      // and the ball to a ring

// Round 16: the 60-second cut's opening is a countdown (TICKS60, in timeline.ts). A clock ticks from the terminal's
// first line, softly; through the list on the list's own beat, quicker with each word; and from "That's the list." on
// the bed's beat, louder, with his heart going under the last four and a climb that stops dead as the room draws
// breath for "No.". Each word's charge lands on the clock with a clunk. Its frames are the cut's own (`raw`).
// All of it stops dead three frames before "No.", so the hit comes out of nothing (with the last heartbeat still
// ringing under it, the phone's sound format went over full scale there: -0.05 dB, measured 2026-12-13).
if (cut.tease){
  const met = cut.own(T.met), no = cut.own(T.no), first = TICKS60[0];
  const S = sec((no - 3) / FPS), F = sec(0.003), all = [dry, room, echoSlow, echoFast], before = all.map((m) => ({l: m.l.slice(S - F), r: m.r.slice(S - F)}));
  raw = true;
  TICKS60.forEach((g, i) => tick(g, g < met ? lerp(0.5, 0.85, (g - first) / (met - first)) : lerp(0.95, 1.25, (g - met) / (no - met)), i % 2 === 1));
  for (const c of cut.costs) if (c.at < no) tick(c.at, 0.7, true, true);
  for (let k = 4; k >= 1; k--){ beat(no - k * BEAT, lerp(0.5, 0.85, (4 - k) / 3)); beat(no - k * BEAT + 4, lerp(0.35, 0.6, (4 - k) / 3), 1); }
  climb(met + 21, no - 10, 57, 81, 0.4);
  raw = false;
  all.forEach((m, i) => { for (const ch of ['l', 'r'] as const) for (let k = S - F; k < N; k++){ const was = before[i][ch][k - S + F]; m[ch][k] = was + (m[ch][k] - was) * Math.max(0, (S - k) / F); } });
}

// From here the 60-second cut is the long cut's length again, frame for frame, and picks the dice up where the long
// one has them: its faster opening rolls fewer of them, and what comes after "No." stays the sound it was.
step('No.');
// "That's the list." A full stop, held while he types his thanks. It lets go as his line does, so "No." comes out
// of a beat of nothing, and the room winds up round the ring.
music(T.met, () => { pad(T.met, T.no - 12, [50, 57, 62, 64], 0.75, {attack: 0.2, release: 0.16, cut: [1300, 700]}); bass(T.met, 38, 40, 0.8); });
[74, 81, 86].forEach((n, k) => bell(T.met + k * 4, n, 0.6, -0.2 + 0.2 * k));
whoosh(T.no - 9, T.no, {f: [300, 5200], gain: 0.5, peak: 0.98, jet: 0.8});      // the room draws breath
blip(T.no, [57, 50], 1.5); thump(T.no, 0.8);
boom(T.no, 1); braam(T.no, 38, 0.8, 0.9);                                       // and "No." lands across it
whoosh(T.dive - 4, T.through + 2, {f: [240, 3600], gain: 0.75, peak: 0.97, pan: [-0.6, 0.6], wobble: 1.6});
shutter(T.watch - 2, T.watch + 10);                                             // the black bars close as the Hub says "Watch this."

climb(T.dive, T.through, 50, 74, 0.9);
boom(T.through, 0.8, 0.7);
whoosh(T.through, T.through + 44, {f: [4200, 260], gain: 0.7, peak: 0.08});

// Through the ring: the colour drains to dust (air turning slowly), then the tunnel of words: two bars that build to the name.
whoosh(T.through + 10, T.tunnel + 30, {f: [420, 900], gain: 0.55, peak: 0.5, pan: [-0.5, 0.5], wobble: 0.9, q: 0.5});
music(T.through, () => {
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
impact(T.tunnel + 38, 0.5);                                    // the Hub floors it
boom(T.title, 1.2); crash(T.title, 1.2); lights(T.title + 2);
braam(T.title, 38, 2.2, 1);
sparkle(T.title + 2, T.title + 70, [86, 90, 93, 98], 1, 44);                    // the lights coming on, all along the name
both(() => {
  pad(T.title, T.sweep + 26, D.pad, 1.25, {attack: 0.03, release: 1.5, cut: [3600, 1400]});
  pad(T.title, T.sweep, [74, 78, 81], 0.8, {attack: 0.03, release: 1.2, cut: [6000, 2200]});
  for (const [k, n] of [[0, 62], [1, 66], [2, 69], [3, 74]] as const) zap(T.title + k * 0.4, n, 1.5, -0.45 + 0.3 * k, 1);
});
music(T.title, () => { bass(T.title, 38, 70, 1.1); bass(T.title + BAR, 38, 50, 0.6); });
[74, 78, 81, 86, 90].forEach((n, k) => bell(T.title + 2 + k * 5, n, 0.5, -0.5 + 0.25 * k, 1.5));      // the lights coming on, bed or no bed
whoosh(T.sweep - 4, T.sweep + 46, {f: [4200, 5600], gain: 0.34, peak: 0.35, pan: [-0.7, 0.7], q: 0.4});       // it blows away as sand

// The heart: quiet, and a heartbeat every two beats of the music, in step with the picture: one as it comes together,
// one whole, and on the next it bursts.
pad(T.heart + 6, T.burst, [50, 57], 0.5, {attack: 0.9, release: 0.3, cut: [380, 620]});      // a held D and A: under a bed as well, which is nearly silent here
[[2, 0.7], [1, 1]].forEach(([k, g]) => { const f = T.burst - 2 * BEAT * k; beat(f + 1, g); beat(f + 7.8, g * 0.8, 1); });
whoosh(T.burst - 16, T.burst, {f: [700, 3600], gain: 0.6, peak: 0.99});

// The burst: the sparks fly out, hang, and are pulled back in, spiralling, as the real heart.
boom(T.burst, 1); crash(T.burst, 0.6);
whoosh(T.burst, T.burst + 24, {f: [2600, 280], gain: 0.8, peak: 0.2, pan: [-0.3, 0.3]});
for (let k = 0; k < 14; k++) bell(T.burst + 2 + die() * 22, [86, 88, 89, 93, 96, 98][Math.floor(die() * 6)], 0.26, die() * 1.6 - 0.8, 1.2);
whoosh(T.burst + 20, T.real, {f: [300, 4200], gain: 0.7, peak: 0.96, pan: [0.6, 0], wobble: 2.2});
climb(T.burst + 22, T.real, 45, 62, 0.7);
music(T.burst, () => pad(T.burst + 4, T.real, Dm.pad, 0.5, {attack: 0.5, release: 0.2, cut: [500, 1500]}));

// The real heart: it lands, and beats: twice to the bar, in step with the picture, and on under the body, quieter.
boom(T.real, 1.1);
bell(T.real + 9, 62, 0.7, 0.3, 1.8); bell(T.real + 12, 69, 0.45, 0.4, 1.8);              // its name
for (let f = T.real; f < T.gather; f += 2 * BEAT){ const g = f < T.build ? 1 : f < T.chart ? 0.6 : 0.34; beat(f + 1, g); beat(f + 7.8, g * 0.8, 1); }
music(T.real, () => pad(T.real, T.build, [38, 45, 50], 0.7, {attack: 0.1, release: 0.3, cut: [300, 520]}));

// The body grows out of it: air rushing out along the vessels, a line that climbs faster and faster, a tick as each
// system is done, and the parts counted.
boom(T.build, 0.95);                                             // the bars open on it
whoosh(T.build - 4, T.build + 60, {f: [240, 3000], gain: 0.6, peak: 0.6, wobble: 1.2, q: 0.5});
climb(T.build + BAR, T.chart, 50, 74, 0.7);
GROWS.forEach((g, i) => bell(T.build + g.done, [74, 77, 79, 81, 84, 86, 89][i % 7], 0.6, -0.5, 1.1));
for (let g = T.build + 4; g < T.build + 104; g += lerp(4.5, 1.1, Math.pow((g - T.build) / 104, 0.8)) * (0.7 + die() * 0.6)) key(g, 0.4, 1);
music(T.build, () => {
  pad(T.build, T.build + BAR, Dm.pad, 0.7, {attack: 0.2, release: 0.3, cut: [500, 1300]});
  pad(T.build + BAR, T.chart, Bb.pad, 0.85, {attack: 0.1, release: 0.25, cut: [900, 3000]});
  for (let b = 0; b < 8; b++) bass(T.build + b * BEAT, (b < 4 ? Dm.bass : Bb.bass) + (b % 2 ? 12 : 0), BEAT * 0.8, 0.55);
});
both(() => {
  // On the cut's own beat, for as many beats as the body takes to grow in it: eight in the long cut, four in the short.
  const scale = [62, 65, 67, 69, 72], from = cut.own(T.build), beats = Math.round((cut.own(T.chart) - from) / BEAT);
  for (let b = 0, k = 0; b < beats; b++){
    const f = (late: number) => cut.long(from + b * BEAT + late), x = b / beats, notes = b < beats / 2 ? 2 : 4, hits = b < beats / 4 ? 0 : b < (beats * 3) / 4 ? 1 : b < (beats * 7) / 8 ? 2 : 4;
    for (let n = 0; n < notes; n++, k++){
      const step = k - 2 * Math.floor(k / 5);
      zap(f((n * BEAT) / notes), scale[step % 5] + 12 * Math.min(2, Math.floor(step / 5)), 0.45 + 0.5 * x, k % 2 ? 0.5 : -0.5, 0.2 + 0.7 * x);
    }
    for (let n = 0; n < hits; n++) kick(f((n * BEAT) / hits), 0.4 + 0.4 * x);
    if (b === beats - 1) for (let n = 0; n < 4; n++) clap(f((n * BEAT) / 4), 0.5 + 0.15 * n);
  }
});

// Its parts named: a scan down it, then a note for every label as it lands (they land on the music's quarter beats),
// climbing, on the side of the picture the label is on; the beat steady under them.
boom(T.chart, 1.25, 0.8); crash(T.chart, 0.6);
whoosh(T.chart - 8, T.chart + 34, {f: [5200, 900], gain: 0.4, peak: 0.5, pan: [-0.3, 0.3], q: 0.4});
CHART.forEach((c, i) => {
  const note = [62, BED ? 64 : 65, 67, 69, 72][i % 5] + 12 * (1 + (Math.floor(i / 5) % 2)), pan = c.side === 'L' ? -0.6 : 0.6;
  bell(namedAt(i), note, 0.36, pan, 0.6); key(namedAt(i), 0.5, 1);
});
music(T.chart, () => {
  const plan: [Chord, number][] = [[F, 4], [C, 4], [Gm, 2], [Bb, 2]];
  let f = T.chart, n = 0;
  for (const [ch, beats] of plan){ drive(f, beats, ch, 0.25 + 0.08 * n, {claps: n >= 1}); f += beats * BEAT; n++; }
  for (const [b0, b1, note] of [[8, 10, 74], [10, 12, 77]] as const) lead(T.chart + b0 * BEAT, T.chart + b1 * BEAT - 1, note, 0.6);
});

// Taken apart: a hit, the four figures sliding out to their places, a note as each is named.
whoosh(T.explode - 12, T.explode, {f: [500, 4200], gain: 0.5, peak: 0.97});
boom(T.explode, 1.1); crash(T.explode, 0.9);
whoosh(T.explode, T.explode + 30, {f: [3200, 400], gain: 0.6, peak: 0.25, pan: [-0.8, 0.8]});
FIGURES.forEach((_, i) => bell(T.explode + 16 + i * 4, [74, THIRD, 81, 86][i % 4], 0.55, -0.75 + 0.5 * i, 1.2));
music(T.explode, () => { drive(T.explode, 4, Dm, 0.5, {up: 1, claps: true}); drive(T.explode + BAR, 2, C, 0.55, {up: 1, claps: true}); });

// Put back: the air pulled in, and a snap.
whoosh(T.back - 10, T.back + 2, {f: [400, 5000], gain: 0.6, peak: 0.95, pan: [0.8, 0]});
boom(T.back, 0.9, 0.7); thump(T.back, 0.9, true);
music(T.back, () => drive(T.back, 4, Bb, 0.5, {up: 1, claps: true}));

// And it all falls into the heart: two beats, rising, to white.
whoosh(T.gather, T.face + 2, {f: [300, 5600], gain: 0.8, peak: 0.97, wobble: 3});
climb(T.gather, T.face, 57, 81, 1);
for (let g = T.gather; g < T.face - 1; g += lerp(3.25, 1.2, (g - T.gather) / (T.face - T.gather))) hat(g, 1.1, 0);
music(T.gather, () => { pad(T.gather, T.face, C.pad, 0.9, {attack: 0.05, release: 0.1, cut: [1200, 5000]}); for (let n = 0; n < 4; n++) kick(T.gather + (n * BEAT) / 2, 0.6 + 0.1 * n); });

// Dr. Smiley. The music stops for him (a bed is cut that way too): a hit, the light coming on behind him, and then
// room to hear him: a held chord, his voice, a knock and a note for each tap, and a giggle at the second.
if (cut.id !== 'long') whoosh(cut.long(cut.own(T.face) - 12), T.face, {f: [500, 5200], gain: 0.55, peak: 0.98});      // a breath in before him (the long cut is already falling into the heart)
boom(T.face, 1); crash(T.face, 0.8);
whoosh(T.face, T.face + 30, {f: [3800, 500], gain: 0.5, peak: 0.1});                                   // up out of the white
[74, 78, 81, 86, 90].forEach((n, k) => bell(T.face + 3 + k * 3, n, 0.5, -0.3 + 0.2 * k, 1.4));          // the ring lights
sparkle(T.face + 6, T.face + 60, [86, 90, 93, 98], 0.7, 26);
both(() => pad(T.face + 2, T.tap[1] + 6, [50, 57, 62, 66], 0.55, {attack: 0.3, release: 0.4, cut: [700, 1500]}));
pluck(T.face + 8, 93, 0.3, 0.2, 18, 0.6);                                                               // a blink
tap(T.tap[0], 86); tap(T.tap[1], 90, 1.15);
T.tap.forEach((f, k) => whoosh(f, f + 9, {f: [2600 + 400 * k, 900], gain: 0.2 + 0.04 * k, peak: 0.15, q: 0.5}));      // the ring going out from each
[0, 3, 6, 9, 12].forEach((late, k) => pluck(T.tap[1] + 1 + late, [90, 93, 90, 93, 95][k], 0.5 - 0.06 * k, k % 2 ? 0.4 : -0.1, 16, 0.6));      // the giggle, in step with his face
// and in through his forehead
whoosh(T.tap[1] + 2, T.brain + 2, {f: [300, 5600], gain: 0.9, peak: 0.97, wobble: 3});
climb(T.tap[1] + 3, T.brain, 62, 86, 1);
for (let g = T.tap[1] + 4; g < T.brain - 1; g += lerp(2.6, 1.1, (g - T.tap[1] - 4) / (T.brain - T.tap[1] - 4))) hat(g, 1, 0);

// His brain: the hit, air as the camera backs out of it, the count running up (a tick for every step, a bell where
// it stops), a note for each line under it and for its label, a spark for every thought, and at the end the rush
// into its bright middle.
boom(T.brain, 1.15); crash(T.brain, 1); braam(T.brain, 38, 1.7, 0.9);
whoosh(T.brain, T.brain + 40, {f: [4400, 300], gain: 0.7, peak: 0.08, pan: [-0.4, 0.4]});
for (let g = T.brain + 5; g < T.brain + 34; g += lerp(0.8, 2.2, Math.pow((g - T.brain - 5) / 29, 1.5))) key(g, 0.4, 1);
bell(T.brain + 34, 86, 0.7, -0.5, 1.2); bell(T.brain + 34, 93, 0.4, -0.4, 1.2);
[24, 32].forEach((late, k) => bell(T.brain + late, [THIRD, 81][k], 0.4, -0.55, 0.8));
bell(T.brain + 41, 90, 0.5, -0.1, 1.1); key(T.brain + 41, 0.5, 1);
sparkle(T.brain + 8, T.campus - 18, [86, 90, 93, 98, 102], 0.8, 80);
for (let b = 1; b < 7; b++){ zap(T.brain + b * BEAT, [62, 69, 74, 69][b % 4], 0.45, b % 2 ? 0.5 : -0.5, 0.5); thump(T.brain + b * BEAT, 0.4); }      // its light swells on the beat: a pulse
whoosh(T.campus - 18, T.campus + 2, {f: [300, 5600], gain: 0.85, peak: 0.97, wobble: 3});
climb(T.campus - 17, T.campus, 62, 86, 0.9);
for (let g = T.campus - 16; g < T.campus - 1; g += lerp(2.6, 1.1, (g - T.campus + 16) / 15)) hat(g, 1, 0);
music(T.brain, () => { drive(T.brain, 4, Dm, 0.5, {up: 1, claps: true}); drive(T.brain + BAR, 2, Bb, 0.55, {up: 1, claps: true}); drive(T.brain + BAR + 2 * BEAT, 2, C, 0.6, {up: 1, claps: true}); });

// The campus: sunrise on the bar, then a day in two bars. A lighter music (D major), plucked and busy as a building
// site; in the second, dusk, it thins out and falls quiet. With the night's bar and the drive's that is D, G, B minor, A.
const DAY = [D, G];
boom(T.campus, 0.9); crash(T.campus, 1);
whoosh(T.campus, T.campus + DAY.length * BAR, {f: [600, 1500], gain: 0.3, peak: 0.5, pan: [-0.6, 0.6], q: 0.4, wobble: 0.25});      // the day going by
[74, 78, 81, 86].forEach((n, k) => bell(T.campus + 2 + k * 4, n, 0.5, -0.4 + 0.27 * k, 1.5));      // sunrise, bed or no bed
music(T.campus, () => {
  DAY.forEach((ch, bar) => {
    const from = T.campus + bar * BAR, dusk = bar === DAY.length - 1;
    pad(from, from + BAR, ch.pad, dusk ? 0.6 : 0.8, {attack: 0.05, release: 0.4, cut: dusk ? [2400, 600] : [1500, 2600]});
    for (let b = 0; b < 4; b++){
      const f = from + b * BEAT;
      if (!dusk || b < 2) kick(f, 0.6);
      bass(f, ch.bass + (b % 2 ? 12 : 0), BEAT * 0.5, 0.7); bass(f + BEAT / 2, ch.bass + 12, BEAT * 0.3, 0.45);
      if (b % 2 === 1 && !dusk) clap(f, 0.6);
      for (let q = 0; q < 4; q++){
        const x = dusk ? 1 - (b * 4 + q) / 16 : 1;
        if (q % 2 === 1) hat(f + (q * BEAT) / 4, 0.7 * x, q === 1 ? -0.3 : 0.3);
        pluck(f + (q * BEAT) / 4, ch.run[[0, 2, 4, 2, 1, 3, 4, 3, 0, 2, 4, 2, 3, 1, 2, 4][b * 4 + q]] + 12, 0.75 * x, q % 2 ? 0.5 : -0.5, 14, 0.45);
      }
    }
  });
});

// Night. Each building is finished on a beat: its last floor lands (a bell), three rockets go up (a whistle each) and
// open (a thud and crackle), a little to the side its building is on.
Object.entries(CAMPUS.finish).forEach(([k, n], i) => {
  const f = T.campus + n, pan = ({t: 0.15, e: 0, s: -0.5, n: -0.6, c: 0.5} as Record<string, number>)[k] ?? 0;
  bell(f, [74, 78, 81, 86, 90][i % 5], 0.8, pan, 1.6); thump(f, 0.8, true);
  [[8, 0], [15, -0.25], [22, 0.25]].forEach(([late, side], j) => {
    whoosh(f + late - 8, f + late, {f: [1200, 4800], gain: 0.22, peak: 0.9, pan: [pan, pan + side], q: 0.25});
    firework(f + late, 0.75 - 0.08 * j, pan + side);
  });
});
music(T.campus + DAY.length * BAR, () => {
  const from = T.campus + DAY.length * BAR;
  pad(from - BEAT, T.dive2, Bm.pad, 0.7, {attack: 0.1, release: 0.3, cut: [700, 1800]});
  for (let b = -1; b < 4; b++){ kick(from + b * BEAT, 0.8); bass(from + b * BEAT, Bm.bass + (b % 2 ? 12 : 0), BEAT * 0.8, 0.7); }
});

// Down to the street and up the drive: the lamps go by on the left, closer each time, and the last one fills the picture.
whoosh(T.dive2 - 6, T.fly, {f: [260, 5200], gain: 0.9, peak: 0.98, pan: [0.3, -0.2], wobble: 1.4});
climb(T.dive2, T.fly, 57, 86, 1.1);
for (let g = T.dive2 + 20; g < T.fly - 1; g += lerp(3.25, 1.1, (g - T.dive2 - 20) / (T.fly - T.dive2 - 20))) hat(g, 1.1, 0);
for (const z of [11, 7.6, 4.2, 0.8]){                           // where the drive's lamps stand (the campus's own model)
  let n = CAMPUS.dive; while (n < CAMPUS.frames && campusAt(n).pos[2] > z) n += 0.25;
  whoosh(T.campus + n - 2, T.campus + n + 4, {f: [5200, 1100], gain: 0.4, peak: 0.3, pan: [-0.2, -1], q: 0.5});
}
music(T.dive2, () => {
  pad(T.dive2, T.fly, A.pad.map((n) => n + 12), 0.9, {attack: 0.05, release: 0.1, cut: [900, 5200]});
  for (let b = 0; b < 4; b++){ const hits = b < 2 ? 1 : b < 3 ? 2 : 4; for (let n = 0; n < hits; n++) kick(T.dive2 + b * BEAT + (n * BEAT) / hits, 0.6 + 0.1 * b); bass(T.dive2 + b * BEAT, A.bass + (b % 2 ? 12 : 0), BEAT * 0.8, 0.7); }
  for (let n = 0; n < 4; n++) clap(T.fly - BEAT + (n * BEAT) / 4, 0.5 + 0.15 * n);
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
boom(T.fly, 1.25); crash(T.fly, 1);
music(T.fly, () => {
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
boom(T.wall, 1.1, 0.8); crash(T.wall, 1.2); slam(T.wall);
music(T.wall, () => {
  const plan: [Chord, number][] = [[Dm, 2], [Bb, 2], [F, 2], [C, 2]];
  let f = T.wall, n = 0;
  for (const [ch, beats] of plan){ drive(f, beats, ch, 0.6 + 0.08 * n, {up: 1, claps: true}); f += beats * BEAT; n++; }
  for (const [b0, b1, note] of [[0, 4, 77], [4, 6, 81], [6, 8, 79]] as const) lead(T.wall + b0 * BEAT, T.wall + b1 * BEAT - 1, note, 0.9);
});
T.steps.forEach((s, k) => { boom(s, 0.6, 0.5); slam(s, 0.5 + 0.1 * k); thump(s, 0.9, true); whoosh(s - 6, s + 12, {f: [3600, 500], gain: 0.5, peak: 0.3}); crash(s, 0.35 + 0.1 * k); });
for (let g = T.wall + 16; g < T.kal; g += lerp(5, 0.8, Math.pow((g - T.wall) / (T.kal - T.wall), 1.2)) * (0.6 + die() * 0.8)) key(g, 0.45, 1);     // cards turning over, more and more of them

// The kaleidoscope opens; the name starts to be written; everything doubles.
whoosh(T.kal - 8, T.kal + 22, {f: [500, 4400], gain: 0.6, peak: 0.45});
[74, 81, 86].forEach((n, k) => bell(T.kal + k * 2, n, 0.6, -0.4 + 0.4 * k, 1.3));
crash(T.kal, 0.7); boom(T.kal, 0.85, 0.7); slam(T.kal, 0.8);
music(T.kal, () => {
  const plan: [Chord, number, number][] = [[Dm, 2, 1], [F, 2, 1], [Bb, 2, 2], [C, 2, 2], [C, 1, 4]];
  let f = T.kal, n = 0;
  for (const [ch, beats, double] of plan){ drive(f, beats, ch, 0.8 + 0.05 * n, {up: n >= 2 ? 2 : 1, claps: true, double}); f += beats * BEAT; n++; }
  for (const [b0, b1, note] of [[0, 2, 86], [2, 4, 84], [4, 6, 86], [6, 8, 88], [8, 9, 91]] as const) lead(T.kal + b0 * BEAT, T.kal + b1 * BEAT - 1, note, 1);
});
boom(T.finale, 1.1); braam(T.finale, 38, 1.5, 1);
sparkle(T.finale + 4, T.glitch, [86, 90, 93, 98, 102], 0.9, 40);                // the name being written in light
climb(T.finale + 4, T.glitch + 2, 74, 93, 1.25);
whoosh(T.finale, T.glitch + 2, {f: [900, 4400], gain: 0.6, peak: 0.99});

// The pager: silence first (made below), then it drops into the picture: three beeps, twice.
step('the pager');                                              // and from here to the end
for (const b of BEEPS) beep(T.pager + b, 98, 0.1, 1);                            // the picture flushes red on the same frames
for (const group of [0, 1]) buzz(T.pager + group * 24 + 15, T.pager + group * 24 + 23);      // and between them it rattles on the desk
boom(T.pager, 0.7, 0.45); slam(T.pager, 0.6); thump(T.pager, 0.9); thump(T.pager + 1, 0.5, true);

// Anyway. One note, then the calm of the end card, the tick, and the last word. (The end card has no name since round
// 16, so the light that crossed it, and its sound, have gone.)
bell(T.anyway, 62, 0.9, 0, 2); bell(T.anyway, 69, 0.5, 0.2, 2);
pad(T.card, T.still - 4, [50, 57, 64, 66], 0.8, {attack: 1.1, release: 0.9, cut: [700, 1500]});
bass(T.card + 4, 38, 90, 0.7);
bell(T.tick, 81, 1, -0.2); bell(T.tick + 2, 86, 0.8, 0.2);
for (let k = 0; k < 16; k++) pluck(T.tick + 2 + die() * 16, [86, 88, 90, 93, 95, 98][Math.floor(die() * 6)], 0.28, die() * 1.8 - 0.9, 12, 0.5);   // confetti
whoosh(T.tick, T.tick + 14, {f: [3000, 6000], gain: 0.25, peak: 0.15});
popper(T.tick + 1, 1);
bass(T.last, 38, 50, 0.8); bell(T.last + 2, 74, 0.6, 0, 1.6);

// The flash-forward. The 60-second cut opens on four of its biggest moments, a beat each, before the story starts
// (TEASE in timeline.ts): the body growing round the heart, Dr. Smiley, the city, the kaleidoscope. A hit on each cut,
// air swelling into the next, a climb under all four, and the bed's loudest bar under that (below). Its frames are the
// cut's own, so the score is told so (`raw`). It stops dead where the story begins: whatever it left ringing there is
// taken out again, and the room and the echoes forget it on that sample. Written last, so the rest rolls its dice as before.
const OPEN = cut.tease ? sec(FLASH / FPS) : -1;                  // the sample the title lands on, where the flash-forward stops
// Its dice are picked up where round 15 had them here (FLASH_DICE), so it stays the sound Jose approved whatever the
// ending before it in this file rolls: round 16's shorter ending rolled fewer, the flash's noise came out different,
// and its first sample went from -0.5 to -0.27 dB in the phone's sound format.
const FLASH_DICE = 15135413;
if (cut.tease){
  rolled = FLASH_DICE; roll = dice((SEED + Math.imul(rolled, EACH)) >>> 0);
  const E = cut.tease, all = [dry, room, echoSlow, echoFast], before = all.map((m) => ({l: m.l.slice(), r: m.r.slice()}));
  raw = true;
  boom(0, 1.1); slam(0, 0.8); crash(0, 0.9);
  for (const k of [1, 2, 3]) whoosh(13 * k - 7, 13 * k, {f: [700, 5600], gain: 0.5, peak: 0.96, pan: k === 2 ? [0.6, -0.2] : [-0.6, 0.2]});
  boom(13, 0.8); slam(13, 0.5);
  boom(26, 0.9); crash(26, 0.6);
  boom(39, 1.1); slam(39, 0.8); braam(39, 38, 0.5, 1); sparkle(40, E, [86, 90, 93, 98, 102], 0.8, 14);
  climb(0, E, 62, 86, 0.9);
  raw = false;
  const F = sec(0.003);                                          // stops in 3 ms, which is dead but does not click
  all.forEach((m, i) => { for (const ch of ['l', 'r'] as const) for (let k = OPEN - F; k < N; k++) m[ch][k] = before[i][ch][k] + (m[ch][k] - before[i][ch][k]) * Math.max(0, (OPEN - k) / F); });
  // The title (round 15): it lands on a hit, with low brass that rings on into the terminal and a shimmer as the light
  // crosses it. Not stopped: the story comes up out of its ring.
  raw = true;
  boom(FLASH, 1.3, 1.4); slam(FLASH, 0.9); braam(FLASH, 38, 1.8, 1.1); crash(FLASH, 0.8);
  sparkle(FLASH + 5, FLASH + 27, [86, 90, 93, 98], 0.45, 14);
  raw = false;
}

// On the end card: the Hub's keys as he sneaks one more in, and the pager again, cut off mid-beep on the frame the
// picture cuts to the ED (since round 19; to the name before: DONE, below). Both cuts play it alike, so their dice meet here.
step('the sting');
{
  const D = at(T.ed), F = sec(0.003), all = [dry, room, echoSlow, echoFast];
  typing(STING, 0.5, 1);
  for (const b of BEEPS.slice(0, 5)) beep(T.still + b, 98, 0.1, 1);            // the fifth starts 0.6 frames before the cut
  buzz(T.still + 15, T.still + 23);
  boom(T.still, 0.7, 0.45); slam(T.still, 0.6); thump(T.still, 0.9); thump(T.still + 1, 0.5, true);
  // all of it, the end card's chord with it, stops dead on the cut to the ED (the room forgets it there too, below)
  all.forEach((m) => { for (const ch of ['l', 'r'] as const) for (let k = D - F; k < N; k++) m[ch][k] *= Math.max(0, (D - k) / F); });
}
// The ER (round 20): the app's campus at night. The city's ambulance comes up Atlantic yelping (since round 21 the
// camera starts right behind it in the street and soars up and away: the siren further off and duller as it rises, a
// rush of air under the climb) and its siren dies as it turns in to the court; the night's air; a pop as Dr. Smiley
// comes up over the ER and one for each bubble; a low chord under the mother's line that opens to the end card's own as
// you render it, with the end card's tick, and rises into the name.
{
  const s0 = at(T.ed), len = at(T.ed + 104) - s0, end = sec(0.3), F = sec(0.003);
  const rise = (t: number) => { const x = Math.min(1, Math.max(0, (t - 1.5) / 1.2)); return x * x * (3 - 2 * x); };      // the swoop's climb: 1.5 to 2.7 s in
  let ph = 0, z = 0, last = 650;
  voice(s0, len + end, -0.3, {dry: 0.6, room: 0.65}, (i, t) => {
    const x = (t * 3.2) % 1, up = x < 0.75 ? x / 0.75 : 1 - (x - 0.75) / 0.25, stop = i < len ? 0 : (i - len) / end, far = rise(t);
    if (i < len) last = 650 + 850 * up;
    ph += (TAU * lerp(last, 360, stop)) / SR;
    z += lerp(0.22, 0.09, far) * (Math.tanh(2.6 * Math.sin(ph)) - z);
    return z * Math.min(1, i / F) * (i < len ? lerp(0.7, 1, Math.min(1, t / 1.1)) : 1 - stop) * lerp(0.065, 0.032, far);
  });
  whoosh(T.ed + 42, T.ed + 84, {f: [160, 1500], gain: 0.42, peak: 0.55, pan: [-0.2, 0.2]});
  const a0 = at(T.ed), alen = at(T.done) - a0; let z1 = 0, z2 = 0;
  voice(a0, alen, 0, {dry: 0.6, room: 0.6}, (i) => {
    z1 += 0.08 * (white() - z1); z2 += 0.08 * (z1 - z2);
    return z2 * 0.16 * Math.min(1, i / F, (alen - i) / sec(0.01));
  });
}
blip(ER.badge, [74, 81], 0.7);
blip(ER.heard.at, [69], 0.5);
blip(ER.truth.at, [76], 0.55);
pad(T.ed + 2, ER.truth.at + 4, [38, 45, 50], 0.45, {attack: 0.5, release: 0.5, cut: [260, 420]});
pad(ER.truth.at - 2, T.done, [50, 57, 62, 66], 0.5, {attack: 0.9, release: 0.25, cut: [500, 1300]});
bell(ER.tick, 81, 0.8, 0.2); bell(ER.tick + 2, 86, 0.6, 0.35);
sparkle(ER.tick + 2, ER.tick + 20, [86, 90, 93], 0.22, 8);
whoosh(T.done - 16, T.done, {f: [300, 2400], gain: 0.35, peak: 0.95});
// The name (round 15): a hit and the end card's own chord, D major, held, with two bells and a shimmer as the light
// crosses it; it goes with the picture.
boom(T.done, 0.9, 1.2); bass(T.done, 38, 60, 0.8);
pad(T.done, T.out, [50, 57, 62, 66, 69], 0.85, {attack: 0.03, release: 0.8, cut: [900, 2200]});
bell(T.done + 1, 74, 0.7, -0.2, 1.6); bell(T.done + 4, 81, 0.5, 0.2, 1.6);
sparkle(T.done + 8, T.done + 38, [86, 90, 93, 98], 0.5, 16);

if (COUNTING){ process.stdout.write(JSON.stringify(places)); process.exit(0); }      // the run that only counts rolls stops here

// ---------------------------------------------------------------- the room
const CUT = at(T.black);        // the cut to black: everything still ringing stops here
const DONE = at(T.ed);           // the cut to the ER (since round 19; to the name before): the room forgets the pager there

// Reverb: eight echoing delays and four smearing ones a side (the well-known Freeverb layout).
function reverb(x: Float32Array, spread: number){
  const out = new Float32Array(N), k = SR / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => ({buf: new Float32Array(Math.round((d + spread) * k)), i: 0, low: 0}));
  const alls = [556, 441, 341, 225].map((d) => ({buf: new Float32Array(Math.round((d + spread) * k)), i: 0}));
  const feedback = 0.86, damp = 0.28;
  for (let n = 0; n < N; n++){
    if (n === CUT || n === OPEN || n === DONE){ for (const c of combs){ c.buf.fill(0); c.low = 0; } for (const a of alls) a.buf.fill(0); }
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
  const d = sec(frames / FPS), a = new Float32Array(N), b = new Float32Array(N); let dull = 0;      // (a length, not a moment of the long cut)
  for (let n = 0; n < N; n++){
    if (n === CUT || n === OPEN || n === DONE){ a.fill(0, Math.max(0, n - d), n); b.fill(0, Math.max(0, n - d), n); dull = 0; }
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
  const w = Math.min(n < OPEN ? Math.min(1, (OPEN - n) / sec(0.003)) : 1, n < DONE ? Math.min(1, (DONE - n) / sec(0.003)) : 1);      // the flash-forward's room and echoes stop with it, and the pager's
  out.l[n] = dry.l[n] + wetL[n] * 3.2 * w + el * 0.6 * w;
  out.r[n] = dry.r[n] + wetR[n] * 3.2 * w + er * 0.6 * w;
}

// The music bed, if one was named: a 48 kHz, 16-bit, two-channel WAV whose
// first sample is the video's first frame (fit-bed.py writes it that way). It
// is heard from the frame it was told to come in at, and the music written
// here plays until then. From the start it is muffled and low under the
// terminal and opens up as the camera goes in; it steps back for "That's the
// list.", and stops with everything else at the cut to black.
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
  // the file starts with the video (fit-bed.py writes it that way), whatever frame its music comes in at
  const first = at(BED_FROM), last = Math.min(Math.floor(size / 4), at(T.black)), gain = Number(process.argv[5] ?? 1);
  const line = (f: number, a: number, b: number) => (b > a ? Math.min(1, Math.max(0, (f - a) / (b - a))) : f >= b ? 1 : 0);
  // The bed is in the cut's own frames, and these moments are the long cut's: where each falls in this one.
  const hit = cut.id === 'long' ? [T.real, T.build] : [T.build, T.chart];      // the bar the bed's hit plays over: the real heart's, or (the cut that leaves that bar out) the body's
  const [zoom, landed, met0, met1, no0, no1, hit0, hit1, hit2, hit3, fly0, fly1, wall, finale] = [T.zoom, T.landed, T.met - 2, T.met + 8, T.no - 8, T.no, hit[0] - 1, hit[0], hit[1] - 6, hit[1], T.fly - 1, T.fly, T.wall, T.finale].map(cut.own);
  // Under the three hits where the music is at its fullest (the city, the wall, the finale) it steps back by two
  // decibels for a third of a second. There the two together are more than the limiter lets through, and it would
  // turn the hit down with the music; this way only the music gives. Everywhere else its own downbeat is part of the hit.
  const hits = [T.fly, T.wall, T.finale].map(cut.own);
  const again = cut.id === 'long' ? null : [T.brain - 1, T.brain, T.campus - 6, T.campus].map(cut.own);      // the short cut's bed plays that same hit again as his brain opens: held back the same
  const under = (f: number) => { let d = 0; for (const h of hits) if (f > h - 0.4 && f < h + 11) d = Math.max(d, f < h ? (f - h + 0.4) / 0.4 : 1 - (f - h) / 11); return 1 - 0.2 * d; };
  // Under the flash-forward the bed plays the bar fit-bed.py was told to put there (its loudest), open and full, and
  // stops with it. (Its loudest moment comes to the limiter at about the kaleidoscope's.)
  for (let n = 0; n < Math.min(OPEN, first, Math.floor(size / 4)); n++){
    const k = Math.min(1, n / sec(0.002), (OPEN - n) / sec(0.003)) * 1.15 * gain;
    out.l[n] += (file.readInt16LE(data + n * 4) / 32768) * k; out.r[n] += (file.readInt16LE(data + n * 4 + 2) / 32768) * k;
  }
  let l1 = 0, l2 = 0, r1 = 0, r2 = 0;
  for (let n = first; n < last; n++){
    const f = (n / SR) * FPS;
    const l = file.readInt16LE(data + n * 4) / 32768, r = file.readInt16LE(data + n * 4 + 2) / 32768;
    l1 += 0.06 * (l - l1); l2 += 0.06 * (l1 - l2); r1 += 0.06 * (r - r1); r2 += 0.06 * (r1 - r2);      // what is under about 450 Hz: the music heard through a wall
    const open = line(f, zoom, landed);
    // Its own loudest moment is the hit the real heart lands on; the video's is the flight and what follows. So that hit
    // is held back a little, the flight is given a little more, and from the wall to the finale it keeps coming up.
    const level = lerp(0.6, 1, open) * (1 - 0.72 * line(f, met0, met1) * (1 - line(f, no0, no1)))
      * (1 - 0.2 * line(f, hit0, hit1) * (1 - line(f, hit2, hit3)))
      * (again ? 1 - 0.2 * line(f, again[0], again[1]) * (1 - line(f, again[2], again[3])) : 1)
      * (1 + 0.12 * line(f, fly0, fly1) + 0.23 * line(f, wall, finale))
      * under(f)
      * line(n - first, 0, SR * 0.004);                                                // no click where it comes in
    out.l[n] += lerp(l2, l, open) * level * gain;
    out.r[n] += lerp(r2, r, open) * level * gain;
  }
}

// The break-up. First everything runs down, the way a tape does when its motor is cut: what was to play in this beat
// plays slower and slower, and so lower and lower. Under it the machine itself gives out, a buzz falling four octaves.
{
  const g0 = at(T.glitch), g1 = at(T.black), len = g1 - g0;
  for (const ch of [out.l, out.r]){
    const src = ch.slice(g0, g1 + 1); let pos = 0;
    for (let n = 0; n < len; n++){
      const i = Math.floor(pos), part = pos - i;
      ch[g0 + n] = src[i] * (1 - part) + src[i + 1] * part;
      pos += 1 - 0.8 * Math.pow(n / len, 1.3);
    }
  }
  let ph = 0;
  for (let n = 0; n < len; n++){
    const x = n / len;
    ph += (880 * Math.pow(2, -4.5 * x * x)) / SR; if (ph >= 1) ph -= 1;
    const v = (ph < 0.5 ? 1 : -1) * 0.045 * Math.min(1, n / 200) * (0.4 + 0.6 * x);
    out.l[g0 + n] += v; out.r[g0 + n] += v;
  }
}
// Then, for that same beat, the sound is chopped the way the picture is (the same two-frame slots), and cut dead.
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

// The name's chord goes with the name.
const OUT = at(T.out), GONE = at(T.end - 4);
const after = (n: number) => (n < OUT ? 1 : Math.max(0, (GONE - n) / (GONE - OUT)));
let held = 0, rounded = 0, most = 0, mostAt = 0;      // how many samples the limiter turned down by more than a decibel, how many were rounded off after it, and the biggest peak that came to it
// Finishing: nothing below hearing; a limiter; rounding off; a fade at each end; one overall level.
// Two things keep a hit inside what a file can hold, and each does the part it is good at. Rounding off (clean up to
// half scale, rounded above it, never past 0.88) is what makes a hit loud: the top of the wave is pressed flat, which
// adds overtones a small speaker can play, and nothing else is turned down for it. But pressed too far it crackles.
// So a limiter goes first and catches only what would be pressed too far: it looks five thousandths of a second ahead,
// and when a peak is coming that would pass CEILING it has already turned everything down by the time the peak
// arrives, and lets go again over a tenth of a second. Both sides are turned down together.
{
  // (A cut that starts on a hit: its first tenth of a second is a decibel lower, rising to full, or the phone's
  // sound format overshoots on its first sample. Measured 2026-12-12: +0.3 dB over without it, -0.2 dB under with it.)
  const fadeIn = sec(cut.tease ? 0.002 : 0.05), onset = cut.tease ? sec(0.1) : 0, fadeOut = sec(0.01), level = Number(process.argv[3] ?? 1), CEILING = 1.5, AHEAD = sec(0.005), LET_GO = 1 - Math.exp(-1 / (0.1 * SR));
  for (const ch of [out.l, out.r]){
    let lo = 0;
    for (let n = 0; n < N; n++){
      lo += 0.0037 * (ch[n] - lo);                                   // takes out what is under about 28 Hz
      ch[n] = (ch[n] - lo) * 2.2 * level;
    }
  }
  // the gain each sample wants, then the least of those over the stretch ahead of it (a queue that keeps only what could still be the least)
  const want = new Float32Array(N), least = new Float32Array(N), queue = new Int32Array(N);
  for (let n = 0; n < N; n++){ const p = Math.max(Math.abs(out.l[n]), Math.abs(out.r[n])); want[n] = p > CEILING ? CEILING / p : 1; if (p > most){ most = p; mostAt = n; } }
  let head = 0, tail = 0;
  for (let n = 0; n < N + AHEAD; n++){
    if (n < N){ while (tail > head && want[queue[tail - 1]] >= want[n]) tail--; queue[tail++] = n; }
    const k = n - AHEAD; if (k < 0) continue;
    while (queue[head] < k) head++;
    least[k] = want[queue[head]];
  }
  // it comes down at once (it has been warned) and goes back up slowly; then a short average, so the way down is a slope and not a step
  let g = 1, sum = 0; const smooth = new Float32Array(N);
  for (let n = 0; n < N; n++){
    if (n === CUT || n === OPEN || n === DONE) g = 1;                                // the black is silence: it forgets what came before, so both cuts end alike (and the story forgets the flash-forward)
    g = Math.min(least[n], g + (1 - g) * LET_GO); smooth[n] = g;
  }
  // BETWEEN_LIMITS=1 prints how far the limiter turns each big moment down: a mix cannot be heard where this is made, so it is read
  if (process.env.BETWEEN_LIMITS){
    const moments: Record<string, number> = {'the name, at the end': T.done, 'the ER': T.ed, 'No.': T.no, name: T.title, burst: T.burst, 'real heart': T.real, body: T.build, names: T.chart, exploded: T.explode, 'Dr. Smiley': T.face, brain: T.brain, campus: T.campus, city: T.fly, wall: T.wall, kaleidoscope: T.kal, finale: T.finale};
    for (const [name, f] of Object.entries(moments)) if (cut.shows(f)){
      let low = 1, top = 0; for (let n = at(f); n < at(f + 12) && n < N; n++){ low = Math.min(low, smooth[n]); top = Math.max(top, Math.abs(out.l[n]), Math.abs(out.r[n])); }
      console.log(`  ${name.padEnd(13)} comes to the limiter at ${(20 * Math.log10(top)).toFixed(1).padStart(5)} dB and is turned down by ${(-20 * Math.log10(low)).toFixed(1)} dB`);
    }
    for (let k = 0; k * BEAT < cut.tease; k++){      // the flash-forward's four beats and the title's three
      let low = 1, top = 0; for (let n = sec((k * BEAT) / FPS); n < sec((k * BEAT + 12) / FPS); n++){ low = Math.min(low, smooth[n]); top = Math.max(top, Math.abs(out.l[n]), Math.abs(out.r[n])); }
      console.log(`  ${`flash ${k + 1}`.padEnd(13)} comes to the limiter at ${(20 * Math.log10(top)).toFixed(1).padStart(5)} dB and is turned down by ${(-20 * Math.log10(low)).toFixed(1)} dB`);
    }
  }
  for (let n = 0; n < N; n++){
    sum += smooth[n]; if (n > AHEAD) sum -= smooth[n - AHEAD - 1];
    const gain = sum / Math.min(n + 1, AHEAD + 1);
    if (gain < 0.891) held++;
    for (const ch of [out.l, out.r]){
      let v = ch[n] * gain;
      if (Math.abs(v) > 0.5){ v = Math.sign(v) * (0.5 + 0.38 * Math.tanh((Math.abs(v) - 0.5) / 0.38)); rounded++; }
      ch[n] = v * Math.min(1, n / fadeIn, (N - n) / fadeOut) * (n < onset ? 0.89 + (0.11 * n) / onset : 1) * after(n);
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
console.log(`${path}: ${(N / SR).toFixed(2)} s, peak ${(20 * Math.log10(peak)).toFixed(1)} dB, the limiter held ${((100 * held) / N).toFixed(2)}% of it down by more than a decibel (the biggest peak it met was ${(20 * Math.log10(most)).toFixed(1)} dB, at frame ${((mostAt / SR) * FPS).toFixed(0)}), ${((100 * rounded) / (2 * N)).toFixed(2)}% of samples rounded off after it`);
