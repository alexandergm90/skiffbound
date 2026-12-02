import { fish, recipes, upgrades } from './catalog.ts';
import { accessible, captainStamps, kelpOpen, deliveredPair, kelpCharted, offshoreDepth, bellBusy, requirements, type Order, type Save } from './campaign.ts';
import { boardOpen, renownLevel } from './board.ts';
import { buildingIds, harborComplete, harborProgress, readyWorks, works } from './harbor.ts';
import { echoes } from './needle.ts';
import { soundingBuoys } from './bell.ts';
import { voyageOpen } from './voyage.ts';

// The "what's next" card on the stall: one story step at a time, plus at most one thing worth doing on the side.
// Every step is read from the save, so it is always current and never needs its own bookkeeping.

/** Where the card's button takes the skipper. 'orders' and 'rebuild' are stall tabs; the rest are harbor screens. */
export type GoalPlace = 'bay' | 'boat' | 'shed' | 'captain' | 'orders' | 'rebuild';
export interface Goal { id: string; title: string; detail: string; go?: GoalPlace; button?: string }

const lower = (k: keyof typeof fish) => fish[k].name.toLowerCase();
/** How much of an order the tray already covers, e.g. "2/3 mackerel + 0/1 sea bream". */
export function orderProgress(s: Save, o: Order) {
  return requirements(o).map(([k, n]) =>
    Math.min(n, s.stock.filter((c) => c.species === k && (c.reserved === null || c.reserved === o.id)).length) + '/' + n + ' ' + lower(k)).join(' + ');
}
export const orderReady = (s: Save, o: Order) => requirements(o).every(([k, n]) =>
  s.stock.filter((c) => c.species === k && (c.reserved === null || c.reserved === o.id)).length >= n);

/** The later chapters, in story order. Shared with the Captain's Log sounder journal. */
export function journalStep(s: Save): { title: string; detail: string } | undefined {
  if (s.pilings?.charted) return undefined;
  if (s.pilings?.lantern) return { title: 'Chart Lamplight Pilings', detail: 'Bow lantern fitted. Look for the amber reflector north of Oyster Race, then line up both ranges.' };
  if (s.oyster?.charted) return { title: 'Bring home a red drum', detail: 'Dock a red drum for the bow lantern. A shaded passage leads north of Oyster Race.' };
  if (s.oyster?.clock) return { title: 'Run the Oyster Race', detail: 'Tide clock fitted. Pole to the north stakes in Glassback Flats, lower the motor and run the gap on slack.' };
  if (s.flats?.charted) return { title: 'Bring home a permit', detail: 'Glassback Flats charted. Dock a permit to fit the tide clock.' };
  if (s.flats?.pole) return { title: 'Chart Glassback Flats', detail: 'Push pole fitted. Sail east of Longfin Channel to the striped stake. Raise the motor to cross the sandbars.' };
  if (s.longfin?.charted) return { title: 'Bring home a bluefin', detail: 'Bring a bluefin back to Old Harbor for a push pole. A shallow passage lies east of Longfin Channel.' };
  if (s.needle?.baitReadings) return { title: 'Chart Longfin Channel', detail: 'Baitfish readings fitted. Take two readings of the moving mackerel at Needle Reef, then intercept their course.' };
  if (s.needle?.echoes === echoes.length) return { title: 'Bring home an amberjack', detail: 'Bring a greater amberjack back to port to unlock baitfish readings.' };
  return { title: 'Find Needle Reef', detail: 'Start west of the bell buoy. Scan beneath the skiff and follow the rising bottom.' };
}

/** The next story step. Never undefined: once the story is done it points at the long game. */
export function nextGoal(s: Save): Goal {
  if (!Object.keys(s.log).length)
    return { id: 'firstFish', title: 'Catch your first fish', go: 'bay', button: 'Sail',
      detail: 'Row out to the little fish swimming together and tap them to cast.' };
  if (!boardOpen(s)) {
    const o = s.orders.find((v) => !v.bell) ?? s.orders[0];
    if (o && orderReady(s, o))
      return { id: 'firstOrder', title: 'Deliver your first order', go: 'orders', button: 'Orders',
        detail: recipes[o.recipe].name + ' is ready. Deliver it to open the Harbor Board and the harbor rebuild.' };
    return { id: 'firstOrder', title: 'Fill your first order', go: 'bay', button: 'Sail',
      detail: (o ? recipes[o.recipe].name + ' wants ' + orderProgress(s, o) + '. ' : '') + 'Delivering an order opens the Harbor Board and the harbor rebuild.' };
  }
  if (!s.gear.includes('motor')) {
    const cost = upgrades.motor.cost;
    return { id: 'motor', title: 'Fit the repaired outboard', go: 'boat', button: 'Boat Bench',
      detail: s.coins >= cost ? 'It costs ' + cost + ' coins and you have ' + s.coins + '. It takes you beyond the harbor.'
        : 'It costs ' + cost + ' coins and you have ' + s.coins + '. Sell fish and fill orders to save up.' };
  }
  if (!s.captain?.coveReturn)
    return { id: 'cove', title: 'Sail to Sheltered Cove', go: 'bay', button: 'Sail',
      detail: 'Take the outboard north past the headland into Sheltered Cove, then dock back at Old Harbor.' };
  if (!s.milestone) {
    const o = s.orders.find((v) => v.recipe === 'coveTable');
    return { id: 'coveTable', title: 'Deliver the Cove Table', go: o && orderReady(s, o) ? 'orders' : 'bay', button: o && orderReady(s, o) ? 'Orders' : 'Sail',
      detail: o ? 'The cove commission wants ' + orderProgress(s, o) + '.' : 'Swap an open order for the cove commission in Orders.' };
  }
  if (!s.captain?.permit) {
    const book = captainStamps(s);
    if (book.ready)
      return { id: 'permit', title: 'Claim your Offshore Permit', go: 'captain', button: 'Captain’s Log',
        detail: 'All three stamps are earned. The permit opens the Outer Banks.' };
    if (!accessible(s, 'estuary')) {
      const silver = !!s.surveys?.filed.includes('silver');
      return { id: 'estuary', title: 'Open Lantern Estuary', go: silver ? 'bay' : 'captain', button: silver ? 'Sail' : 'Surveys',
        detail: [silver ? '✓ Silver Shoal survey filed' : '○ File The Silver Shoal survey in the Captain’s Log',
          deliveredPair(s) ? '✓ Run order filled' : '○ On a mackerel-run day, bring two headland run mackerel to the fishmonger'].join('\n') };
    }
    return { id: 'stamps', title: 'Earn the Offshore Permit', go: 'captain', button: 'Captain’s Log',
      detail: ['✓ Navigation', (book.seamanship >= 2 ? '✓' : '○') + ' Seamanship · ' + Math.min(2, book.seamanship) + '/2 feats',
        (book.orders >= 3 ? '✓' : '○') + ' Trade · ' + Math.min(3, book.orders) + '/3 orders'].join('\n') };
  }
  const depth = offshoreDepth(s);
  if (depth === 0)
    return { id: 'motor', title: 'Fit the outboard again', go: 'boat', button: 'Boat Bench', detail: 'The Outer Banks need the outboard.' };
  if (depth === 1)
    return { id: 'sounding', title: 'Fish Sounding Bank', go: 'bay', button: 'Sail',
      detail: 'Bring ' + (2 - (s.captain?.bankLanded ?? 0)) + ' more Sounding Bank fish to port to open Gale Cut.' };
  if (depth === 2) {
    const b = s.bell;
    if (!b?.galeReturned) return { id: 'gale', title: 'Fish Gale Cut', go: 'bay', button: 'Sail', detail: 'Bring a Gale Cut fish to port to commission the sounding run.' };
    if (!b.surveying) return { id: 'gale', title: 'Start the sounding run', go: 'captain', button: 'Captain’s Log', detail: 'The harbor needs depth readings to chart the northern ledge.' };
    const left = soundingBuoys.length - (b.readings?.length ?? 0);
    return { id: 'gale', title: 'Take the depth readings', go: 'bay', button: 'Sail',
      detail: left ? 'Take a reading alongside each striped spar in Gale Cut (' + left + ' left), then dock to chart the passage.' : 'Readings done. Dock at Old Harbor to chart the passage.' };
  }
  if (!s.bell?.landedBest)
    return { id: 'tilefish', title: 'Jig a golden tilefish', go: 'bay', button: 'Sail',
      detail: 'Pass the twin buoys north of Gale Cut. Jig at the bell and bring home a golden tilefish for the depth sounder.' };
  const chapter = journalStep(s);
  if (chapter) return { id: 'journal', go: 'bay', button: 'Sail', ...chapter };
  if (s.mapPack && !kelpCharted(s))
    return { id: 'kelp', title: 'Chart the Drowned Quarry', go: 'bay', button: 'Sail',
      detail: 'In Kelp Reach, land ' + (['wrasse', 'pollack', 'cod'] as const).filter((k) => !s.log[k]).map((k) => 'a ' + lower(k)).join(' and ') + '.' };
  if (!harborComplete(s))
    return { id: 'rebuild', title: 'Rebuild Old Harbor', go: 'rebuild', button: 'Rebuild',
      detail: 'The story is told. ' + harborProgress(s) + ' of ' + buildingIds.length * 3 + ' harbor works done. Board jobs raise the renown the bigger works need.' };
  return { id: 'legend', title: 'Legend of the quay', go: 'orders', button: 'Orders',
    detail: 'Everything is rebuilt. Chase medals, Far Banks legends and Harbor Board renown.' };
}

/** One optional thing worth doing alongside the story, or undefined. */
export function sideGoal(s: Save, main = nextGoal(s)): Goal | undefined {
  if (kelpOpen(s) && !kelpCharted(s) && main.id !== 'kelp')
    return { id: 'kelp', title: 'Chart Kelp Reach', go: 'bay', button: 'Sail',
      detail: 'Take the free charter from the pier, then land a wrasse, a pollack and a cod.' };
  if (!boardOpen(s)) return undefined;
  const ready = readyWorks(s, renownLevel(s.board?.renown ?? 0));
  if (ready.length && main.id !== 'rebuild')
    return { id: 'build', title: 'Ready to build', go: 'rebuild', button: 'Rebuild',
      detail: works[ready[0]].name + (ready.length > 1 ? ' and ' + (ready.length - 1) + ' more' : '') + ': you have the coins and fish.' };
  if (!s.shed?.site)
    return { id: 'shed', title: 'Restore the harbor bell', go: 'shed', button: 'Shed',
      detail: s.shed ? 'Finish cleaning and hanging the bell in the Shed.' : 'A crate from the old ferry landing is waiting in the Shed.' };
  if (s.ferrySign && !s.ferrySign.mounted)
    return { id: 'sign', title: 'Restore the ferry sign', go: 'shed', button: 'Shed',
      detail: 'Find its missing pieces and fit them in the Shed. The finished sign runs a ferry.' };
  if (!s.ferrySign)
    return { id: 'sign', title: 'Ring the harbor bell', go: 'shed', button: 'Shed', detail: 'Something is caught in the rafters.' };
  if (!bellBusy(s))
    return { id: 'bell', title: 'Ring for a buyer', go: 'shed', button: 'Shed', detail: 'The harbor bell calls one extra buyer a day.' };
  return undefined;
}

/** One-time notes for features as they open. Each shows once, until the skipper taps Got it. */
const tips: { id: string; title: string; detail: string; open: (s: Save) => boolean }[] = [
  { id: 'tip:kelp', title: 'Kelp Reach is open', open: kelpOpen,
    detail: 'Sail out to the pier and tap Charter or Ferry (top left) for a free ride up to the reach. Out there, the same button brings you home.' },
  { id: 'tip:board', title: 'Harbor Board and Rebuild open', open: boardOpen,
    detail: 'Board jobs pay coins and renown. Rebuild spends coins and fish on harbor works with lasting perks, like better fish prices.' },
  { id: 'tip:ferry', title: 'The ferry post', open: (s) => !!s.ferrySign?.mounted,
    detail: 'From the skiff at the pier, tap the ferry sign to ride out to the Outer Banks for 5 coins, once you have opened them. Anywhere at sea, the Ferry button takes you home.' },
  { id: 'tip:bell', title: 'The harbor bell', open: (s) => !!s.ferrySign,
    detail: 'Ring the bell in the Shed once a day to call an extra buyer with an order of their own.' },
  { id: 'tip:voyage', title: 'Far Banks voyages', open: voyageOpen,
    detail: 'Long trips beyond the Outer Banks, one heading at a time. Farther out the fish are rarer and heavier. Every stop uses ice, so bring enough.' },
];
export function nextTip(s: Save) {
  const seen = new Set(s.guide?.seen ?? []);
  return tips.find((t) => t.open(s) && !seen.has(t.id));
}
export function dismissTip(s: Save, id: string): Save {
  if (s.guide?.seen?.includes(id)) return s;
  return { ...s, guide: { ...s.guide, seen: [...(s.guide?.seen ?? []), id] } };
}
