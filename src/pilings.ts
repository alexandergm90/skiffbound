import { distance, fallingTide, type Boat, type Point, type Pose } from './bay.ts';

export const lampRoute = [{x:605,y:-1470}, {x:561,y:-1538}, {x:604,y:-1595}] as const;
export const dockFace = -1662;
export const dockOpenings = [560,601,642] as const;
export const landingCenter = {x:601,y:-1618};
export type Passage = {leg:0|1|2; sighted:boolean};
export const nearLamp = (p:Point) => distance(p,lampRoute[0])<=16;
export const landingWater = (p:Point) => Math.hypot((p.x-601)/74,(p.y+1619)/62)<=1;
export const castingWater = (p:Point) => landingWater(p) && p.y>=dockFace+25;
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
function segment(p:Point,a:Point,b:Point) {
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
  return {t,range:Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)};
}
export function reflectorPair(leg:0|1) {
  const a=lampRoute[leg], b=lampRoute[leg+1];
  const along=(t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  return [along(1.12),along(1.39)];
}
export function inBeam(b:Pose,p:Point) {
  const angle=Math.atan2(p.y-b.y,p.x-b.x)-b.heading;
  return Math.cos(angle)>=Math.cos(.29);
}
export function lampWater(p:Point,leg:number) {
  return segment(p,lampRoute[0],lampRoute[1]).range<=18 ||
    (leg>=1 && segment(p,lampRoute[1],lampRoute[2]).range<=19) ||
    (leg===2 && landingWater(p) && p.y>=dockFace+13);
}
export function drivePassage(b:Boat,stick:Point,dt:number,run:Passage):Passage {
  const gain=1-Math.exp(-13*dt);
  if (stick.x || stick.y) {
    const delta=Math.atan2(stick.y,stick.x)-b.heading;
    b.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*gain;
  }
  let next=run;
  if(run.leg!==2 && !run.sighted && reflectorPair(run.leg).every(p=>inBeam(b,p))) next={...run,sighted:true};
  const speed=run.leg===2 ? 82 : 65;
  b.vx+=(stick.x*speed-b.vx)*gain;
  b.vy+=(stick.y*speed-b.vy)*gain;
  function wet(p:Point) {
    if(!lampWater(p,next.leg)) return false;
    if(next.leg===2 || next.sighted) return true;
    return segment(p,lampRoute[next.leg],lampRoute[next.leg+1]).t<=.16;
  }
  const x=b.x+b.vx*dt,y=b.y+b.vy*dt;
  if(wet({x,y:b.y})) b.x=x; else b.vx=0;
  if(wet({x:b.x,y})) b.y=y; else b.vy=0;
  if(next.leg!==2 && next.sighted && distance(b,lampRoute[next.leg+1])<=10)
    return {leg:next.leg===0?1:2,sighted:false};
  return next;
}
export function occupied(day:number,opening:number) {
  return opening===(fallingTide(day)?0:2) || opening===1;
}
export function skipTarget(boat:Point,draw:Point) {
  const scale=Math.min(1.35,120/Math.max(1,Math.hypot(draw.x,draw.y)));
  return {x:boat.x-draw.x*scale,y:boat.y-draw.y*scale};
}
export type SkipResult='short'|'post'|'long'|'empty'|'take';
export interface Skip {
  from:Point; end:Point; result:SkipResult; opening:number; clear:number; coverTime:number;
}
export function readSkip(boat:Point,draw:Point,day:number):Skip {
  const end=skipTarget(boat,draw);
  const depth=dockFace-end.y;
  const cross=depth>=0 ? boat.x+(end.x-boat.x)*(boat.y-dockFace)/(boat.y-end.y) : end.x;
  const opening=dockOpenings.reduce<number>((best,x,i)=>Math.abs(x-cross)<Math.abs(dockOpenings[best]-cross)?i:best,0);
  const width=opening===1 ? 9 : 15;
  let result:SkipResult='take';
  if(depth<0) result='short';
  else if(Math.abs(cross-dockOpenings[opening])>width || Math.abs(end.x-dockOpenings[opening])>width+2) result='post';
  else if(depth>20) result='long';
  else if(!occupied(day,opening)) result='empty';
  if(result==='post' || result==='long') {
    const lip=result==='post'?dockFace:dockFace-20;
    end.x=boat.x+(end.x-boat.x)*((boat.y-lip)/(boat.y-end.y));
    end.y=lip;
  }
  return {from:{x:boat.x,y:boat.y},end,result,opening,clear:0,coverTime:0};
}
export function pullFromCover(skip:Skip,rod:Point,dt:number):Skip {
  const dx=skip.from.x-skip.end.x,dy=skip.from.y-skip.end.y;
  const outward=(rod.x*dx+rod.y*dy)/Math.max(1,Math.hypot(dx,dy));
  return {...skip,coverTime:skip.coverTime+dt,clear:clamp(skip.clear+dt*(outward>.58?1.45:outward<-.2?-.9:0),0,1)};
}
