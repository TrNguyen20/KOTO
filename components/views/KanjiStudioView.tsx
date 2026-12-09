'use client';

import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Volume2,
  Layers,
  Sparkles,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { KANJI_ITEMS } from '@/lib/koto-data';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { KanjiVgSandbox } from '@/components/KanjiVgSandbox';
import { GuidedNextStepBar } from '@/components/GuidedNextStepBar';
import { preloadKanjiVgForLesson } from '@/lib/kanjivg-scorer';

type KanjiTab = 'minna' | 'dissection' | 'strokes' | 'lexicon' | 'matrix';

const RADICALS = [
  { glyph: '日', labelEn: 'Sun / Day', labelVi: 'Nhật / Mặt trời', kanjiChar: '時' },
  { glyph: '馬', labelEn: 'Horse', labelVi: 'Mã / Ngựa', kanjiChar: '駅' },
  { glyph: '食', labelEn: 'Food / Eat', labelVi: 'Thực / Ăn', kanjiChar: '食' },
  { glyph: '广', labelEn: 'Shelter', labelVi: 'Nghiễm / Mái nhà', kanjiChar: '店' },
  { glyph: '行', labelEn: 'Crossroads', labelVi: 'Hành / Đi', kanjiChar: '行' },
  { glyph: '人', labelEn: 'Person', labelVi: 'Nhân / Người', kanjiChar: '会' },
];

export function KanjiStudioView() {
  const {
    activeLessonNumber,
    selectedKanjiChar,
    openKanji,
    speakJapanese,
    bookmarkedKanji,
    toggleBookmarkKanji,
    addSrsCard,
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

  const activeTier: 'core' | 'deep' | 'all' =
    !hasDeepKanji
      ? 'core'
      : deepLinkedKanji?.tier === 'deep' && tierOverrideForChar !== selectedKanjiChar
        ? 'deep'
        : tierChoice;

  const tierScopedKanjiList = !hasDeepKanji || activeTier === 'all'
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

  const markKanjiPracticed = (charToMark: string) => {
    recordLessonSkillProgress(activeLessonNumber, {
      kanjiPracticedChar: charToMark,
      kanjiTotal: coreKanjiList.length || minnaKanjiList.length,
    });
  };

  const kanji =
    KANJI_ITEMS.find((k) => k.char === selectedKanjiChar) ?? KANJI_ITEMS[0];

  const isBookmarked = bookmarkedKanji.includes(kanji.char);

  return (
    <div className="space-y-6">
      {/* Header & View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '漢字インテリジェンス · Phân tích Bộ thủ & Thứ tự nét viết',
              '漢字インテリジェンス · Radical Dissection & Calligraphy'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Xưởng Kanji & Luyện nét', 'Kanji Intelligence Studio')}
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10">
          {[
            { id: 'minna' as const, label: t('Bài học (L01–102)', 'Curriculum (L01–102)') },
            { id: 'dissection' as const, label: t('Phân tích nét', 'Dissection') },
            { id: 'strokes' as const, label: t('Tập viết nét', 'Stroke Sandbox') },
            { id: 'lexicon' as const, label: t('Từ ghép', 'Compounds') },
            { id: 'matrix' as const, label: t('Bảng tổng hợp', 'Core Matrix') },
          ].map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => {
                setUserTab(tabItem.id);
                setOverriddenTabForChar(tabItem.id === 'minna' ? null : selectedKanjiChar);
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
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

      {/* Minna Lesson Kanji Mode */}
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
                  `Toàn bộ 609 chữ Kanji từ N5 (Bài 01–25), N4 (Bài 26–50), N3 (Bài 51–74), N2 (Bài 75–90) đến N1 (Bài 91–102) hiện đã sẵn sàng kèm nét vẽ KanjiVG cục bộ.`,
                  `All 609 Kanji decks across N5 (L01–25), N4 (L26–50), N3 (L51–74), N2 (L75–90), and N1 (L91–102) are live with local KanjiVG stroke data.`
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
              {/* Left 4 Cols: Lesson Kanji List */}
              <div className="lg:col-span-4 space-y-4">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-outline tabular-nums">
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
                            <div className="text-[10px] font-mono text-outline mt-0.5 tabular-nums">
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

              {/* Right 8 Cols: Active Lesson Kanji Detail + Compounds */}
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
                        <div className="flex items-center gap-2 text-xs font-mono text-outline">
                          <span className="px-2 py-0.5 rounded-xs bg-primary-fixed text-primary font-bold">
                            {activeMinnaKanji.jlpt} · L{String(meta.lessonNumber).padStart(2, '0')}
                          </span>
                          <span className="tabular-nums">
                            {activeMinnaKanji.strokes} {t('Nét', 'Strokes')}
                          </span>
                          <span>·</span>
                          <span>
                            {isVi
                              ? activeMinnaKanji.radicalVi || activeMinnaKanji.radical
                              : activeMinnaKanji.radical}
                          </span>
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

                {/* KanjiVG Animated Vector Stroke Order + Graded Canvas for All 150 N5 Kanji */}
                <KanjiVgSandbox
                  char={activeMinnaKanji.char}
                  expectedStrokesFallback={activeMinnaKanji.strokes}
                  compact
                  onGraded={(gradedChar, score) => {
                    if (score >= 60) {
                      markKanjiPracticed(gradedChar);
                    }
                  }}
                />

                {/* Lesson Kanji Compounds */}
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
                            <span className="text-xs text-outline">{comp.reading}</span>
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
        <>
          {/* Primary Radicals Ribbon */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-3.5 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-outline mr-2">
              {t('Bộ thủ cơ bản:', 'Primary Radicals:')}
            </span>
            {RADICALS.map((rad) => {
              const active = kanji.char === rad.kanjiChar;
              return (
                <button
                  key={rad.glyph}
                  type="button"
                  onClick={() => openKanji(rad.kanjiChar)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary-fixed/40 border-primary/40 text-primary font-semibold'
                      : 'bg-surface-container-low border-outline-variant/20 text-on-surface hover:border-primary/30'
                  }`}
                >
                  <span className="font-serif text-base font-bold">{rad.glyph}</span>
                  <span className="text-[11px] text-outline">
                    {isVi ? rad.labelVi : rad.labelEn}
                  </span>
                </button>
              );
            })}
          </div>

          {activeTab === 'matrix' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {KANJI_ITEMS.map((k) => (
                <button
                  key={k.char}
                  type="button"
                  onClick={() => {
                    openKanji(k.char);
                    setUserTab('dissection');
                    setOverriddenTabForChar(k.char);
                  }}
                  className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 text-left hover:border-primary/45 transition-colors cursor-pointer flex items-center gap-4"
                >
                  <div className="w-16 h-16 rounded-lg bg-surface-container-low border border-on-surface/10 flex items-center justify-center font-serif text-4xl font-bold text-primary shrink-0">
                    {k.char}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-on-surface">
                        {isVi ? k.meaningVi ?? k.meaning : k.meaning}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-tertiary tabular-nums">
                        {k.recall}%
                      </span>
                    </div>
                    <div className="text-xs text-outline mt-0.5">
                      On: {k.onyomi.kana} · Kun: {k.kunyomi.kana}
                    </div>
                    <div className="text-[11px] font-mono text-secondary mt-1">
                      {k.strokes} {t('nét', 'strokes')} · {k.radical} (
                      {isVi ? k.radicalMeaningVi ?? k.radicalMeaning : k.radicalMeaning})
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <aside className="lg:col-span-4 space-y-4">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-2.5">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-outline px-1">
                    {t(
                      `Danh sách Kanji Cốt lõi (${KANJI_ITEMS.length})`,
                      `Active Kanji Roster (${KANJI_ITEMS.length})`
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {KANJI_ITEMS.map((k) => {
                      const selected = k.char === kanji.char;
                      return (
                        <button
                          key={k.char}
                          type="button"
                          onClick={() => openKanji(k.char)}
                          className={`p-3 rounded-md border text-center transition-all cursor-pointer ${
                            selected
                              ? 'bg-primary-fixed/35 border-primary text-primary'
                              : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/35'
                          }`}
                        >
                          <div className="font-serif text-2xl font-bold">{k.char}</div>
                          <div className="text-[10px] text-outline truncate mt-0.5">
                            {(isVi ? k.meaningVi ?? k.meaning : k.meaning).split('/')[0]}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-outline">
                    {t('Lịch sử biến đổi tự dạng', 'Script Evolutionary Lineage')}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-3 rounded-md bg-surface-container-low">
                      <div className="font-serif text-2xl text-outline">{kanji.oracleChar}</div>
                      <div className="text-[10px] text-outline mt-1">
                        {t('Giáp cốt', 'Oracle')}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-surface-container-low">
                      <div className="font-serif text-2xl text-secondary">{kanji.sealChar}</div>
                      <div className="text-[10px] text-outline mt-1">
                        {t('Triện thư', 'Seal Script')}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-primary-fixed/30 border border-primary/25">
                      <div className="font-serif text-2xl font-bold text-primary">{kanji.char}</div>
                      <div className="text-[10px] text-primary font-semibold mt-1">
                        {t('Tân tự thể', 'Shinjitai')}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {isVi ? kanji.lineageNoteVi ?? kanji.lineageNote : kanji.lineageNote}
                  </p>
                </div>

                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-on-surface">
                      {t('Độ bền trí nhớ', 'Memory Stability')}
                    </span>
                    <span className="font-mono font-bold text-tertiary tabular-nums">
                      {kanji.stabilityDays} {t('Ngày', 'Days')}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-md bg-surface-container-low">
                      <div className="text-[10px] text-outline">
                        {t('Tỷ lệ nhớ', 'Recall Rate')}
                      </div>
                      <div className="font-mono font-bold text-on-surface tabular-nums">
                        {kanji.recall}%
                      </div>
                    </div>
                    <div className="p-2.5 rounded-md bg-surface-container-low">
                      <div className="text-[10px] text-outline">
                        {t('Ôn kế tiếp', 'Next Eval')}
                      </div>
                      <div className="font-mono font-bold text-on-surface tabular-nums">
                        {t(`Sau ${kanji.nextEvalDays}n`, `In ${kanji.nextEvalDays}d`)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      addSrsCard({
                        sourceId: `kanji_core_${kanji.char}`,
                        front: kanji.char,
                        reading: `${kanji.onyomi.kana} / ${kanji.kunyomi.kana}`,
                        meaning: isVi ? kanji.meaningVi ?? kanji.meaning : kanji.meaning,
                        jlpt: kanji.jlpt,
                        context: isVi
                          ? kanji.mnemonicHeadlineVi ?? kanji.mnemonicHeadline
                          : kanji.mnemonicHeadline,
                        lesson: 0,
                        kind: 'kanji',
                      })
                    }
                    className="w-full py-2 rounded-md bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    <span>{t('Nạp Kanji vào thẻ SRS', 'Queue Kanji in SRS')}</span>
                  </button>
                </div>
              </aside>

              <div className="lg:col-span-8 space-y-5">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-5">
                      <div className="relative w-28 h-28 rounded-xs bg-surface-container-low border-2 border-outline-variant/55 flex items-center justify-center shrink-0 overflow-hidden">
                        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-outline-variant/50" />
                        <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-outline-variant/50" />
                        <span className="relative font-serif text-6xl font-bold text-on-surface">
                          {kanji.char}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono text-outline">
                          <span className="px-2 py-0.5 rounded-xs bg-primary-fixed text-primary font-bold">
                            {kanji.jlpt}
                          </span>
                          <span>{isVi ? kanji.gradeVi ?? kanji.grade : kanji.grade}</span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {kanji.strokes} {t('Nét', 'Strokes')}
                          </span>
                        </div>
                        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                          {isVi ? kanji.meaningVi ?? kanji.meaning : kanji.meaning}
                        </h2>
                        <div className="text-xs text-on-surface-variant mt-1">
                          {t(`Bộ #${kanji.radicalNumber}:`, `Radical #${kanji.radicalNumber}:`)}{' '}
                          <span className="font-serif font-bold text-primary">{kanji.radical}</span>{' '}
                          ({kanji.radicalReading} ·{' '}
                          {isVi
                            ? kanji.radicalMeaningVi ?? kanji.radicalMeaning
                            : kanji.radicalMeaning}
                          )
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakJapanese(kanji.compounds[0]?.word ?? kanji.char)}
                        className="p-2.5 rounded-md bg-surface-container-low hover:bg-surface-container text-secondary cursor-pointer"
                        title={t('Nghe phát âm', 'Speak reading')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBookmarkKanji(kanji.char)}
                        className={`p-2.5 rounded-md border transition-colors cursor-pointer ${
                          isBookmarked
                            ? 'bg-primary-fixed/40 border-primary text-primary'
                            : 'bg-surface-container-low border-on-surface/10 text-outline'
                        }`}
                        title={t('Đánh dấu Kanji', 'Bookmark Kanji')}
                      >
                        <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 space-y-3">
                    <div className="text-sm font-serif font-bold text-primary">
                      {isVi
                        ? kanji.mnemonicHeadlineVi ?? kanji.mnemonicHeadline
                        : kanji.mnemonicHeadline}
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {isVi ? kanji.mnemonicBodyVi ?? kanji.mnemonicBody : kanji.mnemonicBody}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {kanji.components.map((comp) => (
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
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-md bg-primary-fixed/20 border border-primary/20 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                        <span className="text-primary font-bold">
                          {t('Âm On (音読み)', 'On-yomi (音読み)')}
                        </span>
                        <span className="text-outline">
                          {isVi ? kanji.onyomi.noteVi ?? kanji.onyomi.note : kanji.onyomi.note}
                        </span>
                      </div>
                      <div className="font-serif text-2xl font-bold text-on-surface">
                        {kanji.onyomi.kana}
                      </div>
                      <div className="text-xs text-on-surface-variant">
                        {isVi ? kanji.onyomi.romajiVi ?? kanji.onyomi.romaji : kanji.onyomi.romaji}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {kanji.onyomi.compounds.map((c) => (
                          <span
                            key={c}
                            className="text-[11px] px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-outline-variant/20 font-serif"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-md bg-secondary-fixed/25 border border-secondary/20 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                        <span className="text-secondary font-bold">
                          {t('Âm Kun (訓読み)', 'Kun-yomi (訓読み)')}
                        </span>
                        <span className="text-outline">
                          {isVi ? kanji.kunyomi.noteVi ?? kanji.kunyomi.note : kanji.kunyomi.note}
                        </span>
                      </div>
                      <div className="font-serif text-2xl font-bold text-on-surface">
                        {kanji.kunyomi.kana}
                      </div>
                      <div className="text-xs text-on-surface-variant">
                        {isVi ? kanji.kunyomi.romajiVi ?? kanji.kunyomi.romaji : kanji.kunyomi.romaji}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {kanji.kunyomi.compounds.map((c) => (
                          <span
                            key={c}
                            className="text-[11px] px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-outline-variant/20 font-serif"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <KanjiVgSandbox
                  char={kanji.char}
                  expectedStrokesFallback={kanji.strokes}
                />

                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-bold text-on-surface">
                      {t('Từ ghép trọng tâm (熟語)', 'Essential Compounds (熟語)')}
                    </h3>
                    <Sparkles className="w-4 h-4 text-secondary" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {kanji.compounds.map((comp) => (
                      <div
                        key={comp.word}
                        className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-serif text-lg font-bold text-on-surface">
                              {comp.word}
                            </span>
                            <span className="text-xs text-outline">{comp.reading}</span>
                          </div>
                          <div className="text-xs text-on-surface-variant">
                            {isVi ? comp.meaningVi ?? comp.meaning : comp.meaning}
                          </div>
                          <div className="text-[10px] font-mono text-secondary mt-0.5">
                            {isVi ? comp.breakdownVi ?? comp.breakdown : comp.breakdown}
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
          )}
        </>
      )}
    </div>
  );
}
