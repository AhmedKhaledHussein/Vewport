const make = (doc, tag, className) => {
  const element = doc.createElement(tag);
  if (className) element.className = className;
  return element;
};

function addDetail(root, doc, className, label) {
  const item = make(doc, 'span', className);
  if (label) item.setAttribute('aria-hidden', 'true');
  root.append(item);
  return item;
}

function buildKeyboard(base, doc) {
  const deck = make(doc, 'div', 'keyboard-deck');
  const keyboard = make(doc, 'div', 'keyboard-keys');
  const rows = [14, 14, 13, 12, 10];
  for (const count of rows) {
    const row = make(doc, 'div', 'keyboard-row');
    for (let index = 0; index < count; index += 1) row.append(make(doc, 'span', 'keyboard-key'));
    keyboard.append(row);
  }
  const trackpad = make(doc, 'div', 'keyboard-trackpad');
  deck.append(keyboard, trackpad);
  base.append(deck);
}

export function createDeviceFrame(device, doc = document) {
  const shell = make(doc, 'div', 'shell');
  const detail = make(doc, 'div', 'shell-detail');
  const displayStage = make(doc, 'div', 'display-stage');
  const viewport = make(doc, 'div', 'viewport');
  const base = make(doc, 'div', 'laptop-base');
  const notice = make(doc, 'div', 'preview-note');
  const family = device.shell?.frameStyle || 'desktop';
  shell.dataset.family = family;
  shell.dataset.model = family;

  const cutout = device.shell?.cutout;
  if (cutout?.type && cutout.type !== 'none') {
    const aperture = addDetail(detail, doc, `hardware-cutout hardware-cutout--${cutout.type}`, true);
    aperture.dataset.cutout = cutout.type;
  }

  if (device.category === 'phone') {
    addDetail(detail, doc, 'hardware-side-button hardware-side-button--right', true);
    addDetail(detail, doc, 'hardware-volume-button hardware-volume-button--upper', true);
    addDetail(detail, doc, 'hardware-volume-button hardware-volume-button--lower', true);
    if (device.shell?.homeButton) addDetail(detail, doc, 'hardware-home-button', true);
    if (device.shell?.cameraLayout && !cutout) addDetail(detail, doc, 'hardware-front-camera', true);
    if (device.shell?.speakerLayout) addDetail(detail, doc, 'hardware-earpiece', true);
  } else if (device.category === 'tablet') {
    addDetail(detail, doc, 'hardware-tablet-camera', true);
    for (let i = 0; i < 4; i += 1) addDetail(detail, doc, 'hardware-speaker-dot', true);
    addDetail(detail, doc, 'hardware-tablet-button', true);
  } else if (device.category === 'laptop') {
    addDetail(detail, doc, 'hardware-webcam', true);
    addDetail(detail, doc, 'hardware-hinge', true);
    if (device.shell?.keyboardDeck) buildKeyboard(base, doc);
  } else if (device.category === 'desktop') {
    addDetail(detail, doc, 'hardware-monitor-camera', true);
    addDetail(base, doc, 'hardware-monitor-neck', true);
    addDetail(base, doc, 'hardware-monitor-foot', true);
  }

  displayStage.append(viewport);
  shell.append(detail, displayStage, base);
  shell.dataset.frame = 'realistic';
  shell.dataset.color = 'graphite';
  shell.dataset.kind = device.category || 'desktop';
  shell.dataset.notch = device.shell?.notch || 'none';
  return {shell, detail, displayStage, viewport, laptopBase: base, notice};
}
