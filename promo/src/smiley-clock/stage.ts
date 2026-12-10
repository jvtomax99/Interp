// The picture behind "Smiley vs the clock": one WebGL2 canvas, drawn fresh
// for every frame from that frame's numbers alone (no state carried between
// frames, so any frame renders the same on any machine).
//
// Two passes: (1) a full-screen shader: the dark room, the liquid gradient,
// the giant word, the glass ball that bends them, Dr. Smiley; (2) the dust:
// points that leave the ball and settle into words.
//
// All positions are in the video's own pixels, 1080 x 1920, y down.

export const W = 1080, H = 1920;

const VS_FULL = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0., 1.); }`;

const FS_FULL = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uT;
uniform float uFlood;    // how far the gradient has spread from him, 0..1
uniform float uDim;      // the room going dark again, 0..1
uniform float uFlash;    // the pop
uniform vec4 uOrb;       // centre x, y, radius, opacity
uniform vec4 uSm;        // his box: centre x, y, size, tilt (radians)
uniform sampler2D uSmTex;
uniform sampler2D uTxt;
uniform vec4 uTxtBand;   // scroll x, top y, period width, height
uniform float uTxtA;
out vec4 o;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return s; }

// The liquid gradient: the Hub's navy and cyan, warmed with violet, rose and amber.
vec3 grad(vec2 p){
  vec2 q = p / 1000.;
  vec2 w = vec2(fbm(q * 1.3 + vec2(0., uT * .16)), fbm(q * 1.3 + vec2(5.2, -uT * .13)));
  float n = fbm(q * 1.1 + 1.7 * w + uT * .04);
  float m = fbm(q * .9 - 1.5 * w.yx + 7.3);
  vec3 navy = vec3(.16, .2, .62), cyan = vec3(.0, .74, .93), violet = vec3(.56, .36, .98), rose = vec3(1., .42, .66), amber = vec3(1., .7, .3);
  vec3 c = mix(navy, violet, smoothstep(.28, .62, n));
  c = mix(c, cyan, smoothstep(.42, .74, m) * .9);
  c = mix(c, rose, smoothstep(.5, .78, n * 1.15 + .25 * w.x - .1));
  c = mix(c, amber, smoothstep(.6, 1.05, m * n * 2.6) * .85);
  return c;
}

float textMask(vec2 p){
  vec2 t = vec2((p.x - uTxtBand.x) / uTxtBand.z, (p.y - uTxtBand.y) / uTxtBand.w);
  if (t.y < 0. || t.y > 1.) return 0.;
  return texture(uTxt, vec2(fract(t.x), t.y)).r * uTxtA;
}

vec3 room(vec2 p){
  float d = distance(p, uSm.xy);
  vec3 dark = vec3(.035, .055, .1) + vec3(.1, .13, .36) * smoothstep(900., 0., d) * .55;
  float reach = uFlood * 2600.;
  float lit = smoothstep(reach, reach - 320., distance(p, uOrb.xy)) * step(.001, uFlood);
  vec3 g = grad(p);
  vec3 c = mix(dark, g, lit);
  return mix(c, dark + g * .05, uDim);
}

vec4 smiley(vec2 p){
  float s = uSm.z; if (s < 1.) return vec4(0.);
  vec2 q = p - uSm.xy, piv = vec2(0., .4 * s);
  float ca = cos(-uSm.w), sa = sin(-uSm.w);
  q -= piv; q = vec2(ca * q.x - sa * q.y, sa * q.x + ca * q.y); q += piv;
  vec2 l = q / s * 112. + 60.;                       // the app's own drawing units
  if (l.x < 4. || l.x > 116. || l.y < 4. || l.y > 116.) return vec4(0.);
  vec2 uv = vec2((l.x - 14.) / 106., (l.y - .8) / 132.5);
  if (uv.x < 0. || uv.x > 1.) return vec4(0.);
  return texture(uSmTex, uv) * smoothstep(116., 109., l.y);   // his coat fades out, no hard edge
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * (1080. / uRes.x);
  vec3 c = room(p);
  c = mix(c, vec3(.05, .06, .22), textMask(p));

  float R = uOrb.z;
  vec2 d = (p - uOrb.xy) / max(R, 1.);
  float r = length(d);
  // its soft shadow on the gradient
  if (R > 1.) c *= 1. - .22 * uOrb.w * smoothstep(1.35, .9, length((p - uOrb.xy - vec2(0., .1 * R)) / R)) * step(1., r);
  vec4 sm = smiley(p);
  if (R > 1. && r < 1.){
    float z = sqrt(1. - r * r);
    vec3 n = vec3(d, z);
    // The lens: the middle magnifies, the rim pulls in what is beside the ball.
    float k = .52 + .95 * r * r * r;
    vec2 s0 = uOrb.xy + d * R * k;
    vec3 g = room(s0);
    float tr = textMask(uOrb.xy + d * R * (k * 1.045));
    float tg = textMask(s0);
    float tb = textMask(uOrb.xy + d * R * (k * .955));
    vec3 ink = vec3(.05, .06, .22);
    vec3 in_ = vec3(mix(g.r, ink.r, tr), mix(g.g, ink.g, tg), mix(g.b, ink.b, tb));
    in_ = mix(in_, vec3(1.), .07);                          // a breath of milk in the glass
    in_ = in_ * (1. - sm.a) + sm.rgb;                       // he floats inside it
    float fres = pow(1. - z, 2.6);
    in_ += vec3(.95, .97, 1.) * fres * .5;
    in_ *= mix(1., .86, smoothstep(.72, .97, r) * (1. - smoothstep(.97, 1., r)));
    vec3 L = normalize(vec3(-.48, -.62, .62));
    in_ += vec3(1.) * pow(max(dot(n, L), 0.), 46.) * .95;                 // the window
    in_ += vec3(1., .96, .98) * pow(max(dot(n, normalize(vec3(-.2, -.75, .63))), 0.), 9.) * .14;
    in_ += vec3(.8, .9, 1.) * pow(max(dot(n, normalize(vec3(.55, .62, .56))), 0.), 14.) * .2;   // light coming through
    in_ += vec3(1.) * smoothstep(.955, .99, r) * .28;                   // the rim
    float edge = 1. - smoothstep(1. - 2.5 / R, 1., r);
    c = mix(c, in_, edge * uOrb.w);
    // while the ball fades, he must not vanish with it
    c = mix(c, c * (1. - sm.a) + sm.rgb, 1. - uOrb.w);
  } else {
    c = c * (1. - sm.a) + sm.rgb;
  }
  c += vec3(1., .96, .9) * uFlash * smoothstep(1100., 0., distance(p, uOrb.xy));
  c *= 1. - .28 * smoothstep(.55, 1.25, length((p - vec2(540., 960.)) / vec2(760., 1250.)));
  c += (hash(p + uT * 60.) - .5) * .028;
  o = vec4(c, 1.);
}`;

const VS_DUST = `#version 300 es
in vec2 aSrc;    // where it sat in the ball, as a point in the unit disc
in vec2 aTo1;    // its place in the first word
in vec2 aTo2;    // its place in the second
in vec2 aSeed;
uniform vec2 uRes;
uniform float uT, uP1, uP2;
uniform vec4 uOrb;
out vec3 vCol;
out float vA;
float ez(float x){ x = clamp(x, 0., 1.); return x * x * x * (x * (6. * x - 15.) + 10.); }
void main(){
  vec2 src = uOrb.xy + aSrc * uOrb.z;
  float e1 = ez(uP1 * 1.7 - aSeed.x * .7);
  float e2 = ez(uP2 * 1.7 - aSeed.y * .7);
  // out of the ball: thrown outward and round, then drawn in to the word
  vec2 dir = normalize(aSrc + vec2(.0001));
  vec2 perp = vec2(-dir.y, dir.x);
  float arc = sin(e1 * 3.14159);
  vec2 pos = mix(src, aTo1, e1) + dir * arc * (240. + 520. * aSeed.y) + perp * arc * (160. + 380. * aSeed.x) * (1. - e1);
  // into the second word: a swirl round the middle of the first
  vec2 mid = vec2(540., 1010.);
  vec2 a = aTo1 - mid;
  float sw = sin(e2 * 3.14159);
  float ang = sw * (1.4 + 2.2 * aSeed.x);
  vec2 swirl = mid + mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * a * (1. + sw * (.5 + aSeed.y));
  pos = mix(pos, mix(swirl, aTo2, e2), step(.0001, uP2));
  // at rest it still breathes
  float rest = e1 * (1. - sw);
  pos += rest * 1.6 * vec2(sin(uT * 2.3 + aSeed.x * 60.), cos(uT * 1.9 + aSeed.y * 60.));
  gl_Position = vec4(pos.x / 540. - 1., 1. - pos.y / 960., 0., 1.);
  float big = step(.93, aSeed.x * .5 + aSeed.y * .5 + .02 * sin(aSeed.x * 90.));
  float moving = arc + sw;
  gl_PointSize = (2.2 + 2.2 * aSeed.y + big * 9. + moving * 2.5) * uRes.x / 1080.;
  vec3 warm = mix(vec3(1., .62, .28), vec3(1., .45, .7), aSeed.x);
  vec3 cool = mix(vec3(.3, .85, 1.), vec3(.62, .5, 1.), aSeed.y);
  vec3 dust = mix(warm, cool, step(.55, fract(aSeed.x * 7.3 + aSeed.y * 3.1)));
  vCol = mix(dust, vec3(1., .93, .8), rest * .6);
  vA = (big > .5 ? .035 : .3) * smoothstep(0., .04, uP1) * (.75 - .12 * rest + .7 * moving);
}`;

const FS_DUST = `#version 300 es
precision highp float;
in vec3 vCol; in float vA;
out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5) * 2.;
  float a = smoothstep(1., .15, d) * vA;
  o = vec4(vCol * a, a);
}`;

export type Frame = {
  t: number; flood: number; dim: number; flash: number;
  orb: [number, number, number, number];
  smiley: {cx: number; cy: number; size: number; tilt: number; face: number; brow: number};
  textX: number; textA: number;
  p1: number; p2: number;
};

const N_DUST = 90000;
// A fixed dice roll: the same dust every render.
function rng(seed: number){ let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Where the dust lands for a word: the inked pixels of the word itself.
function wordPoints(lines: string[], font: string, size: number, cy: number, n: number, rand: () => number): Float32Array {
  const c = document.createElement('canvas'); c.width = W; c.height = 700;
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${size}px ${font}`;
  if ('letterSpacing' in x) (x as any).letterSpacing = '-4px';
  const lh = size * 0.98;
  lines.forEach((l, i) => x.fillText(l, W / 2, 350 + (i - (lines.length - 1) / 2) * lh));
  const px = x.getImageData(0, 0, W, 700).data;
  const on: number[] = [];
  for (let i = 0; i < W * 700; i++) if (px[i * 4 + 3] > 140) on.push(i);
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++){
    const k = on.length ? on[Math.floor(rand() * on.length)] : 0;
    out[i * 2] = (k % W) + rand();
    out[i * 2 + 1] = Math.floor(k / W) + rand() + cy - 350;
  }
  return out;
}

export type Art = {base: HTMLImageElement; face: HTMLImageElement; browL: HTMLImageElement; browR: HTMLImageElement};

export class Stage {
  gl: WebGL2RenderingContext;
  full: WebGLProgram; dust: WebGLProgram;
  vaoFull: WebGLVertexArrayObject; vaoDust: WebGLVertexArrayObject;
  smTex: WebGLTexture; txtTex: WebGLTexture;
  smCanvas: HTMLCanvasElement; art: Art; period = 1; lastFace = -1; lastBrow = 99;

  constructor(canvas: HTMLCanvasElement, art: Art, font: string){
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, preserveDrawingBuffer: true});
    if (!gl) throw new Error('This browser gave no WebGL2: the video needs it.');
    this.gl = gl; this.art = art;
    this.full = this.program(VS_FULL, FS_FULL);
    this.dust = this.program(VS_DUST, FS_DUST);

    this.vaoFull = gl.createVertexArray()!; gl.bindVertexArray(this.vaoFull);
    this.buffer(this.full, 'aPos', new Float32Array([-1, -1, 3, -1, -1, 3]), 2);

    const rand = rng(20261210);
    const src = new Float32Array(N_DUST * 2), seed = new Float32Array(N_DUST * 2);
    for (let i = 0; i < N_DUST; i++){
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand());
      src[i * 2] = Math.cos(a) * r; src[i * 2 + 1] = Math.sin(a) * r;
      seed[i * 2] = rand(); seed[i * 2 + 1] = rand();
    }
    this.vaoDust = gl.createVertexArray()!; gl.bindVertexArray(this.vaoDust);
    this.buffer(this.dust, 'aSrc', src, 2);
    this.buffer(this.dust, 'aSeed', seed, 2);
    this.buffer(this.dust, 'aTo1', wordPoints(['POISONED.'], font, 178, 1010, N_DUST, rand), 2);
    this.buffer(this.dust, 'aTo2', wordPoints(['NOT', 'DRUNK.'], font, 252, 1010, N_DUST, rand), 2);
    gl.bindVertexArray(null);

    // The giant word behind the ball, drawn once, repeated sideways by the shader.
    const tc = document.createElement('canvas'); const tx = tc.getContext('2d')!;
    const fs = 400; tx.font = `900 ${fs}px ${font}`;
    this.period = Math.min(4096, Math.ceil(tx.measureText('INTOXICADO').width + 420));
    tc.width = this.period; tc.height = 512;
    tx.fillStyle = '#000'; tx.fillRect(0, 0, tc.width, 512);
    tx.fillStyle = '#fff'; tx.font = `900 ${fs}px ${font}`; tx.textBaseline = 'middle';
    if ('letterSpacing' in tx) (tx as any).letterSpacing = '-10px';
    tx.fillText('INTOXICADO', 0, 270);
    this.txtTex = this.texture(gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);

    this.smCanvas = document.createElement('canvas'); this.smCanvas.width = 480; this.smCanvas.height = 600;
    this.smTex = this.texture(gl.CLAMP_TO_EDGE);
  }

  private program(vs: string, fs: string){
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const){
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program: ' + gl.getProgramInfoLog(p));
    return p;
  }
  private buffer(prog: WebGLProgram, name: string, data: Float32Array, size: number){
    const gl = this.gl, loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    if (loc >= 0){ gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); }
  }
  private texture(wrap: number){
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  // Dr. Smiley as the app draws him (features/smiley-engine.js, drSmileyArt):
  // his head, one face frame from the strip, his two brows over it.
  private drawSmiley(face: number, brow: number){
    if (face === this.lastFace && brow === this.lastBrow) return;
    this.lastFace = face; this.lastBrow = brow;
    const x = this.smCanvas.getContext('2d')!, k = 480 / 106, a = this.art;
    x.clearRect(0, 0, 480, 600);
    x.drawImage(a.base, 0, 0, 480, 600);
    x.drawImage(a.face, 302 * face, 0, 302, 222, (31.667 - 14) * k, (47.617 - .8) * k, 66.692 * k, 49.025 * k);
    x.drawImage(a.browL, (33.875 - 14) * k, (39.446 - .8 - brow) * k, 28.708 * k, 14.354 * k);
    x.drawImage(a.browR, (73.625 - 14) * k, (42.758 - .8 - brow) * k, 27.604 * k, 19.875 * k);
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.smTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.smCanvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  draw(f: Frame){
    const gl = this.gl, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    this.drawSmiley(f.smiley.face, f.smiley.brow);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(this.full);
    const u = (n: string) => gl.getUniformLocation(this.full, n);
    gl.uniform2f(u('uRes'), w, h); gl.uniform1f(u('uT'), f.t);
    gl.uniform1f(u('uFlood'), f.flood); gl.uniform1f(u('uDim'), f.dim); gl.uniform1f(u('uFlash'), f.flash);
    gl.uniform4f(u('uOrb'), ...f.orb);
    gl.uniform4f(u('uSm'), f.smiley.cx, f.smiley.cy, f.smiley.size, f.smiley.tilt);
    gl.uniform4f(u('uTxtBand'), f.textX, f.orb[1] - 210, this.period, 512 * (420 / 512));
    gl.uniform1f(u('uTxtA'), f.textA);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.smTex); gl.uniform1i(u('uSmTex'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.txtTex); gl.uniform1i(u('uTxt'), 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(this.vaoFull); gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (f.p1 > 0){
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(this.dust);
      const d = (n: string) => gl.getUniformLocation(this.dust, n);
      gl.uniform2f(d('uRes'), w, h); gl.uniform1f(d('uT'), f.t);
      gl.uniform1f(d('uP1'), f.p1); gl.uniform1f(d('uP2'), f.p2);
      gl.uniform4f(d('uOrb'), f.orb[0], f.orb[1], Math.max(f.orb[2], 380), 1);
      gl.bindVertexArray(this.vaoDust); gl.drawArrays(gl.POINTS, 0, N_DUST);
      gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
    gl.flush();
  }
}
