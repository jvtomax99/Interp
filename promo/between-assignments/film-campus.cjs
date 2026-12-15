// Films the app's 3D campus for "Between assignments": one frame of film for each frame of the
// video's campus section. The picture is drawn by the campus's own page (the real-map preview that
// the app's campus3d/ is built from: docs/mockups/cchi-city/real-map/build.py), posed frame by frame
// from the plan in src/between/timeline.ts (campusAt: the camera, the hour, how far each building
// is built). Nothing is drawn here that the app's campus does not draw itself.
//
//   node between-assignments/film-campus.cjs                    all of it: public/between/campus/cNNNN.jpg and track.json
//   node between-assignments/film-campus.cjs --from=150 --upto=207     those frames again (track.json is kept up to date)
//   node between-assignments/film-campus.cjs --draft=8 --out=/tmp/look   every 8th frame, half size, for a look at the camera's path
//   node between-assignments/film-campus.cjs --samples=1        no motion blur (seven times quicker)
//   node between-assignments/film-campus.cjs --workers=1        one browser instead of three
//   node between-assignments/film-campus.cjs --shot=er          the ER court at night instead (since round 21 the part after the
//                                                               swoop: ER and erAt in the timeline): public/between/court/eNNNN.jpg,
//                                                               132 frames, about 12 minutes (round 20's 165 went to public/between/er)
//
// The ER shot follows the city's own ambulance, whose traffic the page works out step by step from its clock. So it is
// filmed by one browser, which first runs the clock from 0 up to the shot (nothing drawn) and then only forward, frame
// after frame: three browsers would each work the traffic out a little differently and the cars would twitch.
//
// A frame is the average of up to 16 moments inside it (more where the camera moves fast), which is
// the film's motion blur: 1,900 drawings in all for its 208 frames, about a second each where the
// processor does the drawing (a cloud session), so 12 minutes with three browsers (743 seconds,
// measured 2026-12-11). Film it again whenever the campus's length, camera, hours or building
// times change in the timeline: a frame of film belongs to one frame of video. track.json says where each
// of the five buildings' roofs is in every frame: the video hangs its badges and fireworks there.
//
// Needs python3, Playwright with its Chromium (the checks' own: cd tests && npm install) and three.js
// beside the campus's tools (cd docs/mockups/cchi-city && npm install --no-save three@0.160.0).
// Neither the frames nor track.json is kept in the repo (.gitignore).
// The map under the campus is © OpenStreetMap contributors: the video says so while the film runs.
const {execFileSync} = require('node:child_process');
const fs = require('node:fs'), http = require('node:http'), os = require('node:os'), path = require('node:path');

const root = path.join(__dirname, '..'), repo = path.join(root, '..');
const MAP = path.join(repo, 'docs/mockups/cchi-city/real-map');
const THREE = path.join(MAP, '..', 'node_modules', 'three') + path.sep;
const need = (name) => { try { return require(name); } catch (e) { return require(path.join(repo, 'tests/node_modules', name)); } };

// the plan, read from the timeline itself
function plan(){
  const built = require('esbuild').buildSync({entryPoints: [path.join(root, 'src/between/timeline.ts')], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent'});
  const mod = {exports: {}};
  new Function('module', 'exports', 'require', built.outputFiles[0].text)(mod, mod.exports, require);
  return mod.exports;
}

// The campus's page, with what the film needs to pose it handed out (window.__L, window.__F) and its own clock stopped.
function page(file){
  let html = require(path.join(MAP, 'card_page.cjs')).patch(fs.readFileSync(file, 'utf8'));
  const rep = (a, b) => { if (!html.includes(a)) throw new Error('The campus page has changed: no "' + a.slice(0, 70) + '" in it.'); html = html.replace(a, b); };
  rep('life(0); if (!APP)', 'window.__F = { controls, build, LEVEL, CUT, BOX, NAMES, GLOWS, shadowsDirty };\nlife(0); if (!APP)');
  rep("document.body.classList.add('ready');\nrequestAnimationFrame(frame);", "document.body.classList.add('ready');");
  return html;
}

// Runs in the page: window.__shoot(centre, moments, quality) draws one frame of film and says where the roofs are.
function setup(){
  const L = window.__L, F = window.__F, T = window.__T, {cam, renderer, scene} = L;
  const gl = renderer.domElement, W = gl.width, H = gl.height;
  const one = document.createElement('canvas'), sum = document.createElement('canvas');
  one.width = sum.width = W; one.height = sum.height = H;
  const c1 = one.getContext('2d'), c2 = sum.getContext('2d'), v = new T.Vector3();
  const near = cam.near;                                               // down among the lamps the camera sees closer than the app's ever needs to
  const pose = (s) => { cam.fov = s.fov; cam.near = s.pos[1] < 8 ? 0.02 : near; cam.updateProjectionMatrix(); cam.position.set(...s.pos); cam.up.set(0, 1, 0); cam.lookAt(...s.look); cam.updateMatrixWorld(true); };
  window.__pose = pose;
  window.__shoot = (centre, moments, quality) => {
    L.setHour(centre.hour);
    for (const k in centre.levels) F.LEVEL[k] = centre.levels[k];
    F.build();
    // the page's sky is its background, behind the drawing: the same three colours, top to bottom
    const sky = document.documentElement.style.getPropertyValue('--sky').match(/#[0-9a-f]{6}/gi) || ['#000000', '#000000', '#000000'];
    const g = c1.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky[0]); g.addColorStop(0.55, sky[1]); g.addColorStop(1, sky[2]);
    moments.forEach((s, i) => {
      L.life(s.t); pose(s); F.shadowsDirty(); renderer.render(scene, cam);
      c1.fillStyle = g; c1.fillRect(0, 0, W, H); c1.drawImage(gl, 0, 0);
      c2.globalAlpha = 1 / (i + 1); c2.drawImage(one, 0, 0);           // the average so far
    });
    pose(centre);
    const roofs = {};
    for (const k in F.BOX){ const b = F.BOX[k]; v.set(b.x, Math.min(b.top, F.CUT[k].value) + 0.9, b.z).project(cam);
      roofs[k] = [Math.round((v.x + 1) * 9600) / 10, Math.round((1 - v.y) * 5400) / 10, v.z > -1 && v.z < 1 ? 1 : 0]; }
    return {jpeg: sum.toDataURL('image/jpeg', quality), roofs};
  };
  const names = {}; for (const k in F.BOX) names[k] = F.NAMES[k][0];
  return {size: [W, H], names};
}

// The page's text, built by the campus's own build.py.
function build(){
  if (!fs.existsSync(THREE + 'package.json')) throw new Error('three.js is not beside the campus tools: cd docs/mockups/cchi-city && npm install --no-save three@0.160.0');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'campus-')), file = path.join(tmp, 'campus.html');
  try { execFileSync('python3', [path.join(MAP, 'build.py'), file], {stdio: ['ignore', 'ignore', 'inherit']}); return page(file); }
  finally { fs.rmSync(tmp, {recursive: true, force: true}); }
}
// Opens the campus ready to be filmed, w by h. Returns {page, names, close}.
async function open(w, h, html = build()){
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0];
    if (u === '/'){ r.setHeader('Content-Type', 'text/html; charset=utf-8'); return r.end(html); }
    if (u.startsWith('/three/')){ const f = path.normalize(THREE + u.slice(7)); if (f.startsWith(THREE) && fs.existsSync(f)){ r.setHeader('Content-Type', 'text/javascript'); return fs.createReadStream(f).pipe(r); } }
    r.statusCode = 404; r.end(); });
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const browser = await need('playwright').chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const pg = await browser.newPage({viewport: {width: w, height: h}, deviceScaleFactor: 1});
  pg.on('pageerror', (e) => console.log('the campus page:', e.message));
  await pg.addInitScript(() => { window.__freeze = true; try { localStorage.removeItem('campus_toy'); } catch (e) {} });
  await pg.clock.setFixedTime(new Date('2026-06-21T16:00:00Z'));          // midsummer: the longest day, the highest sun
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`);
  await pg.waitForFunction(() => document.body.classList.contains('ready') && window.__L && window.__F, null, {timeout: 300000});
  const {size, names} = await pg.evaluate(setup);
  if (size[0] !== w || size[1] !== h) throw new Error(`The campus drew at ${size.join(' x ')}, not ${w} x ${h}.`);
  return {page: pg, names, close: async () => { await browser.close(); srv.close(); }};
}

// How far the picture moves in one frame, in pixels: the furthest any point of the ground travels between the frame's two ends.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
function put(s, p){
  const f = unit(sub(s.look, s.pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), d = sub(p, s.pos), z = dot(d, f);
  if (z < 0.4) return null;
  const k = 540 / Math.tan((s.fov * Math.PI) / 360);
  return [960 + (dot(d, r) * k) / z, 540 - (dot(d, u) * k) / z];
}
const GROUND = []; for (let x = -42; x <= 42; x += 4) for (let z = -76; z <= 28; z += 4) for (const y of [0, 5]) GROUND.push([x, y, z]);
function travel(a, b){
  let far = 0;
  for (const p of GROUND){ const p0 = put(a, p), p1 = put(b, p); if (!p0 || !p1) continue;
    if (Math.min(p0[0], p1[0]) < -200 || Math.max(p0[0], p1[0]) > 2120 || Math.min(p0[1], p1[1]) < -200 || Math.max(p0[1], p1[1]) > 1280) continue;
    far = Math.max(far, Math.hypot(p1[0] - p0[0], p1[1] - p0[1])); }
  return far;
}

const SHUTTER = 0.6;        // the share of a frame the film's shutter is open for
async function film(){
  const arg = (name, fallback) => { const a = process.argv.slice(2).find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : fallback; };
  const P = plan(), er = arg('shot', 'campus') === 'er';
  const campusAt = er ? P.erAt : P.campusAt, CAMPUS = er ? P.ER : P.CAMPUS, mark = er ? 'e' : 'c';
  const draft = Number(arg('draft', 0)), most = Number(arg('samples', draft ? 1 : 16));
  const from = Number(arg('from', 0)), upto = Number(arg('upto', CAMPUS.frames - 1));
  const out = path.resolve(arg('out', path.join(root, er ? 'public/between/court' : 'public/between/campus')));
  fs.mkdirSync(out, {recursive: true});
  const list = arg('frames', '');                                      // --frames=0,6,12: just those
  const frames = []; if (list) frames.push(...list.split(',').map(Number)); else for (let n = from; n <= upto; n += draft || 1) frames.push(n);
  const [w, h] = draft || list ? [960, 540] : [1920, 1080];
  const started = Date.now(), since = () => Math.round((Date.now() - started) / 1000);
  const html = build();
  const workers = await Promise.all(Array.from({length: Math.max(1, Math.min(frames.length, Number(arg('workers', er ? 1 : 3))))}, () => open(w, h, html)));
  const names = workers[0].names;
  // The ER's camera sees the walkway over Atlantic Street side-on, and the campus letters its sides with the walkway's
  // name and the hospital's (back.js). The video never lets the hospital's name or mark be read, so for the ER the
  // film paints those letters out of the walkway's picture, in its own band colours; nothing else about it changes.
  if (er) for (const {page: pg} of workers){
    const hit = await pg.evaluate(() => {
      let n = 0;
      window.__L.scene.traverse((o) => {
        const c = o.material && o.material.map && o.material.map.image;
        if (!(c instanceof HTMLCanvasElement) || c.width !== 1024 || c.height !== 128) return;
        const g = c.getContext('2d'), [r, gr, b] = g.getImageData(5, 60, 1, 1).data;
        if (Math.abs(r - 0x5f) > 6 || Math.abs(gr - 0x82) > 6 || Math.abs(b - 0x96) > 6) return;      // the walkway's glass band
        g.fillStyle = '#d9dce0'; g.fillRect(312, 4, 400, 40);      // its name, between the children's silhouettes
        g.fillStyle = '#f4f5f7'; g.fillRect(0, 92, 1024, 36);      // the hospital's, along the bottom band
        o.material.map.needsUpdate = true; n++;
      });
      return n;
    });
    if (!hit) throw new Error('the walkway\'s lettered sides were not found: back.js changed?');
  }
  console.log(`the campus is ready (${since()} s); filming ${frames.length} frames at ${w} x ${h} to ${out}`);
  const whole = !draft && !list && !er;      // the ER has no roofs to track: the video works out where things are itself (erSee)
  const trackFile = path.join(out, 'track.json');
  const track = whole && fs.existsSync(trackFile) ? JSON.parse(fs.readFileSync(trackFile, 'utf8')) : {frames: CAMPUS.frames, names, roofs: {}, levels: {}};
  if (track.frames !== CAMPUS.frames){ track.frames = CAMPUS.frames; track.roofs = {}; track.levels = {}; }
  track.names = names;
  for (const k in names){ track.roofs[k] = track.roofs[k] || []; track.levels[k] = track.levels[k] || []; }
  const queue = frames.slice();
  let done = 0, drawn = 0;
  await Promise.all(workers.map(async ({page: pg}) => {
    let warm = !er;
    for (let n = queue.shift(); n !== undefined; n = queue.shift()){
      if (!warm){ await pg.evaluate((t) => { for (let x = 0; x < t; x += 0.1) window.__L.life(x); }, campusAt(n - SHUTTER).t); warm = true; }
      const centre = campusAt(n);
      const count = Math.max(1, Math.min(most, Math.ceil(travel(campusAt(n - SHUTTER / 2), campusAt(n + SHUTTER / 2)) / 2.5)));
      const moments = Array.from({length: count}, (_, i) => campusAt(n + SHUTTER * ((i + 0.5) / count - 0.5)));
      const got = await pg.evaluate(([c, m, q]) => window.__shoot(c, m, q), [centre, moments, whole ? 0.93 : 0.85]);
      fs.writeFileSync(path.join(out, mark + String(n).padStart(4, '0') + '.jpg'), Buffer.from(got.jpeg.split(',')[1], 'base64'));
      for (const k in names){ track.roofs[k][n] = got.roofs[k]; track.levels[k][n] = centre.levels[k]; }
      done++; drawn += count;
      if (done % 20 === 0 || done === frames.length) console.log(`${done} of ${frames.length} frames, ${drawn} drawings, ${since()} s in`);
    }
  }));
  if (whole) fs.writeFileSync(trackFile, JSON.stringify(track));
  await Promise.all(workers.map((x) => x.close()));
  console.log(`done: ${frames.length} frames in ${since()} s`);
}

module.exports = {open, build, plan, put};
if (require.main === module) film().catch((e) => { console.error(String((e && e.stack) || e).slice(0, 3000)); process.exit(1); });
