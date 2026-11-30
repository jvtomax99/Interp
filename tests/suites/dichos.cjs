/* Dichos (docs/features/dichos.md): the list is whole (every entry graded,
   every trap entry carrying its trap, every clinic line holding its dicho);
   Home's study rail and the tool tile open it; the front page's four groups
   add up to every dicho; Study has a 44px speaker on each dicho and line,
   playing its recording (dichos/audio), the phone's es-US Latin American
   voice only when a recording won't load; search and global search; the
   drill always offers the right rendering, offers a trap entry's own trap,
   never offers another rendering that is also right, counts the trap when it
   catches you, and ends in results. The phone's voices are stood in for. */
const L = require('../support/harness.cjs');
const O = L.OUT + 'dichos/'; require('fs').mkdirSync(O, { recursive: true });
const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 600))); if (!c) process.exitCode = 1; };
const wait = ms => new Promise(r => setTimeout(r, ms));

function standIns(){
  window.__sa = [];
  const voices = [{ name: 'Mónica', lang: 'es-ES' }, { name: 'Paulina', lang: 'es-MX' }, { name: 'Samantha', lang: 'en-US' }];
  const synth = { getVoices(){ return voices; }, cancel(){}, addEventListener(){}, removeEventListener(){},
    speak(u){ if (u.volume === 0) return; window.__sa.push({ text: u.text, lang: u.lang, voice: u.voice ? u.voice.name : '' }); setTimeout(() => u.onend && u.onend(), 120); } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; } };
  // The recordings: the real files are fetched (and logged); the sound card
  // is stood in for, logging each clip started. __clipFail makes a clip's
  // download fail, to see the phone's voice take over.
  window.__fetched = []; window.__clips = []; window.__clipFail = null; window.__clipHang = null;
  window.__RealAudioContext = window.AudioContext;
  const realFetch = window.fetch.bind(window);
  window.fetch = (u, o) => {
    const url = String(u && u.url || u);
    if (window.__clipFail && url.includes(window.__clipFail)) { __fetched.push({ url, status: 404 }); return Promise.resolve(new Response(null, { status: 404 })); }
    if (window.__clipHang && url.includes(window.__clipHang)) { __fetched.push({ url, status: 'hangs' }); return new Promise(() => {}); }
    return realFetch(u, o).then(r => { if (/dichos\/audio\//.test(url)) __fetched.push({ url, status: r.status }); return r; });
  };
  window.AudioContext = class {
    constructor(){ this.state = 'running'; this.destination = {}; }
    resume(){}
    decodeAudioData(b, ok){ setTimeout(() => ok({ bytes: b.byteLength }), 0); }
    createBufferSource(){ const s = { connect(){}, stop(){}, start(){ __clips.push({ bytes: s.buffer.bytes }); setTimeout(() => s.onended && s.onended(), 120); } }; return s; }
  };
}
// A tap on a speaker, then what it played: the clip fetched and started, or the phone's voice.
async function hear(page, sel, fail, hang){
  return page.evaluate(async ([sel, fail, hang]) => {
    __sa.length = 0; __clips.length = 0; __fetched.length = 0; __clipFail = fail || null; __clipHang = hang || null;
    if (fail || hang) DC_AUDIO.got = {};
    const btn = document.querySelector(sel);
    btn.click();
    const lit = btn.classList.contains('speaking');
    await new Promise(r => setTimeout(r, hang ? DC_CLIP_WAIT + 400 : 500));
    __clipFail = null; __clipHang = null;
    return { fetched: __fetched.slice(), clip: __clips[0] || null, clips: __clips.length, device: __sa[0] || null, lit, after: btn.classList.contains('speaking') };
  }, [sel, fail, hang]);
}

(async () => {
  const b = await L.chromium.launch();
  let first = true;
  for (const [device, dark] of [['iphone', false], ['iphone', true], ['narrow', false], ['desktop', false]]) {
    const tag = device + (dark ? '-dark' : '');
    console.log('== ' + tag);
    const { page } = await L.boot(b, { device, dark, init: standIns });
    if (dark) await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));

    if (first) {
      first = false;
      // The data, once: plain checks that keep a future edit honest.
      const data = await page.evaluate(() => {
        const bad = [];
        const ids = new Set();
        for (const d of DICHOS) {
          if (ids.has(d.id)) bad.push(d.id + ': duplicate id'); ids.add(d.id);
          if (!['same', 'close', 'trap', 'none'].includes(d.match)) bad.push(d.id + ': match');
          if (!d.es || !d.means || !d.say || !d.heard || !d.heardEn) bad.push(d.id + ': a field is empty');
          if (d.match === 'trap' && !d.trap) bad.push(d.id + ': a trap with no trap');
          if (d.match === 'none' && d.en) bad.push(d.id + ': no saying, but en is set');
          if (d.trap && (d.trap === d.say || (d.alsoOk || []).includes(d.trap))) bad.push(d.id + ': the trap is also marked right');
          if (!['neutral', 'crude'].includes(d.register)) bad.push(d.id + ': register');
          const core = d.es.replace(/[.!?]+$/, '').toLowerCase();
          if (!d.heard.toLowerCase().includes(core)) bad.push(d.id + ': the clinic line does not hold the dicho');
          for (const k of d.kin || []) { const o = DICHOS.find(x => x.id === k); if (!o || !(o.kin || []).includes(d.id)) bad.push(d.id + ': kin ' + k + ' not both ways'); }
          if (/—/.test(JSON.stringify(d))) bad.push(d.id + ': em dash');
        }
        return { n: DICHOS.length, bad, traps: DICHOS.filter(d => d.match === 'trap').length };
      });
      ok(data.n === 20 && !data.bad.length, 'the list: 20 dichos, each whole and graded', data);

      // The recordings say today's words: every saying and clinic line has its
      // clip, recorded from the text it shows now (tests/tools/dichos-voices.cjs
      // re-records what changed), and no clip is left over.
      const fs = require('fs'), path = require('path');
      const AUD = path.join(__dirname, '..', '..', 'dichos', 'audio');
      const man = JSON.parse(fs.readFileSync(path.join(AUD, 'voices.json'), 'utf8'));
      // The names come from the app's own dcClipUrl, so the app and the files agree.
      const want = await page.evaluate(() => [
        ...DICHOS.flatMap(d => [[dcClipUrl(d.id, d.es), d.es, 'es'], [dcClipUrl(d.id, d.heard), d.heard, 'es']]),
        ...DOCTOR_IDIOMS.flatMap(d => [[dcClipUrl(d.id, d.en), d.en, 'en'], [dcClipUrl(d.id, d.heard), d.heard, 'en']]),
      ].map(([u, t, l]) => [u.replace('dichos/audio/', ''), t, l]));
      const stale = want.filter(([f, text, lang]) => { const c = man.clips[f]; return !c || c.text !== text || c.lang !== lang || c.voice !== man.voices[lang].id || !fs.existsSync(path.join(AUD, f)) || fs.statSync(path.join(AUD, f)).size < 2000; }).map(x => x[0]);
      const extra = fs.readdirSync(AUD).filter(f => f.endsWith('.mp3') && !want.some(w => w[0] === f));
      ok(want.length === 86 && new Set(want.map(w => w[0])).size === 86 && !stale.length && !extra.length, 'recordings: all 86 present, one name each, saying the current text (else run tests/tools/dichos-voices.cjs)', { stale, extra });
      // Each one decodes as real sound in the browser, between 0.8 and 15 seconds.
      const decoded = await page.evaluate(async files => {
        const ac = new __RealAudioContext(), bad = [];
        for (const f of files) {
          try { const b = await (await fetch('dichos/audio/' + f)).arrayBuffer(); const buf = await ac.decodeAudioData(b); if (!(buf.duration > 0.8 && buf.duration < 15)) bad.push(f + ' ' + buf.duration); }
          catch (e) { bad.push(f + ' ' + e); }
        }
        return bad;
      }, want.map(w => w[0]));
      ok(!decoded.length, 'every recording decodes as real sound of a sensible length', decoded);
      ok(data.traps >= 2, 'at least the two traps from the video (Ojos que no ven, meando fuera del tiesto)', data);

      // The drill's options, over many builds: four, no repeats, the right one
      // in, a trap entry's trap in, nothing else that is also right.
      const drill = await page.evaluate(() => {
        const bad = [];
        for (let run = 0; run < 60; run++) {
          dcGroupKey = 'all'; buildDCDrill();
          const trapIds = DICHOS.filter(d => d.match === 'trap').map(d => d.id);
          if (!trapIds.every(t => dcQuestions.some(q => q.id === t))) bad.push('a mixed drill without every trap');
          for (const q of dcQuestions) {
            const d = DICHOS.find(x => x.id === q.id);
            const o = q.options;
            if (o.length !== 4 || new Set(o).size !== 4) bad.push(d.id + ': options ' + JSON.stringify(o));
            if (o[q.answer] !== d.say) bad.push(d.id + ': answer');
            if (d.trap && !(q.lures.length === 1 && o[q.lures[0]] === d.trap)) bad.push(d.id + ': trap not offered');
            const right = new Set([d.say, d.en, ...(d.alsoOk || [])].filter(Boolean));
            o.forEach((x, i) => { if (i !== q.answer && right.has(x)) bad.push(d.id + ': a right rendering marked wrong: ' + x); });
            const kin = (d.kin || []).map(k => DICHOS.find(x => x.id === k).say);
            o.forEach(x => { if (kin.includes(x)) bad.push(d.id + ': a near neighbour offered: ' + x); });
          }
        }
        return { bad: [...new Set(bad)].slice(0, 10), len: dcQuestions.length };
      });
      ok(!drill.bad.length && drill.len === 10, 'drill, 60 builds: ten, every trap in, four options each, the right one, the trap, no other right answer', drill);
      // The doctors' idioms: whole, grouped, each line holding its idiom, ids
      // unique across both lists, and the same drill guarantees.
      const docs = await page.evaluate(() => {
        const bad = [], ids = new Set(DICHOS.map(d => d.id));
        for (const d of DOCTOR_IDIOMS) {
          if (ids.has(d.id)) bad.push(d.id + ': id used twice'); ids.add(d.id);
          if (!DC_DOC_GROUPS.some(g => g.key === d.group)) bad.push(d.id + ': group');
          if (!d.en || !d.means || !d.say || !d.heard || !d.heardEs) bad.push(d.id + ': a field is empty');
          if (d.trap && (d.trap === d.say || (d.alsoOk || []).includes(d.trap))) bad.push(d.id + ': the trap is also marked right');
          const core = (d.mark || d.en.replace(/[.!?]+/g, '')).toLowerCase();
          if (!d.heard.toLowerCase().includes(core)) bad.push(d.id + ': the clinic line does not hold the idiom');
          if (/\u2014/.test(JSON.stringify(d))) bad.push(d.id + ': em dash');
        }
        dcSide = 'doctors';
        for (let run = 0; run < 60; run++) {
          dcGroupKey = 'all'; buildDCDrill();
          for (const q of dcQuestions) {
            const d = DOCTOR_IDIOMS.find(x => x.id === q.id), o = q.options;
            if (!d) { bad.push('a patients\' dicho in the doctors\' drill'); continue; }
            if (o.length !== 4 || new Set(o).size !== 4) bad.push(d.id + ': options');
            if (o[q.answer] !== d.say) bad.push(d.id + ': answer');
            if (d.trap && !(q.lures.length === 1 && o[q.lures[0]] === d.trap)) bad.push(d.id + ': trap not offered');
            const right = new Set([d.say, ...(d.alsoOk || [])]);
            o.forEach((x, i) => { if (i !== q.answer && right.has(x)) bad.push(d.id + ': a right rendering marked wrong'); });
          }
        }
        dcSide = 'patients';
        return { n: DOCTOR_IDIOMS.length, bad: [...new Set(bad)].slice(0, 10), len: dcQuestions.length };
      });
      ok(docs.n === 23 && !docs.bad.length && docs.len === 10, 'doctors\' idioms: 23, each whole, drill options sound over 60 builds', docs);
      await page.evaluate(() => { dcMode = 'home'; });
    }

    // Home: first on the study rail, and a tool tile right after Sound-Alikes.
    const home = await page.evaluate(() => {
      const titles = [...document.querySelectorAll('#content .qa-card .qa-title')].map(e => e.textContent.trim());
      const tiles = getToolTiles().map(t => t.id);
      return { railFirst: titles.indexOf('Dichos') >= 0 && titles[titles.indexOf('Dichos') + 1] === 'Sound-Alikes',
        tileAfterSA: tiles[tiles.indexOf('soundalikes') + 1] === 'dichos', more: MORE_GROUPS.find(g => g.key === 'study').ids.includes('dichos') };
    });
    ok(home.railFirst && home.tileAfterSA && home.more, 'Home rail first, tool tile after Sound-Alikes, in More under Study', home);
    await page.evaluate(() => { const c = [...document.querySelectorAll('#content .qa-card')].find(x => /Dichos/.test(x.textContent)); c.scrollIntoView({ block: 'center' }); c.click(); });
    await wait(900);

    const fp = await page.evaluate(() => {
      const box = sel => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'center' });
        const q = e.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return { h: Math.round(q.height), hit: !!hit && e.contains(hit) }; };
      const rows = [...document.querySelectorAll('#content .dc-group')].map(r => ({ name: r.querySelector('.mastery-name').textContent, n: parseInt(r.querySelector('.mastery-pct').textContent, 10),
        btns: r.querySelectorAll('.mastery-go').length }));
      const go = [...document.querySelectorAll('#content .dc-group .mastery-go')].map(e => { e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(),
        hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return { h: Math.round(q.height), hit: !!hit && e.contains(hit) }; });
      const out = { cat: activeCategory, h1: document.querySelector('#content h1').textContent, play: box('.dc-hero .cp-play'), list: box('.dc-hero .cp-exam'), say: box('.dc-hero .sa-pair-say'),
        rows, go, sideways: document.documentElement.scrollWidth - innerWidth, title: document.title };
      window.scrollTo(0, 0); return out;
    });
    ok(fp.cat === 'dichos' && fp.h1 === 'Dichos' && /^Dichos/.test(fp.title), 'the Dichos screen opens, one h1, tab title', fp);
    ok(fp.play && fp.play.h >= 44 && fp.play.hit && fp.list.h >= 44 && fp.list.hit && fp.say.h >= 44 && fp.say.hit, 'Drill, Study the list and the speaker: 44px and taking their tap', fp);
    ok(fp.rows.length === 4 && fp.rows[0].name === 'Traps' && fp.rows.reduce((n, r) => n + r.n, 0) === 20 && fp.rows.every(r => r.btns === 2), 'four groups, Traps first, counts adding up to 20', fp.rows);
    ok(fp.go.every(x => x.h >= 40 && x.hit) && fp.sideways <= 0, 'group buttons take their own tap; no sideways scroll', fp);
    const heard = await hear(page, '.dc-hero .sa-pair-say');
    ok(heard.clip && heard.clip.bytes > 2000 && !heard.device && heard.fetched.length === 1 && /(^|\/)dichos\/audio\/ojos-que-no-ven\.[0-9a-f]{8}\.mp3$/.test(heard.fetched[0].url) && heard.fetched[0].status === 200 && heard.lit && !heard.after,
      'the card’s dicho plays its recording, not the phone’s voice; the speaker glows while it plays, then stops', heard);
    // Three quick taps: one clip plays, the button ends unlit.
    const quick = await page.evaluate(async () => {
      __clips.length = 0; __sa.length = 0; const b = document.querySelector('.dc-hero .sa-pair-say');
      b.click(); b.click(); b.click(); await new Promise(r => setTimeout(r, 500));
      return { clips: __clips.length, device: __sa.length, lit: b.classList.contains('speaking') };
    });
    ok(quick.clips === 1 && !quick.device && !quick.lit, 'three quick taps: one clip, nothing doubled, the speaker ends unlit', quick);
    if (device === 'iphone' && !dark) {
      const slow = await hear(page, '.dc-hero .sa-pair-say', null, 'ojos-que-no-ven');
      ok(!slow.clip && slow.device && slow.device.lang === 'es-US' && !slow.after, 'a recording that hangs: after 3 s the phone’s voice says it instead, and the late clip never plays', slow);
    }
    const heroSpoke = (await hear(page, '.dc-hero .sa-pair-say', 'ojos-que-no-ven')).device;
    ok(heroSpoke && /^Ojos que no ven/.test(heroSpoke.text) && heroSpoke.lang === 'es-US' && heroSpoke.voice === 'Paulina', 'a recording that won’t load: the phone speaks it in es-US, Latin American voice', heroSpoke);
    if (device === 'iphone') { await page.screenshot({ path: O + 'front-' + tag + '.png' });
      await page.evaluate(() => window.scrollTo(0, document.querySelector('.mastery-list').getBoundingClientRect().top + scrollY - 120)); await wait(200);
      await page.screenshot({ path: O + 'groups-' + tag + '.png' }); await page.evaluate(() => window.scrollTo(0, 0)); }

    await page.evaluate(() => document.querySelector('.dc-hero .cp-exam').click()); await wait(300);
    const st = await page.evaluate(() => {
      const btns = [...document.querySelectorAll('#dcList .sa-say')].slice(0, 10).map(x => { x.scrollIntoView({ block: 'center' });
        const q = x.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return { w: Math.round(q.width), h: Math.round(q.height), hit: !!hit && x.contains(hit) }; });
      window.scrollTo(0, 0);
      return { cards: document.querySelectorAll('#dcList .dc-card').length, says: document.querySelectorAll('#dcList .sa-say').length,
        donts: document.querySelectorAll('#dcList .dc-dont').length, traps: DICHOS.filter(d => d.trap).length,
        crude: document.querySelectorAll('#dcList .dc-crude').length, btns, sideways: document.documentElement.scrollWidth - innerWidth,
        searchFont: parseFloat(getComputedStyle(document.getElementById('dcSearch')).fontSize),
        topbar: (() => { const t = document.querySelector('.topbar'); return !!t && t.getBoundingClientRect().height > 0 && getComputedStyle(t).display !== 'none'; })() };
    });
    ok(st.cards === 20 && st.says === 40, 'Study lists all 20, a speaker on each dicho and each line', st);
    ok(st.donts === st.traps && st.crude === 1, 'a Don’t say line on every trap, the crude one tagged', st);
    ok(st.btns.every(x => x.w >= 44 && x.h >= 44 && x.hit), 'speakers 44px and taking their own tap', st.btns);
    ok(st.sideways <= 0 && st.searchFont >= 16 && !st.topbar, 'no sideways scroll, search 16px, no glossary search bar', st);
    if (device === 'iphone') { await page.screenshot({ path: O + 'study-' + tag + '.png' }); }

    const search = await page.evaluate(async () => {
      const i = document.getElementById('dcSearch'); i.focus(); i.value = 'tiesto'; i.dispatchEvent(new Event('input'));
      await new Promise(r => setTimeout(r, 50));
      const one = document.querySelectorAll('#dcList .dc-card').length, kept = document.activeElement === i;
      i.value = 'out of sight'; i.dispatchEvent(new Event('input')); const trapFound = document.querySelectorAll('#dcList .dc-card').length;
      i.value = 'zzqx'; i.dispatchEvent(new Event('input')); const none = !!document.querySelector('#dcList .ff-empty');
      i.value = ''; i.dispatchEvent(new Event('input'));
      setDCFilter('trap'); const trapOnly = [...document.querySelectorAll('#dcList .dc-card')].length; setDCFilter('all');
      const g = collectSearchMatches('ojos que no ven').filter(m => m.group === 'Dichos');
      return { one, kept, trapFound, none, trapOnly, global: g.length, target: g[0] && g[0].target };
    });
    ok(search.one === 1 && search.kept && search.trapFound === 1 && search.none, 'search: "tiesto" and "out of sight" each find one, focus kept, nothing found says so', search);
    ok(search.trapOnly === 2 && search.global === 1 && search.target === 'dichos', 'the Traps filter, and global search finds "ojos que no ven" under Dichos', search);

    // The drill: Traps' Practise drills just the two, a trap picked counts.
    const tr = await page.evaluate(() => { dcHome(); const r = [...document.querySelectorAll('.dc-group')].find(x => /Traps/.test(x.textContent));
      [...r.querySelectorAll('.mastery-go')].find(b => b.textContent === 'Practise').click();
      return { n: dcQuestions.length, head: document.querySelector('.section-head h1').textContent, sub: document.querySelector('.section-head .sub').textContent,
        opts: document.querySelectorAll('.quiz-option').length, marked: !!document.querySelector('.dc-heard .sa-hit') }; });
    ok(tr.n === 2 && tr.head === 'Traps' && tr.sub === '1 of 2' && tr.opts === 4 && tr.marked, 'Practise on Traps: two questions, four options, the dicho picked out in the line', tr);
    if (device === 'iphone') await page.screenshot({ path: O + 'drill-' + tag + '.png' });
    const res = await page.evaluate(async () => {
      const pick = () => { const q = dcQuestions[dcIndex]; document.querySelectorAll('.quiz-option')[q.lures[0]].click(); };
      pick(); const said = document.querySelector('.quiz-explain b').textContent, wrong = !!document.querySelector('.quiz-option.wrong'), right = !!document.querySelector('.quiz-option.correct');
      document.querySelector('.quiz-actions .btn.primary').click(); await new Promise(r => setTimeout(r, 50));
      pick(); document.querySelector('.quiz-actions .btn.primary').click(); await new Promise(r => setTimeout(r, 50));
      return { said, wrong, right, summary: document.querySelector('.results-summary').textContent, missed: document.querySelectorAll('.dc-card').length };
    });
    ok(res.said === 'That’s the trap.' && res.wrong && res.right, 'picking the trap says so and shows the right one', res);
    ok(/caught you 2 times/.test(res.summary) && res.missed === 2, 'results count the traps and show the missed cards', res);
    if (device === 'iphone') await page.screenshot({ path: O + 'results-' + tag + '.png' });
    const errs = page.__errors || [];
    ok(!errs.length, 'no page errors', errs);
    const exit = await page.evaluate(() => { [...document.querySelectorAll('.quiz-actions .btn')].find(b => b.textContent === 'All groups').click(); return !!document.querySelector('.dc-hero'); });
    ok(exit, 'All groups goes back to the front page', exit);

    // Leave a drill halfway, then find a dicho with the global search: it opens on that dicho's card.
    const found = await page.evaluate(async () => {
      dcStartDrill('all'); answerDC(0); nextDC(); setCategory('home');
      await new Promise(r => setTimeout(r, 300));
      gsMatches = collectSearchMatches('tiesto'); const i = gsMatches.findIndex(m => m.group === 'Dichos'); gsGo(i);
      await new Promise(r => setTimeout(r, 300));
      const cards = [...document.querySelectorAll('#dcList .dc-card h2')].map(h => h.textContent);
      return { cat: activeCategory, mode: dcMode, cards, quiz: !!document.querySelector('.quiz-card') };
    });
    ok(found.cat === 'dichos' && found.mode === 'study' && found.cards.length === 1 && /tiesto/.test(found.cards[0]) && !found.quiz,
      'a global search hit opens on that dicho, even after leaving a drill halfway', found);

    // Doctors say: the switch, four groups adding up to 23, the card speaks
    // English, the list shows every trap, search, a drill in Spanish.
    const doc = await page.evaluate(async () => {
      dcHome();
      const btn = [...document.querySelectorAll('.dc-sides .ff-chip')].find(b => /Doctors say/.test(b.textContent));
      btn.scrollIntoView({ block: 'center' }); const q = btn.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      const tap = { h: Math.round(q.height), hit: !!hit && btn.contains(hit) };
      btn.click(); await new Promise(r => setTimeout(r, 100));
      const rows = [...document.querySelectorAll('#content .dc-group')].map(r => parseInt(r.querySelector('.mastery-pct').textContent, 10));
      __sa.length = 0; __fetched.length = 0; document.querySelector('.dc-hero .sa-pair-say').click();
      await new Promise(r => setTimeout(r, 500));
      const spoke = { fetched: __fetched.slice(), device: __sa[0] || null };
      const pressed = document.querySelector('.dc-sides .ff-chip.is-active').textContent;
      dcOpenList('all'); await new Promise(r => setTimeout(r, 50));
      const cards = document.querySelectorAll('#dcList .dc-card').length, donts = document.querySelectorAll('#dcList .dc-dont').length;
      const i = document.getElementById('dcSearch'); i.value = 'bosque'; i.dispatchEvent(new Event('input'));
      const bosque = [...document.querySelectorAll('#dcList .dc-card h2')].map(h => h.textContent);
      i.value = ''; i.dispatchEvent(new Event('input'));
      return { tap, rows, spoke, pressed, cards, donts, traps: DOCTOR_IDIOMS.filter(d => d.trap).length, bosque, sideways: document.documentElement.scrollWidth - innerWidth };
    });
    ok(doc.tap.h >= 44 && doc.tap.hit && /Doctors say 23/.test(doc.pressed), 'the Doctors say switch: 44px, takes its tap, shows 23', doc);
    ok(doc.rows.length === 4 && doc.rows.reduce((n, x) => n + x, 0) === 23, 'Doctors say: four groups adding up to 23', doc.rows);
    ok(!doc.spoke.device && doc.spoke.fetched.length === 1 && /(^|\/)dichos\/audio\/out-of-the-woods\.[0-9a-f]{8}\.mp3$/.test(doc.spoke.fetched[0].url) && doc.spoke.fetched[0].status === 200, 'its card plays the idiom’s English recording', doc.spoke);
    ok(doc.cards === 23 && doc.donts === doc.traps && doc.bosque.length === 1 && /woods/.test(doc.bosque[0]) && doc.sideways <= 0,
      'its list: all 23, a Don\u2019t say on every trap, "bosque" finds the woods one, no sideways scroll', doc);
    if (device === 'iphone') { await page.evaluate(() => { dcHome(); window.scrollTo(0, 0); }); await wait(200); await page.screenshot({ path: O + 'doctors-front-' + tag + '.png' });
      await page.evaluate(() => { dcOpenList('all'); window.scrollTo(0, 0); }); await wait(200); await page.screenshot({ path: O + 'doctors-study-' + tag + '.png' }); }
    const dd = await page.evaluate(async () => {
      dcStartDrill('all'); const q = dcQuestions[0], d = DOCTOR_IDIOMS.find(x => x.id === q.id);
      const prompt = document.querySelector('.ff-drill-prompt').textContent, ask = document.querySelector('.sa-ask').textContent;
      const marked = !!document.querySelector('.dc-heard .sa-hit');
      if (q.lures.length) document.querySelectorAll('.quiz-option')[q.lures[0]].click(); else document.querySelectorAll('.quiz-option')[q.answer].click();
      const lead = document.querySelector('.quiz-explain b').textContent;
      return { prompt, ask, marked, lead, trap: !!q.lures.length, n: dcQuestions.length };
    });
    ok(dd.n === 10 && dd.prompt === 'The doctor says' && /Spanish/.test(dd.ask) && dd.marked && dd.lead === (dd.trap ? 'That\u2019s the trap.' : 'Correct.'),
      'a doctors\' drill: ten, "The doctor says", the idiom picked out, the trap named when picked', dd);
    if (device === 'iphone') await page.screenshot({ path: O + 'doctors-drill-' + tag + '.png' });
    const found2 = await page.evaluate(async () => {
      dcSide = 'patients'; setCategory('home'); await new Promise(r => setTimeout(r, 300));
      gsMatches = collectSearchMatches('out of the woods'); gsGo(gsMatches.findIndex(m => m.group === 'Dichos'));
      await new Promise(r => setTimeout(r, 300));
      return { side: dcSide, cards: [...document.querySelectorAll('#dcList .dc-card h2')].map(h => h.textContent) };
    });
    ok(found2.side === 'doctors' && found2.cards.length === 1 && /woods/.test(found2.cards[0]), 'global search "out of the woods" opens the doctors\' side on that card', found2);
    const errs2 = page.__errors || [];
    ok(!errs2.length, 'no page errors on the doctors\' side', errs2);
    await page.evaluate(() => { dcSide = 'patients'; });
    await page.context().close();
  }
  await b.close();
})().catch(e => { console.log('  FAIL crashed ' + e.stack); process.exitCode = 1; });
