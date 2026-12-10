import React from 'react';
import {AbsoluteFill, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

// "Smiley vs the clock": the look test, the first 15 seconds of
// smiley-clock/SCRIPT.md. Upright 1080 x 1920, 30 fps. Every word on screen
// is in the script; the Spanish and its meanings are falsefriends/list.js's.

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
if (typeof document !== 'undefined') {
  const wait = delayRender('fonts');
  Promise.all(fonts.map(([family, weight, file]) => {
    const f = new FontFace(family, `url(${staticFile('fonts/' + file + '.woff2')})`, {weight});
    return f.load().then((x) => document.fonts.add(x));
  })).then(() => continueRender(wait), () => continueRender(wait));
}

// The beats, in frames.
const T = {ask: 20, answer: 85, thanks: 150, no: 205, watch: 245, clock: 272, fan: 312, plea: 378, end: 450};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => {
  const t = interpolate(f, [a, b], [0, 1], clamp);
  return from + (to - from) * (1 - Math.pow(1 - t, 3));
};

// Dr. Smiley, drawn exactly as the app draws him (features/smiley-engine.js,
// drSmileyArt): his head, one face frame from the strip, his two brows.
const FACES = ['rest', 'blink1', 'blink2', 'shut', 'wink1', 'wink2', 'wink', 'smile1', 'smile2', 'smile', 'laugh1', 'laugh2', 'laugh', 'laughB', 'lookL', 'lookR', 'love', 'sleep',
  'halfL', 'halfR', 'lookU', 'lookD', 'lookUL', 'lookUR', 'lookDL', 'lookDR', 'surprised', 'sad', 'worried', 'doubt'];
const FW = 151, FH = 111;
const Smiley: React.FC<{face: string; size: number; tilt?: number; lift?: number; brow?: number}> = ({face, size, tilt = 0, lift = 0, brow = 0}) => {
  const i = Math.max(0, FACES.indexOf(face));
  return (
    <svg viewBox="4 4 112 112" width={size} height={size} style={{overflow: 'visible', transform: `translateY(${-lift}px) rotate(${tilt}deg)`, transformOrigin: '50% 90%'}}>
      <image href={staticFile('drsmiley/base.webp')} x="14" y=".8" width="106" height="132.5" preserveAspectRatio="none" />
      <svg x="31.667" y="47.617" width="66.692" height="49.025" viewBox={`0 0 ${FW} ${FH}`} preserveAspectRatio="none">
        <image href={staticFile('drsmiley/face.webp')} x={-FW * i} y="0" width={FW * FACES.length} height={FH} preserveAspectRatio="none" />
      </svg>
      <image href={staticFile('drsmiley/brow-l.webp')} x="33.875" y={39.446 - brow} width="28.708" height="14.354" preserveAspectRatio="none" />
      <image href={staticFile('drsmiley/brow-r.webp')} x="73.625" y={42.758 - brow} width="27.604" height="19.875" preserveAspectRatio="none" />
    </svg>
  );
};

// Which face he wears at a frame: the script's column "Screen".
const seq = (f: number, start: number, frames: string[], hold = 3) => frames[Math.min(frames.length - 1, Math.floor((f - start) / hold))];
function faceAt(f: number): string {
  if (f >= T.fan + 10) return seq(f, T.fan + 10, ['laugh1', 'laugh2', 'laugh', 'laughB', 'laugh', 'laughB', 'laugh', 'laugh2', 'laugh1', 'smile']);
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
  const spent = ease(f, T.fan + 6, T.fan + 40, 0, 20);
  const left = 240 - ticked - spent;
  const tag = interpolate(f, [T.fan + 6, T.fan + 14, T.fan + 100, T.fan + 116], [0, 1, 1, 0], clamp);
  const hit = interpolate(f, [T.fan + 6, T.fan + 12, T.fan + 40], [0, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', right: 56, top: 84, width: 430, transform: `translateY(${(drop - 1) * 320}px) rotate(${(1 - drop) * -8}deg)`}}>
      <div style={{padding: '24px 30px 26px', borderRadius: 30, background: 'rgba(12,18,32,.92)', border: `2px solid ${hit > 0.02 ? C.amber : C.line}`, boxShadow: `0 0 ${50 * hit}px rgba(255,181,71,${0.6 * hit})`}}>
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

export const SmileyClock: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  // The camera moves in on "Watch this." and he makes room for the cards.
  const push = spring({frame: f - T.watch, fps, config: {damping: 14, stiffness: 90}});
  const room = spring({frame: f - T.fan, fps, config: {damping: 18, stiffness: 120}});
  const size = 430 + 150 * push - 250 * room;
  const top = 250 - 40 * push - 110 * room;
  const cx = 540 - 250 * room;
  const breathe = Math.sin(f / 19) * 4;
  const nod = f >= T.no && f < T.no + 20 ? Math.sin(((f - T.no) / 20) * Math.PI * 2) * -3 : 0;
  const tilt = nod + 5 * interpolate(f, [T.watch, T.watch + 8, T.watch + 30, T.watch + 44], [0, 1, 1, 0], clamp) + (f >= T.fan + 10 ? Math.sin((f - T.fan) / 3.2) * 1.6 * interpolate(f, [T.fan + 10, T.fan + 50], [1, 0], clamp) : 0);
  const brow = f >= T.no && f < T.watch ? -0.8 : f >= T.watch && f < T.fan ? 1.6 : 0;

  // The first exchange leaves as he says "Watch this."
  const talkOut = ease(f, T.watch - 4, T.watch + 14);
  const watchOut = ease(f, T.fan - 4, T.fan + 12);
  const glow = 0.35 + 0.35 * push;

  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{background: `radial-gradient(900px 700px at ${cx}px ${top + size / 2}px, rgba(37,46,109,${glow}), transparent 70%), radial-gradient(600px 500px at 80% 100%, rgba(1,184,230,${0.08 + 0.1 * room}), transparent 70%)`}} />

      <div style={{position: 'absolute', left: cx - size / 2, top: top + breathe}}>
        <Smiley face={faceAt(f)} size={size} tilt={tilt} brow={brow} />
      </div>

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
        <div style={{position: 'absolute', left: 0, right: 0, top: 1010, display: 'flex', justifyContent: 'center', opacity: 1 - watchOut, transform: `scale(${1 + 0.25 * watchOut})`}}>
          <Says text="Watch this." start={T.watch + 4} f={f} size={150} />
        </div>
      ) : null}

      {/* The source card becomes four: the first thing he shows off. */}
      {f >= T.fan ? FRIENDS.map((e, i) => {
        const s = spring({frame: f - T.fan - i * 5, fps, config: {damping: 13, stiffness: 120, mass: 0.9}});
        const rot = [-3, 2.5, -1.5, 3][i] * s;
        const x = [-18, 22, -10, 16][i] * s;
        return (
          <div key={e.es} style={{position: 'absolute', left: 104 + x, top: 500 + (i * 286) * s + (1 - s) * 400, opacity: Math.min(1, s * 1.6), transform: `rotate(${rot}deg) scale(${0.7 + 0.3 * s})`, transformOrigin: '50% 0'}}>
            <FriendCard e={e} full={Math.min(1, s)} width={872} />
          </div>
        );
      }) : null}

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
