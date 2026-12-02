export const soundingBuoys = [
  { name: 'West Spar', x: 278, y: -513, meters: 36 },
  { name: 'North Spar', x: 406, y: -743, meters: 54 },
] as const;
export const soundingReach = 63;
export const recordBounty = 45;
export const ledgeDepth = (day: number) => 25 + ((day * 7) % 14) + ((day * 3) % 5);
export type Jig = {
  depth: number;
  mark: number;
  response: 'search' | 'following' | 'scattered' | 'knock';
  rest: number;
};
export const newJig = (day: number): Jig => ({ depth: 0, mark: ledgeDepth(day), response: 'search', rest: 0 });
export function liftJig(jig: Jig, stroke: number): Jig {
  if (!Number.isFinite(stroke) || stroke < 12 || jig.response === 'knock') return jig;
  const lift = Math.min(12, stroke / 21);
  const close = Math.abs(jig.depth - jig.mark) <= 4;
  const response = close && stroke <= 76 ? 'following' : close || jig.response === 'following' ? 'scattered' : 'search';
  return { ...jig, depth: Math.max(0, jig.depth - lift), response, rest: 0 };
}
export function advanceJig(jig: Jig, lowering: boolean, dt: number): Jig {
  if (lowering) return { ...jig, depth: Math.min(50, jig.depth + 8 * dt), response: 'search', rest: 0 };
  if (jig.response !== 'following' && jig.response !== 'scattered') return jig;
  const rest = jig.rest + dt;
  const response = jig.response === 'following' && rest >= .85 ? 'knock'
    : jig.response === 'scattered' && rest > 1.4 ? 'search' : jig.response;
  return { ...jig, rest, response };
}
