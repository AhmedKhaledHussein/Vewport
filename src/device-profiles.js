const VERIFIED_AT = '2026-11-29';

const bezel = (top, right = top, bottom = top, left = right) => ({top, right, bottom, left});

function profile({
  id,
  name,
  manufacturer,
  model = name,
  category,
  group = category[0].toUpperCase() + category.slice(1),
  width,
  height,
  dpr = 1,
  touchEnabled = false,
  userAgent,
  outerWidthMm,
  outerHeightMm,
  thicknessMm,
  displayWidthMm,
  displayHeightMm,
  bezelMm,
  cornerRadiusMm,
  frameStyle,
  material,
  finish,
  notch = 'none',
  cameraLayout,
  speakerLayout,
  laptopBaseHeightMm,
  hingeHeightMm,
  keyboardDeck = false,
  source,
  accuracy = 'approximate',
}) {
  const viewport = {
    width,
    height,
    dpr,
    userAgent,
    touchEnabled,
    touch: touchEnabled,
    safeArea: notch === 'dynamic-island' || notch === 'notch' ? {top: 47, right: 0, bottom: 34, left: 0} : {top: 0, right: 0, bottom: 0, left: 0},
  };
  return {
    id,
    name,
    manufacturer,
    model,
    category,
    group,
    width,
    height,
    dpr,
    touch: touchEnabled,
    mobile: category === 'phone' || category === 'tablet',
    userAgent,
    viewport,
    physical: {
      outerWidthMm,
      outerHeightMm,
      thicknessMm,
      displayWidthMm,
      displayHeightMm,
      bezel: bezelMm,
      cornerRadiusMm,
    },
    shell: {
      frameStyle,
      material,
      finish,
      notch,
      cameraLayout,
      speakerLayout,
      laptopBaseHeightMm,
      hingeHeightMm,
      keyboardDeck,
    },
    metadata: {
      specificationSource: source,
      verifiedAt: VERIFIED_AT,
      accuracy,
    },
    source,
  };
}

const curated = [
  profile({
    id: 'iPhone 15', name: 'iPhone 15', manufacturer: 'Apple', model: 'iPhone 15', category: 'phone',
    width: 393, height: 852, dpr: 3, touchEnabled: true,
    outerWidthMm: 71.6, outerHeightMm: 147.6, thicknessMm: 7.8, displayWidthMm: 68.4, displayHeightMm: 144.6,
    bezelMm: bezel(1.5, 1.6, 1.5, 1.6), cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'aluminum', finish: 'black',
    notch: 'dynamic-island', cameraLayout: 'dynamic-island', speakerLayout: 'top earpiece',
    source: 'https://support.apple.com/en-us/111831', accuracy: 'verified',
  }),
  profile({
    id: 'iPhone 13', name: 'iPhone 13', manufacturer: 'Apple', model: 'iPhone 13', category: 'phone',
    width: 390, height: 844, dpr: 3, touchEnabled: true,
    outerWidthMm: 71.5, outerHeightMm: 146.7, thicknessMm: 7.65, displayWidthMm: 68.0, displayHeightMm: 143.4,
    bezelMm: bezel(1.6, 1.7, 1.7, 1.7), cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'aluminum', finish: 'graphite',
    notch: 'notch', cameraLayout: 'notch', speakerLayout: 'top earpiece',
    source: 'https://support.apple.com/en-us/111872', accuracy: 'verified',
  }),
  profile({
    id: 'Galaxy S24', name: 'Galaxy S24', manufacturer: 'Samsung', model: 'SM-S921', category: 'phone',
    width: 360, height: 780, dpr: 3, touchEnabled: true,
    outerWidthMm: 70.6, outerHeightMm: 147.0, thicknessMm: 7.6, displayWidthMm: 68.0, displayHeightMm: 143.6,
    bezelMm: bezel(1.6, 1.3, 1.7, 1.3), cornerRadiusMm: 8.5, frameStyle: 'android', material: 'armor aluminum', finish: 'onyx black',
    notch: 'hole-punch', cameraLayout: 'center hole-punch', speakerLayout: 'top slit',
    source: 'https://news.samsung.com/us/enter-new-era-of-mobile-ai-samsung-galaxy-s24-series/', accuracy: 'verified',
  }),
  profile({
    id: 'Pixel 7', name: 'Pixel 7', manufacturer: 'Google', model: 'Pixel 7', category: 'phone',
    width: 412, height: 915, dpr: 2.625, touchEnabled: true,
    outerWidthMm: 73.2, outerHeightMm: 155.6, thicknessMm: 8.7, displayWidthMm: 70.0, displayHeightMm: 151.2,
    bezelMm: bezel(2.0, 1.6, 2.0, 1.6), cornerRadiusMm: 10, frameStyle: 'android', material: 'aluminum and glass', finish: 'obsidian',
    notch: 'hole-punch', cameraLayout: 'center hole-punch', speakerLayout: 'top slit',
    source: 'https://store.google.com/us/product/pixel_7_specs', accuracy: 'approximate',
  }),
  profile({
    id: 'iPad (10th gen)', name: 'iPad (10th gen)', manufacturer: 'Apple', model: 'iPad (10th generation)', category: 'tablet', group: 'Tablet',
    width: 820, height: 1180, dpr: 2, touchEnabled: true,
    outerWidthMm: 179.5, outerHeightMm: 248.6, thicknessMm: 7.0, displayWidthMm: 164.0, displayHeightMm: 236.0,
    bezelMm: bezel(6.3, 7.7, 6.3, 7.7), cornerRadiusMm: 8.5, frameStyle: 'ipad', material: 'aluminum', finish: 'silver',
    notch: 'none', cameraLayout: 'landscape edge camera', speakerLayout: 'dual speaker rails',
    source: 'https://support.apple.com/en-us/111840', accuracy: 'verified',
  }),
  profile({
    id: 'Galaxy Tab S9', name: 'Galaxy Tab S9', manufacturer: 'Samsung', model: 'Galaxy Tab S9', category: 'tablet', group: 'Tablet',
    width: 800, height: 1280, dpr: 2, touchEnabled: true,
    outerWidthMm: 165.8, outerHeightMm: 254.3, thicknessMm: 5.9, displayWidthMm: 156.0, displayHeightMm: 240.0,
    bezelMm: bezel(4.9, 4.9, 4.9, 4.9), cornerRadiusMm: 7.0, frameStyle: 'ipad', material: 'armor aluminum', finish: 'graphite',
    notch: 'none', cameraLayout: 'landscape edge camera', speakerLayout: 'quad speaker rails',
    source: 'https://www.samsung.com/us/tablets/galaxy-tab-s9/specs/', accuracy: 'approximate',
  }),
  profile({
    id: 'MacBook Air 13 M3', name: 'MacBook Air 13" M3', manufacturer: 'Apple', model: 'MacBook Air 13-inch M3 (2024)', category: 'laptop', group: 'Laptop',
    width: 1440, height: 900, dpr: 2, touchEnabled: false,
    outerWidthMm: 304.1, outerHeightMm: 197.7, thicknessMm: 11.3, displayWidthMm: 293.0, displayHeightMm: 190.0,
    bezelMm: bezel(5.0, 5.0, 7.7, 5.0), cornerRadiusMm: 9.0, frameStyle: 'macbook', material: 'aluminum', finish: 'midnight',
    notch: 'notch', cameraLayout: 'display notch', speakerLayout: 'keyboard deck speakers', laptopBaseHeightMm: 12, hingeHeightMm: 4, keyboardDeck: true,
    source: 'https://support.apple.com/en-us/118551', accuracy: 'verified',
  }),
  profile({
    id: 'Windows Laptop 14', name: 'Windows Laptop 14"', manufacturer: 'Generic', model: '14-inch Windows laptop', category: 'laptop', group: 'Laptop',
    width: 1366, height: 768, dpr: 1, touchEnabled: false,
    outerWidthMm: 313.7, outerHeightMm: 196.0, thicknessMm: 17.9, displayWidthMm: 304.0, displayHeightMm: 188.0,
    bezelMm: bezel(5.5, 4.5, 8.0, 4.5), cornerRadiusMm: 5.5, frameStyle: 'windows-laptop', material: 'aluminum', finish: 'silver',
    notch: 'none', cameraLayout: 'top webcam', speakerLayout: 'base speakers', laptopBaseHeightMm: 16, hingeHeightMm: 5, keyboardDeck: true,
    source: 'https://www.microsoft.com/en-us/surface/devices/surface-laptop-5/tech-specs', accuracy: 'approximate',
  }),
  profile({
    id: 'Desktop Full HD', name: 'Desktop Full HD', manufacturer: 'Generic', model: '24-inch Full HD monitor', category: 'desktop', group: 'Desktop',
    width: 1920, height: 1080, dpr: 1, touchEnabled: false,
    outerWidthMm: 540, outerHeightMm: 330, thicknessMm: 45, displayWidthMm: 527, displayHeightMm: 296,
    bezelMm: bezel(6, 6, 28, 6), cornerRadiusMm: 4, frameStyle: 'desktop', material: 'plastic and aluminum', finish: 'graphite',
    notch: 'none', cameraLayout: 'optional webcam', speakerLayout: 'lower bezel',
    source: 'https://www.displaywars.com/24-inch-16x9', accuracy: 'approximate',
  }),
];

const byId = new Map(curated.map(item => [item.id, item]));

function inferFrame(raw) {
  const group = String(raw.group || '').toLowerCase();
  if (group.includes('tablet')) return 'ipad';
  if (group.includes('desktop')) return 'desktop';
  return /iphone/i.test(raw.name) ? 'iphone' : /galaxy|pixel|android/i.test(raw.name) ? 'android' : 'windows-laptop';
}

export function normalizeDevice(raw) {
  if (!raw) return null;
  if (raw.viewport && raw.physical && raw.shell && raw.metadata) return structuredClone(raw);
  const known = byId.get(raw.id) || byId.get(raw.name);
  if (known) return structuredClone(known);
  const category = /tablet/i.test(raw.group) ? 'tablet' : /desktop/i.test(raw.group) ? 'desktop' : /laptop/i.test(raw.name) ? 'laptop' : 'phone';
  const width = Number(raw.width || raw.viewport?.width || 390);
  const height = Number(raw.height || raw.viewport?.height || 844);
  const outerWidthMm = category === 'phone' ? 72 : category === 'tablet' ? 180 : category === 'laptop' ? 315 : 540;
  const outerHeightMm = category === 'phone' ? 148 : category === 'tablet' ? 250 : category === 'laptop' ? 198 : 330;
  const displayWidthMm = outerWidthMm - (category === 'phone' ? 4 : 12);
  const displayHeightMm = outerHeightMm - (category === 'phone' ? 4 : 18);
  return profile({
    id: raw.id || raw.name,
    name: raw.name || raw.id,
    manufacturer: /apple|iphone|ipad|macbook/i.test(raw.name) ? 'Apple' : /samsung|galaxy/i.test(raw.name) ? 'Samsung' : /pixel/i.test(raw.name) ? 'Google' : 'Generic',
    model: raw.name || raw.id,
    category,
    group: raw.group || (category[0].toUpperCase() + category.slice(1)),
    width,
    height,
    dpr: Number(raw.dpr || raw.deviceScaleFactor || 1),
    touchEnabled: Boolean(raw.touch ?? raw.hasTouch),
    userAgent: raw.userAgent,
    outerWidthMm,
    outerHeightMm,
    displayWidthMm,
    displayHeightMm,
    bezelMm: bezel(category === 'phone' ? 2 : 7),
    cornerRadiusMm: category === 'phone' ? 10 : category === 'tablet' ? 8 : 5,
    frameStyle: inferFrame(raw),
    material: 'composite',
    finish: 'graphite',
    source: raw.source || 'Playwright device descriptor; physical dimensions estimated',
    accuracy: 'approximate',
    notch: category === 'phone' ? 'hole-punch' : 'none',
    laptopBaseHeightMm: category === 'laptop' ? 15 : undefined,
    keyboardDeck: category === 'laptop',
  });
}

export function buildCatalog(generated = []) {
  const seen = new Set();
  const list = [...curated, ...generated.map(normalizeDevice).filter(Boolean)].filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  return list;
}

export function getProfile(id, catalog = buildCatalog()) {
  return catalog.find(item => item.id === id) || catalog.find(item => item.name === id) || null;
}

export function profileSummary(device) {
  const p = normalizeDevice(device);
  const v = p.viewport;
  const f = p.physical;
  return `${v.width} × ${v.height} CSS px · ${v.dpr}× · ${f.outerWidthMm} × ${f.outerHeightMm} mm · ${p.metadata.accuracy}`;
}

export {curated as curatedProfiles};
