export type Fish =
  'sardine' | 'mackerel' | 'bream' | 'bass' | 'mullet' | 'grouper' |
  'flounder' | 'garfish' | 'trout' | 'squid' | 'arrowSquid' | 'bonito' | 'blueShark' | 'thresher' | 'swordfish' | 'tilefish' | 'amberjack' | 'bluefin' | 'permit' | 'redDrum' | 'snook' |
  'wrasse' | 'pollack' | 'cod' | 'halibut';
export type Region = 'pier' | 'mouth' | 'cove' | 'estuary' | 'banks' | 'kelp';
export type Gear = 'reel' | 'motor' | 'cooler' | 'ice' | 'jig' | 'leader' | 'offshore';
export interface Species {
  name: string;
  value: number;
  kg: [number, number];
  pattern: 'steady' | 'dash' | 'heavy' | 'jet' | 'leap';
  rig?: Gear;
  power: number;
  reelTime: number;
}
export const fish: Record<Fish, Species> = {
  // Kelp Reach (map pack). Priced like Sheltered Cove fish so the pack adds water and story, not a shortcut past the early economy.
  wrasse: { name: 'Ballan wrasse', value: 20, kg: [0.8, 4.5], pattern: 'dash', power: 1.2, reelTime: 10 },
  pollack: { name: 'Pollack', value: 27, kg: [1.5, 12], pattern: 'dash', power: 1.42, reelTime: 12 },
  cod: { name: 'Atlantic cod', value: 36, kg: [4, 40], pattern: 'heavy', power: 1.7, reelTime: 16 },
  halibut: { name: 'Atlantic halibut', value: 165, kg: [20, 180], pattern: 'heavy', rig: 'offshore', power: 2.25, reelTime: 22 },
  snook: { name:'Common snook', value:137, kg:[3,22], pattern:'dash', rig:'leader', power:1.58, reelTime:14 },
  redDrum: { name:'Red drum', value:122, kg:[3.5,32], pattern:'dash', rig:'leader', power:1.55, reelTime:14 },
  permit: { name:'Permit', value:112, kg:[3,24], pattern:'dash', power:1.46, reelTime:13 },
  bluefin: { name:'Atlantic bluefin tuna', value:148, kg:[65,285], pattern:'heavy', rig:'offshore', power:2.3, reelTime:20 },
  amberjack: { name: 'Greater amberjack', value: 98, kg: [5, 39], pattern: 'dash', rig: 'offshore', power: 1.67, reelTime: 15 },
  tilefish: { name: 'Golden tilefish', value: 85, kg: [2.5, 21], pattern: 'heavy', rig: 'offshore', power: 1.52, reelTime: 14 },
  flounder: { name: 'European flounder', value: 12, kg: [0.3, 2.8], pattern: 'steady', power: 0.74, reelTime: 6 },
  garfish: { name: 'Garfish', value: 14, kg: [0.2, 1.4], pattern: 'dash', power: 0.85, reelTime: 7 },
  trout: { name: 'Sea trout', value: 24, kg: [0.8, 6.2], pattern: 'leap', power: 1.08, reelTime: 10 },
  squid: { name: 'Common squid', value: 18, kg: [0.16, 1.8], pattern: 'jet', rig: 'jig', power: 0.97, reelTime: 8 },
  arrowSquid: { name: 'Arrow squid', value: 29, kg: [0.6, 3.4], pattern: 'jet', rig: 'jig', power: 1.27, reelTime: 10 },
  bonito: { name: 'Atlantic bonito', value: 28, kg: [1.4, 9], pattern: 'dash', power: 1.24, reelTime: 12 },
  blueShark: { name: 'Blue shark', value: 56, kg: [18, 96], pattern: 'heavy', rig: 'leader', power: 1.8, reelTime: 18 },
  thresher: { name: 'Thresher shark', value: 78, kg: [26, 122], pattern: 'leap', rig: 'leader', power: 2, reelTime: 20 },
  swordfish: { name: 'Swordfish', value: 94, kg: [22, 135], pattern: 'leap', rig: 'offshore', power: 2.15, reelTime: 22 },
  sardine: {
    name: 'Sardine',
    value: 6,
    kg: [0.12, 0.34],
    pattern: 'steady',
    power: 0.45,
    reelTime: 4.1,
  },
  mackerel: {
    name: 'Mackerel',
    value: 9,
    kg: [0.35, 1.05],
    pattern: 'dash',
    power: 0.82,
    reelTime: 6.2,
  },
  bream: {
    name: 'Gilt-head bream',
    value: 15,
    kg: [0.6, 2.4],
    pattern: 'steady',
    power: 1.04,
    reelTime: 9.2,
  },
  bass: {
    name: 'Sea bass',
    value: 23,
    kg: [1.4, 5.2],
    pattern: 'heavy',
    power: 1.28,
    reelTime: 12,
  },
  mullet: {
    name: 'Red mullet',
    value: 13,
    kg: [0.24, 0.92],
    pattern: 'dash',
    power: 0.74,
    reelTime: 6.5,
  },
  grouper: {
    name: 'Dusky grouper',
    value: 34,
    kg: [2.5, 9.5],
    pattern: 'heavy',
    power: 1.48,
    reelTime: 15,
  },
};
export const species = Object.keys(fish) as Fish[];
/** Fish that live only in Kelp Reach, the map pack. They stay out of the free Far Banks pools. */
export const packFish: Fish[] = ['wrasse', 'pollack', 'cod', 'halibut'];
export const coreSpecies = species.filter((k) => !packFish.includes(k));
/** The species a skipper can find: every fish with the map pack, the core list without it. */
export const speciesFor = (mapPack?: boolean) => mapPack ? species : coreSpecies;
export interface Water {
  name: string;
  description: string;
  prerequisite?: Gear;
  spots: [Fish[], Fish[], Fish[]];
  labels: [string, string, string];
}
export const waters: Record<Region, Water> = {
  kelp: {
    name: 'Kelp Reach', description: 'Cold water pours over a kelp forest and a drowned quarry north of Bell Buoy.',
    prerequisite: 'motor', labels: ['Kelp edge', 'Forest gap', 'Drowned quarry'],
    spots: [['wrasse', 'pollack', 'wrasse'], ['pollack', 'cod', 'wrasse'], ['cod', 'cod', 'pollack']],
  },
  banks: {
    name: 'Outer Banks', description: 'Exposed grounds beyond Sheltered Cove.',
    prerequisite: 'motor', labels: ['Sounding Bank', 'Gale Cut', 'Bell Buoy Drop'],
    spots: [['bonito','bass','arrowSquid'], ['swordfish','thresher','blueShark'], ['tilefish']],
  },
  estuary: {
    name: 'Lantern Estuary',
    description: 'Reed beds drain into a narrow tidal channel.',
    labels: ['Flooded reeds', 'Channel seam', 'Ebb pool'],
    spots: [
      ['mullet', 'bream', 'mullet', 'flounder'],
      ['bream', 'mullet'],
      ['bass', 'bream', 'bass', 'trout'],
    ],
  },
  pier: {
    name: 'Pier Waters',
    description: 'Quiet water beside the village pier.',
    labels: ['Small ripples', 'Silver shoal', 'Deep swirl'],
    spots: [
      ['sardine', 'mackerel', 'sardine', 'flounder'],
      ['mackerel', 'mackerel', 'sardine', 'garfish'],
      ['bream', 'mackerel', 'bream', 'flounder'],
    ],
  },
  mouth: {
    name: 'Harbor Mouth',
    description: 'Fast shoals and heavier fish beneath the headland.',
    labels: ['Surface rings', 'Running shoal', 'Large shadow'],
    spots: [
      ['mackerel', 'sardine', 'bream', 'garfish'],
      ['mackerel', 'mackerel', 'mackerel', 'bream'],
      ['bass', 'bream', 'bass', 'bonito'],
    ],
  },
  cove: {
    name: 'Sheltered Cove',
    description:
      'Red mullet feed in the shallows. Groupers shelter in deep water.',
    prerequisite: 'motor',
    labels: ['Sandy shallows', 'Reef edge', 'Dark hollow'],
    spots: [
      ['mullet', 'mullet', 'sardine'],
      ['bream', 'mullet', 'mackerel', 'bonito'],
      ['grouper', 'bass', 'grouper'],
    ],
  },
};
export const regions: Region[] = ['pier', 'mouth', 'cove', 'estuary', 'banks', 'kelp'];
export const specialists: Record<Region, [Fish[], Fish[], Fish[]]> = {
  // The halibut only rises in the quarry once Kelp Reach is charted (see campaign cast).
  kelp: [[], [], ['halibut']],
  banks: [[], [], []],
  pier: [[], [], ['squid']],
  mouth: [['squid'], ['arrowSquid'], ['blueShark']],
  estuary: [['squid'], [], ['trout']],
  cove: [['arrowSquid'], ['blueShark', 'thresher'], ['thresher', 'swordfish']],
};
export const upgrades: Record<
  Gear,
  { name: string; cost: number; effect: string }
> = {
  jig: { name: 'Squid jig', cost: 34, effect: 'Attracts more squid in their home waters and takes the strain out of their jet bursts.' },
  leader: { name: 'Wire leader', cost: 112, effect: 'Hooks sharks more often at deep schools and gives more control during their runs.' },
  offshore: { name: 'Offshore rod', cost: 195, effect: 'Hooks swordfish more often at the far cove school and retrieves them faster through jumps.' },
  reel: {
    name: 'Reinforced reel',
    cost: 48,
    effect: 'A brass spool cuts tension gain by 38% and retrieves line faster.',
  },
  motor: {
    name: 'Repaired outboard',
    cost: 56,
    effect:
      'Mount an outboard, sail to Sheltered Cove and take its first commission.',
  },
  cooler: {
    name: 'Deck cooler',
    cost: 132,
    effect: 'Fit an insulated chest for four more catches per trip.',
  },
  ice: {
    name: 'Ice display',
    cost: 184,
    effect:
      'Lay out fresh ice at the stall and work on two customer orders at once.',
  },
};
export type Recipe =
  | 'market'
  | 'supper'
  | 'grill'
  | 'inn'
  | 'coveTable'
  | 'bouillabaisse'
  | 'special' | 'pierPlate' | 'reedTrout';
export const recipes: Record<
  Recipe,
  { name: string; fish: Partial<Record<Fish, number>>; payout: number }
> = {
  market: { name: 'Morning market', fish: { mackerel: 3 }, payout: 44 },
  pierPlate: { name: 'Pier lunch for two', fish: { flounder: 1, garfish: 1 }, payout: 42 },
  reedTrout: { name: 'The ferryman’s supper', fish: { trout: 1 }, payout: 40 },
  supper: {
    name: 'Supper for two',
    fish: { sardine: 2, bream: 1 },
    payout: 43,
  },
  grill: {
    name: 'Harborside grill',
    fish: { mackerel: 2, bass: 1 },
    payout: 66,
  },
  inn: { name: 'The innkeeper’s pan', fish: { bream: 2 }, payout: 49 },
  coveTable: {
    name: 'The cove table',
    fish: { mullet: 2, bream: 1 },
    payout: 72,
  },
  bouillabaisse: {
    name: 'Sunday fish stew',
    fish: { mullet: 1, grouper: 1 },
    payout: 82,
  },
  special: {
    name: 'The lunch special',
    fish: { sardine: 2, mackerel: 1 },
    payout: 34,
  },
};
// Four boat parts keep improving after they are bought: levels 2 and 3 cost coins and a delivery of fish from the tray.
export type Tunable = 'reel' | 'motor' | 'cooler' | 'offshore';
export const tunables: Tunable[] = ['motor', 'reel', 'cooler', 'offshore'];
export type Tune = Partial<Record<Tunable, 2 | 3>>;
export interface TuneTier { coins: number; fish: [Fish, number][]; effect: string }
export const tuning: Record<Tunable, [TuneTier, TuneTier]> = {
  motor: [
    { coins: 220, fish: [['mullet', 2]], effect: 'A rebuilt carburettor: 12% faster under power.' },
    { coins: 880, fish: [['blueShark', 1]], effect: 'A new propeller: 24% faster under power.' },
  ],
  reel: [
    { coins: 240, fish: [['bonito', 2]], effect: 'Sealed drag: tension rises slower again and line comes in 8% faster.' },
    { coins: 950, fish: [['swordfish', 1]], effect: 'Twin brass gears: the gentlest tension and 16% faster line.' },
  ],
  cooler: [
    { coins: 300, fish: [['bream', 3]], effect: 'A second chest: 9 catches per trip.' },
    { coins: 1000, fish: [['grouper', 2]], effect: 'A full ice hold: 11 catches per trip.' },
  ],
  offshore: [
    { coins: 420, fish: [['tilefish', 1]], effect: 'Roller guides: offshore fish tire faster and pull less.' },
    { coins: 1200, fish: [['bluefin', 1]], effect: 'A big-game rod: the steadiest fight with offshore fish.' },
  ],
};
type Rigging = { gear: Gear[]; tune?: Tune };
/** 0 without the part, 1 once bought, 2 or 3 once upgraded. */
export const gearLevel = (boat: Rigging, g: Gear) =>
  !boat.gear.includes(g) ? 0 : (boat.tune?.[g as Tunable] ?? 1);
/** A level as a fight stores it: false or true below level 2, so fights from before upgrades read the same. */
export const fightLevel = (level: number) => level > 1 ? level : level === 1;
/** Fish the hold carries: 3 bare, 7 / 9 / 11 with the cooler's levels, plus 2 with the deck locker. */
export const capacity = (boat: Gear[] | Rigging, locker = false) => {
  const level = gearLevel(Array.isArray(boat) ? { gear: boat } : boat, 'cooler');
  return (level ? 5 + 2 * level : 3) + (locker ? 2 : 0);
};
/** Where a weight sits in the species' range: 0 at the lightest, 1 at the heaviest. */
export const weightShare = (id: Fish, kg: number) => {
  const [lo, hi] = fish[id].kg;
  return Math.min(1, Math.max(0, (kg - lo) / (hi - lo)));
};
/** Sale price: 75% of the listed value for the lightest fish, 125% for the heaviest, so an average catch sells at its value. */
export const price = (id: Fish, kg: number) =>
  Math.round(fish[id].value * (0.75 + 0.5 * weightShare(id, kg)));
