import type { Save } from './campaign.ts';

export type Part = 'yoke' | 'clapper';
export type Site = 'shed' | 'pier';
export type XY = {x:number; y:number};
export type Piece = {clean:number; turns:number; fitted:boolean};
export interface Shed {yoke:Piece; clapper:Piece; site?:Site}
export const harborMounts:Record<Site,XY>={shed:{x:95,y:1749},pier:{x:195,y:1794}};
export const parts:Part[]=['yoke','clapper'];
export const partNames={yoke:'Hanging yoke', clapper:'Clapper'};
export const tray={yoke:{x:82,y:243},clapper:{x:237,y:243}};
export const sockets={yoke:{x:160,y:83},clapper:{x:160,y:166}};
export const crust:Record<Part,XY[]> = {
  yoke:[{x:-23,y:0},{x:-10,y:-3},{x:2,y:4},{x:15,y:-3},{x:25,y:0}],
  clapper:[{x:0,y:-20},{x:-2,y:-9},{x:2,y:2},{x:-4,y:12},{x:4,y:21}],
};
export const cleanMask=31;
export const restored=(s:Shed)=>parts.every(p=>s[p].fitted);
export function openCrate(s:Save):Save {
  if(s.trip || s.shed) return s;
  return {...s,shed:{yoke:{clean:0,turns:3,fitted:false},clapper:{clean:0,turns:2,fitted:false}}};
}
export function saltAt(p:Part,index:number,turns:number):XY {
  const a=turns*Math.PI/2, v=crust[p][index];
  return {x:tray[p].x+Math.cos(a)*v.x-Math.sin(a)*v.y,y:tray[p].y+Math.sin(a)*v.x+Math.cos(a)*v.y};
}
export function brushPart(s:Save,p:Part,a:XY,b:XY):Save {
  const h=s.shed;
  if(s.trip || !h || h[p].clean===cleanMask) return s;
  const dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;
  if(length<1) return s;
  let clean=h[p].clean;
  for(let i=0;i<crust[p].length;i++){
    const dot=saltAt(p,i,h[p].turns);
    const t=Math.max(0,Math.min(1,((dot.x-a.x)*dx+(dot.y-a.y)*dy)/length));
    if(Math.hypot(a.x+dx*t-dot.x,a.y+dy*t-dot.y)<13) clean|=1<<i;
  }
  return clean===h[p].clean?s:{...s,shed:{...h,[p]:{...h[p],clean}}};
}
export function turnPart(s:Save,p:Part):Save {
  const h=s.shed;
  if(s.trip || !h || h[p].clean!==cleanMask || h[p].fitted) return s;
  return {...s,shed:{...h,[p]:{...h[p],turns:(h[p].turns+1)%4}}};
}
export function fitPart(s:Save,p:Part,at:XY):Save {
  const h=s.shed;
  if(s.trip || !h || h[p].fitted || h[p].clean!==cleanMask || h[p].turns!==0 ||
     !(Math.hypot(at.x-sockets[p].x,at.y-sockets[p].y)<=23)) return s;
  return {...s,shed:{...h,[p]:{...h[p],fitted:true}}};
}
export function hangBell(s:Save,site:Site):Save {
  if(s.trip || !s.shed || !restored(s.shed) || s.shed.site===site) return s;
  return {...s,shed:{...s.shed,site}};
}
