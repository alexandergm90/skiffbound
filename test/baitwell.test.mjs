import test from 'node:test';
import assert from 'node:assert/strict';
import { berth, banks, patches, distance, castRange } from '../src/bay.ts';
import { baitTrail, chaseEnds, deepSchool } from '../src/baitwell.ts';
import { fresh, depart, dockAtPier, enterBay, keepLiveBait, dropBait, advanceBait, castAtBait,
  castSchool, checkpoint, sell, seaOrderQuotes, deliverSeaOrder } from '../src/campaign.ts';
import { setHook, step } from '../src/fight.ts';

const boat = { ...deepSchool, heading: -1 };
const reload = (s) => enterBay(JSON.parse(JSON.stringify(s)));
const catchOf = (id, species, reserved = null) => ({ id, species, kg: 0.25, reserved });
function loaded() {
  const s = fresh(37);
  return keepLiveBait({ ...s, gear: ['leader'], serial: 21, stock: [catchOf(21, 'sardine')],
    waterDay: { ...s.waterDay, event: 'sharks', roll: 0 } }, 21);
}

test('choosing bait transfers one unreserved sardine, frees hold space and survives a return to port', () => {
  const s = { ...fresh(4), serial: 8, stock: [catchOf(5,'sardine',1),catchOf(6,'mackerel'),catchOf(7,'sardine'),catchOf(8,'sardine')] };
  const v = depart(s,'pier');
  const atSea = { ...v, trip: { ...v.trip, bag: [5,6,7], casts: 1 } };
  for (const id of [5,6,8]) assert.equal(keepLiveBait(atSea,id),atSea);
  const well = keepLiveBait(atSea,7);
  assert.deepEqual(well.trip.bag,[5,6]); assert.equal(well.baitwell.sardine,7);
  const port = reload(dockAtPier(well,berth));
  assert.equal(keepLiveBait(port,8),port);
  assert.equal(sell(port,[7]),port);
  assert.deepEqual(port.stock.map((c) => c.id),[5,6,8]);
});

test('a drop costs exactly one sardine and requires the deep school and a free hold slot', () => {
  const s = depart(loaded(),'pier'), id = s.trip.id;
  for (const [trip, bait, pos] of [[id+1,21,boat],[id,19,boat],[id,21,berth]]) assert.equal(dropBait(s,trip,bait,pos),s);
  const full = { ...s, trip: { ...s.trip, bag:[31,32,33] } };
  assert.equal(dropBait(full,id,21,boat),full);
  assert.ok(dropBait(full,id,21,boat,true).trip.chase);
  const started=dropBait(s,id,21,boat);
  assert.equal(started.baitwell.sardine,null); assert.equal(started.baitwell.drops,1);
  assert.equal(dropBait(started,id,21,boat),started);
  assert.equal(castSchool(started,id,boat,5,patches[5]),started);
  const later=reload(advanceBait(started,21,4.1));
  assert.equal(advanceBait(later,21,1),later); assert.equal(advanceBait(later,20,6),later);
  assert.equal(castAtBait(later,id,21,boat,1,boat),later);
  const ended=advanceBait(later,21,12);
  assert.equal(ended.trip.chase,null); assert.equal(ended.trip.bag.length,0);
  assert.equal(dockAtPier(ended,berth).day,s.day+1);
});

test('the turning shadow offers an aimed cast; a miss expires and a landed shark fills the actual buyer order', () => {
  const v = depart(loaded(),'pier'), s = dropBait(v,v.trip.id,21,boat), t=s.trip;
  const trail=baitTrail(t.chase,4.5);
  assert.equal(castAtBait(s,t.id,21,boat,2,trail.crossing),s);
  const wide=castAtBait(s,t.id,21,boat,4.5,t.chase.origin);
  const miss={ ...wide.trip.fight };
  for(let i=0;i<120;i++) step(miss,false);
  assert.equal(checkpoint(wide,miss).trip.reveal,'baitWide'); assert.equal(wide.stock.length,0);
  const hit=reload(castAtBait(s,t.id,21,boat,4.5,trail.crossing));
  assert.equal(hit.trip.chase,null);
  const f={ ...hit.trip.fight }; assert.equal(f.matchedRig,true);
  assert.equal(f.baitApproach.hit,true);
  while(f.phase==='cast') step(f,false);
  assert.equal(f.phase,'bite'); setHook(f);
  let held=true;
  for(let i=0;i<10000 && f.phase==='fight';i++){if(f.tension>.75) held=false; if(f.tension<.4) held=true; step(f,held);}
  assert.equal(f.phase,'landed');
  const won=checkpoint(hit,f); assert.equal(checkpoint(won,f),won);
  assert.deepEqual(won.stock.map((c)=>c.species),['blueShark']);
  const port=dockAtPier(won,berth), order=seaOrderQuotes(port).find((o)=>o.buyer==='shark' && o.day===1);
  assert.equal(order.ids.length,1);
  const paid=deliverSeaOrder(port,1,'shark'); assert.equal(paid.coins,86); assert.equal(paid.stock.length,0);
});

test('ordinary drops can go unchased, frenzy drops draw sharks, and the swim stays in reachable water', () => {
  const outcomes=new Set();
  for(let seed=1;seed<=80;seed++){
    const base=loaded();
    const s=depart({ ...base, seed, baitwell:{sardine:21,drops:2}, waterDay:{...base.waterDay,event:'cargo'} },'pier');
    const chase=dropBait(s,s.trip.id,21,boat).trip.chase; outcomes.add(chase.follows);
    assert.equal(baitTrail(chase,chaseEnds(chase)).casting,false);
    const frenzy={...s,waterDay:{...s.waterDay,event:'sharks'}};
    assert.equal(dropBait(frenzy,s.trip.id,21,boat).trip.chase.follows,true);
  }
  assert.deepEqual(outcomes,new Set([true,false]));
  for(let bearing=0;bearing<6.3;bearing+=.2){
    const origin={x:boat.x+63*Math.cos(bearing),y:boat.y+63*Math.sin(bearing)};
    for(let elapsed=0;elapsed<=12;elapsed+=.3){
      const trail=baitTrail({origin,elapsed,follows:true,baitId:21});
      for(const point of [trail.bait,trail.shark,trail.crossing]){
        assert.ok(distance(point,origin)<castRange);
        assert.ok(point.x>banks(point.y).left && point.x<banks(point.y).right);
      }
    }
  }
});
