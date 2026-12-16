'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import { User } from 'firebase/auth';
import type {
  JlptLevel,
  KotoRoute,
  SRS_REVIEW_CARDS,
} from '@/lib/koto-data';
import { MinnaVocabEntry } from '@/lib/minna-types';
import { KaiwaTurn, parseKaiwaDialogue } from '@/lib/pitch-accent';
import type { AudioClipData } from '@/lib/audio-cache';
import {
  authorizeGoogleSheets,
  clearSheetsAccessToken,
  deleteCurrentAuthUser,
  getAccessToken,
  getAuthTokenClaims,
  getSheetsTokenMeta,
  googleSignIn,
  initAuth,
  linkCurrentUserWithEmail,
  linkCurrentUserWithGoogle,
  reauthenticateWithEmailPassword,
  reauthenticateWithGooglePopup,
  registerWithEmail,
  reloadCurrentAuthUser,
  resendVerificationEmail,
  sendPasswordReset,
  signInAsGuest,
  signInWithEmail,
  signOutUser,
} from '@/lib/firebase';
import {
  localizeFirebaseAuthError,
} from '@/lib/auth-helpers';
import {
  batchSyncPendingOpsToFirestore,
  clearUserSubcollectionsForReset,
  deleteUserAccountData,
  deleteUserSenseiSession,
  deleteUserWritingSubmission,
  ensureUserProvisioned,
  fetchCurriculumOverrides,
  fetchUserExamAttempts,
  fetchUserSenseiSessions,
  fetchUserSrsCards,
  fetchUserWritingSubmissions,
  migrateLegacySrsQueueToSubcollection,
  refreshUserAccount,
  saveUserExamAttempt,
  saveUserProgressToFirestore,
  saveUserWritingSubmission,
  subscribeToUserProgress,
  upsertUserSenseiSession,
  upsertUserSrsCard,
  upsertUserSrsCardsBatch,
} from '@/lib/firestore-service';
import {
  createZeroProgressPayload,
  createZeroStudyTasks,
  CurriculumOverridesRecord,
  ExamAttemptRecord,
  FuriganaMode,
  LessonStatRecord,
  PlacementProfile,
  SenseiSessionRecord,
  SrsCardKind,
  SrsCardRecord,
  SrsGrade,
  StudyGoalTrack,
  StudyTaskItem,
  TtsVoiceName,
  UserAccountRecord,
  UserProgressPayload,
  WritingSubmissionRecord,
} from '@/lib/koto-db-types';
import {
  buildDeterministicSrsId,
  computeKanaLesson00Metrics,
  computeLessonCoreProgress,
  computeLessonMasteryBreakdown,
  computeSm2Next,
  createEmptyLessonStat,
  getIsoWeekKey,
  isSrsCardMastered,
  LessonCoreTotals,
} from '@/lib/koto-srs';
import { extractLessonCoreTotals } from '@/lib/study-flow';
import {
  applyCrossSkillMistakePenalty,
  normalizeFuriganaMode,
} from '@/lib/pedagogy-engine';
import { pickLocale, UiLocale } from '@/lib/koto-i18n';
import {
  clearLearnerOfflineData,
  enqueuePendingSync,
  getAllCachedLessonNumbersFromIdb,
  getCurriculumOverridesFromIdb,
  getCurriculumOverridesFromIdbWithMeta,
  getLearnerSnapshotFromIdb,
  getPendingSyncOpsForUser,
  removePendingSyncKeys,
  saveCurriculumOverridesToIdb,
  saveLearnerSnapshotToIdb,
} from '@/lib/offline-db';
import { AVAILABLE_LESSONS_COUNT, getLessonMeta } from '@/lib/minna-index';
import {
  clearStoredGeminiKey,
  getStoredGeminiKey,
  getStoredGeminiMetaRaw,
  maskGeminiKey,
  parseStoredGeminiMeta,
  saveValidatedGeminiKey,
  subscribeGeminiKey,
} from '@/lib/gemini-key';
import {
  getStoredWebSpeechVoiceUri,
  getVoicePersonaMeta,
  JapaneseBrowserVoiceOption,
  pickBestJapaneseVoiceForTurn,
  rankJapaneseBrowserVoices,
  setStoredWebSpeechVoiceUri,
  waitForJapaneseVoices,
} from '@/lib/audio-voices';
import {
  getOrCreateSyncDeviceInfo,
  mergeExamAttempts,
  mergeProgressPayloads,
  mergeSenseiSessions,
  mergeSrsCards,
  mergeWritingSubmissions,
} from '@/lib/sync-merge';

export type StudyTask = StudyTaskItem;

export type CoreChecklistCategory =
  | 'vocab'
  | 'kanji'
  | 'grammar'
  | 'drill'
  | 'challenge'
  | 'listening'
  | 'reading';

export interface LessonSkillPatch {
  drillAnswers?: Record<string, number>;
  drillCorrectKeys?: Record<string, number>;
  drillsTotal?: number;
  solvedChallengeId?: string;
  coreChallengeIds?: string[];
  challengesTotal?: number;
  grammarAnswers?: Record<string, string>;
  grammarCorrectKeys?: Record<string, string>;
  grammarTotal?: number;
  listeningAnswers?: Record<string, string>;
  listeningCorrectKeys?: Record<string, string>;
  listeningTotal?: number;
  readingAnswer?: { choiceId: string; isCorrect: boolean };
  readingAnswers?: Record<string, string>;
  readingCorrectKeys?: Record<string, string>;
  readingTotal?: number;
  vocabQueuedCount?: number;
  vocabTotal?: number;
  kanjiPracticedChar?: string;
  kanjiTracedChar?: string;
  kanjiBlindPassedChar?: string;
  kanjiStrokeScore?: { char: string; score: number };
  kanjiTotal?: number;
  speakingCompletedId?: string;
  speakingTotal?: number;
  writingCompletedId?: string;
  writingTotal?: number;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  errorCode?: string;
  isProviderDisabled?: boolean;
}

interface KotoContextValue {
  // Auth & User Access Control
  authLoading: boolean;
  firebaseUser: User | null;
  userAccount: UserAccountRecord | null;
  userEmail: string;
  userPhotoUrl: string;
  isGuestSession: boolean;
  isEmailUnverified: boolean;
  hasOAuthToken: boolean;
  oauthTokenExpiresAtMs: number | null;
  authError: string | null;
  clearAuthError: () => void;
  isSavingCloud: boolean;
  signInWithGoogle: (forceConsent?: boolean) => Promise<void>;
  signInWithEmailAccount: (email: string, password: string) => Promise<AuthActionResult>;
  registerWithEmailAccount: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<AuthActionResult>;
  resendEmailVerification: () => Promise<AuthActionResult>;
  sendPasswordResetLink: (email: string) => Promise<AuthActionResult>;
  checkEmailVerificationStatus: () => Promise<{ verified: boolean; error?: string }>;
  startGuestTrial: () => Promise<AuthActionResult>;
  upgradeAccountWithGoogle: () => Promise<AuthActionResult>;
  upgradeAccountWithEmail: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<AuthActionResult>;
  linkGoogleToCurrentAccount: () => Promise<AuthActionResult>;
  linkEmailToCurrentAccount: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<AuthActionResult>;
  reauthenticateGoogleForSensitiveAction: () => Promise<AuthActionResult>;
  reauthenticatePasswordForSensitiveAction: (password: string) => Promise<AuthActionResult>;
  authorizeSheetsOAuth: () => Promise<{ ok: boolean; error?: string; errorCode?: string }>;
  invalidateSheetsToken: () => void;
  signOut: () => Promise<void>;
  refreshAccountStatus: () => Promise<void>;
  deleteMyAccount: () => Promise<void>;

  // Navigation & Curriculum
  route: KotoRoute;
  setRoute: (route: KotoRoute) => void;
  activeJlpt: JlptLevel;
  setActiveJlpt: (level: JlptLevel) => void;
  activeLessonNumber: number;
  setActiveLessonNumber: (lessonNumber: number) => void;
  openMinnaLesson: (lessonNumber: number, targetRoute?: KotoRoute) => void;
  completedLessons: number[];
  toggleLessonComplete: (lessonNumber: number) => void;
  markLessonComplete: (lessonNumber: number) => void;

  // Ergonomics, Localization & Audio
  uiLocale: UiLocale;
  setUiLocale: (locale: UiLocale) => void;
  toggleUiLocale: () => void;
  t: (vi: string, en: string) => string;
  showFurigana: boolean;
  furiganaMode: FuriganaMode;
  setFuriganaMode: (mode: FuriganaMode) => void;
  cycleFuriganaMode: () => void;
  toggleFurigana: () => void;
  studyGoal: StudyGoalTrack;
  setStudyGoal: (goal: StudyGoalTrack) => void;
  placementProfile: PlacementProfile | null;
  placementModalOpen: boolean;
  setPlacementModalOpen: (open: boolean) => void;
  applyPlacementRecommendation: (rec: {
    level: JlptLevel;
    recommendedLesson: number;
    scorePct: number;
    answeredCount: number;
    n5Pct?: number;
    n4Pct?: number;
    n3Pct?: number;
    n2Pct?: number;
    n1Pct?: number;
    suggestedFuriganaMode?: FuriganaMode;
    studyGoal?: StudyGoalTrack;
  }) => void;
  showRomaji: boolean;
  toggleRomaji: () => void;
  audioEnabled: boolean;
  toggleAudioEnabled: () => void;
  speechRate: number;
  setSpeechRate: (rate: number) => void;
  preferredVoice: TtsVoiceName;
  setPreferredVoice: (voice: TtsVoiceName) => void;
  webSpeechVoiceUri: string | null;
  setWebSpeechVoiceUri: (uri: string | null) => void;
  availableJaVoices: JapaneseBrowserVoiceOption[];
  refreshJaVoices: () => Promise<JapaneseBrowserVoiceOption[]>;
  shadowingGapMs: 0 | 1500 | 2500;
  setShadowingGapMs: (gapMs: 0 | 1500 | 2500) => void;
  abLoopActive: boolean;
  setAbLoopActive: (active: boolean) => void;
  abCompareActive: boolean;
  speakingText: string | null;
  activeDialogueTurn: number | null;
  lastAudioText: string;
  speakJapanese: (
    text: string,
    customRate?: number,
    audioUrl?: string,
    options?: { loop?: boolean; gapMs?: number }
  ) => void;
  speakDialogue: (
    turns: KaiwaTurn[],
    customRate?: number,
    options?: { loop?: boolean; gapMs?: number }
  ) => void;
  playAbComparison: (options: {
    text: string;
    turns?: KaiwaTurn[];
    audioUrl?: string;
    userRecordingUrl: string;
    customRate?: number;
  }) => void;
  stopSpeaking: () => void;

  // BYOK Gemini API Key & Hybrid TTS Engine
  geminiKeyActive: boolean;
  geminiKeyMasked: string;
  geminiKeyValidatedAt: number | null;
  geminiKeyModalOpen: boolean;
  setGeminiKeyModalOpen: (open: boolean) => void;
  geminiKeyValidating: boolean;
  activeTtsEngine: 'gemini-tts' | 'web-speech';
  activateGeminiKey: (rawKey: string) => Promise<{ ok: boolean; error?: string }>;
  clearGeminiKey: () => void;

  // Selected Entity Deep Links & Kana Quick Drawer
  selectedVocabId: string;
  openVocab: (id: string, lessonNumber?: number) => void;
  selectedKanjiChar: string;
  openKanji: (char: string, lessonNumber?: number) => void;
  returnRouteContext: { route: KotoRoute; labelVi: string; labelEn: string } | null;
  clearReturnRouteContext: () => void;
  selectedKanaChar: string;
  openKana: (char?: string) => void;
  kanaDrawerOpen: boolean;
  setKanaDrawerOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  selectedGrammarId: string;
  openGrammar: (id: string, lessonNumber?: number) => void;

  // SM-2 SRS & Subcollection State
  srsCards: SrsCardRecord[];
  dueSrsCards: SrsCardRecord[];
  relearningSrsCards: SrsCardRecord[];
  srsQueue: typeof SRS_REVIEW_CARDS;
  srsReviewedCount: number;
  srsMasteredCount: number;
  completeSrsCard: (id: string, grade: SrsGrade) => void;
  gradeOrAddKanjiSrs: (
    meta: {
      char: string;
      reading: string;
      meaning: string;
      jlpt: JlptLevel;
      lesson: number;
      context?: string;
    },
    grade: SrsGrade
  ) => void;
  addSrsCard: (card: {
    sourceId?: string;
    front: string;
    reading: string;
    meaning: string;
    jlpt?: JlptLevel;
    context?: string;
    lesson?: number;
    kind?: SrsCardKind;
  }) => void;
  addSrsCardsBatch: (
    cards: {
      sourceId?: string;
      front: string;
      reading: string;
      meaning: string;
      jlpt?: JlptLevel;
      context?: string;
      lesson?: number;
      kind?: SrsCardKind;
    }[]
  ) => number;
  queueLessonVocabToSrs: (
    lessonNumber: number,
    vocabItems: MinnaVocabEntry[],
    coreTotal?: number
  ) => void;
  recordSkillMistake: (input: {
    key: string;
    front: string;
    reading?: string;
    meaning: string;
    lesson?: number;
    jlpt?: JlptLevel;
    kind?: SrsCardKind;
    context?: string;
    silent?: boolean;
  }) => void;
  masteredSrsFrontSet: ReadonlySet<string>;
  fragileSrsFrontSet: ReadonlySet<string>;
  dueCount: number;

  // Progress, Lesson Mastery & Exam History
  studyTasks: StudyTask[];
  toggleStudyTask: (id: string, taskMeta?: StudyTask) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  bookmarkedKanji: string[];
  toggleBookmarkKanji: (char: string) => void;
  lessonDraft: Record<string, (string | null)[]>;
  updateLessonDraft: (challengeId: string, tileIds: (string | null)[]) => void;
  lessonStats: Record<string, LessonStatRecord>;
  lessonCoreTotalsMap: Record<number, LessonCoreTotals>;
  registerLessonCoreTotals: (lessonNumber: number, totals: LessonCoreTotals) => void;
  toggleCoreItemCompleted: (
    lessonNumber: number,
    category: CoreChecklistCategory,
    itemId: string | string[],
    forceCompleted?: boolean
  ) => void;
  recordLessonSkillProgress: (lessonNumber: number, patch: LessonSkillPatch) => void;
  recordKanaQuizResult: (
    correctCount: number,
    totalCount: number,
    confusedMistakes: Record<string, number>
  ) => void;
  weeklyMinutes: number[];
  weeklyWeekKey: string;
  streakDays: number;
  lastStudyDate: string;
  examBestScore: number;
  examAttempts: ExamAttemptRecord[];
  recordExamScore: (scoreOutOf180: number) => void;
  recordExamAttempt: (
    attempt: Omit<ExamAttemptRecord, 'id' | 'uid' | 'createdAt' | 'createdAtMs'>
  ) => void;
  senseiSessions: SenseiSessionRecord[];
  saveSenseiSession: (
    session: Omit<SenseiSessionRecord, 'uid' | 'createdAt' | 'updatedAt' | 'updatedAtMs'>
  ) => void;
  deleteSenseiSession: (sessionId: string) => void;
  writingSubmissions: WritingSubmissionRecord[];
  saveWritingSubmission: (
    submission: Omit<WritingSubmissionRecord, 'id' | 'uid' | 'createdAt' | 'createdAtMs'>
  ) => void;
  deleteWritingSubmission: (submissionId: string) => void;

  // Curriculum Overrides & Multi-Device Offline Sync
  curriculumOverrides: CurriculumOverridesRecord | null;
  refreshCurriculumOverrides: (overrideDoc?: CurriculumOverridesRecord | null) => Promise<void>;
  isOnline: boolean;
  offlineCachedCount: number;
  offlineSyncPendingCount: number;
  isSyncingOffline: boolean;
  deviceLabel: string;
  lastCloudSyncAtMs: number | null;
  lastSyncOriginLabel: string;
  precacheOfflineLessons: () => Promise<number>;
  syncPendingOfflineData: () => Promise<void>;
  resetLocalProgress: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

function getMonBasedDayIndex(): number {
  return (new Date().getDay() + 6) % 7;
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot() {
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

function getOnlineServerSnapshot() {
  return true;
}

const KotoContext = createContext<KotoContextValue | null>(null);

export function KotoProvider({ children }: { children: React.ReactNode }) {
  // Auth & User Profile State
  const [authLoading, setAuthLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccountRecord | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [userPhotoUrl, setUserPhotoUrl] = useState('');
  const [isEmailUnverified, setIsEmailUnverified] = useState(false);
  const [hasOAuthToken, setHasOAuthToken] = useState(false);
  const [oauthTokenExpiresAtMs, setOAuthTokenExpiresAtMs] = useState<number | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const lastSensitiveReauthAtMsRef = useRef<number>(0);

  const isGuestSession = Boolean(firebaseUser?.isAnonymous);

  // Navigation & Selected Entities
  const [route, setRoute] = useState<KotoRoute>('dashboard');
  const routeRef = useRef<KotoRoute>('dashboard');
  useEffect(() => {
    routeRef.current = route;
  }, [route]);
  const [returnRouteContext, setReturnRouteContext] = useState<{
    route: KotoRoute;
    labelVi: string;
    labelEn: string;
  } | null>(null);
  const clearReturnRouteContext = useCallback(() => setReturnRouteContext(null), []);
  const [selectedVocabId, setSelectedVocabId] = useState('kissaten');
  const [selectedKanjiChar, setSelectedKanjiChar] = useState('時');
  const [selectedKanaChar, setSelectedKanaChar] = useState('あ');
  const [kanaDrawerOpen, setKanaDrawerOpen] = useState(false);
  const [selectedGrammarId, setSelectedGrammarId] = useState('ni-vs-de');
  const [commandOpen, setCommandOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Zero-initialized Learning Progress State
  const [activeJlpt, setActiveJlpt] = useState<JlptLevel>('N5');
  const [activeLessonNumber, setActiveLessonNumberState] = useState<number>(1);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [uiLocale, setUiLocaleState] = useState<UiLocale>('vi');
  const [furiganaMode, setFuriganaModeState] = useState<FuriganaMode>('always');
  const showFurigana = furiganaMode !== 'off';
  const [studyGoal, setStudyGoalState] = useState<StudyGoalTrack>('jlpt');
  const [placementProfile, setPlacementProfile] = useState<PlacementProfile | null>(null);
  const [placementModalOpen, setPlacementModalOpen] = useState(false);
  const [showRomaji, setShowRomaji] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [preferredVoice, setPreferredVoiceState] = useState<TtsVoiceName>('Kore');
  const [webSpeechVoiceUri, setWebSpeechVoiceUriState] = useState<string | null>(() =>
    getStoredWebSpeechVoiceUri()
  );
  const [availableJaVoices, setAvailableJaVoices] = useState<JapaneseBrowserVoiceOption[]>([]);
  const [shadowingGapMs, setShadowingGapMs] = useState<0 | 1500 | 2500>(0);
  const [abLoopActive, setAbLoopActive] = useState(false);
  const [abCompareActive, setAbCompareActive] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [activeDialogueTurn, setActiveDialogueTurn] = useState<number | null>(null);
  const [lastAudioText, setLastAudioText] = useState('喫茶店');

  const [srsCards, setSrsCards] = useState<SrsCardRecord[]>([]);
  const [srsNowMs, setSrsNowMs] = useState<number>(() => Date.now());
  const [srsReviewedCount, setSrsReviewedCount] = useState(0);
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>(() => createZeroStudyTasks());
  const [bookmarkedKanji, setBookmarkedKanji] = useState<string[]>([]);
  const [lessonDraft, setLessonDraft] = useState<Record<string, (string | null)[]>>({});
  const [lessonStats, setLessonStats] = useState<Record<string, LessonStatRecord>>({});
  const [weeklyMinutes, setWeeklyMinutes] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const [weeklyWeekKey, setWeeklyWeekKey] = useState<string>(() => getIsoWeekKey());
  const [streakDays, setStreakDays] = useState(0);
  const [lastStudyDate, setLastStudyDate] = useState('');
  const [examBestScore, setExamBestScore] = useState(0);
  const [examAttempts, setExamAttempts] = useState<ExamAttemptRecord[]>([]);
  const [senseiSessions, setSenseiSessions] = useState<SenseiSessionRecord[]>([]);
  const [writingSubmissions, setWritingSubmissions] = useState<WritingSubmissionRecord[]>([]);
  const [curriculumOverrides, setCurriculumOverrides] =
    useState<CurriculumOverridesRecord | null>(null);
  const [offlineCachedCount, setOfflineCachedCount] = useState(0);
  const [offlineSyncPendingCount, setOfflineSyncPendingCount] = useState(0);
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);
  const syncDeviceInfo = useMemo(() => getOrCreateSyncDeviceInfo(), []);
  const [lastCloudSyncAtMs, setLastCloudSyncAtMs] = useState<number | null>(null);
  const [lastSyncOriginLabel, setLastSyncOriginLabel] = useState<string>(
    syncDeviceInfo.deviceLabel
  );

  // BYOK Gemini API Key State (synchronized from localStorage without SSR mismatch)
  const geminiApiKey = useSyncExternalStore(
    subscribeGeminiKey,
    getStoredGeminiKey,
    () => null
  );
  const geminiKeyMetaRaw = useSyncExternalStore(
    subscribeGeminiKey,
    getStoredGeminiMetaRaw,
    () => null
  );
  const geminiKeyMeta = useMemo(
    () => parseStoredGeminiMeta(geminiKeyMetaRaw),
    [geminiKeyMetaRaw]
  );
  const [geminiKeyModalOpen, setGeminiKeyModalOpen] = useState(false);
  const [geminiKeyValidating, setGeminiKeyValidating] = useState(false);

  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );

  const hydratedUidRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressNextCloudSaveRef = useRef(false);
  const lastLocalMutationAtMsRef = useRef(0);
  const lastSubcollectionPullAtMsRef = useRef(0);
  const lastSavedProgressSigRef = useRef<string>('');
  const lastSyncedAccountMetaRef = useRef<string>('');
  const currentProgressRef = useRef<Omit<UserProgressPayload, 'updatedAt'> | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const srsCardsRef = useRef<SrsCardRecord[]>([]);
  const examAttemptsRef = useRef<ExamAttemptRecord[]>([]);
  const senseiSessionsRef = useRef<SenseiSessionRecord[]>([]);
  const writingSubmissionsRef = useRef<WritingSubmissionRecord[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const lastAudioUrlRef = useRef<string | undefined>(undefined);
  const speechSessionRef = useRef(0);
  const syncingRef = useRef(false);
  const recordedMistakesRef = useRef<Set<string>>(new Set());
  const [lessonCoreTotalsMap, setLessonCoreTotalsMap] = useState<
    Record<number, LessonCoreTotals>
  >({});
  const lessonCoreTotalsRef = useRef<Record<number, LessonCoreTotals>>({});
  const lessonStatsRef = useRef<Record<string, LessonStatRecord>>({});
  const completedLessonsRef = useRef<number[]>([]);
  const uiLocaleRef = useRef<UiLocale>(uiLocale);

  useEffect(() => {
    srsCardsRef.current = srsCards;
  }, [srsCards]);

  useEffect(() => {
    examAttemptsRef.current = examAttempts;
  }, [examAttempts]);

  useEffect(() => {
    senseiSessionsRef.current = senseiSessions;
  }, [senseiSessions]);

  useEffect(() => {
    writingSubmissionsRef.current = writingSubmissions;
  }, [writingSubmissions]);

  useEffect(() => {
    lessonStatsRef.current = lessonStats;
  }, [lessonStats]);

  useEffect(() => {
    completedLessonsRef.current = completedLessons;
  }, [completedLessons]);

  // Sync HTML lang attribute dynamically with active uiLocale
  useEffect(() => {
    uiLocaleRef.current = uiLocale;
    if (typeof document !== 'undefined') {
      document.documentElement.lang = uiLocale;
    }
  }, [uiLocale]);

  // Periodically refresh srsNowMs so 10-minute relearn cards become due automatically
  useEffect(() => {
    const timer = setInterval(() => {
      setSrsNowMs(Date.now());
    }, 15_000);
    return () => clearInterval(timer);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const registerLessonCoreTotals = useCallback(
    (lessonNumber: number, totals: LessonCoreTotals) => {
      const existing = lessonCoreTotalsRef.current[lessonNumber];
      if (
        existing &&
        existing.vocabTotal === totals.vocabTotal &&
        existing.kanjiTotal === totals.kanjiTotal &&
        existing.grammarTotal === totals.grammarTotal &&
        existing.drillsTotal === totals.drillsTotal &&
        existing.challengesTotal === totals.challengesTotal &&
        existing.listeningTotal === totals.listeningTotal &&
        existing.readingTotal === totals.readingTotal
      ) {
        return;
      }
      lessonCoreTotalsRef.current = {
        ...lessonCoreTotalsRef.current,
        [lessonNumber]: totals,
      };
      setLessonCoreTotalsMap((prev) => ({
        ...prev,
        [lessonNumber]: totals,
      }));
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const meta = getLessonMeta(activeLessonNumber);
    if (meta.status !== 'available') return;
    void import('@/lib/minna/loader')
      .then(({ loadMinnaLessonPack }) => loadMinnaLessonPack(activeLessonNumber))
      .then((pack) => {
        if (cancelled || !pack) return;
        registerLessonCoreTotals(activeLessonNumber, extractLessonCoreTotals(pack));
      })
      .catch(() => {
        // Ignore pack pre-load errors
      });
    return () => {
      cancelled = true;
    };
  }, [activeLessonNumber, curriculumOverrides, registerLessonCoreTotals]);

  const activateGeminiKey = useCallback(
    async (rawKey: string): Promise<{ ok: boolean; error?: string }> => {
      setGeminiKeyValidating(true);
      try {
        const { validateGeminiApiKey } = await import('@/lib/gemini-key');
        const result = await validateGeminiApiKey(rawKey, uiLocale);
        if (!result.valid || !result.normalizedKey) {
          return { ok: false, error: result.error };
        }
        saveValidatedGeminiKey(result.normalizedKey, result.modelUsed);
        setGeminiKeyModalOpen(false);
        showToast(
          uiLocale === 'vi'
            ? 'Kích hoạt Gemini API Key thành công! AI Sensei & Gemini TTS đã sẵn sàng.'
            : 'Gemini API key activated! AI Sensei & Gemini TTS are now active.'
        );
        return { ok: true };
      } finally {
        setGeminiKeyValidating(false);
      }
    },
    [uiLocale, showToast]
  );

  const clearGeminiKey = useCallback(() => {
    clearStoredGeminiKey();
    showToast(
      uiLocale === 'vi'
        ? 'Đã xóa Gemini API Key. Giọng đọc đã chuyển về Web Speech API.'
        : 'Removed Gemini API key. Speech output switched to Web Speech API.'
    );
  }, [uiLocale, showToast]);

  const refreshJaVoices = useCallback(async () => {
    await waitForJapaneseVoices(1200);
    const ranked = rankJapaneseBrowserVoices();
    setAvailableJaVoices(ranked);
    return ranked;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    let cancelled = false;
    const syncList = () => {
      if (cancelled) return;
      setAvailableJaVoices(rankJapaneseBrowserVoices());
    };
    void waitForJapaneseVoices(1200).then(syncList);
    window.speechSynthesis.addEventListener?.('voiceschanged', syncList);
    return () => {
      cancelled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncList);
    };
  }, []);

  const setPreferredVoice = useCallback((voice: TtsVoiceName) => {
    setPreferredVoiceState(voice);
  }, []);

  const setWebSpeechVoiceUri = useCallback((uri: string | null) => {
    setWebSpeechVoiceUriState(uri);
    setStoredWebSpeechVoiceUri(uri);
  }, []);

  const applyProgressState = useCallback(
    (
      progress: Omit<UserProgressPayload, 'updatedAt'>,
      options?: { fromRemote?: boolean }
    ) => {
      if (options?.fromRemote) {
        suppressNextCloudSaveRef.current = true;
      }
      const currentWeekKey = getIsoWeekKey();
      const sameWeek = progress.weeklyWeekKey === currentWeekKey;
      setActiveJlpt(progress.activeJlpt);
      setActiveLessonNumberState(progress.activeLessonNumber);
      setCompletedLessons(progress.completedLessons);
      setSrsReviewedCount(progress.srsReviewedCount);
      setStudyTasks(progress.studyTasks);
      setBookmarkedKanji(progress.bookmarkedKanji);
      setLessonDraft(progress.lessonDraft);
      setLessonStats(progress.lessonStats ?? {});
      setWeeklyMinutes(sameWeek ? progress.weeklyMinutes : [0, 0, 0, 0, 0, 0, 0]);
      setWeeklyWeekKey(currentWeekKey);
      setStreakDays(progress.streakDays);
      setLastStudyDate(progress.lastStudyDate);
      setExamBestScore(progress.examBestScore);
      setFuriganaModeState(
        normalizeFuriganaMode(progress.furiganaMode, progress.showFurigana)
      );
      setStudyGoalState(progress.studyGoal === 'conversation' ? 'conversation' : 'jlpt');
      setPlacementProfile(progress.placementProfile ?? null);
      setShowRomaji(progress.showRomaji);
      setAudioEnabled(progress.audioEnabled);
      setSpeechRate(progress.speechRate);
      setPreferredVoiceState(progress.preferredVoice ?? 'Kore');
      setUiLocaleState(progress.uiLocale === 'en' ? 'en' : 'vi');
      if (progress.lastSyncedDeviceLabel) {
        setLastSyncOriginLabel(progress.lastSyncedDeviceLabel);
      }
      currentProgressRef.current = progress;
    },
    []
  );

  const applyOverrides = useCallback((doc: CurriculumOverridesRecord | null) => {
    setCurriculumOverrides(doc);
    void import('@/lib/minna/loader').then(({ setActiveCurriculumOverrides }) => {
      setActiveCurriculumOverrides(doc);
    });
    void import('@/lib/minna/n5-engine').then(({ invalidateN5EngineCache }) => {
      invalidateN5EngineCache();
    });
  }, []);

  const refreshCurriculumOverrides = useCallback(
    async (explicitDoc?: CurriculumOverridesRecord | null) => {
      if (explicitDoc !== undefined) {
        applyOverrides(explicitDoc);
        if (explicitDoc) {
          await saveCurriculumOverridesToIdb(explicitDoc);
        }
        return;
      }
      try {
        const fetched = await fetchCurriculumOverrides();
        applyOverrides(fetched);
        if (fetched) {
          await saveCurriculumOverridesToIdb(fetched);
        }
      } catch {
        const cached = await getCurriculumOverridesFromIdb();
        if (cached) {
          applyOverrides(cached);
        }
      }
    },
    [applyOverrides]
  );

  const refreshPendingQueueCount = useCallback(async (uid: string) => {
    if (!uid) {
      setOfflineSyncPendingCount(0);
      return;
    }
    const ops = await getPendingSyncOpsForUser(uid);
    setOfflineSyncPendingCount(ops.length);
  }, []);

  const precacheOfflineLessons = useCallback(async () => {
    const { precacheAllAvailableLessonsToIdb } = await import('@/lib/minna/loader');
    const count = await precacheAllAvailableLessonsToIdb((curr) => {
      setOfflineCachedCount(curr);
    });
    setOfflineCachedCount(count);
    return count;
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const hydrateFromUser = useCallback(
    async (user: User, accessToken: string | null) => {
      setAuthError(null);
      try {
        // 0A. Anonymous Guest Trial (Option 1 Local-First: zero Firestore reads/writes)
        if (user.isAnonymous) {
          setIsEmailUnverified(false);
          const cachedSnapshot = await getLearnerSnapshotFromIdb(user.uid).catch(() => null);
          let localStorageProgress: Omit<UserProgressPayload, 'updatedAt'> | null = null;
          if (!cachedSnapshot && typeof window !== 'undefined') {
            try {
              const raw = window.localStorage.getItem(`koto_state_v2_${user.uid}`);
              if (raw) {
                localStorageProgress = JSON.parse(raw) as Omit<UserProgressPayload, 'updatedAt'>;
              }
            } catch {
              localStorageProgress = null;
            }
          }

          const guestProgress =
            cachedSnapshot?.progress ??
            localStorageProgress ??
            createZeroProgressPayload(user.uid, getIsoWeekKey());
          const guestCards = cachedSnapshot?.srsCards ?? [];
          const guestAttempts = cachedSnapshot?.examAttempts ?? [];
          const guestSessions = cachedSnapshot?.senseiSessions ?? [];
          const guestWritings = cachedSnapshot?.writingSubmissions ?? [];
          const localOverrides = await getCurriculumOverridesFromIdb().catch(() => null);

          setFirebaseUser(user);
          setUserAccount({
            uid: user.uid,
            displayName: uiLocaleRef.current === 'vi' ? 'Khách học thử' : 'Guest Learner',
            role: 'student',
            status: 'active',
            activeLessonNumber: guestProgress.activeLessonNumber,
            completedLessonsCount: guestProgress.completedLessons.length,
          });
          setUserEmail('');
          setUserPhotoUrl('');
          setHasOAuthToken(false);
          setOAuthTokenExpiresAtMs(null);
          setSrsCards(guestCards);
          setSrsNowMs(Date.now());
          setExamAttempts(guestAttempts);
          setSenseiSessions(guestSessions);
          setWritingSubmissions(guestWritings);
          applyProgressState(guestProgress, { fromRemote: true });
          applyOverrides(localOverrides);
          hydratedUidRef.current = user.uid;
          lastSavedProgressSigRef.current = '';
          lastSyncedAccountMetaRef.current = '';
          setOfflineSyncPendingCount(0);
          return;
        }

        // 0B. Verify token claims match firestore.rules isSignedIn() (email_verified == true) before touching Firestore
        const claims = await getAuthTokenClaims(user);
        if (!claims.emailVerified) {
          hydratedUidRef.current = null;
          setFirebaseUser(user);
          setIsEmailUnverified(true);
          setUserAccount(null);
          setUserEmail(user.email || '');
          setUserPhotoUrl(user.photoURL || '');
          setHasOAuthToken(false);
          setOAuthTokenExpiresAtMs(null);
          setSrsCards([]);
          setExamAttempts([]);
          setSenseiSessions([]);
          setWritingSubmissions([]);
          applyOverrides(null);
          return;
        }

        setIsEmailUnverified(false);

        // 1. Always inspect users/{uid} FIRST so pending/suspended accounts execute zero subcollection or override reads
        const { account, privateProfile, progress } = await ensureUserProvisioned(user);

        if (account.status !== 'active') {
          if (account.status === 'suspended' && typeof window !== 'undefined') {
            try {
              window.localStorage.removeItem(`koto_state_v2_${user.uid}`);
            } catch {
              // Ignore
            }
            await clearLearnerOfflineData(user.uid);
            setOfflineSyncPendingCount(0);
          }

          setFirebaseUser(user);
          setUserAccount(account);
          setUserEmail(privateProfile.email);
          setUserPhotoUrl(privateProfile.photoURL);
          const tokenMeta = getSheetsTokenMeta();
          setHasOAuthToken(Boolean(accessToken || tokenMeta.token));
          setOAuthTokenExpiresAtMs(tokenMeta.expiresAtMs);
          setSrsCards([]);
          setExamAttempts([]);
          setSenseiSessions([]);
          setWritingSubmissions([]);
          applyProgressState(createZeroProgressPayload(user.uid, getIsoWeekKey()), {
            fromRemote: true,
          });
          applyOverrides(null);
          hydratedUidRef.current = user.uid;
          lastSavedProgressSigRef.current = '';
          lastSyncedAccountMetaRef.current = '';
          return;
        }

        // 2. Active user: check 30-minute IDB TTL cache for curriculumOverrides before querying Firestore
        const OVERRIDES_TTL_MS = 30 * 60 * 1000;
        const cachedOverridesMeta = await getCurriculumOverridesFromIdbWithMeta().catch(
          () => null
        );
        const overridesFresh =
          Boolean(cachedOverridesMeta) &&
          Date.now() - (cachedOverridesMeta?.savedAt ?? 0) < OVERRIDES_TTL_MS;

        const [
          fetchedCards,
          fetchedAttempts,
          fetchedSessions,
          fetchedWritings,
          fetchedOverrides,
        ] = await Promise.all([
          fetchUserSrsCards(user.uid),
          fetchUserExamAttempts(user.uid),
          fetchUserSenseiSessions(user.uid),
          fetchUserWritingSubmissions(user.uid).catch(() => []),
          overridesFresh
            ? Promise.resolve(cachedOverridesMeta?.value ?? null)
            : fetchCurriculumOverrides().catch(() => null),
        ]);

        let finalSrsCards = fetchedCards;
        if (progress.srsQueue && progress.srsQueue.length > 0) {
          finalSrsCards = await migrateLegacySrsQueueToSubcollection(
            user.uid,
            progress.srsQueue,
            fetchedCards
          );
        }

        const pendingOps = await getPendingSyncOpsForUser(user.uid);
        const cachedSnapshot = await getLearnerSnapshotFromIdb(user.uid);

        const effectiveProgress = cachedSnapshot
          ? mergeProgressPayloads(cachedSnapshot.progress, progress)
          : progress;
        const effectiveCards = cachedSnapshot
          ? mergeSrsCards(cachedSnapshot.srsCards, finalSrsCards)
          : finalSrsCards;
        const effectiveAttempts = cachedSnapshot
          ? mergeExamAttempts(cachedSnapshot.examAttempts, fetchedAttempts)
          : fetchedAttempts;
        const effectiveSessions = cachedSnapshot
          ? mergeSenseiSessions(cachedSnapshot.senseiSessions, fetchedSessions)
          : fetchedSessions;
        const effectiveWritings = cachedSnapshot?.writingSubmissions
          ? mergeWritingSubmissions(cachedSnapshot.writingSubmissions, fetchedWritings)
          : fetchedWritings;

        setFirebaseUser(user);
        setUserAccount(account);
        setUserEmail(privateProfile.email);
        setUserPhotoUrl(privateProfile.photoURL);
        const tokenMeta = getSheetsTokenMeta();
        setHasOAuthToken(Boolean(accessToken || tokenMeta.token));
        setOAuthTokenExpiresAtMs(tokenMeta.expiresAtMs);
        setSrsCards(effectiveCards);
        setSrsNowMs(Date.now());
        setExamAttempts(effectiveAttempts);
        setSenseiSessions(effectiveSessions);
        setWritingSubmissions(effectiveWritings);
        applyProgressState(effectiveProgress, { fromRemote: true });
        lastSyncedAccountMetaRef.current = `${account.displayName || user.displayName || 'KOTO Learner'}|${effectiveProgress.activeLessonNumber}|${effectiveProgress.completedLessons.length}`;
        hydratedUidRef.current = user.uid;
        lastSubcollectionPullAtMsRef.current = Date.now();
        setLastCloudSyncAtMs(Date.now());

        if (fetchedOverrides) {
          applyOverrides(fetchedOverrides);
          if (!overridesFresh) {
            await saveCurriculumOverridesToIdb(fetchedOverrides);
          }
        } else {
          const fallbackOverrides =
            cachedOverridesMeta?.value ?? (await getCurriculumOverridesFromIdb());
          applyOverrides(fallbackOverrides);
        }

        await saveLearnerSnapshotToIdb({
          uid: user.uid,
          progress: effectiveProgress,
          srsCards: effectiveCards,
          examAttempts: effectiveAttempts,
          senseiSessions: effectiveSessions,
          writingSubmissions: effectiveWritings,
          savedAt: Date.now(),
        });
        setOfflineSyncPendingCount(pendingOps.length);
      } catch (err) {
        const errMsg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
        const isPermissionOrAuthError =
          errMsg.includes('permission-denied') ||
          errMsg.includes('missing or insufficient permissions') ||
          errMsg.includes('unauthenticated');
        const isNetworkOffline =
          (typeof navigator !== 'undefined' && !navigator.onLine) ||
          errMsg.includes('client is offline') ||
          errMsg.includes('unavailable') ||
          errMsg.includes('network');

        const offlineSnap =
          !isPermissionOrAuthError && isNetworkOffline
            ? await getLearnerSnapshotFromIdb(user.uid)
            : null;
        const offlineOverrides = offlineSnap ? await getCurriculumOverridesFromIdb() : null;

        if (offlineSnap) {
          setFirebaseUser(user);
          setIsEmailUnverified(false);
          setUserAccount({
            uid: user.uid,
            displayName: user.displayName || 'KOTO Learner',
            role: 'student',
            status: 'active',
            activeLessonNumber: offlineSnap.progress.activeLessonNumber,
            completedLessonsCount: offlineSnap.progress.completedLessons.length,
          });
          setUserEmail(user.email || '');
          setUserPhotoUrl(user.photoURL || '');
          setSrsCards(offlineSnap.srsCards);
          setSrsNowMs(Date.now());
          setExamAttempts(offlineSnap.examAttempts);
          setSenseiSessions(offlineSnap.senseiSessions);
          setWritingSubmissions(offlineSnap.writingSubmissions ?? []);
          applyProgressState(offlineSnap.progress, { fromRemote: true });
          applyOverrides(offlineOverrides);
          hydratedUidRef.current = user.uid;
          await refreshPendingQueueCount(user.uid);
        } else {
          console.error('Failed to provision/hydrate user:', err);
          const isViLocale = uiLocaleRef.current === 'vi';
          setAuthError(
            err instanceof Error
              ? isViLocale
                ? 'Không thể đồng bộ tài khoản học viên KOTO với Firestore. Vui lòng kiểm tra kết nối hoặc quyền truy cập rồi thử lại.'
                : 'Unable to sync your KOTO learner account with Firestore. Please check your connection or permissions and try again.'
              : isViLocale
                ? 'Đồng bộ xác thực thất bại.'
                : 'Authentication sync failed.'
          );
        }
      } finally {
        setAuthLoading(false);
      }
    },
    [applyOverrides, applyProgressState, refreshPendingQueueCount]
  );

  // Subscribe to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, accessToken) => {
        void hydrateFromUser(user, accessToken);
      },
      () => {
        hydratedUidRef.current = null;
        setFirebaseUser(null);
        setUserAccount(null);
        setUserEmail('');
        setUserPhotoUrl('');
        setIsEmailUnverified(false);
        setHasOAuthToken(false);
        setOAuthTokenExpiresAtMs(null);
        setRoute('dashboard');
        setSrsCards([]);
        setExamAttempts([]);
        setSenseiSessions([]);
        setWritingSubmissions([]);
        applyProgressState(createZeroProgressPayload('', getIsoWeekKey()), {
          fromRemote: true,
        });
        setAuthLoading(false);
      }
    );
    return () => unsubscribe();
  }, [hydrateFromUser, applyProgressState]);

  const signInWithGoogle = useCallback(
    async (forceConsent = false) => {
      setAuthError(null);
      setAuthLoading(true);
      try {
        const { user, accessToken } = await googleSignIn(forceConsent);
        await hydrateFromUser(user, accessToken);
        const tokenMeta = getSheetsTokenMeta();
        setHasOAuthToken(Boolean(accessToken || tokenMeta.token));
        setOAuthTokenExpiresAtMs(tokenMeta.expiresAtMs);
      } catch (err) {
        const info = localizeFirebaseAuthError(err, uiLocale);
        setAuthError(info.message);
        setAuthLoading(false);
      }
    },
    [hydrateFromUser, uiLocale]
  );

  const signInWithEmailAccount = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      setAuthError(null);
      setAuthLoading(true);
      try {
        const { user, accessToken } = await signInWithEmail(email, password);
        await hydrateFromUser(user, accessToken);
        return { ok: true };
      } catch (err) {
        const info = localizeFirebaseAuthError(err, uiLocale);
        setAuthError(info.message);
        setAuthLoading(false);
        return {
          ok: false,
          error: info.message,
          errorCode: info.code,
          isProviderDisabled: info.isProviderDisabled,
        };
      }
    },
    [hydrateFromUser, uiLocale]
  );

  const registerWithEmailAccount = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string
    ): Promise<AuthActionResult> => {
      setAuthError(null);
      setAuthLoading(true);
      try {
        const { user, accessToken } = await registerWithEmail(email, password, displayName);
        await hydrateFromUser(user, accessToken);
        showToast(
          uiLocale === 'vi'
            ? 'Đã gửi email xác minh! Vui lòng kiểm tra hộp thư đến hoặc thư rác.'
            : 'Verification email sent! Please check your inbox or spam folder.'
        );
        return { ok: true };
      } catch (err) {
        const info = localizeFirebaseAuthError(err, uiLocale);
        setAuthError(info.message);
        setAuthLoading(false);
        return {
          ok: false,
          error: info.message,
          errorCode: info.code,
          isProviderDisabled: info.isProviderDisabled,
        };
      }
    },
    [hydrateFromUser, showToast, uiLocale]
  );

  const resendEmailVerification = useCallback(async (): Promise<AuthActionResult> => {
    try {
      await resendVerificationEmail();
      showToast(
        uiLocale === 'vi'
          ? 'Đã gửi lại liên kết xác minh tới email của bạn.'
          : 'Verification link re-sent to your email.'
      );
      return { ok: true };
    } catch (err) {
      const info = localizeFirebaseAuthError(err, uiLocale);
      setAuthError(info.message);
      return { ok: false, error: info.message, errorCode: info.code };
    }
  }, [showToast, uiLocale]);

  const sendPasswordResetLink = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      try {
        await sendPasswordReset(email);
        showToast(
          uiLocale === 'vi'
            ? 'Nếu email đã đăng ký, liên kết đặt lại mật khẩu đã được gửi.'
            : 'If an account exists for that email, a password reset link has been sent.'
        );
        return { ok: true };
      } catch (err) {
        const info = localizeFirebaseAuthError(err, uiLocale);
        return {
          ok: false,
          error: info.message,
          errorCode: info.code,
          isProviderDisabled: info.isProviderDisabled,
        };
      }
    },
    [showToast, uiLocale]
  );

  const checkEmailVerificationStatus = useCallback(async (): Promise<{
    verified: boolean;
    error?: string;
  }> => {
    setAuthLoading(true);
    try {
      const reloaded = await reloadCurrentAuthUser();
      if (reloaded && reloaded.emailVerified) {
        await hydrateFromUser(reloaded, getAccessToken());
        showToast(
          uiLocale === 'vi'
            ? 'Email đã xác minh thành công!'
            : 'Email verified successfully!'
        );
        return { verified: true };
      }
      setAuthLoading(false);
      return {
        verified: false,
        error:
          uiLocale === 'vi'
            ? 'Email chưa được xác minh. Hãy bấm vào liên kết trong hộp thư rồi thử lại.'
            : 'Email is not verified yet. Click the link in your inbox and try again.',
      };
    } catch (err) {
      setAuthLoading(false);
      const info = localizeFirebaseAuthError(err, uiLocale);
      return { verified: false, error: info.message };
    }
  }, [hydrateFromUser, showToast, uiLocale]);

  const startGuestTrial = useCallback(async (): Promise<AuthActionResult> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const { user, accessToken } = await signInAsGuest();
      await hydrateFromUser(user, accessToken);
      showToast(
        uiLocale === 'vi'
          ? 'Đã vào chế độ Học thử (Lưu cục bộ trên trình duyệt).'
          : 'Entered Guest Trial mode (Saved locally on this browser).'
      );
      return { ok: true };
    } catch (err) {
      const info = localizeFirebaseAuthError(err, uiLocale);
      setAuthError(info.message);
      setAuthLoading(false);
      return {
        ok: false,
        error: info.message,
        errorCode: info.code,
        isProviderDisabled: info.isProviderDisabled,
      };
    }
  }, [hydrateFromUser, showToast, uiLocale]);

  const upgradeAccountWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    setAuthError(null);
    try {
      const linked = await linkCurrentUserWithGoogle();
      await hydrateFromUser(linked, getAccessToken());
      showToast(
        uiLocale === 'vi'
          ? 'Đã liên kết tài khoản Google và giữ nguyên tiến độ học thử!'
          : 'Linked Google account and preserved your guest progress!'
      );
      return { ok: true };
    } catch (err) {
      const info = localizeFirebaseAuthError(err, uiLocale);
      return {
        ok: false,
        error: info.message,
        errorCode: info.code,
        isProviderDisabled: info.isProviderDisabled,
      };
    }
  }, [hydrateFromUser, showToast, uiLocale]);

  const upgradeAccountWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string
    ): Promise<AuthActionResult> => {
      setAuthError(null);
      try {
        const linked = await linkCurrentUserWithEmail(email, password, displayName);
        await hydrateFromUser(linked, getAccessToken());
        showToast(
          uiLocale === 'vi'
            ? 'Đã liên kết Email & gửi thư xác minh. Tiến độ học thử vẫn được bảo toàn!'
            : 'Linked Email & sent verification. Your guest progress is preserved!'
        );
        return { ok: true };
      } catch (err) {
        const info = localizeFirebaseAuthError(err, uiLocale);
        return {
          ok: false,
          error: info.message,
          errorCode: info.code,
          isProviderDisabled: info.isProviderDisabled,
        };
      }
    },
    [hydrateFromUser, showToast, uiLocale]
  );

  const linkGoogleToCurrentAccount = useCallback(async (): Promise<AuthActionResult> => {
    try {
      const linked = await linkCurrentUserWithGoogle();
      setFirebaseUser(linked);
      await hydrateFromUser(linked, getAccessToken());
      showToast(
        uiLocale === 'vi'
          ? 'Đã liên kết Google vào tài khoản hiện tại.'
          : 'Linked Google sign-in to your account.'
      );
      return { ok: true };
    } catch (err) {
      const info = localizeFirebaseAuthError(err, uiLocale);
      return {
        ok: false,
        error: info.message,
        errorCode: info.code,
        isProviderDisabled: info.isProviderDisabled,
      };
    }
  }, [hydrateFromUser, showToast, uiLocale]);

  const linkEmailToCurrentAccount = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string
    ): Promise<AuthActionResult> => {
      try {
        const linked = await linkCurrentUserWithEmail(email, password, displayName);
        setFirebaseUser(linked);
        await hydrateFromUser(linked, getAccessToken());
        showToast(
          uiLocale === 'vi'
            ? 'Đã liên kết đăng nhập Email & mật khẩu.'
            : 'Linked Email & Password sign-in.'
        );
        return { ok: true };
      } catch (err) {
        const info = localizeFirebaseAuthError(err, uiLocale);
        return {
          ok: false,
          error: info.message,
          errorCode: info.code,
          isProviderDisabled: info.isProviderDisabled,
        };
      }
    },
    [hydrateFromUser, showToast, uiLocale]
  );

  const reauthenticateGoogleForSensitiveAction = useCallback(async (): Promise<AuthActionResult> => {
    try {
      await reauthenticateWithGooglePopup();
      lastSensitiveReauthAtMsRef.current = Date.now();
      return { ok: true };
    } catch (err) {
      const info = localizeFirebaseAuthError(err, uiLocale);
      return { ok: false, error: info.message, errorCode: info.code };
    }
  }, [uiLocale]);

  const reauthenticatePasswordForSensitiveAction = useCallback(
    async (password: string): Promise<AuthActionResult> => {
      try {
        await reauthenticateWithEmailPassword(password);
        lastSensitiveReauthAtMsRef.current = Date.now();
        return { ok: true };
      } catch (err) {
        const info = localizeFirebaseAuthError(err, uiLocale);
        return { ok: false, error: info.message, errorCode: info.code };
      }
    },
    [uiLocale]
  );

  const authorizeSheetsOAuth = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
    errorCode?: string;
  }> => {
    const res = await authorizeGoogleSheets();
    if (res.ok && res.accessToken) {
      setHasOAuthToken(true);
      setOAuthTokenExpiresAtMs(res.expiresAtMs);
      showToast(
        uiLocale === 'vi'
          ? 'Đã cấp quyền Google Sheets (~55 phút trong bộ nhớ).'
          : 'Google Sheets OAuth authorized (~55 min in memory).'
      );
      return { ok: true };
    }
    setHasOAuthToken(false);
    setOAuthTokenExpiresAtMs(null);
    return {
      ok: false,
      errorCode: res.errorCode,
      error: res.errorMessage,
    };
  }, [showToast, uiLocale]);

  const invalidateSheetsToken = useCallback(() => {
    clearSheetsAccessToken();
    setHasOAuthToken(false);
    setOAuthTokenExpiresAtMs(null);
  }, []);

  const signOut = useCallback(async () => {
    const currentLocale = uiLocale;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    hydratedUidRef.current = null;
    await signOutUser();
    setFirebaseUser(null);
    setUserAccount(null);
    setUserEmail('');
    setUserPhotoUrl('');
    setIsEmailUnverified(false);
    setHasOAuthToken(false);
    setOAuthTokenExpiresAtMs(null);
    setRoute('dashboard');
    applyProgressState(createZeroProgressPayload(''));
    showToast(
      currentLocale === 'vi' ? 'Đã đăng xuất khỏi KOTO.' : 'Signed out of KOTO.'
    );
  }, [applyProgressState, showToast, uiLocale]);

  const refreshAccountStatus = useCallback(async () => {
    if (!firebaseUser || firebaseUser.isAnonymous) return;
    setAuthLoading(true);
    try {
      const fresh = await refreshUserAccount(firebaseUser.uid);
      if (fresh) {
        if (fresh.status === 'active' && userAccount?.status !== 'active') {
          await hydrateFromUser(firebaseUser, getAccessToken());
        } else {
          setUserAccount(fresh);
        }
        showToast(
          uiLocale === 'vi'
            ? `Trạng thái tài khoản: ${fresh.status.toUpperCase()}`
            : `Account status: ${fresh.status.toUpperCase()}`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : uiLocale === 'vi'
            ? 'Không thể cập nhật trạng thái.'
            : 'Unable to refresh status.'
      );
    } finally {
      setAuthLoading(false);
    }
  }, [firebaseUser, userAccount, hydrateFromUser, showToast, uiLocale]);

  const srsMasteredCount = srsCards.filter(isSrsCardMastered).length;

  const pullAndMergeSubcollections = useCallback(
    async (uid: string, force = false) => {
      if (!uid || !isOnline || userAccount?.status !== 'active' || firebaseUser?.isAnonymous) return;
      const now = Date.now();
      // Free-tier quota optimization: 10-minute cooldown on passive focus/visible refreshes
      if (!force && now - lastSubcollectionPullAtMsRef.current < 600_000) return;
      lastSubcollectionPullAtMsRef.current = now;

      try {
        const [cards, attempts, sessions, writings] = await Promise.all([
          fetchUserSrsCards(uid),
          fetchUserExamAttempts(uid),
          fetchUserSenseiSessions(uid),
          fetchUserWritingSubmissions(uid).catch(() => []),
        ]);

        const mergedCards = mergeSrsCards(srsCardsRef.current, cards);
        const mergedAttempts = mergeExamAttempts(examAttemptsRef.current, attempts);
        const mergedSessions = mergeSenseiSessions(senseiSessionsRef.current, sessions);
        const mergedWritings = mergeWritingSubmissions(
          writingSubmissionsRef.current,
          writings
        );

        setSrsCards(mergedCards);
        setExamAttempts(mergedAttempts);
        setSenseiSessions(mergedSessions);
        setWritingSubmissions(mergedWritings);
        setLastCloudSyncAtMs(Date.now());
      } catch (err) {
        console.warn('Subcollection delta pull skipped:', err);
      }
    },
    [firebaseUser?.isAnonymous, isOnline, userAccount?.status]
  );

  // Live multi-device progress listener + same-browser BroadcastChannel + focus refresh
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid || userAccount?.status !== 'active' || firebaseUser?.isAnonymous) return;

    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel('koto_sync_v1');
        broadcastChannelRef.current = channel;
        channel.onmessage = (ev) => {
          const msg = ev.data as {
            type?: string;
            uid?: string;
            progress?: Omit<UserProgressPayload, 'updatedAt'>;
          };
          if (msg?.type === 'progress' && msg.uid === uid && msg.progress) {
            const current = currentProgressRef.current;
            const merged = current
              ? mergeProgressPayloads(current, msg.progress)
              : msg.progress;
            applyProgressState(merged, { fromRemote: true });
          }
        };
      } catch {
        channel = null;
      }
    }

    const unsubscribeSnapshot = subscribeToUserProgress(uid, (remoteProgress) => {
      const remoteTs = remoteProgress.progressUpdatedAtMs ?? 0;
      const isOwnEcho =
        remoteProgress.lastSyncedDeviceId === syncDeviceInfo.deviceId &&
        remoteTs <= lastLocalMutationAtMsRef.current;
      if (isOwnEcho) return;

      const current = currentProgressRef.current;
      const merged = current
        ? mergeProgressPayloads(current, remoteProgress)
        : remoteProgress;
      applyProgressState(merged, { fromRemote: true });
      setLastCloudSyncAtMs(Date.now());
      if (remoteProgress.lastSyncedDeviceLabel) {
        setLastSyncOriginLabel(remoteProgress.lastSyncedDeviceLabel);
      }
      void pullAndMergeSubcollections(uid, false);
    });

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void pullAndMergeSubcollections(uid, false);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      unsubscribeSnapshot();
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      if (channel) {
        channel.close();
        if (broadcastChannelRef.current === channel) {
          broadcastChannelRef.current = null;
        }
      }
    };
  }, [
    firebaseUser?.uid,
    firebaseUser?.isAnonymous,
    userAccount?.status,
    syncDeviceInfo.deviceId,
    applyProgressState,
    pullAndMergeSubcollections,
  ]);

  // Debounced per-user persistence to localStorage + IndexedDB + BroadcastChannel + Firestore
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid || hydratedUidRef.current !== uid) return;

    const isFromRemote = suppressNextCloudSaveRef.current;
    if (isFromRemote) {
      suppressNextCloudSaveRef.current = false;
    } else {
      lastLocalMutationAtMsRef.current = Date.now();
    }

    const logicalTimestamp = isFromRemote
      ? currentProgressRef.current?.progressUpdatedAtMs || Date.now()
      : lastLocalMutationAtMsRef.current;

    const payload: Omit<UserProgressPayload, 'updatedAt'> = {
      uid,
      activeJlpt,
      activeLessonNumber,
      completedLessons,
      srsQueue: [],
      srsReviewedCount,
      srsMasteredCount,
      studyTasks,
      bookmarkedKanji,
      lessonDraft,
      lessonStats,
      weeklyMinutes,
      weeklyWeekKey,
      streakDays,
      lastStudyDate,
      examBestScore,
      showFurigana,
      furiganaMode,
      studyGoal,
      ...(placementProfile ? { placementProfile } : {}),
      showRomaji,
      audioEnabled,
      speechRate,
      preferredVoice,
      progressUpdatedAtMs: logicalTimestamp,
      lastSyncedDeviceId: isFromRemote
        ? currentProgressRef.current?.lastSyncedDeviceId || syncDeviceInfo.deviceId
        : syncDeviceInfo.deviceId,
      lastSyncedDeviceLabel: isFromRemote
        ? currentProgressRef.current?.lastSyncedDeviceLabel || syncDeviceInfo.deviceLabel
        : syncDeviceInfo.deviceLabel,
      uiLocale,
    };

    currentProgressRef.current = payload;

    const progressSig = JSON.stringify({
      ...payload,
      progressUpdatedAtMs: 0,
      lastSyncedDeviceId: '',
      lastSyncedDeviceLabel: '',
    });

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(`koto_state_v2_${uid}`, JSON.stringify(payload));
      } catch {
        // Ignore storage quota issues
      }
      void saveLearnerSnapshotToIdb({
        uid,
        progress: payload,
        srsCards: srsCardsRef.current,
        examAttempts: examAttemptsRef.current,
        senseiSessions: senseiSessionsRef.current,
        writingSubmissions: writingSubmissionsRef.current,
        savedAt: Date.now(),
      });
    }

    if (isFromRemote) {
      lastSavedProgressSigRef.current = progressSig;
      return;
    }

    try {
      broadcastChannelRef.current?.postMessage({
        type: 'progress',
        uid,
        progress: payload,
      });
    } catch {
      // Ignore BroadcastChannel errors
    }

    if (userAccount?.status !== 'active' || firebaseUser.isAnonymous) return;
    if (progressSig === lastSavedProgressSigRef.current) return;

    const displayName = userAccount.displayName || firebaseUser.displayName || 'KOTO Learner';
    const accountMetaSig = `${displayName}|${payload.activeLessonNumber}|${payload.completedLessons.length}`;
    const skipUserSummaryUpdate = accountMetaSig === lastSyncedAccountMetaRef.current;

    if (!isOnline) {
      void enqueuePendingSync({
        uid,
        kind: 'progress',
        entityId: 'main',
        payload,
        displayName,
      }).then(() => refreshPendingQueueCount(uid));
      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      setIsSavingCloud(true);
      void saveUserProgressToFirestore(uid, payload, displayName, skipUserSummaryUpdate)
        .then(() => {
          lastSavedProgressSigRef.current = progressSig;
          lastSyncedAccountMetaRef.current = accountMetaSig;
          setLastCloudSyncAtMs(Date.now());
          setLastSyncOriginLabel(syncDeviceInfo.deviceLabel);
        })
        .catch((err) => {
          console.error('Background progress save failed:', err);
          void enqueuePendingSync({
            uid,
            kind: 'progress',
            entityId: 'main',
            payload,
            displayName,
          }).then(() => refreshPendingQueueCount(uid));
        })
        .finally(() => {
          setIsSavingCloud(false);
        });
    }, 1800);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [
    firebaseUser,
    userAccount,
    isOnline,
    activeJlpt,
    activeLessonNumber,
    completedLessons,
    srsReviewedCount,
    srsMasteredCount,
    studyTasks,
    bookmarkedKanji,
    lessonDraft,
    lessonStats,
    weeklyMinutes,
    weeklyWeekKey,
    streakDays,
    lastStudyDate,
    examBestScore,
    showFurigana,
    furiganaMode,
    studyGoal,
    placementProfile,
    showRomaji,
    audioEnabled,
    speechRate,
    preferredVoice,
    uiLocale,
    syncDeviceInfo.deviceId,
    syncDeviceInfo.deviceLabel,
    refreshPendingQueueCount,
  ]);

  const syncPendingOfflineData = useCallback(async () => {
    const uid = firebaseUser?.uid;
    if (
      !uid ||
      !isOnline ||
      userAccount?.status !== 'active' ||
      firebaseUser?.isAnonymous ||
      syncingRef.current
    ) {
      return;
    }
    syncingRef.current = true;
    setIsSyncingOffline(true);
    try {
      const ops = await getPendingSyncOpsForUser(uid);
      const fallbackDisplayName =
        userAccount.displayName || firebaseUser.displayName || 'KOTO Learner';

      if (ops.length > 0) {
        const { completedKeys, mergedProgress } = await batchSyncPendingOpsToFirestore(
          uid,
          ops,
          fallbackDisplayName
        );
        if (mergedProgress) {
          applyProgressState(mergedProgress, { fromRemote: true });
        }
        if (completedKeys.length > 0) {
          await removePendingSyncKeys(completedKeys);
          const remaining = await getPendingSyncOpsForUser(uid);
          setOfflineSyncPendingCount(remaining.length);
          setLastCloudSyncAtMs(Date.now());
          showToast(
            uiLocale === 'vi'
              ? `Đã gộp & đồng bộ ${completedKeys.length} thay đổi offline lên Firestore!`
              : `Merged & synced ${completedKeys.length} offline updates to Firestore!`
          );
        }
      } else {
        setOfflineSyncPendingCount(0);
      }

      await pullAndMergeSubcollections(uid, true);
    } finally {
      syncingRef.current = false;
      setIsSyncingOffline(false);
    }
  }, [
    firebaseUser?.uid,
    firebaseUser?.displayName,
    firebaseUser?.isAnonymous,
    isOnline,
    userAccount?.displayName,
    userAccount?.status,
    applyProgressState,
    pullAndMergeSubcollections,
    showToast,
    uiLocale,
  ]);

  // Auto-precache all available Minna lessons (N5 + N4 Unit 6) into IndexedDB and count cached lessons
  useEffect(() => {
    if (userAccount?.status !== 'active') return;
    let cancelled = false;
    void getAllCachedLessonNumbersFromIdb().then((keys) => {
      if (!cancelled) {
        setOfflineCachedCount(keys.length);
      }
      if (keys.length < AVAILABLE_LESSONS_COUNT) {
        void import('@/lib/minna/loader').then(({ precacheAllAvailableLessonsToIdb }) =>
          precacheAllAvailableLessonsToIdb((curr) => {
            if (!cancelled) setOfflineCachedCount(curr);
          })
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userAccount?.status]);

  // Auto-flush pending offline Firestore sync queue upon reconnection
  useEffect(() => {
    if (
      !isOnline ||
      !firebaseUser?.uid ||
      firebaseUser.isAnonymous ||
      userAccount?.status !== 'active'
    ) {
      return;
    }
    const timer = setTimeout(() => {
      void syncPendingOfflineData();
    }, 0);
    return () => clearTimeout(timer);
  }, [firebaseUser?.uid, firebaseUser?.isAnonymous, isOnline, syncPendingOfflineData, userAccount?.status]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const recordStudyActivity = useCallback(
    (minutesToAdd: number) => {
      const todayKey = getLocalDateKey();
      const yesterdayKey = getYesterdayKey();
      const currentWeekKey = getIsoWeekKey();
      const dayIdx = getMonBasedDayIndex();

      setWeeklyMinutes((prev) => {
        const base =
          weeklyWeekKey === currentWeekKey && prev.length === 7
            ? [...prev]
            : [0, 0, 0, 0, 0, 0, 0];
        base[dayIdx] = Math.min(600, (base[dayIdx] || 0) + minutesToAdd);
        return base;
      });
      if (weeklyWeekKey !== currentWeekKey) {
        setWeeklyWeekKey(currentWeekKey);
      }

      setStreakDays((prev) => {
        if (lastStudyDate === todayKey) return Math.max(1, prev);
        if (lastStudyDate === yesterdayKey) return prev + 1;
        return 1;
      });
      setLastStudyDate(todayKey);
    },
    [lastStudyDate, weeklyWeekKey]
  );

  const unlockAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
    } catch {
      // Ignore AudioContext unlock errors
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    speechSessionRef.current += 1;
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.onended = null;
        activeSourceRef.current.stop();
        activeSourceRef.current.disconnect();
      } catch {
        // Ignore stop errors
      }
      activeSourceRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // Ignore reset errors
      }
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      try {
        URL.revokeObjectURL(objectUrlRef.current);
      } catch {
        // Ignore revoke errors
      }
      objectUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel error
      }
    }
    setSpeakingText(null);
    setActiveDialogueTurn(null);
    setAbCompareActive(false);
  }, []);

  const playClipBuffer = useCallback(
    async (clip: AudioClipData, rate: number, sessionId: number): Promise<boolean> => {
      if (typeof window === 'undefined' || speechSessionRef.current !== sessionId) {
        return false;
      }

      const ctx = audioCtxRef.current;
      if (ctx && ctx.state !== 'closed') {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          const audioBuffer = await ctx.decodeAudioData(clip.data.slice(0));
          if (speechSessionRef.current !== sessionId) return false;

          return await new Promise<boolean>((resolve) => {
            try {
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.playbackRate.value = rate;
              source.connect(ctx.destination);
              activeSourceRef.current = source;

              source.onended = () => {
                if (activeSourceRef.current === source) {
                  activeSourceRef.current = null;
                }
                resolve(speechSessionRef.current === sessionId);
              };
              source.start(0);
            } catch {
              activeSourceRef.current = null;
              resolve(false);
            }
          });
        } catch {
          // Fall through to HTMLAudioElement playback
        }
      }

      if (speechSessionRef.current !== sessionId) return false;

      return await new Promise<boolean>((resolve) => {
        try {
          const blob = new Blob([clip.data], { type: clip.mimeType || 'audio/wav' });
          const objectUrl = URL.createObjectURL(blob);
          objectUrlRef.current = objectUrl;
          const audio = new Audio(objectUrl);
          audio.playbackRate = rate;
          audioRef.current = audio;

          const cleanup = (completed: boolean) => {
            if (audioRef.current === audio) audioRef.current = null;
            if (objectUrlRef.current === objectUrl) {
              URL.revokeObjectURL(objectUrl);
              objectUrlRef.current = null;
            }
            resolve(completed);
          };

          audio.onended = () => cleanup(speechSessionRef.current === sessionId);
          audio.onerror = () => cleanup(false);

          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => cleanup(false));
          }
        } catch {
          resolve(false);
        }
      });
    },
    []
  );

  const speakTurnViaWebSpeech = useCallback(
    async (
      turn: KaiwaTurn,
      rate: number,
      sessionId: number,
      totalTurns: number
    ): Promise<boolean> => {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        speechSessionRef.current !== sessionId
      ) {
        return false;
      }

      await waitForJapaneseVoices(1000);
      if (speechSessionRef.current !== sessionId) return false;

      return new Promise<boolean>((resolve) => {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cancel error
        }

        const { voice: chosenVoice, pitch } = pickBestJapaneseVoiceForTurn(
          turn.role,
          totalTurns,
          preferredVoice,
          webSpeechVoiceUri
        );

        let settled = false;
        let keepAliveTimer: number | null = null;
        let safetyTimer: number | null = null;

        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          if (keepAliveTimer !== null) {
            window.clearInterval(keepAliveTimer);
            keepAliveTimer = null;
          }
          if (safetyTimer !== null) {
            window.clearTimeout(safetyTimer);
            safetyTimer = null;
          }
          resolve(ok);
        };

        try {
          const utterance = new SpeechSynthesisUtterance(turn.text);
          utterance.lang = 'ja-JP';
          utterance.rate = rate;
          utterance.pitch = pitch;
          if (chosenVoice) utterance.voice = chosenVoice;

          utterance.onend = () => finish(speechSessionRef.current === sessionId);
          utterance.onerror = () => finish(false);

          // Chrome desktop workaround for utterances > 12s pausing silently
          keepAliveTimer = window.setInterval(() => {
            if (speechSessionRef.current !== sessionId) {
              finish(false);
              return;
            }
            try {
              if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
                window.speechSynthesis.pause();
                window.speechSynthesis.resume();
              }
            } catch {
              // Ignore keep-alive error
            }
          }, 10_000);

          const maxWaitMs = Math.max(8000, Math.min(45_000, turn.text.length * 360));
          safetyTimer = window.setTimeout(() => {
            finish(speechSessionRef.current === sessionId);
          }, maxWaitMs);

          window.speechSynthesis.speak(utterance);
        } catch {
          finish(false);
        }
      });
    },
    [preferredVoice, webSpeechVoiceUri]
  );

  const waitDuringSession = useCallback((ms: number, sessionId: number): Promise<boolean> => {
    if (ms <= 0) return Promise.resolve(speechSessionRef.current === sessionId);
    return new Promise((resolve) => {
      window.setTimeout(() => {
        resolve(speechSessionRef.current === sessionId);
      }, ms);
    });
  }, []);

  const speakDialogueTurns = useCallback(
    async (
      turns: KaiwaTurn[],
      rate: number,
      labelText: string,
      sessionId: number,
      options?: { loop?: boolean; gapMs?: number; explicitAudioUrl?: string }
    ) => {
      if (turns.length === 0) {
        if (speechSessionRef.current === sessionId) {
          setSpeakingText(null);
          setActiveDialogueTurn(null);
        }
        return;
      }

      const personaMeta = getVoicePersonaMeta(preferredVoice);
      const shouldLoop = Boolean(options?.loop);
      const effectiveGapMs = options?.gapMs ?? shadowingGapMs;

      do {
        if (turns.length === 1 && options?.explicitAudioUrl) {
          const { resolveJapaneseAudio } = await import('@/lib/audio-cache');
          if (speechSessionRef.current !== sessionId) return;
          const explicitClip = await resolveJapaneseAudio({
            text: turns[0].text,
            voice: preferredVoice,
            explicitUrl: options.explicitAudioUrl,
          });
          if (speechSessionRef.current !== sessionId) return;
          if (explicitClip) {
            const ok = await playClipBuffer(explicitClip, rate, sessionId);
            if (!ok) {
              setSpeakingText(null);
              setActiveDialogueTurn(null);
              return;
            }
            if (effectiveGapMs > 0 && speechSessionRef.current === sessionId) {
              const alive = await waitDuringSession(effectiveGapMs, sessionId);
              if (!alive) return;
            }
            if (shouldLoop && speechSessionRef.current === sessionId) {
              const aliveLoop = await waitDuringSession(550, sessionId);
              if (!aliveLoop) return;
              continue;
            }
            break;
          }
        }

        for (let idx = 0; idx < turns.length; idx += 1) {
          if (speechSessionRef.current !== sessionId) return;

          const turn = turns[idx];
          setActiveDialogueTurn(turn.index);

          const voice: TtsVoiceName =
            turn.role === 'B' || turns.length <= 1
              ? preferredVoice
              : personaMeta.contrastPair;

          const { prefetchJapaneseAudio, resolveJapaneseAudio } = await import(
            '@/lib/audio-cache'
          );
          if (speechSessionRef.current !== sessionId) return;

          const nextTurn = turns[idx + 1];
          if (nextTurn) {
            const nextVoice: TtsVoiceName =
              nextTurn.role === 'B' || turns.length <= 1
                ? preferredVoice
                : personaMeta.contrastPair;
            prefetchJapaneseAudio(nextTurn.text, nextVoice);
          }

          const clip = await resolveJapaneseAudio({
            text: turn.text,
            voice,
          });
          if (speechSessionRef.current !== sessionId) return;

          let played = false;
          if (clip) {
            played = await playClipBuffer(clip, rate, sessionId);
          }
          if (!played && speechSessionRef.current === sessionId) {
            played = await speakTurnViaWebSpeech(turn, rate, sessionId, turns.length);
          }

          if (speechSessionRef.current !== sessionId) return;
          if (!played) {
            setSpeakingText(null);
            setActiveDialogueTurn(null);
            return;
          }

          if (effectiveGapMs > 0) {
            const alive = await waitDuringSession(effectiveGapMs, sessionId);
            if (!alive) return;
          }
        }

        if (shouldLoop && speechSessionRef.current === sessionId) {
          const aliveLoop = await waitDuringSession(550, sessionId);
          if (!aliveLoop) return;
        }
      } while (shouldLoop && speechSessionRef.current === sessionId);

      if (speechSessionRef.current === sessionId) {
        setSpeakingText((curr) => (curr === labelText ? null : curr));
        setActiveDialogueTurn(null);
      }
    },
    [
      playClipBuffer,
      speakTurnViaWebSpeech,
      preferredVoice,
      shadowingGapMs,
      waitDuringSession,
    ]
  );

  const speakDialogue = useCallback(
    (
      turns: KaiwaTurn[],
      customRate?: number,
      options?: { loop?: boolean; gapMs?: number }
    ) => {
      const fullLabel = turns.map((t) => t.text).join(' ');
      setLastAudioText(fullLabel);
      lastAudioUrlRef.current = undefined;
      if (!audioEnabled) {
        showToast(
          uiLocale === 'vi'
            ? 'Âm thanh đang tắt ở thanh công cụ trên.'
            : 'Audio output is muted in top bar.'
        );
        return;
      }
      unlockAudioContext();
      stopSpeaking();
      const rate = customRate ?? speechRate;
      const sessionId = ++speechSessionRef.current;
      setSpeakingText(fullLabel);
      void speakDialogueTurns(turns, rate, fullLabel, sessionId, {
        loop: options?.loop ?? abLoopActive,
        gapMs: options?.gapMs,
      });
    },
    [
      audioEnabled,
      speechRate,
      abLoopActive,
      showToast,
      stopSpeaking,
      speakDialogueTurns,
      unlockAudioContext,
      uiLocale,
    ]
  );

  const speakJapanese = useCallback(
    (
      text: string,
      customRate?: number,
      audioUrl?: string,
      options?: { loop?: boolean; gapMs?: number }
    ) => {
      setLastAudioText(text);
      lastAudioUrlRef.current = audioUrl;
      if (!audioEnabled) {
        showToast(
          uiLocale === 'vi'
            ? 'Âm thanh đang tắt ở thanh công cụ trên.'
            : 'Audio output is muted in top bar.'
        );
        return;
      }

      const rate = customRate ?? speechRate;
      unlockAudioContext();
      stopSpeaking();
      const sessionId = ++speechSessionRef.current;
      setSpeakingText(text);

      const turns = parseKaiwaDialogue(text);
      void speakDialogueTurns(turns, rate, text, sessionId, {
        loop: options?.loop ?? abLoopActive,
        gapMs: options?.gapMs,
        explicitAudioUrl: audioUrl,
      });
    },
    [
      audioEnabled,
      speechRate,
      abLoopActive,
      showToast,
      stopSpeaking,
      speakDialogueTurns,
      unlockAudioContext,
      uiLocale,
    ]
  );

  const playAbComparison = useCallback(
    (options: {
      text: string;
      turns?: KaiwaTurn[];
      audioUrl?: string;
      userRecordingUrl: string;
      customRate?: number;
    }) => {
      if (!audioEnabled) {
        showToast(
          uiLocale === 'vi'
            ? 'Âm thanh đang tắt ở thanh công cụ trên.'
            : 'Audio output is muted in top bar.'
        );
        return;
      }
      unlockAudioContext();
      stopSpeaking();
      const rate = options.customRate ?? speechRate;
      const sessionId = ++speechSessionRef.current;
      setAbCompareActive(true);
      setSpeakingText(options.text);

      void (async () => {
        const turns =
          options.turns && options.turns.length > 0
            ? options.turns
            : parseKaiwaDialogue(options.text);

        await speakDialogueTurns(turns, rate, options.text, sessionId, {
          loop: false,
          gapMs: 0,
          explicitAudioUrl: options.audioUrl,
        });
        if (speechSessionRef.current !== sessionId) return;

        // Re-assert speaking state before playing learner's take after 350ms gap
        setSpeakingText(options.text);
        const stillAlive = await waitDuringSession(350, sessionId);
        if (!stillAlive) return;

        await new Promise<void>((resolve) => {
          try {
            const userAudio = new Audio(options.userRecordingUrl);
            audioRef.current = userAudio;
            const finish = () => {
              if (audioRef.current === userAudio) audioRef.current = null;
              resolve();
            };
            userAudio.onended = finish;
            userAudio.onerror = finish;
            const p = userAudio.play();
            if (p && typeof p.catch === 'function') {
              p.catch(finish);
            }
          } catch {
            resolve();
          }
        });

        if (speechSessionRef.current === sessionId) {
          setSpeakingText(null);
          setActiveDialogueTurn(null);
          setAbCompareActive(false);
        }
      })();
    },
    [
      audioEnabled,
      speechRate,
      showToast,
      stopSpeaking,
      speakDialogueTurns,
      unlockAudioContext,
      waitDuringSession,
      uiLocale,
    ]
  );

  // Global keyboard accelerators: ⌘K / Ctrl+K, Alt+K (Kana Drawer), Escape, Space audio replay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setKanaDrawerOpen(false);
        setCommandOpen((prev) => !prev);
        return;
      }
      if (
        e.altKey &&
        !e.metaKey &&
        !e.ctrlKey &&
        (e.code === 'KeyK' || e.key.toLowerCase() === 'k')
      ) {
        e.preventDefault();
        setCommandOpen(false);
        setKanaDrawerOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape' && kanaDrawerOpen) {
        e.preventDefault();
        setKanaDrawerOpen(false);
        return;
      }
      if (e.key === 'Escape' && commandOpen) {
        e.preventDefault();
        setCommandOpen(false);
        return;
      }
      if (
        e.code === 'Space' &&
        !commandOpen &&
        !kanaDrawerOpen &&
        route !== 'review-center' &&
        userAccount?.status === 'active'
      ) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          tag === 'button' ||
          tag === 'a' ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        speakJapanese(lastAudioText, undefined, lastAudioUrlRef.current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, kanaDrawerOpen, route, lastAudioText, speakJapanese, userAccount?.status]);

  const setActiveLessonNumber = useCallback((lessonNumber: number) => {
    const clamped = Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, lessonNumber));
    setActiveLessonNumberState(clamped);
    setActiveJlpt(getLessonMeta(clamped).jlpt);
  }, []);

  const openVocab = useCallback(
    (id: string, lessonNumber?: number) => {
      if (typeof lessonNumber === 'number' && lessonNumber >= 1 && lessonNumber <= AVAILABLE_LESSONS_COUNT) {
        setActiveLessonNumber(lessonNumber);
      }
      setSelectedVocabId(id);
      setRoute('vocabulary-lab');
    },
    [setActiveLessonNumber]
  );

  const openKanji = useCallback(
    (char: string, lessonNumber?: number) => {
      if (typeof lessonNumber === 'number' && lessonNumber >= 1 && lessonNumber <= AVAILABLE_LESSONS_COUNT) {
        setActiveLessonNumber(lessonNumber);
      }
      const prevRoute = routeRef.current;
      if (prevRoute && prevRoute !== 'kanji-studio') {
        const routeLabels: Partial<Record<KotoRoute, { vi: string; en: string }>> = {
          dashboard: { vi: 'Tổng quan', en: 'Dashboard' },
          'learning-path': { vi: 'Lộ trình học', en: 'Learning Path' },
          'vocabulary-lab': { vi: 'Từ vựng', en: 'Vocabulary' },
          'grammar-studio': { vi: 'Ngữ pháp', en: 'Grammar' },
          'reading-and-library': { vi: 'Đọc hiểu', en: 'Reading' },
          'listening-and-shadowing': { vi: 'Luyện nghe', en: 'Listening' },
          'speaking-and-dialogue': { vi: 'Luyện nói', en: 'Speaking' },
          'review-center': { vi: 'Ôn tập SRS', en: 'SRS Console' },
          'jlpt-exam-center': { vi: 'Luyện thi', en: 'Exam Prep' },
          'writing-and-composition': { vi: 'Luyện viết câu', en: 'Writing Lab' },
          'ai-sensei-tutor': { vi: 'Hội thoại AI', en: 'AI Tutor' },
          'culture-and-keigo': { vi: 'Văn hóa & Kính ngữ', en: 'Culture & Keigo' },
        };
        const lbl = routeLabels[prevRoute] ?? { vi: 'Màn hình trước', en: 'Previous View' };
        setReturnRouteContext({ route: prevRoute, labelVi: lbl.vi, labelEn: lbl.en });
      }
      setSelectedKanjiChar(char);
      setRoute('kanji-studio');
    },
    [setActiveLessonNumber]
  );

  const openKana = useCallback((char?: string) => {
    if (char) {
      setSelectedKanaChar(char);
    }
    setKanaDrawerOpen(false);
    setRoute('kana-foundation');
  }, []);

  const openGrammar = useCallback(
    (id: string, lessonNumber?: number) => {
      if (typeof lessonNumber === 'number' && lessonNumber >= 1 && lessonNumber <= AVAILABLE_LESSONS_COUNT) {
        setActiveLessonNumber(lessonNumber);
      }
      setSelectedGrammarId(id);
      setRoute('grammar-studio');
    },
    [setActiveLessonNumber]
  );

  const completeSrsCard = useCallback(
    (id: string, grade: SrsGrade) => {
      const existing = srsCardsRef.current.find((c) => c.id === id);
      if (!existing) return;

      const now = Date.now();
      const nextCard = computeSm2Next(existing, grade, now);

      setSrsCards((prev) => prev.map((c) => (c.id === id ? nextCard : c)));
      setSrsNowMs(now);
      setSrsReviewedCount((c) => c + 1);
      recordStudyActivity(1);

      const uid = firebaseUser?.uid;
      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void upsertUserSrsCard(uid, nextCard).catch((err) => {
            console.error('Failed to persist SM-2 SRS card:', err);
            void enqueuePendingSync({
              uid,
              kind: 'srsCard',
              entityId: nextCard.id,
              payload: nextCard,
            }).then(() => refreshPendingQueueCount(uid));
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'srsCard',
            entityId: nextCard.id,
            payload: nextCard,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }

      if (grade === 'again') {
        showToast(
          uiLocale === 'vi'
            ? `Đã hẹn「${nextCard.front}」ôn lại sau 10 phút (chu kỳ 1 ngày).`
            : `Re-queued「${nextCard.front}」for 10m relearn (1d base cycle).`
        );
      } else {
        showToast(
          uiLocale === 'vi'
            ? `Đã hẹn「${nextCard.front}」sau ${nextCard.intervalDays} ngày (${grade.toUpperCase()} · dễ ${nextCard.easeFactor}).`
            : `Scheduled「${nextCard.front}」in ${nextCard.intervalDays}d (${grade.toUpperCase()} · ease ${nextCard.easeFactor}).`
        );
      }
    },
    [
      firebaseUser?.uid,
      firebaseUser?.isAnonymous,
      isOnline,
      userAccount?.status,
      recordStudyActivity,
      refreshPendingQueueCount,
      showToast,
      uiLocale,
    ]
  );

  const gradeOrAddKanjiSrs = useCallback(
    (
      meta: {
        char: string;
        reading: string;
        meaning: string;
        jlpt: JlptLevel;
        lesson: number;
        context?: string;
      },
      grade: SrsGrade
    ) => {
      const existing = srsCardsRef.current.find(
        (c) => c.kind === 'kanji' && c.front === meta.char
      );
      if (existing) {
        completeSrsCard(existing.id, grade);
        return;
      }

      const uid = firebaseUser?.uid || '';
      const now = Date.now();
      const baseCard: SrsCardRecord = {
        id: buildDeterministicSrsId(`kanji::${meta.char}`, meta.char),
        uid,
        front: meta.char,
        reading: meta.reading,
        meaning: meta.meaning,
        jlpt: meta.jlpt,
        context: meta.context ?? '',
        lesson: meta.lesson,
        kind: 'kanji',
        reps: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        lapses: 0,
        dueAt: now,
        relearnDueAt: 0,
        lastReviewedAt: 0,
      };
      const nextCard = computeSm2Next(baseCard, grade, now);
      const nextList = [nextCard, ...srsCardsRef.current];
      srsCardsRef.current = nextList;
      setSrsCards(nextList);
      setSrsNowMs(now);
      setSrsReviewedCount((c) => c + 1);
      recordStudyActivity(1);

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void upsertUserSrsCard(uid, nextCard).catch((err) => {
            console.error('Failed to persist graded Kanji SRS card:', err);
            void enqueuePendingSync({
              uid,
              kind: 'srsCard',
              entityId: nextCard.id,
              payload: nextCard,
            }).then(() => refreshPendingQueueCount(uid));
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'srsCard',
            entityId: nextCard.id,
            payload: nextCard,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }

      showToast(
        grade === 'again'
          ? uiLocale === 'vi'
            ? `Đã nạp & hẹn「${meta.char}」ôn lại sau 10 phút.`
            : `Queued & scheduled「${meta.char}」for 10m relearn.`
          : uiLocale === 'vi'
            ? `Đã nạp & hẹn「${meta.char}」sau ${nextCard.intervalDays} ngày (${grade.toUpperCase()}).`
            : `Queued & scheduled「${meta.char}」in ${nextCard.intervalDays}d (${grade.toUpperCase()}).`
      );
    },
    [
      completeSrsCard,
      firebaseUser?.uid,
      firebaseUser?.isAnonymous,
      isOnline,
      userAccount?.status,
      recordStudyActivity,
      refreshPendingQueueCount,
      showToast,
      uiLocale,
    ]
  );

  const addSrsCard = useCallback(
    (card: {
      sourceId?: string;
      front: string;
      reading: string;
      meaning: string;
      jlpt?: JlptLevel;
      context?: string;
      lesson?: number;
      kind?: SrsCardKind;
    }) => {
      const uid = firebaseUser?.uid || '';
      const cardKind = card.kind ?? 'vocab';
      const deterministicKey =
        card.sourceId || (cardKind === 'kanji' ? `kanji::${card.front}` : card.front);
      const cardId = buildDeterministicSrsId(deterministicKey, card.front);
      const existing = srsCardsRef.current;
      if (
        existing.some(
          (c) => c.id === cardId || (c.front === card.front && c.kind === cardKind)
        )
      ) {
        showToast(
          uiLocale === 'vi'
            ? `「${card.front}」đã có trong bộ thẻ SRS rồi.`
            : `「${card.front}」is already in your SRS deck.`
        );
        return;
      }

      const now = Date.now();
      const newCard: SrsCardRecord = {
        id: cardId,
        uid,
        front: card.front,
        reading: card.reading,
        meaning: card.meaning,
        jlpt: card.jlpt ?? 'N5',
        context: card.context ?? '',
        lesson: card.lesson ?? 0,
        kind: cardKind,
        reps: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        lapses: 0,
        dueAt: now,
        relearnDueAt: 0,
        lastReviewedAt: 0,
      };

      const nextList = [newCard, ...srsCardsRef.current];
      srsCardsRef.current = nextList;
      setSrsCards(nextList);
      setSrsNowMs(now);

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void upsertUserSrsCard(uid, newCard).catch((err) => {
            console.error('Failed to save SRS card:', err);
            void enqueuePendingSync({
              uid,
              kind: 'srsCard',
              entityId: newCard.id,
              payload: newCard,
            }).then(() => refreshPendingQueueCount(uid));
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'srsCard',
            entityId: newCard.id,
            payload: newCard,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }
      showToast(
        uiLocale === 'vi'
          ? `Đã thêm「${card.front}」vào bộ thẻ SM-2 SRS.`
          : `Added「${card.front}」to SM-2 SRS Deck.`
      );
    },
    [firebaseUser?.uid, firebaseUser?.isAnonymous, isOnline, userAccount?.status, refreshPendingQueueCount, showToast, uiLocale]
  );

  const addSrsCardsBatch = useCallback(
    (
      cards: {
        sourceId?: string;
        front: string;
        reading: string;
        meaning: string;
        jlpt?: JlptLevel;
        context?: string;
        lesson?: number;
        kind?: SrsCardKind;
      }[]
    ): number => {
      const uid = firebaseUser?.uid || '';
      const existingIds = new Set(srsCardsRef.current.map((c) => c.id));
      const existingFrontKinds = new Set(
        srsCardsRef.current.map((c) => `${c.kind}:${c.front}`)
      );
      const now = Date.now();
      const toAdd: SrsCardRecord[] = [];

      for (const card of cards) {
        const cardKind = card.kind ?? 'vocab';
        const deterministicKey =
          card.sourceId || (cardKind === 'kanji' ? `kanji::${card.front}` : card.front);
        const cardId = buildDeterministicSrsId(deterministicKey, card.front);
        const fk = `${cardKind}:${card.front}`;
        if (existingIds.has(cardId) || existingFrontKinds.has(fk)) continue;
        existingIds.add(cardId);
        existingFrontKinds.add(fk);
        toAdd.push({
          id: cardId,
          uid,
          front: card.front,
          reading: card.reading,
          meaning: card.meaning,
          jlpt: card.jlpt ?? 'N5',
          context: card.context ?? '',
          lesson: card.lesson ?? 0,
          kind: cardKind,
          reps: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          lapses: 0,
          dueAt: now,
          relearnDueAt: 0,
          lastReviewedAt: 0,
        });
      }

      if (toAdd.length === 0) {
        showToast(
          uiLocale === 'vi'
            ? 'Tất cả các mục đã chọn đều có sẵn trong bộ thẻ SM-2 SRS.'
            : 'All selected items are already in your SM-2 SRS deck.'
        );
        return 0;
      }

      const nextList = [...toAdd, ...srsCardsRef.current];
      srsCardsRef.current = nextList;
      setSrsCards(nextList);
      setSrsNowMs(now);

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void upsertUserSrsCardsBatch(uid, toAdd).catch((err) => {
            console.error('Failed to batch save SRS cards:', err);
            for (const newCard of toAdd) {
              void enqueuePendingSync({
                uid,
                kind: 'srsCard',
                entityId: newCard.id,
                payload: newCard,
              }).then(() => refreshPendingQueueCount(uid));
            }
          });
        } else {
          void Promise.all(
            toAdd.map((newCard) =>
              enqueuePendingSync({
                uid,
                kind: 'srsCard',
                entityId: newCard.id,
                payload: newCard,
              })
            )
          ).then(() => refreshPendingQueueCount(uid));
        }
      }

      const skipped = cards.length - toAdd.length;
      showToast(
        uiLocale === 'vi'
          ? skipped > 0
            ? `Đã nạp ${toAdd.length} thẻ mới vào SM-2 SRS (${skipped} thẻ đã có sẵn).`
            : `Đã nạp ${toAdd.length} thẻ mới vào SM-2 SRS.`
          : skipped > 0
            ? `Added ${toAdd.length} new cards to SM-2 SRS (${skipped} already existed).`
            : `Added ${toAdd.length} new cards to SM-2 SRS.`
      );
      return toAdd.length;
    },
    [firebaseUser?.uid, firebaseUser?.isAnonymous, isOnline, userAccount?.status, refreshPendingQueueCount, showToast, uiLocale]
  );

  const setFuriganaMode = useCallback(
    (mode: FuriganaMode) => {
      setFuriganaModeState(mode);
      const label =
        mode === 'always'
          ? uiLocale === 'vi'
            ? 'Furigana: Luôn hiển thị'
            : 'Furigana: Always Visible'
          : mode === 'smart'
            ? uiLocale === 'vi'
              ? 'Furigana: Thông minh (Smart — chạm chữ để xem)'
              : 'Furigana: Smart (Tap kanji to peek)'
            : uiLocale === 'vi'
              ? 'Furigana: Đã ẩn (Chạm vào chữ Kanji để xem)'
              : 'Furigana: Hidden (Tap kanji to peek)';
      showToast(label);
    },
    [showToast, uiLocale]
  );

  const cycleFuriganaMode = useCallback(() => {
    const next: FuriganaMode =
      furiganaMode === 'always' ? 'smart' : furiganaMode === 'smart' ? 'off' : 'always';
    setFuriganaMode(next);
  }, [furiganaMode, setFuriganaMode]);

  const setStudyGoal = useCallback(
    (goal: StudyGoalTrack) => {
      setStudyGoalState(goal);
      showToast(
        goal === 'conversation'
          ? uiLocale === 'vi'
            ? 'Đã chuyển mục tiêu: Giao tiếp Thực dụng (ưu tiên Nghe & Nói Kaiwa).'
            : 'Study goal switched to Practical Conversation.'
          : uiLocale === 'vi'
            ? 'Đã chuyển mục tiêu: Luyện thi JLPT (ưu tiên Ngữ pháp & Đọc hiểu).'
            : 'Study goal switched to JLPT Mastery Track.'
      );
    },
    [showToast, uiLocale]
  );

  const applyPlacementRecommendation = useCallback(
    (rec: {
      level: JlptLevel;
      recommendedLesson: number;
      scorePct: number;
      answeredCount: number;
      n5Pct?: number;
      n4Pct?: number;
      n3Pct?: number;
      n2Pct?: number;
      n1Pct?: number;
      suggestedFuriganaMode?: FuriganaMode;
      studyGoal?: StudyGoalTrack;
    }) => {
      const clampedLesson = Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, rec.recommendedLesson));
      setActiveJlpt(rec.level);
      setActiveLessonNumberState(clampedLesson);
      if (rec.studyGoal) {
        setStudyGoalState(rec.studyGoal);
      }
      if (rec.suggestedFuriganaMode) {
        setFuriganaModeState(rec.suggestedFuriganaMode);
      }
      setPlacementProfile({
        level: rec.level,
        recommendedLesson: clampedLesson,
        scorePct: Math.max(0, Math.min(100, Math.round(rec.scorePct))),
        answeredCount: Math.max(0, Math.min(100, Math.round(rec.answeredCount))),
        completedAtMs: Date.now(),
        ...(typeof rec.n5Pct === 'number' ? { n5Pct: rec.n5Pct } : {}),
        ...(typeof rec.n4Pct === 'number' ? { n4Pct: rec.n4Pct } : {}),
        ...(typeof rec.n3Pct === 'number' ? { n3Pct: rec.n3Pct } : {}),
        ...(typeof rec.n2Pct === 'number' ? { n2Pct: rec.n2Pct } : {}),
        ...(typeof rec.n1Pct === 'number' ? { n1Pct: rec.n1Pct } : {}),
      });
      setPlacementModalOpen(false);
      showToast(
        uiLocale === 'vi'
          ? `Đã áp dụng lộ trình ${rec.level} · Bắt đầu từ Bài ${String(clampedLesson).padStart(2, '0')}.`
          : `Applied ${rec.level} track starting at Lesson ${String(clampedLesson).padStart(2, '0')}.`
      );
    },
    [showToast, uiLocale]
  );

  const recordSkillMistake = useCallback(
    (input: {
      key: string;
      front: string;
      reading?: string;
      meaning: string;
      lesson?: number;
      jlpt?: JlptLevel;
      kind?: SrsCardKind;
      context?: string;
      silent?: boolean;
    }) => {
      const cleanFront = input.front.trim();
      if (!cleanFront) return;
      const dedupeKey = input.key || cleanFront;
      if (recordedMistakesRef.current.has(dedupeKey)) return;
      recordedMistakesRef.current.add(dedupeKey);

      const uid = firebaseUser?.uid || '';
      const now = Date.now();
      const targetId = buildDeterministicSrsId(dedupeKey, cleanFront);
      const currentCards = srsCardsRef.current;

      const existing = currentCards.find(
        (c) =>
          c.id === targetId ||
          c.front === cleanFront ||
          (cleanFront.length >= 2 && c.front.includes(cleanFront))
      );

      let savedCard: SrsCardRecord;
      let nextCards: SrsCardRecord[];

      if (existing) {
        savedCard = applyCrossSkillMistakePenalty(existing, now);
        nextCards = [savedCard, ...currentCards.filter((c) => c.id !== existing.id)];
      } else {
        const lessonNum = Math.max(0, Math.min(AVAILABLE_LESSONS_COUNT, Math.round(input.lesson ?? 0)));
        const inferredJlpt: JlptLevel =
          input.jlpt ?? (lessonNum >= 1 ? getLessonMeta(lessonNum).jlpt : 'N5');
        savedCard = {
          id: targetId,
          uid,
          front: cleanFront.slice(0, 240),
          reading: (input.reading ?? '').slice(0, 300),
          meaning: (
            input.meaning ||
            (uiLocale === 'vi' ? 'Ôn tập từ lỗi sai luyện tập' : 'Practice mistake review')
          ).slice(0, 500),
          jlpt: inferredJlpt,
          context: (input.context ?? '').slice(0, 500),
          lesson: lessonNum,
          kind: input.kind ?? 'grammar',
          reps: 0,
          intervalDays: 0,
          easeFactor: 2.35,
          lapses: 1,
          dueAt: now,
          relearnDueAt: now,
          lastReviewedAt: 0,
        };
        nextCards = [savedCard, ...currentCards];
      }

      srsCardsRef.current = nextCards;
      setSrsCards(nextCards);
      setSrsNowMs(now);

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void upsertUserSrsCard(uid, savedCard).catch((err) => {
            console.error('Failed to persist cross-skill mistake SRS card:', err);
            void enqueuePendingSync({
              uid,
              kind: 'srsCard',
              entityId: savedCard.id,
              payload: savedCard,
            }).then(() => refreshPendingQueueCount(uid));
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'srsCard',
            entityId: savedCard.id,
            payload: savedCard,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }

      if (!input.silent) {
        showToast(
          uiLocale === 'vi'
            ? `Đã chuyển「${savedCard.front}」vào hàng đợi ôn SM-2.`
            : `Queued「${savedCard.front}」into SM-2 review due to mistake.`
        );
      }
    },
    [
      firebaseUser?.uid,
      firebaseUser?.isAnonymous,
      isOnline,
      refreshPendingQueueCount,
      showToast,
      uiLocale,
      userAccount?.status,
    ]
  );

  const masteredSrsFrontSet = useMemo(
    () => new Set(srsCards.filter(isSrsCardMastered).map((c) => c.front)),
    [srsCards]
  );

  const fragileSrsFrontSet = useMemo(
    () =>
      new Set(
        srsCards
          .filter((c) => c.lapses > 0 || c.easeFactor < 2.2)
          .map((c) => c.front)
      ),
    [srsCards]
  );

  const openMinnaLesson = useCallback(
    (lessonNumber: number, targetRoute: KotoRoute = 'lesson') => {
      setActiveLessonNumber(lessonNumber);
      setRoute(targetRoute);
    },
    [setActiveLessonNumber]
  );

  const toggleLessonComplete = useCallback(
    (lessonNumber: number) => {
      const code = String(lessonNumber).padStart(2, '0');
      const exists = completedLessonsRef.current.includes(lessonNumber);
      const stat = lessonStatsRef.current[String(lessonNumber)] ?? createEmptyLessonStat();
      const core = computeLessonCoreProgress(stat, lessonCoreTotalsRef.current[lessonNumber]);

      if (!exists) {
        if (!core.coreCompleted) {
          showToast(
            uiLocale === 'vi'
              ? `Bài ${code} mới đạt ${core.coreCompletionPct}% phần Cốt lõi (${core.completedPillars}/6 kỹ năng). Hãy hoàn thành 100% cả 6 phần Core để hoàn tất bài.`
              : `Lesson ${code} is at ${core.coreCompletionPct}% Core (${core.completedPillars}/6 pillars). Reach 100% across all 6 Core pillars to complete.`
          );
          return;
        }
        recordStudyActivity(10);
        const nextCompleted = [...completedLessonsRef.current, lessonNumber].sort((a, b) => a - b);
        completedLessonsRef.current = nextCompleted;
        setCompletedLessons(nextCompleted);
        showToast(
          uiLocale === 'vi'
            ? `Chúc mừng! Bài ${code} đã đạt 100% Cốt lõi và được đánh dấu Hoàn thành.`
            : `Lesson ${code} reached 100% Core and is marked Complete!`
        );
        return;
      }

      if (!core.coreCompleted) {
        showToast(
          uiLocale === 'vi'
            ? `Bài ${code} đã hoàn thành từ trước và được hệ thống giữ nguyên trạng thái.`
            : `Lesson ${code} was previously completed and is preserved by the system.`
        );
        return;
      }

      const nextCompleted = completedLessonsRef.current.filter((n) => n !== lessonNumber);
      completedLessonsRef.current = nextCompleted;
      setCompletedLessons(nextCompleted);
      showToast(
        uiLocale === 'vi'
          ? `Đã bỏ đánh dấu hoàn thành Bài ${code}.`
          : `Unmarked Lesson ${code} completion.`
      );
    },
    [recordStudyActivity, showToast, uiLocale]
  );

  const markLessonComplete = useCallback(
    (lessonNumber: number) => {
      if (completedLessonsRef.current.includes(lessonNumber)) return;
      const code = String(lessonNumber).padStart(2, '0');
      const stat = lessonStatsRef.current[String(lessonNumber)] ?? createEmptyLessonStat();
      const core = computeLessonCoreProgress(stat, lessonCoreTotalsRef.current[lessonNumber]);
      if (!core.coreCompleted) {
        showToast(
          uiLocale === 'vi'
            ? `Bài ${code} mới đạt ${core.coreCompletionPct}% phần Cốt lõi. Cần đạt 100% cả 6 phần Core.`
            : `Lesson ${code} is at ${core.coreCompletionPct}% Core. 100% across all 6 Core pillars is required.`
        );
        return;
      }
      recordStudyActivity(10);
      const nextCompleted = [...completedLessonsRef.current, lessonNumber].sort((a, b) => a - b);
      completedLessonsRef.current = nextCompleted;
      setCompletedLessons(nextCompleted);
      showToast(
        uiLocale === 'vi'
          ? `Chúc mừng! Đã hoàn thành 100% Bài ${code}!`
          : `Lesson ${code} 100% completed!`
      );
    },
    [recordStudyActivity, showToast, uiLocale]
  );

  const queueLessonVocabToSrs = useCallback(
    (lessonNumber: number, vocabItems: MinnaVocabEntry[], coreTotal?: number) => {
      const uid = firebaseUser?.uid || '';
      const now = Date.now();
      const current = srsCardsRef.current;
      const existingIds = new Set(current.map((c) => c.id));
      const existingFronts = new Set(current.map((c) => c.front));
      const knownTotals = lessonCoreTotalsRef.current[lessonNumber];
      const targetTotal = Math.max(1, coreTotal ?? knownTotals?.vocabTotal ?? vocabItems.length);
      const coreIdsToMark = vocabItems
        .filter((v) => (v.tier ?? 'core') === 'core')
        .map((v) => v.id);

      const additions: SrsCardRecord[] = [];
      for (const v of vocabItems) {
        const cardId = buildDeterministicSrsId(v.id, v.word);
        if (existingIds.has(cardId) || existingFronts.has(v.word)) continue;
        existingIds.add(cardId);
        existingFronts.add(v.word);
        additions.push({
          id: cardId,
          uid,
          front: v.word,
          reading: v.reading,
          meaning: uiLocale === 'vi' ? v.meaningVi : v.meaningEn,
          jlpt: getLessonMeta(lessonNumber).jlpt,
          context: v.example.romaji,
          lesson: lessonNumber,
          kind: 'vocab',
          reps: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          lapses: 0,
          dueAt: now,
          relearnDueAt: 0,
          lastReviewedAt: 0,
        });
      }

      const key = String(lessonNumber);
      const curr = lessonStatsRef.current[key] ?? createEmptyLessonStat();
      const nextVocabCompletedIds = Array.from(
        new Set([...(curr.vocabCompletedIds ?? []), ...coreIdsToMark])
      ).slice(0, 60);
      const draftStat: LessonStatRecord = {
        ...curr,
        vocabQueuedCount: Math.min(
          targetTotal,
          Math.max(curr.vocabQueuedCount ?? 0, vocabItems.length, nextVocabCompletedIds.length)
        ),
        vocabTotal: Math.max(curr.vocabTotal ?? 0, targetTotal),
        kanjiTotal: Math.max(curr.kanjiTotal ?? 0, knownTotals?.kanjiTotal ?? 0),
        grammarTotal: Math.max(curr.grammarTotal ?? 0, knownTotals?.grammarTotal ?? 0),
        drillsTotal: Math.max(curr.drillsTotal ?? 0, knownTotals?.drillsTotal ?? 0),
        challengesTotal: Math.max(curr.challengesTotal ?? 0, knownTotals?.challengesTotal ?? 0),
        listeningTotal: Math.max(curr.listeningTotal ?? 0, knownTotals?.listeningTotal ?? 0),
        readingTotal: Math.max(curr.readingTotal ?? 0, knownTotals?.readingTotal ?? 0),
        vocabCompletedIds: nextVocabCompletedIds,
      };
      const core = computeLessonCoreProgress(draftStat, knownTotals);
      draftStat.coreCompletionPct = core.coreCompletionPct;
      draftStat.coreCompleted = core.coreCompleted;

      const nextStatsMap = { ...lessonStatsRef.current, [key]: draftStat };
      lessonStatsRef.current = nextStatsMap;
      setLessonStats(nextStatsMap);

      let completedJustNow = false;
      if (core.coreCompleted && !completedLessonsRef.current.includes(lessonNumber)) {
        const nextCompleted = [...completedLessonsRef.current, lessonNumber].sort((a, b) => a - b);
        completedLessonsRef.current = nextCompleted;
        setCompletedLessons(nextCompleted);
        recordStudyActivity(10);
        completedJustNow = true;
      }

      if (additions.length === 0) {
        showToast(
          completedJustNow
            ? uiLocale === 'vi'
              ? `Bài ${String(lessonNumber).padStart(2, '0')} đạt 100% Cốt lõi và đã Hoàn thành!`
              : `Lesson ${String(lessonNumber).padStart(2, '0')} reached 100% Core and is Complete!`
            : uiLocale === 'vi'
              ? `Toàn bộ từ vựng Bài ${lessonNumber} đã được nạp & đánh dấu hoàn thành.`
              : `All Lesson ${lessonNumber} words are queued & marked completed.`
        );
        return;
      }

      setSrsCards((prev) => [...additions, ...prev]);
      setSrsNowMs(now);

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void upsertUserSrsCardsBatch(uid, additions).catch((err) =>
            console.error('Failed to batch queue lesson vocab to SRS:', err)
          );
        } else {
          void Promise.all(
            additions.map((card) =>
              enqueuePendingSync({
                uid,
                kind: 'srsCard',
                entityId: card.id,
                payload: card,
              })
            )
          ).then(() => refreshPendingQueueCount(uid));
        }
      }
      showToast(
        completedJustNow
          ? uiLocale === 'vi'
            ? `Đã nạp ${additions.length} từ & đạt 100% Cốt lõi Bài ${lessonNumber}!`
            : `Queued ${additions.length} words & reached 100% Core for Lesson ${lessonNumber}!`
          : uiLocale === 'vi'
            ? `Đã nạp ${additions.length} từ vựng Bài ${lessonNumber} vào thẻ SRS.`
            : `Queued ${additions.length} words from Lesson ${lessonNumber} into SRS.`
      );
    },
    [
      firebaseUser?.uid,
      firebaseUser?.isAnonymous,
      isOnline,
      userAccount?.status,
      recordStudyActivity,
      refreshPendingQueueCount,
      showToast,
      uiLocale,
    ]
  );

  const toggleStudyTask = useCallback(
    (id: string, taskMeta?: StudyTask) => {
      let addedMinutes = 0;
      setStudyTasks((prev) => {
        const exists = prev.some((t) => t.id === id);
        if (exists) {
          return prev.map((t) => {
            if (t.id !== id) return t;
            const nextDone = !t.done;
            if (nextDone) {
              addedMinutes = t.minutes;
            }
            return { ...t, done: nextDone };
          });
        }
        if (!taskMeta) return prev;
        const nextDone = !taskMeta.done;
        if (nextDone) {
          addedMinutes = taskMeta.minutes;
        }
        return [...prev.slice(-19), { ...taskMeta, done: nextDone }];
      });
      if (addedMinutes > 0) {
        recordStudyActivity(addedMinutes);
      }
    },
    [recordStudyActivity]
  );

  const toggleBookmarkKanji = useCallback(
    (char: string) => {
      setBookmarkedKanji((prev) => {
        const exists = prev.includes(char);
        showToast(
          exists
            ? uiLocale === 'vi'
              ? `Đã bỏ lưu chữ ${char}.`
              : `Removed ${char} from bookmarks.`
            : uiLocale === 'vi'
              ? `Đã đánh dấu chữ ${char} trong Xưởng Kanji.`
              : `Bookmarked ${char} in Kanji Studio.`
        );
        return exists ? prev.filter((c) => c !== char) : [...prev, char];
      });
    },
    [showToast, uiLocale]
  );

  const updateLessonDraft = useCallback((challengeId: string, tileIds: (string | null)[]) => {
    setLessonDraft((prev) => ({
      ...prev,
      [challengeId]: tileIds,
    }));
  }, []);

  const toggleCoreItemCompleted = useCallback(
    (
      lessonNumber: number,
      category: CoreChecklistCategory,
      itemId: string | string[],
      forceCompleted?: boolean
    ) => {
      const key = String(lessonNumber);
      const ids = (Array.isArray(itemId) ? itemId : [itemId]).filter(Boolean);
      if (ids.length === 0) return;

      const knownTotals = lessonCoreTotalsRef.current[lessonNumber];
      const curr = lessonStatsRef.current[key] ?? createEmptyLessonStat();

      const updateList = (prevList: string[] | undefined, cap: number): string[] => {
        const existing = prevList ?? [];
        const allPresent = ids.every((id) => existing.includes(id));
        const shouldAdd = forceCompleted !== undefined ? forceCompleted : !allPresent;
        if (shouldAdd) {
          return Array.from(new Set([...existing, ...ids])).slice(0, cap);
        }
        const removeSet = new Set(ids);
        return existing.filter((x) => !removeSet.has(x));
      };

      let nextDrillAnswers = { ...(curr.drillAnswers ?? {}) };
      let nextVocabIds = curr.vocabCompletedIds ?? [];
      let nextKanjiChars = curr.kanjiPracticedChars ?? [];
      let nextGrammarIds = curr.grammarCompletedIds ?? [];
      let nextDrillIds = curr.drillCompletedIds ?? [];
      let nextListeningIds = curr.listeningCompletedIds ?? [];
      let nextReadingIds = curr.readingCompletedIds ?? [];

      if (category === 'vocab') {
        nextVocabIds = updateList(nextVocabIds, 60);
      } else if (category === 'kanji') {
        nextKanjiChars = updateList(nextKanjiChars, 40);
      } else if (category === 'grammar') {
        nextGrammarIds = updateList(nextGrammarIds, 20);
      } else if (category === 'drill') {
        nextDrillIds = updateList(nextDrillIds, 30);
      } else if (category === 'challenge') {
        const allPresent = ids.every((id) => nextDrillAnswers[`__ch_${id}`] === 1);
        const shouldAdd = forceCompleted !== undefined ? forceCompleted : !allPresent;
        nextDrillAnswers = { ...nextDrillAnswers };
        for (const id of ids) {
          if (shouldAdd) {
            nextDrillAnswers[`__ch_${id}`] = 1;
          } else {
            delete nextDrillAnswers[`__ch_${id}`];
          }
        }
      } else if (category === 'listening') {
        nextListeningIds = updateList(nextListeningIds, 20);
      } else if (category === 'reading') {
        nextReadingIds = updateList(nextReadingIds, 20);
      }

      const challengesTotal = Math.max(curr.challengesTotal ?? 0, knownTotals?.challengesTotal ?? 0);
      const rawChallengesSolved = Object.entries(nextDrillAnswers).filter(
        ([k, val]) => k.startsWith('__ch_') && val === 1
      ).length;
      const challengesSolved =
        challengesTotal > 0 ? Math.min(rawChallengesSolved, challengesTotal) : rawChallengesSolved;

      const draftStat: LessonStatRecord = {
        ...curr,
        drillAnswers: nextDrillAnswers,
        challengesSolved,
        vocabTotal: Math.max(curr.vocabTotal ?? 0, knownTotals?.vocabTotal ?? 0),
        kanjiTotal: Math.max(curr.kanjiTotal ?? 0, knownTotals?.kanjiTotal ?? 0),
        grammarTotal: Math.max(curr.grammarTotal ?? 0, knownTotals?.grammarTotal ?? 0),
        drillsTotal: Math.max(curr.drillsTotal ?? 0, knownTotals?.drillsTotal ?? 0),
        challengesTotal,
        listeningTotal: Math.max(curr.listeningTotal ?? 0, knownTotals?.listeningTotal ?? 0),
        readingTotal: Math.max(curr.readingTotal ?? 0, knownTotals?.readingTotal ?? 0),
        vocabCompletedIds: nextVocabIds,
        kanjiPracticedChars: nextKanjiChars,
        grammarCompletedIds: nextGrammarIds,
        drillCompletedIds: nextDrillIds,
        listeningCompletedIds: nextListeningIds,
        readingCompletedIds: nextReadingIds,
        vocabQueuedCount: Math.max(curr.vocabQueuedCount ?? 0, nextVocabIds.length),
      };

      const core = computeLessonCoreProgress(draftStat, knownTotals);
      draftStat.coreCompletionPct = core.coreCompletionPct;
      draftStat.coreCompleted = core.coreCompleted;

      const nextStatsMap = { ...lessonStatsRef.current, [key]: draftStat };
      lessonStatsRef.current = nextStatsMap;
      setLessonStats(nextStatsMap);

      recordStudyActivity(1);

      if (core.coreCompleted && !completedLessonsRef.current.includes(lessonNumber)) {
        const nextCompleted = [...completedLessonsRef.current, lessonNumber].sort((a, b) => a - b);
        completedLessonsRef.current = nextCompleted;
        setCompletedLessons(nextCompleted);
        recordStudyActivity(10);
        const code = String(lessonNumber).padStart(2, '0');
        showToast(
          uiLocale === 'vi'
            ? `Chúc mừng! Bài ${code} đã đạt 100% Cốt lõi và tự động Hoàn thành!`
            : `Lesson ${code} reached 100% Core and is now Complete!`
        );
      }
    },
    [recordStudyActivity, showToast, uiLocale]
  );

  const recordLessonSkillProgress = useCallback(
    (lessonNumber: number, patch: LessonSkillPatch) => {
      const key = String(lessonNumber);
      const curr = lessonStatsRef.current[key] ?? createEmptyLessonStat();
      const knownTotals = lessonCoreTotalsRef.current[lessonNumber];
      const wasMastered = curr.mastered;

      const nextDrillAnswers = {
        ...(curr.drillAnswers ?? {}),
        ...(patch.drillAnswers ?? {}),
      };
      if (patch.solvedChallengeId) {
        nextDrillAnswers[`__ch_${patch.solvedChallengeId}`] = 1;
      }

      const nextGrammarAnswers = {
        ...(curr.grammarAnswers ?? {}),
        ...(patch.grammarAnswers ?? {}),
      };
      const nextListeningAnswers = {
        ...(curr.listeningAnswers ?? {}),
        ...(patch.listeningAnswers ?? {}),
      };

      const newlySolvedDrillIds: string[] = [];
      let drillsCorrect = curr.drillsCorrect;
      let drillsTotal = Math.max(
        patch.drillsTotal ?? curr.drillsTotal,
        knownTotals?.drillsTotal ?? 0
      );
      if (patch.drillCorrectKeys) {
        drillsTotal = Math.max(drillsTotal, Object.keys(patch.drillCorrectKeys).length);
        drillsCorrect = Object.entries(patch.drillCorrectKeys).reduce(
          (acc, [qId, correctIdx]) => {
            const ok = nextDrillAnswers[qId] === correctIdx;
            if (ok) newlySolvedDrillIds.push(qId);
            return acc + (ok ? 1 : 0);
          },
          0
        );
      }

      const challengesTotal = Math.max(
        patch.challengesTotal ?? curr.challengesTotal,
        knownTotals?.challengesTotal ?? 0
      );
      const rawChallengesSolved = patch.coreChallengeIds
        ? patch.coreChallengeIds.filter((id) => nextDrillAnswers[`__ch_${id}`] === 1).length
        : Object.entries(nextDrillAnswers).filter(
            ([k, val]) => k.startsWith('__ch_') && val === 1
          ).length;
      const challengesSolved =
        challengesTotal > 0 ? Math.min(rawChallengesSolved, challengesTotal) : rawChallengesSolved;

      const newlySolvedGrammarIds: string[] = [];
      let grammarCorrect = curr.grammarCorrect;
      let grammarTotal = Math.max(
        patch.grammarTotal ?? curr.grammarTotal,
        knownTotals?.grammarTotal ?? 0
      );
      if (patch.grammarCorrectKeys) {
        grammarTotal = Math.max(grammarTotal, Object.keys(patch.grammarCorrectKeys).length);
        grammarCorrect = Object.entries(patch.grammarCorrectKeys).reduce(
          (acc, [qId, correctKey]) => {
            const ok = nextGrammarAnswers[qId] === correctKey;
            if (ok) newlySolvedGrammarIds.push(qId);
            return acc + (ok ? 1 : 0);
          },
          0
        );
      }

      const newlySolvedListeningIds: string[] = [];
      let listeningCorrect = curr.listeningCorrect;
      let listeningTotal = Math.max(
        patch.listeningTotal ?? curr.listeningTotal,
        knownTotals?.listeningTotal ?? 0
      );
      if (patch.listeningCorrectKeys) {
        listeningTotal = Math.max(
          listeningTotal,
          Object.keys(patch.listeningCorrectKeys).length
        );
        listeningCorrect = Object.entries(patch.listeningCorrectKeys).reduce(
          (acc, [segId, correctId]) => {
            const ok = nextListeningAnswers[segId] === correctId;
            if (ok) newlySolvedListeningIds.push(segId);
            return acc + (ok ? 1 : 0);
          },
          0
        );
      }

      const nextReadingAnswers: Record<string, string> = {
        ...(curr.readingChoice ? { q1: curr.readingChoice } : {}),
        ...(curr.readingAnswers ?? {}),
        ...(patch.readingAnswers ?? {}),
      };
      if (patch.readingAnswer) {
        nextReadingAnswers.q1 = patch.readingAnswer.choiceId;
      }

      const newlySolvedReadingIds: string[] = [];
      let readingChoice = curr.readingChoice;
      let readingCorrect = curr.readingCorrect;
      let readingTotal = Math.max(
        patch.readingTotal ?? curr.readingTotal,
        knownTotals?.readingTotal ?? 0
      );
      if (patch.readingCorrectKeys) {
        readingTotal = Math.max(
          readingTotal,
          Object.keys(patch.readingCorrectKeys).length
        );
        readingCorrect = Object.entries(patch.readingCorrectKeys).reduce(
          (acc, [qId, correctId]) => {
            const ok = nextReadingAnswers[qId] === correctId;
            if (ok) newlySolvedReadingIds.push(qId);
            return acc + (ok ? 1 : 0);
          },
          0
        );
        if (nextReadingAnswers.q1) {
          readingChoice = nextReadingAnswers.q1;
        }
      } else if (patch.readingAnswer) {
        readingChoice = patch.readingAnswer.choiceId;
        readingCorrect = patch.readingAnswer.isCorrect ? 1 : 0;
        readingTotal = Math.max(1, readingTotal);
        if (patch.readingAnswer.isCorrect) {
          newlySolvedReadingIds.push('q1');
        }
      }

      const maxKanjiChars = lessonNumber === 0 ? 120 : 40;
      const nextKanjiPracticedChars = Array.from(
        new Set([
          ...(curr.kanjiPracticedChars ?? []),
          ...(patch.kanjiPracticedChar ? [patch.kanjiPracticedChar] : []),
        ])
      ).slice(0, maxKanjiChars);

      const nextKanjiTracedChars = Array.from(
        new Set([
          ...(curr.kanjiTracedChars ?? []),
          ...(patch.kanjiTracedChar ? [patch.kanjiTracedChar] : []),
        ])
      ).slice(0, maxKanjiChars);

      const nextKanjiBlindPassedChars = Array.from(
        new Set([
          ...(curr.kanjiBlindPassedChars ?? []),
          ...(patch.kanjiBlindPassedChar ? [patch.kanjiBlindPassedChar] : []),
        ])
      ).slice(0, maxKanjiChars);

      const nextKanjiBestScores = { ...(curr.kanjiBestScores ?? {}) };
      if (patch.kanjiStrokeScore) {
        const sc = Math.max(0, Math.min(100, Math.round(patch.kanjiStrokeScore.score)));
        nextKanjiBestScores[patch.kanjiStrokeScore.char] = Math.max(
          nextKanjiBestScores[patch.kanjiStrokeScore.char] ?? 0,
          sc
        );
      }

      const nextSpeakingCompletedIds = Array.from(
        new Set([
          ...(curr.speakingCompletedIds ?? []),
          ...(patch.speakingCompletedId ? [patch.speakingCompletedId] : []),
        ])
      ).slice(0, 40);

      const nextWritingCompletedIds = Array.from(
        new Set([
          ...(curr.writingCompletedIds ?? []),
          ...(patch.writingCompletedId ? [patch.writingCompletedId] : []),
        ])
      ).slice(0, 20);

      const nextDrillCompletedIds = Array.from(
        new Set([...(curr.drillCompletedIds ?? []), ...newlySolvedDrillIds])
      ).slice(0, 30);
      const nextGrammarCompletedIds = Array.from(
        new Set([...(curr.grammarCompletedIds ?? []), ...newlySolvedGrammarIds])
      ).slice(0, 20);
      const nextListeningCompletedIds = Array.from(
        new Set([...(curr.listeningCompletedIds ?? []), ...newlySolvedListeningIds])
      ).slice(0, 20);
      const nextReadingCompletedIds = Array.from(
        new Set([...(curr.readingCompletedIds ?? []), ...newlySolvedReadingIds])
      ).slice(0, 20);

      const draftStat: LessonStatRecord = {
        drillsCorrect,
        drillsTotal,
        challengesSolved,
        challengesTotal,
        grammarCorrect,
        grammarTotal,
        listeningCorrect,
        listeningTotal,
        readingCorrect,
        readingTotal,
        overallScore: 0,
        mastered: false,
        drillAnswers: nextDrillAnswers,
        grammarAnswers: nextGrammarAnswers,
        listeningAnswers: nextListeningAnswers,
        readingAnswers: nextReadingAnswers,
        readingChoice,
        vocabQueuedCount: Math.max(
          curr.vocabQueuedCount ?? 0,
          patch.vocabQueuedCount ?? 0,
          (curr.vocabCompletedIds ?? []).length
        ),
        vocabTotal: Math.max(
          curr.vocabTotal ?? 0,
          patch.vocabTotal ?? 0,
          knownTotals?.vocabTotal ?? 0
        ),
        kanjiPracticedChars: nextKanjiPracticedChars,
        kanjiTracedChars: nextKanjiTracedChars,
        kanjiBlindPassedChars: nextKanjiBlindPassedChars,
        kanjiBestScores: nextKanjiBestScores,
        kanjiTotal: Math.max(
          curr.kanjiTotal ?? 0,
          patch.kanjiTotal ?? 0,
          knownTotals?.kanjiTotal ?? 0
        ),
        speakingCompletedIds: nextSpeakingCompletedIds,
        speakingTotal: Math.max(curr.speakingTotal ?? 0, patch.speakingTotal ?? 0),
        writingCompletedIds: nextWritingCompletedIds,
        writingTotal: Math.max(curr.writingTotal ?? 0, patch.writingTotal ?? 0),
        vocabCompletedIds: curr.vocabCompletedIds ?? [],
        grammarCompletedIds: nextGrammarCompletedIds,
        drillCompletedIds: nextDrillCompletedIds,
        listeningCompletedIds: nextListeningCompletedIds,
        readingCompletedIds: nextReadingCompletedIds,
        coreCompletionPct: 0,
        coreCompleted: false,
      };

      if (lessonNumber === 0) {
        const kanaMetrics = computeKanaLesson00Metrics(draftStat);
        draftStat.overallScore = kanaMetrics.overallPct;
        draftStat.mastered = kanaMetrics.mastered;
        draftStat.coreCompletionPct = kanaMetrics.overallPct;
        draftStat.coreCompleted = kanaMetrics.mastered;
      } else {
        const breakdown = computeLessonMasteryBreakdown(draftStat);
        draftStat.overallScore = breakdown.overallScore;
        draftStat.mastered = breakdown.mastered;

        const core = computeLessonCoreProgress(draftStat, knownTotals);
        draftStat.coreCompletionPct = core.coreCompletionPct;
        draftStat.coreCompleted = core.coreCompleted;
      }

      const nextStatsMap = { ...lessonStatsRef.current, [key]: draftStat };
      lessonStatsRef.current = nextStatsMap;
      setLessonStats(nextStatsMap);

      recordStudyActivity(2);

      let completedJustNow = false;
      if (
        lessonNumber >= 1 &&
        draftStat.coreCompleted &&
        !completedLessonsRef.current.includes(lessonNumber)
      ) {
        const nextCompleted = [...completedLessonsRef.current, lessonNumber].sort((a, b) => a - b);
        completedLessonsRef.current = nextCompleted;
        setCompletedLessons(nextCompleted);
        recordStudyActivity(10);
        completedJustNow = true;
      }

      if (completedJustNow) {
        showToast(
          uiLocale === 'vi'
            ? `Chúc mừng! Bài ${String(lessonNumber).padStart(2, '0')} đạt 100% Cốt lõi và tự động Hoàn thành!`
            : `Lesson ${String(lessonNumber).padStart(2, '0')} reached 100% Core and is now Complete!`
        );
      } else if (draftStat.mastered && !wasMastered) {
        showToast(
          lessonNumber === 0
            ? uiLocale === 'vi'
              ? `Bài 00 Kana đạt ${draftStat.overallScore}% — Đã làm chủ bảng chữ cái!`
              : `Lesson 00 Kana reached ${draftStat.overallScore}% — Kana Foundation Mastered!`
            : uiLocale === 'vi'
              ? `Bài ${String(lessonNumber).padStart(2, '0')} đạt ${draftStat.overallScore}% — Đạt chuẩn Thành thạo (習得済み)!`
              : `Lesson ${String(lessonNumber).padStart(2, '0')} reached ${draftStat.overallScore}% — Mastered (習得済み)!`
        );
      }
    },
    [recordStudyActivity, showToast, uiLocale]
  );

  const recordKanaQuizResult = useCallback(
    (correctCount: number, totalCount: number, confusedMistakes: Record<string, number>) => {
      const curr = lessonStatsRef.current['0'] ?? createEmptyLessonStat();
      const wasMastered = curr.mastered;

      const preservedDrillAnswers: Record<string, number> = {};
      for (const [k, v] of Object.entries(curr.drillAnswers ?? {})) {
        if (!k.startsWith('pair_')) {
          preservedDrillAnswers[k] = v;
        }
      }
      for (const [pairKey, count] of Object.entries(confusedMistakes)) {
        if (pairKey.startsWith('pair_') && count > 0) {
          preservedDrillAnswers[pairKey] = count;
        }
      }

      const safeTotal = Math.max(1, totalCount);
      const safeCorrect = Math.max(0, Math.min(safeTotal, correctCount));
      const kanaSrsCount = srsCardsRef.current.filter(
        (c) => c.lesson === 0 && c.kind === 'custom'
      ).length;

      const draftStat: LessonStatRecord = {
        ...curr,
        drillsTotal: Math.max(curr.drillsTotal, safeTotal),
        drillsCorrect: Math.max(curr.drillsCorrect, safeCorrect),
        kanjiTotal: Math.max(curr.kanjiTotal || 92, 92),
        vocabQueuedCount: Math.max(curr.vocabQueuedCount ?? 0, kanaSrsCount),
        drillAnswers: preservedDrillAnswers,
      };

      const kanaMetrics = computeKanaLesson00Metrics(draftStat);
      draftStat.overallScore = kanaMetrics.overallPct;
      draftStat.mastered = kanaMetrics.mastered;
      draftStat.coreCompletionPct = kanaMetrics.overallPct;
      draftStat.coreCompleted = kanaMetrics.mastered;

      const nextStatsMap = { ...lessonStatsRef.current, '0': draftStat };
      lessonStatsRef.current = nextStatsMap;
      setLessonStats(nextStatsMap);

      recordStudyActivity(3);

      if (draftStat.mastered && !wasMastered) {
        showToast(
          uiLocale === 'vi'
            ? `Bài 00 Kana đạt ${kanaMetrics.quizPct}% — Sẵn sàng bước vào Bài 01!`
            : `Lesson 00 Kana reached ${kanaMetrics.quizPct}% — Ready for Lesson 01!`
        );
      }
    },
    [recordStudyActivity, showToast, uiLocale]
  );

  const recordExamScore = useCallback(
    (scoreOutOf180: number) => {
      const clamped = Math.max(0, Math.min(180, Math.round(scoreOutOf180)));
      setExamBestScore((prev) => Math.max(prev, clamped));
      recordStudyActivity(5);
    },
    [recordStudyActivity]
  );

  const recordExamAttempt = useCallback(
    (attempt: Omit<ExamAttemptRecord, 'id' | 'uid' | 'createdAt' | 'createdAtMs'>) => {
      const uid = firebaseUser?.uid || '';
      const now = Date.now();
      const record: ExamAttemptRecord = {
        ...attempt,
        id: `exam_${now}`,
        uid,
        createdAtMs: now,
      };
      setExamAttempts((prev) => [record, ...prev]);
      setExamBestScore((prev) => Math.max(prev, attempt.scaledScore));
      recordStudyActivity(Math.max(3, Math.round(attempt.durationSec / 60)));

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void saveUserExamAttempt(uid, record).catch((err) => {
            console.error('Failed to persist exam attempt:', err);
            void enqueuePendingSync({
              uid,
              kind: 'examAttempt',
              entityId: record.id,
              payload: record,
            }).then(() => refreshPendingQueueCount(uid));
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'examAttempt',
            entityId: record.id,
            payload: record,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }
    },
    [firebaseUser?.uid, firebaseUser?.isAnonymous, isOnline, userAccount?.status, recordStudyActivity, refreshPendingQueueCount]
  );

  const setUiLocale = useCallback(
    (next: UiLocale) => {
      setUiLocaleState(next);
      showToast(
        next === 'vi'
          ? 'Đã chuyển giao diện sang Tiếng Việt.'
          : 'Switched interface language to English.'
      );
    },
    [showToast]
  );

  const toggleUiLocale = useCallback(() => {
    setUiLocaleState((prev) => {
      const next: UiLocale = prev === 'vi' ? 'en' : 'vi';
      showToast(
        next === 'vi'
          ? 'Đã chuyển giao diện sang Tiếng Việt.'
          : 'Switched interface language to English.'
      );
      return next;
    });
  }, [showToast]);

  const t = useCallback(
    (vi: string, en: string) => pickLocale(uiLocale, vi, en),
    [uiLocale]
  );

  const saveSenseiSession = useCallback(
    (
      session: Omit<SenseiSessionRecord, 'uid' | 'createdAt' | 'updatedAt' | 'updatedAtMs'>
    ) => {
      const uid = firebaseUser?.uid || '';
      const now = Date.now();
      let isNew = true;
      const nextRecord: SenseiSessionRecord = {
        ...session,
        uid,
        updatedAtMs: now,
      };
      setSenseiSessions((prev) => {
        isNew = !prev.some((s) => s.id === session.id);
        const filtered = prev.filter((s) => s.id !== session.id);
        return [nextRecord, ...filtered];
      });

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void upsertUserSenseiSession(uid, nextRecord, isNew).catch((err) => {
            console.error('Failed to persist AI Sensei session:', err);
            void enqueuePendingSync({
              uid,
              kind: 'senseiSession',
              entityId: nextRecord.id,
              payload: nextRecord,
              isNew,
            }).then(() => refreshPendingQueueCount(uid));
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'senseiSession',
            entityId: nextRecord.id,
            payload: nextRecord,
            isNew,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }
    },
    [firebaseUser?.uid, firebaseUser?.isAnonymous, isOnline, userAccount?.status, refreshPendingQueueCount]
  );

  const deleteSenseiSession = useCallback(
    (sessionId: string) => {
      const uid = firebaseUser?.uid || '';
      setSenseiSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void deleteUserSenseiSession(uid, sessionId).catch((err) => {
            console.error('Failed to delete AI Sensei session:', err);
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'deleteSenseiSession',
            entityId: sessionId,
            payload: null,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }
      showToast(
        uiLocale === 'vi' ? 'Đã xóa phiên hội thoại AI Sensei.' : 'Deleted AI Sensei session.'
      );
    },
    [firebaseUser?.uid, firebaseUser?.isAnonymous, isOnline, userAccount?.status, refreshPendingQueueCount, showToast, uiLocale]
  );

  const saveWritingSubmission = useCallback(
    (
      submission: Omit<WritingSubmissionRecord, 'id' | 'uid' | 'createdAt' | 'createdAtMs'>
    ) => {
      const uid = firebaseUser?.uid || '';
      const now = Date.now();
      const record: WritingSubmissionRecord = {
        ...submission,
        id: `write_L${submission.lessonNumber}_${now}`,
        uid,
        createdAtMs: now,
      };
      setWritingSubmissions((prev) => [record, ...prev]);
      recordStudyActivity(3);
      recordLessonSkillProgress(submission.lessonNumber, {
        writingCompletedId: submission.promptId,
        writingTotal: 2,
      });

      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void saveUserWritingSubmission(uid, record).catch((err) => {
            console.error('Failed to persist writing submission:', err);
            void enqueuePendingSync({
              uid,
              kind: 'writingSubmission',
              entityId: record.id,
              payload: record,
            }).then(() => refreshPendingQueueCount(uid));
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'writingSubmission',
            entityId: record.id,
            payload: record,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }
    },
    [
      firebaseUser?.uid,
      firebaseUser?.isAnonymous,
      isOnline,
      userAccount?.status,
      recordStudyActivity,
      recordLessonSkillProgress,
      refreshPendingQueueCount,
    ]
  );

  const deleteWritingSubmission = useCallback(
    (submissionId: string) => {
      const uid = firebaseUser?.uid || '';
      setWritingSubmissions((prev) => prev.filter((w) => w.id !== submissionId));
      if (uid && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
        if (isOnline) {
          void deleteUserWritingSubmission(uid, submissionId).catch((err) => {
            console.error('Failed to delete writing submission:', err);
          });
        } else {
          void enqueuePendingSync({
            uid,
            kind: 'deleteWritingSubmission',
            entityId: submissionId,
            payload: null,
          }).then(() => refreshPendingQueueCount(uid));
        }
      }
      showToast(
        uiLocale === 'vi' ? 'Đã xóa bài viết đã lưu.' : 'Deleted saved writing submission.'
      );
    },
    [firebaseUser?.uid, firebaseUser?.isAnonymous, isOnline, userAccount?.status, refreshPendingQueueCount, showToast, uiLocale]
  );

  const resetLocalProgress = useCallback(() => {
    const uid = firebaseUser?.uid || '';
    const zero = createZeroProgressPayload(uid, getIsoWeekKey());
    setSrsCards([]);
    setExamAttempts([]);
    setSenseiSessions([]);
    setWritingSubmissions([]);
    applyProgressState(zero);
    if (typeof window !== 'undefined' && uid) {
      try {
        window.localStorage.removeItem(`koto_state_v2_${uid}`);
      } catch {
        // Ignore
      }
      void clearLearnerOfflineData(uid).then(() => setOfflineSyncPendingCount(0));
    }
    if (uid && isOnline && userAccount?.status === 'active' && !firebaseUser?.isAnonymous) {
      void Promise.all([
        saveUserProgressToFirestore(
          uid,
          zero,
          userAccount.displayName || firebaseUser?.displayName || 'KOTO Learner'
        ),
        clearUserSubcollectionsForReset(uid),
      ]).catch((err) => console.error('Reset cloud sync error:', err));
    }
    showToast(
      uiLocale === 'vi'
        ? 'Đã đặt lại toàn bộ tiến độ học về 0%.'
        : 'All study progress reset to 0%.'
    );
  }, [firebaseUser, userAccount, isOnline, applyProgressState, showToast, uiLocale]);

  const deleteMyAccount = useCallback(async () => {
    const currentUser = firebaseUser;
    if (!currentUser) return;
    const uid = currentUser.uid;
    const currentLocale = uiLocale;

    // 1. Pre-check recent login BEFORE wiping Firestore so auth/requires-recent-login never leaves orphaned data
    if (!currentUser.isAnonymous) {
      const lastSignInMs = currentUser.metadata?.lastSignInTime
        ? Date.parse(currentUser.metadata.lastSignInTime)
        : 0;
      const recentlyAuthed =
        Date.now() - lastSensitiveReauthAtMsRef.current < 4 * 60 * 1000 ||
        (lastSignInMs > 0 && Date.now() - lastSignInMs < 4 * 60 * 1000);

      if (!recentlyAuthed) {
        const providerIds = currentUser.providerData.map((p) => p.providerId);
        const hasOnlyGoogle =
          providerIds.length === 1 && providerIds[0] === 'google.com';
        if (hasOnlyGoogle) {
          await reauthenticateWithGooglePopup();
          lastSensitiveReauthAtMsRef.current = Date.now();
        } else {
          const info = localizeFirebaseAuthError(
            { code: 'auth/requires-recent-login' },
            currentLocale
          );
          const err = new Error(info.message) as Error & { code?: string };
          err.code = 'auth/requires-recent-login';
          throw err;
        }
      }
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    hydratedUidRef.current = null;
    lastSavedProgressSigRef.current = '';
    lastSyncedAccountMetaRef.current = '';

    // 2. Skip Firestore deletion for local-only anonymous guests; delete Firestore docs for real accounts
    if (!currentUser.isAnonymous && !isEmailUnverified) {
      await deleteUserAccountData(uid);
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(`koto_state_v2_${uid}`);
      } catch {
        // Ignore
      }
      await clearLearnerOfflineData(uid);
    }
    await deleteCurrentAuthUser();

    setFirebaseUser(null);
    setUserAccount(null);
    setUserEmail('');
    setUserPhotoUrl('');
    setIsEmailUnverified(false);
    setHasOAuthToken(false);
    setOAuthTokenExpiresAtMs(null);
    setSrsCards([]);
    setExamAttempts([]);
    setSenseiSessions([]);
    setWritingSubmissions([]);
    setOfflineSyncPendingCount(0);
    applyOverrides(null);
    setRoute('dashboard');
    applyProgressState(createZeroProgressPayload('', getIsoWeekKey()), { fromRemote: true });
    showToast(
      currentLocale === 'vi'
        ? 'Đã xóa vĩnh viễn tài khoản và toàn bộ dữ liệu học tập.'
        : 'Permanently deleted your account and all study data.'
    );
  }, [firebaseUser, isEmailUnverified, uiLocale, applyOverrides, applyProgressState, showToast]);

  const dueSrsCards = srsCards
    .filter((c) => c.dueAt <= srsNowMs)
    .sort((a, b) => a.dueAt - b.dueAt);

  const relearningSrsCards = srsCards
    .filter((c) => c.dueAt > srsNowMs && c.relearnDueAt > srsNowMs)
    .sort((a, b) => a.relearnDueAt - b.relearnDueAt);

  const dueCount = dueSrsCards.length + relearningSrsCards.length;

  const srsQueue: typeof SRS_REVIEW_CARDS = dueSrsCards.map((c) => ({
    id: c.id,
    front: c.front,
    reading: c.reading,
    meaning: c.meaning,
    jlpt: c.jlpt,
    context: c.context,
  }));

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopSpeaking]);

  return (
    <KotoContext.Provider
      value={{
        authLoading,
        firebaseUser,
        userAccount,
        userEmail,
        userPhotoUrl,
        isGuestSession,
        isEmailUnverified,
        hasOAuthToken,
        oauthTokenExpiresAtMs,
        authError,
        clearAuthError,
        isSavingCloud,
        signInWithGoogle,
        signInWithEmailAccount,
        registerWithEmailAccount,
        resendEmailVerification,
        sendPasswordResetLink,
        checkEmailVerificationStatus,
        startGuestTrial,
        upgradeAccountWithGoogle,
        upgradeAccountWithEmail,
        linkGoogleToCurrentAccount,
        linkEmailToCurrentAccount,
        reauthenticateGoogleForSensitiveAction,
        reauthenticatePasswordForSensitiveAction,
        authorizeSheetsOAuth,
        invalidateSheetsToken,
        signOut,
        refreshAccountStatus,
        deleteMyAccount,
        route,
        setRoute,
        activeJlpt,
        setActiveJlpt,
        activeLessonNumber,
        setActiveLessonNumber,
        openMinnaLesson,
        completedLessons,
        toggleLessonComplete,
        markLessonComplete,
        uiLocale,
        setUiLocale,
        toggleUiLocale,
        t,
        showFurigana,
        furiganaMode,
        setFuriganaMode,
        cycleFuriganaMode,
        toggleFurigana: cycleFuriganaMode,
        studyGoal,
        setStudyGoal,
        placementProfile,
        placementModalOpen,
        setPlacementModalOpen,
        applyPlacementRecommendation,
        showRomaji,
        toggleRomaji: () => setShowRomaji((v) => !v),
        audioEnabled,
        toggleAudioEnabled: () => setAudioEnabled((v) => !v),
        speechRate,
        setSpeechRate,
        preferredVoice,
        setPreferredVoice,
        webSpeechVoiceUri,
        setWebSpeechVoiceUri,
        availableJaVoices,
        refreshJaVoices,
        shadowingGapMs,
        setShadowingGapMs,
        abLoopActive,
        setAbLoopActive,
        abCompareActive,
        speakingText,
        activeDialogueTurn,
        lastAudioText,
        speakJapanese,
        speakDialogue,
        playAbComparison,
        stopSpeaking,
        geminiKeyActive: Boolean(geminiApiKey),
        geminiKeyMasked: maskGeminiKey(geminiApiKey),
        geminiKeyValidatedAt: geminiKeyMeta?.validatedAt ?? null,
        geminiKeyModalOpen,
        setGeminiKeyModalOpen,
        geminiKeyValidating,
        activeTtsEngine: geminiApiKey && isOnline ? 'gemini-tts' : 'web-speech',
        activateGeminiKey,
        clearGeminiKey,
        selectedVocabId,
        openVocab,
        selectedKanjiChar,
        openKanji,
        returnRouteContext,
        clearReturnRouteContext,
        selectedKanaChar,
        openKana,
        kanaDrawerOpen,
        setKanaDrawerOpen,
        selectedGrammarId,
        openGrammar,
        srsCards,
        dueSrsCards,
        relearningSrsCards,
        srsQueue,
        srsReviewedCount,
        srsMasteredCount,
        completeSrsCard,
        gradeOrAddKanjiSrs,
        addSrsCard,
        addSrsCardsBatch,
        queueLessonVocabToSrs,
        recordSkillMistake,
        masteredSrsFrontSet,
        fragileSrsFrontSet,
        dueCount,
        studyTasks,
        toggleStudyTask,
        commandOpen,
        setCommandOpen,
        bookmarkedKanji,
        toggleBookmarkKanji,
        lessonDraft,
        updateLessonDraft,
        lessonStats,
        lessonCoreTotalsMap,
        registerLessonCoreTotals,
        toggleCoreItemCompleted,
        recordLessonSkillProgress,
        recordKanaQuizResult,
        weeklyMinutes,
        weeklyWeekKey,
        streakDays,
        lastStudyDate,
        examBestScore,
        examAttempts,
        recordExamScore,
        recordExamAttempt,
        senseiSessions,
        saveSenseiSession,
        deleteSenseiSession,
        writingSubmissions,
        saveWritingSubmission,
        deleteWritingSubmission,
        curriculumOverrides,
        refreshCurriculumOverrides,
        isOnline,
        offlineCachedCount,
        offlineSyncPendingCount,
        isSyncingOffline,
        deviceLabel: syncDeviceInfo.deviceLabel,
        lastCloudSyncAtMs,
        lastSyncOriginLabel,
        precacheOfflineLessons,
        syncPendingOfflineData,
        resetLocalProgress,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </KotoContext.Provider>
  );
}

export function useKoto() {
  const ctx = useContext(KotoContext);
  if (!ctx) {
    throw new Error('useKoto must be used inside KotoProvider');
  }
  return ctx;
}
