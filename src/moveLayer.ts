import type { View } from 'react-native';

// Camera and hull poses are owned by the simulation between React commits.
export function moveLayer(
  layer: React.ComponentRef<typeof View> | null,
  x: number,
  y: number,
  angle?: number,
) {
  const transform: (
    { translateX: number } | { translateY: number } | { rotate: string }
  )[] = [{ translateX: x }, { translateY: y }];
  if (angle !== undefined) transform.push({ rotate: angle + 'rad' });
  layer?.setNativeProps({ style: { transform } });
}
