/* Duplicate doctors (duplicateDoctorGroups, the merge:
   mergeDoctorRecords, mergeDuplicateDoctors, mergeDoctorsInDatabase, and the banner on the doctor
   list, duplicateBannerHtml): moved verbatim out of index.html on
   2026-10-25 (docs/split-index.md, phase 3). Loaded by a plain
   <script src> just before index.html's own script. Nothing here runs as
   the page loads (only declarations); the names it uses from index.html
   (DOCTOR_DIRECTORY, db, showToast...) are read when a function runs.
   Keep it that way: a top-level line here that calls into index.html
   would run before index.html has. */

/* ---------- Duplicate doctors ----------
   Entries key off the normalized full name, so "Barry Love" and "Barry A.
   Love" become two separate doctors with two separate term lists and nothing
   connects them. This finds the likely pairs and merges them into one.

   The rule is deliberately narrow: same last name, and first names that are
   equal or one is an initial of the other. That catches middle initials and
   "Dr." prefixes without ever suggesting that two different Dr. Garcías are
   the same person. */
function nameParts(name){
  const clean = (name || '')
    .replace(/^\s*(dr\.?|doctor|prof\.?)\s+/i, '')
    .replace(/,.*$/, '')
    .replace(/\b(m\.?d\.?|d\.?o\.?|ph\.?d\.?)\b/gi, '')
    .trim();
  const words = normLoc(clean).toLowerCase().replace(/[^a-z\s'-]/g, '').split(/\s+/).filter(Boolean);
  if(!words.length) return null;
  return { first: words[0], last: words[words.length - 1], all: words };
}

function looksLikeSamePerson(a, b){
  const pa = nameParts(a), pb = nameParts(b);
  if(!pa || !pb) return false;
  if(pa.last !== pb.last) return false;
  if(pa.first === pb.first) return true;
  // One side abbreviated to an initial: "B. Love" vs "Barry Love".
  const initialMatch = (x, y) => x.length === 1 && y.startsWith(x);
  return initialMatch(pa.first, pb.first) || initialMatch(pb.first, pa.first);
}

// Two regions' namesakes are two people (see doctorDirIdFor).
function sameRegionOrUnknown(a, b){
  const ra = doctorRegion(a), rb = doctorRegion(b);
  return !ra || !rb || ra === rb;
}

function duplicateDoctorGroups(){
  const groups = [];
  const used = new Set();
  DOCTOR_DIRECTORY.forEach((d, i) => {
    if(used.has(d.id)) return;
    const matches = DOCTOR_DIRECTORY.filter((other, j) =>
      j > i && !used.has(other.id) && looksLikeSamePerson(d.name, other.name) && sameRegionOrUnknown(d, other));
    if(matches.length){
      [d, ...matches].forEach(x => used.add(x.id));
      groups.push([d, ...matches]);
    }
  });
  return groups;
}

// The record you chose wins on name and on any field where it has a value;
// every other field falls through to the first non-empty value in the rest,
// so nothing a teammate typed is lost to whichever entry happened to be kept.
// Asking which name to keep and then overriding it with a heuristic would
// make the choice a lie.
function mergeDoctorRecords(records, preferredId){
  const sorted = [...records].sort((a, b) => {
    if(a.id === preferredId) return -1;
    if(b.id === preferredId) return 1;
    return (b.name || '').length - (a.name || '').length;
  });
  const keep = { ...sorted[0] };
  const firstNonEmpty = (field) => {
    for(const r of sorted){
      const v = r[field];
      if(v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return undefined;
  };
  ['specialty','hospitalLocation','locationDetails','locationGroup','photo','photoPath','source','lastResearchedBy']
    .forEach(f => { const v = firstNonEmpty(f); if(v !== undefined) keep[f] = v; });

  // Keep whichever research is richest, not whichever is newest.
  let bestResearch = null, bestCount = -1;
  records.forEach(r => {
    const n = researchTermCount(r.researchResult);
    if(r.researchResult && n > bestCount){ bestCount = n; bestResearch = r.researchResult; }
  });
  if(bestResearch) keep.researchResult = bestResearch;

  keep.lastResearchedAt = Math.max(...records.map(r => r.lastResearchedAt || 0)) || undefined;

  // Team terms are hand-written by interpreters, so they all survive. One is
  // left out only when a term already kept says all of it: the same English,
  // with the same Spanish and note or with nothing there. "bolus, bolo" and
  // "Bolus, carga: she says carga, never bolo" are both worth keeping.
  const terms = [];
  const said = v => String(v || '').trim().toLowerCase();
  // The doctor kept goes first, so its own wording wins a tie.
  sorted.forEach(r => (Array.isArray(r.customTerms) ? r.customTerms : []).forEach(t => {
    if(!said(t.en)) return;
    if(terms.some(k => said(k.en) === said(t.en) && ['es', 'def'].every(f => !said(t[f]) || said(t[f]) === said(k[f])))) return;
    terms.push(terms.some(k => k.id === t.id) ? { ...t, id: genId() } : t);
  }));
  if(terms.length) keep.customTerms = terms;

  return keep;
}

/* The merge is one database transaction: the doctors are read fresh, the one
   kept gains everything, and each other goes to Recently deleted and out of
   the list, all together or not at all. This phone's copy is from when the
   Hub was opened, so it only says which doctors to join: a tip or team term a
   teammate added since is in the fresh copy. If anyone changes one of them
   while this runs, the database starts it over with the new copies.
   Never through the outbox: a merge sent late would undo teammates' work
   (docs/features/kept-on-phone-saves.md). */
let MERGING = '';   // the id being kept, while a merge is under way
async function mergeDuplicateDoctors(keepId){
  if(MERGING) return;
  if(!whoAmI()){ requireName(() => mergeDuplicateDoctors(keepId)); return; }
  const group = duplicateDoctorGroups().find(g => g.some(d => d.id === keepId));
  if(!group){ showToast('Nothing left to merge.'); return; }
  if(offlineBlocked('Joining duplicate doctors')) return;
  if(!db){ showToast('Not connected to the database.'); return; }
  MERGING = keepId;
  renderDoctorTidy();
  try{
    // A change of this phone's own that is still waiting belongs in the merge.
    const waiting = () => group.some(d => hasQueuedFor({ collection: 'doctor-directory', docId: d.id }));
    if(waiting()) await flushOutbox();
    if(waiting()){ showToast('Not merged yet: a change to one of these doctors is still waiting to be sent. Try again in a moment.'); return; }

    const { merged, gone } = await mergeDoctorsInDatabase(keepId, group);
    gone.forEach(g => trashShow(g.id, g.entry));
    const out = group.map(d => d.id).filter(id => id !== keepId);
    DOCTOR_DIRECTORY = DOCTOR_DIRECTORY.filter(d => !out.includes(d.id)).map(d => d.id === keepId ? merged : d);
    doctorDirToCache(DOCTOR_DIRECTORY);
    logActivity(`merged ${gone.length + 1} duplicate entries into ${merged.name}`);
    showToast(`Merged into ${merged.name}.`);
    // A read of the whole list that began before the merge would bring the old one back: read once more after it.
    if(DOCTOR_DIR_STATE === 'loading') loadDoctorDirectory();
  }catch(err){
    console.error('merge failed:', err);
    showToast(mergeFailedMessage(err));
    if(MERGE_STALE.includes(err && err.code)) loadDoctorDirectory();
  }finally{
    MERGING = '';
    render();
    renderDoctorTidy();
  }
}

const MERGE_STALE = ['ih/merge-gone', 'ih/merge-changed', 'ih/merge-check'];
function mergeFailedMessage(err){
  const code = err && err.code;
  if(code === 'ih/merge-gone') return 'Not merged: one of these doctors was already removed or merged on another phone. The list is being refreshed.';
  if(code === 'ih/merge-changed') return 'Not merged: a teammate just changed the name or place of one of these doctors. Check the list, then try again.';
  if(code === 'ih/merge-unsure') return 'The database hasn\u2019t answered yet. The list refreshes when it does: check it before merging again.';
  if(code === 'ih/merge-check') return 'The answer got lost on the way. The list is being refreshed: check it before merging again.';
  if(code === 'permission-denied') return 'Not merged: the database refused it. This phone may need to rejoin the team on Team access.';
  return 'Not merged, and nothing was changed. Check your connection and try again.';
}

// The same content, whatever order the database returns the fields in.
function sameRecord(a, b){
  const tidy = v => Array.isArray(v) ? v.map(tidy)
    : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = tidy(v[k]); return o; }, {}) : v;
  return JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));
}

async function mergeDoctorsInDatabase(keepId, group){
  const doctors = db.collection('doctor-directory'), bin = db.collection('deleted-items');
  const others = group.filter(d => d.id !== keepId);
  const fail = code => { throw Object.assign(new Error(code), { code }); };
  let tooLate = false, sending = false, sent = null;   // sent: what an earlier try wrote to the doctor kept

  const once = () => db.runTransaction(async tx => {
    sending = false;
    const read = async id => { const snap = await tx.get(doctors.doc(id)); return snap.exists ? { ...snap.data(), id } : null; };
    const fresh = await Promise.all([keepId, ...others.map(d => d.id)].map(read));
    // When the answer to the save gets lost, the database's own code runs all of this again, and finds the work done.
    if(sent && fresh.some(d => !d)){
      const copies = await Promise.all(others.map(async d => { const id = trashIdFor('doctor', d.id), snap = await tx.get(bin.doc(id)); return { id, entry: snap.exists ? snap.data() : null }; }));
      const done = fresh[0] && !fresh.slice(1).some(Boolean) && copies.every(c => c.entry) && Object.keys(sent).every(k => sameRecord(fresh[0][k], sent[k]));
      return done ? { merged: fresh[0], gone: copies } : fail('ih/merge-check');
    }
    if(fresh.some(d => !d)) fail('ih/merge-gone');
    // The person chose from the names and places on their screen.
    if(fresh.some(d => { const seen = group.find(x => x.id === d.id); return (d.name || '') !== (seen.name || '') || doctorRegion(d) !== doctorRegion(seen); })) fail('ih/merge-changed');
    const [keep, ...rest] = fresh;
    const copies = await Promise.all(rest.map(async d => {
      const id = trashIdFor('doctor', d.id), old = await tx.get(bin.doc(id));
      return { id, doctor: d, entry: stripUndefined(trashEntry('doctor', `${d.name} (merged)`, d)), old: old.exists ? old.data() : null };
    }));
    // A copy from an earlier delete is already under that name. The database
    // won't let it be replaced in the same go that removes the doctor
    // (firestore.rules, deleted-items), so it is brought up to date first
    // (a day old counts as behind too: the 30-day clean goes by its date).
    const behind = copies.filter(c => c.old && !(c.old.deletedAt > Date.now() - 86400000 && sameRecord(c.old.payload, c.entry.payload)));
    if(behind.length) return { behind };

    const merged = mergeDoctorRecords(fresh, keepId);
    merged.id = keepId;
    merged.name = keep.name;
    // Every tip moves to the doctor kept, the others' old notes as real tips.
    const tips = Array.isArray(keep.tips) ? keep.tips : [];
    const moved = rest.flatMap(o => doctorTips(o).map(t =>
      t.legacy ? { id: genId(), text: t.text, by: t.by || 'Someone', at: t.at || Date.now() } : t))
      .filter(t => !tips.some(k => k.id === t.id));
    if(moved.length) merged.tips = [...tips, ...moved];

    if(tooLate) fail('ih/timeout');
    const { id, ...fields } = stripUndefined(merged);
    tx.update(doctors.doc(keepId), fields);
    copies.forEach(c => {
      if(!c.old) tx.set(bin.doc(c.id), c.entry);
      tx.delete(doctors.doc(c.doctor.id));
    });
    sending = true; sent = fields;
    return { merged, gone: copies.map(c => ({ id: c.id, entry: c.old || c.entry })) };
  });

  for(let round = 0; round < 3; round++){
    const run = trackWrite(once());
    let done;
    try{ done = await withWriteTimeout(run); }
    catch(err){
      if(!err || err.code !== 'ih/timeout') throw err;
      // Not answered in time. Before the changes were sent, it stops here and
      // nothing is changed; after, it may still go through.
      tooLate = true;
      if(!sending && !sent) throw err;
      run.then(() => loadDoctorDirectory(), () => loadDoctorDirectory());
      return fail('ih/merge-unsure');
    }
    if(!done.behind) return done;
    for(const c of done.behind) await withWriteTimeout(trackWrite(bin.doc(c.id).set(c.entry)));
  }
  return fail('ih/merge-changed');
}

function duplicateBannerHtml(){
  const groups = duplicateDoctorGroups();
  if(!groups.length) return '';
  return groups.map(group => {
    const names = group.map(d => escapeHtml(d.name)).join(' \u00b7 ');
    const options = group.map(d =>
      `<button class="backfill-banner-btn" onclick="mergeDuplicateDoctors(${jsArg(d.id)})"${MERGING ? ' disabled' : ''}${MERGING === d.id ? ' aria-busy="true"' : ''}>${MERGING === d.id ? 'Merging\u2026' : `Keep \u201c${escapeHtml(d.name)}\u201d`}</button>`
    ).join('');
    return `<div class="dupe-banner">
      <div class="backfill-banner-text">
        <b>Possible duplicate</b>
        <span>${names} look like the same person. Merging keeps every tip, note and team term from both.</span>
      </div>
      <div class="dupe-banner-actions">${options}</div>
    </div>`;
  }).join('');
}
