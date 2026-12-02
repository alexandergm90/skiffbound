import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
export const C = {
  paper: '#fbf6ea',
  ink: '#173c48',
  muted: '#516868',
  rule: '#d9d1bf',
  teal: '#116969',
  pale: '#e3f0e8',
  coral: '#b74d39',
  gold: '#9b670f',
  navy: '#123e4b',
};
export const serif: TextStyle = { fontFamily: 'Georgia', color: C.ink };
export const u = StyleSheet.create({
  title: { ...serif, fontSize: 33, lineHeight: 39, fontWeight: 'bold' },
  sub: { ...serif, fontSize: 21, fontWeight: 'bold' },
  body: { fontSize: 14, color: C.ink, lineHeight: 20 },
  small: { fontSize: 12, color: C.muted, lineHeight: 17 },
  label: {
    fontSize: 10,
    fontWeight: '800',
    color: C.muted,
    letterSpacing: 1.45,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  spread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  card: {
    borderWidth: 1,
    borderColor: C.rule,
    borderRadius: 13,
    padding: 14,
    backgroundColor: '#fffcf3',
    gap: 8,
  },
  rule: { height: 1, backgroundColor: C.rule },
  section: { paddingHorizontal: 16, gap: 11 },
});
const paths = {
  shed:'M2 10l10-7 10 7M4 9v12h16V9M8 21V11h8v10M9 12l6 8m0-8-6 8',
  boat: 'M3 14l3 5h12l3-5H3z M8 14V9h7l3 5 M10 9V5h3',
  chart: 'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2z M8 3v15 M16 6v15',
  stall:
    'M3 9l2-5h14l2 5 M4 9v2q2 3 4 0 2 3 4 0 2 3 4 0 2 3 4 0V9z M5 13v7h14v-7 M8 20v-5h8v5',
  book: 'M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1z M12 6v14',
  coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M14.5 8.5q-5-2-5 1 0 1.5 2.5 2t2.5 2.5q0 3-5 1 M12 6.5v1.3m0 8.2v1.5',
  gear: 'M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M9 15v6',
  back: 'M14.5 5l-7 7 7 7',
  close: 'M6 6l12 12 M18 6L6 18',
  arrow: 'M4 12h15 M14 6l6 6-6 6',
  hook: 'M16 3v11a5 5 0 0 1-10 0v-3l3 3 M14 3a2 2 0 1 0 4 0 2 2 0 0 0-4 0z',
  lock: 'M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3',
  check: 'M3 12l6 6L21 5',
  reel: 'M3 19L19 3 M8 16a4 4 0 1 0 6-5 M16 7l4 3',
  sun: 'M12 5v-3 M12 22v-3 M5 12H2 M22 12h-3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
};
export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 21,
  color = C.ink,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Button({
  children,
  onPress,
  minor = false,
  disabled = false,
  icon,
  style,
  label,
}: {
  children: string;
  onPress: (event: import('react-native').GestureResponderEvent) => void;
  minor?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: ViewStyle;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? children}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: minor ? 44 : 49,
          paddingHorizontal: minor ? 11 : 17,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 7,
          borderRadius: 10,
          backgroundColor: minor ? '#f8f3e6' : C.navy,
          borderWidth: minor ? 1 : 0,
          borderColor: C.rule,
          opacity: disabled ? 0.48 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} color={minor ? C.ink : '#fff7e2'} size={18} />}
      <Text
        style={{
          fontSize: minor ? 13 : 16,
          fontWeight: '700',
          color: minor ? C.ink : '#fff9ec',
        }}
      >
        {children}
      </Text>
    </Pressable>
  );
}
export function Coin({ n }: { n: number }) {
  return (
    <View style={[u.row, { gap: 5 }]}>
      <Icon name="coin" size={17} color={C.gold} />
      <Text style={{ fontWeight: '800', color: C.ink, fontSize: 14 }}>{n}</Text>
    </View>
  );
}
export function IconButton({
  name,
  label,
  press,
}: {
  name: IconName;
  label: string;
  press: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={press}
      style={{
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Icon name={name} />
    </Pressable>
  );
}
