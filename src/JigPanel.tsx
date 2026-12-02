import React, { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Jig } from './bell';
import { C } from './ui';

export function JigPanel({ jig, lower, lift }: { jig: Jig; lower: (down: boolean) => void; lift: (stroke: number) => void }) {
  const touch = useRef(0);
  const depthY = (m: number) => 7 + m * 1.65;
  const lureY = depthY(jig.depth), markY = depthY(jig.mark);
  const following = jig.response === 'following';
  const fishX = following ? 174 - Math.min(1,jig.rest/.85)*45 : jig.response === 'scattered' ? 225 : 190;
  const fishY = following ? markY + (lureY-markY)*Math.min(1,jig.rest/.85) : markY;
  const message = following ? 'Following! Hold still.' : jig.response === 'scattered' ? 'It backed off. Try a shorter lift.'
    : jig.depth > jig.mark + 4 ? 'Below the marks. Swipe up to raise the jig.'
    : jig.depth < jig.mark - 4 ? 'Lower the jig to the gold fish marks.'
    : 'Short upward stroke, then pause.';
  return <View style={{gap:6}}>
    <View style={styles.gauge}>
      <Text style={styles.readout}>Lure {Math.round(jig.depth)} m   ·   Marks {jig.mark} m</Text>
      <Svg width="100%" height={90} viewBox="0 0 280 96" preserveAspectRatio="none">
        {[10,20,30,40].map(d => <Path key={d} d={`M8 ${depthY(d)}h264`} stroke="#42636b" strokeWidth=".8" strokeDasharray="3 6"/>)}
        <Rect x="8" y={markY-6.6} width="264" height="13.2" fill="#d4af59" opacity=".13"/>
        <Path d={`M0 94 Q44 90 84 92T160 86 Q196 ${markY+14} 222 ${markY+13}T280 ${markY+9}V96H0Z`} fill="#355e61" stroke="#779284"/>
        <Path d={`M118 0V${lureY}`} stroke="#f3f2d3"/>
        <Path d={`M116 ${lureY}q2 9 6 0`} stroke="#f7aa61" strokeWidth="2.8" fill="none"/>
        <Path d="M0 0q7 -6 17 0l5 -4v8l-5 -3q-10 6 -17 -1Z" transform={`translate(${fishX} ${fishY})`} fill="#efd087"/>
        <Circle cx={fishX+4} cy={fishY} r="1.2" fill="#28464e"/>
      </Svg>
    </View>
    <Text style={styles.help}>{message}</Text>
    <View style={{flexDirection:'row', gap:7}}>
      <View accessible accessibilityRole="button" accessibilityLabel="Lower jig" testID="lower-jig"
        onStartShouldSetResponder={() => true} onResponderGrant={() => lower(true)}
        onResponderRelease={() => lower(false)} onResponderTerminate={() => lower(false)} style={styles.pad}>
        <Text style={styles.label}>Hold to lower ↓</Text>
      </View>
      <View accessible accessibilityRole="adjustable" accessibilityLabel="Lift jig" testID="lift-jig"
        accessibilityActions={[{name:'increment',label:'Short upward stroke'}]}
        onAccessibilityAction={() => lift(36)}
        onStartShouldSetResponder={() => true} onResponderGrant={e => {touch.current=e.nativeEvent.pageY;}}
        onResponderRelease={e => lift(touch.current-e.nativeEvent.pageY)} style={[styles.pad,{backgroundColor:C.teal}]}>
        <Text style={styles.label}>Swipe up ↑</Text>
      </View>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  gauge:{backgroundColor:'#163e4b',borderRadius:10,overflow:'hidden'},
  readout:{color:'#f3dc9c',fontWeight:'700',paddingHorizontal:10,paddingTop:5,fontSize:12},
  help:{color:C.ink,fontWeight:'600',fontSize:13},
  pad:{backgroundColor:C.navy,flex:1,minHeight:56,alignItems:'center',justifyContent:'center',borderRadius:11},
  label:{fontSize:14,fontWeight:'700',color:C.paper},
});
