import { fish, type Fish } from './catalog.ts';
import type { Catch, Save } from './campaign.ts';

// The fish market: surplus coins can cover fish a harbor build or a boat upgrade is still missing.
// Only species already in the Catch Log can be bought, so story fish still have to be caught first,
// and each one costs three times its listed value.
export const marketMarkup = 3;
export const marketPrice = (k: Fish) => fish[k].value * marketMarkup;

/** The fish a delivery is still short of after the tray's picks, one entry per short line. */
export function shortfall(want: [Fish, number][], picks: Catch[][]): [Fish, number][] {
  return want.flatMap(([k, n], i) => (picks[i]?.length ?? 0) < n ? [[k, n - (picks[i]?.length ?? 0)] as [Fish, number]] : []);
}
/** Coins to buy every missing fish, 0 when nothing is missing, or undefined when a missing species was never caught. */
export function topUpCost(s: Save, want: [Fish, number][], picks: Catch[][]): number | undefined {
  const missing = shortfall(want, picks);
  if (missing.some(([k]) => !s.log[k])) return undefined;
  return missing.reduce((sum, [k, n]) => sum + n * marketPrice(k), 0);
}
