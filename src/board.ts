import { fish, price, species, type Fish } from './catalog.ts';
import { mix } from './seaFinds.ts';
import type { Catch, Save } from './campaign.ts';
import { innRate, lighthouseDays } from './harbor.ts';
import { seasonalPick } from './seasons.ts';

// The Harbor Board posts generated jobs from the species a skipper has already landed.
// Each delivery earns renown. Every renown level raises payouts and unlocks harder jobs,
// so the board keeps pace with the campaign and never runs out.
export type JobKind = 'haul' | 'trophy' | 'fresh' | 'pair';
export interface Job {
  id: number;
  kind: JobKind;
  client: string;
  want: [Fish, number][];
  minKg?: number;
  posted: number;
  due: number;
  payout: number;
  renown: number;
}
export interface Board {
  renown: number;
  delivered: number;
  serial: number;
  jobs: Job[];
}

export const titles = ['Newcomer', 'Deckhand', 'Regular', 'Trusted skipper', 'Harbor hand',
  'Harbor favorite', 'Old salt', 'Legend of the quay'];
const clients = ['Mira at the inn', 'The smokehouse', 'Café Kyma', 'The ferryman', 'Chef Tomas',
  'The lighthouse keeper', 'Aunt Rosa', 'The boatyard crew', 'The harbor school', 'Old Niko'];

/** Renown needed to reach a level: 4, 12, 24, 40, 60 … */
export const renownFor = (level: number) => 2 * level * (level + 1);
export function renownLevel(renown: number) {
  let level = 0;
  while (renown >= renownFor(level + 1)) level++;
  return level;
}
export function renownTitle(level: number) {
  const top = titles.length - 1;
  return level <= top ? titles[level] : titles[top] + ' ' + roman(level - top + 1);
}
function roman(n: number) {
  const marks: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, m] of marks) while (n >= v) { out += m; n -= v; }
  return out;
}
/** The board and the harbor rebuild open after the first delivered order of any kind: stall, sea buyer or fishmonger. */
export const boardOpen = (s: Save) => s.delivered > 0 || (s.captain?.eventOrders ?? 0) > 0 ||
  !!s.deliveredRunPair || !!s.fishmonger?.filled || !!s.waterDay?.orderFilled;
export const boardSlots = (level: number) => 3 + Number(level >= 3) + Number(level >= 6);
// Payouts grow for the first eight levels. Past that, renown brings titles and slots, not bigger multipliers.
export const payoutRate = (level: number) => 1 + 0.05 * Math.min(level, 8);
const kindBonus: Record<JobKind, number> = { haul: 1.35, trophy: 1.7, fresh: 1.5, pair: 1.45 };

/** Species the skipper has actually brought home. Ribbon is weighed and released, so it does not count. */
export function landedSpecies(s: Save) {
  return species.filter((k) => {
    const count = s.log[k]?.count ?? 0;
    return count > (k === 'thresher' ? s.ribbon?.count ?? 0 : 0);
  });
}
const batch = (k: Fish) => fish[k].value < 20 ? 3 : fish[k].value < 60 ? 2 : 1;
const round2 = (n: number) => Math.round(n * 100) / 100;

function pick(pool: Fish[], roll: number, level: number) {
  // Higher renown leans the board toward the more valuable species already landed.
  const sorted = [...pool].sort((a, b) => fish[a].value - fish[b].value);
  const r = (roll % 10007) / 10007;
  return sorted[Math.min(sorted.length - 1, Math.floor(Math.pow(r, 1 / (1 + level * 0.3)) * sorted.length))];
}

export function makeJob(s: Save, board: Board, level: number): Job | undefined {
  const pool = landedSpecies(s);
  if (!pool.length) return;
  const taken = new Set(board.jobs.map((j) => j.kind + j.want.map(([k]) => k).join()));
  for (let attempt = 0; attempt < 12; attempt++) {
    const roll = mix(s.seed ^ Math.imul(board.serial + 1, 0x9e3779b1) ^ Math.imul(attempt + 1, 0x85ebca6b));
    const kinds: JobKind[] = ['haul', 'haul', ...(level >= 1 ? ['trophy' as const] : []),
      ...(level >= 2 ? ['fresh' as const] : []), ...(level >= 3 && pool.length > 1 ? ['pair' as const] : [])];
    const kind = kinds[mix(roll + 1) % kinds.length];
    const first = seasonalPick(s.day, pool, mix(roll + 5), pick(pool, roll, level));
    let want: [Fish, number][] = [];
    let minKg: number | undefined;
    if (kind === 'haul') want = [[first, batch(first) + Number(level >= 4 && batch(first) > 1)]];
    else if (kind === 'fresh') want = [[first, Math.max(1, batch(first) - 1)]];
    else if (kind === 'trophy') {
      const [lo, hi] = fish[first].kg;
      const q = Math.min(0.85, 0.45 + 0.05 * level);
      minKg = round2(lo + (hi - lo) * q);
      want = [[first, 1]];
    } else {
      const second = pick(pool.filter((k) => k !== first), mix(roll + 2), level);
      want = [[first, Math.max(1, batch(first) - 1)], [second, 1]];
    }
    const key = kind + want.map(([k]) => k).join();
    if (taken.has(key)) continue;
    const base = want.reduce((sum, [k, n]) => sum + n * (minKg ? price(k, minKg) : fish[k].value), 0);
    const valuable = want.some(([k]) => fish[k].value >= 60);
    return {
      id: board.serial + 1,
      kind,
      client: clients[mix(roll + 3) % clients.length],
      want,
      ...(minKg ? { minKg } : {}),
      posted: s.day,
      due: s.day + 2 + (mix(roll + 4) % 3) + lighthouseDays(s),
      payout: Math.round(base * kindBonus[kind] * payoutRate(level) * innRate(s)),
      renown: 1 + Number(kind !== 'haul') + Number(valuable),
    };
  }
}

/** Drops expired jobs and posts new ones into empty slots. Returns the same save when nothing changed. */
export function refreshBoard(s: Save): Save {
  if (!boardOpen(s)) return s;
  const before = s.board ?? { renown: 0, delivered: 0, serial: 0, jobs: [] };
  let board: Board = { ...before, jobs: before.jobs.filter((j) => j.due >= s.day) };
  const slots = boardSlots(renownLevel(board.renown));
  while (board.jobs.length < slots) {
    const job = makeJob(s, board, renownLevel(board.renown));
    if (!job) break;
    board = { ...board, serial: job.id, jobs: [...board.jobs, job] };
  }
  if (s.board && board.serial === before.serial && board.jobs.length === before.jobs.length) return s;
  return { ...s, board };
}

const fits = (s: Save, job: Job, c: Catch) =>
  c.reserved === null && (!job.minKg || c.kg >= job.minKg) &&
  (job.kind !== 'fresh' || (s.lastLanding ?? []).includes(c.id));

/** The unreserved fish a job would take, cheapest first. Partial when the job cannot be filled yet. */
export function jobPicks(s: Save, job: Job) {
  return job.want.map(([k, n]) => s.stock
    .filter((c) => c.species === k && fits(s, job, c))
    .sort((a, b) => a.kg - b.kg)
    .slice(0, n));
}
export const jobReady = (s: Save, job: Job) =>
  jobPicks(s, job).every((list, i) => list.length >= job.want[i][1]);

export function deliverJob(s: Save, id: number): Save {
  const job = s.board?.jobs.find((j) => j.id === id);
  if (s.trip || !s.board || !job || job.due < s.day || !jobReady(s, job)) return s;
  const used = new Set(jobPicks(s, job).flat().map((c) => c.id));
  return {
    ...s,
    coins: s.coins + job.payout,
    stock: s.stock.filter((c) => !used.has(c.id)),
    board: { ...s.board, renown: s.board.renown + job.renown, delivered: s.board.delivered + 1,
      jobs: s.board.jobs.filter((j) => j.id !== id) },
  };
}

export function jobLine(job: Job) {
  const parts = job.want.map(([k, n]) => n + ' ' + fish[k].name.toLowerCase());
  const what = parts.join(' + ');
  if (job.kind === 'trophy') return '1 ' + fish[job.want[0][0]].name.toLowerCase() + ' of ' + job.minKg!.toFixed(2) + ' kg or more';
  if (job.kind === 'fresh') return what + ' from your latest trip';
  return what;
}
