import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {dice} from './between/shapes';
import {H, Stage, W} from './between/stage';
import {CLOCK, COSTS, FLIP, FPS, HERE, HERO, ITEMS, LAST, SAY, SPIN, T, TERM, TERMINAL, TICK, TYPING, camera, ease, eio, leftAt, lerp, ramp, roomAt, shotAt, sp} from './between/timeline';

// "Between assignments": between-assignments/SCRIPT.md, start to finish.
// Wide, 1920 x 1080, 30 fps. An interpreter asks the Hub one word; the Hub
// answers, then keeps going until the pager goes off. Every Spanish word
// and its meaning is falsefriends/list.js's.
//
// The picture is drawn by between/stage.ts on one WebGL canvas, from the
// numbers in between/timeline.ts. The words sit over it as ordinary page
// elements, so they stay sharp.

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
const Picture: React.FC<{f: number}> = ({f}) => {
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
    stage.current.draw(shotAt, f);
    if (held.current) { held.current = false; continueRender(handle); }
  }, [ready, f, handle]);
  return <canvas ref={canvas} width={Math.round(W * dpr)} height={Math.round(H * dpr)} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />;
};

// A line of the conversation. `who` is the interpreter typing (›) or the Hub (•).
const Line: React.FC<{who: 'you' | 'hub'; text: string; start: number; f: number; typed?: boolean; size?: number; hold?: number; dim?: boolean}> = ({who, text, start, f, typed, size = TERM.size, hold, dim}) => {
  if (f < start - (typed ? 8 : 0)) return null;
  const n = typed ? Math.max(0, Math.min(text.length, Math.floor((f - start) * TYPING))) : text.length;
  const done = n >= text.length;
  const cursor = typed && (hold === undefined || f < hold) && (!done || Math.floor((f - start) / 14) % 2 === 0);
  const inn = typed ? 1 : ease(f, start, start + 9);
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
const Clock: React.FC<{f: number; lit: number; busy: number}> = ({f, lit, busy}) => {
  if (f < T.list || f >= T.anyway - 4) return null;
  const inn = sp(f, T.list + 6, 16, 140);
  const left = leftAt(f);
  const tone = left < 20 ? C.red : left < 60 ? C.amber : C.ink;
  const cost = [...COSTS].reverse().find((c) => f >= c.at && f < c.at + 80);
  const costIn = cost ? ease(f, cost.at, cost.at + 8) * (1 - ramp(f, cost.at + 70, cost.at + 80)) : 0;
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
  const at = T.item[i] + TICK;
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
  const roll = sp(f, s + FLIP, 16, 150);
  const out = ease(f, s + 78, s + 88);
  const row: React.CSSProperties = {...BIG, ...paint, position: 'absolute', left: 0, right: 0, height: 96, textAlign: 'center', overflow: 'hidden'};
  const tower = i === 1 ? [-2, -1, 1, 2] : [];
  return (
    <div style={{position: 'absolute', left: HERO.x - 640, top: HERO.y - 100, width: 1280, height: 200, opacity: 1 - out, transform: `scale(${1 + 0.06 * out})`}}>
      {tower.map((k) => {
        const on = sp(f, s + 10 + Math.abs(k) * 4, 16, 160) * (1 - ease(f, s + FLIP - 12 + (2 - Math.abs(k)) * 3, s + FLIP - 2 + (2 - Math.abs(k)) * 3));
        return (
          <div key={k} style={{...BIG, position: 'absolute', left: 0, right: 0, top: 4 + k * 192 * (0.72 + 0.28 * Math.min(1, on)), textAlign: 'center', color: 'transparent', WebkitTextStroke: `1.6px ${line}`, opacity: Math.min(1, on), transform: `translateX(${k * 9}px)`}}>
            {it.es}<br />isn’t {it.looks}
          </div>
        );
      })}
      <div style={{...row, top: 4}}>{tone === 'colour' ? it.es : <Letters text={it.es} f={f} at={s} />}</div>
      {tone === 'colour' ? <div style={{...row, top: 100 + (1 - roll) * 100, height: 96 - Math.max(0, (1 - roll) * 100)}}>means {it.means}</div> : (
        <div style={{...row, top: 100}}>
          <div style={{transform: `translateY(${-roll * 100}px)`}}>
            <Letters text={`isn’t ${it.looks}`} f={f} at={s + 5} step={1} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${(1 - roll) * 100}px)`}}>means {it.means}</div>
        </div>
      )}
    </div>
  );
};
const Lockup: React.FC<{i: number; f: number}> = ({i, f}) => {
  const s = T.item[i];
  if (f < s || f > s + 88) return null;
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
  const s = T.item[2];
  if (f < s + 10 || f > T.item[3] + 14) return null;
  const looks = ease(f, s + 16, s + 28) * (1 - ramp(f, s + 46, s + 54));
  const means = sp(f, s + 54, 15, 160);
  const out = ramp(f, T.item[3] + 2, T.item[3] + 12);
  return (
    <div style={{position: 'absolute', left: HERO.x - 500, width: 1000, top: 0, height: H, opacity: 1 - out, color: INK, textAlign: 'center'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y - 338, fontFamily: MONO, fontWeight: 500, fontSize: 23, letterSpacing: 5, opacity: looks * 0.85}}>LOOKS LIKE “ONCE”</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y - 362, fontFamily: SANS, fontWeight: 900, fontSize: 66, letterSpacing: -2, opacity: Math.min(1, means * 1.5), transform: `translateY(${(1 - means) * 26}px)`}}>ONCE MEANS ELEVEN</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y + 262, fontFamily: MONO, fontWeight: 500, fontSize: 25, opacity: ease(f, s + 60, s + 70) * 0.85}}>not “once”. the number.</div>
    </div>
  );
};

// Round the glass ring: the last word, written letter by letter on a circle.
const RingWords: React.FC<{f: number}> = ({f}) => {
  const s = T.item[3];
  if (f < s + 12 || f > T.met + 16) return null;
  const text = 'SANO · ISN’T SANE · MEANS HEALTHY ·';
  const [x, y, R] = roomAt(f).ring, r = R * 1.3;
  const out = ramp(f, T.met + 2, T.met + 14);
  const turn = -16 + (f - s) * 0.3;
  return (
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: 1 - out}}>
      <defs><path id="round" d={`M ${x - r} ${y} a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0`} /></defs>
      <g transform={`rotate(${turn} ${x} ${y})`}>
        <text style={{fontFamily: SANS, fontWeight: 900, fontSize: 42, letterSpacing: 5}}>
          <textPath href="#round" startOffset="0">
            {text.split('').map((ch, k) => {
              const on = ramp(f, s + 14 + k * 1.1, s + 19 + k * 1.1), fresh = 1 - ramp(f, s + 19 + k * 1.1, s + 30 + k * 1.1);
              return <tspan key={k} fill={fresh > 0.01 ? `rgba(${Math.round(lerp(11, 235, fresh))},${Math.round(lerp(10, 40, fresh))},${Math.round(lerp(38, 130, fresh))},${on})` : INK} fillOpacity={fresh > 0.01 ? 1 : on}>{ch}</tspan>;
            })}
          </textPath>
        </text>
      </g>
    </svg>
  );
};

// What is said after the terminal has gone (SAY, in the timeline): one line at a time, low in the picture.
const Caption: React.FC<{f: number; lit: number; busy: number}> = ({f, lit, busy}) => {
  const s = SAY.find((x) => f >= x.at - 6 && f < x.until);
  if (!s) return null;
  const inn = ease(f, s.at - 6, s.at + 4) * (1 - ramp(f, s.until - 7, s.until));
  const plate = busy > 0 ? `rgba(6,6,16,${0.82 * busy})` : `rgba(44,28,112,${0.36 * lit})`;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 76, display: 'flex', justifyContent: 'center'}}>
      <div style={{padding: '13px 28px 14px', borderRadius: 14, background: plate, border: `1.5px solid rgba(255,255,255,${0.2 * Math.max(lit, busy * 0.8)})`, backdropFilter: lit > 0.01 || busy > 0.01 ? 'blur(20px)' : undefined, opacity: inn, transform: `translateY(${(1 - Math.min(1, inn)) * 12}px)`}}>
        <Line who={s.who} text={s.text} start={s.at} f={f} typed={s.typed} size={33} />
      </div>
    </div>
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

export const BETWEEN_FRAMES = T.end;

export const BetweenAssignments: React.FC = () => {
  const f = useCurrentFrame();
  const lit = f < T.through ? roomAt(f).flood * (1 - ramp(f, T.through - 6, T.through + 40)) : f < T.tunnel ? 1 - ramp(f, T.through - 6, T.through + 40) : 0;
  const busy = ramp(f, T.fly - 14, T.fly + 2) * (1 - ramp(f, T.black - 2, T.black));
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      {/* The sound is made by between/sound.ts from the same timeline: `npm run between:sound` writes this file. */}
      <Audio src={staticFile('between/sound.wav')} />
      <Picture f={f} />
      <Terminal f={f} />
      <List f={f} lit={lit} />
      <Lockup i={0} f={f} />
      <Lockup i={1} f={f} />
      <GlassWords f={f} />
      <RingWords f={f} />
      <Clock f={f} lit={lit} busy={busy} />
      <Caption f={f} lit={lit} busy={busy} />
      <Pager f={f} />
      <EndCard f={f} />
    </AbsoluteFill>
  );
};
export {FPS};
