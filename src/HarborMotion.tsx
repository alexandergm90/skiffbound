import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

export const HarborMotionEnabled = createContext(false);

export function useMotionPreference() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      pending = false;
      setEnabled(!reduced);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (pending) setEnabled(!reduced);
    }).catch(() => {});
    return () => {
      pending = false;
      subscription?.remove();
    };
  }, []);
  return enabled;
}

export function HarborEntrance({ children, stamp = false, style }: {
  children: React.ReactNode;
  stamp?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const enabled = useContext(HarborMotionEnabled);
  const progress = useRef(new Animated.Value(1)).current;
  useLayoutEffect(() => {
    if (!enabled) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: stamp ? 250 : 170,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, progress, stamp]);

  const transform = stamp
    ? [{ scale: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1.12, 0.97, 1] }) }]
    : [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }];
  return <Animated.View testID={stamp ? 'delivery-stamp' : 'harbor-screen'} style={[style, enabled && {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [stamp ? 0.35 : 0.85, 1] }),
    transform,
  }]}>{children}</Animated.View>;
}
