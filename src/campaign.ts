import {
  capacity,
  fish,
  fightLevel,
  gearLevel,
  price,
  recipes,
  regions,
  specialists,
  tuning,
  upgrades,
  waters,
  type Fish,
  type Gear,
  type Recipe,
  type Region,
  type Tunable,
} from './catalog.ts';
import { buyerFor, buyers, type BuyerId, chestContents, emptySalvage, flotsamSites, mix, rollWaterDay, salvageHaul, salvageReach, scrapValue,
  seaEvents, specialBite, type WaterDay, type Salvage } from './seaFinds.ts';
import { newFight, type Fight } from './fight.ts';
import { grounds, groundAt, type Ground } from './offshore.ts';
import { newJig, recordBounty, soundingBuoys, soundingReach } from './bell.ts';
import { baitAtReef, echoes, echoReach, newRetrieve, onReef, reefSpecies } from './needle.ts';
import { castingWater, inBeam, lampRoute, nearLamp, readSkip, reflectorPair, type Passage } from './pilings.ts';
import { atSlip, inRace, newShrimp } from './oyster.ts';
import { canExpose, type FerrySign } from './ferrySign.ts';
import { atMouth, crabCast, inPool, onShelf, permitSpecies } from './flats.ts';
import { canPing, meeting, onChannel, shoalAt, tunaPass, tunaSpecies, type ShoalTrack } from './longfin.ts';
import { baitTrail, chaseEnds, nearBaitWater, type BaitChase } from './baitwell.ts';
import { inRibbonWater, jumpsSeen, readRibbonCast, ribbonPass } from './ribbon.ts';
import { chooseSightings, type SightingId, type DailySightings } from './sightings.ts';
import { recordSurvey, type SurveyBook } from './surveys.ts';
import { refreshBoard } from './board.ts';
import { chandleryBonus, marketRate, smokehouseIncome } from './harbor.ts';
import { topUpCost } from './market.ts';
import { inSeason, seasonRate, tallySeason } from './seasons.ts';
import { readWater, aimAt, schools, type Landing } from './casting.ts';
import {
  berth,
  banks,
  castRange,
  estuaryGate,
  fallingTide,
  wetDriftLanding,
  placeName,
  reedSchool,
  distance,
  mackerelRunAt,
  nearDock,
  patches,
  poseOf,
  schoolAt,
  regionAt,
  wreck,
  type Pose,
} from './bay.ts';
export interface Catch {
  /** Far Banks voyage premium in coins. */
  premium?: number;
  ground?: Ground;
  ribbon?: true;
  wreckGrouper?: true;
  headlandRun?: true;
  runTrip?: number;
  id: number;
  species: Fish;
  kg: number;
  reserved: number | null;
}
export interface Order {
  id: number;
  recipe: Recipe;
  /** Called by ringing the harbor bell: an extra order that is not replaced once delivered. */
  bell?: true;
}
export interface RecordEntry {
  wreckBest?: number;
  wreckDay?: number;
  firstDay: number;
  firstKg: number;
  best: number;
  count: number;
}
export interface Trip {
  raceSeconds?:number;
  lampRun?:Passage;
  raceMotor?: true;
  poling?: true;
  channelTide?: number;
  chase?: BaitChase | null;
  baitUsed?: true;
  ribbonSeconds?: number;
  spookedPass?: number;
  salvaged?: true;
  runSeconds?: number;
  pose?: Pose;
  id: number;
  region: Region;
  bag: number[];
  casts: number;
  fight: Fight | null;
  reveal:
    | { fish: Catch; best: boolean; previousBest?: number; observed?: boolean }
    | 'lost'
    | 'snagged'
    | 'early'
    | 'missed'
    | 'drifted'
    | 'spooked' | 'wide' | 'ribbonLost' | 'baitWide'
    | null;
}
export interface GuideNotes { seen?: string[]; quiet?: boolean }
export interface Save {
  board?: import('./board.ts').Board;
  voyage?: import('./voyage.ts').Voyage | null;
  season?: import('./seasons.ts').SeasonBook;
  trophies?: Partial<Record<Fish, number>>;
  farBanks?: import('./voyage.ts').FarBanks;
  harbor?: Partial<Record<import('./harbor.ts').Building, number>>;
  /** Cosmetic pennants and harbor decorations. */
  trimmings?: import('./trimmings.ts').Trimmings;
  /** Upgrade levels past the first for the motor, reel, cooler and offshore rod. */
  tune?: import('./catalog.ts').Tune;
  guide?: GuideNotes;
  ferrySign?:FerrySign;
  shed?:import('./shed.ts').Shed;
  pilings?:{lantern:true;charted?:true};
  oyster?: { clock:true; charted?:true; best?:number; bountyDay?:number; orderDay?:number };
  flats?: { pole: true; charted?: true };
  longfin?: { charted?: true; track?: ShoalTrack };
  needle?: { echoes: number; baitReadings?: true };
  bell?: { galeReturned?: true; surveying?: true; readings?: number[]; charted?: true; landedBest?: number; lastBountyDay?: number };
  captain?: { permit?: true; coveReturn?: true; baitShark?: true; eventOrders?: number; bankLanded?: number };
  baitwell?: { sardine: number | null; drops: number };
  ribbon?: { spooked?: true; led?: true; jumps?: number; best?: number; landedDay?: number; count?: number };
  returnOrder?: { day: number; buyer: BuyerId } | null;
  waterDay?: WaterDay;
  salvage?: Salvage;
  chalkboard?: DailySightings;
  trackedLead?: { day:number; id:SightingId };
  lastLanding?: number[];
  deliveredRunPair?: true;
  visitedZones?: ReturnType<typeof placeName>[];
  nextMackerelRunDay?: number;
  fishmonger?: { day: number; filled: boolean };
  surveys?: SurveyBook;
  hasSteered?: boolean;
  hasMetCurrent?: boolean;
  version: 1;
  serial: number;
  seed: number;
  day: number;
  coins: number;
  gear: Gear[];
  stock: Catch[];
  orders: Order[];
  /** The day the harbor bell last called a buyer. */
  bellCall?: number;
  log: Partial<Record<Fish, RecordEntry>>;
  visits: Record<Region, number[]>;
  trip: Trip | null;
  last: Region;
  delivered: number;
  milestone: boolean;
  sound: boolean;
  haptics: boolean;
  /** Effects, ambience and music volumes from 0 to 1; missing means the defaults. */
  volume?: import('./feedback.ts').Volumes;
  /** Coin pack transaction IDs already credited, newest last. */
  credited?: string[];
  /** Mirrors the Kelp Reach map pack entitlement (or the web preview), which opens its waters. */
  mapPack?: boolean;
}
export function fresh(seed = Math.random() * 4294967296): Save {
  const s: Save = {
    version: 1,
    serial: 1,
    seed: seed >>> 0,
    day: 1,
    coins: 0,
    gear: [],
    stock: [],
    visitedZones: ['Old Harbor'],
    orders: [{ id: 1, recipe: 'market' }],
    log: {},
    visits: { pier: [0, 0, 0], mouth: [0, 0, 0], cove: [0, 0, 0], estuary: [0, 0, 0], banks: [0, 0, 0], kelp: [0, 0, 0] },
    trip: null,
    last: 'pier',
    delivered: 0,
    milestone: false,
    sound: true,
    haptics: true,
  };
  return { ...s, chalkboard: harborSightings(s), waterDay: todayAtSea(s) };
}
export function todayAtSea(s: Save): WaterDay {
  return s.waterDay?.day === s.day ? s.waterDay : rollWaterDay(s.day, s.seed, s.gear.includes('motor'), s.waterDay?.event);
}
export function seaOrderQuotes(s: Save) {
  const water = todayAtSea(s), buyer = buyerFor(water);
  const offers = [];
  if (s.returnOrder?.day === s.day - 1) offers.push(s.returnOrder);
  if (buyer && !water.orderFilled) offers.push({ day: s.day, buyer });
  return offers.map((offer) => {
    const terms = buyers[offer.buyer];
    // Use the least valuable eligible stock first so the player can sell better specimens separately.
    const ids = s.stock.filter((c) => c.reserved === null && terms.species.includes(c.species))
      .sort((a, b) => catchPrice(a) - catchPrice(b) || a.id - b.id)
      .slice(0, terms.quantity).map((c) => c.id);
    return { ...offer, terms, ids };
  });
}
export function deliverSeaOrder(s: Save, day: number, buyer: BuyerId): Save {
  if (s.trip) return s;
  const quote = seaOrderQuotes(s).find((o) => o.day === day && o.buyer === buyer);
  if (!quote || quote.ids.length !== quote.terms.quantity) return s;
  return { ...s, coins: s.coins + quote.terms.payout, stock: s.stock.filter((c) => !quote.ids.includes(c.id)),
    captain: { ...s.captain, eventOrders: eventDeliveries(s) + 1 },
    ...(day === s.day ? { waterDay: { ...todayAtSea(s), orderFilled: true } } : { returnOrder: null }) };
}
export function haulFlotsam(s: Save, id: number, boat: Pose): Save {
  const t = s.trip, day = todayAtSea(s);
  if (!t || t.id !== id || t.fight || day.hauled || !(distance(boat, flotsamSites[day.site]) <= salvageReach)) return s;
  const inv = s.salvage ?? emptySalvage();
  const haul = salvageHaul(day, inv);
  const serial = s.serial + 1;
  const salvage = haul === 'chest'
    ? { ...inv, chests: [...inv.chests, chestContents(day, serial)], dryHauls: 0 }
    : { ...inv, junk: { ...inv.junk, [haul]: (inv.junk[haul] ?? 0) + 1 }, dryHauls: inv.dryHauls + 1 };
  return { ...s, serial, salvage, waterDay: { ...day, hauled: true },
    trip: { ...t, pose: poseOf(boat), region: regionAt(boat.y, boat.x), salvaged: true } };
}
export function openChest(s: Save, id: number): Save {
  const inv = s.salvage, chest = inv?.chests.find((item) => item.id === id);
  if (!inv || !chest || s.trip) return s;
  const duplicate = inv.relics.includes(chest.relic);
  return { ...s, coins: s.coins + chest.coins + (duplicate ? 10 : 0),
    salvage: { ...inv, chests: inv.chests.filter((item) => item.id !== id),
      relics: duplicate ? inv.relics : [...inv.relics, chest.relic] } };
}
export function sellJunk(s: Save): Save {
  if (s.trip || !s.salvage) return s;
  const value = scrapValue(s.salvage, chandleryBonus(s));
  return value ? { ...s, coins: s.coins + value, salvage: { ...s.salvage, junk: {} } } : s;
}
export function accessible(s: Save, r: Region) {
  if (r === 'banks') return offshoreDepth(s) > 0;
  if (r === 'kelp') return kelpOpen(s);
  if (r === 'estuary') return !!s.surveys?.filed.includes('silver') && deliveredPair(s);
  const required = waters[r].prerequisite;
  return !required || s.gear.includes(required);
}
/** Kelp Reach opens with the map pack alone. Before Bell Buoy Drop is charted, the free Kelp charter is the way in. */
export const kelpOpen = (s: Save) => !!s.mapPack;
/** One wrasse, one pollack and one cod chart the Drowned Quarry, where the halibut then rises. */
export const kelpCharted = (s: Save) => !!(s.log.wrasse && s.log.pollack && s.log.cod);
export const deliveredPair = (s: Save) => !!(s.deliveredRunPair || s.fishmonger?.filled);
const eventDeliveries = (s: Save) => s.captain?.eventOrders ??
  Number(deliveredPair(s)) + Number(!!s.waterDay?.orderFilled);
export function captainStamps(s: Save) {
  const feats = [
    { name: 'Land a blue shark on live bait', done: !!s.captain?.baitShark },
    { name: 'Catch common squid and arrow squid', done: !!(s.log.squid && s.log.arrowSquid) },
    { name: 'File the Reed Channel survey', done: !!s.surveys?.filed.includes('reeds') },
    { name: 'Weigh and release Ribbon', done: !!s.ribbon?.count },
  ];
  const navigation = !!s.captain?.coveReturn;
  const orders = s.delivered + eventDeliveries(s);
  const seamanship = feats.filter((f) => f.done).length;
  return { navigation, feats, seamanship, orders, ready: navigation && seamanship >= 2 && orders >= 3 };
}
export function issuePermit(s: Save): Save {
  if (s.trip || s.captain?.permit || !captainStamps(s).ready) return s;
  return { ...s, captain: { ...s.captain, permit: true } };
}
export function offshoreDepth(s: Save) {
  if (!s.captain?.permit || !s.gear.includes('motor')) return 0;
  if ((s.captain.bankLanded ?? 0) < 2) return 1;
  return s.bell?.charted ? 3 : 2;
}
export function startSoundings(s: Save): Save {
  if (s.trip || offshoreDepth(s) !== 2 || !s.bell?.galeReturned || s.bell.surveying) return s;
  return { ...s, bell: { ...s.bell, surveying: true } };
}
export function takeSounding(s: Save, id: number, p: Pose, index: number): Save {
  const buoy = soundingBuoys[index];
  if (!buoy || s.trip?.id !== id || s.trip.fight || !s.bell?.surveying || offshoreDepth(s) !== 2 ||
      s.bell.readings?.includes(index) || !(distance(buoy, p) <= soundingReach)) return s;
  const next = savePose(s, id, p);
  return { ...next, bell: { ...s.bell, readings: [...(s.bell.readings ?? []), index] } };
}
export function jigAtBell(s: Save, id: number, p: Pose, locker = false): Save {
  if (s.trip?.id !== id || offshoreDepth(s) !== 3 || !(distance(p, grounds.bell.rise) <= soundingReach)) return s;
  const located = savePose(s, id, p);
  const next = beginCast(located, id, 2, locker, 'jig');
  if (next === located || !next.trip?.fight) return s;
  return { ...next, trip: { ...next.trip, fight: { ...next.trip.fight, jig: newJig(s.day), target: { ...grounds.bell.rise } } } };
}
export const reefCharted = (s: Save) => (s.needle?.echoes ?? 0) >= echoes.length;
export function pingShoal(s: Save, id: number, boat: Pose, seconds: number): Save {
  if (!s.needle?.baitReadings || s.longfin?.charted || s.trip?.id!==id || s.trip.fight || s.trip.chase) return s;
  if (!s.longfin?.track && (!onReef(boat) || seconds!==0)) return s;
  const track = s.longfin?.track ?? {day:s.day,seconds:0,marks:[]};
  if (!canPing(track,boat,seconds)) return s;
  const mark = {...shoalAt(track.day,seconds),at:seconds};
  const marks = track.marks.length<2 ? [...track.marks,mark] : track.marks;
  return { ...savePose(s,id,boat), longfin:{track:{...track,marks,fix:mark,seconds}} };
}
export function meetShoal(s: Save,id: number,boat: Pose,seconds: number): Save {
  const track=s.longfin?.track;
  if (!s.needle?.baitReadings || s.longfin?.charted || !track || s.trip?.id!==id || s.trip.fight || s.trip.chase) return s;
  const event=meeting(track,boat,seconds);
  if (!event) return s;
  const located=savePose(s,id,boat);
  return { ...located,
    ...(event==='discover' && located.trip ? {trip:{...located.trip,channelTide:track.day}} : {}),
    longfin:{track:{...track,seconds,intercepted:true}, ...(event==='discover'?{charted:true}:{})} };
}
export function togglePole(s: Save, id: number, boat: Pose): Save {
  if (!s.flats?.pole || s.trip?.id !== id || s.trip.fight || s.trip.chase || !atMouth(boat) || onShelf(boat)) return s;
  const next = savePose(s,id,boat);
  return { ...next, trip: { ...next.trip!, poling: s.trip.poling ? undefined : true } };
}
export function chartFlats(s: Save, id: number, boat: Pose): Save {
  if (!s.flats?.pole || s.flats.charted || s.trip?.id !== id || !s.trip.poling || !inPool(boat)) return s;
  return { ...savePose(s,id,boat), flats: { pole:true, charted:true } };
}
export function switchRaceMotor(s: Save,id:number,boat:Pose):Save {
  const t=s.trip;
  if (!s.oyster?.clock || !s.flats?.charted || !s.gear.includes('motor') || t?.id!==id ||
      t.fight || t.chase || !(t.poling || t.raceMotor) || !atSlip(boat)) return s;
  const next=savePose(s,id,boat);
  return {...next,trip:{...next.trip!,raceMotor:t.poling?true:undefined,poling:t.raceMotor?true:undefined}};
}
export function chartRace(s:Save,id:number,boat:Pose):Save {
  if (!s.oyster?.clock || s.oyster.charted || s.trip?.id!==id || !s.trip.raceMotor || !inRace(boat)) return s;
  return {...savePose(s,id,boat),oyster:{...s.oyster,charted:true}};
}
export function toggleLantern(s:Save,id:number,boat:Pose):Save {
  const t=s.trip;
  if (!s.pilings?.lantern || !s.oyster?.charted || t?.id!==id || !t.raceMotor || t.fight || t.chase || !nearLamp(boat)) return s;
  const next=savePose(s,id,boat);
  return {...next,trip:{...next.trip!,lampRun:t.lampRun?undefined:{leg:s.pilings.charted?2:0,sighted:false}}};
}
export function savePassage(s:Save,id:number,boat:Pose,run:Passage):Save {
  const before=s.trip?.lampRun;
  if (!s.pilings?.lantern || s.trip?.id!==id || !before || before.leg===2 || s.trip.fight) return s;
  if(run.leg===before.leg) {
    if(before.sighted || !run.sighted || !reflectorPair(before.leg).every(p=>inBeam(boat,p))) return s;
  } else if(run.leg!==before.leg+1 || !before.sighted || run.sighted || distance(boat,lampRoute[run.leg])>10) return s;
  const next=savePose(s,id,boat);
  return {...next,pilings:run.leg===2?{lantern:true,charted:true}:s.pilings,trip:{...next.trip!,lampRun:{...run}}};
}
export function castSkip(s:Save,id:number,boat:Pose,draw:Landing,locker=false):Save {
  if (!s.pilings?.charted || s.trip?.id!==id || s.trip.lampRun?.leg!==2 || !castingWater(boat) ||
      !Number.isFinite(draw.x+draw.y) || Math.hypot(draw.x,draw.y)<9) return s;
  const located=savePose(s,id,boat), next=beginCast(located,id,1,locker,'skip');
  if (next===located || !next.trip?.fight) return s;
  const skip=readSkip(boat,draw,s.day),f=next.trip.fight;
  const kg=skip.opening===1 ? 10+(f.kg-3)*12/19 : 3+(f.kg-3)*12/19;
  return {...next,trip:{...next.trip,fight:{...f,kg:Math.round(kg*100)/100,skip,target:skip.end}}};
}
export function castShrimp(s:Save,id:number,boat:Pose,target:Landing,locker=false):Save {
  if (!s.oyster?.charted || s.trip?.id!==id || !s.trip.raceMotor || !inRace(boat) || !inRace(target) ||
      !(distance(boat,target)<=castRange)) return s;
  const located=savePose(s,id,boat), next=beginCast(located,id,1,locker,'shrimp');
  if (next===located || !next.trip?.fight) return s;
  return {...next,trip:{...next.trip,fight:{...next.trip.fight,target:{...target},shrimp:newShrimp(s.day,target)}}};
}
export const drumPairBonus=45, drumRecordBounty=50;
export function drumPair(s:Save) {
  return s.stock.filter(c=>c.species==='redDrum' && c.reserved===null).slice(0,2);
}
export function deliverDrumPair(s:Save):Save {
  if (s.trip || !s.oyster?.charted || s.oyster.orderDay===s.day) return s;
  const pair=drumPair(s);
  if (pair.length<2) return s;
  const next=sell(s,pair.map(c=>c.id));
  return {...next,coins:next.coins+drumPairBonus,delivered:s.delivered+1,oyster:{...s.oyster,orderDay:s.day}};
}
export function castPermit(s: Save, id: number, boat: Pose, target: Landing, seconds: number, locker=false): Save {
  if (!s.flats?.charted || s.trip?.id !== id || !s.trip.poling || !inPool(boat) ||
      !inPool(target) || !Number.isFinite(seconds) || !(distance(boat,target)<=castRange)) return s;
  const located = savePose(s,id,boat);
  const next = beginCast(located,id,1,locker,'flats');
  if (next === located || !next.trip?.fight) return s;
  return { ...next, trip: { ...next.trip, fight: { ...next.trip.fight, target:{...target}, crab:crabCast(s.day,seconds,target) } } };
}
export function castBluefin(s: Save,id: number,boat: Pose,landing: Landing,seconds: number,locker=false): Save {
  if (!s.longfin?.charted || s.trip?.id!==id || !onChannel(boat) || !Number.isFinite(seconds) || seconds<0 ||
      !(distance(boat,landing)<=castRange) || distance(boat,landing)<6) return s;
  const shore=banks(landing.y);
  if (landing.x<=shore.left || landing.x>=shore.right) return s;
  const day=s.trip.channelTide ?? s.day;
  const pass=tunaPass(day,seconds);
  const located=savePose(s,id,boat), next=beginCast(located,id,1,locker,'tuna');
  if (next===located || !next.trip?.fight) return s;
  const led=pass.casting && distance(landing,pass.lead)<=13;
  const base=Math.atan2(landing.y-boat.y,landing.x-boat.x);
  return {...next,trip:{...next.trip,fight:{...next.trip.fight,target:{...landing},bluefin:{led,passTime:seconds,day,base,yaw:0}}}};
}
export function scanEcho(s: Save, id: number, boat: Pose): Save {
  const count = s.needle?.echoes ?? 0, target = echoes[count];
  if (!target || !s.bell?.landedBest || offshoreDepth(s) < 3 || s.trip?.id !== id || s.trip.fight || s.trip.chase ||
      !(distance(boat,target) <= echoReach)) return s;
  return { ...savePose(s,id,boat), needle: { ...s.needle, echoes: count+1 } };
}
export function castReef(s: Save, id: number, boat: Pose, landing: Landing, locker = false): Save {
  if (!reefCharted(s) || !onReef(boat) || offshoreDepth(s) < 3 || s.trip?.id !== id ||
      !(distance(boat,landing) <= castRange) || groundAt(landing.y) !== 'bell') return s;
  const shore = banks(landing.y);
  if (landing.x < shore.left+2 || landing.x > shore.right-2) return s;
  const located = savePose(s,id,boat);
  const next = beginCast(located,id,1,locker,'reef');
  if (next === located || !next.trip?.fight) return s;
  return { ...next, trip: { ...next.trip, fight: { ...next.trip.fight, target: { ...landing },
    retrieve: newRetrieve(boat,landing,baitAtReef(s.day)) } } };
}
function nearestSchool(s: Save, p: Pose, time: number, range: number) {
  const options = patches.map((_, i) => ({ i, pos: schoolAt(i, time, s.day) }))
    .filter(({i,pos}) => accessible(s, patches[i].region) && distance(pos,p) <= range)
    .sort((a,b) => distance(p,a.pos) - distance(p,b.pos));
  return options[0];
}
// Preview the encounter roll with a free hold, without consuming a cast or advancing the save.
function schoolEcho(s: Save, i: number, pos: Landing, locker: boolean) {
  if (!s.trip) return;
  const preview = { ...s, trip: { ...s.trip, bag: [], reveal: null } };
  return castSchool(preview, s.trip.id, { ...pos, heading: 0 }, i, pos, locker).trip?.fight?.species;
}
export function scanSchool(s: Save, p: Pose, time: number, locker = false) {
  if (!s.bell?.landedBest || !s.trip || s.trip.fight || s.trip.chase) return;
  const school = nearestSchool(s,p,time,castRange);
  return school && schoolEcho(s,school.i,school.pos,locker);
}
export const baitScanRange = 175;
export function readBaitfish(s: Save, p: Pose, time: number) {
  if (!s.needle?.baitReadings || !s.trip || s.trip.fight || s.trip.chase) return;
  if (reefCharted(s) && distance(p,baitAtReef(s.day)) <= baitScanRange)
    return { label: 'Predators feeding', point: baitAtReef(s.day) };
  const school = nearestSchool(s,p,time,baitScanRange);
  if (!school) return;
  const species = schoolEcho(s,school.i,school.pos,false);
  if (!species) return;
  const predator = ['bass','grouper','bonito','trout','blueShark','thresher','swordfish'].includes(species);
  return { label: predator ? 'Predators feeding' : 'Bait gathering', point: school.pos };
}
export function catchPrice(c: Catch) {
  return price(c.species, c.kg) + (c.ground ? grounds[c.ground].premium : 0) + (c.premium ?? 0);
}
/** What the stall pays for a fish today, after the rebuilt market's markup. */
export const salePrice = (s: Save, c: Catch) =>
  Math.round(catchPrice(c) * marketRate(s) * (inSeason(s.day, c.species) ? seasonRate : 1));
export function enterBay(s: Save): Save {
  if (!s.pilings?.lantern && (s.oyster?.best || (s.log.redDrum?.count??0)>s.stock.filter(c=>c.species==='redDrum' && s.trip?.bag.includes(c.id)).length))
    s={...s,pilings:{lantern:true}};
  if (!s.oyster?.clock && s.log.permit) {
    const aboard=s.stock.filter(c=>c.species===permitSpecies && s.trip?.bag.includes(c.id)).length;
    if (s.log.permit.count>aboard) s={...s,oyster:{clock:true}};
  }
  if (!s.flats?.pole && s.log.bluefin) {
    const aboard = s.stock.filter(c => c.species === tunaSpecies && s.trip?.bag.includes(c.id)).length;
    if (s.log.bluefin.count > aboard) s = { ...s, flats: { pole:true } };
  }
  if (!s.bell?.galeReturned && s.stock.some(c => c.ground === 'gale' && !s.trip?.bag.includes(c.id)))
    s = { ...s, bell: { ...s.bell, galeReturned: true } };
  // Recover a saved delivery receipt before rolling over yesterday's water report.
  if (s.captain?.eventOrders === undefined && eventDeliveries(s) > 0)
    s = { ...s, captain: { ...s.captain, eventOrders: eventDeliveries(s) } };
  if (s.waterDay?.day !== s.day) s = { ...s, waterDay: todayAtSea(s) };
  if (s.chalkboard?.day !== s.day) s = { ...s, chalkboard: harborSightings(s) };
  if (!s.trip) s = refreshBoard(s);
  if (!s.visitedZones) {
    const visited = new Set<ReturnType<typeof placeName>>(['Old Harbor']);
    // Recover identifiable fishing spots and the last known boat position.
    for (const school of patches) {
      if (s.visits[school.region]?.[school.spot]) visited.add(placeName(school.y, school.x));
    }
    if (s.trip?.pose) visited.add(placeName(s.trip.pose.y, s.trip.pose.x));
    if (deliveredPair(s)) visited.add('Harbor Mouth');
    s = { ...s, visitedZones: [...visited] };
  }
  if (!s.visits.estuary || (s.fishmonger?.filled && !s.deliveredRunPair)) {
    s = { ...s, visits: { ...s.visits, estuary: s.visits.estuary ?? [0, 0, 0] },
      ...(deliveredPair(s) ? { deliveredRunPair: true } : {}) };
  }
  if (!s.visits.banks) s = { ...s, visits: { ...s.visits, banks: [0, 0, 0] } };
  if (!s.trip && !s.captain?.coveReturn && s.visitedZones?.includes('Sheltered Cove'))
    s = { ...s, captain: { ...s.captain, coveReturn: true } };
  if (!s.trip || s.trip.pose) return s;
  // The old close-up saved its float in screen coordinates. Resume the same
  // encounter beside the berth; caught stock and the original fish stay intact.
  const f = s.trip.fight;
  return {
    ...s,
    trip: {
      ...s.trip,
      pose: { ...berth },
      region: 'pier',
      fight: f ? { ...f, target: { x: berth.x + 46, y: berth.y - 49 } } : null,
    },
  };
}
export const runIsActive = (s: Save) => s.day >= (s.nextMackerelRunDay ?? 2);

export function harborSightings(s: Save): DailySightings {
  if (s.chalkboard?.day === s.day) return s.chalkboard;
  return chooseSightings(s.day, {
    run: runIsActive(s),
    wreck: s.log.grouper?.wreckDay !== s.day,
    cove: accessible(s, 'cove'),
    estuary: accessible(s, 'estuary'),
  });
}

export const runOrder = { quantity: 2, base: 28, bonus: 12 } as const;

// Leave the run day's order on the counter through the return to port.
export function runOrderDay(s: Save) {
  const day = runIsActive(s) ? s.day : s.fishmonger?.day;
  if (day === undefined || day < s.day - 1) return null;
  return s.fishmonger?.day === day && s.fishmonger.filled ? null : day;
}

export function runOrderQuote(s: Save) {
  const day = runOrderDay(s);
  if (day === null || s.trip) return null;
  const ids: number[] = [];
  const firstByTrip = new Map<number, number>();
  for (const c of s.stock) {
    if (!c.headlandRun || c.species !== 'mackerel' || c.reserved !== null) continue;
    if (ids.length < runOrder.quantity) ids.push(c.id);
    if (c.runTrip === undefined) continue;
    const first = firstByTrip.get(c.runTrip);
    if (first !== undefined)
      return { day, ids: [first, c.id], payout: runOrder.base + runOrder.bonus };
    firstByTrip.set(c.runTrip, c.id);
  }
  return { day, ids, payout: runOrder.base };
}

export function deliverRunOrder(s: Save, day: number): Save {
  const quote = runOrderQuote(s);
  if (!quote || quote.day !== day || quote.ids.length !== runOrder.quantity) return s;
  return {
    ...s,
    coins: s.coins + quote.payout,
    stock: s.stock.filter((c) => !quote.ids.includes(c.id)),
    fishmonger: { day, filled: true },
    captain: { ...s.captain, eventOrders: eventDeliveries(s) + 1 },
    deliveredRunPair: true,
  };
}

export function savePose(
  s: Save,
  id: number,
  p: Pose,
  runSeconds?: number,
): Save {
  if (s.trip?.id !== id) return s;
  if (p.y > estuaryGate && !accessible(s, 'estuary')) return s;
  // Kelp Reach lies beyond the Outer Banks but is its own water: the map pack opens it, not the offshore chapters.
  const ground = regionAt(p.y, p.x) === 'kelp' ? undefined : groundAt(p.y);
  if (ground && offshoreDepth(s) < grounds[ground].depth) return s;
  const zone = placeName(p.y, p.x);
  const visited = s.visitedZones ?? ['Old Harbor'];
  return {
    ...s,
    ...(!visited.includes(zone) ? { visitedZones: [...visited, zone] } : {}),
    trip: {
      ...s.trip,
      pose: poseOf(p),
      region: regionAt(p.y, p.x),
      ...(runSeconds !== undefined ? { runSeconds } : {}),
    },
  };
}
export function castMackerelRun(
  s: Save,
  id: number,
  boat: Pose,
  seconds: number,
  locker = false,
): Save {
  if (
    s.trip?.id !== id ||
    !runIsActive(s) ||
    !Number.isFinite(seconds) ||
    seconds < 0
  )
    return s;
  const { x, y } = mackerelRunAt(seconds);
  if (distance(boat, { x, y }) > castRange) return s;
  const located = savePose(s, id, boat, seconds);
  const next = beginCast(located, id, 1, locker, 'run');
  if (next === located || !next.trip?.fight) return s;
  return {
    ...next,
    trip: {
      ...next.trip,
      fight: { ...next.trip.fight, target: { x, y }, headlandRun: true },
    },
  };
}
export function castWreck(s: Save, id: number, boat: Pose, locker = false): Save {
  if (s.trip?.id !== id || s.log.grouper?.wreckDay === s.day ||
      !(distance(boat, wreck.shadow) <= castRange)) return s;
  const located = savePose(s, id, boat);
  const next = beginCast(located, id, 2, locker, 'wreck');
  return next === located ? s : next;
}
export function keepLiveBait(s: Save, fishId: number): Save {
  const t = s.trip;
  if (s.baitwell?.sardine != null || (t && (t.fight || t.chase || !t.bag.includes(fishId)))) return s;
  const sardine = s.stock.find((c) => c.id === fishId && c.species === 'sardine' && c.reserved === null);
  if (!sardine) return s;
  return { ...s, baitwell: { sardine: fishId, drops: s.baitwell?.drops ?? 0 },
    stock: s.stock.filter((c) => c.id !== fishId),
    trip: t ? { ...t, bag: t.bag.filter((id) => id !== fishId), reveal: null } : null };
}
export function dropBait(s: Save, tripId: number, baitId: number, boat: Pose, locker = false): Save {
  const t = s.trip, well = s.baitwell;
  if (!t || t.id !== tripId || t.fight || t.chase || !well || well.sardine !== baitId || !nearBaitWater(boat)
    || t.bag.length >= capacity(s, locker)) return s;
  const follows = well.drops === 0 || todayAtSea(s).event === 'sharks' || mix(s.seed ^ baitId) % 4 !== 0;
  return { ...s, baitwell: { sardine: null, drops: well.drops + 1 },
    trip: { ...t, pose: poseOf(boat), region: 'mouth', baitUsed: true, reveal: null,
      chase: { baitId, origin: { x: boat.x, y: boat.y }, elapsed: 0, follows } } };
}
export function advanceBait(s: Save, baitId: number, elapsed: number): Save {
  const t = s.trip, chase = t?.chase;
  if (!t || !chase || chase.baitId !== baitId || !Number.isFinite(elapsed) || elapsed <= chase.elapsed) return s;
  return { ...s, trip: { ...t, chase: elapsed >= chaseEnds(chase) ? null : { ...chase, elapsed } } };
}
export function castAtBait(s: Save, tripId: number, baitId: number, boat: Pose, elapsed: number, point: Landing, locker = false): Save {
  const chase = s.trip?.chase;
  if (!chase || s.trip?.id !== tripId || chase.baitId !== baitId || !Number.isFinite(elapsed) || elapsed < chase.elapsed
    || !(distance(boat, point) <= castRange)) return s;
  const trail = baitTrail(chase, elapsed);
  if (!trail.casting) return s;
  const located = savePose(s, tripId, boat);
  const next = beginCast(located, tripId, 2, locker, 'bait');
  if (next === located || !next.trip?.fight) return s;
  const hit = distance(point, trail.crossing) <= 15;
  return { ...next, trip: { ...next.trip, chase: null, fight: { ...next.trip.fight,
    target: { ...point }, biteAt: 1.45, baitApproach: { from: trail.shark, hit, angle: trail.angle } } } };
}
export function ribbonAvailable(s: Save) {
  return accessible(s, 'cove') && s.ribbon?.landedDay !== s.day;
}
export function castRibbon(s: Save, id: number, boat: Pose, seconds: number, point: Landing): Save {
  if (s.trip?.id !== id || !ribbonAvailable(s) || !Number.isFinite(seconds) || seconds < (s.trip.ribbonSeconds ?? 0)
    || !inRibbonWater(point) || !(distance(boat, point) <= castRange)
    || s.trip.spookedPass === ribbonPass(seconds).pass) return s;
  const next = beginCast(savePose(s, id, boat), id, 1, false, 'ribbon');
  if (!next.trip?.fight || next.trip.fight.id === s.trip.fight?.id) return s;
  const aim = readRibbonCast(seconds, point);
  return { ...next, ribbon: { ...s.ribbon, ...(aim === 'lead' ? { led: true } : aim === 'spook' ? { spooked: true } : {}) },
    trip: { ...next.trip, ribbonSeconds: seconds, ...(aim === 'spook' ? { spookedPass: ribbonPass(seconds).pass } : {}),
      fight: { ...next.trip.fight, ribbon: aim, target: { ...point } } } };
}
export function castSchool(
  s: Save,
  id: number,
  p: Pose,
  index: number,
  target: Landing,
  locker = false,
): Save {
  const school = patches[index];
  const marsh = school?.region === 'estuary';
  if (
    s.trip?.id !== id ||
    !school ||
    !accessible(s, school.region) ||
    distance(p, target) > castRange ||
    (marsh && p.y <= estuaryGate) ||
    distance(marsh ? reedSchool(s.day) : school, target) > 9
  )
    return s;
  const located: Save = {
    ...s,
    trip: { ...s.trip, region: school.region, pose: poseOf(p) },
  };
  const spot = marsh && fallingTide(s.day) ? 2 : school.spot;
  const next = beginCast(located, id, spot, locker, undefined, index);
  if (next === located || !next.trip?.fight) return s;
  return {
    ...next,
    trip: {
      ...next.trip,
      fight: { ...next.trip.fight, school: index, target: { ...target } },
    },
  };
}
export function retrieveLine(s: Save, id: number): Save {
  if (s.trip?.fight?.id !== id) return s;
  return { ...s, trip: { ...s.trip, fight: null } };
}
export function castDrift(s: Save, id: number, boat: Pose, landing: Landing, locker = false): Save {
  if (s.trip?.id !== id || !accessible(s, 'estuary') || boat.y <= estuaryGate ||
      !wetDriftLanding(landing) || !(distance(boat, landing) <= castRange)) return s;
  const located = savePose(s, id, boat);
  const next = cast(located, id, fallingTide(s.day) ? 2 : 0, locker);
  if (next === located || !next.trip?.fight) return s;
  return {
    ...next,
    trip: { ...next.trip, fight: { ...next.trip.fight, target: { ...landing }, driftDay: s.day, biteAt: undefined } },
  };
}
export function castBankDrift(s: Save, id: number, boat: Pose, point: Landing, locker = false): Save {
  const ground = groundAt(boat.y);
  if (!ground || ground === 'bell' || offshoreDepth(s) < grounds[ground].depth || s.trip?.id !== id ||
    groundAt(point.y) !== ground || !(distance(point, grounds[ground].rise) <= 74 && distance(boat, point) <= castRange)) return s;
  const located = savePose(s, id, boat);
  const next = beginCast(located, id, ground === 'gale' ? 1 : 0, locker);
  if (next === located || !next.trip?.fight) return s;
  return { ...next, trip: { ...next.trip, fight: { ...next.trip.fight,
    bank: { ground, day: s.day }, target: { ...point }, biteAt: undefined } } };
}
export function dockAtPier(s: Save, p: Pose): Save {
  if (!s.trip || s.trip.fight || !nearDock(p)) return s;
  return dock(s, s.trip.id);
}
export function depart(s: Save, region: Region): Save {
  if (s.trip || !regions.includes(region) || !accessible(s, region)) return s;
  const id = s.serial + 1;
  return {
    ...s,
    serial: id,
    last: region,
    trip: { id, region, bag: [], casts: 0, fight: null, reveal: null },
  };
}
export function cast(
  s: Save,
  tripId: number,
  aim: Landing | number,
  locker = false,
): Save {
  return s.trip?.region === 'banks' ? s : beginCast(s, tripId, aim, locker);
}
function beginCast(
  s: Save,
  tripId: number,
  aim: Landing | number,
  locker: boolean,
  encounter?: 'run' | 'wreck' | 'ribbon' | 'bait' | 'jig' | 'reef' | 'tuna' | 'flats' | 'shrimp' | 'skip',
  schoolIndex?: number,
): Save {
  const t = s.trip;
  if (
    !t ||
    !accessible(s, t.region) ||
    t.id !== tripId ||
    t.fight ||
    (t.chase && encounter !== 'bait') ||
    t.reveal ||
    (encounter !== 'ribbon' && t.bag.length >= capacity(s, locker))
  )
    return s;
  const point = typeof aim === 'number' ? schools(t.region)[aim] : aim;
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y))
    return s;
  const landing = aimAt(t.region, point.x, point.y);
  const { spot, distance } = readWater(t.region, landing);
  const seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  const first = (!encounter || encounter === 'run') && Object.keys(s.log).length === 0;
  const counts = [...(s.visits[t.region] ?? [0, 0, 0])],
    pool = waters[t.region].spots[spot];
  const event = seaEvents[todayAtSea(s).event];
  const atEvent = schoolIndex !== undefined && event.school === schoolIndex;
  const targets = atEvent ? event.fish : t.region === 'kelp' && !kelpCharted(s) ? [] : specialists[t.region][spot];
  const fitted = targets.some((id) => {
    const rig = fish[id].rig;
    return rig && s.gear.includes(rig);
  });
  const special = !encounter && !first && (atEvent || fitted || counts[spot] >= 2)
    ? specialBite(targets, s.gear, seed, atEvent)
    : undefined;
  const species =
    encounter === 'skip' ? 'snook' : encounter === 'shrimp' ? 'redDrum' : encounter === 'flats' ? permitSpecies : encounter === 'tuna' ? tunaSpecies : encounter === 'reef' ? reefSpecies : encounter === 'jig' ? 'tilefish' : encounter === 'bait' ? 'blueShark' : encounter === 'ribbon' ? 'thresher' : encounter === 'wreck' ? 'grouper' : (first && t.region !== 'estuary') || encounter === 'run' ? 'mackerel' : special ?? pool[counts[spot] % pool.length];
  if (!encounter) counts[spot]++;
  const [low, high] = encounter === 'wreck' ? [8, fish.grouper.kg[1]] : fish[species].kg,
    kg = Math.round((low + ((high - low) * seed) / 4294967296) * 100) / 100,
    id = s.serial + 1;
  const preferredRig = fish[species].rig;
  return {
    ...s,
    seed,
    serial: id,
    visits: { ...s.visits, [t.region]: counts },
    trip: {
      ...t,
      casts: t.casts + 1,
      fight: {
        ...newFight(id, spot, species, kg, first, fightLevel(gearLevel(s, 'reel'))),
        ...(preferredRig && s.gear.includes(preferredRig) ? { matchedRig: fightLevel(gearLevel(s, preferredRig)) || undefined } : {}),
        ...(s.salvage?.relics.includes('float') ? { glassFloat: true } : {}),
        ...(s.salvage?.relics.includes('spool') ? { boneSpool: true } : {}),
        ...(encounter === 'wreck' ? { wreckGrouper: true as const, target: { ...wreck.shadow } } : {}),
        landing,
        biteAt:
          (first ? 1.6 : 1.75) +
          (seed % 121) / 180 +
          Math.min(distance / 35, 2.2),
      },
    },
  };
}
export function checkpoint(s: Save, f: Fight): Save {
  const t = s.trip;
  if (!t?.fight || t.fight.id !== f.id || t.fight.age > f.age) return s;
  if (f.baitApproach && !f.baitApproach.hit && f.phase === 'missed')
    return { ...s, trip: { ...t, fight: null, reveal: 'baitWide' } };
  if (f.ribbon === 'lead' && jumpsSeen(f.time) > (s.ribbon?.jumps ?? 0))
    s = { ...s, ribbon: { ...s.ribbon, jumps: jumpsSeen(f.time) } };
  if (f.ribbon && (f.phase === 'missed' || f.phase === 'escaped')) {
    const reveal = f.phase === 'escaped' ? 'ribbonLost' : f.ribbon === 'spook' ? 'spooked' : f.ribbon === 'wide' ? 'wide' : 'missed';
    return { ...s, trip: { ...t, fight: null, reveal } };
  }
  if (f.phase === 'early' || f.phase === 'missed' || f.phase === 'drifted')
    return { ...s, trip: { ...t, fight: null, reveal: f.phase } };
  if (f.phase === 'escaped')
    return { ...s, trip: { ...t, fight: null, reveal: f.wreckGrouper ? 'snagged' : 'lost' } };
  if (f.phase !== 'landed') return { ...s, trip: { ...t, fight: { ...f } } };
  const c: Catch = {
      id: f.id,
      species: f.species,
      kg: f.kg,
      reserved: null,
      ...(f.bank ? { ground: f.bank.ground } : {}),
      ...(f.ribbon ? { ribbon: true as const } : {}),
      ...(f.headlandRun ? { headlandRun: true } : {}),
      ...(f.wreckGrouper ? { wreckGrouper: true } : {}),
    },
    old = s.log[c.species],
    best = !old || c.kg > old.best;
  const record = {
    ...old,
    ...(f.wreckGrouper ? { wreckBest: Math.max(old?.wreckBest ?? 0, c.kg), wreckDay: s.day } : {}),
    firstDay: old?.firstDay ?? s.day,
    firstKg: old?.firstKg ?? c.kg,
    best: Math.max(old?.best ?? 0, c.kg),
    count: (old?.count ?? 0) + 1,
  };
  const book = recordSurvey(s, c.species, f.school);
  const observed = book !== s.surveys;
  return {
    ...s,
    ...(s.ferrySign && canExpose(s.ferrySign,t.pose,f.target) ? {ferrySign:{...s.ferrySign,arrow:'afloat' as const}} : {}),
    ...(observed ? { surveys: book } : {}),
    ...(f.baitApproach?.hit && c.species === 'blueShark' ? { captain: { ...s.captain, baitShark: true } } : {}),
    ...(f.ribbon ? { ribbon: { ...s.ribbon, best: Math.max(s.ribbon?.best ?? 0, c.kg),
      count: (s.ribbon?.count ?? 0) + 1, landedDay: s.day } } : {}),
    stock: f.ribbon ? s.stock : [...s.stock, c],
    log: { ...s.log, [c.species]: record },
    trip: {
      ...t,
      bag: f.ribbon ? t.bag : [...t.bag, c.id],
      fight: null,
      reveal: { fish: c, best, ...(old && best ? { previousBest: old.best } : {}), ...(observed ? { observed: true } : {}) },
    },
  };
}
export function ready(s: Save): Save {
  return s.trip?.reveal ? { ...s, trip: { ...s.trip, reveal: null } } : s;
}
export function requirements(o: Order) {
  return Object.entries(recipes[o.recipe].fish) as [Fish, number][];
}
export function orderCount(s: Save, o: Order, k: Fish) {
  return s.stock.filter((c) => c.species === k && c.reserved === o.id).length;
}
export function canReserve(s: Save, o: Order, c: Catch) {
  return (
    c.reserved === null &&
    orderCount(s, o, c.species) < (recipes[o.recipe].fish[c.species] ?? 0)
  );
}
export function complete(s: Save, o: Order) {
  return requirements(o).every(([k, n]) => orderCount(s, o, k) >= n);
}
function nextRecipe(s: Save, others: Order[], rotation = s.day): Recipe {
  const used = others.map((o) => o.recipe);
  if (s.gear.includes('motor') && !s.milestone && !used.includes('coveTable'))
    return 'coveTable';
  const pool: Recipe[] = ['supper', 'grill', 'inn', 'special', 'market', 'pierPlate'];
  if (accessible(s, 'estuary')) pool.push('reedTrout');
  if (s.gear.includes('motor')) pool.push('bouillabaisse');
  const start = rotation + s.delivered;
  for (let i = 0; i < pool.length; i++) {
    const k = pool[(i + start) % pool.length];
    if (!used.includes(k)) return k;
  }
  return 'supper';
}
/** Why the harbor bell cannot call a buyer right now, or undefined if it can. */
export function bellBusy(s: Save): string | undefined {
  if (!s.shed?.site || !s.ferrySign) return 'The bell is not hung yet';
  if (s.orders.some((o) => o.bell)) return 'Your bell buyer is still waiting at the stall';
  if (s.bellCall === s.day) return 'The bell buyer comes again tomorrow';
  return undefined;
}
/** Ringing the restored harbor bell calls one extra buyer a day, with an order of their own. */
export function callBuyer(s: Save): Save {
  if (bellBusy(s)) return s;
  const id = s.serial + 1;
  return { ...s, serial: id, bellCall: s.day, orders: [...s.orders, { id, recipe: nextRecipe(s, [...s.orders, { id: 0, recipe: 'coveTable' }], s.day + 3), bell: true }] };
}
export function dock(s: Save, tripId: number): Save {
  const t = s.trip;
  if (!t || t.id !== tripId) return s;
  const worked = t.casts > 0 || !!t.salvaged || !!t.baitUsed;
  let next: Save = { ...s, day: s.day + Number(worked), lastLanding: [...t.bag], trip: null,
    coins: s.coins + (worked ? smokehouseIncome(s) : 0) };
  const cargo = s.stock.filter(c => t.bag.includes(c.id));
  if (!s.pilings?.lantern && cargo.some(c=>c.species==='redDrum')) next.pilings={lantern:true};
  if (!s.oyster?.clock && cargo.some(c=>c.species===permitSpecies)) next.oyster={clock:true};
  if (s.oyster?.charted) {
    const best=cargo.reduce((kg,c)=>c.species==='redDrum' ? Math.max(kg,c.kg) : kg,0);
    if (best>(s.oyster.best??0)) {
      next.oyster={...s.oyster,best};
      if (s.oyster.best) { next.coins+=drumRecordBounty; next.oyster.bountyDay=next.day; }
    }
  }
  if (!s.flats?.pole && cargo.some(c => c.species === tunaSpecies)) next.flats = { pole:true };
  if (s.needle && reefCharted(s) && !s.needle.baitReadings && cargo.some(c => c.species === reefSpecies))
    next.needle = { ...s.needle, baitReadings: true };
  const galeReturned = cargo.some(c => c.ground === 'gale');
  const charted = s.bell?.surveying && soundingBuoys.every((_,i) => s.bell?.readings?.includes(i));
  const best = cargo.reduce((kg,c) => c.species === 'tilefish' ? Math.max(kg,c.kg) : kg, 0);
  if (galeReturned || charted || best) {
    const previous = s.bell?.landedBest ?? 0;
    const bounty = previous > 0 && best > previous;
    next.bell = { ...s.bell, ...(galeReturned ? { galeReturned: true } : {}),
      ...(charted ? { charted: true } : {}), ...(best ? { landedBest: Math.max(previous,best) } : {}),
      ...(bounty ? { lastBountyDay: next.day } : {}) };
    if (bounty) next.coins += recordBounty;
  }
  const landed = s.stock.filter((c) => c.ground === 'sounding' && t.bag.includes(c.id)).length;
  const returned = s.visitedZones?.includes('Sheltered Cove') || t.region === 'cove';
  if (landed || (returned && !s.captain?.coveReturn)) {
    next.captain = { ...s.captain, ...(returned ? { coveReturn: true } : {}),
      ...(landed ? { bankLanded: (s.captain?.bankLanded ?? 0) + landed } : {}) };
  }
  if (worked) {
    const water = todayAtSea(s), buyer = buyerFor(water);
    next.returnOrder = buyer && !water.orderFilled ? { day: s.day, buyer } : null;
  }
  if (worked && runIsActive(s)) {
    next.nextMackerelRunDay = s.day + 3;
    next.fishmonger = s.fishmonger?.day === s.day ? s.fishmonger : { day: s.day, filled: false };
    // The saved bag also identifies fish aboard trips started before this order existed.
    next.stock = s.stock.map((c) =>
      c.headlandRun && t.bag.includes(c.id) ? { ...c, runTrip: t.id } : c,
    );
  }
  if (worked && next.day % 3 === 0) {
    const orders = [...next.orders];
    for (const [i, o] of orders.entries()) {
      if (
        o.recipe === 'coveTable' ||
        (o.recipe === 'market' && s.delivered === 0) ||
        s.stock.some((c) => c.reserved === o.id)
      )
        continue;
      orders[i] = { id: ++next.serial, recipe: nextRecipe(next, orders, next.day / 3 + i) };
    }
    next = { ...next, orders };
  }
  next = { ...next, chalkboard: harborSightings(next), waterDay: todayAtSea(next) };
  if (worked) next = tallySeason(s, cargo, next);
  return worked || !s.board ? refreshBoard(next) : next;
}
export function sell(s: Save, ids: readonly number[]): Save {
  if (s.trip) return s;
  const sold = s.stock.filter((c) => c.reserved === null && ids.includes(c.id));
  if (!sold.length) return s;
  return {
    ...s,
    stock: s.stock.filter((c) => !sold.includes(c)),
    coins: s.coins + sold.reduce((n, c) => n + salePrice(s, c), 0),
  };
}
export function reserve(
  s: Save,
  orderId: number,
  ids: readonly number[],
): Save {
  const o = s.orders.find((o) => o.id === orderId);
  if (!o || s.trip) return s;
  let next = s;
  for (const id of ids) {
    const c = next.stock.find((c) => c.id === id);
    if (c && canReserve(next, o, c))
      next = {
        ...next,
        stock: next.stock.map((v) =>
          v.id === id ? { ...v, reserved: orderId } : v,
        ),
      };
  }
  return next;
}
export function release(s: Save, id: number, orderId: number): Save {
  if (s.trip || !s.stock.some((c) => c.id === id && c.reserved === orderId))
    return s;
  return {
    ...s,
    stock: s.stock.map((c) => (c.id === id ? { ...c, reserved: null } : c)),
  };
}
export function deliver(s: Save, id: number): Save {
  const o = s.orders.find((o) => o.id === id);
  if (s.trip || !o || !complete(s, o)) return s;
  const next = {
    ...s,
    serial: s.serial + 1,
    coins: s.coins + recipes[o.recipe].payout,
    stock: s.stock.filter((c) => c.reserved !== id),
    delivered: s.delivered + 1,
    milestone: s.milestone || o.recipe === 'coveTable',
  };
  const others = s.orders.filter((v) => v.id !== id);
  // The bell buyer leaves once served; regular orders are replaced by the next one.
  if (o.bell) return { ...next, orders: others };
  return {
    ...next,
    orders: s.orders.map((v) =>
      v.id !== id ? v : { id: next.serial, recipe: nextRecipe(next, others) },
    ),
  };
}
/** The story step a part waits for, or undefined once it can be bought. Owned parts are never locked. */
export function gearLock(s: Save, key: Gear): string | undefined {
  if (s.gear.includes(key)) return undefined;
  if (key === 'leader' && !s.captain?.baitShark) return 'Land a blue shark on live bait';
  if (key === 'offshore' && !s.captain?.permit) return 'Earn the Offshore Permit';
  return undefined;
}
export function buy(s: Save, key: Gear): Save {
  if (s.trip || s.gear.includes(key) || gearLock(s, key) || s.coins < upgrades[key].cost) return s;
  const next: Save = {
    ...s,
    gear: [...s.gear, key],
    coins: s.coins - upgrades[key].cost,
  };
  if (key === 'ice')
    return {
      ...next,
      serial: s.serial + 1,
      orders: [
        ...s.orders,
        { id: s.serial + 1, recipe: nextRecipe(next, s.orders) },
      ],
    };
  if (key === 'motor') {
    const slot = s.orders.findIndex(
      (o) => !s.stock.some((c) => c.reserved === o.id),
    );
    if (slot >= 0)
      return {
        ...next,
        serial: s.serial + 1,
        orders: s.orders.map((o, i) =>
          i === slot ? { id: s.serial + 1, recipe: 'coveTable' } : o,
        ),
      };
  }
  return next;
}
/** The unreserved tray fish an upgrade would use, smallest first so trophies stay in the tray. */
export function tunePicks(s: Save, g: Tunable): Catch[][] {
  const tier = nextTune(s, g);
  return (tier?.fish ?? []).map(([k, n]) => s.stock
    .filter((c) => c.species === k && c.reserved === null)
    .sort((a, b) => a.kg - b.kg)
    .slice(0, n));
}
/** The next upgrade for a part the skipper owns, or undefined when it is not bought yet or already at level 3. */
export const nextTune = (s: Save, g: Tunable) => {
  const level = gearLevel(s, g);
  return level ? tuning[g][level - 1] : undefined;
};
/** Coins the fish market wants for the fish this upgrade is still missing; undefined if one was never caught. */
export const tuneTopUp = (s: Save, g: Tunable) => {
  const tier = nextTune(s, g);
  return tier ? topUpCost(s, tier.fish, tunePicks(s, g)) : undefined;
};
/** With `topUp`, missing fish are bought at the fish market as part of the upgrade. */
export function canTune(s: Save, g: Tunable, topUp = false) {
  const tier = nextTune(s, g);
  if (!tier || s.trip) return false;
  if (!topUp) return s.coins >= tier.coins && tunePicks(s, g).every((list, i) => list.length >= tier.fish[i][1]);
  const extra = tuneTopUp(s, g);
  return extra !== undefined && s.coins >= tier.coins + extra;
}
export function tune(s: Save, g: Tunable, topUp = false): Save {
  const tier = nextTune(s, g);
  if (!tier || !canTune(s, g, topUp)) return s;
  const used = new Set(tunePicks(s, g).flat().map((c) => c.id));
  return {
    ...s,
    coins: s.coins - tier.coins - (topUp ? tuneTopUp(s, g) ?? 0 : 0),
    stock: s.stock.filter((c) => !used.has(c.id)),
    tune: { ...s.tune, [g]: (gearLevel(s, g) + 1) as 2 | 3 },
  };
}
export function requestCove(s: Save, id: number): Save {
  if (
    s.trip ||
    !s.gear.includes('motor') ||
    s.milestone ||
    s.orders.some((o) => o.recipe === 'coveTable') ||
    s.stock.some((c) => c.reserved === id) ||
    !s.orders.some((o) => o.id === id)
  )
    return s;
  return {
    ...s,
    serial: s.serial + 1,
    orders: s.orders.map((o) =>
      o.id === id && !o.bell ? { id: s.serial + 1, recipe: 'coveTable' } : o,
    ),
  };
}
