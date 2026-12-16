/* Films the app's own My Day for the video "My Day, explained" (promo/my-day/SCRIPT.md).
   It boots the Hub the way the checks do (tests/support/harness.cjs), draws a made-up
   assignment email, lets the phone read it for real, saves the cases, and photographs each
   screen the video shows into promo/public/myday/. The words on the drawn Lock Screen and
   Calendar come from the app's own functions (data.json), so the video can't drift from it.
   Every name in the email is invented. Needs the checks' packages: cd tests && npm install.

     node my-day/film.cjs
*/
process.env.TZ = 'America/New_York';
const path = require('path'), fs = require('fs');
const L = require('../../tests/support/harness.cjs');
const OUT = path.join(__dirname, '..', 'public', 'myday') + '/';
const wait = ms => new Promise(r => setTimeout(r, ms));
const NOW = '2026-12-16T08:32:12-05:00';

// The email: the agency's assignment email as a phone screenshot shows it, the layout tests/suites/my-day.cjs proves.
const ROWS = [['09:00', 'AM', '60', 'DELGADO MARIA', 'AUDIOLOGY - DON IMUS BUILDING, 1ST FL', '', '30481726', '03/14/1987', 'PAULA'],
  ['10:00', 'AM', '60', 'ORTEGA KEVIN', 'PEDIATRIC SURGERY - OUTPATIENT, DON IMUS 3RD FL', '', '8827341', '01/02/2019', 'RIVERS'],
  ['01:00', 'PM', '60', 'FERRER LUCIA', 'PHYSICAL MEDICINE &amp; REHABILITATION - SANZARI BLDG', 'Suite 202', '55120934', '07/06/1950', 'TOMAS ALBA'],
  ['02:00', 'PM', '45', 'WEST APRIL', 'ONCOLOGY - JOHN THEURER CANCER CENTER', '', '66120933', '11/11/2021', 'NORA LUNDY']];
const td = 'style="padding:9px 6px"';
const mailHtml = () => `<body style="margin:0;background:#fff;font-family:Arial,sans-serif"><div style="height:150px;display:flex;align-items:center;justify-content:space-between;padding:0 135px;font:600 52px Arial"><span>8:31</span><span style="font-size:40px">▂▄▆█ ◠ ▭</span></div>
  <div style="padding:40px 64px;color:#444"><p style="font-size:38px;font-style:italic">Dear Interpreter <b>Pat Example</b>,<br>These are your assigned appointments:</p>
  <table style="border-collapse:collapse;font-size:13px;color:#555;width:100%"><tr style="background:#555;color:#fff">${['File #', 'Date', 'Time', 'Language', 'Duration', 'Patient Name', 'LS Location', 'Provider or APN Name', 'Location / Room # Details', 'Medical Record #', 'Date of Birth'].map(h => `<th ${td} align=left>${h}</th>`).join('')}</tr>
  ${ROWS.map((r, i) => `<tr style="background:${i % 2 ? '#fff' : '#f6f6f6'}"><td ${td}>170000${i}</td><td ${td}>December<br>16, 2026</td><td ${td}>${r[0]}<br>${r[1]}</td><td ${td}>Spanish</td><td ${td}>${r[2]}</td><td ${td}>${r[3]}</td><td ${td}><div style="width:110px">${r[4]}</div></td><td ${td}>${r[8]}</td><td ${td}>${r[5]}</td><td ${td}>${r[6]}</td><td ${td}>${r[7]}</td></tr>`).join('')}</table></div>`;

async function fakeServer(page) {   // the Hub's server for My Day, kept in memory (as tests/suites/my-day.cjs does)
  await page.route('**/api/my-day', async r => {
    if (r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ready":true}' });
    const b = JSON.parse(r.request().postData());
    const out = b.kind === 'feed' ? { kept: b.cases.length } : b.kind === 'feed-stop' ? { stopped: true } : b.kind === 'set' ? { set: b.items.map(x => x.label), failed: [] } : { done: b.labels };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) });
  });
  await page.evaluate(async () => {
    const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const sub = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), auth: b64(crypto.getRandomValues(new Uint8Array(16))) } };
    Object.defineProperty(Notification, 'permission', { get: () => 'granted', configurable: true });
    window.pushSync = async () => {}; window.pushState = () => 'on'; window.pushIsIos = () => true; window.mydGo = () => {};
    PUSH.sub = sub; PUSH.ready = true; MYD.synced = true; MYD.server = undefined;
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['hmh-mark.png', 'icon-512.png']) fs.copyFileSync(path.join(L.ROOT, f), OUT + f);   // the app's own marks
  const b = await L.chromium.launch();
  const { ctx, page } = await L.boot(b, { device: 'iphone', clock: NOW });
  const shot = (name, opts = {}) => page.screenshot({ path: OUT + name + '.png', ...opts });
  const idle = () => page.waitForFunction(() => !MYD.busy, null, { timeout: 8000 });
  const at = async iso => { await page.clock.setFixedTime(new Date(iso)); await page.evaluate(() => mydRefresh()); await wait(250); };
  page.on('dialog', d => d.accept());

  const p2 = await ctx.newPage(); await p2.setViewportSize({ width: 1179, height: 1954 });
  await p2.setContent(mailHtml()); const mail = OUT + 'mail-read.png'; await p2.screenshot({ path: mail }); await p2.close();

  await page.evaluate(() => { setCategory('myday'); }); await wait(900);
  await fakeServer(page);
  await shot('empty');
  await page.evaluate(() => mydOpenShot()); await wait(400); await shot('setup');
  await page.setInputFiles('#fMydShot', mail);
  await page.waitForSelector('#mydSaveShot', { timeout: 90000 }); await wait(500);
  const read = await page.evaluate(() => ({ title: document.getElementById('mydSheetTitle').textContent, note: document.querySelector('#mydSheetBody .myd-taken, #mydSheetBody [class*=note]')?.textContent || '',
    all: document.getElementById('mydOverlay').textContent,
    rows: [...document.querySelectorAll('.myd-hit')].map(h => ({ time: h.querySelector('[type=time]').value, mins: +h.querySelector('select').value, unit: h.querySelector('[name=unit]').value, place: h.querySelector('[name=place]').value, provider: h.querySelector('[name=provider]')?.value })) }));
  console.log(JSON.stringify(read.rows, null, 1), read.title);
  // The promise the video makes, checked here: nothing from the Patient, Record # or Birth columns is on the sheet.
  const leak = ROWS.flatMap(r => [...r[3].split(' '), r[6], r[7]]).filter(w => new RegExp(w.replace(/\//g, '\\/'), 'i').test(read.all.replace(/West /g, '')));
  if (leak.length) throw new Error('a patient detail is on the sheet: ' + leak.join());
  await shot('found');
  await page.evaluate(() => { const m = document.querySelector('#mydOverlay .modal-body, #mydSheetBody'); m.scrollTop = 330; }); await wait(250); await shot('found2');
  await page.evaluate(() => document.getElementById('mydSaveShot').click()); await wait(900);
  // "Is this a patient's name?" may be asked about a word the phone doesn't know yet: answer as the person would.
  for (let i = 0; i < 8; i++) { const ask = await page.evaluate(() => document.getElementById('mydAskOverlay').classList.contains('show') && document.getElementById('mydAskTitle').textContent); if (!ask) break; console.log('asked:', ask); if (i === 0) await shot('ask'); await page.evaluate(() => MYD.answer('place')); await wait(500); }
  await idle(); await wait(500);
  const cases = await page.evaluate(() => mydState().cases.map(c => ({ ...c })));
  console.log(cases.length, 'cases saved');
  if (cases.length !== 4) throw new Error('expected 4 cases');

  await page.evaluate(() => scrollTo(0, 0)); await wait(300); await shot('day');
  const sign = await page.evaluate(() => { const r = document.querySelector('.myd-sign').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
  for (let i = 0; i < 8; i++) { await at(new Date(Date.parse(NOW) + i * 1000).toISOString()); await shot('tick' + i, { clip: sign }); }
  await at('2026-12-16T09:24:00-05:00'); await shot('insession');
  await at('2026-12-16T13:10:00-05:00'); await shot('afternoon');
  await at(NOW);

  // Alerts: the Hub's own on, 10 minutes, and the Lock Screen list.
  await page.evaluate(() => { mydState().alerts = true; mydState().lead = 10; mydSave(); }); await idle();
  await shot('day-on');
  await page.evaluate(() => mydOpenAlerts()); await wait(400); await shot('alerts');
  await page.evaluate(() => mydSetMorning(true)); await idle(); await wait(300);
  await page.evaluate(() => { const m = document.getElementById('mydSheetBody'); (m.closest('.modal') || m).querySelectorAll('*').forEach(e => { if (e.scrollHeight > e.clientHeight + 40) e.scrollTop = e.scrollHeight; }); m.scrollTop = m.scrollHeight; }); await wait(300); await shot('alerts-lock');
  await page.evaluate(() => mydClose()); await wait(300);

  // Calendar: before and after Subscribe.
  await page.evaluate(() => mydOpenCalendar()); await wait(400); await shot('cal');
  await page.evaluate(() => [...document.querySelectorAll('#mydSheetBody button')].find(x => x.textContent === 'Subscribe').click()); await wait(800); await shot('cal-on');
  await page.evaluate(() => mydClose()); await wait(300);

  // Home's card.
  await page.evaluate(() => goHome ? goHome() : setCategory('home')).catch(() => {}); await wait(900);
  await page.evaluate(() => document.querySelector('#mydHome').scrollIntoView({ block: 'center' })); await wait(400); await shot('home');
  const card = await page.evaluate(() => { const r = document.querySelector('#mydHome').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
  await shot('home-card', { clip: card });

  // The words the phone itself would put on the Lock Screen and in Calendar.
  const words = await page.evaluate(() => { const s = mydState(), day = mydDayOf(Date.now()), list = s.cases.slice().sort((a, b) => a.at - b.at);
    return { alerts: list.map(c => mydMessage(c, 10)), morning: mydLockMessage(list, day, mydMorningAt(day, s), 'day', false), next: mydLockMessage(list, day, list[1].at + 1, 'next', true),
      events: list.map(c => ({ title: (c.unit || 'Case') + (c.provider ? ' · ' + c.provider : ''), at: c.at, mins: c.mins, place: c.place, clock: mydClock(c.at) })) }; });
  fs.writeFileSync(OUT + 'data.json', JSON.stringify({ read, cases, words, sign }, null, 1));
  console.log(JSON.stringify(words, null, 1));
  if (page.__errors.length) console.log('page errors:', page.__errors);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
