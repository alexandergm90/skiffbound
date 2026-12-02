import type { Region } from './catalog.ts';

export interface Landing {
  x: number;
  y: number;
}
const harborSchools = [
  { x: 89, y: 196 },
  { x: 183, y: 153 },
  { x: 284, y: 187 },
];
const coveSchools = [
  { x: 78, y: 217 },
  { x: 174, y: 201 },
  { x: 279, y: 228 },
];
export const schools = (r: Region) =>
  r === 'cove' ? coveSchools : harborSchools;

// Scene coordinates are independent of the phone's aspect ratio.
export function aimAt(region: Region, x: number, y: number): Landing {
  // Keep the float clear of the pier pilings and cove headlands.
  const minY =
    region === 'cove'
      ? x > 294
        ? 224
        : 193
      : region === 'pier' && x < 69
        ? 213
        : region === 'mouth'
          ? 149
          : 102;
  return {
    x: Math.round(Math.max(23, Math.min(337, x))),
    y: Math.round(Math.max(minY, Math.min(252, y))),
  };
}
export function readWater(region: Region, p: Landing) {
  const distances = schools(region).map((q) =>
    Math.hypot(p.x - q.x, (p.y - q.y) * 1.35),
  );
  const distance = Math.min(...distances);
  return { spot: distances.indexOf(distance), distance };
}
