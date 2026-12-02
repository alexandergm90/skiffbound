import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import type { Save } from './campaign';
import { openChest, sellJunk } from './campaign';
import { junk, scrapValue, type Junk } from './seaFinds';
import { chandleryBonus } from './harbor';
import { transact } from './store';
import { u } from './ui';
import { MarketButton, menu } from './HarborMenu';
import { ChestReveal, sealedChest, type Chest, type ChestReward } from './ChestReveal';

export function SalvageCounter({ s, onPay }: { s: Save; onPay: () => void }) {
  const [receipt, setReceipt] = useState('');
  const [viewing, setViewing] = useState<{ chest: Chest; reward?: ChestReward } | null>(null);
  const inventory = s.salvage;
  if (!inventory) return null;
  const chest = inventory.chests[0];
  const value = scrapValue(inventory, chandleryBonus(s));
  if (!chest && !value && !receipt && !viewing) return null;
  function liftLatch() {
    if (!viewing || viewing.reward) return;
    let reward: ChestReward | undefined;
    transact(before => {
      const after = openChest(before, viewing.chest.id);
      if (after !== before) reward = {
        coins: after.coins - before.coins,
        duplicate: !!before.salvage?.relics.includes(viewing.chest.relic),
      };
      return after;
    });
    if (!reward) return;
    setViewing({ chest: viewing.chest, reward });
    onPay();
  }
  return (
    <View style={menu.paper}>
      <Text style={[menu.lettering,{fontSize:23}]}>Salvage counter</Text>
      {!!receipt && <Text accessibilityLiveRegion="polite" style={u.body}>{receipt}</Text>}
      {chest && <>
        <View style={u.row}><Image source={sealedChest} resizeMode="contain" style={{width:69,height:48}}/>
          <Text style={[menu.note,{flex:1}]}>{inventory.chests.length} sealed {inventory.chests.length === 1 ? 'chest' : 'chests'} on the dock</Text>
        </View>
        <MarketButton onPress={() => { setViewing({ chest }); setReceipt(''); }}>Open treasure chest</MarketButton>
      </>}
      {value > 0 && <>
        <Text style={u.small}>{(Object.keys(junk) as Junk[]).filter((id) => inventory.junk[id])
          .map((id) => inventory.junk[id] + ' × ' + junk[id].name).join(' · ')}</Text>
        <MarketButton minor onPress={() => {
          const next = transact(sellJunk);
          if (next === s) return;
          setReceipt('Scrap dealer paid ' + value + ' coins.');
          onPay();
        }}>{'Sell junk · ' + value + ' coins'}</MarketButton>
      </>}
      {viewing && <ChestReveal chest={viewing.chest} reward={viewing.reward} open={liftLatch} close={() => setViewing(null)}/>}
    </View>
  );
}
