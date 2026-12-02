import test from 'node:test';
import assert from 'node:assert/strict';
import * as game from '../src/campaign.ts';
import { banks, berth, patches, schoolAt } from '../src/bay.ts';
import { echoes, crest, baitAtReef, castGuide, wakeStage } from '../src/needle.ts';
import { setHook, step } from '../src/fight.ts';

const pose = p => ({ ...p, heading:0 });
const equipped = () => ({ ...game.fresh(31), gear:['motor','reel','offshore'], captain:{permit:true,bankLanded:2},
  bell:{charted:true,landedBest:9} });
function discover(s) {
  for (const e of echoes) s=game.scanEcho(s,s.trip.id,pose(e));
  return s;
}
function cast(s, target = castGuide(crest,baitAtReef(s.day))) {
  return game.castReef(s,s.trip.id,pose(crest),target);
}
test('three ordered depth readings require the fitted sounder and survive a return to port', () => {
  let s=game.depart(equipped(),'pier');
  assert.equal(cast(s),s);
  assert.equal(game.scanEcho(s,s.trip.id,pose(crest)),s);
  const locked={...s,bell:{charted:true}};
  assert.equal(game.scanEcho(locked,s.trip.id,pose(echoes[0])),locked);
  s=game.scanEcho(s,s.trip.id,pose(echoes[0]));
  assert.equal(game.scanEcho(s,s.trip.id,pose(echoes[0])),s);
  s=game.depart(game.enterBay(JSON.parse(JSON.stringify(game.dockAtPier(s,berth)))),'pier');
  s=game.scanEcho(s,s.trip.id,pose(echoes[1]));
  assert.equal(game.reefCharted(s),false);
  s=game.scanEcho(s,s.trip.id,pose(crest));
  assert.equal(game.reefCharted(s),true);
  assert.equal(game.scanEcho(s,s.trip.id,pose(crest)),s);
});
test('retrieve misses explain a short cast, a premature pause and winding all the way in', () => {
  const s=discover(game.depart(equipped(),'pier'));
  for(const [reason,landing] of [['short',pose(crest)],['sank',undefined],['turned',undefined]]){
    const f=cast(s,landing).trip.fight;
    for(let i=0;i<600 && f.phase==='cast';i++) step(f,reason!=='sank' || i<62);
    assert.equal(f.phase,'missed'); assert.equal(f.retrieve.result,reason);
  }
});
test('both tide faces support a crossing cast; an amberjack taken home fits working baitfish readings', () => {
  assert.notEqual(baitAtReef(1).x,baitAtReef(2).x);
  for(const day of [1,2]){
    let s=discover(game.depart({...equipped(),day},'pier'));
    const guide=castGuide(crest,baitAtReef(day));
    assert.ok(guide.x>banks(guide.y).left+2);
    assert.equal(game.castReef(s,s.trip.id,berth,guide),s);
    s=cast(s,guide);
    const f={...s.trip.fight};
    for(let i=0;i<600 && wakeStage(f.retrieve)!=='closing';i++) step(f,true);
    assert.equal(wakeStage(f.retrieve),'closing');
    const mid=game.enterBay(JSON.parse(JSON.stringify(game.checkpoint(s,f))));
    const resumed={...mid.trip.fight};
    for(let i=0;i<40 && resumed.phase==='cast';i++) step(resumed,false);
    assert.equal(resumed.phase,'bite');setHook(resumed);
    let held=true;
    for(let i=0;i<9500 && resumed.phase==='fight';i++){
      if(resumed.tension>.75) held=false;
      if(resumed.tension<.41) held=true;
      step(resumed,held);
    }
    assert.equal(resumed.phase,'landed');
    s=game.checkpoint(mid,resumed);
    assert.equal(s.stock.at(-1).species,'amberjack');
    assert.equal(game.readBaitfish(s,crest,0),undefined);
    s=game.dockAtPier(s,berth);
    assert.ok(s.needle.baitReadings);
    s=game.depart(game.sell(s,[resumed.id]),'pier');
    const p=pose(patches[0]);
    const before=JSON.stringify(s);
    assert.deepEqual(game.readBaitfish(s,p,0).point,schoolAt(0,0,s.day));
    assert.equal(game.readBaitfish(s,crest,0).label,'Predators feeding');
    assert.equal(JSON.stringify(s),before);
  }
});
