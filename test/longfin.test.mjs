import test from 'node:test';
import assert from 'node:assert/strict';
import * as game from '../src/campaign.ts';
import { berth, banks } from '../src/bay.ts';
import { crest } from '../src/needle.ts';
import { bowRun, channelEntry, crossingTime, shoalAt, tunaPass } from '../src/longfin.ts';
import { setHook, step } from '../src/fight.ts';

const pose = p => ({...p,heading:0});
const start = (day=1) => game.depart({...game.fresh(56),day,gear:['motor','reel','offshore'],
  captain:{permit:true,bankLanded:2},bell:{charted:true,landedBest:7},needle:{echoes:3,baitReadings:true}},'pier');
const reload = s => game.enterBay(JSON.parse(JSON.stringify(s)));
function chart(day) {
  let s=start(day);
  const id=s.trip.id;
  s=game.pingShoal(s,id,pose(crest),0);
  s=game.pingShoal(s,id,pose(shoalAt(day,4)),4);
  s=game.meetShoal(s,id,pose(shoalAt(day,12)),12);
  return game.meetShoal(s,id,pose(channelEntry(day)),crossingTime);
}
test('the track needs the fitted reader, two moving marks, a physical intercept and arrival at the channel',()=>{
  let s=start();
  const id=s.trip.id, one=pose(crest), second=pose(shoalAt(1,4)), ahead=pose(shoalAt(1,12));
  const locked={...s,needle:{echoes:3}};
  assert.equal(game.pingShoal(locked,id,one,0),locked);
  assert.equal(game.pingShoal(s,id,berth,0),s);
  s=game.pingShoal(s,id,one,0);
  assert.equal(game.pingShoal(s,id,one,.5),s);
  assert.equal(game.meetShoal(s,id,ahead,12),s);
  s=game.pingShoal(s,id,second,4);
  const marks=s.longfin.track.marks;
  s=game.pingShoal(s,id,ahead,12);
  assert.deepEqual(s.longfin.track.marks,marks);
  assert.equal(game.meetShoal(s,id,one,12),s);
  s=reload(game.meetShoal(s,id,ahead,12));
  assert.ok(s.longfin.track.intercepted);assert.ok(!s.longfin.charted);
  assert.equal(game.meetShoal(s,id,one,crossingTime),s);
  s=game.meetShoal(s,id,pose(channelEntry(1)),crossingTime);
  assert.ok(reload(game.dockAtPier(s,berth)).longfin.charted);
  assert.notDeepEqual(channelEntry(1),channelEntry(2));
  for(const day of [1,2]) for(let t=0;t<=crossingTime;t+=.5){
    const p=shoalAt(day,t), shore=banks(p.y);
    assert.ok(p.x>shore.left+14 && p.x<shore.right-14);
  }
});
test('a late skiff can rejoin the milling school and chart the ground',()=>{
  let s=start(2);
  const id=s.trip.id;
  s=game.pingShoal(s,id,pose(crest),0);
  s=game.pingShoal(s,id,pose(shoalAt(2,80)),80);
  s=game.meetShoal(s,id,pose(shoalAt(2,82)),82);
  s=game.meetShoal(s,id,pose(shoalAt(2,83)),83);
  assert.ok(s.longfin.charted);
});
test('a saved track keeps its entrance until discovery, then later voyages use their own tide',()=>{
  let s=start(1);
  s=game.pingShoal(s,s.trip.id,pose(crest),0);
  s=game.depart({...game.dockAtPier(s,berth),day:2},'pier');
  const id=s.trip.id;
  s=game.pingShoal(s,id,pose(shoalAt(1,4)),4);
  s=game.meetShoal(s,id,pose(shoalAt(1,12)),12);
  s=game.meetShoal(s,id,pose(channelEntry(1)),crossingTime);
  assert.equal(s.trip.channelTide,1);
  const castAtEntry=(save,day)=>{
    const entry=channelEntry(day);
    return game.castBluefin(save,save.trip.id,pose({...entry,y:entry.y+40}),tunaPass(day,2).lead,2).trip.fight;
  };
  assert.ok(castAtEntry(s,1).bluefin.led);
  s=game.depart(game.dockAtPier(s,berth),'pier');
  assert.ok(castAtEntry(s,2).bluefin.led);
});
test('lead a pass on either tide, ease off and steer alternating runs, then land and sell the bluefin',()=>{
  for(const day of [1,2]){
    let s=chart(day);
    const id=s.trip.id,entry=channelEntry(day),boat=pose({...entry,y:entry.y+47}),pass=tunaPass(day,2);
    const bad=game.castBluefin(s,id,boat,{x:pass.x-pass.sign*19,y:pass.y},2);
    const missed={...bad.trip.fight};for(let n=0;n<80;n++)step(missed,false);
    assert.equal(missed.phase,'missed');
    s=game.castBluefin(s,id,boat,pass.lead,2);
    let f={...s.trip.fight};
    for(let n=0;n<80 && f.phase==='cast';n++)step(f,false);
    assert.equal(f.phase,'bite');setHook(f);
    const foul={...f};
    for(let n=0;n<600 && foul.phase==='fight';n++)step(foul,false,0);
    assert.equal(foul.phase,'escaped');
    const sides=new Set();let restored=false;
    for(let n=0;n<7000 && f.phase==='fight';n++){
      const beat=bowRun(f.time,f.bluefin);
      const helm=beat.warning || beat.run ? Math.sign(beat.target-f.bluefin.yaw) : 0;
      step(f,!beat.warning && !beat.run,helm);
      if(beat.run && beat.aligned)sides.add(beat.side);
      if(!restored && beat.aligned && beat.run){
        s=reload(game.checkpoint(s,f));f={...s.trip.fight};restored=true;
      }
    }
    assert.equal(sides.size,2);assert.ok(restored);assert.equal(f.phase,'landed');
    s=game.dockAtPier(game.checkpoint(s,f),berth);
    assert.equal(s.stock.at(-1).species,'bluefin');
    assert.ok(game.sell(s,[f.id]).coins>s.coins);
  }
});
