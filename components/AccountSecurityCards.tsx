'use client';

import React, { useCallback, useState } from 'react';
import {
  ShieldCheck,
  Mail,
  KeyRound,
  Loader2,
  AlertCircle,
  Trash2,
  UserPlus,
  Link2,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { BOOTSTRAP_ADMIN_EMAIL } from '@/lib/koto-db-types';
import {
  validateEmailInput,
  validatePasswordStrength,
} from '@/lib/auth-helpers';

/* ============================================================================
 * 1. Guest Trial Upgrade Card (Anonymous -> Linked Permanent Account)
 * ========================================================================== */
export function GuestUpgradeCard() {
  const {
    isGuestSession,
    upgradeAccountWithGoogle,
    upgradeAccountWithEmail,
    t,
    uiLocale,
  } = useKoto();

  const [mode, setMode] = useState<'google' | 'email'>('google');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isGuestSession) return null;

  const handleGoogleUpgrade = async () => {
    if (busy) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await upgradeAccountWithGoogle();
      if (!res.ok) {
        setErrorMsg(res.error || t('Không thể liên kết Google.', 'Unable to link Google.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    const emailCheck = validateEmailInput(emailInput);
    if (!emailCheck.ok) {
      setErrorMsg(uiLocale === 'vi' ? emailCheck.errorVi || '' : emailCheck.errorEn || '');
      return;
    }
    const passCheck = validatePasswordStrength(passwordInput);
    if (!passCheck.ok) {
      setErrorMsg(uiLocale === 'vi' ? passCheck.errorVi || '' : passCheck.errorEn || '');
      return;
    }
    setBusy(true);
    try {
      const res = await upgradeAccountWithEmail(
        emailCheck.normalized,
        passwordInput,
        nameInput.trim() || undefined
      );
      if (!res.ok) {
        setErrorMsg(res.error || t('Không thể liên kết Email.', 'Unable to link Email.'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-secondary/35 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
          <UserPlus className="w-4 h-4 text-secondary" />
          <span>
            {t('Nâng cấp tài khoản Học thử & Lưu vĩnh viễn', 'Upgrade Guest Session & Sync')}
          </span>
        </div>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-secondary-fixed text-secondary uppercase">
          {t('Giữ nguyên tiến độ', 'Preserves Progress')}
        </span>
      </div>

      <p className="text-xs text-on-surface-variant leading-relaxed">
        {t(
          'Liên kết phiên học thử hiện tại với Google hoặc Email/Mật khẩu để giữ 100% bài học đã làm và đồng bộ lên Firestore đa thiết bị.',
          'Link your current Guest session to Google or Email/Password to keep 100% of your local progress and enable multi-device cloud sync.'
        )}
      </p>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-surface-container-low border border-on-surface/10">
        {(
          [
            { id: 'google', label: 'Google' },
            { id: 'email', label: 'Email' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id);
              setErrorMsg(null);
            }}
            className={`py-1.5 px-2 rounded-xs text-xs font-semibold cursor-pointer ${
              mode === tab.id
                ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-md bg-error-container/60 border border-error/30 text-xs text-on-error-container flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {mode === 'google' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogleUpgrade()}
          className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{t('Liên kết với Google ngay', 'Link with Google Account')}</span>
        </button>
      )}

      {mode === 'email' && (
        <form onSubmit={handleEmailUpgrade} noValidate className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={t('Tên hiển thị (tùy chọn)', 'Display name (optional)')}
              className="px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs outline-none focus:border-primary"
            />
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="email@example.com"
              className="px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder={t('Mật khẩu (≥ 8 ký tự, chữ + số)', 'Password (≥ 8 chars, letters + digits)')}
              className="flex-1 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{t('Nâng cấp bằng Email', 'Upgrade with Email')}</span>
            </button>
          </div>
        </form>
      )}

    </div>
  );
}

/* ============================================================================
 * 2. Linked Sign-In Methods Card (Google & Email/Password — Free Tier)
 * ========================================================================== */
export function LinkedProvidersCard() {
  const {
    firebaseUser,
    isGuestSession,
    isEmailUnverified,
    linkGoogleToCurrentAccount,
    linkEmailToCurrentAccount,
    reauthenticateGoogleForSensitiveAction,
    reauthenticatePasswordForSensitiveAction,
    t,
    uiLocale,
  } = useKoto();

  const [linkMode, setLinkMode] = useState<'none' | 'email'>('none');
  const [linkEmail, setLinkEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);

  const [securityError, setSecurityError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthBusy, setReauthBusy] = useState(false);

  if (!firebaseUser || isGuestSession || isEmailUnverified) return null;

  const providerIds = firebaseUser.providerData.map((p) => p.providerId);
  const hasGoogle = providerIds.includes('google.com');
  const hasPassword = providerIds.includes('password');

  const handleSecurityError = (error?: string, errorCode?: string) => {
    setSecurityError(error || t('Thao tác liên kết thất bại.', 'Security action failed.'));
    if (errorCode === 'auth/requires-recent-login') {
      setNeedsReauth(true);
    }
  };

  const handleLinkGoogle = async () => {
    if (linkBusy) return;
    setSecurityError(null);
    setLinkBusy(true);
    try {
      const res = await linkGoogleToCurrentAccount();
      if (!res.ok) handleSecurityError(res.error, res.errorCode);
    } finally {
      setLinkBusy(false);
    }
  };

  const handleLinkEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (linkBusy) return;
    setSecurityError(null);
    const emailCheck = validateEmailInput(linkEmail);
    if (!emailCheck.ok) {
      setSecurityError(uiLocale === 'vi' ? emailCheck.errorVi || '' : emailCheck.errorEn || '');
      return;
    }
    const passCheck = validatePasswordStrength(linkPassword);
    if (!passCheck.ok) {
      setSecurityError(uiLocale === 'vi' ? passCheck.errorVi || '' : passCheck.errorEn || '');
      return;
    }
    setLinkBusy(true);
    try {
      const res = await linkEmailToCurrentAccount(emailCheck.normalized, linkPassword);
      if (res.ok) {
        setLinkMode('none');
        setLinkEmail('');
        setLinkPassword('');
      } else {
        handleSecurityError(res.error, res.errorCode);
      }
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
          <ShieldCheck className="w-4 h-4 text-primary" />
          <span>{t('Phương thức đăng nhập liên kết', 'Linked Sign-In Methods')}</span>
        </div>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-tertiary-fixed text-tertiary uppercase">
          {t('Xác thực chuẩn miễn phí', 'Verified Auth')}
        </span>
      </div>

      <div className="p-4 rounded-md bg-surface-container-low space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-secondary" />
            <span>{t('Phương thức đang kích hoạt', 'Active Sign-In Methods')}</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {hasGoogle && (
              <span className="px-2 py-0.5 rounded-xs bg-primary-fixed/60 text-primary text-[11px] font-mono font-semibold">
                Google
              </span>
            )}
            {hasPassword && (
              <span className="px-2 py-0.5 rounded-xs bg-secondary-fixed/60 text-secondary text-[11px] font-mono font-semibold">
                Email/Password
              </span>
            )}
          </div>
        </div>

        {(!hasGoogle || !hasPassword) && (
          <div className="flex flex-wrap gap-2">
            {!hasGoogle && (
              <button
                type="button"
                disabled={linkBusy}
                onClick={() => void handleLinkGoogle()}
                className="px-3 py-1.5 rounded-xs bg-surface-container-lowest border border-on-surface/15 text-[11px] font-semibold text-on-surface hover:border-primary/45 cursor-pointer"
              >
                {t('+ Liên kết Google', '+ Link Google')}
              </button>
            )}
            {!hasPassword && (
              <button
                type="button"
                onClick={() => {
                  setLinkMode(linkMode === 'email' ? 'none' : 'email');
                  setSecurityError(null);
                }}
                className="px-3 py-1.5 rounded-xs bg-surface-container-lowest border border-on-surface/15 text-[11px] font-semibold text-on-surface hover:border-primary/45 cursor-pointer inline-flex items-center gap-1"
              >
                <Mail className="w-3 h-3" />
                <span>{t('+ Thêm Email/Mật khẩu', '+ Link Email/Password')}</span>
              </button>
            )}
          </div>
        )}

        {linkMode === 'email' && (
          <form onSubmit={handleLinkEmailSubmit} noValidate className="pt-2 border-t border-on-surface/10 flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              value={linkEmail}
              onChange={(e) => setLinkEmail(e.target.value)}
              placeholder="email@example.com"
              className="flex-1 px-3 py-1.5 rounded-xs bg-surface-container-lowest border border-on-surface/15 text-xs outline-none focus:border-primary"
            />
            <input
              type="password"
              value={linkPassword}
              onChange={(e) => setLinkPassword(e.target.value)}
              placeholder={t('Mật khẩu ≥ 8 ký tự', 'Password ≥ 8 chars')}
              className="flex-1 px-3 py-1.5 rounded-xs bg-surface-container-lowest border border-on-surface/15 text-xs outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={linkBusy}
              className="px-3 py-1.5 rounded-xs bg-primary text-on-primary text-xs font-semibold cursor-pointer disabled:opacity-55 shrink-0"
            >
              {linkBusy ? '...' : t('Lưu Email', 'Link Email')}
            </button>
          </form>
        )}
      </div>

      {securityError && (
        <div className="p-3 rounded-md bg-error-container/60 border border-error/30 text-xs text-on-error-container flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{securityError}</span>
        </div>
      )}

      {needsReauth && (
        <div className="p-4 rounded-md bg-surface-container-low border border-primary/30 space-y-2.5 text-xs">
          <div className="font-semibold text-on-surface flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-primary" />
            <span>
              {t(
                'Cần xác thực lại phiên đăng nhập gần đây để liên kết phương thức mới',
                'Recent login required to link a new sign-in method'
              )}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasGoogle && (
              <button
                type="button"
                disabled={reauthBusy}
                onClick={async () => {
                  setReauthBusy(true);
                  const res = await reauthenticateGoogleForSensitiveAction();
                  setReauthBusy(false);
                  if (res.ok) {
                    setNeedsReauth(false);
                    setSecurityError(null);
                  } else if (res.error) {
                    setSecurityError(res.error);
                  }
                }}
                className="px-3 py-1.5 rounded-xs bg-surface-container-lowest border border-on-surface/20 font-semibold cursor-pointer"
              >
                {t('Xác thực lại với Google', 'Re-authenticate with Google')}
              </button>
            )}
            {hasPassword && (
              <div className="flex gap-2 flex-1 min-w-[200px]">
                <input
                  type="password"
                  value={reauthPassword}
                  onChange={(e) => setReauthPassword(e.target.value)}
                  placeholder={t('Nhập mật khẩu hiện tại...', 'Current password...')}
                  className="flex-1 px-2.5 py-1.5 rounded-xs bg-surface-container-lowest border border-on-surface/20 text-xs"
                />
                <button
                  type="button"
                  disabled={!reauthPassword || reauthBusy}
                  onClick={async () => {
                    setReauthBusy(true);
                    const res = await reauthenticatePasswordForSensitiveAction(reauthPassword);
                    setReauthBusy(false);
                    if (res.ok) {
                      setReauthPassword('');
                      setNeedsReauth(false);
                      setSecurityError(null);
                    } else if (res.error) {
                      setSecurityError(res.error);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xs bg-primary text-on-primary font-semibold cursor-pointer disabled:opacity-50"
                >
                  {t('Xác nhận', 'Verify')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. Permanent Self-Delete Account Card (Provider-Aware Re-Auth)
 * ========================================================================== */
export function SelfDeleteAccountCard() {
  const {
    firebaseUser,
    userEmail,
    isGuestSession,
    deleteMyAccount,
    reauthenticateGoogleForSensitiveAction,
    reauthenticatePasswordForSensitiveAction,
    t,
  } = useKoto();

  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthBusy, setReauthBusy] = useState(false);

  const isBootstrapAdmin =
    Boolean(userEmail) && userEmail.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
  const providerIds = firebaseUser?.providerData.map((p) => p.providerId) ?? [];
  const hasGoogle = providerIds.includes('google.com');
  const hasPassword = providerIds.includes('password');

  const executeDelete = useCallback(async () => {
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await deleteMyAccount();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/requires-recent-login') {
        setNeedsReauth(true);
      }
      setDeleteError(
        err instanceof Error ? err.message : t('Không thể xóa tài khoản.', 'Unable to delete account.')
      );
    } finally {
      setDeletingAccount(false);
    }
  }, [deleteMyAccount, t]);

  return (
    <div className="p-4 rounded-md bg-surface-container-low border border-error/35 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-error">
            {isGuestSession
              ? t('Xóa phiên Học thử & dữ liệu cục bộ', 'Delete Guest Session & Local Data')
              : t('Xóa vĩnh viễn tài khoản KOTO', 'Delete Account Permanently')}
          </div>
          <div className="text-xs text-outline mt-0.5">
            {isBootstrapAdmin
              ? t(
                  'Tài khoản Quản trị gốc (Bootstrap Admin) được bảo vệ khỏi tự xóa.',
                  'The root Bootstrap Admin account is protected from self-deletion.'
                )
              : isGuestSession
                ? t(
                    'Xóa phiên học thử ẩn danh hiện tại và toàn bộ tiến độ lưu cục bộ trên trình duyệt này.',
                    'Deletes this anonymous guest session and clears all local study data in this browser.'
                  )
                : t(
                    'Xóa toàn bộ hồ sơ Firestore, subcollections, dữ liệu offline và tài khoản Firebase Auth. Không thể hoàn tác.',
                    'Permanently removes your Firestore profile, subcollections, offline cache, and Firebase Auth account. This cannot be undone.'
                  )}
          </div>
        </div>

        {!isBootstrapAdmin && !confirmDeleteStep && (
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setNeedsReauth(false);
              setDeleteConfirmInput('');
              setConfirmDeleteStep(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-error/50 text-error text-xs font-semibold hover:bg-error-container/30 cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isGuestSession ? t('Xóa phiên học thử', 'Delete Guest') : t('Xóa tài khoản', 'Delete Account')}</span>
          </button>
        )}
      </div>

      {confirmDeleteStep && (
        <div className="pt-3 border-t border-error/20 space-y-2.5">
          <div className="text-[11px] font-mono text-on-surface-variant">
            {t(
              'Nhập chính xác chữ DELETE để xác nhận xóa vĩnh viễn:',
              'Type DELETE in uppercase to confirm permanent account removal:'
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={deleteConfirmInput}
              onChange={(e) => setDeleteConfirmInput(e.target.value)}
              placeholder="DELETE"
              autoComplete="off"
              spellCheck={false}
              className="w-40 px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-error/40 font-mono text-xs text-on-surface outline-none focus:border-error"
            />
            <button
              type="button"
              disabled={deleteConfirmInput.trim() !== 'DELETE' || deletingAccount}
              onClick={() => void executeDelete()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-error text-on-error text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              {deletingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{t('Xóa vĩnh viễn ngay', 'Delete Forever')}</span>
            </button>
            <button
              type="button"
              disabled={deletingAccount}
              onClick={() => {
                setConfirmDeleteStep(false);
                setNeedsReauth(false);
                setDeleteConfirmInput('');
                setDeleteError(null);
              }}
              className="px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-xs font-semibold text-on-surface cursor-pointer"
            >
              {t('Hủy', 'Cancel')}
            </button>
          </div>

          {needsReauth && (
            <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/15 space-y-2 text-xs">
              <div className="font-semibold text-on-surface flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-primary" />
                <span>
                  {t(
                    'Xác thực lại danh tính trước khi xóa tài khoản:',
                    'Re-authenticate before deleting account:'
                  )}
                </span>
              </div>
              {hasPassword && (
                <div className="flex flex-wrap gap-2">
                  <input
                    type="password"
                    value={reauthPassword}
                    onChange={(e) => setReauthPassword(e.target.value)}
                    placeholder={t('Mật khẩu hiện tại...', 'Current password...')}
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/20 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!reauthPassword || reauthBusy}
                    onClick={async () => {
                      setReauthBusy(true);
                      const res = await reauthenticatePasswordForSensitiveAction(reauthPassword);
                      setReauthBusy(false);
                      if (res.ok) {
                        setReauthPassword('');
                        setNeedsReauth(false);
                        await executeDelete();
                      } else if (res.error) {
                        setDeleteError(res.error);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xs bg-error text-on-error text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {t('Xác thực & Xóa', 'Verify & Delete')}
                  </button>
                </div>
              )}

              {hasGoogle && (
                <button
                  type="button"
                  disabled={reauthBusy}
                  onClick={async () => {
                    setReauthBusy(true);
                    const res = await reauthenticateGoogleForSensitiveAction();
                    setReauthBusy(false);
                    if (res.ok) {
                      setNeedsReauth(false);
                      await executeDelete();
                    } else if (res.error) {
                      setDeleteError(res.error);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/20 text-[11px] font-semibold cursor-pointer"
                >
                  {t('Xác thực lại với Google', 'Re-authenticate with Google')}
                </button>
              )}
            </div>
          )}

          {deleteError && (
            <div className="text-[11px] text-error font-mono">{deleteError}</div>
          )}
        </div>
      )}
    </div>
  );
}
