import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, enterBay, depart, dock, checkpoint, castSchool } from '../src/campaign.ts';
import { patches, berth } from '../src/bay.ts';
import { startSign, wipeSign, recoverFragment, joinFragment, turnArrow, mountSign, swivelSign, arrowWater, panelWater, seats } from '../src/ferrySign.ts';

const part={clean:31,turns:0,fitted:true};
const oldSave=()=>({...fresh(17),shed:{yoke:part,clapper:part,site:'pier'}});
const reload=s=>enterBay(JSON.parse(JSON.stringify(s)));
const wipe=(s,which,from=35,to=220)=>wipeSign(s,which,{x:from,y:139},{x:to,y:139});
const clean=()=>wipe(startSign(oldSave()),'strip');
function catchAt(s,index,phase='landed'){
  const p=patches[index], boat={x:p.x,y:p.y-14,heading:0};
  const cast=castSchool(s,s.trip.id,boat,index,p);
  assert.ok(cast.trip.fight);
  return checkpoint(cast,{...cast.trip.fight,phase});
}

test('a previously hung bell starts a single sign and saves partial polishing offline',()=>{
  const first=fresh(17);
  assert.equal(startSign(first),first);
  const old=reload(oldSave()), s=startSign(old);
  assert.equal(startSign(s),s);
  assert.equal(s.coins,old.coins);assert.equal(s.day,old.day);
  assert.equal(s.shed,old.shed);
  assert.equal(wipeSign(s,'strip',{x:35,y:180},{x:114,y:180}),s);
  const half=reload(wipe(s,'strip',38,54));
  assert.equal(half.ferrySign.strip,1);
  assert.equal(wipe(half,'strip').ferrySign.strip,7);
  const dirty=depart(s,'pier');
  assert.equal(recoverFragment(dirty,'panel',panelWater),dirty);
  assert.equal(catchAt(dirty,4).ferrySign.arrow,'hidden');
});

test('only a landing near the wreck surfaces the arrow; it survives leaving and cannot duplicate',()=>{
  const start=depart(clean(),'pier');
  assert.equal(catchAt(start,0).ferrySign.arrow,'hidden');
  assert.equal(catchAt(start,4,'escaped').ferrySign.arrow,'hidden');
  const landed=catchAt(start,4);
  assert.equal(landed.ferrySign.arrow,'afloat');
  assert.equal(landed.stock.length,1);assert.equal(landed.trip.bag.length,1);
  const next=depart(reload(dock(landed,landed.trip.id)),'pier');
  assert.equal(next.ferrySign.arrow,'afloat');
  assert.equal(recoverFragment(next,'arrow',berth),next);
  const full={...next,trip:{...next.trip,bag:[12,13,14,15,16,17]}};
  const r=recoverFragment(full,'arrow',arrowWater);
  assert.equal(r.ferrySign.arrow,'tray');assert.equal(r.stock,full.stock);assert.equal(r.trip,full.trip);
  assert.equal(recoverFragment(reload(r),'arrow',arrowWater).ferrySign.arrow,'tray');
  assert.equal(recoverFragment(r,'arrow',arrowWater),r);
});

test('both fragments can be found in either order, aligned, cleaned and mounted once',()=>{
  let s=depart(clean(),'pier');
  assert.equal(recoverFragment(s,'panel',arrowWater),s);
  s=recoverFragment(s,'panel',panelWater);
  assert.ok(s.ferrySign.panel);assert.equal(recoverFragment(s,'panel',panelWater),s);
  assert.equal(joinFragment(s,'panel',seats.panel),s);
  s=catchAt(s,4);
  s=recoverFragment(s,'arrow',arrowWater);
  s=dock(s,s.trip.id);
  assert.equal(mountSign(s),s);assert.equal(swivelSign(s),s);
  assert.equal(wipe(s,'seam'),s);
  assert.equal(joinFragment(s,'panel',seats.arrow),s);
  s=joinFragment(s,'panel',seats.panel);
  assert.equal(s.ferrySign.fitted,2);assert.equal(joinFragment(s,'arrow',seats.arrow),s);
  s=joinFragment(turnArrow(turnArrow(reload(s))),'arrow',seats.arrow);
  assert.equal(s.ferrySign.fitted,3);assert.equal(turnArrow(s),s);
  s=wipe(s,'seam',107,147);assert.equal(s.ferrySign.seam,3);assert.equal(mountSign(s),s);
  s=mountSign(wipe(reload(s),'seam'));
  assert.ok(s.ferrySign.mounted);assert.equal(mountSign(s),s);
  assert.equal(reload(swivelSign(s)).ferrySign.reverse,true);
  assert.equal(swivelSign(swivelSign(s)).ferrySign.reverse,false);
});
