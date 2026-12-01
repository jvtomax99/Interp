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
  if(typeof activeCategory !== 'undefined' && (activeCategory === 'classes' || activeCategory === 'class')) renderContent();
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
  const head = n => `<div class="section-head"><h1>Classes</h1><span class="sub">${n}</span></div>`;
  if(CLS.failed) return head('') + `
    <div class="cls-empty"><p>Couldn’t load the classes. Check the signal and try again.</p>
      <button type="button" class="btn btn-primary cls-btn" onclick="clsRetry()">Try again</button></div>`;
  if(!CLS.list) return head('') + `<div class="cls-empty" aria-busy="true"><p>Loading the classes…</p></div>`;
  const places = clsPlaces();
  const cards = CLS.list.map((c, i) => {
    const at = places[c.id];
    const resume = at > 0 && at < c.slides.length ? `<span class="cls-resume">Continue: slide ${at + 1}</span>` : '';
    const first = c.slides[0];
    return `
      <button type="button" class="cls-card" style="--i:${i}" onclick="clsOpen('${escapeAttr(c.id)}')">
        <span class="cls-thumb"><img src="${escapeAttr(clsUrl(c, first.picture))}" alt="" loading="lazy" decoding="async" width="1920" height="1080"></span>
        <span class="cls-card-body">
          <span class="cls-card-title">${escapeHtml(c.title.en)}</span>
          <span class="cls-card-es" lang="es">${escapeHtml(c.title.es)}</span>
          <span class="cls-card-meta">${c.slides.length} slides · ${clsMinutes(c)} min${c.checked ? '' : ' <span class="cls-chip">Unchecked</span>'}</span>
          ${resume}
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
    if(CLS.list){ setTimeout(() => { if(activeCategory === 'class') setCategory('classes', true); }, 0); return ''; }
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
    ${clsTextHtml(s)}
    ${end}`;
}
