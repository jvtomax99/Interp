// When everything happens in "Between assignments", and what the picture is
// at any moment. Frames at 30 a second; every function also takes a moment
// between two frames, which is how the motion blur is drawn.

import {interpolate, spring} from 'remotion';
import type {Dust, Flight, Post, Room, Shot, Title, Tunnel, Wall} from './stage';

export const FPS = 30;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const out3 = (t: number) => 1 - Math.pow(1 - t, 3);
export const io = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);
export const ease = (f: number, a: number, b: number) => out3(ramp(f, a, b));
export const eio = (f: number, a: number, b: number) => io(ramp(f, a, b));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sp = (f: number, at: number, damping = 14, stiffness = 120, mass = 1) => spring({frame: f - at, fps: FPS, config: {damping, stiffness, mass}});
export const bump = (f: number, at: number, up: number, down: number, size: number) => interpolate(f, [at, at + up, at + up + down], [0, size, 0], clamp);

// The music's beat, in frames, and its bar of four. From the first bar (frame
// 24) every bar line is 52 frames after the last, and the big moments sit on
// one: "No." (700), the name (908), the heart's burst (1168), the city (1220),
// the wall (1428), the kaleidoscope (1532), the name again (1584).
export const BEAT = 13;
export const BAR = BEAT * 4;

// The beats.
export const T = {
  // one question, one answer
  ask: 14, answer: 68, thanks: 96, here: 132, zoom: 160, landed: 216,
  // "while you're here": four more
  list: 220, item: [271, 362, 453, 544],
  met: 635, thanks2: 661, no: 700,
  // through the ring
  dive: 706, watch: 728, through: 752, tunnel: 804,
  title: 908, sweep: 1012, heart: 1020, burst: 1168, fly: 1220, into: 1402, wall: 1428,
  steps: [1454, 1480, 1506], kal: 1532, finale: 1584, glitch: 1649, black: 1662,
  // the pager
  pager: 1680, anyway: 1756, card: 1802, tick: 1838, again: 1872, last: 1906, end: 1960,
};

// The four words he goes on to show. es / looks / means are falsefriends/list.js's own.
export const ITEMS = [
  {es: 'embarazada', looks: 'embarrassed', means: 'pregnant'},
  {es: 'constipado', looks: 'constipated', means: 'congested'},
  {es: 'once', looks: 'once', means: 'eleven'},
  {es: 'sano', looks: 'sane', means: 'healthy'},
];
export const FLIP = 44;      // frames into a word when it turns over into what it means
export const TICK = 52;      // and when its row is ticked

// The terminal, in the video's own pixels. Its spinner sits at SPIN; the
// camera goes into it and it lands at HERO as the ring.
export const TERM = {x: 150, y: 236, w: 1620, h: 516, pad: 84, first: 138, line: 86, size: 44};
export const CH = TERM.size * 0.6;                       // one character of the mono face
export const HERE = "While you're here…";
export const SPIN = {x: TERM.x + TERM.pad + CH * (HERE.length + 2) + 36, y: TERM.y + TERM.first + TERM.line * 3 + 28, r: 13};
export const HERO = {x: 1330, y: 540, r: 190};

// The camera's way in: a slow lean while he types, a nudge when the Hub
// decides to go on, then the dive.
export function camera(f: number){
  const e = 0.03 * ramp(f, 0, T.here) + 0.07 * eio(f, T.here, T.zoom + 10) + 0.9 * io(ramp(f, T.zoom, T.landed));
  const s = Math.exp(Math.log(HERO.r / SPIN.r) * e);
  return {e, s, x: lerp(SPIN.x, HERO.x, e), y: lerp(SPIN.y, HERO.y, e)};
}

// The gradient winds up round the ring: slowly while he says thanks, faster
// through the dive, then at a steady rate. One curve, so it never stalls.
const WIND = {from: T.met + 10, slow: 0.02, fast: 0.03};
const twirlAt = (f: number) => {
  const {from, slow, fast} = WIND, lead = T.dive - from, dive = T.through - T.dive;
  if (f <= from) return 0;
  if (f <= T.dive) return (slow * (f - from) * (f - from)) / (2 * lead);
  const u = Math.min(f, T.through) - T.dive;
  return (slow * lead) / 2 + slow * u + ((fast - slow) * u * u) / (2 * dive) + fast * Math.max(0, f - T.through);
};
const zoomAt = (f: number) => 1 + 1.4 * Math.pow(ramp(f, T.dive + 14, T.through), 2) + 0.012 * Math.max(0, f - T.through);

export function roomAt(f: number): Room {
  const cam = camera(f);
  const [i0, i1, i2, i3] = T.item;
  const appear = sp(f, T.here + 10, 12, 200, 0.6);
  const close = ease(f, T.zoom + 20, T.landed);                    // the spinner's arc closes
  const disc = sp(f, i0 + FLIP, 13, 150);
  const punch = bump(f, i0 + FLIP, 5, 17, 0.07) + bump(f, i1 + FLIP, 5, 17, 0.07);
  const glass = ease(f, i2 + 4, i2 + 30);
  const swell = sp(f, i2 + 4, 13, 90);
  const morph = sp(f, i3 + 4, 15, 60, 1.1);
  const since = Math.max(0, Math.min(f, T.dive) - i3 - 4) / FPS;   // the glass ring tumbles until the dive
  const mid = eio(f, T.met + 4, T.met + 50);                       // to the middle of the picture
  const face = ease(f, T.dive, T.dive + 30);                       // it turns to face us
  const fly = ramp(f, T.dive + 14, T.through);
  const turn = since * 1.5, ahead = Math.ceil(turn / Math.PI) * Math.PI;
  const drift = f >= i2 ? Math.sin((f - i2) / 26) * 9 * (1 - face) : 0;
  let echo: [number, number, number] = [0, 0, 0];
  for (const at of [i0 + FLIP, i1 + FLIP, i2 + 4, i3 + 4]) if (f >= at) echo = [0, 1, 2].map((k) => ramp(f, at + k * 5, at + 30 + k * 5)) as [number, number, number];
  return {
    flood: ease(f, i2, i2 + 60),
    ring: [lerp(cam.x, 960, mid), lerp(cam.y, 540, mid) + drift, SPIN.r * cam.s * (f < T.zoom ? appear : 1) * (1 + punch) * (1 + 0.22 * swell) * (1 + 0.32 * mid) * Math.exp(3 * fly * fly * fly)],
    inner: lerp(0.7, 0.77, close) * (1 - Math.min(1, disc)),
    arc: [lerp(0.72, 1, close), (f / FPS) * 7.2],
    fill: ease(f, i1 + FLIP, i1 + FLIP + 26),
    glass,
    morph,
    rot: [0.95 * Math.sin(since * 1.15) * (1 - face), f < T.dive ? turn : lerp(turn, ahead, face)],
    word: [lerp(1150, 0, ease(f, i2 + 8, i2 + 38)), ramp(f, i2 + 8, i2 + 14) * (1 - ramp(f, i2 + 44, i2 + 54))],
    dig: [ramp(f, i2 + 52, i2 + 57) * (1 - ramp(f, i3, i3 + 9)), 0.55 + 0.45 * sp(f, i2 + 52, 12, 170)],
    twirl: twirlAt(f),
    zoom: zoomAt(f),
    echo,
  };
}

function tunnelAt(f: number): Tunnel {
  const k = Math.max(0, f - T.tunnel), fast = Math.max(0, f - T.tunnel - 38);
  return {
    a: eio(f, T.through, T.through + 60),
    b: eio(f, T.tunnel, T.tunnel + 40),
    travel: 0.0025 * k + 0.00002 * Math.pow(fast, 2.6),
    twist: lerp(1.6, 0.35, eio(f, T.tunnel, T.tunnel + 80)),
    spin: 0.004 * k,
    glow: 0.75 * eio(f, T.title - 34, T.title + 16),
    twirl: twirlAt(f),
    zoom: zoomAt(f),
    gain: 1 - ramp(f, T.title + 6, T.title + 34),
  };
}

// The words fly slowly enough to read at first, then the Hub floors it.
function flightAt(f: number): Flight {
  const k = Math.max(0, f - T.tunnel), fast = Math.max(0, k - 34);
  return {travel: 0.0143 * k + 0.00012 * fast * fast, spin: -0.0025 * k, gain: eio(f, T.tunnel + 6, T.tunnel + 40) * (1 - ramp(f, T.title - 4, T.title + 22))};
}

function titleAt(f: number): Title {
  return {
    gain: 1.15 * eio(f, T.title, T.title + 36),
    blur: 90 * (1 - ease(f, T.title + 2, T.title + 52)),
    light: [lerp(430, 1520, ramp(f, T.title + 20, T.sweep + 30)), 552],
    rays: eio(f, T.title + 26, T.title + 60),
    sweep: lerp(-0.06, 1.06, ramp(f, T.sweep, T.sweep + 40)),
  };
}

const CRUISE = 46;           // pixels a frame down the avenue: one block of the city (shapes.ts) every beat
function dustAt(f: number): Dust {
  const formed = ramp(f, T.heart + 44, T.heart + 70);
  const u = Math.max(0, f - T.fly);                                // frames into the flight
  const pair = (f - T.burst) / (2 * BEAT), phase = pair - Math.floor(pair);   // the heart beats every two beats of the music, and bursts on one
  const lub = (x: number) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x))), 2);
  const alive = f < T.burst ? 1 : 0;
  const since = (f - T.heart) / FPS;
  const beat = (f - T.burst) / BEAT, wave = beat - Math.floor(beat);
  return {
    m1: ramp(f, T.heart, T.heart + 66),
    m2: ramp(f, T.burst, T.burst + 40),
    yawH: 0.78 * Math.sin(since * 1.45) + 0.16 * since - 0.35,
    beat: alive * formed * (lub(phase * 4.5) + 0.6 * lub((phase - 0.26) * 4.5)) + bump(f, T.burst - 3, 3, 8, 1.6),
    lit: alive * formed * (0.5 * lub(phase * 4.5) + 0.3 * lub((phase - 0.26) * 4.5)),
    // the camera stays put while the streets are drawn, then goes: gathering speed, cruising, and the last rush
    dolly: CRUISE * (u < 26 ? (u * u) / 52 : u - 13) + 2600 * Math.pow(ramp(f, T.into, T.wall + 2), 2.2),
    roll: 0.3 * Math.sin((Math.PI * u) / 52) * ramp(u, 0, 26) * (1 - ramp(f, T.into - 13, T.wall)) + 0.5 * Math.pow(ramp(f, T.into, T.wall), 2),      // it banks one way for a bar, then the other
    sway: 120 * Math.sin((Math.PI * u) / 52) * (1 - ramp(f, T.into - 13, T.wall)),
    alt: lerp(760, 205, eio(f, T.burst + 10, T.fly + 52)) + 250 * Math.pow(Math.sin(Math.PI * ramp(f, T.fly + 96, T.into - 6)), 2),      // down into the avenue; in the third bar it lifts over the street and comes back down
    front: lerp(-200, 4400, Math.pow(ramp(f, T.burst + 22, T.fly + 6), 1.15)),      // the ring reaches the camera on the bar line
    pulse: f < T.burst ? -9000 : -1300 + 8600 * Math.pow(wave, 0.8),
    end: Math.pow(ramp(f, T.into - 40, T.wall), 2),                // the light at the end of the avenue comes up to meet us
    warm: eio(f, T.fly + 120, T.into + 14),
    gain: 1 - ramp(f, T.wall - 2, T.wall + 4),
    dof: 1,
    show: lerp(-0.06, 1.06, ramp(f, T.sweep, T.sweep + 40)),
  };
}

function wallAt(f: number): Wall {
  const kal = eio(f, T.kal, T.kal + 34);
  const [k0, k1, k2] = T.steps.map((at) => sp(f, at, 15, 110));
  const across = 2.2 * Math.pow(2.1, k0) * Math.pow(1.85, k1) * Math.pow(1.6, k2) * (1 + 0.0012 * (f - T.wall));
  const arrive = sp(f, T.wall, 14, 110);
  const name = eio(f, T.finale, T.finale + 20);
  // each time the wall steps back the camera swings the other way; the last time it looks along the wall
  const yaw = -0.6 * (1 - arrive) + 0.4 * (k0 - k1) - 0.34 * (k1 - k2) + 0.12 * k2;
  const pitch = 0.2 * (1 - arrive) - 0.14 * (k0 - k1) + 0.18 * (k1 - k2) + 0.74 * k2;
  return {
    cells: across * lerp(1, 0.5, kal),
    flip: eio(f, T.wall + 7, T.wall + 23),
    tilt: [yaw * (1 - kal), pitch * (1 - kal)],
    kal,
    rot: ((f - T.kal) / FPS) * 0.35,
    gain: 0.92 - 0.45 * name,
    name: [name, lerp(0, 0.84, ramp(f, T.finale + 6, T.glitch + 2))],
  };
}

const post = (o: Partial<Post>): Post => ({bloom: [0, 0], thr: 0.9, ca: 0.0006, glitch: 0, flash: 0, fade: 1, grain: 0.028, vig: 0, ...o});

// Everything the stage needs to draw one moment.
export function shotAt(f: number): Shot {
  const t = f / FPS;
  if (f < T.through){
    const room = roomAt(f), lit = room.flood;
    const moving = (f > T.zoom && f < T.landed) || f > T.dive + 14;
    return {t, room, blur: moving ? 0.45 : 0, post: post({bloom: [0.1 * lit, 0.12 * lit], thr: 0.92, vig: 0.42 * lit, ca: 0.0006 + 0.004 * ramp(f, T.dive + 20, T.through)})};
  }
  if (f < T.title + 34){
    const title = f >= T.title ? titleAt(f) : undefined;
    const dark = eio(f, T.through + 20, T.tunnel + 30);
    return {t, tunnel: tunnelAt(f), flight: f >= T.tunnel ? flightAt(f) : undefined, title, blur: 0.7, post: post({bloom: [lerp(0.1, 0.42, dark), lerp(0.12, 0.55, dark)], thr: lerp(0.92, 0.6, dark), ca: lerp(0.0046, 0.006, dark), vig: 0.42, grain: 0.035})};
  }
  if (f < T.wall){
    const title = f < T.sweep + 46 ? titleAt(f) : undefined;
    const dust = f >= T.sweep - 2 ? dustAt(f) : undefined;
    const rush = ramp(f, T.into, T.wall);
    const town = eio(f, T.burst + 16, T.fly);                       // the city is far brighter than the heart: less glow
    return {t, title, dust, blur: f > T.sweep ? 0.5 : 0.25, post: post({bloom: [lerp(0.6, 0.2, town), lerp(0.8, 0.3, town)], thr: lerp(0.45, 0.62, town), ca: 0.003 + 0.01 * rush * rush, vig: 0.3, grain: 0.035, flash: Math.pow(ramp(f, T.wall - 9, T.wall), 2)})};
  }
  if (f < T.black){
    const stepping = T.steps.some((at) => f >= at - 1 && f < at + 16);
    const g = ramp(f, T.glitch, T.black);
    return {t, wall: wallAt(f), blur: stepping || f >= T.kal ? 0.5 : 0, post: post({bloom: [0.26, 0.36], thr: 0.62, ca: 0.0045 + 0.004 * ramp(f, T.kal, T.kal + 30) + 0.012 * g, vig: 0.35, grain: 0.035, flash: 1 - ease(f, T.wall, T.wall + 16), glitch: g})};
  }
  return {t, blur: 0, post: post({fade: 0})};
}

// ------------------------------------------------------- what is said
// Every line of the conversation: who says it, from when, until when. The
// interpreter's lines are typed, TYPING characters a frame. The picture
// draws these and the sound clicks along with them.
export type Said = {at: number; until: number; who: 'you' | 'hub'; text: string; typed?: boolean};
export const TYPING = 0.62;
export const TERMINAL: Said[] = [
  {at: T.ask, until: T.answer - 6, who: 'you', text: 'intoxicado = intoxicated?', typed: true},
  {at: T.answer, until: T.zoom + 50, who: 'hub', text: 'Poisoned. Not drunk.'},
  {at: T.thanks, until: T.here - 6, who: 'you', text: 'perfect, thanks', typed: true},
  {at: T.here, until: T.zoom + 50, who: 'hub', text: HERE},
];
export const SAY: Said[] = [
  {at: T.met, until: T.thanks2 - 8, who: 'hub', text: 'That’s the list.'},
  {at: T.thanks2, until: T.no - 2, who: 'you', text: 'perfect, thanks', typed: true},
  {at: T.no, until: T.watch - 2, who: 'hub', text: 'No.'},
  {at: T.watch, until: T.watch + 56, who: 'hub', text: 'Watch this.'},
  {at: T.heart + 46, until: T.heart + 82, who: 'you', text: 'is that a heart', typed: true},
  {at: T.heart + 84, until: T.burst + 6, who: 'hub', text: 'Corazón. In 3D.'},
  {at: T.fly + 16, until: T.fly + 84, who: 'you', text: 'i really have to go', typed: true},
  {at: T.fly + 88, until: T.into + 6, who: 'hub', text: 'Almost there.'},
  {at: T.wall + 12, until: T.steps[1] + 4, who: 'you', text: 'i asked for ONE word', typed: true},
  {at: T.steps[1] + 6, until: T.kal + 4, who: 'hub', text: 'Have them all.'},
  {at: T.kal + 10, until: T.finale, who: 'you', text: 'please stop', typed: true},
  {at: T.finale + 2, until: T.black, who: 'hub', text: 'And now, the grand fina', typed: true},
];
export const LAST: Said[] = [
  {at: T.again, until: T.last - 4, who: 'you', text: 'again, but shorter', typed: true},
  {at: T.last, until: T.end, who: 'hub', text: 'Poisoned.'},
];

// ------------------------------------------------------------ the clock
// Time left to the next assignment. It runs in real time, and every stunt
// costs some more. Each cost is shown under the clock for a moment.
export const COSTS: {at: number; s: number; tag: string}[] = [
  ...ITEMS.map((it, i) => ({at: T.item[i] + TICK, s: 6, tag: it.es})),
  {at: T.tunnel + 30, s: 30, tag: 'false friends, as a tunnel'},
  {at: T.title + 44, s: 15, tag: 'its own name in lights'},
  {at: T.heart + 92, s: 30, tag: 'corazón, in 3D'},
  {at: T.fly + 6, s: 25, tag: 'the glossary, as a city'},
  {at: T.steps[0] + 6, s: 35, tag: 'the daily drill, all of it'},
  {at: T.kal + 20, s: 20, tag: 'a kaleidoscope'},
];
export const CLOCK = 240;
export function leftAt(f: number){
  const run = Math.max(0, f - T.list - 20) / FPS;
  const spent = COSTS.reduce((a, c) => a + c.s * ease(f, c.at, c.at + 14), 0);
  return Math.max(0, CLOCK - run - spent) * (1 - eio(f, T.finale + 8, T.glitch + 4));
}
