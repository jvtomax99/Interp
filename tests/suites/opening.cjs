/* The opening, Badge in (docs/features/opening.md, features/opening.js).
   It plays on a fresh start on a phone and covers Home until it mounts; Home
   draws underneath meanwhile (no added wait) and its hello waits for the
   opening to end; a tap before the badge arrives skips straight to Home; a
   tap on the badge scans, turns green, says "Welcome in, <first name>" and
   opens into Home; afterwards nothing is left over Home (elementFromPoint
   reaches Home's search). Not with ?open= (a notification), not when it is
   switched off, not on the reload after an update, not on a computer, not
   when the app comes back from the background. Still takes the short path.
   More's Opening card: the switches, the badge title, Replay. */
const L = require('../support/harness.cjs');
const O = L.OUT + 'opening/'; require('fs').mkdirSync(O, { recursive: true });
const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 600))); if (!c) process.exitCode = 1; };
const wait = ms => new Promise(r => setTimeout(r, ms));
// Watch for the opening's end and the hello's first frame, from the very start.
const WATCH = () => { window.__opLog = []; addEventListener('hub-opening-done', () => window.__opLog.push(['done', performance.now()]));
  const iv = setInterval(() => { if (document.querySelector('.home-wave-canvas')) { window.__opLog.push(['hello', performance.now()]); clearInterval(iv); } }, 40); };
const state = page => page.evaluate(() => ({ up: !!document.querySelector('.op'), cover: document.documentElement.classList.contains('op-cover'),
  log: (window.__opLog || []).map(e => e[0]) }));
const homeReached = page => page.evaluate(() => { const s = document.querySelector('#content.is-home .home-search, #content.is-home input, #content.is-home [class*="search"]');
  if (!s) return { found: false }; const r = s.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { found: true, hit: !!el && (s === el || s.contains(el) || el.contains(s)), under: el && (el.className || el.tagName) + '' }; });

// The music (opening/music-1.m4a): asked for when the opening mounts, played only after a tap.
// A browser that can't decode AAC (the open-source Chromium on GitHub) says so in OP.musicErr and plays nothing, silently.
const music = page => page.evaluate(() => ({ asked: !!OP.musicData, on: !!OP.mus, playing: !!(OP.mus && OP.mus.src), ac: OP.ac ? OP.ac.state : null,
  noAac: !!OP.musicErr }));

// Tap to enter: where sound waits for a touch, the badge waits for one first.
const gate = page => page.evaluate(() => ({ gate: OP.gate, cta: document.querySelector('.op-cta').textContent, ctaOp: +getComputedStyle(document.querySelector('.op-cta')).opacity, rig: +getComputedStyle(document.querySelector('.op-rig')).opacity }));

(async () => {
  const b = await L.chromium.launch();

  console.log('== a fresh start on a phone');
  {
    const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init: WATCH });
    const s = await state(page);
    ok(s.up && !s.cover, 'the opening is up and its cover gone once it mounted', s);
    const home = await page.evaluate(() => { const c = document.querySelector('#content'); return !!c && c.classList.contains('is-home') && c.children.length > 0; });
    ok(home, 'Home is drawn underneath meanwhile (the opening adds no wait to it)');
    ok(await page.evaluate(() => hubOpeningUp()), 'hubOpeningUp() says so, for the hello');
    const bar = () => page.evaluate(() => ({ meta: document.querySelector('meta[name="theme-color"]').content, html: getComputedStyle(document.documentElement).backgroundColor }));
    const barUp = await bar();
    barUp.body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    ok(/^#[0-9a-f]{6}$/.test(barUp.meta) && barUp.meta !== '#f3f6fc' && barUp.html === barUp.body && barUp.body !== 'rgb(244, 246, 250)',
      'the phone\'s top bar (theme-color and the page\'s background) takes the scene\'s color while it is up, not white', barUp);
    const card = await page.evaluate(() => ({ nm: document.querySelector('.op-nm').textContent, rl: document.querySelector('.op-rl').textContent,
      wel: document.querySelector('.op-wel').textContent, face: !!document.querySelector('.op-pic svg.ds-art .ds-sheet'),
      noId: !document.querySelector('.op img[src*="photo"], .op [class*="barcode"]') }));
    ok(card.nm === 'Jose V.' && card.rl === 'Staff Interpreter' && card.wel === 'Welcome in, Jose', 'the card: "Jose V.", Staff Interpreter; "Welcome in, Jose"', card);
    ok(card.face, 'Dr. Smiley where the photo goes');
    await page.screenshot({ path: O + 'arriving.png' });
    await wait(2300);
    const g0 = await gate(page), m0 = await music(page);
    ok(m0.asked && m0.on && m0.ac === 'suspended', 'the music is started at open, held paused by a browser that wants a touch first (as an iPhone does)', m0);
    // Tap to enter pulses between .3 and 1 on purpose (opFrame): visible means over .25, whatever the phase.
    ok(g0.gate && g0.cta === 'Tap to enter' && g0.ctaOp > .25 && g0.rig === 0, 'so it waits at Tap to enter, the badge not dropped yet', g0);
    await page.screenshot({ path: O + 'enter.png' });
    await page.touchscreen.tap(195, 420);
    await wait(300);
    const g1 = await gate(page), m1e = await music(page);
    ok(!g1.gate && g1.cta === 'Tap your badge to begin' && m1e.ac === 'running' && (m1e.playing || m1e.noAac), 'the touch starts the music and the badge drops in', { g1, m1e });
    ok((await state(page)).up, 'Tap to enter is not a skip: the opening stays up');
    await wait(2300);
    await page.screenshot({ path: O + 'badge.png' });
    ok((await state(page)).log.indexOf('hello') < 0, 'the hello has not started under the opening', await state(page));
    const box = await page.evaluate(() => { const r = document.querySelector('.op-holder').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.touchscreen.tap(box.x, box.y);
    // Green from 0.95 s after the tap, the welcome from 1.05 s; on a busy machine frames come late, so wait for it (2.5 s at most).
    await page.waitForFunction(() => +getComputedStyle(document.querySelector('.op-wel')).opacity > .5, null, { timeout: 2500 }).catch(() => {});
    const g = await page.evaluate(() => ({ wel: +getComputedStyle(document.querySelector('.op-wel')).opacity, lc: getComputedStyle(document.querySelector('.op-lr')).getPropertyValue('--lc').trim() }));
    ok(g.wel > .5 && g.lc === '#5de3a0', 'the tap: green, and the welcome shows', g);
    const m1 = await music(page);
    ok(m1.ac === 'running' && (m1.on && m1.playing || m1.noAac), 'the tap starts the music' + (m1.noAac ? ' (this browser cannot decode AAC: none, and no error)' : ''), m1);
    await page.screenshot({ path: O + 'green.png' });
    await page.waitForFunction(() => !document.querySelector('.op'), null, { timeout: 4000 }).catch(() => {});
    const after = await state(page);
    ok(!after.up && after.log[0] === 'done', 'it ends by itself and says so (hub-opening-done)', after);
    ok(!(await music(page)).on, 'the music is fading out over Home (let go when the opening ends)');
    const reach = await homeReached(page);
    ok(reach.found && reach.hit, 'nothing is left over Home: a tap on its search reaches it', reach);
    const barAfter = await bar();
    barAfter.body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    ok(barAfter.meta === '#f3f6fc' && barAfter.body === 'rgb(244, 246, 250)' && !(await page.evaluate(() => document.documentElement.classList.contains('op-on'))), 'the top bar is Home\'s again after the hand-over', barAfter);
    await wait(3500);
    const log = await page.evaluate(() => window.__opLog);
    const d = log.find(e => e[0] === 'done'), h = log.find(e => e[0] === 'hello');
    ok(d && h && h[1] > d[1], 'Home\'s hello plays after the opening, not under it', log);
    // Coming back from the background is not a start.
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
    await wait(400);
    ok(!(await state(page)).up, 'coming back to the app does not play it again');
    ok(!page.__errors.length, 'no page errors', page.__errors);
    await ctx.close();
  }

  console.log('== the light follows the clock');
  {
    const table = await (async () => { const { ctx, page } = await L.boot(b, { device: 'iphone', opening: false, settle: 300 });
      const t = await page.evaluate(() => [0, 4, 5, 10, 11, 15, 16, 23].map(h => h + ':' + openingLook(h)).join(' ')); await ctx.close(); return t; })();
    ok(table === '0:evening 4:evening 5:morning 10:morning 11:midday 15:midday 16:evening 23:evening', 'morning 5-11, midday 11-4, evening and night 4 pm-5 am', table);
    for (const [at, look, clip] of [['2026-11-06T08:00:00', 'morning', 'pavilion-morning-1'], ['2026-11-06T13:00:00', 'midday', 'pavilion-1'], ['2026-11-06T21:00:00', 'evening', 'pavilion-evening-1']]) {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, settle: 500, clock: at });
      const s = await page.evaluate(() => { const v = document.querySelector('.op-bg'), op = document.querySelector('.op');
        return { attr: document.documentElement.getAttribute('data-op-look'), cls: op && op.className, src: v && [...v.querySelectorAll('source')].map(x => x.getAttribute('src')).join(' '),
          poster: v && v.getAttribute('poster'), bg: op && getComputedStyle(op).backgroundImage }; });
      ok(s.attr === look && s.cls.includes('op-' + look) && s.src.includes(clip + '.mp4') && s.src.includes(clip + '.webm') && s.poster.includes(clip + '.webp') && s.bg.includes(clip + '.webp'),
        at.slice(11, 16) + ': the ' + look + ' look (its loop, its still behind it)', s);
      const top = await page.evaluate(() => ({ meta: document.querySelector('meta[name="theme-color"]').content, body: getComputedStyle(document.body).backgroundColor }));
      const want = { morning: ['#5c5459', 'rgb(92, 84, 89)'], midday: ['#52515a', 'rgb(82, 81, 90)'], evening: ['#1a1923', 'rgb(26, 25, 35)'] }[look];
      ok(top.meta === want[0] && top.body === want[1], at.slice(11, 16) + ': the top bar takes this light\'s top edge', top);
      // While the ring opens, Home shows inside it: nothing behind the scene but Home.
      const ring = await page.evaluate(() => { cancelAnimationFrame(OP.raf); OP.t0 = 1e12; OP.tap = 3; OP.cues = { b: 1, c: 1, w: 1 }; opFrame(5.2);
        const op = document.querySelector('.op'), r = document.querySelector('.op-reader').getBoundingClientRect();
        const el = document.elementsFromPoint(r.left + r.width / 2, r.top - 60);
        return { bg: getComputedStyle(op).backgroundImage, opening: op.classList.contains('is-opening'), mask: document.querySelector('.op-scene').style.maskImage || document.querySelector('.op-scene').style.webkitMaskImage }; });
      ok(ring.opening && ring.bg === 'none' && /radial-gradient/.test(ring.mask), at.slice(11, 16) + ': inside the opening ring is Home, not the still', ring);
      ok(await page.evaluate(() => !document.documentElement.classList.contains('op-on') && document.querySelector('meta[name="theme-color"]').content === '#f3f6fc'),
        at.slice(11, 16) + ': once the ring opens, the top bar is Home\'s again');
      await page.evaluate(() => { OP.tap = null; OP.ring = null; document.querySelector('.op').classList.remove('is-opening'); const sc = document.querySelector('.op-scene'); sc.style.maskImage = sc.style.webkitMaskImage = ''; OP.t0 = performance.now() - 2000; });
      if (look === 'evening') {
        const w = await page.evaluate(() => getComputedStyle(document.querySelector('.op-holder'), '::after').backgroundColor);
        ok(/rgba\(56, 78, 170/.test(w), 'the evening badge takes the cool light', w);
      }
      await page.waitForTimeout(1900);
      await page.screenshot({ path: O + 'look-' + look + '.png' });
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
  }

  console.log('== a phone that allows sound before a touch');
  {
    const b2 = await L.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    const { page } = await L.boot(b2, { device: 'iphone', opening: true, settle: 900 });
    await wait(600);
    const m = await music(page);
    ok(m.ac === 'running' && (m.playing || m.noAac), 'the music plays from the moment the opening is up, before any tap', m);
    const g = await gate(page);
    ok(!g.gate && g.cta === 'Tap your badge to begin', 'so there is no Tap to enter: the badge drops in by itself', g);
    ok(!page.__errors.length, 'no page errors', page.__errors);
    await b2.close();
  }

  console.log('== a tap before the badge arrives');
  {
    const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, settle: 500, init: WATCH });
    await page.touchscreen.tap(195, 300); // Tap to enter
    await wait(250);
    await page.touchscreen.tap(195, 300); // then a tap while it drops
    await wait(450);
    const s = await state(page);
    ok(!s.up && s.log[0] === 'done', 'straight to Home', s);
    const reach = await homeReached(page);
    ok(reach.found && reach.hit, 'and Home takes taps', reach);
    await ctx.close();
  }

  console.log('== when it does not play');
  for (const [label, opts] of [
    ['a notification started the app (?open=chat)', { query: '?open=chat' }],
    ['switched off in More', { opening: false }],
    ['the reload after an update', { init: () => sessionStorage.setItem('ih_opReload', '1') }],
    ['a computer', { device: 'desktop' }],
  ]) {
    const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, settle: 600, ...opts });
    const s = await state(page);
    ok(!s.up && !s.cover, 'not on ' + label, s);
    if (label.startsWith('the reload')) ok(await page.evaluate(() => sessionStorage.getItem('ih_opReload') === null), 'the reload flag is used once');
    await ctx.close();
  }

  console.log('== Still (reduced motion)');
  {
    const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, reducedMotion: true, settle: 500, init: WATCH });
    const s = await page.evaluate(() => ({ still: document.querySelector('.op').classList.contains('is-still'), video: getComputedStyle(document.querySelector('.op-bg')).display,
      rig: +getComputedStyle(document.querySelector('.op-rig')).opacity, tr: document.querySelector('.op-rig').style.transform }));
    ok(s.still && s.video === 'none' && s.rig === 1 && !s.tr, 'no drift, the badge already hanging, no swing', s);
    ok(await page.evaluate(() => getComputedStyle(document.querySelector('.op-tour'), '::before').animationName === 'none'), 'no light passing over the logo (the plain logo)');
    await page.screenshot({ path: O + 'still.png' });
    await page.touchscreen.tap(195, 300);
    await wait(150);
    ok(await page.evaluate(() => document.querySelector('.op').classList.contains('is-green')), 'the tap goes straight to green');
    await wait(1000);
    ok(!(await state(page)).up, 'then Home fades in (gone within a second)');
    await ctx.close();
  }

  console.log('== More\'s Opening card');
  {
    const { ctx, page } = await L.boot(b, { device: 'iphone', opening: false, settle: 4200 });
    await page.evaluate(() => { localStorage.removeItem('ih_opening'); openMoreSheet(); moreSubOpen('opening'); });
    await wait(400);
    const c = await page.evaluate(() => { const i = document.getElementById('opTitleInput'); return { on: document.getElementById('opOnSwitch').getAttribute('aria-checked'),
      snd: document.getElementById('opSoundSwitch').getAttribute('aria-checked'), font: parseFloat(getComputedStyle(i).fontSize), ph: i.placeholder }; });
    ok(c.on === 'true' && c.snd === 'true' && c.ph === 'Staff Interpreter', 'on and Sound on by default; the title field shows Staff Interpreter', c);
    ok(c.font >= 16, 'the title field never zooms an iPhone (16px or more)', c.font);
    await page.evaluate(() => document.querySelector('.op-more').scrollIntoView({ block: 'center' }));
    await wait(300);
    await page.screenshot({ path: O + 'more-card.png' });
    await page.click('#opOnSwitch'); await page.click('#opSoundSwitch');
    const off = await page.evaluate(() => ({ on: localStorage.getItem('ih_opening'), snd: localStorage.getItem('ih_openingSound'), a: document.getElementById('opOnSwitch').getAttribute('aria-checked') }));
    ok(off.on === 'off' && off.snd === 'off' && off.a === 'false', 'the switches turn it and its sound off, on this phone', off);
    await page.click('#opOnSwitch');
    ok(await page.evaluate(() => localStorage.getItem('ih_opening') === null), 'and back on');
    ok(await page.evaluate(() => { const t = openingMoreHtml(); return /Soft music/.test(t); }), 'the Sound switch says it covers the music');
    await page.click('#opSoundSwitch');
    await page.fill('#opTitleInput', 'Per Diem <b>Interpreter</b>');
    await page.click('text=Replay the opening');
    await wait(600);
    const r = await page.evaluate(() => ({ up: !!document.querySelector('.op'), rl: document.querySelector('.op-rl') && document.querySelector('.op-rl').innerHTML, saved: localStorage.getItem('ih_badgeTitle') }));
    ok(r.up && r.rl === 'Per Diem &lt;b&gt;Interpreter&lt;/b&gt;' && r.saved === 'Per Diem <b>Interpreter</b>', 'Replay plays it with the new title, as plain text', r);
    const m2 = await music(page);
    ok(m2.ac === 'running' && (m2.on || m2.noAac), 'Replay is a tap, so the music plays while the badge waits', m2);
    await page.keyboard.press('Escape');
    await wait(400);
    ok(!(await state(page)).up, 'Escape skips it');
    ok(!page.__errors.length, 'no page errors', page.__errors);
    await ctx.close();
  }
  // Your photo on the badge (More, My photo on the badge): off unless chosen; the photo you added
  // with your name (ih_myPhoto), only while that name is the one set here. Dr. Smiley steps off the
  // badge then: he stands by the reader, waving (his clip drawn through its matte), and grins on green.
  console.log('== your photo on the badge');
  {
    const PH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#c0392b"/></svg>');
    // A string, not a closure: the page gets the script's text only (addInitScript).
    const withPhoto = (name, photo, on) => `localStorage.setItem('ih_myPhoto', ${JSON.stringify(JSON.stringify({ name, photo }))});` + (on ? `localStorage.setItem('ih_badgePhoto', 'on');` : '');
    const badge = page => page.evaluate(() => { const q = s => document.querySelector(s), box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      const apart = (a, o) => a.r <= o.l || a.l >= o.r || a.b <= o.t || a.t >= o.b;
      const img = q('.op-photo'), dr = q('.op-dr'), card = q('.op-card'), cs = dr && getComputedStyle(dr);
      const shown = !!dr && cs.display !== 'none' && +cs.opacity > .9;
      // His drawn frame: how much of it is solid (him), its corner see-through, and the box of his
      // visible pixels on screen (what must stay clear; his frame's empty corners may overlap).
      let px = null, d = dr && box(dr); const cv = q('.op-dr-cv');
      if (cv && cv.width && dr.classList.contains('is-live')) {
        // Read through a 2D copy: his canvas may be WebGL (opDrGl) or 2D.
        const w = cv.width, h = cv.height, c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
        c.drawImage(cv, 0, 0); const a = c.getImageData(0, 0, w, h).data, r = cv.getBoundingClientRect(), k = r.width / w;
        let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 20) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        px = { solid: +(n / (w * h)).toFixed(2), corner: a[3] };
        if (n) d = { l: r.left + x0 * k, t: r.top + y0 * k, r: r.left + (x1 + 1) * k, b: r.top + (y1 + 1) * k };
      }
      return { img: !!img, loaded: !!img && img.classList.contains('is-in') && +getComputedStyle(img).opacity === 1, under: getComputedStyle(q('.op-pic svg.op-face')).visibility,
        has: card.classList.contains('has-photo'), dr: !!dr, shown, live: !!dr && dr.classList.contains('is-live'), px, cur: OP.dr ? OP.dr.cur : null,
        grinAt: OP.dr ? +OP.dr.v.grin.currentTime.toFixed(2) : null, still: dr ? q('.op-dr-still').getAttribute('src') : null,
        onScreen: !!d && d.l >= 0 && d.r <= innerWidth && d.t >= 0 && d.b <= innerHeight,
        clear: !!d && ['.op-holder', '.op-ttl', '.op-cta', '.op-reader'].map(k => [k, apart(d, box(q(k)))]).filter(x => !x[1]).map(x => x[0]),
        faces: document.querySelectorAll('.op-face .ds-sheet').length }; });
    {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init: withPhoto('jose  vazquez', PH, true) });
      await page.touchscreen.tap(195, 420); await wait(2600);
      await page.waitForFunction(() => document.querySelector('.op-dr.is-live'), null, { timeout: 4000 }).catch(() => {});
      const s = await badge(page);
      ok(s.img && s.loaded && s.under === 'hidden', 'turned on: your photo where Dr. Smiley was, over him once loaded', s);
      ok(s.shown && s.onScreen && s.faces === 1, 'he steps off the badge and stands on the screen', s);
      ok(s.clear.length === 0, 'clear of the badge, the reader, Tap your badge and the Hub\'s name', s.clear);
      ok(s.live && s.px && s.px.solid > .2 && s.px.solid < .8 && s.px.corner < 10 && s.cur === 'wave', 'his wave plays, cut out: solid where he is, see-through around him', s);
      await page.screenshot({ path: O + 'photo-badge.png' });
      const box = await page.evaluate(() => { const r = document.querySelector('.op-holder').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await page.touchscreen.tap(box.x, box.y);
      await page.waitForFunction(() => OP.dr && OP.dr.cur === 'grin' && OP.dr.v.grin.currentTime > .2, null, { timeout: 2500 }).catch(() => {});
      const g = await badge(page);
      ok(g.cur === 'grin' && g.grinAt > .2 && /smiley-grin/.test(g.still), 'on green: his big grin and wave', g);
      ok(g.clear.indexOf('.op-holder') < 0, 'still clear of the badge as it comes down onto the reader', g.clear);
      await page.screenshot({ path: O + 'photo-green.png' });
      await page.waitForFunction(() => !document.querySelector('.op'), null, { timeout: 4000 }).catch(() => {});
      ok(await page.evaluate(() => !OP.dr), 'his clips are let go once the opening ends');
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
    for (const [label, init] of [
      ['not turned on (the photo is there, the switch is off)', withPhoto('Jose Vazquez', PH, false)],
      ['the photo belongs to a different name', withPhoto('Ana Ruiz', PH, true)],
    ]) {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init });
      const s = await badge(page);
      ok(!s.img && !s.dr && !s.has && s.faces === 1, label + ': Dr. Smiley on the badge, as before', s);
      await ctx.close();
    }
    {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init: withPhoto('Jose Vazquez', 'https://interp.test/no-such-photo.jpg', true) });
      await wait(500);
      const s = await badge(page);
      ok(!s.img && !s.shown && !s.has && s.under === 'visible', 'a photo that cannot load: Dr. Smiley stays on the badge, not beside the reader', s);
      await ctx.close();
    }
    {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, reducedMotion: true, name: 'Jose Vazquez', settle: 900, init: withPhoto('Jose Vazquez', PH, true) });
      const s = await badge(page);
      ok(s.shown && !s.live && /smiley-wave/.test(s.still) && s.cur === null, 'Still: he stands there as a picture, no clip', s);
      await page.touchscreen.tap(195, 300); await wait(300);
      const g = await badge(page);
      ok(/smiley-grin/.test(g.still), 'and grins on the tap', g.still);
      await ctx.close();
    }
    {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: false, name: 'Jose Vazquez', settle: 4200 });
      await page.evaluate(() => { openMoreSheet(); moreSubOpen('opening'); });
      await wait(400);
      const sw = () => page.evaluate(() => ({ a: document.getElementById('opPhotoSwitch').getAttribute('aria-checked'), k: localStorage.getItem('ih_badgePhoto') }));
      ok((await sw()).a === 'false', 'More: My photo on the badge is off by default', await sw());
      await page.click('#opPhotoSwitch');
      const t0 = await sw(), toast = await page.evaluate(() => (document.querySelector('.toast, #toast') || {}).textContent || '');
      ok(t0.a === 'false' && t0.k === null && /Add a photo first/.test(toast), 'with no photo yet it stays off and says where to add one', { t0, toast });
      await page.evaluate(PH => localStorage.setItem('ih_myPhoto', JSON.stringify({ name: 'Jose Vazquez', photo: PH })), PH);
      await page.click('#opPhotoSwitch');
      ok(JSON.stringify(await sw()) === JSON.stringify({ a: 'true', k: 'on' }), 'with one, it turns on, on this phone', await sw());
      await page.evaluate(() => document.querySelector('.op-more').scrollIntoView({ block: 'center' }));
      await wait(300);
      await page.screenshot({ path: O + 'more-card-photo.png' });
      await page.click('#opPhotoSwitch');
      ok((await sw()).k === null, 'and off again');
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
    // A photo added on another phone signed in to the same account (Jose, 2026-11-06): it is in the
    // team list for your name, never in this phone's ih_myPhoto. The switch takes it, and the list's
    // listener saves it on this phone so the next start's badge has it before the list arrives.
    {
      const srv = { 'team-members': { 'jose vazquez': { name: 'Jose Vazquez', photo: PH, photoPath: null, updatedAt: 1 } } };
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: false, name: 'Jose Vazquez', settle: 4200, init: `sessionStorage.setItem('__srv', ${JSON.stringify(JSON.stringify(srv))});` });
      const cached = await page.evaluate(() => { try{ return JSON.parse(localStorage.getItem('ih_myPhoto') || 'null'); }catch(e){ return 'bad'; } });
      ok(cached && cached.photo === PH && cached.name === 'Jose Vazquez', 'a photo from your account (another phone) is saved on this phone too', cached && { name: cached.name, has: !!cached.photo });
      await page.evaluate(() => { localStorage.removeItem('ih_myPhoto'); openMoreSheet(); moreSubOpen('opening'); });
      await wait(400);
      const sw = () => page.evaluate(() => ({ a: document.getElementById('opPhotoSwitch').getAttribute('aria-checked'), k: localStorage.getItem('ih_badgePhoto') }));
      await page.click('#opPhotoSwitch');
      ok(JSON.stringify(await sw()) === JSON.stringify({ a: 'true', k: 'on' }), 'More: My photo on the badge turns on with the account\'s photo, even before it is saved here', await sw());
      ok(await page.evaluate(PH => openingPhoto() === PH, PH), 'and the badge uses it');
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
  }

  console.log('== log in or link your account');
  {
    const ME = JSON.stringify({ member: true, uid: 'u1', code: 'TEAMCODE', role: 'member', kind: 'team', joinedAt: 1 });
    const pill = page => page.evaluate(() => { const b = document.querySelector('.op-acct'); if (!b) return null;
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
      return { x, y, top: r.top, bottom: r.bottom, op: +getComputedStyle(b).opacity, hit: h === b,
        badge: document.querySelector('.op-purp').getBoundingClientRect().bottom, reader: document.querySelector('.op-reader').getBoundingClientRect().top }; });
    for (const c of [{ n: 'a phone in the team', me: true }, { n: 'a phone not in the team', me: false }]) {
      const init = c.me ? `localStorage.setItem('ih_access_me_v1', ${JSON.stringify(ME)});` : undefined;
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700,
        access: c.me ? { mode: 'locked', member: true, signedIn: true, uid: 'u1' } : { mode: 'practice' }, init });
      const p0 = await pill(page);
      ok(p0 && p0.op < .1 && !p0.hit, c.n + ': the pill is there but unseen and untappable before the badge arrives', p0);
      await page.touchscreen.tap(195, 420);
      await page.waitForFunction(() => +getComputedStyle(document.querySelector('.op-acct')).opacity > .95, null, { timeout: 5000 }).catch(() => {});
      const p1 = await pill(page);
      ok(p1 && p1.op > .95 && p1.hit && p1.top > p1.badge + 20 && p1.bottom < p1.reader - 20, c.n + ': once the badge has arrived it shows, on top, clear of the badge and the reader', p1);
      if (c.me) await page.screenshot({ path: O + 'account-pill.png' });
      await page.touchscreen.tap(p1.x, p1.y);
      await page.waitForFunction(() => !document.querySelector('.op'), null, { timeout: 3000 }).catch(() => {});
      await wait(600);
      const r = await page.evaluate(() => ({ op: !!document.querySelector('.op'), sub: document.getElementById('moreSubOverlay').classList.contains('show') && document.getElementById('moreSubBody').dataset.kind,
        email: !!document.getElementById('acctEmail'), lock: !document.getElementById('accessLock').hidden, lockEmail: !!document.getElementById('acctLockEmail') }));
      ok(!r.op && (c.me ? r.sub === 'account' && r.email && !r.lock : r.lock && r.lockEmail),
        c.n + ': its tap closes the opening onto ' + (c.me ? 'More, Your account (email, then the code)' : 'the team-code screen\'s Sign in with email'), r);
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
    const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, access: { mode: 'locked', member: true, signedIn: true, uid: 'u1' },
      init: `localStorage.setItem('ih_access_me_v1', ${JSON.stringify(ME)}); localStorage.setItem('ih_account', JSON.stringify({ uid: 'u1', email: 'jose@example.com' }));` });
    ok(await page.evaluate(() => !!document.querySelector('.op') && !document.querySelector('.op-acct')), 'signed in to an account: no pill');
    await ctx.close();
  }

  console.log('== the tour: the 1-minute video from the logo (docs/features/hub-tour.md)');
  {
    // The video's stand-in: the opening's own loop (WebM, which this browser plays).
    const TOUR = "window.__DOWNLOADS = { 'tour/hub-tour.mp4': '/opening/pavilion-1.webm' };";
    const look = page => page.evaluate(() => {
      const q = s => document.querySelector(s), box = s => { const r = q(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom, w: r.width, h: r.height }; };
      const at = (x, y) => { const e = document.elementFromPoint(x, y); return e ? e.className + '' : ''; };
      const t = box('.op-tour'), l = box('.op-tourline'), c = box('.op-cta');
      return { gate: OP.gate, t, l, c, line: q('.op-tourline').textContent, lineOp: +getComputedStyle(q('.op-tourline')).opacity, logoOp: +getComputedStyle(q('.op-logo')).opacity,
        hitT: at(t.x, t.y), hitL: at(l.x, l.y), above: at(t.x, t.top - 6), asked: (window.__DOWNLOADS_ASKED || []).filter(x => x === 'tour/hub-tour.mp4').length };   // the opening's film only: Home asks for its Watch card's portrait and the tour's address as it paints
    });
    {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init: TOUR });
      await wait(2600);
      const g = await look(page);
      ok(g.gate && g.line === 'Tap the logo: what the Hub is about · 1 min' && g.lineOp > .95 && g.logoOp > .95, 'at Tap to enter: the logo and the line "Tap the logo: what the Hub is about · 1 min" show', g);
      ok(g.hitT === 'op-tour' && g.hitL === 'op-tourline' && !/op-tour/.test(g.above), 'the logo\'s centre and the line take their own taps; just above the logo\'s circle is the opening\'s', g);
      ok(g.t.w >= 44 && g.t.h >= 44 && g.t.top - g.c.bottom >= 20, 'the logo\'s tap circle is 44 px or more, and 20 px or more below Tap to enter', { w: g.t.w, gap: g.t.top - g.c.bottom });
      ok(g.asked === 0, 'nothing about the video is asked for before the tap');
      const lk = await page.evaluate(() => { const t = document.querySelector('.op-tour'), b = getComputedStyle(t, '::before'), a = getComputedStyle(t, '::after'), r = t.getBoundingClientRect(), x = r.left + r.width / 2;
        return { anim: b.animationName, dur: b.animationDuration, mask: b.webkitMaskImage || b.maskImage, ring: b.borderTopWidth, shadow: b.boxShadow, badge: a.content, bg: getComputedStyle(t).backgroundColor,
          w: b.width, h: b.height, logo: (({ width, height }) => [Math.round(width), Math.round(height)])(document.querySelector('.op-logo').getBoundingClientRect()), k: +getComputedStyle(document.querySelector('.op')).getPropertyValue('--op-k') }; });
      ok(lk.anim === 'opTourGlint' && lk.dur === '6s' && /hmh-mark\.png/.test(lk.mask), 'the logo: a light passes over it every 6 s, cut to the mark\'s own shape', lk);
      ok(lk.ring === '0px' && lk.shadow === 'none' && (lk.badge === 'none' || lk.badge === 'normal') && lk.bg === 'rgba(0, 0, 0, 0)', 'no circle around the logo and no play badge on it', lk);
      ok(lk.w === '44px' && lk.h === '37px', 'the light sits exactly on the mark (44 x 37, the logo\'s own size)', lk);
      await page.screenshot({ path: O + 'tour-line.png' });
      await page.touchscreen.tap(g.t.x, g.t.y); await wait(1500);
      const p = await page.evaluate(() => { const v = document.querySelector('.op-tv-v'); return { tv: !!document.querySelector('.op .op-tv'), up: !!document.querySelector('.op'), st: document.querySelector('.op-tv').dataset.st,
        src: v.getAttribute('src'), muted: v.muted, played: v.currentTime > 0, asked: window.__DOWNLOADS_ASKED.filter(x => x === 'tour/hub-tour.mp4'), bg: document.querySelector('.op-bg').paused, music: !!OP.mus }; });
      ok(p.tv && p.up && p.src === '/opening/pavilion-1.webm' && p.asked.join() === 'tour/hub-tour.mp4', 'tapping the logo opens the player over the opening (not Home), and only then asks for the video', p);
      ok(p.st === 'playing' && p.played && !p.muted, 'it plays, with sound (the tap allows it)', p);
      ok(p.bg && !p.music, 'the opening rests under it: its loop holds and its music is off', p);
      await page.screenshot({ path: O + 'tour-player.png' });
      await page.keyboard.press('Escape'); await wait(300);
      const e = await page.evaluate(() => ({ tv: !!document.querySelector('.op-tv'), up: !!document.querySelector('.op'), bg: document.querySelector('.op-bg').paused }));
      ok(!e.tv && e.up && !e.bg, 'Escape closes only the player: the opening is still up, its loop playing again', e);
      await page.touchscreen.tap(g.l.x, g.l.y); await wait(300);
      ok(await page.evaluate(() => !!document.querySelector('.op-tv')), 'the line opens it too');
      await page.click('.op-tv-x'); await wait(300);
      ok(await page.evaluate(() => !document.querySelector('.op-tv') && !!document.querySelector('.op')), 'the X brings back the opening');
      await page.evaluate(() => { window.__tourDone = 0; addEventListener('hub-opening-done', () => window.__tourDone++); });
      await page.touchscreen.tap(g.t.x, g.t.y); await wait(400);
      await page.click('.op-tv-go');
      await page.waitForFunction(() => !document.querySelector('.op'), null, { timeout: 3000 }).catch(() => {});
      await wait(400);
      ok(await page.evaluate(() => window.__tourDone === 1 && !document.querySelector('.op-tv')), 'Enter the Hub goes straight into Home (the opening ends once)');
      const h = await homeReached(page);
      ok(h.found && h.hit, 'nothing is left over Home', h);
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
    {
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init: "window.__DOWNLOADS = { 'tour/hub-tour.mp4': { fail: 'storage/unauthorized' } };" });
      await wait(2600);
      const g = await look(page);
      await page.touchscreen.tap(g.t.x, g.t.y); await wait(800);
      const m = await page.evaluate(() => { const d = document.querySelector('.op-tv'); return { st: d.dataset.st, msg: d.querySelector('.op-tv-msg p').textContent,
        shown: getComputedStyle(d.querySelector('.op-tv-msg')).display !== 'none', retry: getComputedStyle(d.querySelector('.op-tv-retry')).display }; });
      ok(m.st === 'error' && m.shown && m.msg === 'The tour plays once this phone has joined the team.' && m.retry === 'none', 'a phone the storage refuses: "The tour plays once this phone has joined the team."', m);
      await page.screenshot({ path: O + 'tour-team.png' });
      await page.click('.op-tv-x'); await wait(300);
      await page.evaluate(() => { if (OP.gate) openingTap(); }); await wait(2600);
      await page.evaluate(() => openingTap());
      const tapped = await page.evaluate(() => OP.tap !== null);
      await page.touchscreen.tap(g.t.x, g.t.y); await wait(300);
      ok(tapped && await page.evaluate(() => !document.querySelector('.op-tv')), 'once the badge is tapped, the logo no longer opens it');
      ok(await page.evaluate(() => document.querySelector('.op').classList.contains('is-tapped') && getComputedStyle(document.querySelector('.op-tour'), '::before').animationName === 'none'), '... and its light stops');
      await ctx.close();
    }
    {
      // A phone that holds the sound back until a tap of its own (as an iPhone may): the Play button, then one more tap plays it.
      // At the end: Watch again, from the top.
      const HOLD = "window.__DOWNLOADS = { 'tour/hub-tour.mp4': '/__tour.webm' }; window.__holdTour = 1; const _play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function(){ if (this.classList.contains('op-tv-v') && this.getAttribute('src') && window.__holdTour > 0) { window.__holdTour--; return Promise.reject(new DOMException('held', 'NotAllowedError')); } return _play.call(this); };";
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init: HOLD });
      // Served in parts, as Firebase storage serves it, so the player can skip to the end.
      const clip = require('fs').readFileSync(L.ROOT + 'opening/pavilion-1.webm');
      await page.route('**/__tour.webm', r => { const m = /bytes=(\d+)-(\d*)/.exec(r.request().headers()['range'] || ''), H = { 'accept-ranges': 'bytes', 'content-type': 'video/webm' };
        if (!m) return r.fulfill({ status: 200, headers: H, body: clip });
        const a = +m[1], z = m[2] ? Math.min(+m[2], clip.length - 1) : clip.length - 1;
        return r.fulfill({ status: 206, headers: { ...H, 'content-range': `bytes ${a}-${z}/${clip.length}` }, body: clip.subarray(a, z + 1) }); });
      await wait(2600);
      const g = await look(page);
      await page.touchscreen.tap(g.t.x, g.t.y); await wait(900);
      const btn = () => page.evaluate(() => { const d = document.querySelector('.op-tv'), b = d.querySelector('.op-tv-play'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { st: d.dataset.st, label: b.textContent.trim(), op: +getComputedStyle(b).opacity, hit: !!e && b.contains(e), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      const h1 = await btn();
      ok(h1.st === 'held' && h1.label === 'Play' && h1.op > .95 && h1.hit, 'held back: a Play button on the title picture', h1);
      await page.touchscreen.tap(h1.x, h1.y); await wait(700);
      ok(await page.evaluate(() => document.querySelector('.op-tv').dataset.st === 'playing'), 'one more tap plays it');
      await page.evaluate(() => { const v = document.querySelector('.op-tv-v'); v.currentTime = Math.max(0, v.duration - .3); });
      await page.waitForFunction(() => document.querySelector('.op-tv').dataset.st === 'ended', null, { timeout: 4000 }).catch(() => {});
      await wait(350);   // its fade in (.2 s)
      const h2 = await btn();
      ok(h2.st === 'ended' && h2.label === 'Watch again' && h2.op > .95 && h2.hit, 'at the end: Watch again', h2);
      await page.touchscreen.tap(h2.x, h2.y); await wait(700);
      const h3 = await page.evaluate(() => ({ st: document.querySelector('.op-tv').dataset.st, t: document.querySelector('.op-tv-v').currentTime }));
      ok(h3.st === 'playing' && h3.t < 2, 'Watch again plays it from the top', h3);
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
    {
      // The opening off (the harness's default): More's card opens the same player over the app. Sound off: it starts muted.
      const { ctx, page } = await L.boot(b, { device: 'iphone', name: 'Jose Vazquez', settle: 700, init: TOUR + " localStorage.setItem('ih_openingSound', 'off');" });
      await page.evaluate(() => { openMoreSheet(); moreSubOpen('opening'); }); await wait(500);
      await page.click('text=Watch the 1-minute tour'); await wait(1200);
      const m = await page.evaluate(() => { const d = document.querySelector('.op-tv'), r = d && d.getBoundingClientRect(), v = d && d.querySelector('video');
        return { solo: !!d && d.classList.contains('is-solo') && d.parentElement === document.body, full: !!r && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight,
          go: !!document.querySelector('.op-tv-go'), st: d && d.dataset.st, muted: v && v.muted, snd: d && d.querySelector('.op-tv-snd').textContent }; });
      ok(m.solo && m.full && !m.go && m.st === 'playing', 'More\'s "Watch the 1-minute tour" opens the same player over the app, without Enter the Hub', m);
      ok(m.muted && m.snd === 'Sound off', 'with the opening\'s Sound off it starts muted, and says so', m);
      await page.screenshot({ path: O + 'tour-more.png' });
      await page.click('.op-tv-x'); await wait(300);
      ok(await page.evaluate(() => !document.querySelector('.op-tv') && document.getElementById('moreSubOverlay').classList.contains('show')), 'its X goes back to More');
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
    {
      // A link that fails (offline with the link kept from before, revoked, a file the phone can't play): the message stays.
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700, init: "window.__DOWNLOADS = { 'tour/hub-tour.mp4': '/__gone.mp4' };" });
      await page.route('**/__gone.mp4', r => r.fulfill({ status: 404, contentType: 'text/plain', body: 'gone' }));
      await wait(2600);
      const g = await look(page);
      await page.touchscreen.tap(g.t.x, g.t.y); await wait(1800);
      const m = await page.evaluate(() => { const d = document.querySelector('.op-tv'); return { st: d.dataset.st, msg: d.querySelector('.op-tv-msg p').textContent,
        retry: getComputedStyle(d.querySelector('.op-tv-retry')).display, play: +getComputedStyle(d.querySelector('.op-tv-play')).opacity }; });
      ok(m.st === 'error' && m.msg === 'The video didn\'t load. Try again.' && m.retry !== 'none' && m.play < .05, 'a link that fails: "The video didn\'t load. Try again." stays, with Try again (no Play button that does nothing)', m);
      await page.click('.op-tv-retry'); await wait(1500);
      const r = await page.evaluate(() => ({ st: document.querySelector('.op-tv').dataset.st, asked: window.__DOWNLOADS_ASKED.filter(x => x === 'tour/hub-tour.mp4').length }));
      ok(r.asked === 2 && r.st === 'error', 'Try again asks Firebase for a fresh link', r);
      ok(!page.__errors.length, 'no page errors', page.__errors);
      await ctx.close();
    }
    {
      // A phone with a home bar, as the installed app (393 x 852, the bar 34 px): the opening rises so the line clears the bar.
      // This browser has no home bar, so --op-sb (the bar, from env(safe-area-inset-bottom)) is set by hand.
      const { ctx, page } = await L.boot(b, { device: 'iphone', opening: true, name: 'Jose Vazquez', settle: 700 });
      await page.setViewportSize({ width: 393, height: 852 }); await wait(2600);
      const at = () => page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return { line: Math.round(r('.op-tourline').bottom), ttl: Math.round(r('.op-ttl').bottom), stage: Math.round(r('.op-stage').top), card: Math.round(r('.op-ttl').top - r('.op-cta').bottom) }; });
      const flat = await at();
      await page.evaluate(() => document.querySelector('.op').style.setProperty('--op-sb', '34px')); await wait(100);
      const up = await at();
      ok(flat.line > 852 - 34, 'with no home bar the opening is where it always was', flat);
      ok(up.line <= 852 - 34 && flat.stage - up.stage === 30 && up.card === flat.card, 'with a 34 px home bar the whole opening rises 30 px: the line ends above the bar, nothing moves apart', { flat, up });
      await ctx.close();
    }
  }
  await b.close();
})();
