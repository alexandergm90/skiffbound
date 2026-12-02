import test from 'node:test';
import assert from 'node:assert/strict';
import * as game from '../src/campaign.ts';
import { grounds } from '../src/offshore.ts';
import { soundingBuoys, newJig, liftJig, advanceJig, recordBounty } from '../src/bell.ts';
import { berth, launchBoat, sail, patches, schoolAt } from '../src/bay.ts';
import { step, setHook } from '../src/fight.ts';

const pose = p => ({ ...p, heading: 0 });
const endorsed = () => ({ ...game.fresh(4), gear:['motor','reel'], captain:{permit:true,bankLanded:2} });
const begin = s => game.depart(s,'pier');
const home = s => game.dockAtPier(s,berth);
const ledge = pose(grounds.bell.rise);

test('charting needs a returned Gale fish, distinct local readings and a harbor return', () => {
  let s = begin(endorsed());
  assert.equal(game.jigAtBell(s,s.trip.id,ledge),s);
  const boat=launchBoat({x:351,y:grounds.bell.gate+30,heading:-1.57});
  for(let i=0;i<120;i++) sail(boat,{x:0,y:-1},true,1/60,false,1,2,i/60);
  assert.ok(boat.y>=grounds.bell.gate);
  const catchId=13;
  s={...s,stock:[{id:catchId,ground:'gale',species:'swordfish',kg:28,reserved:null}],trip:{...s.trip,bag:[catchId]}};
  assert.ok(!game.enterBay(s).bell);
  s=home(s);
  assert.ok(s.bell.galeReturned);
  s=begin(game.startSoundings(s));
  const read=(save,i)=>game.takeSounding(save,save.trip.id,pose(soundingBuoys[i]),i);
  assert.equal(game.takeSounding(s,s.trip.id,berth,0),s);
  s=read(s,1);
  assert.equal(read(s,1),s);
  s=begin(home(s));
  s=read(s,0);
  s=game.enterBay(JSON.parse(JSON.stringify(s)));
  assert.equal(game.offshoreDepth(s),2);
  assert.equal(game.offshoreDepth(home(s)),3);
});

test('a tilefish follows a short lift at the daily mark and bites only after a pause', () => {
  assert.notEqual(newJig(4).mark,newJig(5).mark);
  const jig=newJig(7);
  assert.equal(liftJig(jig,32).response,'search');
  const overlyLong=liftJig({...jig,depth:jig.mark},100);
  assert.equal(overlyLong.response,'scattered');
  const following=liftJig({...jig,depth:jig.mark},32);
  assert.equal(following.response,'following');
  assert.equal(advanceJig(following,true,.1).response,'search');
  assert.equal(advanceJig(following,false,.4).response,'following');
  assert.equal(advanceJig(following,false,.9).response,'knock');
});

test('land the exclusive fish, earn the sounder at port, then scan an ordinary school and beat a port record', () => {
  let s=begin({...endorsed(),bell:{charted:true,galeReturned:true,surveying:true}});
  assert.equal(game.castBankDrift(s,s.trip.id,ledge,ledge),s);
  s=game.jigAtBell(s,s.trip.id,ledge);
  const f={...s.trip.fight};
  assert.equal(f.species,'tilefish');
  while(f.jig.depth<f.jig.mark) step(f,true);
  f.jig=liftJig(f.jig,39);
  s=game.enterBay(JSON.parse(JSON.stringify(game.checkpoint(s,f))));
  const resumed=s.trip.fight;
  for(let i=0;i<60 && resumed.phase==='cast';i++) step(resumed,false);
  assert.equal(resumed.phase,'bite');
  setHook(resumed);
  let held=true;
  for(let i=0;i<9000 && resumed.phase==='fight';i++){
    if(resumed.tension>.75) held=false;
    if(resumed.tension<.4) held=true;
    step(resumed,held);
  }
  assert.equal(resumed.phase,'landed');
  s=game.checkpoint(s,resumed);
  assert.ok(!s.bell.landedBest);
  const port=home(s);
  assert.equal(port.bell.landedBest,resumed.kg);
  let next=begin(game.sell(port,[resumed.id]));
  const probe=pose(patches[0]), target=schoolAt(0,1,next.day);
  assert.equal(game.scanSchool(next,ledge,1),undefined);
  const before=JSON.stringify(next);
  assert.equal(game.scanSchool(next,probe,1),game.castSchool(next,next.trip.id,probe,0,target).trip.fight.species);
  assert.equal(JSON.stringify(next),before);
  next={...next,stock:[{id:99,species:'tilefish',kg:resumed.kg+.1,reserved:null}],trip:{...next.trip,bag:[99]}};
  const paid=home(next);
  assert.equal(paid.coins,next.coins+recordBounty);
  assert.equal(home(paid),paid);
});
