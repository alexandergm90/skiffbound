import test from 'node:test';
import assert from 'node:assert/strict';
import { fish, price, species } from '../src/catalog.ts';

test('heavier fish sell for more: 75% of value at the lightest, 125% at the heaviest', () => {
  for (const k of species) {
    const [lo, hi] = fish[k].kg, v = fish[k].value;
    assert.equal(price(k, lo), Math.round(v * 0.75));
    assert.equal(price(k, hi), Math.round(v * 1.25));
    assert.equal(price(k, (lo + hi) / 2), v, 'an average fish sells at its listed value');
    assert.ok(price(k, hi) > price(k, lo));
  }
  assert.ok(price('bluefin', 285) - price('bluefin', 65) >= 70);
});

test('weights outside the range are clamped', () => {
  assert.equal(price('mackerel', 0), price('mackerel', fish.mackerel.kg[0]));
  assert.equal(price('mackerel', 99), price('mackerel', fish.mackerel.kg[1]));
});
