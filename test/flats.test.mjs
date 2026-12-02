import assert from 'node:assert/strict';
import test from 'node:test';
import * as game from '../src/campaign.ts';
import { berth, launchBoat } from '../src/bay.ts';
import { atMouth, channelY, crabCast, feedingPermit, flatsMouth, inPool, permitPool, poleStep, poleWater, pushStroke } from '../src/flats.ts';
import { STEP, setHook, step } from '../src/fight.ts';

const trip = () => game.depart({...game.fresh(42), gear:['motor','reel','offshore'],
  captain:{permit:true,bankLanded:2}, bell:{charted:true}, longfin:{charted:true}},'pier');
const pose = p => ({...p,heading:0});
const launch = pose({...flatsMouth,x:498});
function tick(f,seconds) { for(let i=0;i<seconds/STEP;i++) step(f,false); }
test('only a docked bluefin earns the pole, including sold fish on old saves',()=>{
  let s=trip();
  const id=s.trip.id;
  assert.equal(game.togglePole(s,id,launch),s);
  s={...s,stock:[{id:111,species:'bluefin',kg:89,reserved:null}],trip:{...s.trip,bag:[111],casts:1},
    log:{bluefin:{firstDay:1,firstKg:89,best:89,count:1}}};
  assert.equal(game.enterBay(s).flats,undefined);
  s=game.dockAtPier(s,berth);
  assert.ok(s.flats.pole);
  assert.equal(s.stock[0].species,'bluefin');
  const sold=game.sell({...s,flats:undefined},[111]);
  assert.ok(game.enterBay(sold).flats.pole);
});
test('both tidal routes can be poled in and out; grounding stops a stroke and allows recovery',()=>{
  for(const day of [1,2]) {
    const b=launchBoat(launch);
    function to(point) {
      for(let i=0;i<120;i++){
        const dx=point.x-b.x,dy=point.y-b.y;
        if(Math.hypot(dx,dy)<.9) return;
        if(i%15===0) pushStroke(b,-dx*3,-dy*3);
        poleStep(b,day,STEP);
      }
      assert.ok(Math.hypot(point.x-b.x,point.y-b.y)<2);
    }
    pushStroke(b,0,110);
    let hit=false;
    for(let i=0;i<120;i++) hit=poleStep(b,day,STEP)||hit;
    assert.ok(hit);
    to(launch);
    for(let x=508;x<=588;x+=10) to({x,y:channelY(day,x)});
    assert.ok(inPool(b));
    for(let x=588;x>=508;x-=10) to({x,y:channelY(day,x)});
    to(launch);
    assert.ok(atMouth(b));
    assert.ok(!poleWater(day,{x:548,y:channelY(3-day,548)}));
  }
});
test('pool discovery persists, a crab needs a lead cast, and the sideways take accepts a strike',()=>{
  let s=trip(), id=s.trip.id;
  s={...s,flats:{pole:true}};
  assert.equal(game.chartFlats(s,id,pose(permitPool)),s);
  s=game.togglePole(s,id,launch);
  assert.ok(s.trip.poling);
  assert.equal(game.chartFlats(s,id,launch),s);
  s=game.enterBay(game.chartFlats(s,id,pose(permitPool)));
  assert.ok(s.flats.charted && s.trip.poling);
  assert.equal(game.togglePole(s,id,pose(permitPool)),s);
  const fish=feedingPermit(s.day,3);
  const point=d=>({x:fish.x+Math.cos(fish.angle)*d,y:fish.y+Math.sin(fish.angle)*d});
  for(const [lead,result] of [[0,'spooked'],[-18,'wide'],[20,'follows']]){
    const target=point(lead);
    assert.equal(crabCast(s.day,3,target).result,result);
    const cast=game.castPermit(s,id,pose(permitPool),target,3);
    const f=cast.trip.fight;
    assert.equal(f.species,'permit');
    if(result==='follows'){
      const early={...f};tick(early,1);setHook(early);assert.equal(early.phase,'early');
      tick(f,2.2);assert.equal(f.phase,'bite');setHook(f);assert.equal(f.phase,'fight');
      let held=false;
      for(let i=0;i<6000 && f.phase==='fight';i++){held=held?f.tension<.78:f.tension<.46;step(f,held);}
      assert.equal(f.phase,'landed');
      const docked=game.dockAtPier(game.checkpoint(cast,f),berth);
      assert.ok(docked.log.permit.count && docked.flats.charted);
      assert.ok(game.sell(docked,[f.id]).coins>docked.coins);
    }else{tick(f,2);assert.equal(f.phase,'missed');}
  }
});
