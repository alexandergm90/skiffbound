import type { Save } from './campaign.ts';

// The in-app products. Prices come from the App Store; everything else about them lives here.
// Product IDs must match App Store Connect and modules/saltwater-store exactly. Never rename them.
export const lockerID = 'games.charged.skiffbound.decklocker';
export const mapPackID = 'games.charged.skiffbound.kelpreach';
export type CoinPack = 'small' | 'medium' | 'large';
export const coinPacks: Record<CoinPack, { id: string; name: string; coins: number }> = {
  small: { id: 'games.charged.skiffbound.coins.small', name: 'Purse of coins', coins: 500 },
  medium: { id: 'games.charged.skiffbound.coins.medium', name: 'Chest of coins', coins: 1500 },
  large: { id: 'games.charged.skiffbound.coins.large', name: 'Strongbox of coins', coins: 4000 },
};
export const coinPackIds = Object.keys(coinPacks) as CoinPack[];
const coinsFor = (productID: string) => Object.values(coinPacks).find((p) => p.id === productID)?.coins;

/** How many credited transaction IDs a save remembers, so a redelivered transaction never pays twice. */
export const creditMemory = 200;

/**
 * Credits a coin pack transaction to the save. A transaction already credited, or an unknown product,
 * leaves the save unchanged. Works at sea too: coins are not tied to the pier.
 */
export function creditPurchase(s: Save, transactionID: string, productID: string): Save {
  const coins = coinsFor(productID);
  const credited = s.credited ?? [];
  if (!coins || !transactionID || credited.includes(transactionID)) return s;
  return { ...s, coins: s.coins + coins, credited: [...credited, transactionID].slice(-creditMemory) };
}
export const wasCredited = (s: Save, transactionID: string) => !!s.credited?.includes(transactionID);
