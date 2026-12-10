'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Play,
  Lock,
  Sparkles,
  BookOpen,
  Award,
  ArrowRight,
  Layers,
  Headphones,
  FileText,
  Search,
  Grid2x2,
  GitBranch,
  Library,
  Mic,
  PenLine,
  Compass,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { LEARNING_LEVELS, N5_UNITS } from '@/lib/koto-data';
import { MINNA_LESSONS_META, MINNA_UNITS_META, getLessonMeta } from '@/lib/minna-index';
import {
  computeKanaLesson00Metrics,
  computeLessonCoreProgress,
  createEmptyLessonStat,
} from '@/lib/koto-srs';
import {
  LESSON_FLOW_MODULES,
  LESSON_STAGE_META,
  LessonModuleRoute,
  resolveLesson7PillarSummary,
  resolveNextRecommendedStep,
} from '@/lib/study-flow';

export function LearningPathView() {
  const {
    activeJlpt,
    setActiveJlpt,
    activeLessonNumber,
    setActiveLessonNumber,
    openMinnaLesson,
    completedLessons,
    lessonStats,
    lessonCoreTotalsMap,
    srsCards,
    writingSubmissions,
    dueCount,
    toggleLessonComplete,
    setRoute,
    setKanaDrawerOpen,
    studyGoal,
    placementProfile,
    setPlacementModalOpen,
    showToast,
    uiLocale,
    t,
  } = useKoto();

  const [selectedUnit, setSelectedUnit] = useState<'ALL' | number>('ALL');
  const [search, setSearch] = useState('');

  const completedN5Count = useMemo(
    () => completedLessons.filter((n) => n >= 1 && n <= 25).length,
    [completedLessons]
  );
  const masteredN5Count = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, s]) => {
        const num = Number(k);
        return num >= 1 && num <= 25 && s.mastered;
      }).length,
    [lessonStats]
  );
  const completedN4Count = useMemo(
    () => completedLessons.filter((n) => n >= 26 && n <= 50).length,
    [completedLessons]
  );
  const completedN3Count = useMemo(
    () => completedLessons.filter((n) => n >= 51 && n <= 74).length,
    [completedLessons]
  );
  const completedN2Count = useMemo(
    () => completedLessons.filter((n) => n >= 75 && n <= 90).length,
    [completedLessons]
  );
  const completedN1Count = useMemo(
    () => completedLessons.filter((n) => n >= 91 && n <= 102).length,
    [completedLessons]
  );
  const masteredN4Count = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, s]) => {
        const num = Number(k);
        return num >= 26 && num <= 50 && s.mastered;
      }).length,
    [lessonStats]
  );
  const masteredN3Count = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, s]) => {
        const num = Number(k);
        return num >= 51 && num <= 74 && s.mastered;
      }).length,
    [lessonStats]
  );
  const masteredN2Count = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, s]) => {
        const num = Number(k);
        return num >= 75 && num <= 90 && s.mastered;
      }).length,
    [lessonStats]
  );
  const masteredN1Count = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, s]) => {
        const num = Number(k);
        return num >= 91 && num <= 102 && s.mastered;
      }).length,
    [lessonStats]
  );
  const n5ProgressPct = Math.round((completedN5Count / 25) * 100);
  const n4ProgressPct = Math.round((completedN4Count / 25) * 100);
  const n3ProgressPct = Math.round((completedN3Count / 24) * 100);
  const n2ProgressPct = Math.round((completedN2Count / 16) * 100);
  const n1ProgressPct = Math.round((completedN1Count / 12) * 100);

  const kana00Metrics = useMemo(() => {
    const raw = computeKanaLesson00Metrics(lessonStats['0']);
    const kanaSrsCount = srsCards.filter(
      (c) => c.lesson === 0 && c.kind === 'custom'
    ).length;
    return {
      ...raw,
      queuedCount: Math.max(raw.queuedCount, kanaSrsCount),
    };
  }, [lessonStats, srsCards]);

  const selectedLevel =
    LEARNING_LEVELS.find((l) => l.id === activeJlpt) ?? LEARNING_LEVELS[0];

  const isMinnaTrack =
    activeJlpt === 'N5' ||
    activeJlpt === 'N4' ||
    activeJlpt === 'N3' ||
    activeJlpt === 'N2' ||
    activeJlpt === 'N1';

  const unitsForLevel = useMemo(() => {
    if (!isMinnaTrack) return [];
    const q = search.trim().toLowerCase();
    return MINNA_UNITS_META.filter((u) => u.jlpt === activeJlpt)
      .filter((u) => selectedUnit === 'ALL' || u.unitNumber === selectedUnit)
      .map((unit) => {
        const lessons = MINNA_LESSONS_META.filter(
          (l) => l.unitNumber === unit.unitNumber
        ).filter((l) => {
          if (!q) return true;
          return (
            l.titleJp.toLowerCase().includes(q) ||
            l.titleEn.toLowerCase().includes(q) ||
            l.titleVi.toLowerCase().includes(q) ||
            l.topicTag.toLowerCase().includes(q) ||
            (l.topicTagVi?.toLowerCase().includes(q) ?? false) ||
            l.grammarSummary.some((g) => g.toLowerCase().includes(q)) ||
            String(l.lessonNumber).includes(q)
          );
        });
        return { unit, lessons };
      })
      .filter((group) => group.lessons.length > 0);
  }, [isMinnaTrack, activeJlpt, selectedUnit, search]);

  const activeMeta = getLessonMeta(activeLessonNumber);

  const activeLessonSummary = useMemo(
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

  const nextRecommended = useMemo(
    () =>
      resolveNextRecommendedStep({
        summary: activeLessonSummary,
        dueCount,
        uiLocale,
        studyGoal,
      }),
    [activeLessonSummary, dueCount, uiLocale, studyGoal]
  );

  const LEVEL_TITLE_VI: Record<string, string> = {
    N5: 'Sơ cấp Nền tảng',
    N4: 'Sơ trung cấp',
    N3: 'Trung cấp',
    N2: 'Trung cao cấp',
    N1: 'Thượng cấp',
  };

  return (
    <div className="space-y-8">
      {/* Level Horizon Switcher */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
              {t('Minna, Chūkyū & Mastery · Giáo trình 102 bài', 'Minna, Chūkyū & Mastery · 102-Lesson Curriculum')}
            </div>
            <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
              {t('Lộ trình Chinh phục Tiếng Nhật', 'Structured Mastery Path')}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-outline font-mono tabular-nums">
              {t('N5 (B01–25) · N4 (B26–50) · N3 (B51–74) · N2 (B75–90) · N1 (B91–102)', 'N5 (L01–25) · N4 (L26–50) · N3 (L51–74) · N2 (L75–90) · N1 (L91–102)')}
            </span>
            <button
              type="button"
              onClick={() => setPlacementModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>
                {placementProfile
                  ? t(
                      `Định vị lại (${placementProfile.level} · B${String(placementProfile.recommendedLesson).padStart(2, '0')})`,
                      `Retake Placement (${placementProfile.level} · L${String(placementProfile.recommendedLesson).padStart(2, '0')})`
                    )
                  : t('Kiểm tra đầu vào 5p', '5-Min Placement Check')}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {LEARNING_LEVELS.map((lvl) => {
            const isSelected = activeJlpt === lvl.id;
            const progressVal =
              lvl.id === 'N5'
                ? n5ProgressPct
                : lvl.id === 'N4'
                  ? n4ProgressPct
                  : lvl.id === 'N3'
                    ? n3ProgressPct
                    : lvl.id === 'N2'
                      ? n2ProgressPct
                      : n1ProgressPct;
            const modulesDoneText =
              lvl.id === 'N5'
                ? `${completedN5Count} / 25 ${t('Bài', 'Lessons')}`
                : lvl.id === 'N4'
                  ? `${completedN4Count} / 25 ${t('Bài N4', 'N4 Lessons')}`
                  : lvl.id === 'N3'
                    ? `${completedN3Count} / 24 ${t('Bài N3', 'N3 Lessons')}`
                    : lvl.id === 'N2'
                      ? `${completedN2Count} / 16 ${t('Bài N2', 'N2 Lessons')}`
                      : `${completedN1Count} / 12 ${t('Bài N1', 'N1 Lessons')}`;
            const remainingText =
              lvl.id === 'N5'
                ? `${masteredN5Count} ${t('đạt chuẩn (≥70%)', 'mastered (≥70%)')}`
                : lvl.id === 'N4'
                  ? `${masteredN4Count} ${t('đạt chuẩn · L26–50 Mở', 'mastered · L26–50 Live')}`
                  : lvl.id === 'N3'
                    ? `${masteredN3Count} ${t('đạt chuẩn · L51–74 Mở', 'mastered · L51–74 Live')}`
                    : lvl.id === 'N2'
                      ? `${masteredN2Count} ${t('đạt chuẩn · L75–90 Mở', 'mastered · L75–90 Live')}`
                      : `${masteredN1Count} ${t('đạt chuẩn · L91–102 Mở', 'mastered · L91–102 Live')}`;

            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  setActiveJlpt(lvl.id);
                  setSelectedUnit('ALL');
                }}
                className={`text-left p-4 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-surface-container-lowest border-primary'
                    : (lvl.status as string) === 'locked'
                      ? 'bg-surface-container-low/70 border-outline-variant/20 opacity-80 hover:opacity-100'
                      : 'bg-surface-container-lowest border-on-surface/10 hover:border-secondary/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`font-serif text-lg font-bold ${
                      isSelected ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    {lvl.id} · {lvl.kanjiNum}
                  </span>
                  {(lvl.status as string) === 'locked' ? (
                    <Lock className="w-3.5 h-3.5 text-outline" />
                  ) : (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-xs bg-primary-fixed text-primary tabular-nums">
                      {progressVal}%
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-on-surface">
                  {uiLocale === 'vi' ? LEVEL_TITLE_VI[lvl.id] || lvl.title : lvl.title}
                </div>
                <div className="text-[11px] font-serif text-outline">{lvl.jpSub}</div>
                <div className="mt-3 w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isSelected ? 'bg-primary' : 'bg-secondary'
                    }`}
                    style={{ width: `${progressVal}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[10px] font-mono text-outline tabular-nums">
                  {modulesDoneText} · {remainingText}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Level Overview Banner & Stats */}
      <section className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-primary font-semibold">
              <span>{t(`TỔNG QUAN GIÁO TRÌNH ${selectedLevel.id}`, `${selectedLevel.id} CURRICULUM OVERVIEW`)}</span>
              <span>·</span>
              <span>
                {activeJlpt === 'N5'
                  ? t('Minna no Nihongo I (Bài 01–25)', 'Minna no Nihongo I (L01–25)')
                  : activeJlpt === 'N4'
                    ? t('Minna no Nihongo II (Bài 26–50)', 'Minna no Nihongo II (L26–50)')
                    : activeJlpt === 'N3'
                      ? t('Minna no Nihongo Chūkyū I & II (Bài 51–74)', 'Minna no Nihongo Chūkyū I & II (L51–74)')
                      : activeJlpt === 'N2'
                        ? t('Thượng trung cấp JLPT N2 (Bài 75–90)', 'JLPT N2 Jōkyū (L75–90)')
                        : t('Thượng cấp JLPT N1 (Bài 91–102)', 'JLPT N1 Mastery (L91–102)')}
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-on-surface">
              JLPT {selectedLevel.id}:{' '}
              {uiLocale === 'vi'
                ? `Cấu trúc ${LEVEL_TITLE_VI[selectedLevel.id] || selectedLevel.title}`
                : `${selectedLevel.title} Architecture`}
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {activeJlpt === 'N5'
                ? t(
                    'Bao phủ đầy đủ 7 kỹ năng qua toàn bộ 25 bài Minna no Nihongo I: từ vựng, ngữ pháp đối chiếu, 150 KanjiVG, nghe & shadowing, đọc hiểu, nói và viết câu.',
                    'Full 7-skill coverage across all 25 lessons of Minna no Nihongo I: vocabulary, contrastive grammar, kanji, listening & shadowing, graded reading, speaking, and writing.'
                  )
                : activeJlpt === 'N4'
                  ? t(
                      'Trọn bộ 25 bài N4 (Unit 6–10 · Bài 26–50) của Minna no Nihongo II đã mở đầy đủ 7 kỹ năng về thể khả năng, ý định, bị động, sai khiến và kính ngữ.',
                      'All 25 N4 lessons (Units 6–10 · L26–50) for Minna no Nihongo II are live across 7 skills covering potential, volitional, passive, causative, and keigo registers.'
                    )
                  : activeJlpt === 'N3'
                    ? t(
                        'Trọn bộ 24 bài N3 Trung cấp (Unit 11–15 · Bài 51–74) của Minna no Nihongo Chūkyū I & II đã mở đầy đủ 7 kỹ năng kèm 144 KanjiVG, bài đọc hiểu, viết câu và luyện chia thể.',
                        'All 24 N3 Chūkyū lessons (Units 11–15 · L51–74) are live across all 7 skills with 144 KanjiVG characters, graded reading, writing prompts, and Dojo drills.'
                      )
                    : activeJlpt === 'N2'
                      ? t(
                          'Trọn bộ 16 bài N2 Thượng trung cấp (Unit 16–19 · Bài 75–90) đã mở khóa đầy đủ 288 từ vựng sắc thái/văn phong, 96 KanjiVG chuẩn nét, ngữ pháp báo chí & công sở và bài đọc chuyên sâu.',
                          'All 16 JLPT N2 lessons (Units 16–19 · L75–90) are live with 288 register-tagged words, 96 KanjiVG glyphs, workplace/editorial grammar, and multi-paragraph readings.'
                        )
                      : t(
                          'Trọn bộ 12 bài N1 Cao cấp (Unit 20–22 · Bài 91–102) đã mở khóa đầy đủ 216 từ vựng học thuật/chuyên ngành, 72 KanjiVG cấp cao, ngữ pháp nghị luận & kính ngữ đỉnh cao.',
                          'All 12 JLPT N1 Mastery lessons (Units 20–22 · L91–102) are live with 216 academic/literary words, 72 advanced KanjiVG glyphs, editorial discourse patterns, and full comprehension checks.'
                        )}
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-5 gap-2 text-center">
            {[
              {
                label: t('Chương', 'Units'),
                val: activeJlpt === 'N2' ? '4' : activeJlpt === 'N1' ? '3' : '5',
              },
              {
                label: t('Bài học', 'Lessons'),
                val:
                  activeJlpt === 'N1'
                    ? '12'
                    : activeJlpt === 'N2'
                      ? '16'
                      : activeJlpt === 'N3'
                        ? '24'
                        : '25',
              },
              { label: t('Từ vựng', 'Vocab'), val: selectedLevel.vocabCount },
              { label: 'Kanji', val: selectedLevel.kanjiCount },
              { label: t('Mẫu câu', 'Patterns'), val: selectedLevel.patternsCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-2.5 rounded-md bg-surface-container-low border border-outline-variant/15"
              >
                <div className="font-mono text-base font-bold text-on-surface tabular-nums">
                  {stat.val}
                </div>
                <div className="text-[10px] text-outline uppercase mt-0.5">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Unit Filter Tabs + Search */}
      {isMinnaTrack && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedUnit('ALL')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                selectedUnit === 'ALL'
                  ? 'bg-primary text-on-primary border-primary font-semibold'
                  : 'bg-surface-container-low text-on-surface-variant border-on-surface/10 hover:bg-surface-container'
              }`}
            >
              {activeJlpt === 'N1'
                ? t('Tất cả 12 bài', 'All 12 Lessons')
                : activeJlpt === 'N2'
                  ? t('Tất cả 16 bài', 'All 16 Lessons')
                  : activeJlpt === 'N3'
                    ? t('Tất cả 24 bài', 'All 24 Lessons')
                    : t('Tất cả 25 bài', 'All 25 Lessons')}
            </button>
            {MINNA_UNITS_META.filter((u) => u.jlpt === activeJlpt).map((u) => (
              <button
                key={u.unitNumber}
                type="button"
                onClick={() => setSelectedUnit(u.unitNumber)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border tabular-nums ${
                  selectedUnit === u.unitNumber
                    ? 'bg-primary text-on-primary border-primary font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant border-on-surface/10 hover:bg-surface-container'
                }`}
              >
                {`${t('Chương', 'Unit')} ${String(u.unitNumber).padStart(2, '0')} (${t('B', 'L')}${u.lessonRange[0]}–${u.lessonRange[1]})`}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Tìm bài học, ngữ pháp, chủ đề...', 'Search lesson, grammar, or topic...')}
              className="w-full pl-8 pr-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs outline-none focus:border-primary"
            />
          </div>
        </div>
      )}

      {/* Main Content + Curriculum Blueprint Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {isMinnaTrack ? (
            <>
              {activeJlpt === 'N4' && (
                <div className="p-4 rounded-lg bg-secondary-fixed/25 border border-secondary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono font-bold text-secondary uppercase">
                      {t('Trọn bộ N4 Minna II · Bài 26–50 (Đã mở 100%)', 'Complete N4 Minna II · Lessons 26–50 (100% Live)')}
                    </div>
                    <p className="text-xs text-on-surface mt-1 leading-relaxed">
                      {t(
                        'Toàn bộ 25 bài N4 (Unit 6–10 · Bài 26–50) đã hoạt động đầy đủ 6 kỹ năng kèm KanjiVG và phòng luyện chia thể.',
                        'All 25 N4 lessons (Units 6–10 · L26–50) are fully active across all 6 skills with KanjiVG strokes and Conjugation Dojo.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveJlpt('N3');
                      setSelectedUnit('ALL');
                    }}
                    className="px-3.5 py-2 rounded-md bg-tertiary text-on-tertiary text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    {t('Mở tiếp N3 (Bài 51–74)', 'Explore N3 (L51–74)')}
                  </button>
                </div>
              )}

              {activeJlpt === 'N3' && (
                <div className="p-4 rounded-lg bg-tertiary-fixed/25 border border-tertiary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono font-bold text-tertiary uppercase">
                      {t('Trọn bộ N3 Minna Chūkyū · Bài 51–74 (Đã mở 100%)', 'Complete N3 Minna Chūkyū · Lessons 51–74 (100% Live)')}
                    </div>
                    <p className="text-xs text-on-surface mt-1 leading-relaxed">
                      {t(
                        'Toàn bộ 24 bài Trung cấp N3 (Unit 11–15 · Bài 51–74) đã mở khóa đầy đủ Từ vựng, Ngữ pháp, 144 KanjiVG, Nghe hiểu, Đọc hiểu, Viết câu và Thi thử N3.',
                        'All 24 N3 Chūkyū lessons (Units 11–15 · L51–74) are unlocked across Vocab, Grammar, 144 KanjiVG strokes, Listening, Reading, Writing, and N3 Exams.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveJlpt('N2');
                      setSelectedUnit('ALL');
                    }}
                    className="px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    {t('Mở tiếp N2 (Bài 75–90)', 'Explore N2 (L75–90)')}
                  </button>
                </div>
              )}

              {activeJlpt === 'N2' && (
                <div className="p-4 rounded-lg bg-primary-fixed/25 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono font-bold text-primary uppercase">
                      {t('Trọn bộ N2 Thượng trung cấp · Bài 75–90 (Đã mở 100%)', 'Complete JLPT N2 · Lessons 75–90 (100% Live)')}
                    </div>
                    <p className="text-xs text-on-surface mt-1 leading-relaxed">
                      {t(
                        'Toàn bộ 16 bài N2 (Unit 16–19 · Bài 75–90) đã mở khóa 288 từ vựng có gắn nhãn sắc thái/văn phong, 96 KanjiVG chuẩn nét, ngữ pháp đối chiếu và bài đọc báo chí.',
                        'All 16 N2 lessons (Units 16–19 · L75–90) are live with 288 register-tagged vocabulary entries, 96 KanjiVG glyphs, nuance notes, and advanced readings.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveJlpt('N1');
                      setSelectedUnit('ALL');
                    }}
                    className="px-3.5 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    {t('Mở tiếp N1 (Bài 91–102)', 'Explore N1 (L91–102)')}
                  </button>
                </div>
              )}

              {activeJlpt === 'N1' && (
                <div className="p-4 rounded-lg bg-secondary-fixed/25 border border-secondary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono font-bold text-secondary uppercase">
                      {t('Trọn bộ N1 Thượng cấp Mastery · Bài 91–102 (Đã mở 100%)', 'Complete JLPT N1 Mastery · Lessons 91–102 (100% Live)')}
                    </div>
                    <p className="text-xs text-on-surface mt-1 leading-relaxed">
                      {t(
                        'Toàn bộ 12 bài N1 (Unit 20–22 · Bài 91–102) đã mở khóa 216 từ vựng học thuật, 72 KanjiVG cấp cao, mẫu câu nghị luận/văn viết cổ điển và đề thi thử JLPT N1.',
                        'All 12 N1 lessons (Units 20–22 · L91–102) are unlocked with 216 academic words, 72 advanced KanjiVG strokes, editorial grammar, and full N1 Mock Exams.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveJlpt('N2');
                      setSelectedUnit('ALL');
                    }}
                    className="px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    {t('Xem lại N2 (Bài 75–90)', 'Review N2 (L75–90)')}
                  </button>
                </div>
              )}

              {activeJlpt === 'N5' && selectedUnit === 'ALL' && !search.trim() && (
                <div className="bg-surface-container-lowest rounded-lg border border-primary/25 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="px-2 py-0.5 rounded-xs bg-primary text-on-primary font-semibold tabular-nums">
                          {t('NHẬP MÔN · BÀI 00', 'PRE-N5 · LESSON 00')}
                        </span>
                        <span className="font-jp text-base font-bold text-on-surface">
                          ひらがな・カタカナ
                        </span>
                        {kana00Metrics.mastered && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t('Đã đạt chuẩn', 'Mastered')}
                          </span>
                        )}
                      </div>
                      <h3 className="font-serif text-xl font-bold text-on-surface">
                        {t(
                          'Bài 00: Bảng chữ cái & Phát âm chuẩn (Kana)',
                          'Lesson 00: Kana Alphabet & Pronunciation'
                        )}
                      </h3>
                      <p className="text-xs text-on-surface-variant leading-relaxed max-w-2xl">
                        {t(
                          'Chặng khởi động Pre-N5 không khóa Bài 01: nắm vững 46 âm cơ bản, âm đục/bán đục, âm ghép Yōon, quy tắc trường âm/っ/ん, tập nét KanjiVG, nạp SRS và luyện phản xạ 20 câu.',
                          'Optional Pre-N5 starter before Lesson 01: master Gojūon, Dakuten, Yōon, special phonetic rules, KanjiVG stroke tracing, SM-2 SRS, and a 20-question Kana Quiz.'
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap sm:flex-col items-end justify-between gap-2 shrink-0">
                      <div className="text-right">
                        <div className="text-sm font-mono font-bold text-primary tabular-nums">
                          {kana00Metrics.overallPct}%
                        </div>
                        <div className="text-[11px] text-on-surface-variant font-mono tabular-nums whitespace-nowrap">
                          {t('Nét', 'Traced')}: {kana00Metrics.tracedCount}/{kana00Metrics.tracedTarget} · Quiz: {kana00Metrics.quizPct}%
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setKanaDrawerOpen(true)}
                          className="px-3 py-1.5 rounded-md bg-surface-container-low hover:bg-surface-container border border-on-surface/15 text-xs font-semibold text-on-surface cursor-pointer whitespace-nowrap"
                        >
                          {t('Tra nhanh あ/ア', 'Quick Chart あ/ア')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoute('kana-foundation')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{t('Mở Bài 00', 'Open Lesson 00')}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${kana00Metrics.overallPct}%` }}
                    />
                  </div>
                </div>
              )}

              {unitsForLevel.length === 0 && (
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 text-center text-xs text-outline">
                  {t(
                    'Không có bài học nào khớp bộ lọc. Hãy thử xóa từ khóa tìm kiếm.',
                    'No lessons matched your filter. Try clearing the search box.'
                  )}
                </div>
              )}

              {unitsForLevel.map(({ unit, lessons }) => {
                const unitDone = lessons.filter((l) =>
                  completedLessons.includes(l.lessonNumber)
                ).length;
                const unitMastered = lessons.filter((l) =>
                  Boolean(lessonStats[String(l.lessonNumber)]?.mastered)
                ).length;

                return (
                  <div
                    key={unit.unitNumber}
                    className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-outline-variant/15">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="px-2 py-0.5 rounded-xs bg-primary text-on-primary font-semibold tabular-nums">
                            {t('CHƯƠNG', 'UNIT')} {String(unit.unitNumber).padStart(2, '0')}
                          </span>
                          <span className="font-serif text-base font-bold text-on-surface">
                            {unit.titleJp}
                          </span>
                        </div>
                        <h3 className="font-serif text-xl font-bold text-on-surface mt-1">
                          {uiLocale === 'vi' ? unit.titleVi : unit.titleEn}
                        </h3>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                          {`${unitDone}/${lessons.length} ${t('Xong', 'Done')} · ${unitMastered} ${t('Đạt chuẩn', 'Mastered')}`}
                        </div>
                        <div className="text-[11px] text-outline">
                          {t('Đạt chuẩn = ≥70% trung bình 4 kỹ năng', 'Mastered = ≥70% across 4 pillars')}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {uiLocale === 'vi' ? unit.descriptionVi || unit.description : unit.description}
                    </p>

                    <div className="space-y-3">
                      {lessons.map((lesson) => {
                        const isDone = completedLessons.includes(lesson.lessonNumber);
                        const stat = lessonStats[String(lesson.lessonNumber)];
                        const coreProgress = computeLessonCoreProgress(
                          stat ?? createEmptyLessonStat(),
                          lessonCoreTotalsMap[lesson.lessonNumber]
                        );
                        const isMastered = Boolean(stat?.mastered);
                        const scorePct = stat?.overallScore ?? 0;
                        const isCurrent = activeLessonNumber === lesson.lessonNumber;
                        const isAvailable = lesson.status === 'available';

                        return (
                          <div
                            key={lesson.lessonNumber}
                            className={`p-4 rounded-md border transition-colors space-y-3 ${
                              isCurrent
                                ? 'bg-primary-fixed/20 border-primary/50'
                                : 'bg-surface-container-low border-outline-variant/20'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div className="flex items-start gap-3">
                                {isAvailable ? (
                                  <button
                                    type="button"
                                    onClick={() => toggleLessonComplete(lesson.lessonNumber)}
                                    title={
                                      isDone
                                        ? t('Bài học đã hoàn thành', 'Lesson completed')
                                        : coreProgress.coreCompleted
                                          ? t('Đạt 100% Cốt lõi — Bấm để hoàn thành', '100% Core reached — Mark complete')
                                          : t(
                                              `Đạt ${coreProgress.coreCompletionPct}% Cốt lõi · Cần 100% cả 6 phần Core`,
                                              `${coreProgress.coreCompletionPct}% Core · Need 100% across all 6 Core pillars`
                                            )
                                    }
                                    className="mt-0.5 shrink-0 cursor-pointer"
                                  >
                                    {isDone ? (
                                      <CheckCircle2 className="w-4 h-4 text-tertiary" />
                                    ) : coreProgress.coreCompleted ? (
                                      <Circle className="w-4 h-4 text-primary" />
                                    ) : (
                                      <Lock className="w-4 h-4 text-outline hover:text-primary" />
                                    )}
                                  </button>
                                ) : (
                                  <Lock className="w-4 h-4 text-outline mt-0.5 shrink-0" />
                                )}

                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[11px] font-bold text-primary tabular-nums">
                                      {t('B', 'L')}{String(lesson.lessonNumber).padStart(2, '0')}
                                    </span>
                                    <span className="font-serif text-base font-bold text-on-surface">
                                      {lesson.titleJp}
                                    </span>
                                    <span className="text-xs text-outline">·</span>
                                    <span className="text-xs font-semibold text-on-surface">
                                      {uiLocale === 'vi' ? lesson.titleVi : lesson.titleEn}
                                    </span>
                                    {isAvailable && (
                                      <span
                                        className={`text-[10px] font-mono font-semibold tabular-nums ${
                                          isDone || coreProgress.coreCompleted
                                            ? 'text-tertiary'
                                            : coreProgress.coreCompletionPct > 0
                                              ? 'text-secondary'
                                              : 'text-outline'
                                        }`}
                                      >
                                        · {t('Cốt lõi', 'Core')} {coreProgress.coreCompletionPct}%
                                      </span>
                                    )}
                                    {isAvailable && (isMastered || scorePct > 0) && (
                                      <span
                                        className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-xs border tabular-nums ${
                                          isMastered
                                            ? 'bg-primary-fixed/40 text-primary border-primary/30'
                                            : 'bg-surface-container text-outline border-on-surface/10'
                                        }`}
                                      >
                                        <Award className="w-3 h-3" />
                                        {isMastered
                                          ? `${t('Đạt chuẩn', 'Mastered')} ${scorePct}%`
                                          : `${scorePct}% / 70%`}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-on-surface-variant mt-0.5">
                                    {uiLocale === 'vi' ? lesson.topicTagVi || lesson.topicTag : lesson.topicTag}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                    {lesson.grammarSummary.map((g, gi) => (
                                      <span
                                        key={gi}
                                        className="text-[11px] font-serif px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-on-surface/10 text-on-surface-variant"
                                      >
                                        {g}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                                <button
                                  type="button"
                                  onClick={() => openMinnaLesson(lesson.lessonNumber, 'lesson')}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                    isAvailable
                                      ? 'bg-primary text-on-primary hover:bg-primary-container'
                                      : 'bg-surface-container text-on-surface-variant border border-on-surface/15'
                                  }`}
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>{isAvailable ? t('Mở bài học', 'Open Lesson') : t('Xem trước', 'Preview')}</span>
                                </button>
                              </div>
                            </div>

                            {isAvailable && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-on-surface/8">
                                <span className="text-[10px] font-mono uppercase text-outline mr-1">
                                  {t('Vào nhanh:', '6-Skill Jump:')}
                                </span>
                                {[
                                  { r: 'vocabulary-lab' as const, label: t('Từ vựng', 'Vocab'), icon: BookOpen },
                                  { r: 'grammar-studio' as const, label: t('Ngữ pháp', 'Grammar'), icon: Layers },
                                  { r: 'kanji-studio' as const, label: 'Kanji', icon: Sparkles },
                                  { r: 'listening-and-shadowing' as const, label: t('Nghe', 'Listening'), icon: Headphones },
                                  { r: 'reading-and-library' as const, label: t('Đọc', 'Reading'), icon: FileText },
                                ].map((sk) => {
                                  const Icon = sk.icon;
                                  return (
                                    <button
                                      key={sk.r}
                                      type="button"
                                      onClick={() => openMinnaLesson(lesson.lessonNumber, sk.r)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-surface-container-lowest border border-on-surface/10 hover:border-primary/40 text-[11px] font-medium text-on-surface-variant hover:text-primary cursor-pointer"
                                    >
                                      <Icon className="w-3 h-3" />
                                      <span>{sk.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            <>
              <div className="p-5 rounded-lg bg-secondary-fixed/25 border border-secondary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono font-bold text-secondary uppercase">
                    {t('Chế độ Xem trước', 'Preview Mode')} ·{' '}
                    {uiLocale === 'vi'
                      ? selectedLevel.remainingVi || selectedLevel.remaining
                      : selectedLevel.remaining}
                  </div>
                  <p className="text-sm text-on-surface mt-1">
                    {t(
                      `Bạn đang xem trước lộ trình ${selectedLevel.id}. Hãy làm bài kiểm tra đầu vào hoặc hoàn thành 25 bài N5 trước nhé.`,
                      `You are previewing the ${selectedLevel.id} syllabus roadmap. Take a diagnostic placement check or master N5 Lessons 01–25 first.`
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlacementModalOpen(true)}
                  className="px-4 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {t('Kiểm tra trình độ', 'Placement Check')}
                </button>
              </div>

              {N5_UNITS.map((unit) => (
                <div
                  key={unit.unitNum}
                  className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 sm:p-6 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-bold text-on-surface">
                      {unit.unitNum} · {uiLocale === 'vi' ? unit.titleVi || unit.titleEn : unit.titleEn}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          t(
                            'Hãy chuyển sang N5 hoặc N4 để học các bài Minna đang hoạt động.',
                            'Switch to N5 or N4 to explore active Minna modules.'
                          )
                        )
                      }
                      className="text-xs font-semibold text-primary cursor-pointer"
                    >
                      {t('Tham khảo giáo trình', 'Syllabus Reference')}
                    </button>
                  </div>
                  <p className="text-xs text-outline">
                    {uiLocale === 'vi' ? unit.descriptionVi || unit.description : unit.description}
                  </p>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Sticky Curriculum Blueprint Sidebar */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-on-surface">
                {activeMeta.jlpt === 'N1'
                  ? t('Tiến độ JLPT N1', 'JLPT N1 Progress')
                  : activeMeta.jlpt === 'N2'
                    ? t('Tiến độ JLPT N2', 'JLPT N2 Progress')
                    : activeMeta.jlpt === 'N3'
                      ? t('Tiến độ Minna N3', 'Minna N3 Progress')
                      : activeMeta.jlpt === 'N4'
                        ? t('Tiến độ Minna N4', 'Minna N4 Progress')
                        : t('Tiến độ Minna N5', 'Minna N5 Progress')}
              </h3>
              <Award className="w-4 h-4 text-primary" />
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {t('Bài đang học:', 'Active lesson:')}{' '}
              <strong className="text-on-surface">
                {t('Bài', 'L')}{String(activeMeta.lessonNumber).padStart(2, '0')} · {activeMeta.titleJp}
              </strong>
              .{' '}
              {activeMeta.jlpt === 'N1'
                ? t(
                    'Chặng Thượng cấp N1 gồm 12 bài (91–102) với 216 từ học thuật và 72 chữ KanjiVG.',
                    'The N1 Mastery track spans 12 lessons (91–102) with 216 words and 72 KanjiVG glyphs.'
                  )
                : activeMeta.jlpt === 'N2'
                  ? t(
                      'Chặng Thượng trung cấp N2 gồm 16 bài (75–90) với 288 từ chuyên đề và 96 chữ KanjiVG.',
                      'The N2 Jōkyū track spans 16 lessons (75–90) with 288 words and 96 KanjiVG glyphs.'
                    )
                  : activeMeta.jlpt === 'N3'
                    ? t(
                        'Chặng Trung cấp N3 gồm 24 bài (51–74) với 400 từ vựng và 144 chữ KanjiVG.',
                        'The N3 Chūkyū track spans 24 lessons (51–74) with 400 words and 144 KanjiVG glyphs.'
                      )
                    : activeMeta.jlpt === 'N4'
                      ? t(
                          'Chặng Sơ trung cấp N4 gồm 25 bài (26–50) trước khi bước vào Minna Trung cấp N3.',
                          'The N4 track covers 25 lessons (26–50) bridging into Minna Chūkyū N3.'
                        )
                      : t(
                          'Hoàn thành cả 25 bài N5 để vững nền tảng Minna I trước khi lên N4.',
                          'Complete all 25 N5 lessons to build full Minna I mastery before N4.'
                        )}
            </p>
            <div className="p-3 rounded-md bg-surface-container-low space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-outline">
                  {activeMeta.jlpt === 'N1'
                    ? t('Bài N1 đã hoàn thành', 'N1 Lessons Completed')
                    : activeMeta.jlpt === 'N2'
                      ? t('Bài N2 đã hoàn thành', 'N2 Lessons Completed')
                      : activeMeta.jlpt === 'N3'
                        ? t('Bài N3 đã hoàn thành', 'N3 Lessons Completed')
                        : activeMeta.jlpt === 'N4'
                          ? t('Bài N4 đã hoàn thành', 'N4 Lessons Completed')
                          : t('Bài N5 đã hoàn thành', 'N5 Lessons Completed')}
                </span>
                <span className="font-mono font-bold text-primary tabular-nums">
                  {activeMeta.jlpt === 'N1'
                    ? `${completedN1Count} / 12 (${n1ProgressPct}%)`
                    : activeMeta.jlpt === 'N2'
                      ? `${completedN2Count} / 16 (${n2ProgressPct}%)`
                      : activeMeta.jlpt === 'N3'
                        ? `${completedN3Count} / 24 (${n3ProgressPct}%)`
                        : activeMeta.jlpt === 'N4'
                          ? `${completedN4Count} / 25 (${n4ProgressPct}%)`
                          : `${completedN5Count} / 25 (${n5ProgressPct}%)`}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{
                    width: `${
                      activeMeta.jlpt === 'N1'
                        ? n1ProgressPct
                        : activeMeta.jlpt === 'N2'
                          ? n2ProgressPct
                          : activeMeta.jlpt === 'N3'
                            ? n3ProgressPct
                            : activeMeta.jlpt === 'N4'
                              ? n4ProgressPct
                              : n5ProgressPct
                    }%`,
                  }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => openMinnaLesson(activeLessonNumber, 'lesson')}
              className="w-full py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <span>
                {t(
                  `Học tiếp Bài ${String(activeLessonNumber).padStart(2, '0')}`,
                  `Resume Lesson ${String(activeLessonNumber).padStart(2, '0')}`
                )}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-secondary">
                <Layers className="w-4 h-4" />
                <span>
                  {t(
                    `Kỹ năng Bài ${String(activeLessonNumber).padStart(2, '0')}`,
                    `Lesson ${String(activeLessonNumber).padStart(2, '0')} Pillars`
                  )}
                </span>
              </div>
              <span className="text-[11px] font-mono text-outline tabular-nums">
                {activeLessonSummary.doneCount}/{activeLessonSummary.totalModules}{' '}
                {t('xong', 'done')}
              </span>
            </div>

            {/* Next Recommended Step Callout */}
            <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-primary font-bold">
                {t('Gợi ý bước tiếp theo', 'Next Recommended Step')} · {nextRecommended.stageLabel}
              </div>
              <div className="text-xs font-semibold text-on-surface">
                {nextRecommended.title}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (nextRecommended.nextLessonNumber) {
                    setActiveLessonNumber(nextRecommended.nextLessonNumber);
                  }
                  setRoute(nextRecommended.targetRoute);
                }}
                className="w-full py-2 px-3 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>{nextRecommended.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 3-Stage 8-Module Breakdown */}
            <div className="space-y-3">
              {(['input', 'practice', 'output'] as const).map((stageId) => {
                const stageMeta = LESSON_STAGE_META[stageId];
                const stageCount = activeLessonSummary.stageDoneCounts[stageId];
                const mods = LESSON_FLOW_MODULES.filter((m) => m.stage === stageId);
                const iconMap: Record<LessonModuleRoute, React.ReactNode> = {
                  'vocabulary-lab': <BookOpen className="w-3.5 h-3.5 text-secondary shrink-0" />,
                  'kanji-studio': <Grid2x2 className="w-3.5 h-3.5 text-primary shrink-0" />,
                  'grammar-studio': <GitBranch className="w-3.5 h-3.5 text-tertiary shrink-0" />,
                  lesson: <Layers className="w-3.5 h-3.5 text-primary shrink-0" />,
                  'listening-and-shadowing': <Headphones className="w-3.5 h-3.5 text-secondary shrink-0" />,
                  'reading-and-library': <Library className="w-3.5 h-3.5 text-tertiary shrink-0" />,
                  'speaking-and-dialogue': <Mic className="w-3.5 h-3.5 text-secondary shrink-0" />,
                  'writing-and-composition': <PenLine className="w-3.5 h-3.5 text-primary shrink-0" />,
                };
                return (
                  <div key={stageId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-outline tabular-nums">
                      <span>{uiLocale === 'vi' ? stageMeta.labelVi : stageMeta.labelEn}</span>
                      <span>
                        {stageCount.done}/{stageCount.total}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {mods.map((mod) => {
                        const status = activeLessonSummary.statuses[mod.route];
                        const isDone = status.state === 'done';
                        const isInProgress = status.state === 'in-progress';
                        return (
                          <button
                            key={mod.route}
                            type="button"
                            onClick={() => openMinnaLesson(activeLessonNumber, mod.route)}
                            className="w-full px-3 py-2 rounded-md bg-surface-container-low hover:bg-surface-container text-left flex items-center justify-between gap-2 cursor-pointer border border-transparent hover:border-on-surface/10 transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {iconMap[mod.route]}
                              <span className="text-xs font-medium text-on-surface truncate">
                                {uiLocale === 'vi' ? mod.fullVi : mod.fullEn}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums shrink-0 ${
                                isDone
                                  ? 'text-tertiary font-semibold'
                                  : isInProgress
                                    ? 'text-primary font-semibold'
                                    : 'text-outline'
                              }`}
                            >
                              {isDone && <CheckCircle2 className="w-3 h-3" />}
                              <span>{status.detailLabel}</span>
                              <ArrowRight className="w-3 h-3 opacity-60" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setRoute('ai-sensei-tutor')}
              className="w-full p-3 rounded-md bg-primary-fixed/30 hover:bg-primary-fixed/50 text-left flex items-center justify-between cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-primary">
                  {t('Thực hành AI Sensei', 'AI Sensei Practice')}
                </div>
                <div className="text-[11px] text-on-surface-variant">
                  {t(
                    `Hội thoại trực tiếp Bài ${activeLessonNumber}`,
                    `Apply Lesson ${activeLessonNumber} live`
                  )}
                </div>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-primary" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
