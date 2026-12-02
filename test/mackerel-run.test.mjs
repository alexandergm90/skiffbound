import test from 'node:test';
import assert from 'node:assert/strict';
import {
  banks,
  berth,
  castRange,
  current,
  distance,
  mackerelRunAt,
  patches,
  pieces,
} from '../src/bay.ts';
import {
  castMackerelRun,
  castSchool,
  checkpoint,
  depart,
  deliverRunOrder,
  dockAtPier,
  fresh,
  ready,
  release,
  reserve,
  runIsActive,
  runOrderQuote,
  savePose,
} from '../src/campaign.ts';

test('the run follows fishing days and is immediately available on eligible older saves', () => {
  const first = depart(fresh(9), 'pier');
  assert.equal(runIsActive(first), false);
  const school = patches[0];
  const cast = castSchool(
    first,
    first.trip.id,
    { ...school, heading: 0 },
    0,
    school,
  );
  const missed = checkpoint(cast, { ...cast.trip.fight, phase: 'missed' });
  const dayTwo = dockAtPier(missed, berth);
  assert.equal(runIsActive(dayTwo), true);
  const next = depart(dayTwo, 'pier');
  const empty = dockAtPier(next, berth);
  assert.equal(empty.day, 2);
  assert.equal(runIsActive(empty), true);
  assert.equal(runIsActive({ ...fresh(), day: 12 }), true);
});

function catchFromRun(s) {
  const cast = castMackerelRun(s, s.trip.id, mackerelRunAt(0), 0);
  assert.ok(cast.trip.fight?.headlandRun);
  return ready(checkpoint(cast, { ...cast.trip.fight, phase: 'landed' }));
}

test('two fish from the moving school earn the posted bonus once across a reload and day rollover', () => {
  const firstDay = fresh(18);
  assert.equal(runOrderQuote(firstDay), null);
  const offer = { ...firstDay, day: 2 };
  assert.deepEqual(runOrderQuote(offer), { day: 2, ids: [], payout: 28 });
  const one = catchFromRun(depart(offer, 'pier'));
  const two = catchFromRun(JSON.parse(JSON.stringify(one)));
  assert.equal(deliverRunOrder(two, 2), two);
  const docked = dockAtPier(two, berth);
  assert.equal(docked.day, 3);
  assert.equal(runIsActive(docked), false);
  const ids = two.trip.bag;
  assert.deepEqual(runOrderQuote(docked), { day: 2, ids, payout: 40 });
  const resumed = JSON.parse(JSON.stringify(docked));
  const reserved = reserve(resumed, resumed.orders[0].id, [ids[0]]);
  assert.equal(deliverRunOrder(reserved, 2), reserved);
  const back = release(reserved, ids[0], resumed.orders[0].id);
  const paid = deliverRunOrder(back, 2);
  assert.equal(paid.coins, back.coins + 40);
  assert.deepEqual(paid.stock, []);
  assert.deepEqual(paid.orders, back.orders);
  assert.deepEqual(paid.log, back.log);
  assert.equal(deliverRunOrder(paid, 2), paid);
  assert.equal(runOrderQuote(paid), null);
});

test('separate voyages qualify for base pay and saved pairs take priority over mixed stock', () => {
  const first = catchFromRun(depart({ ...fresh(1), day: 2 }, 'pier'));
  let s = dockAtPier(first, berth);
  assert.equal(deliverRunOrder(s, 2), s);
  // Sail through the two quiet days; keep the first run fish on the counter.
  for (let day = 3; day <= 4; day++) {
    const voyage = depart(s, 'pier');
    const spot = patches[0];
    const cast = castSchool(voyage, voyage.trip.id, { ...spot, heading: 0 }, 0, spot);
    s = dockAtPier(checkpoint(cast, { ...cast.trip.fight, phase: 'landed' }), berth);
    if (day === 3) assert.equal(runOrderQuote(s), null);
  }
  const second = catchFromRun(depart(s, 'pier'));
  const mixed = dockAtPier(second, berth);
  assert.deepEqual(runOrderQuote(mixed), {
    day: 5, ids: [first.trip.bag[0], second.trip.bag[0]], payout: 28,
  });
  assert.equal(deliverRunOrder(mixed, 2), mixed);
  const base = deliverRunOrder(mixed, 5);
  assert.equal(base.coins, 28);
  assert.equal(base.stock.length, 2);
  assert.ok(base.stock.every((c) => !c.headlandRun));
  const pair = catchFromRun(second);
  const bonus = dockAtPier(pair, berth);
  assert.deepEqual(runOrderQuote(bonus), { day: 5, ids: pair.trip.bag, payout: 40 });
  assert.ok(deliverRunOrder(bonus, 5).stock.some((c) => c.id === first.trip.bag[0]));
});

test('older counter stock with unknown trip provenance can fill a run order for base pay', () => {
  const old = { ...fresh(9), day: 8, serial: 4, stock: [2, 3, 4].map((id) =>
    ({ id, species: 'mackerel', kg: 0.6, reserved: null, ...(id !== 3 ? { headlandRun: true } : {}) })) };
  assert.deepEqual(runOrderQuote(old), { day: 8, ids: [2, 4], payout: 28 });
  const paid = deliverRunOrder(old, 8);
  const other = catchFromRun(depart(paid, 'pier'));
  assert.equal(runOrderQuote(dockAtPier(other, berth)), null);
});

test('a run catch keeps its cast point and grants one ordinary mackerel without advancing fixed schools', () => {
  const seconds = 7,
    target = mackerelRunAt(seconds);
  const idle = depart(fresh(11), 'pier');
  assert.equal(castMackerelRun(idle, idle.trip.id, target, seconds), idle);
  const s = depart({ ...fresh(11), day: 2 }, 'pier'),
    id = s.trip.id;
  assert.equal(castMackerelRun(s, id, berth, seconds), s);
  const cast = castMackerelRun(s, id, target, seconds);
  const f = cast.trip.fight;
  assert.equal(f.species, 'mackerel');
  assert.equal(f.school, undefined);
  assert.deepEqual(cast.visits, s.visits);
  assert.equal(castMackerelRun(cast, id, target, seconds), cast);
  const loaded = JSON.parse(
    JSON.stringify(savePose(cast, id, target, seconds + 3)),
  );
  assert.deepEqual(loaded.trip.fight.target, { x: target.x, y: target.y });
  assert.ok(
    distance(loaded.trip.fight.target, mackerelRunAt(loaded.trip.runSeconds)) >
      10,
  );
  const finished = { ...f, phase: 'landed' };
  const landed = checkpoint(loaded, finished);
  assert.equal(checkpoint(landed, finished), landed);
  assert.equal(landed.stock[0].headlandRun, true);
  assert.equal(landed.log.mackerel.count, 1);
  const full = {
    ...ready(landed),
    trip: { ...ready(landed).trip, bag: [1, 2, 3] },
  };
  assert.equal(castMackerelRun(full, id, target, seconds), full);
  const docked = dockAtPier(landed, berth);
  assert.equal(docked.day, 3);
  assert.equal(runIsActive(docked), false);
  assert.equal(runIsActive({ ...docked, day: 5 }), true);
});

test('the whole moving school route stays in fishable water south of the current', () => {
  for (let i = 0; i < 240; i++) {
    const p = mackerelRunAt(i / 10),
      bank = banks(p.y);
    assert.equal(current(p.y), 0);
    assert.ok(p.x > bank.left + 35 && p.x < bank.right - 35);
    assert.ok(distance(p, patches[5]) > 40);
    for (const piece of pieces) {
      const s = piece.solid;
      if (s)
        assert.ok(
          Math.hypot(
            (p.x - piece.x - s.dx) / (s.rx + 20),
            (p.y - piece.y - s.dy) / (s.ry + 20),
          ) > 1,
        );
    }
  }
  assert.ok(distance(mackerelRunAt(6), mackerelRunAt(18)) > castRange * 2);
});
