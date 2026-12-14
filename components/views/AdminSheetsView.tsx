'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Database,
  ExternalLink,
  RefreshCw,
  UploadCloud,
  DownloadCloud,
  Plus,
  Search,
  CheckCircle2,
  Ban,
  Shield,
  FolderOpen,
  AlertTriangle,
  Loader2,
  KeyRound,
  Link2,
  BarChart3,
  BookMarked,
  FileSpreadsheet,
  FileJson,
  Upload,
  Clock,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { AVAILABLE_LESSONS_COUNT } from '@/lib/minna-index';
import { getAccessToken, getSheetsTokenMeta } from '@/lib/firebase';
import {
  fetchAdminSheetConfig,
  fetchAdminUsersPage,
  fetchAllUsersForAdmin,
  saveAdminSheetConfig,
  saveCurriculumOverrides,
  updateUserAccessControl,
} from '@/lib/firestore-service';
import {
  AdminUserRow,
  BOOTSTRAP_ADMIN_EMAIL,
  CustomDrillOverride,
  CustomVocabOverride,
  LearnerAnalyticsRow,
  UserAccessStatus,
  UserRole,
  WorkspaceSheetConfigRecord,
} from '@/lib/koto-db-types';
import {
  buildFullSheetPayload,
  buildJsonBackupPayload,
  computeLearnerAnalyticsRows,
  createMasterSpreadsheet,
  CURRICULUM_SHEET_TABS,
  ensureKotoTabs,
  extractSpreadsheetId,
  generateExcelSpreadsheetMl,
  inspectSpreadsheet,
  isGoogleTokenInvalidError,
  KOTO_SHEET_TABS,
  LEARNER_SHEET_TABS,
  listDriveSpreadsheets,
  parseOfflineImportFile,
  pullCurriculumFromGoogleSheets,
  pullLearnerAnalyticsFromGoogleSheets,
  pullUsersFromGoogleSheets,
  pushAllToGoogleSheets,
  SheetCurriculumPullDiff,
  SheetPushCounts,
  SheetPushMode,
  SheetPushProgress,
  SheetUserPullDiff,
} from '@/lib/sheets-sync';
import { localizeAccountRole, localizeAccountStatus } from '@/lib/koto-i18n';
import { CurriculumOverridesEditor } from '@/components/admin/CurriculumOverridesEditor';

type ConfirmModalState =
  | {
      type: 'create-sheet';
      title: string;
    }
  | {
      type: 'ensure-tabs';
      spreadsheetId: string;
      spreadsheetUrl: string;
      spreadsheetTitle: string;
      missingTabs: string[];
    }
  | {
      type: 'push-sheets';
      mode: SheetPushMode;
      spreadsheetId: string;
      spreadsheetTitle: string;
      counts: SheetPushCounts;
      usersSnapshot: AdminUserRow[];
    }
  | {
      type: 'pull-users';
      spreadsheetId: string;
      diffs: SheetUserPullDiff[];
    }
  | {
      type: 'pull-curriculum';
      spreadsheetId: string;
      diff: SheetCurriculumPullDiff;
    }
  | {
      type: 'offline-import';
      fileName: string;
      userDiffs: SheetUserPullDiff[];
      curriculumDiff: SheetCurriculumPullDiff | null;
    }
  | {
      type: 'user-mutation';
      targetUid: string;
      email: string;
      displayName: string;
      updates: { status?: UserAccessStatus; role?: UserRole };
      actionLabel: string;
    }
  | null;

function triggerBlobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob(['\uFEFF', content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminSheetsView() {
  const {
    firebaseUser,
    userAccount,
    userEmail,
    hasOAuthToken,
    oauthTokenExpiresAtMs,
    authorizeSheetsOAuth,
    invalidateSheetsToken,
    setRoute,
    showToast,
    t: tr,
    uiLocale,
    curriculumOverrides,
    refreshCurriculumOverrides,
  } = useKoto();

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [sheetConfig, setSheetConfig] = useState<WorkspaceSheetConfigRecord | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [oauthErrorCode, setOauthErrorCode] = useState<string | null>(null);
  const [tokenRemainingMin, setTokenRemainingMin] = useState<number>(0);

  // Sheet Link / Drive Picker / Inline Editor State
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [driveFiles, setDriveFiles] = useState<
    { id: string; name: string; webViewLink?: string; modifiedTime?: string }[]
  >([]);
  const [showDrivePicker, setShowDrivePicker] = useState(false);
  const [showOverridesEditor, setShowOverridesEditor] = useState(false);
  const [savingOverrides, setSavingOverrides] = useState(false);
  const offlineFileInputRef = useRef<HTMLInputElement | null>(null);

  // Classroom Analytics (Firestore live vs Google Sheets pulled snapshot)
  const [analyticsSource, setAnalyticsSource] = useState<'firestore' | 'sheets'>('firestore');
  const [pulledSheetAnalytics, setPulledSheetAnalytics] = useState<LearnerAnalyticsRow[]>([]);

  // User Table Filters & Free-Tier Pagination (20 / page)
  const [userSearch, setUserSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | UserAccessStatus>('all');
  const [pageIndex, setPageIndex] = useState(0);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const [nextCursorUid, setNextCursorUid] = useState<string | null>(null);
  const [hasMoreUsers, setHasMoreUsers] = useState(false);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [pendingUsersCount, setPendingUsersCount] = useState(0);

  // Selective Push Mode & Chunk Progress
  const [pushMode, setPushMode] = useState<SheetPushMode>('full');
  const [pushProgress, setPushProgress] = useState<SheetPushProgress | null>(null);

  // Explicit In-App Confirmation Modal
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>(null);

  const isAdmin = userAccount?.role === 'admin' && userAccount?.status === 'active';
  const token = getAccessToken();
  const hasToken = Boolean(token && (hasOAuthToken || oauthTokenExpiresAtMs !== null));

  useEffect(() => {
    const syncMeta = () => {
      const meta = getSheetsTokenMeta();
      setTokenRemainingMin(meta.remainingMinutes);
      if (meta.isExpired && hasOAuthToken) {
        invalidateSheetsToken();
      }
    };
    syncMeta();
    const timer = setInterval(syncMeta, 15_000);
    return () => clearInterval(timer);
  }, [hasOAuthToken, oauthTokenExpiresAtMs, invalidateSheetsToken]);

  const loadConsoleData = useCallback(
    async (
      targetPageIndex = pageIndex,
      targetStack = cursorStack,
      targetStatus = statusFilter
    ) => {
      if (!isAdmin) return;
      setLoadingData(true);
      setErrorBanner(null);
      try {
        const cursorUid = targetStack[targetPageIndex] ?? null;
        const [pageRes, config] = await Promise.all([
          fetchAdminUsersPage({
            pageSize: 20,
            cursorUid,
            statusFilter: targetStatus,
          }),
          fetchAdminSheetConfig(),
        ]);
        setUsers(pageRes.rows);
        setNextCursorUid(pageRes.lastDocId);
        setHasMoreUsers(pageRes.hasMore);
        setTotalUsersCount(pageRes.totalCount);
        setPendingUsersCount(pageRes.pendingCount);
        setSheetConfig(config);
        if (config?.spreadsheetUrl) {
          setSheetUrlInput(config.spreadsheetUrl);
        }
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : tr('Không thể tải bảng quản trị.', 'Unable to load admin console.')
        );
      } finally {
        setLoadingData(false);
      }
    },
    [isAdmin, pageIndex, cursorStack, statusFilter, tr]
  );

  useEffect(() => {
    if (!isAdmin) return;
    const timer = setTimeout(() => {
      void loadConsoleData(pageIndex, cursorStack, statusFilter);
    }, 0);
    return () => clearTimeout(timer);
  }, [isAdmin, pageIndex, cursorStack, statusFilter, loadConsoleData]);

  const requireToken = useCallback((): string | null => {
    const activeTok = getAccessToken();
    if (!activeTok) {
      if (hasOAuthToken) invalidateSheetsToken();
      setOauthErrorCode('missing-token');
      setErrorBanner(
        tr(
          'Token phiên Google Drive & Sheets chưa kích hoạt hoặc đã hết hạn (~55 phút). Hãy bấm "Cấp lại quyền Google Sheets" hoặc dùng bộ Xuất/Nhập ngoại tuyến bên dưới.',
          'Google Drive & Sheets session token is not active or expired (~55 min). Click "Re-authorize Google Sheets Session" or use the Zero-OAuth Offline Export/Import tools below.'
        )
      );
      return null;
    }
    return activeTok;
  }, [hasOAuthToken, invalidateSheetsToken, tr]);

  const handleGoogleApiFailure = useCallback(
    (err: unknown, fallbackVi: string, fallbackEn: string) => {
      if (isGoogleTokenInvalidError(err)) {
        invalidateSheetsToken();
        setOauthErrorCode('token-expired');
      } else {
        setOauthErrorCode(null);
      }
      setErrorBanner(err instanceof Error ? err.message : tr(fallbackVi, fallbackEn));
    },
    [invalidateSheetsToken, tr]
  );

  const handleAuthorizeSheets = async () => {
    setBusyAction('oauth-sheets');
    setErrorBanner(null);
    setOauthErrorCode(null);
    try {
      const res = await authorizeSheetsOAuth();
      if (!res.ok) {
        const code = res.errorCode || 'oauth-error';
        setOauthErrorCode(code);
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        if (code === 'access_denied') {
          setErrorBanner(
            tr(
              `Google OAuth trả về Lỗi 403 (access_denied). Khi ứng dụng đang ở trạng thái Testing, Google chỉ cho phép các email nằm trong danh sách Test Users (Audience) cấp quyền. Hãy kiểm tra tài khoản ${userEmail || 'đang đăng nhập'} trong Test Users hoặc dùng tính năng Xuất Excel/JSON ngoại tuyến (không cần OAuth) bên dưới.`,
              `Google OAuth returned 403 (access_denied). While the app is in Testing status, only emails listed under Test Users (Audience) can authorize Sheets scopes. Verify ${userEmail || 'your Google email'} is added, or use the Zero-OAuth Excel/JSON tools below.`
            )
          );
        } else if (code === 'auth/unauthorized-domain') {
          setErrorBanner(
            tr(
              `Tên miền "${host}" chưa được thêm vào Authorized Domains trong Firebase Authentication → Settings. Thêm "${host}" để bật popup OAuth trên domain này.`,
              `Domain "${host}" is not listed in Firebase Authentication → Settings → Authorized domains.`
            )
          );
        } else if (code === 'auth/popup-blocked') {
          setErrorBanner(
            tr(
              'Trình duyệt đang chặn cửa sổ popup cấp quyền Google. Vui lòng cho phép popup cho trang này rồi bấm thử lại.',
              'Browser blocked the Google OAuth popup. Please allow popups for this site and retry.'
            )
          );
        } else if (code === 'auth/user-mismatch') {
          setErrorBanner(
            tr(
              `Tài khoản Google bạn vừa chọn trong popup khác với phiên đăng nhập hiện tại (${userEmail}). Vui lòng chọn đúng tài khoản ${userEmail}.`,
              `The Google account chosen in the popup does not match your signed-in account (${userEmail}). Please authorize with ${userEmail}.`
            )
          );
        } else if (code === 'auth/popup-closed-by-user') {
          setErrorBanner(
            tr(
              'Bạn đã đóng cửa sổ cấp quyền Google Sheets trước khi hoàn tất.',
              'Google Sheets authorization popup was closed before completing.'
            )
          );
        } else {
          setErrorBanner(
            res.error ||
              tr(
                'Không thể hoàn tất cấp quyền Google Sheets.',
                'Unable to authorize Google Sheets OAuth.'
              )
          );
        }
      }
    } finally {
      setBusyAction(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.account.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.account.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.account.role.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, statusFilter]);

  const liveAnalytics = useMemo(() => computeLearnerAnalyticsRows(users), [users]);
  const displayedAnalytics =
    analyticsSource === 'sheets' && pulledSheetAnalytics.length > 0
      ? pulledSheetAnalytics
      : liveAnalytics;

  const classTotals = useMemo(() => {
    const activeRows = liveAnalytics.filter((r) => r.status === 'active');
    const pool = activeRows.length > 0 ? activeRows : liveAnalytics;
    const count = pool.length || 1;
    return {
      learnersCount: liveAnalytics.length,
      avgMastered: Math.round(
        pool.reduce((acc, r) => acc + r.masteredLessonsCount, 0) / count
      ),
      avg4Pillar: Math.round(pool.reduce((acc, r) => acc + r.avg4PillarPct, 0) / count),
      avgMock: Math.round(pool.reduce((acc, r) => acc + r.bestMockScore, 0) / count),
      totalMinutes: pool.reduce((acc, r) => acc + r.weeklyMinutesTotal, 0),
    };
  }, [liveAnalytics]);

  const pendingCount = pendingUsersCount;

  const handleBrowseDrive = async () => {
    const tok = requireToken();
    if (!tok) return;
    setBusyAction('drive-list');
    setErrorBanner(null);
    setOauthErrorCode(null);
    try {
      const files = await listDriveSpreadsheets(tok);
      setDriveFiles(files);
      setShowDrivePicker(true);
    } catch (err) {
      handleGoogleApiFailure(
        err,
        'Không thể tải danh sách tệp Google Drive.',
        'Failed to list Google Drive files.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleInspectAndBindSheet = async (rawInput: string) => {
    const tok = requireToken();
    if (!tok || !firebaseUser) return;
    const spreadsheetId = extractSpreadsheetId(rawInput);
    if (!spreadsheetId) {
      setErrorBanner(
        tr('URL Google Sheets hoặc Spreadsheet ID không hợp lệ.', 'Invalid Google Sheets URL or Spreadsheet ID.')
      );
      return;
    }
    setBusyAction('inspect-sheet');
    setErrorBanner(null);
    try {
      const meta = await inspectSpreadsheet(tok, spreadsheetId);
      if (meta.missingTabs.length > 0) {
        setConfirmModal({
          type: 'ensure-tabs',
          spreadsheetId: meta.spreadsheetId,
          spreadsheetUrl: meta.spreadsheetUrl,
          spreadsheetTitle: meta.title,
          missingTabs: meta.missingTabs,
        });
      } else {
        const nextConfig: Omit<WorkspaceSheetConfigRecord, 'updatedAt'> = {
          spreadsheetId: meta.spreadsheetId,
          spreadsheetUrl: meta.spreadsheetUrl,
          spreadsheetTitle: meta.title,
          lastPushAt: sheetConfig?.lastPushAt || '',
          lastPullAt: sheetConfig?.lastPullAt || '',
          lastSyncSummary: tr(
            `Đã kết nối "${meta.title}" (${meta.sheetTitles.length} tab đã xác minh)`,
            `Connected to "${meta.title}" (${meta.sheetTitles.length} tabs verified)`
          ),
          updatedByUid: firebaseUser.uid,
        };
        await saveAdminSheetConfig(nextConfig);
        setSheetConfig(nextConfig);
        setSheetUrlInput(meta.spreadsheetUrl);
        setShowDrivePicker(false);
        showToast(
          tr(`Đã kết nối Google Sheet: ${meta.title}`, `Connected Google Sheet: ${meta.title}`)
        );
      }
    } catch (err) {
      handleGoogleApiFailure(
        err,
        'Không thể kiểm tra Google Sheet.',
        'Failed to inspect Google Sheet.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handlePreparePush = async (targetMode: SheetPushMode = pushMode) => {
    const tok = requireToken();
    if (!tok || !sheetConfig?.spreadsheetId) return;
    setBusyAction('prepare-push');
    setPushProgress(null);
    setErrorBanner(null);
    try {
      const fullUsers =
        targetMode === 'curriculum' ? [] : await fetchAllUsersForAdmin();
      const preview = await buildFullSheetPayload(fullUsers, userEmail, targetMode);
      setConfirmModal({
        type: 'push-sheets',
        mode: targetMode,
        spreadsheetId: sheetConfig.spreadsheetId,
        spreadsheetTitle: sheetConfig.spreadsheetTitle,
        counts: preview.counts,
        usersSnapshot: fullUsers,
      });
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : tr('Không thể chuẩn bị dữ liệu xuất.', 'Unable to prepare export payload.')
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handlePreparePullUsers = async () => {
    const tok = requireToken();
    if (!tok || !sheetConfig?.spreadsheetId) return;
    setBusyAction('prepare-pull-users');
    setErrorBanner(null);
    try {
      const fullUsers = await fetchAllUsersForAdmin();
      const diffs = await pullUsersFromGoogleSheets(tok, sheetConfig.spreadsheetId, fullUsers);
      if (diffs.length === 0) {
        showToast(
          tr(
            'Tab Users trên Google Sheets đã khớp hoàn toàn với Firestore.',
            'Users tab in Google Sheets already matches Firestore.'
          )
        );
      } else {
        setConfirmModal({
          type: 'pull-users',
          spreadsheetId: sheetConfig.spreadsheetId,
          diffs,
        });
      }
      } catch (err) {
        handleGoogleApiFailure(
          err,
          'Không thể kiểm tra tab Users.',
          'Failed to inspect Users tab.'
        );
      } finally {
        setBusyAction(null);
      }
    };

    const handlePreparePullCurriculum = async () => {
      const tok = requireToken();
      if (!tok || !sheetConfig?.spreadsheetId) return;
      setBusyAction('prepare-pull-curriculum');
      setErrorBanner(null);
      try {
        const diff = await pullCurriculumFromGoogleSheets(tok, sheetConfig.spreadsheetId);
        setConfirmModal({
          type: 'pull-curriculum',
          spreadsheetId: sheetConfig.spreadsheetId,
          diff,
        });
      } catch (err) {
        handleGoogleApiFailure(
          err,
          'Không thể kiểm tra tab Vocab_Bank / Drills_Bank.',
          'Failed to inspect Vocab_Bank / Drills_Bank tabs.'
        );
      } finally {
        setBusyAction(null);
      }
    };

    const handlePullAnalyticsSnapshot = async () => {
      const tok = requireToken();
      if (!tok || !sheetConfig?.spreadsheetId) return;
      setBusyAction('pull-analytics');
      setErrorBanner(null);
      try {
        const rows = await pullLearnerAnalyticsFromGoogleSheets(tok, sheetConfig.spreadsheetId);
        if (rows.length === 0) {
          showToast(
            tr(
              'Tab Learner_Analytics chưa có dữ liệu. Hãy bấm "Đẩy toàn bộ DB → Sheets" trước.',
              'Learner_Analytics tab is empty. Run "Push All DB → Sheets" first.'
            )
          );
        } else {
          setPulledSheetAnalytics(rows);
          setAnalyticsSource('sheets');
          showToast(
            tr(
              `Đã đọc ${rows.length} dòng Learner_Analytics từ Google Sheets.`,
              `Loaded ${rows.length} Learner_Analytics rows from Google Sheets.`
            )
          );
        }
      } catch (err) {
        handleGoogleApiFailure(
          err,
          'Không thể đọc tab Learner_Analytics.',
          'Failed to read Learner_Analytics tab.'
        );
      } finally {
        setBusyAction(null);
      }
    };

    const handleExportExcel = async () => {
      setBusyAction('export-excel');
      setErrorBanner(null);
      try {
        const fullUsers = await fetchAllUsersForAdmin();
        const { valueRanges, counts } = await buildFullSheetPayload(fullUsers, userEmail, 'full');
        const xml = generateExcelSpreadsheetMl(valueRanges);
        const dateTag = new Date().toISOString().slice(0, 10);
        triggerBlobDownload(
          xml,
          `koto-database-18tabs-${dateTag}.xls`,
          'application/vnd.ms-excel;charset=utf-8'
        );
        showToast(
          tr(
            `Đã tải xuống file Excel ${counts.tabsCount} bảng (${counts.users} tài khoản, ${counts.vocab} từ vựng, ${counts.kanjiMaster} Kanji Jōyō, ${counts.joyoCompounds} từ ghép)!`,
            `Downloaded ${counts.tabsCount}-tab Excel workbook (${counts.users} users, ${counts.vocab} vocab, ${counts.kanjiMaster} Jōyō Kanji, ${counts.joyoCompounds} compounds)!`
          )
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : tr('Không thể xuất file Excel.', 'Failed to export Excel workbook.')
        );
      } finally {
        setBusyAction(null);
      }
    };

    const handleExportJson = async () => {
      setBusyAction('export-json');
      setErrorBanner(null);
      try {
        const fullUsers = await fetchAllUsersForAdmin();
        const payload = await buildJsonBackupPayload(fullUsers, userEmail, 'full');
        const dateTag = new Date().toISOString().slice(0, 10);
        triggerBlobDownload(
          JSON.stringify(payload, null, 2),
          `koto-backup-18tabs-${dateTag}.json`,
          'application/json;charset=utf-8'
        );
        showToast(
          tr(
            `Đã xuất bản sao lưu JSON đầy đủ ${payload.counts.tabsCount} bảng (${payload.counts.kanjiMaster} Kanji Jōyō, ${payload.counts.vocab} từ vựng).`,
            `Exported full ${payload.counts.tabsCount}-table JSON backup (${payload.counts.kanjiMaster} Jōyō Kanji, ${payload.counts.vocab} vocab).`
          )
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : tr('Không thể xuất JSON backup.', 'Failed to export JSON backup.')
        );
      } finally {
        setBusyAction(null);
      }
    };

    const handleOfflineFileSelected = async (
      e: React.ChangeEvent<HTMLInputElement>
    ) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setBusyAction('offline-import-parse');
      setErrorBanner(null);
      try {
        const text = await file.text();
        const fullUsers = await fetchAllUsersForAdmin();
        const result = await parseOfflineImportFile(text, file.name, fullUsers);
        const hasCurriculumDiff =
          Boolean(result.curriculumDiff) &&
          ((result.curriculumDiff?.addedVocabCount ?? 0) > 0 ||
            (result.curriculumDiff?.modifiedVocabCount ?? 0) > 0 ||
            (result.curriculumDiff?.addedDrillsCount ?? 0) > 0 ||
            (result.curriculumDiff?.modifiedDrillsCount ?? 0) > 0 ||
            (result.curriculumDiff?.customVocab.length ?? 0) !==
              (curriculumOverrides?.customVocab.length ?? 0) ||
            (result.curriculumDiff?.customDrills.length ?? 0) !==
              (curriculumOverrides?.customDrills.length ?? 0));

        if (result.userDiffs.length === 0 && !hasCurriculumDiff) {
          showToast(
            tr(
              'Tệp sao lưu đã khớp hoàn toàn với Firestore hiện tại (không có thay đổi mới).',
              'Imported file matches current Firestore data (no pending changes).'
            )
          );
          return;
        }

        setConfirmModal({
          type: 'offline-import',
          fileName: file.name,
          userDiffs: result.userDiffs,
          curriculumDiff: hasCurriculumDiff ? result.curriculumDiff : null,
        });
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : tr('Không thể đọc tệp nhập.', 'Failed to parse import file.')
        );
      } finally {
        setBusyAction(null);
      }
    };

    const handleSaveInlineOverrides = async (
      nextVocab: CustomVocabOverride[],
      nextDrills: CustomDrillOverride[]
    ) => {
      if (!firebaseUser) return;
      setSavingOverrides(true);
      setErrorBanner(null);
      try {
        const saved = await saveCurriculumOverrides(
          firebaseUser.uid,
          nextVocab,
          nextDrills
        );
        await refreshCurriculumOverrides(saved);
        showToast(
          tr(
            `Đã lưu ${saved.customVocab.length} từ vựng & ${saved.customDrills.length} bài tập tùy chỉnh lên Firestore!`,
            `Saved ${saved.customVocab.length} custom vocab & ${saved.customDrills.length} custom drills to Firestore!`
          )
        );
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : tr(
                'Không thể lưu bản tùy chỉnh giáo trình.',
                'Failed to save curriculum overrides.'
              )
        );
      } finally {
        setSavingOverrides(false);
      }
    };

    const executeConfirmedAction = async () => {
      if (!confirmModal || !firebaseUser) return;

      if (confirmModal.type === 'user-mutation') {
        setBusyAction('user-mutation');
        setErrorBanner(null);
        try {
          await updateUserAccessControl(confirmModal.targetUid, confirmModal.updates);
          setConfirmModal(null);
          await loadConsoleData();
          showToast(
            tr(
              `Đã cập nhật ${confirmModal.displayName}: ${confirmModal.actionLabel}`,
              `Updated ${confirmModal.displayName}: ${confirmModal.actionLabel}`
            )
          );
        } catch (err) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : tr('Không thể cập nhật quyền truy cập học viên.', 'Failed to update user access.')
          );
        } finally {
          setBusyAction(null);
        }
        return;
      }

      if (confirmModal.type === 'pull-users') {
        setBusyAction('pull-users');
        setErrorBanner(null);
        try {
          for (const diff of confirmModal.diffs) {
            await updateUserAccessControl(diff.uid, {
              role: diff.role,
              status: diff.status,
              displayName: diff.displayName,
            });
          }
          const nowIso = new Date().toISOString();
          if (sheetConfig) {
            const nextConfig: Omit<WorkspaceSheetConfigRecord, 'updatedAt'> = {
              ...sheetConfig,
              lastPullAt: nowIso,
              lastSyncSummary: tr(
                `Đã kéo ${confirmModal.diffs.length} cập nhật phân quyền học viên từ Sheets`,
                `Pulled ${confirmModal.diffs.length} user governance updates from Sheets`
              ),
              updatedByUid: firebaseUser.uid,
            };
            await saveAdminSheetConfig(nextConfig);
            setSheetConfig(nextConfig);
          }
          setConfirmModal(null);
          await loadConsoleData();
          showToast(
            tr(
              `Đã cập nhật ${confirmModal.diffs.length} học viên từ Google Sheets.`,
              `Applied ${confirmModal.diffs.length} user changes from Google Sheets.`
            )
          );
        } catch (err) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : tr('Không thể áp dụng thay đổi học viên.', 'Failed to apply user changes.')
          );
        } finally {
          setBusyAction(null);
        }
        return;
      }

      if (confirmModal.type === 'pull-curriculum') {
        setBusyAction('pull-curriculum');
        setErrorBanner(null);
        try {
          const saved = await saveCurriculumOverrides(
            firebaseUser.uid,
            confirmModal.diff.customVocab,
            confirmModal.diff.customDrills
          );
          await refreshCurriculumOverrides(saved);
          const nowIso = new Date().toISOString();
          if (sheetConfig) {
            const nextConfig: Omit<WorkspaceSheetConfigRecord, 'updatedAt'> = {
              ...sheetConfig,
              lastPullAt: nowIso,
              lastSyncSummary: tr(
                `Đã kéo ${saved.customVocab.length} từ vựng & ${saved.customDrills.length} bài tập tùy chỉnh từ Sheets`,
                `Pulled ${saved.customVocab.length} custom vocab & ${saved.customDrills.length} custom drills from Sheets`
              ),
              updatedByUid: firebaseUser.uid,
            };
            await saveAdminSheetConfig(nextConfig);
            setSheetConfig(nextConfig);
          }
          setConfirmModal(null);
          showToast(
            tr(
              `Đã đồng bộ ${saved.customVocab.length} từ vựng & ${saved.customDrills.length} bài tập tùy chỉnh vào Firestore!`,
              `Synced ${saved.customVocab.length} custom vocab & ${saved.customDrills.length} custom drills to Firestore!`
            )
          );
        } catch (err) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : tr(
                  'Không thể áp dụng bản tùy chỉnh giáo trình.',
                  'Failed to apply custom curriculum overrides.'
                )
          );
        } finally {
          setBusyAction(null);
        }
        return;
      }

      if (confirmModal.type === 'offline-import') {
        setBusyAction('offline-import');
        setErrorBanner(null);
        try {
          let appliedUsers = 0;
          if (confirmModal.userDiffs.length > 0) {
            for (const diff of confirmModal.userDiffs) {
              await updateUserAccessControl(diff.uid, {
                role: diff.role,
                status: diff.status,
                displayName: diff.displayName,
              });
              appliedUsers += 1;
            }
          }
          let vocabCount = 0;
          let drillCount = 0;
          if (confirmModal.curriculumDiff) {
            const saved = await saveCurriculumOverrides(
              firebaseUser.uid,
              confirmModal.curriculumDiff.customVocab,
              confirmModal.curriculumDiff.customDrills
            );
            await refreshCurriculumOverrides(saved);
            vocabCount = saved.customVocab.length;
            drillCount = saved.customDrills.length;
          }
          setConfirmModal(null);
          if (appliedUsers > 0) {
            await loadConsoleData();
          }
          showToast(
            tr(
              `Đã nhập từ ${confirmModal.fileName}: ${appliedUsers} học viên, ${vocabCount} từ vựng, ${drillCount} bài tập.`,
              `Imported ${confirmModal.fileName}: ${appliedUsers} users, ${vocabCount} vocab, ${drillCount} drills.`
            )
          );
        } catch (err) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : tr('Không thể áp dụng dữ liệu từ tệp nhập.', 'Failed to apply offline import.')
          );
        } finally {
          setBusyAction(null);
        }
        return;
      }

      const tok = requireToken();
      if (!tok) {
        setConfirmModal(null);
        return;
      }

    if (confirmModal.type === 'create-sheet') {
      setBusyAction('create-sheet');
      setErrorBanner(null);
      try {
        const created = await createMasterSpreadsheet(tok, confirmModal.title);
        const nextConfig: Omit<WorkspaceSheetConfigRecord, 'updatedAt'> = {
          spreadsheetId: created.spreadsheetId,
          spreadsheetUrl: created.spreadsheetUrl,
          spreadsheetTitle: created.title,
          lastPushAt: '',
          lastPullAt: '',
          lastSyncSummary: tr(
            `Đã tạo Google Sheet chủ với ${KOTO_SHEET_TABS.length} tab KOTO`,
            `Created master Google Sheet with ${KOTO_SHEET_TABS.length} KOTO tabs`
          ),
          updatedByUid: firebaseUser.uid,
        };
        await saveAdminSheetConfig(nextConfig);
        setSheetConfig(nextConfig);
        setSheetUrlInput(created.spreadsheetUrl);
        setConfirmModal(null);
        showToast(
          tr(
            `Đã tạo Google Sheet chủ (${KOTO_SHEET_TABS.length} tab)!`,
            `Created master Google Sheet (${KOTO_SHEET_TABS.length} tabs)!`
          )
        );
      } catch (err) {
        handleGoogleApiFailure(
          err,
          'Không thể tạo Google Sheet.',
          'Failed to create Google Sheet.'
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }

    if (confirmModal.type === 'ensure-tabs') {
      setBusyAction('ensure-tabs');
      setErrorBanner(null);
      try {
        await ensureKotoTabs(tok, confirmModal.spreadsheetId, confirmModal.missingTabs);
        const nextConfig: Omit<WorkspaceSheetConfigRecord, 'updatedAt'> = {
          spreadsheetId: confirmModal.spreadsheetId,
          spreadsheetUrl: confirmModal.spreadsheetUrl,
          spreadsheetTitle: confirmModal.spreadsheetTitle,
          lastPushAt: sheetConfig?.lastPushAt || '',
          lastPullAt: sheetConfig?.lastPullAt || '',
          lastSyncSummary: tr(
            `Đã kết nối & bổ sung ${confirmModal.missingTabs.length} tab còn thiếu`,
            `Connected & added ${confirmModal.missingTabs.length} missing tabs`
          ),
          updatedByUid: firebaseUser.uid,
        };
        await saveAdminSheetConfig(nextConfig);
        setSheetConfig(nextConfig);
        setSheetUrlInput(confirmModal.spreadsheetUrl);
        setShowDrivePicker(false);
        setConfirmModal(null);
        showToast(
          tr(
            `Đã kết nối "${confirmModal.spreadsheetTitle}" đủ ${KOTO_SHEET_TABS.length} tab.`,
            `Connected "${confirmModal.spreadsheetTitle}" with all ${KOTO_SHEET_TABS.length} tabs.`
          )
        );
      } catch (err) {
        handleGoogleApiFailure(
          err,
          'Không thể thêm các tab còn thiếu.',
          'Failed to add missing tabs.'
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }

    if (confirmModal.type === 'push-sheets') {
      setBusyAction('push-sheets');
      setPushProgress(null);
      setErrorBanner(null);
      try {
        const result = await pushAllToGoogleSheets(
          tok,
          confirmModal.spreadsheetId,
          confirmModal.usersSnapshot,
          userEmail,
          {
            mode: confirmModal.mode,
            onProgress: (p) => setPushProgress(p),
          }
        );
        const nowIso = new Date().toISOString();
        const modeLabelVi =
          confirmModal.mode === 'full'
            ? '18 tab đầy đủ'
            : confirmModal.mode === 'learner'
              ? '7 tab Học viên'
              : '12 tab Giáo trình & Kanji';
        const modeLabelEn =
          confirmModal.mode === 'full'
            ? '18 full tabs'
            : confirmModal.mode === 'learner'
              ? '7 Learner tabs'
              : '12 Curriculum & Kanji tabs';
        const summary = tr(
          `Đã đẩy ${modeLabelVi} (${result.counts.totalRows} dòng / ${result.chunksExecuted} lô · ${result.counts.users} học viên, ${result.counts.kanjiMaster} Kanji Jōyō, ${result.counts.joyoCompounds} từ ghép)`,
          `Pushed ${modeLabelEn} (${result.counts.totalRows} rows / ${result.chunksExecuted} batches · ${result.counts.users} users, ${result.counts.kanjiMaster} Jōyō Kanji, ${result.counts.joyoCompounds} compounds)`
        ).slice(0, 280);
        const nextConfig: Omit<WorkspaceSheetConfigRecord, 'updatedAt'> = {
          spreadsheetId: result.meta.spreadsheetId,
          spreadsheetUrl: result.meta.spreadsheetUrl,
          spreadsheetTitle: result.meta.title,
          lastPushAt: nowIso,
          lastPullAt: sheetConfig?.lastPullAt || '',
          lastSyncSummary: summary,
          updatedByUid: firebaseUser.uid,
        };
        await saveAdminSheetConfig(nextConfig);
        setSheetConfig(nextConfig);
        setConfirmModal(null);
        showToast(
          tr(
            `Đã đồng bộ ${modeLabelVi} (${result.counts.totalRows} dòng / ${result.chunksExecuted} lô) lên Google Sheets!`,
            `Synced ${modeLabelEn} (${result.counts.totalRows} rows / ${result.chunksExecuted} batches) to Google Sheets!`
          )
        );
      } catch (err) {
        handleGoogleApiFailure(
          err,
          'Không thể đẩy cơ sở dữ liệu lên Sheets.',
          'Failed to push database to Sheets.'
        );
      } finally {
        setBusyAction(null);
        setPushProgress(null);
      }
      return;
    }
  };

  const handleQuickApprove = async (row: AdminUserRow) => {
    setBusyAction(`approve-${row.account.uid}`);
    setErrorBanner(null);
    try {
      await updateUserAccessControl(row.account.uid, { status: 'active' });
      await loadConsoleData();
      showToast(
        tr(`Đã phê duyệt ${row.account.displayName}`, `Approved ${row.account.displayName}`)
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : tr('Không thể phê duyệt tài khoản.', 'Failed to approve user.')
      );
    } finally {
      setBusyAction(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto bg-surface-container-lowest rounded-lg border border-on-surface/15 p-8 text-center space-y-4">
        <Shield className="w-8 h-8 text-primary mx-auto" />
        <h1 className="font-serif text-2xl font-bold text-on-surface">
          {tr('Yêu cầu quyền Quản trị viên', 'Administrator Access Required')}
        </h1>
        <p className="text-xs text-on-surface-variant">
          {tr(
            'Chỉ quản trị viên đang hoạt động mới có quyền duyệt học viên và đồng bộ Google Sheets.',
            'Only active system administrators can manage registered learners and Google Sheets backend synchronization.'
          )}
        </p>
        <button
          type="button"
          onClick={() => setRoute('dashboard')}
          className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
        >
          {tr('Về Tổng quan', 'Return to Dashboard')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {tr('QUẢN TRỊ & ĐỒNG BỘ SHEETS · 管理者コンソール', 'ADMIN & SHEETS BACKEND · 管理者コンソール')}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {tr('Cơ sở dữ liệu & Phân quyền học viên', 'Database & Learner Access Control')}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            {tr(
              'Phê duyệt tài khoản Google Sign-In trên Firestore và đồng bộ 2 chiều theo mô hình 18 bảng (Học viên, Điểm chi tiết, Nhật ký thi/AI, 2.136 Kanji Jōyō, 214 Bộ thủ & Từ ghép) với Google Sheets.',
              'Manage Google Sign-In approvals in Firestore and synchronize the 18-tab KOTO schema (learners, lesson details, exam/AI logs, 2,136 Jōyō Kanji, 214 Radicals & compounds) with Google Sheets.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadConsoleData()}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>{tr('Làm mới dữ liệu', 'Refresh Data')}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleAuthorizeSheets()}
            disabled={busyAction === 'oauth-sheets'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold cursor-pointer border disabled:opacity-60 ${
              hasToken
                ? 'bg-tertiary-fixed/40 border-tertiary/30 text-tertiary'
                : 'bg-primary text-on-primary border-primary'
            }`}
          >
            {busyAction === 'oauth-sheets' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : hasToken ? (
              <Clock className="w-3.5 h-3.5" />
            ) : (
              <KeyRound className="w-3.5 h-3.5" />
            )}
            <span>
              {hasToken
                ? tr(
                    `OAuth Sheets · còn ~${Math.max(1, tokenRemainingMin)} phút`,
                    `Sheets OAuth · ~${Math.max(1, tokenRemainingMin)}m left`
                  )
                : tr('Cấp lại quyền Google Sheets', 'Re-authorize Google Sheets Session')}
            </span>
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-md bg-error-container/60 border border-error/30 text-xs text-on-error-container space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setErrorBanner(null);
                setOauthErrorCode(null);
              }}
              className="font-mono text-[11px] underline shrink-0 cursor-pointer"
            >
              {tr('Đóng', 'Dismiss')}
            </button>
          </div>
          {oauthErrorCode === 'access_denied' && (
            <div className="pl-6 pt-1 border-t border-error/20 text-[11px] space-y-1 opacity-90">
              <div className="font-semibold">
                {tr(
                  'Checklist khắc phục nhanh Google Cloud Console (khi app đang ở Testing):',
                  'Quick Google Cloud Console Checklist (while app is in Testing):'
                )}
              </div>
              <div>
                • Scopes KOTO yêu cầu: <span className="font-mono">drive.file</span> &{' '}
                <span className="font-mono">spreadsheets</span> (khớp 100% Data Access không cần Restricted verification).
              </div>
              <div>
                •{' '}
                {tr(
                  'Audience → Test users: đảm bảo email đang đăng nhập KOTO có mặt trong danh sách Test users.',
                  'Audience → Test users: verify your signed-in Google email is listed under Test users.'
                )}
              </div>
              <div>
                •{' '}
                {tr(
                  'Gợi ý: Bạn vẫn có thể xuất Excel 18 bảng, sao lưu JSON và biên tập từ vựng/bài tập trực tiếp bên dưới mà không cần OAuth.',
                  'Tip: Zero-OAuth 18-tab Excel/JSON Export & Inline Curriculum Editor below work immediately without Sheets OAuth.'
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Google Sheets Backend Connection Panel */}
      <section className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-on-surface/10">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-primary" />
            <div>
              <h2 className="font-serif text-lg font-bold text-on-surface">
                {tr('Kết nối Backend Google Sheets', 'Google Sheets Backend Connection')}
              </h2>
              <p className="text-[11px] text-outline leading-relaxed">
                {KOTO_SHEET_TABS.length} {tr('bảng', 'tabs')}: {KOTO_SHEET_TABS.join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setConfirmModal({
                  type: 'create-sheet',
                  title: tr('KOTO — Cơ sở dữ liệu Minna & Học viên', 'KOTO — Minna Database & Learner Ledger'),
                })
              }
              disabled={!hasToken || busyAction !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Tạo Google Sheet chủ', 'Create Master Google Sheet')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleBrowseDrive()}
              disabled={!hasToken || busyAction !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer disabled:opacity-50"
            >
              <FolderOpen className="w-3.5 h-3.5 text-secondary" />
              <span>{tr('Chọn từ Google Drive', 'Browse Drive Sheets')}</span>
            </button>
          </div>
        </div>

        {/* Custom Curriculum Overrides Status Badge + Inline Editor Toggle */}
        <div className="space-y-2">
          <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-primary shrink-0" />
              <span className="font-semibold text-on-surface">
                {tr('Bản ghi Tùy chỉnh Chương trình (Firestore Override):', 'Active Curriculum Overrides (Firestore):')}
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                {curriculumOverrides
                  ? tr(
                      `${curriculumOverrides.customVocab.length} từ vựng · ${curriculumOverrides.customDrills.length} bài tập`,
                      `${curriculumOverrides.customVocab.length} vocab · ${curriculumOverrides.customDrills.length} drills`
                    )
                  : tr('0 bản ghi (đang dùng 100% kho chuẩn)', '0 overrides (100% core bank)')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowOverridesEditor((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xs bg-surface-container-lowest border border-primary/30 text-xs font-semibold text-primary hover:bg-primary-fixed/30 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                {showOverridesEditor
                  ? tr('Thu gọn Trình biên tập', 'Close Inline Editor')
                  : tr('Biên tập Từ vựng / Bài tập trực tiếp', 'Open Inline Vocab & Drills Editor')}
              </span>
            </button>
          </div>

          {showOverridesEditor && (
            <CurriculumOverridesEditor
              overrides={curriculumOverrides}
              saving={savingOverrides}
              tr={tr}
              onSave={handleSaveInlineOverrides}
            />
          )}
        </div>

        {/* Zero-OAuth Offline Export & Import Bar (Always Active) */}
        <div className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-on-surface flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-secondary" />
              <span>
                {tr(
                  'Sao lưu & Nhập liệu Ngoại tuyến (Không cần Google OAuth)',
                  'Offline Backup & Restore (Zero-OAuth Fallback)'
                )}
              </span>
            </div>
            <p className="text-[11px] text-outline">
              {tr(
                `Tải trọn bộ ${KOTO_SHEET_TABS.length} bảng dữ liệu (Học viên, Tiến độ bài, Nhật ký thi, 2.136 Kanji Jōyō, 214 Bộ thủ & N5–N1) về Excel/JSON hoặc nạp lại tệp đã chỉnh sửa thẳng vào Firestore.`,
                `Download all ${KOTO_SHEET_TABS.length} relational tables (Learners, Lesson Details, Activity Logs, 2,136 Jōyō Kanji, 214 Radicals & N5–N1) as Excel/JSON, or import edited files straight to Firestore.`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportExcel()}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-secondary cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'export-excel' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5 text-tertiary" />
              )}
              <span>{tr(`Xuất Excel ${KOTO_SHEET_TABS.length} Bảng (.xls)`, `Export ${KOTO_SHEET_TABS.length}-Tab Excel (.xls)`)}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportJson()}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-secondary cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'export-json' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileJson className="w-3.5 h-3.5 text-secondary" />
              )}
              <span>{tr('Xuất JSON Backup', 'Export JSON Backup')}</span>
            </button>

            <input
              ref={offlineFileInputRef}
              type="file"
              accept=".json,.xls,.xml,.csv,.tsv"
              onChange={(e) => void handleOfflineFileSelected(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => offlineFileInputRef.current?.click()}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              {busyAction === 'offline-import-parse' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{tr('Nhập JSON / Excel / CSV', 'Import JSON / Excel / CSV')}</span>
            </button>
          </div>
        </div>

        {/* Paste Existing Sheet URL / ID */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={sheetUrlInput}
              onChange={(e) => setSheetUrlInput(e.target.value)}
              placeholder={tr(
                'Dán URL Google Sheet hoặc Spreadsheet ID có sẵn...',
                'Paste existing Google Sheet URL or Spreadsheet ID...'
              )}
              className="w-full pl-8 pr-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-mono text-on-surface outline-none focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleInspectAndBindSheet(sheetUrlInput)}
            disabled={!hasToken || !sheetUrlInput.trim() || busyAction !== null}
            className="px-4 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {busyAction === 'inspect-sheet'
              ? tr('Đang kiểm tra...', 'Inspecting...')
              : tr('Kiểm tra & Kết nối', 'Inspect & Connect Sheet')}
          </button>
        </div>

        {/* Drive Picker Drawer */}
        {showDrivePicker && (
          <div className="p-4 rounded-md bg-surface-container-low border border-on-surface/15 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{tr('Google Drive Spreadsheets của bạn', 'Your Google Drive Spreadsheets')}</span>
              <button
                type="button"
                onClick={() => setShowDrivePicker(false)}
                className="text-outline hover:text-on-surface cursor-pointer"
              >
                {tr('Đóng', 'Close')}
              </button>
            </div>
            {driveFiles.length === 0 ? (
              <div className="text-xs text-outline flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-secondary" />
                <span>
                  {tr(
                    'Không tìm thấy bảng tính do KOTO tạo trên Google Drive (quyền tối giản drive.file chỉ hiển thị các file được KOTO tạo hoặc mở qua ứng dụng). Hãy bấm "Tạo Google Sheet chủ" hoặc dán trực tiếp URL/ID bảng tính vào ô phía trên.',
                    'No KOTO-created spreadsheets found in Drive (minimal drive.file scope only lists files created or opened by KOTO). Click "Create Master Google Sheet" or paste an existing Sheet URL/ID above.'
                  )}
                </span>
              </div>
            ) : (
              <div className="max-h-48 overflow-y-auto divide-y divide-on-surface/10">
                {driveFiles.map((f) => (
                  <div
                    key={f.id}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-on-surface truncate">{f.name}</div>
                      <div className="text-[10px] font-mono text-outline truncate">{f.id}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleInspectAndBindSheet(f.id)}
                      className="px-2.5 py-1 rounded-sm bg-primary text-on-primary text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      {tr('Chọn', 'Select')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Active Sheet Status & 2-Way Sync Buttons */}
        {sheetConfig ? (
          <div className="p-4 rounded-md bg-surface-container-low border border-on-surface/12 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-tertiary-fixed text-tertiary">
                    {tr('ĐÃ KẾT NỐI', 'BOUND SHEET')}
                  </span>
                  <a
                    href={sheetConfig.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-serif text-base font-bold text-primary hover:underline inline-flex items-center gap-1 truncate"
                  >
                    <span className="truncate">{sheetConfig.spreadsheetTitle}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
                <div className="text-xs text-on-surface-variant">
                  {sheetConfig.lastSyncSummary || tr('Đã kết nối với Google Sheets.', 'Connected to Google Sheets.')}
                </div>
                <div className="text-[11px] font-mono text-outline flex flex-wrap gap-4 tabular-nums">
                  <span>
                    {tr('Đẩy lên gần nhất', 'Last Push')}:{' '}
                    {sheetConfig.lastPushAt
                      ? new Date(sheetConfig.lastPushAt).toLocaleString(uiLocale === 'vi' ? 'vi-VN' : 'en-US')
                      : tr('Chưa có', 'Never')}
                  </span>
                  <span>
                    {tr('Kéo về gần nhất', 'Last Pull')}:{' '}
                    {sheetConfig.lastPullAt
                      ? new Date(sheetConfig.lastPullAt).toLocaleString(uiLocale === 'vi' ? 'vi-VN' : 'en-US')
                      : tr('Chưa có', 'Never')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handlePreparePush(pushMode)}
                  disabled={!hasToken || busyAction !== null}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {busyAction === 'prepare-push' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {pushMode === 'full'
                      ? tr(`Đẩy ${KOTO_SHEET_TABS.length} Bảng → Sheets`, `Push All ${KOTO_SHEET_TABS.length} Tabs → Sheets`)
                      : pushMode === 'learner'
                        ? tr(`Đẩy ${LEARNER_SHEET_TABS.length + 1} Bảng Học viên → Sheets`, `Push ${LEARNER_SHEET_TABS.length + 1} Learner Tabs → Sheets`)
                        : tr(`Đẩy ${CURRICULUM_SHEET_TABS.length + 1} Bảng Giáo trình & Kanji → Sheets`, `Push ${CURRICULUM_SHEET_TABS.length + 1} Curriculum Tabs → Sheets`)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePreparePullUsers()}
                  disabled={!hasToken || busyAction !== null}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-container-lowest border border-on-surface/20 text-xs font-semibold text-on-surface hover:border-secondary cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {busyAction === 'prepare-pull-users' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <DownloadCloud className="w-3.5 h-3.5 text-secondary" />
                  )}
                  <span>{tr('Kéo Users ← Sheets', 'Pull Users ← Sheets')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePreparePullCurriculum()}
                  disabled={!hasToken || busyAction !== null}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-container-lowest border border-primary/30 text-xs font-semibold text-primary hover:bg-primary-fixed/30 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {busyAction === 'prepare-pull-curriculum' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <BookMarked className="w-3.5 h-3.5" />
                  )}
                  <span>{tr('Kéo Từ vựng & Bài tập ← Sheets', 'Pull Vocab & Drills ← Sheets')}</span>
                </button>
              </div>
            </div>

            {/* Selective Push Mode Control */}
            <div className="pt-3 border-t border-on-surface/10 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div
                role="radiogroup"
                aria-label={tr('Chế độ đẩy dữ liệu lên Google Sheets', 'Google Sheets Push Mode')}
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/12 text-xs"
              >
                {(
                  [
                    {
                      id: 'full' as const,
                      labelVi: `Đẩy đủ ${KOTO_SHEET_TABS.length} Bảng`,
                      labelEn: `Full ${KOTO_SHEET_TABS.length} Tabs`,
                    },
                    {
                      id: 'learner' as const,
                      labelVi: `Chỉ Học viên (${LEARNER_SHEET_TABS.length + 1} Bảng)`,
                      labelEn: `Learners Only (${LEARNER_SHEET_TABS.length + 1} Tabs)`,
                    },
                    {
                      id: 'curriculum' as const,
                      labelVi: `Chỉ Giáo trình & 2.136 Kanji (${CURRICULUM_SHEET_TABS.length + 1} Bảng)`,
                      labelEn: `Curriculum & 2,136 Kanji (${CURRICULUM_SHEET_TABS.length + 1} Tabs)`,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={pushMode === opt.id}
                    disabled={busyAction !== null}
                    onClick={() => setPushMode(opt.id)}
                    className={`px-3 py-1.5 rounded-xs text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50 ${
                      pushMode === opt.id
                        ? 'bg-surface-container-lowest text-primary border border-primary/25'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tr(opt.labelVi, opt.labelEn)}
                  </button>
                ))}
              </div>

              <div className="text-[11px] text-outline leading-relaxed tabular-nums">
                {pushMode === 'full' &&
                  tr(
                    'Đồng bộ toàn bộ 6 bảng học viên + 11 bảng giáo trình, 2.136 Kanji Jōyō & 214 bộ thủ (chia lô tự động).',
                    'Syncs all 6 learner tabs + 11 curriculum, 2,136 Jōyō Kanji & 214 radical tabs using automatic chunked batches.'
                  )}
                {pushMode === 'learner' &&
                  tr(
                    'Chế độ nhanh hằng ngày: chỉ cập nhật Users, Progress, Analytics, Lesson_Progress_Detail, SRS_Snapshot, Exam_And_Activity_Logs + Sync_Logs.',
                    'Fast daily sync: updates Users, Progress, Analytics, Lesson_Progress_Detail, SRS_Snapshot, Exam_And_Activity_Logs + Sync_Logs without overwriting static Kanji/curriculum.'
                  )}
                {pushMode === 'curriculum' &&
                  tr(
                    'Chỉ cập nhật 102 bài Minna, Kanji_Master_Joyo (2.141 chữ), Radicals_214, Joyo_Compounds_Bank + Sync_Logs; giữ nguyên bảng học viên.',
                    'Updates 102 Minna lessons, Kanji_Master_Joyo (2,141 entries), Radicals_214, Joyo_Compounds_Bank + Sync_Logs while keeping learner tabs untouched.'
                  )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-md bg-surface-container-low border border-dashed border-on-surface/20 text-xs text-outline">
            {tr(
              'Chưa kết nối Google Sheet nào. Bấm "Tạo Google Sheet chủ" hoặc dán URL bảng tính ở trên.',
              'No Google Sheet connected yet. Click Create Master Google Sheet or paste an existing Spreadsheet URL above.'
            )}
          </div>
        )}
      </section>

      {/* Classroom Learner_Analytics Summary */}
      <section className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-secondary" />
            <div>
              <h2 className="font-serif text-lg font-bold text-on-surface">
                {tr('Bảng điểm Tổng hợp Lớp học (Learner_Analytics)', 'Classroom Scoreboard (Learner_Analytics)')}
              </h2>
              <p className="text-xs text-outline">
                {tr(
                  'Theo dõi tiến độ 4 trụ cột, điểm thi JLPT N5, số thẻ SRS thuộc và điểm tự nhiên AI Sensei của từng học viên.',
                  'Monitor 4-pillar mastery, mock JLPT N5 exam scores, SRS retention, and AI Sensei naturalness across your class.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-on-surface/15 bg-surface-container-low p-0.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setAnalyticsSource('firestore')}
                className={`px-2.5 py-1 rounded-xs cursor-pointer ${
                  analyticsSource === 'firestore'
                    ? 'bg-surface-container-lowest text-primary font-bold'
                    : 'text-on-surface-variant'
                }`}
              >
                {tr('Firestore Trực tiếp', 'Live Firestore')}
              </button>
              <button
                type="button"
                onClick={() => setAnalyticsSource('sheets')}
                disabled={pulledSheetAnalytics.length === 0}
                className={`px-2.5 py-1 rounded-xs cursor-pointer disabled:opacity-40 ${
                  analyticsSource === 'sheets'
                    ? 'bg-surface-container-lowest text-primary font-bold'
                    : 'text-on-surface-variant'
                }`}
              >
                {tr('Bản Sheets đã kéo', 'Pulled Sheets')}
              </button>
            </div>

            {sheetConfig?.spreadsheetId && (
              <button
                type="button"
                onClick={() => void handlePullAnalyticsSnapshot()}
                disabled={!hasToken || busyAction !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-secondary cursor-pointer disabled:opacity-50"
              >
                {busyAction === 'pull-analytics' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <DownloadCloud className="w-3.5 h-3.5 text-secondary" />
                )}
                <span>{tr('Đọc tab Learner_Analytics', 'Read Learner_Analytics Tab')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/8">
            <div className="text-[10px] font-mono uppercase text-outline">
              {tr('TB bài đạt chuẩn', 'Avg Mastered Lessons')}
            </div>
            <div className="text-lg font-mono font-bold text-on-surface tabular-nums mt-0.5">
              {classTotals.avgMastered} / {AVAILABLE_LESSONS_COUNT}
            </div>
          </div>
          <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/8">
            <div className="text-[10px] font-mono uppercase text-outline">
              {tr('TB 4 trụ cột N5–N1', 'Avg 4-Pillar Score')}
            </div>
            <div className="text-lg font-mono font-bold text-primary tabular-nums mt-0.5">
              {classTotals.avg4Pillar}%
            </div>
          </div>
          <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/8">
            <div className="text-[10px] font-mono uppercase text-outline">
              {tr('TB điểm thi thử JLPT', 'Avg Best Mock Exam')}
            </div>
            <div className="text-lg font-mono font-bold text-secondary tabular-nums mt-0.5">
              {classTotals.avgMock} / 180
            </div>
          </div>
          <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/8">
            <div className="text-[10px] font-mono uppercase text-outline">
              {tr('Tổng phút học tuần', 'Class Weekly Minutes')}
            </div>
            <div className="text-lg font-mono font-bold text-tertiary tabular-nums mt-0.5">
              {classTotals.totalMinutes} {tr('phút', 'min')}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-on-surface/15 text-[10px] font-mono uppercase tracking-wider text-outline">
                <th className="py-2 pr-3">{tr('Học viên', 'Learner')}</th>
                <th className="py-2 pr-3 text-right">{tr('Bài 00 Kana', 'Lesson 00 Kana')}</th>
                <th className="py-2 pr-3 text-right">{tr('Đạt chuẩn', 'Mastered')}</th>
                <th className="py-2 pr-3 text-right">{tr('TB 4 Trụ cột', 'Avg 4-Pillar')}</th>
                <th className="py-2 pr-3 text-right">{tr('Thi JLPT', 'Best / Avg Exam')}</th>
                <th className="py-2 pr-3 text-right">{tr('SRS Thuộc / Hạn', 'SRS Mastered / Due')}</th>
                <th className="py-2 pr-3 text-right">{tr('Sensei AI', 'Sensei Avg')}</th>
                <th className="py-2 text-right">{tr('Phút tuần / Chuỗi', 'Week Min / Streak')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-on-surface/8">
              {displayedAnalytics.map((row) => (
                <tr key={row.uid} className="hover:bg-surface-container-low/60">
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-on-surface">{row.displayName}</div>
                    <div className="text-[10px] font-mono text-outline">{row.email}</div>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        row.kanaMastered ? 'text-tertiary font-semibold' : 'text-on-surface-variant'
                      }`}
                    >
                      {row.kanaMastered && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                      <span>
                        {row.kanaQuizPct}% · {row.kanaTracedCount}/92
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {row.masteredLessonsCount}/{AVAILABLE_LESSONS_COUNT} · L{String(row.activeLessonNumber).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono font-semibold text-primary tabular-nums">
                    {row.avg4PillarPct}%
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {row.bestMockScore}/180 ({row.avgExamPct}% · {row.examAttemptsCount}x)
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {row.srsMasteredCount} / {row.srsDueCount}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {row.senseiSessionsCount > 0
                      ? `${row.avgSenseiNaturalness}% (${row.senseiSessionsCount})`
                      : '—'}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums">
                    {row.weeklyMinutesTotal}{tr('ph', 'm')} · {row.streakDays}{tr('n', 'd')}
                  </td>
                </tr>
              ))}
              {displayedAnalytics.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-xs text-outline">
                    {tr('Chưa có dữ liệu thống kê học viên.', 'No learner analytics records yet.')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Registered Users & Access Control Ledger */}
      <section className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-on-surface">
              {tr('Danh sách học viên & Kiểm soát truy cập', 'Registered Learners & Access Control')}
            </h2>
            <p className="text-xs text-outline tabular-nums">
              {totalUsersCount} {tr('tài khoản', 'total accounts')} · {pendingCount}{' '}
              {tr('đang chờ duyệt', 'pending approval')} ·{' '}
              {tr(`Trang ${pageIndex + 1} (${users.length} dòng)`, `Page ${pageIndex + 1} (${users.length} rows)`)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10 text-xs">
              {(['all', 'pending', 'active', 'suspended'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPageIndex(0);
                    setCursorStack([null]);
                  }}
                  className={`px-2.5 py-1 rounded-xs capitalize font-medium cursor-pointer ${
                    statusFilter === st
                      ? 'bg-surface-container-lowest text-primary font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {st === 'all'
                    ? tr('Tất cả', 'All')
                    : st === 'pending'
                      ? tr('Chờ duyệt', 'Pending')
                      : st === 'active'
                        ? tr('Hoạt động', 'Active')
                        : tr('Tạm khóa', 'Suspended')}
                </button>
              ))}
            </div>

            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-outline absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={tr('Lọc theo tên hoặc email...', 'Filter by name or email...')}
                className="w-full pl-8 pr-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-on-surface/15 text-[10px] font-mono uppercase tracking-wider text-outline">
                <th className="py-2.5 pr-3">{tr('Học viên', 'Learner')}</th>
                <th className="py-2.5 pr-3">{tr('Vai trò', 'Role')}</th>
                <th className="py-2.5 pr-3">{tr('Trạng thái', 'Status')}</th>
                <th className="py-2.5 pr-3 text-right">{tr('Bài đã học', 'Lessons Done')}</th>
                <th className="py-2.5 pr-3 text-right">{tr('Đang học', 'Active')}</th>
                <th className="py-2.5 pr-3 text-right">{tr('SRS thuộc', 'SRS Mastered')}</th>
                <th className="py-2.5 text-right">{tr('Thao tác', 'Governance Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-on-surface/8">
              {filteredUsers.map((row) => {
                const isBootstrap =
                  row.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
                const isSelf = row.account.uid === firebaseUser?.uid;
                const statusBadge =
                  row.account.status === 'active'
                    ? 'bg-tertiary-fixed text-tertiary'
                    : row.account.status === 'pending'
                      ? 'bg-secondary-fixed text-secondary'
                      : 'bg-error-container text-on-error-container';

                return (
                  <tr key={row.account.uid} className="hover:bg-surface-container-low/60">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-on-surface">
                        {row.account.displayName}
                      </div>
                      <div className="text-[11px] font-mono text-outline">{row.email}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-xs font-mono text-[10px] font-bold uppercase ${
                          row.account.role === 'admin'
                            ? 'bg-primary-fixed text-primary'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {localizeAccountRole(row.account.role, uiLocale)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-xs font-mono text-[10px] font-bold uppercase ${statusBadge}`}
                      >
                        {localizeAccountStatus(row.account.status, uiLocale)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {row.account.completedLessonsCount} / {AVAILABLE_LESSONS_COUNT}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      L{String(row.account.activeLessonNumber).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {row.progress?.srsMasteredCount ?? 0}
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {row.account.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => void handleQuickApprove(row)}
                            disabled={busyAction !== null}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-tertiary text-on-tertiary text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{tr('Phê duyệt', 'Approve')}</span>
                          </button>
                        )}
                        {row.account.status === 'suspended' && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                type: 'user-mutation',
                                targetUid: row.account.uid,
                                email: row.email,
                                displayName: row.account.displayName,
                                updates: { status: 'active' },
                                actionLabel: tr('Kích hoạt lại quyền truy cập', 'Reactivate workspace access'),
                              })
                            }
                            className="px-2.5 py-1 rounded-xs bg-tertiary-fixed text-tertiary text-[11px] font-semibold cursor-pointer"
                          >
                            {tr('Mở lại', 'Reactivate')}
                          </button>
                        )}
                        {row.account.status === 'active' && !isBootstrap && !isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                type: 'user-mutation',
                                targetUid: row.account.uid,
                                email: row.email,
                                displayName: row.account.displayName,
                                updates: { status: 'suspended' },
                                actionLabel: tr('Tạm khóa quyền truy cập', 'Suspend workspace access'),
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs border border-error/30 text-error text-[11px] font-semibold hover:bg-error-container/30 cursor-pointer"
                          >
                            <Ban className="w-3 h-3" />
                            <span>{tr('Tạm khóa', 'Suspend')}</span>
                          </button>
                        )}
                        {!isBootstrap && !isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                type: 'user-mutation',
                                targetUid: row.account.uid,
                                email: row.email,
                                displayName: row.account.displayName,
                                updates: {
                                  role: row.account.role === 'admin' ? 'student' : 'admin',
                                },
                                actionLabel:
                                  row.account.role === 'admin'
                                    ? tr('Chuyển thành Học viên', 'Demote role to student')
                                    : tr('Nâng lên Quản trị', 'Promote role to admin'),
                              })
                            }
                            className="px-2.5 py-1 rounded-xs bg-surface-container-low border border-on-surface/15 text-[11px] font-medium text-on-surface hover:border-primary/40 cursor-pointer"
                          >
                            {row.account.role === 'admin'
                              ? tr('Đặt Học viên', 'Set Student')
                              : tr('Cấp Quản trị', 'Make Admin')}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loadingData && filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs text-outline">
                    {tr('Không có tài khoản nào khớp với bộ lọc.', 'No user accounts matched the current filter.')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Free-Tier Pagination Controls (20 rows/page) */}
        <div className="pt-3 border-t border-on-surface/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-mono text-[11px] text-outline tabular-nums">
            {tr(
              `Hiển thị tối đa 20 tài khoản/trang · Trang ${pageIndex + 1}`,
              `Showing up to 20 accounts/page · Page ${pageIndex + 1}`
            )}
          </div>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              disabled={pageIndex === 0 || loadingData}
              onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 font-mono text-[11px] font-semibold text-on-surface hover:border-primary/40 disabled:opacity-40 cursor-pointer"
            >
              {tr('← Trang trước', '← Prev')}
            </button>
            <button
              type="button"
              disabled={!hasMoreUsers || !nextCursorUid || loadingData}
              onClick={() => {
                if (!nextCursorUid) return;
                const nextIdx = pageIndex + 1;
                setCursorStack((prev) => {
                  const copy = prev.slice(0, nextIdx);
                  copy[nextIdx] = nextCursorUid;
                  return copy;
                });
                setPageIndex(nextIdx);
              }}
              className="px-3 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 font-mono text-[11px] font-semibold text-on-surface hover:border-primary/40 disabled:opacity-40 cursor-pointer"
            >
              {tr('Trang sau →', 'Next →')}
            </button>
          </div>
        </div>
      </section>

      {/* Explicit Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-on-surface/45 backdrop-blur-xs"
            onClick={() => busyAction === null && setConfirmModal(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-surface-container-lowest rounded-lg border border-on-surface/20 p-6 space-y-4 shadow-lg">
            <div className="flex items-center gap-2 text-primary font-serif text-lg font-bold">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>
                {confirmModal.type === 'create-sheet' && tr('Tạo Google Sheet chủ', 'Create Master Google Sheet')}
                {confirmModal.type === 'ensure-tabs' && tr('Thêm các tab KOTO còn thiếu', 'Add Missing KOTO Tabs to Sheet')}
                {confirmModal.type === 'push-sheets' &&
                  (confirmModal.mode === 'full'
                    ? tr(`Xác nhận đẩy ${KOTO_SHEET_TABS.length} bảng CSDL lên Sheets`, `Confirm Pushing ${KOTO_SHEET_TABS.length} Tabs to Google Sheets`)
                    : confirmModal.mode === 'learner'
                      ? tr(`Xác nhận đẩy ${LEARNER_SHEET_TABS.length + 1} bảng Học viên lên Sheets`, `Confirm Pushing ${LEARNER_SHEET_TABS.length + 1} Learner Tabs`)
                      : tr(`Xác nhận đẩy ${CURRICULUM_SHEET_TABS.length + 1} bảng Giáo trình & Kanji`, `Confirm Pushing ${CURRICULUM_SHEET_TABS.length + 1} Curriculum & Kanji Tabs`))}
                {confirmModal.type === 'pull-users' && tr('Xác nhận kéo thay đổi học viên từ Sheets', 'Confirm Pulling User Changes from Sheets')}
                {confirmModal.type === 'pull-curriculum' && tr('Xác nhận kéo Từ vựng & Bài tập từ Sheets', 'Confirm Pulling Custom Vocab & Drills')}
                {confirmModal.type === 'offline-import' && tr('Xác nhận nhập dữ liệu ngoại tuyến vào Firestore', 'Confirm Offline File Import into Firestore')}
                {confirmModal.type === 'user-mutation' && tr('Xác nhận thay đổi quyền học viên', 'Confirm Learner Access Change')}
              </span>
            </div>

            <div className="text-xs text-on-surface-variant leading-relaxed space-y-2">
              {confirmModal.type === 'create-sheet' && (
                <p>
                  {tr('Hệ thống sẽ tạo bảng tính Google mới tên', 'This will create a new Google Spreadsheet titled')}{' '}
                  <strong className="text-on-surface">{confirmModal.title}</strong>{' '}
                  {tr(`trên Google Drive của bạn với ${KOTO_SHEET_TABS.length} tab cấu trúc`, `in your Google Drive with ${KOTO_SHEET_TABS.length} structured tabs`)} ({KOTO_SHEET_TABS.join(', ')}).
                </p>
              )}
              {confirmModal.type === 'ensure-tabs' && (
                <p>
                  {tr('Bảng tính', 'The spreadsheet')} <strong className="text-on-surface">{confirmModal.spreadsheetTitle}</strong>{' '}
                  {tr('đang thiếu', 'is missing')} {confirmModal.missingTabs.length} {tr('tab KOTO bắt buộc:', 'required KOTO tabs:')}{' '}
                  <strong className="font-mono text-on-surface">{confirmModal.missingTabs.join(', ')}</strong>.{' '}
                  {tr('Thêm các tab này ngay?', 'Add these tabs now?')}
                </p>
              )}
              {confirmModal.type === 'push-sheets' && (
                <>
                  <p>
                    {tr('Thao tác này sẽ xóa sạch toàn bộ cột (A:Z) của các tab mục tiêu trong', 'This will clear (A:Z) and overwrite the target tabs in')}{' '}
                    <strong className="text-on-surface">{confirmModal.spreadsheetTitle}</strong>,{' '}
                    {tr('đẩy dữ liệu theo lô (chunked RAW) và ghi lịch sử vào', 'push data in chunked RAW batches, and append an entry to')}{' '}
                    <strong className="font-mono">Sync_Logs</strong>:
                  </p>
                  <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 font-mono text-[11px] grid grid-cols-2 gap-1.5 tabular-nums">
                    {confirmModal.mode !== 'curriculum' && (
                      <>
                        <span>Users: {confirmModal.counts.users} {tr('dòng', 'rows')}</span>
                        <span>Learner_Analytics: {confirmModal.counts.analytics} {tr('dòng', 'rows')}</span>
                        <span>Lesson_Progress_Detail: {confirmModal.counts.lessonProgress} {tr('dòng', 'rows')}</span>
                        <span>SRS_Snapshot: {confirmModal.counts.srs} {tr('thẻ', 'cards')}</span>
                        <span>Exam_And_Activity_Logs: {confirmModal.counts.activityLogs} {tr('nhật ký', 'logs')}</span>
                      </>
                    )}
                    {confirmModal.mode !== 'learner' && (
                      <>
                        <span>Curriculum_Index: {confirmModal.counts.curriculum} {tr('bài', 'lessons')}</span>
                        <span>Vocab_Bank: {confirmModal.counts.vocab} {tr('từ', 'words')}</span>
                        <span>Grammar_Bank: {confirmModal.counts.grammar} {tr('mẫu', 'patterns')}</span>
                        <span>Kanji_Bank (Minna): {confirmModal.counts.kanji} kanji</span>
                        <span>Kanji_Master_Joyo: {confirmModal.counts.kanjiMaster} kanji</span>
                        <span>Radicals_214: {confirmModal.counts.radicals214} {tr('bộ', 'radicals')}</span>
                        <span>Joyo_Compounds_Bank: {confirmModal.counts.joyoCompounds} {tr('từ ghép', 'compounds')}</span>
                        <span>Listening_Bank: {confirmModal.counts.listening} {tr('đoạn', 'clips')}</span>
                        <span>Reading_Bank: {confirmModal.counts.reading} {tr('bài', 'passages')}</span>
                        <span>Challenges_Bank: {confirmModal.counts.challenges} {tr('câu', 'prompts')}</span>
                        <span>Drills_Bank: {confirmModal.counts.drills} {tr('câu', 'drills')}</span>
                      </>
                    )}
                    <div className="col-span-2 pt-1.5 mt-1 border-t border-on-surface/10 flex flex-wrap justify-between gap-2 text-on-surface font-semibold">
                      <span>
                        {tr('Tổng dòng dữ liệu', 'Total Data Rows')}: {confirmModal.counts.totalRows.toLocaleString()}
                      </span>
                      <span>
                        {tr('Số lô API (≤2.200 dòng/lô)', 'API Batches (≤2,200 rows/batch)')}: {confirmModal.counts.estimatedChunks}
                      </span>
                    </div>
                  </div>

                  {busyAction === 'push-sheets' && pushProgress && (
                    <div className="p-3 rounded-md bg-surface-container border border-primary/25 space-y-2 tabular-nums">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="font-semibold text-primary">
                          {pushProgress.phase === 'inspecting' && tr('Đang kiểm tra bảng tính...', 'Inspecting spreadsheet...')}
                          {pushProgress.phase === 'preparing' && tr('Đang đóng gói dữ liệu...', 'Preparing payload...')}
                          {pushProgress.phase === 'clearing' && tr('Đang làm sạch các tab mục tiêu...', 'Clearing target tabs...')}
                          {pushProgress.phase === 'writing' &&
                            tr(
                              `Đang ghi lô ${pushProgress.chunkIndex}/${pushProgress.totalChunks} · ${pushProgress.currentTab}`,
                              `Writing batch ${pushProgress.chunkIndex}/${pushProgress.totalChunks} · ${pushProgress.currentTab}`
                            )}
                          {pushProgress.phase === 'logging' && tr('Đang ghi nhật ký Sync_Logs...', 'Writing Sync_Logs...')}
                          {pushProgress.phase === 'done' && tr('Hoàn tất đồng bộ!', 'Sync complete!')}
                        </span>
                        <span className="text-on-surface-variant">
                          {pushProgress.rowsWritten.toLocaleString()} / {Math.max(pushProgress.totalRows, 1).toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-xs bg-surface-container-lowest overflow-hidden border border-on-surface/10">
                        <div
                          className="h-full bg-primary transition-transform duration-150 origin-left"
                          style={{
                            transform: `scaleX(${
                              pushProgress.totalRows > 0
                                ? Math.min(1, Math.max(0.05, pushProgress.rowsWritten / pushProgress.totalRows))
                                : pushProgress.phase === 'done'
                                  ? 1
                                  : 0.12
                            })`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </>
              )}
              {confirmModal.type === 'pull-users' && (
                <>
                  <p>
                    {tr('Áp dụng', 'Apply the following')} {confirmModal.diffs.length}{' '}
                    {tr('cập nhật từ tab Users trên Google Sheets vào Firestore?', 'updates from the Google Sheets Users tab into Firestore?')}
                  </p>
                  <div className="max-h-40 overflow-y-auto p-3 rounded-md bg-surface-container-low border border-on-surface/10 space-y-1.5 font-mono text-[11px]">
                    {confirmModal.diffs.map((d) => (
                      <div key={d.uid} className="flex justify-between gap-2">
                        <span className="truncate text-on-surface">{d.email || d.uid}</span>
                        <span className="text-primary shrink-0">
                          {localizeAccountRole(d.role, uiLocale)} ·{' '}
                          {localizeAccountStatus(d.status, uiLocale)}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {confirmModal.type === 'pull-curriculum' && (
                <>
                  <p>
                    {tr(
                      'Lưu các từ vựng và bài tập tùy chỉnh từ Google Sheets (Vocab_Bank & Drills_Bank) lên Firestore để toàn bộ học viên học đồng bộ?',
                      'Save the custom vocabulary and drill overrides detected from Google Sheets into Firestore for all learners?'
                    )}
                  </p>
                  <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 font-mono text-[11px] space-y-1.5 tabular-nums">
                    <div>
                      Vocab_Bank: +{confirmModal.diff.addedVocabCount} {tr('từ mới', 'added')} · {confirmModal.diff.modifiedVocabCount} {tr('từ đã sửa', 'modified')}
                    </div>
                    <div>
                      Drills_Bank: +{confirmModal.diff.addedDrillsCount} {tr('câu mới', 'added')} · {confirmModal.diff.modifiedDrillsCount} {tr('câu đã sửa', 'modified')}
                    </div>
                    <div className="text-outline pt-1">
                      {tr(
                        `Tổng bản ghi tùy chỉnh sẽ lưu: ${confirmModal.diff.customVocab.length} từ, ${confirmModal.diff.customDrills.length} bài tập.`,
                        `Total overrides to store: ${confirmModal.diff.customVocab.length} vocab, ${confirmModal.diff.customDrills.length} drills.`
                      )}
                    </div>
                  </div>
                </>
              )}
              {confirmModal.type === 'offline-import' && (
                <>
                  <p>
                    {tr('Áp dụng thay đổi phát hiện từ tệp', 'Apply changes detected from')}{' '}
                    <strong className="font-mono text-on-surface">{confirmModal.fileName}</strong>{' '}
                    {tr('vào Firestore?', 'to Firestore?')}
                  </p>
                  <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 font-mono text-[11px] space-y-1.5 tabular-nums">
                    <div>
                      Users: {confirmModal.userDiffs.length}{' '}
                      {tr('thay đổi phân quyền/tên', 'account updates')}
                    </div>
                    {confirmModal.curriculumDiff ? (
                      <>
                        <div>
                          Vocab_Bank: +{confirmModal.curriculumDiff.addedVocabCount}{' '}
                          {tr('từ mới', 'added')} · {confirmModal.curriculumDiff.modifiedVocabCount}{' '}
                          {tr('từ đã sửa', 'modified')} ({confirmModal.curriculumDiff.customVocab.length} total)
                        </div>
                        <div>
                          Drills_Bank: +{confirmModal.curriculumDiff.addedDrillsCount}{' '}
                          {tr('câu mới', 'added')} · {confirmModal.curriculumDiff.modifiedDrillsCount}{' '}
                          {tr('câu đã sửa', 'modified')} ({confirmModal.curriculumDiff.customDrills.length} total)
                        </div>
                      </>
                    ) : (
                      <div>{tr('Giáo trình: không thay đổi.', 'Curriculum: unchanged.')}</div>
                    )}
                  </div>
                </>
              )}
              {confirmModal.type === 'user-mutation' && (
                <p>
                  {tr('Áp dụng thao tác', 'Apply action')} <strong className="text-on-surface">{confirmModal.actionLabel}</strong>{' '}
                  {tr('cho tài khoản', 'for')} <strong className="text-on-surface">{confirmModal.displayName}</strong> ({confirmModal.email})?
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface cursor-pointer disabled:opacity-50"
              >
                {tr('Hủy', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void executeConfirmedAction()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer disabled:opacity-50"
              >
                {busyAction !== null && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{tr('Xác nhận & Thực thi', 'Confirm & Execute')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
