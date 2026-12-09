'use client';

import React, { useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  BookOpen,
  Grid2x2,
  Layers,
  Headphones,
  FileText,
  Sparkles,
  Mic,
  PenTool,
  Award,
  Lock,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  AVAILABLE_LESSONS_COUNT,
  MINNA_LESSONS_META,
  getLessonMeta,
} from '@/lib/minna-index';
import {
  LESSON_FLOW_MODULES,
  LESSON_STAGE_META,
  LessonModuleRoute,
  LessonStageId,
  resolveLesson7PillarSummary,
} from '@/lib/study-flow';

interface LessonSwitcherBarProps {
  showSkillLinks?: boolean;
  showCompleteToggle?: boolean;
}

const MODULE_ICONS: Record<
  LessonModuleRoute,
  React.ComponentType<{ className?: string }>
> = {
  'vocabulary-lab': BookOpen,
  'kanji-studio': Grid2x2,
  'grammar-studio': Layers,
  lesson: Sparkles,
  'listening-and-shadowing': Headphones,
  'reading-and-library': FileText,
  'speaking-and-dialogue': Mic,
  'writing-and-composition': PenTool,
};

const STAGE_ORDER: LessonStageId[] = ['input', 'practice', 'output'];

export function LessonSwitcherBar({
  showSkillLinks = false,
  showCompleteToggle = true,
}: LessonSwitcherBarProps) {
  const {
    activeLessonNumber,
    setActiveLessonNumber,
    completedLessons,
    toggleLessonComplete,
    lessonStats,
    lessonCoreTotalsMap,
    srsCards,
    writingSubmissions,
    route,
    setRoute,
    uiLocale,
    t,
  } = useKoto();

  const meta = getLessonMeta(activeLessonNumber);
  const isCompleted = completedLessons.includes(activeLessonNumber);
  const activeStat = lessonStats[String(activeLessonNumber)];
  const isMastered = Boolean(activeStat?.mastered);
  const masteryScore = activeStat?.overallScore ?? 0;
  const levelLessons = MINNA_LESSONS_META.filter((l) => l.jlpt === meta.jlpt);

  const summary = useMemo(
    () =>
      resolveLesson7PillarSummary({
        lessonNumber: activeLessonNumber,
        stat: activeStat,
        srsCards,
        writingSubmissions,
        fallbackTotals: lessonCoreTotalsMap[activeLessonNumber],
      }),
    [activeLessonNumber, activeStat, lessonCoreTotalsMap, srsCards, writingSubmissions]
  );

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Level Switcher + Prev/Next + Lesson Select */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-sm border border-on-surface/12 bg-surface-container-low p-0.5">
            <button
              type="button"
              onClick={() => {
                if (activeLessonNumber > 25) setActiveLessonNumber(1);
              }}
              className={`px-2 py-1 rounded-xs text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                meta.jlpt === 'N5'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('N5 (Bài 01–25)', 'N5 (L01–25)')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeLessonNumber <= 25 || activeLessonNumber > 50) setActiveLessonNumber(26);
              }}
              className={`px-2 py-1 rounded-xs text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                meta.jlpt === 'N4'
                  ? 'bg-secondary text-on-secondary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('N4 (Bài 26–50)', 'N4 (L26–50)')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeLessonNumber <= 50 || activeLessonNumber > 74) setActiveLessonNumber(51);
              }}
              className={`px-2 py-1 rounded-xs text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                meta.jlpt === 'N3'
                  ? 'bg-tertiary text-on-tertiary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('N3 (Bài 51–74)', 'N3 (L51–74)')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeLessonNumber <= 74 || activeLessonNumber > 90) setActiveLessonNumber(75);
              }}
              className={`px-2 py-1 rounded-xs text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                meta.jlpt === 'N2'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('N2 (Bài 75–90)', 'N2 (L75–90)')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeLessonNumber <= 90) setActiveLessonNumber(91);
              }}
              className={`px-2 py-1 rounded-xs text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                meta.jlpt === 'N1'
                  ? 'bg-secondary text-on-secondary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('N1 (Bài 91–102)', 'N1 (L91–102)')}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveLessonNumber(Math.max(1, activeLessonNumber - 1))}
              disabled={activeLessonNumber <= 1}
              aria-label={t('Bài trước', 'Previous Lesson')}
              className="p-1.5 rounded-md border border-on-surface/12 bg-surface-container-low hover:bg-surface-container disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <select
              aria-label={t('Chọn bài Minna no Nihongo', 'Select Minna no Nihongo Lesson')}
              value={activeLessonNumber}
              onChange={(e) => setActiveLessonNumber(Number(e.target.value))}
              className="px-3 py-1.5 rounded-md border border-on-surface/15 bg-surface-container-low text-xs font-medium text-on-surface focus:outline-none focus:border-primary cursor-pointer max-w-[260px] sm:max-w-[340px]"
            >
              {levelLessons.map((l) => (
                <option key={l.lessonNumber} value={l.lessonNumber}>
                  {`${t('Bài ', 'L')}${String(l.lessonNumber).padStart(2, '0')} · ${l.titleJp} (${
                    uiLocale === 'vi' ? l.titleVi : l.titleEn
                  })${l.status === 'coming-soon' ? t(' [Xem trước]', ' [Preview]') : ''}`}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setActiveLessonNumber(Math.min(AVAILABLE_LESSONS_COUNT, activeLessonNumber + 1))
              }
              disabled={activeLessonNumber >= AVAILABLE_LESSONS_COUNT}
              aria-label={t('Bài tiếp theo', 'Next Lesson')}
              className="p-1.5 rounded-md border border-on-surface/12 bg-surface-container-low hover:bg-surface-container disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lesson Status & Complete Toggle */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
          <div className="text-xs text-outline font-mono tabular-nums">
            {meta.jlpt === 'N5'
              ? 'Minna I'
              : meta.jlpt === 'N4'
                ? 'Minna II'
                : meta.jlpt === 'N3'
                  ? 'Chūkyū'
                  : meta.jlpt === 'N2'
                    ? 'Jōkyū N2'
                    : t('Cao cấp N1', 'Mastery N1')}{' '}
            · {t('Chương', 'Unit')} {String(meta.unitNumber).padStart(2, '0')} ·{' '}
            <span className="text-on-surface font-semibold">
              {meta.jlpt === 'N1'
                ? `${completedLessons.filter((n) => n >= 91 && n <= 102).length}/12 N1`
                : meta.jlpt === 'N2'
                  ? `${completedLessons.filter((n) => n >= 75 && n <= 90).length}/16 N2`
                  : meta.jlpt === 'N3'
                    ? `${completedLessons.filter((n) => n >= 51 && n <= 74).length}/24 N3`
                    : meta.jlpt === 'N4'
                      ? `${completedLessons.filter((n) => n >= 26 && n <= 50).length}/25 N4`
                      : `${completedLessons.filter((n) => n >= 1 && n <= 25).length}/25 N5`}
            </span>
          </div>

          {meta.status === 'available' && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-mono font-bold border whitespace-nowrap tabular-nums ${
                isMastered
                  ? 'bg-primary-fixed/40 text-primary border-primary/30'
                  : 'bg-surface-container-low text-outline border-on-surface/10'
              }`}
              title={t(
                'Trung bình Bài tập, Ngữ pháp, Nghe & Đọc hiểu (≥70% để Đạt chuẩn)',
                'Average across Drills, Grammar, Listening & Reading (≥70% for Mastered)'
              )}
            >
              <Award className="w-3.5 h-3.5" />
              <span>
                {isMastered
                  ? `${t('Đạt chuẩn', 'Mastered')} 習得済み ${masteryScore}%`
                  : `${masteryScore}% / 70%`}
              </span>
            </span>
          )}

          {showCompleteToggle && meta.status === 'available' && (
            <button
              type="button"
              onClick={() => toggleLessonComplete(activeLessonNumber)}
              title={
                isCompleted
                  ? t('Bài học đã hoàn thành', 'Lesson completed')
                  : summary.coreCompleted
                    ? t('Đạt 100% Cốt lõi — Bấm để đánh dấu xong', '100% Core reached — Click to mark complete')
                    : t(
                        `Cần đạt 100% cả 6 phần Cốt lõi (${summary.coreCompletionPct}%) để hoàn thành bài`,
                        `Reach 100% across all 6 Core pillars (${summary.coreCompletionPct}%) to complete`
                      )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                isCompleted
                  ? 'bg-tertiary-fixed/40 text-tertiary border-tertiary/35'
                  : summary.coreCompleted
                    ? 'bg-primary-fixed/40 text-primary border-primary/40 hover:bg-primary-fixed/60'
                    : 'bg-surface-container-low text-outline border-on-surface/15 hover:border-primary/35'
              }`}
            >
              {isCompleted ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : summary.coreCompleted ? (
                <Circle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {isCompleted
                  ? t('Đã hoàn thành', 'Completed')
                  : summary.coreCompleted
                    ? t('Đánh dấu xong (100%)', 'Mark Complete (100%)')
                    : t(
                        `Cốt lõi ${summary.coreCompletionPct}% / 100%`,
                        `Core ${summary.coreCompletionPct}% / 100%`
                      )}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Title & Overall 7-Pillar Lesson Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-on-surface/10">
        <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
          <span className="font-mono font-bold text-primary whitespace-nowrap">
            {t('BÀI', 'LESSON')} {String(meta.lessonNumber).padStart(2, '0')}
          </span>
          <span className="text-outline" aria-hidden="true">
            ·
          </span>
          <span className="font-serif font-bold text-on-surface whitespace-nowrap">
            {meta.titleJp}
          </span>
          <span className="text-outline hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-on-surface-variant truncate">
            {uiLocale === 'vi' ? meta.titleVi : meta.titleEn}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-outline tabular-nums whitespace-nowrap">
          <span>
            {t(
              `Cốt lõi: ${summary.core6DoneCount}/6 kỹ năng (${summary.coreTotalDone}/${summary.coreTotalItems} mục)`,
              `Core: ${summary.core6DoneCount}/6 pillars (${summary.coreTotalDone}/${summary.coreTotalItems} items)`
            )}
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={`font-bold ${
              summary.coreCompleted
                ? 'text-tertiary'
                : summary.coreCompletionPct > 0
                  ? 'text-primary'
                  : 'text-outline'
            }`}
          >
            {summary.coreCompletionPct}%
          </span>
        </div>
      </div>

      {/* 3-Stage Guided Skill Navigation (1. Input · 2. Practice · 3. Output) */}
      {showSkillLinks && (
        <div className="pt-2.5 border-t border-on-surface/8 flex flex-wrap items-center gap-x-4 gap-y-2">
          {STAGE_ORDER.map((stageId, stageIdx) => {
            const stageMeta = LESSON_STAGE_META[stageId];
            const stageModules = LESSON_FLOW_MODULES.filter((m) => m.stage === stageId);
            const stageCount = summary.stageDoneCounts[stageId];

            return (
              <div
                key={stageId}
                className={`flex flex-wrap items-center gap-1.5 ${
                  stageIdx > 0 ? 'lg:pl-3 lg:border-l lg:border-on-surface/10' : ''
                }`}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-outline font-bold whitespace-nowrap mr-0.5 tabular-nums">
                  {uiLocale === 'vi' ? stageMeta.labelVi : stageMeta.labelEn}
                  <span className="ml-1 text-outline/75 font-normal">
                    ({stageCount.done}/{stageCount.total})
                  </span>
                </span>

                <div className="flex flex-wrap items-center gap-1">
                  {stageModules.map((mod) => {
                    const Icon = MODULE_ICONS[mod.route];
                    const isActive = route === mod.route;
                    const modStatus = summary.statuses[mod.route];
                    const isDone = modStatus.state === 'done';
                    const isStarted = modStatus.state === 'in-progress';

                    return (
                      <button
                        key={mod.route}
                        type="button"
                        onClick={() => setRoute(mod.route)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-[11px] font-medium whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-primary text-on-primary border-primary font-semibold'
                            : isDone
                              ? 'bg-tertiary-fixed/25 text-tertiary border-tertiary/30 hover:bg-tertiary-fixed/40'
                              : isStarted
                                ? 'bg-secondary-fixed/30 text-secondary border-secondary/30 hover:bg-secondary-fixed/50'
                                : 'bg-surface-container-low text-on-surface-variant border-on-surface/12 hover:bg-surface-container hover:text-on-surface'
                        }`}
                        title={`${uiLocale === 'vi' ? mod.fullVi : mod.fullEn} (${modStatus.detailLabel})`}
                      >
                        {isDone && !isActive ? (
                          <CheckCircle2 className="w-3 h-3 text-tertiary shrink-0" />
                        ) : (
                          <Icon className="w-3 h-3 shrink-0" />
                        )}
                        <span>{uiLocale === 'vi' ? mod.shortVi : mod.shortEn}</span>
                        {modStatus.detailLabel !== '—' && (
                          <span
                            className={`text-[10px] font-mono tabular-nums ${
                              isActive
                                ? 'text-on-primary/85'
                                : isDone
                                  ? 'text-tertiary font-bold'
                                  : 'text-secondary font-semibold'
                            }`}
                          >
                            {modStatus.detailLabel}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
