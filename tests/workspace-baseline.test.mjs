import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeDevice, buildCatalog} from '../src/device-profiles.js';
import {calculateFitScale, physicalMetrics} from '../src/physical-scale.js';

test('custom viewport and DPR survive a workspace JSON round trip', () => {
  const original = normalizeDevice({
    id: 'custom-test', name: 'Custom test', group: 'Phone', width: 410, height: 808, dpr: 2.625, touch: true,
  });
  const saved = JSON.parse(JSON.stringify({slots: [{d: original}]}));
  const restored = normalizeDevice(saved.slots[0].d);
  assert.deepEqual(restored.viewport, saved.slots[0].d.viewport);
  assert.equal(restored.viewport.userAgent, original.viewport.userAgent);
  assert.equal(restored.viewport.dpr, 2.625);
  assert.equal(restored.touch, true);
  restored.viewport.width = 500;
  assert.equal(saved.slots[0].d.viewport.width, 410);
});

test('physical bezel rotates clockwise independently of CSS viewport dimensions', () => {
  const profile = normalizeDevice({id: 'custom-test', name: 'Custom test', width: 400, height: 800});
  profile.physical.bezel = {top: 1, right: 2, bottom: 3, left: 4};
  assert.deepEqual(physicalMetrics(profile, true).bezel, {top: 4, right: 1, bottom: 2, left: 3});
  assert.deepEqual(physicalMetrics(profile, true).viewport, {width: 800, height: 400});
});

test('fit scale drops with a tighter canvas', () => {
  const devices = buildCatalog().slice(0, 4);
  const small = calculateFitScale(devices, {width: 420, height: 320});
  assert.ok(small < calculateFitScale(devices, {width: 1500, height: 900}));
  assert.ok(small >= 0.16);
});
