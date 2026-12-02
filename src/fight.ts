import { fish, type Fish } from './catalog.ts';
import type { Landing } from './casting.ts';
import { driftFloat, fallingTide, reedRise, wreck, type Point } from './bay.ts';
import { ribbonBeat, type RibbonCast } from './ribbon.ts';
import { bankFloat, grounds, windSign, type Ground } from './offshore.ts';
import { advanceJig, type Jig } from './bell.ts';
import { retrieveTick, wakeStage, type Retrieve } from './needle.ts';
import { pullFromCover, type Skip } from './pilings.ts';
import { shrimpTick, type Shrimp } from './oyster.ts';
import type { crabCast } from './flats.ts';
import { bowRun, type Bluefin } from './longfin.ts';
export type Phase =
  'cast' | 'bite' | 'fight' | 'landed' | 'escaped' | 'early' | 'missed' | 'drifted';
export const flightTime = 0.55;
export interface Fight {
  skip?:Skip;
  shrimp?: Shrimp;
  crab?: ReturnType<typeof crabCast>;
  bluefin?: Bluefin;
  retrieve?: Retrieve;
  jig?: Jig;
  bank?: { ground: Ground; day: number };
  baitApproach?: { from: Point; hit: boolean; angle: number };
  ribbon?: RibbonCast;
  /** The fitted rig for this species: true (or 1) for a level 1 rig, 2 or 3 once upgraded. */
  matchedRig?: true | number;
  glassFloat?: true;
  boneSpool?: true;
  driftDay?: number;
  wreckGrouper?: true;
  headlandRun?: boolean;
  school?: number;
  id: number;
  spot: number;
  species: Fish;
  kg: number;
  first: boolean;
  /** Reinforced reel level: false or 0 without one, true or 1 to 3 with one. Older saves store a boolean. */
  reel: boolean | number;
  age: number;
  time: number;
  distance: number;
  tension: number;
  strain: number;
  phase: Phase;
  landing?: Landing;
  // Landing point in world coordinates, including the start of a drift.
  target?: Landing;
  biteAt?: number;
}
export function driftSeconds(f: Fight) {
  return Math.max(0, (f.biteAt ?? f.age) - flightTime);
}
export function driftCorrection(start: Point, day: number) {
  const upstream = fallingTide(day) ? 'below' : 'above';
  const lead = (start.y - reedRise.y) * (fallingTide(day) ? 1 : -1);
  if (lead >= 14 && Math.abs(start.x - reedRise.x) > 12)
    return start.x < reedRise.x ? 'Wide left · aim farther right' : 'Wide right · aim farther left';
  return 'Cast ' + upstream + ' the splashes and let the float drift in';
}
export const dipTime = (f: Fight) =>
  f.biteAt ?? (f.first ? 1.45 : 2 + f.spot * 0.32);
export const hookWindow = (f: Fight) => (f.first ? 2 : 1.35) + (f.glassFloat ? 0.35 : 0);
export function setHook(f: Fight) {
  if (f.phase === 'bite') f.phase = 'fight';
  else if (f.phase === 'cast' && f.age >= flightTime) f.phase = 'early';
}
// Each upgrade level past the first adds 8% more retrieve and takes another bite out of tension gain.
const level = (v: boolean | number | undefined) => Number(v ?? 0);
const spoolGain = (f: Fight, base: number) => level(f.reel) ? base * (1 + 0.08 * (level(f.reel) - 1)) : 1;
const spoolDrag = (f: Fight) => level(f.reel) ? 0.62 * 0.86 ** (level(f.reel) - 1) : 1;
const rigGain = (f: Fight, base: number) => level(f.matchedRig) ? base * (1 + 0.08 * (level(f.matchedRig) - 1)) : 1;
const rigDrag = (f: Fight) => level(f.matchedRig) ? 0.7 * 0.88 ** (level(f.matchedRig) - 1) : 1;
export function newFight(
  id: number,
  spot: number,
  species: Fish,
  kg: number,
  first: boolean,
  reel: boolean | number,
): Fight {
  return {
    id,
    spot,
    species,
    kg,
    first,
    reel,
    age: 0,
    time: 0,
    distance: 1,
    tension: 0.13,
    strain: 0,
    phase: 'cast',
  };
}
export function pull(f: Fight) {
  if (f.bluefin) {
    const beat = bowRun(f.time,f.bluefin);
    return {warning:beat.warning,surge:beat.run && !beat.aligned};
  }
  if (f.ribbon) {
    const beat = ribbonBeat(f.time);
    return { warning: beat === 'turn', surge: beat === 'first' || beat === 'tail' || beat === 'second' };
  }
  if (f.wreckGrouper) {
    const beat = wreckBeat(f.time);
    return { surge: beat === 'dive', warning: beat === 'turn' };
  }
  const pattern = fish[f.species].pattern;
  if (pattern === 'jet' || pattern === 'leap') {
    const jet = pattern === 'jet';
    const t = f.time % (jet ? 4.4 : 5.1);
    const first = 1.45, second = jet ? 2.55 : 3.0;
    return {
      surge: (t >= first && t < first + (jet ? 0.52 : 0.95)) || (t >= second && t < second + 0.55),
      warning: (t >= first - 0.55 && t < first) || (t >= second - 0.32 && t < second),
    };
  }
  const cycle = pattern === 'heavy' ? 5.8 : pattern === 'dash' ? 3.25 : 4.8;
  const start = pattern === 'steady' ? 3 : 1.8;
  const surge = pattern === 'heavy' ? 2.5 : pattern === 'dash' ? 0.95 : 1;
  const t = f.time % cycle;
  return {
    surge: t >= start && t < start + surge,
    warning: t >= start - 0.65 && t < start,
  };
}
// Each burst starts with a one-second turn and ends in a glide out of the ribs.
function diveClock(time: number) {
  return time - (time >= 7.4 ? 7.4 : 2.1);
}
export function wreckBeat(time: number) {
  const t = diveClock(time);
  if (t < 0) return 'open';
  if (t < 1.05) return 'turn';
  if (t < 2.4) return 'dive';
  return 'clear';
}
export function hookedGrouper(f: Fight, boat: Point) {
  const { shadow, timbers: cover } = wreck;
  const towardBoat = Math.atan2(boat.y - shadow.y, boat.x - shadow.x);
  const nearX = boat.x - 23 * Math.cos(towardBoat);
  const nearY = boat.y - 23 * Math.sin(towardBoat);
  const x = shadow.x + (nearX - shadow.x) * (1 - f.distance);
  const y = shadow.y + (nearY - shadow.y) * (1 - f.distance);
  const t = diveClock(f.time);
  const depth = fraction((t - 1.05) / 1.35) * fraction(1 - (t - 2.4) / 1.25);
  const facing = Math.atan2(cover.y - y, cover.x - x);
  const turn = fraction(t / 0.55) * fraction(1 - (t - 2.4) / 0.55);
  const difference = facing - towardBoat;
  const angle = towardBoat + Math.atan2(Math.sin(difference), Math.cos(difference)) * turn;
  return {
    x: x + (cover.x - x) * depth,
    y: y + (cover.y - y) * depth,
    angle,
    depth,
  };
}
const fraction = (v: number) => Math.max(0, Math.min(1, v));
export const STEP = 1 / 60;
// A fixed simulation tick. No wall clock or gesture state is stored in a save.
export function step(f: Fight, held: boolean, helm = 0, rod?:Point) {
  if (f.phase !== 'cast' && f.phase !== 'bite' && f.phase !== 'fight') return;
  f.age += STEP;
  if (f.phase === 'cast') {
    if (f.skip) {
      if (f.age>=1.35) {
        if(f.skip.result==='take') { f.biteAt=f.age; f.phase='bite'; }
        else f.phase='missed';
      }
      return;
    }
    if (f.shrimp) {
      if (f.age<flightTime) return;
      f.shrimp=shrimpTick(f.shrimp,held,STEP);
      if (f.shrimp.result==='take') {
        if (f.shrimp.takeDelay>=.45) { f.biteAt=f.age; f.phase='bite'; }
      } else if (f.shrimp.result) f.phase='missed';
      return;
    }
    if (f.crab) {
      if (f.crab.result !== 'follows' && f.age >= 1.55) f.phase = 'missed';
      if (f.crab.result === 'follows' && f.age >= 2.15) {
        f.biteAt = f.age;
        f.phase = 'bite';
      }
      return;
    }
    if (f.bluefin) {
      if (f.age >= 1.12) {
        f.biteAt = f.age;
        f.phase = f.bluefin.led ? 'bite' : 'missed';
      }
      return;
    }
    if (f.retrieve) {
      if (f.age < flightTime) return;
      f.retrieve = retrieveTick(f.retrieve, held, STEP);
      if (f.retrieve.result) f.phase = 'missed';
      else if (wakeStage(f.retrieve) === 'closing' && f.retrieve.pause >= .38) {
        f.biteAt = f.age;
        f.phase = 'bite';
      }
      return;
    }
    if (f.jig) {
      f.jig = advanceJig(f.jig, held, STEP);
      if (f.jig.response === 'knock') {
        f.biteAt = f.age;
        f.phase = 'bite';
      }
      return;
    }
    if (f.bank && f.target) {
      if (f.age < flightTime) return;
      const { ground, day } = f.bank, rise = grounds[ground].rise;
      const p = bankFloat(f.target, ground, day, driftSeconds(f));
      const lead = (rise.x - f.target.x) * windSign(day);
      if (lead >= 12 && Math.abs(p.x - rise.x) <= 7 && Math.abs(p.y - rise.y) <= 13) {
        f.biteAt = f.age;
        f.phase = 'bite';
      } else if (driftSeconds(f) >= 8 || (p.x - rise.x) * windSign(day) > 13) f.phase = 'drifted';
      return;
    }
    if (f.baitApproach && !f.baitApproach.hit) {
      if (f.age >= 1.45) f.phase = 'missed';
      return;
    }
    if (f.ribbon && f.ribbon !== 'lead') {
      if (f.age >= flightTime + 0.28) f.phase = 'missed';
      return;
    }
    if (f.driftDay !== undefined && f.target) {
      if (f.age < flightTime) return;
      const seconds = driftSeconds(f);
      const p = driftFloat(f.target, f.driftDay, seconds);
      const direction = fallingTide(f.driftDay) ? -1 : 1;
      const lead = (reedRise.y - f.target.y) * direction;
      const past = (p.y - reedRise.y) * direction;
      if (lead >= 14 && Math.abs(past) <= 6 && Math.abs(p.x - reedRise.x) <= 12) {
        f.biteAt = f.age;
        f.phase = 'bite';
      } else if (seconds >= 7 || (seconds >= 1 && (lead < 14 || past > 14))) {
        f.phase = 'drifted';
      }
      return;
    }
    if (f.age >= dipTime(f)) f.phase = 'bite';
    return;
  }
  if (f.phase === 'bite') {
    if (f.age >= dipTime(f) + hookWindow(f)) f.phase = 'missed';
    return;
  }
  if(f.skip && f.skip.clear<1) {
    f.skip=pullFromCover(f.skip,rod??{x:0,y:0},STEP);
    if(f.skip.coverTime>=3.5 && f.skip.clear<1) f.phase='escaped';
    return;
  }
  f.time += STEP;
  if (f.bluefin) {
    const yaw = Math.max(-1.2, Math.min(1.2, f.bluefin.yaw + STEP*helm*2.4));
    f.bluefin = { ...f.bluefin, yaw };
    const beat = bowRun(f.time,f.bluefin);
    const chafing = beat.run && (!beat.aligned || held);
    f.strain = Math.max(0, f.strain + STEP*(chafing ? (held ? 1.35 : 1) : -2.4));
    const goal = chafing ? Math.min(1,.55+f.strain*.23) : held ? .50 : .15;
    f.tension += (goal-f.tension)*STEP*5;
    const gain = spoolGain(f, 1.16)*rigGain(f, 1.2)*(f.boneSpool ? 1.08 : 1)/14;
    f.distance = fraction(f.distance + STEP*(beat.run ? .012 : held ? -gain : .001));
    if (f.strain>=2.35) f.phase='escaped';
    else if (f.distance<=0) f.phase='landed';
    return;
  }
  if (f.ribbon === 'lead') {
    const tailUp = pull(f).surge;
    const grace = f.matchedRig ? 1.1 : 0.8;
    f.strain = tailUp ? Math.max(0, f.strain + STEP * (held ? 1 : -2)) : 0;
    const target = tailUp && held ? Math.min(1, 0.42 + 0.58 * f.strain / grace) : held ? 0.46 : 0.12;
    f.tension += (target - f.tension) * STEP * 8;
    const gain = spoolGain(f, 1.17) * rigGain(f, 1.22) * (f.boneSpool ? 1.08 : 1) / 10;
    f.distance = fraction(f.distance + STEP * (tailUp ? 0.035 : held ? -gain : 0.003));
    if (f.strain >= grace) f.phase = 'escaped';
    else if (f.distance <= 0) f.phase = 'landed';
    return;
  }
  if (f.wreckGrouper) {
    const diving = wreckBeat(f.time) === 'dive';
    // Strain measures sustained pressure against wood. Slack lets the line slip free.
    f.strain = diving ? Math.max(0, f.strain + STEP * (held ? 1 : -2)) : 0;
    const tensionGoal = held ? (diving ? 1 : 0.56) : (diving ? 0.34 : 0.1);
    f.tension += (tensionGoal - f.tension) * STEP * (diving ? 4 : 2);
    const gain = spoolGain(f, 1.17) * (f.boneSpool ? 1.08 : 1) / 12;
    f.distance = fraction(f.distance + STEP * (diving ? 0.045 : held ? -gain : 0.003));
    if (f.strain >= 0.55) f.phase = 'escaped';
    else if (f.distance <= 0) f.phase = 'landed';
    return;
  }
  const { surge } = pull(f),
    s = fish[f.species];
  const rise = (surge ? 0.45 : 0.13) * s.power * spoolDrag(f) * rigDrag(f);
  f.tension = Math.min(
    f.first ? 0.88 : 1,
    Math.max(0.04, f.tension + STEP * (held ? rise : -(surge ? 0.3 : 0.7))),
  );
  f.strain = f.tension >= 0.997 ? f.strain + STEP : 0;
  const gain =
    (spoolGain(f, 1.17) / (f.first ? 4.2 : s.reelTime)) * (surge ? 0.67 : 1)
    * rigGain(f, 1.22) * (f.boneSpool ? 1.08 : 1);
  f.distance = Math.min(
    1,
    Math.max(0, f.distance + STEP * (held ? -gain : surge ? 0.029 : 0.004)),
  );
  if (f.strain > 0.48) f.phase = 'escaped';
  else if (f.distance <= 0) f.phase = 'landed';
}
