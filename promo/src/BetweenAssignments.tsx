import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, Img, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {HEART, place} from './between/anatomy';
import {bodyJson, brainTrack, campusTrack} from './between/data';
import type {BodyJson} from './between/data';
import {dice} from './between/shapes';
import {AREAS, H, SM, Stage, W, smileyPlace} from './between/stage';
import {BARS, BEEPS, BRAIN, CAMPUS, CHART, CLOCK, ER, FIGURES, FLIP, FPS, GROWS, HERO, ITEMS, LAST, LONG, LOW60, PACE, PARTS, PUSH60, SHORT, SPIN, STING, T, TICKS60, TITLE, FLASH, TERM, TERMINAL, TICK, TYPING, apartAt, barsAt, bodyCam, camera, campusAt, ease, erSee, eio, faceAt, orbitSee, lerp, namedAt, ramp, roomAt, shotAt, signFace, sp, wordAt, zoom60} from './between/timeline';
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
// Three faces, each with one job. Big Shoulders, tall and narrow, is every big word and every label with weight: a
// word can stand half as high again in the same width. Fraunces is the name, and the Hub's own voice once it has left
// the terminal. Geist Mono is what the interpreter types, and the small print. Each file holds every weight.
const SANS = 'BigShoulders, system-ui, sans-serif';
const MONO = 'GeistMono, ui-monospace, monospace';
const SERIF = 'Fraunces, Georgia, serif';
const VOICE: React.CSSProperties = {fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontVariationSettings: "'opsz' 72, 'WONK' 1"};      // how the Hub speaks

const DISPLAY = "'opsz' 144";                                   // Fraunces as it is cut for big sizes
// Big Shoulders' figures are not all one width (its 1 is half its 0), so a number that changes is set in cells: every
// figure in a box as wide as the widest, and the number stops jumping about as it counts.
const Figures: React.FC<{text: string; cell?: number}> = ({text, cell = 0.52}) => (
  <>{text.split('').map((ch, k) => (ch >= '0' && ch <= '9' ? <span key={k} style={{display: 'inline-block', width: `${cell}em`, textAlign: 'center'}}>{ch}</span> : <span key={k}>{ch}</span>))}</>
);

const fonts: [string, string, string, string][] = [
  ['BigShoulders', '100 900', 'normal', 'big-shoulders-latin-standard-normal'],
  ['GeistMono', '100 900', 'normal', 'geist-mono-latin-wght-normal'],
  ['Fraunces', '100 900', 'normal', 'fraunces-latin-full-normal'],
  ['Fraunces', '100 900', 'italic', 'fraunces-latin-full-italic'],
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
      stage.current = new Stage(canvas.current, {sans: 'BigShoulders', serif: 'Fraunces'}, dpr >= 1 ? 8 : 4);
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

// A line of the conversation. `who` is the interpreter typing (›) or the Hub (•). In the terminal both are in the
// typewriter face. Out of it (`voice`) the Hub speaks in its own: the serif, leaning, a size up, behind a dot of its blue.
const Line: React.FC<{who: 'you' | 'hub'; text: string; start: number; f: number; typed?: boolean; size?: number; hold?: number; dim?: boolean; pop?: boolean; rate?: number; voice?: boolean}> = ({who, text, start, f, typed, size = TERM.size, hold, dim, pop, rate = TYPING, voice}) => {
  if (f < start - (typed ? 8 : 0)) return null;
  const n = typed ? Math.max(0, Math.min(text.length, Math.floor((f - start) * rate))) : text.length;
  const done = n >= text.length;
  const cursor = typed && (hold === undefined || f < hold) && (!done || Math.floor((f - start) / 14) % 2 === 0);
  const inn = typed || pop ? 1 : ease(f, start, start + 9);
  if (voice && who === 'hub') return (
    <div style={{...VOICE, fontSize: Math.round(size * 1.42), lineHeight: 1.16, letterSpacing: -0.3, whiteSpace: 'pre', color: C.ink, opacity: inn, transform: `translateY(${(1 - inn) * 10}px)`, textShadow: '0 2px 24px rgba(0,0,0,.6)'}}>
      <span style={{display: 'inline-block', width: size * 0.25, height: size * 0.25, borderRadius: '50%', background: C.cyan, marginRight: size * 0.4, verticalAlign: '0.17em', boxShadow: '0 0 18px rgba(1,184,230,.85)'}} />
      {text.slice(0, n)}
      {typed ? <span style={{display: 'inline-block', width: 4, height: '0.86em', marginLeft: 7, verticalAlign: '-0.08em', background: C.cyan, opacity: cursor ? 1 : 0}} /> : null}
    </div>
  );
  return (
    <div style={{fontFamily: MONO, fontWeight: 500, fontSize: size, lineHeight: 1.3, whiteSpace: 'pre', color: dim ? C.soft : C.ink, opacity: inn, transform: `translateY(${(1 - inn) * 10}px)`}}>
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
// In the 60-second cut (round 16) its opening is a countdown: the clock is up from the terminal's first frame, its
// figures jump on every tick the sound plays (TICKS60), and each of the four words' charges jolts the whole card.
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const Clock: React.FC<{f: number; g: number; cut: Cut; lit: number; busy: number; bars: number}> = ({f, g, cut, lit, busy, bars}) => {
  const countdown = cut.tease > 0 && g < cut.own(T.no);
  if ((cut.tease > 0 ? false : f < T.list) || f >= T.anyway - 4 || g < cut.tease) return null;      // not in a flash-forward: it would read 4:00 over the city
  const inn = countdown ? sp(g, cut.tease + 2, 16, 140) : sp(f, T.list + 6, 16, 140);
  const left = cut.left(g);
  const tone = left < 20 ? C.red : left < 60 ? C.amber : C.ink;
  const cost = [...cut.costs].reverse().find((c) => g >= c.at && g < c.at + 80);
  const costIn = cost ? ease(g, cost.at, cost.at + 8) * (1 - ramp(g, cost.at + 70, cost.at + 80)) : 0;
  const hit = cost ? 1 - ease(g, cost.at, cost.at + 16) : 0;          // a charge knocks the time: it jumps, and glows amber for a moment
  const tock = countdown ? TICKS60.filter((t) => t <= g).pop() : undefined;
  const pulse = tock === undefined ? 0 : Math.exp(-(g - tock) / 3);      // the tick: the figures jump and the edge catches the light
  const jolt = countdown && cost ? 1 - ease(g, cost.at, cost.at + 20) : 0;      // a word's charge: the card is knocked and flares amber
  const jx = 11 * jolt * Math.sin((g - (cost?.at ?? 0)) * 2.7), jy = 7 * jolt * Math.cos((g - (cost?.at ?? 0)) * 3.4);
  const hung = f - T.black - 8;
  const angle = hung < 0 ? 0 : 27 * (1 - Math.exp(-hung / 16) * Math.cos(hung / 4.4));
  const out = ease(f, T.anyway - 18, T.anyway - 6);
  const dim = lit > 0.5 ? 'rgba(244,246,250,.78)' : C.faint;
  return (
    <div style={{position: 'absolute', right: 64, top: lerp(50, (BARS - 94) / 2, bars), width: 512, opacity: Math.min(1, inn * 1.4) * (1 - out), transform: `translate(${jx}px, ${(1 - inn) * -24 + out * 60 + jy}px) rotate(${angle}deg)`, transformOrigin: '12px 12px'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '14px 22px 14px 20px', borderRadius: 16, border: `1.5px solid ${jolt > 0.01 ? `rgba(255,181,71,${Math.max(0.2 + 0.16 * lit, 0.95 * jolt)})` : left < 20 ? 'rgba(255,90,95,.6)' : `rgba(190,200,230,${0.2 + 0.16 * lit + 0.45 * pulse})`}`, background: `rgba(10,10,28,${Math.max(lerp(0.94, 0.62, lit), 0.86 * busy)})`, backdropFilter: lit > 0.01 || busy > 0.01 ? `blur(${22 * Math.max(lit, busy)}px)` : undefined, boxShadow: jolt > 0.01 ? `0 0 ${50 * jolt}px rgba(255,181,71,${0.55 * jolt})` : undefined}}>
        <div style={{flex: 1, minWidth: 0}}>
          <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', fontFamily: MONO, fontWeight: 500}}>
            <span style={{fontSize: 15, letterSpacing: 3.4, color: dim}}>NEXT ASSIGNMENT</span>
            <span style={{fontSize: 12.5, letterSpacing: 2, color: dim, opacity: 0.8}}>PAGER ON</span>
          </div>
          <div style={{height: 6, borderRadius: 3, background: 'rgba(190,200,230,.2)', marginTop: 10}}>
            <div style={{height: 6, borderRadius: 3, width: `${(left / CLOCK) * 100}%`, background: tone}} />
          </div>
          <div style={{marginTop: 9, height: 20, fontFamily: MONO, fontSize: 15.5, whiteSpace: 'pre', opacity: costIn, transform: `translateX(${(1 - costIn) * -8}px)`, color: lit > 0.5 ? 'rgba(244,246,250,.9)' : C.soft}}>
            {cost ? <><span style={{color: C.amber}}>−0:{String(cost.s).padStart(2, '0')}</span>  {cost.tag}</> : null}
          </div>
        </div>
        <div style={{flex: 'none', width: 122, textAlign: 'right', fontFamily: SANS, fontWeight: 800, fontSize: 64, lineHeight: '54px', color: tone, transform: `scale(${1 + 0.22 * hit + 0.2 * jolt + 0.07 * pulse})`, transformOrigin: '100% 50%', textShadow: hit > 0.01 ? `0 0 ${30 * hit}px rgba(255,181,71,${hit})` : undefined}}><Figures text={mmss(left)} /></div>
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
      <div style={{marginLeft: 20, opacity: text, transform: `translateX(${(1 - text) * -12}px)`, fontFamily: SANS, fontWeight: 800, fontSize: 43, lineHeight: 1, letterSpacing: 0.4, color: C.ink, whiteSpace: 'pre'}}>
        {it.es}<span style={{fontWeight: 500, color: lit > 0.5 ? 'rgba(244,246,250,.78)' : C.soft}}>  is {it.means}</span>
      </div>
      <div style={{marginLeft: 'auto', opacity: text, fontFamily: MONO, fontWeight: 500, fontSize: 17, color: C.mint}}>not {it.looks}</div>
    </div>
  );
};
const List: React.FC<{f: number; lit: number}> = ({f, lit}) => {
  if (f < T.list || f > T.met + 40) return null;
  const inn = ease(f, T.list, T.list + 16);
  const away = eio(f, T.met + 2, T.met + 36);
  return (
    <div style={{position: 'absolute', left: 70, top: 190, width: 716, padding: '38px 40px 30px', boxSizing: 'border-box', borderRadius: 26, transform: `translateY(${-away * 940}px) rotate(${-away * 5}deg)`, border: `1.5px solid rgba(255,255,255,${0.26 * lit})`, background: `rgba(52,34,128,${0.27 * lit})`, backdropFilter: lit > 0.01 ? `blur(${32 * lit}px) saturate(1.15)` : undefined, boxShadow: `0 30px 80px rgba(40,20,90,${0.22 * lit})`}}>
      <div style={{opacity: inn, transform: `translateY(${(1 - inn) * 14}px)`}}>
        <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 17, letterSpacing: 6, color: lit > 0.5 ? 'rgba(244,246,250,.82)' : C.cyan}}>WHILE YOU’RE HERE</div>
        <div style={{fontFamily: SERIF, fontWeight: 400, fontVariationSettings: DISPLAY, fontSize: 58, lineHeight: 1.08, letterSpacing: -0.8, whiteSpace: 'nowrap', color: C.ink, marginTop: 14}}>Four more that don’t mean<br /><span style={{fontStyle: 'italic', fontVariationSettings: DISPLAY + ", 'WONK' 1"}}>what they look like:</span></div>
      </div>
      <div style={{marginTop: 28}}>{ITEMS.map((_, i) => <Row key={i} i={i} f={f} lit={lit} />)}</div>
    </div>
  );
};

// The big type over the ring, in the dark room: the Spanish word and what it
// looks like, then what it means. White on the dark, dark where it crosses
// the ring, and the same colours as the gradient once the disc has them.
// A row is ROW high and the capitals (112 px of the 140) stand in it with a few pixels to spare; the two rows are GAP apart.
const ROW = 124, GAP = 6, PITCH = ROW + GAP;
const BIG: React.CSSProperties = {fontFamily: SANS, fontWeight: 900, fontSize: 140, lineHeight: `${ROW}px`, letterSpacing: 0, textTransform: 'uppercase', whiteSpace: 'pre'};
const GRADIENT = 'linear-gradient(96deg, #7E8CFF 0%, #63C8FF 26%, #C09BFF 52%, #FF98D2 76%, #FFC998 100%)';
const Letters: React.FC<{text: string; f: number; at: number; step?: number; rise?: number}> = ({text, f, at, step = 1.5, rise = ROW + 8}) => (
  <>{text.split('').map((ch, k) => {
    const up = sp(f, at + k * step, 15, 170, 0.8);
    return <span key={k} style={{display: 'inline-block', transform: `translateY(${(1 - up) * rise}px)`}}>{ch}</span>;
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
  const row: React.CSSProperties = {...BIG, ...paint, position: 'absolute', left: 0, right: 0, height: ROW, textAlign: 'center', overflow: 'hidden'};
  const tower = i === 1 ? [-2, -1, 1, 2] : [];
  return (
    <div style={{position: 'absolute', left: HERO.x - 640, top: HERO.y - PITCH + GAP / 2, width: 1280, height: PITCH + ROW, opacity: 1 - out, transform: `scale(${1 + 0.06 * out})`}}>
      {tower.map((k) => {
        const on = sp(f, s + (10 + Math.abs(k) * 4) * p, 16, 160) * (1 - ease(f, flip - (12 - (2 - Math.abs(k)) * 3) * p, flip - (2 - (2 - Math.abs(k)) * 3) * p));
        return (
          <div key={k} style={{...BIG, lineHeight: `${PITCH}px`, position: 'absolute', left: 0, right: 0, top: -3 + k * 2 * PITCH * (0.72 + 0.28 * Math.min(1, on)), textAlign: 'center', color: 'transparent', WebkitTextStroke: `1.8px ${line}`, opacity: Math.min(1, on), transform: `translateX(${k * 9}px)`}}>
            {it.es}<br />isn’t {it.looks}
          </div>
        );
      })}
      <div style={{...row, top: 0}}>{tone === 'colour' ? it.es : <Letters text={it.es} f={f} at={s} step={1.5 * p} />}</div>
      {tone === 'colour' ? <div style={{...row, top: PITCH + (1 - roll) * PITCH, height: Math.max(0, ROW - Math.max(0, (1 - roll) * PITCH))}}>means {it.means}</div> : (
        <div style={{...row, top: PITCH}}>
          <div style={{transform: `translateY(${-roll * PITCH}px)`}}>
            <Letters text={`isn’t ${it.looks}`} f={f} at={s + 5 * p} step={0.8 * p} />
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${(1 - roll) * PITCH}px)`}}>means {it.means}</div>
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
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y - 336, fontFamily: MONO, fontWeight: 500, fontSize: 27, letterSpacing: 6, textIndent: 6, opacity: looks * 0.85}}>LOOKS LIKE “ONCE”</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y - 366, fontFamily: SANS, fontWeight: 900, fontSize: 104, lineHeight: 1, letterSpacing: 1, opacity: Math.min(1, means * 1.5), transform: `translateY(${(1 - means) * 26}px)`}}>ONCE MEANS ELEVEN</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: HERO.y + 246, ...VOICE, fontSize: 46, lineHeight: 1.1, opacity: ease(f, w(60), w(70)) * 0.9}}>not “once”. the number.</div>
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
        <text style={{fontFamily: SANS, fontWeight: 900, fontSize: 58, letterSpacing: 7}}>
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
// picture. He types his in the typewriter face; the Hub's are in its own voice. While the black bars are in, a line
// sits on the lower one, and needs no plate behind it.
const Caption: React.FC<{g: number; cut: Cut; lit: number; busy: number; bars: number; wash: number}> = ({g: f, cut, lit, busy, bars, wash}) => {
  const s = cut.say.find((x) => !x.pop && f >= x.at - 6 && f < x.until);
  if (!s) return null;
  const inn = ease(f, s.at - 6, s.at + 4) * (1 - ramp(f, s.until - 7, s.until)) * (1 - wash);
  const open = 1 - bars;
  const plate = busy > 0 ? `rgba(6,6,16,${0.8 * busy * open})` : `rgba(44,28,112,${0.4 * lit * open})`;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: lerp(44, 0, bars), height: BARS, display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <div style={{padding: s.who === 'hub' ? '9px 36px 15px 30px' : '13px 30px 15px', borderRadius: 18, background: plate, border: `1.5px solid rgba(255,255,255,${0.2 * Math.max(lit, busy * 0.8) * open})`, backdropFilter: (lit > 0.01 || busy > 0.01) && open > 0.01 ? `blur(${20 * open}px)` : undefined, opacity: inn, transform: `translateY(${(1 - Math.min(1, inn)) * 12}px)`}}>
        <Line who={s.who} text={s.text} start={s.at} f={f} typed={s.typed} size={40} rate={s.rate} voice />
      </div>
    </div>
  );
};

// "No." is not a caption. It lands across the lit room on its frame, a size too big, in ink, and settles; then, as
// the camera dives for the ring, it comes at the lens and is gone.
const No: React.FC<{f: number}> = ({f}) => {
  if (f < T.no || f >= T.watch - 2) return null;
  const land = sp(f, T.no, 12, 240, 0.6);
  const leave = ease(f, T.dive + 5, T.watch - 2);
  return (
    <div style={{position: 'absolute', left: -40, top: -10, width: W, height: H, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{...VOICE, fontVariationSettings: DISPLAY + ", 'WONK' 1", fontWeight: 600, fontSize: 640, lineHeight: 1, letterSpacing: -12, color: INK, whiteSpace: 'nowrap', opacity: 1 - leave, transform: `scale(${1 + 0.55 * (1 - land) + 2.4 * leave * leave}) rotate(${-4 + 3 * (1 - land)}deg)`, textShadow: '0 30px 90px rgba(40,20,110,.3)'}}>No.</div>
    </div>
  );
};

// The black bars of a cinema screen, closing in from the top and the bottom.
const Bars: React.FC<{bars: number}> = ({bars}) => (bars <= 0 ? null : (
  <>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: BARS * bars, background: '#000'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: BARS * bars, background: '#000'}} />
  </>
));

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
          <div style={{position: 'absolute', left: 1310, top: 327, opacity: tagIn, transform: `translateX(${(1 - tagIn) * 16}px)`}}>
            <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 124, lineHeight: 1, letterSpacing: 1, textTransform: 'uppercase', color: C.ink}}>{heart.es}</div>
            <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 21, letterSpacing: 1.6, color: C.soft, marginTop: 10, whiteSpace: 'pre'}}>{heart.en.toLowerCase()} · {json.heart.pieces} pieces · {(json.heart.count / 3).toLocaleString('en-US')} triangles</div>
          </div>
        </>
      ) : null}

      {hudIn > 0.001 ? (
        <div style={{position: 'absolute', left: 104, top: 226, opacity: hudIn, transform: `translateX(${(1 - hudIn) * -30}px)`}}>
          <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 21, letterSpacing: 8, color: C.cyan}}>THE 3D BODY</div>
          <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 250, lineHeight: '212px', letterSpacing: 0, color: C.ink, whiteSpace: 'nowrap', marginTop: 8}}>{parts.toLocaleString('en-US')}</div>
          <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 23, letterSpacing: 9, color: C.soft, marginTop: 30}}>PARTS</div>
          <div style={{marginTop: 12}}>
            {GROWS.map((g, i) => {
              const on = ease(k, g.from, g.from + 8), done = k >= g.done, tick = sp(f, T.build + g.done, 11, 220, 0.6);
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', height: 46, opacity: on, transform: `translateX(${(1 - on) * -14}px)`}}>
                  <div style={{width: 26, height: 26, borderRadius: 7, boxSizing: 'border-box', border: `2px solid ${done ? C.mint : 'rgba(190,198,220,.5)'}`, background: done ? 'rgba(94,234,212,.14)' : 'transparent', transform: `scale(${done ? 0.8 + 0.2 * tick : 1})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <svg width="17" height="17" viewBox="0 0 20 20"><path d="M4 10.5 L8.4 14.6 L16 5.8" fill="none" stroke={C.mint} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.min(1, done ? tick : 0))} /></svg>
                  </div>
                  <div style={{marginLeft: 16, fontFamily: SANS, fontWeight: 700, fontSize: 35, lineHeight: 1, letterSpacing: 1.6, textTransform: 'uppercase', color: done ? C.ink : C.soft}}>{g.name}</div>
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
              <div key={c.i} style={{position: 'absolute', top: y0 - 22, height: 44, ...(left ? {right: W - ROWS.left} : {left: ROWS.right}), display: 'flex', alignItems: 'baseline', gap: 13, flexDirection: left ? 'row-reverse' : 'row', whiteSpace: 'nowrap',
                opacity: inn * (1 - leave), transform: `translateX(${((1 - inn) * 22 + leave * 90) * (left ? -1 : 1)}px) scale(${pop})`, transformOrigin: left ? '100% 50%' : '0 50%'}}>
                <span style={{fontFamily: SANS, fontWeight: 800, fontSize: 38, lineHeight: '44px', letterSpacing: 0.5, color: fresh > 0.01 ? `rgb(${Math.round(lerp(244, 111, fresh))},${Math.round(lerp(246, 224, fresh))},${Math.round(lerp(250, 249, fresh))})` : C.ink}}>{c.es}</span>
                <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 18, letterSpacing: 0, color: C.soft}}>{c.en.toLowerCase()}</span>
              </div>
            );
          })}
        </>
      ) : null}

      {apart > 0.4 ? FIGURES.map((g, i) => {
        const on = ease(f, T.explode + 16 + i * 4, T.explode + 28 + i * 4) * (1 - ramp(f, T.back - 6, T.back + 2));
        return <div key={i} style={{position: 'absolute', left: feet[0] + g.x * metre * apart - 180, width: 360, top: feet[1] + 6, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 30, lineHeight: '32px', letterSpacing: 5, textIndent: 5, textTransform: 'uppercase', whiteSpace: 'nowrap', color: C.ink, opacity: on * 0.92, transform: `translateY(${(1 - on) * 10}px)`}}>{g.name}</div>;
      }) : null}

      <div style={{position: 'absolute', left: 64, bottom: 28, fontFamily: MONO, fontSize: 15, letterSpacing: 0.3, color: 'rgba(166,174,189,.66)', opacity: ease(f, T.real + 4, T.real + 16) * (1 - ramp(f, T.gather + 6, T.gather + 18))}}>3D Body data: BodyParts3D, © The Database Center for Life Science, CC BY 4.0</div>
    </>
  );
};

// ------------------------------------------------------------ Dr. Smiley
// His name, beside him, and a count at his head as he is tapped: one, two (the app opens his brain on the second).
const FaceWords: React.FC<{f: number}> = ({f}) => {
  const [t0, t1] = T.tap;
  const leave = ramp(f, t1 + 2, t1 + 9);
  const label = ease(f, T.face + 8, T.face + 20), sub = ease(f, T.face + 26, T.face + 38);
  const tap = smileyPlace(faceAt(f)).point(...faceAt(f).tap);
  return (
    <>
      <div style={{position: 'absolute', left: 104, top: 392, opacity: 1 - leave, transform: `translateX(${-leave * 60}px)`}}>
        <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 21, letterSpacing: 8, color: C.cyan, opacity: label, transform: `translateX(${(1 - label) * -24}px)`}}>ASK THE HUB</div>
        <div style={{...BIG, fontSize: 96, lineHeight: '92px', color: C.ink, height: 92, overflow: 'hidden', marginTop: 14}}><Letters text="DR." f={f} at={T.face + 9} rise={110} /></div>
        <div style={{...BIG, fontSize: 172, lineHeight: '150px', color: C.ink, height: 150, overflow: 'hidden', marginTop: 2}}><Letters text="SMILEY" f={f} at={T.face + 12} rise={190} /></div>
        <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 19, letterSpacing: 1.2, color: C.soft, marginTop: 16, opacity: sub, whiteSpace: 'pre'}}>the Hub, in person</div>
      </div>
      {[t0, t1].map((at, i) => {
        if (f < at) return null;
        const pop = sp(f, at, 11, 240, 0.5), fade = (i === 0 ? 1 - ramp(f, t1 - 1, t1 + 1) : 1) * (1 - ramp(f, t1 + 3, t1 + 9));
        return <div key={i} style={{position: 'absolute', left: tap[0] + 64, top: tap[1] - 132, fontFamily: SANS, fontWeight: 900, fontSize: 124, lineHeight: 1, color: '#fff', opacity: fade, transform: `scale(${0.5 + 0.5 * pop}) rotate(${6 - 4 * pop}deg)`, transformOrigin: '0 100%', textShadow: '0 0 34px rgba(111,224,249,.85), 0 3px 18px rgba(5,8,30,.6)'}}>{i + 1}</div>;
      })}
    </>
  );
};

// -------------------------------------------------------------- his brain
// The words over the film of the app's HUMC Brain: what the page itself counts (how many connections, parts and
// named pieces), what it is a picture of (the app's code, and in the page's own words not patient data and not a
// medical image: the feature's note says every showing of it keeps that line), and a label on the region his own
// code lives in, where the page puts it.
const BrainWords: React.FC<{f: number}> = ({f}) => {
  const track = useFile(brainTrack, 'where the regions of the brain are');
  if (!track) return null;
  const n = Math.min(BRAIN.frames - 1, Math.max(0, Math.round(f - T.brain)));
  const hud = ease(f, T.brain + 5, T.brain + 20) * (1 - ramp(f, T.campus - 20, T.campus - 11));
  const count = Math.round(track.tracts * ease(f, T.brain + 5, T.brain + 34));
  const rows: [string, string, string][] = [[track.nuclei.toLocaleString('en-US'), 'parts of the app', C.sky], [track.loci.toLocaleString('en-US'), 'named pieces', C.lilac]];
  const g = track.groups[BRAIN.label], at = track.at[BRAIN.label]?.[n];
  const from = T.brain + 40, tag = ease(f, from, from + 10) * (1 - ramp(f, T.campus - 20, T.campus - 12));
  const note = ease(f, T.brain + 34, T.brain + 46);
  const spot: [number, number] = [668, 150];                         // where its label hangs: up and to the left of the region
  return (
    <>
      {hud > 0.001 ? (
        <div style={{position: 'absolute', left: 104, top: 262, opacity: hud, transform: `translateX(${(1 - hud) * -30}px)`}}>
          <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 21, letterSpacing: 8, color: C.cyan}}>HUMC BRAIN</div>
          <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 250, lineHeight: '212px', letterSpacing: 0, color: C.ink, whiteSpace: 'nowrap', marginTop: 8}}>{count.toLocaleString('en-US')}</div>
          <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 23, letterSpacing: 9, color: C.soft, marginTop: 6}}>CONNECTIONS</div>
          <div style={{marginTop: 26}}>
            {rows.map(([num, what, colour], i) => {
              const on = ease(f, T.brain + 22 + i * 8, T.brain + 32 + i * 8);
              return (
                <div key={i} style={{display: 'flex', alignItems: 'baseline', height: 48, opacity: on, transform: `translateX(${(1 - on) * -14}px)`, whiteSpace: 'nowrap'}}>
                  <div style={{width: 12, height: 12, borderRadius: 6, background: colour, boxShadow: `0 0 14px ${colour}`, alignSelf: 'center'}} />
                  <div style={{marginLeft: 16, fontFamily: SANS, fontWeight: 800, fontSize: 38, lineHeight: 1, letterSpacing: 1, color: C.ink}}>{num}</div>
                  <div style={{marginLeft: 12, fontFamily: SANS, fontWeight: 600, fontSize: 33, lineHeight: 1, letterSpacing: 1.6, textTransform: 'uppercase', color: C.soft}}>{what}</div>
                </div>
              );
            })}
          </div>
          <div style={{marginTop: 24, fontFamily: MONO, fontWeight: 500, fontSize: 21, lineHeight: '32px', letterSpacing: 0.2, color: C.soft, whiteSpace: 'nowrap', opacity: note, transform: `translateX(${(1 - note) * -14}px)`}}>
            <div>the Hub’s own code, drawn as a brain</div>
            <div style={{color: C.ink}}>not patient data, not a medical image</div>
          </div>
        </div>
      ) : null}

      {g && at && at[2] && tag > 0.001 ? (
        <>
          <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: tag}}>
            <path d={`M ${at[0]} ${at[1]} L ${spot[0] + 46} ${spot[1]} L ${spot[0]} ${spot[1]}`} fill="none" stroke="rgba(255,190,220,.7)" strokeWidth={1.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(f, from, from + 8)} />
            <circle cx={at[0]} cy={at[1]} r={5 + 12 * (1 - ramp(f, from, from + 12))} fill="none" stroke={g.color} strokeWidth={1.8} opacity={1 - ramp(f, from + 2, from + 14)} />
            <circle cx={at[0]} cy={at[1]} r={4} fill="#fff" />
          </svg>
          <div style={{position: 'absolute', right: W - spot[0] + 12, top: spot[1] - 24, height: 48, display: 'flex', alignItems: 'baseline', gap: 13, flexDirection: 'row-reverse', whiteSpace: 'nowrap', opacity: tag, transform: `translateX(${(1 - tag) * -22}px)`}}>
            <span style={{fontFamily: SANS, fontWeight: 800, fontSize: 40, lineHeight: '48px', letterSpacing: 0.8, textTransform: 'uppercase', color: g.color}}>{g.name}</span>
            <span style={{fontFamily: MONO, fontWeight: 500, fontSize: 18, letterSpacing: 0, color: C.soft}}>{g.region.toLowerCase()}</span>
          </div>
        </>
      ) : null}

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
const hourOf = (h: number) => { const m = Math.round(h * 60) % 1440, hr = Math.floor(m / 60); return {time: `${hr % 12 || 12}:${String(m % 60).padStart(2, '0')}`, half: hr < 12 ? 'am' : 'pm'}; };
const CampusWords: React.FC<{f: number}> = ({f}) => {
  const track = useFile(campusTrack, 'where the roofs of the campus are');
  if (!track) return null;
  const n = Math.min(CAMPUS.frames - 1, Math.max(0, Math.round(f - T.campus)));
  const now = campusAt(n);
  const show = ease(f, T.campus + 8, T.campus + 20) * (1 - ramp(f, T.dive2 + 6, T.dive2 + 18));
  const card = ease(f, T.campus + 4, T.campus + 18) * (1 - ramp(f, T.fly - 16, T.fly - 6));
  const keys = Object.keys(track.names).filter((k) => track.roofs[k]?.[n]?.[2]).sort((a, b) => track.roofs[a][n][1] - track.roofs[b][n][1]);     // the far ones first: a near one lies over them
  const finished = Object.keys(CAMPUS.finish).filter((k) => n >= CAMPUS.finish[k]).length;
  const day = Math.min(1, Math.max(0, (now.hour - 5.2) / (21.3 - 5.2))), hour = hourOf(now.hour);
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
            <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) translateY(-10px) scale(${1 + pop})`, transformOrigin: '50% 100%', display: 'flex', alignItems: 'center', gap: 11, padding: '7px 20px 8px 15px', borderRadius: 99, whiteSpace: 'nowrap',
              fontFamily: SANS, fontWeight: 800, fontSize: 32, lineHeight: '34px', letterSpacing: 0.8, textTransform: 'uppercase', color: done ? NAVY : '#F4F1FA', background: done ? `linear-gradient(${GOLD}, ${GOLD2})` : 'rgba(24,18,52,.84)', border: `2px solid ${done ? '#FFEDC4' : 'rgba(255,255,255,.28)'}`,
              boxShadow: done ? `0 0 ${34 + 90 * pop}px rgba(255,196,84,${0.5 + 0.5 * pop})` : '0 6px 18px rgba(10,6,30,.4)', opacity: show}}>
              <span style={{width: 14, height: 14, borderRadius: 7, background: AREAS[k], boxShadow: `0 0 0 2px ${done ? 'rgba(35,26,74,.45)' : 'rgba(255,255,255,.55)'}`}} />
              <span>{track.names[k]}</span>
              {done ? <Star size={25} fill={NAVY} /> : <span style={{color: GOLD}}><Figures text={`${Math.round(level * 100)}%`} /></span>}
            </div>
            {ribbon > 0.01 ? <div style={{position: 'absolute', left: x, top: y - 4, transform: `translate(-50%, 0) scale(${ribbon})`, transformOrigin: '50% 0', padding: '4px 22px 5px', background: `linear-gradient(${GOLD}, ${GOLD2})`, color: NAVY, fontFamily: SANS, fontWeight: 800, fontSize: 19, lineHeight: '20px', letterSpacing: 4, textIndent: 4, textTransform: 'uppercase', whiteSpace: 'nowrap',
              clipPath: 'polygon(0 0, 100% 0, calc(100% - 9px) 50%, 100% 100%, 0 100%, 9px 50%)', opacity: show}}>Finished</div> : null}
          </React.Fragment>
        );
      }) : null}

      <div style={{position: 'absolute', left: 64, top: 50, width: 548, opacity: card, transform: `translateY(${(1 - card) * -24}px)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '14px 22px 14px 20px', borderRadius: 16, border: '1.5px solid rgba(190,200,230,.2)', background: 'rgba(10,10,28,.86)', backdropFilter: 'blur(22px)'}}>
          <div style={{flex: 1, minWidth: 0}}>
            <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', fontFamily: MONO, fontWeight: 500, whiteSpace: 'pre'}}>
              <span style={{fontSize: 15, letterSpacing: 3.4, color: C.faint}}>YOUR CAMPUS</span>
              <span style={{fontSize: 14, color: finished ? GOLD : C.faint}}>{finished} of 5 finished</span>
            </div>
            <div style={{height: 6, borderRadius: 3, background: 'rgba(190,200,230,.2)', marginTop: 10}}>
              <div style={{height: 6, borderRadius: 3, width: `${day * 100}%`, background: day > 0.9 ? C.lilac : C.amber}} />
            </div>
            <div style={{marginTop: 9, height: 20, fontFamily: MONO, fontSize: 15.5, whiteSpace: 'pre', color: C.soft}}>CoreCHI Practice</div>
          </div>
          <div style={{flex: 'none', width: 190, textAlign: 'right', whiteSpace: 'nowrap', fontFamily: SANS, fontWeight: 800, fontSize: 64, lineHeight: '54px', color: C.ink}}>
            <Figures text={hour.time} /><span style={{fontFamily: MONO, fontWeight: 500, fontSize: 20, marginLeft: 8, color: C.soft}}>{hour.half}</span>
          </div>
        </div>
      </div>

      <div style={{position: 'absolute', left: 56, bottom: 24, padding: '4px 10px 5px', borderRadius: 7, background: 'rgba(6,6,16,.62)', fontFamily: MONO, fontSize: 15, letterSpacing: 0.3, color: 'rgba(226,230,242,.84)', opacity: card}}>Map © OpenStreetMap contributors</div>
    </>
  );
};

// The pager. It says where, never who. It fills most of the picture, two beams of red go round behind it as on an
// alarm's beacon, and the whole frame flushes red on every beep (the sound plays the same beeps).
// It goes off twice: after the cut to black, and once more after the end card, where it is cut off mid-beep.
const Pager: React.FC<{f: number}> = ({f}) => {
  const again = f >= T.still;
  if (again ? f >= T.ed : f < T.pager || f > T.anyway) return null;
  const at = again ? T.still : T.pager, k = f - at;
  const drop = sp(f, at, 10, 200, 0.8);
  const shake = Math.sin(k * 2.3) * 16 * Math.exp(-k / 5);
  const out = again ? 0 : ease(f, T.anyway - 18, T.anyway - 6);
  const beep = BEEPS.reduce((a, b) => Math.max(a, k >= b ? Math.exp(-(k - b) / 2.4) : 0), 0);
  const glow = 0.6 + 0.4 * beep, beam = 'rgba(255,40,54,.5)', none = 'rgba(255,40,54,0)';
  return (
    <>
      <div style={{position: 'absolute', left: 960 - 1400, top: 540 - 1400, width: 2800, height: 2800, opacity: (1 - out) * Math.min(1, k / 6), filter: 'blur(30px)',
        background: `conic-gradient(from ${k * 7.5}deg at 50% 50%, ${none} 0deg, ${beam} 24deg, ${none} 56deg, ${none} 180deg, ${beam} 204deg, ${none} 236deg, ${none} 360deg)`}} />
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: (1 - out) * beep, background: 'radial-gradient(ellipse at 50% 50%, rgba(255,40,54,0) 28%, rgba(255,40,54,.55) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: again ? 318 : 412, display: 'flex', justifyContent: 'center', opacity: Math.min(1, drop * 2) * (1 - out), transform: `translate(${shake}px, ${(1 - drop) * -260 - out * 40}px) rotate(${-4 + (1 - drop) * 7}deg) scale(${(0.92 + 0.08 * drop) * (1 + 0.03 * beep)})`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 46, padding: '42px 64px 46px 54px', borderRadius: 34, background: 'linear-gradient(180deg, rgba(86,10,20,.97), rgba(44,6,12,.97))', border: '3px solid rgba(255,96,102,.9)', boxShadow: `0 0 ${90 * glow}px rgba(255,60,70,.6), 0 0 ${300 * glow}px rgba(255,50,60,.36), inset 0 0 70px rgba(255,90,95,.16)`}}>
          <div style={{flex: 'none', width: 164, height: 114, borderRadius: 22, boxSizing: 'border-box', border: '3.5px solid rgba(255,150,150,.9)', padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
            <div style={{height: 44, borderRadius: 8, background: `rgba(255,120,120,${0.22 + 0.7 * beep})`}} />
            <div style={{display: 'flex', gap: 10}}>{[0, 1, 2].map((d) => <span key={d} style={{width: 21, height: 13, borderRadius: 4, background: 'rgba(255,150,150,.75)'}} />)}</div>
          </div>
          <div>
            <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: 8, color: 'rgba(255,170,170,.92)', whiteSpace: 'nowrap'}}>PAGER · INTERPRETER NEEDED</div>
            <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 112, lineHeight: '100px', letterSpacing: 0.5, textTransform: 'uppercase', whiteSpace: 'nowrap', color: '#FFF2F2', marginTop: 12, textShadow: '0 0 44px rgba(255,90,95,.6)'}}>{again ? 'Emergency Department. Still.' : 'Emergency Department. Now.'}</div>
          </div>
        </div>
      </div>
    </>
  );
};

// The end: the one word he asked for, ticked.
const PIECES = (() => {
  const r = dice(99), colours = [C.cyan, C.sky, C.mint, C.amber, C.rose, C.lilac, '#FFFFFF'];
  return Array.from({length: 230}, () => {
    const a = -Math.PI / 2 + (r() - 0.5) * 3, v = 13 + r() * 36;
    return {vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v, w: 9 + r() * 13, h: 5 + r() * 8, c: colours[Math.floor(r() * colours.length)], spin: (r() - 0.5) * 26, turn: r() * 360, round: r() < 0.25};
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
// The ground of the ending (round 17): from the pager going to the last frame the words sit on light, not on black.
// Lights in the glossary city's colours, out of focus, drift up past the camera (the nearest biggest and fastest), as
// if the city were still out there behind the card; the middle is kept darker so the words read over it.
const BOKEH = (() => {
  const r = dice(171), colours = [C.cyan, C.sky, C.mint, C.amber, C.rose, C.lilac, C.cyan, C.sky];
  return Array.from({length: 48}, () => {
    const near = r();
    return {x: r() * 2240 - 160, y: r() * 1720 - 120, d: lerp(60, 330, near * near), c: colours[Math.floor(r() * colours.length)], a: lerp(0.2, 0.55, r()),
      rise: lerp(0.2, 1.3, near), sway: r() * 6.28, wob: lerp(6, 26, r()), tw: r() * 6.28, blur: lerp(1, 9, near)};
  });
})();
const alpha = (hex: string, a: number) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
const Ground: React.FC<{f: number}> = ({f}) => {
  const from = T.anyway - 18;                                         // as the pager starts to go: its red gives way to this
  if (f < from || f >= T.end) return null;
  const k = f - from, lit = ease(f, from, T.anyway + 4) * (1 - ease(f, T.out, T.end - 4));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: lit}}>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 110% 85% at 50% 58%, #10133A 0%, #080A22 52%, #03030D 100%)'}} />
      <div style={{position: 'absolute', inset: 0, transform: `scale(${1 + 0.06 * k / (T.end - from)})`}}>
        {BOKEH.map((b, i) => {
          const x = b.x + Math.sin(k * 0.021 + b.sway) * b.wob, y = b.y - b.rise * k;
          if (y < -b.d || y > H + b.d) return null;
          const a = b.a * (0.78 + 0.22 * Math.sin(k * 0.05 + b.tw));
          return <div key={i} style={{position: 'absolute', left: x - b.d / 2, top: y - b.d / 2, width: b.d, height: b.d, borderRadius: '50%', mixBlendMode: 'screen', filter: `blur(${b.blur}px)`,
            background: `radial-gradient(circle closest-side, ${alpha(b.c, a * 0.7)} 0%, ${alpha(b.c, a)} 82%, ${alpha(b.c, a * 0.5)} 93%, ${alpha(b.c, 0)} 100%)`}} />;
        })}
      </div>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 48% 42% at 50% 52%, rgba(3,3,13,.78), rgba(3,3,13,.35) 60%, rgba(3,3,13,0) 100%)'}} />
    </div>
  );
};

// The end card: the one word he asked for, ticked, and the last of the conversation under it, big and in the middle of
// the picture (round 17; before it was a small column on black). It is not an ending of its own: no name on it (the
// name comes once, at the very end) and no going to black. The Hub keeps going on it, one more (STING), until the pager
// drops over the card and only the line it cut off is left to read; then the cut to the name.
const END = {top: 350, size: 54, indent: 118};      // where the card begins, its lines' size, and how far in they sit (under the word, not the box)
const EndCard: React.FC<{f: number}> = ({f}) => {
  if (f < T.anyway || f >= T.ed) return null;
  const any = ease(f, T.anyway, T.anyway + 9) * (1 - ease(f, T.card - 8, T.card - 2));
  const row = ease(f, T.card, T.card + 10);
  const tick = sp(f, T.tick, 10, 230, 0.6), on = f >= T.tick;
  const ring = ramp(f, T.tick, T.tick + 34), r = 44 + 900 * (1 - Math.pow(1 - ring, 2.4));
  const under = 1 - ease(f, T.still, T.still + 4);          // the pager drops over the card and the card goes: only the line it cut off is left
  const knock = f >= T.still ? sp(f, T.still + 2, 10, 260, 0.5) : 0;      // and the line it cut off is knocked down out of its way, the cursor still blinking
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 440, textAlign: 'center', ...VOICE, fontVariationSettings: DISPLAY + ", 'WONK' 1", fontSize: 184, lineHeight: 1, letterSpacing: -2, color: C.ink, opacity: any, transform: `translateY(${(1 - Math.min(1, any)) * 10}px)`}}>Anyway.</div>
      {f >= T.card ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: END.top, display: 'flex', justifyContent: 'center'}}>
          <div>
            <div style={{height: 110, display: 'flex', alignItems: 'center', gap: 34, opacity: row * under, transform: `translateY(${(1 - row) * 16}px)`}}>
              <div style={{position: 'relative', flex: 'none', width: 84, height: 84}}>
                {on && ring < 1 ? <div style={{position: 'absolute', left: 42 - r, top: 42 - r, width: 2 * r, height: 2 * r, boxSizing: 'border-box', borderRadius: '50%', border: `${1 + 6 * (1 - ring)}px solid ${C.mint}`, opacity: 0.85 * (1 - ring)}} /> : null}
                <div style={{width: 84, height: 84, borderRadius: 19, boxSizing: 'border-box', border: `4px solid ${on ? C.mint : 'rgba(190,198,220,.5)'}`, background: on ? `rgba(94,234,212,${0.2 + 0.7 * Math.min(1, tick)})` : 'transparent', transform: `scale(${on ? 0.76 + 0.24 * tick : 1})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: on ? `0 0 ${40 * Math.min(1, tick)}px rgba(94,234,212,.45)` : undefined}}>
                  <svg width="56" height="56" viewBox="0 0 20 20"><path d="M4 10.5 L8.4 14.6 L16 5.8" fill="none" stroke="#06221E" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.min(1, tick))} /></svg>
                </div>
                <Confetti f={f} x={42} y={42} />
              </div>
              <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 96, lineHeight: 1, letterSpacing: 0.8, color: C.ink, whiteSpace: 'pre', textShadow: '0 2px 30px rgba(0,0,0,.6)'}}>intoxicado<span style={{fontWeight: 500, color: C.soft}}>  is poisoned, not drunk</span></div>
            </div>
            <div style={{height: 46}} />
            {[...LAST, STING].map((l, i) => (
              <div key={i} style={{height: 84, marginLeft: END.indent, display: 'flex', alignItems: 'center', opacity: l === STING ? undefined : under, transform: l === STING && knock ? `translate(${-14 * knock * Math.exp(-(f - T.still) / 4) * Math.cos(f - T.still)}px, ${44 * knock}px)` : undefined}}>
                <Line who={l.who} text={l.text} start={l.at} f={f} typed={l.typed} size={END.size} hold={l.typed && l !== STING ? l.until : undefined} rate={l.rate} voice />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

// The title, between the flash-forward and the story (the 60-second cut only): it lands on the flash's last hit, a
// light crosses it, and it goes as the terminal comes up. The end card's name, in the same face, at the same weight.
const Title: React.FC<{g: number; cut: Cut}> = ({g, cut}) => {
  if (!cut.tease || g < FLASH || g >= cut.tease) return null;
  const k = g - FLASH, land = ease(k, 0, 10), go = ease(k, TITLE - 10, TITLE);
  const glint = ramp(k, 5, 27), across = lerp(-6, 106, glint);
  const band = `linear-gradient(100deg, transparent ${across - 9}%, #000 ${across}%, transparent ${across + 9}%)`;
  const name: React.CSSProperties = {position: 'absolute', left: 0, right: 0, top: 404, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: SERIF, fontWeight: 400, fontVariationSettings: DISPLAY, fontSize: 200, letterSpacing: lerp(8, -3, land), lineHeight: 1.1};
  const italic: React.CSSProperties = {fontStyle: 'italic', fontVariationSettings: DISPLAY + ", 'WONK' 1"};
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - go, filter: go ? `blur(${go * 10}px)` : undefined, transform: `scale(${1.05 - 0.05 * land + 0.03 * go})`}}>
      <div style={{position: 'absolute', inset: 0, opacity: 0.85 * (1 - ease(k, 0, 16)), background: 'radial-gradient(ellipse 60% 42% at 50% 52%, rgba(1,184,230,.55), rgba(1,184,230,0) 70%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 360, textAlign: 'center', fontFamily: MONO, fontWeight: 500, fontSize: 22, letterSpacing: 9, textIndent: 9, color: C.cyan, opacity: ease(k, 3, 12)}}>AN INTERPRETER HUB SHORT</div>
      <div style={{...name, color: C.ink, filter: `blur(${(1 - land) * 12}px)`, textShadow: '0 0 80px rgba(120,200,255,.22)'}}>
        Between <span style={{...italic, color: C.cyan, textShadow: '0 0 70px rgba(1,184,230,.5)'}}>assignments</span>
      </div>
      {glint > 0 && glint < 1 ? (
        <div style={{...name, color: '#fff', textShadow: '0 0 24px rgba(255,255,255,.95), 0 0 70px rgba(150,220,255,.85)', WebkitMaskImage: band, maskImage: band}}>
          Between <span style={italic}>assignments</span>
        </div>
      ) : null}
    </div>
  );
};

// The ER (round 20): the pager cuts to the app's own campus at night, at the hospital's ER court, filmed from the
// campus's page (film-campus.cjs --shot=er, frame for frame: public/between/er). Over it, the campus's own kind of
// things: its card, Dr. Smiley's badge hanging over the ER the way the campus's badges hang on its roofs, and the
// two lines as speech bubbles, a sim's way of saying who speaks: the mother's from where she waits by the glass, and
// YOURS, the interpreter's, with the end card's tick. He smiles as you get it right. On the name's hit his badge flies
// across and becomes the sign-off's ring (Logo).
const erFrame = (n: number) => staticFile(`between/court/e${String(n).padStart(4, '0')}.jpg`);
const swoopFrame = (n: number) => staticFile(`between/swoop/s${String(n).padStart(4, '0')}.jpg`);
const ER_BADGE = 0.4;                                    // his badge, as a share of the sign-off's ring
const erBadge = (n: number): [number, number] => {      // the middle of his badge in film frame n
  const p = erSee(n, ER.over);
  return p ? [p[0], p[1] - 30 - (SIGN.ring * ER_BADGE) / 2] : [960, 300];
};
const erFace = (f: number) => signFace(Math.max(0, f - (ER.tick - 20)));      // at rest, then a blink and the smile, finished on the tick
const ringMask = (w: number): React.CSSProperties => ({position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 210deg, #FF8FC0, #FFFFFF, #6FE0F9, #01B8E6, #B79CFF, #FF8FC0)',
  WebkitMaskImage: `radial-gradient(farthest-side, transparent calc(100% - ${w}px), #000 calc(100% - ${w - 1}px))`, maskImage: `radial-gradient(farthest-side, transparent calc(100% - ${w}px), #000 calc(100% - ${w - 1}px))`});
// His ring as the sign-off draws it, SIGN.ring across, whatever size it is shown at: the badge is this, made smaller.
const SignRing: React.FC<{face: {frame: number; brows: number[]}; rise?: number}> = ({face, rise = 1}) => {
  const R = SIGN.ring;
  return (
    <>
      <div style={{...ringMask(10), filter: 'blur(14px)', opacity: 0.9}} />
      <div style={{position: 'absolute', inset: 4, borderRadius: '50%', overflow: 'hidden', background: 'radial-gradient(circle at 50% 38%, #1F4FA0 0%, #0C1A4A 46%, #060A22 100%)'}}>
        <div style={{position: 'absolute', left: (R - 8) / 2 - SIGN.look[0] * SIGN.scale, top: (R - 8) / 2 - SIGN.look[1] * SIGN.scale + (1 - rise) * R * 0.9, width: SM.w, height: SM.h, transform: `scale(${SIGN.scale})`, transformOrigin: '0 0'}}>
          <Portrait frame={face.frame} brows={face.brows} />
        </div>
      </div>
      <div style={ringMask(4)} />
    </>
  );
};
// A line in two, after its first comma, with the word that matters in its colour.
const twoLines = (text: string, mark: string, colour: string) => {
  const cut = text.indexOf(', ') + 1, lines = [text.slice(0, cut), text.slice(cut + 1)];
  return lines.map((l, i) => {
    const at = l.indexOf(mark);
    return <div key={i}>{at < 0 ? l : <>{l.slice(0, at)}<span style={{color: colour}}>{mark}</span>{l.slice(at + mark.length)}</>}</div>;
  });
};
const Bubble: React.FC<{line: {at: number; who: string; text: string; mark: string}; f: number; yours?: boolean; place: React.CSSProperties}> = ({line, f, yours, place}) => {
  if (f < line.at) return null;
  const pop = sp(f, line.at, 11, 210, 0.6), tick = yours ? sp(f, ER.tick, 10, 230, 0.6) : 0;
  const edge = yours ? 'rgba(94,234,212,.7)' : 'rgba(255,214,160,.4)', fill = yours ? 'rgba(6,30,36,.92)' : 'rgba(12,12,32,.9)';
  return (
    <div style={{position: 'absolute', ...place, opacity: Math.min(1, pop * 1.5), transform: `scale(${0.55 + 0.45 * pop})`, transformOrigin: yours ? '100% 100%' : '0 100%'}}>
      <div style={{position: 'relative', padding: '18px 34px 24px', borderRadius: 30, background: fill, border: `2px solid ${edge}`, boxShadow: `0 16px 50px rgba(0,0,0,.55)${yours ? `, 0 0 ${40 * tick}px rgba(94,234,212,${0.35 * Math.min(1, tick)})` : ''}`}}>
        <div style={{fontFamily: MONO, fontWeight: 500, fontSize: 20, letterSpacing: 6, textTransform: 'uppercase', color: yours ? C.mint : 'rgba(255,214,160,.9)'}}>{line.who}</div>
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 18, marginTop: 6}}>
          <div style={{...(yours ? {fontFamily: SERIF, fontWeight: 400, fontVariationSettings: "'opsz' 72"} : VOICE), fontSize: 54, lineHeight: 1.18, color: C.ink, whiteSpace: 'nowrap'}}>
            {twoLines(line.text, line.mark, yours ? C.mint : C.amber)}
          </div>
          {yours ? (
            <div style={{flex: 'none', width: 50, height: 50, marginBottom: 8, borderRadius: 12, background: `rgba(94,234,212,${0.2 + 0.7 * Math.min(1, tick)})`, border: `3px solid ${C.mint}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.6 + 0.4 * Math.min(1.12, tick)})`, opacity: Math.min(1, tick * 2)}}>
              <svg width="32" height="32" viewBox="0 0 20 20"><path d="M4 10.5 L8.4 14.6 L16 5.8" fill="none" stroke="#06221E" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.min(1, tick))} /></svg>
            </div>
          ) : null}
        </div>
        <div style={{position: 'absolute', [yours ? 'right' : 'left']: 46, bottom: -12, width: 24, height: 24, background: fill, borderRight: `2px solid ${edge}`, borderBottom: `2px solid ${edge}`, transform: 'rotate(45deg)'}} />
      </div>
    </div>
  );
};
// The film look over the swoop and the court (round 21, "more cinematic"): the picture a little richer, a miniature's
// focus (sharp across the middle where the street and the court are, soft above and below, the way a tilted lens sees a
// model town), the lights glowing (a blurred copy of only the brightest of it, added on), the edges darker; and the
// widescreen bars, the film's own (Bars), closing in on the cut and kept over the name. In the street the focus is on
// the ambulance and what is behind it is soft, the skybridge with it (its lettering is the real building's name, and the
// video never lets it be read); the focus moves up to the court only at the end of the climb, finishing just after the
// court film takes over, where the skybridge is edge-on (in the 1080p swoop its letters face the camera until then).
const FOCUS = {street: [450, 560, 820, 1000], court: [130, 356, 670, 940]};      // soft above the first, sharp from the second to the third, soft below the last
const focusAt = (i: number) => { const x = ramp(i, ER.swoop - 28, ER.swoop + 12); return FOCUS.street.map((v, k) => lerp(v, FOCUS.court[k], x * x * (3 - 2 * x))); };
// The walkway's side (ER.walkway) in the swoop's last frames, where Kling drew it with the campus's lettering (the court
// film has its letters painted out: film-campus.cjs): where it is, how strongly to soften it, and how far round it (the
// swoop only follows the camera's move closely, so well round it). Before frame 88 the top of the picture is soft anyway
// (FOCUS); after the join it lets go over 3 frames.
// Only the stretch of it left of the cherry tree (0.1 to 0.6 of its length, west to east), where the letters show: the
// tree in front of the rest keeps its own focus.
const WALK_SHOWN = [0.1, 0.6];
const walkwayAt = (i: number) => {
  if (i < 88 || i >= ER.swoop + 3) return null;
  const [a, b, c, d] = ER.walkway, at = (p: number[], r: number[], x: number) => p.map((v, k) => lerp(v, r[k], x)), [s0, s1] = WALK_SHOWN;
  const part = [at(a, b, s0), at(a, b, s1), at(d, c, s1), at(d, c, s0)];
  const q = part.map((p) => (i < ER.swoop ? orbitSee(ER.start - ER.pace * (ER.swoop - i), p) : erSee(i - ER.swoop, p)));
  if (q.some((x) => !x)) return null;
  return {q: q as [number, number][], strength: 1 - ramp(i, ER.swoop, ER.swoop + 3), round: lerp(26, 8, ramp(i, 100, 116))};
};
// A convex outline pushed out by e pixels on every side.
const grow = (q: [number, number][], e: number) => {
  const cx = q.reduce((s, p) => s + p[0], 0) / q.length, cy = q.reduce((s, p) => s + p[1], 0) / q.length;
  const out = (p: [number, number], r: [number, number]) => { const dx = r[0] - p[0], dy = r[1] - p[1], l = Math.hypot(dx, dy) || 1; let nx = dy / l, ny = -dx / l;
    if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0){ nx = -nx; ny = -ny; } return [nx, ny]; };
  return q.map((p, k) => { const n1 = out(q[(k + q.length - 1) % q.length], p), n2 = out(p, q[(k + 1) % q.length]), m = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [p[0] + (e * (n1[0] + n2[0])) / m, p[1] + (e * (n1[1] + n2[1])) / m]; });
};
const Film: React.FC<{src: string; i: number}> = ({src, i}) => {
  const at: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: W, height: H};
  const [a, b, c, d] = focusAt(i), TILT = `linear-gradient(to bottom, #000 ${a}px, transparent ${b}px, transparent ${c}px, #000 ${d}px)`;
  const walk = walkwayAt(i), soft = 'contrast(1.07) saturate(1.16) blur(9px)';
  return (
    <>
      <Img src={src} style={{...at, filter: 'contrast(1.07) saturate(1.16)'}} />
      <Img src={src} style={{...at, filter: 'contrast(1.07) saturate(1.16) blur(7px)', WebkitMaskImage: TILT, maskImage: TILT}} />
      {walk ? [[walk.round + 12, 0.35], [walk.round + 6, 0.6], [walk.round, 1]].map(([e, o]) => (
        <Img key={e} src={src} style={{...at, filter: soft, opacity: o * walk.strength, clipPath: `polygon(${grow(walk.q, e).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`}} />
      )) : null}
      <Img src={src} style={{...at, filter: 'brightness(0.8) contrast(5) saturate(1.3) blur(16px)', mixBlendMode: 'screen', opacity: 0.4}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 85% 80% at 50% 45%, rgba(3,3,13,0) 55%, rgba(3,3,13,.5) 100%)'}} />
    </>
  );
};
const HEARD_AT = {left: 1214, top: 176}, TRUTH_AT = {right: 64, top: 650};      // the mother's, top right over the roofs; yours, low right over the street
const ErShot: React.FC<{f: number}> = ({f}) => {
  if (f < T.ed || f >= T.done + 6) return null;
  const i = Math.max(0, Math.round(f - T.ed)), swoop = i < ER.swoop, n = Math.min(ER.frames - 1, Math.max(0, i - ER.swoop));
  const gone = ease(f, T.done, T.done + 6), card = ease(f, T.ed + 4, T.ed + 16);
  const [bx, by] = erBadge(n), pop = sp(f, ER.badge, 10, 190, 0.7), size = SIGN.ring * ER_BADGE;
  const mother = erSee(n, ER.mother), from = [HEARD_AT.left + 58, HEARD_AT.top + 214], draw = ease(f, ER.heard.at + 4, ER.heard.at + 14);
  return (
    <AbsoluteFill style={{opacity: 1 - gone}}>
      <Film src={swoop ? swoopFrame(i) : erFrame(n)} i={i} />
      <Bars bars={eio(f, T.ed, T.ed + 8)} />
      {mother && f >= ER.heard.at ? (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
          <line x1={from[0]} y1={from[1]} x2={lerp(from[0], mother[0], draw)} y2={lerp(from[1], mother[1] - 16, draw)} stroke="rgba(255,214,160,.75)" strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" />
          <circle cx={mother[0]} cy={mother[1] - 16} r={9 * draw} fill="none" stroke="rgba(255,214,160,.9)" strokeWidth={3} />
        </svg>
      ) : null}
      {f >= ER.badge && f < T.done ? (
        <div style={{position: 'absolute', left: bx - SIGN.ring / 2, top: by - SIGN.ring / 2, width: SIGN.ring, height: SIGN.ring, transform: `scale(${ER_BADGE * pop})`, opacity: Math.min(1, pop * 2)}}>
          <SignRing face={erFace(f)} />
          <div style={{position: 'absolute', left: SIGN.ring / 2 - 24, top: SIGN.ring - 6, width: 48, height: 48, background: '#9FD8F0', clipPath: 'polygon(0 0, 100% 0, 50% 100%)'}} />
        </div>
      ) : null}
      <Bubble line={ER.heard} f={f} place={HEARD_AT} />
      <Bubble line={ER.truth} f={f} yours place={TRUTH_AT} />
      <div style={{position: 'absolute', left: 64, top: 17, opacity: card, transform: `translateY(${(1 - card) * -24}px)`}}>
        <div style={{padding: '14px 24px 16px 22px', borderRadius: 16, border: '1.5px solid rgba(190,200,230,.2)', background: 'rgba(10,10,28,.86)', backdropFilter: 'blur(22px)'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 26, fontFamily: MONO, fontWeight: 500, whiteSpace: 'pre'}}>
            <span style={{fontSize: 15, letterSpacing: 3.4, color: C.faint}}>YOUR CAMPUS</span>
            <span style={{display: 'flex', alignItems: 'center', gap: 9, fontSize: 14, letterSpacing: 2, color: 'rgba(255,170,170,.92)'}}>
              <span style={{width: 10, height: 10, borderRadius: 5, background: C.red, opacity: 0.45 + 0.55 * Math.abs(Math.cos((f - T.ed) * 0.32))}} />INTERPRETER NEEDED
            </span>
          </div>
          <div style={{marginTop: 6, fontFamily: SANS, fontWeight: 800, fontSize: 44, lineHeight: '48px', letterSpacing: 0.6, color: C.ink, textTransform: 'uppercase'}}>Emergency Department</div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 56, bottom: 24, padding: '4px 10px 5px', borderRadius: 7, background: 'rgba(6,6,16,.62)', fontFamily: MONO, fontSize: 15, letterSpacing: 0.3, color: 'rgba(226,230,242,.84)', opacity: card}}>Map © OpenStreetMap contributors</div>
    </AbsoluteFill>
  );
};

// Dr. Smiley's portrait as the app builds it (and as the stage paints it, SM in between/stage.ts): his head and
// shoulders, one drawn face of the strip over them, then each brow, lifted and turned about its own middle.
const Portrait: React.FC<{frame: number; brows: number[]}> = ({frame, brows}) => {
  const [fx, fy, fw, fh] = SM.face, [lx, ly, lw, lh] = SM.browL, [rx, ry, rw, rh] = SM.browR;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: SM.w, height: SM.h}}>
      <Img src={staticFile('between/smiley/base.webp')} style={{position: 'absolute', left: 0, top: 0, width: SM.w, height: SM.h}} />
      <div style={{position: 'absolute', left: fx, top: fy, width: fw, height: fh, overflow: 'hidden'}}>
        <Img src={staticFile('between/smiley/face.webp')} style={{position: 'absolute', left: -frame * fw, top: 0, height: fh, maxWidth: 'none'}} />
      </div>
      <Img src={staticFile('between/smiley/brow-l.webp')} style={{position: 'absolute', left: lx, top: ly + brows[0], width: lw, height: lh, transform: `rotate(${brows[1]}deg)`}} />
      <Img src={staticFile('between/smiley/brow-r.webp')} style={{position: 'absolute', left: rx, top: ry + brows[2], width: rw, height: rh, transform: `rotate(${brows[3]}deg)`}} />
    </div>
  );
};

// The very end: Dr. Smiley and the name side by side (round 18: he signs off). Since round 20 his ring is the badge he
// wore over the ER: on the name's hit it flies across and grows into place, still smiling (his own drawn faces), the
// name lands beside him and a light crosses it; then everything goes to black with the last chord.
const SIGN = {x: 184, ring: 380, gap: 60, top: 384, sub: 634, size: 190, scale: 0.8, look: [240, 275]};      // the lockup, centred: ring, then the name (1,111 wide at this size)
const Logo: React.FC<{f: number}> = ({f}) => {
  if (f < T.done || f >= T.end) return null;
  const k = f - T.done, land = ease(k, 0, 12), out = ease(f, T.out, T.end - 4);
  const glint = ramp(k, 8, 38), across = lerp(-6, 106, glint);
  const band = `linear-gradient(100deg, transparent ${across - 8}%, #000 ${across}%, transparent ${across + 8}%)`;
  const left = SIGN.x + SIGN.ring + SIGN.gap;
  const name: React.CSSProperties = {position: 'absolute', left, top: SIGN.top, whiteSpace: 'nowrap', fontFamily: SERIF, fontWeight: 400, fontVariationSettings: DISPLAY, fontSize: SIGN.size, letterSpacing: lerp(5, -2.4, land), lineHeight: 1.1};
  const hub: React.CSSProperties = {fontStyle: 'italic', fontVariationSettings: DISPLAY + ", 'WONK' 1"};
  const R = SIGN.ring, fly = sp(f, T.done, 13, 150), [bx, by] = erBadge(ER.frames - 1);
  const cx = lerp(bx, SIGN.x + R / 2, fly), cy = lerp(by, 540, fly), grow = lerp(ER_BADGE, 1, fly);
  return (
    <>
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out, transform: `scale(${1.04 - 0.04 * land})`}}>
      <div style={{position: 'absolute', inset: 0, opacity: 0.8 * (1 - ease(k, 0, 18)), background: 'radial-gradient(ellipse 58% 40% at 50% 50%, rgba(1,184,230,.5), rgba(1,184,230,0) 70%)'}} />
      <div style={{...name, color: C.ink, filter: `blur(${(1 - land) * 14}px)`, textShadow: '0 0 80px rgba(120,200,255,.22)'}}>
        Interpreter <span style={{...hub, color: C.cyan, textShadow: '0 0 70px rgba(1,184,230,.5)'}}>Hub</span>
      </div>
      {glint > 0 && glint < 1 ? (
        <div style={{...name, color: '#fff', textShadow: '0 0 24px rgba(255,255,255,.95), 0 0 70px rgba(150,220,255,.85)', WebkitMaskImage: band, maskImage: band}}>
          Interpreter <span style={hub}>Hub</span>
        </div>
      ) : null}
      <div style={{position: 'absolute', left: left + 6, top: SIGN.sub, fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: 11, color: C.soft, whiteSpace: 'nowrap', opacity: ease(k, 10, 24)}}>SPANISH · ENGLISH · MEDICAL INTERPRETING</div>
    </div>
    {/* outside the lockup's settle, so it leaves from exactly where the badge was */}
    <div style={{position: 'absolute', left: cx - R / 2, top: cy - R / 2, width: R, height: R, opacity: 1 - out, transform: `scale(${grow})`}}>
      <SignRing face={signFace(24 + k)} />
    </div>
    </>
  );
};

const Video: React.FC<{cut: Cut}> = ({cut}) => {
  const g = useCurrentFrame();
  const f = cut.long(g);
  const lit = f < T.through ? roomAt(f).flood * (1 - ramp(f, T.through - 6, T.through + 40)) : f < T.tunnel ? 1 - ramp(f, T.through - 6, T.through + 40) : 0;
  const busy = ramp(f, T.real - 6, T.real + 6) * (1 - ramp(f, T.black - 2, T.black));
  const bars = barsAt(f);
  // a knock moves the picture (stage.ts samples it that far off), so the words that are part of the picture go with it
  const shot = shotAt(f).post, [kx, ky] = shot.shake;
  const wash = ramp(shot.flash, 0.3, 0.85);                          // a flash that takes the picture takes the caption with it
  // the 60-second cut's punch-ins and its push in before "No." (round 16): the picture and the words in it, not the clock or the captions
  const z = cut.tease > 0 ? zoom60(g) : 1;
  const close = cut.tease > 0 && g >= PUSH60.from && g < PUSH60.to ? eio(g, PUSH60.from, PUSH60.to - 2) : 0;      // and the edges closing in as it goes
  const tock = close > 0 ? TICKS60.filter((t) => t <= g).pop() ?? 0 : 0, throb = close > 0 && tock >= PUSH60.from ? Math.exp(-(g - tock) / 4) : 0;
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      {/* The sound is made by between/sound.ts from the same timeline: `npm run between:sound` writes this file (between:sound60 the short cut's). */}
      <Audio src={staticFile(cut.id === 'long' ? 'between/sound.wav' : 'between/sound60.wav')} />
      <AbsoluteFill style={{transform: z !== 1 ? `scale(${z})` : undefined, transformOrigin: z !== 1 && g >= LOW60.from && g < LOW60.to ? '50% 100%' : undefined}}>
      <Picture g={g} cut={cut} />
      <Terminal f={f} />
      <AbsoluteFill style={{transform: kx || ky ? `translate(${-kx}px, ${-ky}px)` : undefined}}>
        <List f={f} lit={lit} />
        <Lockup i={0} f={f} />
        <Lockup i={1} f={f} />
        <GlassWords f={f} />
        <RingWords f={f} />
        <No f={f} />
        {f >= T.real - 10 && f < T.face ? <BodyWords f={f} cut={cut} /> : null}
        {f >= T.face && f < T.brain ? <FaceWords f={f} /> : null}
        {f >= T.brain && f < T.campus ? <BrainWords f={f} /> : null}
        {f >= T.campus && f < T.fly ? <CampusWords f={f} /> : null}
      </AbsoluteFill>
      </AbsoluteFill>
      {close > 0 ? <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 72% 68% at 50% 50%, rgba(4,2,16,0) ${lerp(70, 38, close)}%, rgba(4,2,16,${0.5 * close + 0.16 * throb * close}) 100%)`}} /> : null}
      <Bars bars={bars} />
      <Ground f={f} />
      <Pager f={f} />
      <Clock f={f} g={g} cut={cut} lit={lit} busy={busy} bars={bars} />
      <Caption g={g} cut={cut} lit={lit} busy={busy} bars={bars} wash={wash} />
      <EndCard f={f} />
      <ErShot f={f} />
      <Logo f={f} />
      <Bars bars={f >= T.done ? 1 : 0} />
      <Title g={g} cut={cut} />
    </AbsoluteFill>
  );
};
// The long cut, and the 60-second one.
export const BETWEEN_FRAMES = LONG.frames;
export const BETWEEN60_FRAMES = SHORT.frames;
export const BetweenAssignments: React.FC = () => <Video cut={LONG} />;
export const BetweenAssignments60: React.FC = () => <Video cut={SHORT} />;
export {FPS};
