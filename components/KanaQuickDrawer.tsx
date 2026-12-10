'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Volume2,
  X,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  ALL_KANA_ENTRIES,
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
} from '@/lib/kana-data';
import {
  ensureKanjiVgForChar,
  getKanjiVgStrokes,
  preloadKanjiVgForKana,
} from '@/lib/kanjivg-scorer';

type DrawerTab = 'parallel' | 'hiragana' | 'katakana' | 'derived' | 'confused';

export function KanaQuickDrawer() {
  const {
    t,
    uiLocale,
    kanaDrawerOpen,
    setKanaDrawerOpen,
    speakJapanese,
    speakingText,
    srsCards,
    addSrsCard,
    openKana,
    recordLessonSkillProgress,
  } = useKoto();

  const isVi = uiLocale === 'vi';
  const [tab, setTab] = useState<DrawerTab>('parallel');
  const [selectedId, setSelectedId] = useState<string>('goj-a');
  const [previewScript, setPreviewScript] = useState<'hiragana' | 'katakana'>('hiragana');
  const [strokeMap, setStrokeMap] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (kanaDrawerOpen) {
      void preloadKanjiVgForKana();
    }
  }, [kanaDrawerOpen]);

  const selectedEntry: KanaEntry = useMemo(
    () => ALL_KANA_ENTRIES.find((e) => e.id === selectedId) ?? KANA_GOJUON[0],
    [selectedId]
  );

  const effectiveScript: 'hiragana' | 'katakana' =
    tab === 'katakana' ? 'katakana' : tab === 'hiragana' ? 'hiragana' : previewScript;

  const previewChar =
    effectiveScript === 'hiragana' ? selectedEntry.hiragana : selectedEntry.katakana;
  const strokeLookupChar =
    selectedEntry.group === 'yoon'
      ? effectiveScript === 'hiragana'
        ? selectedEntry.baseHira ?? previewChar[0]
        : selectedEntry.baseKata ?? previewChar[0]
      : previewChar;

  useEffect(() => {
    if (!kanaDrawerOpen) return;
    if (getKanjiVgStrokes(strokeLookupChar)) return;
    let cancelled = false;
    void ensureKanjiVgForChar(strokeLookupChar, 0).then((strokes) => {
      if (!cancelled && strokes) {
        setStrokeMap((prev) => ({ ...prev, [strokeLookupChar]: strokes }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [kanaDrawerOpen, strokeLookupChar]);

  const previewStrokes = getKanjiVgStrokes(strokeLookupChar) ?? strokeMap[strokeLookupChar] ?? [];

  const srsFrontSet = useMemo(() => new Set(srsCards.map((c) => c.front)), [srsCards]);
  const kanaSrsCount = useMemo(
    () => srsCards.filter((c) => c.lesson === 0 && c.kind === 'custom').length,
    [srsCards]
  );
  const isInSrs = srsFrontSet.has(previewChar);

  const handleSelectCell = (entry: KanaEntry, scriptOverride?: 'hiragana' | 'katakana') => {
    const scr =
      scriptOverride ??
      (tab === 'katakana' ? 'katakana' : tab === 'hiragana' ? 'hiragana' : previewScript);
    setSelectedId(entry.id);
    if (scriptOverride) setPreviewScript(scriptOverride);
    speakJapanese(getSafeKanaTtsText(entry, scr));
  };

  const handleAddToSrs = () => {
    const counter =
      effectiveScript === 'hiragana' ? selectedEntry.katakana : selectedEntry.hiragana;
    const exWord =
      effectiveScript === 'hiragana'
        ? selectedEntry.exampleWordHira
        : selectedEntry.exampleWordKata;
    addSrsCard({
      sourceId: `kana-${effectiveScript === 'hiragana' ? 'hira' : 'kata'}-${selectedEntry.id}`,
      front: previewChar,
      reading: selectedEntry.romaji,
      meaning: isVi
        ? `${effectiveScript === 'hiragana' ? 'Hiragana' : 'Katakana'} /${selectedEntry.romaji}/ · Đối ứng ${counter}`
        : `${effectiveScript === 'hiragana' ? 'Hiragana' : 'Katakana'} /${selectedEntry.romaji}/ · Pair ${counter}`,
      jlpt: 'N5',
      lesson: 0,
      kind: 'custom',
      context: `${exWord} — ${isVi ? selectedEntry.exampleVi : selectedEntry.exampleEn}`,
    });
    recordLessonSkillProgress(0, {
      vocabQueuedCount: kanaSrsCount + (isInSrs ? 0 : 1),
      kanjiTotal: 92,
    });
  };

  if (!kanaDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-inverse-surface/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t('Bảng tra cứu nhanh Kana', 'Quick Kana Lookup')}
      onClick={() => setKanaDrawerOpen(false)}
    >
      <aside
        className="w-full max-w-xl h-full bg-surface-container-lowest border-l border-on-surface/10 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-on-surface/10 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-jp font-bold text-base text-primary">あ / ア</span>
              <h2 className="font-serif text-base sm:text-lg font-bold text-on-surface truncate">
                {t('Bảng tra cứu nhanh Kana', 'Quick Kana Chart')}
              </h2>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-surface-container-low border border-on-surface/10 text-on-surface-variant">
                Alt+K
              </kbd>
            </div>
            <p className="text-[11px] text-on-surface-variant truncate">
              {t(
                'Bấm vào bất kỳ chữ nào để nghe phát âm & xem nét ngay mà không rời bài học.',
                'Tap any character for instant audio & stroke preview without leaving your lesson.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setKanaDrawerOpen(false)}
            className="p-1.5 rounded-md hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer shrink-0"
            aria-label={t('Đóng bảng tra cứu', 'Close quick Kana chart')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-on-surface/10 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-surface-container-low/50">
          {(
            [
              { id: 'parallel', vi: 'Song song あ/ア', en: 'Parallel あ/ア' },
              { id: 'hiragana', vi: 'Hiragana', en: 'Hiragana' },
              { id: 'katakana', vi: 'Katakana', en: 'Katakana' },
              { id: 'derived', vi: 'Âm đục & Ghép', en: 'Dakuten & Yōon' },
              { id: 'confused', vi: 'Cặp dễ nhầm', en: 'Confused Pairs' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-on-surface/10'
              }`}
            >
              {isVi ? item.vi : item.en}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {(tab === 'parallel' || tab === 'hiragana' || tab === 'katakana') && (
            <div className="space-y-2">
              <div className="grid grid-cols-5 gap-1.5 text-center pb-1 border-b border-on-surface/10">
                {KANA_VOWEL_COLS.map((v) => (
                  <div
                    key={v}
                    className="text-[10px] font-mono font-semibold uppercase text-on-surface-variant"
                  >
                    {v}
                  </div>
                ))}
              </div>

              {KANA_GOJUON_ROWS.map((row) => {
                const rowEntries = KANA_GOJUON.filter((e) => e.rowKey === row.key);
                return (
                  <div key={row.key} className="grid grid-cols-5 gap-1.5">
                    {KANA_VOWEL_COLS.map((_, colIdx) => {
                      const entry = rowEntries.find((e) => e.colIdx === colIdx);
                      if (!entry) {
                        return (
                          <div
                            key={`${row.key}-${colIdx}`}
                            className="h-14 rounded bg-surface-container-low/40 border border-dashed border-on-surface/5"
                          />
                        );
                      }
                      const isSelected = selectedEntry.id === entry.id;
                      const isSpeaking =
                        speakingText === getSafeKanaTtsText(entry, effectiveScript);
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => handleSelectCell(entry)}
                          className={`h-14 rounded-md border flex flex-col items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-primary-fixed border-primary text-primary'
                              : isSpeaking
                                ? 'bg-primary-fixed/40 border-primary/50 text-on-surface'
                                : 'bg-surface-container-low/60 hover:bg-surface-container border-on-surface/10 text-on-surface'
                          }`}
                        >
                          {tab === 'parallel' ? (
                            <div className="font-jp text-sm sm:text-base font-bold leading-none flex items-baseline gap-1">
                              <span>{entry.hiragana}</span>
                              <span className="text-on-surface-variant font-normal text-xs">
                                {entry.katakana}
                              </span>
                            </div>
                          ) : (
                            <span className="font-jp text-lg font-bold leading-none">
                              {tab === 'hiragana' ? entry.hiragana : entry.katakana}
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-on-surface-variant mt-1">
                            {entry.romaji}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'derived' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  {t('Âm đục & Âm bán đục (Dakuten / Handakuten)', 'Dakuten & Handakuten')}
                </h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {KANA_DAKUTEN.map((entry) => {
                    const isSelected = selectedEntry.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleSelectCell(entry)}
                        className={`h-14 rounded-md border flex flex-col items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary-fixed border-primary text-primary'
                            : 'bg-surface-container-low/60 hover:bg-surface-container border-on-surface/10 text-on-surface'
                        }`}
                      >
                        <div className="font-jp text-sm font-bold leading-none flex items-baseline gap-1">
                          <span>{entry.hiragana}</span>
                          <span className="text-on-surface-variant font-normal text-xs">
                            {entry.katakana}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-on-surface-variant mt-1">
                          {entry.romaji}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  {t('Âm ghép (Yōon)', 'Yōon Digraphs')}
                </h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {KANA_YOON.map((entry) => {
                    const isSelected = selectedEntry.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleSelectCell(entry)}
                        className={`h-13 rounded-md border flex flex-col items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary-fixed border-primary text-primary'
                            : 'bg-surface-container-low/60 hover:bg-surface-container border-on-surface/10 text-on-surface'
                        }`}
                      >
                        <div className="font-jp text-xs sm:text-sm font-bold leading-none flex items-baseline gap-1">
                          <span>{entry.hiragana}</span>
                          <span className="text-on-surface-variant font-normal text-[11px]">
                            {entry.katakana}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-on-surface-variant mt-0.5">
                          {entry.romaji}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  {t('Quy tắc っ · ー · ん · Trợ từ', 'Special Rules')}
                </h3>
                <div className="space-y-2">
                  {KANA_SPECIAL_RULES.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 space-y-1"
                    >
                      <div className="text-xs font-bold text-on-surface">
                        {isVi ? rule.titleVi : rule.titleEn}
                      </div>
                      <p className="text-[11px] text-on-surface-variant leading-relaxed">
                        {isVi ? rule.explanationVi : rule.explanationEn}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'confused' && (
            <div className="space-y-2.5">
              {KANA_CONFUSED_PAIRS.map((group) => (
                <div
                  key={group.pairKey}
                  className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-on-surface">
                      {isVi ? group.titleVi : group.titleEn}
                    </span>
                    <span className="text-[10px] font-mono uppercase text-on-surface-variant">
                      {group.script}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.chars.map((item) => {
                      const matched = findKanaEntryByChar(item.char);
                      return (
                        <button
                          key={item.char}
                          type="button"
                          onClick={() => {
                            if (matched) {
                              handleSelectCell(matched, group.script);
                            } else {
                              speakJapanese(item.char);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-lowest border border-on-surface/10 hover:border-primary/40 text-xs cursor-pointer"
                        >
                          <span className="font-jp text-base font-bold text-primary">
                            {item.char}
                          </span>
                          <span className="font-mono text-[11px] text-on-surface-variant">
                            /{item.romaji}/
                          </span>
                          <Volume2 className="w-3 h-3 text-on-surface-variant" />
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
          )}
        </div>

        {/* Sticky Quick-Inspect Footer */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-on-surface/10 bg-surface-container-low shrink-0 space-y-3">
          <div className="flex items-center gap-3">
            {/* Mini Stroke Preview SVG */}
            <div className="w-14 h-14 rounded-md bg-surface-container-lowest border border-on-surface/10 flex items-center justify-center shrink-0 relative">
              {previewStrokes.length > 0 ? (
                <svg viewBox="0 0 109 109" className="w-11 h-11">
                  {previewStrokes.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-primary"
                    />
                  ))}
                </svg>
              ) : (
                <span className="font-jp text-2xl font-bold text-primary">{previewChar}</span>
              )}
              {previewStrokes.length > 0 && (
                <span className="absolute -bottom-1 -right-1 px-1 rounded bg-surface-container text-[9px] font-mono text-on-surface-variant border border-on-surface/10">
                  {previewStrokes.length}
                </span>
              )}
            </div>

            {/* Selected Info */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakJapanese(getSafeKanaTtsText(selectedEntry, effectiveScript))}
                  className="inline-flex items-center gap-1.5 font-jp text-lg font-bold text-on-surface hover:text-primary cursor-pointer"
                >
                  <span>{selectedEntry.hiragana}</span>
                  <span className="text-on-surface-variant font-normal">/</span>
                  <span>{selectedEntry.katakana}</span>
                  <Volume2 className="w-3.5 h-3.5 text-primary" />
                </button>
                <span className="text-xs font-mono font-semibold text-primary">
                  /{selectedEntry.romaji}/
                </span>

                {tab === 'parallel' && (
                  <div className="inline-flex rounded border border-on-surface/10 bg-surface-container-lowest p-0.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => setPreviewScript('hiragana')}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-jp cursor-pointer ${
                        previewScript === 'hiragana'
                          ? 'bg-primary text-on-primary font-bold'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      ひ
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewScript('katakana')}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-jp cursor-pointer ${
                        previewScript === 'katakana'
                          ? 'bg-primary text-on-primary font-bold'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      カ
                    </button>
                  </div>
                )}
              </div>

              <div className="text-[11px] text-on-surface-variant truncate mt-0.5">
                {effectiveScript === 'hiragana'
                  ? selectedEntry.exampleWordHira
                  : selectedEntry.exampleWordKata}{' '}
                · {isVi ? selectedEntry.exampleVi : selectedEntry.exampleEn}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAddToSrs}
              className={`py-2 px-3 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isInSrs
                  ? 'bg-secondary-fixed/40 text-secondary border border-secondary/30'
                  : 'bg-surface-container-lowest hover:bg-surface-container border border-on-surface/15 text-on-surface'
              }`}
            >
              {isInSrs ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t(`Đã có「${previewChar}」trong SRS`, `「${previewChar}」in SRS`)}
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 text-primary" />
                  {t(`+ Nạp「${previewChar}」vào SRS`, `+ Add「${previewChar}」to SRS`)}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => openKana(previewChar)}
              className="py-2 px-3 rounded-md bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t('Mở Bài 00 đầy đủ', 'Open Lesson 00')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
