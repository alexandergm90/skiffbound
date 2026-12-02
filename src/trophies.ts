import { fish, species, type Fish } from './catalog.ts';
import type { Save } from './campaign.ts';

// Weight medals for every species, read from the best weight in the Catch Log.
// Legend weights are heavier than any ordinary fish of the species and only come from Far Banks legend water.
export const medals = ['None', 'Bronze', 'Silver', 'Gold', 'Legend'] as const;
export type Medal = 0 | 1 | 2 | 3 | 4;
const cuts = [0.5, 0.7, 0.88];
const base = [0, 8, 20, 45, 120];

export function medalFor(k: Fish, kg: number): Medal {
  const [lo, hi] = fish[k].kg;
  if (kg > hi) return 4;
  // A hair of tolerance so the exact medal weight always counts.
  const f = (kg - lo) / (hi - lo) + 1e-9;
  return (f >= cuts[2] ? 3 : f >= cuts[1] ? 2 : f >= cuts[0] ? 1 : 0) as Medal;
}
/** The weight that earns a medal, or undefined for Legend, which only needs to beat the top of the range. */
export function medalWeight(k: Fish, m: Medal) {
  const [lo, hi] = fish[k].kg;
  return m === 4 ? hi : lo + (hi - lo) * cuts[m - 1];
}
export const bounty = (k: Fish, m: Medal) => Math.round(base[m] * (1 + fish[k].value / 60));
export const earnedMedal = (s: Save, k: Fish): Medal => s.log[k] ? medalFor(k, s.log[k]!.best) : 0;

/** Medals earned in the log but not yet mounted on the trophy wall, with the bounty each one pays. */
export function unclaimed(s: Save) {
  const out: { species: Fish; medal: Medal; coins: number }[] = [];
  for (const k of species) {
    const earned = earnedMedal(s, k);
    for (let m = (s.trophies?.[k] ?? 0) + 1; m <= earned; m++) out.push({ species: k, medal: m as Medal, coins: bounty(k, m as Medal) });
  }
  return out;
}
export function mountTrophies(s: Save): Save {
  const list = unclaimed(s);
  if (!list.length || s.trip) return s;
  const trophies = { ...s.trophies };
  for (const t of list) trophies[t.species] = Math.max(trophies[t.species] ?? 0, t.medal);
  return { ...s, trophies, coins: s.coins + list.reduce((n, t) => n + t.coins, 0) };
}
export const medalCount = (s: Save) => species.reduce((n, k) => n + (s.trophies?.[k] ?? 0), 0);
