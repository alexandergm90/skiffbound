import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import type { Save } from './campaign';
import { RibbonShark } from './RibbonArt';
import { u } from './ui';

export function RibbonJournal({ s }: { s: Save }) {
  const notes = s.ribbon, jumps = notes?.jumps ?? 0;
  return <View style={u.card}>
    <Text style={u.label}>SHELTERED COVE · WEST REEF</Text>
    <Text style={u.sub}>Ribbon, the scarred thresher</Text>
    <Text style={u.body}>{s.gear.includes('motor')
      ? 'The ferryhand saw a split tail circling the bait off the west shore, south of the reef school.'
      : 'Repair the outboard to reach the west reef beyond the headland current.'}</Text>
    {notes?.spooked && <Text style={u.small}>A splash on the shark sends it under until its next pass.</Text>}
    {notes?.led && <Text style={u.small}>A cast ahead of the silver bait draws a strike.</Text>}
    {jumps > 0 && <>
      <Svg width={130} height={44} viewBox="0 0 130 44">
        <Path d="M5 36q12 -34 27 -8" fill="none" stroke="#54788a" strokeWidth="2" strokeDasharray="3 3" />
        <RibbonShark transform="translate(36 22) rotate(-23) scale(.48)" />
        {jumps >= 2 && <><Path d="M63 34q13 -35 31 -7" fill="none" stroke="#54788a" strokeDasharray="3 3" />
          <RibbonShark transform="translate(94 20) rotate(-19) scale(.48)" /></>}
        {jumps === 3 && <Ellipse cx="117" cy="35" rx="11" ry="3" fill="none" stroke="#54788a" />}
      </Svg>
      <Text style={u.body}>{jumps === 1 ? 'First breach. The split tail stays above the foam.'
        : jumps === 2 ? 'A second breach follows while the tail is still up.'
        : 'Two jumps, then the tail slips under. That is the moment to reel.'}</Text>
    </>}
    {!!notes?.best && <Text style={u.small}>Released {notes.count} · Best weight {notes.best.toFixed(2)} kg</Text>}
  </View>;
}
