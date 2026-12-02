import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, dock, depart, salePrice, catchPrice } from '../src/campaign.ts';
import { species } from '../src/catalog.ts';
import { calendar, inSeason, seasonGoal, seasonPurse, seasons, tallySeason } from '../src/seasons.ts';
import { bounty, earnedMedal, medalFor, medalWeight, mountTrophies, unclaimed } from '../src/trophies.ts';

const catchOf = (id, k, kg = 1) => ({ id, species: k, kg, reserved: null });

test('the year has four seven-day seasons and every species is in season once', () => {
  assert.deepEqual([1, 7, 8, 15, 22, 29].map((d) => calendar(d).id), ['spring', 'spring', 'summer', 'autumn', 'winter', 'spring']);
  assert.equal(calendar(29).year, 2);
  assert.equal(calendar(10).day, 3);
  assert.equal(calendar(10).left, 5);
  const all = Object.values(seasons).flatMap((x) => x.fish);
  assert.equal(all.length, species.length);
  assert.deepEqual(new Set(all), new Set(species));
  assert.ok(inSeason(1, 'mackerel') && !inSeason(8, 'mackerel'));
  assert.equal(salePrice({ ...fresh(1), day: 1 }, catchOf(1, 'mackerel')), Math.round(catchPrice(catchOf(1, 'mackerel')) * 1.2));
});

test('landing the season goal pays the purse once and a new season starts a fresh tally', () => {
  let s = fresh(2);
  const four = [1, 2, 3, 4].map((i) => catchOf(i, 'mackerel'));
  s = tallySeason(s, four, s);
  assert.equal(s.season.tally, 4);
  assert.equal(s.coins, 0);
  s = tallySeason(s, [catchOf(5, 'bass'), catchOf(6, 'bream')], s);
  assert.equal(s.season.tally, seasonGoal);
  assert.equal(s.coins, seasonPurse(1));
  assert.equal(s.season.pennants, 1);
  assert.deepEqual(s.season.won, ['spring']);
  s = tallySeason(s, [catchOf(7, 'garfish')], s);
  assert.equal(s.coins, seasonPurse(1));
  const summer = tallySeason({ ...s, day: 8 }, [catchOf(8, 'sardine')], { ...s, day: 8 });
  assert.deepEqual(summer.season, { id: 1, tally: 1, pennants: 1, won: ['spring'] });
  // Each pennant remembers its season, so the trophy wall can show the right one.
  const tuna = ['sardine', 'bonito', 'sardine', 'bonito', 'sardine'].map((k, i) => catchOf(20 + i, k));
  assert.deepEqual(tallySeason(summer, tuna, summer).season.won, ['spring', 'summer']);
  // Docking a working trip counts the catch against the day it was caught.
  const t = depart({ ...fresh(2), stock: [catchOf(9, 'mackerel')] }, 'pier');
  const docked = dock({ ...t, trip: { ...t.trip, casts: 1, bag: [9] } }, t.trip.id);
  assert.equal(docked.season.tally, 1);
});

test('medals follow the best weight and each one pays its bounty once', () => {
  assert.equal(medalFor('mackerel', 0.4), 0);
  assert.equal(medalFor('mackerel', medalWeight('mackerel', 1)), 1);
  assert.equal(medalFor('mackerel', medalWeight('mackerel', 3)), 3);
  assert.equal(medalFor('mackerel', 1.2), 4);
  const s = { ...fresh(3), log: { mackerel: { firstDay: 1, firstKg: 1, best: 0.98, count: 2 }, bass: { firstDay: 1, firstKg: 2, best: 2, count: 1 } } };
  assert.equal(earnedMedal(s, 'mackerel'), 3);
  const owed = unclaimed(s);
  assert.deepEqual(owed.map((t) => t.medal), [1, 2, 3]);
  const mounted = mountTrophies(s);
  assert.equal(mounted.coins, bounty('mackerel', 1) + bounty('mackerel', 2) + bounty('mackerel', 3));
  assert.equal(mountTrophies(mounted), mounted);
  const heavier = { ...mounted, log: { ...mounted.log, mackerel: { ...mounted.log.mackerel, best: 1.3 } } };
  assert.equal(mountTrophies(heavier).coins - mounted.coins, bounty('mackerel', 4));
});
