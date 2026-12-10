// The picture behind "Between assignments": one WebGL2 canvas, drawn fresh
// for every frame from that frame's numbers alone (nothing carried between
// frames, so any frame renders the same on any machine).
//
// A frame is a Shot: which scenes are on (the room, the tunnel and the words
// that fly up it, the name in lights, the dust that is the heart and then the
// city, the wall of cards) and their numbers. The scenes are
// drawn into a picture that can hold light brighter than white; where a
// shot moves fast it is drawn several times across the frame and averaged
// (motion blur); then one last pass adds the glow, the colour fringes, the
// grain and the break-up at the end.
//
// The shaders are in glsl.ts. All positions are in the video's own pixels,
// 1920 x 1080, y down.

import {FRIENDS} from './friends';
import {FS_BLUR, FS_BRIGHT, FS_COPY, FS_DUST, FS_FLIGHT, FS_FOG, FS_LABEL, FS_POST, FS_ROOM, FS_TITLE, FS_TUNNEL, FS_WALL, VS_DUST, VS_FLIGHT, VS_FULL, VS_LABEL} from './glsl';
import {buildCity, cityPoints, citySigns, dice, heartPoint} from './shapes';
import type {Sign} from './shapes';

export const W = 1920, H = 1080;
export const NAME = {x: 960, y: 520, w: 1760, h: 440};        // where the name in lights sits

export type Room = {flood: number; ring: [number, number, number]; inner: number; arc: [number, number]; fill: number; glass: number; morph: number; rot: [number, number]; word: [number, number]; dig: [number, number]; twirl: number; zoom: number; echo: [number, number, number]};
export type Tunnel = {a: number; b: number; travel: number; twist: number; spin: number; glow: number; twirl: number; zoom: number; gain: number};
export type Title = {blur: number; light: [number, number]; rays: number; gain: number; sweep: number};
export type Flight = {travel: number; spin: number; gain: number};
export type Dust = {m1: number; m2: number; yawH: number; beat: number; lit: number; dolly: number; roll: number; sway: number; alt: number; front: number; pulse: number; end: number; warm: number; gain: number; dof: number; show: number};
export type Wall = {cells: number; flip: number; tilt: [number, number]; kal: number; rot: number; gain: number; name: [number, number]};
export type Post = {bloom: [number, number]; thr: number; ca: number; glitch: number; flash: number; fade: number; grain: number; vig: number};
export type Shot = {t: number; room?: Room; tunnel?: Tunnel; flight?: Flight; title?: Title; dust?: Dust; wall?: Wall; post: Post; blur: number};

export type Faces = {sans: string; serif: string};
export const GLASS_WORD = 'ONCE', GLASS_NUMBER = '11';
const POINTS = 220000, PAIRS = 34;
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
  private copy: Prog; private bright: Prog; private blurP: Prog; private post: Prog;
  private txt: WebGLTexture; private name: WebGLTexture; private cards: WebGLTexture; private lights: WebGLTexture;
  private scene: Target; private sum: Target; private a1: Target; private a2: Target; private b1: Target; private b2: Target;

  constructor(canvas: HTMLCanvasElement, faces: Faces, samples: number){
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, preserveDrawingBuffer: true});
    if (!gl) throw new Error('This browser gave no WebGL2: the video needs it.');
    this.gl = gl; this.samples = samples;
    this.deep = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');

    const full = (name: string, fs: string) => new Prog(gl, name, VS_FULL, fs, ['aPos']);
    this.room = full('room', FS_ROOM); this.tunnel = full('tunnel', FS_TUNNEL); this.title = full('title', FS_TITLE); this.wall = full('wall', FS_WALL);
    this.fog = full('fog', FS_FOG); this.copy = full('copy', FS_COPY); this.bright = full('bright', FS_BRIGHT); this.blurP = full('blur', FS_BLUR); this.post = full('post', FS_POST);
    this.dust = new Prog(gl, 'dust', VS_DUST, FS_DUST, ['aTxt', 'aHeart', 'aNorm', 'aCity', 'aSeed']);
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

    // The room's two rows: the word that slides behind the glass, the number inside it.
    this.txt = paper(1024, 768, (x) => {
      x.textAlign = 'center'; x.font = `900 320px ${faces.sans}`; spaced(x, -10);
      x.fillText(GLASS_WORD, 512 - 5, 192 + 12); x.fillText(GLASS_NUMBER, 512 - 5, 576 + 12);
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
        let px = 88; x.font = `800 ${px}px ${faces.sans}`; spaced(x, -1.5);
        const w = x.measureText(text).width; if (w > 470) px = Math.floor(px * 470 / w);
        x.font = `800 ${px}px ${faces.sans}`;
        x.fillText(text, (i % 4) * 512 + 256, (Math.floor(i / 4) + side * 8) * 128 + 68);
      }
    }, {levels: true}).t;

    // ---- the flight: a card of light for each word, and one for what it means, hung under it
    const fr = dice(31), cells = new Float32Array(PAIRS * 2 * 8);
    for (let i = 0; i < PAIRS; i++){
      const ang = i * 2.39996 + fr() * 0.5, far = 330 + fr() * 420, along = (i + fr() * 0.6) / PAIRS, high = 92 + fr() * 38, word = (i * 7) % 32;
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
        let px = 150; x.font = `800 ${px}px ${faces.sans}`; spaced(x, 10);
        const w = x.measureText(text).width; if (w > 930) px = Math.floor(px * 930 / w);
        x.font = `800 ${px}px ${faces.sans}`;
        x.fillText(text, (i % 2) * 1024 + 512 + 5, Math.floor(i / 2) * 256 + 134);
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
    this.scene = this.target(w, h); this.sum = this.target(w, h);
    this.a1 = this.target(480, 270); this.a2 = this.target(480, 270);
    this.b1 = this.target(160, 90); this.b2 = this.target(160, 90);
  }

  private target(w: number, h: number): Target {
    const gl = this.gl, tex = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, this.deep ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, this.deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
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
    } else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (s.title || s.dust || s.flight){ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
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
      this.dust.use().f('uRes', w, h).f('uT', s.t).f('uM1', o.m1).f('uM2', o.m2).f('uYawH', o.yawH).f('uBeat', o.beat).f('uLit', o.lit).f('uDolly', o.dolly)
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

  // `at` gives the shot for any moment, whole frame or between two.
  draw(at: (f: number) => Shot, f: number){
    const gl = this.gl, main = at(f);
    const dark = main.post.fade <= 0 && main.post.flash <= 0;
    const many = !dark && main.blur > 0 && this.samples > 1 ? this.samples : 1;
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
    const p = main.post, glow = !dark && (p.bloom[0] > 0 || p.bloom[1] > 0);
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
    const [w, h] = this.into(null);
    if (dark){ gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.flush(); return; }
    this.post.use().f('uRes', w, h).f('uT', main.t).f('uBloom', glow ? p.bloom[0] : 0, glow ? p.bloom[1] : 0).f('uCA', p.ca).f('uGlitch', p.glitch).f('uFlash', p.flash).f('uFade', p.fade)
      .f('uGrain', p.grain).f('uVig', p.vig).tex('uScene', 0, src.tex).tex('uBloomA', 1, this.a1.tex).tex('uBloomB', 2, this.b1.tex);
    this.fill();
    gl.flush();
  }
}
