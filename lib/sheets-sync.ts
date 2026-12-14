import {
  AdminUserRow,
  CurriculumOverridesRecord,
  CustomDrillOverride,
  CustomVocabOverride,
  LearnerAnalyticsRow,
  UserAccessStatus,
  UserRole,
} from '@/lib/koto-db-types';
import { computeKanaLesson00Metrics, isSrsCardMastered } from '@/lib/koto-srs';
import { AVAILABLE_LESSONS_COUNT, MINNA_LESSONS_META } from '@/lib/minna-index';
import { getActiveCurriculumOverrides } from '@/lib/minna/loader';
import { loadAllN5Lessons, loadBaseN5Lessons } from '@/lib/minna/n5-engine';

import { buildMergedKanjiCatalog, KANGXI_RADICALS } from '@/lib/kanji-knowledge';
import {
  getCachedJoyoCompounds,
  getJoyoVocabVersion,
  preloadAllJoyoVocabPacks,
} from '@/lib/kanji-vocab-loader';

export type SheetPushMode = 'full' | 'learner' | 'curriculum';

export const LEARNER_SHEET_TABS = [
  'Users',
  'Progress',
  'Learner_Analytics',
  'Lesson_Progress_Detail',
  'SRS_Snapshot',
  'Exam_And_Activity_Logs',
] as const;

export const CURRICULUM_SHEET_TABS = [
  'Curriculum_Index',
  'Vocab_Bank',
  'Grammar_Bank',
  'Kanji_Bank',
  'Kanji_Master_Joyo',
  'Radicals_214',
  'Joyo_Compounds_Bank',
  'Listening_Bank',
  'Reading_Bank',
  'Challenges_Bank',
  'Drills_Bank',
] as const;

export const KOTO_SHEET_TABS = [
  ...LEARNER_SHEET_TABS,
  ...CURRICULUM_SHEET_TABS,
  'Sync_Logs',
] as const;

export function getTabsForPushMode(mode: SheetPushMode): string[] {
  if (mode === 'learner') return [...LEARNER_SHEET_TABS];
  if (mode === 'curriculum') return [...CURRICULUM_SHEET_TABS];
  return [...LEARNER_SHEET_TABS, ...CURRICULUM_SHEET_TABS];
}

export interface SheetPushProgress {
  phase: 'inspecting' | 'preparing' | 'clearing' | 'writing' | 'logging' | 'done';
  mode: SheetPushMode;
  chunkIndex: number;
  totalChunks: number;
  rowsWritten: number;
  totalRows: number;
  currentTab: string;
}

export interface SheetMetadataResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheetTitles: string[];
  missingTabs: string[];
}

export interface SheetUserPullDiff {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserAccessStatus;
}

export interface SheetCurriculumPullDiff {
  customVocab: CustomVocabOverride[];
  customDrills: CustomDrillOverride[];
  addedVocabCount: number;
  modifiedVocabCount: number;
  addedDrillsCount: number;
  modifiedDrillsCount: number;
}

export interface SheetPushCounts {
  users: number;
  analytics: number;
  lessonProgress: number;
  srs: number;
  activityLogs: number;
  curriculum: number;
  vocab: number;
  grammar: number;
  kanji: number;
  kanjiMaster: number;
  radicals214: number;
  joyoCompounds: number;
  listening: number;
  reading: number;
  challenges: number;
  drills: number;
  totalRows: number;
  tabsCount: number;
  estimatedChunks: number;
}

export function extractSpreadsheetId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,128})/);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9_-]{10,128}$/.test(trimmed)) return trimmed;
  return null;
}

interface GoogleApiErrorShape {
  error?:
    | string
    | {
        message?: string;
        code?: number;
        status?: string;
        errors?: { reason?: string; message?: string }[];
      };
}

export class GoogleWorkspaceTokenError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'GoogleWorkspaceTokenError';
    this.status = status;
  }
}

export function isGoogleTokenInvalidError(err: unknown): boolean {
  if (err instanceof GoogleWorkspaceTokenError) {
    return err.status === 401;
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return msg.includes('oauth token expired') || msg.includes('invalid credentials');
}

function extractGoogleErrorMessage(data: GoogleApiErrorShape, status: number, fallback: string): string {
  if (status === 401) {
    return 'Google OAuth token expired or missing. Please click "Re-authorize Google Sheets Session" again.';
  }
  const rawMessage =
    typeof data.error === 'string' && data.error.trim()
      ? data.error
      : data.error && typeof data.error === 'object' && typeof data.error.message === 'string'
        ? data.error.message
        : fallback;
  const reasons =
    data.error && typeof data.error === 'object' && Array.isArray(data.error.errors)
      ? data.error.errors.map((e) => (e.reason || '').toLowerCase())
      : [];

  if (status === 403) {
    if (
      reasons.some((r) => r.includes('insufficientpermissions')) ||
      rawMessage.toLowerCase().includes('insufficient authentication scopes')
    ) {
      return 'Token lacks required drive.file or spreadsheets permission. Click "Re-authorize Google Sheets Session" and check all consent boxes.';
    }
    return `HTTP 403 Permission Denied: ${rawMessage}. Note: With drive.file scope, KOTO can access sheets created by KOTO or bound spreadsheets your signed-in Google account owns/has Editor access to.`;
  }
  return rawMessage;
}

function throwGoogleApiError(data: GoogleApiErrorShape, status: number, fallback: string): never {
  const msg = extractGoogleErrorMessage(data, status, fallback);
  if (status === 401) {
    throw new GoogleWorkspaceTokenError(msg, status);
  }
  throw new Error(msg);
}

async function safeReadJson<T = Record<string, unknown>>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return {
      error: `Unexpected non-JSON response (HTTP ${res.status}).`,
    } as T;
  }
}

export async function listDriveSpreadsheets(
  accessToken: string
): Promise<{ id: string; name: string; webViewLink?: string; modifiedTime?: string }[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,webViewLink,modifiedTime)');
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=20`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );
  const data = await safeReadJson<
    {
      files?: { id: string; name: string; webViewLink?: string; modifiedTime?: string }[];
    } & GoogleApiErrorShape
  >(res);
  if (!res.ok) {
    throwGoogleApiError(data, res.status, 'Failed to list Google Drive spreadsheets.');
  }
  return Array.isArray(data.files) ? data.files : [];
}

export async function inspectSpreadsheet(
  accessToken: string,
  spreadsheetId: string
): Promise<SheetMetadataResult> {
  const fields = encodeURIComponent(
    'spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title,index)'
  );
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );
  const data = await safeReadJson<
    {
      spreadsheetId?: string;
      spreadsheetUrl?: string;
      properties?: { title?: string };
      sheets?: { properties?: { title?: string } }[];
    } & GoogleApiErrorShape
  >(res);
  if (!res.ok) {
    throwGoogleApiError(data, res.status, 'Unable to inspect Google Sheet.');
  }
  const sheetTitles: string[] = Array.isArray(data.sheets)
    ? data.sheets
        .map((s: { properties?: { title?: string } }) => s.properties?.title || '')
        .filter(Boolean)
    : [];
  const missingTabs = KOTO_SHEET_TABS.filter((tab) => !sheetTitles.includes(tab));

  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    title: data.properties?.title || 'KOTO Master Spreadsheet',
    sheetTitles,
    missingTabs,
  };
}

export async function createMasterSpreadsheet(
  accessToken: string,
  title = 'KOTO — Minna Database & Learner Ledger'
): Promise<SheetMetadataResult> {
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [...KOTO_SHEET_TABS].map((tabTitle, index) => ({
        properties: { title: tabTitle, index },
      })),
    }),
  });
  const data = await safeReadJson<
    {
      spreadsheetId?: string;
      spreadsheetUrl?: string;
      properties?: { title?: string };
    } & GoogleApiErrorShape
  >(res);
  if (!res.ok) {
    throwGoogleApiError(data, res.status, 'Unable to create Google Sheet.');
  }
  const spreadsheetId = data.spreadsheetId as string;
  return {
    spreadsheetId,
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    title: data.properties?.title || title,
    sheetTitles: [...KOTO_SHEET_TABS],
    missingTabs: [],
  };
}

export async function ensureKotoTabs(
  accessToken: string,
  spreadsheetId: string,
  missingTabs: string[]
): Promise<void> {
  if (missingTabs.length === 0) return;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: missingTabs.map((t) => ({
          addSheet: { properties: { title: t } },
        })),
      }),
    }
  );
  const data = await safeReadJson<GoogleApiErrorShape>(res);
  if (!res.ok) {
    throwGoogleApiError(data, res.status, 'Unable to create missing KOTO sheet tabs.');
  }
}

export function computeLearnerAnalyticsRows(users: AdminUserRow[]): LearnerAnalyticsRow[] {
  const now = Date.now();
  return users.map((u) => {
    const p = u.progress;
    const lessonEntries = Object.entries(p?.lessonStats ?? {});
    const minnaStatsList = lessonEntries
      .filter(([key]) => key !== '0')
      .map(([, val]) => val);
    const masteredLessonsCount = minnaStatsList.filter((s) => s.mastered).length;
    const avg4PillarPct =
      minnaStatsList.length > 0
        ? Math.round(
            minnaStatsList.reduce((acc, s) => acc + (s.overallScore || 0), 0) /
              minnaStatsList.length
          )
        : 0;

    const kanaMetrics = computeKanaLesson00Metrics(p?.lessonStats?.['0']);

    const attempts = u.examAttempts ?? [];
    const bestFromAttempts =
      attempts.length > 0 ? Math.max(...attempts.map((a) => a.scaledScore || 0)) : 0;
    const bestMockScore = Math.max(p?.examBestScore ?? 0, bestFromAttempts);
    const avgExamPct =
      attempts.length > 0
        ? Math.round(
            attempts.reduce((acc, a) => acc + (a.percentage || 0), 0) / attempts.length
          )
        : 0;

    const srsCards = u.srsCards ?? [];
    const srsDueCount = srsCards.filter((c) => c.dueAt <= now).length;
    const srsMasteredCount =
      srsCards.length > 0
        ? srsCards.filter(isSrsCardMastered).length
        : (p?.srsMasteredCount ?? 0);

    const sessions = u.senseiSessions ?? [];
    const scoredSessions = sessions.filter((s) => (s.avgNaturalness ?? 0) > 0);
    const avgSenseiNaturalness =
      scoredSessions.length > 0
        ? Math.round(
            scoredSessions.reduce((acc, s) => acc + s.avgNaturalness, 0) /
              scoredSessions.length
          )
        : 0;

    const weeklyMinutesTotal = (p?.weeklyMinutes ?? []).reduce(
      (acc, m) => acc + (typeof m === 'number' ? m : 0),
      0
    );

    return {
      uid: u.account.uid,
      email: u.email,
      displayName: u.account.displayName,
      status: u.account.status,
      activeLessonNumber: p?.activeLessonNumber ?? u.account.activeLessonNumber,
      completedLessonsCount: u.account.completedLessonsCount,
      masteredLessonsCount,
      avg4PillarPct,
      kanaMastered: kanaMetrics.mastered,
      kanaQuizPct: kanaMetrics.quizPct,
      kanaTracedCount: kanaMetrics.tracedCount,
      bestMockScore,
      examAttemptsCount: attempts.length,
      avgExamPct,
      srsDueCount,
      srsMasteredCount,
      senseiSessionsCount: sessions.length,
      avgSenseiNaturalness,
      weeklyMinutesTotal,
      streakDays: p?.streakDays ?? 0,
      lastStudyDate: p?.lastStudyDate ?? '',
    };
  });
}

type SheetCell = string | number | boolean;
export type SheetValueRange = { range: string; values: SheetCell[][] };

function sanitizeCell(val: unknown): SheetCell {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (val === null || val === undefined) return '';
  const str = String(val);
  return str.length > 48_000 ? `${str.slice(0, 47_997)}...` : str;
}

function sanitizeRows(rows: unknown[][]): SheetCell[][] {
  return rows.map((row) => row.map(sanitizeCell));
}

function formatTimestampCell(ms?: number, ts?: unknown): string {
  if (typeof ms === 'number' && Number.isFinite(ms) && ms > 0) {
    return new Date(ms).toISOString();
  }
  if (ts && typeof ts === 'object') {
    const rec = ts as { toMillis?: () => number; seconds?: number };
    if (typeof rec.toMillis === 'function') {
      const m = rec.toMillis();
      if (Number.isFinite(m) && m > 0) return new Date(m).toISOString();
    }
    if (typeof rec.seconds === 'number' && Number.isFinite(rec.seconds) && rec.seconds > 0) {
      return new Date(rec.seconds * 1000).toISOString();
    }
  }
  if (typeof ts === 'string' && ts.trim()) return ts.trim();
  return '';
}

export function chunkValueRanges(
  ranges: SheetValueRange[],
  maxRowsPerBatch = 2200
): {
  chunks: SheetValueRange[][];
  totalRows: number;
} {
  const safeMax = Math.max(200, Math.round(maxRowsPerBatch));
  const chunks: SheetValueRange[][] = [];
  let currentChunk: SheetValueRange[] = [];
  let currentCount = 0;
  let totalRows = 0;

  const flush = () => {
    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentCount = 0;
    }
  };

  for (const vr of ranges) {
    const tabName = vr.range.split('!')[0] || 'Sheet';
    const rows = vr.values;
    if (!rows || rows.length === 0) continue;
    totalRows += rows.length;

    let offset = 0;
    while (offset < rows.length) {
      const remainingInBatch = safeMax - currentCount;
      if (remainingInBatch <= 0) {
        flush();
        continue;
      }
      const take = Math.min(remainingInBatch, rows.length - offset);
      const slice = rows.slice(offset, offset + take);
      currentChunk.push({
        range: `${tabName}!A${offset + 1}`,
        values: slice,
      });
      currentCount += take;
      offset += take;
      if (currentCount >= safeMax) {
        flush();
      }
    }
  }

  flush();
  return { chunks, totalRows };
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 3
): Promise<Response> {
  const backoffMs = [800, 2000, 4500];
  let lastRes: Response | null = null;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const res = await fetch(url, init);
    lastRes = res;
    if (res.status !== 429 && res.status !== 503 && res.status !== 502) {
      return res;
    }
    if (attempt === maxRetries) {
      return res;
    }
    const retryAfterSec = Number(res.headers.get('Retry-After'));
    const waitMs =
      Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.min(10_000, retryAfterSec * 1000)
        : (backoffMs[attempt] ?? 4500);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  return lastRes as Response;
}

export async function buildFullSheetPayload(
  users: AdminUserRow[],
  actorEmail: string,
  mode: SheetPushMode = 'full'
): Promise<{
  valueRanges: SheetValueRange[];
  counts: SheetPushCounts;
}> {
  const nowIso = new Date().toISOString();
  const includeLearner = mode !== 'curriculum';
  const includeCurriculum = mode !== 'learner';
  const valueRanges: SheetValueRange[] = [];

  let analyticsCount = 0;
  let lessonProgressCount = 0;
  let srsCount = 0;
  let activityLogsCount = 0;

  let curriculumCount = 0;
  let vocabCount = 0;
  let grammarCount = 0;
  let kanjiCount = 0;
  let kanjiMasterCount = 0;
  let radicals214Count = 0;
  let joyoCompoundsCount = 0;
  let listeningCount = 0;
  let readingCount = 0;
  let challengesCount = 0;
  let drillsCount = 0;

  if (includeLearner) {
    const nowMs = Date.now();
    const usersRows = sanitizeRows([
      [
        'uid',
        'email',
        'displayName',
        'role',
        'status',
        'activeLessonNumber',
        'completedLessonsCount',
        'updatedAt',
      ],
      ...users.map((u) => [
        u.account.uid,
        u.email,
        u.account.displayName,
        u.account.role,
        u.account.status,
        u.account.activeLessonNumber,
        u.account.completedLessonsCount,
        nowIso,
      ]),
    ]);

    const progressRows = sanitizeRows([
      [
        'uid',
        'email',
        'activeJlpt',
        'activeLessonNumber',
        'completedLessons',
        'srsDueCount',
        'srsReviewedCount',
        'srsMasteredCount',
        'streakDays',
        'examBestScore',
        'bookmarkedKanji',
        'weeklyMinutes',
        'updatedAt',
      ],
      ...users.map((u) => {
        const p = u.progress;
        const srsTotal = u.srsCards?.length ?? p?.srsQueue?.length ?? 0;
        const srsDue = u.srsCards
          ? u.srsCards.filter((c) => c.dueAt <= nowMs).length
          : (p?.srsQueue?.length ?? 0);
        return [
          u.account.uid,
          u.email,
          p?.activeJlpt ?? 'N5',
          p?.activeLessonNumber ?? u.account.activeLessonNumber,
          (p?.completedLessons ?? []).join(','),
          srsDue || srsTotal,
          p?.srsReviewedCount ?? 0,
          p?.srsMasteredCount ?? 0,
          p?.streakDays ?? 0,
          p?.examBestScore ?? 0,
          (p?.bookmarkedKanji ?? []).join(','),
          (p?.weeklyMinutes ?? [0, 0, 0, 0, 0, 0, 0]).join(','),
          nowIso,
        ];
      }),
    ]);

    const analyticsComputed = computeLearnerAnalyticsRows(users);
    analyticsCount = analyticsComputed.length;
    const analyticsRows = sanitizeRows([
      [
        'uid',
        'email',
        'displayName',
        'status',
        'activeLessonNumber',
        'completedLessonsCount',
        'masteredLessonsCount',
        'avg4PillarPct',
        'kanaMastered',
        'kanaQuizPct',
        'kanaTracedCount',
        'bestMockScore',
        'examAttemptsCount',
        'avgExamPct',
        'srsDueCount',
        'srsMasteredCount',
        'senseiSessionsCount',
        'avgSenseiNaturalness',
        'weeklyMinutesTotal',
        'streakDays',
        'lastStudyDate',
      ],
      ...analyticsComputed.map((a) => [
        a.uid,
        a.email,
        a.displayName,
        a.status,
        a.activeLessonNumber,
        a.completedLessonsCount,
        a.masteredLessonsCount,
        a.avg4PillarPct,
        a.kanaMastered,
        a.kanaQuizPct,
        a.kanaTracedCount,
        a.bestMockScore,
        a.examAttemptsCount,
        a.avgExamPct,
        a.srsDueCount,
        a.srsMasteredCount,
        a.senseiSessionsCount,
        a.avgSenseiNaturalness,
        a.weeklyMinutesTotal,
        a.streakDays,
        a.lastStudyDate,
      ]),
    ]);

    const lessonProgressRaw: unknown[][] = [
      [
        'uid',
        'email',
        'lessonNumber',
        'overallScore',
        'mastered',
        'coreCompletionPct',
        'coreCompleted',
        'drillsCorrect',
        'drillsTotal',
        'grammarCorrect',
        'grammarTotal',
        'listeningCorrect',
        'listeningTotal',
        'readingCorrect',
        'readingTotal',
        'kanjiPracticedCount',
        'kanjiTracedCount',
        'kanjiBlindPassedCount',
        'kanjiTotal',
        'kanjiBestScoresJson',
      ],
    ];
    for (const u of users) {
      const entries = Object.entries(u.progress?.lessonStats ?? {}).sort(
        ([a], [b]) => Number(a) - Number(b)
      );
      for (const [lessonKey, stat] of entries) {
        lessonProgressRaw.push([
          u.account.uid,
          u.email,
          Number.isFinite(Number(lessonKey)) ? Number(lessonKey) : lessonKey,
          stat.overallScore ?? 0,
          Boolean(stat.mastered),
          stat.coreCompletionPct ?? 0,
          Boolean(stat.coreCompleted),
          stat.drillsCorrect ?? 0,
          stat.drillsTotal ?? 0,
          stat.grammarCorrect ?? 0,
          stat.grammarTotal ?? 0,
          stat.listeningCorrect ?? 0,
          stat.listeningTotal ?? 0,
          stat.readingCorrect ?? 0,
          stat.readingTotal ?? 0,
          stat.kanjiPracticedChars?.length ?? 0,
          stat.kanjiTracedChars?.length ?? 0,
          stat.kanjiBlindPassedChars?.length ?? 0,
          stat.kanjiTotal ?? 0,
          stat.kanjiBestScores && Object.keys(stat.kanjiBestScores).length > 0
            ? JSON.stringify(stat.kanjiBestScores)
            : '',
        ]);
      }
    }
    const lessonProgressRows = sanitizeRows(lessonProgressRaw);
    lessonProgressCount = lessonProgressRows.length - 1;

    const srsRaw: unknown[][] = [
      [
        'uid',
        'email',
        'cardId',
        'front',
        'reading',
        'meaning',
        'jlpt',
        'kind',
        'lesson',
        'reps',
        'intervalDays',
        'easeFactor',
        'lapses',
        'dueAt',
        'context',
      ],
    ];
    for (const u of users) {
      if (u.srsCards && u.srsCards.length > 0) {
        for (const c of u.srsCards) {
          srsRaw.push([
            u.account.uid,
            u.email,
            c.id,
            c.front,
            c.reading,
            c.meaning,
            c.jlpt,
            c.kind ?? 'vocab',
            c.lesson ?? 0,
            c.reps,
            c.intervalDays,
            c.easeFactor,
            c.lapses,
            c.dueAt ? new Date(c.dueAt).toISOString() : '',
            c.context ?? '',
          ]);
        }
      } else {
        for (const c of u.progress?.srsQueue ?? []) {
          srsRaw.push([
            u.account.uid,
            u.email,
            c.id,
            c.front,
            c.reading,
            c.meaning,
            c.jlpt,
            'vocab',
            0,
            0,
            0,
            2.5,
            0,
            '',
            c.context ?? '',
          ]);
        }
      }
    }
    const srsRows = sanitizeRows(srsRaw);
    srsCount = srsRows.length - 1;

    const activityLogsRaw: unknown[][] = [
      [
        'recordType',
        'uid',
        'email',
        'recordId',
        'jlptOrLesson',
        'modeOrScenario',
        'scoreOrPct',
        'secondaryMetric',
        'durationOrTurns',
        'summary',
        'createdAt',
      ],
    ];
    for (const u of users) {
      for (const ex of u.examAttempts ?? []) {
        const topicSummary = Object.entries(ex.topicStats ?? {})
          .map(([topic, val]) => `${topic}:${val.correct}/${val.total}`)
          .join(' | ');
        activityLogsRaw.push([
          'exam',
          u.account.uid,
          u.email,
          ex.id,
          ex.jlpt,
          `${ex.mode}:${ex.scope}`,
          ex.scaledScore,
          `${ex.correctCount}/${ex.totalQuestions} (${ex.percentage}%)`,
          `${ex.durationSec}s`,
          topicSummary,
          formatTimestampCell(ex.createdAtMs, ex.createdAt),
        ]);
      }
      for (const se of u.senseiSessions ?? []) {
        activityLogsRaw.push([
          'sensei',
          u.account.uid,
          u.email,
          se.id,
          `L${se.lessonNumber}`,
          se.scenarioTitle || se.scenarioId,
          se.avgNaturalness,
          se.registerPolicy,
          `${se.turnCount} turns`,
          (se.mistakeNotes ?? []).slice(0, 3).join(' | '),
          formatTimestampCell(se.updatedAtMs, se.updatedAt || se.createdAt),
        ]);
      }
      for (const wr of u.writingSubmissions ?? []) {
        activityLogsRaw.push([
          'writing',
          u.account.uid,
          u.email,
          wr.id,
          `L${wr.lessonNumber}`,
          wr.promptTitle || wr.promptId,
          wr.naturalnessScore,
          wr.targetGrammarUsed ? 'grammar_ok' : 'grammar_missing',
          `${(wr.submissionText || '').length} chars`,
          wr.correctedJapanese || wr.keyTakeaway || wr.feedback,
          formatTimestampCell(wr.createdAtMs, wr.createdAt),
        ]);
      }
    }
    const activityLogsRows = sanitizeRows(activityLogsRaw);
    activityLogsCount = activityLogsRows.length - 1;

    valueRanges.push(
      { range: 'Users!A1', values: usersRows },
      { range: 'Progress!A1', values: progressRows },
      { range: 'Learner_Analytics!A1', values: analyticsRows },
      { range: 'Lesson_Progress_Detail!A1', values: lessonProgressRows },
      { range: 'SRS_Snapshot!A1', values: srsRows },
      { range: 'Exam_And_Activity_Logs!A1', values: activityLogsRows }
    );
  }

  if (includeCurriculum) {
    const overrides = getActiveCurriculumOverrides();
    const customVocabIds = new Set((overrides?.customVocab ?? []).map((v) => v.id));
    const customDrillIds = new Set((overrides?.customDrills ?? []).map((d) => d.id));

    const curriculumRows = sanitizeRows([
      [
        'lessonNumber',
        'jlpt',
        'unitNumber',
        'titleJp',
        'titleEn',
        'titleVi',
        'topicTag',
        'grammarSummary',
        'status',
      ],
      [
        0,
        'Pre-N5',
        0,
        'ひらがな・カタカナ',
        'Kana Alphabet & Pronunciation',
        'Bảng chữ cái & Phát âm chuẩn (Kana)',
        'Kana Foundation · Bài 00',
        'Gojūon 46 | Dakuten & Handakuten | Yōon | Sokuon & Chōonpu | 20Q Quiz',
        'available',
      ],
      ...MINNA_LESSONS_META.map((m) => [
        m.lessonNumber,
        m.jlpt,
        m.unitNumber,
        m.titleJp,
        m.titleEn,
        m.titleVi,
        m.topicTag,
        m.grammarSummary.join(' | '),
        m.status,
      ]),
    ]);
    curriculumCount = curriculumRows.length - 1;

    const vocabRaw: unknown[][] = [
      [
        'id',
        'lesson',
        'word',
        'reading',
        'romaji',
        'pos',
        'meaningEn',
        'meaningVi',
        'pitchType',
        'audioUrl',
        'source',
      ],
    ];
    const grammarRaw: unknown[][] = [
      ['id', 'lesson', 'shortLabel', 'title', 'patternFormula', 'summaryEn', 'summaryVi'],
    ];
    const kanjiRaw: unknown[][] = [
      [
        'lesson',
        'char',
        'jlpt',
        'strokes',
        'radical',
        'onyomi',
        'kunyomi',
        'meaning',
        'meaningVi',
        'mnemonic',
      ],
    ];
    const listeningRaw: unknown[][] = [
      [
        'id',
        'lesson',
        'title',
        'speaker',
        'plain',
        'romaji',
        'en',
        'vi',
        'question',
        'correctId',
        'pitchMoras',
      ],
    ];
    const readingRaw: unknown[][] = [
      [
        'lesson',
        'title',
        'titleEn',
        'titleVi',
        'sentencesCount',
        'fullJapanese',
        'questionPrompt',
        'correctId',
        'explanation',
      ],
    ];
    const challengesRaw: unknown[][] = [
      [
        'id',
        'lesson',
        'code',
        'category',
        'venue',
        'promptTitle',
        'promptDesc',
        'fullJapanese',
        'literalTranslation',
        'pitchMoras',
      ],
    ];
    const drillsRaw: unknown[][] = [
      ['id', 'lesson', 'prompt', 'en', 'optionsJson', 'correctIdx', 'explanation', 'source'],
    ];

    const [packs] = await Promise.all([loadAllN5Lessons(), preloadAllJoyoVocabPacks()]);
    for (const pack of packs) {
      for (const v of pack.vocab) {
        vocabRaw.push([
          v.id,
          v.lesson,
          v.word,
          v.reading,
          v.romaji,
          v.pos,
          v.meaningEn,
          v.meaningVi,
          v.pitchType,
          v.audioUrl ?? '',
          customVocabIds.has(v.id) ? 'custom' : 'core',
        ]);
      }
      for (const g of pack.grammar) {
        grammarRaw.push([
          g.id,
          g.lesson,
          g.shortLabel,
          g.title,
          g.patternFormula,
          g.summaryEn,
          g.summaryVi,
        ]);
      }
      for (const k of pack.kanji) {
        kanjiRaw.push([
          k.lesson,
          k.char,
          k.jlpt,
          k.strokes,
          k.radical,
          k.onyomi,
          k.kunyomi,
          k.meaning,
          k.meaningVi,
          k.mnemonic,
        ]);
      }
      for (const seg of pack.listening) {
        listeningRaw.push([
          seg.id,
          seg.lesson,
          seg.title,
          seg.speaker,
          seg.plain,
          seg.romaji,
          seg.en,
          seg.vi,
          seg.comprehension.question,
          seg.comprehension.correctId,
          seg.pitchMoras.join('|'),
        ]);
      }
      if (pack.reading) {
        readingRaw.push([
          pack.reading.lesson,
          pack.reading.title,
          pack.reading.titleEn,
          pack.reading.titleVi,
          pack.reading.sentences.length,
          pack.reading.sentences.map((s) => s.plain).join(' '),
          pack.reading.question.prompt,
          pack.reading.question.correctId,
          pack.reading.question.explanation,
        ]);
      }
      for (const ch of pack.exercises.challenges) {
        challengesRaw.push([
          ch.id,
          pack.lessonNumber,
          ch.code,
          ch.category,
          ch.venue,
          ch.promptTitle,
          ch.promptDesc,
          ch.fullJapanese,
          ch.literalTranslation,
          ch.pitchMoras.join('|'),
        ]);
      }
      for (const d of pack.exercises.drills) {
        drillsRaw.push([
          d.id,
          pack.lessonNumber,
          d.prompt,
          d.en,
          JSON.stringify(d.options),
          d.correctIdx,
          d.explanation,
          customDrillIds.has(d.id) ? 'custom' : 'core',
        ]);
      }
    }

    const masterCatalog = buildMergedKanjiCatalog(packs, getJoyoVocabVersion());
    const kanjiMasterRaw: unknown[][] = [
      [
        'char',
        'sourceTier',
        'officialJlpt',
        'lesson',
        'grade',
        'frequency',
        'strokes',
        'radicalNumber',
        'radical',
        'radicalNormalized',
        'radicalPosition',
        'hanViet',
        'meaningVi',
        'meaningEn',
        'onyomi',
        'kunyomi',
        'kyujitai',
        'mnemonicVi',
        'vocabPackId',
      ],
    ];
    const joyoCompoundsRaw: unknown[][] = [
      [
        'kanjiChar',
        'officialJlpt',
        'vocabPackId',
        'word',
        'reading',
        'romaji',
        'meaningVi',
        'meaningEn',
        'source',
      ],
    ];

    for (const entry of masterCatalog) {
      kanjiMasterRaw.push([
        entry.char,
        entry.sourceTier ?? 'curriculum',
        entry.officialJlpt,
        entry.lesson,
        entry.grade ?? '',
        entry.frequency ?? '',
        entry.strokes,
        entry.radicalNumber ?? '',
        entry.radical,
        entry.radicalNormalized,
        entry.radicalPosition ?? entry.radicalPrimaryPosition ?? '',
        entry.hanViet,
        entry.meaningVi,
        entry.meaningEn,
        entry.onyomi,
        entry.kunyomi,
        entry.kyujitai ?? '',
        entry.mnemonicVi,
        entry.vocabPackId ?? '',
      ]);

      const seenWords = new Set<string>();
      const joyoList = getCachedJoyoCompounds(entry.char);
      for (const jc of joyoList) {
        if (!jc.word || seenWords.has(jc.word)) continue;
        seenWords.add(jc.word);
        joyoCompoundsRaw.push([
          entry.char,
          entry.officialJlpt,
          entry.vocabPackId ?? '',
          jc.word,
          jc.reading,
          jc.romaji,
          jc.meaningVi,
          jc.meaningEn,
          'joyo_pack',
        ]);
      }
      for (const cc of entry.compounds) {
        if (!cc.word || seenWords.has(cc.word)) continue;
        seenWords.add(cc.word);
        joyoCompoundsRaw.push([
          entry.char,
          entry.officialJlpt,
          entry.vocabPackId ?? '',
          cc.word,
          cc.reading,
          cc.romaji,
          cc.meaningVi,
          cc.meaningEn,
          'curriculum',
        ]);
      }
    }

    const radicals214Raw: unknown[][] = [
      [
        'number',
        'key',
        'glyph',
        'strokes',
        'hanViet',
        'labelVi',
        'labelEn',
        'meaningVi',
        'meaningEn',
        'primaryPosition',
        'positions',
        'variants',
        'variantPlacementsSummary',
      ],
      ...KANGXI_RADICALS.map((r) => [
        r.number,
        r.key,
        r.glyph,
        r.strokes,
        r.hanViet,
        r.labelVi,
        r.labelEn,
        r.meaningVi,
        r.meaningEn,
        r.primaryPosition,
        r.positions.join('|'),
        r.variants.join('|'),
        (r.variantPlacements ?? [])
          .map((vp) => `${vp.form}:${vp.position} (${vp.noteVi})`)
          .join(' | '),
      ]),
    ];

    const vocabRows = sanitizeRows(vocabRaw);
    const grammarRows = sanitizeRows(grammarRaw);
    const kanjiRows = sanitizeRows(kanjiRaw);
    const kanjiMasterRows = sanitizeRows(kanjiMasterRaw);
    const radicals214Rows = sanitizeRows(radicals214Raw);
    const joyoCompoundsRows = sanitizeRows(joyoCompoundsRaw);
    const listeningRows = sanitizeRows(listeningRaw);
    const readingRows = sanitizeRows(readingRaw);
    const challengesRows = sanitizeRows(challengesRaw);
    const drillsRows = sanitizeRows(drillsRaw);

    vocabCount = vocabRows.length - 1;
    grammarCount = grammarRows.length - 1;
    kanjiCount = kanjiRows.length - 1;
    kanjiMasterCount = kanjiMasterRows.length - 1;
    radicals214Count = radicals214Rows.length - 1;
    joyoCompoundsCount = joyoCompoundsRows.length - 1;
    listeningCount = listeningRows.length - 1;
    readingCount = readingRows.length - 1;
    challengesCount = challengesRows.length - 1;
    drillsCount = drillsRows.length - 1;

    valueRanges.push(
      { range: 'Curriculum_Index!A1', values: curriculumRows },
      { range: 'Vocab_Bank!A1', values: vocabRows },
      { range: 'Grammar_Bank!A1', values: grammarRows },
      { range: 'Kanji_Bank!A1', values: kanjiRows },
      { range: 'Kanji_Master_Joyo!A1', values: kanjiMasterRows },
      { range: 'Radicals_214!A1', values: radicals214Rows },
      { range: 'Joyo_Compounds_Bank!A1', values: joyoCompoundsRows },
      { range: 'Listening_Bank!A1', values: listeningRows },
      { range: 'Reading_Bank!A1', values: readingRows },
      { range: 'Challenges_Bank!A1', values: challengesRows },
      { range: 'Drills_Bank!A1', values: drillsRows }
    );
  }

  const chunkEstimate = chunkValueRanges(valueRanges, 2200);
  const totalDataRows = valueRanges.reduce(
    (acc, vr) => acc + Math.max(0, vr.values.length - 1),
    0
  );
  const tabsCount = valueRanges.length + 1;

  const counts: SheetPushCounts = {
    users: includeLearner ? users.length : 0,
    analytics: analyticsCount,
    lessonProgress: lessonProgressCount,
    srs: srsCount,
    activityLogs: activityLogsCount,
    curriculum: curriculumCount,
    vocab: vocabCount,
    grammar: grammarCount,
    kanji: kanjiCount,
    kanjiMaster: kanjiMasterCount,
    radicals214: radicals214Count,
    joyoCompounds: joyoCompoundsCount,
    listening: listeningCount,
    reading: readingCount,
    challenges: challengesCount,
    drills: drillsCount,
    totalRows: totalDataRows,
    tabsCount,
    estimatedChunks: chunkEstimate.chunks.length,
  };

  const direction =
    mode === 'full' ? 'PUSH_FULL' : mode === 'learner' ? 'PUSH_LEARNER' : 'PUSH_CURRICULUM';

  const syncLogHeader = sanitizeRows([
    ['timestamp', 'actorEmail', 'direction', 'summary'],
    [
      nowIso,
      actorEmail,
      direction,
      `${tabsCount} Tabs (${mode.toUpperCase()}) · ${totalDataRows} rows across ${counts.estimatedChunks} batches · Users:${counts.users}, LessonStats:${counts.lessonProgress}, SRS:${counts.srs}, Activity:${counts.activityLogs}, Vocab:${counts.vocab}, KanjiMaster:${counts.kanjiMaster}, Radicals:${counts.radicals214}, JoyoCompounds:${counts.joyoCompounds}`,
    ],
  ]);

  valueRanges.push({ range: 'Sync_Logs!A1', values: syncLogHeader });

  return {
    valueRanges,
    counts,
  };
}

export async function pushAllToGoogleSheets(
  accessToken: string,
  spreadsheetId: string,
  users: AdminUserRow[],
  actorEmail: string,
  options?: {
    mode?: SheetPushMode;
    onProgress?: (progress: SheetPushProgress) => void;
  }
) {
  const mode: SheetPushMode = options?.mode ?? 'full';
  const onProgress = options?.onProgress;

  onProgress?.({
    phase: 'inspecting',
    mode,
    chunkIndex: 0,
    totalChunks: 1,
    rowsWritten: 0,
    totalRows: 0,
    currentTab: 'Inspecting Spreadsheet',
  });

  const meta = await inspectSpreadsheet(accessToken, spreadsheetId);
  if (meta.missingTabs.length > 0) {
    await ensureKotoTabs(accessToken, spreadsheetId, meta.missingTabs);
  }

  onProgress?.({
    phase: 'preparing',
    mode,
    chunkIndex: 0,
    totalChunks: 1,
    rowsWritten: 0,
    totalRows: 0,
    currentTab: 'Preparing Payload',
  });

  const { valueRanges, counts } = await buildFullSheetPayload(users, actorEmail, mode);
  const writeData = valueRanges.filter((vr) => vr.range !== 'Sync_Logs!A1');
  const { chunks, totalRows } = chunkValueRanges(writeData, 2200);
  const totalChunks = Math.max(1, chunks.length);

  onProgress?.({
    phase: 'clearing',
    mode,
    chunkIndex: 0,
    totalChunks,
    rowsWritten: 0,
    totalRows,
    currentTab: `${getTabsForPushMode(mode).length} target tabs`,
  });

  const clearRanges = getTabsForPushMode(mode).map((t) => `${t}!A:Z`);
  const encodedId = encodeURIComponent(spreadsheetId);
  const clearRes = await fetchWithRetry(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values:batchClear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ranges: clearRanges }),
    }
  );
  if (!clearRes.ok) {
    const err = await safeReadJson<GoogleApiErrorShape>(clearRes);
    throwGoogleApiError(err, clearRes.status, 'Failed to clear existing Google Sheet tabs.');
  }

  let rowsWritten = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    const currentTab = Array.from(
      new Set(chunk.map((item) => item.range.split('!')[0]))
    ).join(', ');

    onProgress?.({
      phase: 'writing',
      mode,
      chunkIndex: i + 1,
      totalChunks,
      rowsWritten,
      totalRows,
      currentTab,
    });

    const writeRes = await fetchWithRetry(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          valueInputOption: 'RAW',
          data: chunk,
        }),
      }
    );
    const writeJson = await safeReadJson<GoogleApiErrorShape>(writeRes);
    if (!writeRes.ok) {
      throwGoogleApiError(
        writeJson,
        writeRes.status,
        `Failed to push batch ${i + 1}/${totalChunks} (${currentTab}) to Google Sheets.`
      );
    }

    rowsWritten += chunk.reduce((acc, item) => acc + item.values.length, 0);
    onProgress?.({
      phase: 'writing',
      mode,
      chunkIndex: i + 1,
      totalChunks,
      rowsWritten,
      totalRows,
      currentTab,
    });
  }

  onProgress?.({
    phase: 'logging',
    mode,
    chunkIndex: totalChunks,
    totalChunks,
    rowsWritten,
    totalRows,
    currentTab: 'Sync_Logs',
  });

  const logEntry = valueRanges.find((vr) => vr.range === 'Sync_Logs!A1')?.values?.[1] ?? [
    new Date().toISOString(),
    actorEmail,
    `PUSH_${mode.toUpperCase()}`,
    `Exported ${counts.tabsCount} tabs (${counts.totalRows} data rows)`,
  ];

  const appendRes = await fetchWithRetry(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values/${encodeURIComponent(
      'Sync_Logs!A1'
    )}:append?valueInputOption=RAW`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [logEntry] }),
    }
  );
  if (!appendRes.ok) {
    const appendErr = await safeReadJson<GoogleApiErrorShape>(appendRes);
    throwGoogleApiError(appendErr, appendRes.status, 'Data pushed, but failed to append Sync_Logs.');
  }

  onProgress?.({
    phase: 'done',
    mode,
    chunkIndex: totalChunks,
    totalChunks,
    rowsWritten,
    totalRows,
    currentTab: 'Sync_Logs',
  });

  return { meta, counts, mode, chunksExecuted: chunks.length };
}

export function diffUsersFromRows(
  rows: (string | number | boolean)[][],
  currentUsers: AdminUserRow[]
): SheetUserPullDiff[] {
  if (rows.length <= 1) return [];

  const header = rows[0].map((h) => String(h).trim());
  const uidIdx = header.indexOf('uid');
  const emailIdx = header.indexOf('email');
  const nameIdx = header.indexOf('displayName');
  const roleIdx = header.indexOf('role');
  const statusIdx = header.indexOf('status');
  if (uidIdx === -1 || roleIdx === -1 || statusIdx === -1) {
    throw new Error('Users tab is missing required columns (uid, role, status).');
  }

  const currentMap = new Map(currentUsers.map((u) => [u.account.uid, u]));
  const diffs: SheetUserPullDiff[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const uid = String(row[uidIdx] ?? '').trim();
    const roleRaw = String(row[roleIdx] ?? '').trim().toLowerCase();
    const statusRaw = String(row[statusIdx] ?? '').trim().toLowerCase();
    if (!uid || !currentMap.has(uid)) continue;
    if (roleRaw !== 'admin' && roleRaw !== 'student') continue;
    if (statusRaw !== 'pending' && statusRaw !== 'active' && statusRaw !== 'suspended') continue;

    const existing = currentMap.get(uid)!;
    const displayName =
      nameIdx !== -1 && row[nameIdx]
        ? String(row[nameIdx]).trim().slice(0, 120)
        : existing.account.displayName;
    if (
      existing.account.role !== roleRaw ||
      existing.account.status !== statusRaw ||
      existing.account.displayName !== displayName
    ) {
      diffs.push({
        uid,
        email: emailIdx !== -1 ? String(row[emailIdx] ?? existing.email) : existing.email,
        displayName,
        role: roleRaw as UserRole,
        status: statusRaw as UserAccessStatus,
      });
    }
  }

  return diffs;
}

export async function pullUsersFromGoogleSheets(
  accessToken: string,
  spreadsheetId: string,
  currentUsers: AdminUserRow[]
): Promise<SheetUserPullDiff[]> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchGet?ranges=${encodeURIComponent('Users!A1:H2000')}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );
  const data = await safeReadJson<{ valueRanges?: { values?: string[][] }[] } & GoogleApiErrorShape>(
    res
  );
  if (!res.ok) {
    throwGoogleApiError(data, res.status, 'Failed to read Users tab from Google Sheets.');
  }

  const rows: string[][] = data?.valueRanges?.[0]?.values ?? [];
  return diffUsersFromRows(rows, currentUsers);
}

function parseOptionsCell(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((o) => String(o).trim()).filter(Boolean);
      }
    } catch {
      // Fallback to delimiter split
    }
  }
  return trimmed
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function diffCurriculumFromRows(
  vocabRows: (string | number | boolean)[][],
  drillRows: (string | number | boolean)[][]
): Promise<SheetCurriculumPullDiff> {
  const baseLessons = await loadBaseN5Lessons();
  const baseVocabMap = new Map<
    string,
    {
      lesson: number;
      word: string;
      reading: string;
      romaji: string;
      pos: string;
      meaningEn: string;
      meaningVi: string;
      pitchType: string;
      audioUrl: string;
    }
  >();
  const baseDrillMap = new Map<
    string,
    {
      lesson: number;
      prompt: string;
      en: string;
      options: string[];
      correctIdx: number;
      explanation: string;
    }
  >();

  for (const pack of baseLessons) {
    for (const v of pack.vocab) {
      baseVocabMap.set(v.id, {
        lesson: v.lesson,
        word: v.word,
        reading: v.reading,
        romaji: v.romaji,
        pos: v.pos,
        meaningEn: v.meaningEn,
        meaningVi: v.meaningVi,
        pitchType: v.pitchType,
        audioUrl: v.audioUrl ?? '',
      });
    }
    for (const d of pack.exercises.drills) {
      baseDrillMap.set(d.id, {
        lesson: pack.lessonNumber,
        prompt: d.prompt,
        en: d.en,
        options: d.options,
        correctIdx: d.correctIdx,
        explanation: d.explanation,
      });
    }
  }

  const customVocab: CustomVocabOverride[] = [];
  let addedVocabCount = 0;
  let modifiedVocabCount = 0;

  if (vocabRows.length > 1) {
    const vh = vocabRows[0].map((c) => String(c).trim());
    const idx = (name: string) => vh.indexOf(name);
    const idIdx = idx('id');
    const lessonIdx = idx('lesson');
    const wordIdx = idx('word');
    const readingIdx = idx('reading');
    const romajiIdx = idx('romaji');
    const posIdx = idx('pos');
    const enIdx = idx('meaningEn');
    const viIdx = idx('meaningVi');
    const pitchIdx = idx('pitchType');
    const audioIdx = idx('audioUrl');

    if (idIdx !== -1 && lessonIdx !== -1 && wordIdx !== -1) {
      for (let i = 1; i < vocabRows.length; i += 1) {
        const row = vocabRows[i];
        const id = String(row[idIdx] ?? '').trim();
        const lesson = Number(row[lessonIdx]);
        const word = String(row[wordIdx] ?? '').trim();
        if (!id || !word || !Number.isFinite(lesson) || lesson < 1 || lesson > AVAILABLE_LESSONS_COUNT) continue;

        const candidate: CustomVocabOverride = {
          id,
          lesson: Math.round(lesson),
          word,
          reading: readingIdx !== -1 ? String(row[readingIdx] ?? '').trim() : '',
          romaji: romajiIdx !== -1 ? String(row[romajiIdx] ?? '').trim() : '',
          pos: posIdx !== -1 ? String(row[posIdx] ?? 'Noun').trim() || 'Noun' : 'Noun',
          meaningEn: enIdx !== -1 ? String(row[enIdx] ?? '').trim() : '',
          meaningVi: viIdx !== -1 ? String(row[viIdx] ?? '').trim() : '',
          pitchType: pitchIdx !== -1 ? String(row[pitchIdx] ?? 'Heiban [0]').trim() || 'Heiban [0]' : 'Heiban [0]',
          audioUrl: audioIdx !== -1 ? String(row[audioIdx] ?? '').trim() : '',
        };

        const base = baseVocabMap.get(id);
        if (!base) {
          customVocab.push(candidate);
          addedVocabCount += 1;
        } else if (
          base.lesson !== candidate.lesson ||
          base.word !== candidate.word ||
          base.reading !== candidate.reading ||
          base.romaji !== candidate.romaji ||
          base.pos !== candidate.pos ||
          base.meaningEn !== candidate.meaningEn ||
          base.meaningVi !== candidate.meaningVi ||
          base.pitchType !== candidate.pitchType ||
          base.audioUrl !== (candidate.audioUrl ?? '')
        ) {
          customVocab.push(candidate);
          modifiedVocabCount += 1;
        }
      }
    }
  }

  const customDrills: CustomDrillOverride[] = [];
  let addedDrillsCount = 0;
  let modifiedDrillsCount = 0;

  if (drillRows.length > 1) {
    const dh = drillRows[0].map((c) => String(c).trim());
    const idx = (name: string) => dh.indexOf(name);
    const idIdx = idx('id');
    const lessonIdx = idx('lesson');
    const promptIdx = idx('prompt');
    const enIdx = idx('en');
    const optIdx = idx('optionsJson');
    const corrIdx = idx('correctIdx');
    const expIdx = idx('explanation');

    if (idIdx !== -1 && lessonIdx !== -1 && promptIdx !== -1 && optIdx !== -1) {
      for (let i = 1; i < drillRows.length; i += 1) {
        const row = drillRows[i];
        const id = String(row[idIdx] ?? '').trim();
        const lesson = Number(row[lessonIdx]);
        const prompt = String(row[promptIdx] ?? '').trim();
        const options = parseOptionsCell(String(row[optIdx] ?? ''));
        if (!id || !prompt || options.length < 2 || !Number.isFinite(lesson) || lesson < 1 || lesson > AVAILABLE_LESSONS_COUNT) {
          continue;
        }
        const rawCorrect = corrIdx !== -1 ? Number(row[corrIdx]) : 0;
        const correctIdx = Number.isFinite(rawCorrect)
          ? Math.max(0, Math.min(options.length - 1, Math.round(rawCorrect)))
          : 0;

        const candidate: CustomDrillOverride = {
          id,
          lesson: Math.round(lesson),
          prompt,
          en: enIdx !== -1 ? String(row[enIdx] ?? '').trim() : '',
          options,
          correctIdx,
          explanation: expIdx !== -1 ? String(row[expIdx] ?? '').trim() : '',
        };

        const base = baseDrillMap.get(id);
        if (!base) {
          customDrills.push(candidate);
          addedDrillsCount += 1;
        } else if (
          base.lesson !== candidate.lesson ||
          base.prompt !== candidate.prompt ||
          base.en !== candidate.en ||
          base.correctIdx !== candidate.correctIdx ||
          base.explanation !== candidate.explanation ||
          JSON.stringify(base.options) !== JSON.stringify(candidate.options)
        ) {
          customDrills.push(candidate);
          modifiedDrillsCount += 1;
        }
      }
    }
  }

  const limitByLevel = <T extends { lesson: number }>(items: T[]): T[] => {
    const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    const bucketFor = (lesson: number) =>
      lesson <= 25 ? 0 : lesson <= 50 ? 1 : lesson <= 74 ? 2 : lesson <= 90 ? 3 : 4;
    const out: T[] = [];
    for (const item of items) {
      const b = bucketFor(item.lesson);
      if (counts[b] >= 500) continue;
      counts[b] += 1;
      out.push(item);
    }
    return out;
  };

  return {
    customVocab: limitByLevel(customVocab),
    customDrills: limitByLevel(customDrills),
    addedVocabCount,
    modifiedVocabCount,
    addedDrillsCount,
    modifiedDrillsCount,
  };
}

export async function pullCurriculumFromGoogleSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<SheetCurriculumPullDiff> {
  const query = ['Vocab_Bank!A1:K25000', 'Drills_Bank!A1:H25000']
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&');

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchGet?${query}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );
  const data = await safeReadJson<{ valueRanges?: { values?: string[][] }[] } & GoogleApiErrorShape>(
    res
  );
  if (!res.ok) {
    throwGoogleApiError(
      data,
      res.status,
      'Failed to read Vocab_Bank / Drills_Bank from Google Sheets.'
    );
  }

  const vocabRows: string[][] = data?.valueRanges?.[0]?.values ?? [];
  const drillRows: string[][] = data?.valueRanges?.[1]?.values ?? [];
  return diffCurriculumFromRows(vocabRows, drillRows);
}

export async function pullLearnerAnalyticsFromGoogleSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<LearnerAnalyticsRow[]> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchGet?ranges=${encodeURIComponent('Learner_Analytics!A1:U2000')}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );
  const data = await safeReadJson<{ valueRanges?: { values?: string[][] }[] } & GoogleApiErrorShape>(
    res
  );
  if (!res.ok) {
    throwGoogleApiError(
      data,
      res.status,
      'Failed to read Learner_Analytics tab from Google Sheets.'
    );
  }

  const rows: string[][] = data?.valueRanges?.[0]?.values ?? [];
  if (rows.length <= 1) return [];

  const header = rows[0].map((h) => String(h).trim());
  const col = (name: string) => header.indexOf(name);
  const uidIdx = col('uid');
  if (uidIdx === -1) return [];

  const numAt = (row: string[], name: string) => {
    const i = col(name);
    if (i === -1) return 0;
    const n = Number(row[i]);
    return Number.isFinite(n) ? n : 0;
  };
  const strAt = (row: string[], name: string) => {
    const i = col(name);
    return i === -1 ? '' : String(row[i] ?? '').trim();
  };
  const boolAt = (row: string[], name: string) => {
    const raw = strAt(row, name).toLowerCase();
    return raw === 'true' || raw === '1' || raw === 'yes';
  };

  const out: LearnerAnalyticsRow[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const uid = strAt(row, 'uid');
    if (!uid) continue;
    const statusRaw = strAt(row, 'status').toLowerCase();
    const status: UserAccessStatus =
      statusRaw === 'active' || statusRaw === 'suspended' ? statusRaw : 'pending';
    out.push({
      uid,
      email: strAt(row, 'email'),
      displayName: strAt(row, 'displayName'),
      status,
      activeLessonNumber: numAt(row, 'activeLessonNumber') || 1,
      completedLessonsCount: numAt(row, 'completedLessonsCount'),
      masteredLessonsCount: numAt(row, 'masteredLessonsCount'),
      avg4PillarPct: numAt(row, 'avg4PillarPct'),
      kanaMastered: boolAt(row, 'kanaMastered'),
      kanaQuizPct: numAt(row, 'kanaQuizPct'),
      kanaTracedCount: numAt(row, 'kanaTracedCount'),
      bestMockScore: numAt(row, 'bestMockScore'),
      examAttemptsCount: numAt(row, 'examAttemptsCount'),
      avgExamPct: numAt(row, 'avgExamPct'),
      srsDueCount: numAt(row, 'srsDueCount'),
      srsMasteredCount: numAt(row, 'srsMasteredCount'),
      senseiSessionsCount: numAt(row, 'senseiSessionsCount'),
      avgSenseiNaturalness: numAt(row, 'avgSenseiNaturalness'),
      weeklyMinutesTotal: numAt(row, 'weeklyMinutesTotal'),
      streakDays: numAt(row, 'streakDays'),
      lastStudyDate: strAt(row, 'lastStudyDate'),
    });
  }
  return out;
}

/* ============================================================================
 * Zero-OAuth Offline Multi-Table Export & Import (Excel .xls XML / JSON / CSV)
 * ========================================================================== */

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateExcelSpreadsheetMl(
  valueRanges: { range: string; values: (string | number | boolean)[][] }[]
): string {
  const sheetsXml = valueRanges
    .map((vr) => {
      const sheetName = vr.range.split('!')[0].slice(0, 31) || 'Sheet';
      const rowsXml = vr.values
        .map((row, rowIdx) => {
          const styleAttr = rowIdx === 0 ? ' ss:StyleID="sHeader"' : '';
          const cellsXml = row
            .map((cell) => {
              if (typeof cell === 'number' && Number.isFinite(cell)) {
                return `<Cell${styleAttr}><Data ss:Type="Number">${cell}</Data></Cell>`;
              }
              if (typeof cell === 'boolean') {
                return `<Cell${styleAttr}><Data ss:Type="Boolean">${cell ? 1 : 0}</Data></Cell>`;
              }
              return `<Cell${styleAttr}><Data ss:Type="String">${escapeXml(String(cell ?? ''))}</Data></Cell>`;
            })
            .join('');
          return `<Row>${cellsXml}</Row>`;
        })
        .join('');
      return `<Worksheet ss:Name="${escapeXml(sheetName)}"><Table>${rowsXml}</Table></Worksheet>`;
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:o="urn:schemas-microsoft-com:office:office"',
    ' xmlns:x="urn:schemas-microsoft-com:office:excel"',
    ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
    '<Styles>',
    '<Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Center"/></Style>',
    '<Style ss:ID="sHeader"><Font ss:Bold="1" ss:Color="#1F1C18"/><Interior ss:Color="#F3ECE3" ss:Pattern="Solid"/></Style>',
    '</Styles>',
    sheetsXml,
    '</Workbook>',
  ].join('\n');
}

export interface KotoJsonBackupPayload {
  schemaVersion: number;
  mode: SheetPushMode;
  exportedAt: string;
  actorEmail: string;
  counts: SheetPushCounts;
  overrides: CurriculumOverridesRecord | null;
  tables: Record<string, (string | number | boolean)[][]>;
}

export async function buildJsonBackupPayload(
  users: AdminUserRow[],
  actorEmail: string,
  mode: SheetPushMode = 'full'
): Promise<KotoJsonBackupPayload> {
  const { valueRanges, counts } = await buildFullSheetPayload(users, actorEmail, mode);
  const tables: Record<string, (string | number | boolean)[][]> = {};
  for (const vr of valueRanges) {
    const tabName = vr.range.split('!')[0];
    tables[tabName] = vr.values;
  }
  return {
    schemaVersion: 3,
    mode,
    exportedAt: new Date().toISOString(),
    actorEmail,
    counts,
    overrides: getActiveCurriculumOverrides(),
    tables,
  };
}

function parseCsvOrTsv(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const delimiter = tabCount > commaCount ? '\t' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          currentCell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i += 1;
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else if (ch === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function parseSpreadsheetMlWorksheets(xmlText: string): Record<string, string[][]> {
  if (typeof DOMParser === 'undefined') return {};
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Invalid Excel XML (.xls) workbook file.');
  }
  const tables: Record<string, string[][]> = {};
  const worksheets = Array.from(doc.getElementsByTagNameNS('*', 'Worksheet'));
  const fallbackWorksheets =
    worksheets.length > 0 ? worksheets : Array.from(doc.getElementsByTagName('Worksheet'));

  for (const ws of fallbackWorksheets) {
    const name =
      ws.getAttribute('ss:Name') ||
      ws.getAttributeNS('urn:schemas-microsoft-com:office:spreadsheet', 'Name') ||
      ws.getAttribute('Name') ||
      '';
    if (!name) continue;
    const rows: string[][] = [];
    const rowEls = Array.from(ws.getElementsByTagName('*')).filter(
      (el) => el.localName === 'Row'
    );
    for (const rowEl of rowEls) {
      const cells: string[] = [];
      let colCursor = 0;
      const cellEls = Array.from(rowEl.children).filter((el) => el.localName === 'Cell');
      for (const cellEl of cellEls) {
        const idxAttr =
          cellEl.getAttribute('ss:Index') ||
          cellEl.getAttributeNS('urn:schemas-microsoft-com:office:spreadsheet', 'Index');
        if (idxAttr) {
          const targetIdx = Math.max(0, Number(idxAttr) - 1);
          while (colCursor < targetIdx) {
            cells.push('');
            colCursor += 1;
          }
        }
        const dataEl = Array.from(cellEl.children).find((el) => el.localName === 'Data');
        cells.push(dataEl?.textContent ?? cellEl.textContent ?? '');
        colCursor += 1;
      }
      if (cells.length > 0) rows.push(cells);
    }
    tables[name] = rows;
  }
  return tables;
}

export interface OfflineImportAnalysisResult {
  userDiffs: SheetUserPullDiff[];
  curriculumDiff: SheetCurriculumPullDiff | null;
  hasUsersTable: boolean;
  hasCurriculumTables: boolean;
}

export async function parseOfflineImportFile(
  rawText: string,
  fileName: string,
  currentUsers: AdminUserRow[]
): Promise<OfflineImportAnalysisResult> {
  const trimmed = rawText.trim();
  const lowerName = fileName.toLowerCase();

  let tables: Record<string, (string | number | boolean)[][]> = {};
  let parsedJsonOverrides: CurriculumOverridesRecord | null = null;

  if (lowerName.endsWith('.json') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as Partial<KotoJsonBackupPayload> & {
      customVocab?: CustomVocabOverride[];
      customDrills?: CustomDrillOverride[];
    };
    if (parsed.tables && typeof parsed.tables === 'object') {
      tables = parsed.tables;
    } else if (Array.isArray(parsed.customVocab) || Array.isArray(parsed.customDrills)) {
      parsedJsonOverrides = {
        id: 'n5_custom',
        customVocab: parsed.customVocab ?? [],
        customDrills: parsed.customDrills ?? [],
        updatedByUid: '',
      };
    } else {
      throw new Error('JSON file does not contain KOTO "tables" or curriculum override arrays.');
    }
    if (!parsedJsonOverrides && parsed.overrides) {
      parsedJsonOverrides = parsed.overrides;
    }
  } else if (
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.xml') ||
    trimmed.startsWith('<?xml') ||
    trimmed.includes('<Workbook')
  ) {
    tables = parseSpreadsheetMlWorksheets(trimmed);
  } else {
    const rows = parseCsvOrTsv(trimmed);
    if (rows.length <= 1) {
      throw new Error('CSV/TSV file has no data rows.');
    }
    const header = rows[0].map((c) => c.trim());
    if (header.includes('uid') && header.includes('role') && header.includes('status')) {
      tables.Users = rows;
    } else if (header.includes('word') && header.includes('lesson') && header.includes('id')) {
      tables.Vocab_Bank = rows;
    } else if (
      header.includes('prompt') &&
      header.includes('optionsJson') &&
      header.includes('id')
    ) {
      tables.Drills_Bank = rows;
    } else {
      throw new Error(
        'Unrecognized CSV/TSV headers. Expected Users, Vocab_Bank, or Drills_Bank columns.'
      );
    }
  }

  const hasUsersTable = Array.isArray(tables.Users) && tables.Users.length > 1;
  const userDiffs = hasUsersTable ? diffUsersFromRows(tables.Users, currentUsers) : [];

  const vocabRows = tables.Vocab_Bank ?? [];
  const drillRows = tables.Drills_Bank ?? [];
  const hasCurriculumTables = vocabRows.length > 1 || drillRows.length > 1;

  let curriculumDiff: SheetCurriculumPullDiff | null = null;
  if (hasCurriculumTables) {
    curriculumDiff = await diffCurriculumFromRows(vocabRows, drillRows);
  } else if (parsedJsonOverrides) {
    curriculumDiff = {
      customVocab: parsedJsonOverrides.customVocab ?? [],
      customDrills: parsedJsonOverrides.customDrills ?? [],
      addedVocabCount: parsedJsonOverrides.customVocab?.length ?? 0,
      modifiedVocabCount: 0,
      addedDrillsCount: parsedJsonOverrides.customDrills?.length ?? 0,
      modifiedDrillsCount: 0,
    };
  }

  return {
    userDiffs,
    curriculumDiff,
    hasUsersTable,
    hasCurriculumTables: hasCurriculumTables || Boolean(parsedJsonOverrides),
  };
}
