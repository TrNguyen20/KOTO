'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ShieldCheck,
  Clock,
  Ban,
  RefreshCw,
  LogOut,
  BookOpen,
  Database,
  Layers,
  Loader2,
  AlertCircle,
  Trash2,
  Mail,
  UserRound,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { BOOTSTRAP_ADMIN_EMAIL } from '@/lib/koto-db-types';
import {
  formatAuthContactDisplay,
  validateEmailInput,
  validatePasswordStrength,
} from '@/lib/auth-helpers';

type LoginProviderTab = 'google' | 'email';
type EmailSubMode = 'signin' | 'register' | 'reset';

export function LoginGateView() {
  const {
    authLoading,
    firebaseUser,
    userAccount,
    userEmail,
    isGuestSession,
    isEmailUnverified,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithEmailAccount,
    registerWithEmailAccount,
    resendEmailVerification,
    sendPasswordResetLink,
    checkEmailVerificationStatus,
    startGuestTrial,
    reauthenticateGoogleForSensitiveAction,
    reauthenticatePasswordForSensitiveAction,
    signOut,
    refreshAccountStatus,
    deleteMyAccount,
    uiLocale,
    setUiLocale,
    t,
  } = useKoto();

  // Provider Tab & Sub-mode State
  const [activeTab, setActiveTab] = useState<LoginProviderTab>('google');
  const [emailSubMode, setEmailSubMode] = useState<EmailSubMode>('signin');

  // Email / Password Form State
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState<string | null>(null);

  // Email Verification Pending Screen State
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(
    null
  );
  const [resendCooldownSec, setResendCooldownSec] = useState(0);

  // Guest Trial State
  const [guestSubmitting, setGuestSubmitting] = useState(false);

  // Shared Inline Auth Notice
  const [localAuthNotice, setLocalAuthNotice] = useState<{
    message: string;
    isProviderDisabled?: boolean;
  } | null>(null);

  // Pending / Suspended Self-Delete + Provider-Aware Re-Auth State
  const [confirmDeleteGate, setConfirmDeleteGate] = useState(false);
  const [deletingGate, setDeletingGate] = useState(false);
  const [deleteGateError, setDeleteGateError] = useState<string | null>(null);
  const [gateReauthRequired, setGateReauthRequired] = useState(false);
  const [gateReauthPassword, setGateReauthPassword] = useState('');
  const [gateReauthBusy, setGateReauthBusy] = useState(false);

  useEffect(() => {
    if (resendCooldownSec <= 0) return;
    const timer = setInterval(() => {
      setResendCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldownSec]);

  const handleSwitchTab = (tab: LoginProviderTab) => {
    setActiveTab(tab);
    setLocalAuthNotice(null);
    setResetEmailSent(null);
    clearAuthError();
  };

  const isPending = Boolean(firebaseUser && !isEmailUnverified && userAccount?.status === 'pending');
  const isSuspended = Boolean(
    firebaseUser && !isEmailUnverified && userAccount?.status === 'suspended'
  );
  const canSelfDelete =
    Boolean(firebaseUser) &&
    (!userEmail || userEmail.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase());

  const contactDisplay = formatAuthContactDisplay(userEmail, isGuestSession, uiLocale);

  const passwordValidation = validatePasswordStrength(passwordInput);

  // Handlers: Email/Password
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (emailSubmitting) return;
    setLocalAuthNotice(null);
    setResetEmailSent(null);
    clearAuthError();

    const emailCheck = validateEmailInput(emailInput);
    if (!emailCheck.ok) {
      setLocalAuthNotice({
        message: uiLocale === 'vi' ? emailCheck.errorVi || '' : emailCheck.errorEn || '',
      });
      return;
    }

    if (emailSubMode === 'reset') {
      setEmailSubmitting(true);
      try {
        const res = await sendPasswordResetLink(emailCheck.normalized);
        if (res.ok) {
          setResetEmailSent(emailCheck.normalized);
        } else {
          setLocalAuthNotice({
            message:
              res.error || t('Không thể gửi email đặt lại mật khẩu.', 'Unable to send reset email.'),
            isProviderDisabled: res.isProviderDisabled,
          });
        }
      } finally {
        setEmailSubmitting(false);
      }
      return;
    }

    if (emailSubMode === 'register') {
      if (!passwordValidation.ok) {
        setLocalAuthNotice({
          message:
            uiLocale === 'vi'
              ? passwordValidation.errorVi || ''
              : passwordValidation.errorEn || '',
        });
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setLocalAuthNotice({
          message: t('Mật khẩu xác nhận chưa trùng khớp.', 'Confirmation password does not match.'),
        });
        return;
      }
      setEmailSubmitting(true);
      try {
        const res = await registerWithEmailAccount(
          emailCheck.normalized,
          passwordInput,
          displayNameInput.trim() || undefined
        );
        if (!res.ok) {
          setLocalAuthNotice({
            message: res.error || t('Không thể tạo tài khoản.', 'Unable to create account.'),
            isProviderDisabled: res.isProviderDisabled,
          });
        } else {
          setResendCooldownSec(60);
        }
      } finally {
        setEmailSubmitting(false);
      }
      return;
    }

    // Sign in with Email/Password
    if (!passwordInput) {
      setLocalAuthNotice({
        message: t('Vui lòng nhập mật khẩu.', 'Please enter your password.'),
      });
      return;
    }
    setEmailSubmitting(true);
    try {
      const res = await signInWithEmailAccount(emailCheck.normalized, passwordInput);
      if (!res.ok) {
        setLocalAuthNotice({
          message: res.error || t('Đăng nhập thất bại.', 'Sign-in failed.'),
          isProviderDisabled: res.isProviderDisabled,
        });
      }
    } finally {
      setEmailSubmitting(false);
    }
  };

  // Handler: Guest Trial
  const handleGuestTrial = async () => {
    if (guestSubmitting) return;
    setLocalAuthNotice(null);
    clearAuthError();
    setGuestSubmitting(true);
    try {
      const res = await startGuestTrial();
      if (!res.ok) {
        setLocalAuthNotice({
          message:
            res.error || t('Không thể khởi tạo phiên học thử.', 'Unable to start guest session.'),
          isProviderDisabled: res.isProviderDisabled,
        });
      }
    } finally {
      setGuestSubmitting(false);
    }
  };

  // Handlers: Pending / Suspended Account Deletion & Provider-Aware Re-auth
  const runGateDelete = async () => {
    setDeletingGate(true);
    setDeleteGateError(null);
    try {
      await deleteMyAccount();
      setConfirmDeleteGate(false);
      setGateReauthRequired(false);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/requires-recent-login') {
        setGateReauthRequired(true);
      }
      setDeleteGateError(
        err instanceof Error
          ? err.message
          : t('Không thể xóa tài khoản.', 'Unable to delete account.')
      );
    } finally {
      setDeletingGate(false);
    }
  };

  const linkedProviderIds = firebaseUser?.providerData.map((p) => p.providerId) ?? [];
  const hasGoogleLinked = linkedProviderIds.includes('google.com');
  const hasPasswordLinked = linkedProviderIds.includes('password');

  const handleGateReauthGoogle = async () => {
    setGateReauthBusy(true);
    setDeleteGateError(null);
    try {
      const res = await reauthenticateGoogleForSensitiveAction();
      if (res.ok) {
        setGateReauthRequired(false);
        await runGateDelete();
      } else {
        setDeleteGateError(res.error || t('Xác thực lại thất bại.', 'Re-authentication failed.'));
      }
    } finally {
      setGateReauthBusy(false);
    }
  };

  const handleGateReauthPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gateReauthPassword || gateReauthBusy) return;
    setGateReauthBusy(true);
    setDeleteGateError(null);
    try {
      const res = await reauthenticatePasswordForSensitiveAction(gateReauthPassword);
      if (res.ok) {
        setGateReauthPassword('');
        setGateReauthRequired(false);
        await runGateDelete();
      } else {
        setDeleteGateError(res.error || t('Mật khẩu chưa chính xác.', 'Incorrect password.'));
      }
    } finally {
      setGateReauthBusy(false);
    }
  };

  const renderGateSelfDeleteBlock = (isPendingVariant: boolean) => {
    if (!canSelfDelete) return null;
    return (
      <div className="pt-3 border-t border-on-surface/10 space-y-2">
        {!confirmDeleteGate ? (
          <button
            type="button"
            onClick={() => {
              setDeleteGateError(null);
              setGateReauthRequired(false);
              setConfirmDeleteGate(true);
            }}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-outline hover:text-error cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>
              {isPendingVariant
                ? t('Hủy đăng ký & Xóa tài khoản khỏi hệ thống', 'Cancel Registration & Delete My Account')
                : t('Xóa vĩnh viễn tài khoản của tôi', 'Permanently Delete My Account')}
            </span>
          </button>
        ) : (
          <div className="p-3.5 rounded-md bg-surface-container-low border border-error/30 space-y-3 text-xs">
            <div className="text-on-surface-variant">
              {isPendingVariant
                ? t(
                    'Xác nhận xóa vĩnh viễn tài khoản chờ duyệt và dữ liệu liên quan?',
                    'Permanently delete this pending registration and its Firebase Auth account?'
                  )
                : t(
                    'Thao tác này xóa vĩnh viễn tài khoản và dữ liệu học tập của bạn.',
                    'This permanently deletes your account and all learner data.'
                  )}
            </div>

            {!gateReauthRequired ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={deletingGate}
                  onClick={() => void runGateDelete()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-error text-on-error text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {deletingGate && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{t('Xóa vĩnh viễn', 'Confirm Delete')}</span>
                </button>
                <button
                  type="button"
                  disabled={deletingGate}
                  onClick={() => {
                    setConfirmDeleteGate(false);
                    setGateReauthRequired(false);
                    setDeleteGateError(null);
                  }}
                  className="px-3 py-1.5 rounded-xs border border-on-surface/15 text-[11px] font-semibold text-on-surface cursor-pointer"
                >
                  {t('Hủy', 'Cancel')}
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/15 space-y-2.5">
                <div className="text-[11px] font-semibold text-on-surface flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-primary" />
                  <span>
                    {t(
                      'Xác thực lại danh tính trước khi xóa tài khoản',
                      'Re-authenticate before deleting account'
                    )}
                  </span>
                </div>

                {hasPasswordLinked && (
                  <form onSubmit={handleGateReauthPassword} className="flex flex-wrap gap-2">
                    <input
                      type="password"
                      value={gateReauthPassword}
                      onChange={(e) => setGateReauthPassword(e.target.value)}
                      placeholder={t('Nhập mật khẩu hiện tại...', 'Enter current password...')}
                      className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/20 text-xs outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={!gateReauthPassword || gateReauthBusy}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-error text-on-error text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {gateReauthBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                      <span>{t('Xác thực & Xóa', 'Verify & Delete')}</span>
                    </button>
                  </form>
                )}

                {hasGoogleLinked && (
                  <button
                    type="button"
                    disabled={gateReauthBusy}
                    onClick={() => void handleGateReauthGoogle()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/20 text-[11px] font-semibold text-on-surface hover:border-primary/50 cursor-pointer disabled:opacity-50"
                  >
                    {gateReauthBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                    <span>{t('Xác thực lại với Google', 'Re-authenticate with Google')}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteGate(false);
                    setGateReauthRequired(false);
                    setDeleteGateError(null);
                  }}
                  className="text-[11px] text-outline hover:text-on-surface cursor-pointer"
                >
                  {t('Hủy bỏ', 'Cancel')}
                </button>
              </div>
            )}

            {deleteGateError && (
              <div className="text-[11px] font-mono text-error">{deleteGateError}</div>
            )}
          </div>
        )}
      </div>
    );
  };

  const activeBanner = localAuthNotice?.message || authError;

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center p-4 sm:p-8 gap-5">
      <div className="w-full max-w-4xl bg-surface-container-lowest rounded-lg border border-on-surface/15 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Editorial Curriculum Column (second on mobile so sign-in sits above the fold) */}
        <div className="order-2 lg:order-1 lg:col-span-6 p-7 sm:p-9 bg-surface-container-low border-t lg:border-t-0 lg:border-r border-on-surface/10 flex flex-col justify-between space-y-8">
          <div className="space-y-5">
            <div className="hidden lg:flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative w-11 h-11 rounded-xs overflow-hidden border border-on-surface/15 bg-surface-container-lowest shrink-0">
                  <Image
                    src="/images/koto_brand_emblem.jpg"
                    alt="KOTO Hanko Emblem"
                    fill
                    sizes="44px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="font-serif text-xl font-bold tracking-tight text-primary leading-none flex items-center gap-2">
                    <span>KOTO</span>
                    <span className="text-base font-normal text-outline">言登</span>
                  </div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-outline mt-1 font-semibold">
                    Minna, Chūkyū &amp; Mastery · N5–N1
                  </div>
                </div>
              </div>

              <div className="inline-flex rounded-sm border border-on-surface/15 bg-surface-container-lowest p-0.5">
                <button
                  type="button"
                  onClick={() => setUiLocale('vi')}
                  className={`px-2 py-1 rounded-xs text-[10px] font-mono font-bold cursor-pointer ${
                    uiLocale === 'vi' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                  }`}
                >
                  VI
                </button>
                <button
                  type="button"
                  onClick={() => setUiLocale('en')}
                  className={`px-2 py-1 rounded-xs text-[10px] font-mono font-bold cursor-pointer ${
                    uiLocale === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface leading-tight">
                {t('Không gian Làm chủ Tiếng Nhật Bài bản', 'Structured Japanese Mastery Workspace')}
              </h1>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                {t(
                  'Giáo trình 102 bài trọn bộ (N5–N1) xuyên suốt Từ vựng, Ngữ pháp, Kanji, Nghe & Shadowing, Đọc hiểu và Luyện tập tương tác.',
                  'Complete 102-lesson curriculum index (N5–N1) across Vocabulary, Grammar, Kanji, Listening & Shadowing, Reading, and Interactive Drills.'
                )}
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {[
                {
                  icon: BookOpen,
                  title: t('Hồ sơ cá nhân khởi tạo từ 0%', 'Zero-Base Personal Ledger'),
                  desc: t(
                    'Mỗi học viên mới đều bắt đầu sạch sẽ ở mức 0% từ Bài 01; chế độ Học thử lưu cục bộ trước khi nâng cấp.',
                    'Every newly registered learner starts cleanly at 0% from Lesson 01; Guest trials persist locally until upgraded.'
                  ),
                },
                {
                  icon: ShieldCheck,
                  title: t('Xác thực đa phương thức miễn phí', 'Free Multi-Provider Authentication'),
                  desc: t(
                    'Hỗ trợ Google, Email/Mật khẩu xác minh thư và chế độ Học thử lưu cục bộ với phân tầng quyền nghiêm ngặt.',
                    'Supports Google Sign-In, verified Email/Password, and Local-First Guest Mode with strict RBAC.'
                  ),
                },
                {
                  icon: Database,
                  title: t('Đồng bộ Firestore + Google Sheets', 'Firestore + Google Sheets Backend'),
                  desc: t(
                    'Lưu trữ đám mây theo thời gian thực kết hợp đồng bộ hai chiều với Google Sheets và bộ nhớ ngoại tuyến IndexedDB.',
                    'Real-time per-user cloud persistence paired with two-way Google Sheets sync and offline IndexedDB snapshots.'
                  ),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-3 rounded-md bg-surface-container-lowest border border-on-surface/10 flex items-start gap-3"
                  >
                    <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-semibold text-on-surface">{item.title}</div>
                      <div className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-on-surface/10 text-[11px] font-mono text-outline">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-secondary" />
              {t('102 Bài học · 7 Kỹ năng cốt lõi', '102 Lessons · 7 Core Skills')}
            </span>
            <span>JLPT N5 → N1</span>
          </div>
        </div>

        {/* Right Auth / Verification / Approval Gate Column (first on mobile) */}
        <div className="order-1 lg:order-2 lg:col-span-6 p-6 sm:p-9 flex flex-col justify-center space-y-5">
          {/* Compact Mobile Brand + Locale Bar */}
          <div className="flex lg:hidden items-center justify-between gap-3 pb-4 border-b border-on-surface/10">
            <div className="flex items-center gap-2.5">
              <div className="relative w-9 h-9 rounded-xs overflow-hidden border border-on-surface/15 bg-surface-container-lowest shrink-0">
                <Image
                  src="/images/koto_brand_emblem.jpg"
                  alt="KOTO Hanko Emblem"
                  fill
                  sizes="36px"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
              <div>
                <div className="font-serif text-lg font-bold tracking-tight text-primary leading-none flex items-center gap-1.5">
                  <span>KOTO</span>
                  <span className="text-sm font-normal text-outline">言登</span>
                </div>
                <div className="text-[9px] font-mono uppercase tracking-[0.14em] text-outline mt-0.5 font-semibold">
                  N5–N1 Mastery
                </div>
              </div>
            </div>
            <div className="inline-flex rounded-sm border border-on-surface/15 bg-surface-container-lowest p-0.5">
              <button
                type="button"
                onClick={() => setUiLocale('vi')}
                className={`px-2 py-1 rounded-xs text-[10px] font-mono font-bold cursor-pointer ${
                  uiLocale === 'vi' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setUiLocale('en')}
                className={`px-2 py-1 rounded-xs text-[10px] font-mono font-bold cursor-pointer ${
                  uiLocale === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {authLoading && !firebaseUser ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <div className="text-sm font-semibold text-on-surface">
                {t('Đang xác thực phiên học KOTO...', 'Verifying KOTO Workspace Session...')}
              </div>
              <div className="text-xs text-outline font-mono">
                {t('Đang kết nối Firebase Auth & Firestore', 'Connecting to Firebase Auth & Firestore')}
              </div>
            </div>
          ) : firebaseUser && isEmailUnverified ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-primary-fixed text-primary text-xs font-mono font-bold">
                  <Mail className="w-3.5 h-3.5" />
                  {t('XÁC MINH EMAIL', 'EMAIL VERIFICATION')}
                </span>
              </div>

              <div>
                <h2 className="font-serif text-2xl font-bold text-on-surface">
                  {t('Kiểm tra hộp thư để xác minh Email', 'Verify Your Email Address')}
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-2 leading-relaxed">
                  {t('Chúng tôi đã gửi liên kết xác minh tới', 'We sent a verification link to')}{' '}
                  <strong className="text-on-surface font-mono">{userEmail}</strong>.{' '}
                  {t(
                    'Để bảo vệ hệ thống trước khi khởi tạo hồ sơ học tập, vui lòng mở liên kết xác nhận trong email rồi bấm nút bên dưới.',
                    'Please open the confirmation link in your inbox (or spam folder) before activating your learner profile.'
                  )}
                </p>
              </div>

              {verifyNotice && (
                <div
                  className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
                    verifyNotice.kind === 'error'
                      ? 'bg-error-container/60 border-error/30 text-on-error-container'
                      : 'bg-tertiary-fixed/40 border-tertiary/30 text-tertiary'
                  }`}
                >
                  {verifyNotice.kind === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{verifyNotice.text}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={checkingVerify}
                  onClick={async () => {
                    setCheckingVerify(true);
                    setVerifyNotice(null);
                    try {
                      const res = await checkEmailVerificationStatus();
                      if (!res.verified) {
                        setVerifyNotice({
                          kind: 'error',
                          text:
                            res.error ||
                            t(
                              'Email vẫn chưa được xác minh. Hãy nhấn vào liên kết trong thư rồi thử lại.',
                              'Your email is not verified yet. Open the inbox link first, then check again.'
                            ),
                        });
                      }
                    } finally {
                      setCheckingVerify(false);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer disabled:opacity-60"
                >
                  {checkingVerify ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{t('Tôi đã xác minh — Kiểm tra lại', 'I Have Verified — Check Now')}</span>
                </button>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={resendingVerify || resendCooldownSec > 0}
                    onClick={async () => {
                      setResendingVerify(true);
                      setVerifyNotice(null);
                      try {
                        const res = await resendEmailVerification();
                        if (res.ok) {
                          setResendCooldownSec(60);
                          setVerifyNotice({
                            kind: 'info',
                            text: t(
                              'Đã gửi lại email xác minh. Vui lòng kiểm tra hộp thư.',
                              'Verification email resent. Please check your inbox.'
                            ),
                          });
                        } else {
                          setVerifyNotice({
                            kind: 'error',
                            text:
                              res.error ||
                              t('Không thể gửi lại email lúc này.', 'Unable to resend email right now.'),
                          });
                        }
                      } finally {
                        setResendingVerify(false);
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer disabled:opacity-55"
                  >
                    {resendingVerify ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {resendCooldownSec > 0
                        ? t(`Gửi lại (${resendCooldownSec}s)`, `Resend (${resendCooldownSec}s)`)
                        : t('Gửi lại email xác minh', 'Resend Verification Email')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('Đăng xuất', 'Sign Out')}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : isPending ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-secondary-fixed text-secondary text-xs font-mono font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  {t('CHỜ PHÊ DUYỆT', 'PENDING APPROVAL')}
                </span>
                <div className="w-12 h-12 rounded-xs border-2 border-secondary/70 flex flex-col items-center justify-center font-serif text-secondary rotate-[-3deg]">
                  <span className="text-xs font-bold leading-none">承認</span>
                  <span className="text-xs font-bold leading-none mt-0.5">待ち</span>
                </div>
              </div>

              <div>
                <h2 className="font-serif text-2xl font-bold text-on-surface">
                  {t(
                    'Đã đăng ký tài khoản — Đang chờ Quản trị viên duyệt',
                    'Account Registered — Awaiting Admin Approval'
                  )}
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-2 leading-relaxed">
                  {t('Tài khoản', 'Your account')} (
                  <strong className="text-on-surface font-mono break-all">{contactDisplay}</strong>){' '}
                  {t(
                    'đã được khởi tạo với tiến độ 0%. Quản trị viên cần phê duyệt trước khi bạn vào không gian học tập.',
                    'has been provisioned with 0% initial progress. An administrator must approve access before entering the study workspace.'
                  )}
                </p>
              </div>

              <div className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-on-surface-variant space-y-1">
                <div className="font-mono text-[11px] text-outline uppercase">
                  {t('Thông tin tài khoản', 'Account Snapshot')}
                </div>
                <div className="flex justify-between">
                  <span>{t('Vai trò', 'Role')}</span>
                  <span className="font-mono font-semibold text-on-surface">
                    {uiLocale === 'vi'
                      ? (userAccount?.role as string) === 'super_admin'
                        ? 'Quản trị cấp cao'
                        : userAccount?.role === 'admin'
                          ? 'Quản trị viên'
                          : 'Học viên'
                      : (userAccount?.role as string) === 'super_admin'
                        ? 'Super Admin'
                        : userAccount?.role === 'admin'
                          ? 'Admin'
                          : 'Student'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t('Trạng thái', 'Status')}</span>
                  <span className="font-mono font-semibold text-secondary">
                    {uiLocale === 'vi'
                      ? userAccount?.status === 'active'
                        ? 'Đang hoạt động'
                        : userAccount?.status === 'suspended'
                          ? 'Đã tạm khóa'
                          : 'Chờ phê duyệt'
                      : userAccount?.status === 'active'
                        ? 'Active'
                        : userAccount?.status === 'suspended'
                          ? 'Suspended'
                          : 'Pending'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void refreshAccountStatus()}
                  disabled={authLoading}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${authLoading ? 'animate-spin' : ''}`} />
                  <span>{t('Kiểm tra lại trạng thái', 'Refresh Approval Status')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('Đăng xuất', 'Sign Out')}</span>
                </button>
              </div>

              {renderGateSelfDeleteBlock(true)}
            </div>
          ) : isSuspended ? (
            <div className="space-y-5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-error-container text-on-error-container text-xs font-mono font-bold">
                <Ban className="w-3.5 h-3.5" />
                {t('TÀI KHOẢN TẠM KHÓA', 'ACCESS SUSPENDED')}
              </div>
              <div>
                <h2 className="font-serif text-2xl font-bold text-on-surface">
                  {t('Quyền truy cập đang tạm dừng', 'Workspace Access Paused')}
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-2 leading-relaxed">
                  {t('Quyền truy cập của', 'Access for')}{' '}
                  <strong className="font-mono text-on-surface break-all">{contactDisplay}</strong>{' '}
                  {t(
                    'hiện đang tạm khóa. Vui lòng liên hệ quản trị viên để khôi phục.',
                    'is currently suspended. Contact your system administrator to restore access.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('Đăng xuất & Đổi tài khoản', 'Sign Out & Switch Account')}</span>
              </button>

              {renderGateSelfDeleteBlock(false)}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-primary font-semibold">
                  {t('ログイン · Xác thực học viên', 'ログイン · Learner Authentication')}
                </div>
                <h2 className="font-serif text-2xl font-bold text-on-surface mt-1">
                  {t('Đăng nhập hoặc Học thử KOTO', 'Sign In or Try KOTO')}
                </h2>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {t(
                    'Chọn Google, Email/Mật khẩu hoặc vào ngay chế độ Học thử lưu cục bộ.',
                    'Choose Google, Email/Password, or start immediately with a Local-First Guest Trial.'
                  )}
                </p>
              </div>

              {/* Provider Selector Tabs */}
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-md bg-surface-container-low border border-on-surface/10"
                role="tablist"
                aria-label={t('Phương thức đăng nhập', 'Sign-in methods')}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'google'}
                  onClick={() => handleSwitchTab('google')}
                  className={`py-2 px-2 rounded-xs text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === 'google'
                      ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span>Google</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'email'}
                  onClick={() => handleSwitchTab('email')}
                  className={`py-2 px-2 rounded-xs text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === 'email'
                      ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>Email</span>
                </button>
              </div>

              {activeBanner && (
                <div className="p-3 rounded-md bg-error-container/60 border border-error/30 text-xs text-on-error-container space-y-1">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{activeBanner}</span>
                  </div>
                  {localAuthNotice?.isProviderDisabled && (
                    <div className="pl-6 text-[11px] font-mono opacity-85">
                      {t(
                        'Gợi ý cấu hình: Firebase Console → Authentication → Sign-in method.',
                        'Console setup: Firebase Console → Authentication → Sign-in method.'
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 1: Google */}
              {activeTab === 'google' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setLocalAuthNotice(null);
                      void signInWithGoogle(false);
                    }}
                    disabled={authLoading}
                    className="w-full py-3 px-4 rounded-md bg-surface-container-lowest border border-on-surface/20 hover:border-primary/60 hover:bg-surface-container-low transition-colors flex items-center justify-center gap-3 text-sm font-semibold text-on-surface cursor-pointer disabled:opacity-60"
                  >
                    {authLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                    )}
                    <span>
                      {authLoading
                        ? t('Đang đăng nhập...', 'Signing in...')
                        : t('Đăng nhập bằng Google', 'Sign in with Google')}
                    </span>
                  </button>

                  <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 text-[11px] text-outline leading-relaxed">
                    {t(
                      'Tài khoản mới khởi tạo ở mức 0% và chờ Quản trị viên phê duyệt trước khi đồng bộ đám mây.',
                      'New accounts start at 0% progress and enter Pending approval before accessing cloud sync.'
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Email / Password */}
              {activeTab === 'email' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    {(
                      [
                        { id: 'signin', label: t('Đăng nhập', 'Sign In') },
                        { id: 'register', label: t('Đăng ký mới', 'Create Account') },
                        { id: 'reset', label: t('Quên mật khẩu', 'Reset Password') },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setEmailSubMode(m.id);
                          setLocalAuthNotice(null);
                          setResetEmailSent(null);
                          clearAuthError();
                        }}
                        className={`px-2.5 py-1 rounded-xs font-semibold cursor-pointer ${
                          emailSubMode === m.id
                            ? 'bg-primary-fixed text-primary'
                            : 'text-outline hover:text-on-surface bg-surface-container-low'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {resetEmailSent && (
                    <div className="p-3 rounded-md bg-tertiary-fixed/40 border border-tertiary/30 text-xs text-tertiary flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        {t(
                          `Nếu email ${resetEmailSent} tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi.`,
                          `If ${resetEmailSent} is registered, a password reset link has been sent.`
                        )}
                      </span>
                    </div>
                  )}

                  <form onSubmit={handleEmailSubmit} noValidate className="space-y-2.5">
                    {emailSubMode === 'register' && (
                      <div>
                        <label
                          htmlFor="koto-login-name"
                          className="block text-[11px] font-mono uppercase text-outline mb-1"
                        >
                          {t('Tên hiển thị', 'Display Name')}
                        </label>
                        <input
                          id="koto-login-name"
                          type="text"
                          value={displayNameInput}
                          onChange={(e) => setDisplayNameInput(e.target.value)}
                          placeholder={t('VD: Nguyễn Minh Trung', 'e.g. Kenji Tanaka')}
                          maxLength={80}
                          className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs text-on-surface outline-none focus:border-primary"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="koto-login-email"
                        className="block text-[11px] font-mono uppercase text-outline mb-1"
                      >
                        Email
                      </label>
                      <input
                        id="koto-login-email"
                        type="email"
                        autoComplete="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="learner@example.com"
                        className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs text-on-surface outline-none focus:border-primary"
                      />
                    </div>

                    {emailSubMode !== 'reset' && (
                      <div>
                        <label
                          htmlFor="koto-login-password"
                          className="block text-[11px] font-mono uppercase text-outline mb-1"
                        >
                          {t('Mật khẩu', 'Password')}
                        </label>
                        <div className="relative">
                          <input
                            id="koto-login-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete={
                              emailSubMode === 'register' ? 'new-password' : 'current-password'
                            }
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            placeholder={
                              emailSubMode === 'register'
                                ? t('Tối thiểu 8 ký tự (chữ + số)', 'Min 8 chars (letters + numbers)')
                                : '••••••••'
                            }
                            className="w-full pl-3 pr-9 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs text-on-surface outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-outline hover:text-on-surface cursor-pointer"
                            aria-label={
                              showPassword
                                ? t('Ẩn mật khẩu', 'Hide password')
                                : t('Hiện mật khẩu', 'Show password')
                            }
                          >
                            {showPassword ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {emailSubMode === 'register' && passwordInput.length > 0 && (
                          <div className="mt-1.5 space-y-1">
                            <div className="grid grid-cols-3 gap-1 h-1">
                              {[1, 2, 3].map((step) => (
                                <div
                                  key={step}
                                  className={`rounded-xs ${
                                    passwordValidation.score >= step
                                      ? passwordValidation.score === 1
                                        ? 'bg-error'
                                        : passwordValidation.score === 2
                                          ? 'bg-secondary'
                                          : 'bg-tertiary'
                                      : 'bg-surface-container-high'
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="text-[10px] font-mono text-outline">
                              {t(
                                'Yêu cầu: ≥ 8 ký tự, gồm cả chữ cái và chữ số.',
                                'Required: ≥ 8 characters, including letters and numbers.'
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {emailSubMode === 'register' && (
                      <div>
                        <label
                          htmlFor="koto-login-password-confirm"
                          className="block text-[11px] font-mono uppercase text-outline mb-1"
                        >
                          {t('Xác nhận mật khẩu', 'Confirm Password')}
                        </label>
                        <input
                          id="koto-login-password-confirm"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs text-on-surface outline-none focus:border-primary"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={emailSubmitting}
                      className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {emailSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>
                        {emailSubMode === 'register'
                          ? t('Đăng ký & Gửi email xác minh', 'Register & Send Verification Email')
                          : emailSubMode === 'reset'
                            ? t('Gửi liên kết đặt lại mật khẩu', 'Send Password Reset Link')
                            : t('Đăng nhập bằng Email', 'Sign In with Email')}
                      </span>
                    </button>
                  </form>
                </div>
              )}

              {/* Divider + Local-First Anonymous Guest Trial */}
              <div className="pt-3 border-t border-on-surface/10 space-y-2.5">
                <button
                  type="button"
                  disabled={guestSubmitting || authLoading}
                  onClick={() => void handleGuestTrial()}
                  className="w-full py-2.5 px-4 rounded-md bg-surface-container-low border border-on-surface/15 hover:border-secondary/60 hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {guestSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-secondary" />
                  ) : (
                    <UserRound className="w-3.5 h-3.5 text-secondary" />
                  )}
                  <span>
                    {t(
                      'Học thử ngay không cần đăng nhập (Anonymous)',
                      'Try Guest Mode Without Signing In'
                    )}
                  </span>
                </button>
                <p className="text-[11px] text-outline leading-relaxed">
                  {t(
                    'Chế độ Học thử lưu tiến độ trực tiếp trên trình duyệt này (không tốn ghi Firestore). Bạn có thể nâng cấp & đồng bộ vĩnh viễn trong Cài đặt.',
                    'Guest Mode saves study progress locally in this browser with zero Firestore writes. Link an account anytime in Preferences to sync across devices.'
                  )}
                </p>
              </div>

              <p className="text-[11px] text-outline leading-relaxed">
                {t(
                  'Khi đăng nhập hoặc dùng chế độ học thử, bạn đồng ý với ',
                  'By signing in or starting Guest Mode, you acknowledge our '
                )}
                <Link
                  href="/privacy"
                  className="font-medium text-primary hover:underline underline-offset-4"
                >
                  {t('Chính sách bảo mật của KOTO', 'KOTO Privacy Policy')}
                </Link>
                {t('.', '.')}
              </p>
            </div>
          )}
        </div>
      </div>

      <footer className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-outline">
        <span>KOTO (KOTO&apos;s Apps) · 言登</span>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/privacy"
            className="hover:text-primary hover:underline underline-offset-4 transition-colors"
          >
            {t('Chính sách bảo mật / Privacy Policy', 'Privacy Policy / Chính sách bảo mật')}
          </Link>
          <span aria-hidden="true">·</span>
          <a
            href="mailto:trung.persie96@gmail.com"
            className="font-mono hover:text-primary hover:underline underline-offset-4 transition-colors"
          >
            trung.persie96@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}
