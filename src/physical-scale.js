const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0;

export function oriented(value, rotated = false) {
  if (!rotated) return {...value};
  return {width: value.height, height: value.width};
}

function rotateInsets(insets = {}, rotated = false) {
  const source = {top: Number(insets.top) || 0, right: Number(insets.right) || 0, bottom: Number(insets.bottom) || 0, left: Number(insets.left) || 0};
  return rotated ? {top: source.left, right: source.top, bottom: source.right, left: source.bottom} : source;
}

export function physicalMetrics(device, rotated = false, pixelsPerMm = 1) {
  if (!device) throw new TypeError('A device profile is required');
  const factor = positive(pixelsPerMm) ? Number(pixelsPerMm) : 1;
  const physical = device.physical || {};
  const viewport = device.viewport || device;
  const viewportSize = oriented({width: Number(viewport.width), height: Number(viewport.height)}, rotated);
  if (!positive(viewportSize.width) || !positive(viewportSize.height)) throw new RangeError('Invalid CSS viewport dimensions');

  const physicalAvailable = positive(physical.outerWidthMm) && positive(physical.outerHeightMm)
    && positive(physical.displayWidthMm) && positive(physical.displayHeightMm);
  if (!physicalAvailable) {
    // Unknown hardware must never be presented as a physically measured device.
    // This viewport-only scale is deliberately labelled as visual, not millimetres.
    const visualUnit = 0.2 * factor;
    const displayWidth = viewportSize.width * visualUnit;
    const displayHeight = viewportSize.height * visualUnit;
    const safeArea = rotateInsets(viewport.safeArea || {}, rotated);
    return {
      physicalAvailable: false,
      accuracy: 'unknown',
      outer: {width: viewportSize.width, height: viewportSize.height},
      display: {width: viewportSize.width, height: viewportSize.height},
      viewport: viewportSize,
      outerWidth: displayWidth,
      outerHeight: displayHeight,
      displayWidth,
      displayHeight,
      bezel: {top: 0, right: 0, bottom: 0, left: 0},
      displayLeft: 0,
      displayTop: 0,
      displayRadius: 0,
      outerRadius: 0,
      contentScale: visualUnit,
      contentWidth: displayWidth,
      contentHeight: displayHeight,
      contentOffsetX: 0,
      contentOffsetY: 0,
      baseHeight: 0,
      safeArea,
      pixelWidth: viewportSize.width * Number(viewport.dpr || 1),
      pixelHeight: viewportSize.height * Number(viewport.dpr || 1),
    };
  }

  const outer = oriented({width: Number(physical.outerWidthMm), height: Number(physical.outerHeightMm)}, rotated);
  const display = oriented({width: Number(physical.displayWidthMm), height: Number(physical.displayHeightMm)}, rotated);
  const sourceBezel = physical.bezel || {};
  const bezel = rotated
    ? {top: Number(sourceBezel.left) || 0, right: Number(sourceBezel.top) || 0, bottom: Number(sourceBezel.right) || 0, left: Number(sourceBezel.bottom) || 0}
    : {top: Number(sourceBezel.top) || 0, right: Number(sourceBezel.right) || 0, bottom: Number(sourceBezel.bottom) || 0, left: Number(sourceBezel.left) || 0};

  const outerWidth = outer.width * factor;
  const outerHeight = outer.height * factor;
  const displayWidth = display.width * factor;
  const displayHeight = display.height * factor;
  const displayRadius = Math.max(0, (Number(physical.cornerRadiusMm) || 0) * factor - Math.max(bezel.left, bezel.top) * factor);

  // Contain the CSS viewport in the physical display. Cover/cropping would hide real page content.
  const contentScale = Math.min(displayWidth / viewportSize.width, displayHeight / viewportSize.height);
  const contentWidth = viewportSize.width * contentScale;
  const contentHeight = viewportSize.height * contentScale;
  const safeArea = rotateInsets(viewport.safeArea || {}, rotated);
  const shell = device.shell || {};

  return {
    physicalAvailable: true,
    accuracy: device.metadata?.physicalAccuracy || device.metadata?.accuracy || 'approximate',
    outer,
    display,
    viewport: viewportSize,
    outerWidth,
    outerHeight,
    displayWidth,
    displayHeight,
    bezel,
    displayLeft: bezel.left * factor,
    displayTop: bezel.top * factor,
    displayRadius,
    outerRadius: (Number(physical.cornerRadiusMm) || 0) * factor,
    contentScale,
    contentWidth,
    contentHeight,
    contentOffsetX: (displayWidth - contentWidth) / 2,
    contentOffsetY: (displayHeight - contentHeight) / 2,
    baseHeight: (Number(shell.laptopBaseHeightMm) || 0) * factor,
    safeArea,
    pixelWidth: viewportSize.width * Number(viewport.dpr || 1),
    pixelHeight: viewportSize.height * Number(viewport.dpr || 1),
  };
}

export function calculateFitScale(devices, bounds, options = {}) {
  const padding = options.padding ?? 48;
  const gap = options.gap ?? 32;
  if (!devices.length || bounds.width <= 0 || bounds.height <= 0) return options.min ?? 0.25;
  const maxScale = options.max ?? 1;
  const minScale = options.min ?? 0.16;
  let low = minScale;
  let high = maxScale;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    const rows = arrangeDevices(devices, {scale: mid, gap, padding, maxWidth: bounds.width});
    const right = Math.max(...rows.map(item => item.x + item.width), 0) + padding;
    const bottom = Math.max(...rows.map(item => item.y + item.height), 0) + padding;
    if (right <= bounds.width && bottom <= bounds.height) low = mid;
    else high = mid;
  }
  return clamp(low, minScale, maxScale);
}

export function arrangeDevices(devices, {scale = 0.6, gap = 32, padding = 48, maxWidth = 1400, order = 'category'} = {}) {
  const sorted = [...devices].sort((a, b) => {
    if (order === 'manufacturer') return String(a.profile?.manufacturer || '').localeCompare(String(b.profile?.manufacturer || ''));
    if (order === 'size') return (b.profile?.physical?.outerWidthMm || 0) - (a.profile?.physical?.outerWidthMm || 0);
    if (order === 'orientation') return Number(Boolean(a.rotated)) - Number(Boolean(b.rotated));
    return ({phone: 1, tablet: 2, laptop: 3, desktop: 4}[a.profile?.category] || 9) - ({phone: 1, tablet: 2, laptop: 3, desktop: 4}[b.profile?.category] || 9);
  });
  const result = [];
  let x = padding;
  let y = padding;
  let rowHeight = 0;
  let lastCategory = '';
  for (const item of sorted) {
    const metric = physicalMetrics(item.profile || item, item.rotated, scale);
    const width = metric.outerWidth;
    const height = metric.outerHeight + metric.baseHeight;
    const category = item.profile?.category || '';
    if (x > padding && (x + width > maxWidth - padding || (lastCategory && category !== lastCategory && x > maxWidth * 0.66))) {
      x = padding;
      y += rowHeight + gap;
      rowHeight = 0;
    }
    result.push({id: item.id, x, y, width, height, metric});
    x += width + gap;
    rowHeight = Math.max(rowHeight, height);
    lastCategory = category;
  }
  return result;
}

export function snapPosition(position, options = {}) {
  const grid = options.grid ?? 16;
  const threshold = options.threshold ?? 10;
  const targets = options.targets || [];
  let x = Math.round(position.x / grid) * grid;
  let y = Math.round(position.y / grid) * grid;
  for (const target of targets) {
    if (Math.abs(position.x - target.x) <= threshold) x = target.x;
    if (Math.abs(position.y - target.y) <= threshold) y = target.y;
  }
  return {x: Math.max(0, x), y: Math.max(0, y)};
}

export function alignPositions(items, axis) {
  if (!items.length) return [];
  const horizontal = axis === 'horizontal';
  const value = horizontal ? Math.min(...items.map(item => item.y)) : Math.min(...items.map(item => item.x));
  return items.map(item => ({...item, ...(horizontal ? {y: value} : {x: value})}));
}

export function distributePositions(items, axis) {
  if (items.length < 3) return items.map(item => ({...item}));
  const key = axis === 'vertical' ? 'y' : 'x';
  const size = axis === 'vertical' ? 'height' : 'width';
  const sorted = [...items].sort((a, b) => a[key] - b[key]);
  const start = sorted[0][key];
  const end = sorted[sorted.length - 1][key];
  const total = sorted.reduce((sum, item) => sum + item[size], 0);
  const gap = Math.max(0, (end + sorted.at(-1)[size] - start - total) / (sorted.length - 1));
  let cursor = start;
  return sorted.map(item => {
    const next = {...item, [key]: Math.round(cursor)};
    cursor += item[size] + gap;
    return next;
  });
}
