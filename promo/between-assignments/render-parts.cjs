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
//   npm run between:parts -- --bed=out/bed.wav --bed-from=544 --bed-level=0.9
//                                            the track begins at that frame (the music written in
//                                            sound.ts plays before it), at that level
//   npm run between:parts -- --cut=60 --bed=out/music/bed67.wav --bed-from=544 --borrow
//                                            the 60-second cut (the timeline's SHORT), to
//                                            out/between-assignments-60.mp4. Its pieces are kept apart
//                                            from the long cut's. --borrow takes its opening and its
//                                            ending from the long cut's pieces instead of drawing them
//                                            (they are the same frames), if the long cut has been drawn
//                                            at that size. It has no music of its own after "No."
//                                            (sound.ts says why), so give it a bed.
//   npm run between:parts -- ... --sfx=out/sfx   the sound effects made by a model in place of
//                                            the coded ones, where that folder has them (sound.ts,
//                                            "made sounds"; between-assignments/sfx.py makes the folder)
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
const own = {only: null, reuse: false, join: false, list: false, bed: null, bedFrom: '0', bedLevel: '1', name: null, short: false, borrow: false, sfx: null};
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
  else if (a === '--cut=60') own.short = true;
  else if (a === '--borrow') own.borrow = true;
  else if (a.startsWith('--sfx=')) own.sfx = path.resolve(a.slice(6));
  else extra.push(a);
}
const scale = (extra.find((a) => a.startsWith('--scale=')) ?? '--scale=1').slice(8);
const longDir = path.join(out, 'pieces', `scale-${scale}`);
const dir = own.short ? path.join(out, 'pieces', `short-scale-${scale}`) : longDir;
fs.mkdirSync(dir, {recursive: true});
const run = (args) => execFileSync('npx', args, {cwd: root, stdio: 'inherit'});

// the beats, read from the timeline itself
const built = esbuild.buildSync({entryPoints: [path.join(root, 'src/between/timeline.ts')], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent'});
const mod = {exports: {}};
new Function('module', 'exports', 'require', built.outputFiles[0].text)(mod, mod.exports, require);
const {T, SHORT, FLASH} = mod.exports;
const o = (f) => Math.round(SHORT.own(f));                      // where a moment of the long cut falls in the 60-second one

// Where the pieces are cut, what each holds, and what one of its frames cost (seconds, measured 2026-12-11
// with three browsers running in a cloud session). The name in lights is the slow one: its rays are drawn
// 8 times a frame. The numbers only set the order, longest first, so the last piece is not left to run alone.
// The campus pieces need its film (between-assignments/film-campus.cjs), the body's its data (make-body.cjs), and
// Dr. Smiley's and his brain's the film and the art that between-assignments/film-brain.cjs makes.
const cuts = own.short ? [
  [0, 'the flash-forward', 2.5], [FLASH, 'the title', 0.4], [SHORT.tease, 'the terminal', 0.6], [o(T.list), 'the list, first two words', 0.35], [o(T.item[2]), 'the list, last two words', 0.4], [o(T.no), 'through the ring', 1.7],
  [o(T.tunnel), 'the tunnel', 1.1], [o(T.title), 'the name', 5.5], [o(T.sweep), 'the sand and the heart', 3.3], [o(T.burst), 'the burst', 2.5],
  [o(T.build), 'the body grows', 3], [o(T.chart), 'its parts named', 3], [o(T.face), 'Dr. Smiley', 1.6], [o(T.brain), 'his brain', 0.6], [o(T.campus), 'the campus', 0.6], [o(T.fly), 'the city', 3.1], [o(T.wall), 'the wall', 0.7],
  [o(T.kal), 'the kaleidoscope', 2.2], [o(T.black), 'the pager, the end card and the name', 0.1],
] : [
  [0, 'the terminal', 0.6], [T.list, 'the list, first two words', 0.35], [T.item[2], 'the list, last two words', 0.4], [T.no, 'through the ring', 1.7],
  [T.tunnel, 'the tunnel', 1.1], [T.title, 'the name', 5.5], [T.title + 78, 'the name falls to sand', 5.5], [T.heart + 44, 'the heart', 1.1],
  [T.burst, 'the burst, and the real heart', 2.5], [T.build, 'the body grows', 3], [T.chart, 'its parts named', 3], [T.explode, 'taken apart, and put back', 3],
  [T.face, 'Dr. Smiley', 1.6], [T.brain, 'his brain', 0.6], [T.campus, 'the campus, by day', 0.5], [T.campus + 104, 'the campus, by night, and down the drive', 0.7],
  [T.fly, 'the city, first half', 3.1], [T.fly + 104, 'the city, second half', 3.1], [T.wall, 'the wall', 0.7], [T.kal, 'the kaleidoscope', 2.2], [T.black, 'the pager and the end card', 0.1],
];
const named = (folder, from, to) => path.join(folder, `${String(from).padStart(4, '0')}-${String(to).padStart(4, '0')}.mp4`);
const pieces = cuts.map(([from, what, cost], i) => {
  const to = (i + 1 < cuts.length ? cuts[i + 1][0] : own.short ? SHORT.frames : T.end) - 1;
  return {n: i + 1, from, to, what, work: cost * (to - from + 1), file: named(dir, from, to)};
});
if (own.short && own.borrow){
  // The 60-second cut's opening (up to "No.") and its ending (from the cut to black) are the long cut's frames, lines
  // and clock, one for one: where the long cut's piece of the same frames has been drawn, it is used as it is.
  // (Whatever stood in its place goes, so the piece is always the long cut's as it is now. --only still draws a piece it names.)
  for (const p of pieces){
    const a = SHORT.long(p.from), b = SHORT.long(p.to);
    if (!(p.to < o(T.no) || p.from >= o(T.black)) || p.from < SHORT.tease || b - a !== p.to - p.from) continue;
    const twin = named(longDir, a, b);
    if (!fs.existsSync(twin)) continue;
    fs.rmSync(p.file, {force: true}); fs.linkSync(twin, p.file); p.borrowed = true;
    console.log(`piece ${p.n}, ${p.what}: the long cut's (${path.basename(twin)})`);
  }
}
for (const p of pieces) p.draw = own.join ? false : own.only ? own.only.includes(p.n) || !fs.existsSync(p.file) : own.reuse || p.borrowed ? !fs.existsSync(p.file) : true;
if (own.list || own.join){
  for (const p of pieces) console.log(`${String(p.n).padStart(2)}  frames ${String(p.from).padStart(4)} to ${String(p.to).padStart(4)}  ${p.what}${fs.existsSync(p.file) ? '' : '   (not drawn yet)'}`);
  if (own.list) process.exit(0);
}

// the sound
run(['esbuild', 'src/between/sound.ts', '--bundle', '--platform=node', '--format=cjs', '--outfile=out/sound.cjs', '--log-level=warning']);
const plain = path.join(root, own.short ? 'public/between/sound60.wav' : 'public/between/sound.wav');
const sound = own.bed ? path.join(out, own.short ? 'sound60-with-bed.wav' : 'sound-with-bed.wav') : plain;      // the bed's mix is kept out of the project's own files
const env = {...process.env, ...(own.short ? {BETWEEN_CUT: '60'} : {}), ...(own.sfx ? {BETWEEN_SFX: own.sfx} : {})};
if (own.short && own.bed && !fs.existsSync(plain)) execFileSync('node', ['out/sound.cjs', plain, '1'], {cwd: root, stdio: 'inherit', env});      // the file the composition names has to be there
execFileSync('node', ['out/sound.cjs', sound, '1', ...(own.bed ? [own.bed, own.bedLevel, own.bedFrom] : [])], {cwd: root, stdio: 'inherit', env});

// the picture: three at a time, the longest jobs first
const queue = pieces.filter((p) => p.draw).sort((a, b) => b.work - a.work);
const started = Date.now();
const since = () => Math.round((Date.now() - started) / 1000);
if (queue.length) console.log(`drawing ${queue.length} of ${pieces.length} pieces: ${queue.map((p) => p.n).sort((a, b) => a - b).join(', ')}`);
const worker = async () => {
  for (let p = queue.shift(); p; p = queue.shift()){
    const part = p.file.replace(/\.mp4$/, '.part.mp4'), at = Date.now();
    await new Promise((done, fail) => {
      const child = spawn('npx', ['remotion', 'render', own.short ? 'BetweenAssignments60' : 'BetweenAssignments', part, `--frames=${p.from}-${p.to}`, '--muted', '--log=error', ...extra], {cwd: root, stdio: 'inherit'});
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
  const final = path.join(out, own.name ?? `between-assignments${own.short ? '-60' : ''}${scale === '1' ? '' : `-${scale}`}.mp4`);
  // 320k, not 256k: at 256k the short cut's sound came back from the phone's format 0.17 dB over full at the city's drop
  // (round 13, 2026-12-12); at 320k it peaks 0.6 dB under
  run(['remotion', 'ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', sound, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', final]);
  fs.unlinkSync(list);
  console.log(`${final}: done in ${since()} s`);
}).catch((e) => { console.error(e.message); process.exit(1); });
