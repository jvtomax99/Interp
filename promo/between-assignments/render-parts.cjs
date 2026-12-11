// Renders "Between assignments" in pieces, three at a time, and joins them.
// Same picture and sound as `npm run between:render`, quicker on a machine
// where the picture is drawn by the processor (a cloud session), because each
// piece gets its own browser: 18 minutes on 4 cores. The pieces are kept in
// out/pieces/, so after a change only the stretch it touched is drawn again.
//
//   npm run between:parts                    every piece, full size, to out/between-assignments.mp4
//   npm run between:parts -- --only=7,8      those pieces again; the others are reused
//   npm run between:parts -- --reuse         only the pieces that are not there yet
//   npm run between:parts -- --join          no drawing: the sound laid under the pieces there are
//   npm run between:parts -- --list          print the pieces and stop
//   npm run between:parts -- --scale=0.5     a half-size draft (its pieces are kept apart)
//   npm run between:parts -- --bed=out/bed.wav   a music track under the effects (see fit-bed.py)
//   npm run between:parts -- --bed=out/bed.wav --bed-from=804 --bed-level=0.9
//                                            the track begins at that frame (the music written in
//                                            sound.ts plays before it), at that level
//
// The pieces are cut on the timeline's own beats, so the list follows it when
// a beat moves. A piece drawn before a change to the code is reused as it is:
// --only names the ones a change touched. If a beat moved, draw them all.
const {spawn, execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const out = path.join(root, 'out');
const own = {only: null, reuse: false, join: false, list: false, bed: null, bedFrom: '0', bedLevel: '1', name: null};
const extra = [];
for (const a of process.argv.slice(2)){
  if (a.startsWith('--only=')) own.only = a.slice(7).split(',').map(Number);
  else if (a === '--reuse') own.reuse = true;
  else if (a === '--join') own.join = true;
  else if (a === '--list') own.list = true;
  else if (a.startsWith('--bed=')) own.bed = path.resolve(a.slice(6));
  else if (a.startsWith('--bed-from=')) own.bedFrom = a.slice(11);
  else if (a.startsWith('--bed-level=')) own.bedLevel = a.slice(12);
  else if (a.startsWith('--name=')) own.name = a.slice(7);                // the finished file's name, in out/
  else extra.push(a);
}
const scale = (extra.find((a) => a.startsWith('--scale=')) ?? '--scale=1').slice(8);
const dir = path.join(out, 'pieces', `scale-${scale}`);
fs.mkdirSync(dir, {recursive: true});
const run = (args) => execFileSync('npx', args, {cwd: root, stdio: 'inherit'});

// the beats, read from the timeline itself
const built = esbuild.buildSync({entryPoints: [path.join(root, 'src/between/timeline.ts')], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent'});
const mod = {exports: {}};
new Function('module', 'exports', 'require', built.outputFiles[0].text)(mod, mod.exports, require);
const {T} = mod.exports;

// Where the pieces are cut, what each holds, and what one of its frames cost (seconds, measured 2026-12-11
// with three browsers running in a cloud session). The name in lights is the slow one: its rays are drawn
// 8 times a frame. The numbers only set the order, longest first, so the last piece is not left to run alone.
// The campus pieces need its film (between-assignments/film-campus.cjs) and the body's its data (make-body.cjs).
const cuts = [
  [0, 'the terminal', 0.6], [T.list, 'the list, first two words', 0.35], [T.item[2], 'the list, last two words', 0.4], [T.no, 'through the ring', 1.7],
  [T.tunnel, 'the tunnel', 1.1], [T.title, 'the name', 5.5], [T.title + 78, 'the name falls to sand', 5.5], [T.heart + 44, 'the heart', 1.1],
  [T.burst, 'the burst, and the real heart', 2.5], [T.build, 'the body grows', 3], [T.chart, 'its parts named', 3], [T.explode, 'taken apart, and put back', 3],
  [T.campus, 'the campus, by day', 0.5], [T.campus + 156, 'the campus, by night, and down the drive', 0.7],
  [T.fly, 'the city, first half', 3.1], [T.fly + 104, 'the city, second half', 3.1], [T.wall, 'the wall', 0.7], [T.kal, 'the kaleidoscope', 2.2], [T.black, 'the pager and the end card', 0.1],
];
const pieces = cuts.map(([from, what, cost], i) => {
  const to = (i + 1 < cuts.length ? cuts[i + 1][0] : T.end) - 1;
  return {n: i + 1, from, to, what, work: cost * (to - from + 1), file: path.join(dir, `${String(from).padStart(4, '0')}-${String(to).padStart(4, '0')}.mp4`)};
});
for (const p of pieces) p.draw = own.join ? false : own.only ? own.only.includes(p.n) || !fs.existsSync(p.file) : own.reuse ? !fs.existsSync(p.file) : true;
if (own.list || own.join){
  for (const p of pieces) console.log(`${String(p.n).padStart(2)}  frames ${String(p.from).padStart(4)} to ${String(p.to).padStart(4)}  ${p.what}${fs.existsSync(p.file) ? '' : '   (not drawn yet)'}`);
  if (own.list) process.exit(0);
}

// the sound
run(['esbuild', 'src/between/sound.ts', '--bundle', '--platform=node', '--format=cjs', '--outfile=out/sound.cjs', '--log-level=warning']);
const sound = own.bed ? path.join(out, 'sound-with-bed.wav') : path.join(root, 'public/between/sound.wav');      // the bed's mix is kept out of the project's own files
execFileSync('node', ['out/sound.cjs', sound, '1', ...(own.bed ? [own.bed, own.bedLevel, own.bedFrom] : [])], {cwd: root, stdio: 'inherit'});

// the picture: three at a time, the longest jobs first
const queue = pieces.filter((p) => p.draw).sort((a, b) => b.work - a.work);
const started = Date.now();
const since = () => Math.round((Date.now() - started) / 1000);
if (queue.length) console.log(`drawing ${queue.length} of ${pieces.length} pieces: ${queue.map((p) => p.n).sort((a, b) => a - b).join(', ')}`);
const worker = async () => {
  for (let p = queue.shift(); p; p = queue.shift()){
    const part = p.file.replace(/\.mp4$/, '.part.mp4'), at = Date.now();
    await new Promise((done, fail) => {
      const child = spawn('npx', ['remotion', 'render', 'BetweenAssignments', part, `--frames=${p.from}-${p.to}`, '--muted', '--log=error', ...extra], {cwd: root, stdio: 'inherit'});
      child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`piece ${p.n} (frames ${p.from} to ${p.to}) failed`))));
    });
    fs.renameSync(part, p.file);              // a piece is only ever there whole
    console.log(`piece ${p.n}, ${p.what}: ${Math.round((Date.now() - at) / 1000)} s (${((Date.now() - at) / 1000 / (p.to - p.from + 1)).toFixed(2)} s a frame); ${since()} s in`);
  }
};
Promise.all([worker(), worker(), worker()]).then(() => {
  const missing = pieces.filter((p) => !fs.existsSync(p.file));
  if (missing.length) throw new Error(`not drawn yet: pieces ${missing.map((p) => p.n).join(', ')}. Run without --join.`);
  // join the pieces as they are (no second encode of the picture) and lay the sound under them
  const list = path.join(dir, 'pieces.txt');
  fs.writeFileSync(list, pieces.map((p) => `file '${p.file}'\n`).join(''));
  const final = path.join(out, own.name ?? (scale === '1' ? 'between-assignments.mp4' : `between-assignments-${scale}.mp4`));
  run(['remotion', 'ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', sound, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', final]);
  fs.unlinkSync(list);
  console.log(`${final}: done in ${since()} s`);
}).catch((e) => { console.error(e.message); process.exit(1); });
