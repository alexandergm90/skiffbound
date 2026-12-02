import test from 'node:test';
import assert from 'node:assert/strict';
import { cast, depart, fresh, checkpoint, ready } from '../src/campaign.ts';
import { aimAt, readWater } from '../src/casting.ts';
import { step, setHook, dipTime, flightTime } from '../src/fight.ts';
const trip = depart(fresh(19), 'pier');
function until(f, condition) {
  for (let i = 0; i < 900 && !condition(f); i++) step(f, true);
  assert.ok(condition(f));
}

test('cast keeps the chosen landing point and makes accuracy matter', () => {
  const near = cast(trip, trip.trip.id, { x: 181, y: 155 }),
    far = cast(trip, trip.trip.id, { x: 195, y: 235 });
  assert.deepEqual(near.trip.fight.landing, { x: 181, y: 155 });
  assert.equal(near.trip.fight.spot, 1);
  assert.ok(dipTime(near.trip.fight) < dipTime(far.trip.fight));
  assert.equal(readWater('cove', { x: 78, y: 217 }).spot, 0);
  assert.deepEqual(aimAt('cove', -100, -100), { x: 23, y: 193 });
  assert.equal(cast(trip, trip.trip.id, { x: NaN, y: 0 }), trip);
});
test('only a deliberate strike during the dip starts the fight, including after reload', () => {
  const save = cast(trip, trip.trip.id, 1),
    f = { ...save.trip.fight };
  setHook(f);
  assert.equal(f.phase, 'cast');
  until(f, (v) => v.phase === 'bite');
  const resumed = JSON.parse(JSON.stringify(checkpoint(save, f))).trip.fight;
  step(resumed, true);
  assert.equal(resumed.phase, 'bite');
  assert.equal(resumed.distance, 1);
  setHook(resumed);
  assert.equal(resumed.phase, 'fight');
  setHook(resumed);
  step(resumed, true);
  assert.ok(resumed.distance < 1);
  assert.equal(resumed.phase, 'fight');
});
test('early and late strikes retire a single cast and permit a retry', () => {
  for (const reason of ['early', 'missed']) {
    const save = cast(trip, trip.trip.id, 0),
      f = { ...save.trip.fight };
    if (reason === 'early') {
      until(f, (v) => v.age >= flightTime);
      setHook(f);
    } else {
      until(f, (v) => v.phase === 'missed');
      setHook(f);
    }
    assert.equal(f.phase, reason);
    const failed = checkpoint(save, f);
    assert.equal(failed.trip.reveal, reason);
    assert.equal(failed.stock, save.stock);
    assert.equal(failed.coins, save.coins);
    assert.equal(checkpoint(failed, f), failed);
    assert.ok(cast(ready(failed), save.trip.id, 0).trip.fight);
  }
});
