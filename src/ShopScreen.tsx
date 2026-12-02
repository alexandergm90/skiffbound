import React, { useEffect } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Ellipse, G, Rect } from 'react-native-svg';
import type { Save } from './campaign';
import { DeckLocker } from './DeckLocker';
import { MarketButton, Sign, menu, paint } from './HarborMenu';
import type { Store } from './purchases';
import { coinPackIds, coinPacks, mapPackID, type CoinPack } from './shop';
import { transact } from './store';
import { u } from './ui';

/** A stack of coins, taller for bigger packs. */
function Stack({ pack }: { pack: CoinPack }) {
  const rows = { small: [11, 8], medium: [14, 11, 8, 5], large: [17, 14, 11, 8, 5, 2] }[pack];
  return <Svg width={34} height={30} viewBox="0 -1 22 26">
    {rows.map((y) => <G key={y}><Rect x={2} y={y} width={18} height={5} rx={2} fill="#e79b27" /><Ellipse cx={11} cy={y} rx={9} ry={3} fill="#ffd364" stroke="#ad761e" /></G>)}
  </Svg>;
}

/** A small painted tag, used for section labels and statuses. */
function Tag({ children, tone = 'red' }: { children: string; tone?: 'red' | 'teal' }) {
  return <View style={{ alignSelf: 'flex-start', backgroundColor: tone === 'red' ? paint.red : paint.teal, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 3 }}>
    <Text style={{ color: paint.cream, fontSize: 11, fontWeight: 'bold', letterSpacing: 1.2 }}>{children}</Text>
  </View>;
}

/** A price on a coin-pack row: a pressable teal pill, or a quiet note when the App Store is not reachable. */
function Price({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ minWidth: 92, minHeight: 40, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center',
      backgroundColor: disabled ? 'transparent' : paint.teal, borderWidth: 2, borderColor: disabled ? paint.edge : '#e6c895',
      borderStyle: disabled ? 'dashed' : 'solid', opacity: pressed ? .85 : 1 })}>
    <Text style={[menu.lettering, { fontStyle: 'normal', fontSize: disabled ? 14 : 17, color: disabled ? '#8a6a45' : paint.cream }]}>{label}</Text>
  </Pressable>;
}

/** The Harbor Shop: the Kelp Reach map pack, the Deck Locker, coin packs and Restore Purchases. */
export function ShopScreen({ s, shop, onKelp }: { s: Save; shop: Store; onKelp: () => void }) {
  const { loadPrices } = shop;
  useEffect(() => { void loadPrices(); }, [loadPrices]);
  const mapOwned = shop.owned.includes(mapPackID) || !!s.mapPack;
  const buyLabel = (id: string) => shop.busy === id ? 'Waiting for the App Store…'
    : shop.prices[id] ? 'Buy · ' + shop.prices[id] : 'Checking price…';
  return <ScrollView contentContainerStyle={{ gap: 12, paddingHorizontal: 13, paddingTop: 14, paddingBottom: 24 }}>
    <Sign icon="chart">Harbor Shop</Sign>

    <View style={[menu.paper, { padding: 0, gap: 0, overflow: 'hidden', borderWidth: 2 }]} accessibilityLabel={'Kelp Reach map pack' + (mapOwned ? ', charted' : '')}>
      <View style={{ height: 128, borderBottomWidth: 2, borderColor: paint.edge }}>
        <Image accessible={false} source={require('../assets/menus/chart-kelp.jpg')} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
        <View style={{ position: 'absolute', top: 10, left: 10 }}><Tag>MAP PACK</Tag></View>
        {mapOwned && <View style={{ position: 'absolute', top: 10, right: 10 }}><Tag tone="teal">CHARTED ✓</Tag></View>}
      </View>
      <View style={{ padding: 12, gap: 7 }}>
        <Text style={[menu.lettering, { fontSize: 25 }]}>Kelp Reach</Text>
        <Text style={menu.note}>North of the lighthouse, cold water pours over a kelp forest and a drowned quarry. Chart new waters with their own fish and a new story chapter.</Text>
        <Text style={[menu.note, { fontSize: 12.5, opacity: 0.75 }]}>Opens the moment you buy it: a free charter boat at the pier runs you up to the reach and back. A one-time purchase that stays with your Apple Account.</Text>
        {mapOwned ? <MarketButton onPress={onKelp}>Sail to the charter</MarketButton>
          : shop.available ? <MarketButton disabled={!shop.prices[mapPackID] || !!shop.busy} onPress={() => void shop.buy(mapPackID)}>{buyLabel(mapPackID)}</MarketButton>
          : <Text style={[menu.note, { fontStyle: 'italic', textAlign: 'center', paddingVertical: 4 }]}>Available in the iOS app</Text>}
        {!shop.available && !mapOwned && shop.canPreview &&
          <MarketButton minor onPress={() => transact((x) => ({ ...x, mapPack: true }))}>Preview · test builds only</MarketButton>}
        {!shop.available && !!s.mapPack && shop.canPreview &&
          <MarketButton minor onPress={() => transact((x) => ({ ...x, mapPack: undefined }))}>End the Kelp Reach preview</MarketButton>}
      </View>
    </View>

    <DeckLocker store={shop.locker} gear={s} restore={false} />

    <View style={[menu.paper, { gap: 0, paddingBottom: 4 }]}>
      <Text style={[menu.lettering, { fontSize: 22 }]}>Coins</Text>
      <Text style={[menu.note, { fontSize: 13, opacity: 0.8, marginBottom: 6 }]}>Straight into your purse, to spend anywhere in the harbor.</Text>
      {coinPackIds.map((pack) => {
        const p = coinPacks[pack];
        return <View key={pack} style={[u.spread, { gap: 10, paddingVertical: 9, borderTopWidth: 1, borderColor: '#e2c69c' }]} accessibilityLabel={p.name + ', ' + p.coins + ' coins'}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#f6dcae', borderWidth: 1, borderColor: paint.edge, alignItems: 'center', justifyContent: 'center' }}>
            <Stack pack={pack} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[menu.lettering, { fontSize: 18 }]}>{p.name}</Text>
            <Text style={[menu.note, { fontWeight: 'bold', color: '#a0661c' }]}>{p.coins.toLocaleString() + ' coins'}</Text>
          </View>
          <Price disabled={!shop.available || !shop.prices[p.id] || !!shop.busy} onPress={() => void shop.buyCoins(pack)}
            label={!shop.available ? 'iOS app' : shop.busy === p.id ? 'Waiting…' : shop.prices[p.id] ?? '…'} />
        </View>;
      })}
    </View>

    {!!shop.notice && <Text style={[menu.paper, menu.note, { textAlign: 'center', color: paint.deep }]} accessibilityLiveRegion="polite">{shop.notice}</Text>}
    {shop.available && <MarketButton minor disabled={!!shop.busy} onPress={() => void shop.restore()}>
      {shop.busy === 'restore' ? 'Restoring…' : 'Restore purchases'}
    </MarketButton>}
    <View style={{ alignSelf: 'center', backgroundColor: 'rgba(6,63,66,0.72)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}>
      <Text style={[u.small, { textAlign: 'center', color: paint.cream }]}>Payment is handled by the App Store. Coin packs are used up when bought and are not restored.</Text>
    </View>
  </ScrollView>;
}
