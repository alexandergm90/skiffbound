import test from 'node:test';
import assert from 'node:assert/strict';
import * as game from '../src/campaign.ts';
import { berth, launchBoat, sail, patches } from '../src/bay.ts';
import { grounds, windSign } from '../src/offshore.ts';
import { step, setHook } from '../src/fight.ts';
import { fileSurvey } from '../src/surveys.ts';
import { price } from '../src/catalog.ts';

const record = { firstDay: 1, firstKg: 1, best: 1, count: 1 };
const pose = (p) => ({ ...p, heading: -1.57 });
const motorBoat = () => ({ ...game.fresh(19), gear: ['motor'] });
const permitted = () => ({ ...motorBoat(), captain: { permit: true, coveReturn: true } });
const trip = (s) => game.depart(s,'pier');
function drift(s, id, lead = 28) {
  const rise = grounds[id].rise;
  return game.castBankDrift(s,s.trip.id,pose(rise),{ x: rise.x - lead*windSign(s.day), y: rise.y });
}
function land(s) {
  const f = { ...s.trip.fight };
  for(let n=0;n<600 && f.phase==='cast';n++) step(f,false);
  assert.equal(f.phase,'bite');
  setHook(f);
  let held=true;
  for(let n=0;n<12000 && f.phase==='fight';n++){
    if(f.tension>.77) held=false;
    if(f.tension<.43) held=true;
    step(f,held);
  }
  assert.equal(f.phase,'landed');
  return game.checkpoint(s,f);
}
test('navigation needs the return; three different deliveries and any two feats issue one permanent permit', () => {
  const boat=motorBoat(), start=trip(boat);
  let s=game.savePose(start,start.trip.id,pose(patches[6]));
  assert.equal(game.captainStamps(s).navigation,false);
  s=game.dockAtPier(s,berth);
  assert.equal(game.captainStamps(s).navigation,true);
  s={...s, log:{squid:record,arrowSquid:record}, day:2, nextMackerelRunDay:2, waterDay:{...s.waterDay,day:2,event:'squid'},
    stock:['mackerel','mackerel','mackerel','mackerel','mackerel','squid','arrowSquid'].map((species,i)=>({
      species,kg:1,id:10+i,reserved:i<3?1:null,...(i===3||i===4?{headlandRun:true}:{}) }))};
  s=game.deliver(s,1); s=game.deliverRunOrder(s,2); s=game.deliverSeaOrder(s,2,'calamari');
  assert.equal(game.captainStamps(s).orders,3);
  assert.equal(game.issuePermit(s),s);
  s=fileSurvey({...s,surveys:{active:'reeds',filed:['silver'],counts:{reeds:1}}},'reeds');
  assert.ok(game.captainStamps(s).ready);
  const issued=game.issuePermit(s);
  assert.equal(game.issuePermit(issued),issued);
  assert.equal(game.offshoreDepth(game.enterBay(JSON.parse(JSON.stringify(issued)))),1);
});
test('legacy saves get documented voyages, order receipts and feats without guessing how a shark was caught',()=>{
  const old={...motorBoat(),day:2,visitedZones:['Sheltered Cove'],delivered:1,deliveredRunPair:true,
    log:{blueShark:record,squid:record,arrowSquid:record},ribbon:{count:1},waterDay:{...motorBoat().waterDay,orderFilled:true}};
  delete old.visits.banks;
  const book=game.captainStamps(game.enterBay(old));
  assert.ok(book.ready); assert.equal(book.orders,3); assert.equal(book.seamanship,2);
  assert.equal(book.feats[0].done,false);
});
test('physical gates and casting obey both unlocks, and swells push an idle skiff harder in Gale Cut',()=>{
  const s=trip(motorBoat()); assert.equal(drift(s,'sounding'),s);
  assert.equal(game.savePose(s,s.trip.id,pose(grounds.gale.rise)),s);
  for(const [id,depth] of [['sounding',0],['gale',1]]){
    const g=grounds[id], b=launchBoat({x:300,y:g.gate+30,heading:0});
    for(let n=0;n<100;n++) sail(b,{x:0,y:-1},true,1/60,false,1,depth,n/60);
    assert.ok(b.y>=g.gate);
  }
  function push(id){const g=grounds[id],b=launchBoat(pose(g.rise));for(let n=0;n<60;n++)sail(b,{x:0,y:0},true,1/60,false,1,2,n/60);return b.x-g.rise.x;}
  assert.ok(push('gale')>2*push('sounding'));
  const permitTrip=trip(permitted());assert.equal(drift(permitTrip,'gale'),permitTrip);
});
test('drift downwind from an upwind cast, bring two fish home, then earn the exposed-ground premium',()=>{
  for(const day of [1,2]){
    let s=trip({...permitted(),day});
    const missed=drift(s,'sounding',-15), f={...missed.trip.fight};
    for(let t=0;t<550;t++)step(f,false);
    assert.equal(f.phase,'drifted');
    s=land(drift(s,'sounding'));s=land(drift(game.ready(s),'sounding'));
    assert.equal(game.offshoreDepth(s),1);
    const port=game.dockAtPier(s,berth);
    assert.equal(game.offshoreDepth(port),2);
    assert.equal(port.captain.bankLanded,2);assert.equal(game.dockAtPier(port,berth),port);
    const north=trip(port);
    const gale=land(game.enterBay(JSON.parse(JSON.stringify(drift(north,'gale')))));
    const c=gale.stock.at(-1);
    assert.equal(c.ground,'gale');assert.equal(game.catchPrice(c),price(c.species,c.kg)+38);
    assert.equal(game.catchPrice(port.stock[0]),price(port.stock[0].species,port.stock[0].kg)+14);
    const home=game.dockAtPier(gale,berth);
    const sold=game.sell(home,[c.id]);assert.equal(sold.coins-home.coins,game.catchPrice(c));assert.equal(game.sell(sold,[c.id]),sold);
  }
});
