import React,{useContext,useLayoutEffect,useRef,useState} from 'react';
import {Animated,Easing,Image,Platform,Pressable,ScrollView,StyleSheet,Text,View,type ViewStyle} from 'react-native';
import Svg,{Circle,ClipPath,Defs,Ellipse,G,Image as SvgImage,Path,Rect} from 'react-native-svg';
import {art} from './art';
import {buy,canTune,gearLock,nextTune,tune,tunePicks,tuneTopUp,type Save} from './campaign';
import {capacity,fish,gearLevel,tunables,upgrades,type Gear,type Tunable} from './catalog';
import {DeckLocker} from './DeckLocker';
import {buyPennant,flyPennant,flying,ownsPennant,pennantIds,pennants,type Pennant} from './trimmings';
import {PennantSwatch} from './TrimmingsArt';
import {LockerSprite,MarketButton,Sign,menu,paint} from './HarborMenu';
import type {LockerStore} from './purchases';
import {transact} from './store';
import {HarborMotionEnabled} from './HarborMotion';
import type {BoatPayment} from './HarborPayout';
import type {Cue} from './feedback';

type Part=Gear|'locker';
const fittings:Part[]=['motor','reel','cooler','locker','ice'];
const tackle:Gear[]=['jig','leader','offshore'];
const payoff:Record<Part,string>={motor:'Cross the Headland Current',reel:'Land fish faster with less tension',cooler:'Carry seven fish per trip',ice:'Work two orders at once',jig:'Draw squid to your hook',leader:'Control sharks through their runs',offshore:'Land billfish through their jumps',locker:'Two more slots on either hold'};
const name=(part:Part)=>part==='locker'?'Deck Locker':upgrades[part].name;
// Painted art for each level of the upgradable parts (assets/boat/, levels 2 and 3 of the motor and cooler, all three of the reel and rod).
const levelArt={
 motor:[art.motor,require('../assets/boat/motor-2.png'),require('../assets/boat/motor-3.png')],
 cooler:[art.cooler,require('../assets/boat/cooler-2.png'),require('../assets/boat/cooler-3.png')],
 reel:[require('../assets/boat/reel-1.png'),require('../assets/boat/reel-2.png'),require('../assets/boat/reel-3.png')],
 offshore:[require('../assets/boat/rod-1.png'),require('../assets/boat/rod-2.png'),require('../assets/boat/rod-3.png')],
};
const shownArt=(part:Tunable,level:number)=>levelArt[part][Math.max(0,Math.min(2,level-1))];
/** The rod art is 60 × 400 with the blank centred at x 32.5; the reel art is 160 × 160 with its mounting foot at the top centre. */
const rodArt={w:60,h:400,cx:32.5}, reelFoot={x:77,y:15,size:160};
function PartArt({part,size,level=1}:{part:Part;size:number;level?:number}){
 if(part==='motor'||part==='cooler'||part==='reel')return <Image source={shownArt(part,level)} resizeMode="contain" style={{width:size,height:size}}/>;
 // The rod is tall and thin, so it is laid diagonally across its square.
 if(part==='offshore')return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
  <Image source={shownArt(part,level)} resizeMode="contain" style={{width:size*1.3*rodArt.w/rodArt.h,height:size*1.3,transform:[{rotate:'40deg'}]}}/>
 </View>;
 if(part==='ice')return <Image source={art.ice} resizeMode="contain" style={{width:size,height:size}}/>;
 if(part==='locker')return <LockerSprite size={size}/>;
 return <Svg width={size} height={size} viewBox="0 0 70 70">
  {part==='jig'?<G transform="rotate(23 35 35)"><Path d="m33 7 9 14-6 24-10-13Z" fill="#e38a75" stroke="#595354" strokeWidth={2}/><Circle cx={34} cy={16} r={2} fill="#fff4c9"/><Path d="m33 43 0 14q-9 2-11-6m11 5q8 4 11-7" stroke="#39595b" fill="none" strokeWidth={2}/></G>
  :<G fill="none" stroke="#475f60" strokeWidth={3}><Ellipse cx={31} cy={30} rx={18} ry={19}/><Ellipse cx={30} cy={30} rx={13} ry={15}/><Path d="m43 42 5 5v10q10 9 12-4l-4 3"/><Circle cx={47} cy={45} r={3} fill="#e4b061"/></G>}
 </Svg>;
}
// The boat-yard painting is 1024 × 1536. The skiff floats in the water beside the shed, so the
// stage is laid out in painting pixels and mapped onto the screen the way `cover` would.
const yard={w:1024,h:1536,art:require('../assets/menus/boat-yard.jpg')};
/** Where the boat box sits in the painting, and the deck edge the controls start below. */
const mooring={left:85,top:381,width:660,deck:700};
// Everything on the skiff is drawn in the skiff art's own pixels (760 × 318, stern on the left),
// inside a box padded for the outboard and the lantern. The whole box is mirrored on screen so the bow faces open water.
const box={x:-110,y:-50,w:880,h:380};
const viewBox=box.x+' '+box.y+' '+box.w+' '+box.h;
const waterline=262;
const water='M-110 -50H770V110L760 110 680 150 620 185 560 210 500 229 440 243 360 256 260 265 160 268 60 264 0 262-110 262Z';
// The near side of the hull, from the gunwale down. Drawn again over anything stowed inside the boat.
const nearSide='M0 330V65H75L80 150 100 194 200 188 300 179 400 170 500 156 560 140 600 124 650 98 700 62 740 25 770 0V330Z';
const foam='M-104 268Q-60 262 0 266L60 268 160 272 260 269 360 260 440 247 500 233 560 214 620 189 660 168';
const shadow=foam+'L660 186 560 232 440 262 260 284 60 282-104 282Z';
/** Boat-unit positions of what can be fitted on board. */
const berths={
 motor:{x:-107,y:-40,w:252,h:325},
 cooler:{x:170,y:115,w:120,h:93},
 /** Two chests side by side once the cooler is upgraded. */
 coolers:{x:160,y:100,w:190,h:117},
 locker:{x:82,y:147,w:80,h:58},
 lantern:{x:713,y:-22,w:26,h:38},
};
type Berth={x:number;y:number;w:number;h:number};
const onBoard=(part:Part):part is 'motor'|'cooler'|'locker'=>part==='motor'||part==='cooler'||part==='locker';
const label:Record<Part,string>={motor:'Outboard',reel:'Reel',cooler:'Cooler',locker:'Locker',ice:'Ice display',jig:'Squid jig',leader:'Leader',offshore:'Rod'};
const native=Platform.OS!=='web';
const tunable=(part:Part):part is Tunable=>(tunables as Part[]).includes(part);
/** Three pips for a part's level, filled up to the level reached. */
function Pips({level,size=6}:{level:number;size?:number}){
 return <View style={{flexDirection:'row',gap:size/2}}>{[1,2,3].map(i=><View key={i} style={{width:size,height:size,borderRadius:size/2,borderWidth:1.5,borderColor:paint.red,backgroundColor:i<=level?paint.red:'transparent'}}/>)}</View>;
}

export function BoatBench({s,store,cue,onPurchase,paying}:{s:Save;store:LockerStore;cue:(key:Cue)=>void;onPurchase:(payment:BoatPayment)=>void;paying?:Gear}){
 const [part,select]=useState<Part>(()=>fittings.find(k=>k!=='locker'&&!s.gear.includes(k))??'motor');
 const motion=useContext(HarborMotionEnabled);
 const mount=useRef<React.ComponentRef<typeof View>>(null);
 const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
 const [installing,setInstalling]=useState<Gear>();
 const [frame,setFrame]=useState({w:0,h:0});
 const seat=useRef(new Animated.Value(0)).current;
 const bob=useRef(new Animated.Value(0)).current;
 useLayoutEffect(()=>{
   if(!installing || paying) return;
   if(!motion){setInstalling(undefined);return;}
   const animation=Animated.timing(seat,{toValue:1,duration:520,easing:Easing.linear,
     useNativeDriver:native,isInteraction:false});
   animation.start(({finished})=>{
     if(finished){cue('knock');setInstalling(undefined);}
   });
   return ()=>animation.stop();
 },[installing,paying,motion,seat,cue]);
 // The moored skiff rides a slow swell.
 useLayoutEffect(()=>{
   if(!motion){bob.setValue(0);return;}
   const swell=Animated.loop(Animated.sequence([
     Animated.timing(bob,{toValue:1,duration:1700,easing:Easing.inOut(Easing.sin),useNativeDriver:native,isInteraction:false}),
     Animated.timing(bob,{toValue:0,duration:1700,easing:Easing.inOut(Easing.sin),useNativeDriver:native,isInteraction:false}),
   ]));
   swell.start();
   return ()=>swell.stop();
 },[motion,bob]);

 function purchase(gear:Gear,upgrade=false,topUp=false){
   let price=0;
   const after=transact(before=>{
     const next=upgrade&&tunable(gear)?tune(before,gear,topUp):buy(before,gear);
     price=before.coins-next.coins;
     return next;
   });
   if(price<=0) return;
   cue(upgrade?'fanfare':'coin');
   if(!motion) return;
   scroll.current?.scrollTo({y:0,animated:false});
   seat.setValue(0);
   setInstalling(gear);
   onPurchase({part:gear,mount,from:after.coins+price,to:after.coins});
 }
 const owns=(k:Part)=>k==='locker'?store.owned||store.preview:s.gear.includes(k);
 /** A fitting that drops into place when bought. The selected one is where the coins fly. */
 function fitting(gear:Part,style:ViewStyle,artwork:React.ReactNode,anchor:boolean){
   const seating=gear!=='locker' && installing===gear && !paying;
   const preview=!owns(gear) || paying===gear;
   return <View key={gear} ref={anchor?mount:undefined} collapsable={false} testID={'skiff-fitting-'+gear} style={style}>
     <Animated.View style={seating?{opacity:seat.interpolate({inputRange:[0,0.45,1],outputRange:[0.4,1,1]}),transform:[
       {translateY:seat.interpolate({inputRange:[0,0.55,0.77,1],outputRange:[-31,2,-2,0]})},
       {rotate:seat.interpolate({inputRange:[0,0.55,1],outputRange:['-9deg','2deg','0deg']})},
     ]}:{opacity:preview?0.62:1}}>{artwork}</Animated.View>
     {seating && <Animated.View pointerEvents="none" testID="fitting-seat-flash" style={[StyleSheet.absoluteFill,{
       borderColor:paint.cream,borderWidth:2,borderRadius:48,
       opacity:seat.interpolate({inputRange:[0,0.48,0.56,1],outputRange:[0,0,1,0]}),
       transform:[{scale:seat.interpolate({inputRange:[0,0.55,1],outputRange:[0.65,0.65,1.25]})}],
     }]}/>}
   </View>;
 }
 const installed=owns(part);
 const shown=(k:'motor'|'cooler'|'locker')=>part===k||owns(k);

 // Cover-fit the painting into the screen and find the boat box on it.
 const scale=frame.w?Math.max(frame.w/yard.w,frame.h/yard.h):0;
 const ox=(frame.w-yard.w*scale)/2, oy=(frame.h-yard.h*scale)/2;
 const bw=mooring.width*scale, k=bw/box.w, bh=box.h*k;
 const at=(b:Berth):ViewStyle=>({position:'absolute',left:(b.x-box.x)*k,top:(b.y-box.y)*k,width:b.w*k,height:b.h*k});
 const deck=Math.max(118,oy+mooring.deck*scale);
 const stowed=(['cooler','locker'] as const).filter(shown);
 const coolerLevel=Math.max(1,gearLevel(s,'cooler'));
 const chest=coolerLevel>1?berths.coolers:berths.cooler;
 const rods=owns('reel')||owns('offshore');

 const lockOf=(k:Part)=>k==='locker'?undefined:gearLock(s,k);
 const tile=(t:Part)=>{const chosen=part===t,locked=!!lockOf(t);
  return <Pressable disabled={!!installing} accessibilityRole="button" accessibilityLabel={'Inspect '+name(t)+(owns(t)?', installed':locked?', locked':'')} accessibilityState={{selected:chosen,disabled:!!installing}} key={t} onPress={()=>select(t)}
   style={({pressed})=>[styles.tile,chosen&&styles.chosen,locked&&!chosen&&{opacity:.55},pressed&&{opacity:.8}]}>
   <PartArt part={t} size={tunable(t)&&owns(t)?28:34} level={tunable(t)?Math.max(1,gearLevel(s,t)):1}/>
   <Text numberOfLines={1} style={[menu.lettering,styles.tileLabel]}>{label[t]}</Text>
   {tunable(t)&&owns(t)&&<Pips level={gearLevel(s,t)} size={5}/>}
   {locked&&<View style={[styles.tick,{backgroundColor:paint.red}]}><Svg width={10} height={10} viewBox="0 0 10 10"><Rect x={2.5} y={4.5} width={5} height={4} rx={.8} fill={paint.cream}/><Path d="M3.6 4.6V3.4a1.4 1.4 0 0 1 2.8 0v1.2" stroke={paint.cream} strokeWidth={1.2} fill="none"/></Svg></View>}
   {owns(t)&&<View style={styles.tick}><Svg width={10} height={10} viewBox="0 0 10 10"><Path d="m2 5 2 2 4-5" stroke={paint.cream} strokeWidth={2} fill="none" strokeLinecap="round"/></Svg></View>}
  </Pressable>;};

 return <View style={{flex:1,backgroundColor:'#c7a069',overflow:'hidden'}} onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;if(w!==frame.w||h!==frame.h)setFrame({w,h});}}>
 {/* The painting is cover-sized and wider than the screen, so it gets its own clipped layer: otherwise the
     browser scrolls the whole bench sideways to bring a tapped tile into view. */}
 {scale>0&&<View style={[StyleSheet.absoluteFill,{overflow:'hidden'}]}>
  <Image accessible={false} source={yard.art} style={{position:'absolute',left:ox,top:oy,width:yard.w*scale,height:yard.h*scale}}/>
  <Animated.View accessibilityLabel={name(part)+' fitting preview'} style={{position:'absolute',left:ox+mooring.left*scale,top:oy+mooring.top*scale,width:bw,height:bh,
    transform:[{translateY:bob.interpolate({inputRange:[0,1],outputRange:[-1.2,1.2]})},{scaleX:-1}]}}>
   {/* The hull, cut off at the waterline, with its shadow in the water and a line of foam. */}
   <Svg pointerEvents="none" width={bw} height={bh} viewBox={viewBox} style={StyleSheet.absoluteFill}>
    <Defs><ClipPath id="bench-water"><Path d={water}/></ClipPath></Defs>
    <Path d={shadow} fill="#06414a" opacity={0.3}/>
    <SvgImage href={art.skiff} x={0} y={0} width={760} height={318} clipPath="url(#bench-water)"/>
    <Path d={foam} stroke="#eafaf4" strokeWidth={3} strokeDasharray="26 18 10 30" strokeLinecap="round" fill="none" opacity={0.55}/>
   </Svg>
   {/* Gear stowed in the boat, then the near side of the hull over it so it sits inside. */}
   {/* Rods stand in holders amidships, their butts inside the hull. */}
   {rods&&<Svg pointerEvents="none" width={bw} height={bh} viewBox={viewBox} style={StyleSheet.absoluteFill}>
    {owns('reel')&&<Rod x={335} lean={-24} rod={1} reel={gearLevel(s,'reel')}/>}
    {owns('offshore')&&<Rod x={425} lean={-16} rod={gearLevel(s,'offshore')}/>}
   </Svg>}
   {stowed.map(t=>fitting(t,at(t==='cooler'?chest:berths[t]),t==='cooler'
     ?<Image source={shownArt('cooler',coolerLevel)} resizeMode="contain" style={{width:chest.w*k,height:chest.h*k}}/>
     :<LockerSprite size={berths.locker.w*k}/>,part===t))}
   {(stowed.length>0||rods)&&<Svg pointerEvents="none" width={bw} height={bh} viewBox={viewBox} style={StyleSheet.absoluteFill}>
    <Defs><ClipPath id="bench-near"><Path d={nearSide}/></ClipPath><ClipPath id="bench-near-water"><Path d={water}/></ClipPath></Defs>
    <G clipPath="url(#bench-near-water)"><SvgImage href={art.skiff} x={0} y={0} width={760} height={318} clipPath="url(#bench-near)"/></G>
   </Svg>}
   {/* The outboard clamps over the transom; its leg goes under at the waterline. */}
   {shown('motor')&&<View pointerEvents="none" style={{position:'absolute',left:0,top:0,width:bw,height:(waterline-box.y)*k,overflow:'hidden'}}>
    {fitting('motor',at(berths.motor),<Image source={shownArt('motor',gearLevel(s,'motor'))} resizeMode="contain" style={{width:berths.motor.w*k,height:berths.motor.h*k}}/>,part==='motor')}
   </View>}
   {s.pilings?.lantern&&<View style={at(berths.lantern)}><Svg width="100%" height="100%" viewBox="0 0 19 28"><Path d="m4 8 2-5h7l2 5-1 13H5Z" fill="#f9bd58" stroke="#544d39" strokeWidth={2}/><Path d="M3 9h13M3 22h13M8 10v10" stroke="#64543b" strokeWidth={2}/></Svg></View>}
  </Animated.View>
 </View>}
 <View pointerEvents="none" style={{position:'absolute',top:12,left:0,right:0,alignItems:'center'}}><Sign icon="reel">Boat Bench</Sign></View>
 <ScrollView ref={scroll} scrollEnabled={!installing} contentContainerStyle={{paddingHorizontal:12,paddingTop:deck,paddingBottom:14,gap:8}}>
  <View style={styles.rack}>{[...fittings,...tackle].map(tile)}</View>
  <View style={[menu.paper,{gap:9}]}>
   <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
    {onBoard(part)?<View style={styles.cardArt}><PartArt part={part} size={50} level={tunable(part)?Math.max(1,gearLevel(s,part)):1}/></View>
     :fitting(part,styles.cardArt,<PartArt part={part} size={50} level={tunable(part)?Math.max(1,gearLevel(s,part)):1}/>,true)}
    <View style={{flex:1,gap:2}}>
     <Text style={[menu.lettering,{fontSize:22}]}>{name(part)}</Text>
     <Text style={[menu.note,{fontSize:15}]}>{part==='cooler'&&installed?'Carries '+capacity(s)+' fish per trip':payoff[part]}</Text>
     {!!lockOf(part)&&<Text style={[menu.note,{color:paint.red}]}>{'Locked · '+lockOf(part)}</Text>}
     {tunable(part)&&installed&&<View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:2}}><Pips level={gearLevel(s,part)}/><Text style={menu.note}>{'Level '+gearLevel(s,part)+' of 3'}</Text></View>}
    </View>
   </View>
   {tunable(part)&&installed?<Upgrade s={s} part={part} busy={!!installing||!!paying} paying={paying===part} onUpgrade={topUp=>purchase(part,true,topUp)}/>
   :part!=='locker'&&<MarketButton disabled={installed||!!lockOf(part)||s.coins<upgrades[part].cost} onPress={()=>purchase(part)}>
    {paying===part?'Paying · '+upgrades[part].cost+' coins':installing===part?'Fitting '+name(part):installed?'Installed':lockOf(part)?'Locked · '+upgrades[part].cost+' coins':s.coins<upgrades[part].cost?'Costs '+upgrades[part].cost+' · you have '+s.coins:'Install · '+upgrades[part].cost+' coins'}</MarketButton>}
  </View>
  {part==='locker'&&<DeckLocker store={store} gear={s}/>}
  <Pennants s={s} busy={!!installing} onBuy={()=>cue('coin')}/>
 </ScrollView></View>;
}

/**
 * A rod standing in a gunwale holder, in skiff-art units, with its butt hidden inside the hull.
 * `rod` picks the rod art by level (the everyday rod uses level 1); `reel` clamps that reel level onto it.
 */
function Rod({x,lean,rod,reel}:{x:number;lean:number;rod:number;reel?:number}){
 const length=280, width=length*rodArt.w/rodArt.h, reelSize=92;
 return <G transform={`translate(${x} 205) rotate(${lean})`}>
  <SvgImage href={shownArt('offshore',rod)} x={-width*rodArt.cx/rodArt.w} y={-length-12} width={width} height={length}/>
  {/* The reel hangs off the side of the rod above the grip, its foot turned to clamp onto the blank. */}
  {!!reel&&<G transform="translate(5 -112) rotate(-90)">
   <SvgImage href={shownArt('reel',reel)} x={-reelSize*reelFoot.x/reelFoot.size} y={-reelSize*reelFoot.y/reelFoot.size} width={reelSize} height={reelSize}/>
  </G>}
 </G>;
}

/** The next level for a bought part: what it does, the coins and tray fish it takes, and the button. */
function Upgrade({s,part,busy,paying,onUpgrade}:{s:Save;part:Tunable;busy:boolean;paying:boolean;onUpgrade:(topUp:boolean)=>void}){
 const tier=nextTune(s,part), level=gearLevel(s,part);
 const [armed,setArmed]=useState(false);
 if(!tier)return <Text style={[menu.note,{textAlign:'center',fontWeight:'700'}]}>Fully upgraded</Text>;
 const picks=tunePicks(s,part), ready=canTune(s,part);
 const short=tier.fish.find(([,n],i)=>picks[i].length<n), extra=tuneTopUp(s,part);
 return <View style={{gap:6,borderTopWidth:1,borderColor:'#d9bf8c',paddingTop:8}}>
  <Text style={[menu.lettering,{fontSize:16,fontStyle:'normal'}]}>{'Level '+(level+1)+' · '+tier.effect}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:10}}>
   <Text style={[menu.note,{fontWeight:'700',color:s.coins<tier.coins?paint.red:paint.deep}]}>{tier.coins+' coins'}</Text>
   {tier.fish.map(([k,n],i)=><View key={k} style={{flexDirection:'row',alignItems:'center',gap:3}}>
    <Image source={art[k]} resizeMode="contain" style={{width:36,height:22}}/>
    <Text style={[menu.note,{fontWeight:'700',color:picks[i].length<n?paint.red:paint.deep}]}>{Math.min(n,picks[i].length)+'/'+n+' '+fish[k].name.toLowerCase()}</Text>
   </View>)}
  </View>
  <MarketButton disabled={!ready||busy} onPress={()=>onUpgrade(false)}>
   {paying?'Paying · '+tier.coins+' coins':ready?'Upgrade · '+tier.coins+' coins':s.coins<tier.coins?'Costs '+tier.coins+' · you have '+s.coins:short?'Bring '+fish[short[0]].name.toLowerCase()+' to the stall tray':'Dock to upgrade'}
  </MarketButton>
  {!!extra&&<>
   <MarketButton disabled={!canTune(s,part,true)||busy} onPress={()=>{if(!armed){setArmed(true);return;}setArmed(false);onUpgrade(true);}}>
    {!canTune(s,part,true)?'Fish market · '+(tier.coins+extra)+' coins · you have '+s.coins:armed?'Tap again to pay '+(tier.coins+extra)+' coins':'Buy missing fish · '+(tier.coins+extra)+' coins'}
   </MarketButton>
   <Text style={[menu.note,{textAlign:'center'}]}>The fish market sells fish you have caught before at three times their value.</Text>
  </>}
 </View>;
}

/** Cosmetic pennants for the bow: pick a swatch, buy it once, fly any owned one. */
function Pennants({s,busy,onBuy}:{s:Save;busy:boolean;onBuy:()=>void}){
 const [pick,setPick]=useState<Pennant>(flying(s)??'harbor');
 const style=pennants[pick], own=ownsPennant(s,pick), up=flying(s)===pick;
 return <View style={[menu.paper,{gap:8}]}>
  <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'}}>
   <Text style={[menu.lettering,{fontSize:20}]}>Pennants</Text>
   <Text style={menu.note}>For looks only</Text>
  </View>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
   {pennantIds.map(p=><Pressable key={p} accessibilityRole="button" accessibilityLabel={pennants[p].name+(flying(s)===p?', flying':ownsPennant(s,p)?', owned':', '+pennants[p].cost+' coins')}
    accessibilityState={{selected:p===pick}} onPress={()=>setPick(p)} style={({pressed})=>[styles.swatch,p===pick&&styles.chosen,pressed&&{opacity:.8}]}>
    <PennantSwatch id={p} size={38}/>
    {flying(s)===p&&<View style={styles.tick}><Svg width={10} height={10} viewBox="0 0 10 10"><Path d="m2 5 2 2 4-5" stroke={paint.cream} strokeWidth={2} fill="none" strokeLinecap="round"/></Svg></View>}
   </Pressable>)}
  </View>
  <Text style={[menu.note,{fontSize:15}]}>{style.name+(up?' · flying from your bow':own?' · in your locker':' · '+style.cost+' coins')}</Text>
  {up?<MarketButton minor disabled={busy} onPress={()=>transact(x=>flyPennant(x,null))}>Lower the pennant</MarketButton>
  :own?<MarketButton disabled={busy} onPress={()=>transact(x=>flyPennant(x,pick))}>{'Fly the '+style.name.toLowerCase()}</MarketButton>
  :<MarketButton disabled={busy||s.coins<style.cost} onPress={()=>{let paid=false;transact(x=>{const n=buyPennant(x,pick);paid=n!==x;return n;});if(paid)onBuy();}}>
   {s.coins<style.cost?'Costs '+style.cost+' · you have '+s.coins:'Buy and fly · '+style.cost+' coins'}</MarketButton>}
 </View>;
}

const styles=StyleSheet.create({
 swatch:{width:56,height:44,borderRadius:9,borderWidth:1,borderColor:'#6e4a30',backgroundColor:'#e9d2a4',alignItems:'center',justifyContent:'center'},
 rack:{flexDirection:'row',flexWrap:'wrap',gap:6,padding:6,borderRadius:12,backgroundColor:'#8f6343',borderWidth:1,borderColor:'#6e4a30',borderBottomWidth:4},
 tile:{flexBasis:'22%',flexGrow:1,height:66,borderRadius:9,borderWidth:1,borderColor:'#6e4a30',backgroundColor:'#b58152',alignItems:'center',justifyContent:'center',gap:1},
 chosen:{borderWidth:3,borderColor:'#fff0bf',backgroundColor:'#daaa70'},
 tileLabel:{fontSize:12,color:'#302e24',fontStyle:'normal'},
 tick:{position:'absolute',top:4,right:4,width:16,height:16,borderRadius:8,backgroundColor:paint.teal,alignItems:'center',justifyContent:'center'},
 cardArt:{width:64,height:64,borderRadius:32,backgroundColor:'#efd9ad',alignItems:'center',justifyContent:'center'},
});
