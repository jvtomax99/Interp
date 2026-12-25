/* Joining duplicate doctors (features/duplicate-doctors.js): one database
   transaction from fresh copies. What a teammate added since this phone
   opened the Hub is kept, the doctor removed is whole in Recently deleted,
   and a merge that fails leaves both doctors as they were. */
const { chromium, boot } = require('../support/harness.cjs');
let passed = 0, failed = 0;
function ok(condition, message, detail) {
  if (condition) { passed++; console.log('  PASS', message); }
  else { failed++; process.exitCode = 1; console.log('  FAIL', message, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
// Two entries for one person, on the database and on this phone.
const setUp = () => {
  if (!whoAmI()) localStorage.setItem('ih_myName', 'Tester');
  window.copy = v => JSON.parse(JSON.stringify(v));
  window.twins = (tag, last, a = {}, b = {}) => [[`${tag}-1`, a], [`${tag}-2`, b]].forEach(([id, more]) => {
    const d = { name: `Dr. Iris ${last}`, specialty: 'Renal', source: 'manual', tips: [], customTerms: [], ...more };
    window.__DB['doctor-directory'][id] = copy(d);
    DOCTOR_DIRECTORY.push({ id, ...copy(d) });
  });
  window.row = id => window.__DB['doctor-directory'][id];
  window.binOf = id => window.__DB['deleted-items'][`doctor-directory__${id}`];
  window.said = () => document.getElementById('toast').textContent;
  window.shown = tag => DOCTOR_DIRECTORY.filter(d => d.id.startsWith(tag + '-')).map(d => d.id);
};

(async () => {
  const browser = await chromium.launch();
  const phone = async work => {
    const { ctx, page } = await boot(browser, { device: 'iphone' });
    try {
      await page.waitForFunction(() => DOCTOR_DIR_STATE === 'ok', null, { timeout: 20000 });
      await page.evaluate(setUp);
      await work(page, ctx);
      ok(!page.__errors.length, 'no page errors', page.__errors);
    } finally { await ctx.close(); }
  };
  try {
    await Promise.all([phone(async page => {
      // 1. Added by teammates after this phone opened the Hub.
      const late = await page.evaluate(async () => {
        twins('late', 'Lateson', { tips: [{ id: 't1', text: 'Speaks fast', by: 'Ana', at: 1 }] }, { notes: 'Uses drawings', updatedBy: 'Luis', photo: 'https://x.test/p.jpg' });
        row('late-1').tips.push({ id: 't2', text: 'Added to the one kept', by: 'Marta', at: 2 });
        row('late-1').locationDetails = 'Suite 401';
        row('late-2').tips.push({ id: 't3', text: 'Added to the duplicate', by: 'Marta', at: 3 });
        row('late-2').customTerms.push({ id: 'c3', en: 'dry weight', es: 'peso seco' });
        const before = copy(row('late-2'));
        await mergeDuplicateDoctors('late-1');
        const keep = row('late-1'), bin = binOf('late-2');
        return { tips: keep.tips.map(t => t.text), terms: keep.customTerms.map(t => t.id), suite: keep.locationDetails, photo: keep.photo, idField: 'id' in keep, gone: !row('late-2'),
          bin: bin && { type: bin.type, id: bin.payload.id, whole: JSON.stringify({ ...before, id: 'late-2' }) === JSON.stringify(bin.payload) },
          here: DOCTOR_DIRECTORY.find(d => d.id === 'late-1').tips.length, shown: shown('late'), inBin: TRASH.some(t => t.id === 'doctor-directory__late-2'), said: said() };
      });
      ok(JSON.stringify(late.tips) === JSON.stringify(['Speaks fast', 'Added to the one kept', 'Uses drawings', 'Added to the duplicate']), 'a tip a teammate added to either doctor since is kept, the old note as a tip', late);
      ok(late.terms.join() === 'c3' && late.suite === 'Suite 401' && late.photo && !late.idField, 'so are a late team term and a late suite; the photo fills in', late);
      ok(late.gone && late.bin && late.bin.type === 'doctor' && late.bin.id === 'late-2' && late.bin.whole, 'Recently deleted holds the duplicate as the database had it', late);
      ok(late.here === 4 && late.shown.join() === 'late-1' && late.inBin && /^Merged into Dr\. Iris Lateson/.test(late.said), 'this phone shows the merged doctor', late);

      // 2. A teammate adds a tip while the merge is on its way.
      const race = await page.evaluate(async () => {
        twins('race', 'Raceley');
        let n = 0;
        window.__beforeCommit = async () => { if (!n++) row('race-2').tips.push({ id: 'r1', text: 'In the nick of time', by: 'Marta', at: 5 }); };
        await mergeDuplicateDoctors('race-1');
        delete window.__beforeCommit;
        return { tries: n, tips: row('race-1').tips.map(t => t.id), bin: binOf('race-2').payload.tips.length, gone: !row('race-2') };
      });
      ok(race.tries === 2 && race.tips.join() === 'r1' && race.bin === 1 && race.gone, 'a tip added in the middle starts the merge over and is kept', race);

      // 3. A copy from an earlier delete is already in the bin.
      const stale = await page.evaluate(async () => {
        twins('old', 'Oldham', {}, { tips: [{ id: 'o1', text: 'New since', by: 'Ana', at: 9 }] });
        window.__DB['deleted-items']['doctor-directory__old-2'] = { type: 'doctor', label: 'Dr. Iris Oldham', payload: { id: 'old-2', name: 'Dr. Iris Oldham' }, extra: {}, deletedBy: 'Ana', deletedAt: Date.now() - 29 * 86400000 };
        await mergeDuplicateDoctors('old-1');
        const b = binOf('old-2');
        return { gone: !row('old-2'), tips: (b.payload.tips || []).length, fresh: Date.now() - b.deletedAt < 60000, kept: row('old-1').tips.length, said: said() };
      });
      ok(stale.gone && stale.tips === 1 && stale.fresh && stale.kept === 1 && /^Merged/.test(stale.said), 'an old copy in Recently deleted is brought up to date, then the merge goes through', stale);

      // 4. Refused, or changed on another phone: both doctors stay as they were.
      const refused = await page.evaluate(async () => {
        twins('no', 'Nolan', {}, { tips: [{ id: 'n1', text: 'Stays put', by: 'Ana', at: 1 }] });
        const was = JSON.stringify([row('no-1'), row('no-2')]);
        const gate = window.__gate;
        window.__gate = (c, id, op) => (id === 'no-2' && op === 'delete' ? Promise.reject(Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' })) : gate(c, id, op));
        await mergeDuplicateDoctors('no-1');
        window.__gate = gate;
        return { same: JSON.stringify([row('no-1'), row('no-2')]) === was, bin: !!binOf('no-2'), shown: shown('no'), said: said(), queued: OUTBOX.length };
      });
      ok(refused.same && !refused.bin && refused.shown.length === 2 && /^Not merged/.test(refused.said) && !refused.queued, 'a refused merge changes nothing, queues nothing, and says so', refused);
      const changed = await page.evaluate(async () => {
        twins('nm', 'Newman'); row('nm-2').name = 'Dr. Carla Newman';
        await mergeDuplicateDoctors('nm-1');
        const renamed = { both: !!row('nm-1') && !!row('nm-2'), said: said() };
        twins('go', 'Gonzaga'); delete window.__DB['doctor-directory']['go-2'];
        await mergeDuplicateDoctors('go-1');
        return { renamed, gone: { kept: !!window.__DB['doctor-directory']['go-1'], bin: !!binOf('go-2'), said: said() } };
      });
      ok(changed.renamed.both && /changed the name or place/.test(changed.renamed.said), 'renamed by a teammate since: not merged, and it says why', changed);
      ok(changed.gone.kept && !changed.gone.bin && /already removed or merged/.test(changed.gone.said), 'removed on another phone since: not merged, and it says why', changed);
      await page.waitForFunction(() => DOCTOR_DIR_STATE === 'ok' && !shown('go').includes('go-2') && DOCTOR_DIRECTORY.find(d => d.id === 'nm-2').name === 'Dr. Carla Newman', null, { timeout: 8000 });
      ok(true, 'and the list is read again, so it shows what is there');

      // 5. The sheet while it works, and a second tap.
      const tap = await page.evaluate(async () => {
        DOCTOR_DIRECTORY = [];   // the seed's doctors all share a last name: only this pair in the sheet
        twins('tap', 'Tapley'); openDoctorTidy();
        const real = db.runTransaction; let runs = 0;
        db.runTransaction = w => { runs++; return real.call(db, w); };
        const btns = () => [...document.querySelectorAll('#dtyBody .dupe-banner-actions button')];
        const first = btns()[0]; first.click();
        const during = btns().map(b => ({ text: b.textContent, off: b.disabled, busy: b.getAttribute('aria-busy') }));
        mergeDuplicateDoctors('tap-2');
        await new Promise(r => { const t = setInterval(() => { if (!MERGING) { clearInterval(t); r(); } }, 50); });
        db.runTransaction = real;
        return { during, runs, left: ['tap-1', 'tap-2'].filter(id => window.__DB['doctor-directory'][id]) };
      });
      ok(tap.during.length === 2 && tap.during.every(b => b.off) && tap.during.filter(b => b.text === 'Merging…' && b.busy).length === 1, 'while it works the button says Merging… and both are off', tap);
      ok(tap.runs === 1 && tap.left.join() === 'tap-1', 'a second tap starts nothing', tap);

      // 6. This phone's own tip, still waiting to be sent, goes first.
      const own = await page.evaluate(async () => {
        twins('own', 'Owens');
        enqueueWrite({ collection: 'doctor-directory', docId: 'own-2', op: 'update', listAdd: { tips: [{ id: 'w1', text: 'Written in the elevator', by: 'Tester', at: 7 }] } });
        await mergeDuplicateDoctors('own-1');
        return { tips: window.__DB['doctor-directory']['own-1'].tips.map(t => t.id), left: OUTBOX.length, gone: !window.__DB['doctor-directory']['own-2'] };
      });
      ok(own.tips.join() === 'w1' && !own.left && own.gone, 'a tip still waiting on this phone is sent first and moves too', own);

      // 6b. Sending it makes the phone read the whole list again: that read, answering after the merge with what was
      // there before it, must not bring the old doctor back.
      const old = await page.evaluate(async () => {
        const coll = db.collection; let slow = 0;
        db.collection = function (name) { const c = coll.apply(db, arguments); if (name !== 'doctor-directory') return c;
          const get = c.get; c.get = async function () { const snap = await get.apply(c, arguments), rows = snap.docs.map(d => { const v = d.data(); return { id: d.id, exists: true, data: () => v }; });   // as it was then, like the real one
            if (!slow++) await new Promise(r => setTimeout(r, 1500)); return { docs: rows }; }; return c; };
        twins('rd', 'Reader', { tips: [{ id: 'k1', text: 'Kept', by: 'Ana', at: 1 }] });
        enqueueWrite({ collection: 'doctor-directory', docId: 'rd-2', op: 'update', listAdd: { tips: [{ id: 'w2', text: 'Sent first', by: 'Tester', at: 7 }] } });
        await mergeDuplicateDoctors('rd-1'); const at = shown('rd').join();
        await new Promise(r => { const t = setInterval(() => { if (DOCTOR_DIR_STATE !== 'loading') { clearInterval(t); r(); } }, 50); });
        db.collection = coll;
        return { at, reads: slow, after: shown('rd').join(), tips: DOCTOR_DIRECTORY.find(d => d.id === 'rd-1').tips.map(t => t.id).join() };
      });
      ok(old.at === 'rd-1' && old.after === 'rd-1' && old.tips === 'k1,w2' && old.reads === 2, 'a list read that began before the merge does not bring the old doctor back', old);

      // 6c. The save went through and its answer got lost: the database's code runs the merge again and finds it done.
      const lost = await page.evaluate(async () => {
        twins('lost', 'Lostrom', {}, { tips: [{ id: 'l1', text: 'Moves once', by: 'Ana', at: 1 }] });
        window.__lostAnswers = 1; await mergeDuplicateDoctors('lost-1');
        const a = { said: said(), tips: row('lost-1').tips.length, gone: !row('lost-2'), bin: !!binOf('lost-2'), shown: shown('lost').join() };
        // The same, but a teammate changed the doctor kept in between: not sure any more, so it says to look.
        twins('look', 'Lookman', {}, { tips: [{ id: 'l2', text: 'Moves once', by: 'Ana', at: 1 }] });
        window.__lostAnswers = 1; const real = db.runTransaction; let n = 0;
        db.runTransaction = w => real.call(db, tx => { if (n++) row('look-1').tips.push({ id: 'm9', text: 'Meanwhile', by: 'Marta', at: 2 }); return w(tx); });
        await mergeDuplicateDoctors('look-1'); db.runTransaction = real; window.__lostAnswers = 0;
        const b = { said: said(), tips: row('look-1').tips.length };
        await new Promise(r => { const t = setInterval(() => { if (DOCTOR_DIR_STATE !== 'loading') { clearInterval(t); r(); } }, 50); });
        return { a, b, shown: shown('look').join() };
      });
      ok(/^Merged into/.test(lost.a.said) && lost.a.tips === 1 && lost.a.gone && lost.a.bin && lost.a.shown === 'lost-1', 'the answer to the save gets lost: it still knows it merged, once', lost.a);
      ok(/check it before merging again/.test(lost.b.said) && lost.b.tips === 2 && lost.shown === 'look-1', 'and when it can’t be sure, it says to look, and reads the list again', [lost.b, lost.shown]);

      // 6d. The same English with another Spanish or a note of its own is another piece of knowledge.
      const terms = await page.evaluate(() => {
        const t = (id, en, es, def) => ({ id, en, es, ...(def ? { def } : {}) });
        return mergeDoctorRecords([{ id: 'a', name: 'X', customTerms: [t('1', 'bolus', 'bolo'), t('2', 'port', 'puerto', 'Under the skin')] },
          { id: 'b', name: 'X', customTerms: [t('3', 'Bolus', 'carga', 'Says carga, never bolo'), t('4', 'Port', 'Puerto'), t('5', 'port', ''), t('1', 'flush', 'lavado')] }], 'a').customTerms.map(x => [x.en, x.es]);
      });
      ok(JSON.stringify(terms) === JSON.stringify([['bolus', 'bolo'], ['port', 'puerto'], ['Bolus', 'carga'], ['flush', 'lavado']]), 'a term with the same English but other Spanish or a note stays; one that adds nothing is left out', terms);
    }),

    phone(async page => {
      // 7. Dead Wi-Fi before anything was read: nothing changes, even later.
      const dead = await page.evaluate(async () => {
        twins('dead', 'Deadman');
        const real = window.__delay; let open; const wall = new Promise(r => { open = r; });
        window.__delay = c => (c === 'doctor-directory' ? wall : real(c));
        const t0 = Date.now(); await mergeDuplicateDoctors('dead-1');
        const took = Date.now() - t0, text = said();
        window.__delay = real; open(); await new Promise(r => setTimeout(r, 1200));
        return { took, text, both: !!row('dead-1') && !!row('dead-2'), bin: !!binOf('dead-2'), queued: OUTBOX.length, free: MERGING === '' };
      });
      ok(dead.took < 12800 && /nothing was changed/.test(dead.text) && dead.free, `dead Wi-Fi: it answers within 12 seconds (${dead.took} ms)`, dead);
      ok(dead.both && !dead.bin && !dead.queued, 'and the answers arriving late change nothing', dead);
    }),

    phone(async page => {
      // 8. The signal dies after the changes were sent.
      const sent = await page.evaluate(async () => {
        twins('sent', 'Sentry', {}, { tips: [{ id: 's1', text: 'Moves whole', by: 'Ana', at: 1 }] });
        let open; window.__beforeCommit = () => new Promise(r => { open = r; });
        await mergeDuplicateDoctors('sent-1');
        const text = said(), both = shown('sent').length;
        delete window.__beforeCommit; open();
        await new Promise(r => setTimeout(r, 2500));
        return { text, both, gone: !row('sent-2'), tips: row('sent-1').tips.length, bin: !!binOf('sent-2'), shown: shown('sent') };
      });
      ok(/hasn’t answered yet/.test(sent.text) && sent.both === 2, 'no answer after sending: it says it isn’t sure, not that it failed', sent);
      ok(sent.gone && sent.tips === 1 && sent.bin && sent.shown.join() === 'sent-1', 'when it does go through, it is whole and the list catches up', sent);
    })]);
  } finally {
    await browser.close();
    console.log(`\n${passed} passed, ${failed} failed`);
  }
})();
