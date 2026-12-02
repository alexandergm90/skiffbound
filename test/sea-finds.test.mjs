import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, depart, dockAtPier, enterBay, castSchool, haulFlotsam, openChest, sellJunk, buy, todayAtSea } from '../src/campaign.ts';
import { berth, patches } from '../src/bay.ts';
import { fish, species, specialists, waters } from '../src/catalog.ts';
import { emptySalvage, flotsamSites, junk, rollWaterDay, salvageHaul, specialBite } from '../src/seaFinds.ts';
import { newFight, hookWindow, step, pull } from '../src/fight.ts';
import { reefSpecies } from '../src/needle.ts';
import { tunaSpecies } from '../src/longfin.ts';

test('the species guide covers the schools and offshore ledge, and event selection respects access and reloads', () => {
  const reachable = patches.flatMap((p) => [...waters[p.region].spots[p.spot], ...specialists[p.region][p.spot]]);
  // Ebb replaces spot 0 with spot 2 at the same estuary school.
  reachable.push(...waters.estuary.spots[2], ...specialists.estuary[2]);
  reachable.push(...waters.banks.spots[2]);
  reachable.push(reefSpecies,tunaSpecies,'permit','redDrum','snook');
  assert.equal(species.length, 25, '21 core species and 4 from Kelp Reach');
  assert.deepEqual(new Set(reachable), new Set(species));
  for (const motor of [false, true]) {
    const seen = new Set();
    let last;
    for (let day = 1; day <= 72; day++) {
      const water = rollWaterDay(day, 881, motor, last);
      assert.notEqual(water.event, last);
      seen.add(water.event); last = water.event;
      assert.equal(todayAtSea({ ...fresh(), day, waterDay: water }), water);
    }
    assert.equal(seen.size, motor ? 4 : 3);
    assert.equal(seen.has('billfish'), motor);
    // Day one never posts a buyer that needs specialist tackle.
    for (let seed = 0; seed < 50; seed++) assert.equal(rollWaterDay(1, seed, motor).event, 'cargo');
  }
  const old = fresh(17);
  delete old.waterDay;
  const loaded = enterBay(old);
  assert.deepEqual(enterBay(JSON.parse(JSON.stringify(loaded))).waterDay, loaded.waterDay);
});

test('matched rigs raise bite frequency and ease the actual fight, with distinct jet and leap rhythms', () => {
  for (const id of ['squid', 'blueShark', 'thresher', 'swordfish']) {
    const rig = fish[id].rig;
    let ordinary = 0, fitted = 0;
    for (let seed = 0; seed < 5000; seed++) {
      ordinary += Number(specialBite([id], [], seed, false) === id);
      fitted += Number(specialBite([id], [rig], seed, false) === id);
    }
    assert.ok(fitted > 5 * ordinary && ordinary > 0);
    const a = { ...newFight(3, 2, id, 4, false, false), phase: 'fight' };
    const b = { ...a, matchedRig: true };
    for (let i = 0; i < 90; i++) { step(a, true); step(b, true); }
    assert.ok(b.tension < a.tension && b.distance < a.distance);
  }
  const f = newFight(1, 1, 'squid', 1, false, false);
  assert.equal(pull({ ...f, time: 2.6 }).surge, true);
  assert.equal(pull({ ...f, species: 'swordfish', time: 2.6 }).surge, false);
});

test('salvage hauls survive reload, pay once and a salvage-only trip advances the fishing day', () => {
  for (const reward of ['chest', 'junk']) {
    let s;
    for (let seed = 1; seed < 100; seed++) {
      s = fresh(seed);
      if ((salvageHaul(s.waterDay, emptySalvage()) === 'chest') === (reward === 'chest')) break;
    }
    const voyage = depart(s, 'pier'), id = voyage.trip.id, day = s.waterDay;
    const boat = { ...flotsamSites[day.site], heading: 0 };
    assert.equal(haulFlotsam(voyage, id, berth), voyage);
    const hauled = haulFlotsam(voyage, id, boat);
    assert.equal(haulFlotsam(hauled, id, boat), hauled);
    assert.equal(hauled.trip.bag.length, 0);
    assert.deepEqual(enterBay(JSON.parse(JSON.stringify(hauled))).salvage, hauled.salvage);
    const docked = dockAtPier(hauled, berth);
    assert.equal(docked.day, 2);
    if (reward === 'chest') {
      const c = docked.salvage.chests[0];
      assert.equal(openChest(hauled, c.id), hauled);
      const opened = openChest(docked, c.id);
      assert.equal(opened.coins, c.coins);
      assert.deepEqual(opened.salvage.relics, [c.relic]);
      assert.equal(openChest(opened, c.id), opened);
      const duplicate = openChest({ ...docked, salvage: { ...docked.salvage, relics: [c.relic] } }, c.id);
      assert.deepEqual(duplicate.salvage.relics, [c.relic]);
      assert.equal(duplicate.coins, c.coins + 10);
    } else {
      const item = salvageHaul(day, emptySalvage());
      const sold = sellJunk({ ...docked, salvage: { ...docked.salvage, relics: ['tally'] } });
      assert.equal(sold.coins, junk[item].value + 3);
      assert.equal(sellJunk(sold), sold);
    }
  }
});

test('earned gear and keepsakes are applied on the normal cast path and events affect their marked school', () => {
  let blue = 0, elsewhere = 0;
  for (let seed = 0; seed < 240; seed++) {
    const base = fresh(seed);
    const rich = { ...base, coins: 112, captain: { baitShark: true }, log: { mackerel: { firstDay: 1, firstKg: 1, best: 1, count: 1 } },
      waterDay: { ...base.waterDay, event: 'sharks' }, salvage: { ...emptySalvage(), relics: ['spool','float'] } };
    const voyage = depart(buy(rich, 'leader'), 'pier');
    assert.equal(voyage.coins, 0);
    for (const i of [4, 5]) {
      const p = patches[i];
      const f = castSchool(voyage, voyage.trip.id, { ...p, heading: 0 }, i, p).trip.fight;
      assert.equal(f.boneSpool, true);
      assert.equal(hookWindow(f) - hookWindow({ ...f, glassFloat: false }) > 0.34, true);
      const plain = { ...f, phase: 'fight', boneSpool: false }, boosted = { ...plain, boneSpool: true };
      step(plain, true); step(boosted, true);
      assert.ok(boosted.distance < plain.distance);
      if (f.species === 'blueShark') { assert.equal(f.matchedRig, true); if (i === 5) blue++; else elsewhere++; }
    }
  }
  assert.ok(blue > 60);
  assert.equal(elsewhere, 0);
});
