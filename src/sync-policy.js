export function isSensitiveField(...values) {
  const sensitiveField = /password|passcode|otp|token|secret|credit|card|cvv|cvc|email|phone|address|username|login|auth|session|bank|account|routing|iban|ssn|social|tax|birth|dob|pin|security|payment|postal|zip/i;
  return sensitiveField.test(values.filter(value => typeof value === 'string').join(' '));
}

export function isSafeMirrorInput(input = {}) {
  const type = String(input.type || '').toLowerCase();
  return ['text', 'search'].includes(type)
    && input.autocomplete === 'off'
    && !isSensitiveField(input.name, input.id, input.ariaLabel);
}

export function isSafeMirrorAction(action, location = {}) {
  if (!action || !['click', 'input'].includes(action.kind)) return false;
  if (typeof action.path !== 'string' || action.path.length < 1 || action.path.length > 500) return false;
  if (typeof action.origin !== 'string' || typeof action.pathname !== 'string' || action.pathname.length > 2048) return false;
  if (action.origin !== location.origin || action.pathname !== location.pathname) return false;
  if (action.kind === 'input') return isSafeMirrorInput(action.input || action);
  if (!['button', 'link', 'role-button'].includes(action.elementType)) return false;
  if (action.inForm || action.download) return false;
  if (action.elementType === 'link' && action.hrefOrigin !== action.origin) return false;
  return true;
}

export function clampScrollRatio(value) {
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(1, value));
}
