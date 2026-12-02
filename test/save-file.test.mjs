import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../src/campaign.ts';
import { parseSave } from '../src/saveFile.ts';

test('a good save loads; damaged or unknown saves come back empty instead of throwing', () => {
  const good = JSON.stringify({ ...fresh(3), coins: 412 });
  assert.equal(parseSave(good).coins, 412);
  assert.equal(parseSave(good.slice(0, good.length / 2)), null, 'cut-off write');
  assert.equal(parseSave(''), null);
  assert.equal(parseSave('null'), null);
  assert.equal(parseSave('[]'), null);
  assert.equal(parseSave(JSON.stringify({ ...fresh(3), version: 2 })), null, 'save from a newer build');
  const { stock, ...noStock } = fresh(3);
  assert.equal(parseSave(JSON.stringify(noStock)), null, 'missing fields');
});
