import React, { useContext, useLayoutEffect, useRef, useState } from 'react';
import { HarborMotionEnabled } from './HarborMotion';
import { BalanceAmount, type Payout } from './HarborPayout';
import {Animated,Easing,Platform,Image,Pressable,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import Svg,{Circle,Ellipse,G,Path,Rect} from 'react-native-svg';
import {Icon,serif, type IconName} from './ui';

export const paint={teal:'#095458',deep:'#063f42',cream:'#ffebc8',edge:'#c39966',red:'#aa4630',ice:'#9bc7c3'};
export type HarborScreen='stall'|'boat'|'shed'|'log'|'captain'|'settings'|'bay'|'voyage'|'shop';
export const menu=StyleSheet.create({
 paper:{backgroundColor:paint.cream,borderWidth:1,borderColor:paint.edge,borderRadius:9,padding:12,gap:6},
 lettering:{...serif,color:paint.deep,fontStyle:'italic',fontWeight:'bold'},
 note:{color:paint.deep,fontSize:14,lineHeight:19},
});
export function HarborHeader({coins,settings,shop,coinAnchor,payout}:{coins:number;settings:()=>void;shop:()=>void;coinAnchor:React.RefObject<React.ComponentRef<typeof View>|null>;payout?:Payout}){
 return <View style={bars.header}>
   <View accessible accessibilityRole="image" accessibilityLabel="Skiffbound" style={bars.brand}>
     <Image accessible={false} source={require('../assets/brand/logo-mark.png')} resizeMode="contain" style={{width:30,height:30}}/>
     <Image accessible={false} source={require('../assets/brand/logo-wordmark.png')} resizeMode="contain" style={{width:124,height:30,flexShrink:1}}/>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel={coins+' coins. Open the shop'} onPress={shop} style={({pressed})=>[bars.balance,pressed&&{opacity:.85}]}>
     <View ref={coinAnchor} collapsable={false}><Svg width={20} height={21} viewBox="0 0 22 22">{[11,8,5].map(y=><G key={y}><Rect x={2} y={y} width={18} height={5} rx={2} fill="#e79b27"/><Ellipse cx={11} cy={y} rx={9} ry={3} fill="#ffd364" stroke="#ad761e"/></G>)}</Svg></View>
     <BalanceAmount coins={coins} payout={payout} style={bars.amount}/>
   </Pressable><View style={bars.divider}/>
   <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={settings}
     style={({pressed})=>[bars.settings,pressed && {backgroundColor:paint.ice}]}>
    <Svg width={24} height={24} viewBox="0 0 24 24"><Path fill={paint.teal} fillRule="evenodd" d="m10 1 4 0 .7 3 2 .9 2.8-1.2 2 3.4-2 2.2.2 2.5 2.3 1.8-1.4 3.7-3.1-.2-1.8 1.5-.4 3.2-4 .4-1-2.8-2.1-.8-2.7 1.4-2.4-3.2 1.8-2.4-.3-2.4L.8 10l1.4-3.8 3.2.2 1.8-1.5L7.8 2Zm2 6.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z"/></Svg>
   </Pressable></View>;
}
const tabGap=5;
// The Shop has its own tab so players find it; the Shed lives on the stall as a picture tile.
const links=[['stall','Stall','stall'],['boat','Boat','boat'],['shop','Shop','chart'],['log','Log','book'],['bay','Sail','boat']] as const;
export function HarborNav({screen,go}:{screen:HarborScreen;go:(v:HarborScreen)=>void}){
 const motion=useContext(HarborMotionEnabled);
 const active=links.findIndex(([key])=>key===(screen==='captain'?'log':screen));
 const [rowWidth,setRowWidth]=useState(0);
 const width=(rowWidth-tabGap*(links.length-1))/links.length;
 const position=useRef(new Animated.Value(Math.max(0,active))).current;
 const last=useRef(active);
 useLayoutEffect(()=>{
   const previous=last.current;
   last.current=active;
   if(active<0) return;
   if(!motion || previous<0 || previous===active){position.setValue(active);return;}
   const slide=Animated.timing(position,{toValue:active,duration:310,easing:Easing.inOut(Easing.cubic),
     useNativeDriver:Platform.OS!=='web',isInteraction:false});
   slide.start();
   return ()=>slide.stop();
 },[active,motion,position]);
 return <View style={bars.nav}><View onLayout={e=>setRowWidth(e.nativeEvent.layout.width)} style={bars.row}>
  {active>=0 && width>0 && <Animated.View pointerEvents="none" testID="harbor-tab-indicator" style={[bars.indicator,{
    width, transform:[{translateX:position.interpolate({inputRange:[0,1],outputRange:[0,width+tabGap]})}],
  }]}/>}
  {links.map(([key,label,icon],index)=>{const selected=active===index;const sail=key==='bay';
  return <Pressable key={key} accessibilityRole="button" accessibilityLabel={label} accessibilityState={sail?undefined:{selected}}
   onPress={()=>go(key)} style={({pressed})=>({flex:1,minWidth:0,minHeight:48,alignItems:'center',justifyContent:'center',
     backgroundColor:sail?'#edbd70':pressed?'#ebd3a8':'transparent',borderRadius:10,
     borderWidth:1,borderColor:sail?'#bc8945':'transparent',opacity:pressed?0.78:1})}>
    <Animated.View style={active<0 || sail ? undefined : {transform:[
      {translateY:position.interpolate({inputRange:[index-1,index,index+1],outputRange:[0,-2,0],extrapolate:'clamp'})},
    ]}}>
    {key==='bay'||key==='boat'?<Svg width={31} height={23} viewBox="0 0 40 27">
      <Path d={sail?'M2 17 18 17 31 8 37 8 38 16 31 22 9 23Z':'M2 14 10 15 35 11 38 10 33 19 26 22 9 22Z'} fill={paint.teal} stroke={paint.teal}/>
      <Path d="m9 17 20-2m-23 10q5 2 12 0t13 0" fill="none" stroke={'#608c88'} strokeWidth={2}/></Svg>
     :key==='stall'?<Svg width={30} height={23} viewBox="0 0 33 28"><Path d="M4 10h25v16H4Z" fill="#c99757" stroke="#204f4f"/><Path d="M7 13h18v8H7Z" fill="#225d60"/><Path d="m6 2 21 0 4 9H2Z" fill="#ffebbd"/><Path d="m6 2 4 0-2 9H2Zm9 0h5l1 9h-7Zm10 0h2l4 9h-6Z" fill="#c05f3b"/><Path d="M3 23h27v4H3Z" fill="#c48452" stroke="#42554c"/></Svg>
     :key==='shop'?<Svg width={28} height={24} viewBox="0 0 28 24">
      {[17,13,9].map(y=><G key={y}><Rect x={3} y={y} width={16} height={4.5} rx={2} fill="#e79b27" stroke="#8a5a14" strokeWidth={1}/><Ellipse cx={11} cy={y} rx={8} ry={2.6} fill="#ffd364" stroke="#8a5a14" strokeWidth={1}/></G>)}
      <Ellipse cx={21} cy={18.5} rx={5.5} ry={2.3} fill="#ffd364" stroke="#8a5a14" strokeWidth={1}/><Path d="M15.5 18.5v2.6q5.5 3 11 0v-2.6" fill="#e79b27" stroke="#8a5a14" strokeWidth={1}/></Svg>
     :<Icon name={icon} size={24} color={paint.teal}/>}</Animated.View>
    <Text numberOfLines={1} adjustsFontSizeToFit style={[menu.lettering,{fontStyle:'normal',fontSize:16}]}>{label}</Text>
  </Pressable>})}</View></View>;
}
const bars=StyleSheet.create({
 header:{marginHorizontal:5,minHeight:48,paddingLeft:10,paddingRight:3,gap:7,flexDirection:'row',
   alignItems:'center',borderRadius:15,backgroundColor:paint.cream,borderWidth:1,borderColor:paint.edge},
 brand:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:6},
 balance:{flexDirection:'row',maxWidth:'42%',alignItems:'center',justifyContent:'center',gap:5,minHeight:29,
   paddingHorizontal:10,backgroundColor:paint.teal,borderRadius:15},
 amount:{...menu.lettering,color:paint.cream,fontSize:17,fontStyle:'normal',fontVariant:['tabular-nums'],flexShrink:1},
 divider:{height:21,width:1,backgroundColor:paint.edge},
 settings:{width:44,height:44,borderRadius:12,alignItems:'center',justifyContent:'center'},
 nav:{marginHorizontal:5,padding:5,borderRadius:17,backgroundColor:paint.cream,borderWidth:1,borderColor:paint.edge},
 row:{flexDirection:'row',gap:tabGap},
 indicator:{position:'absolute',left:0,top:0,bottom:0,borderRadius:10,backgroundColor:paint.ice,
   borderColor:paint.teal,borderWidth:1,borderBottomWidth:3},
});
export function Sign({children,icon}:{children:string;icon:IconName}){
 return <View style={{alignSelf:'center',flexDirection:'row',alignItems:'center',gap:10,borderRadius:8,borderWidth:1,borderColor:'#b88b55',borderBottomWidth:4,backgroundColor:paint.cream,paddingHorizontal:12,paddingVertical:4}}>
 <Text style={{color:'#986e45'}}>•</Text><View style={{alignItems:'center'}}><Text accessibilityRole="header" style={[menu.lettering,{fontSize:29}]}>{children}</Text><View style={{height:3,width:'90%',backgroundColor:paint.red,borderRadius:6}}/></View>{icon==='hook'?<Svg width={44} height={25} viewBox="0 0 52 28">
   <Path d="M2 15Q14-1 39 12l11-9-2 12 2 10-11-8Q16 32 2 15Z" fill="#589a9e" stroke="#154f54" strokeWidth={2}/>
   <Path d="M4 16q16 7 35-1-16 13-35 1" fill="#f3dfad"/><Path d="m17 8 2 5m5-6 2 5m5-4 1 4" stroke="#18545a" strokeWidth={2}/><Circle cx={10} cy={13} r={2} fill="#154f54"/></Svg>
  :icon==='reel'?<Svg width={27} height={26} viewBox="0 0 28 28"><Path d="m4 24 17-17m-1-4q-2 3 1 5t5-2M4 4l21 21m-21-21 4 0-3 4Z" fill="none" stroke={paint.teal} strokeWidth={3} strokeLinecap="round"/></Svg>
  :<Icon name={icon} size={25}/>}<Text style={{color:'#986e45'}}>•</Text></View>;
}
export function MarketButton({children,onPress,minor=false,disabled=false}:{children:string;onPress:(event:import('react-native').GestureResponderEvent)=>void;minor?:boolean;disabled?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={children} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
 style={({pressed})=>({backgroundColor:disabled?'#625f55':minor?paint.cream:paint.teal,borderColor:minor?paint.edge:'#e6c895',borderWidth:2,borderRadius:16,minHeight:44,paddingVertical:7,paddingHorizontal:13,justifyContent:'center',alignItems:'center',opacity:pressed ? .85 : 1})}>
 <Text style={[menu.lettering,{color:minor&&!disabled?paint.deep:paint.cream,fontStyle:'normal',fontSize:18,textAlign:'center'}]}>{children}</Text></Pressable>;
}
export function HarborBackdrop({boat=false,source}:{boat?:boolean;source?:number}){
 return <Image accessible={false} source={source ?? (boat?require('../assets/menus/boat-yard.jpg'):require('../assets/menus/market.jpg'))} resizeMode="stretch" style={{position:'absolute',width:'100%',height:'100%'}}/>;
}
export function useHarborSize(){
 const {height,width}=useWindowDimensions();return {hero:Math.max(85,Math.min(180,height*.17)),width:Math.min(width,510)};
}
export function LockerSprite({size}:{size:number}){
 return <Svg width={size} height={size*.72} viewBox="0 0 56 40"><Path d="m3 10 10-8 38 2 3 9-4 23-42 1Z" fill="#264f55" stroke="#173d42" strokeWidth={2}/>
 <Path d="m4 10 10-6 35 2-7 8Z" fill="#5b9995"/><Path d="m5 12 38 3 10-6-1 7-9 5-38-3Z" fill="#dec092"/><Rect x={23} y={16} width={7} height={8} rx={1} fill="#dc9e43" stroke="#695032"/></Svg>;
}
