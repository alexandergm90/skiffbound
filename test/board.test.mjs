import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, dock, depart, enterBay } from '../src/campaign.ts';
import { fish, price } from '../src/catalog.ts';
import { boardSlots, deliverJob, jobPicks, jobReady, makeJob, refreshBoard, renownFor, renownLevel, renownTitle } from '../src/board.ts';

const logOf = (...ids) => Object.fromEntries(ids.map((k) => [k, { firstDay: 1, firstKg: 1, best: 1, count: 1 }]));
const veteran = (seed = 5, extra = {}) => ({ ...fresh(seed), delivered: 1, log: logOf('mackerel', 'bream', 'bass', 'grouper'), ...extra });
const catchOf = (id, species, kg, reserved = null) => ({ id, species, kg, reserved });

test('the board opens after the first delivery and only asks for species already landed', () => {
  const closed = { ...fresh(5), log: logOf('mackerel') };
  assert.equal(refreshBoard(closed), closed);
  for (let seed = 0; seed < 40; seed++) {
    const s = refreshBoard(veteran(seed));
    assert.equal(s.board.jobs.length, 3);
    for (const j of s.board.jobs) {
      for (const [k] of j.want) assert.ok(['mackerel', 'bream', 'bass', 'grouper'].includes(k));
      assert.ok(j.due >= s.day + 2 && j.due <= s.day + 4);
      const base = j.want.reduce((n, [k, q]) => n + q * price(k, j.minKg ?? fish[k].kg[0]), 0);
      assert.ok(j.payout > base, 'a job always beats the plain sale price');
    }
    assert.equal(refreshBoard(s), s);
    // A reload keeps the same jobs.
    assert.deepEqual(enterBay(JSON.parse(JSON.stringify(s))).board, s.board);
  }
});

test('renown levels grow without end and unlock harder jobs and extra slots', () => {
  assert.deepEqual([0, 3, 4, 11, 12, 24, 40].map(renownLevel), [0, 0, 1, 1, 2, 3, 4]);
  assert.equal(renownLevel(renownFor(30)), 30);
  assert.equal(renownTitle(0), 'Newcomer');
  assert.equal(renownTitle(9), 'Legend of the quay III');
  assert.deepEqual([0, 3, 6].map(boardSlots), [3, 4, 5]);
  const kinds = new Set();
  for (let serial = 0; serial < 200; serial++) {
    const novice = makeJob(veteran(), { renown: 0, delivered: 0, serial, jobs: [] }, 0);
    assert.equal(novice.kind, 'haul');
    kinds.add(makeJob(veteran(), { renown: 60, delivered: 0, serial, jobs: [] }, 5).kind);
  }
  assert.deepEqual(kinds, new Set(['haul', 'trophy', 'fresh', 'pair']));
});

test('delivering a job pays, earns renown and only takes eligible unreserved fish', () => {
  let s = refreshBoard(veteran());
  const job = { id: 99, kind: 'trophy', client: 'Chef Tomas', want: [['bass', 1]], minKg: 4, posted: 1, due: s.day + 2, payout: 50, renown: 2 };
  s = { ...s, board: { ...s.board, jobs: [job] }, stock: [catchOf(1, 'bass', 3.9), catchOf(2, 'bass', 4.6, 7), catchOf(3, 'bass', 5.1), catchOf(4, 'bass', 4.2)] };
  assert.deepEqual(jobPicks(s, job)[0].map((c) => c.id), [4]);
  const paid = deliverJob(s, 99);
  assert.equal(paid.coins, s.coins + 50);
  assert.equal(paid.board.renown, 2);
  assert.deepEqual(paid.stock.map((c) => c.id), [1, 2, 3]);
  assert.equal(deliverJob(paid, 99), paid);
  // Fresh jobs only take fish from the latest trip, and expired jobs cannot be delivered.
  const freshJob = { ...job, id: 100, kind: 'fresh', minKg: undefined };
  const stale = { ...s, board: { ...s.board, jobs: [freshJob] }, lastLanding: [1] };
  assert.deepEqual(jobPicks(stale, freshJob)[0].map((c) => c.id), [1]);
  assert.equal(jobReady({ ...stale, lastLanding: [] }, freshJob), false);
  assert.equal(deliverJob({ ...stale, day: freshJob.due + 1 }, 100).coins, stale.coins);
});

test('expired jobs are replaced when a fishing trip docks on a later day', () => {
  let s = refreshBoard(veteran());
  const oldIds = s.board.jobs.map((j) => j.id);
  s = { ...s, day: Math.max(...s.board.jobs.map((j) => j.due)) };
  for (let i = 0; i < 2; i++) {
    const out = depart(s, 'pier');
    s = dock({ ...out, trip: { ...out.trip, casts: 1 } }, out.trip.id);
  }
  assert.equal(s.board.jobs.length, 3);
  assert.ok(s.board.jobs.every((j) => !oldIds.includes(j.id) && j.due >= s.day));
});

test('job payout multipliers stop growing after level eight', async () => {
  const { payoutRate } = await import('../src/board.ts');
  assert.equal(payoutRate(8), payoutRate(30));
  assert.ok(payoutRate(8) > payoutRate(7));
});

test('any first delivery opens the board and the harbor rebuild', async () => {
  const { boardOpen } = await import('../src/board.ts');
  const s = fresh(9);
  assert.equal(boardOpen(s), false);
  assert.ok(boardOpen({ ...s, delivered: 1 }), 'a stall order');
  assert.ok(boardOpen({ ...s, captain: { eventOrders: 1 } }), 'a Today at Sea buyer');
  assert.ok(boardOpen({ ...s, waterDay: { day: 1, event: 'cargo', site: 0, roll: 1, orderFilled: true } }), 'an older save with a sea order');
  assert.ok(boardOpen({ ...s, fishmonger: { day: 1, filled: true } }), 'the fishmonger');
});
