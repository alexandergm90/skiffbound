import test from 'node:test';
import assert from 'node:assert/strict';
import { buyers, buyerFor, seaEvents } from '../src/seaFinds.ts';
import { fish, price } from '../src/catalog.ts';
import { fresh, depart, dock, enterBay, seaOrderQuotes, deliverSeaOrder, buy } from '../src/campaign.ts';

const reload = (s) => enterBay(JSON.parse(JSON.stringify(s)));
const catchOf = (id, species, reserved = null) => ({ id, species, kg: fish[species].kg[0], reserved });
function squidDay() {
  const s = fresh(19);
  return { ...s, waterDay: { ...s.waterDay, event: 'squid' } };
}
function returnFromTrip(s, casts) {
  const atSea = depart(s, 'pier');
  return dock({ ...atSea, trip: { ...atSea.trip, casts } }, atSea.trip.id);
}

test('each buyer targets fish found at its event and pays more than selling the best eligible catch', () => {
  const seen = new Set();
  for (const [event, water] of Object.entries(seaEvents)) {
    for (const roll of [0, 256]) {
      const id = buyerFor({ event, roll });
      if (event === 'cargo') { assert.equal(id, undefined); continue; }
      seen.add(id);
      const b = buyers[id];
      for (const k of b.species) {
        assert.ok(water.fish.includes(k));
        assert.equal(b.rig, fish[k].rig);
        assert.ok(b.payout > b.quantity * price(k, fish[k].kg[1]));
      }
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(buyers).sort());
});

test('a squid buyer survives a worked return, honors reservations and pays once alongside the new buyer', () => {
  const s = { ...squidDay(), stock: [catchOf(4, 'squid', 1), catchOf(5, 'arrowSquid'), catchOf(6, 'squid')] };
  const [offer] = seaOrderQuotes(s);
  assert.deepEqual(offer.ids, [6, 5]);
  const underway = depart(s, 'pier');
  assert.equal(deliverSeaOrder(underway, 1, 'calamari'), underway);
  const docked = reload(returnFromTrip(s, 1));
  assert.deepEqual(seaOrderQuotes(docked).find((o) => o.day === 1), offer);
  assert.equal(deliverSeaOrder(docked, 1, 'shark'), docked);
  const paid = reload(deliverSeaOrder(docked, 1, 'calamari'));
  assert.equal(paid.coins, 78);
  assert.deepEqual(paid.stock, [s.stock[0]]);
  assert.deepEqual(paid.orders, s.orders);
  assert.equal(deliverSeaOrder(paid, 1, 'calamari'), paid);
  assert.deepEqual(seaOrderQuotes(paid), seaOrderQuotes(docked).filter((o) => o.day !== 1));
});

test('an empty trip keeps the posting, paid offers stay filled, and stale or short deliveries spend nothing', () => {
  const s = { ...squidDay(), coins: 34, stock: [catchOf(7, 'squid')] };
  const rigged = buy(s, 'jig');
  assert.deepEqual(seaOrderQuotes(returnFromTrip(rigged, 0)), seaOrderQuotes(s));
  assert.equal(deliverSeaOrder(rigged, 1, 'calamari'), rigged);
  const full = { ...rigged, stock: [...s.stock, catchOf(8, 'squid'), catchOf(9, 'arrowSquid')] };
  const paid = reload(deliverSeaOrder(full, 1, 'calamari'));
  assert.equal(seaOrderQuotes(paid).length, 0);
  assert.deepEqual(paid.stock.map((c) => c.id), [9]);
  assert.equal(returnFromTrip(paid, 1).returnOrder, null);
  const expired = returnFromTrip(returnFromTrip(full, 1), 1);
  assert.ok(seaOrderQuotes(expired).every((o) => o.day !== 1));
  assert.equal(deliverSeaOrder(expired, 1, 'calamari'), expired);
});

test('regular customers rotate through pier catches and request trout only after the estuary opens', () => {
  for (const estuary of [false, true]) {
    let s = { ...fresh(8), delivered: 1, deliveredRunPair: estuary, surveys: { counts: {}, filed: estuary ? ['silver'] : [] } };
    const seen = new Set();
    for (let n = 0; n < 30; n++) {
      s = returnFromTrip(s, 1);
      seen.add(s.orders[0].recipe);
    }
    assert.ok(seen.has('pierPlate'));
    assert.equal(seen.has('reedTrout'), estuary);
  }
});
