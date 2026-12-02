import type { View } from 'react-native';

export function moveLayer(
  layer: React.ComponentRef<typeof View> | null,
  x: number,
  y: number,
  angle?: number,
) {
  const element = layer as unknown as HTMLElement | null;
  if (element)
    element.style.transform =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,0)' +
      (angle === undefined ? '' : ' rotate(' + angle + 'rad)');
}
