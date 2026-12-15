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
uniform vec2 uTilt;        // the wall turned away from us: about its upright, about its level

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

// One pixel of the wall: d is the place on the wall, fp how much wall one screen pixel covers there.
vec3 cards(vec2 d, float fp){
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
  float aa = fp * 1.3;
  float sd = rbox(lp, vec2(cw * .465, ch * .45), cw * .05);
  float m = 1. - smoothstep(-aa, aa, sd * sx);
  vec3 hue = pal(mid ? .45 : h2), hue2 = pal(fract((mid ? .45 : h2) + .28));
  // the face: its colour running into a second one, a soft light from above, and a gloss that crosses the wall
  float slope = lp.x / cw + l.y / ch * .6;
  vec3 face = mix(hue, hue2, smoothstep(-.1, .75, slope) * .42) * (.84 + .3 * (.5 - l.y / ch));
  float gloss = pow(.5 + .5 * sin(slope * 2.4 - uT * 2.1 + (id.x + id.y * .6) * .55 + uTilt.x * 3.), 10.);
  face += vec3(1.) * gloss * .22;
  if (back) face = vec3(.02, .025, .05) + hue * (.08 + .1 * gloss);
  vec2 tuv = vec2(lp.x / (cw * .82) + .5, l.y / (ch * .34) + .5);
  float ink = 0.;
  if (tuv.x > 0. && tuv.x < 1. && tuv.y > 0. && tuv.y < 1.)
    ink = textureLod(uCards, (vec2(mod(idx, 4.), floor(idx / 4.) + (back ? 8. : 0.)) + tuv) / vec2(4., 16.), max(0., log2(512. / (cw * .82) * fp))).r;
  face = mix(face, back ? hue * 1.5 : vec3(.03, .03, .1), ink);
  float bar = step(abs(l.y + ch * .3), ch * .016) * step(abs(lp.x + cw * .24), cw * .13);
  face = mix(face, back ? hue * .7 : vec3(.03, .03, .1), bar * .55);
  if (back) face += hue * (1. - smoothstep(0., aa * 2. + cw * .01, abs(sd))) * 1.2;
  face *= 1. + .7 * sin(ang) * (.5 + lp.x / cw);
  // too far away to be cards any more: they run together into their own light
  float small = smoothstep(cw / 26., cw / 9., fp);
  return mix(face * m, hue * .34, small);
}
// Where a ray through this pixel meets the wall, once the wall is turned by uTilt. z is how far away that is (1 at the middle, head on); under 0 the ray misses.
vec3 onWall(vec2 d){
  const float FW = 1500.;
  vec3 ro = vec3(0., 0., -FW), rd = vec3(d, FW);
  ro.xz = rot(uTilt.x) * ro.xz; rd.xz = rot(uTilt.x) * rd.xz;
  ro.yz = rot(uTilt.y) * ro.yz; rd.yz = rot(uTilt.y) * rd.yz;
  if (rd.z < 1.) return vec3(0., 0., -1.);
  float t = -ro.z / rd.z;
  return vec3(ro.xy + rd.xy * t, t);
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
  float px1 = 1920. / uRes.x;
  if (inK < 1.){
    vec3 wp = onWall(d);
    if (wp.z > 0.){
      // how much wall one pixel covers, from its neighbours' rays
      vec3 wx = onWall(d + vec2(px1, 0.)), wy = onWall(d + vec2(0., px1));
      float fp = wx.z > 0. && wy.z > 0. ? max(length(wx.xy - wp.xy), length(wy.xy - wp.xy)) : 400.;
      col = cards(wp.xy, fp) * mix(1., .5, smoothstep(1.2, 5., wp.z)) + vec3(.5, .62, 1.) * smoothstep(2.5, 9., wp.z) * .1;
    } else col = vec3(.02, .03, .06);
  }
  if (inK > 0.){
    float seg = 6.28318 / 12., an = atan(d.y, d.x) + uRotK;
    float af = abs(mod(an, seg) - seg * .5);
    vec2 dk = rot(.6) * (rr * vec2(cos(af), sin(af))) + vec2(uT * 150., uT * 70.);
    vec3 kc = cards(dk, px1) * smoothstep(0., .035, seg * .5 - af) * smoothstep(50., 150., rr);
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
// city: the heart bursts, its points come down as the plan of the streets, and
// the towers go up block by block as a pulse runs down the avenue. The camera
// flies along it. The city repeats along its length, so the flight has no end
// to run into. (LZ and BLOCK are CITY.z and CITY.block in shapes.ts.)
const CITYLIB = `
const float LZ = 8372., BLOCK = 598.;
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
// How far up a tower has come: it shoots past its height and settles.
float rise(float x){ x = clamp(x, 0., 1.); return 1. - exp(-6. * x) * cos(8.5 * x) * (1. - x); }
// A place in the city (across, up from the street, along the avenue) as seen
// from the camera: x right, y down, z ahead of the heart's place. Also how far
// its block has risen (lead: under 0 not yet, 0..1 on its way up, over 1 up).
// The towers go up in a ring that spreads from where the heart was, which is
// some way down the avenue: the skyline stands first, and the ring reaches the
// camera as the flight begins. front is how far that ring has got.
vec3 cityPlace(vec3 c, bool grows, float dolly, float front, float alt, float sway, float roll, out float lead){
  float zw = mod(c.z - dolly, LZ);
  float zb = zw - (c.z - floor(c.z / BLOCK) * BLOCK);          // where its block starts
  lead = (front - abs(zb + BLOCK * .5 - 3600.) - abs(c.x) * .2) / 520.;
  vec3 P = vec3(c.x - sway, alt - c.y * (grows ? rise(lead) : 1.), zw - 1300.);
  float cr = cos(roll), sr = sin(roll);
  P.xy = vec2(cr * P.x - sr * P.y, sr * P.x + cr * P.y);
  return P;
}
`;

export const VS_DUST = `#version 300 es
in vec2 aTxt;      // its place in the name, in screen pixels
in vec3 aHeart;    // its place on the heart, about -1..1
in vec3 aNorm;     // which way the heart's surface faces there
in vec3 aCity;     // its place in the city: across, up from the street, along the avenue
in vec4 aSeed;     // two dice, what it is in the city (0 a window facing us, 1 a window facing the avenue, 2 an outline, 3 a line on the road, 4 the pulse line, 5 a mote), its tower's colour
in vec3 aBody;     // its place on the real heart (the 3D Body's), in metres from the heart's middle
uniform vec2 uRes;
uniform float uT;
uniform float uM1;       // name (0) to heart (1)
uniform float uM2;       // heart (0) to city (1)
uniform float uM3;       // the drawn heart bursts (0) and comes back as the real one (1)
uniform vec3 uReal;      // the real heart: how far it is turned, pixels to a metre across, and pixels to a metre of depth
uniform float uYawH, uBeat, uLit;
uniform float uDolly, uRoll, uSway;
uniform float uAlt;      // how high the camera is over the street
uniform float uFront;    // how far down the avenue the towers have gone up
uniform float uPulse;    // where the beat's flash is on its way down the road
uniform float uWarm;     // the city's colours turning to rose and gold as the flight goes on
uniform float uGainD, uDof;
uniform float uShow;     // how much of the name has turned to dust, from the left
out vec3 vCol;
out float vA;
out vec3 vBox;           // the lit shape inside the point: half its width and height (0..1), and how round it is
float ez(float x){ x = clamp(x, 0., 1.); return x * x * x * (x * (6. * x - 15.) + 10.); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
` + CITYLIB + `
void main(){
  // the name blows away from the left, as smoke, and gathers into the heart
  float st = clamp((aTxt.x - 80.) / 1760., 0., 1.);
  float e1 = ez(uM1 * 1.75 - st * .6 - aSeed.x * .15);
  vec3 P = vec3(aTxt - vec2(960., 520.), 0.);
  vec3 Hh = aHeart * 268. * (1. + uBeat * (.06 + .04 * aSeed.y)), Nh = aNorm;
  Hh.xz = rot(uYawH) * Hh.xz; Hh.yz = rot(.16) * Hh.yz;
  Nh.xz = rot(uYawH) * Nh.xz; Nh.yz = rot(.16) * Nh.yz;
  float fl = sin(e1 * 3.14159);
  P = mix(P, Hh, e1);
  P += fl * vec3((aSeed.y - .5) * 900. + 140. * sin(st * 9. + uT * 1.3 + aSeed.x * 6.), -80. - 330. * aSeed.x + 110. * cos(st * 7. - uT * 1.1 + aSeed.y * 5.), (aSeed.w - .5) * 520.);

  // the heart bursts: every point leaves at once as a shell the shape of the heart, racing out, and comes down in its place in the city
  float kind = aSeed.z;
  float x2 = clamp(uM2 * 1.22 - aSeed.y * .22, 0., 1.);
  // out fast and slowing, until the sparks hang over the whole picture; then they fall, gathering speed, to their places on the ground
  float hung = clamp(x2 / .5, 0., 1.), out2 = 1. - (1. - hung) * (1. - hung) * (1. - hung);
  float fall = clamp((x2 - .4) / .6, 0., 1.), flown = fall * fall * (1.6 - .6 * fall);
  float lead;
  vec3 C = cityPlace(aCity, kind < 2.5, uDolly, uFront, uAlt, uSway, uRoll, lead);
  P = mix(P * (1. + (.7 + 1.5 * aSeed.x) * out2), C, flown);      // far enough to fill the picture, not to leave it

  // or the heart bursts and comes back: out fast as a firework, a moment hanging, then every spark is pulled in, turning as
  // it comes, onto the surface of the real heart
  float x3 = clamp(uM3 * 1.16 - aSeed.y * .16, 0., 1.);
  float hung3 = clamp(x3 / .4, 0., 1.), out3 = 1. - (1. - hung3) * (1. - hung3) * (1. - hung3);
  float back = clamp((x3 - .44) / .56, 0., 1.), home = back * back * (3. - 2. * back); home *= home;
  if (uM3 > 0.){
    vec3 R = aBody; R.xz = rot(uReal.x) * R.xz;
    vec3 there = vec3(R.x * uReal.y, -R.y * uReal.y, -R.z * uReal.z);
    vec3 flung = P * (1. + (1.1 + 2.3 * aSeed.x) * out3);
    flung.xy = rot(1.9 * sin(back * 3.14159) * (.4 + .6 * aSeed.x)) * flung.xy;
    P = mix(flung, there, home);
  }
  float x23 = max(x2, x3);
  // each spark flares for a frame now and then, the way a firework glitters
  float glint = step(.86, fract(sin(dot(aSeed.xy, vec2(127.1, 311.7)) + floor(uT * 30. + .5) * 1.618) * 43758.5453));
  float glitter = smoothstep(.08, .3, x23) * (1. - smoothstep(.82, 1., x23));

  float F = 1400., w = F + P.z, px = uRes.x / 1920.;
  float s = F / max(w, 1.);
  // out of focus up close; the far end of the avenue stays sharp
  float landed = smoothstep(.8, 1., x2);
  float coc = (P.z < 0. ? -P.z / 900. : P.z / 26000.) * uDof * landed;
  float grow = 1. + coc * 2.4;

  // ---- colour and brightness as the name and the heart
  vec3 cream = vec3(1., .95, .84);
  // the heart is a solid thing: lit from the upper left, its far side hidden, a rim of colour where it turns away, one highlight
  vec3 Lh = normalize(vec3(-.5, -.62, -.6)), V = vec3(0., 0., -1.);
  float facing = dot(Nh, V), lam = max(dot(Nh, Lh), 0.), rim = pow(1. - abs(facing), 2.4);
  vec3 heart = mix(vec3(.5, .02, .17), vec3(1., .3, .44), lam) * (.3 + .9 * lam);
  heart += (.5 + .5 * cos(6.28318 * (rim * 1.1 + Nh.y * .3 + vec3(0., .33, .67)) + 1.3)) * rim * .7;
  heart += vec3(1., .93, .9) * pow(max(dot(Nh, normalize(Lh + V)), 0.), 30.) * 1.1;
  float solid = mix(.07, 1., smoothstep(-.3, .12, facing));
  vec3 smoke = aSeed.w < .3 ? vec3(1., .72, .36) : (aSeed.w < .58 ? vec3(1., .5, .74) : (aSeed.w < .8 ? vec3(.74, .6, 1.) : vec3(.45, .85, 1.)));
  vec3 before = mix(mix(cream, heart, e1), smoke, fl * .75);
  before = mix(before, mix(vec3(1., .36, .56), vec3(1., .8, .5), aSeed.x * aSeed.x), smoothstep(.04, .34, x23));      // burst, it is embers: rose, some gold
  before = mix(before, mix(vec3(1., .24, .3), vec3(1., .7, .6), aSeed.x * aSeed.x), smoothstep(.8, 1., x3));           // and the real heart's own red as they land on it
  float aBefore = mix(.17, .24 * (1. + uLit) * mix(solid, 1., smoothstep(0., .22, x23)), e1);      // once it bursts, the far side's sparks show too

  // ---- and as the city
  vec3 hue = pal(aSeed.w);
  hue = mix(hue, mix(vec3(1., .46, .66), vec3(1., .8, .45), aSeed.x), uWarm * (.25 + .5 * aSeed.y));
  float zw = P.z + 1300.;
  float flash = exp(-pow((zw - uPulse) / 300., 2.));                 // the beat, running down the road
  float going = step(0., lead) * (1. - smoothstep(.55, 1.3, lead));   // a tower on its way up burns bright
  vec3 city; float aCityA; vec2 box; float round = 1.;
  if (kind < 1.5){
    city = mix(hue, vec3(1., .95, .86), .04 + .4 * aSeed.x * aSeed.x) * (.45 + 1. * aSeed.y) * (1. + .7 * flash + 1.6 * going);
    aCityA = .21;
    box = kind < .5 ? vec2(22., 15.) * s : vec2(max(abs(P.x) * F * 22. / (w * w), 1.3), 15. * s);
    round = smoothstep(.4, 1.6, coc);
  } else if (kind < 2.5){
    city = mix(hue, vec3(1.), .15) * (.75 + 1.8 * going + .5 * flash); aCityA = .22; box = vec2(2. * s + .7);
  } else if (kind < 3.5){
    city = mix(vec3(.3, .52, 1.), vec3(.7, .9, 1.), flash) * (.55 + 2.6 * flash); aCityA = .5; box = vec2(2.3 * s + .8);
  } else if (kind < 4.5){
    city = vec3(1., .3, .46) * (1. + 3. * flash); aCityA = .7; box = vec2(3. * s + .9);
  } else {
    city = mix(hue, vec3(1.), .5); aCityA = .22; box = vec2((1.4 + 1.6 * aSeed.y) * (.4 + .6 * s) + .5);
  }
  float far = smoothstep(LZ - 1500., LZ - 4300., zw);               // the avenue fades into the dark ahead
  float near = smoothstep(110., 620., w);                            // nothing flares as it passes the lens
  float shown = kind < 2.5 ? mix(.75, 1., step(0., lead)) : 1.6 - .6 * smoothstep(0., 1., uFront / 3000.);      // the plan of the streets is drawn bright, before anything stands on it
  float air = kind > 2.5 ? 1. : exp(-max(zw - 900., 0.) / 3600.) * exp(-max(abs(aCity.x) - 420., 0.) / 1700.);   // and the further off a tower is, along the avenue or back from it, the fainter

  vCol = mix(before, city, smoothstep(.6, .97, x2));                 // an ember takes its window's colour as it lands
  float a = mix(aBefore * (1. - fl * .5), aCityA * far * shown * air / (grow * grow), smoothstep(.8, 1., x2)) * near;
  a *= 1. + 1.5 * sin(clamp(x23 * 1.12, 0., 1.) * 3.14159);          // the burst is bright, all the way down
  a *= mix(1., .5 + 2.4 * glint, glitter);
  a *= 1. - .66 * smoothstep(.5, .95, x3);                           // gathered on the real heart they are many and close: each one dimmer
  vA = a * uGainD * smoothstep(st - .03, st + .03, uShow);

  float size0 = (mix(2.3, 2.7, e1) + 1.8 * aSeed.y) * (1. + .7 * fl) * (1. + .8 * glint * glitter) * mix(1., .62, smoothstep(.8, 1., x3)) * s;
  vec2 sz = mix(vec2(size0), box * grow, smoothstep(.7, 1., x2));
  float big = max(sz.x, sz.y);
  vBox = vec3(mix(vec2(1.), sz / big, smoothstep(.7, 1., x2)), mix(1., round, smoothstep(.7, 1., x2)));
  if (w < 100. || vA < .003){ gl_Position = vec4(3., 3., 3., 1.); gl_PointSize = 1.; vA = 0.; vCol = vec3(0.); return; }
  vec2 scr = vec2(960., 520.) + P.xy * s;
  gl_Position = vec4(scr.x / 960. - 1., 1. - scr.y / 540., 0., 1.);
  gl_PointSize = clamp(big * px, 1., 96. * px);
}`;

export const FS_DUST = `#version 300 es
precision highp float;
in vec3 vCol; in float vA; in vec3 vBox;
out vec4 o;
void main(){
  vec2 pc = abs(gl_PointCoord - .5) * 2.;
  float dot_ = smoothstep(1., .1, length(pc));
  float pane = smoothstep(vBox.x, vBox.x * .72 - .02, pc.x) * smoothstep(vBox.y, vBox.y * .72 - .02, pc.y);
  float a = mix(pane, dot_, vBox.z) * vA;
  o = vec4(vCol * a, a);
}`;

// The air over the avenue: the light at its far end (where the camera is
// going), a glow lying along the street, and sheets of soft cloud that the
// camera flies through, so the dark between the towers is never empty.
export const FS_FOG = HEAD + `
uniform float uDolly, uRoll, uAlt, uCity, uWarm, uGainG, uEnd;
void main(){
  vec2 p = rot(-uRoll) * (PX - vec2(960., 520.));
  vec3 c = vec3(0.);
  for (int i = 0; i < 3; i++){
    float z = mod(float(i) * 900. - uDolly, 2700.);                         // how far ahead this sheet is
    vec2 q = p * (z + 260.) / 1400. / 900. + float(i) * 7.31;
    float n = fbm(q * 1.2 + vec2(0., uT * .03)), m = fbm(q * .7 - 3.1);
    float a = smoothstep(2700., 1700., z) * smoothstep(0., 520., z);         // in from the dark ahead, out as it passes
    vec3 hue = mix(vec3(.2, .62, 1.), vec3(.62, .45, 1.), smoothstep(.35, .65, m));
    hue = mix(hue, vec3(1., .42, .7), smoothstep(.5, .8, n * .6 + m * .5));
    hue = mix(hue, mix(vec3(1., .5, .62), vec3(1., .74, .42), m), uWarm * .8);
    c += hue * a * pow(smoothstep(.36, .84, n), 1.5);
  }
  // the horizon: a band of light where the street meets the sky, brightest at the end of the avenue
  float hz = exp(-abs(p.y) / 26.) * exp(-abs(p.x) / 900.) * .5 + exp(-length(p / vec2(2.2, 1.)) / 90.) * 1.1;
  float ground = smoothstep(0., 400., p.y) * exp(-p.y / 700.) * .16;       // the street's own glow, under the horizon
  vec3 warm = mix(vec3(.55, .72, 1.), vec3(1., .8, .62), uWarm);
  c = c * uGainG + warm * (hz * (.35 + uEnd * 2.4) + ground * .5) * uGainG * 4.;
  c += vec3(1., .95, .88) * uEnd * exp(-length(p) / (60. + uEnd * 520.)) * 1.6;   // and it comes up to meet us
  o = vec4(c * smoothstep(.45, 1., uCity), 1.);
}`;

// The signs in the city: a domain of the glossary in lights on a tower, and
// the list's words hung out over the pavement. They go up with their tower.
export const VS_LABEL = `#version 300 es
in vec2 aCorner;     // the sign's corner, -.5..+.5
in vec4 aNode;       // where it hangs (across, up, along) and which cell of the picture it shows
in vec3 aLook;       // its width and height, and its tower's colour
uniform vec2 uRes;
uniform vec2 uGrid;  // how many cells the picture has, across and down
uniform float uDolly, uRoll, uSway, uAlt, uFront, uGainL, uWhite;
out vec2 vUv; out float vA; out float vLod; out vec3 vTint;
` + CITYLIB + `
void main(){
  float lead;
  vec3 P = cityPlace(aNode.xyz, true, uDolly, uFront, uAlt, uSway, uRoll, lead);
  float w = 1400. + P.z;
  if (w < 150. || lead < 0.){ gl_Position = vec4(3., 3., 3., 1.); vA = 0.; vUv = vec2(0.); vLod = 0.; vTint = vec3(0.); return; }
  float s = 1400. / w, cr = cos(uRoll), sr = sin(uRoll);
  vec2 off = aCorner * aLook.xy;
  vec2 scr = vec2(960., 520.) + (P.xy + vec2(cr * off.x - sr * off.y, sr * off.x + cr * off.y)) * s;
  gl_Position = vec4(scr.x / 960. - 1., 1. - scr.y / 540., 0., 1.);
  vUv = (vec2(mod(aNode.w, uGrid.x), floor(aNode.w / uGrid.x)) + aCorner + .5) / uGrid;
  float coc = P.z < 0. ? -P.z / 640. : 0.;
  vLod = min(max(log2(512. / (aLook.x * s) * 1920. / uRes.x), 0.) + coc * 2.2, 4.5);
  vTint = mix(mix(pal(aLook.z), vec3(1.), .35), vec3(1., .96, .9), uWhite);
  vA = uGainL * smoothstep(LZ - 2400., LZ - 4800., P.z + 1300.) * smoothstep(150., 520., w) * smoothstep(0., .5, lead) / (1. + coc * 1.2);
  // a sign is never left half in the picture, where its word would read as a wrong one: it goes out before its end reaches the edge
  vec2 mid = vec2(960., 520.) + P.xy * s;
  vec2 reach = vec2(abs(cr * aLook.x) + abs(sr * aLook.y), abs(sr * aLook.x) + abs(cr * aLook.y)) * .5 * s;
  float inside = min(min(mid.x - reach.x, 1920. - mid.x - reach.x), min(mid.y - reach.y, 1080. - mid.y - reach.y));
  vA *= smoothstep(-10., 60., inside);
}`;
export const FS_LABEL = `#version 300 es
precision highp float;
uniform sampler2D uCards;
in vec2 vUv; in float vA; in float vLod; in vec3 vTint;
out vec4 o;
void main(){
  float k = textureLod(uCards, vUv, vLod).r, halo = textureLod(uCards, vUv, vLod + 2.5).r;       // the letters, and the light round them
  vec3 c = (mix(vTint, vec3(1.), k * .55) * k * 1.25 + vTint * halo * .35) * vA;
  o = vec4(c, 1.);
}`;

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

// Light pulled out sideways, as a wide-screen lens does to anything bright: forty-one looks along the row, each
// fainter than the last. Run twice, the second time five times as far apart, a point of light becomes a long thin line.
export const FS_STREAK = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uRes; uniform float uStep;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = vec3(0.); float sum = 0.;
  for (int i = -20; i <= 20; i++){
    float w = exp(-abs(float(i)) * .16);
    c += texture(uSrc, uv + vec2(float(i) * uStep / uRes.x, 0.)).rgb * w; sum += w;
  }
  o = vec4(c / sum, 1.);
}`;

// The last pass: glow, the lens (streaks, the warm ring round a highlight, light let in at a corner), colour fringes,
// the break-up at the end, flash, the film's colour, grain.
export const FS_POST = HEAD + `
uniform sampler2D uScene, uBloomA, uBloomB, uStreakT;
uniform vec2 uBloom;       // tight glow, wide glow
uniform float uStreak, uHal, uGrade, uLeak;
uniform float uCA;         // colour fringes towards the corners
uniform float uGlitch;     // the picture breaking into blocks, 0..1
uniform float uFlash, uFade, uGrain, uVig;
uniform float uPunch;      // the picture streaking out from its middle, as on a hard push in
uniform vec2 uShake;       // the whole picture knocked sideways, in pixels
vec3 scene(vec2 uv){
  vec2 dir = uv - .5;
  return vec3(texture(uScene, uv + dir * uCA).r, texture(uScene, uv).g, texture(uScene, uv - dir * uCA).b);
}
// One block of the break-up: some are one cell wide, some two, some four. Returns its first cell and its width.
vec2 gblock(vec2 cell, float held){
  float pick = hash21(vec2(floor(cell.x / 4.), cell.y) + held * .37);
  float w = pick < .5 ? 1. : (pick < .82 ? 2. : 4.);
  return vec2(floor(cell.x / w) * w, w);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes + uShake / vec2(1920., -1080.);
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
  vec3 c;
  if (uPunch > 0.){
    // twelve looks along the line to the middle, each a little further in
    c = vec3(0.); float jit = hash21(gl_FragCoord.xy + fract(uT) * 17.);
    for (int i = 0; i < 12; i++) c += scene(.5 + (uv - .5) * (1. - uPunch * (float(i) + jit) / 12.));
    c /= 12.;
  } else c = scene(uv);
  c += texture(uBloomA, uv).rgb * (uBloom.x + vec3(1., .34, .12) * uHal) + texture(uBloomB, uv).rgb * uBloom.y;
  if (uStreak > 0.){
    // Mostly the lens's own blue, a little of the light's colour. A point of light gives a thin line; a wide bright thing
    // (the name, a white wall) would give a slab, so however much light there is the line never gets past a third of white.
    vec3 st = texture(uStreakT, uv).rgb * 9.; float sl = max(st.r, max(st.g, st.b));
    c += mix(st, vec3(.3, .6, 1.) * sl, .7) / (1. + sl) * uStreak * .32;
  }
  c = mix(c * (1. - lost) * (1. + .9 * uGlitch), vec3(1.5), hot) + flare;
  c = mix(c, vec3(1.), uFlash) * uFade;
  c = min(c, vec3(.82)) + .18 * tanh(min(max(c - .82, 0.) / .18, 8.));
  vec2 p = PX;
  if (uLeak > 0.){
    // light getting in at the top right corner, orange, with a little magenta further in
    vec2 q = (p - vec2(1960., -40.)) / vec2(1100., 620.), q2 = (p - vec2(1500., 60.)) / vec2(700., 380.);
    vec3 lk = vec3(1., .46, .16) * exp(-dot(q, q) * 1.6) + vec3(.9, .22, .5) * exp(-dot(q2, q2) * 2.4) * .4;
    c = 1. - (1. - c) * (1. - min(lk * uLeak * .55, vec3(.9)));
  }
  if (uGrade > 0.){
    // film: the dark goes a little blue, the light a little gold (white itself stays white), colours and contrast up a notch. Black stays black.
    float l = dot(c, vec3(.2126, .7152, .0722));
    vec3 tint = mix(vec3(.88, .97, 1.12), vec3(1.06, 1., .91), smoothstep(.02, .6, l));
    tint = mix(tint, vec3(1.), smoothstep(.78, .98, l));
    vec3 g = c * tint;
    g = clamp(mix(vec3(dot(g, vec3(.2126, .7152, .0722))), g, 1.14), 0., 1.);
    g = mix(g, g * g * (3. - 2. * g), .3);
    c = mix(c, g, uGrade);
  }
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
  vA = smoothstep(.6, .42, z) * smoothstep(0., .06, z) * uGainF * (aCell.z < .5 ? 1.25 : .95);
}`;
export const FS_FLIGHT = `#version 300 es
precision highp float;
uniform sampler2D uCards;
in vec2 vUv; in vec3 vTint; in float vA;
out vec4 o;
void main(){ float k = texture(uCards, vUv).r * vA; o = vec4(vTint * k, k); }`;


// ------------------------------------------------------------ the 3D Body
// The app's own anatomy (BodyParts3D, through between-assignments/make-body.cjs):
// 2,234 pieces, drawn as glass that glows where it turns away from the eye, the
// heart as a solid thing. Each piece knows its middle, which system it is in and
// how far it is from the heart, so the body can spread out from the heart, come
// apart into an exploded view, and fall back into it.
export const VS_BODY = `#version 300 es
in vec3 aPos;        // the corner, 0..1 across the body's box
in float aPiece;     // which piece it belongs to
in vec3 aNorm;       // which way the surface faces there
uniform sampler2D uPieceA;   // a piece's middle, and its group (0..14 a system, 15 the heart)
uniform sampler2D uPieceB;   // how far its middle is from the heart (0..1), a die, its own system, another die
uniform sampler2D uPieceC;   // this frame: how lit it is (a label has just landed on it), and how far its structure is named
uniform mat4 uMvp;
uniform vec3 uLo, uSize, uHeart, uMid, uEye;
uniform float uGrow[16];     // per group: how far it has spread from the heart; 0 not begun, 1 all there
uniform float uGain[16];     // per group: how bright
uniform float uAside[16];    // per group: where its own figure stands when the body is taken apart, metres to the right
uniform vec4 uSideways;      // one metre to the right, as the picture measures it
uniform float uBeat, uExplode, uGather, uFar, uSolid, uScan;
out vec3 vN, vV, vTint;
out float vA, vHot, vRim;
float rise(float x){ x = clamp(x, 0., 1.); return 1. - exp(-6. * x) * cos(8.5 * x) * (1. - x); }
// each system in its own light
vec3 tintOf(int g, int own){
  if (g == 15) return own == 1 ? vec3(1., .5, .26) : (own == 2 ? vec3(.34, .5, 1.) : vec3(.92, .13, .2));
  if (g == 1) return vec3(1., .25, .2);
  if (g == 2) return vec3(.26, .46, 1.);
  if (g == 3) return vec3(1., .9, .72);
  if (g == 4) return vec3(.4, .86, 1.);
  if (g == 5) return vec3(1., .66, .34);
  if (g == 6) return vec3(1., .84, .3);
  if (g == 7) return vec3(.78, .58, 1.);
  if (g == 8) return vec3(.36, .95, .66);
  if (g == 0 || g == 9) return vec3(.86, .66, 1.);
  if (g == 10) return vec3(.7, .95, 1.);
  if (g == 11) return vec3(.8, .78, .7);
  if (g == 12) return vec3(1., .34, .42);
  return vec3(.55, .74, 1.);
}
void main(){
  ivec2 at = ivec2(int(aPiece) % 64, int(aPiece) / 64);
  vec4 A = texelFetch(uPieceA, at, 0), B = texelFetch(uPieceB, at, 0), Cc = texelFetch(uPieceC, at, 0);
  int g = int(A.w + .5), own = int(B.z + .5);
  float grow = uGrow[g], gain = uGain[g];
  vec3 mid = A.xyz, P = uLo + aPos * uSize, N = aNorm;
  // how far the wave from the heart has to come to reach it: a vessel or a nerve is drawn corner by corner, anything else arrives whole
  bool line = g == 1 || g == 2 || g == 9;
  float far = line ? length(P - uHeart) / uFar + (B.y - .5) * .05 : B.x;
  float edge = line ? .07 : .12;
  float there = clamp((grow * (1. + edge) - far) / edge, 0., 1.);
  bool heartNow = uSolid > .5;
  if (gain <= 0. || there <= 0. || (heartNow && g != 15)){ gl_Position = vec4(3., 3., 3., 1.); vA = 0.; vHot = 0.; vRim = 0.; vN = vec3(0.); vV = vec3(0.); vTint = vec3(0.); return; }
  if (!line) P = mid + (P - mid) * rise(there);                       // it swells out of its own middle, a little too far, and settles
  if (g == 15) P = uHeart + (P - uHeart) * (1. + uBeat * .075);       // the heart beats
  else if (g == 1 || g == 2) P += normalize(P - uHeart + 1e-5) * uBeat * .004 * exp(-length(P - uHeart) * 6.);   // and the vessels near it take the pulse
  if (uGather > 0.){
    float k = clamp(uGather * 1.4 - B.y * .4, 0., 1.); k = k * k * (3. - 2. * k);
    P = mix(P, uHeart + (P - uHeart) * .02, k);
  }
  // the exploded view: the body comes apart into its systems, each a whole figure standing beside the next
  gl_Position = uMvp * vec4(P, 1.) + uSideways * (uAside[g] * uExplode);
  vN = N; vV = uEye - P;
  vTint = tintOf(g, own);
  // a band of light runs down the body now and then, as a scanner's does
  float scan = exp(-pow((P.y - uScan) / .035, 2.));
  float tip = line ? exp(-(grow * (1. + edge) - far) * 26.) : (1. - there) * .5;       // the leading end of a growing vessel burns white; a whole piece glows as it arrives, less (many arrive at once, one in front of another)
  if (g == 9 && mid.y >= 1.5) tip *= .3;                                               // the brain is reached all at once: without this the head is a white ball for a moment
  vHot = clamp(tip, 0., 1.5) + Cc.r * .45 + scan * .8;
  vRim = g == 13 ? 0. : (g == 12 ? .1 : (g == 3 ? .5 : (g == 9 || g == 0 || g == 10 ? .06 : .3)));      // how much of it shows face on: the skin only at its edge, the brain's many folds hardly at all
  // the skin is an outline, and nothing more, low on the front of the trunk
  float modest = g == 13 ? 1. - smoothstep(.1, .02, abs(P.x)) * smoothstep(.98, .9, P.y) * smoothstep(.76, .84, P.y) * step(0., P.z) : 1.;
  float thin = g == 9 && mid.y < 1.5 ? 4. : 1.;                                        // the nerves are threads beside the brain: lit to match it
  vA = gain * (line ? smoothstep(0., 1., there) : min(1., there * 2.)) * modest * thin * (1. + Cc.g * 1.5);
}`;

// The floor the body stands on: rings of light round its feet, as under something projected.
export const VS_FLOOR = `#version 300 es
in vec2 aPos;
uniform mat4 uMvp;
uniform vec4 uSideways;
uniform float uShift;
out vec2 vAt;
void main(){ vAt = aPos * 3.; gl_Position = uMvp * vec4(vAt.x, 0., vAt.y, 1.) + uSideways * uShift; }`;
export const FS_FLOOR = `#version 300 es
precision highp float;
uniform float uT, uGainR;
in vec2 vAt;
out vec4 o;
void main(){
  float r = length(vAt), a = atan(vAt.y, vAt.x) / 6.28318;
  float rings = exp(-pow((r - .44) / .007, 2.)) + .55 * exp(-pow((r - .66) / .005, 2.)) + .3 * exp(-pow((r - .98) / .004, 2.));
  float ticks = step(.55, fract(a * 96. + uT * .35)) * exp(-pow((r - .55) / .035, 2.)) * .4 + step(.8, fract(a * 24. - uT * .2)) * exp(-pow((r - .82) / .05, 2.)) * .3;
  float pool = exp(-r * r / .07) * .5;
  o = vec4(vec3(.3, .72, 1.) * (rings + ticks + pool) * uGainR * smoothstep(1.5, 1.1, r), 1.);
}`;
export const FS_BODY = `#version 300 es
precision highp float;
uniform float uSolid, uFill, uRim;
uniform vec3 uLight;
in vec3 vN, vV, vTint;
in float vA, vHot, vRim;
out vec4 o;
void main(){
  if (vA <= 0.) discard;
  vec3 n = normalize(vN), v = normalize(vV);
  if (uSolid > .5){
    // the heart, as a thing you could hold: lit from the upper left, a rim of light where it turns away, one soft highlight
    if (dot(n, v) < 0.) n = -n;
    vec3 l = normalize(uLight);
    float lam = max(dot(n, l), 0.), rim = pow(1. - max(dot(n, v), 0.), 2.4), under = max(dot(n, -l), 0.);
    vec3 c = vTint * (.05 + 1.25 * lam * lam + .12 * lam) + vTint.bgr * under * .14;
    c += mix(vTint, vec3(1., .62, .7), .55) * rim * .9;
    c += vec3(1., .9, .86) * (pow(max(dot(n, normalize(l + v)), 0.), 60.) * .9 + pow(max(dot(n, normalize(l + v)), 0.), 9.) * .12);
    c += vec3(1., .9, .8) * vHot * .5;
    o = vec4(c * vA, 1.);
    return;
  }
  float nv = abs(dot(n, v)), rim = pow(1. - nv, 2.2);
  vec3 c = vTint * (uFill * vRim + uRim * rim) + vec3(1., .94, .86) * vHot * (.08 + .5 * rim);
  o = vec4(c * vA, 1.);
}`;

// --------------------------------------------------------------- the campus
// The app's own 3D campus, filmed a frame at a time by between-assignments/film-campus.cjs.
// A film frame is a picture already (the page lights itself, day and night): here it is only laid in.
export const FS_FILM = HEAD + `
uniform sampler2D uFilm;
uniform float uGainM;
void main(){
  vec2 uv = vec2(gl_FragCoord.x / uRes.x, 1. - gl_FragCoord.y / uRes.y);
  o = vec4(texture(uFilm, uv).rgb * uGainM, 1.);
}`;

// The film of the app's HUMC Brain is light on black (its page puts it over a dark blue): here it is laid over the
// same blue, deepest at the edges. The little that the film's compression leaves in its blacks is taken off first.
export const FS_BRAIN = HEAD + `
uniform sampler2D uFilm;
uniform float uGainM;
void main(){
  vec2 p = PX;
  vec3 film = max(texture(uFilm, p / vec2(1920., 1080.)).rgb - .014, 0.) * 1.014;
  float r = length((p - vec2(960., 540.)) / vec2(1250., 820.));
  vec3 bg = mix(vec3(.012, .022, .064), vec3(.003, .005, .017), smoothstep(.1, 1.1, r));
  o = vec4(bg + film * uGainM, 1.);
}`;

// ------------------------------------------------------------ Dr. Smiley
// His portrait, painted by the stage the way the app builds it, standing in the film's own light: the dark of the
// room, a ring of the gradient behind his head with light coming round him from it, dust in the air, and a rim of that
// light along his edge. A tap is a fingertip's disc and a ring going out from it. At the end the camera goes in at
// the place he was tapped, into a light that takes the whole picture.
export const FS_FACE = HEAD + `
uniform sampler2D uPic;
uniform vec4 uRect;        // the sheet his portrait is painted on: left, top, width, height, in the video's pixels
uniform vec2 uPivot;       // what he tilts about
uniform float uTilt;
uniform vec2 uTap, uHead;  // where he is tapped, and the middle of his head
uniform vec2 uTaps;        // frames since each tap (negative: not yet)
uniform float uDive, uGainP, uHalo, uUnit;
vec4 pic(vec2 q){
  vec2 uv = (rot(uTilt) * (q - uPivot) + uPivot - uRect.xy) / uRect.zw;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec4(0.);
  return texture(uPic, uv);
}
void main(){
  vec2 p = PX;
  float dv = pow(uDive, 1.7);
  vec2 q = uTap + rot(.55 * dv) * (p - uTap) / exp(4.5 * dv);       // the camera goes in at the tap, turning a little
  vec2 hd = q - uHead; float r = length(hd);
  float kick = (uTaps.x >= 0. ? .05 * exp(-uTaps.x / 5.) : 0.) + (uTaps.y >= 0. ? .07 * exp(-uTaps.y / 5.) : 0.);

  // the room
  vec3 c = vec3(.011, .016, .046) * (1.25 - .85 * smoothstep(0., 1500., length(q - vec2(960., 560.))));
  c += grad(q * .8 + 300., uT) * .035;
  // light from behind him: rays that turn slowly, and the ring. The rays are read off a circle round his head and not
  // off the angle itself: the angle starts again on his left, and a pattern read off it shows a line there.
  vec2 circ = rot(uT * .046) * (hd / max(r, 1.)) * 2.6;
  float rays = pow(fbm(circ + vec2(3.7, r * .0016 - uT * .2)), 2.2) * exp(-r / 620.) * smoothstep(120., 420., r);
  c += vec3(.2, .62, 1.) * rays * 1.5 * uHalo;
  float R = 452. * (uUnit / 1.5) * (1. + kick);
  vec3 gc = grad(q * 1.3, uT * 2.) * 1.25 + .12;
  c += gc * (exp(-pow((r - R) / 5.5, 2.)) * 2.3 + exp(-abs(r - R) / 60.) * .42 + .1 * smoothstep(R, 0., r)) * uHalo;
  // dust in the air, out of focus
  for (int i = 0; i < 26; i++){
    float fi = float(i);
    vec2 at = vec2(hash11(fi * 3.1 + .7) * 1920., mod(hash11(fi * 7.7 + .2) * 1180. - uT * (14. + 30. * hash11(fi * 1.3 + .4)), 1180.) - 50.);
    float size = 5. + 22. * hash11(fi * 5.9 + .1);
    c += mix(vec3(.3, .75, 1.), vec3(.8, .6, 1.), hash11(fi * 2.3 + .9)) * smoothstep(size, size * .55, length(q - at)) * (.03 + .09 * hash11(fi * 9.1 + .3)) * uHalo;
  }

  // him, and the light on his edge: where he ends and the light behind begins, cyan from one side and lilac from the other
  vec4 s = pic(q);
  float eL = clamp(s.a - pic(q + vec2(-9., -5.) * uUnit).a, 0., 1.) + .6 * clamp(s.a - pic(q + vec2(-20., -9.) * uUnit).a, 0., 1.);
  float eR = clamp(s.a - pic(q + vec2(9., -5.) * uUnit).a, 0., 1.) + .6 * clamp(s.a - pic(q + vec2(20., -9.) * uUnit).a, 0., 1.);
  float near = 0.;                                                    // and a breath of it in the air round him
  for (int i = 0; i < 12; i++){ float t = float(i) * .5236; vec2 dir = vec2(cos(t), sin(t)); near += pic(q + dir * 22. * uUnit).a + .6 * pic(q + dir * 52. * uUnit).a; }
  c += vec3(.25, .6, 1.) * (near / 19.2) * (1. - s.a) * .55 * uHalo;
  vec3 him = s.rgb * uGainP;
  him *= mix(vec3(.86, .9, 1.04), vec3(1.), smoothstep(.05, .6, dot(him, vec3(.3, .59, .11)) / max(s.a, .001)));      // his shadows take the room's blue
  c = c * (1. - s.a) + him;
  c += (vec3(.25, .8, 1.) * eL + vec3(.85, .55, 1.) * eR) * 1.15 * uHalo * s.a;

  // the taps: a fingertip, and a ring going out from it
  float dt = length(q - uTap);
  for (int i = 0; i < 2; i++){
    float age = i == 0 ? uTaps.x : uTaps.y;
    if (age < 0.) continue;
    float rr = 34. + 250. * (1. - exp(-age / 5.5));
    c += vec3(.75, .95, 1.) * (exp(-pow((dt - rr) / (3.5 + .3 * age), 2.)) * 1.8 * exp(-age / 7.) + smoothstep(40., 30., dt) * .75 * exp(-age / 2.2));
  }
  // and the way in
  c += vec3(.8, .93, 1.) * pow(uDive, 2.3) * 3.2 * exp(-length(p - uTap) / (30. + 1700. * dv));
  o = vec4(c, 1.);
}`;

// Fireworks over a roof: the app sets them off when a building is finished. Each
// is a rocket that climbs from the roof for a few frames, then a shell of sparks
// from where it stops: every spark a head and the streak it leaves, out fast,
// slowing, falling, and glittering as it burns out. Kind 0 is a round shell in
// the building's colour with gold through it; kind 1 a gold one that hangs and
// droops. The points are told apart by their number, not by what is in them.
export const VS_FIRE = `#version 300 es
uniform vec2 uRes;
uniform float uT;
uniform vec4 uBurst;     // where it opens (pixels), how many frames ago, how big
uniform vec2 uFrom;      // the roof it climbs from
uniform vec3 uHue;
uniform vec2 uKind;      // which kind of shell, and a number of its own
out vec3 vCol; out float vA; out vec3 vBox;
const float CLIMB = 8., TRAIL = 10.;
float h1(float n){ return fract(sin(n * 12.9898 + uKind.y * 78.233) * 43758.5453); }
void main(){
  float age = uBurst.z, id = float(gl_VertexID);
  vBox = vec3(1.);
  gl_Position = vec4(3., 3., 3., 1.); gl_PointSize = 1.; vA = 0.; vCol = vec3(0.);
  if (age < -CLIMB || age > 70.) return;
  vec2 p; float size;
  if (age < 0.){
    // the rocket: a head, and sparks strung out behind it
    if (id > 59.) return;
    float up = 1. + age / CLIMB, head = 1. - (1. - up) * (1. - up);
    float back = (id / 59.) * .34 * up;
    p = mix(uFrom, uBurst.xy, max(0., head - back)) + (vec2(h1(id), h1(id + .5)) - .5) * vec2(5., 3.) * back * 6.;
    vCol = mix(vec3(1., .9, .66), uHue, .35) * (id < .5 ? 3. : 1.6);
    vA = (1. - back * 2.4) * .9;
    size = id < .5 ? 7. : 2. + 2.4 * (1. - back * 2.6);
  } else if (id < .5){
    // the flash as it opens
    p = uBurst.xy;
    vCol = mix(vec3(1., .95, .85), uHue, .3) * 1.5;
    vA = exp(-age * .9);
    size = 34. * exp(-age * .3) * uBurst.w / 30.;
  } else {
    float willow = uKind.x;
    float j = floor((id - 1.) / TRAIL), q = id - 1. - j * TRAIL;
    float z = 2. * h1(j) - 1., ang = 6.28318 * h1(j + .37), inner = step(.78, h1(j + .59));
    vec2 dir = vec2(cos(ang), sin(ang) * .94) * sqrt(1. - z * z);
    float sp = uBurst.w * mix(mix(.86, 1.02, h1(j + .71)), .3 + .4 * h1(j + .71), inner);
    float drag = mix(.15, .1, willow), grav = mix(.045, .075, willow);
    float v = sp * exp(-age * drag);                              // how fast it is going now, pixels a frame
    float dt = min(mix(.6, 1., willow), 3.2 / max(v, .01));       // the streak: points about 3 pixels apart, never further back than this
    float a = age - q * dt;
    if (a < 0.) return;
    p = uBurst.xy + dir * sp * (1. - exp(-a * drag)) / drag + vec2(0., grav * a * a);
    float r = h1(j + .23), end = mix(30., 44., willow) + mix(16., 20., willow) * r;
    float life = 1. - smoothstep(end - 9., end, a);
    float glint = step(.5, fract(sin(j * 91.7 + floor(uT * 30. + .5) * 1.618 + uKind.y) * 43758.5453));
    float glitter = mix(1., .2 + 1.7 * glint, smoothstep(end - 22., end - 12., a));
    float gold = max(willow, step(.64, h1(j + .13)));
    vec3 col = mix(uHue, vec3(1., .78, .4), gold);
    float tail = 1. - q / TRAIL;
    if (q < .5){
      vCol = mix(col, vec3(1.), .35) * (1.5 + 3. * exp(-a * .4));
      vA = life * glitter * .95;
      size = 4.6 + 1.6 * r;
    } else {
      vCol = col * (1. + 1.5 * exp(-a * .4));
      vA = life * tail * sqrt(tail) * min(1., v * dt / 2.6) * .8;      // where the streak bunches up it is let fade, or it would blaze
      size = 1.6 + 2.6 * tail;
    }
  }
  gl_Position = vec4(p.x / 960. - 1., 1. - p.y / 540., 0., 1.);
  gl_PointSize = max(1., size * uRes.x / 1920.);
}`;
