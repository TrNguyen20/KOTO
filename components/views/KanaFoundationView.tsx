'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  Check,
  CheckCircle2,
  Eye,
  GraduationCap,
  Layers,
  PenTool,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
  AlertTriangle,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  ALL_KANA_ENTRIES,
  buildKanaQuizQuestions,
  findKanaEntryByChar,
  getSafeKanaTtsText,
  KANA_CONFUSED_PAIRS,
  KANA_DAKUTEN,
  KANA_GOJUON,
  KANA_GOJUON_ROWS,
  KANA_SPECIAL_RULES,
  KANA_VOWEL_COLS,
  KANA_YOON,
  KanaEntry,
  KanaGroupId,
  KanaQuizQuestion,
} from '@/lib/kana-data';
import { computeKanaLesson00Metrics } from '@/lib/koto-srs';
import { preloadKanjiVgForKana } from '@/lib/kanjivg-scorer';
import { KanjiVgSandbox } from '@/components/KanjiVgSandbox';

type FoundationMode = 'hiragana' | 'katakana' | 'quiz';

const SMALL_YOON_TO_FULL: Record<string, string> = {
  ゃ: 'や',
  ゅ: 'ゆ',
  ょ: 'よ',
  ャ: 'ヤ',
  ュ: 'ユ',
  ョ: 'ヨ',
};

const DAKUTEN_ROW_ORDER = [
  { key: 'g', labelVi: 'Hàng G (が · ガ)', labelEn: 'G-row (が · ガ)' },
  { key: 'z', labelVi: 'Hàng Z (ざ · ザ)', labelEn: 'Z-row (ざ · ザ)' },
  { key: 'd', labelVi: 'Hàng D (だ · ダ)', labelEn: 'D-row (だ · ダ)' },
  { key: 'b', labelVi: 'Hàng B (ば · バ)', labelEn: 'B-row (ば · バ)' },
  { key: 'p', labelVi: 'Hàng P (ぱ · パ)', labelEn: 'P-row (ぱ · パ)' },
] as const;

const YOON_ROW_ORDER = [
  { key: 'ky', label: 'kya · kyu · kyo' },
  { key: 'sh', label: 'sha · shu · sho' },
  { key: 'ch', label: 'cha · chu · cho' },
  { key: 'ny', label: 'nya · nyu · nyo' },
  { key: 'hy', label: 'hya · hyu · hyo' },
  { key: 'my', label: 'mya · myu · myo' },
  { key: 'ry', label: 'rya · ryu · ryo' },
  { key: 'gy', label: 'gya · gyu · gyo' },
  { key: 'j', label: 'ja · ju · jo' },
  { key: 'by', label: 'bya · byu · byo' },
  { key: 'py', label: 'pya · pyu · pyo' },
] as const;

export function KanaFoundationView() {
  const {
    t,
    uiLocale,
    setRoute,
    selectedKanaChar,
    speakJapanese,
    speakingText,
    audioEnabled,
    srsCards,
    addSrsCard,
    addSrsCardsBatch,
    lessonStats,
    recordLessonSkillProgress,
    recordKanaQuizResult,
  } = useKoto();

  const isVi = uiLocale === 'vi';

  const initialMatch = useMemo(() => {
    const found = findKanaEntryByChar(selectedKanaChar);
    const isKata = Boolean(found && found.katakana === selectedKanaChar);
    return {
      entry: found ?? KANA_GOJUON[0],
      script: (isKata ? 'katakana' : 'hiragana') as 'hiragana' | 'katakana',
      group: (found?.group ?? 'gojuon') as KanaGroupId,
    };
  }, [selectedKanaChar]);

  const [localSelection, setLocalSelection] = useState<{
    forChar: string;
    mode?: FoundationMode;
    groupTab?: KanaGroupId;
    selectedEntryId?: string;
    yoonPart?: 'base' | 'glide';
  }>({ forChar: selectedKanaChar });

  const isSameDeepLink = localSelection.forChar === selectedKanaChar;
  const mode: FoundationMode =
    (isSameDeepLink ? localSelection.mode : undefined) ?? initialMatch.script;
  const groupTab: KanaGroupId =
    (isSameDeepLink ? localSelection.groupTab : undefined) ?? initialMatch.group;
  const selectedEntryId: string =
    (isSameDeepLink ? localSelection.selectedEntryId : undefined) ?? initialMatch.entry.id;
  const yoonPart: 'base' | 'glide' =
    (isSameDeepLink ? localSelection.yoonPart : undefined) ?? 'base';

  const setMode = useCallback(
    (nextMode: FoundationMode) => {
      setLocalSelection((prev) => ({
        ...(prev.forChar === selectedKanaChar ? prev : {}),
        forChar: selectedKanaChar,
        mode: nextMode,
      }));
    },
    [selectedKanaChar]
  );

  const setGroupTab = useCallback(
    (nextGroup: KanaGroupId) => {
      setLocalSelection((prev) => ({
        ...(prev.forChar === selectedKanaChar ? prev : {}),
        forChar: selectedKanaChar,
        groupTab: nextGroup,
      }));
    },
    [selectedKanaChar]
  );

  const setSelectedEntryId = useCallback(
    (nextId: string) => {
      setLocalSelection((prev) => ({
        ...(prev.forChar === selectedKanaChar ? prev : {}),
        forChar: selectedKanaChar,
        selectedEntryId: nextId,
      }));
    },
    [selectedKanaChar]
  );

  const setYoonPart = useCallback(
    (nextPart: 'base' | 'glide') => {
      setLocalSelection((prev) => ({
        ...(prev.forChar === selectedKanaChar ? prev : {}),
        forChar: selectedKanaChar,
        yoonPart: nextPart,
      }));
    },
    [selectedKanaChar]
  );

  useEffect(() => {
    void preloadKanjiVgForKana();
  }, []);

  const activeScript: 'hiragana' | 'katakana' = mode === 'katakana' ? 'katakana' : 'hiragana';

  const selectedEntry: KanaEntry = useMemo(() => {
    return ALL_KANA_ENTRIES.find((e) => e.id === selectedEntryId) ?? KANA_GOJUON[0];
  }, [selectedEntryId]);

  const activeDisplayChar =
    activeScript === 'hiragana' ? selectedEntry.hiragana : selectedEntry.katakana;
  const counterpartChar =
    activeScript === 'hiragana' ? selectedEntry.katakana : selectedEntry.hiragana;

  const strokePracticeChar = useMemo(() => {
    if (selectedEntry.group !== 'yoon') {
      return activeDisplayChar;
    }
    if (yoonPart === 'base') {
      return activeScript === 'hiragana'
        ? selectedEntry.baseHira ?? activeDisplayChar[0]
        : selectedEntry.baseKata ?? activeDisplayChar[0];
    }
    const glide = activeDisplayChar.slice(1);
    return SMALL_YOON_TO_FULL[glide] ?? glide;
  }, [selectedEntry, activeDisplayChar, activeScript, yoonPart]);

  const kanaStat = lessonStats['0'];
  const kanaSrsCount = useMemo(
    () => srsCards.filter((c) => c.lesson === 0 && c.kind === 'custom').length,
    [srsCards]
  );
  const metrics = useMemo(() => {
    const m = computeKanaLesson00Metrics(kanaStat);
    return {
      ...m,
      queuedCount: Math.max(m.queuedCount, kanaSrsCount),
    };
  }, [kanaStat, kanaSrsCount]);

  const practicedSet = useMemo(
    () => new Set(kanaStat?.kanjiPracticedChars ?? []),
    [kanaStat?.kanjiPracticedChars]
  );
  const srsFrontSet = useMemo(() => new Set(srsCards.map((c) => c.front)), [srsCards]);

  const isSelectedInSrs = srsFrontSet.has(activeDisplayChar);

  const handleSelectEntry = useCallback(
    (entry: KanaEntry, scriptOverride?: 'hiragana' | 'katakana') => {
      const scr = scriptOverride ?? activeScript;
      setSelectedEntryId(entry.id);
      setYoonPart('base');
      speakJapanese(getSafeKanaTtsText(entry, scr));
    },
    [activeScript, setSelectedEntryId, setYoonPart, speakJapanese]
  );

  const handleQueueSingleKana = useCallback(
    (entry: KanaEntry, scr: 'hiragana' | 'katakana') => {
      const front = scr === 'hiragana' ? entry.hiragana : entry.katakana;
      const counter = scr === 'hiragana' ? entry.katakana : entry.hiragana;
      const exWord = scr === 'hiragana' ? entry.exampleWordHira : entry.exampleWordKata;
      addSrsCard({
        sourceId: `kana-${scr === 'hiragana' ? 'hira' : 'kata'}-${entry.id}`,
        front,
        reading: entry.romaji,
        meaning: isVi
          ? `${scr === 'hiragana' ? 'Hiragana' : 'Katakana'} /${entry.romaji}/ · Đối ứng ${counter}`
          : `${scr === 'hiragana' ? 'Hiragana' : 'Katakana'} /${entry.romaji}/ · Pair ${counter}`,
        jlpt: 'N5',
        lesson: 0,
        kind: 'custom',
        context: `${exWord} — ${isVi ? entry.exampleVi : entry.exampleEn}`,
      });
      recordLessonSkillProgress(0, {
        vocabQueuedCount: kanaSrsCount + (srsFrontSet.has(front) ? 0 : 1),
        kanjiTotal: 92,
      });
    },
    [addSrsCard, isVi, kanaSrsCount, recordLessonSkillProgress, srsFrontSet]
  );

  const handleQueueGroupBatch = useCallback(
    (entries: KanaEntry[], scr: 'hiragana' | 'katakana') => {
      const added = addSrsCardsBatch(
        entries.map((entry) => {
          const front = scr === 'hiragana' ? entry.hiragana : entry.katakana;
          const counter = scr === 'hiragana' ? entry.katakana : entry.hiragana;
          const exWord = scr === 'hiragana' ? entry.exampleWordHira : entry.exampleWordKata;
          return {
            sourceId: `kana-${scr === 'hiragana' ? 'hira' : 'kata'}-${entry.id}`,
            front,
            reading: entry.romaji,
            meaning: isVi
              ? `${scr === 'hiragana' ? 'Hiragana' : 'Katakana'} /${entry.romaji}/ · Đối ứng ${counter}`
              : `${scr === 'hiragana' ? 'Hiragana' : 'Katakana'} /${entry.romaji}/ · Pair ${counter}`,
            jlpt: 'N5',
            lesson: 0,
            kind: 'custom' as const,
            context: `${exWord} — ${isVi ? entry.exampleVi : entry.exampleEn}`,
          };
        })
      );
      if (added > 0) {
        recordLessonSkillProgress(0, {
          vocabQueuedCount: kanaSrsCount + added,
          kanjiTotal: 92,
        });
      }
    },
    [addSrsCardsBatch, isVi, kanaSrsCount, recordLessonSkillProgress]
  );

  const handleStrokeGraded = useCallback(
    (gradedChar: string, _score: number, tier: 'Verified' | 'Refining' | 'Review Stroke Order') => {
      if (tier === 'Verified' || tier === 'Refining') {
        recordLessonSkillProgress(0, {
          kanjiPracticedChar: gradedChar,
          kanjiTotal: 92,
        });
      }
    },
    [recordLessonSkillProgress]
  );

  // ============================================================================
  // 20-Question Kana Quiz State
  // ============================================================================
  const [quizQuestions, setQuizQuestions] = useState<KanaQuizQuestion[]>(() =>
    buildKanaQuizQuestions(20)
  );
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizCompleted, setQuizCompleted] = useState(false);

  const currentQuestion = quizQuestions[quizIdx];
  const currentSelectedOpt = currentQuestion ? quizAnswers[currentQuestion.id] : undefined;
  const currentAnswered = typeof currentSelectedOpt === 'number';

  useEffect(() => {
    if (
      mode === 'quiz' &&
      !quizCompleted &&
      currentQuestion?.mode === 'listen' &&
      !currentAnswered &&
      audioEnabled
    ) {
      speakJapanese(currentQuestion.ttsText);
    }
  }, [mode, quizCompleted, currentQuestion, currentAnswered, audioEnabled, speakJapanese]);

  const handlePickQuizOption = useCallback(
    (optIdx: number) => {
      if (!currentQuestion || typeof quizAnswers[currentQuestion.id] === 'number') return;
      const nextAnswers = { ...quizAnswers, [currentQuestion.id]: optIdx };
      setQuizAnswers(nextAnswers);

      // If final question answered, record quiz metrics immediately
      if (quizIdx === quizQuestions.length - 1) {
        let correctCount = 0;
        const confusedMistakes: Record<string, number> = {};
        for (const q of quizQuestions) {
          const picked = nextAnswers[q.id];
          if (picked === q.correctIdx) {
            correctCount += 1;
          } else if (q.pairKey) {
            confusedMistakes[q.pairKey] = (confusedMistakes[q.pairKey] ?? 0) + 1;
          }
        }
        recordKanaQuizResult(correctCount, quizQuestions.length, confusedMistakes);
      }
    },
    [currentQuestion, quizAnswers, quizIdx, quizQuestions, recordKanaQuizResult]
  );

  const handleNextQuizQuestion = useCallback(() => {
    if (quizIdx < quizQuestions.length - 1) {
      setQuizIdx((i) => i + 1);
    } else {
      setQuizCompleted(true);
    }
  }, [quizIdx, quizQuestions.length]);

  const handleRestartQuiz = useCallback(() => {
    setQuizQuestions(buildKanaQuizQuestions(20));
    setQuizIdx(0);
    setQuizAnswers({});
    setQuizCompleted(false);
  }, []);

  const quizSummary = useMemo(() => {
    let correct = 0;
    const missedQuestions: KanaQuizQuestion[] = [];
    const pairCounts: Record<string, number> = {};
    for (const q of quizQuestions) {
      const picked = quizAnswers[q.id];
      if (picked === q.correctIdx) {
        correct += 1;
      } else if (typeof picked === 'number') {
        missedQuestions.push(q);
        if (q.pairKey) {
          pairCounts[q.pairKey] = (pairCounts[q.pairKey] ?? 0) + 1;
        }
      }
    }
    const pct = quizQuestions.length > 0 ? Math.round((correct / quizQuestions.length) * 100) : 0;
    return { correct, total: quizQuestions.length, pct, missedQuestions, pairCounts };
  }, [quizQuestions, quizAnswers]);

  const handleQueueMissedQuizKana = useCallback(() => {
    const cards = quizSummary.missedQuestions.map((q) => {
      const entry = findKanaEntryByChar(q.targetChar);
      const exWord = entry
        ? q.script === 'hiragana'
          ? entry.exampleWordHira
          : entry.exampleWordKata
        : q.targetChar;
      return {
        sourceId: `kana-${q.script === 'hiragana' ? 'hira' : 'kata'}-${entry?.id ?? q.targetReading}`,
        front: q.targetChar,
        reading: q.targetReading,
        meaning: isVi
          ? `${q.script === 'hiragana' ? 'Hiragana' : 'Katakana'} /${q.targetReading}/ · Đối ứng ${q.targetCounterpart}`
          : `${q.script === 'hiragana' ? 'Hiragana' : 'Katakana'} /${q.targetReading}/ · Pair ${q.targetCounterpart}`,
        jlpt: 'N5' as const,
        lesson: 0,
        kind: 'custom' as const,
        context: entry ? `${exWord} — ${isVi ? entry.exampleVi : entry.exampleEn}` : q.explanationVi,
      };
    });
    const added = addSrsCardsBatch(cards);
    if (added > 0) {
      recordLessonSkillProgress(0, {
        vocabQueuedCount: kanaSrsCount + added,
        kanjiTotal: 92,
      });
    }
  }, [addSrsCardsBatch, isVi, kanaSrsCount, quizSummary.missedQuestions, recordLessonSkillProgress]);

  const activeConfusedGroups = useMemo(
    () => KANA_CONFUSED_PAIRS.filter((g) => g.script === activeScript),
    [activeScript]
  );

  const currentGroupEntries = useMemo(() => {
    if (groupTab === 'gojuon') return KANA_GOJUON;
    if (groupTab === 'dakuten') return KANA_DAKUTEN;
    if (groupTab === 'yoon') return KANA_YOON;
    return [];
  }, [groupTab]);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header & Metrics */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setRoute('learning-path')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('Quay lại Lộ trình N5–N1', 'Back to N5–N1 Path')}
          </button>

          <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant">
            <span className="font-mono whitespace-nowrap">
              {t('Tập nét', 'Traced')}:{' '}
              <strong className="text-on-surface">
                {metrics.tracedCount}/{metrics.tracedTarget}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono whitespace-nowrap">
              {t('Thẻ SRS', 'SRS Deck')}:{' '}
              <strong className="text-on-surface">{metrics.queuedCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono whitespace-nowrap">
              Quiz:{' '}
              <strong className={metrics.mastered ? 'text-secondary' : 'text-on-surface'}>
                {kanaStat?.drillsTotal ? `${metrics.quizBestCorrect}/20 (${metrics.quizPct}%)` : t('Chưa thi', 'Not taken')}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-on-surface/10 pb-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-primary font-semibold">
              {t('Nhập môn Pre-N5 · Bài 00', 'Pre-N5 Foundation · Lesson 00')}
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface mt-1">
              {t(
                'Bảng chữ cái & Phát âm chuẩn (Kana)',
                'Japanese Kana & Pronunciation Studio'
              )}
            </h1>
            <p className="text-sm text-on-surface-variant mt-1 max-w-2xl">
              {t(
                'Làm chủ Hiragana & Katakana qua 4 nhóm âm tiết, luyện thứ tự nét KanjiVG, nạp SRS và kiểm tra phản xạ 20 câu trước khi bước vào Bài 01.',
                'Master Hiragana & Katakana across all 4 phonetic groups with audio, KanjiVG stroke tracing, SM-2 SRS queueing, and a 20-question reflex quiz.'
              )}
            </p>
          </div>

          {/* Main Script / Quiz Switcher */}
          <div className="inline-flex items-center p-1 rounded-lg bg-surface-container-low border border-on-surface/10 self-start shrink-0">
            <button
              type="button"
              onClick={() => setMode('hiragana')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'hiragana'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('Hiragana (ひらがな)', 'Hiragana (ひらがな)')}
            </button>
            <button
              type="button"
              onClick={() => setMode('katakana')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'katakana'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('Katakana (カタカナ)', 'Katakana (カタカナ)')}
            </button>
            <button
              type="button"
              onClick={() => setMode('quiz')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                mode === 'quiz'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              {t('Kana Quiz (20 câu)', 'Kana Quiz (20Q)')}
            </button>
          </div>
        </div>
      </header>

      {/* MODE 1 & 2: HIRAGANA / KATAKANA STUDIO */}
      {mode !== 'quiz' && (
        <div className="space-y-5">
          {/* 4 Group Sub-tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {
                    id: 'gojuon',
                    vi: '1. Âm cơ bản (Gojūon · 46)',
                    en: '1. Gojūon (46)',
                  },
                  {
                    id: 'dakuten',
                    vi: '2. Âm đục & Bán đục (25)',
                    en: '2. Dakuten & Handakuten (25)',
                  },
                  {
                    id: 'yoon',
                    vi: '3. Âm ghép (Yōon · 33)',
                    en: '3. Yōon Digraphs (33)',
                  },
                  {
                    id: 'special',
                    vi: '4. Trường âm · っ · ん · Trợ từ',
                    en: '4. Long Vowels · っ · ん · Particles',
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGroupTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    groupTab === tab.id
                      ? 'bg-primary-fixed text-primary border-primary/30 font-semibold'
                      : 'bg-surface-container-lowest text-on-surface-variant border-on-surface/10 hover:text-on-surface'
                  }`}
                >
                  {isVi ? tab.vi : tab.en}
                </button>
              ))}
            </div>

            {groupTab !== 'special' && (
              <button
                type="button"
                onClick={() => handleQueueGroupBatch(currentGroupEntries, activeScript)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 hover:border-primary/40 text-xs font-medium text-on-surface transition-colors cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5 text-primary" />
                {t(
                  `Nạp cả nhóm (${currentGroupEntries.length} chữ) vào SRS`,
                  `Queue Group (${currentGroupEntries.length}) to SRS`
                )}
              </button>
            )}
          </div>

          {groupTab === 'special' ? (
            /* GROUP 4: SPECIAL PHONETIC RULES */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {KANA_SPECIAL_RULES.map((rule) => (
                <section
                  key={rule.id}
                  className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-lg font-bold text-on-surface">
                        {isVi ? rule.titleVi : rule.titleEn}
                      </h2>
                      <p className="text-xs text-primary font-medium mt-0.5">
                        {isVi ? rule.subtitleVi : rule.subtitleEn}
                      </p>
                    </div>
                    <div className="px-2.5 py-1 rounded bg-surface-container-low border border-on-surface/10 font-jp text-sm font-bold text-on-surface whitespace-nowrap shrink-0">
                      {activeScript === 'hiragana' ? rule.symbolHira : rule.symbolKata}
                    </div>
                  </div>

                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {isVi ? rule.explanationVi : rule.explanationEn}
                  </p>

                  <div className="space-y-2 pt-1">
                    {rule.pairs.map((pair) => (
                      <div
                        key={pair.id}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-md bg-surface-container-low border border-on-surface/10"
                      >
                        <button
                          type="button"
                          onClick={() => speakJapanese(pair.leftJp)}
                          className="flex items-center justify-between gap-2 p-2 rounded bg-surface-container-lowest hover:border-primary/40 border border-on-surface/10 text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-jp text-base font-bold text-on-surface">
                              {pair.leftJp}
                            </div>
                            <div className="text-[11px] font-mono text-on-surface-variant">
                              {pair.leftRomaji}
                            </div>
                            <div className="text-xs text-on-surface-variant truncate">
                              {isVi ? pair.leftVi : pair.leftEn}
                            </div>
                          </div>
                          <Volume2
                            className={`w-4 h-4 shrink-0 ${
                              speakingText === pair.leftJp ? 'text-primary' : 'text-on-surface-variant'
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => speakJapanese(pair.rightJp)}
                          className="flex items-center justify-between gap-2 p-2 rounded bg-surface-container-lowest hover:border-primary/40 border border-on-surface/10 text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-jp text-base font-bold text-primary">
                              {pair.rightJp}
                            </div>
                            <div className="text-[11px] font-mono text-on-surface-variant">
                              {pair.rightRomaji}
                            </div>
                            <div className="text-xs text-on-surface-variant truncate">
                              {isVi ? pair.rightVi : pair.rightEn}
                            </div>
                          </div>
                          <Volume2
                            className={`w-4 h-4 shrink-0 ${
                              speakingText === pair.rightJp ? 'text-primary' : 'text-on-surface-variant'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            /* TWO-ZONE INTERACTIVE CHART + STROKE / SRS INSPECTOR */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Zone: Kana Matrix */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-5">
                  {groupTab === 'gojuon' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-5 gap-2 text-center pb-1 border-b border-on-surface/10">
                        {KANA_VOWEL_COLS.map((v) => (
                          <div
                            key={v}
                            className="text-[11px] font-mono font-semibold uppercase text-on-surface-variant"
                          >
                            {v}
                          </div>
                        ))}
                      </div>
                      <div className="space-y-2">
                        {KANA_GOJUON_ROWS.map((row) => {
                          const rowEntries = KANA_GOJUON.filter((e) => e.rowKey === row.key);
                          return (
                            <div key={row.key} className="grid grid-cols-5 gap-2">
                              {KANA_VOWEL_COLS.map((_, colIdx) => {
                                const entry = rowEntries.find((e) => e.colIdx === colIdx);
                                if (!entry) {
                                  return (
                                    <div
                                      key={`${row.key}-${colIdx}`}
                                      className="h-16 rounded-md bg-surface-container-low/40 border border-dashed border-on-surface/5"
                                    />
                                  );
                                }
                                const mainChar =
                                  activeScript === 'hiragana' ? entry.hiragana : entry.katakana;
                                const subChar =
                                  activeScript === 'hiragana' ? entry.katakana : entry.hiragana;
                                const isSelected = selectedEntry.id === entry.id;
                                const isTraced = practicedSet.has(mainChar);
                                const isQueued = srsFrontSet.has(mainChar);
                                return (
                                  <button
                                    key={entry.id}
                                    type="button"
                                    onClick={() => handleSelectEntry(entry)}
                                    className={`relative h-16 rounded-md border flex flex-col items-center justify-center transition-all cursor-pointer ${
                                      isSelected
                                        ? 'bg-primary-fixed border-primary text-primary shadow-sm'
                                        : 'bg-surface-container-low/60 hover:bg-surface-container border-on-surface/10 text-on-surface'
                                    }`}
                                  >
                                    <span className="font-jp text-xl sm:text-2xl font-bold leading-none">
                                      {mainChar}
                                    </span>
                                    <span className="text-[11px] font-mono text-on-surface-variant mt-1">
                                      {entry.romaji}{' '}
                                      <span className="font-jp opacity-70">{subChar}</span>
                                    </span>
                                    {(isTraced || isQueued) && (
                                      <span className="absolute top-1 right-1 flex items-center gap-0.5">
                                        {isTraced && (
                                          <Check className="w-3 h-3 text-secondary" />
                                        )}
                                        {isQueued && (
                                          <span
                                            className="w-1.5 h-1.5 rounded-full bg-primary"
                                            title="SRS"
                                          />
                                        )}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {groupTab === 'dakuten' && (
                    <div className="space-y-3">
                      {DAKUTEN_ROW_ORDER.map((rowMeta) => {
                        const rowEntries = KANA_DAKUTEN.filter((e) => e.rowKey === rowMeta.key);
                        return (
                          <div key={rowMeta.key} className="space-y-1.5">
                            <div className="text-xs font-medium text-on-surface-variant">
                              {isVi ? rowMeta.labelVi : rowMeta.labelEn}
                            </div>
                            <div className="grid grid-cols-5 gap-2">
                              {rowEntries.map((entry) => {
                                const mainChar =
                                  activeScript === 'hiragana' ? entry.hiragana : entry.katakana;
                                const subChar =
                                  activeScript === 'hiragana' ? entry.katakana : entry.hiragana;
                                const isSelected = selectedEntry.id === entry.id;
                                const isTraced = practicedSet.has(mainChar);
                                const isQueued = srsFrontSet.has(mainChar);
                                return (
                                  <button
                                    key={entry.id}
                                    type="button"
                                    onClick={() => handleSelectEntry(entry)}
                                    className={`relative h-16 rounded-md border flex flex-col items-center justify-center transition-all cursor-pointer ${
                                      isSelected
                                        ? 'bg-primary-fixed border-primary text-primary shadow-sm'
                                        : 'bg-surface-container-low/60 hover:bg-surface-container border-on-surface/10 text-on-surface'
                                    }`}
                                  >
                                    <span className="font-jp text-xl sm:text-2xl font-bold leading-none">
                                      {mainChar}
                                    </span>
                                    <span className="text-[11px] font-mono text-on-surface-variant mt-1">
                                      {entry.romaji}{' '}
                                      <span className="font-jp opacity-70">{subChar}</span>
                                    </span>
                                    {(isTraced || isQueued) && (
                                      <span className="absolute top-1 right-1 flex items-center gap-0.5">
                                        {isTraced && <Check className="w-3 h-3 text-secondary" />}
                                        {isQueued && (
                                          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                                        )}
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

                  {groupTab === 'yoon' && (
                    <div className="space-y-2.5">
                      {YOON_ROW_ORDER.map((rowMeta) => {
                        const rowEntries = KANA_YOON.filter((e) => e.rowKey === rowMeta.key);
                        return (
                          <div
                            key={rowMeta.key}
                            className="grid grid-cols-3 gap-2 items-center"
                          >
                            {rowEntries.map((entry) => {
                              const mainChar =
                                activeScript === 'hiragana' ? entry.hiragana : entry.katakana;
                              const subChar =
                                activeScript === 'hiragana' ? entry.katakana : entry.hiragana;
                              const isSelected = selectedEntry.id === entry.id;
                              const isQueued = srsFrontSet.has(mainChar);
                              return (
                                <button
                                  key={entry.id}
                                  type="button"
                                  onClick={() => handleSelectEntry(entry)}
                                  className={`relative h-16 rounded-md border flex flex-col items-center justify-center transition-all cursor-pointer ${
                                    isSelected
                                      ? 'bg-primary-fixed border-primary text-primary shadow-sm'
                                      : 'bg-surface-container-low/60 hover:bg-surface-container border-on-surface/10 text-on-surface'
                                  }`}
                                >
                                  <span className="font-jp text-lg sm:text-xl font-bold leading-none">
                                    {mainChar}
                                  </span>
                                  <span className="text-[11px] font-mono text-on-surface-variant mt-1">
                                    {entry.romaji}{' '}
                                    <span className="font-jp opacity-70">{subChar}</span>
                                  </span>
                                  {isQueued && (
                                    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Confusable Pairs Reference */}
                <section className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-serif text-base font-bold text-on-surface flex items-center gap-2">
                      <Eye className="w-4 h-4 text-primary" />
                      {t(
                        `Cặp chữ ${activeScript === 'hiragana' ? 'Hiragana' : 'Katakana'} dễ nhầm`,
                        `Confusable ${activeScript === 'hiragana' ? 'Hiragana' : 'Katakana'} Pairs`
                      )}
                    </h2>
                    <span className="text-[11px] text-on-surface-variant">
                      {t('Nhấn chữ để nghe & xem nét', 'Click character to inspect')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeConfusedGroups.map((group) => (
                      <div
                        key={group.pairKey}
                        className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 space-y-2"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          {group.chars.map((item) => {
                            const matched = findKanaEntryByChar(item.char);
                            return (
                              <button
                                key={item.char}
                                type="button"
                                onClick={() => {
                                  if (matched) {
                                    setGroupTab(matched.group);
                                    handleSelectEntry(matched, group.script);
                                  } else {
                                    speakJapanese(item.char);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-lowest border border-on-surface/10 hover:border-primary/40 text-xs font-medium text-on-surface cursor-pointer"
                              >
                                <span className="font-jp text-base font-bold text-primary">
                                  {item.char}
                                </span>
                                <span className="font-mono text-[11px] text-on-surface-variant">
                                  /{item.romaji}/
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {isVi ? group.ruleVi : group.ruleEn}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right Zone: Inspector & Stroke Order Studio */}
              <aside className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
                  {/* Top Card Identity */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => speakJapanese(getSafeKanaTtsText(selectedEntry, activeScript))}
                        className="w-20 h-20 rounded-lg bg-primary-fixed/50 border border-primary/20 flex flex-col items-center justify-center hover:bg-primary-fixed transition-colors cursor-pointer shrink-0"
                        title={t('Nghe phát âm', 'Play audio')}
                      >
                        <span className="font-jp text-4xl font-bold text-primary leading-none">
                          {activeDisplayChar}
                        </span>
                        <span className="text-xs font-mono text-on-surface-variant mt-1">
                          /{selectedEntry.romaji}/
                        </span>
                      </button>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                          <span className="font-semibold text-on-surface">
                            {activeScript === 'hiragana' ? 'Hiragana' : 'Katakana'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t('Đối ứng', 'Pair')}:{' '}
                            <button
                              type="button"
                              onClick={() =>
                                setMode(activeScript === 'hiragana' ? 'katakana' : 'hiragana')
                              }
                              className="font-jp font-bold text-primary hover:underline cursor-pointer"
                            >
                              {counterpartChar}
                            </button>
                          </span>
                        </div>

                        <div className="text-xs text-on-surface-variant">
                          {selectedEntry.rowLabel}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            speakJapanese(getSafeKanaTtsText(selectedEntry, activeScript))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-low hover:bg-surface-container border border-on-surface/10 text-xs font-medium text-on-surface transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-primary" />
                          {t('Nghe phát âm chuẩn', 'Listen')}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Tip + Example Word */}
                  <div className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 space-y-2">
                    <p className="text-xs text-on-surface leading-relaxed">
                      {isVi ? selectedEntry.tipVi : selectedEntry.tipEn}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(
                          (activeScript === 'hiragana'
                            ? selectedEntry.exampleWordHira
                            : selectedEntry.exampleWordKata
                          ).split(' ')[0]
                        )
                      }
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-surface-container-lowest border border-on-surface/10 hover:border-primary/40 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="font-jp text-sm font-semibold text-on-surface">
                          {activeScript === 'hiragana'
                            ? selectedEntry.exampleWordHira
                            : selectedEntry.exampleWordKata}
                        </span>
                        <span className="text-xs text-on-surface-variant ml-2">
                          {isVi ? selectedEntry.exampleVi : selectedEntry.exampleEn}
                        </span>
                      </div>
                      <Volume2 className="w-3.5 h-3.5 text-primary shrink-0" />
                    </button>
                  </div>

                  {/* SRS Enqueue Control */}
                  <button
                    type="button"
                    onClick={() => handleQueueSingleKana(selectedEntry, activeScript)}
                    className={`w-full py-2.5 px-3 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                      isSelectedInSrs
                        ? 'bg-secondary-fixed/40 text-secondary border border-secondary/30'
                        : 'bg-primary hover:bg-primary-container text-on-primary'
                    }`}
                  >
                    {isSelectedInSrs ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        {t(
                          `Đã có「${activeDisplayChar}」trong hàng đợi SRS`,
                          `「${activeDisplayChar}」is already in SM-2 SRS`
                        )}
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        {t(
                          `Thêm「${activeDisplayChar}」vào hàng đợi SRS`,
                          `Add「${activeDisplayChar}」to SRS Queue`
                        )}
                      </>
                    )}
                  </button>

                  {/* Yōon Stroke Selector */}
                  {selectedEntry.group === 'yoon' && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                        <PenTool className="w-3.5 h-3.5 text-primary" />
                        {t('Chọn nét chữ luyện viết:', 'Select component to trace:')}
                      </span>
                      <div className="inline-flex rounded-md bg-surface-container-low p-0.5 border border-on-surface/10">
                        <button
                          type="button"
                          onClick={() => setYoonPart('base')}
                          className={`px-2.5 py-1 rounded text-xs font-jp font-bold cursor-pointer ${
                            yoonPart === 'base'
                              ? 'bg-primary text-on-primary'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {activeScript === 'hiragana'
                            ? selectedEntry.baseHira
                            : selectedEntry.baseKata}
                        </button>
                        <button
                          type="button"
                          onClick={() => setYoonPart('glide')}
                          className={`px-2.5 py-1 rounded text-xs font-jp font-bold cursor-pointer ${
                            yoonPart === 'glide'
                              ? 'bg-primary text-on-primary'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {activeDisplayChar.slice(1)}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* KanjiVG Stroke Order & Freehand Drawing Canvas */}
                  <KanjiVgSandbox
                    char={strokePracticeChar}
                    lessonNumber={0}
                    compact
                    onGraded={handleStrokeGraded}
                  />
                </div>
              </aside>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: 20-QUESTION KANA QUIZ */}
      {mode === 'quiz' && (
        <section className="max-w-3xl mx-auto">
          {!quizCompleted && currentQuestion ? (
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 sm:p-7 space-y-5">
              {/* Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span className="font-mono font-semibold text-on-surface">
                    {t(`Câu ${quizIdx + 1} / ${quizQuestions.length}`, `Question ${quizIdx + 1} / ${quizQuestions.length}`)}
                  </span>
                  <span className="font-mono">
                    {currentQuestion.mode === 'listen'
                      ? t('Nghe âm chọn chữ', 'Audio Recognition')
                      : currentQuestion.mode === 'confused'
                        ? t('Phân biệt cặp dễ nhầm', 'Confusable Pairs')
                        : t('Phiên âm ↔ Mặt chữ', 'Romaji ↔ Kana')}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-container-low overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${((quizIdx + 1) / quizQuestions.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Prompt */}
              <div className="text-center space-y-4 py-3">
                <p className="text-sm font-medium text-on-surface-variant">
                  {isVi ? currentQuestion.promptVi : currentQuestion.promptEn}
                </p>

                {currentQuestion.mode === 'listen' ? (
                  <button
                    type="button"
                    onClick={() => speakJapanese(currentQuestion.ttsText)}
                    className="mx-auto w-24 h-24 rounded-full bg-primary-fixed hover:bg-primary-fixed/80 border border-primary/30 flex flex-col items-center justify-center gap-1 text-primary transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-8 h-8" />
                    <span className="text-[11px] font-semibold">
                      {t('Nghe lại', 'Replay')}
                    </span>
                  </button>
                ) : (
                  <div className="inline-flex flex-col items-center gap-2">
                    <div className="px-8 py-4 rounded-xl bg-surface-container-low border border-on-surface/10 font-jp text-5xl font-bold text-on-surface">
                      {currentQuestion.displayPrompt}
                    </div>
                    {currentAnswered && (
                      <button
                        type="button"
                        onClick={() => speakJapanese(currentQuestion.ttsText)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {t('Nghe phát âm chuẩn', 'Listen')}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 4 Options */}
              <div className="grid grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = currentSelectedOpt === idx;
                  const isCorrectOpt = idx === currentQuestion.correctIdx;
                  let btnCls =
                    'bg-surface-container-low hover:bg-surface-container border-on-surface/10 text-on-surface';
                  if (currentAnswered) {
                    if (isCorrectOpt) {
                      btnCls =
                        'bg-secondary-fixed/50 border-secondary text-secondary font-bold';
                    } else if (isChosen) {
                      btnCls = 'bg-error-container/50 border-error text-error';
                    } else {
                      btnCls = 'bg-surface-container-low/50 border-on-surface/5 text-on-surface-variant opacity-60';
                    }
                  }

                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      disabled={currentAnswered}
                      onClick={() => handlePickQuizOption(idx)}
                      className={`h-20 rounded-lg border flex items-center justify-center font-jp text-3xl font-bold transition-all ${
                        currentAnswered ? 'cursor-default' : 'cursor-pointer'
                      } ${btnCls}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Feedback & Next */}
              {currentAnswered && (
                <div className="p-4 rounded-md bg-surface-container-low border border-on-surface/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold inline-flex items-center gap-1.5 ${
                        currentSelectedOpt === currentQuestion.correctIdx
                          ? 'text-secondary'
                          : 'text-error'
                      }`}
                    >
                      {currentSelectedOpt === currentQuestion.correctIdx ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          {t('Chính xác!', 'Correct!')}
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4" />
                          {t(
                            `Chưa đúng — Đáp án là「${currentQuestion.options[currentQuestion.correctIdx]?.label}」`,
                            `Incorrect — Answer is「${currentQuestion.options[currentQuestion.correctIdx]?.label}」`
                          )}
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentQuestion.ttsText)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      {t('Nghe', 'Play')}
                    </button>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {isVi ? currentQuestion.explanationVi : currentQuestion.explanationEn}
                  </p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleNextQuizQuestion}
                      className="px-4 py-2 rounded-md bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {quizIdx < quizQuestions.length - 1
                        ? t('Câu tiếp theo →', 'Next Question →')
                        : t('Xem kết quả →', 'Finish & See Results →')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Quiz Result Summary */
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-on-surface/10 pb-5">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-primary font-semibold">
                    {t('Kết quả Kana Quiz 20 câu', '20-Question Kana Quiz Result')}
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                    {quizSummary.correct} / {quizSummary.total} ({quizSummary.pct}%)
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {quizSummary.pct >= 75
                      ? t(
                          'Đạt chuẩn phản xạ Bài 00 (≥75%)! Bạn có thể tự tin bước vào Bài 01.',
                          'Lesson 00 reflex benchmark passed (≥75%)! Ready for Lesson 01.'
                        )
                      : t(
                          'Cần ≥75% để hoàn thành Bài 00. Hãy ôn các chữ hay nhầm và thử lại 20 câu mới.',
                          'Reach ≥75% to master Lesson 00. Review missed characters below and retry.'
                        )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {quizSummary.missedQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleQueueMissedQuizKana}
                      className="px-3.5 py-2 rounded-md bg-primary-fixed text-primary border border-primary/25 hover:bg-primary-fixed/80 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <BookMarked className="w-3.5 h-3.5" />
                      {t(
                        `Nạp ${quizSummary.missedQuestions.length} chữ sai vào SRS`,
                        `Queue ${quizSummary.missedQuestions.length} Missed to SRS`
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRestartQuiz}
                    className="px-4 py-2 rounded-md bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('Làm lại 20 câu mới', 'Retake 20 New Questions')}
                  </button>
                </div>
              </div>

              {quizSummary.missedQuestions.length === 0 ? (
                <div className="p-5 rounded-md bg-secondary-fixed/30 border border-secondary/25 flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-secondary shrink-0" />
                  <p className="text-sm font-medium text-on-surface">
                    {t(
                      'Xuất sắc! Bạn trả lời đúng tuyệt đối cả 20 câu hỏi Kana.',
                      'Perfect score! All 20 Kana reflex questions answered accurately.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-on-surface">
                    {t(
                      `Các chữ cần củng cố (${quizSummary.missedQuestions.length} câu sai)`,
                      `Characters to Review (${quizSummary.missedQuestions.length} missed)`
                    )}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {quizSummary.missedQuestions.map((q) => {
                      const entry = findKanaEntryByChar(q.targetChar);
                      return (
                        <div
                          key={q.id}
                          className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="font-jp text-2xl font-bold text-primary">
                                {q.targetChar}
                              </span>
                              <div>
                                <div className="text-xs font-mono font-semibold text-on-surface">
                                  /{q.targetReading}/ ·{' '}
                                  <span className="font-jp">{q.targetCounterpart}</span>
                                </div>
                                <div className="text-[11px] text-on-surface-variant">
                                  {q.script === 'hiragana' ? 'Hiragana' : 'Katakana'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => speakJapanese(q.ttsText)}
                                className="p-1.5 rounded bg-surface-container-lowest border border-on-surface/10 hover:border-primary/40 text-primary cursor-pointer"
                                title={t('Nghe phát âm', 'Play audio')}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              {entry && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMode(q.script);
                                    setGroupTab(entry.group);
                                    setSelectedEntryId(entry.id);
                                  }}
                                  className="px-2.5 py-1 rounded bg-surface-container-lowest border border-on-surface/10 hover:border-primary/40 text-[11px] font-semibold text-on-surface cursor-pointer whitespace-nowrap"
                                >
                                  {t('Tập viết', 'Trace')}
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-on-surface-variant leading-relaxed">
                            {isVi ? q.explanationVi : q.explanationEn}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
