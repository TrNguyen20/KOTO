'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  XCircle,
  Volume2,
  RotateCcw,
  Sparkles,
  Play,
  ArrowRight,
  Loader2,
  Lock,
  Award,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { LESSON_CHALLENGES, LessonTile } from '@/lib/koto-data';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { ConjugationDrillLab } from '@/components/ConjugationDrillLab';
import { GuidedNextStepBar } from '@/components/GuidedNextStepBar';
import { AVAILABLE_LESSONS_COUNT } from '@/lib/minna-index';
import {
  computeLessonMasteryBreakdown,
  createEmptyLessonStat,
} from '@/lib/koto-srs';
import { localizeChallengeCode, localizePos } from '@/lib/koto-i18n';
import { stripOptionEnglishGloss } from '@/lib/minna/jlpt-standards';

export function InteractiveLessonView() {
  const {
    setRoute,
    activeLessonNumber,
    setActiveLessonNumber,
    markLessonComplete,
    speakJapanese,
    showToast,
    lessonDraft,
    updateLessonDraft,
    lessonStats,
    toggleCoreItemCompleted,
    recordLessonSkillProgress,
    recordSkillMistake,
    uiLocale,
    t,
  } = useKoto();

  const { meta, pack, loading } = useMinnaLesson(activeLessonNumber);

  const [lessonMode, setLessonMode] = useState<'studio' | 'dojo'>('studio');
  const [tierFilter, setTierFilter] = useState<'core' | 'deep' | 'all'>('core');
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [checkState, setCheckState] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [shadowSpeed, setShadowSpeed] = useState<number>(1.0);
  const [drillAnswers, setDrillAnswers] = useState<Record<string, number>>({});

  const savedStat = lessonStats[String(activeLessonNumber)] ?? createEmptyLessonStat();
  const effectiveDrillAnswers = {
    ...(savedStat.drillAnswers ?? {}),
    ...drillAnswers,
  };
  const completedDrillIds = new Set(savedStat.drillCompletedIds ?? []);
  const mastery = computeLessonMasteryBreakdown(savedStat);

  const allChallenges = pack?.exercises.challenges ?? LESSON_CHALLENGES;
  const allDrills = pack?.exercises.drills ?? [];
  const coreChallenges = allChallenges.filter((c) => (c.tier ?? 'core') === 'core');
  const deepChallenges = allChallenges.filter((c) => c.tier === 'deep');
  const coreDrills = allDrills.filter((d) => (d.tier ?? 'core') === 'core');
  const deepDrills = allDrills.filter((d) => d.tier === 'deep');
  const hasDeepExercises = deepChallenges.length > 0 || deepDrills.length > 0;
  const effectiveTier = hasDeepExercises ? tierFilter : 'core';

  const challenges =
    !hasDeepExercises || effectiveTier === 'all'
      ? allChallenges
      : effectiveTier === 'deep'
        ? deepChallenges.length > 0
          ? deepChallenges
          : allChallenges
        : coreChallenges.length > 0
          ? coreChallenges
          : allChallenges;

  const visibleDrills =
    !hasDeepExercises || effectiveTier === 'all'
      ? allDrills
      : effectiveTier === 'deep'
        ? deepDrills.length > 0
          ? deepDrills
          : allDrills
        : coreDrills.length > 0
          ? coreDrills
          : allDrills;

  const safeIdx = Math.min(challengeIdx, Math.max(0, challenges.length - 1));
  const challenge = challenges[safeIdx] ?? LESSON_CHALLENGES[0];

  const savedTileIds = lessonDraft[challenge.id];
  const placedTiles: (LessonTile | null)[] = challenge.slots.map((_, idx) => {
    const tileId = savedTileIds?.[idx];
    return tileId ? challenge.tiles.find((tile) => tile.id === tileId) ?? null : null;
  });

  const commitPlaced = (nextTiles: (LessonTile | null)[]) => {
    updateLessonDraft(
      challenge.id,
      nextTiles.map((tile) => tile?.id ?? null)
    );
  };

  const switchChallenge = (idx: number) => {
    setChallengeIdx(idx);
    setCheckState('idle');
  };

  const handleTileClick = (tile: LessonTile) => {
    const alreadyPlacedIdx = placedTiles.findIndex((item) => item?.id === tile.id);
    if (alreadyPlacedIdx !== -1) {
      const next = [...placedTiles];
      next[alreadyPlacedIdx] = null;
      commitPlaced(next);
      setCheckState('idle');
      return;
    }
    const emptyIdx = placedTiles.findIndex((item) => item === null);
    if (emptyIdx === -1) return;
    const next = [...placedTiles];
    next[emptyIdx] = tile;
    commitPlaced(next);
    setCheckState('idle');
  };

  const handleRemoveSlot = (slotIdx: number) => {
    const next = [...placedTiles];
    next[slotIdx] = null;
    commitPlaced(next);
    setCheckState('idle');
  };

  const handleReset = () => {
    commitPlaced(challenge.slots.map(() => null));
    setCheckState('idle');
  };

  const handleAutoAssemble = () => {
    const solution = challenge.slots.map(
      (s) => challenge.tiles.find((tile) => tile.word === s.expectedWord) ?? null
    );
    commitPlaced(solution);
    setCheckState('correct');
    speakJapanese(challenge.fullJapanese, shadowSpeed);
    recordLessonSkillProgress(activeLessonNumber, {
      solvedChallengeId: challenge.id,
      coreChallengeIds: (coreChallenges.length > 0 ? coreChallenges : allChallenges).map((c) => c.id),
      challengesTotal: coreChallenges.length || allChallenges.length,
      drillsTotal: coreDrills.length || allDrills.length,
    });
    showToast(t('Đã lắp ghép chuẩn cú pháp và phát âm mẫu.', 'Syntactic alignment verified and synthesized.'));
  };

  const handleCheck = () => {
    const allFilled = placedTiles.every((item) => item !== null);
    if (!allFilled) {
      showToast(t('Hãy điền đủ các ô cú pháp trước khi kiểm tra.', 'Fill all syntactic slots before checking.'));
      return;
    }
    const isMatch = challenge.slots.every(
      (slot, idx) => placedTiles[idx]?.word === slot.expectedWord
    );
    setCheckState(isMatch ? 'correct' : 'incorrect');
    if (isMatch) {
      speakJapanese(challenge.fullJapanese, shadowSpeed);
      recordLessonSkillProgress(activeLessonNumber, {
        solvedChallengeId: challenge.id,
        coreChallengeIds: (coreChallenges.length > 0 ? coreChallenges : allChallenges).map((c) => c.id),
        challengesTotal: coreChallenges.length || allChallenges.length,
        drillsTotal: coreDrills.length || allDrills.length,
      });
      showToast(t('Ghép câu chính xác tuyệt đối! +25 XP', 'Exact syntactic assembly! +25 XP'));
    } else {
      recordSkillMistake({
        key: `lesson-${activeLessonNumber}-ch-${challenge.id}`,
        front: challenge.fullJapanese,
        reading: challenge.slots.map((s) => s.expectedWord).join(' '),
        meaning:
          uiLocale === 'vi'
            ? challenge.literalTranslationVi || challenge.literalTranslation
            : challenge.literalTranslation,
        lesson: activeLessonNumber,
        jlpt: meta.jlpt,
        kind: 'grammar',
        context:
          uiLocale === 'vi'
            ? challenge.promptTitleVi || challenge.promptTitle
            : challenge.promptTitle,
        silent: true,
      });
      showToast(
        t(
          'Hãy kiểm tra lại trật tự trợ từ hoặc chia thể động từ và thử lại.',
          'Review particle order or tense inflection and try again.'
        )
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRoute('learning-path')}
            className="p-2 rounded-md bg-surface-container-low border border-on-surface/10 hover:bg-surface-container text-on-surface transition-colors cursor-pointer"
            aria-label={t('Quay lại Lộ trình học', 'Back to Learning Path')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-outline">
              JLPT {meta.jlpt} · {t('Chương', 'Unit')} {String(meta.unitNumber).padStart(2, '0')} ·{' '}
              {t('Bài Minna', 'Minna Lesson')} {meta.lessonNumber}
            </div>
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-on-surface">
              {meta.titleJp} — {uiLocale === 'vi' ? meta.titleVi : meta.titleEn}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            markLessonComplete(activeLessonNumber);
            if (activeLessonNumber < AVAILABLE_LESSONS_COUNT) {
              setActiveLessonNumber(activeLessonNumber + 1);
              setChallengeIdx(0);
              setCheckState('idle');
            }
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-tertiary text-on-tertiary text-xs font-semibold hover:opacity-95 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>
            {activeLessonNumber < AVAILABLE_LESSONS_COUNT
              ? t(
                  `Hoàn thành & Sang Bài ${String(activeLessonNumber + 1).padStart(2, '0')}`,
                  `Complete & Next (L${String(activeLessonNumber + 1).padStart(2, '0')})`
                )
              : t(
                  `Hoàn thành Bài ${AVAILABLE_LESSONS_COUNT}`,
                  `Complete Lesson ${AVAILABLE_LESSONS_COUNT}`
                )}
          </span>
        </button>
      </div>

      {/* Shared 50-Lesson Switcher + 6-Skill Links */}
      <LessonSwitcherBar showSkillLinks showCompleteToggle />

      {/* Fallback Blueprint State if lesson status is ever preview */}
      {meta.status === 'coming-soon' ? (
        <div className="bg-surface-container-lowest rounded-lg border border-secondary/30 p-8 space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-secondary uppercase">
            <Lock className="w-4 h-4" />
            <span>
              {t(
                'Lộ trình N4 · Minna no Nihongo II',
                'Milestone 2 Syllabus Preview · Minna no Nihongo II (N4)'
              )}
            </span>
          </div>
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl font-bold text-on-surface">
              {t('Bài', 'Lesson')} {meta.lessonNumber}: {meta.titleJp} (
              {uiLocale === 'vi' ? meta.titleVi : meta.titleEn})
            </h2>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase text-outline">
              {t('Mẫu ngữ pháp trọng tâm', 'Target Grammar Blueprints')}
            </div>
            <div className="flex flex-wrap gap-2">
              {meta.grammarSummary.map((g, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-sm bg-surface-container-low border border-on-surface/10 font-serif text-sm font-semibold text-on-surface"
                >
                  {g}
                </span>
              ))}
            </div>
          </div>
          <p className="text-xs text-outline leading-relaxed max-w-2xl">
            {t(
              'Toàn bộ 102 bài học (25 bài N5 · 25 bài N4 · 24 bài N3 · 16 bài N2 · 12 bài N1) đã hoạt động đầy đủ 7 kỹ năng.',
              'All 102 lessons (25 N5 · 25 N4 · 24 N3 · 16 N2 · 12 N1) are live across all 7 skills.'
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveLessonNumber(102)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold cursor-pointer"
            >
              <span>{t('Mở Bài 102 (Tổng kết N1)', 'Open N1 Capstone Lesson 102')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveLessonNumber(1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
            >
              <span>{t('Quay lại N5 Bài 01', 'Return to N5 Lesson 01')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : loading ? (
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-12 flex items-center justify-center gap-2 text-sm text-outline">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>
            {t(`Đang tải dữ liệu Bài ${activeLessonNumber}...`, `Loading Lesson ${activeLessonNumber} study pack...`)}
          </span>
        </div>
      ) : (
        <>
          {/* Lesson Activity Switcher: Syntactic Assembly vs Conjugation & Particle Dojo */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
              <button
                type="button"
                onClick={() => setLessonMode('studio')}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  lessonMode === 'studio'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t('Luyện ghép câu & Bài tập', 'Sentence Assembly & Drills')}
              </button>
              <button
                type="button"
                onClick={() => setLessonMode('dojo')}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  lessonMode === 'dojo'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t('Dojo Chia thể & Trợ từ', 'Conjugation & Particle Dojo')}
              </button>
            </div>
            <span className="text-[11px] font-mono text-outline">
              {t('Đồng bộ trực tiếp theo Bài', 'Synced with Lesson')} {String(activeLessonNumber).padStart(2, '0')}
            </span>
          </div>

          {lessonMode === 'dojo' ? (
            <ConjugationDrillLab defaultLessonNumber={activeLessonNumber} compactHeader />
          ) : (
            <>
          {/* Challenge Selector & Tier Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {challenges.map((ch, i) => {
                const isChDone = effectiveDrillAnswers[`__ch_${ch.id}`] === 1;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => switchChallenge(i)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      safeIdx === i
                        ? 'bg-secondary text-on-secondary border-secondary'
                        : isChDone
                          ? 'bg-tertiary-fixed/25 text-tertiary border-tertiary/30 hover:bg-tertiary-fixed/40'
                          : 'bg-surface-container-low text-on-surface-variant border-on-surface/10 hover:bg-surface-container'
                    }`}
                  >
                    {isChDone && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                    <span>{localizeChallengeCode(ch.code, uiLocale)}</span>
                  </button>
                );
              })}
              {hasDeepExercises && (
                <div
                  role="group"
                  aria-label={t('Chọn cấp độ thử thách', 'Select challenge tier')}
                  className="inline-flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10"
                >
                  {(
                    [
                      { id: 'core' as const, label: t(`Cốt lõi (${coreChallenges.length})`, `Core (${coreChallenges.length})`) },
                      { id: 'deep' as const, label: t(`Luyện sâu (${deepChallenges.length})`, `Deep (${deepChallenges.length})`) },
                      { id: 'all' as const, label: t(`Tất cả (${allChallenges.length})`, `All (${allChallenges.length})`) },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTierFilter(opt.id);
                        setChallengeIdx(0);
                        setCheckState('idle');
                      }}
                      className={`px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap shrink-0 tabular-nums ${
                        effectiveTier === opt.id
                          ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                          : 'text-on-surface-variant hover:text-on-surface border-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="text-xs font-mono text-outline">
              {t('Bối cảnh:', 'Venue:')}{' '}
              {uiLocale === 'vi' ? challenge.venueVi || challenge.venue : challenge.venue}
              {challenge.tier === 'deep' ? ` · ${t('Luyện sâu', 'Deep')}` : ''}
            </span>
          </div>

          {/* Main 12-Column Interactive Studio */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols */}
            <div className="lg:col-span-8 space-y-5">
              {/* Prompt & Slots Card */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-widest text-primary font-semibold">
                      {uiLocale === 'vi'
                        ? challenge.categoryVi || challenge.category
                        : challenge.category}
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-on-surface mt-1">
                      {uiLocale === 'vi'
                        ? challenge.promptTitleVi || challenge.promptTitle
                        : challenge.promptTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                      {uiLocale === 'vi'
                        ? challenge.promptDescVi || challenge.promptDesc
                        : challenge.promptDesc}
                    </p>
                  </div>
                  {(challenge.tier ?? 'core') === 'core' && (
                    <button
                      type="button"
                      onClick={() =>
                        toggleCoreItemCompleted(activeLessonNumber, 'challenge', challenge.id)
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        effectiveDrillAnswers[`__ch_${challenge.id}`] === 1
                          ? 'bg-tertiary-fixed/40 border-tertiary/40 text-tertiary'
                          : 'bg-surface-container-low border-on-surface/15 text-on-surface hover:border-primary/40'
                      }`}
                    >
                      {effectiveDrillAnswers[`__ch_${challenge.id}`] === 1 ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {effectiveDrillAnswers[`__ch_${challenge.id}`] === 1
                          ? t('Đã xong', 'Done')
                          : t('Đánh dấu đã làm', 'Mark Done')}
                      </span>
                    </button>
                  )}
                </div>

                {/* Syntactic Assembly Track */}
                <div className="p-4 sm:p-5 rounded-md bg-surface-container-low border border-on-surface/10 space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-outline">
                    <span>{t('Thanh lắp ghép cú pháp', 'Syntactic Assembly Track')}</span>
                    <span>
                      {t('Bấm thẻ từ bên dưới để điền (tự động lưu)', 'Click tiles below to populate slots (auto-saved)')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {challenge.slots.map((slot, idx) => {
                      const tile = placedTiles[idx];
                      const isExpected = tile && tile.word === slot.expectedWord;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => tile && handleRemoveSlot(idx)}
                          className={`min-h-[76px] p-2.5 rounded-md border text-center flex flex-col items-center justify-center transition-all cursor-pointer ${
                            tile
                              ? checkState === 'correct'
                                ? 'bg-tertiary-fixed/35 border-tertiary text-on-surface'
                                : checkState === 'incorrect' && !isExpected
                                  ? 'bg-error-container/50 border-error text-on-error-container'
                                  : 'bg-surface-container-lowest border-primary/60 text-on-surface'
                              : 'bg-surface/70 border-dashed border-outline-variant text-outline'
                          }`}
                        >
                          <span className="text-[9.5px] font-mono uppercase tracking-wider text-outline mb-1">
                            {uiLocale === 'vi'
                              ? slot.roleVi || localizePos(slot.role, uiLocale)
                              : slot.role}
                          </span>
                          {tile ? (
                            <>
                              <span className="font-serif text-lg font-bold leading-tight">
                                {tile.word}
                              </span>
                              <span className="text-[10px] text-outline mt-0.5">
                                {tile.kana}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-mono opacity-60">
                              {t('[ trống ]', '[ empty ]')}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Word Bank */}
                  <div className="pt-3 border-t border-on-surface/10">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-2">
                      {t('Kho mảnh ghép Từ vựng & Trợ từ', 'Lexical & Particle Tile Bank')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {challenge.tiles.map((tile) => {
                        const isUsed = placedTiles.some((p) => p?.id === tile.id);
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            onClick={() => handleTileClick(tile)}
                            className={`px-3 py-2 rounded-md border text-left transition-all cursor-pointer ${
                              isUsed
                                ? 'bg-surface-container border-on-surface/10 opacity-45'
                                : tile.accent === 'primary'
                                  ? 'bg-primary-fixed/30 border-primary/35 hover:bg-primary-fixed/60'
                                  : tile.accent === 'secondary'
                                    ? 'bg-secondary-fixed/35 border-secondary/35 hover:bg-secondary-fixed/60'
                                    : 'bg-surface-container-lowest border-on-surface/12 hover:border-primary/40'
                            }`}
                          >
                            <div className="font-serif text-sm font-bold text-on-surface">
                              {tile.word}
                            </div>
                            <div className="text-[10px] text-outline">
                              {tile.kana} ·{' '}
                              {uiLocale === 'vi'
                                ? tile.roleVi || localizePos(tile.role, uiLocale)
                                : tile.role}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Action Bar & Result Banner */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/10 hover:bg-surface-container text-xs font-semibold text-on-surface-variant cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('Làm lại', 'Reset')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAutoAssemble}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/10 hover:bg-surface-container text-xs font-semibold text-secondary cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t('Xem đáp án', 'Reveal Solution')}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheck}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t('Kiểm tra & Đọc mẫu', 'Check & Synthesize')}</span>
                  </button>
                </div>

                {checkState !== 'idle' && (
                  <div
                    className={`p-4 rounded-md border text-xs space-y-1 ${
                      checkState === 'correct'
                        ? 'bg-tertiary-fixed/30 border-tertiary/35 text-on-surface'
                        : 'bg-error-container/40 border-error/35 text-on-error-container'
                    }`}
                  >
                    <div className="font-bold">
                      {checkState === 'correct'
                        ? t(
                            '✓ Chính xác: Trật tự cú pháp và sắc thái lịch sự chuẩn',
                            '✓ Verified: Syntactic Alignment & Politeness Register Match'
                          )
                        : t(
                            '✕ Sai trợ từ hoặc trật tự — Hãy xem lại các ô màu đỏ',
                            '✕ Particle or Tense Mismatch — Inspect red slots above'
                          )}
                    </div>
                    <div className="font-serif text-base font-bold text-on-surface">
                      {challenge.fullJapanese}
                    </div>
                    <div className="text-on-surface-variant">
                      {uiLocale === 'vi'
                        ? challenge.literalTranslationVi || challenge.literalTranslation
                        : challenge.literalTranslation}
                    </div>
                  </div>
                )}
              </div>

              {/* Acoustic Shadowing Pitch Trace */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-on-surface">
                      {t('Nhại âm & Đường cao độ Pitch', 'Acoustic Shadowing & Pitch Contour')}
                    </h3>
                    <p className="text-xs text-outline">
                      {t(
                        'Nghe nhịp mora bản xứ và đọc đuổi theo ở tốc độ chuẩn hoặc chậm',
                        'Listen to native mora rhythm and shadow aloud at normal or slow cadence'
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {[0.8, 1.0].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setShadowSpeed(rate)}
                        className={`px-2.5 py-1 rounded-sm text-xs font-mono font-semibold cursor-pointer tabular-nums border ${
                          shadowSpeed === rate
                            ? 'bg-secondary text-on-secondary border-secondary'
                            : 'bg-surface-container-low text-on-surface-variant border-on-surface/10'
                        }`}
                      >
                        {rate.toFixed(1)}×
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => speakJapanese(challenge.fullJapanese, shadowSpeed)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t('Nghe mẫu', 'Play Native')}</span>
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-md bg-surface-container-low border border-on-surface/10">
                  <svg viewBox="0 0 600 90" className="w-full h-20">
                    <line x1="20" y1="62" x2="580" y2="62" stroke="#e3beb9" strokeDasharray="4 4" />
                    <path
                      d="M 30 62 L 105 26 L 210 26 L 285 52 L 385 26 L 470 26 L 560 66"
                      fill="none"
                      stroke="#ae1d14"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {[30, 105, 210, 285, 385, 470, 560].map((cx, i) => {
                      const cy = [62, 26, 26, 52, 26, 26, 66][i];
                      return <circle key={cx} cx={cx} cy={cy} r="5" fill="#ae1d14" />;
                    })}
                  </svg>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-xs font-serif text-on-surface-variant">
                    {challenge.pitchMoras.map((m, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-on-surface/10"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Lesson Practice Drills */}
              {pack && visibleDrills.length > 0 && (
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-secondary font-bold">
                        {t(`Kiểm tra Bài ${meta.lessonNumber}`, `Lesson ${meta.lessonNumber} Checkpoint`)} · 練習問題
                      </span>
                      <h3 className="font-serif text-lg font-bold text-on-surface mt-0.5 tabular-nums">
                        {t(
                          `Bài tập trắc nghiệm Ngữ pháp & Trợ từ (${visibleDrills.length})`,
                          `Quick Grammar & Particle Drills (${visibleDrills.length})`
                        )}
                      </h3>
                    </div>

                    {hasDeepExercises && (
                      <div
                        role="group"
                        aria-label={t('Chọn cấp độ luyện tập', 'Select exercise tier')}
                        className="inline-flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10"
                      >
                        {(
                          [
                            { id: 'core' as const, label: t(`Cốt lõi (${coreDrills.length})`, `Core (${coreDrills.length})`) },
                            { id: 'deep' as const, label: t(`Luyện sâu (${deepDrills.length})`, `Deep (${deepDrills.length})`) },
                            { id: 'all' as const, label: t(`Tất cả (${allDrills.length})`, `All (${allDrills.length})`) },
                          ]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setTierFilter(opt.id);
                              setChallengeIdx(0);
                              setCheckState('idle');
                            }}
                            className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap shrink-0 tabular-nums ${
                              effectiveTier === opt.id
                                ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                                : 'text-on-surface-variant hover:text-on-surface border-transparent'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    {visibleDrills.map((q, qi) => {
                      const picked = effectiveDrillAnswers[q.id];
                      const answered = typeof picked === 'number';
                      const isRight = picked === q.correctIdx;

                      const isCoreDrill = (q.tier ?? 'core') === 'core';
                      const isDrillChecked = completedDrillIds.has(q.id) || (answered && isRight);

                      return (
                        <div
                          key={q.id}
                          className="p-4 rounded-md bg-surface-container-low border border-on-surface/10 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-mono text-outline tabular-nums">
                              {t(`Câu ${qi + 1} / ${visibleDrills.length}`, `Drill ${qi + 1} of ${visibleDrills.length}`)}
                              {q.tier === 'deep' ? ` · ${t('Luyện sâu', 'Deep')}` : ''}
                              {q.skillTag
                                ? ` · ${uiLocale === 'vi' ? q.skillTagVi || q.skillTag : q.skillTag}`
                                : ''}
                            </div>
                            {isCoreDrill && (
                              <button
                                type="button"
                                onClick={() =>
                                  toggleCoreItemCompleted(activeLessonNumber, 'drill', q.id)
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                  isDrillChecked
                                    ? 'bg-tertiary-fixed/40 border-tertiary/40 text-tertiary'
                                    : 'bg-surface-container-lowest border-on-surface/12 text-outline hover:text-on-surface hover:border-primary/40'
                                }`}
                              >
                                {isDrillChecked ? (
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                ) : (
                                  <Circle className="w-3 h-3 shrink-0" />
                                )}
                                <span>
                                  {isDrillChecked
                                    ? t('Đã xong', 'Done')
                                    : t('Đánh dấu đã làm', 'Mark Done')}
                                </span>
                              </button>
                            )}
                          </div>
                          <div className="font-serif text-base font-bold text-on-surface">
                            {q.prompt}
                          </div>
                          <div className="text-xs text-on-surface-variant">
                            {uiLocale === 'vi' ? q.vi || q.en : q.en}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {q.options.map((opt, oi) => {
                              const isPicked = picked === oi;
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  onClick={() => {
                                    setDrillAnswers((prev) => ({ ...prev, [q.id]: oi }));
                                    const drillCorrectKeys: Record<string, number> = {};
                                    const coreDrillList =
                                      coreDrills.length > 0 ? coreDrills : allDrills;
                                    for (const item of coreDrillList) {
                                      drillCorrectKeys[item.id] = item.correctIdx;
                                    }
                                    recordLessonSkillProgress(activeLessonNumber, {
                                      drillAnswers: { [q.id]: oi },
                                      drillCorrectKeys,
                                      drillsTotal: coreDrillList.length,
                                      coreChallengeIds: (coreChallenges.length > 0
                                        ? coreChallenges
                                        : allChallenges
                                      ).map((c) => c.id),
                                      challengesTotal:
                                        coreChallenges.length || allChallenges.length,
                                    });
                                    if (oi !== q.correctIdx) {
                                      const correctOptionEn = q.options[q.correctIdx] ?? '';
                                      const correctOptionVi =
                                        q.optionsVi?.[q.correctIdx] ??
                                        stripOptionEnglishGloss(correctOptionEn);
                                      recordSkillMistake({
                                        key: `lesson-${activeLessonNumber}-drill-${q.id}`,
                                        front: q.prompt,
                                        reading: uiLocale === 'vi' ? correctOptionVi : correctOptionEn,
                                        meaning: uiLocale === 'vi' ? q.vi || q.en : q.en,
                                        lesson: activeLessonNumber,
                                        jlpt: meta.jlpt,
                                        kind: 'grammar',
                                        context:
                                          uiLocale === 'vi'
                                            ? q.explanationVi || q.explanation
                                            : q.explanation,
                                      });
                                    }
                                  }}
                                  className={`p-2.5 rounded-md border text-left text-xs font-serif font-semibold cursor-pointer transition-colors ${
                                    isPicked
                                      ? oi === q.correctIdx
                                        ? 'bg-tertiary-fixed/45 border-tertiary text-tertiary'
                                        : 'bg-error-container/50 border-error text-on-error-container'
                                      : 'bg-surface-container-lowest border-on-surface/10 hover:border-primary/40'
                                  }`}
                                >
                                  {uiLocale === 'vi'
                                    ? q.optionsVi?.[oi] ?? stripOptionEnglishGloss(opt)
                                    : opt}
                                </button>
                              );
                            })}
                          </div>
                          {answered && (
                            <div
                              className={`p-3 rounded-sm text-xs flex items-start gap-2 ${
                                isRight
                                  ? 'bg-tertiary-fixed/35 text-on-surface'
                                  : 'bg-error-container/40 text-on-error-container'
                              }`}
                            >
                              {isRight ? (
                                <CheckCircle2 className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                              ) : (
                                <XCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                              )}
                              <span>
                                {uiLocale === 'vi' ? q.explanationVi || q.explanation : q.explanation}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right 4 Cols */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 overflow-hidden">
                <div className="relative h-40 w-full bg-surface-container">
                  <Image
                    src="/images/tokyo_university_seminar.jpg"
                    alt="Tokyo Academic Seminar"
                    fill
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-secondary font-semibold">
                    {uiLocale === 'vi' ? meta.topicTagVi || meta.topicTag : meta.topicTag}
                  </span>
                  <h3 className="font-serif text-lg font-bold text-on-surface">
                    {uiLocale === 'vi' ? meta.titleVi : meta.titleEn}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {meta.grammarSummary.map((g, i) => (
                      <span
                        key={i}
                        className="text-[11px] font-serif px-2 py-0.5 rounded-xs bg-surface-container-low border border-on-surface/10 text-on-surface"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {pack && pack.grammar[0] && (
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-5 space-y-3">
                  <h3 className="font-serif text-base font-bold text-on-surface">
                    {t('Mẫu câu trọng tâm', 'Key Pattern Highlight')}
                  </h3>
                  <div className="p-3 rounded-md bg-primary-fixed/20 border border-primary/20 text-xs space-y-1">
                    <div className="font-semibold text-primary">
                      {pack.grammar[0].patternFormula}
                    </div>
                    <p className="text-on-surface-variant leading-relaxed">
                      {uiLocale === 'vi' ? pack.grammar[0].summaryVi : pack.grammar[0].summaryEn}
                    </p>
                  </div>
                  <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-on-surface-variant">
                    <strong className="text-on-surface">{t('Mẹo nhớ:', 'Mnemonic:')}</strong>{' '}
                    {uiLocale === 'vi'
                      ? pack.grammar[0].mnemonicVi || pack.grammar[0].mnemonic
                      : pack.grammar[0].mnemonic}
                  </div>
                </div>
              )}

              {/* 4-Pillar Mastery Gate Card */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-on-surface">
                    <Award
                      className={`w-4 h-4 ${
                        mastery.mastered ? 'text-tertiary' : 'text-primary'
                      }`}
                    />
                    <span>{t('Ngưỡng Đạt chuẩn (≥70%)', 'Mastery Gate (≥70%)')}</span>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold tabular-nums ${
                      mastery.mastered ? 'text-tertiary' : 'text-primary'
                    }`}
                  >
                    {mastery.mastered ? t('習得済み Đạt chuẩn', '習得済み Mastered') : `${mastery.overallScore}%`}
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      mastery.mastered ? 'bg-tertiary' : 'bg-primary'
                    }`}
                    style={{ width: `${mastery.overallScore}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                  <div className="p-2 rounded-sm bg-surface-container-low flex justify-between">
                    <span className="text-outline">{t('Bài tập', 'Drills')}</span>
                    <span className="font-bold text-on-surface">{mastery.drillsPct}%</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRoute('grammar-studio')}
                    className="p-2 rounded-sm bg-surface-container-low hover:bg-surface-container flex justify-between cursor-pointer"
                  >
                    <span className="text-outline">{t('Ngữ pháp', 'Grammar')}</span>
                    <span className="font-bold text-on-surface">{mastery.grammarPct}%</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoute('listening-and-shadowing')}
                    className="p-2 rounded-sm bg-surface-container-low hover:bg-surface-container flex justify-between cursor-pointer"
                  >
                    <span className="text-outline">{t('Nghe', 'Listening')}</span>
                    <span className="font-bold text-on-surface">{mastery.listeningPct}%</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoute('reading-and-library')}
                    className="p-2 rounded-sm bg-surface-container-low hover:bg-surface-container flex justify-between cursor-pointer"
                  >
                    <span className="text-outline">{t('Đọc hiểu', 'Reading')}</span>
                    <span className="font-bold text-on-surface">{mastery.readingPct}%</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRoute('ai-sensei-tutor')}
                className="w-full py-2.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {t(
                    `Thực hành Bài ${meta.lessonNumber} với AI Sensei`,
                    `Practice Lesson ${meta.lessonNumber} with AI Sensei`
                  )}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </aside>
          </div>
          <GuidedNextStepBar currentRoute="lesson" />
            </>
          )}
        </>
      )}
    </div>
  );
}
