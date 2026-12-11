// What the video draws from the app itself, made by three tools and fetched when a
// shot first needs it (none of it is kept in the repo):
//   the 3D Body      node between-assignments/make-body.cjs     public/between/body.bin, body.json
//   the 3D campus    node between-assignments/film-campus.cjs   public/between/campus/cNNNN.jpg, track.json
//   the HUMC Brain   node between-assignments/film-brain.cjs    public/between/brain/bNNNN.jpg, track.json
//   Dr. Smiley       (the same tool)                            public/between/smiley/: copies of the app's own drawings of him
import {staticFile} from 'remotion';

export type BodyJson = {
  source: string; corners: number; triangles: number; lo: number[]; hi: number[];
  heart: {first: number; count: number; pieces: number};
  systems: {name: string; first: number; count: number; pieces: number}[];
  pieces: number[][];            // system, first, count, middle x y z, size, in the heart, outermost corner x y z
  names: string[];
  structures: {id: string; en: string; es: string; at: number[]; pieces: number[]; sides: {side: string; en: string; es: string; at: number[]}[]}[];
};
// For each film frame: where each of the five buildings' roofs is in the picture (x, y in the video's pixels, and 1 if it is in front of the camera).
export type CampusTrack = {frames: number; names: Record<string, string>; roofs: Record<string, [number, number, number][]>; levels: Record<string, number[]>};

const once = <X,>(make: () => Promise<X>) => { let p: Promise<X> | null = null; return () => (p ??= make()); };
const get = (file: string, tool: string) => fetch(staticFile(file)).then((r) => {
  if (!r.ok) throw new Error(`${file} is not there yet: run "node between-assignments/${tool}" in promo/ first.`);
  return r;
});
export const bodyJson = once(() => get('between/body.json', 'make-body.cjs').then((r) => r.json() as Promise<BodyJson>));
export const bodyBin = once(() => get('between/body.bin', 'make-body.cjs').then((r) => r.arrayBuffer()));
export const campusTrack = once(() => get('between/campus/track.json', 'film-campus.cjs').then((r) => r.json() as Promise<CampusTrack>));
export const campusFrame = (n: number) => staticFile(`between/campus/c${String(n).padStart(4, '0')}.jpg`);
// The brain's film: the page's own counts and regions, and for each film frame where each region's middle is in the
// picture (x, y in the video's pixels, and 1 if it is in front of the camera).
export type BrainTrack = {frames: number; nuclei: number; tracts: number; loci: number; measured: string; groups: Record<string, {name: string; region: string; color: string; n: number}>; at: Record<string, [number, number, number][]>};
export const brainTrack = once(() => get('between/brain/track.json', 'film-brain.cjs').then((r) => r.json() as Promise<BrainTrack>));
export const brainFrame = (n: number) => staticFile(`between/brain/b${String(n).padStart(4, '0')}.jpg`);
// Dr. Smiley as the app draws him: his head and shoulders, the strip of his 30 faces, and his two brows.
export const SMILEY_ART = ['base', 'face', 'brow-l', 'brow-r'];
export const smileyArt = once(() => Promise.all(SMILEY_ART.map((k) => get(`between/smiley/${k}.webp`, 'film-brain.cjs').then((r) => r.blob()).then((b) => createImageBitmap(b)))));
