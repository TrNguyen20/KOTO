'use client';

import React, { useState } from 'react';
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
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { BOOTSTRAP_ADMIN_EMAIL } from '@/lib/koto-db-types';

export function LoginGateView() {
  const {
    authLoading,
    firebaseUser,
    userAccount,
    userEmail,
    authError,
    signInWithGoogle,
    signOut,
    refreshAccountStatus,
    deleteMyAccount,
    uiLocale,
    setUiLocale,
    t,
  } = useKoto();

  const [confirmDeleteGate, setConfirmDeleteGate] = useState(false);
  const [deletingGate, setDeletingGate] = useState(false);
  const [deleteGateError, setDeleteGateError] = useState<string | null>(null);

  const isPending = Boolean(firebaseUser && userAccount?.status === 'pending');
  const isSuspended = Boolean(firebaseUser && userAccount?.status === 'suspended');
  const canSelfDelete =
    Boolean(firebaseUser) &&
    userEmail.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center p-4 sm:p-8 gap-5">
      <div className="w-full max-w-4xl bg-surface-container-lowest rounded-lg border border-on-surface/15 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Editorial Curriculum Column */}
        <div className="lg:col-span-6 p-7 sm:p-9 bg-surface-container-low border-b lg:border-b-0 lg:border-r border-on-surface/10 flex flex-col justify-between space-y-8">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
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
                    'Mỗi học viên mới đều bắt đầu sạch sẽ ở mức 0% từ Bài 01 và lưu tiến độ riêng biệt.',
                    'Every newly registered learner starts cleanly at 0% progress from Lesson 01.'
                  ),
                },
                {
                  icon: ShieldCheck,
                  title: t('Quản trị truy cập an toàn', 'Admin Access Governance'),
                  desc: t(
                    'Đăng nhập Google với phân quyền rõ ràng và kiểm soát trạng thái kích hoạt.',
                    'Google Sign-In with explicit role and active/pending/suspended approval control.'
                  ),
                },
                {
                  icon: Database,
                  title: t('Đồng bộ Firestore + Google Sheets', 'Firestore + Google Sheets Backend'),
                  desc: t(
                    'Lưu trữ đám mây theo thời gian thực kết hợp đồng bộ hai chiều với Google Sheets.',
                    'Real-time per-user cloud persistence paired with two-way Google Sheets synchronization.'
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

        {/* Right Auth / Approval Gate Column */}
        <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-center space-y-6">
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
                  <strong className="text-on-surface font-mono">{userEmail}</strong>){' '}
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

              {canSelfDelete && (
                <div className="pt-3 border-t border-on-surface/10 space-y-2">
                  {!confirmDeleteGate ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteGateError(null);
                        setConfirmDeleteGate(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono text-outline hover:text-error cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>
                        {t(
                          'Hủy đăng ký & Xóa tài khoản khỏi hệ thống',
                          'Cancel Registration & Delete My Account'
                        )}
                      </span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-md bg-surface-container-low border border-error/30 space-y-2 text-xs">
                      <div className="text-on-surface-variant">
                        {t(
                          'Xác nhận xóa vĩnh viễn tài khoản chờ duyệt và dữ liệu liên quan?',
                          'Permanently delete this pending registration and its Firebase Auth account?'
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={deletingGate}
                          onClick={async () => {
                            setDeletingGate(true);
                            setDeleteGateError(null);
                            try {
                              await deleteMyAccount();
                              setConfirmDeleteGate(false);
                            } catch (err) {
                              setDeleteGateError(
                                err instanceof Error
                                  ? err.message
                                  : t('Không thể xóa tài khoản.', 'Unable to delete account.')
                              );
                            } finally {
                              setDeletingGate(false);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-error text-on-error text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {deletingGate && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>{t('Xóa vĩnh viễn', 'Confirm Delete')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingGate}
                          onClick={() => setConfirmDeleteGate(false)}
                          className="px-3 py-1.5 rounded-xs border border-on-surface/15 text-[11px] font-semibold text-on-surface cursor-pointer"
                        >
                          {t('Hủy', 'Cancel')}
                        </button>
                      </div>
                      {deleteGateError && (
                        <div className="text-[11px] font-mono text-error">{deleteGateError}</div>
                      )}
                    </div>
                  )}
                </div>
              )}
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
                  <strong className="font-mono text-on-surface">{userEmail}</strong>{' '}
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

              {canSelfDelete && (
                <div className="pt-3 border-t border-on-surface/10 space-y-2">
                  {!confirmDeleteGate ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteGateError(null);
                        setConfirmDeleteGate(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono text-outline hover:text-error cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{t('Xóa vĩnh viễn tài khoản của tôi', 'Permanently Delete My Account')}</span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-md bg-surface-container-low border border-error/30 space-y-2 text-xs">
                      <div className="text-on-surface-variant">
                        {t(
                          'Thao tác này xóa vĩnh viễn tài khoản và dữ liệu học tập của bạn.',
                          'This permanently deletes your account and all learner data.'
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={deletingGate}
                          onClick={async () => {
                            setDeletingGate(true);
                            setDeleteGateError(null);
                            try {
                              await deleteMyAccount();
                              setConfirmDeleteGate(false);
                            } catch (err) {
                              setDeleteGateError(
                                err instanceof Error
                                  ? err.message
                                  : t('Không thể xóa tài khoản.', 'Unable to delete account.')
                              );
                            } finally {
                              setDeletingGate(false);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xs bg-error text-on-error text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {deletingGate && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>{t('Xóa vĩnh viễn', 'Confirm Delete')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingGate}
                          onClick={() => setConfirmDeleteGate(false)}
                          className="px-3 py-1.5 rounded-xs border border-on-surface/15 text-[11px] font-semibold text-on-surface cursor-pointer"
                        >
                          {t('Hủy', 'Cancel')}
                        </button>
                      </div>
                      {deleteGateError && (
                        <div className="text-[11px] font-mono text-error">{deleteGateError}</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-primary font-semibold">
                  {t('ログイン · Xác thực học viên', 'ログイン · Learner Authentication')}
                </div>
                <h2 className="font-serif text-2xl font-bold text-on-surface mt-1">
                  {t('Đăng nhập để Bắt đầu học', 'Sign In to Start Learning')}
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                  {t(
                    'Đăng nhập bằng tài khoản Google của bạn. Hồ sơ học viên mới bắt đầu từ 0% và tự động đồng bộ qua các thiết bị.',
                    'Sign in with your Google account. Every new learner profile starts with zero progress and syncs privately across sessions.'
                  )}
                </p>
              </div>

              {authError && (
                <div className="p-3 rounded-md bg-error-container/60 border border-error/30 text-xs text-on-error-container flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => void signInWithGoogle(false)}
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

              <div className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10 text-[11px] text-outline leading-relaxed">
                {t(
                  'Tài khoản học viên mới sẽ ở trạng thái Chờ duyệt cho đến khi quản trị viên kích hoạt. Mọi tài khoản đều khởi tạo tiến độ từ 0%.',
                  'New student registrations enter Pending status until approved by the workspace administrator. Progress begins at 0% for all accounts.'
                )}
              </div>

              <p className="text-[11px] text-outline leading-relaxed">
                {t('Khi đăng nhập bằng Google, bạn đồng ý với ', 'By signing in with Google, you acknowledge our ')}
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
