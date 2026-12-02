import React from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { Part } from './shed';

export function Brass() {
  return <Defs><LinearGradient id="bellBrass" x1="0%" x2="100%" y1="5%" y2="20%">
    <Stop offset={0} stopColor="#866032"/><Stop offset={0.19} stopColor="#bf8c43"/><Stop offset={0.38} stopColor="#f9db8e"/>
    <Stop offset={0.56} stopColor="#d6a052"/><Stop offset={0.83} stopColor="#9b7035"/><Stop offset={1} stopColor="#d4ac5b"/>
  </LinearGradient></Defs>;
}
export function BellBody() {
  return <G>
    <Path d="M-10 -33Q-12 -45 0 -46Q12 -46 10 -33L5 -33Q7 -41 0 -41Q-7 -41 -5 -33Z" fill="url(#bellBrass)" stroke="#664b31" strokeWidth="1.6"/>
    <Path d="M-6 -33C-32 -31 -24 -5 -35 12L-43 20Q-47 24 -43 28Q0 40 43 28Q47 24 43 20L35 12C24 -5 32 -31 6 -33Z" fill="url(#bellBrass)" stroke="#61432b" strokeWidth="2"/>
    <Path d="M-24 -20q22 7 48 0M-34 11q33 9 68 0M-38 17q37 9 76 0" fill="none" stroke="#8f692f" strokeWidth="1.8"/>
    <Path d="M-18 -17q-1 15 -7 25" fill="none" stroke="#ffe8ae" strokeOpacity=".8" strokeWidth="3"/>
    <Ellipse cy="26" rx="42" ry="5.8" fill="#694e34" stroke="#e1b263" strokeWidth="2"/>
    <Path d="m-7 -4 4 3 4 -7 3 7 4 -3 -2 8h-11Z" fill="none" stroke="#8b693b" strokeWidth="1.4"/>
  </G>;
}
export function Fitting({part,outline=false}:{part:Part;outline?:boolean}) {
  const fill=outline?'#344745':'url(#bellBrass)', stroke=outline?'#f4d699':'#644a30';
  return <G fill={fill} stroke={stroke} strokeWidth={outline?1.4:2} strokeDasharray={outline?'4 3':undefined}>
    {part==='yoke' ? <>
      <Path d="M-26 -5h19l4 4h6l4 -4h19v11h-22l-3 4h-3l-4 -4h-20Z"/>
      <Circle cx="-20" cy="0" r="2.3" fill={stroke}/><Path d="m15 -2 -2 5m7 -5 -2 5" fill="none"/>
    </> : <>
      <Path d="M-4 -22q4 -7 8 0l-2 25q8 3 7 11q0 8 -9 9q-9 -1 -9 -9q-1 -8 7 -11Z"/>
      <Circle cx="0" cy="-18" r="2.5" fill={stroke}/><Path d="M-4 12q-2 5 0 6" fill="none"/>
    </>}
  </G>;
}
export function HungBell({x,y,scale=1,time=2}:{x:number;y:number;scale?:number;time?:number}) {
  const t=Math.max(0,time),swing=t<1.6?Math.sin(t*16)*23*Math.exp(-2.2*t):0;
  return <G transform={`translate(${x} ${y}) scale(${scale})`}>
    <Path d="M-21 -9v15m0 -14h26l-23 12" fill="none" stroke="#493f32" strokeWidth="3"/>
    <G transform={`rotate(${swing})`}>
      <Path d="M0 -8v14" stroke="#514b36" strokeWidth="3"/>
      <G transform="translate(0 29) scale(.61)"><G transform="translate(0 28)"><Fitting part="clapper"/></G><BellBody/></G>
    </G>
  </G>;
}
export function Gulls({time}:{time:number}) {
  return <>{[0,1,2].map(i=>{
    const t=Math.min(1.65,Math.max(0,time));
    const x=90+i*17+(i===0?-25:32)*t,y=21+i*3-t*(40+5*i);
    const lift=2+4*Math.sin(t*18+i);
    return <Path key={i} d={`M${x-7} ${y-lift}q4 -1 7 3q4 -5 8 -3`} fill="none" stroke="#fffbdf" strokeWidth="2.3" opacity={t>1.35?(1.65-t)/.3:1}/>;
  })}</>;
}
export function Crate({lift=0}:{lift?:number}) {
  return <G transform="translate(154 242)" strokeLinejoin="round">
    <Ellipse cy="37" rx="65" ry="9" fill="#453d35" opacity=".32"/>
    <Path d="M-58 -19l14 -12 105 5 -7 16 -5 39 -106 1Z" fill="#795334" stroke="#55412e" strokeWidth="2.3"/>
    <Path d="M-56 -7l107 1 -3 36 -104 0Z" fill="#ab774b"/>
    <Path d="M-54 4l103 0m-103 13 103 -1" stroke="#724b30" strokeWidth="2"/>
    <Rect x="-56" y="-8" width="10" height="40" fill="#d0a572"/><Rect x="38" y="-8" width="10" height="40" fill="#c89965"/>
    <Path d="M-44 27l77 -34 5 6 -74 34Z" fill="#c59560" stroke="#805a39"/>
    <G transform={`translate(0 ${-lift})`}>
      <Path d="M-60 -12l12 -18 111 3 -11 18Z" fill="#c49b67" stroke="#664b34" strokeWidth="2"/>
      <Path d="M-51 -20l108 2m-103 -6 107 2" stroke="#9a7148"/>
      <Path d="M-8 -19l3 -5h14l-3 5" fill="none" stroke="#494f48" strokeWidth="3"/>
    </G>
  </G>;
}
