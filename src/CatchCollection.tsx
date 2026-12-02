import React, {useState} from 'react';
import {Image,Modal,Pressable,ScrollView,Text,View} from 'react-native';
import {art} from './art';
import type {Save} from './campaign';
import {fish,regions,specialists,speciesFor,upgrades,waters,type Fish,type Region} from './catalog';
import {surveys} from './surveys';
import type {SightingId} from './sightings';
import {menu,paint} from './HarborMenu';
import {C,u} from './ui';
const routes:Partial<Record<Fish,[string,string]>>={
  grouper:['Harbor Mouth · Wreck timbers','Ease the reel when the grouper turns for cover.'],
  blueShark:['Harbor Mouth · Deep school','Drop a live sardine and cast between bait and shark.'],
  thresher:['Sheltered Cove · West reef','Give Ribbon slack through both jumps.'],
  tilefish:['Bell Buoy Drop · Deep ledge','Lower a jig to the marks, lift once and pause.'],
  amberjack:['Needle Reef · Reef pinnacle','Retrieve through the bait and pause as the wake closes.'],
  bluefin:['Longfin Channel · Baitfish channel','Lead the tuna and turn the skiff when it crosses the bow.'],
  permit:['Glassback Flats · Sandbar pool','Cast a crab a fish length ahead of the tail.'],
  redDrum:['Oyster Race · Oyster ridge','Feed the shrimp line, then release it into the pocket.'],
  snook:['Lamplight Pilings · Ferry dock','Skip under an occupied opening and pull clear of the posts.'],
  halibut:['Kelp Reach · Drowned quarry','Chart the quarry first: land a wrasse, a pollack and a cod. Then fish the deep hole with the offshore rod.'],
};
function habitatHint(k:Fish){
  if(routes[k])return routes[k][0];
  for(const region of regions){
    const w=waters[region], i=w.spots.findIndex((school,n)=>school.includes(k)||specialists[region][n].includes(k));
    if(i>=0)return w.name+' · '+w.labels[i];
  }
  return '';
}
function technique(k:Fish){
  return routes[k]?.[1] ?? {steady:'Keep a steady retrieve after the float dips.',dash:'Ease off during short runs.',heavy:'Recover line between the heavier pulls.',jet:'Let the two jet bursts pass before reeling.',leap:'Ease off through the jump and the second tug.'}[fish[k].pattern];
}

const targets:Record<SightingId,Fish>={
  sounding:'bonito',ribbon:'thresher',silver:'mackerel',swirl:'bream',sandbar:'sardine',wreck:'grouper',
  deep:'bass',cove:'mullet',run:'mackerel',ebb:'bass',flood:'mullet',
};
const farGrounds:Fish[]=['amberjack','bluefin','permit','redDrum','snook'];
export function CatchCollection({s}:{s:Save}){
  const [region,setRegion]=useState<Region|'all'>('pier');
  const [selected,inspect]=useState<Fish>();
  const active=s.surveys?.active;
  const tracked=s.trackedLead?.day===s.day?targets[s.trackedLead.id]:
    active?surveys[active].steps[s.surveys?.counts[active]??0]?.fish:undefined;
  const catchable=region==='all'?speciesFor(s.mapPack):[...waters[region].spots.flat(),...specialists[region].flat(),...(region==='banks'?farGrounds:[])];
  function habitat(k:Fish){
    if(region==='all' || tracked===k || routes[k] && (region==='banks' && farGrounds.includes(k) || k==='tilefish'))return habitatHint(k);
    const w=waters[region], spot=w.spots.findIndex((pool,i)=>pool.includes(k)||specialists[region][i].includes(k));
    return spot<0?habitatHint(k):w.name+' · '+w.labels[spot];
  }
  const cards=[...new Set([...(tracked?[tracked]:[]),...catchable])];
  const record=selected && s.log[selected];
  const rig=selected && fish[selected].rig;
  return <>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:4}}>
      {([...regions.filter(r=>r!=='kelp'||s.mapPack),'all'] as const).map(k=><Pressable accessibilityRole="button" key={k}
        accessibilityState={{selected:k===region}} onPress={()=>{setRegion(k);inspect(undefined);}}
        style={{justifyContent:'center',minHeight:38,paddingHorizontal:12,borderRadius:19,backgroundColor:k===region?paint.cream:'rgba(6,63,66,.7)',borderWidth:1,borderColor:k===region?paint.edge:'transparent'}}>
        <Text style={[menu.lettering,{fontSize:14,fontStyle:'normal',color:k===region?paint.deep:paint.cream}]}>{k==='pier'?'Nearby Waters':k==='all'?'All waters':waters[k].name}</Text></Pressable>)}
    </ScrollView>
    {selected && <Modal transparent visible animationType="fade" onRequestClose={()=>inspect(undefined)}><View style={{flex:1,justifyContent:"center",padding:20,backgroundColor:"#143a40a8"}}><View style={[menu.paper,{alignItems:'center'}]}>
      <Text style={menu.lettering}>{fish[selected].name}</Text>
      <Image source={art[selected]} resizeMode="contain" style={{width:'85%',height:100,tintColor:record?undefined:'#567677'}}/>
      <Text style={u.small}>{habitat(selected)}</Text>
      {record && <>
        <Text style={u.sub}>Best {record.best.toFixed(2)} kg · {record.count} caught</Text>
        <Text style={u.small}>First on day {record.firstDay} · {record.firstKg.toFixed(2)} kg</Text>
        {!!record.wreckBest && <Text style={u.small}>Wreck trophy · {record.wreckBest.toFixed(2)} kg</Text>}
        <Text style={u.body}>{technique(selected)}</Text>
        {!!rig && <Text style={u.small}>{upgrades[rig].name}</Text>}
      </>}
      <Pressable accessibilityRole="button" onPress={()=>inspect(undefined)} style={{padding:12}}><Text style={u.body}>Close entry</Text></Pressable>
    </View></View></Modal>}
    <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:7}}>
      {cards.map(k=><Pressable key={k} accessibilityRole="button" accessibilityLabel={'Inspect '+fish[k].name}
        accessibilityState={{selected:selected===k}} onPress={()=>inspect(selected===k?undefined:k)}
        style={{width:'49%',padding:8,borderRadius:9,borderWidth:1,borderColor:selected===k?paint.teal:paint.edge,backgroundColor:s.log[k]?'#fff0cb':'#e2e6d6'}}>
        {tracked===k && <Text style={u.label}>TRACKED</Text>}
        <Image source={art[k]} resizeMode="contain" style={{width:'100%',height:64,tintColor:s.log[k]?undefined:'#567677'}}/>
        <Text style={[menu.lettering,{fontSize:16}]}>{fish[k].name}</Text>
        <Text style={u.small}>{s.log[k]?'Best '+s.log[k]!.best.toFixed(2)+' kg':habitat(k)}</Text>
      </Pressable>)}
    </View>
  </>;
}
