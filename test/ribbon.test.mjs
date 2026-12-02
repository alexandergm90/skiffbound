import test from 'node:test';
import assert from 'node:assert/strict';
import { banks, berth, patches, distance } from '../src/bay.ts';
import { fresh, depart, castRibbon, checkpoint, ready, dockAtPier, enterBay, ribbonAvailable } from '../src/campaign.ts';
import { inRibbonWater, ribbonPass, westReef, readRibbonCast, ribbonBeat } from '../src/ribbon.ts';
import { step, setHook } from '../src/fight.ts';

const boat = { ...westReef, heading: 0 };
const voyage = (gear = ['motor']) => depart({ ...fresh(29), gear }, 'pier');
const lead = (s, time = 4) => castRibbon(s, s.trip.id, boat, time, ribbonPass(time).lead);
function hook(s) {
  const f = { ...s.trip.fight };
  while (f.phase === 'cast') step(f, false);
  assert.equal(f.phase, 'bite');
  setHook(f);
  return f;
}
function finish(s, hold) {
  const f = hook(s);
  for (let i = 0; i < 3500 && f.phase === 'fight'; i++) step(f, hold(f));
  return checkpoint(s, f);
}

test('the west reef pass changes direction, stays fishable and leaves regular schools available', () => {
  assert.equal(ribbonPass(4).sign, -ribbonPass(12).sign);
  for (let t = 0; t < 16; t += 0.1) {
    const { shark, lead: ahead, charge } = ribbonPass(t);
    for (const p of [shark, ahead]) {
      assert.ok(inRibbonWater(p) && distance(boat,p) < 86);
      const coast = banks(p.y);
      assert.ok(p.x > coast.left && p.x < coast.right);
    }
    assert.equal(readRibbonCast(t, shark), 'spook');
    assert.equal(readRibbonCast(t, ahead), charge ? 'lead' : 'wide');
  }
  assert.ok(patches.every((p) => !inRibbonWater(p)));
});

test('wrong casts splash without a bite and a direct cast spooks only the current pass across reload', () => {
  const s = voyage(), id = s.trip.id, pass = ribbonPass(4);
  const locked = voyage([]);
  assert.equal(lead(locked), locked);
  assert.equal(castRibbon(s,id,berth,4,pass.lead),s);
  assert.equal(castRibbon(s,id+1,boat,4,pass.lead),s);
  for (const [spot, outcome] of [[pass.shark, 'spooked'], [{x:westReef.x,y:westReef.y+25}, 'wide']]) {
    const cast = castRibbon(s,id,boat,4,spot);
    const f = { ...cast.trip.fight };
    for (let i = 0; i < 90; i++) step(f,false);
    const after = checkpoint(cast,f);
    assert.equal(after.trip.reveal,outcome);
    const again = ready(enterBay(JSON.parse(JSON.stringify(after))));
    assert.equal(again.stock.length,0);
    if (outcome === 'spooked') assert.equal(lead(again,5),again);
    assert.equal(lead(again,12).trip.fight.ribbon,'lead');
  }
});

test('jump observations reflect the actual attempt and a successful release records the plaque exactly once', () => {
  const cast = lead(voyage());
  const lost = finish(cast, () => true);
  assert.equal(lost.trip.reveal,'ribbonLost');
  assert.equal(lost.ribbon.jumps,1);
  assert.equal(lost.ribbon.best,undefined);
  const retry = lead(ready(lost),5);
  const f = hook(retry);
  while (ribbonBeat(f.time) !== 'tail') step(f,false);
  const loaded = enterBay(JSON.parse(JSON.stringify(checkpoint(retry,f))));
  const resumed = { ...loaded.trip.fight };
  for (let i=0; i<2600 && resumed.phase==='fight'; i++) step(resumed,ribbonBeat(resumed.time)==='glide');
  const won = checkpoint(loaded,resumed);
  assert.equal(won.ribbon.jumps,3);
  assert.equal(won.ribbon.count,1);
  assert.equal(won.ribbon.best,resumed.kg);
  assert.equal(checkpoint(won,resumed),won);
  assert.equal(won.log.thresher.count,1);
  assert.deepEqual(won.trip.bag,[]);
  assert.deepEqual(won.stock,[]);
  assert.equal(lead(ready(won),12).trip.fight,null);
  const day2 = dockAtPier(won,berth);
  assert.equal(ribbonAvailable(day2),true);
  const second = finish(lead(depart(day2,'cove')), (f) => ribbonBeat(f.time)==='glide');
  assert.equal(second.ribbon.count,2);
  assert.equal(second.ribbon.best, Math.max(won.ribbon.best,second.trip.reveal.fish.kg));
});
