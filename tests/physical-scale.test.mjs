import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog, getProfile, panelDimensions, validateDeviceProfile} from '../src/device-profiles.js';
import {alignPositions, distributePositions, physicalMetrics, snapPosition} from '../src/physical-scale.js';

const catalog = buildCatalog([]);

test('curated profiles keep browser viewport and physical specifications independent', () => {
  const iphone = getProfile('iPhone 15', catalog);
  assert.equal(iphone.viewport.width, 393);
  assert.equal(iphone.viewport.height, 852);
  assert.equal(iphone.viewport.dpr, 3);
  assert.equal(iphone.physical.outerWidthMm, 71.6);
  assert.equal(iphone.physical.outerHeightMm, 147.6);
  assert.equal(iphone.shell.frameStyle, 'iphone');
  assert.equal(iphone.metadata.accuracy, 'verified');
  assert.equal(validateDeviceProfile(iphone).valid, true);
});

test('display panel dimensions are derived from the manufacturer diagonal and native resolution', () => {
  const panel = panelDimensions(6.12, {width: 1179, height: 2556});
  assert.ok(panel.width > 64 && panel.width < 67);
  assert.ok(panel.height > 139 && panel.height < 143);
  assert.ok(Math.abs(panel.width / panel.height - 1179 / 2556) < 0.0001);
});

test('physical metrics preserve the complete viewport without cropping or distortion', () => {
  const phone = getProfile('iPhone 15', catalog);
  const metrics = physicalMetrics(phone, false, .6);
  assert.equal(metrics.physicalAvailable, true);
  assert.equal(metrics.outerWidth, 71.6 * .6);
  assert.equal(metrics.outerHeight, 147.6 * .6);
  assert.ok(metrics.contentWidth <= metrics.displayWidth);
  assert.ok(metrics.contentHeight <= metrics.displayHeight);
  assert.ok(metrics.contentOffsetX >= 0);
  assert.ok(metrics.contentOffsetY >= 0);
  assert.ok(metrics.displayRadius > 0);
  assert.ok(metrics.contentScale > 0);
  assert.equal(metrics.pixelWidth, 1179);
  assert.equal(metrics.pixelHeight, 2556);
  assert.ok(Math.abs(metrics.contentWidth / metrics.contentHeight - 393 / 852) < 0.0001);
  assert.equal(phone.viewport.width, 393);
  assert.equal(phone.viewport.height, 852);
});

test('rotation swaps shell, display and viewport axes without mutating the profile', () => {
  const phone = getProfile('iPhone 15', catalog);
  const metrics = physicalMetrics(phone, true, .6);
  assert.equal(metrics.viewport.width, 852);
  assert.equal(metrics.viewport.height, 393);
  assert.equal(metrics.outer.width, 147.6);
  assert.equal(metrics.outer.height, 71.6);
  assert.equal(phone.viewport.width, 393);
  assert.equal(phone.viewport.height, 852);
});

test('profiles without manufacturer dimensions are explicitly viewport-only', () => {
  const preset = getProfile('Windows Laptop 14', catalog);
  assert.equal(preset.metadata.physicalAccuracy, 'unknown');
  assert.equal(validateDeviceProfile(preset).physicalAvailable, false);
  const metrics = physicalMetrics(preset, false, .6);
  assert.equal(metrics.physicalAvailable, false);
  assert.equal(metrics.accuracy, 'unknown');
  assert.equal(metrics.contentWidth / metrics.contentHeight, preset.viewport.width / preset.viewport.height);
});

test('invalid physical profiles cannot silently exceed their shell', () => {
  const valid = getProfile('iPhone 15', catalog);
  const invalid = structuredClone(valid);
  invalid.physical.displayWidthMm = invalid.physical.outerWidthMm + 1;
  assert.equal(validateDeviceProfile(invalid).valid, false);
});

test('snap and alignment use canvas coordinates rather than viewport coordinates', () => {
  assert.deepEqual(snapPosition({x: 43, y: 77}, {grid: 16}), {x: 48, y: 80});
  assert.deepEqual(alignPositions([{id: 'a', x: 4, y: 22}, {id: 'b', x: 80, y: 12}], 'horizontal').map(item => item.y), [12, 12]);
  assert.deepEqual(alignPositions([{id: 'a', x: 4, y: 22}, {id: 'b', x: 80, y: 12}], 'vertical').map(item => item.x), [4, 4]);
});

test('distribution preserves order and gives equal gaps', () => {
  const result = distributePositions([
    {id: 'a', x: 0, y: 0, width: 100, height: 40},
    {id: 'b', x: 180, y: 0, width: 80, height: 40},
    {id: 'c', x: 460, y: 0, width: 120, height: 40},
  ], 'horizontal');
  assert.deepEqual(result.map(item => item.id), ['a', 'b', 'c']);
  assert.equal(result[1].x - (result[0].x + result[0].width), result[2].x - (result[1].x + result[1].width));
});

test('matching Playwright descriptors enrich curated profiles with a real user agent', () => {
  const enriched = buildCatalog([{id: 'iPhone 15', name: 'iPhone 15', width: 390, height: 844, dpr: 3, touch: true, mobile: true, userAgent: 'Vewport Test UA'}]);
  const profile = getProfile('iPhone 15', enriched);
  assert.equal(profile.viewport.userAgent, 'Vewport Test UA');
  assert.equal(profile.viewport.width, 390);
  assert.equal(profile.viewport.height, 844);
  assert.equal(profile.viewport.hasTouch, true);
  assert.equal(profile.viewport.isMobile, true);
});
