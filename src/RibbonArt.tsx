import React from 'react';
import { G, Path } from 'react-native-svg';

// Local origin at the dorsal fin. The long upper tail has a nick near its tip.
export function RibbonShark({ transform, faded = false }: { transform?: string; faded?: boolean }) {
  return <G transform={transform} opacity={faded ? 0.48 : 1}>
    <Path d="M25 2 Q19 -5 6 -5 L-1 -14 L-1 -5 Q-9 -4 -15 -1 Q-23 -8 -34 -17 L-30 -11 L-31 -10 L-25 -6 Q-21 -2 -17 1 L-23 7 L-14 4 Q-5 7 4 5 L-3 13 L10 6 Q20 6 25 2Z"
      fill="#466778" stroke="#233f4f" strokeWidth="1.4" strokeLinejoin="round" />
    <Path d="M22 3 Q13 6 4 4 M-10 -3 l3 5 M-7 -4 l3 4" fill="none" stroke="#efe6c9" strokeWidth="1.5" />
  </G>;
}
