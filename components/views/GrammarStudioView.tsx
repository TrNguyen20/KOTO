'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Volume2,
  Search,
  Sparkles,
  CheckCircle2,
  Circle,
  XCircle,
  Send,
  AlertTriangle,
  Columns2,
  Loader2,
  RefreshCw,
  BookOpen,
  Lock,
  KeyRound,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { GRAMMAR_PATTERNS } from '@/lib/koto-data';
import { RubyText } from '@/components/RubyText';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { postSenseiApi } from '@/lib/sensei-client';
import { ConjugationDrillLab } from '@/components/ConjugationDrillLab';
import { GuidedNextStepBar } from '@/components/GuidedNextStepBar';
import { localizeRegister } from '@/lib/koto-i18n';

type GrammarScope = 'minna' | 'conjugation' | 'core';

export function GrammarStudioView() {
  const {
    activeLessonNumber,
    selectedGrammarId,
    openGrammar,
    speakJapanese,
    lessonStats,
    toggleCoreItemCompleted,
    recordLessonSkillProgress,
    recordSkillMistake,
    uiLocale,
    t,
    geminiKeyActive,
    setGeminiKeyModalOpen,
  } = useKoto();

  const isVi = uiLocale === 'vi';
  const { meta, pack, loading } = useMinnaLesson(activeLessonNumber);

  const [userScope, setUserScope] = useState<GrammarScope>('minna');
  const [overriddenCoreForId, setOverriddenCoreForId] = useState<string | null>(null);
  const [manualMinnaIdx, setManualMinnaIdx] = useState<{
    lesson: number;
    selectedId: string;
    idx: number;
  } | null>(null);
  const [search, setSearch] = useState('');
  const [sideBySide, setSideBySide] = useState(true);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorResponse, setTutorResponse] = useState<string | null>(null);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);

  const minnaPatterns = pack?.grammar ?? [];
  const deepLinkedIdx = minnaPatterns.findIndex((g) => g.id === selectedGrammarId);
  const scope: GrammarScope =
    deepLinkedIdx !== -1 && overriddenCoreForId !== selectedGrammarId
      ? 'minna'
      : userScope;

  const rawMinnaIdx =
    manualMinnaIdx &&
    manualMinnaIdx.lesson === activeLessonNumber &&
    manualMinnaIdx.selectedId === selectedGrammarId
      ? manualMinnaIdx.idx
      : deepLinkedIdx !== -1
        ? deepLinkedIdx
        : 0;
  const safeMinnaIdx = Math.min(rawMinnaIdx, Math.max(0, minnaPatterns.length - 1));
  const minnaPattern = minnaPatterns[safeMinnaIdx] ?? null;

  const savedGrammarAnswers = lessonStats[String(activeLessonNumber)]?.grammarAnswers ?? {};
  const completedGrammarIds = useMemo(
    () => new Set(lessonStats[String(activeLessonNumber)]?.grammarCompletedIds ?? []),
    [lessonStats, activeLessonNumber]
  );
  const effectiveGrammarAnswers = {
    ...savedGrammarAnswers,
    ...selectedAnswers,
  };

  const filteredPatterns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GRAMMAR_PATTERNS.filter(
      (g) =>
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.shortLabel.toLowerCase().includes(q) ||
        g.thesis.toLowerCase().includes(q)
    );
  }, [search]);

  const pattern =
    GRAMMAR_PATTERNS.find((g) => g.id === selectedGrammarId) ?? GRAMMAR_PATTERNS[0];

  const activeTopicTitle =
    scope === 'minna' && minnaPattern ? minnaPattern.title : pattern.title;
  const activeJlptTag = scope === 'minna' ? meta.jlpt : pattern.jlpt;

  const submitTutorQuestion = async () => {
    if (!geminiKeyActive) {
      setGeminiKeyModalOpen(true);
      return;
    }
    if (!tutorQuestion.trim() || tutorLoading) return;
    setTutorLoading(true);
    setTutorError(null);
    try {
      const { ok, data } = await postSenseiApi<{ answer?: string }>(
        {
          action: 'grammar_ask',
          jlptLevel: activeJlptTag,
          uiLocale,
          message: `Pattern: ${activeTopicTitle} (Lesson ${activeLessonNumber}). Question: ${tutorQuestion.trim()}`,
        },
        uiLocale
      );
      if (!ok) {
        setTutorError(
          data.error ||
            t(
              'Không thể kết nối AI Sensei lúc này.',
              'Unable to reach AI Sensei right now.'
            )
        );
      } else {
        setTutorResponse(data.answer ?? '');
      }
    } catch {
      setTutorError(
        t(
          'Lỗi kết nối mạng tới Google Gemini API.',
          'Network error communicating with Google Gemini API.'
        )
      );
    } finally {
      setTutorLoading(false);
    }
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitTutorQuestion();
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Scope/Comparison Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '文法スタジオ · Cấu trúc câu & Phân biệt ngữ pháp',
              '文法スタジオ · Syntactic Blueprint & Disambiguation'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Xưởng Ngữ Pháp Chuyên Sâu', 'Grammar Studio')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            <button
              type="button"
              onClick={() => {
                setUserScope('minna');
                setOverriddenCoreForId(null);
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                scope === 'minna'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'text-on-surface-variant border-transparent'
              }`}
            >
              {t('Bài học (L01–102)', 'Curriculum (L01–102)')}
            </button>
            <button
              type="button"
              onClick={() => {
                setUserScope('conjugation');
                setOverriddenCoreForId(selectedGrammarId);
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                scope === 'conjugation'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'text-on-surface-variant border-transparent'
              }`}
            >
              {t('Dojo Chia thể & Trợ từ', 'Conjugation & Particle Dojo')}
            </button>
            <button
              type="button"
              onClick={() => {
                setUserScope('core');
                setOverriddenCoreForId(selectedGrammarId);
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                scope === 'core'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'text-on-surface-variant border-transparent'
              }`}
            >
              {t('Mẫu cốt lõi & Đối chiếu', 'Core Blueprints')}
            </button>
          </div>

          {scope === 'core' && (
            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('Tìm mẫu câu...', 'Search pattern...')}
                className="w-full pl-8 pr-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant/30 text-xs outline-none focus:border-primary"
              />
            </div>
          )}

          {scope !== 'conjugation' && (
            <button
              type="button"
              onClick={() => setSideBySide((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                sideBySide
                  ? 'bg-secondary text-on-secondary border-secondary'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant/30'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>{t('So sánh song song', 'Side-by-Side')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Conjugation Drill Lab */}
      {scope === 'conjugation' ? (
        <ConjugationDrillLab />
      ) : scope === 'minna' ? (
        <div className="space-y-5">
          <LessonSwitcherBar showSkillLinks showCompleteToggle={false} />

          {meta.status === 'coming-soon' ? (
            <div className="bg-surface-container-lowest rounded-lg border border-secondary/30 p-8 text-center space-y-2">
              <div className="text-xs font-mono uppercase text-secondary font-bold">
                {t('Giáo trình N5–N1 · Đầy đủ 102 bài', 'KOTO N5–N1 · All 102 Lessons')}
              </div>
              <p className="text-sm text-on-surface-variant">
                {t(
                  `Toàn bộ 102 bài học (N5 B01–25, N4 B26–50, N3 B51–74, N2 B75–90 & N1 B91–102) đã sẵn sàng. Mẫu câu Bài ${meta.lessonNumber}: ${meta.grammarSummary.join(' · ')}.`,
                  `All 102 lessons (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102) are live. Lesson ${meta.lessonNumber} targets: ${meta.grammarSummary.join(' · ')}.`
                )}
              </p>
            </div>
          ) : loading ? (
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-12 flex items-center justify-center gap-2 text-sm text-outline">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>
                {t(
                  `Đang tải ngữ pháp Bài ${activeLessonNumber}...`,
                  `Loading Lesson ${activeLessonNumber} grammar...`
                )}
              </span>
            </div>
          ) : minnaPattern ? (
            <>
              <div className="flex flex-wrap gap-2">
                {minnaPatterns.map((mp, idx) => {
                  const quizIds = mp.quiz.map((q) => q.id);
                  const isPatDone =
                    quizIds.length > 0 && quizIds.every((id) => completedGrammarIds.has(id));
                  return (
                    <button
                      key={mp.id}
                      type="button"
                      onClick={() => {
                        setManualMinnaIdx({
                          lesson: activeLessonNumber,
                          selectedId: selectedGrammarId,
                          idx,
                        });
                        setTutorResponse(null);
                        setTutorError(null);
                      }}
                      className={`px-4 py-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                        safeMinnaIdx === idx
                          ? 'bg-primary text-on-primary border-primary'
                          : isPatDone
                            ? 'bg-tertiary-fixed/20 text-tertiary border-tertiary/30 hover:border-primary/40'
                            : 'bg-surface-container-lowest text-on-surface border-on-surface/10 hover:border-primary/40'
                      }`}
                    >
                      {isPatDone && (
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            safeMinnaIdx === idx ? 'text-on-primary' : 'text-tertiary'
                          }`}
                        />
                      )}
                      <span className="font-serif text-sm">{mp.shortLabel}</span>
                      <span className="text-[10px] font-mono opacity-80">
                        L{String(meta.lessonNumber).padStart(2, '0')}.{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 space-y-5">
                  <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-primary font-semibold">
                          <span>
                            JLPT {meta.jlpt} · {t('BÀI', 'LESSON')} {String(meta.lessonNumber).padStart(2, '0')} ·{' '}
                            {minnaPattern.patternFormula}
                          </span>
                          {minnaPattern.register && (
                            <span className="px-1.5 py-0.5 rounded-xs bg-tertiary-fixed/70 text-tertiary text-[10px] font-bold">
                              {isVi
                                ? minnaPattern.registerVi ||
                                  localizeRegister(minnaPattern.register, uiLocale)
                                : minnaPattern.register}
                            </span>
                          )}
                        </div>
                        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                          {minnaPattern.title}
                        </h2>
                      </div>
                      {minnaPattern.quiz.length > 0 && (() => {
                        const patIds = minnaPattern.quiz.map((q) => q.id);
                        const isPatDone = patIds.every((id) => completedGrammarIds.has(id));
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              toggleCoreItemCompleted(activeLessonNumber, 'grammar', patIds)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                              isPatDone
                                ? 'bg-tertiary-fixed/40 border-tertiary/40 text-tertiary'
                                : 'bg-surface-container-low border-on-surface/15 text-on-surface hover:border-primary/40'
                            }`}
                          >
                            {isPatDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>
                              {isPatDone
                                ? t('Đã xong mẫu này', 'Pattern Done')
                                : t('Đánh dấu đã hiểu', 'Mark Done')}
                            </span>
                          </button>
                        );
                      })()}
                    </div>

                    <div className="space-y-1.5 text-sm leading-relaxed">
                      <p className="text-on-surface font-medium">
                        {isVi ? minnaPattern.summaryVi : minnaPattern.summaryEn}
                      </p>
                    </div>

                    <div
                      className={`grid gap-4 ${
                        sideBySide ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      <div className="p-4 rounded-md bg-primary-fixed/20 border border-primary/25 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                          <span className="text-primary font-bold">
                            {isVi
                              ? minnaPattern.ruleAlpha.tagVi || minnaPattern.ruleAlpha.tag
                              : minnaPattern.ruleAlpha.tag}
                          </span>
                          <span className="text-outline">{minnaPattern.ruleAlpha.jpLabel}</span>
                        </div>
                        <div className="font-serif text-base font-bold text-on-surface">
                          {isVi
                            ? minnaPattern.ruleAlpha.lhsVi || minnaPattern.ruleAlpha.lhs
                            : minnaPattern.ruleAlpha.lhs}{' '}
                          <span className="text-primary mx-1">
                            {minnaPattern.ruleAlpha.particle}
                          </span>{' '}
                          {isVi
                            ? minnaPattern.ruleAlpha.rhsVi || minnaPattern.ruleAlpha.rhs
                            : minnaPattern.ruleAlpha.rhs}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {isVi
                            ? minnaPattern.ruleAlpha.examplesVi || minnaPattern.ruleAlpha.examples
                            : minnaPattern.ruleAlpha.examples}
                        </div>
                      </div>

                      <div className="p-4 rounded-md bg-secondary-fixed/25 border border-secondary/25 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                          <span className="text-secondary font-bold">
                            {isVi
                              ? minnaPattern.ruleBeta.tagVi || minnaPattern.ruleBeta.tag
                              : minnaPattern.ruleBeta.tag}
                          </span>
                          <span className="text-outline">{minnaPattern.ruleBeta.jpLabel}</span>
                        </div>
                        <div className="font-serif text-base font-bold text-on-surface">
                          {isVi
                            ? minnaPattern.ruleBeta.lhsVi || minnaPattern.ruleBeta.lhs
                            : minnaPattern.ruleBeta.lhs}{' '}
                          <span className="text-secondary mx-1">
                            {minnaPattern.ruleBeta.particle}
                          </span>{' '}
                          {isVi
                            ? minnaPattern.ruleBeta.rhsVi || minnaPattern.ruleBeta.rhs
                            : minnaPattern.ruleBeta.rhs}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {isVi
                            ? minnaPattern.ruleBeta.examplesVi || minnaPattern.ruleBeta.examples
                            : minnaPattern.ruleBeta.examples}
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs text-on-surface font-medium">
                      {t('Mẹo ghi nhớ:', 'Mnemonic:')}{' '}
                      {isVi
                        ? minnaPattern.mnemonicVi || minnaPattern.mnemonic
                        : minnaPattern.mnemonic}
                    </div>
                  </div>

                  {/* Examples */}
                  <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
                    <h3 className="font-serif text-lg font-bold text-on-surface">
                      {t('Ví dụ minh họa mẫu câu', 'Annotated Pattern Examples')}
                    </h3>
                    <div className="space-y-3">
                      {minnaPattern.examples.map((ex, ei) => (
                        <div
                          key={ei}
                          className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="font-serif text-lg font-bold text-on-surface">
                              <RubyText segments={ex.segments} />
                            </div>
                            <div className="text-xs font-mono text-outline romaji-sub">
                              {ex.romaji}
                            </div>
                            <div className="text-xs text-on-surface-variant">
                              {isVi ? ex.vi : ex.en}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => speakJapanese(ex.plainText, 1.0, ex.audioUrl)}
                            className="p-2.5 rounded-md bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary cursor-pointer shrink-0"
                            aria-label={t('Nghe câu ví dụ', 'Play example sentence')}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quiz */}
                  {minnaPattern.quiz.length > 0 && (
                    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">
                        {t('Kiểm tra nhanh mẫu câu', 'Pattern Check')}
                      </span>
                      {minnaPattern.quiz.map((q) => {
                        const chosen = effectiveGrammarAnswers[q.id];
                        const isCorrect = chosen === q.correctKey;
                        return (
                          <div
                            key={q.id}
                            className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3"
                          >
                            <div className="font-serif text-lg font-bold text-on-surface">
                              {q.promptBefore}
                              {q.promptAfter}
                            </div>
                            <div className="text-xs text-on-surface-variant">
                              {isVi ? q.vi || q.en : q.en}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt) => {
                                const isPicked = chosen === opt.key;
                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => {
                                      setSelectedAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: opt.key,
                                      }));
                                      const grammarCorrectKeys: Record<string, string> = {};
                                      for (const pat of minnaPatterns) {
                                        for (const quizItem of pat.quiz) {
                                          grammarCorrectKeys[quizItem.id] = quizItem.correctKey;
                                        }
                                      }
                                      recordLessonSkillProgress(activeLessonNumber, {
                                        grammarAnswers: { [q.id]: opt.key },
                                        grammarCorrectKeys,
                                        grammarTotal: Object.keys(grammarCorrectKeys).length,
                                      });
                                      if (opt.key !== q.correctKey) {
                                        const correctOpt = q.options.find(
                                          (o) => o.key === q.correctKey
                                        );
                                        recordSkillMistake({
                                          key: `grammar-L${activeLessonNumber}-${q.id}`,
                                          front: `${q.promptBefore}${correctOpt?.label ?? ''}${q.promptAfter}`,
                                          reading: correctOpt?.label ?? '',
                                          meaning: isVi ? q.vi || q.en : q.en,
                                          lesson: activeLessonNumber,
                                          jlpt: meta.jlpt,
                                          kind: 'grammar',
                                          context: isVi
                                            ? q.explanationVi ?? q.explanation
                                            : q.explanation,
                                        });
                                      }
                                    }}
                                    className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                                      isPicked
                                        ? opt.key === q.correctKey
                                          ? 'bg-tertiary-fixed/50 border-tertiary'
                                          : 'bg-error-container/50 border-error'
                                        : 'bg-surface-container-lowest border-on-surface/10 hover:border-primary/40'
                                    }`}
                                  >
                                    <div className="font-serif text-sm font-bold text-on-surface">
                                      {opt.label}
                                    </div>
                                    <div className="text-[10px] text-outline">
                                      {isVi ? opt.subVi || opt.sub : opt.sub}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                            {chosen && (
                              <div
                                className={`p-3 rounded-sm text-xs flex items-start gap-2 ${
                                  isCorrect
                                    ? 'bg-tertiary-fixed/35 text-on-surface'
                                    : 'bg-error-container/40 text-on-error-container'
                                }`}
                              >
                                {isCorrect ? (
                                  <CheckCircle2 className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                                )}
                                <span>
                                  {isVi ? q.explanationVi || q.explanation : q.explanation}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right 4 Cols: Common Trap + AI Sensei */}
                <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                  <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-error">
                      <AlertTriangle className="w-4 h-4" />
                      <span>{t('Lỗi người học hay mắc', 'Common Learner Trap')}</span>
                    </div>
                    <div className="p-3 rounded-md bg-error-container/30 border border-error/20">
                      <div className="font-serif text-sm font-bold text-on-error-container line-through">
                        ✕ {minnaPattern.trap.wrong}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-tertiary-fixed/30 border border-tertiary/20 space-y-1">
                      <div className="font-serif text-sm font-bold text-tertiary">
                        ✓ {minnaPattern.trap.right}
                      </div>
                      <p className="text-[11px] text-on-surface-variant pt-1">
                        {isVi ? minnaPattern.trap.noteVi || minnaPattern.trap.note : minnaPattern.trap.note}
                      </p>
                    </div>
                  </div>

                  {/* AI Sensei Morpho-Tutor */}
                  <div
                    className={`rounded-lg border p-5 space-y-3 transition-colors ${
                      geminiKeyActive
                        ? 'bg-surface-container-lowest border-primary/30'
                        : 'bg-surface-container border-dashed border-on-surface/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex items-center gap-2 text-xs font-bold ${
                          geminiKeyActive ? 'text-primary' : 'text-outline'
                        }`}
                      >
                        {geminiKeyActive ? (
                          <Sparkles className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                        <span>{t('Hỏi nhanh AI Sensei', 'AI Sensei Morpho-Tutor')}</span>
                      </div>
                      {geminiKeyActive ? (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-xs bg-primary-fixed text-primary">
                          GEMINI
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-xs bg-surface-container-high text-outline border border-on-surface/10">
                          {t('CHƯA BẬT', 'LOCKED')}
                        </span>
                      )}
                    </div>

                    {!geminiKeyActive ? (
                      <div className="space-y-2.5">
                        <p className="text-xs text-outline leading-relaxed">
                          {t(
                            'AI Sensei đang tắt (xám). Nhập Gemini API Key cá nhân để hỏi sâu về mẫu ngữ pháp này.',
                            'AI Sensei is inactive. Enter your personal Gemini API key to ask questions about this pattern.'
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => setGeminiKeyModalOpen(true)}
                          className="w-full py-2 rounded-md bg-surface-container-lowest border border-on-surface/20 hover:border-primary/50 text-xs font-semibold text-on-surface flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-primary" />
                          <span>{t('Nhập Gemini Key để mở khóa', 'Enter Gemini Key to Unlock')}</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-on-surface-variant">
                          {t('Đặt câu hỏi về mẫu ', 'Ask a question about ')}
                          <strong className="font-serif">{minnaPattern.shortLabel}</strong>.
                        </p>
                        <form onSubmit={handleAskTutor} className="space-y-2">
                          <textarea
                            rows={2}
                            value={tutorQuestion}
                            onChange={(e) => setTutorQuestion(e.target.value)}
                            placeholder={t(
                              `Hỏi về ${minnaPattern.shortLabel}...`,
                              `Ask about ${minnaPattern.shortLabel}...`
                            )}
                            className="w-full p-2.5 rounded-md bg-surface-container-low border border-outline-variant/30 text-xs outline-none focus:border-primary resize-none"
                          />
                          <button
                            type="submit"
                            disabled={tutorLoading || !tutorQuestion.trim()}
                            className="w-full py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {tutorLoading ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>{t('Đang hỏi Sensei...', 'Consulting Sensei...')}</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" />
                                <span>{t('Gửi câu hỏi', 'Ask Sensei')}</span>
                              </>
                            )}
                          </button>
                        </form>
                        {tutorError && (
                          <div className="p-3 rounded-md bg-error-container/40 border border-error/30 text-xs text-on-error-container space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <span>{tutorError}</span>
                              <button
                                type="button"
                                onClick={submitTutorQuestion}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-surface-container-lowest border border-error/40 text-on-surface font-semibold shrink-0 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>{t('Thử lại', 'Retry')}</span>
                              </button>
                            </div>
                            <div className="p-2.5 rounded-xs bg-surface-container-lowest border border-on-surface/10 text-on-surface text-[11px]">
                              <strong>{t('Ghi chú tĩnh:', 'Static Reference:')}</strong>{' '}
                              {isVi
                                ? minnaPattern.mnemonicVi || minnaPattern.mnemonic
                                : minnaPattern.mnemonic}
                            </div>
                          </div>
                        )}
                        {tutorResponse && (
                          <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/20 text-xs text-on-surface leading-relaxed whitespace-pre-line">
                            {tutorResponse}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </aside>
              </div>
            </>
          ) : null}
          <GuidedNextStepBar currentRoute="grammar-studio" />
        </div>
      ) : (
        <>
          {/* Original Core Disambiguation Blueprints */}
          <div className="flex flex-wrap gap-2">
            {filteredPatterns.map((p) => {
              const active = p.id === pattern.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    openGrammar(p.id);
                    setTutorResponse(null);
                    setTutorError(null);
                  }}
                  className={`px-4 py-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                    active
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-lowest text-on-surface border-on-surface/10 hover:border-primary/40'
                  }`}
                >
                  <span className="font-serif text-sm">{p.shortLabel}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-xs tabular-nums ${
                      active ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-outline'
                    }`}
                  >
                    {p.retention}%
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-primary font-semibold">
                      {pattern.jlpt} · {isVi ? pattern.categoryVi ?? pattern.category : pattern.category}
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                      {pattern.title}
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-md bg-tertiary-fixed/50 text-tertiary font-mono text-xs font-bold tabular-nums">
                    {t(`Ghi nhớ: ${pattern.retention}%`, `Retention: ${pattern.retention}%`)}
                  </span>
                </div>

                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {isVi ? pattern.thesisVi ?? pattern.thesis : pattern.thesis}
                </p>

                <div
                  className={`grid gap-4 ${
                    sideBySide ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  <div className="p-4 rounded-md bg-primary-fixed/20 border border-primary/25 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                      <span className="text-primary font-bold">
                        {isVi ? pattern.ruleAlpha.tagVi ?? pattern.ruleAlpha.tag : pattern.ruleAlpha.tag}
                      </span>
                      <span className="text-outline">{pattern.ruleAlpha.jpLabel}</span>
                    </div>
                    <div className="font-serif text-base font-bold text-on-surface">
                      {isVi ? pattern.ruleAlpha.lhsVi ?? pattern.ruleAlpha.lhs : pattern.ruleAlpha.lhs}{' '}
                      <span className="text-primary mx-1">{pattern.ruleAlpha.particle}</span>{' '}
                      {isVi ? pattern.ruleAlpha.rhsVi ?? pattern.ruleAlpha.rhs : pattern.ruleAlpha.rhs}
                    </div>
                    <div className="text-xs text-on-surface-variant">
                      {isVi
                        ? pattern.ruleAlpha.examplesVi ?? pattern.ruleAlpha.examples
                        : pattern.ruleAlpha.examples}
                    </div>
                  </div>

                  <div className="p-4 rounded-md bg-secondary-fixed/25 border border-secondary/25 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                      <span className="text-secondary font-bold">
                        {isVi ? pattern.ruleBeta.tagVi ?? pattern.ruleBeta.tag : pattern.ruleBeta.tag}
                      </span>
                      <span className="text-outline">{pattern.ruleBeta.jpLabel}</span>
                    </div>
                    <div className="font-serif text-base font-bold text-on-surface">
                      {isVi ? pattern.ruleBeta.lhsVi ?? pattern.ruleBeta.lhs : pattern.ruleBeta.lhs}{' '}
                      <span className="text-secondary mx-1">{pattern.ruleBeta.particle}</span>{' '}
                      {isVi ? pattern.ruleBeta.rhsVi ?? pattern.ruleBeta.rhs : pattern.ruleBeta.rhs}
                    </div>
                    <div className="text-xs text-on-surface-variant">
                      {isVi
                        ? pattern.ruleBeta.examplesVi ?? pattern.ruleBeta.examples
                        : pattern.ruleBeta.examples}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 space-y-2 text-xs leading-relaxed">
                  <div>
                    <span className="font-serif font-bold text-primary text-sm mr-1">
                      {pattern.cognitiveDeepDive.primaryTerm}
                    </span>
                    <span className="text-on-surface-variant">
                      {isVi
                        ? pattern.cognitiveDeepDive.primaryDescVi ?? pattern.cognitiveDeepDive.primaryDesc
                        : pattern.cognitiveDeepDive.primaryDesc}
                    </span>
                  </div>
                  <div>
                    <span className="font-serif font-bold text-secondary text-sm mr-1">
                      {pattern.cognitiveDeepDive.secondaryTerm}
                    </span>
                    <span className="text-on-surface-variant">
                      {isVi
                        ? pattern.cognitiveDeepDive.secondaryDescVi ?? pattern.cognitiveDeepDive.secondaryDesc
                        : pattern.cognitiveDeepDive.secondaryDesc}
                    </span>
                  </div>
                  <div className="pt-1 text-on-surface font-medium">
                    {t('Mẹo ghi nhớ:', 'Mnemonic:')}{' '}
                    {isVi
                      ? pattern.cognitiveDeepDive.mnemonicVi ?? pattern.cognitiveDeepDive.mnemonic
                      : pattern.cognitiveDeepDive.mnemonic}
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
                <h3 className="font-serif text-lg font-bold text-on-surface">
                  {t('Câu ví dụ kèm âm thanh', 'Curated Native Audio Examples')}
                </h3>
                <div className="space-y-3">
                  {pattern.audioExamples.map((ex) => (
                    <div
                      key={ex.id}
                      className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                          <span
                            className={`px-2 py-0.5 rounded-xs font-bold ${
                              ex.accent === 'primary'
                                ? 'bg-primary-fixed text-primary'
                                : 'bg-secondary-fixed text-secondary'
                            }`}
                          >
                            {isVi ? ex.badgeVi ?? ex.badge : ex.badge}
                          </span>
                          <span className="text-outline">
                            {isVi ? ex.contextVi ?? ex.context : ex.context}
                          </span>
                        </div>
                        <div className="font-serif text-lg font-bold text-on-surface pt-1">
                          <RubyText
                            segments={ex.segments}
                            highlightParticle={ex.highlightParticle}
                          />
                        </div>
                        <div className="text-xs font-mono text-outline romaji-sub">{ex.romaji}</div>
                        <div className="text-xs text-on-surface-variant">
                          {isVi ? ex.vi : ex.en}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(ex.plainText)}
                        className="p-2.5 rounded-md bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary cursor-pointer shrink-0"
                        aria-label={t('Nghe câu ví dụ', 'Play example sentence')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-3">
                <h3 className="font-serif text-lg font-bold text-on-surface">
                  {t('Bảng đối chiếu cú pháp', 'Syntactic Comparison Matrix')}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-on-surface/10 text-[10px] font-mono uppercase text-outline">
                        <th className="py-2 pr-3">{t('Trợ từ', 'Marker')}</th>
                        <th className="py-2 pr-3">{t('Vai trò chính', 'Core Role')}</th>
                        <th className="py-2 pr-3">{t('Động từ tiêu biểu', 'Anchor Verbs')}</th>
                        <th className="py-2">{t('Trọng tâm tư duy', 'Cognitive Focus')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/15">
                      {pattern.comparisonMatrix.map((row) => (
                        <tr key={row.pattern}>
                          <td
                            className={`py-2.5 pr-3 font-serif font-bold text-sm ${
                              row.accent === 'primary'
                                ? 'text-primary'
                                : row.accent === 'secondary'
                                  ? 'text-secondary'
                                  : 'text-on-surface'
                            }`}
                          >
                            {row.pattern}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold text-on-surface">
                            {isVi ? row.roleVi ?? row.role : row.role}
                          </td>
                          <td className="py-2.5 pr-3 font-serif text-on-surface-variant">
                            {row.verbs}
                          </td>
                          <td className="py-2.5 text-on-surface-variant">
                            {isVi ? row.focusVi ?? row.focus : row.focus}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">
                    {t('Kiểm tra phân biệt thực tế', 'Active Diagnostic Check')}
                  </span>
                  <h3 className="font-serif text-lg font-bold text-on-surface mt-0.5">
                    {t('Xác minh độ chính xác cú pháp', 'Verify Syntactic Precision')}
                  </h3>
                </div>

                <div className="space-y-5">
                  {pattern.quizQuestions.map((q, idx) => {
                    const chosen = selectedAnswers[q.id];
                    const isCorrect = chosen === q.correctKey;
                    return (
                      <div
                        key={q.id}
                        className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3"
                      >
                        <div className="text-xs font-mono text-outline">
                          {t(
                            `Câu hỏi ${idx + 1} / ${pattern.quizQuestions.length}`,
                            `Question ${idx + 1} of ${pattern.quizQuestions.length}`
                          )}
                        </div>
                        <div className="font-serif text-lg font-bold text-on-surface">
                          {q.promptBefore}
                          <span className="text-primary underline mx-1">
                            {chosen
                              ? q.options.find((o) => o.key === chosen)?.label.split(' ')[0]
                              : '　'}
                          </span>
                          {q.promptAfter}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {isVi ? q.vi ?? q.en : q.en}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {q.options.map((opt) => {
                            const isPicked = chosen === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => {
                                  setSelectedAnswers((prev) => ({ ...prev, [q.id]: opt.key }));
                                  if (opt.key !== q.correctKey) {
                                    const correctOpt = q.options.find(
                                      (o) => o.key === q.correctKey
                                    );
                                    recordSkillMistake({
                                      key: `core-grammar-${pattern.id}-${q.id}`,
                                      front: `${q.promptBefore}${correctOpt?.label.split(' ')[0] ?? ''}${q.promptAfter}`,
                                      reading: correctOpt?.label ?? '',
                                      meaning: isVi ? q.vi ?? q.en : q.en,
                                      lesson: activeLessonNumber,
                                      jlpt: pattern.jlpt,
                                      kind: 'grammar',
                                      context: isVi
                                        ? q.explanationVi ?? q.explanation
                                        : q.explanation,
                                    });
                                  }
                                }}
                                className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                                  isPicked
                                    ? opt.key === q.correctKey
                                      ? 'bg-tertiary-fixed/50 border-tertiary'
                                      : 'bg-error-container/50 border-error'
                                    : 'bg-surface-container-lowest border-on-surface/10 hover:border-primary/40'
                                }`}
                              >
                                <div className="font-serif text-sm font-bold text-on-surface">
                                  {opt.label}
                                </div>
                                <div className="text-[10px] text-outline">
                                  {isVi ? opt.subVi ?? opt.sub : opt.sub}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {chosen && (
                          <div
                            className={`p-3 rounded-md text-xs flex items-start gap-2 ${
                              isCorrect
                                ? 'bg-tertiary-fixed/35 text-on-surface'
                                : 'bg-error-container/40 text-on-error-container'
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                            )}
                            <span>{isVi ? q.explanationVi ?? q.explanation : q.explanation}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-error">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{t('Lỗi người học hay mắc', 'Common Learner Trap')}</span>
                </div>
                <div className="p-3 rounded-md bg-error-container/30 border border-error/20 space-y-1">
                  <div className="font-serif text-sm font-bold text-on-error-container line-through">
                    ✕ {pattern.trap.wrongSentence}
                  </div>
                  <p className="text-[11px] text-on-error-container/90">
                    {isVi
                      ? pattern.trap.wrongExplanationVi ?? pattern.trap.wrongExplanation
                      : pattern.trap.wrongExplanation}
                  </p>
                </div>
                <div className="p-3 rounded-md bg-tertiary-fixed/30 border border-tertiary/20 space-y-1">
                  <div className="font-serif text-sm font-bold text-tertiary">
                    ✓ {pattern.trap.rightLine1}
                  </div>
                  <div className="font-serif text-sm font-bold text-tertiary">
                    ✓ {pattern.trap.rightLine2}
                  </div>
                  <p className="text-[11px] text-on-surface-variant pt-1">
                    {isVi
                      ? pattern.trap.rightExplanationVi ?? pattern.trap.rightExplanation
                      : pattern.trap.rightExplanation}
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 overflow-hidden">
                <div className="relative h-36 w-full bg-surface-container">
                  <Image
                    src="/images/tokyo_calligraphy_inkstone.jpg"
                    alt="Traditional Japanese calligraphy inkstone"
                    fill
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-outline">
                    {t('Ghi chú Ngữ nguyên học', 'Historical Etymology Note')}
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {isVi ? pattern.etymologyNoteVi ?? pattern.etymologyNote : pattern.etymologyNote}
                  </p>
                </div>
              </div>

              <div
                className={`rounded-lg border p-5 space-y-3 transition-colors ${
                  geminiKeyActive
                    ? 'bg-surface-container-lowest border-primary/30'
                    : 'bg-surface-container border-dashed border-on-surface/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2 text-xs font-bold ${
                      geminiKeyActive ? 'text-primary' : 'text-outline'
                    }`}
                  >
                    {geminiKeyActive ? (
                      <Sparkles className="w-4 h-4" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                    <span>{t('Hỏi nhanh AI Sensei', 'AI Sensei Morpho-Tutor')}</span>
                  </div>
                  {geminiKeyActive ? (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-xs bg-primary-fixed text-primary">
                      GEMINI
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-xs bg-surface-container-high text-outline border border-on-surface/10">
                      {t('CHƯA BẬT', 'LOCKED')}
                    </span>
                  )}
                </div>

                {!geminiKeyActive ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-outline leading-relaxed">
                      {t(
                        'AI Sensei đang ở trạng thái xám chưa kích hoạt. Nhập Gemini API Key cá nhân để hỏi sâu về ',
                        'AI Sensei is inactive. Enter your personal Gemini API key to ask about '
                      )}
                      <strong className="font-serif text-on-surface-variant">{pattern.title}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setGeminiKeyModalOpen(true)}
                      className="w-full py-2 rounded-md bg-surface-container-lowest border border-on-surface/20 hover:border-primary/50 text-xs font-semibold text-on-surface flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-primary" />
                      <span>{t('Nhập Gemini Key để mở khóa', 'Enter Gemini Key to Unlock')}</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-on-surface-variant">
                      {t('Đặt câu hỏi sắc thái về ', 'Ask a nuanced question about ')}
                      <strong className="font-serif">{pattern.title}</strong>{' '}
                      {t('hoặc thử câu tự đặt của bạn.', 'or test your own example sentence.')}
                    </p>
                    <form onSubmit={handleAskTutor} className="space-y-2">
                      <textarea
                        rows={2}
                        value={tutorQuestion}
                        onChange={(e) => setTutorQuestion(e.target.value)}
                        placeholder={t(
                          'Ví dụ: Tại sao 電車を降りる dùng を còn 新宿駅で dùng で?',
                          'e.g. Why does 電車を降りる use を while 新宿駅で uses で?'
                        )}
                        className="w-full p-2.5 rounded-md bg-surface-container-low border border-outline-variant/30 text-xs outline-none focus:border-primary resize-none"
                      />
                      <button
                        type="submit"
                        disabled={tutorLoading || !tutorQuestion.trim()}
                        className="w-full py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {tutorLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{t('Đang hỏi Sensei...', 'Consulting Sensei...')}</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>{t('Gửi câu hỏi', 'Ask Sensei')}</span>
                          </>
                        )}
                      </button>
                    </form>

                    {tutorError && (
                      <div className="p-3.5 rounded-md bg-error-container/40 border border-error/30 text-xs text-on-error-container space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium leading-relaxed">{tutorError}</span>
                          <button
                            type="button"
                            onClick={submitTutorQuestion}
                            disabled={tutorLoading || !tutorQuestion.trim()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-error/40 text-on-surface font-semibold hover:border-primary shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>{t('Thử lại', 'Retry')}</span>
                          </button>
                        </div>
                        <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-on-surface space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-secondary font-bold">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>
                              {t(
                                '教科書解説 · Tham chiếu nhanh giáo trình',
                                '教科書解説 · Static Textbook Reference'
                              )}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold">
                            {isVi
                              ? pattern.ruleAlpha.tagVi ?? pattern.ruleAlpha.tag
                              : pattern.ruleAlpha.tag}
                            : {isVi ? pattern.ruleAlpha.lhsVi ?? pattern.ruleAlpha.lhs : pattern.ruleAlpha.lhs}{' '}
                            <span className="text-primary">{pattern.ruleAlpha.particle}</span>{' '}
                            {isVi ? pattern.ruleAlpha.rhsVi ?? pattern.ruleAlpha.rhs : pattern.ruleAlpha.rhs}
                          </div>
                          <div className="text-[11px] font-semibold">
                            {isVi
                              ? pattern.ruleBeta.tagVi ?? pattern.ruleBeta.tag
                              : pattern.ruleBeta.tag}
                            : {isVi ? pattern.ruleBeta.lhsVi ?? pattern.ruleBeta.lhs : pattern.ruleBeta.lhs}{' '}
                            <span className="text-secondary">{pattern.ruleBeta.particle}</span>{' '}
                            {isVi ? pattern.ruleBeta.rhsVi ?? pattern.ruleBeta.rhs : pattern.ruleBeta.rhs}
                          </div>
                          <div className="text-[11px] text-on-surface-variant">
                            {isVi
                              ? pattern.cognitiveDeepDive.mnemonicVi ?? pattern.cognitiveDeepDive.mnemonic
                              : pattern.cognitiveDeepDive.mnemonic}
                          </div>
                        </div>
                      </div>
                    )}
                    {tutorResponse && (
                      <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/20 text-xs text-on-surface leading-relaxed whitespace-pre-line">
                        {tutorResponse}
                      </div>
                    )}
                  </>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
