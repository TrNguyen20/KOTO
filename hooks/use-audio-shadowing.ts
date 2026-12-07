'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { JlptLevel } from '@/lib/koto-data';
import { UiLocale } from '@/lib/koto-i18n';
import { postSenseiApi } from '@/lib/sensei-client';
import {
  analyzeRecordedAudioMoraPacing,
  MoraAcousticAnalysis,
} from '@/lib/mora-analyzer';

export interface PronunciationEvaluation {
  overallScore: number;
  moraAccuracyScore: number;
  particleAccuracy: number;
  intonationScore: number;
  heardJapanese: string;
  moraFeedback: string;
  particleFeedback: string;
  intonationTip: string;
  modelTip: string;
  evaluationSource: 'gemini-audio' | 'web-speech-fallback' | 'local-mora-acoustic';
  acoustic?: MoraAcousticAnalysis | null;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function normalizeJapaneseForCompare(str: string): string {
  return str
    .replace(/[。、！？「」『』・\s—\-:：A-Za-z]/g, '')
    .trim();
}

function computeNormalizedSimilarity(a: string, b: string): number {
  const s1 = normalizeJapaneseForCompare(a);
  const s2 = normalizeJapaneseForCompare(b);
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 100;

  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const maxLen = Math.max(m, n);
  return Math.max(10, Math.round(((maxLen - dp[m][n]) / maxLen) * 100));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio blob'));
    reader.readAsDataURL(blob);
  });
}

export function useAudioShadowing(options: {
  targetJapanese: string;
  pitchMoras?: string[];
  speechRate?: number;
  jlptLevel?: JlptLevel;
  lessonNumber?: number;
  uiLocale?: UiLocale;
  onEvaluated?: (evalResult: PronunciationEvaluation) => void;
}) {
  const {
    targetJapanese,
    pitchMoras,
    speechRate = 1.0,
    jlptLevel = 'N5',
    lessonNumber,
    uiLocale = 'vi',
    onEvaluated,
  } = options;
  const onEvaluatedRef = useRef(onEvaluated);
  useEffect(() => {
    onEvaluatedRef.current = onEvaluated;
  }, [onEvaluated]);

  const [status, setStatus] = useState<'idle' | 'recording' | 'analyzing' | 'ready'>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState(0);
  const [levels, setLevels] = useState<number[]>([18, 24, 16, 28, 20, 26, 18, 22, 16, 24, 20, 18]);
  const [evaluation, setEvaluation] = useState<PronunciationEvaluation | null>(null);
  const [acousticAnalysis, setAcousticAnalysis] = useState<MoraAcousticAnalysis | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const speechRecRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterTimerRef = useRef<number | null>(null);
  const startMsRef = useRef(0);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackUrlRef = useRef<string | null>(null);

  const cleanupCaptureResources = useCallback(() => {
    if (meterTimerRef.current !== null) {
      window.clearInterval(meterTimerRef.current);
      meterTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      speechRecRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupCaptureResources();
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
      }
      if (playbackUrlRef.current) {
        URL.revokeObjectURL(playbackUrlRef.current);
      }
    };
  }, [cleanupCaptureResources]);

  const resetTake = useCallback(() => {
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
      playbackAudioRef.current = null;
    }
    if (playbackUrlRef.current) {
      URL.revokeObjectURL(playbackUrlRef.current);
      playbackUrlRef.current = null;
    }
    setPlaybackUrl(null);
    setLiveTranscript('');
    transcriptRef.current = '';
    setEvaluation(null);
    setAcousticAnalysis(null);
    setErrorMessage(null);
    setDurationSec(0);
    setStatus('idle');
  }, []);

  const evaluateRecording = useCallback(
    async (audioBlob: Blob | null, capturedTranscript: string) => {
      setStatus('analyzing');
      setErrorMessage(null);

      // Compute 100% offline Web Audio mora pacing + energy envelope alongside AI/STT
      const acousticPromise = audioBlob
        ? analyzeRecordedAudioMoraPacing(audioBlob, {
            targetJapanese,
            pitchMoras,
            speechRate,
          }).catch(() => null)
        : Promise.resolve(null);

      try {
        let audioBase64: string | undefined;
        let audioMimeType = audioBlob?.type || 'audio/webm';
        if (audioBlob && audioBlob.size > 0 && audioBlob.size <= 3_000_000) {
          audioBase64 = await blobToBase64(audioBlob);
          // Strip codec suffix e.g. "audio/webm;codecs=opus" -> "audio/webm"
          const semi = audioMimeType.indexOf(';');
          if (semi !== -1) audioMimeType = audioMimeType.slice(0, semi);
        }

        const [{ ok, data }, acoustic] = await Promise.all([
          postSenseiApi<{
            overallScore?: number;
            moraAccuracyScore?: number;
            particleAccuracy?: number;
            intonationScore?: number;
            heardJapanese?: string;
            moraFeedback?: string;
            particleFeedback?: string;
            intonationTip?: string;
            modelTip?: string;
          }>(
            {
              action: 'pronunciation_evaluate',
              message: targetJapanese,
              targetJapanese,
              transcriptHint: capturedTranscript,
              audioBase64,
              audioMimeType,
              jlptLevel,
              lessonNumber,
              uiLocale,
            },
            uiLocale
          ),
          acousticPromise,
        ]);

        setAcousticAnalysis(acoustic);

        if (!ok) {
          throw new Error(data.error || 'Gemini audio analysis unavailable');
        }

        const evalPayload: PronunciationEvaluation = {
          overallScore: Number(data.overallScore) || 0,
          moraAccuracyScore: Number(data.moraAccuracyScore) || 0,
          particleAccuracy: Number(data.particleAccuracy) || 0,
          intonationScore: Number(data.intonationScore) || 0,
          heardJapanese:
            data.heardJapanese ||
            capturedTranscript ||
            (uiLocale === 'vi' ? '(Đã phân tích âm thanh)' : '(Audio analyzed)'),
          moraFeedback: data.moraFeedback || '',
          particleFeedback: data.particleFeedback || '',
          intonationTip: data.intonationTip || '',
          modelTip: data.modelTip || '',
          evaluationSource: 'gemini-audio',
          acoustic,
        };
        setEvaluation(evalPayload);
        onEvaluatedRef.current?.(evalPayload);
        setStatus('ready');
      } catch (err) {
        const acoustic = await acousticPromise;
        setAcousticAnalysis(acoustic);

        const buildPacingHint = (a: MoraAcousticAnalysis | null): string => {
          if (!a) return '';
          if (a.pacingVerdict === 'steady') {
            return uiLocale === 'vi'
              ? `Nhịp phát âm ổn định (${a.voicedDurationSec}s cho ~${a.moraCount} mora · ${a.measuredMorasPerSec} mora/giây).`
              : `Steady mora cadence (${a.voicedDurationSec}s across ~${a.moraCount} moras · ${a.measuredMorasPerSec} moras/s).`;
          }
          if (a.pacingVerdict === 'too-fast') {
            return uiLocale === 'vi'
              ? `Bạn đọc hơi nhanh (${a.voicedDurationSec}s so với chuẩn ${a.expectedDurationSec}s). Hãy kéo đủ trường âm và âm ngắt 「っ」.`
              : `Slightly fast (${a.voicedDurationSec}s vs ${a.expectedDurationSec}s target). Give full beats to long vowels and 「っ」.`;
          }
          if (a.pacingVerdict === 'too-slow') {
            return uiLocale === 'vi'
              ? `Nhịp hơi chậm (${a.voicedDurationSec}s so với chuẩn ${a.expectedDurationSec}s). Thử nối mượt cụm từ theo mẫu.`
              : `Pacing is slower than target (${a.voicedDurationSec}s vs ${a.expectedDurationSec}s). Try linking phrases smoothly.`;
          }
          return uiLocale === 'vi'
            ? `Đoạn thu có tiếng nói ngắn (${a.voicedDurationSec}s). Hãy giữ micro gần và đọc trọn câu.`
            : `Short or quiet speech detected (${a.voicedDurationSec}s). Hold closer to the mic and finish the sentence.`;
        };

        if (capturedTranscript.trim()) {
          const sim = computeNormalizedSimilarity(capturedTranscript, targetJapanese);
          const moraScore = acoustic ? acoustic.moraRhythmScore : sim;
          const combinedScore = acoustic
            ? Math.round(sim * 0.65 + acoustic.moraRhythmScore * 0.35)
            : sim;

          const fallbackPayload: PronunciationEvaluation = {
            overallScore: combinedScore,
            moraAccuracyScore: moraScore,
            particleAccuracy: sim,
            intonationScore: acoustic ? acoustic.moraRhythmScore : sim,
            heardJapanese: capturedTranscript,
            moraFeedback:
              buildPacingHint(acoustic) ||
              (uiLocale === 'vi'
                ? `Trình nhận diện giọng nói nghe được 「${capturedTranscript}」 (khớp ${sim}% với câu mẫu).`
                : `Web Speech API recognized 「${capturedTranscript}」 (${sim}% match to target script).`),
            particleFeedback:
              sim >= 85
                ? uiLocale === 'vi'
                  ? 'Các trợ từ trọng tâm được nhận diện khớp với câu mẫu.'
                  : 'Target particles matched Japanese speech recognition cleanly.'
                : uiLocale === 'vi'
                  ? 'Hãy phát âm rõ hơn các trợ từ (は・が・を・に・で) giữa các cụm danh từ.'
                  : 'Enunciate particles (は・が・を・に・で) more distinctly between noun phrases.',
            intonationTip:
              uiLocale === 'vi'
                ? 'Bấm "Đối chiếu A → B" để nghe nối tiếp giọng mẫu và giọng bạn nhằm kiểm tra cao độ.'
                : 'Use "Compare A → B" below to hear the native model immediately followed by your take.',
            modelTip:
              uiLocale === 'vi'
                ? 'Bạn có thể bật "Lặp A-B" + khoảng nghỉ 1.5s để nhại âm chuẩn nhịp từng mora.'
                : 'Enable "Loop A-B" with a 1.5s shadowing gap to lock onto each mora beat.',
            evaluationSource: 'web-speech-fallback',
            acoustic,
          };
          setEvaluation(fallbackPayload);
          onEvaluatedRef.current?.(fallbackPayload);
          setStatus('ready');
        } else if (acoustic) {
          const localPayload: PronunciationEvaluation = {
            overallScore: acoustic.moraRhythmScore,
            moraAccuracyScore: acoustic.moraRhythmScore,
            particleAccuracy: acoustic.moraRhythmScore,
            intonationScore: acoustic.moraRhythmScore,
            heardJapanese:
              uiLocale === 'vi'
                ? '(Phân tích nhịp âm học ngoại tuyến)'
                : '(Offline acoustic mora timing analysis)',
            moraFeedback: buildPacingHint(acoustic),
            particleFeedback:
              uiLocale === 'vi'
                ? 'Chế độ ngoại tuyến đang đo biên độ tiếng nói & nhịp mora; bấm Đối chiếu A → B để tự kiểm tra trợ từ.'
                : 'Offline mode measured voiced energy & mora tempo; use Compare A → B to verify particle clarity by ear.',
            intonationTip:
              uiLocale === 'vi'
                ? 'Đối chiếu biểu đồ năng lượng của bạn với đường cao độ Pitch Accent ở trên.'
                : 'Compare your voiced energy profile against the target Pitch Accent contour above.',
            modelTip:
              uiLocale === 'vi'
                ? 'Nếu chưa có mạng/STT, hãy đánh dấu 3 tiêu chí tự kiểm tra bên dưới sau khi nghe đối chiếu A → B.'
                : 'When offline without STT, use Compare A → B and check off the 3 self-check criteria below.',
            evaluationSource: 'local-mora-acoustic',
            acoustic,
          };
          setEvaluation(localPayload);
          onEvaluatedRef.current?.(localPayload);
          setStatus('ready');
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : uiLocale === 'vi'
                ? 'Không thể chấm điểm đoạn thu âm.'
                : 'Could not evaluate audio recording.';
          setErrorMessage(
            uiLocale === 'vi'
              ? `${msg} Bạn vẫn có thể phát lại bản thu bên dưới để đối chiếu với giọng mẫu.`
              : `${msg} Your recording is still playable below to compare against the native model.`
          );
          setStatus('ready');
        }
      }
    },
    [targetJapanese, pitchMoras, speechRate, jlptLevel, lessonNumber, uiLocale]
  );

  const startRecording = useCallback(async () => {
    if (status === 'recording' || status === 'analyzing') return;
    resetTake();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMessage(
        'Microphone capture unavailable in this browser context. Continue in Silent Listening & Pitch Contour Mode.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      startMsRef.current = Date.now();

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const supportedType =
        typeof MediaRecorder !== 'undefined'
          ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t))
          : undefined;

      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        if (playbackUrlRef.current) {
          URL.revokeObjectURL(playbackUrlRef.current);
        }
        const url = URL.createObjectURL(blob);
        playbackUrlRef.current = url;
        setPlaybackUrl(url);
        cleanupCaptureResources();
        void evaluateRecording(blob, transcriptRef.current);
      };

      // Live Web Audio Analyser waveform visualization
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 32;
          src.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          meterTimerRef.current = window.setInterval(() => {
            analyser.getByteFrequencyData(dataArray);
            const bars = Array.from({ length: 12 }, (_, idx) => {
              const val = dataArray[idx % dataArray.length] ?? 0;
              return Math.max(12, Math.min(100, Math.round((val / 255) * 100)));
            });
            setLevels(bars);
            const elapsed = Math.round((Date.now() - startMsRef.current) / 1000);
            setDurationSec(elapsed);
            if (elapsed >= 20 && recorder.state === 'recording') {
              recorder.stop();
            }
          }, 110);
        }
      } catch {
        meterTimerRef.current = window.setInterval(() => {
          setDurationSec(Math.round((Date.now() - startMsRef.current) / 1000));
        }, 250);
      }

      // Parallel browser SpeechRecognition (ja-JP) if available
      const RecognitionCtor = getSpeechRecognitionCtor();
      if (RecognitionCtor) {
        try {
          const rec = new RecognitionCtor();
          rec.lang = 'ja-JP';
          rec.interimResults = true;
          rec.continuous = true;
          rec.onresult = (event) => {
            let full = '';
            for (let i = 0; i < event.results.length; i++) {
              full += event.results[i][0]?.transcript ?? '';
            }
            transcriptRef.current = full.trim();
            setLiveTranscript(full.trim());
          };
          rec.onerror = () => {};
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // Ignore SpeechRecognition unavailable
        }
      }

      recorder.start(250);
      setStatus('recording');
    } catch {
      cleanupCaptureResources();
      setErrorMessage(
        'Microphone access was denied or unavailable. Use the Native Pitch Contour & Dictation mode instead.'
      );
    }
  }, [status, resetTake, cleanupCaptureResources, evaluateRecording]);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state === 'recording') {
      rec.stop();
    } else {
      cleanupCaptureResources();
      setStatus('idle');
    }
  }, [cleanupCaptureResources]);

  const playUserTake = useCallback(() => {
    if (!playbackUrl) return;
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
      playbackAudioRef.current.currentTime = 0;
    }
    const audio = new Audio(playbackUrl);
    playbackAudioRef.current = audio;
    void audio.play().catch(() => {});
  }, [playbackUrl]);

  return {
    status,
    liveTranscript,
    playbackUrl,
    durationSec,
    levels,
    evaluation,
    acousticAnalysis,
    errorMessage,
    startRecording,
    stopRecording,
    playUserTake,
    resetTake,
  };
}
