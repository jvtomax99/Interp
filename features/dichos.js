/* Dichos, the screen (renderDichos: the front page, the list with its filter
   and search, the drill; the list itself is dichos/list.js). Built
   2026-11-30 on the Sound-Alikes pattern (features/sound-alikes.js) and
   dressed in the same classes: CoreCHI Practice's blue cp-card and mastery
   rows, False Friends' ff-* cards, Sound-Alikes' sa-* speakers and clay
   finish. Only what a dicho card adds is in the "Dichos" block of app.css.
   docs/features/dichos.md. Loaded by a plain <script src> just before
   index.html's own script. Nothing here runs as the page loads (only
   declarations); the names it uses from elsewhere (render, escapeHtml,
   escapeAttr, foldText, shuffle, ICON_SPEAKER, and saSpeak from
   features/sound-alikes.js for the Latin American voice) are read when a
   function runs. Nothing is stored: not the drill, not the results.

   Two sides (dcSide): "Patients say" (DICHOS, heard in Spanish, rendered in
   English) and "Doctors say" (DOCTOR_IDIOMS, heard in English, rendered in
   Spanish). DC_SIDES holds what differs; everything else is shared. */

/* ---------- Dichos ---------- */

const DC_DRILL_LENGTH = 10;

/* The four groups, traps first because they are the reason the screen
 * exists. Counts only, never a score: nothing is stored. */
const DC_GROUPS = [
  { key:'trap',  name:'Traps',              label:'Trap',               chip:'traps',      color:'#C2485C', blurb:'The usual English pairing means something else' },
  { key:'close', name:'Close, but careful', label:'Close, but careful', chip:'close',      color:'#B08D2A', blurb:'Near in English, with a difference to know' },
  { key:'none',  name:'No English saying',  label:'No English saying',  chip:'no saying',  color:'#2E8BD0', blurb:'Say what it means instead' },
  { key:'same',  name:'Same in English',    label:'Same in English',    chip:'same',       color:'#3D8F6A', blurb:'An English saying that means the same' },
];
// The doctors' idioms are grouped by what the clinician is talking about.
const DC_DOC_GROUPS = [
  { key:'outlook', name:'How it\u2019s going',  label:'How it\u2019s going', chip:'outlook',       color:'#0F5FA6', blurb:'Getting better, worse, or too soon to say' },
  { key:'wait',    name:'Watch and wait',     label:'Watch and wait',     chip:'watch',         color:'#B08D2A', blurb:'Monitoring, deciding later, ruling out' },
  { key:'plain',   name:'Straight talk',      label:'Straight talk',      chip:'straight talk', color:'#7A5BA8', blurb:'Hard news, the main point, warning signs' },
  { key:'comfort', name:'Comfort and push',   label:'Comfort and push',   chip:'comfort',       color:'#3D8F6A', blurb:'Encouragement, rest, hard choices' },
];
const DC_SIDES = {
  patients: { tab:'Patients say', list:() => DICHOS, groups:DC_GROUPS, key:d => d.match, said:d => d.es, to:d => d.heardEn,
    lang:'es', one:'dicho', many:'dichos', who:'patient', star:'ojos-que-no-ven', prompt:'The patient says',
    ask:'Which rendering keeps what the patient meant?', trapIs:'the English saying that sounds right and means something else',
    search:'Search a dicho', none:'No dicho matches that. Try a word in Spanish or English.' },
  doctors:  { tab:'Doctors say', list:() => DOCTOR_IDIOMS, groups:DC_DOC_GROUPS, key:d => d.group, said:d => d.en, to:d => d.heardEs,
    lang:'en', one:'idiom', many:'idioms', who:'doctor', star:'out-of-the-woods', prompt:'The doctor says',
    ask:'Which Spanish keeps what the doctor meant?', trapIs:'the word-for-word Spanish that misleads',
    search:'Search an idiom', none:'No idiom matches that. Try a word in English or Spanish.' },
};
let dcSide = 'patients';
function dcS(){ return DC_SIDES[dcSide] || DC_SIDES.patients; }
function dcGroup(key){ const gs = dcS().groups; return gs.find(g => g.key === key) || gs[gs.length - 1]; }
function dcInGroup(d, key){ return key === 'all' || dcS().key(d) === key; }
function dcEntry(id){ return dcS().list().find(d => d.id === id); }
function setDCSide(side){ if(!DC_SIDES[side] || side === dcSide) return; dcHush(); dcSide = side; dcFilter = 'all'; dcQuery = ''; render(); }

let dcMode = 'home';       // 'home' (the groups) | 'study' (the list) | 'drill'
let dcQuery = '';
let dcFilter = 'all';      // the list's filter: 'all' or a group key
let dcGroupKey = 'all';    // what the drill draws from
let dcEntered = -1;        // the question whose card last slid in
let dcQuestions = [];
let dcIndex = 0;
let dcAnswers = [];
let dcRevealed = false;

/* The saying and its clinic line, recorded: dichos/audio/<id>.<hash>.mp3, a
 * natural Mexican Spanish voice for Patients say and a US English one for
 * Doctors say. The hash is of the words, so a re-recorded line gets a new
 * name and a saved copy can never say old words (tests/tools/dichos-voices.cjs
 * records them; the dichos suite checks every line has its clip). The offline
 * worker saves a clip the first time it plays and keeps it across deploys.
 * Played through Web Audio: the AudioContext wakes inside the tap, so the clip
 * may start after its download (an <audio> element started late is refused
 * on an iPhone). Only the small downloaded bytes are kept in memory, decoded
 * per play. A clip that can't load, or takes over 3 s, falls back to the
 * phone's voice; that voice is woken inside the tap too (a silent utterance),
 * since an iPhone may refuse speech started later. */
const DC_AUDIO = { ac: null, got: {}, src: null, btn: null, seq: 0 };
const DC_CLIP_WAIT = 3000;
// FNV-1a over the UTF-16 code units, 8 hex digits: the same as dichos-voices.cjs.
function dcHash(t){
  let h = 0x811c9dc5;
  for(let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
function dcClipUrl(id, text){ return `dichos/audio/${id}.${dcHash(text)}.mp3`; }
function dcUnmark(){ if(DC_AUDIO.btn){ DC_AUDIO.btn.classList.remove('speaking'); DC_AUDIO.btn = null; } }
function dcPlayClip(btn, id, text, lang){
  dcHush();
  const seq = DC_AUDIO.seq;
  const device = () => { if(seq === DC_AUDIO.seq){ dcUnmark(); saSpeak(btn, text, lang); } };
  // Out loud on an iPhone even with the ring switch on silent (Safari 16.4+);
  // set before the sound starts.
  if(typeof audioMode === 'function') audioMode('playback');
  let ac = null;
  try{
    ac = DC_AUDIO.ac = DC_AUDIO.ac || new (window.AudioContext || window.webkitAudioContext)();
    if(ac.state !== 'running') ac.resume();
  }catch(e){ ac = null; }
  if(!ac || !window.fetch) return device();
  const url = dcClipUrl(id, text);
  if(!DC_AUDIO.got[url] && 'speechSynthesis' in window){
    try{ const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }catch(e){}
  }
  if(btn){ btn.classList.add('speaking'); DC_AUDIO.btn = btn; }
  const got = DC_AUDIO.got[url] || (DC_AUDIO.got[url] = fetch(url)
    .then(r => { if(!r.ok) throw new Error('clip ' + r.status); return r.arrayBuffer(); }));
  got.catch(() => { if(DC_AUDIO.got[url] === got) delete DC_AUDIO.got[url]; });
  const late = new Promise((_, no) => setTimeout(() => no(new Error('slow')), DC_CLIP_WAIT));
  Promise.race([got, late])
    .then(bytes => new Promise((ok, no) => ac.decodeAudioData(bytes.slice(0), ok, no)))
    .then(buffer => {
      if(seq !== DC_AUDIO.seq) return;
      const s = ac.createBufferSource();
      s.buffer = buffer; s.connect(ac.destination);
      s.onended = () => { if(DC_AUDIO.src === s){ DC_AUDIO.src = null; dcUnmark(); } };
      DC_AUDIO.src = s; s.start(0);
    })
    .catch(device);
}
function dcSpeak(btn, id){
  const d = dcEntry(id);
  if(d) dcPlayClip(btn, d.id, dcS().said(d), dcS().lang);
}
function dcSpeakLine(btn, id){
  const d = dcEntry(id);
  if(d) dcPlayClip(btn, d.id, d.heard, dcS().lang);
}
function dcHush(){
  DC_AUDIO.seq++;
  if(DC_AUDIO.src){ const s = DC_AUDIO.src; DC_AUDIO.src = null; s.onended = null; try{ s.stop(); }catch(e){} }
  dcUnmark();
  window.speechSynthesis && window.speechSynthesis.cancel();
}

function dcMatches(d, q){
  if(!q) return true;
  const needle = foldText(q).toLowerCase();
  return [d.es, d.en, d.means, d.say, d.trap, d.careful, d.heard, d.heardEn, d.heardEs, ...(d.alsoOk || [])]
    .some(v => foldText(v || '').toLowerCase().includes(needle));
}
function dcFiltered(){
  return dcS().list().filter(d => dcInGroup(d, dcFilter)).filter(d => dcMatches(d, dcQuery));
}

function dcHome(){ dcHush(); dcMode = 'home'; render(); window.scrollTo(0, 0); }
function dcOpenList(f){ dcHush(); dcFilter = f || 'all'; dcQuery = ''; dcMode = 'study'; render(); window.scrollTo(0, 0); }
function dcStartDrill(g){
  dcHush(); dcGroupKey = g || 'all'; buildDCDrill(); dcMode = 'drill';
  render(); window.scrollTo(0, 0);
}
function setDCFilter(f){ dcFilter = f; render(); }
// A global search hit opens the list on that one dicho, whatever mode the
// screen was left in (a drill halfway, another group's list).
function dcOpenOne(id){
  dcSide = DOCTOR_IDIOMS.some(x => x.id === id) ? 'doctors' : 'patients';
  const d = dcEntry(id);
  dcHush(); dcMode = 'study'; dcFilter = 'all'; dcQuery = d ? dcS().said(d) : '';
  setCategory('dichos'); window.scrollTo(0, 0);
}
function dcSearch(value){
  dcQuery = value;
  // Only the list: redrawing the screen would throw away focus mid-word.
  const list = document.getElementById('dcList');
  if(list) list.innerHTML = renderDCCards();
}

/* One question per dicho: the patient's line, and four renderings. The one
 * that matters most is the entry's own trap, the pairing people reach for
 * that means something else. The rest are other dichos' renderings, never a
 * near neighbour's (kin) or another rendering that also works (alsoOk), so
 * no right answer is ever marked wrong. */
function dcOptionsFor(d){
  const right = d.say;
  const banned = new Set([right, ...(d.alsoOk || []), d.en].filter(Boolean));
  const kin = new Set(d.kin || []);
  const own = d.trap ? [d.trap] : [];
  const fill = shuffle(dcS().list().filter(o => o.id !== d.id && !kin.has(o.id) && !(o.kin || []).includes(d.id)).map(o => o.say))
    .filter(x => !banned.has(x) && !own.includes(x))
    .slice(0, 3 - own.length);
  const options = shuffle([right, ...own, ...fill]);
  return { options, answer: options.indexOf(right), lures: own.map(x => options.indexOf(x)) };
}
// A mixed drill is ten, and always holds every trap: they are what it trains.
function buildDCDrill(){
  const pool = dcS().list().filter(d => dcInGroup(d, dcGroupKey));
  const traps = dcGroupKey === 'all' && dcSide === 'patients' ? pool.filter(d => d.match === 'trap') : [];
  const rest = shuffle(pool.filter(d => !traps.includes(d))).slice(0, Math.max(0, DC_DRILL_LENGTH - traps.length));
  const list = shuffle([...traps, ...rest]);
  dcQuestions = list.map(d => Object.assign({ id: d.id }, dcOptionsFor(d)));
  dcIndex = 0; dcAnswers = []; dcRevealed = false; dcEntered = -1;
}
function answerDC(i){
  if(dcRevealed) return;
  dcAnswers[dcIndex] = i;
  dcRevealed = true;
  render();
}
function nextDC(){ dcHush(); dcIndex++; dcRevealed = false; render(); }
function restartDCDrill(){ dcStartDrill(dcGroupKey); }

// The clinic line with the saying picked out (it may sit mid-sentence, without
// its full stop, or start lower-case; mark names the words when the line
// holds only part of the idiom).
function dcMarked(d){
  const core = d.mark || dcS().said(d).replace(/[.!?¿¡]+/g, '');
  const at = d.heard.toLowerCase().indexOf(core.toLowerCase());
  if(at < 0) return escapeHtml(d.heard);
  return escapeHtml(d.heard.slice(0, at)) + '<b class="sa-hit">' + escapeHtml(d.heard.slice(at, at + core.length)) + '</b>'
    + escapeHtml(d.heard.slice(at + core.length));
}

const DC_RAE = 'https://dle.rae.es/';
function dcSources(d){
  if(!d.rae || !d.rae.length) return '';
  const link = e => `<a href="${DC_RAE + encodeURIComponent(e)}" target="_blank" rel="noopener">${escapeHtml(e)}</a>`;
  return `<p class="sa-src">Source: RAE, ${d.rae.map(link).join(', ')}</p>`;
}

function dcCard(d){
  const g = dcGroup(dcS().key(d));
  const id = escapeAttr(JSON.stringify(d.id));
  const nearest = dcSide === 'patients' && d.en && d.en !== d.say ? `<p class="dc-also">Nearest English saying: ${escapeHtml(d.en)}</p>` : '';
  return `
    <article class="ff-card sa-card dc-card" style="--ff-color:${g.color};">
      <div class="ff-head">
        <h2 class="ff-es">${escapeHtml(dcS().said(d))}</h2>
        <span class="ff-badge">${escapeHtml(g.label)}</span>
        ${d.register === 'crude' ? '<span class="ff-badge dc-crude">Crude</span>' : ''}
      </div>
      <div class="dc-means-row">
        <button type="button" class="sa-say" aria-label="Hear it" onclick="dcSpeak(this, ${id})">${ICON_SPEAKER}</button>
        <p class="dc-means">${escapeHtml(d.means)}</p>
      </div>
      <p class="dc-line dc-do"><span>Say</span><b>${escapeHtml(d.say)}</b></p>
      ${d.alsoOk && d.alsoOk.length ? `<p class="dc-also">Also works: ${d.alsoOk.map(escapeHtml).join(' · ')}</p>` : ''}
      ${nearest}
      ${d.trap ? `<p class="dc-line dc-dont"><span>Don’t say</span><s>${escapeHtml(d.trap)}</s></p>` : ''}
      ${d.careful ? `<p class="ff-note">${escapeHtml(d.careful)}</p>` : ''}
      <div class="ff-example sa-example">
        <button type="button" class="sa-say sa-say-line" aria-label="Hear the sentence" onclick="dcSpeakLine(this, ${id})">${ICON_SPEAKER}</button>
        <div>
          <p class="ff-heard">&ldquo;${dcMarked(d)}&rdquo;</p>
          <p class="sa-line-to">${escapeHtml(dcS().to(d))}</p>
        </div>
      </div>
      ${dcSources(d)}
      ${d.esChecked ? '' : `<p class="sa-unchecked">${dcSide === 'doctors' ? 'Spanish not yet' : 'Not yet'} checked by a staff interpreter.</p>`}
    </article>`;
}

function renderDCCards(){
  const list = dcFiltered();
  if(!list.length) return `<div class="ff-empty">${escapeHtml(dcS().none)}</div>`;
  return list.map(dcCard).join('');
}

function renderDCStudy(){
  const chip = (f, label, count) => `<button type="button" class="ff-chip${dcFilter===f?' is-active':''}" onclick="setDCFilter('${f}')">${label} ${count}</button>`;
  return `
    <div class="ff-filters">
      ${chip('all', 'All', dcS().list().length)}${dcS().groups.map(g => chip(g.key, escapeHtml(g.name), dcS().list().filter(d => dcS().key(d) === g.key).length)).join('')}
    </div>
    <div class="search ff-search" style="margin-bottom:17px;">
      <input type="text" id="dcSearch" placeholder="${escapeAttr(dcS().search)}"
             value="${escapeHtml(dcQuery)}" oninput="dcSearch(this.value)" aria-label="Search ${dcS().many}">
    </div>
    <div class="ff-list" id="dcList">${renderDCCards()}</div>`;
}

function renderDCDrill(){
  if(!dcQuestions.length) return `<div class="ff-empty">No drill questions available.</div>`;

  if(dcIndex >= dcQuestions.length){
    const correct = dcQuestions.reduce((n, q, i) => n + (dcAnswers[i] === q.answer ? 1 : 0), 0);
    const lured = dcQuestions.reduce((n, q, i) => n + (q.lures.includes(dcAnswers[i]) ? 1 : 0), 0);
    const traps = dcQuestions.filter(q => q.lures.length).length;
    const pct = Math.round(correct / dcQuestions.length * 100);
    const missed = dcQuestions.filter((q, i) => dcAnswers[i] !== q.answer);
    const summary = !traps
      ? (missed.length ? 'The ones you missed are below, with what they mean.' : `Every rendering kept what the ${dcS().who} meant.`)
      : (lured
        ? `A trap caught you ${lured === 1 ? 'once' : lured + ' times'}: ${dcS().trapIs}. Those are below.`
        : `No trap caught you. That is the result that matters here.`);
    return `
      <div class="quiz-card">
        <div class="results-head"><div class="ff-score"><b>${correct} / ${dcQuestions.length}</b><span>${pct}%</span></div></div>
        <p class="results-summary">${summary}</p>
        ${missed.length ? `<div class="ff-list" style="margin-top:17px;">${missed.map(q => dcCard(dcEntry(q.id))).join('')}</div>` : ''}
        <div class="quiz-actions" style="margin-top:17px;">
          <button class="btn primary" onclick="restartDCDrill()">Drill again</button>
          <button class="btn" onclick="dcHome()">All groups</button>
        </div>
      </div>`;
  }

  const q = dcQuestions[dcIndex], d = dcEntry(q.id), g = dcGroup(dcS().key(d));
  const chosen = dcAnswers[dcIndex];
  const pct = Math.round(dcIndex / dcQuestions.length * 100);
  const letters = ['A','B','C','D'];
  const id = escapeAttr(JSON.stringify(d.id));

  // Slides in only on a new question, like CoreCHI's quiz. The tag says
  // "Dicho", never the group: "Trap" on a mixed drill would give it away.
  const entering = dcIndex !== dcEntered;
  dcEntered = dcIndex;
  let html = `<div class="quiz-card${entering ? ' is-entering' : ''}" style="--dom:${g.color};">
    <div class="quiz-progress-track"><span class="quiz-progress-fill" style="width:${pct}%"></span><span class="quiz-pip" style="left:${pct}%"></span></div>
    <div class="quiz-meta">
      <span class="tag" style="--tag-color:${g.color};">${dcSide === 'doctors' ? 'Idiom' : 'Dicho'}</span>
      <span class="quiz-counter">${dcIndex + 1} / ${dcQuestions.length}</span>
    </div>
    <p class="ff-drill-prompt">${dcS().prompt}</p>
    <div class="dc-heard-row">
      <button type="button" class="sa-say" aria-label="Hear the sentence" onclick="dcSpeakLine(this, ${id})">${ICON_SPEAKER}</button>
      <p class="ff-drill-heard dc-heard">&ldquo;${dcMarked(d)}&rdquo;</p>
    </div>
    <p class="sa-ask">${dcS().ask}</p>
    <div class="quiz-options">`;

  q.options.forEach((opt, i) => {
    let cls = '';
    if(dcRevealed){
      if(i === q.answer) cls = 'correct';
      else if(i === chosen) cls = 'wrong';
    }
    html += `<button class="quiz-option ${cls}" ${dcRevealed ? 'disabled' : ''} onclick="answerDC(${i})">
      <span class="opt-letter">${letters[i]}</span><span>${escapeHtml(opt)}</span>
    </button>`;
  });
  html += `</div>`;

  if(dcRevealed){
    const right = chosen === q.answer;
    const lead = right ? 'Correct.' : (q.lures.includes(chosen) ? 'That’s the trap.' : 'Not quite.');
    html += `<div class="quiz-explain"><b>${lead}</b> <b>${escapeHtml(dcS().said(d))}</b> means: ${escapeHtml(d.means)}${d.careful ? ' ' + escapeHtml(d.careful) : ''}</div>
      <div class="ff-example"><div class="ff-line ff-true"><span class="ff-line-mark">&#10003;</span><span>${escapeHtml(dcS().to(d))}</span></div></div>
      <div class="quiz-actions" style="margin-top:17px;">
        <button class="btn primary" onclick="nextDC()">${dcIndex + 1 >= dcQuestions.length ? 'See results' : 'Next'}</button>
      </div>`;
  }
  return html + `</div>`;
}

/* The front page, in CoreCHI Practice's clothes like Sound-Alikes: the blue
 * card holds the best trap to hear, then the groups as domain rows. */
function renderDCHome(){
  // Arriving slides the blocks in; a redraw while already here doesn't.
  const arriving = !document.querySelector('#content .dc-hero');
  const din = arriving ? ' dash-in' : '';
  const S = dcS(), all = S.list();
  const star = dcEntry(S.star) || all[0];
  const sid = escapeAttr(JSON.stringify(star.id));
  const bars = [5, 9, 14, 8, 12, 6, 10, 4].map((h, i) => `<i style="--h:${h}; --b:${i}"></i>`).join('');
  const count = g => all.filter(d => S.key(d) === g.key).length;
  const rows = S.groups.map((g, i) => {
    const list = all.filter(d => S.key(d) === g.key);
    const samples = list.slice(0, 2).map(d => `<span class="sa-sample">${escapeHtml(S.said(d).replace(/[.!?]+$/, ''))}</span>`).join('');
    return `
      <div class="mastery-row sa-group dc-group${din}" style="--dom:${g.color}; --i:${i + 1}">
        <div class="mastery-top">
          <span class="mastery-dot"></span>
          <span class="mastery-id">
            <span class="mastery-name">${escapeHtml(g.name)}</span>
            <span class="mastery-weight">${escapeHtml(g.blurb)}</span>
          </span>
          <span class="mastery-pct">${list.length}<small> ${list.length === 1 ? S.one : S.many}</small></span>
        </div>
        <div class="sa-samples">${samples}</div>
        <div class="mastery-foot">
          <span class="mastery-stats"></span>
          <button type="button" class="mastery-go sa-list-go" onclick="dcOpenList('${g.key}')" aria-label="List ${escapeAttr(g.name)}">List</button>
          <button type="button" class="mastery-go" onclick="dcStartDrill('${g.key}')" aria-label="Practise ${escapeAttr(g.name)}">Practise</button>
        </div>
      </div>`;
  }).join('');
  return `
    <div class="section-head"><h1>Dichos</h1><span class="sub">${all.length} ${S.many}</span></div>
    <div class="ff-filters dc-sides" role="group" aria-label="Who says it">
      ${Object.entries(DC_SIDES).map(([k, x]) => `<button type="button" class="ff-chip${dcSide === k ? ' is-active' : ''}" aria-pressed="${dcSide === k}" onclick="setDCSide('${k}')">${x.tab} ${x.list().length}</button>`).join('')}
    </div>
    <div class="cp-card sa-hero dc-hero${din}" style="--i:0">
      <div class="cp-hud"><small>${dcSide === 'doctors' ? 'Meaning, not words' : 'Say what they mean'}</small></div>
      <div class="sa-pair">
        <button type="button" class="sa-pair-say" onclick="dcSpeak(this, ${sid})" aria-label="Hear ${escapeAttr(S.said(star))}">${ICON_SPEAKER}</button>
        <span class="sa-wave" aria-hidden="true">${bars}</span>
        <p class="sa-pair-words"><b>${escapeHtml(S.said(star))}</b></p>
        <p class="sa-pair-means">Not “${escapeHtml(star.trap || '')}” ${dcSide === 'doctors' ? 'Say' : 'It means'}: ${escapeHtml(dcSide === 'doctors' ? star.say : star.say.charAt(0).toLowerCase() + star.say.slice(1))}</p>
      </div>
      <div class="cp-chips">${S.groups.map(g => `<span class="cp-chip"><b>${count(g)}</b> ${escapeHtml(g.chip)}</span>`).join('')}</div>
      <div class="cp-go">
        <button type="button" class="cp-play" onclick="dcStartDrill('all')">Drill</button>
        <button type="button" class="cp-exam" onclick="dcOpenList('all')">Study the list</button>
      </div>
    </div>
    <div class="section-head"><h2>Your groups</h2><span class="sub">read them, then drill</span></div>
    <div class="mastery-list">${rows}</div>`;
}

function renderDichos(){
  if(dcMode === 'home') return renderDCHome();
  const g = dcS().groups.find(x => x.key === (dcMode === 'drill' ? dcGroupKey : dcFilter));
  const title = g ? g.name : 'Dichos';
  if(dcMode === 'drill'){
    const sub = dcIndex < dcQuestions.length ? `${dcIndex + 1} of ${dcQuestions.length}` : 'results';
    return `<div class="section-head"><h1>${escapeHtml(title)}</h1><span class="sub">${sub}</span>
        <button class="head-action" onclick="dcHome()">Exit</button></div>
      ${renderDCDrill()}`;
  }
  return `<div class="section-head"><h1>${escapeHtml(title)}</h1><span class="sub">${dcS().list().filter(d => dcInGroup(d, dcFilter)).length} ${dcS().many}</span>
      <button class="head-action" onclick="dcHome()">All groups</button></div>
    ${renderDCStudy()}`;
}
