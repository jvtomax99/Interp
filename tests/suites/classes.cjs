/* Classes (docs/features/classes.md), the library and the player: Home's
   study card, the More row and the tool tile open the library; a class card
   shows its first slide, length and Unchecked; the player moves one slide at
   a time with Next, Back, swipe and the arrow keys, its count and progress
   bar agreeing; nothing plays before a tap; Listen fetches that slide's own
   clip and plays it, Stop stops it, and moving on or leaving stops it too;
   the text under the picture is at reading size with the Spanish marked
   lang="es"; the controls are 44px or more and get the tap; sideways the
   slide fills the screen with the controls beside it, not on it; the place
   is kept on the phone and the card offers Continue; Back retraces the
   player, the library, then where you came from. Real class files; the
   sound card is stood in for. */
const L = require('../support/harness.cjs');
const O = L.OUT + 'classes/'; require('fs').mkdirSync(O, { recursive: true });
const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 600))); if (!c) process.exitCode = 1; };
const wait = ms => new Promise(r => setTimeout(r, ms));

function standIns(){
  window.__fetched = []; window.__clips = []; window.__stops = 0; window.__clipFail = null; window.__clipHold = null;
  const realFetch = window.fetch.bind(window);
  window.fetch = (u, o) => {
    const url = String(u && u.url || u);
    if (window.__clipFail && url.includes(window.__clipFail)) { __fetched.push({ url, status: 404 }); return Promise.resolve(new Response(null, { status: 404 })); }
    // Held: the download finishes only when the test lets it (__release()).
    if (window.__clipHold && url.includes(window.__clipHold)) {
      __fetched.push({ url, status: 'held' });
      return new Promise(ok => { window.__release = () => realFetch(u, o).then(ok); });
    }
    return realFetch(u, o).then(r => { if (/classes\/.*\/audio\//.test(url)) __fetched.push({ url, status: r.status }); return r; });
  };
  window.AudioContext = class {
    constructor(){ this.state = 'running'; this.destination = {}; }
    resume(){}
    decodeAudioData(b, ok){ setTimeout(() => ok({ bytes: b.byteLength }), 0); }
    createBufferSource(){ const s = { connect(){}, stop(){ __stops++; }, start(){ __clips.push({ bytes: s.buffer.bytes }); } }; return s; }
  };
}

const state = page => page.evaluate(() => ({
  cat: activeCategory, at: CLS.at,
  sub: (document.querySelector('#content .section-head .sub') || {}).textContent || '',
  count: (document.querySelector('.cls-count') || {}).textContent || '',
  bar: (document.querySelector('.cls-prog i') || { style: {} }).style.width || '',
  pic: (document.querySelector('.cls-pic') || {}).getAttribute ? document.querySelector('.cls-pic').getAttribute('src') : '',
  listen: (document.querySelector('.cls-listen-label') || {}).textContent || '',
  clips: __clips.length, fetched: __fetched.map(f => f.url.replace(/^.*classes\//, '')), stops: __stops
}));
const tapAt = (page, sel) => page.evaluate(s => {
  const e = document.querySelector(s); if (!e) return 'missing';
  const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const hit = document.elementFromPoint(x, y);
  return { w: Math.round(r.width), h: Math.round(r.height), mine: !!hit && (hit === e || e.contains(hit)) };
}, sel);

(async () => {
  const b = await L.chromium.launch();
  for (const [device, dark] of [['iphone', false], ['iphone', true], ['landscape', false], ['desktop', false]]) {
    const tag = device + (dark ? '-dark' : '');
    console.log('== ' + tag);
    const { page } = await L.boot(b, { device, dark, init: standIns });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    if (dark) await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.evaluate(() => { try{ localStorage.removeItem('ih_classPlace'); }catch(e){} });

    if (device === 'iphone' && !dark) {
      // The ways in: Home's study card, the More row, the tool tile.
      await L.go(page, 'home', 900);
      const card = await page.evaluate(() => !!document.querySelector(`.qa-card[onclick="setCategory('classes')"]`));
      ok(card, 'Home has a Classes study card');
      await page.evaluate(() => document.querySelector(`.qa-card[onclick="setCategory('classes')"]`).click()); await wait(1200);
      ok(await page.evaluate(() => activeCategory) === 'classes', 'the study card opens the library');
      const more = await page.evaluate(() => { const g = MORE_GROUPS.find(x => x.key === 'study'); return g.ids.includes('classes') && getToolTiles().some(t => t.id === 'classes'); });
      ok(more, 'Classes is a tool, in More under Study');
      await L.go(page, 'home', 400);
      await page.evaluate(() => openMoreSheet()); await wait(600);
      const row = await page.evaluate(() => { const r = [...document.querySelectorAll('[onclick*="setCategory(\'classes\')"]')].find(e => e.closest('.more-sheet, #moreSheet, .sm-sheet')); if (r) r.click(); return !!r; });
      await wait(900);
      ok(row && await page.evaluate(() => activeCategory) === 'classes', 'the More row opens the library');
    }

    await L.go(page, 'classes', 1500);
    const lib = await page.evaluate(() => {
      const c = document.querySelector('.cls-card'); if (!c) return null;
      return { n: document.querySelectorAll('.cls-card').length, img: c.querySelector('img').getAttribute('src'), loaded: c.querySelector('img').naturalWidth,
        meta: c.querySelector('.cls-card-meta').textContent.replace(/\s+/g, ' ').trim(), es: c.querySelector('[lang="es"]') ? c.querySelector('[lang="es"]').textContent : '' };
    });
    ok(lib && lib.n === 1 && /lvad\/slides\/01-cover\.webp$/.test(lib.img), 'the library shows the LVAD class with its first slide', lib);
    ok(lib && lib.loaded === 1920, 'its first slide picture loads', lib && lib.loaded);
    ok(lib && /^26 slides · 1\d min Unchecked$/.test(lib.meta), 'the card gives the length and says Unchecked', lib && lib.meta);
    ok(lib && lib.es === 'Enseñanza sobre el LVAD', 'the Spanish title under it is marked Spanish', lib && lib.es);
    await page.screenshot({ path: O + tag + '-library.png' });

    await page.evaluate(() => document.querySelector('.cls-card').click()); await wait(1000);
    let s = await state(page);
    ok(s.cat === 'class' && s.at === 0 && /01-cover\.webp$/.test(s.pic), 'a tap opens the class on its first slide', s);
    ok(s.sub === 'slide 1 of 26' && s.count === '1 / 26' && Math.abs(parseFloat(s.bar) - 100 / 26) < 0.1, 'the head, count and bar agree', s);
    ok(s.clips === 0 && s.fetched.length === 0, 'nothing plays (or downloads a clip) before a tap', s);
    ok(await page.evaluate(() => !!document.querySelector('.cls-unchecked')), 'the first slide says the class is unchecked');
    if (device !== 'landscape') await page.screenshot({ path: O + tag + '-slide1.png' });

    // Next, Back, the keys, and swipe on the picture.
    await page.evaluate(() => document.querySelectorAll('.cls-nav')[1].click()); await wait(300);
    s = await state(page);
    ok(s.at === 1 && s.count === '2 / 26' && /02-hf\.webp$/.test(s.pic), 'Next shows slide 2', s);
    await page.evaluate(() => document.querySelectorAll('.cls-nav')[0].click()); await wait(300);
    ok((await state(page)).at === 0, 'Back returns to slide 1');
    ok(await page.evaluate(() => document.querySelectorAll('.cls-nav')[0].disabled), 'Back is off on the first slide');
    await page.keyboard.press('ArrowRight'); await wait(300);
    ok((await state(page)).at === 1, 'the right arrow key moves on');
    await page.keyboard.press('ArrowLeft'); await wait(300);
    const swipe = await page.evaluate(async () => {
      const st = document.querySelector('.cls-stage');
      const t = (x, y) => [{ clientX: x, clientY: y }];
      clsTouchStart({ touches: t(300, 200) }); clsTouchEnd({ changedTouches: t(120, 214) });
      await new Promise(r => setTimeout(r, 200)); const a = CLS.at;
      clsTouchStart({ touches: t(120, 200) }); clsTouchEnd({ changedTouches: t(320, 190) });
      await new Promise(r => setTimeout(r, 200)); const b = CLS.at;
      clsTouchStart({ touches: t(200, 200) }); clsTouchEnd({ changedTouches: t(170, 320) });   // a scroll, not a swipe
      await new Promise(r => setTimeout(r, 200));
      return { left: a, right: b, scroll: CLS.at, onStage: !!st.getAttribute('ontouchend') };
    });
    ok(swipe.left === 1 && swipe.right === 0 && swipe.scroll === 0 && swipe.onStage, 'a swipe moves a slide, a scroll doesn\'t', swipe);

    // Listen: that slide's clip, Stop, and moving on stops it.
    await page.evaluate(() => clsGo(7)); await wait(300);
    await page.evaluate(() => document.querySelector('.cls-listen').click()); await wait(600);
    s = await state(page);
    ok(s.clips === 1 && s.fetched.length === 1 && /^lvad\/audio\/hardware\.[0-9a-f]{8}\.mp3$/.test(s.fetched[0]), 'Listen plays this slide\'s own clip', s);
    ok(s.listen === 'Stop' && await page.evaluate(() => document.querySelector('.cls-listen').getAttribute('aria-pressed')) === 'true', 'while it plays the button says Stop', s.listen);
    await page.evaluate(() => document.querySelector('.cls-listen').click()); await wait(200);
    s = await state(page);
    ok(s.stops === 1 && s.listen === 'Listen', 'Stop stops it', s);
    await page.evaluate(() => document.querySelector('.cls-listen').click()); await wait(400);
    await page.evaluate(() => document.querySelectorAll('.cls-nav')[1].click()); await wait(300);
    s = await state(page);
    ok(s.stops === 2 && s.listen === 'Listen' && s.at === 8, 'moving to the next slide stops it', s);
    await page.evaluate(() => { __clipFail = 'audio/power.'; document.querySelector('.cls-listen').click(); }); await wait(600);
    const fail = await page.evaluate(() => ({ note: document.querySelector('.cls-listen-note').textContent, hidden: document.querySelector('.cls-listen-note').hidden, label: document.querySelector('.cls-listen-label').textContent }));
    ok(!fail.hidden && /Couldn’t load the narration/.test(fail.note) && fail.label === 'Listen', 'a clip that won\'t load says so', fail);
    await page.evaluate(() => { __clipFail = null; });
    if (device === 'landscape') {
      const shown = await page.evaluate(() => { const n = document.querySelector('.cls-listen-note'), r = n.getBoundingClientRect(); return { display: getComputedStyle(n).display, w: r.width, inView: r.bottom <= innerHeight && r.top >= 0 }; });
      ok(shown.display !== 'none' && shown.w > 0 && shown.inView, 'sideways, the failed-clip note is still on screen', shown);
    }

    // Stop, Next or a redraw while the clip is still downloading: nothing
    // plays later, and the button never lies about what it's doing.
    await page.evaluate(() => { __clipHold = 'audio/power.'; __clips.length = 0; document.querySelector('.cls-listen').click(); });
    await wait(150);
    const loading = await page.evaluate(() => document.querySelector('.cls-listen-label').textContent);
    await page.evaluate(() => renderContent()); await wait(150);
    const redrawn = await page.evaluate(() => ({ label: document.querySelector('.cls-listen-label').textContent, cls: document.querySelector('.cls-listen').className }));
    ok(loading === 'Loading…' && redrawn.label === 'Loading…' && /is-loading/.test(redrawn.cls), 'a redraw while it loads still says Loading…', { loading, redrawn });
    await page.evaluate(() => document.querySelector('.cls-listen').click()); await wait(100);   // Stop, while loading
    await page.evaluate(() => { __release(); }); await wait(600);
    const late = await page.evaluate(() => ({ clips: __clips.length, label: document.querySelector('.cls-listen-label').textContent }));
    ok(late.clips === 0 && late.label === 'Listen', 'a clip that arrives after Stop doesn\'t play', late);
    await page.evaluate(() => { CLS_AUDIO.got = {}; __clipHold = 'audio/power.'; document.querySelector('.cls-listen').click(); }); await wait(150);
    await page.evaluate(() => document.querySelectorAll('.cls-nav')[1].click()); await wait(100);
    await page.evaluate(() => { __release(); }); await wait(600);
    const late2 = await page.evaluate(() => ({ clips: __clips.length, at: CLS.at }));
    ok(late2.clips === 0 && late2.at === 9, 'nor after moving to the next slide', late2);
    await page.evaluate(() => { __clipHold = null; clsGo(-1); });
    await wait(300);

    // The text under the picture.
    const text = await page.evaluate(() => {
      const sizes = [...document.querySelectorAll('.cls-p, .cls-block-h, .cls-word dt, .cls-word dd, h2.cls-title, p.cls-title')].map(e => parseFloat(getComputedStyle(e).fontSize));
      return { min: Math.min(...sizes), n: sizes.length, es: document.querySelectorAll('.cls-text [lang="es"]').length,
        title: document.querySelector('.cls-title').textContent };
    });
    ok(text.n > 0 && text.min >= 16, 'the slide\'s text is at reading size (16px or more)', text);
    ok(text.es >= 2 && text.title === 'Never both power sources at once.', 'the Spanish lines are marked Spanish', text);

    // The controls take the tap.
    for (const sel of ['.cls-nav', '.cls-listen', '.cls-ctl .cls-nav:last-child'].concat(device === 'landscape' ? [] : ['.head-action.cls-up'])) {
      const t = await tapAt(page, sel);
      ok(t.w >= 44 && t.h >= 44 && t.mine, `${sel} is 44px or more and gets the tap`, t);
    }

    if (device === 'landscape') {
      const land = await page.evaluate(() => {
        const st = document.querySelector('.cls-stage').getBoundingClientRect(), bar = document.querySelector('.cls-bar').getBoundingClientRect();
        const slideW = Math.min(innerWidth, innerHeight * 16 / 9), slideRight = (innerWidth + slideW) / 2;
        return { stage: [st.width, st.height], vw: innerWidth, vh: innerHeight, barLeft: bar.left, slideRight,
          top: document.elementFromPoint(innerWidth / 2, innerHeight / 2).className };
      });
      ok(land.stage[0] === land.vw && land.stage[1] === land.vh && /cls-pic/.test(land.top), 'sideways the slide fills the screen, over the bars', land);
      ok(land.barLeft >= land.slideRight - 1, 'the controls stand beside the slide, not on it', land);
    }
    await page.screenshot({ path: O + tag + '-slide9.png' });

    // The last slide: Start again and All classes, thumb-sized.
    if (device === 'iphone' && !dark) {
      await page.evaluate(() => clsGo(99)); await wait(400);
      await page.evaluate(() => document.querySelector('.cls-end').scrollIntoView({ block: 'center' })); await wait(300);
      const ends = await page.evaluate(() => [...document.querySelectorAll('.cls-end .btn')].map(b => { const r = b.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { t: b.textContent, h: Math.round(r.height), mine: h === b || b.contains(h) }; }));
      ok(ends.length === 4 && ends.every(e => e.h >= 44 && e.mine), 'the last slide offers Start again, Words, Check yourself and All classes', ends);
      await page.evaluate(() => clsGo(-17)); await wait(300);
    }

    // The class's words (step 3): a link under the controls opens every
    // word, a speaker per language in the phone's voice, the glossary card
    // when there is one; Back returns to the same slide.
    if (device !== 'landscape') {
      await page.evaluate(() => {
        window.__said = [];
        speechSynthesis.cancel = () => {};
        speechSynthesis.speak = u => __said.push({ text: u.text, lang: u.lang });
        // A word the glossary already has, so its card is offered.
        const cat = DATA.categories.find(c => c.id === 'cardiac') || DATA.categories[0];
        cat.terms.push({ id: 'tst-stroke', categoryId: cat.id, en: 'Stroke', es: 'Derrame cerebral' });
      });
      const link = await tapAt(page, '.cls-wordlink');
      ok(link.h >= 44 && link.mine, 'the Words link is thumb-sized and gets the tap', link);
      await page.evaluate(() => document.querySelector('.cls-wordlink').click()); await wait(600);
      const w = await page.evaluate(() => ({
        cat: activeCategory, rows: document.querySelectorAll('.cls-w').length,
        es: document.querySelectorAll('.cls-w-es[lang="es"]').length,
        lead: (document.querySelector('.cls-lead') || {}).textContent || '',
        open: [...document.querySelectorAll('.cls-w-open')].map(b => b.closest('.cls-w').querySelector('.cls-w-en').textContent),
        min: Math.min(...[...document.querySelectorAll('.cls-w-en, .cls-w-es')].map(e => parseFloat(getComputedStyle(e).fontSize))),
      }));
      ok(w.cat === 'class-words' && w.rows === 68 && w.es === 68, 'Words lists all 68 words, the Spanish marked Spanish', w);
      ok(w.min >= 16, 'the words are at reading size', w.min);
      ok(w.open.includes('Stroke') && /in the team glossary/.test(w.lead), 'a word in the glossary offers its card', w);
      const sp = await tapAt(page, '.cls-w-speak');
      ok(sp.w >= 44 && sp.h >= 44 && sp.mine, 'a speaker is 44px or more and gets the tap', sp);
      await page.evaluate(() => { const b = document.querySelectorAll('.cls-w')[1].querySelectorAll('.cls-w-speak'); b[0].click(); b[1].click(); });
      const said = await page.evaluate(() => __said);
      ok(said.length === 2 && said[0].text === 'Bridge to transplant' && said[0].lang === 'en-US' && said[1].text === 'Puente al trasplante' && /^es/.test(said[1].lang), 'the speakers say the word in English, then in Spanish', said);
      await page.screenshot({ path: O + tag + '-words.png' });
      const atBefore = await page.evaluate(() => CLS.at);
      await page.evaluate(() => navigateBack()); await wait(600);
      const back = await page.evaluate(() => ({ cat: activeCategory, at: CLS.at }));
      ok(back.cat === 'class' && back.at === atBefore, 'Back returns to the same slide', back);
      await page.evaluate(() => clsWordsOpen()); await wait(400);
      await page.evaluate(() => [...document.querySelectorAll('.cls-w-open')][0].click()); await wait(900);
      const card = await page.evaluate(() => ({ cat: activeCategory, flash: !!document.querySelector('.card[data-term-id="tst-stroke"]') }));
      ok(card.flash, 'Glossary card opens that term in its domain', card);
      await page.evaluate(() => navigateBack()); await wait(500);
      await page.evaluate(() => navigateBack()); await wait(500);
      ok(await page.evaluate(() => activeCategory) === 'class', 'and Back leads to the words, then the slide');
    }

    // The self-check (step 4): one question at a time, the answer on a tap,
    // "I knew it" or "Not yet", the total kept on this phone only.
    if (device !== 'landscape') {
      await page.evaluate(() => { try{ localStorage.removeItem('ih_classCheck'); }catch(e){} });
      const link = await tapAt(page, '.cls-checklink');
      ok(link.h >= 44 && link.mine, 'the Check yourself link is thumb-sized and gets the tap', link);
      await page.evaluate(() => document.querySelector('.cls-checklink').click()); await wait(600);
      const q1 = await page.evaluate(() => ({
        cat: activeCategory, eyebrow: (document.querySelector('.cls-q .cls-eyebrow') || {}).textContent,
        ask: (document.querySelector('.cls-q-ask') || {}).textContent, es: !!document.querySelector('.cls-q-ask[lang="es"]'),
        answer: !!document.querySelector('.cls-q-a'), size: parseFloat(getComputedStyle(document.querySelector('.cls-q-ask')).fontSize),
      }));
      ok(q1.cat === 'class-check' && q1.eyebrow === 'Question 1 of 6' && q1.ask === 'What does the PI reflect?' && q1.es, 'the first question, in English and Spanish', q1);
      ok(!q1.answer, 'the answer is hidden until asked for', q1);
      const show = await tapAt(page, '.cls-q-show');
      ok(show.h >= 44 && show.mine, 'Show answer is thumb-sized and gets the tap', show);
      await page.evaluate(() => document.querySelector('.cls-q-show').click()); await wait(400);
      const a1 = await page.evaluate(() => (document.querySelector('.cls-q-a .cls-q-text') || {}).textContent);
      ok(a1 === 'The heart’s own beats.', 'Show answer reveals the answer', a1);
      if (device === 'iphone') await page.screenshot({ path: O + tag + '-check.png' });
      const marks = [await tapAt(page, '.cls-q-knew'), await tapAt(page, '.cls-q-not')];
      ok(marks.every(m => m.h >= 44 && m.mine), 'I knew it and Not yet are thumb-sized and get the tap', marks);
      // Knew 4, not 2 (questions 3 and 5).
      for (const knew of [true, true, false, true, false, true]) {
        await page.evaluate(k => { if (document.querySelector('.cls-q-show')) document.querySelector('.cls-q-show').click(); }, knew); await wait(150);
        await page.evaluate(k => document.querySelector(k ? '.cls-q-knew' : '.cls-q-not').click(), knew); await wait(250);
      }
      const done = await page.evaluate(() => ({
        score: (document.querySelector('.cls-check-score') || {}).textContent,
        again: [...document.querySelectorAll('.cls-q-again .cls-q-ask, .cls-q-again > .cls-q-text:not(.cls-es)')].map(e => e.textContent),
        kept: JSON.parse(localStorage.getItem('ih_classCheck') || '{}').lvad,
      }));
      ok(done.score === '4 of 6', 'the end says how many you knew', done.score);
      ok(done.again.length === 2 && /Cola-colored/.test(done.again[0]) && /Render/.test(done.again[1]), 'and lists the ones to look at again, with their answers', done.again);
      ok(done.kept && done.kept.knew === 4 && done.kept.of === 6 && /^\d{4}-\d\d-\d\d$/.test(done.kept.on), 'the result is kept on this phone', done.kept);
      if (device === 'iphone') await page.screenshot({ path: O + tag + '-check-done.png' });
      await page.evaluate(() => navigateBack()); await wait(600);
      ok(await page.evaluate(() => activeCategory) === 'class', 'Back returns to the class');
      // A run left halfway never carries into another class: Back lands on a fresh start.
      const fresh = await page.evaluate(() => {
        clsCheckOpen(); document.querySelector('.cls-q-show').click(); document.querySelector('.cls-q-not').click();
        const half = CLS_CHK.i;
        CLS_CHK.id = 'another-class';   // as if another class's run were left halfway
        renderContent();
        return { half, i: CLS_CHK.i, marks: CLS_CHK.marks.length, eyebrow: (document.querySelector('.cls-q .cls-eyebrow') || {}).textContent };
      });
      ok(fresh.half === 1 && fresh.i === 0 && fresh.marks === 0 && fresh.eyebrow === 'Question 1 of 6', 'another class\'s half-done run starts fresh here', fresh);
      await page.evaluate(() => navigateBack()); await wait(500);
      await page.evaluate(() => setCategory('classes')); await wait(600);
      const last = await page.evaluate(() => (document.querySelector('.cls-last') || {}).textContent);
      ok(last === 'Self-check: 4 of 6', 'the library card shows the last result', last);
      await page.evaluate(() => navigateBack()); await wait(600);
    }

    // The place is kept, and the card offers Continue.
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('ih_classPlace') || '{}').lvad);
    ok(kept === 8, 'where you are is kept on the phone', kept);
    await page.evaluate(() => setCategory('classes')); await wait(700);
    const resume = await page.evaluate(() => (document.querySelector('.cls-resume') || {}).textContent || '');
    ok(resume === 'Continue: slide 9', 'the card offers Continue', resume);
    await page.evaluate(() => document.querySelector('.cls-card').click()); await wait(700);
    ok((await state(page)).at === 8, 'Continue opens on the kept slide');

    // Back retraces: player, library, Home. Leaving stops the sound.
    await L.go(page, 'home', 500);
    await page.evaluate(() => setCategory('classes')); await wait(600);
    await page.evaluate(() => clsOpen('lvad')); await wait(600);
    await page.evaluate(() => document.querySelector('.cls-listen').click()); await wait(400);
    const before = (await state(page)).stops;
    await page.evaluate(() => navigateBack()); await wait(600);
    const back1 = await state(page);
    await page.evaluate(() => navigateBack()); await wait(600);
    const back2 = await page.evaluate(() => activeCategory);
    ok(back1.cat === 'classes' && back1.stops === before + 1 && back2 === 'home', 'Back goes to the library (stopping the sound), then Home', { back1: back1.cat, stopped: back1.stops - before, back2 });
    // All classes, from a player opened from the library, is Back: the library's Back then leads Home.
    await page.evaluate(() => setCategory('classes')); await wait(500);
    await page.evaluate(() => clsOpen('lvad')); await wait(500);
    await page.evaluate(() => clsUp()); await wait(700);
    const up = await page.evaluate(() => activeCategory);
    await page.evaluate(() => navigateBack()); await wait(600);
    const upBack = await page.evaluate(() => activeCategory);
    ok(up === 'classes' && upBack === 'home', 'All classes returns to the library without adding a step', { up, upBack });
    // Leaving by the tab bar stops the sound too.
    if (device === 'iphone' && !dark) {
      await page.evaluate(() => clsOpen('lvad')); await wait(500);
      await page.evaluate(() => document.querySelector('.cls-listen').click()); await wait(400);
      const s0 = (await state(page)).stops;
      await page.evaluate(() => document.querySelector('.tabbar-btn[aria-label="Chat"]').click()); await wait(700);
      ok((await page.evaluate(() => __stops)) === s0 + 1, 'leaving by the tab bar stops the sound');
    }

    ok(errors.length === 0, 'no page errors', errors);
    await page.context().close();
  }
  // A short or zoomed desktop window (no touch) keeps the normal page: the
  // slide never covers the screen with no way out.
  {
    const { page } = await L.boot(b, { device: 'desktop' });
    await page.setViewportSize({ width: 1000, height: 430 });
    await page.evaluate(() => setCategory('classes')); await wait(1200);
    await page.evaluate(() => clsOpen('lvad', 0)); await wait(700);
    const pos = await page.evaluate(() => getComputedStyle(document.querySelector('.cls-stage')).position);
    ok(pos !== 'fixed', 'a short desktop window keeps the slide in the page', pos);
    await page.context().close();
  }
  await b.close();
})();
