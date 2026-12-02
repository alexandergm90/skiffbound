import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/campaign.ts';
import { kelpGate, launchBoat, patches, regionAt, sail } from '../src/bay.ts';
import { coreSpecies, packFish } from '../src/catalog.ts';
import { poolAt } from '../src/voyage.ts';

// A skipper with Bell Buoy Drop charted (offshore depth 3) and the offshore rod.
const late = (extra = {}) => ({ ...G.fresh(41), gear: ['motor', 'reel', 'offshore'],
  captain: { permit: true, bankLanded: 2 }, bell: { charted: true }, ...extra });
const logged = (...ks) => Object.fromEntries(ks.map((k) => [k, { firstDay: 1, firstKg: 1, best: 1, count: 1 }]));
const quarry = patches.findIndex((p) => p.region === 'kelp' && p.spot === 2);

test('Kelp Reach lies north of the neck and west of Lamplight Pilings', () => {
  assert.equal(regionAt(-1700, 320), 'kelp');
  assert.equal(regionAt(-1965, 262), 'kelp');
  assert.equal(regionAt(-1595, 601), 'banks', 'the pilings keep their own water');
  assert.equal(regionAt(-1400, 400), 'banks');
});

test('the map pack alone opens the reach', () => {
  assert.equal(G.kelpOpen(late()), false);
  assert.ok(G.kelpOpen({ ...G.fresh(3), mapPack: true }), 'no story needed');
  assert.ok(G.kelpOpen(late({ mapPack: true })));
  assert.equal(G.accessible(late(), 'kelp'), false);
  assert.ok(G.accessible(late({ mapPack: true }), 'kelp'));
});

test('the float line stops the skiff at the neck until the reach is open', () => {
  for (const open of [false, true]) {
    const b = { ...launchBoat({ x: 399, y: kelpGate + 40, heading: -Math.PI / 2 }) };
    for (let i = 0; i < 400; i++) sail(b, { x: 0, y: -1 }, 1, 1 / 60, false, 1, 3, i / 60, open);
    if (open) assert.ok(b.y < kelpGate - 100, 'sails on into the reach');
    else assert.ok(b.y >= kelpGate + 11, 'held at the float line');
  }
});

test('the halibut rises in the quarry only once the reach is charted', () => {
  const school = patches[quarry];
  const fishAt = (s) => {
    const seen = new Set();
    let v = G.depart(s, 'pier');
    for (let i = 0; i < 40; i++) {
      v = G.savePose(v, v.trip.id, { x: school.x, y: school.y + 30, heading: 0 });
      assert.equal(v.trip.region, 'kelp');
      const c = G.cast(v, v.trip.id, 2); // the bay casts at a school by its spot index
      if (!c.trip?.fight) break;
      seen.add(c.trip.fight.species);
      v = { ...c, trip: { ...c.trip, fight: null } };
    }
    return seen;
  };
  const before = fishAt(late({ mapPack: true, log: logged('wrasse', 'pollack') }));
  assert.ok(before.size > 0, 'the quarry school bites');
  assert.ok(!before.has('halibut'));
  const after = fishAt(late({ mapPack: true, log: logged('wrasse', 'pollack', 'cod') }));
  assert.ok(after.has('halibut'));
  const out = G.depart(late({ log: logged('wrasse', 'pollack', 'cod') }), 'pier');
  const noPack = G.savePose(out, out.trip.id, { x: school.x, y: school.y + 30, heading: 0 });
  assert.ok(!G.cast(noPack, noPack.trip.id, 2).trip?.fight, 'no pack, no bite in the quarry');
});

test('pack fish stay out of the free Far Banks pools', () => {
  assert.equal(coreSpecies.length + packFish.length, 25);
  for (let leg = 1; leg <= 12; leg++) for (const k of poolAt(leg)) assert.ok(!packFish.includes(k));
});

test('a chartered skiff stays in the reach until Bell Buoy Drop is charted', async () => {
  const { rideFerry, ferryStops, fareFor } = await import('../src/ferry.ts');
  const s = { ...G.fresh(5), coins: 0, mapPack: true };
  assert.deepEqual(ferryStops(s).map((t) => t.id), ['kelp'], 'the pier offers only the charter without the ferry sign');
  assert.equal(fareFor(s, 'kelp'), 0);
  const there = rideFerry(s, 'kelp');
  assert.equal(there.trip.region, 'kelp', 'free, even with an empty purse');
  assert.deepEqual(ferryStops(there, there.trip.pose).map((t) => t.id), ['harbor']);
  const home = rideFerry(there, 'harbor');
  assert.equal(home.trip.region, 'pier');
  assert.equal(home.coins, 0);
  assert.deepEqual(ferryStops({ ...G.fresh(5) }), [], 'no pack, no charter');
  // Sailing south from the reach stops at the neck while the Outer Banks are closed.
  const b = { ...launchBoat({ x: 399, y: kelpGate - 60, heading: Math.PI / 2 }) };
  for (let i = 0; i < 400; i++) sail(b, { x: 0, y: 1 }, 1, 1 / 60, false, 1, 0, i / 60, true);
  assert.ok(b.y <= kelpGate - 12, 'held inside the reach');
});
