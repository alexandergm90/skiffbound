import { fish, type Fish, type Gear } from './catalog.ts';
import { enterBay, fresh, type Save } from './campaign.ts';
import { echoes } from './needle.ts';
import { renownFor } from './board.ts';
import { calendar, seasonLength } from './seasons.ts';
import { chooseStop, startVoyage } from './voyage.ts';

// Developer-only saves for jumping straight to a chapter of the campaign. Each chapter builds on the one
// before it, so a jump lands with the gear, charts and Catch Log a player would have at that point.
const record = (k: Fish, day: number) => {
  const [lo, hi] = fish[k].kg, kg = Math.round((lo + (hi - lo) * 0.6) * 100) / 100;
  return { firstDay: day, firstKg: kg, best: kg, count: 2 };
};
function step(s: Save, day: number, change: Partial<Save>, caught: Fish[] = [], gear: Gear[] = []): Save {
  return {
    ...s, ...change, day: Math.max(s.day, day),
    gear: [...new Set([...s.gear, ...gear])],
    log: { ...s.log, ...Object.fromEntries(caught.filter((k) => !s.log[k]).map((k) => [k, record(k, day)])) },
  };
}

export const chapters = [
  { id: 'fresh', name: 'New game', note: 'Day 1 at Old Harbor.' },
  { id: 'harbor', name: 'Harbor regular', note: 'Bell hung, first order delivered, Harbor Board open.' },
  { id: 'cove', name: 'Sheltered Cove', note: 'Outboard and reel fitted, cove table delivered.' },
  { id: 'estuary', name: 'Lantern Estuary', note: 'Silver Shoal filed, run pair delivered, cooler and ice.' },
  { id: 'banks', name: 'Outer Banks', note: 'Offshore Permit, tackle bought. Far Banks voyages open.' },
  { id: 'bell', name: 'Bell Buoy', note: 'Gale Cut charted, tilefish landed, depth sounder fitted.' },
  { id: 'reef', name: 'Needle Reef', note: 'Reef charted, amberjack landed, baitfish readings.' },
  { id: 'longfin', name: 'Longfin Channel', note: 'Channel charted, bluefin landed, push pole.' },
  { id: 'flats', name: 'Glassback Flats', note: 'Flats charted, permit landed, tide clock.' },
  { id: 'oyster', name: 'Oyster Race', note: 'Race charted, red drum landed, bow lantern.' },
  { id: 'pilings', name: 'Lamplight Pilings', note: 'Every chapter charted. The end of the story.' },
  { id: 'endless', name: 'Endless game', note: 'Story done, 5,000 coins, Harbor renown 6, half the harbor rebuilt.' },
] as const;
export type ChapterId = typeof chapters[number]['id'];

export function chapterSave(id: ChapterId, seed = 20261128): Save {
  let s: Save = fresh(seed);
  const upTo = chapters.findIndex((c) => c.id === id);
  const reached = (c: ChapterId) => chapters.findIndex((x) => x.id === c) <= upTo;
  if (reached('harbor')) s = step(s, 4, { coins: 60, delivered: 1, hasSteered: true, orders: [{ id: 40, recipe: 'supper' }], serial: 40,
    shed: { yoke: { clean: 31, turns: 0, fitted: true }, clapper: { clean: 31, turns: 0, fitted: true }, site: 'pier' },
    visitedZones: ['Old Harbor', 'The Shallows', 'Harbor Mouth'] }, ['sardine', 'mackerel', 'bream', 'flounder', 'garfish']);
  if (reached('cove')) s = step(s, 8, { coins: 90, delivered: 3, milestone: true, captain: { coveReturn: true },
    visitedZones: ['Old Harbor', 'The Shallows', 'Harbor Mouth', 'Headland Current', 'Sheltered Cove'] },
    ['mullet', 'bass', 'grouper'], ['motor', 'reel']);
  if (reached('estuary')) s = step(s, 12, { coins: 120, delivered: 5, deliveredRunPair: true,
    surveys: { counts: {}, filed: ['silver', 'channel'] } }, ['trout'], ['cooler', 'ice']);
  if (reached('banks')) s = step(s, 16, { coins: 300, delivered: 7,
    captain: { ...s.captain, permit: true, baitShark: true, eventOrders: 2 },
    surveys: { counts: {}, filed: ['silver', 'channel', 'reeds', 'headland'] } },
    ['squid', 'arrowSquid', 'bonito', 'blueShark'], ['jig', 'leader']);
  if (reached('bell')) s = step(s, 20, { captain: { ...s.captain, bankLanded: 2 },
    bell: { galeReturned: true, surveying: true, readings: [0, 1], charted: true, landedBest: record('tilefish', 20).best } },
    ['tilefish', 'swordfish', 'thresher'], ['offshore']);
  if (reached('reef')) s = step(s, 23, { needle: { echoes: echoes.length, baitReadings: true } }, ['amberjack']);
  if (reached('longfin')) s = step(s, 26, { longfin: { charted: true }, flats: { pole: true } }, ['bluefin']);
  if (reached('flats')) s = step(s, 29, { flats: { pole: true, charted: true }, oyster: { clock: true } }, ['permit']);
  if (reached('oyster')) s = step(s, 32, { oyster: { clock: true, charted: true, best: record('redDrum', 32).best }, pilings: { lantern: true } }, ['redDrum']);
  if (reached('pilings')) s = step(s, 35, { pilings: { lantern: true, charted: true } }, ['snook']);
  if (reached('endless')) s = step(s, 40, { coins: 5000, harbor: { market: 2, smokehouse: 2, inn: 1, lighthouse: 1, chandlery: 1 },
    board: { renown: renownFor(6), delivered: 30, serial: 0, jobs: [] } });
  // enterBay rolls today's water, chalkboard and board exactly as a real reload would.
  return enterBay({ ...s, chalkboard: undefined, waterDay: undefined });
}

/** Quick tools that change the current save. */
export const tools = {
  coins: (s: Save): Save => ({ ...s, coins: s.coins + 500 }),
  nextDay: (s: Save): Save => s.trip ? s : enterBay({ ...s, day: s.day + 1 }),
  nextSeason: (s: Save): Save => s.trip ? s : enterBay({ ...s, day: (calendar(s.day).index + 1) * seasonLength + 1 }),
  fillTray: (s: Save): Save => {
    const caught = Object.keys(s.log) as Fish[];
    if (!caught.length) return s;
    const extra = Array.from({ length: 6 }, (_, i) => {
      const k = caught[(s.serial + i) % caught.length], [lo, hi] = fish[k].kg;
      return { id: s.serial + i + 1, species: k, kg: Math.round((lo + (hi - lo) * ((i * 37) % 100) / 100) * 100) / 100, reserved: null };
    });
    return { ...s, serial: s.serial + 6, stock: [...s.stock, ...extra] };
  },
  renown: (s: Save): Save => s.board ? { ...s, board: { ...s.board, renown: s.board.renown + 10 } } : s,
  /** Starts a voyage four legs out, so the next fork offers legend water. */
  legendVoyage: (s: Save): Save => {
    if (s.trip || s.voyage) return s;
    const started = startVoyage({ ...s, coins: s.coins + 25, captain: { ...s.captain, permit: true }, gear: [...new Set([...s.gear, 'motor' as Gear])] });
    if (!started.voyage) return s;
    return chooseStop({ ...started, voyage: { ...started.voyage, leg: 3, ice: 6, choices: [{ kind: 'trawler', name: 'Dev Reach', ice: 0, casts: 0 }] } }, 0);
  },
};
export type ToolId = keyof typeof tools;
