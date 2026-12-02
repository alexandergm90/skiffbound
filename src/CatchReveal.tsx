import React, { useLayoutEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { art } from './art';
import type { Trip, Save } from './campaign';
import { fish, packFish, speciesFor } from './catalog';
import { menu, paint } from './HarborMenu';

type Landing = Extract<Trip['reveal'], { fish: unknown }>;

export function CatchReveal({ landing, log, motion, dismiss, children }: {
  landing: Landing; log: Save['log']; motion: boolean; dismiss: () => void; children: React.ReactNode;
}) {
  const { fish: caught, best, previousBest } = landing;
  const discovery = log[caught.species]?.count === 1;
  const name = caught.ribbon ? 'Ribbon · released' : caught.wreckGrouper ? 'Trophy wreck grouper' : fish[caught.species].name;
  const weight = caught.kg.toFixed(2) + ' kg';
  const progress = useRef(new Animated.Value(1)).current;
  useLayoutEffect(() => {
    if (!motion) { progress.setValue(1); return; }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1, duration: best ? 900 : 240, easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [motion, best, progress]);
  const curve = (inputRange: number[], outputRange: number[]) => progress.interpolate({ inputRange, outputRange, extrapolate:'clamp' });
  const entrance = { opacity:curve([0,0.22],[0,1]), transform:[{translateY:curve([0,0.32,1],[13,0,0])}] };
  if (!best) return <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.quick,entrance]}>
    <Image source={art[caught.species]} resizeMode="contain" style={{width:66,height:42}}/>
    <View style={{flexShrink:1}}><Text style={[menu.lettering,{fontSize:18}]}>{name}</Text>
      <Text style={menu.note}>{weight}</Text>{children}</View>
  </Animated.View>;

  const detail = discovery ? 'Catch Log · ' + Object.keys(log).length + ' of ' + speciesFor(packFish.some((k) => log[k])).length + ' species'
    : previousBest === undefined ? 'New weight record in your Catch Log'
    : 'Previous best ' + previousBest.toFixed(2) + ' kg  ·  +' + (caught.kg - previousBest).toFixed(2) + ' kg';
  return <Animated.View pointerEvents="box-none" style={[styles.card,entrance]}>
    <View pointerEvents="none" style={styles.water}>
      <Svg width="100%" height="100%" viewBox="0 0 320 124" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs><RadialGradient id="catch-light" cx="51%" cy="63%" r="72%">
          <Stop offset="0%" stopColor={discovery ? '#b8ddd0' : '#f6d59c'}/>
          <Stop offset="55%" stopColor={discovery ? '#539d98' : '#a48250'}/>
          <Stop offset="100%" stopColor={discovery ? paint.deep : '#5c4735'}/>
        </RadialGradient></Defs>
        <Rect width={320} height={124} fill="url(#catch-light)"/>
        <Path d="M0 91q22 5 39-1m-24 11q15 3 28-1m232-36q18 4 42-2m-33 11q9 2 21-1M48 41q10 2 21-1" stroke={paint.cream} opacity={0.48} fill="none" strokeLinecap="round"/>
        <Ellipse cx={160} cy={111} rx={77} ry={3} fill={paint.deep} opacity={0.22}/>
      </Svg>
      <Animated.View style={[styles.stamp,{transform:[
        {scale:curve([0,0.32,0.5,0.7],[0.89,0.89,1.07,1])},{rotate:'-2deg'},
      ]}]}><Text style={styles.stampText}>{discovery ? 'NEW SPECIES' : 'PERSONAL BEST'}</Text></Animated.View>
      <Animated.Image source={art[caught.species]} resizeMode="contain" style={[styles.specimen,{
        transform:[{translateY:curve([0,0.46,0.78,1],[64,-8,2,0])},
          {rotate:progress.interpolate({inputRange:[0,0.46,1],outputRange:['-14deg','5deg','0deg']})}],
      }]}/>
      {[-1,1].map(side=><Animated.View key={side} style={[styles.spray,{
        opacity:curve([0,0.12,0.28,0.78],[0,0,1,0]),
        transform:[{translateX:curve([0.12,0.78],[side*50,side*110])},
          {translateY:curve([0.12,0.45,0.78],[0,-24,3])},{scaleX:side}],
      }]}><Svg width={29} height={22} viewBox="0 0 29 22"><Path d="M2 19Q3 9 13 3 11 12 2 19Zm13-1q4-7 13-7-5 6-13 7Z" fill={paint.cream}/></Svg></Animated.View>)}
    </View>
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={styles.paper}>
      <View style={styles.line}><Text accessibilityRole="header" style={styles.name}>{name}</Text>
        <Text style={styles.weight}>{weight}</Text></View>
      <Text style={styles.detail}>{detail}</Text>{children}
    </View>
    <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Dismiss catch reveal" style={styles.close}>
      <Text style={styles.cross}>×</Text>
    </Pressable>
  </Animated.View>;
}

const styles=StyleSheet.create({
  quick:{flexDirection:'row',alignItems:'center',gap:10,maxWidth:'96%',paddingHorizontal:13,paddingVertical:7,
    backgroundColor:paint.cream,borderRadius:12,borderColor:paint.edge,borderWidth:1},
  card:{width:'94%',maxWidth:350,borderRadius:14,borderColor:paint.edge,borderWidth:2,backgroundColor:paint.cream,overflow:'hidden'},
  water:{height:123,alignItems:'center',justifyContent:'flex-end',overflow:'hidden',backgroundColor:paint.teal},
  stamp:{position:'absolute',top:8,left:10,backgroundColor:paint.cream,borderRadius:3,paddingHorizontal:8,paddingVertical:3},
  stampText:{color:paint.deep,fontWeight:'900',fontSize:11,letterSpacing:1.4},
  specimen:{width:'74%',height:83,marginBottom:9},spray:{position:'absolute',bottom:18},
  paper:{paddingHorizontal:13,paddingVertical:9,gap:3},
  line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},
  name:{...menu.lettering,fontSize:23,flexShrink:1},
  weight:{color:paint.cream,backgroundColor:paint.teal,borderRadius:10,overflow:'hidden',fontSize:15,fontWeight:'800',paddingHorizontal:9,paddingVertical:3},
  detail:{color:paint.deep,fontSize:13,fontWeight:'600'},
  close:{position:'absolute',right:0,top:0,width:44,height:44,alignItems:'center',justifyContent:'center'},
  cross:{fontSize:22,color:paint.cream,fontWeight:'700',textAlign:'center',width:27,lineHeight:27,borderRadius:14,overflow:'hidden',backgroundColor:paint.deep},
});
