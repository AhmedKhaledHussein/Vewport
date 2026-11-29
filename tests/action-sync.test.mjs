import assert from 'node:assert/strict';
import test from 'node:test';
import {runInNewContext, runInContext, createContext} from 'node:vm';
import {installGuestRecorder, applyGuestAction} from '../src/sync.js';

function guest() {
  const events = new Map();
  const button = {
    id: 'counter',
    matches: selector => selector.includes('button[type=button]'),
    hasAttribute: () => false,
    closest: selector => selector === 'form' ? null : button,
    click: () => events.get('click')({isTrusted: false, target: button}),
  };
  const context = createContext({
    window: {},
    location: new URL('http://127.0.0.1/page'),
    CSS: {escape: value => value},
    document: {
      addEventListener: (type, listener) => events.set(type, listener),
      querySelector: selector => selector === '#counter' ? button : null,
    },
  });
  runInContext('(' + installGuestRecorder.toString() + ')()', context);
  return {context, press: () => events.get('click')({isTrusted: true, target: button})};
}

test('action sync records a trusted click once and does not record the mirrored click', () => {
  const source = guest();
  const destination = guest();
  source.press();
  const [action] = source.context.window.__vewportRecorder.drain();
  assert.equal(action.path, '#counter');
  assert.equal(source.context.window.__vewportRecorder.drain().length, 0);
  destination.context.action = action;
  assert.equal(runInContext('(' + applyGuestAction.toString() + ')(action)', destination.context), true);
  assert.equal(destination.context.window.__vewportRecorder.drain().length, 0);
});

test('action sync rejects a mirror intended for another page before querying its document', () => {
  const action = {origin: 'http://127.0.0.1', pathname: '/previous', path: '#counter', kind: 'click'};
  const document = {querySelector: () => assert.fail('Mismatched page was queried')};
  const location = new URL('http://127.0.0.1/current');
  assert.equal(runInNewContext('(' + applyGuestAction.toString() + ')(action)', {action, document, location}), false);
});
