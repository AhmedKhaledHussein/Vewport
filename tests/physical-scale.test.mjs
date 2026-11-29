import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog, getProfile, panelDimensions, validateDeviceProfile} from '../src/device-profiles.js';
import {alignPositions, arrangeDevices, boundsForRects, calculateFitScale, distributePositions, fitPanelToShell, physicalMetrics, rectsOverlap, resolveRectCollisions, smartAlignment, snapPosition, zoomPanAtPoint} from '../src/physical-scale.js';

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


test('layout bounds include every device and smart alignment exposes usable guides', () => {
  const bounds = boundsForRects([
    {id: 'a', x: 10, y: 20, width: 100, height: 80},
    {id: 'b', x: 150, y: 5, width: 60, height: 40},
  ]);
  assert.deepEqual(bounds, {left: 10, top: 5, right: 210, bottom: 100, width: 200, height: 95});
  const alignment = smartAlignment(
    {x: 104, y: 96, width: 80, height: 60},
    [{x: 100, y: 100, width: 80, height: 60}],
    8,
  );
  assert.equal(alignment.dx, -4);
  assert.equal(alignment.guides[0].axis, 'vertical');
  assert.ok(alignment.guides.some(guide => guide.axis === 'horizontal'));
});

test('collision resolver keeps dragged devices separated and inside canvas bounds', () => {
  const moving = {x: 0, y: 0, width: 100, height: 100};
  const targets = [{x: 90, y: 0, width: 100, height: 100}];
  const result = resolveRectCollisions(moving, targets, 50, 0, 20);
  assert.equal(result.changed, true);
  assert.ok(result.rect.x >= 0);
  assert.ok(result.rect.y >= 0);
  assert.equal(rectsOverlap(result.rect, targets[0], 20), false);
});

test('group collision resolution treats the full selection bounds as one moving object', () => {
  const group = {left: 20, top: 30, width: 260, height: 120};
  const targets = [{x: 250, y: 60, width: 160, height: 100}];
  const result = resolveRectCollisions(group, targets, 80, 0, 16);
  assert.equal(result.changed, true);
  assert.equal(rectsOverlap(result.rect, targets[0], 16), false);
});

test('arranged devices are laid out without overlapping and preserve their relative hardware sizes', () => {
  const profiles = ['iPhone 15', 'iPad (10th gen)', 'MacBook Air 13 M3'].map(id => ({id, profile: getProfile(id, catalog), rotated: false}));
  const arranged = arrangeDevices(profiles, {scale: 1, maxWidth: 900, gap: 24, padding: 32});
  assert.equal(arranged.length, 3);
  for (let i = 0; i < arranged.length; i += 1) {
    for (let j = i + 1; j < arranged.length; j += 1) {
      assert.equal(rectsOverlap(arranged[i], arranged[j], 0), false);
    }
  }
  const phone = arranged.find(item => item.id === 'iPhone 15');
  const laptop = arranged.find(item => item.id === 'MacBook Air 13 M3');
  assert.ok(laptop.width > phone.width * 3);
});

test('fit scale is finite and bounded for real layouts', () => {
  const profiles = ['iPhone 15', 'iPad (10th gen)', 'MacBook Air 13 M3'].map(id => ({id, profile: getProfile(id, catalog), rotated: false}));
  const scale = calculateFitScale(profiles, {width: 1200, height: 720}, {min: .2, max: 4});
  assert.ok(Number.isFinite(scale));
  assert.ok(scale >= .2 && scale <= 4);
});

test('zooming around a cursor preserves the world point under the cursor', () => {
  const beforePan = {x: -40, y: 25};
  const cursor = {x: 420, y: 260};
  const beforeWorld = {x: (cursor.x - beforePan.x) / .8, y: (cursor.y - beforePan.y) / .8};
  const nextPan = zoomPanAtPoint(beforePan, cursor, .8, 1.6);
  const afterWorld = {x: (cursor.x - nextPan.x) / 1.6, y: (cursor.y - nextPan.y) / 1.6};
  assert.ok(Math.abs(beforeWorld.x - afterWorld.x) < 1e-9);
  assert.ok(Math.abs(beforeWorld.y - afterWorld.y) < 1e-9);
});


test('custom panel geometry preserves the requested viewport aspect ratio inside the shell', () => {
  const phone = fitPanelToShell(72, 148, 390, 844, 4);
  assert.ok(phone);
  assert.ok(phone.width <= 64);
  assert.ok(phone.height <= 140);
  assert.ok(Math.abs(phone.width / phone.height - 390 / 844) < 1e-10);
  assert.equal(phone.bezel.left, phone.bezel.right);
  assert.equal(phone.bezel.top, phone.bezel.bottom);
  const laptop = fitPanelToShell(304, 198, 1470, 956, 4);
  assert.ok(laptop);
  assert.ok(Math.abs(laptop.width / laptop.height - 1470 / 956) < 1e-10);
  assert.equal(fitPanelToShell(10, 10, 390, 844, 4), null);
});
