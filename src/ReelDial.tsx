import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { C, serif } from './ui';

// The fight control: a big reel you hold to wind. The ring around it is line tension,
// the line wound on the spool shows how close the fish is, and the whole reel kicks when the fish runs.
const SIZE = 132, R = 58, SPAN = 270, START = 135;
const danger = 76, caution = 50;

const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: SIZE / 2 + r * Math.cos(a), y: SIZE / 2 + r * Math.sin(a) };
};
/** An arc along the gauge from one percentage to another. */
function arc(from: number, to: number, r = R) {
  const a = START + (SPAN * from) / 100, b = START + (SPAN * Math.max(from + 0.01, to)) / 100;
  const p = polar(a, r), q = polar(b, r);
  return `M${p.x} ${p.y}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${q.x} ${q.y}`;
}
export const tensionColor = (t: number) => (t > danger ? '#d9583f' : t > caution ? '#e8a945' : '#3f9c80');

export function ReelDial({ tension, wound, meters, held, alert, label, hint, motion, onDown, onUp, onToggle }: {
  /** Line tension, 0 to 100. */
  tension: number;
  /** How much line is back on the spool, 0 (fish far out) to 1 (fish at the boat). */
  wound: number;
  meters: number;
  held: boolean;
  /** The fish is about to run or running. */
  alert: boolean;
  label: string;
  hint: string;
  motion: boolean;
  onDown: () => void;
  onUp: () => void;
  onToggle: () => void;
}) {
  const native = Platform.OS !== 'web';
  // The handle spins while the reel is held.
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!held || !motion) return;
    turn.setValue(0);
    const spin = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 520, easing: Easing.linear, useNativeDriver: native }));
    spin.start();
    return () => spin.stop();
  }, [held, motion, turn, native]);
  // The reel kicks while the fish runs.
  const kick = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!alert || !motion) { kick.setValue(0); return; }
    const shake = Animated.loop(Animated.sequence([
      Animated.timing(kick, { toValue: 1, duration: 45, useNativeDriver: native }),
      Animated.timing(kick, { toValue: -1, duration: 90, useNativeDriver: native }),
      Animated.timing(kick, { toValue: 0, duration: 45, useNativeDriver: native }),
    ]));
    shake.start();
    return () => shake.stop();
  }, [alert, motion, kick, native]);

  const color = tensionColor(tension);
  const spool = 15 + 14 * Math.max(0, Math.min(1, wound));
  const needle = polar(START + (SPAN * tension) / 100, R);
  return <View style={styles.row}>
    <View
      testID="reel-control"
      accessible
      accessibilityRole="button"
      accessibilityLabel={'Hold to reel. ' + label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={onToggle}
      onStartShouldSetResponder={() => true}
      onResponderGrant={onDown}
      onResponderRelease={onUp}
      onResponderTerminate={onUp}
      style={styles.dialHit}
    >
      <Animated.View style={{ width: SIZE, height: SIZE, transform: [
        { translateX: kick.interpolate({ inputRange: [-1, 1], outputRange: [-3, 3] }) },
        { rotate: kick.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] }) },
        { scale: held ? 0.96 : 1 },
      ] }}>
        <Svg width={SIZE} height={SIZE}>
          {/* Tension gauge: track, caution and danger zones, the live arc and its needle. */}
          <Path d={arc(0, 100)} stroke="#e2dcc6" strokeWidth={12} strokeLinecap="round" fill="none" />
          <Path d={arc(caution, danger)} stroke="#f0d49a" strokeWidth={12} fill="none" />
          <Path d={arc(danger, 100)} stroke={alert ? '#f2a08f' : '#ecbcae'} strokeWidth={12} strokeLinecap="round" fill="none" />
          {tension > 0 && <Path d={arc(0, tension)} stroke={color} strokeWidth={8} strokeLinecap="round" fill="none" />}
          <Circle cx={needle.x} cy={needle.y} r={7} fill="#fffaf0" stroke={color} strokeWidth={3} />
          {/* The reel body. */}
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={44} fill={alert ? '#8a3b2c' : C.navy} />
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={40} fill="#c79a4c" stroke="#7a5a2a" strokeWidth={2} />
          {/* Line wound back on the spool grows as the fish comes in. */}
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={spool} fill="#f3ead2" stroke="#d9c9a2" strokeWidth={1.5} />
          {[0.45, 0.7, 0.9].map((f) => f * spool > 13 && <Circle key={f} cx={SIZE / 2} cy={SIZE / 2} r={f * spool} fill="none" stroke="#d6c39a" strokeWidth={0.8} />)}
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={9} fill="#7a5a2a" />
        </Svg>
        {/* The handle, on its own layer so it can spin. */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [
          { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ] }]}>
          <Svg width={SIZE} height={SIZE}>
            <G>
              <Path d={`M${SIZE / 2} ${SIZE / 2}L${SIZE / 2} ${SIZE / 2 - 31}`} stroke="#4b3517" strokeWidth={7} strokeLinecap="round" />
              <Circle cx={SIZE / 2} cy={SIZE / 2 - 31} r={8} fill="#f6ecd2" stroke="#4b3517" strokeWidth={2.5} />
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={5} fill="#f6ecd2" />
            </G>
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
    <View style={styles.readout}>
      <Text style={[styles.hint, alert && { color: C.coral }]}>{hint}</Text>
      <View
        testID="line-tension"
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Line tension"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={tension}
        style={styles.stat}
      >
        <Text style={styles.statLabel}>TENSION</Text>
        <Text style={[styles.statValue, { color: color }]}>{tension + '%'}</Text>
      </View>
      <View style={styles.stat}>
        <Text style={styles.statLabel}>LINE OUT</Text>
        <Text style={styles.statValue}>{meters + ' m'}</Text>
      </View>
      <Text style={[styles.label, held && { color: C.teal }]}>{label}</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dialHit: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  readout: { flex: 1, gap: 5 },
  hint: { ...serif, fontSize: 18, fontWeight: 'bold', lineHeight: 22 },
  stat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  statLabel: { fontSize: 10, fontWeight: '800', color: C.muted, letterSpacing: 1.4 },
  statValue: { fontSize: 17, fontWeight: '800', color: C.ink },
  label: { fontSize: 12, fontWeight: '700', color: C.muted },
});
