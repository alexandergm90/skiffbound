import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import { coinPacks, creditPurchase, lockerID, mapPackID, wasCredited, type CoinPack } from './shop';
import { latestSave as current, savedToDisk, transact as save } from './store';

type BuyResult = 'owned' | 'credit' | 'pending' | 'cancelled' | 'unavailable' | 'unverified';
interface SaltwaterStore {
  owned(): Promise<string[]>;
  pendingCredits(): Promise<{ id: string; productID: string }[]>;
  prices(): Promise<Record<string, string>>;
  buy(productID: string): Promise<BuyResult>;
  finish(transactionID: string): Promise<boolean>;
  restore(): Promise<string[]>;
  addListener(event: 'ownershipChanged' | 'creditsReady', cb: () => void): { remove(): void };
}
const native =
  Platform.OS === 'ios'
    ? requireOptionalNativeModule<SaltwaterStore>('SaltwaterStore')
    : null;

const names: Record<string, string> = {
  [lockerID]: 'Deck Locker',
  [mapPackID]: 'Kelp Reach',
  ...Object.fromEntries(Object.values(coinPacks).map((p) => [p.id, p.name])),
};

/**
 * Credits every verified coin pack the App Store has delivered and not yet finished, then finishes each one.
 * The save remembers credited transaction IDs, so a redelivery after a crash never pays twice.
 */
async function settleCredits(): Promise<number> {
  if (!native) return 0;
  let coins = 0;
  for (const { id, productID } of await native.pendingCredits()) {
    const before = current().coins;
    if (!wasCredited(current(), id)) save((s) => creditPurchase(s, id, productID));
    coins += current().coins - before;
    // Finish only once the save holds the credit; a failed save leaves it for the next launch.
    if (wasCredited(current(), id) && savedToDisk()) await native.finish(id);
  }
  return coins;
}

export function useStore() {
  const canPreview = !native && (Platform.OS === 'web' || isRunningInExpoGo());
  const [preview, setPreview] = useState(false);
  const [owned, setOwned] = useState<string[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null),
    [notice, setNotice] = useState('');
  const running = useRef(false),
    revision = useRef(0);
  const refresh = useCallback(async () => {
    const attempt = ++revision.current;
    if (!native) return;
    const value = await native.owned();
    if (attempt === revision.current) setOwned(value);
  }, []);
  // The campaign gates Kelp Reach on a flag in the save; keep it in step with the App Store entitlement.
  useEffect(() => {
    if (!native) return;
    const has = owned.includes(mapPackID);
    if (!!current().mapPack !== has) save((s) => ({ ...s, mapPack: has || undefined }));
  }, [owned]);
  useEffect(() => {
    if (!native) return;
    const check = () => { void refresh().catch(() => {}); };
    const credit = () => {
      void settleCredits().then((n) => { if (n) setNotice(n.toLocaleString() + ' coins added to your purse.'); }).catch(() => {});
    };
    const subs = [native.addListener('ownershipChanged', check), native.addListener('creditsReady', credit)];
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') { check(); credit(); }
    });
    check(); credit();
    return () => {
      subs.forEach((s) => s.remove());
      appState.remove();
      revision.current++;
    };
  }, [refresh]);
  const loadPrices = useCallback(async () => {
    if (!native) return;
    try {
      const value = await native.prices();
      setPrices(value);
      if (!Object.keys(value).length) setNotice('The shop is unavailable in this storefront.');
    } catch {
      setNotice('Connect to the App Store to check prices.');
    }
  }, []);
  async function run(kind: 'restore' | string) {
    if (!native || running.current) return;
    running.current = true;
    setBusy(kind);
    setNotice('');
    try {
      if (kind === 'restore') {
        const found = await native.restore();
        setOwned(found);
        setNotice(found.length ? 'Purchases restored: ' + found.map((id) => names[id] ?? id).join(', ') + '.' : 'No purchases were found for this Apple Account.');
      } else {
        const result = await native.buy(kind);
        if (result === 'credit') {
          const n = await settleCredits();
          setNotice(n ? n.toLocaleString() + ' coins added to your purse.' : 'Payment received. Your coins will arrive shortly.');
        } else {
          const messages: Record<BuyResult, string> = {
            owned: (names[kind] ?? 'Purchase') + ' unlocked.',
            credit: '',
            pending: 'Waiting for purchase approval.',
            cancelled: 'Purchase cancelled.',
            unavailable: 'This product is currently unavailable.',
            unverified: 'Apple could not verify this purchase.',
          };
          setNotice(messages[result]);
        }
      }
      await refresh();
    } catch {
      setNotice('The App Store could not complete the request. Try again when connected.');
    } finally {
      running.current = false;
      setBusy(null);
    }
  }
  const lockerOwned = owned.includes(lockerID);
  return {
    available: !!native,
    /** Product IDs owned through the App Store. */
    owned,
    prices,
    busy,
    notice,
    loadPrices,
    buy: (productID: string) => run(productID),
    buyCoins: (pack: CoinPack) => run(coinPacks[pack].id),
    restore: () => run('restore'),
    canPreview,
    // The Deck Locker's original fields, used by the Boat Bench and the bay.
    locker: {
      available: !!native,
      owned: lockerOwned,
      price: prices[lockerID] ?? null,
      busy: busy !== null,
      notice,
      loadPrice: loadPrices,
      transact: (kind: 'buy' | 'restore') => run(kind === 'buy' ? lockerID : 'restore'),
      canPreview,
      preview,
      startPreview: () => setPreview(canPreview),
      endPreview: () => setPreview(false),
    },
  };
}
export type Store = ReturnType<typeof useStore>;
export type LockerStore = Store['locker'];
