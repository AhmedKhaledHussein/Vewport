import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog, getProfile} from '../src/device-profiles.js';
import {alignPositions, distributePositions, physicalMetrics, snapPosition} from '../src/physical-scale.js';

const catalog = buildCatalog([]);

test('curated profiles keep viewport and physical specifications separate', () => {
  const iphone = getProfile('iPhone 15', catalog);
  assert.equal(iphone.viewport.width, 393);
  assert.equal(iphone.viewport.dpr, 3);
  assert.equal(iphone.physical.outerWidthMm, 71.6);
  assert.equal(iphone.shell.frameStyle, 'iphone');
  assert.equal(iphone.metadata.accuracy, 'verified');
});

test('physical metrics cover the display without changing viewport dimensions', () => {
  const phone = getProfile('iPhone 15', catalog);
  const tablet = getProfile('iPad (10th gen)', catalog);
  const phoneMetrics = physicalMetrics(phone, false, .6);
  const tabletMetrics = physicalMetrics(tablet, false, .6);
  assert.ok(tabletMetrics.outerWidth > phoneMetrics.outerWidth);
  assert.ok(tabletMetrics.outerHeight > phoneMetrics.outerHeight);
  assert.equal(phoneMetrics.displayLeft, 1.6 * 0.6);
  assert.equal(phoneMetrics.displayTop, 1.5 * 0.6);
  assert.ok(phoneMetrics.displayRadius > 0);
  assert.ok(phoneMetrics.contentWidth >= phoneMetrics.displayWidth);
  assert.ok(phoneMetrics.contentHeight >= phoneMetrics.displayHeight);
  assert.equal(phone.viewport.width, 393);
  assert.equal(phone.viewport.height, 852);
  assert.ok(phoneMetrics.contentScale > 0);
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
