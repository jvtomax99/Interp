// Renders "Between assignments" as three parts at the same time and joins
// them. Same picture and sound as `npm run between:render`, in less than
// half the time on a machine where the picture is drawn by the processor (a
// cloud session), because each part gets its own browser.
//
//   npm run between:parts                  full size, to out/between-assignments.mp4
//   npm run between:parts -- --scale=0.5   a half-size draft
//
// The parts are cut where the work is about equal. The cut points come from
// the timeline, so they follow it when a beat moves.
const {spawn, execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const out = path.join(root, 'out');
fs.mkdirSync(out, {recursive: true});
const extra = process.argv.slice(2);
const run = (args) => execFileSync('npx', args, {cwd: root, stdio: 'inherit'});

// the beats, read from the timeline itself
const built = esbuild.buildSync({entryPoints: [path.join(root, 'src/between/timeline.ts')], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent'});
const mod = {exports: {}};
new Function('module', 'exports', 'require', built.outputFiles[0].text)(mod, mod.exports, require);
const {T} = mod.exports;
// Measured in a cloud session with the cuts at the name and 28 frames into the flight: frames 0 to 949 took 596 s,
// 950 to 1299 took 1183 s (3.4 s a frame: the heart, the brain and the flight are 220,000 points, 8 passes each),
// 1300 to 1959 took 794 s. These cuts give the first part more and the slow middle less. Not yet timed.
const cuts = [0, T.heart, T.fly + 48, T.end];

run(['esbuild', 'src/between/sound.ts', '--bundle', '--platform=node', '--format=cjs', '--outfile=out/sound.cjs', '--log-level=warning']);
execFileSync('node', ['out/sound.cjs', 'public/between/sound.wav'], {cwd: root, stdio: 'inherit'});

const parts = cuts.slice(0, -1).map((from, i) => ({from, to: cuts[i + 1] - 1, file: path.join(out, `part-${i + 1}.mp4`)}));
const started = Date.now();
Promise.all(parts.map((p) => new Promise((done, fail) => {
  const child = spawn('npx', ['remotion', 'render', 'BetweenAssignments', p.file, `--frames=${p.from}-${p.to}`, '--muted', '--log=error', ...extra], {cwd: root, stdio: 'inherit'});
  child.on('exit', (code) => {
    console.log(`frames ${p.from} to ${p.to}: ${code === 0 ? 'done' : 'failed'} after ${Math.round((Date.now() - started) / 1000)} s`);
    code === 0 ? done() : fail(new Error(`part ${p.file} failed`));
  });
}))).then(() => {
  // join the parts as they are (no second encode of the picture) and lay the sound under them
  const list = path.join(out, 'parts.txt');
  fs.writeFileSync(list, parts.map((p) => `file '${p.file}'\n`).join(''));
  const final = path.join(out, 'between-assignments.mp4');
  run(['remotion', 'ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', 'public/between/sound.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', final]);
  for (const p of parts) fs.unlinkSync(p.file);
  fs.unlinkSync(list);
  console.log(`${final}: done in ${Math.round((Date.now() - started) / 1000)} s`);
}).catch((e) => { console.error(e.message); process.exit(1); });
