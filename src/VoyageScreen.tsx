import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { art } from './art';
import { fish } from './catalog';
import type { Save } from './campaign';
import type { Cue } from './feedback';
import { VoyageFight } from './VoyageFight';
import { HarborBackdrop, MarketButton, Sign, menu, paint } from './HarborMenu';
import { transact } from './store';
import { Coin, u } from './ui';
import { chooseStop, headHome, icePrice, leaveStop, maxExtraIce, provisions, resolveCast, startVoyage, startingIce, stopInfo,
  voyageOpen, warmRate, holdValue, type StopKind, type Voyage } from './voyage';

const chart = require('../assets/voyage/backdrop.jpg');
const stopArt: Record<StopKind, number> = {
  school: require('../assets/voyage/stop-school.png'),
  birds: require('../assets/voyage/stop-birds.png'),
  wreck: require('../assets/voyage/stop-wreck.png'),
  trawler: require('../assets/voyage/stop-trawler.png'),
  squall: require('../assets/voyage/stop-squall.png'),
  legend: require('../assets/voyage/stop-legend.png'),
};

export function VoyageScreen({ s, cue, locker, onHome }: { s: Save; cue: (c: Cue) => void; locker: boolean; onHome: () => void }) {
  const v = s.voyage;
  const stats = s.farBanks;
  const [extra, setExtra] = useState(0);
  const cost = provisions + extra * icePrice;
  return <View style={{ flex: 1, backgroundColor: paint.teal }}>
    <HarborBackdrop source={chart} />
    <ScrollView contentContainerStyle={{ gap: 8, paddingHorizontal: 13, paddingTop: 14, paddingBottom: 24 }}>
      <Sign icon="chart">{v?.leg ? 'Far Banks · leg ' + v.leg : 'Far Banks'}</Sign>
      {!v ? <>
        <View style={menu.paper}>
          <Text style={u.body}>Beyond the Outer Banks the water never ends. Each leg you pick one of two headings. Farther out the fish are rarer and heavier, and every fish earns a far-water premium at the stall.</Text>
          <Text style={u.body}>{'Every stop uses ice. You start with ' + startingIce(s) + ' blocks. Push on without ice and the hold warms: every block you are short cuts the whole catch to 60% of its value.'}</Text>
          {!!stats && <Text style={u.small}>{stats.voyages + (stats.voyages === 1 ? ' voyage' : ' voyages') + ' · deepest leg ' + stats.deepest + ' · ' + stats.legends + (stats.legends === 1 ? ' legend' : ' legends')}</Text>}
        </View>
        {voyageOpen(s)
          ? <>
            <View style={[menu.paper, u.spread]}>
              <View style={{ flex: 1 }}>
                <Text style={u.body}>{'Extra ice · ' + icePrice + ' coins a block'}</Text>
                <Text style={u.small}>{'You will sail with ' + (startingIce(s) + extra) + ' blocks.'}</Text>
              </View>
              <View style={u.row}>
                <MarketButton minor disabled={extra <= 0} onPress={() => setExtra(extra - 1)}>−</MarketButton>
                <Text style={[menu.lettering, { fontSize: 20, minWidth: 22, textAlign: 'center' }]} accessibilityLabel={extra + ' extra ice blocks'}>{extra}</Text>
                <MarketButton minor disabled={extra >= maxExtraIce} onPress={() => setExtra(extra + 1)}>+</MarketButton>
              </View>
            </View>
            <MarketButton disabled={s.coins < cost || !!s.trip} onPress={() => { transact((x) => startVoyage(x, locker, extra)); setExtra(0); }}>
              {s.coins < cost ? 'Costs ' + cost + ' · you have ' + s.coins : 'Set out · ' + cost + ' coins' + (extra ? ' with ' + extra + ' extra ice' : '')}</MarketButton>
          </>
          : <Text style={[menu.paper, menu.note, { textAlign: 'center' }]}>Claim the Offshore Permit in the Captain’s Log and fit the outboard to sail the Far Banks.</Text>}
        <MarketButton minor onPress={onHome}>Back to the stall</MarketButton>
      </> : <Underway s={s} v={v} cue={cue} onHome={onHome} />}
    </ScrollView>
  </View>;
}

function Underway({ s, v, cue, onHome }: { s: Save; v: Voyage; cue: (c: Cue) => void; onHome: () => void }) {
  const value = v.hold.reduce((n, c) => n + holdValue(c, v.warm), 0);
  return <>
    <View style={[menu.paper, u.spread]} accessibilityLabel={'Ice ' + v.ice + ', hold ' + v.hold.length + ' of ' + v.room}>
      <View style={u.row}>{Array.from({ length: Math.max(v.ice, 1) }, (_, i) =>
        <View key={i} style={{ width: 16, height: 16, borderRadius: 3, backgroundColor: v.ice ? '#cfeaf0' : '#e8b39c', borderWidth: 1, borderColor: '#6e9aa3' }} />)}
        <Text style={menu.note}>{v.ice ? v.ice + ' ice' : 'No ice'}</Text></View>
      <Text style={menu.note}>{'Hold ' + v.hold.length + '/' + v.room}</Text>
    </View>
    {v.warm > 0 && <Text style={[menu.paper, menu.note, { color: paint.red }]}>{'Hold warming · catch worth ' + Math.round(warmRate(v.warm) * 100) + '%'}</Text>}
    {!!v.note && <Text accessibilityLiveRegion="polite" style={[menu.paper, menu.note]}>{v.note}</Text>}
    {v.at && v.bite ? <>
      <View style={menu.paper}>
        <Text style={u.label}>{stopInfo[v.at.kind].title.toUpperCase() + ' · ' + v.casts + (v.casts === 1 ? ' CAST LEFT' : ' CASTS LEFT')}</Text>
        <Text style={[menu.lettering, { fontSize: 21 }]}>{v.at.name}</Text>
      </View>
      <VoyageFight key={v.leg + ':' + v.casts} s={s} bite={v.bite} leg={v.leg} cue={cue} onDone={(landed) => transact((x) => resolveCast(x, landed))} />
      <MarketButton minor onPress={() => transact(leaveStop)}>Move on</MarketButton>
    </> : <>
      <Text style={[menu.lettering, { fontSize: 18, textAlign: 'center', color: paint.cream }]}>Choose your heading</Text>
      {v.choices.map((c, i) => {
        const short = c.ice > v.ice;
        return <Pressable key={i} accessibilityRole="button" accessibilityLabel={'Sail to ' + c.name}
          onPress={() => { cue('cast'); transact((x) => chooseStop(x, i)); }}
          style={({ pressed }) => [menu.paper, { opacity: pressed ? 0.8 : 1, borderWidth: c.kind === 'legend' ? 2 : 1, borderColor: c.kind === 'legend' ? paint.red : '#b48a5a' }]}>
          <View style={[u.row, { gap: 10 }]}>
            <Image accessible={false} source={stopArt[c.kind]} resizeMode="contain" style={{ width: 56, height: 56 }} />
            <View style={{ flex: 1, gap: 3 }}>
              <View style={[u.spread, { flexWrap: 'wrap' }]}>
                <Text style={u.label}>{stopInfo[c.kind].title.toUpperCase()}</Text>
                <Text style={[u.small, short && { color: paint.red, fontWeight: 'bold' }]}>{c.ice ? c.ice + ' ice' + (short ? ' · warms hold' : '') : 'free'}</Text>
              </View>
              <Text style={[menu.lettering, { fontSize: 20 }]}>{c.name}</Text>
              <Text style={u.body}>{stopInfo[c.kind].text}</Text>
            </View>
          </View>
        </Pressable>;
      })}
      <MarketButton onPress={() => { cue('bell'); transact(headHome); onHome(); }}>
        {!v.leg ? 'Turn back · provisions refunded' : v.hold.length ? 'Head home · ' + v.hold.length + (v.hold.length === 1 ? ' fish' : ' fish') + ' · worth ' + value : 'Head home empty-handed'}</MarketButton>
    </>}
    {!!v.hold.length && <View style={[menu.paper, { gap: 4 }]}>
      <Text style={u.label}>IN THE HOLD</Text>
      {v.hold.map((c) => <View key={c.id} style={u.spread}>
        <Image source={art[c.species]} resizeMode="contain" style={{ width: 44, height: 26 }} />
        <Text style={[u.body, { flex: 1 }]}>{fish[c.species].name + ' · ' + c.kg.toFixed(2) + ' kg'}</Text>
        <Coin n={holdValue(c, v.warm)} />
      </View>)}
    </View>}
  </>;
}
