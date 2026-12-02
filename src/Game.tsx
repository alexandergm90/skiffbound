import type { Building } from './harbor';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PayoutFlight, type BoatPayment, type CoinFlight, type Payout } from './HarborPayout';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {CatchCollection} from './CatchCollection';
import { TrophyWall } from './TrophyWall';
import type { Save } from './campaign';
import { speciesFor } from './catalog';
import { relics, type Relic } from './seaFinds';
import { FindIcon } from './FindIcon';
import { RibbonJournal } from './RibbonJournal';
import { useSave, transact } from './store';
import { Button, C, Icon, u } from './ui';
import { LogWall, Segments, Tag } from './LogChrome';
import { Fishing } from './Fishing';
import { ChartButton, CoastalChart } from './CoastalChart';
import { type SightingId } from './sightings';
import { berth } from './bay';
import { SalvageShed } from './SalvageShed';
import {BoatBench} from './BoatBench';
import {HarborBackdrop,HarborHeader,HarborNav,MarketButton,menu,paint,type HarborScreen} from './HarborMenu';
import { ShopScreen } from './ShopScreen';
import { tracks } from './music';
import {HarborEntrance, HarborMotionEnabled, useMotionPreference} from './HarborMotion';
import { Stall } from './Stall';
import { VoyageScreen } from './VoyageScreen';
import { DevMenu, devMenuEnabled } from './DevMenu';
import { CaptainsLog } from './CaptainsLog';
import { useStore } from './purchases';
import { defaultVolumes, useBackdrop, useFeedback, type Volumes } from './feedback';
const logTabs = ['Species', 'Trophies', 'Curios', 'Hunts'] as const;
function Log({ s }: { s: Save }) {
  const [tab, setTab] = useState<typeof logTabs[number]>('Species');
  const curios = tab === 'Curios';
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <Segments options={logTabs} value={tab} onChange={setTab} />
      <ScrollView key={tab} contentContainerStyle={{ gap: 9, paddingBottom: 10 }}>
        {tab === 'Species' && <Tag>{Object.keys(s.log).length + ' of ' + speciesFor(s.mapPack).length + ' species landed'}</Tag>}
        {tab === 'Hunts' && <RibbonJournal s={s} />}
        {tab === 'Trophies' && <TrophyWall s={s} />}
        {curios && <>
          <Tag>{(s.salvage?.relics.length ?? 0) + ' of ' + Object.keys(relics).length + ' curios · open chests at the stall'}</Tag>
          {(Object.keys(relics) as Relic[]).map((id) => { const found = !!s.salvage?.relics.includes(id);
            return <View key={id} style={[menu.paper, u.row, !found && { opacity: 0.78 }]}>
              <View style={{ opacity: found ? 1 : 0.4 }}><FindIcon item={id} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[menu.lettering, { fontSize: 18 }]}>{found ? relics[id].name : 'Undiscovered curio'}</Text>
                <Text style={menu.note}>{relics[id].effect}</Text>
              </View>
              {found && <Icon name="check" size={20} color={paint.teal} />}
            </View>; })}
        </>}
        {tab==='Species' && <CatchCollection s={s}/>}
      </ScrollView>
    </View>
  );
}
/** A five-step volume control; the steps are also reachable with the screen reader's adjust gestures. */
function VolumeRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const step = Math.round(value * 5);
  const set = (n: number) => onChange(Math.max(0, Math.min(5, n)) / 5);
  return <View style={[u.card, { gap: 8 }]} accessible accessibilityRole="adjustable" accessibilityLabel={label}
    accessibilityValue={{ min: 0, max: 5, now: step, text: step ? step * 20 + '%' : 'Off' }}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    onAccessibilityAction={(e) => set(step + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
    <View style={u.spread}><Text style={u.body}>{label}</Text><Text style={u.small}>{step ? step * 20 + '%' : 'Off'}</Text></View>
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {[0, 1, 2, 3, 4, 5].map((n) => <Pressable key={n} onPress={() => set(n)} hitSlop={4}
        style={{ flex: 1, height: 22, borderRadius: 6, backgroundColor: n === 0 ? 'transparent' : n <= step ? paint.teal : '#d9c9a6',
          borderWidth: n === 0 ? 1 : 0, borderColor: '#b9a47c', alignItems: 'center', justifyContent: 'center' }}>
        {n === 0 && <Text style={[u.small, { fontSize: 11 }]}>Off</Text>}
      </Pressable>)}
    </View>
  </View>;
}
export default function Game() {
  const motionEnabled = useMotionPreference();
  const shop = useStore(), store = shop.locker;
  const s = useSave(),
    inset = useSafeAreaInsets(),
    volumes = s.volume ?? defaultVolumes,
    cue = useFeedback(s.sound, s.haptics, volumes);
  const [screen, go] = useState<HarborScreen>(
    () => s.voyage ? 'voyage' : 'bay',
  );
  useBackdrop(screen === 'bay' || screen === 'voyage' ? 'sea' : 'harbor', s.sound, volumes);
  // A voyage in progress replaces the bay until the skiff heads home.
  const setScreen = (next: HarborScreen) => { focusWorks(undefined); go(next === 'bay' && s.voyage ? 'voyage' : next); };
  // Docking by tapping a harbor building opens the stall on that building's works.
  const [works, focusWorks] = useState<Building>();
  const [chart, showChart] = useState<SightingId | 'harbor' | null>(null);
  const coinAnchor=useRef<React.ComponentRef<typeof View>>(null);
  const sequence=useRef(0);
  const [flights,setFlights]=useState<CoinFlight[]>([]);
  const finishFlight=useCallback((id:number)=>setFlights(all=>all.filter(f=>f.id!==id)),[]);
  const flyCoins=(payout:Payout | BoatPayment)=>{
    if (!motionEnabled) return;
    const flight={...payout,id:++sequence.current};
    setFlights(all=>[...all,flight]);
  };
  useEffect(()=>{
    setFlights(all=>all.filter(f=>motionEnabled && screen===('mount' in f?'boat':'stall')));
  },[screen,motionEnabled]);
  const visibleFlights=flights.filter(f=>motionEnabled && screen===('mount' in f?'boat':'stall'));
  const latestFlight=visibleFlights.at(-1);
  if (screen === 'bay')
    return (
      <View style={{ flex: 1, backgroundColor: '#278798' }}>
        <StatusBar barStyle="dark-content" />
        <Fishing
          s={s}
          motion={motionEnabled}
          locker={store.owned || store.preview}
          cue={cue}
          onDock={(b) => {
            store.endPreview();
            setScreen('stall');
            focusWorks(b);
          }}
        />
      </View>
    );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: paint.teal,
        paddingTop: inset.top + 3,
        paddingBottom: Math.max(6, inset.bottom),
        alignItems: 'center',
      }}
    >
      <StatusBar barStyle="dark-content" />
      <View
        style={{
          width: '100%',
          maxWidth: 510,
          flex: 1,
          gap: 3,
        }}
      >
        <HarborHeader coins={s.coins} coinAnchor={coinAnchor} payout={latestFlight} settings={()=>setScreen('settings')} shop={()=>setScreen('shop')}/>
        {chart && <CoastalChart s={s} boat={berth} sighting={chart === 'harbor' ? (s.trackedLead?.day===s.day?s.trackedLead.id:undefined) : chart} onClose={() => showChart(null)} />}
        <HarborMotionEnabled.Provider value={motionEnabled}>
        <View style={{flex:1,backgroundColor:C.paper,overflow:'hidden'}}>
        <HarborEntrance key={screen} style={{flex:1,paddingHorizontal:screen==='boat'||screen==='stall'||screen==='shed'||screen==='voyage'||screen==='shop'?0:12,paddingTop:screen==='boat'||screen==='stall'||screen==='shed'||screen==='voyage'||screen==='shop'?0:8}}>
        {(screen==='log'||screen==='captain') && <><LogWall/><View style={[u.row,{gap:6}]}>
          <View style={{flex:1}}><Segments size={17} options={['log','captain'] as const} labels={{log:'Catch Log',captain:'Captain’s Log'}} value={screen} onChange={setScreen}/></View>
          <ChartButton compact onPress={()=>showChart('harbor')}/>
        </View></>}
        {screen === 'stall' ? (
          <Stall s={s} focus={works} onGo={setScreen} onVoyage={()=>setScreen('voyage')} onLocate={showChart} onBoat={()=>setScreen('boat')} onCast={()=>setScreen('bay')} onPay={(c='coin')=>cue(c)} onPayout={flyCoins}/>
        ) : screen==='shop' ? <View style={{flex:1,backgroundColor:paint.teal}}><HarborBackdrop/><ShopScreen s={s} shop={shop} onKelp={()=>setScreen('bay')}/></View> : screen==='voyage' ? <VoyageScreen s={s} cue={cue} locker={store.owned||store.preview} onHome={()=>setScreen('stall')}/> : screen==='boat'? <BoatBench s={s} store={store} cue={cue} onPurchase={flyCoins}
          paying={latestFlight && 'mount' in latestFlight ? latestFlight.part : undefined}/> : screen === 'shed' ? <SalvageShed s={s} cue={cue}/> : screen === 'captain' ? <CaptainsLog s={s} onChart={() => showChart('sounding')} /> : screen === 'log' ? (
          <Log s={s} />
        ) : (
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
            <Text style={u.title}>Settings</Text>
            {(['sound', 'haptics'] as const).map((k) => (
              <View key={k} style={[u.card, u.spread]}>
                <Text style={u.body}>
                  {k === 'sound' ? 'Game sounds' : 'Haptic feedback'}
                </Text>
                <Switch
                  accessibilityLabel={
                    k === 'sound' ? 'Game sounds' : 'Haptic feedback'
                  }
                  value={s[k]}
                  onValueChange={(v) => {
                    transact((x) => ({ ...x, [k]: v }));
                  }}
                />
              </View>
            ))}
            <MarketButton onPress={() => setScreen('shop')}>Harbor Shop · restore purchases</MarketButton>
            {s.sound && (['effects', 'ambience', 'music'] as const).filter((k) => k !== 'music' || Object.keys(tracks).length > 0).map((k) => (
              <VolumeRow key={k} label={{ effects: 'Sound effects', ambience: 'Sea ambience', music: 'Music' }[k]}
                value={volumes[k]} onChange={(v) => transact((x) => ({ ...x, volume: { ...(x.volume ?? defaultVolumes), [k]: v } }))} />
            ))}
          {devMenuEnabled && <DevMenu onJump={() => setScreen('stall')} />}
          </ScrollView>
        )}
        </HarborEntrance>
        </View>
        <HarborNav screen={screen} go={(next)=>{if(next!==screen)cue('tap');setScreen(next);}}/>
        </HarborMotionEnabled.Provider>
        {visibleFlights.map(f=><PayoutFlight key={f.id} payout={f} anchor={coinAnchor} done={finishFlight}/>)}
      </View>
    </View>
  );
}
