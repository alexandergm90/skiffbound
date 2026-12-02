import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, tune, canTune, tuneTopUp } from '../src/campaign.ts';
import { build, canBuild, buildTopUp } from '../src/harbor.ts';
import { marketPrice } from '../src/market.ts';
import { headHome, icePrice, maxExtraIce, provisions, startVoyage, startingIce } from '../src/voyage.ts';

const catchOf = (id, species, kg, reserved = null) => ({ id, species, kg, reserved });
const logged = (...ks) => Object.fromEntries(ks.map((k) => [k, { firstDay: 1, firstKg: 1, best: 1, count: 1 }]));

test('the fish market covers missing build fish at three times their value, for logged species only', () => {
  const s = { ...fresh(3), coins: 200, log: logged('mackerel'), stock: [catchOf(1, 'mackerel', 0.5), catchOf(2, 'mackerel', 0.6, 9)] };
  assert.equal(marketPrice('mackerel'), 27);
  // Level 1 of the market wants 3 mackerel and 90 coins; the reserved one doesn't count.
  assert.equal(buildTopUp(s, 'market'), 2 * 27);
  assert.equal(canBuild(s, 'market', 0), false);
  assert.ok(canBuild(s, 'market', 0, true));
  const built = build(s, 'market', 0, true);
  assert.equal(built.harbor.market, 1);
  assert.equal(built.coins, 200 - 90 - 54);
  assert.deepEqual(built.stock.map((c) => c.id), [2]);
  // Without the top-up flag nothing changes, and a fish never caught can't be bought.
  assert.equal(build(s, 'market', 0), s);
  const unlogged = { ...s, log: {} };
  assert.equal(buildTopUp(unlogged, 'market'), undefined);
  assert.equal(build(unlogged, 'market', 0, true), unlogged);
  // Renown still gates the build and coins must cover both parts.
  assert.equal(canBuild({ ...s, coins: 143 }, 'market', 0, true), false);
  const light = { ...s, coins: 1000, log: logged('bass') };
  assert.equal(canBuild(light, 'lighthouse', 0, true), false);
  assert.ok(canBuild(light, 'lighthouse', 1, true));
});

test('a complete tray costs nothing extra with the top-up', () => {
  const s = { ...fresh(3), coins: 90, log: logged('mackerel'), stock: [1, 2, 3].map((i) => catchOf(i, 'mackerel', 0.5)) };
  assert.equal(buildTopUp(s, 'market'), 0);
  assert.deepEqual(build(s, 'market', 0, true), build(s, 'market', 0));
});

test('boat upgrades can buy their missing fish too', () => {
  const s = { ...fresh(3), coins: 400, gear: ['motor'], log: logged('mullet'), stock: [catchOf(1, 'mullet', 0.5)] };
  assert.equal(tuneTopUp(s, 'motor'), marketPrice('mullet'));
  assert.equal(canTune(s, 'motor'), false);
  const next = tune(s, 'motor', true);
  assert.equal(next.tune.motor, 2);
  assert.equal(next.coins, 400 - 220 - marketPrice('mullet'));
  assert.equal(next.stock.length, 0);
  assert.equal(tune({ ...s, log: {} }, 'motor', true).tune, s.tune);
});

test('extra voyage ice costs coins, is capped and comes back if the voyage turns back at once', () => {
  const s = { ...fresh(4), coins: 200, gear: ['motor'], captain: { permit: true }, delivered: 1 };
  const v = startVoyage(s, false, 2);
  assert.equal(v.coins, 200 - provisions - 2 * icePrice);
  assert.equal(v.voyage.ice, startingIce(s) + 2);
  assert.equal(headHome(v).coins, 200);
  assert.equal(startVoyage(s, false, 99).voyage.ice, startingIce(s) + maxExtraIce);
  assert.equal(startVoyage({ ...s, coins: provisions + icePrice - 1 }, false, 1).voyage, undefined);
  assert.equal(startVoyage(s).voyage.ice, startingIce(s));
});
