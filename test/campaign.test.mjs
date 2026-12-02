import test from 'node:test';
import assert from 'node:assert/strict';
import * as game from '../src/campaign.ts';
import { fish, capacity, price, recipes, upgrades } from '../src/catalog.ts';
import { setHook, step, pull } from '../src/fight.ts';
function playTick(f, held) {
  if (f.phase === 'bite') setHook(f);
  step(f, held);
}
function land(s, spot = 1) {
  const cast = game.cast(s, s.trip.id, spot);
  assert.notEqual(cast, s);
  const f = { ...cast.trip.fight };
  let held = true;
  for (
    let n = 0;
    n < 9000 && f.phase !== 'landed' && f.phase !== 'escaped';
    n++
  ) {
    if (f.tension > 0.77) held = false;
    if (f.tension < 0.32) held = true;
    playTick(f, held);
  }
  assert.equal(f.phase, 'landed');
  const landed = game.checkpoint(cast, f);
  assert.equal(game.checkpoint(landed, f), landed);
  return game.ready(landed);
}
const trip = (s, where, spots) => {
  let t = game.depart(s, where);
  for (const a of spots) t = land(t, a);
  return game.dock(t, t.trip.id);
};
function start() {
  let s = trip(game.fresh(11), 'pier', [0, 1]);
  const o = s.orders[0];
  s = game.reserve(
    s,
    o.id,
    s.stock.map((c) => c.id),
  );
  assert.equal(s.stock.filter((c) => c.reserved).length, 2);
  s = trip(s, 'pier', [1, 0, 2]);
  s = game.reserve(
    s,
    o.id,
    s.stock.map((c) => c.id),
  );
  assert.equal(game.orderCount(s, o, 'mackerel'), 3);
  // Early trips fall in spring, so the season purse may already be paid and mackerel sell in season.
  const purse = s.coins;
  const ids = s.stock.map((c) => c.id),
    v = s.stock
      .filter((c) => !c.reserved)
      .reduce((v, c) => v + game.salePrice(s, c), 0);
  s = game.sell(s, ids);
  assert.equal(s.coins, purse + v);
  assert.equal(s.stock.length, 3);
  assert.equal(game.sell(s, ids), s);
  s = game.deliver(s, o.id);
  assert.equal(s.coins, purse + 44 + v);
  assert.equal(game.deliver(s, o.id), s);
  return s;
}
test('first two trips fund either upgrade, protect reserves and pay exactly once', () => {
  const s = start();
  assert.equal(s.day, 3);
  assert.ok(s.coins >= upgrades.motor.cost);
  for (const key of ['motor', 'reel']) {
    const b = game.buy(s, key);
    assert.equal(b.coins, s.coins - upgrades[key].cost);
    assert.equal(game.buy(b, key), b);
  }
});
test('motor-first unlocks the cove, basic tackle lands its order and records survive sale', () => {
  const starter = game.fresh();
  assert.equal(game.depart(starter, 'cove'), starter);
  let s = game.buy(start(), 'motor');
  const o = s.orders[0];
  assert.equal(o.recipe, 'coveTable');
  assert.ok(!s.gear.includes('reel'));
  s = trip(s, 'cove', [0, 0, 1]);
  s = game.reserve(
    s,
    o.id,
    s.stock.map((c) => c.id),
  );
  assert.ok(game.complete(s, o));
  const before = s.coins;
  s = game.deliver(s, o.id);
  assert.ok(s.milestone);
  assert.equal(s.coins, before + 72);
  assert.equal(s.log.mullet.count, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
test('reel-first changes the next fight, and releasing through a surge helps', () => {
  let s = game.buy(start(), 'reel');
  s = game.depart(s, 'mouth');
  s = game.cast(s, s.trip.id, 2);
  const f = s.trip.fight;
  assert.ok(f.reel);
  const normal = { ...f, reel: false },
    up = { ...f };
  for (let i = 0; i < 270; i++) {
    playTick(normal, true);
    playTick(up, true);
  }
  assert.ok(up.tension < normal.tension);
  assert.ok(up.distance < normal.distance);
  assert.equal(pull(up).surge, pull(normal).surge);
});
test('line break and interrupted snapshot preserve the bag and permit another cast', () => {
  let s = land(game.depart(game.fresh(1), 'mouth'));
  const first = s.stock[0];
  s = game.cast(s, s.trip.id, 2);
  let f = { ...s.trip.fight };
  for (let i = 0; i < 180; i++) playTick(f, true);
  s = game.checkpoint(s, f);
  const resumed = JSON.parse(JSON.stringify(s));
  assert.deepEqual(resumed.trip.fight, f);
  f = { ...resumed.trip.fight };
  for (let i = 0; i < 2000 && f.phase !== 'escaped'; i++) playTick(f, true);
  assert.equal(f.phase, 'escaped');
  s = game.checkpoint(resumed, f);
  assert.deepEqual(s.stock, [first]);
  assert.deepEqual(s.trip.bag, [first.id]);
  s = game.ready(s);
  assert.ok(game.cast(s, s.trip.id, 1).trip.fight);
});
test('seven-fish cooler, expanded order board, repeat trips, first catch and heaviest entry', () => {
  let s = game.fresh(42);
  while (s.coins < upgrades.cooler.cost + upgrades.ice.cost) {
    s = trip(s, 'mouth', [0, 1, 2]);
    s = game.sell(
      s,
      s.stock.map((c) => c.id),
    );
  }
  s = game.buy(game.buy(s, 'cooler'), 'ice');
  assert.equal(capacity(s.gear), 7);
  assert.equal(s.orders.length, 2);
  s = game.depart(s, 'mouth');
  for (let i = 0; i < 7; i++) s = land(s, i % 3);
  assert.equal(s.trip.bag.length, 7);
  assert.equal(game.cast(s, s.trip.id, 1), s);
  assert.equal(s.log.mackerel.firstDay, 1);
  assert.ok(s.log.mackerel.best >= s.log.mackerel.firstKg);
});
test('partial reserves stay assigned across rotation and motor install; release exposes cove commission', () => {
  let s = start();
  const base = s.orders[0],
    wanted = game.requirements(base)[0][0];
  let spot = 0;
  for (let n = 0; n < 45 && !s.stock.some((c) => c.species === wanted); n++)
    s = trip(s, 'mouth', [spot++ % 3]);
  const item = s.stock.find((c) => c.species === wanted);
  s = game.reserve(s, base.id, [item.id]);
  s = game.buy(s, 'motor');
  assert.equal(s.orders[0].id, base.id);
  s = trip(s, 'pier', [0]);
  s = trip(s, 'pier', [0]);
  s = trip(s, 'pier', [0]);
  assert.equal(s.orders[0].id, base.id);
  s = game.release(s, item.id, base.id);
  s = game.requestCove(s, base.id);
  assert.equal(s.orders[0].recipe, 'coveTable');
});
