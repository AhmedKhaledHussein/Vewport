const VERIFIED_AT = '2026-11-29';
const SCHEMA_VERSION = 2;

const bezel = (top, right = top, bottom = top, left = right) => ({top, right, bottom, left});
const round = value => Math.round(value * 1000) / 1000;

export function panelDimensions(diagonalInches, resolution) {
  const diagonalMm = Number(diagonalInches) * 25.4;
  const width = Number(resolution?.width);
  const height = Number(resolution?.height);
  if (!(diagonalMm > 0 && width > 0 && height > 0)) return null;
  const ratio = width / height;
  const panelHeight = diagonalMm / Math.sqrt(1 + ratio * ratio);
  return {width: round(panelHeight * ratio), height: round(panelHeight)};
}

function profile({
  id, name, manufacturer, model = name, category, group = category[0].toUpperCase() + category.slice(1),
  width, height, dpr = 1, touchEnabled = false, userAgent, isMobile = category === 'phone' || category === 'tablet',
  outerWidthMm, outerHeightMm, thicknessMm, chassisDepthMm, displayWidthMm, displayHeightMm,
  displayDiagonalInches, nativeResolution, bezelMm, cornerRadiusMm, frameStyle, material, finish,
  notch = 'none', cutout, homeButton = false, cameraLayout, speakerLayout, buttonLayout,
  laptopBaseHeightMm = 0, hingeHeightMm = 0, keyboardDeck = false, baseStyle,
  source, viewportSource = 'Vewport viewport profile', accuracy = 'approximate',
  physicalAccuracy = accuracy === 'verified' ? 'manufacturer' : 'approximate',
  safeArea = null,
}) {
  const derivedPanel = displayWidthMm && displayHeightMm
    ? {width: displayWidthMm, height: displayHeightMm}
    : panelDimensions(displayDiagonalInches, nativeResolution);
  const panelWidth = derivedPanel?.width ?? null;
  const panelHeight = derivedPanel?.height ?? null;
  const resolvedBezel = bezelMm || (Number.isFinite(outerWidthMm) && Number.isFinite(outerHeightMm) && panelWidth && panelHeight
    ? bezel(
      Math.max(0, (outerHeightMm - panelHeight) / 2),
      Math.max(0, (outerWidthMm - panelWidth) / 2),
      Math.max(0, (outerHeightMm - panelHeight) / 2),
      Math.max(0, (outerWidthMm - panelWidth) / 2),
    )
    : null);
  const viewport = {
    width, height, dpr, userAgent, isMobile, touchEnabled, hasTouch: touchEnabled,
    safeArea: safeArea ? {...safeArea} : null,
    nativeResolution: nativeResolution ? {...nativeResolution} : null,
    source: viewportSource,
  };
  return {
    schemaVersion: SCHEMA_VERSION,
    id, name, manufacturer, model, category, group,
    width, height, dpr, touch: touchEnabled, mobile: isMobile, userAgent, viewport,
    physical: {
      outerWidthMm: outerWidthMm ?? null,
      outerHeightMm: outerHeightMm ?? null,
      thicknessMm: thicknessMm ?? null,
      chassisDepthMm: chassisDepthMm ?? null,
      displayWidthMm: panelWidth,
      displayHeightMm: panelHeight,
      displayDiagonalInches: displayDiagonalInches ?? null,
      displayMeasurement: displayDiagonalInches && nativeResolution ? 'derived-from-manufacturer-diagonal-and-native-resolution' : 'manufacturer-or-estimate',
      bezel: resolvedBezel,
      cornerRadiusMm: cornerRadiusMm ?? null,
    },
    shell: {
      frameStyle, material, finish, notch, cutout: cutout ? {...cutout} : null,
      homeButton, cameraLayout, speakerLayout, buttonLayout, laptopBaseHeightMm,
      hingeHeightMm, keyboardDeck, baseStyle,
    },
    metadata: {
      specificationSource: source || null,
      viewportSource,
      verifiedAt: VERIFIED_AT,
      accuracy,
      physicalAccuracy,
    },
    source: source || null,
  };
}

const curated = [
  profile({
    id: 'iPhone 15', name: 'iPhone 15', manufacturer: 'Apple', model: 'iPhone 15', category: 'phone',
    width: 393, height: 852, dpr: 3, touchEnabled: true, isMobile: true,
    outerWidthMm: 71.6, outerHeightMm: 147.6, thicknessMm: 7.8,
    displayDiagonalInches: 6.12, nativeResolution: {width: 1179, height: 2556},
    cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'aluminum and Ceramic Shield', finish: 'black',
    notch: 'dynamic-island', cutout: {type: 'dynamic-island', widthMm: 22, heightMm: 5.2, topMm: 4.5, radiusMm: 4},
    cameraLayout: 'dynamic-island', speakerLayout: 'top earpiece', buttonLayout: 'left volume and action; right side button',
    source: 'https://support.apple.com/en-us/111831', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPhone 17', name: 'iPhone 17', manufacturer: 'Apple', model: 'iPhone 17', category: 'phone',
    width: 402, height: 874, dpr: 3, touchEnabled: true,
    outerWidthMm: 71.5, outerHeightMm: 149.6, thicknessMm: 7.95,
    displayDiagonalInches: 6.27, nativeResolution: {width: 1206, height: 2622},
    cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'aluminum and Ceramic Shield 2', finish: 'mist-blue',
    notch: 'dynamic-island', cutout: {type: 'dynamic-island', widthMm: 22, heightMm: 5.2, topMm: 4.5, radiusMm: 4},
    cameraLayout: 'dynamic-island', speakerLayout: 'top earpiece', buttonLayout: 'left volume and action; right side and camera control',
    source: 'https://support.apple.com/en-us/125089', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPhone 17 Pro', name: 'iPhone 17 Pro', manufacturer: 'Apple', model: 'iPhone 17 Pro', category: 'phone',
    width: 402, height: 874, dpr: 3, touchEnabled: true,
    outerWidthMm: 71.9, outerHeightMm: 150, thicknessMm: 8.75,
    displayDiagonalInches: 6.27, nativeResolution: {width: 1206, height: 2622},
    cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'aluminum unibody and Ceramic Shield 2', finish: 'cosmic-orange',
    notch: 'dynamic-island', cutout: {type: 'dynamic-island', widthMm: 22, heightMm: 5.2, topMm: 4.5, radiusMm: 4},
    cameraLayout: 'dynamic-island', speakerLayout: 'top earpiece', buttonLayout: 'left volume and action; right side and camera control',
    source: 'https://support.apple.com/en-us/125090', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPhone 16', name: 'iPhone 16', manufacturer: 'Apple', model: 'iPhone 16', category: 'phone',
    width: 393, height: 852, dpr: 3, touchEnabled: true,
    outerWidthMm: 71.6, outerHeightMm: 147.6, thicknessMm: 7.8,
    displayDiagonalInches: 6.12, nativeResolution: {width: 1179, height: 2556},
    cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'aluminum and Ceramic Shield', finish: 'ultramarine',
    notch: 'dynamic-island', cutout: {type: 'dynamic-island', widthMm: 22, heightMm: 5.2, topMm: 4.5, radiusMm: 4},
    cameraLayout: 'dynamic-island', speakerLayout: 'top earpiece', buttonLayout: 'left volume and action; right side and camera control',
    source: 'https://support.apple.com/en-us/121029', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPhone 14 Pro', name: 'iPhone 14 Pro', manufacturer: 'Apple', model: 'iPhone 14 Pro', category: 'phone',
    width: 393, height: 852, dpr: 3, touchEnabled: true,
    outerWidthMm: 71.5, outerHeightMm: 147.5, thicknessMm: 7.85,
    displayDiagonalInches: 6.12, nativeResolution: {width: 1179, height: 2556},
    cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'stainless steel and Ceramic Shield', finish: 'space-black',
    notch: 'dynamic-island', cutout: {type: 'dynamic-island', widthMm: 22, heightMm: 5.2, topMm: 4.5, radiusMm: 4},
    cameraLayout: 'dynamic-island', speakerLayout: 'top earpiece', buttonLayout: 'left volume and ring switch; right side button',
    source: 'https://support.apple.com/en-us/111849', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPhone 13', name: 'iPhone 13', manufacturer: 'Apple', model: 'iPhone 13', category: 'phone',
    width: 390, height: 844, dpr: 3, touchEnabled: true,
    outerWidthMm: 71.5, outerHeightMm: 146.7, thicknessMm: 7.65,
    displayDiagonalInches: 6.06, nativeResolution: {width: 1170, height: 2532},
    cornerRadiusMm: 10.5, frameStyle: 'iphone', material: 'aluminum and Ceramic Shield', finish: 'graphite',
    notch: 'notch', cutout: {type: 'notch', widthMm: 24, heightMm: 6.5, topMm: 0, radiusMm: 3},
    cameraLayout: 'wide notch', speakerLayout: 'top earpiece', buttonLayout: 'left volume and ring switch; right side button',
    source: 'https://support.apple.com/en-us/111872', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPhone SE (3rd gen)', name: 'iPhone SE (3rd generation)', manufacturer: 'Apple', model: 'iPhone SE (3rd generation)', category: 'phone',
    width: 375, height: 667, dpr: 2, touchEnabled: true,
    outerWidthMm: 67.3, outerHeightMm: 138.4, thicknessMm: 7.3,
    displayDiagonalInches: 4.7, nativeResolution: {width: 750, height: 1334},
    cornerRadiusMm: 8, frameStyle: 'iphone-se', material: 'aluminum and glass', finish: 'midnight',
    notch: 'none', homeButton: true, cameraLayout: 'front camera above display', speakerLayout: 'top and bottom speaker grille',
    buttonLayout: 'left volume and ring switch; right side button',
    source: 'https://support.apple.com/en-us/111866', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'Galaxy S24', name: 'Galaxy S24', manufacturer: 'Samsung', model: 'SM-S921', category: 'phone',
    width: 384, height: 832, dpr: 3, touchEnabled: true,
    outerWidthMm: 70.6, outerHeightMm: 147, thicknessMm: 7.6,
    displayDiagonalInches: 6.2, nativeResolution: {width: 1080, height: 2340},
    cornerRadiusMm: 8.5, frameStyle: 'android', material: 'Armor Aluminum and glass', finish: 'onyx-black',
    notch: 'hole-punch', cutout: {type: 'hole-punch', widthMm: 3.2, heightMm: 3.2, topMm: 4.5, radiusMm: 2},
    cameraLayout: 'center hole-punch', speakerLayout: 'top slit and bottom speaker', buttonLayout: 'left side volume; right side key',
    source: 'https://www.samsung.com/eg/business/smartphones/galaxy-s/galaxy-s24-sm-s921bzacmea/', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'Galaxy S25', name: 'Galaxy S25', manufacturer: 'Samsung', model: 'SM-S931', category: 'phone',
    width: 384, height: 832, dpr: 3, touchEnabled: true,
    outerWidthMm: 70.5, outerHeightMm: 146.9, thicknessMm: 7.2,
    displayDiagonalInches: 6.2, nativeResolution: {width: 1080, height: 2340},
    cornerRadiusMm: 8.5, frameStyle: 'android', material: 'Armor Aluminum and glass', finish: 'navy',
    notch: 'hole-punch', cutout: {type: 'hole-punch', widthMm: 3.2, heightMm: 3.2, topMm: 4.5, radiusMm: 2},
    cameraLayout: 'center hole-punch', speakerLayout: 'top slit and bottom speaker', buttonLayout: 'left side volume; right side key',
    source: 'https://www.samsungmobilepress.com/media-assets/galaxy-s25?tab=specs', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'Pixel 9', name: 'Pixel 9', manufacturer: 'Google', model: 'Pixel 9', category: 'phone',
    width: 412, height: 924, dpr: 2.625, touchEnabled: true,
    outerWidthMm: 72, outerHeightMm: 152.8, thicknessMm: 8.5,
    displayDiagonalInches: 6.3, nativeResolution: {width: 1080, height: 2424},
    cornerRadiusMm: 10, frameStyle: 'android', material: 'aluminum and Gorilla Glass Victus 2', finish: 'obsidian',
    notch: 'hole-punch', cutout: {type: 'hole-punch', widthMm: 3.2, heightMm: 3.2, topMm: 5, radiusMm: 2},
    cameraLayout: 'center hole-punch', speakerLayout: 'top slit and bottom speaker', buttonLayout: 'right side power and volume',
    source: 'https://support.google.com/pixelphone/answer/7158570', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'Pixel 7', name: 'Pixel 7', manufacturer: 'Google', model: 'Pixel 7', category: 'phone',
    width: 412, height: 915, dpr: 2.625, touchEnabled: true,
    outerWidthMm: 73.2, outerHeightMm: 155.6, thicknessMm: 8.7,
    displayDiagonalInches: 6.3, nativeResolution: {width: 1080, height: 2400},
    cornerRadiusMm: 10, frameStyle: 'android', material: 'aluminum and glass', finish: 'obsidian',
    notch: 'hole-punch', cutout: {type: 'hole-punch', widthMm: 3.2, heightMm: 3.2, topMm: 5, radiusMm: 2},
    cameraLayout: 'center hole-punch', speakerLayout: 'top slit and bottom speaker', buttonLayout: 'right side power and volume',
    source: 'https://support.google.com/pixelphone/answer/7158570', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPad (10th gen)', name: 'iPad (10th gen)', manufacturer: 'Apple', model: 'iPad (10th generation)', category: 'tablet', group: 'Tablet',
    width: 820, height: 1180, dpr: 2, touchEnabled: true,
    outerWidthMm: 179.5, outerHeightMm: 248.6, thicknessMm: 7,
    displayDiagonalInches: 10.86, nativeResolution: {width: 1640, height: 2360},
    cornerRadiusMm: 8.5, frameStyle: 'ipad', material: 'aluminum', finish: 'silver',
    notch: 'none', cameraLayout: 'landscape edge camera', speakerLayout: 'dual speaker rails', buttonLayout: 'top button with Touch ID; volume buttons',
    source: 'https://support.apple.com/en-us/111840', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'iPad Air 11 M2', name: 'iPad Air 11-inch (M2)', manufacturer: 'Apple', model: 'iPad Air 11-inch (M2, 2024)', category: 'tablet', group: 'Tablet',
    width: 820, height: 1180, dpr: 2, touchEnabled: true,
    outerWidthMm: 178.5, outerHeightMm: 247.6, thicknessMm: 6.1,
    displayDiagonalInches: 10.86, nativeResolution: {width: 1640, height: 2360},
    cornerRadiusMm: 8.5, frameStyle: 'ipad', material: 'aluminum', finish: 'space-gray',
    notch: 'none', cameraLayout: 'landscape edge camera', speakerLayout: 'dual speaker rails', buttonLayout: 'top button with Touch ID; volume buttons',
    source: 'https://support.apple.com/en-us/119894', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'Galaxy Tab S9', name: 'Galaxy Tab S9', manufacturer: 'Samsung', model: 'Galaxy Tab S9', category: 'tablet', group: 'Tablet',
    width: 800, height: 1280, dpr: 2, touchEnabled: true,
    outerWidthMm: 165.8, outerHeightMm: 254.3, thicknessMm: 5.9,
    displayDiagonalInches: 11, nativeResolution: {width: 1600, height: 2560},
    cornerRadiusMm: 7, frameStyle: 'android-tablet', material: 'Armor Aluminum', finish: 'graphite',
    notch: 'none', cameraLayout: 'landscape edge camera', speakerLayout: 'quad speaker rails', buttonLayout: 'top power and volume',
    source: 'https://www.samsungmobilepress.com/media-assets/galaxy-tab-s9?tab=specs', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'MacBook Air 13 M3', name: 'MacBook Air 13" M3', manufacturer: 'Apple', model: 'MacBook Air 13-inch M3 (2024)', category: 'laptop', group: 'Laptop',
    width: 1470, height: 956, dpr: 2, touchEnabled: false, isMobile: false,
    outerWidthMm: 304.1, outerHeightMm: 197.7, thicknessMm: 11.3, chassisDepthMm: 215,
    displayDiagonalInches: 13.6, nativeResolution: {width: 2560, height: 1664},
    cornerRadiusMm: 9, frameStyle: 'macbook', material: 'aluminum', finish: 'midnight',
    notch: 'notch', cutout: {type: 'notch', widthMm: 28, heightMm: 5, topMm: 0, radiusMm: 2},
    cameraLayout: 'display notch', speakerLayout: 'keyboard deck speakers', buttonLayout: 'Touch ID power key',
    laptopBaseHeightMm: 36, hingeHeightMm: 4, keyboardDeck: true, baseStyle: 'macbook',
    source: 'https://support.apple.com/en-us/118551', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'Surface Laptop 5 13.5', name: 'Surface Laptop 5 13.5"', manufacturer: 'Microsoft', model: 'Surface Laptop 5 13.5-inch', category: 'laptop', group: 'Laptop',
    width: 1280, height: 853, dpr: 1.5, touchEnabled: true, isMobile: false,
    outerWidthMm: 308, outerHeightMm: 210, thicknessMm: 14.5, chassisDepthMm: 223,
    displayDiagonalInches: 13.5, nativeResolution: {width: 2256, height: 1504},
    cornerRadiusMm: 7, frameStyle: 'windows-laptop', material: 'aluminum', finish: 'platinum',
    notch: 'none', cameraLayout: 'top webcam', speakerLayout: 'keyboard deck speakers', buttonLayout: 'power and volume on keyboard deck',
    laptopBaseHeightMm: 38, hingeHeightMm: 4, keyboardDeck: true, baseStyle: 'windows',
    source: 'https://support.microsoft.com/en-us/surface/models/surface-laptop-5-specs-and-features', accuracy: 'verified', physicalAccuracy: 'manufacturer-body-derived-panel',
  }),
  profile({
    id: 'Windows Laptop 14', name: 'Windows Laptop 14"', manufacturer: 'Generic', model: '14-inch Windows laptop viewport preset', category: 'laptop', group: 'Laptop',
    width: 1366, height: 768, dpr: 1, touchEnabled: false, isMobile: false,
    frameStyle: 'windows-laptop', material: 'composite', finish: 'graphite', notch: 'none',
    source: null, accuracy: 'approximate', physicalAccuracy: 'unknown',
    outerWidthMm: null, outerHeightMm: null, thicknessMm: null, chassisDepthMm: null,
    displayWidthMm: null, displayHeightMm: null, bezelMm: null, cornerRadiusMm: null,
    laptopBaseHeightMm: 0, keyboardDeck: false,
    viewportSource: 'Logical viewport preset; not a verified hardware profile',
  }),
  profile({
    id: 'Desktop Full HD', name: 'Desktop Full HD', manufacturer: 'Generic', model: '24-inch Full HD viewport preset', category: 'desktop', group: 'Desktop',
    width: 1920, height: 1080, dpr: 1, touchEnabled: false, isMobile: false,
    frameStyle: 'desktop', material: 'composite', finish: 'graphite', notch: 'none',
    source: null, accuracy: 'approximate', physicalAccuracy: 'unknown',
    outerWidthMm: null, outerHeightMm: null, thicknessMm: null, chassisDepthMm: null,
    displayWidthMm: null, displayHeightMm: null, bezelMm: null, cornerRadiusMm: null,
    viewportSource: 'Logical viewport preset; not a verified monitor profile',
  }),
];

const byId = new Map(curated.map(item => [item.id, item]));
const finitePositive = value => Number.isFinite(Number(value)) && Number(value) > 0;

export function validateDeviceProfile(device) {
  if (!device || typeof device !== 'object') return {valid: false, reason: 'Profile must be an object'};
  const viewport = device.viewport || device;
  if (!finitePositive(viewport.width) || !finitePositive(viewport.height) || !Number.isInteger(Number(viewport.width)) || !Number.isInteger(Number(viewport.height))) {
    return {valid: false, reason: 'Viewport width and height must be positive integer CSS pixels'};
  }
  if (!finitePositive(viewport.dpr) || Number(viewport.dpr) > 8) return {valid: false, reason: 'DPR must be between 0 and 8'};
  const physical = device.physical || {};
  const hasOuter = finitePositive(physical.outerWidthMm) && finitePositive(physical.outerHeightMm);
  const hasPanel = finitePositive(physical.displayWidthMm) && finitePositive(physical.displayHeightMm);
  if (hasOuter !== hasPanel) return {valid: false, reason: 'Physical shell and display measurements must be supplied together'};
  if (hasOuter && (physical.displayWidthMm > physical.outerWidthMm || physical.displayHeightMm > physical.outerHeightMm)) {
    return {valid: false, reason: 'Display dimensions cannot exceed the device shell'};
  }
  if (!device.id || !device.name || !device.category || !device.shell?.frameStyle) return {valid: false, reason: 'Profile identity, category and frame style are required'};
  return {valid: true, physicalAvailable: hasOuter};
}

function inferFrame(raw) {
  const name = String(raw.name || raw.id || '').toLowerCase();
  const group = String(raw.group || '').toLowerCase();
  if (group.includes('tablet')) return /galaxy|android/i.test(name) ? 'android-tablet' : 'ipad';
  if (group.includes('desktop')) return 'desktop';
  if (/iphone|ipad|macbook|surface/i.test(name)) return /ipad/i.test(name) ? 'ipad' : /macbook/i.test(name) ? 'macbook' : /surface/i.test(name) ? 'windows-laptop' : 'iphone';
  if (/galaxy|pixel|android/i.test(name)) return 'android';
  return /laptop|notebook/i.test(name) ? 'windows-laptop' : 'desktop';
}

export function normalizeDevice(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.viewport && raw.physical && raw.shell && raw.metadata) {
    const check = validateDeviceProfile(raw);
    return check.valid ? structuredClone(raw) : null;
  }
  const known = byId.get(raw.id) || byId.get(raw.name);
  if (known) {
    const result = structuredClone(known);
    if (typeof raw.userAgent === 'string' && raw.userAgent.length <= 1024) {
      result.userAgent = raw.userAgent;
      result.viewport.userAgent = raw.userAgent;
    }
    return result;
  }
  const category = /tablet/i.test(String(raw.group || raw.category || '')) ? 'tablet'
    : /desktop/i.test(String(raw.group || raw.category || '')) ? 'desktop'
      : /laptop|notebook/i.test(String(raw.name || raw.group || '')) ? 'laptop' : 'phone';
  const width = Number(raw.width || raw.viewport?.width || 390);
  const height = Number(raw.height || raw.viewport?.height || 844);
  const normalized = profile({
    id: String(raw.id || raw.name || 'custom-device').slice(0, 100),
    name: String(raw.name || raw.id || 'Custom device').slice(0, 100),
    manufacturer: String(raw.manufacturer || (/samsung|galaxy/i.test(raw.name || '') ? 'Samsung' : /pixel/i.test(raw.name || '') ? 'Google' : /apple|iphone|ipad|macbook/i.test(raw.name || '') ? 'Apple' : 'Generic')),
    model: String(raw.model || raw.name || raw.id || 'Custom device'),
    category,
    group: raw.group || category[0].toUpperCase() + category.slice(1),
    width, height,
    dpr: Number(raw.dpr || raw.deviceScaleFactor || 1),
    touchEnabled: Boolean(raw.touch ?? raw.hasTouch),
    isMobile: Boolean(raw.isMobile ?? raw.mobile ?? (category === 'phone' || category === 'tablet')),
    userAgent: raw.userAgent,
    outerWidthMm: null, outerHeightMm: null, thicknessMm: null, chassisDepthMm: null,
    displayWidthMm: null, displayHeightMm: null, bezelMm: null, cornerRadiusMm: null,
    frameStyle: raw.frameStyle || inferFrame(raw), material: 'composite', finish: 'graphite',
    notch: 'none', cameraLayout: null, speakerLayout: null, buttonLayout: null,
    laptopBaseHeightMm: 0, keyboardDeck: false,
    source: raw.source || null,
    viewportSource: raw.source || 'Unverified viewport descriptor',
    accuracy: 'approximate',
    physicalAccuracy: 'unknown',
  });
  return validateDeviceProfile(normalized).valid ? normalized : null;
}

export function buildCatalog(generated = []) {
  const seen = new Set();
  const generatedById = new Map();
  for (const raw of generated) {
    if (raw?.id) generatedById.set(String(raw.id), raw);
    if (raw?.name) generatedById.set(String(raw.name), raw);
  }
  const enrichedCurated = curated.map(profile => {
    const raw = generatedById.get(profile.id) || generatedById.get(profile.name);
    if (!raw) return structuredClone(profile);
    const width = Number(raw.width || raw.viewport?.width || profile.viewport.width);
    const height = Number(raw.height || raw.viewport?.height || profile.viewport.height);
    const dpr = Number(raw.dpr || raw.deviceScaleFactor || profile.viewport.dpr);
    const hasTouch = Boolean(raw.touch ?? raw.hasTouch ?? profile.viewport.hasTouch);
    const isMobile = Boolean(raw.mobile ?? raw.isMobile ?? profile.viewport.isMobile);
    const userAgent = typeof raw.userAgent === 'string' && raw.userAgent.length <= 1024 ? raw.userAgent : profile.viewport.userAgent;
    const viewportSource = 'Playwright device descriptor; physical body dimensions remain manufacturer-sourced';
    return {
      ...profile,
      width, height, dpr, touch: hasTouch, mobile: isMobile, userAgent,
      viewport: {...profile.viewport, width, height, dpr, hasTouch, touchEnabled: hasTouch, isMobile, userAgent, source: viewportSource},
      metadata: {...profile.metadata, viewportSource},
    };
  });
  return [...enrichedCurated, ...generated.map(normalizeDevice).filter(Boolean)].filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function getProfile(id, catalog = buildCatalog()) {
  return catalog.find(item => item.id === id) || catalog.find(item => item.name === id) || null;
}

export function profileSummary(device) {
  const p = normalizeDevice(device);
  if (!p) return 'Invalid device profile';
  const v = p.viewport;
  const physical = p.physical;
  const physicalLabel = p.metadata.physicalAccuracy === 'unknown'
    ? 'physical dimensions unavailable'
    : `${physical.outerWidthMm} × ${physical.outerHeightMm} mm`;
  return `${v.width} × ${v.height} CSS px · ${v.dpr}× · ${physicalLabel} · ${p.metadata.accuracy}`;
}

export {curated as curatedProfiles};
