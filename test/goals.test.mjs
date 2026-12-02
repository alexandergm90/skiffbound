import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/campaign.ts';
import { chapters, chapterSave } from '../src/devPresets.ts';
import { dismissTip, nextGoal, nextTip, sideGoal } from '../src/goals.ts';

test('a new skipper is told to catch a fish, then to fill an order', () => {
  const s = G.fresh(3);
  assert.equal(nextGoal(s).id, 'firstFish');
  const caught = { ...s, log: { mackerel: { firstDay: 1, firstKg: 0.5, best: 0.5, count: 1 } } };
  const g = nextGoal(caught);
  assert.equal(g.id, 'firstOrder');
  assert.match(g.detail, /wants 0\//);
  assert.equal(sideGoal(caught), undefined, 'nothing on the side before the board opens');
});

test('every chapter save names a goal, and the story goals move forward', () => {
  const ids = chapters.map((c) => nextGoal(chapterSave(c.id)).id);
  for (const [i, c] of chapters.entries()) {
    const g = nextGoal(chapterSave(c.id));
    assert.ok(g.title && g.detail, c.id + ' has a goal');
  }
  assert.equal(ids[0], 'firstFish');
  assert.equal(ids[1], 'motor', 'after the first delivery the outboard is next');
  assert.equal(ids.at(-2), 'rebuild', 'with the story told, the harbor rebuild is the long game');
  const s = chapterSave('endless');
  const built = { ...s, harbor: { market: 3, smokehouse: 3, inn: 3, lighthouse: 3, chandlery: 3 } };
  assert.equal(nextGoal(built).id, 'legend', 'a finished harbor points at the long game');
  // Each story chapter asks for something new.
  const story = chapters.slice(0, -1).map((c) => nextGoal(chapterSave(c.id)).title);
  assert.equal(new Set(story).size, story.length);
});

test('the permit goal lists the stamps until they are earned', () => {
  const s = chapterSave('estuary');
  const g = nextGoal(s);
  assert.ok(['stamps', 'permit'].includes(g.id), g.id);
  if (g.id === 'stamps') assert.match(g.detail, /Trade/);
});

test('one-time tips show once each', () => {
  const s = chapterSave('harbor');
  const tip = nextTip(s);
  assert.equal(tip?.id, 'tip:board');
  const seen = dismissTip(s, tip.id);
  assert.notEqual(nextTip(seen)?.id, 'tip:board');
  assert.equal(dismissTip(seen, tip.id), seen);
});

test('the side goal points at the shed until the bell hangs', () => {
  const s = { ...chapterSave('harbor'), shed: undefined };
  assert.equal(sideGoal(s)?.id, 'shed');
  assert.equal(sideGoal(chapterSave('harbor'))?.id, 'sign', 'the hung bell leads on to the ferry sign');
});
