import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {clampScrollRatio, isSafeMirrorAction, isSafeMirrorInput, isSensitiveField} from '../src/sync-policy.js';
import {guestPolicySource} from '../src/sync.js';

const page = {origin: 'https://shop.example', pathname: '/catalog'};
const click = {
  kind: 'click',
  path: '#load-more',
  origin: page.origin,
  pathname: page.pathname,
  elementType: 'button',
  inForm: false,
  download: false,
};

test('only explicitly non-sensitive text and search inputs can be mirrored', () => {
  assert.equal(isSafeMirrorInput({type: 'text', autocomplete: 'off', name: 'search-term'}), true);
  assert.equal(isSafeMirrorInput({type: 'search', autocomplete: 'off', name: 'filter'}), true);
  assert.equal(isSafeMirrorInput({type: 'password', autocomplete: 'off'}), false);
  assert.equal(isSafeMirrorInput({type: 'email', autocomplete: 'off'}), false);
  assert.equal(isSafeMirrorInput({type: 'text', autocomplete: 'on'}), false);
  assert.equal(isSafeMirrorInput({type: 'text', autocomplete: 'off', name: 'access_token'}), false);
  assert.equal(isSafeMirrorInput({type: 'text', autocomplete: 'off', ariaLabel: 'Phone number'}), false);
  assert.equal(isSafeMirrorInput({type: 'text', autocomplete: 'off', id: 'card-cvv'}), false);
});

test('sensitive field detection catches common credentials and personal data labels', () => {
  assert.equal(isSensitiveField('password'), true);
  assert.equal(isSensitiveField('billing', 'credit-card-number'), true);
  assert.equal(isSensitiveField('phone'), true);
  assert.equal(isSensitiveField('ssn'), true);
  assert.equal(isSensitiveField('bank-account'), true);
  assert.equal(isSensitiveField('search-query'), false);
});

test('same-page button and same-origin link actions are eligible for mirroring', () => {
  assert.equal(isSafeMirrorAction(click, page), true);
  assert.equal(isSafeMirrorAction({...click, elementType: 'link', hrefOrigin: page.origin}, page), true);
});

test('form, submit, download, cross-origin and stale-page actions are rejected', () => {
  assert.equal(isSafeMirrorAction({...click, inForm: true}, page), false);
  assert.equal(isSafeMirrorAction({...click, elementType: 'submit'}, page), false);
  assert.equal(isSafeMirrorAction({...click, download: true}, page), false);
  assert.equal(isSafeMirrorAction({...click, elementType: 'link', hrefOrigin: 'https://payments.example'}, page), false);
  assert.equal(isSafeMirrorAction({...click, origin: 'https://other.example'}, page), false);
  assert.equal(isSafeMirrorAction({...click, pathname: '/account'}, page), false);
  assert.equal(isSafeMirrorAction({...click, path: 'x'.repeat(501)}, page), false);
  assert.equal(isSafeMirrorAction({...click, kind: 'script'}, page), false);
});

test('scroll synchronization ratios are clamped and invalid values are ignored', () => {
  assert.equal(clampScrollRatio(-2), 0);
  assert.equal(clampScrollRatio(.45), .45);
  assert.equal(clampScrollRatio(3), 1);
  assert.equal(clampScrollRatio(Number.NaN), null);
});


test('guest-injected policy source is self-contained and executable in an isolated page context', () => {
  const context = {};
  vm.runInNewContext(guestPolicySource + ';globalThis.policy={isSafeMirrorInput,isSafeMirrorAction};', context);
  assert.equal(context.policy.isSafeMirrorInput({type: 'text', autocomplete: 'off', name: 'search'}), true);
  assert.equal(context.policy.isSafeMirrorInput({type: 'text', autocomplete: 'off', name: 'access_token'}), false);
  assert.equal(context.policy.isSafeMirrorAction({
    kind: 'click', path: '#next', origin: page.origin, pathname: page.pathname,
    elementType: 'button', inForm: false, download: false,
  }, page), true);
});
