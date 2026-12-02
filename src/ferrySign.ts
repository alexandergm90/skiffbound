import type { Save } from './campaign.ts';
import { castRange, distance, wreck, type Point } from './bay.ts';

export type Fragment='arrow'|'panel';
export type Wipe='strip'|'seam';
export interface FerrySign {
  strip:number;
  arrow:'hidden'|'afloat'|'tray';
  panel:boolean;
  turns:number;
  fitted:number;
  seam:number;
  mounted?:true;
  reverse?:boolean;
}
export const arrowWater={x:386,y:1072}, panelWater={x:210,y:1820}, signPath={x:119,y:1807};
export const seats={arrow:{x:153,y:139},panel:{x:234,y:139}};
export const loose={arrow:{x:82,y:244},panel:{x:227,y:244}};
export const wipePoints={strip:[51,77,101],seam:[122,142,164,187,207]};
export const stripClean=7, seamClean=31;
export function startSign(s:Save):Save {
  if(!s.shed?.site || s.ferrySign)return s;
  return {...s,ferrySign:{strip:0,arrow:'hidden',panel:false,turns:2,fitted:0,seam:0}};
}
export function wipeSign(s:Save,which:Wipe,from:Point,to:Point):Save {
  const q=s.ferrySign;
  if(!q || s.trip || (which==='seam' && q.fitted!==3))return s;
  const dx=to.x-from.x,dy=to.y-from.y,length=dx*dx+dy*dy;
  if(length<4)return s;
  let mask=q[which];
  wipePoints[which].forEach((x,i)=>{
    const t=Math.max(0,Math.min(1,((x-from.x)*dx+(139-from.y)*dy)/length));
    if(Math.hypot(from.x+t*dx-x,from.y+t*dy-139)<17)mask|=1<<i;
  });
  return mask===q[which]?s:{...s,ferrySign:{...q,[which]:mask}};
}
export function canExpose(q:FerrySign|undefined,boat:Point|undefined,landing:Point|undefined) {
  return q?.strip===stripClean && q.arrow==='hidden' && ((boat && distance(boat,wreck.shadow)<=170) || (landing && distance(landing,wreck.shadow)<=125));
}
export function canRecover(s:Save,p:Fragment,boat:Point) {
  const q=s.ferrySign;
  return !!s.trip && !s.trip.fight && !s.trip.chase && q?.strip===stripClean &&
    (p==='arrow'?q.arrow==='afloat' && distance(boat,arrowWater)<=castRange:!q.panel && distance(boat,panelWater)<=castRange);
}
export function recoverFragment(s:Save,p:Fragment,boat:Point):Save {
  if(!canRecover(s,p,boat))return s;
  const q=s.ferrySign!;
  return {...s,ferrySign:p==='arrow'?{...q,arrow:'tray'}:{...q,panel:true}};
}
export const pieceBit=(p:Fragment)=>p==='arrow'?1:2;
export function turnArrow(s:Save):Save {
  const q=s.ferrySign;
  if(s.trip || !q || q.arrow!=='tray' || q.fitted&1)return s;
  return {...s,ferrySign:{...q,turns:(q.turns+1)%4}};
}
export function joinFragment(s:Save,p:Fragment,pos:Point):Save {
  const q=s.ferrySign,bit=pieceBit(p);
  if(s.trip || !q || q.strip!==stripClean || q.fitted&bit || !(distance(pos,seats[p])<=21) ||
    (p==='arrow'?(q.arrow!=='tray' || q.turns!==0):!q.panel))return s;
  return {...s,ferrySign:{...q,fitted:q.fitted|bit}};
}
export function mountSign(s:Save):Save {
  const q=s.ferrySign;
  if(!q || s.trip || q.fitted!==3 || q.seam!==seamClean || q.mounted)return s;
  return {...s,ferrySign:{...q,mounted:true,reverse:false}};
}
export function swivelSign(s:Save):Save {
  const q=s.ferrySign;
  return q?.mounted?{...s,ferrySign:{...q,reverse:!q.reverse}}:s;
}
