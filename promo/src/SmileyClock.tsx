import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Frame, H, Stage, W} from './smiley-clock/stage';

// "Smiley vs the clock": the look test, the first 22 seconds of
// smiley-clock/SCRIPT.md. Upright 1080 x 1920, 30 fps. Every word on screen
// is in the script; the Spanish and its meanings are falsefriends/list.js's.
//
// The picture (Dr. Smiley, the gradient, the glass ball, the dust) is drawn
// by smiley-clock/stage.ts on one WebGL canvas; the words and the clock sit
// over it as ordinary page elements, so they stay sharp.

const C = {bg: '#090E1A', navy: '#252E6D', cyan: '#01B8E6', sky: '#4FD8F5', ink: '#EBEFF7', soft: '#AEB7C9', faint: '#7E8AA3', amber: '#FFB547', card: '#121A2B', line: 'rgba(124,147,232,.28)'};
const SANS = 'InterTight, system-ui, sans-serif';
const MONO = 'JetBrainsMono, ui-monospace, monospace';

const fonts: [string, string, string][] = [
  ['InterTight', '500', 'inter-tight-latin-500-normal'],
  ['InterTight', '800', 'inter-tight-latin-800-normal'],
  ['InterTight', '900', 'inter-tight-latin-900-normal'],
  ['JetBrainsMono', '400', 'jetbrains-mono-latin-400-normal'],
  ['JetBrainsMono', '500', 'jetbrains-mono-latin-500-normal'],
];
let fontsReady: Promise<unknown> = Promise.resolve();
if (typeof document !== 'undefined') {
  const wait = delayRender('fonts');
  fontsReady = Promise.all(fonts.map(([family, weight, file]) => {
    const f = new FontFace(family, `url(${staticFile('fonts/' + file + '.woff2')})`, {weight});
    return f.load().then((x) => document.fonts.add(x));
  })).then(() => continueRender(wait), () => continueRender(wait));
}

// The beats, in frames.
const T = {ask: 20, answer: 85, thanks: 150, no: 205, watch: 245, flood: 262, orb: 290, clock: 304, burst: 455, plea: 530, morph: 590, end: 680};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => {
  const t = interpolate(f, [a, b], [0, 1], clamp);
  return from + (to - from) * (1 - Math.pow(1 - t, 3));
};

// Dr. Smiley's face frames, in the order of the strip (features/smiley-engine.js).
const FACES = ['rest', 'blink1', 'blink2', 'shut', 'wink1', 'wink2', 'wink', 'smile1', 'smile2', 'smile', 'laugh1', 'laugh2', 'laugh', 'laughB', 'lookL', 'lookR', 'love', 'sleep',
  'halfL', 'halfR', 'lookU', 'lookD', 'lookUL', 'lookUR', 'lookDL', 'lookDR', 'surprised', 'sad', 'worried', 'doubt'];

// Which face he wears at a frame: the script's column "Screen".
const seq = (f: number, start: number, frames: string[], hold = 3) => frames[Math.min(frames.length - 1, Math.floor((f - start) / hold))];
function faceAt(f: number): string {
  if (f >= T.morph - 8 && f < T.morph + 50) return seq(f, T.morph - 8, ['wink1', 'wink2', 'wink', 'wink', 'wink', 'wink', 'wink', 'wink', 'wink2', 'wink1', 'smile']);
  if (f >= T.burst + 8) return seq(f, T.burst + 8, ['laugh1', 'laugh2', 'laugh', 'laughB', 'laugh', 'laughB', 'laugh', 'laughB', 'laugh', 'laugh2', 'laugh1', 'smile']);
  if (f >= T.burst - 6) return 'surprised';
  if (f >= T.orb + 24) return (f - T.orb) % 76 < 38 ? 'lookR' : 'lookL';
  if (f >= T.watch) return seq(f, T.watch, ['wink1', 'wink2', 'wink', 'wink', 'wink', 'wink', 'wink', 'wink2', 'wink1', 'smile']);
  if (f >= T.no - 6) return seq(f, T.no - 6, ['halfL', 'doubt'], 4);
  if (f >= T.thanks) return 'lookD';
  if (f >= T.answer - 6) return seq(f, T.answer - 6, ['blink1', 'shut', 'blink1', 'smile1', 'smile2', 'smile']);
  if (f >= T.ask) return 'lookD';
  return f % 90 > 84 ? 'blink2' : 'rest';
}

// A line being typed, with its block cursor.
const Typed: React.FC<{text: string; start: number; f: number; cps?: number; style?: React.CSSProperties; cursor?: string; prompt?: string}> = ({text, start, f, cps = 0.7, style, cursor = C.amber, prompt}) => {
  const n = Math.max(0, Math.min(text.length, Math.floor((f - start) * cps)));
  const typing = n < text.length;
  const blink = typing || Math.floor((f - start) / 12) % 2 === 0;
  return (
    <div style={{fontFamily: MONO, fontWeight: 400, fontSize: 44, color: C.soft, whiteSpace: 'pre', ...style}}>
      {prompt ? <span style={{color: C.amber}}>{prompt} </span> : null}
      {text.slice(0, n)}
      <span style={{display: 'inline-block', width: '0.55em', height: '1.05em', marginLeft: 4, verticalAlign: '-0.16em', background: cursor, opacity: blink ? 1 : 0}} />
    </div>
  );
};

// What Dr. Smiley says: big, his dot in front, risen into place.
const Says: React.FC<{text: string; start: number; f: number; size?: number}> = ({text, start, f, size = 92}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: f - start, fps, config: {damping: 16, stiffness: 170, mass: 0.7}});
  if (f < start) return null;
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 26, opacity: Math.min(1, (f - start) / 4), transform: `translateY(${(1 - s) * 36}px)`}}>
      <span style={{width: 22, height: 22, borderRadius: 11, background: C.cyan, boxShadow: `0 0 24px ${C.cyan}`}} />
      <span style={{fontFamily: SANS, fontWeight: 800, fontSize: size, letterSpacing: -2.5, color: C.ink, lineHeight: 1}}>{text}</span>
    </div>
  );
};

// One False Friends entry. `full` is 0 for the source chip under his answer
// and 1 for the whole card it grows into.
type Entry = {es: string; looks: string; means: string};
const FRIENDS: Entry[] = [
  {es: 'intoxicado', looks: 'intoxicated', means: 'poisoned'},
  {es: 'constipado', looks: 'constipated', means: 'congested'},
  {es: 'embarazada', looks: 'embarrassed', means: 'pregnant'},
  {es: 'once', looks: 'once', means: 'eleven'},
];
const FriendCard: React.FC<{e: Entry; full: number; width: number}> = ({e, full, width}) => (
  <div style={{width, boxSizing: 'border-box', padding: `${22 + 6 * full}px ${34 + 8 * full}px`, borderRadius: 30 + 10 * full, background: C.card, border: `2px solid ${C.line}`, boxShadow: `0 ${30 * full}px ${70 * full}px rgba(0,0,0,.55)`}}>
    <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: 5, color: C.sky}}>FALSE FRIENDS</div>
    <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 + 6 * full}}>
      <span style={{fontFamily: SANS, fontWeight: 800, fontSize: 52 + 20 * full, letterSpacing: -1.5, color: C.ink}}>{e.es}</span>
      <span style={{fontFamily: SANS, fontWeight: 500, fontSize: 34 + 6 * full, color: C.faint, textDecoration: 'line-through', textDecorationColor: '#FF6B6B', textDecorationThickness: 4}}>{e.looks}</span>
    </div>
    <div style={{height: 70 * full, opacity: full, overflow: 'hidden', fontFamily: SANS, fontWeight: 800, fontSize: 50, lineHeight: '70px', color: C.sky}}>{e.means}</div>
  </div>
);

// The clock: time left to the next assignment. It is the meter of the whole
// video, so it stays in the corner from the moment it drops in.
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const Clock: React.FC<{f: number}> = ({f}) => {
  const {fps} = useVideoConfig();
  if (f < T.clock) return null;
  const drop = spring({frame: f - T.clock, fps, config: {damping: 11, stiffness: 150, mass: 0.8}});
  // Real seconds from 4:00, then the False Friends cards cost twenty.
  const ticked = Math.max(0, (f - T.clock - 12) / fps);
  const spent = ease(f, T.burst + 6, T.burst + 40, 0, 20);
  const left = 240 - ticked - spent;
  const tag = interpolate(f, [T.burst + 6, T.burst + 14, T.burst + 110, T.burst + 126], [0, 1, 1, 0], clamp);
  const hit = interpolate(f, [T.burst + 6, T.burst + 12, T.burst + 40], [0, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', right: 56, top: 84, width: 430, transform: `translateY(${(drop - 1) * 320}px) rotate(${(1 - drop) * -8}deg)`}}>
      <div style={{padding: '24px 30px 26px', borderRadius: 30, background: 'rgba(9,13,26,.78)', border: `2px solid ${hit > 0.02 ? C.amber : C.line}`, boxShadow: `0 0 ${50 * hit}px rgba(255,181,71,${0.6 * hit})`}}>
        <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 23, letterSpacing: 5, color: C.faint}}>NEXT ASSIGNMENT</div>
        <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4}}>
          <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 92, letterSpacing: -3, color: hit > 0.02 ? C.amber : C.ink, lineHeight: 1.05}}>{mmss(left)}</span>
        </div>
        <div style={{height: 40 * tag, opacity: tag, overflow: 'hidden', fontFamily: MONO, fontWeight: 500, fontSize: 28, lineHeight: '40px', color: C.amber}}>-0:20 False Friends</div>
        <div style={{height: 8, borderRadius: 4, background: 'rgba(124,147,232,.2)', marginTop: 12}}>
          <div style={{height: 8, borderRadius: 4, width: `${(left / 240) * 100}%`, background: hit > 0.02 ? C.amber : C.sky}} />
        </div>
      </div>
    </div>
  );
};

export const SMILEY_CLOCK_FRAMES = T.end;

// Everything the stage needs to draw one frame.
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function stageAt(f: number, fps: number): Frame {
  const push = spring({frame: f - T.watch, fps, config: {damping: 14, stiffness: 90}});
  const into = spring({frame: f - T.orb, fps, config: {damping: 16, stiffness: 70}});
  const grow = spring({frame: f - T.orb, fps, config: {damping: 10, stiffness: 80, mass: 0.9}});
  const out = spring({frame: f - T.burst - 2, fps, config: {damping: 17, stiffness: 110}});
  const pop = ease(f, T.burst, T.burst + 7);
  const nod = f >= T.no && f < T.no + 20 ? Math.sin(((f - T.no) / 20) * Math.PI * 2) * -3 : 0;
  const lean = 5 * interpolate(f, [T.watch, T.watch + 8, T.watch + 30, T.watch + 44], [0, 1, 1, 0], clamp);
  const shake = f >= T.burst + 8 ? Math.sin((f - T.burst) / 3.2) * 1.6 * interpolate(f, [T.burst + 8, T.burst + 60], [1, 0], clamp) : 0;
  const float = f >= T.orb && f < T.burst ? Math.sin((f - T.orb) / 23) * 14 * into : 0;
  return {
    t: f / fps,
    flood: ease(f, T.flood, T.flood + 50),
    dim: ease(f, T.burst, T.burst + 22),
    flash: interpolate(f, [T.burst - 1, T.burst + 2, T.burst + 18], [0, 0.85, 0], clamp),
    orb: [540, 830 + float, f >= T.burst + 7 ? 0 : 415 * grow * (1 + 0.22 * pop), 1 - pop],
    smiley: {
      cx: lerp(540, 270, out),
      cy: lerp(lerp(465 + 35 * push, 815 + float, into), 270, out) + Math.sin(f / 19) * 4,
      size: lerp(lerp(430 + 150 * push, 450, into), 300, out),
      tilt: ((nod + lean + shake) * Math.PI) / 180,
      face: Math.max(0, FACES.indexOf(faceAt(f))),
      brow: f >= T.no && f < T.watch ? -0.8 : f >= T.watch && f < T.orb ? 1.6 : f >= T.burst - 6 && f < T.burst + 8 ? 2 : 0,
    },
    textX: 1080 - (f - T.orb - 4) * 22,
    textA: interpolate(f, [T.orb + 4, T.orb + 22, T.burst - 10, T.burst], [0, 1, 1, 0], clamp),
    p1: interpolate(f, [T.burst, T.burst + 62], [0, 1], clamp),
    p2: interpolate(f, [T.morph, T.morph + 62], [0, 1], clamp),
  };
}

const load = (file: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = staticFile(file); });

// The canvas. It waits for the fonts and his pictures, then draws each frame
// before the frame is photographed.
const Picture: React.FC<{state: Frame}> = ({state}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const held = useRef(true);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('the stage'));
  useEffect(() => {
    let gone = false;
    Promise.all([load('drsmiley/base.webp'), load('drsmiley/face.webp'), load('drsmiley/brow-l.webp'), load('drsmiley/brow-r.webp'), fontsReady]).then(([base, face, browL, browR]) => {
      if (gone || !canvas.current) return;
      stage.current = new Stage(canvas.current, {base, face, browL, browR}, 'InterTight');
      setReady(true);
    });
    return () => { gone = true; };
  }, []);
  useLayoutEffect(() => {
    if (!ready || !stage.current) return;
    stage.current.draw(state);
    if (held.current) { held.current = false; continueRender(handle); }
  }, [ready, state, handle]);
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return <canvas ref={canvas} width={Math.round(W * dpr)} height={Math.round(H * dpr)} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />;
};

export const SmileyClock: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const state = stageAt(f, fps);

  // The first exchange leaves as he says "Watch this."
  const talkOut = ease(f, T.watch - 4, T.watch + 14);
  const watchOut = ease(f, T.orb - 6, T.orb + 10);

  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <Picture state={state} />

      <Clock f={f} />

      {/* The question, his answer and its source, the thanks, the refusal. */}
      <div style={{position: 'absolute', left: 84, right: 84, top: 900, opacity: 1 - talkOut, transform: `translateY(${-90 * talkOut}px)`}}>
        {f >= T.ask - 12 ? <Typed text="intoxicado = intoxicated?" start={T.ask} f={Math.min(f, T.answer - 8)} prompt="›" /> : null}
        <div style={{marginTop: 44}}><Says text="Poisoned. Not drunk." start={T.answer} f={f} /></div>
        {f >= T.answer + 8 ? (
          <div style={{marginTop: 34, opacity: ease(f, T.answer + 8, T.answer + 22), transform: `translateY(${(1 - ease(f, T.answer + 8, T.answer + 22)) * 20}px)`}}>
            <FriendCard e={FRIENDS[0]} full={0} width={912} />
          </div>
        ) : null}
        {f >= T.thanks - 10 ? <div style={{marginTop: 70}}><Typed text="perfect, thanks" start={T.thanks} f={Math.min(f, T.no - 6)} prompt="›" /></div> : null}
        <div style={{marginTop: 40}}><Says text="No." start={T.no} f={f} size={120} /></div>
      </div>

      {f >= T.watch ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 1040, display: 'flex', justifyContent: 'center', opacity: 1 - watchOut, transform: `scale(${1 + 0.25 * watchOut})`}}>
          <Says text="Watch this." start={T.watch + 4} f={f} size={150} />
        </div>
      ) : null}

      {f >= T.plea - 10 ? (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 96, display: 'flex', justifyContent: 'center'}}>
          <div style={{padding: '16px 34px', borderRadius: 22, background: 'rgba(9,14,26,.9)', border: `2px solid ${C.line}`, opacity: ease(f, T.plea - 10, T.plea)}}>
            <Typed text="i have four minutes" start={T.plea} f={f} prompt="›" style={{color: C.ink}} />
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
