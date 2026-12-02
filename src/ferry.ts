import { depart, kelpOpen, offshoreDepth, savePose, type Save } from './campaign.ts';
import { berth, placeName, regionAt, type Point, type Pose } from './bay.ts';

// The restored ferry sign by the pier is a ferry post: from the skiff at the pier, ride out to the far water you have opened.
// Only far water has a stop: Sheltered Cove and Reed Channel are a short sail, so the ferry would only save a minute there.
// Out at sea the return ferry takes the skiff home to the berth, or on to another opened place.
// The fare matches the sign's own lettering: "Single fare 5¢".
export const ferryFare = 5;
export type StopId = 'harbor' | 'sounding' | 'gale' | 'bell' | 'kelp';
const north = -Math.PI / 2;
/** Drop points sit in open channel water near each place, clear of the chapter landmarks. */
export const stops: { id: StopId; name: string; pose: Pose; open: (s: Save) => boolean }[] = [
  { id: 'harbor', name: 'Old Harbor', pose: berth, open: () => true },
  { id: 'sounding', name: 'Sounding Bank', pose: { x: 290, y: -95, heading: north }, open: (s) => offshoreDepth(s) >= 1 },
  { id: 'gale', name: 'Gale Cut', pose: { x: 330, y: -535, heading: north }, open: (s) => offshoreDepth(s) >= 2 },
  { id: 'bell', name: 'Bell Buoy Drop', pose: { x: 342, y: -990, heading: north }, open: (s) => offshoreDepth(s) >= 3 },
  { id: 'kelp', name: 'Kelp Reach', pose: { x: 380, y: -1580, heading: north }, open: kelpOpen },
];
export const ferryOpen = (s: Save) => !!s.ferrySign?.mounted;
/** The Kelp Reach map pack comes with a free charter between Old Harbor and the reach, with or without the ferry sign. */
export const charterOpen = (s: Save) => !!s.mapPack;
const charterLeg = (s: Save, id: StopId, here: Point) => charterOpen(s) &&
  (id === 'kelp' ? regionAt(here.y, here.x) !== 'kelp' : id === 'harbor' && regionAt(here.y, here.x) === 'kelp');
/** What a ride costs: the charter legs are free for map pack owners, everything else is the single fare. */
export const fareFor = (s: Save, id: StopId, here: Point = berth) => charterLeg(s, id, here) ? 0 : ferryFare;
/** The stops the ferry can take you to from `here` (the skiff's position): every opened place except the one you are in. */
export const ferryStops = (s: Save, here: Point = berth) => {
  const at = placeName(here.y, here.x);
  return stops.filter((t) => t.open(s) && placeName(t.pose.y, t.pose.x) !== at && (ferryOpen(s) || charterLeg(s, t.id, here)));
};

/** Pays the fare and moves the skiff to a stop, starting a trip if needed. Unchanged if the ride is not possible. */
export function rideFerry(s: Save, id: StopId): Save {
  const stop = stops.find((t) => t.id === id);
  const here = s.trip?.pose ?? berth, fare = fareFor(s, id, here);
  if (!stop || !ferryStops(s, here).some((t) => t.id === id) || s.coins < fare || s.trip?.fight || s.trip?.chase || s.trip?.lampRun || s.trip?.poling || s.trip?.raceMotor) return s;
  const out = s.trip ? s : depart(s, 'pier');
  if (!out.trip) return s;
  const moved = savePose({ ...out, coins: out.coins - fare }, out.trip.id, stop.pose);
  return moved.trip?.pose?.y === stop.pose.y ? moved : s;
}
