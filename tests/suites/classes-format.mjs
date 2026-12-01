// Classes, the format (docs/features/classes.md, "The class format"), no
// browser: every class named in classes/list.json is a whole folder. Each
// slide has its picture and its narration clip on disk, its English and
// Spanish text, and the words its clip says; the vocabulary and the
// self-check are whole and bilingual; nothing in the folder is left unused;
// a class stays light enough for a phone on hospital Wi-Fi; and nothing in
// it looks like patient information.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ok = (c, m, d) => { console.log((c ? '  PASS ' : '  FAIL ') + m + (!c && d !== undefined ? ' ' + JSON.stringify(d).slice(0, 600) : '')); if (!c) process.exitCode = 1; };
const both = o => !!o && typeof o.en === 'string' && o.en.trim() !== '' && typeof o.es === 'string' && o.es.trim() !== '';

const DIR = path.join(ROOT, 'classes');
const list = JSON.parse(readFileSync(path.join(DIR, 'list.json'), 'utf8'));
ok(Array.isArray(list) && list.length > 0 && list.every(id => typeof id === 'string' && /^[a-z0-9-]+$/.test(id)), 'list.json names the classes by folder', list);
ok(new Set(list).size === list.length, 'no class is listed twice', list);
const folders = readdirSync(DIR).filter(f => statSync(path.join(DIR, f)).isDirectory());
ok(folders.every(f => list.includes(f)), 'every class folder is in the list (a folder left out never shows)', folders.filter(f => !list.includes(f)));

// Words that would only be there about a real person. A class is about a
// topic, never a patient (AGENTS.md, "Not building").
const PATIENT = /\b(MRN|medical record (number|no)|DOB|date of birth|room \d+|bed \d+)\b|\b(Mr|Mrs|Ms)\. [A-Z]/i;

for (const id of list) {
  const cdir = path.join(DIR, id);
  const file = path.join(cdir, 'class.json');
  if (!existsSync(file)) { ok(false, `${id}: class.json is there`); continue; }
  const raw = readFileSync(file, 'utf8');
  const c = JSON.parse(raw);
  ok(c.format === 1 && c.id === id, `${id}: format 1, its id is its folder`, { format: c.format, id: c.id });
  ok(both(c.title) && both(c.summary), `${id}: title and summary in English and Spanish`);
  ok(typeof c.domain === 'string' && c.domain !== '', `${id}: names the glossary domain its words join`, c.domain);
  // The one-time glossary update finds the domain by its id, never its name:
  // the name is editable ("Cardiac" is "Heart Failure & Cardiac" in the app).
  ok(typeof c.domainId === 'string' && /^[a-z0-9-]+$/.test(c.domainId), `${id}: gives that domain's id`, c.domainId);
  ok(c.checked === null || (c.checked && c.checked.by && /^\d{4}-\d\d-\d\d$/.test(c.checked.date)),
    `${id}: checked is empty (shown as unchecked) or says who checked it and when`, c.checked);
  ok(Array.isArray(c.slideShape) && c.slideShape.length === 2, `${id}: slide shape given`, c.slideShape);

  const slides = c.slides || [];
  ok(slides.length > 0, `${id}: has slides`, slides.length);
  ok(new Set(slides.map(s => s.id)).size === slides.length, `${id}: slide ids are unique`);
  const used = new Set(['class.json']);
  const bad = { picture: [], audio: [], note: [], seconds: [], title: [], text: [], say: [], words: [] };
  slides.forEach((s, i) => {
    const n = `${String(i + 1).padStart(2, '0')}-${s.id}`;
    if (s.picture !== `slides/${n}.webp` || !existsSync(path.join(cdir, s.picture))) bad.picture.push(n);
    const m = /^audio\/([a-z0-9-]+)\.([0-9a-f]{8})\.mp3$/.exec(s.audio || '');
    if (!m || m[1] !== s.id || !existsSync(path.join(cdir, s.audio))) bad.audio.push(n);
    if (!(s.seconds > 1)) bad.seconds.push(n);
    if (!both(s.title)) bad.title.push(n);
    if (!Array.isArray(s.text) || !s.text.every(t => t && (both(t) || (both(t.head) && (t.en === undefined || both(t)))))) bad.text.push(n);
    else if (!s.text.length && !(s.words || []).length) bad.text.push(n + ' (nothing to read)');
    if (s.note !== undefined && !both(s.note)) bad.note.push(n);
    if (!both(s.say)) bad.say.push(n);
    if (s.words && !s.words.every(w => Array.isArray(w) && w.length === 2 && w[0] && w[1])) bad.words.push(n);
    used.add(s.picture); used.add(s.audio);
  });
  for (const [k, v] of Object.entries(bad)) ok(v.length === 0, `${id}: every slide has its ${k}`, v);

  // The clip's name carries a hash of what it says (tests/tools/class-narration.py),
  // so words changed after recording show up here as a clip that no longer matches.
  if (c.voices) {
    const stale = slides.filter(s => s.audio && both(s.say) && !s.audio.includes('.' + createHash('sha1').update(pyJson(c.voices, s)).digest('hex').slice(0, 8) + '.')).map(s => s.id);
    ok(stale.length === 0, `${id}: every clip says the slide's current words (else re-run tests/tools/class-narration.py ${id})`, stale);
  } else ok(false, `${id}: says which voices read it`);

  const vocab = c.vocabulary || [];
  ok(vocab.length > 0 && vocab.every(v => v && v.en && v.es), `${id}: vocabulary, each word with its Spanish`, vocab.filter(v => !(v.en && v.es)));
  const vk = vocab.map(v => String(v && v.en || '').toLowerCase().trim());
  ok(new Set(vk).size === vk.length, `${id}: no word twice in the vocabulary`, vk.filter((k, i) => vk.indexOf(k) !== i));
  const qs = c.selfCheck || [];
  ok(qs.length > 0 && qs.every(q => q && both(q.q) && both(q.a)), `${id}: self-check, each question and answer in both languages`, qs.length);

  const files = [];
  const walk = d => readdirSync(d).forEach(f => { const p = path.join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(path.relative(cdir, p)); });
  walk(cdir);
  ok(files.every(f => used.has(f)), `${id}: nothing in the folder is left unused`, files.filter(f => !used.has(f)));
  const size = f => statSync(path.join(cdir, f)).size;
  const bigPics = slides.filter(s => existsSync(path.join(cdir, s.picture)) && size(s.picture) > 450e3).map(s => s.id);
  ok(bigPics.length === 0, `${id}: each slide picture under 450 KB`, bigPics);
  const total = files.reduce((t, f) => t + size(f), 0);
  ok(total < 20e6, `${id}: the whole class under 20 MB (${(total / 1e6).toFixed(1)} MB)`, total);
  ok(!PATIENT.test(raw), `${id}: nothing that looks like patient information`, (raw.match(PATIENT) || [])[0]);
}

// Python's json.dumps([...], ensure_ascii=False, sort_keys=True), as the
// recording tool hashes it (it writes a whole number like 1.0 as 1, as here).
function pyJson(voices, s) {
  const enc = v => {
    if (v === null) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(enc).join(', ') + ']';
    return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ': ' + enc(v[k])).join(', ') + '}';
  };
  return enc([voices, s.say.en, s.say.es, !!s.spanishFirst]);
}
