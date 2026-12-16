import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '@/lib/firebase';
import {
  AdminUserPageResult,
  AdminUserRow,
  BOOTSTRAP_ADMIN_EMAIL,
  createZeroProgressPayload,
  CURRICULUM_OVERRIDE_DOCS,
  CurriculumOverrideDocId,
  CurriculumOverridesRecord,
  CustomDrillOverride,
  CustomVocabOverride,
  ExamAttemptRecord,
  FuriganaMode,
  LessonStatRecord,
  PlacementProfile,
  SenseiSessionRecord,
  SenseiTurnRecord,
  SrsCardKind,
  SrsCardRecord,
  StudyGoalTrack,
  TtsVoiceName,
  UserAccessStatus,
  UserAccountRecord,
  UserPrivateRecord,
  UserProgressPayload,
  UserRole,
  WorkspaceSheetConfigRecord,
  WritingSubmissionRecord,
} from '@/lib/koto-db-types';
import { buildDeterministicSrsId, getIsoWeekKey } from '@/lib/koto-srs';
import { JlptLevel, SRS_REVIEW_CARDS } from '@/lib/koto-data';
import { AVAILABLE_LESSONS_COUNT, getLessonMeta } from '@/lib/minna-index';
import { PendingSyncOperation } from '@/lib/offline-db';
import { mergeProgressPayloads } from '@/lib/sync-merge';
import { resolveFirestoreAuthProvider } from '@/lib/auth-helpers';

export interface ProvisionedSessionData {
  account: UserAccountRecord;
  privateProfile: UserPrivateRecord;
  progress: Omit<UserProgressPayload, 'updatedAt'>;
}

function sanitizeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split('@')[0] || 'KOTO Learner').trim();
  return raw.slice(0, 120) || 'KOTO Learner';
}

function sanitizeEmail(user: User): string {
  return (user.email || '').trim().slice(0, 180);
}

function sanitizePhotoUrl(user: User): string {
  return (user.photoURL || '').trim().slice(0, 500);
}

function sanitizeLessonStatsMap(
  raw: unknown
): Record<string, LessonStatRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, AVAILABLE_LESSONS_COUNT);
  const out: Record<string, LessonStatRecord> = {};
  for (const [key, val] of entries) {
    if (!val || typeof val !== 'object') continue;
    const v = val as Partial<LessonStatRecord>;
    out[key.slice(0, 8)] = {
      drillsCorrect: typeof v.drillsCorrect === 'number' ? Math.max(0, v.drillsCorrect) : 0,
      drillsTotal: typeof v.drillsTotal === 'number' ? Math.max(0, v.drillsTotal) : 0,
      challengesSolved:
        typeof v.challengesSolved === 'number' ? Math.max(0, v.challengesSolved) : 0,
      challengesTotal:
        typeof v.challengesTotal === 'number' ? Math.max(0, v.challengesTotal) : 0,
      grammarCorrect:
        typeof v.grammarCorrect === 'number' ? Math.max(0, v.grammarCorrect) : 0,
      grammarTotal: typeof v.grammarTotal === 'number' ? Math.max(0, v.grammarTotal) : 0,
      listeningCorrect:
        typeof v.listeningCorrect === 'number' ? Math.max(0, v.listeningCorrect) : 0,
      listeningTotal:
        typeof v.listeningTotal === 'number' ? Math.max(0, v.listeningTotal) : 0,
      readingCorrect:
        typeof v.readingCorrect === 'number' ? Math.max(0, v.readingCorrect) : 0,
      readingTotal: typeof v.readingTotal === 'number' ? Math.max(0, v.readingTotal) : 0,
      overallScore:
        typeof v.overallScore === 'number'
          ? Math.max(0, Math.min(100, v.overallScore))
          : 0,
      mastered: Boolean(v.mastered),
      drillAnswers:
        v.drillAnswers && typeof v.drillAnswers === 'object' ? v.drillAnswers : {},
      grammarAnswers:
        v.grammarAnswers && typeof v.grammarAnswers === 'object' ? v.grammarAnswers : {},
      listeningAnswers:
        v.listeningAnswers && typeof v.listeningAnswers === 'object'
          ? v.listeningAnswers
          : {},
      readingAnswers:
        v.readingAnswers && typeof v.readingAnswers === 'object'
          ? v.readingAnswers
          : {},
      readingChoice: typeof v.readingChoice === 'string' ? v.readingChoice : '',
      vocabQueuedCount:
        typeof v.vocabQueuedCount === 'number' ? Math.max(0, v.vocabQueuedCount) : 0,
      vocabTotal: typeof v.vocabTotal === 'number' ? Math.max(0, v.vocabTotal) : 0,
      kanjiPracticedChars: Array.isArray(v.kanjiPracticedChars)
        ? v.kanjiPracticedChars.filter((c): c is string => typeof c === 'string').slice(0, 40)
        : [],
      kanjiTracedChars: Array.isArray(v.kanjiTracedChars)
        ? v.kanjiTracedChars.filter((c): c is string => typeof c === 'string').slice(0, 40)
        : [],
      kanjiBlindPassedChars: Array.isArray(v.kanjiBlindPassedChars)
        ? v.kanjiBlindPassedChars.filter((c): c is string => typeof c === 'string').slice(0, 40)
        : [],
      kanjiBestScores:
        v.kanjiBestScores && typeof v.kanjiBestScores === 'object' && !Array.isArray(v.kanjiBestScores)
          ? Object.fromEntries(
              Object.entries(v.kanjiBestScores)
                .filter(([, score]) => typeof score === 'number' && Number.isFinite(score))
                .slice(0, 40)
                .map(([k, score]) => [k.slice(0, 4), Math.max(0, Math.min(100, Math.round(score as number)))])
            )
          : {},
      kanjiTotal: typeof v.kanjiTotal === 'number' ? Math.max(0, v.kanjiTotal) : 0,
      speakingCompletedIds: Array.isArray(v.speakingCompletedIds)
        ? v.speakingCompletedIds.filter((c): c is string => typeof c === 'string').slice(0, 40)
        : [],
      speakingTotal:
        typeof v.speakingTotal === 'number' ? Math.max(0, v.speakingTotal) : 0,
      writingCompletedIds: Array.isArray(v.writingCompletedIds)
        ? v.writingCompletedIds.filter((c): c is string => typeof c === 'string').slice(0, 20)
        : [],
      writingTotal:
        typeof v.writingTotal === 'number' ? Math.max(0, v.writingTotal) : 0,
      vocabCompletedIds: Array.isArray(v.vocabCompletedIds)
        ? v.vocabCompletedIds.filter((c): c is string => typeof c === 'string').slice(0, 60)
        : [],
      grammarCompletedIds: Array.isArray(v.grammarCompletedIds)
        ? v.grammarCompletedIds.filter((c): c is string => typeof c === 'string').slice(0, 20)
        : [],
      drillCompletedIds: Array.isArray(v.drillCompletedIds)
        ? v.drillCompletedIds.filter((c): c is string => typeof c === 'string').slice(0, 30)
        : [],
      listeningCompletedIds: Array.isArray(v.listeningCompletedIds)
        ? v.listeningCompletedIds.filter((c): c is string => typeof c === 'string').slice(0, 20)
        : [],
      readingCompletedIds: Array.isArray(v.readingCompletedIds)
        ? v.readingCompletedIds.filter((c): c is string => typeof c === 'string').slice(0, 20)
        : [],
      coreCompletionPct:
        typeof v.coreCompletionPct === 'number'
          ? Math.max(0, Math.min(100, Math.round(v.coreCompletionPct)))
          : 0,
      coreCompleted: Boolean(v.coreCompleted),
    };
  }
  return out;
}

function sanitizeSrsCardForFirestore(uid: string, card: SrsCardRecord): Omit<SrsCardRecord, 'updatedAt'> {
  const validJlpt: JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
  const validKinds: SrsCardKind[] = ['vocab', 'kanji', 'grammar', 'custom'];
  return {
    id: card.id.slice(0, 128),
    uid,
    front: (card.front || '語').slice(0, 240),
    reading: (card.reading || '').slice(0, 300),
    meaning: (card.meaning || '').slice(0, 500),
    jlpt: validJlpt.includes(card.jlpt) ? card.jlpt : 'N5',
    context: (card.context || '').slice(0, 500),
    lesson: Math.max(0, Math.min(AVAILABLE_LESSONS_COUNT, Math.round(card.lesson || 0))),
    kind: validKinds.includes(card.kind) ? card.kind : 'vocab',
    reps: Math.max(0, Math.min(10000, Math.round(card.reps || 0))),
    intervalDays: Math.max(0, Math.min(36500, Math.round(card.intervalDays || 0))),
    easeFactor: Math.max(1.3, Math.min(3.0, Number(card.easeFactor || 2.5))),
    lapses: Math.max(0, Math.min(10000, Math.round(card.lapses || 0))),
    dueAt: Math.max(0, Math.round(card.dueAt || 0)),
    relearnDueAt: Math.max(0, Math.round(card.relearnDueAt || 0)),
    lastReviewedAt: Math.max(0, Math.round(card.lastReviewedAt || 0)),
  };
}

function sanitizeFuriganaMode(
  mode: unknown,
  legacyShowFurigana?: unknown
): FuriganaMode {
  if (mode === 'always' || mode === 'smart' || mode === 'off') return mode;
  return legacyShowFurigana === false ? 'off' : 'always';
}

function sanitizeStudyGoal(goal: unknown): StudyGoalTrack {
  return goal === 'conversation' ? 'conversation' : 'jlpt';
}

function sanitizePlacementProfile(raw: unknown): PlacementProfile | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const v = raw as Record<string, unknown>;
  const validJlpt: JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
  if (!validJlpt.includes(v.level as JlptLevel)) return undefined;
  const out: PlacementProfile = {
    level: v.level as JlptLevel,
    recommendedLesson: Math.max(
      1,
      Math.min(
        AVAILABLE_LESSONS_COUNT,
        Math.round(typeof v.recommendedLesson === 'number' ? v.recommendedLesson : 1)
      )
    ),
    scorePct: Math.max(
      0,
      Math.min(100, Math.round(typeof v.scorePct === 'number' ? v.scorePct : 0))
    ),
    answeredCount: Math.max(
      0,
      Math.min(100, Math.round(typeof v.answeredCount === 'number' ? v.answeredCount : 0))
    ),
    completedAtMs: Math.max(
      0,
      Math.round(typeof v.completedAtMs === 'number' ? v.completedAtMs : Date.now())
    ),
  };
  if (typeof v.n5Pct === 'number') {
    out.n5Pct = Math.max(0, Math.min(100, Math.round(v.n5Pct)));
  }
  if (typeof v.n4Pct === 'number') {
    out.n4Pct = Math.max(0, Math.min(100, Math.round(v.n4Pct)));
  }
  if (typeof v.n3Pct === 'number') {
    out.n3Pct = Math.max(0, Math.min(100, Math.round(v.n3Pct)));
  }
  if (typeof v.n2Pct === 'number') {
    out.n2Pct = Math.max(0, Math.min(100, Math.round(v.n2Pct)));
  }
  if (typeof v.n1Pct === 'number') {
    out.n1Pct = Math.max(0, Math.min(100, Math.round(v.n1Pct)));
  }
  return out;
}

const VALID_TTS_VOICES: TtsVoiceName[] = [
  'Kore',
  'Aoede',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
];

function sanitizePreferredVoice(voice: unknown): TtsVoiceName {
  return VALID_TTS_VOICES.includes(voice as TtsVoiceName)
    ? (voice as TtsVoiceName)
    : 'Kore';
}

function sanitizeUpdatedAtMs(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Math.round(val)
    : 0;
}

function sanitizeDeviceId(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const cleaned = val.trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
  return cleaned.length >= 1 ? cleaned : undefined;
}

function sanitizeDeviceLabel(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const cleaned = val.trim().slice(0, 64);
  return cleaned.length >= 1 ? cleaned : undefined;
}

function normalizeProgressSnapshot(
  uid: string,
  raw: Partial<UserProgressPayload>
): Omit<UserProgressPayload, 'updatedAt'> {
  const currentWeekKey = getIsoWeekKey();
  const zero = createZeroProgressPayload(uid, currentWeekKey);
  const sameIsoWeek = raw.weeklyWeekKey === currentWeekKey;
  const placement = sanitizePlacementProfile(raw.placementProfile);
  const deviceId = sanitizeDeviceId(raw.lastSyncedDeviceId);
  const deviceLabel = sanitizeDeviceLabel(raw.lastSyncedDeviceLabel);

  const trimmedDraft: Record<string, (string | null)[]> = {};
  if (raw.lessonDraft && typeof raw.lessonDraft === 'object') {
    for (const [k, val] of Object.entries(raw.lessonDraft).slice(0, 120)) {
      if (Array.isArray(val)) trimmedDraft[k.slice(0, 64)] = val;
    }
  }

  return {
    ...zero,
    ...raw,
    uid,
    weeklyWeekKey: currentWeekKey,
    weeklyMinutes:
      sameIsoWeek && Array.isArray(raw.weeklyMinutes) && raw.weeklyMinutes.length === 7
        ? raw.weeklyMinutes.map((m) =>
            typeof m === 'number' && Number.isFinite(m)
              ? Math.max(0, Math.min(1440, Math.round(m)))
              : 0
          )
        : [0, 0, 0, 0, 0, 0, 0],
    completedLessons: Array.isArray(raw.completedLessons) ? raw.completedLessons : [],
    srsQueue: Array.isArray(raw.srsQueue) ? raw.srsQueue.slice(0, 50) : [],
    studyTasks:
      Array.isArray(raw.studyTasks) && raw.studyTasks.length > 0
        ? raw.studyTasks
        : zero.studyTasks,
    bookmarkedKanji: Array.isArray(raw.bookmarkedKanji) ? raw.bookmarkedKanji : [],
    lessonDraft: trimmedDraft,
    lessonStats: sanitizeLessonStatsMap(raw.lessonStats),
    furiganaMode: sanitizeFuriganaMode(raw.furiganaMode, raw.showFurigana),
    studyGoal: sanitizeStudyGoal(raw.studyGoal),
    ...(placement ? { placementProfile: placement } : {}),
    preferredVoice: sanitizePreferredVoice(raw.preferredVoice),
    progressUpdatedAtMs: sanitizeUpdatedAtMs(raw.progressUpdatedAtMs),
    ...(deviceId ? { lastSyncedDeviceId: deviceId } : {}),
    ...(deviceLabel ? { lastSyncedDeviceLabel: deviceLabel } : {}),
    uiLocale: raw.uiLocale === 'en' ? 'en' : 'vi',
  };
}

export async function ensureUserProvisioned(user: User): Promise<ProvisionedSessionData> {
  await testFirestoreConnection();

  const uid = user.uid;
  const email = sanitizeEmail(user);
  const authProvider = resolveFirestoreAuthProvider(
    user.providerData.map((p) => p.providerId)
  );
  const displayName = sanitizeDisplayName(user);
  const photoURL = sanitizePhotoUrl(user);
  const isBootstrapAdmin =
    Boolean(email) &&
    user.emailVerified &&
    email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
  const currentWeekKey = getIsoWeekKey();

  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  const progressRef = doc(db, 'users', uid, 'progress', 'main');

  let accountSnap;
  try {
    accountSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  const privateProfile: UserPrivateRecord = {
    uid,
    email,
    authProvider,
    photoURL,
  };

  let account: UserAccountRecord;
  let isFirstProvision = false;

  if (!accountSnap.exists()) {
    isFirstProvision = true;
    const newAccount: UserAccountRecord = {
      uid,
      displayName,
      role: isBootstrapAdmin ? 'admin' : 'student',
      status: isBootstrapAdmin ? 'active' : 'pending',
      activeLessonNumber: 1,
      completedLessonsCount: 0,
    };
    try {
      await setDoc(userRef, {
        ...newAccount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
    }
    account = newAccount;
  } else {
    const existing = accountSnap.data() as UserAccountRecord;
    account = {
      uid: existing.uid || uid,
      displayName: existing.displayName || displayName,
      role: existing.role || (isBootstrapAdmin ? 'admin' : 'student'),
      status: existing.status || (isBootstrapAdmin ? 'active' : 'pending'),
      activeLessonNumber:
        typeof existing.activeLessonNumber === 'number' ? existing.activeLessonNumber : 1,
      completedLessonsCount:
        typeof existing.completedLessonsCount === 'number' ? existing.completedLessonsCount : 0,
      createdAt: existing.createdAt,
      updatedAt: existing.updatedAt,
      lastLoginAt: existing.lastLoginAt,
    };

    const lastLoginTs = existing.lastLoginAt as { toMillis?: () => number } | undefined;
    const lastLoginMs =
      lastLoginTs && typeof lastLoginTs.toMillis === 'function' ? lastLoginTs.toMillis() : 0;
    const loginStale = Date.now() - lastLoginMs > 12 * 60 * 60 * 1000;
    const displayNameChanged = account.displayName !== displayName;

    // Free-tier optimization: never issue redundant writes on every reload or for suspended accounts
    if (account.status !== 'suspended' && (displayNameChanged || loginStale)) {
      try {
        await updateDoc(userRef, {
          displayName,
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        account.displayName = displayName;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }
  }

  // First-time signup creates private/info + zero progress/main (allowed for pending/bootstrap owner)
  if (isFirstProvision) {
    try {
      await setDoc(privateRef, {
        ...privateProfile,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/private/info`);
    }

    const zeroProgress = createZeroProgressPayload(uid, currentWeekKey);
    try {
      await setDoc(progressRef, {
        ...zeroProgress,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/progress/main`);
    }

    return { account, privateProfile, progress: zeroProgress };
  }

  // Suspended or pending returning users: skip subcollection reads (0 wasted reads & 0 PERMISSION_DENIED)
  if (account.status !== 'active') {
    return {
      account,
      privateProfile,
      progress: createZeroProgressPayload(uid, currentWeekKey),
    };
  }

  // Active user: inspect private/info & only write if PII fields changed
  let privateSnap;
  try {
    privateSnap = await getDoc(privateRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`);
  }

  if (!privateSnap.exists()) {
    try {
      await setDoc(privateRef, {
        ...privateProfile,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/private/info`);
    }
  } else {
    const existingPriv = privateSnap.data() as Partial<UserPrivateRecord>;
    if (
      existingPriv.email !== email ||
      existingPriv.authProvider !== authProvider ||
      existingPriv.photoURL !== photoURL
    ) {
      try {
        await updateDoc(privateRef, {
          email,
          authProvider,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/info`);
      }
    }
  }

  let progressSnap;
  try {
    progressSnap = await getDoc(progressRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}/progress/main`);
  }

  let progress: Omit<UserProgressPayload, 'updatedAt'>;
  if (!progressSnap.exists()) {
    progress = createZeroProgressPayload(uid, currentWeekKey);
    try {
      await setDoc(progressRef, {
        ...progress,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/progress/main`);
    }
  } else {
    const raw = progressSnap.data() as Partial<UserProgressPayload>;
    progress = normalizeProgressSnapshot(uid, raw);
  }

  return { account, privateProfile, progress };
}

export async function refreshUserAccount(uid: string): Promise<UserAccountRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserAccountRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }
}

export async function saveUserProgressToFirestore(
  uid: string,
  progress: Omit<UserProgressPayload, 'updatedAt'>,
  displayName: string,
  skipUserSummaryUpdate = false
): Promise<void> {
  const progressRef = doc(db, 'users', uid, 'progress', 'main');
  const userRef = doc(db, 'users', uid);

  const currentWeekKey = getIsoWeekKey();
  const isSameWeek = progress.weeklyWeekKey === currentWeekKey;
  const sanitizedWeekly =
    isSameWeek && Array.isArray(progress.weeklyMinutes) && progress.weeklyMinutes.length === 7
      ? progress.weeklyMinutes.map((m) =>
          typeof m === 'number' && Number.isFinite(m)
            ? Math.max(0, Math.min(1440, Math.round(m)))
            : 0
        )
      : [0, 0, 0, 0, 0, 0, 0];

  const normalizedFuriganaMode = sanitizeFuriganaMode(
    progress.furiganaMode,
    progress.showFurigana
  );
  const sanitizedPlacement = sanitizePlacementProfile(progress.placementProfile);
  const sanitizedDeviceId = sanitizeDeviceId(progress.lastSyncedDeviceId);
  const sanitizedDeviceLabel = sanitizeDeviceLabel(progress.lastSyncedDeviceLabel);

  const trimmedDraft: Record<string, (string | null)[]> = {};
  if (progress.lessonDraft && typeof progress.lessonDraft === 'object') {
    for (const [k, val] of Object.entries(progress.lessonDraft).slice(0, 120)) {
      if (Array.isArray(val)) trimmedDraft[k.slice(0, 64)] = val;
    }
  }

  const payload: Omit<UserProgressPayload, 'updatedAt'> = {
    uid,
    activeJlpt: progress.activeJlpt,
    activeLessonNumber: Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, progress.activeLessonNumber)),
    completedLessons: progress.completedLessons.slice(0, AVAILABLE_LESSONS_COUNT),
    srsQueue: progress.srsQueue.slice(0, 50),
    srsReviewedCount: Math.max(0, Math.min(100000, progress.srsReviewedCount)),
    srsMasteredCount: Math.max(0, Math.min(100000, progress.srsMasteredCount)),
    studyTasks: progress.studyTasks.slice(0, 20),
    bookmarkedKanji: progress.bookmarkedKanji.slice(0, 500),
    lessonDraft: trimmedDraft,
    lessonStats: sanitizeLessonStatsMap(progress.lessonStats),
    weeklyMinutes: sanitizedWeekly,
    weeklyWeekKey: currentWeekKey,
    streakDays: Math.max(0, Math.min(36500, progress.streakDays)),
    lastStudyDate: (progress.lastStudyDate || '').slice(0, 32),
    examBestScore: Math.max(0, Math.min(180, progress.examBestScore)),
    showFurigana: normalizedFuriganaMode !== 'off',
    furiganaMode: normalizedFuriganaMode,
    studyGoal: sanitizeStudyGoal(progress.studyGoal),
    ...(sanitizedPlacement ? { placementProfile: sanitizedPlacement } : {}),
    showRomaji: Boolean(progress.showRomaji),
    audioEnabled: Boolean(progress.audioEnabled),
    speechRate: Math.max(0.5, Math.min(2.0, progress.speechRate)),
    preferredVoice: sanitizePreferredVoice(progress.preferredVoice),
    progressUpdatedAtMs: sanitizeUpdatedAtMs(progress.progressUpdatedAtMs || Date.now()),
    ...(sanitizedDeviceId ? { lastSyncedDeviceId: sanitizedDeviceId } : {}),
    ...(sanitizedDeviceLabel ? { lastSyncedDeviceLabel: sanitizedDeviceLabel } : {}),
    uiLocale: progress.uiLocale === 'en' ? 'en' : 'vi',
  };

  try {
    await updateDoc(progressRef, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/progress/main`);
  }

  if (!skipUserSummaryUpdate) {
    try {
      await updateDoc(userRef, {
        displayName: (displayName || 'KOTO Learner').slice(0, 120),
        activeLessonNumber: payload.activeLessonNumber,
        completedLessonsCount: payload.completedLessons.length,
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  }
}

export function subscribeToUserProgress(
  uid: string,
  onRemoteProgress: (remote: Omit<UserProgressPayload, 'updatedAt'>) => void
): () => void {
  const path = `users/${uid}/progress/main`;
  const progressRef = doc(db, 'users', uid, 'progress', 'main');
  return onSnapshot(
    progressRef,
    (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      const normalized = normalizeProgressSnapshot(
        uid,
        snap.data() as Partial<UserProgressPayload>
      );
      onRemoteProgress(normalized);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

/**
 * Flushes offline queued operations using Firestore writeBatch (chunked safely <= 250 writes)
 * and performs conflict-safe merge-before-write for queued progress documents so an older
 * offline queue never overwrites newer progress created on another device.
 */
export async function batchSyncPendingOpsToFirestore(
  uid: string,
  ops: PendingSyncOperation[],
  fallbackDisplayName: string
): Promise<{
  completedKeys: string[];
  mergedProgress?: Omit<UserProgressPayload, 'updatedAt'>;
}> {
  if (ops.length === 0) return { completedKeys: [] };

  const completedKeys: string[] = [];
  let mergedProgress: Omit<UserProgressPayload, 'updatedAt'> | undefined;

  // 1. Handle queued progress operations via latest queued snapshot merged with cloud
  const progressOps = ops.filter((op) => op.kind === 'progress');
  if (progressOps.length > 0) {
    const latestProgressOp = progressOps[progressOps.length - 1];
    try {
      const progressRef = doc(db, 'users', uid, 'progress', 'main');
      const cloudSnap = await getDoc(progressRef);
      const queuedPayload = latestProgressOp.payload as Omit<UserProgressPayload, 'updatedAt'>;
      const finalPayload = cloudSnap.exists()
        ? mergeProgressPayloads(
            queuedPayload,
            normalizeProgressSnapshot(uid, cloudSnap.data() as Partial<UserProgressPayload>)
          )
        : queuedPayload;

      await saveUserProgressToFirestore(
        uid,
        finalPayload,
        latestProgressOp.displayName || fallbackDisplayName
      );
      mergedProgress = finalPayload;
      for (const op of progressOps) {
        completedKeys.push(op.key);
      }
    } catch (err) {
      console.error('Merge-before-write progress flush error:', err);
    }
  }

  // 2. Batch-commit SRS cards, exam attempts, writing submissions, and deletes
  const batchableOps = ops.filter(
    (op) =>
      op.kind === 'srsCard' ||
      op.kind === 'examAttempt' ||
      op.kind === 'writingSubmission' ||
      op.kind === 'deleteSenseiSession' ||
      op.kind === 'deleteWritingSubmission'
  );

  for (let i = 0; i < batchableOps.length; i += 250) {
    const chunk = batchableOps.slice(i, i + 250);
    const batch = writeBatch(db);

    for (const op of chunk) {
      if (op.kind === 'srsCard') {
        const safe = sanitizeSrsCardForFirestore(uid, op.payload as SrsCardRecord);
        batch.set(doc(db, 'users', uid, 'srsCards', safe.id), {
          ...safe,
          updatedAt: serverTimestamp(),
        });
      } else if (op.kind === 'examAttempt') {
        const attempt = op.payload as Omit<ExamAttemptRecord, 'createdAt' | 'createdAtMs'>;
        const safeId = attempt.id.slice(0, 128);
        batch.set(doc(db, 'users', uid, 'examAttempts', safeId), {
          id: safeId,
          uid,
          jlpt: attempt.jlpt,
          mode: attempt.mode,
          scope: attempt.scope,
          correctCount: Math.max(0, Math.min(200, Math.round(attempt.correctCount))),
          totalQuestions: Math.max(1, Math.min(200, Math.round(attempt.totalQuestions))),
          percentage: Math.max(0, Math.min(100, Math.round(attempt.percentage))),
          scaledScore: Math.max(0, Math.min(180, Math.round(attempt.scaledScore))),
          durationSec: Math.max(0, Math.min(14400, Math.round(attempt.durationSec))),
          topicStats: attempt.topicStats ?? {},
          missedQuestionIds: (attempt.missedQuestionIds ?? []).slice(0, 100),
          createdAt: serverTimestamp(),
        });
      } else if (op.kind === 'writingSubmission') {
        const sub = op.payload as Omit<WritingSubmissionRecord, 'createdAt' | 'createdAtMs'>;
        const safeId = sub.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
        batch.set(doc(db, 'users', uid, 'writingSubmissions', safeId), {
          id: safeId,
          uid,
          lessonNumber: Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, Math.round(sub.lessonNumber || 1))),
          promptId: String(sub.promptId || 'prompt').slice(0, 64),
          promptTitle: String(sub.promptTitle || 'Composition').slice(0, 180),
          submissionText: String(sub.submissionText || '').slice(0, 2000),
          correctedJapanese: String(sub.correctedJapanese || '').slice(0, 2000),
          romaji: String(sub.romaji || '').slice(0, 2000),
          naturalnessScore: Math.max(0, Math.min(100, Math.round(sub.naturalnessScore || 0))),
          targetGrammarUsed: Boolean(sub.targetGrammarUsed),
          grammarCheckNote: String(sub.grammarCheckNote || '').slice(0, 1000),
          feedback: String(sub.feedback || '').slice(0, 2000),
          keyTakeaway: String(sub.keyTakeaway || '').slice(0, 600),
          uiLocale: sub.uiLocale === 'en' ? 'en' : 'vi',
          createdAt: serverTimestamp(),
        });
      } else if (op.kind === 'deleteSenseiSession') {
        const safeId = op.entityId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
        batch.delete(doc(db, 'users', uid, 'senseiSessions', safeId));
      } else if (op.kind === 'deleteWritingSubmission') {
        const safeId = op.entityId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
        batch.delete(doc(db, 'users', uid, 'writingSubmissions', safeId));
      }
    }

    try {
      await batch.commit();
      for (const op of chunk) {
        completedKeys.push(op.key);
      }
    } catch (err) {
      console.error('Batch offline op commit failed, falling back per op:', err);
      for (const op of chunk) {
        try {
          if (op.kind === 'srsCard') {
            await upsertUserSrsCard(uid, op.payload as SrsCardRecord);
          } else if (op.kind === 'examAttempt') {
            await saveUserExamAttempt(
              uid,
              op.payload as Omit<ExamAttemptRecord, 'createdAt' | 'createdAtMs'>
            );
          } else if (op.kind === 'writingSubmission') {
            await saveUserWritingSubmission(
              uid,
              op.payload as Omit<WritingSubmissionRecord, 'createdAt' | 'createdAtMs'>
            );
          } else if (op.kind === 'deleteSenseiSession') {
            await deleteUserSenseiSession(uid, op.entityId);
          } else if (op.kind === 'deleteWritingSubmission') {
            await deleteUserWritingSubmission(uid, op.entityId);
          }
          completedKeys.push(op.key);
        } catch (innerErr) {
          // Idempotent guard: immutable docs (examAttempt/writingSubmission) fail on duplicate setDoc;
          // if the doc already exists on Firestore, clear it from the offline queue safely.
          if (op.kind === 'examAttempt' || op.kind === 'writingSubmission') {
            const subcol =
              op.kind === 'examAttempt' ? 'examAttempts' : 'writingSubmissions';
            const rawId =
              op.kind === 'examAttempt'
                ? (op.payload as { id?: string }).id || op.entityId
                : (op.payload as { id?: string }).id || op.entityId;
            const safeId = String(rawId || op.entityId)
              .replace(/[^a-zA-Z0-9_-]/g, '_')
              .slice(0, 128);
            try {
              const existingSnap = await getDoc(doc(db, 'users', uid, subcol, safeId));
              if (existingSnap.exists()) {
                completedKeys.push(op.key);
                continue;
              }
            } catch {
              // Ignore probe errors
            }
          }
          console.error('Fallback single op failed:', innerErr);
        }
      }
    }
  }

  // 3. Handle senseiSession updates individually to respect createdAt immutability rule
  const senseiOps = ops.filter((op) => op.kind === 'senseiSession');
  for (const op of senseiOps) {
    try {
      await upsertUserSenseiSession(
        uid,
        op.payload as Omit<SenseiSessionRecord, 'createdAt' | 'updatedAt' | 'updatedAtMs'>,
        Boolean(op.isNew)
      );
      completedKeys.push(op.key);
    } catch (err) {
      console.error('Sensei session queue flush error:', err);
    }
  }

  return { completedKeys, mergedProgress };
}

/* ============================================================================
 * SRS Cards Subcollection (users/{uid}/srsCards/{cardId})
 * ========================================================================== */
export async function fetchUserSrsCards(uid: string): Promise<SrsCardRecord[]> {
  try {
    const q = query(
      collection(db, 'users', uid, 'srsCards'),
      where('uid', '==', uid),
      limit(2000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SrsCardRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/srsCards`);
  }
}

export async function upsertUserSrsCard(
  uid: string,
  card: SrsCardRecord
): Promise<void> {
  const payload = sanitizeSrsCardForFirestore(uid, card);
  try {
    await setDoc(doc(db, 'users', uid, 'srsCards', payload.id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/srsCards/${payload.id}`);
  }
}

export async function upsertUserSrsCardsBatch(
  uid: string,
  cards: SrsCardRecord[]
): Promise<void> {
  if (!uid || cards.length === 0) return;
  const CHUNK_SIZE = 25;
  for (let i = 0; i < cards.length; i += CHUNK_SIZE) {
    const chunk = cards.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const card of chunk) {
      const payload = sanitizeSrsCardForFirestore(uid, card);
      batch.set(doc(db, 'users', uid, 'srsCards', payload.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/srsCards`);
    }
  }
}

export async function migrateLegacySrsQueueToSubcollection(
  uid: string,
  legacyQueue: typeof SRS_REVIEW_CARDS,
  existingCards: SrsCardRecord[]
): Promise<SrsCardRecord[]> {
  if (!legacyQueue || legacyQueue.length === 0) return existingCards;

  const existingIds = new Set(existingCards.map((c) => c.id));
  const now = Date.now();
  const created: SrsCardRecord[] = [];
  const batch = writeBatch(db);
  let writeCount = 0;

  for (const item of legacyQueue) {
    const cardId = buildDeterministicSrsId(item.id || item.front, item.front);
    if (existingIds.has(cardId)) continue;
    existingIds.add(cardId);
    const card: SrsCardRecord = {
      id: cardId,
      uid,
      front: item.front,
      reading: item.reading,
      meaning: item.meaning,
      jlpt: item.jlpt,
      context: item.context ?? '',
      lesson: 0,
      kind: 'vocab',
      reps: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      lapses: 0,
      dueAt: now,
      relearnDueAt: 0,
      lastReviewedAt: 0,
    };
    const sanitized = sanitizeSrsCardForFirestore(uid, card);
    batch.set(doc(db, 'users', uid, 'srsCards', cardId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
    created.push(sanitized);
    writeCount += 1;
    if (writeCount >= 400) break;
  }

  if (writeCount > 0) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/srsCards`);
    }
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'progress', 'main'), {
      srsQueue: [],
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/progress/main`);
  }

  return [...existingCards, ...created];
}

/* ============================================================================
 * Exam Attempts Subcollection (users/{uid}/examAttempts/{attemptId})
 * ========================================================================== */
export async function fetchUserExamAttempts(uid: string): Promise<ExamAttemptRecord[]> {
  try {
    const q = query(
      collection(db, 'users', uid, 'examAttempts'),
      where('uid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const data = d.data() as ExamAttemptRecord;
      let createdAtMs = data.createdAtMs ?? 0;
      const ts = data.createdAt as { toMillis?: () => number } | undefined;
      if (!createdAtMs && ts && typeof ts.toMillis === 'function') {
        createdAtMs = ts.toMillis();
      }
      return { ...data, createdAtMs };
    });
    return list.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/examAttempts`);
  }
}

export async function saveUserExamAttempt(
  uid: string,
  attempt: Omit<ExamAttemptRecord, 'createdAt' | 'createdAtMs'>
): Promise<void> {
  const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeAttempt = {
    id: safeId,
    uid,
    jlpt: attempt.jlpt,
    mode: attempt.mode,
    scope: attempt.scope,
    correctCount: Math.max(0, Math.min(200, Math.round(attempt.correctCount))),
    totalQuestions: Math.max(1, Math.min(200, Math.round(attempt.totalQuestions))),
    percentage: Math.max(0, Math.min(100, Math.round(attempt.percentage))),
    scaledScore: Math.max(0, Math.min(180, Math.round(attempt.scaledScore))),
    durationSec: Math.max(0, Math.min(14400, Math.round(attempt.durationSec))),
    topicStats: attempt.topicStats ?? {},
    missedQuestionIds: (attempt.missedQuestionIds ?? []).slice(0, 100),
    createdAt: serverTimestamp(),
  };

  const ref = doc(db, 'users', uid, 'examAttempts', safeAttempt.id);
  try {
    await setDoc(ref, safeAttempt);
  } catch (err) {
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) return;
    } catch {
      // Fall through to handleFirestoreError
    }
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `users/${uid}/examAttempts/${safeAttempt.id}`
    );
  }
}

/* ============================================================================
 * AI Sensei Sessions Subcollection (users/{uid}/senseiSessions/{sessionId})
 * ========================================================================== */
function sanitizeSenseiTurns(turns: SenseiTurnRecord[]): SenseiTurnRecord[] {
  return (turns ?? []).slice(-60).map((t) => {
    const clean: SenseiTurnRecord = {
      id: (t.id || 'turn').slice(0, 64),
      role: t.role === 'user' ? 'user' : 'sensei',
      senderName: (t.senderName || 'Sensei').slice(0, 80),
      time: (t.time || '').slice(0, 32),
      japanese: (t.japanese || '').slice(0, 600),
      segments: Array.isArray(t.segments)
        ? t.segments.slice(0, 80).map((s) =>
            s.rt
              ? { text: String(s.text || '').slice(0, 100), rt: String(s.rt).slice(0, 100) }
              : { text: String(s.text || '').slice(0, 100) }
          )
        : [{ text: (t.japanese || '').slice(0, 600) }],
      romaji: (t.romaji || '').slice(0, 600),
      english: (t.english || '').slice(0, 600),
    };
    if (t.hint) clean.hint = t.hint.slice(0, 400);
    if (t.cultureMemo) clean.cultureMemo = t.cultureMemo.slice(0, 400);
    if (typeof t.naturalnessScore === 'number') {
      clean.naturalnessScore = Math.max(0, Math.min(100, Math.round(t.naturalnessScore)));
    }
    if (t.pitchNote) clean.pitchNote = t.pitchNote.slice(0, 160);
    if (t.verifiedTag) clean.verifiedTag = t.verifiedTag.slice(0, 160);
    if (t.mistakeSummary) clean.mistakeSummary = t.mistakeSummary.slice(0, 260);
    return clean;
  });
}

export async function fetchUserSenseiSessions(uid: string): Promise<SenseiSessionRecord[]> {
  try {
    const q = query(
      collection(db, 'users', uid, 'senseiSessions'),
      where('uid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const data = d.data() as SenseiSessionRecord;
      let updatedAtMs = data.updatedAtMs ?? 0;
      const ts = data.updatedAt as { toMillis?: () => number } | undefined;
      if (!updatedAtMs && ts && typeof ts.toMillis === 'function') {
        updatedAtMs = ts.toMillis();
      }
      return { ...data, updatedAtMs };
    });
    return list.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/senseiSessions`);
  }
}

export async function upsertUserSenseiSession(
  uid: string,
  session: Omit<SenseiSessionRecord, 'createdAt' | 'updatedAt' | 'updatedAtMs'>,
  isNew: boolean
): Promise<void> {
  const safeId = session.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeTurns = sanitizeSenseiTurns(session.turns);
  const safePayload = {
    id: safeId,
    uid,
    scenarioId: (session.scenarioId || 'lesson-practice').slice(0, 64),
    scenarioTitle: (session.scenarioTitle || 'AI Sensei Session').slice(0, 180),
    lessonNumber: Math.max(0, Math.min(AVAILABLE_LESSONS_COUNT, Math.round(session.lessonNumber || 1))),
    uiLocale: session.uiLocale === 'en' ? 'en' : 'vi',
    registerPolicy: (session.registerPolicy || 'Tokyo Casual Polite').slice(0, 80),
    completedGoalIds: (session.completedGoalIds ?? [])
      .slice(0, 12)
      .map((g) => String(g).slice(0, 64)),
    mistakeNotes: (session.mistakeNotes ?? [])
      .slice(0, 25)
      .map((m) => String(m).slice(0, 260)),
    turns: safeTurns,
    turnCount: Math.max(0, Math.min(1000, Math.round(session.turnCount || safeTurns.length))),
    avgNaturalness: Math.max(0, Math.min(100, Math.round(session.avgNaturalness || 0))),
  };

  const ref = doc(db, 'users', uid, 'senseiSessions', safeId);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...safePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          ...safePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          scenarioTitle: safePayload.scenarioTitle,
          lessonNumber: safePayload.lessonNumber,
          uiLocale: safePayload.uiLocale,
          registerPolicy: safePayload.registerPolicy,
          completedGoalIds: safePayload.completedGoalIds,
          mistakeNotes: safePayload.mistakeNotes,
          turns: safePayload.turns,
          turnCount: safePayload.turnCount,
          avgNaturalness: safePayload.avgNaturalness,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(
      err,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `users/${uid}/senseiSessions/${safeId}`
    );
  }
}

export async function deleteUserSenseiSession(
  uid: string,
  sessionId: string
): Promise<void> {
  const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  try {
    await deleteDoc(doc(db, 'users', uid, 'senseiSessions', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/senseiSessions/${safeId}`);
  }
}

/* ============================================================================
 * Writing Submissions Subcollection (users/{uid}/writingSubmissions/{id})
 * ========================================================================== */
export async function fetchUserWritingSubmissions(
  uid: string
): Promise<WritingSubmissionRecord[]> {
  try {
    const q = query(
      collection(db, 'users', uid, 'writingSubmissions'),
      where('uid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const data = d.data() as WritingSubmissionRecord;
      let createdAtMs = data.createdAtMs ?? 0;
      const ts = data.createdAt as { toMillis?: () => number } | undefined;
      if (!createdAtMs && ts && typeof ts.toMillis === 'function') {
        createdAtMs = ts.toMillis();
      }
      return { ...data, createdAtMs };
    });
    return list.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/writingSubmissions`);
  }
}

export async function saveUserWritingSubmission(
  uid: string,
  sub: Omit<WritingSubmissionRecord, 'createdAt' | 'createdAtMs'>
): Promise<void> {
  const safeId = sub.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safePayload = {
    id: safeId,
    uid,
    lessonNumber: Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, Math.round(sub.lessonNumber || 1))),
    promptId: String(sub.promptId || 'prompt').slice(0, 64),
    promptTitle: String(sub.promptTitle || 'Composition').slice(0, 180),
    submissionText: String(sub.submissionText || '').slice(0, 2000),
    correctedJapanese: String(sub.correctedJapanese || '').slice(0, 2000),
    romaji: String(sub.romaji || '').slice(0, 2000),
    naturalnessScore: Math.max(0, Math.min(100, Math.round(sub.naturalnessScore || 0))),
    targetGrammarUsed: Boolean(sub.targetGrammarUsed),
    grammarCheckNote: String(sub.grammarCheckNote || '').slice(0, 1000),
    feedback: String(sub.feedback || '').slice(0, 2000),
    keyTakeaway: String(sub.keyTakeaway || '').slice(0, 600),
    uiLocale: sub.uiLocale === 'en' ? 'en' : 'vi',
    createdAt: serverTimestamp(),
  };

  const ref = doc(db, 'users', uid, 'writingSubmissions', safeId);
  try {
    await setDoc(ref, safePayload);
  } catch (err) {
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) return;
    } catch {
      // Fall through to handleFirestoreError
    }
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `users/${uid}/writingSubmissions/${safeId}`
    );
  }
}

export async function deleteUserWritingSubmission(
  uid: string,
  submissionId: string
): Promise<void> {
  const safeId = submissionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  try {
    await deleteDoc(doc(db, 'users', uid, 'writingSubmissions', safeId));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `users/${uid}/writingSubmissions/${safeId}`
    );
  }
}

export async function clearUserSubcollectionsForReset(uid: string): Promise<void> {
  try {
    const [srsSnap, examSnap, senseiSnap, writingSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'srsCards'), where('uid', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'examAttempts'), where('uid', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'senseiSessions'), where('uid', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'writingSubmissions'), where('uid', '==', uid))),
    ]);
    const refs = [
      ...srsSnap.docs.map((d) => d.ref),
      ...examSnap.docs.map((d) => d.ref),
      ...senseiSnap.docs.map((d) => d.ref),
      ...writingSnap.docs.map((d) => d.ref),
    ];
    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(db);
      for (const ref of refs.slice(i, i + 400)) {
        batch.delete(ref);
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/srsCards`);
  }
}

export async function deleteUserAccountData(uid: string): Promise<void> {
  // 1. Delete subcollection items while user account doc still exists (if active) or owner match holds
  await clearUserSubcollectionsForReset(uid);

  // 2. Delete private PII doc, progress doc, and root account doc atomically
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', uid, 'private', 'info'));
  batch.delete(doc(db, 'users', uid, 'progress', 'main'));
  batch.delete(doc(db, 'users', uid));
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}

export async function fetchAdminUsersPage(options: {
  pageSize?: number;
  cursorUid?: string | null;
  statusFilter?: 'all' | UserAccessStatus;
} = {}): Promise<AdminUserPageResult> {
  const pageSize = Math.max(1, Math.min(50, options.pageSize ?? 20));
  const statusFilter = options.statusFilter ?? 'all';

  let totalCount = 0;
  let pendingCount = 0;
  try {
    const [totalSnap, pendingSnap] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(query(collection(db, 'users'), where('status', '==', 'pending'))),
    ]);
    totalCount = totalSnap.data().count;
    pendingCount = pendingSnap.data().count;
  } catch {
    // Fallback gracefully if aggregation isn't supported
  }

  let usersSnap;
  try {
    const baseCol = collection(db, 'users');
    const constraints = [
      ...(statusFilter !== 'all' ? [where('status', '==', statusFilter)] : []),
      orderBy(documentId()),
      ...(options.cursorUid ? [startAfter(options.cursorUid)] : []),
      limit(pageSize + 1),
    ];
    usersSnap = await getDocs(query(baseCol, ...constraints));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }

  const hasMore = usersSnap.docs.length > pageSize;
  const pageDocs = hasMore ? usersSnap.docs.slice(0, pageSize) : usersSnap.docs;
  const lastDocId = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1].id : null;

  // Low-read Admin hydration: fetch ONLY private/info + progress/main for the visible page (<= 20 rows),
  // avoiding 5x collection scans per learner on normal dashboard view.
  const rows = await Promise.all(
    pageDocs.map(async (userDoc) => {
      const account = userDoc.data() as UserAccountRecord;
      const uid = account.uid || userDoc.id;

      let email = '';
      let authProvider: UserPrivateRecord['authProvider'] | undefined;
      let photoURL = '';
      try {
        const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
        if (privSnap.exists()) {
          const priv = privSnap.data() as UserPrivateRecord;
          email = priv.email || '';
          authProvider = priv.authProvider;
          photoURL = priv.photoURL || '';
        }
      } catch {
        // Skip missing private doc
      }

      let progress: UserProgressPayload | undefined;
      try {
        const progSnap = await getDoc(doc(db, 'users', uid, 'progress', 'main'));
        if (progSnap.exists()) {
          progress = progSnap.data() as UserProgressPayload;
        }
      } catch {
        // Skip missing progress doc
      }

      return {
        account: { ...account, uid },
        email,
        ...(authProvider ? { authProvider } : {}),
        photoURL,
        progress,
      } satisfies AdminUserRow;
    })
  );

  rows.sort((a, b) => {
    if (a.account.status === 'pending' && b.account.status !== 'pending') return -1;
    if (b.account.status === 'pending' && a.account.status !== 'pending') return 1;
    if (a.account.role === 'admin' && b.account.role !== 'admin') return -1;
    if (b.account.role === 'admin' && a.account.role !== 'admin') return 1;
    return a.account.displayName.localeCompare(b.account.displayName);
  });

  return {
    rows,
    lastDocId,
    hasMore,
    totalCount: totalCount || rows.length,
    pendingCount,
  };
}

export async function fetchAllUsersForAdmin(): Promise<AdminUserRow[]> {
  let usersSnap;
  try {
    usersSnap = await getDocs(query(collection(db, 'users'), limit(250)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }

  const rows = await Promise.all(
    usersSnap.docs.map(async (userDoc) => {
      const account = userDoc.data() as UserAccountRecord;
      const uid = account.uid || userDoc.id;

      let email = '';
      let authProvider: UserPrivateRecord['authProvider'] | undefined;
      let photoURL = '';
      try {
        const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
        if (privSnap.exists()) {
          const priv = privSnap.data() as UserPrivateRecord;
          email = priv.email || '';
          authProvider = priv.authProvider;
          photoURL = priv.photoURL || '';
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`);
      }

      let progress: UserProgressPayload | undefined;
      try {
        const progSnap = await getDoc(doc(db, 'users', uid, 'progress', 'main'));
        if (progSnap.exists()) {
          progress = progSnap.data() as UserProgressPayload;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}/progress/main`);
      }

      let srsCards: SrsCardRecord[] = [];
      try {
        const srsSnap = await getDocs(query(collection(db, 'users', uid, 'srsCards'), limit(2000)));
        srsCards = srsSnap.docs.map((d) => d.data() as SrsCardRecord);
      } catch {
        // Admin fallback if collection empty
      }

      let examAttempts: ExamAttemptRecord[] = [];
      try {
        const examSnap = await getDocs(query(collection(db, 'users', uid, 'examAttempts'), limit(100)));
        examAttempts = examSnap.docs.map((d) => d.data() as ExamAttemptRecord);
      } catch {
        // Admin fallback if collection empty
      }

      let senseiSessions: SenseiSessionRecord[] = [];
      try {
        const senseiSnap = await getDocs(query(collection(db, 'users', uid, 'senseiSessions'), limit(50)));
        senseiSessions = senseiSnap.docs.map((d) => d.data() as SenseiSessionRecord);
      } catch {
        // Admin fallback if collection empty
      }

      let writingSubmissions: WritingSubmissionRecord[] = [];
      try {
        const writingSnap = await getDocs(
          query(collection(db, 'users', uid, 'writingSubmissions'), limit(100))
        );
        writingSubmissions = writingSnap.docs.map((d) => d.data() as WritingSubmissionRecord);
      } catch {
        // Admin fallback if collection empty
      }

      return {
        account: { ...account, uid },
        email,
        ...(authProvider ? { authProvider } : {}),
        photoURL,
        progress,
        srsCards,
        examAttempts,
        senseiSessions,
        writingSubmissions,
      } satisfies AdminUserRow;
    })
  );

  return rows.sort((a, b) => {
    if (a.account.status === 'pending' && b.account.status !== 'pending') return -1;
    if (b.account.status === 'pending' && a.account.status !== 'pending') return 1;
    if (a.account.role === 'admin' && b.account.role !== 'admin') return -1;
    if (b.account.role === 'admin' && a.account.role !== 'admin') return 1;
    return a.account.displayName.localeCompare(b.account.displayName);
  });
}

export async function updateUserAccessControl(
  targetUid: string,
  updates: { status?: UserAccessStatus; role?: UserRole; displayName?: string }
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status) payload.status = updates.status;
  if (updates.role) payload.role = updates.role;
  if (updates.displayName) payload.displayName = updates.displayName.slice(0, 120);

  try {
    await updateDoc(doc(db, 'users', targetUid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function fetchAdminSheetConfig(): Promise<WorkspaceSheetConfigRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'sheets'));
    if (!snap.exists()) return null;
    return snap.data() as WorkspaceSheetConfigRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'adminConfig/sheets');
  }
}

export async function saveAdminSheetConfig(
  config: Omit<WorkspaceSheetConfigRecord, 'updatedAt'>
): Promise<void> {
  const ref = doc(db, 'adminConfig', 'sheets');
  const payload = {
    spreadsheetId: config.spreadsheetId.slice(0, 128),
    spreadsheetUrl: config.spreadsheetUrl.slice(0, 500),
    spreadsheetTitle: config.spreadsheetTitle.slice(0, 200),
    lastPushAt: config.lastPushAt.slice(0, 64),
    lastPullAt: config.lastPullAt.slice(0, 64),
    lastSyncSummary: config.lastSyncSummary.slice(0, 300),
    updatedByUid: config.updatedByUid.slice(0, 128),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'adminConfig/sheets');
  }
}

function sanitizeCustomVocabList(list: CustomVocabOverride[], maxItems = 500): CustomVocabOverride[] {
  return (list ?? []).slice(0, maxItems).map((item) => ({
    id: String(item.id || 'custom-v').slice(0, 80),
    lesson: Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, Math.round(Number(item.lesson) || 1))),
    word: String(item.word || '').slice(0, 120),
    reading: String(item.reading || '').slice(0, 160),
    romaji: String(item.romaji || '').slice(0, 160),
    pos: String(item.pos || 'Noun').slice(0, 40),
    meaningEn: String(item.meaningEn || '').slice(0, 240),
    meaningVi: String(item.meaningVi || '').slice(0, 240),
    pitchType: String(item.pitchType || 'Heiban [0]').slice(0, 40),
    audioUrl: String(item.audioUrl || '').slice(0, 300),
  }));
}

function sanitizeCustomDrillList(list: CustomDrillOverride[], maxItems = 500): CustomDrillOverride[] {
  return (list ?? []).slice(0, maxItems).map((item) => {
    const options = Array.isArray(item.options)
      ? item.options.slice(0, 6).map((o) => String(o).slice(0, 180))
      : ['Option 1', 'Option 2', 'Option 3', 'Option 4'];
    const safeIdx = Math.max(0, Math.min(Math.max(0, options.length - 1), Math.round(Number(item.correctIdx) || 0)));
    return {
      id: String(item.id || 'custom-d').slice(0, 80),
      lesson: Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, Math.round(Number(item.lesson) || 1))),
      prompt: String(item.prompt || '').slice(0, 320),
      en: String(item.en || '').slice(0, 320),
      options,
      correctIdx: safeIdx,
      explanation: String(item.explanation || '').slice(0, 400),
    };
  });
}

function resolveOverrideDocIdForLesson(lesson: number): { id: CurriculumOverrideDocId; jlpt: JlptLevel } {
  const jlpt = getLessonMeta(Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, lesson))).jlpt;
  const match = CURRICULUM_OVERRIDE_DOCS.find((d) => d.jlpt === jlpt);
  return match ?? CURRICULUM_OVERRIDE_DOCS[0];
}

export async function fetchCurriculumOverrides(): Promise<CurriculumOverridesRecord | null> {
  try {
    const q = query(collection(db, 'curriculumOverrides'), limit(5));
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const mergedVocab: CustomVocabOverride[] = [];
    const mergedDrills: CustomDrillOverride[] = [];
    let updatedByUid = '';

    for (const d of snap.docs) {
      const rec = d.data() as CurriculumOverridesRecord;
      if (Array.isArray(rec.customVocab)) mergedVocab.push(...rec.customVocab);
      if (Array.isArray(rec.customDrills)) mergedDrills.push(...rec.customDrills);
      if (!updatedByUid && rec.updatedByUid) updatedByUid = rec.updatedByUid;
    }

    if (mergedVocab.length === 0 && mergedDrills.length === 0) return null;

    return {
      id: 'n5_custom',
      customVocab: mergedVocab,
      customDrills: mergedDrills,
      updatedByUid,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'curriculumOverrides');
  }
}

export async function saveCurriculumOverrides(
  updatedByUid: string,
  customVocab: CustomVocabOverride[],
  customDrills: CustomDrillOverride[]
): Promise<CurriculumOverridesRecord> {
  const safeUid = updatedByUid.slice(0, 128);
  const byDoc = new Map<
    CurriculumOverrideDocId,
    { jlpt: JlptLevel; vocab: CustomVocabOverride[]; drills: CustomDrillOverride[] }
  >();

  for (const entry of CURRICULUM_OVERRIDE_DOCS) {
    byDoc.set(entry.id, { jlpt: entry.jlpt, vocab: [], drills: [] });
  }

  for (const v of customVocab ?? []) {
    const target = resolveOverrideDocIdForLesson(Number(v.lesson) || 1);
    byDoc.get(target.id)?.vocab.push(v);
  }
  for (const d of customDrills ?? []) {
    const target = resolveOverrideDocIdForLesson(Number(d.lesson) || 1);
    byDoc.get(target.id)?.drills.push(d);
  }

  let existingSnap;
  try {
    existingSnap = await getDocs(query(collection(db, 'curriculumOverrides'), limit(5)));
  } catch {
    existingSnap = null;
  }
  const existingIds = new Set(existingSnap ? existingSnap.docs.map((d) => d.id) : []);

  const batch = writeBatch(db);
  const storedVocab: CustomVocabOverride[] = [];
  const storedDrills: CustomDrillOverride[] = [];

  for (const entry of CURRICULUM_OVERRIDE_DOCS) {
    const bucket = byDoc.get(entry.id)!;
    const cleanVocab = sanitizeCustomVocabList(bucket.vocab, 500);
    const cleanDrills = sanitizeCustomDrillList(bucket.drills, 500);
    const ref = doc(db, 'curriculumOverrides', entry.id);

    if (cleanVocab.length === 0 && cleanDrills.length === 0) {
      if (existingIds.has(entry.id)) {
        batch.delete(ref);
      }
      continue;
    }

    storedVocab.push(...cleanVocab);
    storedDrills.push(...cleanDrills);
    batch.set(ref, {
      id: entry.id,
      jlpt: entry.jlpt,
      customVocab: cleanVocab,
      customDrills: cleanDrills,
      updatedByUid: safeUid,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return {
      id: 'n5_custom',
      customVocab: storedVocab,
      customDrills: storedDrills,
      updatedByUid: safeUid,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'curriculumOverrides');
  }
}
