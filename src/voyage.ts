import { capacity, coreSpecies as species, fish, price, type Fish } from './catalog.ts';
import { mix } from './seaFinds.ts';
import { refreshBoard } from './board.ts';
import { smokehouseIncome } from './harbor.ts';
import { seasonalPick, tallySeason } from './seasons.ts';
import { harborSightings, todayAtSea, type Catch, type Save } from './campaign.ts';

// Far Banks voyages: an endless run of forked stops beyond the Outer Banks.
// Every stop costs ice. Further out the fish are rarer, heavier and earn a far-water premium.
// Running out of ice warms the hold: every block you are short cuts the whole catch to 60% of its value.
export type StopKind = 'school' | 'birds' | 'wreck' | 'trawler' | 'squall' | 'legend';
export interface Stop { kind: StopKind; name: string; ice: number; casts: number }
export interface Bite { species: Fish; kg: number }
export interface Voyage {
  id: number;
  seed: number;
  leg: number;
  ice: number;
  /** Ice blocks bought at the harbor, refunded with the provisions if the voyage turns back at once. */
  bought?: number;
  warm: number;
  room: number;
  hold: Catch[];
  at: Stop | null;
  casts: number;
  bite: Bite | null;
  choices: Stop[];
  coins: number;
  note: string;
}
export interface FarBanks { voyages: number; deepest: number; legends: number }

export const provisions = 25;
/** Extra ice blocks bought before a voyage: coins each, and how many the hold can take. */
export const icePrice = 15;
export const maxExtraIce = 3;
export const voyageOpen = (s: Save) => !!s.captain?.permit && s.gear.includes('motor');
export const startingIce = (s: Save) => 3 + Number(s.gear.includes('cooler'));
export const premiumFor = (k: Fish, leg: number) => Math.round(fish[k].value * 0.1 * leg);
export const warmRate = (warm: number) => Math.pow(0.6, warm);
/** What a fish from the hold will fetch at the stall, before market and season bonuses. */
export const holdValue = (c: Catch, warm: number) => Math.round((price(c.species, c.kg) + (c.premium ?? 0)) * warmRate(warm));

const marks = ['Gannet', 'Kittiwake', 'Lantern', 'Salt', 'Widow’s', 'Driftwood', 'Cormorant', 'Copper', 'Blue', 'Long'];
const places = ['Shoal', 'Ledge', 'Rise', 'Bank', 'Trench', 'Reach', 'Shelf', 'Grounds', 'Hole', 'Spur'];
export const stopInfo: Record<StopKind, { title: string; text: string }> = {
  school: { title: 'Feeding school', text: 'Two casts at fish holding over the bank.' },
  birds: { title: 'Birds working', text: 'Three casts at bigger fish driving bait. Uses more ice.' },
  wreck: { title: 'Drifting wreckage', text: 'Haul salvage aboard for coins and junk.' },
  trawler: { title: 'Trawler rendezvous', text: 'A crew trades you two blocks of ice.' },
  squall: { title: 'Squall line', text: 'Run before the storm and gain two legs of distance.' },
  legend: { title: 'Legend water', text: 'One cast at an oversized fish. Every species has a legend somewhere out here.' },
};

/** Species reachable at a given distance, cheapest first. Pools slide toward the rarest fish. */
export function poolAt(leg: number) {
  const sorted = [...species].sort((a, b) => fish[a].value - fish[b].value);
  const start = Math.min(sorted.length - 6, Math.max(0, (leg - 1) * 3));
  return sorted.slice(start, start + 8);
}
function roll(seed: number, leg: number, salt: number) {
  return mix(seed ^ Math.imul(leg + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b));
}
export function routeAt(seed: number, leg: number): Stop[] {
  const out: Stop[] = [];
  for (let i = 0; i < 2; i++) {
    const r = roll(seed, leg, i);
    // The two headings of a fork never share a name.
    let mark = r % marks.length;
    if (out[0]?.name.startsWith(marks[mark] + ' ')) mark = (mark + 1) % marks.length;
    const name = marks[mark] + ' ' + places[(r >>> 8) % places.length];
    if (i === 1 && leg % 5 === 0) { out.push({ kind: 'legend', name: name.replace(/\S+$/, 'Deep'), ice: 2, casts: 1 }); continue; }
    const kinds: StopKind[] = ['school', 'school', 'school', 'wreck', ...(leg > 1 ? ['birds', 'birds', 'trawler', 'squall'] as const : [])];
    let kind = kinds[(r >>> 16) % kinds.length];
    if (kind === out[0]?.kind) kind = kind === 'school' ? 'wreck' : 'school';
    out.push({ kind, name, ice: kind === 'birds' || kind === 'squall' ? 2 : kind === 'trawler' ? 0 : 1,
      casts: kind === 'school' ? 2 : kind === 'birds' ? 3 : 0 });
  }
  return out;
}
export function biteAt(v: Voyage, salt: number, day = 0): Bite {
  const legend = v.at?.kind === 'legend';
  // Legend water can hold a giant of any species, so every Legend medal is reachable.
  const pool = legend ? species : poolAt(v.leg + Number(v.at?.kind === 'birds'));
  const r = roll(v.seed, v.leg, 100 + salt);
  const k = legend || !day ? pool[r % pool.length] : seasonalPick(day, pool, r >>> 4, pool[r % pool.length]);
  const [lo, hi] = fish[k].kg;
  const t = ((r >>> 8) % 10007) / 10007;
  const kg = legend ? hi * (1.05 + 0.2 * t) : lo + (hi - lo) * Math.pow(t, 1 / (1 + 0.2 * v.leg));
  return { species: k, kg: Math.round(kg * 100) / 100 };
}

export function startVoyage(s: Save, locker = false, extraIce = 0): Save {
  const extra = Math.max(0, Math.min(maxExtraIce, Math.floor(extraIce) || 0));
  const cost = provisions + extra * icePrice;
  if (s.trip || s.voyage || !voyageOpen(s) || s.coins < cost) return s;
  const id = s.serial + 1;
  const seed = mix(s.seed ^ Math.imul((s.farBanks?.voyages ?? 0) + 1, 0x27d4eb2f));
  return {
    ...s,
    serial: id,
    coins: s.coins - cost,
    voyage: { id, seed, leg: 0, ice: startingIce(s) + extra, bought: extra, warm: 0, room: capacity(s, locker), hold: [], at: null,
      casts: 0, bite: null, choices: routeAt(seed, 1), coins: 0, note: 'The harbor drops astern. Pick a heading.' },
  };
}

export function chooseStop(s: Save, index: number): Save {
  const v = s.voyage, stop = v?.choices[index];
  if (!v || !stop || v.at) return s;
  const short = Math.max(0, stop.ice - v.ice);
  let next: Voyage = { ...v, leg: v.leg + 1, ice: Math.max(0, v.ice - stop.ice), warm: v.warm + short, choices: [] };
  let salvage = s.salvage, coins = s.coins;
  const r = roll(v.seed, next.leg, 50);
  if (stop.kind === 'wreck') {
    const found = 8 + 4 * next.leg + (r % 9);
    const items = ['boot', 'spoon', 'block'] as const;
    const item = items[(r >>> 8) % items.length];
    coins += found;
    salvage = { ...(salvage ?? { junk: {}, chests: [], relics: [], dryHauls: 0 }) };
    salvage.junk = { ...salvage.junk, [item]: (salvage.junk[item] ?? 0) + 1 };
    next = { ...next, coins: v.coins + found, note: 'You haul in ' + found + ' coins of brass and a piece of junk.' };
  } else if (stop.kind === 'trawler') next = { ...next, ice: next.ice + 2, note: 'The trawler crew passes over two blocks of ice.' };
  else if (stop.kind === 'squall') next = { ...next, leg: next.leg + 2, note: 'The squall throws you two legs farther out.' };
  else next = { ...next, at: stop, casts: stop.casts, note: '' };
  if (short) next = { ...next, note: 'Out of ice. The hold is warming and the premium halves. ' + next.note };
  next = next.at ? { ...next, bite: biteAt(next, 0, s.day) } : { ...next, choices: routeAt(v.seed, next.leg + 1) };
  return { ...s, coins, salvage, voyage: next };
}

/** Records the outcome of the fight at the current stop. */
export function resolveCast(s: Save, landed: boolean): Save {
  const v = s.voyage;
  if (!v?.at || !v.bite || v.casts <= 0) return s;
  let next: Save = s;
  let hold = v.hold, note = landed ? '' : 'That one got away.';
  if (landed && hold.length < v.room) {
    const id = s.serial + 1, b = v.bite, old = s.log[b.species];
    const c: Catch & { premium: number } = { id, species: b.species, kg: b.kg, reserved: null, premium: premiumFor(b.species, v.leg) };
    hold = [...hold, c];
    note = fish[b.species].name + ' · ' + b.kg.toFixed(2) + ' kg' + (old && b.kg > old.best ? ' · new best!' : '');
    next = { ...s, serial: id, log: { ...s.log, [b.species]: { ...old, firstDay: old?.firstDay ?? s.day,
      firstKg: old?.firstKg ?? b.kg, best: Math.max(old?.best ?? 0, b.kg), count: (old?.count ?? 0) + 1 } } };
    if (v.at.kind === 'legend') next = { ...next, farBanks: { ...farBanks(next), legends: farBanks(next).legends + 1 } };
  }
  const casts = v.casts - 1;
  const full = hold.length >= v.room;
  const done = casts <= 0 || full;
  const voyage: Voyage = done
    ? { ...v, hold, casts: 0, at: null, bite: null, choices: routeAt(v.seed, v.leg + 1), note: note + (full ? ' The hold is full.' : '') }
    : { ...v, hold, casts, bite: biteAt(v, v.casts, s.day), note };
  return { ...next, voyage };
}
export function leaveStop(s: Save): Save {
  const v = s.voyage;
  if (!v?.at) return s;
  return { ...s, voyage: { ...v, at: null, casts: 0, bite: null, choices: routeAt(v.seed, v.leg + 1), note: '' } };
}
const farBanks = (s: Save): FarBanks => s.farBanks ?? { voyages: 0, deepest: 0, legends: 0 };

/** Sails home: the hold joins the stall tray with its far-water premium and the fishing day ends. */
export function headHome(s: Save): Save {
  const v = s.voyage;
  if (!v || v.at) return s;
  // Turning back before the first stop costs nothing and keeps the fishing day.
  if (!v.leg) return { ...s, voyage: null, coins: s.coins + provisions + (v.bought ?? 0) * icePrice };
  // A warm hold spoils the whole catch, so the premium carries the loss and can go below zero.
  const catches = v.hold.map((c) => ({ ...c, premium: holdValue(c, v.warm) - price(c.species, c.kg) }));
  const stats = farBanks(s);
  let next: Save = {
    ...s,
    voyage: null,
    stock: [...s.stock, ...catches],
    day: s.day + 1,
    lastLanding: catches.map((c) => c.id),
    coins: s.coins + smokehouseIncome(s),
    farBanks: { ...stats, voyages: stats.voyages + 1, deepest: Math.max(stats.deepest, v.leg) },
  };
  next = { ...next, chalkboard: harborSightings(next), waterDay: todayAtSea(next) };
  return refreshBoard(tallySeason(s, catches, next));
}
