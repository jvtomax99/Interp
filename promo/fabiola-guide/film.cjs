/* Films the app's own screens for the Hub's tour, guided by Valentina (promo/fabiola-guide/SCRIPT.md).
   It boots the Hub the way the checks do (tests/support/harness.cjs, with the checks' sample
   glossary and their stand-in server answers) and photographs each screen the video shows into
   promo/public/fabiola/ (made, not kept: .gitignore). Nothing here is a real doctor or a real
   patient: the doctor is invented, and the document is a drawn blank form.
   Needs the checks' packages: cd tests && npm install.

     node fabiola-guide/film.cjs            every screen
     node fabiola-guide/film.cjs ask chat   only those
*/
process.env.TZ = 'America/New_York';
const path = require('path'), fs = require('fs');
const L = require('../../tests/support/harness.cjs');
const OUT = path.join(__dirname, '..', 'public', 'fabiola') + '/';
const wait = ms => new Promise(r => setTimeout(r, ms));
const only = process.argv.slice(2);
const exe = fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;   // a cloud session's own browser
const T = (en, es, def) => ({ en, es, def });
const DOCTOR = { id: 'fab-doc', name: 'Dr. Elena Marín', specialty: 'Cardiology', hospitalLocation: 'Heart and Vascular Hospital', locationDetails: '2nd fl',
  notes: 'Speaks fast. Draws the heart to explain the valves.', updatedBy: 'Maria', source: 'research',
  customTerms: [{ id: 'c1', en: 'water pill', es: 'diurético', def: 'What she calls a diuretic with patients.', addedBy: 'Luis' }],
  researchResult: { found: true, specialty: 'Cardiology', note: '', tiers: [
    { key: 'core', terms: [T('ejection fraction', 'fracción de eyección', 'Share of blood pumped out with each beat.'), T('atrial fibrillation', 'fibrilación auricular', 'Irregular, often rapid heart rhythm.'), T('heart failure', 'insuficiencia cardíaca', 'The heart does not pump enough blood.')] },
    { key: 'procedures', terms: [T('echocardiogram', 'ecocardiograma', 'Ultrasound of the heart.'), T('cardiac catheterization', 'cateterismo cardíaco', 'A thin tube guided to the heart.')] }] } };
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', glb: 'model/gltf-binary', bin: 'application/octet-stream', wasm: 'application/wasm', svg: 'image/svg+xml' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await L.chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const { ctx, page } = await L.boot(b, { device: 'iphone', name: 'Valentina', clock: '2026-12-16T09:41:00-05:00' });
  page.on('dialog', d => d.accept());
  // The 3D Body, the 3D campus and the brain are pages of their own: served from the checkout, like the rest.
  await ctx.route(/^https:\/\/interp\.test\/(atlas|campus3d|brain)\//, r => { const f = L.ROOT + decodeURIComponent(new URL(r.request().url()).pathname.slice(1));
    return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ status: 200, contentType: TYPES[f.split('.').pop().toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  const shot = name => page.screenshot({ path: OUT + name + '.png' });
  const go = async (k, ms = 1300) => { await page.evaluate(c => { document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show')); window.scrollTo(0, 0); setCategory(c); }, k); await wait(ms); };
  const scroll = async y => { await page.evaluate(v => window.scrollTo(0, v), y); await wait(450); };
  const scenes = {
    async home() { await go('home', 2500); await shot('home'); await scroll(520); await shot('home2'); },
    async glossary() { await go('all'); await shot('domains'); await scroll(420); await shot('domains2');
      await go('gi'); await shot('terms'); await scroll(380); await shot('terms2');
      await go('all'); await page.fill('#searchInput', 'heart'); await page.dispatchEvent('#searchInput', 'input'); await wait(1200); await shot('search'); await page.fill('#searchInput', ''); await page.dispatchEvent('#searchInput', 'input'); },
    async translate() { await go('translate'); await shot('translate');
      const box = page.locator('#content textarea, #content input[type=text]').first(); await box.fill('heart failure'); await wait(300);
      await page.evaluate(() => [...document.querySelectorAll('#content button')].find(x => x.textContent.trim() === 'Translate').click()); await wait(2500); await shot('translate2'); },
    async lookup() { await go('cardiac'); 
      const id = await page.evaluate(() => { const c = document.querySelector('#content .card[data-id], #content [data-term-id]'); return c && (c.dataset.id || c.dataset.termId); });
      if (id) { await page.evaluate(i => openTermLookup('cardiac', i), id); await wait(2500); await shot('lookup'); await page.evaluate(() => closeTermLookup()); } else console.log('  lookup: no card id found'); },
    async ask() { await go('ask', 1800); await shot('ask'); },
    async doctors() { await page.evaluate(d => { const { id, ...rest } = d; if (window.__DB) window.__DB['doctor-directory'][id] = JSON.parse(JSON.stringify(rest)); if (!DOCTOR_DIRECTORY.some(x => x.id === id)) DOCTOR_DIRECTORY.unshift(JSON.parse(JSON.stringify(d))); }, DOCTOR);
      await go('doctor-directory'); await shot('directory'); await scroll(300); await shot('directory2');
      await page.evaluate(i => openDoctorDirDetail(i), DOCTOR.id); await wait(1500); await shot('doctor');
      await page.evaluate(() => { const m = [...document.querySelectorAll('.overlay.show *')].find(e => e.scrollHeight > e.clientHeight + 80 && getComputedStyle(e).overflowY !== 'visible'); if (m) m.scrollTop = 420; }); await wait(500); await shot('doctor2');
      await page.evaluate(() => closeDoctorDirDetail()); await wait(400); },
    async body() { await go('anatomy', 9000); await shot('body');
      const fr = page.frames().find(f => /atlas\/index\.html/.test(f.url()));   // the viewer's own search, as a person would use it
      await fr.locator('button[aria-label="Search anatomy"], button:has-text("Search anatomy")').first().click(); await wait(900);
      const box = fr.locator('input:visible').first(); await box.fill('heart', { timeout: 4000 }); await wait(1500); await shot('body-search');
      await page.mouse.click(100, 245); await wait(3500); await shot('body2'); },
    async documents() { await page.evaluate(() => { const pg = (n) => ({ url: 'https://interp.test/__form.png', path: 'attachments/documents/x/p0' + n + '.jpg', w: 1600, h: 2070 });
        window.__DB['hub-documents'] = { ad: { title: 'Advance directive (Spanish)', lang: 'es', addedAt: 2, uid: 'owner-uid', pages: [pg(1), pg(2), pg(3)] }, consent: { title: 'Consent for surgery', lang: 'both', addedAt: 1, uid: 'owner-uid', pages: [pg(1), pg(2)] } };
        if (typeof loadDocuments === 'function') loadDocuments(true); });
      await go('documents', 1800); await shot('documents'); },
    async classes() { await go('classes', 1500); await shot('classes'); await page.evaluate(() => clsOpen('lvad')); await wait(2200); await shot('class'); await page.evaluate(() => clsGo(1)); await wait(900); await page.evaluate(() => clsGo(1)); await wait(1200); await shot('class2'); },
    async drill() { await go('home'); await page.evaluate(() => openWarmupSheet()); await wait(1200); await shot('drill'); await page.evaluate(() => document.getElementById('warmupSheet').classList.remove('show')); },
    async review() { await go('review', 1800); await shot('review'); },
    async brain() { const p = await ctx.newPage(); await p.goto('https://interp.test/brain/you.html', { waitUntil: 'domcontentloaded' }).catch(e => console.log('  brain:', e.message.slice(0, 80))); await wait(6000); await p.screenshot({ path: OUT + 'brain.png' }); await p.close(); },
    async study() { for (const k of ['falsefriends', 'soundalikes', 'dichos', 'memory']) { await go(k, 1500); await shot(k); } },
    async practice() { await page.evaluate(() => { window.domainMastery = () => { const out = {}; CCHI_DOMAINS.forEach((d, i) => out[d.id] = { known: [9, 7, 6, 8, 5, 7][i % 6], shaky: 1, unseen: 0, total: 10 }); return out; }; });
      await go('practice', 2000); await shot('practice'); await page.evaluate(() => document.querySelector('#content .cp-card').scrollIntoView({ block: 'start' })); await wait(900); await page.evaluate(() => scrollBy(0, -70)); await wait(500); await shot('campus');
      await page.evaluate(() => openCampus3d()); await wait(12000); await shot('campus3d'); await wait(3000); await shot('campus3d2');
      await page.evaluate(() => document.querySelectorAll('.overlay.c3d-ov').forEach(o => o.remove())); },
    async team() { await go('chat', 2200);
      await page.evaluate(() => { const e = [...document.querySelectorAll('#content *')].filter(x => /Photo didn.t load/.test(x.textContent) && x.children.length < 4).pop(); const row = e && (e.closest('.chat-msg, .msg, [class*=msg]') || e.parentElement); if (row) row.style.display = 'none'; });   // the sample photo is not in the checkout
      await wait(300); await shot('chat'); await go('events', 1500);
      await page.evaluate(() => { const names = ['Interpreting in oncology (webinar)', 'Ethics refresher: role boundaries', 'Mental health terminology', 'Sight translation workshop', 'Pediatric encounters', 'Remote interpreting skills'];   // the sample events are named "CE event 0"
        const w = document.createTreeWalker(document.getElementById('content'), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const m = /^\s*CE event (\d+)\s*$/.exec(n.nodeValue); if (m) n.nodeValue = names[m[1] % names.length]; } });
      await shot('events'); await go('updates', 1200); await shot('updates'); },
    async myday() { await page.evaluate(() => { const s = mydState(), d = new Date(); d.setSeconds(0, 0); const at = (h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
        s.cases = [[10, 15, 60, 'Audiology', 'Don Imus Building, 1st fl', 'Paula'], [11, 30, 45, 'Pediatric Surgery', 'Don Imus Building, 3rd fl', 'Rivers'], [13, 0, 60, 'Physical Medicine', 'Sanzari Building, Suite 202', 'Tomas Alba'], [14, 30, 45, 'Oncology', 'John Theurer Cancer Center', 'Nora Lundy']]
          .map((c, i) => ({ id: 'fab' + i, at: at(c[0], c[1]), mins: c[2], unit: c[3], place: c[4], provider: c[5] })); s.used = true; mydSave(); });
      await go('myday', 1500); await page.evaluate(() => typeof mydRefresh === 'function' && mydRefresh()); await wait(600); await shot('myday'); },
    // The 3D campus as film: finished, the afternoon running into night (public/fabiola/campus/NN.jpg).
    async campusfilm() { await page.evaluate(() => { window.domainMastery = () => { const out = {}; CCHI_DOMAINS.forEach((d, i) => out[d.id] = { known: [9, 7, 6, 8, 5, 7][i % 6], shaky: 1, unseen: 0, total: 10 }); return out; }; });
      await go('practice', 1500); await page.evaluate(() => openCampus3d()); await wait(12000);
      const fr = page.frames().find(f => /campus3d\/index\.html/.test(f.url())); fs.mkdirSync(OUT + 'campus', { recursive: true });
      await fr.evaluate(() => document.getElementById('finished').click()); await wait(2500);
      const N = 40;
      for (let i = 0; i < N; i++) { const h = 15.5 + 6 * (i / (N - 1));
        await fr.evaluate(v => { const e = document.getElementById('hour'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, h);
        await wait(350);
        await page.screenshot({ path: OUT + 'campus/' + String(i).padStart(2, '0') + '.jpg', type: 'jpeg', quality: 88, clip: { x: 0, y: 90, width: 393, height: 520 } }); }
      await page.evaluate(() => document.querySelectorAll('.overlay.c3d-ov').forEach(o => o.remove())); },
    async guide() { await go('userguide', 1500); await shot('guide'); },
  };
  // A drawn blank form for the Documents list (no real form is in the repo: the team's are in the Hub's storage).
  await page.route('**/__form.png', async r => { const p = await ctx.newPage(); await p.setViewportSize({ width: 800, height: 1035 });
    await p.setContent('<body style="margin:0;background:#fff;font-family:Arial"><div style="padding:60px"><div style="height:26px;width:60%;background:#223;margin-bottom:40px"></div>' + Array.from({ length: 16 }, (_, i) => `<div style="height:10px;width:${60 + (i * 37) % 38}%;background:#c9ced6;margin:22px 0"></div>`).join('') + '<div style="margin-top:60px;border-top:2px solid #223;width:45%"></div></div>');
    const body = await p.screenshot(); await p.close(); r.fulfill({ status: 200, contentType: 'image/png', body }); });
  // The promo's own film of the app (hub-blend/tools/capture-explode.cjs, capture-kbrain.cjs), its Dr. Smiley, music and effects.
  const HB = path.join(__dirname, '..', 'hub-blend', 'assets') + '/';
  for (const [from, to] of [['layers/explode', 'explode'], ['brain', 'kbrain'], ['sfx', 'sfx']]) fs.cpSync(HB + from, OUT + to, { recursive: true });
  fs.copyFileSync(HB + 'drsmiley.png', OUT + 'drsmiley.png');
  // The promo's music file is quiet (it was mixed up at render): brought to a normal level here, the video sets it under her.
  require('child_process').execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', '2', '-i', HB + 'music-60s.m4a', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', OUT + 'music.m4a']);
  for (const [name, fn] of Object.entries(scenes)) {
    if (only.length && !only.includes(name)) continue;
    const t = Date.now();
    try { await fn(); console.log('ok   ' + name + ' ' + (Date.now() - t) + ' ms'); } catch (e) { console.log('FAIL ' + name + ': ' + e.message.split('\n')[0].slice(0, 200)); }
  }
  if (page.__errors.length) console.log('page errors:', [...new Set(page.__errors)].slice(0, 8));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
