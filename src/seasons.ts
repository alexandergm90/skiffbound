import type { Fish } from './catalog.ts';
import type { Catch, Save } from './campaign.ts';
import { renownLevel } from './board.ts';

// The harbor year: four seasons of seven fishing days. Each season puts five or six species in season.
// In-season fish sell for more, lead the Harbor Board and bite more often on the Far Banks.
// Landing enough of them before the season turns earns a pennant and a purse that grows every year.
export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export const seasonLength = 7;
export const seasonGoal = 5;
export const seasonRate = 1.2;
export const seasons: Record<SeasonId, { name: string; run: string; fish: Fish[] }> = {
  spring: { name: 'Spring', run: 'The mackerel run', fish: ['mackerel', 'bream', 'garfish', 'squid', 'amberjack', 'halibut'] },
  summer: { name: 'Summer', run: 'Bluewater summer', fish: ['sardine', 'bonito', 'swordfish', 'bluefin', 'permit', 'wrasse'] },
  autumn: { name: 'Autumn', run: 'The bass tides', fish: ['bass', 'mullet', 'redDrum', 'trout', 'thresher', 'pollack'] },
  winter: { name: 'Winter', run: 'Deep winter', fish: ['grouper', 'flounder', 'tilefish', 'snook', 'blueShark', 'arrowSquid', 'cod'] },
};
const order: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

/** `won` lists the season of each pennant, oldest first (the latest dozen). Older saves only have the count. */
export interface SeasonBook { id: number; tally: number; done?: true; pennants: number; won?: SeasonId[] }
const pennantHistory = 12;

export function calendar(day: number) {
  const index = Math.floor((Math.max(1, day) - 1) / seasonLength);
  const id = order[index % 4];
  return { index, id, ...seasons[id], year: Math.floor(index / 4) + 1, day: (day - 1) % seasonLength + 1,
    left: seasonLength - ((day - 1) % seasonLength) };
}
export const inSeason = (day: number, k: Fish) => calendar(day).fish.includes(k);
/** The purse grows each harbor year and with Harbor Board renown, so it stays worth chasing late in the game. */
export const seasonPurse = (year: number, level = 0) => Math.round((50 + 25 * year) * (1 + 0.25 * level));

/** The season book for the current day, rolled over when the season has turned. */
export function currentBook(s: Save): SeasonBook {
  const { index } = calendar(s.day);
  const book = s.season;
  return book?.id === index ? book : { id: index, tally: 0, pennants: book?.pennants ?? 0, ...(book?.won ? { won: book.won } : {}) };
}

/** Counts in-season fish brought home on the day they were caught and pays the purse once per season. */
export function tallySeason(s: Save, catches: readonly Catch[], next: Save): Save {
  const book = currentBook(s);
  const landed = catches.filter((c) => inSeason(s.day, c.species)).length;
  if (!landed && s.season?.id === book.id) return next;
  const tally = book.tally + landed;
  const earned = !book.done && tally >= seasonGoal;
  return {
    ...next,
    coins: next.coins + (earned ? seasonPurse(calendar(s.day).year, renownLevel(s.board?.renown ?? 0)) : 0),
    season: { ...book, tally, ...(earned || book.done ? { done: true as const } : {}), pennants: book.pennants + Number(earned),
      ...(earned ? { won: [...(book.won ?? []), calendar(s.day).id].slice(-pennantHistory) } : {}) },
  };
}

/** Bias a species pick toward fish in season. Returns the in-season option about two times in five. */
export function seasonalPick(day: number, pool: readonly Fish[], roll: number, fallback: Fish) {
  const local = pool.filter((k) => inSeason(day, k));
  return local.length && roll % 5 < 2 ? local[(roll >>> 3) % local.length] : fallback;
}
