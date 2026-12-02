import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Image as Stamp } from 'react-native-svg';
import { berth, buoys, wreck, type Point } from './bay';
import { grounds } from './offshore';
import { soundingBuoys } from './bell';
import { crest } from './needle';
import { channel } from './longfin';
import { permitPool } from './flats';
import { raceCenter } from './oyster';
import { lampRoute, landingCenter } from './pilings';
import { C, u } from './ui';
import type { Save } from './campaign';

const sheets = {
  Harbor: { north: 65, south: 2790, image: require('../assets/menus/chart-harbor.jpg') },
  'Outer Banks': { north: -1500, south: 65, image: require('../assets/menus/chart-banks.jpg') },
  Passages: { north: -1760, south: -810, image: require('../assets/menus/chart-passages.jpg') },
  'Kelp Reach': { north: -2160, south: -1440, image: require('../assets/menus/chart-kelp.jpg') },
};
type Sheet = keyof typeof sheets;
type GroundPin = { name:string; point:Point; sheet:Sheet };
const harbor: GroundPin[] = [
  {name:'Sheltered Cove',point:{x:325,y:330},sheet:'Harbor'},
  {name:'Headland Current',point:{x:326,y:680},sheet:'Harbor'},
  {name:'Harbor Mouth',point:wreck.timbers,sheet:'Harbor'},
  {name:'The Shallows',point:{x:305,y:1440},sheet:'Harbor'},
  {name:'Old Harbor',point:berth,sheet:'Harbor'},
  {name:'Reed Channel',point:{x:331,y:2490},sheet:'Harbor'},
];
function pins(s:Save):GroundPin[] {
  const bankPins = Object.values(grounds).map(g=>({name:g.name,point:g.rise,sheet:'Outer Banks' as Sheet}));
  const extra: GroundPin[] = [];
  function passage(available:unknown, name:string, point:Point) {
    if(available)extra.push({name,point,sheet:'Passages'});
  }
  passage(s.bell?.landedBest,'Needle Reef',crest);
  passage(s.needle?.baitReadings,'Longfin Channel',channel);
  passage(s.flats?.pole,'Glassback Flats',permitPool);
  passage(s.oyster?.clock,'Oyster Race',raceCenter);
  passage(s.pilings?.lantern,'Lamplight Pilings',landingCenter);
  // Kelp Reach is always on the chart, so the map pack's water is easy to find; the labels stay greyed until it is bought.
  extra.push({name:'Kelp Reach',point:{x:318,y:-1640},sheet:'Kelp Reach'},{name:'Drowned Quarry',point:{x:262,y:-1965},sheet:'Kelp Reach'});
  return [...harbor,...bankPins,...extra];
}
export function ChartSheet({s,boat,report,selected,select,locked,visited}:{
  s:Save;boat:Point;report?:Point;selected:string;select:(name:string)=>void;locked:(name:string)=>boolean;visited:ReadonlySet<string>;
}) {
  const places=pins(s), sheet=places.find(p=>p.name===selected)?.sheet??'Harbor';
  const {north,south,image}=sheets[sheet];
  const {height}=useWindowDimensions(), size=Math.min(440,Math.max(246,height*.47));
  const x=(p:Point)=>(p.x+100)/900*360, y=(p:Point)=>(p.y-north)/(south-north)*360;
  const inside=(p:Point)=>p.y>=north && p.y<=south;
  const stops=places.filter(p=>p.sheet===sheet).sort((a,b)=>a.point.y-b.point.y);
  // Put pins on the fishing ground and keep the two margins clear for touch labels.
  const labels=stops.map((p,i)=>({ ...p, right:i%2===1, labelY:Math.min(330,Math.max(30,y(p.point))) }));
  function stamp(p:Point,asset:number,w:number,h:number) {
    return <Stamp key={p.x+','+p.y} href={asset} x={x(p)-w/2} y={y(p)-h/2} width={w} height={h}/>;
  }
  function inlet(left:number,top:number,width:number,height:number,texture:number){
    return <Stamp href={texture} x={x({x:left,y:top})} y={y({x:left,y:top})} width={width/900*360}
      height={height/(south-north)*360} preserveAspectRatio="none"/>;
  }
  return <View style={{gap:5}}>
    <View style={{flexDirection:'row',gap:4}}>
      {(Object.keys(sheets) as Sheet[]).filter(k=>places.some(p=>p.sheet===k)).map(k=>
        <Pressable key={k} accessibilityRole="button" accessibilityState={{selected:k===sheet}} onPress={()=>select(places.find(p=>p.sheet===k)!.name)}
          style={{flex:1,alignItems:'center',justifyContent:'center',minHeight:42,backgroundColor:k===sheet?C.teal:'#e8d9b6',borderRadius:8}}>
          <Text style={[u.small,{fontWeight:'bold',color:k===sheet?C.paper:C.ink}]}>{k}</Text>
        </Pressable>)}
    </View>
    <View accessibilityLabel="Coastal fishing grounds" style={{height:size,borderRadius:13,overflow:'hidden',backgroundColor:'#7ab8ac'}}>
      <Image accessible={false} source={image} resizeMode="stretch" style={{width:'100%',height:'100%'}}/>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 360 360" preserveAspectRatio="none">
          {sheet==='Harbor' && <>
            {stamp({x:123,y:1785},require('../assets/bay/pier.png'),36,24)}
            {stamp({x:168,y:1236},require('../assets/bay/flag-rock.png'),23,20)}
            {stamp(wreck.timbers,require('../assets/bay/baked/wreck.png'),26,18)}
            {buoys.map(p=>stamp(p,require('../assets/bay/baked/buoy-red.png'),12,17))}
          </>}
          {sheet==='Outer Banks' && soundingBuoys.map((p,i)=>stamp(p,s.bell?.readings?.includes(i)?require('../assets/bay/baked/buoy.png'):require('../assets/bay/baked/buoy-red.png'),14,21))}
          {sheet!=='Harbor' && s.flats?.pole && inlet(475,-1387,205,174,s.day%2?require('../assets/bay/baked/flats-ebb.png'):require('../assets/bay/baked/flats-flood.png'))}
          {sheet!=='Harbor' && s.oyster?.clock && inlet(534,-1494,142,177,require('../assets/bay/baked/oyster-inlet.png'))}
          {sheet==='Passages' && s.pilings?.lantern && inlet(494,-1708,213,258,require('../assets/bay/baked/lamp-passage.png'))}
          {sheet==='Passages' && s.oyster?.clock && <Path d={'M'+[permitPool,raceCenter,...(s.pilings?.lantern?lampRoute:[])].map(p=>x(p)+' '+y(p)).join('L')} fill="none" stroke="#ffdc93" strokeWidth={3} strokeDasharray="4 4"/>}
          {labels.map(p=><React.Fragment key={p.name}>
            <Path d={'M'+x(p.point)+' '+y(p.point)+'L'+(p.right?236:124)+' '+p.labelY} stroke="#fff0cd" strokeWidth={2}/>
            <Circle cx={x(p.point)} cy={y(p.point)} r={selected===p.name?6:4} fill={selected===p.name?'#be5030':C.teal} stroke="#fff0cd" strokeWidth={2}/>
          </React.Fragment>)}
          {report && inside(report) && <Circle cx={x(report)} cy={y(report)} r={8} stroke="#ffe795" strokeWidth={3} fill="none"/>}
          {inside(boat) && stamp(boat,require('../assets/bay/baked/skiff.png'),24,15)}
        </Svg>
      </View>
      {sheet==='Outer Banks' && <Pressable accessibilityRole="button" accessibilityLabel="Kelp Reach lies north of here. Open its chart sheet" onPress={()=>select('Kelp Reach')}
        style={{position:'absolute',top:4,left:0,right:0,alignItems:'center'}}>
        <View style={{paddingVertical:4,paddingHorizontal:9,borderRadius:6,backgroundColor:'#fff0d3',borderWidth:1,borderColor:'#ac916a'}}>
          <Text style={{fontSize:12,fontWeight:'bold',color:s.mapPack?C.ink:'#695b45'}}>↑ Kelp Reach{s.mapPack?'':' · map pack'}</Text>
        </View>
      </Pressable>}
      {labels.map(p=><Pressable key={p.name} accessibilityRole="button" accessibilityLabel={p.name==='Reed Channel'?'Lantern Estuary':p.name}
        accessibilityState={{selected:selected===p.name}} onPress={()=>select(p.name)}
        style={{position:'absolute',top:size*p.labelY/360-22,[p.right?'right':'left']:3,width:'35%',height:44,justifyContent:'center'}}>
        <View style={{alignSelf:p.right?'flex-start':'flex-end',paddingVertical:5,paddingHorizontal:7,borderRadius:6,backgroundColor:selected===p.name?C.teal:'#fff0d3',borderWidth:1,borderColor:'#ac916a'}}>
          <Text style={{fontSize:12,fontWeight:'bold',color:selected===p.name?'#fff0d3':locked(p.name)?'#695b45':C.ink}}>{p.name==='Reed Channel'?'Lantern Estuary':p.name}</Text>
        </View>
      </Pressable>)}
      <Text style={{position:'absolute',bottom:4,left:6,paddingHorizontal:4,borderRadius:3,color:C.ink,backgroundColor:'#f8eacc',fontSize:11}}>
        {stops.filter(p=>visited.has(p.name)).length} / {stops.length} visited
      </Text>
      <Text style={{position:'absolute',top:4,right:7,color:C.ink,backgroundColor:'#f8eacc',fontWeight:'bold',fontSize:11}}> N ↑ </Text>
    </View>
  </View>;
}
