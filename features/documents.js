/* Documents (2026-12-10, docs/features/documents.md): a reference library
   of blank hospital forms, read page by page inside the app. The owner adds
   one from a PDF or from photos (one per page); every page is turned into a
   JPEG on the owner's phone and uploaded, because iPhone Safari shows only
   the first page of a PDF placed in a page, and opening the PDF itself
   leaves the installed app. Teammates only ever load pictures, in the
   photo viewer (openPhotoViewer: pinch, double-tap, swipe to the next page).

   Records live in hub-documents/{id} (owner writes, team reads;
   firestore.rules), page files under attachments/documents/<id>/. The
   PDF reader (vendor/pdfjs, pdf.js) loads only when the owner adds a PDF.

   Loaded by a plain <script src> before index.html's own script: only
   declarations here. Names from index.html (db, storage, hubAuthReady,
   queuedWrite, openPhotoViewer, isHubOwner, myUid, renderContent...) are
   read when a function runs. */

/* ---------- Documents ---------- */
const DOCS = { list: [], loaded: false, loading: null, error: '', fetchedAt: 0, adding: false, files: [] };
const DOCS_COLL = 'hub-documents';
const DOCS_MAX_PAGES = 60;
const DOCS_PAGE_W = 1600;          // page pictures are about this wide
const DOCS_PAGE_MAX_H = 4096;      // and never taller (phone canvas limits)
const DOCS_UPLOAD_MS = 90000;      // one page that hasn't uploaded by then has stalled
const DOC_LANGS = { es: 'Spanish', en: 'English', both: 'Spanish and English' };

function docValid(d){
  return d && typeof d.title === 'string' && d.title && Array.isArray(d.pages) && d.pages.length
    && d.pages.every(p => p && typeof p.url === 'string' && p.url);
}

// One read per visit (at most once a minute), not a listener at startup:
// the list changes a few times a year and 40 phones needn't hold it open.
function loadDocuments(force){
  if(DOCS.loading) return DOCS.loading;
  if(!force && DOCS.fetchedAt && Date.now() - DOCS.fetchedAt < 60000 && (DOCS.loaded || DOCS.error)) return Promise.resolve();
  const ready = typeof hubAuthReady !== 'undefined' ? hubAuthReady : Promise.resolve();
  DOCS.loading = ready.then(async () => {
    if(!db) throw new Error('no database');
    const snap = await db.collection(DOCS_COLL).get();
    const list = [];
    hubRows(snap).forEach(d => { if(docValid(d)) list.push(d); });
    list.sort((a, b) => foldText(a.title).localeCompare(foldText(b.title)));
    DOCS.list = list; DOCS.loaded = true; DOCS.error = ''; DOCS.fetchedAt = Date.now();
  }).catch(err => {
    DOCS.fetchedAt = Date.now();   // a list already shown is not re-read for a minute
    const refused = /permission|insufficient/i.test(String(err && (err.code || err.message) || ''));
    DOCS.error = navigator.onLine === false || !db
      ? 'You’re offline. Documents open once you’re back online.'
      : refused ? 'Documents isn’t switched on for this phone yet. Ask the Hub’s owner.'
      : 'Couldn’t load the documents. Check your connection and try again.';
  }).finally(() => {
    DOCS.loading = null;
    if(typeof activeCategory !== 'undefined' && activeCategory === 'documents') renderContent();
  });
  return DOCS.loading;
}

function docPagesLabel(n){ return n + (n === 1 ? ' page' : ' pages'); }

function renderDocuments(q){
  // A failed read waits for Try again: loading again on every redraw looped
  // (offline, the SDK never loads, db stays null: a frozen tab).
  if(!DOCS.error || DOCS.loaded) loadDocuments();
  const owner = isHubOwner();
  const all = DOCS.list;
  const list = q ? all.filter(d => foldText(d.title).includes(q) || foldText(DOC_LANGS[d.lang] || '').includes(q)) : all;
  const sub = DOCS.loaded ? `${all.length} ${all.length === 1 ? 'form' : 'forms'}` : '';
  let html = `<div class="section-head"><h1>Documents</h1><span class="sub">${sub}</span></div>`;
  html += `<p class="dcm-intro">Blank hospital forms, to read before you sight translate them. Tap one to open its pages; pinch to zoom.</p>`;

  if(!DOCS.loaded){
    if(DOCS.error){
      html += `<div class="empty"><div class="glyph">${ICON_PDF}</div>${escapeHtml(DOCS.error)}
        <div><button class="btn btn-ghost dcm-retry" onclick="DOCS.error = ''; loadDocuments(true); renderContent();">Try again</button></div></div>`;
    } else {
      html += `<div class="empty dcm-loading" role="status"><div class="glyph">${ICON_PDF}</div>Loading documents…</div>`;
    }
    return html;
  }
  if(!all.length){
    html += `<div class="empty"><div class="glyph">${ICON_PDF}</div>${owner
      ? 'No documents yet. Tap <b>+ Add document</b> to add a blank form.'
      : 'No documents yet. The Hub’s owner adds blank forms here.'}</div>`;
    return html;
  }
  if(!list.length){
    html += `<div class="empty"><div class="glyph">${ICON_PDF}</div>No documents match your search.</div>`;
    return html;
  }

  html += `<div class="dcm-grid">`;
  list.forEach((d, i) => {
    const delay = Math.min(i * 0.03, 0.3);
    const n = d.pages.length, first = d.pages[0];
    const meta = `${DOC_LANGS[d.lang] || 'Spanish'} · ${docPagesLabel(n)}`;
    html += `<div class="card dcm-card" style="animation-delay:${delay.toFixed(2)}s;">
      <button type="button" class="dcm-open" onclick="openDocument(${jsArg(d.id)}, this)" aria-label="${escapeAttr(d.title + ', ' + meta)}">
        <span class="dcm-thumb"><img src="${escapeAttr(safeSrc(first.url))}" alt="" loading="lazy" decoding="async"></span>
        <span class="dcm-text"><b>${escapeHtml(d.title)}</b><small>${escapeHtml(meta)}</small></span>
        <span class="dcm-chev" aria-hidden="true">›</span>
      </button>
      ${owner ? `<button type="button" class="dcm-remove" onclick="removeDocument(${jsArg(d.id)})" aria-label="${escapeAttr('Remove ' + d.title)}">Remove</button>` : ''}
    </div>`;
  });
  html += `</div>`;
  return html;
}

function openDocument(id, el){
  const d = DOCS.list.find(x => x.id === id);
  if(!d) return;
  const n = d.pages.length;
  const items = d.pages.map((p, i) => ({ url: safeSrc(p.url), w: p.w || 0, h: p.h || 0, title: d.title,
    sub: `Page ${i + 1} of ${n}`, caption: '', key: d.id + ':' + i }));
  const card = el && el.closest ? el.closest('.dcm-card') : null;
  openPhotoViewer(items, 0, (card && card.querySelector('img')) || el);
}

/* ---- Adding a document (the owner only) ---- */
function openAddDocument(){
  if(!isHubOwner()){ showToast('Only the Hub’s owner adds documents.'); return; }
  DOCS.files = [];
  document.getElementById('fDocFile').value = '';
  document.getElementById('fDocTitle').value = '';
  document.getElementById('fDocLang').value = 'es';
  document.getElementById('fDocBlank').checked = false;
  docAddProgress('');
  docShowFiles();
  document.getElementById('docAddOverlay').classList.add('show');
}
function closeAddDocument(){
  if(DOCS.adding) return;   // an upload is under way; it finishes or fails first
  document.getElementById('docAddOverlay').classList.remove('show');
  DOCS.files = [];
}
function docAddProgress(msg, isError){
  const p = document.getElementById('dcmProgress');
  if(!p) return;
  p.textContent = msg;
  p.classList.toggle('is-error', !!isError);
}
function docShowFiles(){
  const el = document.getElementById('dcmFileName');
  if(!el) return;
  const f = DOCS.files;
  el.textContent = !f.length ? 'No file chosen'
    : f.length === 1 ? f[0].name
    : `${f.length} photos, one page each`;
}
function docFilesPicked(ev){
  const picked = Array.from((ev.target && ev.target.files) || []);
  const pdfs = picked.filter(f => f.type === 'application/pdf');
  const imgs = picked.filter(f => f.type.startsWith('image/') && !/svg/i.test(f.type));
  DOCS.files = pdfs.length ? [pdfs[0]] : imgs;
  docAddProgress(pdfs.length && picked.length > 1 ? 'Only the PDF is used; add photos as a separate document.'
    : !DOCS.files.length && picked.length ? 'Choose a PDF or photos.' : '');
  docShowFiles();
  const title = document.getElementById('fDocTitle');
  if(DOCS.files.length && !title.value.trim()){
    title.value = DOCS.files[0].name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 120);
  }
}

// pdf.js is an ES module; resolved against the page, not this file.
let docPdfLib = null;
async function docLoadPdfJs(){
  if(docPdfLib) return docPdfLib;
  const base = document.baseURI;
  const lib = await import(new URL('vendor/pdfjs/pdf.min.js', base).href);
  lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', base).href;
  docPdfLib = lib;
  return lib;
}
function docCanvasToJpeg(canvas){
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Couldn’t make the page picture.')), 'image/jpeg', 0.85));
}
function docLoadImage(file){
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Couldn’t read ' + file.name + '.')); };
    img.src = url;
  });
}
// Pictures never upscaled past their own size, never wider than DOCS_PAGE_W.
async function docImageToPage(file){
  const img = await docLoadImage(file);
  const s = Math.min(1, DOCS_PAGE_W / img.naturalWidth, DOCS_PAGE_MAX_H / img.naturalHeight);
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await docCanvasToJpeg(c);
  const out = { blob, w: c.width, h: c.height };
  c.width = c.height = 0;
  return out;
}
async function docPdfToPages(file, onPage){
  if(file.size > MAX_PDF_BYTES) throw new Error('That PDF is larger than 25 MB. Try compressing it or splitting it up.');
  docAddProgress('Opening the PDF…');
  let lib;
  try{ lib = await docLoadPdfJs(); }
  catch(e){ throw new Error('The PDF reader didn’t load. Check your connection and try again.'); }
  const data = new Uint8Array(await file.arrayBuffer());
  const task = lib.getDocument({ data, isEvalSupported: false, enableXfa: false });
  try{
    let pdf;
    try{ pdf = await task.promise; }
    catch(e){
      throw new Error(/password/i.test(String(e && (e.name || '') + ' ' + (e.message || '')))
        ? 'That PDF is locked with a password. Save an unlocked copy and try again.'
        : 'Couldn’t open that PDF. It may be damaged; try exporting it again.');
    }
    const n = pdf.numPages;
    if(n > DOCS_MAX_PAGES) throw new Error(`That PDF has ${n} pages. The most is ${DOCS_MAX_PAGES}.`);
    const pages = [];
    for(let i = 1; i <= n; i++){
      onPage(i, n);
      const page = await pdf.getPage(i);
      const one = page.getViewport({ scale: 1 });
      const scale = Math.min(DOCS_PAGE_W / one.width, DOCS_PAGE_MAX_H / one.height, 4);
      const vp = page.getViewport({ scale });
      const c = document.createElement('canvas');
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      await page.render({ canvas: c, viewport: vp }).promise;
      pages.push({ blob: await docCanvasToJpeg(c), w: c.width, h: c.height });
      page.cleanup();
      c.width = c.height = 0;
    }
    return pages;
  } finally {
    task.destroy();
  }
}
function docUploadPage(path, blob){
  const ref = storage.ref().child(path);
  const task = ref.put(blob, { contentType: 'image/jpeg', customMetadata: { uid: myUid() } });
  const put = Promise.resolve(task).then(snap => snap.ref.getDownloadURL());
  let timer;
  const stall = new Promise((_, reject) => { timer = setTimeout(() => {
    try{ if(task && task.cancel) task.cancel(); }catch(err){}
    const e = new Error('stalled'); e.code = 'storage/retry-limit-exceeded'; reject(e);
  }, DOCS_UPLOAD_MS); });
  return Promise.race([put, stall]).finally(() => clearTimeout(timer));
}

async function saveDocument(){
  if(DOCS.adding) return;
  if(!isHubOwner()){ docAddProgress('Only the Hub’s owner adds documents.', true); return; }
  const title = document.getElementById('fDocTitle').value.trim().slice(0, 120);
  const lang = document.getElementById('fDocLang').value;
  if(!DOCS.files.length){ docAddProgress('Choose a PDF or photos first.', true); return; }
  if(!title){ docAddProgress('Give it a title.', true); document.getElementById('fDocTitle').focus(); return; }
  if(!document.getElementById('fDocBlank').checked){
    docAddProgress('Tick the box to confirm it’s a blank form. A filled-in form can’t be added.', true);
    return;
  }
  if(DOCS.files.length > DOCS_MAX_PAGES){ docAddProgress(`That’s ${DOCS.files.length} photos. The most is ${DOCS_MAX_PAGES}.`, true); return; }
  if(!db || !storage){ docAddProgress('The Hub isn’t connected yet. Try again in a moment.', true); return; }

  DOCS.adding = true;
  const sheet = document.getElementById('docAddOverlay');
  sheet.classList.add('is-busy');
  document.getElementById('dcmSave').disabled = true;
  document.getElementById('dcmCancel').disabled = true;
  const id = db.collection(DOCS_COLL).doc().id;
  const uploaded = [];
  try{
    const files = DOCS.files;
    let pics;
    if(files[0].type === 'application/pdf'){
      pics = await docPdfToPages(files[0], (i, n) => docAddProgress(`Preparing page ${i} of ${n}…`));
    } else {
      pics = [];
      for(let i = 0; i < files.length; i++){
        docAddProgress(`Preparing page ${i + 1} of ${files.length}…`);
        pics.push(await docImageToPage(files[i]));
      }
    }
    const pages = [];
    for(let i = 0; i < pics.length; i++){
      docAddProgress(`Uploading page ${i + 1} of ${pics.length}…`);
      const path = `attachments/documents/${id}/p${String(i + 1).padStart(2, '0')}.jpg`;
      uploaded.push(path);   // before the upload, so a stalled one that lands late is still cleaned up
      const url = await docUploadPage(path, pics[i].blob);
      pages.push({ url, path, w: pics[i].w, h: pics[i].h });
    }
    docAddProgress('Saving…');
    const rec = { title, lang: DOC_LANGS[lang] ? lang : 'es', pages, addedAt: Date.now(), uid: myUid() };
    const r = await queuedWrite({ collection: DOCS_COLL, docId: id, op: 'set', data: rec });
    DOCS.list = DOCS.list.concat([{ id, ...rec }]).sort((a, b) => foldText(a.title).localeCompare(foldText(b.title)));
    DOCS.adding = false;
    closeAddDocument();
    showToast(r === 'queued' ? queuedNotice('Document added') : `Added “${title}”, ${docPagesLabel(pages.length)}.`);
    if(activeCategory === 'documents') renderContent();
  }catch(err){
    // Nothing half-added: pages already up are taken back down.
    uploaded.forEach(p => { try{ storage.ref().child(p).delete().catch(() => {}); }catch(e){} });
    const code = String(err && err.code || '');
    const msg = code.startsWith('storage/') ? uploadErrorMessage(err, '', 'A page')
      : /permission|insufficient/i.test(code + ' ' + String(err && err.message || ''))
        ? 'The database refused the document: its rules may not be updated yet. Nothing was added.'
      : code.startsWith('ih/') ? 'This phone couldn’t keep the document to send later. Try again with a signal.'
      : (err && err.message) || 'Couldn’t add the document.';
    docAddProgress(msg, true);
    // Closed while it ran (Back is held, but just in case): say it anyway.
    if(!sheet.classList.contains('show')) showToast(msg);
  }finally{
    DOCS.adding = false;
    sheet.classList.remove('is-busy');
    document.getElementById('dcmSave').disabled = false;
    document.getElementById('dcmCancel').disabled = false;
  }
}

async function removeDocument(id){
  if(!isHubOwner()) return;
  const d = DOCS.list.find(x => x.id === id);
  if(!d) return;
  if(!confirm(`Remove “${d.title}” for the whole team? Its pages are deleted too.`)) return;
  try{
    const r = await queuedWrite({ collection: DOCS_COLL, docId: id, op: 'delete',
      filesAfter: d.pages.map(p => p.path).filter(Boolean) });
    DOCS.list = DOCS.list.filter(x => x.id !== id);
    showToast(r === 'queued' ? queuedNotice('Removed') : 'Document removed.');
    if(activeCategory === 'documents') renderContent();
  }catch(err){
    showToast(/permission|insufficient/i.test(String(err && (err.code || err.message) || ''))
      ? 'Only the Hub’s owner can remove a document.'
      : 'Couldn’t remove it. Check your connection and try again.');
  }
}
