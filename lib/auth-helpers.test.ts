import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAuthContactDisplay,
  localizeFirebaseAuthError,
  resolveFirestoreAuthProvider,
  resolvePrimaryAuthProvider,
  validateEmailInput,
  validatePasswordStrength,
} from './auth-helpers';

describe('KOTO Free-Tier Auth Pure Helpers', () => {
  it('validates email addresses and password strength rules', () => {
    assert.equal(validateEmailInput('  HocVien@Example.COM ').ok, true);
    assert.equal(validateEmailInput('  HocVien@Example.COM ').normalized, 'hocvien@example.com');
    assert.equal(validateEmailInput('invalid-email').ok, false);

    assert.equal(validatePasswordStrength('short1').ok, false);
    assert.equal(validatePasswordStrength('onlyletters').ok, false);
    assert.equal(validatePasswordStrength('12345678').ok, false);

    const medium = validatePasswordStrength('KotoPass1');
    assert.equal(medium.ok, true);
    assert.equal(medium.score, 2);

    const strong = validatePasswordStrength('KotoMastery!2026');
    assert.equal(strong.ok, true);
    assert.equal(strong.score, 3);
  });

  it('resolves free-tier primary and Firestore auth provider labels safely', () => {
    assert.equal(resolvePrimaryAuthProvider([], true), 'anonymous');
    assert.equal(resolvePrimaryAuthProvider(['google.com']), 'google');
    assert.equal(resolvePrimaryAuthProvider(['password']), 'password');
    assert.equal(resolvePrimaryAuthProvider(['google.com', 'password']), 'multi');
    assert.equal(resolveFirestoreAuthProvider(['google.com', 'password']), 'multi');
    assert.equal(resolveFirestoreAuthProvider([]), 'google');
  });

  it('formats contact display strings cleanly', () => {
    assert.equal(formatAuthContactDisplay('a@b.com', false, 'en'), 'a@b.com');
    assert.equal(formatAuthContactDisplay('', true, 'vi'), 'Phiên học thử (Guest)');
    assert.equal(formatAuthContactDisplay('', false, 'en'), 'No email info');
  });

  it('localizes disabled-provider, credential-in-use, and re-auth Firebase Auth errors', () => {
    const disabled = localizeFirebaseAuthError({ code: 'auth/operation-not-allowed' }, 'vi');
    assert.equal(disabled.isProviderDisabled, true);
    assert.match(disabled.message, /Firebase Console/);

    const recent = localizeFirebaseAuthError({ code: 'auth/requires-recent-login' }, 'vi');
    assert.equal(recent.isRecentLoginRequired, true);

    const inUse = localizeFirebaseAuthError({ code: 'auth/credential-already-in-use' }, 'en');
    assert.equal(inUse.isCredentialInUse, true);
  });
});
