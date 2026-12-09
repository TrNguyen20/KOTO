'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Play,
  Square,
  Volume2,
  Mic,
  CheckCircle2,
  Circle,
  XCircle,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  Repeat,
  Timer,
  HardDriveDownload,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { LISTENING_SEGMENTS } from '@/lib/koto-data';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { PitchContourSvg } from '@/components/PitchContourSvg';
import { buildListeningPitchPhrases, parseKaiwaDialogue } from '@/lib/pitch-accent';
import { useAudioShadowing } from '@/hooks/use-audio-shadowing';
import { GuidedNextStepBar } from '@/components/GuidedNextStepBar';
import { ShadowingMoraPanel } from '@/components/ShadowingMoraPanel';
import {
  countLessonCachedAudioClips,
  prewarmLessonAudio,
} from '@/lib/audio-cache';
import { localizePos } from '@/lib/koto-i18n';
import { stripOptionEnglishGloss } from '@/lib/minna/jlpt-standards';

type ListeningSource = 'minna' | 'flagship';
type ListeningMode = 'listen' | 'shadowing' | 'dictation' | 'syntax';

export function ListeningLabView() {
  const {
    activeLessonNumber,
    speakJapanese,
    speakDialogue,
    stopSpeaking,
    speakingText,
    activeDialogueTurn,
    preferredVoice,
    abLoopActive,
    setAbLoopActive,
    shadowingGapMs,
    setShadowingGapMs,
    showToast,
    lessonStats,
    toggleCoreItemCompleted,
    recordLessonSkillProgress,
    recordSkillMistake,
    uiLocale,
    t,
  } = useKoto();
  const isVi = uiLocale === 'vi';
  const { meta, pack, loading } = useMinnaLesson(activeLessonNumber);

  const [source, setSource] = useState<ListeningSource>('minna');
  const [mode, setMode] = useState<ListeningMode>('listen');
  const [segmentIdx, setSegmentIdx] = useState(0);
  const [selectedTokenIdx, setSelectedTokenIdx] = useState(0);
  const [showEn, setShowEn] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [compChoice, setCompChoice] = useState<string | null>(null);
  const [compChoiceBySeg, setCompChoiceBySeg] = useState<Record<string, string>>({});
  const [dictationInput, setDictationInput] = useState('');
  const [dictationChecked, setDictationChecked] = useState<boolean | null>(null);
  const [audioCacheCounts, setAudioCacheCounts] = useState<{ cached: number; total: number }>({
    cached: 0,
    total: 0,
  });
  const [audioPrewarmBusy, setAudioPrewarmBusy] = useState(false);
  const [prewarmProgress, setPrewarmProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const prewarmAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (source !== 'minna' || !pack) return;
    let cancelled = false;
    void countLessonCachedAudioClips(pack, preferredVoice).then((res) => {
      if (!cancelled) {
        setAudioCacheCounts(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [source, pack, preferredVoice]);

  useEffect(() => {
    return () => {
      prewarmAbortRef.current?.abort();
    };
  }, []);

  const savedListeningAnswers = lessonStats[String(activeLessonNumber)]?.listeningAnswers ?? {};
  const completedListeningIds = useMemo(
    () => new Set(lessonStats[String(activeLessonNumber)]?.listeningCompletedIds ?? []),
    [lessonStats, activeLessonNumber]
  );
  const minnaSegments = pack?.listening ?? [];
  const safeMinnaIdx = Math.min(segmentIdx, Math.max(0, minnaSegments.length - 1));
  const minnaSegment = minnaSegments[safeMinnaIdx] ?? null;

  const flagshipIdx = Math.min(segmentIdx, LISTENING_SEGMENTS.length - 1);
  const flagshipSegment = LISTENING_SEGMENTS[flagshipIdx];

  const activePlain =
    source === 'minna' && minnaSegment ? minnaSegment.plain : flagshipSegment.plain;
  const activeSpeaker =
    source === 'minna' && minnaSegment ? minnaSegment.speaker : t('Hành khách A', 'Commuter A');
  const activeAudioUrl =
    source === 'minna' && minnaSegment ? minnaSegment.audioUrl : undefined;
  const activeTokens =
    source === 'minna' && minnaSegment ? minnaSegment.tokens : flagshipSegment.tokens;
  const activeToken =
    activeTokens[Math.min(selectedTokenIdx, Math.max(0, activeTokens.length - 1))] ??
    activeTokens[0];

  const kaiwaTurns = useMemo(
    () => parseKaiwaDialogue(activePlain, activeSpeaker),
    [activePlain, activeSpeaker]
  );

  const moras = useMemo(
    () =>
      source === 'minna' && minnaSegment
        ? minnaSegment.pitchMoras
        : ['ま・い・あ・さ', 'しん・じゅ・く・え・き・で'],
    [source, minnaSegment]
  );

  const pitchPhrases = useMemo(
    () => buildListeningPitchPhrases(moras, activePlain),
    [moras, activePlain]
  );

  const shadowing = useAudioShadowing({
    targetJapanese: activePlain,
    pitchMoras: moras,
    speechRate: speed,
    jlptLevel: meta.jlpt,
    lessonNumber: source === 'minna' ? meta.lessonNumber : undefined,
    uiLocale,
  });

  const handlePlaySegment = () => {
    if (activeAudioUrl) {
      speakJapanese(activePlain, speed, activeAudioUrl);
    } else if (kaiwaTurns.length > 1) {
      speakDialogue(kaiwaTurns, speed);
    } else {
      speakJapanese(activePlain, speed);
    }
  };

  const handlePrewarmAudio = async () => {
    if (!pack || audioPrewarmBusy) return;
    prewarmAbortRef.current?.abort();
    const controller = new AbortController();
    prewarmAbortRef.current = controller;
    setAudioPrewarmBusy(true);
    setPrewarmProgress({ done: 0, total: Math.max(1, audioCacheCounts.total) });

    try {
      const res = await prewarmLessonAudio(pack, preferredVoice, {
        signal: controller.signal,
        onProgress: (done, total, cachedCount) => {
          setPrewarmProgress({ done, total });
          setAudioCacheCounts({ cached: cachedCount, total });
        },
      });
      setAudioCacheCounts({ cached: res.cachedCount, total: res.total });
      if (res.usedWebSpeechOffline) {
        showToast(
          t(
            `Chưa bật Gemini Key — Bài ${activeLessonNumber} dùng Web Speech ja-JP tức thì (đã có ${res.cachedCount}/${res.total} clip trong đệm).`,
            `No Gemini key active — Lesson ${activeLessonNumber} uses instant ja-JP Web Speech (${res.cachedCount}/${res.total} vaulted).`
          )
        );
      } else {
        showToast(
          t(
            `Đã tải sẵn ${res.cachedCount}/${res.total} clip âm thanh Bài ${activeLessonNumber} vào Kho đệm Audio.`,
            `Pre-warmed ${res.cachedCount}/${res.total} audio clips for Lesson ${activeLessonNumber} in IndexedDB.`
          )
        );
      }
    } finally {
      setAudioPrewarmBusy(false);
      setPrewarmProgress(null);
    }
  };

  const checkDictation = () => {
    const cleanInput = dictationInput.replace(/[。、\s—]/g, '');
    const cleanTarget = activePlain.replace(/[。、\s—]/g, '');
    const match =
      cleanInput === cleanTarget ||
      (cleanInput.length >= 6 && cleanTarget.includes(cleanInput));
    setDictationChecked(match);
    if (!match) {
      recordSkillMistake({
        key: `listening-dict-${source}-${activeLessonNumber}-${segmentIdx}`,
        front: activePlain,
        reading:
          source === 'minna' && minnaSegment
            ? minnaSegment.romaji
            : flagshipSegment.romaji,
        meaning:
          source === 'minna' && minnaSegment
            ? isVi
              ? minnaSegment.vi
              : minnaSegment.en
            : isVi
              ? flagshipSegment.vi || flagshipSegment.en
              : flagshipSegment.en,
        lesson: source === 'minna' ? activeLessonNumber : 1,
        jlpt: source === 'minna' ? meta.jlpt : 'N5',
        kind: 'vocab',
        context: t('Chép chính tả nghe hiểu', 'Blind Listening Dictation'),
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Source/Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '聴解・シャドーイング · Nghe phân vai & Thu âm chấm phát âm',
              '聴解・シャドーイングラボ · Acoustic Immersion (MP3 + ja-JP Speech)'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Phòng Nghe & Nhại Âm (Shadowing)', 'Listening & Shadowing Lab')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            <button
              type="button"
              onClick={() => {
                setSource('minna');
                setSegmentIdx(0);
                setSelectedTokenIdx(0);
                setCompChoice(null);
                setDictationChecked(null);
                shadowing.resetTake();
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                source === 'minna'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'text-on-surface-variant border-transparent'
              }`}
            >
              {t('Bài học (L01–102)', 'Curriculum (L01–102)')}
            </button>
            <button
              type="button"
              onClick={() => {
                setSource('flagship');
                setSegmentIdx(1);
                setSelectedTokenIdx(0);
                setCompChoice(null);
                setDictationChecked(null);
                shadowing.resetTake();
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                source === 'flagship'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'text-on-surface-variant border-transparent'
              }`}
            >
              {t('Mẫu chuẩn: Ga Shinjuku', 'Flagship: Shinjuku')}
            </button>
          </div>

          <div className="flex flex-wrap gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            {[
              { id: 'listen' as const, label: t('Nghe hiểu', 'Listen First') },
              { id: 'shadowing' as const, label: t('Nhại âm', 'Shadowing') },
              { id: 'dictation' as const, label: t('Chép chính tả', 'Dictation') },
              { id: 'syntax' as const, label: t('Tách từ', 'Tokens') },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border ${
                  mode === m.id
                    ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border-transparent'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {source === 'minna' && (
        <LessonSwitcherBar showSkillLinks showCompleteToggle={false} />
      )}

      {source === 'minna' && meta.status === 'coming-soon' ? (
        <div className="bg-surface-container-lowest rounded-lg border border-secondary/30 p-8 text-center space-y-2">
          <div className="text-xs font-mono uppercase text-secondary font-bold">
            {t('Âm thanh N5–N1 · 102 Bài', 'KOTO N5–N1 Audio · 102 Lessons')}
          </div>
          <p className="text-sm text-on-surface-variant">
            {t(
              `Toàn bộ 102 bài học (N5 B01–25, N4 B26–50, N3 B51–74, N2 B75–90 & N1 B91–102) hiện đã có đầy đủ hội thoại nghe hiểu và âm vị cao độ.`,
              `All 102 lessons (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102) are live with listening dialogues and pitch moras.`
            )}
          </p>
        </div>
      ) : source === 'minna' && loading ? (
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-12 flex items-center justify-center gap-2 text-sm text-outline">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>
            {t(
              `Đang tải đoạn hội thoại Bài ${activeLessonNumber}...`,
              `Loading Lesson ${activeLessonNumber} audio segments...`
            )}
          </span>
        </div>
      ) : (
        <>
          {/* Acoustic Immersion Player Hero */}
          <section className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-4 relative h-48 rounded-lg overflow-hidden bg-surface-container border border-outline-variant/20">
                <Image
                  src="/images/shinjuku_morning_commute.jpg"
                  alt="Shinjuku morning commuter platform"
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-on-surface/75 via-on-surface/20 to-transparent flex flex-col justify-end p-4 text-on-primary">
                  <span className="text-[10px] font-mono uppercase tracking-widest opacity-85">
                    {source === 'minna'
                      ? `Minna ${t('Bài', 'Lesson')} ${String(meta.lessonNumber).padStart(2, '0')} · ${meta.jlpt}`
                      : t('Bài nghe mẫu · JLPT N5', 'Track 04 · JLPT N5 Audio')}
                  </span>
                  <div className="font-serif text-lg font-bold">
                    {source === 'minna' && minnaSegment
                      ? isVi
                        ? minnaSegment.titleVi || minnaSegment.title
                        : minnaSegment.title
                      : t('朝の通勤 · Đi làm sáng ở Shinjuku', '朝の通勤 · Shinjuku Morning Commute')}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {source === 'minna'
                      ? minnaSegments.map((seg, i) => (
                          <button
                            key={seg.id}
                            type="button"
                            onClick={() => {
                              setSegmentIdx(i);
                              setSelectedTokenIdx(0);
                              setCompChoice(null);
                              setDictationChecked(null);
                              shadowing.resetTake();
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer tabular-nums ${
                              safeMinnaIdx === i
                                ? 'bg-primary text-on-primary'
                                : completedListeningIds.has(seg.id)
                                  ? 'bg-tertiary-fixed/25 text-tertiary border border-tertiary/30'
                                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                            }`}
                          >
                            {completedListeningIds.has(seg.id) && (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            )}
                            <span>{t(`Đoạn ${i + 1}`, `Clip ${i + 1}`)} · {seg.speaker}</span>
                          </button>
                        ))
                      : LISTENING_SEGMENTS.map((seg, i) => (
                          <button
                            key={seg.id}
                            type="button"
                            onClick={() => {
                              setSegmentIdx(i);
                              setSelectedTokenIdx(0);
                              setDictationChecked(null);
                              shadowing.resetTake();
                            }}
                            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer tabular-nums ${
                              flagshipIdx === i
                                ? 'bg-primary text-on-primary'
                                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                            }`}
                          >
                            {t(`Đoạn ${i + 1}`, `Seg ${i + 1}`)} · {seg.timeRange}
                          </button>
                        ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {[0.75, 1.0, 1.2].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setSpeed(r)}
                        className={`px-2 py-1 rounded-xs text-[11px] font-mono font-semibold cursor-pointer tabular-nums ${
                          speed === r
                            ? 'bg-secondary text-on-secondary'
                            : 'bg-surface-container-low text-outline'
                        }`}
                      >
                        {r}×
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAbLoopActive(!abLoopActive)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xs text-[11px] font-mono font-semibold cursor-pointer border ${
                        abLoopActive
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-on-surface-variant border-transparent'
                      }`}
                    >
                      <Repeat className="w-3 h-3 shrink-0" />
                      <span>{t('Lặp A-B', 'Loop A-B')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setShadowingGapMs(
                          shadowingGapMs === 0 ? 1500 : shadowingGapMs === 1500 ? 2500 : 0
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xs text-[11px] font-mono font-semibold cursor-pointer tabular-nums border ${
                        shadowingGapMs > 0
                          ? 'bg-secondary-fixed/60 text-secondary border-secondary/30'
                          : 'bg-surface-container-low text-outline border-transparent'
                      }`}
                      title={t('Khoảng nghỉ sau mỗi câu để nhại theo', 'Shadowing pause after each line')}
                    >
                      <Timer className="w-3 h-3 shrink-0" />
                      <span>
                        {shadowingGapMs === 0
                          ? t('Nghỉ: 0s', 'Gap: 0s')
                          : t(`Nghỉ: ${(shadowingGapMs / 1000).toFixed(1)}s`, `Gap: ${(shadowingGapMs / 1000).toFixed(1)}s`)}
                      </span>
                    </button>
                    {source === 'minna' && pack && (
                      <button
                        type="button"
                        onClick={() => void handlePrewarmAudio()}
                        disabled={audioPrewarmBusy}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-surface-container-low border border-on-surface/10 hover:border-primary/40 text-[11px] font-mono font-semibold text-on-surface cursor-pointer tabular-nums disabled:opacity-60"
                      >
                        {audioPrewarmBusy ? (
                          <Loader2 className="w-3 h-3 animate-spin text-primary shrink-0" />
                        ) : (
                          <HardDriveDownload className="w-3 h-3 text-secondary shrink-0" />
                        )}
                        <span>
                          {prewarmProgress
                            ? `${prewarmProgress.done}/${prewarmProgress.total}`
                            : t(
                                `Tải sẵn Audio (${audioCacheCounts.cached}/${audioCacheCounts.total})`,
                                `Preload Audio (${audioCacheCounts.cached}/${audioCacheCounts.total})`
                              )}
                        </span>
                      </button>
                    )}
                    {source === 'minna' && minnaSegment && (
                      <button
                        type="button"
                        onClick={() =>
                          toggleCoreItemCompleted(
                            activeLessonNumber,
                            'listening',
                            minnaSegment.id
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xs text-[11px] font-semibold cursor-pointer border whitespace-nowrap ${
                          completedListeningIds.has(minnaSegment.id)
                            ? 'bg-tertiary-fixed/40 text-tertiary border-tertiary/40'
                            : 'bg-surface-container-low text-on-surface border-on-surface/15 hover:border-primary/40'
                        }`}
                      >
                        {completedListeningIds.has(minnaSegment.id) ? (
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                        ) : (
                          <Circle className="w-3 h-3 shrink-0" />
                        )}
                        <span>
                          {completedListeningIds.has(minnaSegment.id)
                            ? t('Đã nghe xong', 'Listened')
                            : t('Đánh dấu đã nghe', 'Mark Done')}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowEn((v) => !v)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-surface-container-low text-[11px] font-medium text-on-surface-variant cursor-pointer"
                    >
                      {showEn ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{t('Bản dịch', 'Translation')}</span>
                    </button>
                  </div>
                </div>

                {/* Playback & Multi-Turn Kaiwa Transcript */}
                <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={speakingText ? stopSpeaking : handlePlaySegment}
                      className={`w-11 h-11 rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                        speakingText
                          ? 'bg-error text-on-error'
                          : 'bg-primary text-on-primary hover:bg-primary-container'
                      }`}
                      aria-label={
                        speakingText
                          ? t('Dừng phát', 'Stop segment audio')
                          : t('Phát đoạn nghe', 'Play segment audio')
                      }
                    >
                      {speakingText ? (
                        <Square className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono text-outline tabular-nums">
                        <span>
                          {source === 'minna'
                            ? t(
                                `Đoạn ${safeMinnaIdx + 1} / ${minnaSegments.length}`,
                                `Clip ${safeMinnaIdx + 1} of ${minnaSegments.length}`
                              )
                            : t(`Đoạn đang phát ${flagshipIdx + 1}`, `Active Segment ${flagshipIdx + 1}`)}
                          {kaiwaTurns.length > 1
                            ? t(
                                ` · ${kaiwaTurns.length} lượt thoại`,
                                ` · ${kaiwaTurns.length} Kaiwa Turns`
                              )
                            : ''}
                          {abLoopActive ? t(' · Lặp A-B', ' · A-B Loop') : ''}
                        </span>
                        <span>
                          {activeAudioUrl
                            ? 'MP3 Audio'
                            : kaiwaTurns.length > 1
                              ? t('2 giọng ja-JP', 'Dual-Voice ja-JP')
                              : 'Web Speech ja-JP'}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{
                            width:
                              source === 'minna'
                                ? `${((safeMinnaIdx + 1) / Math.max(1, minnaSegments.length)) * 100}%`
                                : `${flagshipSegment.progressPct}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {kaiwaTurns.length > 1 ? (
                    <div className="space-y-2 pt-1">
                      {kaiwaTurns.map((turn) => {
                        const isSpeakingThis =
                          Boolean(speakingText) && activeDialogueTurn === turn.index;
                        return (
                          <div
                            key={turn.index}
                            className={`p-3 rounded-md border flex items-start justify-between gap-3 transition-colors ${
                              isSpeakingThis
                                ? 'bg-primary-fixed/25 border-primary/40'
                                : 'bg-surface-container-lowest border-outline-variant/15'
                            }`}
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-outline flex items-center gap-2">
                                <span
                                  className={
                                    turn.role === 'A' ? 'text-primary' : 'text-secondary'
                                  }
                                >
                                  {turn.speaker} ({turn.role})
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {t('Cao độ', 'Pitch')} {turn.pitch}×
                                </span>
                              </div>
                              <div className="font-serif text-lg font-bold text-on-surface leading-relaxed">
                                {turn.text}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakDialogue([turn], speed)}
                              className="p-2 rounded-md bg-surface-container-low text-secondary hover:text-primary shrink-0 cursor-pointer"
                              aria-label={t(`Nghe lượt ${turn.speaker}`, `Play ${turn.speaker} line`)}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="pt-1">
                      <div className="font-serif text-xl sm:text-2xl font-bold text-on-surface">
                        {activePlain}
                      </div>
                    </div>
                  )}

                  <div className="text-xs font-mono text-outline romaji-sub">
                    {source === 'minna' && minnaSegment
                      ? minnaSegment.romaji
                      : flagshipSegment.romaji}
                  </div>
                  {showEn && (
                    <div className="text-xs text-on-surface-variant">
                      {source === 'minna' && minnaSegment
                        ? isVi
                          ? minnaSegment.vi
                          : minnaSegment.en
                        : isVi
                          ? flagshipSegment.vi || flagshipSegment.en
                          : flagshipSegment.en}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Mode Specific Workspace */}
          {mode === 'dictation' ? (
            <section className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 max-w-3xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-primary">
                  <Headphones className="w-4 h-4" />
                  <span>{t('NGHE CHÉP CHÍNH TẢ', 'BLIND DICTATION VERIFICATION')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => speakJapanese(activePlain, speed, activeAudioUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t('Nghe lại đoạn', 'Replay Track')}</span>
                </button>
              </div>
              <p className="text-xs text-on-surface-variant">
                {t(
                  'Gõ lại câu tiếng Nhật bạn vừa nghe (bằng kana hoặc kanji):',
                  'Type the Japanese sentence you heard (kana or kanji):'
                )}
              </p>
              <input
                type="text"
                value={dictationInput}
                onChange={(e) => {
                  setDictationInput(e.target.value);
                  setDictationChecked(null);
                }}
                placeholder={`${t('Ví dụ:', 'e.g.')} ${activePlain}`}
                className="w-full px-4 py-3 rounded-md bg-surface-container-low border border-outline-variant/30 font-serif text-base outline-none focus:border-primary"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={checkDictation}
                  className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                >
                  {t('Kiểm tra chính tả', 'Verify Transcription')}
                </button>
                <button
                  type="button"
                  onClick={() => setDictationInput(activePlain)}
                  className="px-3 py-2 rounded-md bg-surface-container-low text-xs font-medium text-on-surface-variant cursor-pointer"
                >
                  {t('Điền đáp án mẫu', 'Fill Reference')}
                </button>
              </div>
              {dictationChecked !== null && (
                <div
                  className={`p-3 rounded-md text-xs flex items-center gap-2 ${
                    dictationChecked
                      ? 'bg-tertiary-fixed/40 text-tertiary font-semibold'
                      : 'bg-error-container/40 text-on-error-container'
                  }`}
                >
                  {dictationChecked ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {dictationChecked
                      ? t(`Chính xác hoàn toàn: ${activePlain}`, `Exact transcription match: ${activePlain}`)
                      : t(`Câu chuẩn là: ${activePlain}`, `Target reference: ${activePlain}`)}
                  </span>
                </div>
              )}
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Tokenization + Comprehension */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-bold text-on-surface">
                      {t('Tách từ & Từ loại trong câu', 'Interactive Morphological Tokenization')}
                    </h2>
                    <span className="text-[11px] text-outline">
                      {t('Nhấn vào từng từ để xem nghĩa', 'Click any token to inspect')}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeTokens.map((tok, idx) => {
                      const selected = idx === selectedTokenIdx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedTokenIdx(idx)}
                          className={`px-3 py-2 rounded-md border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-primary text-on-primary border-primary'
                              : tok.particle
                                ? 'bg-secondary-fixed/40 border-secondary/30 text-on-surface hover:border-primary/40'
                                : 'bg-surface-container-low border-outline-variant/20 text-on-surface hover:border-primary/40'
                          }`}
                        >
                          <div className="font-serif text-base font-bold">{tok.surface}</div>
                          <div
                            className={`text-[10px] ${
                              selected ? 'text-on-primary/80' : 'text-outline'
                            }`}
                          >
                            {localizePos(tok.pos, uiLocale)}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeToken && (
                    <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-serif text-xl font-bold text-primary">
                            {activeToken.surface}
                          </span>
                          <span className="text-xs font-mono text-outline">
                            [{activeToken.reading}]
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-outline-variant/20 text-secondary">
                            {localizePos(activeToken.pos, uiLocale)}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant mt-1">
                          {isVi ? activeToken.glossVi || activeToken.gloss : activeToken.gloss}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(activeToken.surface)}
                        className="p-2 rounded-md bg-surface-container-lowest text-secondary hover:text-primary cursor-pointer"
                        aria-label={t('Nghe phát âm từ', 'Speak token')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Blind Comprehension Check */}
                <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-3">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-secondary font-bold">
                    {t('Kiểm tra nghe hiểu', 'Blind Comprehension Check')}
                  </span>
                  {source === 'minna' && minnaSegment ? (
                    <>
                      <h3 className="font-serif text-base font-bold text-on-surface">
                        {isVi
                          ? minnaSegment.comprehension.questionVi ||
                            minnaSegment.comprehension.question
                          : minnaSegment.comprehension.question}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {minnaSegment.comprehension.options.map((opt) => {
                          const currentPick =
                            compChoiceBySeg[minnaSegment.id] ??
                            savedListeningAnswers[minnaSegment.id] ??
                            null;
                          const picked = currentPick === opt.id;
                          const right = opt.id === minnaSegment.comprehension.correctId;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setCompChoiceBySeg((prev) => ({
                                  ...prev,
                                  [minnaSegment.id]: opt.id,
                                }));
                                const listeningCorrectKeys: Record<string, string> = {};
                                for (const seg of minnaSegments) {
                                  listeningCorrectKeys[seg.id] = seg.comprehension.correctId;
                                }
                                recordLessonSkillProgress(activeLessonNumber, {
                                  listeningAnswers: { [minnaSegment.id]: opt.id },
                                  listeningCorrectKeys,
                                  listeningTotal: minnaSegments.length,
                                });
                                if (opt.id !== minnaSegment.comprehension.correctId) {
                                  const correctOpt = minnaSegment.comprehension.options.find(
                                    (o) => o.id === minnaSegment.comprehension.correctId
                                  );
                                  recordSkillMistake({
                                    key: `listening-comp-${activeLessonNumber}-${minnaSegment.id}`,
                                    front: minnaSegment.plain,
                                    reading: isVi
                                      ? correctOpt?.labelVi ??
                                        stripOptionEnglishGloss(correctOpt?.label ?? minnaSegment.romaji)
                                      : correctOpt?.label ?? minnaSegment.romaji,
                                    meaning: isVi ? minnaSegment.vi : minnaSegment.en,
                                    lesson: activeLessonNumber,
                                    jlpt: meta.jlpt,
                                    kind: 'vocab',
                                    context: isVi
                                      ? minnaSegment.comprehension.questionVi ||
                                        minnaSegment.comprehension.question
                                      : minnaSegment.comprehension.question,
                                  });
                                }
                              }}
                              className={`p-3 rounded-md border text-left text-xs font-semibold cursor-pointer ${
                                picked
                                  ? right
                                    ? 'bg-tertiary-fixed/45 border-tertiary text-tertiary'
                                    : 'bg-error-container/50 border-error text-on-error-container'
                                  : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/40'
                              }`}
                            >
                              {isVi
                                ? opt.labelVi ?? stripOptionEnglishGloss(opt.label)
                                : opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <>
                      <h3 className="font-serif text-base font-bold text-on-surface">
                        {t(
                          'Mỗi sáng hành khách đổi sang tuyến Yamanote ở ga nào?',
                          'Where does the commuter transfer to the Yamanote Line every morning?'
                        )}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          { id: 'tokyo', label: t('東京駅 (Ga Tokyo)', '東京駅 (Tokyo Station)') },
                          { id: 'shinjuku', label: t('新宿駅 (Ga Shinjuku)', '新宿駅 (Shinjuku Station)') },
                          { id: 'shibuya', label: t('渋谷駅 (Ga Shibuya)', '渋谷駅 (Shibuya Station)') },
                          { id: 'ueno', label: t('上野駅 (Ga Ueno)', '上野駅 (Ueno Station)') },
                        ].map((opt) => {
                          const picked = compChoice === opt.id;
                          const right = opt.id === 'shinjuku';
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setCompChoice(opt.id)}
                              className={`p-3 rounded-md border text-left text-xs font-semibold cursor-pointer ${
                                picked
                                  ? right
                                    ? 'bg-tertiary-fixed/45 border-tertiary text-tertiary'
                                    : 'bg-error-container/50 border-error text-on-error-container'
                                  : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/40'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right 5 Cols: Dynamic Pitch Contour + Real MediaRecorder & Gemini Audio Critique */}
              <div className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-on-surface">
                      {t('Đồ thị Trọng âm & Nhại âm', 'Pitch Contour & Shadowing')}
                    </h3>
                    <p className="text-xs text-outline">
                      {t(
                        'Đường Pitch SVG tự động · Thu âm & Chấm AI Audio',
                        'Dynamic SVG mora contour · MediaRecorder + Gemini Audio'
                      )}
                    </p>
                  </div>
                  {shadowing.evaluation && (
                    <span className="text-xs font-mono text-tertiary font-bold tabular-nums shrink-0">
                      {shadowing.evaluation.overallScore}% {t('Tổng', 'Overall')}
                    </span>
                  )}
                </div>

                {/* Dynamic Pitch Contour Diagrams derived from pitchMoras */}
                <div className="space-y-3">
                  {pitchPhrases.map((item, idx) => (
                    <PitchContourSvg
                      key={`${item.phrase}-${idx}`}
                      nodes={item.nodes}
                      label={item.phrase}
                      caption={
                        idx === 0
                          ? t('Cụm trọng tâm', 'Focus Phrase')
                          : t(`Cụm ${idx + 1}`, `Phrase ${idx + 1}`)
                      }
                      compact
                    />
                  ))}
                </div>

                {/* Live Recording Waveform */}
                {shadowing.status === 'recording' && (
                  <div className="p-3 rounded-md bg-error-container/20 border border-error/25 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-error font-bold tabular-nums">
                      <span>{t('Đang thu âm từ micro...', 'Recording Microphone...')}</span>
                      <span>00:{String(shadowing.durationSec).padStart(2, '0')} / 00:20</span>
                    </div>
                    <div className="flex items-end justify-between gap-1 h-8">
                      {shadowing.levels.map((lvl, idx) => (
                        <div
                          key={idx}
                          className="flex-1 bg-error rounded-xs transition-all"
                          style={{ height: `${Math.max(15, lvl)}%` }}
                        />
                      ))}
                    </div>
                    {shadowing.liveTranscript && (
                      <div className="text-xs font-serif text-on-surface">
                        {t('Nghe được:', 'Heard:')} {shadowing.liveTranscript}
                      </div>
                    )}
                  </div>
                )}

                {/* Record / Stop / Analyzing Action */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={shadowing.status === 'analyzing'}
                    onClick={
                      shadowing.status === 'recording'
                        ? shadowing.stopRecording
                        : shadowing.startRecording
                    }
                    className={`flex-1 py-3 px-4 rounded-md text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                      shadowing.status === 'recording'
                        ? 'bg-error text-on-error'
                        : 'bg-primary text-on-primary hover:bg-primary-container'
                    }`}
                  >
                    {shadowing.status === 'analyzing' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {t(
                            'AI Sensei đang phân tích giọng...',
                            'Analyzing Audio with AI Sensei...'
                          )}
                        </span>
                      </>
                    ) : shadowing.status === 'recording' ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>{t('Dừng & Chấm phát âm', 'Stop & Evaluate Pronunciation')}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        <span>{t('Thu âm nhại theo mẫu', 'Record Voice Shadowing')}</span>
                      </>
                    )}
                  </button>

                  {shadowing.playbackUrl && (
                    <button
                      type="button"
                      onClick={shadowing.resetTake}
                      className="p-3 rounded-md bg-surface-container-low border border-on-surface/10 text-outline hover:text-on-surface cursor-pointer"
                      title={t('Xóa bản thu', 'Clear recording')}
                      aria-label={t('Xóa bản thu', 'Clear recording')}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Side-by-side A->B Comparison + Offline Mora Pacing Analysis */}
                <ShadowingMoraPanel
                  targetJapanese={activePlain}
                  turns={kaiwaTurns}
                  audioUrl={activeAudioUrl}
                  customRate={speed}
                  playbackUrl={shadowing.playbackUrl}
                  acoustic={shadowing.acousticAnalysis}
                  onPlayModel={handlePlaySegment}
                  onPlayUserTake={shadowing.playUserTake}
                  showLoopControls={false}
                />

                {shadowing.errorMessage && (
                  <div className="p-3 rounded-md bg-secondary-fixed/35 border border-secondary/25 text-xs text-on-secondary-fixed flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{shadowing.errorMessage}</span>
                  </div>
                )}

                {/* Live Gemini Audio / Web Speech / Offline Mora Diagnostic Evaluation */}
                {shadowing.evaluation && (
                  <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-bold text-secondary">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {shadowing.evaluation.evaluationSource === 'gemini-audio'
                            ? t('Nhận xét Gemini Multimodal Audio', 'Gemini Multimodal Audio Critique')
                            : shadowing.evaluation.evaluationSource === 'web-speech-fallback'
                              ? t('Đối chiếu Web Speech + Nhịp Mora', 'Web Speech + Mora Timing Check')
                              : t('Phân tích nhịp Mora ngoại tuyến', 'Offline Mora Acoustic Analysis')}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-primary tabular-nums">
                        {shadowing.evaluation.overallScore}%
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                      <div className="p-2 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                        <div className="text-[10px] text-outline">{t('Nhịp Mora', 'Mora')}</div>
                        <div className="font-bold text-on-surface">
                          {shadowing.evaluation.moraAccuracyScore}%
                        </div>
                      </div>
                      <div className="p-2 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                        <div className="text-[10px] text-outline">{t('Trợ từ', 'Particles')}</div>
                        <div className="font-bold text-on-surface">
                          {shadowing.evaluation.particleAccuracy}%
                        </div>
                      </div>
                      <div className="p-2 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                        <div className="text-[10px] text-outline">{t('Ngữ điệu', 'Intonation')}</div>
                        <div className="font-bold text-on-surface">
                          {shadowing.evaluation.intonationScore}%
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase text-outline">
                        {t('Câu AI nghe được:', 'Heard Utterance:')}
                      </span>
                      <div className="font-serif text-sm font-bold text-on-surface mt-0.5">
                        {shadowing.evaluation.heardJapanese}
                      </div>
                    </div>

                    <div className="space-y-1 text-on-surface-variant leading-relaxed">
                      <p>
                        <strong className="text-on-surface">{t('Nhịp Mora:', 'Mora Rhythm:')}</strong>{' '}
                        {shadowing.evaluation.moraFeedback}
                      </p>
                      <p>
                        <strong className="text-on-surface">{t('Trợ từ:', 'Particles:')}</strong>{' '}
                        {shadowing.evaluation.particleFeedback}
                      </p>
                      <p>
                        <strong className="text-on-surface">{t('Cao độ & Ngữ điệu:', 'Pitch & Intonation:')}</strong>{' '}
                        {shadowing.evaluation.intonationTip}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-sm bg-tertiary-fixed/30 border border-tertiary/20 text-on-surface">
                      <strong>{t('Bước tiếp theo:', 'Next Step:')}</strong>{' '}
                      {shadowing.evaluation.modelTip}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          {source === 'minna' && (
            <GuidedNextStepBar currentRoute="listening-and-shadowing" />
          )}
        </>
      )}
    </div>
  );
}
