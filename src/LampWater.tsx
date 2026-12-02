import React, { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { castingWater, dockFace, dockOpenings, inBeam, lampRoute, occupied, reflectorPair, skipTarget } from './pilings';
import { terrainBounds } from './terrainBounds';
import type { WorldFrame } from './Scene';

const Dock=memo(function Dock() {
  return <G transform={`translate(0 ${dockFace})`}>
    <Defs><RadialGradient id="ferryLight"><Stop offset={0} stopColor="#ffd685" stopOpacity=".76"/><Stop offset={0.55} stopColor="#e9b46c" stopOpacity=".32"/><Stop offset={1} stopColor="#dcad59" stopOpacity="0"/></RadialGradient></Defs>
    <Ellipse cx="601" cy="13" rx="70" ry="34" fill="url(#ferryLight)"/>
    <Path d="M573 -45l1 19h19l-2 -19Z" fill="#72543e" stroke="#493f34" strokeWidth="2"/>
    <Path d="M574 -41l16 -1m-16 6h17m-16 5 15 -1" stroke="#c1976b" strokeWidth="2"/>
    <Rect x="537" y="-30" width="128" height="34" rx="2" fill="#413833"/>
    {Array.from({length:19},(_,i)=><Path key={i} d={`M${539+i*6.6} -28v24`} stroke={i%3===0?'#a47a58':'#89654b'} strokeWidth="5.5"/>)}
    <Path d="M541 -26h120m-118 4v8m13-10v6m39 0 1 7m26-14v9m17 0v6m9-17v12" fill="none" stroke="#bb916a" strokeWidth="1.1"/>
    <Path d="M540 -25l-1 -7m64 5v-6m59 8v-8m-123 3q24 7 64 -1q29 5 58 0" fill="none" stroke="#594c3b" strokeWidth="1.6"/>
    <Ellipse cx="648" cy="-18" rx="6" ry="3.2" fill="none" stroke="#d1b184" strokeWidth="1.7"/>
    <Path d="M644 -18q9 -4 9 0t-7 4l7 3" fill="none" stroke="#ba946c" strokeWidth="1.2"/>
    {dockOpenings.map((x,i)=><G key={x} testID={'dock-opening-'+i}>
      <Rect x={x-(i===1?10:16)} y="-4" width={i===1?20:32} height="9" fill="#1a3035"/>
      {[-1,1].map(side=><G key={side} transform={`translate(${x+side*(i===1?11:17)} 0)`}>
        <Path d="M-2 -1v8l2 2 2 -1v-10" fill="#654e3f"/>
        <Ellipse cy="-1" rx="3" ry="1.6" fill="#baa17e" stroke="#695647" strokeWidth=".8"/>
      </G>)}
    </G>)}
    <Path d="M536 -4h131" stroke="#cea478" strokeWidth="2"/>
    <Path d="M598 -8v-19h9" fill="none" stroke="#453c31" strokeWidth="2.5"/>
    <Circle cx="607" cy="-23" r="8" fill="#ffe4a0" opacity=".25"/><Circle cx="607" cy="-23" r="3" fill="#ffe8a4"/>
  </G>;
});
export function LampWater({world,k}:{world:WorldFrame;k:number}) {
  const {boat,day,time,lampRun:run}=world;
  const aiming=world.skipDraw && skipTarget(boat,world.skipDraw);
  const at=lampRoute[0];
  return <View pointerEvents="none" style={{position:'absolute',left:(494-terrainBounds.left)*k,top:(-1708-terrainBounds.top)*k,width:213*k,height:258*k}}>
    <Image source={require('../assets/bay/baked/lamp-passage.png')} resizeMode="stretch" style={{width:213*k,height:258*k}}/>
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="494 -1708 213 258">
      <Dock/>
      <Path d={`M${at.x+8} ${at.y}v-12`} stroke="#564a3d" strokeWidth="2.7"/>
      <Circle cx={at.x+8} cy={at.y-12} r="2.7" fill="#ffbd66"/>
      {run && <G transform={`translate(${boat.x} ${boat.y}) rotate(${boat.heading*180/Math.PI})`}>
        <Path d="M10 -2L88 -24Q97 0 88 24L10 2Z" fill="#ffdb85" opacity=".16"/>
        <Circle cx="20" cy="0" r="3" fill="#ffdd88"/>
      </G>}
      {([0,1] as const).map(leg=>reflectorPair(leg).map((p,i)=>{
        const lit=run && (run.leg===leg || run.leg===2) && inBeam(boat,p);
        return <G key={leg+'-'+i} opacity={run && run.leg===leg ? 1:.58}>
          <Path d={`M${p.x} ${p.y+6}v-8`} stroke="#4c413a" strokeWidth="3"/>
          {lit && <Circle cx={p.x} cy={p.y} r={6} fill="#ffd881" opacity=".38"/>}
          <Circle cx={p.x} cy={p.y} r={lit?3:2} fill={lit?'#fff4b1':i?'#766e55':'#dca358'}/>
        </G>;
      }))}
      {run && run.leg<2 && <Circle cx={lampRoute[run.leg+1].x} cy={lampRoute[run.leg+1].y} r="4.5" stroke="#d3d7af" fill="none" strokeDasharray="3 3"/>}
      {run?.leg===2 && !world.fight && dockOpenings.map((x,i)=>occupied(day,i) && <G key={i}>
        <Path d={`M${x-8+Math.sin(time*2)*2} ${dockFace+3}q6 -5 15 -1l-3 2q-6 3 -10 0l-4 2z`} fill="#819991"/>
        {[0,1,2].map(j=><Path key={j} d={`M${x-7+j*5+3*Math.sin(time*4+j)} ${dockFace+7+Math.sin(time*3+j)*2}l4 -1`} stroke="#ffdf9f" strokeWidth="1.8"/>)}
      </G>)}
      {aiming && castingWater(boat) && <Path d={`M${boat.x} ${boat.y}L${aiming.x} ${aiming.y}`} fill="none" stroke="#ffe7a5" strokeDasharray="3 6" strokeWidth="1.5"/>}
    </Svg>
  </View>;
}
