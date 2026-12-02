import type { Fish } from './catalog.ts';
import type { Catch, Save } from './campaign.ts';
import { topUpCost } from './market.ts';

// Rebuilding Old Harbor is the long-term use for coins. Each building has three levels.
// A level costs coins, a delivery of fish from the stall and a minimum Harbor Board renown level.
// The renown gates stay low (at most level 4) so coins, not renown, set the pace of the rebuild.
export type Building = 'market' | 'smokehouse' | 'inn' | 'lighthouse' | 'chandlery';
export interface Tier { coins: number; fish: [Fish, number][]; renown: number; perk: string }
export interface Works { name: string; blurb: string; tiers: [Tier, Tier, Tier] }

export const works: Record<Building, Works> = {
  market: { name: 'Fish market awning', blurb: 'Shade and fresh ice let the stall ask more for every fish.', tiers: [
    { coins: 90, fish: [['mackerel', 3]], renown: 0, perk: 'Fish sell for 5% more.' },
    { coins: 380, fish: [['bream', 3], ['bass', 2]], renown: 1, perk: 'Fish sell for 10% more.' },
    { coins: 1150, fish: [['grouper', 2], ['bonito', 2]], renown: 3, perk: 'Fish sell for 15% more.' },
  ] },
  smokehouse: { name: 'Smokehouse', blurb: 'Cures the harbor’s catch and pays you a share after every fishing day.', tiers: [
    { coins: 140, fish: [['sardine', 4]], renown: 0, perk: '8 coins after every fishing day.' },
    { coins: 520, fish: [['mackerel', 4], ['mullet', 3]], renown: 2, perk: '18 coins after every fishing day.' },
    { coins: 1500, fish: [['bluefin', 1]], renown: 4, perk: '35 coins after every fishing day.' },
  ] },
  inn: { name: 'Harbor inn', blurb: 'More visitors in town means richer Harbor Board jobs.', tiers: [
    { coins: 160, fish: [['bream', 2]], renown: 0, perk: 'Board jobs pay 5% more.' },
    { coins: 600, fish: [['grouper', 1], ['squid', 2]], renown: 2, perk: 'Board jobs pay 10% more.' },
    { coins: 1700, fish: [['swordfish', 1], ['amberjack', 1]], renown: 4, perk: 'Board jobs pay 15% more.' },
  ] },
  lighthouse: { name: 'Lighthouse', blurb: 'A working light lets customers wait longer for their order.', tiers: [
    { coins: 200, fish: [['bass', 2]], renown: 1, perk: 'Board deadlines are 1 day longer.' },
    { coins: 700, fish: [['tilefish', 1], ['blueShark', 1]], renown: 2, perk: 'Board deadlines are 2 days longer.' },
    { coins: 1900, fish: [['permit', 1], ['redDrum', 1]], renown: 4, perk: 'Board deadlines are 3 days longer.' },
  ] },
  chandlery: { name: 'Chandlery', blurb: 'A proper scrap buyer pays more for what you haul from the water.', tiers: [
    { coins: 110, fish: [['garfish', 2]], renown: 0, perk: 'Junk sells for 3 coins more per piece.' },
    { coins: 420, fish: [['flounder', 3]], renown: 1, perk: 'Junk sells for 6 coins more per piece.' },
    { coins: 1250, fish: [['snook', 1], ['trout', 2]], renown: 3, perk: 'Junk sells for 10 coins more per piece.' },
  ] },
};
export const buildingIds = Object.keys(works) as Building[];

export const builtLevel = (s: Save, b: Building) => s.harbor?.[b] ?? 0;
export const nextTier = (s: Save, b: Building): Tier | undefined => works[b].tiers[builtLevel(s, b)];
export const harborProgress = (s: Save) => buildingIds.reduce((n, b) => n + builtLevel(s, b), 0);
export const harborComplete = (s: Save) => harborProgress(s) === buildingIds.length * 3;

/** The unreserved fish a level would use, smallest first so trophies stay in the tray. */
export function buildPicks(s: Save, b: Building): Catch[][] {
  const tier = nextTier(s, b);
  return (tier?.fish ?? []).map(([k, n]) => s.stock
    .filter((c) => c.species === k && c.reserved === null)
    .sort((a, b) => a.kg - b.kg)
    .slice(0, n));
}
/** Coins the fish market wants for the fish this level is still missing; undefined if one was never caught. */
export const buildTopUp = (s: Save, b: Building) => {
  const tier = nextTier(s, b);
  return tier ? topUpCost(s, tier.fish, buildPicks(s, b)) : undefined;
};
/** With `topUp`, missing fish are bought at the fish market as part of the build. */
export function canBuild(s: Save, b: Building, level: number, topUp = false) {
  const tier = nextTier(s, b);
  if (!tier || s.trip || level < tier.renown) return false;
  if (!topUp) return s.coins >= tier.coins && buildPicks(s, b).every((list, i) => list.length >= tier.fish[i][1]);
  const extra = buildTopUp(s, b);
  return extra !== undefined && s.coins >= tier.coins + extra;
}
/** Buildings whose next level the skipper could fund once docked: the coins, the fish in the tray and the renown are all there. */
export const readyWorks = (s: Save, level: number) => buildingIds.filter((b) => canBuild({ ...s, trip: null }, b, level));
/** `level` is the skipper's Harbor Board renown level. */
export function build(s: Save, b: Building, level: number, topUp = false): Save {
  const tier = nextTier(s, b);
  if (!tier || !canBuild(s, b, level, topUp)) return s;
  const used = new Set(buildPicks(s, b).flat().map((c) => c.id));
  return {
    ...s,
    coins: s.coins - tier.coins - (topUp ? buildTopUp(s, b) ?? 0 : 0),
    stock: s.stock.filter((c) => !used.has(c.id)),
    harbor: { ...s.harbor, [b]: builtLevel(s, b) + 1 },
  };
}

// Perks read by the stall, the salvage counter, docking and the Harbor Board.
export const marketRate = (s: Save) => 1 + 0.05 * builtLevel(s, 'market');
export const smokehouseIncome = (s: Save) => [0, 8, 18, 35][builtLevel(s, 'smokehouse')];
export const innRate = (s: Save) => 1 + 0.05 * builtLevel(s, 'inn');
export const lighthouseDays = (s: Save) => builtLevel(s, 'lighthouse');
export const chandleryBonus = (s: Save) => [0, 3, 6, 10][builtLevel(s, 'chandlery')];
