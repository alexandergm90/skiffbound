import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, depart } from '../src/campaign.ts';
import { buyDecor, buyPennant, decorations, flyPennant, flying, ownsDecor, ownsPennant, pennants } from '../src/trimmings.ts';

const rich = () => ({ ...fresh(3), coins: 2000 });

test('a bought pennant is paid once and flown at once', () => {
  const s = buyPennant(rich(), 'kelp');
  assert.equal(s.coins, 2000 - pennants.kelp.cost);
  assert.ok(ownsPennant(s, 'kelp'));
  assert.equal(flying(s), 'kelp');
  assert.equal(buyPennant(s, 'kelp'), s);
  const both = buyPennant(s, 'harbor');
  assert.equal(flying(both), 'harbor');
  assert.equal(flying(flyPennant(both, 'kelp')), 'kelp');
  assert.equal(flying(flyPennant(both, null)), undefined);
  assert.equal(flyPennant(both, 'gilded'), both, 'only owned pennants fly');
});

test('decorations are bought once and need the coins', () => {
  const s = buyDecor(rich(), 'bunting');
  assert.ok(ownsDecor(s, 'bunting'));
  assert.equal(s.coins, 2000 - decorations.bunting.cost);
  assert.equal(buyDecor(s, 'bunting'), s);
  const poor = { ...fresh(3), coins: decorations.flowers.cost - 1 };
  assert.equal(buyDecor(poor, 'flowers'), poor);
});

test('nothing is bought at sea and unknown ids are ignored', () => {
  const s = { ...rich(), gear: ['motor'] };
  const away = depart(s, 'pier');
  assert.ok(away.trip);
  assert.equal(buyPennant(away, 'harbor'), away);
  assert.equal(buyDecor(away, 'flowers'), away);
  assert.equal(buyPennant(s, 'nope'), s);
  assert.equal(buyDecor(s, 'nope'), s);
});
