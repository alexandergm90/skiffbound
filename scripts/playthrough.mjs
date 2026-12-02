// A scripted skipper plays Skiffbound from a new save through the real game rules and reports the pace.
//   node --experimental-strip-types scripts/playthrough.mjs [days] [seed ...]
// Every trip is one fishing day. Fights run through the real fight model with a simple reel-and-ease thumb.
// The bot fishes the harbor, mouth, cove and estuary schools, the mackerel run and the Today at Sea buyers.
// It does not play the shed and ferry-sign puzzles, Outer Banks chapters, voyages or the shop.
import * as G from '../src/campaign.ts';
import { setHook, step } from '../src/fight.ts';
import { mackerelRunAt, patches, reedSchool, estuaryGate } from '../src/bay.ts';
import { capacity, fish, recipes, upgrades, waters, specialists } from '../src/catalog.ts';
import { boardOpen, deliverJob, jobReady, renownLevel } from '../src/board.ts';
import { build, buildingIds, canBuild, harborProgress, nextTier, readyWorks, works } from '../src/harbor.ts';
import { nextGoal } from '../src/goals.ts';
import { selectSurvey, fileSurvey, surveys, surveyLock } from '../src/surveys.ts';
import { mountTrophies } from '../src/trophies.ts';
import { grounds, windSign } from '../src/offshore.ts';
import { liftJig, soundingBuoys } from '../src/bell.ts';

// --casual plays like a newer skipper: one area per trip, and about one fish in four gets away.
const casual = process.argv.includes('--casual');
// --pack owns the Kelp Reach map pack from day 1 and fishes the reach when it pays best.
const pack = process.argv.includes('--pack');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const days = Number(args[0] ?? 90);
const seeds = args.slice(1).map(Number);
if (!seeds.length) seeds.push(11, 2026, 777);
const shopping = ['motor', 'jig', 'reel', 'cooler', 'ice'];
const bankTries = [];
const surveyOrder = ['silver', 'channel', 'reeds', 'reef', 'headland'];

/** Lands (or loses) the fight a cast just started, like a thumb that reels until the tension turns orange. */
function fightOut(s) {
  const f = { ...s.trip.fight };
  let held = true;
  for (let n = 0; n < 20000 && !['landed', 'escaped', 'early', 'missed', 'drifted'].includes(f.phase); n++) {
    if (f.jig && f.phase === 'cast') {
      // Lower to the ledge mark, give one short lift, then let it rest until the knock.
      if (f.jig.response === 'search' && f.jig.depth < f.jig.mark + 1) step(f, true);
      else { if (f.jig.response === 'search') f.jig = liftJig(f.jig, 50); step(f, false); }
      continue;
    }
    if (f.phase === 'bite') setHook(f);
    if (f.tension > 0.77) held = false;
    if (f.tension < 0.32) held = true;
    step(f, held);
  }
  const out = G.ready(G.checkpoint(s, f));
  return { s: out.trip?.fight ? { ...out, trip: { ...out.trip, fight: null } } : out, landed: f.phase === 'landed', phase: f.phase };
}

/** Species the skipper still wants: open orders, board jobs, the next harbor works, buyers and the active survey. */
function wants(s) {
  const want = {};
  const add = (k, n) => { want[k] = (want[k] ?? 0) + n; };
  for (const o of s.orders) for (const [k, n] of G.requirements(o)) add(k, Math.max(0, n - G.orderCount(s, o, k)));
  for (const j of s.board?.jobs ?? []) for (const [k, n] of j.want) add(k, n);
  const level = renownLevel(s.board?.renown ?? 0);
  for (const b of buildingIds) { const t = nextTier(s, b); if (t && t.renown <= level) for (const [k, n] of t.fish) add(k, n); }
  for (const q of G.seaOrderQuotes(s)) for (const k of q.terms.species.slice(0, 1)) add(k, q.terms.quantity);
  if (s.gear.includes('jig') && !(s.log.squid && s.log.arrowSquid)) { add('squid', 1); add('arrowSquid', 1); }
  return want;
}
function surveyTarget(s) {
  const id = s.surveys?.active;
  if (!id) return undefined;
  const step = surveys[id].steps[s.surveys.counts[id] ?? 0];
  return step && step.school;
}
const castable = (s, i) => { const p = patches[i]; return (pack || p.region !== 'kelp') && G.accessible(s, p.region); };
function bestSchool(s, tried, region) {
  const want = wants(s);
  let best = 0, score = -1;
  for (let i = 0; i < patches.length; i++) {
    if (!castable(s, i) || (region && patches[i].region !== region)) continue;
    const p = patches[i];
    const pool = [...waters[p.region].spots[p.spot], ...specialists[p.region][p.spot].filter((k) => fish[k].rig && s.gear.includes(fish[k].rig))];
    const v = pool.reduce((n, k) => n + (want[k] ? 30 : 0) + fish[k].value, 0) / pool.length - (tried[i] ?? 0) * 4;
    if (v > score) { score = v; best = i; }
  }
  return best;
}

function trip(s) {
  s = G.depart(s, 'pier');
  const id = s.trip.id, room = capacity(s);
  const tried = {};
  let casts = 0;
  // Story work on the Outer Banks comes first: it is what the goal card asks for once the permit is in hand.
  const depth = G.offshoreDepth(s);
  const bank = depth === 1 ? 'sounding' : depth === 2 && !s.bell?.galeReturned ? 'gale' : undefined;
  if (bank) {
    const rise = grounds[bank].rise;
    for (let n = 0; n < 8 && s.trip.bag.length < 2; n++, casts++) {
      // Cast upwind of the rise so the float drifts across it, as the chart shows.
      const point = { x: rise.x - windSign(s.day) * grounds[bank].drift * 2, y: rise.y };
      const next = G.castBankDrift(s, id, { x: point.x, y: point.y + 40, heading: 0 }, point);
      if (next === s) break;
      const out = fightOut(next); s = out.s; bankTries.push(out.phase);
    }
  }
  if (depth === 2 && s.bell?.surveying) soundingBuoys.forEach((b, i) => { s = G.takeSounding(s, id, { x: b.x + 20, y: b.y, heading: 0 }, i); });
  if (depth === 3 && !s.bell?.landedBest) for (let n = 0; n < 4 && !s.trip.bag.some((c) => s.stock.find((v) => v.id === c)?.species === 'tilefish'); n++, casts++) {
    const r = grounds.bell.rise;
    const next = G.jigAtBell(s, id, { x: r.x, y: r.y, heading: 0 });
    if (next === s) break;
    const out = fightOut(next); s = out.s; bankTries.push('jig:' + out.phase);
  }
  // The mackerel run next, while it passes the headland.
  if (G.runIsActive(s)) for (let t = 4; t < 40 && s.trip.bag.length < Math.min(room, 2) && casts < 6; t += 6, casts++) {
    const at = mackerelRunAt(t);
    const next = G.castMackerelRun(s, id, { x: at.x, y: at.y, heading: 0 }, t);
    if (next === s) continue;
    s = fightOut(next).s;
  }
  let region;
  while (s.trip.bag.length < room && casts < room * 3) {
    const survey = surveyTarget(s);
    const i = survey !== undefined && castable(s, survey) && (tried[survey] ?? 0) < 4 && (!region || patches[survey].region === region) ? survey : bestSchool(s, tried, region);
    if (casual) region ??= patches[i].region;
    tried[i] = (tried[i] ?? 0) + 1; casts++;
    const school = patches[i];
    const target = school.region === 'estuary' ? reedSchool(s.day) : { x: school.x, y: school.y };
    const boat = { x: target.x + 6, y: school.region === 'estuary' ? Math.max(target.y, estuaryGate + 20) : target.y + 6, heading: 0 };
    const next = G.castSchool(s, id, boat, i, target);
    if (next === s) { tried[i] += 10; continue; }
    // A casual skipper loses some fights: the cast still happened, but nothing comes aboard.
    if (casual && (Math.imul(next.seed, 2654435761) >>> 0) % 4 === 0) { s = { ...next, trip: { ...next.trip, fight: null } }; continue; }
    s = fightOut(next).s;
  }
  // Sailing into the cove is what earns the navigation stamp.
  if (G.accessible(s, 'cove')) s = G.savePose(s, id, { x: 320, y: 430, heading: 0 });
  return G.dock(s, id);
}

function port(s) {
  s = mountTrophies(s);
  if (s.surveys) for (const id of surveyOrder) s = fileSurvey(s, id);
  if (!s.surveys?.active) for (const id of surveyOrder) { if (s.surveys?.filed.includes(id) || surveyLock(s, id)) continue; s = selectSurvey(s, id); if (s.surveys?.active) break; }
  s = G.issuePermit(s);
  s = G.startSoundings(s);
  for (const o of [...s.orders]) {
    s = G.reserve(s, o.id, s.stock.filter((c) => c.reserved === null && c.species in recipes[o.recipe].fish).map((c) => c.id));
    const now = s.orders.find((v) => v.id === o.id);
    if (now && G.complete(s, now)) s = G.deliver(s, o.id);
  }
  for (const q of G.seaOrderQuotes(s)) if (q.ids.length === q.terms.quantity) s = G.deliverSeaOrder(s, q.day, q.buyer);
  const run = G.runOrderQuote(s);
  if (run?.ids.length === 2) s = G.deliverRunOrder(s, run.day);
  for (const j of [...(s.board?.jobs ?? [])]) if (jobReady(s, j)) s = deliverJob(s, j.id);
  for (const g of shopping) s = G.buy(s, g);
  // Build once the gear is bought, buying any missing fish at the market as the Rebuild screen offers.
  const level = renownLevel(s.board?.renown ?? 0);
  if (shopping.every((g) => s.gear.includes(g))) for (const b of buildingIds) s = canBuild(s, b, level) ? build(s, b, level) : build(s, b, level, true);
  else for (const b of readyWorks(s, level)) if (s.coins - nextTier(s, b).coins >= 60) s = build(s, b, level);
  // Keep what an order, job, buyer or harbor work still needs; sell the rest.
  const want = wants(s), keep = new Set();
  for (const c of [...s.stock].sort((a, b) => b.kg - a.kg)) {
    if (c.reserved !== null) continue;
    if ((want[c.species] ?? 0) > 0 || (c.headlandRun && G.runOrderQuote(s))) { keep.add(c.id); want[c.species] = (want[c.species] ?? 1) - 1; }
  }
  return G.sell(s, s.stock.filter((c) => c.reserved === null && !keep.has(c.id)).map((c) => c.id));
}

function play(seed) {
  let s = pack ? { ...G.fresh(seed), mapPack: true } : G.fresh(seed);
  const marks = [], goals = [];
  const seen = new Set();
  const mark = (key, label) => { if (!seen.has(key)) { seen.add(key); marks.push({ trip: goals.length, day: s.day, coins: s.coins, label }); } };
  let earned = 0, last = s.coins;
  for (let n = 1; n <= days; n++) {
    s = port(trip(s));
    earned += Math.max(0, s.coins - last); last = s.coins;
    const g = nextGoal(s);
    goals.push(g.id + ':' + g.title);
    if (Object.keys(s.log).length) mark('fish', 'First fish');
    if (G.kelpCharted(s)) mark('kelp', 'Kelp Reach charted');
    for (const c of [100, 500, 1000, 3000]) if (s.coins >= c) mark('coins' + c, 'Purse reaches ' + c);
    if (boardOpen(s)) mark('board', 'First order delivered · Board and Rebuild open');
    for (const gear of shopping) if (s.gear.includes(gear)) mark(gear, 'Bought ' + upgrades[gear].name);
    if (s.captain?.coveReturn) mark('cove', 'Sheltered Cove visited');
    if (s.milestone) mark('coveTable', 'Cove Table delivered');
    for (const id of s.surveys?.filed ?? []) mark('survey' + id, 'Survey filed: ' + surveys[id].name);
    if (G.deliveredPair(s)) mark('run', 'Run order filled');
    if (G.accessible(s, 'estuary')) mark('estuary', 'Lantern Estuary open');
    const book = G.captainStamps(s);
    if (book.seamanship >= 2) mark('seaman', 'Seamanship stamp');
    if (book.orders >= 3) mark('trade', 'Trade stamp');
    if (s.captain?.permit) mark('permit', 'Offshore Permit claimed');
    if (G.offshoreDepth(s) >= 2) mark('gale', 'Gale Cut open (2 Sounding Bank fish)');
    if (s.bell?.galeReturned) mark('galeFish', 'Gale Cut fish landed');
    if (s.bell?.charted) mark('bell', 'Bell Buoy Drop charted');
    if (s.bell?.landedBest) mark('tile', 'Golden tilefish landed');
    for (let lv = 1; lv <= renownLevel(s.board?.renown ?? 0); lv++) mark('renown' + lv, 'Renown level ' + lv);
    for (let w = 1; w <= harborProgress(s); w++) mark('works' + w, 'Harbor works ' + w + '/15');
  }
  // Stretches where the goal card asked for the same thing trip after trip.
  const stalls = [];
  for (let i = 0, j = 0; i < goals.length; i = j) {
    while (j < goals.length && goals[j] === goals[i]) j++;
    // From Needle Reef on, the story needs echo scans and other moves this bot does not make.
    if (j - i >= 8 && !goals[i].startsWith('journal:')) stalls.push({ from: i + 1, trips: j - i, goal: goals[i].split(':')[1] });
    if (goals[i].startsWith('journal:') && !marks.some((m) => m.label.startsWith('Bot story ends'))) marks.push({ trip: i + 1, day: '', coins: '', label: 'Bot story ends at "' + goals[i].split(':')[1] + '"; it keeps fishing for the rebuild' });
  }
  const blocked = buildingIds.map((b) => ({ b, t: nextTier(s, b) })).filter(({ t }) => t)
    .map(({ b, t }) => works[b].name + ' L' + ((s.harbor?.[b] ?? 0) + 1) + ': ' + t.coins + ' coins, renown ' + t.renown + ', ' + t.fish.map(([k, n]) => n + ' ' + fish[k].name.toLowerCase() + (s.log[k] ? '' : ' (never caught)')).join(', '));
  return { seed, s, marks, stalls, blocked, earned };
}

for (const seed of seeds) {
  bankTries.length = 0;
  const { s, marks, stalls, blocked, earned } = play(seed);
  console.log('\n=== Seed ' + seed + (casual ? ' · casual' : '') + (pack ? ' · map pack' : '') + ' · ' + days + ' trips · ended on day ' + s.day + ' with ' + s.coins + ' coins (' + Math.round(earned / days) + ' coins earned per trip)');
  for (const m of marks) console.log('  trip ' + String(m.trip).padStart(3) + '  day ' + String(m.day).padStart(3) + '  ' + String(m.coins).padStart(5) + 'c  ' + m.label);
  console.log('  Goal card now: ' + nextGoal(s).title + ' — ' + nextGoal(s).detail.replace(/\n/g, ' / '));
  console.log('  Stamps: seamanship ' + G.captainStamps(s).seamanship + '/2, orders ' + G.captainStamps(s).orders + '/3 · renown ' + (s.board?.renown ?? 0) + ' (level ' + renownLevel(s.board?.renown ?? 0) + ')');
  if (stalls.length) for (const x of stalls) console.log('  STALL  trips ' + x.from + '–' + (x.from + x.trips - 1) + ': "' + x.goal + '" for ' + x.trips + ' trips');
  const tally = bankTries.reduce((m, p) => ({ ...m, [p]: (m[p] ?? 0) + 1 }), {});
  if (bankTries.length) console.log('  Outer Banks fights: ' + JSON.stringify(tally));
  console.log('  Next harbor works:'); for (const b of blocked) console.log('    ' + b);
}
