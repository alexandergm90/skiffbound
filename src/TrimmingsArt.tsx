import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { harborSites } from './bay';
import { terrainBounds as map } from './terrainBounds';
import { pennants, type Decor, type Pennant } from './trimmings';

/**
 * A pennant in its own frame: the hoist runs down x = 0 from y = -3.5 to 3.5 and the fly reaches toward +x.
 * `sway` bends the fly a little so it flutters.
 */
export function PennantShape({ id, sway = 0 }: { id: Pennant; sway?: number }) {
  const { colors: [main, trim], shape } = pennants[id];
  const tip = sway * 0.8;
  const edge = { stroke: '#2b2116', strokeWidth: 0.35, strokeOpacity: 0.55 };
  if (shape === 'chequer') return <G>
    <Rect x={0} y={-3.5} width={10} height={7} fill={trim} {...edge} />
    <Rect x={0} y={-3.5} width={5} height={3.5} fill={main} />
    <Rect x={5} y={0} width={5} height={3.5} fill={main} />
  </G>;
  if (shape === 'swallow') return <G>
    <Path d={`M0 -3.5H12L${8.5 + tip * 0.5} ${tip}L12 3.5H0Z`} fill={main} {...edge} />
    <Rect x={0} y={-0.9} width={7.5} height={1.8} fill={trim} />
  </G>;
  return <G>
    <Path d={`M0 -3.5L12 ${tip}L0 3.5Z`} fill={main} {...edge} />
    {shape === 'stripe' && <Path d={`M0 -1.1L11 ${tip * 0.9}L0 1.1Z`} fill={trim} />}
    {shape === 'star' && <Path d={star(3.4, 0, 1.9)} fill={trim} />}
  </G>;
}
function star(cx: number, cy: number, r: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
    return (i ? 'L' : 'M') + (cx + d * Math.cos(a)).toFixed(2) + ' ' + (cy + d * Math.sin(a)).toFixed(2);
  }).join('') + 'Z';
}

/** A shop swatch: the pennant on a short staff. */
export function PennantSwatch({ id, size = 44 }: { id: Pennant; size?: number }) {
  return <Svg width={size} height={size * 0.8} viewBox="-3 -7 18 14">
    <Path d="M0 -6.5V6.5" stroke="#4b3517" strokeWidth={0.9} strokeLinecap="round" />
    <G transform="translate(0.4 -2.5) scale(0.95)"><PennantShape id={id} /></G>
  </Svg>;
}

/** Drawn inside the skiff's -40..40 × -18..18 frame: a staff at the bow, the pennant streaming aft. */
export function SkiffPennant({ id, sway }: { id: Pennant; sway: number }) {
  return <G transform="translate(30 -3)">
    <Circle r={1.6} fill="#4b3517" stroke="#f3e7cf" strokeWidth={0.5} />
    <G transform={`rotate(${200 + sway * 6}) scale(1.45)`}><PennantShape id={id} sway={sway} /></G>
  </G>;
}

// Harbor decorations, drawn in bay coordinates over the buildings.
const area = { left: -60, top: 1550, right: 250, bottom: 2010 };
const front = (id: keyof typeof harborSites, along: number, up: number) => {
  const b = harborSites[id];
  return { x: b.x - b.w / 2 + b.w * along, y: b.y - b.h * up };
};
const bunting = [front('lighthouse', 0.98, 0.5), front('market', 1, 0.62), front('chandlery', 1.02, 0.58),
  front('smokehouse', 1, 0.66), front('inn', 0.98, 0.62)];
const lanternPosts = [{ x: 70, y: 1781 }, { x: 118, y: 1785 }, { x: 166, y: 1789 }, { x: 212, y: 1793 }];
const flagColors = ['#c8483a', '#f1c04f', '#1f7a5e', '#2f5f8e', '#f3e7cf'];

export const HarborDecor = memo(function HarborDecor({ k, decor, time }: { k: number; decor: Decor[]; time: number }) {
  if (!decor.length) return null;
  const w = area.right - area.left, h = area.bottom - area.top;
  return <View pointerEvents="none" testID="harbor-decor" style={{ position: 'absolute', top: 0, left: 0, width: w * k, height: h * k,
    transform: [{ translateX: (area.left - map.left) * k }, { translateY: (area.top - map.top) * k }] }}>
    <Svg width="100%" height="100%" viewBox={`${area.left} ${area.top} ${w} ${h}`}>
      {decor.includes('flowers') && (Object.keys(harborSites) as (keyof typeof harborSites)[]).map((id) => {
        const p = front(id, 0.7, 0.03);
        return <G key={id} transform={`translate(${p.x} ${p.y}) scale(1.5)`}>
          {[-4.5, -1.5, 1.5, 4.5].map((dx, i) => <Circle key={i} cx={dx} cy={-2.6} r={1.6} fill={['#e66a8d', '#f4d35e', '#f08a5d', '#e66a8d'][i]} />)}
          {[-3, 0, 3].map((dx) => <Circle key={dx} cx={dx} cy={-1.8} r={1.2} fill="#4f8a43" />)}
          <Rect x={-6.5} y={-1.6} width={13} height={3.4} rx={0.8} fill="#8a5a32" stroke="#4b3517" strokeWidth={0.5} />
        </G>;
      })}
      {decor.includes('lanterns') && lanternPosts.map((p, i) => {
        const glow = 0.32 + 0.06 * Math.sin(time * 1.7 + i * 1.3);
        return <G key={i} transform={`translate(${p.x} ${p.y})`}>
          <Circle cx={0} cy={-11} r={6.5} fill="#ffd77a" opacity={glow} />
          <Path d="M0 0V-9" stroke="#3a2a14" strokeWidth={1.4} strokeLinecap="round" />
          <Rect x={-2.2} y={-13.4} width={4.4} height={4.6} rx={1} fill="#ffe7a3" stroke="#6b4a1c" strokeWidth={0.8} />
          <Path d="M-2.6 -13.4h5.2" stroke="#6b4a1c" strokeWidth={1.1} strokeLinecap="round" />
        </G>;
      })}
      {decor.includes('bunting') && bunting.slice(1).map((b, i) => {
        const a = bunting[i], sag = 8 + Math.sin(time * 0.9 + i) * 0.8;
        const mid = { x: (a.x + b.x) / 2 + 7, y: (a.y + b.y) / 2 + sag };
        const at = (t: number) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * mid.y + t * t * b.y });
        return <G key={i}>
          <Path d={`M${a.x} ${a.y}Q${mid.x} ${mid.y} ${b.x} ${b.y}`} stroke="#3a2a14" strokeWidth={1.1} fill="none" />
          {[0.12, 0.26, 0.4, 0.54, 0.68, 0.82].map((t, j) => {
            const p = at(t);
            return <Path key={j} d={`M${p.x - 3.6} ${p.y}L${p.x + 3.6} ${p.y}L${p.x} ${p.y + 7}Z`} fill={flagColors[(i + j) % flagColors.length]} stroke="#3a2a14" strokeWidth={0.4} />;
          })}
        </G>;
      })}
    </Svg>
  </View>;
});
