import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, depart } from '../src/campaign.ts';
import { coinPacks, creditMemory, creditPurchase, lockerID, mapPackID, wasCredited } from '../src/shop.ts';

test('a coin pack credits its coins once per transaction', () => {
  const s = { ...fresh(3), coins: 10 };
  const paid = creditPurchase(s, '1001', coinPacks.medium.id);
  assert.equal(paid.coins, 1510);
  assert.ok(wasCredited(paid, '1001'));
  assert.equal(creditPurchase(paid, '1001', coinPacks.medium.id), paid, 'a redelivered transaction pays nothing');
  assert.equal(creditPurchase(paid, '1002', coinPacks.large.id).coins, 5510);
});

test('unknown products, non-consumables and empty IDs credit nothing', () => {
  const s = fresh(3);
  for (const id of [lockerID, mapPackID, 'games.example.other']) assert.equal(creditPurchase(s, '7', id), s);
  assert.equal(creditPurchase(s, '', coinPacks.small.id), s);
});

test('coins arrive at sea too, and the memory of credited IDs is bounded', () => {
  const away = depart({ ...fresh(3), gear: ['motor'] }, 'pier');
  assert.equal(creditPurchase(away, '9', coinPacks.small.id).coins, away.coins + 500);
  let s = fresh(3);
  for (let i = 0; i < creditMemory + 20; i++) s = creditPurchase(s, String(i), coinPacks.small.id);
  assert.equal(s.credited.length, creditMemory);
  assert.ok(wasCredited(s, String(creditMemory + 19)));
});

test('product IDs keep the shipped bundle prefix and the Deck Locker ID never changes', () => {
  assert.equal(lockerID, 'games.charged.skiffbound.decklocker');
  for (const id of [mapPackID, ...Object.values(coinPacks).map((p) => p.id)]) assert.match(id, /^games\.charged\.skiffbound\./);
});
