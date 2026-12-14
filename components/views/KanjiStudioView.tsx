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
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { JlptLevel, RubySegment } from '@/lib/koto-data';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { KanjiVgSandbox } from '@/components/KanjiVgSandbox';
import { GuidedNextStepBar } from '@/components/GuidedNextStepBar';
import { KanjiQuickSelfTest, WritingMasterySummary } from '@/components/KanjiQuickSelfTest';
import { KanjiMindmapPanel } from '@/components/KanjiMindmapPanel';
import { HenTsukuriDiagram } from '@/components/HenTsukuriDiagram';
import { RubyText } from '@/components/RubyText';
import { preloadKanjiVgForLesson } from '@/lib/kanjivg-scorer';
import { loadMinnaLessonPack } from '@/lib/minna/loader';
import { loadAllN5Lessons } from '@/lib/minna/n5-engine';
import { MinnaLessonPack } from '@/lib/minna-types';
import {
  analyzeCompoundReadingTraits,
  buildKanjiSrsIndex,
  buildMergedKanjiCatalog,
  getKanjiSrsStatus,
  HEN_TSUKURI_META,
  isKnownRadicalKey,
  KANGXI_BY_KEY,
  PHONETIC_FAMILIES,
  RADICAL_FAMILIES,
  RADICAL_OTHER_KEY,
  resolveKanjiMeaningSnippet,
  UnifiedKanjiEntry,
} from '@/lib/kanji-knowledge';
import {
  extractKanjiComponents,
  getAntonymsForChar,
} from '@/lib/kanji-decomposition-data';
import {
  ensureJoyoCompoundsForChar,
  getJoyoVocabVersion,
  preloadAllJoyoVocabPacks,
  subscribeJoyoVocabUpdates,
} from '@/lib/kanji-vocab-loader';

type KanjiTab = 'minna' | 'dissection' | 'strokes' | 'lexicon' | 'matrix' | 'mindmap';
type CatalogTierFilter = 'joyo' | 'curriculum';
type JlptFilter = 'all' | JlptLevel;
type SrsStatusFilter = 'all' | 'mastered' | 'learning' | 'unqueued' | 'needs-blind';
type SortMode = 'lesson' | 'weakest' | 'strokes-asc' | 'jlpt';
type MatrixViewMode = 'grid' | 'phonetic';

const ROSTER_PAGE_SIZE = 36;
const MATRIX_PAGE_SIZE = 48;
const SRS_BATCH_MAX = 25;
const JLPT_ORDER: Record<JlptLevel, number> = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };

function buildCompoundRubySegments(
  word: string,
  reading: string,
  showRuby: boolean
): RubySegment[] {
  if (!showRuby || !reading || word === reading) {
    return [{ text: word }];
  }
  const okuriMatch = word.match(/^([\u4e00-\u9faf々]+)([\u3040-\u309f]+)$/);
  if (okuriMatch && reading.endsWith(okuriMatch[2])) {
    const stemReading = reading.slice(0, reading.length - okuriMatch[2].length);
    if (stemReading) {
      return [{ text: okuriMatch[1], rt: stemReading }, { text: okuriMatch[2] }];
    }
  }
  return [{ text: word, rt: reading }];
}

export function KanjiStudioView() {
  const {
    activeLessonNumber,
    setActiveLessonNumber,
    selectedKanjiChar,
    openKanji,
    returnRouteContext,
    clearReturnRouteContext,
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

  const [activeTab, setActiveTab] = useState<KanjiTab>('minna');
  const [tierChoice, setTierChoice] = useState<'core' | 'deep' | 'all'>('core');
  const [tierOverrideForChar, setTierOverrideForChar] = useState<string | null>(null);

  // Unified N5-N1 Catalog Filters, Sort & Hydration
  const [catalogTier, setCatalogTier] = useState<CatalogTierFilter>('joyo');
  const [searchQuery, setSearchQuery] = useState('');
  const [jlptFilter, setJlptFilter] = useState<JlptFilter>('all');
  const [srsFilter, setSrsFilter] = useState<SrsStatusFilter>('all');
  const [radicalFilter, setRadicalFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('lesson');
  const [showAllRadicalsRibbon, setShowAllRadicalsRibbon] = useState(false);
  const [hideCompoundFurigana, setHideCompoundFurigana] = useState(false);
  const [rosterLimit, setRosterLimit] = useState(ROSTER_PAGE_SIZE);
  const [matrixLimit, setMatrixLimit] = useState(MATRIX_PAGE_SIZE);
  const [matrixViewMode, setMatrixViewMode] = useState<MatrixViewMode>('grid');
  const [selfTestOpen, setSelfTestOpen] = useState(false);

  const [hydratedPacksMap, setHydratedPacksMap] = useState<Record<number, MinnaLessonPack>>({});
  const [allPacksHydrated, setAllPacksHydrated] = useState(false);
  const hydrationStartedRef = useRef(false);
  const joyoVocabPreloadedRef = useRef(false);
  const [joyoVocabVersion, setJoyoVocabVersion] = useState(() => getJoyoVocabVersion());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => subscribeJoyoVocabUpdates(() => setJoyoVocabVersion(getJoyoVocabVersion())), []);

  const hydratedPacks = useMemo(() => Object.values(hydratedPacksMap), [hydratedPacksMap]);
  const catalog = useMemo(
    () => buildMergedKanjiCatalog(hydratedPacks, joyoVocabVersion),
    [hydratedPacks, joyoVocabVersion]
  );
  const curriculumCatalog = useMemo(
    () => catalog.filter((c) => c.sourceTier !== 'joyo_extended'),
    [catalog]
  );
  const tieredCatalog = useMemo(
    () => (catalogTier === 'curriculum' ? curriculumCatalog : catalog),
    [catalogTier, curriculumCatalog, catalog]
  );
  const catalogByChar = useMemo(() => {
    const map = new Map<string, UnifiedKanjiEntry>();
    for (const item of catalog) map.set(item.char, item);
    return map;
  }, [catalog]);

  const kanjiSrsIndex = useMemo(() => buildKanjiSrsIndex(srsCards), [srsCards]);
  const vocabSrsFrontSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of srsCards) {
      if (c.kind === 'vocab') set.add(c.front);
    }
    return set;
  }, [srsCards]);

  // Build O(1) Writing Mastery Map across all lesson stats
  const writingMasteryMap = useMemo(() => {
    const map = new Map<string, WritingMasterySummary>();
    for (const stat of Object.values(lessonStats)) {
      for (const ch of stat.kanjiTracedChars ?? []) {
        const curr = map.get(ch) ?? { traced: false, blindPassed: false, bestScore: 0 };
        curr.traced = true;
        map.set(ch, curr);
      }
      for (const ch of stat.kanjiBlindPassedChars ?? []) {
        const curr = map.get(ch) ?? { traced: false, blindPassed: false, bestScore: 0 };
        curr.blindPassed = true;
        map.set(ch, curr);
      }
      for (const [ch, sc] of Object.entries(stat.kanjiBestScores ?? {})) {
        const curr = map.get(ch) ?? { traced: false, blindPassed: false, bestScore: 0 };
        curr.bestScore = Math.max(curr.bestScore, sc);
        if (sc >= 60) curr.traced = true;
        map.set(ch, curr);
      }
      for (const ch of stat.kanjiPracticedChars ?? []) {
        const curr = map.get(ch) ?? { traced: false, blindPassed: false, bestScore: 0 };
        if (curr.bestScore >= 60) curr.traced = true;
        map.set(ch, curr);
      }
    }
    return map;
  }, [lessonStats]);

  const minnaKanjiList = pack?.kanji ?? [];
  const coreKanjiList = minnaKanjiList.filter((k) => (k.tier ?? 'core') === 'core');
  const deepKanjiList = minnaKanjiList.filter((k) => k.tier === 'deep');
  const hasDeepKanji = deepKanjiList.length > 0;

  const deepLinkedKanji = minnaKanjiList.find((k) => k.char === selectedKanjiChar) ?? null;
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

  const activeMinnaKanji =
    tierScopedKanjiList.find((k) => k.char === selectedKanjiChar) ??
    tierScopedKanjiList[0] ??
    null;

  const practicedLessonKanji =
    lessonStats[String(activeLessonNumber)]?.kanjiPracticedChars ?? [];

  const handleKanjiGraded = (
    gradedChar: string,
    score: number,
    meta: { isBlind: boolean; lessonNum: number; total?: number }
  ) => {
    const targetLesson = meta.lessonNum >= 1 ? meta.lessonNum : 0;
    recordLessonSkillProgress(targetLesson, {
      kanjiPracticedChar: score >= 60 ? gradedChar : undefined,
      kanjiTracedChar: !meta.isBlind && score >= 60 ? gradedChar : undefined,
      kanjiBlindPassedChar: meta.isBlind && score >= 75 ? gradedChar : undefined,
      kanjiStrokeScore: { char: gradedChar, score },
      kanjiTotal: meta.lessonNum >= 1 ? meta.total : undefined,
    });
  };

  // Pre-filter by Search, standard JLPT (`officialJlpt`), and SRS/Writing Status
  const preRadicalCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tieredCatalog.filter((entry) => {
      if (jlptFilter !== 'all' && entry.officialJlpt !== jlptFilter) return false;
      if (srsFilter !== 'all') {
        if (srsFilter === 'needs-blind') {
          if (writingMasteryMap.get(entry.char)?.blindPassed) return false;
        } else {
          const st = getKanjiSrsStatus(entry.char, kanjiSrsIndex, nowMs).status;
          if (srsFilter === 'mastered' && st !== 'mastered') return false;
          if (srsFilter === 'learning' && st !== 'learning' && st !== 'due') return false;
          if (srsFilter === 'unqueued' && st !== 'unqueued') return false;
        }
      }
      if (!q) return true;
      const matchesLesson = entry.appearances.some(
        (app) =>
          `l${String(app.lesson).padStart(2, '0')}` === q ||
          `l${app.lesson}` === q ||
          `bài ${app.lesson}` === q
      );
      return (
        entry.char.includes(q) ||
        entry.meaningEn.toLowerCase().includes(q) ||
        entry.meaningVi.toLowerCase().includes(q) ||
        entry.hanViet.toLowerCase().includes(q) ||
        entry.onyomi.toLowerCase().includes(q) ||
        entry.kunyomi.toLowerCase().includes(q) ||
        entry.radical.toLowerCase().includes(q) ||
        matchesLesson
      );
    });
  }, [tieredCatalog, searchQuery, jlptFilter, srsFilter, kanjiSrsIndex, writingMasteryMap, nowMs]);

  const { radicalCounts, otherRadicalCount } = useMemo(() => {
    const counts = new Map<string, number>();
    let otherCount = 0;
    for (const entry of preRadicalCatalog) {
      const k = entry.radicalNormalized;
      counts.set(k, (counts.get(k) ?? 0) + 1);
      if (!isKnownRadicalKey(k)) {
        otherCount++;
      }
    }
    return { radicalCounts: counts, otherRadicalCount: otherCount };
  }, [preRadicalCatalog]);

  const filteredCatalog = useMemo(() => {
    const base =
      radicalFilter === 'all'
        ? preRadicalCatalog
        : radicalFilter === RADICAL_OTHER_KEY
          ? preRadicalCatalog.filter((entry) => !isKnownRadicalKey(entry.radicalNormalized))
          : preRadicalCatalog.filter((entry) => entry.radicalNormalized === radicalFilter);

    if (sortMode === 'lesson') {
      return [...base].sort((a, b) => {
        const la = a.lesson >= 1 ? a.lesson : 999;
        const lb = b.lesson >= 1 ? b.lesson : 999;
        return la - lb;
      });
    }
    if (sortMode === 'strokes-asc') {
      return [...base].sort((a, b) => a.strokes - b.strokes || a.lesson - b.lesson);
    }
    if (sortMode === 'jlpt') {
      return [...base].sort(
        (a, b) => JLPT_ORDER[a.officialJlpt] - JLPT_ORDER[b.officialJlpt] || a.lesson - b.lesson
      );
    }
    // sortMode === 'weakest': due/overdue -> high lapses -> not blind passed -> lowest recall -> unqueued
    return [...base].sort((a, b) => {
      const sa = getKanjiSrsStatus(a.char, kanjiSrsIndex, nowMs);
      const sb = getKanjiSrsStatus(b.char, kanjiSrsIndex, nowMs);
      const wa = writingMasteryMap.get(a.char);
      const wb = writingMasteryMap.get(b.char);
      const scoreWeight = (s: typeof sa, w?: WritingMasterySummary): number => {
        if (s.status === 'due') return -1000 - s.overdueDays * 20 - s.lapses * 10;
        if (s.status === 'learning') return -500 + (s.recallPct ?? 50) - (w?.blindPassed ? 0 : 80);
        if (s.status === 'unqueued') return w?.blindPassed ? 200 : -150;
        return 500 + (s.recallPct ?? 90);
      };
      return scoreWeight(sa, wa) - scoreWeight(sb, wb);
    });
  }, [preRadicalCatalog, radicalFilter, sortMode, kanjiSrsIndex, writingMasteryMap, nowMs]);

  const activeEntry: UnifiedKanjiEntry =
    filteredCatalog.find((k) => k.char === selectedKanjiChar) ??
    catalog.find((k) => k.char === selectedKanjiChar) ??
    filteredCatalog[0] ??
    catalog[0];

  const selectCatalogKanji = (char: string) => {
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

  // Lazy-hydrate Jōyō N5-N1 bilingual compound chunks when inspecting extended Kanji or Mindmap
  useEffect(() => {
    if (activeTab === 'minna') return;
    if (
      activeEntry?.sourceTier === 'joyo_extended' &&
      activeEntry.vocabPackId &&
      activeEntry.compounds.length === 0
    ) {
      void ensureJoyoCompoundsForChar(activeEntry.char, activeEntry.vocabPackId);
    }
    if (activeTab === 'mindmap' && !joyoVocabPreloadedRef.current) {
      joyoVocabPreloadedRef.current = true;
      void preloadAllJoyoVocabPacks();
    }
  }, [activeTab, activeEntry]);

  const activeSrsMeta = useMemo(
    () => getKanjiSrsStatus(activeEntry.char, kanjiSrsIndex, nowMs),
    [activeEntry.char, kanjiSrsIndex, nowMs]
  );

  const activeWriting = writingMasteryMap.get(activeEntry.char);

  const matrixStats = useMemo(() => {
    let mastered = 0;
    let inReview = 0;
    let unqueued = 0;
    let blindPassed = 0;
    let traced = 0;
    for (const item of filteredCatalog) {
      const st = getKanjiSrsStatus(item.char, kanjiSrsIndex, nowMs).status;
      if (st === 'mastered') mastered++;
      else if (st === 'unqueued') unqueued++;
      else inReview++;
      const w = writingMasteryMap.get(item.char);
      if (w?.blindPassed) blindPassed++;
      if (w?.traced) traced++;
    }
    const total = filteredCatalog.length;
    const masteredPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    const blindPct = total > 0 ? Math.round((blindPassed / total) * 100) : 0;
    return { total, mastered, inReview, unqueued, masteredPct, blindPassed, traced, blindPct };
  }, [filteredCatalog, kanjiSrsIndex, writingMasteryMap, nowMs]);

  const jlptTrackStats = useMemo(() => {
    const levels: JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
    return levels.map((lvl) => {
      let total = 0;
      let mastered = 0;
      let inReview = 0;
      let blindPassed = 0;
      for (const item of tieredCatalog) {
        if (item.officialJlpt !== lvl) continue;
        total++;
        const st = getKanjiSrsStatus(item.char, kanjiSrsIndex, nowMs).status;
        if (st === 'mastered') mastered++;
        else if (st !== 'unqueued') inReview++;
        if (writingMasteryMap.get(item.char)?.blindPassed) blindPassed++;
      }
      const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
      return { level: lvl, total, mastered, inReview, blindPassed, pct };
    });
  }, [tieredCatalog, kanjiSrsIndex, writingMasteryMap, nowMs]);

  const matrixPhoneticGroups = useMemo(() => {
    const filteredChars = new Set(filteredCatalog.map((c) => c.char));
    return PHONETIC_FAMILIES.map((fam) => {
      const members = fam.chars
        .map((ch) => catalogByChar.get(ch))
        .filter((e): e is UnifiedKanjiEntry => Boolean(e));
      const matchedCount = members.filter((m) => filteredChars.has(m.char)).length;
      return { fam, members, matchedCount };
    })
      .filter((g) => g.members.length >= 2 && g.matchedCount > 0)
      .sort((a, b) => b.matchedCount - a.matchedCount || b.members.length - a.members.length);
  }, [filteredCatalog, catalogByChar]);

  const isBookmarked = bookmarkedKanji.includes(activeEntry.char);
  const activeFilterCount =
    (searchQuery.trim() !== '' ? 1 : 0) +
    (jlptFilter !== 'all' ? 1 : 0) +
    (srsFilter !== 'all' ? 1 : 0) +
    (radicalFilter !== 'all' ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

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
      jlpt: entry.officialJlpt,
      context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
      lesson: entry.lesson,
      kind: 'kanji',
    });
    if (entry.lesson >= 1) {
      recordLessonSkillProgress(entry.lesson, {
        kanjiPracticedChar: entry.char,
      });
    }
  };

  const queueVocabItemToSrs = (
    item: { word: string; reading: string; meaningVi: string; meaningEn: string; breakdown?: string; lesson?: number },
    entry: UnifiedKanjiEntry
  ) => {
    addSrsCard({
      sourceId: `vocab_kanji_${entry.char}_${item.word}`,
      front: item.word,
      reading: item.reading,
      meaning: isVi ? item.meaningVi : item.meaningEn,
      jlpt: entry.officialJlpt,
      context: `${entry.char} · ${item.breakdown ?? ''}`.trim(),
      lesson: item.lesson ?? entry.lesson,
      kind: 'vocab',
    });
  };

  const combinedLexiconItems = useMemo(() => {
    const items: {
      word: string;
      reading: string;
      romaji: string;
      meaningEn: string;
      meaningVi: string;
      breakdown?: string;
      pitchType?: string;
      pos?: string;
      lesson: number;
      isJukujikun: boolean;
      hasRendaku: boolean;
      okuriganaSplit?: { stem: string; okurigana: string };
      source: 'core' | 'vocab';
    }[] = [];
    const seenWords = new Set<string>();

    const linkByWord = new Map(activeEntry.vocabLinks.map((v) => [v.word, v]));
    for (const comp of activeEntry.compounds) {
      seenWords.add(comp.word);
      const matchedLink = linkByWord.get(comp.word);
      const traits = analyzeCompoundReadingTraits(comp.word, comp.reading, activeEntry);
      items.push({
        word: comp.word,
        reading: comp.reading,
        romaji: comp.romaji,
        meaningEn: comp.meaningEn,
        meaningVi: comp.meaningVi,
        breakdown: isVi ? comp.breakdownVi ?? comp.breakdownEn : comp.breakdownEn,
        pitchType: matchedLink?.pitchType,
        pos: matchedLink?.pos,
        lesson: matchedLink?.lesson ?? activeEntry.lesson,
        isJukujikun: matchedLink?.isJukujikun ?? traits.isJukujikun,
        hasRendaku: matchedLink?.hasRendaku ?? traits.hasRendaku,
        okuriganaSplit: matchedLink?.okuriganaSplit ?? traits.okuriganaSplit,
        source: 'core',
      });
    }

    for (const v of activeEntry.vocabLinks) {
      if (seenWords.has(v.word)) continue;
      seenWords.add(v.word);
      items.push({
        word: v.word,
        reading: v.reading,
        romaji: v.romaji,
        meaningEn: v.meaningEn,
        meaningVi: v.meaningVi,
        pitchType: v.pitchType,
        pos: v.pos,
        lesson: v.lesson,
        isJukujikun: Boolean(v.isJukujikun),
        hasRendaku: Boolean(v.hasRendaku),
        okuriganaSplit: v.okuriganaSplit,
        source: 'vocab',
      });
    }

    return items;
  }, [activeEntry, isVi]);

  const unqueuedLexiconItems = useMemo(
    () => combinedLexiconItems.filter((item) => !vocabSrsFrontSet.has(item.word)),
    [combinedLexiconItems, vocabSrsFrontSet]
  );

  const queueLexiconBatchToSrs = () => {
    if (unqueuedLexiconItems.length === 0) return;
    const batch = unqueuedLexiconItems.slice(0, SRS_BATCH_MAX);
    const added = addSrsCardsBatch(
      batch.map((item) => ({
        sourceId: `vocab_kanji_${activeEntry.char}_${item.word}`,
        front: item.word,
        reading: item.reading,
        meaning: isVi ? item.meaningVi : item.meaningEn,
        jlpt: activeEntry.officialJlpt,
        context: `${activeEntry.char} · ${item.breakdown ?? ''}`.trim(),
        lesson: item.lesson,
        kind: 'vocab' as const,
      }))
    );
    showToast(
      added > 0
        ? t(
            `Đã nạp ${added} từ ghép của 「${activeEntry.char}」 vào SRS.`,
            `Queued ${added} compounds for 「${activeEntry.char}」 in SRS.`
          )
        : t(
            `Tất cả từ ghép của 「${activeEntry.char}」 đã có trong SRS.`,
            `All compounds for 「${activeEntry.char}」 are already in SRS.`
          )
    );
  };

  const unqueuedMatrixKanji = useMemo(
    () =>
      filteredCatalog.filter(
        (k) => getKanjiSrsStatus(k.char, kanjiSrsIndex, nowMs).status === 'unqueued'
      ),
    [filteredCatalog, kanjiSrsIndex, nowMs]
  );

  const queueMatrixBatchToSrs = () => {
    if (unqueuedMatrixKanji.length === 0) return;
    const batch = unqueuedMatrixKanji.slice(0, SRS_BATCH_MAX);
    const added = addSrsCardsBatch(
      batch.map((entry) => ({
        sourceId: `kanji_l${entry.lesson}_${entry.char}`,
        front: entry.char,
        reading: `${entry.onyomi} / ${entry.kunyomi}`,
        meaning: isVi ? entry.meaningVi : entry.meaningEn,
        jlpt: entry.officialJlpt,
        context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
        lesson: entry.lesson,
        kind: 'kanji' as const,
      }))
    );
    showToast(
      added > 0
        ? t(
            `Đã nạp lô ${added} Kanji vào SRS (tối đa ${SRS_BATCH_MAX} thẻ/lượt).`,
            `Batch queued ${added} Kanji to SRS (max ${SRS_BATCH_MAX}/batch).`
          )
        : t('Các chữ đang hiển thị đều đã có trong SRS.', 'Displayed Kanji are already in SRS.')
    );
  };

  const activeRadicals = useMemo(() => {
    const list = RADICAL_FAMILIES.filter((fam) => (radicalCounts.get(fam.key) ?? 0) > 0).sort(
      (a, b) => (radicalCounts.get(b.key) ?? 0) - (radicalCounts.get(a.key) ?? 0) || a.number - b.number
    );
    if (showAllRadicalsRibbon) return list;
    const base = list.slice(0, 14);
    if (
      radicalFilter !== 'all' &&
      radicalFilter !== RADICAL_OTHER_KEY &&
      !base.some((r) => r.key === radicalFilter)
    ) {
      const selectedFam = list.find((r) => r.key === radicalFilter);
      if (selectedFam) base.push(selectedFam);
    }
    return base;
  }, [radicalCounts, showAllRadicalsRibbon, radicalFilter]);

  const totalActiveRadicalCount = useMemo(
    () => RADICAL_FAMILIES.filter((fam) => (radicalCounts.get(fam.key) ?? 0) > 0).length,
    [radicalCounts]
  );

  const renderRosterCard = () => {
    const visibleItems = filteredCatalog.slice(0, rosterLimit);
    return (
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-outline tabular-nums">
            {t(
              `Danh sách Kanji (${filteredCatalog.length}/${tieredCatalog.length})`,
              `Kanji Roster (${filteredCatalog.length}/${tieredCatalog.length})`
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
                const st = getKanjiSrsStatus(k.char, kanjiSrsIndex, nowMs).status;
                const w = writingMasteryMap.get(k.char);
                return (
                  <button
                    key={k.char}
                    type="button"
                    title={`${k.char} — ${isVi ? k.meaningVi : k.meaningEn}`}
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
                      {isVi ? k.shortMeaningVi : k.shortMeaningEn}
                    </div>
                    <div className="text-[10px] font-mono text-outline tabular-nums">
                      {k.officialJlpt}
                      {w?.blindPassed ? ' · 筆✓' : ''}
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
            {t('Độ bền trí nhớ & Luyện viết', 'Memory Stability & Writing')}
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
          <div className="grid grid-cols-3 gap-2 text-xs">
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
            <div className="p-2.5 rounded-md bg-surface-container-low">
              <div className="text-[11px] text-outline">{t('Viết mù', 'Blind Write')}</div>
              <div className="font-mono font-bold text-on-surface tabular-nums mt-0.5">
                {activeWriting?.blindPassed
                  ? `✓ ${activeWriting.bestScore}%`
                  : activeWriting?.bestScore
                    ? `${activeWriting.bestScore}%`
                    : '—'}
              </div>
            </div>
          </div>
        )}

        {isQueued ? (
          <button
            type="button"
            onClick={() => setRoute('review-center')}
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

  const renderStudyLoopBar = () => {
    const loopSteps: { id: KanjiTab; num: string; label: string; onClick?: () => void }[] = [
      { id: 'dissection', num: '1', label: t('Chiết tự & Nghĩa', 'Dissect') },
      { id: 'strokes', num: '2', label: t('Tập viết nét', 'Write') },
      { id: 'lexicon', num: '3', label: t('Từ ghép & Phát âm', 'Compounds') },
      {
        id: 'matrix',
        num: '4',
        label: t('Tự kiểm tra & SRS', 'Self-Test & SRS'),
        onClick: () => {
          setActiveTab('matrix');
          setSelfTestOpen(true);
        },
      },
    ];
    return (
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-outline mr-1">
            {t('Chu trình học:', 'Study Loop:')}
          </span>
          {loopSteps.map((step, idx) => {
            const active =
              step.id === activeTab && (step.id !== 'matrix' || selfTestOpen);
            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (step.onClick) {
                      step.onClick();
                    } else {
                      setSelfTestOpen(false);
                      setActiveTab(step.id);
                    }
                  }}
                  className={`px-2 py-1 rounded-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-primary-fixed/35 text-primary font-semibold'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {step.num}. {step.label}
                </button>
                {idx < loopSteps.length - 1 && (
                  <ArrowRight className="w-3 h-3 text-outline/70 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {activeEntry.lesson >= 1 && (
          <button
            type="button"
            onClick={() => {
              setActiveLessonNumber(activeEntry.lesson);
              setActiveTab('minna');
            }}
            className="text-[11px] font-mono font-semibold text-secondary hover:underline cursor-pointer whitespace-nowrap tabular-nums"
          >
            {t(
              `Mở Bài ${String(activeEntry.lesson).padStart(2, '0')} (${activeEntry.char})`,
              `Open Lesson ${String(activeEntry.lesson).padStart(2, '0')} (${activeEntry.char})`
            )}
          </button>
        )}
      </div>
    );
  };

  const renderFilterAndSortControls = (compactPopover = false) => (
    <div className="space-y-3">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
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
              `Tìm trong ${tieredCatalog.length} Kanji (chữ, Hán Việt, nghĩa, On/Kun, Lxx)...`,
              `Search ${tieredCatalog.length} Kanji (char, meaning, On/Kun, Lxx)...`
            )}
            className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        {/* Tier Scope + Standard JLPT + SRS/Writing Status + Sort */}
        <div className="flex flex-wrap items-center gap-2">
          {!compactPopover && (
            <div
              role="group"
              aria-label={t('Phạm vi kho Kanji', 'Kanji catalog tier')}
              className="flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10"
            >
              <button
                type="button"
                onClick={() => {
                  setCatalogTier('joyo');
                  setRosterLimit(ROSTER_PAGE_SIZE);
                  setMatrixLimit(MATRIX_PAGE_SIZE);
                }}
                className={`px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  catalogTier === 'joyo'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                {t(`Toàn Jōyō (${catalog.length})`, `Full Jōyō (${catalog.length})`)}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCatalogTier('curriculum');
                  setRosterLimit(ROSTER_PAGE_SIZE);
                  setMatrixLimit(MATRIX_PAGE_SIZE);
                }}
                className={`px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  catalogTier === 'curriculum'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                {t(`Giáo trình (${curriculumCatalog.length})`, `Curriculum (${curriculumCatalog.length})`)}
              </button>
            </div>
          )}

          <div
            title={t('Lọc theo cấp độ JLPT tiêu chuẩn', 'Filter by standard JLPT level')}
            className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10"
          >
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
                {lvl === 'all' ? t('JLPT: Tất cả', 'All JLPT') : lvl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            {(
              [
                { id: 'all' as const, label: t('Mọi trạng thái', 'All') },
                { id: 'mastered' as const, label: t('Đã thuộc', 'Mastered') },
                { id: 'learning' as const, label: t('Đang ôn', 'In SRS') },
                { id: 'unqueued' as const, label: t('Chưa nạp', 'Unqueued') },
                { id: 'needs-blind' as const, label: t('Chưa viết mù', 'Needs Blind') },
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

          {!compactPopover && (
            <label className="inline-flex items-center gap-1.5 text-xs text-outline">
              <span className="font-mono text-[11px]">{t('Xếp:', 'Sort:')}</span>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="px-2.5 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface cursor-pointer focus:outline-none focus:border-primary"
              >
                <option value="lesson">{t('Bài học L01–102', 'Lesson L01–102')}</option>
                <option value="weakest">{t('Ưu tiên chữ yếu / đến hạn', 'Weakest & Due First')}</option>
                <option value="strokes-asc">{t('Ít nét → Nhiều nét', 'Strokes ↑')}</option>
                <option value="jlpt">{t('JLPT N5 → N1', 'JLPT N5 → N1')}</option>
              </select>
            </label>
          )}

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

      {/* 42-Radical Filter Ribbon + "Bộ khác" */}
      <div
        className={`flex flex-wrap items-center gap-1.5 pt-2 border-t border-outline-variant/15 ${
          compactPopover ? 'max-h-48 overflow-y-auto pr-1' : ''
        }`}
      >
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

        {activeRadicals.map((fam) => {
          const count = radicalCounts.get(fam.key) ?? 0;
          const active = radicalFilter === fam.key;
          return (
            <button
              key={fam.key}
              type="button"
              onClick={() => {
                setRadicalFilter(fam.key);
                setRosterLimit(ROSTER_PAGE_SIZE);
                setMatrixLimit(MATRIX_PAGE_SIZE);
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

        {otherRadicalCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setRadicalFilter(RADICAL_OTHER_KEY);
              setRosterLimit(ROSTER_PAGE_SIZE);
              setMatrixLimit(MATRIX_PAGE_SIZE);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              radicalFilter === RADICAL_OTHER_KEY
                ? 'bg-primary-fixed/40 border-primary/45 text-primary font-semibold'
                : 'bg-surface-container-low border-outline-variant/20 text-on-surface hover:border-primary/35'
            }`}
          >
            <span className="font-serif text-sm font-bold">他</span>
            <span className="text-[11px] text-outline">
              {t(`Bộ khác (${otherRadicalCount})`, `Other (${otherRadicalCount})`)}
            </span>
          </button>
        )}

        {totalActiveRadicalCount > 14 && (
          <button
            type="button"
            onClick={() => setShowAllRadicalsRibbon((v) => !v)}
            className="px-2 py-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            {showAllRadicalsRibbon
              ? t('Thu gọn bộ thủ', 'Fewer Radicals')
              : t(`+ Xem đủ ${totalActiveRadicalCount} bộ`, `+ All ${totalActiveRadicalCount} Radicals`)}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Return Context Bar if jumped from Vocab/Grammar/Reading/SRS */}
      {returnRouteContext && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-md bg-surface-container-low border border-outline-variant/25 text-xs">
          <button
            type="button"
            onClick={() => {
              const target = returnRouteContext.route;
              clearReturnRouteContext();
              setRoute(target);
            }}
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {t(
                `Quay lại ${returnRouteContext.labelVi}`,
                `Back to ${returnRouteContext.labelEn}`
              )}
            </span>
          </button>
          <span className="font-mono text-outline tabular-nums">
            {t(`Đang xem 「${selectedKanjiChar}」`, `Inspecting 「${selectedKanjiChar}」`)}
          </span>
        </div>
      )}

      {/* Header & 6-Tab Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline tabular-nums">
            {t(
              `漢字インテリジェンス · ${catalog.length} Kanji N5–N1, Bộ thủ & Mạng lưới kết nối`,
              `漢字インテリジェンス · ${catalog.length} N5–N1 Kanji, Radical Dissection & Graph`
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
                setActiveTab(tabItem.id);
                if (tabItem.id !== 'matrix') setSelfTestOpen(false);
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
                {t(`Giáo trình N5–N1 · ${catalog.length} KanjiVG`, `Curriculum N5–N1 · ${catalog.length} KanjiVG`)}
              </div>
              <p className="text-sm text-on-surface-variant">
                {t(
                  'Toàn bộ chữ Kanji từ N5 (Bài 01–25), N4 (Bài 26–50), N3 (Bài 51–74), N2 (Bài 75–90) đến N1 (Bài 91–102) hiện đã sẵn sàng kèm nét vẽ KanjiVG cục bộ.',
                  'All Kanji decks across N5 (L01–25), N4 (L26–50), N3 (L51–74), N2 (L75–90), and N1 (L91–102) are live with local KanjiVG stroke data.'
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
                    {(() => {
                      const unqueuedLesson = tierScopedKanjiList.filter(
                        (k) => getKanjiSrsStatus(k.char, kanjiSrsIndex, nowMs).status === 'unqueued'
                      );
                      if (unqueuedLesson.length === 0) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            const added = addSrsCardsBatch(
                              unqueuedLesson.slice(0, SRS_BATCH_MAX).map((k) => ({
                                sourceId: `kanji_l${meta.lessonNumber}_${k.char}`,
                                front: k.char,
                                reading: `${k.onyomi} / ${k.kunyomi}`,
                                meaning: isVi ? k.meaningVi : k.meaning,
                                jlpt: catalogByChar.get(k.char)?.officialJlpt ?? k.jlpt,
                                context: isVi ? k.mnemonicVi || k.mnemonic : k.mnemonic,
                                lesson: meta.lessonNumber,
                                kind: 'kanji' as const,
                              }))
                            );
                            showToast(
                              added > 0
                                ? t(
                                    `Đã nạp ${added} Kanji Bài ${meta.lessonNumber} vào SRS.`,
                                    `Queued ${added} Lesson ${meta.lessonNumber} Kanji into SRS.`
                                  )
                                : t(
                                    `Các Kanji Bài ${meta.lessonNumber} đã có trong SRS.`,
                                    `All Lesson ${meta.lessonNumber} Kanji are already in SRS.`
                                  )
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-surface-container-low border border-on-surface/12 text-[11px] font-semibold text-primary hover:border-primary/45 cursor-pointer whitespace-nowrap tabular-nums"
                        >
                          <Layers className="w-3 h-3" />
                          <span>{t(`Nạp cả bài (+${unqueuedLesson.length})`, `Queue All (+${unqueuedLesson.length})`)}</span>
                        </button>
                      );
                    })()}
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
                      const matchedCat = catalogByChar.get(k.char);
                      const stdJlpt = matchedCat?.officialJlpt ?? k.jlpt;
                      const st = getKanjiSrsStatus(k.char, kanjiSrsIndex, nowMs).status;
                      const wm = writingMasteryMap.get(k.char);
                      return (
                        <button
                          key={k.char}
                          type="button"
                          onClick={() => openKanji(k.char, activeLessonNumber)}
                          className={`w-full p-3 rounded-md border flex items-center gap-3 text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-primary-fixed/30 border-primary text-on-surface'
                              : isPracticed || st === 'mastered'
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
                              {(isPracticed || st === 'mastered') && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-tertiary shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-outline mt-0.5 tabular-nums flex items-center justify-between gap-1">
                              <span>
                                {k.strokes} {t('nét', 'strokes')} · {stdJlpt}
                                {k.tier === 'deep' ? ` · ${t('Sâu', 'Deep')}` : ''}
                              </span>
                              <span
                                className={
                                  st === 'mastered'
                                    ? 'text-tertiary font-semibold'
                                    : st !== 'unqueued'
                                      ? 'text-secondary'
                                      : 'text-outline'
                                }
                              >
                                {wm?.blindPassed ? '筆✓ · ' : ''}
                                {st === 'mastered'
                                  ? t('Thuộc', 'Mastered')
                                  : st === 'due'
                                    ? t('Cần ôn', 'Due')
                                    : st === 'learning'
                                      ? 'SRS'
                                      : ''}
                              </span>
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
                          <span className="font-bold text-primary">
                            {catalog.find((c) => c.char === activeMinnaKanji.char)?.officialJlpt ??
                              activeMinnaKanji.jlpt}
                          </span>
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
                          openKanji(activeMinnaKanji.char, activeLessonNumber);
                          setActiveTab('dissection');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/45 cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-primary" />
                        <span>{t('Chiết tự', 'Dissect')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          openKanji(activeMinnaKanji.char, activeLessonNumber);
                          setActiveTab('mindmap');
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
                      {(() => {
                        const minnaSrs = getKanjiSrsStatus(activeMinnaKanji.char, kanjiSrsIndex, nowMs);
                        const inSrs = minnaSrs.status !== 'unqueued';
                        if (inSrs) {
                          return (
                            <button
                              type="button"
                              onClick={() => setRoute('review-center')}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-tertiary-fixed/35 border border-tertiary/40 text-tertiary text-xs font-semibold cursor-pointer whitespace-nowrap tabular-nums"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              <span>
                                {minnaSrs.status === 'mastered'
                                  ? t(`✓ Thuộc SRS (${minnaSrs.intervalDays}n)`, `✓ SRS Mastered`)
                                  : t(`● Trong SRS (${minnaSrs.reps} lượt)`, `● In SRS (${minnaSrs.reps})`)}
                              </span>
                            </button>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              const stdJlpt =
                                catalogByChar.get(activeMinnaKanji.char)?.officialJlpt ??
                                activeMinnaKanji.jlpt;
                              addSrsCard({
                                sourceId: `kanji_l${meta.lessonNumber}_${activeMinnaKanji.char}`,
                                front: activeMinnaKanji.char,
                                reading: `${activeMinnaKanji.onyomi} / ${activeMinnaKanji.kunyomi}`,
                                meaning: isVi ? activeMinnaKanji.meaningVi : activeMinnaKanji.meaning,
                                jlpt: stdJlpt,
                                context: isVi
                                  ? activeMinnaKanji.mnemonicVi || activeMinnaKanji.mnemonic
                                  : activeMinnaKanji.mnemonic,
                                lesson: meta.lessonNumber,
                                kind: 'kanji',
                              });
                              recordLessonSkillProgress(activeLessonNumber, {
                                kanjiPracticedChar: activeMinnaKanji.char,
                                kanjiTotal: coreKanjiList.length || minnaKanjiList.length || undefined,
                              });
                              showToast(
                                t(
                                  `Đã thêm 「${activeMinnaKanji.char}」 vào thẻ SRS.`,
                                  `Added 「${activeMinnaKanji.char}」 to SRS deck.`
                                )
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>{t('Thêm vào SRS', 'Add to SRS')}</span>
                          </button>
                        );
                      })()}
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
                  kanjiSrsMeta={{
                    reading: `${activeMinnaKanji.onyomi} / ${activeMinnaKanji.kunyomi}`,
                    meaning: isVi ? activeMinnaKanji.meaningVi : activeMinnaKanji.meaning,
                    jlpt:
                      catalog.find((c) => c.char === activeMinnaKanji.char)?.officialJlpt ??
                      activeMinnaKanji.jlpt,
                    lesson: meta.lessonNumber,
                    context: isVi
                      ? activeMinnaKanji.mnemonicVi || activeMinnaKanji.mnemonic
                      : activeMinnaKanji.mnemonic,
                  }}
                  onGraded={(gradedChar, score, _tier, gradeMeta) => {
                    handleKanjiGraded(gradedChar, score, {
                      isBlind: gradeMeta.isBlind,
                      lessonNum: activeLessonNumber,
                      total: coreKanjiList.length || minnaKanjiList.length || undefined,
                    });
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
                    {activeMinnaKanji.compounds.map((comp, idx) => (
                      <div
                        key={`${comp.word}:${idx}`}
                        className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-center justify-between gap-3"
                      >
                        <div>
                          <RubyText
                            segments={buildCompoundRubySegments(
                              comp.word,
                              comp.reading,
                              showFurigana
                            )}
                            disableSmart
                            className="font-serif text-lg font-bold text-on-surface"
                          />
                          <div className="text-xs text-on-surface-variant mt-0.5">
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
        <div className="space-y-4">
          {renderStudyLoopBar()}

          {/* Unified Curriculum Filter & Sort Bar (consolidated into Popover when on Mindmap tab) */}
          {activeTab !== 'mindmap' && (
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4">
              {renderFilterAndSortControls(false)}
            </div>
          )}

          {/* VIEW 1: SƠ ĐỒ KẾT NỐI (MINDMAP & CONSTELLATION) */}
          {activeTab === 'mindmap' ? (
            <KanjiMindmapPanel
              centerChar={activeEntry.char}
              catalog={catalog}
              filteredCatalog={filteredCatalog}
              writingMasteryMap={writingMasteryMap}
              activeFilterCount={activeFilterCount}
              filterPopoverContent={renderFilterAndSortControls(true)}
              onSelectKanji={selectCatalogKanji}
              onJumpToTab={(nextTab) => setActiveTab(nextTab)}
            />
          ) : activeTab === 'matrix' ? (
            /* VIEW 2: BẢNG TỔNG HỢP + DUAL-INDICATOR SRS & WRITING + QUICK SELF-TEST */
            <div className="space-y-5">
              {/* Live SRS & Writing Summary Strip + Batch SRS + Self-Test Trigger */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <span className="font-serif text-base font-bold text-on-surface">
                      {t('Tiến độ trí nhớ & Viết mù', 'Memory & Blind-Write Progress')}
                    </span>
                    <span className="text-outline font-mono tabular-nums">
                      {t('Hiển thị:', 'Showing:')} <strong className="text-on-surface">{matrixStats.total}</strong>
                    </span>
                    <span className="text-tertiary font-mono tabular-nums">
                      {t('Thuộc SRS:', 'SRS Mastered:')} <strong>{matrixStats.mastered}</strong> ({matrixStats.masteredPct}%)
                    </span>
                    <span className="text-secondary font-mono tabular-nums">
                      {t('Đang ôn:', 'In Review:')} <strong>{matrixStats.inReview}</strong>
                    </span>
                    <span className="text-primary font-mono tabular-nums">
                      {t('Đạt viết mù:', 'Blind Passed:')} <strong>{matrixStats.blindPassed}</strong> ({matrixStats.blindPct}%)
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
                  {unqueuedMatrixKanji.length > 0 && (
                    <button
                      type="button"
                      onClick={queueMatrixBatchToSrs}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/45 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                    >
                      <Layers className="w-3.5 h-3.5 text-primary" />
                      <span>
                        {t(
                          `Nạp lô vào SRS (${Math.min(SRS_BATCH_MAX, unqueuedMatrixKanji.length)})`,
                          `Batch Add SRS (${Math.min(SRS_BATCH_MAX, unqueuedMatrixKanji.length)})`
                        )}
                      </span>
                    </button>
                  )}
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
                    onClick={() => setActiveTab('mindmap')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <GitFork className="w-3.5 h-3.5 text-secondary" />
                    <span>{t('Mở Sơ đồ kết nối', 'Open Mindmap')}</span>
                  </button>
                </div>
              </div>

              {/* JLPT Track (N5 -> N1) Mastery Breakdown + View Mode Toggle */}
              {!selfTestOpen && (
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-on-surface">
                        {t('Lộ trình chuẩn JLPT (N5 → N1)', 'JLPT Mastery Track (N5 → N1)')}
                      </span>
                      <span className="text-[11px] text-outline ml-2">
                        {t('Bấm từng mốc để lọc nhanh kho Kanji', 'Click a milestone to filter deck')}
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label={t('Kiểu hiển thị bảng', 'Matrix display mode')}
                      className="flex items-center gap-1 p-0.5 rounded-md bg-surface-container border border-on-surface/10"
                    >
                      <button
                        type="button"
                        onClick={() => setMatrixViewMode('grid')}
                        className={`px-2.5 py-1 rounded-xs text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          matrixViewMode === 'grid'
                            ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                            : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                        }`}
                      >
                        {t(`Lưới chữ (${filteredCatalog.length})`, `Grid (${filteredCatalog.length})`)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatrixViewMode('phonetic')}
                        className={`px-2.5 py-1 rounded-xs text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          matrixViewMode === 'phonetic'
                            ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                            : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                        }`}
                      >
                        {t(`Họ âm On (${matrixPhoneticGroups.length})`, `Phonetic Series (${matrixPhoneticGroups.length})`)}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {jlptTrackStats.map((lvl) => {
                      const active = jlptFilter === lvl.level;
                      return (
                        <button
                          key={lvl.level}
                          type="button"
                          onClick={() => {
                            setJlptFilter(active ? 'all' : lvl.level);
                            setMatrixLimit(MATRIX_PAGE_SIZE);
                          }}
                          className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-primary-fixed/25 border-primary'
                              : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/40'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                            <span className={`font-bold ${active ? 'text-primary' : 'text-on-surface'}`}>
                              {lvl.level}
                            </span>
                            <span className="text-outline">
                              {lvl.mastered}/{lvl.total}
                            </span>
                          </div>
                          <div className="h-1 rounded-full bg-surface-container mt-1.5 overflow-hidden">
                            <div
                              className="h-full bg-tertiary transition-all duration-300"
                              style={{ width: `${lvl.pct}%` }}
                            />
                          </div>
                          <div className="text-[10px] font-mono text-outline mt-1 tabular-nums">
                            {t(`Ôn ${lvl.inReview} · Mù ${lvl.blindPassed}`, `Rev ${lvl.inReview} · Blind ${lvl.blindPassed}`)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {selfTestOpen ? (
                <KanjiQuickSelfTest
                  deck={filteredCatalog}
                  allCatalog={catalog}
                  writingMasteryMap={writingMasteryMap}
                  onClose={() => setSelfTestOpen(false)}
                  onSelectKanji={(ch) => {
                    selectCatalogKanji(ch);
                    setActiveTab('dissection');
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
              ) : matrixViewMode === 'phonetic' ? (
                matrixPhoneticGroups.length === 0 ? (
                  <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-8 text-center text-xs text-outline">
                    {t(
                      'Không có nhóm Thanh phù (Họ âm On) nào khớp bộ lọc hiện tại.',
                      'No Phonetic Series match the active filters.'
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {matrixPhoneticGroups.map(({ fam, members }) => {
                      const unqueuedMembers = members.filter(
                        (m) => getKanjiSrsStatus(m.char, kanjiSrsIndex, nowMs).status === 'unqueued'
                      );
                      const masteredMembers = members.filter(
                        (m) => getKanjiSrsStatus(m.char, kanjiSrsIndex, nowMs).status === 'mastered'
                      ).length;
                      return (
                        <div
                          key={fam.primitive}
                          className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-md bg-secondary-fixed/35 border border-secondary/30 flex items-center justify-center font-serif text-2xl font-bold text-secondary shrink-0">
                                {fam.primitive.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-mono text-secondary font-bold truncate">
                                  {fam.onyomi} · {masteredMembers}/{members.length} {t('thuộc', 'mastered')}
                                </div>
                                <div className="text-sm font-bold text-on-surface truncate">
                                  {isVi ? fam.meaningVi : fam.meaningEn}
                                </div>
                              </div>
                            </div>

                            {unqueuedMembers.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const added = addSrsCardsBatch(
                                    unqueuedMembers.map((entry) => ({
                                      sourceId: `kanji_l${entry.lesson}_${entry.char}`,
                                      front: entry.char,
                                      reading: `${entry.onyomi} / ${entry.kunyomi}`,
                                      meaning: isVi ? entry.meaningVi : entry.meaningEn,
                                      jlpt: entry.officialJlpt,
                                      context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
                                      lesson: entry.lesson,
                                      kind: 'kanji' as const,
                                    }))
                                  );
                                  showToast(
                                    added > 0
                                      ? t(
                                          `Đã nạp ${added} chữ họ 「${fam.primitive}」 vào SRS.`,
                                          `Queued ${added} 「${fam.primitive}」 phonetic siblings into SRS.`
                                        )
                                      : t('Nhóm này đã có sẵn trong SRS.', 'Already in SRS.')
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-[11px] font-semibold text-primary hover:border-primary/45 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                              >
                                <Layers className="w-3 h-3" />
                                <span>{t(`Nạp nhóm (+${unqueuedMembers.length})`, `Queue (+${unqueuedMembers.length})`)}</span>
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {members.map((m) => {
                              const st = getKanjiSrsStatus(m.char, kanjiSrsIndex, nowMs).status;
                              const wm = writingMasteryMap.get(m.char);
                              return (
                                <button
                                  key={`${fam.primitive}:${m.char}`}
                                  type="button"
                                  onClick={() => {
                                    selectCatalogKanji(m.char);
                                    setActiveTab('dissection');
                                  }}
                                  className={`p-2 rounded-md border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                                    m.char === activeEntry.char
                                      ? 'bg-primary-fixed/30 border-primary'
                                      : st === 'mastered'
                                        ? 'bg-tertiary-fixed/20 border-tertiary/30 hover:border-primary/40'
                                        : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/40'
                                  }`}
                                >
                                  <span className="font-serif text-xl font-bold text-primary shrink-0">
                                    {m.char}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[11px] font-semibold text-on-surface truncate">
                                      {isVi ? m.shortMeaningVi : m.shortMeaningEn}
                                    </div>
                                    <div className="text-[10px] font-mono text-outline truncate tabular-nums">
                                      {m.officialJlpt} · {m.onyomi.split(/[・/]/)[0]}
                                      {wm?.blindPassed ? ' · 筆✓' : ''}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredCatalog.slice(0, matrixLimit).map((k) => {
                      const isSelected = k.char === activeEntry.char;
                      const st = getKanjiSrsStatus(k.char, kanjiSrsIndex, nowMs);
                      const w = writingMasteryMap.get(k.char);
                      return (
                        <button
                          key={k.char}
                          type="button"
                          onClick={() => {
                            selectCatalogKanji(k.char);
                            setActiveTab('dissection');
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
                                {k.officialJlpt}
                                {k.lesson >= 1
                                  ? ` · L${String(k.lesson).padStart(2, '0')}`
                                  : k.sourceTier === 'joyo_extended'
                                    ? ` · ${k.grade ? (k.grade === 8 ? t('THCS', 'Gr S') : t(`Lớp ${k.grade}`, `Gr ${k.grade}`)) : 'Jōyō'}`
                                    : ` · ${t('Đối chiếu', 'Ref')}`}
                                {` · ${k.strokes}${t('n', 's')} · ${k.radicalNormalized}`}
                              </span>
                              <span
                                className={`shrink-0 ${
                                  w?.blindPassed
                                    ? 'text-tertiary font-semibold'
                                    : w?.traced
                                      ? 'text-secondary'
                                      : 'text-outline'
                                }`}
                              >
                                {w?.blindPassed
                                  ? t(`Mù ✓ · ${w.bestScore}%`, `Blind ✓ · ${w.bestScore}%`)
                                  : w?.traced
                                    ? t(`Mẫu ✓ · ${w.bestScore}%`, `Traced ✓`)
                                    : isSelected
                                      ? t('Đang chọn', 'Selected')
                                      : t('Chưa viết', 'Unwritten')}
                              </span>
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
            /* VIEWS 3, 4, 5: DISSECTION | STROKES | LEXICON */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 4 Cols */}
              <aside className="lg:col-span-4 space-y-4">
                {renderRosterCard()}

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
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                        {t('Tra nhanh âm đọc', 'Quick Reading Reference')}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(activeEntry.compounds[0]?.word ?? activeEntry.char)}
                        className="p-1.5 rounded-xs bg-surface-container-low hover:bg-surface-container text-secondary cursor-pointer"
                        title={t('Nghe phát âm', 'Play audio')}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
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
                            <div className="text-xs font-mono text-outline tabular-nums flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-primary">
                                {activeEntry.officialJlpt}
                              </span>
                              <span aria-hidden="true">·</span>
                              {activeEntry.isExtendedConfusable ? (
                                <span className="text-amber-800 font-semibold">
                                  {t('Mở rộng đối chiếu (ngoài L01–102)', 'Extended Confusable Reference')}
                                </span>
                              ) : activeEntry.sourceTier === 'joyo_extended' ? (
                                <span className="text-secondary font-semibold">
                                  {t('Jōyō mở rộng (N5–N1)', 'Jōyō Extended')}
                                </span>
                              ) : activeEntry.appearances.length > 0 ? (
                                activeEntry.appearances.map((app, idx) => (
                                  <React.Fragment key={`${app.lesson}:${idx}`}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveLessonNumber(app.lesson);
                                        setActiveTab('minna');
                                      }}
                                      className="hover:text-primary hover:underline cursor-pointer"
                                    >
                                      {t(`Bài ${app.lesson}`, `L${app.lesson}`)}
                                    </button>
                                    {idx < activeEntry.appearances.length - 1 && <span>/</span>}
                                  </React.Fragment>
                                ))
                              ) : (
                                <span>{t(`Bài ${activeEntry.lesson}`, `Lesson ${activeEntry.lesson}`)}</span>
                              )}
                              <span aria-hidden="true">·</span>
                              <span>
                                {activeEntry.strokes} {t('Nét', 'Strokes')}
                              </span>
                              {activeEntry.grade && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {activeEntry.grade === 8
                                      ? t('Bậc THCS', 'Grade S')
                                      : t(`Lớp ${activeEntry.grade}`, `Grade ${activeEntry.grade}`)}
                                  </span>
                                </>
                              )}
                              {activeEntry.frequency && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {t(`Tần suất #${activeEntry.frequency}`, `Freq #${activeEntry.frequency}`)}
                                  </span>
                                </>
                              )}
                              {activeEntry.kyujitai && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>旧字体 {activeEntry.kyujitai}</span>
                                </>
                              )}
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
                            onClick={() => setActiveTab('strokes')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/45 cursor-pointer whitespace-nowrap"
                          >
                            <PenTool className="w-3.5 h-3.5 text-primary" />
                            <span>{t('Luyện viết nét', 'Practice')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('mindmap')}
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

                        {(activeEntry.structuralNoteVi || activeEntry.structuralNoteEn) && (
                          <div className="p-3 rounded-md bg-surface-container-lowest border border-secondary/20 text-xs text-on-surface leading-relaxed">
                            <span className="font-mono text-[10px] uppercase text-secondary font-bold mr-2">
                              {t('Chiết tự cấu tạo:', 'Structure:')}
                            </span>
                            {isVi
                              ? activeEntry.structuralNoteVi ?? activeEntry.structuralNoteEn
                              : activeEntry.structuralNoteEn ?? activeEntry.structuralNoteVi}
                          </div>
                        )}

                        {(() => {
                          const radMeta = KANGXI_BY_KEY.get(activeEntry.radicalNormalized);
                          if (!radMeta) return null;
                          const posMeta = HEN_TSUKURI_META.find(
                            (m) => m.id === radMeta.primaryPosition
                          );
                          return (
                            <div className="p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <HenTsukuriDiagram position={radMeta.primaryPosition} size="md" active />
                                <div className="min-w-0">
                                  <div className="text-[11px] font-mono text-outline tabular-nums">
                                    {t(
                                      `Kangxi #${radMeta.number} · ${radMeta.strokes} nét · Vị trí: ${posMeta ? posMeta.labelVi : radMeta.primaryPosition}`,
                                      `Kangxi #${radMeta.number} · ${radMeta.strokes} strokes · Position: ${posMeta ? posMeta.labelEn : radMeta.primaryPosition}`
                                    )}
                                  </div>
                                  <div className="text-xs text-on-surface-variant mt-0.5">
                                    <span className="font-semibold text-on-surface">
                                      {t('Biến thể bộ thủ:', 'Radical variants:')}
                                    </span>{' '}
                                    <span className="font-serif font-bold text-primary">
                                      {radMeta.variants.join(' / ')}
                                    </span>
                                    {radMeta.variantPlacements && radMeta.variantPlacements.length > 0 && (
                                      <span className="text-outline">
                                        {' · '}
                                        {radMeta.variantPlacements
                                          .map((vp) => `${vp.form} (${isVi ? vp.noteVi : vp.noteEn})`)
                                          .join(', ')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setRadicalFilter(radMeta.key);
                                  setMatrixLimit(MATRIX_PAGE_SIZE);
                                  setActiveTab('matrix');
                                }}
                                className="px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/12 text-[11px] font-semibold text-primary hover:border-primary/45 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                {t(`Lọc cùng bộ ${radMeta.key}`, `Filter ${radMeta.key}`)}
                              </button>
                            </div>
                          );
                        })()}

                        {activeEntry.coreItem ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {activeEntry.coreItem.components.map((comp, idx) => {
                              const linkedEntry =
                                comp.glyph !== activeEntry.char ? catalogByChar.get(comp.glyph) : undefined;
                              return (
                                <div
                                  key={`${comp.glyph}:${idx}`}
                                  onClick={() => {
                                    if (linkedEntry) selectCatalogKanji(linkedEntry.char);
                                  }}
                                  className={`p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3 ${
                                    linkedEntry ? 'hover:border-primary/45 cursor-pointer transition-colors' : ''
                                  }`}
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
                                  <div className="min-w-0 flex-1">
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
                                  {linkedEntry && (
                                    <ArrowRight className="w-3.5 h-3.5 text-outline shrink-0" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          (() => {
                            const extracted = extractKanjiComponents(
                              activeEntry,
                              {
                                vi: activeEntry.structuralNoteVi ?? activeEntry.mnemonicVi,
                                en: activeEntry.structuralNoteEn ?? activeEntry.mnemonicEn,
                              },
                              resolveKanjiMeaningSnippet
                            );
                            const roleLabel = (role: string) => {
                              if (role === 'radical') {
                                return activeEntry.radicalNumber
                                  ? t(`Bộ thủ #${activeEntry.radicalNumber}`, `Radical #${activeEntry.radicalNumber}`)
                                  : t('Bộ thủ biểu nghĩa', 'Semantic Radical');
                              }
                              if (role === 'phonetic') return t('Thanh phù biểu âm', 'Phonetic Component');
                              if (role === 'frame') return t('Khung bao cấu trúc', 'Structural Frame');
                              return t('Thành phần biểu ý', 'Semantic Component');
                            };
                            return (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                {extracted.map((comp, idx) => {
                                  const targetGlyph =
                                    comp.glyph !== activeEntry.char && catalogByChar.has(comp.glyph)
                                      ? comp.glyph
                                      : comp.normalizedKey !== activeEntry.char && catalogByChar.has(comp.normalizedKey)
                                        ? comp.normalizedKey
                                        : null;
                                  const isRad = comp.role === 'radical';
                                  return (
                                    <div
                                      key={`${comp.glyph}:${comp.role}:${idx}`}
                                      onClick={() => {
                                        if (targetGlyph) selectCatalogKanji(targetGlyph);
                                      }}
                                      className={`p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3 ${
                                        targetGlyph ? 'hover:border-primary/45 cursor-pointer transition-colors' : ''
                                      }`}
                                    >
                                      <span
                                        className={`font-serif text-2xl font-bold w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                          isRad
                                            ? 'bg-primary-fixed/40 text-primary'
                                            : comp.role === 'phonetic'
                                              ? 'bg-secondary-fixed/40 text-secondary'
                                              : 'bg-surface-container text-on-surface'
                                        }`}
                                      >
                                        {comp.glyph}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-[10px] font-mono text-outline uppercase">
                                          {roleLabel(comp.role)}
                                        </div>
                                        <div className="text-xs font-semibold text-on-surface truncate">
                                          {isVi ? comp.meaningVi : comp.meaningEn}
                                        </div>
                                        <div className="text-[11px] text-outline">
                                          {targetGlyph
                                            ? t(`Bấm để xem chữ 「${targetGlyph}」`, `Inspect 「${targetGlyph}」`)
                                            : comp.role === 'radical'
                                              ? t('Định hướng trường nghĩa gốc', 'Anchors core semantic field')
                                              : comp.role === 'phonetic'
                                                ? t('Gợi ý âm On chia sẻ theo họ', 'Signals shared On-yomi series')
                                                : t('Bổ sung ngữ cảnh hội ý', 'Adds ideographic context')}
                                        </div>
                                      </div>
                                      {targetGlyph && (
                                        <ArrowRight className="w-3.5 h-3.5 text-outline shrink-0" />
                                      )}
                                    </div>
                                  );
                                })}

                                {extracted.length < 2 && (
                                  <div className="p-3 rounded-md bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3">
                                    <span className="font-serif text-xl font-bold w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-secondary-fixed/40 text-secondary">
                                      {activeEntry.kyujitai ?? `${activeEntry.strokes}画`}
                                    </span>
                                    <div>
                                      <div className="text-[10px] font-mono text-outline uppercase">
                                        {activeEntry.kyujitai
                                          ? t('Cựu tự thể đối chiếu', 'Historical Kyūjitai')
                                          : t('Chữ đơn nguyên / Tượng hình', 'Pictograph / Core Glyph')}
                                      </div>
                                      <div className="text-xs font-semibold text-on-surface tabular-nums">
                                        {activeEntry.strokes} {t('nét viết chuẩn KanjiVG', 'standard KanjiVG strokes')}
                                      </div>
                                      <div className="text-[11px] text-outline">
                                        {activeEntry.lesson >= 1
                                          ? t(`JLPT ${activeEntry.officialJlpt} · Bài ${activeEntry.lesson}`, `JLPT ${activeEntry.officialJlpt} · Lesson ${activeEntry.lesson}`)
                                          : activeEntry.sourceTier === 'joyo_extended'
                                            ? t(`JLPT ${activeEntry.officialJlpt} · Jōyō mở rộng`, `JLPT ${activeEntry.officialJlpt} · Jōyō`)
                                            : t(`JLPT ${activeEntry.officialJlpt} · Đối chiếu`, `JLPT ${activeEntry.officialJlpt} · Reference`)}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()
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
                                {activeEntry.coreItem.onyomi.compounds.map((c, idx) => (
                                  <button
                                    key={`${c}:${idx}`}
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
                                {activeEntry.coreItem.kunyomi.compounds.map((c, idx) => (
                                  <button
                                    key={`${c}:${idx}`}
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

                    {/* Interactive Phonetic Series Explorer (音符系列 — Learn 1, Remember 5-6) */}
                    {activeEntry.phoneticFamily && (
                      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                        {(() => {
                          const pf = activeEntry.phoneticFamily;
                          const inDeckSiblings = pf.chars
                            .map((ch) => catalogByChar.get(ch))
                            .filter((e): e is UnifiedKanjiEntry => Boolean(e));
                          const unqueuedSiblings = inDeckSiblings.filter(
                            (e) => getKanjiSrsStatus(e.char, kanjiSrsIndex, nowMs).status === 'unqueued'
                          );
                          return (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <div className="text-[11px] font-mono uppercase tracking-wider text-secondary font-bold">
                                    {t(
                                      `Họ âm On (Thanh phù 「${pf.primitive}」 · ${pf.onyomi})`,
                                      `Phonetic Series (「${pf.primitive}」 · ${pf.onyomi})`
                                    )}
                                  </div>
                                  <p className="text-xs text-on-surface-variant mt-0.5">
                                    {isVi ? pf.meaningVi : pf.meaningEn} —{' '}
                                    {t(
                                      'Học theo chùm thanh phù giúp nhớ đồng loạt âm On của nhiều chữ N5–N1.',
                                      'Study phonetic siblings together to lock shared On-yomi across N5–N1.'
                                    )}
                                  </p>
                                </div>

                                {unqueuedSiblings.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const added = addSrsCardsBatch(
                                        unqueuedSiblings.map((entry) => ({
                                          sourceId: `kanji_l${entry.lesson}_${entry.char}`,
                                          front: entry.char,
                                          reading: `${entry.onyomi} / ${entry.kunyomi}`,
                                          meaning: isVi ? entry.meaningVi : entry.meaningEn,
                                          jlpt: entry.officialJlpt,
                                          context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
                                          lesson: entry.lesson,
                                          kind: 'kanji' as const,
                                        }))
                                      );
                                      showToast(
                                        added > 0
                                          ? t(
                                              `Đã nạp ${added} chữ họ 「${pf.primitive}」 vào SRS.`,
                                              `Queued ${added} 「${pf.primitive}」 siblings in SRS.`
                                            )
                                          : t('Nhóm này đã có trong SRS.', 'Already queued.')
                                      );
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                                  >
                                    <Layers className="w-3.5 h-3.5" />
                                    <span>
                                      {t(`Nạp cả họ (+${unqueuedSiblings.length})`, `Queue Series (+${unqueuedSiblings.length})`)}
                                    </span>
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                {pf.chars.map((sibChar) => {
                                  const sib = catalogByChar.get(sibChar);
                                  const isCurr = sibChar === activeEntry.char;
                                  const sibSrs = sib
                                    ? getKanjiSrsStatus(sib.char, kanjiSrsIndex, nowMs).status
                                    : null;
                                  return (
                                    <button
                                      key={`pf-${pf.primitive}-${sibChar}`}
                                      type="button"
                                      disabled={!sib || isCurr}
                                      onClick={() => {
                                        if (sib && !isCurr) selectCatalogKanji(sib.char);
                                      }}
                                      className={`p-2.5 rounded-md border text-left transition-colors flex items-center gap-2.5 ${
                                        isCurr
                                          ? 'bg-primary-fixed/35 border-primary text-primary'
                                          : sib
                                            ? 'bg-surface-container-low border-outline-variant/25 hover:border-primary/45 cursor-pointer text-on-surface'
                                            : 'bg-surface-container-low/50 border-outline-variant/15 text-outline opacity-65 cursor-default'
                                      }`}
                                      title={
                                        sib
                                          ? `${sib.char} — ${isVi ? sib.meaningVi : sib.meaningEn}`
                                          : t('Chữ mở rộng lộ trình 2.136 Jōyō', 'Extended 2,136 Jōyō reference')
                                      }
                                    >
                                      <span className="font-serif text-xl font-bold shrink-0">
                                        {sibChar}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-[11px] font-semibold truncate">
                                          {sib
                                            ? isVi
                                              ? sib.shortMeaningVi
                                              : sib.shortMeaningEn
                                            : t('Mở rộng Jōyō', 'Jōyō Ref')}
                                        </div>
                                        <div className="text-[10px] font-mono text-outline truncate tabular-nums">
                                          {sib
                                            ? `${sib.officialJlpt} · ${sib.onyomi.split(/[・/]/)[0]}${sibSrs === 'mastered' ? ' ✓' : ''}`
                                            : pf.onyomi.split('/')[0]}
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}

                    {/* Confusable Kanji & Antonyms Comparison Strip (類似漢字・対義語) */}
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-700" />
                          <h3 className="font-serif text-base font-bold text-on-surface">
                            {t('Đối chiếu Kanji dễ nhầm & Trái nghĩa (類似・対義)', 'Confusable & Antonym Comparison')}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('lexicon')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <span>{t('Xem Từ ghép', 'View Compounds')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {(() => {
                        const antonyms = getAntonymsForChar(activeEntry.char);
                        return (
                          <>
                            {antonyms.length > 0 && (
                              <div className="p-3 rounded-md bg-surface-container-low border border-secondary/20 flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-mono uppercase text-secondary font-bold mr-1">
                                  {t('Trái nghĩa (対義語):', 'Antonyms:')}
                                </span>
                                {antonyms.map((ant) => {
                                  const twin = catalogByChar.get(ant.char);
                                  return (
                                    <button
                                      key={`ant-${ant.char}`}
                                      type="button"
                                      disabled={!twin}
                                      onClick={() => {
                                        if (twin) selectCatalogKanji(twin.char);
                                      }}
                                      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xs border text-xs ${
                                        twin
                                          ? 'bg-surface-container-lowest border-on-surface/15 hover:border-secondary text-on-surface cursor-pointer'
                                          : 'bg-surface-container-lowest border-on-surface/10 text-outline'
                                      }`}
                                    >
                                      <span className="font-serif font-bold text-base text-secondary">
                                        {ant.char}
                                      </span>
                                      <span className="text-[11px] text-on-surface-variant">
                                        {isVi ? ant.noteVi : ant.noteEn}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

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
                                        const twin = catalogByChar.get(twinChar);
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
                                                {isVi ? twin.shortMeaningVi : twin.shortMeaningEn}
                                                {twin.hanViet ? ` (${twin.hanViet})` : ''}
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
                          </>
                        );
                      })()}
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
                            {t('nét', 'strokes')} · {activeEntry.officialJlpt}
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
                          onClick={() => setActiveTab('dissection')}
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
                      lessonNumber={activeEntry.lesson >= 1 ? activeEntry.lesson : undefined}
                      expectedStrokesFallback={activeEntry.strokes}
                      kanjiSrsMeta={{
                        reading: `${activeEntry.onyomi} / ${activeEntry.kunyomi}`,
                        meaning: isVi ? activeEntry.meaningVi : activeEntry.meaningEn,
                        jlpt: activeEntry.officialJlpt,
                        lesson: activeEntry.lesson,
                        context: isVi ? activeEntry.mnemonicVi : activeEntry.mnemonicEn,
                      }}
                      onGraded={(gradedChar, score, _tier, gradeMeta) => {
                        handleKanjiGraded(gradedChar, score, {
                          isBlind: gradeMeta.isBlind,
                          lessonNum: activeEntry.lesson,
                        });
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

                {/* TAB: TỪ GHÉP (LEXICON & COMPOUNDS WITH RUBY + PITCH + RENDAKU/OKURIGANA) */}
                {activeTab === 'lexicon' && (
                  <div className="space-y-5">
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xs bg-surface-container-low border border-on-surface/15 flex items-center justify-center font-serif text-4xl font-bold text-primary shrink-0">
                          {activeEntry.char}
                        </div>
                        <div>
                          <div className="text-xs font-mono text-outline tabular-nums">
                            {activeEntry.officialJlpt}
                            {activeEntry.lesson >= 1
                              ? ` · ${t(`Bài ${activeEntry.lesson}`, `Lesson ${activeEntry.lesson}`)}`
                              : activeEntry.sourceTier === 'joyo_extended'
                                ? ` · Jōyō${activeEntry.frequency ? ` #${activeEntry.frequency}` : ''}`
                                : ` · ${t('Đối chiếu', 'Ref')}`}
                            {` · ${combinedLexiconItems.length} ${t('từ ghép & từ vựng', 'compounds & vocab')}`}
                          </div>
                          <h2 className="font-serif text-xl font-bold text-on-surface">
                            {t(
                              `Kho từ ghép & Ngữ cảnh của 「${activeEntry.char}」`,
                              `Compounds & Contextual Lexicon for 「${activeEntry.char}」`
                            )}
                          </h2>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setHideCompoundFurigana((v) => !v)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            hideCompoundFurigana
                              ? 'bg-secondary-fixed/35 border-secondary/40 text-secondary'
                              : 'bg-surface-container-low border-on-surface/10 text-on-surface'
                          }`}
                        >
                          {hideCompoundFurigana ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {hideCompoundFurigana
                              ? t('Hiện Furigana', 'Show Furigana')
                              : t('Che Furigana', 'Hide Furigana')}
                          </span>
                        </button>

                        {unqueuedLexiconItems.length > 0 && (
                          <button
                            type="button"
                            onClick={queueLexiconBatchToSrs}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap tabular-nums"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>
                              {t(
                                `Nạp ${Math.min(SRS_BATCH_MAX, unqueuedLexiconItems.length)} từ vào SRS`,
                                `Queue ${Math.min(SRS_BATCH_MAX, unqueuedLexiconItems.length)} to SRS`
                              )}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-base font-bold text-on-surface">
                          {t('Từ ghép trọng tâm & Từ vựng giáo trình (熟語・語彙)', 'Compounds & Curriculum Lexicon')}
                        </h3>
                        <Sparkles className="w-4 h-4 text-secondary" />
                      </div>

                      {combinedLexiconItems.length === 0 ? (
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
                          {combinedLexiconItems.map((comp, idx) => {
                            const inSrs = vocabSrsFrontSet.has(comp.word);
                            const rubyShown = showFurigana && !hideCompoundFurigana;
                            const traitsList: string[] = [];
                            if (comp.pitchType) traitsList.push(comp.pitchType);
                            if (comp.pos) traitsList.push(comp.pos);
                            if (comp.isJukujikun) traitsList.push(t('Jukujikun (熟字訓)', 'Jukujikun'));
                            if (comp.hasRendaku) traitsList.push(t('Biến âm (連濁)', 'Rendaku'));
                            if (comp.okuriganaSplit) {
                              traitsList.push(
                                `${comp.okuriganaSplit.stem}·${comp.okuriganaSplit.okurigana}`
                              );
                            }
                            if (comp.source === 'vocab' && comp.lesson >= 1) {
                              traitsList.push(`L${String(comp.lesson).padStart(2, '0')}`);
                            }

                            return (
                              <div
                                key={`${comp.source}:${comp.word}:${idx}`}
                                className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-baseline gap-2">
                                    <RubyText
                                      segments={buildCompoundRubySegments(
                                        comp.word,
                                        comp.reading,
                                        rubyShown
                                      )}
                                      disableSmart
                                      className="font-serif text-xl font-bold text-on-surface"
                                    />
                                    {showRomaji && !hideCompoundFurigana && comp.romaji && (
                                      <span className="text-[11px] font-mono text-outline">
                                        [{comp.romaji}]
                                      </span>
                                    )}
                                  </div>

                                  {traitsList.length > 0 && (
                                    <div className="text-[11px] font-mono text-secondary mt-0.5 tabular-nums">
                                      {traitsList.join(' · ')}
                                    </div>
                                  )}

                                  <div className="text-xs font-semibold text-on-surface-variant mt-1">
                                    {isVi ? comp.meaningVi : comp.meaningEn}
                                  </div>
                                  {comp.breakdown && (
                                    <div className="text-[11px] font-mono text-outline mt-1">
                                      {comp.breakdown}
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
                                    onClick={() => queueVocabItemToSrs(comp, activeEntry)}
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
                            {activeEntry.coreItem.onyomi.compounds.map((c, idx) => {
                              const word = c.split(' ')[0];
                              const inSrs = vocabSrsFrontSet.has(word);
                              return (
                                <div
                                  key={`${c}:${idx}`}
                                  className="inline-flex items-center rounded-sm bg-surface-container-low border border-outline-variant/20 overflow-hidden"
                                >
                                  <button
                                    type="button"
                                    onClick={() => speakJapanese(word)}
                                    className="px-2.5 py-1 text-xs font-serif hover:text-primary cursor-pointer"
                                  >
                                    {c}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={inSrs}
                                    onClick={() =>
                                      queueVocabItemToSrs(
                                        {
                                          word,
                                          reading: activeEntry.onyomi,
                                          meaningVi: c,
                                          meaningEn: c,
                                        },
                                        activeEntry
                                      )
                                    }
                                    className="px-2 py-1 border-l border-outline-variant/20 text-[10px] font-mono font-bold text-primary hover:bg-primary-fixed/30 disabled:opacity-40 cursor-pointer"
                                    title={t('Nạp vào SRS', 'Add to SRS')}
                                  >
                                    {inSrs ? '✓' : '+SRS'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-[11px] font-mono uppercase text-secondary font-bold">
                            {t('Từ & Động từ theo Âm Kun', 'Kun-yomi Usage')} · {activeEntry.kunyomi}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {activeEntry.coreItem.kunyomi.compounds.map((c, idx) => {
                              const word = c.split(' ')[0];
                              const inSrs = vocabSrsFrontSet.has(word);
                              return (
                                <div
                                  key={`${c}:${idx}`}
                                  className="inline-flex items-center rounded-sm bg-surface-container-low border border-outline-variant/20 overflow-hidden"
                                >
                                  <button
                                    type="button"
                                    onClick={() => speakJapanese(word)}
                                    className="px-2.5 py-1 text-xs font-serif hover:text-secondary cursor-pointer"
                                  >
                                    {c}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={inSrs}
                                    onClick={() =>
                                      queueVocabItemToSrs(
                                        {
                                          word,
                                          reading: activeEntry.kunyomi,
                                          meaningVi: c,
                                          meaningEn: c,
                                        },
                                        activeEntry
                                      )
                                    }
                                    className="px-2 py-1 border-l border-outline-variant/20 text-[10px] font-mono font-bold text-secondary hover:bg-secondary-fixed/30 disabled:opacity-40 cursor-pointer"
                                    title={t('Nạp vào SRS', 'Add to SRS')}
                                  >
                                    {inSrs ? '✓' : '+SRS'}
                                  </button>
                                </div>
                              );
                            })}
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
