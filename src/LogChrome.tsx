import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { menu, paint } from './HarborMenu';

// The logbooks hang on the shed's weathered plank wall, with paper cards pinned over it.
const wall = require('../assets/shed/siding.jpg');

export function LogWall() {
  return <>
    <Image accessible={false} source={wall} resizeMode="cover" style={styles.wall} />
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(6,63,66,.28)' }]} />
  </>;
}

/** Tabs drawn as a strip of painted boards; the chosen one is a cream plank. */
export function Segments<T extends string>({ options, value, onChange, size = 15, labels }: {
  options: readonly T[]; value: T; onChange: (v: T) => void; size?: number; labels?: Partial<Record<T, string>>;
}) {
  return <View style={styles.strip}>
    {options.map((o) => {
      const on = o === value;
      return <Pressable key={o} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o)}
        style={({ pressed }) => [styles.segment, on && styles.chosen, pressed && !on && { backgroundColor: 'rgba(255,235,200,.18)' }]}>
        <Text numberOfLines={1} style={[menu.lettering, { fontSize: size, fontStyle: 'normal', color: on ? paint.deep : paint.cream }]}>{labels?.[o] ?? o}</Text>
      </Pressable>;
    })}
  </View>;
}

/** A small cream label pinned to the wall, for counts and headings between cards. */
export function Tag({ children }: { children: string }) {
  return <View style={styles.tag}><Text style={[menu.lettering, { fontSize: 14, fontStyle: 'normal' }]}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  wall: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  strip: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 13, backgroundColor: 'rgba(6,63,66,.78)', borderWidth: 1, borderColor: '#0b2f31' },
  segment: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  chosen: { backgroundColor: paint.cream, borderBottomWidth: 3, borderColor: paint.edge },
  tag: { alignSelf: 'flex-start', backgroundColor: paint.cream, borderRadius: 6, borderWidth: 1, borderColor: paint.edge, paddingHorizontal: 9, paddingVertical: 3, transform: [{ rotate: '-1.5deg' }] },
});
