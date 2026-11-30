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
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  DynamicExamQuestion,
  generateN5ExamQuestions,
} from '@/lib/minna/n5-engine';
import { computeLessonMasteryBreakdown } from '@/lib/koto-srs';

type ExamTab = 'arena' | 'telemetry' | 'weakness' | 'history';
type ExamMode = 'sprint' | 'mock';
type ExamScope = 'all-n5' | 'studied-only';

const MODE_CONFIG: Record<
  ExamMode,
  { label: string; count: number; seconds: number; badge: string }
> = {
  sprint: {
    label: '5-Min Sprint (10 Items)',
    count: 10,
    seconds: 300,
    badge: '5-Min Sprint',
  },
  mock: {
    label: 'JLPT N5 Mock (30 Items)',
    count: 30,
    seconds: 1200,
    badge: 'Mock Exam',
  },
};

export function ExamCenterView() {
  const {
    addSrsCard,
    openGrammar,
    openMinnaLesson,
    setRoute,
    showToast,
    examBestScore,
    examAttempts,
    recordExamAttempt,
    completedLessons,
    activeLessonNumber,
    lessonStats,
    srsCards,
    srsMasteredCount,
  } = useKoto();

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
    [completedLessons, activeLessonNumber, recentMissedIds]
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

        const isCorrect = answers[q.id] === q.correctIdx;
        if (isCorrect) {
          correctCount += 1;
          topicStats[lessonKey].correct += 1;
        } else {
          missedQuestionIds.push(q.id);
        }
      }

      const percentage = Math.round((correctCount / questions.length) * 100);
      const scaledScore = Math.round((correctCount / questions.length) * 180);

      recordExamAttempt({
        jlpt: 'N5',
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

      showToast(
        timedOut
          ? `Time expired — Graded ${correctCount}/${questions.length} (${scaledScore}/180 pts).`
          : `${MODE_CONFIG[mode].badge} graded: ${correctCount}/${questions.length} (${scaledScore}/180 pts)!`
      );
    },
    [examDone, questions, mode, scope, answers, recordExamAttempt, showToast]
  );

  useEffect(() => {
    if (!examRunning || examDone) return;
    const t = setInterval(() => {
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
    return () => clearInterval(t);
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
      { label: 'Vocabulary & Drills (語彙・練習)', pct: vocabScore, color: 'bg-tertiary' },
      { label: 'Kanji & Lesson Progress (漢字・進捗)', pct: kanjiLessonPct, color: 'bg-tertiary' },
      {
        label: 'Grammar Accuracy (文法)',
        pct: grammarScores.length > 0 ? avg(grammarScores) : examReadiness,
        color: 'bg-primary',
      },
      { label: 'Mock Exam Peak (模擬試験)', pct: examReadiness, color: 'bg-secondary' },
      { label: 'Reading Comp (読解)', pct: avg(readingScores), color: 'bg-secondary' },
      { label: 'Listening Check (聴解)', pct: avg(listeningScores), color: 'bg-primary' },
    ];
  }, [lessonStats, srsCards.length, srsMasteredCount, completedN5Count, examBestScore]);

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
          x.lesson <= 25 &&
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
        tag: `LESSON ${code} · ${wl.breakdown.overallScore}% MASTERY`,
        title: `${code} Needs ≥70% Across 4 Pillars`,
        detail: `Drills ${wl.breakdown.drillsPct}% · Grammar ${wl.breakdown.grammarPct}% · Listening ${wl.breakdown.listeningPct}% · Reading ${wl.breakdown.readingPct}%`,
        actionLabel: `Open Lesson ${code}`,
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
      .filter((t) => t.pct < 75 && t.total > 0)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 3);

    for (const wt of weakTopics) {
      items.push({
        id: `weak-topic-${wt.topicKey}`,
        priority: items.length + 1,
        tag: `EXAM MISS · ${wt.topicKey} (${wt.correct}/${wt.total})`,
        title: `${wt.topicKey} Accuracy ${wt.pct}% in Recent Exams`,
        detail: `Missed items from Lesson ${wt.lessonNum} are automatically prioritized when "Revisit Missed" is enabled in Mock Arena.`,
        actionLabel: `Review ${wt.topicKey} Grammar`,
        onAction: () => openMinnaLesson(wt.lessonNum, 'grammar-studio'),
      });
    }

    // 3. Fragile SM-2 cards (lapses > 0 or low easeFactor)
    const fragileCards = srsCards.filter((c) => c.lapses > 0 || c.easeFactor < 2.2);
    if (fragileCards.length > 0) {
      items.push({
        id: 'weak-srs-lapses',
        priority: items.length + 1,
        tag: `SM-2 RETENTION · ${fragileCards.length} FRAGILE CARDS`,
        title: `Consolidate Lapsed Cards (${fragileCards.slice(0, 3).map((c) => c.front).join(' · ')})`,
        detail: `${fragileCards.length} cards in your SM-2 deck have recorded lapses or ease < 2.20 and need active recall reinforcement.`,
        actionLabel: 'Open SM-2 Review Center',
        onAction: () => setRoute('review-center'),
      });
    }

    return items;
  }, [lessonStats, examAttempts, srsCards, openMinnaLesson, setRoute]);

  const examPct = Math.round((examBestScore / 180) * 100);
  const latestAttempt = examAttempts[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header & Workspace Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            模擬試験センター · Dynamic N5 Exam Engine &amp; Weakness Analytics
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            JLPT Exam Center &amp; Analytics
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10">
          {[
            { id: 'arena' as const, label: 'Mock Arena' },
            { id: 'telemetry' as const, label: 'Readiness Telemetry' },
            { id: 'weakness' as const, label: `Weakness Matrix (${weaknessItems.length})` },
            { id: 'history' as const, label: `Exam Archive (${examAttempts.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                tab === t.id
                  ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                  : 'text-on-surface-variant hover:text-on-surface border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Readiness Banner + 3 KPI Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">
              JLPT N5 Best Score
            </div>
            <div className="font-serif text-3xl font-bold text-on-surface tabular-nums">
              {examBestScore} <span className="text-base font-normal text-outline">/ 180 pts</span>
            </div>
            <p className="text-xs text-tertiary font-semibold">
              {examBestScore === 0
                ? 'No graded exam recorded yet · Pass threshold: 80 pts'
                : examBestScore >= 80
                  ? `+${examBestScore - 80} pts above 80-pt passing threshold`
                  : `${80 - examBestScore} pts needed to reach 80-pt passing threshold`}
            </p>
          </div>
          <div className="w-16 h-16 rounded-xs border-2 border-primary/80 flex flex-col items-center justify-center font-serif text-primary rotate-[-4deg] bg-primary-fixed/15 shrink-0">
            <span className="text-base font-bold">{examBestScore >= 80 ? '合格' : '準備'}</span>
            <span className="text-[10px] font-mono tabular-nums">{examPct}%</span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">Latest Attempt</div>
          <div className="font-mono text-2xl font-bold text-on-surface mt-1 tabular-nums">
            {latestAttempt
              ? `${latestAttempt.correctCount} / ${latestAttempt.totalQuestions}`
              : '0 / 10'}
          </div>
          <div className="text-xs text-tertiary mt-1 tabular-nums">
            {latestAttempt
              ? `${latestAttempt.percentage}% · ${latestAttempt.mode === 'mock' ? 'Mock' : 'Sprint'}`
              : 'Not started'}
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">N5 Mastery Gate</div>
          <div className="font-mono text-2xl font-bold text-on-surface mt-1 tabular-nums">
            {masteredN5Count} / 25
          </div>
          <div className="text-xs text-secondary mt-1 tabular-nums">
            {completedN5Count} marked complete
          </div>
        </div>

        <div className="lg:col-span-2 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5">
          <div className="text-[10px] font-mono uppercase text-outline">SM-2 Mastered</div>
          <div className="font-mono text-2xl font-bold text-primary mt-1 tabular-nums">
            {srsMasteredCount}
          </div>
          <div className="text-xs text-outline mt-1 tabular-nums">
            of {srsCards.length} total cards
          </div>
        </div>
      </section>

      {tab === 'telemetry' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
            <h2 className="font-serif text-lg font-bold text-on-surface">
              Six-Core Skill Spectrum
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
                Readiness Baseline
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-tertiary tabular-nums">
                <TrendingUp className="w-3.5 h-3.5" /> {examPct}% Peak
              </span>
            </div>
            <div className="p-4 rounded-md bg-surface-container-low text-xs text-on-surface-variant leading-relaxed space-y-2">
              <p>
                {examBestScore === 0
                  ? 'Launch a Dynamic Mock Exam (30 items) or 5-Min Sprint (10 items) in Mock Arena to record your first official benchmark.'
                  : `Your highest recorded scale score across ${examAttempts.length} saved exam ${
                      examAttempts.length === 1 ? 'attempt' : 'attempts'
                    } is ${examBestScore} / 180 (${examPct}%).`}
              </p>
              <p className="font-mono text-[11px] text-outline">
                Question pool: 250 Minna Drills + 125 Grammar Checks = 375 N5 items ·{' '}
                {masteredN5Count}/25 Lessons Mastered (≥70%)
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
                Dynamic Weakness Prescription
              </h2>
              <p className="text-xs text-outline mt-0.5">
                Computed directly from your 4-pillar lesson stats, missed exam topics, and SM-2 card lapses.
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
              <span>Drill Missed Items Now</span>
            </button>
          </div>

          {weaknessItems.length === 0 ? (
            <div className="p-6 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs text-on-surface-variant space-y-3">
              <p>
                No weaknesses flagged yet — either you have achieved ≥70% across attempted lessons or you haven’t logged your first practice session yet.
              </p>
              <button
                type="button"
                onClick={() => openMinnaLesson(activeLessonNumber, 'lesson')}
                className="px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                Practice Lesson {String(activeLessonNumber).padStart(2, '0')}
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
                    PRIORITY {item.priority} · {item.tag}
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
            Historical Exam Archive
          </h2>
          {examAttempts.length === 0 ? (
            <div className="p-5 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs text-outline">
              No exams recorded yet for this account. Launch a Dynamic Mock Exam or 5-Min Sprint in Mock Arena to save your first attempt.
            </div>
          ) : (
            <div className="space-y-2.5">
              {examAttempts.map((att) => {
                const dateStr = att.createdAtMs
                  ? new Date(att.createdAtMs).toLocaleString()
                  : 'Just now';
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
                          {att.mode === 'mock' ? 'Dynamic Mock (30Q)' : '5-Min Sprint (10Q)'}
                        </span>
                        <span className="text-[11px] font-mono text-outline">
                          {att.scope === 'studied-only' ? 'Studied Lessons' : 'All 25 N5'}
                        </span>
                      </div>
                      <div className="text-xs text-outline tabular-nums">
                        {dateStr} · {att.correctCount}/{att.totalQuestions} ({att.percentage}%) ·{' '}
                        {formatTimer(att.durationSec)} elapsed
                      </div>
                      {weakTopics.length > 0 && (
                        <div className="text-[11px] font-mono text-primary">
                          Review: {weakTopics.join(' · ')}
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
                        {att.scaledScore >= 80 ? '✓ Passed (≥80)' : 'In Progress'}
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
                    Dynamic N5 Exam Generator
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
                      {MODE_CONFIG[m].label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10">
                  {(
                    [
                      { id: 'all-n5', label: 'All 25 N5 Lessons' },
                      { id: 'studied-only', label: 'Studied Lessons Only' },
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
                    Prioritize previously missed items ({recentMissedIds.length})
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
                Pool: {poolSize} N5 items across {coveredCount}{' '}
                {coveredCount === 1 ? 'lesson' : 'lessons'} · Answered {currentAnsweredCount}/
                {questions.length}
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
                  <span>Start {MODE_CONFIG[mode].label}</span>
                </button>
              )}

              {examRunning && !examDone && (
                <button
                  type="button"
                  onClick={() => finishAndGrade(false)}
                  className="w-full py-2.5 rounded-md bg-tertiary text-on-tertiary text-xs font-semibold hover:opacity-95 cursor-pointer"
                >
                  Submit &amp; Grade ({currentAnsweredCount}/{questions.length} Answered)
                </button>
              )}

              {examDone && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-md bg-tertiary-fixed/35 border border-tertiary/25 text-xs space-y-1">
                    <div className="font-mono font-bold text-tertiary tabular-nums">
                      Result: {currentCorrectCount} / {questions.length} (
                      {questions.length > 0
                        ? Math.round((currentCorrectCount / questions.length) * 100)
                        : 0}
                      % ·{' '}
                      {questions.length > 0
                        ? Math.round((currentCorrectCount / questions.length) * 180)
                        : 0}
                      /180 pts)
                    </div>
                    <div className="text-on-surface-variant">
                      Click any question chip below to dissect explanations and pin misses to SM-2 SRS.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void buildFreshExam(mode, scope, prioritizeMissed, true)}
                    className="w-full py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Generate New {MODE_CONFIG[mode].badge}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Question Chip Map */}
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-on-surface">
                  Question Navigator
                </h3>
                <span className="text-[11px] font-mono text-outline tabular-nums">
                  {questions.length} Items
                </span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
                {questions.map((q, idx) => {
                  const selected = idx === activeIdx;
                  const answered = typeof answers[q.id] === 'number';
                  const isCorrect = answered && answers[q.id] === q.correctIdx;
                  const isFlagged = Boolean(flaggedIds[q.id]);

                  let chipCls = 'bg-surface-container-low border-on-surface/12 text-on-surface-variant';
                  let marker = '';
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
                      onClick={() => setActiveIdx(idx)}
                      className={`h-8 px-1 rounded-sm font-mono text-[11px] font-bold transition-all cursor-pointer tabular-nums flex items-center justify-center gap-0.5 border ${
                        selected ? 'ring-2 ring-on-surface ring-offset-1 ' : ''
                      }${chipCls}`}
                    >
                      <span>{idx + 1}</span>
                      {marker && (
                        <span className="text-[9px] opacity-85" aria-hidden="true">
                          {marker}
                        </span>
                      )}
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
                <span>Generating dynamic JLPT N5 exam set...</span>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/15">
                  <div>
                    <div className="text-[11px] font-mono text-outline">
                      {activeQuestion.sectionLabel}
                    </div>
                    <h2 className="font-serif text-xl font-bold text-on-surface mt-0.5 tabular-nums">
                      Question #{activeIdx + 1} of {questions.length}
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
                      <span>{flaggedIds[activeQuestion.id] ? 'Flagged' : 'Flag'}</span>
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
                          ? '✓ CORRECT'
                          : '✕ REVIEW'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-1.5">
                  <div className="font-serif text-xl font-bold text-on-surface leading-relaxed">
                    {activeQuestion.prompt}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {activeQuestion.promptEn}
                  </div>
                </div>

                {!examRunning && !examDone && (
                  <div className="p-3 rounded-md bg-primary-fixed/20 border border-primary/25 text-xs text-primary font-medium">
                    Previewing generated item #{activeIdx + 1}. Click <strong>Start {MODE_CONFIG[mode].label}</strong> on the left to begin timed grading!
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
                            <CheckCircle2 className="w-4 h-4" /> Correct
                          </span>
                        ) : examDone && userPicked ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-error shrink-0">
                            <XCircle className="w-4 h-4" /> Your Pick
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
                    onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                    className="px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface disabled:opacity-40 cursor-pointer"
                  >
                    ← Prev Question
                  </button>
                  <button
                    type="button"
                    disabled={activeIdx + 1 >= questions.length}
                    onClick={() => setActiveIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="px-3 py-1.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Next Question →
                  </button>
                </div>

                {examDone && (
                  <div className="p-4 rounded-md bg-secondary-fixed/25 border border-secondary/20 space-y-3">
                    <div className="flex items-start gap-2 text-xs text-on-surface leading-relaxed">
                      <AlertCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      <span>{activeQuestion.explanation}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          addSrsCard({
                            sourceId: activeQuestion.id,
                            front: activeQuestion.prompt,
                            reading: activeQuestion.options[activeQuestion.correctIdx] ?? '',
                            meaning: activeQuestion.promptEn,
                            jlpt: 'N5',
                            context: activeQuestion.explanation,
                            lesson: activeQuestion.lesson,
                            kind: activeQuestion.kind === 'grammar' ? 'grammar' : 'vocab',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Add to SM-2 SRS</span>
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
                        Open Lesson {String(activeQuestion.lesson).padStart(2, '0')}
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

