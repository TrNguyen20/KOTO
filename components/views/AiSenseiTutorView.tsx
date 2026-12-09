'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import {
  Sparkles,
  Volume2,
  VolumeX,
  Mic,
  Square,
  Send,
  CheckCircle2,
  Circle,
  AlertTriangle,
  ArrowRight,
  Loader2,
  ShieldCheck,
  RefreshCw,
  BookOpen,
  History,
  Plus,
  Trash2,
  MessageSquare,
  RotateCcw,
  Lock,
  KeyRound,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { SENSEI_SCENARIOS, SenseiScenario } from '@/lib/koto-data';
import { SenseiSessionRecord, SenseiTurnRecord } from '@/lib/koto-db-types';
import { RubyText } from '@/components/RubyText';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { postSenseiApi } from '@/lib/sensei-client';

interface MorphToken {
  surface: string;
  reading: string;
  partOfSpeech: string;
  explanation: string;
}

interface VoiceSpeechRecognitionEvent {
  results: ArrayLike<{ 0: { transcript: string } }>;
}

interface VoiceSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: VoiceSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoicePayload {
  audioBase64: string;
  audioMimeType: string;
  transcriptHint: string;
  localAudioUrl?: string;
}

function getVoiceSpeechRecognitionCtor(): (new () => VoiceSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => VoiceSpeechRecognition;
    webkitSpeechRecognition?: new () => VoiceSpeechRecognition;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function voiceBlobToBase64(blob: Blob): Promise<string> {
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

const DEFAULT_MORPH_TOKENS: { vi: MorphToken[]; en: MorphToken[] } = {
  vi: [
    {
      surface: '一人',
      reading: 'ひとり',
      partOfSpeech: 'Số đếm đặc biệt',
      explanation: 'Cách đếm 1 người thuần Nhật (không đọc là いちにん).',
    },
    {
      surface: 'で',
      reading: 'de',
      partOfSpeech: 'Trợ từ phạm vi',
      explanation: 'Chỉ quy mô nhóm / điều kiện (“một mình / đi 1 người”).',
    },
    {
      surface: '窓際',
      reading: 'まどぎわ',
      partOfSpeech: 'Danh từ ghép',
      explanation: 'Vị trí cạnh cửa sổ.',
    },
    {
      surface: 'かしこまりました',
      reading: 'kashikomarimashita',
      partOfSpeech: 'Kính ngữ phục vụ',
      explanation: 'Câu xác nhận lịch sự cao trong nhà hàng/quán (“Tôi đã rõ, xin chờ chút”).',
    },
  ],
  en: [
    {
      surface: '一人',
      reading: 'ひとり',
      partOfSpeech: 'Irregular Counter',
      explanation: 'Native Yamato counter for 1 person (never いちにん).',
    },
    {
      surface: 'で',
      reading: 'de',
      partOfSpeech: 'Scope Particle',
      explanation: 'Marks group size / condition ("as one person").',
    },
    {
      surface: '窓際',
      reading: 'まどぎわ',
      partOfSpeech: 'Compound Noun',
      explanation: 'By the window / window-side seating.',
    },
    {
      surface: 'かしこまりました',
      reading: 'kashikomarimashita',
      partOfSpeech: 'Sonkeigo / Teineigo',
      explanation: 'Elevated hospitality confirmation ("Certainly, right away").',
    },
  ],
};

const COUNTER_DRILL = [
  { count: '1人', reading: 'ひとり', romaji: 'hitori', noteVi: 'Đọc đặc biệt', noteEn: 'Irregular Yamato' },
  { count: '2人', reading: 'ふたり', romaji: 'futari', noteVi: 'Đọc đặc biệt', noteEn: 'Irregular Yamato' },
  { count: '3人', reading: 'さんにん', romaji: 'sannin', noteVi: 'Quy tắc -nin', noteEn: 'Regular -nin' },
  { count: '4人', reading: 'よにん', romaji: 'yonin', noteVi: 'Rút gọn yo-', noteEn: 'Shortened yo-' },
];

const SCENARIO_FALLBACK_TIPS: Record<
  string,
  { pattern: string; romaji: string; noteVi: string; noteEn: string }
> = {
  'lesson-practice': {
    pattern: '「Bài học đang chọn · Hãy dùng mẫu câu trọng tâm bên dưới」',
    romaji: 'Renshuu shite mimashou',
    noteVi: 'Kết hợp từ vựng và mẫu ngữ pháp của bài học hiện tại để trả lời AI Sensei bằng thể lịch sự ます／です.',
    noteEn: 'Combine vocabulary and target grammar patterns from the active Minna lesson in polite ます/です form.',
  },
  kissaten: {
    pattern: '「一人でお願いします」 / 「アイスコーヒーを一つください」',
    romaji: 'Hitori de onegaishimasu / Aisu koohii wo hitotsu kudasai',
    noteVi: 'Dùng trợ từ で sau số đếm người (一人・二人) để báo số khách, và を + số đếm đồ vật (一つ) khi gọi món.',
    noteEn: 'Use で after irregular person counters (一人・二人) to state party size, and を + native counter (一つ) when ordering items.',
  },
  shinjuku: {
    pattern: '「新宿駅で山手線に乗り換えますか」',
    romaji: 'Shinjuku-eki de Yamanote-sen ni norikaemasu ka',
    noteVi: 'Dùng で đánh dấu địa điểm diễn ra hành động chuyển tuyến và に đánh dấu tuyến tàu mục tiêu bạn lên.',
    noteEn: 'Use で to mark the station venue where the transfer action happens, and に to mark the target line you board.',
  },
  seminar: {
    pattern: '「田中と申します。言語学を専攻しています」',
    romaji: 'Tanaka to moushimasu. Gengogaku wo senkou shite imasu',
    noteVi: 'Dùng khiêm nhường ngữ (申す) khi tự xưng tên với giảng viên hoặc senpai trong buổi seminar.',
    noteEn: 'Use 謙譲語 (申す) when stating your own name to professors or senior peers in an academic seminar.',
  },
};

export function AiSenseiTutorView() {
  const {
    activeJlpt,
    activeLessonNumber,
    uiLocale,
    t,
    audioEnabled,
    speakJapanese,
    stopSpeaking,
    openGrammar,
    setRoute,
    showToast,
    senseiSessions,
    saveSenseiSession,
    deleteSenseiSession,
    userAccount,
    geminiKeyActive,
    geminiKeyMasked,
    setGeminiKeyModalOpen,
    activeTtsEngine,
  } = useKoto();

  const { meta, pack } = useMinnaLesson(activeLessonNumber);

  // Build lesson-tethered scenario dynamically from active Minna lesson
  const lessonScenario = useMemo<SenseiScenario>(() => {
    const lessonPad = String(activeLessonNumber).padStart(2, '0');
    const firstGrammar = pack?.grammar?.[0];
    const firstExample = firstGrammar?.examples?.[0];
    const secondExample = pack?.grammar?.[1]?.examples?.[0] ?? firstGrammar?.examples?.[1];
    const vocabList = (pack?.vocab ?? []).slice(0, 6);

    const starterJp =
      activeLessonNumber === 1
        ? 'はじめまして！私は高橋です。お名前は何ですか？お国はどちらですか？'
        : firstExample
          ? `こんにちは！第${activeLessonNumber}課の会話を練習しましょう。たとえば「${firstExample.plainText}」のように話してみてください。`
          : `こんにちは！今日は第${activeLessonNumber}課「${meta.titleJp}」の会話練習をしましょう。準備はいいですか？`;

    const starterRomaji =
      activeLessonNumber === 1
        ? 'Hajimemashite! Watashi wa Takahashi desu. O-namae wa nan desu ka? O-kuni wa dochira desu ka?'
        : firstExample?.romaji || `Dai ${activeLessonNumber}-ka no kaiwa wo renshuu shimashou.`;

    const starterGloss =
      activeLessonNumber === 1
        ? uiLocale === 'vi'
          ? 'Rất vui được gặp bạn! Tôi là Takahashi. Bạn tên là gì và đến từ nước nào?'
          : 'Nice to meet you! I am Takahashi. What is your name and where are you from?'
        : uiLocale === 'vi'
          ? `Xin chào! Hãy cùng luyện hội thoại Bài ${lessonPad} (${meta.titleVi}). Thử trả lời theo mẫu 「${firstExample?.plainText ?? meta.titleJp}」 nhé.`
          : `Hello! Let us practice Lesson ${lessonPad} (${meta.titleEn}). Try replying using 「${firstExample?.plainText ?? meta.titleJp}」.`;

    const suggestedReplies: { jp: string; en: string }[] = [];
    if (firstExample) {
      suggestedReplies.push({
        jp: firstExample.plainText,
        en: uiLocale === 'vi' ? firstExample.vi : firstExample.en,
      });
    }
    if (secondExample) {
      suggestedReplies.push({
        jp: secondExample.plainText,
        en: uiLocale === 'vi' ? secondExample.vi : secondExample.en,
      });
    }
    if (vocabList.length > 0 && suggestedReplies.length < 3) {
      const sampleV = vocabList[0];
      suggestedReplies.push({
        jp: sampleV.example.segments.map((s) => s.text).join(''),
        en: uiLocale === 'vi' ? sampleV.example.vi : sampleV.example.en,
      });
    }
    if (suggestedReplies.length === 0) {
      suggestedReplies.push({
        jp: 'はい、よろしくお願いします。',
        en: uiLocale === 'vi' ? 'Vâng, rất mong được chỉ dẫn.' : 'Yes, please guide me.',
      });
    }

    return {
      id: 'lesson-practice',
      title: uiLocale === 'vi' ? `Thực hành Bài ${lessonPad}` : `Lesson ${lessonPad} Practice`,
      japaneseTitle: `第${activeLessonNumber}課・${meta.titleJp}`,
      kanjiBadge: lessonPad,
      persona:
        uiLocale === 'vi'
          ? `AI 先生・Gia sư Bài ${lessonPad} · Đồng bộ từ vựng & ngữ pháp`
          : `AI 先生 · Lesson ${lessonPad} Coach · Synced with active vocab & grammar`,
      setting: `${meta.titleJp} (${uiLocale === 'vi' ? meta.titleVi : meta.titleEn})`,
      ambientLabel: `${t('ĐỒNG BỘ BÀI', 'ACTIVE LESSON')} ${lessonPad} · ${meta.jlpt}`,
      image: '/images/tokyo_university_seminar.jpg',
      goals: [
        {
          id: 'lg-vocab',
          jp: t(`Dùng ≥2 từ vựng Bài ${lessonPad}`, `Use ≥2 Lesson ${lessonPad} words`),
          en: `Use vocabulary from Lesson ${lessonPad}`,
          done: false,
        },
        {
          id: 'lg-grammar',
          jp: t(
            `Áp dụng mẫu ${firstGrammar?.patternFormula ?? `Bài ${lessonPad}`}`,
            `Use ${firstGrammar?.patternFormula ?? `Lesson ${lessonPad} pattern`}`
          ),
          en: `Apply target grammar from Lesson ${lessonPad}`,
          done: false,
        },
        {
          id: 'lg-reply',
          jp: t('Phản hồi lịch sự tự nhiên', 'Natural polite dialogue'),
          en: 'Maintain polite Japanese register',
          done: false,
        },
      ],
      initialTurns: [
        {
          id: `lt1-L${activeLessonNumber}`,
          role: 'sensei',
          senderName: 'AI 先生',
          time: 'Live',
          japanese: starterJp,
          segments: [{ text: starterJp }],
          romaji: starterRomaji,
          english: starterGloss,
          hint: firstGrammar
            ? uiLocale === 'vi'
              ? `Mẫu trọng tâm Bài ${lessonPad}: ${firstGrammar.patternFormula} — ${firstGrammar.summaryVi}`
              : `Lesson ${lessonPad} Target: ${firstGrammar.patternFormula} — ${firstGrammar.summaryEn}`
            : undefined,
        },
      ],
      suggestedReplies,
    };
  }, [activeLessonNumber, meta, pack, uiLocale, t]);

  const allScenarios = useMemo<SenseiScenario[]>(
    () => [lessonScenario, ...SENSEI_SCENARIOS],
    [lessonScenario]
  );

  const [scenarioId, setScenarioId] = useState<string>('lesson-practice');
  const activeScenario: SenseiScenario =
    allScenarios.find((s) => s.id === scenarioId) ?? lessonScenario;

  const [activeTab, setActiveTab] = useState<'studio' | 'history'>('studio');
  const [registerPolicy, setRegisterPolicy] = useState<
    'Tokyo Casual Polite (東京日常会話)' | 'Strict Grammar (厳格文法)'
  >('Tokyo Casual Polite (東京日常会話)');

  // Per-scenario runtime state (restorable from Firestore sessions)
  const [turnsByScenario, setTurnsByScenario] = useState<Record<string, SenseiTurnRecord[]>>({});
  const [goalsByScenario, setGoalsByScenario] = useState<Record<string, string[]>>({
    kissaten: ['g1', 'g2'],
  });
  const [mistakesByScenario, setMistakesByScenario] = useState<Record<string, string[]>>({});
  const [sessionIdByScenario, setSessionIdByScenario] = useState<Record<string, string>>({});
  const [suggestionsByScenario, setSuggestionsByScenario] = useState<
    Record<string, { jp: string; en: string }[]>
  >({});

  const [morphTokens, setMorphTokens] = useState<MorphToken[] | null>(null);
  const [cultureNote, setCultureNote] = useState<string | null>(null);
  const [betterAlternative, setBetterAlternative] = useState<string | null>(null);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const [lastFailedVoicePayload, setLastFailedVoicePayload] = useState<VoicePayload | null>(null);
  const [counterQuizIdx, setCounterQuizIdx] = useState<number | null>(null);
  const turnSeqRef = useRef(1);

  // Voice-First controls (Hold-to-Talk Push-to-Talk + Auto-Speak Sensei)
  const [autoSpeakSensei, setAutoSpeakSensei] = useState(true);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isPttCancelled, setIsPttCancelled] = useState(false);
  const [voiceDurationSec, setVoiceDurationSec] = useState(0);
  const [voiceLevels, setVoiceLevels] = useState<number[]>([18, 26, 20, 32, 24, 28, 18, 22]);
  const [liveVoiceTranscript, setLiveVoiceTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [ephemeralVoiceUrls, setEphemeralVoiceUrls] = useState<Record<string, string>>({});

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const speechRecRef = useRef<VoiceSpeechRecognition | null>(null);
  const transcriptRef = useRef('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterTimerRef = useRef<number | null>(null);
  const startMsRef = useRef(0);
  const userAudioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const createdBlobUrlsRef = useRef<string[]>([]);
  const pttActiveRef = useRef(false);
  const pttCancelledRef = useRef(false);
  const pttStartYRef = useRef(0);
  const pttPointerIdRef = useRef<number | null>(null);
  const spaceHoldActiveRef = useRef(false);
  const sendMessageRef = useRef<
    (textToSend: string, isRetry?: boolean, voicePayload?: VoicePayload) => Promise<void>
  >(async () => {});
  const startVoiceRef = useRef<() => Promise<void>>(async () => {});
  const stopVoiceRef = useRef<(cancel?: boolean) => void>(() => {});

  const cleanupVoiceCapture = useCallback(() => {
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
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  useEffect(() => {
    const urlsToRevoke = createdBlobUrlsRef.current;
    return () => {
      cleanupVoiceCapture();
      if (userAudioPlayerRef.current) {
        userAudioPlayerRef.current.pause();
      }
      urlsToRevoke.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [cleanupVoiceCapture]);

  const turns: SenseiTurnRecord[] =
    turnsByScenario[activeScenario.id] ?? (activeScenario.initialTurns as SenseiTurnRecord[]);

  const completedGoalIds: string[] =
    goalsByScenario[activeScenario.id] ??
    activeScenario.goals.filter((g) => g.done).map((g) => g.id);

  const mistakeNotes: string[] = mistakesByScenario[activeScenario.id] ?? [];

  const suggestions =
    suggestionsByScenario[activeScenario.id] ?? activeScenario.suggestedReplies;

  const fallbackTip =
    SCENARIO_FALLBACK_TIPS[activeScenario.id] ?? SCENARIO_FALLBACK_TIPS['lesson-practice'];

  const effectiveMorphTokens = morphTokens ?? DEFAULT_MORPH_TOKENS[uiLocale];
  const effectiveCultureNote =
    cultureNote ??
    t(
      'Trong bối cảnh phục vụ ở Nhật (喫茶店 / 駅), nhân viên luôn nâng tầm tôn kính (丁寧語・尊敬語), còn khách trả lời ngắn gọn, tự nhiên ở thể lịch sự ます／です.',
      'In Japanese service settings (喫茶店 / 駅), staff elevate the guest using 丁寧語・尊敬語 while guests respond in clean ます-form politeness.'
    );
  const effectiveBetterAlt =
    betterAlternative ??
    t(
      '「一人でお願いします」 nghe rất tự nhiên, gọn gàng và chuẩn người Tokyo tại quán cà phê hoặc nhà hàng.',
      '「一人でお願いします」 sounds crisp, natural, and idiomatic at any Tokyo cafe or restaurant.'
    );

  // Aggregate all mistake notes from Firestore history + active session
  const allSavedMistakes = useMemo(() => {
    const items: { note: string; lessonNumber: number; scenarioTitle: string; sessionId: string }[] = [];
    const seen = new Set<string>();
    for (const s of senseiSessions) {
      for (const note of s.mistakeNotes) {
        const key = `${s.lessonNumber}:${note}`;
        if (!seen.has(key)) {
          seen.add(key);
          items.push({
            note,
            lessonNumber: s.lessonNumber,
            scenarioTitle: s.scenarioTitle,
            sessionId: s.id,
          });
        }
      }
    }
    return items;
  }, [senseiSessions]);

  const startFreshSession = (targetScenarioId = activeScenario.id) => {
    const freshId = `sensei_${targetScenarioId}_L${activeLessonNumber}_${Date.now()}`;
    const targetSc = allScenarios.find((s) => s.id === targetScenarioId) ?? activeScenario;
    setSessionIdByScenario((prev) => ({ ...prev, [targetScenarioId]: freshId }));
    setTurnsByScenario((prev) => {
      const next = { ...prev };
      delete next[targetScenarioId];
      return next;
    });
    setGoalsByScenario((prev) => ({
      ...prev,
      [targetScenarioId]: targetSc.goals.filter((g) => g.done).map((g) => g.id),
    }));
    setMistakesByScenario((prev) => ({ ...prev, [targetScenarioId]: [] }));
    setSuggestionsByScenario((prev) => {
      const next = { ...prev };
      delete next[targetScenarioId];
      return next;
    });
    setApiError(null);
    setLastFailedMessage(null);
    showToast(t('Đã tạo phiên hội thoại mới với AI Sensei.', 'Started a fresh AI Sensei session.'));
  };

  const resumeSession = (session: SenseiSessionRecord) => {
    setScenarioId(session.scenarioId);
    setSessionIdByScenario((prev) => ({ ...prev, [session.scenarioId]: session.id }));
    setTurnsByScenario((prev) => ({ ...prev, [session.scenarioId]: session.turns }));
    setGoalsByScenario((prev) => ({
      ...prev,
      [session.scenarioId]: session.completedGoalIds,
    }));
    setMistakesByScenario((prev) => ({ ...prev, [session.scenarioId]: session.mistakeNotes }));
    setActiveTab('studio');
    setApiError(null);
    showToast(
      t(
        `Đã khôi phục phiên hội thoại (${session.turnCount} lượt).`,
        `Resumed conversation (${session.turnCount} turns).`
      )
    );
  };

  const sendMessage = async (
    textToSend: string,
    isRetry = false,
    voicePayload?: VoicePayload
  ) => {
    const rawTrimmed = textToSend.trim();
    const hasAudio = Boolean(voicePayload?.audioBase64);
    const clean = rawTrimmed || (hasAudio ? voicePayload?.transcriptHint?.trim() || '[voice]' : '');
    if ((!clean && !hasAudio) || loading) return;
    if (!geminiKeyActive) {
      setGeminiKeyModalOpen(true);
      return;
    }

    setApiError(null);
    setVoiceError(null);
    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const activeSessionId =
      sessionIdByScenario[activeScenario.id] ||
      `sensei_${activeScenario.id}_L${activeLessonNumber}_${Date.now()}`;
    if (!sessionIdByScenario[activeScenario.id]) {
      setSessionIdByScenario((prev) => ({ ...prev, [activeScenario.id]: activeSessionId }));
    }

    const baseTurns = turns;
    let targetUserTurnId = '';
    const currentHistory = baseTurns.map((turnItem) => ({
      role: turnItem.role,
      text: turnItem.japanese,
    }));

    const displayUserText =
      hasAudio && clean === '[voice]'
        ? t('🎙 Đang nhận diện giọng nói tiếng Nhật...', '🎙 Transcribing spoken Japanese...')
        : clean;

    let updatedPreTurns = baseTurns;
    if (!isRetry) {
      const userSeq = turnSeqRef.current++;
      targetUserTurnId = `user-${userSeq}`;
      const learnerName = userAccount?.displayName?.split(' ')[0] || t('Học viên', 'Learner');
      const userTurn: SenseiTurnRecord = {
        id: targetUserTurnId,
        role: 'user',
        senderName: `客 · ${learnerName}`,
        time: nowTime,
        japanese: displayUserText,
        segments: [{ text: displayUserText }],
        romaji: '',
        english: '',
      };

      if (voicePayload?.localAudioUrl) {
        const audioUrl = voicePayload.localAudioUrl;
        setEphemeralVoiceUrls((prev) => ({ ...prev, [targetUserTurnId]: audioUrl }));
      }

      updatedPreTurns = [...baseTurns, userTurn];
      setTurnsByScenario((prev) => ({
        ...prev,
        [activeScenario.id]: updatedPreTurns,
      }));
      setInput('');
    } else {
      const lastUser = [...baseTurns].reverse().find((item) => item.role === 'user');
      targetUserTurnId = lastUser?.id ?? '';
    }

    setLastFailedMessage(null);
    setLastFailedVoicePayload(null);
    setLoading(true);

    try {
      const lessonContextPayload = {
        lessonNumber: activeLessonNumber,
        titleJp: meta.titleJp,
        titleVi: meta.titleVi,
        titleEn: meta.titleEn,
        grammarPoints:
          pack?.grammar?.map((g) => `${g.patternFormula} (${uiLocale === 'vi' ? g.summaryVi : g.summaryEn})`) ??
          meta.grammarSummary,
        vocabSample:
          pack?.vocab
            ?.slice(0, 15)
            .map((v) => `${v.word} [${v.reading}] = ${uiLocale === 'vi' ? v.meaningVi : v.meaningEn}`) ?? [],
      };

      const goalsPayload = activeScenario.goals.map((g) => ({
        id: g.id,
        jp: g.jp,
        en: g.en,
        done: completedGoalIds.includes(g.id),
      }));

      const { ok, data } = await postSenseiApi<{
        transcribedUserJapanese?: string;
        replyJapanese: string;
        replyRomaji: string;
        replyEnglish: string;
        pedagogicalHint: string;
        naturalnessScore: number;
        pitchAssessment: string;
        cultureNote: string;
        betterAlternative: string;
        mistakeSummary?: string;
        completedGoalIds?: string[];
        suggestedReplies?: { jp: string; en: string }[];
        morphologyTokens?: MorphToken[];
      }>(
        {
          action: 'roleplay',
          message: clean,
          ...(voicePayload
            ? {
                audioBase64: voicePayload.audioBase64,
                audioMimeType: voicePayload.audioMimeType,
                transcriptHint: voicePayload.transcriptHint,
              }
            : {}),
          jlptLevel: activeJlpt,
          registerPolicy,
          uiLocale,
          lessonContext: lessonContextPayload,
          goals: goalsPayload,
          scenario: {
            title: activeScenario.title,
            japaneseTitle: activeScenario.japaneseTitle,
            persona: activeScenario.persona,
            setting: activeScenario.setting,
          },
          history: currentHistory,
        },
        uiLocale
      );

      if (!ok) {
        setApiError(
          data.error ||
            t('AI Sensei không thể xử lý lượt thoại này.', 'AI Sensei could not process that turn.')
        );
        setLastFailedMessage(clean);
        setLastFailedVoicePayload(voicePayload ?? null);
        return;
      }

      const senseiSeq = turnSeqRef.current++;
      const mistakeLine =
        typeof data.mistakeSummary === 'string' ? data.mistakeSummary.trim() : '';
      const resolvedUserJapanese =
        typeof data.transcribedUserJapanese === 'string' &&
        data.transcribedUserJapanese.trim() &&
        data.transcribedUserJapanese.trim() !== '[voice]'
          ? data.transcribedUserJapanese.trim()
          : undefined;

      const senseiTurn: SenseiTurnRecord = {
        id: `sensei-${senseiSeq}`,
        role: 'sensei',
        senderName: activeScenario.persona.split('(')[0].trim(),
        time: nowTime,
        japanese: data.replyJapanese,
        segments: [{ text: data.replyJapanese }],
        romaji: data.replyRomaji,
        english: data.replyEnglish,
        hint: data.pedagogicalHint,
        cultureMemo: data.cultureNote,
      };

      const finalTurns: SenseiTurnRecord[] = [
        ...updatedPreTurns.map((item) => {
          if (item.id !== targetUserTurnId) return item;
          const finalText = resolvedUserJapanese ?? item.japanese;
          return {
            ...item,
            japanese: finalText,
            segments: [{ text: finalText }],
            naturalnessScore: data.naturalnessScore,
            pitchNote: data.pitchAssessment,
            ...(hasAudio ? { verifiedTag: t('Giọng nói', 'Voice') } : {}),
            ...(mistakeLine ? { mistakeSummary: mistakeLine } : {}),
          };
        }),
        senseiTurn,
      ];

      setTurnsByScenario((prev) => ({
        ...prev,
        [activeScenario.id]: finalTurns,
      }));

      // Auto-speak Sensei reply in Voice-First mode
      if (autoSpeakSensei && audioEnabled && data.replyJapanese) {
        speakJapanese(data.replyJapanese);
      }

      // Merge newly completed goal IDs
      const validGoalIds = new Set(activeScenario.goals.map((g) => g.id));
      const returnedGoals = Array.isArray(data.completedGoalIds)
        ? data.completedGoalIds.filter((gid: unknown): gid is string => typeof gid === 'string' && validGoalIds.has(gid))
        : [];
      const mergedGoals = Array.from(new Set([...completedGoalIds, ...returnedGoals]));
      setGoalsByScenario((prev) => ({ ...prev, [activeScenario.id]: mergedGoals }));

      if (returnedGoals.some((gid: string) => !completedGoalIds.includes(gid))) {
        showToast(
          t('Bạn vừa hoàn thành một mục tiêu giao tiếp!', 'Communicative goal achieved!')
        );
      }

      // Append extracted mistake into notebook
      const nextMistakes =
        mistakeLine && !mistakeNotes.includes(mistakeLine)
          ? [...mistakeNotes, mistakeLine].slice(-25)
          : mistakeNotes;
      if (mistakeLine) {
        setMistakesByScenario((prev) => ({ ...prev, [activeScenario.id]: nextMistakes }));
      }

      if (Array.isArray(data.morphologyTokens) && data.morphologyTokens.length > 0) {
        setMorphTokens(data.morphologyTokens);
      }
      if (data.cultureNote) setCultureNote(data.cultureNote);
      if (data.betterAlternative) setBetterAlternative(data.betterAlternative);
      if (Array.isArray(data.suggestedReplies) && data.suggestedReplies.length > 0) {
        const nextSuggestions = data.suggestedReplies;
        setSuggestionsByScenario((prev) => ({
          ...prev,
          [activeScenario.id]: nextSuggestions,
        }));
      }

      // Persist conversation to Firestore
      const scoredUserTurns = finalTurns.filter(
        (item) => item.role === 'user' && typeof item.naturalnessScore === 'number'
      );
      const avgNaturalness =
        scoredUserTurns.length > 0
          ? Math.round(
              scoredUserTurns.reduce((sum, item) => sum + (item.naturalnessScore ?? 0), 0) /
                scoredUserTurns.length
            )
          : 0;

      saveSenseiSession({
        id: activeSessionId,
        scenarioId: activeScenario.id,
        scenarioTitle: `${activeScenario.japaneseTitle} · ${
          uiLocale === 'vi' && activeScenario.titleVi
            ? activeScenario.titleVi
            : activeScenario.title
        }`,
        lessonNumber: activeLessonNumber,
        uiLocale,
        registerPolicy,
        completedGoalIds: mergedGoals,
        mistakeNotes: nextMistakes,
        turns: finalTurns.slice(-60),
        turnCount: finalTurns.length,
        avgNaturalness,
      });
    } catch {
      setApiError(
        t(
          'Lỗi mạng khi kết nối tới máy chủ AI Sensei.',
          'Network error communicating with AI Sensei backend.'
        )
      );
      setLastFailedMessage(clean);
      setLastFailedVoicePayload(voicePayload ?? null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  const startVoiceRecording = async () => {
    if (isRecordingVoice || loading) return;
    stopSpeaking();
    setVoiceError(null);
    setApiError(null);
    setLiveVoiceTranscript('');
    transcriptRef.current = '';
    setVoiceDurationSec(0);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      pttActiveRef.current = false;
      setVoiceError(
        t(
          'Trình duyệt không hỗ trợ micro. Hãy gõ câu trả lời tiếng Nhật vào ô bên dưới.',
          'Microphone capture is unavailable here. Type your Japanese reply below.'
        )
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Guard against user releasing Push-to-Talk before mic permission/stream resolves
      if (!pttActiveRef.current || pttCancelledRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        setIsRecordingVoice(false);
        setIsPttCancelled(false);
        return;
      }

      streamRef.current = stream;
      chunksRef.current = [];
      startMsRef.current = Date.now();

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const supportedType =
        typeof MediaRecorder !== 'undefined'
          ? preferredTypes.find((type) => MediaRecorder.isTypeSupported(type))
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

      recorder.onstop = async () => {
        setIsRecordingVoice(false);
        const wasCancelled = pttCancelledRef.current;
        pttCancelledRef.current = false;
        setIsPttCancelled(false);

        const rawMime = recorder.mimeType || 'audio/webm';
        const semi = rawMime.indexOf(';');
        const cleanMime = semi !== -1 ? rawMime.slice(0, semi) : rawMime;
        const blob = new Blob(chunksRef.current, { type: rawMime });
        cleanupVoiceCapture();

        if (wasCancelled) {
          showToast(t('Đã hủy lượt ghi âm.', 'Voice recording cancelled.'));
          return;
        }

        const heldMs = Date.now() - startMsRef.current;
        const capturedHint = transcriptRef.current.trim();
        if (heldMs < 240 && !capturedHint) {
          setVoiceError(
            t(
              'Hãy nhấn giữ nút Mic và nói tiếng Nhật (tối thiểu ~0.3 giây), rồi thả tay để gửi.',
              'Hold down the Mic button while speaking Japanese, then release to send.'
            )
          );
          return;
        }

        if (blob.size <= 0 && !capturedHint) {
          setVoiceError(
            t(
              'Chưa thu được âm thanh. Hãy giữ nút Mic lâu hơn một chút.',
              'No audio detected. Please hold the Mic button slightly longer.'
            )
          );
          return;
        }

        if (blob.size > 3_000_000) {
          setVoiceError(
            t('Đoạn ghi âm vượt quá 3MB (tối đa 20 giây). Vui lòng nói ngắn gọn hơn.', 'Recording exceeds 3MB (max 20s).')
          );
          return;
        }

        try {
          const localAudioUrl = URL.createObjectURL(blob);
          createdBlobUrlsRef.current.push(localAudioUrl);
          const audioBase64 = await voiceBlobToBase64(blob);
          await sendMessageRef.current(capturedHint || '[voice]', false, {
            audioBase64,
            audioMimeType: cleanMime,
            transcriptHint: capturedHint,
            localAudioUrl,
          });
        } catch {
          setVoiceError(
            t('Không thể xử lý tệp âm thanh vừa ghi.', 'Failed to process recorded voice clip.')
          );
        }
      };

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
            const bars = Array.from({ length: 8 }, (_, idx) => {
              const val = dataArray[idx % dataArray.length] ?? 0;
              return Math.max(14, Math.min(100, Math.round((val / 255) * 100)));
            });
            setVoiceLevels(bars);
            const elapsed = Math.round((Date.now() - startMsRef.current) / 1000);
            setVoiceDurationSec(elapsed);
            if (elapsed >= 20 && recorder.state === 'recording') {
              pttActiveRef.current = false;
              recorder.stop();
            }
          }, 110);
        }
      } catch {
        meterTimerRef.current = window.setInterval(() => {
          const elapsed = Math.round((Date.now() - startMsRef.current) / 1000);
          setVoiceDurationSec(elapsed);
          if (elapsed >= 20 && recorder.state === 'recording') {
            pttActiveRef.current = false;
            recorder.stop();
          }
        }, 250);
      }

      const RecognitionCtor = getVoiceSpeechRecognitionCtor();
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
            setLiveVoiceTranscript(full.trim());
          };
          rec.onerror = () => {};
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // Ignore SpeechRecognition unavailable
        }
      }

      recorder.start(250);
      setIsRecordingVoice(true);
    } catch {
      cleanupVoiceCapture();
      pttActiveRef.current = false;
      setIsRecordingVoice(false);
      setIsPttCancelled(false);
      setVoiceError(
        t(
          'Quyền truy cập micro bị từ chối hoặc không khả dụng.',
          'Microphone permission was denied or unavailable.'
        )
      );
    }
  };

  const stopVoiceRecording = (cancel = false) => {
    pttActiveRef.current = false;
    if (cancel) {
      pttCancelledRef.current = true;
      setIsPttCancelled(true);
    }
    const rec = recorderRef.current;
    if (rec && rec.state === 'recording') {
      rec.stop();
    } else {
      cleanupVoiceCapture();
      setIsRecordingVoice(false);
      setIsPttCancelled(false);
      pttCancelledRef.current = false;
    }
  };

  useEffect(() => {
    startVoiceRef.current = startVoiceRecording;
    stopVoiceRef.current = stopVoiceRecording;
  });

  // Global Spacebar Push-to-Talk when outside text inputs
  useEffect(() => {
    if (activeTab !== 'studio') return;
    const isEditableElement = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        el.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && pttActiveRef.current) {
        e.preventDefault();
        spaceHoldActiveRef.current = false;
        stopVoiceRef.current(true);
        return;
      }
      if (e.code !== 'Space' || e.repeat) return;
      if (isEditableElement(e.target) || isEditableElement(document.activeElement)) return;
      e.preventDefault();
      if (spaceHoldActiveRef.current || pttActiveRef.current || loading) return;
      spaceHoldActiveRef.current = true;
      pttActiveRef.current = true;
      pttCancelledRef.current = false;
      setIsPttCancelled(false);
      void startVoiceRef.current();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !spaceHoldActiveRef.current) return;
      e.preventDefault();
      spaceHoldActiveRef.current = false;
      stopVoiceRef.current(false);
    };

    const onWindowBlur = () => {
      if (spaceHoldActiveRef.current || pttActiveRef.current) {
        spaceHoldActiveRef.current = false;
        stopVoiceRef.current(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [activeTab, loading]);

  const handlePttPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (loading || e.button > 0) return;
    e.preventDefault();
    stopSpeaking();
    pttActiveRef.current = true;
    pttCancelledRef.current = false;
    setIsPttCancelled(false);
    pttStartYRef.current = e.clientY;
    pttPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }
    void startVoiceRecording();
  };

  const handlePttPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pttActiveRef.current) return;
    const draggedUpPx = pttStartYRef.current - e.clientY;
    const shouldCancel = draggedUpPx > 65;
    if (shouldCancel !== pttCancelledRef.current) {
      pttCancelledRef.current = shouldCancel;
      setIsPttCancelled(shouldCancel);
    }
  };

  const handlePttPointerUpOrCancel = (
    e: React.PointerEvent<HTMLButtonElement>,
    forceCancel = false
  ) => {
    if (!pttActiveRef.current) return;
    if (pttPointerIdRef.current === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      pttPointerIdRef.current = null;
    }
    stopVoiceRecording(forceCancel || pttCancelledRef.current);
  };

  const playUserVoiceTurn = (url: string) => {
    if (userAudioPlayerRef.current) {
      userAudioPlayerRef.current.pause();
      userAudioPlayerRef.current.currentTime = 0;
    }
    const audio = new Audio(url);
    userAudioPlayerRef.current = audio;
    void audio.play().catch(() => {});
  };

  const scenarioMistakeCount = mistakeNotes.length;

  return (
    <div className="space-y-5">
      {/* Top Studio Header & Mode Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              'AI 先生スタジオ · Gia sư thích ứng & Hội thoại theo bài học',
              'AI 先生スタジオ · Adaptive Intelligence & Lesson-Aware Roleplay'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Phòng Gia sư AI Sensei', 'AI Sensei Tutor Studio')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-on-surface/15 bg-surface-container-low p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'studio'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t('Hội thoại trực tiếp', 'Live Roleplay')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'history'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>
                {t('Lịch sử & Sổ tay lỗi', 'History & Mistakes')} ({senseiSessions.length})
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !autoSpeakSensei;
              setAutoSpeakSensei(next);
              if (!next) stopSpeaking();
            }}
            className={`px-3 py-1.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              autoSpeakSensei
                ? 'bg-secondary text-on-secondary border-secondary'
                : 'bg-surface-container-lowest border-on-surface/15 text-on-surface-variant'
            }`}
          >
            {autoSpeakSensei ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>
              {autoSpeakSensei
                ? t('Tự đọc Sensei: BẬT', 'Auto-Speak: ON')
                : t('Tự đọc Sensei: TẮT', 'Auto-Speak: OFF')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setGeminiKeyModalOpen(true)}
            className={`px-3 py-1.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              geminiKeyActive
                ? 'bg-tertiary-fixed/35 border-tertiary/30 text-tertiary hover:border-tertiary'
                : 'bg-surface-container border-on-surface/15 text-outline hover:text-on-surface hover:border-on-surface/30'
            }`}
          >
            {geminiKeyActive ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>
              {geminiKeyActive
                ? t('Key Đã Kích Hoạt', 'Key Active')
                : t('Chưa Active · Nhập Key', 'Inactive · Add Key')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => startFreshSession(activeScenario.id)}
            className="px-3 py-1.5 rounded-md border border-on-surface/15 bg-surface-container-lowest text-xs font-semibold text-on-surface hover:border-primary/40 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-primary" />
            <span>{t('Phiên mới', 'New Session')}</span>
          </button>
        </div>
      </div>

      {/* BYOK Grayed-Out / Locked Banner when Gemini API Key is not yet activated */}
      {!geminiKeyActive ? (
        <div className="rounded-lg bg-surface-container border border-dashed border-on-surface/25 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-md bg-surface-container-high border border-on-surface/15 flex items-center justify-center text-outline shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-on-surface-variant">
                  {t(
                    'AI Sensei đang ở trạng thái xám (Chưa được kích hoạt)',
                    'AI Sensei is currently inactive (Locked)'
                  )}
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-surface-container-high text-outline border border-on-surface/10 uppercase">
                  {t('Chưa có Key', 'No Key')}
                </span>
              </div>
              <p className="text-xs text-outline leading-relaxed max-w-2xl">
                {t(
                  'Hãy nhập Gemini API Key miễn phí của riêng bạn để kích hoạt AI Sensei và tự động chuyển phát âm sang Gemini TTS. Trong lúc chưa nhập key, toàn bộ bài học và nút nghe vẫn phát qua Web Speech API (ja-JP).',
                  'Enter your own free Gemini API key to activate AI Sensei and automatically switch audio to Gemini TTS. Meanwhile, all lessons and audio continue using Web Speech API (ja-JP).'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGeminiKeyModalOpen(true)}
              className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{t('Nhập Gemini API Key', 'Enter Gemini API Key')}</span>
            </button>
            <button
              type="button"
              onClick={() => setRoute('settings')}
              className="px-3.5 py-2 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-on-surface-variant hover:border-primary/40 cursor-pointer"
            >
              {t('Mở Cài đặt', 'Open Settings')}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-md bg-surface-container-lowest border border-tertiary/25 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-tertiary font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {t('AI Sensei đã sẵn sàng', 'AI Sensei Active')} ·{' '}
              <span className="font-mono text-[11px] text-on-surface-variant">
                {geminiKeyMasked}
              </span>
            </span>
            <span className="text-outline">·</span>
            <span className="font-mono text-[11px] text-secondary">
              {activeTtsEngine === 'gemini-tts'
                ? t('Âm thanh: Gemini TTS', 'Audio: Gemini TTS')
                : t('Âm thanh: Web Speech (Ngoại tuyến)', 'Audio: Web Speech (Offline)')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setGeminiKeyModalOpen(true)}
            className="text-[11px] font-semibold text-secondary hover:text-primary cursor-pointer"
          >
            {t('Quản lý / Đổi Key', 'Manage / Change Key')}
          </button>
        </div>
      )}

      {/* Synchronized Lesson Switcher */}
      <LessonSwitcherBar showCompleteToggle={false} />

      {activeTab === 'history' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Saved Conversation Sessions (7 cols) */}
          <section className="lg:col-span-7 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-on-surface/10 pb-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-on-surface">
                  {t('Lịch sử hội thoại đã lưu (Firestore)', 'Saved Sensei Conversations')}
                </h2>
                <p className="text-xs text-outline mt-0.5">
                  {t(
                    'Mọi phiên luyện nói với AI Sensei đều được lưu đồng bộ để bạn xem lại và tiếp tục bất cứ lúc nào.',
                    'Every AI Sensei dialogue is synced to Firestore so you can review and resume anytime.'
                  )}
                </p>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-surface-container text-on-surface-variant tabular-nums">
                {senseiSessions.length}
              </span>
            </div>

            {senseiSessions.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-xs text-outline">
                <p>
                  {t(
                    'Chưa có phiên hội thoại nào được lưu. Hãy gửi tin nhắn đầu tiên cho AI Sensei!',
                    'No saved conversations yet. Send your first message to AI Sensei!'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('studio')}
                  className="px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                >
                  {t('Quay lại hội thoại', 'Go to Roleplay')}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {senseiSessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-4 rounded-md bg-surface-container-low border border-outline-variant/25 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-primary-fixed text-primary">
                            {t('Bài', 'L')}{String(session.lessonNumber).padStart(2, '0')}
                          </span>
                          <span className="font-serif text-sm font-bold text-on-surface">
                            {session.scenarioTitle}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-outline mt-1">
                          {session.turnCount} {t('lượt thoại', 'turns')} ·{' '}
                          {t('Tự nhiên', 'Naturalness')} {session.avgNaturalness}% ·{' '}
                          {session.completedGoalIds.length} {t('mục tiêu đạt', 'goals done')}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => resumeSession(session)}
                          className="px-2.5 py-1.5 rounded-sm bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{t('Tiếp tục', 'Resume')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSenseiSession(session.id)}
                          className="p-1.5 rounded-sm border border-on-surface/15 text-outline hover:text-error cursor-pointer"
                          title={t('Xóa phiên', 'Delete session')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {session.turns.length > 0 && (
                      <div className="text-xs text-on-surface-variant bg-surface-container-lowest p-2.5 rounded border border-on-surface/10 line-clamp-2 font-serif">
                        {session.turns[session.turns.length - 1].japanese}
                      </div>
                    )}

                    {session.mistakeNotes.length > 0 && (
                      <div className="text-[11px] text-error bg-error-container/30 px-2.5 py-1.5 rounded">
                        {session.mistakeNotes.length}{' '}
                        {t('lưu ý ngữ pháp/trợ từ trong phiên này', 'grammar/particle notes logged')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recurring Mistake Notebook (5 cols) */}
          <aside className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-on-surface/10 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-primary" />
                <h2 className="font-serif text-lg font-bold text-on-surface">
                  {t('Sổ tay lỗi hay mắc', 'Recurring Mistake Notebook')}
                </h2>
              </div>
              <span className="text-xs font-mono font-bold text-primary tabular-nums">
                {allSavedMistakes.length}
              </span>
            </div>

            {allSavedMistakes.length === 0 ? (
              <p className="text-xs text-outline py-6 text-center">
                {t(
                  'Khi AI Sensei phát hiện lỗi trợ từ hoặc chia thể trong hội thoại, ghi chú sửa lỗi sẽ tự động lưu tại đây.',
                  'Whenever AI Sensei detects a particle or conjugation slip during roleplay, the correction note is saved here automatically.'
                )}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto">
                {allSavedMistakes.map((item, idx) => (
                  <div
                    key={`${item.sessionId}-${idx}`}
                    className="p-3 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-outline">
                      <span className="text-primary font-bold">
                        {t('Bài', 'Lesson')} {String(item.lessonNumber).padStart(2, '0')}
                      </span>
                      <span className="truncate max-w-[200px]">{item.scenarioTitle}</span>
                    </div>
                    <p className="text-xs text-on-surface leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      ) : (
        <>
          {/* Scenario Switcher Pills */}
          <div className="flex flex-wrap gap-2">
            {allScenarios.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setScenarioId(sc.id);
                  setApiError(null);
                }}
                className={`px-3.5 py-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                  scenarioId === sc.id
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-lowest text-on-surface border-on-surface/10 hover:border-primary/40'
                }`}
              >
                <span className="font-serif text-sm font-bold">{sc.kanjiBadge}</span>
                <span>{uiLocale === 'vi' && sc.titleVi ? sc.titleVi : sc.title}</span>
              </button>
            ))}
          </div>

          {/* 3-Column Adaptive Intelligence Studio */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left Panel (3 Cols): Active Lesson Sync, Weakness Alerts, Register Policy */}
            <aside className="xl:col-span-3 space-y-4">
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-outline">
                    {t('Ngữ cảnh Bài học đồng bộ', 'Synced Lesson Context')}
                  </span>
                  <span className="font-mono text-xs font-bold text-primary tabular-nums">
                    L{String(activeLessonNumber).padStart(2, '0')}
                  </span>
                </div>
                <div className="font-serif text-sm font-bold text-on-surface">
                  {meta.titleJp} · {uiLocale === 'vi' ? meta.titleVi : meta.titleEn}
                </div>
                <div className="text-[11px] text-on-surface-variant leading-relaxed">
                  {t(
                    `Sensei đang chủ động lồng ghép ${pack?.vocab.length ?? 30} từ vựng và ${pack?.grammar.length ?? 5} mẫu ngữ pháp của Bài ${String(activeLessonNumber).padStart(2, '0')} vào hội thoại.`,
                    `Sensei actively weaves Lesson ${String(activeLessonNumber).padStart(2, '0')} vocabulary (${pack?.vocab.length ?? 30}) & grammar (${pack?.grammar.length ?? 5}) into roleplay.`
                  )}
                </div>
                {pack?.grammar?.[0] && (
                  <div className="p-2.5 rounded bg-surface-container-low border border-outline-variant/20 text-[11px] font-mono text-primary">
                    {pack.grammar[0].patternFormula}
                  </div>
                )}
              </div>

              {/* Weakness Alerts & Session Mistake Log */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{t('Can thiệp & Lỗi phiên này', 'Session Interventions')}</span>
                  </div>
                  {scenarioMistakeCount > 0 && (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-error-container text-on-error-container">
                      {scenarioMistakeCount}
                    </span>
                  )}
                </div>

                {mistakeNotes.length > 0 ? (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {mistakeNotes.map((note, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-md bg-error-container/25 border border-error/25 text-[11px] text-on-surface leading-relaxed"
                      >
                        {note}
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openGrammar('ni-vs-de', activeLessonNumber)}
                      className="w-full p-3 rounded-md bg-surface-container-low hover:bg-primary-fixed/25 border border-outline-variant/20 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-on-surface flex items-center justify-between">
                        <span>{t('Phân biệt trợ từ: に vs で', 'Particle Drift: に vs で')}</span>
                        <ArrowRight className="w-3 h-3 text-primary" />
                      </div>
                      <div className="text-[11px] text-outline mt-0.5">
                        {t('Luyện vị trí tĩnh vs nơi diễn ra hành động', 'Static location vs action venue')}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRoute('review-center')}
                      className="w-full p-3 rounded-md bg-surface-container-low hover:bg-secondary-fixed/30 border border-outline-variant/20 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-on-surface flex items-center justify-between">
                        <span>{t('Số đếm người (1人・2人)', 'People Counters (1人・2人)')}</span>
                        <ArrowRight className="w-3 h-3 text-secondary" />
                      </div>
                      <div className="text-[11px] text-outline mt-0.5">
                        {t('Ôn tập đọc bất quy tắc trong SRS', 'Practice irregular Yamato readings')}
                      </div>
                    </button>
                  </>
                )}
              </div>

              {/* Register Policy Toggle */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-2.5">
                <div className="text-[10px] font-mono uppercase tracking-widest text-outline">
                  {t('Chế độ sửa lỗi văn phong', 'Register Correction Policy')}
                </div>
                {(
                  [
                    {
                      value: 'Tokyo Casual Polite (東京日常会話)' as const,
                      labelVi: 'Giao tiếp lịch sự Tokyo (東京日常会話)',
                      labelEn: 'Tokyo Casual Polite (東京日常会話)',
                    },
                    {
                      value: 'Strict Grammar (厳格文法)' as const,
                      labelVi: 'Ngữ pháp chặt chẽ (厳格文法)',
                      labelEn: 'Strict Grammar (厳格文法)',
                    },
                  ] as const
                ).map((pol) => (
                  <button
                    key={pol.value}
                    type="button"
                    onClick={() => setRegisterPolicy(pol.value)}
                    className={`w-full px-3 py-2 rounded-md border text-left text-xs font-semibold cursor-pointer transition-colors ${
                      registerPolicy === pol.value
                        ? 'bg-secondary text-on-secondary border-secondary'
                        : 'bg-surface-container-low border-outline-variant/20 text-on-surface-variant'
                    }`}
                  >
                    {uiLocale === 'vi' ? pol.labelVi : pol.labelEn}
                  </button>
                ))}
              </div>
            </aside>

            {/* Center Panel (6 Cols): Scenario Banner, Live Communicative Goals, Dialogue Stream & Input */}
            <section className="xl:col-span-6 bg-surface-container-lowest rounded-lg border border-on-surface/10 overflow-hidden flex flex-col">
              {/* Scenario Banner */}
              <div className="relative h-40 w-full bg-surface-container">
                <Image
                  src={activeScenario.image}
                  alt={
                    uiLocale === 'vi' && activeScenario.titleVi
                      ? activeScenario.titleVi
                      : activeScenario.title
                  }
                  fill
                  sizes="(max-width: 1280px) 100vw, 50vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-on-surface/85 via-on-surface/35 to-transparent p-5 flex flex-col justify-end text-on-primary">
                  <div className="text-[10px] font-mono uppercase tracking-widest opacity-85">
                    {uiLocale === 'vi' && activeScenario.ambientLabelVi
                      ? activeScenario.ambientLabelVi
                      : activeScenario.ambientLabel}
                  </div>
                  <div className="font-serif text-xl font-bold mt-0.5">
                    {activeScenario.japaneseTitle} ·{' '}
                    {uiLocale === 'vi' && activeScenario.titleVi
                      ? activeScenario.titleVi
                      : activeScenario.title}
                  </div>
                  <div className="text-xs opacity-90 truncate">
                    {uiLocale === 'vi' && activeScenario.personaVi
                      ? activeScenario.personaVi
                      : activeScenario.persona}
                  </div>
                </div>
              </div>

              {/* Dynamic Communicative Goals Bar */}
              <div className="px-5 py-3 bg-surface-container-low border-b border-outline-variant/20 flex flex-wrap items-center gap-2.5">
                <span className="text-[10px] font-mono uppercase text-outline font-bold">
                  {t('Mục tiêu:', 'Goals:')}
                </span>
                {activeScenario.goals.map((g) => {
                  const isDone = completedGoalIds.includes(g.id);
                  return (
                    <motion.span
                      key={g.id}
                      layout
                      animate={{ scale: isDone ? [1, 1.04, 1] : 1 }}
                      transition={{ duration: 0.25 }}
                      className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-lg border ${
                        isDone
                          ? 'bg-tertiary-fixed/40 border-tertiary/30 text-tertiary font-semibold'
                          : 'bg-surface-container-lowest border-on-surface/10 text-on-surface-variant'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Circle className="w-3 h-3 text-outline" />
                      )}
                      <span>{g.jp}</span>
                    </motion.span>
                  );
                })}
              </div>

              {/* Dialogue Stream */}
              <div className="p-5 space-y-4 max-h-[500px] overflow-y-auto">
                {turns.map((turn) => {
                  const isUser = turn.role === 'user';
                  const localizedTurn = turn as SenseiTurnRecord & {
                    vi?: string;
                    hintVi?: string;
                    cultureMemoVi?: string;
                    pitchNoteVi?: string;
                    verifiedTagVi?: string;
                  };
                  const turnTranslation =
                    uiLocale === 'vi' ? localizedTurn.vi ?? turn.english : turn.english;
                  const turnPitchNote =
                    uiLocale === 'vi'
                      ? localizedTurn.pitchNoteVi ?? turn.pitchNote
                      : turn.pitchNote;
                  const turnVerifiedTag =
                    uiLocale === 'vi'
                      ? localizedTurn.verifiedTagVi ?? turn.verifiedTag
                      : turn.verifiedTag;
                  const turnHint =
                    uiLocale === 'vi' ? localizedTurn.hintVi ?? turn.hint : turn.hint;
                  const turnCultureMemo =
                    uiLocale === 'vi'
                      ? localizedTurn.cultureMemoVi ?? turn.cultureMemo
                      : turn.cultureMemo;
                  return (
                    <div
                      key={turn.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-2 text-[10px] font-mono text-outline mb-1">
                        <span>{turn.senderName}</span>
                        <span>·</span>
                        <span>{turn.time}</span>
                      </div>

                      <div
                        className={`max-w-[90%] rounded-lg p-4 space-y-2 border ${
                          isUser
                            ? 'bg-primary-fixed/25 border-primary/30 text-on-surface'
                            : 'bg-surface-container-low border-outline-variant/20 text-on-surface'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-serif text-base font-bold leading-relaxed">
                            <RubyText segments={turn.segments} />
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {isUser && ephemeralVoiceUrls[turn.id] && (
                              <button
                                type="button"
                                onClick={() => playUserVoiceTurn(ephemeralVoiceUrls[turn.id])}
                                className="p-1.5 rounded-lg bg-surface-container-lowest text-primary hover:bg-primary-fixed/40 cursor-pointer"
                                aria-label={t('Nghe lại giọng nói của bạn', 'Replay your recorded voice')}
                                title={t('Nghe lại bản ghi của bạn', 'Replay your recording')}
                              >
                                <Mic className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => speakJapanese(turn.japanese)}
                              className="p-1.5 rounded-lg bg-surface-container-lowest text-secondary hover:text-primary cursor-pointer"
                              aria-label={t('Nghe lượt thoại', 'Play turn audio')}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {turn.romaji && (
                          <div className="text-[11px] font-mono text-outline romaji-sub">{turn.romaji}</div>
                        )}
                        {turnTranslation && (
                          <div className="text-xs text-on-surface-variant">{turnTranslation}</div>
                        )}

                        {(turn.naturalnessScore !== undefined || turnPitchNote || turnVerifiedTag) && (
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-mono">
                            {turn.naturalnessScore !== undefined && (
                              <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-tertiary font-bold tabular-nums">
                                {t('Độ tự nhiên', 'Naturalness')} {turn.naturalnessScore}%
                              </span>
                            )}
                            {turnPitchNote && (
                              <span className="px-2 py-0.5 rounded bg-surface-container-lowest border border-on-surface/10 text-secondary">
                                {turnPitchNote}
                              </span>
                            )}
                            {turnVerifiedTag && (
                              <span className="px-2 py-0.5 rounded bg-surface-container-lowest border border-on-surface/10 text-primary">
                                {turnVerifiedTag}
                              </span>
                            )}
                          </div>
                        )}

                        {turn.mistakeSummary && (
                          <div className="p-2 rounded bg-error-container/35 border border-error/25 text-[11px] text-on-error-container">
                            ⚠️ {turn.mistakeSummary}
                          </div>
                        )}

                        {turnHint && (
                          <div className="p-2.5 rounded-md bg-surface-container-lowest border border-outline-variant/20 text-[11px] text-secondary">
                            💡 {turnHint}
                          </div>
                        )}

                        {turnCultureMemo && (
                          <div className="p-2.5 rounded-md bg-secondary-fixed/30 text-[11px] text-on-secondary-fixed">
                            🏮 {turnCultureMemo}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {loading && (
                  <div className="flex items-center gap-2 text-xs text-outline font-mono">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>
                      {t(
                        'AI Sensei đang soạn hồi đáp, phân tích hình thái học & đánh giá mục tiêu...',
                        'AI Sensei is composing reply & morphological trace...'
                      )}
                    </span>
                  </div>
                )}
              </div>

              {/* Suggested Replies & Live Input */}
              <div className="p-4 border-t border-outline-variant/20 bg-surface-container-low/60 space-y-3">
                {apiError && (
                  <div className="p-3.5 rounded-md bg-error-container/50 border border-error/30 text-xs text-on-error-container space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium leading-relaxed">{apiError}</span>
                      {lastFailedMessage && (
                        <button
                          type="button"
                          onClick={() =>
                            sendMessage(
                              lastFailedMessage,
                              true,
                              lastFailedVoicePayload ?? undefined
                            )
                          }
                          disabled={loading}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-error/40 text-on-surface font-semibold hover:border-primary shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>{t('Thử lại', 'Retry')}</span>
                        </button>
                      )}
                    </div>
                    <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-on-surface space-y-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-secondary font-bold">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          {t(
                            '教科書解説 · Tham chiếu ngữ pháp (Dự phòng)',
                            '教科書解説 · Scenario Grammar Reference (Fallback)'
                          )}
                        </span>
                      </div>
                      <div className="font-serif text-sm font-bold text-on-surface">
                        {fallbackTip.pattern}
                      </div>
                      <div className="text-[11px] font-mono text-outline romaji-sub">
                        {fallbackTip.romaji}
                      </div>
                      <p className="text-[11px] text-on-surface-variant">
                        {uiLocale === 'vi' ? fallbackTip.noteVi : fallbackTip.noteEn}
                      </p>
                    </div>
                  </div>
                )}

                {voiceError && (
                  <div className="p-2.5 rounded-md bg-error-container/40 border border-error/25 text-xs text-on-error-container">
                    {voiceError}
                  </div>
                )}

                {isRecordingVoice && (
                  <div
                    className={`p-3 rounded-md border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                      isPttCancelled
                        ? 'bg-error-container/50 border-error/50'
                        : 'bg-primary-fixed/25 border-primary/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-full animate-pulse shrink-0 ${
                          isPttCancelled ? 'bg-error' : 'bg-primary'
                        }`}
                      />
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          isPttCancelled ? 'text-error' : 'text-primary'
                        }`}
                      >
                        {isPttCancelled
                          ? t('THẢ ĐỂ HỦY', 'RELEASE TO CANCEL')
                          : `PTT ${String(Math.floor(voiceDurationSec / 60)).padStart(2, '0')}:${String(voiceDurationSec % 60).padStart(2, '0')} / 00:20`}
                      </span>
                      <div className="flex items-end gap-0.5 h-5">
                        {voiceLevels.map((lvl, idx) => (
                          <span
                            key={idx}
                            className={`w-1 rounded-xs transition-all ${
                              isPttCancelled ? 'bg-error/70' : 'bg-primary'
                            }`}
                            style={{ height: `${Math.max(20, lvl)}%` }}
                          />
                        ))}
                      </div>
                    </div>

                    {liveVoiceTranscript ? (
                      <span className="font-serif text-xs text-on-surface truncate max-w-[220px]">
                        「{liveVoiceTranscript}」
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-outline">
                        {isPttCancelled
                          ? t('Đã kéo lên vùng hủy', 'Slide-up cancel active')
                          : t('Thả tay để gửi · Kéo lên để hủy', 'Release to send · Slide up to cancel')}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stopVoiceRecording(true)}
                        className="px-2.5 py-1.5 rounded-sm bg-surface-container-lowest border border-on-surface/15 text-on-surface-variant text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {t('Hủy', 'Cancel')}
                      </button>
                      <button
                        type="button"
                        onClick={() => stopVoiceRecording(false)}
                        className="px-3 py-1.5 rounded-sm bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        <span>{t('Gửi ngay', 'Send Now')}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className={!geminiKeyActive ? 'opacity-65 transition-opacity space-y-3' : 'space-y-3'}>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => sendMessage(sug.jp)}
                        className={`px-3 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                          geminiKeyActive
                            ? 'bg-surface-container-lowest border-outline-variant/30 hover:border-primary/50'
                            : 'bg-surface-container border-on-surface/15 text-outline'
                        }`}
                      >
                        <div className="font-serif text-xs font-bold text-on-surface">
                          {sug.jp}
                        </div>
                        <div className="text-[10px] text-outline">
                          {uiLocale === 'vi' &&
                          'vi' in sug &&
                          typeof sug.vi === 'string' &&
                          sug.vi
                            ? sug.vi
                            : sug.en}
                        </div>
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!geminiKeyActive) {
                        setGeminiKeyModalOpen(true);
                        return;
                      }
                      sendMessage(input);
                    }}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        if (!geminiKeyActive) {
                          e.preventDefault();
                          setGeminiKeyModalOpen(true);
                          return;
                        }
                        handlePttPointerDown(e);
                      }}
                      onPointerMove={handlePttPointerMove}
                      onPointerUp={(e) => handlePttPointerUpOrCancel(e, false)}
                      onPointerCancel={(e) => handlePttPointerUpOrCancel(e, true)}
                      disabled={loading}
                      title={
                        geminiKeyActive
                          ? t(
                              'Nhấn giữ nút này (hoặc giữ phím Space) để nói tiếng Nhật, thả tay để gửi',
                              'Hold this button (or hold Spacebar) to speak Japanese, release to send'
                            )
                          : t('Cần nhập Gemini API Key để dùng giọng nói AI Sensei', 'Gemini API key required for AI Sensei voice')
                      }
                      className={`px-3.5 py-2.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap transition-all touch-none select-none ${
                        !geminiKeyActive
                          ? 'bg-surface-container border-on-surface/15 text-outline'
                          : isRecordingVoice
                            ? isPttCancelled
                              ? 'bg-error text-on-error border-error scale-[0.98]'
                              : 'bg-primary text-on-primary border-primary shadow-sm scale-[1.02]'
                            : 'bg-surface-container-lowest border-secondary/40 text-secondary hover:border-primary hover:text-primary'
                      } disabled:opacity-50`}
                      aria-label={
                        isRecordingVoice
                          ? t('Đang ghi âm — thả ra để gửi cho Sensei', 'Recording — release to send to Sensei')
                          : t('Giữ để nói tiếng Nhật (Push-to-Talk)', 'Hold to talk in Japanese')
                      }
                    >
                      {!geminiKeyActive ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Mic className={`w-3.5 h-3.5 ${isRecordingVoice ? 'animate-pulse' : ''}`} />
                      )}
                      <span>
                        {isRecordingVoice
                          ? isPttCancelled
                            ? t('Thả để hủy', 'Cancel')
                            : t('Đang thu... thả gửi', 'Release to send')
                          : t('Giữ để nói', 'Hold to Talk')}
                      </span>
                    </button>

                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={isRecordingVoice}
                      placeholder={
                        geminiKeyActive
                          ? t(
                              'Giữ Mic (hoặc phím Space) để nói, hoặc gõ tiếng Nhật...',
                              'Hold Mic (or Spacebar) to speak, or type Japanese...'
                            )
                          : t(
                              'Chưa kích hoạt — bấm Gửi hoặc nhập Key để bắt đầu chat...',
                              'Inactive — enter your Gemini API key to start chatting...'
                            )
                      }
                      className="flex-1 min-w-0 px-4 py-2.5 rounded-md bg-surface-container-lowest border border-outline-variant/30 text-sm font-serif outline-none focus:border-primary disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={loading || isRecordingVoice || (geminiKeyActive && !input.trim())}
                      className={`px-4 py-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-50 ${
                        geminiKeyActive
                          ? 'bg-primary text-on-primary hover:bg-primary-container'
                          : 'bg-surface-container-high text-on-surface-variant border border-on-surface/15 hover:border-primary/40'
                      }`}
                    >
                      {geminiKeyActive ? (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>{t('Gửi', 'Send')}</span>
                        </>
                      ) : (
                        <>
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>{t('Nhập Key', 'Unlock')}</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-outline">
                  <span>
                    {t(
                      'Mẹo rảnh tay: Nhấn giữ nút «Giữ để nói» hoặc giữ phím Space khi không gõ chữ.',
                      'Hands-free tip: Hold «Hold to Talk» or hold Spacebar outside text inputs.'
                    )}
                  </span>
                  <span>
                    {autoSpeakSensei
                      ? t('Sensei sẽ tự đọc phản hồi', 'Sensei auto-speaks replies')
                      : t('Chế độ im lặng (Tự đọc: TẮT)', 'Silent text mode (Auto-Speak OFF)')}
                  </span>
                </div>
              </div>
            </section>

            {/* Right Panel (3 Cols): Live Morphology, Culture & Counter Micro-Drill */}
            <aside className="xl:col-span-3 space-y-4">
              {/* Morphological Dissection */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-on-surface">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span>{t('Phân tách hình thái', 'Morphological Dissection')}</span>
                  </div>
                  <span className="text-[10px] font-mono text-outline">
                    {t('Phân tích trực tiếp', 'Live Parse')}
                  </span>
                </div>

                <div className="space-y-2">
                  {effectiveMorphTokens.map((tok, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-md bg-surface-container-low border border-outline-variant/15 space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-sm font-bold text-primary">
                          {tok.surface}{' '}
                          <span className="text-[11px] font-normal text-outline">
                            ({tok.reading})
                          </span>
                        </span>
                        <span className="text-[10px] font-mono text-secondary">
                          {tok.partOfSpeech}
                        </span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant">{tok.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Culture & Keigo Comparison */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-secondary">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('Văn hóa & Sắc thái', 'Etiquette & Nuance')}</span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {effectiveCultureNote}
                </p>
                <div className="p-3 rounded-md bg-tertiary-fixed/25 border border-tertiary/20 text-[11px] text-on-surface">
                  <strong>{t('Cách nói tự nhiên:', 'Native Phrasing:')}</strong>{' '}
                  {effectiveBetterAlt}
                </div>
              </div>

              {/* Irregular People Counter Micro-Drill */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <div className="text-xs font-bold text-on-surface">
                  {t('Luyện nhanh số đếm người (〜人)', 'People Counter Micro-Drill (〜人)')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {COUNTER_DRILL.map((c, idx) => (
                    <button
                      key={c.count}
                      type="button"
                      onClick={() => {
                        setCounterQuizIdx(idx);
                        speakJapanese(c.reading);
                        showToast(
                          `${c.count} → ${c.reading} (${uiLocale === 'vi' ? c.noteVi : c.noteEn})`
                        );
                      }}
                      className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                        counterQuizIdx === idx
                          ? 'bg-primary-fixed/35 border-primary'
                          : 'bg-surface-container-low border-outline-variant/20 hover:border-primary/40'
                      }`}
                    >
                      <div className="font-serif text-base font-bold text-on-surface">
                        {c.count}
                      </div>
                      <div className="text-xs font-semibold text-primary">{c.reading}</div>
                      <div className="text-[10px] text-outline">
                        {uiLocale === 'vi' ? c.noteVi : c.noteEn}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
