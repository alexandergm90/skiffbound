import React, {memo, useEffect, useRef, useState} from 'react';
import {G, Image as Painting, Text as Ink} from 'react-native-svg';
import {paint} from './HarborMenu';

export const BenchSurface=memo(function BenchSurface(){
  return <Painting href={require('../assets/shed/bench.jpg')} width={320} height={320}/>;
});
export function ShedExterior({slide}:{slide:number}){
  // Door crop is registered to its original 1254-pixel background, including both rollers.
  const scale=320/1254;
  return <G>
    <Painting href={require('../assets/shed/pier.jpg')} width={320} height={320}/>
    <Painting href={require('../assets/shed/door.png')} x={298*scale+slide} y={280*scale} width={402*scale} height={760*scale} preserveAspectRatio="none"/>
  </G>;
}
export function PaintedCrate({lift,open}:{lift:number;open:boolean}){
  const fraction=open?1:Math.min(1,lift/27);
  return <G>
    {fraction<1 && <Painting href={require('../assets/shed/crate-closed.png')} x={89} y={197} width={140} height={93} opacity={1-fraction}/>}
    {fraction>0 && <Painting href={require('../assets/shed/crate-open.png')} x={89} y={197} width={140} height={93} opacity={fraction}/>}
  </G>;
}
export function PaintedBell({x,y,time}:{x:number;y:number;time:number}){
  const angle=time>=0 && time<1.6?Math.sin(time*16)*23*Math.exp(-2.2*time):0;
  return <G transform={`translate(${x} ${y}) rotate(${angle})`}>
    <Painting href={require('../assets/shed/hung-bell.png')} x={-21} y={-4} width={42} height={46}/>
  </G>;
}
export function PaintedPost({reverse=false,empty=false}:{reverse?:boolean;empty?:boolean}){
  const [phase,setPhase]=useState(1),previous=useRef(reverse);
  useEffect(()=>{
    if(previous.current===reverse)return;
    previous.current=reverse;setPhase(0);
    const start=Date.now();let frame=0;
    function turn(){const t=Math.min(1,(Date.now()-start)/450);setPhase(t);if(t<1)frame=requestAnimationFrame(turn);}
    frame=requestAnimationFrame(turn);return ()=>cancelAnimationFrame(frame);
  },[reverse]);
  const back=phase<0.5?!reverse:reverse;
  return <G>
    <Painting href={require('../assets/shed/ferry-post.png')} x={-6} y={-29} width={12} height={100} preserveAspectRatio="none"/>
    {!empty && <G transform={`scale(${Math.max(.04,Math.abs(Math.cos(Math.PI*phase)))} 1)`}>
      <Painting href={require('../assets/shed/mounted-sign.png')} x={-84} y={-24} width={168} height={49} preserveAspectRatio="none"/>
      <Ink x={0} y={-2} fontFamily="Georgia" textAnchor="middle" fontWeight="bold" fontSize={14} fill={paint.cream}>{back?'RETURN FERRY':'OLD HARBOR →'}</Ink>
      <Ink x={0} y={12} textAnchor="middle" fontSize={10} fill={paint.cream}>{back?'SINGLE FARE · 5¢':'LAMPLIGHT LANDING'}</Ink>
    </G>}
  </G>;
}
