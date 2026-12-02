import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { capacity } from './catalog';
import { MarketButton, menu, paint } from './HarborMenu';
import type { LockerStore } from './purchases';

/** A row of catch slots: the hold you have, then the two the locker adds. */
function Slots({ now, fitted }: { now: number; fitted: number }) {
  return <View style={{ flexDirection: 'row', gap: 5, flexWrap: 'wrap' }}>
    {Array.from({ length: fitted }, (_, i) => {
      const extra = i >= now;
      return <View key={i} style={{ width: 26, height: 18, borderRadius: 5, borderWidth: 2,
        borderStyle: extra ? 'dashed' : 'solid', borderColor: extra ? paint.red : paint.teal,
        backgroundColor: extra ? '#f6d9b5' : paint.ice }} />;
    })}
  </View>;
}

/** A small deck locker: a slatted chest with a brass hasp. */
function Chest() {
  return <Svg width={52} height={44} viewBox="0 0 52 44">
    <Rect x={3} y={14} width={46} height={27} rx={4} fill="#b86d3c" stroke="#5c3418" strokeWidth={2} />
    <Path d="M3 14q23-14 46 0" fill="#c98049" stroke="#5c3418" strokeWidth={2} />
    <Path d="M4 24h44M4 33h44" stroke="#8a4c25" strokeWidth={2} />
    <Rect x={21} y={18} width={10} height={12} rx={2} fill="#e5b04a" stroke="#7a5214" strokeWidth={1.5} />
  </Svg>;
}

export function DeckLocker({
  store,
  gear,
  restore = true,
}: {
  store: LockerStore;
  gear: Parameters<typeof capacity>[0];
  /** Off where the screen has its own Restore purchases button. */
  restore?: boolean;
}) {
  const { loadPrice, owned } = store;
  useEffect(() => {
    if (!owned) void loadPrice();
  }, [loadPrice, owned]);
  const now = capacity(gear);
  const fitted = capacity(gear, true);
  return (
    <View style={[menu.paper, { gap: 9 }]} accessibilityLabel={'Deck Locker' + (owned ? ', installed' : '')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Chest />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[menu.lettering, { fontSize: 22 }]}>Deck Locker</Text>
          <Text style={menu.note}>Two permanent catch slots, so the skiff carries {fitted} fish per trip.</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Slots now={owned ? fitted : now} fitted={fitted} />
        <Text style={[menu.note, { fontSize: 13 }]}>{owned ? fitted + ' slots' : now + ' → ' + fitted + ' slots'}</Text>
      </View>
      {owned ? (
        <Text style={[menu.note, { fontWeight: 'bold', color: paint.teal }]}>Installed on your skiff</Text>
      ) : store.available ? (
        store.price ? (
          <MarketButton disabled={store.busy} onPress={() => void store.transact('buy')}>
            {'Buy Deck Locker · ' + store.price}
          </MarketButton>
        ) : (
          <MarketButton minor disabled={store.busy} onPress={() => void loadPrice()}>
            Check App Store price
          </MarketButton>
        )
      ) : store.canPreview ? (
        <>
          <Text style={[menu.note, { fontSize: 13, opacity: 0.8 }]}>
            Try the extra room for one trip. Apple handles purchases in the iOS app.
          </Text>
          <MarketButton minor disabled={store.preview} onPress={store.startPreview}>
            {store.preview ? 'Preview fitted for next trip' : 'Preview locker for one trip'}
          </MarketButton>
        </>
      ) : (
        <Text style={[menu.note, { fontSize: 13, opacity: 0.8 }]}>Available in the iOS app.</Text>
      )}
      {restore && store.available && !owned && (
        <MarketButton minor disabled={store.busy} onPress={() => void store.transact('restore')}>
          Restore purchases
        </MarketButton>
      )}
      {!!store.notice && (
        <Text accessibilityLiveRegion="polite" style={[menu.note, { fontSize: 13 }]}>
          {store.notice}
        </Text>
      )}
    </View>
  );
}
