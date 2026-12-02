'use client';

import React, { useState } from 'react';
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

type CadenceMode = 'sprint' | 'standard' | 'deep';

const CADENCE_META: Record<
  CadenceMode,
  { labelVi: string; labelEn: string; minutes: number; descVi: string; descEn: string }
> = {
  sprint: {
    labelVi: '10 phút Tốc hành',
    labelEn: '10-min Sprint',
    minutes: 10,
    descVi: 'Ôn SRS nhanh + 1 bài luyện trợ từ',
    descEn: 'Quick SRS + 1 Particle Drill',
  },
  standard: {
    labelVi: '25 phút Chuẩn',
    labelEn: '25-min Standard',
    minutes: 25,
    descVi: 'Cân bằng Ôn tập + Ngữ pháp + Shadowing',
    descEn: 'Balanced Review + Grammar + Shadowing',
  },
  deep: {
    labelVi: '50 phút Chuyên sâu',
    labelEn: '50-min Deep Immersion',
    minutes: 50,
    descVi: 'Trọn vẹn bài học + Thi thử + AI Sensei',
    descEn: 'Full Unit + Mock Section + AI Sensei',
  },
};

const DEFAULT_TASK_VI: Record<string, { title: string; subtitle: string }> = {
  'task-1': {
    title: 'Bài 01: Tự giới thiệu bản thân',
    subtitle: 'Khởi động nền tảng Minna no Nihongo I',
  },
  'task-2': {
    title: 'Nạp từ vựng Bài 01 vào SRS',
    subtitle: 'Thêm từ cốt lõi vào hàng đợi ôn tập SM-2',
  },
  'task-3': {
    title: 'Luyện Nghe & Shadowing',
    subtitle: 'Thực hành chào hỏi hội thảo tiếng Nhật',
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
    activeLessonNumber,
    completedLessons,
    openMinnaLesson,
  } = useKoto();

  const [cadence, setCadence] = useState<CadenceMode>('standard');

  const displayName = userAccount?.displayName || t('Học viên', 'Learner');
  const shortName = displayName.split(' ')[0] || displayName;
  const activeMeta = getLessonMeta(activeLessonNumber);
  const lessonCode = String(activeLessonNumber).padStart(2, '0');
  const completedTrackCount = completedLessons.filter((n) =>
    activeMeta.jlpt === 'N3'
      ? n >= 51 && n <= 74
      : activeMeta.jlpt === 'N4'
        ? n >= 26 && n <= 50
        : n >= 1 && n <= 25
  ).length;
  const totalTrackCount = activeMeta.jlpt === 'N3' ? 24 : 25;
  const masteredTrackCount = Object.entries(lessonStats).filter(([k, s]) => {
    const num = Number(k);
    if (!s.mastered) return false;
    if (activeMeta.jlpt === 'N3') return num >= 51 && num <= 74;
    if (activeMeta.jlpt === 'N4') return num >= 26 && num <= 50;
    return num >= 1 && num <= 25;
  }).length;
  const trackMasteryPct = Math.round((completedTrackCount / totalTrackCount) * 100);
  const doneCount = studyTasks.filter((task) => task.done).length;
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
                  `Hôm nay có ${dueCount} thẻ SRS cần ôn tập, và Bài ${lessonCode} (${activeMeta.titleVi}) đã sẵn sàng đầy đủ 6 kỹ năng.`,
                  `${dueCount} items are queued for SRS review today, and Minna Lesson ${lessonCode} (${activeMeta.titleEn}) is ready across all 6 skills.`
                )
              : t(
                  `Không gian học bắt đầu sạch ở 0%. Hãy mở Bài ${lessonCode} (${activeMeta.titleVi}) hoặc nạp từ vựng để khởi tạo đường cong ghi nhớ.`,
                  `Your workspace starts fresh at 0%. Open Minna Lesson ${lessonCode} (${activeMeta.titleEn}) or queue vocabulary to begin building your mastery curve.`
                )}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-md bg-surface-container border border-on-surface/10 self-start lg:self-auto">
          {(Object.keys(CADENCE_META) as CadenceMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setCadence(mode)}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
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
                {uiLocale === 'vi' ? activeMeta.titleEn : activeMeta.titleVi} ·{' '}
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
                  {activeMeta.jlpt === 'N3' ? '応用' : '基礎'}
                </span>
                <span className="text-lg font-bold leading-none mt-0.5">
                  {activeMeta.jlpt === 'N3' ? '中級' : '初級'}
                </span>
              </div>
            </div>
          </div>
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
                <p className="text-xs text-outline">
                  {t(
                    `Đã hoàn thành ${doneCount} / ${studyTasks.length} mục tiêu`,
                    `${doneCount} of ${studyTasks.length} checkpoints verified`
                  )}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                {t(`Mục tiêu ${CADENCE_META[cadence].minutes}ph`, `${CADENCE_META[cadence].minutes}m Target`)}
              </span>
            </div>

            <div className="space-y-2.5">
              {studyTasks.map((task) => {
                const viTask = uiLocale === 'vi' ? DEFAULT_TASK_VI[task.id] : undefined;
                const taskTitle = viTask?.title ?? task.title;
                const taskSubtitle = viTask?.subtitle ?? task.subtitle;
                return (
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
                      onClick={() => toggleStudyTask(task.id)}
                      className="mt-0.5 text-primary shrink-0 cursor-pointer"
                      aria-label={t(`Đánh dấu ${taskTitle} hoàn thành`, `Mark ${taskTitle} complete`)}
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
                        {taskTitle}
                      </div>
                      <div className="text-[11px] text-outline mt-0.5 truncate">
                        {taskSubtitle}
                      </div>
                    </button>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded shrink-0 tabular-nums ${
                        task.done
                          ? 'bg-tertiary-fixed text-tertiary font-semibold'
                          : task.badgeTone === 'error'
                            ? 'bg-primary-fixed text-primary font-semibold'
                            : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {task.done ? t('Xong', 'Done') : `${task.minutes}${t('ph', 'm')}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRoute('learning-path')}
            className="mt-4 w-full py-2 rounded-md bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors cursor-pointer"
          >
            {t('Mở toàn bộ lộ trình 74 bài →', 'Open Full Curriculum Blueprint →')}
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

        {/* Card 3: AI Sensei Diagnostic */}
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="font-serif text-lg font-bold text-on-surface">
                  {t('Chẩn đoán AI Sensei', 'AI Sensei Diagnostic')}
                </h3>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-primary-fixed text-primary">
                {t('TRỌNG TÂM', 'ACTIVE FOCUS')}
              </span>
            </div>

            <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-2">
              <div className="text-xs font-semibold text-on-surface">
                {t('Nhầm lẫn trợ từ vị trí:', 'Location Particle Drift:')}{' '}
                <span className="font-serif text-primary">に</span> vs.{' '}
                <span className="font-serif text-secondary">で</span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {t(
                  'Điểm dễ nhầm nhất ở N5 là chọn đúng で (nơi hành động) vs. に (tồn tại / điểm đến) với các động từ di chuyển và xuống tàu.',
                  'Common N5 confusion occurs when pairing transit stations with alighting verbs (電車を降りる vs. 新宿駅で).'
                )}
              </p>
            </div>

            <div className="mt-3 p-3 rounded-md bg-secondary-fixed/30 border border-secondary/20 text-xs text-on-secondary-fixed">
              <span className="font-semibold">{t('Gợi ý luyện tập:', 'Prescription:')}</span>{' '}
              {t(
                `Ôn nhanh đối chiếu trợ từ hoặc hội thoại trực tiếp theo Bài ${lessonCode} với AI Sensei.`,
                `Complete the contrastive particle drill or practice Lesson ${lessonCode} roleplay with AI Sensei.`
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => openGrammar('ni-vs-de')}
              className="py-2 px-3 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              {t('Luyện trợ từ 3ph', '3-min Particle Drill')}
            </button>
            <button
              type="button"
              onClick={() => setRoute('ai-sensei-tutor')}
              className="py-2 px-3 rounded-md bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface border border-on-surface/10 transition-colors cursor-pointer"
            >
              {t('Mở Sensei AI', 'Open Sensei AI')}
            </button>
          </div>
        </div>
      </section>

      {/* Core Pillars Bento Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-on-surface">
              {t('6 Trụ cột Kỹ năng Cốt lõi', 'Six Core Mastery Pillars')}
            </h2>
            <p className="text-xs text-outline">
              {t(
                `Truy cập thẳng các phòng luyện tập đồng bộ giáo trình ${activeJlpt}`,
                `Direct entry into specialized studios synced to your ${activeJlpt} curriculum`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('jlpt-exam-center')}
            className="text-xs font-semibold text-secondary hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" />
            <span>{t('Xem Thi thử & Phân tích điểm', 'View JLPT Telemetry')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* Vocabulary Lab */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
                  <BookOpen className="w-4 h-4" />
                  {t('Phòng Lab Từ vựng', 'Vocabulary Lab')}
                </span>
                <span className="text-[11px] font-mono text-outline tabular-nums">
                  {srsMasteredCount} {t('Thành thạo', 'Mastered')}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-serif text-2xl font-bold text-on-surface">
                  喫茶店 <span className="text-xs font-sans font-normal text-outline">きっさてん</span>
                </div>
                <button
                  type="button"
                  onClick={() => speakJapanese('喫茶店')}
                  className="p-1.5 rounded-lg bg-surface-container-low hover:bg-primary-fixed/40 text-secondary cursor-pointer"
                  aria-label={t('Nghe phát âm', 'Play pronunciation')}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Quán cà phê truyền thống Nhật Bản · Đồ thị Pitch & 750 từ vựng N5.',
                  'Traditional Japanese retro tearoom & pour-over coffeehouse.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openVocab('kissaten')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Khám phá kho Từ vựng', 'Inspect Lexical Graph')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Kanji Studio */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Grid2x2 className="w-4 h-4" />
                  {t('Xưởng Kanji & Nét viết', 'Kanji Intelligence')}
                </span>
                <span className="text-[11px] font-mono text-outline tabular-nums">
                  {bookmarkedKanji.length} {t('Đã lưu', 'Saved')}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-md bg-surface-container-low border border-outline-variant/30 flex items-center justify-center font-serif text-3xl font-bold text-primary">
                  時
                </div>
                <div>
                  <div className="text-sm font-semibold text-on-surface">
                    {t('Thời (Thời gian / Giờ)', 'Time / Hour')}
                  </div>
                  <div className="text-xs text-outline">
                    {t('Bộ 日 · 10 nét · 150 KanjiVG N5', 'Radical #72 日 · 10 Strokes')}
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openKanji('時')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Xem thứ tự nét & Tập viết', 'Dissect Strokes & Calligraphy')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Grammar Studio */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary">
                  <GitBranch className="w-4 h-4" />
                  {t('Xưởng Ngữ pháp', 'Grammar Studio')}
                </span>
                <span className="text-[11px] font-mono text-outline tabular-nums">
                  {completedLessons.length} / 74 {t('Bài', 'Units')}
                </span>
              </div>
              <div className="font-serif text-xl font-bold text-on-surface">
                〜に vs. 〜で
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Đối chiếu ngữ pháp & Dojo chia thể xuyên suốt 74 bài N5–N3.',
                  'Contrastive grammar & Conjugation Dojo across all 74 N5–N3 lessons.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openGrammar('ni-vs-de')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Đối chiếu & Làm Quiz', 'Compare & Drill Pattern')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Listening & Shadowing */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
                  <Headphones className="w-4 h-4" />
                  {t('Nghe & Shadowing', 'Listening & Shadowing')}
                </span>
                <span className="text-[11px] font-mono text-outline">Gemini Audio</span>
              </div>
              <div className="text-sm font-semibold text-on-surface">
                {t('Nhại âm & Chấm phát âm thực tế', 'Acoustic Shadowing & Pitch Contour')}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Đọc phân vai Kaiwa, vẽ cao độ mora & thu âm chấm phát âm qua Gemini.',
                  'Tokenized native cadence with pitch contour visualization & AI grading.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('listening-and-shadowing')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Vào phòng Nghe', 'Enter Acoustic Lab')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* AI Sensei Roleplay */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <MessageSquare className="w-4 h-4" />
                  {t('Hội thoại AI Sensei', 'AI Sensei Roleplay')}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary-fixed text-primary font-bold">
                  LIVE GEMINI
                </span>
              </div>
              <div className="text-sm font-semibold text-on-surface">
                {t(
                  `Đồng bộ Bài ${lessonCode}: ${activeMeta.titleJp}`,
                  'Ginza Retro Kissaten Rengetsu'
                )}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Luyện phản xạ trực tiếp bám sát từ vựng/ngữ pháp bài học và lưu lịch sử lỗi.',
                  'Converse in natural polite Japanese with real-time morphology & Keigo coaching.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('ai-sensei-tutor')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Bắt đầu hội thoại', 'Start Dialogue Session')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Reading & Library */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 hover:border-primary/35 transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary">
                  <Library className="w-4 h-4" />
                  {t('Thư viện Đọc hiểu', 'Reading & Library')}
                </span>
                <span className="text-[11px] font-mono text-outline">
                  {t('74 Bài đọc', '74 Readers')}
                </span>
              </div>
              <div className="text-sm font-semibold text-on-surface">
                東京の小さな喫茶店 ({t('Quán cà phê nhỏ Tokyo', 'Tokyo’s Little Cafe')})
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t(
                  'Đọc hiểu song ngữ có bật/tắt Furigana, bấm nghe từng câu & câu hỏi kiểm tra.',
                  'Toggleable furigana immersion passages with click-to-pronounce sentences.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('reading-and-library')}
              className="mt-4 text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Mở Thư viện Đọc', 'Open Reading Archive')}</span>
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
