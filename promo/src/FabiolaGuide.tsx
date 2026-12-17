import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
// Made by `python3 fabiola-guide/voice.py`: how long each line is and when its speech starts and ends.
import voice from '../public/fabiola/voice.json';

/* "The Hub, explained by Fabiola": promo/fabiola-guide/SCRIPT.md. Tall (1080 x 1920), 30 fps.
   Her clips are made by Kling; every app screen is a photograph of the app itself (fabiola-guide/film.cjs).
   The timeline is worked out from the voice: a line is as long as it takes to say. */

export const FAB_FPS = 30;
const V = voice as Record<string, {secs: number; from: number; to: number}>;
const C = {navy: '#252E6D', ink: '#151C2C', soft: '#5B6478', cyan: '#01B8E6', bg: '#F4F6FA'};
const FONT = 'Inter, system-ui, sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => interpolate(f, [a, b], [from, to], {...clamp, easing: Easing.bezier(0.22, 1, 0.36, 1)});
const file = (p: string) => staticFile('fabiola/' + p);

type Shot = [file: string, label: string];
type Seg = {id: string; title?: string; shots?: Shot[]};
// The order of SCRIPT.md. f = Fabiola on camera (title = the chapter's name under her), a = the app.
const PLAN: Seg[] = [
  {id: 'f0'},
  {id: 'f1', title: 'Find the right word'},
  {id: 'a1a', shots: [['domains', 'Glossary'], ['terms', 'Sorted by specialty'], ['search', 'Search']]},
  {id: 'a1b', shots: [['terms2', 'Look up a term'], ['translate2', 'Translate']]},
  {id: 'f2', title: 'Ask Dr. Smiley'},
  {id: 'a2a', shots: [['ask', 'Ask the Hub']]},
  {id: 'f3', title: 'Doctor Prep'},
  {id: 'a3a', shots: [['directory', 'Doctor Directory'], ['doctor', 'Doctor Prep'], ['doctor2', 'Likely terms']]},
  {id: 'f4', title: 'See it'},
  {id: 'a4a', shots: [['body', '3D Body'], ['body2', 'English and Spanish']]},
  {id: 'a4b', shots: [['documents', 'Documents'], ['classes', 'Classes'], ['class2', 'Slide by slide']]},
  {id: 'f5', title: 'Keep your skills sharp'},
  {id: 'a5a', shots: [['drill', 'Daily Drill'], ['review', 'Term Review']]},
  {id: 'a5b', shots: [['falsefriends', 'False Friends'], ['soundalikes', 'Sound-Alikes'], ['dichos', 'Dichos'], ['memory', 'Memory trainer']]},
  {id: 'a5c', shots: [['practice', 'CoreCHI Practice'], ['campus', 'Your campus'], ['campus3d', 'Your campus in 3D']]},
  {id: 'f6', title: 'Your team'},
  {id: 'a6a', shots: [['chat', 'Team Chat'], ['events', 'Training and Events']]},
  {id: 'a6b', shots: [['myday', 'My Day']]},
  {id: 'f7'},
];
const END = 80;   // the end card, in frames
// Her clips: half a second before the first word to half a second after the last. The app: the line, and a breath.
const cut = (s: Seg) => {
  const v = V[s.id];
  if (s.shots) return {from: 0, len: Math.round((v.secs + 0.35) * FAB_FPS)};
  const a = Math.max(0, v.from - 0.45), b = Math.min(v.secs, v.to + 0.55);
  return {from: Math.round(a * FAB_FPS), len: Math.round((b - a) * FAB_FPS)};
};
const TIMES = PLAN.reduce<{seg: Seg; at: number; from: number; len: number}[]>((all, seg) => {
  const last = all[all.length - 1];
  return [...all, {seg, at: last ? last.at + last.len : 0, ...cut(seg)}];
}, []);
export const FAB_FRAMES = TIMES[TIMES.length - 1].at + TIMES[TIMES.length - 1].len + END;

const Fonts = () => <style>{`@font-face{font-family:'Inter';src:url(${staticFile('fonts/inter-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900;}`}</style>;

const Ground: React.FC = () => {
  const f = useCurrentFrame();
  const blob = (x: number, y: number, r: number, col: string, sp: number, ph: number) => (
    <div style={{position: 'absolute', left: x + Math.sin(f / sp + ph) * 60, top: y + Math.cos(f / (sp * 1.3) + ph) * 50, width: r, height: r, borderRadius: '50%', background: col, filter: 'blur(120px)'}} />
  );
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      {blob(-260, -200, 900, 'rgba(1,184,230,0.22)', 70, 0)}
      {blob(520, 700, 820, 'rgba(46,139,208,0.18)', 90, 2)}
      {blob(-200, 1300, 900, 'rgba(37,46,109,0.14)', 80, 4)}
    </AbsoluteFill>
  );
};

const Her: React.FC<{id: string; from: number; len: number; title?: string}> = ({id, from, len, title}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <OffthreadVideo src={file(`media/${id}.mp4`)} startFrom={from} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      <Audio src={file(`media/${id}.mp3`)} startFrom={from} />
      {title ? (
        <>
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(21,28,44,0) 62%, rgba(21,28,44,0.72) 100%)'}} />
          <div style={{position: 'absolute', left: 64, right: 64, bottom: 190, opacity: ease(f, 4, 16) * ease(f, len - 8, len - 1, 1, 0), transform: `translateY(${ease(f, 4, 18, 36, 0)}px)`, fontFamily: FONT, color: '#fff'}}>
            <div style={{width: 96, height: 8, borderRadius: 4, background: C.cyan, marginBottom: 22}} />
            <div style={{fontSize: 84, fontWeight: 800, letterSpacing: -2, lineHeight: 1.04, textShadow: '0 4px 30px rgba(0,0,0,0.45)'}}>{title}</div>
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

const PHONE_W = 880, PHONE_H = Math.round((880 * 2277) / 1179);
const App: React.FC<{id: string; len: number; shots: Shot[]}> = ({id, len, shots}) => {
  const f = useCurrentFrame();
  const each = len / shots.length, X = 12;   // a 12-frame cross between screens
  return (
    <AbsoluteFill>
      <Ground />
      <Audio src={file(`media/${id}.mp3`)} />
      {shots.map(([name, label], i) => {
        const a = i * each, b = a + each, lf = f - a;
        const o = (i === 0 ? ease(f, 0, 8) : ease(f, a - X / 2, a + X / 2)) * (i === shots.length - 1 ? 1 : ease(f, b - X / 2, b + X / 2, 1, 0));
        if (o <= 0) return null;
        const drift = interpolate(lf, [0, each], [1.0, 1.035], clamp), slide = i === 0 ? ease(f, 0, 14, 60, 0) : ease(f, a - X / 2, a + X, 46, 0);
        return (
          <AbsoluteFill key={name} style={{opacity: o}}>
            <div style={{position: 'absolute', left: 0, right: 0, top: 58, textAlign: 'center', fontFamily: FONT, fontSize: 70, fontWeight: 800, letterSpacing: -1.6, color: C.navy, transform: `translateY(${-slide / 3}px)`}}>{label}</div>
            <div style={{position: 'absolute', left: (1080 - PHONE_W) / 2, top: 178, width: PHONE_W, height: PHONE_H, borderRadius: 64, overflow: 'hidden', boxShadow: '0 40px 90px rgba(21,28,44,0.28), 0 0 0 10px #151C2C', transform: `translateY(${slide}px) scale(${drift})`, transformOrigin: '50% 30%', background: '#fff'}}>
              <Img src={file(name + '.png')} style={{width: '100%', height: '100%', display: 'block'}} />
            </div>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `linear-gradient(160deg, ${C.navy}, #151C2C)`, alignItems: 'center', justifyContent: 'center', fontFamily: FONT, color: '#fff', opacity: ease(f, 0, 10)}}>
      <Img src={file('icon-512.png')} style={{width: 260, height: 260, borderRadius: 58, transform: `scale(${ease(f, 0, 22, 0.8, 1)})`, boxShadow: '0 30px 80px rgba(0,0,0,0.4)'}} />
      <div style={{fontSize: 92, fontWeight: 800, letterSpacing: -2.4, marginTop: 56, opacity: ease(f, 8, 22)}}>Interpreter Hub</div>
      <div style={{fontSize: 40, fontWeight: 500, marginTop: 20, color: 'rgba(255,255,255,0.78)', opacity: ease(f, 16, 30)}}>No patient information, ever.</div>
    </AbsoluteFill>
  );
};

export const FabiolaGuide: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Fonts />
    {TIMES.map(({seg, at, from, len}) => (
      <Sequence key={seg.id} from={at} durationInFrames={len}>
        {seg.shots ? <App id={seg.id} len={len} shots={seg.shots} /> : <Her id={seg.id} from={from} len={len} title={seg.title} />}
      </Sequence>
    ))}
    <Sequence from={FAB_FRAMES - END} durationInFrames={END}><EndCard /></Sequence>
  </AbsoluteFill>
);
