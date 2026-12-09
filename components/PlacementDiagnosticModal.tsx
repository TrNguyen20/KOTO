'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Compass,
  CheckCircle2,
  ArrowRight,
  Loader2,
  RotateCcw,
  Target,
  MessageSquare,
  Award,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  generateAdaptivePlacementQuestions,
  PlacementQuestion,
  scoreAdaptivePlacement,
} from '@/lib/pedagogy-engine';

export function PlacementDiagnosticModal() {
  const {
    placementModalOpen,
    setPlacementModalOpen,
    studyGoal,
    setStudyGoal,
    applyPlacementRecommendation,
    placementProfile,
    t,
    uiLocale,
  } = useKoto();

  const isVi = uiLocale === 'vi';
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);

  const [questionsLocale, setQuestionsLocale] = useState<'vi' | 'en' | null>(null);
  const loading = placementModalOpen && (questions.length === 0 || questionsLocale !== uiLocale);

  useEffect(() => {
    if (!placementModalOpen) return;
    if (questions.length > 0 && questionsLocale === uiLocale) return;

    let cancelled = false;
    void generateAdaptivePlacementQuestions(uiLocale).then((qs) => {
      if (!cancelled) {
        setQuestions(qs);
        setQuestionsLocale(uiLocale);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [placementModalOpen, questions.length, questionsLocale, uiLocale]);

  useEffect(() => {
    if (!placementModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPlacementModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [placementModalOpen, setPlacementModalOpen]);

  const result = useMemo(
    () => scoreAdaptivePlacement(questions, answers),
    [questions, answers]
  );

  if (!placementModalOpen) return null;

  const activeQuestion = questions[activeIdx] ?? null;
  const answeredCount = Object.keys(answers).length;

  const handleRestart = () => {
    setAnswers({});
    setActiveIdx(0);
    setFinished(false);
  };

  const handlePickOption = (qId: string, idx: number) => {
    setAnswers((prev) => ({ ...prev, [qId]: idx }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t('Kiểm tra đầu vào & Phân luồng lộ trình', '5-Minute Diagnostic Placement')}
    >
      <div className="w-full max-w-2xl bg-surface-container-lowest rounded-lg border border-on-surface/15 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-on-surface/10 flex items-center justify-between gap-4 bg-surface-container-low">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-5 h-5 text-primary shrink-0" />
            <div className="min-w-0">
              <h2 className="font-serif text-lg font-bold text-on-surface truncate">
                {t('Định vị Trình độ & Mục tiêu (N5 → N1)', '5-Min Placement & Adaptive Track (N5–N1)')}
              </h2>
              <p className="text-[11px] font-mono text-outline truncate">
                {t(
                  '15 câu chẩn đoán nhanh trích từ giáo trình thực tế · Không ghi đè tiến độ đã hoàn thành',
                  '15 calibrated questions from the live curriculum · Preserves all completed lessons'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPlacementModalOpen(false)}
            className="p-1.5 rounded-md text-outline hover:text-on-surface hover:bg-surface-container cursor-pointer shrink-0"
            aria-label={t('Đóng', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Study Goal Selection */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-outline font-bold">
              {t('1. Mục tiêu ưu tiên của bạn', '1. Your Primary Study Goal')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setStudyGoal('jlpt')}
                className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                  studyGoal === 'jlpt'
                    ? 'bg-primary-fixed/35 border-primary text-on-surface'
                    : 'bg-surface-container-low border-on-surface/10 text-on-surface-variant hover:border-primary/40'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Award className="w-4 h-4 text-primary shrink-0" />
                  <span>{t('Luyện thi chuẩn JLPT', 'JLPT Exam Mastery')}</span>
                </div>
                <p className="text-[11px] text-outline mt-1">
                  {t(
                    'Ưu tiên Ngữ pháp, Đọc hiểu, Kanji và đề thi chuẩn N5–N1.',
                    'Prioritizes grammar, reading comprehension, kanji, and N5–N1 JLPT mocks.'
                  )}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStudyGoal('conversation')}
                className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                  studyGoal === 'conversation'
                    ? 'bg-secondary-fixed/40 border-secondary text-on-surface'
                    : 'bg-surface-container-low border-on-surface/10 text-on-surface-variant hover:border-secondary/40'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <MessageSquare className="w-4 h-4 text-secondary shrink-0" />
                  <span>{t('Giao tiếp Thực dụng', 'Practical Conversation')}</span>
                </div>
                <p className="text-[11px] text-outline mt-1">
                  {t(
                    'Ưu tiên Nghe Shadowing, Luyện nói Kaiwa và phản xạ câu nhanh.',
                    'Prioritizes listening shadowing, spoken Kaiwa, and rapid dialogue reflex.'
                  )}
                </p>
              </button>
            </div>
          </div>

          {placementProfile && !finished && answeredCount === 0 && (
            <div className="p-3 rounded-md bg-tertiary-fixed/25 border border-tertiary/30 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-on-surface">
                {t(
                  `Kết quả gần nhất: ${placementProfile.level} · Gợi ý Bài ${String(placementProfile.recommendedLesson).padStart(2, '0')} (${placementProfile.scorePct}%).`,
                  `Last diagnostic: ${placementProfile.level} · Lesson ${String(placementProfile.recommendedLesson).padStart(2, '0')} (${placementProfile.scorePct}%).`
                )}
              </span>
            </div>
          )}

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-outline">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>{t('Đang chuẩn bị 15 câu chẩn đoán N5–N1...', 'Preparing 15 diagnostic questions...')}</span>
            </div>
          ) : finished ? (
            <div className="space-y-4">
              <div className="p-5 rounded-lg bg-surface-container-low border border-on-surface/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">
                      {t('KẾT QUẢ CHẨN ĐOÁN', 'DIAGNOSTIC RECOMMENDATION')}
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-on-surface mt-0.5">
                      {t(
                        `Đề xuất: JLPT ${result.recommendedLevel} · Bắt đầu Bài ${String(result.recommendedLesson).padStart(2, '0')}`,
                        `Recommended: JLPT ${result.recommendedLevel} · Start at Lesson ${String(result.recommendedLesson).padStart(2, '0')}`
                      )}
                    </h3>
                  </div>
                  <div className="px-3.5 py-2 rounded-md bg-primary-fixed text-primary font-mono text-lg font-bold tabular-nums">
                    {result.overallPct}%
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center pt-1">
                  {[
                    { label: 'N5 (L01–25)', pct: result.n5Pct },
                    { label: 'N4 (L26–50)', pct: result.n4Pct },
                    { label: 'N3 (L51–74)', pct: result.n3Pct },
                    { label: 'N2 (L75–90)', pct: result.n2Pct },
                    { label: 'N1 (L91–102)', pct: result.n1Pct },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-2.5 rounded-md bg-surface-container-lowest border border-on-surface/10"
                    >
                      <div className="text-[10px] font-mono text-outline">{item.label}</div>
                      <div className="font-mono text-base font-bold text-on-surface mt-0.5 tabular-nums">
                        {item.pct}%
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-md bg-secondary-fixed/30 border border-secondary/20 text-xs text-on-surface leading-relaxed">
                  {result.suggestedFuriganaMode === 'smart'
                    ? t(
                        'Gợi ý hiển thị: Bật chế độ Furigana Thông minh (Smart) để ẩn bớt chữ Kanji quen thuộc và rèn phản xạ đọc mặt chữ.',
                        'Display suggestion: Smart Furigana will conceal familiar kanji while keeping tap-to-peek active.'
                      )
                    : t(
                        'Gợi ý hiển thị: Giữ Furigana hiển thị đầy đủ để nắm chắc mặt chữ từ nền tảng.',
                        'Display suggestion: Keep Furigana visible to solidify foundational readings.'
                      )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-container-low border border-on-surface/12 text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('Làm lại bài test', 'Retake Diagnostic')}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlacementModalOpen(false)}
                    className="px-3.5 py-2 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface-variant hover:text-on-surface cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t('Giữ lộ trình cũ', 'Keep Current')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyPlacementRecommendation({
                        level: result.recommendedLevel,
                        recommendedLesson: result.recommendedLesson,
                        scorePct: result.overallPct,
                        answeredCount: result.answeredCount,
                        n5Pct: result.n5Pct,
                        n4Pct: result.n4Pct,
                        n3Pct: result.n3Pct,
                        n2Pct: result.n2Pct,
                        n1Pct: result.n1Pct,
                        suggestedFuriganaMode: result.suggestedFuriganaMode,
                        studyGoal,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('Áp dụng lộ trình gợi ý', 'Apply Recommended Track')}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : activeQuestion ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-primary font-bold">
                  {t(
                    `Câu ${activeIdx + 1} / ${questions.length}`,
                    `Question ${activeIdx + 1} of ${questions.length}`
                  )}{' '}
                  · {activeQuestion.level} (L{String(activeQuestion.lesson).padStart(2, '0')})
                </span>
                <span className="text-outline tabular-nums">
                  {t(`Đã chọn ${answeredCount}/${questions.length}`, `${answeredCount}/${questions.length} answered`)}
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{
                    width: `${Math.round(((activeIdx + 1) / Math.max(1, questions.length)) * 100)}%`,
                  }}
                />
              </div>

              <div className="p-5 rounded-lg bg-surface-container-low border border-on-surface/10 space-y-3">
                <div className="font-serif text-lg sm:text-xl font-bold text-on-surface leading-relaxed">
                  {activeQuestion.prompt}
                </div>
                <p className="text-xs text-on-surface-variant">
                  {activeQuestion.promptTranslation}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {activeQuestion.options.map((opt, oi) => {
                    const picked = answers[activeQuestion.id] === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => handlePickOption(activeQuestion.id, oi)}
                        className={`p-3 rounded-md border text-left text-xs font-serif font-semibold transition-colors cursor-pointer ${
                          picked
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-lowest border-on-surface/12 text-on-surface hover:border-primary/45'
                        }`}
                      >
                        <span className="font-mono text-[10px] mr-2 opacity-75">
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={activeIdx === 0}
                  onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                  className="px-3.5 py-2 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t('← Câu trước', '← Previous')}
                </button>

                <div className="flex items-center gap-2">
                  {activeIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setActiveIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{t('Câu tiếp theo', 'Next Question')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setFinished(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>
                      {isVi
                        ? `Chấm & Gợi ý lộ trình (${answeredCount}/${questions.length})`
                        : `Score & Recommend (${answeredCount}/${questions.length})`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
