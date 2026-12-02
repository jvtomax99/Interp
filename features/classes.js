/* Classes (docs/features/classes.md): Jose's slide decks as mini classes to
   watch and hear, slide by slide. A class is a folder in the repo,
   classes/<id>/ (class.json, slides/, audio/), named in classes/list.json;
   the format is in the feature note and held by tests/suites/classes-format.mjs.

   Two screens, both on the history stack so Back retraces them: the library
   ('classes', a card per class) and the player ('class', one slide at a
   time: the picture as designed, Listen, Back and Next, swipe, the slide's
   English and Spanish text below at reading size). Turned sideways on a
   phone, the picture fills the screen (app.css, "Classes").

   Nothing plays by itself: Listen plays that slide's clip, English then
   Spanish, and moving to another slide or screen stops it. Where you are in
   each class stays on this phone only (ih_classPlace), never in Firestore.
   Loaded by a plain <script src> before index.html's own script: top-level
   declarations only, and the keyboard listener checks its names with typeof
   (tests/suites/load-order.cjs). */

/* ---------- Classes ---------- */

const CLS = { list: null, loading: null, failed: false, id: null, at: 0 };
const CLS_PLACE_KEY = 'ih_classPlace';
// A narration clip is 0.1 to 0.4 MB; on weak hospital Wi-Fi it can take a few
// seconds. Past this, Listen gives up and says so (no phone-voice stand-in:
// a minute of robot voice is worse than none).
const CLS_CLIP_WAIT = 12000;
const CLS_AUDIO = { ac: null, got: {}, src: null, seq: 0, state: 'idle', note: '' };

function clsLoad(){
  if(CLS.list || CLS.loading) return CLS.loading;
  CLS.failed = false;
  const json = url => fetch(url).then(r => { if(!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  CLS.loading = json('classes/list.json')
    .then(ids => Promise.all(ids.map(id => json(`classes/${id}/class.json`).catch(() => null))))
    .then(list => { CLS.list = list.filter(c => c && Array.isArray(c.slides) && c.slides.length); })
    .catch(() => { CLS.failed = true; })
    .then(() => { CLS.loading = null; clsRedraw(); });
  return CLS.loading;
}
function clsRetry(){ CLS.failed = false; clsLoad(); clsRedraw(); }
function clsRedraw(){
  if(typeof activeCategory !== 'undefined' && (activeCategory === 'classes' || activeCategory === 'class' || activeCategory === 'class-words' || activeCategory === 'class-check')) renderContent();
}
function clsFind(id){ return (CLS.list || []).find(c => c.id === id) || null; }
function clsUrl(c, path){ return `classes/${c.id}/${path}`; }

// Where you are: { lvad: 6 } (a slide index), on this phone only.
function clsPlaces(){
  try{ return JSON.parse(localStorage.getItem(CLS_PLACE_KEY) || '{}') || {}; }catch(e){ return {}; }
}
function clsSavePlace(id, at){
  try{ const p = clsPlaces(); p[id] = at; localStorage.setItem(CLS_PLACE_KEY, JSON.stringify(p)); }catch(e){}
}

function clsMinutes(c){
  const s = c.slides.reduce((t, x) => t + (x.seconds || 0), 0);
  return Math.max(1, Math.round(s / 60));
}
function clsClock(sec){
  const s = Math.round(sec || 0);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/* ---- Opening and moving ---- */
function clsOpen(id, from){
  const c = clsFind(id);
  if(!c) return;
  clsHush();
  CLS.id = id;
  const saved = clsPlaces()[id];
  CLS.at = from === 0 ? 0 : Math.min(Math.max(0, saved | 0), c.slides.length - 1);
  setCategory('class');
  window.scrollTo(0, 0);
}
// "All classes": back to the library. Came from it? Then it's Back, so the
// library's own Back still leads where you were before.
function clsUp(){
  clsHush();
  const prev = typeof navStack !== 'undefined' && navStack[navStack.length - 1];
  if(prev && prev.id === 'classes'){ try{ history.back(); return; }catch(e){} }
  setCategory('classes');
}
function clsGo(step){
  const c = clsFind(CLS.id);
  if(!c) return;
  const at = Math.min(Math.max(0, CLS.at + step), c.slides.length - 1);
  if(at === CLS.at) return;
  clsHush();
  CLS.at = at;
  clsSavePlace(c.id, at);
  // The control you used keeps the focus across the redraw (keyboard, screen reader).
  const a = document.activeElement, keep = a && a.matches && a.matches('.cls-nav, .cls-listen')
    ? (a.classList.contains('cls-listen') ? '.cls-listen' : `.cls-nav[aria-label="${a.getAttribute('aria-label')}"]`) : '';
  renderContent();
  if(keep){ const k = document.querySelector('#content ' + keep); if(k && !k.disabled) k.focus({ preventScroll: true }); }
  // Read down the text and tapped Next: the new slide starts at its picture,
  // just under the top bar (sideways the picture is the whole screen anyway).
  const stage = document.querySelector('#content .cls-stage');
  const bar = document.querySelector('.topbar-global');
  const under = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
  if(stage && getComputedStyle(stage).position !== 'fixed' && stage.getBoundingClientRect().top < under + 4){
    window.scrollTo(0, Math.max(0, window.scrollY + stage.getBoundingClientRect().top - under - 13));
  }
}
// Swipe on the picture: a clear sideways move, not a scroll.
function clsTouchStart(e){
  const t = e.touches && e.touches.length === 1 && e.touches[0];   // two fingers are a pinch, not a swipe
  CLS.touch = t ? { x: t.clientX, y: t.clientY } : null;
}
function clsTouchEnd(e){
  const s = CLS.touch, t = e.changedTouches && e.changedTouches[0];
  CLS.touch = null;
  if(!s || !t) return;
  const dx = t.clientX - s.x, dy = t.clientY - s.y;
  if(Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) clsGo(dx < 0 ? 1 : -1);
}
document.addEventListener('keydown', e => {
  if(typeof activeCategory === 'undefined' || activeCategory !== 'class') return;
  if(e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
  if(e.key === 'ArrowRight'){ e.preventDefault(); clsGo(1); }
  else if(e.key === 'ArrowLeft'){ e.preventDefault(); clsGo(-1); }
});

/* ---- Listen ----
   Played as the Dichos clips are (features/dichos.js): through Web Audio,
   the AudioContext woken inside the tap, so a clip that arrives after its
   download still plays on an iPhone. Only this screen's button changes. */
function clsListen(){
  if(CLS_AUDIO.state === 'playing' || CLS_AUDIO.state === 'loading'){ clsHush(); clsPaintListen(); return; }
  const c = clsFind(CLS.id), s = c && c.slides[CLS.at];
  if(!s || !s.audio) return;
  clsHush();
  const seq = CLS_AUDIO.seq;
  if(typeof audioMode === 'function') audioMode('playback');   // out loud with the ring switch on silent
  let ac = null;
  try{
    ac = CLS_AUDIO.ac = CLS_AUDIO.ac || new (window.AudioContext || window.webkitAudioContext)();
    if(ac.state !== 'running') ac.resume();
  }catch(e){ ac = null; }
  const fail = () => { if(seq !== CLS_AUDIO.seq) return; CLS_AUDIO.state = 'idle'; CLS_AUDIO.note = 'Couldn’t load the narration. Check the signal and try again.'; clsPaintListen(); };
  if(!ac || !window.fetch) return fail();
  CLS_AUDIO.state = 'loading'; CLS_AUDIO.note = ''; clsPaintListen();
  const url = clsUrl(c, s.audio);
  let got = CLS_AUDIO.got[url];
  if(!got){
    const stop = window.AbortController ? new AbortController() : null;
    got = CLS_AUDIO.got[url] = fetch(url, stop ? { signal: stop.signal } : undefined)
      .then(r => { if(!r.ok) throw new Error('clip ' + r.status); return r.arrayBuffer(); });
    got.stop = stop;
  }
  got.catch(() => { if(CLS_AUDIO.got[url] === got) delete CLS_AUDIO.got[url]; });
  // Too slow: give up on this download, so trying again starts a fresh one
  // instead of waiting on a stalled one for the rest of the visit.
  const late = new Promise((_, no) => setTimeout(() => {
    no(new Error('slow'));
    if(CLS_AUDIO.got[url] === got){ delete CLS_AUDIO.got[url]; if(got.stop) try{ got.stop.abort(); }catch(e){} }
  }, CLS_CLIP_WAIT));
  Promise.race([got, late])
    .then(bytes => new Promise((ok, no) => ac.decodeAudioData(bytes.slice(0), ok, no)))
    .then(buffer => {
      if(seq !== CLS_AUDIO.seq) return;
      const src = ac.createBufferSource();
      src.buffer = buffer; src.connect(ac.destination);
      src.onended = () => { if(CLS_AUDIO.src === src){ CLS_AUDIO.src = null; CLS_AUDIO.state = 'idle'; clsPaintListen(); } };
      CLS_AUDIO.src = src; CLS_AUDIO.state = 'playing'; src.start(0);
      clsPaintListen();
    })
    .catch(fail);
}
// Stops whatever is playing or loading; a late download is then ignored.
function clsHush(){
  CLS_AUDIO.seq++;
  if(CLS_AUDIO.src){ const s = CLS_AUDIO.src; CLS_AUDIO.src = null; s.onended = null; try{ s.stop(); }catch(e){} }
  CLS_AUDIO.state = 'idle'; CLS_AUDIO.note = '';
}
// The Listen button and its note change in place, so the picture and the
// text don't redraw (and the page doesn't jump) while it plays.
function clsPaintListen(){
  const b = document.querySelector('#content .cls-listen');
  if(b){
    const st = CLS_AUDIO.state;
    b.classList.toggle('is-playing', st === 'playing');
    b.classList.toggle('is-loading', st === 'loading');
    b.setAttribute('aria-pressed', st === 'playing' ? 'true' : 'false');
    const label = b.querySelector('.cls-listen-label');
    if(label) label.textContent = st === 'playing' ? 'Stop' : st === 'loading' ? 'Loading…' : 'Listen';
  }
  const n = document.querySelector('#content .cls-listen-note');
  if(n){ n.textContent = CLS_AUDIO.note; n.hidden = !CLS_AUDIO.note; }
}

/* ---- Drawing ---- */
function renderClasses(){
  if(!CLS.list && !CLS.failed) clsLoad();
  if(activeCategory === 'class') return renderClassPlayer();
  if(activeCategory === 'class-words') return renderClassWords();
  if(activeCategory === 'class-check') return renderClassCheck();
  const head = n => `<div class="section-head"><h1>Classes</h1><span class="sub">${n}</span></div>`;
  if(CLS.failed) return head('') + `
    <div class="cls-empty"><p>Couldn’t load the classes. Check the signal and try again.</p>
      <button type="button" class="btn btn-primary cls-btn" onclick="clsRetry()">Try again</button></div>`;
  if(!CLS.list) return head('') + `<div class="cls-empty" aria-busy="true"><p>Loading the classes…</p></div>`;
  const places = clsPlaces(), checks = clsChecks();
  const cards = CLS.list.map((c, i) => {
    const at = places[c.id];
    const resume = at > 0 && at < c.slides.length ? `<span class="cls-resume">Continue: slide ${at + 1}</span>` : '';
    const chk = checks[c.id];
    const last = chk && chk.of ? `<span class="cls-last">Self-check: ${chk.knew | 0} of ${chk.of | 0}</span>` : '';
    const first = c.slides[0];
    return `
      <button type="button" class="cls-card" style="--i:${i}" onclick="clsOpen('${escapeAttr(c.id)}')">
        <span class="cls-thumb"><img src="${escapeAttr(clsUrl(c, first.picture))}" alt="" loading="lazy" decoding="async" width="1920" height="1080"></span>
        <span class="cls-card-body">
          <span class="cls-card-title">${escapeHtml(c.title.en)}</span>
          <span class="cls-card-es" lang="es">${escapeHtml(c.title.es)}</span>
          <span class="cls-card-meta">${c.slides.length} slides · ${clsMinutes(c)} min${c.checked ? '' : ' <span class="cls-chip">Unchecked</span>'}</span>
          ${resume}${last}
        </span>
      </button>`;
  }).join('');
  return head(`${CLS.list.length} ${CLS.list.length === 1 ? 'class' : 'classes'}`) + `
    <p class="cls-lead">Short classes to watch and hear, slide by slide: English, then Spanish.</p>
    <div class="cls-list">${cards}</div>`;
}

function clsTextHtml(s){
  const pair = (en, es, cls) => `${en ? `<p class="${cls}">${escapeHtml(en)}</p>` : ''}${es ? `<p class="${cls} cls-es" lang="es">${escapeHtml(es)}</p>` : ''}`;
  const blocks = (s.text || []).map(t => t.head
    ? `<div class="cls-block"><h3 class="cls-block-h">${escapeHtml(t.head.en)}</h3>${t.head.es !== t.head.en ? `<p class="cls-block-h cls-es" lang="es">${escapeHtml(t.head.es)}</p>` : ''}${pair(t.en, t.es, 'cls-p')}</div>`
    : `<div class="cls-block">${pair(t.en, t.es, 'cls-p')}</div>`).join('');
  const words = (s.words || []).length ? `
    <dl class="cls-words">${s.words.map(w => `<div class="cls-word"><dt>${escapeHtml(w[0])}</dt><dd lang="es">${escapeHtml(w[1])}</dd></div>`).join('')}</dl>` : '';
  const note = s.note ? `<p class="cls-note">${escapeHtml(s.note.en)}<span class="cls-es" lang="es">${escapeHtml(s.note.es)}</span></p>` : '';
  return `
    <article class="cls-text">
      <p class="cls-eyebrow">${escapeHtml(s.eyebrow || '')}</p>
      <h2 class="cls-title">${escapeHtml(s.title.en)}</h2>
      <p class="cls-title cls-es" lang="es">${escapeHtml(s.title.es)}</p>
      ${blocks}${words}${note}
    </article>`;
}

function renderClassPlayer(){
  const c = clsFind(CLS.id);
  if(!c){
    // Reloaded on the player, or the list isn't in yet: the library.
    // (as Back, so the missing player isn't added to the history again).
    if(CLS.list){ setTimeout(() => { if(activeCategory === 'class' || activeCategory === 'class-words' || activeCategory === 'class-check') setCategory('classes', true); }, 0); return ''; }
    if(CLS.failed) return `<div class="section-head"><h1>Classes</h1></div>
      <div class="cls-empty"><p>Couldn’t load the class. Check the signal and try again.</p>
        <button type="button" class="btn btn-primary cls-btn" onclick="clsRetry()">Try again</button></div>`;
    return `<div class="section-head"><h1>Classes</h1></div><div class="cls-empty" aria-busy="true"><p>Loading the class…</p></div>`;
  }
  const n = c.slides.length, at = CLS.at, s = c.slides[at];
  const pct = ((at + 1) / n * 100).toFixed(2);
  const next = c.slides[at + 1];
  if(next) setTimeout(() => { const im = new Image(); im.decoding = 'async'; im.src = clsUrl(c, next.picture); }, 0);
  const st = CLS_AUDIO.state;
  const unchecked = !c.checked && at === 0
    ? `<p class="cls-unchecked"><b>Unchecked.</b> Not yet read by a clinician: general teaching, not HUMC’s own material.</p>` : '';
  const end = !next ? `
    <div class="cls-end">
      <p>End of the class.</p>
      <button type="button" class="btn btn-ghost cls-btn" onclick="clsGo(-${n - 1})">Start again</button>
      <button type="button" class="btn btn-ghost cls-btn" onclick="clsWordsOpen()">Words</button>
      ${(c.selfCheck || []).length ? `<button type="button" class="btn btn-ghost cls-btn" onclick="clsCheckOpen()">Check yourself</button>` : ''}
      <button type="button" class="btn btn-primary cls-btn" onclick="clsUp()">All classes</button>
    </div>` : '';
  return `
    <div class="section-head"><h1>${escapeHtml(c.title.en)}</h1><span class="sub">slide ${at + 1} of ${n}</span>
      <button class="head-action cls-up" onclick="clsUp()">All classes</button></div>
    ${unchecked}
    <div class="cls-stage is-${s.tone === 'dark' ? 'dark' : 'light'}" ontouchstart="clsTouchStart(event)" ontouchend="clsTouchEnd(event)">
      <img class="cls-pic" src="${escapeAttr(clsUrl(c, s.picture))}" alt="Slide ${at + 1}: ${escapeAttr(s.title.en)}" width="1920" height="1080" decoding="async">
    </div>
    <div class="cls-bar">
      <div class="cls-prog" role="progressbar" aria-label="Progress" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${at + 1}"><i style="width:${pct}%"></i></div>
      <div class="cls-ctl">
        <button type="button" class="cls-nav" onclick="clsGo(-1)" aria-label="Previous slide"${at === 0 ? ' disabled' : ''}>${ICON_CHEVRON_LEFT}</button>
        <button type="button" class="cls-listen${st === 'playing' ? ' is-playing' : st === 'loading' ? ' is-loading' : ''}" onclick="clsListen()" aria-pressed="${st === 'playing'}">
          <span class="cls-listen-ic" aria-hidden="true">${ICON_SPEAKER}</span>
          <span class="cls-listen-label">${st === 'playing' ? 'Stop' : st === 'loading' ? 'Loading…' : 'Listen'}</span>
          <span class="cls-listen-len">${clsClock(s.seconds)}</span>
        </button>
        <span class="cls-count" aria-hidden="true">${at + 1} / ${n}</span>
        <button type="button" class="cls-nav" onclick="clsGo(1)" aria-label="Next slide"${next ? '' : ' disabled'}>${ICON_CHEVRON_RIGHT}</button>
      </div>
      <p class="cls-listen-note" role="status"${CLS_AUDIO.note ? '' : ' hidden'}>${escapeHtml(CLS_AUDIO.note)}</p>
    </div>
    ${(c.vocabulary || []).length ? `<button type="button" class="cls-wordlink" onclick="clsWordsOpen()">${ICON_SPEAKER}<span>Words in this class</span><em>${c.vocabulary.length}</em></button>` : ''}
    ${(c.selfCheck || []).length ? `<button type="button" class="cls-wordlink cls-checklink" onclick="clsCheckOpen()">${ICON_CHECK}<span>Check yourself</span><em>${c.selfCheck.length} questions</em></button>` : ''}
    ${clsTextHtml(s)}
    ${end}`;
}

/* ---------- Classes: the class's words ---------- */
/* Step 3 (docs/features/classes.md, "The words"). Two halves:

   1. A one-time update puts a class's words in the team glossary, in the
      class's domain (found by its id, class.json "domainId"), so Term Review
      and the Daily Drill can use them. It skips the everyday words
      (glossary: false) and any word the glossary already has, in ANY domain:
      capitals and accents ignored, and "Magnetic resonance imaging (MRI)"
      counts as "MRI" too. Each word gets a fixed document id, so two phones
      running it at once write the same documents rather than doubles. The
      words and the done flag go in one batch: all or nothing, so a failure
      simply tries again on the next launch. Online only, never through the
      outbox: a half-sent update with its flag set would never finish.
      Once the flag reads true in the live database, delete
      migrateClassWords and its call in loadData() (AGENTS.md, Migrations).

   2. The Words screen ('class-words', on the history stack): every word of
      the class, English and Spanish, a speaker for each in the phone's own
      voice (as every glossary card), and the glossary card when there is
      one. */

const CLS_WORDS_MIGRATION = { id: 'lvad', flag: 'classWordsLvad' };

function clsFold(s){
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
// The ways a glossary entry can be the same word, in two strengths.
// Strong keys count in any domain: the whole entry, the spelled-out form
// when the brackets are its initials ("Magnetic resonance imaging (MRI)" is
// "magnetic resonance imaging"), the initials themselves when 3 letters or
// more ("mri"; a 2-letter one like PI means too many things), and each side
// of a slash ("Stroke / CVA"). Weak keys count only inside the class's own
// domain: the part outside other brackets ("Pump (LVAD)" is "pump" in
// Cardiac, never an insulin pump elsewhere) and short initials.
// A glossary entry offers only its strong keys plus, in the class's domain,
// its weak ones; its own initials (abbr) are never strong for it, so
// "Protease inhibitor (PI)" or "MAP (muscle action potential)" never
// matches the class's PI or MAP.
function clsWordKeys(en){
  const raw = String(en || ''), strong = new Set(), weak = new Set();
  let abbr = '';
  const full = clsFold(raw);
  if(full) strong.add(full);
  raw.split(/\s\/\s/).forEach(part => { const f = clsFold(part); if(f && part !== raw) strong.add(f); });
  const m = /^(.*?)\(([^)]*)\)(.*)$/.exec(raw);
  if(m){
    const out = clsFold(m[1] + ' ' + m[3]), inn = clsFold(m[2]);
    const initials = s => s.split(' ').map(w => w[0]).join('');
    const squash = s => s.replace(/ /g, '');
    if(inn && out && initials(out) === squash(inn)){ abbr = inn; strong.add(out); (squash(inn).length >= 3 ? strong : weak).add(inn); }
    else if(inn && out && initials(inn) === squash(out)){ abbr = out; strong.add(inn); (squash(out).length >= 3 ? strong : weak).add(out); }
    else if(out) weak.add(out);
  }
  return { strong: [...strong], weak: [...weak].filter(k => !strong.has(k)), abbr };
}
// Is a class word already in the glossary? Returns the entry it matches.
// An existing entry's initials (its bracket) are weak for it: it matches by
// them only in the same domain.
function clsGlossaryMatcher(terms, domainId){
  const any = new Map(), here = new Map();
  (terms || []).forEach(t => {
    if(!t || !t.en) return;
    const k = clsWordKeys(t.en);
    k.strong.forEach(x => { if(x !== k.abbr && !any.has(x)) any.set(x, t); });
    if(t.categoryId === domainId) k.strong.concat(k.weak).forEach(x => { if(!here.has(x)) here.set(x, t); });
  });
  return en => {
    const k = clsWordKeys(en);
    for(const x of k.strong){ if(any.has(x)) return any.get(x); if(here.has(x)) return here.get(x); }
    for(const x of k.weak){ if(here.has(x)) return here.get(x); }
    return null;
  };
}
function clsWordId(classId, en){
  return 'class-' + classId + '-' + clsFold(en).replace(/ /g, '-').slice(0, 80);
}

// What the update would add, worked out from the class and the glossary as
// the database has it: { ok, add: [term documents], skip: [English], domain }.
function clsWordsPlan(c, terms, categories, opts){
  const dom = (categories || []).find(d => d && d.id === c.domainId);
  if(!dom) return { ok: false, why: 'no domain with the id ' + c.domainId, add: [], skip: [] };
  const known = (terms || []).slice();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const checked = c.checked && c.checked.by ? `Checked by ${c.checked.by}, ${c.checked.date}.` : 'Not yet checked by a clinician.';
  const add = [], skip = [];
  (c.vocabulary || []).forEach(v => {
    if(!v || !v.en || !v.es || v.glossary === false) return;
    if(clsGlossaryMatcher(known, dom.id)(v.en)){ skip.push(v.en); return; }
    const t = {
      id: clsWordId(c.id, v.en), categoryId: dom.id,
      en: cap(String(v.en).trim()), es: cap(String(v.es).trim()), def: v.def || '',
      source: `Class: ${c.title.en} (${c.made}). ${checked}`,
      fromClass: c.id, editedBy: 'Classes'
    };
    if(v.note) t.notes = v.note;
    if(opts && opts.editedOn) t.editedOn = opts.editedOn;
    add.push(t);
    known.push(t);
  });
  return { ok: true, add, skip, domain: dom.name };
}

// Awaited at the end of loadData(), after the first paint. Never throws:
// loadData's catch would swap the glossary for the starter set.
async function migrateClassWords(){
  const m = CLS_WORDS_MIGRATION;
  try{
    if(typeof db === 'undefined' || !db || navigator.onLine === false) return;
    const flagRef = db.collection('terminology-meta').doc('migrations');
    const flags = await flagRef.get();
    if(flags.exists && (flags.data() || {})[m.flag] === true) return;
    const res = await fetch(`classes/${m.id}/class.json`);
    if(!res.ok) return;
    const c = await res.json();
    // The glossary as the database has it now, not this phone's saved copy.
    const snap = await db.collection('terms').get();
    const plan = clsWordsPlan(c, snap.docs.map(d => d.data()), DATA.categories, { editedOn: timeAgoLabel() });
    if(!plan.ok){ console.warn('Class words not added:', plan.why); return; }
    const batch = db.batch();
    plan.add.forEach(t => batch.set(db.collection('terms').doc(t.id), stripUndefined(t)));
    // What it skipped stays beside the flag, so the owner can check it.
    batch.set(flagRef, { [m.flag]: true, [m.flag + 'Skipped']: plan.skip }, { merge: true });
    await batch.commit();
    console.info(`Class words: ${plan.add.length} added to ${plan.domain}, ${plan.skip.length} already in the glossary.`);
  }catch(err){
    console.warn('Class words not added this time:', err && (err.code || err.message));
  }
}

/* ---- The Words screen ---- */
function clsWordsOpen(){
  clsHush();
  setCategory('class-words');
  window.scrollTo(0, 0);
}
// Back to the slide: Back when that's where you came from.
function clsWordsBack(){
  const prev = typeof navStack !== 'undefined' && navStack[navStack.length - 1];
  if(prev && prev.id === 'class'){ try{ history.back(); return; }catch(e){} }
  setCategory('class');
}
// Finds a class word's glossary entry, so it can open its card.
function clsGlossaryFinder(c){
  const terms = [];
  ((typeof DATA !== 'undefined' && DATA.categories) || []).forEach(cat => (cat.terms || []).forEach(t => terms.push({ ...t, categoryId: cat.id })));
  return clsGlossaryMatcher(terms, c.domainId);
}
function renderClassWords(){
  const c = clsFind(CLS.id);
  if(!c) return renderClassPlayer();   // same loading and fallback as the player
  const words = c.vocabulary || [];
  const find = clsGlossaryFinder(c);
  let inGlossary = 0;
  const rows = words.map(v => {
    const t = find(v.en), hit = t && { cat: t.categoryId, id: t.id };
    if(hit) inGlossary++;
    const open = hit && safeId(hit.id) && safeId(hit.cat)
      ? `<button type="button" class="cls-w-open" onclick="revealTerm(${jsArg(hit.cat)}, ${jsArg(hit.id)})">Glossary card</button>` : '';
    return `
      <li class="cls-w">
        <div class="cls-w-text">
          <span class="cls-w-en">${escapeHtml(v.en)}</span>
          <span class="cls-w-es" lang="es">${escapeHtml(v.es)}</span>
          ${v.def ? `<span class="cls-w-def">${escapeHtml(v.def)}</span>` : ''}
          ${open}
        </div>
        <div class="cls-w-say">
          <button type="button" class="copy-btn cls-w-speak" aria-label="Hear ${escapeAttr(v.en)}" onclick="speakText(this, ${jsArg(v.en)}, 'en-US')">${ICON_SPEAKER}<b>EN</b></button>
          <button type="button" class="copy-btn cls-w-speak" aria-label="Hear ${escapeAttr(v.es)} in Spanish" onclick="speakText(this, ${jsArg(v.es)}, 'es-US')">${ICON_SPEAKER}<b>ES</b></button>
        </div>
      </li>`;
  }).join('');
  return `
    <div class="section-head"><h1>Words</h1><span class="sub">${escapeHtml(c.title.en)} · ${words.length} words</span>
      <button class="head-action cls-up" onclick="clsWordsBack()">Back to the class</button></div>
    <p class="cls-lead">Every word in this class. ${inGlossary} of them are in the team glossary, so Term Review can ask them. The speakers use your phone’s voice.</p>
    <ul class="cls-wlist">${rows}</ul>`;
}

/* ---------- Classes: the self-check ---------- */
/* Step 4 (docs/features/classes.md, "The self-check"). The class's own
   written questions (class.json selfCheck), one at a time, English and
   Spanish: Show answer, then "I knew it" or "Not yet". At the end, how many
   you knew and the ones to look at again. The result stays on this phone
   only (ih_classCheck, { lvad: { knew: 4, of: 6, on: '2026-12-02' } }):
   never in Firestore, never in account sync, never shown to anyone else,
   and never called mastery. Screen 'class-check', on the history stack. */

const CLS_CHECK_KEY = 'ih_classCheck';
// id: the class this run belongs to; a run never carries into another class.
const CLS_CHK = { id: null, i: 0, shown: false, marks: [] };

function clsChecks(){
  try{ return JSON.parse(localStorage.getItem(CLS_CHECK_KEY) || '{}') || {}; }catch(e){ return {}; }
}
function clsSaveCheck(id, knew, of){
  try{
    const all = clsChecks();
    all[id] = { knew, of, on: new Date().toISOString().slice(0, 10) };
    localStorage.setItem(CLS_CHECK_KEY, JSON.stringify(all));
  }catch(e){}
}
function clsCheckOpen(){
  clsHush();
  CLS_CHK.id = CLS.id; CLS_CHK.i = 0; CLS_CHK.shown = false; CLS_CHK.marks = [];
  if(activeCategory === 'class-check') renderContent(); else setCategory('class-check');
  window.scrollTo(0, 0);
}
function clsCheckBack(){
  const prev = typeof navStack !== 'undefined' && navStack[navStack.length - 1];
  if(prev && prev.id === 'class'){ try{ history.back(); return; }catch(e){} }
  setCategory('class');
}
// Focus follows only a keyboard (a tap would leave a focus ring on a phone).
function clsKeyFocus(){ const a = document.activeElement; try{ return !!a && a.matches(':focus-visible'); }catch(e){ return false; } }
function clsCheckShow(){
  const keys = clsKeyFocus();
  CLS_CHK.shown = true;
  renderContent();
  const b = keys && document.querySelector('#content .cls-q-knew');
  if(b) b.focus({ preventScroll: true });
}
function clsCheckMark(knew){
  const c = clsFind(CLS.id);
  if(!c || !CLS_CHK.shown || CLS_CHK.id !== c.id) return;
  const qs = c.selfCheck || [], keys = clsKeyFocus();
  CLS_CHK.marks[CLS_CHK.i] = !!knew;
  CLS_CHK.i++; CLS_CHK.shown = false;
  if(CLS_CHK.i >= qs.length) clsSaveCheck(c.id, CLS_CHK.marks.filter(Boolean).length, qs.length);
  renderContent();
  const f = keys && document.querySelector('#content .cls-q-show, #content .cls-check-done .btn-primary');
  if(f) f.focus({ preventScroll: true });
}

function renderClassCheck(){
  const c = clsFind(CLS.id);
  if(!c) return renderClassPlayer();   // same loading and fallback as the player
  // Back can land here after another class was opened: start that one fresh.
  if(CLS_CHK.id !== c.id){ CLS_CHK.id = c.id; CLS_CHK.i = 0; CLS_CHK.shown = false; CLS_CHK.marks = []; }
  const qs = c.selfCheck || [], n = qs.length, i = Math.min(CLS_CHK.i, n);
  const head = `
    <div class="section-head"><h1>Check yourself</h1><span class="sub">${escapeHtml(c.title.en)} · ${n} questions</span>
      <button class="head-action cls-up" onclick="clsCheckBack()">Back to the class</button></div>`;
  const pair = (o, cls) => `<p class="${cls}">${escapeHtml(o.en)}</p>${o.es && o.es !== o.en ? `<p class="${cls} cls-es" lang="es">${escapeHtml(o.es)}</p>` : ''}`;
  if(!n) return head + `<div class="cls-empty"><p>This class has no self-check yet.</p></div>`;
  if(i >= n){
    const knew = CLS_CHK.marks.filter(Boolean).length;
    const again = qs.map((q, k) => CLS_CHK.marks[k] ? '' : `
      <li class="cls-q-again">${pair(q.q, 'cls-q-text')}<div class="cls-q-a">${pair(q.a, 'cls-q-text')}</div></li>`).join('');
    return head + `
      <div class="cls-check-done">
        <p class="cls-check-score"><b>${knew}</b> of ${n}</p>
        <p class="cls-check-line">${knew === n ? 'You knew every one.' : `You knew ${knew}. The ${n - knew === 1 ? 'one' : n - knew} to look at again ${n - knew === 1 ? 'is' : 'are'} below.`}</p>
        <p class="cls-check-mine">Kept on this phone only.</p>
        <div class="cls-check-btns">
          <button type="button" class="btn btn-ghost cls-btn" onclick="clsCheckOpen()">Go again</button>
          <button type="button" class="btn btn-primary cls-btn" onclick="clsCheckBack()">Done</button>
        </div>
      </div>
      ${again ? `<ul class="cls-q-list">${again}</ul>` : ''}`;
  }
  const q = qs[i];
  const pct = ((i + (CLS_CHK.shown ? 1 : 0)) / n * 100).toFixed(2);
  return head + `
    <div class="cls-prog cls-check-prog" role="progressbar" aria-label="Questions" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}"><i style="width:${pct}%"></i></div>
    <article class="cls-q">
      <p class="cls-eyebrow">Question ${i + 1} of ${n}</p>
      ${pair(q.q, 'cls-q-ask')}
      ${CLS_CHK.shown ? `
        <div class="cls-q-a" role="status">${pair(q.a, 'cls-q-text')}</div>
        <div class="cls-q-btns">
          <button type="button" class="btn btn-ghost cls-btn cls-q-not" onclick="clsCheckMark(false)">Not yet</button>
          <button type="button" class="btn btn-primary cls-btn cls-q-knew" onclick="clsCheckMark(true)">I knew it</button>
        </div>` : `
        <button type="button" class="btn btn-primary cls-btn cls-q-show" onclick="clsCheckShow()">Show answer</button>`}
    </article>`;
}
