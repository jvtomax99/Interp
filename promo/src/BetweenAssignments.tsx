import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {HEART, place} from './between/anatomy';
import {bodyJson, campusTrack} from './between/data';
import type {BodyJson} from './between/data';
import {dice} from './between/shapes';
import {AREAS, H, Stage, W} from './between/stage';
import {CAMPUS, CHART, CLOCK, FIGURES, FLIP, FPS, GROWS, HERE, HERO, ITEMS, LAST, LONG, PACE, PARTS, SHORT, SPIN, T, TERM, TERMINAL, TICK, TYPING, apartAt, bodyCam, camera, campusAt, ease, eio, lerp, namedAt, ramp, roomAt, shotAt, sp, wordAt} from './between/timeline';
import type {Cut} from './between/timeline';

// "Between assignments": between-assignments/SCRIPT.md, start to finish.
// Wide, 1920 x 1080, 30 fps. An interpreter asks the Hub one word; the Hub
// answers, then keeps going until the pager goes off. Every Spanish word
// and its meaning is falsefriends/list.js's.
//
// The picture is drawn by between/stage.ts on one WebGL canvas, from the
// numbers in between/timeline.ts. The words sit over it as ordinary page
// elements, so they stay sharp.
//
// It comes in two lengths (the timeline's "cuts"). Below, `f` is always a
// moment of the long cut, which is what the picture is drawn from, and `g` is
// the frame of the cut being shown, which is what the lines and the clock keep
// time by. In the long cut the two are the same number.

const C = {cyan: '#01B8E6', sky: '#6FE0F9', ink: '#F4F6FA', soft: '#A6AEBD', faint: '#6B7385', amber: '#FFB547', mint: '#5EEAD4', red: '#FF5A5F', rose: '#FF8FC0', lilac: '#B79CFF', night: '#090A1C', hair: 'rgba(170,180,210,.16)'};
const SANS = 'InterTight, system-ui, sans-serif';
const MONO = 'JetBrainsMono, ui-monospace, monospace';
const SERIF = 'InstrumentSerif, Georgia, serif';

const fonts: [string, string, string, string][] = [
  ['InterTight', '500', 'normal', 'inter-tight-latin-500-normal'],
  ['InterTight', '800', 'normal', 'inter-tight-latin-800-normal'],
  ['InterTight', '900', 'normal', 'inter-tight-latin-900-normal'],
  ['JetBrainsMono', '400', 'normal', 'jetbrains-mono-latin-400-normal'],
  ['JetBrainsMono', '500', 'normal', 'jetbrains-mono-latin-500-normal'],
  ['InstrumentSerif', '400', 'normal', 'instrument-serif-latin-400-normal'],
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

// The canvas. It waits for the fonts, then draws each frame before the frame
// is photographed.
const Picture: React.FC<{g: number; cut: Cut}> = ({g, cut}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const held = useRef(true);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('the stage'));
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  useEffect(() => {
    let gone = false;
    fontsReady.then(() => {
      if (gone || !canvas.current) return;
      stage.current = new Stage(canvas.current, {sans: 'InterTight', serif: 'InstrumentSerif'}, dpr >= 1 ? 8 : 4);
      setReady(true);
    });
    return () => { gone = true; };
  }, [dpr]);
  useLayoutEffect(() => {
    if (!ready || !stage.current) return;
    const st = stage.current, release = () => { if (held.current) { held.current = false; continueRender(handle); } };
    // the stage asks for moments between frames as well (the motion blur): each is the long cut's moment that this cut shows then
    const at = cut.id === 'long' ? shotAt : (x: number) => shotAt(cut.long(x));
    // a shot of the 3D Body or of the campus film waits for its file the first time
    const wait = st.needs(at(g));
    if (!wait) { st.draw(at, g); release(); return; }
    const hold = delayRender('the 3D Body or a frame of the campus film');
    let stale = false;
    wait.then(() => { if (!stale) st.draw(at, g); release(); continueRender(hold); }, (e) => cancelRender(e));
    return () => { stale = true; };
  }, [ready, g, cut, handle]);
  return <canvas ref={canvas} width={Math.round(W * dpr)} height={Math.round(H * dpr)} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />;
};

// A line of the conversation. `who` is the interpreter typing (›) or the Hub (•).
const Line: React.FC<{who: 'you' | 'hub'; text: string; start: number; f: number; typed?: boolean; size?: number; hold?: number; dim?: boolean; pop?: boolean; rate?: number}> = ({who, text, start, f, typed, size = TERM.size, hold, dim, pop, rate = TYPING}) => {
  if (f < start - (typed ? 8 : 0)) return null;
  const n = typed ? Math.max(0, Math.min(text.length, Math.floor((f - start) * rate))) : text.length;
  const done = n >= text.length;
  const cursor = typed && (hold === undefined || f < hold) && (!done || Math.floor((f - start) / 14) % 2 === 0);
  const inn = typed || pop ? 1 : ease(f, start, start + 9);
  return (
    <div style={{fontFamily: MONO, fontSize: size, lineHeight: 1.3, whiteSpace: 'pre', color: dim ? C.soft : C.ink, opacity: inn, transform: `translateY(${(1 - inn) * 10}px)`}}>
      <span style={{color: who === 'hub' ? C.cyan : C.amber}}>{who === 'hub' ? '•' : '›'} </span>
      {text.slice(0, n)}
      <span style={{display: 'inline-block', width: '0.56em', height: '1.08em', marginLeft: 3, verticalAlign: '-0.18em', background: C.amber, opacity: cursor ? 1 : 0}} />
    </div>
  );
};

// The terminal. The camera leans in while he types, then goes into the spinner.
const Terminal: React.FC<{f: number}> = ({f}) => {
  if (f >= T.zoom + 50) return null;
  const cam = camera(f);
  const out = ease(f, T.zoom + 24, T.zoom + 48);
  const rows = TERMINAL.map((l, i) => <Line key={i} who={l.who} text={l.text} start={l.at} f={f} typed={l.typed} hold={l.typed ? l.until : undefined} dim={i === 3} />);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${cam.x - SPIN.x * cam.s}px, ${cam.y - SPIN.y * cam.s}px) scale(${cam.s})`, opacity: (1 - out) * ease(f, 0, 14)}}>
      <div style={{position: 'absolute', left: TERM.x, top: TERM.y, width: TERM.w, height: TERM.h, boxSizing: 'border-box', borderRadius: 20, border: `1.5px solid ${C.hair}`, background: 'rgba(255,255,255,.016)'}}>
        <div style={{position: 'absolute', left: 30, top: 28, display: 'flex', gap: 11}}>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <span key={c} style={{width: 14, height: 14, borderRadius: 7, background: c, opacity: 0.9}} />)}
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontFamily: MONO, fontSize: 20, color: C.faint}}>interpreter hub · between assignments</div>
        {rows.map((l, i) => <div key={i} style={{position: 'absolute', left: TERM.pad, top: TERM.first + i * TERM.line}}>{l}</div>)}
      </div>
    </div>
  );
};

// The clock in the corner: time left to the next assignment. The meter of
// the video. When the pager has gone off it hangs by one corner.
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const Clock: React.FC<{f: number; g: number; cut: Cut; lit: number; busy: number}> = ({f, g, cut, lit, busy}) => {
  if (f < T.list || f >= T.anyway - 4) return null;
  const inn = sp(f, T.list + 6, 16, 140);
  const left = cut.left(g);
  const tone = left < 20 ? C.red : left < 60 ? C.amber : C.ink;
  const cost = [...cut.costs].reverse().find((c) => g >= c.at && g < c.at + 80);
  const costIn = cost ? ease(g, cost.at, cost.at + 8) * (1 - ramp(g, cost.at + 70, cost.at + 80)) : 0;
  const hung = f - T.black - 8;
  const angle = hung < 0 ? 0 : 27 * (1 - Math.exp(-hung / 16) * Math.cos(hung / 4.4));
  const out = ease(f, T.anyway - 18, T.anyway - 6);
  return (
    <div style={{position: 'absolute', right: 64, top: 56, width: 440, opacity: Math.min(1, inn * 1.4) * (1 - out), transform: `translateY(${(1 - inn) * -24 + out * 60}px) rotate(${angle}deg)`, transformOrigin: '12px 12px'}}>
      <div style={{padding: '16px 20px 13px', borderRadius: 14, border: `1.5px solid ${left < 20 ? 'rgba(255,90,95,.55)' : `rgba(190,200,230,${0.2 + 0.16 * lit})`}`, background: `rgba(10,10,28,${Math.max(0.5 + 0.12 * lit, 0.86 * busy)})`, backdropFilter: lit > 0.01 || busy > 0.01 ? `blur(${22 * Math.max(lit, busy)}px)` : undefined}}>
        <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
          <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 16, letterSpacing: 3.6, color: lit > 0.5 ? 'rgba(244,246,250,.74)' : C.faint}}>NEXT ASSIGNMENT</span>
          <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 29, color: tone}}>{mmss(left)}</span>
        </div>
        <div style={{height: 4, borderRadius: 2, background: 'rgba(190,200,230,.2)', marginTop: 11}}>
          <div style={{height: 4, borderRadius: 2, width: `${(left / CLOCK) * 100}%`, background: tone}} />
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 10, height: 20, fontFamily: MONO, fontSize: 15, whiteSpace: 'pre'}}>
          <span style={{opacity: costIn, transform: `translateX(${(1 - costIn) * -8}px)`, color: lit > 0.5 ? 'rgba(244,246,250,.9)' : C.soft}}>
            {cost ? <><span style={{color: C.amber}}>−0:{String(cost.s).padStart(2, '0')}</span>  {cost.tag}</> : null}
          </span>
          <span style={{color: lit > 0.5 ? 'rgba(244,246,250,.55)' : C.faint, letterSpacing: 2, fontSize: 13}}>PAGER ON</span>
        </div>
      </div>
    </div>
  );
};

// The list on the left: one row per word, ticked as he gets through it. It
// turns to frosted glass when the colour arrives, and leaves when he is done.
const Row: React.FC<{i: number; f: number; lit: number}> = ({i, f, lit}) => {
  const it = ITEMS[i];
  const box = ease(f, T.list + 22 + i * 5, T.list + 36 + i * 5);
  const at = wordAt(i, TICK);
  const tick = sp(f, at, 11, 220, 0.6);
  const on = f >= at;
  const text = ease(f, at + 2, at + 14);
  return (
    <div style={{display: 'flex', alignItems: 'center', height: 60, opacity: box}}>
      <div style={{width: 30, height: 30, borderRadius: 8, boxSizing: 'border-box', border: `2px solid ${on ? C.mint : `rgba(190,198,220,${0.4 + 0.35 * lit})`}`, background: on ? 'rgba(94,234,212,.14)' : 'transparent', transform: `scale(${on ? 0.8 + 0.2 * tick : 1})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg width="19" height="19" viewBox="0 0 20 20"><path d="M4 10.5 L8.4 14.6 L16 5.8" fill="none" stroke={C.mint} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.min(1, tick))} /></svg>
      </div>
      <div style={{marginLeft: 20, opacity: text, transform: `translateX(${(1 - text) * -12}px)`, fontFamily: SANS, fontWeight: 500, fontSize: 33, letterSpacing: -0.4, color: C.ink, whiteSpace: 'pre'}}>
        {it.es}<span style={{color: lit > 0.5 ? 'rgba(244,246,250,.72)' : C.faint}}>  is {it.means}</span>
      </div>
      <div style={{marginLeft: 'auto', opacity: text, fontFamily: MONO, fontSize: 16, color: C.mint}}>not {it.looks}</div>
    </div>
  );
};
const List: React.FC<{f: number; lit: number}> = ({f, lit}) => {
  if (f < T.list || f > T.met + 40) return null;
  const inn = ease(f, T.list, T.list + 16);
  const away = eio(f, T.met + 2, T.met + 36);
  return (
    <div style={{position: 'absolute', left: 70, top: 190, width: 690, padding: '38px 40px 30px', boxSizing: 'border-box', borderRadius: 26, transform: `translateY(${-away * 940}px) rotate(${-away * 5}deg)`, border: `1.5px solid rgba(255,255,255,${0.26 * lit})`, background: `rgba(52,34,128,${0.27 * lit})`, backdropFilter: lit > 0.01 ? `blur(${32 * lit}px) saturate(1.15)` : undefined, boxShadow: `0 30px 80px rgba(40,20,90,${0.22 * lit})`}}>
      <div style={{opacity: inn, transform: `translateY(${(1 - inn) * 14}px)`}}>
        <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 17, letterSpacing: 6, color: lit > 0.5 ? 'rgba(244,246,250,.82)' : C.cyan}}>WHILE YOU’RE HERE</div>
        <div style={{fontFamily: SERIF, fontSize: 60, lineHeight: 1.06, letterSpacing: -0.6, whiteSpace: 'nowrap', color: C.ink, marginTop: 14}}>Four more that don’t mean<br /><span style={{fontStyle: 'italic'}}>what they look like:</span></div>
      </div>
      <div style={{marginTop: 28}}>{ITEMS.map((_, i) => <Row key={i} i={i} f={f} lit={lit} />)}</div>
    </div>
  );
};

// The big type over the ring, in the dark room: the Spanish word and what it
// looks like, then what it means. White on the dark, dark where it crosses
// the ring, and the same colours as the gradient once the disc has them.
const BIG: React.CSSProperties = {fontFamily: SANS, fontWeight: 900, fontSize: 100, lineHeight: '96px', letterSpacing: -3.2, textTransform: 'uppercase', whiteSpace: 'pre'};
const GRADIENT = 'linear-gradient(96deg, #7E8CFF 0%, #63C8FF 26%, #C09BFF 52%, #FF98D2 76%, #FFC998 100%)';
const Letters: React.FC<{text: string; f: number; at: number; step?: number}> = ({text, f, at, step = 1.5}) => (
  <>{text.split('').map((ch, k) => {
    const up = sp(f, at + k * step, 15, 170, 0.8);
    return <span key={k} style={{display: 'inline-block', transform: `translateY(${(1 - up) * 104}px)`}}>{ch}</span>;
  })}</>
);
type Tone = 'light' | 'ink' | 'colour';
const LockupBody: React.FC<{i: number; f: number; tone: Tone}> = ({i, f, tone}) => {
  const it = ITEMS[i], s = T.item[i];
  const paint: React.CSSProperties = tone === 'colour' ? {background: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'} : {color: tone === 'ink' ? '#05101C' : C.ink};
  const line = tone === 'ink' ? 'rgba(5,16,28,.8)' : tone === 'colour' ? 'rgba(190,160,255,.6)' : 'rgba(244,246,250,.5)';
  const p = PACE[i], flip = wordAt(i, FLIP);
  const roll = sp(f, flip, 16, 150);
  const out = ease(f, wordAt(i, 78), wordAt(i, 88));
  const row: React.CSSProperties = {...BIG, ...paint, position: 'absolute', left: 0, right: 0, height: 96, textAlign: 'center', overflow: 'hidden'};
  const tower = i === 1 ? [-2, -1, 1, 2] : [];
  return (
    <div style={{position: 'absolute', left: HERO.x - 640, top: HERO.y - 100, width: 1280, height: 200, opacity: 1 - out, transform: `scale(${1 + 0.06 * out})`}}>
      {tower.map((k) => {
        const on = sp(f, s + (10 + Math.abs(k) * 4) * p, 16, 160) * (1 - ease(f, flip - (12 - (2 - Math.abs(k)) * 3) * p, flip - (2 - (2 - Math.abs(k)) * 3) * p));
        return (
          <div key={k} style={{...BIG, position: 'absolute', left: 0, right: 0, top: 4 + k * 192 * (0.72 + 0.28 * Math.min(1, on)), textAlign: 'center', color: 'transparent', WebkitTextStroke: `1.6px ${line}`, opacity: Math.min(1, on), transform: `translateX(${k * 9}px)`}}>
            {it.es}<br />isn’t {it.looks}
          </div>
        );
      })}
      <div style={{...row, top: 4}}>{tone === 'colour' ? it.es : <Letters text={it.es} f={f} at={s} step={1.5 * p} />}</div>
      {tone === 'colour' ? <div style={{...row, top: 100 + (1 - roll) * 100, height: 96 - Math.max(0, (1 - roll) * 100)}}>means {it.means}</div> : (
        <div style={{...row, top: 100}}>
          <div style={{transform: `translateY(${-roll * 100}px)`}}>
            <Letters text={`isn’t ${it.looks}`} f={f} at={s + 5 * p} step={0.8 * p} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${(1 - roll) * 100}px)`}}>means {it.means}</div>
        </div>
      )}
    </div>
  );
};
const Lockup: React.FC<{i: number; f: number}> = ({i, f}) => {
  const s = T.item[i];
  if (f < s || f > wordAt(i, 88)) return null;
  const room = roomAt(f), [x, y, R] = room.ring, hole = room.inner * R, fill = room.fill;
  const band = hole > 2 ? `transparent ${hole - 0.7}px, #000 ${hole + 0.7}px, ` : '';
  const inside = `radial-gradient(circle at ${x}px ${y}px, ${band}#000 ${R - 0.7}px, transparent ${R + 0.7}px)`;
  const gap = hole > 2 ? `#000 ${hole - 0.7}px, transparent ${hole + 0.7}px, ` : '';
  const outside = `radial-gradient(circle at ${x}px ${y}px, ${gap}transparent ${R - 0.7}px, #000 ${R + 0.7}px)`;
  const layer = (mask: string, opacity = 1): React.CSSProperties => ({position: 'absolute', left: 0, top: 0, width: W, height: H, WebkitMaskImage: mask, maskImage: mask, opacity});
  return (
    <>
      <div style={layer(outside, 1 - fill)}><LockupBody i={i} f={f} tone="light" /></div>
      {fill > 0 ? <div style={layer(outside, fill)}><LockupBody i={i} f={f} tone="colour" /></div> : null}
      <div style={layer(inside)}><LockupBody i={i} f={f} tone="ink" /></div>
    </>
  );
};

// In the lit room the big word is in the picture itself, bending through the
// glass, so only what it means is written here, in ink on the colour.
const INK = '#0B0A26';
const GlassWords: React.FC<{f: number}> = ({f}) => {
  const w = (k: number) => wordAt(2, k);
  if (f < w(10) || f > T.item[3] + 14) return null;
  const looks = ease(f, w(16), w(28)) * (1 - ramp(f, w(46), w(54)));
  const means = sp(f, w(54), 15, 160);
  const out = ramp(f, T.item[3] + 2, T.item[3] + 12);
  return (
    <div style={{position: 'absolute', left: HERO.x - 500, width: 1000, top: 0, height: H, opacity: 1 - out, color: INK, textAlign: 'center'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y - 338, fontFamily: MONO, fontWeight: 500, fontSize: 23, letterSpacing: 5, opacity: looks * 0.85}}>LOOKS LIKE “ONCE”</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y - 362, fontFamily: SANS, fontWeight: 900, fontSize: 66, letterSpacing: -2, opacity: Math.min(1, means * 1.5), transform: `translateY(${(1 - means) * 26}px)`}}>ONCE MEANS ELEVEN</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y + 262, fontFamily: MONO, fontWeight: 500, fontSize: 25, opacity: ease(f, w(60), w(70)) * 0.85}}>not “once”. the number.</div>
    </div>
  );
};

// Round the glass ring: the last word, written letter by letter on a circle.
const RingWords: React.FC<{f: number}> = ({f}) => {
  const s = T.item[3], p = PACE[3];
  if (f < wordAt(3, 12) || f > T.met + 26) return null;
  const text = 'SANO · ISN’T SANE · MEANS HEALTHY ·';
  const [x, y, R] = roomAt(f).ring, r = R * 1.3;
  const out = ramp(f, T.met + 10, T.met + 24);                    // it is the quickest of the four: it stays to be read while the list leaves
  const turn = -16 + (f - s) * 0.3;
  return (
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: 1 - out}}>
      <defs><path id="round" d={`M ${x - r} ${y} a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0`} /></defs>
      <g transform={`rotate(${turn} ${x} ${y})`}>
        <text style={{fontFamily: SANS, fontWeight: 900, fontSize: 42, letterSpacing: 5}}>
          <textPath href="#round" startOffset="0">
            {text.split('').map((ch, k) => {
              const a = s + (14 + k * 1.1) * p, on = ramp(f, a, a + 5), fresh = 1 - ramp(f, a + 5, a + 16);
              return <tspan key={k} fill={fresh > 0.01 ? `rgba(${Math.round(lerp(11, 235, fresh))},${Math.round(lerp(10, 40, fresh))},${Math.round(lerp(38, 130, fresh))},${on})` : INK} fillOpacity={fresh > 0.01 ? 1 : on}>{ch}</tspan>;
            })}
          </textPath>
        </text>
      </g>
    </svg>
  );
};

// What is said after the terminal has gone (the cut's own lines, in the timeline): one line at a time, low in the
// picture. A line that pops ("No.") is not eased in: it lands on its frame, a size too big, and settles.
const Caption: React.FC<{g: number; cut: Cut; lit: number; busy: number}> = ({g: f, cut, lit, busy}) => {
  const s = cut.say.find((x) => f >= x.at - (x.pop ? 0 : 6) && f < x.until);
  if (!s) return null;
  const inn = (s.pop ? 1 : ease(f, s.at - 6, s.at + 4)) * (1 - ramp(f, s.until - 7, s.until));
  const big = s.pop ? 1 + 0.7 * (1 - sp(f, s.at, 13, 230, 0.7)) : 1;
  const plate = busy > 0 ? `rgba(6,6,16,${0.82 * busy})` : `rgba(44,28,112,${0.36 * lit})`;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 76, display: 'flex', justifyContent: 'center'}}>
      <div style={{padding: '13px 28px 14px', borderRadius: 14, background: plate, border: `1.5px solid rgba(255,255,255,${0.2 * Math.max(lit, busy * 0.8)})`, backdropFilter: lit > 0.01 || busy > 0.01 ? 'blur(20px)' : undefined, opacity: inn, transform: `translateY(${(1 - Math.min(1, inn)) * 12}px) scale(${big})`, transformOrigin: '50% 100%'}}>
        <Line who={s.who} text={s.text} start={s.at} f={f} typed={s.typed} size={33} pop={s.pop} rate={s.rate} />
      </div>
    </div>
  );
};

// ------------------------------------------------------------ the 3D Body
// The words over the app's 3D Body. Every name of a part is read from the
// app's own catalogue (through body.json): none is typed here.
function useFile<X>(load: () => Promise<X>, what: string){
  const [got, setGot] = useState<X | null>(null);
  const [handle] = useState(() => delayRender(what));
  useEffect(() => { load().then((x) => { setGot(x); continueRender(handle); }, (e) => cancelRender(e)); }, [handle, load]);
  return got;
}
const anchors = new WeakMap<BodyJson, {es: string; en: string; at: number[]}[]>();
function chartOf(json: BodyJson){
  if (!anchors.has(json)) anchors.set(json, CHART.map((c) => {
    const st = json.structures.find((x) => x.id === c.id);
    if (!st) throw new Error(`The catalogue has no structure ${c.id}: the chart names only what it holds.`);
    const [kind, what] = (c.at ?? '').split(':');
    const piece = kind === 'piece' || kind === 'tip' ? json.pieces[json.names.indexOf(what)] : null;
    const side = kind === 'side' ? st.sides.find((x) => x.side === what) : null;
    if ((kind === 'piece' || kind === 'tip') && !piece) throw new Error(`The body has no piece called ${what}.`);
    if (kind === 'side' && !side) throw new Error(`${st.en} has no ${what} side in the catalogue.`);
    return {es: st.es, en: st.en, at: piece ? (kind === 'tip' ? piece.slice(8, 11) : piece.slice(3, 6)) : side ? side.at : st.at};
  }));
  return anchors.get(json)!;
}
const ROWS = {top: 204, pitch: 46, left: 596, right: 1324};
const BodyWords: React.FC<{f: number; cut: Cut}> = ({f, cut}) => {
  const json = useFile(bodyJson, 'the names of the 3D Body');
  if (!json) return null;
  const {mvp, sideways} = bodyCam(f);
  const heart = json.structures.find((x) => x.id === 'FMA7088')!;
  const rows = {L: 0, R: 0};
  const chart = chartOf(json).map((c, i) => ({...c, i, side: CHART[i].side, row: rows[CHART[i].side]++}));
  const leave = ramp(f, T.explode - 8, T.explode + 3);

  // the heart alone: its name, and what it is made of (not in a cut that leaves the heart's own bar out: only the tag's last frames would show)
  const tagIn = cut.shows(T.real + 8) ? ease(f, T.real + 8, T.real + 20) * (1 - ramp(f, T.build + 2, T.build + 12)) : 0;
  const hp = place(mvp, [HEART[0] + 0.052, HEART[1] + 0.012, HEART[2] + 0.03]);
  // the body growing: the count of its parts, and its systems ticked off
  const hudIn = ease(f, T.build + 4, T.build + 18) * (1 - ease(f, T.chart, T.chart + 14));
  const k = f - T.build;
  // the count follows the picture: each system's pieces, by how far that system has spread from the heart
  const grown = (at: number) => { const g = shotAt(at).body?.grow; return g ? json.heart.pieces + json.systems.reduce((n, x, i) => n + x.pieces * (g[i] ?? 0), 0) : 0; };
  const parts = Math.round(PARTS * Math.min(1, grown(f) / grown(T.chart + 8)));
  // taken apart: what each figure is
  const apart = Math.min(1, Math.max(0, apartAt(f)));
  const feet = place(mvp, [0, 0, 0]);
  const metre = (sideways[0] / mvp[15]) * 960;                       // a metre to the side, in the picture's pixels, where the feet are

  return (
    <>
      {tagIn > 0.001 ? (
        <>
          <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: tagIn}}>
            <path d={`M ${hp[0]} ${hp[1]} L 1250 388 L 1296 388`} fill="none" stroke="rgba(244,246,250,.6)" strokeWidth={1.6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(f, T.real + 8, T.real + 22)} />
            <circle cx={hp[0]} cy={hp[1]} r={5} fill="#fff" />
          </svg>
          <div style={{position: 'absolute', left: 1310, top: 338, opacity: tagIn, transform: `translateX(${(1 - tagIn) * 16}px)`}}>
            <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 86, lineHeight: 1, letterSpacing: -2.6, textTransform: 'uppercase', color: C.ink}}>{heart.es}</div>
            <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 21, letterSpacing: 2, color: C.soft, marginTop: 12, whiteSpace: 'pre'}}>{heart.en.toLowerCase()} · {json.heart.pieces} pieces · {(json.heart.count / 3).toLocaleString('en-US')} triangles</div>
          </div>
        </>
      ) : null}

      {hudIn > 0.001 ? (
        <div style={{position: 'absolute', left: 104, top: 262, opacity: hudIn, transform: `translateX(${(1 - hudIn) * -30}px)`}}>
          <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 18, letterSpacing: 7, color: C.cyan}}>THE 3D BODY</div>
          <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 176, lineHeight: 1, letterSpacing: -7, color: C.ink, fontVariantNumeric: 'tabular-nums', marginTop: 4}}>{parts.toLocaleString('en-US')}</div>
          <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 20, letterSpacing: 7, color: C.soft, marginTop: 2}}>PARTS</div>
          <div style={{marginTop: 26}}>
            {GROWS.map((g, i) => {
              const on = ease(k, g.from, g.from + 8), done = k >= g.done, tick = sp(f, T.build + g.done, 11, 220, 0.6);
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', height: 44, opacity: on, transform: `translateX(${(1 - on) * -14}px)`}}>
                  <div style={{width: 24, height: 24, borderRadius: 7, boxSizing: 'border-box', border: `2px solid ${done ? C.mint : 'rgba(190,198,220,.5)'}`, background: done ? 'rgba(94,234,212,.14)' : 'transparent', transform: `scale(${done ? 0.8 + 0.2 * tick : 1})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <svg width="15" height="15" viewBox="0 0 20 20"><path d="M4 10.5 L8.4 14.6 L16 5.8" fill="none" stroke={C.mint} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.min(1, done ? tick : 0))} /></svg>
                  </div>
                  <div style={{marginLeft: 16, fontFamily: SANS, fontWeight: 500, fontSize: 29, letterSpacing: -0.3, color: done ? C.ink : C.soft}}>{g.name}</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {f >= namedAt(0) - 2 && leave < 1 ? (
        <>
          <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: 1 - leave}}>
            {chart.map((c) => {
              const at = namedAt(c.i); if (f < at) return null;
              const [x, y] = place(mvp, c.at), y0 = ROWS.top + c.row * ROWS.pitch, left = c.side === 'L';
              const x0 = left ? ROWS.left + 12 : ROWS.right - 12, x1 = left ? x0 + 44 : x0 - 44;
              const pop = sp(f, at, 12, 200, 0.6);
              return (
                <g key={c.i}>
                  <path d={`M ${x} ${y} L ${x1} ${y0} L ${x0} ${y0}`} fill="none" stroke="rgba(236,240,250,.5)" strokeWidth={1.4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(f, at, at + 7)} />
                  <circle cx={x} cy={y} r={3.4 + 9 * (1 - ramp(f, at, at + 10))} fill="none" stroke="rgba(120,220,255,.9)" strokeWidth={1.6} opacity={1 - ramp(f, at + 2, at + 12)} />
                  <circle cx={x} cy={y} r={3.6 * Math.min(1.3, pop)} fill="#fff" />
                </g>
              );
            })}
          </svg>
          {chart.map((c) => {
            const at = namedAt(c.i); if (f < at + 3) return null;
            const y0 = ROWS.top + c.row * ROWS.pitch, left = c.side === 'L';
            const inn = ease(f, at + 3, at + 10), pop = 1 + 0.3 * (1 - ease(f, at + 3, at + 13));
            const fresh = 1 - ramp(f, at + 8, at + 24);
            return (
              <div key={c.i} style={{position: 'absolute', top: y0 - 20, height: 40, ...(left ? {right: W - ROWS.left} : {left: ROWS.right}), display: 'flex', alignItems: 'baseline', gap: 14, flexDirection: left ? 'row-reverse' : 'row', whiteSpace: 'nowrap',
                opacity: inn * (1 - leave), transform: `translateX(${((1 - inn) * 22 + leave * 90) * (left ? -1 : 1)}px) scale(${pop})`, transformOrigin: left ? '100% 50%' : '0 50%'}}>
                <span style={{fontFamily: SANS, fontWeight: 800, fontSize: 31, letterSpacing: 0, color: fresh > 0.01 ? `rgb(${Math.round(lerp(244, 111, fresh))},${Math.round(lerp(246, 224, fresh))},${Math.round(lerp(250, 249, fresh))})` : C.ink}}>{c.es}</span>
                <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 15, letterSpacing: 0, color: C.soft}}>{c.en.toLowerCase()}</span>
              </div>
            );
          })}
        </>
      ) : null}

      {apart > 0.4 ? FIGURES.map((g, i) => {
        const on = ease(f, T.explode + 16 + i * 4, T.explode + 28 + i * 4) * (1 - ramp(f, T.back - 6, T.back + 2));
        return <div key={i} style={{position: 'absolute', left: feet[0] + g.x * metre * apart - 180, width: 360, top: feet[1] + 6, textAlign: 'center', fontFamily: MONO, fontWeight: 500, fontSize: 17, lineHeight: '22px', letterSpacing: 5, textIndent: 5, textTransform: 'uppercase', whiteSpace: 'nowrap', color: C.ink, opacity: on * 0.92, transform: `translateY(${(1 - on) * 10}px)`}}>{g.name}</div>;
      }) : null}

      <div style={{position: 'absolute', left: 64, bottom: 30, fontFamily: MONO, fontSize: 14, letterSpacing: 0.4, color: 'rgba(166,174,189,.62)', opacity: ease(f, T.real + 4, T.real + 16) * (1 - ramp(f, T.gather + 6, T.gather + 18))}}>3D Body data: BodyParts3D, © The Database Center for Life Science, CC BY 4.0</div>
    </>
  );
};

// ------------------------------------------------------------- the campus
// The words over the film of the app's campus: a badge over each of the five
// buildings, as the app hangs one there (its exam area's name and how far it
// is built; gold, with a star and a "Finished" ribbon, once it is), the hour
// of the day going by, and whose map it is. The areas' names are the campus
// page's own (track.json), their colours the practice bank's.
const GOLD = '#FFD27A', GOLD2 = '#F2A93B', NAVY = '#231A4A';
const Star: React.FC<{size: number; fill: string}> = ({size, fill}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block'}}><path d="M12 1.6l3.2 6.6 7.2 1-5.2 5 1.3 7.2-6.5-3.5-6.5 3.5 1.3-7.2-5.2-5 7.2-1z" fill={fill} /></svg>
);
const hourText = (h: number) => { const m = Math.round(h * 60) % 1440, hr = Math.floor(m / 60); return `${hr % 12 || 12}:${String(m % 60).padStart(2, '0')} ${hr < 12 ? 'am' : 'pm'}`; };
const CampusWords: React.FC<{f: number}> = ({f}) => {
  const track = useFile(campusTrack, 'where the roofs of the campus are');
  if (!track) return null;
  const n = Math.min(CAMPUS.frames - 1, Math.max(0, Math.round(f - T.campus)));
  const now = campusAt(n);
  const show = ease(f, T.campus + 8, T.campus + 20) * (1 - ramp(f, T.dive2 + 6, T.dive2 + 18));
  const card = ease(f, T.campus + 4, T.campus + 18) * (1 - ramp(f, T.fly - 16, T.fly - 6));
  const keys = Object.keys(track.names).filter((k) => track.roofs[k]?.[n]?.[2]).sort((a, b) => track.roofs[a][n][1] - track.roofs[b][n][1]);     // the far ones first: a near one lies over them
  const finished = Object.keys(CAMPUS.finish).filter((k) => n >= CAMPUS.finish[k]).length;
  const day = Math.min(1, Math.max(0, (now.hour - 5.2) / (21.3 - 5.2)));
  return (
    <>
      {show > 0.001 ? keys.map((k) => {
        const [x, y] = track.roofs[k][n], level = now.levels[k], done = level >= 1;
        const steps = Math.min(Math.round(0.8 / CAMPUS.rise), Math.floor((n - CAMPUS.begin[k]) / CAMPUS.step));      // the steps it has gone up since its first
        const last = done ? CAMPUS.finish[k] : n >= CAMPUS.begin[k] ? CAMPUS.begin[k] + CAMPUS.step * steps : -999;
        const since = f - T.campus - last;                                                       // frames since it last went up
        const pop = since >= 0 ? (done ? 0.55 : 0.22) * (1 - ease(since, 0, done ? 18 : 9)) : 0;
        const ring = since >= 0 && since < (done ? 20 : 12) ? since / (done ? 20 : 12) : -1;
        const ribbon = done ? sp(f, T.campus + CAMPUS.finish[k] + 22, 12, 180, 0.7) : 0;
        const wide = done ? 150 : 90;
        return (
          <React.Fragment key={k}>
            {ring >= 0 ? <div style={{position: 'absolute', left: x - 30 - wide * ring, top: y + 16 - 12 - wide * 0.38 * ring, width: 60 + 2 * wide * ring, height: 24 + 2 * wide * 0.38 * ring, boxSizing: 'border-box', borderRadius: '50%', border: `${done ? 5 : 3}px solid ${done ? GOLD : '#FFFFFF'}`, opacity: (1 - ring) * show}} /> : null}
            <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) translateY(-10px) scale(${1 + pop})`, transformOrigin: '50% 100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 18px 9px 14px', borderRadius: 99, whiteSpace: 'nowrap',
              fontFamily: SANS, fontWeight: 800, fontSize: 25, lineHeight: '30px', letterSpacing: 0, color: done ? NAVY : '#F4F1FA', background: done ? `linear-gradient(${GOLD}, ${GOLD2})` : 'rgba(24,18,52,.84)', border: `2px solid ${done ? '#FFEDC4' : 'rgba(255,255,255,.28)'}`,
              boxShadow: done ? `0 0 ${34 + 90 * pop}px rgba(255,196,84,${0.5 + 0.5 * pop})` : '0 6px 18px rgba(10,6,30,.4)', opacity: show}}>
              <span style={{width: 13, height: 13, borderRadius: 7, background: AREAS[k], boxShadow: `0 0 0 2px ${done ? 'rgba(35,26,74,.45)' : 'rgba(255,255,255,.55)'}`}} />
              <span>{track.names[k]}</span>
              {done ? <Star size={23} fill={NAVY} /> : <span style={{color: GOLD, fontVariantNumeric: 'tabular-nums'}}>{Math.round(level * 100)}%</span>}
            </div>
            {ribbon > 0.01 ? <div style={{position: 'absolute', left: x, top: y - 4, transform: `translate(-50%, 0) scale(${ribbon})`, transformOrigin: '50% 0', padding: '4px 22px 5px', background: `linear-gradient(${GOLD}, ${GOLD2})`, color: NAVY, fontFamily: SANS, fontWeight: 800, fontSize: 15, lineHeight: '18px', letterSpacing: 3, textIndent: 3, textTransform: 'uppercase', whiteSpace: 'nowrap',
              clipPath: 'polygon(0 0, 100% 0, calc(100% - 9px) 50%, 100% 100%, 0 100%, 9px 50%)', opacity: show}}>Finished</div> : null}
          </React.Fragment>
        );
      }) : null}

      <div style={{position: 'absolute', left: 64, top: 56, width: 440, opacity: card, transform: `translateY(${(1 - card) * -24}px)`}}>
        <div style={{padding: '16px 20px 13px', borderRadius: 14, border: '1.5px solid rgba(190,200,230,.2)', background: 'rgba(10,10,28,.86)', backdropFilter: 'blur(22px)'}}>
          <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
            <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 16, letterSpacing: 3.6, color: C.faint}}>YOUR CAMPUS</span>
            <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 29, color: C.ink}}>{hourText(now.hour)}</span>
          </div>
          <div style={{height: 4, borderRadius: 2, background: 'rgba(190,200,230,.2)', marginTop: 11}}>
            <div style={{height: 4, borderRadius: 2, width: `${day * 100}%`, background: day > 0.9 ? C.lilac : C.amber}} />
          </div>
          <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 10, height: 20, fontFamily: MONO, fontSize: 15, whiteSpace: 'pre', color: C.soft}}>
            <span>CoreCHI Practice</span>
            <span style={{color: finished ? GOLD : C.faint}}>{finished} of 5 finished</span>
          </div>
        </div>
      </div>

      <div style={{position: 'absolute', left: 56, bottom: 24, padding: '4px 10px 5px', borderRadius: 7, background: 'rgba(6,6,16,.62)', fontFamily: MONO, fontSize: 14, letterSpacing: 0.4, color: 'rgba(226,230,242,.82)', opacity: card}}>Map © OpenStreetMap contributors</div>
    </>
  );
};

// The pager. It says where, never who.
const Pager: React.FC<{f: number}> = ({f}) => {
  if (f < T.pager || f > T.anyway) return null;
  const k = f - T.pager;
  const drop = sp(f, T.pager, 10, 200, 0.8);
  const shake = Math.sin(k * 2.3) * 12 * Math.exp(-k / 5);
  const out = ease(f, T.anyway - 18, T.anyway - 6);
  const pulse = 0.75 + 0.25 * Math.sin(k / 3.4);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 404, display: 'flex', justifyContent: 'center', opacity: Math.min(1, drop * 2) * (1 - out), transform: `translate(${shake}px, ${(1 - drop) * -220 - out * 40}px) rotate(${-4.5 + (1 - drop) * 7}deg) scale(${0.92 + 0.08 * drop})`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 34, padding: '34px 46px 34px 38px', borderRadius: 26, background: 'linear-gradient(180deg, rgba(74,10,18,.96), rgba(44,6,12,.96))', border: '2px solid rgba(255,96,102,.85)', boxShadow: `0 0 ${70 * pulse}px rgba(255,60,70,.5), 0 0 ${240 * pulse}px rgba(255,50,60,.28), inset 0 0 50px rgba(255,90,95,.14)`}}>
        <div style={{width: 112, height: 78, borderRadius: 16, boxSizing: 'border-box', border: '2.5px solid rgba(255,150,150,.9)', padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
          <div style={{height: 30, borderRadius: 6, background: `rgba(255,120,120,${0.25 + 0.45 * pulse})`}} />
          <div style={{display: 'flex', gap: 7}}>{[0, 1, 2].map((d) => <span key={d} style={{width: 14, height: 9, borderRadius: 3, background: 'rgba(255,150,150,.75)'}} />)}</div>
        </div>
        <div>
          <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 19, letterSpacing: 6, color: 'rgba(255,170,170,.92)'}}>PAGER · INTERPRETER NEEDED</div>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 62, letterSpacing: -1.6, lineHeight: 1.12, color: '#FFF2F2', marginTop: 6, textShadow: '0 0 34px rgba(255,90,95,.55)'}}>Emergency Department. Now.</div>
        </div>
      </div>
    </div>
  );
};

// The end: the one word he asked for, ticked.
const PIECES = (() => {
  const r = dice(99), colours = [C.cyan, C.sky, C.mint, C.amber, C.rose, C.lilac, '#FFFFFF'];
  return Array.from({length: 90}, () => {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.5, v = 13 + r() * 27;
    return {vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v, w: 9 + r() * 11, h: 5 + r() * 7, c: colours[Math.floor(r() * colours.length)], spin: (r() - 0.5) * 26, turn: r() * 360, round: r() < 0.25};
  });
})();
const Confetti: React.FC<{f: number; x: number; y: number}> = ({f, x, y}) => {
  const k = f - T.tick - 2;
  if (k < 0 || k > 110) return null;
  const glide = (1 - Math.exp(-0.045 * k)) / 0.045;
  return (
    <>{PIECES.map((p, i) => (
      <div key={i} style={{position: 'absolute', left: x + p.vx * glide - p.w / 2, top: y + p.vy * glide + 0.3 * k * k - p.h / 2, width: p.w, height: p.round ? p.w : p.h, borderRadius: p.round ? p.w : 2, background: p.c, opacity: 1 - ramp(k, 60, 105), transform: `rotate(${p.turn + p.spin * k}deg) scaleY(${Math.cos(k * 0.21 + i)})`}} />
    ))}</>
  );
};
const EndCard: React.FC<{f: number}> = ({f}) => {
  if (f < T.anyway) return null;
  const any = ease(f, T.anyway, T.anyway + 9) * (1 - ease(f, T.card - 16, T.card - 5));
  const title = ease(f, T.card, T.card + 26);
  const sub = ease(f, T.card + 16, T.card + 34);
  const row = ease(f, T.card + 22, T.card + 38);
  const tick = sp(f, T.tick, 10, 230, 0.6), on = f >= T.tick;
  return (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top: 462, textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontSize: 124, letterSpacing: -1, color: C.ink, opacity: any, transform: `translateY(${(1 - Math.min(1, any)) * 10}px)`}}>Anyway.</div>
      {f >= T.card ? (
        <>
          <div style={{position: 'absolute', left: 0, right: 0, top: 214, textAlign: 'center', fontFamily: SERIF, fontSize: 230, letterSpacing: lerp(6, -4, title), lineHeight: 1.1, color: C.ink, opacity: title, filter: `blur(${(1 - title) * 16}px)`, textShadow: '0 0 80px rgba(120,200,255,.22)'}}>
            Interpreter <span style={{fontStyle: 'italic', color: C.cyan, textShadow: '0 0 70px rgba(1,184,230,.5)'}}>Hub</span>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 478, textAlign: 'center', fontFamily: MONO, fontWeight: 500, fontSize: 19, letterSpacing: 9, color: C.faint, opacity: sub}}>SPANISH · ENGLISH · MEDICAL INTERPRETING</div>
          <div style={{position: 'absolute', left: 960 - 440, width: 880, top: 572, display: 'flex', alignItems: 'center', gap: 26, opacity: row, transform: `translateY(${(1 - row) * 14}px)`}}>
            <div style={{flex: 'none', width: 54, height: 54, borderRadius: 13, boxSizing: 'border-box', border: `3px solid ${on ? C.mint : 'rgba(190,198,220,.5)'}`, background: on ? `rgba(94,234,212,${0.2 + 0.7 * Math.min(1, tick)})` : 'transparent', transform: `scale(${on ? 0.76 + 0.24 * tick : 1})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <svg width="36" height="36" viewBox="0 0 20 20"><path d="M4 10.5 L8.4 14.6 L16 5.8" fill="none" stroke="#06221E" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.min(1, tick))} /></svg>
            </div>
            <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 54, letterSpacing: -1, color: C.ink, whiteSpace: 'pre'}}>intoxicado<span style={{color: C.soft}}>  is poisoned, not drunk</span></div>
          </div>
          <Confetti f={f} x={960 - 440 + 27} y={599} />
          <div style={{position: 'absolute', left: 960 - 440, top: 742}}>
            {LAST.map((l, i) => <div key={i} style={{height: 62}}><Line who={l.who} text={l.text} start={l.at} f={f} typed={l.typed} size={40} hold={l.typed ? l.until : undefined} /></div>)}
          </div>
        </>
      ) : null}
    </>
  );
};

const Video: React.FC<{cut: Cut}> = ({cut}) => {
  const g = useCurrentFrame();
  const f = cut.long(g);
  const lit = f < T.through ? roomAt(f).flood * (1 - ramp(f, T.through - 6, T.through + 40)) : f < T.tunnel ? 1 - ramp(f, T.through - 6, T.through + 40) : 0;
  const busy = ramp(f, T.real - 6, T.real + 6) * (1 - ramp(f, T.black - 2, T.black));
  // a knock moves the picture (stage.ts samples it that far off), so the words that are part of the picture go with it
  const [kx, ky] = shotAt(f).post.shake;
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      {/* The sound is made by between/sound.ts from the same timeline: `npm run between:sound` writes this file (between:sound60 the short cut's). */}
      <Audio src={staticFile(cut.id === 'long' ? 'between/sound.wav' : 'between/sound60.wav')} />
      <Picture g={g} cut={cut} />
      <Terminal f={f} />
      <AbsoluteFill style={{transform: kx || ky ? `translate(${-kx}px, ${-ky}px)` : undefined}}>
        <List f={f} lit={lit} />
        <Lockup i={0} f={f} />
        <Lockup i={1} f={f} />
        <GlassWords f={f} />
        <RingWords f={f} />
        {f >= T.real - 10 && f < T.campus ? <BodyWords f={f} cut={cut} /> : null}
        {f >= T.campus && f < T.fly ? <CampusWords f={f} /> : null}
      </AbsoluteFill>
      <Clock f={f} g={g} cut={cut} lit={lit} busy={busy} />
      <Caption g={g} cut={cut} lit={lit} busy={busy} />
      <Pager f={f} />
      <EndCard f={f} />
    </AbsoluteFill>
  );
};
// The long cut, and the 60-second one.
export const BETWEEN_FRAMES = LONG.frames;
export const BETWEEN60_FRAMES = SHORT.frames;
export const BetweenAssignments: React.FC = () => <Video cut={LONG} />;
export const BetweenAssignments60: React.FC = () => <Video cut={SHORT} />;
export {FPS};
