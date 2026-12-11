// When everything happens in "Between assignments", and what the picture is
// at any moment. Frames at 30 a second; every function also takes a moment
// between two frames, which is how the motion blur is drawn.

import {interpolate, spring} from 'remotion';
import {GROUPS, HEART, HEART_GROUP, bodyView} from './anatomy';
import type {BodyCam} from './anatomy';
import type {Body, Dust, Film, Flight, Post, Room, Shot, Title, Tunnel, Wall} from './stage';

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
// one: "No." (544), the name (752), the heart's burst (960), the real heart
// (1012), the body (1064), its names (1168), the exploded view (1324), the
// campus (1480), the city (1688), the wall (1896), the kaleidoscope (2000),
// the name again (2052).
export const BEAT = 13;
export const BAR = BEAT * 4;

// The beats.
export const T = {
  // one question, one answer
  ask: 6, answer: 54, thanks: 74, here: 106, zoom: 122, landed: 164,
  // "while you're here": four more, each quicker than the last
  list: 168, item: [198, 281, 350, 409],
  // the full stop, his thanks (typed, then left to be read, then a beat of nothing), and "No."
  met: 458, thanks2: 492, no: 544,
  // through the ring
  dive: 550, watch: 572, through: 596, tunnel: 648,
  // the name, the sand, and the drawn heart: two bars from the sweep to the burst, the heart whole for most of the second
  title: 752, sweep: 856, heart: 864, burst: 960,
  // the app's 3D Body: the real heart, the body that grows out of it, its parts named, taken apart, put back
  real: 1012, build: 1064, chart: 1168, explode: 1324, back: 1402, gather: 1454,
  // the app's campus: a day in four bars, the last of them the run up its drive into a lamp's light
  campus: 1480, dive2: 1636,
  // the glossary as a city, the wall, the end
  fly: 1688, into: 1870, wall: 1896,
  steps: [1922, 1948, 1974], kal: 2000, finale: 2052, glitch: 2117, black: 2143,
  // the pager
  pager: 2161, anyway: 2237, card: 2283, tick: 2319, again: 2353, last: 2387, end: 2441,
};
// The picture's own clock (the shaders' time, the dice of each knock) is counted so that "No." is its frame 700,
// where "No." stood when the pieces after it were first drawn. A change to the opening's length then leaves every
// later frame exactly as it was, and render-parts.cjs can keep those pieces.
export const KEPT = 700 - T.no;


// The four words he goes on to show. es / looks / means are falsefriends/list.js's own.
export const ITEMS = [
  {es: 'embarazada', looks: 'embarrassed', means: 'pregnant'},
  {es: 'constipado', looks: 'constipated', means: 'congested'},
  {es: 'once', looks: 'once', means: 'eleven'},
  {es: 'sano', looks: 'sane', means: 'healthy'},
];
export const FLIP = 44;      // frames into a word when it turns over into what it means
export const TICK = 52;      // and when its row is ticked
// Both are counted in a word of 91 frames, the pace the list began at. Each word is now quicker than the last
// (SPAN), and everything inside a word keeps its place in it: wordAt(i, k) is where the moment that was k frames
// into word i falls now.
export const SPAN = T.item.map((at, i) => (i < 3 ? T.item[i + 1] : T.met) - at);
export const PACE = SPAN.map((n) => n / 91);
export const wordAt = (i: number, k: number) => T.item[i] + Math.round(k * PACE[i]);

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
// through the dive, then at a steady rate. One curve, so it never stalls. It is
// counted back from "No.", not on from the list: how far it has wound by the
// dive is part of every later frame, and those are kept (KEPT, above).
const WIND = {from: T.no - 55, slow: 0.02, fast: 0.03};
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
  const [, , i2, i3] = T.item;
  const appear = sp(f, T.here + 10, 12, 200, 0.6);
  const close = ease(f, T.zoom + 20, T.landed);                    // the spinner's arc closes
  const f0 = wordAt(0, FLIP), f1 = wordAt(1, FLIP), g2 = wordAt(2, 4), g3 = wordAt(3, 4);   // the ring's four changes, one a word
  const disc = sp(f, f0, 13, 150);
  const punch = bump(f, f0, 5, 17, 0.07) + bump(f, f1, 5, 17, 0.07);
  const glass = ease(f, g2, wordAt(2, 30));
  const swell = sp(f, g2, 13, 90);
  const morph = sp(f, g3, 15, 60, 1.1);
  const since = Math.max(0, Math.min(f, T.dive) - g3) / FPS;       // the glass ring tumbles until the dive
  const mid = eio(f, T.met + 4, T.met + 50);                       // to the middle of the picture
  const face = ease(f, T.dive, T.dive + 30);                       // it turns to face us
  const fly = ramp(f, T.dive + 14, T.through);
  const turn = since * 1.5, ahead = Math.ceil(turn / Math.PI) * Math.PI;
  const drift = f >= i2 ? Math.sin((f - i2) / 26) * 9 * (1 - face) : 0;
  let echo: [number, number, number] = [0, 0, 0];
  for (const at of [f0, f1, g2, g3]) if (f >= at) echo = [0, 1, 2].map((k) => ramp(f, at + k * 5, at + 30 + k * 5)) as [number, number, number];
  return {
    flood: ease(f, i2, wordAt(2, 60)),
    ring: [lerp(cam.x, 960, mid), lerp(cam.y, 540, mid) + drift, SPIN.r * cam.s * (f < T.zoom ? appear : 1) * (1 + punch) * (1 + 0.22 * swell) * (1 + 0.32 * mid) * Math.exp(3 * fly * fly * fly)],
    inner: lerp(0.7, 0.77, close) * (1 - Math.min(1, disc)),
    arc: [lerp(0.72, 1, close), (f / FPS) * 7.2],
    fill: ease(f, f1, wordAt(1, FLIP + 26)),
    glass,
    morph,
    rot: [0.95 * Math.sin(since * 1.15) * (1 - face), f < T.dive ? turn : lerp(turn, ahead, face)],
    word: [lerp(1150, 0, ease(f, wordAt(2, 8), wordAt(2, 38))), ramp(f, wordAt(2, 8), wordAt(2, 14)) * (1 - ramp(f, wordAt(2, 44), wordAt(2, 54)))],
    dig: [ramp(f, wordAt(2, 52), wordAt(2, 57)) * (1 - ramp(f, i3, i3 + 9)), 0.55 + 0.45 * sp(f, wordAt(2, 52), 12, 170)],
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
    rays: eio(f, T.title + 26, T.title + 60) * (1 - eio(f, T.sweep + 30, T.sweep + 44)),      // the light goes out as it reaches the last letter: the heart is already coming together beside it
    sweep: lerp(-0.06, 1.06, ramp(f, T.sweep, T.sweep + 40)),
  };
}

// ------------------------------------------------------------ the 3D Body
// The camera on the body. It begins a hand's width from the heart, pulls back
// as the body grows until the whole of it stands in the picture, goes in on
// the trunk while the parts are named, steps back for the legs, pushes into
// the exploded view on a wider lens, and comes out again.
const geo = (a: number, b: number, t: number) => Math.exp(lerp(Math.log(a), Math.log(b), t));
const NAMED = {from: T.chart + BEAT, each: BEAT / 4, legs: T.chart + 8 * BEAT};      // when the labels land: 27 of them, one on every quarter of a beat, then the three of the leg
function bodyCamAt(f: number): BodyCam {
  const out = eio(f, T.build, T.chart - 6);                               // the pull back
  const trunk = eio(f, T.chart - 2, T.chart + 26) * (1 - eio(f, NAMED.legs - 14, NAMED.legs + 18));     // in on the trunk, and back for the legs
  const apart = eio(f, T.explode - 4, T.explode + 30) * (1 - eio(f, T.back - 4, T.back + 22));           // back, so that all four figures of the exploded view fit; and in again
  const fall = Math.pow(ramp(f, T.gather, T.campus), 2);
  const scale = geo(geo(lerp(4700, 4950, ramp(f, T.real - 8, T.build)), 548, out), 860, trunk) * lerp(1, 0.71 + 0.03 * ramp(f, T.explode, T.back), apart) * (1 + 0.5 * fall);     // pixels to a metre where it looks
  const focal = 2600;
  const at = (k: number) => lerp(lerp(HEART[k], [0, 0.9, 0][k], out), [0, 1.21, 0][k], trunk);
  return {
    look: [at(0), at(1) - 0.03 * apart, at(2)], dist: focal / scale, focal, lift: 0.1 * apart,       // taken apart, the figures stand between the clock and the caption
    yaw: -0.5 + 0.3 * ramp(f, T.real - 10, T.build) + (2 * Math.PI - 0.12) * eio(f, T.build, T.chart) + 0.62 * ramp(f, T.chart, T.explode) + (2 * Math.PI - 0.5) * eio(f, T.explode, T.back + 8) + 0.3 * ramp(f, T.back, T.campus),
    pivot: [lerp(HEART[0], 0, out), lerp(HEART[2], 0, out)],
    centre: lerp(520, 540, out),
  };
}
// When each group of the body begins to spread from the heart, and how long it takes (frames after the body begins):
// the arteries first, the veins behind them, then the bones, the organs, the nerves, the muscles, and the skin last.
// Group 14 is not shown; 15 is the heart, there from the start.
const BEGIN = [46, 0, 8, 20, 30, 34, 40, 40, 40, 44, 50, 50, 58, 66, -1, 0];
const TAKES = [48, 58, 58, 62, 44, 46, 38, 38, 38, 54, 44, 44, 44, 40, 1, 1];
const SHINE = [0.2, 1.3, 1.1, 1, 0.75, 0.9, 1.2, 1.2, 1.2, 0.24, 0.3, 0.4, 0.26, 0.7, 0, 1];
// Taken apart, the body is four figures side by side, 0.9 m from one to the next: the muscles, the skeleton (with its
// ligaments), the organs (brain and nerves among them, in the skin's outline), and the heart with its vessels.
const ASIDE = [0.45, 1.35, 1.35, -0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, -0.45, -1.35, 0.45, 0, 1.35];
const APART = [1.3, 1.15, 1.15, 1.2, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.2, 3.2, 0.55, 0, 1];      // and how much brighter each is, standing alone
export const FIGURES: {x: number; name: string}[] = [{x: -1.35, name: 'muscles'}, {x: -0.45, name: 'skeleton'}, {x: 0.45, name: 'organs'}, {x: 1.35, name: 'heart and vessels'}];
const lub = (x: number) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x))), 2);
// The parts the chart names, in the order they are named: the catalogue's own number for each (atlas/hub-catalogue.json,
// where its names come from; none is typed here), which side of the picture its label hangs on, and what the label's
// line points at when the structure's middle would not do (one of a pair, one named piece, or a piece's outermost corner).
export const CHART: {id: string; side: 'L' | 'R'; at?: string}[] = [
  {id: 'FMA50801', side: 'R'},                                  // brain
  {id: 'FMA52748', side: 'L'},                                  // mandible
  {id: 'FMA7647', side: 'R'},                                   // spinal cord
  {id: 'FMA7394', side: 'L'},                                   // trachea
  {id: 'FMA13321', side: 'R', at: 'side:left'},                 // clavicle
  {id: 'FMA13303', side: 'L', at: 'side:right'},                // humerus
  {id: 'FMA3734', side: 'R', at: 'piece:Arch of aorta'},        // aorta
  {id: 'FMA7195', side: 'L', at: 'side:right'},                 // lung
  {id: 'FMA7088', side: 'R'},                                   // heart
  {id: 'FMA7485', side: 'L'},                                   // sternum
  {id: 'FMA7574', side: 'R', at: 'tip:Left sixth rib'},         // rib
  {id: 'FMA7131', side: 'L'},                                   // esophagus
  {id: 'FMA7148', side: 'R'},                                   // stomach
  {id: 'FMA13295', side: 'L'},                                  // diaphragm
  {id: 'FMA9604', side: 'R', at: 'side:left'},                  // adrenal gland
  {id: 'FMA7197', side: 'L'},                                   // liver
  {id: 'FMA7196', side: 'R'},                                   // spleen
  {id: 'FMA7202', side: 'L'},                                   // gallbladder
  {id: 'FMA9704', side: 'R', at: 'side:left'},                  // ureter
  {id: 'FMA7198', side: 'L'},                                   // pancreas
  {id: 'FMA13478', side: 'R', at: 'piece:Third lumbar vertebra'},   // vertebral column
  {id: 'FMA7203', side: 'L', at: 'side:right'},                 // kidney
  {id: 'FMA7200', side: 'R'},                                   // small intestine
  {id: 'FMA7201', side: 'L', at: 'piece:Ascending colon'},      // large intestine
  {id: 'FMA15900', side: 'R'},                                  // urinary bladder
  {id: 'FMA14542', side: 'L'},                                  // appendix
  {id: 'FMA9600', side: 'L'},                                   // prostate
  {id: 'FMA9611', side: 'R', at: 'side:left'},                  // femur
  {id: 'FMA24485', side: 'L', at: 'side:right'},                // patella
  {id: 'FMA24476', side: 'R', at: 'side:left'},                 // tibia
];
// The same, as the rows the picture ticks off while the body grows (frames after it begins: when a row shows, when it is ticked).
export const GROWS: {name: string; from: number; done: number}[] = [
  {name: 'arteries', from: BEGIN[1], done: BEGIN[1] + TAKES[1]}, {name: 'veins', from: BEGIN[2], done: BEGIN[2] + TAKES[2]}, {name: 'bones', from: BEGIN[3], done: BEGIN[3] + TAKES[3]},
  {name: 'organs', from: BEGIN[4], done: BEGIN[5] + TAKES[5]}, {name: 'nerves', from: BEGIN[9], done: BEGIN[9] + TAKES[9]}, {name: 'muscles', from: BEGIN[12], done: BEGIN[12] + TAKES[12] - 2}, {name: 'skin', from: BEGIN[13], done: BEGIN[13] + TAKES[13] - 4},
];
export const namedAt = (i: number) => (i < 27 ? NAMED.from + i * NAMED.each : NAMED.legs + (i - 27) * (BEAT / 2));
export const PARTS = 2234;                                       // the pieces in the 3D Body (atlas/models/atlas.json)
export function bodyCam(f: number){ const cam = bodyCamAt(f); return {...bodyView(cam), cam}; }
export const apartAt = (f: number) => sp(f, T.explode, 14, 80, 1.1) * (1 - sp(f, T.back, 12, 170, 0.9));
function bodyAt(f: number): Body {
  const {mvp, eye, light, sideways} = bodyCam(f);
  const pair = (f - T.real) / (2 * BEAT), phase = pair - Math.floor(pair);
  const named = ramp(f, T.chart, T.chart + 30) * (1 - ramp(f, T.explode - 6, T.explode + 4));
  const apart = apartAt(f), alone = Math.min(1, Math.max(0, apart));
  const fall = Math.pow(ramp(f, T.gather, T.campus - 1), 2.4);
  const grow = BEGIN.map((b, g) => (g === HEART_GROUP ? 1 : b < 0 ? 0 : g === 1 || g === 2 || g === 9 ? ease(f, T.build + b, T.build + b + TAKES[g]) : ramp(f, T.build + b, T.build + b + TAKES[g])));
  const lit = ease(f, T.real - 7, T.real + 3);
  // as the camera backs out through the ribs every bone is in front of every other, and see-through things add up to white: turned down while it is that close
  const near = ease(f, T.build + 12, T.build + 26) * (1 - ease(f, T.build + 42, T.build + 60));
  const gain = SHINE.map((x, g) => (g === HEART_GROUP ? lit : x * lerp(1, 0.5, named) * lerp(1, APART[g], alone) * lerp(1, 0.4, near)) * (1 + 5 * fall));
  if (gain.length !== GROUPS) throw new Error('the body has 16 groups');
  return {
    mvp, sideways, aside: ASIDE, eye, light, grow, gain,
    floor: eio(f, T.build + 40, T.chart - 10) * (1 - 0.6 * eio(f, T.chart, T.chart + 26) * (1 - eio(f, NAMED.legs - 14, NAMED.legs + 18))) * (1 - ramp(f, T.gather, T.gather + 12)), turn: f / FPS,
    beat: lub(phase * 4.5) + 0.6 * lub((phase - 0.26) * 4.5) + bump(f, T.real - 2, 3, 12, 1.4),
    explode: apart, gather: fall, solid: 1, fill: 0.05, rim: 0.3,
    scan: f >= T.chart - 8 && f < T.chart + 34 ? lerp(1.82, -0.1, ramp(f, T.chart - 8, T.chart + 34)) : -9,
    marks: CHART.map((c, i) => [c.id, 1.8 * (1 - ramp(f, namedAt(i), namedAt(i) + 12)) * (f >= namedAt(i) ? 1 : 0), ease(f, namedAt(i), namedAt(i) + 6) * (1 - ramp(f, T.explode - 6, T.explode + 4))] as [string, number, number]).filter((m) => m[1] > 0 || m[2] > 0),
  };
}

// ------------------------------------------------------------- the campus
// The film of the app's 3D campus (between-assignments/film-campus.cjs draws it
// from this plan, a frame of film for a frame of video). A whole midsummer day
// in under two bars, the camera coming round the front of the board as the
// five buildings go up two floors at a time; night, and each one is finished on
// a beat, with fireworks over its roof as the app does it; then the camera drops
// to the street and goes up the drive beside its row of lamps, into the last one.
// The board: x from -43 to 41, z from -77 (the back) to 19 (Prospect Avenue, the front), y up.
export const CAMPUS = {
  frames: T.fly - T.campus,
  day: 98,                                                                         // dawn to dark
  begin: {t: 14, e: 24, s: 34, n: 44, c: 54} as Record<string, number>,          // when each building starts to go up
  step: 9, rise: 0.2,                                                              // a step every 9 frames, a fifth of the building each: at nine tenths in four
  finish: {t: 91, e: 104, s: 117, n: 130, c: 143} as Record<string, number>,     // and when its last floor lands: a beat apart
  dive: 156,                                                                       // the drop to the street begins, on the bar
};
const KEYS: {n: number; pos: number[]; look: number[]; fov: number}[] = [
  {n: 0, pos: [-62, 52, 86], look: [-4, 0, -26], fov: 30},              // dawn, from over the front left corner
  {n: 39, pos: [-18, 34, 70], look: [0, 2, -18], fov: 34},              // morning, nearly square on, and closer
  {n: 78, pos: [30, 26, 56], look: [1, 3, -16], fov: 36},               // afternoon, from the front right
  {n: 104, pos: [20, 26, 60], look: [0, 4, -22], fov: 36},              // night: all five roofs in the picture for the fireworks
  {n: 143, pos: [8, 20, 50], look: [1, 3, -16], fov: 38},               // the last one is finished
  {n: 156, pos: [4, 13, 40], look: [0, 2.8, -12], fov: 42},             // and down it goes
  {n: 176, pos: [-1.5, 4.8, 18], look: [-2.4, 2.3, -6], fov: 52},       // over Prospect Avenue, between two trees, at the mouth of the drive
  {n: 207, pos: [-2.915, 2.155, -2.39], look: [-2.94, 2.15, -6], fov: 62},   // along the drive's row of lamps, and into the last one's light
];
if (KEYS[KEYS.length - 1].n !== CAMPUS.frames - 1 || KEYS[5].n !== CAMPUS.dive) throw new Error('the campus camera and its plan have come apart');
// A smooth line through the camera's stops (Catmull-Rom): no corner at a stop.
const through = (v: number[][], i: number, u: number) => v[0].map((_, k) => {
  const p0 = v[Math.max(0, i - 1)][k], p1 = v[i][k], p2 = v[i + 1][k], p3 = v[Math.min(v.length - 1, i + 2)][k];
  return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
});
export function campusAt(n: number){
  // the drop gathers speed all the way in: it leaves at half its average speed and arrives at half as much again
  const v = Math.min(1, Math.max(0, (n - CAMPUS.dive) / (CAMPUS.frames - 1 - CAMPUS.dive)));
  const m = n <= CAMPUS.dive ? Math.max(0, n) : CAMPUS.dive + (CAMPUS.frames - 1 - CAMPUS.dive) * (0.5 * v + 0.5 * v * v);
  const last = KEYS.length - 2;
  let i = 0; while (i < last && m >= KEYS[i + 1].n) i++;
  const u = Math.min(1, Math.max(0, (m - KEYS[i].n) / (KEYS[i + 1].n - KEYS[i].n)));
  const pos = through(KEYS.map((k) => k.pos), i, u), look = through(KEYS.map((k) => k.look), i, u);
  const day = Math.min(1, Math.max(0, n) / CAMPUS.day);
  const levels: Record<string, number> = {};
  for (const k in CAMPUS.begin) levels[k] = n >= CAMPUS.finish[k] ? 1 : n < CAMPUS.begin[k] ? 0 : Math.min(0.9, 0.1 + CAMPUS.rise * Math.floor((n - CAMPUS.begin[k]) / CAMPUS.step));
  return {
    pos, look, fov: lerp(KEYS[i].fov, KEYS[i + 1].fov, u),
    hour: lerp(5.2, 21.3, day * day * (3 - 2 * day) * 0.35 + day * 0.65) + Math.max(0, n - CAMPUS.day) * 0.004,     // dawn to dark, lingering a little at each end
    t: n < CAMPUS.day ? n * 0.2 : CAMPUS.day * 0.2 + (n - CAMPUS.day) * 0.07,      // the cars and people: six times life's speed by day, twice by night
    levels,
  };
}
function filmAt(f: number): Film {
  const n = Math.min(CAMPUS.frames - 1, Math.max(0, Math.round(f - T.campus)));
  return {n, gain: 1, fire: Object.keys(CAMPUS.finish).map((k) => [k, f - T.campus - CAMPUS.finish[k]] as [string, number]).filter((x) => x[1] >= 0 && x[1] < 94)};
}

// ---------------------------------------------------- the dust, twice
// First the name, which blows away and gathers into a heart; the heart bursts
// and its sparks come back as the real heart. Much later the same points of
// light are the glossary's city.
const CRUISE = 46;           // pixels a frame down the avenue: one block of the city (shapes.ts) every beat
function dustAt(f: number): Dust {
  const formed = ramp(f, T.heart + 34, T.heart + 52);
  const u = Math.max(0, f - T.fly);                                // frames into the flight
  const pair = (f - T.burst) / (2 * BEAT), phase = pair - Math.floor(pair);   // the heart beats every two beats of the music, and bursts on one
  const alive = f < T.burst ? 1 : 0;
  const since = (f - T.heart) / FPS;
  const beat = (f - T.fly) / BEAT, wave = beat - Math.floor(beat);
  const city = f >= T.campus;                                      // by then the dust is the city, and only that
  const cam = bodyCamAt(f);
  return {
    m1: ramp(f, T.heart, T.heart + 52),
    m2: city ? 1 : 0,
    m3: city ? 0 : ramp(f, T.burst, T.real),
    real: [cam.yaw, cam.focal / cam.dist, 1400 / cam.dist],
    yawH: 0.78 * Math.sin(since * 1.45) + 0.16 * since - 0.35,
    beat: alive * formed * (lub(phase * 4.5) + 0.6 * lub((phase - 0.26) * 4.5)) + bump(f, T.burst - 3, 3, 8, 1.6),
    lit: alive * formed * (0.5 * lub(phase * 4.5) + 0.3 * lub((phase - 0.26) * 4.5)),
    // the camera hangs over the city as its towers go up, then goes: gathering speed, cruising, and the last rush
    dolly: CRUISE * (u < 26 ? (u * u) / 52 : u - 13) + 2600 * Math.pow(ramp(f, T.into, T.wall + 2), 2.2),
    roll: 0.3 * Math.sin((Math.PI * u) / 52) * ramp(u, 0, 26) * (1 - ramp(f, T.into - 13, T.wall)) + 0.5 * Math.pow(ramp(f, T.into, T.wall), 2),      // it banks one way for a bar, then the other
    sway: 120 * Math.sin((Math.PI * u) / 52) * (1 - ramp(f, T.into - 13, T.wall)),
    alt: lerp(700, 205, eio(f, T.fly - 4, T.fly + 52)) + 250 * Math.pow(Math.sin(Math.PI * ramp(f, T.fly + 96, T.into - 6)), 2),      // down into the avenue; in the third bar it lifts over the street and comes back down
    front: lerp(900, 4400, Math.pow(ramp(f, T.fly - 4, T.fly + 30), 1.15)),      // the far skyline stands at the cut; the ring of rising towers reaches the camera in the first bar
    pulse: f < T.fly ? -9000 : -1300 + 8600 * Math.pow(wave, 0.8),
    end: Math.pow(ramp(f, T.into - 40, T.wall), 2),                // the light at the end of the avenue comes up to meet us
    warm: eio(f, T.fly + 120, T.into + 14),
    gain: city ? 1 - ramp(f, T.wall - 2, T.wall + 4) : 1 - ramp(f, T.real + 1, T.real + 13),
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

// The knocks: a moment that lands hard shakes the whole picture (pixels) and streaks it out from the middle for a few frames.
const HITS: {at: number; shake: number; punch: number; over: number}[] = [
  ...T.item.map((_, i) => ({at: wordAt(i, FLIP), shake: 12 + 3 * i, punch: 0.08 + 0.02 * i, over: 12})),      // each word harder than the last
  {at: T.no, shake: 44, punch: 0.3, over: 14},
  {at: T.tunnel + 38, shake: 13, punch: 0.2, over: 18},
  {at: T.title, shake: 30, punch: 0.3, over: 18},
  {at: T.burst, shake: 36, punch: 0.3, over: 16},
  {at: T.real, shake: 20, punch: 0.2, over: 16},
  {at: T.build, shake: 22, punch: 0.2, over: 14},
  {at: T.explode, shake: 30, punch: 0.28, over: 18},
  {at: T.back, shake: 22, punch: 0.18, over: 14},
  {at: T.campus, shake: 0, punch: 0.3, over: 20},
  ...Object.values(CAMPUS.finish).map((n) => ({at: T.campus + n, shake: 9, punch: 0, over: 9})),
  {at: T.fly, shake: 22, punch: 0.4, over: 22},
  {at: T.wall, shake: 30, punch: 0.3, over: 16},
  ...T.steps.map((at) => ({at, shake: 20, punch: 0.16, over: 12})),
  {at: T.kal, shake: 22, punch: 0.24, over: 16},
  {at: T.finale, shake: 30, punch: 0.26, over: 14},
];
function knock(f: number){
  let x = 0, y = 0, punch = 0, leak = 0;
  for (const h of HITS){
    const k = f - h.at;
    if (k < 0 || k > h.over * 2) continue;
    const e = Math.exp((-3 * k) / h.over);
    const dice = h.at + KEPT;
    x += h.shake * e * Math.sin(k * 2.9 + dice); y += h.shake * e * Math.cos(k * 3.7 + dice * 1.3); punch += h.punch * e;
    if (h.punch >= 0.2) leak += h.punch * Math.exp((-1.6 * k) / h.over);      // a hard one lets light in at the edge of the lens, and that lingers
  }
  return {shake: [x, y] as [number, number], punch, leak: Math.min(1, leak * 2.2)};
}
// The lens every shot is seen through: streaks of light sideways off whatever is brightest, a warm ring round it, and
// the film's colour (cool in the dark, warm in the light). A shot says only where it wants more or less of one.
const post = (f: number, o: Partial<Post>): Post => {
  const k = knock(f);
  return {bloom: [0, 0], thr: 0.9, ca: 0.0006, glitch: 0, flash: 0, fade: 1, grain: 0.028, vig: 0, streak: 0.5, hal: 0.3, grade: 1, shake: k.shake, ...o, punch: k.punch + (o.punch ?? 0), leak: k.leak * (o.leak ?? 1)};
};

// The black bars of a cinema screen (2.39 to 1). They close as the Hub says "Watch this." and open again, on the hit,
// when the body starts to grow and wants the whole height. 0 is none, 1 is closed to BARS pixels each.
export const BARS = 138;
export const barsAt = (f: number) => eio(f, T.watch - 2, T.watch + 10) * (1 - eio(f, T.build, T.build + 9));
// The pager's beeps: three, three times, in frames after it goes off. The picture flashes red on each, and the sound plays them.
export const BEEPS = [0, 1, 2].flatMap((group) => [0, 1, 2].map((k) => group * 24 + k * 5.4));

// Everything the stage needs to draw one moment.
export function shotAt(f: number): Shot {
  const t = (f + KEPT) / FPS;
  if (f < T.through){
    const room = roomAt(f), lit = room.flood;
    const moving = (f > T.zoom && f < T.landed) || f > T.dive + 14;
    const slam = f >= T.no ? 0.7 * (1 - ease(f, T.no, T.no + 9)) : 0;                  // "No." lands in a flash of white
    return {t, room, blur: moving ? 0.45 : 0, post: post(f, {bloom: [0.1 * lit, 0.12 * lit], thr: 0.92, vig: 0.42 * lit, ca: 0.0006 + 0.004 * ramp(f, T.dive + 20, T.through) + 0.006 * slam, flash: slam, streak: lerp(0.6, 0.3, lit), hal: 0.2})};
  }
  if (f < T.title + 34){
    const title = f >= T.title ? titleAt(f) : undefined;
    const dark = eio(f, T.through + 20, T.tunnel + 30);
    return {t, tunnel: tunnelAt(f), flight: f >= T.tunnel ? flightAt(f) : undefined, title, blur: 0.7, post: post(f, {bloom: [lerp(0.1, 0.42, dark), lerp(0.12, 0.55, dark)], thr: lerp(0.92, 0.6, dark), ca: lerp(0.0046, 0.006, dark), vig: 0.42, grain: 0.035, streak: lerp(0.3, 1, dark) * (1 - 0.7 * ramp(f, T.title - 4, T.title + 6)), hal: 0.4})};
  }
  if (f < T.real - 8){
    // the name, the dust, the drawn heart, and its burst
    const title = f < T.sweep + 46 ? titleAt(f) : undefined;
    const dust = f >= T.sweep - 2 ? dustAt(f) : undefined;
    return {t, title, dust, blur: f > T.sweep ? 0.5 : 0.25, post: post(f, {bloom: [0.6, 0.8], thr: 0.45, ca: 0.003 + 0.004 * ramp(f, T.burst, T.burst + 20), vig: 0.3, grain: 0.035, streak: lerp(0.3, 1, ramp(f, T.sweep, T.sweep + 30)), hal: 0.45, flash: 0.3 * (1 - ease(f, T.burst, T.burst + 12)) * (f >= T.burst ? 1 : 0)})};      // the name is a slab of light: it gets little of the streak, the dust after it all of it
  }
  if (f < T.campus){
    // the 3D Body; the last of the dust is still landing on the real heart as it lights
    const dust = f < T.real + 14 ? dustAt(f) : undefined;
    const whole = eio(f, T.build + 20, T.chart);                      // a whole body is far more light than a heart: less glow
    const fall = Math.pow(ramp(f, T.gather, T.campus), 3);
    const pulse = (at: number, size: number, over: number) => (f >= at ? size * (1 - ease(f, at, at + over)) : 0);
    const slow = f >= T.chart + 30 && f < T.explode - 2 && !(f > NAMED.legs - 16 && f < NAMED.legs + 20);
    return {
      t, dust, body: bodyAt(f), blur: slow ? 0 : 0.5, samples: f < T.build ? 8 : f < T.chart ? 4 : f >= T.explode && f < T.explode + 26 ? 5 : f >= T.back - 2 && f < T.back + 16 ? 5 : f >= T.gather ? 5 : 3,
      post: post(f, {bloom: [lerp(0.5, 0.3, whole), lerp(0.7, 0.42, whole)], thr: lerp(0.5, 0.56, whole), ca: 0.003 + 0.012 * fall, vig: 0.3, grain: 0.035, punch: 0.5 * fall, streak: lerp(0.8, 0.45, whole),
        flash: Math.max(pulse(T.real - 1, 0.34, 16), pulse(T.build, 0.16, 12), pulse(T.explode, 0.3, 14), pulse(T.back, 0.26, 12), Math.pow(ramp(f, T.campus - 8, T.campus), 2))}),
    };
  }
  if (f < T.fly){
    // the campus: in from the white as the sun comes up, out into the white of the last lamp on its drive
    const n = f - T.campus, dark = eio(n, CAMPUS.day - 10, CAMPUS.day + 4), in2 = Math.pow(ramp(f, T.dive2 + 8, T.fly), 2.4);
    return {t, film: filmAt(f), blur: 0, post: post(f, {bloom: [lerp(0.05, 0.3, dark), lerp(0.06, 0.4, dark)], thr: lerp(0.86, 0.6, dark), ca: 0.0012 + 0.012 * in2, vig: lerp(0.16, 0.34, dark), grain: 0.03, punch: 0.42 * in2, streak: lerp(0.12, 0.8, dark), hal: lerp(0.12, 0.4, dark),
      flash: Math.max(1 - ease(f, T.campus, T.campus + 24), Math.pow(ramp(f, T.fly - 12, T.fly), 2))})};
  }
  if (f < T.wall){
    const rush = ramp(f, T.into, T.wall);
    return {t, dust: dustAt(f), blur: 0.5, post: post(f, {bloom: [0.2, 0.3], thr: 0.62, ca: 0.003 + 0.01 * rush * rush, vig: 0.3, grain: 0.035, streak: 0.8, hal: 0.4, flash: Math.max(1 - ease(f, T.fly, T.fly + 18), Math.pow(ramp(f, T.wall - 9, T.wall), 2))})};
  }
  if (f < T.black){
    const stepping = T.steps.some((at) => f >= at - 1 && f < at + 16);
    const g = ramp(f, T.glitch, T.black);
    return {t, wall: wallAt(f), blur: stepping || f >= T.kal ? 0.5 : 0, post: post(f, {bloom: [0.26, 0.36], thr: 0.62, ca: 0.0045 + 0.004 * ramp(f, T.kal, T.kal + 30) + 0.012 * g, vig: 0.35, grain: 0.035, streak: 0.8, hal: 0.4, flash: 1 - ease(f, T.wall, T.wall + 16), glitch: g})};
  }
  return {t, blur: 0, post: post(f, {fade: 0})};
}

// ------------------------------------------------------- what is said
// Every line of the conversation: who says it, from when, until when. The
// interpreter's lines are typed, TYPING characters a frame. The picture
// draws these and the sound clicks along with them.
// A line with `pop` is not eased in: it is there, whole, on its frame. A typed line with a `rate` is typed
// that many characters a frame instead.
export type Said = {at: number; until: number; who: 'you' | 'hub'; text: string; typed?: boolean; pop?: boolean; rate?: number};
export const TYPING = 0.62;
export const TERMINAL: Said[] = [
  {at: T.ask, until: T.answer - 6, who: 'you', text: 'intoxicado = intoxicated?', typed: true},
  {at: T.answer, until: T.zoom + 50, who: 'hub', text: 'Poisoned. Not drunk.'},
  {at: T.thanks, until: T.here - 6, who: 'you', text: 'perfect, thanks', typed: true},
  {at: T.here, until: T.zoom + 50, who: 'hub', text: HERE},
];
export const SAY: Said[] = [
  {at: T.met, until: T.thanks2 - 2, who: 'hub', text: 'That’s the list.'},
  {at: T.thanks2, until: T.no - 5, who: 'you', text: 'perfect, thanks', typed: true},      // typed in 24 frames, whole for 16, gone 5 before
  {at: T.no, until: T.watch - 2, who: 'hub', text: 'No.', pop: true},
  {at: T.watch, until: T.watch + 56, who: 'hub', text: 'Watch this.'},
  {at: T.heart + 22, until: T.heart + 62, who: 'you', text: 'is that a heart?', typed: true},      // he asks as the sand comes together: the last letter and the last grains arrive within a few frames of each other
  {at: T.heart + 64, until: T.burst - 2, who: 'hub', text: 'Corazón. In 3D.'},
  {at: T.burst + 4, until: T.real - 8, who: 'hub', text: 'Too cute.'},
  {at: T.real + 2, until: T.build - 4, who: 'hub', text: 'The real one.'},
  {at: T.build + 4, until: T.build + 50, who: 'hub', text: 'It comes with a body.'},
  {at: T.build + 56, until: T.chart - 2, who: 'you', text: 'I have two minutes', typed: true},
  {at: T.chart + 4, until: T.chart + 72, who: 'hub', text: '30 parts, named in Spanish.'},
  {at: T.chart + 82, until: T.explode - 4, who: 'you', text: 'that’s 30 more words', typed: true},
  {at: T.explode + 4, until: T.explode + 40, who: 'hub', text: 'Exploded view.'},
  {at: T.explode + 46, until: T.back - 2, who: 'you', text: 'put it back', typed: true},
  {at: T.back + 2, until: T.gather + 4, who: 'hub', text: 'Fine.'},
  {at: T.campus + 6, until: T.campus + 64, who: 'hub', text: 'Your campus grows as you practice.'},
  {at: T.campus + 66, until: T.campus + 112, who: 'you', text: 'I really have to go', typed: true},
  {at: T.campus + 115, until: T.campus + 146, who: 'hub', text: 'Almost there.'},
  {at: T.campus + 149, until: T.dive2 + 22, who: 'hub', text: 'There.'},
  {at: T.fly + 16, until: T.fly + 90, who: 'you', text: 'you could have just said poisoned', typed: true},
  {at: T.fly + 94, until: T.into + 6, who: 'hub', text: 'I did.'},
  {at: T.wall + 12, until: T.steps[1] + 4, who: 'you', text: 'I asked for ONE word', typed: true},
  {at: T.steps[1] + 6, until: T.kal + 4, who: 'hub', text: 'Have them all.'},
  {at: T.kal + 10, until: T.finale, who: 'you', text: 'please stop', typed: true},
  {at: T.finale + 2, until: T.black, who: 'hub', text: 'And now, the grand finale:', typed: true},
];
export const LAST: Said[] = [
  {at: T.again, until: T.last - 4, who: 'you', text: 'again, but shorter', typed: true},
  {at: T.last, until: T.end, who: 'hub', text: 'Poisoned.'},
];

// ------------------------------------------------------------ the clock
// Time left to the next assignment. It runs in real time, and every stunt
// costs some more. Each cost is shown under the clock for a moment.
export type Cost = {at: number; s: number; tag: string};
export const COSTS: Cost[] = [
  ...ITEMS.map((it, i) => ({at: wordAt(i, TICK), s: 7, tag: it.es})),
  {at: T.tunnel + 30, s: 20, tag: 'false friends, as a tunnel'},
  {at: T.title + 44, s: 10, tag: 'its own name in lights'},
  {at: T.heart + 68, s: 10, tag: 'corazón, in 3D'},
  {at: T.real + 22, s: 10, tag: 'the real heart'},
  {at: T.build + 30, s: 20, tag: 'the 3D Body: 2,234 parts'},
  {at: T.chart + 40, s: 12, tag: '30 names, in Spanish'},
  {at: T.explode + 22, s: 8, tag: 'an exploded view'},
  {at: T.campus + 30, s: 20, tag: 'your campus, a whole day'},
  {at: T.fly + 6, s: 12, tag: 'the glossary, as a city'},
  {at: T.steps[0] + 6, s: 12, tag: 'false friends, as a wall'},
  {at: T.kal + 20, s: 6, tag: 'a kaleidoscope'},
];
export const CLOCK = 240;
// It has to read 3:20 at "No.", where the kept pieces pick it up (KEPT, above), so it too is counted back from there:
// it starts 340 frames before, as the first word arrives, and the four words cost 7 seconds each.
const STARTS = T.no - 340;
const leftOf = (costs: Cost[], finale: number, glitch: number) => (f: number) => {
  const run = Math.max(0, f - STARTS) / FPS;
  const spent = costs.reduce((a, c) => a + c.s * ease(f, c.at, c.at + 14), 0);
  return Math.max(0, CLOCK - run - spent) * (1 - eio(f, finale + 8, glitch + 4));
};
export const leftAt = leftOf(COSTS, T.finale, T.glitch);

// ------------------------------------------------------------ the cuts
// The video comes in two lengths. The long one is everything above, frame for
// frame. The 60-second one is an edit of it: the same picture, with two
// stretches left out and others going by faster, and its own lines and clock.
//
// A piece of an edit is a stretch of the long cut, from `from` up to `to`, and
// how fast it goes by: `speed` frames of the long cut to one of the edit's,
// changing evenly to `into` by the piece's end where one is given, so that
// nothing in the picture changes gear in the middle of a move.
type Piece = {from: number; to: number; speed: number; into?: number};
export type Cut = {
  id: 'long' | 'short';
  frames: number;                       // how long it is
  long: (g: number) => number;          // the moment of the long cut that this cut's frame g shows
  own: (f: number) => number;           // where a moment of the long cut falls in this one (one that was left out: where the picture jumps over it)
  shows: (f: number) => boolean;        // whether that moment is in this cut at all
  say: Said[];                          // what is said after the terminal, in this cut's own frames
  costs: Cost[];                        // what the clock is charged, in this cut's own frames
  left: (g: number) => number;          // and what it reads
};
function edit(pieces: Piece[]){
  let start = 0;
  const laid = pieces.map((p) => {
    const into = p.into ?? p.speed, n = (p.to - p.from) / ((p.speed + into) / 2);
    if (Math.abs(n - Math.round(n)) > 1e-9) throw new Error(`the piece from ${p.from} to ${p.to} is not a whole number of frames long`);
    const q = {from: p.from, to: p.to, speed: p.speed, into, start, n: Math.round(n)};
    start += q.n;
    return q;
  });
  const frames = start;
  const long = (g: number) => {
    const h = Math.round(g);            // a moment between two frames (the motion blur's) belongs to the frame it is nearest
    const p = laid.find((q) => h < q.start + q.n) ?? laid[laid.length - 1], u = g - p.start;
    return p.from + p.speed * u + ((p.into - p.speed) * u * u) / (2 * p.n);
  };
  const own = (f: number) => {
    for (const p of laid){
      if (f < p.from) return p.start;
      if (f < p.to){
        const a = (p.into - p.speed) / (2 * p.n), d = f - p.from;
        return Math.round((p.start + (a === 0 ? d / p.speed : (Math.sqrt(p.speed * p.speed + 4 * a * d) - p.speed) / (2 * a))) * 1e6) / 1e6;
      }
    }
    return frames;
  };
  return {frames, long, own, shows: (f: number) => laid.some((p) => f >= p.from && f < p.to)};
}
export const LONG: Cut = {id: 'long', frames: T.end, long: (g) => g, own: (f) => f, shows: () => true, say: SAY, costs: COSTS, left: leftAt};

// The 60-second cut. The opening and the ending are the long cut's, frame for frame; the run between them is
// 18 and three quarter bars instead of 30 and three quarters, and each big moment still sits on a bar line.
const CUT60 = edit([
  {from: 0, to: T.through, speed: 1},                                // the terminal, the list, "No.", the dive: as they are
  {from: T.through, to: T.tunnel, speed: 3, into: 1},                // through the ring in half a bar
  {from: T.tunnel, to: T.tunnel + 26, speed: 1},                     // the words, slowly enough to read
  {from: T.tunnel + 26, to: T.title, speed: 1, into: 2},             // then faster and faster, to the name
  {from: T.title, to: T.title + 58.5, speed: 2, into: 2.5},          // the name in lights: a bar, not two
  {from: T.title + 58.5, to: T.sweep, speed: 2.5, into: 1},
  {from: T.sweep, to: T.real, speed: 1},                             // the sand, the drawn heart and its burst: as they are
  // the real heart's own bar is left out: the sparks close into it, and the body begins to grow at once
  {from: T.build, to: T.chart + 72, speed: 2},                       // the body grows in one bar, and its first names land at the same pace
  {from: T.chart + 72, to: T.chart + 120, speed: 2, into: 1},        // slowing as the camera steps back for the legs
  {from: T.chart + 120, to: T.explode, speed: 1},                    // all thirty names, held to be read
  // the exploded view, the body put back and its fall into the heart are left out: the campus comes in on its white flash
  {from: T.campus, to: T.campus + 2 * BAR, speed: 2},                // the campus's day in one bar
  {from: T.campus + 2 * BAR, to: T.fly, speed: 1},                   // its night and the drive: as they are
  {from: T.fly, to: T.kal, speed: 2},                                // the city in two bars, the wall in one
  {from: T.kal, to: T.end, speed: 1},                                // the kaleidoscope, the finale, the pager, the end card: as they are
]);
const o = (f: number) => Math.round(CUT60.own(f));
for (const k of [T.no, T.title, T.sweep, T.burst, T.build, T.chart, T.campus, T.fly, T.wall, T.kal, T.finale])
  if ((CUT60.own(k) - T.no) % BAR !== 0) throw new Error(`in the 60-second cut the moment at frame ${k} of the long one is off the bar line (frame ${CUT60.own(k)})`);

// What is said in it. Up to "No." the lines are the long cut's own. After it there are fewer (a line has to be on
// long enough to read), and four of his are typed faster: he is in more of a hurry.
const SAY60: Said[] = [
  ...SAY.filter((l) => l.at <= T.no),
  {at: o(T.watch), until: o(T.watch) + 52, who: 'hub', text: 'Watch this.'},
  {at: o(T.heart) + 22, until: o(T.heart) + 62, who: 'you', text: 'is that a heart?', typed: true},
  {at: o(T.heart) + 64, until: o(T.burst) - 2, who: 'hub', text: 'Corazón. In 3D.'},
  {at: o(T.burst) + 4, until: o(T.build) - 8, who: 'hub', text: 'Too cute.'},
  {at: o(T.build) + 4, until: o(T.chart) - 4, who: 'hub', text: 'It comes with a body.'},
  {at: o(T.chart) + 4, until: o(T.chart) + 52, who: 'hub', text: '30 parts, named in Spanish.'},
  {at: o(T.chart) + 56, until: o(T.campus) - 4, who: 'you', text: 'that’s 30 more words', typed: true, rate: 0.9},
  {at: o(T.campus) + 4, until: o(T.campus) + 50, who: 'hub', text: 'Your campus grows as you practice.'},
  {at: o(T.campus) + 54, until: o(T.campus) + 90, who: 'hub', text: 'Almost there.'},
  {at: o(T.campus + 149), until: o(T.dive2) + 22, who: 'hub', text: 'There.'},
  {at: o(T.fly) + 8, until: o(T.fly) + 62, who: 'you', text: 'you could have just said poisoned', typed: true, rate: 0.9},
  {at: o(T.fly) + 66, until: o(T.wall) - 2, who: 'hub', text: 'I did.'},
  {at: o(T.wall) + 2, until: o(T.wall) + 38, who: 'you', text: 'I asked for ONE word', typed: true, rate: 1},
  {at: o(T.wall) + 40, until: o(T.kal) + 16, who: 'hub', text: 'Have them all.'},
  {at: o(T.kal) + 20, until: o(T.finale), who: 'you', text: 'please stop', typed: true, rate: 0.9},
  {at: o(T.finale) + 2, until: o(T.black), who: 'hub', text: 'And now, the grand finale:', typed: true},
];
// And its clock. It reads the same as the long cut's up to "No." (3:20), and there are 21 fewer seconds for it
// to run down in: the nine stunts that are left cost more, 160 seconds between them.
const COSTS60: Cost[] = [
  ...COSTS.filter((c) => c.at < T.no),
  {at: o(T.tunnel + 30), s: 25, tag: 'false friends, as a tunnel'},
  {at: o(T.title + 44), s: 15, tag: 'its own name in lights'},
  {at: o(T.heart + 68), s: 15, tag: 'corazón, in 3D'},
  {at: o(T.build + 30), s: 25, tag: 'the 3D Body: 2,234 parts'},
  {at: o(T.chart + 40), s: 15, tag: '30 names, in Spanish'},
  {at: o(T.campus + 30), s: 25, tag: 'your campus, a whole day'},
  {at: o(T.fly + 6), s: 20, tag: 'the glossary, as a city'},
  {at: o(T.steps[0] + 6), s: 15, tag: 'false friends, as a wall'},
  {at: o(T.kal + 20), s: 5, tag: 'a kaleidoscope'},
];
export const SHORT: Cut = {id: 'short', ...CUT60, say: SAY60, costs: COSTS60, left: leftOf(COSTS60, o(T.finale), o(T.glitch))};
{
  // the clock has to be nearly out, and not out, when the name comes back
  const last = SHORT.left(o(T.finale) + 8);
  if (last < 8 || last > 13) throw new Error(`the 60-second cut's clock reads ${last.toFixed(1)} s as the finale begins: its charges want adding up again`);
  for (const l of SAY60) if (l.until <= l.at) throw new Error(`"${l.text}" ends before it begins in the 60-second cut`);
  for (let i = 1; i < SAY60.length; i++) if (SAY60[i].at < SAY60[i - 1].until) throw new Error(`"${SAY60[i].text}" begins before "${SAY60[i - 1].text}" has gone in the 60-second cut`);
}
