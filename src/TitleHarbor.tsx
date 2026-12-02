import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { paint } from './HarborMenu';

// Position the effects on the painting so they follow its crop on shorter phones.
export function TitleHarbor({ width, height, motion, ready }: {
  width: number; height: number; motion: boolean; ready: () => void;
}) {
  const scale = Math.max(width / 1290, height / 2796);
  const w = 1290 * scale, h = 2796 * scale;
  const flight = useRef(new Animated.Value(0)).current;
  const tide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!motion) return;
    const loop = (value: Animated.Value, duration: number) => Animated.loop(
      Animated.timing(value, { toValue: 1, duration, easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web', isInteraction: false }),
    );
    const birds = loop(flight, 15500);
    const water = loop(tide, 5200);
    birds.start();
    water.start();
    return () => {
      birds.stop();
      water.stop();
      flight.setValue(0);
      tide.setValue(0);
    };
  }, [motion, flight, tide]);

  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ position: 'absolute', width: w, height: h, left: (width - w) / 2, top: (height - h) / 2 }}>
    <Image accessible={false} source={require('../assets/title/dawn.jpg')} onLoadEnd={ready}
      resizeMode="stretch" style={styles.painting} />
    {motion && <>
      <Animated.View style={{ position: 'absolute', left: 0, top: h * 0.283, flexDirection: 'row',
        alignItems: 'flex-start', opacity: flight.interpolate({ inputRange: [0, 0.12, 0.83, 1], outputRange: [0, 0.9, 0.9, 0] }),
        transform: [
          { translateX: flight.interpolate({ inputRange: [0, 1], outputRange: [-42, w] }) },
          { translateY: flight.interpolate({ inputRange: [0, 0.32, 0.72, 1], outputRange: [2, -12, 3, -8] }) },
          { rotate: flight.interpolate({ inputRange: [0, 0.35, 0.68, 1], outputRange: ['-8deg', '4deg', '-4deg', '3deg'] }) },
        ] }}>
        <Image accessible={false} source={require('../assets/bay/baked/gull.png')} style={{width:15,height:8,marginTop:7}}/>
        <Image accessible={false} source={require('../assets/bay/baked/gull.png')} style={{width:22,height:12,marginLeft:9}}/>
      </Animated.View>
      <Animated.View style={{ position:'absolute', left:w * 0.67 - 19, top:h * 0.315 - 19,
        opacity:tide.interpolate({inputRange:[0,0.18,0.40,0.62,1],outputRange:[0.06,0.1,0.85,0.1,0.06]}) }}>
        <Svg width={38} height={38} viewBox="0 0 38 38">
          <Defs><RadialGradient id="lamp" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={paint.cream}/><Stop offset="32%" stopColor={paint.cream} stopOpacity={0.65}/>
            <Stop offset="100%" stopColor={paint.cream} stopOpacity={0}/>
          </RadialGradient></Defs>
          <Circle cx={19} cy={19} r={19} fill="url(#lamp)"/>
        </Svg>
      </Animated.View>
      {[[0.065,0.478],[0.51,0.498],[0.12,0.688]].map(([x,y], i) => (
        <Animated.View key={x} style={{ position:'absolute', left:w*x, top:h*y,
          opacity:tide.interpolate({inputRange:[0,0.27,0.55,0.8,1],
            outputRange: i === 1 ? [0.52,0.15,0,0.28,0.52] : [0,0.36,0.72,0.12,0]}),
          transform:[{translateX:tide.interpolate({inputRange:[0,0.55,1],outputRange:[0,5,0]})},
            {scaleX:tide.interpolate({inputRange:[0,0.55,1],outputRange:[0.86,1.16,0.86]})}] }}>
          <Svg width={i === 1 ? 43 : 56} height={12} viewBox="0 0 56 12">
            <Path fill={paint.cream} d="M1 4q6 1 16-1-5 3-16 1Zm20 0q8 .5 14-1-3 2.5-14 1Zm12 4q11 1 20-1-5 3-20 1ZM8 11l12-1-8 2Z"/>
          </Svg>
        </Animated.View>
      ))}
    </>}
  </View>;
}

const styles = StyleSheet.create({ painting: { width:'100%', height:'100%' } });
