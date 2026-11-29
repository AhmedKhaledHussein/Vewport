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

export function fitPanelToShell(outerWidthMm, outerHeightMm, viewportWidth, viewportHeight, bezelMm = 4) {
  if (![outerWidthMm, outerHeightMm, viewportWidth, viewportHeight, bezelMm].every(value => Number.isFinite(Number(value)))) return null;
  const outerWidth = Number(outerWidthMm);
  const outerHeight = Number(outerHeightMm);
  const width = Number(viewportWidth);
  const height = Number(viewportHeight);
  const bezel = Math.max(0, Number(bezelMm));
  if (![outerWidth, outerHeight, width, height].every(positive) || outerWidth <= bezel * 2 || outerHeight <= bezel * 2) return null;
  const availableWidth = outerWidth - bezel * 2;
  const availableHeight = outerHeight - bezel * 2;
  const ratio = width / height;
  const panelWidth = Math.min(availableWidth, availableHeight * ratio);
  const panelHeight = panelWidth / ratio;
  const horizontalBezel = (outerWidth - panelWidth) / 2;
  const verticalBezel = (outerHeight - panelHeight) / 2;
  return {
    width: panelWidth,
    height: panelHeight,
    bezel: {top: verticalBezel, right: horizontalBezel, bottom: verticalBezel, left: horizontalBezel},
    viewportAspectRatio: ratio,
  };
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
  const gap = options.gap ?? 32;
  const padding = options.padding ?? 48;
  const width = Number(bounds?.width);
  const height = Number(bounds?.height);
  if (!devices.length || !(width > 0) || !(height > 0)) return options.min ?? 0.12;
  const baseScale = options.scale ?? 3.2;
  const layout = arrangeDevices(devices, {
    scale: baseScale,
    gap,
    padding,
    maxWidth: options.maxWidth || width,
    order: options.order || 'category',
  });
  const world = boundsForRects(layout);
  if (!world || !(world.width > 0) || !(world.height > 0)) return options.min ?? 0.12;
  return clamp(Math.min(width / world.width, height / world.height), options.min ?? 0.12, options.max ?? 2);
}
export function arrangeDevices(devices, {scale = 3.2, gap = 32, padding = 48, maxWidth = 1400, order = 'category'} = {}) {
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
    const width = Math.max(metric.outerWidth, Number(item.layoutWidth) || 0);
    const height = Math.max(metric.outerHeight + metric.baseHeight, Number(item.layoutHeight) || 0);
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

export function boundsForRects(rects) {
  if (!rects.length) return null;
  const left = Math.min(...rects.map(item => item.x));
  const top = Math.min(...rects.map(item => item.y));
  const right = Math.max(...rects.map(item => item.x + item.width));
  const bottom = Math.max(...rects.map(item => item.y + item.height));
  return {left, top, right, bottom, width: right - left, height: bottom - top};
}

export function rectsOverlap(a, b, gap = 0) {
  return a.x < b.x + b.width + gap && a.x + a.width + gap > b.x
    && a.y < b.y + b.height + gap && a.y + a.height + gap > b.y;
}

export function resolveRectCollisions(moving, targets, dx = 0, dy = 0, gap = 20, options = {}) {
  const originX = Number(moving.x ?? moving.left) || 0;
  const originY = Number(moving.y ?? moving.top) || 0;
  const width = Math.max(0, Number(moving.width) || 0);
  const height = Math.max(0, Number(moving.height) || 0);
  const minX = Number(options.minX ?? 0);
  const minY = Number(options.minY ?? 0);
  let x = Math.max(minX, originX + dx);
  let y = Math.max(minY, originY + dy);
  let changed = x !== originX + dx || y !== originY + dy;
  for (let pass = 0; pass < Math.max(1, options.maxPasses ?? 8); pass += 1) {
    let moved = false;
    for (const target of targets) {
      const rect = {x, y, width, height};
      if (!rectsOverlap(rect, target, gap)) continue;
      const candidates = [
        {x: target.x - gap - width, y},
        {x: target.x + target.width + gap, y},
        {x, y: target.y - gap - height},
        {x, y: target.y + target.height + gap},
      ].filter(item => item.x >= minX && item.y >= minY);
      if (!candidates.length) continue;
      candidates.sort((a, b) => (a.x - x) ** 2 + (a.y - y) ** 2 - ((b.x - x) ** 2 + (b.y - y) ** 2));
      const next = candidates[0];
      if (next.x !== x || next.y !== y) {
        x = next.x;
        y = next.y;
        moved = true;
        changed = true;
      }
    }
    if (!moved) break;
  }
  return {dx: x - originX, dy: y - originY, changed, rect: {x, y, width, height}};
}

export function smartAlignment(moving, targets, threshold = 8) {
  let bestX = null;
  let bestY = null;
  const movingX = [moving.x, moving.x + moving.width / 2, moving.x + moving.width];
  const movingY = [moving.y, moving.y + moving.height / 2, moving.y + moving.height];
  for (const target of targets) {
    const targetX = [target.x, target.x + target.width / 2, target.x + target.width];
    const targetY = [target.y, target.y + target.height / 2, target.y + target.height];
    for (const x of movingX) for (const tx of targetX) {
      const delta = tx - x;
      if (Math.abs(delta) <= threshold && (!bestX || Math.abs(delta) < Math.abs(bestX.delta))) {
        bestX = {delta, value: tx, start: Math.min(moving.y, target.y), end: Math.max(moving.y + moving.height, target.y + target.height)};
      }
    }
    for (const y of movingY) for (const ty of targetY) {
      const delta = ty - y;
      if (Math.abs(delta) <= threshold && (!bestY || Math.abs(delta) < Math.abs(bestY.delta))) {
        bestY = {delta, value: ty, start: Math.min(moving.x, target.x), end: Math.max(moving.x + moving.width, target.x + target.width)};
      }
    }
  }
  return {
    dx: bestX?.delta || 0,
    dy: bestY?.delta || 0,
    guides: [
      ...(bestX ? [{axis: 'vertical', value: bestX.value, start: bestX.start, end: bestX.end}] : []),
      ...(bestY ? [{axis: 'horizontal', value: bestY.value, start: bestY.start, end: bestY.end}] : []),
    ],
  };
}

export function zoomPanAtPoint(pan, cursor, oldZoom, newZoom) {
  const previous = positive(oldZoom) ? Number(oldZoom) : 1;
  const next = positive(newZoom) ? Number(newZoom) : previous;
  const ratio = next / previous;
  return {
    x: cursor.x - (cursor.x - pan.x) * ratio,
    y: cursor.y - (cursor.y - pan.y) * ratio,
  };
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
