import test from 'node:test';
import assert from 'node:assert/strict';
import { berth, fallingTide, placeName } from '../src/bay.ts';
import { cast, depart, dockAtPier, enterBay, fresh, harborSightings, retrieveLine, runIsActive } from '../src/campaign.ts';
import { sightings } from '../src/sightings.ts';

function finishDay(s) {
  const trip = depart(s, 'pier');
  const casting = cast(trip, trip.trip.id, 0);
  return dockAtPier(retrieveLine(casting, casting.trip.fight.id), berth);
}

test('the harbor posts two reachable destinations each fishing day using the live run and tide', () => {
  for (const motor of [false, true]) {
    for (const estuary of [false, true]) {
      const legacy = { ...fresh(11), gear: motor ? ['motor'] : [],
        surveys: { filed: estuary ? ['silver'] : [], counts: {} }, deliveredRunPair: estuary };
      delete legacy.chalkboard;
      let s = enterBay(legacy), previous;
      const seen = new Set();
      for (let day = 1; day <= 24; day++) {
        const board = harborSightings(s), ids = board.reports;
        assert.equal(board.day, day);
        assert.equal(ids.length, 2);
        assert.notEqual(placeName(sightings[ids[0]].point.y), placeName(sightings[ids[1]].point.y));
        assert.notDeepEqual(ids, previous);
        assert.equal(ids.includes('run'), runIsActive(s));
        if (ids.includes('ebb')) assert.ok(estuary && fallingTide(day));
        if (ids.includes('flood')) assert.ok(estuary && !fallingTide(day));
        ids.forEach((id) => seen.add(id));
        previous = ids;
        s = finishDay(s);
      }
      assert.equal(seen.has('cove'), motor);
      assert.equal(seen.has('ebb'), estuary);
      assert.equal(seen.has('flood'), estuary);
    }
  }
});

test('empty sailings, purchases and reloads preserve posted reports until a trip with a cast returns', () => {
  const old = { ...fresh(3), day: 6, nextMackerelRunDay: 8 };
  delete old.chalkboard;
  const s = enterBay(old);
  const board = harborSightings(s);
  const equipped = { ...s, gear: ['motor'], seed: 71 };
  assert.deepEqual(harborSightings(equipped), board);
  const emptyReturn = dockAtPier(depart(equipped, 'pier'), berth);
  assert.deepEqual(harborSightings(enterBay(JSON.parse(JSON.stringify(emptyReturn)))), board);
  const next = finishDay(emptyReturn);
  assert.equal(next.chalkboard.day, 7);
  assert.notDeepEqual(next.chalkboard.reports, board.reports);
});

test('older run schedules still give cove reports a turn', () => {
  for (const nextMackerelRunDay of [5, 6, 7]) {
    let s = enterBay({ ...fresh(18), day: 5, nextMackerelRunDay, gear: ['motor'] });
    const seen = new Set();
    for (let n = 0; n < 12; n++) {
      harborSightings(s).reports.forEach((id) => seen.add(id));
      s = finishDay(s);
    }
    assert.ok(seen.has('run') && seen.has('cove'));
  }
});
