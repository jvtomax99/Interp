#!/usr/bin/env node
/* Records the Dichos lines with natural voices (ElevenLabs), once, into
 * dichos/audio/. Each entry gets two clips, the saying itself and its clinic
 * line (`heard`), each named <id>.<hash of its words>.mp3: a line whose words
 * change gets a new name, so no copy saved on a phone can say old words
 * (features/dichos.js computes the same hash, `dcHash`). Spanish (Patients
 * say) is read by Sarah, a neutral Mexican voice; English (Doctors say) by
 * Cody, a calm US voice: Jose picked both by ear from samples on 2026-11-30.
 *
 * dichos/audio/voices.json records which text each clip says, saved after
 * every clip so a stopped run loses nothing paid for. A clip already there is
 * skipped, so after editing dichos/list.js only the changed lines are
 * recorded again (and cost credits again); clips no line says any more are
 * removed. The dichos suite fails while any line has no clip.
 *
 *   node tests/tools/dichos-voices.cjs          record what is missing or changed
 *   node tests/tools/dichos-voices.cjs --dry    list it and count characters only
 *
 * Needs a connection to api.elevenlabs.io with a key (a cloud session's
 * proxy adds it, run with NODE_USE_ENV_PROXY=1; elsewhere set
 * ELEVENLABS_API_KEY). Never commit a key. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'dichos', 'audio');
const MANIFEST = path.join(OUT, 'voices.json');
const VOICES = {
  es: { id: 'KcKliqgJtBRggPgEeSop', name: 'Sarah Ishtar (ElevenLabs voice library)' },
  en: { id: 't0ES0NNCGSEHxmzC9j9v', name: 'Cody (ElevenLabs voice library)' },
};
const MODEL = 'eleven_multilingual_v2';
const FORMAT = 'mp3_44100_64';

// FNV-1a over the UTF-16 code units, 8 hex digits: the same as dcHash.
function hash(t){
  let h = 0x811c9dc5;
  for(let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
const name = (id, text) => `${id}.${hash(text)}.mp3`;

// The same list the app reads.
function loadLists(){
  const src = fs.readFileSync(path.join(ROOT, 'dichos', 'list.js'), 'utf8');
  return new Function(src + '\nreturn { DICHOS, DOCTOR_IDIOMS };')();
}

// Every clip the app can ask for: file name, language, text.
function clips(){
  const { DICHOS, DOCTOR_IDIOMS } = loadLists();
  const out = [];
  for(const d of DICHOS){
    out.push({ file: name(d.id, d.es), lang: 'es', text: d.es });
    out.push({ file: name(d.id, d.heard), lang: 'es', text: d.heard });
  }
  for(const d of DOCTOR_IDIOMS){
    out.push({ file: name(d.id, d.en), lang: 'en', text: d.en });
    out.push({ file: name(d.id, d.heard), lang: 'en', text: d.heard });
  }
  return out;
}

async function record(c){
  const v = VOICES[c.lang];
  const headers = { 'Content-Type': 'application/json' };
  if(process.env.ELEVENLABS_API_KEY) headers['xi-api-key'] = process.env.ELEVENLABS_API_KEY;
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.id}?output_format=${FORMAT}`, {
    method: 'POST', headers,
    body: JSON.stringify({ text: c.text, model_id: MODEL, language_code: c.lang }),
  });
  if(!res.ok) throw new Error(`${c.file}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if(buf.length < 2000) throw new Error(`${c.file}: only ${buf.length} bytes came back`);
  fs.writeFileSync(path.join(OUT, c.file), buf);
  return buf.length;
}

async function main(){
  const dry = process.argv.includes('--dry');
  fs.mkdirSync(OUT, { recursive: true });
  const old = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { clips: {} };
  const all = clips();
  const todo = all.filter(c => {
    const was = old.clips && old.clips[c.file];
    return !(was && was.text === c.text && was.voice === VOICES[c.lang].id && fs.existsSync(path.join(OUT, c.file)));
  });
  const chars = todo.reduce((n, c) => n + c.text.length, 0);
  console.log(`${all.length} clips, ${todo.length} to record, ${chars} characters.`);
  if(dry){ todo.forEach(c => console.log(`  ${c.file}  ${c.text}`)); return; }

  const manifest = { model: MODEL, format: FORMAT, voices: VOICES, clips: {} };
  for(const c of all){
    const was = old.clips && old.clips[c.file];
    if(was && !todo.includes(c)) manifest.clips[c.file] = was;
  }
  const save = () => {
    const sorted = {};
    Object.keys(manifest.clips).sort().forEach(k => { sorted[k] = manifest.clips[k]; });
    fs.writeFileSync(MANIFEST, JSON.stringify({ ...manifest, clips: sorted }, null, 2) + '\n');
  };
  let failed = 0;
  for(const c of todo){
    try{
      const bytes = await record(c);
      manifest.clips[c.file] = { lang: c.lang, voice: VOICES[c.lang].id, text: c.text };
      save();
      console.log(`  ok  ${c.file}  ${Math.round(bytes / 1024)} KB`);
    }catch(e){ failed++; console.log(`  FAILED  ${e.message}`); }
  }
  // Clips no line says any more (an edited or removed entry) go, files and all.
  const keep = new Set(all.map(c => c.file));
  for(const f of fs.readdirSync(OUT)) if(f.endsWith('.mp3') && !keep.has(f)){ fs.unlinkSync(path.join(OUT, f)); console.log(`  removed  ${f}`); }
  save();
  if(failed){ console.log(`${failed} failed: run again to retry only those.`); process.exit(1); }
}
main().catch(e => { console.error(e); process.exit(1); });
