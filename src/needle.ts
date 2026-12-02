import { distance, fallingTide, type Point } from './bay.ts';

export const echoes = [
  { x: 286, y: -1052, depth: 42, note: 'A second echo. Bottom rising southwest.' },
  { x: 185, y: -1011, depth: 19, note: 'Rock shoulder. Follow the rise west-southwest.' },
  { x: 90, y: -972, depth: 8, note: 'Pinnacle crest. Needle Reef charted.' },
] as const;
export const crest = echoes[2];
export const echoReach = 39;
export const reefSpecies = 'amberjack' as const;
export const onReef = (p: Point) => distance(p, crest) <= 94;
export const baitAtReef = (day: number): Point =>
  ({ x: crest.x + (fallingTide(day) ? 32 : -27), y: crest.y + (fallingTide(day) ? -6 : 8) });
export function castGuide(boat: Point, bait: Point) {
  const dx = bait.x - boat.x, dy = bait.y - boat.y, length = Math.hypot(dx,dy) || 1;
  return { x: bait.x + 20*dx/length, y: bait.y + 20*dy/length };
}

export interface Retrieve {
  crossing: number | null;
  travel: number;
  pause: number;
  result?: 'short' | 'sank' | 'turned';
}
export function newRetrieve(boat: Point, landing: Point, bait: Point): Retrieve {
  const dx = boat.x-landing.x, dy = boat.y-landing.y, length = Math.hypot(dx,dy);
  const along = length ? ((bait.x-landing.x)*dx + (bait.y-landing.y)*dy)/length : 0;
  const across = length ? Math.abs((bait.x-landing.x)*dy - (bait.y-landing.y)*dx)/length : Infinity;
  const crosses = along >= 8 && along <= length-9 && across <= 13;
  return { crossing: crosses ? along/length : null, travel: 0, pause: 0 };
}
export function wakeApproach(r: Retrieve) {
  if (r.crossing === null || r.travel < r.crossing) return 0;
  return Math.min(1, (r.travel - r.crossing) / (1 - r.crossing));
}
export function wakeStage(r: Retrieve) {
  const approach = wakeApproach(r);
  if (approach === 0) return 'winding';
  return approach < .34 ? 'following' : 'closing';
}
// Travel goes from the splash (0) to the gunwale (1). A pause only draws a strike once the wake closes.
export function retrieveTick(r: Retrieve, held: boolean, dt: number): Retrieve {
  if (r.result || (!held && r.travel === 0)) return r;
  const travel = Math.min(1,r.travel + (held ? .16*dt : 0));
  const pause = held ? 0 : r.pause+dt;
  let result: Retrieve['result'];
  if (travel >= 1) result = r.crossing === null ? 'short' : 'turned';
  else if (pause >= .62 && wakeStage(r) !== 'closing') result = 'sank';
  return { ...r, travel, pause, result };
}
export const reefMiss = {
  short: 'The lure missed the bait. Cast beyond the flashing school.',
  sank: 'The lure sank. Keep winding until the wake closes.',
  turned: 'The jack turned at the skiff. Pause when its wake closes.',
};
