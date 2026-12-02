import test from 'node:test';
import assert from 'node:assert/strict';
import { castDrift, checkpoint, depart, fresh, retrieveLine } from '../src/campaign.ts';
import { banks, driftFloat, reedRise } from '../src/bay.ts';
import { driftSeconds, flightTime, setHook, step } from '../src/fight.ts';

const boat = { x: reedRise.x - 35, y: reedRise.y, heading: 0 };
function trip(day) {
  return depart({ ...fresh(17), day, deliveredRunPair: true,
    surveys: { filed: ['silver'], counts: { silver: 1 } } }, 'pier');
}
function throughCast(f) {
  for (let i = 0; i < 600 && f.phase === 'cast'; i++) step(f, false);
  return f.phase;
}

test('the same reed bed takes an upstream drift on either tide, including after a saved cast', () => {
  for (const day of [3, 4]) {
    const s = trip(day);
    const start = { x: reedRise.x, y: reedRise.y + (day === 3 ? 24 : -24) };
    const cast = castDrift(s, s.trip.id, boat, start);
    const f = { ...cast.trip.fight };
    for (let i = 0; i < 60; i++) step(f, false);
    const resume = JSON.parse(JSON.stringify(checkpoint(cast, f))).trip.fight;
    assert.equal(throughCast(f), 'bite');
    assert.equal(throughCast(resume), 'bite');
    assert.equal(resume.biteAt, f.biteAt);
    assert.ok(Math.abs(driftFloat(start, day, driftSeconds(f)).y - reedRise.y) <= 6);
    const secondsAtBite = driftSeconds(f);
    setHook(f);
    for (let i = 0; i < 10; i++) step(f, true);
    assert.equal(f.phase, 'fight');
    assert.equal(driftSeconds(f), secondsAtBite);
  }
});

test('wide, downstream and direct splashes never award a fish and can be retried', () => {
  for (const day of [3, 4]) {
    const s = trip(day), lead = day === 3 ? 24 : -24;
    for (const target of [reedRise, { x: reedRise.x, y: reedRise.y - lead },
      { x: reedRise.x - 30, y: reedRise.y + lead }]) {
      const cast = castDrift(s, s.trip.id, boat, target);
      const f = { ...cast.trip.fight };
      assert.equal(throughCast(f), 'drifted');
      assert.ok(f.age > flightTime);
      const ended = checkpoint(cast, f);
      assert.equal(ended.trip.fight, null);
      assert.equal(ended.trip.reveal, 'drifted');
      assert.deepEqual(ended.stock, s.stock);
      assert.deepEqual(ended.trip.bag, []);
      const retrieved = retrieveLine(cast, f.id);
      assert.ok(castDrift(retrieved, s.trip.id, boat, target).trip.fight);
    }
  }
});

test('drift casts require open water, the unlocked estuary, casting range and hold space', () => {
  const s = trip(3), id = s.trip.id;
  const locked = { ...s, deliveredRunPair: undefined };
  assert.equal(castDrift(locked, id, boat, reedRise), locked);
  const full = { ...s, trip: { ...s.trip, bag: [1, 2, 3] } };
  assert.equal(castDrift(full, id, boat, reedRise), full);
  assert.equal(castDrift(s, id, { ...boat, y: 2260 }, reedRise), s);
  const dry = { x: banks(reedRise.y).right + 2, y: reedRise.y };
  assert.equal(castDrift(s, id, boat, dry), s);
  for (const day of [3, 4]) {
    for (let t = 0; t <= 7; t += 0.25) {
      const p = driftFloat({ x: reedRise.x + 13, y: reedRise.y }, day, t);
      assert.ok(p.x > banks(p.y).left && p.x < banks(p.y).right);
    }
  }
});
