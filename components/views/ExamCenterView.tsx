'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Timer,
  Play,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Layers,
  TrendingUp,
  Loader2,
  RotateCcw,
  Target,
  Flag,
  Volume2,
  Square,
  BookOpen,
  Headphones,
  Lock,
  ArrowRight,
  EyeOff,
  AlertTriangle,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { DynamicExamQuestion, generateN5ExamQuestions } from '@/lib/minna/n5-engine';
import {
  computeJlptScaledBreakdown,
  evaluateStoredExamAttempt,
  ExamJlptLevel,
  ExamScope,
  getLessonJlptLevel,
  isFullLevelScope,
  JLPT_STANDARDS,
  JlptSectionSpec,
  resolveScopeJlptLevel,
  stripOptionEnglishGloss,
  summarizeExamAttemptsByLevel,
} from '@/lib/minna/jlpt-standards';
import { computeLessonMasteryBreakdown } from '@/lib/koto-srs';
import { AVAILABLE_LESSONS_COUNT } from '@/lib/minna-index';

type ExamTab = 'arena' | 'telemetry' | 'weakness' | 'history';
type ExamMode = 'sprint' | 'mock';
type ScopeCategory = 'N5' | 'N4' | 'N3' | 'N2' | 'N1' | 'MIXED';

interface ActiveExamSection {
  spec: JlptSectionSpec;
  questionIndices: number[];
}

const MODE_CONFIG: Record<
  ExamMode,
  { labelEn: string; labelVi: string; count: number; seconds: number; badgeEn: string; badgeVi: string }
> = {
  sprint: {
    labelEn: '5-Min Sprint (10Q)',
    labelVi: 'Luyện nhanh 5p (10 câu)',
    count: 10,
    seconds: 300,
    badgeEn: '5-Min Sprint',
    badgeVi: 'Luyện nhanh 5p',
  },
  mock: {
    labelEn: 'JLPT Mock (30Q)',
    labelVi: 'Thi thử JLPT (30 câu)',
    count: 30,
    seconds: 1800,
    badgeEn: 'JLPT Mock',
    badgeVi: 'Thi thử JLPT',
  },
};

const SCOPE_OPTIONS_BY_CATEGORY: Record<
  ScopeCategory,
  { id: ExamScope; labelVi: string; labelEn: string }[]
> = {
  N5: [{ id: 'all-n5', labelVi: 'Toàn bộ 25 bài N5 (L01–25)', labelEn: 'All 25 N5 Lessons (L01–25)' }],
  N4: [
    { id: 'all-n4', labelVi: 'Toàn bộ 25 bài N4 (L26–50)', labelEn: 'All 25 N4 (L26–50)' },
    { id: 'n4-unit6', labelVi: 'Unit 6 (L26–30)', labelEn: 'Unit 6 (L26–30)' },
    { id: 'n4-unit7', labelVi: 'Unit 7 (L31–35)', labelEn: 'Unit 7 (L31–35)' },
    { id: 'n4-unit8', labelVi: 'Unit 8 (L36–40)', labelEn: 'Unit 8 (L36–40)' },
    { id: 'n4-unit9', labelVi: 'Unit 9 (L41–45)', labelEn: 'Unit 9 (L41–45)' },
    { id: 'n4-unit10', labelVi: 'Unit 10 (L46–50)', labelEn: 'Unit 10 (L46–50)' },
  ],
  N3: [
    { id: 'all-n3', labelVi: 'Toàn bộ 24 bài N3 (L51–74)', labelEn: 'All 24 N3 (L51–74)' },
    { id: 'n3-unit11', labelVi: 'Unit 11 (L51–55)', labelEn: 'Unit 11 (L51–55)' },
    { id: 'n3-unit12', labelVi: 'Unit 12 (L56–60)', labelEn: 'Unit 12 (L56–60)' },
    { id: 'n3-unit13', labelVi: 'Unit 13 (L61–65)', labelEn: 'Unit 13 (L61–65)' },
    { id: 'n3-unit14', labelVi: 'Unit 14 (L66–70)', labelEn: 'Unit 14 (L66–70)' },
    { id: 'n3-unit15', labelVi: 'Unit 15 (L71–74)', labelEn: 'Unit 15 (L71–74)' },
  ],
  N2: [
    { id: 'all-n2', labelVi: 'Toàn bộ 16 bài N2 (L75–90)', labelEn: 'All 16 N2 (L75–90)' },
    { id: 'n2-unit16', labelVi: 'Unit 16 (L75–78)', labelEn: 'Unit 16 (L75–78)' },
    { id: 'n2-unit17', labelVi: 'Unit 17 (L79–82)', labelEn: 'Unit 17 (L79–82)' },
    { id: 'n2-unit18', labelVi: 'Unit 18 (L83–86)', labelEn: 'Unit 18 (L83–86)' },
    { id: 'n2-unit19', labelVi: 'Unit 19 (L87–90)', labelEn: 'Unit 19 (L87–90)' },
  ],
  N1: [
    { id: 'all-n1', labelVi: 'Toàn bộ 12 bài N1 (L91–102)', labelEn: 'All 12 N1 (L91–102)' },
    { id: 'n1-unit20', labelVi: 'Unit 20 (L91–94)', labelEn: 'Unit 20 (L91–94)' },
    { id: 'n1-unit21', labelVi: 'Unit 21 (L95–98)', labelEn: 'Unit 21 (L95–98)' },
    { id: 'n1-unit22', labelVi: 'Unit 22 (L99–102)', labelEn: 'Unit 22 (L99–102)' },
  ],
  MIXED: [
    { id: 'studied-only', labelVi: 'Chỉ bài đã học', labelEn: 'Studied Lessons Only' },
    {
      id: 'all-available',
      labelVi: `Tất cả ${AVAILABLE_LESSONS_COUNT} bài (N5–N1)`,
      labelEn: `All ${AVAILABLE_LESSONS_COUNT} Lessons (N5–N1)`,
    },
  ],
};

function getCategoryForScope(scope: ExamScope): ScopeCategory {
  if (scope === 'all-n5') return 'N5';
  if (scope === 'all-n4' || scope.startsWith('n4-')) return 'N4';
  if (scope === 'all-n3' || scope.startsWith('n3-')) return 'N3';
  if (scope === 'all-n2' || scope.startsWith('n2-')) return 'N2';
  if (scope === 'all-n1' || scope.startsWith('n1-')) return 'N1';
  return 'MIXED';
}

function formatScopeLabel(scope: string, isVi: boolean): string {
  for (const cat of Object.values(SCOPE_OPTIONS_BY_CATEGORY)) {
    const match = cat.find((item) => item.id === scope);
    if (match) return isVi ? match.labelVi : match.labelEn;
  }
  return scope;
}

export function ExamCenterView() {
  const {
    activeJlpt,
    addSrsCard,
    addSrsCardsBatch,
    recordSkillMistake,
    setPlacementModalOpen,
    openGrammar,
    openMinnaLesson,
    setRoute,
    showToast,
    speakJapanese,
    stopSpeaking,
    speakingText,
    examAttempts,
    recordExamAttempt,
    completedLessons,
    activeLessonNumber,
    lessonStats,
    srsCards,
    srsMasteredCount,
    uiLocale,
    t,
  } = useKoto();

  const isVi = uiLocale === 'vi';

  const [tab, setTab] = useState<ExamTab>('arena');
  const [mode, setMode] = useState<ExamMode>('sprint');
  const [scope, setScope] = useState<ExamScope>('all-n5');
  const [scopeCategory, setScopeCategory] = useState<ScopeCategory>('N5');
  const [prioritizeMissed, setPrioritizeMissed] = useState(true);

  const [questions, setQuestions] = useState<DynamicExamQuestion[]>([]);
  const [poolSize, setPoolSize] = useState(0);
  const [coveredCount, setCoveredCount] = useState(25);
  const [loadingExam, setLoadingExam] = useState(false);

  const [examRunning, setExamRunning] = useState(false);
  const [examDone, setExamDone] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [listeningPlays, setListeningPlays] = useState<Record<string, number>>({});

  // Sequential section timer & lock state (enforced in 'mock' mode)
  const [activeSectionPos, setActiveSectionPos] = useState(0);
  const [lockedSectionPositions, setLockedSectionPositions] = useState<number[]>([]);
  const [confirmAdvanceSection, setConfirmAdvanceSection] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.sprint.seconds);

  const endTimeMsRef = useRef<number | null>(null);
  const sectionStartedAtMsRef = useRef<number>(0);
  const accumulatedDurationSecRef = useRef<number>(0);
  const submittingRef = useRef(false);

  const selectedLevel: ExamJlptLevel = useMemo(
    () => resolveScopeJlptLevel(scope, activeJlpt),
    [scope, activeJlpt]
  );
  const levelStandard = JLPT_STANDARDS[selectedLevel];
  const levelSummaries = useMemo(
    () => summarizeExamAttemptsByLevel(examAttempts),
    [examAttempts]
  );
  const activeLevelSummary = levelSummaries[selectedLevel];

  const examSections: ActiveExamSection[] = useMemo(() => {
    const built: ActiveExamSection[] = [];
    for (const spec of levelStandard.sections) {
      const indices: number[] = [];
      questions.forEach((q, idx) => {
        if (spec.kinds.includes(q.kind)) {
          indices.push(idx);
        }
      });
      if (indices.length > 0) {
        built.push({ spec, questionIndices: indices });
      }
    }
    return built;
  }, [levelStandard.sections, questions]);

  const isStrictMockActive = examRunning && mode === 'mock';
  const currentSection = examSections[activeSectionPos] ?? null;

  const questionSectionPosMap = useMemo(() => {
    const map: Record<number, number> = {};
    examSections.forEach((sec, secPos) => {
      sec.questionIndices.forEach((qIdx) => {
        map[qIdx] = secPos;
      });
    });
    return map;
  }, [examSections]);

  const recentMissedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const attempt of examAttempts.slice(0, 5)) {
      for (const id of attempt.missedQuestionIds ?? []) {
        ids.add(id);
      }
    }
    return Array.from(ids);
  }, [examAttempts]);

  const buildFreshExam = useCallback(
    async (
      targetMode: ExamMode,
      targetScope: ExamScope,
      useMissedPriority: boolean,
      autoStart: boolean
    ) => {
      stopSpeaking();
      setLoadingExam(true);
      setConfirmAdvanceSection(false);
      try {
        const targetLevel = resolveScopeJlptLevel(targetScope, activeJlpt);
        const res = await generateN5ExamQuestions({
          mode: targetMode,
          scope: targetScope,
          completedLessons,
          activeLessonNumber,
          prioritizeMissedIds: useMissedPriority ? recentMissedIds : [],
          desiredCount: MODE_CONFIG[targetMode].count,
        });

        setQuestions(res.questions);
        setPoolSize(res.poolSize);
        setCoveredCount(res.coveredLessons.length);
        setActiveIdx(0);
        setAnswers({});
        setFlaggedIds({});
        setListeningPlays({});
        setExamDone(false);
        setActiveSectionPos(0);
        setLockedSectionPositions([]);
        accumulatedDurationSecRef.current = 0;

        let initialSeconds = MODE_CONFIG[targetMode].seconds;
        if (targetMode === 'mock') {
          const firstNonEmptySection = JLPT_STANDARDS[targetLevel].sections.find((spec) =>
            res.questions.some((q) => spec.kinds.includes(q.kind))
          );
          if (firstNonEmptySection) {
            initialSeconds = firstNonEmptySection.mockSeconds;
          }
        }
        setSecondsLeft(initialSeconds);

        if (autoStart) {
          submittingRef.current = false;
          const now = performance.now();
          sectionStartedAtMsRef.current = now;
          endTimeMsRef.current = now + initialSeconds * 1000;
          setExamRunning(true);
        } else {
          setExamRunning(false);
          endTimeMsRef.current = null;
        }
      } finally {
        setLoadingExam(false);
      }
    },
    [activeJlpt, completedLessons, activeLessonNumber, recentMissedIds, stopSpeaking]
  );

  // Prepare an initial preview deck once on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const initialScope: ExamScope =
      activeJlpt === 'N1'
        ? 'all-n1'
        : activeJlpt === 'N2'
          ? 'all-n2'
          : activeJlpt === 'N3'
            ? 'all-n3'
            : activeJlpt === 'N4'
              ? 'all-n4'
              : 'all-n5';
    setScope(initialScope);
    setScopeCategory(getCategoryForScope(initialScope));
    void buildFreshExam('sprint', initialScope, true, false);
  }, [activeJlpt, buildFreshExam]);

  const finishAndGrade = useCallback(
    (timedOut = false) => {
      if (submittingRef.current || examDone || questions.length === 0) return;
      submittingRef.current = true;
      setConfirmAdvanceSection(false);

      const now = performance.now();
      const currentSectionElapsed =
        sectionStartedAtMsRef.current > 0
          ? Math.max(0, Math.round((now - sectionStartedAtMsRef.current) / 1000))
          : 0;

      if (endTimeMsRef.current !== null && !timedOut) {
        const remaining = Math.max(0, Math.ceil((endTimeMsRef.current - now) / 1000));
        setSecondsLeft(remaining);
      } else {
        setSecondsLeft(0);
      }

      endTimeMsRef.current = null;
      setExamRunning(false);
      setExamDone(true);
      setLockedSectionPositions([]);

      const durationSec = Math.max(
        1,
        Math.min(14400, accumulatedDurationSecRef.current + currentSectionElapsed)
      );

      let correctCount = 0;
      const missedQuestionIds: string[] = [];
      const topicStats: Record<string, { correct: number; total: number }> = {};

      for (const q of questions) {
        const lessonKey = `L${String(q.lesson).padStart(2, '0')}`;
        if (!topicStats[lessonKey]) {
          topicStats[lessonKey] = { correct: 0, total: 0 };
        }
        topicStats[lessonKey].total += 1;

        const secKey = `SEC_${q.kind}`;
        if (!topicStats[secKey]) {
          topicStats[secKey] = { correct: 0, total: 0 };
        }
        topicStats[secKey].total += 1;

        const isCorrect = answers[q.id] === q.correctIdx;
        if (isCorrect) {
          correctCount += 1;
          topicStats[lessonKey].correct += 1;
          topicStats[secKey].correct += 1;
        } else {
          missedQuestionIds.push(q.id);
          const optEn = q.options[q.correctIdx] ?? '';
          const optVi = q.optionsVi?.[q.correctIdx] ?? stripOptionEnglishGloss(optEn);
          recordSkillMistake({
            key: `exam-${q.id}`,
            front: q.audioText || q.prompt,
            reading: isVi ? optVi : optEn,
            meaning: isVi ? q.promptVi || q.promptEn : q.promptEn,
            lesson: q.lesson,
            jlpt: getLessonJlptLevel(q.lesson),
            kind: q.kind === 'grammar' ? 'grammar' : 'vocab',
            context: isVi ? q.explanationVi || q.explanation : q.explanation,
            silent: true,
          });
        }
      }

      const percentage = Math.round((correctCount / questions.length) * 100);
      const breakdown = computeJlptScaledBreakdown(selectedLevel, questions, answers);
      const scaledScore = breakdown.totalScaled;

      stopSpeaking();
      recordExamAttempt({
        jlpt: selectedLevel,
        mode,
        scope,
        correctCount,
        totalQuestions: questions.length,
        percentage,
        scaledScore,
        durationSec,
        topicStats,
        missedQuestionIds,
      });

      const verdictLabel =
        breakdown.verdict === 'PASS'
          ? t('合格 Đạt chuẩn', '合格 Passed')
          : breakdown.verdict === 'FAIL_CUTOFF'
            ? t(
                `不合格 Trượt điểm liệt (${breakdown.failedCutoffSections
                  .map((s) => (isVi ? s.spec.shortLabelVi : s.spec.shortLabelEn))
                  .join(', ')})`,
                `不合格 Cutoff Fail (${breakdown.failedCutoffSections
                  .map((s) => s.spec.shortLabelEn)
                  .join(', ')})`
              )
            : t(`不合格 Chưa đạt chuẩn ${breakdown.passScore}`, `不合格 Below ${breakdown.passScore}`);

      showToast(
        timedOut
          ? t(
              `Hết giờ — ${scaledScore}/180 điểm · ${verdictLabel}`,
              `Time expired — ${scaledScore}/180 pts · ${verdictLabel}`
            )
          : t(
              `Đã chấm JLPT ${selectedLevel}: ${scaledScore}/180 điểm · ${verdictLabel}`,
              `JLPT ${selectedLevel} graded: ${scaledScore}/180 pts · ${verdictLabel}`
            )
      );
    },
    [
      examDone,
      questions,
      selectedLevel,
      mode,
      scope,
      answers,
      recordExamAttempt,
      recordSkillMistake,
      showToast,
      isVi,
      t,
      stopSpeaking,
    ]
  );

  const advanceToNextSection = useCallback(
    (timedOut = false) => {
      if (!examRunning || examDone) return;
      stopSpeaking();
      setConfirmAdvanceSection(false);

      const now = performance.now();
      const currentElapsed =
        sectionStartedAtMsRef.current > 0
          ? Math.max(0, Math.round((now - sectionStartedAtMsRef.current) / 1000))
          : 0;
      accumulatedDurationSecRef.current += currentElapsed;

      const nextPos = activeSectionPos + 1;
      if (mode === 'mock' && nextPos < examSections.length) {
        setLockedSectionPositions((prev) =>
          prev.includes(activeSectionPos) ? prev : [...prev, activeSectionPos]
        );
        const nextSection = examSections[nextPos];
        const nextSeconds = nextSection.spec.mockSeconds;
        setActiveSectionPos(nextPos);
        setActiveIdx(nextSection.questionIndices[0] ?? 0);
        setSecondsLeft(nextSeconds);
        sectionStartedAtMsRef.current = now;
        endTimeMsRef.current = now + nextSeconds * 1000;

        showToast(
          timedOut
            ? t(
                `Hết giờ tiết trước — Chuyển sang ${nextSection.spec.labelVi}`,
                `Section time expired — Moving to ${nextSection.spec.labelEn}`
              )
            : t(
                `Đã khóa tiết cũ · Bắt đầu ${nextSection.spec.labelVi}`,
                `Previous section locked · Started ${nextSection.spec.labelEn}`
              )
        );
      } else {
        finishAndGrade(timedOut);
      }
    },
    [
      examRunning,
      examDone,
      stopSpeaking,
      activeSectionPos,
      mode,
      examSections,
      showToast,
      t,
      finishAndGrade,
    ]
  );

  useEffect(() => {
    if (!examRunning || examDone) return;
    const timer = setInterval(() => {
      if (endTimeMsRef.current === null) return;
      const remaining = Math.max(
        0,
        Math.ceil((endTimeMsRef.current - performance.now()) / 1000)
      );
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        if (mode === 'mock' && activeSectionPos + 1 < examSections.length) {
          advanceToNextSection(true);
        } else {
          finishAndGrade(true);
        }
      }
    }, 250);
    return () => clearInterval(timer);
  }, [
    examRunning,
    examDone,
    mode,
    activeSectionPos,
    examSections.length,
    advanceToNextSection,
    finishAndGrade,
  ]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const activeQuestion = questions[activeIdx] ?? null;
  const currentAnsweredCount = questions.filter((q) => typeof answers[q.id] === 'number').length;
  const currentCorrectCount = questions.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctIdx ? 1 : 0),
    0
  );
  const currentBreakdown = useMemo(
    () => computeJlptScaledBreakdown(selectedLevel, questions, answers),
    [selectedLevel, questions, answers]
  );

  // Check if active reading passage spans multiple consecutive questions
  const sharedPassageRange = useMemo(() => {
    if (!activeQuestion?.passageId) return null;
    const indices: number[] = [];
    questions.forEach((q, idx) => {
      if (q.passageId === activeQuestion.passageId) indices.push(idx + 1);
    });
    if (indices.length <= 1) return null;
    return {
      first: indices[0],
      last: indices[indices.length - 1],
    };
  }, [activeQuestion, questions]);

  // Listening constraints inside strict mock mode
  const isListeningSectionActive =
    isStrictMockActive && activeQuestion?.kind === 'listening';
  const listeningCompletedForActive =
    !isListeningSectionActive ||
    (activeQuestion
      ? (listeningPlays[activeQuestion.id] ?? 0) >= 1 ||
        typeof answers[activeQuestion.id] === 'number'
      : true);

  const canNavigateToQuestionIndex = useCallback(
    (targetIdx: number): boolean => {
      if (!isStrictMockActive) return true;
      const targetSecPos = questionSectionPosMap[targetIdx] ?? 0;
      if (targetSecPos !== activeSectionPos) return false;
      if (lockedSectionPositions.includes(targetSecPos)) return false;
      if (currentSection?.spec.id === 'listening' && targetIdx < activeIdx) {
        return false;
      }
      if (
        currentSection?.spec.id === 'listening' &&
        targetIdx > activeIdx &&
        !listeningCompletedForActive
      ) {
        return false;
      }
      return true;
    },
    [
      isStrictMockActive,
      questionSectionPosMap,
      activeSectionPos,
      lockedSectionPositions,
      currentSection,
      activeIdx,
      listeningCompletedForActive,
    ]
  );

  // Section boundary calculations for Prev/Next buttons
  const currentSectionIndices = currentSection?.questionIndices ?? [];
  const firstIdxInActiveSection =
    isStrictMockActive && currentSectionIndices.length > 0
      ? currentSectionIndices[0]
      : 0;
  const lastIdxInActiveSection =
    isStrictMockActive && currentSectionIndices.length > 0
      ? currentSectionIndices[currentSectionIndices.length - 1]
      : Math.max(0, questions.length - 1);

  const prevDisabled =
    activeIdx <= firstIdxInActiveSection || isListeningSectionActive;
  const nextDisabled =
    activeIdx >= lastIdxInActiveSection ||
    (isListeningSectionActive && !listeningCompletedForActive);

  // Missed + flagged cards for post-exam bulk SM-2 export
  const missedOrFlaggedQuestions = useMemo(() => {
    if (!examDone) return [];
    return questions.filter(
      (q) => answers[q.id] !== q.correctIdx || Boolean(flaggedIds[q.id])
    );
  }, [examDone, questions, answers, flaggedIds]);

  const luckyGuessCount = useMemo(() => {
    if (!examDone) return 0;
    return questions.filter(
      (q) => answers[q.id] === q.correctIdx && Boolean(flaggedIds[q.id])
    ).length;
  }, [examDone, questions, answers, flaggedIds]);

  const handleBulkExportToSrs = useCallback(() => {
    if (missedOrFlaggedQuestions.length === 0) return;
    addSrsCardsBatch(
      missedOrFlaggedQuestions.map((q) => {
        const optEn = q.options[q.correctIdx] ?? '';
        const optVi = q.optionsVi?.[q.correctIdx] ?? stripOptionEnglishGloss(optEn);
        return {
          sourceId: q.id,
          front: q.audioText || q.prompt,
          reading: isVi ? optVi : optEn,
          meaning: isVi ? q.promptVi || q.promptEn : q.promptEn,
          jlpt: getLessonJlptLevel(q.lesson),
          context: isVi ? q.explanationVi || q.explanation : q.explanation,
          lesson: q.lesson,
          kind: q.kind === 'grammar' ? 'grammar' : 'vocab',
        };
      })
    );
  }, [missedOrFlaggedQuestions, addSrsCardsBatch, isVi]);

  // Level-scoped lesson mastery calculations for KPI & Telemetry
  const levelLessonBounds =
    selectedLevel === 'N1'
      ? { min: 91, max: 102, total: 12 }
      : selectedLevel === 'N2'
        ? { min: 75, max: 90, total: 16 }
        : selectedLevel === 'N3'
          ? { min: 51, max: 74, total: 24 }
          : selectedLevel === 'N4'
            ? { min: 26, max: 50, total: 25 }
            : { min: 1, max: 25, total: 25 };

  const completedLevelCount = completedLessons.filter(
    (n) => n >= levelLessonBounds.min && n <= levelLessonBounds.max
  ).length;
  const masteredLevelCount = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, stat]) => {
        const num = Number(k);
        return num >= levelLessonBounds.min && num <= levelLessonBounds.max && stat.mastered;
      }).length,
    [lessonStats, levelLessonBounds.min, levelLessonBounds.max]
  );

  const skillSpectrum = useMemo(() => {
    const lessonEntries = Object.values(lessonStats);
    const avg = (vals: number[]) =>
      vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;

    const drillScores = lessonEntries
      .filter((s) => s.drillsTotal + s.challengesTotal > 0)
      .map((s) => computeLessonMasteryBreakdown(s).drillsPct);
    const grammarScores = lessonEntries
      .filter((s) => s.grammarTotal > 0)
      .map((s) => computeLessonMasteryBreakdown(s).grammarPct);
    const listeningScores = lessonEntries
      .filter((s) => s.listeningTotal > 0)
      .map((s) => computeLessonMasteryBreakdown(s).listeningPct);
    const readingScores = lessonEntries
      .filter((s) => s.readingTotal > 0)
      .map((s) => computeLessonMasteryBreakdown(s).readingPct);

    const srsVocabPct =
      srsCards.length > 0
        ? Math.round((srsMasteredCount / Math.max(10, srsCards.length)) * 100)
        : 0;
    const vocabScore = Math.max(avg(drillScores), srsVocabPct);
    const levelLessonPct = Math.round((completedLevelCount / levelLessonBounds.total) * 100);
    const examReadiness = Math.round((activeLevelSummary.bestScore / 180) * 100);

    return [
      {
        label: isVi ? 'Từ vựng & Luyện tập (語彙・練習)' : 'Vocabulary & Drills (語彙・練習)',
        pct: vocabScore,
        color: 'bg-tertiary',
      },
      {
        label: isVi
          ? `Kanji & Tiến độ ${selectedLevel} (漢字・進捗)`
          : `Kanji & ${selectedLevel} Progress (漢字・進捗)`,
        pct: levelLessonPct,
        color: 'bg-tertiary',
      },
      {
        label: isVi ? 'Độ chính xác Ngữ pháp (文法)' : 'Grammar Accuracy (文法)',
        pct: grammarScores.length > 0 ? avg(grammarScores) : examReadiness,
        color: 'bg-primary',
      },
      {
        label: isVi
          ? `Điểm Thi thử ${selectedLevel} cao nhất (模擬試験)`
          : `${selectedLevel} Mock Peak (模擬試験)`,
        pct: examReadiness,
        color: 'bg-secondary',
      },
      {
        label: isVi ? 'Đọc hiểu (読解)' : 'Reading Comp (読解)',
        pct: avg(readingScores),
        color: 'bg-secondary',
      },
      {
        label: isVi ? 'Nghe hiểu (聴解)' : 'Listening Check (聴解)',
        pct: avg(listeningScores),
        color: 'bg-primary',
      },
    ];
  }, [
    lessonStats,
    srsCards.length,
    srsMasteredCount,
    completedLevelCount,
    levelLessonBounds.total,
    activeLevelSummary.bestScore,
    selectedLevel,
    isVi,
  ]);

  // Dynamic Weakness Matrix built from lessonStats, examAttempts topicStats, and SM-2 lapses
  const weaknessItems = useMemo(() => {
    const items: {
      id: string;
      priority: number;
      tag: string;
      title: string;
      detail: string;
      actionLabel: string;
      onAction: () => void;
    }[] = [];

    const weakLessons = Object.entries(lessonStats)
      .map(([k, stat]) => ({
        lesson: Number(k),
        stat,
        breakdown: computeLessonMasteryBreakdown(stat),
      }))
      .filter(
        (x) =>
          x.lesson >= 1 &&
          x.lesson <= AVAILABLE_LESSONS_COUNT &&
          !x.breakdown.mastered &&
          (x.stat.drillsTotal > 0 ||
            x.stat.grammarTotal > 0 ||
            x.stat.listeningTotal > 0 ||
            x.stat.readingTotal > 0)
      )
      .sort((a, b) => a.breakdown.overallScore - b.breakdown.overallScore)
      .slice(0, 4);

    for (const wl of weakLessons) {
      const code = `L${String(wl.lesson).padStart(2, '0')}`;
      items.push({
        id: `weak-lesson-${wl.lesson}`,
        priority: items.length + 1,
        tag: isVi
          ? `BÀI ${code} · ĐẠT ${wl.breakdown.overallScore}%`
          : `LESSON ${code} · ${wl.breakdown.overallScore}% MASTERY`,
        title: isVi
          ? `${code} cần đạt ≥70% trên cả 4 kỹ năng`
          : `${code} Needs ≥70% Across 4 Pillars`,
        detail: isVi
          ? `Bài tập ${wl.breakdown.drillsPct}% · Ngữ pháp ${wl.breakdown.grammarPct}% · Nghe ${wl.breakdown.listeningPct}% · Đọc ${wl.breakdown.readingPct}%`
          : `Drills ${wl.breakdown.drillsPct}% · Grammar ${wl.breakdown.grammarPct}% · Listening ${wl.breakdown.listeningPct}% · Reading ${wl.breakdown.readingPct}%`,
        actionLabel: isVi ? `Mở Bài ${code}` : `Open Lesson ${code}`,
        onAction: () => openMinnaLesson(wl.lesson, 'lesson'),
      });
    }

    const topicAgg: Record<string, { correct: number; total: number }> = {};
    for (const att of examAttempts.slice(0, 5)) {
      for (const [topicKey, counts] of Object.entries(att.topicStats ?? {})) {
        if (!topicKey.startsWith('L')) continue;
        if (!topicAgg[topicKey]) topicAgg[topicKey] = { correct: 0, total: 0 };
        topicAgg[topicKey].correct += counts.correct;
        topicAgg[topicKey].total += counts.total;
      }
    }
    const weakTopics = Object.entries(topicAgg)
      .map(([topicKey, c]) => ({
        topicKey,
        lessonNum: Number(topicKey.replace('L', '')),
        pct: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 100,
        correct: c.correct,
        total: c.total,
      }))
      .filter((topic) => topic.pct < 75 && topic.total > 0 && !Number.isNaN(topic.lessonNum))
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 3);

    for (const wt of weakTopics) {
      items.push({
        id: `weak-topic-${wt.topicKey}`,
        priority: items.length + 1,
        tag: isVi
          ? `SAI TRONG ĐỀ · ${wt.topicKey} (${wt.correct}/${wt.total})`
          : `EXAM MISS · ${wt.topicKey} (${wt.correct}/${wt.total})`,
        title: isVi
          ? `${wt.topicKey} đạt ${wt.pct}% trong các đề gần đây`
          : `${wt.topicKey} Accuracy ${wt.pct}% in Recent Exams`,
        detail: isVi
          ? `Các câu làm sai từ Bài ${wt.lessonNum} sẽ tự động được ưu tiên khi bật "Ưu tiên câu từng sai" ở Đấu trường Thi.`
          : `Missed items from Lesson ${wt.lessonNum} are automatically prioritized when "Revisit Missed" is enabled in Mock Arena.`,
        actionLabel: isVi ? `Ôn ngữ pháp ${wt.topicKey}` : `Review ${wt.topicKey} Grammar`,
        onAction: () => openMinnaLesson(wt.lessonNum, 'grammar-studio'),
      });
    }

    const fragileCards = srsCards.filter((c) => c.lapses > 0 || c.easeFactor < 2.2);
    if (fragileCards.length > 0) {
      items.push({
        id: 'weak-srs-lapses',
        priority: items.length + 1,
        tag: isVi
          ? `TRÍ NHỚ SM-2 · ${fragileCards.length} THẺ HAY QUÊN`
          : `SM-2 RETENTION · ${fragileCards.length} FRAGILE CARDS`,
        title: isVi
          ? `Củng cố thẻ hay quên (${fragileCards.slice(0, 3).map((c) => c.front).join(' · ')})`
          : `Consolidate Lapsed Cards (${fragileCards.slice(0, 3).map((c) => c.front).join(' · ')})`,
        detail: isVi
          ? `Có ${fragileCards.length} thẻ trong bộ SM-2 từng bị nhấn Quên hoặc hệ số dễ < 2.20 cần ôn lại ngay.`
          : `${fragileCards.length} cards in your SM-2 deck have recorded lapses or ease < 2.20 and need active recall reinforcement.`,
        actionLabel: isVi ? 'Mở Trung tâm Ôn SRS' : 'Open SM-2 Review Center',
        onAction: () => setRoute('review-center'),
      });
    }

    return items;
  }, [lessonStats, examAttempts, srsCards, openMinnaLesson, setRoute, isVi]);

  const levelBestScore = activeLevelSummary.bestScore;
  const levelBestPct = Math.round((levelBestScore / 180) * 100);
  const levelBestVerdict = activeLevelSummary.bestDiagnostic?.verdict;
  const latestLevelAttempt = activeLevelSummary.latestAttempt;

  const displayedOptions = useMemo(() => {
    if (!activeQuestion) return [];
    if (isStrictMockActive) {
      return activeQuestion.optionsClean;
    }
    if (isVi && activeQuestion.optionsVi && activeQuestion.optionsVi.length > 0) {
      return activeQuestion.optionsVi;
    }
    return activeQuestion.options;
  }, [activeQuestion, isStrictMockActive, isVi]);

  const handleSelectCategory = (cat: ScopeCategory) => {
    if (examRunning) return;
    setScopeCategory(cat);
    const defaultScope = SCOPE_OPTIONS_BY_CATEGORY[cat][0].id;
    setScope(defaultScope);
    void buildFreshExam(mode, defaultScope, prioritizeMissed, false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Workspace Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '模擬試験センター · Hệ thống Thi thử JLPT N5–N1 Chuẩn Quy cách',
              '模擬試験センター · Official-Standard JLPT N5–N1 Exam Engine'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Trung tâm Thi thử JLPT & Phân tích', 'JLPT Exam Center & Analytics')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPlacementModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary-fixed/50 border border-secondary/30 text-secondary text-xs font-semibold hover:bg-secondary-fixed cursor-pointer whitespace-nowrap shrink-0"
          >
            <Target className="w-3.5 h-3.5" />
            <span>{t('Kiểm tra trình độ 5p', '5-Min Placement')}</span>
          </button>

          <div className="flex flex-wrap gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10">
            {[
              { id: 'arena' as const, label: t('Đấu trường Thi', 'Mock Arena') },
              { id: 'telemetry' as const, label: t('Biểu đồ Sẵn sàng', 'Readiness Telemetry') },
              {
                id: 'weakness' as const,
                label: t(
                  `Ma trận Điểm yếu (${weaknessItems.length})`,
                  `Weakness Matrix (${weaknessItems.length})`
                ),
              },
              {
                id: 'history' as const,
                label: t(
                  `Lịch sử Thi (${examAttempts.length})`,
                  `Exam Archive (${examAttempts.length})`
                ),
              },
            ].map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setTab(tabItem.id)}
                className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                  tab === tabItem.id
                    ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border-transparent'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Dynamic Readiness Banner + 3 KPI Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">
              {t(`Điểm JLPT ${selectedLevel} cao nhất`, `JLPT ${selectedLevel} Best Score`)}
              {activeLevelSummary.bestAttempt && (
                <span className="text-outline font-normal ml-1.5">
                  ·{' '}
                  {isFullLevelScope(activeLevelSummary.bestAttempt.scope) &&
                  activeLevelSummary.bestAttempt.mode === 'mock'
                    ? t('Đề chuẩn cấp độ', 'Official Mock')
                    : t('Đề luyện theo Unit/Nhanh', 'Unit / Sprint')}
                </span>
              )}
            </div>
            <div className="font-serif text-3xl font-bold text-on-surface tabular-nums">
              {levelBestScore}{' '}
              <span className="text-base font-normal text-outline">
                / 180 {t('điểm', 'pts')}
              </span>
            </div>
            <p
              className={`text-xs font-semibold ${
                levelBestVerdict === 'FAIL_CUTOFF'
                  ? 'text-error'
                  : levelBestVerdict === 'PASS'
                    ? 'text-tertiary'
                    : 'text-on-surface-variant'
              }`}
            >
              {levelBestScore === 0
                ? t(
                    `Chưa có bài thi ${selectedLevel} nào được chấm · Mức đỗ: ${levelStandard.passScore} điểm`,
                    `No graded ${selectedLevel} exam yet · Pass threshold: ${levelStandard.passScore} pts`
                  )
                : levelBestVerdict === 'PASS'
                  ? t(
                      `Đạt chuẩn ${selectedLevel} (+${levelBestScore - levelStandard.passScore} điểm trên mức đỗ ${levelStandard.passScore}) · Đủ điểm liệt`,
                      `Passed ${selectedLevel} (+${levelBestScore - levelStandard.passScore} above ${levelStandard.passScore}) · All cutoffs met`
                    )
                  : levelBestVerdict === 'FAIL_CUTOFF'
                    ? t(
                        `Tổng ≥ ${levelStandard.passScore} nhưng TRƯỢT ĐIỂM LIỆT: ${activeLevelSummary.bestDiagnostic?.failedCutoffSections
                          .map((s) => (isVi ? s.spec.shortLabelVi : s.spec.shortLabelEn))
                          .join(', ')}`,
                        `Total ≥ ${levelStandard.passScore} but FAILED SECTIONAL CUTOFF: ${activeLevelSummary.bestDiagnostic?.failedCutoffSections
                          .map((s) => s.spec.shortLabelEn)
                          .join(', ')}`
                      )
                    : t(
                        `Cần thêm ${Math.max(0, levelStandard.passScore - levelBestScore)} điểm để đạt chuẩn đỗ ${levelStandard.passScore} (${selectedLevel})`,
                        `${Math.max(0, levelStandard.passScore - levelBestScore)} pts needed to reach ${selectedLevel} pass threshold (${levelStandard.passScore})`
                      )}
            </p>
          </div>
          <div
            className={`w-16 h-16 rounded-xs border-2 flex flex-col items-center justify-center font-serif rotate-[-4deg] shrink-0 ${
              levelBestVerdict === 'PASS'
                ? 'border-tertiary/80 text-tertiary bg-tertiary-fixed/20'
                : levelBestVerdict === 'FAIL_CUTOFF'
                  ? 'border-error/80 text-error bg-error-container/30'
                  : 'border-primary/80 text-primary bg-primary-fixed/15'
            }`}
          >
            <span className="text-base font-bold">
              {levelBestVerdict === 'PASS'
                ? '合格'
                : levelBestVerdict === 'FAIL_CUTOFF'
                  ? '追試'
                  : '準備'}
            </span>
            <span className="text-[10px] font-mono tabular-nums">{levelBestPct}%</span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">
            {t(`Lần thi ${selectedLevel} gần nhất`, `Latest ${selectedLevel} Attempt`)}
          </div>
          <div className="font-mono text-2xl font-bold text-on-surface mt-1 tabular-nums">
            {latestLevelAttempt
              ? `${latestLevelAttempt.correctCount} / ${latestLevelAttempt.totalQuestions}`
              : '0 / 10'}
          </div>
          <div className="text-xs text-tertiary mt-1 tabular-nums">
            {latestLevelAttempt
              ? `${activeLevelSummary.latestDiagnostic?.totalScaled ?? latestLevelAttempt.scaledScore}/180 · ${
                  latestLevelAttempt.mode === 'mock'
                    ? t('Thi thử', 'Mock')
                    : t('Nhanh 5p', 'Sprint')
                }`
              : t('Chưa thi', 'Not started')}
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">
            {t(`Chuẩn Thành thạo ${selectedLevel}`, `${selectedLevel} Mastery Gate`)}
          </div>
          <div className="font-mono text-2xl font-bold text-on-surface mt-1 tabular-nums">
            {masteredLevelCount} / {levelLessonBounds.total}
          </div>
          <div className="text-xs text-secondary mt-1 tabular-nums">
            {t(`${completedLevelCount} bài đã hoàn thành`, `${completedLevelCount} marked complete`)}
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">
            {t('Thẻ SM-2 đã thuộc', 'SM-2 Mastered')}
          </div>
          <div className="font-mono text-2xl font-bold text-primary mt-1 tabular-nums">
            {srsMasteredCount}
          </div>
          <div className="text-xs text-outline mt-1 tabular-nums">
            {t(`trên tổng ${srsCards.length} thẻ`, `of ${srsCards.length} total cards`)}
          </div>
        </div>
      </section>

      {tab === 'telemetry' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
            <h2 className="font-serif text-lg font-bold text-on-surface">
              {t('Phổ năng lực 6 trụ cột', 'Six-Core Skill Spectrum')}
            </h2>
            <div className="space-y-3">
              {skillSpectrum.map((sk) => (
                <div key={sk.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-on-surface">{sk.label}</span>
                    <span className="font-mono font-bold text-on-surface tabular-nums">
                      {sk.pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div className={`h-full ${sk.color}`} style={{ width: `${sk.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-on-surface">
                {t(`Đánh giá mức sẵn sàng ${selectedLevel}`, `${selectedLevel} Readiness Baseline`)}
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-tertiary tabular-nums">
                <TrendingUp className="w-3.5 h-3.5" /> {levelBestPct}% {t('Đỉnh', 'Peak')}
              </span>
            </div>
            <div className="p-4 rounded-md bg-surface-container-low text-xs text-on-surface-variant leading-relaxed space-y-2">
              <p>
                {levelBestScore === 0
                  ? t(
                      `Hãy làm thử Đề thi JLPT ${selectedLevel} (30 câu) hoặc Luyện nhanh 5 phút (10 câu) ở tab Đấu trường Thi để ghi nhận mốc điểm ${selectedLevel} đầu tiên.`,
                      `Launch a JLPT ${selectedLevel} Mock Exam (30Q) or 5-Min Sprint (10Q) in Mock Arena to record your first ${selectedLevel} benchmark.`
                    )
                  : t(
                      `Điểm quy đổi cao nhất của bạn ở cấp độ ${selectedLevel} qua ${activeLevelSummary.attemptsCount} lần thi là ${levelBestScore} / 180 (Ngưỡng đỗ: ${levelStandard.passScore}).`,
                      `Your highest recorded ${selectedLevel} score across ${activeLevelSummary.attemptsCount} attempts is ${levelBestScore} / 180 (Pass threshold: ${levelStandard.passScore}).`
                    )}
              </p>
              <p className="font-mono text-[11px] text-outline">
                {isVi ? levelStandard.officialMinutesNoteVi : levelStandard.officialMinutesNoteEn}
              </p>
              <p className="font-mono text-[11px] text-outline">
                {t(
                  `Kho đề ${AVAILABLE_LESSONS_COUNT} bài (N5–N1): ${masteredLevelCount}/${levelLessonBounds.total} bài ${selectedLevel} đã đạt chuẩn Thành thạo`,
                  `${AVAILABLE_LESSONS_COUNT}-Lesson Pool (N5–N1): ${masteredLevelCount}/${levelLessonBounds.total} ${selectedLevel} lessons mastered`
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'weakness' && (
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-bold text-on-surface">
                {t('Đơn thuốc khắc phục Điểm yếu', 'Dynamic Weakness Prescription')}
              </h2>
              <p className="text-xs text-outline mt-0.5">
                {t(
                  'Tính trực tiếp từ thống kê 4 kỹ năng từng bài, câu thi làm sai và các thẻ SM-2 bị quên.',
                  'Computed directly from your 4-pillar lesson stats, missed exam topics, and SM-2 card lapses.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTab('arena');
                setPrioritizeMissed(true);
                void buildFreshExam('sprint', scope, true, true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5" />
              <span>{t('Luyện ngay các câu từng sai', 'Drill Missed Items Now')}</span>
            </button>
          </div>

          {weaknessItems.length === 0 ? (
            <div className="p-6 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs text-on-surface-variant space-y-3">
              <p>
                {t(
                  'Chưa có điểm yếu nào cần báo động — bạn đã đạt ≥70% ở các bài đã học hoặc chưa ghi nhận phiên luyện tập đầu tiên.',
                  'No weaknesses flagged yet — either you have achieved ≥70% across attempted lessons or you haven’t logged your first practice session yet.'
                )}
              </p>
              <button
                type="button"
                onClick={() => openMinnaLesson(activeLessonNumber, 'lesson')}
                className="px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                {t(
                  `Luyện Bài ${String(activeLessonNumber).padStart(2, '0')}`,
                  `Practice Lesson ${String(activeLessonNumber).padStart(2, '0')}`
                )}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {weaknessItems.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-md border space-y-2 ${
                    item.priority === 1
                      ? 'bg-primary-fixed/20 border-primary/25'
                      : 'bg-secondary-fixed/20 border-secondary/25'
                  }`}
                >
                  <div
                    className={`text-xs font-mono font-bold ${
                      item.priority === 1 ? 'text-primary' : 'text-secondary'
                    }`}
                  >
                    {t(`ƯU TIÊN ${item.priority}`, `PRIORITY ${item.priority}`)} · {item.tag}
                  </div>
                  <div className="text-sm font-serif font-bold text-on-surface">
                    {item.title}
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {item.detail}
                  </p>
                  <button
                    type="button"
                    onClick={item.onAction}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      item.priority === 1
                        ? 'bg-primary text-on-primary'
                        : 'bg-secondary text-on-secondary'
                    }`}
                  >
                    {item.actionLabel}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-on-surface">
            {t('Lịch sử các lần thi đã lưu', 'Historical Exam Archive')}
          </h2>
          {examAttempts.length === 0 ? (
            <div className="p-5 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs text-outline">
              {t(
                'Tài khoản này chưa có bài thi nào được lưu. Hãy mở Đấu trường Thi và làm bài thử đầu tiên.',
                'No exams recorded yet for this account. Launch a Dynamic Mock Exam or 5-Min Sprint in Mock Arena to save your first attempt.'
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {examAttempts.map((att) => {
                const dateStr = att.createdAtMs
                  ? new Date(att.createdAtMs).toLocaleString(isVi ? 'vi-VN' : 'en-US')
                  : t('Vừa xong', 'Just now');
                const weakTopics = Object.entries(att.topicStats ?? {})
                  .filter(([k, s]) => k.startsWith('L') && s.total > 0 && s.correct < s.total)
                  .map(([k, s]) => `${k} (${s.correct}/${s.total})`)
                  .slice(0, 4);

                const diag = evaluateStoredExamAttempt(att);
                const displayScore = diag.hasSectionData ? diag.totalScaled : att.scaledScore;
                const fullScopeFlag = isFullLevelScope(att.scope);

                return (
                  <div
                    key={att.id}
                    className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-semibold text-on-surface">
                          JLPT {diag.level} ·{' '}
                          {att.mode === 'mock'
                            ? t('Thi thử JLPT (30 câu)', 'JLPT Mock (30Q)')
                            : t('Luyện nhanh 5p (10 câu)', '5-Min Sprint (10Q)')}
                        </span>
                        <span className="text-[11px] font-mono text-outline">
                          · {formatScopeLabel(att.scope, isVi)}
                          {fullScopeFlag && att.mode === 'mock'
                            ? t(' · Chuẩn cấp độ', ' · Official Scope')
                            : ''}
                        </span>
                      </div>
                      <div className="text-xs text-outline tabular-nums">
                        {dateStr} · {att.correctCount}/{att.totalQuestions} ({att.percentage}%) ·{' '}
                        {formatTimer(att.durationSec)} {t('đã làm', 'elapsed')}
                      </div>
                      {diag.hasSectionData && diag.sectionResults.length > 0 && (
                        <div className="text-[11px] font-mono text-on-surface-variant tabular-nums">
                          {diag.sectionResults
                            .filter((s) => s.applicable)
                            .map(
                              (s) =>
                                `${isVi ? s.spec.shortLabelVi : s.spec.shortLabelEn}: ${s.scaled}/${s.spec.maxScore}${
                                  !s.passedCutoff ? ' (Liệt)' : ''
                                }`
                            )
                            .join(' · ')}
                        </div>
                      )}
                      {weakTopics.length > 0 && (
                        <div className="text-[11px] font-mono text-primary">
                          {t('Cần xem lại:', 'Review:')} {weakTopics.join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <div className="font-mono text-base font-bold text-primary tabular-nums">
                        {displayScore} / 180
                      </div>
                      <div
                        className={`text-[10px] font-mono font-bold uppercase ${
                          diag.verdict === 'PASS'
                            ? 'text-tertiary'
                            : diag.verdict === 'FAIL_CUTOFF'
                              ? 'text-error'
                              : 'text-secondary'
                        }`}
                      >
                        {diag.verdict === 'PASS'
                          ? t(`✓ Đạt chuẩn (≥${diag.passScore})`, `✓ Passed (≥${diag.passScore})`)
                          : diag.verdict === 'FAIL_CUTOFF'
                            ? t('✕ Trượt điểm liệt', '✕ Sectional Cutoff Fail')
                            : t(`Chưa đạt (<${diag.passScore})`, `Below (${diag.passScore})`)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'arena' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 Cols: Generator Controls + Section-Grouped Question Map */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-surface-container-lowest rounded-lg border border-primary/30 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Award className="w-4 h-4 text-primary shrink-0" />
                  <h2 className="font-serif text-base font-bold text-on-surface truncate">
                    {t('Máy sinh đề JLPT N5–N1', 'Dynamic JLPT Exam Generator')}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 font-mono text-xs font-bold text-primary tabular-nums">
                  <Timer className="w-3.5 h-3.5" />
                  <span>{formatTimer(secondsLeft)}</span>
                  {isStrictMockActive && examSections.length > 1 && (
                    <span className="text-[10px] text-outline font-normal">
                      ({activeSectionPos + 1}/{examSections.length})
                    </span>
                  )}
                </div>
              </div>

              {/* Mode Toggle + Level Category + Unit Selector */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10">
                  {(['sprint', 'mock'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={examRunning}
                      onClick={() => {
                        setMode(m);
                        void buildFreshExam(m, scope, prioritizeMissed, false);
                      }}
                      title={isVi ? MODE_CONFIG[m].labelVi : MODE_CONFIG[m].labelEn}
                      className={`min-w-0 py-2 px-2.5 rounded-sm text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap truncate transition-colors ${
                        mode === m
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {isVi ? MODE_CONFIG[m].labelVi : MODE_CONFIG[m].labelEn}
                    </button>
                  ))}
                </div>

                {/* Level Filter Tabs */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
                  {(
                    [
                      { id: 'N5' as const, label: 'N5' },
                      { id: 'N4' as const, label: 'N4' },
                      { id: 'N3' as const, label: 'N3' },
                      { id: 'N2' as const, label: 'N2' },
                      { id: 'N1' as const, label: 'N1' },
                      { id: 'MIXED' as const, label: t('Tổng hợp', 'Mixed') },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={examRunning}
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`min-w-0 py-1.5 px-2 rounded-sm text-xs font-mono font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap truncate transition-colors ${
                        scopeCategory === cat.id
                          ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                          : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Scope / Unit Options for Active Level Category */}
                <div
                  className={`grid gap-1.5 p-1.5 rounded-md bg-surface-container-low border border-on-surface/10 ${
                    SCOPE_OPTIONS_BY_CATEGORY[scopeCategory].length === 1
                      ? 'grid-cols-1'
                      : 'grid-cols-2'
                  }`}
                >
                  {SCOPE_OPTIONS_BY_CATEGORY[scopeCategory].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={examRunning}
                      onClick={() => {
                        setScope(s.id);
                        void buildFreshExam(mode, s.id, prioritizeMissed, false);
                      }}
                      title={isVi ? s.labelVi : s.labelEn}
                      className={`min-w-0 py-2 px-2.5 rounded-sm text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap truncate text-left transition-colors ${
                        scope === s.id
                          ? 'bg-surface-container-lowest text-primary border border-primary/30'
                          : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                      }`}
                    >
                      {isVi ? s.labelVi : s.labelEn}
                    </button>
                  ))}
                </div>

                <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs cursor-pointer">
                  <span className="text-on-surface-variant">
                    {t(
                      `Ưu tiên câu từng làm sai (${recentMissedIds.length})`,
                      `Prioritize previously missed items (${recentMissedIds.length})`
                    )}
                  </span>
                  <input
                    type="checkbox"
                    disabled={examRunning}
                    checked={prioritizeMissed}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setPrioritizeMissed(next);
                      void buildFreshExam(mode, scope, next, false);
                    }}
                    className="accent-primary shrink-0"
                  />
                </label>
              </div>

              {/* Official Standard Summary for Active Level */}
              <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/8 text-[11px] space-y-1">
                <div className="font-mono font-bold text-on-surface">
                  {t(
                    `Quy cách JLPT ${selectedLevel} · Đỗ ≥ ${levelStandard.passScore}/180`,
                    `JLPT ${selectedLevel} Standard · Pass ≥ ${levelStandard.passScore}/180`
                  )}
                </div>
                <div className="text-on-surface-variant">
                  {isVi ? levelStandard.officialMinutesNoteVi : levelStandard.officialMinutesNoteEn}
                </div>
                {mode === 'mock' && (
                  <div className="text-primary font-medium">
                    {t(
                      'Chế độ Thi thử: Ẩn dịch & Furigana · Khóa tiết tuần tự · Nghe 1 lượt',
                      'Exam Simulation: Translations & Furigana hidden · Section lock · 1 listening play'
                    )}
                  </div>
                )}
              </div>

              <div className="text-[11px] font-mono text-outline tabular-nums">
                {t(
                  `Kho đề: ${poolSize} câu từ ${coveredCount} bài · Đã trả lời ${currentAnsweredCount}/${questions.length}`,
                  `Pool: ${poolSize} items across ${coveredCount} ${
                    coveredCount === 1 ? 'lesson' : 'lessons'
                  } · Answered ${currentAnsweredCount}/${questions.length}`
                )}
              </div>

              {!examRunning && !examDone && (
                <button
                  type="button"
                  disabled={loadingExam}
                  onClick={() => void buildFreshExam(mode, scope, prioritizeMissed, true)}
                  className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {loadingExam ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>
                    {t(
                      `Bắt đầu ${MODE_CONFIG[mode].labelVi}`,
                      `Start ${MODE_CONFIG[mode].labelEn}`
                    )}
                  </span>
                </button>
              )}

              {examRunning && !examDone && (
                <div className="space-y-2.5">
                  {/* Section Advancement Control in Mock Mode */}
                  {isStrictMockActive && activeSectionPos + 1 < examSections.length && (
                    <div className="space-y-2">
                      {!confirmAdvanceSection ? (
                        <button
                          type="button"
                          onClick={() => setConfirmAdvanceSection(true)}
                          className="w-full py-2 px-3 rounded-md bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            {t(
                              `Chuyển sang ${examSections[activeSectionPos + 1].spec.shortLabelVi}`,
                              `Advance to ${examSections[activeSectionPos + 1].spec.shortLabelEn}`
                            )}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <div className="p-3 rounded-md bg-primary-fixed/30 border border-primary/30 space-y-2 text-xs">
                          <p className="text-on-surface font-medium leading-relaxed">
                            {t(
                              `Xác nhận chuyển sang "${examSections[activeSectionPos + 1].spec.labelVi}"? Bạn sẽ không thể quay lại sửa câu ở tiết hiện tại.`,
                              `Confirm moving to "${examSections[activeSectionPos + 1].spec.labelEn}"? You cannot return to edit this section.`
                            )}
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmAdvanceSection(false)}
                              className="py-1.5 px-2 rounded-sm bg-surface-container-lowest border border-on-surface/15 text-on-surface font-semibold cursor-pointer"
                            >
                              {t('Ở lại kiểm tra', 'Stay Here')}
                            </button>
                            <button
                              type="button"
                              onClick={() => advanceToNextSection(false)}
                              className="py-1.5 px-2 rounded-sm bg-primary text-on-primary font-semibold cursor-pointer"
                            >
                              {t('Khóa tiết & Chuyển', 'Lock & Advance')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => finishAndGrade(false)}
                    className="w-full py-2.5 px-4 rounded-md bg-tertiary text-on-tertiary text-xs font-semibold hover:opacity-95 cursor-pointer"
                  >
                    {t(
                      `Nộp bài & Chấm điểm (Đã làm ${currentAnsweredCount}/${questions.length})`,
                      `Submit & Grade (${currentAnsweredCount}/${questions.length} Answered)`
                    )}
                  </button>
                </div>
              )}

              {examDone && (
                <div className="space-y-3">
                  {/* 3-State Verdict Card */}
                  <div
                    className={`p-3.5 rounded-md border text-xs space-y-2.5 ${
                      currentBreakdown.verdict === 'PASS'
                        ? 'bg-tertiary-fixed/35 border-tertiary/30'
                        : currentBreakdown.verdict === 'FAIL_CUTOFF'
                          ? 'bg-error-container/35 border-error/35'
                          : 'bg-primary-fixed/25 border-primary/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div
                          className={`font-mono font-bold text-sm ${
                            currentBreakdown.verdict === 'PASS'
                              ? 'text-tertiary'
                              : currentBreakdown.verdict === 'FAIL_CUTOFF'
                                ? 'text-error'
                                : 'text-primary'
                          }`}
                        >
                          {currentBreakdown.verdict === 'PASS'
                            ? t(`合格 · ĐẠT CHUẨN JLPT ${selectedLevel}`, `合格 · PASSED JLPT ${selectedLevel}`)
                            : currentBreakdown.verdict === 'FAIL_CUTOFF'
                              ? t(
                                  `不合格 · TRƯỢT DO ĐIỂM LIỆT`,
                                  `不合格 · FAILED BY SECTIONAL CUTOFF`
                                )
                              : t(
                                  `不合格 · THIẾU ${Math.max(0, currentBreakdown.passScore - currentBreakdown.totalScaled)} ĐIỂM ĐỂ ĐỖ`,
                                  `不合格 · ${Math.max(0, currentBreakdown.passScore - currentBreakdown.totalScaled)} PTS SHORT OF PASS`
                                )}
                        </div>
                        <div className="font-mono font-bold text-on-surface tabular-nums mt-0.5">
                          {t('Tổng điểm:', 'Total:')} {currentBreakdown.totalScaled} / 180{' '}
                          <span className="font-normal text-outline">
                            ({currentCorrectCount}/{questions.length} ·{' '}
                            {questions.length > 0
                              ? Math.round((currentCorrectCount / questions.length) * 100)
                              : 0}
                            % · {t(`Chuẩn đỗ ${currentBreakdown.passScore}`, `Pass ${currentBreakdown.passScore}`)})
                          </span>
                        </div>
                      </div>
                    </div>

                    {currentBreakdown.failedCutoffSections.length > 0 && (
                      <div className="p-2.5 rounded-sm bg-error-container/60 border border-error/30 text-on-error-container font-semibold">
                        {t(
                          `Trượt điểm liệt ở: ${currentBreakdown.failedCutoffSections
                            .map(
                              (s) =>
                                `${s.spec.shortLabelVi} (${s.scaled}/${s.spec.maxScore} < sàn ${s.spec.minPass})`
                            )
                            .join(' · ')}`,
                          `Cutoff failed in: ${currentBreakdown.failedCutoffSections
                            .map(
                              (s) =>
                                `${s.spec.shortLabelEn} (${s.scaled}/${s.spec.maxScore} < min ${s.spec.minPass})`
                            )
                            .join(' · ')}`
                        )}
                      </div>
                    )}

                    {/* Dynamic 2-col (N5/N4) or 3-col (N3) Sectional Breakdown */}
                    <div
                      className={`grid gap-2 pt-0.5 ${
                        currentBreakdown.sectionResults.length >= 3
                          ? 'grid-cols-1 sm:grid-cols-3'
                          : 'grid-cols-2'
                      }`}
                    >
                      {currentBreakdown.sectionResults.map((sec) => (
                        <div
                          key={sec.spec.id}
                          className={`p-2 rounded-xs bg-surface-container-lowest border space-y-1 ${
                            sec.applicable && !sec.passedCutoff
                              ? 'border-error/45'
                              : 'border-on-surface/10'
                          }`}
                        >
                          <div className="text-[10px] font-mono text-outline uppercase truncate">
                            {isVi ? sec.spec.shortLabelVi : sec.spec.shortLabelEn}
                          </div>
                          <div
                            className={`font-mono font-bold tabular-nums ${
                              sec.applicable && !sec.passedCutoff
                                ? 'text-error'
                                : 'text-on-surface'
                            }`}
                          >
                            {sec.scaled} / {sec.spec.maxScore}
                            <span className="text-[10px] font-normal text-outline ml-1">
                              ({sec.correct}/{sec.total})
                            </span>
                          </div>
                          <div
                            className={`text-[10px] font-mono font-semibold ${
                              !sec.applicable
                                ? 'text-outline'
                                : sec.passedCutoff
                                  ? 'text-tertiary'
                                  : 'text-error'
                            }`}
                          >
                            {!sec.applicable
                              ? t('Không có câu', 'N/A')
                              : sec.passedCutoff
                                ? t(`✓ Đạt sàn ≥${sec.spec.minPass}`, `✓ ≥${sec.spec.minPass}`)
                                : t(`✕ Liệt <${sec.spec.minPass}`, `✕ <${sec.spec.minPass}`)}
                          </div>
                          {sec.applicable && !sec.passedCutoff && (
                            <button
                              type="button"
                              onClick={() => setRoute(sec.spec.remediationRoute)}
                              className="w-full mt-1 py-1 px-1.5 rounded-xs bg-error text-on-error text-[10px] font-semibold cursor-pointer truncate"
                            >
                              {isVi ? sec.spec.remediationLabelVi : sec.spec.remediationLabelEn}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {luckyGuessCount > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-secondary">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {t(
                            `Phát hiện ${luckyGuessCount} câu "Đúng nhưng gắn cờ" (cần củng cố để tránh mất điểm khi thi thật).`,
                            `${luckyGuessCount} flagged item(s) were answered correctly — review to eliminate guesswork.`
                          )}
                        </span>
                      </div>
                    )}

                    {/* Bulk SM-2 Export Button */}
                    {missedOrFlaggedQuestions.length > 0 && (
                      <button
                        type="button"
                        onClick={handleBulkExportToSrs}
                        className="w-full py-2 px-3 rounded-sm bg-secondary text-on-secondary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>
                          {t(
                            `Nạp tất cả ${missedOrFlaggedQuestions.length} câu Sai & Gắn cờ vào SM-2`,
                            `Add All ${missedOrFlaggedQuestions.length} Missed & Flagged to SM-2`
                          )}
                        </span>
                      </button>
                    )}

                    <div className="text-[11px] text-on-surface-variant">
                      {!isFullLevelScope(scope)
                        ? t(
                            'Lưu ý: Bạn đang thi khoanh vùng theo Unit/Bài đã học. Hãy thử "Toàn bộ cấp độ" để đánh giá chuẩn kỳ thi thật.',
                            'Note: Unit/custom scope tested. Try an All-Level mock exam for official readiness.'
                          )
                        : t(
                            'Nhấn vào từng câu ở bên dưới để xem giải thích chi tiết và script nghe hiểu.',
                            'Click any question chip below to review explanations and listening scripts.'
                          )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void buildFreshExam(mode, scope, prioritizeMissed, true)}
                    className="w-full py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {t(
                        `Tạo đề mới (${MODE_CONFIG[mode].badgeVi})`,
                        `Generate New ${MODE_CONFIG[mode].badgeEn}`
                      )}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Section-Grouped Question Chip Map */}
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-on-surface">
                  {t('Bản đồ câu hỏi theo Tiết', 'Section Question Map')}
                </h3>
                <span className="text-[11px] font-mono text-outline tabular-nums">
                  {questions.length} {t('câu', 'Items')}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 text-[10px] font-mono text-outline">
                <span>語 = {t('Từ vựng', 'Vocab')}</span>
                <span>文 = {t('Ngữ pháp', 'Grammar')}</span>
                <span>読 = {t('Đọc hiểu', 'Reading')}</span>
                <span>聴 = {t('Nghe hiểu', 'Listening')}</span>
              </div>

              <div className="space-y-3">
                {examSections.map((sec, secPos) => {
                  const isSectionLocked =
                    isStrictMockActive &&
                    (lockedSectionPositions.includes(secPos) || secPos !== activeSectionPos);
                  const isSectionActive = isStrictMockActive && secPos === activeSectionPos;

                  return (
                    <div
                      key={sec.spec.id}
                      className={`p-3 rounded-md border space-y-2 ${
                        isSectionActive
                          ? 'bg-primary-fixed/10 border-primary/30'
                          : isSectionLocked
                            ? 'bg-surface-container/60 border-on-surface/8 opacity-75'
                            : 'bg-surface-container-low/60 border-on-surface/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="font-bold text-on-surface truncate">
                          {isVi ? sec.spec.labelVi : sec.spec.labelEn}
                        </span>
                        {isStrictMockActive && (
                          <span className="inline-flex items-center gap-1 shrink-0 text-[10px]">
                            {isSectionActive ? (
                              <span className="text-primary font-bold">
                                {t('Đang thi', 'Active')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-outline">
                                <Lock className="w-3 h-3" />
                                {lockedSectionPositions.includes(secPos)
                                  ? t('Đã khóa', 'Locked')
                                  : t('Chưa mở', 'Pending')}
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
                        {sec.questionIndices.map((qIdx) => {
                          const q = questions[qIdx];
                          if (!q) return null;
                          const selected = qIdx === activeIdx;
                          const answered = typeof answers[q.id] === 'number';
                          const isCorrect = answered && answers[q.id] === q.correctIdx;
                          const isFlagged = Boolean(flaggedIds[q.id]);
                          const canClick = canNavigateToQuestionIndex(qIdx);
                          const kindTag =
                            q.kind === 'reading'
                              ? '読'
                              : q.kind === 'listening'
                                ? '聴'
                                : q.kind === 'grammar'
                                  ? '文'
                                  : '語';

                          let chipCls =
                            'bg-surface-container-lowest border-on-surface/12 text-on-surface-variant';
                          let marker = kindTag;

                          if (examDone) {
                            if (isCorrect && isFlagged) {
                              chipCls = 'bg-secondary-fixed border-secondary/45 text-secondary';
                              marker = '✓?';
                            } else if (isCorrect) {
                              chipCls = 'bg-tertiary-fixed/60 border-tertiary/30 text-tertiary';
                              marker = '✓';
                            } else {
                              chipCls =
                                'bg-error-container border-error/30 text-on-error-container';
                              marker = '✕';
                            }
                          } else if (isFlagged) {
                            chipCls = 'bg-secondary-fixed border-secondary/35 text-secondary';
                            marker = '⚑';
                          } else if (answered) {
                            chipCls = 'bg-primary-fixed/40 border-primary/35 text-primary';
                            marker = '•';
                          }

                          return (
                            <button
                              key={q.id}
                              type="button"
                              disabled={!canClick}
                              onClick={() => {
                                if (!canClick) return;
                                stopSpeaking();
                                setActiveIdx(qIdx);
                              }}
                              className={`h-8 px-1 rounded-sm font-mono text-[11px] font-bold transition-all tabular-nums flex items-center justify-center gap-0.5 border disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                                selected ? 'ring-2 ring-on-surface ring-offset-1 ' : ''
                              }${chipCls}`}
                            >
                              <span>{qIdx + 1}</span>
                              <span className="text-[9px] opacity-80" aria-hidden="true">
                                {marker}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Active Question / Dissection Inspector */}
          <div
            className={`lg:col-span-7 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5 ${
              isStrictMockActive ? 'furigana-hidden exam-furigana-lock romaji-hidden' : ''
            }`}
          >
            {loadingExam || !activeQuestion ? (
              <div className="py-16 flex items-center justify-center gap-2 text-sm text-outline">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span>
                  {t('Đang tạo bộ đề JLPT động...', 'Generating dynamic JLPT exam set...')}
                </span>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/15">
                  <div>
                    <div className="text-[11px] font-mono text-outline flex items-center gap-1.5">
                      {isStrictMockActive ? (
                        <>
                          <EyeOff className="w-3 h-3 text-primary" />
                          <span>
                            {currentSection
                              ? isVi
                                ? currentSection.spec.labelVi
                                : currentSection.spec.labelEn
                              : isVi && activeQuestion.sectionLabelVi
                                ? activeQuestion.sectionLabelVi
                                : activeQuestion.sectionLabel}
                          </span>
                        </>
                      ) : (
                        <span>
                          {isVi && activeQuestion.sectionLabelVi
                            ? activeQuestion.sectionLabelVi
                            : activeQuestion.sectionLabel}
                        </span>
                      )}
                    </div>
                    <h2 className="font-serif text-xl font-bold text-on-surface mt-0.5 tabular-nums">
                      {t(
                        `Câu số #${activeIdx + 1} / ${questions.length}`,
                        `Question #${activeIdx + 1} of ${questions.length}`
                      )}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setFlaggedIds((prev) => ({
                          ...prev,
                          [activeQuestion.id]: !prev[activeQuestion.id],
                        }))
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border text-xs font-mono cursor-pointer ${
                        flaggedIds[activeQuestion.id]
                          ? 'bg-secondary-fixed border-secondary/35 text-secondary font-bold'
                          : 'bg-surface-container-low border-on-surface/10 text-outline'
                      }`}
                    >
                      <Flag className="w-3 h-3" />
                      <span>
                        {flaggedIds[activeQuestion.id]
                          ? t('Đã gắn cờ', 'Flagged')
                          : t('Gắn cờ', 'Flag')}
                      </span>
                    </button>
                    {examDone && (
                      <span
                        className={`px-2.5 py-1 rounded-sm text-xs font-mono font-bold ${
                          answers[activeQuestion.id] === activeQuestion.correctIdx
                            ? flaggedIds[activeQuestion.id]
                              ? 'bg-secondary-fixed text-secondary'
                              : 'bg-tertiary-fixed text-tertiary'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {answers[activeQuestion.id] === activeQuestion.correctIdx
                          ? flaggedIds[activeQuestion.id]
                            ? t('✓ ĐÚNG (CHƯA CHẮC)', '✓ CORRECT (FLAGGED)')
                            : t('✓ ĐÚNG', '✓ CORRECT')
                          : t('✕ XEM LẠI', '✕ REVIEW')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Dokkai Reading Passage Box */}
                {activeQuestion.kind === 'reading' &&
                  activeQuestion.passageLines &&
                  activeQuestion.passageLines.length > 0 && (
                    <div className="p-4 rounded-md bg-surface-container border border-on-surface/12 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-secondary font-bold">
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {isStrictMockActive
                              ? activeQuestion.passageTitle?.split(' (')[0] ??
                                t('Bài đọc hiểu', 'Dokkai Passage')
                              : isVi
                                ? activeQuestion.passageTitleVi || activeQuestion.passageTitle
                                : activeQuestion.passageTitle}
                          </span>
                        </span>
                        <span className="text-[10px] text-outline uppercase">
                          {sharedPassageRange
                            ? t(
                                `Đoạn văn chung · Câu #${sharedPassageRange.first}–#${sharedPassageRange.last}`,
                                `Shared Passage · Q#${sharedPassageRange.first}–#${sharedPassageRange.last}`
                              )
                            : t(
                                `Bài đọc JLPT ${getLessonJlptLevel(activeQuestion.lesson)}`,
                                `${getLessonJlptLevel(activeQuestion.lesson)} Dokkai Passage`
                              )}
                        </span>
                      </div>
                      <div className="space-y-1.5 font-serif text-base leading-relaxed text-on-surface">
                        {activeQuestion.passageLines.map((line, lineIdx) => (
                          <p key={lineIdx}>{line.plain}</p>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Choukai Listening Audio Box */}
                {activeQuestion.kind === 'listening' && activeQuestion.audioText && (
                  <div className="p-4 rounded-md bg-secondary-fixed/20 border border-secondary/30 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-secondary">
                        <Headphones className="w-4 h-4" />
                        <span>
                          {t('Phần Nghe hiểu (聴解)', 'Choukai Listening Audio')}
                          {!isStrictMockActive && activeQuestion.audioSpeaker
                            ? ` · ${activeQuestion.audioSpeaker}`
                            : ''}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-outline tabular-nums">
                        {examDone
                          ? t('Mở khóa nghe không giới hạn', 'Unlimited replay unlocked')
                          : t(
                              `Lượt nghe: ${listeningPlays[activeQuestion.id] ?? 0}/${
                                mode === 'mock' ? 1 : activeQuestion.maxReplays ?? 3
                              }`,
                              `Plays: ${listeningPlays[activeQuestion.id] ?? 0}/${
                                mode === 'mock' ? 1 : activeQuestion.maxReplays ?? 3
                              }`
                            )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {speakingText === activeQuestion.audioText ? (
                        <button
                          type="button"
                          onClick={stopSpeaking}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-error text-on-error text-xs font-semibold cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>{t('Dừng phát âm', 'Stop Audio')}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={
                            (!examRunning && !examDone) ||
                            (!examDone &&
                              (listeningPlays[activeQuestion.id] ?? 0) >=
                                (mode === 'mock' ? 1 : activeQuestion.maxReplays ?? 3))
                          }
                          onClick={() => {
                            if (!examDone) {
                              setListeningPlays((prev) => ({
                                ...prev,
                                [activeQuestion.id]: (prev[activeQuestion.id] ?? 0) + 1,
                              }));
                            }
                            speakJapanese(
                              activeQuestion.audioText ?? '',
                              undefined,
                              activeQuestion.audioUrl
                            );
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 disabled:opacity-45 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                          <span>
                            {mode === 'mock' && !examDone
                              ? t('Phát audio (1 lượt duy nhất)', 'Play Audio (1 Play Only)')
                              : t('Nghe đoạn hội thoại', 'Play Listening Clip')}
                          </span>
                        </button>
                      )}
                      {!examRunning && !examDone && (
                        <span className="text-[11px] text-outline">
                          {t(
                            'Bắt đầu làm bài để mở phát audio câu nghe.',
                            'Start the exam timer to play listening audio.'
                          )}
                        </span>
                      )}
                      {isStrictMockActive && (listeningPlays[activeQuestion.id] ?? 0) === 0 && (
                        <span className="text-[11px] text-secondary font-medium">
                          {t(
                            'Chế độ thi thật chỉ phát đúng 1 lần và không cho quay lại câu trước.',
                            'Exam simulation plays once only with backward navigation locked.'
                          )}
                        </span>
                      )}
                    </div>

                    {examDone && (
                      <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/10 space-y-1">
                        <div className="text-[10px] font-mono uppercase text-outline">
                          {t('Nội dung audio (Script)', 'Audio Transcript')}
                        </div>
                        <div className="font-serif text-sm font-bold text-on-surface">
                          {activeQuestion.audioText}
                        </div>
                        {activeQuestion.audioRomaji && (
                          <div className="text-[11px] font-mono text-outline">
                            {activeQuestion.audioRomaji}
                          </div>
                        )}
                        <div className="text-xs text-on-surface-variant">
                          {isVi ? activeQuestion.audioVi : activeQuestion.audioEn}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Question Prompt Box (Hides hints/translations in strict Exam Simulation) */}
                <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-1.5">
                  <div className="font-serif text-xl font-bold text-on-surface leading-relaxed">
                    {isVi && activeQuestion.promptVi && activeQuestion.kind === 'reading'
                      ? activeQuestion.promptVi
                      : activeQuestion.prompt}
                  </div>
                  {!isStrictMockActive && (
                    <div className="text-xs text-on-surface-variant">
                      {isVi && activeQuestion.promptVi && activeQuestion.kind !== 'reading'
                        ? activeQuestion.promptVi
                        : activeQuestion.promptEn}
                    </div>
                  )}
                </div>

                {!examRunning && !examDone && (
                  <div className="p-3 rounded-md bg-primary-fixed/20 border border-primary/25 text-xs text-primary font-medium">
                    {t('Đang xem trước câu ', 'Previewing generated item ')}#{activeIdx + 1}.{' '}
                    {t('Nhấn ', 'Click ')}
                    <strong>
                      {t(
                        `Bắt đầu ${MODE_CONFIG[mode].labelVi}`,
                        `Start ${MODE_CONFIG[mode].labelEn}`
                      )}
                    </strong>{' '}
                    {t('bên trái để tính giờ và chấm điểm!', 'on the left to begin timed grading!')}
                  </div>
                )}

                <div className="space-y-2.5">
                  {displayedOptions.map((optLabel, oIdx) => {
                    const userPicked = answers[activeQuestion.id] === oIdx;
                    const isCorrect = oIdx === activeQuestion.correctIdx;

                    let cardCls =
                      'bg-surface-container-low/70 border-on-surface/12 hover:border-primary/45';
                    if (examDone) {
                      if (isCorrect) {
                        cardCls = 'bg-tertiary-fixed/35 border-tertiary/45';
                      } else if (userPicked) {
                        cardCls = 'bg-error-container/40 border-error/40';
                      }
                    } else if (userPicked) {
                      cardCls = 'bg-primary text-on-primary border-primary';
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={!examRunning || examDone}
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [activeQuestion.id]: oIdx,
                          }))
                        }
                        className={`w-full p-3.5 rounded-md border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${cardCls}`}
                      >
                        <span className="font-serif text-sm font-bold">{optLabel}</span>
                        {examDone && isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-tertiary shrink-0">
                            <CheckCircle2 className="w-4 h-4" /> {t('Đáp án đúng', 'Correct')}
                          </span>
                        ) : examDone && userPicked ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-error shrink-0">
                            <XCircle className="w-4 h-4" /> {t('Bạn chọn', 'Your Pick')}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {/* Navigation Footer (Respects Section Locking & Listening Rules) */}
                <div className="space-y-2 pt-1">
                  {isListeningSectionActive && !listeningCompletedForActive && (
                    <div className="text-[11px] font-mono text-secondary">
                      {t(
                        'Hãy bấm phát audio hoặc chọn đáp án trước khi sang câu nghe tiếp theo.',
                        'Play the audio or choose an answer before advancing to the next listening item.'
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={prevDisabled}
                      onClick={() => {
                        if (prevDisabled) return;
                        stopSpeaking();
                        setActiveIdx((i) => Math.max(firstIdxInActiveSection, i - 1));
                      }}
                      className="px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isListeningSectionActive
                        ? t('Khóa lùi (Nghe)', 'Back Locked')
                        : t('← Câu trước', '← Prev Question')}
                    </button>

                    {isStrictMockActive &&
                    activeIdx >= lastIdxInActiveSection &&
                    activeSectionPos + 1 < examSections.length ? (
                      <button
                        type="button"
                        disabled={isListeningSectionActive && !listeningCompletedForActive}
                        onClick={() => setConfirmAdvanceSection(true)}
                        className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        {t(
                          `Sang ${examSections[activeSectionPos + 1].spec.shortLabelVi} →`,
                          `Next: ${examSections[activeSectionPos + 1].spec.shortLabelEn} →`
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={nextDisabled}
                        onClick={() => {
                          if (nextDisabled) return;
                          stopSpeaking();
                          setActiveIdx((i) => Math.min(lastIdxInActiveSection, i + 1));
                        }}
                        className="px-3 py-1.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {t('Câu tiếp →', 'Next Question →')}
                      </button>
                    )}
                  </div>
                </div>

                {examDone && (
                  <div className="p-4 rounded-md bg-secondary-fixed/25 border border-secondary/20 space-y-3">
                    <div className="flex items-start gap-2 text-xs text-on-surface leading-relaxed">
                      <AlertCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      <span>
                        {isVi && activeQuestion.explanationVi
                          ? activeQuestion.explanationVi
                          : activeQuestion.explanation}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const ansOpt = activeQuestion.options[activeQuestion.correctIdx] ?? '';
                          const ansOptVi = activeQuestion.optionsVi?.[activeQuestion.correctIdx] ?? stripOptionEnglishGloss(ansOpt);
                          addSrsCard({
                            sourceId: activeQuestion.id,
                            front: activeQuestion.audioText || activeQuestion.prompt,
                            reading: isVi ? ansOptVi : ansOpt,
                            meaning: isVi ? activeQuestion.promptVi || activeQuestion.promptEn : activeQuestion.promptEn,
                            jlpt: getLessonJlptLevel(activeQuestion.lesson),
                            context: isVi
                              ? activeQuestion.explanationVi || activeQuestion.explanation
                              : activeQuestion.explanation,
                            lesson: activeQuestion.lesson,
                            kind: activeQuestion.kind === 'grammar' ? 'grammar' : 'vocab',
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>{t('Thêm vào thẻ SM-2', 'Add to SM-2 SRS')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          activeQuestion.grammarId
                            ? openGrammar(activeQuestion.grammarId, activeQuestion.lesson)
                            : openMinnaLesson(activeQuestion.lesson, 'lesson')
                        }
                        className="px-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-on-surface cursor-pointer"
                      >
                        {t(
                          `Mở Bài ${String(activeQuestion.lesson).padStart(2, '0')}`,
                          `Open Lesson ${String(activeQuestion.lesson).padStart(2, '0')}`
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
