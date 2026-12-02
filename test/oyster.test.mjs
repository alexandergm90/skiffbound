import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/campaign.ts';
import { berth, launchBoat } from '../src/bay.ts';
import { motorSlip, raceGate, raceCenter, runMotor, inRace, shrimpLane, shrimpStage, tideClock } from '../src/oyster.ts';
import { STEP, step, setHook } from '../src/fight.ts';

const pose=p=>({...p,heading:-Math.PI/2});
function voyage(day=1) {return G.depart({...G.fresh(81),day,gear:['motor','reel','leader'],captain:{permit:true,bankLanded:2},
  bell:{charted:true},longfin:{charted:true},flats:{pole:true,charted:true}},'pier');}
function armed(day=1){
  const v=voyage(day);
  return G.switchRaceMotor({...v,oyster:{clock:true},trip:{...v.trip,poling:true}},v.trip.id,pose(motorSlip));
}
const fish=(id,species,kg)=>({id,species,kg,reserved:null});
test('homecoming awards clock once without consuming the permit and migrates past deliveries',()=>{
  const v=voyage(),c=fish(88,'permit',9);
  const aboard={...v,stock:[c],log:{permit:{count:1,best:9,firstDay:1,firstKg:9}},trip:{...v.trip,bag:[88],casts:1}};
  assert.equal(G.enterBay(aboard).oyster,undefined);
  const docked=G.dockAtPier(aboard,berth);
  assert.ok(docked.oyster.clock);assert.deepEqual(docked.stock,[c]);
  const old=G.sell({...docked,oyster:undefined},[88]);
  assert.ok(G.enterBay(old).oyster.clock);
  assert.ok(G.enterBay({...aboard,log:{permit:{...aboard.log.permit,count:2}}}).oyster.clock);
});
test('a skiff needs a clock, a motor and the north slip; water pushes an early run back and slack admits it',()=>{
  const v=voyage(), poling={...v,trip:{...v.trip,poling:true}};
  assert.equal(G.switchRaceMotor(poling,v.trip.id,pose(motorSlip)),poling);
  const s=armed(), id=s.trip.id;assert.ok(s.trip.raceMotor && !s.trip.poling);
  const b=launchBoat(pose({...raceGate,y:raceGate.y+2}));let wash=false;
  for(let i=0;i<45;i++)wash=runMotor(b,{x:0,y:-1},STEP,2+i*STEP)==='wash'||wash;
  assert.ok(wash && b.y>=raceGate.y);assert.equal(G.chartRace(s,id,b),s);
  for(let i=0;i<45;i++)runMotor(b,{x:0,y:-1},STEP,10+i*STEP);
  assert.ok(inRace(b));const charted=G.chartRace(s,id,b);
  assert.ok(G.enterBay(JSON.parse(JSON.stringify(charted))).oyster.charted);
  assert.equal(G.switchRaceMotor(charted,id,b),charted);
  assert.ok(G.switchRaceMotor(charted,id,pose(motorSlip)).trip.poling);
  assert.equal(tideClock(9.99).slack,false);assert.equal(tideClock(10).slack,true);assert.equal(tideClock(15).slack,false);
});
test('both tides require an upstream cast, a controlled feed, a release and a tight-line strike',()=>{
  for(const day of [1,2]){
    const v=armed(day),id=v.trip.id,b=pose(raceCenter),s=G.chartRace(v,id,b);
    const lane=shrimpLane(day);
    assert.equal(G.castShrimp(v,id,b,lane),v);
    for(const mode of ['wide','short','shell','take']){
      const cast=G.castShrimp(s,id,b,mode==='wide'?{...lane,y:lane.y+16}:lane);
      let f=cast.trip.fight,held=false;
      for(let i=0;i<400 && f.phase==='cast';i++){
        const stage=shrimpStage(f.shrimp);
        if(stage==='feed' && mode!=='short')held=true;
        if(stage==='release' && mode==='take')held=false;
        if(i===140) f=JSON.parse(JSON.stringify(G.checkpoint(cast,f).trip.fight));
        step(f,held);
      }
      assert.equal(f.shrimp.result,mode);assert.equal(f.phase,mode==='take'?'bite':'missed');
      if(mode!=='take')continue;
      setHook(f);held=false;
      for(let i=0;i<6000&&f.phase==='fight';i++){held=held?f.tension<.78:f.tension<.46;step(f,held);}
      assert.equal(f.phase,'landed');
      const landed=G.checkpoint(cast,f),docked=G.dockAtPier(landed,berth);
      assert.equal(docked.oyster.best,f.kg);assert.equal(docked.log.redDrum.count,1);
    }
  }
});
test('the port record and daily supper pay once; reserved drum stay in stock',()=>{
  const v=armed(), pair=[fish(81,'redDrum',12),fish(82,'redDrum',16)];
  const s={...v,oyster:{clock:true,charted:true,best:10},stock:[...pair,{...fish(83,'redDrum',22),reserved:44}],trip:{...v.trip,casts:2,bag:[81,82]}};
  const docked=G.dockAtPier(s,berth);
  assert.equal(docked.coins,s.coins+G.drumRecordBounty);assert.equal(docked.oyster.best,16);
  const paid=G.deliverDrumPair(docked);
  assert.equal(paid.coins,docked.coins+pair.reduce((sum,c)=>sum+G.catchPrice(c),0)+G.drumPairBonus);
  assert.deepEqual(paid.stock.map(c=>c.id),[83]);assert.equal(G.deliverDrumPair(paid),paid);
});
