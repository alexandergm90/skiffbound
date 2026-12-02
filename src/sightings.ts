import { fallingTide, mackerelRunAt, patches, reedRise, reedSchool, wreck } from './bay.ts';
import { westReef } from './ribbon.ts';
import { grounds } from './offshore.ts';

export const sightings = {
  sounding: { title: 'Fish in the breaking foam', clue: 'Sail north from the cove through the permit buoys. Cast upwind of the foam and let the float drift into it. The stall pays 14 extra coins for each catch here.', point: grounds.sounding.rise },
  ribbon: {
    title: 'Ribbon at the west reef',
    clue: '“Saw that split tail again. Just south of the western reef school, chasing silver bait.”',
    point: westReef,
  },
  silver: {
    title: 'Silver backs off the pier',
    clue: 'A shoal is flashing northeast of the pier. Try its ripples for mackerel.',
    point: patches[0],
  },
  swirl: {
    title: 'A swirl across the harbor',
    clue: 'A deep swirl is breaking the surface east of the pier. Bream feed there.',
    point: patches[2],
  },
  sandbar: {
    title: 'Life along the sandbar',
    clue: 'Look northwest of the pier for small fish dimpling the water beside the sand.',
    point: patches[1],
  },
  wreck: {
    title: 'A shadow in the timbers',
    clue: 'A big grouper is holding beside the wreck on the east side of Harbor Mouth.',
    point: wreck.shadow,
  },
  deep: {
    title: 'Bass below the headland',
    clue: 'Work the deep school just south of the current buoy for a chance at sea bass.',
    point: patches[5],
  },
  cove: {
    title: 'Gold along the reef',
    clue: 'Take the outboard through Headland Current. Mullet feed at the first gold school in the cove.',
    point: patches[6],
  },
  run: {
    title: 'Gulls working the headland',
    clue: 'Sail north to the current buoy. Follow the circling gulls to the moving mackerel school.',
    point: mackerelRunAt(0),
  },
  ebb: {
    title: 'Bass in the narrows',
    clue: 'Sail south past the lanterns. The falling tide has drawn the school into the narrow channel.',
    point: reedSchool(1),
  },
  flood: {
    title: 'Baitfish skipping by the reeds',
    clue: 'Sail south to the east-bank reeds. Cast above the splashes and let the rising tide carry your float down.',
    point: reedRise,
  },
};
export type SightingId = keyof typeof sightings;
export interface DailySightings {
  day: number;
  reports: [SightingId, SightingId];
}

export function chooseSightings(day: number, conditions: {
  run: boolean; wreck: boolean; cove: boolean; estuary: boolean;
}): DailySightings {
  const nearPier = ['silver', 'swirl', 'sandbar'] as const;
  const offshore: SightingId[] = conditions.wreck ? ['wreck', 'deep'] : ['deep'];
  if (conditions.cove) offshore.push('cove');
  // Offset each three-day cycle so a recurring run can't always displace the same report.
  const rotation = day - 1 + Math.floor((day - 1) / 3);
  const first = conditions.run ? 'run' : offshore[rotation % offshore.length];
  const second = conditions.estuary && (conditions.run || day % 3 !== 1)
    ? (fallingTide(day) ? 'ebb' : 'flood')
    : nearPier[rotation % nearPier.length];
  return { day, reports: [first, second] };
}
