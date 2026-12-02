import { distance, fallingTide, type Boat, type Point } from './bay.ts';
import { inPool } from './flats.ts';

export const motorSlip = { x:612, y:-1335 };
export const raceGate = { x:612, y:-1374 };
export const raceCenter = { x:605, y:-1440 };
export const ridgeX = 605;
export const atSlip = (p: Point) => inPool(p) && distance(p,motorSlip)<=19;
export const inRace = (p: Point) => Math.hypot((p.x-raceCenter.x)/63,(p.y-raceCenter.y)/46)<=1;
export function passageWidth(y: number) {
  return 13 + Math.min(15,Math.abs(y-raceGate.y)*.52);
}
export function motorWater(p: Point) {
  // Two short banks divide the foam run from its eddy. Their tips leave a slot in the middle.
  if (Math.abs(p.y-(raceCenter.y+10))<4 && Math.abs(p.x-ridgeX)>5 && Math.abs(p.x-ridgeX)<38) return false;
  return inRace(p) || (p.y>=raceCenter.y && p.y<=motorSlip.y+19 && Math.abs(p.x-raceGate.x)<=passageWidth(p.y));
}
export function tideClock(seconds: number) {
  const phase = seconds%15;
  return { slack:phase>=10, countdown:Math.ceil(phase<10 ? 10-phase : 15-phase) };
}
export function runMotor(b: Boat & { washUntil?:number }, stick: Point, dt: number, seconds: number) {
  const gain=1-Math.exp(-12*dt);
  b.vx+=(stick.x*102-b.vx)*gain;
  const wash=seconds<(b.washUntil??0);
  b.vy+=((wash ? 48 : stick.y*102)-b.vy)*gain;
  if (stick.x || stick.y) {
    const turn=Math.atan2(stick.y,stick.x)-b.heading;
    b.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*gain;
  }
  const x=b.x+b.vx*dt, y=b.y+b.vy*dt;
  if (b.y>=raceGate.y && y<raceGate.y && !tideClock(seconds).slack) {
    b.washUntil=seconds+.37;
    b.vy=48;
    return 'wash';
  }
  if (motorWater({x,y:b.y})) b.x=x; else b.vx=0;
  if (motorWater({x:b.x,y})) b.y=y; else b.vy=0;
  return;
}

export const shrimpDirection = (day:number) => fallingTide(day) ? 1 : -1;
export function shrimpLane(day:number) {
  return {x:ridgeX-shrimpDirection(day)*27,y:raceCenter.y};
}
export interface Shrimp {
  day:number;
  start:Point;
  drift:number;
  feed:number;
  feeding:boolean;
  result?:'wide'|'short'|'shell'|'take';
  takeDelay:number;
}
export const newShrimp = (day:number,start:Point):Shrimp => ({day,start:{...start},drift:0,feed:0,feeding:false,takeDelay:0});
function upstream(s:Shrimp) { return (s.start.x-ridgeX)*shrimpDirection(s.day); }
export function shrimpStage(s:Shrimp) {
  if (s.result==='take') return 'flash';
  if (upstream(s)+s.drift < -6) return 'drift';
  return s.feed>=.72 && upstream(s)+s.drift>=4 ? 'release' : 'feed';
}
export function shrimpTick(s:Shrimp,held:boolean,dt:number):Shrimp {
  if (s.result) return s.result==='take' ? {...s,takeDelay:s.takeDelay+dt} : s;
  const next={...s,drift:s.drift+dt*17,feed:s.feed+(held?dt:0),feeding:held};
  const start=upstream(s), along=start+next.drift;
  if ((start < -48 || start > -12 || Math.abs(s.start.y-raceCenter.y)>9) && next.drift>=21) next.result='wide';
  else if (next.feed>1.6) next.result='shell';
  else if (!held && s.feeding) next.result=shrimpStage(next)==='release' ? 'take' : 'short';
  else if (along>24 && !held) next.result='short';
  return next;
}
export function shrimpPosition(s:Shrimp):Point {
  const along=upstream(s)+s.drift, side=shrimpDirection(s.day);
  const bend=Math.max(0,Math.min(1,(along+5)/16));
  const swing=Math.min(1,s.feed/1.2)*bend;
  return {x:ridgeX+side*(along-9*swing),y:s.start.y+20*swing};
}
