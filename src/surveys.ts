import type { Save } from './campaign.ts';
import type { Fish } from './catalog.ts';

export type SurveyId = 'silver' | 'channel' | 'headland' | 'reef' | 'reeds';
type Observation = { fish: Fish; school: number; clue: string };
type Survey = { name: string; reward: number; steps: Observation[] };
export const surveys: Record<SurveyId, Survey> = {
  reeds: { name: 'Reed Channel soundings', reward: 38,
    steps: [{ fish: 'bream', school: 9, clue: 'Land a gilt-head bream at the tidal school in Reed Channel.' }] },
  silver: {
    name: 'The Silver Shoal',
    reward: 8,
    steps: [
      {
        fish: 'mackerel',
        school: 0,
        clue: 'Land a mackerel at the silver school northeast of the pier.',
      },
    ],
  },
  channel: {
    name: 'Across the channel',
    reward: 22,
    steps: [
      {
        fish: 'sardine',
        school: 1,
        clue: 'Find a sardine beside the sandbar northwest of the pier.',
      },
      {
        fish: 'bream',
        school: 2,
        clue: 'Land a bream across the channel, east of the pier.',
      },
    ],
  },
  headland: {
    name: 'The headland run',
    reward: 32,
    steps: [
      {
        fish: 'mackerel',
        school: 4,
        clue: 'Find a mackerel east of the flagged rock in the shallows.',
      },
      {
        fish: 'bass',
        school: 5,
        clue: 'Land a sea bass in the deep school just south of the current.',
      },
    ],
  },
  reef: {
    name: 'Three faces of the cove',
    reward: 46,
    steps: [
      {
        fish: 'mullet',
        school: 6,
        clue: 'Cross the current with the outboard. Find a red mullet at the first gold school.',
      },
      {
        fish: 'bream',
        school: 7,
        clue: 'Look for bream along the western reef inside the cove.',
      },
      {
        fish: 'grouper',
        school: 8,
        clue: 'Land a dusky grouper at the far northeastern school.',
      },
    ],
  },
};
export interface SurveyBook {
  active?: SurveyId;
  counts: Partial<Record<SurveyId, number>>;
  filed: SurveyId[];
}
const blank: SurveyBook = { counts: {}, filed: [] };
export function surveyLock(s: Save, id: SurveyId): string | undefined {
  if (id === 'reeds' && !(s.deliveredRunPair || s.fishmonger?.filled)) return 'Open Lantern Estuary to survey Reed Channel.';
  if (id !== 'silver' && !s.surveys?.filed.includes('silver'))
    return 'File The Silver Shoal to open this survey.';
  if (id === 'reef' && !s.gear.includes('motor'))
    return 'Fit the outboard to survey Sheltered Cove.';
}
export function selectSurvey(s: Save, id: SurveyId): Save {
  const book = s.surveys ?? blank;
  if (
    s.trip ||
    (book.active === id && s.trackedLead?.day!==s.day) ||
    book.filed.includes(id) ||
    surveyLock(s, id)
  )
    return s;
  return { ...s, trackedLead: undefined, surveys: { ...book, active: id } };
}
export function recordSurvey(
  s: Save,
  species: Fish,
  school: number | undefined,
) {
  const book = s.surveys,
    id = book?.active;
  if (!book || !id) return book;
  const spec = surveys[id],
    count = book.counts[id] ?? 0,
    target = spec.steps[count];
  if (!target || target.fish !== species || target.school !== school)
    return book;
  return { ...book, counts: { ...book.counts, [id]: count + 1 } };
}
export function fileSurvey(s: Save, id: SurveyId): Save {
  const book = s.surveys,
    spec = surveys[id];
  if (
    s.trip ||
    !book ||
    book.filed.includes(id) ||
    (book.counts[id] ?? 0) < spec.steps.length
  )
    return s;
  return {
    ...s,
    coins: s.coins + spec.reward,
    surveys: {
      ...book,
      active: book.active === id ? undefined : book.active,
      filed: [...book.filed, id],
    },
  };
}
