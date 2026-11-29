import {createCloud} from './cloud.js';
import {choosePreview, failureState, installPreviewStates, normalizeEngineMode, engineOptions, isLocalTarget, iframePermissionsFor, isSafariBrowser} from './preview-state.js';
import {initLanguage} from './i18n.js';
import {installCanvas} from './canvas.js';
import {installPanels} from './panels.js';
import {createBridge} from './bridge.js';
import {createActionSync} from './sync.js';
import {clampScrollRatio} from './sync-policy.js';
import {installAdvanced} from './advanced.js';
import {normalizeUrl, dimensions, validSize, fixPrompt, auditExpression} from './core.js';
import {buildCatalog, normalizeDevice, profileSummary, getProfile} from './device-profiles.js';
import {createDeviceFrame} from './device-renderers.js';
import {calculateFitScale, physicalMetrics} from './physical-scale.js';
import './tokens.css';
import './style.css';
import './typography.css';
import generatedCatalog from './devices.generated.json';

const desktop = typeof window.vewportDesktop !== 'undefined';
const safariBrowser = !desktop && isSafariBrowser(navigator.userAgent);
const localWorkspaceOrigin = !desktop && location.origin === 'http://127.0.0.1:4178';
const MAX_DEVICES = 12;
const $ = selector => document.querySelector(selector);
const el = (tag, className = '', text = '') => { const node = document.createElement(tag); node.className = className; if (text) node.textContent = text; return node; };
const icon = name => {
  const paths = {
    plus: 'M12 5v14M5 12h14', reload: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7', rotate: 'M20 12a8 8 0 1 0-8 8M20 5v7h-7',
    close: 'M6 6l12 12M18 6 6 18', camera: 'M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    back: 'M19 12H5m7-7-7 7 7 7', forward: 'M5 12h14m-7-7 7 7-7 7', sun: 'M12 4v2m0 12v2M4 12h2m12 0h2M7 7l1 1m8 8 1 1M7 17l1-1m8-8 1-1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    scan: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10', copy: 'M9 9h12v12H9zM3 3h12v3M3 3v12h3',
    monitor: 'M3 4h18v13H3zM8 21h8m-4-4v4', phone: 'M7 3h10v18H7zM10 18h4', tablet: 'M5 3h14v18H5zM10 18h4',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', align: 'M4 7h16M4 12h10M4 17h16',
    tool: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4L15 12l-3-3z',
    info: 'M12 10v7m0-11h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
    warning: 'M12 3 2.5 20h19L12 3zm0 6v5m0 3h.01',
    check: 'm5 12 4 4L19 6',
    error: 'M12 8v5m0 3h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
    terminal: 'M4 5h16v14H4zM8 9l3 3-3 3m5 0h3',
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', paths[name] || paths.monitor); svg.append(path); return svg;
};
function button(label, fn, glyph, className = '') { const b = el('button', `btn ${className}`); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); if (glyph) b.append(icon(glyph)); if (!glyph || className.includes('with-text')) b.append(document.createTextNode(label)); b.addEventListener('click', fn); return b; }

const storageKey = 'vewport.workspace.v2';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(storageKey) || localStorage.getItem('vewport.workspace.v1') || '{}') || {}; } catch { saved = {}; }
let customProfiles = Array.isArray(saved.customProfiles) ? saved.customProfiles.map(normalizeDevice).filter(Boolean) : [];
let editingCustomId = null;
const catalog = buildCatalog([...generatedCatalog, ...customProfiles]);
let currentUrl = '';
try {
  const launchUrl = localWorkspaceOrigin ? new URL(location.href).searchParams.get('url') : '';
  if (launchUrl) { const candidate = normalizeUrl(launchUrl); if (isLocalTarget(candidate)) currentUrl = candidate; }
  if (!currentUrl && saved.url) currentUrl = normalizeUrl(saved.url);
} catch {}
if (localWorkspaceOrigin && new URL(location.href).searchParams.has('url')) history.replaceState(null, '', location.pathname);

let canvasZoom = Number(saved.canvasZoom || saved.zoom) || 0.65;
let scaleMode = ['physical', 'fit', 'manual'].includes(saved.scaleMode) ? saved.scaleMode : 'physical';
let manualScale = Number(saved.manualScale) || 0.65;
let fitScale = Number(saved.fitScale) || 1;
let sync = false;
let active = null;
let report = [];
let consoleEntries = [];
let seq = 0;
let engineMode = normalizeEngineMode(saved.engineMode, false);
let frameMode = ['realistic', 'minimal', 'content', 'outline'].includes(saved.frameMode) ? saved.frameMode : 'realistic';
let frameColor = ['graphite', 'silver', 'black', 'white'].includes(saved.frameColor) ? saved.frameColor : 'graphite';
let actionSync = false;
let advanced = null;
let bridge = null;
let canvasTools = null;
let previews = null;
let cloud = null;
let cloudAvailable = false;
let deferLocalStartup = !desktop && !localWorkspaceOrigin && !safariBrowser && !!currentUrl && isLocalTarget(currentUrl);
const slots = new Map();
const favorites = new Set(Array.isArray(saved.favorites) ? saved.favorites : []);
const recent = Array.isArray(saved.recent) ? saved.recent : [];
const defaults = ['iPhone 15', 'iPad (10th gen)', 'MacBook Air 13 M3'].map(id => getProfile(id, catalog)).filter(Boolean);

const app = $('#app');
app.innerHTML = `
  <header class="top">
    <a class="brand" href="./"><img id="brand-logo" src="./brand/mark-dark.png" alt="Vewport"><span><strong>Vewport</strong><em>.</em></span></a>
    <span class="tagline">Every screen. One workspace.</span>
    <div class="workspace-chip"><span class="status-dot"></span><span>Responsive workspace</span></div>
    <div class="top-right"><span id="mode" class="mode"></span><div id="theme"></div></div>
  </header>
  <section class="toolbar">
    <div id="nav" class="cluster nav-cluster"></div>
    <form id="url-form"><span class="url-prefix">↗</span><input id="url" type="text" spellcheck="false" placeholder="Enter a URL or localhost:3000" aria-label="Website URL"><button class="go" type="submit">Go</button></form>
    <select id="engine-picker" class="engine-picker" aria-label="Rendering engine"></select>
    <div id="tools" class="cluster toolbar-actions"></div>
  </section>
  <section class="status-strip" aria-label="Workspace status">
    <div class="status-item"><span class="status-dot accent"></span><span id="status" role="status">Ready</span></div>
    <div class="status-item"><span>Engine</span><strong id="engine-status">Web Preview</strong></div>
    <div class="status-item"><span>Selection</span><strong id="selection-count">No selection</strong></div>
    <div class="status-item"><span>Devices</span><strong id="count">0 / ${MAX_DEVICES}</strong></div>
    <div class="status-item"><span>Scale</span><strong id="scale-label">Physical</strong></div>
    <div class="status-item"><span>Zoom</span><strong id="zoom-label">65%</strong></div>
  </section>
  <section class="canvas-toolbar">
    <div class="toolbar-group"><span class="eyebrow">Canvas</span><button class="btn" id="arrange" type="button">Arrange</button><button class="btn" id="fit-all" type="button">Fit all</button><button class="btn" id="fit-selected" type="button">Fit selected</button><button class="btn" id="reset-canvas" type="button">Reset</button></div>
    <div class="toolbar-group"><button class="btn" id="free-canvas-toggle" type="button" aria-label="Free canvas" aria-pressed="false">Free canvas</button><button class="btn" id="snap-toggle" type="button" aria-pressed="true">Snap</button><button class="btn" id="group-selected" type="button">Group</button><button class="btn" id="ungroup-selected" type="button">Ungroup</button><button class="btn" id="align-horizontal" type="button">Align H</button><button class="btn" id="align-vertical" type="button">Align V</button><button class="btn" id="distribute-horizontal" type="button">Distribute H</button><button class="btn" id="distribute-vertical" type="button">Distribute V</button></div>
    <div class="toolbar-group"><button class="btn" id="zoom-out" type="button" aria-label="Zoom out">−</button><button class="btn" id="zoom-in" type="button" aria-label="Zoom in">+</button><button class="btn" id="reset-zoom" type="button">100%</button><button class="btn" id="clear-selection" type="button">Clear selection</button></div><div class="toolbar-group toolbar-group-end"><select id="scale-mode" aria-label="Scale mode"><option value="physical">Physical proportion</option><option value="fit">Fit canvas</option><option value="manual">Manual scale</option></select><input id="scale-range" type="range" min="12" max="250" step="1" aria-label="Manual scale"><select id="frame-mode" aria-label="Frame style"><option value="realistic">Realistic</option><option value="minimal">Minimal</option><option value="content">Content only</option><option value="outline">Outline</option></select><select id="frame-color" aria-label="Frame color"><option value="graphite">Graphite</option><option value="silver">Silver</option><option value="black">Black</option><option value="white">White</option></select></div>
  </section>
  <main id="canvas" aria-label="Device workspace" tabindex="0">
    <div id="empty" class="empty"><img id="empty-logo" src="./brand/mark-dark.png" alt="Vewport"><p class="eyebrow">Vewport / Workspace</p><h1>Build for every screen<span>.</span></h1><p>Enter a URL, add device profiles, and compare the same browser viewport across one spatial canvas.</p><small id="hint"></small></div>
    <div id="devices"></div>
  </main>
  <aside id="notifications" class="notification-rail" aria-label="Notifications" hidden></aside>
  <aside id="tools-drawer" class="tools-drawer" hidden><div class="drawer-head"><div><span class="eyebrow">Workspace tools</span><strong>Tools</strong></div><button id="close-tools" class="btn icon-only" type="button" aria-label="Close">×</button></div><div class="tool-grid"><button type="button" data-tool="library">Device library</button><button type="button" data-tool="frames">Frame settings</button><button type="button" data-tool="layout">Layout</button><button type="button" data-tool="sync">Synchronization</button><button type="button" data-tool="audit">Responsive audit</button><button type="button" data-tool="capture">Screenshot</button></div></aside>
  <aside id="drawer" hidden><div class="drawer-head"><strong id="drawer-title">Diagnostics</strong><div id="drawer-actions" class="cluster"></div></div><pre id="output"></pre></aside>
  <footer><span id="footer-status">Vewport · every screen. one workspace.</span><span>v0.8.0</span></footer>
  <dialog id="library"><div class="dialog-head"><div><span class="eyebrow">Device library</span><h2>Add device</h2><p>Model-aware profiles keep physical shell dimensions separate from browser viewport data.</p></div><div id="close-dialog"></div></div><div class="filters"><input id="search" placeholder="Search device profiles" aria-label="Search devices"><select id="category" aria-label="Device category"></select><select id="library-sort" aria-label="Sort devices"><option value="popular">Popular</option><option value="name">Name</option><option value="size">Physical size</option></select></div><div id="catalog"></div><form id="custom" class="custom-form"><div class="form-heading"><strong id="custom-heading">Custom device</strong><span id="custom-hint">Persisted locally</span></div><div class="custom-grid"><input id="custom-name" placeholder="Custom device" aria-label="Custom device name" maxlength="60"><input id="cw" type="number" placeholder="Viewport width" aria-label="Width" min="200" max="7680" required><input id="ch" type="number" placeholder="Viewport height" aria-label="Height" min="200" max="4320" required><input id="cdpr" type="number" placeholder="DPR" aria-label="DPR" min="0.5" max="8" step="0.125" value="1"><input id="ow" type="number" placeholder="Outer width mm" aria-label="Outer width" min="20" max="1000" value="72"><input id="oh" type="number" placeholder="Outer height mm" aria-label="Outer height" min="20" max="1000" value="148"><select id="frame-style" aria-label="Frame type"><option value="iphone">iPhone</option><option value="android">Android</option><option value="ipad">iPad</option><option value="macbook">MacBook</option><option value="windows-laptop">Windows laptop</option><option value="desktop">Desktop</option></select></div><div class="custom-actions"><button class="btn primary" id="custom-submit" type="submit">Add custom</button><button class="btn" id="custom-cancel" type="button" hidden>Cancel edit</button></div></form></dialog>`;

const status = message => { $('#status').textContent = message; $('#footer-status').textContent = message; };
$('#mode').textContent = desktop ? 'Desktop engine' : 'Web preview';
$('#engine-status').textContent = desktop ? 'Desktop engine' : 'Web Preview';
$('#hint').textContent = desktop ? 'Localhost and public HTTP(S) pages · isolated browser guests' : 'Web Preview follows browser embedding rules. Local Engine keeps localhost and blocked sites interactive.';
$('#url').value = currentUrl;
document.documentElement.dataset.theme = saved.theme === 'light' ? 'light' : 'dark';

const BASE_PHYSICAL_SCALE = 3.2;
const getScale = () => BASE_PHYSICAL_SCALE * (scaleMode === 'fit' ? fitScale : scaleMode === 'manual' ? manualScale : 1);
function updateScaleLabel() { $('#scale-label').textContent = scaleMode === 'physical' ? 'Physical' : scaleMode === 'fit' ? 'Fit canvas' : 'Manual'; $('#zoom-label').textContent = `${Math.round(canvasZoom * 100)}%`; }
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      url: currentUrl, canvasZoom, zoom: canvasZoom, scaleMode, manualScale, fitScale, frameMode, frameColor, engineMode,
      freeCanvas: canvasTools?.free || false, theme: document.documentElement.dataset.theme, favorites: [...favorites], recent: recent.slice(0, 24), customProfiles,
      canvasPan: canvasTools?.getPan?.() || null,
      slots: [...slots.values()].map(slot => ({d: slot.d, rotated: slot.rotated, groupId: slot.groupId || null, position: slot.canvasPosition || null})),
    }));
  } catch {}
}
function download(name, data, type = 'application/json') { const a = el('a'); const url = URL.createObjectURL(new Blob([data], {type})); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function output(title, data) { $('#drawer').hidden = false; $('#drawer-title').textContent = title; $('#output').textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2); }
function updateCount() { $('#count').textContent = `${slots.size} / ${MAX_DEVICES}`; $('#empty').hidden = slots.size > 0; persist(); }

function size(slot) {
  const metrics = physicalMetrics(slot.d, slot.rotated, getScale());
  const viewportSize = dimensions(slot.d, slot.rotated);
  const contentOnly = frameMode === 'content';
  const scale = getScale();
  slot.metrics = metrics;
  const physicalLabel = metrics.physicalAvailable
    ? `${slot.d.physical.outerWidthMm} × ${slot.d.physical.outerHeightMm} mm`
    : 'physical dimensions unavailable · viewport only';
  slot.dim.textContent = `${viewportSize.width} × ${viewportSize.height} CSS px · ${slot.d.viewport?.dpr || slot.d.dpr || 1}× DPR · ${physicalLabel}`;
  slot.viewport.style.width = `${viewportSize.width}px`;
  slot.viewport.style.height = `${viewportSize.height}px`;
  slot.viewport.style.transform = `scale(${metrics.contentScale})`;
  slot.viewport.style.left = `${contentOnly ? 0 : metrics.contentOffsetX}px`;
  slot.viewport.style.top = `${contentOnly ? 0 : metrics.contentOffsetY}px`;
  slot.displayStage.style.width = `${contentOnly ? metrics.contentWidth : metrics.displayWidth}px`;
  slot.displayStage.style.height = `${contentOnly ? metrics.contentHeight : metrics.displayHeight}px`;
  slot.displayStage.style.left = `${contentOnly ? 0 : metrics.displayLeft}px`;
  slot.displayStage.style.top = `${contentOnly ? 0 : metrics.displayTop}px`;
  slot.displayStage.style.transform = 'none';
  slot.displayStage.style.borderRadius = `${contentOnly ? 0 : metrics.displayRadius}px`;
  slot.shell.style.width = `${contentOnly ? metrics.contentWidth : metrics.outerWidth}px`;
  slot.shell.style.height = `${contentOnly ? metrics.contentHeight : metrics.outerHeight + metrics.baseHeight}px`;
  slot.shell.style.borderRadius = `${contentOnly ? 0 : metrics.outerRadius}px`;
  slot.shell.style.setProperty('--content-scale', metrics.contentScale);
  slot.shell.style.setProperty('--display-top', `${contentOnly ? 0 : metrics.displayTop}px`);
  slot.shell.style.setProperty('--shell-radius', `${contentOnly ? 0 : metrics.outerRadius}px`);
  slot.shell.style.setProperty('--screen-height', `${contentOnly ? metrics.contentHeight : metrics.outerHeight}px`);
  slot.shell.style.setProperty('--base-height', `${contentOnly ? 0 : metrics.baseHeight}px`);
  slot.shell.style.setProperty('--hinge-height', `${(Number(slot.d.shell?.hingeHeightMm) || 0) * scale}px`);
  slot.shell.style.setProperty('--bezel-top', `${contentOnly ? 0 : metrics.bezel.top * scale}px`);
  slot.shell.style.setProperty('--bezel-right', `${contentOnly ? 0 : metrics.bezel.right * scale}px`);
  slot.shell.style.setProperty('--bezel-bottom', `${contentOnly ? 0 : metrics.bezel.bottom * scale}px`);
  slot.shell.style.setProperty('--bezel-left', `${contentOnly ? 0 : metrics.bezel.left * scale}px`);
  const cutout = slot.d.shell?.cutout;
  slot.shell.style.setProperty('--cutout-width', `${(Number(cutout?.widthMm) || 0) * scale}px`);
  slot.shell.style.setProperty('--cutout-height', `${(Number(cutout?.heightMm) || 0) * scale}px`);
  slot.shell.style.setProperty('--cutout-top', `${(contentOnly ? 0 : metrics.displayTop + (Number(cutout?.topMm) || 0) * scale)}px`);
  slot.shell.style.setProperty('--cutout-radius', `${(Number(cutout?.radiusMm) || 0) * scale}px`);
  slot.card.style.setProperty('--device-shell-width', `${contentOnly ? metrics.contentWidth : metrics.outerWidth}px`);
  slot.shell.dataset.frame = metrics.physicalAvailable ? frameMode : (frameMode === 'content' ? 'content' : 'minimal');
  slot.shell.dataset.color = frameColor;
  slot.shell.dataset.kind = slot.d.category;
  slot.shell.dataset.model = slot.d.shell.frameStyle;
  slot.shell.dataset.family = slot.d.shell.frameStyle;
  slot.shell.dataset.notch = slot.d.shell.notch;
  slot.shell.dataset.orientation = slot.rotated ? 'landscape' : 'portrait';
  slot.shell.dataset.accuracy = slot.d.metadata.accuracy;
  slot.shell.dataset.physical = metrics.physicalAvailable ? 'available' : 'unknown';
  slot.shell.classList.toggle('content-only', contentOnly);
  if (slot.laptopBase) slot.laptopBase.hidden = !metrics.physicalAvailable || !['laptop', 'desktop'].includes(slot.d.category) || contentOnly;
  if (slot.view && desktop && slot.ready) advanced?.applyProfile(slot);
}
function setZoom(value) { canvasZoom = Math.max(.12, Math.min(2.5, Number(value) || 1)); if (scaleMode !== 'manual') $('#scale-range').value = String(Math.round(canvasZoom * 100)); updateScaleLabel(); canvasTools?.setZoom(); persist(); }
function recalculateFitScale() {
  const width = Math.max(160, ($('#canvas')?.clientWidth || 960) - 60) / canvasZoom;
  const height = Math.max(160, ($('#canvas')?.clientHeight || 640) - 96) / canvasZoom;
  fitScale = calculateFitScale([...slots.values()].map(slot => ({id: slot.id, profile: slot.d, rotated: slot.rotated})), {width, height, min: .2, max: 4, scale: BASE_PHYSICAL_SCALE});
}
function clearPreview(slot) { cloud?.release(slot); clearTimeout(slot.navTimer); slot.navId = (slot.navId || 0) + 1; slot.ready = false; slot.view?.remove(); slot.view = null; slot.viewport.replaceChildren(); slot.stateLayer?.remove(); slot.stateLayer = null; }
function cancelPreview(slot) { clearPreview(slot); if (slot.remote) bridge.close(slot); previews.set(slot, 'unavailable', 'Navigation cancelled.', ''); }
function openBrowserUrl(url) {
  if (!url) return false;
  if (desktop) { window.vewportDesktop.external(url).catch(error => status(error.message)); return true; }
  try {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (opened) return true;
  } catch {}
  window.location.assign(url);
  return true;
}
function external(slot) { if (!slot.requested) return; openBrowserUrl(slot.requested); }
function openLocalWorkspace(slot) { const raw = slot?.requested || currentUrl || $('#url').value; const target = new URL('http://127.0.0.1:4178/'); if (raw) target.searchParams.set('url', normalizeUrl(raw)); openBrowserUrl(target.href); status('Opening Local Vewport'); }

function load(slot, url, forceWeb = false) {
  slot.requested = url;
  if (!desktop && localWorkspaceOrigin && isLocalTarget(url) && !bridge?.connected) { clearPreview(slot); previews.set(slot, 'connecting', 'Waiting for the local browser engine…', 'Local'); return; }
  if (!desktop && deferLocalStartup && isLocalTarget(url)) { clearPreview(slot); slot.stateLabel.textContent = 'Press Go to preview local URL'; slot.viewport.replaceChildren(el('div', 'placeholder', 'Press Go to open this saved localhost URL')); return; }
  clearTimeout(slot.navTimer);
  const choice = choosePreview(url, {desktop, connected: bridge?.connected, mode: forceWeb ? 'web' : engineMode, secure: location.protocol === 'https:', safari: safariBrowser});
  if (choice === 'safari-local-required') { clearPreview(slot); previews.set(slot, choice, '', 'Safari'); return; }
  if (choice === 'cloud') { if (slot.remote) bridge.close(slot); clearPreview(slot); previews.set(slot, 'unverified', 'Start an authorized cloud browser session for this device.', 'Cloud'); return; }
  if (choice === 'local') { clearPreview(slot); previews.set(slot, 'connecting', '', 'Local'); bridge.load(slot, url, dimensions(slot.d, slot.rotated), localWorkspaceOrigin ? 'webkit' : undefined); return; }
  if (slot.remote) bridge.close(slot);
  clearPreview(slot);
  if (choice === 'local-required' || choice === 'unverified') { previews.set(slot, choice, '', 'Web'); return; }
  const navId = slot.navId;
  const view = el(desktop ? 'webview' : 'iframe', 'preview');
  slot.view = view;
  const current = () => slot.navId === navId && slots.has(slot.id) && slot.view === view;
  previews.set(slot, 'loading', '', desktop ? 'Desktop' : 'Web');
  slot.navTimer = setTimeout(() => { if (current() && !slot.ready) previews.set(slot, 'timeout', 'No completion event received.', desktop ? 'Desktop' : 'Web'); }, 25000);
  if (desktop) {
    view.setAttribute('partition', `vewport-${slot.id}`); if (slot.d.userAgent) view.setAttribute('useragent', slot.d.userAgent);
    view.addEventListener('did-fail-load', event => { if (current() && event.isMainFrame && event.errorCode !== -3) { clearTimeout(slot.navTimer); previews.set(slot, failureState(event.errorDescription), event.errorDescription, 'Desktop'); } });
    view.addEventListener('did-start-loading', () => { if (current()) { slot.ready = false; previews.set(slot, 'loading', '', 'Desktop'); } });
    view.addEventListener('render-process-gone', () => { if (current()) previews.set(slot, 'crashed', '', 'Desktop'); });
    view.addEventListener('did-navigate', event => { if (current() && sync && active === slot.id && event.url !== slot.requested) { try { const next = normalizeUrl(event.url); slot.requested = next; currentUrl = next; $('#url').value = next; for (const other of slots.values()) if (other !== slot) load(other, next); persist(); } catch {} } });
    view.addEventListener('console-message', event => { if (!current()) return; consoleEntries.push({device: slot.d.name, level: event.level, message: String(event.message).slice(0, 1000), time: new Date().toISOString()}); if (consoleEntries.length > 300) consoleEntries.shift(); });
    view.addEventListener('dom-ready', () => { if (!current()) return; clearTimeout(slot.navTimer); slot.ready = true; previews.set(slot, 'ready', '', 'Desktop'); advanced?.applyProfile(slot); });
  } else {
    view.title = `${slot.d.name} preview`; view.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin'); const permissions = iframePermissionsFor(url); if (permissions) view.setAttribute('allow', permissions); view.referrerPolicy = 'no-referrer';
    view.addEventListener('load', () => { if (!current()) return; clearTimeout(slot.navTimer); previews.set(slot, 'attempted', isLocalTarget(url) ? 'Local preview attempted. If Chrome asks, allow local-network access.' : '', 'Web'); status(isLocalTarget(url) ? 'Local preview attempted' : 'Web preview is unverified'); });
    view.addEventListener('error', () => { if (current()) { clearTimeout(slot.navTimer); previews.set(slot, 'unavailable', 'Frame reported a loading error.', 'Web'); } });
  }
  view.src = url;
  slot.viewport.replaceChildren(view);
}

function reload(slot) { if (slot.remote) { if (!slot.remoteReady && slot.requested) load(slot, slot.requested); else bridge.call('reload', slot).catch(error => previews.set(slot, failureState(error.message), error.message, 'Local')); return; } if (desktop && slot.view) { try { slot.view.reload(); } catch (error) { status(error.message); } return; } if (slot.requested) load(slot, slot.requested, engineMode === 'web' || slot.renderState === 'attempted'); }
function resetWorkspace() { currentUrl = ''; $('#url').value = ''; for (const slot of slots.values()) { clearPreview(slot); bridge?.close(slot); slot.card.remove(); } slots.clear(); canvasTools?.clearSelection(); updateCount(); }
function navigateAll(raw) {
  try {
    const url = normalizeUrl(raw); if (!desktop && new URL(url).origin === location.origin) throw new Error('Use a different origin for previews.');
    currentUrl = url; deferLocalStartup = false; if (advanced) advanced.sampleActive = false; $('#url').value = url; for (const slot of slots.values()) load(slot, url);
    if (!slots.size) defaults.forEach(profile => add(profile));
    if (!recent.includes(url)) recent.unshift(url); persist();
    status(desktop || bridge?.connected ? 'Loading devices…' : 'Opening web previews…');
    if (safariBrowser && isLocalTarget(url)) showEngineHint('Safari requires Local Vewport for localhost previews.', {localWorkspace: true}); else if (!desktop && !bridge?.connected) showEngineHint('Web Preview respects website embedding rules. Use Local Engine for reliable local or blocked-site previews.'); else hideEngineHint();
  } catch (error) { status(error.message); showEngineHint(error.message); }
}
async function capture(slot) { if (slot.remote) { try { const blob = await bridge.call('frame', slot); download(`${slot.d.name.replace(/[^a-z0-9]+/gi, '-')}.jpg`, blob, 'image/jpeg'); } catch (error) { status(error.message); } return; } if (!desktop || !slot.view) { status('Screenshots require desktop preview.'); return; } try { const image = await slot.view.capturePage(); const a = el('a'); a.href = image.toDataURL(); a.download = `${slot.d.name.replace(/[^a-z0-9]+/gi, '-')}.png`; a.click(); status('Screenshot saved'); } catch (error) { status(`Capture failed: ${error.message}`); } }
async function audit() { if (bridge?.connected) { report = []; for (const slot of slots.values()) if (slot.remote) { try { report.push({device: slot.d.name, ...await bridge.call('audit', slot)}); } catch (error) { report.push({device: slot.d.name, error: error.message}); } } output('Responsive audit · Local Engine', report); return; } if (!desktop) { output('Responsive audit', 'Use Local Engine or the Playwright audit command for live inspection.'); return; } report = []; for (const slot of slots.values()) if (slot.view) { try { report.push({device: slot.d.name, url: slot.view.getURL(), ...await slot.view.executeJavaScript(`(${auditExpression.toString()})()`)}); } catch (error) { report.push({device: slot.d.name, error: error.message}); } } output('Responsive audit · heuristic', report); status('Audit finished'); }
function historyStep(direction) { if (bridge?.connected) { for (const slot of slots.values()) if (slot.remote) bridge.call(direction < 0 ? 'back' : 'forward', slot).catch(error => status(error.message)); return; } if (!desktop) { status('Back and forward require the desktop engine.'); return; } for (const slot of slots.values()) { try { if (direction < 0 && slot.view?.canGoBack()) slot.view.goBack(); if (direction > 0 && slot.view?.canGoForward()) slot.view.goForward(); } catch {} } }

function add(device, rotated = false, position = null) {
  if (slots.size >= MAX_DEVICES) { status(`Maximum ${MAX_DEVICES} devices. Remove one first.`); return false; }
  const d = normalizeDevice(device);
  if (!d || !validSize(d.width, d.height)) { status('Invalid device profile'); return false; }
  const id = String(++seq); const card = el('article', 'device'); card.tabIndex = 0; card.setAttribute('aria-label', `${d.name} device preview`); const head = el('div', 'device-head'); const info = el('div', 'device-info'); const name = el('strong', '', d.name); const dim = el('small'); const stateLabel = el('span', 'device-status', 'Idle'); const actions = el('div', 'cluster');
  const frame = createDeviceFrame(d); const {shell, detail, displayStage, viewport, laptopBase, notice} = frame;
  const slot = {id, d, rotated, card, head, dim, shell, detail, displayStage, viewport, laptopBase, notice, stateLabel, view: null, canvasPosition: position};
  info.append(name, dim, stateLabel); head.append(info, actions); card.append(head, shell, notice); $('#devices').append(card); slots.set(id, slot);
  actions.append(button('Rotate', () => { slot.rotated = !slot.rotated; if (scaleMode === 'fit') recalculateFitScale(); size(slot); canvasTools?.refresh(); if (slot.remote && slot.remoteReady) bridge.resize(slot, dimensions(slot.d, slot.rotated)).catch(error => status(error.message)); persist(); }, 'rotate'), button('Reload device', () => reload(slot), 'reload'), button('Open target in new tab', () => { if (!currentUrl) { status('Enter a URL first'); return; } external(slot); }, 'monitor'), button('Capture screenshot', () => capture(slot), 'camera'), button('Duplicate', () => add({...slot.d}, slot.rotated), 'copy'), button('Remove device', () => { clearPreview(slot); bridge?.close(slot); slot.card.remove(); slots.delete(id); canvasTools?.clearSelection(); if (scaleMode === 'fit') recalculateFitScale(); canvasTools?.refresh(); updateCount(); }, 'close'));
  card.addEventListener('pointerenter', () => { active = id; }); card.addEventListener('pointerdown', () => { active = id; });
  if (currentUrl) load(slot, currentUrl); else if (!desktop && advanced?.sampleActive) advanced.sample(slot); else viewport.append(el('div', 'placeholder', 'Ready for a URL'));
  if (scaleMode === 'fit') recalculateFitScale();
  for (const item of slots.values()) size(item);
  canvasTools?.attach(slot); canvasTools?.refresh(); updateCount();
  if (!recent.includes(d.id)) { recent.unshift(d.id); recent.splice(24); }
  return true;
}

function updateBrandLogos() {
  const source = document.documentElement.dataset.theme === 'light' ? './brand/mark-light.png' : './brand/mark-dark.png';
  for (const logo of document.querySelectorAll('#brand-logo, #empty-logo')) logo.src = source;
}
updateBrandLogos();
$('#theme').append(button('Toggle theme', () => { document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; updateBrandLogos(); persist(); }, 'sun'));
$('#nav').append(button('Back', () => historyStep(-1), 'back'), button('Forward', () => historyStep(1), 'forward'), button('Reload all', () => { for (const slot of slots.values()) reload(slot); }, 'reload'));
const syncButton = button('Sync off', () => { if (!desktop && !bridge?.connected) { status('Navigation and scroll sync require Local Engine.'); return; } sync = !sync; syncButton.textContent = sync ? 'Sync on' : 'Sync off'; syncButton.classList.toggle('selected', sync); syncButton.setAttribute('aria-pressed', String(sync)); }, null);
$('#tools').append(syncButton, button('Audit', audit, 'scan', 'with-text'), button('Tools', () => { $('#tools-drawer').hidden = false; }, 'tool', 'with-text'), button('Add device', () => { $('#library').showModal(); $('#search').focus(); }, 'plus', 'primary with-text'));
$('#close-tools').addEventListener('click', () => { $('#tools-drawer').hidden = true; });
for (const item of document.querySelectorAll('[data-tool]')) item.addEventListener('click', () => { const tool = item.dataset.tool; if (tool === 'library') $('#library').showModal(); else if (tool === 'audit') audit(); else if (tool === 'capture') { const slot = canvasTools?.selected[0] || slots.values().next().value; if (slot) capture(slot); } else if (tool === 'frames') $('#frame-mode').focus(); else status(`${item.textContent} ready`); });

$('#scale-mode').value = scaleMode; $('#scale-range').value = String(Math.round((scaleMode === 'manual' ? manualScale : canvasZoom) * 100)); $('#frame-mode').value = frameMode; $('#frame-color').value = frameColor; updateScaleLabel();
$('#scale-mode').addEventListener('change', event => { scaleMode = event.target.value; if (scaleMode === 'fit') recalculateFitScale(); for (const slot of slots.values()) size(slot); $('#scale-range').value = String(Math.round((scaleMode === 'manual' ? manualScale : canvasZoom) * 100)); updateScaleLabel(); canvasTools?.refresh(); persist(); });
$('#scale-range').addEventListener('input', event => { const value = Number(event.target.value) / 100; if (scaleMode === 'manual') { manualScale = value; for (const slot of slots.values()) size(slot); canvasTools?.refresh(); persist(); } else setZoom(value); });
$('#frame-mode').addEventListener('change', event => { frameMode = event.target.value; for (const slot of slots.values()) size(slot); persist(); });
$('#frame-color').addEventListener('change', event => { frameColor = event.target.value; for (const slot of slots.values()) size(slot); persist(); });
$('#url-form').addEventListener('submit', event => { event.preventDefault(); navigateAll($('#url').value); });

const pairDialog = el('dialog', 'settings-dialog'); pairDialog.innerHTML = '<div class="dialog-head"><div><span class="eyebrow">Local Engine</span><h2>Interactive browser engine</h2><p>Use the companion for localhost, private networks, blocked embeds, and WebKit previews.</p></div><div id="pair-close"></div></div><div class="engine-steps"><strong>1. Start the engine in your Vewport project folder</strong><pre>npm install\nnpx playwright install chromium webkit\nnpm run companion</pre><strong>2. Open the local workspace or pair this tab</strong><button class="btn primary" id="open-local-workspace">Open Local Vewport</button><form id="pair-form"><input id="pair-token" type="password" autocomplete="off" required placeholder="Pairing token" aria-label="Pairing token"><button class="btn primary">Connect</button></form><p class="note" id="pair-error" role="status"></p><a class="engine-link" href="https://github.com/AhmedKhaledHussein/Vewport#local-engine" target="_blank" rel="noopener noreferrer">Installation guide ↗</a></div>'; document.body.append(pairDialog); $('#pair-close').append(button('Close', () => pairDialog.close(), 'close')); $('#open-local-workspace').addEventListener('click', () => openLocalWorkspace());
const notifications = $('#notifications');
const syncNotificationStack = () => { [...notifications.children].forEach((node, index) => { node.style.setProperty('--toast-index', String(index)); node.style.setProperty('--toast-offset', `${index * 116}px`); }); notifications.hidden = notifications.children.length === 0; };
const notificationObserver = new MutationObserver(syncNotificationStack);
notificationObserver.observe(notifications, {childList: true});
syncNotificationStack();
const dismissNotification = node => { if (!node || node.classList.contains('toast-exit')) return; clearTimeout(node._toastTimer); node.classList.add('toast-exit'); setTimeout(() => node.remove(), 180); };
const scheduleNotification = node => { clearTimeout(node._toastTimer); node._toastTimer = setTimeout(() => dismissNotification(node), 6000); };
const showEngineHint = text => {
  let hint = $('#engine-hint');
  if (!hint) {
    hint = el('div', 'engine-notification'); hint.id = 'engine-hint';
    const header = el('div', 'notification-header');
    header.append(icon('info'), el('strong', 'notification-device', 'Workspace'), button('Dismiss notification', () => dismissNotification(hint), 'close', 'icon-only notification-close'));
    const message = el('span', 'notification-message');
    const actions = el('div', 'notification-actions');
    actions.append(button('Open Local Vewport', () => openLocalWorkspace(), null, 'with-text'), button('Connect Local Engine', () => pairDialog.showModal(), null, 'with-text'));
    hint.append(header, message, actions); notifications.append(hint);
  }
  hint.querySelector('.notification-message').textContent = text;
  hint.hidden = false;
  notifications.hidden = false;
  scheduleNotification(hint);
};
const hideEngineHint = () => dismissNotification($('#engine-hint'));

const pairForm = $('#pair-form');
previews = installPreviewStates({el, button, icon, notificationRoot: notifications, connect: () => pairDialog.showModal(), retry: slot => load(slot, slot.requested), web: slot => load(slot, slot.requested, true), external, cancel: cancelPreview, cloud: slot => cloud?.show([slot]), openLocalWorkspace, isCloudAvailable: () => cloudAvailable});
bridge = createBridge({status, slots, onState: (slot, state, detail) => previews.set(slot, state, detail, 'Local'), onDisconnect: () => { $('#mode').textContent = 'Engine disconnected'; $('#engine-status').textContent = 'Disconnected'; showEngineHint('Local Engine disconnected. Reconnect to resume.'); }, onConnect: () => { $('#mode').textContent = 'Local Engine'; $('#engine-status').textContent = 'Local Engine'; hideEngineHint(); if (currentUrl && ['auto', 'local'].includes(engineMode)) for (const slot of slots.values()) { slot.notice.hidden = true; load(slot, currentUrl); } } });
pairForm.addEventListener('submit', async event => { event.preventDefault(); const submit = event.target.querySelector('button'); submit.disabled = true; $('#pair-error').textContent = 'Connecting…'; try { await bridge.pair($('#pair-token').value); $('#pair-token').value = ''; pairDialog.close(); } catch (error) { $('#pair-error').textContent = error.message; } finally { submit.disabled = false; } });
if (!desktop) { $('.top-right').prepend(button('Local Engine', () => pairDialog.showModal(), null, 'engine-button')); $('#mode').textContent = 'Engine disconnected'; $('#engine-status').textContent = 'Disconnected'; }

cloud = createCloud({el, button, status, slots, previews, dimensions});
canvasTools = installCanvas({$, slots, status, size, persist, getZoom: () => canvasZoom, getScale, setScale: options => { if (options.mode === 'canvas-zoom' && options.zoom) setZoom(options.zoom); persist(); } });
installPanels({$, el, button, slots, status, output, download, desktop, bridge, getActive: () => active, getReport: () => report, getConsoleEntries: () => consoleEntries, audit, dimensions});
advanced = installAdvanced({desktop, $, el, button, slots, status, output, download, add, size, persist, dimensions, getReport: () => report, getUrl: () => currentUrl, getActive: () => active, load, navigateAll, resetWorkspace, enableActionSync: value => { actionSync = Boolean(value); }, getActionSync: () => actionSync});

const enginePicker = $('#engine-picker');
function populateEnginePicker() { enginePicker.replaceChildren(); for (const [value, label] of engineOptions({desktop, cloudEnabled: cloudAvailable})) { const option = el('option', '', label); option.value = value; enginePicker.append(option); } enginePicker.value = desktop ? 'desktop' : engineMode; }
populateEnginePicker(); enginePicker.addEventListener('change', () => { engineMode = enginePicker.value; persist(); if (currentUrl) for (const slot of slots.values()) load(slot, currentUrl); if (engineMode === 'local' && !bridge.connected) pairDialog.showModal(); if (engineMode === 'cloud' && currentUrl) cloud.show([...slots.values()]); });
if (!desktop) fetch('/api/cloud', {cache: 'no-store', headers: {Accept: 'application/json'}, signal: AbortSignal.timeout(4000)}).then(response => response.ok ? response.json() : null).then(data => { if (!data?.enabled) return; cloudAvailable = true; populateEnginePicker(); for (const slot of slots.values()) previews.refresh(slot); }).catch(() => {});

const categories = ['All', 'Popular', 'Phones', 'Tablets', 'Laptops', 'Desktop', 'Favorites', 'Recently used', 'Custom']; for (const group of categories) { const option = el('option', '', group); option.value = group; $('#category').append(option); }
function resetCustomEditor() {
  editingCustomId = null;
  $('#custom').reset();
  $('#custom-heading').textContent = 'Custom device';
  $('#custom-submit').textContent = 'Add custom';
  $('#custom-cancel').hidden = true;
}
function editCustomProfile(device) {
  editingCustomId = device.id;
  $('#custom-heading').textContent = 'Edit custom device';
  $('#custom-submit').textContent = 'Save custom';
  $('#custom-cancel').hidden = false;
  $('#custom-name').value = device.name;
  $('#cw').value = device.viewport.width;
  $('#ch').value = device.viewport.height;
  $('#cdpr').value = device.viewport.dpr;
  $('#ow').value = device.physical.outerWidthMm;
  $('#oh').value = device.physical.outerHeightMm;
  $('#frame-style').value = device.shell.frameStyle;
  $('#custom').scrollIntoView({behavior: 'smooth', block: 'nearest'});
  $('#custom-name').focus();
}
function removeCustomProfile(device) {
  if (!confirm('Remove this custom profile from the device library? Existing workspace previews will remain.')) return;
  customProfiles = customProfiles.filter(item => item.id !== device.id);
  const index = catalog.findIndex(item => item.id === device.id);
  if (index >= 0) catalog.splice(index, 1);
  favorites.delete(device.id);
  if (editingCustomId === device.id) resetCustomEditor();
  persist();
  renderCatalog();
  status('Custom profile removed from library');
}
function renderCatalog() {
  const query = $('#search').value.toLowerCase();
  const group = $('#category').value;
  const sort = $('#library-sort').value;
  const popular = ['iPhone 17 Pro', 'iPhone 17', 'iPhone 15', 'iPad Air 11 M2', 'iPad (10th gen)', 'MacBook Air 13 M3', 'Galaxy S25', 'Galaxy S24', 'Pixel 9'];
  const list = catalog.filter(device => {
    const matches = `${device.name} ${device.manufacturer} ${device.model}`.toLowerCase().includes(query);
    const categoryMatch = group === 'All'
      || (group === 'Popular' && popular.includes(device.id))
      || (group === 'Phones' && device.category === 'phone')
      || (group === 'Tablets' && device.category === 'tablet')
      || (group === 'Laptops' && device.category === 'laptop')
      || (group === 'Desktop' && device.category === 'desktop')
      || (group === 'Favorites' && favorites.has(device.id))
      || (group === 'Recently used' && recent.includes(device.id))
      || (group === 'Custom' && device.metadata.physicalAccuracy === 'user-defined');
    return matches && categoryMatch;
  });
  const recentRank = id => { const index = recent.indexOf(id); return index < 0 ? Number.MAX_SAFE_INTEGER : index; };
  list.sort((a, b) => sort === 'size'
    ? (Number(b.physical.outerWidthMm) || 0) - (Number(a.physical.outerWidthMm) || 0)
    : sort === 'name' ? a.name.localeCompare(b.name) : recentRank(a.id) - recentRank(b.id));
  const root = $('#catalog');
  root.replaceChildren();
  if (!list.length) root.append(el('p', 'note', 'No matching profiles.'));
  for (const device of list) {
    const row = el('div', 'catalog-item');
    if (device.metadata.physicalAccuracy === 'user-defined') row.classList.add('catalog-item--custom');
    const info = el('div', 'catalog-info');
    const physicalLabel = device.metadata.physicalAccuracy === 'unknown'
      ? 'physical specs unavailable'
      : `${device.physical.outerWidthMm} × ${device.physical.outerHeightMm} mm`;
    info.append(el('strong', '', device.name), el('small', '', `${device.manufacturer} · ${device.viewport.width} × ${device.viewport.height} · ${physicalLabel}`));
    const meta = el('div', 'catalog-meta');
    const accuracyLabel = device.metadata.physicalAccuracy === 'unknown' ? 'viewport only' : device.metadata.accuracy;
    const accuracyClass = device.metadata.physicalAccuracy === 'unknown' ? 'approximate' : device.metadata.accuracy === 'verified' ? 'verified' : 'approximate';
    meta.append(el('span', '', `${device.viewport.dpr}× DPR`), el('span', accuracyClass, accuracyLabel));
    const star = button(favorites.has(device.id) ? 'Remove favorite' : 'Add favorite', event => {
      event.stopPropagation();
      favorites.has(device.id) ? favorites.delete(device.id) : favorites.add(device.id);
      persist();
      renderCatalog();
    }, null, 'favorite-button');
    star.textContent = favorites.has(device.id) ? '★' : '☆';
    const addButton = button(`Add ${device.name}`, () => {
      if (add(device)) status(`${device.name} added`);
    }, 'plus', 'catalog-add');
    row.append(icon(device.category === 'tablet' ? 'tablet' : device.category === 'phone' ? 'phone' : 'monitor'), info, meta, star);
    if (device.metadata.physicalAccuracy === 'user-defined') {
      row.append(button('Edit custom profile', () => editCustomProfile(device), 'copy', 'catalog-add'));
      row.append(button('Remove custom profile', () => removeCustomProfile(device), 'close', 'catalog-add'));
    }
    row.append(addButton);
    root.append(row);
  }
}
$('#search').addEventListener('input', renderCatalog);
$('#category').addEventListener('change', renderCatalog);
$('#library-sort').addEventListener('change', renderCatalog);
$('#close-dialog').append(button('Close', () => $('#library').close(), 'close'));
$('#custom-cancel').addEventListener('click', resetCustomEditor);
renderCatalog();
$('#custom').addEventListener('submit', event => {
  event.preventDefault();
  const width = Number($('#cw').value);
  const height = Number($('#ch').value);
  const outerWidth = Number($('#ow').value);
  const outerHeight = Number($('#oh').value);
  const dpr = Number($('#cdpr').value) || 1;
  const frameStyle = $('#frame-style').value;
  if (!validSize(width, height)) { status('Invalid viewport size'); return; }
  if (!(outerWidth >= 20 && outerWidth <= 1000 && outerHeight >= 20 && outerHeight <= 1000)) { status('Outer dimensions must be between 20 and 1000 mm'); return; }
  if (!(dpr >= .5 && dpr <= 8)) { status('DPR must be between 0.5 and 8'); return; }
  const group = frameStyle === 'desktop' ? 'Desktop' : frameStyle.includes('ipad') ? 'Tablet' : frameStyle.includes('laptop') ? 'Laptop' : 'Phone';
  const id = editingCustomId || `custom-${Date.now()}`;
  const custom = normalizeDevice({
    id,
    name: $('#custom-name').value.trim() || 'Custom device',
    group, width, height, dpr,
    touch: group === 'Phone' || group === 'Tablet',
    source: 'User-defined custom profile',
  });
  const bezelMm = 4;
  const availableWidth = Math.max(1, outerWidth - bezelMm * 2);
  const availableHeight = Math.max(1, outerHeight - bezelMm * 2);
  const viewportRatio = width / height;
  const panelWidth = Math.min(availableWidth, availableHeight * viewportRatio);
  const panelHeight = panelWidth / viewportRatio;
  custom.physical.outerWidthMm = outerWidth;
  custom.physical.outerHeightMm = outerHeight;
  custom.physical.displayWidthMm = panelWidth;
  custom.physical.displayHeightMm = panelHeight;
  custom.physical.bezel = {top: (outerHeight - panelHeight) / 2, right: (outerWidth - panelWidth) / 2, bottom: (outerHeight - panelHeight) / 2, left: (outerWidth - panelWidth) / 2};
  custom.physical.cornerRadiusMm = Math.min(12, Math.min(outerWidth, outerHeight) * .12);
  custom.physical.displayMeasurement = 'user-defined-from-viewport-aspect-ratio';
  custom.shell.frameStyle = frameStyle;
  custom.shell.material = 'User-defined';
  custom.shell.finish = 'Custom';
  custom.shell.laptopBaseHeightMm = group === 'Laptop' ? 36 : 0;
  custom.shell.hingeHeightMm = group === 'Laptop' ? 4 : 0;
  custom.shell.keyboardDeck = group === 'Laptop';
  custom.shell.baseStyle = group === 'Laptop' ? frameStyle : null;
  custom.metadata.accuracy = 'approximate';
  custom.metadata.physicalAccuracy = 'user-defined';
  custom.metadata.specificationSource = 'User-defined custom profile';
  const wasEditing = Boolean(editingCustomId);
  customProfiles = [custom, ...customProfiles.filter(item => item.id !== custom.id)].slice(0, 40);
  const existing = catalog.findIndex(item => item.id === custom.id);
  if (existing >= 0) catalog.splice(existing, 1);
  catalog.push(custom);
  if (wasEditing) {
    for (const slot of slots.values()) {
      if (slot.d.id !== custom.id) continue;
      const frame = createDeviceFrame(custom);
      slot.shell.replaceWith(frame.shell);
      slot.notice.replaceWith(frame.notice);
      Object.assign(slot, frame, {d: custom, view: null, ready: false});
      slot.card.querySelector('.device-info strong').textContent = custom.name;
      slot.card.setAttribute('aria-label', `${custom.name} device preview`);
      size(slot);
      if (slot.remote) bridge.close(slot).finally(() => { if (slot.requested) load(slot, slot.requested); });
      else if (slot.requested) load(slot, slot.requested);
      else if (!desktop && advanced?.sampleActive) advanced.sample(slot);
    }
    if (scaleMode === 'fit') recalculateFitScale();
    for (const slot of slots.values()) size(slot);
    canvasTools?.refresh();
    resetCustomEditor();
    persist();
    renderCatalog();
    status(`${custom.name} updated`);
    return;
  }
  resetCustomEditor();
  if (add(custom)) {
    persist();
    renderCatalog();
    $('#library').close();
    status(`${custom.name} added`);
  }
});

const restored = Array.isArray(saved.slots) ? saved.slots.slice(0, MAX_DEVICES).filter(item => item?.d && validSize(item.d.width || item.d.viewport?.width, item.d.height || item.d.viewport?.height)).map(item => ({...item, d: getProfile(item.d.id, catalog) || normalizeDevice(item.d)})) : [];
for (const item of restored) { add(item.d, Boolean(item.rotated), item.position); const restoredSlot = [...slots.values()].at(-1); if (restoredSlot && item.groupId) { restoredSlot.groupId = item.groupId; restoredSlot.card.dataset.group = item.groupId; } } if (!slots.size) defaults.forEach(profile => add(profile));
setZoom(canvasZoom); if (saved.freeCanvas) canvasTools.setFree(true, true); updateCount(); if (!currentUrl && !desktop) advanced.demo(); else if (currentUrl) showEngineHint('Web Preview respects website embedding rules. If a screen is blank, connect Local Engine.');
if (saved.canvasPan) canvasTools.setPan(saved.canvasPan);
window.addEventListener('resize', () => { if (scaleMode === 'fit') { recalculateFitScale(); for (const slot of slots.values()) size(slot); } canvasTools?.refresh(); });
createActionSync({slots, getActive: () => active, getEnabled: () => actionSync, desktop, status});
let refreshTimer = null; const live = button('Live reload', () => { if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; live.classList.remove('selected'); status('Live reload stopped'); return; } if (!confirm('Reload all previews every 10 seconds? Unsaved page state may be lost.')) return; live.classList.add('selected'); refreshTimer = setInterval(() => { for (const slot of slots.values()) reload(slot); }, 10000); status('Reload every 10s'); }); $('#fit-all').after(live);
let scrollBusy = false;
setInterval(async () => {
  if (!sync || scrollBusy) return;
  const slot = slots.get(active);
  if (!slot) return;
  scrollBusy = true;
  try {
    if (desktop && slot.view) {
      const ratio = await slot.view.executeJavaScript('scrollY / Math.max(1, document.documentElement.scrollHeight-innerHeight)');
      const normalized = clampScrollRatio(ratio);
      if (normalized !== null) {
        await Promise.allSettled([...slots.values()].filter(other => other !== slot && other.view).map(other => other.view.executeJavaScript(`scrollTo(0,Math.max(0,document.documentElement.scrollHeight-innerHeight)*${normalized})`)));
      }
    } else if (bridge?.connected && slot.remoteReady) {
      const state = await bridge.call('state', slot);
      if (typeof state.url === 'string' && state.url && state.url !== slot.requested) {
        const next = normalizeUrl(state.url);
        slot.requested = next;
        currentUrl = next;
        $('#url').value = next;
        for (const other of slots.values()) if (other !== slot) load(other, next);
        persist();
        status('Synchronized navigation from ' + slot.d.name);
      }
      const ratio = clampScrollRatio(state.scroll);
      if (ratio !== null) {
        await Promise.allSettled([...slots.values()].filter(other => other !== slot && other.remoteReady).map(other => bridge.call('scroll', other, {ratio})));
      }
    }
  } catch {} finally { scrollBusy = false; }
}, 350);
if (localWorkspaceOrigin) { engineMode = 'auto'; enginePicker.value = 'auto'; bridge.autoPair().catch(error => { status(error.message); for (const slot of slots.values()) if (slot.renderState === 'connecting') previews.set(slot, 'connection-error', error.message, 'Local'); }); }
$('#url').addEventListener('input', () => { try { const url = normalizeUrl($('#url').value); $('#url-form').dataset.valid = 'true'; $('#url').title = choosePreview(url, {connected: bridge.connected, mode: engineMode, secure: location.protocol === 'https:'}); } catch { $('#url-form').dataset.valid = 'false'; $('#url').title = 'Invalid URL'; } });
initLanguage();
