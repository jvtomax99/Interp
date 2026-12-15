// Films the app's HUMC Brain for "Between assignments": one frame of film for each frame of the
// video's brain section. The picture is drawn by the app's own page (brain/index.html, with its own
// data.json and its own copy of three.js), posed frame by frame from the plan in
// src/between/timeline.ts (brainAt: where the camera is). Nothing is drawn here that the page does
// not draw itself. Its words (the readouts, the region names) are left off: the video sets its own
// over the film, from the page's own counts.
//
//   node between-assignments/film-brain.cjs                      all of it: public/between/brain/bNNNN.jpg and track.json
//   node between-assignments/film-brain.cjs --draft=8 --out=/tmp/look    every 8th frame, half size, for a look at the camera's path
//   node between-assignments/film-brain.cjs --frames=0,40,100    just those, half size
//   node between-assignments/film-brain.cjs --samples=1          no motion blur
//   node between-assignments/film-brain.cjs --workers=1          one browser instead of three
//
// It also copies the app's four drawings of Dr. Smiley (drsmiley/base, face, brow-l and brow-r) to
// public/between/smiley/, where the video can fetch them: they are the app's files, untouched.
//
// The page's own life (the signals that run along its tracts, its scan plane) goes by its own loop,
// one step of it for each frame of film, counted from the film's first frame: frame 37 is the same
// picture whichever browser draws it. A frame is the average of several moments of the camera
// inside it (more where the camera moves fast), which is the film's motion blur. track.json says
// what the page counted (nuclei, tracts, named pieces) and where each of its regions is in every
// frame. Film it again whenever the brain section's length or camera changes in the timeline, or
// brain/data.json does. Neither the frames, track.json nor the copies are kept in the repo.
//
// Needs Playwright with its Chromium (the checks' own: cd tests && npm install).
const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const {plan} = require('./film-campus.cjs');

const root = path.join(__dirname, '..'), repo = path.join(root, '..');
const BRAIN_DIR = path.join(repo, 'brain') + path.sep;
const need = (name) => { try { return require(name); } catch (e) { return require(path.join(repo, 'tests/node_modules', name)); } };

// The brain's page, with its own clock stopped, its own turning left to the film, and what the film needs to pose it handed out (window.__B).
function page(){
  let html = fs.readFileSync(BRAIN_DIR + 'index.html', 'utf8');
  const rep = (a, b) => { if (html.split(a).length !== 2) throw new Error(`The brain page has changed: "${a.slice(0, 70)}" is in it ${html.split(a).length - 1} times, not once.`); html = html.replace(a, () => b); };
  rep('let last=performance.now(), shiftY=0', 'let last=-50, shiftY=0');
  rep('if(!reduce && ptrs.size===0 && now>idleAt) view.theta+=dt*.09;', '');
  rep('if(scanVisible) renderer.render(scene,camera);\n  requestAnimationFrame(frame);', '');
  rep('window.BRAIN = { nodes, edges, DATA };\nrequestAnimationFrame(frame);', 'window.BRAIN = { nodes, edges, DATA };\nwindow.__B = { frame, view, renderer, scene, camera, root, placeCamera, project, groupCenter, GROUPS, ORDER, nodes, step: -1 };');
  rep('renderer.setClearColor(0x000000, 0);', 'renderer.setClearColor(0x000000, 1);');                 // light on black, as the video lays it down
  rep('#scan{position:relative;height:max(560px,90svh);overflow:hidden}', '#scan{position:relative;height:100vh;overflow:hidden}');
  return html;
}

// Runs in the page: window.__shoot(n, centre, moments, quality) draws film frame n and says where the regions are.
function setup(){
  const B = window.__B, T = window.THREE, gl = B.renderer.domElement, W = gl.width, H = gl.height;
  const one = document.createElement('canvas'), sum = document.createElement('canvas');
  one.width = sum.width = W; one.height = sum.height = H;
  const c1 = one.getContext('2d'), c2 = sum.getContext('2d');
  const home = B.view.target.clone(), stand = B.view.dist;            // the page's own middle, and how far back it stands
  B.root.updateMatrixWorld(true);
  const core = B.groupCenter.core.clone().applyMatrix4(B.root.matrixWorld);
  const pose = (s) => {
    B.view.theta = s.theta; B.view.phi = s.phi; B.view.dist = s.dist * stand; B.view.target.copy(home).lerp(core, s.aim);
    B.camera.fov = s.fov; B.camera.setViewOffset(W, H, (-s.shift * W) / 1920, 0, W, H); B.camera.updateProjectionMatrix();
    B.placeCamera(); B.camera.updateMatrixWorld(true); B.root.updateMatrixWorld(true);
  };
  window.__shoot = (n, centre, moments, quality) => {
    pose(centre);
    while (B.step < n){ B.step++; B.frame((B.step * 1000) / 30); }     // its signals, up to this frame
    moments.forEach((s, i) => {
      pose(s); B.renderer.render(B.scene, B.camera);
      c1.fillStyle = '#000'; c1.fillRect(0, 0, W, H); c1.drawImage(gl, 0, 0);
      c2.globalAlpha = 1 / (i + 1); c2.drawImage(one, 0, 0);            // the average so far
    });
    pose(centre);
    const at = {}, out = {x: 0, y: 0, z: 0, on: false};
    for (const g of B.ORDER){
      if (!B.nodes.some((x) => x.group === g)) continue;
      B.project(B.groupCenter[g], out);
      at[g] = [Math.round((out.x / W) * 19200) / 10, Math.round((out.y / H) * 10800) / 10, out.on ? 1 : 0];
    }
    return {jpeg: sum.toDataURL('image/jpeg', quality), at};
  };
  const groups = {};
  for (const g of B.ORDER){ const k = B.nodes.filter((x) => x.group === g).length; if (k) groups[g] = {name: B.GROUPS[g].name, region: B.GROUPS[g].region, color: B.GROUPS[g].color, n: k}; }
  const D = window.BRAIN.DATA;
  return {size: [W, H], nuclei: D.nodes.length, tracts: D.edges.length, loci: D.names, measured: D.measured, groups};
}

// Opens the brain ready to be filmed, w by h. Returns {page, facts, close}.
async function open(w, h, html = page()){
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/brain/' || u === '/brain/index.html'){ r.setHeader('Content-Type', 'text/html; charset=utf-8'); return r.end(html); }
    const f = path.normalize(path.join(repo, u));
    if (f.startsWith(BRAIN_DIR) && fs.existsSync(f) && fs.statSync(f).isFile()){ r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream'); return fs.createReadStream(f).pipe(r); }
    r.statusCode = 404; r.end(); });
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const browser = await need('playwright').chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const pg = await browser.newPage({viewport: {width: w, height: h}, deviceScaleFactor: 1});
  pg.on('pageerror', (e) => console.log('the brain page:', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/brain/index.html`);
  await pg.waitForFunction(() => window.__B && window.BRAIN, null, {timeout: 120000});
  const facts = await pg.evaluate(setup);
  if (facts.size[0] !== w || facts.size[1] !== h) throw new Error(`The brain drew at ${facts.size.join(' x ')}, not ${w} x ${h}.`);
  return {page: pg, facts, close: async () => { await browser.close(); srv.close(); }};
}

const SHUTTER = 0.6;        // the share of a frame the film's shutter is open for
async function film(){
  const arg = (name, fallback) => { const a = process.argv.slice(2).find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : fallback; };
  const {brainAt, BRAIN} = plan();
  const draft = Number(arg('draft', 0)), most = Number(arg('samples', draft ? 1 : 12));
  const out = path.resolve(arg('out', path.join(root, 'public/between/brain')));
  fs.mkdirSync(out, {recursive: true});
  const list = arg('frames', '');
  const frames = []; if (list) frames.push(...list.split(',').map(Number)); else for (let n = 0; n < BRAIN.frames; n += draft || 1) frames.push(n);
  const [w, h] = draft || list ? [960, 540] : [1920, 1080];
  const whole = !draft && !list;
  const started = Date.now(), since = () => Math.round((Date.now() - started) / 1000);

  {
    // Dr. Smiley's drawings, as the app has them
    const to = path.join(root, 'public/between/smiley'); fs.mkdirSync(to, {recursive: true});
    for (const k of ['base', 'face', 'brow-l', 'brow-r']) fs.copyFileSync(path.join(repo, 'drsmiley', k + '.webp'), path.join(to, k + '.webp'));
  }

  const html = page();
  const workers = await Promise.all(Array.from({length: Math.max(1, Math.min(frames.length, Number(arg('workers', 3))))}, () => open(w, h, html)));
  const facts = workers[0].facts;
  for (const k of ['nuclei', 'tracts', 'loci']) if (facts[k] !== BRAIN[k]) throw new Error(`The brain page counts ${facts[k]} ${k}; the video says ${BRAIN[k]}: change BRAIN in src/between/timeline.ts (its line and the clock's charge follow) and film again.`);
  if (!facts.groups[BRAIN.label]) throw new Error(`The brain page has no region "${BRAIN.label}" any more: the video hangs a label on it (BRAIN.label in src/between/timeline.ts).`);
  console.log(`the brain is ready (${since()} s): ${facts.nuclei} nuclei, ${facts.tracts} tracts, ${facts.loci} named pieces, measured ${facts.measured}; filming ${frames.length} frames at ${w} x ${h} to ${out}`);
  const track = {frames: BRAIN.frames, nuclei: facts.nuclei, tracts: facts.tracts, loci: facts.loci, measured: facts.measured, groups: facts.groups, at: {}};
  for (const g in facts.groups) track.at[g] = [];
  // how many moments a frame is drawn at: more where the camera moves fast (its turn, and how fast it comes or goes)
  const moving = (n) => { const a = brainAt(n - SHUTTER / 2), b = brainAt(n + SHUTTER / 2); return Math.abs(a.theta - b.theta) * 420 + Math.abs(Math.log(a.dist / b.dist)) * 700 + Math.abs(a.fov - b.fov) * 14 + Math.abs(a.shift - b.shift); };
  const queue = frames.slice();
  let done = 0, drawn = 0;
  await Promise.all(workers.map(async ({page: pg}) => {
    for (let n = queue.shift(); n !== undefined; n = queue.shift()){
      const count = Math.max(1, Math.min(most, Math.ceil(moving(n) / 2.5)));
      const moments = Array.from({length: count}, (_, i) => brainAt(n + SHUTTER * ((i + 0.5) / count - 0.5)));
      const got = await pg.evaluate(([k, c, m, q]) => window.__shoot(k, c, m, q), [n, brainAt(n), moments, whole ? 0.93 : 0.85]);
      fs.writeFileSync(path.join(out, 'b' + String(n).padStart(4, '0') + '.jpg'), Buffer.from(got.jpeg.split(',')[1], 'base64'));
      for (const g in got.at) track.at[g][n] = got.at[g];
      done++; drawn += count;
      if (done % 20 === 0 || done === frames.length) console.log(`${done} of ${frames.length} frames, ${drawn} drawings, ${since()} s in`);
    }
  }));
  if (whole) fs.writeFileSync(path.join(out, 'track.json'), JSON.stringify(track));
  await Promise.all(workers.map((x) => x.close()));
  console.log(`done: ${frames.length} frames in ${since()} s`);
}

module.exports = {open, page};
if (require.main === module) film().catch((e) => { console.error(String((e && e.stack) || e).slice(0, 3000)); process.exit(1); });
