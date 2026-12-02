import React, {useEffect,useRef,useState} from 'react';
import {Circle,Ellipse,G,Path,Rect,Text as Ink} from 'react-native-svg';
import type {Fragment} from './ferrySign';

const enamel='#205365',cream='#fff0c7',edge='#ac8057';
export function FragmentArt({piece,ghost=false}:{piece:Fragment|'strip';ghost?:boolean}){
  const paths={strip:'M-51 -23h98l-4 12 8 8 -6 11 6 15H-51q-5 0 -5 -5v-36q0 -5 5 -5Z',
    arrow:'M-30 -23H21l6 9 -7 13 6 9 -5 15H-26l-6 -15 6 -11 -8 -8Z',
    panel:'M-60 -23h112q6 0 6 5v36q0 5 -6 5H-60l5 -15 -6 -9 7 -13Z'};
  return <G><Path d={paths[piece]} fill={ghost?'#3e554f':enamel} stroke={ghost?'#c6c6a7':edge} strokeWidth="2" strokeDasharray={ghost?'4 4':undefined}/>
    {!ghost && <>
      {piece==='arrow'?<Path d="M-18 -4H4v-7l15 11L4 11V4h-22Z" fill="#f6ce71"/>:<>
        <Path d={piece==='strip'?'M-46 -18h83m-84 36h86':'M-47 -18h96m-97 36h97'} stroke="#c7b384" fill="none"/>
        <Ink textAnchor="middle" x={piece==='strip'?-3:0} y={piece==='strip'?5:0} fontFamily="Georgia" fontSize={piece==='strip'?12:14} fontWeight="bold" fill={cream}>{piece==='strip'?'OLD HARBOR':'LAMPLIGHT'}</Ink>
        {piece==='panel' && <Ink y="13" textAnchor="middle" fontSize="9" letterSpacing="1.7" fill={cream}>LANDING</Ink>}
        <Circle cx={piece==='strip'?-50:52} cy="0" r="2.1" fill="#c69063"/>
      </>}
      <Path d={piece==='arrow'?'m-20 -21 3 1 -2 2m33 38 4 -2':piece==='panel'?'m46 -22 4 3 3 -1m-87 40 5 -1':'m-47 22 6 -3 4 2m63 -42 4 2'} fill="none" stroke={edge} strokeWidth="1.5"/>
    </>}
  </G>;
}
export function Signpost({reverse=false,empty=false}:{reverse?:boolean;empty?:boolean}){
  const [turn,setTurn]=useState(1),prev=useRef(reverse);
  useEffect(()=>{
    if(prev.current===reverse)return;
    prev.current=reverse;setTurn(0);
    let id=0;const start=Date.now();
    function tick(){const t=Math.min(1,(Date.now()-start)/450);setTurn(t);if(t<1)id=requestAnimationFrame(tick);}
    id=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(id);
  },[reverse]);
  const back=turn<.5?!reverse:reverse;
  return <G>
    <Ellipse cx="4" cy="71" rx="17" ry="3" fill="#3e382c" opacity=".25"/>
    <Path d="M-5 -28l5 -5 5 5v98l-9 2Z" fill="#805d43" stroke="#513f32" strokeWidth="1.6"/>
    <Path d="M-1 28v38" stroke="#b39365"/>
    <Rect x="-7" y="-7" width="14" height="13" rx="2" fill="#636963" stroke="#494335"/>
    {!empty && <G transform={`scale(${Math.max(.035,Math.abs(Math.cos(Math.PI*turn)))} 1)`}>
      <Rect x="-84" y="-23" width="168" height="49" rx="6" fill="#604c3d"/>
      <Rect x="-84" y="-25" width="168" height="48" rx="6" fill={back?'#36574d':enamel} stroke={edge} strokeWidth="2.5"/>
      <Rect x="-79" y="-20" width="158" height="38" rx="3" fill="none" stroke="#d2be8d"/>
      <Ink textAnchor="middle" y={back?-1:-4} fontFamily="Georgia" fontSize="15" fontWeight="bold" fill={cream}>{back?'RETURN FERRY':'OLD HARBOR →'}</Ink>
      <Ink textAnchor="middle" y="13" fontSize={back?10:12} fontWeight="bold" fill={cream}>{back?'SINGLE FARE · 5¢':'LAMPLIGHT LANDING'}</Ink>
      <Circle cx="-74" r="2" fill="#d9b986"/><Circle cx="74" r="2" fill="#d9b986"/>
    </G>}
  </G>;
}
