import { fallingTide, type Boat, type Point } from './bay.ts';

export const flatsMouth = { x: 508, y: -1300 };
export const permitPool = { x: 612, y: -1300 };
export const permitSpecies = 'permit' as const;
export const atMouth = (p: Point) => Math.hypot(p.x-flatsMouth.x,p.y-flatsMouth.y) <= 35;
export const onShelf = (p: Point) => p.x >= flatsMouth.x && Math.abs(p.y-flatsMouth.y) <= 87;
export const inPool = (p: Point) => Math.hypot((p.x-permitPool.x)/45,(p.y-permitPool.y)/52) <= 1;
export function channelY(day: number, x: number) {
  const u = Math.max(0, Math.min(1,(x-flatsMouth.x)/80));
  return flatsMouth.y + (fallingTide(day) ? -29 : 29)*Math.sin(Math.PI*u);
}
export function poleWater(day: number, p: Point) {
  if (inPool(p)) return true;
  if (p.x < flatsMouth.x) return atMouth(p);
  return p.x <= flatsMouth.x+80 && Math.abs(p.y-channelY(day,p.x)) <= 15;
}
export function pushStroke(b: Boat, dx: number, dy: number) {
  const length = Math.hypot(dx,dy);
  if (!Number.isFinite(length) || length < 9) return;
  const speed = Math.min(123,length*1.8);
  b.vx = -dx/length*speed;
  b.vy = -dy/length*speed;
  b.heading = Math.atan2(b.vy,b.vx);
}
// Each stroke coasts to a stop. Only a new stroke is needed to back off a bar.
export function poleStep(b: Boat, day: number, dt: number) {
  const next = { x:b.x+b.vx*dt, y:b.y+b.vy*dt };
  if (!poleWater(day,next)) {
    const grounded = Math.hypot(b.vx,b.vy)>4;
    b.vx = b.vy = 0;
    return grounded;
  }
  b.x = next.x;
  b.y = next.y;
  const drag = Math.exp(-3.4*dt);
  b.vx *= drag;
  b.vy *= drag;
  return false;
}
export function feedingPermit(day: number, seconds: number) {
  const t = seconds*.17 + day*.7, side = fallingTide(day) ? 1 : -1;
  const beat = seconds%3.6;
  const lift = Math.max(0,1-Math.abs(beat-.55)/.47,1-Math.abs(beat-1.57)/.47);
  return { x:permitPool.x+side*14*Math.cos(t), y:permitPool.y+23*Math.sin(t),
    angle:Math.atan2(23*Math.cos(t),-side*14*Math.sin(t)), lift };
}
export function crabCast(day: number, seconds: number, target: Point) {
  const from = feedingPermit(day,seconds);
  const dx = target.x-from.x, dy = target.y-from.y;
  const along = dx*Math.cos(from.angle)+dy*Math.sin(from.angle);
  const across = Math.abs(dy*Math.cos(from.angle)-dx*Math.sin(from.angle));
  const result = Math.hypot(dx,dy)<12 ? 'spooked' : along>=12 && along<=35 && across<=13 ? 'follows' : 'wide';
  return { from, result } as const;
}
