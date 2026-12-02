import { fish, type Fish, type Gear } from './catalog.ts';
import type { Point } from './bay.ts';

export const seaEvents = {
  squid: { name: 'Squid slick', school: 3, fish: ['squid', 'arrowSquid'], clue: 'Ink is spreading at the western school in The Shallows. Cast into the violet rings with a squid jig.', color: '#d8b6f2' },
  sharks: { name: 'Baitfish frenzy', school: 5, fish: ['blueShark', 'bonito'], clue: 'At the deep school south of the current buoy, a live sardine draws a blue shark today. A wire leader helps you land it.', color: '#ffcc85' },
  billfish: { name: 'Billfish breach', school: 8, fish: ['swordfish', 'thresher'], clue: 'Big fish are breaking the surface at the far northeastern school in Sheltered Cove. Bring the offshore rod or wire leader.', color: '#ffe098' },
  cargo: { name: 'Cargo wash', school: -1, fish: [], clue: 'Cargo has washed into the bay. Floating wreckage is twice as likely to hold a chest today.', color: '#ebca86' },
} satisfies Record<string, { name: string; school: number; fish: Fish[]; clue: string; color: string }>;
export type SeaEvent = keyof typeof seaEvents;

interface Buyer {
  name: string;
  wants: string;
  species: readonly Fish[];
  quantity: number;
  payout: number;
  rig?: Gear;
}
export const buyers: Record<'calamari' | 'smokehouse' | 'shark' | 'sword' | 'thresher', Buyer> = {
  calamari: { name: 'Calamari supper', wants: '2 squid · common or arrow, any mix', species: ['squid', 'arrowSquid'], quantity: 2, payout: 78, rig: 'jig' },
  smokehouse: { name: 'Smokehouse batch', wants: '2 Atlantic bonito', species: ['bonito'], quantity: 2, payout: 80 },
  shark: { name: 'Deepwater commission', wants: '1 blue shark', species: ['blueShark'], quantity: 1, payout: 86, rig: 'leader' },
  sword: { name: 'Swordfish steaks', wants: '1 swordfish', species: ['swordfish'], quantity: 1, payout: 138, rig: 'offshore' },
  thresher: { name: 'Thresher for the quay', wants: '1 thresher shark', species: ['thresher'], quantity: 1, payout: 115, rig: 'leader' },
};
export type BuyerId = keyof typeof buyers;
export function buyerFor(water: WaterDay): BuyerId | undefined {
  const variant = (water.roll >>> 8) % 2;
  switch (water.event) {
    case 'squid': return 'calamari';
    case 'sharks': return variant ? 'smokehouse' : 'shark';
    case 'billfish': return variant ? 'thresher' : 'sword';
    case 'cargo': return undefined;
  }
}

export const flotsamSites = [
  { x: 315, y: 1768, clue: 'northeast of the pier' },
  { x: 283, y: 1395, clue: 'mid-channel in The Shallows' },
  { x: 270, y: 1068, clue: 'west of the wreck in Harbor Mouth' },
] satisfies (Point & { clue: string })[];
export const salvageReach = 60;

export const junk = {
  boot: { name: 'Waterlogged boot', value: 2 },
  spoon: { name: 'Bent silver spoon', value: 5 },
  block: { name: 'Old pulley block', value: 8 },
};
export const relics = {
  spool: { name: 'Carved bone spool', effect: 'Reel fish in 8% faster.' },
  float: { name: 'Sea-glass float', effect: 'Gain 0.35 seconds to set every hook.' },
  tally: { name: 'Salvager’s tally', effect: 'Earn 3 extra coins for each piece of junk sold.' },
};
export type Junk = keyof typeof junk;
export type Relic = keyof typeof relics;
export interface Salvage {
  junk: Partial<Record<Junk, number>>;
  chests: { id: number; coins: number; relic: Relic }[];
  relics: Relic[];
  dryHauls: number;
}
export const emptySalvage = (): Salvage => ({ junk: {}, chests: [], relics: [], dryHauls: 0 });
export interface WaterDay {
  day: number;
  event: SeaEvent;
  site: number;
  roll: number;
  hauled?: true;
  orderFilled?: true;
}
// Mix local campaign entropy independently of catch weights and of the other reward rolls.
export function mix(value: number) {
  let n = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return (n ^ (n >>> 15)) >>> 0;
}
export function rollWaterDay(day: number, seed: number, motor: boolean, previous?: SeaEvent): WaterDay {
  const roll = mix(seed ^ Math.imul(day, 0x9e3779b1));
  // The first day never posts a buyer that needs specialist tackle a new skipper cannot afford yet.
  const eligible = day === 1 ? ['cargo' as const] : (Object.keys(seaEvents) as SeaEvent[]).filter((key) =>
    key !== previous && (key !== 'billfish' || motor));
  return { day, event: eligible[roll % eligible.length], site: day === 1 ? 0 : mix(roll) % flotsamSites.length, roll };
}
export function specialBite(pool: readonly Fish[], gear: Gear[], seed: number, event: boolean) {
  const weights = pool.map((key) => {
    const rig = fish[key].rig;
    return !rig || gear.includes(rig) ? 44 : 5;
  });
  const ordinary = event ? 18 : 100;
  let ticket = mix(seed) % (ordinary + weights.reduce((sum, w) => sum + w, 0));
  for (let i = 0; i < pool.length; i++) {
    if (ticket < weights[i]) return pool[i];
    ticket -= weights[i];
  }
}
export function salvageHaul(day: WaterDay, inventory: Salvage): Junk | 'chest' {
  const chance = day.event === 'cargo' ? 60 : 30;
  if (inventory.dryHauls >= 3 || mix(day.roll + 1) % 100 < chance) return 'chest';
  const items = Object.keys(junk) as Junk[];
  return items[mix(day.roll + 2) % items.length];
}
export function chestContents(day: WaterDay, id: number) {
  const keys = Object.keys(relics) as Relic[];
  return { id, coins: 12 + mix(day.roll + 3) % 20, relic: keys[mix(day.roll + 4) % keys.length] };
}
export function scrapValue(inventory: Salvage, extra = 0) {
  return (Object.keys(junk) as Junk[]).reduce((sum, id) =>
    sum + (inventory.junk[id] ?? 0) * (junk[id].value + extra + (inventory.relics.includes('tally') ? 3 : 0)), 0);
}
