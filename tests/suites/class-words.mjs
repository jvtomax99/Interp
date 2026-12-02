// Classes step 3, the class's words into the team glossary
// (docs/features/classes.md, "The words"), no browser. Runs the one-time
// update in features/classes.js against a fake database: it adds the right
// words to the class's domain, skips the everyday ones and any word already
// anywhere in the glossary (capitals, accents and brackets ignored), sets its
// flag in the same batch, adds nothing on a second run, writes no doubles
// when two phones run it at once, does nothing offline, and leaves the
// glossary alone when the domain is missing or the save fails.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (!c && d !== undefined ? ' ' + JSON.stringify(d).slice(0, 600) : '')); if (!c) process.exitCode = 1; };

const CLASS = JSON.parse(readFileSync(path.join(ROOT, 'classes', 'lvad', 'class.json'), 'utf8'));
const SRC = readFileSync(path.join(ROOT, 'features', 'classes.js'), 'utf8');

// A tiny Firestore: collections of documents, get(), batch() that applies
// everything at commit or nothing.
function fakeDb(seed, opts = {}) {
  const store = { terms: new Map(), 'terminology-meta': new Map() };
  (seed.terms || []).forEach(t => store.terms.set(t.id, { ...t }));
  if (seed.flags) store['terminology-meta'].set('migrations', { ...seed.flags });
  const snapOf = (col, id) => ({ exists: store[col].has(id), data: () => store[col].get(id) });
  const ref = (col, id) => ({ col, id, get: async () => snapOf(col, id) });
  const db = {
    store, commits: 0,
    collection: col => ({
      doc: id => ref(col, id),
      get: async () => ({ docs: [...store[col].entries()].map(([id, d]) => ({ id, data: () => d })) }),
    }),
    batch: () => {
      const ops = [];
      return {
        set: (r, data, o) => ops.push({ r, data, merge: !!(o && o.merge) }),
        commit: async () => {
          if (opts.failCommit) throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
          ops.forEach(({ r, data, merge }) => store[r.col].set(r.id, merge ? { ...(store[r.col].get(r.id) || {}), ...data } : { ...data }));
          db.commits++;
        },
      };
    },
  };
  return db;
}

function load(db, { online = true, categories } = {}) {
  const ctx = {
    console: { log() {}, info() {}, warn() {} },
    db, navigator: { onLine: online },
    DATA: { categories: categories || [{ id: 'cardiac', name: 'Heart Failure & Cardiac', terms: [] }, { id: 'neuro', name: 'Neurology', terms: [] }] },
    fetch: async url => ({ ok: url === 'classes/lvad/class.json', json: async () => JSON.parse(JSON.stringify(CLASS)) }),
    timeAgoLabel: () => 'Dec 1',
    stripUndefined: v => JSON.parse(JSON.stringify(v)),
    localStorage: { getItem: () => null, setItem() {} },
    document: { addEventListener() {} }, window: { addEventListener() {} },
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return ctx;
}

const wanted = CLASS.vocabulary.filter(v => v.glossary !== false);
const everyday = CLASS.vocabulary.filter(v => v.glossary === false).map(v => v.en);

// 1. An empty glossary: every glossary word goes in, once, with its flag.
{
  const db = fakeDb({});
  const ctx = load(db);
  await ctx.migrateClassWords();
  const added = [...db.store.terms.values()];
  ok(added.length === wanted.length, `empty glossary: all ${wanted.length} glossary words added (${CLASS.vocabulary.length} less ${everyday.length} everyday ones)`, added.length);
  ok(added.every(t => t.categoryId === 'cardiac'), 'every word goes to the class\'s domain, found by its id');
  ok(!added.some(t => everyday.includes(t.en)), 'no everyday word (glossary: false) in the glossary');
  ok(added.every(t => t.id.startsWith('class-lvad-') && t.fromClass === 'lvad'), 'each word has a fixed id and says which class it came from');
  ok(added.every(t => /Not yet checked by a clinician/.test(t.source)), 'each word says it is not checked yet');
  ok(added.every(t => t.es && t.es[0] === t.es[0].toUpperCase()), 'Spanish starts with a capital, as the glossary does');
  const lvad = added.find(t => t.en.startsWith('Left ventricular'));
  ok(lvad && lvad.def && lvad.notes, 'a spreadsheet word keeps its definition and its note', lvad);
  ok(db.store['terminology-meta'].get('migrations')?.classWordsLvad === true, 'the flag is set');
  ok(db.commits === 1, 'words and flag in one batch', db.commits);

  // 2. A second launch: the flag stops it before anything is read or written.
  await ctx.migrateClassWords();
  ok(db.commits === 1 && db.store.terms.size === wanted.length, 'a second run adds nothing');
}

// 3. Words already in the glossary, in any domain, any spelling.
{
  const seed = [
    { id: 'a', categoryId: 'cardiac', en: 'LEFT VENTRICULAR ASSIST DEVICE (LVAD)', es: 'x' },   // the spreadsheet import, shouted
    { id: 'b', categoryId: 'neuro', en: 'Stroke', es: 'x' },                                        // another domain
    { id: 'c', categoryId: 'neuro', en: 'MRI', es: 'x' },                                           // the initials alone
    { id: 'd', categoryId: 'neuro', en: 'Döppler blood pressure', es: 'x' },                       // an accent
    { id: 'e', categoryId: 'cardiac', en: 'Anticoagulant', es: 'x' },                               // without its brackets
    { id: 'f', categoryId: 'cardiac', en: 'Blood thinner', es: 'x' },                               // a synonym is a different entry
    { id: 'g', categoryId: 'cardiac', en: 'LVAD', es: 'x' },                                        // must not swallow "Pump (LVAD)"
  ];
  const db = fakeDb({ terms: seed });
  await load(db).migrateClassWords();
  ok(JSON.stringify(db.store['terminology-meta'].get('migrations')?.classWordsLvadSkipped || []).includes('Stroke'), 'what it skipped is kept beside the flag');
  const added = [...db.store.terms.values()].filter(t => t.fromClass);
  const has = en => added.some(t => t.en === en);
  ok(!has('Left ventricular assist device (LVAD)'), 'skips a word already there in other capitals');
  ok(!has('Stroke'), 'skips a word already in another domain');
  ok(!has('Magnetic resonance imaging (MRI)'), 'skips "Magnetic resonance imaging (MRI)" when "MRI" is there');
  ok(!has('Doppler blood pressure'), 'skips a word already there with an accent');
  ok(!has('Anticoagulant (blood thinner)'), 'skips "Anticoagulant (blood thinner)" when "Anticoagulant" is there');
  ok(has('Pump (LVAD)') && has('Shower kit (LVAD)'), '"Pump (LVAD)" and "Shower kit (LVAD)" are not the word LVAD');
  ok(added.length === wanted.length - 5, `adds the other ${wanted.length - 5}`, added.length);
  ok(db.store.terms.get('a').en === 'LEFT VENTRICULAR ASSIST DEVICE (LVAD)', 'never changes a word that was already there');
}

// 3b. Lookalikes that are other words stay out of the way; true variants match.
{
  const seed = [
    { id: 'p1', categoryId: 'neuro', en: 'Protease inhibitor (PI)', es: 'x' },   // other PI, other domain
    { id: 'p2', categoryId: 'neuro', en: 'Pump (insulin)', es: 'x' },            // other pump, other domain
    { id: 'p3', categoryId: 'neuro', en: 'MAP (muscle action potential)', es: 'x' },
    { id: 'p4', categoryId: 'neuro', en: 'Stroke / CVA', es: 'x' },              // a slash: either side
    { id: 'p5', categoryId: 'cardiac', en: 'Pump', es: 'x' },                    // the pump, in Cardiac itself
    { id: 'p6', categoryId: 'neuro', en: 'INR (international normalized ratio)', es: 'x' },   // brackets the other way round
  ];
  const db = fakeDb({ terms: seed });
  await load(db).migrateClassWords();
  const added = [...db.store.terms.values()].filter(t => t.fromClass).map(t => t.en);
  ok(added.includes('Pulsatility index (PI)'), '"Protease inhibitor (PI)" doesn\'t stop "Pulsatility index (PI)"');
  ok(added.includes('Mean arterial pressure (MAP)'), 'another MAP doesn\'t stop "Mean arterial pressure (MAP)"');
  ok(!added.includes('Stroke'), '"Stroke / CVA" counts as Stroke');
  ok(!added.includes('Pump (LVAD)'), '"Pump" in Cardiac counts as "Pump (LVAD)"');
  ok(!added.includes('International normalized ratio (INR)'), '"INR (international normalized ratio)" counts as "International normalized ratio (INR)"');
  const db2 = fakeDb({ terms: [seed[1]] });
  await load(db2).migrateClassWords();
  ok([...db2.store.terms.values()].some(t => t.en === 'Pump (LVAD)'), 'a pump in another domain doesn\'t stop "Pump (LVAD)"');
}

// 4. Two phones at once: both read "not done", both write; still no doubles.
{
  const db = fakeDb({});
  await Promise.all([load(db).migrateClassWords(), load(db).migrateClassWords()]);
  ok(db.store.terms.size === wanted.length, 'two phones at once write the same documents, no doubles', db.store.terms.size);
}

// 5. Offline, no domain, a failed save: nothing written, flag not set.
{
  const db = fakeDb({});
  await load(db, { online: false }).migrateClassWords();
  ok(db.store.terms.size === 0 && !db.store['terminology-meta'].has('migrations'), 'offline: does nothing, tries again next launch');

  const db2 = fakeDb({});
  await load(db2, { categories: [{ id: 'neuro', name: 'Neurology', terms: [] }] }).migrateClassWords();
  ok(db2.store.terms.size === 0 && !db2.store['terminology-meta'].has('migrations'), 'no such domain: nothing written, flag not set');

  const db3 = fakeDb({}, { failCommit: true });
  let threw = false;
  try { await load(db3).migrateClassWords(); } catch (e) { threw = true; }
  ok(!threw, 'a failed save never throws into loadData (whose catch would swap in the starter glossary)');
  ok(db3.store.terms.size === 0 && !db3.store['terminology-meta'].has('migrations'), 'a failed save: all or nothing, flag not set');
}

// 6. Wired where the rules say: awaited in loadData after the first paint.
{
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const body = html.slice(html.indexOf('async function loadData(){'), html.indexOf('/* ---------- Slang domains ---------- */'));
  const at = body.indexOf('await migrateClassWords();');   // behind a typeof guard
  ok(at > body.indexOf('await hubAuthReady;') && at > body.indexOf('startTermsListener();'), 'loadData awaits it after the sign-in and the first paint');
}
