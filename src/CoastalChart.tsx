import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { banks, berth, fallingTide, placeName, type Point } from './bay';
import { accessible, deliveredPair, kelpCharted, kelpOpen, offshoreDepth, reefCharted, type Save } from './campaign';
import { landingWater } from './pilings';
import { inRace } from './oyster';
import { inPool } from './flats';
import { crest, echoes, onReef } from './needle';
import { onChannel,type ShoalTrack } from './longfin';
import { grounds } from './offshore';
import {ChartSheet} from './ChartSheet';
import { upgrades } from './catalog';
import { sightings, type SightingId } from './sightings';
import { transact } from './store';
import { Button, C, Icon, u } from './ui';

const stops = [
  { y: -1965, clue: 'At the head of Kelp Reach, a flooded quarry drops away beside cut-stone ledges. Once the reach is charted, Atlantic halibut hold in the deep hole. Fit the offshore rod.' },
  { y: -1700, clue: 'A cold basin of kelp at the far north of the coast, past the neck above Bell Buoy Drop. Ballan wrasse work the edges, pollack hang in the gaps and cod feed toward the quarry. Land one of each to chart the reach.' },
  { y: grounds.bell.rise.y, clue: 'North of Gale Cut, listen for the bell. Lower a jig to the fish marks beneath it. A golden tilefish brought to port earns a permanent depth sounder.' },
  { y: grounds.gale.rise.y, clue: 'North of Sounding Bank, expect heavy swell and strong crosswinds. Drift through the foam for sharks and swordfish. Stall premium +38 coins.' },
  { y: grounds.sounding.rise.y, clue: 'Pass the twin buoys north of the cove. Cast upwind and let the float cross the foam for bonito, bass and arrow squid. Stall premium +14 coins.' },
  { y: 330, clue: 'North of Headland Current, gold schools feed along the reef.' },
  { y: 680, clue: 'North of Harbor Mouth, the buoy marks a south-flowing current. Cross here to reach the gold schools in Sheltered Cove.' },
  { y: 960, clue: 'Look east for the wreck, or follow the gulls when the mackerel are running.' },
  { y: 1440, clue: 'Sail north from the pier to the flagged rock and its silver shoals.' },
  { y: berth.y, clue: 'Home port on the southern shore. Dock to sell your catch, fill orders, or visit the salvage shed.' },
  { y: 2490, clue: 'Sail south from Old Harbor between the lantern posts for tidal drift fishing.' },
].map((stop) => ({ ...stop, name: placeName(stop.y) }));
const reefStop = { name: 'Needle Reef', y: crest.y,
  clue: 'Follow three depth sounder echoes west of Bell Buoy Drop for greater amberjack. Bait bunches on the tide-facing side of the pinnacle. Cast beyond it, wind through the school, and pause as the wake closes.' };
const lampStop={name:'Lamplight Pilings',clue:'Dock a red drum for the bow lantern. Light it at the north end of Oyster Race. Aim northwest along the first pair of reflectors, then northeast along the second. Drag back from the skiff and release toward a dock opening with minnows. After the strike, pull the rod toward open water.'};
const oysterStop = {name:'Oyster Race',clue:'Dock a permit for the tide clock. Pole north inside Glassback Flats to the twin stakes. Lower the motor and steer through the gap on slack. At the shell ridge, feed a shrimp into the quiet pocket. Return south to the stakes to raise the motor.'};
const flatsStop = { name:'Glassback Flats', clue:'Dock a bluefin for the push pole. East of Longfin Channel, raise the motor by the striped stake. Swipe backward to push along the green cut. In the pool, lead the tailing permit with a crab and strike when the line slides sideways.' };
const channelStop={ name:'Longfin Channel', clue:'Use two baitfish readings at Needle Reef to intercept the mackerel and follow them to the channel mouth. Lead the bluefin into the open V. When it runs across the bow, give it slack and drag the water to turn.' };
function SchoolPlot({track,boat}:{track:ShoalTrack;boat:Point}) {
  const marks=track.marks;
  const first=marks[0], second=marks[1];
  const fixes=track.fix ? [...marks,track.fix] : marks;
  const xs=fixes.map(p=>p.x), ys=fixes.map(p=>p.y);
  const west=Math.min(...xs), east=Math.max(...xs), north=Math.min(...ys), south=Math.max(...ys);
  const scale=Math.min(.85,205/(east-west+70),116/(south-north+70));
  const x=(p:Point)=>130+(p.x-(west+east)/2)*scale;
  const y=(p:Point)=>78+(p.y-(north+south)/2)*scale;
  const shore = Array.from({length:21},(_,i)=>{
    const height=i*8, worldY=(height-78)/scale+(north+south)/2;
    return x({x:banks(worldY).left,y:worldY}).toFixed(1)+' '+height;
  }).join(' L');
  return <View style={u.card}>
    <Text style={u.sub}>Mackerel track</Text>
    <Svg width="100%" height={156} viewBox="0 0 260 156">
      <Path d="M0 0H260V156H0Z" fill="#dcebe2"/>
      <Path d={'M-260 0 L'+shore+' L-260 160Z'} fill="#e9dbb8" stroke="#a6b39a" strokeWidth="1"/>
      <SvgText x="242" y="15" fill={C.ink} fontSize="10">N ↑</SvgText>
      {second && <Path d={`M${x(first)} ${y(first)}L${x(second)} ${y(second)}l${(x(second)-x(first))*.8} ${(y(second)-y(first))*.8}`}
        stroke={C.teal} strokeWidth="2" strokeDasharray="4 3" fill="none"/>}
      {marks.map((p,i)=><React.Fragment key={i}>
        <Circle cx={x(p)} cy={y(p)} r={i?5:4} fill={i?'#e7aa42':C.teal} stroke={C.ink}/>
        <SvgText x={x(p)-12} y={y(p)-5} fill={C.ink} fontSize="11">{i+1}</SvgText>
      </React.Fragment>)}
      {track.fix && track.fix.at!==marks.at(-1)?.at && <Circle cx={x(track.fix)} cy={y(track.fix)} r="4" fill="#f4ddaa" stroke={C.ink}/>}
      <Circle cx={x(boat)} cy={y(boat)} r="3.5" fill="#b75139" stroke="white"/>
    </Svg>
    <Text style={u.small}>{second?'Teal to gold shows the school’s course. Sail ahead of the gold mark.':'Teal marks the first reading. Ping again after the school has moved.'} Your skiff is red. North is up.</Text>
  </View>;
}
export function ChartButton({ onPress, compact = false }: { onPress: () => void; compact?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Open coastal chart" onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
        minHeight: 44, minWidth: 44, paddingHorizontal: 10, borderRadius: 14, backgroundColor: C.paper }}>
      <Icon name="chart" size={compact ? 22 : 19} />{!compact && <Text style={u.small}>Chart</Text>}
    </Pressable>
  );
}

export function CoastalChart({ s, boat, sighting, onClose }: { s: Save; boat: Point; sighting?: SightingId; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const hasReef = reefCharted(s);
  const hasChannel=!!s.longfin?.charted;
  const hasFlats = !!s.flats?.charted;
  const current = s.pilings?.charted && landingWater(boat) ? lampStop.name : s.oyster?.charted && inRace(boat) ? oysterStop.name : hasFlats && inPool(boat) ? flatsStop.name : hasChannel && onChannel(boat) ? channelStop.name : hasReef && onReef(boat) ? reefStop.name : placeName(boat.y, boat.x);
  const following=!!sighting && s.trackedLead?.id===sighting && s.trackedLead.day===s.day;
  const report = sighting ? sightings[sighting] : undefined;
  const reportZone = report && placeName(report.point.y, report.point.x);
  const [selected,setSelected]=useState(reportZone??current);
  const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
  function select(name:typeof selected){setSelected(name);scroll.current?.scrollTo({y:0,animated:false});}
  const stop = selected === lampStop.name ? lampStop : selected === oysterStop.name ? oysterStop : selected === flatsStop.name ? flatsStop : selected === channelStop.name ? channelStop : selected === reefStop.name ? reefStop : stops.find((entry) => entry.name === selected)!;
  const estuary = accessible(s, 'estuary');
  const motor = s.gear.includes('motor');
  const visited = new Set([...(s.visitedZones ?? []), current, 'Old Harbor', ...(hasReef?[reefStop.name]:[]), ...(hasChannel?[channelStop.name]:[]), ...(hasFlats?[flatsStop.name]:[]), ...(s.oyster?.charted?[oysterStop.name]:[]), ...(s.pilings?.charted?[lampStop.name]:[])]);
  const depth = offshoreDepth(s);
  function prerequisite(name:string){
    if(name===grounds.sounding.name && depth<1)return 'Earn the Offshore Permit';
    if(name===grounds.gale.name && depth<2)return 'Dock two Sounding Bank catches';
    if(name===grounds.bell.name && depth<3)return 'File both Gale Cut buoy readings';
    if((name==='Kelp Reach'||name==='Drowned Quarry')&&!kelpOpen(s))return 'Kelp Reach map pack · Harbor Shop';
    if(name==='Drowned Quarry'&&!kelpCharted(s))return 'Land a wrasse, a pollack and a cod in Kelp Reach';
    if(name==='Reed Channel' && !estuary)return !s.surveys?.filed.includes('silver')?'File The Silver Shoal'+(deliveredPair(s)?'':' and deliver a run pair'):'Deliver a run pair to the fishmonger';
    if((name==='Headland Current'||name==='Sheltered Cove')&&!motor)return 'Fit the repaired outboard · '+upgrades.motor.cost+' coins at the Boat Bench';
    return '';
  }
  const locked=(name:string)=>!!prerequisite(name);
  const ebb = fallingTide(s.day);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.paper, paddingTop: insets.top + 8,
        paddingBottom: Math.max(12, insets.bottom), paddingHorizontal: 16 }}>
        <View style={u.spread}>
          <Text style={u.title}>Coastal chart</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close chart" onPress={onClose}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" />
          </Pressable>
        </View>
        <ChartSheet s={s} boat={boat} report={report?.point} selected={selected} select={select} locked={locked} visited={visited}/>
        <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{gap:8,paddingVertical:8}}>
          <View style={u.card}>
            <View style={{width:38,height:4,borderRadius:2,alignSelf:'center',backgroundColor:'#c7b591'}}/>
            <View style={u.spread}><Text style={u.sub}>{selected}</Text><Text style={u.small}>{current===selected?'Your skiff':visited.has(selected)?'Visited':''}</Text></View>
            {!!prerequisite(selected) && <Text style={[u.small,{fontWeight:'bold'}]}>{prerequisite(selected)}</Text>}
            <Text style={u.body}>{stop.clue}</Text>
            {(selected === grounds.sounding.name || selected === grounds.gale.name) && <>
              <Text style={u.label}>OUTER BANKS</Text>
              <Text style={u.small}>{selected === grounds.sounding.name ? depth ? '✓ Offshore Permit issued' : 'Claim the Offshore Permit in the Captain’s Log at Old Harbor.'
                : depth >= 2 ? '✓ Gale Cut endorsement' : 'Return to port with two Sounding Bank drift catches · '+Math.min(2,s.captain?.bankLanded ?? 0)+' / 2'}</Text>
            </>}
            {selected === grounds.bell.name && <Text style={u.small}>{s.bell?.charted ? '✓ Passage charted'
              : s.bell?.surveying ? 'Gale Cut readings · '+(s.bell.readings?.length ?? 0)+' / 2 · file by docking at Old Harbor'
              : 'Bring a Gale Cut fish to port, then open the Captain’s Log to start the sounding run.'}</Text>}
            {selected === 'Reed Channel' && <Text style={u.label}>LANTERN ESTUARY</Text>}
            {(selected === 'Kelp Reach' || selected === 'Drowned Quarry') && <>
              <Text style={u.label}>{kelpOpen(s) ? 'GETTING THERE' : 'MAP PACK'}</Text>
              <Text style={u.small}>{kelpOpen(s) ? 'Tap Charter (or Ferry) at the top left of the pier for a free ride up to the reach and back.'
                + (depth >= 3 ? ' You can also sail north past the bell buoy through the neck.' : '')
                : 'Buy the Kelp Reach map pack in the Harbor Shop (the coin button at the top of the harbor). A free charter boat then runs you here from the pier.'}</Text>
            </>}
            {report && selected === reportZone ? <>
              <Text style={u.label}>{report.title}</Text>
              <Text style={u.body}>{report.clue}</Text>
              <Text style={u.small}>{sighting==='ribbon'?'Repaired outboard · wire leader helps through jumps':sighting==='sounding'?'Offshore Permit · squid jig helps with arrow squid':sighting==='cove'?'Fit the repaired outboard':sighting==='ebb'||sighting==='flood'?'Open the Lantern Estuary passage':'Starter tackle'}</Text>
              {sighting && <Button minor onPress={()=>{
                transact(save=>({...save,trackedLead:following?undefined:{day:save.day,id:sighting}}));onClose();
              }}>{following?'Stop tracking this lead':'Track this lead'}</Button>}
            </> : null}
            {selected === grounds.bell.name && !!s.bell?.landedBest && <Text style={u.small}>
              {hasReef ? '▲ Needle Reef · west of the bell. Cast past the flashing bait on the tide-facing side.'
                : 'Sounder trail · '+(s.needle?.echoes ?? 0)+' / '+echoes.length+' readings. Start west of the bell and follow the rising bottom.'}
            </Text>}
            {selected === 'Reed Channel' && <>
              <Text style={u.label}>{estuary ? 'PASSAGE OPEN' : 'TO OPEN LANTERN ESTUARY'}</Text>
              <Text style={u.body}>{s.surveys?.filed.includes('silver') ? '✓' : '○'}  File The Silver Shoal at the survey board</Text>
              <Text style={u.body}>{deliveredPair(s) ? '✓' : '○'}  Deliver a run pair to the fishmonger</Text>
              <Text style={u.small}>{ebb ? 'Falling tide · bass feed in the narrow channel.' : 'Rising tide · mullet feed by the southern reed beds.'}</Text>
              <Text style={u.small}>Look for scattering baitfish on the east bank between the two schools. Tap upstream to drift a float past them.</Text>
            </>}
          </View>
          {!!s.longfin?.track && !hasChannel && <SchoolPlot track={s.longfin.track} boat={boat}/>}
        </ScrollView>
      </View>
    </Modal>
  );
}
