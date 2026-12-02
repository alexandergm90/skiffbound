import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fresh,
  depart,
  ready,
  castSchool,
  checkpoint,
  dockAtPier,
} from '../src/campaign.ts';
import { selectSurvey, fileSurvey, surveys } from '../src/surveys.ts';
import { berth, patches } from '../src/bay.ts';
import { capacity, waters } from '../src/catalog.ts';
function startCast(s, school, locker = false) {
  const p = patches[school];
  return castSchool(
    ready(s),
    s.trip.id,
    { ...p, heading: 0 },
    school,
    p,
    locker,
  );
}
function land(s, school, species, locker = false) {
  const state = startCast(s, school, locker);
  assert.ok(state.trip.fight);
  const f = { ...state.trip.fight, species, phase: 'landed' };
  assert.equal(f.school, school);
  const landed = checkpoint(state, f);
  assert.equal(checkpoint(landed, f), landed);
  return landed;
}
test('surveys count the specified species and school, survive reloads and pay once at the dock', () => {
  let s = fresh(7);
  assert.equal(selectSurvey(s, 'channel'), s);
  s = depart(selectSurvey(s, 'silver'), 'pier');
  s = land(s, 2, 'mackerel');
  assert.equal(s.surveys.counts.silver, undefined);
  s = land(s, 0, 'mackerel');
  assert.equal(s.trip.reveal.observed, true);
  assert.equal(s.surveys.counts.silver, 1);
  assert.equal(fileSurvey(s, 'silver'), s);
  s = dockAtPier(JSON.parse(JSON.stringify(s)), berth);
  const filed = fileSurvey(s, 'silver');
  assert.equal(filed.coins, s.coins + 8);
  assert.deepEqual(filed.stock, s.stock);
  assert.equal(fileSurvey(filed, 'silver'), filed);
  assert.equal(selectSurvey(filed, 'silver'), filed);
  assert.equal(selectSurvey(filed, 'reef'), filed);
  s = depart(selectSurvey(filed, 'channel'), 'pier');
  s = land(s, 2, 'bream');
  assert.equal(s.surveys.counts.channel, undefined);
  s = land(s, 1, 'sardine');
  s = land(s, 2, 'bream');
  assert.equal(s.surveys.counts.channel, 2);
});
test('every observation can be found at its specified school', () => {
  for (const spec of Object.values(surveys))
    for (const step of spec.steps) {
      const p = patches[step.school];
      assert.ok(waters[p.region].spots[p.spot].includes(step.fish), step.clue);
    }
});
test('locker adds two slots to either hold, blocks excess casts and preserves aboard fish after access is lost', () => {
  for (const gear of [[], ['cooler']]) {
    let s = depart({ ...fresh(9), gear }, 'pier');
    const original = capacity(gear),
      expanded = capacity(gear, true);
    assert.equal(expanded, gear.length ? 9 : 5);
    for (let i = 0; i < expanded; i++) {
      if (i === original) assert.equal(startCast(s, 0).trip.fight, null);
      s = land(s, 0, 'mackerel', true);
    }
    assert.equal(startCast(s, 0, true).trip.fight, null);
    const reloaded = JSON.parse(JSON.stringify(s));
    assert.equal(startCast(reloaded, 0, false).trip.fight, null);
    assert.equal(dockAtPier(reloaded, berth).stock.length, expanded);
  }
});

test('tracking a sighting and returning to a survey preserves observations and the landing receipt', () => {
  const first = selectSurvey(fresh(17), 'silver');
  const away = land(depart(first, 'pier'), 0, 'mackerel');
  const caught = [...away.trip.bag];
  const home = dockAtPier(away, berth);
  assert.deepEqual(home.lastLanding, caught);
  const pinned = {...home, trackedLead: {day: home.day, id: 'wreck'}};
  const resumed = selectSurvey(JSON.parse(JSON.stringify(pinned)), 'silver');
  assert.equal(resumed.trackedLead, undefined);
  assert.equal(resumed.surveys.counts.silver, 1);
  assert.deepEqual(resumed.stock, home.stock);
  const nextTrip = land(depart(resumed, 'pier'), 2, 'bream');
  const nextLanding = dockAtPier(nextTrip, berth);
  assert.deepEqual(nextLanding.lastLanding, nextTrip.trip.bag);
  assert.equal(nextLanding.stock.length, 2);
});
