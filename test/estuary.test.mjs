import test from 'node:test';
import assert from 'node:assert/strict';
import { accessible, castSchool, checkpoint, depart, dockAtPier, enterBay, fresh, savePose } from '../src/campaign.ts';
import { banks, berth, estuaryGate, launchBoat, patches, placeName, reedFlow, reedSchool, sail, schoolAt } from '../src/bay.ts';

const survey = { counts: { silver: 1 }, filed: ['silver'] };
const index = patches.findIndex((p) => p.region === 'estuary');
const at = (day) => ({ ...reedSchool(day), heading: 0 });

test('both accomplishments open the estuary and an older fishmonger receipt survives order rotation', () => {
  const old = { ...fresh(17), day: 5, fishmonger: { day: 2, filled: true } };
  delete old.visits.estuary;
  delete old.visitedZones;
  old.visits.cove[0] = 2;
  assert.equal(accessible(old, 'estuary'), false);
  assert.equal(accessible({ ...fresh(), surveys: survey }, 'estuary'), false);
  const restored = enterBay({ ...old, surveys: survey });
  assert.deepEqual(restored.visits.estuary, [0, 0, 0]);
  assert.ok(restored.visitedZones.includes('Sheltered Cove'));
  assert.ok(restored.deliveredRunPair);
  const trip = depart(restored, 'pier');
  const cast = castSchool(trip, trip.trip.id, at(5), index, schoolAt(index, 0, 5));
  const docked = dockAtPier(checkpoint(cast, { ...cast.trip.fight, phase: 'missed' }), berth);
  assert.equal(docked.fishmonger.filled, false);
  assert.equal(accessible(JSON.parse(JSON.stringify(docked)), 'estuary'), true);
});

test('closed lanterns stop both boats, hide the fishing ground and reject casts and saved poses across the gate', () => {
  const s = depart(fresh(), 'pier');
  assert.equal(depart(fresh(), 'estuary').trip, null);
  assert.equal(castSchool(s, s.trip.id, at(1), index, reedSchool(1)), s);
  assert.equal(savePose(s, s.trip.id, at(1)), s);
  for (const motor of [false, true]) {
    const b = launchBoat({ x: 271, y: estuaryGate - 35, heading: 0 });
    for (let n = 0; n < 180; n++) sail(b, { x: 0, y: 1 }, motor, 1 / 60);
    assert.ok(b.y < estuaryGate);
    for (let n = 0; n < 90; n++) sail(b, { x: 0, y: 1 }, motor, 1 / 60, true);
    assert.equal(placeName(b.y), 'Reed Channel');
  }
});

test('the tide moves the school and current, and estuary fish use the ordinary hold and log', () => {
  for (const [day, expected] of [[3, 'bass'], [4, 'mullet']]) {
    const s = depart({ ...fresh(7), day, surveys: survey, deliveredRunPair: true }, 'pier');
    const id = s.trip.id, boat = at(day), p = schoolAt(index, 1, day);
    assert.ok(p.x > banks(p.y).left + 14 && p.x < banks(p.y).right - 14);
    assert.equal(castSchool(s, id, at(day + 1), index, reedSchool(day + 1)), s);
    const located = savePose(s, id, boat);
    assert.ok(located.visitedZones.includes('Reed Channel'));
    const cast = castSchool(located, id, boat, index, p);
    assert.equal(cast.trip.region, 'estuary');
    assert.deepEqual(cast.trip.fight.target, p);
    const catchSave = checkpoint(cast, { ...cast.trip.fight, phase: 'landed' });
    assert.equal(catchSave.stock[0].species, expected);
    assert.equal(catchSave.log[expected].count, 1);
    assert.equal(catchSave.trip.bag.length, 1);
    assert.equal(Math.sign(reedFlow(p.y, day)), day === 3 ? -1 : 1);
  }
});
