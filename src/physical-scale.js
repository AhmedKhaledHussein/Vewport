const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function oriented(value, rotated = false) {
  if (!rotated) return {...value};
  return {width: value.height, height: value.width};
}

export function physicalMetrics(device, rotated = false, pixelsPerMm = 1) {
  const physical = device.physical || {};
  const viewport = device.viewport || device;
  const outer = oriented({width: physical.outerWidthMm || 72, height: physical.outerHeightMm || 148}, rotated);
  const display = oriented({width: physical.displayWidthMm || outer.width - 4, height: physical.displayHeightMm || outer.height - 4}, rotated);
  const sourceBezel = physical.bezel || {};
  const bezel = rotated
    ? {top: sourceBezel.left || 0, right: sourceBezel.top || 0, bottom: sourceBezel.right || 0, left: sourceBezel.bottom || 0}
    : {top: sourceBezel.top || 0, right: sourceBezel.right || 0, bottom: sourceBezel.bottom || 0, left: sourceBezel.left || 0};
  const viewportSize = oriented({width: viewport.width, height: viewport.height}, rotated);
  const outerWidth = outer.width * pixelsPerMm;
  const outerHeight = outer.height * pixelsPerMm;
  const displayWidth = display.width * pixelsPerMm;
  const displayHeight = display.height * pixelsPerMm;
  const displayRadius = Math.max(0, (physical.cornerRadiusMm || 0) * pixelsPerMm - Math.max(bezel.left, bezel.top) * pixelsPerMm);
  // Cover the physical display so the preview never leaves a letterbox strip.
  // The viewport keeps its aspect ratio; any excess is clipped by display-stage.
  const contentScale = Math.max(displayWidth / viewportSize.width, displayHeight / viewportSize.height);
  return {
    outer,
    display,
    viewport: viewportSize,
    outerWidth,
    outerHeight,
    displayWidth,
    displayHeight,
    bezel,
    displayLeft: bezel.left * pixelsPerMm,
    displayTop: bezel.top * pixelsPerMm,
    displayRadius,
    contentScale,
    contentWidth: viewportSize.width * contentScale,
    contentHeight: viewportSize.height * contentScale,
    baseHeight: rotated ? (physical.laptopBaseHeightMm || 0) * pixelsPerMm : (physical.laptopBaseHeightMm || 0) * pixelsPerMm,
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
  for (let i = 0; i < 20; i += 1) {
    const mid = (low + high) / 2;
    const metrics = devices.map(device => physicalMetrics(device.profile || device, device.rotated, mid));
    const rows = arrangeDevices(devices, {scale: mid, gap, padding, maxWidth: bounds.width});
    const right = Math.max(...rows.map(item => item.x + item.width), 0) + padding;
    const bottom = Math.max(...rows.map(item => item.y + item.height), 0) + padding;
    if (right <= bounds.width && bottom <= bounds.height) low = mid;
    else high = mid;
    void metrics;
  }
  return clamp(low, minScale, maxScale);
}

export function arrangeDevices(devices, {scale = 0.6, gap = 32, padding = 48, maxWidth = 1400, order = 'category'} = {}) {
  const sorted = [...devices].sort((a, b) => {
    if (order === 'manufacturer') return String(a.profile?.manufacturer).localeCompare(String(b.profile?.manufacturer));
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
    const width = Math.max(metric.outerWidth, metric.contentWidth);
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
