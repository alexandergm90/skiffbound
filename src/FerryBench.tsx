import React,{useRef,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{G,Rect,Text as Ink} from 'react-native-svg';
import {BenchSurface} from './ShedScenery';
import {Enamel} from './ShedPaint';
import {useShedInput} from './useShedInput';
import {ShedPage} from './ShedPage';
import {paint as palette} from './HarborMenu';
import {joinFragment,loose,pieceBit,seamClean,seats,stripClean,turnArrow,wipePoints,wipeSign,type FerrySign,type Fragment,type Wipe} from './ferrySign';
import {distance,type Point} from './bay';
import {transact} from './store';
import type {Cue} from './feedback';

const pieces:Fragment[]=['arrow','panel'];
type Stroke={kind:Wipe|Fragment;start:Point;at:Point;moved:number};
export function FerryBench({q,cue,leave}:{q:FerrySign;cue:(c:Cue)=>void;leave:()=>void}){
  const [side,resize]=useState(0),[hint,say]=useState(''),[drag,paint]=useState<Stroke|null>(null),stroke=useRef<Stroke|null>(null);
  const ready=q.seam===seamClean, wipe:Wipe|undefined=q.strip!==stripClean?'strip':q.fitted===3&&!ready?'seam':undefined;
  const available=(p:Fragment)=>p==='arrow'?q.arrow==='tray':q.panel;
  const clue=q.mounted?'The sign stands by the harbor path.':ready?'The route is legible. Carry the sign to the path.':wipe==='strip'?'Rub the salt off the strip from the rafters.':wipe==='seam'?'Rub across the painted seam to uncover the ferry route.':
    pieces.some(p=>available(p)&&!(q.fitted&pieceBit(p)))?'Drag the loose enamel into the broken edge. Tap the arrow to turn it.':
    q.arrow==='hidden'?'Catch a fish near the Harbor Mouth wreck to turn over the blue arrowhead.':q.arrow==='afloat'?'The arrowhead is floating beside the wreck. Sail close and tap it.':'At Old Harbor, cast beside the flashing letters under the pier and reel them out.';
  function begin(p:Point){
    const kind=wipe??pieces.find(k=>available(k)&&!(q.fitted&pieceBit(k)) && Math.abs(p.x-loose[k].x)<(k==='panel'?62:39) && Math.abs(p.y-loose[k].y)<35);
    if(!kind)return;
    say('');stroke.current={kind,start:p,at:p,moved:0};paint(stroke.current);
  }
  function move(p:Point){
    const g=stroke.current;if(!g)return;
    const k=g.kind;
    if(k==='strip'||k==='seam')transact(s=>wipeSign(s,k,g.at,p));
    stroke.current={...g,at:p,moved:Math.max(g.moved,distance(g.start,p))};paint(stroke.current);
  }
  function fit(k:Fragment,pos:Point){
    const after=transact(s=>joinFragment(s,k,pos)).ferrySign!;
    if(after.fitted&pieceBit(k)){cue('hook');say('');}
    else say(k==='arrow' && q.turns!==0?'Tap the arrow to turn it toward the destination.':'Slide the jagged edges together on the mat.');
  }
  function end(p:Point){
    move(p);const g=stroke.current;stroke.current=null;paint(null);if(!g)return;
    if(g.kind==='arrow' && g.moved<7){transact(turnArrow);cue('knock');}
    else if(g.kind==='arrow'||g.kind==='panel')fit(g.kind,{x:loose[g.kind].x+p.x-g.start.x,y:loose[g.kind].y+p.y-g.start.y});
  }
  const input=useShedInput(side,begin,move,end,()=>{stroke.current=null;paint(null);});
  const actions=wipe?[{name:'wipe',label:wipe==='strip'?'Clean enamel strip':'Clean painted seam'}]:
    pieces.filter(p=>available(p)&&!(q.fitted&pieceBit(p))).flatMap(p=>p==='arrow'?[{name:'turn',label:'Turn arrowhead'},{name:p,label:'Fit arrowhead'}]:[{name:p,label:'Fit destination panel'}]);
  const subject='Ferry destination sign · '+(1+Number(q.arrow==='tray')+Number(q.panel))+' / 3 recovered';
  return <ShedPage inside subject={subject} clue={hint||clue} resize={resize}
    action={{label:ready&&!q.mounted?'Carry sign to the path':'Back to the pier',minor:!ready||!!q.mounted,press:leave}}>
    {side>0 && <View style={{width:side,height:side,alignSelf:'center',borderRadius:14,overflow:'hidden'}}>
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={side} height={side} viewBox="0 0 320 320">
          <BenchSurface/>
          {q.mounted ? <G>
            <Rect x="40" y="102" width="240" height="66" rx="3" fill={palette.cream}/>
            <Ink x="160" y="122" textAnchor="middle" fontSize="10" fill={palette.deep}>OLD FERRY LINE · WORKSHOP RECORD</Ink>
            <Ink x="160" y="143" textAnchor="middle" fontSize="13" fontWeight="bold" fill={palette.teal}>Old Harbor → Lamplight Landing</Ink>
            <Ink x="160" y="158" textAnchor="middle" fontSize="10" fill={palette.deep}>Installed beside the harbor path</Ink>
          </G> : <>
            <G transform="translate(76 139)"><Enamel piece="strip" save={q}/></G>
            {pieces.map(k=><G key={k} transform={`translate(${seats[k].x} 139)`}>
              {q.fitted&pieceBit(k)?<Enamel piece={k} save={q}/>:<Enamel piece={k} ghost/>}
            </G>)}
          </>}
          {pieces.map(k=>{
            if(!available(k)||q.fitted&pieceBit(k))return null;
            const d=drag?.kind===k?drag:null;
            return <G key={k} transform={`translate(${loose[k].x+(d?d.at.x-d.start.x:0)} ${loose[k].y+(d?d.at.y-d.start.y:0)}) rotate(${k==='arrow'?q.turns*90:0})`}><Enamel piece={k} save={q}/></G>;
          })}
          {q.strip===stripClean && !ready && <Ink x="160" y="98" fill={palette.cream} textAnchor="middle" fontSize="10" letterSpacing="1.4">OLD FERRY LINE</Ink>}
        </Svg>
        <View testID="ferry-workbench" accessible accessibilityLabel={clue} accessibilityActions={actions} onAccessibilityAction={e=>{
          const a=e.nativeEvent.actionName;
          if(a==='wipe' && wipe){const x=wipePoints[wipe].find((_,i)=>!(q[wipe]&(1<<i)));if(x!==undefined)transact(s=>wipeSign(s,wipe,{x:x-3,y:139},{x:x+3,y:139}));}
          else if(a==='turn'){transact(turnArrow);cue('knock');}else if(a==='arrow'||a==='panel')fit(a,seats[a]);
        }} style={StyleSheet.absoluteFill} {...input}/>
      </View>}
  </ShedPage>;
}
