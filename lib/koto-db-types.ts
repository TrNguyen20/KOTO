import { JlptLevel, KotoRoute, RubySegment, SRS_REVIEW_CARDS } from '@/lib/koto-data';
import { UiLocale } from '@/lib/koto-i18n';

export type UserRole = 'admin' | 'student';
export type UserAccessStatus = 'pending' | 'active' | 'suspended';

export const BOOTSTRAP_ADMIN_EMAIL = 'trung.persie96@gmail.com';

export type SrsGrade = 'again' | 'hard' | 'good' | 'easy';
export type SrsCardKind = 'vocab' | 'kanji' | 'grammar' | 'custom';

export interface SrsCardRecord {
  id: string;
  uid: string;
  front: string;
  reading: string;
  meaning: string;
  jlpt: JlptLevel;
  context: string;
  lesson: number;
  kind: SrsCardKind;
  reps: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  dueAt: number;
  relearnDueAt: number;
  lastReviewedAt: number;
  updatedAt?: unknown;
}

export interface LessonStatRecord {
  drillsCorrect: number;
  drillsTotal: number;
  challengesSolved: number;
  challengesTotal: number;
  grammarCorrect: number;
  grammarTotal: number;
  listeningCorrect: number;
  listeningTotal: number;
  readingCorrect: number;
  readingTotal: number;
  overallScore: number;
  mastered: boolean;
  drillAnswers: Record<string, number>;
  grammarAnswers: Record<string, string>;
  listeningAnswers: Record<string, string>;
  readingAnswers?: Record<string, string>;
  readingChoice: string;
  vocabQueuedCount?: number;
  vocabTotal?: number;
  kanjiPracticedChars?: string[];
  kanjiTracedChars?: string[];
  kanjiBlindPassedChars?: string[];
  kanjiBestScores?: Record<string, number>;
  kanjiTotal?: number;
  speakingCompletedIds?: string[];
  speakingTotal?: number;
  writingCompletedIds?: string[];
  writingTotal?: number;
  vocabCompletedIds?: string[];
  grammarCompletedIds?: string[];
  drillCompletedIds?: string[];
  listeningCompletedIds?: string[];
  readingCompletedIds?: string[];
  coreCompletionPct?: number;
  coreCompleted?: boolean;
}

export interface ExamAttemptRecord {
  id: string;
  uid: string;
  jlpt: JlptLevel;
  mode: 'mock' | 'sprint';
  scope:
    | 'all-n5'
    | 'studied-only'
    | 'n4-unit6'
    | 'n4-unit7'
    | 'n4-unit8'
    | 'n4-unit9'
    | 'n4-unit10'
    | 'all-n4'
    | 'n3-unit11'
    | 'n3-unit12'
    | 'n3-unit13'
    | 'n3-unit14'
    | 'n3-unit15'
    | 'all-n3'
    | 'n2-unit16'
    | 'n2-unit17'
    | 'n2-unit18'
    | 'n2-unit19'
    | 'all-n2'
    | 'n1-unit20'
    | 'n1-unit21'
    | 'n1-unit22'
    | 'all-n1'
    | 'all-available';
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  scaledScore: number;
  durationSec: number;
  topicStats: Record<string, { correct: number; total: number }>;
  missedQuestionIds: string[];
  createdAt?: unknown;
  createdAtMs?: number;
}

export interface SenseiTurnRecord {
  id: string;
  role: 'sensei' | 'user';
  senderName: string;
  time: string;
  japanese: string;
  segments: RubySegment[];
  romaji: string;
  english: string;
  hint?: string;
  cultureMemo?: string;
  naturalnessScore?: number;
  pitchNote?: string;
  verifiedTag?: string;
  mistakeSummary?: string;
}

export interface SenseiSessionRecord {
  id: string;
  uid: string;
  scenarioId: string;
  scenarioTitle: string;
  lessonNumber: number;
  uiLocale: UiLocale;
  registerPolicy: string;
  completedGoalIds: string[];
  mistakeNotes: string[];
  turns: SenseiTurnRecord[];
  turnCount: number;
  avgNaturalness: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface WritingSubmissionRecord {
  id: string;
  uid: string;
  lessonNumber: number;
  promptId: string;
  promptTitle: string;
  submissionText: string;
  correctedJapanese: string;
  romaji: string;
  naturalnessScore: number;
  targetGrammarUsed: boolean;
  grammarCheckNote: string;
  feedback: string;
  keyTakeaway: string;
  uiLocale: UiLocale;
  createdAt?: unknown;
  createdAtMs?: number;
}

export interface StudyTaskItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeTone: 'error' | 'neutral';
  minutes: number;
  done: boolean;
  targetRoute: KotoRoute;
}

export interface UserAccountRecord {
  uid: string;
  displayName: string;
  role: UserRole;
  status: UserAccessStatus;
  activeLessonNumber: number;
  completedLessonsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  lastLoginAt?: unknown;
}

export type AuthProviderKind = 'google' | 'password' | 'multi';

export interface UserPrivateRecord {
  uid: string;
  email: string;
  authProvider?: AuthProviderKind;
  photoURL: string;
  updatedAt?: unknown;
}

export type FuriganaMode = 'always' | 'smart' | 'off';
export type StudyGoalTrack = 'jlpt' | 'conversation';
export type TtsVoiceName = 'Kore' | 'Aoede' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface PlacementProfile {
  level: JlptLevel;
  recommendedLesson: number;
  scorePct: number;
  answeredCount: number;
  completedAtMs: number;
  n5Pct?: number;
  n4Pct?: number;
  n3Pct?: number;
  n2Pct?: number;
  n1Pct?: number;
}

export interface UserProgressPayload {
  uid: string;
  activeJlpt: JlptLevel;
  activeLessonNumber: number;
  completedLessons: number[];
  srsQueue: typeof SRS_REVIEW_CARDS;
  srsReviewedCount: number;
  srsMasteredCount: number;
  studyTasks: StudyTaskItem[];
  bookmarkedKanji: string[];
  lessonDraft: Record<string, (string | null)[]>;
  lessonStats: Record<string, LessonStatRecord>;
  weeklyMinutes: number[];
  weeklyWeekKey: string;
  streakDays: number;
  lastStudyDate: string;
  examBestScore: number;
  showFurigana: boolean;
  furiganaMode?: FuriganaMode;
  studyGoal?: StudyGoalTrack;
  placementProfile?: PlacementProfile;
  showRomaji: boolean;
  audioEnabled: boolean;
  speechRate: number;
  preferredVoice?: TtsVoiceName;
  progressUpdatedAtMs?: number;
  lastSyncedDeviceId?: string;
  lastSyncedDeviceLabel?: string;
  uiLocale: UiLocale;
  updatedAt?: unknown;
}

export interface CustomVocabOverride {
  id: string;
  lesson: number;
  word: string;
  reading: string;
  romaji: string;
  pos: string;
  meaningEn: string;
  meaningVi: string;
  pitchType: string;
  audioUrl?: string;
}

export interface CustomDrillOverride {
  id: string;
  lesson: number;
  prompt: string;
  en: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

export type CurriculumOverrideDocId =
  | 'n5_custom'
  | 'n4_custom'
  | 'n3_custom'
  | 'n2_custom'
  | 'n1_custom';

export const CURRICULUM_OVERRIDE_DOCS: { id: CurriculumOverrideDocId; jlpt: JlptLevel }[] = [
  { id: 'n5_custom', jlpt: 'N5' },
  { id: 'n4_custom', jlpt: 'N4' },
  { id: 'n3_custom', jlpt: 'N3' },
  { id: 'n2_custom', jlpt: 'N2' },
  { id: 'n1_custom', jlpt: 'N1' },
];

export interface CurriculumOverridesRecord {
  id: string;
  jlpt?: JlptLevel;
  customVocab: CustomVocabOverride[];
  customDrills: CustomDrillOverride[];
  updatedByUid: string;
  updatedAt?: unknown;
}

export interface WorkspaceSheetConfigRecord {
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle: string;
  lastPushAt: string;
  lastPullAt: string;
  lastSyncSummary: string;
  updatedByUid: string;
  updatedAt?: unknown;
}

export interface LearnerAnalyticsRow {
  uid: string;
  email: string;
  displayName: string;
  status: UserAccessStatus;
  activeLessonNumber: number;
  completedLessonsCount: number;
  masteredLessonsCount: number;
  avg4PillarPct: number;
  kanaMastered: boolean;
  kanaQuizPct: number;
  kanaTracedCount: number;
  bestMockScore: number;
  examAttemptsCount: number;
  avgExamPct: number;
  srsDueCount: number;
  srsMasteredCount: number;
  senseiSessionsCount: number;
  avgSenseiNaturalness: number;
  weeklyMinutesTotal: number;
  streakDays: number;
  lastStudyDate: string;
}

export interface AdminUserRow {
  account: UserAccountRecord;
  email: string;
  authProvider?: AuthProviderKind;
  photoURL: string;
  progress?: UserProgressPayload;
  srsCards?: SrsCardRecord[];
  examAttempts?: ExamAttemptRecord[];
  senseiSessions?: SenseiSessionRecord[];
  writingSubmissions?: WritingSubmissionRecord[];
}

export interface AdminUserPageResult {
  rows: AdminUserRow[];
  lastDocId: string | null;
  hasMore: boolean;
  totalCount: number;
  pendingCount: number;
}

export function createZeroStudyTasks(): StudyTaskItem[] {
  return [
    {
      id: 'task-1',
      title: 'Lesson 01: Self-Introduction',
      subtitle: 'Start Minna no Nihongo I foundations',
      badge: 'Ready',
      badgeTone: 'neutral',
      minutes: 10,
      done: false,
      targetRoute: 'lesson',
    },
    {
      id: 'task-2',
      title: 'Queue Lesson 01 Vocabulary',
      subtitle: 'Add core words into SRS review deck',
      badge: 'Ready',
      badgeTone: 'neutral',
      minutes: 8,
      done: false,
      targetRoute: 'vocabulary-lab',
    },
    {
      id: 'task-3',
      title: 'Listening & Shadowing Check',
      subtitle: 'Practice ja-JP seminar greetings',
      badge: 'Ready',
      badgeTone: 'neutral',
      minutes: 7,
      done: false,
      targetRoute: 'listening-and-shadowing',
    },
  ];
}

export function createZeroProgressPayload(
  uid: string,
  weeklyWeekKey = ''
): Omit<UserProgressPayload, 'updatedAt'> {
  return {
    uid,
    activeJlpt: 'N5',
    activeLessonNumber: 1,
    completedLessons: [],
    srsQueue: [],
    srsReviewedCount: 0,
    srsMasteredCount: 0,
    studyTasks: createZeroStudyTasks(),
    bookmarkedKanji: [],
    lessonDraft: {},
    lessonStats: {},
    weeklyMinutes: [0, 0, 0, 0, 0, 0, 0],
    weeklyWeekKey,
    streakDays: 0,
    lastStudyDate: '',
    examBestScore: 0,
    showFurigana: true,
    furiganaMode: 'always',
    studyGoal: 'jlpt',
    showRomaji: true,
    audioEnabled: true,
    speechRate: 1.0,
    preferredVoice: 'Kore',
    progressUpdatedAtMs: 0,
    uiLocale: 'vi',
  };
}
