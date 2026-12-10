// Where the points of light go: the name, a heart, and a city: towers of lit
// windows down both sides of an avenue, which the camera then flies along.
// Every die is a seeded one, so each browser tab that renders a frame builds
// exactly the same points.

export function dice(seed: number){
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bell = (r: () => number) => (r() + r() + r() + r() - 2) * 0.866;   // about a normal die
// A die that always gives the same answer for the same three numbers: whether a given window is lit.
const fixed = (a: number, b: number, c: number) => {
  let t = (Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 7, 0x85EBCA6B) ^ Math.imul(c + 13, 0xC2B2AE35)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// A heart: the well-known surface (x² + 9/4 y² + z² − 1)³ = x² z³ + 9/80 y² z³,
// found along a ray from the middle by halving. Returned as screen axes:
// x right, y down, z away, about -1..1, with the way the surface faces there.
function heartAlong(dx: number, dy: number, dz: number){
  const inside = (r: number) => {
    const x = dx * r, y = dy * r, z = dz * r, k = x * x + 2.25 * y * y + z * z - 1;
    return k * k * k - x * x * z * z * z - 0.1125 * y * y * z * z * z < 0;
  };
  let lo = 0, hi = 2;
  for (let i = 0; i < 22; i++){ const mid = (lo + hi) / 2; if (inside(mid)) lo = mid; else hi = mid; }
  return lo;
}
export function heartPoint(r: () => number): {p: [number, number, number]; n: [number, number, number]} {
  for (;;){
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const dx = s * Math.cos(th), dy = s * Math.sin(th), dz = u;
    const far = heartAlong(dx, dy, dz);
    if (r() > (far * far) / 1.9) continue;                       // even out: more points where it is wide
    const depth = r() < 0.12 ? Math.cbrt(r()) * 0.94 : 1 - Math.abs(bell(r)) * 0.012;   // a few inside, as a glow
    const k = far * depth * 0.86;
    // which way the surface faces: the slope of the same formula
    const x = dx * far, y = dy * far, z = dz * far, q = x * x + 2.25 * y * y + z * z - 1;
    const gx = 6 * q * q * x - 2 * x * z * z * z, gy = 13.5 * q * q * y - 0.225 * y * z * z * z, gz = 6 * q * q * z - 3 * x * x * z * z - 0.3375 * y * y * z * z;
    const len = Math.hypot(gx, gy, gz) || 1;
    return {p: [dx * k, -(dz * k - 0.1), dy * k], n: [gx / len, -gz / len, gy / len]};
  }
}

// ------------------------------------------------------------------ the city
// An avenue with three rows of towers down each side. x is across (0 is the
// middle of the avenue), y is up from the street, z is along the avenue. The
// city repeats every CITY.z along its length, so the flight never runs out;
// a block is as long as the camera travels in one beat of the music.
export const CITY = {block: 598, blocks: 14, z: 598 * 14, clear: 300, curb: 262};
export type Tower = {x0: number; x1: number; z0: number; z1: number; h: number; hue: number; side: number; row: number; block: number};

export function buildCity(r: () => number): Tower[] {
  const towers: Tower[] = [];
  for (let block = 0; block < CITY.blocks; block++) for (const side of [-1, 1]){
    let inner = CITY.clear + r() * 46;
    for (let row = 0; row < 3; row++){
      const w = [230, 300, 380][row] + r() * [130, 170, 240][row];
      const d = 300 + r() * 150;                                 // what is left of the block is the cross street
      const z0 = block * CITY.block + (CITY.block - d) * (0.4 + 0.2 * r());
      const h = ([540, 820, 1250][row] + r() * [760, 1150, 1500][row]) * (r() < 0.17 ? 1.75 : 1);
      towers.push({x0: side * inner, x1: side * (inner + w), z0, z1: z0 + d, h, hue: r(), side, row, block});
      inner += w + 60 + r() * 90;
    }
  }
  return towers;
}

// The signs: one of the glossary's domains in lights on a tower's face, and
// some of the list's words lower down, like shop signs. `word` is the cell of
// the picture it shows; `w` and `h` are its size.
export type Sign = {x: number; y: number; z: number; word: number; w: number; h: number; hue: number};
export function citySigns(towers: Tower[], r: () => number, domains: number): {domains: Sign[]; words: Sign[]} {
  const out = {domains: [] as Sign[], words: [] as Sign[]};
  let d = 0, w = 0;
  for (const t of towers){
    if (t.row === 0 && (t.block + (t.side > 0 ? 1 : 0)) % 2 === 0){
      out.domains.push({x: t.x0 + t.side * 175, y: Math.min(t.h * 0.78, 420 + r() * 330), z: t.z0 - 6, word: d++ % domains, w: 420, h: 105, hue: t.hue});
    }
    if (t.row === 0){
      // two words a tower, hung out over the pavement where the avenue can read them
      for (const high of [96 + r() * 60, 230 + r() * 110]) out.words.push({x: t.x0 - t.side * (20 + r() * 26), y: high, z: t.z0 + (t.z1 - t.z0) * r(), word: (w++ * 7) % 32, w: 150, h: 37.5, hue: t.hue});
    }
    if (t.row === 1 && t.block % 3 === 1) out.domains.push({x: (t.x0 + t.x1) / 2, y: t.h * 0.86, z: t.z0 - 6, word: d++ % domains, w: 520, h: 130, hue: t.hue});
  }
  return out;
}

// One point of the city. `kind` says what it is, for the shader: 0 a window
// on a face towards the camera, 1 a window on a face along the avenue, 2 a
// tower's outline, 3 a line on the road, 4 the pulse line down the middle of
// it, 5 a mote in the air.
export type CityPoint = {p: [number, number, number]; kind: number; hue: number};
export function cityPoints(towers: Tower[]){
  const weight = towers.map((t) => (Math.abs(t.x1 - t.x0) + (t.z1 - t.z0)) * t.h * (t.row === 0 ? 1.5 : t.row === 1 ? 0.8 : 0.4));
  const total = weight.reduce((s, x) => s + x, 0);
  const lineLen = towers.map((t) => 3 * t.h + 2 * (Math.abs(t.x1 - t.x0) + (t.z1 - t.z0)) + Math.abs(t.x1 - t.x0) + (t.z1 - t.z0));
  const lineTotal = lineLen.reduce((s, x) => s + x, 0);
  const pickBy = (list: number[], sum: number, r: () => number) => { let at = r() * sum, i = 0; while (i < list.length - 1 && at > list[i]){ at -= list[i]; i++; } return i; };
  const COL = 34, FLOOR = 42;
  const floorLit = (ti: number, floor: number) => { const k = fixed(ti, floor, 91); return k < 0.14 ? 0.96 : k < 0.3 ? 0.1 : 0.52; };

  return (r: () => number): CityPoint => {
    const k = r();
    if (k < 0.56){
      // a lit window: on the face towards us, or the one along the avenue
      for (;;){
        const ti = pickBy(weight, total, r), t = towers[ti], wide = Math.abs(t.x1 - t.x0), deep = t.z1 - t.z0;
        const front = r() < wide / (wide + deep * 1.25);
        const cols = Math.max(1, Math.floor(((front ? wide : deep) - 28) / COL)), floors = Math.max(1, Math.floor((t.h - 70) / FLOOR));
        const c = Math.floor(r() * cols), f = Math.floor(r() * floors);
        if (fixed(ti * 2 + (front ? 0 : 1), c, f) > floorLit(ti, f)) continue;
        const along = 14 + (c + 0.5) * (((front ? wide : deep) - 28) / cols), y = 52 + f * FLOOR;
        return front
          ? {p: [t.x0 + t.side * along, y, t.z0], kind: 0, hue: t.hue}
          : {p: [t.x0, y, t.z0 + along], kind: 1, hue: t.hue};
      }
    }
    if (k < 0.78){
      // a tower's outline: three uprights, the roof, and the foot of the two faces that show
      const ti = pickBy(lineLen, lineTotal, r), t = towers[ti], wide = Math.abs(t.x1 - t.x0), deep = t.z1 - t.z0;
      let at = r() * lineLen[ti];
      const j = () => bell(r) * 0.7;
      if (at < 3 * t.h){
        const which = Math.floor(at / t.h), y = at - which * t.h;
        const [x, z] = which === 0 ? [t.x0, t.z0] : which === 1 ? [t.x0, t.z1] : [t.x1, t.z0];
        return {p: [x + j(), y, z + j()], kind: 2, hue: t.hue};
      }
      at -= 3 * t.h;
      const round = 2 * (wide + deep);
      if (at < round){
        const x = at < wide ? t.x0 + t.side * at : at < wide + deep ? t.x1 : at < 2 * wide + deep ? t.x1 - t.side * (at - wide - deep) : t.x0;
        const z = at < wide ? t.z0 : at < wide + deep ? t.z0 + (at - wide) : at < 2 * wide + deep ? t.z1 : t.z1 - (at - 2 * wide - deep);
        return {p: [x + j(), t.h, z + j()], kind: 2, hue: t.hue};
      }
      at -= round;
      return at < wide ? {p: [t.x0 + t.side * at, 0, t.z0 + j()], kind: 2, hue: t.hue} : {p: [t.x0 + j(), 0, t.z0 + (at - wide)], kind: 2, hue: t.hue};
    }
    if (k < 0.885){
      // the road: its two kerbs, the dashes down each lane, and the cross streets
      const q = r(), z = r() * CITY.z;
      if (q < 0.38) return {p: [(r() < 0.5 ? -1 : 1) * CITY.curb + bell(r) * 0.8, 0, z], kind: 3, hue: 0};
      if (q < 0.58){
        const dash = Math.floor(z / (CITY.block / 3)) * (CITY.block / 3) + r() * 86;
        return {p: [(r() < 0.5 ? -1 : 1) * (CITY.curb / 2) + bell(r) * 0.8, 0, dash], kind: 3, hue: 0};
      }
      const street = Math.floor(r() * CITY.blocks) * CITY.block + (r() < 0.5 ? 40 : 78);
      return {p: [(r() < 0.5 ? -1 : 1) * (CITY.curb + r() * 2100), 0, street + bell(r) * 0.8], kind: 3, hue: 0};
    }
    if (k < 0.925){
      // the pulse line: a heartbeat's trace drawn down the middle of the road, one beat a block
      const g = (x: number, at: number, wide: number) => Math.exp(-Math.pow((x - at) / wide, 2));
      const u = r() < 0.45 ? 0.36 + r() * 0.12 : r();                       // more points where the trace is steep
      const x = 16 * g(u, 0.2, 0.03) - 26 * g(u, 0.37, 0.011) + 150 * g(u, 0.4, 0.013) - 46 * g(u, 0.435, 0.011) + 34 * g(u, 0.62, 0.05);
      return {p: [x + bell(r) * 0.7, 0, (Math.floor(r() * CITY.blocks) + u) * CITY.block], kind: 4, hue: 0};
    }
    // motes: dust in the air over the avenue, thinning out with height
    return {p: [(r() * 2 - 1) * 2300, 20 + 2900 * r() * r(), r() * CITY.z], kind: 5, hue: r()};
  };
}
