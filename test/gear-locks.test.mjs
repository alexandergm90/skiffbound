import test from 'node:test';
import assert from 'node:assert/strict';
import { buy, fresh, gearLock } from '../src/campaign.ts';

const rich = (extra = {}) => ({ ...fresh(3), coins: 1000, ...extra });

test('the wire leader waits for a blue shark landed on live bait', () => {
  const s = rich();
  assert.ok(gearLock(s, 'leader'));
  assert.equal(buy(s, 'leader'), s);
  const stamped = rich({ captain: { baitShark: true } });
  assert.equal(gearLock(stamped, 'leader'), undefined);
  assert.ok(buy(stamped, 'leader').gear.includes('leader'));
});

test('the offshore rod waits for the Offshore Permit', () => {
  const s = rich({ captain: { baitShark: true } });
  assert.ok(gearLock(s, 'offshore'));
  assert.equal(buy(s, 'offshore'), s);
  const permitted = rich({ captain: { permit: true } });
  assert.equal(gearLock(permitted, 'offshore'), undefined);
  assert.equal(buy(permitted, 'offshore').coins, 1000 - 195);
});

test('other parts stay open and parts already owned are never locked', () => {
  const s = rich();
  for (const g of ['motor', 'reel', 'cooler', 'ice', 'jig']) assert.equal(gearLock(s, g), undefined);
  const old = rich({ gear: ['leader', 'offshore'] });
  assert.equal(gearLock(old, 'leader'), undefined);
  assert.equal(gearLock(old, 'offshore'), undefined);
});
