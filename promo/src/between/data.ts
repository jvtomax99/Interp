// What the video draws from the app itself, made by two tools and fetched when a
// shot first needs it (neither file is kept in the repo):
//   the 3D Body      node between-assignments/make-body.cjs     public/between/body.bin, body.json
//   the 3D campus    node between-assignments/film-campus.cjs   public/between/campus/cNNNN.jpg, track.json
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
