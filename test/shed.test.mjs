import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,depart,enterBay} from '../src/campaign.ts';
import {openCrate,brushPart,turnPart,fitPart,hangBell,cleanMask,restored,parts,sockets,saltAt} from '../src/shed.ts';

test('the free crate works on the first dock visit and cannot be claimed again or opened at sea',()=>{
  const s=fresh(17),trip=depart(s,'pier');
  assert.equal(openCrate(trip),trip);
  const old=enterBay(JSON.parse(JSON.stringify(s))), opened=openCrate(old);
  assert.equal(opened.day,old.day);assert.equal(opened.coins,old.coins);
  assert.equal(openCrate(opened),opened);
  assert.ok(!restored(opened.shed));
});
test('only brushed crystals clear; a fitting must be clean, oriented and dropped in its own socket',()=>{
  let s=openCrate(fresh(21));
  assert.equal(hangBell(s,'pier'),s);
  for(const p of parts){
    assert.equal(turnPart(s,p),s);
    assert.equal(fitPart(s,p,sockets[p]),s);
    const turn=s.shed[p].turns;
    for(let i=0;i<5;i++){
      const q=saltAt(p,i,turn);
      assert.equal(brushPart(s,p,q,q),s);
      s=brushPart(s,p,{x:q.x-3,y:q.y},q);
      if(i===0){assert.ok(s.shed[p].clean<cleanMask);s=enterBay(JSON.parse(JSON.stringify(s)));}
    }
    assert.equal(s.shed[p].clean,cleanMask);
    assert.equal(fitPart(s,p,sockets[p]),s);
    while(s.shed[p].turns!==0)s=turnPart(s,p);
    assert.equal(fitPart(s,p,sockets[p==='yoke'?'clapper':'yoke']),s);
    s=fitPart(s,p,sockets[p]);assert.ok(s.shed[p].fitted);
    assert.equal(turnPart(s,p),s);
  }
  assert.ok(restored(s.shed));
  const hung=hangBell(s,'pier');assert.equal(hangBell(hung,'pier'),hung);
  assert.equal(enterBay(JSON.parse(JSON.stringify(hung))).shed.site,'pier');
  assert.equal(hangBell(hung,'shed').shed.site,'shed');
});
