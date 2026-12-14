// The picture behind "Between assignments": one WebGL2 canvas, drawn fresh
// for every frame from that frame's numbers alone (nothing carried between
// frames, so any frame renders the same on any machine).
//
// A frame is a Shot: which scenes are on (the room, the tunnel and the words
// that fly up it, the name in lights, the dust that is the heart and later the
// city, the app's 3D Body, Dr. Smiley, the film of the app's HUMC Brain, the film
// of the app's campus, the wall of cards) and their numbers. The scenes are
// drawn into a picture that can hold light brighter than white; where a
// shot moves fast it is drawn several times across the frame and averaged
// (motion blur); then one last pass adds the glow, the colour fringes, the
// grain and the break-up at the end.
//
// The shaders are in glsl.ts. All positions are in the video's own pixels,
// 1920 x 1080, y down.

import {FAR, GROUPS, HEART, HEART_GROUP, MID} from './anatomy';
import {bodyBin, bodyJson, brainFrame, campusFrame, campusTrack, smileyArt} from './data';
import type {BodyJson, CampusTrack} from './data';
import {FRIENDS} from './friends';
import {FS_BLUR, FS_BODY, FS_BRAIN, FS_BRIGHT, FS_COPY, FS_DUST, FS_FACE, FS_FILM, FS_FLIGHT, FS_FLOOR, FS_FOG, FS_LABEL, FS_POST, FS_ROOM, FS_STREAK, FS_TITLE, FS_TUNNEL, FS_WALL, VS_BODY, VS_DUST, VS_FIRE, VS_FLIGHT, VS_FLOOR, VS_FULL, VS_LABEL} from './glsl';
import {buildCity, cityPoints, citySigns, dice, heartPoint} from './shapes';
import type {Sign} from './shapes';

export const W = 1920, H = 1080;
export const NAME = {x: 960, y: 520, w: 1760, h: 440};        // where the name in lights sits

export type Room = {flood: number; ring: [number, number, number]; inner: number; arc: [number, number]; fill: number; glass: number; morph: number; rot: [number, number]; word: [number, number]; dig: [number, number]; twirl: number; zoom: number; echo: [number, number, number]};
export type Tunnel = {a: number; b: number; travel: number; twist: number; spin: number; glow: number; twirl: number; zoom: number; gain: number};
export type Title = {blur: number; light: [number, number]; rays: number; gain: number; sweep: number};
export type Flight = {travel: number; spin: number; gain: number};
export type Dust = {m1: number; m2: number; m3: number; real: [number, number, number]; yawH: number; beat: number; lit: number; dolly: number; roll: number; sway: number; alt: number; front: number; pulse: number; end: number; warm: number; gain: number; dof: number; show: number};
export type Wall = {cells: number; flip: number; tilt: [number, number]; kal: number; rot: number; gain: number; name: [number, number]};
// The 3D Body: the camera's matrix, where the camera and the light are as the body sees them, and for each of the 16
// groups (15 systems, then the heart) how far it has spread from the heart, how bright it is, and where its own figure
// stands when the body is taken apart (aside, in metres; sideways is a metre to the right in the picture). floor: the rings
// of light under its feet, which turn with `turn` (seconds). marks: a structure
// the chart has named (its number in the catalogue, a flash as the label lands, and how far it stays lit).
export type Body = {mvp: number[]; sideways: [number, number, number, number]; aside: number[]; floor: number; eye: [number, number, number]; light: [number, number, number]; grow: number[]; gain: number[]; beat: number; explode: number; gather: number; solid: number; fill: number; rim: number; scan: number; turn: number; marks: [string, number, number][]};
// The film of the campus: which frame of it, how bright, and the fireworks (a building's letter, and how many frames ago it was finished).
export type Film = {n: number; gain: number; fire: [string, number][]};
// Dr. Smiley's portrait: which of his drawn faces (its place in the app's strip of 30); where each brow is (its lift
// in his picture's own pixels and its turn in degrees, left then right, as the app poses them); where his picture
// stands (the middle of its bottom edge, in the video's pixels) and how big it is drawn (1: the app's 480 by 600
// drawing at a pixel for a pixel); his tilt (radians, about a point low in his chest, as in the app) and lift (pixels,
// up is negative); how bright he is; how much of the ring of light behind him; how long ago each of the two taps on
// his head was (frames; negative: not yet); and how far the camera has gone in through his forehead (0 to 1).
export type Face = {frame: number; brows: number[]; at: [number, number]; size: number; tap: [number, number]; tilt: number; lift: number; gain: number; halo: number; taps: [number, number]; dive: number};
// The film of the app's HUMC Brain: which frame of it, and how bright.
export type Brain = {n: number; gain: number};
// The app's drawing of him is 480 by 600; one face of the strip is 302 by 222 and sits at (80, 212) on it; his brows
// are 130 by 65 at (90, 175) and 125 by 90 at (270, 190) (drSmileyArt in features/smiley-engine.js, in his picture's pixels).
// The portrait is painted on a sheet with room round it, so the light round his edge has somewhere to be.
export const SM = {w: 480, h: 600, face: [80, 212, 302, 222], browL: [90, 175, 130, 65], browR: [270, 190, 125, 90], pad: 44, pivot: [0.5, 0.85]};
// Where the sheet is in the picture for this pose (left, top, width, height), what he tilts about, and where a point
// of his drawing (in its own pixels) is, tilt and all.
export function smileyPlace(o: Face){
  const w = (SM.w + 2 * SM.pad) * o.size, h = (SM.h + 2 * SM.pad) * o.size, left = o.at[0] - w / 2, top = o.at[1] + o.lift - (SM.h + SM.pad) * o.size;
  const cx = left + w * SM.pivot[0], cy = top + (SM.pad + SM.h * SM.pivot[1]) * o.size, co = Math.cos(o.tilt), si = Math.sin(o.tilt);
  const point = (px: number, py: number): [number, number] => {
    const x0 = left + (SM.pad + px) * o.size - cx, y0 = top + (SM.pad + py) * o.size - cy;
    return [cx + co * x0 - si * y0, cy + si * x0 + co * y0];
  };
  return {rect: [left, top, w, h] as [number, number, number, number], pivot: [cx, cy] as [number, number], point};
}
// The five exam areas' colours (practice/questions.js, CCHI_DOMAINS), by the letter the campus gives each one's building.
export const AREAS: Record<string, string> = {e: '#8B7BAE', n: '#6F97AC', t: '#B5707D', s: '#BFA05E', c: '#7FA173'};
// The same as light: brought up to full strength and a little purer, as a firework would be.
const AREA: Record<string, [number, number, number]> = Object.fromEntries(Object.entries(AREAS).map(([k, hex]) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), top = Math.max(...c), grey = (c[0] + c[1] + c[2]) / 3;
  return [k, c.map((x) => Math.max(0, grey + (x - grey) * 1.9) / top) as [number, number, number]];
}));
// streak: light pulled sideways off what is brightest, as a wide-screen lens does. hal: the warm ring film leaves round a
// highlight. grade: how much of the film's colour (cool shadows, warm lights, more contrast). leak: light let in at an edge.
export type Post = {bloom: [number, number]; thr: number; ca: number; glitch: number; flash: number; fade: number; grain: number; vig: number; punch: number; shake: [number, number]; streak: number; hal: number; grade: number; leak: number};
export type Shot = {t: number; room?: Room; tunnel?: Tunnel; flight?: Flight; title?: Title; dust?: Dust; body?: Body; face?: Face; brain?: Brain; film?: Film; wall?: Wall; post: Post; blur: number; samples?: number};

export type Faces = {sans: string; serif: string};
export const GLASS_WORD = 'ONCE', GLASS_NUMBER = '11';
const POINTS = 220000;
// Where each word pair hangs in the tunnel: angle round it, distance from its middle, place along it, height of its
// card. Found by trying layouts against the camera's own path until no two words were ever over each other in the
// picture (a word under another reads as a misspelling), so change these with the path, not by hand.
const FLIGHT: number[][] = [[0.291, 405, 0.00081, 121], [2.7533, 344, 0.05339, 130], [5.2953, 333, 0.08755, 103], [7.5787, 506, 0.1368, 129], [9.7032, 381, 0.16921, 100], [12.3876, 721, 0.21007, 93], [16.4518, 676, 0.23505, 109], [16.817, 336, 0.2834, 101], [24.656, 339, 0.31317, 106], [26.4635, 360, 0.35043, 93], [28.1072, 333, 0.39893, 106], [26.7498, 697, 0.43516, 109], [31.7652, 647, 0.47751, 107], [31.4108, 425, 0.52283, 93], [33.6664, 650, 0.55917, 107], [41.1502, 615, 0.59058, 114], [38.4793, 398, 0.62206, 107], [45.7097, 390, 0.67664, 118], [48.25, 490, 0.71111, 118], [48.9102, 714, 0.7446, 120], [49.6984, 685, 0.77258, 119], [55.4922, 525, 0.82868, 96], [52.8019, 412, 0.85517, 93], [56.102, 522, 0.90242, 111], [60.0075, 589, 0.93385, 96], [60.3982, 716, 0.96779, 101]];
const PAIRS = FLIGHT.length;
// The glossary's own domains (the seed list in index.html), in lights on the towers.
export const DOMAINS = ['GENETICS', 'ONCOLOGY', 'HEMATOLOGY', 'LEUKEMIA', 'CARDIAC', 'ENT', 'UROLOGY', 'ENDOCRINOLOGY', 'NEPHROLOGY', 'NEUROLOGY'];

class Prog {
  p: WebGLProgram;
  private at = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: WebGL2RenderingContext, name: string, vs: string, fs: string, attribs: string[]){
    const gl2 = gl, p = gl2.createProgram()!;
    for (const [type, src] of [[gl2.VERTEX_SHADER, vs], [gl2.FRAGMENT_SHADER, fs]] as const){
      const s = gl2.createShader(type)!; gl2.shaderSource(s, src); gl2.compileShader(s);
      if (!gl2.getShaderParameter(s, gl2.COMPILE_STATUS)) throw new Error(`Shader "${name}": ${gl2.getShaderInfoLog(s)}`);
      gl2.attachShader(p, s);
    }
    attribs.forEach((a, i) => gl2.bindAttribLocation(p, i, a));
    gl2.linkProgram(p);
    if (!gl2.getProgramParameter(p, gl2.LINK_STATUS)) throw new Error(`Program "${name}": ${gl2.getProgramInfoLog(p)}`);
    this.p = p;
  }
  use(){ this.gl.useProgram(this.p); return this; }
  private loc(n: string){ if (!this.at.has(n)) this.at.set(n, this.gl.getUniformLocation(this.p, n)); return this.at.get(n)!; }
  f(n: string, ...v: number[]){
    const gl = this.gl, l = this.loc(n);
    if (v.length === 1) gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, v[0], v[1]); else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]); else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    return this;
  }
  fv(n: string, v: number[]){ this.gl.uniform1fv(this.loc(n), v); return this; }
  m4(n: string, v: number[]){ this.gl.uniformMatrix4fv(this.loc(n), false, v); return this; }
  tex(n: string, unit: number, t: WebGLTexture){ const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.loc(n), unit); return this; }
}

type Target = {fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number};

export class Stage {
  gl: WebGL2RenderingContext;
  samples: number;                    // drawings per frame where a shot asks for motion blur
  private deep: boolean;              // the picture can hold light brighter than white
  private tri: WebGLVertexArrayObject;
  private points: WebGLVertexArrayObject;
  private quads: WebGLVertexArrayObject;
  private signs: {vao: WebGLVertexArrayObject; count: number}[] = [];
  private room: Prog; private tunnel: Prog; private flight: Prog; private title: Prog; private wall: Prog; private dust: Prog; private label: Prog; private fog: Prog;
  private bodyP: Prog; private filmP: Prog; private fire: Prog; private floor: Prog; private faceP: Prog; private brainP: Prog;
  // the 3D Body, once its file has come: its corners and triangles, the run of triangles of each group, and what each piece is
  private body: null | {vao: WebGLVertexArrayObject; runs: {first: number; count: number}[]; a: WebGLTexture; b: WebGLTexture; c: WebGLTexture; live: Float32Array; rows: number; was: string; json: BodyJson; named: Map<string, number[]>} = null;
  private reels = new Map<string, WebGLTexture>();         // the two films' frames in hand: c12 is the campus's twelfth, b12 the brain's
  // Dr. Smiley, once his drawings have come: them, the sheet his portrait is painted on, and what is painted on it now
  private smiley: null | {art: ImageBitmap[]; sheet: HTMLCanvasElement; x: CanvasRenderingContext2D; tex: WebGLTexture; was: string} = null;
  private track: CampusTrack | null = null;
  private copy: Prog; private bright: Prog; private blurP: Prog; private streakP: Prog; private post: Prog;
  private txt: WebGLTexture; private name: WebGLTexture; private cards: WebGLTexture; private lights: WebGLTexture;
  private scene: Target; private sum: Target; private a1: Target; private a2: Target; private b1: Target; private b2: Target; private s1: Target; private s2: Target;

  constructor(canvas: HTMLCanvasElement, faces: Faces, samples: number){
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, preserveDrawingBuffer: true});
    if (!gl) throw new Error('This browser gave no WebGL2: the video needs it.');
    this.gl = gl; this.samples = samples;
    this.deep = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');

    const full = (name: string, fs: string) => new Prog(gl, name, VS_FULL, fs, ['aPos']);
    this.room = full('room', FS_ROOM); this.tunnel = full('tunnel', FS_TUNNEL); this.title = full('title', FS_TITLE); this.wall = full('wall', FS_WALL);
    this.fog = full('fog', FS_FOG); this.copy = full('copy', FS_COPY); this.bright = full('bright', FS_BRIGHT); this.blurP = full('blur', FS_BLUR); this.streakP = full('streak', FS_STREAK); this.post = full('post', FS_POST);
    this.dust = new Prog(gl, 'dust', VS_DUST, FS_DUST, ['aTxt', 'aHeart', 'aNorm', 'aCity', 'aSeed', 'aBody']);
    this.bodyP = new Prog(gl, 'body', VS_BODY, FS_BODY, ['aPos', 'aPiece', 'aNorm']);
    this.filmP = full('film', FS_FILM); this.faceP = full('face', FS_FACE); this.brainP = full('brain', FS_BRAIN);
    this.floor = new Prog(gl, 'floor', VS_FLOOR, FS_FLOOR, ['aPos']);
    this.fire = new Prog(gl, 'fire', VS_FIRE, FS_DUST, ['_a', '_b', '_c', '_d', 'aSeed']);
    this.flight = new Prog(gl, 'flight', VS_FLIGHT, FS_FLIGHT, ['aCorner', 'aPlace', 'aCell']);
    this.label = new Prog(gl, 'label', VS_LABEL, FS_LABEL, ['aCorner', 'aNode', 'aLook']);

    this.tri = gl.createVertexArray()!; gl.bindVertexArray(this.tri);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // ---- the words, drawn once each onto a 2D canvas and handed to the shaders
    const paper = (w: number, h: number, paint: (x: CanvasRenderingContext2D) => void, o: {repeat?: boolean; levels?: boolean} = {}) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', {willReadFrequently: true})!;
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textBaseline = 'middle';
      paint(x);
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      if (o.levels) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.levels ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return {t, x};
    };
    const spaced = (x: CanvasRenderingContext2D, px: number) => { if ('letterSpacing' in x) (x as unknown as {letterSpacing: string}).letterSpacing = px + 'px'; };
    // Where to write a row so that its letters (as tall and as deep as `like`, in the face set on x) sit centred on y: a face's own middle line is not its letters'.
    const centred = (x: CanvasRenderingContext2D, like: string, y: number) => { const m = x.measureText(like); return y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; };

    // The room's two rows: the word that slides behind the glass, the number inside it. The face is tall and narrow, so the word stands most of the row's height.
    this.txt = paper(1024, 768, (x) => {
      x.textAlign = 'center'; x.font = `900 420px ${faces.sans}`; spaced(x, 6);
      x.fillText(GLASS_WORD, 512 + 3, centred(x, 'H', 192));
      x.font = `900 310px ${faces.sans}`; x.fillText(GLASS_NUMBER, 512 + 3, centred(x, 'H', 576));      // the number has to sit inside the glass ball
    }).t;

    // The name, and the points of light that are made from it.
    const nm = paper(2048, 512, (x) => {
      const a = 'Interpreter ', b = 'Hub', normal = (px: number) => `400 ${px}px ${faces.serif}`, italic = (px: number) => `italic 400 ${px}px ${faces.serif}`;
      x.font = normal(100); const wa = x.measureText(a).width; x.font = italic(100); const wb = x.measureText(b).width;
      const px = Math.floor(100 * 1700 / (wa + wb));
      const left = (2048 - (wa + wb) * px / 100) / 2;
      x.textAlign = 'left';
      x.font = normal(px); x.fillText(a, left, 250);
      x.font = italic(px); x.fillText(b, left + wa * px / 100, 250);
    }, {levels: true});
    this.name = nm.t;

    // The list's words, for the flight and the wall: 32 of them, the Spanish on
    // rows 0-7 and what each means on rows 8-15. A cell is 512 x 128.
    this.cards = paper(2048, 2048, (x) => {
      x.textAlign = 'center';
      for (let i = 0; i < 32; i++) for (const side of [0, 1]){
        const text = FRIENDS[i][side];
        let px = 104; x.font = `800 ${px}px ${faces.sans}`; spaced(x, 0);
        const w = x.measureText(text).width; if (w > 470) px = Math.floor(px * 470 / w);
        x.font = `800 ${px}px ${faces.sans}`;
        x.fillText(text, (i % 4) * 512 + 256, centred(x, 'dp', (Math.floor(i / 4) + side * 8) * 128 + 64));
      }
    }, {levels: true}).t;

    // ---- the flight: a card of light for each word, and one for what it means, hung under it
    const cells = new Float32Array(PAIRS * 2 * 8);
    for (let i = 0; i < PAIRS; i++){
      const [ang, far, along, high] = FLIGHT[i], word = (i * 7) % 32;
      cells.set([ang, far, along, high, word, 0, 0, 0], i * 16);
      cells.set([ang, far, along, high * 0.6, word, 1, 1 + (i % 2), high * 0.84], i * 16 + 8);
    }
    this.quads = gl.createVertexArray()!; gl.bindVertexArray(this.quads);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, cells, gl.STATIC_DRAW);
    for (const i of [1, 2]){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);

    // The domains' names, as signs: 2 x 8 cells of 1024 x 256.
    this.lights = paper(2048, 2048, (x) => {
      x.textAlign = 'center';
      DOMAINS.forEach((text, i) => {
        let px = 196; x.font = `800 ${px}px ${faces.sans}`; spaced(x, 12);
        const w = x.measureText(text).width; if (w > 930) px = Math.floor(px * 930 / w);
        x.font = `800 ${px}px ${faces.sans}`;
        x.fillText(text, (i % 2) * 1024 + 512 + 6, centred(x, 'H', Math.floor(i / 2) * 256 + 128));
      });
    }, {levels: true}).t;

    // ---- the points of light
    const r = dice(20261210);
    const lit: number[] = [], img = nm.x.getImageData(0, 0, 2048, 512).data;
    for (let i = 0; i < 2048 * 512; i++) if (img[i * 4] > 110) lit.push(i);
    const towers = buildCity(dice(4242)), cityPoint = cityPoints(towers);
    const data = new Float32Array(POINTS * 15);
    for (let i = 0; i < POINTS; i++){
      const px = lit.length ? lit[Math.floor(r() * lit.length)] : 0, o = i * 15;
      data[o] = NAME.x + (((px % 2048) + r()) / 2048 - 0.5) * NAME.w;
      data[o + 1] = NAME.y + ((Math.floor(px / 2048) + r()) / 512 - 0.5) * NAME.h;
      const h = heartPoint(r); data.set(h.p, o + 2); data.set(h.n, o + 5);
      const c = cityPoint(r); data.set(c.p, o + 8);
      data[o + 11] = r(); data[o + 12] = r(); data[o + 13] = c.kind; data[o + 14] = c.hue;
    }
    this.points = gl.createVertexArray()!; gl.bindVertexArray(this.points);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [2, 3, 3, 3, 4].reduce((off, size, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 60, off); return off + size * 4; }, 0);
    // the signs: the domains on the towers, then the list's words over the pavement
    const all = citySigns(towers, dice(99), DOMAINS.length);
    for (const list of [all.domains, all.words]){
      const buf = new Float32Array(list.length * 7);
      list.forEach((g: Sign, i) => buf.set([g.x, g.y, g.z, g.word, g.w, g.h, g.hue], i * 7));
      const vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 28, 16); gl.vertexAttribDivisor(2, 1);
      this.signs.push({vao, count: list.length});
    }
    gl.bindVertexArray(null);

    // ---- the pictures the passes draw into
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    this.scene = this.target(w, h, true); this.sum = this.target(w, h);
    this.a1 = this.target(480, 270); this.a2 = this.target(480, 270);
    this.b1 = this.target(160, 90); this.b2 = this.target(160, 90);
    this.s1 = this.target(480, 270); this.s2 = this.target(480, 270);
  }

  // What this shot needs that is not in hand yet (the 3D Body's file, a frame of the film): null if nothing,
  // or a promise that it has come. draw() is only called once it has.
  needs(s: Shot): Promise<unknown> | null {
    const jobs: Promise<unknown>[] = [];
    if ((s.body || (s.dust && s.dust.m3 > 0)) && !this.body) jobs.push(Promise.all([bodyJson(), bodyBin()]).then(([j, b]) => { if (!this.body) this.takeBody(j, b); }));
    if (s.film){
      if (!this.track) jobs.push(campusTrack().then((t) => { this.track = t; }));
      if (!this.reels.has('c' + s.film.n)) jobs.push(this.takeFrame('c', s.film.n));
    }
    if (s.brain && !this.reels.has('b' + s.brain.n)) jobs.push(this.takeFrame('b', s.brain.n));
    if (s.face && !this.smiley) jobs.push(smileyArt().then((art) => { if (!this.smiley) this.takeSmiley(art); }));
    return jobs.length ? Promise.all(jobs) : null;
  }

  private takeBody(json: BodyJson, bin: ArrayBuffer){
    const gl = this.gl, n = json.pieces.length, rows = Math.ceil(n / 64);
    if (Math.hypot(...json.structures[0].at.map((x, k) => x - HEART[k])) > 0.002) throw new Error('The heart has moved in body.json: copy structures[0].at into HEART (between/anatomy.ts).');
    const vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 0, json.corners * 12), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.UNSIGNED_SHORT, false, 12, 6);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 12, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(bin, json.corners * 12, json.triangles * 3), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    // what each piece is, as two small pictures the shader looks its piece up in
    const r = dice(77), a = new Float32Array(64 * rows * 4), b = new Float32Array(64 * rows * 4);
    json.pieces.forEach((p, i) => {
      a.set([p[3], p[4], p[5], p[7] ? HEART_GROUP : p[0]], i * 4);
      b.set([Math.min(1, Math.hypot(p[3] - HEART[0], p[4] - HEART[1], p[5] - HEART[2]) / FAR), r(), p[0], r()], i * 4);
    });
    const table = (data: Float32Array | null) => {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 64, rows, 0, gl.RGBA, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const live = new Float32Array(64 * rows * 4);
    const runs = [...json.systems.map((x) => ({first: x.first, count: x.count})), {first: json.heart.first, count: json.heart.count}];
    this.body = {vao, runs, a: table(a), b: table(b), c: table(live), live, rows, was: '', json, named: new Map(json.structures.map((x) => [x.id, x.pieces]))};

    // and for the dust: a place on the real heart's surface for every point of light, spread evenly over it
    // (the hollows inside the heart are left out: a point there would never be seen)
    const u16 = new Uint16Array(bin, 0, json.corners * 6), tri = new Uint32Array(bin, json.corners * 12, json.triangles * 3);
    const size = json.hi.map((x, k) => x - json.lo[k]);
    const corner = (i: number, k: number) => json.lo[k] + (u16[i * 6 + k] / 65535) * size[k] - HEART[k];
    const tris: number[] = [], upTo: number[] = [];
    let total = 0;
    json.pieces.forEach((p, i) => {
      if (!p[7] || /^Cavity of/.test(json.names[i])) return;
      for (let t = p[1]; t < p[1] + p[2]; t += 3){
        const [i0, i1, i2] = [tri[t], tri[t + 1], tri[t + 2]];
        const e1 = [0, 1, 2].map((k) => corner(i1, k) - corner(i0, k)), e2 = [0, 1, 2].map((k) => corner(i2, k) - corner(i0, k));
        total += Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]);
        tris.push(t); upTo.push(total);
      }
    });
    const rr = dice(4711), pts = new Float32Array(POINTS * 3);
    for (let i = 0; i < POINTS; i++){
      const want = rr() * total;
      let lo = 0, hi = upTo.length - 1;
      while (lo < hi){ const m = (lo + hi) >> 1; if (upTo[m] < want) lo = m + 1; else hi = m; }
      const t = tris[lo]; let u = rr(), v = rr(); if (u + v > 1){ u = 1 - u; v = 1 - v; }
      for (let k = 0; k < 3; k++) pts[i * 3 + k] = corner(tri[t], k) * (1 - u - v) + corner(tri[t + 1], k) * u + corner(tri[t + 2], k) * v;
    }
    gl.bindVertexArray(this.points);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 12, 0);
    gl.bindVertexArray(null);
  }

  private takeSmiley(art: ImageBitmap[]){
    const gl = this.gl, sheet = document.createElement('canvas');
    if (art[0].width !== SM.w || art[0].height !== SM.h || art[1].height !== SM.face[3] || art[1].width % SM.face[2]) throw new Error("Dr. Smiley's drawings are not the size the video knows: see SM in between/stage.ts.");
    sheet.width = 2 * (SM.w + 2 * SM.pad); sheet.height = 2 * (SM.h + 2 * SM.pad);       // twice his drawing's size: he is shown at one and a half
    const x = sheet.getContext('2d')!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    const tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.smiley = {art, sheet, x, tex, was: ''};
  }
  // His portrait as the app builds it: his head and shoulders, the drawn face over them, then each brow, lifted and turned about its own middle.
  private paintSmiley(o: Face){
    const gl = this.gl, m = this.smiley!, sig = `${o.frame}:${o.brows.map((v) => v.toFixed(2)).join(':')}`;
    if (sig === m.was) return;
    const x = m.x, [base, face, browL, browR] = m.art;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, m.sheet.width, m.sheet.height);
    x.setTransform(2, 0, 0, 2, 2 * SM.pad, 2 * SM.pad);
    x.drawImage(base, 0, 0);
    x.drawImage(face, o.frame * SM.face[2], 0, SM.face[2], SM.face[3], SM.face[0], SM.face[1], SM.face[2], SM.face[3]);
    [[browL, SM.browL, o.brows[0], o.brows[1]] as const, [browR, SM.browR, o.brows[2], o.brows[3]] as const].forEach(([img, r, lift, turn]) => {
      x.save(); x.translate(r[0] + r[2] / 2, r[1] + r[3] / 2 + lift); x.rotate((turn * Math.PI) / 180); x.drawImage(img, -r[2] / 2, -r[3] / 2); x.restore();
    });
    gl.bindTexture(gl.TEXTURE_2D, m.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m.sheet);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    m.was = sig;
  }

  private async takeFrame(reel: 'c' | 'b', n: number){
    const gl = this.gl;
    const got = await fetch(reel === 'c' ? campusFrame(n) : brainFrame(n));
    if (!got.ok) throw new Error(reel === 'c' ? `Frame ${n} of the campus film is not there: run "node between-assignments/film-campus.cjs" in promo/ first.` : `Frame ${n} of the brain film is not there: run "node between-assignments/film-brain.cjs" in promo/ first.`);
    const img = await createImageBitmap(await got.blob());
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    img.close();
    this.reels.set(reel + n, t);
    for (const [k, old] of this.reels) if (this.reels.size > 6 && k !== reel + n){ gl.deleteTexture(old); this.reels.delete(k); }
  }

  private target(w: number, h: number, depth = false): Target {
    const gl = this.gl, tex = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, this.deep ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, this.deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (depth){                                     // the 3D Body's solid heart hides what is behind it
      const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('The browser would not make a picture to draw into.');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return {fbo, tex, w, h};
  }
  private into(t: Target | null){
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    const w = t ? t.w : gl.drawingBufferWidth, h = t ? t.h : gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    return [w, h] as const;
  }
  private fill(){ const gl = this.gl; gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // One drawing of the scenes, into this.scene.
  private paint(s: Shot){
    const gl = this.gl, [w, h] = this.into(this.scene);
    gl.disable(gl.BLEND);
    if (s.room){
      const o = s.room;
      this.room.use().f('uRes', w, h).f('uT', s.t).f('uFlood', o.flood).f('uRing', ...o.ring).f('uInner', o.inner).f('uArc', ...o.arc).f('uFill', o.fill)
        .f('uGlass', o.glass).f('uMorph', o.morph).f('uRot', ...o.rot).f('uWord', ...o.word).f('uDig', ...o.dig).f('uTwirl', o.twirl).f('uZoom', o.zoom).f('uEcho', ...o.echo)
        .tex('uTxt', 0, this.txt);
      this.fill();
    } else if (s.tunnel){
      const o = s.tunnel;
      this.tunnel.use().f('uRes', w, h).f('uT', s.t).f('uA', o.a).f('uB', o.b).f('uTravel', o.travel).f('uTwist', o.twist).f('uSpin', o.spin).f('uGlow', o.glow)
        .f('uTwirl', o.twirl).f('uZoom', o.zoom).f('uGainT', o.gain);
      this.fill();
    } else if (s.wall){
      const o = s.wall;
      this.wall.use().f('uRes', w, h).f('uT', s.t).f('uCells', o.cells).f('uFlip0', o.flip).f('uTilt', ...o.tilt).f('uKal', o.kal).f('uRotK', o.rot).f('uGainW', o.gain)
        .f('uRect', NAME.x, NAME.y, NAME.w, NAME.h).f('uName', ...o.name).tex('uCards', 0, this.cards).tex('uTitle', 1, this.name);
      this.fill();
    } else if (s.film && this.reels.has('c' + s.film.n)){
      this.filmP.use().f('uRes', w, h).f('uGainM', s.film.gain).tex('uFilm', 0, this.reels.get('c' + s.film.n)!);
      this.fill();
    } else if (s.brain && this.reels.has('b' + s.brain.n)){
      this.brainP.use().f('uRes', w, h).f('uGainM', s.brain.gain).tex('uFilm', 0, this.reels.get('b' + s.brain.n)!);
      this.fill();
    } else if (s.face && this.smiley){
      const o = s.face, m = this.smiley, at = smileyPlace(o);
      this.paintSmiley(o);
      this.faceP.use().f('uRes', w, h).f('uT', s.t).f('uRect', ...at.rect).f('uPivot', ...at.pivot).f('uTilt', o.tilt)
        .f('uTap', ...at.point(o.tap[0], o.tap[1])).f('uHead', ...at.point(240, 268)).f('uTaps', o.taps[0], o.taps[1]).f('uDive', o.dive).f('uGainP', o.gain).f('uHalo', o.halo).f('uUnit', o.size).tex('uPic', 0, m.tex);
      this.fill();
    } else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (s.body && this.body) this.paintBody(s.body);
    if (s.title || s.dust || s.flight || s.film){ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
    if (s.film && this.track){
      // fireworks over a finished building's roof: three rockets, one after the other, opening in its area's colour and gold
      gl.bindVertexArray(this.points);
      for (const [k, age] of s.film.fire){
        const at = this.track.roofs[k]?.[s.film.n];
        if (!at || !at[2]) continue;
        [[0, -250, 8, 34], [-170, -150, 15, 26], [185, -185, 22, 29]].forEach(([dx, dy, late, big], i) => {
          this.fire.use().f('uRes', w, h).f('uT', s.t).f('uBurst', at[0] + dx, at[1] + dy, age - late, big).f('uFrom', at[0], at[1]).f('uHue', ...(AREA[k] ?? [1, 0.8, 0.5]))
            .f('uKind', i === 1 ? 1 : 0, (k.charCodeAt(0) % 13) + i * 0.37);
          gl.drawArrays(gl.POINTS, 0, 2601);       // a flash, and 260 sparks of 10 points each
        });
      }
    }
    if (s.flight && s.flight.gain > 0){
      const o = s.flight;
      this.flight.use().f('uRes', w, h).f('uTravel', o.travel).f('uSpin', o.spin).f('uGainF', o.gain).tex('uCards', 0, this.cards);
      gl.bindVertexArray(this.quads); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, PAIRS * 2);
    }
    if (s.title && s.title.gain > 0){
      const o = s.title;
      this.title.use().f('uRes', w, h).f('uT', s.t).f('uRect', NAME.x, NAME.y, NAME.w, NAME.h).f('uBlur', o.blur).f('uLight', ...o.light).f('uRays', o.rays).f('uGain', o.gain).f('uSweep', o.sweep)
        .tex('uTitle', 0, this.name);
      this.fill();
    }
    if (s.dust && s.dust.gain > 0){
      const o = s.dust;
      if (o.m2 > 0){
        this.fog.use().f('uRes', w, h).f('uT', s.t).f('uDolly', o.dolly).f('uRoll', o.roll).f('uAlt', o.alt).f('uCity', o.m2).f('uWarm', o.warm).f('uGainG', o.gain * 0.16).f('uEnd', o.end); this.fill();
      }
      this.dust.use().f('uRes', w, h).f('uT', s.t).f('uM1', o.m1).f('uM2', o.m2).f('uM3', this.body ? o.m3 : 0).f('uReal', ...o.real).f('uYawH', o.yawH).f('uBeat', o.beat).f('uLit', o.lit).f('uDolly', o.dolly)
        .f('uRoll', o.roll).f('uSway', o.sway).f('uAlt', o.alt).f('uFront', o.front).f('uPulse', o.pulse).f('uWarm', o.warm).f('uGainD', o.gain).f('uDof', o.dof).f('uShow', o.show);
      gl.bindVertexArray(this.points); gl.drawArrays(gl.POINTS, 0, POINTS);
      if (o.m2 > 0.3){
        const lit = o.gain * Math.min(1, (o.m2 - 0.3) / 0.4);
        this.signs.forEach((g, i) => {
          this.label.use().f('uRes', w, h).f('uGrid', i ? 4 : 2, i ? 16 : 8).f('uDolly', o.dolly).f('uRoll', o.roll).f('uSway', o.sway).f('uAlt', o.alt).f('uFront', o.front)
            .f('uGainL', lit * (i ? 0.95 : 1.5)).f('uWhite', i ? 1 : 0).tex('uCards', 0, i ? this.cards : this.lights);
          gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.count);
        });
      }
    }
    gl.disable(gl.BLEND);
  }

  // The 3D Body. The heart is drawn first as a solid thing, when the shot asks for that; then every group that has
  // begun, as glass: light added to light, hidden only where the solid heart is in front.
  private paintBody(o: Body){
    const gl = this.gl, b = this.body!;
    const sig = o.marks.map((m) => `${m[0]}:${m[1].toFixed(3)}:${m[2].toFixed(3)}`).join(',');
    if (sig !== b.was){
      b.live.fill(0);
      for (const [id, flash, named] of o.marks){
        // a structure of many pieces, one inside another (the liver's 60, the lungs' 280), is lit less a piece: together they are as bright as a single one
        const list = b.named.get(id) ?? [], share = list.length > 3 ? 1.7 / Math.sqrt(list.length) : 1;
        for (const piece of list){ b.live[piece * 4] = flash * share; b.live[piece * 4 + 1] = named * share; }
      }
      gl.bindTexture(gl.TEXTURE_2D, b.c); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, b.rows, gl.RGBA, gl.FLOAT, b.live);
      b.was = sig;
    }
    // the rings of light on the floor, one set under each figure
    if (o.floor > 0){
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(this.quads);
      for (const shift of o.explode > 0.02 ? [...new Set(o.aside)] : [0]){
        this.floor.use().m4('uMvp', o.mvp).f('uSideways', ...o.sideways).f('uShift', shift * o.explode).f('uT', o.turn).f('uGainR', o.floor * 0.5);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);
    }
    const p = this.bodyP.use().m4('uMvp', o.mvp).f('uSideways', ...o.sideways).fv('uAside', o.aside).f('uLo', ...b.json.lo).f('uSize', ...b.json.hi.map((x, k) => x - b.json.lo[k])).f('uHeart', ...HEART).f('uMid', ...MID).f('uEye', ...o.eye).f('uLight', ...o.light)
      .fv('uGrow', o.grow).fv('uGain', o.gain).f('uBeat', o.beat).f('uExplode', o.explode).f('uGather', o.gather).f('uFar', FAR).f('uFill', o.fill).f('uRim', o.rim).f('uScan', o.scan)
      .tex('uPieceA', 0, b.a).tex('uPieceB', 1, b.b).tex('uPieceC', 2, b.c);
    gl.bindVertexArray(b.vao);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    const run = (g: number) => { const r = b.runs[g]; if (r.count && o.gain[g] > 0 && o.grow[g] > 0) gl.drawElements(gl.TRIANGLES, r.count, gl.UNSIGNED_INT, r.first * 4); };
    const solid = o.solid > 0.5;
    if (solid){ gl.disable(gl.BLEND); gl.depthMask(true); p.f('uSolid', 1); run(HEART_GROUP); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); p.f('uSolid', 0);
    for (let g = 0; g < GROUPS; g++) if (!(solid && g === HEART_GROUP)) run(g);
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  }

  // `at` gives the shot for any moment, whole frame or between two.
  draw(at: (f: number) => Shot, f: number){
    const gl = this.gl, main = at(f);
    const dark = main.post.fade <= 0 && main.post.flash <= 0;
    const many = !dark && main.blur > 0 && this.samples > 1 ? Math.max(1, Math.min(this.samples, main.samples ?? this.samples)) : 1;
    if (many > 1){ this.into(this.sum); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    for (let i = 0; i < many && !dark; i++){
      this.paint(many === 1 ? main : at(f + ((i + 0.5) / many - 0.5) * main.blur));
      if (many > 1){
        const [w, h] = this.into(this.sum);
        gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / many); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE);
        this.copy.use().f('uRes', w, h).tex('uSrc', 0, this.scene.tex); this.fill();
        gl.disable(gl.BLEND);
      }
    }
    const src = many > 1 ? this.sum : this.scene;
    const p = main.post, glow = !dark && (p.bloom[0] > 0 || p.bloom[1] > 0 || p.hal > 0), streaky = !dark && p.streak > 0;
    if (glow){
      let [w, h] = this.into(this.a1);
      this.bright.use().f('uRes', w, h).f('uStep', 1 / src.w, 1 / src.h).f('uThr', p.thr).tex('uSrc', 0, src.tex); this.fill();
      const soften = (a: Target, b: Target, turns: number) => {
        for (let i = 0; i < turns; i++){
          [w, h] = this.into(b); this.blurP.use().f('uRes', w, h).f('uDir', 1 / w, 0).tex('uSrc', 0, a.tex); this.fill();
          [w, h] = this.into(a); this.blurP.use().f('uRes', w, h).f('uDir', 0, 1 / h).tex('uSrc', 0, b.tex); this.fill();
        }
      };
      soften(this.a1, this.a2, 2);
      [w, h] = this.into(this.b1); this.copy.use().f('uRes', w, h).tex('uSrc', 0, this.a1.tex); this.fill();
      soften(this.b1, this.b2, 2);
    }
    if (streaky){
      // only what is brighter than the glow asks for, pulled out along its row: once near, once far
      let [w, h] = this.into(this.s1);
      this.bright.use().f('uRes', w, h).f('uStep', 1 / src.w, 1 / src.h).f('uThr', Math.max(0.85, p.thr + 0.3)).tex('uSrc', 0, src.tex); this.fill();
      [w, h] = this.into(this.s2); this.streakP.use().f('uRes', w, h).f('uStep', 1.5).tex('uSrc', 0, this.s1.tex); this.fill();
      [w, h] = this.into(this.s1); this.streakP.use().f('uRes', w, h).f('uStep', 5).tex('uSrc', 0, this.s2.tex); this.fill();
    }
    const [w, h] = this.into(null);
    if (dark){ gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.flush(); return; }
    this.post.use().f('uRes', w, h).f('uT', main.t).f('uBloom', glow ? p.bloom[0] : 0, glow ? p.bloom[1] : 0).f('uCA', p.ca).f('uGlitch', p.glitch).f('uFlash', p.flash).f('uFade', p.fade)
      .f('uGrain', p.grain).f('uVig', p.vig).f('uPunch', p.punch).f('uShake', ...p.shake).f('uStreak', streaky ? p.streak : 0).f('uHal', glow ? p.hal : 0).f('uGrade', p.grade).f('uLeak', p.leak)
      .tex('uScene', 0, src.tex).tex('uBloomA', 1, this.a1.tex).tex('uBloomB', 2, this.b1.tex).tex('uStreakT', 3, this.s1.tex);
    this.fill();
    gl.flush();
  }
}
