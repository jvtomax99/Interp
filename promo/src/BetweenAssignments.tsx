import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Frame, H, Stage, W} from './between/stage';

// "Between assignments": the first 27 seconds of between-assignments/SCRIPT.md.
// Wide, 1920 x 1080, 30 fps. An interpreter asks the Hub one word; the Hub
// answers, then keeps going. Every Spanish word and its meaning is
// falsefriends/list.js's.
//
// The picture (the room, the gradient, the ring that becomes glass) is drawn
// by between/stage.ts on one WebGL canvas. The words sit over it as ordinary
// page elements, so they stay sharp.

const C = {cyan: '#01B8E6', sky: '#5FDCF7', ink: '#F2F5FA', soft: '#A9B3C6', faint: '#69748A', amber: '#FFB547', mint: '#5EEAD4', red: '#FF6B6B', hair: 'rgba(160,178,220,.2)'};
const SANS = 'InterTight, system-ui, sans-serif';
const MONO = 'JetBrainsMono, ui-monospace, monospace';
const SERIF = 'InstrumentSerif, Georgia, serif';

const fonts: [string, string, string, string][] = [
  ['InterTight', '500', 'normal', 'inter-tight-latin-500-normal'],
  ['InterTight', '800', 'normal', 'inter-tight-latin-800-normal'],
  ['InterTight', '900', 'normal', 'inter-tight-latin-900-normal'],
  ['JetBrainsMono', '400', 'normal', 'jetbrains-mono-latin-400-normal'],
  ['JetBrainsMono', '500', 'normal', 'jetbrains-mono-latin-500-normal'],
  ['InstrumentSerif', '400', 'italic', 'instrument-serif-latin-400-italic'],
];
let fontsReady: Promise<unknown> = Promise.resolve();
if (typeof document !== 'undefined') {
  const wait = delayRender('fonts');
  fontsReady = Promise.all(fonts.map(([family, weight, style, file]) => {
    const f = new FontFace(family, `url(${staticFile('fonts/' + file + '.woff2')})`, {weight, style});
    return f.load().then((x) => document.fonts.add(x));
  })).then(() => continueRender(wait), () => continueRender(wait));
}

// The four words he goes on to show. es / looks / means are the list's own.
const ITEMS = [
  {es: 'embarazada', looks: 'embarrassed', means: 'pregnant'},
  {es: 'constipado', looks: 'constipated', means: 'congested'},
  {es: 'once', looks: 'once', means: 'eleven'},
  {es: 'sano', looks: 'sane', means: 'healthy'},
];

// The beats, in frames.
const T = {ask: 16, answer: 78, thanks: 112, here: 152, zoom: 186, landed: 246, list: 252, item: [306, 406, 506, 606], met: 708, thanks2: 736, no: 778, end: 816};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out3 = (t: number) => 1 - Math.pow(1 - t, 3);
const io = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);
const ease = (f: number, a: number, b: number) => out3(ramp(f, a, b));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// The terminal, in the video's own pixels. The spinner sits at SPIN; the
// camera dives into it and it lands at HERO as the ring.
const TERM = {x: 400, y: 300, w: 1120, h: 400, pad: 56, line: 68, first: 112, size: 34};
const CH = TERM.size * 0.6;                       // one character of the mono face
const HERE = "While you're here…";
const SPIN = {x: TERM.x + TERM.pad + CH * (HERE.length + 2) + 34, y: TERM.y + TERM.first + TERM.line * 3 + 22, r: 13};
const HERO = {x: 1345, y: 548, r: 168};

function camera(f: number){
  const e = io(ramp(f, T.zoom, T.landed));
  const s = Math.exp(Math.log(HERO.r / SPIN.r) * e);
  return {e, s, x: lerp(SPIN.x, HERO.x, e), y: lerp(SPIN.y, HERO.y, e)};
}

// Everything the stage needs to draw one frame.
function stageAt(f: number, fps: number): Frame {
  const cam = camera(f);
  const sp = (at: number, damping = 14, stiffness = 120, mass = 1) => spring({frame: f - at, fps, config: {damping, stiffness, mass}});
  const appear = sp(T.here + 14, 12, 200, 0.6);
  const close = ease(f, T.zoom + 20, T.landed);
  const [i0, i1, i2, i3] = T.item;
  const disc = sp(i0 + 50, 13, 150);
  const punch = [i0 + 50, i1 + 50].reduce((a, at) => a + interpolate(f, [at, at + 5, at + 22], [0, 0.07, 0], clamp), 0);
  const glass = ease(f, i2 + 6, i2 + 34);
  const swell = sp(i2 + 6, 13, 90);
  const morph = sp(i3 + 4, 15, 60, 1.1);
  const since = Math.max(0, f - i3 - 4) / fps;
  const drift = f >= i2 ? Math.sin((f - i2) / 26) * 10 : 0;
  const bandOf = (start: number, end: number) => interpolate(f, [start + 12, start + 30, end - 14, end], [0, 1, 1, 0], clamp);
  const row = f >= i3 ? 1 : 0;
  return {
    t: f / fps,
    flood: ease(f, i2 + 2, i2 + 64),
    ring: [cam.x, cam.y + drift, SPIN.r * cam.s * (f < T.zoom ? appear : 1) * (1 + punch) * (1 + 0.22 * swell)],
    inner: lerp(0.7, 0.77, close) * (1 - Math.min(1, disc)),
    arc: [lerp(0.72, 1, close), (f / fps) * 7.2],
    fill: ease(f, i1 + 50, i1 + 78),
    glass,
    morph,
    rot: [0.95 * Math.sin(since * 1.15), since * 1.5],
    band: {x: W - (f - (row ? i3 : i2) - 8) * 20, row, a: row ? bandOf(i3, T.met + 20) : bandOf(i2, i3 + 6)},
  };
}

// The canvas. It waits for the fonts, then draws each frame before the frame
// is photographed.
const Picture: React.FC<{state: Frame}> = ({state}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const held = useRef(true);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('the stage'));
  useEffect(() => {
    let gone = false;
    fontsReady.then(() => {
      if (gone || !canvas.current) return;
      stage.current = new Stage(canvas.current, 'InterTight');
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

// A line of the conversation. `who` is the interpreter typing (›) or the Hub (•).
const Line: React.FC<{who: 'you' | 'hub'; text: string; start: number; f: number; typed?: boolean; size?: number; hold?: number}> = ({who, text, start, f, typed, size = TERM.size, hold}) => {
  if (f < start - (typed ? 10 : 0)) return null;
  const n = typed ? Math.max(0, Math.min(text.length, Math.floor((f - start) * 0.62))) : text.length;
  const done = n >= text.length;
  const cursor = typed && (hold === undefined || f < hold) && (!done || Math.floor((f - start) / 14) % 2 === 0);
  const inn = typed ? 1 : ease(f, start, start + 9);
  return (
    <div style={{fontFamily: MONO, fontSize: size, lineHeight: 1.3, whiteSpace: 'pre', color: who === 'hub' ? C.ink : C.soft, opacity: inn, transform: `translateY(${(1 - inn) * 10}px)`}}>
      <span style={{color: who === 'hub' ? C.cyan : C.amber}}>{who === 'hub' ? '•' : '›'} </span>
      {text.slice(0, n)}
      <span style={{display: 'inline-block', width: '0.56em', height: '1.08em', marginLeft: 3, verticalAlign: '-0.18em', background: C.amber, opacity: cursor ? 1 : 0}} />
    </div>
  );
};

// The clock in the corner: time left to the next assignment. The meter of the video.
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const Clock: React.FC<{f: number; lit: number}> = ({f, lit}) => {
  const {fps} = useVideoConfig();
  if (f < T.list) return null;
  const inn = spring({frame: f - T.list - 6, fps, config: {damping: 16, stiffness: 140}});
  const left = 240 - Math.max(0, f - T.list - 20) / fps;
  return (
    <div style={{position: 'absolute', right: 72, top: 64, width: 404, opacity: Math.min(1, inn * 1.4), transform: `translateY(${(1 - inn) * -24}px)`}}>
      <div style={{padding: '18px 22px 20px', borderRadius: 14, border: `1.5px solid rgba(160,178,220,${0.26 + 0.2 * lit})`, background: `rgba(6,9,18,${0.55 + 0.2 * lit})`}}>
        <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
          <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 19, letterSpacing: 4.5, color: lit > 0.5 ? 'rgba(242,245,250,.75)' : C.faint}}>NEXT ASSIGNMENT</span>
          <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 30, color: C.ink}}>{mmss(left)}</span>
        </div>
        <div style={{height: 5, borderRadius: 3, background: 'rgba(160,178,220,.2)', marginTop: 14}}>
          <div style={{height: 5, borderRadius: 3, width: `${(left / 240) * 100}%`, background: C.ink}} />
        </div>
      </div>
    </div>
  );
};

// The list on the left: one row per word, ticked as he gets through it.
const Row: React.FC<{i: number; f: number; lit: number}> = ({i, f, lit}) => {
  const {fps} = useVideoConfig();
  const it = ITEMS[i];
  const box = ease(f, T.list + 26 + i * 5, T.list + 40 + i * 5);
  const at = T.item[i] + 56;
  const tick = spring({frame: f - at, fps, config: {damping: 11, stiffness: 220, mass: 0.6}});
  const on = f >= at;
  const text = ease(f, at + 2, at + 14);
  return (
    <div style={{display: 'flex', alignItems: 'center', height: 66, opacity: box}}>
      <div style={{width: 32, height: 32, borderRadius: 8, boxSizing: 'border-box', border: `2px solid ${on ? C.mint : `rgba(169,179,198,${0.45 + 0.3 * lit})`}`, background: on ? 'rgba(94,234,212,.14)' : 'transparent', transform: `scale(${on ? 0.8 + 0.2 * tick : 1})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg width="20" height="20" viewBox="0 0 20 20"><path d="M4 10.5 L8.4 14.6 L16 5.8" fill="none" stroke={C.mint} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.min(1, tick))} /></svg>
      </div>
      <div style={{marginLeft: 22, opacity: text, transform: `translateX(${(1 - text) * -12}px)`, fontFamily: SANS, fontWeight: 500, fontSize: 35, letterSpacing: -0.4, color: C.ink}}>
        {it.es}<span style={{color: lit > 0.5 ? 'rgba(242,245,250,.72)' : C.faint}}>  is {it.means}</span>
      </div>
      <div style={{marginLeft: 'auto', opacity: text, fontFamily: MONO, fontSize: 19, color: C.mint}}>not {it.looks}</div>
    </div>
  );
};

// The big word over the ring: it arrives, is struck through, and rolls over
// into what it really means.
const Kinetic: React.FC<{i: number; f: number}> = ({i, f}) => {
  const {fps} = useVideoConfig();
  const it = ITEMS[i], s = T.item[i];
  if (f < s || f > s + 98) return null;
  const inn = spring({frame: f - s, fps, config: {damping: 15, stiffness: 150}});
  const strike = ease(f, s + 26, s + 38);
  const roll = spring({frame: f - s - 50, fps, config: {damping: 16, stiffness: 150}});
  const out = ease(f, s + 86, s + 98);
  const big: React.CSSProperties = {fontFamily: SANS, fontWeight: 900, fontSize: 142, letterSpacing: -5, lineHeight: 1, textTransform: 'uppercase', whiteSpace: 'nowrap', color: C.ink};
  const echo = (k: number) => {
    const lag = spring({frame: f - s - k * 3, fps, config: {damping: 15, stiffness: 150}});
    const o = (1 - lag) * 0.55;
    return <div key={k} style={{...big, position: 'absolute', left: '50%', top: 0, transform: `translate(-50%, ${(1 - lag) * 150}px)`, color: 'transparent', WebkitTextStroke: `2px rgba(242,245,250,${o})`}}>{it.es}</div>;
  };
  return (
    <div style={{position: 'absolute', left: HERO.x - 500, top: HERO.y - 71, width: 1000, height: 142, opacity: 1 - out, transform: `scale(${1 + 0.05 * out})`}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: -160, textAlign: 'center', fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: C.soft, opacity: ease(f, s + 8, s + 20) * (1 - roll)}}>LOOKS LIKE “{it.looks.toUpperCase()}”</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: -160, textAlign: 'center', fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: C.mint, opacity: roll}}>MEANS</div>
      <div style={{position: 'absolute', inset: '-10px 0', overflow: 'hidden'}}>
        {[3, 2, 1].map(echo)}
        <div style={{...big, position: 'absolute', left: '50%', top: 10, transform: `translate(-50%, ${(1 - inn) * 150 - roll * 170}px)`, opacity: Math.min(1, inn * 2)}}>
          {it.es}
          <div style={{position: 'absolute', left: '-2%', top: '47%', height: 9, borderRadius: 5, width: `${104 * strike}%`, background: C.red}} />
        </div>
        <div style={{...big, position: 'absolute', left: '50%', top: 10, transform: `translate(-50%, ${(1 - roll) * 170}px)`}}>{it.means}.</div>
      </div>
    </div>
  );
};

// After the glass arrives the big word is in the picture itself, bending
// through the glass, so only its meaning is written here, under it.
const Caption: React.FC<{i: number; f: number}> = ({i, f}) => {
  const {fps} = useVideoConfig();
  const it = ITEMS[i], s = T.item[i];
  if (f < s + 40 || f > s + 100) return null;
  const inn = spring({frame: f - s - 44, fps, config: {damping: 15, stiffness: 150}});
  const out = ease(f, s + 88, s + 100);
  return (
    <div style={{position: 'absolute', left: HERO.x - 500, width: 1000, top: HERO.y + 250, textAlign: 'center', opacity: Math.min(1, inn * 1.5) * (1 - out), transform: `translateY(${(1 - inn) * 30}px)`}}>
      <div style={{fontFamily: MONO, fontSize: 21, letterSpacing: 4, color: 'rgba(242,245,250,.8)'}}>NOT “{it.looks.toUpperCase()}”</div>
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 96, letterSpacing: -3.5, lineHeight: 1.05, textTransform: 'uppercase', color: C.ink, textShadow: '0 6px 40px rgba(10,12,60,.45)'}}>{it.means}.</div>
    </div>
  );
};

export const BETWEEN_FRAMES = T.end;

export const BetweenAssignments: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const state = stageAt(f, fps);
  const cam = camera(f);
  const lit = state.flood;                                       // the room has turned to colour
  const termOut = ease(f, T.zoom + 6, T.zoom + 34);
  const listIn = ease(f, T.list, T.list + 16);
  const talk = f >= T.met - 6;

  return (
    <AbsoluteFill style={{background: '#05070C', overflow: 'hidden'}}>
      <Picture state={state} />

      {/* The terminal. The camera dives into its spinner. */}
      {f < T.zoom + 36 ? (
        <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${cam.x - SPIN.x * cam.s}px, ${cam.y - SPIN.y * cam.s}px) scale(${cam.s})`, opacity: (1 - termOut) * ease(f, 0, 12)}}>
          <div style={{position: 'absolute', left: TERM.x, top: TERM.y, width: TERM.w, height: TERM.h, boxSizing: 'border-box', borderRadius: 18, border: `1.5px solid ${C.hair}`, background: 'rgba(10,14,24,.5)'}}>
            <div style={{position: 'absolute', left: 26, top: 24, display: 'flex', gap: 10}}>
              {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <span key={c} style={{width: 13, height: 13, borderRadius: 7, background: c, opacity: 0.85}} />)}
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: 18, textAlign: 'center', fontFamily: MONO, fontSize: 19, color: C.faint}}>interpreter hub · between assignments</div>
            <div style={{position: 'absolute', left: TERM.pad, top: TERM.first, display: 'flex', flexDirection: 'column'}}>
              {[
                <Line key="q" who="you" text="intoxicado = intoxicated?" start={T.ask} f={f} typed hold={T.answer - 6} />,
                <Line key="a" who="hub" text="Poisoned. Not drunk." start={T.answer} f={f} />,
                <Line key="t" who="you" text="perfect, thanks" start={T.thanks} f={f} typed hold={T.here - 6} />,
                <Line key="h" who="hub" text={HERE} start={T.here} f={f} />,
              ].map((l, i) => <div key={i} style={{height: TERM.line}}>{l}</div>)}
            </div>
          </div>
        </div>
      ) : null}

      <Clock f={f} lit={lit} />

      {/* The list. It becomes a pane of frosted glass when the colour arrives. */}
      {f >= T.list ? (
        <div style={{position: 'absolute', left: 84, top: 236, width: 700, padding: '40px 44px 34px', boxSizing: 'border-box', borderRadius: 26, border: `1.5px solid rgba(255,255,255,${0.28 * lit})`, background: `rgba(14,18,52,${0.3 * lit})`, backdropFilter: lit > 0.01 ? `blur(${34 * lit}px) saturate(1.2)` : undefined, boxShadow: `0 30px 80px rgba(10,10,50,${0.25 * lit})`}}>
          <div style={{opacity: listIn, transform: `translateY(${(1 - listIn) * 14}px)`}}>
            <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 19, letterSpacing: 6, color: lit > 0.5 ? 'rgba(242,245,250,.8)' : C.cyan}}>WHILE YOU’RE HERE</div>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 60, lineHeight: 1.08, letterSpacing: -0.4, whiteSpace: 'nowrap', color: C.ink, marginTop: 14}}>Four more that don’t mean<br />what they look like:</div>
          </div>
          <div style={{marginTop: 30}}>{ITEMS.map((_, i) => <Row key={i} i={i} f={f} lit={lit} />)}</div>
        </div>
      ) : null}

      <Kinetic i={0} f={f} />
      <Kinetic i={1} f={f} />
      <Caption i={2} f={f} />
      <Caption i={3} f={f} />

      {/* Back to the conversation: he is done, and then he isn't. */}
      {talk ? (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 74, display: 'flex', justifyContent: 'center'}}>
          <div style={{padding: '16px 30px', borderRadius: 16, background: 'rgba(6,9,22,.72)', border: '1.5px solid rgba(255,255,255,.22)', backdropFilter: 'blur(20px)', opacity: ease(f, T.met - 6, T.met + 6), transform: `translateY(${(1 - ease(f, T.met - 6, T.met + 8)) * 16}px)`}}>
            {f < T.thanks2 - 10 ? <Line who="hub" text="That’s the list." start={T.met} f={f} size={32} />
              : f < T.no ? <Line who="you" text="perfect, thanks" start={T.thanks2} f={f} typed size={32} />
              : <Line who="hub" text="No." start={T.no} f={f} size={32} />}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
