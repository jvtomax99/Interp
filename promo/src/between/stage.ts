// The picture behind "Between assignments": one WebGL2 canvas, drawn fresh
// for every frame from that frame's numbers alone (nothing carried between
// frames, so any frame renders the same on any machine).
//
// One full-screen shader: the dark room, the liquid gradient that floods it,
// the giant word that slides behind the glass, and the ring. The ring is the
// same object all the way: a loading spinner, a ring, a disc, a glass ball,
// a glass ring turning in space.
//
// All positions are in the video's own pixels, 1920 x 1080, y down.

export const W = 1920, H = 1080;

const VS = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uT;
uniform float uFlood;     // how far the gradient has spread from the ring, 0..1
uniform vec3 uRing;       // centre x, y, radius
uniform float uInner;     // the hole, as a share of the radius (0 = a disc)
uniform vec2 uArc;        // how much of the ring is drawn (0..1), and its turn
uniform float uFill;      // flat cyan (0) to gradient-filled (1)
uniform float uGlass;     // flat shape (0) to glass body (1)
uniform float uMorph;     // glass ball (0) to glass ring (1)
uniform vec2 uRot;        // the glass ring's tumble: about x, about y
uniform sampler2D uTxt;   // two rows: one word each
uniform vec4 uBand;       // scroll x, row (0 or 1), period (screen px), opacity
out vec4 o;

const vec3 CYAN = vec3(.004, .722, .902);
const vec3 INK = vec3(.03, .04, .16);

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++){ s += a * noise(p); p = p * 1.9 + 17.; a *= .5; } return s / .875; }

// The liquid gradient: the Hub's cyan and navy, warmed with violet, rose and amber.
// Few octaves and wide blends on purpose: soft like light, never blotchy.
vec3 grad(vec2 p){
  vec2 q = p / 1500.;
  vec2 w = vec2(fbm(q * 1.1 + vec2(0., uT * .11)), fbm(q * 1.1 + vec2(5.2, -uT * .09)));
  float n = fbm(q * .9 + 1.5 * w + uT * .03);
  float m = fbm(q * .8 - 1.3 * w.yx + 7.3);
  vec3 c = mix(vec3(.2, .22, .78), vec3(.6, .4, 1.), smoothstep(.2, .7, n));
  c = mix(c, vec3(.1, .76, .96), smoothstep(.35, .8, m) * .85);
  c = mix(c, vec3(1., .46, .7), smoothstep(.42, .85, n * .9 + .35 * w.x));
  c = mix(c, vec3(1., .72, .36), smoothstep(.5, 1., m * n * 2.4 + .2 * w.y));
  return c;
}

float word(vec2 p){
  float top = uRing.y - 190.;
  float v = (p.y - top) / 380.;
  if (v < 0. || v > 1. || uBand.w <= 0.) return 0.;
  float u = fract((p.x - uBand.x) / uBand.z);
  return texture(uTxt, vec2(u, (v + uBand.y) * .5)).r * uBand.w;
}

vec3 room(vec2 p){
  float d = distance(p, uRing.xy);
  vec3 dark = vec3(.018, .024, .045) + vec3(.02, .05, .12) * smoothstep(1100., 0., d);
  float reach = uFlood * 2500.;
  float lit = smoothstep(reach, reach - 420., d) * step(.001, uFlood);
  return mix(dark, grad(p), lit);
}
vec3 scene(vec2 p){ return mix(room(p), INK, word(p)); }

mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float body(vec3 p){
  float ball = length(p) - 1.;
  vec3 q = p; q.yz = rot(uRot.x) * q.yz; q.xz = rot(uRot.y) * q.xz;
  float ring = length(vec2(length(q.xy) - .66, q.z)) - .34;
  return mix(ball, ring, uMorph);
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * (1920. / uRes.x);
  vec3 c = scene(p);
  float R = max(uRing.z, .001);
  vec2 d = (p - uRing.xy) / R;
  float r = length(d);
  float px = 1.6 / R;                                   // one screen pixel, in ring units

  // The flat ring: spinner, ring, disc.
  if (uGlass < 1.){
    float a = (1. - smoothstep(1. - px, 1. + px, r)) * smoothstep(uInner - px, uInner + px, r);
    float ang = fract((atan(d.y, d.x) - uArc.y) / 6.28318);
    a *= uArc.x >= 1. ? 1. : smoothstep(uArc.x, uArc.x - .04, ang) * smoothstep(0., .03, ang);
    vec3 face = mix(CYAN, grad(uRing.xy + d * R * 2.4) * 1.05, uFill);
    float halo = exp(-max(r - 1., 0.) * 3.2) * .16 + exp(-abs(r - 1.) * 14.) * .1;
    c += CYAN * halo * (1. - uGlass) * (1. - uFlood) * min(uArc.x * 3., 1.);
    c = mix(c, face, a * (1. - uGlass));
  }

  // The glass body: marched as a solid, then lit like glass.
  if (uGlass > 0. && r < 1.3){
    vec3 ro = vec3(d, 2.2), rd = vec3(0., 0., -1.);
    float t = 0., near = 9., hit = 0.;
    for (int i = 0; i < 56; i++){
      float s = body(ro + rd * t);
      near = min(near, s);
      if (s < .0015){ hit = 1.; break; }
      t += s * .9;
      if (t > 4.4) break;
    }
    float cov = max(hit, 1. - smoothstep(0., px * 1.5, near));
    if (cov > 0.){
      vec3 q = ro + rd * t;
      vec2 e = vec2(.004, 0.);
      vec3 n = normalize(vec3(body(q + e.xyy) - body(q - e.xyy), body(q + e.yxy) - body(q - e.yxy), body(q + e.yyx) - body(q - e.yyx)));
      float facing = clamp(n.z, 0., 1.);
      // What you see through it: pulled towards the edges, split a little by colour.
      float bend = R * (.2 + .62 * (1. - facing));
      vec2 at = p - n.xy * bend;
      vec3 g = room(at);
      vec3 through = vec3(mix(g.r, INK.r, word(p - n.xy * bend * 1.07)), mix(g.g, INK.g, word(at)), mix(g.b, INK.b, word(p - n.xy * bend * .93)));
      through = mix(through, vec3(1.), .06);
      float fres = pow(1. - facing, 2.8);
      vec3 col = through * (1. - .1 * fres) + vec3(.96, .98, 1.) * fres * .62;
      vec3 L1 = normalize(vec3(-.5, -.62, .6)), L2 = normalize(vec3(.62, .5, .6));
      vec3 hv = normalize(L1 + vec3(0., 0., 1.));
      col += vec3(1.) * pow(max(dot(n, hv), 0.), 90.) * 1.1;                     // the window
      col += vec3(1., .97, .98) * pow(max(dot(n, L1), 0.), 7.) * .13;            // its soft bloom
      col += vec3(.85, .93, 1.) * pow(max(dot(n, L2), 0.), 18.) * .22;           // light coming through
      col += grad(at + 300.) * pow(1. - facing, 1.4) * .16;                      // colour caught at the edge
      c = mix(c, col, cov * uGlass);
    }
  }

  c *= 1. - .34 * smoothstep(.5, 1.3, length((p - vec2(960., 540.)) / vec2(1250., 800.)));
  c += (hash(p + fract(uT) * 91.7) - .5) * .03;
  o = vec4(c, 1.);
}`;

export type Frame = {
  t: number; flood: number;
  ring: [number, number, number];
  inner: number; arc: [number, number]; fill: number;
  glass: number; morph: number; rot: [number, number];
  band: {x: number; row: number; a: number};
};

export const WORDS = ['ONCE', 'SANO'];   // the two words that pass behind the glass

export class Stage {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  vao: WebGLVertexArrayObject;
  tex: WebGLTexture;
  period = 1;

  constructor(canvas: HTMLCanvasElement, font: string){
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, preserveDrawingBuffer: true});
    if (!gl) throw new Error('This browser gave no WebGL2: the video needs it.');
    this.gl = gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const){
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program: ' + gl.getProgramInfoLog(p));
    this.prog = p;
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // The giant words, drawn once, one row each, repeated sideways by the shader.
    const c = document.createElement('canvas'), x = c.getContext('2d')!;
    const size = 400; x.font = `900 ${size}px ${font}`;
    this.period = Math.ceil(Math.max(...WORDS.map((w) => x.measureText(w).width)) + 300);
    c.width = this.period; c.height = 760;
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#fff'; x.font = `900 ${size}px ${font}`; x.textBaseline = 'middle';
    if ('letterSpacing' in x) (x as any).letterSpacing = '-12px';
    WORDS.forEach((w, i) => x.fillText(w, 0, 190 + i * 380 + 14));
    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  draw(f: Frame){
    const gl = this.gl, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.prog);
    const u = (n: string) => gl.getUniformLocation(this.prog, n);
    gl.uniform2f(u('uRes'), w, h); gl.uniform1f(u('uT'), f.t); gl.uniform1f(u('uFlood'), f.flood);
    gl.uniform3f(u('uRing'), ...f.ring); gl.uniform1f(u('uInner'), f.inner); gl.uniform2f(u('uArc'), ...f.arc);
    gl.uniform1f(u('uFill'), f.fill); gl.uniform1f(u('uGlass'), f.glass); gl.uniform1f(u('uMorph'), f.morph);
    gl.uniform2f(u('uRot'), ...f.rot);
    gl.uniform4f(u('uBand'), f.band.x, f.band.row, this.period, f.band.a);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u('uTxt'), 0);
    gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.flush();
  }
}
