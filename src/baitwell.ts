import { distance, patches, type Point } from './bay.ts';

export const deepSchool = patches[5];
export const nearBaitWater = (p: Point) => distance(p, deepSchool) <= 64;
export interface BaitChase {
  baitId: number;
  origin: Point;
  elapsed: number;
  follows: boolean;
}
export const chaseEnds = (chase: BaitChase) => chase.follows ? 12 : 6;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Swim toward the middle of the channel from either side of the deep school.
export function baitTrail(chase: BaitChase, time = chase.elapsed) {
  const sign = chase.origin.x > deepSchool.x ? -1 : 1;
  const at = (x: number, y: number): Point => ({ x: chase.origin.x + sign * x, y: chase.origin.y + y });
  const run = clamp((time - 3.8) / 8.2);
  const swim = clamp(time / 3.8);
  const bait = at(15 + 40 * swim + 18 * run, -12 - 26 * swim - 3 * Math.sin(time * 2));
  const turn = clamp((time - 1.6) / 2.2);
  const lunge = clamp((time - 10.75) / 1.25);
  const shark = at(6 + turn * turn * 4 + run * 19 + 43 * lunge * lunge, -77 + (2 * turn - turn * turn) * 38);
  const angle = Math.atan2(38 * (1 - turn), sign * (4 * turn + 0.1));
  const crossing = at(34 + run * 22, -39);
  return { bait, shark, angle, crossing, sign, casting: chase.follows && time >= 3.8 && time < 10.75 };
}
