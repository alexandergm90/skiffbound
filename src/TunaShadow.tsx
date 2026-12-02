import React from 'react';
import { Path } from 'react-native-svg';

export function TunaShadow({ transform }: { transform: string }) {
  return <Path transform={transform} d="M26 0Q16-7 5-6L-2-13l-1 8Q-9-4-17-2l-8-9 3 11-3 11 8-9Q-8 4-2 5l4 5 2-5Q19 6 26 0Z"
    fill="#193f53" stroke="#7ca9aa" strokeWidth=".9" opacity=".9"/>;
}
