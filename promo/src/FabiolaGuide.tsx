import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Loop, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
// Made by `python3 fabiola-guide/voice.py`: how long each line is and when its speech starts and ends.
import voice from '../public/fabiola/voice.json';

/* "The Hub, explained by Fabiola": promo/fabiola-guide/SCRIPT.md. Tall (1080 x 1920), 30 fps.
   It speaks the look of the app's own promo (media/hub-promo.mp4): a dark navy stage with cyan and
   magenta glow, a white line over a cyan-boxed line for every feature, one piece of a screen pulled
   forward as a glowing card, music and small effects. It opens cold, like the Hub's tour film (one word, intoxicado,
   and what it costs), and ends on credits. Her clips are made by Kling; every screen is the app itself
   (fabiola-guide/film.cjs). Dr. Smiley is her co-star: a Kling scene of him opens most chapters, and he
   lives in a porthole in the corner between them. Those scenes and the hero shots (the body coming apart,
   the brain, the campus at night) are Kling clips grown from the app's own pictures, so they show the idea
   of a feature and not its exact screen. Three flythroughs are cut from the tour film itself. The timeline is worked out from the voice: a line is as long as it takes to say. */

export const FAB_FPS = 30;
const V = voice as Record<string, {secs: number; from: number; to: number}>;
const C = {void: '#050818', navy: '#0B1238', cyan: '#19D3F3', magenta: '#FF3D9A', ink: '#0A1030'};
const FONT = 'Inter, system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, monospace';
const SERIF = 'Fraunces, Georgia, serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => interpolate(f, [a, b], [from, to], {...clamp, easing: Easing.bezier(0.22, 1, 0.36, 1)});
const file = (p: string) => staticFile('fabiola/' + p);
const pad = (n: number) => String(n).padStart(2, '0');

// A shot: the two lines over it, then what is shown. A still is a piece of a filmed screen (top and
// height in the phone's own 393 x 759 points); a film is frames played through.
type Pic = {img: string; y: number; h: number} | null;
// A shot may play over a clip that fills the frame (`bg`): a Kling clip grown from one of the app's own
// pictures, or a piece of the Hub's tour film (fabiola-guide/hero.sh). Shots in a row with the same clip share it.
type Shot = {a: string; b: string; pic: Pic; bg?: keyof typeof BG};
type Seg = {id: string; chapter?: [string, string]; shots?: Shot[]};
// Each clip: its length, where in it to start, and whether it is Dr. Smiley himself (then the corner one steps out).
const BG = {
  smiley: {secs: 5, skip: 0.3, dr: true}, mag: {secs: 5, skip: 0.5, dr: true}, idea: {secs: 5, skip: 0.5, dr: true},
  cap: {secs: 5, skip: 0.4, dr: true}, heart: {secs: 5, skip: 0.4, dr: true}, phone: {secs: 5, skip: 0.4, dr: true},
  body: {secs: 5, skip: 0, dr: false}, brain: {secs: 5, skip: 1, dr: false}, campus: {secs: 5, skip: 0, dr: false}, wall: {secs: 1.6, skip: 0, dr: false},
} as const;
const still = (img: string, y: number, h: number): Pic => ({img, y, h});
const PLAN: Seg[] = [
  {id: 'f0', chapter: ['Interpreter Hub.', 'The Full Tour.']},
  {id: 'f1', chapter: ['Find', 'The Right Word.']},
  {id: 'a1a', shots: [
    {a: "Dr. Smiley's On The Case.", b: 'Find Any Term.', pic: null, bg: 'mag'},
    {a: 'One Glossary.', b: 'Every Specialty.', pic: still('domains', 44, 520)},
    {a: 'Hear Every Term.', b: 'In Both Languages.', pic: still('terms', 44, 540)},
    {a: 'Search It.', b: 'No Accents Needed.', pic: still('search', 44, 560)}]},
  {id: 'a1b', shots: [
    {a: 'Not There Yet?', b: 'Look It Up.', pic: still('terms2', 150, 520)},
    {a: 'Glossary First.', b: 'AI Second.', pic: still('translate2', 250, 480)}]},
  {id: 'f2', chapter: ['Not Sure?', 'Ask Dr. Smiley.']},
  {id: 'a2a', shots: [
    {a: 'Meet Dr. Smiley.', b: 'He Knows Our Terms.', pic: null, bg: 'smiley'},
    {a: 'He Answers.', b: 'And Shows His Sources.', pic: still('ask', 46, 440), bg: 'smiley'}]},
  {id: 'f3', chapter: ['New Doctor?', 'Doctor Prep.']},
  {id: 'a3a', shots: [
    {a: 'Bright Idea:', b: 'Prep Before You Go.', pic: null, bg: 'idea'},
    {a: 'Know The Doctor.', b: 'Before You Walk In.', pic: still('doctor', 60, 560)},
    {a: 'Their Likely Terms.', b: "Your Team's Tips.", pic: still('doctor2', 60, 560)}]},
  {id: 'f4', chapter: ['Sometimes You', 'Need To See It.']},
  {id: 'a4a', shots: [
    {a: 'Every Part, In 3D.', b: 'Layer By Layer.', pic: null, bg: 'body'},
    {a: 'Heart.', b: 'Corazón.', pic: still('body2', 440, 242), bg: 'body'},
    {a: "Dr. Smiley's Favorite:", b: 'El Corazón.', pic: null, bg: 'heart'}]},
  {id: 'a4b', shots: [
    {a: 'Blank Forms.', b: 'Ready To Read.', pic: still('documents', 120, 320)},
    {a: 'Mini Classes.', b: 'Slide By Slide.', pic: still('class2', 60, 560)}]},
  {id: 'f5', chapter: ['Keep Your', 'Skills Sharp.']},
  {id: 'a5a', shots: [
    {a: 'Daily Drill.', b: 'Three Rounds A Day.', pic: still('drill', 400, 350)},
    {a: 'Every Term You Know', b: 'Lights Up.', pic: null, bg: 'brain'}]},
  {id: 'a5b', shots: [
    {a: '101 False Friends.', b: 'Flagged.', pic: still('falsefriends', 390, 350), bg: 'wall'},
    {a: '45 Sound-Alikes.', b: 'By Ear.', pic: still('soundalikes', 44, 480)},
    {a: 'Dichos.', b: 'Say What They Mean.', pic: still('dichos', 44, 480)},
    {a: 'Memory Trainer.', b: 'For Consecutive.', pic: still('memory', 60, 330)}]},
  {id: 'a5c', shots: [
    {a: 'Studying For CoreCHI?', b: '145 Practice Questions.', pic: null, bg: 'cap'},
    {a: 'Know What', b: 'To Study Next.', pic: still('practice', 44, 300)},
    {a: 'Your Own Campus.', b: 'Grows As You Learn.', pic: null, bg: 'campus'},
    {a: 'Master It.', b: 'Watch It Light Up.', pic: null, bg: 'campus'}]},
  {id: 'f6', chapter: ['One Hub.', 'One Team.']},
  {id: 'a6a', shots: [
    {a: 'One Team.', b: 'Always In Touch.', pic: null, bg: 'phone'},
    {a: 'Team Chat.', b: 'A Channel Per Region.', pic: still('chat', 0, 270)},
    {a: 'New Training.', b: "As It's Posted.", pic: still('events', 44, 540)}]},
  {id: 'a6b', shots: [{a: 'My Day.', b: 'Your Cases, Your Phone.', pic: still('myday', 44, 580)}]},
  {id: 'f7', chapter: ['One Rule.', 'No Patient Information.']},
];
const MIX = 14;    // frames one part dissolves into the next: the part before keeps running underneath
const mix = (f: number) => interpolate(f, [0, MIX], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
const OPEN = 228;  // the cold open before her hello, in frames
const END = 206;   // the credits, in frames
// Her clips: half a second before the first word to half a second after the last. The app: the line, and a breath.
const cut = (s: Seg) => {
  const v = V[s.id];
  if (s.shots) return {from: 0, len: Math.round((v.secs + 0.2) * FAB_FPS)};
  const a = Math.max(0, v.from - 0.35), b = Math.min(v.secs, v.to + 0.45);
  return {from: Math.round(a * FAB_FPS), len: Math.round((b - a) * FAB_FPS)};
};
const TIMES = PLAN.reduce<{seg: Seg; at: number; from: number; len: number}[]>((all, seg) => {
  const last = all[all.length - 1];
  return [...all, {seg, at: last ? last.at + last.len : OPEN, ...cut(seg)}];
}, []);
export const FAB_FRAMES = TIMES[TIMES.length - 1].at + TIMES[TIMES.length - 1].len + END;
const SHOTS = PLAN.reduce((n, s) => n + (s.shots ? s.shots.length : 0), 0);
// Where every card lands (a pop each) and every cut (a tick), for the effects.
const POPS: number[] = [], CUTS: number[] = [], PULLS: number[] = [], HEROES: number[] = [];
const PULL = 9;   // frames a screen is on before its piece is pulled out of it
TIMES.forEach(({seg, at, len}) => {
  CUTS.push(at);
  if (!seg.shots) return;
  seg.shots.forEach((s, i) => { const t = Math.round(at + (i * len) / seg.shots!.length); POPS.push(t); if (s.pic) PULLS.push(t + PULL); if (s.bg && (i === 0 || seg.shots![i - 1].bg !== s.bg)) HEROES.push(t); });
});

const Fonts = () => (
  <style>{`@font-face{font-family:'Inter';src:url(${staticFile('fonts/inter-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900;}
@font-face{font-family:'Fraunces';font-style:italic;src:url(${staticFile('fonts/fraunces-latin-full-italic.woff2')}) format('woff2');font-weight:100 900;}
@font-face{font-family:'Geist Mono';src:url(${staticFile('fonts/geist-mono-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900;}`}</style>
);

// The stage: a navy void, two lights drifting, a floor of lines running away, dust.
const Stage: React.FC<{f: number}> = ({f}) => {
  const glow = (x: number, y: number, r: number, col: string, sp: number, ph: number) => (
    <div style={{position: 'absolute', left: x + Math.sin(f / sp + ph) * 90, top: y + Math.cos(f / (sp * 1.3) + ph) * 70, width: r, height: r, borderRadius: '50%', background: col, filter: 'blur(140px)'}} />
  );
  return (
    <AbsoluteFill style={{background: `radial-gradient(120% 80% at 50% 38%, ${C.navy} 0%, ${C.void} 70%)`, overflow: 'hidden'}}>
      {glow(-260, 120, 760, 'rgba(25,211,243,0.26)', 60, 0)}
      {glow(620, 760, 700, 'rgba(255,61,154,0.16)', 75, 2)}
      {glow(160, 1300, 760, 'rgba(40,80,255,0.26)', 68, 4)}
      <div style={{position: 'absolute', left: -540, right: -540, bottom: -40, height: 620, transform: 'perspective(700px) rotateX(64deg)', transformOrigin: '50% 100%',
        backgroundImage: 'linear-gradient(rgba(25,211,243,0.32) 2px, transparent 2px), linear-gradient(90deg, rgba(25,211,243,0.32) 2px, transparent 2px)', backgroundSize: '120px 120px', backgroundPosition: `0px ${(f * 3) % 120}px`,
        maskImage: 'linear-gradient(180deg, transparent 0%, #000 70%)', WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 70%)', opacity: 0.55}} />
      {Array.from({length: 26}, (_, i) => {
        const x = (i * 197) % 1080, sp = 0.5 + ((i * 37) % 10) / 9, y = 1920 - ((f * sp * 2.2 + i * 311) % 2000), s = 3 + (i % 4);
        return <div key={i} style={{position: 'absolute', left: x + Math.sin(f / 40 + i) * 18, top: y, width: s, height: s, borderRadius: '50%', background: i % 5 ? C.cyan : C.magenta, opacity: 0.35, boxShadow: `0 0 12px ${i % 5 ? C.cyan : C.magenta}`}} />;
      })}
    </AbsoluteFill>
  );
};

// The two lines: white, then boxed in cyan, each word landing in turn.
const Lines: React.FC<{f: number; a: string; b: string; size?: number; out?: number}> = ({f, a, b, size = 84, out = 1e9}) => {
  const gone = ease(f, out - 7, out, 1, 0);
  const word = (w: string, i: number, at: number) => (
    <span key={i} style={{display: 'inline-block', marginRight: size * 0.24, opacity: ease(f, at + i * 2, at + i * 2 + 7), transform: `translateY(${ease(f, at + i * 2, at + i * 2 + 10, 34, 0)}px)`}}>{w}</span>
  );
  const box = ease(f, 6, 18);
  return (
    <div style={{fontFamily: FONT, fontWeight: 800, letterSpacing: -size * 0.03, lineHeight: 1.08, opacity: gone}}>
      <div style={{fontSize: size, color: '#fff', textShadow: '0 0 34px rgba(25,211,243,0.55)'}}>{a.split(' ').map((w, i) => word(w, i, 1))}</div>
      <div style={{display: 'inline-block', marginTop: 14, padding: `6px ${size * 0.2}px 10px`, fontSize: size * 0.92, color: C.ink, background: C.cyan, borderRadius: 10, boxShadow: '0 0 44px rgba(25,211,243,0.75)',
        clipPath: `inset(0 ${(1 - box) * 100}% 0 0)`, whiteSpace: 'nowrap'}}>{b}</div>
    </div>
  );
};

// The row of dashes that counts the features, like the promo's.
const Dashes: React.FC<{done: number; f: number}> = ({done, f}) => (
  <div style={{position: 'absolute', left: 64, right: 64, top: 96, display: 'flex', gap: 8}}>
    {Array.from({length: SHOTS}, (_, i) => (
      <div key={i} style={{flex: 1, height: 6, borderRadius: 3, background: i < done ? '#fff' : i === done ? C.cyan : 'rgba(255,255,255,0.18)', boxShadow: i === done ? `0 0 16px ${C.cyan}` : 'none', opacity: i === done ? 0.6 + 0.4 * Math.abs(Math.sin(f / 7)) : 1}} />
    ))}
  </div>
);

// Dr. Smiley in a porthole in the corner, alive: one of Kling's clips of him, played there and back.
const Smiley: React.FC<{f: number; pop: number; clip: string; hide: number}> = ({f, pop, clip, hide}) => (
  <div style={{position: 'absolute', left: 36, bottom: 44, width: 236, height: 236, borderRadius: '50%', overflow: 'hidden', transformOrigin: '50% 100%',
    transform: `translateY(${Math.sin(f / 13) * 7 - pop * 30 + hide * 340}px) rotate(${Math.sin(f / 21) * 2.5 + pop * -6}deg) scale(${1 + pop * 0.08})`,
    boxShadow: `0 0 0 5px ${C.cyan}, 0 0 46px rgba(25,211,243,0.8), 0 22px 40px rgba(0,0,0,0.6)`, background: C.navy}}>
    <Loop durationInFrames={300}><OffthreadVideo src={file(`media/loop-${clip}.mp4`)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} /></Loop>
  </div>
);

// A clip filling the frame, slowed or sped so it lasts exactly as long as its shots.
const HeroClip: React.FC<{clip: keyof typeof BG; len: number; dim: number}> = ({clip, len, dim}) => {
  const f = useCurrentFrame();
  const m = BG[clip], rate = Math.max(0.55, Math.min(2.2, ((m.secs - m.skip) * FAB_FPS - 2) / len));
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', opacity: interpolate(f, [0, 12], [0, 1], clamp)}}>
      <OffthreadVideo src={file(`media/hero-${clip}.mp4`)} startFrom={Math.round(m.skip * FAB_FPS)} playbackRate={rate} muted
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, len], [1.0, 1.08], clamp)})`, opacity: 1 - 0.5 * dim, filter: `blur(${dim * 5}px)`}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,24,0.9) 0%, rgba(5,8,24,0.6) 19%, rgba(5,8,24,0) 31%, rgba(5,8,24,0) 80%, rgba(5,8,24,0.8) 100%)'}} />
    </AbsoluteFill>
  );
};

const CARD_W = 900, PHONE_W = 600, PK = PHONE_W / 393, PHONE_TOP = 590;
// One screen swings in as a phone; then its piece is pulled out of the glass toward you and the phone falls back.
const Card: React.FC<{pic: {img: string; y: number; h: number}; lf: number; len: number; side: number}> = ({pic, lf, len, side}) => {
  const inn = spring({frame: lf, fps: FAB_FPS, config: {damping: 14, stiffness: 130, mass: 0.8}});
  const p = spring({frame: lf - PULL, fps: FAB_FPS, config: {damping: 13, stiffness: 120, mass: 0.7}});
  const out = ease(lf, len - 6, len, 1, 0);
  const k = CARD_W / 393, h = pic.h * k, drift = interpolate(lf, [0, len], [0, 12], clamp);
  const endTop = 500 + (1260 - h) / 2, startCy = PHONE_TOP + (pic.y + pic.h / 2) * PK, cy = startCy + (endTop + h / 2 - startCy) * p;
  const sc = (PHONE_W / CARD_W + (1 - PHONE_W / CARD_W) * p) * interpolate(lf, [0, len], [1, 1.04], clamp);
  const ring = Math.max(0, lf - PULL), ringO = Math.max(0, 0.9 - ring / 16);
  return (
    <AbsoluteFill style={{perspective: 1600, opacity: Math.min(1, inn * 1.7) * out}}>
      <div style={{position: 'absolute', left: (1080 - PHONE_W) / 2 - 12, top: PHONE_TOP - 12, width: PHONE_W, height: 759 * PK, borderRadius: 64, overflow: 'hidden', border: '12px solid #0A0E22', boxSizing: 'content-box',
        boxShadow: `0 0 0 3px rgba(25,211,243,${0.9 - 0.6 * p}), 0 0 60px rgba(25,211,243,0.45), 0 60px 120px rgba(0,0,0,0.6)`, transformOrigin: '50% 50%',
        transform: `translateX(${(1 - inn) * side * 420}px) translateY(${p * 70}px) rotateY(${side * (38 - 26 * inn)}deg) rotateZ(${side * (1 - inn) * 6}deg) scale(${1 - 0.1 * p})`, opacity: 1 - 0.68 * p, filter: `blur(${p * 7}px)`}}>
        <Img src={file(pic.img + '.png')} style={{width: PHONE_W, height: 759 * PK}} />
        <div style={{position: 'absolute', left: 0, top: pic.y * PK, width: PHONE_W, height: pic.h * PK, boxShadow: `inset 0 0 0 5px ${C.cyan}, inset 0 0 40px rgba(25,211,243,0.6)`, opacity: ease(lf, 3, PULL) * (1 - p)}} />
      </div>
      <div style={{position: 'absolute', left: 540 - 500, top: cy - 500, width: 1000, height: 1000, borderRadius: '50%', border: `6px solid ${C.cyan}`, transform: `scale(${0.3 + ring / 14})`, opacity: lf >= PULL ? ringO : 0, boxShadow: `0 0 60px ${C.cyan}`}} />
      <div style={{position: 'absolute', left: (1080 - CARD_W) / 2, top: cy - h / 2, width: CARD_W, height: h, borderRadius: 44, overflow: 'hidden', background: '#fff', opacity: lf >= PULL - 1 ? 1 : 0,
        boxShadow: `0 0 0 4px ${C.cyan}, 0 0 ${30 + 60 * p}px rgba(25,211,243,0.75), 0 ${50 * p}px ${120 * p}px rgba(0,0,0,0.65)`,
        transform: `rotateY(${side * (12 - 8 * p) + Math.sin(lf / 26) * 2.2 * side}deg) rotateX(${3 * p}deg) translateY(${Math.sin(lf / 19) * 7 * p}px) scale(${sc})`}}>
        <Img src={file(pic.img + '.png')} style={{position: 'absolute', left: 0, top: -(pic.y + drift * p) * k, width: 393 * k, height: 759 * k}} />
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(${105 + side * 10}deg, transparent 40%, rgba(255,255,255,0.55) 50%, transparent 60%)`, transform: `translateX(${interpolate(lf, [PULL, PULL + 16], [-110, 110], clamp)}%)`}} />
      </div>
    </AbsoluteFill>
  );
};

const App: React.FC<{id: string; len: number; shots: Shot[]; before: number}> = ({id, len, shots, before}) => {
  const f = useCurrentFrame();
  const each = len / shots.length, i = Math.min(shots.length - 1, Math.floor(f / each)), lf = f - i * each, s = shots[i];
  const pop = Math.max(0, 1 - lf / 9);
  // The runs of shots that share a clip.
  const runs: {clip: keyof typeof BG; from: number; n: number}[] = [];
  shots.forEach((x, k) => { if (!x.bg) return; const r = runs[runs.length - 1]; if (r && r.clip === x.bg && r.from + r.n === k) r.n++; else runs.push({clip: x.bg, from: k, n: 1}); });
  const dr = !!s.bg && BG[s.bg].dr && !s.pic;
  return (
    <AbsoluteFill style={{opacity: mix(f)}}>
      <Stage f={f + before * 40} />
      {runs.map((r) => { const a = Math.round(r.from * each), n = Math.round((r.from + r.n) * each) - a + (r.from + r.n === shots.length ? MIX : 0); return (
        <Sequence key={r.from} from={a} durationInFrames={n}><HeroClip clip={r.clip} len={n} dim={s.pic ? ease(lf, PULL - 4, PULL + 10) : 0} /></Sequence>); })}
      <Sequence durationInFrames={len} layout="none"><Audio src={file(`media/${id}.mp3`)} /></Sequence>
      <Dashes done={before + i} f={f} />
      <div style={{position: 'absolute', left: 64, right: 40, top: 150}}><Lines key={i} f={lf} a={s.a} b={s.b} out={each} /></div>
      {s.pic ? <Card key={'c' + i} pic={s.pic} lf={lf} len={each} side={(before + i) % 2 ? -1 : 1} /> : null}
      <Smiley f={f} pop={pop} clip="smiley" hide={dr ? ease(lf, 0, 6) : ease(lf, 0, 10, i > 0 && !!shots[i - 1].bg && BG[shots[i - 1].bg!].dr && !shots[i - 1].pic ? 1 : 0, 0)} />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 220px rgba(0,0,0,0.55)'}} />
    </AbsoluteFill>
  );
};

// Wide-screen bars, for the parts that are a film and not a screen.
const Bars: React.FC<{h?: number}> = ({h = 150}) => (
  <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: h, background: '#000'}} /><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: h, background: '#000'}} /></>
);

// The cold open, before her hello: one word, and what it costs to get it wrong.
const ColdOpen: React.FC = () => {
  const f = useCurrentFrame();
  const A = 84, B = 156, typed = 'intoxicado = intoxicated?', n = Math.max(0, Math.min(typed.length, Math.floor((f - A - 4) / 1.1)));
  const slam = spring({frame: f - (A + 40), fps: FAB_FPS, config: {damping: 11, stiffness: 190, mass: 0.6}});
  return (
    <AbsoluteFill style={{background: '#000', fontFamily: FONT, color: '#fff'}}>
      {f < A ? (
        <AbsoluteFill>
          <OffthreadVideo src={file('media/hero-amb.mp4')} playbackRate={1.5} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, A], [1.12, 1.0], clamp)})`, opacity: ease(f, 0, 14), filter: 'saturate(0.85) contrast(1.08)'}} />
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.85) 86%)'}} />
          <div style={{position: 'absolute', left: 64, top: 210, fontFamily: MONO, fontSize: 30, letterSpacing: 7, color: '#FF5A6E', opacity: ease(f, 6, 16), textShadow: '0 0 18px rgba(255,90,110,0.8)'}}>● EMERGENCY DEPARTMENT</div>
          <div style={{position: 'absolute', left: 64, top: 262, fontFamily: MONO, fontSize: 26, letterSpacing: 6, color: 'rgba(255,255,255,0.7)', opacity: ease(f, 12, 22)}}>2:14 AM · INTERPRETER NEEDED</div>
          <div style={{position: 'absolute', left: 64, right: 64, bottom: 330, opacity: ease(f, 26, 40), transform: `translateY(${ease(f, 26, 44, 30, 0)}px)`}}>
            <div style={{fontFamily: MONO, fontSize: 26, letterSpacing: 7, color: C.cyan, marginBottom: 18}}>THE MOTHER</div>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 92, lineHeight: 1.1, textShadow: '0 4px 40px rgba(0,0,0,0.9)'}}>“Mi hijo está <span style={{color: '#FFC24A'}}>intoxicado</span>.”</div>
          </div>
        </AbsoluteFill>
      ) : f < B ? (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
          <div style={{fontFamily: MONO, fontSize: 50, color: 'rgba(255,255,255,0.85)', opacity: 1 - 0.6 * Math.min(1, slam)}}><span style={{color: C.cyan}}>› </span>{typed.slice(0, n)}<span style={{opacity: f % 12 < 6 ? 1 : 0, color: '#FFC24A'}}>▌</span></div>
          <div style={{marginTop: 60, fontSize: 168, fontWeight: 800, letterSpacing: -6, opacity: Math.min(1, slam * 1.5), transform: `scale(${2.2 - 1.2 * Math.min(1, slam)})`, textShadow: '0 0 60px rgba(25,211,243,0.7)'}}>Poisoned.</div>
          <div style={{marginTop: 22, padding: '6px 30px 12px', fontSize: 92, fontWeight: 800, color: C.ink, background: C.cyan, borderRadius: 12, boxShadow: '0 0 60px rgba(25,211,243,0.8)', clipPath: `inset(0 ${(1 - ease(f, A + 48, A + 58)) * 100}% 0 0)`}}>Not Drunk.</div>
          <AbsoluteFill style={{background: 'radial-gradient(55% 34% at 50% 50%, rgba(25,211,243,0.55), rgba(25,211,243,0))', opacity: Math.max(0, 1 - Math.abs(f - (A + 42)) / 12)}} />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill>
          <Sequence from={B}><OffthreadVideo src={file('media/hero-warp.mp4')} startFrom={24} playbackRate={1.15} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [B, OPEN + MIX], [1.0, 1.42], clamp)})`}} /></Sequence>
          <AbsoluteFill style={{background: 'radial-gradient(60% 40% at 50% 50%, rgba(0,0,0,0.55), rgba(0,0,0,0))'}} />
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 120, lineHeight: 1.05, opacity: ease(f, B + 4, B + 16) * interpolate(f, [OPEN - 6, OPEN + 6], [1, 0], clamp), transform: `scale(${interpolate(f, [B, OPEN + MIX], [0.92, 1.1], clamp)})`, textShadow: '0 0 50px rgba(0,0,0,0.9), 0 0 30px rgba(25,211,243,0.6)'}}>One word<br />changes<br />everything.</div>
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      <Bars />
    </AbsoluteFill>
  );
};

// Her on camera: the shot pushing in, the chapter's two lines under her, a chapter count, dissolving in from the part before.
const Her: React.FC<{id: string; from: number; len: number; chapter?: [string, string]; n: number}> = ({id, from, len, chapter, n}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', opacity: mix(f)}}>
      <OffthreadVideo src={file(`media/${id}.mp4`)} startFrom={from} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, len + MIX], [1.02, 1.11], clamp)})`, transformOrigin: '50% 32%'}} />
      <Sequence durationInFrames={len} layout="none"><Audio src={file(`media/${id}.mp3`)} startFrom={from} /></Sequence>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,24,0.35) 0%, rgba(5,8,24,0) 22%, rgba(5,8,24,0) 52%, rgba(5,8,24,0.86) 100%)'}} />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 0 6px rgba(25,211,243,0.0), inset 0 0 160px rgba(11,18,56,0.7)'}} />
      {chapter ? (
        <div style={{position: 'absolute', left: 64, right: 40, bottom: 210}}>
          {n > 0 && n < 7 ? <div style={{fontFamily: MONO, fontSize: 30, letterSpacing: 8, color: C.cyan, marginBottom: 18, opacity: ease(f, 2, 12), textShadow: `0 0 18px ${C.cyan}`}}>{`PART ${pad(n)} / 06`}</div> : null}
          <Lines f={f - 3} a={chapter[0]} b={chapter[1]} size={n === 0 ? 96 : 88} out={len - 3} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// The credits: the campus at night with fireworks, who was in it, and the name.
const Credit: React.FC<{f: number; at: number; len: number; over: string; name: string; under?: string; children?: React.ReactNode}> = ({f, at, len, over, name, under, children}) => {
  const lf = f - at; if (lf < 0 || lf >= len) return null;
  const o = ease(lf, 0, 10) * ease(lf, len - 8, len, 1, 0);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: o, transform: `translateY(${ease(lf, 0, 16, 40, 0)}px)`, textAlign: 'center'}}>
      {children}
      <div style={{fontFamily: MONO, fontSize: 30, letterSpacing: 12, color: C.cyan, marginTop: children ? 54 : 0, textShadow: `0 0 18px ${C.cyan}`}}>{over}</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 150, lineHeight: 1.05, marginTop: 14, textShadow: '0 0 50px rgba(25,211,243,0.55), 0 6px 40px rgba(0,0,0,0.8)'}}>{name}</div>
      {under ? <div style={{fontFamily: FONT, fontSize: 40, fontWeight: 600, marginTop: 18, color: 'rgba(255,255,255,0.82)'}}>{under}</div> : null}
    </AbsoluteFill>
  );
};
const ring = {width: 460, height: 460, borderRadius: '50%', overflow: 'hidden', boxShadow: `0 0 0 6px ${C.cyan}, 0 0 90px rgba(25,211,243,0.8), 0 30px 80px rgba(0,0,0,0.7)`, background: C.navy} as const;
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const T = 126, inn = spring({frame: f - T - 4, fps: FAB_FPS, config: {damping: 12, stiffness: 110}});
  return (
    <AbsoluteFill style={{background: '#000', fontFamily: FONT, color: '#fff', opacity: mix(f)}}>
      <OffthreadVideo src={file('media/hero-night.mp4')} playbackRate={0.5} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, END], [1.05, 1.22], clamp)})`, opacity: 0.9 * ease(f, 0, 14)}} />
      <AbsoluteFill style={{background: 'radial-gradient(70% 50% at 50% 50%, rgba(5,8,24,0.5), rgba(5,8,24,0.15))'}} />
      <Credit f={f} at={0} len={70} over="FEATURING" name="Dr. Smiley" under="as himself">
        <div style={ring}><Sequence from={0} layout="none"><OffthreadVideo src={file('media/hero-bow.mp4')} playbackRate={2} muted style={{width: '100%', height: '178%', objectFit: 'cover', marginTop: '-45%'}} /></Sequence></div>
      </Credit>
      <Credit f={f} at={70} len={56} over="MADE FOR" name="Our Team" under="HUMC Language Services" />
      {f >= T ? (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
          <Img src={file('icon-512.png')} style={{width: 280, height: 280, borderRadius: 64, transform: `scale(${0.6 + 0.4 * inn}) rotate(${(1 - inn) * -12}deg)`, opacity: Math.min(1, inn * 2), boxShadow: `0 0 0 4px ${C.cyan}, 0 0 90px rgba(25,211,243,0.8)`}} />
          <div style={{fontSize: 104, fontWeight: 800, letterSpacing: -3, marginTop: 60, opacity: ease(f, T + 10, T + 24), textShadow: '0 0 40px rgba(25,211,243,0.6)'}}>Interpreter Hub</div>
          <div style={{marginTop: 26, padding: '8px 22px 12px', fontSize: 46, fontWeight: 800, color: C.ink, background: C.cyan, borderRadius: 10, boxShadow: '0 0 44px rgba(25,211,243,0.75)', clipPath: `inset(0 ${(1 - ease(f, T + 20, T + 36)) * 100}% 0 0)`}}>See You In The Hub.</div>
        </AbsoluteFill>
      ) : null}
      <Bars />
    </AbsoluteFill>
  );
};

// The score, written for this video (fabiola-guide/hero.sh): full under the cold open and the credits,
// and it dips under her whenever she speaks, a third of a second in and out.
const TALK: [number, number][] = TIMES.map(({seg, at, from}) => { const v = V[seg.id]; return [at + Math.round(v.from * FAB_FPS) - from, at + Math.round(v.to * FAB_FPS) - from] as [number, number]; });
const level = (g: number) => {
  let near = 1e9;
  for (const [a, b] of TALK) near = Math.min(near, g < a ? a - g : g > b ? g - b : 0);
  const open = 0.55, under = 0.17, k = Math.min(1, near / 10);
  const body = under + (open - under) * k;
  const edge = g < OPEN ? 0.8 : g >= FAB_FRAMES - END ? 0.85 : body;
  return edge * interpolate(g, [0, 8], [0, 1], clamp) * interpolate(g, [FAB_FRAMES - 14, FAB_FRAMES - 1], [1, 0], clamp);
};
const Music: React.FC = () => <Audio src={file('score.m4a')} volume={level} />;

export const FabiolaGuide: React.FC = () => {
  let before = 0, part = 0;
  return (
    <AbsoluteFill style={{background: C.void}}>
      <Fonts />
      <Sequence durationInFrames={OPEN + MIX}><ColdOpen /></Sequence>
      {TIMES.map(({seg, at, from, len}) => {
        const b = before, n = seg.shots ? 0 : part++;
        if (seg.shots) before += seg.shots.length;
        return (
          <Sequence key={seg.id} from={at} durationInFrames={len + MIX}>
            {seg.shots ? <App id={seg.id} len={len} shots={seg.shots} before={b} /> : <Her id={seg.id} from={from} len={len} chapter={seg.chapter} n={n} />}
          </Sequence>
        );
      })}
      <Sequence from={FAB_FRAMES - END} durationInFrames={END}><EndCard /></Sequence>
      <Music />
      {POPS.map((p) => <Sequence key={'p' + p} from={Math.max(0, p)} durationInFrames={30}><Audio src={file('sfx/pop.wav')} volume={0.32} /></Sequence>)}
      {CUTS.slice(1).map((p) => <Sequence key={'t' + p} from={p} durationInFrames={30}><Audio src={file('sfx/tick.wav')} volume={0.3} /></Sequence>)}
      {PULLS.map((p) => <Sequence key={'s' + p} from={p} durationInFrames={30}><Audio src={file('sfx/snap.wav')} volume={0.4} /></Sequence>)}
      {HEROES.map((p) => <Sequence key={'h' + p} from={p} durationInFrames={40}><Audio src={file('sfx/success.wav')} volume={0.34} /></Sequence>)}
      <Sequence from={FAB_FRAMES - END + 130} durationInFrames={70}><Audio src={file('sfx/chime.wav')} volume={0.4} /></Sequence>
      {[0, 70].map((t) => <Sequence key={'cr' + t} from={FAB_FRAMES - END + t} durationInFrames={40}><Audio src={file('sfx/switch.wav')} volume={0.4} /></Sequence>)}
      <Sequence from={88} durationInFrames={40}><Audio src={file('sfx/counter.wav')} volume={0.35} /></Sequence>
      <Sequence from={124} durationInFrames={40}><Audio src={file('sfx/snap.wav')} volume={0.6} /></Sequence>
      <Sequence from={123} durationInFrames={70}><Audio src={file('sfx/boom.wav')} volume={0.9} /></Sequence>
      <Sequence from={156} durationInFrames={60}><Audio src={file('sfx/fill.wav')} volume={0.4} /></Sequence>
      <Sequence from={OPEN - 2} durationInFrames={40}><Audio src={file('sfx/success.wav')} volume={0.4} /></Sequence>
    </AbsoluteFill>
  );
};
