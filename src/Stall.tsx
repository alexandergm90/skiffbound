import React, { useState } from 'react';
import { View, Text, Image, Pressable, ScrollView, StyleSheet, type GestureResponderEvent } from 'react-native';
import type { Payout } from './HarborPayout';
import {HarborBackdrop,Sign,MarketButton,menu,paint,useHarborSize} from './HarborMenu';
import {HaulTray} from './HaulTray';
import {HarborEntrance} from './HarborMotion';
import { art } from './art';
import { fish, recipes, upgrades } from './catalog';
import { grounds } from './offshore';
import {
  accessible, buy,
  catchPrice, salePrice,
  canReserve,
  complete,
  deliver,
  deliverRunOrder,
  keepLiveBait,
  deliverSeaOrder, deliverDrumPair, drumPair, drumPairBonus, drumRecordBounty,
  seaOrderQuotes,
  harborSightings,
  todayAtSea,
  orderCount,
  release,
  requestCove,
  bellBusy,
  runIsActive,
  runOrder,
  runOrderQuote,
  ribbonAvailable,
  requirements,
  reserve,
  sell,
  type Save,
  type Order,
} from './campaign';
import { transact } from './store';
import { Button, C, Coin, u } from './ui';
import { HarborChalkboard } from './HarborChalkboard';
import { SalvageCounter } from './SalvageCounter';
import { seaEvents, flotsamSites } from './seaFinds';
import { type SightingId } from './sightings';
import { HarborWorks } from './HarborWorks';
import { voyageOpen } from './voyage';
import { SeasonCard, seasonArt } from './TrophyWall';
import { calendar, currentBook, seasonGoal, type SeasonId } from './seasons';
import { sealedChest } from './ChestReveal';
import { scrapValue } from './seaFinds';
import { chandleryBonus } from './harbor';
import { medals, mountTrophies, unclaimed } from './trophies';
import { build, buildingIds, harborProgress, readyWorks, works, type Building } from './harbor';
import { buyDecor, decorations } from './trimmings';
import { dismissTip, nextGoal, nextTip, sideGoal, type Goal, type GoalPlace } from './goals';
import type { HarborScreen } from './HarborMenu';
import { boardOpen, deliverJob, jobLine, jobPicks, jobReady, renownFor, renownLevel, renownTitle } from './board';
type Tab='Catch'|'Orders'|'Leads'|'Board'|'Harbor'|'Season'|'Salvage';
function fillAndDeliver(s:Save,o:Order){
  const reserved=reserve(s,o.id,s.stock.filter(c=>c.reserved===null).map(c=>c.id));
  return complete(reserved,o)?deliver(reserved,o.id):s;
}
export function orderLine(o: Order) {
  return requirements(o)
    .map(([k, n]) => n + ' ' + fish[k].name.toLowerCase())
    .join(' + ');
}
export function Stall({s,focus,onPay,onPayout,onLocate,onBoat,onCast,onVoyage,onGo}:{s:Save;focus?:Building;onGo:(screen:HarborScreen)=>void;onVoyage:()=>void;onPay:(cue?:'coin'|'fanfare')=>void;onPayout:(p:Payout)=>void;onLocate:(id:SightingId)=>void;onBoat:()=>void;onCast:()=>void}){
  const [tab,setTab]=useState<Tab>(focus?'Harbor':'Catch');
  const [openOrder,expandOrder]=useState<number>();
  const [radio,showRadio]=useState(false);
  const [notice,setNotice]=useState('');
  const [receipt,setReceipt]=useState<{coins:number; sequence:number}|null>(null);
  const [selected,inspect]=useState<number>();
  const [slots]=useState(()=>{
    const landed=new Set(s.lastLanding);
    return [...s.stock.filter(c=>landed.has(c.id)),...s.stock.filter(c=>!landed.has(c.id))].map(c=>c.id);
  });
  const {hero}=useHarborSize();
  const [arrivedWithPassage] = useState(() => accessible(s, 'estuary'));
  const free = s.stock.filter((c) => !c.reserved),
    value = free.reduce((sum, c) => sum + salePrice(s, c), 0);
  const action = (fn: (s: Save) => Save, msg: string, pay = false, handIn = false, event?:GestureResponderEvent, fanfare = false) => {
    let changed = false,earned=0;
    const saved=transact((before) => {
      const after = fn(before);
      changed = after !== before; earned=after.coins-before.coins;
      return after;
    });
    if (changed) {
      if(pay && earned>0 && (handIn || tab==='Orders')){
        setReceipt(previous=>({coins:earned,sequence:(previous?.sequence??0)+1}));inspect(undefined);setTab('Catch');setNotice('');
      }else {setNotice(msg);if(pay)setReceipt(null);}
      if (pay) onPay(fanfare ? 'fanfare' : 'coin');
      if (event && earned>0) {
        const {pageX:x,pageY:y}=event.nativeEvent;
        const origin=Number.isFinite(x) && Number.isFinite(y) && (x!==0 || y!==0) ? {x,y} : undefined;
        onPayout({from:saved.coins-earned,to:saved.coins,origin});
      }
    }
  };
  const quote = runOrderQuote(s);
  const tide = runIsActive(s);
  const water = todayAtSea(s), event = seaEvents[water.event];
  const offers = seaOrderQuotes(s).sort((a, b) =>
    Number(b.ids.length === b.terms.quantity) - Number(a.ids.length === a.terms.quantity) || b.day - a.day);
  const todaysOffer = offers.find((o) => o.day === s.day);
  const board=harborSightings(s);
  const selectedFish=s.stock.find(c=>c.id===selected);
  const ready=s.orders.filter(o=>requirements(o).every(([k,n])=>s.stock.filter(c=>c.species===k&&(c.reserved===o.id||c.reserved===null)).length>=n));
  const pending=s.orders[0];
  // Unreserved fish that would count toward an open order stay out of the main sell button.
  const wanted=new Set<number>([...offers.flatMap(o=>o.ids),...(quote?.ids??[])]);
  for(const o of s.orders) for(const [k,n] of requirements(o)){
    const held=s.stock.filter(c=>c.species===k&&c.reserved===o.id).length;
    free.filter(c=>c.species===k&&!wanted.has(c.id)).slice(0,Math.max(0,n-held)).forEach(c=>wanted.add(c.id));
  }
  const jobs=s.board?.jobs??[], readyJobs=jobs.filter(j=>jobReady(s,j));
  for(const j of jobs) jobPicks(s,j).flat().forEach(c=>wanted.add(c.id));
  const renown=s.board?.renown??0, level=renownLevel(renown);
  const spare=free.filter(c=>!wanted.has(c.id)),
    spareValue=spare.reduce((sum,c)=>sum+salePrice(s,c),0);
  const progress=pending?recipes[pending.recipe].name+' · '+requirements(pending).map(([k,qty])=>
    Math.min(qty,s.stock.filter(c=>c.species===k&&(c.reserved===null||c.reserved===pending.id)).length)+'/'+qty+' '+fish[k].name.toLowerCase()).join(' + '):'';
  const season=calendar(s.day), book=currentBook(s);
  const salvage=s.salvage && (s.salvage.chests.length || scrapValue(s.salvage, chandleryBonus(s))) ? s.salvage : undefined;
  const buildable=readyWorks(s,level);
  const go=(t:Tab)=>{setTab(t);setNotice('');inspect(undefined);};
  const visit=(p:GoalPlace)=>p==='orders'?go('Orders'):p==='rebuild'?go('Harbor'):onGo(p);
  const goal=nextGoal(s), side=sideGoal(s,goal), tip=nextTip(s);
  const payout=(fn:(v:Save)=>Save,msg:string,handIn=false)=>(event:GestureResponderEvent)=>action(fn,msg,true,handIn,event);
  const earned=(fn:(v:Save)=>Save)=>payout(fn,'Order delivered.',true);
  return <View style={{flex:1,backgroundColor:paint.teal}}>
    <HarborBackdrop/>
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:8,paddingHorizontal:13,paddingBottom:24,paddingTop:tab==='Catch'?hero:16}}>
      <Sign icon={tab==='Season'?'sun':tab==='Salvage'?'shed':tab==='Leads'?'chart':tab==='Harbor'?'reel':tab==='Orders'||tab==='Board'?'book':receipt!==null?'boat':'hook'}>{tab==='Season'?season.name:tab==='Salvage'?'Salvage Counter':tab==='Orders'?'Harbor Orders':tab==='Board'?'Harbor Board':tab==='Harbor'?'Harbor Works':tab==='Leads'?'Today at Sea':receipt!==null?'Order Delivered':'Your Haul'}</Sign>
      {tab!=='Catch' && <MarketButton minor onPress={()=>go('Catch')}>Back to haul</MarketButton>}
      {tab==='Catch'&&<>
        <HaulTray stock={s.stock} order={slots} selected={selected} inspect={id=>{inspect(selected===id?undefined:id);setNotice('');}} height={Math.max(130,hero*1.07)} priceOf={c=>salePrice(s,c)}/>
        {receipt!==null && <HarborEntrance stamp key={receipt.sequence} style={{alignSelf:'center'}}><View accessibilityLiveRegion="polite" style={[menu.paper,{alignItems:'center',transform:[{rotate:'-3deg'}],paddingVertical:5}]}>
          <Text style={{borderColor:paint.red,borderWidth:2,color:paint.red,fontWeight:'900',fontSize:18,paddingHorizontal:9}}>DELIVERED</Text>
          <Text style={[menu.lettering,{fontSize:21}]}>+{receipt.coins} coins</Text></View></HarborEntrance>}
        {selectedFish && <View style={menu.paper}><View style={u.spread}><Text style={u.sub}>{fish[selectedFish.species].name}</Text><Text style={menu.note}>{selectedFish.kg.toFixed(2)} kg · {salePrice(s,selectedFish)} coins</Text></View>
          {!!(selectedFish.ground||selectedFish.wreckGrouper||selectedFish.headlandRun) && <Text style={u.small}>{selectedFish.ground?grounds[selectedFish.ground].name:selectedFish.wreckGrouper?'Trophy wreck grouper':'Headland run'}</Text>}
          {selectedFish.reserved!==null?<Button minor onPress={()=>action(x=>release(x,selectedFish.id,selectedFish.reserved!),'Reservation released.')}>Release reservation</Button>:<>
            <Button minor onPress={payout(x=>sell(x,[selectedFish.id]),'Fish sold.')}>{'Sell '+fish[selectedFish.species].name+' · '+salePrice(s,selectedFish)+' coins'}</Button>
            {selectedFish.species==='sardine' && s.baitwell?.sardine==null && <Button minor onPress={()=>action(x=>keepLiveBait(x,selectedFish.id),'Sardine in the baitwell.')}>Keep as live bait</Button>}
            {s.orders.filter(o=>canReserve(s,o,selectedFish)).map(o=><Button minor key={o.id} onPress={()=>action(x=>reserve(x,o.id,[selectedFish.id]),'Fish reserved.')}>{'Reserve for '+recipes[o.recipe].name}</Button>)}
          </>}
        </View>}
        {/* What to do with the haul: deliveries first, then one sell button. */}
        {ready.map(o=><MarketButton key={o.id} onPress={earned(x=>fillAndDeliver(x,o))}>{'Deliver '+recipes[o.recipe].name+' · '+recipes[o.recipe].payout+' coins'}</MarketButton>)}
        {readyJobs.map(j=><MarketButton key={'job'+j.id} onPress={earned(x=>deliverJob(x,j.id))}>{'Deliver to '+j.client+' · '+j.payout+' coins'}</MarketButton>)}
        {offers.filter(o=>o.ids.length===o.terms.quantity).map(o=><MarketButton key={o.day} onPress={earned(x=>deliverSeaOrder(x,o.day,o.buyer))}>{'Deliver '+o.terms.name+' · '+o.terms.payout+' coins'}</MarketButton>)}
        {quote?.ids.length===runOrder.quantity && <MarketButton onPress={earned(x=>deliverRunOrder(x,quote.day))}>{'Deliver run mackerel · '+quote.payout+' coins'}</MarketButton>}
        {s.oyster?.charted && s.oyster.orderDay!==s.day && drumPair(s).length===2 && <MarketButton onPress={earned(deliverDrumPair)}>Deliver two red drum</MarketButton>}
        {!!spare.length && <MarketButton minor={ready.length>0||receipt!==null} onPress={payout(x=>sell(x,spare.map(c=>c.id)),'Sold for '+spareValue+' coins.')}>
          {spare.length===1?'Sell '+fish[spare[0].species].name+' · '+spareValue+' coins':spare.length<free.length?'Sell extras · '+spareValue+' coins':'Sell the haul · '+spareValue+' coins'}</MarketButton>}
        {spare.length<free.length && <Pressable accessibilityRole="button" onPress={payout(x=>sell(x,free.map(c=>c.id)),'Sold for '+value+' coins, including fish an order wanted.')}
          style={({pressed})=>[styles.link,pressed&&{opacity:.7}]}><Text style={styles.linkText}>{'Sell all, order fish too · '+value+' coins'}</Text></Pressable>}
        {/* Medals are separate from the fish: the heaviest of each species in the log earns them, and mounting pays a one-time bounty. */}
        {unclaimed(s).length>0 && <View style={[menu.paper,{gap:6}]}>
          <Text style={[menu.lettering,{fontSize:19}]}>{unclaimed(s).length===1?'New weight medal':'New weight medals'}</Text>
          <Text style={menu.note}>{unclaimed(s).filter((t,i,all)=>!all.some((o,j)=>j>i&&o.species===t.species)).map(t=>medals[t.medal]+' '+fish[t.species].name.toLowerCase()).join(' · ')}</Text>
          <Text style={u.small}>Your heaviest catches in the Catch Log earned these. Mount them on the trophy wall for a one-time bounty. Your fish stay in the tray to sell.</Text>
          <MarketButton onPress={payout(mountTrophies,'Medals mounted. See them in Log → Trophies.')}>{'Mount on the trophy wall · +'+unclaimed(s).reduce((n,t)=>n+t.coins,0)+' coins'}</MarketButton>
        </View>}
        {receipt!==null && <MarketButton onPress={onBoat}>View Boat</MarketButton>}
        {!s.stock.length && receipt===null && <MarketButton onPress={onCast}>Sail to fill the tray</MarketButton>}
        {!!notice && <Text accessibilityLiveRegion="polite" style={[menu.paper,menu.note]}>{notice}</Text>}
        {tip && <View style={[menu.paper,{gap:5}]} accessibilityLiveRegion="polite">
          <Tag tone="teal">NEW</Tag>
          <Text style={[menu.lettering,{fontSize:19}]}>{tip.title}</Text>
          <Text style={menu.note}>{tip.detail}</Text>
          <MarketButton minor onPress={()=>transact(x=>dismissTip(x,tip.id))}>Got it</MarketButton>
        </View>}
        <GoalCard goal={goal} side={side} onGo={visit} button={!(goal.go==='bay'&&!s.stock.length&&receipt===null)}/>
        {!arrivedWithPassage && accessible(s, 'estuary') && <View style={menu.paper} accessibilityLiveRegion="polite">
          <Text style={[menu.lettering,{fontSize:19}]}>Lantern passage open</Text>
          <Text style={menu.note}>Sail south between the lantern posts to fish Reed Channel.</Text>
        </View>}
        {/* The rest of the harbor, one picture tile each. */}
        <View style={styles.places}>
          <Place title="Orders" image={placeArt.orders} badge={ready.length||undefined} onPress={()=>go('Orders')}
            note={pending?requirements(pending).map(([k,qty])=>Math.min(qty,s.stock.filter(c=>c.species===k&&(c.reserved===null||c.reserved===pending.id)).length)+'/'+qty+' '+fish[k].name.split(' ').pop()!.toLowerCase()).join(' · '):'No open orders'}/>
          <Place title="Today at Sea" image={placeArt.sea} badge={s.bell?.galeReturned?'!':undefined} onPress={()=>go('Leads')} note={event.name}/>
          <Place title={season.name} image={seasonBanner[season.id]} badge={book.done?'✓':undefined} onPress={()=>go('Season')}
            note={book.done?'Pennant earned':Math.min(book.tally,seasonGoal)+'/'+seasonGoal+' fish · '+(season.left===1?'last day':season.left+' days')}/>
          {boardOpen(s) && <Place title="Harbor Board" image={placeArt.board} badge={readyJobs.length||undefined} onPress={()=>go('Board')}
            note={jobs.length?jobs.length+(jobs.length===1?' job posted':' jobs posted'):'No jobs today'}/>}
          {/* Rebuild stays on the stall from day one, so the harbor buildings are always one tap away. */}
          <Place title="Rebuild" image={placeArt.rebuild} badge={boardOpen(s)?buildable.length||(harborProgress(s)===buildingIds.length*3?'✓':undefined):'🔒'}
            onPress={()=>boardOpen(s)?go('Harbor'):setNotice('Deliver your first order to start rebuilding the harbor.')}
            note={!boardOpen(s)?'Deliver an order to start':buildable.length?works[buildable[0]].name+(buildable.length>1?' +'+(buildable.length-1):'')+' ready to build':harborProgress(s)+' / '+buildingIds.length*3+' works'}/>
          <Place title="Salvage Shed" image={placeArt.shed} onPress={()=>onGo('shed')}
            badge={!s.shed?.site||(s.ferrySign&&!s.ferrySign.mounted)?'!':!bellBusy(s)?'🔔':undefined}
            note={!s.shed?'A crate is waiting':!s.shed.site?'Restore the harbor bell':!s.ferrySign?'Ring the bell':!s.ferrySign.mounted?'Restore the ferry sign':!bellBusy(s)?'Ring for a buyer':'Bell and ferry sign'}/>
          {(voyageOpen(s)||!!s.voyage) && <Place title="Far Banks" image={placeArt.banks} badge={s.voyage?'⚓':undefined} onPress={onVoyage}
            note={s.voyage?'Leg '+s.voyage.leg+' · resume':'Voyage out'}/>}
          {!!salvage && <Place title="Salvage" image={sealedChest} contain badge={salvage.chests.length||undefined} onPress={()=>go('Salvage')}
            note={salvage.chests.length?salvage.chests.length+(salvage.chests.length===1?' sealed chest':' sealed chests'):'Junk to sell'}/>}
        </View>
      </>}
      {tab==='Season' && <SeasonCard s={s}/>}
      {tab==='Salvage' && <SalvageCounter s={s} onPay={onPay}/>}
      {tab==='Leads' && <>
        {s.bell?.galeReturned && <View style={menu.paper}>
          <Text style={u.label}>BELL BUOY DROP</Text>
          <Text style={u.sub}>{s.pilings?.lantern ? 'Bow lantern fitted' : s.oyster?.clock ? 'Tide clock fitted' : s.flats?.pole ? 'Push pole fitted' : s.needle?.baitReadings ? 'Baitfish readings fitted' : s.bell.landedBest ? 'Depth sounder fitted' : s.bell.charted ? 'Passage charted' : 'Gale Cut soundings'}</Text>
          <Text style={u.body}>{s.pilings?.lantern ? 'At the north end of Oyster Race, light the bow lantern and follow the two pairs of reflectors to the ferry dock.' : s.oyster?.charted ? 'Bring a red drum back to Old Harbor to fit the bow lantern.' : s.oyster?.clock ? 'Pole to the twin stakes on the north edge of Glassback Flats. Lower your motor there and cross the oyster gap on slack water.' : s.flats?.charted ? 'Bring a permit back from Glassback Flats to earn the tide clock.' : s.flats?.pole ? 'East of Longfin Channel, raise your motor at the striped stake. Pole through the green water to find tailing permit.' : s.longfin?.charted ? 'Bring a bluefin back to Old Harbor to earn the push pole.'
            : s.needle?.baitReadings ? 'Read baitfish near a school. At Needle Reef, take two readings to track the moving mackerel.'
            : s.bell.landedBest ? 'Scan nearby schools for fish. West of the bell, scan the bottom for a second echo.'
            : s.bell.charted ? 'Sail past the North Spar to jig for golden tilefish.' : 'Open the Captain’s Log for your sounding run.'}</Text>
          {s.bell.lastBountyDay === s.day && <Text style={u.small}>New port weight record · 45-coin bounty paid</Text>}
        </View>}
        <HarborChalkboard board={board} onLocate={onLocate} ribbon={ribbonAvailable(s)}/>
        <MarketButton minor onPress={()=>showRadio(!radio)}>{radio?'Close harbor radio':'Harbor radio · '+event.name}</MarketButton>
        {radio && <View style={menu.paper}><Text style={u.sub}>{event.name}</Text><Text style={menu.note}>{event.clue}</Text>
        {todaysOffer&&<Button minor onPress={()=>go('Orders')}>{todaysOffer.terms.name+' · '+todaysOffer.terms.payout+' coins'}</Button>}
        {!water.hauled && <Text style={u.small}>Floating wreckage {flotsamSites[water.site].clue}.</Text>}</View>}
      </>}
      {tab==='Harbor' && !!notice && <Text accessibilityLiveRegion="polite" style={[menu.paper,menu.note]}>{notice}</Text>}
      {tab==='Harbor' && <HarborWorks s={s} level={level} focus={focus} onDecor={d=>action(x=>buyDecor(x,d),decorations[d].name+' put up around the harbor.',true)} onBuild={(b,topUp)=>action(x=>build(x,b,level,topUp),harborProgress(s)+1===buildingIds.length*3?'Old Harbor restored! All five buildings are thriving again. It is on your Trophy Wall.':works[b].name+' rebuilt to level '+((s.harbor?.[b]??0)+1)+'.',true,false,undefined,true)}/>}
      {tab==='Board' && <HarborBoard s={s} renown={renown} level={level} onDeliver={id=>payout(x=>deliverJob(x,id),'Job delivered.',true)}/>}
      {tab==='Orders' && !!notice && <Text accessibilityLiveRegion="polite" style={[menu.paper,menu.note]}>{notice}</Text>}
        {tab==='Orders' && s.oyster?.charted && <View style={menu.paper}>
          <Text style={u.sub}>Oyster Race supper</Text>
          <Text style={u.body}>{s.oyster.orderDay===s.day ? 'Delivered today' : drumPair(s).length+' / 2 red drum · stall price plus '+drumPairBonus+' coins'}</Text>
          {s.oyster.orderDay!==s.day && drumPair(s).length===2 && <Button onPress={payout(deliverDrumPair,'Supper order paid.')}>Deliver two red drum</Button>}
        </View>}
        {tab === 'Orders' && offers.map(({ day, buyer, terms, ids }) => {
          const rig = terms.rig;
          const today = day === s.day;
          return (
            <View key={day} style={menu.paper}>
              <View style={u.spread}>
                <Text style={u.label}>{today ? event.name.toUpperCase() : 'LAST CALL · DAY ' + day + ' ORDER'}</Text>
                <Coin n={terms.payout} />
              </View>
              <Text style={u.sub}>{terms.name}</Text>
              <View style={u.row}>
                <Image source={art[terms.species[0]]} resizeMode="contain" style={{ width: 59, height: 35 }} />
                <Text style={[u.body, { flex: 1 }]}>{terms.wants}</Text>
              </View>
              <Text style={u.small}>{ids.length} / {terms.quantity} available · {today ? 'buyer waits for your return' : 'deliver before your next fishing trip'}</Text>
              {ids.length === terms.quantity ? (
                <Button onPress={payout((x) => deliverSeaOrder(x, day, buyer),
                  terms.name + ' delivered · ' + terms.payout + ' coins earned.')}>
                  {'Deliver ' + terms.name + ' · ' + terms.payout + ' coins'}
                </Button>
              ) : today ? (<>
                <Text style={u.body}>{buyer === 'smokehouse'
                  ? 'Bonito take ordinary tackle. Fish the bright rings at the deep school south of the current buoy.'
                  : event.clue}</Text>
                {rig && (s.gear.includes(rig)
                  ? <Text style={u.small}>{upgrades[rig].name} installed</Text>
                  : <Button minor disabled={s.coins < upgrades[rig].cost}
                      onPress={() => action((x) => buy(x, rig), upgrades[rig].name + ' installed.', true)}>
                      {'Fit ' + upgrades[rig].name + ' · ' + upgrades[rig].cost + ' coins'}
                    </Button>)}
              </>) : <Text style={u.small}>The buyer is still at the pier. Unreserved fish from your counter count.</Text>}
            </View>
          );
        })}
        {tab === 'Orders' && (quote || tide) && (
          <View style={menu.paper}>
            {tide && <Text style={u.label}>Falling tide · mackerel run</Text>}
            {quote && <Text style={u.sub}>Fishmonger’s order</Text>}
            {tide && (
              <Text style={u.body}>
                Follow the gulls north to the silver school just south of the current buoy.
              </Text>
            )}
            {quote && (
              <>
                <Text style={u.body}>
                  Two headland-run mackerel for {runOrder.base} coins. Bring both back in one trip for {runOrder.bonus} extra.
                </Text>
                <Text style={u.small}>
                  {quote.ids.length} / {runOrder.quantity} available
                  {quote.payout > runOrder.base ? ' · One-trip bonus earned' : ''}
                </Text>
                {quote.ids.length === runOrder.quantity ? (
                  <Button onPress={payout(
                    (x) => deliverRunOrder(x, quote.day),
                    'Fishmonger paid ' + quote.payout + ' coins' +
                      (quote.payout > runOrder.base ? ' including the one-trip bonus.' : '.'),
                  )}>
                    {'Deliver run mackerel · ' + quote.payout + ' coins'}
                  </Button>
                ) : !tide && (
                  <Text style={u.small}>The school has moved on. Keep any run mackerel for the next order.</Text>
                )}
              </>
            )}
          </View>
        )}
        {tab === 'Orders' && (
          <>
            {s.orders.map((o) => {
              const recipe = recipes[o.recipe],
                eligible = free.filter((c) => canReserve(s, o, c)),
                done = complete(s, o);
              return (
                <View key={o.id} style={menu.paper}>
                  <Pressable accessibilityRole="button" accessibilityState={{expanded:openOrder===o.id}} onPress={()=>expandOrder(openOrder===o.id?undefined:o.id)} style={u.spread}>
                    <Image source={art[requirements(o)[0][0]]} resizeMode="contain" style={{width:45,height:38}}/>
                    <View style={{flex:1}}>{o.bell && <Text style={u.label}>BELL BUYER · ONE ORDER</Text>}<Text style={[menu.lettering,{fontSize:19}]}>{recipe.name}</Text>
                    <Text style={u.small}>{orderLine(o)}</Text></View>
                    <Coin n={recipe.payout}/></Pressable>
                  {openOrder===o.id && <>
                  {requirements(o).map(([k, n]) => (
                    <View style={u.row} key={k}>
                      <Image
                        source={art[k]}
                        resizeMode="contain"
                        style={{ width: 63, height: 37 }}
                      />
                      <Text style={[u.body, { flex: 1 }]}>{fish[k].name}</Text>
                      <Text style={u.body}>
                        {orderCount(s, o, k)} / {n} reserved
                      </Text>
                    </View>
                  ))}
                  {done ? (
                    <Button
                      onPress={
                        payout(
                          (x) => deliver(x, o.id),
                          o.recipe === 'coveTable'
                            ? 'Cove commission complete · ' +
                                recipe.payout +
                                ' coins earned.'
                            : 'Order delivered · ' +
                                recipe.payout +
                                ' coins earned.',
                        )
                      }
                    >
                      {'Deliver · ' + recipe.payout + ' coins'}
                    </Button>
                  ) : eligible.length > 0 ? (
                    <Button
                      onPress={() =>
                        action(
                          (x) =>
                            reserve(
                              x,
                              o.id,
                              eligible.map((c) => c.id),
                            ),
                          'Matching fish reserved. They are safe from bulk sales.',
                        )
                      }
                    >
                      Reserve matching fish
                    </Button>
                  ) : (
                    <Text style={u.small}>
                      Bring matching fish to the stall to reserve them.
                    </Text>
                  )}
                  {s.gear.includes('motor') &&
                    !s.milestone &&
                    !s.orders.some((v) => v.recipe === 'coveTable') && (
                      <Button
                        minor
                        disabled={s.stock.some((c) => c.reserved === o.id)}
                        onPress={() =>
                          action(
                            (x) => requestCove(x, o.id),
                            'The cove commission is ready.',
                          )
                        }
                      >
                        Switch to cove commission
                      </Button>
                    )}
                  </>}
                </View>
              );
            })}
            {!s.gear.includes('ice') && (
              <Text style={[menu.paper,menu.note,{textAlign:'center'}]}>
                An ice display opens a second order slot.
              </Text>
            )}
            {s.milestone && (
              <Text style={[u.small, { color: C.teal }]}>
                ✓ The cove table delivered
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </View>;
}

function HarborBoard({s,renown,level,onDeliver}:{s:Save;renown:number;level:number;onDeliver:(id:number)=>(e:GestureResponderEvent)=>void}){
  const jobs=s.board?.jobs??[];
  const from=renownFor(level),to=renownFor(level+1);
  return <>
    <View style={[menu.paper,{gap:4}]} accessibilityLabel={'Renown '+renown+', '+renownTitle(level)}>
      <View style={u.spread}><Text style={[menu.lettering,{fontSize:21}]}>{renownTitle(level)}</Text><Text style={menu.note}>{'Renown '+renown}</Text></View>
      <View style={{height:9,borderRadius:5,backgroundColor:'#d9c9a6',overflow:'hidden'}}><View style={{height:9,width:(100*(renown-from)/(to-from))+'%',backgroundColor:paint.red}}/></View>
      <Text style={u.small}>{(to-renown)+' renown to '+renownTitle(level+1)+(level<8?'. Each level pays 5% more and posts harder jobs.':'. Pay is at its best; each level posts harder jobs.')}</Text>
    </View>
    {!jobs.length && <Text style={[menu.paper,menu.note,{textAlign:'center'}]}>New jobs go up when you return from your next fishing trip.</Text>}
    {jobs.map(j=>{
      const picks=jobPicks(s,j),ready=jobReady(s,j),left=j.due-s.day;
      return <View key={j.id} style={[menu.paper,{gap:5}]}>
        <View style={u.spread}>
          <Image source={art[j.want[0][0]]} resizeMode="contain" style={{width:52,height:36}}/>
          <View style={{flex:1}}>
            <Text style={u.label}>{(j.kind==='trophy'?'TROPHY · ':j.kind==='fresh'?'FRESH CATCH · ':j.kind==='pair'?'MIXED · ':'')+(left<=0?'DUE TODAY':left===1?'1 DAY LEFT':left+' DAYS LEFT')}</Text>
            <Text style={[menu.lettering,{fontSize:18}]}>{j.client}</Text>
          </View>
          <Coin n={j.payout}/>
        </View>
        <Text style={u.body}>{jobLine(j)}</Text>
        <Text style={u.small}>{j.want.map(([k,n],i)=>Math.min(n,picks[i].length)+'/'+n+' '+fish[k].name.toLowerCase()).join(' · ')+' · +'+j.renown+' renown'}</Text>
        {ready && <Button onPress={onDeliver(j.id)}>{'Deliver · '+j.payout+' coins'}</Button>}
      </View>;})}
  </>;
}

const placeArt={
  orders:require('../assets/harbor/card-market.jpg'),
  sea:require('../assets/menus/chart-harbor.jpg'),
  board:require('../assets/harbor/card-inn.jpg'),
  rebuild:require('../assets/harbor/card-lighthouse.jpg'),
  shed:require('../assets/shed/pier.jpg'),
  banks:require('../assets/voyage/open-water.jpg'),
};
const seasonBanner:Record<SeasonId,number>={spring:seasonArt.spring.banner,summer:seasonArt.summer.banner,autumn:seasonArt.autumn.banner,winter:seasonArt.winter.banner};
/** A harbor place on the stall's home screen: a painting, its name and one line of status. */
function Place({title,note,image,badge,contain,onPress}:{title:string;note:string;image:number;badge?:number|string;contain?:boolean;onPress:()=>void}){
  return <Pressable accessibilityRole="button" accessibilityLabel={title+', '+note+(badge?', '+badge:'')} onPress={onPress}
    style={({pressed})=>[styles.place,pressed&&{transform:[{scale:.97}]}]}>
    <View style={styles.placeArt}><Image accessible={false} source={image} resizeMode={contain?'contain':'cover'} style={contain?{width:'70%',height:'88%'}:{width:'100%',height:'100%'}}/></View>
    <View style={styles.placeText}>
      <Text numberOfLines={1} style={[menu.lettering,{fontSize:17}]}>{title}</Text>
      <Text numberOfLines={1} style={styles.placeNote}>{note}</Text>
    </View>
    {badge!==undefined && <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View>}
  </Pressable>;
}
const styles=StyleSheet.create({
  places:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:4},
  place:{flexBasis:'47%',flexGrow:1,borderRadius:12,backgroundColor:paint.cream,borderWidth:2,borderColor:paint.edge,borderBottomWidth:5,overflow:'hidden'},
  placeArt:{height:80,overflow:'hidden',alignItems:'center',justifyContent:'center',backgroundColor:'#e9d3a6',borderBottomWidth:1,borderColor:paint.edge},
  placeText:{paddingHorizontal:9,paddingVertical:5},
  placeNote:{color:paint.deep,fontSize:12,opacity:.8},
  badge:{position:'absolute',top:6,right:6,minWidth:24,height:24,borderRadius:12,paddingHorizontal:6,backgroundColor:paint.red,borderWidth:2,borderColor:paint.cream,alignItems:'center',justifyContent:'center'},
  badgeText:{color:paint.cream,fontWeight:'900',fontSize:13},
  link:{alignSelf:'center',paddingVertical:4,paddingHorizontal:12,borderRadius:12,backgroundColor:'rgba(255,235,200,.82)'},
  linkText:{color:paint.deep,fontSize:13,fontWeight:'700',textDecorationLine:'underline'},
});

/** A small painted tag for card labels. */
function Tag({children,tone='red'}:{children:string;tone?:'red'|'teal'}){
  return <View style={{alignSelf:'flex-start',backgroundColor:tone==='red'?paint.red:paint.teal,borderRadius:5,paddingHorizontal:7,paddingVertical:2}}>
    <Text style={{color:paint.cream,fontSize:11,fontWeight:'bold',letterSpacing:1.2}}>{children}</Text></View>;
}
/** The next story step, with a button to where it happens, and one optional side task. */
function GoalCard({goal,side,onGo,button}:{goal:Goal;side?:Goal;onGo:(p:GoalPlace)=>void;button:boolean}){
  return <View style={[menu.paper,{gap:6,borderColor:paint.red,borderWidth:2}]} accessibilityLabel={'Next step: '+goal.title+'. '+goal.detail}>
    <Tag>NEXT STEP</Tag>
    <Text style={[menu.lettering,{fontSize:21}]}>{goal.title}</Text>
    <Text style={menu.note}>{goal.detail}</Text>
    {goal.go && button && <MarketButton onPress={()=>onGo(goal.go!)}>{goal.button ?? 'Go'}</MarketButton>}
    {side && <Pressable accessibilityRole="button" accessibilityLabel={'Also: '+side.title+'. '+side.detail} onPress={()=>side.go&&onGo(side.go)}
      style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:8,marginTop:2,paddingTop:8,borderTopWidth:1,borderColor:'#e2c69c',opacity:pressed?.7:1})}>
      <Text style={{color:paint.red,fontWeight:'bold',fontSize:12,letterSpacing:1}}>ALSO</Text>
      <View style={{flex:1}}><Text style={[menu.note,{fontWeight:'bold'}]}>{side.title}</Text><Text style={[menu.note,{fontSize:13}]}>{side.detail}</Text></View>
      <Text style={{color:paint.teal,fontSize:20,fontWeight:'bold'}}>›</Text>
    </Pressable>}
  </View>;
}
