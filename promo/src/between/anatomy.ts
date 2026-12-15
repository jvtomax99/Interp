// The 3D Body's numbers that the picture and the timeline both need: where the
// heart is, the camera that looks at the body, and where a point of the body
// falls in the picture (a label's line ends there). Metres, y up, +z the
// body's front, +x its left, as in the app's own model (atlas/models/).

export const HEART: [number, number, number] = [0.02484, 1.29717, 0.03019];     // the middle of the heart (body.json, structures[0].at)
export const MID: [number, number, number] = [0, 0.9, 0];                        // the middle of the body, for the exploded view
export const FAR = 1.32;                                                         // the furthest corner from the heart (a toe)
// The systems, in the order make-body.cjs writes them; a 16th group is the heart itself.
export const SYSTEMS = ['cardiac', 'arterial', 'venous', 'skeletal', 'respiratory', 'digestive', 'urinary', 'endocrine', 'lymphatic', 'nervous', 'sensory', 'connective', 'muscular', 'integumentary', 'reproductive'];
export const GROUPS = 16, HEART_GROUP = 15;

export type M4 = number[];      // 16 numbers, a column at a time
export const mul = (a: M4, b: M4): M4 => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++){ let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
};
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export type BodyCam = {
  look: [number, number, number];     // the point the camera looks at
  dist: number;                       // how far back it is
  focal: number;                      // its lens, in the video's pixels (1400 is the dust's own; longer is flatter)
  lift: number;                       // how far above the point it sits, as an angle
  yaw: number;                        // how far the body is turned about its upright
  pivot: [number, number];            // where that upright stands (x, z)
  centre: number;                     // the picture's y that the looked-at point falls on (540 is the middle)
};
// The camera stands in front of the body (+z) and the body turns: returns the
// matrix that takes a point of the body to the picture, the camera's place and
// the light's direction as the body sees them (so a turned body is lit from
// the same side of the picture).
export function bodyView(c: BodyCam){
  const eyeW = [c.look[0], c.look[1] + c.dist * Math.sin(c.lift), c.look[2] + c.dist * Math.cos(c.lift)];
  const fwd = unit(sub(c.look, eyeW)), right = unit(cross(fwd, [0, 1, 0])), up = cross(right, fwd);
  const view: M4 = [right[0], up[0], -fwd[0], 0, right[1], up[1], -fwd[1], 0, right[2], up[2], -fwd[2], 0, -dot(right, eyeW), -dot(up, eyeW), dot(fwd, eyeW), 1];
  const near = 0.03, far = 40;
  const proj: M4 = [c.focal / 960, 0, 0, 0, 0, c.focal / 540, 0, 0, 0, -(540 - c.centre) / 540, -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0];
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), [px, pz] = c.pivot;
  // turn about the upright through the pivot
  const model: M4 = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, px - cy * px - sy * pz, 0, pz + sy * px - cy * pz, 1];
  const back = (v: number[], point: boolean) => {          // the same turn, undone
    const x = v[0] - (point ? px : 0), z = v[2] - (point ? pz : 0);
    return [cy * x - sy * z + (point ? px : 0), v[1], sy * x + cy * z + (point ? pz : 0)] as [number, number, number];
  };
  const lightW = unit([-0.55, 0.62, 0.56]);                  // from the upper left, a little in front
  const pv = mul(proj, view);
  return {mvp: mul(pv, model), eye: back(eyeW, true), light: back(lightW, false), sideways: [pv[0], pv[1], pv[2], pv[3]] as [number, number, number, number]};
}
// Where a point of the body is in the picture: x, y in the video's pixels.
export function place(mvp: M4, p: number[]): [number, number, number] {
  const x = mvp[0] * p[0] + mvp[4] * p[1] + mvp[8] * p[2] + mvp[12], y = mvp[1] * p[0] + mvp[5] * p[1] + mvp[9] * p[2] + mvp[13], w = mvp[3] * p[0] + mvp[7] * p[1] + mvp[11] * p[2] + mvp[15];
  return [960 + (x / w) * 960, 540 - (y / w) * 540, w];
}
