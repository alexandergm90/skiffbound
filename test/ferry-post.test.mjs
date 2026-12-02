import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/campaign.ts';
import { ferryFare, ferryStops, rideFerry } from '../src/ferry.ts';
import { banks } from '../src/bay.ts';

const piece = { clean: 31, turns: 0, fitted: true };
const sign = { strip: 7, arrow: 'tray', panel: true, turns: 0, fitted: 3, seam: 31 };
// A skipper with the bell hung and the ferry sign restored and standing by the pier.
const restored = (extra = {}) => ({ ...G.fresh(7), coins: 40, gear: ['motor'],
  shed: { yoke: piece, clapper: piece, site: 'pier' }, ferrySign: { ...sign, mounted: true }, ...extra });

test('the harbor bell calls one extra buyer a day', () => {
  const s = restored();
  const called = G.callBuyer(s);
  assert.equal(called.orders.length, s.orders.length + 1);
  const extra = called.orders.at(-1);
  assert.equal(extra.bell, true);
  assert.notEqual(extra.recipe, 'coveTable', 'the bell never takes the story commission');
  assert.equal(G.callBuyer(called), called, 'one buyer at a time');
  const served = { ...called, orders: called.orders.filter((o) => !o.bell) };
  assert.equal(G.callBuyer(served), served, 'once a day');
  assert.ok(G.callBuyer({ ...served, day: served.day + 1 }).orders.some((o) => o.bell), 'again tomorrow');
  assert.equal(G.callBuyer({ ...s, ferrySign: undefined }).orders.length, s.orders.length, 'the first ring only drops the enamel');
});

test('the bell buyer leaves once served instead of being replaced', () => {
  const called = G.callBuyer(restored());
  const o = called.orders.find((v) => v.bell);
  let id = 100;
  const stock = G.requirements(o).flatMap(([k, n]) => Array.from({ length: n }, () => ({ id: id++, species: k, kg: 1, reserved: o.id })));
  const after = G.deliver({ ...called, stock }, o.id);
  assert.equal(after.delivered, called.delivered + 1);
  assert.equal(after.orders.length, called.orders.length - 1);
  assert.ok(!after.orders.some((v) => v.bell));
});

test('the ferry post rides to opened far water for the fare', () => {
  assert.deepEqual(ferryStops(restored()), [], 'the cove and the reeds are a short sail, so no stop there');
  const s = restored({ captain: { permit: true } });
  assert.deepEqual(ferryStops(s).map((t) => t.id), ['sounding']);
  const rode = rideFerry(s, 'sounding');
  assert.equal(rode.coins, s.coins - ferryFare);
  assert.equal(rode.trip.region, 'banks');
  assert.equal(rode.trip.pose.y, -95);
  assert.equal(rideFerry(s, 'gale'), s, 'Gale Cut is not open yet');
  assert.equal(rideFerry({ ...s, coins: ferryFare - 1 }, 'sounding').trip, null, 'no fare, no ride');
  const unmounted = { ...s, ferrySign: sign };
  assert.deepEqual(ferryStops(unmounted), []);
  assert.equal(rideFerry(unmounted, 'sounding'), unmounted, 'the sign must stand by the pier');
});

test('the return ferry still brings a skiff home from the cove', () => {
  const s = restored();
  const inCove = G.savePose(G.depart(s, 'pier'), s.serial + 1, { x: 320, y: 430, heading: 0 });
  assert.equal(inCove.trip.region, 'cove');
  assert.deepEqual(ferryStops(inCove, inCove.trip.pose).map((t) => t.id), ['harbor']);
  assert.equal(rideFerry(inCove, 'harbor').trip.region, 'pier');
});

test('every ferry stop lies in open water of its own place', () => {
  const late = restored({ gear: ['motor', 'reel', 'offshore'], captain: { permit: true, bankLanded: 2 }, bell: { charted: true },
    mapPack: true, surveys: { filed: ['silver'] }, deliveredRunPair: true });
  const expected = { sounding: 'banks', gale: 'banks', bell: 'banks', kelp: 'kelp' };
  assert.equal(ferryStops(late).length, 4);
  for (const t of ferryStops(late)) {
    const rode = rideFerry(late, t.id);
    assert.equal(rode.trip?.region, expected[t.id], t.name);
    const { left, right } = banks(t.pose.y);
    assert.ok(t.pose.x > left + 30 && t.pose.x < right - 30, t.name + ' drops the skiff clear of both banks');
  }
});

test('the return ferry takes the skiff home or on to other opened water', () => {
  const late = restored({ gear: ['motor', 'reel', 'offshore'], captain: { permit: true, bankLanded: 2 } });
  const out = rideFerry(late, 'gale');
  const fromGale = ferryStops(out, out.trip.pose).map((t) => t.id);
  assert.equal(fromGale[0], 'harbor', 'home is offered first');
  assert.ok(!fromGale.includes('gale'), 'not the water you are already in');
  assert.ok(fromGale.includes('sounding'));
  const home = rideFerry(out, 'harbor');
  assert.equal(home.coins, late.coins - 2 * ferryFare);
  assert.equal(home.trip.region, 'pier');
  const docked = G.dockAtPier(home, home.trip.pose);
  assert.equal(docked.trip, null, 'the skiff ties up at the berth');
  assert.ok(!ferryStops(late).some((t) => t.id === 'harbor'), 'the pier sign never offers the harbor itself');
});
