import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, dock, depart, sell, sellJunk, salePrice, catchPrice } from '../src/campaign.ts';
import { build, canBuild, readyWorks, harborComplete, harborProgress, works, buildingIds } from '../src/harbor.ts';
import { makeJob } from '../src/board.ts';

const catchOf = (id, species, kg, reserved = null) => ({ id, species, kg, reserved });
const log = { mackerel: { firstDay: 1, firstKg: 1, best: 1, count: 1 } };

test('a harbor level takes coins, unreserved fish and renown, smallest fish first', () => {
  const s = { ...fresh(3), coins: 100, stock: [catchOf(1, 'mackerel', 0.9), catchOf(2, 'mackerel', 0.4), catchOf(3, 'mackerel', 0.5, 4), catchOf(4, 'mackerel', 0.6), catchOf(5, 'mackerel', 0.7)] };
  const built = build(s, 'market', 0);
  assert.equal(built.coins, 10);
  assert.equal(built.harbor.market, 1);
  assert.deepEqual(built.stock.map((c) => c.id), [1, 3]);
  assert.equal(build({ ...s, coins: 89 }, 'market', 0).coins, 89);
  assert.equal(canBuild({ ...s, stock: s.stock.slice(0, 3) }, 'market', 0), false);
  // The lighthouse needs Deckhand renown.
  const light = { ...s, coins: 500, stock: [1, 2].map((i) => catchOf(i, 'bass', 1.2)) };
  assert.equal(build(light, 'lighthouse', 0), light);
  assert.equal(build(light, 'lighthouse', 1).harbor.lighthouse, 1);
});

test('every level is funded in order and the works finish at fifteen', () => {
  let s = { ...fresh(3), coins: 1e6 };
  for (const b of buildingIds) for (const tier of works[b].tiers) {
    s = { ...s, stock: tier.fish.flatMap(([k, n]) => Array.from({ length: n }, (_, i) => catchOf(s.serial * 100 + i + (k.length * 7), k, 1))) };
    s = { ...build(s, b, 99), serial: s.serial + 1 };
  }
  assert.equal(harborProgress(s), 15);
  assert.ok(harborComplete(s));
  assert.equal(build(s, 'market', 99), s);
});

test('rebuilt buildings pay off at the stall, the salvage counter, the dock and the board', () => {
  const base = { ...fresh(3), delivered: 1, log, stock: [catchOf(1, 'mackerel', 1)], salvage: { junk: { boot: 2 }, chests: [], relics: [], dryHauls: 0 } };
  const rich = { ...base, harbor: { market: 3, smokehouse: 2, inn: 1, lighthouse: 2, chandlery: 1 } };
  // Day one is spring, so the mackerel is also in season.
  assert.equal(salePrice(rich, base.stock[0]), Math.round(catchPrice(base.stock[0]) * 1.15 * 1.2));
  assert.equal(salePrice({ ...rich, day: 8 }, base.stock[0]), Math.round(catchPrice(base.stock[0]) * 1.15));
  assert.equal(sell(rich, [1]).coins - rich.coins, salePrice(rich, base.stock[0]));
  assert.equal(sellJunk(rich).coins - sellJunk(base).coins, 6);
  const trip = (s) => { const t = depart(s, 'pier'); return dock({ ...t, trip: { ...t.trip, casts: 1 } }, t.trip.id); };
  assert.equal(trip(rich).coins - trip(base).coins, 18);
  const board = { renown: 0, delivered: 0, serial: 0, jobs: [] };
  const plain = makeJob(base, board, 0), inn = makeJob(rich, board, 0);
  assert.equal(inn.due - plain.due, 2);
  assert.ok(Math.abs(inn.payout - plain.payout * 1.05) <= 1);
});

test('the bay flags buildings the skipper could fund at the pier, even mid-trip', () => {
  const s = { ...fresh(3), coins: 100, stock: [1, 2, 3].map((i) => catchOf(i, 'mackerel', 0.5)) };
  assert.deepEqual(readyWorks(s, 0), ['market']);
  const sailing = { ...s, trip: { id: 1 } };
  assert.equal(canBuild(sailing, 'market', 0), false);
  assert.deepEqual(readyWorks(sailing, 0), ['market']);
  assert.deepEqual(readyWorks({ ...s, coins: 89 }, 0), []);
});
