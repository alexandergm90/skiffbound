import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import type { Relic } from './seaFinds';

export function FindIcon({ item, size = 48 }: { item: Relic | 'chest'; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 58 52">
    <Ellipse cx="29" cy="43" rx="21" ry="3" fill="#bcc5ad" opacity={0.55}/>
    {item === 'chest' && <>
      <Path d="M6 23q0-13 8-14l29-2q7 0 8 13v20L14 45 6 39Z" fill="#a5683d" stroke="#594b37" strokeWidth={2}/>
      <Path d="m7 24 9 5 35-6m-35 6v15m5-34q7 1 7 14v17m8-32q6 0 6 14v16" fill="none" stroke="#e3bd76" strokeWidth={3}/>
      <Rect x="30" y="23" width="7" height="8" rx="2" fill="#f3d78f" stroke="#71572c"/>
    </>}
    {item === 'float' && <>
      <Circle cx="29" cy="28" r="15" fill="#78b8a7" stroke="#356b64" strokeWidth={2}/>
      <Path d="M24 13q-4-11 3-10 7 2 2 10m-14 15q9 10 28-3m-19-11q-5 16 9 28" fill="none" stroke="#9b784d" strokeWidth={2}/>
      <Path d="M19 25q1-6 7-8" fill="none" stroke="#f0f5dd" strokeWidth={3}/>
    </>}
    {item === 'spool' && <>
      <Path d="m16 17 21-6 6 23-21 6z" fill="#a17b53" stroke="#685438" strokeWidth={2}/>
      <Path d="m20 21 18-5m-17 9 18-5m-17 9 18-5m-18 9 18-5m-4 5q13 10 16 2" fill="none" stroke="#e2c596" strokeWidth={2}/>
      <Ellipse cx="26" cy="14" rx="15" ry="5" transform="rotate(-15 26 14)" fill="#eee0be" stroke="#746447" strokeWidth={2}/>
      <Ellipse cx="32" cy="38" rx="15" ry="4" transform="rotate(-15 32 38)" fill="#d6be91" stroke="#746447" strokeWidth={2}/>
    </>}
    {item === 'tally' && <>
      <Path d="M13 17 30 8l15 24-20 11-14-22z" fill="#c69c58" stroke="#775c38" strokeWidth={2}/>
      <Circle cx="18" cy="19" r="2.5" fill="#f9efd7"/>
      <Path d="M18 19Q2 5 10 6q9 1 8 13m4 6 5 9m0-12 5 9m0-12 5 9m-15 2 15-6" fill="none" stroke="#775c38" strokeWidth={2}/>
    </>}
  </Svg>;
}
