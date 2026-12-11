// Packs the app's 3D Body for the video: every piece of BodyParts3D 4.0 that the
// 3D Body tool shows (atlas/models/), in one file the video's shaders can draw.
//
//   node between-assignments/make-body.cjs          writes public/between/body.bin and body.json
//
// Both are made, not kept (.gitignore): the anatomy is already in the repo under
// atlas/models/. The data is BodyParts3D, (c) The Database Center for Life Science,
// CC BY 4.0; the video credits it on screen (atlas/ATTRIBUTION.md).
//
// body.bin: for each corner 12 bytes (x, y, z as 0..65535 across the body's box,
// the number of its piece, then its facing as three signed bytes and a spare),
// then every triangle as three 32-bit corner numbers. The heart's pieces come
// first, then the rest in the order of SYSTEMS below, so the heart and each
// system are one run of triangles each.
// body.json: the box, the heart's run and each system's, each piece (system,
// where its triangles start and how many, its middle and size, whether it is
// part of the heart, and its outermost corner) and the 30 structures the Hub has
// a checked Spanish name for (atlas/hub-catalogue.json) with the middle of each,
// so a label can point at it.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const repo = path.join(__dirname, '..', '..');
const atlas = path.join(repo, 'atlas');
const outDir = path.join(__dirname, '..', 'public', 'between');

const SYSTEMS = ['cardiac', 'arterial', 'venous', 'skeletal', 'respiratory', 'digestive', 'urinary', 'endocrine', 'lymphatic', 'nervous', 'sensory', 'connective', 'muscular', 'integumentary', 'reproductive'];

const manifest = JSON.parse(fs.readFileSync(path.join(atlas, 'models', 'atlas.json'), 'utf8'));
const catalogue = JSON.parse(fs.readFileSync(path.join(atlas, 'hub-catalogue.json'), 'utf8'));
const chunks = manifest.chunks.map((c) => zlib.gunzipSync(fs.readFileSync(path.join(atlas, c.gzip))));
const unknown = [...new Set(manifest.parts.map((p) => p.system))].filter((s) => !SYSTEMS.includes(s));
if (unknown.length) throw new Error('a body system this script does not know: ' + unknown.join(', '));

// the pieces of a structure, by the concept numbers BodyParts3D and the catalogue share
const concept = new Map(manifest.concepts.map((c) => [c.id, c.elements]));
const idsOf = (id) => [...new Set([...(concept.get(id) || []), ...manifest.parts.filter((p) => p.conceptId === id).map((p) => p.id)])];
const HEART = 'FMA7088';
const inHeart = new Set(idsOf(HEART));
const rank = (p) => (inHeart.has(p.id) ? -1 : SYSTEMS.indexOf(p.system));
const parts = manifest.parts.slice().sort((a, b) => rank(a) - rank(b));
const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
for (const p of parts) for (let k = 0; k < 3; k++){ lo[k] = Math.min(lo[k], p.bounds[0][k]); hi[k] = Math.max(hi[k], p.bounds[1][k]); }
const verts = parts.reduce((n, p) => n + p.vertexCount, 0), idx = parts.reduce((n, p) => n + p.indexCount, 0);
if (parts.length > 65535) throw new Error('more pieces than a 16-bit number holds');

const corner = Buffer.alloc(verts * 12), tri = Buffer.alloc(idx * 4);
const byId = new Map(), meta = [];
let v0 = 0, i0 = 0;
parts.forEach((p, n) => {
  const b = chunks[p.chunk];
  const c = [0, 0, 0];
  let tip = [0, 0, 0], reach = -1;
  for (let i = 0; i < p.vertexCount; i++){
    const at = (v0 + i) * 12;
    const side = Math.abs(b.readFloatLE(p.positions + i * 12));
    if (side > reach){ reach = side; tip = [0, 1, 2].map((k) => b.readFloatLE(p.positions + i * 12 + k * 4)); }
    for (let k = 0; k < 3; k++){
      const x = b.readFloatLE(p.positions + i * 12 + k * 4);
      c[k] += x;
      corner.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(((x - lo[k]) / (hi[k] - lo[k])) * 65535))), at + k * 2);
      corner.writeInt8(Math.max(-127, Math.min(127, Math.round(b.readInt16LE(p.normals + i * 6 + k * 2) / 258))), at + 8 + k);
    }
    corner.writeUInt16LE(n, at + 6);
  }
  for (let i = 0; i < p.indexCount; i++){
    const j = b.readUInt32LE(p.indices + i * 4);
    if (j >= p.vertexCount) throw new Error(`piece ${p.id}: a triangle points past its own corners`);
    tri.writeUInt32LE(v0 + j, (i0 + i) * 4);
  }
  const mid = c.map((x) => x / p.vertexCount);
  const size = Math.hypot(...p.bounds[1].map((x, k) => x - p.bounds[0][k])) / 2;
  byId.set(p.id, n);
  meta.push({id: p.id, name: p.name, system: SYSTEMS.indexOf(p.system), first: i0, count: p.indexCount, mid: mid.map((x) => +x.toFixed(5)), size: +size.toFixed(5), heart: inHeart.has(p.id) ? 1 : 0, tip: tip.map((x) => +x.toFixed(5))});
  v0 += p.vertexCount; i0 += p.indexCount;
});

const piecesOf = (id) => idsOf(id).filter((e) => byId.has(e)).map((e) => byId.get(e));
const middle = (list) => {
  // weighted by how many triangles each piece has, so a structure's middle is where most of it is
  const c = [0, 0, 0]; let w = 0;
  for (const n of list){ const m = meta[n]; for (let k = 0; k < 3; k++) c[k] += m.mid[k] * m.count; w += m.count; }
  return c.map((x) => +(x / w).toFixed(5));
};
const structures = catalogue.structures.map((s) => {
  const sides = (s.sides || []).map((x) => ({side: x.side, en: x.en, es: x.es, pieces: piecesOf(x.id)})).filter((x) => x.pieces.length);
  const pieces = [...new Set([...piecesOf(s.id), ...sides.flatMap((x) => x.pieces)])];
  if (!pieces.length) throw new Error(`no piece of the body for ${s.en} (${s.id})`);
  return {id: s.id, en: s.en, es: s.es, at: middle(pieces), pieces, sides: sides.map((x) => ({side: x.side, en: x.en, es: x.es, at: middle(x.pieces)}))};
});

// the heart's run, then each system's (the heart's own pieces left out of theirs)
const run = (mine) => ({first: mine.length ? mine[0].first : 0, count: mine.reduce((n, m) => n + m.count, 0), pieces: mine.length});
const heart = run(meta.filter((m) => m.heart));
const systems = SYSTEMS.map((name, k) => ({name, ...run(meta.filter((m) => m.system === k && !m.heart))}));

fs.mkdirSync(outDir, {recursive: true});
fs.writeFileSync(path.join(outDir, 'body.bin'), Buffer.concat([corner, tri]));
fs.writeFileSync(path.join(outDir, 'body.json'), JSON.stringify({
  source: 'BodyParts3D 4.0, (c) The Database Center for Life Science, CC BY 4.0', corners: verts, triangles: idx / 3, lo, hi, heart, systems,
  pieces: meta.map((m) => [m.system, m.first, m.count, ...m.mid, m.size, m.heart, ...m.tip]), names: meta.map((m) => m.name), structures,
}));
console.log(`body.bin: ${parts.length} pieces, ${verts} corners, ${idx / 3} triangles, ${((verts * 12 + idx * 4) / 1e6).toFixed(1)} MB`);
console.log(systems.map((s) => `${s.name} ${s.pieces}`).join(', '));
console.log(`heart: ${heart.pieces} pieces, ${heart.count / 3} triangles; named in Spanish: ${structures.length} structures`);
