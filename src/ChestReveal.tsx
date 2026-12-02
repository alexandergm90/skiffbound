import React, { useContext, useEffect, useRef } from 'react';
import { Animated, Easing, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { HarborMotionEnabled } from './HarborMotion';
import { MarketButton, menu, paint } from './HarborMenu';
import { FindIcon } from './FindIcon';
import { relics, type Salvage } from './seaFinds';
import { Icon } from './ui';

export type Chest = Salvage['chests'][number];
export type ChestReward = { coins: number; duplicate: boolean };
export const sealedChest = require('../assets/shed/crate-closed.png');
const openedChest = require('../assets/shed/crate-open.png');

export function ChestReveal({ chest, reward, open, close }: {
  chest: Chest; reward?: ChestReward; open: () => void; close: () => void;
}) {
  const motion = useContext(HarborMotionEnabled);
  const safe = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!reward) return;
    if (!motion) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 1150, easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [reward, motion, progress]);
  const between = (inputRange: number[], outputRange: number[]) =>
    progress.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const item = relics[chest.relic];
  return <Modal visible transparent animationType={motion ? 'fade' : 'none'} onRequestClose={close}>
    <View style={[styles.scrim, { paddingTop: safe.top + 12, paddingBottom: safe.bottom + 12 }]}>
      <ScrollView bounces={false} keyboardShouldPersistTaps="handled" style={styles.scroll}
        contentContainerStyle={styles.popup} accessibilityViewIsModal onAccessibilityEscape={close}>
        <Text style={[menu.lettering, styles.title]} accessibilityRole="header">Salvage counter</Text>
        <View style={styles.stage}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs><RadialGradient id="chest-light" cx="50%" cy="54%" r="66%">
              <Stop offset="0%" stopColor="#96b79b"/><Stop offset="63%" stopColor={paint.teal}/>
              <Stop offset="100%" stopColor={paint.deep}/>
            </RadialGradient></Defs>
            <Rect width="100%" height="100%" fill="url(#chest-light)"/>
          </Svg>
          <Animated.View pointerEvents="none" style={[styles.chest, { transform: [
            { rotate: progress.interpolate({ inputRange:[0,0.08,0.15,0.22,0.28,1], outputRange:['0deg','-5deg','4deg','-2deg','0deg','0deg'] }) },
          ] }]}>
            <Animated.Image resizeMode="contain" source={openedChest}
              style={[styles.art,{opacity:between([0.25,0.36],[0,1])}]}/>
            <Animated.Image resizeMode="contain" source={sealedChest}
              style={[styles.art,{opacity:between([0.25,0.36],[1,0])}]}/>
          </Animated.View>
          {reward && <>
            {[-66,-38,41,72].map((x,i)=><Animated.View key={x} pointerEvents="none" style={[styles.flyingCoin,{
              opacity:between([0.31,0.42,0.7,0.92],[0,1,1,0]),
              transform:[{translateX:between([0.31,0.9],[0,x])},
                {translateY:between([0.31,0.57,0.92],[0,i%2?-73:-50,5])}],
            }]}><Icon name="coin" size={18} color="#ffd364"/></Animated.View>)}
            <Animated.View pointerEvents="none" style={[styles.medallion,{
              opacity:between([0.35,0.55],[0,1]),
              transform:[{translateY:between([0.34,0.76,1],[69,-3,0])},{scale:between([0.34,0.75,1],[0.55,1.06,1])}],
            }]}><FindIcon size={57} item={chest.relic}/></Animated.View>
          </>}
          {!reward && <Pressable accessibilityRole="button" accessibilityLabel="Lift the brass latch" onPress={open}
            style={({pressed})=>[styles.latch,pressed && {opacity:0.8}]}>
            <Text style={styles.latchLabel}>Tap to lift the latch</Text>
          </Pressable>}
        </View>
        {reward ? <>
          <Animated.View accessibilityLiveRegion="polite" style={[styles.details, {
            opacity:between([0.43,0.82],[0,1]), transform:[{translateY:between([0.43,0.82],[8,0])}],
          }]}>
            <Text style={styles.category}>{reward.duplicate ? 'DUPLICATE CURIO' : 'PERMANENT CURIO'}</Text>
            <Text style={[menu.lettering, styles.relic]}>{item.name}</Text>
            <Text style={[menu.note, styles.description]}>{reward.duplicate
              ? 'Already in your collection. Its trade-in adds 10 coins to this haul.' : item.effect}</Text>
            <View style={styles.payout}><Icon name="coin" size={19} color={paint.cream}/>
              <Text style={styles.payoutText}>+{reward.coins} coins</Text></View>
          </Animated.View>
          <MarketButton onPress={close}>Back to stall</MarketButton>
        </> : <MarketButton minor onPress={close}>Leave sealed</MarketButton>}
      </ScrollView>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  scrim:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:20,backgroundColor:'rgba(4,37,38,0.77)'},
  scroll:{flexGrow:0,width:'100%',maxWidth:365,borderRadius:18,backgroundColor:paint.cream,borderWidth:2,borderColor:paint.edge},
  popup:{padding:12,gap:11},
  title:{fontSize:23,textAlign:'center'},
  stage:{height:215,alignItems:'center',backgroundColor:paint.deep,borderRadius:12,overflow:'hidden'},
  chest:{position:'absolute',width:164,height:110,bottom:25},
  art:{position:'absolute',width:'100%',height:'100%'},
  latch:{...StyleSheet.absoluteFill,alignItems:'center',justifyContent:'flex-end',paddingBottom:6},
  latchLabel:{color:paint.cream,fontSize:14,fontWeight:'700'},
  medallion:{position:'absolute',top:17,width:76,height:76,borderRadius:38,alignItems:'center',justifyContent:'center',
    backgroundColor:paint.cream,borderColor:paint.edge,borderWidth:3},
  flyingCoin:{position:'absolute',top:122},
  details:{alignItems:'center',gap:5,paddingHorizontal:8},
  category:{color:paint.red,fontSize:11,letterSpacing:1.2,fontWeight:'800'},
  relic:{fontSize:26,textAlign:'center'},
  description:{textAlign:'center'},
  payout:{marginTop:3,flexDirection:'row',gap:5,alignItems:'center',backgroundColor:paint.teal,borderRadius:16,paddingHorizontal:13,paddingVertical:4},
  payoutText:{color:paint.cream,fontSize:16,fontWeight:'bold'},
});
