import { distance, type Point } from './bay.ts';

export const westReef = { x: 246, y: 444 };
export const passLength = 8;
export const inRibbonWater = (p: Point) => Math.abs(p.x - westReef.x) <= 73 && Math.abs(p.y - westReef.y) <= 25;
export type RibbonCast = 'lead' | 'spook' | 'wide';

// The return arc joins the end of one feeding run to the start of the next.
export function ribbonPass(seconds: number) {
  const pass = Math.floor(seconds / passLength);
  const t = seconds % passLength;
  const sign = pass % 2 ? -1 : 1;
  const charge = t >= 3;
  const progress = charge ? (t - 3) / 5 : t / 3;
  const shark = {
    x: westReef.x + sign * (charge ? -24 + progress * 48 : -24 - 9 * Math.sin(progress * Math.PI)),
    y: westReef.y + (charge ? Math.sin(progress * Math.PI) * 4 : -14 * Math.sin(progress * Math.PI)),
  };
  const lead = { x: shark.x + sign * 32, y: shark.y };
  return { pass, shark, lead, sign, charge };
}
export function readRibbonCast(seconds: number, point: Point): RibbonCast {
  const { shark, lead, charge } = ribbonPass(seconds);
  if (distance(shark, point) <= 16) return 'spook';
  return charge && distance(lead, point) <= 19 ? 'lead' : 'wide';
}
export function ribbonBeat(time: number) {
  if (time < 1.65) return 'open';
  if (time < 2.4) return 'turn';
  if (time < 3.35) return 'first';
  if (time < 4.35) return 'tail';
  if (time < 5.35) return 'second';
  return 'glide';
}
export function jumpsSeen(time: number) {
  return time >= 5.35 ? 3 : time >= 4.35 ? 2 : time >= 2.4 ? 1 : 0;
}
