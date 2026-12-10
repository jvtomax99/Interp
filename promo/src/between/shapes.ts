// Where the points of light go: the name, a heart, a net of nodes and
// threads, and the room full of net the camera then flies through. Every die
// is a seeded one, so each browser tab that renders a frame builds exactly
// the same points.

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

// A heart: the well-known surface (x² + 9/4 y² + z² − 1)³ = x² z³ + 9/80 y² z³,
// found along a ray from the middle by halving. Returned as screen axes:
// x right, y down, z away, about -1..1.
function heartAlong(dx: number, dy: number, dz: number){
  const inside = (r: number) => {
    const x = dx * r, y = dy * r, z = dz * r, k = x * x + 2.25 * y * y + z * z - 1;
    return k * k * k - x * x * z * z * z - 0.1125 * y * y * z * z * z < 0;
  };
  let lo = 0, hi = 2;
  for (let i = 0; i < 22; i++){ const mid = (lo + hi) / 2; if (inside(mid)) lo = mid; else hi = mid; }
  return lo;
}
export function heartPoint(r: () => number): [number, number, number] {
  for (;;){
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const dx = s * Math.cos(th), dy = s * Math.sin(th), dz = u;
    const far = heartAlong(dx, dy, dz);
    if (r() > (far * far) / 1.9) continue;                       // even out: more points where it is wide
    const depth = r() < 0.16 ? Math.cbrt(r()) * 0.94 : 1 - Math.abs(bell(r)) * 0.012;   // a few inside, as a glow
    const k = far * depth * 0.86;
    return [dx * k, -(dz * k - 0.1), dy * k];
  }
}

// The net: nodes in two lobes, each tied to its nearest few. Sizes in pixels
// round the middle. The first node is the one in the middle the camera flies into.
export type Net = {nodes: [number, number, number, number][]; edges: [number, number][]};
export function buildNet(r: () => number): Net {
  const nodes: Net['nodes'] = [[0, 0, 0, 1]];
  for (const side of [-1, 1]){
    for (let i = 0; i < 56; i++){
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), k = 0.25 + 0.75 * Math.cbrt(r());
      nodes.push([side * 215 + s * Math.cos(th) * 250 * k, u * 235 * k, s * Math.sin(th) * 215 * k, r() < 0.14 ? 0.8 : 0.3 + r() * 0.3]);
    }
  }
  for (let i = 0; i < 9; i++) nodes.push([bell(r) * 60, bell(r) * 150, bell(r) * 120, 0.4]);   // the bridge between the lobes
  const seen = new Set<string>(), edges: Net['edges'] = [];
  nodes.forEach((a, i) => {
    const near = nodes.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j] as const).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]);
    for (const [, j] of near.slice(0, i === 0 ? 7 : 3)){
      const key = Math.min(i, j) + '-' + Math.max(i, j);
      if (!seen.has(key)){ seen.add(key); edges.push([i, j]); }
    }
  });
  return {nodes, edges};
}

// One point of the net: on a node (along = -1) or somewhere along a thread.
export function netPoint(net: Net, lengths: number[], total: number, r: () => number): {p: [number, number, number]; along: number; phase: number} {
  if (r() < 0.3){
    const pick = r() < 0.03 ? 0 : Math.floor(r() * net.nodes.length), n = net.nodes[pick], spread = 3 + n[3] * 9;
    return {p: [n[0] + bell(r) * spread, n[1] + bell(r) * spread, n[2] + bell(r) * spread], along: -1, phase: r()};
  }
  let at = r() * total, e = 0;
  while (e < lengths.length - 1 && at > lengths[e]){ at -= lengths[e]; e++; }
  const [i, j] = net.edges[e], a = net.nodes[i], b = net.nodes[j], t = r();
  return {p: [a[0] + (b[0] - a[0]) * t + bell(r) * 1.3, a[1] + (b[1] - a[1]) * t + bell(r) * 1.3, a[2] + (b[2] - a[2]) * t + bell(r) * 1.3], along: t, phase: (e * 0.6180339887) % 1};
}

// The room the camera flies through once it is inside the net: nodes and
// threads round a way through the middle, thinning out towards the sides,
// and repeating along its depth so the flight can go on for as long as it
// likes. x and y are from the middle, z is 0..FIELD.z.
export const FIELD = {clear: 120, near: 480, far: 900, z: 2700};
const nearZ = (a: number, b: number) => (b - a > FIELD.z / 2 ? b - FIELD.z : a - b > FIELD.z / 2 ? b + FIELD.z : b);   // b's depth, on whichever turn of the room is nearest a
export function buildField(r: () => number, count: number): Net {
  const nodes: Net['nodes'] = [];
  const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - nearZ(a[2], b[2]));
  for (let tries = 0; nodes.length < count && tries < count * 60; tries++){
    const th = r() * Math.PI * 2, rho = (FIELD.near + (FIELD.far - FIELD.near) * r()) * Math.sqrt(r());
    const n: [number, number, number, number] = [Math.cos(th) * rho, Math.sin(th) * rho, r() * FIELD.z, r() < 0.12 ? 0.9 : 0.25 + r() * 0.35];
    if (rho < FIELD.clear) continue;
    if (nodes.some((m) => gap(n, m) < 120)) continue;
    nodes.push(n);
  }
  const seen = new Set<string>(), edges: Net['edges'] = [];
  nodes.forEach((a, i) => {
    const near = nodes.map((b, j) => [gap(a, b), j] as const).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]);
    for (const [, j] of near.slice(0, a[3] > 0.8 ? 5 : 3)){
      const b = nodes[j], key = Math.min(i, j) + '-' + Math.max(i, j);
      // not one that crosses the camera's way
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(a[0] + dx * t, a[1] + dy * t) < FIELD.clear - 15) continue;
      if (!seen.has(key)){ seen.add(key); edges.push([i, j]); }
    }
  });
  return {nodes, edges};
}
export const fieldLengths = (f: Net) => f.edges.map(([i, j]) => { const a = f.nodes[i], b = f.nodes[j]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - nearZ(a[2], b[2])); });

// One point of that room. `along` says what it is, for the shader: -2 on a
// node, 2..3 along a thread, -3 a mote of dust hanging in the air.
export function fieldPoint(field: Net, lengths: number[], total: number, r: () => number): {p: [number, number, number]; along: number; phase: number} {
  const k = r();
  if (k < 0.1){
    const th = r() * Math.PI * 2, rho = 40 + (FIELD.far + 300) * Math.sqrt(r());
    return {p: [Math.cos(th) * rho, Math.sin(th) * rho, r() * FIELD.z], along: -3, phase: r()};
  }
  if (k < 0.28){
    const n = field.nodes[Math.floor(r() * field.nodes.length)], spread = 3 + n[3] * 10;
    return {p: [n[0] + bell(r) * spread, n[1] + bell(r) * spread, n[2] + bell(r) * spread], along: -2, phase: r()};
  }
  let at = r() * total, e = 0;
  while (e < lengths.length - 1 && at > lengths[e]){ at -= lengths[e]; e++; }
  const [i, j] = field.edges[e], a = field.nodes[i], b = field.nodes[j], bz = nearZ(a[2], b[2]), t = r();
  return {p: [a[0] + (b[0] - a[0]) * t + bell(r) * 1.4, a[1] + (b[1] - a[1]) * t + bell(r) * 1.4, a[2] + (bz - a[2]) * t + bell(r) * 1.4], along: 2 + t, phase: (e * 0.6180339887) % 1};
}
