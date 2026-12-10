'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Volume2,
  Layers,
  Sparkles,
  Loader2,
  CheckCircle2,
  Search,
  RotateCcw,
  GitFork,
  Brain,
  AlertTriangle,
  PenTool,
  BookOpen,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { JlptLevel } from '@/lib/koto-data';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { KanjiVgSandbox } from '@/components/KanjiVgSandbox';
import { GuidedNextStepBar } from '@/components/GuidedNextStepBar';
import { KanjiQuickSelfTest } from '@/components/KanjiQuickSelfTest';
import { KanjiMindmapPanel } from '@/components/KanjiMindmapPanel';
import { preloadKanjiVgForLesson } from '@/lib/kanjivg-scorer';
import { loadMinnaLessonPack } from '@/lib/minna/loader';
import { loadAllN5Lessons } from '@/lib/minna/n5-engine';
import { MinnaLessonPack } from '@/lib/minna-types';
import {
  buildMergedKanjiCatalog,
  getKanjiSrsStatus,
  RADICAL_FAMILIES,
  UnifiedKanjiEntry,
} from '@/lib/kanji-knowledge';

type KanjiTab = 'minna' | 'dissection' | 'strokes' | 'lexicon' | 'matrix' | 'mindmap';
type JlptFilter = 'all' | JlptLevel;
type SrsStatusFilter = 'all' | 'mastered' | 'learning' | 'unqueued';

const ROSTER_PAGE_SIZE = 36;
const MATRIX_PAGE_SIZE = 48;

export function KanjiStudioView() {
  const {
    activeLessonNumber,
    selectedKanjiChar,
    openKanji,
    setRoute,
    speakJapanese,
    bookmarkedKanji,
    toggleBookmarkKanji,
    srsCards,
    addSrsCard,
    addSrsCardsBatch,
    showFurigana,
    showRomaji,
    lessonStats,
    toggleCoreItemCompleted,
    recordLessonSkillProgress,
    showToast,
    uiLocale,
    t,
  } = useKoto();

  const isVi = uiLocale === 'vi';
  const { meta, pack, loading } = useMinnaLesson(activeLessonNumber);

  useEffect(() => {
    void preloadKanjiVgForLesson(activeLessonNumber);
  }, [activeLessonNumber]);

  const [userTab, setUserTab] = useState<KanjiTab>('minna');
  const [overriddenTabForChar, setOverriddenTabForChar] = useState<string | null>(null);
  const [manualMinnaSelection, setManualMinnaSelection] = useState<{
    lesson: number;
    contextChar: string;
    char: string;
  } | null>(null);

  const [tierChoice, setTierChoice] = useState<'core' | 'deep' | 'all'>('core');
  const [tierOverrideForChar, setTierOverrideForChar] = useState<string | null>(null);

  // Unified 576-Kanji N5-N1 Catalog Filters & Hydration
  const [searchQuery, setSearchQuery] = useState('');
  const [jlptFilter, setJlptFilter] = useState<JlptFilter>('all');
  const [srsFilter, setSrsFilter] = useState<SrsStatusFilter>('all');
  const [radicalFilter, setRadicalFilter] = useState<string>('all');
  const [rosterLimit, setRosterLimit] = useState(ROSTER_PAGE_SIZE);
  const [matrixLimit, setMatrixLimit] = useState(MATRIX_PAGE_SIZE);
  const [selfTestOpen, setSelfTestOpen] = useState(false);

  const [hydratedPacksMap, setHydratedPacksMap] = useState<Record<number, MinnaLessonPack>>({});
  const [allPacksHydrated, setAllPacksHydrated] = useState(false);
  const hydrationStartedRef = useRef(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const hydratedPacks = useMemo(() => Object.values(hydratedPacksMap), [hydratedPacksMap]);
  const catalog = useMemo(() => buildMergedKanjiCatalog(hydratedPacks), [hydratedPacks]);

  const minnaKanjiList = pack?.kanji ?? [];
  const coreKanjiList = minnaKanjiList.filter((k) => (k.tier ?? 'core') === 'core');
  const deepKanjiList = minnaKanjiList.filter((k) => k.tier === 'deep');
  const hasDeepKanji = deepKanjiList.length > 0;

  const deepLinkedKanji = minnaKanjiList.find((k) => k.char === selectedKanjiChar) ?? null;
  const hasDeepLinkedMinnaKanji = Boolean(deepLinkedKanji);
  const activeTab: KanjiTab =
    hasDeepLinkedMinnaKanji && overriddenTabForChar !== selectedKanjiChar
      ? 'minna'
      : userTab;
  const hydratingAll =
    !allPacksHydrated &&
    (activeTab === 'lexicon' || activeTab === 'mindmap' || activeTab === 'dissection');

  const activeTier: 'core' | 'deep' | 'all' =
    !hasDeepKanji
      ? 'core'
      : deepLinkedKanji?.tier === 'deep' && tierOverrideForChar !== selectedKanjiChar
        ? 'deep'
        : tierChoice;

  const tierScopedKanjiList =
    !hasDeepKanji || activeTier === 'all'
      ? minnaKanjiList
      : activeTier === 'deep'
        ? deepKanjiList
        : coreKanjiList;

  const selectedMinnaChar =
    manualMinnaSelection &&
    manualMinnaSelection.lesson === activeLessonNumber &&
    manualMinnaSelection.contextChar === selectedKanjiChar
      ? manualMinnaSelection.char
      : hasDeepLinkedMinnaKanji
        ? selectedKanjiChar
        : '';

  const activeMinnaKanji =
    tierScopedKanjiList.find((k) => k.char === selectedMinnaChar) ??
    tierScopedKanjiList[0] ??
    null;

  const practicedLessonKanji =
    lessonStats[String(activeLessonNumber)]?.kanjiPracticedChars ?? [];

  const markKanjiPracticed = (charToMark: string, lessonNum = activeLessonNumber, total?: number) => {
    recordLessonSkillProgress(lessonNum, {
      kanjiPracticedChar: charToMark,
      kanjiTotal: total ?? (coreKanjiList.length || minnaKanjiList.length || undefined),
    });
  };

  // Pre-filter by Search, JLPT, and SRS first so Radical counts remain accurate & meaningful
  const preRadicalCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((entry) => {
      if (jlptFilter !== 'all' && entry.jlpt !== jlptFilter) return false;
      if (srsFilter !== 'all') {
        const st = getKanjiSrsStatus(entry.char, srsCards, nowMs).status;
        if (srsFilter === 'mastered' && st !== 'mastered') return false;
        if (srsFilter === 'learning' && st !== 'learning' && st !== 'due') return false;
        if (srsFilter === 'unqueued' && st !== 'unqueued') return false;
      }
      if (!q) return true;
      return (
        entry.char.includes(q) ||
        entry.meaningEn.toLowerCase().includes(q) ||
        entry.meaningVi.toLowerCase().includes(q) ||
        entry.onyomi.toLowerCase().includes(q) ||
        entry.kunyomi.toLowerCase().includes(q) ||
        entry.radical.toLowerCase().includes(q) ||
        `l${String(entry.lesson).padStart(2, '0')}` === q ||
        `bài ${entry.lesson}` === q
      );
    });
  }, [catalog, searchQuery, jlptFilter, srsFilter, srsCards, nowMs]);

  const radicalCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of preRadicalCatalog) {
      const k = entry.radicalNormalized;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return counts;
  }, [preRadicalCatalog]);

  const filteredCatalog = useMemo(() => {
    if (radicalFilter === 'all') return preRadicalCatalog;
    return preRadicalCatalog.filter((entry) => entry.radicalNormalized === radicalFilter);
  }, [preRadicalCatalog, radicalFilter]);

  const activeEntry: UnifiedKanjiEntry =
    filteredCatalog.find((k) => k.char === selectedKanjiChar) ??
    catalog.find((k) => k.char === selectedKanjiChar) ??
    filteredCatalog[0] ??
    catalog[0];

  const selectCatalogKanji = (char: string) => {
    setOverriddenTabForChar(char);
    openKanji(char);
  };

  // Lazy-hydrate selected Kanji's lesson pack + full N5-N1 lesson compounds on Studio tabs
  useEffect(() => {
    if (activeTab === 'minna') return;
    let cancelled = false;

    const lessonNum = activeEntry?.lesson;
    if (lessonNum && lessonNum >= 1 && !hydratedPacksMap[lessonNum]) {
      void loadMinnaLessonPack(lessonNum).then((loaded) => {
        if (cancelled || !loaded) return;
        setHydratedPacksMap((prev) =>
          prev[loaded.lessonNumber] ? prev : { ...prev, [loaded.lessonNumber]: loaded }
        );
      });
    }

    if (
      !allPacksHydrated &&
      !hydrationStartedRef.current &&
      (activeTab === 'lexicon' || activeTab === 'mindmap' || activeTab === 'dissection')
    ) {
      hydrationStartedRef.current = true;
      void loadAllN5Lessons().then((allPacks) => {
        if (cancelled) {
          hydrationStartedRef.current = false;
          return;
        }
        setHydratedPacksMap((prev) => {
          const next = { ...prev };
          for (const p of allPacks) {
            next[p.lessonNumber] = p;
          }
          return next;
        });
        setAllPacksHydrated(true);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeTab, activeEntry?.lesson, hydratedPacksMap, allPacksHydrated]);

  const activeSrsMeta = useMemo(
    () => getKanjiSrsStatus(activeEntry.char, srsCards, nowMs),
    [activeEntry.char, srsCards, nowMs]
  );

  const matrixStats = useMemo(() => {
    let mastered = 0;
    let inReview = 0;
    let unqueued = 0;
    for (const item of filteredCatalog) {
      const st = getKanjiSrsStatus(item.char, srsCards, nowMs).status;
      if (st === 'mastered') mastered++;
      else if (st === 'unqueued') unqueued++;
      else inReview++;
    }
    const total = filteredCatalog.length;
    const masteredPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { total, mastered, inReview, unqueued, masteredPct };
  }, [filteredCatalog, srsCards, nowMs]);

  const isBookmarked = bookmarkedKanji.includes(activeEntry.char);
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    jlptFilter !== 'all' ||
    srsFilter !== 'all' ||
    radicalFilter !== 'all';

  const resetAllFilters = () => {
    setSearchQuery('');
    setJlptFilter('all');
    setSrsFilter('all');
    setRadicalFilter('all');
    setRosterLimit(ROSTER_PAGE_SIZE);
    setMatrixLimit(MATRIX_PAGE_SIZE);
  };

  const queueKanjiToSrs = (entry: UnifiedKanjiEntry) => {
    addSrsCard({
      sourceId: `kanji_l${entry.lesson}_${entry.char}`,
      front: entry.char,
      reading: `${entry.onyomi} / ${entry.kunyomi}`,
      meaning: isVi ? entry.meaningVi : entry.meaningEn,
      jlpt: entry.jlpt,
      context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
      lesson: entry.lesson,
      kind: 'kanji',
    });
    if (entry.lesson >= 1) {
      markKanjiPracticed(entry.char, entry.lesson);
    }
  };

  const queueCompoundWordToSrs = (
    comp: UnifiedKanjiEntry['compounds'][number],
    entry: UnifiedKanjiEntry
  ) => {
    addSrsCard({
      sourceId: `vocab_kanji_${entry.char}_${comp.word}`,
      front: comp.word,
      reading: comp.reading,
      meaning: isVi ? comp.meaningVi : comp.meaningEn,
      jlpt: entry.jlpt,
      context: `${entry.char} · ${isVi ? comp.breakdownVi || comp.breakdownEn || '' : comp.breakdownEn || ''}`.trim(),
      lesson: entry.lesson,
      kind: 'vocab',
    });
  };

  const queueAllCompoundsToSrs = (entry: UnifiedKanjiEntry) => {
    if (entry.compounds.length === 0) return;
    const added = addSrsCardsBatch(
      entry.compounds.map((comp) => ({
        sourceId: `vocab_kanji_${entry.char}_${comp.word}`,
        front: comp.word,
        reading: comp.reading,
        meaning: isVi ? comp.meaningVi : comp.meaningEn,
        jlpt: entry.jlpt,
        context: `${entry.char} · ${isVi ? comp.breakdownVi || comp.breakdownEn || '' : comp.breakdownEn || ''}`.trim(),
        lesson: entry.lesson,
        kind: 'vocab' as const,
      }))
    );
    showToast(
      added > 0
        ? t(`Đã nạp ${added} từ ghép của 「${entry.char}」 vào SRS.`, `Added ${added} compounds for 「${entry.char}」 to SRS.`)
        : t(`Tất cả từ ghép của 「${entry.char}」 đã có trong SRS.`, `All compounds for 「${entry.char}」 are already in SRS.`)
    );
  };

  const renderRosterCard = () => {
    const visibleItems = filteredCatalog.slice(0, rosterLimit);
    return (
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-outline tabular-nums">
            {t(
              `Danh sách Kanji (${filteredCatalog.length}/${catalog.length})`,
              `Kanji Roster (${filteredCatalog.length}/${catalog.length})`
            )}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
            >
              {t('Đặt lại', 'Reset')}
            </button>
          )}
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="p-4 rounded-md bg-surface-container-low text-center space-y-2">
            <p className="text-xs text-on-surface-variant">
              {t('Không tìm thấy chữ Kanji khớp bộ lọc.', 'No Kanji match the active filters.')}
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {t('Xóa bộ lọc', 'Clear Filters')}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 max-h-[340px] overflow-y-auto pr-0.5">
              {visibleItems.map((k) => {
                const selected = k.char === activeEntry.char;
                const st = getKanjiSrsStatus(k.char, srsCards, nowMs).status;
                return (
                  <button
                    key={k.char}
                    type="button"
                    onClick={() => selectCatalogKanji(k.char)}
                    className={`relative p-2.5 rounded-md border text-center transition-colors cursor-pointer ${
                      selected
                        ? 'bg-primary-fixed/35 border-primary text-primary'
                        : st === 'mastered'
                          ? 'bg-tertiary-fixed/15 border-tertiary/30 hover:border-primary/45 text-on-surface'
                          : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/40 text-on-surface'
                    }`}
                  >
                    {st === 'mastered' && (
                      <CheckCircle2 className="w-3 h-3 text-tertiary absolute top-1.5 right-1.5" />
                    )}
                    <div className="font-serif text-2xl font-bold">{k.char}</div>
                    <div className="text-[11px] text-on-surface-variant truncate mt-0.5">
                      {(isVi ? k.meaningVi : k.meaningEn).split('/')[0]}
                    </div>
                    <div className="text-[10px] font-mono text-outline tabular-nums">
                      {k.jlpt}
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredCatalog.length > rosterLimit && (
              <button
                type="button"
                onClick={() => setRosterLimit((prev) => prev + ROSTER_PAGE_SIZE)}
                className="w-full py-2 rounded-md bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-primary cursor-pointer tabular-nums"
              >
                {t(
                  `Xem thêm (+${Math.min(ROSTER_PAGE_SIZE, filteredCatalog.length - rosterLimit)} / còn ${filteredCatalog.length - rosterLimit})`,
                  `Load More (+${Math.min(ROSTER_PAGE_SIZE, filteredCatalog.length - rosterLimit)} / ${filteredCatalog.length - rosterLimit} left)`
                )}
              </button>
            )}
          </>
        )}
      </div>
    );
  };

  const renderSrsCard = (compactCard = false) => {
    const isQueued = activeSrsMeta.status !== 'unqueued';
    return (
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-on-surface">
            {t('Độ bền trí nhớ (SRS)', 'Memory Stability (SRS)')}
          </span>
          <span
            className={`font-mono font-bold tabular-nums ${
              activeSrsMeta.status === 'mastered'
                ? 'text-tertiary'
                : activeSrsMeta.status === 'due'
                  ? 'text-primary'
                  : isQueued
                    ? 'text-secondary'
                    : 'text-outline'
            }`}
          >
            {activeSrsMeta.status === 'mastered'
              ? t(`✓ Đã thuộc · ${activeSrsMeta.intervalDays}n`, `✓ Mastered · ${activeSrsMeta.intervalDays}d`)
              : activeSrsMeta.status === 'due'
                ? t('● Cần ôn hôm nay', '● Due Now')
                : isQueued
                  ? t(`● Đang ôn · ${activeSrsMeta.intervalDays}n`, `● Learning · ${activeSrsMeta.intervalDays}d`)
                  : t('Chưa nạp SRS', 'Not in SRS')}
          </span>
        </div>

        {!compactCard && (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-md bg-surface-container-low">
              <div className="text-[11px] text-outline">{t('Ước tính nhớ', 'Recall Est.')}</div>
              <div className="font-mono font-bold text-on-surface tabular-nums mt-0.5">
                {activeSrsMeta.recallPct !== null ? `${activeSrsMeta.recallPct}%` : '—'}
              </div>
            </div>
            <div className="p-2.5 rounded-md bg-surface-container-low">
              <div className="text-[11px] text-outline">{t('Ôn kế tiếp', 'Next Review')}</div>
              <div className="font-mono font-bold text-on-surface tabular-nums mt-0.5">
                {activeSrsMeta.dueInDays === null
                  ? t('Chưa lập lịch', 'Unscheduled')
                  : activeSrsMeta.dueInDays === 0
                    ? t('Hôm nay', 'Today')
                    : t(`Sau ${activeSrsMeta.dueInDays}n`, `In ${activeSrsMeta.dueInDays}d`)}
              </div>
            </div>
          </div>
        )}

        {isQueued ? (
          <button
            type="button"
            onClick={() => setRoute('srs-console')}
            className="w-full py-2 rounded-md bg-surface-container-low hover:bg-surface-container border border-on-surface/10 text-xs font-semibold text-secondary flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>
              {t(
                `Đã có trong SRS (${activeSrsMeta.reps} lượt) · Mở Ôn tập`,
                `In SRS (${activeSrsMeta.reps} reps) · Open Review`
              )}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => queueKanjiToSrs(activeEntry)}
            className="w-full py-2 rounded-md bg-primary text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t('Nạp Kanji vào thẻ SRS', 'Queue Kanji in SRS')}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & 6-Tab Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '漢字インテリジェンス · Phân tích Bộ thủ, Luyện nét & Mạng lưới Kanji N5–N1',
              '漢字インテリジェンス · Radical Dissection, Calligraphy & N5–N1 Knowledge Graph'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Xưởng Kanji & Luyện nét', 'Kanji Intelligence Studio')}
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10">
          {(
            [
              { id: 'minna' as const, label: t('Bài học (L01–102)', 'Curriculum (L01–102)') },
              { id: 'dissection' as const, label: t('Phân tích nét', 'Dissection') },
              { id: 'strokes' as const, label: t('Tập viết nét', 'Stroke Sandbox') },
              { id: 'lexicon' as const, label: t('Từ ghép', 'Compounds') },
              { id: 'matrix' as const, label: t('Bảng tổng hợp', 'Matrix & Self-Test') },
              { id: 'mindmap' as const, label: t('Sơ đồ kết nối', 'Mindmap') },
            ] as const
          ).map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => {
                setUserTab(tabItem.id);
                setOverriddenTabForChar(tabItem.id === 'minna' ? null : selectedKanjiChar);
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                activeTab === tabItem.id
                  ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                  : 'text-on-surface-variant hover:text-on-surface border-transparent'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode 0: Minna Lesson Kanji Mode */}
      {activeTab === 'minna' ? (
        <div className="space-y-5">
          <LessonSwitcherBar showSkillLinks showCompleteToggle={false} />

          {meta.status === 'coming-soon' ? (
            <div className="bg-surface-container-lowest rounded-lg border border-secondary/30 p-8 text-center space-y-2">
              <div className="text-xs font-mono uppercase text-secondary font-bold">
                {t('Giáo trình N5–N1 · 609 KanjiVG', 'Curriculum N5–N1 · 609 KanjiVG')}
              </div>
              <p className="text-sm text-on-surface-variant">
                {t(
                  `Toàn bộ chữ Kanji từ N5 (Bài 01–25), N4 (Bài 26–50), N3 (Bài 51–74), N2 (Bài 75–90) đến N1 (Bài 91–102) hiện đã sẵn sàng kèm nét vẽ KanjiVG cục bộ.`,
                  `All Kanji decks across N5 (L01–25), N4 (L26–50), N3 (L51–74), N2 (L75–90), and N1 (L91–102) are live with local KanjiVG stroke data.`
                )}
              </p>
            </div>
          ) : loading ? (
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-12 flex items-center justify-center gap-2 text-sm text-outline">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>
                {t(
                  `Đang tải Kanji Bài ${activeLessonNumber}...`,
                  `Loading Lesson ${activeLessonNumber} Kanji...`
                )}
              </span>
            </div>
          ) : activeMinnaKanji ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-4">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-outline tabular-nums">
                      {t(
                        `Kanji Bài ${String(meta.lessonNumber).padStart(2, '0')} (${tierScopedKanjiList.length})`,
                        `Lesson ${String(meta.lessonNumber).padStart(2, '0')} Kanji (${tierScopedKanjiList.length})`
                      )}
                    </div>
                  </div>
                  {hasDeepKanji && (
                    <div
                      role="group"
                      aria-label={t('Chế độ Kanji', 'Kanji tier filter')}
                      className="grid grid-cols-3 gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10"
                    >
                      {(
                        [
                          { id: 'core' as const, label: t(`Cốt lõi (${coreKanjiList.length})`, `Core (${coreKanjiList.length})`) },
                          { id: 'deep' as const, label: t(`Sâu (${deepKanjiList.length})`, `Deep (${deepKanjiList.length})`) },
                          { id: 'all' as const, label: t(`Tất cả (${minnaKanjiList.length})`, `All (${minnaKanjiList.length})`) },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTierChoice(opt.id);
                            setTierOverrideForChar(selectedKanjiChar);
                          }}
                          className={`px-2 py-1.5 rounded-sm text-[11px] font-semibold transition-colors cursor-pointer border whitespace-nowrap shrink-0 tabular-nums ${
                            activeTier === opt.id
                              ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                              : 'text-on-surface-variant hover:text-on-surface border-transparent'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="space-y-2">
                    {tierScopedKanjiList.map((k) => {
                      const selected = k.char === activeMinnaKanji.char;
                      const isPracticed = practicedLessonKanji.includes(k.char);
                      return (
                        <button
                          key={k.char}
                          type="button"
                          onClick={() =>
                            setManualMinnaSelection({
                              lesson: activeLessonNumber,
                              contextChar: selectedKanjiChar,
                              char: k.char,
                            })
                          }
                          className={`w-full p-3 rounded-md border flex items-center gap-3 text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-primary-fixed/30 border-primary text-on-surface'
                              : isPracticed
                                ? 'bg-tertiary-fixed/15 border-tertiary/30 hover:border-primary/40'
                                : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/40'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-xs bg-surface-container-lowest border border-on-surface/12 flex items-center justify-center font-serif text-2xl font-bold text-primary shrink-0">
                            {k.char}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-bold text-on-surface truncate">
                                {isVi ? k.meaningVi : k.meaning}
                              </span>
                              {isPracticed && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-tertiary shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-outline mt-0.5 tabular-nums">
                              {k.strokes} {t('nét', 'strokes')} · {k.jlpt}
                              {k.tier === 'deep' ? ` · ${t('Sâu', 'Deep')}` : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-5">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-5">
                      <div className="relative w-24 h-24 rounded-xs bg-surface-container-low border-2 border-outline-variant/55 flex items-center justify-center shrink-0 overflow-hidden">
                        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-outline-variant/50" />
                        <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-outline-variant/50" />
                        <span className="relative font-serif text-5xl font-bold text-on-surface">
                          {activeMinnaKanji.char}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-mono text-outline tabular-nums">
                          <span className="font-bold text-primary">{activeMinnaKanji.jlpt}</span>
                          {' · '}L{String(meta.lessonNumber).padStart(2, '0')}
                          {' · '}
                          {activeMinnaKanji.strokes} {t('Nét', 'Strokes')}
                          {' · '}
                          {isVi
                            ? activeMinnaKanji.radicalVi || activeMinnaKanji.radical
                            : activeMinnaKanji.radical}
                        </div>
                        <h2 className="font-serif text-2xl font-bold text-on-surface mt-1">
                          {isVi ? activeMinnaKanji.meaningVi : activeMinnaKanji.meaning}
                        </h2>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(
                            activeMinnaKanji.compounds[0]?.word ?? activeMinnaKanji.char
                          )
                        }
                        className="p-2.5 rounded-md bg-surface-container-low hover:bg-surface-container text-secondary cursor-pointer"
                        title={t('Nghe phát âm', 'Speak reading')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBookmarkKanji(activeMinnaKanji.char)}
                        className={`p-2.5 rounded-md border transition-colors cursor-pointer ${
                          bookmarkedKanji.includes(activeMinnaKanji.char)
                            ? 'bg-primary-fixed/40 border-primary text-primary'
                            : 'bg-surface-container-low border-on-surface/10 text-outline'
                        }`}
                        title={t('Đánh dấu Kanji', 'Bookmark Kanji')}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            bookmarkedKanji.includes(activeMinnaKanji.char) ? 'fill-current' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserTab('mindmap');
                          setOverriddenTabForChar(activeMinnaKanji.char);
                          openKanji(activeMinnaKanji.char);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/45 cursor-pointer whitespace-nowrap"
                      >
                        <GitFork className="w-3.5 h-3.5 text-secondary" />
                        <span>{t('Sơ đồ kết nối', 'Mindmap')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const wasDone = practicedLessonKanji.includes(activeMinnaKanji.char);
                          toggleCoreItemCompleted(
                            activeLessonNumber,
                            'kanji',
                            activeMinnaKanji.char
                          );
                          if (!wasDone) {
                            showToast(
                              t(
                                `Đã ghi nhận luyện chữ 「${activeMinnaKanji.char}」 vào tiến độ Bài ${meta.lessonNumber}.`,
                                `Recorded 「${activeMinnaKanji.char}」 practice for Lesson ${meta.lessonNumber}.`
                              )
                            );
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          practicedLessonKanji.includes(activeMinnaKanji.char)
                            ? 'bg-tertiary-fixed/40 border-tertiary/40 text-tertiary'
                            : 'bg-surface-container-low border-on-surface/15 text-on-surface hover:border-tertiary/50'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {practicedLessonKanji.includes(activeMinnaKanji.char)
                            ? t('Đã luyện', 'Practiced')
                            : t('Đánh dấu đã ôn', 'Mark Practiced')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          addSrsCard({
                            sourceId: `kanji_l${meta.lessonNumber}_${activeMinnaKanji.char}`,
                            front: activeMinnaKanji.char,
                            reading: `${activeMinnaKanji.onyomi} / ${activeMinnaKanji.kunyomi}`,
                            meaning: isVi ? activeMinnaKanji.meaningVi : activeMinnaKanji.meaning,
                            jlpt: activeMinnaKanji.jlpt,
                            context: isVi
                              ? activeMinnaKanji.mnemonicVi || activeMinnaKanji.mnemonic
                              : activeMinnaKanji.mnemonic,
                            lesson: meta.lessonNumber,
                            kind: 'kanji',
                          });
                          markKanjiPracticed(activeMinnaKanji.char);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>{t('Thêm vào SRS', 'Add to SRS')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-md bg-primary-fixed/15 border border-primary/20 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-primary font-bold">
                        {t('Âm On (音読み)', 'On-yomi (音読み)')}
                      </div>
                      <div className="font-serif text-xl font-bold text-on-surface">
                        {activeMinnaKanji.onyomi}
                      </div>
                    </div>
                    <div className="p-4 rounded-md bg-secondary-fixed/20 border border-secondary/20 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-secondary font-bold">
                        {t('Âm Kun (訓読み)', 'Kun-yomi (訓読み)')}
                      </div>
                      <div className="font-serif text-xl font-bold text-on-surface">
                        {activeMinnaKanji.kunyomi}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs text-on-surface-variant leading-relaxed">
                    <strong className="text-on-surface">{t('Mẹo ghi nhớ:', 'Mnemonic:')}</strong>{' '}
                    {isVi
                      ? activeMinnaKanji.mnemonicVi || activeMinnaKanji.mnemonic
                      : activeMinnaKanji.mnemonic}
                  </div>
                </div>

                <KanjiVgSandbox
                  char={activeMinnaKanji.char}
                  lessonNumber={meta.lessonNumber}
                  expectedStrokesFallback={activeMinnaKanji.strokes}
                  compact
                  onGraded={(gradedChar, score) => {
                    if (score >= 60) {
                      markKanjiPracticed(gradedChar);
                    }
                  }}
                />

                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-bold text-on-surface">
                      {t('Từ ghép thường gặp (熟語)', 'Compounds (熟語)')}
                    </h3>
                    <Sparkles className="w-4 h-4 text-secondary" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeMinnaKanji.compounds.map((comp) => (
                      <div
                        key={comp.word}
                        className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-serif text-lg font-bold text-on-surface">
                              {comp.word}
                            </span>
                            {showFurigana && (
                              <span className="text-xs text-outline">{comp.reading}</span>
                            )}
                          </div>
                          <div className="text-xs text-on-surface-variant">
                            {isVi ? comp.meaningVi : comp.meaning}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakJapanese(comp.word)}
                          className="p-2 rounded-md bg-surface-container-lowest text-secondary hover:text-primary cursor-pointer shrink-0"
                          aria-label={t(`Nghe từ ${comp.word}`, `Listen to ${comp.word}`)}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <GuidedNextStepBar currentRoute="kanji-studio" />
        </div>
      ) : (
        /* Unified Full N5-N1 Studio Modes: Dissection | Strokes | Lexicon | Matrix | Mindmap */
        <div className="space-y-5">
          {/* Unified Curriculum Filter Bar: Search + JLPT + SRS + Real Radical Filter */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setRosterLimit(ROSTER_PAGE_SIZE);
                    setMatrixLimit(MATRIX_PAGE_SIZE);
                  }}
                  placeholder={t(
                    'Tìm trong 576 Kanji N5–N1 (chữ, nghĩa, âm On/Kun, bài)...',
                    'Search 576 N5–N1 Kanji (char, meaning, On/Kun, lesson)...'
                  )}
                  className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>

              {/* JLPT + SRS Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
                  {(['all', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setJlptFilter(lvl);
                        setRosterLimit(ROSTER_PAGE_SIZE);
                        setMatrixLimit(MATRIX_PAGE_SIZE);
                      }}
                      className={`px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        jlptFilter === lvl
                          ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                          : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                      }`}
                    >
                      {lvl === 'all' ? t('Tất cả', 'All') : lvl}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
                  {(
                    [
                      { id: 'all' as const, label: t('Mọi trạng thái', 'All SRS') },
                      { id: 'mastered' as const, label: t('Đã thuộc', 'Mastered') },
                      { id: 'learning' as const, label: t('Đang ôn', 'In SRS') },
                      { id: 'unqueued' as const, label: t('Chưa nạp', 'Unqueued') },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setSrsFilter(st.id);
                        setRosterLimit(ROSTER_PAGE_SIZE);
                        setMatrixLimit(MATRIX_PAGE_SIZE);
                      }}
                      className={`px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        srsFilter === st.id
                          ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                          : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-outline hover:text-primary cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t('Đặt lại', 'Reset')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Real Radical Filter Ribbon (with All default + live filtered counts) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-outline-variant/15">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-outline mr-1 shrink-0">
                <SlidersHorizontal className="w-3 h-3" />
                {t('Bộ thủ:', 'Radical:')}
              </span>
              <button
                type="button"
                onClick={() => {
                  setRadicalFilter('all');
                  setRosterLimit(ROSTER_PAGE_SIZE);
                  setMatrixLimit(MATRIX_PAGE_SIZE);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  radicalFilter === 'all'
                    ? 'bg-primary-fixed/40 border-primary/45 text-primary font-semibold'
                    : 'bg-surface-container-low border-outline-variant/20 text-on-surface hover:border-primary/35'
                }`}
              >
                <span>{t(`Tất cả (${preRadicalCatalog.length})`, `All (${preRadicalCatalog.length})`)}</span>
              </button>

              {RADICAL_FAMILIES.map((fam) => {
                const count = radicalCounts.get(fam.key) ?? 0;
                if (count === 0) return null;
                const active = radicalFilter === fam.key;
                return (
                  <button
                    key={fam.key}
                    type="button"
                    onClick={() => {
                      setRadicalFilter(fam.key);
                      setRosterLimit(ROSTER_PAGE_SIZE);
                      setMatrixLimit(MATRIX_PAGE_SIZE);
                      const firstMatch = preRadicalCatalog.find(
                        (item) => item.radicalNormalized === fam.key
                      );
                      if (
                        firstMatch &&
                        activeEntry.radicalNormalized !== fam.key
                      ) {
                        selectCatalogKanji(firstMatch.char);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      active
                        ? 'bg-primary-fixed/40 border-primary/45 text-primary font-semibold'
                        : 'bg-surface-container-low border-outline-variant/20 text-on-surface hover:border-primary/35'
                    }`}
                  >
                    <span className="font-serif text-sm font-bold">{fam.glyph}</span>
                    <span className="text-[11px] text-outline">
                      {(isVi ? fam.labelVi : fam.labelEn).split(' (')[0]} ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* VIEW 1: SƠ ĐỒ KẾT NỐI (MINDMAP & CONSTELLATION) */}
          {activeTab === 'mindmap' ? (
            <KanjiMindmapPanel
              centerChar={activeEntry.char}
              catalog={catalog}
              filteredCatalog={filteredCatalog}
              onSelectKanji={selectCatalogKanji}
              onJumpToTab={(nextTab) => {
                setUserTab(nextTab);
                setOverriddenTabForChar(activeEntry.char);
              }}
            />
          ) : activeTab === 'matrix' ? (
            /* VIEW 2: BẢNG TỔNG HỢP + SRS SUMMARY + QUICK SELF-TEST */
            <div className="space-y-5">
              {/* Live SRS Progress Strip + Self-Test Trigger */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <span className="font-serif text-base font-bold text-on-surface">
                      {t('Tiến độ ghi nhớ thực tế', 'Live Kanji Mastery Summary')}
                    </span>
                    <span className="text-outline font-mono tabular-nums">
                      {t('Hiển thị:', 'Showing:')} <strong className="text-on-surface">{matrixStats.total}</strong>
                    </span>
                    <span className="text-tertiary font-mono tabular-nums">
                      {t('Đã thuộc:', 'Mastered:')} <strong>{matrixStats.mastered}</strong> ({matrixStats.masteredPct}%)
                    </span>
                    <span className="text-secondary font-mono tabular-nums">
                      {t('Đang ôn:', 'In Review:')} <strong>{matrixStats.inReview}</strong>
                    </span>
                    <span className="text-outline font-mono tabular-nums">
                      {t('Chưa nạp:', 'Unqueued:')} <strong>{matrixStats.unqueued}</strong>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-container overflow-hidden max-w-2xl">
                    <div
                      className="h-full bg-tertiary transition-all duration-300"
                      style={{ width: `${matrixStats.masteredPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelfTestOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      selfTestOpen
                        ? 'bg-surface-container-low border border-primary/40 text-primary'
                        : 'bg-primary text-on-primary'
                    }`}
                  >
                    <Brain className="w-4 h-4" />
                    <span>
                      {selfTestOpen
                        ? t('Đóng Tự kiểm tra', 'Close Self-Test')
                        : t('Tự kiểm tra nhanh', 'Quick Self-Test')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserTab('mindmap');
                      setOverriddenTabForChar(activeEntry.char);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <GitFork className="w-3.5 h-3.5 text-secondary" />
                    <span>{t('Mở Sơ đồ kết nối', 'Open Mindmap')}</span>
                  </button>
                </div>
              </div>

              {selfTestOpen ? (
                <KanjiQuickSelfTest
                  deck={filteredCatalog}
                  allCatalog={catalog}
                  onClose={() => setSelfTestOpen(false)}
                  onSelectKanji={(ch) => {
                    selectCatalogKanji(ch);
                    setUserTab('dissection');
                    setSelfTestOpen(false);
                  }}
                />
              ) : filteredCatalog.length === 0 ? (
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-10 text-center space-y-3">
                  <p className="text-sm text-on-surface-variant">
                    {t(
                      'Không có chữ Kanji nào khớp với điều kiện tìm kiếm và bộ lọc hiện tại.',
                      'No Kanji match the current search and filters.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                  >
                    {t('Đặt lại bộ lọc', 'Reset Filters')}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredCatalog.slice(0, matrixLimit).map((k) => {
                      const isSelected = k.char === activeEntry.char;
                      const st = getKanjiSrsStatus(k.char, srsCards, nowMs);
                      return (
                        <button
                          key={k.char}
                          type="button"
                          onClick={() => {
                            selectCatalogKanji(k.char);
                            setUserTab('dissection');
                          }}
                          className={`rounded-lg border p-4 text-left transition-colors cursor-pointer flex items-center gap-4 ${
                            isSelected
                              ? 'bg-primary-fixed/20 border-primary ring-1 ring-primary/30'
                              : 'bg-surface-container-lowest border-on-surface/10 hover:border-primary/45'
                          }`}
                        >
                          <div
                            className={`w-16 h-16 rounded-md border flex items-center justify-center font-serif text-4xl font-bold shrink-0 ${
                              isSelected
                                ? 'bg-surface-container-lowest border-primary/40 text-primary'
                                : 'bg-surface-container-low border-on-surface/10 text-primary'
                            }`}
                          >
                            {k.char}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-on-surface truncate">
                                {isVi ? k.meaningVi : k.meaningEn}
                              </span>
                              <span
                                className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                                  st.status === 'mastered'
                                    ? 'text-tertiary'
                                    : st.status === 'due'
                                      ? 'text-primary'
                                      : st.status === 'learning'
                                        ? 'text-secondary'
                                        : 'text-outline'
                                }`}
                              >
                                {st.status === 'mastered'
                                  ? `✓ ${st.recallPct ?? 95}%`
                                  : st.status === 'due'
                                    ? t('● Cần ôn', '● Due')
                                    : st.status === 'learning'
                                      ? `● ${st.intervalDays}n`
                                      : t('Chưa nạp', 'New')}
                              </span>
                            </div>
                            <div className="text-xs text-outline truncate mt-0.5">
                              On: {k.onyomi} · Kun: {k.kunyomi}
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-secondary mt-1 tabular-nums">
                              <span className="truncate">
                                {k.jlpt} · L{String(k.lesson).padStart(2, '0')} · {k.strokes}{' '}
                                {t('nét', 'str')} · {k.radicalNormalized}
                              </span>
                              {isSelected && (
                                <span className="text-primary font-semibold shrink-0">
                                  {t('Đang chọn', 'Selected')}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {filteredCatalog.length > matrixLimit && (
                    <div className="flex justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setMatrixLimit((prev) => prev + MATRIX_PAGE_SIZE)}
                        className="px-4 py-2 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-primary hover:border-primary/45 cursor-pointer tabular-nums"
                      >
                        {t(
                          `Tải thêm +${Math.min(MATRIX_PAGE_SIZE, filteredCatalog.length - matrixLimit)} chữ (còn ${filteredCatalog.length - matrixLimit})`,
                          `Load +${Math.min(MATRIX_PAGE_SIZE, filteredCatalog.length - matrixLimit)} more (${filteredCatalog.length - matrixLimit} left)`
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatrixLimit(filteredCatalog.length)}
                        className="px-4 py-2 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface hover:text-primary cursor-pointer"
                      >
                        {t(`Hiện tất cả (${filteredCatalog.length})`, `Show All (${filteredCatalog.length})`)}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* VIEWS 3, 4, 5: DISSECTION | STROKES | LEXICON (distinct purpose-built right columns) */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 4 Cols */}
              <aside className="lg:col-span-4 space-y-4">
                {renderRosterCard()}

                {/* Lineage card shown on Dissection; compact On/Kun quick ref on Lexicon; SRS on all */}
                {activeTab === 'dissection' && (
                  <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                      {t('Lịch sử biến đổi tự dạng', 'Script Evolutionary Lineage')}
                    </div>

                    {activeEntry.ancientSvg ? (
                      <>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="p-2.5 rounded-md bg-surface-container-low flex flex-col items-center">
                            <svg
                              viewBox="0 0 64 64"
                              className="w-11 h-11 text-outline"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-label={
                                isVi
                                  ? activeEntry.ancientSvg.oracleCaptionVi
                                  : activeEntry.ancientSvg.oracleCaptionEn
                              }
                            >
                              {activeEntry.ancientSvg.oraclePaths.map((d, i) => (
                                <path key={i} d={d} />
                              ))}
                            </svg>
                            <div className="text-[10px] text-outline mt-1">
                              {t('Giáp cốt', 'Oracle')}
                            </div>
                          </div>

                          <div className="p-2.5 rounded-md bg-surface-container-low flex flex-col items-center">
                            <svg
                              viewBox="0 0 64 64"
                              className="w-11 h-11 text-secondary"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-label={
                                isVi
                                  ? activeEntry.ancientSvg.sealCaptionVi
                                  : activeEntry.ancientSvg.sealCaptionEn
                              }
                            >
                              {activeEntry.ancientSvg.sealPaths.map((d, i) => (
                                <path key={i} d={d} />
                              ))}
                            </svg>
                            <div className="text-[10px] text-outline mt-1">
                              {t('Triện thư', 'Seal Script')}
                            </div>
                          </div>

                          <div className="p-2.5 rounded-md bg-primary-fixed/30 border border-primary/25 flex flex-col items-center justify-center">
                            <div className="font-serif text-3xl font-bold text-primary leading-none h-11 flex items-center">
                              {activeEntry.char}
                            </div>
                            <div className="text-[10px] text-primary font-semibold mt-1">
                              {t('Tân tự thể', 'Shinjitai')}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {isVi
                            ? activeEntry.coreItem?.lineageNoteVi ??
                              activeEntry.ancientSvg.sealCaptionVi
                            : activeEntry.coreItem?.lineageNote ??
                              activeEntry.ancientSvg.sealCaptionEn}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2.5 text-center">
                          <div className="p-3 rounded-md bg-surface-container-low flex flex-col items-center justify-center">
                            <div className="font-serif text-3xl font-bold text-secondary">
                              {activeEntry.kyujitai ?? activeEntry.radicalNormalized}
                            </div>
                            <div className="text-[10px] text-outline mt-1">
                              {activeEntry.kyujitai
                                ? t('Cựu tự thể (旧字体)', 'Kyūjitai (旧字体)')
                                : t('Bộ thủ gốc', 'Root Radical')}
                            </div>
                          </div>
                          <div className="p-3 rounded-md bg-primary-fixed/30 border border-primary/25 flex flex-col items-center justify-center">
                            <div className="font-serif text-3xl font-bold text-primary">
                              {activeEntry.char}
                            </div>
                            <div className="text-[10px] text-primary font-semibold mt-1">
                              {t('Tân tự thể (新字体)', 'Shinjitai (新字体)')}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {activeEntry.kyujitai
                            ? t(
                                `Chữ 「${activeEntry.char}」 được chuẩn hóa từ Cựu tự thể 「${activeEntry.kyujitai}」 trong cải cách tự dạng Nhật Bản hiện đại.`,
                                `「${activeEntry.char}」 is the modern standardized form (Shinjitai) simplified from traditional Kyūjitai 「${activeEntry.kyujitai}」.`
                              )
                            : t(
                                `Chữ 「${activeEntry.char}」 giữ nguyên tự dạng truyền thống dưới bộ thủ ${activeEntry.radicalNormalized} (${activeEntry.radicalLabelVi}).`,
                                `「${activeEntry.char}」 retains its traditional form under radical ${activeEntry.radicalNormalized} (${activeEntry.radicalLabelEn}).`
                              )}
                        </p>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'lexicon' && (
                  <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-2.5">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                      {t('Tra nhanh âm đọc', 'Quick Reading Reference')}
                    </div>
                    <div className="text-sm font-serif font-bold text-on-surface">
                      {activeEntry.char} — {isVi ? activeEntry.meaningVi : activeEntry.meaningEn}
                    </div>
                    <div className="text-xs text-primary">
                      On: <strong>{activeEntry.onyomi}</strong>
                    </div>
                    <div className="text-xs text-secondary">
                      Kun: <strong>{activeEntry.kunyomi}</strong>
                    </div>
                  </div>
                )}

                {renderSrsCard(activeTab === 'strokes')}
              </aside>

              {/* Right 8 Cols: Distinct View per Active Tab */}
              <div className="lg:col-span-8 space-y-5">
                {/* TAB: PHÂN TÍCH NÉT (DISSECTION) */}
                {activeTab === 'dissection' && (
                  <>
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-center gap-5">
                          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xs bg-surface-container-low border-2 border-outline-variant/55 flex items-center justify-center shrink-0 overflow-hidden">
                            <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-outline-variant/50" />
                            <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-outline-variant/50" />
                            <span className="relative font-serif text-5xl sm:text-6xl font-bold text-on-surface">
                              {activeEntry.char}
                            </span>
                          </div>

                          <div>
                            <div className="text-xs font-mono text-outline tabular-nums">
                              <span className="font-bold text-primary">{activeEntry.jlpt}</span>
                              {' · '}
                              {t(`Bài ${activeEntry.lesson}`, `Lesson ${activeEntry.lesson}`)}
                              {' · '}
                              {activeEntry.strokes} {t('Nét', 'Strokes')}
                              {activeEntry.kyujitai ? ` · 旧字体 ${activeEntry.kyujitai}` : ''}
                            </div>
                            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                              {isVi ? activeEntry.meaningVi : activeEntry.meaningEn}
                            </h2>
                            <div className="text-xs text-on-surface-variant mt-1">
                              {activeEntry.radicalNumber
                                ? t(
                                    `Bộ #${activeEntry.radicalNumber}:`,
                                    `Radical #${activeEntry.radicalNumber}:`
                                  )
                                : t('Bộ thủ:', 'Radical:')}{' '}
                              <span className="font-serif font-bold text-primary">
                                {activeEntry.radicalNormalized}
                              </span>{' '}
                              ({isVi ? activeEntry.radicalLabelVi : activeEntry.radicalLabelEn})
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              speakJapanese(
                                activeEntry.compounds[0]?.word ?? activeEntry.char
                              )
                            }
                            className="p-2.5 rounded-md bg-surface-container-low hover:bg-surface-container text-secondary cursor-pointer"
                            title={t('Nghe phát âm', 'Speak reading')}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleBookmarkKanji(activeEntry.char)}
                            className={`p-2.5 rounded-md border transition-colors cursor-pointer ${
                              isBookmarked
                                ? 'bg-primary-fixed/40 border-primary text-primary'
                                : 'bg-surface-container-low border-on-surface/10 text-outline'
                            }`}
                            title={t('Đánh dấu Kanji', 'Bookmark Kanji')}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUserTab('strokes');
                              setOverriddenTabForChar(activeEntry.char);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/45 cursor-pointer whitespace-nowrap"
                          >
                            <PenTool className="w-3.5 h-3.5 text-primary" />
                            <span>{t('Luyện viết nét', 'Practice')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUserTab('mindmap');
                              setOverriddenTabForChar(activeEntry.char);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-secondary/45 cursor-pointer whitespace-nowrap"
                          >
                            <GitFork className="w-3.5 h-3.5 text-secondary" />
                            <span>{t('Sơ đồ kết nối', 'Mindmap')}</span>
                          </button>
                        </div>
                      </div>

                      {/* Mnemonic + Chiết tự cấu tạo */}
                      <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 space-y-3">
                        {activeEntry.coreItem && (
                          <div className="text-sm font-serif font-bold text-primary">
                            {isVi
                              ? activeEntry.coreItem.mnemonicHeadlineVi ??
                                activeEntry.coreItem.mnemonicHeadline
                              : activeEntry.coreItem.mnemonicHeadline}
                          </div>
                        )}
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {isVi ? activeEntry.mnemonicVi : activeEntry.mnemonicEn}
                        </p>

                        {activeEntry.coreItem ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {activeEntry.coreItem.components.map((comp) => (
                              <div
                                key={comp.glyph}
                                className="p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3"
                              >
                                <span
                                  className={`font-serif text-2xl font-bold w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                    comp.accent === 'primary'
                                      ? 'bg-primary-fixed/40 text-primary'
                                      : 'bg-secondary-fixed/40 text-secondary'
                                  }`}
                                >
                                  {comp.glyph}
                                </span>
                                <div>
                                  <div className="text-[10px] font-mono text-outline uppercase">
                                    {isVi ? comp.badgeVi ?? comp.badge : comp.badge}
                                  </div>
                                  <div className="text-xs font-semibold text-on-surface">
                                    {isVi ? comp.readingVi ?? comp.reading : comp.reading}
                                  </div>
                                  <div className="text-[11px] text-outline">
                                    {isVi ? comp.noteVi ?? comp.note : comp.note}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div className="p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3">
                              <span className="font-serif text-2xl font-bold w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-primary-fixed/40 text-primary">
                                {activeEntry.radicalNormalized}
                              </span>
                              <div>
                                <div className="text-[10px] font-mono text-outline uppercase">
                                  {activeEntry.radicalNumber
                                    ? t(`Bộ thủ #${activeEntry.radicalNumber}`, `Radical #${activeEntry.radicalNumber}`)
                                    : t('Bộ thủ biểu nghĩa', 'Semantic Radical')}
                                </div>
                                <div className="text-xs font-semibold text-on-surface">
                                  {isVi ? activeEntry.radicalLabelVi : activeEntry.radicalLabelEn}
                                </div>
                                <div className="text-[11px] text-outline">
                                  {t('Xác định trường nghĩa cốt lõi của chữ', 'Anchors the core semantic domain')}
                                </div>
                              </div>
                            </div>

                            {activeEntry.phoneticFamily ? (
                              <div className="p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3">
                                <span className="font-serif text-2xl font-bold w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-secondary-fixed/40 text-secondary">
                                  {activeEntry.phoneticFamily.primitive}
                                </span>
                                <div>
                                  <div className="text-[10px] font-mono text-outline uppercase">
                                    {t('Thành phần biểu âm', 'Phonetic Component')}
                                  </div>
                                  <div className="text-xs font-semibold text-on-surface">
                                    {activeEntry.phoneticFamily.onyomi} ·{' '}
                                    {isVi
                                      ? activeEntry.phoneticFamily.meaningVi
                                      : activeEntry.phoneticFamily.meaningEn}
                                  </div>
                                  <div className="text-[11px] text-outline">
                                    {t(
                                      `Nhóm đồng âm: ${activeEntry.phoneticFamily.chars.join(' · ')}`,
                                      `Phonetic series: ${activeEntry.phoneticFamily.chars.join(' · ')}`
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3">
                                <span className="font-serif text-xl font-bold w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-secondary-fixed/40 text-secondary">
                                  {activeEntry.kyujitai ?? `${activeEntry.strokes}画`}
                                </span>
                                <div>
                                  <div className="text-[10px] font-mono text-outline uppercase">
                                    {activeEntry.kyujitai
                                      ? t('Cựu tự thể đối chiếu', 'Historical Kyūjitai')
                                      : t('Chuẩn nét KanjiVG', 'KanjiVG Vector Structure')}
                                  </div>
                                  <div className="text-xs font-semibold text-on-surface tabular-nums">
                                    {activeEntry.strokes} {t('nét viết tiêu chuẩn', 'standard strokes')}
                                  </div>
                                  <div className="text-[11px] text-outline">
                                    {t(`Giáo trình ${activeEntry.jlpt} · Bài ${activeEntry.lesson}`, `${activeEntry.jlpt} Curriculum · Lesson ${activeEntry.lesson}`)}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* On-yomi & Kun-yomi */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-md bg-primary-fixed/20 border border-primary/20 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase">
                            <span className="text-primary font-bold">
                              {t('Âm On (音読み)', 'On-yomi (音読み)')}
                            </span>
                            <span className="text-outline">
                              {activeEntry.coreItem
                                ? isVi
                                  ? activeEntry.coreItem.onyomi.noteVi ?? activeEntry.coreItem.onyomi.note
                                  : activeEntry.coreItem.onyomi.note
                                : t('Âm Hán-Nhật (Từ ghép)', 'Sino-Japanese Reading')}
                            </span>
                          </div>
                          <div className="font-serif text-2xl font-bold text-on-surface">
                            {activeEntry.onyomi}
                          </div>
                          {activeEntry.coreItem && (
                            <>
                              <div className="text-xs text-on-surface-variant">
                                {isVi
                                  ? activeEntry.coreItem.onyomi.romajiVi ??
                                    activeEntry.coreItem.onyomi.romaji
                                  : activeEntry.coreItem.onyomi.romaji}
                              </div>
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {activeEntry.coreItem.onyomi.compounds.map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => speakJapanese(c.split(' ')[0])}
                                    className="text-[11px] px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-outline-variant/25 font-serif hover:border-primary cursor-pointer"
                                  >
                                    {c}
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>

                        <div className="p-4 rounded-md bg-secondary-fixed/25 border border-secondary/20 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase">
                            <span className="text-secondary font-bold">
                              {t('Âm Kun (訓読み)', 'Kun-yomi (訓読み)')}
                            </span>
                            <span className="text-outline">
                              {activeEntry.coreItem
                                ? isVi
                                  ? activeEntry.coreItem.kunyomi.noteVi ?? activeEntry.coreItem.kunyomi.note
                                  : activeEntry.coreItem.kunyomi.note
                                : t('Âm thuần Nhật', 'Native Japanese Reading')}
                            </span>
                          </div>
                          <div className="font-serif text-2xl font-bold text-on-surface">
                            {activeEntry.kunyomi}
                          </div>
                          {activeEntry.coreItem && (
                            <>
                              <div className="text-xs text-on-surface-variant">
                                {isVi
                                  ? activeEntry.coreItem.kunyomi.romajiVi ??
                                    activeEntry.coreItem.kunyomi.romaji
                                  : activeEntry.coreItem.kunyomi.romaji}
                              </div>
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {activeEntry.coreItem.kunyomi.compounds.map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => speakJapanese(c.split(' ')[0])}
                                    className="text-[11px] px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-outline-variant/25 font-serif hover:border-secondary cursor-pointer"
                                  >
                                    {c}
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Confusable Kanji Comparison Strip (類似漢字) */}
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-700" />
                          <h3 className="font-serif text-base font-bold text-on-surface">
                            {t('So sánh cặp Kanji dễ nhầm lẫn (類似漢字)', 'Confusable Kanji Comparison (類似漢字)')}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setUserTab('lexicon');
                            setOverriddenTabForChar(activeEntry.char);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <span>{t('Xem Từ ghép', 'View Compounds')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {activeEntry.confusables.length === 0 ? (
                        <p className="text-xs text-outline">
                          {t(
                            `Chữ 「${activeEntry.char}」 có hình khối khá đặc trưng; xem thêm các chữ cùng bộ thủ ${activeEntry.radicalNormalized} trong Sơ đồ kết nối.`,
                            `「${activeEntry.char}」 has a distinct silhouette; explore same-radical peers (${activeEntry.radicalNormalized}) in the Mindmap.`
                          )}
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {activeEntry.confusables.map((grp, gIdx) => (
                            <div
                              key={gIdx}
                              className="p-3.5 rounded-md bg-surface-container-low border border-amber-600/25 space-y-2.5"
                            >
                              <div className="flex flex-wrap gap-2">
                                {grp.chars.map((twinChar) => {
                                  const twin = catalog.find((c) => c.char === twinChar);
                                  const isCurr = twinChar === activeEntry.char;
                                  return (
                                    <button
                                      key={twinChar}
                                      type="button"
                                      onClick={() => {
                                        if (!isCurr && twin) {
                                          selectCatalogKanji(twin.char);
                                        }
                                      }}
                                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs transition-colors ${
                                        isCurr
                                          ? 'bg-primary-fixed/40 border-primary text-primary font-semibold'
                                          : twin
                                            ? 'bg-surface-container-lowest border-on-surface/15 hover:border-primary text-on-surface cursor-pointer'
                                            : 'bg-surface-container-lowest border-on-surface/10 text-outline'
                                      }`}
                                    >
                                      <span className="font-serif text-lg font-bold">
                                        {twinChar}
                                      </span>
                                      {twin && (
                                        <span className="text-on-surface-variant">
                                          {(isVi ? twin.meaningVi : twin.meaningEn).split('/')[0]}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                              <p className="text-xs text-on-surface-variant leading-relaxed">
                                {isVi ? grp.tipVi : grp.tipEn}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* TAB: TẬP VIẾT NÉT (STROKES - CANVAS ABOVE THE FOLD!) */}
                {activeTab === 'strokes' && (
                  <>
                    {/* Compact 1-row Active Kanji Banner */}
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xs bg-surface-container-low border border-on-surface/15 flex items-center justify-center font-serif text-3xl font-bold text-primary shrink-0">
                          {activeEntry.char}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-on-surface">
                            {isVi ? activeEntry.meaningVi : activeEntry.meaningEn}
                          </div>
                          <div className="text-xs text-outline font-mono tabular-nums">
                            On: {activeEntry.onyomi} · Kun: {activeEntry.kunyomi} · {activeEntry.strokes}{' '}
                            {t('nét', 'strokes')} · {activeEntry.jlpt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            speakJapanese(activeEntry.compounds[0]?.word ?? activeEntry.char)
                          }
                          className="p-2 rounded-md bg-surface-container-low hover:bg-surface-container text-secondary cursor-pointer"
                          title={t('Nghe phát âm', 'Play audio')}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBookmarkKanji(activeEntry.char)}
                          className={`p-2 rounded-md border cursor-pointer ${
                            isBookmarked
                              ? 'bg-primary-fixed/40 border-primary text-primary'
                              : 'bg-surface-container-low border-on-surface/10 text-outline'
                          }`}
                          title={t('Đánh dấu', 'Bookmark')}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setUserTab('dissection');
                            setOverriddenTabForChar(activeEntry.char);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-secondary" />
                          <span>{t('Chiết tự', 'Dissect')}</span>
                        </button>
                      </div>
                    </div>

                    {/* Promoted Above-the-fold KanjiVG Canvas */}
                    <KanjiVgSandbox
                      char={activeEntry.char}
                      lessonNumber={activeEntry.lesson}
                      expectedStrokesFallback={activeEntry.strokes}
                      onGraded={(gradedChar, score) => {
                        if (score >= 60 && activeEntry.lesson >= 1) {
                          markKanjiPracticed(gradedChar, activeEntry.lesson);
                        }
                      }}
                    />

                    {/* Balance Critique + Stroke Steps Guide */}
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                          {t('Quy tắc cân bằng & Trọng tâm nét chữ', 'Calligraphic Balance & Proportions')}
                        </div>
                        <p className="text-xs text-on-surface-variant leading-relaxed mt-1.5">
                          {isVi ? activeEntry.balanceTipVi : activeEntry.balanceTipEn}
                        </p>
                      </div>

                      {activeEntry.coreItem?.strokeSteps &&
                        activeEntry.coreItem.strokeSteps.length > 0 && (
                          <div className="pt-2 border-t border-outline-variant/15 space-y-2">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                              {t('Trình tự từng nét tiêu chuẩn', 'Step-by-Step Stroke Sequence')}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                              {activeEntry.coreItem.strokeSteps.map((st) => (
                                <div
                                  key={st.step}
                                  className="p-2 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-center gap-2"
                                >
                                  <span className="text-[10px] font-mono font-bold text-primary tabular-nums">
                                    #{st.step}
                                  </span>
                                  <span className="font-serif text-base font-bold text-on-surface">
                                    {st.symbol}
                                  </span>
                                  <span className="text-[11px] text-outline truncate">
                                    {isVi ? st.labelVi ?? st.label : st.label}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  </>
                )}

                {/* TAB: TỪ GHÉP (LEXICON & COMPOUNDS) */}
                {activeTab === 'lexicon' && (
                  <div className="space-y-5">
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xs bg-surface-container-low border border-on-surface/15 flex items-center justify-center font-serif text-4xl font-bold text-primary shrink-0">
                          {activeEntry.char}
                        </div>
                        <div>
                          <div className="text-xs font-mono text-outline tabular-nums">
                            {activeEntry.jlpt} · {t(`Bài ${activeEntry.lesson}`, `Lesson ${activeEntry.lesson}`)} ·{' '}
                            {activeEntry.compounds.length} {t('từ ghép', 'compounds')}
                          </div>
                          <h2 className="font-serif text-xl font-bold text-on-surface">
                            {t(
                              `Kho từ ghép & Ngữ cảnh của 「${activeEntry.char}」`,
                              `Compounds & Contextual Lexicon for 「${activeEntry.char}」`
                            )}
                          </h2>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {activeEntry.compounds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => queueAllCompoundsToSrs(activeEntry)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>
                              {t(
                                `Nạp tất cả (${activeEntry.compounds.length}) vào SRS`,
                                `Queue All (${activeEntry.compounds.length}) to SRS`
                              )}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-base font-bold text-on-surface">
                          {t('Từ ghép trọng tâm (熟語)', 'Essential Compounds (熟語)')}
                        </h3>
                        <Sparkles className="w-4 h-4 text-secondary" />
                      </div>

                      {activeEntry.compounds.length === 0 ? (
                        <div className="p-6 rounded-md bg-surface-container-low text-center space-y-2">
                          <div className="flex items-center justify-center gap-2 text-xs text-outline">
                            {hydratingAll && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>
                              {hydratingAll
                                ? t(
                                    'Đang tải danh sách từ ghép từ gói bài học...',
                                    'Hydrating compounds from lesson pack...'
                                  )
                                : t(
                                    `Chưa có từ ghép riêng cho 「${activeEntry.char}」 trong bài học này. Xem mạng lưới liên kết chữ trong Sơ đồ kết nối.`,
                                    `No standalone compounds listed for 「${activeEntry.char}」 yet.`
                                  )}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {activeEntry.compounds.map((comp) => {
                            const inSrs = srsCards.some((c) => c.front === comp.word);
                            return (
                              <div
                                key={comp.word}
                                className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-baseline gap-2">
                                    <span className="font-serif text-xl font-bold text-on-surface">
                                      {comp.word}
                                    </span>
                                    {showFurigana && (
                                      <span className="text-xs font-medium text-secondary">
                                        {comp.reading}
                                      </span>
                                    )}
                                    {showRomaji && comp.romaji && (
                                      <span className="text-[11px] font-mono text-outline">
                                        [{comp.romaji}]
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs font-semibold text-on-surface-variant mt-1">
                                    {isVi ? comp.meaningVi : comp.meaningEn}
                                  </div>
                                  {(comp.breakdownVi || comp.breakdownEn) && (
                                    <div className="text-[11px] font-mono text-outline mt-1">
                                      {isVi
                                        ? comp.breakdownVi ?? comp.breakdownEn
                                        : comp.breakdownEn}
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => speakJapanese(comp.word)}
                                    className="p-2 rounded-md bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary cursor-pointer"
                                    aria-label={t(`Nghe từ ${comp.word}`, `Listen to ${comp.word}`)}
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={inSrs}
                                    onClick={() => queueCompoundWordToSrs(comp, activeEntry)}
                                    className="px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-primary text-on-primary disabled:opacity-45 cursor-pointer whitespace-nowrap"
                                  >
                                    {inSrs ? t('Đã có SRS', 'In SRS') : t('+ SRS', '+ SRS')}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {activeEntry.coreItem && (
                      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="text-[11px] font-mono uppercase text-primary font-bold">
                            {t('Từ ghép theo Âm On', 'On-yomi Usage')} · {activeEntry.onyomi}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {activeEntry.coreItem.onyomi.compounds.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => speakJapanese(c.split(' ')[0])}
                                className="px-2.5 py-1 rounded-sm bg-surface-container-low border border-outline-variant/20 text-xs font-serif hover:border-primary cursor-pointer"
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-[11px] font-mono uppercase text-secondary font-bold">
                            {t('Từ & Động từ theo Âm Kun', 'Kun-yomi Usage')} · {activeEntry.kunyomi}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {activeEntry.coreItem.kunyomi.compounds.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => speakJapanese(c.split(' ')[0])}
                                className="px-2.5 py-1 rounded-sm bg-surface-container-low border border-outline-variant/20 text-xs font-serif hover:border-secondary cursor-pointer"
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
