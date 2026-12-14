'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Eye,
  Undo2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Loader2,
  Layers,
} from 'lucide-react';
import {
  CanvasPoint,
  ensureKanjiVgForChar,
  getKanjiVgStrokes,
  getStrokeStartPoint,
  KanjiScoreResult,
  scoreKanjiDrawing,
} from '@/lib/kanjivg-scorer';
import { JlptLevel } from '@/lib/koto-data';
import { SrsGrade } from '@/lib/koto-db-types';
import { useKoto } from '@/context/KotoContext';

export type CanvasPracticeMode = 'step' | 'trace' | 'blind';

interface KanjiVgSandboxProps {
  char: string;
  lessonNumber?: number;
  expectedStrokesFallback?: number;
  compact?: boolean;
  defaultBlind?: boolean;
  selfTestMode?: boolean;
  onGraded?: (
    char: string,
    score: number,
    tier: KanjiScoreResult['tier'],
    meta: { isBlind: boolean }
  ) => void;
  kanjiSrsMeta?: {
    reading: string;
    meaning: string;
    jlpt: JlptLevel;
    lesson: number;
    context?: string;
  };
}

const CANVAS_SIZE = 264;

export function KanjiVgSandbox({
  char,
  lessonNumber,
  expectedStrokesFallback,
  compact = false,
  defaultBlind = false,
  selfTestMode = false,
  onGraded,
  kanjiSrsMeta,
}: KanjiVgSandboxProps) {
  const { activeLessonNumber, uiLocale, gradeOrAddKanjiSrs, t } = useKoto();
  const isVi = uiLocale === 'vi';
  const targetLesson = lessonNumber ?? activeLessonNumber;

  const [resolvedEntry, setResolvedEntry] = useState<{
    char: string;
    strokes: string[] | null;
  } | null>(null);

  const syncCachedStrokes = getKanjiVgStrokes(char);
  const paths = useMemo(
    () =>
      syncCachedStrokes ??
      (resolvedEntry?.char === char ? resolvedEntry.strokes ?? [] : []),
    [syncCachedStrokes, resolvedEntry, char]
  );
  const isLoadingStrokes = !syncCachedStrokes && resolvedEntry?.char !== char;
  const totalStrokes = paths.length || expectedStrokesFallback || 0;

  useEffect(() => {
    if (getKanjiVgStrokes(char)) return;
    let cancelled = false;
    void ensureKanjiVgForChar(char, targetLesson).then((strokes) => {
      if (!cancelled) {
        setResolvedEntry({ char, strokes });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [char, targetLesson]);

  // Animation state keyed by char; null step displays all strokes dynamically after async load
  const [animState, setAnimState] = useState<{
    forChar: string;
    step: number | null;
    playing: boolean;
  }>({ forChar: char, step: null, playing: false });

  const [slowSpeed, setSlowSpeed] = useState(false);
  const [showNumbers, setShowNumbers] = useState(true);
  const [practiceMode, setPracticeMode] = useState<CanvasPracticeMode>(
    defaultBlind ? 'blind' : 'trace'
  );
  const [hintRevealedForChar, setHintRevealedForChar] = useState<string | null>(null);
  const [srsLoggedGrade, setSrsLoggedGrade] = useState<{
    forChar: string;
    grade: SrsGrade;
  } | null>(null);

  const visibleStep =
    animState.forChar === char && animState.step !== null
      ? Math.max(0, Math.min(animState.step, paths.length))
      : paths.length;
  const isPlaying = animState.forChar === char && animState.playing;

  useEffect(() => {
    if (!isPlaying || paths.length === 0) return;
    const intervalMs = slowSpeed ? 950 : 620;
    const timer = window.setInterval(() => {
      setAnimState((prev) => {
        if (prev.forChar !== char) {
          return { forChar: char, step: paths.length, playing: false };
        }
        const current = prev.step ?? paths.length;
        const nextStep = current + 1;
        if (nextStep >= paths.length) {
          return { forChar: char, step: paths.length, playing: false };
        }
        return { ...prev, step: nextStep };
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, slowSpeed, char, paths.length]);

  // Canvas drawing state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const strokesRef = useRef<CanvasPoint[][]>([]);
  const activeStrokeRef = useRef<CanvasPoint[]>([]);
  const [drawnState, setDrawnState] = useState<{
    forChar: string;
    count: number;
    scoreResult: KanjiScoreResult | null;
  }>({ forChar: char, count: 0, scoreResult: null });

  const drawnCount = drawnState.forChar === char ? drawnState.count : 0;
  const scoreResult = drawnState.forChar === char ? drawnState.scoreResult : null;

  // Redraw canvas cleanly whenever char changes
  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = [];
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [char]);

  const redrawStrokesOnCanvas = (strokes: CanvasPoint[][]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1b1b1d';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of strokes) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x, stroke[i].y);
      }
      ctx.stroke();
    }
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): CanvasPoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    isDrawingRef.current = true;
    activeStrokeRef.current = [pt];

    ctx.strokeStyle = '#1b1b1d';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    activeStrokeRef.current.push(pt);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (activeStrokeRef.current.length >= 2) {
      strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
      setDrawnState({
        forChar: char,
        count: strokesRef.current.length,
        scoreResult: null,
      });
    }
    activeStrokeRef.current = [];
  };

  const handleClearCanvas = () => {
    strokesRef.current = [];
    activeStrokeRef.current = [];
    redrawStrokesOnCanvas([]);
    setDrawnState({ forChar: char, count: 0, scoreResult: null });
    if (srsLoggedGrade?.forChar === char) {
      setSrsLoggedGrade(null);
    }
  };

  const handleUndoStroke = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    redrawStrokesOnCanvas(strokesRef.current);
    setDrawnState({
      forChar: char,
      count: strokesRef.current.length,
      scoreResult: null,
    });
  };

  const handleGradeHandwriting = () => {
    if (paths.length === 0) return;
    const res = scoreKanjiDrawing(strokesRef.current, paths, CANVAS_SIZE, uiLocale);
    setDrawnState({
      forChar: char,
      count: strokesRef.current.length,
      scoreResult: res,
    });
    if (srsLoggedGrade?.forChar === char) {
      setSrsLoggedGrade(null);
    }
    onGraded?.(char, res.score, res.tier, { isBlind: practiceMode === 'blind' });
  };

  const handleTogglePlay = () => {
    if (paths.length === 0) return;
    if (isPlaying) {
      setAnimState({ forChar: char, step: visibleStep, playing: false });
    } else {
      const startFrom = visibleStep >= paths.length ? 1 : Math.max(1, visibleStep + 1);
      setAnimState({ forChar: char, step: startFrom, playing: true });
    }
  };

  const startPoints = useMemo(
    () => paths.map((d) => getStrokeStartPoint(d)),
    [paths]
  );

  const tierLabel = (tier: KanjiScoreResult['tier']) => {
    if (!isVi) return tier;
    if (tier === 'Verified') return 'Đạt chuẩn (Verified)';
    if (tier === 'Refining') return 'Khá tốt · Cần chỉnh thêm';
    return 'Chưa đạt · Luyện lại';
  };

  const nextStepIdx = paths.length > 0 ? Math.min(drawnCount, paths.length - 1) : -1;
  const showSrsBar =
    practiceMode === 'blind' &&
    Boolean(scoreResult && scoreResult.score >= 75) &&
    !selfTestMode &&
    Boolean(kanjiSrsMeta);

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/15 pb-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              'Thứ tự nét KanjiVG & Chấm nét tự động · 筆順ガイド',
              'KanjiVG Vector Order & Shape Grader · 筆順ガイド'
            )}
          </div>
          <h3 className="font-serif text-lg font-bold text-on-surface mt-0.5">
            {t(
              `「${char}」Mô phỏng Thứ tự Nét & Luyện viết Canvas`,
              `「${char}」Animated Stroke Sequence & Canvas Practice`
            )}
          </h3>
        </div>
        <div className="text-[11px] font-mono text-outline tabular-nums">
          {paths.length > 0
            ? t(
                `${paths.length} nét vector · Bước ${visibleStep}/${paths.length}`,
                `${paths.length} Vector Strokes · Step ${visibleStep}/${paths.length}`
              )
            : `${totalStrokes} ${t('nét', 'Strokes')}`}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-6 items-start`}>
        {/* Zone 1: KanjiVG Animated Vector Stage */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-on-surface">
              {t('1. Phát thứ tự nét viết', '1. Stroke Order Playback')}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSlowSpeed((v) => !v)}
                className={`px-2.5 py-1.5 min-h-[32px] rounded-xs text-[11px] font-mono border cursor-pointer whitespace-nowrap transition-colors ${
                  slowSpeed
                    ? 'bg-secondary text-on-secondary border-secondary'
                    : 'bg-surface-container-low text-outline border-on-surface/10 hover:text-on-surface'
                }`}
              >
                {slowSpeed ? '0.6×' : '1.0×'}
              </button>
              <button
                type="button"
                onClick={() => setShowNumbers((v) => !v)}
                className={`px-2.5 py-1.5 min-h-[32px] rounded-xs text-[11px] font-mono border cursor-pointer whitespace-nowrap transition-colors ${
                  showNumbers
                    ? 'bg-primary-fixed/40 text-primary border-primary/30'
                    : 'bg-surface-container-low text-outline border-on-surface/10 hover:text-on-surface'
                }`}
              >
                {t('# Số thứ tự', '# Order')}
              </button>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="relative w-[240px] h-[240px] sm:w-[264px] sm:h-[264px] rounded-md bg-surface-container-low border border-outline-variant/40 overflow-hidden">
              {selfTestMode && !scoreResult && hintRevealedForChar !== char && (
                <div className="absolute inset-0 z-20 bg-surface-container-low/95 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center gap-3">
                  <div className="text-xs font-semibold text-on-surface">
                    {t(
                      'Đang ở chế độ Tự kiểm tra viết mù',
                      'Blind Recall Self-Test Active'
                    )}
                  </div>
                  <p className="text-[11px] text-outline leading-relaxed">
                    {t(
                      'Hãy viết chữ ở khung bên phải rồi bấm "Chấm nét vẽ", hoặc xem gợi ý nếu quên.',
                      'Draw the Kanji from memory on the right and check shape, or peek at strokes.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setHintRevealedForChar(char)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-primary hover:border-primary/40 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t('Xem gợi ý thứ tự nét', 'Reveal Stroke Order')}</span>
                  </button>
                </div>
              )}
              {isLoadingStrokes && (
                <div className="absolute inset-0 z-10 bg-surface-container-low/85 flex flex-col items-center justify-center gap-2 text-xs text-outline">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span>{t('Đang tải nét KanjiVG...', 'Loading KanjiVG strokes...')}</span>
                </div>
              )}
              <svg viewBox="0 0 109 109" className="w-full h-full">
                {/* 4-quadrant calligraphy hairline guide */}
                <line
                  x1="54.5"
                  y1="0"
                  x2="54.5"
                  y2="109"
                  stroke="currentColor"
                  strokeOpacity={0.14}
                  strokeDasharray="3 3"
                  strokeWidth={0.7}
                />
                <line
                  x1="0"
                  y1="54.5"
                  x2="109"
                  y2="54.5"
                  stroke="currentColor"
                  strokeOpacity={0.14}
                  strokeDasharray="3 3"
                  strokeWidth={0.7}
                />

                {/* Faint base reference strokes */}
                {paths.map((d, idx) => (
                  <path
                    key={`ghost-${char}-${idx}`}
                    d={d}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    strokeWidth={3.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}

                {/* Active revealed strokes */}
                {paths.slice(0, visibleStep).map((d, idx) => {
                  const isCurrent = idx === visibleStep - 1 && isPlaying;
                  return (
                    <path
                      key={`stroke-${char}-${idx}`}
                      d={d}
                      fill="none"
                      stroke={isCurrent ? '#B33A2B' : '#1B1B1D'}
                      strokeWidth={isCurrent ? 4.4 : 3.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength={100}
                      className={isCurrent ? 'kanji-stroke-animate' : undefined}
                    />
                  );
                })}

                {/* Start point numbered markers */}
                {showNumbers &&
                  startPoints.map((pt, idx) => {
                    const active = idx < visibleStep;
                    const current = idx === visibleStep - 1;
                    return (
                      <g key={`num-${char}-${idx}`}>
                        <circle
                          cx={Math.max(6, Math.min(103, pt.x))}
                          cy={Math.max(6, Math.min(103, pt.y))}
                          r={4.2}
                          fill={current ? '#B33A2B' : active ? '#2C4257' : '#EFE7DA'}
                          stroke="#FFFDF9"
                          strokeWidth={0.6}
                        />
                        <text
                          x={Math.max(6, Math.min(103, pt.x))}
                          y={Math.max(6, Math.min(103, pt.y)) + 1.8}
                          textAnchor="middle"
                          fontSize="4.8"
                          fontWeight="700"
                          fill={active ? '#FFFDF9' : '#6D5E59'}
                        >
                          {idx + 1}
                        </text>
                      </g>
                    );
                  })}
              </svg>
            </div>
          </div>

          {/* Playback transport bar */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                setAnimState({
                  forChar: char,
                  step: Math.max(0, visibleStep - 1),
                  playing: false,
                })
              }
              className="p-2 rounded-md bg-surface-container-low border border-on-surface/10 text-on-surface hover:bg-surface-container cursor-pointer"
              title={t('Nét trước', 'Previous stroke')}
              aria-label={t('Nét trước', 'Previous stroke')}
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>{t('Tạm dừng', 'Pause')}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{t('Chạy thứ tự nét', 'Animate Strokes')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setAnimState({
                  forChar: char,
                  step: Math.min(paths.length, visibleStep + 1),
                  playing: false,
                })
              }
              className="p-2 rounded-md bg-surface-container-low border border-on-surface/10 text-on-surface hover:bg-surface-container cursor-pointer"
              title={t('Nét tiếp', 'Next stroke')}
              aria-label={t('Nét tiếp', 'Next stroke')}
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setAnimState({ forChar: char, step: 0, playing: false })
              }
              className="p-2 rounded-md bg-surface-container-low border border-on-surface/10 text-on-surface hover:bg-surface-container cursor-pointer"
              title={t('Đặt lại 0 nét', 'Reset to 0 strokes')}
              aria-label={t('Đặt lại', 'Reset animation')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Clickable stroke step selector */}
          <div className="flex flex-wrap justify-center gap-1">
            {paths.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  setAnimState({ forChar: char, step: idx + 1, playing: false })
                }
                className={`w-6 h-6 rounded-xs font-mono text-[10px] font-bold border cursor-pointer tabular-nums ${
                  idx < visibleStep
                    ? idx === visibleStep - 1
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-primary-fixed/40 text-primary border-primary/30'
                    : 'bg-surface-container-low text-outline border-on-surface/10'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Zone 2: Freehand Canvas + 3-Mode Guided Stencil + Geometric KanjiVG Scorer */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-on-surface">
              {t('2. Tập viết & Chấm hình dạng', '2. Draw & Score Shape')}
            </span>

            {/* 3-Mode Segmented Selector */}
            <div
              role="group"
              aria-label={t('Chế độ khung tập viết', 'Canvas stencil mode')}
              className="flex items-center gap-0.5 p-0.5 rounded-md bg-surface-container border border-on-surface/10"
            >
              {(
                [
                  { id: 'step' as const, label: t('Từng nét', 'Step') },
                  { id: 'trace' as const, label: t('Mẫu mờ', 'Trace') },
                  { id: 'blind' as const, label: t('Viết mù', 'Blind') },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPracticeMode(opt.id)}
                  className={`px-2 py-1 rounded-xs text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    practiceMode === opt.id
                      ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                      : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center">
            <div className="relative w-[240px] h-[240px] sm:w-[264px] sm:h-[264px] rounded-md bg-surface-container-low border-2 border-outline-variant/40 overflow-hidden touch-none overscroll-contain select-none">
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-outline-variant/40 pointer-events-none" />
              <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-outline-variant/40 pointer-events-none" />

              {practiceMode !== 'blind' && paths.length > 0 && (
                <svg
                  viewBox="0 0 109 109"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {paths.map((d, idx) => {
                    const isStepHighlight =
                      practiceMode === 'step' && idx === nextStepIdx && drawnCount < paths.length;
                    const opacity =
                      practiceMode === 'trace'
                        ? 0.15
                        : isStepHighlight
                          ? 0.45
                          : idx < drawnCount
                            ? 0.05
                            : 0.08;
                    return (
                      <path
                        key={`stencil-${char}-${idx}`}
                        d={d}
                        fill="none"
                        stroke={isStepHighlight ? '#ae1d14' : 'currentColor'}
                        strokeOpacity={opacity}
                        strokeWidth={isStepHighlight ? 4.8 : 4.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    );
                  })}

                  {practiceMode === 'step' &&
                    nextStepIdx >= 0 &&
                    drawnCount < paths.length &&
                    startPoints[nextStepIdx] && (
                      <g>
                        <circle
                          cx={Math.max(7, Math.min(102, startPoints[nextStepIdx].x))}
                          cy={Math.max(7, Math.min(102, startPoints[nextStepIdx].y))}
                          r={4.5}
                          fill="#ae1d14"
                          stroke="#fffdf9"
                          strokeWidth={0.8}
                        />
                        <text
                          x={Math.max(7, Math.min(102, startPoints[nextStepIdx].x))}
                          y={Math.max(7, Math.min(102, startPoints[nextStepIdx].y)) + 1.8}
                          textAnchor="middle"
                          fontSize="5"
                          fontWeight="700"
                          fill="#fffdf9"
                        >
                          {nextStepIdx + 1}
                        </text>
                      </g>
                    )}
                </svg>
              )}

              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                className="relative z-10 w-full h-full cursor-crosshair touch-none overscroll-contain select-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-outline tabular-nums">
              {practiceMode === 'step' && paths.length > 0 && drawnCount < paths.length
                ? t(
                    `Nét kế: #${drawnCount + 1}/${totalStrokes}`,
                    `Next stroke: #${drawnCount + 1}/${totalStrokes}`
                  )
                : t(
                    `Đã viết: ${drawnCount} / ${totalStrokes} nét`,
                    `Drawn: ${drawnCount} / ${totalStrokes} strokes`
                  )}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndoStroke}
                disabled={drawnCount === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-medium text-on-surface disabled:opacity-40 cursor-pointer whitespace-nowrap"
                title={t('Hoàn tác nét cuối', 'Undo last stroke')}
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>{t('Hoàn tác', 'Undo')}</span>
              </button>
              <button
                type="button"
                onClick={handleClearCanvas}
                disabled={drawnCount === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-medium text-on-surface disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('Xóa', 'Clear')}</span>
              </button>
              <button
                type="button"
                onClick={handleGradeHandwriting}
                disabled={drawnCount === 0 || paths.length === 0}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-md text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap transition-colors ${
                  totalStrokes > 0 && drawnCount >= totalStrokes && !scoreResult
                    ? 'bg-primary text-on-primary'
                    : 'bg-secondary text-on-secondary'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t('Chấm nét vẽ', 'Check Shape')}</span>
              </button>
            </div>
          </div>

          {scoreResult && (
            <div
              className={`p-3.5 rounded-md border space-y-2.5 text-xs ${
                scoreResult.tier === 'Verified'
                  ? 'bg-tertiary-fixed/30 border-tertiary/30'
                  : scoreResult.tier === 'Refining'
                    ? 'bg-secondary-fixed/25 border-secondary/25'
                    : 'bg-error-container/35 border-error/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-on-surface">
                  {scoreResult.tier === 'Verified' ? (
                    <CheckCircle2 className="w-4 h-4 text-tertiary" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-secondary" />
                  )}
                  <span>{tierLabel(scoreResult.tier)}</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-primary tabular-nums">
                    {scoreResult.score}%
                  </span>
                  <button
                    type="button"
                    onClick={handleClearCanvas}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-surface-container-lowest border border-on-surface/15 text-[11px] font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('Viết lại', 'Retry')}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono tabular-nums text-outline">
                <div>
                  {t('Khớp', 'Overlap')} {scoreResult.overlapScore}%
                </div>
                <div>
                  {t('Chuẩn', 'Precision')} {scoreResult.precisionScore}%
                </div>
                <div>
                  {t('Số nét', 'Count')} {scoreResult.strokeCountScore}%
                </div>
                <div>
                  {t('Hướng nét', 'Direction')} {scoreResult.directionScore}%
                </div>
              </div>

              <p className="text-on-surface font-medium">{scoreResult.summary}</p>
              <ul className="space-y-0.5 text-[11px] text-on-surface-variant list-disc pl-4">
                {scoreResult.hints.map((hint, idx) => (
                  <li key={idx}>{hint}</li>
                ))}
              </ul>

              {showSrsBar && kanjiSrsMeta && (
                <div className="pt-2.5 border-t border-outline-variant/20 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-tertiary">
                      <Layers className="w-3.5 h-3.5" />
                      {t(
                        'Đạt viết mù — Chấm độ nhớ vào lịch SM-2 SRS:',
                        'Blind recall passed — Grade memory into SM-2 SRS:'
                      )}
                    </span>
                    {srsLoggedGrade?.forChar === char && (
                      <span className="font-mono text-tertiary font-semibold">
                        {t('✓ Đã lưu lịch SRS', '✓ SRS Logged')}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'again' as const, label: t('Quên 10p', 'Again') },
                        { id: 'hard' as const, label: t('Khó', 'Hard') },
                        { id: 'good' as const, label: t('Tốt', 'Good') },
                        { id: 'easy' as const, label: t('Dễ', 'Easy') },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          gradeOrAddKanjiSrs(
                            {
                              char,
                              reading: kanjiSrsMeta.reading,
                              meaning: kanjiSrsMeta.meaning,
                              jlpt: kanjiSrsMeta.jlpt,
                              lesson: kanjiSrsMeta.lesson,
                              context: kanjiSrsMeta.context,
                            },
                            g.id
                          );
                          setSrsLoggedGrade({ forChar: char, grade: g.id });
                        }}
                        className={`py-1.5 px-2 rounded-xs text-[11px] font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                          srsLoggedGrade?.forChar === char && srsLoggedGrade.grade === g.id
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-lowest border-on-surface/15 text-on-surface hover:border-primary/45'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="text-[10px] font-mono text-outline flex items-center justify-between pt-1 border-t border-outline-variant/10">
        <span>KanjiVG Vector Paths · CC BY-SA 3.0</span>
        <span>
          {t(
            'Vẽ trực tiếp bằng chuột, bàn di hoặc bút cảm ứng',
            'Draw directly with mouse, trackpad, or stylus'
          )}
        </span>
      </div>
    </div>
  );
}
