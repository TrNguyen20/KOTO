'use client';

import React, { useMemo, useSyncExternalStore } from 'react';
import {
  Play,
  ArrowRight,
  Volume2,
  CheckCircle2,
  Circle,
  Sparkles,
  BookOpen,
  Grid2x2,
  GitBranch,
  Headphones,
  MessageSquare,
  Library,
  Award,
  TrendingUp,
  Mic,
  PenLine,
  Layers,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { getLessonMeta } from '@/lib/minna-index';
import { isSrsCardMastered } from '@/lib/koto-srs';
import { DAY_LABELS_LOCALE } from '@/lib/koto-i18n';
import {
  JLPT_STANDARDS,
  normalizeExamJlptLevel,
  summarizeExamAttemptsByLevel,
} from '@/lib/minna/jlpt-standards';
import {
  buildAdaptiveStudyPlanTasks,
  LESSON_STAGE_META,
  resolveLesson7PillarSummary,
  resolveNextRecommendedStep,
  StudyCadenceMode,
} from '@/lib/study-flow';
import { resolveLearnerDiagnosticInsight } from '@/lib/pedagogy-engine';

const CADENCE_STORAGE_KEY = 'koto_study_cadence_v1';
const cadenceListeners = new Set<() => void>();

function subscribeCadence(listener: () => void): () => void {
  cadenceListeners.add(listener);
  return () => {
    cadenceListeners.delete(listener);
  };
}

function getCadenceSnapshot(): StudyCadenceMode {
  if (typeof window === 'undefined') return 'standard';
  const raw = window.localStorage.getItem(CADENCE_STORAGE_KEY);
  return raw === 'sprint' || raw === 'standard' || raw === 'deep' ? raw : 'standard';
}

function getCadenceServerSnapshot(): StudyCadenceMode {
  return 'standard';
}

function setStoredCadence(mode: StudyCadenceMode): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CADENCE_STORAGE_KEY, mode);
  }
  for (const listener of cadenceListeners) {
    listener();
  }
}

const CADENCE_META: Record<
  StudyCadenceMode,
  { labelVi: string; labelEn: string; minutes: number; descVi: string; descEn: string }
> = {
  sprint: {
    labelVi: '10 phút Tốc hành',
    labelEn: '10-min Sprint',
    minutes: 10,
    descVi: 'Ôn nhanh SRS + 1 kỹ năng ưu tiên trong bài',
    descEn: 'Quick SRS + 1 priority lesson skill',
  },
  standard: {
    labelVi: '25 phút Chuẩn',
    labelEn: '25-min Standard',
    minutes: 25,
    descVi: 'Cân bằng SRS + Luyện tập + Thực hành Dùng',
    descEn: 'Balanced SRS + Practice + Output',
  },
  deep: {
    labelVi: '50 phút Chuyên sâu',
    labelEn: '50-min Deep Immersion',
    minutes: 50,
    descVi: 'Trọn vẹn 3 chặng Nạp – Luyện – Dùng & Ôn tập',
    descEn: 'Full Input – Practice – Output loop & Review',
  },
};

export function DashboardView() {
  const {
    userAccount,
    setRoute,
    activeJlpt,
    uiLocale,
    t,
    dueCount,
    srsCards,
    relearningSrsCards,
    srsReviewedCount,
    srsMasteredCount,
    bookmarkedKanji,
    weeklyMinutes,
    streakDays,
    examAttempts,
    studyTasks,
    toggleStudyTask,
    speakJapanese,
    openVocab,
    openKanji,
    openGrammar,
    lessonDraft,
    lessonStats,
    lessonCoreTotalsMap,
    activeLessonNumber,
    setActiveLessonNumber,
    completedLessons,
    openMinnaLesson,
    writingSubmissions,
    studyGoal,
    setStudyGoal,
    setPlacementModalOpen,
  } = useKoto();

  const cadence = useSyncExternalStore(
    subscribeCadence,
    getCadenceSnapshot,
    getCadenceServerSnapshot
  );

  const displayName = userAccount?.displayName || t('Học viên', 'Learner');
  const shortName = displayName.split(' ')[0] || displayName;
  const activeMeta = getLessonMeta(activeLessonNumber);
  const lessonCode = String(activeLessonNumber).padStart(2, '0');
  const completedTrackCount = completedLessons.filter((n) =>
    activeMeta.jlpt === 'N1'
      ? n >= 91 && n <= 102
      : activeMeta.jlpt === 'N2'
        ? n >= 75 && n <= 90
        : activeMeta.jlpt === 'N3'
          ? n >= 51 && n <= 74
          : activeMeta.jlpt === 'N4'
            ? n >= 26 && n <= 50
            : n >= 1 && n <= 25
  ).length;
  const totalTrackCount =
    activeMeta.jlpt === 'N1'
      ? 12
      : activeMeta.jlpt === 'N2'
        ? 16
        : activeMeta.jlpt === 'N3'
          ? 24
          : 25;
  const masteredTrackCount = Object.entries(lessonStats).filter(([k, s]) => {
    const num = Number(k);
    if (!s.mastered) return false;
    if (activeMeta.jlpt === 'N1') return num >= 91 && num <= 102;
    if (activeMeta.jlpt === 'N2') return num >= 75 && num <= 90;
    if (activeMeta.jlpt === 'N3') return num >= 51 && num <= 74;
    if (activeMeta.jlpt === 'N4') return num >= 26 && num <= 50;
    return num >= 1 && num <= 25;
  }).length;
  const trackMasteryPct = Math.round((completedTrackCount / totalTrackCount) * 100);
  const hasSavedLessonDraft = Object.values(lessonDraft).some((arr) =>
    arr.some((tileId) => tileId !== null)
  );
  const reviewedDeckCards = srsCards.filter((c) => c.lastReviewedAt > 0);
  const recallPct =
    reviewedDeckCards.length > 0
      ? Math.round(
          (reviewedDeckCards.filter((c) => c.reps > 0 && c.lapses === 0).length /
            reviewedDeckCards.length) *
            100
        )
      : 0;
  const learningCount =
    srsCards.filter((c) => !isSrsCardMastered(c) && (c.reps > 0 || c.lapses > 0)).length +
    relearningSrsCards.length;
  const totalWeeklyMins = weeklyMinutes.reduce((acc, m) => acc + m, 0);
  const maxWeeklyMin = Math.max(30, ...weeklyMinutes);
  const todayMonIdx = (new Date().getDay() + 6) % 7;
  const activeExamLevel = normalizeExamJlptLevel(activeMeta.jlpt);
  const activeExamStandard = JLPT_STANDARDS[activeExamLevel];
  const activeExamSummary = summarizeExamAttemptsByLevel(examAttempts)[activeExamLevel];
  const levelBestScore = activeExamSummary.bestScore;
  const levelBestDiag = activeExamSummary.bestDiagnostic;
  const readinessPct = Math.round((levelBestScore / 180) * 100);
  const dayLabels = DAY_LABELS_LOCALE[uiLocale];

  const lessonSummary = useMemo(
    () =>
      resolveLesson7PillarSummary({
        lessonNumber: activeLessonNumber,
        stat: lessonStats[String(activeLessonNumber)],
        srsCards,
        writingSubmissions,
        fallbackTotals: lessonCoreTotalsMap[activeLessonNumber],
      }),
    [activeLessonNumber, lessonStats, lessonCoreTotalsMap, srsCards, writingSubmissions]
  );

  const nextStep = useMemo(
    () =>
      resolveNextRecommendedStep({
        summary: lessonSummary,
        dueCount,
        uiLocale,
        studyGoal,
      }),
    [lessonSummary, dueCount, uiLocale, studyGoal]
  );

  const adaptiveTasks = useMemo(() => {
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    return buildAdaptiveStudyPlanTasks({
      cadence,
      summary: lessonSummary,
      dueCount,
      savedTasks: studyTasks,
      todayKey,
      uiLocale,
      studyGoal,
    });
  }, [cadence, lessonSummary, dueCount, studyTasks, uiLocale, studyGoal]);

  const liveDiagnostic = useMemo(
    () =>
      resolveLearnerDiagnosticInsight({
        lessonStats,
        srsCards,
        examAttempts,
        activeLessonNumber,
        studyGoal,
        uiLocale,
      }),
    [lessonStats, srsCards, examAttempts, activeLessonNumber, studyGoal, uiLocale]
  );

  const doneCount = adaptiveTasks.filter((task) => task.done).length;
  const adaptiveMinutes = adaptiveTasks.reduce((acc, task) => acc + task.minutes, 0);

  return (
    <div className="space-y-8">
      {/* Greeting Header & Cadence Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-outline mb-2">
            <span>{t(`Lộ trình ${activeMeta.jlpt}`, `${activeMeta.jlpt} Track`)}</span>
            <span>·</span>
            <span>
              {t('Chương', 'Unit')} {String(activeMeta.unitNumber).padStart(2, '0')} · {t('Bài', 'L')}
              {lessonCode}
            </span>
            <span>·</span>
            <span className="text-primary font-semibold">
              {t(`Chuỗi ${streakDays} ngày`, `Day ${streakDays} Streak`)}
            </span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-on-surface">
            {completedLessons.length === 0 && srsReviewedCount === 0
              ? `ようこそ、${shortName}`
              : `お帰りなさい、${shortName}`}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1.5 max-w-2xl">
            {dueCount > 0
              ? t(
                  `Hôm nay có ${dueCount} thẻ SRS cần ôn tập, và Bài ${lessonCode} (${activeMeta.titleVi}) đã sẵn sàng đầy đủ 7 kỹ năng.`,
                  `${dueCount} items are queued for SRS review today, and Minna Lesson ${lessonCode} (${activeMeta.titleEn}) is ready across all 7 skills.`
                )
              : t(
                  `Không gian học bắt đầu sạch ở 0%. Hãy mở Bài ${lessonCode} (${activeMeta.titleVi}) hoặc nạp từ vựng để khởi tạo đường cong ghi nhớ.`,
                  `Your workspace starts fresh at 0%. Open Minna Lesson ${lessonCode} (${activeMeta.titleEn}) or queue vocabulary to begin building your mastery curve.`
                )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 self-start lg:self-auto">
          <div className="inline-flex p-1 rounded-md bg-surface-container border border-on-surface/10">
            {(
              [
                { id: 'jlpt', labelVi: 'Thi JLPT', labelEn: 'JLPT' },
                { id: 'conversation', labelVi: 'Giao tiếp', labelEn: 'Convo' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setStudyGoal(g.id)}
                className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  studyGoal === g.id
                    ? 'bg-secondary text-on-secondary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {uiLocale === 'vi' ? g.labelVi : g.labelEn}
              </button>
            ))}
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-md bg-surface-container border border-on-surface/10">
            {(Object.keys(CADENCE_META) as StudyCadenceMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setStoredCadence(mode)}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  cadence === mode
                    ? 'bg-surface-container-lowest text-on-surface font-semibold border border-on-surface/10'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                {uiLocale === 'vi' ? CADENCE_META[mode].labelVi : CADENCE_META[mode].labelEn}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hero Dispatch Banner */}
      <section className="relative overflow-hidden rounded-lg bg-surface-container-lowest border border-on-surface/12 p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="px-2.5 py-0.5 rounded-sm bg-primary-fixed text-primary font-semibold font-mono border border-primary/20">
                {t('BÀI HỌC ĐANG CHỌN', 'ACTIVE MODULE')} · MINNA {activeMeta.jlpt === 'N5' ? 'I' : activeMeta.jlpt === 'N4' ? 'II' : 'CHŪKYŪ'} ·{' '}
                {t('CHƯƠNG', 'UNIT')} {String(activeMeta.unitNumber).padStart(2, '0')}
              </span>
              {hasSavedLessonDraft && (
                <span className="px-2 py-0.5 rounded-sm bg-secondary-fixed/50 text-secondary font-semibold font-mono border border-secondary/20">
                  {t('再開 · Đã lưu nháp', '再開 · Draft Saved')}
                </span>
              )}
              <span className="text-outline font-mono tabular-nums">
                {uiLocale === 'vi' ? CADENCE_META[cadence].descVi : CADENCE_META[cadence].descEn}
              </span>
            </div>

            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface">
                {t('Bài', 'Lesson')} {lessonCode}: {activeMeta.titleJp} —{' '}
                {uiLocale === 'vi' ? activeMeta.titleVi : activeMeta.titleEn}
              </h2>
              <p className="text-sm text-on-surface-variant mt-2 leading-relaxed max-w-2xl">
                {t('Mẫu câu trọng tâm:', 'Core patterns:')}{' '}
                <span className="font-serif font-semibold text-primary">
                  {activeMeta.grammarSummary.join(' / ')}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openMinnaLesson(activeLessonNumber, 'lesson')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {hasSavedLessonDraft
                    ? t(`Học tiếp Bài ${lessonCode}`, `Resume Lesson ${lessonCode}`)
                    : t(`Mở Bài ${lessonCode}`, `Open Lesson ${lessonCode}`)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRoute('review-center')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-transparent text-on-surface text-sm font-medium border border-on-surface/15 hover:bg-surface-container-low transition-colors cursor-pointer tabular-nums"
              >
                <span>{t(`Ôn thẻ đến hạn (${dueCount})`, `Clear Review Queue (${dueCount})`)}</span>
                <ArrowRight className="w-4 h-4 text-outline" />
              </button>
            </div>
          </div>

          {/* Right Hanko Stamp & Progress Ring */}
          <div className="lg:col-span-4 flex lg:justify-end">
            <div className="w-full max-w-[260px] rounded-lg bg-surface-container-low p-5 border border-on-surface/10 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                  {t(`Tiến độ giáo trình ${activeMeta.jlpt}`, `${activeMeta.jlpt} Syllabus Mastery`)}
                </div>
                <div className="font-serif text-3xl font-bold text-on-surface mt-1 tabular-nums">
                  {trackMasteryPct}%
                </div>
                <div className="text-xs text-tertiary font-medium mt-1 tabular-nums">
                  {completedTrackCount}/{totalTrackCount} {t('xong', 'done')} · {masteredTrackCount}{' '}
                  {t('đạt chuẩn', 'mastered')}
                </div>
              </div>
              <div className="w-16 h-16 rounded-xs border-2 border-primary/80 flex flex-col items-center justify-center text-primary font-serif rotate-[-4deg] bg-surface-container-lowest shrink-0">
                <span className="text-lg font-bold leading-none">
                  {activeMeta.jlpt === 'N1' || activeMeta.jlpt === 'N2'
                    ? '極意'
                    : activeMeta.jlpt === 'N3'
                      ? '応用'
                      : '基礎'}
                </span>
                <span className="text-lg font-bold leading-none mt-0.5">
                  {activeMeta.jlpt === 'N1' || activeMeta.jlpt === 'N2'
                    ? '上級'
                    : activeMeta.jlpt === 'N3'
                      ? '中級'
                      : '初級'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Next Recommended Step Guidance Bar */}
      <section className="rounded-lg bg-surface-container-lowest border border-on-surface/12 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-outline tabular-nums">
            <span className="text-primary font-bold uppercase tracking-wider">
              {t('BƯỚC HỌC TIẾP THEO', 'NEXT RECOMMENDED STEP')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-secondary font-semibold">{nextStep.stageLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="text-on-surface font-semibold">
              {t(
                `Bài ${lessonCode}: Cốt lõi ${lessonSummary.coreCompletionPct}% (${lessonSummary.core6DoneCount}/6 kỹ năng)`,
                `Lesson ${lessonCode}: Core ${lessonSummary.coreCompletionPct}% (${lessonSummary.core6DoneCount}/6 pillars)`
              )}
            </span>
          </div>
          <h3 className="font-serif text-lg sm:text-xl font-bold text-on-surface">
            {nextStep.title}
          </h3>
          <p className="text-xs text-on-surface-variant">{nextStep.description}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono text-outline tabular-nums">
            <span>
              {t('1. Nạp', '1. Input')} {lessonSummary.stageDoneCounts.input.done}/
              {lessonSummary.stageDoneCounts.input.total}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t('2. Luyện', '2. Practice')} {lessonSummary.stageDoneCounts.practice.done}/
              {lessonSummary.stageDoneCounts.practice.total}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t('3. Dùng', '3. Output')} {lessonSummary.stageDoneCounts.output.done}/
              {lessonSummary.stageDoneCounts.output.total}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (nextStep.nextLessonNumber) {
                setActiveLessonNumber(nextStep.nextLessonNumber);
              }
              setRoute(nextStep.targetRoute);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{nextStep.ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 3-Column Action Matrix */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Today's Study Plan */}
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-on-surface">
                  {t('Kế hoạch học hôm nay', 'Today’s Study Plan')}
                </h3>
                <p className="text-xs text-outline tabular-nums">
                  {t(
                    `Đã hoàn thành ${doneCount} / ${adaptiveTasks.length} mục tiêu`,
                    `${doneCount} of ${adaptiveTasks.length} checkpoints verified`
                  )}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-primary tabular-nums whitespace-nowrap">
                {t(`Mục tiêu ${adaptiveMinutes}ph`, `${adaptiveMinutes}m Target`)}
              </span>
            </div>

            <div className="space-y-2.5">
              {adaptiveTasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-3 rounded-md border transition-colors flex items-start justify-between gap-3 ${
                    task.done
                      ? 'bg-tertiary-fixed/20 border-tertiary/25'
                      : 'bg-surface-container-low border-outline-variant/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleStudyTask(task.id, task)}
                    className="mt-0.5 text-primary shrink-0 cursor-pointer"
                    aria-label={t(`Đánh dấu ${task.title} hoàn thành`, `Mark ${task.title} complete`)}
                  >
                    {task.done ? (
                      <CheckCircle2 className="w-4 h-4 text-tertiary" />
                    ) : (
                      <Circle className="w-4 h-4 text-outline" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoute(task.targetRoute)}
                    className="flex-1 text-left cursor-pointer min-w-0"
                  >
                    <div
                      className={`text-xs font-semibold truncate ${
                        task.done ? 'line-through text-outline' : 'text-on-surface'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-[11px] text-outline mt-0.5 truncate">
                      {task.subtitle}
                    </div>
                  </button>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded shrink-0 tabular-nums whitespace-nowrap ${
                      task.done
                        ? 'bg-tertiary-fixed text-tertiary font-semibold'
                        : task.badgeTone === 'error'
                          ? 'bg-primary-fixed text-primary font-semibold'
                          : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {task.done
                      ? t('Xong', 'Done')
                      : task.badgeTone === 'error'
                        ? `${task.badge} ${t('thẻ', 'due')}`
                        : `${task.minutes}${t('ph', 'm')}`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRoute('learning-path')}
            className="mt-4 w-full py-2 rounded-md bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors cursor-pointer"
          >
            {t('Mở toàn bộ lộ trình 102 bài →', 'Open Full Curriculum Blueprint →')}
          </button>
        </div>

        {/* Card 2: SRS Retention Health */}
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-on-surface">
                  {t('Sức khỏe ghi nhớ SRS', 'SRS Retention Health')}
                </h3>
                <p className="text-xs text-outline">
                  {t('Đường cong quên Ebbinghaus · SM-2', 'Ebbinghaus decay curve · SM-2')}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-tertiary tabular-nums">
                {recallPct}% {t('Nhớ tốt', 'Recall')}
              </span>
            </div>

            {/* Retention Sparkline SVG */}
            <div className="rounded-md bg-surface-container-low p-3 border border-outline-variant/15 mb-4">
              <svg viewBox="0 0 280 76" className="w-full h-16 overflow-visible">
                <defs>
                  <linearGradient id="srsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#35633e" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#35633e" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {srsReviewedCount > 0 ? (
                  <>
                    <path
                      d={`M 8 64 L 272 ${Math.max(10, 64 - Math.round((recallPct / 100) * 52))} L 272 70 L 8 70 Z`}
                      fill="url(#srsFill)"
                    />
                    <path
                      d={`M 8 64 Q 140 52 272 ${Math.max(10, 64 - Math.round((recallPct / 100) * 52))}`}
                      fill="none"
                      stroke="#35633e"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="272"
                      cy={Math.max(10, 64 - Math.round((recallPct / 100) * 52))}
                      r="4"
                      fill="#35633e"
                    />
                  </>
                ) : (
                  <>
                    <line
                      x1="8"
                      y1="62"
                      x2="272"
                      y2="62"
                      stroke="#8b7d7b"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <circle cx="8" cy="62" r="3.5" fill="#8b7d7b" />
                  </>
                )}
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-md bg-surface-container-low">
                <div className="font-mono text-base font-bold text-primary tabular-nums">
                  {dueCount}
                </div>
                <div className="text-[10px] text-outline uppercase">
                  {t('Đến hạn', 'Due Now')}
                </div>
              </div>
              <div className="p-2.5 rounded-md bg-surface-container-low">
                <div className="font-mono text-base font-bold text-secondary tabular-nums">
                  {learningCount}
                </div>
                <div className="text-[10px] text-outline uppercase">
                  {t('Đang học', 'Learning')}
                </div>
              </div>
              <div className="p-2.5 rounded-md bg-surface-container-low">
                <div className="font-mono text-base font-bold text-tertiary tabular-nums">
                  {srsMasteredCount}
                </div>
                <div className="text-[10px] text-outline uppercase">
                  {t('Thành thạo', 'Mastered')}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRoute('review-center')}
            className="mt-4 w-full py-2 rounded-md bg-primary-fixed/60 hover:bg-primary-fixed text-xs font-semibold text-primary transition-colors cursor-pointer"
          >
            {t(`Bắt đầu phiên Flashcard (${dueCount} thẻ)`, `Launch Flashcard Session (${dueCount} Due)`)}
          </button>
        </div>

        {/* Card 3: Live Data-Driven Learner Diagnostic */}
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-primary shrink-0" />
                <h3 className="font-serif text-lg font-bold text-on-surface truncate">
                  {t('Chẩn đoán Điểm yếu', 'Learner Diagnostic')}
                </h3>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-primary-fixed text-primary whitespace-nowrap shrink-0">
                {liveDiagnostic.badgeText}
              </span>
            </div>

            <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-2">
              <div className="text-xs font-semibold text-on-surface">
                {liveDiagnostic.title}
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {liveDiagnostic.explanation}
              </p>
            </div>

            <div className="mt-3 p-3 rounded-md bg-secondary-fixed/30 border border-secondary/20 text-xs text-on-secondary-fixed">
              <span className="font-semibold">{t('Đề xuất xử lý:', 'Prescription:')}</span>{' '}
              {liveDiagnostic.prescription}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                if (liveDiagnostic.primaryLessonNumber) {
                  openMinnaLesson(
                    liveDiagnostic.primaryLessonNumber,
                    liveDiagnostic.primaryRoute
                  );
                } else {
                  setRoute(liveDiagnostic.primaryRoute);
                }
              }}
              className="py-2 px-3 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer truncate"
            >
              {liveDiagnostic.primaryCtaLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  liveDiagnostic.secondaryRoute === 'jlpt-exam-center' &&
                  liveDiagnostic.secondaryCtaLabel.toLowerCase().includes('kiểm tra')
                ) {
                  setPlacementModalOpen(true);
                } else if (
                  liveDiagnostic.secondaryRoute === 'jlpt-exam-center' &&
                  liveDiagnostic.secondaryCtaLabel.toLowerCase().includes('placement')
                ) {
                  setPlacementModalOpen(true);
                } else {
                  setRoute(liveDiagnostic.secondaryRoute);
                }
              }}
              className="py-2 px-3 rounded-md bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface border border-on-surface/10 transition-colors cursor-pointer truncate"
            >
              {liveDiagnostic.secondaryCtaLabel}
            </button>
          </div>
        </div>
      </section>

      {/* Core Pillars Bento Grid: 7 Core Pillars + Sentence Drills */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-on-surface">
              {t('7 Kỹ năng Cốt lõi & Bài tập', '7 Core Pillars & Drills')}
            </h2>
            <p className="text-xs text-outline">
              {t(
                `Đầy đủ 3 chặng Nạp – Luyện – Dùng đồng bộ Bài ${lessonCode} (${activeMeta.jlpt})`,
                `All Input, Practice & Output studios synced to Lesson ${lessonCode} (${activeMeta.jlpt})`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('jlpt-exam-center')}
            className="text-xs font-semibold text-secondary hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5" />
            <span>{t('Xem Thi thử & Phân tích điểm', 'View JLPT Telemetry')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Vocabulary Lab */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  {t('Kho Từ vựng', 'Vocabulary Lab')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses['vocabulary-lab'].state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses['vocabulary-lab'].state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>
                    {lessonSummary.statuses['vocabulary-lab'].detailLabel !== '—'
                      ? `${lessonSummary.statuses['vocabulary-lab'].detailLabel} SRS`
                      : `${srsMasteredCount} ${t('thạo', 'mastered')}`}
                  </span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.input.labelVi : LESSON_STAGE_META.input.labelEn}
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-serif text-xl font-bold text-on-surface">
                  喫茶店 <span className="text-xs font-sans font-normal text-outline">きっさてん</span>
                </div>
                <button
                  type="button"
                  onClick={() => speakJapanese('喫茶店')}
                  className="p-1.5 rounded-lg bg-surface-container-low hover:bg-primary-fixed/40 text-secondary cursor-pointer shrink-0"
                  aria-label={t('Nghe phát âm', 'Play pronunciation')}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  `Từ vựng Bài ${lessonCode}, đồ thị Pitch & nạp thẻ nhớ SM-2.`,
                  `Lesson ${lessonCode} deck, pitch contours & SM-2 queuing.`
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'vocabulary-lab')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Mở Kho Từ vựng', 'Open Vocabulary Lab')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2. Kanji Studio */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Grid2x2 className="w-4 h-4 shrink-0" />
                  {t('Luyện Kanji', 'Kanji Studio')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses['kanji-studio'].state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses['kanji-studio'].state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>
                    {lessonSummary.statuses['kanji-studio'].detailLabel !== '—'
                      ? lessonSummary.statuses['kanji-studio'].detailLabel
                      : `${bookmarkedKanji.length} ${t('đã lưu', 'saved')}`}
                  </span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.input.labelVi : LESSON_STAGE_META.input.labelEn}
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-md bg-surface-container-low border border-outline-variant/30 flex items-center justify-center font-serif text-2xl font-bold text-primary shrink-0">
                  時
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-on-surface truncate">
                    {t('Nét viết & Chấm chữ', 'Strokes & Handwriting')}
                  </div>
                  <div className="text-xs text-outline truncate">
                    {t('KanjiVG · Đánh dấu đã ôn', 'KanjiVG · Practice tracking')}
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'kanji-studio')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Luyện nét Kanji', 'Practice Kanji')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3. Grammar Studio */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary">
                  <GitBranch className="w-4 h-4 shrink-0" />
                  {t('Ngữ pháp', 'Grammar Studio')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses['grammar-studio'].state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses['grammar-studio'].state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>{lessonSummary.statuses['grammar-studio'].detailLabel}</span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.practice.labelVi : LESSON_STAGE_META.practice.labelEn}
              </div>
              <div className="font-serif text-lg font-bold text-on-surface truncate">
                {activeMeta.grammarSummary[0] || '〜は〜です'}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Giải thích cấu trúc, Dojo chia thể & kiểm tra hiểu bài.',
                  'Pattern breakdowns, Conjugation Dojo & checkpoints.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'grammar-studio')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Học Ngữ pháp', 'Open Grammar Studio')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 4. Sentence Drills (Minna Lesson Studio) */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Layers className="w-4 h-4 shrink-0" />
                  {t('Bài tập Minna', 'Lesson Drills')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses.lesson.state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses.lesson.state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>{lessonSummary.statuses.lesson.detailLabel}</span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.practice.labelVi : LESSON_STAGE_META.practice.labelEn}
              </div>
              <div className="text-sm font-semibold text-on-surface">
                {t(`Ghép câu & Trắc nghiệm Bài ${lessonCode}`, `Lesson ${lessonCode} Sentence Drills`)}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Kéo thả trật tự câu, bài tập luyện mẫu câu & tổng kết độ thạo.',
                  'Word-order assembly, drills & mastery breakdown.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'lesson')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Làm Bài tập', 'Open Drills')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 5. Listening & Shadowing */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
                  <Headphones className="w-4 h-4 shrink-0" />
                  {t('Nghe & Shadowing', 'Listening Lab')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses['listening-and-shadowing'].state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses['listening-and-shadowing'].state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>{lessonSummary.statuses['listening-and-shadowing'].detailLabel}</span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.practice.labelVi : LESSON_STAGE_META.practice.labelEn}
              </div>
              <div className="text-sm font-semibold text-on-surface">
                {t('Nghe hiểu, chép chính tả & Pitch', 'Audio, Dictation & Pitch')}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Nghe phân vai Kaiwa, vẽ cao độ mora & trắc nghiệm nghe hiểu.',
                  'Native cadence, pitch contours & listening check.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'listening-and-shadowing')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Vào phòng Nghe', 'Enter Acoustic Lab')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 6. Reading & Library */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary">
                  <Library className="w-4 h-4 shrink-0" />
                  {t('Đọc hiểu', 'Reading Archive')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses['reading-and-library'].state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses['reading-and-library'].state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>{lessonSummary.statuses['reading-and-library'].detailLabel}</span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.practice.labelVi : LESSON_STAGE_META.practice.labelEn}
              </div>
              <div className="text-sm font-semibold text-on-surface">
                {t('Bài đọc song ngữ có Furigana', 'Bilingual Graded Readers')}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Bật/tắt Furigana, bấm nghe từng câu & câu hỏi đọc hiểu.',
                  'Toggleable furigana, sentence audio & comprehension quiz.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'reading-and-library')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Mở Bài đọc', 'Open Reading')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 7. Speaking & Dialogue (Kaiwa) */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
                  <Mic className="w-4 h-4 shrink-0" />
                  {t('Luyện nói Kaiwa', 'Speaking Kaiwa')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses['speaking-and-dialogue'].state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses['speaking-and-dialogue'].state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>{lessonSummary.statuses['speaking-and-dialogue'].detailLabel}</span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.output.labelVi : LESSON_STAGE_META.output.labelEn}
              </div>
              <div className="text-sm font-semibold text-on-surface">
                {t('Nhại âm & Tự kiểm tra phát âm', 'Dialogue & Pronunciation Check')}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Ghi âm chấm điểm AI hoặc tự kiểm tra 3 tiêu chí phát âm ngoại tuyến.',
                  'AI pronunciation scoring or offline 3-point self-check.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'speaking-and-dialogue')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Vào Luyện nói', 'Open Speaking')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 8. Writing & Composition (Sakubun) */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <PenLine className="w-4 h-4 shrink-0" />
                  {t('Luyện viết Sakubun', 'Writing Sakubun')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
                    lessonSummary.statuses['writing-and-composition'].state === 'done'
                      ? 'text-tertiary font-semibold'
                      : 'text-outline'
                  }`}
                >
                  {lessonSummary.statuses['writing-and-composition'].state === 'done' && (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  <span>{lessonSummary.statuses['writing-and-composition'].detailLabel}</span>
                </span>
              </div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">
                {uiLocale === 'vi' ? LESSON_STAGE_META.output.labelVi : LESSON_STAGE_META.output.labelEn}
              </div>
              <div className="text-sm font-semibold text-on-surface">
                {t('Viết đoạn văn & Kiểm tra mẫu câu', 'Composition & Pattern Check')}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Tự kiểm tra mẫu câu ngoại tuyến hoặc nhờ Sensei AI sửa chi tiết.',
                  'Offline grammar pattern check or detailed AI Sensei review.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'writing-and-composition')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Vào Luyện viết', 'Open Writing')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Row: Weekly Cadence + JLPT N5 Readiness */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-serif text-lg font-bold text-on-surface">
                {t('Nhịp độ học trong tuần', 'Weekly Study Cadence')}
              </h3>
              <p className="text-xs text-outline tabular-nums">
                {t(
                  `Tổng ${totalWeeklyMins} phút học tập trung trong tuần này`,
                  `${totalWeeklyMins} active minutes logged this week`
                )}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-tertiary tabular-nums">
              <TrendingUp className="w-3.5 h-3.5" />
              {streakDays > 0
                ? t(`Chuỗi ${streakDays} ngày`, `${streakDays}-day streak`)
                : t('Tuần mới', 'Fresh week')}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4">
            {dayLabels.map((day, idx) => {
              const mins = weeklyMinutes[idx] ?? 0;
              const heightPct = mins > 0 ? Math.max(10, Math.round((mins / maxWeeklyMin) * 100)) : 4;
              const active = idx === todayMonIdx;
              return (
                <div key={day} className="flex flex-col items-center h-full justify-end gap-2">
                  <span className="text-[10px] font-mono text-outline tabular-nums">
                    {mins}{t('ph', 'm')}
                  </span>
                  <div className="w-full max-w-[34px] h-24 bg-surface-container-low rounded-lg flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        mins === 0
                          ? 'bg-outline-variant/35'
                          : active
                            ? 'bg-primary'
                            : 'bg-secondary/75'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      active ? 'text-primary font-bold' : 'text-outline'
                    }`}
                  >
                    {day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-outline">
                {t('Dự báo năng lực thi thật', 'Official Benchmark Projection')}
              </span>
              <h3 className="font-serif text-xl font-bold text-on-surface mt-1">
                {t(`Độ sẵn sàng JLPT ${activeExamLevel}`, `JLPT ${activeExamLevel} Readiness`)}
              </h3>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(`Điểm ${activeExamLevel} cao nhất:`, `Best ${activeExamLevel} score`)}{' '}
                <strong className="text-on-surface tabular-nums">{levelBestScore} / 180</strong>{' '}
                {t(
                  `(Ngưỡng đỗ: ${activeExamStandard.passScore})`,
                  `(Pass threshold: ${activeExamStandard.passScore})`
                )}
              </p>
              {levelBestDiag?.verdict === 'FAIL_CUTOFF' && (
                <p className="text-[11px] font-semibold text-error mt-0.5">
                  {t('Cảnh báo: Có phần dưới điểm liệt', 'Warning: Sectional cutoff failed')}
                </p>
              )}
            </div>

            {/* Circular Gauge */}
            <div className="relative w-20 h-20 shrink-0">
              <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r="33"
                  fill="none"
                  stroke="#f0edef"
                  strokeWidth="7"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="33"
                  fill="none"
                  stroke="#ae1d14"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={207.3}
                  strokeDashoffset={207.3 * (1 - readinessPct / 100)}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center font-mono text-sm font-bold text-primary tabular-nums">
                {readinessPct}%
              </div>
            </div>
          </div>

          <div
            className={`grid gap-2 my-4 text-xs ${
              activeExamStandard.sections.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {activeExamStandard.sections.map((spec) => {
              const secRes = levelBestDiag?.sectionResults.find((r) => r.spec.id === spec.id);
              const val = secRes && secRes.applicable ? secRes.scaled : 0;
              const failedCutoff = Boolean(secRes && secRes.applicable && !secRes.passedCutoff);
              return (
                <div key={spec.id} className="p-2.5 rounded-md bg-surface-container-low min-w-0">
                  <div className="text-outline text-[10px] truncate">
                    {uiLocale === 'vi' ? spec.shortLabelVi : spec.shortLabelEn}
                  </div>
                  <div
                    className={`font-mono font-bold mt-0.5 tabular-nums ${
                      failedCutoff ? 'text-error' : 'text-on-surface'
                    }`}
                  >
                    {val} / {spec.maxScore}
                  </div>
                  <div className="text-[10px] font-mono text-outline">
                    {t(`Sàn ≥${spec.minPass}`, `Min ${spec.minPass}`)}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setRoute('jlpt-exam-center')}
            className="w-full py-2.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
          >
            {t('Vào Trung tâm Thi thử JLPT →', 'Enter JLPT Exam & Analytics Arena →')}
          </button>
        </div>
      </section>
    </div>
  );
}
