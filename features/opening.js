/* ---------- The opening (Badge in) ----------
   docs/features/opening.md. Every real start of the app on a phone: the
   pavilion behind (a pre-rendered loop, opening/pavilion-1.*), music after the tap (opening/music-1.m4a), the staff badge
   drops in on its lanyard, you tap it, it scans green, Dr. Smiley winks,
   "Welcome in", and a green ring opens from the reader onto the live Home.
   Whether it plays is decided before the first paint, in index.html's
   first script ("The opening, before the first paint"), which also covers
   the page with the opening's still until this mounts. index.html's script
   calls openingStart() first thing; More's Opening card calls the rest.
   Declarations only (AGENTS.md, the features/ rule).

   Everything moves from one clock, opFrame(t), written each frame (the
   mockup's timeline, docs/mockups/opening/src/src7.html): transforms and
   opacity, plus the green glow and the ring's mask for under a second.
   Home's hello waits for it (window.hubOpeningUp, 'hub-opening-done';
   home-polish.js). */

const OP_KEY = 'ih_opening', OP_SOUND_KEY = 'ih_openingSound', OP_TITLE_KEY = 'ih_badgeTitle', OP_PHOTO_KEY = 'ih_badgePhoto';
const OP_TITLE_DEFAULT = 'Staff Interpreter', OP_TITLE_MAX = 28;
// The badge has arrived (dropped and settled) at this many seconds; a tap before it skips to Home.
const OP_BADGE_AT = 2.05;
const OP = { el: null, raf: 0, t0: 0, tap: null, cues: {}, still: false, leaving: false, ac: null, musicData: null, musicBuf: null, mus: null, gate: false, wait: 0 };
// The music: an original loop (harp, piano, violin; made by docs/mockups/opening/music/compose.py).
// It is started the moment the opening mounts (Jose, 2026-11-06: "music from the moment the app is
// opened"). A phone that allows sound before a touch plays it then; one that doesn't (iPhone) keeps
// the audio paused until the tap on the badge wakes it, and it starts from the top there.
// Replay is itself a tap. After the opening it fades out over Home.
const OP_MUSIC_URL = './opening/music-1.m4a', OP_MUSIC_VOL = .4, OP_MUSIC_FADE = 4;

function opGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function opSet(k, v){ try{ if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} }
function openingOn(){ return opGet(OP_KEY) !== 'off'; }
function openingSoundOn(){ return opGet(OP_SOUND_KEY) !== 'off'; }
// Your photo on the badge (Jose, 2026-11-06): off unless you turn it on in More. It is the photo
// you added with your name (index.html's ih_myPhoto, saved on this phone), only while that name is
// still the one set here. None, or a different name: Dr. Smiley, as before.
// A photo added on another phone (it follows your name, so your account) is not in ih_myPhoto
// here until the team list arrives: then it is the team list's photo for your name (memberPhotoFor),
// and index.html saves it into ih_myPhoto for the next start (Jose, 2026-11-06).
function openingPhotoOn(){ return opGet(OP_PHOTO_KEY) === 'on'; }
function openingMyPhoto(){
  try{
    const v = JSON.parse(opGet('ih_myPhoto') || 'null'), k = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const me = opGet('ih_myName');
    if(v && v.photo && k(v.name) && k(v.name) === k(me)) return String(v.photo);
    return k(me) && typeof memberPhotoFor === 'function' ? String(memberPhotoFor(me) || '') : '';
  }catch(e){ return ''; }
}
function openingPhoto(){ return openingPhotoOn() ? openingMyPhoto() : ''; }
function openingTitle(){ const t = (opGet(OP_TITLE_KEY) || '').replace(/\s+/g, ' ').trim().slice(0, OP_TITLE_MAX); return t || OP_TITLE_DEFAULT; }
// "Jose Vazquez" -> the card says "Jose V.", the welcome "Jose". No name: "Interpreter" and "Welcome in".
function openingNames(){
  const parts = (opGet('ih_myName') || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if(!parts.length) return { card: 'Interpreter', first: '' };
  const first = parts[0].slice(0, 16), last = parts.length > 1 ? parts[parts.length - 1] : '';
  return { card: last ? `${first} ${last[0].toUpperCase()}.` : first, first };
}
/* ---------- Pins on your lanyard ----------
   Jose, 2026-11-07 (docs/features/opening.md, "Pins on your lanyard"): each
   CoreCHI practice badge you have earned (index.html's BADGES, kept in
   ih_practice_badges_v1, which follows your account) is an enamel pin on the
   lanyard, the first one earned lowest, by the clasp. One earned since this
   phone's last opening (ih_pinsSeen) clicks on as the badge settles, with a
   sparkle; in Still it is simply there. The list is here, not read from
   BADGES, because the opening runs before index.html has defined it; the ids
   match it (tests/suites/opening.cjs holds them together). */
const OP_PINS_SEEN_KEY = 'ih_pinsSeen';
const OP_PINS = [
  { id: 'first10',  icon: '\ud83c\udf31', c: '#2E9E6A', name: 'First steps', note: 'Answered 10 questions' },
  { id: 'century',  icon: '\ud83d\udcda', c: '#2E6FD0', name: 'Century', note: 'Answered 100 questions' },
  { id: 'week',     icon: '\ud83d\udd25', c: '#E0662E', name: 'Week strong', note: 'Studied 7 days in a row' },
  { id: 'sharp',    icon: '\ud83c\udfaf', c: '#C2485C', name: 'Sharpshooter', note: '10 right in a row' },
  { id: 'sweep',    icon: '\ud83e\udde0', c: '#8A6CD1', name: 'Full sweep', note: 'Practised all five domains' },
  { id: 'domain90', icon: '\ud83c\udfc5', c: '#C99212', name: 'Domain master', note: '90% in a domain, over 10+ questions' },
  { id: 'exam',     icon: '\u23f1\ufe0f', c: '#0F7C8C', name: 'Exam conditions', note: 'Finished a full exam simulation' },
  { id: 'perfect',  icon: '\ud83d\udcaf', c: '#3A2E8F', name: 'Perfect paper', note: '100% on a session of 20 or more' }
];
// Earned pins in the order earned, each marked new if this phone hasn't shown it yet.
function openingPins(){
  let have = {}, seen = [];
  try{ have = JSON.parse(opGet('ih_practice_badges_v1') || '{}') || {}; }catch(e){}
  try{ seen = JSON.parse(opGet(OP_PINS_SEEN_KEY) || '[]'); }catch(e){}
  if(!Array.isArray(seen)) seen = [];
  return OP_PINS.filter(p => have[p.id]).sort((a, b) => (Number(have[a.id]) || 0) - (Number(have[b.id]) || 0))
    .map(p => Object.assign({ fresh: !seen.includes(p.id), at: Number(have[p.id]) || 0 }, p));
}
function opPinsHtml(){
  const pins = openingPins();
  if(!pins.length) return '';
  // From the clasp up, 17 px apart (all eight fit above the clasp on a phone), a little to either side of the strap, each tipped its own way.
  return `<div class="op-pins" aria-hidden="true">${pins.map((p, i) => {
    const y = 124 - i * 17, x = i % 2 ? 6 : -6, r = [-12, 9, -5, 14, -9, 6, -14, 11][i % 8];
    return `<i class="op-pin${p.fresh ? ' is-new' : ''}" data-pin="${p.id}" style="--pc:${p.c};--px:${x}px;--py:${y}px;--pr:${r}deg"><b>${p.icon}</b><s></s></i>`;
  }).join('')}<button class="op-pinhit" type="button" style="--top:${124 - (pins.length - 1) * 17 - 8}px" aria-label="Your pins: ${pins.length}. Tap to see them" onclick="opPinsOpen(event)"></button></div>`;
}
/* Tap the lanyard where the pins hang (Jose, 2026-11-07: the whole strip, not each pin, so a near
   miss never scans the badge): a card lists them, each with its name, what earned it and the day.
   The opening waits while it is open. Before the badge has arrived, at Tap to enter, or once the
   badge was tapped, the tap goes on to the opening as before. */
function opPinsOpen(e){
  const t = (performance.now() - OP.t0) / 1000;
  if(!OP.el || OP.leaving || OP.gate || OP.tap !== null || (!OP.still && t - OP.wait < OP_BADGE_AT)) return;
  if(e){ e.stopPropagation(); e.preventDefault(); }
  if(OP.el.querySelector('.op-pincard')) return;
  const day = ms => { try{ return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }catch(err){ return ''; } };
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pins = openingPins().slice().reverse();
  const card = document.createElement('div');
  card.className = 'op-pincard';
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'opPinTitle');
  card.innerHTML = `<div class="op-pc-box">
      <h2 id="opPinTitle">Your pins</h2>
      <p class="op-pc-sub">${pins.length} of ${OP_PINS.length} earned in CoreCHI Practice</p>
      <ul>${pins.map(p => `<li><i class="op-pc-pin" style="--pc:${p.c}"><b>${p.icon}</b></i><span><b>${esc(p.name)}</b><small>${esc(p.note)}</small></span><time>${esc(day(p.at))}</time></li>`).join('')}</ul>
      <button class="op-pc-close" type="button">Back to your badge</button>
    </div>`;
  const close = ev => { if(ev){ ev.stopPropagation(); ev.preventDefault(); } card.remove(); try{ OP.el && OP.el.focus({ preventScroll: true }); }catch(err){} };
  card.addEventListener('click', ev => { ev.stopPropagation(); if(ev.target === card) close(ev); });
  card.querySelector('.op-pc-close').addEventListener('click', close);
  card.addEventListener('keydown', ev => { ev.stopPropagation(); if(ev.key === 'Escape') close(ev); });
  OP.el.appendChild(card);
  try{ card.querySelector('.op-pc-close').focus({ preventScroll: true }); }catch(err){}
}
// The new ones click on as the badge settles: from a little above and larger, down onto the strap,
// one after another, then a ring of light. d: seconds since the badge started to drop.
function opPinsFrame(d){
  const fresh = OP.el ? OP.el.querySelectorAll('.op-pin.is-new') : [];
  fresh.forEach((p, i) => {
    const k = opSpan(d, 1.0 + i * .28, 1.32 + i * .28), land = opOut(k);
    const bump = k >= 1 ? 0 : Math.sin(Math.PI * opSpan(k, .7, 1)) * .08;
    p.style.opacity = k > 0 ? Math.min(1, k * 3).toFixed(2) : '0';
    p.style.transform = `translate3d(var(--px),${((1 - land) * -14).toFixed(1)}px,0) rotate(var(--pr)) scale(${(1.7 - .7 * land - bump).toFixed(3)})`;
    const sp = p.querySelector('s'), g = opSpan(d, 1.32 + i * .28, 1.9 + i * .28);
    if(sp){ sp.style.opacity = g > 0 && g < 1 ? (1 - g).toFixed(2) : '0'; sp.style.transform = `scale(${(.6 + g * 1.4).toFixed(3)})`; }
    if(k >= 1) OP.pinsShown = true;
  });
  if(!fresh.length && d > 0) OP.pinsShown = true;
}
// Shown once: remembered when the opening closes, if they had their moment (or in Still).
function opPinsRemember(){
  if(!OP.pinsShown) return;
  const ids = openingPins().map(p => p.id);
  let seen = [];
  try{ seen = JSON.parse(opGet(OP_PINS_SEEN_KEY) || '[]'); }catch(e){}
  if(!Array.isArray(seen)) seen = [];
  const all = seen.concat(ids.filter(id => !seen.includes(id)));
  if(all.length !== seen.length) opSet(OP_PINS_SEEN_KEY, JSON.stringify(all));
}

// The pavilion's light follows the phone's clock: morning 5-11, midday 11-4 pm,
// evening and night from 4 pm to 5 am. Each look is its own loop in opening/;
// index.html's first script makes the same choice for the cover (data-op-look).
const OP_CLIPS = { morning: 'pavilion-morning-1', midday: 'pavilion-1', evening: 'pavilion-evening-1' };
function openingLook(h){
  if(h === undefined) h = new Date().getHours();
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 16 ? 'midday' : 'evening';
}
// Up and not yet gone: Home's hello waits while this is true (home-polish.js).
function hubOpeningUp(){ return !!OP.el; }

const opClamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const opSpan = (t, a, b) => opClamp((t - a) / (b - a));
const opSine = x => .5 - .5 * Math.cos(Math.PI * opClamp(x));
const opOut = x => 1 - Math.pow(1 - opClamp(x), 3);

function openingHtml(look){
  const clip = './opening/' + OP_CLIPS[look] + '.', n = openingNames(), photo = openingPhoto(), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<div class="op-scene">
      <video class="op-bg" muted playsinline loop preload="auto" disablepictureinpicture aria-hidden="true" poster="${clip}webp">
        <source src="${clip}mp4" type="video/mp4"><source src="${clip}webm" type="video/webm"></video>
      <div class="op-stage">
        <div class="op-ttl"><span class="op-logo"><button class="op-tour" type="button" aria-label="What the Hub is about: a 1-minute video" onclick="openingTourTap(event)"></button></span><span class="op-wm"><b><em>Interpreter</em> <strong>Hub</strong></b><small>HUMC LANGUAGE SERVICES</small></span></div>
        <div class="op-reader"><span class="op-lr"></span><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8.5 8.5a5 5 0 0 1 0 7M11.5 6a8.5 8.5 0 0 1 0 12M14.5 3.5a12 12 0 0 1 0 17"/><circle cx="5.5" cy="12" r="1.3" fill="#fff"/></svg></div>
        <div class="op-ring"></div>
        <div class="op-rig">
          <div class="op-lan"><span>INTERPRETER · INTERPRETER · INTERPRETER</span><i class="op-acc"></i></div>
          <svg class="op-clasp" viewBox="0 0 32 44" aria-hidden="true"><defs><linearGradient id="opSv" x1="0" x2="1"><stop offset="0" stop-color="#8d96a8"/><stop offset=".45" stop-color="#f4f6fa"/><stop offset=".6" stop-color="#c2c9d6"/><stop offset="1" stop-color="#7d8699"/></linearGradient></defs>
            <rect x="9" y="0" width="14" height="9" rx="2" fill="url(#opSv)"/><circle cx="16" cy="13" r="4" fill="none" stroke="url(#opSv)" stroke-width="2.5"/><path d="M16 17c-6 0-8 5-8 10 0 6 4 10 8 10s8-4 8-10c0-3-1-5-3-7" fill="none" stroke="url(#opSv)" stroke-width="3" stroke-linecap="round"/><rect x="13" y="35" width="6" height="9" rx="2" fill="url(#opSv)"/></svg>
          ${opPinsHtml()}
          <div class="op-conn"></div><div class="op-strap"><i></i></div>
          <div class="op-purp"><b>INTERPRETER</b></div>
          <div class="op-holder"><div class="op-slot"></div>
            <div class="op-card${photo ? ' has-photo' : ''}">
              <div class="op-pic">${typeof drSmileyArt === 'function' ? drSmileyArt('op-face') : ''}${photo
                // Over Dr. Smiley, shown once it has loaded; one that can't load leaves him there, and he doesn't step off it.
                ? `<img class="op-photo" src="${esc(photo)}" alt="" decoding="async" draggable="false" onload="this.classList.add('is-in');this.parentNode.classList.add('is-photo')" onerror="var c=this.closest('.op-card'),o=this.closest('.op');if(c)c.classList.remove('has-photo');if(o)o.classList.remove('op-photo-on');this.remove()">` : ''}</div>
              <div class="op-nm">${esc(n.card)}</div>
              <div class="op-rl">${esc(openingTitle())}</div>
              <div class="op-org"><img src="./hmh-mark.png" alt=""><div>Hackensack<br>Meridian <i>Health</i><br>Hackensack University<br>Medical Center</div></div>
              <div class="op-dept">Language Services</div>
            </div>
            <div class="op-glint"></div><div class="op-scan"></div>
          </div>
        </div>
        ${photo ? opDrHtml() : ''}
        ${openingAcctShow() ? `<button class="op-acct" type="button" onclick="openingAccount(event)">Log in or link your account</button>` : ''}
        <button class="op-tourline" type="button" onclick="openingTourTap(event)">Tap the logo: <b>what the Hub is about</b> · 1 min</button>
        <div class="op-cta">Tap your badge to begin</div>
        <div class="op-wel">${n.first ? 'Welcome in, ' + esc(n.first) : 'Welcome in'}</div>
      </div>
    </div>
    <div class="op-ring2"></div>`;
}

/* Start it. From index.html's first lines (a real start, already decided)
   or More's Replay (replay = true). */
function openingStart(replay){
  const root = document.documentElement;
  if(OP.el){ root.classList.remove('op-cover'); return; }
  root.classList.add('op-on');   // the top bar takes the scene's color (syncTheme in index.html, app.css --op-top) until the ring opens
  try{
    // The cover's look (index.html) on a real start; the clock's on a Replay.
    const look = OP_CLIPS[root.getAttribute('data-op-look')] && !replay ? root.getAttribute('data-op-look') : openingLook();
    root.setAttribute('data-op-look', look);
    const el = document.createElement('div');
    el.className = 'op op-' + look + (openingPhoto() ? ' op-photo-on' : '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Opening. Tap your badge to begin');
    el.tabIndex = -1;
    el.innerHTML = openingHtml(look);
    document.body.appendChild(el);
    OP.el = el; OP.tap = null; OP.cues = {}; OP.leaving = false; OP.pinsShown = false;
    OP.still = (typeof drStill === 'function' && drStill()) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    el.classList.toggle('is-still', OP.still);
    opMusicLoad();
    opMusicAtOpen();
    // Tap to enter (Jose, 2026-11-06): where the phone holds sound until a touch (iPhone), the badge
    // waits for one first, so the music plays while it drops. Not with Sound off, in Still, or where
    // the music already plays (Replay, a phone that allows it).
    OP.gate = !OP.still && !!OP.ac && OP.ac.state !== 'running'; OP.wait = 0;
    if(OP.gate){ el.querySelector('.op-cta').textContent = 'Tap to enter'; el.setAttribute('aria-label', 'Opening. Tap to enter'); }
    if(!OP.visBound){ OP.visBound = true; document.addEventListener('visibilitychange', () => { if(document.hidden) opMusicStop(.2); }); }
    opFit();
    window.addEventListener('resize', opFit);
    el.addEventListener('click', openingTap);
    el.addEventListener('keydown', e => {
      if(e.target && e.target.closest && e.target.closest('.op-acct, .op-pinhit, .op-tour, .op-tourline, .op-tv')) return;   // their own Enter is a click
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openingTap(); }
      else if(e.key === 'Escape'){ e.preventDefault(); openingFinish(true); }
    });
    // Its own Dr. Smiley rests on his smile frame, not on the engine's clock.
    opFace('smile');
    opDrStart();
    const v = el.querySelector('.op-bg');
    if(v && !OP.still){ v.addEventListener('playing', () => v.classList.add('is-on'), { once: true }); const p = v.play(); if(p && p.catch) p.catch(() => {}); }
    root.classList.remove('op-cover');
    window.__opMounted = true;
    try{ el.focus({ preventScroll: true }); }catch(e){}
    OP.t0 = performance.now();
    const loop = () => { if(!OP.el) return; opFrame((performance.now() - OP.t0) / 1000); OP.raf = requestAnimationFrame(loop); };
    loop();
  }catch(e){
    root.classList.remove('op-cover', 'op-on');
    if(OP.el){ OP.el.remove(); OP.el = null; }
  }
}

// The badge is drawn for a 390 x 844 screen and scaled to fit this one; the pavilion fills it all.
function opFit(){
  if(!OP.el) return;
  const k = Math.min(innerWidth / 390, innerHeight / 844);
  OP.el.style.setProperty('--op-k', k.toFixed(4));
}

function opFace(name){
  if(!OP.el || typeof DR_FACE_FRAMES === 'undefined') return;
  // Both of him when your photo is on: the one under it and the small seal that winks.
  const i = DR_FACE_FRAMES.indexOf(name);
  if(i >= 0) OP.el.querySelectorAll('.op-face .ds-sheet').forEach(s => s.setAttribute('x', String(-DR_FACE_W * i)));
}

function openingTap(){
  if(!OP.el || OP.leaving) return;
  const t = (performance.now() - OP.t0) / 1000;
  if(OP.tap !== null) return;
  // Tap to enter: this touch wakes the music, and the badge starts dropping.
  if(OP.gate){ opAudio(); opEnter(t); return; }
  // Before the badge has arrived: straight to Home.
  if(!OP.still && t - OP.wait < OP_BADGE_AT){ openingFinish(true); return; }
  OP.tap = t;
  OP.el.classList.add('is-tapped');   // the light on the logo stops: it no longer opens the film
  opAudio(); opMusicPlay();
  if(OP.still){
    // Still: straight to green, then Home fades in.
    OP.el.classList.add('is-green');
    opDrStill('grin');
    opSound('chime');
    setTimeout(() => openingFinish(true), 700);
  }
}

// Past Tap to enter: the badge's clock starts from here (OP.wait holds it back; the lockup keeps its own).
function opEnter(t){
  if(!OP.gate || !OP.el) return;
  OP.gate = false; OP.wait = Math.max(0, t - 1.3);
  OP.el.querySelector('.op-cta').textContent = 'Tap your badge to begin';
  OP.el.setAttribute('aria-label', 'Opening. Tap your badge to begin');
}
// An AudioContext made and woken inside a tap (phones allow sound only after one). Null with Sound off.
function opAudio(){
  if(!openingSoundOn()) return null;
  try{ OP.ac = OP.ac || new (window.AudioContext || window.webkitAudioContext)(); if(OP.ac.state !== 'running') OP.ac.resume(); }catch(e){ OP.ac = null; }
  return OP.ac;
}
// Try the music at once: made outside a tap, the AudioContext starts paused ('suspended') unless the
// phone allows sound before a touch; resume() then wakes it there, or waits for the tap (opAudio).
function opMusicAtOpen(){
  if(!openingSoundOn()) return;
  try{ OP.ac = OP.ac || new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ OP.ac = null; return; }
  opMusicPlay();
  if(OP.ac.state !== 'running'){ try{ const p = OP.ac.resume(); if(p && p.catch) p.catch(() => {}); }catch(e){} }
}
// The music file is fetched when the opening mounts (the saved copy, sw.js), decoded on the first play.
function opMusicLoad(){
  if(!openingSoundOn() || OP.musicData) return;
  OP.musicData = fetch(OP_MUSIC_URL).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
}
function opMusicPlay(){
  const AC = OP.ac;
  if(!AC || OP.mus || !OP.musicData || !openingSoundOn()) return;
  const m = OP.mus = { src: null, g: null, gone: false };
  // Older Safari has only the callback form; newer browsers also return a promise, caught here too.
  const decode = data => new Promise((ok, no) => { const p = AC.decodeAudioData(data.slice(0), ok, no); if(p && p.catch) p.catch(no); });
  OP.musicData.then(data => OP.musicBuf || (data && !m.gone ? decode(data) : null))
    .then(buf => {
      if(!buf) return;
      OP.musicBuf = buf;
      if(m.gone) return;
      const src = AC.createBufferSource(), g = AC.createGain(), t = AC.currentTime;
      src.buffer = buf; src.loop = true;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(OP_MUSIC_VOL, t + .6);
      src.connect(g); g.connect(AC.destination); src.start(t);
      m.src = src; m.g = g;
    }).catch(() => { OP.musicErr = true; OP.musicData = Promise.resolve(null); }); // a browser that can't decode it: no music, no error
}
// Fade it out over sec seconds (Home after the opening, a skip, the phone going to another app).
function opMusicStop(sec){
  const m = OP.mus; if(!m) return;
  OP.mus = null; m.gone = true;
  if(!m.src) return;
  try{
    const t = OP.ac.currentTime, p = m.g.gain;
    if(p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); }
    p.linearRampToValueAtTime(0, t + sec); m.src.stop(t + sec + .05);
  }catch(e){ try{ m.src.stop(); }catch(_){} }
}

// A little synthesized sound, only after the tap, quiet: the reader's beep, a chime, a soft swell.
function opSound(kind){
  const AC = OP.ac;
  if(!AC || !openingSoundOn()) return;
  try{
    const t = AC.currentTime, out = AC.createGain(); out.gain.value = .3; out.connect(AC.destination);
    const tone = (f, at, dur, vol, type = 'sine') => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vol, t + at + .01); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
      o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + dur + .05); };
    if(kind === 'beep') tone(1760, 0, .09, .25, 'triangle');
    if(kind === 'chime'){ tone(1318.5, 0, 1.2, .3); tone(1975.5, .09, 1.4, .25); tone(2637, .18, 1.1, .12); }
    if(kind === 'whoosh'){
      const n = Math.floor(AC.sampleRate * 1.4), buf = AC.createBuffer(1, n, AC.sampleRate), ch = buf.getChannelData(0);
      for(let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
      const src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 1.1);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .7); g.gain.exponentialRampToValueAtTime(.001, t + 1.35);
      src.connect(bp); bp.connect(g); g.connect(out); src.start(t);
    }
  }catch(e){}
}

/* One frame of the opening at t seconds. */
function opFrame(t){
  const el = OP.el; if(!el || OP.leaving) return;
  const $ = s => el.querySelector(s), o = (n, v) => { n.style.opacity = opClamp(v).toFixed(3); };
  const tap = OP.tap, a = tap === null ? -1 : t - tap, still = OP.still;
  if(still){
    // Everything already in place; the tap's green is a class (openingTap).
    $('.op-ttl b').style.setProperty('--r', '100%');
    o($('.op-ttl small'), 1); o($('.op-tourline'), tap === null ? 1 : 0); o($('.op-rig'), 1); o($('.op-reader'), 1); o($('.op-cta'), tap === null ? 1 : 0); o($('.op-wel'), tap === null ? 0 : 1); opAcctFade(tap === null ? 1 : 0);
    $('.op-lr').style.setProperty('--lc', tap === null ? '#ff8fa3' : '#5de3a0');
    if(tap !== null) opFace('wink');
    opDrStill(tap === null ? 'wave' : 'grin');
    OP.pinsShown = true;
    cancelAnimationFrame(OP.raf);
    return;
  }
  // Waiting at Tap to enter, the badge's clock holds still; if the audio wakes by itself, go on.
  if(OP.gate){ if(OP.ac && OP.ac.state === 'running') opEnter(t); else OP.wait = Math.max(0, t - 1.3); }
  // Held exactly at 1.3 while it waits: t - (t - 1.3) can come out a hair over 1.3, and the badge counted as dropped.
  const bt = OP.gate ? 1.3 : t - OP.wait;
  const gone = tap === null ? 0 : opSpan(a, 1.7, 2.0);
  // The lockup: the mark appears, the name is revealed left to right while its spacing settles, one slow sheen.
  const w = opSine(opSpan(t, .55, 1.95)), tb = $('.op-ttl b'), lg = $('.op-logo');
  o(lg, opSpan(t, .2, .6)); lg.style.transform = `scale(${(.86 + .14 * opOut(opSpan(t, .2, .8))).toFixed(3)})`;
  tb.style.setProperty('--r', `${(w * 116 - 16).toFixed(1)}%`);
  tb.style.setProperty('--ls', `${((1 - opOut(opSpan(t, .55, 2.1))) * .08).toFixed(3)}em`);
  tb.style.setProperty('--sh', `${(100 - 100 * opSine(opSpan(t, 2.0, 3.4))).toFixed(1)}%`);
  o($('.op-ttl small'), opSpan(t, 1.3, 1.9)); o($('.op-ttl'), 1 - gone);
  o($('.op-tourline'), opSpan(t, 1.3, 1.9) * (tap === null ? 1 : 1 - opSpan(a, 0, .2)));
  // The badge drops in, swings, catches the light; the tap lowers it onto the reader for a scan.
  const d = bt - 1.3, drop = opOut(opSpan(d, 0, .75));
  const sw = d > .5 ? Math.exp(-(d - .5) * 1.6) * Math.sin((d - .5) * 5.4) : 0;
  const lower = tap === null ? 0 : opSine(opSpan(a, 0, .5));
  const idle = tap === null ? opSpan(d, 2, 3) : 0;
  const ang = sw * 7 * (1 - lower) + Math.sin(t * .9) * .8 * idle, tw = sw * 16 * (1 - lower) + Math.sin(t * 1.1) * 2 * idle;
  $('.op-rig').style.transform = `translate3d(0,${(-640 * (1 - drop) + lower * 216).toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg)`;
  $('.op-holder').style.transform = `rotateY(${tw.toFixed(2)}deg) rotateX(${(sw * 4).toFixed(2)}deg)`;
  $('.op-glint').style.transform = `translate3d(${(-150 + 300 * opSine(opSpan(bt, 2.3, 3.1)) + tw * 3).toFixed(1)}px,0,0)`;
  o($('.op-glint'), .3 + Math.abs(tw) / 36 + .45 * Math.sin(Math.PI * opSpan(bt, 2.3, 3.1)));
  const scan = tap === null ? -1 : opSpan(a, .5, .95);
  $('.op-scan').style.transform = `translate3d(0,${(scan * 148).toFixed(1)}px,0)`; o($('.op-scan'), scan > 0 && scan < 1 ? 1 : 0);
  const green = tap !== null && a >= .95;
  // Dr. Smiley winks as it turns green.
  if(tap !== null){
    const f = a < .95 ? 'smile' : a < 1.0 ? 'wink1' : a < 1.05 ? 'wink2' : a < 1.5 ? 'wink' : a < 1.56 ? 'wink2' : a < 1.62 ? 'wink1' : 'smile';
    if(f !== OP.face){ OP.face = f; opFace(f); }
  }
  o($('.op-rig'), d > 0 ? 1 - opSpan(a, 1.75, 2.05) : 0);
  opPinsFrame(d);
  const gw = green ? Math.sin(Math.PI * opSpan(a, .95, 1.4) * .5 + (a > 1.2 ? Math.PI * .5 * opSpan(a, 1.2, 1.8) : 0)) : 0;
  $('.op-rig').style.filter = gw > .01 ? `drop-shadow(0 0 ${(gw * 10).toFixed(1)}px rgba(93,227,160,.95)) drop-shadow(0 0 ${(gw * 24).toFixed(1)}px rgba(93,227,160,.7))` : '';
  // Access granted: a pulse of green light runs up the lanyard.
  const up = opSpan(a, .95, 1.55);
  $('.op-acc').style.transform = `translate3d(0,${(452 - up * 600).toFixed(1)}px,0)`; o($('.op-acc'), green && up < 1 ? 1 : 0);
  $('.op-lan').style.boxShadow = gw > .01 ? `inset 2px 0 0 rgba(255,255,255,.12),inset -2px 0 0 rgba(0,0,0,.25),0 0 ${(gw * 14).toFixed(1)}px rgba(93,227,160,${(gw * .9).toFixed(2)})` : '';
  o($('.op-reader'), opSpan(d, .5, 1.1) * (1 - gone));
  opDrFrame(d, tap === null ? -1 : a, gone);
  $('.op-reader').style.transform = `translate3d(0,${((1 - opOut(opSpan(d, .5, 1.2))) * 18).toFixed(1)}px,0)`;
  $('.op-lr').style.setProperty('--lc', green ? '#5de3a0' : scan > 0 ? '#9ff6ff' : `rgba(255,143,163,${(.55 + .35 * Math.sin(t * 4)).toFixed(2)})`);
  const r = opSpan(a, .95, 1.65);
  o($('.op-ring'), green ? .9 * (1 - r) : 0); $('.op-ring').style.transform = `scale(${(1 + r * 1.9).toFixed(3)},${(1 + r * 3.2).toFixed(3)})`;
  o($('.op-cta'), OP.gate ? opSpan(t, .9, 1.4) * (.65 + .35 * Math.cos((t - 1.4) * 2.6))
    : opSpan(d, 1.6, 2) * (tap === null ? .65 + .35 * Math.cos((bt - 3.3) * 2.6) : 1 - opSpan(a, 0, .2)));
  opAcctFade(OP.gate ? opSpan(t, .9, 1.4) : opSpan(d, 1.6, 2) * (tap === null ? 1 : 1 - opSpan(a, 0, .2)));
  o($('.op-wel'), tap === null ? 0 : opSpan(a, 1.05, 1.3) * (1 - opSpan(a, 1.75, 2.05)));
  $('.op-wel').style.transform = `translate3d(0,${(tap === null ? 10 : (1 - opOut(opSpan(a, 1.05, 1.5))) * 10).toFixed(1)}px,0)`;
  if(tap === null) return;
  // The sounds, each once.
  if(a > .5 && !OP.cues.b){ OP.cues.b = 1; opSound('beep'); }
  if(a > .95 && !OP.cues.c){ OP.cues.c = 1; opSound('chime'); }
  if(a > 1.75 && !OP.cues.w){ OP.cues.w = 1; opSound('whoosh'); }
  // Into the app: the green ring grows from the reader and the real Home shows inside it.
  if(a >= 1.7){
    if(!OP.ring){
      const rr = $('.op-reader').getBoundingClientRect(), cx = rr.left + rr.width / 2, cy = rr.top + rr.height / 2;
      OP.ring = { cx, cy, max: Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 30 };
      el.classList.add('is-opening');
      document.documentElement.classList.remove('op-on');   // Home shows through the ring: its own top bar and background come back
    }
    const R = Math.pow(opSpan(a, 1.7, 2.5), 1.7) * OP.ring.max, { cx, cy } = OP.ring, scene = $('.op-scene'), rg = $('.op-ring2');
    const m = `radial-gradient(circle ${R.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, transparent calc(100% - 1px), #000 100%)`;
    scene.style.webkitMaskImage = m; scene.style.maskImage = m;
    rg.style.transform = `translate3d(${(cx - R).toFixed(1)}px,${(cy - R).toFixed(1)}px,0)`;
    rg.style.width = rg.style.height = (2 * R).toFixed(1) + 'px';
    o(rg, 1 - opSpan(a, 2.15, 2.5));
  }
  if(a >= 2.5) openingFinish(false);
}

/* ---------- Log in or link your account, on the opening ----------
   Jose, 2026-11-06. Only on a phone not signed in to an account (ih_account,
   features/account.js). It shows with "Tap your badge to begin" and leaves
   with it on the tap. Tapping it closes the opening (the fade, as a skip) and
   opens the sign-in that fits this phone: already in the team, More's Your
   account card (email, then the 6 numbers: this phone becomes the account);
   not in the team yet, the team-code screen's Sign in with email (an account
   already in the team, on a new phone). */
function openingAcctShow(){
  try{ const a = JSON.parse(opGet('ih_account') || 'null'); return !(a && a.uid); }catch(e){ return true; }
}
// Seen, and tappable, only while it is showing; under it, a tap is the opening's own.
function opAcctFade(v){
  const b = OP.el && OP.el.querySelector('.op-acct');
  if(!b) return;
  b.style.opacity = opClamp(v).toFixed(3);
  const on = v > .5;
  if(b.dataset.on !== String(on)){ b.dataset.on = String(on); b.style.pointerEvents = on ? 'auto' : 'none'; b.tabIndex = on ? 0 : -1; }
}
function openingAccount(e){
  if(e){ e.preventDefault(); e.stopPropagation(); }
  if(!OP.el || OP.leaving) return;
  openingFinish(true);
  setTimeout(() => {
    const member = typeof isHubMember === 'function' && isHubMember();
    if(!member && typeof showAccessLock === 'function'){
      showAccessLock('join');
      try{ accountLockToggle(true); }catch(err){}
      return;
    }
    try{ openMoreSheet(); moreSubOpen('account'); }catch(err){ return; }
    const f = document.getElementById('acctCode') || document.getElementById('acctEmail');
    if(f && (typeof prefersAutoFocus !== 'function' || prefersAutoFocus())) setTimeout(() => { try{ f.focus({ preventScroll: true }); }catch(err){} }, 400);
  }, 300);
}

/* Take it down and hand over to Home. fade: a 260 ms fade (a skip, Escape, Still). */
function openingFinish(fade){
  const el = OP.el; if(!el || OP.leaving) return;
  OP.leaving = true;
  cancelAnimationFrame(OP.raf);
  window.removeEventListener('resize', opFit);
  opMusicStop(OP.tap === null ? .4 : OP_MUSIC_FADE);
  opPinsRemember();
  const pc = el.querySelector('.op-pincard'); if(pc) pc.remove();
  if(OP_TOUR.el && el.contains(OP_TOUR.el)) openingTourClose();
  const end = () => {
    opDrStop();
    el.remove();
    document.documentElement.classList.remove('op-on');
    if(OP.el === el){ OP.el = null; OP.ring = null; OP.face = null; OP.leaving = false; }
    try{ window.dispatchEvent(new Event('hub-opening-done')); }catch(e){}
  };
  if(fade){ el.classList.add('is-leaving'); setTimeout(end, 270); }
  else end();
}

/* ---------- Dr. Smiley beside the reader (your photo on the badge) ----------
   With your photo on the badge he steps off it and stands at the bottom right,
   by the reader (Jose, 2026-11-06, his own clips): a gentle wave, looping,
   while the badge drops and waits; on green, a big grin and wave. Each clip is a
   video with his colours on top and a black-and-white matte below (made by
   docs/mockups/opening/smiley-body/build.py); each new frame is drawn onto a
   canvas with the matte as its see-through amount, which every browser can do.
   His still shows until a clip has drawn, and is all there is in Still. */
const OP_DR_CLIPS = { wave: './opening/smiley-wave-1.', grin: './opening/smiley-grin-1.' };
function opDrHtml(){
  return `<div class="op-dr" aria-hidden="true"><i class="op-dr-floor"></i><img class="op-dr-still" src="${OP_DR_CLIPS.wave}webp" alt="" draggable="false"><canvas class="op-dr-cv"></canvas></div>`;
}
function opDrStill(k){
  const img = OP.el && OP.el.querySelector('.op-dr-still');
  if(img && !img.src.endsWith(OP_DR_CLIPS[k].slice(1) + 'webp')) img.src = OP_DR_CLIPS[k] + 'webp';
}
function opDrStart(){
  const box = OP.el && OP.el.querySelector('.op-dr');
  if(!box || OP.still) return;
  const mk = (k, loop) => {
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = loop; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disablePictureInPicture = true;
    v.innerHTML = `<source src="${OP_DR_CLIPS[k]}mp4" type="video/mp4"><source src="${OP_DR_CLIPS[k]}webm" type="video/webm">`;
    v.load();
    return v;
  };
  OP.dr = { box, cv: box.querySelector('.op-dr-cv'), v: { wave: mk('wave', true), grin: mk('grin', false) }, cur: 'wave', on: false, last: -1, buf: null, out: null };
}
// Draw the clip's newest frame: colours from the top half, see-through amount from the matte below.
// On the graphics chip (WebGL: the frame goes up as a texture, a tiny shader takes alpha from the
// matte), so nothing is read back; where WebGL is missing, the same on a 2D canvas, a pixel at a time.
function opDrGl(dr){
  const gl = dr.cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if(!gl) return null;
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; };
  const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}');
  const fs = sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D t;varying vec2 u;void main(){vec3 c=texture2D(t,vec2(u.x,u.y*.5)).rgb;float a=texture2D(t,vec2(u.x,.5+u.y*.5)).r;gl_FragColor=vec4(c*a,a);}');
  if(!vs || !fs) return null;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for(const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return gl;
}
function opDrDraw(){
  const dr = OP.dr, v = dr.v[dr.cur];
  if(v.readyState < 2 || v.currentTime === dr.last || !v.videoWidth) return;
  dr.last = v.currentTime;
  try{
    const w = v.videoWidth, h = v.videoHeight >> 1;
    if(dr.cv.width !== w || dr.cv.height !== h){ dr.cv.width = w; dr.cv.height = h; }
    if(dr.gl === undefined) dr.gl = opDrGl(dr);
    if(dr.gl){
      const gl = dr.gl;
      gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      if(!dr.buf){
        dr.buf = document.createElement('canvas'); dr.buf.width = w; dr.buf.height = h * 2;
        dr.bx = dr.buf.getContext('2d', { willReadFrequently: true });
        dr.cx = dr.cv.getContext('2d'); dr.out = dr.cx.createImageData(w, h); dr.out32 = new Uint32Array(dr.out.data.buffer);
      }
      dr.bx.drawImage(v, 0, 0, w, h * 2);
      // A pixel at a time as one 32-bit number (bytes R,G,B,A): its colour, and the matte's red as its alpha.
      const src = new Uint32Array(dr.bx.getImageData(0, 0, w, h * 2).data.buffer), out = dr.out32, n = w * h;
      for(let i = 0; i < n; i++) out[i] = (src[i] & 0xFFFFFF) | ((src[n + i] & 0xFF) << 24);
      dr.cx.putImageData(dr.out, 0, 0);
    }
    if(!dr.box.classList.contains('is-live')) dr.box.classList.add('is-live');
  }catch(e){ opDrStop(); }   // a browser that won't let us draw the frame: his still stays
}
// Each frame of the opening: he comes in with the reader, waves, and grins on green (a: seconds since the tap, -1 before).
function opDrFrame(d, a, gone){
  const box = OP.el && OP.el.querySelector('.op-dr'); if(!box) return;
  const inn = opSpan(d, .5, 1.1);
  box.style.opacity = (inn * (1 - gone)).toFixed(3);
  box.style.transform = `translate3d(0,${((1 - opOut(inn)) * 14).toFixed(1)}px,0)`;
  const dr = OP.dr; if(!dr) return;
  if(!dr.on && inn > 0){ dr.on = true; const p = dr.v.wave.play(); if(p && p.catch) p.catch(() => {}); }
  if(a >= .95 && dr.cur !== 'grin'){
    dr.cur = 'grin'; dr.last = -1; dr.v.wave.pause(); opDrStill('grin');
    try{ dr.v.grin.currentTime = 0; }catch(e){}
    const p = dr.v.grin.play(); if(p && p.catch) p.catch(() => {});
  }
  if(dr.on) opDrDraw();
}
function opDrStop(){
  const dr = OP.dr; OP.dr = null;
  if(!dr) return;
  for(const k in dr.v){ try{ dr.v[k].pause(); dr.v[k].removeAttribute('src'); dr.v[k].innerHTML = ''; dr.v[k].load(); }catch(e){} }
}

/* ---------- The tour: the 1-minute video, from the logo ----------
   Jose, 2026-12-16; docs/features/hub-tour.md. A play badge on the logo and the line under the name
   ("Tap the logo: what the Hub is about · 1 min", always there) open a player over the opening;
   a tap anywhere else still enters. The video is the promo's 60-second cut, kept in the Hub's
   Firebase storage under tour/ (storage.rules: joined phones read it; it is uploaded in the
   console, never from the app), asked for only on the tap and never kept offline (sw.js lets
   Firebase pass). Sound starts with the tap; with the opening's Sound off it starts muted. Enter
   the Hub goes straight in (a skip); the X goes back to the opening as it was. More's Opening
   card opens the same player over the app, without Enter the Hub. Nothing is stored. */
const OP_TOUR_PATH = 'tour/hub-tour.mp4', OP_TOUR_POSTER = './opening/tour-poster.webp', OP_TOUR_WAIT = 12000;
const OP_TOUR = { el: null, v: null, url: null, tok: null, music: false, bg: false, from: null, visBound: false };
const OP_TOUR_ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7.2v9.6c0 .6.7 1 1.2.6l7.1-4.8c.4-.3.4-.9 0-1.2l-7.1-4.8C9.7 6.2 9 6.6 9 7.2z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path class="op-tv-on" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/><path class="op-tv-off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  turn: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="9" width="18" height="11" rx="2.2"/><path d="M18.5 14.5h.01"/><path d="M7 6.5A7 7 0 0117 5.5M15 3.2l2 2.3-2.4 1.8"/></svg>',
};
const opTourTime = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const opShown = n => !n || parseFloat(getComputedStyle(n).opacity) > .5;

// The logo's button and the line: the player only while they show and before the badge is
// tapped; otherwise the tap is left to the opening (it carries on to openingTap).
function openingTourTap(e){
  const el = OP.el, n = e && e.currentTarget;
  if(!el || OP.leaving || OP.tap !== null || !n) return;
  if(n.classList.contains('op-tour') ? !(opShown(n.parentElement) && opShown(el.querySelector('.op-ttl'))) : !opShown(n)) return;
  openingTourOpen(e);
}

function openingTourOpen(e){
  if(e){ e.stopPropagation(); e.preventDefault(); }
  if(OP_TOUR.el) return;
  const host = OP.el && !OP.leaving ? OP.el : null, I = OP_TOUR_ICON;
  const d = document.createElement('div');
  d.className = 'op-tv' + (host ? '' : ' is-solo');
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'opTvTitle');
  d.innerHTML = `<button class="op-tv-x" type="button" aria-label="Close the video">${I.close}</button>
    <div class="op-tv-box">
      <p class="op-tv-k">Interpreter Hub · 1 min</p>
      <h2 class="op-tv-t" id="opTvTitle">What the Hub is about</h2>
      <div class="op-tv-frame">
        <video class="op-tv-v" playsinline preload="none" poster="${OP_TOUR_POSTER}" disablepictureinpicture></video>
        <button class="op-tv-play" type="button"><i>${I.play}</i><span>Play</span></button>
        <div class="op-tv-wait" aria-hidden="true"></div>
        <div class="op-tv-msg" role="status"><p></p><button class="op-tv-retry" type="button">Try again</button></div>
      </div>
      <div class="op-tv-bar" aria-hidden="true"><i></i></div>
      <div class="op-tv-time" aria-hidden="true"><span class="op-tv-now">0:00</span><span class="op-tv-len">1:12</span></div>
      <div class="op-tv-row">
        <button class="op-tv-b op-tv-snd" type="button" aria-pressed="false">${I.sound}<span>Sound on</span></button>
        <button class="op-tv-b op-tv-full" type="button" aria-disabled="true">${I.full}<span>Full screen</span></button>
      </div>
      <p class="op-tv-hint">${I.turn}Full screen, then turn your phone sideways</p>
    </div>
    ${host ? '<button class="op-tv-go" type="button">Enter the Hub</button>' : ''}`;
  const v = d.querySelector('video'), $ = s => d.querySelector(s);
  OP_TOUR.el = d; OP_TOUR.v = v; OP_TOUR.from = host ? null : document.activeElement;
  v.muted = !openingSoundOn();
  opTourSound();
  // Its own taps and keys stay its own: the opening under it never sees them.
  d.addEventListener('click', ev => ev.stopPropagation());
  d.addEventListener('keydown', ev => { ev.stopPropagation(); if(ev.key === 'Escape'){ ev.preventDefault(); openingTourClose(); } });
  $('.op-tv-x').addEventListener('click', () => openingTourClose());
  $('.op-tv-frame').addEventListener('click', ev => { if(!ev.target.closest('.op-tv-msg')) opTourToggle(); });
  $('.op-tv-retry').addEventListener('click', () => { OP_TOUR.url = null; opTourLoad(); });
  $('.op-tv-snd').addEventListener('click', () => { v.muted = !v.muted; opTourSound(); });
  $('.op-tv-full').addEventListener('click', opTourFull);
  if(host) $('.op-tv-go').addEventListener('click', () => { openingTourClose(); openingFinish(true); });
  v.addEventListener('playing', () => { d.classList.remove('is-wait'); opTourState('playing'); });
  v.addEventListener('pause', () => { if(!v.ended && v.getAttribute('src')) opTourState('paused'); });
  v.addEventListener('ended', () => opTourState('ended'));
  v.addEventListener('waiting', () => d.classList.add('is-wait'));
  v.addEventListener('canplay', () => d.classList.remove('is-wait'));
  v.addEventListener('loadedmetadata', () => { $('.op-tv-full').removeAttribute('aria-disabled'); if(isFinite(v.duration)) $('.op-tv-len').textContent = opTourTime(v.duration); });
  v.addEventListener('timeupdate', () => {
    const k = v.duration > 0 ? Math.min(1, v.currentTime / v.duration) : 0;
    $('.op-tv-bar i').style.transform = `scaleX(${k.toFixed(4)})`; $('.op-tv-now').textContent = opTourTime(v.currentTime);
  });
  v.addEventListener('error', () => { if(v.getAttribute('src')) opTourFail('op/media'); });
  if(!OP_TOUR.visBound){ OP_TOUR.visBound = true; document.addEventListener('visibilitychange', () => { if(document.hidden && OP_TOUR.v) OP_TOUR.v.pause(); }); }
  (host || document.body).appendChild(d);
  // The opening behind it rests: its music fades out, its loop holds (it is under the blur).
  if(host){
    if(OP.mus){ opMusicStop(.15); OP_TOUR.music = true; }
    const bg = host.querySelector('.op-bg'); if(bg && !bg.paused){ bg.pause(); OP_TOUR.bg = true; }
  }
  // A play() inside the tap, before the address arrives: on an iPhone the tap's permission for
  // sound stays with this video, so the play() once it has its address can have sound.
  try{ const p = v.play(); if(p && p.catch) p.catch(() => {}); }catch(err){}
  try{ $('.op-tv-x').focus({ preventScroll: true }); }catch(err){}
  opTourLoad();
}

// The video's address, from Firebase storage, asked for only now; kept for the rest of this run.
function opTourLoad(){
  const v = OP_TOUR.v; if(!v) return;
  const tok = OP_TOUR.tok = {};
  opTourState('loading');
  const url = OP_TOUR.url ? Promise.resolve(OP_TOUR.url) : new Promise((ok, no) => {
    const timer = setTimeout(() => no({ code: 'op/timeout' }), OP_TOUR_WAIT);
    const ready = typeof hubAuthReady !== 'undefined' ? hubAuthReady : Promise.resolve();
    ready.then(() => {
      if(typeof storage === 'undefined' || !storage) throw { code: 'op/no-storage' };
      return storage.ref().child(OP_TOUR_PATH).getDownloadURL();
    }).then(u => { clearTimeout(timer); ok(u); }, err => { clearTimeout(timer); no(err); });
  });
  url.then(u => {
    if(OP_TOUR.tok !== tok || OP_TOUR.v !== v) return;
    OP_TOUR.url = u;
    v.src = u;
    const p = v.play();
    // Held back (the phone wants a tap of its own for sound): the Play button on the title picture.
    if(p && p.catch) p.catch(err => { if(OP_TOUR.tok === tok && OP_TOUR.v === v && v.paused && err && err.name !== 'AbortError') opTourState(err.name === 'NotAllowedError' ? 'held' : 'paused'); });
  }, err => { if(OP_TOUR.tok === tok && OP_TOUR.v === v) opTourFail(err && err.code); });
}

function opTourFail(code){
  const d = OP_TOUR.el; if(!d) return;
  const team = code === 'storage/unauthorized', none = code === 'storage/object-not-found';
  d.querySelector('.op-tv-msg p').textContent = team ? 'The tour plays once this phone has joined the team.'
    : none ? 'The tour isn\'t uploaded yet.'
    : code === 'op/media' && navigator.onLine !== false ? 'The video didn\'t load. Try again.'
    : 'The tour needs a connection. Try again when you\'re online.';
  d.classList.toggle('no-retry', team || none);
  d.classList.remove('is-wait');
  opTourState('error');
}

// loading, playing, paused, held (the phone held it back), ended, error.
function opTourState(st){
  const d = OP_TOUR.el; if(!d) return;
  // A file that can't load also fires pause and rejects its play() after its error: the message
  // stays until Try again (loading).
  if(d.dataset.st === 'error' && st !== 'loading') return;
  d.dataset.st = st;
  const b = d.querySelector('.op-tv-play'), label = st === 'ended' ? 'Watch again' : 'Play';
  b.querySelector('span').textContent = label; b.setAttribute('aria-label', label === 'Play' ? 'Play the video' : 'Watch it again');
}

function opTourToggle(){
  const v = OP_TOUR.v, d = OP_TOUR.el; if(!v || !d) return;
  const st = d.dataset.st;
  if(st === 'playing'){ v.pause(); return; }
  if(st === 'paused' || st === 'held' || st === 'ended'){
    if(st === 'ended') v.currentTime = 0;
    const p = v.play(); if(p && p.catch) p.catch(() => {});
  }
}

function opTourSound(){
  const v = OP_TOUR.v, b = OP_TOUR.el && OP_TOUR.el.querySelector('.op-tv-snd'); if(!v || !b) return;
  b.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
  b.classList.toggle('is-off', v.muted);
  b.querySelector('span').textContent = v.muted ? 'Sound off' : 'Sound on';
}

// Full screen: an iPhone's own player (turn the phone sideways for the wide picture, as the hint
// says); elsewhere the page's full screen, turned sideways where the phone allows it.
function opTourFull(){
  const v = OP_TOUR.v; if(!v || v.readyState < 1) return;
  if(v.paused && !v.ended){ const p = v.play(); if(p && p.catch) p.catch(() => {}); }
  try{
    if(!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && v.webkitEnterFullscreen){ v.webkitEnterFullscreen(); return; }
    const r = v.requestFullscreen ? v.requestFullscreen() : v.webkitRequestFullscreen ? v.webkitRequestFullscreen() : null;
    if(r && r.then) r.then(() => { try{ const q = screen.orientation.lock('landscape'); if(q && q.catch) q.catch(() => {}); }catch(err){} }).catch(() => {});
  }catch(err){}
}

function openingTourClose(){
  const d = OP_TOUR.el, v = OP_TOUR.v; if(!d) return;
  OP_TOUR.el = OP_TOUR.v = OP_TOUR.tok = null;
  try{ if(document.fullscreenElement === v) document.exitFullscreen(); }catch(err){}
  try{ screen.orientation.unlock(); }catch(err){}
  try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(err){}
  d.remove();
  const host = OP.el && !OP.leaving ? OP.el : null;
  if(host){
    if(OP_TOUR.bg){ const bg = host.querySelector('.op-bg'); if(bg){ const p = bg.play(); if(p && p.catch) p.catch(() => {}); } }
    if(OP_TOUR.music) opMusicPlay();
    try{ host.focus({ preventScroll: true }); }catch(err){}
  }else if(OP_TOUR.from && OP_TOUR.from.isConnected){ try{ OP_TOUR.from.focus({ preventScroll: true }); }catch(err){} }
  OP_TOUR.music = OP_TOUR.bg = false; OP_TOUR.from = null;
}

/* ---------- More's Opening card: on / off, Sound, the badge photo, the badge title, Replay ---------- */
function openingMoreHtml(){
  const on = openingOn(), snd = openingSoundOn(), t = opGet(OP_TITLE_KEY) || '';
  const pic = openingPhotoOn() && !!openingMyPhoto();
  const sw = (id, val, label, sub, fn) => `
      <div class="ta-switchrow"><span><b>${label}</b><br><small>${sub}</small></span>
        <button class="ta-switch is-calm" id="${id}" type="button" role="switch" aria-checked="${val ? 'true' : 'false'}" aria-label="${label}" onclick="${fn}(this.getAttribute('aria-checked') !== 'true')"></button></div>`;
  return `<div class="op-more">
    <div class="home-sec-head"><h3>Opening</h3></div>
    <div class="op-more-card">
      ${sw('opOnSwitch', on, 'Badge opening', 'Your badge, every time the Hub starts', 'openingSetOn')}
      ${sw('opSoundSwitch', snd, 'Sound', 'Soft music, a beep and a chime', 'openingSetSound')}
      ${sw('opPhotoSwitch', pic, 'My photo on the badge', 'The photo you added with your name, in place of Dr. Smiley', 'openingSetPhoto')}
      <label class="op-more-title"><b>Badge title</b>
        <input id="opTitleInput" type="text" maxlength="${OP_TITLE_MAX}" placeholder="${OP_TITLE_DEFAULT}" value="${t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}" autocomplete="off" onchange="openingSetTitle(this.value)"></label>
      <button class="btn btn-ghost" type="button" onclick="openingReplay()">Replay the opening</button>
      <button class="btn btn-ghost" type="button" onclick="openingTourOpen(event)">Watch the 1-minute tour</button>
    </div>
  </div>`;
}
function opSwitch(id, v){ const b = document.getElementById(id); if(b) b.setAttribute('aria-checked', v ? 'true' : 'false'); }
function openingSetOn(v){ opSet(OP_KEY, v ? null : 'off'); opSwitch('opOnSwitch', v); }
function openingSetSound(v){ opSet(OP_SOUND_KEY, v ? null : 'off'); opSwitch('opSoundSwitch', v); }
function openingSetPhoto(v){
  if(v && !openingMyPhoto()){
    // No photo yet: it stays off, and says where to add one.
    opSwitch('opPhotoSwitch', false);
    if(typeof showToast === 'function') showToast('Add a photo first: tap your initial at the top right, next to your name.');
    return;
  }
  opSet(OP_PHOTO_KEY, v ? 'on' : null); opSwitch('opPhotoSwitch', v);
  if(typeof showToast === 'function') showToast(v ? 'Your photo is on your badge.' : 'Dr. Smiley is back on your badge.');
}
function openingSetTitle(v, quiet){
  const t = String(v || '').replace(/\s+/g, ' ').trim().slice(0, OP_TITLE_MAX);
  opSet(OP_TITLE_KEY, t && t !== OP_TITLE_DEFAULT ? t : null);
  if(!quiet && typeof showToast === 'function') showToast(`Your badge says “${openingTitle()}”.`);
}
function openingReplay(){
  if(typeof examTimer !== 'undefined' && examTimer){ if(typeof showToast === 'function') showToast('Not during a timed exam.'); return; }
  const i = document.getElementById('opTitleInput'); if(i) openingSetTitle(i.value, true);
  opAudio(); // inside this tap, so the music can play while the badge waits
  try{ closeMoreSheet(); }catch(e){}
  try{ if(typeof goHome === 'function') goHome(); }catch(e){}
  setTimeout(() => openingStart(true), 60);
}
