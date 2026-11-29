import {arrangeDevices, alignPositions, distributePositions, snapPosition} from './physical-scale.js';

export function installCanvas({$, slots, status, size, persist, getZoom, getScale, setScale}) {
  const devices = $('#devices');
  const canvas = $('#canvas');
  const selected = new Set();
  let free = false;
  let pan = {x: 0, y: 0};
  let drag = null;
  let panDrag = null;
  let snap = true;
  let grid = 16;

  const selection = () => [...selected].map(id => slots.get(id)).filter(Boolean);
  const emitSelection = () => {
    for (const item of slots.values()) item.card.classList.toggle('selected', selected.has(item.id));
    const label = $('#selection-count');
    if (label) label.textContent = selected.size ? `${selected.size} selected` : 'No selection';
  };
  const clearSelection = () => { selected.clear(); emitSelection(); };
  const select = (slot, additive = false) => {
    if (!additive) selected.clear();
    if (selected.has(slot.id) && additive) selected.delete(slot.id); else selected.add(slot.id);
    emitSelection();
  };
  const place = slot => {
    if (!slot.canvasPosition) slot.canvasPosition = {x: 40, y: 40};
    slot.card.style.left = `${Math.max(0, slot.canvasPosition.x)}px`;
    slot.card.style.top = `${Math.max(0, slot.canvasPosition.y)}px`;
    slot.card.style.position = 'absolute';
  };
  const applyPan = () => { devices.style.transform = `translate(${pan.x}px, ${pan.y}px)`; };
  const setFree = value => {
    free = Boolean(value);
    devices.classList.toggle('free-canvas', free);
    canvas.classList.toggle('canvas-pan-enabled', free);
    const toggle = $('#free-canvas-toggle');
    if (toggle) {
      toggle.textContent = free ? 'Row layout' : 'Free canvas';
      toggle.setAttribute('aria-pressed', String(free));
    }
    if (free) {
      let i = 0;
      for (const slot of slots.values()) {
        if (!slot.canvasPosition) slot.canvasPosition = {x: 40 + (i % 4) * 320, y: 44 + Math.floor(i / 4) * 360};
        place(slot);
        i += 1;
      }
      applyPan();
    } else {
      devices.style.transform = '';
      for (const slot of slots.values()) Object.assign(slot.card.style, {position: '', left: '', top: ''});
    }
    persist();
  };
  const toggleSnap = () => {
    snap = !snap;
    $('#snap-toggle')?.classList.toggle('selected', snap);
    status(snap ? 'Snap to grid enabled' : 'Snap to grid disabled');
  };
  const arrange = (order = 'category') => {
    const list = [...slots.values()];
    if (!list.length) return;
    setFree(true);
    const maxWidth = Math.max(760, canvas.clientWidth - 80);
    const positions = arrangeDevices(list.map(slot => ({id: slot.id, profile: slot.d, rotated: slot.rotated})), {scale: getScale(), maxWidth, order});
    const byId = new Map(positions.map(item => [item.id, item]));
    list.forEach(slot => { const next = byId.get(slot.id); if (next) { slot.canvasPosition = {x: next.x, y: next.y}; place(slot); size(slot); } });
    persist();
    status(`Arranged ${list.length} devices`);
  };
  const fitAll = () => {
    if (!slots.size) return;
    setScale?.({mode: 'fit', bounds: {width: Math.max(360, canvas.clientWidth - 48), height: Math.max(240, canvas.clientHeight - 72)}});
    arrange();
    status('Fit all devices');
  };
  const align = axis => {
    const items = selection();
    if (items.length < 2) { status('Select at least two devices'); return; }
    const next = alignPositions(items.map(slot => ({id: slot.id, x: slot.canvasPosition?.x || 0, y: slot.canvasPosition?.y || 0})), axis);
    const byId = new Map(next.map(item => [item.id, item]));
    items.forEach(slot => { slot.canvasPosition = {...slot.canvasPosition, ...byId.get(slot.id)}; place(slot); });
    persist();
  };
  const distribute = axis => {
    const items = selection();
    if (items.length < 3) { status('Select at least three devices'); return; }
    const next = distributePositions(items.map(slot => ({id: slot.id, x: slot.canvasPosition?.x || 0, y: slot.canvasPosition?.y || 0, width: slot.card.offsetWidth, height: slot.card.offsetHeight})), axis);
    const byId = new Map(next.map(item => [item.id, item]));
    items.forEach(slot => { slot.canvasPosition = {...slot.canvasPosition, ...byId.get(slot.id)}; place(slot); });
    persist();
  };
  const reset = () => { pan = {x: 0, y: 0}; applyPan(); if (free) arrange(); status('Canvas reset'); };

  function attach(slot) {
    const header = slot.card.querySelector('.device-head');
    header.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button')) return;
      select(slot, event.shiftKey || event.metaKey || event.ctrlKey);
      if (!free) return;
      event.preventDefault();
      header.setPointerCapture(event.pointerId);
      const members = selected.has(slot.id) ? selection() : [slot];
      const base = slot.canvasPosition || {x: 0, y: 0};
      drag = {slot, members, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: base.x, y: base.y, positions: members.map(item => ({item, position: {...(item.canvasPosition || {x: 0, y: 0})}}))};
    });
    header.addEventListener('pointermove', event => {
      if (!drag || drag.slot !== slot || drag.pointerId !== event.pointerId) return;
      // Card positions use CSS pixels. Zoom changes card size, while the parent only translates.
      let next = {x: drag.x + event.clientX - drag.startX, y: drag.y + event.clientY - drag.startY};
      if (snap) next = snapPosition(next, {grid, targets: [...slots.values()].filter(item => item !== slot).flatMap(item => item.canvasPosition ? [item.canvasPosition] : [])});
      const dx = next.x - drag.x; const dy = next.y - drag.y;
      drag.positions.forEach(({item, position}) => { item.canvasPosition = {x: position.x + dx, y: position.y + dy}; place(item); });
    });
    header.addEventListener('pointerup', event => { if (drag?.slot === slot && drag.pointerId === event.pointerId) { drag = null; persist(); } });
    slot.card.addEventListener('click', event => {
      if (event.target.closest('.device-head, button, input, select, iframe, webview, .viewport, .remote-screen')) return;
      select(slot, event.shiftKey || event.metaKey || event.ctrlKey);
    });
    if (free) place(slot); else Object.assign(slot.card.style, {position: '', left: '', top: ''});
  }

  canvas.addEventListener('pointerdown', event => {
    if (!free || event.target !== canvas || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    panDrag = {pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: pan.x, y: pan.y};
    canvas.classList.add('is-panning');
  });
  canvas.addEventListener('pointermove', event => {
    if (!panDrag || panDrag.pointerId !== event.pointerId) return;
    pan = {x: panDrag.x + event.clientX - panDrag.startX, y: panDrag.y + event.clientY - panDrag.startY};
    applyPan();
  });
  canvas.addEventListener('pointerup', event => { if (panDrag?.pointerId === event.pointerId) { panDrag = null; canvas.classList.remove('is-panning'); persist(); } });
  canvas.addEventListener('wheel', event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const next = Math.max(.16, Math.min(1.4, getZoom() * (event.deltaY > 0 ? .92 : 1.08)));
    const rect = canvas.getBoundingClientRect();
    const cursor = {x: event.clientX - rect.left, y: event.clientY - rect.top};
    const ratio = next / getZoom();
    pan = {x: cursor.x - (cursor.x - pan.x) * ratio, y: cursor.y - (cursor.y - pan.y) * ratio};
    setScale?.({mode: 'manual', zoom: next});
    applyPan();
  }, {passive: false});

  const api = {
    get free() { return free; },
    get selected() { return selection(); },
    attach,
    setFree,
    fitAll,
    arrange,
    align,
    distribute,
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
    reset,
    clearSelection,
    toggleSnap,
    setGrid(value) { grid = Math.max(4, Number(value) || 16); },
    getPan: () => ({...pan}),
    setPan(value) { pan = {...pan, ...value}; applyPan(); persist(); },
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
  $('#reset-canvas')?.addEventListener('click', reset);
  $('#clear-selection')?.addEventListener('click', clearSelection);
  emitSelection();
  return api;
}
