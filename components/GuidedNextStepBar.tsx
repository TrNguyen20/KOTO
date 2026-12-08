'use client';

import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  getNextStudioInLessonFlow,
  LessonModuleRoute,
  resolveLesson7PillarSummary,
} from '@/lib/study-flow';

interface GuidedNextStepBarProps {
  currentRoute: LessonModuleRoute;
}

export function GuidedNextStepBar({ currentRoute }: GuidedNextStepBarProps) {
  const {
    activeLessonNumber,
    setActiveLessonNumber,
    lessonStats,
    lessonCoreTotalsMap,
    srsCards,
    writingSubmissions,
    dueCount,
    setRoute,
    uiLocale,
    t,
  } = useKoto();

  const summary = useMemo(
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
      getNextStudioInLessonFlow({
        currentRoute,
        summary,
        dueCount,
        uiLocale,
      }),
    [currentRoute, summary, dueCount, uiLocale]
  );

  const currentStatus = summary.statuses[currentRoute];
  const code = String(activeLessonNumber).padStart(2, '0');

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-outline tabular-nums">
          <span>
            {t(`BÀI ${code} · LUỒNG TỰ HỌC`, `LESSON ${code} · GUIDED FLOW`)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-secondary font-semibold">{nextStep.stageLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-on-surface font-semibold">
            {currentStatus.state === 'done' && (
              <CheckCircle2 className="w-3.5 h-3.5 text-tertiary" />
            )}
            <span>
              {t(
                `${summary.doneCount}/${summary.totalModules} kỹ năng đã xong`,
                `${summary.doneCount}/${summary.totalModules} modules done`
              )}
            </span>
          </span>
        </div>
        <div className="font-serif text-base sm:text-lg font-bold text-on-surface">
          {nextStep.title}
        </div>
        <p className="text-xs text-on-surface-variant">{nextStep.description}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {dueCount > 0 && nextStep.targetRoute !== 'review-center' && (
          <button
            type="button"
            onClick={() => setRoute('review-center')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-container-low border border-on-surface/12 hover:border-primary/40 text-xs font-semibold text-on-surface cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-secondary" />
            <span>
              {t(`Ôn ${dueCount} thẻ SRS`, `Review ${dueCount} SRS`)}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (nextStep.nextLessonNumber) {
              setActiveLessonNumber(nextStep.nextLessonNumber);
            }
            setRoute(nextStep.targetRoute);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{nextStep.ctaLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
