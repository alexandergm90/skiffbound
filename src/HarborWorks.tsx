import React, { useContext, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { art } from './art';
import { fish } from './catalog';
import type { Save } from './campaign';
import { renownTitle } from './board';
import { buildTopUp, buildingIds, buildPicks, builtLevel, canBuild, harborComplete, harborProgress, nextTier, works, type Building } from './harbor';
import { menu, paint } from './HarborMenu';
import { decorIds, decorations, ownsDecor, type Decor } from './trimmings';
import { harborArt } from './harborArt';
import { HarborMotionEnabled } from './HarborMotion';
import { Button, Coin, u } from './ui';

const stageNames = ['Ruins', 'Patched', 'Repaired', 'Thriving'];
const photo = StyleSheet.create({
  frame: { height: 110, aspectRatio: 4 / 3, borderRadius: 6, overflow: 'hidden', backgroundColor: '#e6ca99' },
  fill: { width: '100%', height: '100%' },
  sprite: { position: 'absolute', width: '92%', height: '88%', left: '4%', bottom: '6%' },
});

function WorksPortrait({ id, level }: { id: Building; level: number }) {
  const motion = useContext(HarborMotionEnabled);
  const [settled, setSettled] = useState(level);
  const [loaded, setLoaded] = useState(level);
  const opacity = useRef(new Animated.Value(0)).current;
  const changing = motion && level !== settled;
  useLayoutEffect(() => {
    if (!motion) { setSettled(level); return; }
    if (!changing) return;
    opacity.setValue(0);
    if (loaded !== level) return;
    const fade = Animated.timing(opacity, { toValue: 1, duration: 380,
      useNativeDriver: Platform.OS !== 'web', isInteraction: false });
    fade.start(({ finished }) => { if (finished) setSettled(level); });
    return () => fade.stop();
  }, [motion, changing, level, loaded, opacity]);

  return <View style={photo.frame}>
    {(changing ? [settled, level] : [level]).map(stage => <Animated.View key={stage}
      style={[StyleSheet.absoluteFill, { opacity: changing && stage === level ? opacity : 1 }]}>
      <Image accessible={false} source={stage === 3 ? harborArt[id].card : require('../assets/harbor/quay.jpg')}
        style={photo.fill} resizeMode="cover" fadeDuration={0} onLoad={stage === 3 ? () => setLoaded(stage) : undefined} />
      {stage < 3 && <Image accessible={false} source={harborArt[id].levels[stage]} style={photo.sprite}
        resizeMode="contain" fadeDuration={0} onLoad={() => setLoaded(stage)} />}
    </Animated.View>)}
  </View>;
}

/** `focus` is the building the skipper tapped on the bay map; its card comes first. */
export function HarborWorks({ s, level, focus, onBuild, onDecor }: { s: Save; level: number; focus?: Building; onBuild: (b: Building, topUp?: boolean) => void; onDecor: (d: Decor) => void }) {
  // Buying missing fish is a big spend, so it takes a second tap.
  const [confirm, setConfirm] = useState<Building | null>(null);
  const order = focus ? [focus, ...buildingIds.filter((b) => b !== focus)] : buildingIds;
  return <>
    {harborComplete(s) ? <View style={[menu.paper, { gap: 4, alignItems: 'center', backgroundColor: '#f3e2b8' }]} accessibilityLiveRegion="polite">
      <Text style={{ borderColor: paint.red, borderWidth: 2, color: paint.red, fontWeight: '900', fontSize: 16, paddingHorizontal: 9, transform: [{ rotate: '-2deg' }] }}>OLD HARBOR RESTORED</Text>
      <Text style={[u.small, { textAlign: 'center' }]}>All five buildings are thriving. Their perks are at full strength for the rest of your career.</Text>
    </View> : <View style={[menu.paper, { gap: 4 }]}>
      <View style={u.spread}><Text style={[menu.lettering, { fontSize: 20 }]}>Old Harbor works</Text>
        <Text style={menu.note}>{harborProgress(s) + ' / ' + buildingIds.length * 3}</Text></View>
      <Text style={u.small}>Fund each building with coins and a delivery of fish from your tray. Reserved fish are never used.</Text>
    </View>}
    {order.map((b) => {
      const w = works[b], built = builtLevel(s, b), tier = nextTier(s, b), picks = buildPicks(s, b);
      return <View key={b} style={[menu.paper, { gap: 5 }, b === focus && { borderColor: paint.red, borderWidth: 2 }]} accessibilityLabel={w.name + ', level ' + built + ' of 3'}>
        <View style={[u.row, { gap: 12 }]}>
          <WorksPortrait id={b} level={built} />
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[menu.lettering, { fontSize: 19 }]}>{w.name}</Text>
            {canBuild(s, b, level) && <Text style={[u.label, { color: paint.red }]}>READY TO BUILD</Text>}
            <Text style={menu.note}>{stageNames[built]}</Text>
            <View style={u.row}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 12, height: 12, borderRadius: 6,
              borderWidth: 2, borderColor: paint.red, backgroundColor: i < built ? paint.red : 'transparent' }} />)}</View>
          </View>
        </View>
        <Text style={u.small}>{w.blurb}</Text>
        {built > 0 && <Text style={u.body}>{'Now: ' + w.tiers[built - 1].perk}</Text>}
        {tier ? <>
          <Text style={u.label}>{'LEVEL ' + (built + 1) + ' · ' + tier.perk.toUpperCase()}</Text>
          <View style={[u.row, { flexWrap: 'wrap' }]}>
            <Coin n={tier.coins} />
            {tier.fish.map(([k, n], i) => <View key={k} style={u.row}>
              <Image source={art[k]} resizeMode="contain" style={{ width: 38, height: 24 }} />
              <Text style={u.small}>{Math.min(n, picks[i].length) + '/' + n + ' ' + fish[k].name.toLowerCase()}</Text>
            </View>)}
          </View>
          <Button disabled={!canBuild(s, b, level)} onPress={() => onBuild(b)}>
            {canBuild(s, b, level) ? 'Build · ' + tier.coins + ' coins' : tier.renown > level ? 'Reach ' + renownTitle(tier.renown) + ' to build' : s.coins < tier.coins ? 'Costs ' + tier.coins + ' · you have ' + s.coins : 'Bring the fish to build'}
          </Button>
          {(() => {
            const extra = buildTopUp(s, b);
            if (!extra || tier.renown > level) return null;
            const total = tier.coins + extra, ok = canBuild(s, b, level, true), armed = confirm === b;
            return <>
              <Button disabled={!ok} onPress={() => { if (!armed) { setConfirm(b); return; } setConfirm(null); onBuild(b, true); }}>
                {!ok ? 'Fish market · ' + total + ' coins · you have ' + s.coins : armed ? 'Tap again to pay ' + total + ' coins' : 'Buy missing fish and build · ' + total + ' coins'}
              </Button>
              <Text style={u.small}>The fish market sells fish you have caught before at three times their value.</Text>
            </>;
          })()}
        </> : <Text style={u.label}>FULLY RESTORED</Text>}
      </View>;
    })}
    <View style={[menu.paper, { gap: 4 }]}>
      <Text style={[menu.lettering, { fontSize: 20 }]}>Harbor decorations</Text>
      <Text style={u.small}>Brighten the waterfront. You'll see them from the bay. For looks only.</Text>
    </View>
    {decorIds.map((d) => {
      const item = decorations[d], owned = ownsDecor(s, d);
      return <View key={d} style={[menu.paper, { gap: 5 }]} accessibilityLabel={item.name + (owned ? ', put up' : ', ' + item.cost + ' coins')}>
        <Text style={[menu.lettering, { fontSize: 18 }]}>{item.name}</Text>
        <Text style={u.small}>{item.blurb}</Text>
        {owned ? <Text style={u.label}>PUT UP</Text>
          : <Button disabled={s.coins < item.cost} onPress={() => onDecor(d)}>
            {s.coins < item.cost ? 'Costs ' + item.cost + ' · you have ' + s.coins : 'Put up · ' + item.cost + ' coins'}
          </Button>}
      </View>;
    })}
  </>;
}
