import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BayScene, type WorldFrame, type SeaInput } from './Scene';
import { FishermanGuide, lessons, type Lesson } from './FishermanGuide';
import { ChartButton, CoastalChart } from './CoastalChart';
import { CatchReveal } from './CatchReveal';
import { capacity, fish, gearLevel } from './catalog';
import { sightings } from './sightings';
import { harborSightings } from './campaign';
import { surveys } from './surveys';
import { groundAt, grounds, windSign } from './offshore';
import { liftJig, soundingBuoys, soundingReach } from './bell';
import { baitAtReef, crest, echoes, echoReach, onReef, wakeStage, reefMiss } from './needle';
import { terrainBounds } from './terrainBounds';
import { arrowWater, panelWater, signPath, stripClean, startSign, swivelSign, canRecover, recoverFragment } from './ferrySign';
import { harborMounts } from './shed';
import { buildingIds, builtLevel, nextTier, readyWorks, works, type Building } from './harbor';
import { boardOpen, renownLevel } from './board';
import { castingWater, drivePassage, lampRoute, landingWater, nearLamp } from './pilings';
import { atSlip, inRace, runMotor, shrimpStage, tideClock } from './oyster';
import { atMouth, flatsMouth, inPool, onShelf, poleStep, pushStroke } from './flats';
import { JigPanel } from './JigPanel';
import { ReelDial } from './ReelDial';
import { bowRun, meeting, onChannel, pingRange, shoalAt, shoalStart } from './longfin';
import { baitTrail, chaseEnds, deepSchool, nearBaitWater } from './baitwell';
import { inRibbonWater, ribbonBeat, ribbonPass, westReef } from './ribbon';
import {
  castSchool,
  castBankDrift, offshoreDepth, kelpOpen, kelpCharted, takeSounding, jigAtBell, scanSchool,
  reefCharted, scanEcho, castReef, baitScanRange, readBaitfish,
  pingShoal, meetShoal, castBluefin, castPermit, togglePole, chartFlats, switchRaceMotor, chartRace, castShrimp, toggleLantern, savePassage, castSkip,
  advanceBait, castAtBait, dropBait, keepLiveBait,
  haulFlotsam,
  todayAtSea,
  seaOrderQuotes,
  castDrift,
  accessible,
  bellBusy,
  callBuyer,
  castMackerelRun,
  castWreck,
  castRibbon,
  ribbonAvailable,
  runIsActive,
  runOrder,
  runOrderDay,
  checkpoint,
  depart,
  dockAtPier,
  ready,
  retrieveLine,
  savePose,
  type Save,
} from './campaign';
import { transact } from './store';
import { ferryFare, fareFor, ferryStops, rideFerry, stops, type StopId } from './ferry';
import { driftCorrection, driftSeconds, flightTime, pull, setHook, step, STEP, wreckBeat, type Fight } from './fight';
import {
  berth,
  castRange,
  current,
  distance,
  estuaryGate,
  fallingTide,
  inDriftWater,
  reedRise,
  wetDriftLanding,
  follow,
  cameraFor,
  launchBoat,
  mackerelRunAt,
  nearDock,
  harborSites,
  kelpGate,
  patches,
  placeName,
  regionAt,
  poseOf,
  sail,
  schoolAt,
  wreck,
  viewWidth,
  type Point,
} from './bay';
import { Button, C, Icon, serif } from './ui';
import { emptySalvage, flotsamSites, junk, salvageHaul, salvageReach, seaEvents } from './seaFinds';
import { pulse, type Cue } from './feedback';
const zero = { x: 0, y: 0 };
const compass = (from: Point, to: Point) =>
  ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][
    (Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 4)) + 8) %
      8
  ];
export function Fishing({
  s,
  motion,
  locker,
  cue,
  onDock,
}: {
  s: Save;
  motion: boolean;
  locker: boolean;
  cue: (c: Cue) => void;
  /** Called once moored; `works` is set when the skipper docked by tapping a harbor building. */
  onDock: (works?: Building) => void;
}) {
  const insets = useSafeAreaInsets(),
    latest = useRef(s);
  latest.current = s;
  const [world] = useState<WorldFrame>(() => {
    const saved = s.trip?.pose ?? berth;
    const p = !s.trip?.poling && !s.trip?.raceMotor && onShelf(saved) ? { ...saved, x:flatsMouth.x-8, y:flatsMouth.y } : saved;
    return {
      day: s.day,
      offshoreDepth: offshoreDepth(s),
      kelpOpen: kelpOpen(s),
      ferrySign:s.ferrySign,
      bellSite:s.shed?.site,
      lampRun:s.trip?.lampRun,
      lantern:!!s.pilings?.lantern,
      raceSeconds:s.trip?.raceSeconds ?? 0,
      raceMotor:!!s.trip?.raceMotor,
      raceCharted:!!s.oyster?.charted,
      tideClockFitted:!!s.oyster?.clock,
      flatsCharted: !!s.flats?.charted,
      poling: !!s.trip?.poling,
      reefCharted: reefCharted(s),
      channelCharted: !!s.longfin?.charted,
      channelTide: s.trip?.channelTide ?? s.day,
      track: s.longfin?.track,
      shoalSeconds: s.longfin?.track?.seconds ?? 0,
      surveying: s.bell?.surveying && !s.bell.charted,
      readings: s.bell?.readings,
      waterDay: todayAtSea(s),
      chase: s.trip?.chase ? { ...s.trip.chase } : null,
      ribbonAvailable: ribbonAvailable(s),
      ribbonPlaque: !!s.ribbon?.best,
      ribbonSeconds: s.trip?.ribbonSeconds ?? 0,
      spookedPass: s.trip?.spookedPass,
      estuaryOpen: accessible(s, 'estuary'),
      boat: launchBoat(p),
      camera: cameraFor(p),
      time: 0,
      runSeconds: runIsActive(s) ? (s.trip?.runSeconds ?? 0) : null,
      wreckAvailable: s.log.grouper?.wreckDay !== s.day,
      fight: s.trip?.fight ? { ...s.trip.fight } : null,
      wake: [],
      stick: null,
      paused: !!(s.trip?.fight || s.trip?.chase),
      mooring: false,
    };
  });
  const [paused, setPaused] = useState(world.paused),
    [hud, setHud] = useState({
      place: placeName(world.boat.y, world.boat.x),
      near: nearDock(world.boat),
      inRange: false,
      nearReeds: false,
      nearSalvage: false,
      nearFragment: undefined as 'arrow' | 'panel' | undefined,
      nearEvent: false,
      panelReel:-1,
      bankHint: '',
      nearbySpar: -1,
      nearBell: false,
      echoReady: false,
      baitInRange: false,
      atSlip:false,
      clockLabel:'',
      lampButton:false,
      lampLabel:'',
      coverPercent:0,
      feedStage:'',
      poleToggle: false,
      shoalSignal: false,
      bowHint: '',
      retrieveStage: '',
      jigReadout: '',
      nearDeep: false,
      leadShark: false,
      runInRange: false,
      wreckInRange: false,
      nearRibbon: false,
      ribbonBeat: null as ReturnType<typeof ribbonBeat> | null,
      wreckBeat: null as ReturnType<typeof wreckBeat> | null,
      hint: '',
      phase: world.fight?.phase,
      tension: 0,
      meters: 0,
      surge: false,
      canHook: false,
      arrow: '↓',
    });
  const state = useRef({
    stick: zero,
    held: false,
    acc: 0,
    lastHUD: -1,
    /** Tension warning: a creak when the line first runs hot, then haptic ticks while it stays near breaking. */
    strained: false,
    nextPulse: 0,
    lastSave: 0,
    lastWake: 0,
    bellRang: false,
    regrip: !!s.trip?.fight?.shrimp?.feeding || !!s.trip?.fight?.retrieve && s.trip.fight.phase === 'cast' &&
      s.trip.fight.retrieve.travel > 0 && !s.trip.fight.retrieve.pause,
    notice: '',
    noticeUntil: 0,
    returnAt: 0,
    revealAt: 0,
    dirty: false,
    pressFight: undefined as number | undefined,
    dockFor: undefined as Building | undefined,
  }).current;
  const [held, showHeld] = useState(false);
  const [chart, showChart] = useState(false);
  const [ferry, showFerry] = useState(false);
  function closeFerry() {
    showFerry(false);
    world.paused = false;
    setPaused(false);
  }
  /** Rides the ferry: pays the fare, then moves the skiff and the camera to the stop. */
  function takeFerry(id: StopId) {
    const stop = stops.find((t) => t.id === id)!;
    const fare = fareFor(latest.current, id, world.boat);
    const next = commit((x) => rideFerry(x, id));
    if (next.trip?.pose?.y !== stop.pose.y) { notice('The ferry cannot sail just now', 2.5); closeFerry(); return; }
    Object.assign(world.boat, launchBoat(stop.pose));
    Object.assign(world.camera, cameraFor(stop.pose));
    world.wake = [];
    state.lastHUD = -1;
    cue('splash');
    notice((id === 'harbor' ? 'Ferried home' : 'Ferried to ' + stop.name) + ' · ' + (fare ? fare + ' coins' : 'free with the map pack'), 4);
    closeFerry();
    // The return ferry ties up at the berth for you.
    if (id === 'harbor') openDock();
  }
  /** Opens the ferry card: from the pier sign, or from the Ferry button anywhere outside Old Harbor. */
  function openFerry() {
    clearInput(); world.boat.vx = world.boat.vy = 0; world.paused = true; setPaused(true); showFerry(true);
  }
  const atPier = regionAt(world.boat.y, world.boat.x) === 'pier';
  // Out at sea the Ferry button brings the return ferry. At the pier the restored sign is the ferry post,
  // and the button offers the same rides there (the free Kelp Reach charter, for map pack owners).
  const ferryReady = !world.lampRun && !world.chase && !world.poling && !world.raceMotor && !world.panelLine;
  const ferryAway = ferryReady && !atPier && ferryStops(s, world.boat).length > 0;
  const ferryButton = ferryAway || (ferryReady && atPier && ferryStops(s, world.boat).length > 0);
  const charterOnly = !s.ferrySign?.mounted;
  function commit(fn: (s: Save) => Save) {
    const next = transact(fn);
    latest.current = next;
    world.ferrySign=next.ferrySign;
    return next;
  }
  function notice(text: string, seconds = 1.8) {
    state.notice = text;
    state.noticeUntil = world.time + seconds;
    state.lastHUD = -1;
  }
  function clearInput() {
    state.stick = zero;
    state.held = false;
    world.stick = null;
    world.poleDrag = undefined;
    world.skipDraw=undefined;
    showHeld(false);
  }
  function freeze() {
    if ((world.fight?.shrimp || world.fight?.retrieve) && world.fight.phase === 'cast' && state.held) state.regrip = true;
    clearInput();
    world.boat.vx = 0;
    world.boat.vy = 0;
    world.paused = true;
    setPaused(true);
    persist();
  }
  function persist() {
    const active = latest.current.trip;
    if (!active) return;
    commit((save) => {
      let next = savePose(
        save,
        active.id,
        world.boat,
        world.runSeconds ?? undefined,
      );
      if (next.trip && world.raceSeconds>(next.trip.raceSeconds??0))
        next={...next,trip:{...next.trip,raceSeconds:world.raceSeconds}};
      if (world.fight) next = checkpoint(next, world.fight);
      if (!world.channelCharted && next.longfin?.track && world.shoalSeconds > next.longfin.track.seconds)
        next = {...next,longfin:{...next.longfin,track:{...next.longfin.track,seconds:world.shoalSeconds}}};
      if (world.chase) next = advanceBait(next, world.chase.baitId, world.chase.elapsed);
      if (next.trip && world.ribbonSeconds > (next.trip.ribbonSeconds ?? 0))
        next = { ...next, trip: { ...next.trip, ribbonSeconds: world.ribbonSeconds } };
      return next;
    });
    state.dirty = false;
    state.lastSave = world.time;
  }
  const freezeRef = useRef(freeze);
  freezeRef.current = freeze;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') freezeRef.current();
    });
    return () => sub.remove();
  }, []);
  function voyage() {
    return commit((save) => (save.trip ? save : depart(save, 'pier'))).trip!;
  }
  function settle(f: Fight) {
    state.held = false;
    showHeld(false);
    const priorArrow=world.ferrySign?.arrow;
    const next = commit((save) => checkpoint(save, f));
    if(priorArrow==='hidden' && next.ferrySign?.arrow==='afloat'){
      world.arrowAwashAt=world.time;
      notice('Your wake rolled over a blue arrowhead. Tap it beside the wreck.',6);
    }
    world.wreckAvailable = next.log.grouper?.wreckDay !== next.day;
    world.ribbonAvailable = ribbonAvailable(next);
    world.ribbonPlaque = !!next.ribbon?.best;
    world.fight = null;
    state.revealAt = world.time;
    state.lastHUD = -1;
    if (f.phase === 'drifted' && f.target && f.driftDay !== undefined) {
      world.lastDrift = { start: f.target, seconds: driftSeconds(f), until: world.time + 8 };
      notice(driftCorrection(f.target, f.driftDay), 6);
    }
    if (f.phase === 'drifted' && f.bank) notice('Drift missed · cast ' + (windSign(f.bank.day) > 0 ? 'left' : 'right') + ' of the foam on the same level', 5);
    if (f.retrieve && f.phase === 'missed') notice(f.retrieve.result ? reefMiss[f.retrieve.result] : 'The jack spat the lure. Strike when the wake surges.', 5);
    if (f.bluefin && f.phase==='missed') notice(f.bluefin.led ? 'The tuna dropped the lure. Strike on the splash.' : 'The wake passed your lure. Cast ahead into the open V.',5);
    if (f.bluefin && f.phase==='escaped') notice('Line rubbed through at the bow. Release and turn into the run.',5);
    if(f.skip && f.phase==='missed') {
      const message={short:'Short skip · draw back farther to reach the boards',post:'Clipped a piling · aim for the dark gap between posts',
        long:'Hit the back boards · shorten your draw',empty:'Quiet water · look for scattering minnows',take:'Snook dropped the lure · strike on the sideways tick'};
      notice(message[f.skip.result],4);
      if(f.skip.result==='post' || f.skip.result==='long') cue('knock');
    }
    if(f.skip && f.phase==='escaped' && f.skip.clear<1) notice('Wrapped on a piling · after the strike, drag out toward your skiff and hold',4);
    if(f.skip && f.phase==='early') notice('Too early · wait for the line to tick sideways',3);
    if (f.shrimp && f.phase==='missed') {
      const result=f.shrimp.result;
      notice(result==='shell' ? 'Shell tick · release the feed as the shrimp swings into the pocket'
        : result==='wide' ? 'Outside the run · tap the moving streaks upstream of the shells'
        : result==='short' ? 'Shrimp swept past · feed line at the ridge, then lift your thumb in the pocket'
        : 'Drum dropped the shrimp · strike when the line snaps straight',4);
      if (result==='shell') cue('knock');
    }
    if (f.crab?.result === 'spooked' && f.phase === 'missed') world.permitReturnsAt = world.time+2.8;
    if (f.crab && (f.phase === 'missed' || f.phase === 'early')) {
      notice(f.phase === 'early' ? 'Too soon · wait for the line to slide sideways'
        : f.crab.result === 'spooked' ? 'Sand puff! Your splash spooked it. Give the tail more room.'
        : f.crab.result === 'wide' ? 'The permit passed your crab. Lead the nose by one fish length.'
        : 'The permit dropped the crab. Strike when the line slides.', 4);
    }
    state.strained = false;
    if (f.phase === 'landed') cue('land');
    else if (f.phase === 'escaped') cue('snap');
    else if (f.phase === 'missed' || f.phase === 'drifted') cue('escape');
  }
  function strike() {
    const f = world.fight;
    if (!f || world.paused || ((f.jig || f.retrieve || f.shrimp) && f.phase === 'cast')) return;
    const before = f.phase;
    setHook(f);
    if (f.phase === before) return;
    if (f.phase === 'early') settle(f);
    else {
      cue('hook');
      commit((x) => checkpoint(x, f));
    }
    state.lastHUD = -1;
  }
  function lineIn() {
    const f = world.fight;
    if (!f || world.paused) return;
    commit((x) => retrieveLine(f.ribbon ? checkpoint(x, f) : x, f.id));
    world.fight = null;
    clearInput();
    if (f.phase === 'cast' && f.driftDay !== undefined && f.target && f.age >= flightTime) {
      world.lastDrift = { start: f.target, seconds: driftSeconds(f), until: world.time + 8 };
      notice('Line in · tap the water to try another drift', 3);
    } else notice('Line retrieved', 1);
  }
  function lightPassage() {
    const t=voyage(),next=commit(s=>toggleLantern(s,t.id,world.boat));
    world.lampRun=next.trip?.lampRun;
    clearInput();
    world.boat.vx=world.boat.vy=0;
    notice(world.lampRun ? 'Bow lantern lit · turn toward the amber reflectors' : 'Back in Oyster Race',2);
    cue('bell');
  }
  function changeRaceMotor() {
    const trip=voyage();
    const next=commit(s=>switchRaceMotor(s,trip.id,world.boat));
    world.raceMotor=!!next.trip?.raceMotor;
    world.poling=!!next.trip?.poling;
    clearInput();
    world.boat.vx=world.boat.vy=0;
    notice(world.raceMotor ? 'Motor down · point north between the white stakes' : 'Motor raised · pole west through the green cut',3);
    cue('cast');
  }
  function changePole() {
    const trip = voyage();
    const next = commit(s => togglePole(s,trip.id,world.boat));
    world.poling = !!next.trip?.poling;
    clearInput();
    world.boat.vx = world.boat.vy = 0;
    notice(world.poling ? 'Motor raised · swipe left to push east into the green channel' : 'Motor lowered · drag to steer',3);
    cue('cast');
  }
  /** Docks the skiff. Tapping a harbor building docks from anywhere in Old Harbor's water, not just beside the pier. */
  function openDock(target?: Building) {
    const inHarbor = regionAt(world.boat.y, world.boat.x) === 'pier';
    if (world.fight || world.panelLine || world.paused || world.mooring || world.lampRun || world.chase || !(nearDock(world.boat) || (target && inHarbor)))
      return;
    state.dockFor = target;
    clearInput();
    world.mooring = true;
    state.returnAt = world.time + 0.42;
  }
  function releaseSardine() {
    const baitId = latest.current.baitwell?.sardine;
    if (baitId == null || world.paused || world.mooring) return;
    const t = voyage();
    const next = commit((save) => dropBait(save, t.id, baitId, world.boat, locker));
    if (!next.trip?.chase || world.chase) return;
    world.chase = { ...next.trip.chase };
    clearInput();
    world.boat.vx = world.boat.vy = 0;
    state.noticeUntil = 0;
    state.lastHUD = -1;
    cue('cast');
  }
  function readSpar(index: number) {
    const t = voyage(), before = latest.current;
    const next = commit(save => takeSounding(save,t.id,world.boat,index));
    if (next === before) return;
    world.readings = next.bell?.readings;
    cue('cast');
    notice(soundingBuoys[index].name+' · '+soundingBuoys[index].meters+' m recorded · '+
      (world.readings?.length === 2 ? 'return to Old Harbor' : 'one reading to go'),5);
  }
  function dropJig() {
    if ((latest.current.trip?.bag.length ?? 0) >= capacity(latest.current,locker)) { notice('Hold full · return to the pier'); return; }
    const t = voyage();
    const next = commit(save => jigAtBell(ready(save),t.id,world.boat,locker));
    if (!next.trip?.fight) return;
    clearInput();
    world.boat.vx = world.boat.vy = 0;
    world.fight = { ...next.trip.fight };
    state.lastHUD = -1;
    cue('cast');
  }
  function pingEcho() {
    const t = voyage(), before = latest.current;
    const next = commit(save => scanEcho(save,t.id,world.boat));
    if (next === before || !next.needle) return;
    const echo = echoes[next.needle.echoes-1];
    world.reefCharted = reefCharted(next);
    cue(world.reefCharted ? 'land' : 'bell');
    notice(echo.depth+' m · '+echo.note,5);
  }
  function scanBait() {
    const trip = voyage();
    if (hud.shoalSignal && !world.channelCharted) {
      const before=latest.current, next=commit(save=>pingShoal(save,trip.id,world.boat,world.shoalSeconds));
      if (next===before || !next.longfin?.track) { notice('Same mark · let the mackerel move before pinging again'); return; }
      const track=next.longfin.track;
      world.track=track;
      const fix=track.fix!;
      const detail=track.intercepted ? 'New fix · follow the school' : track.marks.length===1 ? 'First mark · sail closer and ping again' :
        'Course '+compass(track.marks[0],track.marks[1])+' · cut ahead of the second mark';
      notice('Mackerel '+compass(world.boat,fix)+' · '+detail,5);
      cue('bell');
      return;
    }
    const reading=readBaitfish(latest.current,world.boat,world.time);
    if (reading) { cue('cast'); notice(reading.label+' '+compass(world.boat,reading.point)+' · '+Math.round(distance(world.boat,reading.point))+' m',5); }
  }
  function advance(dt: number) {
    if (world.paused) return;
    const b = world.boat,
      motor = gearLevel(latest.current, 'motor');
    state.acc += dt;
    while (state.acc >= STEP) {
      state.acc -= STEP;
      world.time += STEP;
      if (world.tideClockFitted && (world.raceMotor || (world.poling && inPool(b)))) world.raceSeconds+=STEP;
      if (world.track && !world.channelCharted && latest.current.trip && !world.fight) world.shoalSeconds+=STEP;
      if (world.chase) {
        const chase = world.chase;
        chase.elapsed += STEP;
        if (chase.elapsed >= chaseEnds(chase)) {
          commit((save) => advanceBait(save, chase.baitId, chase.elapsed));
          world.chase = null;
          notice(chase.follows ? 'The shark took the sardine and sounded' : 'The sardine slipped away without a follower', 4);
        }
      }
      if (world.ribbonAvailable && !world.fight && distance(b, westReef) < 210) world.ribbonSeconds += STEP;
      if (world.runSeconds !== null && latest.current.trip)
        world.runSeconds += STEP;
      if (world.mooring) {
        b.x += (berth.x - b.x) * 0.16;
        b.y += (berth.y - b.y) * 0.16;
        b.heading +=
          Math.atan2(
            Math.sin(berth.heading - b.heading),
            Math.cos(berth.heading - b.heading),
          ) * 0.18;
        b.vx = 0;
        b.vy = 0;
        if (world.time >= state.returnAt) {
          Object.assign(b, launchBoat());
          commit((x) => dockAtPier(x, b));
          world.paused = true;
          onDock(state.dockFor);
          return;
        }
      } else if (world.panelLine) {
        const line=world.panelLine;
        line.age+=STEP;
        if(line.age>=.45 && state.held)line.reel=Math.min(1,line.reel+STEP*.6);
        if(line.reel===1){
          const next=commit(s=>recoverFragment(s,'panel',b));
          world.panelLine=undefined;clearInput();state.lastHUD=-1;
          if(next.ferrySign?.panel){cue('land');notice('Destination panel recovered · saved in the shed tray',5);}
        }
      } else if (world.fight) {
        const f = world.fight,
          phase = f.phase;
        const wasTurning = f.wreckGrouper && wreckBeat(f.time) === 'turn';
        const inCover=!!f.skip && f.skip.clear<1 && f.phase==='fight';
        if (!((f.retrieve || f.shrimp) && f.phase === 'cast' && state.regrip)) step(f, state.held, state.stick.x, state.stick);
        if(inCover && f.skip?.clear===1) { cue('hook'); clearInput(); }
        if (f.bluefin && f.phase==='fight') b.heading=f.bluefin.base+f.bluefin.yaw;
        if (f.wreckGrouper && f.phase === 'fight' && !wasTurning && wreckBeat(f.time) === 'turn')
          cue('bite');
        if (phase === 'cast' && f.phase === 'bite') cue(f.jig ? 'knock' : 'bite');
        if (f.phase === 'fight') {
          if (!state.strained && f.tension > 0.78) { state.strained = true; cue('creak'); }
          else if (state.strained && f.tension < 0.66) state.strained = false;
          if (f.tension > 0.9 && world.time >= state.nextPulse) { pulse(latest.current.haptics, 'heavy'); state.nextPulse = world.time + 0.3; }
        }
        if (
          f.phase === 'landed' ||
          f.phase === 'escaped' ||
          f.phase === 'drifted' ||
          f.phase === 'missed'
        )
          settle(f);
      } else {
        const x = b.x,
          y = b.y;
        if(world.lampRun) {
          const before=world.lampRun;
          const next=drivePassage(b,world.skipDraw?zero:state.stick,STEP,before);
          if(next!==before) {
            const saved=commit(s=>savePassage(s,s.trip!.id,b,next));
            world.lampRun=saved.trip?.lampRun;
            cue(next.leg===2?'land':'bell');
            notice(next.leg===2?'Lamplight Pilings charted · watch the minnows beneath the dock lamp'
              : next.sighted?'Reflectors lined up · motor to the turn mark':'First reach clear · turn northeast for the second pair',3);
          }
        } else if (world.raceMotor) {
          if (runMotor(b,state.stick,STEP,world.raceSeconds)==='wash') {
            if (world.time>=state.noticeUntil) cue('knock');
            notice('Current pushed you back · wait for slack',1.4);
          }
          if (!world.raceCharted && inRace(b) && latest.current.trip) {
            const next=commit(s=>chartRace(s,s.trip!.id,b));
            world.raceCharted=!!next.oyster?.charted;
            if (world.raceCharted) { cue('land'); notice('Oyster Race charted · cast a shrimp into the streaks',3); }
          }
        } else if (world.poling) {
          if (poleStep(b,world.day,STEP)) {
            world.sandAt = world.time;
            cue('knock');
            notice('Keel touched sand · stroke back toward green water',2.6);
          }
          if (!world.flatsCharted && inPool(b) && latest.current.trip) {
            const next = commit(s => chartFlats(s,s.trip!.id,b));
            world.flatsCharted = !!next.flats?.charted;
            if (world.flatsCharted) {
              cue('land');
              notice('Glassback Flats charted · look for a black tail tipping twice',4);
            }
          }
        } else {
          sail(b, state.stick, motor, STEP, world.estuaryOpen, world.day, world.offshoreDepth, world.time, world.kelpOpen);
          if (onShelf(b)) {
            if (x < flatsMouth.x) { b.x = x; b.vx = 0; }
            else { b.y = y; b.vy = 0; }
          }
        }
        if (Math.hypot(b.x - x, b.y - y) > 0.015) state.dirty = true;
        if (
          !motor &&
          current(b.y) > 60 &&
          state.stick.y < -0.3 &&
          !latest.current.hasMetCurrent
        ) {
          commit((s) => ({ ...s, hasMetCurrent: true }));
          notice('Stronger motor needed', 3.5);
        }
        if (
          !world.poling && Math.hypot(b.vx, b.vy) > 14 &&
          world.time - state.lastWake > 0.085
        ) {
          state.lastWake = world.time;
          world.wake.push({
            x: b.x - Math.cos(b.heading) * 30,
            y: b.y - Math.sin(b.heading) * 30,
            heading: b.heading,
            t: world.time,
          });
        }
      }
      follow(world.camera, b, STEP);
      if (world.raceMotor) world.camera.x=Math.min(world.camera.x,terrainBounds.left+terrainBounds.width-viewWidth/2);
    }
    while (world.wake.length && world.wake[0].t < world.time - 1.5)
      world.wake.shift();
    if (
      ((state.dirty || world.fight || world.chase || (world.track && !world.channelCharted)) && world.time - state.lastSave >= 1.2) ||
      (world.runSeconds !== null &&
        latest.current.trip &&
        world.time - state.lastSave >= 5)
    )
      persist();
    const landing = latest.current.trip?.reveal;
    if (landing && world.time - state.revealAt > (typeof landing === 'object' && landing.best ? 6.5 : 2.3))
      commit(ready);
    if (world.time - state.lastHUD > 0.105) {
      state.lastHUD = world.time;
      const f = world.fight;
      const event = seaEvents[world.waterDay.event];
      const ground = groundAt(b.y);
      const reef = world.reefCharted && onReef(b);
      const track=world.track;
      const shoal=track && shoalAt(track.day,world.shoalSeconds);
      if (track && !world.channelCharted && !f && latest.current.trip && meeting(track,b,world.shoalSeconds)) {
        const next=commit(save=>meetShoal(save,latest.current.trip!.id,b,world.shoalSeconds));
        world.track=next.longfin?.track;
        world.channelCharted=!!next.longfin?.charted;
        if (world.channelCharted) {
          world.timeAtDiscovery=world.time;
          world.channelTide=track.day;
        }
        notice(world.channelCharted ? 'The bait splits around a bluefin! Longfin Channel charted.' : 'Mackerel intercepted · follow their surface wake',5);
        cue(world.channelCharted ? 'land' : 'bite');
      }
      const atChannel=world.channelCharted && onChannel(b);
      const signal=!!latest.current.needle?.baitReadings && !world.channelCharted &&
        (track && shoal ? distance(b,shoal)<=pingRange : reef && distance(b,shoalStart)<=pingRange);
      const huntHint=atChannel ? 'Bluefin pass · cast ahead of the wake into the V' : !world.channelCharted && ground==='bell' ?
        track?.intercepted ? 'Follow the mackerel '+compass(b,shoal!)
        : track && track.marks.length===2 ? 'School course '+compass(track.marks[0],track.marks[1])+' · intercept ahead; chart shows both marks'
        : track ? 'Mackerel '+compass(b,shoal!)+' · take a second baitfish reading'
        : signal ? 'Moving mackerel · take a baitfish reading' : '' : '';
      const turn=f?.bluefin && f.phase==='fight' ? bowRun(f.time,f.bluefin) : null;
      const nextEcho = latest.current.bell?.landedBest ? echoes[latest.current.needle?.echoes ?? 0] : undefined;
      const echoReady = !!nextEcho && distance(b,nextEcho) <= echoReach;
      const bait = baitAtReef(world.day);
      const nearBell = world.offshoreDepth === 3 && distance(b,grounds.bell.rise) <= soundingReach;
      const bellAudible = world.offshoreDepth === 3 && distance(b,grounds.bell.rise) < 170;
      if (bellAudible && !state.bellRang) cue('bell');
      state.bellRang = bellAudible;
      const pending = world.surveying ? soundingBuoys.find((_,i) => !world.readings?.includes(i)) : undefined;
      const upwind = windSign(world.day) > 0 ? 'left' : 'right';
      const h: typeof hud = {
        nearFragment: world.ferrySign?.strip === stripClean && !world.chase && !f
          ? world.ferrySign.arrow === 'afloat' && distance(b, arrowWater) <= castRange ? 'arrow'
            : !world.ferrySign.panel && distance(b, panelWater) <= castRange ? 'panel' : undefined
          : undefined,
        panelReel:world.panelLine?Math.round(world.panelLine.reel*100):-1,
        place: placeName(b.y, b.x),
        lampButton:world.lantern && world.raceMotor && nearLamp(b),
        lampLabel:world.lampRun && world.lampRun.leg<2 ? 'Reflectors · '+(world.lampRun.leg+1)+' / 2'+(world.lampRun.sighted?' · aligned':'') : '',
        coverPercent:Math.round((f?.skip?.clear??0)*100),
        atSlip:world.tideClockFitted && (world.poling || world.raceMotor) && atSlip(b),
        clockLabel:!world.lampRun && (world.raceMotor || (world.tideClockFitted && world.poling && atSlip(b))) && !inRace(b) ? (tideClock(world.raceSeconds).slack ? 'Slack water · ' : 'Slack in ')+tideClock(world.raceSeconds).countdown+' s' : '',
        feedStage:f?.shrimp ? shrimpStage(f.shrimp) : '',
        poleToggle: !!latest.current.flats?.pole && atMouth(b) && !onShelf(b),
        shoalSignal:signal,
        bowHint: turn ? turn.run && turn.aligned ? state.held ? 'Bow aligned · release the reel' : 'Line clear · stay slack' : turn.run || turn.warning
          ? 'Release · drag water '+(turn.side>0?'right →':'left ←') : 'Tuna circling · reel now' : '',
        echoReady,
        baitInRange: !!latest.current.needle?.baitReadings && (distance(b,bait) <= baitScanRange ||
          patches.some((p,i) => accessible(latest.current,p.region) && distance(b,schoolAt(i,world.time,world.day)) <= baitScanRange)),
        retrieveStage: f?.retrieve && f.phase === 'cast' ? wakeStage(f.retrieve) : '',
        nearBell,
        nearbySpar: world.surveying ? soundingBuoys.findIndex((buoy,i) =>
          !world.readings?.includes(i) && distance(b,buoy) <= soundingReach) : -1,
        jigReadout: f?.jig && f.phase === 'cast' ? Math.round(f.jig.depth*2)+'/'+f.jig.response+'/'+Math.round(f.jig.rest*8) : '',
        bankHint: world.lampRun ? world.lampRun.leg<2 ? world.lampRun.sighted ? 'Motor to the ring '+compass(b,lampRoute[world.lampRun.leg+1])
          : 'Turn '+compass(b,lampRoute[world.lampRun.leg+1])+' until both reflectors shine'
          : landingWater(b) && !castingWater(b) ? 'Back away from the boards for a skipping cast'
          : castingWater(b) ? 'Drag back from the skiff · release toward the minnows' : nearLamp(b) ? 'Leave passage here for Oyster Race' : 'Follow the lit reaches to the dock · retrace them to return'
          : world.lantern && world.raceMotor && nearLamp(b) ? 'Amber reflector · light the bow lantern'
          : world.raceMotor ? inRace(b) ? latest.current.trip?.bag.length ? 'Cast into the streaks again, or motor south to the twin stakes' : 'Tap the moving streaks to send a shrimp toward the shells'
          : atSlip(b) ? 'North for Oyster Race · raise motor here to return across the flats'
          : 'Motor north through the gap when the whitewater breaks'
          : world.tideClockFitted && world.poling && inPool(b) ? atSlip(b) ? 'Twin stakes · lower motor for Oyster Race' : 'Fish for permit here, or pole north to the twin stakes'
          : world.poling ? inPool(b) ? 'Tap one fish length ahead of its nose to cast a crab'
          : 'Swipe opposite your course · follow green water between the bars'
          : atMouth(b) ? latest.current.flats?.pole ? 'Striped stake · raise the motor to cross' : 'Shallow bars · dock a bluefin to earn a push pole'
          : huntHint || (b.y < kelpGate && b.x < 494 && world.offshoreDepth < 3 && b.y > kelpGate - 45 ? 'A float line closes the neck · tap Charter or Ferry to sail home'
          : b.y < kelpGate && b.x < 494 ? kelpCharted(latest.current) ? 'Drowned Quarry · the halibut holds in the deep hole' : 'Kelp Reach · land a wrasse, a pollack and a cod to chart the quarry'
          : !world.offshoreDepth && b.y < 120 ? 'Permit buoys · check the Captain’s Log at the pier'
          : world.offshoreDepth === 1 && b.y < grounds.gale.gate + 55 ? 'Gale Cut · bring two Sounding Bank fish to port'
          : world.offshoreDepth === 3 && !world.kelpOpen && b.y < kelpGate + 50 ? 'A float line closes the neck · Kelp Reach is in the Harbor Shop'
          : reef ? distance(b,bait)<16 ? 'Back off the bait to make a crossing cast'
            : distance(b,bait)>65 ? 'Sail closer to the flashing bait '+compass(b,bait) : 'Tap the gold diamond beyond the flashing bait'
          : ground === 'bell' && nextEcho ? echoReady ? 'Second echo · scan beneath the skiff' : 'Rising bottom · follow the sounder '+compass(b,nextEcho)
          : ground === 'bell' ? nearBell ? 'Deep ledge · lower a jig at the bell' : world.reefCharted ? 'Needle Reef '+compass(b,crest)+' · bell '+compass(b,grounds.bell.rise) : 'Bell buoy '+compass(b,grounds.bell.rise)
          : world.surveying && ground && (ground === 'gale' || ground === 'sounding') ? pending ? pending.name+' · sounding buoy '+compass(b,pending) : 'Both readings logged · Old Harbor '+compass(b,berth)
          : world.offshoreDepth === 2 && b.y < grounds.bell.gate+55 ? 'Uncharted ledge · check the Captain’s Log'
          : ground ? distance(b, grounds[ground].rise) <= 110 ? 'Cast ' + upwind + ' of the foam · drift through the fish'
            : grounds[ground].name + ' · feeding fish ' + compass(b, grounds[ground].rise) : ''),
        near: nearDock(b),
        nearSalvage: !world.waterDay.hauled && distance(b, flotsamSites[world.waterDay.site]) <= salvageReach,
        nearEvent: event.school >= 0 && distance(b, schoolAt(event.school, world.time, world.day)) <= castRange,
        nearDeep: nearBaitWater(b),
        leadShark: !!world.chase && baitTrail(world.chase).casting,
        nearRibbon: world.ribbonAvailable && distance(b, westReef) <= castRange,
        ribbonBeat: f?.ribbon === 'lead' && f.phase === 'fight' ? ribbonBeat(f.time) : null,
        nearReeds: world.estuaryOpen && distance(b, reedRise) <= castRange + 24,
        inRange: patches.some(
          (school, i) => (school.region !== 'estuary' || world.estuaryOpen) &&
            distance(b, schoolAt(i, world.time, world.day)) <= castRange,
        ),
        runInRange:
          world.runSeconds !== null &&
          distance(b, mackerelRunAt(world.runSeconds)) <= castRange,
        wreckInRange: world.wreckAvailable && distance(b, wreck.shadow) <= castRange,
        wreckBeat: f?.wreckGrouper && f.phase === 'fight' ? wreckBeat(f.time) : null,
        hint: world.time < state.noticeUntil ? state.notice : '',
        phase: f?.phase,
        tension: Math.round((f?.tension ?? 0) * 100),
        meters: Math.round((f?.distance ?? 0) * 18),
        surge: f?.phase === 'fight' && (pull(f).warning || pull(f).surge),
        canHook: !!f && f.age >= flightTime,
        arrow: compass(b, berth),
      };
      setHud((prev) =>
        Object.keys(h).every(
          (k) => prev[k as keyof typeof h] === h[k as keyof typeof h],
        )
          ? prev
          : h,
      );
    }
  }
  const input: SeaInput = {
    skip(draw) {
      if(world.fight || world.paused || world.mooring || world.lampRun?.leg!==2) return;
      if((latest.current.trip?.bag.length??0)>=capacity(latest.current,locker)) { notice('Hold full · return to the pier'); return; }
      const t=voyage(),next=commit(s=>castSkip(ready(s),t.id,world.boat,draw,locker));
      if(!next.trip?.fight?.skip) return;
      clearInput();
      world.boat.vx=world.boat.vy=0;
      world.boat.heading=Math.atan2(-draw.y,-draw.x);
      world.fight={...next.trip.fight};
      state.lastHUD=-1;state.noticeUntil=0;
      cue('cast');
    },
    stroke(dx,dy) {
      if (!world.poling || world.fight || world.paused || world.mooring) return;
      pushStroke(world.boat,dx,dy);
      state.dirty = true;
    },
    down() {
      state.pressFight = world.fight?.id;
    },
    move(x, y) {
      if(world.fight?.skip && world.fight.phase==='fight' && world.fight.skip.clear<1 && !world.paused) {
        state.stick={x,y}; return;
      }
      if (world.fight?.bluefin && world.fight.phase==='fight' && !world.paused) {
        state.stick={x,y:0};
        return;
      }
      if (
        world.fight ||
        state.pressFight !== undefined ||
        world.paused ||
        world.mooring
      )
        return;
      if (!latest.current.trip) voyage();
      if (!latest.current.hasSteered)
        commit((s) => ({ ...s, hasSteered: true }));
      state.stick = { x, y };
    },
    end() {
      state.stick = zero;
    },
    tap(p) {
      if (world.paused || world.mooring) return;
      if (world.fight || state.pressFight !== undefined) {
        if (world.fight?.id === state.pressFight) strike();
        return;
      }
      if(world.panelLine)return;
      const sign=world.ferrySign;
      if(sign?.mounted && nearDock(world.boat) && distance(p,signPath)<22){
        cue('knock');
        // The ferry post: ride out to any water already opened. With nowhere to go yet, the sign just turns.
        if(ferryStops(latest.current, world.boat).length && !world.lampRun && !world.chase && !world.poling && !world.raceMotor){
          openFerry();
          return;
        }
        const next=commit(swivelSign);
        notice((next.ferrySign?.reverse?'RETURN FERRY · Single fare 5¢':'OLD HARBOR → LAMPLIGHT LANDING')+' · the ferry runs once the Outer Banks open',3);
        return;
      }
      if(sign?.strip===stripClean && !world.chase) {
        const piece=sign.arrow==='afloat' && distance(p,arrowWater)<=22?'arrow':!sign.panel && distance(p,panelWater)<=23?'panel':undefined;
        if(piece){
          if(distance(world.boat,piece==='arrow'?arrowWater:panelWater)>castRange){notice('Sail closer to the blue enamel');return;}
          voyage();
          if(!canRecover(latest.current,piece,world.boat))return;
          if(piece==='arrow'){commit(s=>recoverFragment(s,'arrow',world.boat));cue('land');notice('Blue arrowhead recovered · saved in the shed tray',4);}
          else {
            clearInput();world.boat.vx=world.boat.vy=0;
            world.panelLine={age:0,reel:0,cast:p};state.lastHUD=-1;cue('cast');
          }
          return;
        }
      }
      if(world.bellSite && nearDock(world.boat) && distance(p,harborMounts[world.bellSite])<23) {
        world.harborRingAt=world.time;
        cue('bell');
        const first=!world.ferrySign, busy=first?undefined:bellBusy(latest.current);
        commit(first?startSign:callBuyer);
        notice(first?'Blue enamel fell from the rafters · examine it at the shed':busy?'The harbor bell rings · '+busy.toLowerCase():'The harbor bell rings · a buyer is on the way with an order for the stall',first||!busy?5:2.5);
        return;
      }
      const site=buildingIds.find(b=>{const h=harborSites[b];return Math.abs(p.x-h.x)<h.w/2 && p.y<=h.y+4 && p.y>=h.y-h.h;});
      if(site) {
        const save=latest.current, w=works[site], built=builtLevel(save,site);
        const stage=['ruins','patched','repaired','restored'][built];
        if(!boardOpen(save)) { notice(w.name+' · '+stage+' · deliver an order at the stall to start rebuilding',4); return; }
        if(!nextTier(save,site)) { notice(w.name+' · fully restored · '+w.tiers[2].perk,3); return; }
        const ready=readyWorks(save,renownLevel(save.board?.renown??0)).includes(site);
        if(regionAt(world.boat.y, world.boat.x)==='pier' && !world.lampRun && !world.chase) { cue('knock'); openDock(site); return; }
        notice(w.name+' · '+stage+(ready?' · ready to rebuild · sail back into Old Harbor':' · sail back into Old Harbor to see the works'),3);
        return;
      }
      if(world.lampRun) {
        notice(world.lampRun.leg===2 && castingWater(world.boat) ? 'Start on your skiff, drag away from the opening, then release' : 'Drag the water to steer through the reach');
        return;
      }
      if (world.poling || world.raceMotor) {
        const race=world.raceMotor, wet=race ? inRace : inPool;
        if (race && !inRace(world.boat)) { notice('Motor through the gap into the basin first'); return; }
        if (!race && !inPool(world.boat)) { notice('Pole along the green channel to reach the feeding pool'); return; }
        if (!race && world.time < (world.permitReturnsAt ?? 0)) { notice('Let the sand settle · watch for the tail to return'); return; }
        if (!wet(p) || distance(world.boat,p)>castRange) { notice(race ? 'Move within casting range of the foam streaks' : 'Cast onto the sandy bottom inside the pool'); return; }
        if ((latest.current.trip?.bag.length ?? 0)>=capacity(latest.current,locker)) { notice('Hold full · return to the pier'); return; }
        const t=voyage();
        const next=commit(s=>race ? castShrimp(ready(s),t.id,world.boat,p,locker) : castPermit(ready(s),t.id,world.boat,p,world.time,locker));
        if (next.trip?.fight) {
          clearInput();
          world.boat.vx = world.boat.vy = 0;
          world.boat.heading = Math.atan2(p.y-world.boat.y,p.x-world.boat.x);
          state.regrip=false;
          world.fight = {...next.trip.fight};
          state.lastHUD = -1;
          state.noticeUntil = 0;
          cue('cast');
        }
        return;
      }
      const positions = patches.map((_, i) => schoolAt(i, world.time, world.day));
      const chase = world.chase;
      if (chase && !baitTrail(chase).casting) {
        notice('Watch the sardine for a turning shadow', 1); return;
      }
      const debris = flotsamSites[world.waterDay.site];
      if (!chase && !world.waterDay.hauled && distance(p, debris) <= 21) {
        if (distance(world.boat, debris) > salvageReach) { notice('Move closer to haul the wreckage'); return; }
        const t = voyage(), before = latest.current;
        const haul = salvageHaul(world.waterDay, before.salvage ?? emptySalvage());
        const next = commit((save) => haulFlotsam(save, t.id, world.boat));
        if (next === before) return;
        world.waterDay = todayAtSea(next);
        cue('land');
        notice(haul === 'chest' ? 'Treasure chest aboard · open at the pier' : junk[haul].name + ' aboard · sell at the pier', 5);
        return;
      }
      const wreckIndex = world.wreckAvailable ? positions.push(wreck.shadow) - 1 : -1;
      const runIndex = positions.length;
      if (world.runSeconds !== null)
        positions.push(mackerelRunAt(world.runSeconds));
      const index = positions.reduce(
        (best, q, i) =>
          distance(q, p) < distance(positions[best], p) ? i : best,
        0,
      );
      const drift = world.estuaryOpen && world.boat.y > estuaryGate && inDriftWater(p);
      const bank = groundAt(world.boat.y);
      const reef = world.reefCharted && onReef(world.boat);
      const tuna = world.channelCharted && onChannel(world.boat);
      if (world.surveying) {
        const spar = soundingBuoys.findIndex((b,i) => !world.readings?.includes(i) && distance(b,p) <= 26);
        if (spar >= 0) {
          if (distance(world.boat,soundingBuoys[spar]) <= soundingReach) readSpar(spar);
          else notice('Sail alongside '+soundingBuoys[spar].name);
          return;
        }
      }
      if (bank === 'bell' && !reef && !tuna) {
        if (distance(world.boat,grounds.bell.rise) <= soundingReach && distance(p,grounds.bell.rise) <= 35) dropJig();
        else notice('Sail alongside the bell buoy');
        return;
      }
      if (bank && !reef && !tuna && distance(p, grounds[bank].rise) > 74) { notice('Sail to the breaking foam'); return; }
      const ribbon = world.ribbonAvailable && inRibbonWater(p);
      if (ribbon && world.spookedPass === ribbonPass(world.ribbonSeconds).pass) {
        notice('Ribbon dived · watch for the next pass'); return;
      }
      const target = chase || drift || ribbon || bank ? p : positions[index];
      if (drift && !wetDriftLanding(target)) {
        notice('Aim for open water beside the reeds');
        return;
      }
      if (patches[index]?.region === 'estuary' && !world.estuaryOpen) return;
      if (!bank && !chase && !ribbon && !drift && distance(target, p) > (index === runIndex || index === wreckIndex ? 35 : 27)) return;
      if (distance(world.boat, target) > castRange) {
        notice('Move closer');
        return;
      }
      if (
        !ribbon && (latest.current.trip?.bag.length ?? 0) >=
        capacity(latest.current, locker)
      ) {
        notice('Hold full · return to the pier');
        return;
      }
      const t = voyage();
      const next = commit((s) =>
        tuna ? castBluefin(ready(s),t.id,world.boat,target,world.time-(world.timeAtDiscovery??0),locker)
          : reef ? castReef(ready(s),t.id,world.boat,target,locker)
          : bank ? castBankDrift(ready(s), t.id, world.boat, target, locker)
          : chase ? castAtBait(s, t.id, chase.baitId, world.boat, chase.elapsed, target, locker)
          : ribbon ? castRibbon(ready(s), t.id, world.boat, world.ribbonSeconds, target) : drift
          ? castDrift(ready(s), t.id, world.boat, target, locker)
          : index === wreckIndex
          ? castWreck(ready(s), t.id, world.boat, locker)
          : index === runIndex && world.runSeconds !== null
          ? castMackerelRun(
              ready(s),
              t.id,
              world.boat,
              world.runSeconds,
              locker,
            )
          : castSchool(ready(s), t.id, world.boat, index, target, locker),
      );
      if (!next.trip?.fight) { if (reef) notice('Cast into open water past the bait'); return; }
      state.regrip = false;
      world.chase = null;
      world.spookedPass = next.trip.spookedPass;
      clearInput();
      world.boat.vx = 0;
      world.boat.vy = 0;
      world.boat.heading = Math.atan2(
        target.y - world.boat.y,
        target.x - world.boat.x,
      );
      world.fight = { ...next.trip.fight };
      world.lastDrift = undefined;
      state.noticeUntil = 0;
      state.lastHUD = -1;
      cue('cast');
    },
  };
  const f = world.fight,
    load = s.trip?.bag.length ?? 0,
    reveal = s.trip?.reveal;
  const banner = typeof reveal === 'object' && reveal ? reveal : null;
  const diving = hud.wreckBeat === 'dive';
  const tailUp = hud.ribbonBeat === 'first' || hud.ribbonBeat === 'tail' || hud.ribbonBeat === 'second';
  const bluefinRun = f?.bluefin && bowRun(f.time,f.bluefin);
  const reelLabel = bluefinRun && (bluefinRun.warning || bluefinRun.run) ? held ? 'Release the reel' : 'Keep the reel released'
    : tailUp ? held ? 'Lift your thumb' : 'Keep the line slack' : diving
    ? held ? 'Lift your thumb' : 'Let it dive'
    : held ? 'Reeling · release to ease' : 'Hold to reel';
  let fightHint = hud.surge ? 'Ease off · strong pull' : hud.meters + ' m to the skiff';
  if (f && hud.surge && fish[f.species].pattern === 'jet') fightHint = 'Jet burst · ease off';
  if (f && hud.surge && fish[f.species].pattern === 'leap') fightHint = 'Jumping · give it line';
  if (hud.wreckBeat === 'turn') fightHint = 'Turning to cover · ease off';
  if (diving) fightHint = held ? 'Diving! Release the reel' : 'Diving · keep the line slack';
  if (hud.wreckBeat === 'clear') fightHint = 'Clear of cover · reel now';
  if (hud.ribbonBeat) fightHint = {
    open: 'Ribbon is running · reel',
    turn: 'Rolling to jump · ease off',
    first: 'First jump · release',
    tail: 'Tail still up · keep line slack',
    second: 'Second jump · wait',
    glide: 'Tail under · reel now',
  }[hud.ribbonBeat];
  const active = s.surveys?.active;
  const tracked = active ? surveys[active] : undefined;
  const bag = s.trip?.bag;
  const baitId = s.baitwell?.sardine;
  const spareSardine = useMemo(() => baitId == null && bag
    ? s.stock.find((c) => c.id === banner?.fish.id && c.species === 'sardine' && c.reserved === null && bag.includes(c.id))
      ?? s.stock.find((c) => c.species === 'sardine' && c.reserved === null && bag.includes(c.id))
    : undefined, [baitId, bag, banner, s.stock]);
  const runAboard = useMemo(() =>
    bag?.reduce((count, id) => count + Number(s.stock.some((c) => c.id === id && c.headlandRun)), 0) ?? 0,
    [bag, s.stock],
  );
  const trackRun = world.runSeconds !== null && runOrderDay(s) === s.day;
  const buyerProgress = useMemo(() => banner && !banner.fish.ribbon && seaOrderQuotes(s).find((offer) =>
    offer.day === s.day && offer.terms.species.includes(banner.fish.species)), [s, banner]);
  const miss =
    reveal === 'baitWide' ? 'Cast missed · aim between the shadow and the sardine'
      : reveal === 'spooked' ? 'Ribbon scattered · lead the bait next pass'
      : reveal === 'wide' ? 'Wide cast · aim where the silver bait scatters'
      : reveal === 'ribbonLost' ? 'Ribbon slipped free · watch the tail next time'
      : reveal === 'snagged'
      ? 'Snagged in the wreck · ease off at the turn'
      : reveal === 'lost'
      ? 'Line snapped'
      : reveal === 'early'
        ? 'Too soon · wait for the dip'
        : reveal === 'missed'
          ? 'The fish slipped away'
          : '';
  const hint =
    hud.hint ||
    miss ||
    hud.bankHint ||
    (world.chase ? hud.leadShark ? 'Tap the wake between shark and sardine'
      : world.chase.follows && world.chase.elapsed >= 10.75 ? 'The shark is taking the bait' : 'Watch for a shadow to turn' : '') ||
    (!s.hasSteered
      ? 'Drag to steer'
      : hud.nearSalvage ? 'Tap the floating wreckage to haul it'
      : hud.nearRibbon ? 'Ribbon · cast ahead into the scattered bait'
      : load >= capacity(s, locker)
        ? hud.near ? 'Hold full · tap Dock' : 'Hold full · pier ' + hud.arrow
        : !world.estuaryOpen && world.boat.y >= estuaryGate - 70
          ? 'Lantern passage closed · check your chart'
        : hud.place === 'Reed Channel'
          ? hud.nearReeds ? (fallingTide(s.day)
            ? 'Tap below the splashes · float drifts ↑'
            : 'Tap above the splashes · float drifts ↓')
            : hud.inRange ? 'Tap the reed school to cast' : fallingTide(s.day)
            ? 'Falling tide · fish the narrows' : 'Rising tide · follow the reeds south'
        : hud.nearEvent ? seaEvents[world.waterDay.event].name + ' · tap the flashing school'
        : hud.wreckInRange
          ? 'Tap the shadow beside the wreck'
        : hud.runInRange
          ? 'Tap the silver mackerel school'
          : hud.inRange
            ? 'Tap a school to cast'
            : baitId != null ? 'Bait drop · deep school ' + compass(world.boat, deepSchool)
            : load
              ? hud.near ? '' : 'Pier ' + hud.arrow
              : hud.place === 'Headland Current'
                ? 'Current flows south ↓'
                : hud.near ? 'Drag to steer' : '');
  const area=world.lampRun ? landingWater(world.boat) && world.lampRun.leg===2 ? 'Lamplight Pilings' : 'Lantern Reach' : world.raceMotor ? inRace(world.boat) ? 'Oyster Race' : 'Oyster Gap' : world.poling ? world.flatsCharted && inPool(world.boat) ? 'Glassback Flats' : 'Glassback Bars' : world.channelCharted && onChannel(world.boat) ? 'Longfin Channel' : world.reefCharted && onReef(world.boat) ? 'Needle Reef' : hud.place;
  const [arriving,setArriving]=useState(true);
  useEffect(()=>{
    setArriving(true);
    const timer=setTimeout(()=>setArriving(false),2300);
    return ()=>clearTimeout(timer);
  },[area]);
  const pinned=s.trackedLead?.day===s.day ? s.trackedLead.id : undefined;
  const daily=harborSightings(s);
  const leadId=pinned??daily.reports[s.day===1?1:0];
  const report=sightings[leadId];
  const leadText=!pinned && active && tracked ? tracked.steps[s.surveys?.counts[active]??0]?.clue??'Survey complete · file at the pier'
    : !pinned && trackRun ? (runAboard>=runOrder.quantity?'Pair aboard · return for the bonus':'Fishmonger · '+runAboard+' / '+runOrder.quantity+' run mackerel')
    : report.title+' '+compass(world.boat,report.point);
  // Harbor buildings whose next level the skipper could fund at the pier get a flag on the map.
  const worksFlags = boardOpen(s) ? readyWorks(s, renownLevel(s.board?.renown ?? 0)).join(',') : '';
  const totalCaught = useMemo(() => Object.values(s.log).reduce((n, entry) => n + entry.count, 0), [s.log]);
  function currentLesson(): Lesson | undefined {
    if (world.panelLine) return 'pullPanel';
    if (f) {
      if (!f.first || f.jig || f.retrieve || f.shrimp || f.crab || f.bluefin || f.skip) return;
      return f.phase === 'fight' ? 'reel' : 'float';
    }
    if (hud.nearFragment) return hud.nearFragment;
    if (!totalCaught && !s.hasSteered) return 'steer';
    if (load && load === totalCaught) return 'home';
    if (hud.nearSalvage) return 'salvage';
    if (!totalCaught && !world.chase && !hud.bankHint) return hud.inRange ? 'cast' : 'find';
  }
  const lesson = currentLesson();
  const advice = lesson === 'float' && f?.phase === 'bite' ? 'There! The bobber dipped. Tap Set hook now.'
    : lesson ? lessons[lesson] : f ? (hud.phase === 'fight' ? fightHint : 'Watch your line and the tackle controls below.')
    : hint || 'Check the chart for a fishing ground, or follow the lead at the top of your screen.';
  return (
    <View style={{ flex: 1 }}>
      <BayScene world={world} gear={s.gear} tune={s.tune} harbor={s.harbor} trimmings={s.trimmings} ready={worksFlags} motion={motion} locker={locker} advance={advance} input={input} />
      {!f && !paused && !world.mooring && (
        <View style={{ position: 'absolute', left: 8, top: insets.top + 8 }}>
          <ChartButton compact onPress={() => { freeze(); showChart(true); }} />
          {ferryButton && (
            <Pressable accessibilityRole="button" accessibilityLabel={charterOnly ? 'Kelp Reach charter' : ferryAway ? 'Ferry: ride home to Old Harbor or to other opened water' : 'Ferry: ride out to opened water'} onPress={openFerry}
              style={{ marginTop: 6, minHeight: 44, minWidth: 44, paddingHorizontal: 8, borderRadius: 14, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: C.teal }}>{charterOnly ? 'Charter' : 'Ferry'}</Text>
            </Pressable>
          )}
        </View>
      )}
      <View pointerEvents="none" style={{position:'absolute',right:8,top:insets.top+12}}>
        <Text style={styles.hold}>{load}/{capacity(s,locker)} hold{baitId!=null?' · bait':''}</Text>
      </View>
      <View pointerEvents="box-none" style={[styles.top, { top: insets.top + 10 }]}>
        <View pointerEvents="none" style={{ alignItems: 'center', gap: 5 }}>
        <View style={[styles.title,!arriving && {paddingHorizontal:10,paddingVertical:3}]}>
          {arriving && <Text style={styles.flourish}>∿</Text>}
          <Text style={[styles.name,!arriving && {fontSize:15}]}>{area}</Text>
          {arriving && <Text style={styles.flourish}>∿</Text>}
        </View>
        {world.lampRun ? <Text testID="lamp-bearing" style={styles.hold}>{hud.lampLabel || (landingWater(world.boat) ? 'Ferry landing · skip under the boards' : 'Charted reach · bow lantern lit')}</Text> : hud.clockLabel ? <Text testID="tide-clock" style={styles.hold}>{hud.clockLabel}</Text> : world.raceMotor ? <Text style={styles.hold}>{fallingTide(world.day)?'Ebb · shrimp drift east →':'Flood · shrimp drift west ←'}</Text> : world.poling ? <Text style={styles.hold}>{fallingTide(world.day)?'Ebb · northern cut':'Flood · southern cut'} · push pole</Text> : world.channelCharted && onChannel(world.boat) ? <Text style={styles.hold}>
          {fallingTide(world.channelTide) ? 'Falling tide · eastern entrance' : 'Rising tide · western entrance'}
        </Text> : world.reefCharted && onReef(world.boat) ? <Text style={styles.hold}>
          {fallingTide(world.day) ? 'Falling tide · bait on the east face' : 'Rising tide · bait on the west face'}
        </Text> : groundAt(world.boat.y) && regionAt(world.boat.y, world.boat.x) !== 'kelp' && <Text style={styles.hold}>Outer Banks · {hud.place === grounds.bell.name ? 'Sheltered ledge' : hud.place === grounds.gale.name ? 'Heavy swell' : 'Light swell'} · wind {windSign(world.day) > 0 ? '→' : '←'}</Text>}
        {hud.place === 'Reed Channel' && (
          <Text style={styles.hold}>Lantern Estuary · {fallingTide(s.day) ? 'Falling tide ↑' : 'Rising tide ↓'}</Text>
        )}
        {!f && !world.mooring && !world.panelLine && <Text testID="tracked-lead" numberOfLines={2}
          style={[styles.hold,{maxWidth:238,textAlign:'center'}]}>{leadText}</Text>}
        </View>
        {!f && !world.panelLine && !paused && !world.mooring && <>
          {hud.lampButton && <Button onPress={lightPassage}>{world.lampRun?'Leave lantern passage':'Light bow lantern'}</Button>}
          {hud.atSlip && <Button onPress={changeRaceMotor}>{world.raceMotor?'Raise motor for flats':'Lower motor for race'}</Button>}
          {hud.poleToggle && <Button onPress={changePole}>{world.poling ? 'Lower motor' : 'Raise motor'}</Button>}
          {hud.echoReady && <Button onPress={pingEcho}>Scan bottom</Button>}
          {(hud.baitInRange || hud.shoalSignal) && !world.chase && <Button onPress={scanBait}>Read baitfish</Button>}
          {hud.nearbySpar >= 0 && <Button onPress={() => readSpar(hud.nearbySpar)}>{'Read '+soundingBuoys[hud.nearbySpar].name}</Button>}
          {hud.nearBell && <Button onPress={dropJig}>Drop jig</Button>}
          {!!s.bell?.landedBest && hud.inRange && !world.chase && <Button onPress={() => {
            voyage();
            const species = scanSchool(latest.current,world.boat,world.time,locker);
            if (species) { cue('cast'); notice('Sounder · '+fish[species].name,5); }
          }}>Scan school</Button>}
          {spareSardine && !world.chase && <Button onPress={() => {
            const next = commit((save) => keepLiveBait(save, spareSardine.id));
            if (next.baitwell?.sardine === spareSardine.id) notice('Baitwell filled · sail to the deep school in Harbor Mouth', 5);
          }}>{banner?.fish.id === spareSardine.id ? 'Keep as live bait' : 'Keep sardine as live bait'}</Button>}
          {baitId != null && hud.nearDeep && load < capacity(s, locker) && !world.chase &&
            <Button onPress={releaseSardine}>Drop bait</Button>}
        </>}
      </View>
      <View
        pointerEvents="box-none"
        style={[styles.bottom, { bottom: Math.max(17, insets.bottom + 8) }]}
      >
        {!paused && !chart && !world.mooring && !banner?.best && <FishermanGuide lesson={lesson} advice={advice} notes={s.guide}/>}
        {banner && (
          <CatchReveal key={banner.fish.id} landing={banner} log={s.log} motion={motion}
            dismiss={() => commit(save => save.trip?.reveal === banner ? ready(save) : save)}>
              {banner.fish.ribbon && <Text style={styles.note}>Recorded on your harbor plaque</Text>}
              {banner.fish.species === 'redDrum' && !s.pilings?.lantern && <Text style={styles.note}>Dock to fit the bow lantern</Text>}
              {banner.fish.species === 'permit' && !s.oyster?.clock && <Text style={styles.note}>Dock to earn the tide clock</Text>}
              {banner.fish.species === 'bluefin' && !s.flats?.pole && <Text style={styles.note}>Dock to earn the push pole</Text>}
              {banner.fish.species === 'tilefish' && !s.bell?.landedBest && <Text style={styles.note}>Dock to fit the depth sounder</Text>}
              {banner.fish.species === 'amberjack' && !s.needle?.baitReadings && <Text style={styles.note}>Dock to unlock baitfish readings</Text>}
              {banner.fish.ground && <Text style={styles.note}>Offshore catch · +{grounds[banner.fish.ground].premium} coins at the stall</Text>}
              {banner.fish.species === 'sardine' && <Text style={styles.note}>
                {baitId == null ? 'In the hold for sale or orders' : 'Baitwell full · kept in the hold'}
              </Text>}
              {banner.fish.headlandRun && <Text style={styles.note}>Headland run</Text>}
              {banner.observed && (
                <Text style={styles.note}>Survey observation recorded</Text>
              )}
              {buyerProgress && <Text style={styles.note}>
                {buyerProgress.terms.name} · {buyerProgress.ids.length} / {buyerProgress.terms.quantity}
              </Text>}
          </CatchReveal>
        )}
        {world.panelLine ? <View style={styles.tackle}>
          <View style={styles.row}><Text style={styles.status}>Enamel caught · {hud.panelReel<0?0:hud.panelReel}% aboard</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Retrieve empty line" style={styles.smallButton}
              onPress={()=>{world.panelLine=undefined;clearInput();state.lastHUD=-1;notice('The panel is still under the pier');}}><Text style={styles.link}>Line in</Text></Pressable>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Reel in panel" testID="panel-reel" style={styles.action}
            onPressIn={()=>{if(!world.paused){state.held=true;showHeld(true);}}} onPressOut={()=>{state.held=false;showHeld(false);}}>
            <Text style={styles.actionText}>{held?'Pulling the panel free':'Hold to reel in panel'}</Text>
          </Pressable>
        </View> : f ? (
          <View style={styles.tackle}>
            <View style={styles.row}>
              <Text testID={f.bluefin?'bluefin-fight-cue':undefined} style={styles.status}>
                {hud.phase === 'fight'
                  ? f.skip && f.skip.clear<1 ? 'Pull toward open water '+compass(f.skip.end,f.skip.from) : 'Fish on!'
                  : hud.phase === 'bite'
                    ? f.skip ? 'Line tick! Set the hook' : f.shrimp ? 'Line tight! Set the hook' : f.crab ? 'Line sliding! Set the hook' : f.bluefin ? 'Bluefin on! Set the hook' : f.retrieve ? 'Wake surging! Strike now' : f.jig ? 'Double knock! Set the hook' : 'The float dipped!'
                    : f.skip ? 'Watch the skips · strike on the line tick' : f.shrimp ? hud.feedStage==='flash' ? 'Copper flash · watch the line' : hud.feedStage==='release' ? 'Shrimp in the pocket · release now' : hud.feedStage==='feed' ? 'At the ridge · feed line now' : 'Let the shrimp drift to the ridge'
                    : f.crab ? 'Watch for the line to slide sideways' : f.bluefin ? 'Watch the wake overtake the lure' : f.retrieve ? hud.retrieveStage === 'closing' ? 'Wake closing · pause now' : hud.retrieveStage === 'following' ? 'A jack follows · keep winding' : 'Wind the lure through the bait'
                    : f.jig ? 'Bell buoy · vertical jig' : f.bank ? 'Watch the float cross the foam' : f.driftDay !== undefined ? 'Watch the float pass the reeds' : 'Watch the bobber'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retrieve line"
                onPress={lineIn}
                style={styles.smallButton}
              >
                <Text style={styles.link}>Line in</Text>
              </Pressable>
            </View>
            {f.phase==='fight' && f.skip && f.skip.clear<1 ? (
              <View pointerEvents="none" style={[styles.action,{backgroundColor:C.teal}]}>
                <Text style={styles.actionText}>Drag the water and hold · {hud.coverPercent}% clear</Text>
              </View>
            ) : f.phase === 'fight' ? (
              <ReelDial
                tension={hud.tension}
                wound={1 - hud.meters / 18}
                meters={hud.meters}
                held={held}
                alert={!!hud.surge || diving || tailUp}
                label={reelLabel}
                hint={hud.bowHint || (fightHint === hud.meters + ' m to the skiff'
                  ? hud.tension > 76 ? 'Line singing · ease off' : held ? 'Winding it in' : 'Hold to reel it in'
                  : fightHint)}
                motion={motion}
                onDown={() => { if (!world.paused) { state.held = true; showHeld(true); } }}
                onUp={() => { state.held = false; showHeld(false); }}
                onToggle={() => { if (!world.paused) { state.held = !state.held; showHeld(state.held); } }}
              />
            ) : f.shrimp && f.phase==='cast' ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Feed line" testID="feed-shrimp"
                onPressIn={()=>{if (!world.paused) { state.regrip=false; state.held=true; showHeld(true); }}}
                onPressOut={()=>{state.held=false;showHeld(false);}}
                style={[styles.action,{backgroundColor:hud.feedStage==='release' ? C.coral : C.teal}]}>
                <Text style={styles.actionText}>{state.regrip?'Hold to resume feeding':held?'Feeding line · lift to stop':'Hold to feed line'}</Text>
              </Pressable>
            ) : f.retrieve && f.phase === 'cast' ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Hold to retrieve lure" testID="reef-retrieve"
                onPressIn={() => { if (!world.paused) {state.regrip=false; state.held=true; showHeld(true);} }}
                onPressOut={() => {state.held=false; showHeld(false);}}
                style={[styles.action, {backgroundColor:hud.retrieveStage==='closing' ? C.coral : C.teal}]}>
                <Text style={styles.actionText}>{held ? 'Winding · release to pause' : state.regrip ? 'Hold to resume retrieve' : 'Hold to retrieve lure'}</Text>
              </Pressable>
            ) : f.jig && f.phase === 'cast' ? (
              <JigPanel jig={f.jig} lower={down => {state.held = down && !world.paused;}} lift={stroke => {
                if (world.paused || !f.jig || f.phase !== 'cast') return;
                f.jig = liftJig(f.jig,stroke);
                state.lastHUD = -1;
                if (f.jig.response === 'following') cue('cast');
              }}/>
            ) : (
              <Pressable
                testID="hook-control"
                accessibilityRole="button"
                accessibilityLabel="Set hook"
                disabled={!hud.canHook || paused}
                onPressIn={strike}
                onPress={strike}
                style={[
                  styles.action,
                  { backgroundColor: hud.phase === 'bite' ? C.coral : C.navy },
                ]}
              >
                <Icon name="hook" color="#fff5df" />
                <Text style={styles.actionText}>Set hook</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View pointerEvents="box-none" style={styles.helm}>
            {!!hint && (!lesson || hud.hint || miss || hud.bankHint || hud.nearEvent || load >= capacity(s, locker)) &&
              <Text pointerEvents="none" style={styles.hint}>{hint}</Text>}
            {hud.near && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dock"
                onPress={()=>openDock()}
                style={styles.dock}
              >
                <Icon name="boat" color="#fff5df" />
                <Text style={styles.actionText}>Dock</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
      {chart && <CoastalChart s={s} boat={world.boat} sighting={pinned} onClose={() => {
        showChart(false);
        world.paused = AppState.currentState === 'background' || AppState.currentState === 'inactive';
        setPaused(world.paused);
      }} />}
      {ferry && (
        <View style={styles.scrim}>
          <View style={[styles.pauseCard, { gap: 9, width: '84%', maxWidth: 330 }]} accessibilityViewIsModal>
            <Text style={styles.cardTitle}>{charterOnly ? 'Kelp Reach charter' : ferryAway ? 'Return ferry' : 'Ferry post'}</Text>
            <Text style={styles.note}>{charterOnly ? (ferryAway ? 'The charter takes you home to the pier. Free with the map pack.' : 'The charter boat runs you up to Kelp Reach and back. Free with the map pack.')
              : (ferryAway ? 'Ride home to the pier, or on to other far water you have opened.' : 'Ride out to the far water you have opened.') + ' Single fare ' + ferryFare + ' coins · you have ' + s.coins + '.'}</Text>
            {ferryStops(s, world.boat).map((t) => {
              const fare = fareFor(s, t.id, world.boat);
              return <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={'Ferry to ' + t.name + ', ' + (fare ? fare + ' coins' : 'free')}
                disabled={s.coins < fare} onPress={() => takeFerry(t.id)}
                style={[styles.action, { backgroundColor: C.teal }, s.coins < fare && { opacity: 0.45 }]}>
                <Text style={styles.actionText}>{t.name + (fare ? '' : ' · free')}</Text>
              </Pressable>;
            })}
            {ferryStops(s, world.boat).some((t) => s.coins < fareFor(s, t.id, world.boat)) && <Text style={styles.note}>Sell some fish to pay the fare.</Text>}
            <Pressable accessibilityRole="button" accessibilityLabel={ferryAway ? 'Stay here' : 'Stay at the pier'} onPress={closeFerry} style={styles.action}>
              <Text style={styles.actionText}>{ferryAway ? 'Stay here' : 'Stay at the pier'}</Text>
            </Pressable>
          </View>
        </View>
      )}
      {paused && !chart && !ferry && (
        <View style={styles.scrim}>
          <View style={styles.pauseCard}>
            <Text style={styles.cardTitle}>Back on board</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Resume sailing"
              style={styles.action}
              onPress={() => {
                world.paused = false;
                setPaused(false);
              }}
            >
              <Text style={styles.actionText}>Resume sailing</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  top: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 5,
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 17,
    paddingVertical: 5,
    borderRadius: 28,
    backgroundColor: '#fff6e3f5',
  },
  name: { ...serif, fontSize: 24, fontWeight: 'bold', fontStyle: 'italic' },
  flourish: { color: '#389aa4', fontSize: 22, fontWeight: 'bold' },
  hold: {
    overflow: 'hidden',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
    fontSize: 11,
    color: '#fff9df',
    fontWeight: '700',
    backgroundColor: '#184956b8',
  },
  bottom: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
    gap: 8,
  },
  helm: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexDirection: 'row',
  },
  hint: {
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: '#fff7e5ed',
    color: C.ink,
    fontWeight: '700',
    fontSize: 13,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  dock: {
    minHeight: 45,
    backgroundColor: C.navy,
    borderRadius: 16,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  action: {
    minHeight: 45,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    backgroundColor: C.navy,
  },
  actionText: { color: '#fff5df', fontWeight: '800', fontSize: 16 },
  tackle: {
    width: '89%',
    maxWidth: 345,
    backgroundColor: '#fff6e7f4',
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderRadius: 18,
    gap: 5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  status: { color: C.ink, fontWeight: '700', fontSize: 13 },
  smallButton: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  link: { color: C.teal, fontWeight: '800', fontSize: 13 },
  track: {
    height: 8,
    borderRadius: 5,
    backgroundColor: '#d5d9bd',
    overflow: 'hidden',
  },
  cardTitle: { ...serif, fontWeight: 'bold', fontSize: 19 },
  note: { color: C.muted, fontSize: 12 },
  scrim: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#163c465a',
  },
  pauseCard: {
    padding: 20,
    gap: 15,
    borderRadius: 18,
    backgroundColor: C.paper,
  },
});
