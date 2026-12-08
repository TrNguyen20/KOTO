import { KotoRoute } from '@/lib/koto-data';
import {
  LessonStatRecord,
  SrsCardRecord,
  StudyGoalTrack,
  StudyTaskItem,
  WritingSubmissionRecord,
} from '@/lib/koto-db-types';
import { UiLocale } from '@/lib/koto-i18n';
import {
  computeLessonCoreProgress,
  createEmptyLessonStat,
  LessonCoreTotals,
} from '@/lib/koto-srs';
import { AVAILABLE_LESSONS_COUNT, getLessonMeta } from '@/lib/minna-index';
import { getCoreReadingQuestions } from '@/lib/minna/reading-questions';
import { MinnaLessonPack } from '@/lib/minna-types';
import { getLessonWritingPrompts } from '@/lib/minna-writing-prompts';

export type LessonStageId = 'input' | 'practice' | 'output';

export type LessonModuleRoute =
  | 'vocabulary-lab'
  | 'kanji-studio'
  | 'grammar-studio'
  | 'lesson'
  | 'listening-and-shadowing'
  | 'reading-and-library'
  | 'speaking-and-dialogue'
  | 'writing-and-composition';

export interface LessonFlowModuleMeta {
  route: LessonModuleRoute;
  stage: LessonStageId;
  shortVi: string;
  shortEn: string;
  fullVi: string;
  fullEn: string;
}

export const LESSON_STAGE_META: Record<
  LessonStageId,
  {
    id: LessonStageId;
    labelVi: string;
    labelEn: string;
    jp: string;
    descVi: string;
    descEn: string;
  }
> = {
  input: {
    id: 'input',
    labelVi: '1. Nạp',
    labelEn: '1. Input',
    jp: 'インプット',
    descVi: 'Nạp từ vựng & chữ Hán nền tảng',
    descEn: 'Acquire core vocabulary & Kanji',
  },
  practice: {
    id: 'practice',
    labelVi: '2. Luyện',
    labelEn: '2. Practice',
    jp: '練習',
    descVi: 'Ngữ pháp, ghép câu, nghe hiểu & đọc hiểu',
    descEn: 'Grammar, drills, listening & reading',
  },
  output: {
    id: 'output',
    labelVi: '3. Dùng',
    labelEn: '3. Output',
    jp: 'アウトプット',
    descVi: 'Luyện nói Kaiwa & viết câu Sakubun',
    descEn: 'Speaking Kaiwa & Writing Sakubun',
  },
};

export const LESSON_FLOW_MODULES: LessonFlowModuleMeta[] = [
  {
    route: 'vocabulary-lab',
    stage: 'input',
    shortVi: 'Từ vựng',
    shortEn: 'Vocab',
    fullVi: 'Kho Từ vựng',
    fullEn: 'Vocabulary Lab',
  },
  {
    route: 'kanji-studio',
    stage: 'input',
    shortVi: 'Kanji',
    shortEn: 'Kanji',
    fullVi: 'Luyện Kanji',
    fullEn: 'Kanji Studio',
  },
  {
    route: 'grammar-studio',
    stage: 'practice',
    shortVi: 'Ngữ pháp',
    shortEn: 'Grammar',
    fullVi: 'Xưởng Ngữ pháp',
    fullEn: 'Grammar Studio',
  },
  {
    route: 'lesson',
    stage: 'practice',
    shortVi: 'Bài tập',
    shortEn: 'Drills',
    fullVi: 'Luyện ghép câu & Bài tập',
    fullEn: 'Sentence Drills',
  },
  {
    route: 'listening-and-shadowing',
    stage: 'practice',
    shortVi: 'Nghe',
    shortEn: 'Listen',
    fullVi: 'Nghe & Shadowing',
    fullEn: 'Listening Lab',
  },
  {
    route: 'reading-and-library',
    stage: 'practice',
    shortVi: 'Đọc',
    shortEn: 'Read',
    fullVi: 'Đọc hiểu',
    fullEn: 'Reading Comprehension',
  },
  {
    route: 'speaking-and-dialogue',
    stage: 'output',
    shortVi: 'Nói',
    shortEn: 'Speak',
    fullVi: 'Luyện nói Kaiwa',
    fullEn: 'Speaking Kaiwa',
  },
  {
    route: 'writing-and-composition',
    stage: 'output',
    shortVi: 'Viết',
    shortEn: 'Write',
    fullVi: 'Luyện viết Sakubun',
    fullEn: 'Writing Sakubun',
  },
];

export type ModuleProgressState = 'todo' | 'in-progress' | 'done';

export interface LessonModuleStatus {
  route: LessonModuleRoute;
  stage: LessonStageId;
  state: ModuleProgressState;
  pct: number;
  detailLabel: string;
}

export interface Lesson7PillarSummary {
  lessonNumber: number;
  statuses: Record<LessonModuleRoute, LessonModuleStatus>;
  doneCount: number;
  totalModules: number;
  overall7Pct: number;
  coreCompletionPct: number;
  coreCompleted: boolean;
  core6DoneCount: number;
  coreTotalDone: number;
  coreTotalItems: number;
  stageDoneCounts: Record<LessonStageId, { done: number; total: number }>;
}

export function extractLessonCoreTotals(pack: MinnaLessonPack): LessonCoreTotals {
  return {
    vocabTotal: pack.vocab.filter((v) => (v.tier ?? 'core') === 'core').length,
    kanjiTotal: pack.kanji.filter((k) => (k.tier ?? 'core') === 'core').length,
    grammarTotal: pack.grammar.reduce((acc, g) => acc + Math.max(1, g.quiz.length), 0),
    drillsTotal: pack.exercises.drills.filter((d) => (d.tier ?? 'core') === 'core').length,
    challengesTotal: pack.exercises.challenges.filter((c) => (c.tier ?? 'core') === 'core').length,
    listeningTotal: pack.listening.length,
    readingTotal: getCoreReadingQuestions(pack).length,
  };
}

export function resolveLesson7PillarSummary(params: {
  lessonNumber: number;
  stat?: LessonStatRecord;
  srsCards: SrsCardRecord[];
  writingSubmissions: WritingSubmissionRecord[];
  fallbackTotals?: Partial<LessonCoreTotals>;
}): Lesson7PillarSummary {
  const { lessonNumber, srsCards, writingSubmissions, fallbackTotals } = params;
  const stat = params.stat ?? createEmptyLessonStat();

  // Merge SRS lesson vocab/kanji awareness cleanly into Core calculation
  const srsLessonVocabCount = srsCards.filter(
    (c) => c.lesson === lessonNumber && c.kind === 'vocab'
  ).length;
  const srsLessonKanjiChars = srsCards
    .filter((c) => c.lesson === lessonNumber && c.kind === 'kanji')
    .map((c) => c.front);
  const mergedKanjiChars = Array.from(
    new Set([...(stat.kanjiPracticedChars ?? []), ...srsLessonKanjiChars])
  );
  const augmentedStat: LessonStatRecord = {
    ...stat,
    vocabQueuedCount: Math.max(stat.vocabQueuedCount ?? 0, srsLessonVocabCount),
    kanjiPracticedChars: mergedKanjiChars,
  };

  const core = computeLessonCoreProgress(augmentedStat, fallbackTotals);

  const vocabState: ModuleProgressState =
    core.vocab.done === 0 ? 'todo' : core.vocab.completed ? 'done' : 'in-progress';
  const kanjiState: ModuleProgressState =
    core.kanji.done === 0 ? 'todo' : core.kanji.completed ? 'done' : 'in-progress';

  const grammarAnswered = Object.keys(stat.grammarAnswers ?? {}).length;
  const grammarState: ModuleProgressState =
    core.grammar.done === 0 && grammarAnswered === 0
      ? 'todo'
      : core.grammar.completed
        ? 'done'
        : 'in-progress';

  const drillsAnswered = Object.keys(stat.drillAnswers ?? {}).length;
  const drillsState: ModuleProgressState =
    core.drills.done === 0 && drillsAnswered === 0
      ? 'todo'
      : core.drills.completed
        ? 'done'
        : 'in-progress';

  const listeningAnswered = Object.keys(stat.listeningAnswers ?? {}).length;
  const listeningState: ModuleProgressState =
    core.listening.done === 0 && listeningAnswered === 0
      ? 'todo'
      : core.listening.completed
        ? 'done'
        : 'in-progress';

  const readingAnswered =
    Object.keys(stat.readingAnswers ?? {}).length +
    (stat.readingChoice && !stat.readingAnswers?.q1 ? 1 : 0);
  const readingState: ModuleProgressState =
    core.reading.done === 0 && readingAnswered === 0
      ? 'todo'
      : core.reading.completed
        ? 'done'
        : 'in-progress';

  // 7. Speaking (Kaiwa — optional output enrichment)
  const speakingDoneCount = (stat.speakingCompletedIds ?? []).length;
  const speakingTotal = stat.speakingTotal ?? 0;
  const speakingPct =
    speakingTotal > 0
      ? Math.min(100, Math.round((speakingDoneCount / speakingTotal) * 100))
      : speakingDoneCount > 0
        ? 100
        : 0;
  const speakingState: ModuleProgressState =
    speakingDoneCount === 0
      ? 'todo'
      : speakingPct >= 50 || speakingDoneCount >= 2
        ? 'done'
        : 'in-progress';

  // 8. Writing (Sakubun — optional output enrichment)
  const writingSubPromptIds = writingSubmissions
    .filter((w) => w.lessonNumber === lessonNumber)
    .map((w) => w.promptId);
  const writingDoneSet = new Set([
    ...(stat.writingCompletedIds ?? []),
    ...writingSubPromptIds,
  ]);
  const writingDoneCount = writingDoneSet.size;
  const promptCount = getLessonWritingPrompts(lessonNumber).length;
  const writingTotal =
    stat.writingTotal && stat.writingTotal > 0 ? stat.writingTotal : promptCount;
  const writingPct =
    writingTotal > 0 ? Math.min(100, Math.round((writingDoneCount / writingTotal) * 100)) : 0;
  const writingState: ModuleProgressState =
    writingDoneCount === 0 ? 'todo' : writingDoneCount >= 1 ? 'done' : 'in-progress';

  const statuses: Record<LessonModuleRoute, LessonModuleStatus> = {
    'vocabulary-lab': {
      route: 'vocabulary-lab',
      stage: 'input',
      state: vocabState,
      pct: core.vocab.pct,
      detailLabel:
        core.vocab.total > 0
          ? `${core.vocab.done}/${core.vocab.total}`
          : core.vocab.done > 0
            ? `${core.vocab.done}`
            : '—',
    },
    'kanji-studio': {
      route: 'kanji-studio',
      stage: 'input',
      state: kanjiState,
      pct: core.kanji.pct,
      detailLabel:
        core.kanji.total > 0
          ? `${core.kanji.done}/${core.kanji.total}`
          : core.kanji.done > 0
            ? `${core.kanji.done}`
            : '—',
    },
    'grammar-studio': {
      route: 'grammar-studio',
      stage: 'practice',
      state: grammarState,
      pct: core.grammar.pct,
      detailLabel:
        core.grammar.total > 0
          ? `${core.grammar.done}/${core.grammar.total}`
          : grammarAnswered > 0
            ? `${core.grammar.pct}%`
            : '—',
    },
    lesson: {
      route: 'lesson',
      stage: 'practice',
      state: drillsState,
      pct: core.drills.pct,
      detailLabel:
        core.drills.total > 0
          ? `${core.drills.done}/${core.drills.total}`
          : drillsAnswered > 0
            ? `${core.drills.pct}%`
            : '—',
    },
    'listening-and-shadowing': {
      route: 'listening-and-shadowing',
      stage: 'practice',
      state: listeningState,
      pct: core.listening.pct,
      detailLabel:
        core.listening.total > 0
          ? `${core.listening.done}/${core.listening.total}`
          : listeningAnswered > 0
            ? `${core.listening.pct}%`
            : '—',
    },
    'reading-and-library': {
      route: 'reading-and-library',
      stage: 'practice',
      state: readingState,
      pct: core.reading.pct,
      detailLabel:
        core.reading.total > 0
          ? `${core.reading.done}/${core.reading.total}`
          : readingAnswered > 0
            ? `${core.reading.pct}%`
            : '—',
    },
    'speaking-and-dialogue': {
      route: 'speaking-and-dialogue',
      stage: 'output',
      state: speakingState,
      pct: speakingPct,
      detailLabel:
        speakingDoneCount > 0
          ? speakingTotal > 0
            ? `${speakingDoneCount}/${speakingTotal}`
            : `${speakingDoneCount}`
          : '—',
    },
    'writing-and-composition': {
      route: 'writing-and-composition',
      stage: 'output',
      state: writingState,
      pct: writingPct,
      detailLabel: writingDoneCount > 0 ? `${writingDoneCount}/${writingTotal}` : '—',
    },
  };

  const allValues = Object.values(statuses);
  const doneCount = allValues.filter((s) => s.state === 'done').length;
  const overall7Pct = Math.round(
    allValues.reduce((acc, s) => acc + s.pct, 0) / allValues.length
  );

  const stageDoneCounts: Record<LessonStageId, { done: number; total: number }> = {
    input: {
      done: allValues.filter((s) => s.stage === 'input' && s.state === 'done').length,
      total: 2,
    },
    practice: {
      done: allValues.filter((s) => s.stage === 'practice' && s.state === 'done').length,
      total: 4,
    },
    output: {
      done: allValues.filter((s) => s.stage === 'output' && s.state === 'done').length,
      total: 2,
    },
  };

  return {
    lessonNumber,
    statuses,
    doneCount,
    totalModules: allValues.length,
    overall7Pct,
    coreCompletionPct: core.coreCompletionPct,
    coreCompleted: core.coreCompleted,
    core6DoneCount: core.completedPillars,
    coreTotalDone: core.totalCoreDone,
    coreTotalItems: core.totalCoreItems,
    stageDoneCounts,
  };
}

export interface RecommendedStep {
  targetRoute: KotoRoute;
  nextLessonNumber?: number;
  stageLabel: string;
  title: string;
  description: string;
  ctaLabel: string;
}

export function resolveNextRecommendedStep(params: {
  summary: Lesson7PillarSummary;
  dueCount: number;
  uiLocale: UiLocale;
  studyGoal?: StudyGoalTrack;
}): RecommendedStep {
  const { summary, dueCount, uiLocale, studyGoal = 'jlpt' } = params;
  const isVi = uiLocale === 'vi';
  const meta = getLessonMeta(summary.lessonNumber);
  const code = String(summary.lessonNumber).padStart(2, '0');

  const priorityOrder: LessonModuleRoute[] =
    studyGoal === 'conversation'
      ? [
          'vocabulary-lab',
          'listening-and-shadowing',
          'speaking-and-dialogue',
          'grammar-studio',
          'lesson',
          'writing-and-composition',
          'kanji-studio',
          'reading-and-library',
        ]
      : LESSON_FLOW_MODULES.map((m) => m.route);

  const firstPendingRoute = priorityOrder.find(
    (route) => summary.statuses[route].state !== 'done'
  );
  const firstPending = firstPendingRoute
    ? LESSON_FLOW_MODULES.find((m) => m.route === firstPendingRoute)
    : undefined;

  if (firstPending) {
    const stageMeta = LESSON_STAGE_META[firstPending.stage];
    const modName = isVi ? firstPending.fullVi : firstPending.fullEn;
    const isStarted = summary.statuses[firstPending.route].state === 'in-progress';
    return {
      targetRoute: firstPending.route,
      stageLabel: isVi ? stageMeta.labelVi : stageMeta.labelEn,
      title: isVi
        ? `Bài ${code}: ${isStarted ? 'Hoàn tất' : 'Học tiếp'} ${modName}`
        : `Lesson ${code}: ${isStarted ? 'Finish' : 'Start'} ${modName}`,
      description: isVi
        ? `${meta.titleVi} · Đã xong ${summary.doneCount}/8 kỹ năng trong bài (${summary.overall7Pct}%).`
        : `${meta.titleEn} · ${summary.doneCount}/8 lesson modules complete (${summary.overall7Pct}%).`,
      ctaLabel: isVi ? `Vào ${firstPending.shortVi}` : `Open ${firstPending.shortEn}`,
    };
  }

  if (dueCount > 0) {
    return {
      targetRoute: 'review-center',
      stageLabel: isVi ? 'Củng cố SRS' : 'SRS Consolidation',
      title: isVi
        ? `Bài ${code} đã tròn 8/8! Ôn ${dueCount} thẻ đến hạn`
        : `Lesson ${code} 8/8 Complete! Review ${dueCount} Due Cards`,
      description: isVi
        ? 'Củng cố trí nhớ dài hạn bằng SM-2 trước khi chuyển sang bài tiếp theo.'
        : 'Lock in long-term retention with SM-2 before advancing.',
      ctaLabel: isVi ? 'Ôn tập SRS ngay' : 'Review SRS Now',
    };
  }

  if (summary.lessonNumber < AVAILABLE_LESSONS_COUNT) {
    const nextNum = summary.lessonNumber + 1;
    const nextCode = String(nextNum).padStart(2, '0');
    return {
      targetRoute: 'vocabulary-lab',
      nextLessonNumber: nextNum,
      stageLabel: isVi ? 'Mở khóa bài mới' : 'Next Lesson',
      title: isVi
        ? `Sẵn sàng sang Bài ${nextCode}!`
        : `Ready for Lesson ${nextCode}!`,
      description: isVi
        ? `Bạn đã hoàn thành trọn vẹn Bài ${code}. Hãy bắt đầu Chặng 1 (Nạp từ vựng) của Bài ${nextCode}.`
        : `You mastered all stages of Lesson ${code}. Start Input (Vocabulary) for Lesson ${nextCode}.`,
      ctaLabel: isVi ? `Học Bài ${nextCode}` : `Start Lesson ${nextCode}`,
    };
  }

  return {
    targetRoute: 'jlpt-exam-center',
    stageLabel: isVi ? 'Tổng kiểm tra' : 'Mastery Check',
    title: isVi ? 'Thử sức Đề thi thử JLPT' : 'Take a JLPT Mock Exam',
    description: isVi
      ? 'Đánh giá toàn diện trình độ N5–N1 và phát hiện lỗ hổng kiến thức.'
      : 'Evaluate comprehensive readiness across N5–N1.',
    ctaLabel: isVi ? 'Vào Thi thử JLPT' : 'Open Exam Center',
  };
}

export function getNextStudioInLessonFlow(params: {
  currentRoute: LessonModuleRoute;
  summary: Lesson7PillarSummary;
  dueCount: number;
  uiLocale: UiLocale;
}): RecommendedStep {
  const { currentRoute, summary, dueCount, uiLocale } = params;
  const isVi = uiLocale === 'vi';
  const idx = LESSON_FLOW_MODULES.findIndex((m) => m.route === currentRoute);
  const nextMod = idx >= 0 && idx + 1 < LESSON_FLOW_MODULES.length ? LESSON_FLOW_MODULES[idx + 1] : null;

  if (nextMod) {
    const stageMeta = LESSON_STAGE_META[nextMod.stage];
    const modName = isVi ? nextMod.fullVi : nextMod.fullEn;
    return {
      targetRoute: nextMod.route,
      stageLabel: isVi ? stageMeta.labelVi : stageMeta.labelEn,
      title: isVi ? `Bước tiếp theo: ${modName}` : `Next Step: ${modName}`,
      description: isVi ? stageMeta.descVi : stageMeta.descEn,
      ctaLabel: isVi ? `Sang ${nextMod.shortVi}` : `Go to ${nextMod.shortEn}`,
    };
  }

  return resolveNextRecommendedStep({ summary, dueCount, uiLocale });
}

export type StudyCadenceMode = 'sprint' | 'standard' | 'deep';

export interface AdaptivePlanTask extends StudyTaskItem {
  autoCompleted?: boolean;
}

export function buildAdaptiveStudyPlanTasks(params: {
  cadence: StudyCadenceMode;
  summary: Lesson7PillarSummary;
  dueCount: number;
  savedTasks: StudyTaskItem[];
  todayKey: string;
  uiLocale: UiLocale;
  studyGoal?: StudyGoalTrack;
}): AdaptivePlanTask[] {
  const {
    cadence,
    summary,
    dueCount,
    savedTasks,
    todayKey,
    uiLocale,
    studyGoal = 'jlpt',
  } = params;
  const isVi = uiLocale === 'vi';
  const code = String(summary.lessonNumber).padStart(2, '0');
  const meta = getLessonMeta(summary.lessonNumber);
  const savedMap = new Map(savedTasks.map((t) => [t.id, t]));
  const isConversation = studyGoal === 'conversation';

  const findModule = (route: LessonModuleRoute) =>
    LESSON_FLOW_MODULES.find((m) => m.route === route)!;

  const firstPendingInList = (
    routes: LessonModuleRoute[],
    fallback: LessonModuleRoute
  ) => {
    const picked = routes.find((r) => summary.statuses[r].state !== 'done');
    return findModule(picked ?? fallback);
  };

  const makeModuleTask = (
    slot: string,
    mod: LessonFlowModuleMeta,
    minutes: number,
    customSubtitleVi?: string,
    customSubtitleEn?: string
  ): AdaptivePlanTask => {
    const id = `adaptive-${todayKey}-${studyGoal}-${cadence}-${slot}`;
    const saved = savedMap.get(id);
    const modStatus = summary.statuses[mod.route];
    const autoCompleted = modStatus.state === 'done';
    const done = saved ? saved.done : autoCompleted;
    return {
      id,
      title: isVi
        ? `Bài ${code}: ${mod.fullVi}`
        : `Lesson ${code}: ${mod.fullEn}`,
      subtitle: isVi
        ? customSubtitleVi ?? `${LESSON_STAGE_META[mod.stage].labelVi} · ${meta.titleVi}`
        : customSubtitleEn ?? `${LESSON_STAGE_META[mod.stage].labelEn} · ${meta.titleEn}`,
      badge: done ? (isVi ? 'Xong' : 'Done') : `${minutes}${isVi ? 'ph' : 'm'}`,
      badgeTone: 'neutral',
      minutes,
      done,
      autoCompleted,
      targetRoute: mod.route,
    };
  };

  const makeSrsTask = (slot: string, minutes: number, capLabel?: string): AdaptivePlanTask => {
    const id = `adaptive-${todayKey}-${studyGoal}-${cadence}-${slot}`;
    const saved = savedMap.get(id);
    if (dueCount > 0) {
      const done = Boolean(saved?.done);
      return {
        id,
        title: isVi
          ? capLabel
            ? `Ôn nhanh ${capLabel} thẻ SRS`
            : `Ôn sạch ${dueCount} thẻ SRS đến hạn`
          : capLabel
            ? `Quick-review ${capLabel} SRS cards`
            : `Clear ${dueCount} due SRS cards`,
        subtitle: isVi
          ? `Hiện có ${dueCount} thẻ đến hạn · Lặp lại ngắt quãng SM-2`
          : `${dueCount} cards due today · SM-2 retention`,
        badge: done ? (isVi ? 'Xong' : 'Done') : `${dueCount}`,
        badgeTone: 'error',
        minutes,
        done,
        targetRoute: 'review-center',
      };
    }

    const vocabMod = findModule('vocabulary-lab');
    const vocabDone = summary.statuses['vocabulary-lab'].state === 'done';
    const done = saved ? saved.done : vocabDone;
    return {
      id,
      title: isVi
        ? `Bài ${code}: Nạp từ vựng vào SRS`
        : `Lesson ${code}: Queue Vocab to SRS`,
      subtitle: isVi
        ? 'Hàng đợi SRS trống · Nạp thêm từ mới để củng cố'
        : 'Review queue clear · Add new lesson words to SM-2',
      badge: done ? (isVi ? 'Xong' : 'Done') : `${minutes}${isVi ? 'ph' : 'm'}`,
      badgeTone: 'neutral',
      minutes,
      done,
      autoCompleted: vocabDone,
      targetRoute: vocabMod.route,
    };
  };

  if (cadence === 'sprint') {
    const nextMod = isConversation
      ? firstPendingInList(
          ['listening-and-shadowing', 'speaking-and-dialogue', 'vocabulary-lab', 'lesson'],
          'speaking-and-dialogue'
        )
      : firstPendingInList(
          ['grammar-studio', 'lesson', 'reading-and-library', 'vocabulary-lab'],
          'lesson'
        );
    const srsCap = dueCount > 10 ? '10' : dueCount > 0 ? String(dueCount) : undefined;
    return [
      makeSrsTask('srs', 5, srsCap),
      makeModuleTask(
        'focus',
        nextMod,
        5,
        `${isConversation ? 'Ưu tiên Giao tiếp' : 'Ưu tiên Luyện thi'} · ${LESSON_STAGE_META[nextMod.stage].labelVi}`,
        `${isConversation ? 'Conversation Focus' : 'JLPT Focus'} · ${LESSON_STAGE_META[nextMod.stage].labelEn}`
      ),
    ];
  }

  if (cadence === 'standard') {
    const inputOrSrs = makeSrsTask('srs', 8);
    const practiceMod = isConversation
      ? firstPendingInList(
          ['listening-and-shadowing', 'lesson', 'grammar-studio'],
          'listening-and-shadowing'
        )
      : firstPendingInList(
          ['grammar-studio', 'lesson', 'reading-and-library'],
          'grammar-studio'
        );
    const outputMod = isConversation
      ? firstPendingInList(['speaking-and-dialogue', 'writing-and-composition'], 'speaking-and-dialogue')
      : firstPendingInList(['writing-and-composition', 'speaking-and-dialogue'], 'writing-and-composition');
    return [
      inputOrSrs,
      makeModuleTask('practice', practiceMod, 10),
      makeModuleTask('output', outputMod, 7),
    ];
  }

  // deep (50 minutes: full 3-stage loop adapted by studyGoal)
  const inputMod = isConversation
    ? firstPendingInList(['vocabulary-lab', 'kanji-studio'], 'vocabulary-lab')
    : firstPendingInList(['kanji-studio', 'vocabulary-lab'], 'kanji-studio');
  const practiceMod1 = isConversation
    ? firstPendingInList(['listening-and-shadowing', 'lesson'], 'listening-and-shadowing')
    : firstPendingInList(['grammar-studio', 'lesson'], 'grammar-studio');
  const practiceMod2 = isConversation
    ? firstPendingInList(['grammar-studio', 'reading-and-library'], 'grammar-studio')
    : firstPendingInList(['reading-and-library', 'listening-and-shadowing'], 'reading-and-library');
  const outputMod = isConversation
    ? firstPendingInList(['speaking-and-dialogue', 'writing-and-composition'], 'speaking-and-dialogue')
    : firstPendingInList(['writing-and-composition', 'speaking-and-dialogue'], 'writing-and-composition');

  return [
    makeSrsTask('srs', 10),
    makeModuleTask('input', inputMod, 10),
    makeModuleTask('drills', practiceMod1, 12),
    makeModuleTask('comprehension', practiceMod2, 10),
    makeModuleTask('output', outputMod, 8),
  ];
}

