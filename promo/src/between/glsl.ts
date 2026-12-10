// The shaders of "Between assignments". Every position is in the video's own
// pixels, 1920 x 1080, y down (the PX macro), so a draft at half size and the
// final at full size draw the same picture.

export const VS_FULL = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0., 1.); }`;

const COMMON = `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash11(float x){ return fract(sin(x * 91.3458) * 47453.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 1.93 + 17.; a *= .5; } return s / .9375; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// Winding the picture round a point: the nearer the point, the further it turns.
vec2 twirl(vec2 p, vec2 c, float amt){
  if (amt == 0.) return p;
  vec2 d = p - c; float r = length(d);
  return c + rot(amt * 3.2 * log(1. + 900. / (r + 30.))) * d;
}
// The liquid gradient: the Hub's sky blue leading, with periwinkle, lilac,
// rose and peach. Bright and soft on purpose, like light through fog.
vec3 grad(vec2 p, float t){
  vec2 q = p / 1250.;
  vec2 w = vec2(fbm(q * 1.15 + vec2(0., t * .1)), fbm(q * 1.15 + vec2(5.2, -t * .08)));
  float n = fbm(q + 1.7 * w + t * .03);
  float m = fbm(q * .8 - 1.5 * w.yx + 7.3);
  float k = fbm(q * 1.3 + 2.1 * w.yx + 3.7 - t * .02);
  vec3 c = mix(vec3(.31, .42, 1.), vec3(.16, .72, 1.), smoothstep(.36, .68, m));        // periwinkle to sky
  c = mix(c, vec3(.7, .44, 1.), smoothstep(.43, .68, n));                                // lilac
  c = mix(c, vec3(1., .4, .74), smoothstep(.49, .72, k));                                // rose
  c = mix(c, vec3(1., .7, .45), smoothstep(.61, .85, m * .55 + k * .65 + .12 * w.y));   // peach
  c = mix(c, vec3(.15, .17, .74), smoothstep(.6, .3, n + m * .35) * .6);                 // pools of indigo
  return c;
}
`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uT;
out vec4 o;
#define PX (vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * (1920. / uRes.x))
` + COMMON;

// ---------------------------------------------------------------- the room
// Act one. The dark room, the gradient that floods it, the word and the
// number that sit behind the glass, and the ring: spinner, ring, disc, glass
// ball, glass ring. Then the gradient winds into a spiral and the camera
// goes through the ring.
export const FS_ROOM = HEAD + `
uniform float uFlood;      // how far the gradient has spread from the ring, 0..1
uniform vec3 uRing;        // centre x, y, radius
uniform float uInner;      // the hole, as a share of the radius (0 = a disc)
uniform vec2 uArc;         // how much of the ring is drawn (0..1), and its turn
uniform float uFill;       // flat cyan (0) to gradient-filled (1)
uniform float uGlass;      // flat shape (0) to glass (1)
uniform float uMorph;      // glass ball (0) to glass ring (1)
uniform vec2 uRot;         // the glass ring's tumble: about x, about y
uniform sampler2D uTxt;    // two rows: the word, the number
uniform vec2 uWord;        // the word behind the glass: x offset from the ring, opacity
uniform vec2 uDig;         // the number inside the glass: opacity, scale
uniform float uTwirl;      // the gradient winding round the ring
uniform float uZoom;       // the gradient coming towards us
uniform vec3 uEcho;        // three thin rings thrown off the shape, each 0..1

const vec3 CYAN = vec3(.07, .74, .93);
const vec3 INK = vec3(.035, .03, .11);

float glyph(vec2 p, float row, vec2 centre, float h){
  vec2 uv = (p - centre) / vec2(h * 1024. / 384., h) + .5;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  return texture(uTxt, vec2(uv.x, (uv.y + row) * .5)).r;
}
float inkAt(vec2 p){
  float a = 0.;
  if (uWord.y > 0.) a = glyph(p, 0., uRing.xy + vec2(uWord.x, 0.), 330.) * uWord.y;
  if (uDig.x > 0.) a = max(a, glyph(p, 1., uRing.xy, 330. * uDig.y) * uDig.x);
  return a;
}
vec3 air(vec2 p){
  vec2 q = uRing.xy + (p - uRing.xy) / uZoom;
  return grad(twirl(q, uRing.xy, uTwirl), uT);
}
vec3 room(vec2 p){
  vec3 dark = vec3(.026, .028, .036);
  if (uFlood <= 0.) return dark;
  float reach = uFlood * 2800.;
  return mix(dark, air(p), smoothstep(reach, reach - 560., distance(p, uRing.xy)));
}
vec3 scene(vec2 p){ return mix(room(p), INK, inkAt(p)); }

float lamp(vec2 q, vec2 c, vec2 h, float soft){ vec2 k = abs(q - c) - h; return 1. - smoothstep(0., soft, max(k.x, k.y)); }
float body(vec3 p){
  float ball = length(p) - 1.;
  vec3 q = p; q.yz = rot(uRot.x) * q.yz; q.xz = rot(uRot.y) * q.xz;
  float ring = length(vec2(length(q.xy) - .66, q.z)) - .34;
  return mix(ball, ring, uMorph);
}

void main(){
  vec2 p = PX;
  vec3 c = scene(p);
  float R = max(uRing.z, .001);
  vec2 d = (p - uRing.xy) / R;
  float r = length(d);
  float aa = (1920. / uRes.x) * 1.2 / R;                 // one screen pixel, in ring units

  // Thin rings thrown off the shape when it changes.
  for (int i = 0; i < 3; i++){
    float e = uEcho[i];
    if (e > 0. && e < 1.){
      float rr = 1. + e * (.5 + .22 * float(i));
      float w = aa * 1.4 + .003;
      c += vec3(.5, .45, 1.) * (1. - e) * (1. - e) * (1. - smoothstep(0., w, abs(r - rr)));
    }
  }

  // The flat ring: spinner, ring, disc.
  if (uGlass < 1.){
    float a = (1. - smoothstep(1. - aa, 1. + aa, r)) * smoothstep(uInner - aa, uInner + aa, r);
    float ang = fract((atan(d.y, d.x) - uArc.y) / 6.28318);
    float lit = uArc.x >= 1. ? 1. : smoothstep(uArc.x, uArc.x - .04, ang) * smoothstep(0., .03, ang);
    vec3 face = mix(CYAN, grad(uRing.xy + d * R * 2.2 + 300., uT), uFill);
    face *= 1. + (hash21(p * .73) - .5) * .05;
    face = mix(vec3(.2, .22, .27), face, lit);            // the part of the spinner still to come
    c = mix(c, face, a * (1. - uGlass));
  }

  // The glass: marched as a solid, then lit like glass. A ball is a thin
  // bubble (you see through the middle, the rim bends the room); the ring is
  // thicker, bends more and catches the lights.
  if (uGlass > 0. && r < 1.3){
    vec3 ro = vec3(d, 2.2);
    float t = 0., near = 9., hit = 0.;
    for (int i = 0; i < 60; i++){
      float s = body(ro + vec3(0., 0., -t));
      near = min(near, s);
      if (s < .0012){ hit = 1.; break; }
      t += s * .9;
      if (t > 4.4) break;
    }
    float cov = max(hit, 1. - smoothstep(0., aa * 1.5, near));
    if (cov > 0.){
      vec3 q = ro + vec3(0., 0., -t);
      vec2 e = vec2(.004, 0.);
      vec3 n = normalize(vec3(body(q + e.xyy) - body(q - e.xyy), body(q + e.yxy) - body(q - e.yxy), body(q + e.yyx) - body(q - e.yyx)));
      float facing = clamp(n.z, 0., 1.), edge = 1. - facing, thick = uMorph;
      float bend = R * mix(.2 + .42 * pow(edge, 1.5), .46 + 1.05 * edge, thick);
      vec2 at = p - n.xy * bend;
      vec3 g = room(at);
      float ca = mix(.05, .09, thick);
      if (thick > 0.){
        // thick glass splits the colours and deepens what is seen through it
        vec3 gs = vec3(room(p - n.xy * bend * 1.07).r, g.g, room(p - n.xy * bend * .94).b);
        gs = max(mix(vec3(dot(gs, vec3(.3, .5, .2))), gs, 1.5), 0.) * mix(1.02, .74, edge);
        g = mix(g, gs, thick);
      }
      vec3 col = vec3(mix(g.r, INK.r, inkAt(p - n.xy * bend * (1. + ca))), mix(g.g, INK.g, inkAt(at)), mix(g.b, INK.b, inkAt(p - n.xy * bend * (1. - ca))));
      col *= 1. - mix(.3, .12, thick) * pow(edge, 2.2) * (.55 + .45 * dot(n.xy, normalize(vec2(.6, .8))));   // shade inside the rim
      col = mix(col, vec3(1.), .035);
      vec3 rf = reflect(vec3(0., 0., -1.), n);
      vec3 env = room(p + rf.xy * 640. + 200.);
      col = mix(col, env * 1.15 + .1, pow(edge, mix(4.5, 3.6, thick)) * mix(.45, .55, thick));             // the room, mirrored
      col += vec3(1.) * pow(edge, 7.) * mix(.55, .4, thick);                                               // the thin bright rim
      col += (.5 + .5 * cos(6.28318 * (edge * 1.5 + vec3(0., .33, .67)) + 1.8)) * pow(edge, 1.5) * mix(.06, .3, thick);   // oil-film colour
      vec3 V = vec3(0., 0., 1.);
      float s1 = pow(max(dot(n, normalize(normalize(vec3(-.55, -.65, .52)) + V)), 0.), mix(20., 240., thick));
      float s2 = pow(max(dot(n, normalize(normalize(vec3(.7, .35, .62)) + V)), 0.), mix(60., 420., thick));
      float s3 = pow(max(dot(n, normalize(normalize(vec3(.1, .8, .6)) + V)), 0.), 600.);
      float s4 = pow(max(dot(n, normalize(normalize(vec3(-.8, .25, .5)) + V)), 0.), 320.);
      col += vec3(1.) * s1 * mix(.26, 1.6, thick) + vec3(.95, .97, 1.) * s2 * mix(.12, 1.4, thick) + vec3(1., .95, .98) * (s3 * 1.6 + s4 * 1.) * thick;
      float lamps = lamp(rf.xy, vec2(-.52, -.5), vec2(.17, .3), .09) * 1.25 + lamp(rf.xy, vec2(.66, .22), vec2(.07, .36), .06) * .85 + lamp(rf.xy, vec2(.05, .82), vec2(.42, .035), .035) * .7;
      col = mix(col, vec3(1.), min(1., lamps * step(0., rf.z)) * .86 * thick);                             // the studio's lamps, in the ring
      col *= 1. - .22 * thick * smoothstep(.5, .78, edge) * (1. - smoothstep(.78, .97, edge));             // the dark band glass has inside its edge
      col *= 1. - .6 * thick * lamp(rf.xy, vec2(.42, -.66), vec2(.24, .1), .22) * step(0., rf.z);          // and the studio's one black flag
      vec2 dn = d / max(r, .001);                                                                          // the ball's crescent of window light
      col += vec3(1.) * (1. - thick) * smoothstep(.5, .9, r) * smoothstep(1., .93, r) * pow(max(dot(dn, normalize(vec2(-.62, -.78))), 0.), 4.) * .5;
      c = mix(c, col, cov * uGlass);
    }
  }
  o = vec4(c, 1.);
}`;

// -------------------------------------------------------------- the tunnel
// Through the ring. The spiral of colour drains to a disc of dust, then the
// dust is a tunnel of streaks with a light at its end. (The words that fly
// up it are their own pass, the flight, further down.)
export const FS_TUNNEL = HEAD + `
uniform float uA;          // colour spiral (0) to dust spiral (1)
uniform float uB;          // dust spiral (0) to tunnel (1)
uniform float uTravel;     // how far we have flown
uniform float uTwist;      // the tunnel's own spiral
uniform float uSpin;
uniform float uGlow;       // the light at the end
uniform float uTwirl, uZoom;
uniform float uGainT;
const float SECT = 22.;

vec3 rowTint(float row){
  float h = hash11(row * 3.7 + 1.3);
  if (h < .5) return vec3(1., .96, .88);
  if (h < .7) return vec3(.5, .9, 1.);
  if (h < .88) return vec3(.74, .64, 1.);
  return vec3(1., .74, .42);
}
void main(){
  vec2 p = PX, c = vec2(960., 540.), d = p - c;
  float r = length(d), a = atan(d.y, d.x);
  vec3 col = vec3(0.);
  float grain = hash21(floor(gl_FragCoord.xy) + 3.1);
  if (uB < 1.){
    vec2 tw = twirl(c + d / uZoom, c, uTwirl);
    vec3 g = grad(tw, uT);
    vec2 sp = rot(2.7 * log(r / 50. + 1.) - uT * 1.1) * d;                 // a frame that winds inwards
    float arms = smoothstep(.33, .7, fbm(sp / 150. + 3.));
    float seed = hash21(floor(sp * uRes.x / 1920. / 1.5) + 7.3);
    vec3 dust = vec3(.8, .77, .72) * (arms + .05) * (.3 + .7 * seed) + mix(vec3(.95, .9, .82), g * 1.3, .5) * step(.988, seed) * (.3 + arms);
    float Rd = mix(2600., 560., smoothstep(0., .55, uA));
    float fray = ((noise(vec2(a * 5., uT * .7)) - .5) * 150. + (grain - .5) * 110.) * uA;
    float disc = smoothstep(Rd, Rd - 90., r + fray);
    float far = smoothstep(Rd + 330., Rd - 250., r);                       // the dust thins out to scattered grains
    float kept = far * step(1. - far * far, hash21(floor(sp * uRes.x / 1920. / 1.5) + 21.7) + far * .35);
    float core = smoothstep(10., 120., r);                                 // the dark eye of it
    float da = smoothstep(.25, .95, uA);
    col = (g * disc * (1. - da) + dust * core * kept * da) * (1. - uB);
  }
  if (uB > 0.){
    float z = 420. / (r + 6.);
    float aw = a + uTwist * z * .2 + uSpin;
    float row = floor(aw / 6.28318 * SECT);
    float depth = smoothstep(14., 1.2, z);
    float fine = pow(noise(vec2(aw * 46., z * 1.5 + uTravel * 14.)), 9.) * 1.5;
    float wide = pow(noise(vec2(aw * 9. + 4., z * .7 + uTravel * 7.)), 5.) * .3;
    vec3 tc = (rowTint(row) * fine + mix(vec3(.5, .56, 1.), vec3(.4, .85, 1.), noise(vec2(aw * 3., 2.))) * wide * .5) * depth * (.25 + r / 1500.);
    tc += vec3(1., .95, .86) * uGlow * exp(-r / (40. + uGlow * 170.)) * 1.3;
    col += tc * uB;
  }
  o = vec4(col * uGainT, 1.);
}`;

// --------------------------------------------------------------- the title
// The name in lights: out of focus at first, a light moving behind the
// letters, rays through the gaps. It is eaten from the left as the dust
// takes over.
export const FS_TITLE = HEAD + `
uniform sampler2D uTitle;
uniform vec4 uRect;        // centre x, y, width, height on screen
uniform float uBlur;       // out of focus, in pixels
uniform vec2 uLight;
uniform float uRays, uGain;
uniform float uSweep;      // how much of it has turned to dust, from the left (0..1)

float TL(vec2 p, float lod){
  vec2 uv = (p - uRect.xy) / uRect.zw + .5;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  float x = uv.x + (noise(p / 16.) - .5) * .08;
  return textureLod(uTitle, uv, lod).r * smoothstep(uSweep - .03, uSweep + .03, x);
}
float T(vec2 p){ return TL(p, 0.); }
void main(){
  vec2 p = PX;
  float t = 0.;
  if (uBlur > .5){
    float lod = log2(max(1., uBlur * .8)), turn = hash21(p) * 6.28318;
    t = TL(p, lod) * 2.;
    for (int i = 0; i < 12; i++){
      float fi = float(i), rr = (i < 8 ? .62 : .3) * uBlur, th = turn + fi * (i < 8 ? .785398 : 1.570796);
      t += TL(p + rr * vec2(cos(th), sin(th)), lod);
    }
    t /= 14.;
  } else t = T(p);
  float rays = 0.;
  if (uRays > 0.){
    vec2 dir = uLight - p;
    for (int i = 0; i < 30; i++){ float k = (float(i) + hash21(p) ) / 30.; rays += T(p + dir * k * .94) * (1. - k); }
    rays /= 14.;
  }
  vec3 col = vec3(1., .96, .88) * t * uGain + vec3(1., .86, .66) * rays * uRays;
  float dl = distance(p, uLight);
  col += vec3(1., .93, .8) * uRays * (exp(-dl / 22.) * 2.2 + exp(-dl / 170.) * .22) * (1. - t * .8);
  o = vec4(col, 1.);
}`;

// ---------------------------------------------------------------- the wall
// The Daily Drill, far too many of it: a wall of cards, each turning over
// from its Spanish word to what it means. Then the wall folds into a
// kaleidoscope, and the name tries to rise out of it.
export const FS_WALL = HEAD + `
uniform float uCells;      // cards across the screen
uniform float uFlip0;      // the middle card's own turn, 0..1
uniform float uKal;        // wall (0) to kaleidoscope (1)
uniform float uRotK;
uniform float uGainW;
uniform sampler2D uCards;  // 4 x 16 words: the Spanish, then the meanings
uniform sampler2D uTitle;
uniform vec4 uRect;
uniform vec2 uName;        // the name: brightness, how much of it is written (0..1)

// The glossary's tile colours (DOMAIN_COLORS in the app), turned up.
vec3 pal(float h){
  float i = floor(h * 8.);
  if (i < 1.) return vec3(.58, .42, 1.);
  if (i < 2.) return vec3(1., .33, .5);
  if (i < 3.) return vec3(1., .5, .72);
  if (i < 4.) return vec3(.2, .72, 1.);
  if (i < 5.) return vec3(.3, .9, .5);
  if (i < 6.) return vec3(1., .76, .22);
  if (i < 7.) return vec3(.36, .58, 1.);
  return vec3(1., .55, .25);
}
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }

vec3 cards(vec2 d){
  float cw = 1920. / uCells, ch = cw * .62;
  vec2 g = d / vec2(cw, ch), id = floor(g + .5), l = (g - id) * vec2(cw, ch);
  float h = hash21(id * 1.37 + 11.3), h2 = hash21(id * 2.11 + 5.7);
  bool mid = id == vec2(0.);
  float idx = mid ? 0. : floor(h * 32.);
  float f = fract(uT * .3 + h2);
  float turn = mid ? uFlip0 : smoothstep(.36, .46, f) - smoothstep(.86, .96, f);
  float ang = turn * 3.14159, sx = max(abs(cos(ang)), .04);
  bool back = turn > .5;
  vec2 lp = vec2(l.x / sx, l.y);
  float aa = (1920. / uRes.x) * 1.3;
  float sd = rbox(lp, vec2(cw * .465, ch * .45), cw * .05);
  float m = 1. - smoothstep(-aa, aa, sd * sx);
  vec3 hue = pal(mid ? .45 : h2);
  vec3 face = back ? vec3(.02, .025, .05) + hue * .08 : hue * (.82 + .3 * (.5 - l.y / ch));
  vec2 tuv = vec2(lp.x / (cw * .82) + .5, l.y / (ch * .34) + .5);
  float ink = 0.;
  if (tuv.x > 0. && tuv.x < 1. && tuv.y > 0. && tuv.y < 1.)
    ink = textureLod(uCards, (vec2(mod(idx, 4.), floor(idx / 4.) + (back ? 8. : 0.)) + tuv) / vec2(4., 16.), max(0., log2(512. / (cw * .82) * 1920. / uRes.x))).r;
  face = mix(face, back ? hue * 1.5 : vec3(.03, .03, .1), ink);
  float bar = step(abs(l.y + ch * .3), ch * .016) * step(abs(lp.x + cw * .24), cw * .13);
  face = mix(face, back ? hue * .7 : vec3(.03, .03, .1), bar * .55);
  if (back) face += hue * (1. - smoothstep(0., aa * 2. + cw * .01, abs(sd))) * 1.2;
  face *= 1. + .7 * sin(ang) * (.5 + lp.x / cw);
  return face * m;
}
float N(vec2 p, float lod){
  vec2 uv = (p - uRect.xy) / uRect.zw + .5;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  return textureLod(uTitle, uv, lod).r * smoothstep(uName.y + .02, uName.y - .02, uv.x);
}
void main(){
  vec2 p = PX, c = vec2(960., 540.), d = p - c;
  float rr = length(d);
  // The kaleidoscope opens from the middle, like an iris, with a bright edge.
  float open = uKal * 1400.;
  float inK = uKal <= 0. ? 0. : (uKal >= 1. ? 1. : smoothstep(open + 26., open - 26., rr));
  vec3 col = vec3(0.);
  if (inK < 1.) col = cards(d);
  if (inK > 0.){
    float seg = 6.28318 / 12., an = atan(d.y, d.x) + uRotK;
    float af = abs(mod(an, seg) - seg * .5);
    vec2 dk = rot(.6) * (rr * vec2(cos(af), sin(af))) + vec2(uT * 150., uT * 70.);
    vec3 kc = cards(dk) * smoothstep(0., .035, seg * .5 - af) * smoothstep(50., 150., rr);
    col = mix(col, kc, inK);
  }
  col *= uGainW;
  if (uKal > 0. && uKal < 1.) col += vec3(.8, .88, 1.) * exp(-abs(rr - open) / 12.) * 2.2 * smoothstep(1., .7, uKal);
  if (uName.x > 0.){
    // The name is written by a light: soft and glowing where the light has
    // just been, sharp further back.
    vec2 head = vec2(uRect.x + (uName.y - .5) * uRect.z, uRect.y + 10.);
    float back = clamp((head.x - p.x) / 520., 0., 1.);
    float n = N(p, 3.2 * (1. - back)), halo = 0.;
    for (int i = 0; i < 20; i++){ float fi = float(i), hr = sqrt((fi + .5) / 20.) * 60., th = fi * 2.39996; halo += N(p + hr * vec2(cos(th), sin(th)), 2.); }
    halo /= 20.;
    col *= 1. - .86 * uName.x * smoothstep(0., .4, halo);                       // night falls round the letters
    col = mix(col, vec3(1., .97, .9) * 1.45, min(1., n * 1.25) * uName.x) + vec3(1., .88, .66) * halo * uName.x * .55;
    float dh = distance(p, head), pen = uName.x * smoothstep(0., .03, uName.y);
    float spark = step(.985, hash21(floor(p / 3.) + floor(uT * 30.) * 7.3)) * exp(-dh / 190.);
    col += vec3(1., .93, .78) * pen * (exp(-dh / 20.) * 3.2 + exp(-dh / 110.) * .95 + exp(-dh / 380.) * .22 + spark * 1.6);
  }
  o = vec4(col, 1.);
}`;

// ---------------------------------------------------------------- the dust
// Points of light. They are the name, then a heart turning in space, then a
// net of nodes and threads (the knowledge brain) with a whole room of net
// behind it, which the camera flies through. The room repeats along its
// depth, so the flight has no end to run into.
export const VS_DUST = `#version 300 es
in vec2 aTxt;      // its place in the name, in screen pixels
in vec3 aHeart;    // its place on the heart, about -1..1
in vec3 aNet;      // its place in the net, in pixels round the middle
in vec4 aSeed;     // two dice, what it is in the net (-1 node, 0..1 thread; in the room -2 node, 2..3 thread, -3 mote), a third die
uniform vec2 uRes;
uniform float uT;
uniform float uM1;       // name (0) to heart (1)
uniform float uM2;       // heart (0) to net (1)
uniform float uYawH, uBeat, uLit;
uniform float uYawN, uDolly, uRoll;
uniform float uField;    // how far the room round the brain has lit up, 0..1
uniform float uWarm;     // the net's colours turning to rose and gold as the flight goes on
uniform float uGainD, uDof;
uniform float uShow;      // how much of the name has turned to dust, from the left
out vec3 vCol;
out float vA;
float ez(float x){ x = clamp(x, 0., 1.); return x * x * x * (x * (6. * x - 15.) + 10.); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
void main(){
  // the name blows away from the left, as smoke, and gathers into the heart
  float st = clamp((aTxt.x - 80.) / 1760., 0., 1.);
  float e1 = ez(uM1 * 1.75 - st * .6 - aSeed.x * .15);
  vec3 P = vec3(aTxt - vec2(960., 520.), 0.);
  vec3 Hh = aHeart * 268. * (1. + uBeat * (.06 + .04 * aSeed.y));
  Hh.xz = rot(uYawH) * Hh.xz; Hh.yz = rot(.16) * Hh.yz;
  float fl = sin(e1 * 3.14159);
  P = mix(P, Hh, e1);
  P += fl * vec3((aSeed.y - .5) * 900. + 140. * sin(st * 9. + uT * 1.3 + aSeed.x * 6.), -80. - 330. * aSeed.x + 110. * cos(st * 7. - uT * 1.1 + aSeed.y * 5.), (aSeed.w - .5) * 520.);
  // the heart bursts into the net: every point leaves at once, fast, and slows into its place
  float x2 = clamp(uM2 * 1.22 - aSeed.y * .22, 0., 1.);
  float e2 = 1. - pow(1. - x2, 3.);
  bool room = aSeed.z < -1.5 || aSeed.z >= 2., mote = aSeed.z < -2.5, node = aSeed.z < 0. && !mote;
  float along = aSeed.z >= 2. ? aSeed.z - 2. : aSeed.z;
  vec3 Nn = aNet;
  if (room) Nn.z = mod(aNet.z - uDolly, 2700.) - 1300. + uDolly;        // the room comes round again
  else { Nn.xz = rot(uYawN) * Nn.xz; Nn.yz = rot(.3 * sin(uYawN * .8)) * Nn.yz; }
  Nn.xy = rot(uRoll) * Nn.xy;
  // what will be the brain jumps out and gathers again; the rest leaves as a shell the shape of the heart, racing out past the camera
  float out2 = 1. - (1. - x2) * (1. - x2), flown = smoothstep(.3, 1., x2);
  if (room) P = mix(Hh * (1. + (5. + 4. * aSeed.x) * out2), Nn, flown);
  else P = mix(P, Nn, e2) + normalize(Hh + .001) * sin(e2 * 3.14159) * 420. * (.3 + aSeed.x);
  P.z -= uDolly;
  float F = 1400., w = F + P.z;
  if (w < 100.){ gl_Position = vec4(3., 3., 3., 1.); gl_PointSize = 1.; vA = 0.; vCol = vec3(0.); return; }
  float s = F / w;
  vec2 scr = vec2(960., 520.) + P.xy * s;
  gl_Position = vec4(scr.x / 960. - 1., 1. - scr.y / 540., 0., 1.);
  float coc = (P.z < 0. ? -P.z / 640. : P.z / 2200.) * uDof * e2;   // out of focus away from the middle, most of all up close
  float grow = 1. + coc * 4.;
  float base = mix(mix(2.3, 2.7, e1), mote ? 1.5 : (node ? 3.2 : 2.), e2) + 1.8 * aSeed.y * (mote && e2 > .5 ? .4 : 1.);
  gl_PointSize = clamp(base * (1. + .7 * fl) * s * grow * uRes.x / 1920., 1., 130. * uRes.x / 1920.);
  // colour: cream as the name, rose and cream with a little sky as the heart, sky and lilac as the net
  vec3 cream = vec3(1., .95, .84);
  // the heart is lit from the upper left, as a solid thing would be
  float lam = max(dot(normalize(Hh + vec3(0., 0., .001)), normalize(vec3(-.5, -.62, -.6))), 0.);
  vec3 heart = mix(vec3(.86, .07, .3), vec3(1., .5, .56), lam) * (.45 + .75 * lam) + vec3(1., .9, .86) * pow(lam, 8.) * .3;
  heart = aSeed.w > .93 ? vec3(1., .86, .7) * 1.3 : heart;
  vec3 smoke = aSeed.w < .3 ? vec3(1., .72, .36) : (aSeed.w < .58 ? vec3(1., .5, .74) : (aSeed.w < .8 ? vec3(.74, .6, 1.) : vec3(.45, .85, 1.)));
  float pulse = (node || mote) ? 1. : smoothstep(.72, 1., sin(along * 9. - uT * 4.5 + aSeed.w * 30.));
  float side = room ? .5 + .5 * sin(aNet.x / 700. + aNet.z / 520. + aNet.y / 900.) : smoothstep(-300., 300., aNet.x + aNet.y * .4);
  vec3 hue = side < .5 ? mix(vec3(.25, .8, 1.), vec3(.6, .55, 1.), side * 2.) : mix(vec3(.6, .55, 1.), vec3(1., .5, .78), side * 2. - 1.);
  hue = mix(hue, mix(vec3(1., .46, .66), vec3(1., .8, .45), aSeed.x), uWarm * (.3 + .7 * aSeed.w));
  vec3 net = node ? mix(hue, vec3(1.), .12 + .3 * aSeed.y) : (mote ? mix(hue, vec3(1.), .45) : hue * (.3 + 1.7 * pulse));
  vCol = mix(mix(mix(cream, heart, e1), smoke, fl * .75), net, room ? smoothstep(.25, .9, x2) : e2);
  float a = mix(mix(.17, .19 * (1. + uLit), e1), room ? (node ? .52 : (mote ? .34 : .62)) : (node ? .44 : .36), e2);
  // the room lights up outwards from the brain; it fades into the dark ahead, and out as it passes
  float reach = uField * 3900.;
  float seen = room ? smoothstep(reach, reach - 700., length(P)) * smoothstep(2700., 1500., w) : 1.;
  float near = mix(1., smoothstep(110., 640., w), e2);        // nothing flares as it passes the lens
  vA = a * uGainD * near * (1. - fl * .5) / pow(grow, 1.8) * smoothstep(st - .03, st + .03, uShow) * mix(1., seen, smoothstep(.3, .85, x2))      // the burst is seen whole; then only what is lit stays
    * (room ? 1. + 3. * sin(clamp(x2 * 2., 0., 1.) * 3.14159) : 1.);
}`;

export const FS_DUST = `#version 300 es
precision highp float;
in vec3 vCol; in float vA;
out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5) * 2.;
  float a = smoothstep(1., .1, d) * vA;
  o = vec4(vCol * a, a);
}`;

// The words that hang under some of the room's nodes: the brain is made of
// terms. They share the dust's camera, and go soft out of focus as it does.
// Light hanging in the room the camera flies through: sheets of soft cloud at
// different depths. Each grows as the camera closes on it and fades as it
// passes, with the next already coming up behind, so the dark is never empty.
export const FS_FOG = HEAD + `
uniform float uDolly, uRoll, uField, uWarm, uGainG;
void main(){
  vec2 p = rot(-uRoll) * (PX - vec2(960., 520.));
  vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++){
    float z = mod(float(i) * 675. - uDolly, 2700.);                         // how far ahead this sheet is
    vec2 q = p * (z + 260.) / 1400. / 900. + float(i) * 7.31;
    float n = fbm(q * 1.2 + vec2(0., uT * .03)), m = fbm(q * .7 - 3.1);
    float a = smoothstep(2700., 1700., z) * smoothstep(0., 520., z);         // in from the dark ahead, out as it passes
    vec3 hue = mix(vec3(.2, .62, 1.), vec3(.62, .45, 1.), smoothstep(.35, .65, m));
    hue = mix(hue, vec3(1., .42, .7), smoothstep(.5, .8, n * .6 + m * .5));
    hue = mix(hue, mix(vec3(1., .5, .62), vec3(1., .74, .42), m), uWarm * .8);
    c += hue * a * pow(smoothstep(.36, .84, n), 1.5);
  }
  o = vec4(c * uGainG * smoothstep(0., 1., uField), 1.);
}`;

export const VS_LABEL = `#version 300 es
in vec2 aCorner;     // the label's corner, -.5..+.5
in vec4 aNode;       // the node it hangs under (x, y, z in the room) and which word
uniform vec2 uRes;
uniform float uDolly, uRoll, uField, uGainL;
out vec2 vUv; out float vA; out float vLod;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
void main(){
  vec3 P = vec3(aNode.xy, mod(aNode.z - uDolly, 2700.) - 1300.);
  float w = 1400. + P.z;
  if (w < 150.){ gl_Position = vec4(3., 3., 3., 1.); vA = 0.; vUv = vec2(0.); vLod = 0.; return; }
  float s = 1400. / w;
  vec2 scr = vec2(960., 520.) + rot(uRoll) * (P.xy + vec2(0., 40.) + aCorner * vec2(188., 47.)) * s;
  gl_Position = vec4(scr.x / 960. - 1., 1. - scr.y / 540., 0., 1.);
  vUv = (vec2(mod(aNode.w, 4.), floor(aNode.w / 4.)) + aCorner + .5) / vec2(4., 16.);
  float coc = P.z < 0. ? -P.z / 640. : P.z / 2200.;
  vLod = min(max(log2(512. / (188. * s) * 1920. / uRes.x), 0.) + coc * 2.4, 4.5);
  float reach = uField * 3900.;
  vA = uGainL * smoothstep(reach, reach - 700., length(P)) * smoothstep(2300., 1300., w) * smoothstep(150., 460., w) / (1. + coc * 1.3);
}`;
export const FS_LABEL = `#version 300 es
precision highp float;
uniform sampler2D uCards;
in vec2 vUv; in float vA; in float vLod;
out vec4 o;
void main(){ float k = textureLod(uCards, vUv, vLod).r * vA; o = vec4(vec3(1., .96, .9) * k, k); }`;

// ---------------------------------------------------------------- finishing
export const FS_COPY = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uRes;
out vec4 o;
void main(){ o = vec4(texture(uSrc, gl_FragCoord.xy / uRes).rgb, 1.); }`;

// What is bright enough to glow, at a quarter of the size.
export const FS_BRIGHT = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uRes; uniform vec2 uStep; uniform float uThr;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = (texture(uSrc, uv + uStep * vec2(-1., -1.)).rgb + texture(uSrc, uv + uStep * vec2(1., -1.)).rgb + texture(uSrc, uv + uStep * vec2(-1., 1.)).rgb + texture(uSrc, uv + uStep).rgb) * .25;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(uThr, uThr + .3, l), 1.);
}`;

export const FS_BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uRes; uniform vec2 uDir;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uSrc, uv).rgb * .227;
  c += (texture(uSrc, uv + uDir * 1.385).rgb + texture(uSrc, uv - uDir * 1.385).rgb) * .316;
  c += (texture(uSrc, uv + uDir * 3.231).rgb + texture(uSrc, uv - uDir * 3.231).rgb) * .0703;
  o = vec4(c, 1.);
}`;

// The last pass: glow, colour fringes, the break-up at the end, flash, grain.
export const FS_POST = HEAD + `
uniform sampler2D uScene, uBloomA, uBloomB;
uniform vec2 uBloom;       // tight glow, wide glow
uniform float uCA;         // colour fringes towards the corners
uniform float uGlitch;     // the picture breaking into blocks, 0..1
uniform float uFlash, uFade, uGrain, uVig;
// One block of the break-up: some are one cell wide, some two, some four. Returns its first cell and its width.
vec2 gblock(vec2 cell, float held){
  float pick = hash21(vec2(floor(cell.x / 4.), cell.y) + held * .37);
  float w = pick < .5 ? 1. : (pick < .82 ? 2. : 4.);
  return vec2(floor(cell.x / w) * w, w);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float lost = 0., hot = 0.; vec3 flare = vec3(0.);
  if (uGlitch > 0.){
    // The picture breaks up: rows tear sideways, it falls into small blocks,
    // nearly all of them go dark, and a few of the ones left burn white and
    // flare sideways.
    float held = floor(uT * 15.);                        // the pattern holds for two frames
    vec2 cells = vec2(48., 27.);
    float row = floor(uv.y * cells.y), yIn = fract(uv.y * cells.y) - .5;
    if (hash21(vec2(row, held * 1.7)) < uGlitch * .4) uv.x = fract(uv.x + (hash21(vec2(row, held) + 3.) - .5) * .22);
    vec2 cell = floor(uv * cells), blk = gblock(cell, held);
    float gone = .94 * smoothstep(0., .55, uGlitch) + .06 * uGlitch, burn = smoothstep(.12, .4, uGlitch);
    lost = step(hash21(vec2(blk.x, cell.y) + 11.3 + held * 3.7), gone);
    hot = (1. - lost) * step(.5, hash21(vec2(blk.x, cell.y) + 5.1 + held * 1.3)) * burn;
    uv = mix(uv, (vec2(blk.x + blk.y * .5, cell.y + .5)) / cells, step(.1, uGlitch));
    for (int i = -12; i <= 12; i++){
      vec2 c2 = cell + vec2(float(i), 0.), b2 = gblock(c2, held), id2 = vec2(b2.x, c2.y);
      float alive = 1. - step(hash21(id2 + 11.3 + held * 3.7), gone);
      flare += vec3(1., .97, .92) * alive * step(.5, hash21(id2 + 5.1 + held * 1.3)) * exp(-abs(float(i)) * .42);
    }
    flare *= (exp(-abs(yIn) * 9.) * .5 + exp(-abs(yIn) * 2.6) * .1) * burn;
  }
  vec2 dir = uv - .5;
  vec3 c = vec3(texture(uScene, uv + dir * uCA).r, texture(uScene, uv).g, texture(uScene, uv - dir * uCA).b);
  c += texture(uBloomA, uv).rgb * uBloom.x + texture(uBloomB, uv).rgb * uBloom.y;
  c = mix(c * (1. - lost) * (1. + .9 * uGlitch), vec3(1.5), hot) + flare;
  c = mix(c, vec3(1.), uFlash) * uFade;
  c = min(c, vec3(.82)) + .18 * tanh(min(max(c - .82, 0.) / .18, 8.));
  vec2 p = PX;
  c *= 1. - uVig * smoothstep(.5, 1.3, length((p - vec2(960., 540.)) / vec2(1250., 800.)));
  c += (hash21(p + fract(uT) * 91.7) - .5) * uGrain;
  o = vec4(c, 1.);
}`;

// --------------------------------------------------------------- the flight
// The list's words flying up the tunnel, each with what it means under it.
export const VS_FLIGHT = `#version 300 es
in vec2 aCorner;     // the card's corner, -.5..+.5
in vec4 aPlace;      // angle round the tunnel, distance from its middle, place along it (0..1), height
in vec4 aCell;       // which word, 0 for the Spanish or 1 for what it means, tint, how far under its partner it hangs
uniform vec2 uRes;
uniform float uTravel, uSpin, uGainF;
out vec2 vUv; out vec3 vTint; out float vA;
void main(){
  float along = aPlace.z - uTravel, z = fract(along);          // 1 far away, 0 at our face
  float word = mod(aCell.x - floor(along) * 7., 32.);          // a new word each time one comes round
  float s = 1400. / (70. + z * 5600.);
  float ang = aPlace.x + uSpin;
  vec2 world = vec2(cos(ang), sin(ang)) * aPlace.y + vec2(0., aCell.w) + aCorner * vec2(4., 1.) * aPlace.w;
  vec2 scr = vec2(960., 540.) + world * s;
  gl_Position = vec4(scr.x / 960. - 1., 1. - scr.y / 540., 0., 1.);
  vUv = (vec2(mod(word, 4.), floor(word / 4.) + aCell.y * 8.) + aCorner + .5) / vec2(4., 16.);
  vTint = aCell.z < .5 ? vec3(1., .97, .9) : (aCell.z < 1.5 ? vec3(.42, .86, 1.) : vec3(.76, .64, 1.));
  vA = smoothstep(.7, .46, z) * smoothstep(0., .06, z) * uGainF * (aCell.z < .5 ? 1.25 : .95);
}`;
export const FS_FLIGHT = `#version 300 es
precision highp float;
uniform sampler2D uCards;
in vec2 vUv; in vec3 vTint; in float vA;
out vec4 o;
void main(){ float k = texture(uCards, vUv).r * vA; o = vec4(vTint * k, k); }`;
