/* Documents (docs/features/documents.md): More's Reference group opens the
   screen; each form is a card (page 1 thumbnail, title, language, page
   count) that takes its own tap and opens its pages in the photo viewer,
   "Page 1 of N"; search finds a form by title; only the owner sees
   + Add document and Remove; the add sheet refuses a form not ticked as
   blank, then turns a real 2-page PDF into 2 JPEG pages, uploads them under
   attachments/documents/<id>/ and saves the record; Remove deletes the
   record and its pages; inputs at 16px or more. */
const L = require('../support/harness.cjs');
const fs = require('fs');
const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 600))); if (!c) process.exitCode = 1; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const O = L.SHOTS + 'documents-';
const PDF = L.OUT + 'documents-test.pdf';

const seed = () => {
  window.__DB['hub-documents'] = {
    ad: { title: 'Advance directive (Spanish)', lang: 'es', addedAt: 1, uid: 'owner-uid', pages: [
      { url: 'https://interp.test/hero.jpg', path: 'attachments/documents/ad/p01.jpg', w: 1600, h: 2070 },
      { url: 'https://interp.test/og-image.jpg', path: 'attachments/documents/ad/p02.jpg', w: 1600, h: 2070 } ] },
    consent: { title: 'Consent for surgery', lang: 'both', addedAt: 2, uid: 'owner-uid', pages: [
      { url: 'https://interp.test/hero.jpg', path: 'attachments/documents/consent/p01.jpg', w: 1600, h: 2070 } ] },
  };
};
const cards = page => page.evaluate(() => [...document.querySelectorAll('.dcm-card')].map(c => {
  const b = c.querySelector('.dcm-open'); b.scrollIntoView({ block: 'center' });
  const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { title: c.querySelector('.dcm-text b').textContent, meta: c.querySelector('.dcm-text small').textContent,
    h: Math.round(r.height), mine: !!e && b.contains(e), remove: !!c.querySelector('.dcm-remove') };
}));

(async () => {
  const b = await L.chromium.launch();

  // A real 2-page PDF, printed by the browser itself.
  { const ctx = await b.newContext(); const p = await ctx.newPage();
    await p.setContent('<h1 style="font:40px sans-serif">Declaración de voluntad anticipada</h1><p>Página 1</p><div style="page-break-before:always"></div><h1>Poder</h1><p>Página 2</p>');
    fs.mkdirSync(L.OUT, { recursive: true }); await p.pdf({ path: PDF, format: 'Letter' }); await ctx.close(); }

  console.log('== a teammate, iPhone');
  { const { ctx, page } = await L.boot(b, { device: 'iphone' });
    await page.evaluate(seed);
    await page.evaluate(() => { window.isHubOwner = () => false; openMoreSheet(); });
    await wait(500);
    const inRef = await page.evaluate(() => [...document.querySelectorAll('#moreSheetOverlay .more-group[data-group="reference"] .more-row')].map(r => r.textContent.trim()));
    ok(inRef.some(t => /^Documents/.test(t)), 'More, Reference lists Documents', inRef);
    await page.evaluate(() => { closeMoreSheet(); setCategory('documents'); });
    await wait(900);
    const c = await cards(page);
    ok(c.length === 2 && c[0].title === 'Advance directive (Spanish)' && c[1].title === 'Consent for surgery', 'two forms, A to Z by title', c.map(x => x.title));
    ok(c[0].meta === 'Spanish · 2 pages' && c[1].meta === 'Spanish and English · 1 page', 'each card says its language and page count', c.map(x => x.meta));
    ok(c.every(x => x.h >= 44 && x.mine), 'each card 44px or more and takes its own tap', c);
    await page.waitForFunction(() => [...document.querySelectorAll('.dcm-thumb img')].every(i => i.complete), null, { timeout: 5000 }).catch(() => {});
    const v = await page.evaluate(() => ({ h1: (document.querySelector('#content h1') || {}).textContent, add: !!document.querySelector('[onclick="openAddDocument()"]'),
      title: document.title, thumbs: [...document.querySelectorAll('.dcm-thumb img')].every(i => i.complete && i.naturalWidth > 0) }));
    ok(v.h1 === 'Documents' && v.title.startsWith('Documents'), 'one h1, "Documents", and the tab title', v);
    ok(!v.add && c.every(x => !x.remove), 'a teammate sees no + Add document and no Remove', { add: v.add, remove: c.map(x => x.remove) });
    ok(v.thumbs, 'page 1 thumbnails load', v.thumbs);
    await page.screenshot({ path: O + 'list-iphone.png' });

    // Opening a form: its pages in the photo viewer.
    await page.tap('.dcm-card .dcm-open');
    await wait(700);
    const pv = await page.evaluate(() => ({ open: PV.open, n: PV.items.length, sub: PV.items[0].sub, title: PV.items[0].title }));
    ok(pv.open && pv.n === 2 && pv.sub === 'Page 1 of 2' && pv.title === 'Advance directive (Spanish)', 'a tap opens its 2 pages in the photo viewer, "Page 1 of 2"', pv);
    await page.screenshot({ path: O + 'viewer-iphone.png' });
    await page.evaluate(() => closePhotoViewer({ instant: true }));

    // Search by title.
    await page.evaluate(() => { searchQuery = 'consent'; renderContent(); });
    const s = await page.evaluate(() => [...document.querySelectorAll('.dcm-card .dcm-text b')].map(x => x.textContent));
    ok(s.length === 1 && s[0] === 'Consent for surgery', 'search finds a form by its title', s);
    await page.evaluate(() => { searchQuery = 'zzz'; renderContent(); });
    ok(await page.evaluate(() => /No documents match/.test(document.getElementById('content').textContent)), 'no match says so');
    ok(page.__errors.length === 0, 'no page errors', page.__errors);
    await ctx.close(); }

  console.log('== the owner, iPhone: add and remove');
  { const { ctx, page } = await L.boot(b, { device: 'iphone' });
    await page.evaluate(seed);
    await page.evaluate(() => { window.isHubOwner = () => true; setCategory('documents'); });
    await wait(900);
    const c = await cards(page);
    ok(c.length === 2 && c.every(x => x.remove), 'the owner sees Remove on each card', c.map(x => x.remove));
    ok(await page.evaluate(() => !!document.querySelector('[onclick="openAddDocument()"]')), 'the owner sees + Add document');
    await page.evaluate(() => openAddDocument());
    await wait(400);
    const fonts = await page.evaluate(() => ['fDocTitle', 'fDocLang'].map(id => parseFloat(getComputedStyle(document.getElementById(id)).fontSize)));
    ok(fonts.every(f => f >= 16), 'the title and language fields are 16px or more (no iPhone zoom)', fonts);
    await page.setInputFiles('#fDocFile', PDF);
    await wait(200);
    const t = await page.evaluate(() => ({ title: document.getElementById('fDocTitle').value, file: document.getElementById('dcmFileName').textContent }));
    ok(t.title === 'documents test' && t.file === 'documents-test.pdf', 'picking the PDF names it and fills the title from its file name', t);
    await page.screenshot({ path: O + 'add-iphone.png' });

    await page.evaluate(() => saveDocument());
    await wait(300);
    const refused = await page.evaluate(() => ({ msg: document.getElementById('dcmProgress').textContent, puts: (window.__UPLOADS || { puts: [] }).puts.length }));
    ok(/blank form/.test(refused.msg) && refused.puts === 0, 'not ticked as blank: refused, nothing uploaded', refused);

    await page.evaluate(() => { document.getElementById('fDocTitle').value = 'Poder (test)'; document.getElementById('fDocBlank').checked = true; if (window.__UPLOADS) { __UPLOADS.ms = 50; __UPLOADS.puts.length = 0; } });
    await page.evaluate(() => saveDocument());
    await page.waitForFunction(() => !DOCS.adding && !document.getElementById('docAddOverlay').classList.contains('show'), null, { timeout: 30000 }).catch(() => {});
    const added = await page.evaluate(() => {
      const recs = Object.entries(__DB['hub-documents']).filter(([, d]) => d.title === 'Poder (test)');
      const d = recs[0] && recs[0][1];
      return { puts: __UPLOADS.puts.map(p => [p.path, p.type]), n: recs.length, pages: d && d.pages.map(p => ({ path: p.path, w: p.w, h: p.h, url: p.url.slice(0, 15) })),
        lang: d && d.lang, uid: d && d.uid, keys: d && Object.keys(d).sort().join(), err: document.getElementById('dcmProgress').textContent,
        listed: DOCS.list.some(x => x.title === 'Poder (test)') };
    });
    ok(added.n === 1 && added.pages.length === 2 && added.puts.length === 2 && added.puts.every(([p, ty]) => /^attachments\/documents\/[\w]+\/p0[12]\.jpg$/.test(p) && ty === 'image/jpeg'),
      'a 2-page PDF becomes 2 JPEG pages under attachments/documents/<id>/', added);
    ok(added.pages && added.pages.every(p => p.w === 1600 && p.h > 2000 && p.url.startsWith('data:image/jpeg')), 'each page about 1600px wide, Letter-shaped', added.pages);
    ok(added.keys === 'addedAt,lang,pages,title,uid' && added.lang === 'es', 'the record holds only title, lang, pages, addedAt and uid', added.keys);
    ok(added.listed, 'the new form is on the screen at once', added.listed);

    // Remove: the record goes, its pages after it.
    await page.evaluate(() => { window.confirm = () => true; return removeDocument('ad'); });
    await wait(400);
    const gone = await page.evaluate(() => ({ db: !!__DB['hub-documents'].ad, listed: DOCS.list.some(x => x.id === 'ad'), deletes: (__UPLOADS.deletes || []).slice() }));
    ok(!gone.db && !gone.listed, 'Remove deletes the record and takes it off the screen', gone);
    ok(gone.deletes.includes('attachments/documents/ad/p01.jpg') && gone.deletes.includes('attachments/documents/ad/p02.jpg'), 'and its two page files after it', gone.deletes);

    // Photos, one per page; and a failed upload takes its pages back down.
    const jpg = fs.readFileSync(require('path').resolve(__dirname, '../../hero.jpg'));
    await page.evaluate(() => openAddDocument());
    await page.setInputFiles('#fDocFile', [{ name: 'p1.jpg', mimeType: 'image/jpeg', buffer: jpg }, { name: 'p2.jpg', mimeType: 'image/jpeg', buffer: jpg }]);
    await page.evaluate(() => { document.getElementById('fDocBlank').checked = true; __UPLOADS.puts.length = 0; __UPLOADS.deletes.length = 0; });
    const fileLine = await page.evaluate(() => document.getElementById('dcmFileName').textContent);
    ok(fileLine === '2 photos, one page each', 'two photos read as two pages', fileLine);
    await page.evaluate(() => saveDocument());
    await page.waitForFunction(() => !DOCS.adding, null, { timeout: 30000 }).catch(() => {});
    const ph = await page.evaluate(() => { const d = DOCS.list.find(x => x.title === 'p1'); return { n: d && d.pages.length, w: d && d.pages[0].w, puts: __UPLOADS.puts.length }; });
    ok(ph.n === 2 && ph.puts === 2 && ph.w <= 1600, 'photos become a 2-page document, never wider than 1600px', ph);
    await page.evaluate(() => openAddDocument());
    await page.setInputFiles('#fDocFile', PDF);
    await page.evaluate(() => { document.getElementById('fDocBlank').checked = true; __UPLOADS.puts.length = 0; __UPLOADS.deletes.length = 0; });
    // The second page's upload fails: the first comes back down, nothing is saved, the sheet says why.
    await page.evaluate(() => { const st = storage; const realRef = st.ref.bind(st); let n = 0;
      st.ref = () => { const r = realRef(); const realChild = r.child.bind(r);
        r.child = p => { const c = realChild(p); const realPutFn = c.put.bind(c);
          c.put = (b, m) => { n++; if (n === 2) { const e = new Error('x'); e.code = 'storage/unknown'; const pr = Promise.reject(e); pr.cancel = () => {}; return pr; } return realPutFn(b, m); }; return c; };
        return r; };
      window.__restoreStorage = () => { st.ref = realRef; }; });
    const before = await page.evaluate(() => DOCS.list.length);
    await page.evaluate(() => saveDocument());
    await page.waitForFunction(() => !DOCS.adding, null, { timeout: 30000 }).catch(() => {});
    const failed = await page.evaluate(() => ({ msg: document.getElementById('dcmProgress').textContent, open: document.getElementById('docAddOverlay').classList.contains('show'),
      n: DOCS.list.length, deletes: __UPLOADS.deletes.slice(), save: document.getElementById('dcmSave').disabled }));
    await page.evaluate(() => { __restoreStorage(); closeAddDocument(); });
    ok(failed.open && /didn.t upload/.test(failed.msg) && failed.n === before && !failed.save, 'a failed page upload: nothing added, the sheet stays open and says why', failed);
    ok(failed.deletes.some(p => /p01\.jpg$/.test(p)), 'the page already uploaded is deleted again', failed.deletes);
    ok(page.__errors.length === 0, 'no page errors', page.__errors);
    await ctx.close(); }

  console.log('== the list can\'t be read');
  { const { ctx, page } = await L.boot(b, { device: 'iphone' });
    await page.evaluate(() => {
      const realColl = db.collection.bind(db); window.__docReads = 0;
      db.collection = name => { const c = realColl(name); if (name === 'hub-documents') c.get = () => { __docReads++; const e = new Error('Missing or insufficient permissions.'); e.code = 'permission-denied'; return Promise.reject(e); }; return c; };
      setCategory('documents');
    });
    await wait(1500);
    const r = await page.evaluate(() => ({ reads: __docReads, text: document.getElementById('content').textContent, retry: !!document.querySelector('.dcm-retry') }));
    ok(r.reads === 1 && r.retry && /switched on/.test(r.text), 'a refused read is tried once, says so and offers Try again (no loop)', r);
    await page.evaluate(() => document.querySelector('.dcm-retry').click());
    await wait(600);
    ok(await page.evaluate(() => __docReads) === 2, 'Try again reads once more', await page.evaluate(() => __docReads));
    ok(page.__errors.length === 0, 'no page errors', page.__errors);
    await ctx.close(); }

  console.log('== desktop');
  { const { ctx, page } = await L.boot(b, { device: 'desktop' });
    await page.evaluate(seed);
    // On Home: focused tool screens hide the sidebar.
    const side = await page.evaluate(() => [...document.querySelectorAll('.side-row-name')].some(e => e.textContent.trim() === 'Documents'));
    ok(side, 'the desktop sidebar (on Home) has a Documents row', side);
    await page.evaluate(() => setCategory('documents'));
    await wait(900);
    const c = await cards(page);
    ok(c.length === 2 && c.every(x => x.mine), 'cards take their own clicks on desktop', c);
    await page.screenshot({ path: O + 'list-desktop.png' });
    await ctx.close(); }

  await b.close();
})();
