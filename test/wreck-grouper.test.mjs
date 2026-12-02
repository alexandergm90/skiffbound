import test from 'node:test';
import assert from 'node:assert/strict';
import { berth, distance, wreck } from '../src/bay.ts';
import { castWreck, checkpoint, depart, dockAtPier, fresh, ready } from '../src/campaign.ts';
import { hookedGrouper, setHook, step, wreckBeat } from '../src/fight.ts';

const boat = { x: 304, y: 1108, heading: -0.5 };
function start(reel = false) {
  const campaign = depart({ ...fresh(91), gear: reel ? ['reel'] : [] }, 'pier');
  const s = castWreck(campaign, campaign.trip.id, boat);
  const f = { ...s.trip.fight };
  while (f.phase === 'cast') step(f, false);
  setHook(f);
  return { campaign, s, f };
}

test('sustained reeling catches the wreck, while releasing even shortly into a dive saves the line', () => {
  const { s, f } = start();
  while (f.phase === 'fight') step(f, true);
  assert.equal(f.phase, 'escaped');
  assert.equal(wreckBeat(f.time), 'dive');
  const loss = checkpoint(s, f);
  assert.equal(loss.trip.reveal, 'snagged');
  assert.deepEqual(loss.stock, s.stock);
  const retry = castWreck(ready(loss), loss.trip.id, boat);
  assert.ok(retry.trip.fight.wreckGrouper);
  assert.notEqual(retry.trip.fight.id, f.id);

  const late = start().f;
  while (wreckBeat(late.time) !== 'dive') step(late, true);
  for (let i = 0; i < 18; i++) step(late, true);
  for (let i = 0; i < 20; i++) step(late, false);
  assert.equal(late.phase, 'fight');
  assert.equal(late.strain, 0);
});

test('both reels expose two distinct, visible dives and an offline reload preserves the outcome', () => {
  for (const upgraded of [false, true]) {
    const { campaign, s, f } = start(upgraded);
    assert.deepEqual(s.visits, campaign.visits);
    const turns = [], dives = [];
    let previous = 'open', restored;
    while (f.phase === 'fight' && f.time < 40) {
      const beat = wreckBeat(f.time);
      if (beat !== previous && beat === 'turn') turns.push(f.time);
      if (beat !== previous && beat === 'dive') dives.push(f.time);
      if (dives.length === 1 && beat === 'dive' && f.time - dives[0] > 1 && !restored) {
        assert.ok(distance(hookedGrouper(f, boat), wreck.timbers) < 20);
        restored = JSON.parse(JSON.stringify(checkpoint(s, f))).trip.fight;
      }
      const held = beat === 'open' || beat === 'clear';
      step(f, held);
      if (restored) step(restored, held);
      previous = beat;
    }
    assert.equal(f.phase, 'landed');
    assert.deepEqual(restored, f);
    assert.equal(turns.length, 2);
    assert.equal(dives.length, 2);
    assert.ok(dives.every((time, i) => time - turns[i] >= 1));
    const caught = checkpoint(s, f);
    assert.equal(caught.stock[0].wreckGrouper, true);
    assert.ok(caught.stock[0].kg >= 8);
    assert.equal(caught.log.grouper.wreckBest, caught.stock[0].kg);
    assert.equal(checkpoint(caught, f), caught);
    const again = ready(caught);
    assert.equal(castWreck(again, again.trip.id, boat), again);
    const next = depart(dockAtPier(again, berth), 'pier');
    assert.ok(castWreck(next, next.trip.id, boat).trip.fight.wreckGrouper);
  }
});

test('the wreck requires casting range and hold space', () => {
  const { campaign: s } = start();
  assert.equal(castWreck(s, s.trip.id, berth), s);
  const full = { ...s, trip: { ...s.trip, bag: [1, 2, 3] } };
  assert.equal(castWreck(full, full.trip.id, boat), full);
});
