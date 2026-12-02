import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { feedingPermit, inPool } from './flats';
import { terrainBounds } from './terrainBounds';
import type { WorldFrame } from './Scene';

const bedLeft = 475, bedTop = -1387;
const bedWidth = 205, bedHeight = 174;
export function FlatsWater({world,k}:{world:WorldFrame;k:number}) {
  const {boat,day,fight,time} = world;
  const crab = fight?.crab;
  const fish = crab?.from ?? feedingPermit(day,time);
  let x=fish.x, y=fish.y, angle=fish.angle;
  const following = crab?.result === 'follows' && fight?.target;
  if (following && fight) {
    const t = Math.max(0,Math.min(1,(fight.age-.55)/1.6));
    angle = Math.atan2(following.y-y,following.x-x);
    x += (following.x-x)*t;
    y += (following.y-y)*t;
  }
  const scattering = crab?.result === 'spooked' && fight && fight.age > .55;
  if (scattering && fight) {
    x += Math.cos(angle)*(fight.age-.55)*45;
    y += Math.sin(angle)*(fight.age-.55)*45;
  }
  const showFish = time >= (world.permitReturnsAt ?? 0) && world.flatsCharted && (!fight || (crab && fight.phase === 'cast'));
  const lift = crab && fight && fight.age>.55 ? 0 : fish.lift;
  const drag = world.poleDrag;
  const poleAngle = drag ? Math.atan2(drag.y,drag.x) : boat.heading + Math.PI;
  const reach = drag ? 27+Math.min(18,Math.hypot(drag.x,drag.y)*.4) : 32 + Math.min(10,Math.hypot(boat.vx,boat.vy)*.13);
  const shaft = `M${boat.x} ${boat.y-5}l${reach*Math.cos(poleAngle)} ${reach*Math.sin(poleAngle)-12}`;
  const scrape = world.sandAt !== undefined && time-world.sandAt<1.1;
  return <View pointerEvents="none" style={{position:'absolute',left:(bedLeft-terrainBounds.left)*k,top:(bedTop-terrainBounds.top)*k,width:bedWidth*k,height:bedHeight*k}}>
    <Image source={day%2 ? require('../assets/bay/baked/flats-ebb.png') : require('../assets/bay/baked/flats-flood.png')}
      resizeMode="stretch" style={[StyleSheet.absoluteFill,{width:bedWidth*k,height:bedHeight*k}]}/>
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={bedLeft+' '+bedTop+' '+bedWidth+' '+bedHeight}>
      <Ellipse cx={501} cy={-1317} rx={6} ry={2} fill="#558c80"/>
      <Path d="M501 -1317v-16" stroke="#704731" strokeWidth="3.4"/>
      <Path d="M501 -1329v-4m0 9v-3" stroke="#fff4c8" strokeWidth="3.4"/>
      <Path d="M501 -1333l8 2-8 3Z" fill="#f5c778"/>
      {showFish && <G testID="tailing-permit" transform={`translate(${x} ${y}) rotate(${angle*180/Math.PI})`}>
        <Path d="M10 0Q5 -5 -4 -3L-9 -1L-14 -5L-12 0L-14 5L-8 2Q4 6 10 0Z" fill="#386d69" opacity={scattering ? .42 : .62}/>
        <Path d="M7 -1q2 -1 3 1" stroke="#dce4bd" fill="none"/>
        {lift>.05 && <G opacity={lift}><Ellipse cx="-9" cy="0" rx="10" ry="4" stroke="#f5f4cd" fill="none"/>
          <Path d="M-8 1Q-15 -1 -18 -11L-12 -7L-9 -14Q-7 -6 -8 1Z" fill="#294548" stroke="#c0c9aa" strokeWidth=".8"/></G>}
      </G>}
      {scattering && <Ellipse cx={fish.x} cy={fish.y} rx="11" ry="7" fill="#e4cf9e" opacity=".68"/>}
      {world.poling && <G transform={`translate(${boat.x} ${boat.y}) rotate(${boat.heading*180/Math.PI})`}>
        <Ellipse cy={inPool(boat)?7:3} rx="27" ry="9" fill="#425c51" opacity={inPool(boat) ? .24 : .44}/>
      </G>}
      {world.poling && !fight && <><Path d={shaft} stroke="#594833" strokeWidth="3.7"/>
        <Path d={shaft} stroke="#e7bf84" strokeWidth="2"/></>}
      {scrape && <Circle cx={boat.x} cy={boat.y+7} r={5+(time-world.sandAt!)*12} fill="#f1d19e" opacity={Math.max(0,.8-(time-world.sandAt!)*.7)}/>}
    </Svg>
  </View>;
}
