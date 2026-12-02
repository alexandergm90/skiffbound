import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, catchPrice, depart, enterBay } from '../src/campaign.ts';
import { fish, price } from '../src/catalog.ts';
import { chooseStop, headHome, leaveStop, poolAt, premiumFor, provisions, resolveCast, routeAt, startVoyage, voyageOpen } from '../src/voyage.ts';

const skipper = (seed = 4) => ({ ...fresh(seed), coins: 200, gear: ['motor', 'reel'], captain: { permit: true }, delivered: 1 });
/** Picks the first stop of a kind if offered, otherwise the first choice. */
function sail(s, kind) {
  const i = Math.max(0, s.voyage.choices.findIndex((c) => c.kind === kind));
  return chooseStop(s, i);
}
function fishOut(s) {
  while (s.voyage.at) s = resolveCast(s, true);
  return s;
}

test('voyages open with the offshore permit and cost provisions', () => {
  assert.equal(voyageOpen(fresh(1)), false);
  assert.equal(startVoyage({ ...skipper(), coins: provisions - 1 }).voyage, undefined);
  const s = startVoyage(skipper());
  assert.equal(s.coins, 200 - provisions);
  assert.equal(s.voyage.ice, 3);
  assert.equal(s.voyage.choices.length, 2);
  assert.equal(startVoyage(s), s);
  const back = headHome(s);
  assert.equal(back.coins, 200);
  assert.equal(back.day, s.day);
  assert.equal(back.voyage, null);
  assert.equal(startVoyage(depart(skipper(), 'pier')).voyage, undefined);
});

test('routes are seeded, legend water appears every fifth leg and pools slide toward rarer fish', () => {
  assert.deepEqual(routeAt(77, 3), routeAt(77, 3));
  for (let seed = 0; seed < 30; seed++) {
    assert.equal(routeAt(seed, 5)[1].kind, 'legend');
    for (let leg = 1; leg < 12; leg++) { const [a, b] = routeAt(seed, leg); assert.notEqual(a.name.split(' ')[0], b.name.split(' ')[0]); }
    assert.ok(routeAt(seed, 1).every((c) => ['school', 'wreck'].includes(c.kind)));
  }
  const value = (leg) => poolAt(leg).reduce((n, k) => n + fish[k].value, 0);
  assert.ok(value(1) < value(3) && value(3) < value(6));
});

test('landed fish carry a far-water premium home and the day ends', () => {
  let s = startVoyage(skipper());
  s = fishOut(sail(s, 'school'));
  assert.ok(s.voyage.hold.length >= 1);
  s = fishOut(sail(s, 'school'));
  const hold = s.voyage.hold;
  // A reload in the middle of a voyage keeps the same route and catch.
  assert.deepEqual(enterBay(JSON.parse(JSON.stringify(s))).voyage, s.voyage);
  const home = headHome(s);
  assert.equal(home.voyage, null);
  assert.equal(home.day, s.day + 1);
  assert.deepEqual(home.lastLanding, hold.map((c) => c.id));
  for (const c of hold) {
    const back = home.stock.find((v) => v.id === c.id);
    assert.equal(back.premium, c.premium);
    assert.ok(catchPrice(back) > catchPrice({ ...back, premium: 0 }) || c.premium === 0);
    assert.equal(home.log[c.species].count >= 1, true);
  }
  assert.equal(home.farBanks.voyages, 1);
  assert.ok(home.board.jobs.length > 0);
});

test('running out of ice spoils the whole catch to 60% per missing block', () => {
  let s = startVoyage(skipper());
  s = { ...s, voyage: { ...s.voyage, ice: 0, leg: 4, choices: [{ kind: 'birds', name: 'Test Rise', ice: 2, casts: 3 }] } };
  s = chooseStop(s, 0);
  assert.equal(s.voyage.warm, 2);
  s = fishOut(s);
  const c = s.voyage.hold[0];
  assert.equal(c.premium, premiumFor(c.species, 5));
  const back = headHome(s).stock.find((v) => v.id === c.id);
  assert.equal(price(c.species, c.kg) + back.premium, Math.round((price(c.species, c.kg) + c.premium) * 0.36));
  assert.ok(catchPrice(back) < price(c.species, c.kg));
});

test('a full hold ends the stop, escapes still use a cast and you cannot leave mid-stop', () => {
  let s = startVoyage(skipper());
  s = { ...s, voyage: { ...s.voyage, room: 1 } };
  s = sail(s, 'school');
  assert.equal(headHome(s), s);
  const lost = resolveCast(s, false);
  assert.equal(lost.voyage.casts, s.voyage.casts - 1);
  assert.equal(lost.voyage.hold.length, 0);
  const full = resolveCast(lost, true);
  assert.equal(full.voyage.at, null);
  assert.equal(full.voyage.hold.length, 1);
  assert.equal(leaveStop(full), full);
});

test('legend water can hold a giant of every species', async () => {
  const { biteAt } = await import('../src/voyage.ts');
  // Kelp Reach fish belong to the map pack and never appear on the free voyages.
  const { coreSpecies: species } = await import('../src/catalog.ts');
  const seen = new Set();
  for (let seed = 0; seed < 600; seed++) {
    const b = biteAt({ seed, leg: 5, at: { kind: 'legend' } }, 0);
    assert.ok(b.kg > fish[b.species].kg[1]);
    seen.add(b.species);
  }
  assert.equal(seen.size, species.length);
});
