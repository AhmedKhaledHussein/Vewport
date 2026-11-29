import {
  arrangeDevices, alignPositions, distributePositions, snapPosition,
  boundsForRects, rectsOverlap, smartAlignment, zoomPanAtPoint,
} from './physical-scale.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function installCanvas({$, slots, status, size, persist, getZoom, getScale, setScale}) {
  const devices = $('#devices');
  const canvas = $('#canvas');
  devices.style.position = 'relative';
  devices.style.transformOrigin = '0 0';
  const guideLayer = document.createElement('div');
  guideLayer.className = 'canvas-guides';
  guideLayer.setAttribute('aria-hidden', 'true');
  devices.append(guideLayer);

  const selected = new Set();
  let free = false;
  let pan = {x: 0, y: 0};
  let drag = null;
  let panDrag = null;
  let snap = true;
  let grid = 16;
  let suppressCardClick = false;

  const zoom = () => clamp(Number(getZoom()) || 1, .1, 3);
  const selection = () => [...selected].map(id => slots.get(id)).filter(Boolean);
  const rectFor = slot => ({
    id: slot.id,
    x: Number(slot.canvasPosition?.x) || 0,
    y: Number(slot.canvasPosition?.y) || 0,
    width: Math.max(1, slot.card.offsetWidth),
    height: Math.max(1, slot.card.offsetHeight),
  });
  const rectsFor = list => list.map(rectFor);
  const union = rects => boundsForRects(rects);
  const emitSelection = () => {
    for (const item of slots.values()) item.card.classList.toggle('selected', selected.has(item.id));
    const label = $('#selection-count');
    if (label) label.textContent = selected.size ? `${selected.size} selected` : 'No selection';
  };
  const clearSelection = () => { selected.clear(); emitSelection(); };
  const select = (slot, additive = false) => {
    const members = slot.groupId
      ? [...slots.values()].filter(item => item.groupId === slot.groupId)
      : [slot];
    const allSelected = members.every(item => selected.has(item.id));
    if (!additive) selected.clear();
    if (additive && allSelected) members.forEach(item => selected.delete(item.id));
    else members.forEach(item => selected.add(item.id));
    emitSelection();
  };
  const applyTransform = () => {
    devices.style.transform = `translate(${pan.x}px, ${pan.y}px) scale(${zoom()})`;
  };
  const place = slot => {
    if (!slot.canvasPosition) slot.canvasPosition = findNextPosition(slot);
    slot.card.style.position = 'absolute';
    slot.card.style.left = `${Math.max(0, slot.canvasPosition.x)}px`;
    slot.card.style.top = `${Math.max(0, slot.canvasPosition.y)}px`;
  };
  function findNextPosition(slot) {
    const existing = [...slots.values()].filter(item => item !== slot && item.canvasPosition).map(rectFor);
    const bounds = union(existing);
    return {x: 48, y: bounds ? bounds.bottom + 36 : 48};
  }
  const updateBounds = () => {
    if (!free) return;
    const bounds = union(rectsFor([...slots.values()]));
    const padding = 64;
    devices.style.width = `${Math.max(canvas.clientWidth, (bounds?.right || 0) + padding)}px`;
    devices.style.height = `${Math.max(canvas.clientHeight, (bounds?.bottom || 0) + padding)}px`;
  };
  const drawGuides = guides => {
    guideLayer.replaceChildren();
    for (const guide of guides || []) {
      const line = document.createElement('span');
      line.className = `canvas-guide canvas-guide--${guide.axis}`;
      if (guide.axis === 'vertical') {
        line.style.left = `${guide.value}px`;
        line.style.top = `${guide.start}px`;
        line.style.height = `${Math.max(1, guide.end - guide.start)}px`;
      } else {
        line.style.top = `${guide.value}px`;
        line.style.left = `${guide.start}px`;
        line.style.width = `${Math.max(1, guide.end - guide.start)}px`;
      }
      guideLayer.append(line);
    }
  };
  const clearGuides = () => guideLayer.replaceChildren();
  const setFree = (value, preservePositions = false) => {
    const next = Boolean(value);
    if (next === free) return;
    if (next) {
      // Capture the current flow layout before switching cards to absolute positioning.
      const rootRect = devices.getBoundingClientRect();
      const currentZoom = zoom();
      for (const slot of slots.values()) {
        if (!preservePositions || !slot.canvasPosition) {
          const cardRect = slot.card.getBoundingClientRect();
          slot.canvasPosition = {
            x: Math.max(0, (cardRect.left - rootRect.left) / currentZoom),
            y: Math.max(0, (cardRect.top - rootRect.top) / currentZoom),
          };
        }
      }
      free = true;
      devices.classList.add('free-canvas');
      canvas.classList.add('canvas-pan-enabled');
      for (const slot of slots.values()) place(slot);
      updateBounds();
    } else {
      free = false;
      devices.classList.remove('free-canvas');
      canvas.classList.remove('canvas-pan-enabled');
      for (const slot of slots.values()) Object.assign(slot.card.style, {position: '', left: '', top: ''});
      devices.style.width = '';
      devices.style.height = '';
      clearGuides();
    }
    const toggle = $('#free-canvas-toggle');
    if (toggle) {
      toggle.textContent = free ? 'Row layout' : 'Free canvas';
      toggle.setAttribute('aria-pressed', String(free));
    }
    applyTransform();
    persist();
  };
  const toggleSnap = () => {
    snap = !snap;
    $('#snap-toggle')?.classList.toggle('selected', snap);
    status(snap ? 'Smart snapping enabled' : 'Smart snapping disabled');
  };
  const arrange = (order = 'category') => {
    const list = [...slots.values()];
    if (!list.length) return;
    setFree(true);
    const maxWidth = Math.max(760, (canvas.clientWidth - 96) / zoom());
    const positions = arrangeDevices(list.map(slot => ({
      id: slot.id, profile: slot.d, rotated: slot.rotated,
      layoutWidth: slot.card.offsetWidth, layoutHeight: slot.card.offsetHeight,
    })), {scale: getScale(), maxWidth, order, gap: 32, padding: 48});
    const byId = new Map(positions.map(item => [item.id, item]));
    list.forEach(slot => {
      const next = byId.get(slot.id);
      if (next) { slot.canvasPosition = {x: next.x, y: next.y}; place(slot); }
    });
    updateBounds();
    clearGuides();
    persist();
    status(`Arranged ${list.length} devices without overlap`);
  };
  const fit = items => {
    if (!items.length) return;
    setFree(true);
    updateBounds();
    const rects = rectsFor(items);
    const bounds = union(rects);
    if (!bounds || bounds.width <= 0 || bounds.height <= 0) return;
    const padding = 40;
    const availableWidth = Math.max(160, canvas.clientWidth - padding * 2);
    const availableHeight = Math.max(160, canvas.clientHeight - padding * 2);
    const nextZoom = clamp(Math.min(availableWidth / bounds.width, availableHeight / bounds.height), .12, 2.5);
    const originX = devices.offsetLeft;
    const originY = devices.offsetTop;
    pan = {
      x: (canvas.clientWidth - bounds.width * nextZoom) / 2 - originX - bounds.left * nextZoom,
      y: (canvas.clientHeight - bounds.height * nextZoom) / 2 - originY - bounds.top * nextZoom,
    };
    setScale?.({mode: 'canvas-zoom', zoom: nextZoom});
    applyTransform();
    persist();
    status(items.length === slots.size ? 'All devices fitted to canvas' : 'Selected devices fitted to canvas');
  };
  const fitAll = () => fit([...slots.values()]);
  const fitSelected = () => {
    const items = selection();
    if (!items.length) { status('Select devices to fit'); return; }
    fit(items);
  };
  const zoomAt = (next, cursor) => {
    const nextZoom = clamp(next, .12, 2.5);
    pan = zoomPanAtPoint(pan, cursor, zoom(), nextZoom);
    setScale?.({mode: 'canvas-zoom', zoom: nextZoom});
    applyTransform();
    persist();
  };
  const zoomBy = factor => {
    const cursor = {
      x: canvas.clientWidth / 2 - devices.offsetLeft,
      y: canvas.clientHeight / 2 - devices.offsetTop,
    };
    zoomAt(zoom() * factor, cursor);
  };
  const resetZoom = () => {
    pan = {x: 0, y: 0};
    setScale?.({mode: 'canvas-zoom', zoom: 1});
    applyTransform();
    persist();
    status('Canvas zoom reset');
  };
  const align = axis => {
    const items = selection();
    if (items.length < 2) { status('Select at least two devices'); return; }
    const next = alignPositions(rectsFor(items), axis);
    const byId = new Map(next.map(item => [item.id, item]));
    items.forEach(slot => { slot.canvasPosition = {...slot.canvasPosition, ...byId.get(slot.id)}; place(slot); });
    updateBounds();
    persist();
  };
  const distribute = axis => {
    const items = selection();
    if (items.length < 3) { status('Select at least three devices'); return; }
    const next = distributePositions(rectsFor(items), axis);
    const byId = new Map(next.map(item => [item.id, item]));
    items.forEach(slot => { slot.canvasPosition = {...slot.canvasPosition, ...byId.get(slot.id)}; place(slot); });
    updateBounds();
    persist();
  };

  function resolveOverlaps(moving, targets, dx, dy) {
    const gap = 20 / zoom();
    let rect = {...moving, x: (moving.x ?? moving.left) + dx, y: (moving.y ?? moving.top) + dy};
    let changed = false;
    for (let pass = 0; pass < 4; pass += 1) {
      let found = false;
      for (const target of targets) {
        if (!rectsOverlap(rect, target, gap)) continue;
        const candidates = [
          {dx: target.x - gap - (rect.x + rect.width), dy: 0},
          {dx: target.x + target.width + gap - rect.x, dy: 0},
          {dx: 0, dy: target.y - gap - (rect.y + rect.height)},
          {dx: 0, dy: target.y + target.height + gap - rect.y},
        ];
        const next = candidates.sort((a, b) => ((a.dx - dx) ** 2 + (a.dy - dy) ** 2) - ((b.dx - dx) ** 2 + (b.dy - dy) ** 2))[0];
        dx = next.dx;
        dy = next.dy;
        rect = {...moving, x: (moving.x ?? moving.left) + dx, y: (moving.y ?? moving.top) + dy};
        found = true;
        changed = true;
      }
      if (!found) break;
    }
    return {dx, dy, changed};
  }

  function attach(slot) {
    const header = slot.card.querySelector('.device-head');
    header.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button')) return;
      if (!free) return;
      select(slot, event.shiftKey || event.metaKey || event.ctrlKey);
      suppressCardClick = true;
      event.preventDefault();
      header.setPointerCapture(event.pointerId);
      const members = selected.has(slot.id) ? selection() : [slot];
      const positions = members.map(item => ({item, position: {...(item.canvasPosition || {x: 0, y: 0})}}));
      const moving = union(positions.map(({item, position}) => ({id: item.id, x: position.x, y: position.y, width: item.card.offsetWidth, height: item.card.offsetHeight})));
      drag = {slot, members, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: slot.canvasPosition?.x || 0, y: slot.canvasPosition?.y || 0, positions, moving, moved: false};
    });
    header.addEventListener('pointermove', event => {
      if (!drag || drag.slot !== slot || drag.pointerId !== event.pointerId) return;
      const factor = zoom();
      let next = {
        x: drag.x + (event.clientX - drag.startX) / factor,
        y: drag.y + (event.clientY - drag.startY) / factor,
      };
      if (Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY) > 2) drag.moved = true;
      let dx = next.x - drag.x;
      let dy = next.y - drag.y;
      if (snap) {
        const gridPosition = snapPosition(next, {grid});
        dx += gridPosition.x - next.x;
        dy += gridPosition.y - next.y;
      }
      const moving = {...drag.moving, x: drag.moving.left + dx, y: drag.moving.top + dy, width: drag.moving.width, height: drag.moving.height};
      const members = new Set(drag.members.map(item => item.id));
      const targets = rectsFor([...slots.values()].filter(item => !members.has(item.id)));
      const alignment = snap ? smartAlignment(moving, targets, 8 / factor) : {dx: 0, dy: 0, guides: []};
      dx += alignment.dx;
      dy += alignment.dy;
      const collision = resolveOverlaps(drag.moving, targets, dx, dy);
      dx = collision.dx;
      dy = collision.dy;
      drag.positions.forEach(({item, position}) => {
        item.canvasPosition = {x: Math.max(0, position.x + dx), y: Math.max(0, position.y + dy)};
        place(item);
      });
      drawGuides(collision.changed ? [] : alignment.guides);
      if (drag.moved) canvas.classList.add('is-moving');
      updateBounds();
    });
    const finishDrag = event => {
      if (!drag || drag.slot !== slot || drag.pointerId !== event.pointerId) return;
      drag = null;
      canvas.classList.remove('is-moving');
      clearGuides();
      updateBounds();
      persist();
      setTimeout(() => { suppressCardClick = false; }, 0);
    };
    header.addEventListener('pointerup', finishDrag);
    header.addEventListener('pointercancel', finishDrag);
    slot.card.addEventListener('click', event => {
      if (suppressCardClick) { suppressCardClick = false; return; }
      if (event.target.closest('button, input, select, iframe, webview, .viewport, .remote-screen')) return;
      select(slot, event.shiftKey || event.metaKey || event.ctrlKey);
    });
    if (free) place(slot);
  }

  canvas.addEventListener('pointerdown', event => {
    if (!free || event.button !== 0 || event.target.closest('.device, button, input, select')) return;
    canvas.setPointerCapture(event.pointerId);
    panDrag = {pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: pan.x, y: pan.y};
    canvas.classList.add('is-panning');
    canvas.classList.add('is-moving');
  });
  canvas.addEventListener('pointermove', event => {
    if (!panDrag || panDrag.pointerId !== event.pointerId) return;
    pan = {x: panDrag.x + event.clientX - panDrag.startX, y: panDrag.y + event.clientY - panDrag.startY};
    applyTransform();
  });
  const finishPan = event => {
    if (panDrag?.pointerId !== event.pointerId) return;
    panDrag = null;
    canvas.classList.remove('is-panning', 'is-moving');
    persist();
  };
  canvas.addEventListener('pointerup', finishPan);
  canvas.addEventListener('pointercancel', finishPan);
  canvas.addEventListener('wheel', event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const cursor = {
      x: event.clientX - rect.left + canvas.scrollLeft - devices.offsetLeft,
      y: event.clientY - rect.top + canvas.scrollTop - devices.offsetTop,
    };
    zoomAt(zoom() * (event.deltaY > 0 ? .92 : 1.08), cursor);
  }, {passive: false});

  const api = {
    get free() { return free; },
    get selected() { return selection(); },
    attach,
    setFree,
    fitAll,
    fitSelected,
    arrange,
    align,
    distribute,
    zoomBy,
    resetZoom,
    groupSelected() {
      const items = selection();
      if (items.length < 2) { status('Select at least two devices'); return; }
      const groupId = `group-${Date.now()}`;
      items.forEach(item => { item.groupId = groupId; item.card.dataset.group = groupId; });
      persist();
      status(`Grouped ${items.length} devices`);
    },
    ungroupSelected() {
      selection().forEach(item => { delete item.groupId; delete item.card.dataset.group; });
      persist();
      status('Ungrouped selected devices');
    },
    reset() { pan = {x: 0, y: 0}; applyTransform(); if (free) arrange(); status('Canvas reset'); },
    clearSelection,
    selectAll() { selected.clear(); for (const slot of slots.values()) selected.add(slot.id); emitSelection(); },
    nudgeSelected(dx, dy) {
      const items = selection();
      if (!items.length) return;
      items.forEach(item => {
        const next = snapPosition({x: (item.canvasPosition?.x || 0) + dx, y: (item.canvasPosition?.y || 0) + dy}, {grid: snap ? grid : 1});
        item.canvasPosition = next;
        if (free) place(item);
      });
      if (free) updateBounds();
      persist();
    },
    toggleSnap,
    setGrid(value) { grid = Math.max(4, Number(value) || 16); },
    getPan: () => ({...pan}),
    setPan(value) { pan = {...pan, ...value}; applyTransform(); persist(); },
    setZoom() { applyTransform(); },
    refresh() { if (free) { for (const slot of slots.values()) place(slot); updateBounds(); } },
  };
  $('#free-canvas-toggle')?.addEventListener('click', () => setFree(!free));
  $('#fit-all')?.addEventListener('click', fitAll);
  $('#arrange')?.addEventListener('click', () => arrange());
  $('#align-horizontal')?.addEventListener('click', () => align('horizontal'));
  $('#align-vertical')?.addEventListener('click', () => align('vertical'));
  $('#distribute-horizontal')?.addEventListener('click', () => distribute('horizontal'));
  $('#distribute-vertical')?.addEventListener('click', () => distribute('vertical'));
  $('#group-selected')?.addEventListener('click', () => api.groupSelected());
  $('#ungroup-selected')?.addEventListener('click', () => api.ungroupSelected());
  $('#snap-toggle')?.addEventListener('click', toggleSnap);
  $('#reset-canvas')?.addEventListener('click', resetZoom);
  $('#fit-selected')?.addEventListener('click', fitSelected);
  $('#zoom-in')?.addEventListener('click', () => zoomBy(1.1));
  $('#zoom-out')?.addEventListener('click', () => zoomBy(.9));
  $('#reset-zoom')?.addEventListener('click', resetZoom);
  $('#clear-selection')?.addEventListener('click', clearSelection);
  document.addEventListener('keydown', event => {
    if (event.target?.closest?.('input, textarea, select, [contenteditable="true"], dialog')) return;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (command && key === 'a') { event.preventDefault(); api.selectAll(); return; }
    if (command && key === 'g') { event.preventDefault(); event.shiftKey ? api.ungroupSelected() : api.groupSelected(); return; }
    if (event.key === 'Escape') { api.clearSelection(); clearGuides(); return; }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!selected.size) return;
      event.preventDefault();
      const step = event.shiftKey ? grid * 4 : (snap ? grid : 1);
      api.nudgeSelected(event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0, event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0);
      return;
    }
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomBy(1.1); }
    else if (event.key === '-') { event.preventDefault(); zoomBy(.9); }
    else if (event.key === '0') { event.preventDefault(); resetZoom(); }
    else if (event.key === 'Home') { event.preventDefault(); fitAll(); }
  });
  emitSelection();
  return api;
}
