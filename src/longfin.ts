import { distance, fallingTide, type Point } from './bay.ts';

export const tunaSpecies = 'bluefin' as const;
export const channel = { x: 394, y: -1330 };
export const shoalStart = { x: 147, y: -1018 };
export const crossingTime = 26;
export const onChannel = (p: Point) => distance(p,channel) <= 119;
export const channelEntry = (day: number) => ({ x: channel.x + (fallingTide(day) ? 42 : -42), y: channel.y });
export interface ShoalTrack {
  day: number;
  seconds: number;
  marks: (Point & { at: number })[];
  fix?: Point & { at: number };
  intercepted?: true;
}
export function shoalAt(day: number, seconds: number): Point {
  const end = channelEntry(day);
  if (seconds <= crossingTime) {
    const progress = seconds / crossingTime;
    return { x: shoalStart.x + (end.x-shoalStart.x)*progress, y: shoalStart.y + (end.y-shoalStart.y)*progress };
  }
  // The school mills at the channel mouth, allowing a late skiff to reacquire it.
  const t = (seconds-crossingTime)*.42;
  return { x: end.x + 23*Math.sin(t), y: end.y + 12*(Math.cos(t)-1) };
}
export const pingRange = 145;
export function canPing(track: ShoalTrack, boat: Point, seconds: number) {
  const point = shoalAt(track.day,seconds), last = track.fix ?? track.marks.at(-1);
  return Number.isFinite(seconds) && seconds >= track.seconds && distance(boat,point)<=pingRange &&
    (!last || (seconds-last.at>=2 && distance(last,point)>=24));
}
export function meeting(track: ShoalTrack, boat: Point, seconds: number) {
  if (track.marks.length<2 || seconds<track.seconds || !Number.isFinite(seconds)) return;
  const range = distance(boat,shoalAt(track.day,seconds));
  if (!track.intercepted && range<=38 && distance(boat,track.marks[0])>=64 && seconds>=track.marks[1].at+1) return 'intercept';
  if (track.intercepted && seconds>=crossingTime && range<=64 && onChannel(boat)) return 'discover';
}
export function tunaPass(day: number, seconds: number) {
  const t = seconds % 8;
  const sign = fallingTide(day) ? 1 : -1;
  const origin = channelEntry(day);
  const x = origin.x + sign*(-47 + 16*Math.min(t,6));
  const y = origin.y - 3*Math.sin(t);
  return { x, y, sign, visible:t<6, casting:t>=.6 && t<=5, lead:{x:x+sign*18,y} };
}
export interface Bluefin {
  led: boolean;
  passTime: number;
  day: number;
  base: number;
  yaw: number;
}
export function bowRun(time: number, tuna: Bluefin) {
  const beat = time % 9;
  const side = (Math.floor(time/9)%2 === 0 ? 1 : -1)*(fallingTide(tuna.day)?1:-1);
  const target = side*1.02;
  const run = beat>=3 && beat<6.6, warning = beat>=2 && beat<3;
  const aligned = Math.abs(tuna.yaw-target)<.36;
  return { side, target, run, warning, aligned };
}
