import type { Region } from './catalog.ts';
import type { Building } from './harbor.ts';
import { groundAt, grounds, seaMotion } from './offshore.ts';

export interface Point {
  x: number;
  y: number;
}
export interface Pose extends Point {
  heading: number;
}
export const berth: Pose = { x: 245, y: 1838, heading: -0.55 };
export const dockRadius = 54,
  castRange = 86,
  viewWidth = 375;
export const tide = { north: 570, south: 796, ramp: 65, strength: 106 };
export const wreck = { timbers: { x: 401, y: 1044 }, shadow: { x: 353, y: 1078 } };
// An ellipse in sheltered water, between the deep school and the current buoy.
export function mackerelRunAt(seconds: number) {
  const phase = ((seconds % 24) * Math.PI) / 12;
  return {
    x: 316 + 88 * Math.sin(phase),
    y: 858 + 29 * Math.cos(phase),
    heading: Math.atan2(-29 * Math.sin(phase), 88 * Math.cos(phase)),
  };
}
export const speeds = { oars: 68, motor: 153 };
export const seaEnds = { north: -2100, south: 2790 };
/** The neck north of Bell Buoy Drop. Kelp Reach (the map pack) lies beyond it; without the pack a float line closes it. */
export const kelpGate = -1500;
export const estuaryGate = 2160;
// Cross-sections run north to south. Both the painted banks and collisions use them.
const sections = [
  // Kelp Reach: a cold basin opening north of the neck.
  [-2100, 260, 480],
  [-2040, 195, 570],
  [-1960, 150, 635],
  [-1860, 138, 655],
  // East of x 494 between y -1708 and -1450 lies Lamplight Pilings, so the basin keeps west of it there.
  [-1760, 168, 520],
  [-1690, 215, 462],
  [-1610, 285, 462],
  [-1535, 342, 452],
  [-1500, 360, 438],
  [-1415, 248, 527],
  [-1387, 238, 556],
  [-1355, 221, 677],
  [-1325, 211, 690],
  [-1250, 201, 684],
  [-1208, 200, 520],
  [-1130, 126, 535],
  [-1035, 60, 578],
  [-980, 4, 535],
  [-935, 22, 496],
  [-850, 310, 406],
  [-700, 133, 579],
  [-590, 175, 530],
  [-470, 248, 411],
  [-365, 226, 432],
  [-235, 104, 557],
  [-145, 77, 543],
  [-40, 166, 498],
  [65, 260, 333],
  [110, 157, 467],
  [240, 105, 491],
  [355, 164, 529],
  [470, 93, 460],
  [558, 159, 429],
  [630, 224, 419],
  [695, 238, 392],
  [777, 194, 471],
  [884, 111, 500],
  [1000, 145, 477],
  [1128, 116, 535],
  [1250, 89, 482],
  [1370, 148, 471],
  [1490, 118, 511],
  [1600, 83, 491],
  [1720, 110, 460],
  [1810, 93, 481],
  [1900, 88, 442],
  [1970, 143, 422],
  [2040, 101, 391],
  [2100, 144, 356],
  [2160, 206, 338],
  [2200, 197, 355],
  [2290, 135, 315],
  [2380, 150, 284],
  [2470, 224, 353],
  [2570, 247, 445],
  [2670, 174, 413],
  [2740, 197, 345],
  [2790, 249, 304],
];
export function banks(y: number) {
  let n = 1;
  while (n < sections.length - 1 && sections[n][0] < y) n++;
  const a = sections[n - 1],
    b = sections[n];
  const f = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))),
    k = f * f * (3 - 2 * f);
  const noise = 3 * Math.sin(y / 12) + 2 * Math.sin(y / 7);
  return {
    left: a[1] + (b[1] - a[1]) * k + noise,
    right: a[2] + (b[2] - a[2]) * k - noise,
  };
}
export type Scenery = 'pier' | 'flag' | 'sand' | 'rocks';
export interface Piece extends Point {
  art: Scenery;
  w: number;
  h: number;
  solid?: Solid;
  // Extra footprints for long pieces whose shape one ellipse cannot follow.
  more?: Solid[];
}
type Solid = { dx: number; dy: number; rx: number; ry: number };
// Bottom-center anchors on the dry western bank, around the existing pier shed.
export const harborSites = {
  lighthouse: { x: 1, y: 1650, w: 75, h: 87 },
  market: { x: 31, y: 1723, w: 81, h: 70 },
  chandlery: { x: -14, y: 1809, w: 74, h: 69 },
  smokehouse: { x: 16, y: 1899, w: 82, h: 55 },
  inn: { x: 24, y: 1997, w: 92, h: 80 },
} satisfies Record<Building, Point & { w: number; h: number }>;

// Coordinates at the centre of each illustration. Collision ellipses follow its footprint.
export const pieces: Piece[] = [
  {
    art: 'pier',
    x: 123,
    y: 1785,
    w: 213,
    h: 110,
    solid: { dx: 2, dy: 30, rx: 103, ry: 19 },
    // The open jetty east of the shed, so the skiff cannot ride up onto the planks.
    more: [{ dx: 49, dy: 18, rx: 55, ry: 24 }],
  },
  {
    art: 'flag',
    x: 433,
    y: 1736,
    w: 107,
    h: 86,
    solid: { dx: 0, dy: 17, rx: 46, ry: 22 },
  },
  {
    art: 'sand',
    x: 112,
    y: 1553,
    w: 125,
    h: 91,
    solid: { dx: -23, dy: 4, rx: 29, ry: 34 },
  },
  {
    art: 'rocks',
    x: 432,
    y: 1430,
    w: 87,
    h: 52,
    solid: { dx: 0, dy: 7, rx: 37, ry: 17 },
  },
  {
    art: 'flag',
    x: 168,
    y: 1236,
    w: 142,
    h: 109,
    solid: { dx: 0, dy: 24, rx: 59, ry: 27 },
  },
  {
    art: 'sand',
    x: 480,
    y: 1133,
    w: 124,
    h: 89,
    solid: { dx: -24, dy: 2, rx: 27, ry: 34 },
  },
  {
    art: 'rocks',
    x: 140,
    y: 952,
    w: 104,
    h: 66,
    solid: { dx: 0, dy: 12, rx: 45, ry: 21 },
  },
  {
    art: 'flag',
    x: 225,
    y: 713,
    w: 150,
    h: 118,
    solid: { dx: 0, dy: 22, rx: 61, ry: 34 },
  },
  {
    art: 'rocks',
    x: 414,
    y: 645,
    w: 109,
    h: 77,
    solid: { dx: 0, dy: 10, rx: 46, ry: 26 },
  },
  {
    art: 'sand',
    x: 134,
    y: 436,
    w: 147,
    h: 100,
    solid: { dx: -24, dy: 7, rx: 41, ry: 38 },
  },
  {
    art: 'flag',
    x: 483,
    y: 324,
    w: 117,
    h: 91,
    solid: { dx: 0, dy: 22, rx: 51, ry: 23 },
  },
  {
    art: 'rocks',
    x: 322,
    y: 182,
    w: 82,
    h: 53,
    solid: { dx: 0, dy: 8, rx: 36, ry: 16 },
  },
  {
    art: 'rocks',
    x: 132,
    y: 1946,
    w: 118,
    h: 65,
    solid: { dx: 0, dy: 10, rx: 50, ry: 21 },
  },
  {
    art: 'sand',
    x: 408,
    y: 2007,
    w: 119,
    h: 76,
    solid: { dx: -24, dy: 5, rx: 26, ry: 25 },
  },
];
export const buoys: Point[] = [
  { x: 356, y: 1545 },
  { x: 355, y: 798 },
  { x: 337, y: 561 },
];
export const fallingTide = (day: number) => day % 2 === 1;
export function reedFlow(y: number, day: number) {
  const strength = Math.max(0, Math.min(1, (y - estuaryGate) / 100, (seaEnds.south - y) / 100));
  return strength * (fallingTide(day) ? -16 : 10);
}
export function reedSchool(day: number) {
  return fallingTide(day) ? { x: 222, y: 2360 } : { x: 360, y: 2630 };
}
// The feeding rise sits just off the eastern reeds, between the two tidal schools.
export const reedRise = { x: 331, y: 2474 };
export const inDriftWater = (p: Point) => Math.abs(p.y - reedRise.y) <= 66;
export function wetDriftLanding(p: Point) {
  const bank = banks(p.y);
  return inDriftWater(p) && p.x >= bank.left + 4 && p.x <= bank.right - 4;
}
export function driftFloat(start: Point, day: number, seconds: number): Point {
  const y = start.y + reedFlow(reedRise.y, day) * seconds;
  const bank = banks(y);
  return { x: Math.max(bank.left + 4, Math.min(bank.right - 4, start.x)), y };
}
export interface School extends Point {
  region: Region;
  spot: number;
  gold?: boolean;
}
export const patches: School[] = [
  { region: 'pier', spot: 1, x: 305, y: 1674 },
  { region: 'pier', spot: 0, x: 177, y: 1585 },
  { region: 'pier', spot: 2, x: 409, y: 1819 },
  { region: 'mouth', spot: 0, x: 203, y: 1418 },
  { region: 'mouth', spot: 1, x: 367, y: 1210 },
  { region: 'mouth', spot: 2, x: 337, y: 932 },
  { region: 'cove', spot: 0, x: 325, y: 479, gold: true },
  { region: 'cove', spot: 1, x: 217, y: 359 },
  { region: 'cove', spot: 2, x: 411, y: 241, gold: true },
  { region: 'estuary', spot: 0, ...reedSchool(2) },
  // Kelp Reach. Appended so the older schools keep their indices.
  { region: 'kelp', spot: 0, x: 318, y: -1640 },
  { region: 'kelp', spot: 1, x: 430, y: -1815 },
  { region: 'kelp', spot: 2, x: 262, y: -1965 },
];
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const nearDock = (p: Point) => distance(p, berth) <= dockRadius;
/** `x` separates Kelp Reach from Lamplight Pilings, which also lies north of the neck but east of x 494. */
export function regionAt(y: number, x = 0): Region {
  if (y < kelpGate && x < 494) return 'kelp';
  if (groundAt(y)) return 'banks';
  if (y > estuaryGate) return 'estuary';
  return y < tide.north ? 'cove' : y < 1490 ? 'mouth' : 'pier';
}
export function placeName(y: number, x = 0) {
  if (y < kelpGate && x < 494) return y < -1900 ? 'Drowned Quarry' : 'Kelp Reach';
  const ground = groundAt(y);
  if (ground) return grounds[ground].name;
  if (y > estuaryGate) return 'Reed Channel';
  return y > 1725
    ? 'Old Harbor'
    : y > 1130
      ? 'The Shallows'
      : y > tide.south
        ? 'Harbor Mouth'
        : y > tide.north
          ? 'Headland Current'
          : 'Sheltered Cove';
}
export function schoolAt(i: number, time: number, day = 1): Point {
  const p = patches[i].region === 'estuary' ? reedSchool(day) : patches[i];
  return {
    x: p.x + 6 * Math.sin(time * 0.62 + i),
    y: p.y + 3 * Math.cos(time * 0.77 + i),
  };
}
export interface Boat extends Pose {
  vx: number;
  vy: number;
}
export const launchBoat = (pose: Pose = berth): Boat => ({
  ...pose,
  vx: 0,
  vy: 0,
});
export const poseOf = ({ x, y, heading }: Pose): Pose => ({ x, y, heading });
export function current(y: number) {
  return (
    tide.strength *
    Math.max(
      0,
      Math.min(1, (tide.south - y) / tide.ramp, (y - tide.north) / tide.ramp),
    )
  );
}
function collide(boat: Boat) {
  const radius = 14;
  boat.y = Math.max(
    seaEnds.north + radius,
    Math.min(seaEnds.south - radius, boat.y),
  );
  // Project the hull along the shoreline normal, allowing tangential motion.
  const b = banks(boat.y),
    ahead = banks(boat.y + 1);
  for (const side of ['left', 'right'] as const) {
    const sign = side === 'left' ? 1 : -1,
      slope = ahead[side] - b[side],
      length = Math.hypot(1, slope);
    const overlap = radius - ((boat.x - b[side]) * sign) / length;
    if (overlap > 0) {
      boat.x += (sign * overlap) / length;
      boat.y -= (sign * overlap * slope) / length;
    }
  }
  for (const p of pieces) for (const s of p.solid ? [p.solid, ...(p.more ?? [])] : []) {
    const rx = s.rx + radius,
      ry = s.ry + radius,
      dx = (boat.x - p.x - s.dx) / rx,
      dy = (boat.y - p.y - s.dy) / ry,
      len = Math.hypot(dx, dy);
    if (len < 1) {
      boat.x = p.x + s.dx + (len ? dx / len : 1) * rx;
      boat.y = p.y + s.dy + (len ? dy / len : 0) * ry;
    }
  }
}
/** `motor` is the outboard's level (0 rowing, 1 to 3 under power); a boolean still means level 1. */
export function sail(b: Boat, stick: Point, motor: boolean | number, dt: number, estuaryOpen = false, day = 1, offshoreDepth = 0, seconds = 0, kelpOpen = false) {
  const ground = groundAt(b.y);
  const weather = ground && offshoreDepth ? seaMotion(ground, day, seconds) : null;
  const power = motor ? speeds.motor * (1 + 0.12 * (Number(motor) - 1)) : speeds.oars,
    flow = current(b.y) + (estuaryOpen ? reedFlow(b.y, day) : 0) + (weather?.y ?? 0);
  const requestedSpeed = power * Math.hypot(stick.x, stick.y);
  let response = 6;
  if (requestedSpeed > 0) {
    // Apply the quicker pickup only below cruising pace for this thumb position.
    const speedThroughWater = Math.hypot(b.vx, b.vy - flow);
    response = speedThroughWater < requestedSpeed * 0.65 ? 13 : 9;
  }
  const gain = 1 - Math.exp(-dt * response);
  b.vx += (stick.x * power + (weather?.x ?? 0) - b.vx) * gain;
  b.vy += (stick.y * power + flow - b.vy) * gain;
  if (stick.x || stick.y) {
    const angle = Math.atan2(stick.y, stick.x) - b.heading;
    b.heading +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-11 * dt));
  }
  // A skiff chartered into Kelp Reach before Bell Buoy Drop is charted stays in the reach: the neck is closed to the south.
  const inReach = kelpOpen && b.y < kelpGate && b.x < 494 && offshoreDepth < 3;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  collide(b);
  if (inReach) {
    if (b.y < seaEnds.north + 14) { b.y = seaEnds.north + 14; b.vy = Math.max(0, b.vy); }
    if (b.y > kelpGate - 12) { b.y = kelpGate - 12; b.vy = Math.min(0, b.vy); }
    return;
  }
  const northLimit = !motor || offshoreDepth === 0 ? grounds.sounding.gate + 12 :
    offshoreDepth === 1 ? grounds.gale.gate + 12 : offshoreDepth === 2 ? grounds.bell.gate + 12 : kelpOpen ? seaEnds.north + 14 : kelpGate + 12;
  if (b.y < northLimit) { b.y = northLimit; b.vy = Math.max(0, b.vy); }
  if (!estuaryOpen && b.y >= estuaryGate - 12) {
    b.y = estuaryGate - 12;
    b.vy = Math.min(0, b.vy);
  }
}
// Near Old Harbor the camera leans west so the rebuilt buildings on the bank stay in view.
// The lean fades out over 80 units above and below the row of buildings.
export const harborLean = { top: 1560, bottom: 2010, fade: 80, shift: 100 };
export function harborShift(y: number) {
  const { top, bottom, fade, shift } = harborLean;
  return shift * Math.max(0, Math.min(1, (y - top + fade) / fade, (bottom + fade - y) / fade));
}
/** Where the camera settles for a boat at rest at `p`. */
export const cameraFor = (p: Point): Point => ({ x: p.x - harborShift(p.y), y: p.y });
export function follow(camera: Point, b: Boat, dt: number) {
  const k = 1 - Math.exp(-4 * dt);
  camera.x += (b.x + b.vx * 0.34 - harborShift(b.y) - camera.x) * k;
  camera.y += (b.y + b.vy * 0.39 - camera.y) * k;
}
export function worldPoint(
  x: number,
  y: number,
  width: number,
  height: number,
  camera: Point,
): Point {
  const scale = viewWidth / width;
  return {
    x: camera.x + (x - width / 2) * scale,
    y: camera.y + (y - height * 0.52) * scale,
  };
}
