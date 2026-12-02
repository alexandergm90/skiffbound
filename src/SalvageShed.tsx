import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Image as Painting, Path, Rect, Text as Ink } from 'react-native-svg';
import { bellBusy, callBuyer, type Save } from './campaign';
import type { Cue } from './feedback';
import { BenchSurface,ShedExterior,PaintedCrate,PaintedPost,PaintedBell } from './ShedScenery';
import { FerryBench } from './FerryBench';
import { PartPainting, LooseFitting, Enamel } from './ShedPaint';
import {useShedInput} from './useShedInput';
import {ShedPage} from './ShedPage';
import {paint as palette} from './HarborMenu';
import { mountSign, seamClean, startSign, swivelSign } from './ferrySign';
import { Gulls } from './ShedArt';
import { brushPart, cleanMask, crust, saltAt, fitPart, hangBell, openCrate, parts, partNames, restored, sockets, tray, turnPart, type Part, type Shed, type Site, type XY } from './shed';
import { transact } from './store';

const mounts={shed:{x:193,y:73},pier:{x:298,y:120}};
const siteName={shed:'Shed beam',pier:'Pier post'};
type Motion={kind:'crate'|'door'|'brush'|'move'|'mount'|'ring'|'post';start:XY;last:XY;part?:Part;site?:Site;moved:number};
const dist=(p:XY,q:XY)=>Math.hypot(p.x-q.x,p.y-q.y);
function Workbench({h,drag,part,brush}:{h:Shed;drag?:XY;part?:Part;brush?:XY}){
  return <>
    <G transform="translate(160 126)">
      <PartPainting item="bell" width={90} height={79} state={h.site?'target':'clean'}/>
    </G>
    {!h.site && parts.map(p=><G key={p} transform={`translate(${sockets[p].x} ${sockets[p].y})`}>
      <PartPainting item={p} state={h[p].fitted?'clean':'target'} width={p==='yoke'?78:27} height={p==='yoke'?33:45}/>
    </G>)}
    {parts.filter(p=>!h[p].fitted).map(p=>{
      const pos=part===p && drag?drag:tray[p];
      return <G key={p}>
        <G transform={`translate(${pos.x} ${pos.y}) rotate(${h[p].turns*90})`}><LooseFitting part={p} piece={h[p]}/></G>
        <Rect x={tray[p].x-44} y={289} width={88} height={20} rx={3} fill={palette.cream}/>
        <Ink x={tray[p].x} y={303} textAnchor="middle" fontFamily="Georgia" fontWeight="bold" fontSize={12} fill={palette.deep}>{partNames[p]}</Ink>
      </G>;
    })}
    {brush && <Painting href={require('../assets/shed/brush.png')} x={brush.x-2} y={brush.y-31} width={33} height={34}/>}
  </>;
}
export function SalvageShed({s,cue}:{s:Save;cue:(c:Cue)=>void}) {
  const h=s.shed;
  const [inside,room]=useState(!!s.ferrySign && !s.ferrySign.mounted || !!h && !h.site),[placing,place]=useState(false),[side,resize]=useState(0);
  const [motion,paint]=useState<Motion|null>(null), gesture=useRef<Motion|null>(null);
  const [message,say]=useState(''),[ringAge,animate]=useState(-1);
  const frame=useRef(0);
  const discovery=useRef(false);
  const mounting=s.ferrySign?.seam===seamClean && !s.ferrySign.mounted;
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  const finished=!!h && restored(h), choosing=!inside && finished && (!h?.site || placing);
  function ring(){
    discovery.current=!s.ferrySign;
    const busy=discovery.current?undefined:bellBusy(s);
    transact(discovery.current?startSign:callBuyer);
    cue('bell');say(discovery.current?'Blue enamel fell from the rafters. Slide the shed door right to examine it.':
      busy?'The bell carries across Old Harbor. '+busy+'.':'The bell carries across Old Harbor. A buyer is on the way: their order is waiting at the stall.');
    cancelAnimationFrame(frame.current);
    const start=Date.now();
    function tick(){
      const t=(Date.now()-start)/1000;
      animate(Math.min(2,t));
      if(t<2) frame.current=requestAnimationFrame(tick);
    }
    tick();
  }
  function usePost(){
    if(mounting){transact(mountSign);cue('land');say('Sign mounted. Tap it to see where the ferry went.');}
    else {const next=transact(swivelSign);cue('knock');say((next.ferrySign?.reverse?'RETURN FERRY · Single fare 5¢':'OLD HARBOR → LAMPLIGHT LANDING')+'. From the skiff at the pier, tap the sign to take the ferry out.');}
  }
  function enter(){room(true);place(false);say('');cue('knock');}
  function mount(site:Site){transact(x=>hangBell(x,site));place(false);say('Tap the bell to ring it.');cue('land');}
  function unpack(){transact(openCrate);say('The fittings are on the bench. Slide the shed door right.');cue('knock');}
  function actionFit(p:Part,pos:XY){
    const after=transact(x=>fitPart(x,p,pos)).shed;
    if(after?.[p].fitted){cue('hook');say(restored(after)?'The Old Harbor bell is whole again.':partNames[p]+' seated. Clean and fit the remaining part.');}
    else if(dist(pos,sockets[p])<=25){cue('knock');say('The marks are crossed. Tap the loose part to turn it, then try again.');}
    else say('Match the shape on the green mat and release over its outline.');
  }
  function start(point:XY){
    let kind:Motion['kind']|undefined,part:Part|undefined,site:Site|undefined;
    if(inside && h){
      part=parts.find(p=>!h[p].fitted && dist(point,tray[p])<42);
      if(part)kind=h[part].clean===cleanMask?'move':'brush';
    }else if(choosing || h?.site){
      site=(['shed','pier'] as const).find(key=>(choosing || h?.site===key) && dist(point,{x:mounts[key].x,y:mounts[key].y+15})<32);
      if(!choosing && (mounting || s.ferrySign?.mounted) && Math.abs(point.x-67)<54 && Math.abs(point.y-234)<21)kind='post';
      else if(site)kind=choosing?'mount':'ring';
      else if(h?.site && !choosing && point.x>72 && point.x<188 && point.y>104 && point.y<264)kind='door';
    }else if(!h && point.x>84 && point.x<224 && point.y>199 && point.y<287)kind='crate';
    else if(h && point.x>72 && point.x<188 && point.y>85 && point.y<270)kind='door';
    gesture.current=kind?{kind,part,site,start:point,last:point,moved:0}:null;
    if(kind){say('');paint(gesture.current);}
  }
  function move(p:XY){
    const g=gesture.current;
    if(!g)return;
    if(g.kind==='brush' && g.part){
      const part=g.part;
      let revealed=false;
      const after=transact(x=>{
        const next=brushPart(x,part,g.last,p);
        revealed=next!==x;
        return next;
      }).shed;
      if(revealed && after?.[part].clean===cleanMask){cue('cast');say('Brass exposed. Tap to turn the part, then drag it onto its outline.');}
    }
    gesture.current={...g,last:p,moved:Math.max(g.moved,dist(g.start,p))};paint(gesture.current);
  }
  function stop(p:XY){
    move(p);
    const g=gesture.current;gesture.current=null;paint(null);
    if(!g)return;
    if(g.kind==='crate'){if(g.start.y-p.y>20)unpack();else say('Lift the crate lid with an upward swipe.');}
    if(g.kind==='door'){if(p.x-g.start.x>28)enter();else say('Slide the blue door to the right.');}
    if(g.kind==='move' && g.part){
      if(g.moved<7){const part=g.part;transact(x=>turnPart(x,part));cue('knock');say('Quarter turn. Drag the fitting onto its matching outline.');}
      else actionFit(g.part,{x:tray[g.part].x+p.x-g.start.x,y:tray[g.part].y+p.y-g.start.y});
    }
    if(g.kind==='brush' && h?.[g.part!].clean!==cleanMask && g.moved<5)say('Rub across the white crystals to loosen the salt.');
    if(g.kind==='mount' && g.site && g.moved<12)mount(g.site);
    if(g.kind==='ring' && g.moved<12)ring();
    if(g.kind==='post' && g.moved<12)usePost();
  }
  const input=useShedInput(side,start,move,stop,()=>{gesture.current=null;paint(null);});
  const drag=motion?.kind==='move' && motion.part ? {x:tray[motion.part].x+motion.last.x-motion.start.x,y:tray[motion.part].y+motion.last.y-motion.start.y}:undefined;
  const slide=motion?.kind==='door'?Math.max(0,Math.min(90,motion.last.x-motion.start.x)):0;
  const help=!inside && !choosing && mounting ? 'Tap the swivel bracket beside the path to hang the ferry sign.' :
    !inside && !choosing && s.ferrySign?.mounted ? 'Ring the bell once a day to call a buyer. The sign by the pier is a ferry post: tap it from the skiff.' :
    !inside && !choosing && s.ferrySign ? 'Slide the blue door right to work on the ferry sign.' : inside ? h?.site ? 'The restored bell is hanging outside.' : finished?'Take the restored bell outside and choose its home.'
    : h && parts.some(p=>h[p].clean===cleanMask && !h[p].fitted)?'Tap a clean fitting to turn it. Drag it onto the matching outline.':'Rub the white salt off the two loose fittings.'
    : choosing?'Tap a hanging point on the shed beam or pier post.':h?.site?'Ring the bell. Something blue is caught in the rafters.':h?'Slide the blue shed door to the right.':'Swipe up on the starter crate to lift its lid.';
  const accActions=inside && h?parts.flatMap(p=>h[p].fitted?[]:h[p].clean===cleanMask?
    [{name:'turn-'+p,label:'Turn '+partNames[p]},{name:'fit-'+p,label:'Fit '+partNames[p]}]:[{name:'brush-'+p,label:'Brush salt off '+partNames[p]}]):
    choosing?[{name:'shed',label:'Hang on shed beam'},{name:'pier',label:'Hang on pier post'}]:[{name:'activate',label:h?.site?'Ring bell':h?'Open shed door':'Lift crate lid'}];
  if(inside && s.ferrySign)return <FerryBench q={s.ferrySign} cue={cue} leave={()=>{room(false);say('');}}/>;
  const subject=inside?'Old Harbor bell · '+parts.filter(p=>h?.[p].fitted).length+' of 2 fittings seated'
    :h?.site?'Old Harbor bell · '+siteName[h.site]:finished?'Old Harbor bell · ready to hang':h?'Bell restoration':'A crate from the old ferry landing';
  const action=inside?{label:finished && !h?.site?'Carry bell outside':'Back to the pier',minor:!finished,press:()=>{room(false);say('');}}
    :h?.site && !choosing?{label:'Move bell',minor:true,press:()=>{place(true);say('');}}:undefined;
  return <ShedPage inside={inside} subject={subject} clue={message || help} resize={resize} action={action}>
    {side>0 && <View style={{width:side,height:side,alignSelf:'center',borderRadius:14,overflow:'hidden'}}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%" viewBox="0 0 320 320">
            {inside?<BenchSurface/>:<ShedExterior slide={slide}/>}
            {inside && h?<Workbench h={h} drag={drag} part={motion?.part} brush={motion?.kind==='brush' && motion.moved>1?motion.last:undefined}/>:<>

              {!inside && (!h || !choosing && !h.site) && <PaintedCrate open={!!h} lift={motion?.kind==='crate'?Math.min(36,Math.max(0,motion.start.y-motion.last.y)):0}/>}
              {choosing && (['shed','pier'] as const).map(site=><G key={site} transform={`translate(${mounts[site].x} ${mounts[site].y+15})`}>
                <Circle r="15" stroke={palette.cream} strokeWidth="2.3" fill={palette.teal}/><Path d="M-6 0h12m-6 -6v12" stroke={palette.cream} strokeWidth="2.4"/>
              </G>)}
              {!choosing && (mounting || s.ferrySign?.mounted) && <G transform="translate(67 234) scale(.64)">
                <PaintedPost reverse={s.ferrySign?.reverse} empty={mounting}/>
                {mounting && <G><Circle r="14" fill={palette.teal} stroke={palette.cream} strokeWidth="2"/><Path d="M-7 0H7M0 -7V7" stroke={palette.cream} strokeWidth="2"/></G>}
              </G>}
              {discovery.current && ringAge>=0 && ringAge<2 && <G transform={`translate(104 ${50+175*Math.min(1,ringAge*ringAge*1.5)}) rotate(${-19+Math.min(1,ringAge)*28}) scale(.4)`}><Enamel piece="strip"/></G>}
              {h?.site && !choosing && <><PaintedBell {...mounts[h.site]} time={ringAge<0?2:ringAge}/><Gulls time={ringAge}/></>}
            </>}
          </Svg>
        </View>
        <View testID="shed-surface" style={StyleSheet.absoluteFill} accessible accessibilityLabel={help}
          accessibilityActions={!inside && h?.site && !choosing ? [...accActions,{name:'enter',label:'Enter shed'},...(mounting || s.ferrySign?.mounted?[{name:'post',label:mounting?'Mount sign':'Swivel sign'}]:[])] : accActions} onAccessibilityAction={e=>{
            const a=e.nativeEvent.actionName;
            if(!inside){if(a==='post'){usePost();return;}if(a==='enter' && h?.site){enter();return;}if(choosing && (a==='shed'||a==='pier'))mount(a);else if(a==='activate'){if(h?.site)ring();else if(h)enter();else unpack();}return;}
            for(const p of parts){
              if(a==='turn-'+p){transact(x=>turnPart(x,p));cue('knock');}
              if(a==='fit-'+p)actionFit(p,sockets[p]);
              if(a==='brush-'+p && h){const offsets=crust[p];const i=offsets.findIndex((_,idx)=>!(h[p].clean&(1<<idx)));if(i>=0){
                const center=saltAt(p,i,h[p].turns);transact(x=>brushPart(x,p,center,{x:center.x+2,y:center.y}));cue('cast');
              }}
            }
          }}
          {...input}/>
      </View>}
  </ShedPage>;
}
