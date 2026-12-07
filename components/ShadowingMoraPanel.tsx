'use client';

import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Gauge,
  Play,
  Repeat,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { KaiwaTurn } from '@/lib/pitch-accent';
import { MoraAcousticAnalysis } from '@/lib/mora-analyzer';

interface ShadowingMoraPanelProps {
  targetJapanese: string;
  turns?: KaiwaTurn[];
  audioUrl?: string;
  customRate?: number;
  playbackUrl: string | null;
  acoustic: MoraAcousticAnalysis | null;
  onPlayModel: () => void;
  onPlayUserTake: () => void;
  showLoopControls?: boolean;
}

export function ShadowingMoraPanel({
  targetJapanese,
  turns,
  audioUrl,
  customRate,
  playbackUrl,
  acoustic,
  onPlayModel,
  onPlayUserTake,
  showLoopControls = true,
}: ShadowingMoraPanelProps) {
  const {
    abLoopActive,
    setAbLoopActive,
    shadowingGapMs,
    setShadowingGapMs,
    abCompareActive,
    playAbComparison,
    stopSpeaking,
    t,
  } = useKoto();

  const renderVerdict = (verdict: MoraAcousticAnalysis['pacingVerdict']) => {
    if (verdict === 'steady') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-tertiary-fixed/40 text-tertiary border border-tertiary/25 text-[11px] font-mono font-semibold">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>{t('Nhịp ổn định', 'Steady Pacing')}</span>
        </span>
      );
    }
    if (verdict === 'too-fast') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-secondary-fixed/50 text-secondary border border-secondary/25 text-[11px] font-mono font-semibold">
          <Gauge className="w-3 h-3 shrink-0" />
          <span>{t('Hơi nhanh', 'Slightly Fast')}</span>
        </span>
      );
    }
    if (verdict === 'too-slow') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-secondary-fixed/50 text-secondary border border-secondary/25 text-[11px] font-mono font-semibold">
          <Timer className="w-3 h-3 shrink-0" />
          <span>{t('Hơi chậm', 'Slightly Slow')}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-error-container/40 text-on-error-container border border-error/25 text-[11px] font-mono font-semibold">
        <AlertTriangle className="w-3 h-3 shrink-0" />
        <span>{t('Ngắn / Nhỏ tiếng', 'Short / Quiet')}</span>
      </span>
    );
  };

  if (!showLoopControls && !playbackUrl && !acoustic) {
    return null;
  }

  return (
    <div className="space-y-3">
      {/* A-B Loop & Shadowing Gap Controls */}
      {showLoopControls && (
        <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant/20 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setAbLoopActive(!abLoopActive)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-semibold border cursor-pointer transition-colors ${
              abLoopActive
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-lowest text-on-surface-variant border-on-surface/10 hover:border-primary/40'
            }`}
          >
            <Repeat className="w-3.5 h-3.5 shrink-0" />
            <span>{abLoopActive ? t('Đang lặp A-B', 'A-B Loop On') : t('Lặp A-B', 'Loop A-B')}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono text-outline flex items-center gap-1">
              <Timer className="w-3 h-3 shrink-0" />
              <span>{t('Nghỉ nhại:', 'Gap:')}</span>
            </span>
            <div className="inline-flex rounded-sm border border-on-surface/10 bg-surface-container-lowest p-0.5">
              {([0, 1500, 2500] as const).map((gap) => (
                <button
                  key={gap}
                  type="button"
                  onClick={() => setShadowingGapMs(gap)}
                  className={`px-2 py-0.5 rounded-xs text-[11px] font-mono font-semibold tabular-nums cursor-pointer ${
                    shadowingGapMs === gap
                      ? 'bg-secondary text-on-secondary'
                      : 'text-outline hover:text-on-surface'
                  }`}
                >
                  {gap === 0 ? '0s' : `${(gap / 1000).toFixed(1)}s`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* A -> B Sequential Comparison & Playback */}
      {playbackUrl && (
        <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-outline font-bold">
              {t('Đối chiếu âm thanh A ↔ B', 'A ↔ B Audio Comparison')}
            </span>
            <button
              type="button"
              onClick={() =>
                abCompareActive
                  ? stopSpeaking()
                  : playAbComparison({
                      text: targetJapanese,
                      turns,
                      audioUrl,
                      userRecordingUrl: playbackUrl,
                      customRate,
                    })
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer transition-colors ${
                abCompareActive
                  ? 'bg-error text-on-error'
                  : 'bg-secondary text-on-secondary hover:opacity-95'
              }`}
            >
              {abCompareActive ? (
                <>
                  <Square className="w-3 h-3 fill-current shrink-0" />
                  <span>{t('Dừng đối chiếu', 'Stop A → B')}</span>
                </>
              ) : (
                <>
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {t('Đối chiếu A → B (Mẫu ↔ Giọng bạn)', 'Compare A → B (Native ↔ Mine)')}
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPlayModel}
              className="px-3 py-2 rounded-md bg-surface-container-lowest border border-on-surface/10 text-xs font-semibold text-secondary hover:border-primary/40 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Giọng mẫu (A)', 'Native Model (A)')}</span>
            </button>
            <button
              type="button"
              onClick={onPlayUserTake}
              className="px-3 py-2 rounded-md bg-primary-fixed/30 border border-primary/30 text-xs font-semibold text-primary hover:bg-primary-fixed/50 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>{t('Giọng của tôi (B)', 'My Recording (B)')}</span>
            </button>
          </div>

          <audio controls src={playbackUrl} className="w-full h-8" />
        </div>
      )}

      {/* Offline Web Audio Mora Pacing & Energy Envelope */}
      {acoustic && (
        <div className="p-3.5 rounded-md bg-surface-container-lowest border border-on-surface/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface">
              <Activity className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{t('Nhịp Mora & Biên độ âm thanh', 'Mora Pacing & Voiced Envelope')}</span>
            </div>
            {renderVerdict(acoustic.pacingVerdict)}
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
            <div className="p-2 rounded-sm bg-surface-container-low border border-outline-variant/15">
              <div className="text-[10px] text-outline">
                {t(`Thời lượng (~${acoustic.moraCount} mora)`, `Duration (~${acoustic.moraCount}m)`)}
              </div>
              <div className="font-bold text-on-surface mt-0.5">
                {acoustic.voicedDurationSec}s{' '}
                <span className="font-normal text-outline">/ {acoustic.expectedDurationSec}s</span>
              </div>
            </div>
            <div className="p-2 rounded-sm bg-surface-container-low border border-outline-variant/15">
              <div className="text-[10px] text-outline">{t('Tốc độ thực tế', 'Cadence')}</div>
              <div className="font-bold text-on-surface mt-0.5">
                {acoustic.measuredMorasPerSec}{' '}
                <span className="font-normal text-outline">mora/s</span>
              </div>
            </div>
            <div className="p-2 rounded-sm bg-surface-container-low border border-outline-variant/15">
              <div className="text-[10px] text-outline">{t('Điểm nhịp Mora', 'Mora Rhythm')}</div>
              <div className="font-bold text-primary mt-0.5">
                {acoustic.moraRhythmScore}%{' '}
                <span className="font-normal text-outline">({acoustic.pacingRatio}×)</span>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-outline tabular-nums">
              <span>{t('Biên độ giọng nói qua từng đoạn', 'Voiced Energy Envelope')}</span>
              <span>
                {t(
                  `Chuẩn mục tiêu: ${acoustic.targetMorasPerSec} mora/s`,
                  `Target: ${acoustic.targetMorasPerSec} moras/s`
                )}
              </span>
            </div>
            <div className="h-9 px-2 py-1.5 rounded-sm bg-surface-container-low border border-outline-variant/15 flex items-end gap-1">
              {acoustic.energyEnvelope.map((amp, idx) => (
                <div
                  key={idx}
                  className="flex-1 rounded-xs bg-primary/75 transition-all"
                  style={{ height: `${Math.max(12, amp)}%` }}
                  title={`${amp}%`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
