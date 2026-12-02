import test from 'node:test';
import assert from 'node:assert/strict';
import { accessible, captainStamps, depart, enterBay, offshoreDepth, reefCharted } from '../src/campaign.ts';
import { chapters, chapterSave, tools } from '../src/devPresets.ts';
import { boardOpen, renownLevel } from '../src/board.ts';
import { voyageOpen } from '../src/voyage.ts';
import { calendar } from '../src/seasons.ts';

test('every chapter save survives a reload and can set sail', () => {
  let day = 0;
  for (const { id } of chapters) {
    const s = chapterSave(id);
    assert.equal(s.version, 1);
    assert.ok(s.day >= day, id + ' moves the calendar forward');
    day = s.day;
    assert.deepEqual(enterBay(JSON.parse(JSON.stringify(s))), s);
    assert.ok(depart(s, 'pier').trip, id + ' can depart');
  }
});

test('chapters unlock what they promise', () => {
  assert.equal(boardOpen(chapterSave('fresh')), false);
  assert.ok(boardOpen(chapterSave('harbor')) && chapterSave('harbor').board.jobs.length > 0);
  assert.ok(accessible(chapterSave('cove'), 'cove'));
  assert.ok(accessible(chapterSave('estuary'), 'estuary'));
  const banks = chapterSave('banks');
  assert.ok(captainStamps(banks).ready && voyageOpen(banks) && accessible(banks, 'banks'));
  assert.equal(offshoreDepth(chapterSave('bell')), 3);
  assert.ok(reefCharted(chapterSave('reef')));
  assert.ok(chapterSave('longfin').flats.pole);
  assert.ok(chapterSave('oyster').pilings.lantern);
  assert.ok(chapterSave('pilings').pilings.charted);
  const endless = chapterSave('endless');
  assert.equal(renownLevel(endless.board.renown), 6);
  assert.equal(endless.board.jobs.length, 5);
});

test('tools change the save and the legend voyage offers legend water next', () => {
  const s = chapterSave('banks');
  assert.equal(tools.coins(s).coins, s.coins + 500);
  assert.equal(tools.nextDay(s).day, s.day + 1);
  assert.equal(calendar(tools.nextSeason(s).day).index, calendar(s.day).index + 1);
  assert.equal(calendar(tools.nextSeason(s).day).day, 1);
  assert.equal(tools.fillTray(s).stock.length, s.stock.length + 6);
  const v = tools.legendVoyage(s).voyage;
  assert.equal(v.leg, 4);
  assert.ok(v.choices.some((c) => c.kind === 'legend'));
});
