import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { art } from './art';
import { fish, species } from './catalog';
import type { Save } from './campaign';
import { calendar, seasonGoal, seasonPurse, currentBook, type SeasonId } from './seasons';
import { drumRecordBounty } from './campaign';
import { renownLevel } from './board';
import { harborComplete } from './harbor';
import { harborArt } from './harborArt';
import { earnedMedal, medalCount, medalWeight, medals, type Medal } from './trophies';
import { menu, paint } from './HarborMenu';
import { u } from './ui';

export const medalColor = ['#d9cfbd', '#b0753a', '#a9b4b8', '#d9a531', paint.red];

const medalArt = [
  require('../assets/trophies/medal-empty.png'),
  require('../assets/trophies/medal-bronze.png'),
  require('../assets/trophies/medal-silver.png'),
  require('../assets/trophies/medal-gold.png'),
  require('../assets/trophies/medal-legend.png'),
];
export const seasonArt = {
  spring: {
    banner: require('../assets/trophies/season-spring.jpg'),
    pennant: require('../assets/trophies/pennant-spring.png'),
  },
  summer: {
    banner: require('../assets/trophies/season-summer.jpg'),
    pennant: require('../assets/trophies/pennant-summer.png'),
  },
  autumn: {
    banner: require('../assets/trophies/season-autumn.jpg'),
    pennant: require('../assets/trophies/pennant-autumn.png'),
  },
  winter: {
    banner: require('../assets/trophies/season-winter.jpg'),
    pennant: require('../assets/trophies/pennant-winter.png'),
  },
} satisfies Record<SeasonId, { banner: number; pennant: number }>;

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  plaque: { height: 74, marginHorizontal: 10, alignItems: 'center', justifyContent: 'center', paddingBottom: 4 },
  tally: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: paint.cream, borderRadius: 14, borderWidth: 1, borderColor: paint.edge, paddingHorizontal: 10, paddingVertical: 4 },
  countText: { ...menu.lettering, fontSize: 15, fontStyle: 'normal' },
  footnote: { color: paint.cream, fontSize: 12, textAlign: 'center', paddingHorizontal: 12, textShadowColor: '#0008', textShadowRadius: 3 },
});

export function MedalPips({ medal, size = 11 }: { medal: number; size?: number }) {
  return <View accessible style={[u.row, { gap: 3 }]} accessibilityLabel={medals[medal] + ' medal'}>
    {[1, 2, 3, 4].map(m => <Image key={m} accessible={false} resizeMode="contain"
      source={medalArt[m <= medal ? m : 0]} style={{ width: size, height: size }} />)}
  </View>;
}

/** Catch log tab: every species brought home, its best weight and the next medal to chase. */
export function TrophyWall({ s }: { s: Save }) {
  const caught = species.filter((k) => s.log[k]);
  const mounted = medalCount(s), pennants = s.season?.pennants ?? 0;
  // Pennants are shown newest last. Saves from before pennant history only know the count, so those show as plain cloth.
  const won = s.season?.won ?? [];
  const visiblePennants = Math.min(6, pennants);
  const shown = Array.from({ length: visiblePennants }, (_, i) => won[won.length - visiblePennants + i]);
  const records = [
    harborComplete(s) ? { art: harborArt.lighthouse.card, name: 'Old Harbor restored', line: 'All five buildings rebuilt and thriving' } : null,
    s.oyster?.best ? { art: art.redDrum, name: 'Red drum port record', line: s.oyster.best.toFixed(2) + ' kg · ' + (s.oyster.bountyDay === s.day ? 'bounty paid today' : 'beat it for ' + drumRecordBounty + ' coins') } : null,
    s.log.grouper?.wreckBest ? { art: art.grouper, name: 'The wreck grouper', line: s.log.grouper.wreckBest.toFixed(2) + ' kg from the wreck timbers' } : null,
    s.ribbon?.best ? { art: art.thresher, name: 'Ribbon, the scarred thresher', line: s.ribbon.best.toFixed(2) + ' kg · weighed and released' } : null,
  ].filter((r) => !!r);
  return <View style={{ gap: 9 }}>
    <View style={styles.plaque}>
      <Image accessible={false} source={require('../assets/trophies/plaque.png')} resizeMode="stretch" style={styles.backdrop} />
      <Text accessibilityRole="header" style={[menu.lettering, { color: paint.cream, fontSize: 26 }]}>Trophy Wall</Text>
    </View>
    <View style={styles.tally} accessibilityLabel={mounted + ' medals mounted, ' + pennants + ' season pennants'}>
      <View style={styles.count}>
        <Image accessible={false} source={medalArt[3]} resizeMode="contain" style={{ width: 22, height: 22 }} />
        <Text style={styles.countText}>{mounted + (mounted === 1 ? ' medal' : ' medals')}</Text></View>
      <View style={styles.count}>
        <Image accessible={false} source={seasonArt.spring.pennant} resizeMode="contain" style={[{ width: 30, height: 15 }, !pennants && { opacity: 0.4 }]} />
        <Text style={styles.countText}>{pennants + (pennants === 1 ? ' pennant' : ' pennants')}</Text></View>
    </View>
    {pennants > 0 && <View style={[u.row, { gap: 4, flexWrap: 'wrap', justifyContent: 'center' }]}>
      {shown.map((season, i) => <Image key={i} accessible={false} resizeMode="contain" source={seasonArt[season ?? 'spring'].pennant}
        style={[{ width: 40, height: 20 }, !season && { tintColor: paint.edge }]} />)}
      {pennants > visiblePennants && <Text style={[menu.lettering, { color: paint.cream }]}>{'+' + (pennants - visiblePennants)}</Text>}
    </View>}
    {caught.map((k) => {
      const best = s.log[k]!.best, medal = earnedMedal(s, k), next = Math.min(4, medal + 1) as Medal;
      return <View key={k} style={[menu.paper, u.row, { paddingVertical: 8 }]}>
        <Image source={art[k]} resizeMode="contain" style={{ width: 62, height: 36 }} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={[menu.lettering, { fontSize: 18 }]}>{fish[k].name}</Text>
          <Text style={menu.note}>{best.toFixed(2) + ' kg' + (medal < 4 ? ' · ' + medals[next].toLowerCase() + (next === 4 ? ' over ' : ' at ') + medalWeight(k, next).toFixed(2) : ' · legend')}</Text>
        </View>
        <MedalPips medal={medal} size={20} />
      </View>;
    })}
    {!caught.length && <Text style={[menu.paper, menu.note]}>Land your first fish to start the trophy wall.</Text>}
    {!!caught.length && <Text style={styles.footnote}>Mount new medals at the stall for a bounty. Legend weights only come from Far Banks legend water.</Text>}
    {records.length > 0 && <>
      <Text style={[menu.lettering, { color: paint.cream, fontSize: 20, marginTop: 4 }]}>Port records</Text>
      {records.map((r) => <View key={r.name} style={[menu.paper, u.row, { paddingVertical: 8, backgroundColor: '#ead3a5' }]}>
        <Image source={r.art} resizeMode="contain" style={{ width: 62, height: 36 }} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={[menu.lettering, { fontSize: 17 }]}>{r.name}</Text>
          <Text style={menu.note}>{r.line}</Text>
        </View>
      </View>)}
    </>}
  </View>;
}

/** Stall card: the season, what is in season and the purse for landing enough of it. */
export function SeasonCard({ s }: { s: Save }) {
  const c = calendar(s.day), book = currentBook(s);
  return <View style={[menu.paper, { padding: 0, gap: 0, overflow: 'hidden' }]} accessibilityLabel={c.name + ', ' + c.run}>
    <View style={{ minHeight: 116, paddingTop: 76, paddingHorizontal: 8, paddingBottom: 6, justifyContent: 'flex-end' }}>
      <Image accessible={false} source={seasonArt[c.id].banner} resizeMode="cover" style={styles.backdrop} />
      <View style={[u.spread, { backgroundColor: paint.cream, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, gap: 6 }]}>
        <Text style={[menu.lettering, { fontSize: 17, flex: 1 }]}>{c.name + ' · ' + c.run}</Text>
        <Text style={menu.note}>{c.left === 1 ? 'last day' : c.left + ' days left'}</Text>
      </View>
    </View>
    <View style={{ paddingHorizontal: 12, paddingVertical: 9, gap: 4 }}>
      <Text style={u.small}>{'In season, selling for 20% more: ' + c.fish.map((k) => fish[k].name.toLowerCase()).join(', ') + '.'}</Text>
      <View style={u.row}>
        {book.done && <Image accessible={false} source={seasonArt[c.id].pennant} resizeMode="contain" style={{ width: 44, height: 22 }} />}
        <Text style={[u.small, { flex: 1, color: book.done ? paint.teal : paint.deep, fontWeight: 'bold' }]}>
          {book.done ? 'Season pennant earned' : Math.min(book.tally, seasonGoal) + '/' + seasonGoal + ' in-season fish brought home · purse ' + seasonPurse(c.year, renownLevel(s.board?.renown ?? 0)) + ' coins'}</Text>
      </View>
    </View>
  </View>;
}
