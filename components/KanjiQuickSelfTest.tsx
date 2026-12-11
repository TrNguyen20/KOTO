'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Volume2,
  Layers,
  RotateCcw,
  ArrowRight,
  PenTool,
  Brain,
  BookOpen,
  X,
} from 'lucide-react';
import {
  buildKanjiSrsIndex,
  getKanjiSrsStatus,
  UnifiedKanjiEntry,
} from '@/lib/kanji-knowledge';
import { KanjiVgSandbox } from '@/components/KanjiVgSandbox';
import { useKoto } from '@/context/KotoContext';

export type SelfTestMode = 'recognition' | 'reading' | 'blind-write';

export interface WritingMasterySummary {
  traced: boolean;
  blindPassed: boolean;
  bestScore: number;
}

interface KanjiQuickSelfTestProps {
  deck: UnifiedKanjiEntry[];
  allCatalog: UnifiedKanjiEntry[];
  writingMasteryMap: Map<string, WritingMasterySummary>;
  onClose: () => void;
  onSelectKanji: (char: string) => void;
}

function pickDistractors(
  target: UnifiedKanjiEntry,
  pool: UnifiedKanjiEntry[],
  mode: SelfTestMode,
  isVi: boolean,
  count = 3
): UnifiedKanjiEntry[] {
  const targetMeaning = (isVi ? target.meaningVi : target.meaningEn).trim().toLowerCase();
  const targetReading = `${target.onyomi}|${target.kunyomi}`.trim().toLowerCase();

  const confusableSet = new Set<string>();
  for (const grp of target.confusables) {
    for (const ch of grp.chars) {
      if (ch !== target.char) confusableSet.add(ch);
    }
  }

  const seenMeanings = new Set<string>([targetMeaning]);
  const seenReadings = new Set<string>([targetReading]);

  const isDistinctCandidate = (item: UnifiedKanjiEntry): boolean => {
    if (item.char === target.char) return false;
    const m = (isVi ? item.meaningVi : item.meaningEn).trim().toLowerCase();
    const r = `${item.onyomi}|${item.kunyomi}`.trim().toLowerCase();
    if (mode === 'recognition' && seenMeanings.has(m)) return false;
    if (mode === 'reading' && seenReadings.has(r)) return false;
    return true;
  };

  const seed = target.char.codePointAt(0) ?? 1;
  const deterministicSort = (arr: UnifiedKanjiEntry[]) =>
    [...arr].sort((a, b) => {
      const ka = ((a.char.codePointAt(0) ?? 0) * 31 + seed) % 97;
      const kb = ((b.char.codePointAt(0) ?? 0) * 31 + seed) % 97;
      return ka - kb;
    });

  const tier1Confusables = deterministicSort(
    pool.filter((item) => confusableSet.has(item.char) && isDistinctCandidate(item))
  );
  const tier2SameRadical = deterministicSort(
    pool.filter(
      (item) =>
        !confusableSet.has(item.char) &&
        item.radicalNormalized === target.radicalNormalized &&
        isDistinctCandidate(item)
    )
  );
  const tier3SameJlpt = deterministicSort(
    pool.filter(
      (item) =>
        !confusableSet.has(item.char) &&
        item.radicalNormalized !== target.radicalNormalized &&
        item.officialJlpt === target.officialJlpt &&
        isDistinctCandidate(item)
    )
  );
  const tier4Rest = deterministicSort(pool.filter((item) => isDistinctCandidate(item)));

  const chosen: UnifiedKanjiEntry[] = [];
  const chosenChars = new Set<string>([target.char]);

  for (const list of [tier1Confusables, tier2SameRadical, tier3SameJlpt, tier4Rest]) {
    for (const cand of list) {
      if (chosen.length >= count) break;
      if (chosenChars.has(cand.char)) continue;
      if (!isDistinctCandidate(cand)) continue;
      chosen.push(cand);
      chosenChars.add(cand.char);
      seenMeanings.add((isVi ? cand.meaningVi : cand.meaningEn).trim().toLowerCase());
      seenReadings.add(`${cand.onyomi}|${cand.kunyomi}`.trim().toLowerCase());
    }
    if (chosen.length >= count) break;
  }

  return chosen;
}

export function KanjiQuickSelfTest({
  deck,
  allCatalog,
  writingMasteryMap,
  onClose,
  onSelectKanji,
}: KanjiQuickSelfTestProps) {
  const {
    srsCards,
    addSrsCard,
    gradeOrAddKanjiSrs,
    speakJapanese,
    recordLessonSkillProgress,
    t,
    uiLocale,
  } = useKoto();
  const isVi = uiLocale === 'vi';

  const kanjiSrsIndex = useMemo(() => buildKanjiSrsIndex(srsCards), [srsCards]);

  // Smart priority queue: Due -> Lapses / Unverified Blind Write -> Learning -> Unqueued -> Mastered
  // Snapshot at session reset via sessionSeed so grading mid-session doesn't shuffle active deck
  const [sessionSeed, setSessionSeed] = useState(0);
  const testDeck = useMemo(() => {
    void sessionSeed;
    const priorityRank = (entry: UnifiedKanjiEntry): number => {
      const st = getKanjiSrsStatus(entry.char, kanjiSrsIndex);
      const w = writingMasteryMap.get(entry.char);
      if (st.status === 'due') return 0;
      if (st.lapses > 0 || !w?.blindPassed) return 1;
      if (st.status === 'learning') return 2;
      if (st.status === 'unqueued') return 3;
      return 4;
    };
    return [...deck]
      .sort((a, b) => priorityRank(a) - priorityRank(b))
      .slice(0, 15);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck, sessionSeed]);

  const [mode, setMode] = useState<SelfTestMode>('recognition');
  const [autoSyncSrs, setAutoSyncSrs] = useState(true);
  const [idx, setIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedChars, setMissedChars] = useState<string[]>([]);
  const [blindScore, setBlindScore] = useState<number | null>(null);
  const [lastSyncedOutcome, setLastSyncedOutcome] = useState<'good' | 'again' | null>(null);
  const [finished, setFinished] = useState(false);

  const current = testDeck[idx] ?? testDeck[0];

  const options = useMemo(() => {
    if (!current || mode === 'blind-write') return [];
    const distractors = pickDistractors(current, allCatalog, mode, isVi, 3);
    const all = [current, ...distractors];
    const seed = (current.char.codePointAt(0) ?? 7) + idx * 13;
    return [...all].sort((a, b) => {
      const ha = ((a.char.codePointAt(0) ?? 0) * 17 + seed) % 53;
      const hb = ((b.char.codePointAt(0) ?? 0) * 17 + seed) % 53;
      return ha - hb;
    });
  }, [current, allCatalog, mode, isVi, idx]);

  const resetSession = (nextMode?: SelfTestMode) => {
    if (nextMode) setMode(nextMode);
    setSessionSeed((s) => s + 1);
    setIdx(0);
    setSelectedChoice(null);
    setCorrectCount(0);
    setMissedChars([]);
    setBlindScore(null);
    setLastSyncedOutcome(null);
    setFinished(false);
  };

  if (!current || testDeck.length === 0) {
    return (
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/15 p-6 text-center space-y-3">
        <p className="text-sm text-on-surface-variant">
          {t(
            'Không có chữ Kanji nào trong bộ lọc hiện tại để kiểm tra.',
            'No Kanji match the current filter to quiz.'
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          {t('Quay lại Bảng tổng hợp', 'Back to Matrix')}
        </button>
      </div>
    );
  }

  const syncAnswerToSrs = (entry: UnifiedKanjiEntry, grade: 'good' | 'again') => {
    gradeOrAddKanjiSrs(
      {
        char: entry.char,
        reading: `${entry.onyomi} / ${entry.kunyomi}`,
        meaning: isVi ? entry.meaningVi : entry.meaningEn,
        jlpt: entry.officialJlpt,
        lesson: entry.lesson,
        context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
      },
      grade
    );
    setLastSyncedOutcome(grade);
  };

  const handleSelectOption = (chosenChar: string) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(chosenChar);
    const isCorrect = chosenChar === current.char;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      if (autoSyncSrs) {
        syncAnswerToSrs(current, 'good');
      }
    } else {
      setMissedChars((prev) =>
        prev.includes(current.char) ? prev : [...prev, current.char]
      );
      if (autoSyncSrs) {
        syncAnswerToSrs(current, 'again');
      }
    }
  };

  const handleNext = () => {
    if (idx + 1 >= testDeck.length) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
      setSelectedChoice(null);
      setBlindScore(null);
      setLastSyncedOutcome(null);
    }
  };

  const queueSingleToSrs = (entry: UnifiedKanjiEntry) => {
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
  };

  const srsMeta = getKanjiSrsStatus(current.char, kanjiSrsIndex);

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-primary/25 p-5 sm:p-6 space-y-5">
      {/* Header & Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/20 pb-4">
        <div>
          <div className="text-xs font-mono text-outline tabular-nums">
            {t(
              `Tự kiểm tra thông minh · ${testDeck.length} chữ ưu tiên thẻ đến hạn & viết mù`,
              `Smart Self-Test · ${testDeck.length} due & unverified Kanji prioritized`
            )}
          </div>
          <h3 className="font-serif text-xl font-bold text-on-surface mt-0.5">
            {t('Luyện phản xạ & Viết mù Kanji', 'Active Recall & Blind Writing Lab')}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSyncSrs((v) => !v)}
            className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
              autoSyncSrs
                ? 'bg-tertiary-fixed/35 border-tertiary/40 text-tertiary'
                : 'bg-surface-container-low border-on-surface/10 text-outline'
            }`}
            title={t(
              'Tự động ghi nhận kết quả trả lời và viết mù vào thuật toán SM-2 SRS',
              'Automatically update SM-2 SRS memory cards on quiz & blind-write answers'
            )}
          >
            {autoSyncSrs
              ? t('✓ Đồng bộ SM-2 SRS', '✓ SM-2 SRS Sync')
              : t('Chỉ luyện nháp', 'Practice Only')}
          </button>

          <div className="flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            {(
              [
                {
                  id: 'recognition' as const,
                  icon: Brain,
                  label: t('Nhận mặt & Nghĩa', 'Meaning'),
                },
                {
                  id: 'reading' as const,
                  icon: BookOpen,
                  label: t('Âm On / Kun', 'Readings'),
                },
                {
                  id: 'blind-write' as const,
                  icon: PenTool,
                  label: t('Viết mù Canvas', 'Blind Write'),
                },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => resetSession(m.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    mode === m.id
                      ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                      : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md bg-surface-container-low border border-on-surface/10 text-outline hover:text-on-surface cursor-pointer"
            title={t('Đóng kiểm tra', 'Close self-test')}
            aria-label={t('Đóng kiểm tra', 'Close self-test')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {finished ? (
        <div className="py-6 space-y-5 text-center max-w-xl mx-auto">
          <div className="text-xs font-mono text-outline tabular-nums">
            {t('Hoàn thành lượt tự kiểm tra', 'Self-Test Complete')}
          </div>
          <div className="font-serif text-4xl font-bold text-primary tabular-nums">
            {correctCount} / {testDeck.length}
          </div>
          <p className="text-sm text-on-surface-variant">
            {missedChars.length === 0
              ? t(
                  'Xuất sắc! Bạn đã vượt qua toàn bộ chữ Kanji trong phiên kiểm tra này.',
                  'Outstanding! You nailed every Kanji in this drill session.'
                )
              : t(
                  `Có ${missedChars.length} chữ cần củng cố thêm. Lịch SM-2 đã ghi nhận và bạn có thể bấm từng chữ để xem lại chiết tự.`,
                  `${missedChars.length} Kanji need reinforcement. Click any character below to inspect its radical breakdown.`
                )}
          </p>

          {missedChars.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {missedChars.map((ch) => {
                const entry = testDeck.find((x) => x.char === ch);
                if (!entry) return null;
                const alreadySrs = getKanjiSrsStatus(ch, kanjiSrsIndex).status !== 'unqueued';
                return (
                  <div
                    key={ch}
                    className="flex items-center gap-2 px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant/30"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectKanji(ch)}
                      className="font-serif text-lg font-bold text-primary hover:underline cursor-pointer"
                    >
                      {ch}
                    </button>
                    <span className="text-xs text-on-surface-variant">
                      {isVi ? entry.shortMeaningVi : entry.shortMeaningEn}
                    </span>
                    <button
                      type="button"
                      disabled={alreadySrs}
                      onClick={() => queueSingleToSrs(entry)}
                      className="px-2 py-1 rounded-sm text-[11px] font-semibold bg-primary text-on-primary disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      {alreadySrs ? t('Đã có SRS', 'In SRS') : t('+ SRS', '+ SRS')}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => resetSession()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Làm lại lượt mới', 'Restart Drill')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface cursor-pointer whitespace-nowrap"
            >
              {t('Về Bảng tổng hợp', 'Back to Matrix')}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Progress Bar */}
          <div className="flex items-center justify-between gap-4 text-xs font-mono text-outline tabular-nums">
            <span>
              {t(`Câu ${idx + 1} / ${testDeck.length}`, `Item ${idx + 1} / ${testDeck.length}`)}
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${((idx + 1) / testDeck.length) * 100}%` }}
              />
            </div>
            <span>
              {t(`Đúng: ${correctCount}`, `Score: ${correctCount}`)}
            </span>
          </div>

          {mode === 'blind-write' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/25 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-outline tabular-nums">
                    {current.officialJlpt}
                    {current.lesson >= 1
                      ? ` · ${t(`Bài ${current.lesson}`, `L${current.lesson}`)}`
                      : ` · ${t('Đối chiếu', 'Ref')}`}
                    {` · ${current.strokes} ${t('nét', 'strokes')} · ${current.radicalNormalized}`}
                  </div>
                  <div className="font-serif text-xl font-bold text-on-surface mt-1">
                    {isVi ? current.meaningVi : current.meaningEn}
                  </div>
                  <div className="text-xs text-secondary mt-1">
                    On: <strong className="font-serif">{current.onyomi}</strong> · Kun:{' '}
                    <strong className="font-serif">{current.kunyomi}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakJapanese(current.compounds[0]?.word ?? current.char)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-lowest border border-on-surface/10 text-xs font-semibold text-secondary cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{t('Nghe gợi ý', 'Listen')}</span>
                  </button>
                  {srsMeta.status === 'unqueued' && (
                    <button
                      type="button"
                      onClick={() => queueSingleToSrs(current)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{t('Nạp SRS', 'Add SRS')}</span>
                    </button>
                  )}
                </div>
              </div>

              <KanjiVgSandbox
                key={`selftest-${current.char}`}
                char={current.char}
                lessonNumber={current.lesson >= 1 ? current.lesson : undefined}
                expectedStrokesFallback={current.strokes}
                compact
                defaultBlind
                selfTestMode
                onGraded={(gradedChar, score, _tier, meta) => {
                  const wasAlreadyGraded = blindScore !== null;
                  setBlindScore(score);
                  recordLessonSkillProgress(current.lesson >= 1 ? current.lesson : 0, {
                    kanjiPracticedChar: gradedChar,
                    kanjiTracedChar: meta.isBlind ? undefined : gradedChar,
                    kanjiBlindPassedChar:
                      meta.isBlind && score >= 75 ? gradedChar : undefined,
                    kanjiStrokeScore: { char: gradedChar, score },
                  });
                  if (!wasAlreadyGraded) {
                    if (score >= 75) {
                      setCorrectCount((c) => c + 1);
                      if (autoSyncSrs) {
                        syncAnswerToSrs(current, 'good');
                      }
                    } else {
                      setMissedChars((prev) =>
                        prev.includes(gradedChar) ? prev : [...prev, gradedChar]
                      );
                      if (autoSyncSrs) {
                        syncAnswerToSrs(current, 'again');
                      }
                    }
                  }
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="text-xs text-outline tabular-nums">
                  {blindScore !== null
                    ? t(
                        `Điểm viết mù: ${blindScore}% (Đạt từ 75%)${lastSyncedOutcome ? ` · Đã lưu SRS (${lastSyncedOutcome === 'good' ? 'Tốt' : 'Ôn lại 10p'})` : ''}`,
                        `Blind score: ${blindScore}% (Pass ≥ 75%)${lastSyncedOutcome ? ` · SRS synced (${lastSyncedOutcome})` : ''}`
                      )
                    : t(
                        'Hãy viết chữ Kanji từ trí nhớ rồi bấm "Chấm nét vẽ".',
                        'Draw from memory and click "Check Shape" to score.'
                      )}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {idx + 1 >= testDeck.length
                      ? t('Xem kết quả', 'Finish')
                      : t('Chữ tiếp theo', 'Next Kanji')}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Prompt Card */}
              <div className="p-5 rounded-md bg-surface-container-low border border-outline-variant/25 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-md bg-surface-container-lowest border border-on-surface/15 flex items-center justify-center font-serif text-5xl font-bold text-primary shrink-0">
                    {current.char}
                  </div>
                  <div>
                    <div className="text-xs font-mono text-outline tabular-nums">
                      {current.officialJlpt}
                      {current.lesson >= 1
                        ? ` · ${t(`Bài ${current.lesson}`, `L${current.lesson}`)}`
                        : ` · ${t('Đối chiếu', 'Ref')}`}
                      {` · ${current.strokes} ${t('nét', 'strokes')}`}
                    </div>
                    <div className="text-sm font-semibold text-on-surface mt-1">
                      {mode === 'recognition'
                        ? t(
                            'Chọn ý nghĩa đúng của chữ Kanji này:',
                            'Select the accurate meaning for this Kanji:'
                          )
                        : t(
                            `Chọn âm đọc On / Kun đúng của 「${current.char}」 (${isVi ? current.meaningVi : current.meaningEn}):`,
                            `Select the accurate On / Kun reading for 「${current.char}」 (${current.meaningEn}):`
                          )}
                    </div>
                  </div>
                </div>

                {selectedChoice !== null && (
                  <button
                    type="button"
                    onClick={() => speakJapanese(current.compounds[0]?.word ?? current.char)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-lowest border border-on-surface/10 text-xs font-semibold text-secondary cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{t('Nghe phát âm', 'Play Audio')}</span>
                  </button>
                )}
              </div>

              {/* Options Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {options.map((opt) => {
                  const isCorrect = opt.char === current.char;
                  const isChosen = selectedChoice === opt.char;
                  let cardStyle =
                    'bg-surface-container-lowest border-on-surface/15 hover:border-primary/45 text-on-surface';
                  if (selectedChoice !== null) {
                    if (isCorrect) {
                      cardStyle = 'bg-tertiary-fixed/35 border-tertiary text-on-surface';
                    } else if (isChosen) {
                      cardStyle = 'bg-error-container/40 border-error text-on-surface';
                    } else {
                      cardStyle = 'bg-surface-container-low border-on-surface/10 opacity-55';
                    }
                  }

                  return (
                    <button
                      key={opt.char}
                      type="button"
                      disabled={selectedChoice !== null}
                      onClick={() => handleSelectOption(opt.char)}
                      className={`min-h-[56px] p-4 rounded-md border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${cardStyle}`}
                    >
                      <div className="min-w-0">
                        {mode === 'recognition' ? (
                          <>
                            <div className="text-sm font-bold truncate">
                              {isVi ? opt.meaningVi : opt.meaningEn}
                            </div>
                            {selectedChoice !== null && (
                              <div className="text-xs text-outline mt-0.5">
                                {opt.char} · On: {opt.onyomi} · Kun: {opt.kunyomi}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div className="font-serif text-base font-bold truncate">
                              On: {opt.onyomi} · Kun: {opt.kunyomi}
                            </div>
                            {selectedChoice !== null && (
                              <div className="text-xs text-outline mt-0.5">
                                {opt.char} — {isVi ? opt.meaningVi : opt.meaningEn}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {selectedChoice !== null && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-tertiary shrink-0" />
                      )}
                      {selectedChoice !== null && isChosen && !isCorrect && (
                        <XCircle className="w-4 h-4 text-error shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedChoice !== null && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant/15">
                  <div className="text-xs text-on-surface-variant space-y-1">
                    <div>
                      <strong>{t('Mẹo nhớ:', 'Mnemonic:')}</strong>{' '}
                      {isVi ? current.mnemonicVi : current.mnemonicEn}
                    </div>
                    {lastSyncedOutcome && (
                      <div className="text-[11px] font-mono text-tertiary">
                        {lastSyncedOutcome === 'good'
                          ? t('✓ Đã ghi nhận TỐT vào thẻ SM-2 SRS', '✓ Logged GOOD to SM-2 SRS')
                          : t('● Đã hẹn ôn lại sau 10 phút trong SM-2 SRS', '● Re-queued for 10m in SM-2 SRS')}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!autoSyncSrs && srsMeta.status === 'unqueued' && (
                      <button
                        type="button"
                        onClick={() => queueSingleToSrs(current)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5 text-primary" />
                        <span>{t('Nạp vào SRS', 'Add to SRS')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        {idx + 1 >= testDeck.length
                          ? t('Xem kết quả', 'Finish')
                          : t('Câu tiếp theo', 'Next')}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
