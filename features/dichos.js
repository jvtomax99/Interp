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
   function runs. Nothing is stored: not the drill, not the results. */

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
function dcGroup(key){ return DC_GROUPS.find(g => g.key === key) || DC_GROUPS[3]; }
function dcInGroup(d, key){ return key === 'all' || d.match === key; }
function dcEntry(id){ return DICHOS.find(d => d.id === id); }

let dcMode = 'home';       // 'home' (the groups) | 'study' (the list) | 'drill'
let dcQuery = '';
let dcFilter = 'all';      // the list's filter: 'all' or a group key
let dcGroupKey = 'all';    // what the drill draws from
let dcEntered = -1;        // the question whose card last slid in
let dcQuestions = [];
let dcIndex = 0;
let dcAnswers = [];
let dcRevealed = false;

// The dicho and its clinic line, in the Latin American voice Sound-Alikes uses.
function dcSpeak(btn, id){
  const d = dcEntry(id);
  if(d) saSpeak(btn, d.es, 'es');
}
function dcSpeakLine(btn, id){
  const d = dcEntry(id);
  if(d) saSpeak(btn, d.heard, 'es');
}
function dcHush(){ window.speechSynthesis && window.speechSynthesis.cancel(); }

function dcMatches(d, q){
  if(!q) return true;
  const needle = foldText(q).toLowerCase();
  return [d.es, d.means, d.say, d.en, d.trap, d.careful, d.heard, d.heardEn, ...(d.alsoOk || [])]
    .some(v => foldText(v || '').toLowerCase().includes(needle));
}
function dcFiltered(){
  return DICHOS.filter(d => dcInGroup(d, dcFilter)).filter(d => dcMatches(d, dcQuery));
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
  const d = dcEntry(id);
  dcHush(); dcMode = 'study'; dcFilter = 'all'; dcQuery = d ? d.es : '';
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
  const fill = shuffle(DICHOS.filter(o => o.id !== d.id && !kin.has(o.id) && !(o.kin || []).includes(d.id)).map(o => o.say))
    .filter(x => !banned.has(x) && !own.includes(x))
    .slice(0, 3 - own.length);
  const options = shuffle([right, ...own, ...fill]);
  return { options, answer: options.indexOf(right), lures: own.map(x => options.indexOf(x)) };
}
// A mixed drill is ten, and always holds every trap: they are what it trains.
function buildDCDrill(){
  const pool = DICHOS.filter(d => dcInGroup(d, dcGroupKey));
  const traps = dcGroupKey === 'all' ? pool.filter(d => d.match === 'trap') : [];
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

// The clinic line with the dicho picked out (it may sit mid-sentence, without
// its full stop, or start lower-case).
function dcMarked(d){
  const core = d.es.replace(/[.!?]+$/, '');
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
  const g = dcGroup(d.match);
  const id = escapeAttr(JSON.stringify(d.id));
  const nearest = d.en && d.en !== d.say ? `<p class="dc-also">Nearest English saying: ${escapeHtml(d.en)}</p>` : '';
  return `
    <article class="ff-card sa-card dc-card" style="--ff-color:${g.color};">
      <div class="ff-head">
        <h2 class="ff-es">${escapeHtml(d.es)}</h2>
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
          <p class="sa-line-to">${escapeHtml(d.heardEn)}</p>
        </div>
      </div>
      ${dcSources(d)}
      ${d.esChecked ? '' : '<p class="sa-unchecked">Not yet checked by a staff interpreter.</p>'}
    </article>`;
}

function renderDCCards(){
  const list = dcFiltered();
  if(!list.length) return `<div class="ff-empty">No dicho matches that. Try a word in Spanish or English.</div>`;
  return list.map(dcCard).join('');
}

function renderDCStudy(){
  const chip = (f, label, count) => `<button type="button" class="ff-chip${dcFilter===f?' is-active':''}" onclick="setDCFilter('${f}')">${label} ${count}</button>`;
  return `
    <div class="ff-filters">
      ${chip('all', 'All', DICHOS.length)}${DC_GROUPS.map(g => chip(g.key, escapeHtml(g.name), DICHOS.filter(d => d.match === g.key).length)).join('')}
    </div>
    <div class="search ff-search" style="margin-bottom:17px;">
      <input type="text" id="dcSearch" placeholder="Search a dicho or its English"
             value="${escapeHtml(dcQuery)}" oninput="dcSearch(this.value)" aria-label="Search dichos">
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
      ? (missed.length ? 'The ones you missed are below, with what they mean.' : 'Every rendering kept what the patient meant.')
      : (lured
        ? `A trap caught you ${lured === 1 ? 'once' : lured + ' times'}: the English saying that sounds right and means something else. Those are below.`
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

  const q = dcQuestions[dcIndex], d = dcEntry(q.id), g = dcGroup(d.match);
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
      <span class="tag" style="--tag-color:${g.color};">Dicho</span>
      <span class="quiz-counter">${dcIndex + 1} / ${dcQuestions.length}</span>
    </div>
    <p class="ff-drill-prompt">The patient says</p>
    <div class="dc-heard-row">
      <button type="button" class="sa-say" aria-label="Hear the sentence" onclick="dcSpeakLine(this, ${id})">${ICON_SPEAKER}</button>
      <p class="ff-drill-heard dc-heard">&ldquo;${dcMarked(d)}&rdquo;</p>
    </div>
    <p class="sa-ask">Which rendering keeps what the patient meant?</p>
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
    html += `<div class="quiz-explain"><b>${lead}</b> <b>${escapeHtml(d.es)}</b> means: ${escapeHtml(d.means)}${d.careful ? ' ' + escapeHtml(d.careful) : ''}</div>
      <div class="ff-example"><div class="ff-line ff-true"><span class="ff-line-mark">&#10003;</span><span>${escapeHtml(d.heardEn)}</span></div></div>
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
  const star = dcEntry('ojos-que-no-ven') || DICHOS[0];
  const sid = escapeAttr(JSON.stringify(star.id));
  const bars = [5, 9, 14, 8, 12, 6, 10, 4].map((h, i) => `<i style="--h:${h}; --b:${i}"></i>`).join('');
  const count = g => DICHOS.filter(d => d.match === g.key).length;
  const rows = DC_GROUPS.map((g, i) => {
    const list = DICHOS.filter(d => d.match === g.key);
    const samples = list.slice(0, 2).map(d => `<span class="sa-sample">${escapeHtml(d.es.replace(/[.!?]+$/, ''))}</span>`).join('');
    return `
      <div class="mastery-row sa-group dc-group${din}" style="--dom:${g.color}; --i:${i + 1}">
        <div class="mastery-top">
          <span class="mastery-dot"></span>
          <span class="mastery-id">
            <span class="mastery-name">${escapeHtml(g.name)}</span>
            <span class="mastery-weight">${escapeHtml(g.blurb)}</span>
          </span>
          <span class="mastery-pct">${list.length}<small> ${list.length === 1 ? 'dicho' : 'dichos'}</small></span>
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
    <div class="section-head"><h1>Dichos</h1><span class="sub">${DICHOS.length} sayings</span></div>
    <div class="cp-card sa-hero dc-hero${din}" style="--i:0">
      <div class="cp-hud"><small>Say what they mean</small></div>
      <div class="sa-pair">
        <button type="button" class="sa-pair-say" onclick="dcSpeak(this, ${sid})" aria-label="Hear ${escapeAttr(star.es)}">${ICON_SPEAKER}</button>
        <span class="sa-wave" aria-hidden="true">${bars}</span>
        <p class="sa-pair-words"><b>${escapeHtml(star.es)}</b></p>
        <p class="sa-pair-means">Not “${escapeHtml(star.trap || '')}” It means: ${escapeHtml(star.say.charAt(0).toLowerCase() + star.say.slice(1))}</p>
      </div>
      <div class="cp-chips">${DC_GROUPS.map(g => `<span class="cp-chip"><b>${count(g)}</b> ${escapeHtml(g.chip)}</span>`).join('')}</div>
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
  const g = DC_GROUPS.find(x => x.key === (dcMode === 'drill' ? dcGroupKey : dcFilter));
  const title = g ? g.name : 'Dichos';
  if(dcMode === 'drill'){
    const sub = dcIndex < dcQuestions.length ? `${dcIndex + 1} of ${dcQuestions.length}` : 'results';
    return `<div class="section-head"><h1>${escapeHtml(title)}</h1><span class="sub">${sub}</span>
        <button class="head-action" onclick="dcHome()">Exit</button></div>
      ${renderDCDrill()}`;
  }
  return `<div class="section-head"><h1>${escapeHtml(title)}</h1><span class="sub">${DICHOS.filter(d => dcInGroup(d, dcFilter)).length} dichos</span>
      <button class="head-action" onclick="dcHome()">All groups</button></div>
    ${renderDCStudy()}`;
}
