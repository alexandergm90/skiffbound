import React, { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { raceCenter, shrimpLane, shrimpDirection, tideClock } from './oyster';
import { terrainBounds } from './terrainBounds';
import type { WorldFrame } from './Scene';

const ShellBar=memo(function ShellBar({x,y,angle,length}:{x:number;y:number;angle:number;length:number}) {
  return <G transform={`translate(${x} ${y}) rotate(${angle})`}>
    <Ellipse cx={0} cy={2} rx={length*.5+3} ry={6.5} fill="#375d5c" opacity=".65"/>
    {Array.from({length:Math.ceil(length/4)},(_,i)=><G key={i} transform={`translate(${i*4-length/2+2} ${1.6*Math.sin(i*2)}) rotate(${i%3*17-19})`}>
      <Path d="M-3 2q-2 -4 1 -6q4 -1 5 2q1 2 -4 5Z" fill={['#b9a68a','#d5c7af','#a8a69c'][i%3]} stroke="#756e60" strokeWidth=".9"/>
      <Path d="m-1 0 1 -2m0 3 1 -2" stroke="#ede1c7" strokeWidth=".8"/>
    </G>)}
  </G>;
});
export function OysterWater({world,k}:{world:WorldFrame;k:number}) {
  const {day,time}=world, side=shrimpDirection(day), lane=shrimpLane(day);
  const slack=tideClock(world.raceSeconds).slack;
  return <View pointerEvents="none" style={{position:'absolute',left:(534-terrainBounds.left)*k,top:(-1494-terrainBounds.top)*k,width:142*k,height:177*k}}>
    <Image source={require('../assets/bay/baked/oyster-inlet.png')} resizeMode="stretch" style={{width:142*k,height:177*k}}/>
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="534 -1494 142 177">
      <ShellBar x={585} y={-1383} angle={-53} length={37}/><ShellBar x={640} y={-1383} angle={53} length={37}/>
      <ShellBar x={585} y={-1430} angle={-8} length={34}/><ShellBar x={626} y={-1430} angle={8} length={34}/>
      <Path d="M597 -1343v-13m31 13v-13" stroke="#7d563d" strokeWidth="3"/>
      <Path d="M597 -1354v-3m31 3v-3" stroke="#fff1cc" strokeWidth="3"/>
      {Array.from({length:slack?3:9},(_,i)=>{
        const y=-1396+(i*8+time*(slack?6:36))%43, x=608+(i%3)*4;
        return <Path key={i} d={`M${x} ${y}q-2 3 -1 ${slack?4:9}`} fill="none" stroke="#e0ffea" strokeWidth="1.6" opacity={slack ? .43 : .91}/>;
      })}
      <G testID="shrimp-run" transform={`translate(${lane.x} ${lane.y}) scale(${side} 1)`}>
        {Array.from({length:6},(_,i)=><Path key={i}
          d={`M${-19+(time*19+i*9)%37} ${-5+i%3*4}q4 -1 8 0`} fill="none" stroke="#c7eee1" strokeWidth="1.6"/>)}
      </G>
      <G transform={`translate(${raceCenter.x+side*10} ${raceCenter.y+16}) scale(${side} 1)`}>
        <Path d="M-2 -5q13 -4 13 3q-1 6 -14 6m1 -6q7 -2 7 1" fill="none" stroke="#abd8c8" strokeWidth="1.3"/>
      </G>
    </Svg>
  </View>;
}
