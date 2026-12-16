import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
// Made by `node my-day/film.cjs`: what the phone read from the sample email, and the app's own words
// for the Lock Screen and Calendar, so nothing here is retyped from memory.
import data from '../public/myday/data.json';

/* "My Day, explained": promo/my-day/SCRIPT.md. Wide, 30 fps. The phone screens are photographs of the
   app itself (public/myday/); the email, the Lock Screen and the Calendar are drawn here. */

export const MYDAY_FPS = 30;
// Each scene's length in frames; the sound (my-day/sound.cjs) reads the same list.
export const MYDAY_SCENES = {title: 140, sign: 380, shot: 760, alerts: 500, calendar: 500, privacy: 330, end: 240};
export const MYDAY_FRAMES = Object.values(MYDAY_SCENES).reduce((a, b) => a + b, 0);

const C = {navy: '#252E6D', ink: '#151C2C', soft: '#5B6478', cyan: '#01B8E6', accent: '#0F5FA6', accent2: '#2E8BD0', bg: '#F4F6FA', paper: '#FFFFFF', line: '#E2E7F0', good: '#2B7354', goodSoft: '#E7F5EE', bad: '#B3372F', badSoft: '#FBEAE8'};
const FONT = 'Inter, system-ui, sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => interpolate(f, [a, b], [from, to], {...clamp, easing: Easing.bezier(0.22, 1, 0.36, 1)});
const shot = (name: string) => staticFile(`myday/${name}.png`);
const PW = 393, PH = 759;   // the filmed phone, in its own pixels

// The tall cut (1080 x 1920) is the one the app plays, on a phone held upright: the same scenes and sound,
// laid out top to bottom, with only the titles of the points (the narrator says the rest).
const TallCtx = React.createContext(false);
const useTall = () => React.useContext(TallCtx);

const Fonts = () => (
  <style>{`@font-face{font-family:'Inter';src:url(${staticFile('fonts/inter-latin-wght-normal.woff2')}) format('woff2');font-weight:100 900;}`}</style>
);

// The app's ground: its pale page with slow colour drifting under it.
const Ground: React.FC<{dark?: number}> = ({dark = 0}) => {
  const f = useCurrentFrame();
  const blob = (x: number, y: number, r: number, col: string, sp: number, ph: number) => (
    <div style={{position: 'absolute', left: x + Math.sin(f / sp + ph) * 60, top: y + Math.cos(f / (sp * 1.3) + ph) * 40, width: r, height: r, borderRadius: '50%', background: col, filter: 'blur(120px)'}} />
  );
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      {blob(-200, -260, 900, 'rgba(1,184,230,0.20)', 70, 0)}
      {blob(1250, -200, 820, 'rgba(46,139,208,0.20)', 90, 2)}
      {blob(1100, 620, 900, 'rgba(37,46,109,0.13)', 80, 4)}
      {blob(-100, 700, 700, 'rgba(120,150,240,0.16)', 100, 1)}
      <AbsoluteFill style={{background: '#0B1030', opacity: dark}} />
    </AbsoluteFill>
  );
};

// A scene fades and lifts in, and fades out, so cuts read as one move.
const Scene: React.FC<{len: number; children: React.ReactNode}> = ({len, children}) => {
  const f = useCurrentFrame();
  const o = Math.min(ease(f, 0, 16), 1 - ease(f, len - 14, len));
  return <AbsoluteFill style={{opacity: o, transform: `translateY(${(1 - ease(f, 0, 24)) * 26}px)`}}>{children}</AbsoluteFill>;
};

// The phone: a list of filmed screens, each fading in at its frame.
type Screen = {name: string; at: number};
const Phone: React.FC<{screens: Screen[]; h?: number; x: number; y: number; enter?: number; tilt?: number; children?: React.ReactNode}> = ({screens, h = 900, x, y, enter = 0, tilt = 0, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = h / PH, w = PW * k, rise = spring({frame: f - enter, fps, config: {damping: 18, mass: 0.9}});
  const float = Math.sin(f / 38) * 5;
  return (
    <div style={{position: 'absolute', left: x, top: y + (1 - rise) * 160 + float, width: w + 28, height: h + 28, opacity: ease(f, enter, enter + 12), transform: `perspective(2400px) rotateY(${tilt * (1 - 0.25 * Math.sin(f / 60))}deg)`,
      borderRadius: 64, background: 'linear-gradient(145deg,#2a3154,#0d1126)', boxShadow: '0 60px 120px rgba(37,46,109,0.35), 0 12px 30px rgba(37,46,109,0.25), inset 0 0 0 2px rgba(255,255,255,0.14)'}}>
      <div style={{position: 'absolute', left: 14, top: 14, width: w, height: h, borderRadius: 52, overflow: 'hidden', background: '#fff'}}>
        {screens.map((s, i) => f >= s.at - 2 && (i === screens.length - 1 || f < screens[i + 1].at + 14) ? (
          <Img key={s.name + s.at} src={shot(s.name)} style={{position: 'absolute', inset: 0, width: w, height: h, opacity: i === 0 ? 1 : ease(f, s.at, s.at + 12)}} />
        ) : null)}
        <div style={{position: 'absolute', left: 0, top: 0, width: PW, height: PH, transform: `scale(${k})`, transformOrigin: '0 0'}}>{children}</div>
      </div>
    </div>
  );
};

// A finger's tap on the phone, in the phone's own pixels.
const Tap: React.FC<{at: number; x: number; y: number}> = ({at, x, y}) => {
  const f = useCurrentFrame(), t = f - at;
  if (t < -8 || t > 26) return null;
  const press = ease(t, -8, 0), ring = ease(t, 0, 22);
  return (
    <>
      <div style={{position: 'absolute', left: x - 60, top: y - 60, width: 120, height: 120, borderRadius: '50%', border: `3px solid ${C.cyan}`, opacity: (1 - ring) * 0.9, transform: `scale(${0.3 + ring})`}} />
      <div style={{position: 'absolute', left: x - 17, top: y - 17, width: 34, height: 34, borderRadius: '50%', background: 'rgba(37,46,109,0.45)', border: '2px solid #fff', opacity: press * (1 - ease(t, 8, 20)), transform: `scale(${1.5 - 0.5 * press})`}} />
    </>
  );
};

const Kicker: React.FC<{at?: number; n: string; children: React.ReactNode}> = ({at = 6, n, children}) => {
  const f = useCurrentFrame(), tall = useTall();
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: ease(f, at, at + 14), font: `650 ${tall ? 32 : 26}px ${FONT}`, letterSpacing: 3.2, textTransform: 'uppercase', color: C.accent}}>
      <span style={{display: 'inline-flex', width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', background: C.navy, color: '#fff', letterSpacing: 0, fontSize: 22}}>{n}</span>
      {children}
    </div>
  );
};
const Headline: React.FC<{at?: number; size?: number; children: React.ReactNode}> = ({at = 10, size = 78, children}) => {
  const f = useCurrentFrame(), tall = useTall();
  if (tall) size = Math.round(size * 1.1);
  return <div style={{marginTop: 22, font: `680 ${size}px/1.04 ${FONT}`, letterSpacing: -2.6, color: C.navy, opacity: ease(f, at, at + 18), transform: `translateY(${(1 - ease(f, at, at + 26)) * 30}px)`}}>{children}</div>;
};
const Point: React.FC<{at: number; title: string; sub?: string; tone?: 'good' | 'bad'}> = ({at, title, sub, tone}) => {
  const f = useCurrentFrame(), tall = useTall();
  const col = tone === 'bad' ? C.bad : tone === 'good' ? C.good : C.accent2;
  return (
    <div style={{display: 'flex', gap: 22, marginTop: 30, opacity: ease(f, at, at + 14), transform: `translateX(${(1 - ease(f, at, at + 22)) * 40}px)`}}>
      <div style={{flex: 'none', width: 8, borderRadius: 4, background: col, transform: `scaleY(${ease(f, at + 4, at + 22)})`, transformOrigin: 'top'}} />
      <div>
        <div style={{font: `640 ${tall ? 47 : 38}px/1.18 ${FONT}`, letterSpacing: -0.8, color: C.ink}}>{title}</div>
        {sub && !tall ? <div style={{marginTop: 8, font: `450 27px/1.34 ${FONT}`, color: C.soft}}>{sub}</div> : null}
      </div>
    </div>
  );
};
const Copy: React.FC<{x: number; w: number; y?: number; children: React.ReactNode}> = ({x, w, y = 150, children}) => <div style={{position: 'absolute', left: x, top: y, width: w}}>{children}</div>;

/* ---------- 0. Title ---------- */
const Title = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - 6, fps, config: {damping: 14}});
  return (
    <Scene len={MYDAY_SCENES.title}>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: FONT}}>
        <Img src={staticFile('myday/hmh-mark.png')} style={{width: 150, transform: `scale(${pop}) rotate(${(1 - pop) * -40}deg)`, opacity: ease(f, 4, 14)}} />
        <div style={{marginTop: 26, font: `600 28px ${FONT}`, letterSpacing: 6, textTransform: 'uppercase', color: C.accent, opacity: ease(f, 16, 30)}}>Interpreter Hub · New</div>
        <div style={{marginTop: 6, font: `700 190px/1 ${FONT}`, letterSpacing: -8, color: C.navy, opacity: ease(f, 22, 40), transform: `translateY(${(1 - ease(f, 22, 52)) * 50}px)`}}>My Day</div>
        <div style={{marginTop: 22, height: 8, width: 240 * ease(f, 40, 70), borderRadius: 4, background: `linear-gradient(90deg,${C.cyan},${C.accent2},${C.navy})`}} />
        <div style={{marginTop: 34, maxWidth: 940, textAlign: 'center', font: `480 40px/1.3 ${FONT}`, color: C.soft, opacity: ease(f, 50, 70)}}>Your cases, your alerts, your calendar. Always with you.</div>
      </AbsoluteFill>
    </Scene>
  );
};

/* ---------- 1. The sign ---------- */
const Sign = () => {
  const f = useCurrentFrame(), s = data.sign, tall = useTall();
  const tick = Math.min(7, Math.max(0, Math.floor((f - 30) / 30)));
  return (
    <Scene len={MYDAY_SCENES.sign}>
      <Phone x={tall ? 233 : 150} y={tall ? 730 : 76} h={tall ? 1130 : 900} enter={4} tilt={tall ? 0 : 7} screens={[{name: 'day-on', at: 0}, {name: 'insession', at: 250}]}>
        {f < 262 ? <Img src={shot('tick' + tick)} style={{position: 'absolute', left: s.x, top: s.y, width: s.width, height: s.height, opacity: 1 - ease(f, 250, 262)}} /> : null}
      </Phone>
      <Copy x={tall ? 70 : 800} w={tall ? 940 : 960} y={tall ? 80 : 150}>
        <Kicker n="1">Your day at a glance</Kicker>
        <Headline>The next case,<br />counting down.</Headline>
        <Point at={50} title="One sign for the next case" sub="The time left, the unit, the place and the provider." />
        <Point at={110} title="The whole day under it" sub="Free time between cases, and a warning when two back-to-back cases are in different buildings." />
        <Point at={170} title="It keeps itself current" sub="A case checks itself off when its time is up." />
        <Point at={262} title="In session" sub="While a case runs: the time left, Done, and +15 if it runs over." tone="good" />
      </Copy>
    </Scene>
  );
};

/* ---------- 2. A screenshot becomes the schedule ---------- */
const MAIL_COLS = [
  {head: 'Time', w: 124, keep: true}, {head: 'Patient Name', w: 170, keep: false}, {head: 'Location', w: 280, keep: true},
  {head: 'Provider', w: 160, keep: true}, {head: 'Record #', w: 130, keep: false}, {head: 'Date of Birth', w: 150, keep: false},
];
const two = (n: number) => String(n).padStart(2, '0');
const MAIL_ROWS = data.read.rows.map((r) => {
  const [h, m] = r.time.split(':').map(Number);
  return [`${((h + 11) % 12) + 1}:${two(m)} ${h < 12 ? 'AM' : 'PM'}`, '', r.place, r.provider || '', '', ''];
});
const Mail: React.FC<{scan: number; cut: number}> = ({scan, cut}) => {
  const f = useCurrentFrame();
  const rowH = 86, headH = 60, top = 150, tableH = headH + rowH * MAIL_ROWS.length;
  const sweep = ease(f, scan, scan + 110), sy = top + sweep * tableH;
  let x = 0;
  return (
    <div style={{position: 'absolute', left: 90, top: 330, width: 1110, height: 610, borderRadius: 28, background: C.paper, boxShadow: '0 40px 90px rgba(37,46,109,0.22), 0 0 0 1px ' + C.line, overflow: 'hidden', opacity: ease(f, 20, 36), transform: `translateY(${(1 - ease(f, 20, 46)) * 40}px) rotate(-1.2deg)`}}>
      <div style={{padding: '26px 30px 0', font: `600 22px ${FONT}`, color: C.soft, display: 'flex', justifyContent: 'space-between'}}><span>Your assignments · Wednesday, December 16</span><span style={{color: '#9AA3B5', fontWeight: 500}}>sample email, invented</span></div>
      <div style={{padding: '10px 30px', font: `italic 450 24px ${FONT}`, color: '#7A8396'}}>Dear Interpreter, these are your assigned appointments:</div>
      <div style={{position: 'absolute', left: 30, top, width: 1050, height: headH, background: '#4A5165', borderRadius: 10}} />
      {MAIL_COLS.map((c, ci) => {
        const cx = 30 + x; x += c.w + 6;
        const gone = c.keep ? 0 : ease(f, cut + ci * 5, cut + 22 + ci * 5), kept = c.keep ? ease(f, cut + 30 + ci * 4, cut + 50 + ci * 4) : 0;
        return (
          <React.Fragment key={c.head}>
            <div style={{position: 'absolute', left: cx + 12, top: top + 18, font: `600 20px ${FONT}`, color: '#fff', opacity: 1 - gone * 0.55}}>{c.head}</div>
            {c.keep ? <div style={{position: 'absolute', left: cx, top: top + headH + 6, width: c.w, height: rowH * MAIL_ROWS.length - 8, borderRadius: 12, background: 'rgba(1,184,230,0.10)', border: `2px solid ${C.cyan}`, opacity: kept}} /> : null}
            {MAIL_ROWS.map((r, ri) => {
              const cy = top + headH + ri * rowH, seen = sy > cy + rowH / 2;
              return c.keep ? (
                <div key={ri} style={{position: 'absolute', left: cx + 12, top: cy + 14, width: c.w - 20, font: `${seen ? 620 : 450} 20px/1.25 ${FONT}`, color: seen ? C.navy : '#555E72'}}>{r[ci]}</div>
              ) : (
                <div key={ri} style={{position: 'absolute', left: cx + 12, top: cy + 24, width: c.w - 34, opacity: 1 - gone * 0.82}}>
                  {/* Never words: a patient's name, record number and birth date are bars even in the sample. */}
                  <div style={{height: 16, width: `${[88, 70, 94, 62][ri]}%`, borderRadius: 8, background: gone > 0 ? '#E3A9A4' : '#C9CFDB'}} />
                  <div style={{position: 'absolute', left: -6, top: 7, height: 3, width: `${gone * 100}%`, background: C.bad, borderRadius: 2}} />
                </div>
              );
            })}
            {!c.keep ? <div style={{position: 'absolute', left: cx + 8, top: top + headH + rowH * 4 + 16, padding: '6px 14px', borderRadius: 999, background: C.badSoft, color: C.bad, font: `650 19px ${FONT}`, opacity: gone, transform: `translateY(${(1 - gone) * 12}px)`}}>Left out</div> : null}
            {c.keep ? <div style={{position: 'absolute', left: cx + 8, top: top + headH + rowH * 4 + 16, padding: '6px 14px', borderRadius: 999, background: C.goodSoft, color: C.good, font: `650 19px ${FONT}`, opacity: kept, transform: `translateY(${(1 - kept) * 12}px)`}}>Kept</div> : null}
          </React.Fragment>
        );
      })}
      {MAIL_ROWS.map((_, ri) => <div key={ri} style={{position: 'absolute', left: 30, top: top + headH + (ri + 1) * rowH, width: 1050, height: 1, background: C.line}} />)}
      {sweep > 0 && sweep < 1 ? <div style={{position: 'absolute', left: 0, top: sy - 60, width: '100%', height: 64, background: 'linear-gradient(180deg,rgba(1,184,230,0),rgba(1,184,230,0.28))', borderBottom: `3px solid ${C.cyan}`}} /> : null}
    </div>
  );
};
const Shot = () => {
  const f = useCurrentFrame(), tall = useTall();
  const out = ease(f, 430, 460);   // the email steps back once the phone has the cases
  return (
    <Scene len={MYDAY_SCENES.shot}>
      <Copy x={tall ? 70 : 90} w={tall ? 960 : 1150} y={tall ? 80 : 70}>
        <Kicker n="2">Set up from a screenshot</Kicker>
        <Headline size={tall ? 56 : 70}>Send a screenshot of your email.<br />Get your schedule.</Headline>
      </Copy>
      <div style={{position: 'absolute', inset: 0, opacity: 1 - out, transform: tall ? `translate(${-45 - out * 80}px, 30px) scale(0.92)` : `translateX(${-out * 80}px)`, transformOrigin: '0 330px'}}><Mail scan={110} cut={215} /></div>
      <Phone x={tall ? 280 : 1330} y={tall ? 960 : 76} h={tall ? 920 : 900} enter={30} tilt={tall ? 0 : -7} screens={[{name: 'empty', at: 0}, {name: 'setup', at: 60}, {name: 'found', at: 330}, {name: 'found2', at: 420}, {name: 'day', at: 520}]}>
        <Tap at={52} x={98} y={733} />
        <Tap at={104} x={196} y={565} />
        <Tap at={512} x={282} y={718} />
      </Phone>
      <div style={{position: 'absolute', left: tall ? 70 : 90, top: tall ? 350 : 330, width: tall ? 940 : 1150, opacity: out}}>
        <Point at={450} title="Read on the phone itself" sub="The picture goes to no server and no AI, and it isn't kept." />
        <Point at={500} title="Patient names, record numbers, birth dates and room numbers are left out" sub="The Hub keeps only words it knows are safe: units, buildings, floors, suites." tone="bad" />
        <Point at={560} title="The provider's name stays" sub="Taken only from under the Provider heading. You check each case before you save." tone="good" />
        <Point at={630} title="One tap: the whole day is in" sub="Four cases from one screenshot, in a few seconds." />
      </div>
    </Scene>
  );
};

/* ---------- 3. Alerts ---------- */
const Note: React.FC<{at: number; out?: number; title: string; body: string; y: number}> = ({at, out = 1e6, title, body, y}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const drop = spring({frame: f - at, fps, config: {damping: 13, mass: 0.7}});
  const buzz = f > at && f < at + 16 ? Math.sin((f - at) * 2.6) * 5 * (1 - (f - at) / 16) : 0;
  return (
    <div style={{position: 'absolute', left: 16, top: y, width: PW - 32, padding: '12px 14px', borderRadius: 22, background: 'rgba(245,247,252,0.86)', boxShadow: '0 8px 24px rgba(0,0,0,0.25)', opacity: Math.min(ease(f, at, at + 6), 1 - ease(f, out, out + 10)), transform: `translate(${buzz}px, ${(1 - drop) * -50}px) scale(${0.92 + 0.08 * drop})`, display: 'flex', gap: 11, fontFamily: FONT}}>
      <Img src={staticFile('myday/icon-512.png')} style={{width: 40, height: 40, borderRadius: 10, flex: 'none', marginTop: 2}} />
      <div style={{minWidth: 0}}>
        <div style={{display: 'flex', justifyContent: 'space-between', font: `650 15px ${FONT}`, color: '#111'}}><span>{title}</span><span style={{font: `450 12.5px ${FONT}`, color: '#6B7280'}}>now</span></div>
        <div style={{marginTop: 2, font: `450 14px/1.32 ${FONT}`, color: '#222', whiteSpace: 'pre-line'}}>{body}</div>
      </div>
    </div>
  );
};
const LockPhone: React.FC<{x: number; y: number; h?: number}> = ({x, y, h = 900}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tall = useTall(), k = h / PH, w = PW * k, rise = spring({frame: f - 4, fps, config: {damping: 18}});
  const late = f >= 235, a = data.words.alerts[0], m = data.words.morning;
  return (
    <div style={{position: 'absolute', left: x, top: y + (1 - rise) * 160 + Math.sin(f / 38) * 5, width: w + 28, height: h + 28, borderRadius: 64, background: 'linear-gradient(145deg,#2a3154,#0d1126)', boxShadow: '0 60px 120px rgba(8,12,40,0.6), inset 0 0 0 2px rgba(255,255,255,0.14)', transform: tall ? 'none' : 'perspective(2400px) rotateY(7deg)', opacity: ease(f, 4, 16)}}>
      <div style={{position: 'absolute', left: 14, top: 14, width: w, height: h, borderRadius: 52, overflow: 'hidden', background: 'linear-gradient(165deg,#1B2A6B 0%,#0F5FA6 45%,#01B8E6 120%)'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: PW, height: PH, transform: `scale(${k})`, transformOrigin: '0 0', fontFamily: FONT, color: '#fff'}}>
          <div style={{position: 'absolute', left: -80, top: 380, width: 560, height: 560, borderRadius: '50%', background: 'rgba(37,46,109,0.55)', filter: 'blur(60px)'}} />
          <div style={{position: 'absolute', top: 58, width: '100%', textAlign: 'center', font: `500 19px ${FONT}`, opacity: 0.92}}>Wednesday, December 16</div>
          <div style={{position: 'absolute', top: 78, width: '100%', textAlign: 'center', font: `650 92px ${FONT}`, letterSpacing: -3}}>{late ? '8:50' : '6:30'}</div>
          <Note at={60} title={m.title} body={m.body} y={late ? 330 : 230} />
          <Note at={245} title={a.title} body={a.body} y={230} />
          <div style={{position: 'absolute', bottom: 10, left: '50%', marginLeft: -62, width: 124, height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.8)'}} />
        </div>
      </div>
    </div>
  );
};
const DarkPoint: React.FC<{at: number; title: string; sub: string}> = ({at, title, sub}) => {
  const f = useCurrentFrame(), tall = useTall();
  return (
    <div style={{display: 'flex', gap: 22, marginTop: 28, opacity: ease(f, at, at + 14), transform: `translateX(${(1 - ease(f, at, at + 22)) * 40}px)`}}>
      <div style={{flex: 'none', width: 8, borderRadius: 4, background: C.cyan, transform: `scaleY(${ease(f, at + 4, at + 22)})`, transformOrigin: 'top'}} />
      <div>
        <div style={{font: `640 ${tall ? 47 : 37}px/1.18 ${FONT}`, letterSpacing: -0.8, color: '#fff'}}>{title}</div>
        <div style={{display: tall ? 'none' : 'block', marginTop: 8, font: `450 26px/1.34 ${FONT}`, color: '#B9C3E6'}}>{sub}</div>
      </div>
    </div>
  );
};
const Alerts = () => {
  const f = useCurrentFrame(), tall = useTall();
  return (
    <Scene len={MYDAY_SCENES.alerts}>
      <LockPhone x={tall ? 50 : 130} y={tall ? 760 : 76} h={tall ? 1090 : 900} />
      <div style={{position: 'absolute', left: tall ? 70 : 760, top: tall ? 80 : 110, width: tall ? 940 : 720}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: ease(f, 6, 20), font: `650 ${tall ? 32 : 26}px ${FONT}`, letterSpacing: 3.2, textTransform: 'uppercase', color: C.cyan}}>
          <span style={{display: 'inline-flex', width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', background: '#fff', color: C.navy, letterSpacing: 0, fontSize: 22}}>3</span>Notifications
        </div>
        <div style={{marginTop: 22, font: `680 ${tall ? 80 : 72}px/1.04 ${FONT}`, letterSpacing: -2.4, color: '#fff', opacity: ease(f, 10, 28), transform: `translateY(${(1 - ease(f, 10, 36)) * 30}px)`}}>It tells you<br />before each case.</div>
        <DarkPoint at={70} title="Your day on the Lock Screen" sub="One list each morning at the time you pick, updated without a sound as cases end." />
        <DarkPoint at={250} title="An alert before every case" sub="5, 10, 15 or 30 minutes ahead, with 1 to 4 buzzes. It arrives with the Hub closed." />
        <DarkPoint at={330} title="Sealed on your phone" sub="The server carries only the time. It can't read the unit or the place, and the provider is never in an alert." />
        <DarkPoint at={400} title="A Focus in the way?" sub="Let your phone's own Calendar ring instead. That's next." />
      </div>
      <Phone x={tall ? 690 : 1500} y={tall ? 1130 : 250} h={tall ? 660 : 640} enter={270} tilt={tall ? 0 : -9} screens={[{name: 'alerts', at: 0}, {name: 'alerts-lock', at: 400}]} />
    </Scene>
  );
};

/* ---------- 4. Calendar ---------- */
const Cal: React.FC<{at: number; move: number}> = ({at, move}) => {
  const f = useCurrentFrame(), tall = useTall();
  const {fps} = useVideoConfig();
  const hours = [9, 10, 11, 12, 13, 14, 15, 16], rowH = 62, top = 96;
  const hourOf = (clock: string) => { const m = /(\d+):(\d+) (AM|PM)/.exec(clock)!; return (Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0) + Number(m[2]) / 60; };
  const tones = ['#0F5FA6', '#2E8BD0', '#252E6D', '#01A0C8'];
  return (
    <div style={{position: 'absolute', left: tall ? 400 : 1180, top: tall ? 1230 : 330, width: 650, height: 640, borderRadius: 28, background: C.paper, boxShadow: '0 40px 90px rgba(37,46,109,0.30), 0 0 0 1px ' + C.line, overflow: 'hidden', fontFamily: FONT, opacity: ease(f, at - 30, at - 12), transform: `translateY(${(1 - ease(f, at - 30, at)) * 40}px)`}}>
      <div style={{padding: '22px 28px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
        <div style={{font: `680 30px ${FONT}`, color: C.ink}}>Wednesday <span style={{color: '#E0453A'}}>16</span></div>
        <div style={{display: 'flex', alignItems: 'center', gap: 9, font: `550 20px ${FONT}`, color: C.soft}}><span style={{width: 13, height: 13, borderRadius: 7, background: C.accent}} />My Day calendar</div>
      </div>
      {hours.map((h, i) => (
        <div key={h} style={{position: 'absolute', left: 0, top: top + i * rowH, width: '100%'}}>
          <div style={{position: 'absolute', left: 20, top: -11, font: `450 17px ${FONT}`, color: '#8B94A8'}}>{((h + 11) % 12) + 1} {h < 12 ? 'AM' : 'PM'}</div>
          <div style={{position: 'absolute', left: 92, right: 20, top: 0, height: 1, background: C.line}} />
        </div>
      ))}
      {data.words.events.map((e, i) => {
        const pop = spring({frame: f - at - i * 9, fps, config: {damping: 14}});
        const shift = i === 3 ? ease(f, move, move + 26) : 0;   // the last case moved an hour later, in the Hub
        const hr = hourOf(e.clock) + shift;
        const title = e.title, clock = i === 3 && shift > 0.5 ? '3:00 PM' : e.clock;
        return (
          <div key={i} style={{position: 'absolute', left: 96, right: 24, top: top + (hr - 9) * rowH + 2, height: (e.mins / 60) * rowH - 4, borderRadius: 10, background: tones[i] + '22', borderLeft: `5px solid ${tones[i]}`, padding: '5px 12px', opacity: pop, transform: `scale(${0.9 + 0.1 * pop})`, transformOrigin: 'left center', boxShadow: i === 3 && shift > 0 && shift < 1 ? '0 14px 30px rgba(37,46,109,0.28)' : 'none'}}>
            <div style={{font: `650 19px ${FONT}`, color: tones[i], whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{title}</div>
            {e.mins >= 60 ? <div style={{font: `450 15px ${FONT}`, color: C.soft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{clock} · {e.place}</div> : null}
          </div>
        );
      })}
    </div>
  );
};
const Calendar = () => { const tall = useTall(); return (
  <Scene len={MYDAY_SCENES.calendar}>
    <Phone x={tall ? 40 : 110} y={tall ? 720 : 76} h={tall ? 1000 : 900} enter={4} tilt={tall ? 0 : 7} screens={[{name: 'cal', at: 0}, {name: 'cal-on', at: 150}]}>
      <Tap at={138} x={196} y={419} />
    </Phone>
    <Copy x={tall ? 70 : 720} w={tall ? 960 : 1120} y={tall ? 80 : 70}>
      <Kicker n="4">In sync with your calendar</Kicker>
      <Headline size={70}>Tap Subscribe once.<br />It does the rest.</Headline>
    </Copy>
    <div style={{position: 'absolute', left: tall ? 70 : 720, top: tall ? 340 : 330, width: tall ? 940 : 420}}>
      <Point at={160} title="Your cases appear in Calendar" sub="Unit and provider in the title, the place under it." />
      <Point at={270} title="Change a case, the calendar follows" sub="Add, move or delete in the Hub. No second tap. Your phone picks it up on its own, often within the hour." />
      <Point at={380} title="Yours to stop" sub="A private link only you hold. Stop deletes it." />
    </div>
    <Cal at={170} move={290} />
  </Scene>
); };

/* ---------- 5. What stays private ---------- */
const Card: React.FC<{at: number; i: number; title: string; lines: string[]; tone: string}> = ({at, i, title, lines, tone}) => {
  const f = useCurrentFrame(), tall = useTall();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - at, fps, config: {damping: 15}});
  return (
    <div style={{position: 'absolute', left: tall ? 70 : 110 + i * 580, top: tall ? 420 + i * 470 : 350, width: tall ? 940 : 540, height: tall ? 440 : 540, borderRadius: 32, background: C.paper, boxShadow: '0 30px 70px rgba(37,46,109,0.18), 0 0 0 1px ' + C.line, padding: '44px 42px', boxSizing: 'border-box', opacity: ease(f, at, at + 10), transform: `translateY(${(1 - pop) * 80}px)`}}>
      <div style={{width: 74, height: 8, borderRadius: 4, background: tone}} />
      <div style={{marginTop: 26, font: `680 44px/1.1 ${FONT}`, letterSpacing: -1.2, color: C.navy}}>{title}</div>
      {lines.map((l, k) => <div key={k} style={{marginTop: 20, font: `450 ${tall ? 33 : 27}px/1.36 ${FONT}`, color: C.soft, opacity: ease(f, at + 16 + k * 10, at + 30 + k * 10)}}>{l}</div>)}
    </div>
  );
};
const Privacy = () => { const tall = useTall(); return (
  <Scene len={MYDAY_SCENES.privacy}>
    <Copy x={tall ? 70 : 110} w={tall ? 940 : 1700} y={90}>
      <Kicker n="5">Your account, your privacy</Kicker>
      <Headline size={74}>No patient information. Ever.</Headline>
    </Copy>
    <Card at={40} i={0} tone={C.cyan} title="It follows your email" lines={['Sign in with your email and the same cases are on every phone you use.', 'Not signed in, they stay on that phone. Teammates never see your list.']} />
    <Card at={70} i={1} tone={C.bad} title="Patient details are refused" lines={['Names, record numbers, birth dates and room numbers are left out of a screenshot and refused when typed.', 'Only the provider\u2019s name is kept.']} />
    <Card at={100} i={2} tone={C.navy} title="The calendar is your choice" lines={['Only if you subscribe does the unit, place, provider and time go to the Hub\u2019s server, for your calendar alone.', 'Stop, and it\u2019s deleted.']} />
  </Scene>
); };

/* ---------- 6. End ---------- */
const End = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - 8, fps, config: {damping: 16}});
  return (
    <Scene len={MYDAY_SCENES.end + 20}>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: FONT}}>
        <Img src={shot('home-card')} style={{width: 720, borderRadius: 34, boxShadow: '0 50px 110px rgba(37,46,109,0.30)', transform: `scale(${0.86 + 0.14 * pop}) translateY(${(1 - pop) * 60}px)`, opacity: ease(f, 6, 18)}} />
        <div style={{marginTop: 46, font: `700 96px/1 ${FONT}`, letterSpacing: -3.6, color: C.navy, opacity: ease(f, 30, 48)}}>My Day</div>
        <div style={{marginTop: 18, maxWidth: 960, textAlign: 'center', font: `500 36px/1.3 ${FONT}`, color: C.ink, opacity: ease(f, 44, 60)}}>On Home, and under More, in the Interpreter Hub.</div>
        <div style={{marginTop: 22, padding: '12px 26px', borderRadius: 999, background: 'rgba(37,46,109,0.08)', font: `550 26px ${FONT}`, color: C.navy, opacity: ease(f, 70, 88)}}>Your own reminders. Not the official HMH schedule.</div>
      </AbsoluteFill>
    </Scene>
  );
};

// sound: 'voice' = the narrator over the music (my-day/voice.py), 'music' = the coded sound alone, false = silent.
export const MyDay: React.FC<{sound?: 'voice' | 'music' | false}> = ({sound = 'music'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig(), tall = height > width;
  const S = MYDAY_SCENES, at = {title: 0, sign: S.title, shot: S.title + S.sign, alerts: S.title + S.sign + S.shot, calendar: S.title + S.sign + S.shot + S.alerts, privacy: S.title + S.sign + S.shot + S.alerts + S.calendar, end: MYDAY_FRAMES - S.end};
  const dark = Math.min(ease(f, at.alerts - 6, at.alerts + 14), 1 - ease(f, at.calendar - 14, at.calendar + 6));
  return (
    <TallCtx.Provider value={tall}>
    <AbsoluteFill>
      <Fonts />
      <Ground dark={dark} />
      <Sequence from={at.title} durationInFrames={S.title}><Title /></Sequence>
      <Sequence from={at.sign} durationInFrames={S.sign}><Sign /></Sequence>
      <Sequence from={at.shot} durationInFrames={S.shot}><Shot /></Sequence>
      <Sequence from={at.alerts} durationInFrames={S.alerts}><Alerts /></Sequence>
      <Sequence from={at.calendar} durationInFrames={S.calendar}><Calendar /></Sequence>
      <Sequence from={at.privacy} durationInFrames={S.privacy}><Privacy /></Sequence>
      <Sequence from={at.end} durationInFrames={S.end}><End /></Sequence>
      {sound ? <Audio src={staticFile(sound === 'voice' ? 'myday/sound-voice.wav' : 'myday/sound.wav')} /> : null}
    </AbsoluteFill>
    </TallCtx.Provider>
  );
};
