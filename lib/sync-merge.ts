'use client';

import {
  ExamAttemptRecord,
  LessonStatRecord,
  SenseiSessionRecord,
  SrsCardRecord,
  UserProgressPayload,
  WritingSubmissionRecord,
} from '@/lib/koto-db-types';
import {
  computeKanaLesson00Metrics,
  computeLessonCoreProgress,
  computeLessonMasteryBreakdown,
} from '@/lib/koto-srs';
import { AVAILABLE_LESSONS_COUNT } from '@/lib/minna-index';

const DEVICE_ID_STORAGE_KEY = 'koto_device_id_v1';

export interface SyncDeviceInfo {
  deviceId: string;
  deviceLabel: string;
}

function detectReadableDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Mac OS X|Macintosh/i.test(ua)
        ? 'macOS'
        : /Windows/i.test(ua)
          ? 'Windows'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Web';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua) && !/Edg\//i.test(ua)
      ? 'Chrome'
      : /Firefox\//i.test(ua)
        ? 'Firefox'
        : /Safari\//i.test(ua) && !/Chrome\//i.test(ua)
          ? 'Safari'
          : 'Browser';
  return `${os} · ${browser}`.slice(0, 64);
}

export function getOrCreateSyncDeviceInfo(): SyncDeviceInfo {
  const deviceLabel = detectReadableDeviceLabel();
  if (typeof window === 'undefined') {
    return { deviceId: 'dev_ssr', deviceLabel };
  }

  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_\-]{6,64}$/.test(existing)) {
      return { deviceId: existing, deviceLabel };
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)
        : Math.random().toString(36).slice(2, 12);
    const created = `dev_${Date.now().toString(36)}_${randomPart}`.slice(0, 48);
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return { deviceId: created, deviceLabel };
  } catch {
    return { deviceId: 'dev_ephemeral', deviceLabel };
  }
}

export function mergeLessonStatRecord(
  local: LessonStatRecord | undefined,
  remote: LessonStatRecord | undefined,
  preferLocalOnSameKey: boolean,
  lessonKey = ''
): LessonStatRecord | undefined {
  if (!local) return remote;
  if (!remote) return local;

  const drillAnswers = preferLocalOnSameKey
    ? { ...(remote.drillAnswers ?? {}), ...(local.drillAnswers ?? {}) }
    : { ...(local.drillAnswers ?? {}), ...(remote.drillAnswers ?? {}) };
  const grammarAnswers = preferLocalOnSameKey
    ? { ...(remote.grammarAnswers ?? {}), ...(local.grammarAnswers ?? {}) }
    : { ...(local.grammarAnswers ?? {}), ...(remote.grammarAnswers ?? {}) };
  const listeningAnswers = preferLocalOnSameKey
    ? { ...(remote.listeningAnswers ?? {}), ...(local.listeningAnswers ?? {}) }
    : { ...(local.listeningAnswers ?? {}), ...(remote.listeningAnswers ?? {}) };
  const readingAnswers = preferLocalOnSameKey
    ? { ...(remote.readingAnswers ?? {}), ...(local.readingAnswers ?? {}) }
    : { ...(local.readingAnswers ?? {}), ...(remote.readingAnswers ?? {}) };

  const readingChoice = preferLocalOnSameKey
    ? local.readingChoice || remote.readingChoice || ''
    : remote.readingChoice || local.readingChoice || '';

  const kanjiPracticedChars = Array.from(
    new Set([
      ...(local.kanjiPracticedChars ?? []),
      ...(remote.kanjiPracticedChars ?? []),
    ])
  ).slice(0, lessonKey === '0' ? 120 : 40);

  const kanjiTracedChars = Array.from(
    new Set([
      ...(local.kanjiTracedChars ?? []),
      ...(remote.kanjiTracedChars ?? []),
    ])
  ).slice(0, lessonKey === '0' ? 120 : 40);

  const kanjiBlindPassedChars = Array.from(
    new Set([
      ...(local.kanjiBlindPassedChars ?? []),
      ...(remote.kanjiBlindPassedChars ?? []),
    ])
  ).slice(0, lessonKey === '0' ? 120 : 40);

  const kanjiBestScores: Record<string, number> = {};
  for (const [k, v] of Object.entries(local.kanjiBestScores ?? {})) {
    if (typeof v === 'number') kanjiBestScores[k] = v;
  }
  for (const [k, v] of Object.entries(remote.kanjiBestScores ?? {})) {
    if (typeof v === 'number') {
      kanjiBestScores[k] = Math.max(kanjiBestScores[k] ?? 0, v);
    }
  }

  const speakingCompletedIds = Array.from(
    new Set([
      ...(local.speakingCompletedIds ?? []),
      ...(remote.speakingCompletedIds ?? []),
    ])
  ).slice(0, 40);

  const writingCompletedIds = Array.from(
    new Set([
      ...(local.writingCompletedIds ?? []),
      ...(remote.writingCompletedIds ?? []),
    ])
  ).slice(0, 20);

  const vocabCompletedIds = Array.from(
    new Set([...(local.vocabCompletedIds ?? []), ...(remote.vocabCompletedIds ?? [])])
  ).slice(0, lessonKey === '0' ? 120 : 60);

  const grammarCompletedIds = Array.from(
    new Set([
      ...(local.grammarCompletedIds ?? []),
      ...(remote.grammarCompletedIds ?? []),
    ])
  ).slice(0, 20);

  const drillCompletedIds = Array.from(
    new Set([...(local.drillCompletedIds ?? []), ...(remote.drillCompletedIds ?? [])])
  ).slice(0, 30);

  const listeningCompletedIds = Array.from(
    new Set([
      ...(local.listeningCompletedIds ?? []),
      ...(remote.listeningCompletedIds ?? []),
    ])
  ).slice(0, 20);

  const readingCompletedIds = Array.from(
    new Set([
      ...(local.readingCompletedIds ?? []),
      ...(remote.readingCompletedIds ?? []),
    ])
  ).slice(0, 20);

  const merged: LessonStatRecord = {
    drillsCorrect: Math.max(local.drillsCorrect, remote.drillsCorrect),
    drillsTotal: Math.max(local.drillsTotal, remote.drillsTotal),
    challengesSolved: Math.max(local.challengesSolved, remote.challengesSolved),
    challengesTotal: Math.max(local.challengesTotal, remote.challengesTotal),
    grammarCorrect: Math.max(local.grammarCorrect, remote.grammarCorrect),
    grammarTotal: Math.max(local.grammarTotal, remote.grammarTotal),
    listeningCorrect: Math.max(local.listeningCorrect, remote.listeningCorrect),
    listeningTotal: Math.max(local.listeningTotal, remote.listeningTotal),
    readingCorrect: Math.max(local.readingCorrect, remote.readingCorrect),
    readingTotal: Math.max(local.readingTotal, remote.readingTotal),
    overallScore: 0,
    mastered: false,
    drillAnswers,
    grammarAnswers,
    listeningAnswers,
    readingAnswers,
    readingChoice,
    vocabQueuedCount: Math.max(local.vocabQueuedCount ?? 0, remote.vocabQueuedCount ?? 0),
    vocabTotal: Math.max(local.vocabTotal ?? 0, remote.vocabTotal ?? 0),
    kanjiPracticedChars,
    kanjiTracedChars,
    kanjiBlindPassedChars,
    kanjiBestScores,
    kanjiTotal: Math.max(local.kanjiTotal ?? 0, remote.kanjiTotal ?? 0),
    speakingCompletedIds,
    speakingTotal: Math.max(local.speakingTotal ?? 0, remote.speakingTotal ?? 0),
    writingCompletedIds,
    writingTotal: Math.max(local.writingTotal ?? 0, remote.writingTotal ?? 0),
    vocabCompletedIds,
    grammarCompletedIds,
    drillCompletedIds,
    listeningCompletedIds,
    readingCompletedIds,
    coreCompletionPct: 0,
    coreCompleted: false,
  };

  if (lessonKey === '0') {
    const kanaMetrics = computeKanaLesson00Metrics(merged);
    merged.overallScore = kanaMetrics.quizPct || kanaMetrics.overallPct;
    merged.mastered = kanaMetrics.mastered;
    merged.coreCompletionPct = kanaMetrics.overallPct;
    merged.coreCompleted = kanaMetrics.mastered;
    return merged;
  }

  const breakdown = computeLessonMasteryBreakdown(merged);
  merged.overallScore = breakdown.overallScore;
  merged.mastered = breakdown.mastered;
  const coreProgress = computeLessonCoreProgress(merged);
  merged.coreCompletionPct = coreProgress.coreCompletionPct;
  merged.coreCompleted = coreProgress.coreCompleted;
  return merged;
}

/**
 * Conflict-safe CRDT / monotonic merge of two learner progress snapshots.
 * Achievements (lessons completed, kanji bookmarks, lesson mastery, best exam score,
 * streak, study minutes) merge monotonically without loss; UI preferences resolve
 * by progressUpdatedAtMs Last-Write-Wins.
 */
export function mergeProgressPayloads(
  local: Omit<UserProgressPayload, 'updatedAt'>,
  remote: Omit<UserProgressPayload, 'updatedAt'>
): Omit<UserProgressPayload, 'updatedAt'> {
  const localTs = local.progressUpdatedAtMs ?? 0;
  const remoteTs = remote.progressUpdatedAtMs ?? 0;
  const preferLocal = localTs >= remoteTs;
  const newer = preferLocal ? local : remote;
  const older = preferLocal ? remote : local;

  const completedLessons = Array.from(
    new Set([...(local.completedLessons ?? []), ...(remote.completedLessons ?? [])])
  )
    .filter((n) => typeof n === 'number' && n >= 1 && n <= AVAILABLE_LESSONS_COUNT)
    .sort((a, b) => a - b)
    .slice(0, AVAILABLE_LESSONS_COUNT);

  const bookmarkedKanji = Array.from(
    new Set([...(local.bookmarkedKanji ?? []), ...(remote.bookmarkedKanji ?? [])])
  ).slice(0, 500);

  const allLessonStatKeys = new Set([
    ...Object.keys(local.lessonStats ?? {}),
    ...Object.keys(remote.lessonStats ?? {}),
  ]);
  const lessonStats: Record<string, LessonStatRecord> = {};
  for (const key of allLessonStatKeys) {
    const mergedStat = mergeLessonStatRecord(
      local.lessonStats?.[key],
      remote.lessonStats?.[key],
      preferLocal,
      key
    );
    if (mergedStat) {
      lessonStats[key] = mergedStat;
    }
  }

  const lessonDraft = {
    ...(older.lessonDraft ?? {}),
    ...(newer.lessonDraft ?? {}),
  };

  // Weekly minutes: take max per day when in same ISO week, otherwise keep newer week
  const localWeek = local.weeklyWeekKey || '';
  const remoteWeek = remote.weeklyWeekKey || '';
  let weeklyWeekKey = newer.weeklyWeekKey || older.weeklyWeekKey || '';
  let weeklyMinutes = newer.weeklyMinutes;
  if (localWeek === remoteWeek) {
    weeklyMinutes = Array.from({ length: 7 }, (_, idx) =>
      Math.max(local.weeklyMinutes?.[idx] ?? 0, remote.weeklyMinutes?.[idx] ?? 0)
    );
  } else if (localWeek > remoteWeek) {
    weeklyWeekKey = localWeek;
    weeklyMinutes = local.weeklyMinutes;
  } else {
    weeklyWeekKey = remoteWeek;
    weeklyMinutes = remote.weeklyMinutes;
  }

  // Study streak: prefer later calendar study date; max if equal
  const localDate = local.lastStudyDate || '';
  const remoteDate = remote.lastStudyDate || '';
  const lastStudyDate = localDate >= remoteDate ? localDate : remoteDate;
  const streakDays =
    localDate === remoteDate
      ? Math.max(local.streakDays ?? 0, remote.streakDays ?? 0)
      : localDate > remoteDate
        ? local.streakDays ?? 0
        : remote.streakDays ?? 0;

  // Daily study tasks: preserve done=true from either device for matching IDs
  const doneByTaskId = new Map<string, boolean>();
  for (const t of [...(older.studyTasks ?? []), ...(newer.studyTasks ?? [])]) {
    doneByTaskId.set(t.id, Boolean(doneByTaskId.get(t.id)) || Boolean(t.done));
  }
  const studyTasks = (newer.studyTasks ?? older.studyTasks ?? []).map((t) => ({
    ...t,
    done: doneByTaskId.get(t.id) ?? t.done,
  }));

  // Placement profile: pick whichever completed later
  const localPlaceTs = local.placementProfile?.completedAtMs ?? 0;
  const remotePlaceTs = remote.placementProfile?.completedAtMs ?? 0;
  const placementProfile =
    localPlaceTs >= remotePlaceTs
      ? local.placementProfile ?? remote.placementProfile
      : remote.placementProfile ?? local.placementProfile;

  const mergedUpdatedAtMs = Math.max(localTs, remoteTs);

  return {
    ...newer,
    uid: local.uid || remote.uid,
    completedLessons,
    bookmarkedKanji,
    lessonStats,
    lessonDraft,
    studyTasks,
    weeklyWeekKey,
    weeklyMinutes,
    lastStudyDate,
    streakDays,
    srsReviewedCount: Math.max(local.srsReviewedCount ?? 0, remote.srsReviewedCount ?? 0),
    srsMasteredCount: Math.max(local.srsMasteredCount ?? 0, remote.srsMasteredCount ?? 0),
    examBestScore: Math.max(local.examBestScore ?? 0, remote.examBestScore ?? 0),
    ...(placementProfile ? { placementProfile } : {}),
    progressUpdatedAtMs: mergedUpdatedAtMs,
    lastSyncedDeviceId: newer.lastSyncedDeviceId || older.lastSyncedDeviceId,
    lastSyncedDeviceLabel: newer.lastSyncedDeviceLabel || older.lastSyncedDeviceLabel,
  };
}

/**
 * Merges two sets of SM-2 flashcards by deterministic card ID, choosing the most
 * recently reviewed card state (and higher repetition count as tie-breaker).
 */
export function mergeSrsCards(
  localCards: SrsCardRecord[],
  remoteCards: SrsCardRecord[]
): SrsCardRecord[] {
  const byId = new Map<string, SrsCardRecord>();

  const pickWinner = (a: SrsCardRecord, b: SrsCardRecord): SrsCardRecord => {
    if ((a.lastReviewedAt || 0) !== (b.lastReviewedAt || 0)) {
      return (a.lastReviewedAt || 0) > (b.lastReviewedAt || 0) ? a : b;
    }
    const workA = (a.reps || 0) + (a.lapses || 0);
    const workB = (b.reps || 0) + (b.lapses || 0);
    if (workA !== workB) return workA > workB ? a : b;
    return (a.dueAt || 0) >= (b.dueAt || 0) ? a : b;
  };

  for (const card of remoteCards) {
    byId.set(card.id, card);
  }
  for (const card of localCards) {
    const existing = byId.get(card.id);
    byId.set(card.id, existing ? pickWinner(card, existing) : card);
  }

  return Array.from(byId.values());
}

export function mergeExamAttempts(
  local: ExamAttemptRecord[],
  remote: ExamAttemptRecord[]
): ExamAttemptRecord[] {
  const map = new Map<string, ExamAttemptRecord>();
  for (const item of remote) map.set(item.id, item);
  for (const item of local) {
    const prev = map.get(item.id);
    if (!prev || (item.createdAtMs ?? 0) >= (prev.createdAtMs ?? 0)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0)
  );
}

export function mergeSenseiSessions(
  local: SenseiSessionRecord[],
  remote: SenseiSessionRecord[]
): SenseiSessionRecord[] {
  const map = new Map<string, SenseiSessionRecord>();
  for (const item of remote) map.set(item.id, item);
  for (const item of local) {
    const prev = map.get(item.id);
    if (
      !prev ||
      (item.updatedAtMs ?? 0) > (prev.updatedAtMs ?? 0) ||
      ((item.updatedAtMs ?? 0) === (prev.updatedAtMs ?? 0) &&
        item.turnCount >= prev.turnCount)
    ) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0)
  );
}

export function mergeWritingSubmissions(
  local: WritingSubmissionRecord[],
  remote: WritingSubmissionRecord[]
): WritingSubmissionRecord[] {
  const map = new Map<string, WritingSubmissionRecord>();
  for (const item of remote) map.set(item.id, item);
  for (const item of local) {
    const prev = map.get(item.id);
    if (!prev || (item.createdAtMs ?? 0) >= (prev.createdAtMs ?? 0)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0)
  );
}
