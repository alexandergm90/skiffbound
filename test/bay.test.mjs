import test from 'node:test';
import assert from 'node:assert/strict';
import {
  banks,
  berth,
  castRange,
  current,
  distance,
  launchBoat,
  nearDock,
  patches,
  sail,
  schoolAt,
  tide,
  worldPoint,
} from '../src/bay.ts';
import {
  cast,
  castSchool,
  checkpoint,
  depart,
  dockAtPier,
  enterBay,
  fresh,
  retrieveLine,
  savePose,
} from '../src/campaign.ts';

const dt = 1 / 60;
const north = { x: 0, y: -1 };
function travel(b, stick, seconds, motor = false) {
  for (let n = 0; n < seconds * 60; n++) sail(b, stick, motor, dt);
}

test('initial drags pick up promptly and settle at the requested speed', () => {
  for (const [motor, topSpeed] of [[false, 68], [true, 153]]) {
    for (const throttle of [0.25, 1]) {
      const boat = launchBoat({ ...berth, x: 317 });
      const stick = { x: 0, y: -throttle };
      const target = throttle * topSpeed;
      travel(boat, stick, 0.1, motor);
      assert.ok(-boat.vy > 0.69 * target && -boat.vy < 0.75 * target);
      travel(boat, stick, 2, motor);
      assert.ok(Math.abs(-boat.vy - target) < 0.001);
    }
  }
});

test('the first school is visible from the berth and a direct approach takes seconds', () => {
  const b = launchBoat();
  const target = schoolAt(0, 0);
  const top = worldPoint(0, 0, 320, 568, b);
  const bottom = worldPoint(320, 568, 320, 568, b);
  assert.ok(
    target.x > top.x &&
      target.x < bottom.x &&
      target.y > top.y &&
      target.y < bottom.y,
  );
  assert.ok(distance(b, target) > castRange);
  const d = distance(b, target);
  const stick = { x: (target.x - b.x) / d, y: (target.y - b.y) / d };
  travel(b, stick, 2);
  assert.ok(distance(b, target) < castRange);
  const from = { ...b };
  travel(b, { x: 0, y: 0 }, 2);
  assert.ok(distance(b, from) > 2 && distance(b, from) < 15);
});
test('headland passage resists oars, pushes a released boat south, and allows round-trip motor passage', () => {
  const b = launchBoat({ ...berth, x: 317 });
  let ticks = 0;
  while (b.y > tide.south && ticks < 1800) {
    sail(b, north, false, dt);
    ticks++;
  }
  assert.ok(ticks / 60 > 15 && ticks / 60 < 25);
  travel(b, north, 14);
  assert.ok(b.y > tide.north && current(b.y) > 60);
  const low = b.y;
  travel(b, { x: 0, y: 0 }, 1.5);
  assert.ok(b.y > low + 20);
  travel(b, north, 5, true);
  assert.ok(b.y < tide.north);
  travel(b, { x: 0, y: 1 }, 5, true);
  assert.ok(b.y > tide.south);
});
test('glancing against a bank allows travel along it and turning away', () => {
  const b = launchBoat({ x: 130, y: 1720, heading: 0 });
  travel(b, { x: -0.7, y: -0.7 }, 1.3);
  assert.ok(b.x >= banks(b.y).left && b.y < 1690);
  const x = b.x;
  travel(b, { x: 1, y: 0 }, 0.75);
  assert.ok(b.x > x + 25);
});
test('legacy trips resume at the pier with the same encounter, holdings and installed motor', () => {
  const stock = [{ id: 10, species: 'mackerel', kg: 0.55, reserved: 1 }];
  const old = depart(
    { ...fresh(18), stock, coins: 83, gear: ['motor'], serial: 11 },
    'cove',
  );
  const existing = cast(old, old.trip.id, 1);
  const restored = enterBay(JSON.parse(JSON.stringify(existing)));
  assert.deepEqual(restored.trip.pose, berth);
  assert.deepEqual(restored.trip.fight.id, existing.trip.fight.id);
  assert.ok(distance(berth, restored.trip.fight.target) <= castRange);
  for (const field of ['stock', 'coins', 'gear', 'log', 'orders', 'visits'])
    assert.deepEqual(restored[field], existing[field]);
  const underway = savePose(restored, restored.trip.id, { ...berth, y: 912 });
  assert.equal(enterBay(underway), underway);
});
test('casting and docking require physical proximity and reject repeated or stale events', () => {
  const start = depart(fresh(3), 'pier'),
    id = start.trip.id,
    target = schoolAt(0, 0);
  assert.equal(castSchool(start, id, berth, 0, target), start);
  const boat = { ...berth, x: target.x, y: target.y + 50 };
  const underway = castSchool(start, id, boat, 0, target);
  assert.equal(underway.visits.pier[patches[0].spot], 1);
  assert.equal(underway.trip.fight.spot, patches[0].spot);
  assert.equal(castSchool(underway, id, boat, 0, target), underway);
  assert.equal(dockAtPier(underway, berth), underway);
  const active = underway.trip.fight;
  const retrieved = retrieveLine(underway, active.id);
  assert.equal(retrieved.trip.fight, null);
  assert.equal(
    checkpoint(retrieved, { ...active, phase: 'landed' }),
    retrieved,
  );
  assert.equal(dockAtPier(retrieved, boat), retrieved);
  assert.ok(nearDock(berth));
  assert.equal(dockAtPier(retrieved, berth).trip, null);
  assert.equal(
    castSchool(start, id, { ...berth, ...patches[6] }, 6, schoolAt(6, 0)),
    start,
  );
});
