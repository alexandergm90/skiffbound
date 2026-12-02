import test from 'node:test';
import assert from 'node:assert/strict';
import { berth, cameraFor, follow, harborLean, harborShift, launchBoat, viewWidth } from '../src/bay.ts';
import { harborSites } from '../src/bay.ts';

test('the camera leans west at Old Harbor so every rebuilt building is on screen at the berth', () => {
  const cam = cameraFor(berth);
  const left = cam.x - viewWidth / 2;
  for (const [id, site] of Object.entries(harborSites)) {
    // Sites are centred on x. At least 85% of each building is inside the left edge of the view.
    assert.ok(site.x + site.w / 2 - left >= site.w * 0.85, id + ' is mostly on screen');
  }
  // The berth itself stays well inside the view.
  assert.ok(berth.x < cam.x + viewWidth / 2 - 40);
});

test('the lean fades out away from the harbor and the camera settles on it', () => {
  assert.equal(harborShift(harborLean.top - harborLean.fade - 1), 0);
  assert.equal(harborShift(harborLean.bottom + harborLean.fade + 1), 0);
  assert.equal(harborShift(1800), harborLean.shift);
  assert.ok(harborShift(harborLean.top - harborLean.fade / 2) > 0 && harborShift(harborLean.top - harborLean.fade / 2) < harborLean.shift);
  const b = launchBoat(berth), cam = { x: berth.x, y: berth.y };
  for (let i = 0; i < 600; i++) follow(cam, b, 1 / 60);
  assert.ok(Math.abs(cam.x - cameraFor(berth).x) < 0.5);
});
