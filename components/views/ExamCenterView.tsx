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
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  computeJlptN5ScaledBreakdown,
  DynamicExamQuestion,
  generateN5ExamQuestions,
} from '@/lib/minna/n5-engine';
import { computeLessonMasteryBreakdown } from '@/lib/koto-srs';

type ExamTab = 'arena' | 'telemetry' | 'weakness' | 'history';
type ExamMode = 'sprint' | 'mock';
type ExamScope =
  | 'all-n5'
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
  | 'all-available'
  | 'studied-only';

const MODE_CONFIG: Record<
  ExamMode,
  { labelEn: string; labelVi: string; count: number; seconds: number; badgeEn: string; badgeVi: string }
> = {
  sprint: {
    labelEn: '5-Min Sprint (10 Items)',
    labelVi: 'Luyện nhanh 5 phút (10 câu)',
    count: 10,
    seconds: 300,
    badgeEn: '5-Min Sprint',
    badgeVi: 'Luyện nhanh 5 phút',
  },
  mock: {
    labelEn: 'JLPT Mock (30 Items)',
    labelVi: 'Thi thử JLPT (30 câu)',
    count: 30,
    seconds: 1200,
    badgeEn: 'Mock Exam',
    badgeVi: 'Đề thi thử',
  },
};

export function ExamCenterView() {
  const {
    addSrsCard,
    openGrammar,
    openMinnaLesson,
    setRoute,
    showToast,
    speakJapanese,
    stopSpeaking,
    speakingText,
    examBestScore,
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
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.sprint.seconds);

  const endTimeMsRef = useRef<number | null>(null);
  const startedAtMsRef = useRef<number>(0);
  const submittingRef = useRef(false);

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
      try {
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
        const totalSec = MODE_CONFIG[targetMode].seconds;
        setSecondsLeft(totalSec);

        if (autoStart) {
          submittingRef.current = false;
          startedAtMsRef.current = performance.now();
          endTimeMsRef.current = startedAtMsRef.current + totalSec * 1000;
          setExamRunning(true);
        } else {
          setExamRunning(false);
          endTimeMsRef.current = null;
        }
      } finally {
        setLoadingExam(false);
      }
    },
    [completedLessons, activeLessonNumber, recentMissedIds, stopSpeaking]
  );

  // Prepare an initial preview deck once on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    void buildFreshExam('sprint', 'all-n5', true, false);
  }, [buildFreshExam]);

  const finishAndGrade = useCallback(
    (timedOut = false) => {
      if (submittingRef.current || examDone || questions.length === 0) return;
      submittingRef.current = true;

      const totalSec = MODE_CONFIG[mode].seconds;
      let remaining = 0;
      if (endTimeMsRef.current !== null && !timedOut) {
        remaining = Math.max(
          0,
          Math.ceil((endTimeMsRef.current - performance.now()) / 1000)
        );
      }
      setSecondsLeft(remaining);
      endTimeMsRef.current = null;
      setExamRunning(false);
      setExamDone(true);

      const durationSec = Math.max(1, totalSec - remaining);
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
        }
      }

      const percentage = Math.round((correctCount / questions.length) * 100);
      const breakdown = computeJlptN5ScaledBreakdown(questions, answers);
      const scaledScore = breakdown.totalScaled;

      stopSpeaking();
      recordExamAttempt({
        jlpt:
          scope.startsWith('n3-') || scope === 'all-n3'
            ? 'N3'
            : scope.startsWith('n4-') || scope === 'all-n4'
              ? 'N4'
              : 'N5',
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

      const badgeText = isVi ? MODE_CONFIG[mode].badgeVi : MODE_CONFIG[mode].badgeEn;
      showToast(
        timedOut
          ? t(
              `Hết giờ — Chấm ${correctCount}/${questions.length} (${scaledScore}/180 điểm).`,
              `Time expired — Graded ${correctCount}/${questions.length} (${scaledScore}/180 pts).`
            )
          : t(
              `Đã chấm ${badgeText}: ${correctCount}/${questions.length} (${scaledScore}/180 điểm)!`,
              `${badgeText} graded: ${correctCount}/${questions.length} (${scaledScore}/180 pts)!`
            )
      );
    },
    [examDone, questions, mode, scope, answers, recordExamAttempt, showToast, isVi, t, stopSpeaking]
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
        finishAndGrade(true);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [examRunning, examDone, finishAndGrade]);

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
    () => computeJlptN5ScaledBreakdown(questions, answers),
    [questions, answers]
  );

  // Telemetry Calculations from real user progress
  const completedN5Count = completedLessons.filter((n) => n >= 1 && n <= 25).length;
  const masteredN5Count = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, stat]) => {
        const num = Number(k);
        return num >= 1 && num <= 25 && stat.mastered;
      }).length,
    [lessonStats]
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
    const kanjiLessonPct = Math.round((completedN5Count / 25) * 100);
    const examReadiness = Math.round((examBestScore / 180) * 100);

    return [
      {
        label: isVi ? 'Từ vựng & Luyện tập (語彙・練習)' : 'Vocabulary & Drills (語彙・練習)',
        pct: vocabScore,
        color: 'bg-tertiary',
      },
      {
        label: isVi ? 'Kanji & Tiến độ bài (漢字・進捗)' : 'Kanji & Lesson Progress (漢字・進捗)',
        pct: kanjiLessonPct,
        color: 'bg-tertiary',
      },
      {
        label: isVi ? 'Độ chính xác Ngữ pháp (文法)' : 'Grammar Accuracy (文法)',
        pct: grammarScores.length > 0 ? avg(grammarScores) : examReadiness,
        color: 'bg-primary',
      },
      {
        label: isVi ? 'Điểm Thi thử cao nhất (模擬試験)' : 'Mock Exam Peak (模擬試験)',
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
  }, [lessonStats, srsCards.length, srsMasteredCount, completedN5Count, examBestScore, isVi]);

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

    // 1. Lessons with attempted stats below 70% mastery
    const weakLessons = Object.entries(lessonStats)
      .map(([k, stat]) => ({
        lesson: Number(k),
        stat,
        breakdown: computeLessonMasteryBreakdown(stat),
      }))
      .filter(
        (x) =>
          x.lesson >= 1 &&
          x.lesson <= 74 &&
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

    // 2. Weak exam topics aggregated across recent exam attempts
    const topicAgg: Record<string, { correct: number; total: number }> = {};
    for (const att of examAttempts.slice(0, 5)) {
      for (const [topicKey, counts] of Object.entries(att.topicStats ?? {})) {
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
      .filter((topic) => topic.pct < 75 && topic.total > 0)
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

    // 3. Fragile SM-2 cards (lapses > 0 or low easeFactor)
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

  const examPct = Math.round((examBestScore / 180) * 100);
  const latestAttempt = examAttempts[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header & Workspace Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '模擬試験センター · Sinh đề N5/N4 động & Phân tích Điểm yếu',
              '模擬試験センター · Dynamic N5/N4 Exam Engine & Weakness Analytics'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Trung tâm Thi thử JLPT & Phân tích', 'JLPT Exam Center & Analytics')}
          </h1>
        </div>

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

      {/* Top Readiness Banner + 3 KPI Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">
              {t('Điểm JLPT N5 cao nhất', 'JLPT N5 Best Score')}
            </div>
            <div className="font-serif text-3xl font-bold text-on-surface tabular-nums">
              {examBestScore}{' '}
              <span className="text-base font-normal text-outline">
                / 180 {t('điểm', 'pts')}
              </span>
            </div>
            <p className="text-xs text-tertiary font-semibold">
              {examBestScore === 0
                ? t(
                    'Chưa có bài thi nào được chấm · Mức đỗ: 80 điểm',
                    'No graded exam recorded yet · Pass threshold: 80 pts'
                  )
                : examBestScore >= 80
                  ? t(
                      `Vượt mức đỗ 80 điểm (+${examBestScore - 80} điểm)`,
                      `+${examBestScore - 80} pts above 80-pt passing threshold`
                    )
                  : t(
                      `Cần thêm ${80 - examBestScore} điểm để đạt chuẩn đỗ 80`,
                      `${80 - examBestScore} pts needed to reach 80-pt passing threshold`
                    )}
            </p>
          </div>
          <div className="w-16 h-16 rounded-xs border-2 border-primary/80 flex flex-col items-center justify-center font-serif text-primary rotate-[-4deg] bg-primary-fixed/15 shrink-0">
            <span className="text-base font-bold">{examBestScore >= 80 ? '合格' : '準備'}</span>
            <span className="text-[10px] font-mono tabular-nums">{examPct}%</span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">
            {t('Lần thi gần nhất', 'Latest Attempt')}
          </div>
          <div className="font-mono text-2xl font-bold text-on-surface mt-1 tabular-nums">
            {latestAttempt
              ? `${latestAttempt.correctCount} / ${latestAttempt.totalQuestions}`
              : '0 / 10'}
          </div>
          <div className="text-xs text-tertiary mt-1 tabular-nums">
            {latestAttempt
              ? `${latestAttempt.percentage}% · ${
                  latestAttempt.mode === 'mock'
                    ? t('Thi thử', 'Mock')
                    : t('Nhanh 5p', 'Sprint')
                }`
              : t('Chưa thi', 'Not started')}
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">
            {t('Chuẩn Thành thạo N5', 'N5 Mastery Gate')}
          </div>
          <div className="font-mono text-2xl font-bold text-on-surface mt-1 tabular-nums">
            {masteredN5Count} / 25
          </div>
          <div className="text-xs text-secondary mt-1 tabular-nums">
            {t(`${completedN5Count} bài đã đánh dấu xong`, `${completedN5Count} marked complete`)}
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
                {t('Đánh giá mức sẵn sàng N5', 'Readiness Baseline')}
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-tertiary tabular-nums">
                <TrendingUp className="w-3.5 h-3.5" /> {examPct}% {t('Đỉnh', 'Peak')}
              </span>
            </div>
            <div className="p-4 rounded-md bg-surface-container-low text-xs text-on-surface-variant leading-relaxed space-y-2">
              <p>
                {examBestScore === 0
                  ? t(
                      'Hãy làm thử Đề thi JLPT N5 (30 câu) hoặc Luyện nhanh 5 phút (10 câu) ở tab Đấu trường Thi để ghi nhận mốc điểm đầu tiên.',
                      'Launch a Dynamic Mock Exam (30 items) or 5-Min Sprint (10 items) in Mock Arena to record your first official benchmark.'
                    )
                  : t(
                      `Điểm quy đổi cao nhất của bạn qua ${examAttempts.length} lần thi đã lưu là ${examBestScore} / 180 (${examPct}%).`,
                      `Your highest recorded scale score across ${examAttempts.length} saved exam ${
                        examAttempts.length === 1 ? 'attempt' : 'attempts'
                      } is ${examBestScore} / 180 (${examPct}%).`
                    )}
              </p>
              <p className="font-mono text-[11px] text-outline">
                {t(
                  `Kho đề 4 kỹ năng (50 bài): 250+ Bài tập + 150+ Ngữ pháp + 150 Đọc hiểu (読解) + 150 Nghe hiểu (聴解) · ${masteredN5Count}/25 N5 Thành thạo`,
                  `50-Lesson 4-Skill Pool: 250+ Drills + 150+ Grammar + 150 Reading (読解) + 150 Listening (聴解) · ${masteredN5Count}/25 N5 Mastered`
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
                  .filter(([, s]) => s.total > 0 && s.correct < s.total)
                  .map(([k, s]) => `${k} (${s.correct}/${s.total})`)
                  .slice(0, 4);

                return (
                  <div
                    key={att.id}
                    className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-on-surface">
                          JLPT {att.jlpt} ·{' '}
                          {att.mode === 'mock'
                            ? t('Đề thi thử (30 câu)', 'Dynamic Mock (30Q)')
                            : t('Luyện nhanh 5p (10 câu)', '5-Min Sprint (10Q)')}
                        </span>
                        <span className="text-[11px] font-mono text-outline">
                          {att.scope === 'studied-only'
                            ? t('Chỉ bài đã học', 'Studied Lessons')
                            : att.scope === 'n3-unit11'
                              ? t('N3 Unit 11 (L51–55)', 'N3 Unit 11 (L51–55)')
                              : att.scope === 'n3-unit12'
                                ? t('N3 Unit 12 (L56–60)', 'N3 Unit 12 (L56–60)')
                                : att.scope === 'n3-unit13'
                                  ? t('N3 Unit 13 (L61–65)', 'N3 Unit 13 (L61–65)')
                                  : att.scope === 'n3-unit14'
                                    ? t('N3 Unit 14 (L66–70)', 'N3 Unit 14 (L66–70)')
                                    : att.scope === 'n3-unit15'
                                      ? t('N3 Unit 15 (L71–74)', 'N3 Unit 15 (L71–74)')
                                      : att.scope === 'all-n3'
                                        ? t('Toàn bộ 24 bài N3 (L51–74)', 'All 24 N3 (L51–74)')
                                        : att.scope === 'n4-unit6'
                                          ? t('N4 Unit 6 (L26–30)', 'N4 Unit 6 (L26–30)')
                                          : att.scope === 'n4-unit7'
                                            ? t('N4 Unit 7 (L31–35)', 'N4 Unit 7 (L31–35)')
                                            : att.scope === 'n4-unit8'
                                              ? t('N4 Unit 8 (L36–40)', 'N4 Unit 8 (L36–40)')
                                              : att.scope === 'n4-unit9'
                                                ? t('N4 Unit 9 (L41–45)', 'N4 Unit 9 (L41–45)')
                                                : att.scope === 'n4-unit10'
                                                  ? t('N4 Unit 10 (L46–50)', 'N4 Unit 10 (L46–50)')
                                                  : att.scope === 'all-n4'
                                                    ? t('Toàn bộ 25 bài N4 (L26–50)', 'All 25 N4 (L26–50)')
                                                    : att.scope === 'all-available'
                                                      ? t('Tất cả 74 bài (N5–N3)', 'All 74 Lessons (N5–N3)')
                                                      : t('Đề toàn bộ N5 (25 bài)', 'All 25 N5')}
                        </span>
                      </div>
                      <div className="text-xs text-outline tabular-nums">
                        {dateStr} · {att.correctCount}/{att.totalQuestions} ({att.percentage}%) ·{' '}
                        {formatTimer(att.durationSec)} {t('đã làm', 'elapsed')}
                      </div>
                      {weakTopics.length > 0 && (
                        <div className="text-[11px] font-mono text-primary">
                          {t('Cần xem lại:', 'Review:')} {weakTopics.join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <div className="font-mono text-base font-bold text-primary tabular-nums">
                        {att.scaledScore} / 180
                      </div>
                      <div
                        className={`text-[10px] font-mono font-bold uppercase ${
                          att.scaledScore >= 80 ? 'text-tertiary' : 'text-secondary'
                        }`}
                      >
                        {att.scaledScore >= 80
                          ? t('✓ Đạt chuẩn (≥80)', '✓ Passed (≥80)')
                          : t('Đang tiến bộ', 'In Progress')}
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
          {/* Left 5 Cols: Generator Controls + Question Map */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-surface-container-lowest rounded-lg border border-primary/30 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-primary" />
                  <h2 className="font-serif text-base font-bold text-on-surface">
                    {t('Máy sinh đề JLPT N5/N4/N3 động', 'Dynamic JLPT Exam Generator')}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-primary tabular-nums">
                  <Timer className="w-3.5 h-3.5" />
                  {formatTimer(secondsLeft)}
                </span>
              </div>

              {/* Mode + Scope Controls */}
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
                      className={`py-1.5 px-2 rounded-sm text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                        mode === m
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {isVi ? MODE_CONFIG[m].labelVi : MODE_CONFIG[m].labelEn}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10">
                  {(
                    [
                      {
                        id: 'all-n5',
                        label: t('Toàn bộ 25 bài N5', 'All 25 N5 (L01–25)'),
                      },
                      {
                        id: 'all-n4',
                        label: t('Toàn bộ 25 bài N4', 'All 25 N4 (L26–50)'),
                      },
                      {
                        id: 'all-n3',
                        label: t('Toàn bộ 24 bài N3', 'All 24 N3 (L51–74)'),
                      },
                      {
                        id: 'n4-unit6',
                        label: t('N4 Unit 6 (L26–30)', 'N4 Unit 6 (L26–30)'),
                      },
                      {
                        id: 'n4-unit7',
                        label: t('N4 Unit 7 (L31–35)', 'N4 Unit 7 (L31–35)'),
                      },
                      {
                        id: 'n4-unit8',
                        label: t('N4 Unit 8 (L36–40)', 'N4 Unit 8 (L36–40)'),
                      },
                      {
                        id: 'n4-unit9',
                        label: t('N4 Unit 9 (L41–45)', 'N4 Unit 9 (L41–45)'),
                      },
                      {
                        id: 'n4-unit10',
                        label: t('N4 Unit 10 (L46–50)', 'N4 Unit 10 (L46–50)'),
                      },
                      {
                        id: 'n3-unit11',
                        label: t('N3 Unit 11 (L51–55)', 'N3 Unit 11 (L51–55)'),
                      },
                      {
                        id: 'n3-unit12',
                        label: t('N3 Unit 12 (L56–60)', 'N3 Unit 12 (L56–60)'),
                      },
                      {
                        id: 'n3-unit13',
                        label: t('N3 Unit 13 (L61–65)', 'N3 Unit 13 (L61–65)'),
                      },
                      {
                        id: 'n3-unit14',
                        label: t('N3 Unit 14 (L66–70)', 'N3 Unit 14 (L66–70)'),
                      },
                      {
                        id: 'n3-unit15',
                        label: t('N3 Unit 15 (L71–74)', 'N3 Unit 15 (L71–74)'),
                      },
                      {
                        id: 'all-available',
                        label: t('Tất cả 74 bài (N5–N3)', 'All 74 (N5–N3)'),
                      },
                      {
                        id: 'studied-only',
                        label: t('Chỉ bài đã học', 'Studied Only'),
                      },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={examRunning}
                      onClick={() => {
                        setScope(s.id);
                        void buildFreshExam(mode, s.id, prioritizeMissed, false);
                      }}
                      className={`py-1.5 px-2 rounded-sm text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                        scope === s.id
                          ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center justify-between px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs cursor-pointer">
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
                    className="accent-primary"
                  />
                </label>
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
                  className="w-full py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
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
                <button
                  type="button"
                  onClick={() => finishAndGrade(false)}
                  className="w-full py-2.5 rounded-md bg-tertiary text-on-tertiary text-xs font-semibold hover:opacity-95 cursor-pointer"
                >
                  {t(
                    `Nộp bài & Chấm điểm (Đã làm ${currentAnsweredCount}/${questions.length})`,
                    `Submit & Grade (${currentAnsweredCount}/${questions.length} Answered)`
                  )}
                </button>
              )}

              {examDone && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-md bg-tertiary-fixed/35 border border-tertiary/25 text-xs space-y-2">
                    <div className="font-mono font-bold text-tertiary tabular-nums">
                      {t('Tổng điểm:', 'Total:')} {currentCorrectCount} / {questions.length} (
                      {questions.length > 0
                        ? Math.round((currentCorrectCount / questions.length) * 100)
                        : 0}
                      % · {currentBreakdown.totalScaled} / 180 {t('điểm', 'pts')})
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="p-2 rounded-xs bg-surface-container-lowest border border-on-surface/10">
                        <div className="text-[10px] font-mono text-outline uppercase">
                          {t('Từ vựng·Ngữ pháp·Đọc', 'Lang & Reading')}
                        </div>
                        <div className="font-mono font-bold text-on-surface tabular-nums mt-0.5">
                          {currentBreakdown.langReadScaled} / 120
                          <span className="text-[10px] font-normal text-outline ml-1">
                            ({currentBreakdown.langReadCorrect}/{currentBreakdown.langReadTotal})
                          </span>
                        </div>
                      </div>
                      <div className="p-2 rounded-xs bg-surface-container-lowest border border-on-surface/10">
                        <div className="text-[10px] font-mono text-outline uppercase">
                          {t('Nghe hiểu (聴解)', 'Listening (聴解)')}
                        </div>
                        <div className="font-mono font-bold text-secondary tabular-nums mt-0.5">
                          {currentBreakdown.listeningScaled} / 60
                          <span className="text-[10px] font-normal text-outline ml-1">
                            ({currentBreakdown.listeningCorrect}/{currentBreakdown.listeningTotal})
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-on-surface-variant">
                      {t(
                        'Nhấn vào từng câu ở bên dưới để xem giải thích chi tiết, đọc script nghe hiểu và ghim câu sai vào thẻ SM-2.',
                        'Click any question chip below to dissect explanations, view listening scripts, and pin misses to SM-2 SRS.'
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

            {/* Dynamic Question Chip Map */}
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-on-surface">
                  {t('Bản đồ câu hỏi', 'Question Navigator')}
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
              <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
                {questions.map((q, idx) => {
                  const selected = idx === activeIdx;
                  const answered = typeof answers[q.id] === 'number';
                  const isCorrect = answered && answers[q.id] === q.correctIdx;
                  const isFlagged = Boolean(flaggedIds[q.id]);
                  const kindTag =
                    q.kind === 'reading'
                      ? '読'
                      : q.kind === 'listening'
                        ? '聴'
                        : q.kind === 'grammar'
                          ? '文'
                          : '語';

                  let chipCls = 'bg-surface-container-low border-on-surface/12 text-on-surface-variant';
                  let marker = kindTag;
                  if (examDone) {
                    if (isCorrect) {
                      chipCls = 'bg-tertiary-fixed/60 border-tertiary/30 text-tertiary';
                      marker = '✓';
                    } else {
                      chipCls = 'bg-error-container border-error/30 text-on-error-container';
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
                      onClick={() => {
                        stopSpeaking();
                        setActiveIdx(idx);
                      }}
                      className={`h-8 px-1 rounded-sm font-mono text-[11px] font-bold transition-all cursor-pointer tabular-nums flex items-center justify-center gap-0.5 border ${
                        selected ? 'ring-2 ring-on-surface ring-offset-1 ' : ''
                      }${chipCls}`}
                    >
                      <span>{idx + 1}</span>
                      <span className="text-[9px] opacity-80" aria-hidden="true">
                        {marker}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Active Question / Dissection Inspector */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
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
                    <div className="text-[11px] font-mono text-outline">
                      {activeQuestion.sectionLabel}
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
                            ? 'bg-tertiary-fixed text-tertiary'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {answers[activeQuestion.id] === activeQuestion.correctIdx
                          ? t('✓ ĐÚNG', '✓ CORRECT')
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
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-secondary font-bold">
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {isVi
                              ? activeQuestion.passageTitleVi || activeQuestion.passageTitle
                              : activeQuestion.passageTitle}
                          </span>
                        </span>
                        <span className="text-[10px] text-outline uppercase">
                          {activeQuestion.lesson > 25
                            ? t('Bài đọc JLPT N4', 'N4 Dokkai Passage')
                            : t('Bài đọc JLPT N5', 'N5 Dokkai Passage')}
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
                          {t('Phần Nghe hiểu (聴解)', 'Choukai Listening Audio')} ·{' '}
                          {activeQuestion.audioSpeaker}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-outline tabular-nums">
                        {examDone
                          ? t('Mở khóa nghe không giới hạn', 'Unlimited replay unlocked')
                          : t(
                              `Lượt nghe: ${listeningPlays[activeQuestion.id] ?? 0}/${activeQuestion.maxReplays ?? 2}`,
                              `Replays: ${listeningPlays[activeQuestion.id] ?? 0}/${activeQuestion.maxReplays ?? 2}`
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
                                (activeQuestion.maxReplays ?? 2))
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
                          <span>{t('Nghe đoạn hội thoại', 'Play Listening Clip')}</span>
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

                <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-1.5">
                  <div className="font-serif text-xl font-bold text-on-surface leading-relaxed">
                    {isVi && activeQuestion.promptVi && activeQuestion.kind === 'reading'
                      ? activeQuestion.promptVi
                      : activeQuestion.prompt}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {isVi && activeQuestion.promptVi && activeQuestion.kind !== 'reading'
                      ? activeQuestion.promptVi
                      : activeQuestion.promptEn}
                  </div>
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
                  {activeQuestion.options.map((optLabel, oIdx) => {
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

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    disabled={activeIdx === 0}
                    onClick={() => {
                      stopSpeaking();
                      setActiveIdx((i) => Math.max(0, i - 1));
                    }}
                    className="px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface disabled:opacity-40 cursor-pointer"
                  >
                    {t('← Câu trước', '← Prev Question')}
                  </button>
                  <button
                    type="button"
                    disabled={activeIdx + 1 >= questions.length}
                    onClick={() => {
                      stopSpeaking();
                      setActiveIdx((i) => Math.min(questions.length - 1, i + 1));
                    }}
                    className="px-3 py-1.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {t('Câu tiếp →', 'Next Question →')}
                  </button>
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
                        onClick={() =>
                          addSrsCard({
                            sourceId: activeQuestion.id,
                            front: activeQuestion.audioText || activeQuestion.prompt,
                            reading: activeQuestion.options[activeQuestion.correctIdx] ?? '',
                            meaning: activeQuestion.promptEn,
                            jlpt: activeQuestion.lesson <= 25 ? 'N5' : 'N4',
                            context: activeQuestion.explanation,
                            lesson: activeQuestion.lesson,
                            kind: activeQuestion.kind === 'grammar' ? 'grammar' : 'vocab',
                          })
                        }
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
