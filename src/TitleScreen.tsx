import React, { useState } from 'react';
import { AppState, Image, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { menu, paint } from './HarborMenu';
import { useMotionPreference } from './HarborMotion';
import { TitleHarbor } from './TitleHarbor';

export function TitleScreen({ start, ready }: { start: () => void; ready: () => void }) {
  const inset = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [bounds, setBounds] = useState({ width: window.width, height: window.height });
  const logoWidth = Math.min(420, bounds.width * 0.85);
  const motion = useMotionPreference();
  const [active, setActive] = useState(AppState.currentState !== 'background');
  React.useEffect(() => {
    const update = (state: string) => setActive(state === 'active');
    const subscription = AppState.addEventListener('change', update);
    return () => subscription.remove();
  }, []);
  return (
    <View style={styles.screen} onLayout={({ nativeEvent: { layout: { width, height } } }) => {
      setBounds(previous => previous.width === width && previous.height === height ? previous : { width, height });
    }}>
      <StatusBar barStyle="dark-content" />
      <TitleHarbor {...bounds} motion={motion && active} ready={ready}/>
      <Pressable accessible={false} accessibilityElementsHidden importantForAccessibility="no"
        tabIndex={-1} focusable={false} onPress={start} style={StyleSheet.absoluteFill} />
      <View accessible accessibilityRole="image" accessibilityLabel="Skiffbound" pointerEvents="none"
        style={{ marginTop: inset.top + 26, flex: 0.32, width:'100%', justifyContent: 'center', alignItems: 'center' }}>
        <Image accessible={false}
          source={require('../assets/brand/logo-wordmark.png')} resizeMode="contain"
          style={{ width: logoWidth, height: logoWidth * 472 / 2000 }}/>
      </View>
      <View style={[styles.buttonRim, { bottom: Math.max(inset.bottom + 16, 32), width: Math.min(290, bounds.width * 0.76) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tap to start" onPress={start}
          style={({ pressed }) => [styles.button, pressed && styles.buttonDown, pressed && motion && { transform: [{ translateY: 2 }] }]}>
          <Image accessible={false} source={require('../assets/brand/logo-mark.png')} style={styles.badge}/>
          <Text style={[menu.lettering, styles.label]}>Tap to start</Text>
          <Svg width={21} height={20} viewBox="0 0 21 20" aria-hidden>
            <Path d="M2 10q7 .8 15-.2M11 3.5l7 6.3-7 6.8" fill="none" stroke={paint.cream}
              strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>
          </Svg>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', backgroundColor: paint.cream, overflow: 'hidden' },
  buttonRim: { position: 'absolute', padding: 3, paddingBottom: 5, borderRadius: 35,
    backgroundColor: paint.edge, borderWidth: 1, borderColor: paint.deep,
    shadowColor: paint.deep, shadowOpacity: 0.45, shadowOffset: { width: 0, height: 4 }, shadowRadius: 5 },
  button: { minHeight: 58, paddingLeft: 8, paddingRight: 16, paddingVertical: 5, gap: 8, flexDirection: 'row',
    alignItems: 'center', borderRadius: 30, borderWidth: 1.5, borderColor: paint.cream, backgroundColor: paint.deep },
  buttonDown: { backgroundColor: paint.teal, borderColor: paint.edge },
  badge: { width: 40, height: 40 },
  label: { color: paint.cream, flex: 1, textAlign: 'center', fontSize: 24 },
});
