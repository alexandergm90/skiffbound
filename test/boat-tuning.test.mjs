import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, tune, canTune, nextTune } from '../src/campaign.ts';
import { capacity, gearLevel, tuning } from '../src/catalog.ts';
import { newFight, step } from '../src/fight.ts';

const catchOf = (id, species, kg, reserved = null) => ({ id, species, kg, reserved });

test('a bought part upgrades twice with coins and tray fish, smallest fish first', () => {
  const base = { ...fresh(5), gear: ['cooler'], coins: 2000 };
  assert.equal(gearLevel(base, 'cooler'), 1);
  assert.equal(gearLevel(base, 'reel'), 0);
  assert.equal(nextTune(base, 'reel'), undefined, 'a part must be bought before it can be upgraded');

  const tray = [catchOf(1, 'bream', 0.9), catchOf(2, 'bream', 0.4), catchOf(3, 'bream', 0.5), catchOf(4, 'bream', 0.6, 9), catchOf(7, 'bream', 0.7)];
  const two = tune({ ...base, stock: tray }, 'cooler');
  assert.equal(two.tune.cooler, 2);
  assert.equal(two.coins, 2000 - tuning.cooler[0].coins);
  assert.deepEqual(two.stock.map((c) => c.id), [1, 4], 'reserved and larger fish stay in the tray');

  assert.equal(canTune({ ...two, stock: [catchOf(5, 'grouper', 4)] }, 'cooler'), false);
  const three = tune({ ...two, stock: [catchOf(5, 'grouper', 4), catchOf(6, 'grouper', 5)] }, 'cooler');
  assert.equal(three.tune.cooler, 3);
  assert.equal(nextTune(three, 'cooler'), undefined);
  const capped = { ...three, stock: tray };
  assert.equal(tune(capped, 'cooler'), capped);
  assert.equal(tune({ ...two, stock: tray, trip: { id: 1 } }, 'cooler').tune.cooler, 2, 'no upgrades at sea');
});

test('the cooler levels carry 7, 9 and 11 fish; old gear lists still read as level 1', () => {
  assert.equal(capacity([]), 3);
  assert.equal(capacity(['cooler']), 7);
  assert.equal(capacity({ gear: ['cooler'], tune: { cooler: 2 } }), 9);
  assert.equal(capacity({ gear: ['cooler'], tune: { cooler: 3 } }, true), 13);
});

test('each reel level lets a fish come in sooner at lower tension', () => {
  const fightWith = (reel) => {
    const f = newFight(1, 0, 'bass', 3, false, reel);
    f.phase = 'fight';
    let peak = 0, ticks = 0;
    while (f.phase === 'fight' && ticks < 4000) {
      step(f, f.tension < 0.8);
      peak = Math.max(peak, f.tension);
      ticks++;
    }
    return { phase: f.phase, ticks };
  };
  const [one, two, three] = [true, 2, 3].map(fightWith);
  assert.equal(three.phase, 'landed');
  assert.ok(two.ticks < one.ticks && three.ticks < two.ticks, `${one.ticks} > ${two.ticks} > ${three.ticks}`);
});
