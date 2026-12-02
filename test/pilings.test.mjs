import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/campaign.ts';
import { berth, launchBoat } from '../src/bay.ts';
import { drivePassage, lampRoute, readSkip, dockOpenings, dockFace } from '../src/pilings.ts';
import { STEP, setHook, step } from '../src/fight.ts';

const pose=p=>({...p,heading:0});
const base=()=>({...G.fresh(23),gear:['motor','reel','leader'], captain:{permit:true,bankLanded:2},
  bell:{charted:true},flats:{pole:true,charted:true},oyster:{clock:true,charted:true}});
function embark(day=1) {
  const v=G.depart({...base(),day,pilings:{lantern:true}},'pier');
  return G.toggleLantern({...v,trip:{...v.trip,raceMotor:true}},v.trip.id,pose(lampRoute[0]));
}
test('the first returned drum fits a lantern without consuming it; old sold and still-aboard fish differ',()=>{
  const v=G.depart(base(),'pier');
  const c={id:70,species:'redDrum',kg:16,reserved:null};
  const s={...v,stock:[c],log:{redDrum:{firstKg:16,firstDay:1,best:16,count:1}},trip:{...v.trip,casts:1,bag:[70]}};
  assert.ok(!G.enterBay(s).pilings);
  const home=G.dockAtPier(s,berth);
  assert.ok(home.pilings.lantern);
  assert.deepEqual(home.stock,[c]);
  const sold=G.sell({...home,pilings:undefined},[70]);
  assert.ok(G.enterBay(sold).pilings.lantern);
});
test('two aligned, sailed ranges chart the passage and resume at the bend',()=>{
  let s=embark(),b=launchBoat(pose(lampRoute[0])),id=s.trip.id;
  assert.equal(G.savePassage(s,id,b,{leg:2,sighted:false}),s);
  let r=s.trip.lampRun;
  for(let i=0;i<75;i++) r=drivePassage(b,{x:1,y:0},STEP,r);
  assert.deepEqual(r,{leg:0,sighted:false});
  for(const [i,mark] of lampRoute.slice(1).entries()){
    for(let n=0;n<600 && r.leg===i;n++){
      const dx=mark.x-b.x,dy=mark.y-b.y,len=Math.hypot(dx,dy);
      const next=drivePassage(b,{x:dx/len,y:dy/len},STEP,r);
      if(next!==r){s=G.savePassage(s,id,b,next);assert.deepEqual(s.trip.lampRun,next);}
      r=next;
    }
    assert.equal(r.leg,i+1);
    s=G.enterBay(JSON.parse(JSON.stringify(s)));
    b=launchBoat(s.trip.pose);
  }
  assert.ok(s.pilings.charted);
  assert.equal(G.toggleLantern(s,id,b),s);
  const back=G.toggleLantern(s,id,pose(lampRoute[0]));
  assert.ok(back.trip.raceMotor && !back.trip.lampRun);
});
test('skip length, post collision and feeding openings match both tides',()=>{
  const b=pose({x:601,y:-1597});
  function cast(x,y,day) {return readSkip(b,{x:(b.x-x)/1.35,y:(b.y-y)/1.35},day);}
  assert.equal(cast(601,dockFace+8,1).result,'short');
  assert.equal(cast(581,dockFace-2,1).result,'post');
  assert.equal(cast(601,dockFace-26,1).result,'long');
  for(const day of [1,2]){
    const picks=dockOpenings.map(x=>cast(x,dockFace-3,day).result);
    assert.deepEqual(picks,day===1?['take','take','empty']:['empty','take','take']);
  }
});
test('wrong-way pressure wraps the snook; outward pressure clears cover and allows landing and sale',()=>{
  let s=embark(),id=s.trip.id;const b=pose({x:601,y:-1595});
  assert.equal(G.castSkip(s,id,b,{x:0,y:55}),s);
  s={...s,pilings:{lantern:true,charted:true},trip:{...s.trip,lampRun:{leg:2,sighted:false}}};
  const cast=G.castSkip(s,id,b,{x:0,y:55});
  const f=cast.trip.fight;assert.equal(f.species,'snook');assert.equal(f.skip.result,'take');
  for(let i=0;i<88;i++)step(f,false);
  assert.equal(f.phase,'bite');setHook(f);
  const wrong=structuredClone(f);
  for(let i=0;i<230;i++)step(wrong,true,0,{x:0,y:-1});
  assert.equal(wrong.phase,'escaped');
  for(let i=0;i<24;i++)step(f,false,0,{x:0,y:1});
  const saved=G.enterBay(JSON.parse(JSON.stringify(G.checkpoint(cast,f))));
  const restored=saved.trip.fight;assert.ok(restored.skip.clear>0 && restored.skip.clear<1);
  for(let i=0;i<28;i++)step(restored,false,0,{x:0,y:1});
  assert.equal(restored.skip.clear,1);
  let held=false;
  for(let i=0;i<5500&&restored.phase==='fight';i++){held=held?restored.tension<.78:restored.tension<.46;step(restored,held);}
  assert.equal(restored.phase,'landed');
  const port=G.dockAtPier(G.checkpoint(saved,restored),berth);
  assert.equal(port.log.snook.count,1);
  assert.ok(G.sell(port,[restored.id]).coins>port.coins);
});
