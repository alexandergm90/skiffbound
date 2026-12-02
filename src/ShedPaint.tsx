import React, {useId} from 'react';
import { ClipPath, Defs, G, Image as Painting, Rect, Text as Ink } from 'react-native-svg';
import { paint } from './HarborMenu';
import { crust, type Part, type Piece } from './shed';
import { wipePoints, seats, type FerrySign, type Fragment } from './ferrySign';

const sprites = {
  bell: {
    clean: require('../assets/shed/bell-clean.png'),
    salt: require('../assets/shed/bell-salt.png'),
    target: require('../assets/shed/bell-target.png'),
  },
  yoke: {
    clean: require('../assets/shed/yoke-clean.png'),
    salt: require('../assets/shed/yoke-salt.png'),
    target: require('../assets/shed/yoke-target.png'),
  },
  clapper: {
    clean: require('../assets/shed/clapper-clean.png'),
    salt: require('../assets/shed/clapper-salt.png'),
    target: require('../assets/shed/clapper-target.png'),
  },
  strip: {
    clean: require('../assets/shed/strip-clean.png'),
    salt: require('../assets/shed/strip-salt.png'),
    target: require('../assets/shed/strip-target.png'),
  },
  arrow: {
    clean: require('../assets/shed/arrow-clean.png'),
    salt: require('../assets/shed/arrow-salt.png'),
    target: require('../assets/shed/arrow-target.png'),
  },
  panel: {
    clean: require('../assets/shed/panel-clean.png'),
    salt: require('../assets/shed/panel-salt.png'),
    target: require('../assets/shed/panel-target.png'),
  },
};
type Item = keyof typeof sprites;
type State = keyof typeof sprites.bell;
export function PartPainting({item, state='clean', width, height}:{
  item:Item; state?:State; width:number; height:number;
}){
  return <Painting href={sprites[item][state]} x={-width/2} y={-height/2} width={width} height={height} preserveAspectRatio="none"/>;
}

// Each band shares its centre with a saved salt spot. Both states have identical registration.
function SaltBands({item,width,height,marks,vertical=false}:{
  item:Item; width:number; height:number; marks:{at:number;clean:boolean}[]; vertical?:boolean;
}){
  const id='salt'+useId().replace(/[^a-zA-Z0-9]/g,'');
  if(marks.every(m=>m.clean))return null;
  const extent=vertical?height:width;
  return <G>
    <Defs><ClipPath id={id}>{marks.map((m,i)=>{
      if(m.clean)return null;
      const start=i===0?-extent/2:(marks[i-1].at+m.at)/2;
      const end=i===marks.length-1?extent/2:(marks[i+1].at+m.at)/2;
      return <Rect key={i} x={vertical?-width/2:start} y={vertical?start:-height/2}
        width={vertical?width:end-start} height={vertical?end-start:height}/>;
    })}</ClipPath></Defs>
    <G clipPath={'url(#'+id+')'}><PartPainting item={item} state="salt" width={width} height={height}/></G>
  </G>;
}
export function LooseFitting({part,piece}:{part:Part;piece:Piece}){
  const vertical=part==='clapper',width=vertical?48:84,height=vertical?70:48;
  const marks=crust[part].map((p,i)=>({at:vertical?p.y:p.x,clean:!!(piece.clean&(1<<i))}));
  return <G><PartPainting item={part} width={width} height={height}/>
    <SaltBands item={part} width={width} height={height} marks={marks} vertical={vertical}/></G>;
}
export function Enamel({piece,save,ghost=false}:{piece:Fragment|'strip';save?:FerrySign;ghost?:boolean}){
  const width=piece==='strip'?109:piece==='arrow'?62:118, height=48;
  const center=piece==='strip'?76:seats[piece].x;
  const marks=save?(['strip','seam'] as const).flatMap(kind=>wipePoints[kind].flatMap((at,i)=>{
    const owner=at<=122?'strip':at<=164?'arrow':'panel';
    return owner===piece?[{at:at-center,clean:!!(save[kind]&(1<<i))}]:[];
  })):[];
  return <G><PartPainting item={piece} width={width} height={height} state={ghost?'target':'clean'}/>
    {!ghost && piece==='strip' && <Ink x={0} y={4} fontFamily="Georgia" fontSize={11}
      fontWeight="bold" fill={paint.cream} textAnchor="middle">OLD HARBOR</Ink>}
    {!ghost && piece==='panel' && <G>
      <Ink x={0} y={0} fontFamily="Georgia" fontSize={12} fontWeight="bold" fill={paint.cream} textAnchor="middle">LAMPLIGHT</Ink>
      <Ink x={0} y={12} fontSize={8} letterSpacing={1.5} fill={paint.cream} textAnchor="middle">LANDING</Ink>
    </G>}
    {!ghost && save && <SaltBands item={piece} width={width} height={height} marks={marks}/>}
  </G>;
}
