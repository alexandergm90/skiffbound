import type { Save } from './campaign.ts';

// Cosmetics bought with spare coins: a pennant flown from the skiff's bow, and decorations around Old Harbor.
// They change nothing in play. Purchases happen at the pier only, never on a trip or a voyage.
export type Pennant = 'harbor' | 'kelp' | 'sunrise' | 'chequer' | 'swallow' | 'gilded';
export type Decor = 'flowers' | 'lanterns' | 'bunting';
export interface Trimmings { pennants: Pennant[]; flying?: Pennant; decor: Decor[] }

export interface PennantStyle { name: string; cost: number; colors: [string, string]; shape: 'plain' | 'stripe' | 'star' | 'chequer' | 'swallow' }
export const pennants: Record<Pennant, PennantStyle> = {
  harbor: { name: 'Harbor red', cost: 80, colors: ['#c8483a', '#fff1d2'], shape: 'plain' },
  kelp: { name: 'Kelp stripe', cost: 160, colors: ['#1f7a5e', '#f1e2bb'], shape: 'stripe' },
  sunrise: { name: 'Sunrise star', cost: 300, colors: ['#e9a23b', '#fff4d0'], shape: 'star' },
  chequer: { name: 'Signal chequer', cost: 450, colors: ['#22384f', '#f6ecd6'], shape: 'chequer' },
  swallow: { name: 'Navy swallowtail', cost: 600, colors: ['#25406b', '#e0533a'], shape: 'swallow' },
  gilded: { name: 'Gilded swallowtail', cost: 950, colors: ['#d8a74a', '#3a2a14'], shape: 'swallow' },
};
export const pennantIds = Object.keys(pennants) as Pennant[];

export const decorations: Record<Decor, { name: string; cost: number; blurb: string }> = {
  flowers: { name: 'Flower boxes', cost: 250, blurb: 'Window boxes of sea thrift along the harbor front.' },
  lanterns: { name: 'Pier lanterns', cost: 450, blurb: 'Brass lanterns on posts down the length of the pier.' },
  bunting: { name: 'Festival bunting', cost: 700, blurb: 'Strings of bright flags from the lighthouse to the inn.' },
};
export const decorIds = Object.keys(decorations) as Decor[];

const trimmings = (s: Save): Trimmings => s.trimmings ?? { pennants: [], decor: [] };
export const ownsPennant = (s: Save, p: Pennant) => trimmings(s).pennants.includes(p);
export const ownsDecor = (s: Save, d: Decor) => trimmings(s).decor.includes(d);
export const flying = (s: Save): Pennant | undefined => s.trimmings?.flying;
const docked = (s: Save) => !s.trip && !s.voyage;

/** Buys a pennant and runs it up at once. */
export function buyPennant(s: Save, p: Pennant): Save {
  const t = trimmings(s), cost = pennants[p]?.cost;
  if (!cost || !docked(s) || t.pennants.includes(p) || s.coins < cost) return s;
  return { ...s, coins: s.coins - cost, trimmings: { ...t, pennants: [...t.pennants, p], flying: p } };
}
/** Flies an owned pennant, or none. */
export function flyPennant(s: Save, p: Pennant | null): Save {
  const t = trimmings(s);
  if (!docked(s) || (p && !t.pennants.includes(p)) || (t.flying ?? null) === p) return s;
  const { flying: _, ...rest } = t;
  return { ...s, trimmings: p ? { ...t, flying: p } : rest };
}
export function buyDecor(s: Save, d: Decor): Save {
  const t = trimmings(s), cost = decorations[d]?.cost;
  if (!cost || !docked(s) || t.decor.includes(d) || s.coins < cost) return s;
  return { ...s, coins: s.coins - cost, trimmings: { ...t, decor: [...t.decor, d] } };
}
