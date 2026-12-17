import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Loop, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
// Made by `python3 fabiola-guide/voice.py`: how long each line is and when its speech starts and ends.
import voice from '../public/fabiola/voice.json';

/* "The Hub, explained by Fabiola": promo/fabiola-guide/SCRIPT.md. Tall (1080 x 1920), 30 fps.
   It speaks the look of the app's own promo (media/hub-promo.mp4): a dark navy stage with cyan and
   magenta glow, a white line over a cyan-boxed line for every feature, one piece of a screen pulled
   forward as a glowing card, Dr. Smiley alive in the corner, music and small effects. Her clips are made by Kling;
   every screen is the app itself (fabiola-guide/film.cjs); the four hero shots (Dr. Smiley, the body coming
   apart, the brain, the campus at night) are Kling clips grown from the app's own pictures, so they show
   the idea of the feature and not its exact screen. The timeline is worked out from the voice: a line is as long as it takes to say. */

export const FAB_FPS = 30;
const V = voice as Record<string, {secs: number; from: number; to: number}>;
const C = {void: '#050818', navy: '#0B1238', cyan: '#19D3F3', magenta: '#FF3D9A', ink: '#0A1030'};
const FONT = 'Inter, system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, monospace';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => interpolate(f, [a, b], [from, to], {...clamp, easing: Easing.bezier(0.22, 1, 0.36, 1)});
const file = (p: string) => staticFile('fabiola/' + p);
const pad = (n: number) => String(n).padStart(2, '0');

// A shot: the two lines over it, then what is shown. A still is a piece of a filmed screen (top and
// height in the phone's own 393 x 759 points); a film is frames played through.
type Pic = {img: string; y: number; h: number} | null;
type Shot = {a: string; b: string; pic: Pic};
// A hero is a Kling clip grown from one of the app's own pictures (fabiola-guide/hero.sh): it fills the
// frame from shot `shot` to the end of the line, starting `skip` seconds into the clip.
type Hero = {clip: 'smiley' | 'body' | 'brain' | 'campus'; shot: number; skip?: number};
type Seg = {id: string; chapter?: [string, string]; shots?: Shot[]; hero?: Hero};
const HERO_SECS = 5;
const still = (img: string, y: number, h: number): Pic => ({img, y, h});
const PLAN: Seg[] = [
  {id: 'f0', chapter: ['Interpreter Hub.', 'The Full Tour.']},
  {id: 'f1', chapter: ['Find', 'The Right Word.']},
  {id: 'a1a', shots: [
    {a: 'One Glossary.', b: 'Every Specialty.', pic: still('domains', 44, 520)},
    {a: 'Hear Every Term.', b: 'In Both Languages.', pic: still('terms', 44, 540)},
    {a: 'Search It.', b: 'No Accents Needed.', pic: still('search', 44, 560)}]},
  {id: 'a1b', shots: [
    {a: 'Not There Yet?', b: 'Look It Up.', pic: still('terms2', 150, 520)},
    {a: 'Glossary First.', b: 'AI Second.', pic: still('translate2', 250, 480)}]},
  {id: 'f2', chapter: ['Not Sure?', 'Ask Dr. Smiley.']},
  {id: 'a2a', hero: {clip: 'smiley', shot: 0}, shots: [
    {a: 'Meet Dr. Smiley.', b: 'He Knows Our Terms.', pic: null},
    {a: 'He Answers.', b: 'And Shows His Sources.', pic: still('ask', 46, 440)}]},
  {id: 'f3', chapter: ['New Doctor?', 'Doctor Prep.']},
  {id: 'a3a', shots: [
    {a: 'Every Doctor.', b: 'By Region And Place.', pic: still('directory', 44, 540)},
    {a: 'Know The Doctor.', b: 'Before You Walk In.', pic: still('doctor', 60, 560)},
    {a: 'Their Likely Terms.', b: "Your Team's Tips.", pic: still('doctor2', 60, 560)}]},
  {id: 'f4', chapter: ['Sometimes You', 'Need To See It.']},
  {id: 'a4a', hero: {clip: 'body', shot: 0}, shots: [
    {a: 'Every Part, In 3D.', b: 'Layer By Layer.', pic: null},
    {a: 'Heart.', b: 'Corazón.', pic: still('body2', 440, 242)}]},
  {id: 'a4b', shots: [
    {a: 'Blank Forms.', b: 'Ready To Read.', pic: still('documents', 120, 320)},
    {a: 'Mini Classes.', b: 'Slide By Slide.', pic: still('class2', 60, 560)}]},
  {id: 'f5', chapter: ['Keep Your', 'Skills Sharp.']},
  {id: 'a5a', hero: {clip: 'brain', shot: 1, skip: 1}, shots: [
    {a: 'Daily Drill.', b: 'Three Rounds A Day.', pic: still('drill', 400, 350)},
    {a: 'Every Term You Know', b: 'Lights Up.', pic: null}]},
  {id: 'a5b', shots: [
    {a: '101 False Friends.', b: 'Flagged.', pic: still('falsefriends', 390, 350)},
    {a: '45 Sound-Alikes.', b: 'By Ear.', pic: still('soundalikes', 44, 480)},
    {a: 'Dichos.', b: 'Say What They Mean.', pic: still('dichos', 44, 480)},
    {a: 'Memory Trainer.', b: 'For Consecutive.', pic: still('memory', 60, 330)}]},
  {id: 'a5c', hero: {clip: 'campus', shot: 1}, shots: [
    {a: 'CoreCHI Prep.', b: '145 Questions.', pic: still('practice', 44, 300)},
    {a: 'Your Own Campus.', b: 'Grows As You Learn.', pic: null},
    {a: 'Master It.', b: 'Watch It Light Up.', pic: null}]},
  {id: 'f6', chapter: ['One Hub.', 'One Team.']},
  {id: 'a6a', shots: [
    {a: 'Team Chat.', b: 'A Channel Per Region.', pic: still('chat', 0, 270)},
    {a: 'New Training.', b: "As It's Posted.", pic: still('events', 44, 540)}]},
  {id: 'a6b', shots: [{a: 'My Day.', b: 'Your Cases, Your Phone.', pic: still('myday', 44, 580)}]},
  {id: 'f7', chapter: ['One Rule.', 'No Patient Information.']},
];
const END = 96;   // the end card, in frames
// Her clips: half a second before the first word to half a second after the last. The app: the line, and a breath.
const cut = (s: Seg) => {
  const v = V[s.id];
  if (s.shots) return {from: 0, len: Math.round((v.secs + 0.3) * FAB_FPS)};
  const a = Math.max(0, v.from - 0.45), b = Math.min(v.secs, v.to + 0.55);
  return {from: Math.round(a * FAB_FPS), len: Math.round((b - a) * FAB_FPS)};
};
const TIMES = PLAN.reduce<{seg: Seg; at: number; from: number; len: number}[]>((all, seg) => {
  const last = all[all.length - 1];
  return [...all, {seg, at: last ? last.at + last.len : 0, ...cut(seg)}];
}, []);
export const FAB_FRAMES = TIMES[TIMES.length - 1].at + TIMES[TIMES.length - 1].len + END;
const SHOTS = PLAN.reduce((n, s) => n + (s.shots ? s.shots.length : 0), 0);
// Where every card lands (a pop each) and every cut (a tick), for the effects.
const POPS: number[] = [], CUTS: number[] = [], PULLS: number[] = [], HEROES: number[] = [];
const PULL = 9;   // frames a screen is on before its piece is pulled out of it
TIMES.forEach(({seg, at, len}) => {
  CUTS.push(at);
  if (!seg.shots) return;
  seg.shots.forEach((s, i) => { const t = Math.round(at + (i * len) / seg.shots!.length); POPS.push(t); if (s.pic) PULLS.push(t + PULL); if (seg.hero && seg.hero.shot === i) HEROES.push(t); });
});

const Fonts = () => (
  <style>{`@font-face{font-family:'Inter';src:url(${staticFile('fonts/inter-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900;}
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

// Dr. Smiley in a porthole in the corner, alive: Kling's clip of him waving, played there and back.
const Smiley: React.FC<{f: number; pop: number}> = ({f, pop}) => (
  <div style={{position: 'absolute', left: 36, bottom: 44, width: 236, height: 236, borderRadius: '50%', overflow: 'hidden', transformOrigin: '50% 100%',
    transform: `translateY(${Math.sin(f / 13) * 7 - pop * 30}px) rotate(${Math.sin(f / 21) * 2.5 + pop * -6}deg) scale(${1 + pop * 0.08})`,
    boxShadow: `0 0 0 5px ${C.cyan}, 0 0 46px rgba(25,211,243,0.8), 0 22px 40px rgba(0,0,0,0.6)`, background: C.navy}}>
    <Loop durationInFrames={300}><OffthreadVideo src={file('media/smiley-loop.mp4')} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} /></Loop>
  </div>
);

// A hero: the clip filling the frame, slowed or sped a touch so it lasts exactly as long as the words.
const HeroClip: React.FC<{hero: Hero; len: number; dim: number}> = ({hero, len, dim}) => {
  const f = useCurrentFrame();
  const skip = hero.skip || 0, rate = Math.max(0.6, Math.min(1.3, ((HERO_SECS - skip) * FAB_FPS - 2) / len));
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', opacity: ease(f, 0, 8)}}>
      <OffthreadVideo src={file(`media/hero-${hero.clip}.mp4`)} startFrom={Math.round(skip * FAB_FPS)} playbackRate={rate} muted
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, len], [1.0, 1.08], clamp)})`, opacity: 1 - 0.5 * dim, filter: `blur(${dim * 5}px)`}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,24,0.88) 0%, rgba(5,8,24,0.55) 20%, rgba(5,8,24,0) 34%, rgba(5,8,24,0) 78%, rgba(5,8,24,0.8) 100%)'}} />
      <AbsoluteFill style={{background: C.cyan, mixBlendMode: 'screen', opacity: Math.max(0, 0.6 - f / 10)}} />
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

const App: React.FC<{id: string; len: number; shots: Shot[]; before: number; hero?: Hero}> = ({id, len, shots, before, hero}) => {
  const f = useCurrentFrame();
  const each = len / shots.length, i = Math.min(shots.length - 1, Math.floor(f / each)), lf = f - i * each, s = shots[i];
  const pop = Math.max(0, 1 - lf / 9);
  const heroAt = hero ? Math.round(hero.shot * each) : 0, onHero = !!hero && f >= heroAt;
  return (
    <AbsoluteFill>
      <Stage f={f + before * 40} />
      {hero ? <Sequence from={heroAt} durationInFrames={len - heroAt}><HeroClip hero={hero} len={len - heroAt} dim={s.pic ? ease(lf, PULL - 4, PULL + 10) : 0} /></Sequence> : null}
      <Audio src={file(`media/${id}.mp3`)} />
      <Dashes done={before + i} f={f} />
      <div style={{position: 'absolute', left: 64, right: 40, top: 150}}><Lines key={i} f={lf} a={s.a} b={s.b} out={each} /></div>
      {s.pic ? <Card key={'c' + i} pic={s.pic} lf={lf} len={each} side={(before + i) % 2 ? -1 : 1} /> : null}
      {hero && hero.clip === 'smiley' ? null : <Smiley f={f} pop={pop} />}
      <AbsoluteFill style={{background: '#fff', opacity: !onHero && (i > 0 || f > 6) ? Math.max(0, 0.22 - lf / 20) : 0}} />
    </AbsoluteFill>
  );
};

// Her on camera: the shot pushing in, the chapter's two lines under her, a chapter count, a flash on the cut.
const Her: React.FC<{id: string; from: number; len: number; chapter?: [string, string]; n: number}> = ({id, from, len, chapter, n}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <OffthreadVideo src={file(`media/${id}.mp4`)} startFrom={from} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, len], [1.02, 1.1], clamp)})`, transformOrigin: '50% 32%'}} />
      <Audio src={file(`media/${id}.mp3`)} startFrom={from} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,24,0.35) 0%, rgba(5,8,24,0) 22%, rgba(5,8,24,0) 52%, rgba(5,8,24,0.86) 100%)'}} />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 0 6px rgba(25,211,243,0.0), inset 0 0 160px rgba(11,18,56,0.7)'}} />
      {chapter ? (
        <div style={{position: 'absolute', left: 64, right: 40, bottom: 210}}>
          {n > 0 && n < 7 ? <div style={{fontFamily: MONO, fontSize: 30, letterSpacing: 8, color: C.cyan, marginBottom: 18, opacity: ease(f, 2, 12), textShadow: `0 0 18px ${C.cyan}`}}>{`PART ${pad(n)} / 06`}</div> : null}
          <Lines f={f - 3} a={chapter[0]} b={chapter[1]} size={n === 0 ? 96 : 88} out={len - 3} />
        </div>
      ) : null}
      <AbsoluteFill style={{background: C.cyan, mixBlendMode: 'screen', opacity: Math.max(0, 0.5 - f / 12)}} />
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const inn = spring({frame: f - 4, fps: FAB_FPS, config: {damping: 12, stiffness: 110}});
  return (
    <AbsoluteFill>
      <Stage f={f + 900} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: FONT, color: '#fff'}}>
        <Img src={file('icon-512.png')} style={{width: 280, height: 280, borderRadius: 64, transform: `scale(${0.6 + 0.4 * inn}) rotate(${(1 - inn) * -12}deg)`, boxShadow: `0 0 0 4px ${C.cyan}, 0 0 90px rgba(25,211,243,0.8)`}} />
        <div style={{fontSize: 104, fontWeight: 800, letterSpacing: -3, marginTop: 60, opacity: ease(f, 10, 24), textShadow: '0 0 40px rgba(25,211,243,0.6)'}}>Interpreter Hub</div>
        <div style={{marginTop: 26, padding: '8px 22px 12px', fontSize: 46, fontWeight: 800, color: C.ink, background: C.cyan, borderRadius: 10, boxShadow: '0 0 44px rgba(25,211,243,0.75)', clipPath: `inset(0 ${(1 - ease(f, 20, 36)) * 100}% 0 0)`}}>See You In The Hub.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// The promo's own music, quiet under her: 60 seconds long, so it comes round again with a cross between.
const Music: React.FC = () => {
  const LOOP = 54 * FAB_FPS, X = 3 * FAB_FPS;
  return (
    <>
      {Array.from({length: Math.ceil(FAB_FRAMES / LOOP)}, (_, k) => (
        <Sequence key={k} from={k * LOOP} durationInFrames={LOOP + X}>
          <Audio src={file('music.m4a')} volume={(lf) => { const g = k * LOOP + lf; return 0.22 * interpolate(lf, [0, k ? X : 1, LOOP, LOOP + X], [k ? 0 : 1, 1, 1, 0], clamp) * interpolate(g, [FAB_FRAMES - 60, FAB_FRAMES - 4], [1, 0], clamp); }} />
        </Sequence>
      ))}
    </>
  );
};

export const FabiolaGuide: React.FC = () => {
  let before = 0, part = 0;
  return (
    <AbsoluteFill style={{background: C.void}}>
      <Fonts />
      {TIMES.map(({seg, at, from, len}) => {
        const b = before, n = seg.shots ? 0 : part++;
        if (seg.shots) before += seg.shots.length;
        return (
          <Sequence key={seg.id} from={at} durationInFrames={len}>
            {seg.shots ? <App id={seg.id} len={len} shots={seg.shots} before={b} hero={seg.hero} /> : <Her id={seg.id} from={from} len={len} chapter={seg.chapter} n={n} />}
          </Sequence>
        );
      })}
      <Sequence from={FAB_FRAMES - END} durationInFrames={END}><EndCard /></Sequence>
      <Music />
      {POPS.map((p) => <Sequence key={'p' + p} from={Math.max(0, p)} durationInFrames={30}><Audio src={file('sfx/pop.wav')} volume={0.32} /></Sequence>)}
      {CUTS.slice(1).map((p) => <Sequence key={'t' + p} from={p} durationInFrames={30}><Audio src={file('sfx/tick.wav')} volume={0.3} /></Sequence>)}
      {PULLS.map((p) => <Sequence key={'s' + p} from={p} durationInFrames={30}><Audio src={file('sfx/snap.wav')} volume={0.4} /></Sequence>)}
      {HEROES.map((p) => <Sequence key={'h' + p} from={p} durationInFrames={40}><Audio src={file('sfx/success.wav')} volume={0.34} /></Sequence>)}
      <Sequence from={FAB_FRAMES - END + 4} durationInFrames={80}><Audio src={file('sfx/chime.wav')} volume={0.4} /></Sequence>
    </AbsoluteFill>
  );
};
