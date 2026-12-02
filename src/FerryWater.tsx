import React from 'react';
import {View} from 'react-native';
import Svg,{Ellipse,G,Path} from 'react-native-svg';
import {FragmentArt,Signpost} from './FerryArt';
import {arrowWater,panelWater,signPath,stripClean} from './ferrySign';
import {terrainBounds} from './terrainBounds';
import type {WorldFrame} from './Scene';
import type {Point} from './bay';

export function FerryWater({world,k,visible}:{world:WorldFrame;k:number;visible:(p:Point)=>boolean}){
  const q=world.ferrySign;
  if(!q)return null;
  const {boat,time,panelLine:line}=world;
  function frame(p:Point,w:number,h:number,id:string,children:React.ReactNode){
    const x=p.x-w/2,y=p.y-h/2;
    return <View testID={id} pointerEvents="none" style={{position:'absolute',left:(x-terrainBounds.left)*k,top:(y-terrainBounds.top)*k,width:w*k,height:h*k}}>
      <Svg width="100%" height="100%" viewBox={[-w/2,-h/2,w,h].join(' ')}>{children}</Svg>
    </View>;
  }
  const age=world.arrowAwashAt===undefined?5:time-world.arrowAwashAt;
  const arrowHeight=age<1 ? .16+.3*Math.abs(Math.cos(age*5)) : .46;
  let lineArt:React.ReactNode=null;
  if(line){
    const t=Math.min(1,line.age/.45),reel=line.reel;
    const dx=boat.x-panelWater.x,dy=boat.y-panelWater.y;
    const x=t<1?dx+(line.cast.x-boat.x)*t:dx*reel*.83;
    const y=t<1?dy+(line.cast.y-boat.y)*t-Math.sin(t*Math.PI)*16:dy*reel*.83;
    lineArt=frame(panelWater,222,222,'panel-on-line',<>
      <Path d={`M${dx} ${dy-3}Q${(dx+x)/2} ${(dy+y)/2+7} ${x} ${y}`} fill="none" stroke="#fff7d3" strokeWidth="1.4"/>
      <G transform={`translate(${t===1?x:0} ${t===1?y:0}) rotate(-14) scale(.29)`}><FragmentArt piece="panel"/></G>
      <Ellipse cx={x} cy={y} rx="4" ry="2" fill="none" stroke="#fff8cf"/>
    </>);
  }
  return <>
    {q.arrow==='afloat' && visible(arrowWater) && frame(arrowWater,46,40,'floating-enamel',<>
      <Ellipse cy="4" rx={13+(age<3?age*3:Math.sin(time*3)*2)} ry="5" stroke="#d1ede0" fill="none"/>
      <G transform={`translate(0 ${Math.sin(time*3)*1.4}) rotate(${-20+Math.sin(time*2)*7}) scale(.46 ${arrowHeight})`}><FragmentArt piece="arrow"/></G>
    </>)}
    {!line && q.strip===stripClean && !q.panel && visible(panelWater) && frame(panelWater,48,32,'submerged-panel',<>
      <G opacity={.57+.32*Math.cos(time*3)} transform="rotate(-14) scale(.29)"><FragmentArt piece="panel"/></G>
      <Path d="M-19 4q5 2 9 0m12 -7 8 -1m1 6 7 -1" stroke="#f1fae2" strokeWidth="1.3" fill="none"/>
    </>)}
    {lineArt}
    {q.mounted && visible(signPath) && frame(signPath,68,49,'harbor-ferry-sign',<G transform="translate(0 -8) scale(.37)"><Signpost reverse={q.reverse}/></G>)}
  </>;
}
