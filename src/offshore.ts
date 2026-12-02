import type { Point } from './bay.ts';

export const grounds = {
  sounding: { name: 'Sounding Bank', depth: 1, gate: 65, rise: { x: 290, y: -155 }, premium: 14, drift: 10, wind: 18, swell: 5 },
  gale: { name: 'Gale Cut', depth: 2, gate: -365, rise: { x: 358, y: -595 }, premium: 38, drift: 18, wind: 57, swell: 20 },
  bell: { name: 'Bell Buoy Drop', depth: 3, gate: -844, rise: { x: 342, y: -1050 }, premium: 0, drift: 0, wind: 4, swell: 2 },
} as const;
export type Ground = keyof typeof grounds;
export const groundAt = (y: number): Ground | undefined =>
  y < grounds.bell.gate ? 'bell' : y < grounds.gale.gate ? 'gale' : y < grounds.sounding.gate ? 'sounding' : undefined;
export const windSign = (day: number) => day % 2 ? 1 : -1;
export function seaMotion(ground: Ground, day: number, seconds: number) {
  const g = grounds[ground], phase = seconds * 0.95 + day;
  return { x: windSign(day) * g.wind * (0.68 + 0.32 * Math.sin(phase)), y: g.swell * Math.sin(phase * 1.7) };
}
export function bankFloat(start: Point, ground: Ground, day: number, seconds: number) {
  return { x: start.x + windSign(day) * grounds[ground].drift * seconds, y: start.y + 2 * Math.sin(seconds * 2) };
}
