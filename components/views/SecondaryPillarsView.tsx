'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  RotateCw,
  CheckCircle2,
  Circle,
  Mic,
  BookOpen,
  PenTool,
  Landmark,
  Sparkles,
  Loader2,
  Send,
  SlidersHorizontal,
  RefreshCw,
  RotateCcw,
  LogOut,
  UserCheck,
  Clock,
  Play,
  Square,
  AlertTriangle,
  Languages,
  History,
  Trash2,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  ExternalLink,
  HardDriveDownload,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { RubySegment } from '@/lib/koto-data';
import { RubyText } from '@/components/RubyText';
import { useMinnaLesson } from '@/hooks/use-minna-lesson';
import { LessonSwitcherBar } from '@/components/LessonSwitcherBar';
import { GuidedNextStepBar } from '@/components/GuidedNextStepBar';
import { formatSrsIntervalPreview } from '@/lib/koto-srs';
import { getLessonWritingPrompts } from '@/lib/minna-writing-prompts';
import { AVAILABLE_LESSONS_COUNT, getLessonMeta } from '@/lib/minna-index';
import { buildListeningPitchPhrases, parseKaiwaDialogue } from '@/lib/pitch-accent';
import { PitchContourSvg } from '@/components/PitchContourSvg';
import { useAudioShadowing } from '@/hooks/use-audio-shadowing';
import { ShadowingMoraPanel } from '@/components/ShadowingMoraPanel';
import { KOTO_VOICE_PERSONAS } from '@/lib/audio-voices';
import {
  AudioVaultStats,
  clearAudioVault,
  getAudioVaultStats,
  prewarmLessonAudio,
} from '@/lib/audio-cache';
import { postSenseiApi } from '@/lib/sensei-client';
import { PWAInstallCard } from '@/components/PwaManager';
import {
  getCoreReadingQuestions,
  getLessonReadings,
  getReadingQuestions,
} from '@/lib/minna/reading-questions';
import { MinnaReadingQuestion } from '@/lib/minna-types';
import { BOOTSTRAP_ADMIN_EMAIL } from '@/lib/koto-db-types';

/* ============================================================================
 * 1. SRS Review Center View
 * ========================================================================== */
export function ReviewCenterView() {
  const {
    srsCards,
    dueSrsCards,
    relearningSrsCards,
    srsReviewedCount,
    srsMasteredCount,
    completeSrsCard,
    dueCount,
    speakJapanese,
    setRoute,
    commandOpen,
    activeLessonNumber,
    uiLocale,
    t,
  } = useKoto();
  const isVi = uiLocale === 'vi';
  const [revealed, setRevealed] = useState(false);
  const [allowEarlyRelearn, setAllowEarlyRelearn] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (relearningSrsCards.length === 0) return;
    const interval = setInterval(() => setNowTick(Date.now()), 10_000);
    return () => clearInterval(interval);
  }, [relearningSrsCards.length]);

  const card = dueSrsCards[0] ?? (allowEarlyRelearn ? relearningSrsCards[0] : undefined);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (commandOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (!card) {
        if (relearningSrsCards.length > 0 && e.key.toLowerCase() === 'e') {
          e.preventDefault();
          setAllowEarlyRelearn(true);
          setRevealed(false);
        }
        return;
      }

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        speakJapanese(card.front);
        return;
      }

      if (e.code === 'Space') {
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        if (!revealed) {
          setRevealed(true);
        } else {
          speakJapanese(card.front);
        }
        return;
      }

      if (!revealed) return;
      const gradeMap: Record<string, 'again' | 'hard' | 'good' | 'easy'> = {
        '1': 'again',
        '2': 'hard',
        '3': 'good',
        '4': 'easy',
      };
      const grade = gradeMap[e.key];
      if (grade) {
        e.preventDefault();
        completeSrsCard(card.id, grade);
        setRevealed(false);
        setAllowEarlyRelearn(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, card, relearningSrsCards.length, revealed, speakJapanese, completeSrsCard]);

  if (!card) {
    if (relearningSrsCards.length > 0) {
      const nextRelearn = relearningSrsCards[0];
      const minsLeft = Math.max(1, Math.ceil((nextRelearn.relearnDueAt - nowTick) / 60_000));
      return (
        <div className="max-w-xl mx-auto bg-surface-container-lowest rounded-lg border border-secondary/30 p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-secondary-fixed/40 border border-secondary/35 flex items-center justify-center text-secondary">
            <Clock className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-secondary font-semibold tabular-nums">
              {t(
                `Bước học lại SM-2 · ${relearningSrsCards.length} thẻ đang chờ 10 phút`,
                `SM-2 Relearning Step · ${relearningSrsCards.length} ${
                  relearningSrsCards.length === 1 ? 'Card' : 'Cards'
                } in 10m Cooldown`
              )}
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface">
              {t(
                `Khoảng nghỉ củng cố trí nhớ (~${minsLeft} phút)`,
                `Short Consolidation Window (~${minsLeft}m)`
              )}
            </h1>
          </div>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {isVi ? (
              <>
                Các thẻ bấm <strong>Quên (Again)</strong> sẽ quay lại sau 10 phút với chu kỳ gốc 1 ngày để trí nhớ ổn định trước ngày mai. Bạn có thể ôn sớm ngay bây giờ hoặc quay lại học bài chính.
              </>
            ) : (
              <>
                Cards graded <strong>Again</strong> return after 10 minutes with a 1-day base cycle so recall stabilizes before tomorrow. You can review them early now or continue your lesson.
              </>
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setAllowEarlyRelearn(true);
                setRevealed(false);
              }}
              className="px-5 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer whitespace-nowrap inline-flex items-center gap-2"
            >
              <span>
                {t(
                  `Ôn sớm ${relearningSrsCards.length} thẻ ngay`,
                  `Review ${relearningSrsCards.length} Relearn ${
                    relearningSrsCards.length === 1 ? 'Card' : 'Cards'
                  } Early`
                )}
              </span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-xs bg-on-primary/20 text-on-primary">
                E
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setRoute('lesson')}
              className="px-4 py-2.5 rounded-md bg-transparent border border-on-surface/15 text-on-surface text-xs font-semibold hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
            >
              {t(
                `Tiếp tục Bài ${String(activeLessonNumber).padStart(2, '0')}`,
                `Continue Lesson ${String(activeLessonNumber).padStart(2, '0')}`
              )}
            </button>
          </div>
        </div>
      );
    }

    const isFreshDeck = srsCards.length === 0 && srsReviewedCount === 0;
    return (
      <div className="max-w-xl mx-auto bg-surface-container-lowest rounded-lg border border-on-surface/12 p-8 sm:p-10 text-center space-y-5">
        <div className="w-20 h-20 mx-auto rounded-xs border-2 border-tertiary/80 text-tertiary font-serif flex flex-col items-center justify-center rotate-[-3deg] bg-tertiary-fixed/15">
          <span className="text-lg font-bold leading-none">{isFreshDeck ? '準備' : '復習'}</span>
          <span className="text-lg font-bold leading-none mt-0.5">完了</span>
        </div>
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-tertiary font-semibold tabular-nums">
            {isFreshDeck
              ? t('Chưa có thẻ nào trong bộ SRS', '0 Cards Queued Yet')
              : t(
                  `Hoàn tất ôn SM-2 · ${srsCards.length} thẻ · ${srsMasteredCount} đã thuộc`,
                  `SM-2 Deck Clear · ${srsCards.length} Cards · ${srsMasteredCount} Mastered`
                )}
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface">
            {isFreshDeck
              ? t('Bộ thẻ SRS của bạn đang trống', 'Your SRS Deck Starts Clean')
              : t(
                  '「復習完了」— Đã ôn sạch thẻ đến hạn!',
                  '「復習完了」— Clear Mind (心身爽快)'
                )}
          </h1>
        </div>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          {isFreshDeck
            ? t(
                `Mở Kho Từ Vựng hoặc Bài ${String(activeLessonNumber).padStart(2, '0')} và nhấn "Nạp vào thẻ SRS" để thêm những thẻ ghi nhớ đầu tiên.`,
                `Open Vocabulary Lab or Lesson ${String(activeLessonNumber).padStart(2, '0')} and click "Queue to SRS" to add your first flashcards.`
              )
            : t(
                `Toàn bộ thẻ SM-2 đến hạn hôm nay đã được ôn xong. Hãy học tiếp Bài ${String(activeLessonNumber).padStart(2, '0')} hoặc đọc truyện ngắn ở Thư viện.`,
                `All due SM-2 items are consolidated for today. Continue advancing in Lesson ${String(activeLessonNumber).padStart(2, '0')} or read graded stories in the Library.`
              )}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setRoute(isFreshDeck ? 'vocabulary-lab' : 'lesson')}
            className="px-5 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
          >
            {isFreshDeck
              ? t('Mở Kho Từ Vựng', 'Open Vocabulary Lab')
              : t(
                  `Học tiếp Bài ${String(activeLessonNumber).padStart(2, '0')}`,
                  `Continue Lesson ${String(activeLessonNumber).padStart(2, '0')}`
                )}
          </button>
          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className="px-4 py-2.5 rounded-md bg-transparent border border-on-surface/15 text-on-surface text-xs font-semibold hover:bg-surface-container-low cursor-pointer"
          >
            {t('Về Tổng quan', 'Back to Dashboard')}
          </button>
        </div>
      </div>
    );
  }

  const nextIntervals = {
    again: formatSrsIntervalPreview(card, 'again'),
    hard: formatSrsIntervalPreview(card, 'hard'),
    good: formatSrsIntervalPreview(card, 'good'),
    easy: formatSrsIntervalPreview(card, 'easy'),
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              'SRS 復習センター · Lặp lại ngắt quãng SM-2',
              'SRS 復習センター · SM-2 Spaced Repetition'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Ôn tập Thẻ ghi nhớ hằng ngày', 'Daily Memory Review')}
          </h1>
        </div>
        <div className="text-right space-y-0.5">
          <span className="inline-block px-3 py-1 rounded-md bg-primary-fixed border border-primary/20 text-primary font-mono text-xs font-bold tabular-nums">
            {dueCount} {t('thẻ đến hạn', 'Due Remaining')}
          </span>
          <div className="text-[10px] font-mono text-outline tabular-nums">
            {srsCards.length} {t('tổng', 'total')} · {srsMasteredCount}{' '}
            {t('đã thuộc', 'mastered')}
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/15 p-8 text-center space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-outline">
          <span className="tabular-nums">
            JLPT {card.jlpt}
            {card.lesson > 0 ? ` · L${String(card.lesson).padStart(2, '0')}` : ''} ·{' '}
            {t('Lượt', 'Reps')} {card.reps} · {t('Chu kỳ', 'Int')} {card.intervalDays}d ·{' '}
            {t('Độ dễ', 'Ease')} {card.easeFactor.toFixed(2)}
            {card.lapses > 0 ? ` · ${t('Quên', 'Lapses')} ${card.lapses}` : ''}
          </span>
          <button
            type="button"
            onClick={() => speakJapanese(card.front)}
            className="inline-flex items-center gap-1.5 text-secondary hover:text-primary cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>{t('Phát âm', 'Pronounce')}</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-xs bg-surface-container-low border border-on-surface/10 text-outline">
              R
            </kbd>
          </button>
        </div>

        <div className="py-6">
          <div className="font-serif text-4xl sm:text-5xl font-bold text-on-surface">
            {card.front}
          </div>
          {revealed && (
            <div className="mt-5 pt-5 border-t border-on-surface/10 space-y-2">
              <div className="text-lg font-serif text-primary font-semibold">
                {card.reading}
              </div>
              <div className="text-sm text-on-surface font-medium">{card.meaning}</div>
              {card.context && (
                <div className="text-xs text-outline font-serif pt-1">{card.context}</div>
              )}
            </div>
          )}
        </div>

        {!revealed ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full py-3 rounded-md bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>{t('Lật xem Cách đọc & Nghĩa', 'Reveal Reading & Meaning')}</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-xs bg-on-primary/20 text-on-primary">
                Space
              </kbd>
            </button>
            <div className="text-[11px] font-mono text-outline">
              {t(
                'Nhấn Space để lật thẻ · Phím R để nghe phát âm',
                'Press Space to flip · Key R to hear audio'
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-2.5">
              {(
                [
                  {
                    key: 'again' as const,
                    num: '1',
                    label: t('Quên', 'Again'),
                    sub: nextIntervals.again,
                    cls: 'bg-error-container border-error/30 text-on-error-container',
                  },
                  {
                    key: 'hard' as const,
                    num: '2',
                    label: t('Khó', 'Hard'),
                    sub: nextIntervals.hard,
                    cls: 'bg-surface-container border-on-surface/15 text-on-surface',
                  },
                  {
                    key: 'good' as const,
                    num: '3',
                    label: t('Nhớ tốt', 'Good'),
                    sub: nextIntervals.good,
                    cls: 'bg-secondary-fixed border-secondary/30 text-secondary',
                  },
                  {
                    key: 'easy' as const,
                    num: '4',
                    label: t('Rất dễ', 'Easy'),
                    sub: nextIntervals.easy,
                    cls: 'bg-tertiary-fixed border-tertiary/30 text-tertiary',
                  },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => {
                    completeSrsCard(card.id, btn.key);
                    setRevealed(false);
                    setAllowEarlyRelearn(false);
                  }}
                  className={`py-2.5 px-2 rounded-md border text-xs font-bold cursor-pointer hover:opacity-90 ${btn.cls}`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <kbd className="font-mono text-[10px] opacity-70">[{btn.num}]</kbd>
                    <span>{btn.label}</span>
                  </div>
                  <div className="text-[10px] font-mono opacity-80 tabular-nums">{btn.sub}</div>
                </button>
              ))}
            </div>
            <div className="text-[11px] font-mono text-outline">
              {t(
                'Nhấn Space hoặc R để nghe lại · Phím 1–4 để chấm lịch SM-2',
                'Press Space or R to replay audio · Keys 1–4 to grade SM-2 schedule'
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Speaking & Dialogue Studio (Lesson L01-L25 Sync + Gemini Audio Grading)
 * ========================================================================== */
const SITUATIONAL_PROMPTS = [
  {
    id: 'sp-1',
    titleEn: 'Ordering at a Tokyo Kissaten',
    titleVi: 'Gọi món tại quán cà phê Tokyo',
    speakerEn: 'Guest',
    speakerVi: 'Khách',
    jp: 'すみません、アイスコーヒーを一つお願いします。',
    romaji: 'Sumimasen, aisu koohii wo hitotsu onegaishimasu.',
    en: 'Excuse me, one iced coffee please.',
    vi: 'Xin lỗi, cho tôi một ly cà phê đá.',
    pitchMoras: ['す・み・ま・せ・ん', 'お・ね・が・い・し・ま・す'],
  },
  {
    id: 'sp-2',
    titleEn: 'Asking Station Transfer Directions',
    titleVi: 'Hỏi đường đổi tàu ở nhà ga',
    speakerEn: 'Commuter',
    speakerVi: 'Hành khách',
    jp: '新宿駅で山手線に乗り換えますか。',
    romaji: 'Shinjuku-eki de Yamanote-sen ni norikaemasu ka?',
    en: 'Do I transfer to the Yamanote Line at Shinjuku Station?',
    vi: 'Tôi có đổi sang tuyến Yamanote ở ga Shinjuku không?',
    pitchMoras: ['し・ん・じゅ・く・え・き・で', 'の・り・か・え・ま・す・か'],
  },
  {
    id: 'sp-3',
    titleEn: 'Self-Introduction at Seminar',
    titleVi: 'Tự giới thiệu tại lớp học / hội thảo',
    speakerEn: 'Student',
    speakerVi: 'Sinh viên',
    jp: 'はじめまして。私はベトナム人の学生です。',
    romaji: 'Hajimemashite. Watashi wa Betonamu-jin no gakusei desu.',
    en: 'Nice to meet you. I am a Vietnamese university student.',
    vi: 'Rất vui được gặp. Tôi là sinh viên người Việt Nam.',
    pitchMoras: ['は・じ・め・ま・し・て', 'が・く・せ・い・で・す'],
  },
];

export function SpeakingDialogueView() {
  const {
    activeLessonNumber,
    speakJapanese,
    speakDialogue,
    stopSpeaking,
    speakingText,
    activeDialogueTurn,
    speechRate,
    setRoute,
    lessonStats,
    recordLessonSkillProgress,
    showToast,
    uiLocale,
    t,
  } = useKoto();
  const isVi = uiLocale === 'vi';
  const { meta, pack, loading } = useMinnaLesson(activeLessonNumber);

  const [scope, setScope] = useState<'minna' | 'situational'>('minna');
  const [selectedPromptId, setSelectedPromptId] = useState<string>('');
  const [selfCheckItems, setSelfCheckItems] = useState<Record<string, boolean>>({
    mora: false,
    particle: false,
    pitch: false,
  });

  const lessonPrompts = useMemo(() => {
    if (!pack) return [];
    const fromListening = pack.listening.map((seg) => ({
      id: seg.id,
      title: seg.title,
      speaker: seg.speaker,
      jp: seg.plain,
      romaji: seg.romaji,
      en: seg.en,
      vi: seg.vi,
      pitchMoras: seg.pitchMoras,
    }));
    const fromGrammar = pack.grammar
      .slice(0, 2)
      .map((g, idx) => ({
        id: `g-speak-${g.id}`,
        title: isVi ? `Luyện mẫu: ${g.shortLabel}` : `Pattern Drill: ${g.shortLabel}`,
        speaker: isVi ? 'Câu mẫu' : 'Model Sentence',
        jp: g.examples[0]?.plainText ?? '',
        romaji: g.examples[0]?.romaji ?? '',
        en: g.examples[0]?.en ?? '',
        vi: g.examples[0]?.vi ?? '',
        pitchMoras: [] as string[],
        idx,
      }))
      .filter((item) => item.jp.length > 0);
    return [...fromListening, ...fromGrammar];
  }, [pack, isVi]);

  const situationalItems = useMemo(
    () =>
      SITUATIONAL_PROMPTS.map((sp) => ({
        id: sp.id,
        title: isVi ? sp.titleVi : sp.titleEn,
        speaker: isVi ? sp.speakerVi : sp.speakerEn,
        jp: sp.jp,
        romaji: sp.romaji,
        en: sp.en,
        vi: sp.vi,
        pitchMoras: sp.pitchMoras,
      })),
    [isVi]
  );

  const activeList = scope === 'minna' ? lessonPrompts : situationalItems;
  const activePrompt =
    activeList.find((p) => p.id === selectedPromptId) ??
    activeList[0] ??
    situationalItems[0];

  const kaiwaTurns = useMemo(
    () => parseKaiwaDialogue(activePrompt.jp, activePrompt.speaker),
    [activePrompt.jp, activePrompt.speaker]
  );

  const pitchPhrases = useMemo(
    () => buildListeningPitchPhrases(activePrompt.pitchMoras, activePrompt.jp),
    [activePrompt.pitchMoras, activePrompt.jp]
  );

  const completedSpeakingIds =
    lessonStats[String(activeLessonNumber)]?.speakingCompletedIds ?? [];

  const markSpeakingPromptDone = (promptId: string) => {
    if (scope !== 'minna') return;
    recordLessonSkillProgress(activeLessonNumber, {
      speakingCompletedId: promptId,
      speakingTotal: lessonPrompts.length,
    });
  };

  const shadowing = useAudioShadowing({
    targetJapanese: activePrompt.jp,
    pitchMoras: activePrompt.pitchMoras,
    speechRate,
    jlptLevel: meta.jlpt,
    lessonNumber: scope === 'minna' ? meta.lessonNumber : undefined,
    uiLocale,
    onEvaluated: (evalResult) => {
      if (scope === 'minna' && evalResult.overallScore >= 60) {
        markSpeakingPromptDone(activePrompt.id);
      }
    },
  });

  const playActiveModel = () => {
    if (kaiwaTurns.length > 1) {
      speakDialogue(kaiwaTurns);
    } else {
      speakJapanese(activePrompt.jp);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '会話・発音スタジオ · Thu âm thực tế & Chấm phát âm AI',
              '会話・発音スタジオ · Real Mic + Gemini Audio Evaluation'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Phòng Luyện Nói & Hội Thoại', 'Speaking & Dialogue Drills')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            <button
              type="button"
              onClick={() => {
                setScope('minna');
                shadowing.resetTake();
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                scope === 'minna'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'text-on-surface-variant border-transparent'
              }`}
            >
              {t(
                `Luyện Bài L${String(meta.lessonNumber).padStart(2, '0')}`,
                `Minna L${String(meta.lessonNumber).padStart(2, '0')} Drills`
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setScope('situational');
                shadowing.resetTake();
              }}
              className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer border whitespace-nowrap ${
                scope === 'situational'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'text-on-surface-variant border-transparent'
              }`}
            >
              {t('Tình huống Tokyo', 'Tokyo Scenarios')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setRoute('ai-sensei-tutor')}
            className="px-4 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {t('Mở Nhập vai AI Sensei →', 'Open Live AI Sensei Roleplay →')}
          </button>
        </div>
      </div>

      {scope === 'minna' && (
        <LessonSwitcherBar showSkillLinks showCompleteToggle={false} />
      )}

      {scope === 'minna' && loading ? (
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-12 flex items-center justify-center gap-2 text-sm text-outline">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>
            {t(
              `Đang tải mẫu nói Bài ${activeLessonNumber}...`,
              `Loading Lesson ${activeLessonNumber} speaking prompts...`
            )}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            {activeList.map((p) => {
              const isDone = scope === 'minna' && completedSpeakingIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPromptId(p.id);
                    shadowing.resetTake();
                    setSelfCheckItems({ mora: false, particle: false, pitch: false });
                  }}
                  className={`w-full p-4 rounded-lg border text-left cursor-pointer transition-colors ${
                    activePrompt.id === p.id
                      ? 'bg-primary-fixed/25 border-primary'
                      : isDone
                        ? 'bg-tertiary-fixed/15 border-tertiary/30 hover:border-primary/40'
                        : 'bg-surface-container-lowest border-on-surface/10 hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-outline uppercase">
                    <span>{p.speaker}</span>
                    <span className="inline-flex items-center gap-1">
                      {isDone && (
                        <CheckCircle2 className="w-3 h-3 text-tertiary shrink-0" />
                      )}
                      <span>
                        {scope === 'minna'
                          ? `L${String(meta.lessonNumber).padStart(2, '0')}`
                          : t('Tình huống', 'Scenario')}
                      </span>
                    </span>
                  </div>
                  <div className="text-xs font-bold text-on-surface mt-0.5">{p.title}</div>
                  <div className="font-serif text-sm text-primary mt-1 line-clamp-2">{p.jp}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase text-secondary font-bold">
                {activePrompt.title}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={speakingText ? stopSpeaking : playActiveModel}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    speakingText
                      ? 'bg-error text-on-error'
                      : 'bg-surface-container-low text-secondary border border-on-surface/10'
                  }`}
                >
                  {speakingText ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>{t('Dừng phát', 'Stop Audio')}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>
                        {kaiwaTurns.length > 1
                          ? t('Phát hội thoại (A/B)', 'Play Kaiwa (A/B)')
                          : t('Nghe giọng mẫu', 'Model Audio')}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {kaiwaTurns.length > 1 ? (
              <div className="space-y-2">
                {kaiwaTurns.map((turn) => {
                  const isActiveTurn =
                    Boolean(speakingText) && activeDialogueTurn === turn.index;
                  return (
                    <div
                      key={turn.index}
                      className={`p-3.5 rounded-md border flex items-start justify-between gap-3 ${
                        isActiveTurn
                          ? 'bg-primary-fixed/25 border-primary/40'
                          : 'bg-surface-container-low border-outline-variant/15'
                      }`}
                    >
                      <div>
                        <div className="text-[10px] font-mono uppercase font-bold text-outline">
                          <span
                            className={
                              turn.role === 'A' ? 'text-primary' : 'text-secondary'
                            }
                          >
                            {turn.speaker}
                          </span>{' '}
                          · {t('Cao độ', 'Pitch')} {turn.pitch}×
                        </div>
                        <div className="font-serif text-xl font-bold text-on-surface mt-0.5">
                          {turn.text}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakDialogue([turn])}
                        className="p-2 rounded-md bg-surface-container-lowest text-secondary hover:text-primary shrink-0 cursor-pointer"
                        aria-label={t('Nghe lượt thoại', 'Play turn')}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                <div className="text-xs font-mono text-outline romaji-sub pt-1">
                  {activePrompt.romaji}
                </div>
                <div className="text-xs text-on-surface-variant">
                  {isVi
                    ? `${activePrompt.vi} · ${activePrompt.en}`
                    : `${activePrompt.en} · ${activePrompt.vi}`}
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-md bg-surface-container-low border border-outline-variant/15 space-y-2">
                <div className="font-serif text-2xl font-bold text-on-surface">
                  {activePrompt.jp}
                </div>
                <div className="text-xs font-mono text-outline romaji-sub">
                  {activePrompt.romaji}
                </div>
                <div className="text-sm text-on-surface-variant">
                  {isVi
                    ? `${activePrompt.vi} · ${activePrompt.en}`
                    : `${activePrompt.en} · ${activePrompt.vi}`}
                </div>
              </div>
            )}

            {/* Dynamic SVG Pitch Contour Preview */}
            {pitchPhrases.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pitchPhrases.slice(0, 2).map((phraseItem, idx) => (
                  <PitchContourSvg
                    key={`${phraseItem.phrase}-${idx}`}
                    nodes={phraseItem.nodes}
                    label={phraseItem.phrase}
                    compact
                  />
                ))}
              </div>
            )}

            {/* Live Recording Waveform */}
            {shadowing.status === 'recording' && (
              <div className="p-3.5 rounded-md bg-error-container/20 border border-error/25 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-error font-bold tabular-nums">
                  <span>
                    {t(
                      'Micro đang bật — Hãy đọc câu tiếng Nhật',
                      'Microphone Active — Speak Japanese Prompt'
                    )}
                  </span>
                  <span>00:{String(shadowing.durationSec).padStart(2, '0')} / 00:20</span>
                </div>
                <div className="flex items-end justify-between gap-1.5 h-8">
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

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={shadowing.status === 'analyzing'}
                onClick={
                  shadowing.status === 'recording'
                    ? shadowing.stopRecording
                    : shadowing.startRecording
                }
                className={`px-5 py-3 rounded-md text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 ${
                  shadowing.status === 'recording'
                    ? 'bg-error text-on-error'
                    : 'bg-primary text-on-primary'
                }`}
              >
                {shadowing.status === 'analyzing' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {t('AI Sensei đang chấm giọng...', 'Evaluating Audio via AI Sensei...')}
                    </span>
                  </>
                ) : shadowing.status === 'recording' ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>{t('Dừng & Chấm phát âm', 'Stop & Analyze Pronunciation')}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>{t('Bắt đầu Thu âm', 'Record Response')}</span>
                  </>
                )}
              </button>

              {shadowing.playbackUrl && (
                <button
                  type="button"
                  onClick={shadowing.resetTake}
                  className="px-3.5 py-3 rounded-md bg-surface-container-low border border-on-surface/10 text-outline hover:text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('Làm lại', 'Reset')}</span>
                </button>
              )}
            </div>

            <ShadowingMoraPanel
              targetJapanese={activePrompt.jp}
              turns={kaiwaTurns}
              customRate={speechRate}
              playbackUrl={shadowing.playbackUrl}
              acoustic={shadowing.acousticAnalysis}
              onPlayModel={playActiveModel}
              onPlayUserTake={shadowing.playUserTake}
              showLoopControls
            />

            {shadowing.errorMessage && (
              <div className="p-3 rounded-md bg-secondary-fixed/35 border border-secondary/25 text-xs text-on-secondary-fixed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <span>{shadowing.errorMessage}</span>
              </div>
            )}

            {shadowing.evaluation && (
              <div className="p-5 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-secondary">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {shadowing.evaluation.evaluationSource === 'gemini-audio'
                        ? t(
                            'Chấm phát âm Gemini Multimodal Audio',
                            'Gemini Multimodal Pronunciation Evaluation'
                          )
                        : shadowing.evaluation.evaluationSource === 'web-speech-fallback'
                          ? t(
                              'Đối chiếu Web Speech + Nhịp Mora',
                              'Web Speech + Mora Timing Comparison'
                            )
                          : t(
                              'Phân tích nhịp Mora ngoại tuyến',
                              'Offline Mora Acoustic Analysis'
                            )}
                    </span>
                  </span>
                  <span className="font-mono text-sm font-bold text-tertiary tabular-nums">
                    {t('Tổng điểm:', 'Overall:')} {shadowing.evaluation.overallScore}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-[11px] font-mono tabular-nums">
                  <div className="p-2.5 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                    <div className="text-[10px] text-outline">{t('Nhịp Mora', 'Mora Timing')}</div>
                    <div className="font-bold text-on-surface">
                      {shadowing.evaluation.moraAccuracyScore}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                    <div className="text-[10px] text-outline">{t('Trợ từ', 'Particles')}</div>
                    <div className="font-bold text-on-surface">
                      {shadowing.evaluation.particleAccuracy}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                    <div className="text-[10px] text-outline">
                      {t('Cao độ / Ngữ điệu', 'Pitch / Intonation')}
                    </div>
                    <div className="font-bold text-on-surface">
                      {shadowing.evaluation.intonationScore}%
                    </div>
                  </div>
                </div>

                <div className="font-serif text-base font-bold text-on-surface">
                  {t('AI nghe được:', 'Heard:')} 「{shadowing.evaluation.heardJapanese}」
                </div>
                <p className="text-on-surface-variant leading-relaxed">
                  <strong className="text-on-surface">{t('Mora:', 'Mora:')}</strong>{' '}
                  {shadowing.evaluation.moraFeedback} ·{' '}
                  <strong className="text-on-surface">{t('Trợ từ:', 'Particles:')}</strong>{' '}
                  {shadowing.evaluation.particleFeedback}
                </p>
                <div className="p-3 rounded-sm bg-tertiary-fixed/30 border border-tertiary/20 text-on-surface">
                  <strong>{t('Gợi ý sửa:', 'Coach Tip:')}</strong>{' '}
                  {shadowing.evaluation.intonationTip} {shadowing.evaluation.modelTip}
                </div>
              </div>
            )}
            {/* Offline / Self-Check Speaking Verification (No AI Key Required) */}
            {scope === 'minna' && (
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-secondary font-bold">
                      {t('Tự kiểm tra phát âm (Không cần AI)', 'Offline Pronunciation Self-Check')}
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {t(
                        'Nghe giọng mẫu, thu âm đối chiếu và tự đánh dấu 3 tiêu chí để ghi nhận hoàn thành câu nói này.',
                        'Listen to the model, compare your recording, and check all 3 criteria to log this prompt.'
                      )}
                    </p>
                  </div>
                  {completedSpeakingIds.includes(activePrompt.id) && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-tertiary">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('Đã hoàn thành', 'Practiced')}</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      {
                        key: 'mora',
                        label: t('Đọc rõ từng nhịp mora', 'Clear mora rhythm'),
                      },
                      {
                        key: 'particle',
                        label: t('Đọc đúng trợ từ', 'Accurate particles'),
                      },
                      {
                        key: 'pitch',
                        label: t('Khớp cao độ câu mẫu', 'Matched pitch contour'),
                      },
                    ] as const
                  ).map((item) => {
                    const checked = Boolean(selfCheckItems[item.key]);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setSelfCheckItems((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key],
                          }))
                        }
                        className={`p-2.5 rounded-md border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-tertiary-fixed/30 border-tertiary/40 text-tertiary font-semibold'
                            : 'bg-surface-container-lowest border-on-surface/10 text-on-surface-variant'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            checked ? 'text-tertiary' : 'text-outline/50'
                          }`}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-outline tabular-nums">
                    {t(
                      `Tiến độ Kaiwa Bài ${String(meta.lessonNumber).padStart(2, '0')}: ${completedSpeakingIds.length}/${lessonPrompts.length} mẫu`,
                      `Lesson ${String(meta.lessonNumber).padStart(2, '0')} Kaiwa: ${completedSpeakingIds.length}/${lessonPrompts.length} prompts`
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      markSpeakingPromptDone(activePrompt.id);
                      showToast(
                        t(
                          `Đã ghi nhận hoàn thành mẫu nói "${activePrompt.title}".`,
                          `Marked "${activePrompt.title}" as practiced.`
                        )
                      );
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      completedSpeakingIds.includes(activePrompt.id)
                        ? 'bg-tertiary-fixed/40 text-tertiary border border-tertiary/30'
                        : 'bg-secondary text-on-secondary hover:opacity-95'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {completedSpeakingIds.includes(activePrompt.id)
                        ? t('Đã lưu hoàn thành câu này', 'Saved Prompt Completion')
                        : t('Xác nhận đã luyện câu này', 'Confirm Prompt Practiced')}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {scope === 'minna' && (
        <GuidedNextStepBar currentRoute="speaking-and-dialogue" />
      )}
    </div>
  );
}

/* ============================================================================
 * 3. Reading & Graded Library
 * ========================================================================== */
const READING_PASSAGES: {
  id: string;
  titleEn: string;
  titleVi: string;
  level: string;
  sentences: { segments: RubySegment[]; plain: string; en: string; vi: string }[];
  questions: MinnaReadingQuestion[];
}[] = [
  {
    id: 'cafe-story',
    titleEn: '東京の小さな喫茶店 (Tokyo’s Little Retro Cafe)',
    titleVi: '東京の小さな喫茶店 (Quán cà phê cổ điển nhỏ ở Tokyo)',
    level: 'JLPT N5',
    sentences: [
      {
        segments: [
          { text: '駅', rt: 'えき' },
          { text: 'の' },
          { text: '近', rt: 'ちか' },
          { text: 'くに' },
          { text: '静', rt: 'しず' },
          { text: 'かな' },
          { text: '喫茶店', rt: 'きっさてん' },
          { text: 'があります。' },
        ],
        plain: '駅の近くに静かな喫茶店があります。',
        en: 'Near the station, there is a quiet traditional cafe.',
        vi: 'Gần nhà ga có một quán cà phê cổ điển yên tĩnh.',
      },
      {
        segments: [
          { text: '私', rt: 'わたし' },
          { text: 'は' },
          { text: '毎朝', rt: 'まいあさ' },
          { text: '、そこで' },
          { text: '温', rt: 'あたた' },
          { text: 'かいコーヒーを' },
          { text: '飲', rt: 'の' },
          { text: 'みます。' },
        ],
        plain: '私は毎朝、そこで温かいコーヒーを飲みます。',
        en: 'Every morning, I drink hot coffee there.',
        vi: 'Mỗi sáng tôi uống cà phê nóng ở đó.',
      },
      {
        segments: [
          { text: '窓際', rt: 'まどぎわ' },
          { text: 'の' },
          { text: '席', rt: 'せき' },
          { text: 'で' },
          { text: '日本語', rt: 'にほんご' },
          { text: 'の' },
          { text: '本', rt: 'ほん' },
          { text: 'を' },
          { text: '読', rt: 'よ' },
          { text: 'むのが' },
          { text: '好', rt: 'す' },
          { text: 'きです。' },
        ],
        plain: '窓際の席で日本語の本を読むのが好きです。',
        en: 'I love reading Japanese books at a window seat.',
        vi: 'Tôi thích đọc sách tiếng Nhật ở chỗ ngồi cạnh cửa sổ.',
      },
    ],
    questions: [
      {
        id: 'cafe-q1',
        prompt: 'Where is the quiet traditional cafe located?',
        promptVi: 'Quán cà phê yên tĩnh nằm ở đâu?',
        options: [
          { id: 'near_station', label: '駅の近く (Near the station)' },
          { id: 'inside_park', label: '公園の中 (Inside the park)' },
          { id: 'near_school', label: '大学の隣 (Next to the university)' },
        ],
        correctId: 'near_station',
        explanation: 'Sentence 1 says: 駅の近くに静かな喫茶店があります。',
        explanationVi: 'Câu 1 nêu rõ: 駅の近くに静かな喫茶店があります (Gần nhà ga có quán cà phê yên tĩnh).',
      },
      {
        id: 'cafe-q2',
        prompt: 'What does the writer drink there every morning?',
        promptVi: 'Mỗi sáng tác giả uống gì ở quán đó?',
        options: [
          { id: 'iced_tea', label: '冷たい紅茶 (Iced black tea)' },
          { id: 'hot_coffee', label: '温かいコーヒー (Hot coffee)' },
          { id: 'matcha', label: 'おいしい抹茶 (Delicious matcha)' },
        ],
        correctId: 'hot_coffee',
        explanation: 'Sentence 2 says: 私は毎朝、そこで温かいコーヒーを飲みます。',
        explanationVi: 'Câu 2 cho biết: Mỗi sáng tôi uống cà phê nóng (温かいコーヒー) ở đó.',
      },
      {
        id: 'cafe-q3',
        prompt: 'Where does the writer like to sit, and what do they like doing there?',
        promptVi: 'Tác giả thích ngồi ở vị trí nào và làm gì ở đó?',
        options: [
          { id: 'window_read', label: '窓際の席で日本語の本を読むこと (Window seat; reading Japanese books)' },
          { id: 'counter_talk', label: '入口の席で友達と話すこと (Entrance seat; chatting with friends)' },
          { id: 'window_write', label: '窓際の席で手紙を書くこと (Window seat; writing letters)' },
        ],
        correctId: 'window_read',
        explanation: 'Sentence 3 says: 窓際の席で日本語の本を読むのが好きです。',
        explanationVi: 'Câu 3: Thích đọc sách tiếng Nhật ở chỗ ngồi cạnh cửa sổ (窓際の席).',
      },
    ],
  },
];

export function ReadingLibraryView() {
  const {
    activeLessonNumber,
    setActiveLessonNumber,
    speakJapanese,
    showFurigana,
    toggleFurigana,
    lessonStats,
    toggleCoreItemCompleted,
    recordLessonSkillProgress,
    recordSkillMistake,
    uiLocale,
    t,
  } = useKoto();
  const isVi = uiLocale === 'vi';
  const { meta, pack, loading } = useMinnaLesson(activeLessonNumber);
  const [sourceMode, setSourceMode] = useState<'minna' | 'classic'>('minna');
  const [showTranslations, setShowTranslations] = useState(true);
  const [selectedByLesson, setSelectedByLesson] = useState<
    Record<number, Record<string, string>>
  >({});
  const [selectedPassageIdxByLesson, setSelectedPassageIdxByLesson] = useState<
    Record<number, number>
  >({});
  const [classicAnswers, setClassicAnswers] = useState<Record<string, string>>({});

  const passage = READING_PASSAGES[0];
  const lessonPassages = useMemo(() => (pack ? getLessonReadings(pack) : []), [pack]);
  const rawPassageIdx = selectedPassageIdxByLesson[activeLessonNumber] ?? 0;
  const activePassageIdx =
    rawPassageIdx >= 0 && rawPassageIdx < lessonPassages.length ? rawPassageIdx : 0;
  const activePassage = lessonPassages[activePassageIdx] ?? pack?.reading ?? null;

  const readingQuestions = useMemo(
    () => (activePassage ? getReadingQuestions(activePassage) : []),
    [activePassage]
  );
  const coreReadingQuestions = useMemo(
    () => (pack ? getCoreReadingQuestions(pack) : []),
    [pack]
  );

  const savedStat = lessonStats[String(activeLessonNumber)];
  const completedReadingIds = useMemo(
    () => new Set(savedStat?.readingCompletedIds ?? []),
    [savedStat?.readingCompletedIds]
  );
  const activeReadingAnswers = useMemo(() => {
    const fromSaved: Record<string, string> = {
      ...(savedStat?.readingChoice ? { q1: savedStat.readingChoice } : {}),
      ...(savedStat?.readingAnswers ?? {}),
    };
    return {
      ...fromSaved,
      ...(selectedByLesson[activeLessonNumber] ?? {}),
    };
  }, [savedStat, selectedByLesson, activeLessonNumber]);

  const answeredCount = readingQuestions.filter(
    (q) => Boolean(activeReadingAnswers[q.id])
  ).length;
  const correctCount = readingQuestions.filter(
    (q) => activeReadingAnswers[q.id] === q.correctId
  ).length;

  const classicAnsweredCount = passage.questions.filter(
    (q) => Boolean(classicAnswers[q.id])
  ).length;
  const classicCorrectCount = passage.questions.filter(
    (q) => classicAnswers[q.id] === q.correctId
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
            {t(
              '読解アーカイブ · Thư viện Đọc hiểu phân cấp',
              '読解アーカイブ · Graded Reader Immersion'
            )}
          </div>
          <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
            {t('Đọc hiểu & Thư viện bài đọc', 'Reading & Library')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-on-surface/15 bg-surface-container-low p-0.5">
            <button
              type="button"
              onClick={() => setSourceMode('minna')}
              className={`px-3 py-1 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                sourceMode === 'minna'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t(`Bài học (L01–${AVAILABLE_LESSONS_COUNT})`, `Curriculum (L01–${AVAILABLE_LESSONS_COUNT})`)}
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('classic')}
              className={`px-3 py-1 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                sourceMode === 'classic'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('Bài đọc: Quán cà phê Tokyo', 'Graded Reader: Tokyo Cafe')}
            </button>
          </div>
          <button
            type="button"
            onClick={toggleFurigana}
            className="px-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant/30 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {showFurigana
              ? t('Ẩn Furigana', 'Hide Furigana')
              : t('Hiện Furigana', 'Show Furigana')}
          </button>
          <button
            type="button"
            onClick={() => setShowTranslations((v) => !v)}
            className="px-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant/30 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {showTranslations
              ? t('Ẩn bản dịch', 'Hide VI · EN')
              : t('Hiện bản dịch', 'Show VI · EN')}
          </button>
        </div>
      </div>

      {sourceMode === 'minna' ? (
        <div className="space-y-5">
          <LessonSwitcherBar showSkillLinks showCompleteToggle={false} />

          {meta.status === 'coming-soon' ? (
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-sm bg-secondary-fixed text-secondary font-mono text-[11px] font-bold">
                  {t('JLPT N4 · DỰ KIẾN CHẶNG 2', 'JLPT N4 · MILESTONE 2 PREVIEW')}
                </span>
                <span className="text-xs font-mono text-outline">
                  {t('Bài', 'Lesson')} {String(meta.lessonNumber).padStart(2, '0')}
                </span>
              </div>
              <div>
                <h2 className="font-serif text-2xl font-bold text-on-surface">
                  {meta.titleJp} — {isVi ? meta.titleVi : meta.titleEn}
                </h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  {isVi ? meta.titleEn : meta.titleVi}
                </p>
              </div>
              <p className="text-xs text-outline leading-relaxed">
                {t(
                  `Toàn bộ ${AVAILABLE_LESSONS_COUNT} bài đọc phân cấp N5 (B01–25), N4 (B26–50), N3 (B51–74), N2 (B75–90) và N1 (B91–102) hiện đã mở khóa đầy đủ.`,
                  `All ${AVAILABLE_LESSONS_COUNT} graded reading passages across N5 (L01–25), N4 (L26–50), N3 (L51–74), N2 (L75–90), and N1 (L91–102) are unlocked and ready for study.`
                )}
              </p>
              <button
                type="button"
                onClick={() => setActiveLessonNumber(AVAILABLE_LESSONS_COUNT)}
                className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
              >
                {t(`Mở Bài ${AVAILABLE_LESSONS_COUNT} (Tổng kết N1)`, `Open Lesson ${AVAILABLE_LESSONS_COUNT} (N1 Capstone)`)}
              </button>
            </div>
          ) : loading || !pack || !activePassage ? (
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-10 flex items-center justify-center gap-3 text-sm text-outline">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>
                {t(
                  `Đang tải bài đọc Bài ${String(meta.lessonNumber).padStart(2, '0')}...`,
                  `Loading Lesson ${String(meta.lessonNumber).padStart(2, '0')} Reading Passage...`
                )}
              </span>
            </div>
          ) : (
            <div className="space-y-5">
              {lessonPassages.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-3">
                  <div className="text-xs font-mono text-outline">
                    {t(
                      `Bài ${String(meta.lessonNumber).padStart(2, '0')} · ${lessonPassages.length} bài đọc`,
                      `Lesson ${String(meta.lessonNumber).padStart(2, '0')} · ${lessonPassages.length} Passages`
                    )}
                  </div>
                  <div
                    role="group"
                    aria-label={t('Chọn bài đọc', 'Select reading passage')}
                    className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10"
                  >
                    {lessonPassages.map((p, idx) => {
                      const isDeepPassage = (p.tier ?? (idx === 0 ? 'core' : 'deep')) === 'deep';
                      return (
                        <button
                          key={`${meta.lessonNumber}-p-${idx}`}
                          type="button"
                          onClick={() =>
                            setSelectedPassageIdxByLesson((prev) => ({
                              ...prev,
                              [activeLessonNumber]: idx,
                            }))
                          }
                          className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap shrink-0 tabular-nums ${
                            activePassageIdx === idx
                              ? 'bg-surface-container-lowest text-primary border-on-surface/15'
                              : 'text-on-surface-variant hover:text-on-surface border-transparent'
                          }`}
                        >
                          {isDeepPassage
                            ? t(`Bài đọc ${idx + 1} · Luyện sâu (Deep)`, `Passage ${idx + 1} · Deep`)
                            : t(`Bài đọc ${idx + 1} · Cốt lõi`, `Passage ${idx + 1} · Core`)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant/15 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-primary shrink-0" />
                      <h2 className="font-serif text-xl font-bold text-on-surface">
                        {activePassage.title}
                      </h2>
                    </div>
                    <p className="text-xs text-on-surface-variant">
                      {isVi
                        ? `${activePassage.titleVi} · ${activePassage.titleEn}`
                        : `${activePassage.titleEn} · ${activePassage.titleVi}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-tertiary font-bold">
                      {meta.jlpt} · L{String(meta.lessonNumber).padStart(2, '0')}
                      {activePassage.tier === 'deep' ? ` · ${t('Luyện sâu', 'Deep')}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(
                          activePassage.sentences.map((s) => s.plain).join(' '),
                          0.95,
                          activePassage.audioUrl
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary-fixed/60 text-primary text-xs font-semibold hover:bg-primary-fixed cursor-pointer whitespace-nowrap"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t('Nghe toàn bài đọc', 'Play Full Passage')}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {activePassage.sentences.map((s, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="font-serif text-xl leading-[2.2em] text-on-surface">
                          <RubyText segments={s.segments} />
                        </div>
                        {showTranslations && (
                          <div className="space-y-0.5">
                            <p className="text-[11px] font-mono text-outline romaji-sub">
                              {s.romaji}
                            </p>
                            {isVi ? (
                              <>
                                <p className="text-xs text-on-surface font-medium">{s.vi}</p>
                                <p className="text-xs text-on-surface-variant">{s.en}</p>
                              </>
                            ) : (
                              <>
                                <p className="text-xs text-on-surface font-medium">{s.en}</p>
                                <p className="text-xs text-on-surface-variant">{s.vi}</p>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(s.plain, 1.0)}
                        className="p-2 rounded-md bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary shrink-0 cursor-pointer"
                        aria-label={t('Nghe câu này', 'Listen to sentence')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comprehension Check */}
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/15 pb-3.5">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-secondary font-bold">
                      {t('読解チェック · Kiểm tra Đọc hiểu', '読解チェック · Reading Comprehension')}
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {t(
                        `Hoàn thành ${readingQuestions.length} câu hỏi dựa trên nội dung bài đọc Bài ${String(meta.lessonNumber).padStart(2, '0')}.`,
                        `Answer all ${readingQuestions.length} comprehension questions based on Lesson ${String(meta.lessonNumber).padStart(2, '0')}.`
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-sm bg-surface-container-low border border-on-surface/10 text-[11px] font-mono text-on-surface tabular-nums">
                      {t('Đã làm', 'Answered')} {answeredCount}/{readingQuestions.length}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-sm text-[11px] font-mono font-bold tabular-nums ${
                        answeredCount > 0 && correctCount === readingQuestions.length
                          ? 'bg-tertiary-fixed text-tertiary'
                          : 'bg-primary-fixed/50 text-primary'
                      }`}
                    >
                      {t('Đúng', 'Correct')} {correctCount}/{readingQuestions.length}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {readingQuestions.map((q, qIdx) => {
                    const selectedForQ = activeReadingAnswers[q.id] ?? null;
                    const isQCorrect = selectedForQ === q.correctId;
                    const isCoreReadingItem =
                      (activePassage?.tier ?? 'core') === 'core' &&
                      (q.tier ?? 'core') === 'core';
                    const isQDone =
                      completedReadingIds.has(q.id) || (selectedForQ !== null && isQCorrect);
                    const promptText = isVi && q.promptVi ? q.promptVi : q.prompt;
                    const explanationText =
                      isVi && q.explanationVi ? q.explanationVi : q.explanation;

                    return (
                      <div
                        key={q.id}
                        className="p-4 sm:p-5 rounded-md bg-surface-container-low/70 border border-outline-variant/20 flex flex-col justify-between gap-3.5"
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-on-surface/10 text-secondary font-bold">
                              {t(`Câu ${qIdx + 1}`, `Question ${qIdx + 1}`)}
                            </span>
                            <div className="flex items-center gap-2">
                              {selectedForQ !== null && (
                                <span
                                  className={`text-[10px] font-mono font-bold ${
                                    isQCorrect ? 'text-tertiary' : 'text-error'
                                  }`}
                                >
                                  {isQCorrect
                                    ? t('正解 · Chính xác', '正解 · Correct')
                                    : t('要復習 · Chưa đúng', '要復習 · Try again')}
                                </span>
                              )}
                              {isCoreReadingItem && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleCoreItemCompleted(activeLessonNumber, 'reading', q.id)
                                  }
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                    isQDone
                                      ? 'bg-tertiary-fixed/40 border-tertiary/40 text-tertiary'
                                      : 'bg-surface-container-lowest border-on-surface/12 text-outline hover:text-on-surface hover:border-primary/40'
                                  }`}
                                >
                                  {isQDone ? (
                                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <Circle className="w-3 h-3 shrink-0" />
                                  )}
                                  <span>
                                    {isQDone
                                      ? t('Đã xong', 'Done')
                                      : t('Đánh dấu đã hiểu', 'Mark Done')}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-on-surface leading-snug">
                              {promptText}
                            </p>
                            {isVi && q.promptVi && (
                              <p className="text-[11px] text-outline">{q.prompt}</p>
                            )}
                          </div>

                          <div className="space-y-2">
                            {q.options.map((opt) => {
                              const isSelected = selectedForQ === opt.id;
                              const isCorrectOpt = opt.id === q.correctId;
                              let cls =
                                'bg-surface-container-lowest border-on-surface/12 text-on-surface hover:border-primary/40';
                              if (selectedForQ !== null) {
                                if (isCorrectOpt) {
                                  cls =
                                    'bg-tertiary-fixed/40 border-tertiary text-tertiary font-semibold';
                                } else if (isSelected) {
                                  cls =
                                    'bg-error-container border-error text-on-error-container';
                                }
                              }
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => {
                                    const nextLessonAnswers = {
                                      ...activeReadingAnswers,
                                      [q.id]: opt.id,
                                    };
                                    setSelectedByLesson((prev) => ({
                                      ...prev,
                                      [activeLessonNumber]: nextLessonAnswers,
                                    }));
                                    const readingCorrectKeys = Object.fromEntries(
                                      (coreReadingQuestions.length > 0
                                        ? coreReadingQuestions
                                        : readingQuestions
                                      ).map((rq) => [rq.id, rq.correctId])
                                    );
                                    recordLessonSkillProgress(activeLessonNumber, {
                                      readingAnswers: nextLessonAnswers,
                                      readingCorrectKeys,
                                      readingTotal:
                                        coreReadingQuestions.length || readingQuestions.length,
                                    });
                                    if (opt.id !== q.correctId) {
                                      const correctOpt = q.options.find(
                                        (o) => o.id === q.correctId
                                      );
                                      recordSkillMistake({
                                        key: `reading-L${activeLessonNumber}-${q.id}`,
                                        front: q.promptJp ?? q.prompt,
                                        reading: correctOpt?.label ?? '',
                                        meaning: q.prompt,
                                        lesson: activeLessonNumber,
                                        jlpt: meta.jlpt,
                                        kind: 'vocab',
                                        context:
                                          isVi && q.explanationVi
                                            ? q.explanationVi
                                            : q.explanation,
                                      });
                                    }
                                  }}
                                  className={`w-full p-2.5 sm:p-3 rounded-md border text-left text-xs transition-colors cursor-pointer ${cls}`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {selectedForQ !== null && (
                          <div
                            className={`p-3 rounded-md border text-xs leading-relaxed ${
                              isQCorrect
                                ? 'bg-tertiary-fixed/25 border-tertiary/30 text-on-surface'
                                : 'bg-primary-fixed/25 border-primary/30 text-on-surface'
                            }`}
                          >
                            <span className="font-bold mr-1.5">
                              {isQCorrect
                                ? t('Giải thích:', 'Explanation:')
                                : t('Lưu ý:', 'Note:')}
                            </span>
                            {explanationText}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <GuidedNextStepBar currentRoute="reading-and-library" />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/15 pb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                <h2 className="font-serif text-xl font-bold text-on-surface">
                  {isVi ? passage.titleVi : passage.titleEn}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-1 rounded bg-tertiary-fixed text-tertiary font-bold">
                  {passage.level}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speakJapanese(
                      passage.sentences.map((s) => s.plain).join(' '),
                      0.95
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary-fixed/60 text-primary text-xs font-semibold hover:bg-primary-fixed cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t('Nghe toàn bài đọc', 'Play Full Passage')}</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {passage.sentences.map((s, i) => (
                <div
                  key={i}
                  className="p-4 rounded-md bg-surface-container-low border border-outline-variant/15 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="font-serif text-xl leading-loose text-on-surface">
                      <RubyText segments={s.segments} />
                    </div>
                    {showTranslations && (
                      <p className="text-xs text-on-surface-variant">{isVi ? s.vi : s.en}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakJapanese(s.plain)}
                    className="p-2 rounded-lg bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary shrink-0 cursor-pointer"
                    aria-label={t('Nghe câu này', 'Listen to sentence')}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/12 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/15 pb-3.5">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-secondary font-bold">
                  {t('読解チェック · Kiểm tra Đọc hiểu', '読解チェック · Reading Comprehension')}
                </div>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {t(
                    `Trả lời ${passage.questions.length} câu hỏi hiểu nội dung bài đọc Quán cà phê Tokyo.`,
                    `Answer all ${passage.questions.length} questions on Tokyo’s Little Retro Cafe.`
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-sm bg-surface-container-low border border-on-surface/10 text-[11px] font-mono text-on-surface tabular-nums">
                  {t('Đã làm', 'Answered')} {classicAnsweredCount}/{passage.questions.length}
                </span>
                <span className="px-2.5 py-1 rounded-sm bg-primary-fixed/50 text-primary text-[11px] font-mono font-bold tabular-nums">
                  {t('Đúng', 'Correct')} {classicCorrectCount}/{passage.questions.length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {passage.questions.map((q, qIdx) => {
                const selectedForQ = classicAnswers[q.id] ?? null;
                const isQCorrect = selectedForQ === q.correctId;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-md bg-surface-container-low/70 border border-outline-variant/20 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-xs bg-surface-container-lowest border border-on-surface/10 text-secondary font-bold">
                        {t(`Câu ${qIdx + 1}`, `Question ${qIdx + 1}`)}
                      </span>
                      <p className="text-sm font-semibold text-on-surface">
                        {isVi && q.promptVi ? q.promptVi : q.prompt}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt) => {
                          const isSelected = selectedForQ === opt.id;
                          const isCorrectOpt = opt.id === q.correctId;
                          let cls =
                            'bg-surface-container-lowest border-on-surface/12 text-on-surface hover:border-primary/40';
                          if (selectedForQ !== null) {
                            if (isCorrectOpt) {
                              cls =
                                'bg-tertiary-fixed/40 border-tertiary text-tertiary font-semibold';
                            } else if (isSelected) {
                              cls = 'bg-error-container border-error text-on-error-container';
                            }
                          }
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setClassicAnswers((prev) => ({ ...prev, [q.id]: opt.id }));
                                if (opt.id !== q.correctId) {
                                  const correctOpt = q.options.find(
                                    (o) => o.id === q.correctId
                                  );
                                  recordSkillMistake({
                                    key: `reading-classic-${q.id}`,
                                    front: q.prompt,
                                    reading: correctOpt?.label ?? '',
                                    meaning: isVi && q.promptVi ? q.promptVi : q.prompt,
                                    lesson: 1,
                                    jlpt: 'N5',
                                    kind: 'vocab',
                                    context:
                                      isVi && q.explanationVi
                                        ? q.explanationVi
                                        : q.explanation,
                                  });
                                }
                              }}
                              className={`w-full p-2.5 rounded-md border text-left text-xs transition-colors cursor-pointer ${cls}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {selectedForQ !== null && (
                      <div
                        className={`p-3 rounded-md border text-xs leading-relaxed ${
                          isQCorrect
                            ? 'bg-tertiary-fixed/25 border-tertiary/30 text-on-surface'
                            : 'bg-primary-fixed/25 border-primary/30 text-on-surface'
                        }`}
                      >
                        {isVi && q.explanationVi ? q.explanationVi : q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. Writing & Composition Lab (Lesson L01-L25 Contextualized Prompts)
 * ========================================================================== */
function evaluateLocalWritingSelfCheck(
  draftText: string,
  targetGrammar: string[],
  suggestedVocab: string[]
) {
  const clean = draftText.trim();
  const hasJapanese = /[\u3040-\u30ff\u4e00-\u9faf]/.test(clean);
  const lengthOk = clean.length >= 6 && hasJapanese;

  const grammarTokens = targetGrammar
    .flatMap((pattern) =>
      pattern
        .replace(/[〜～／/・\s]/g, ' ')
        .split(' ')
        .map((s) => s.trim())
        .filter((s) => s.length >= 1)
    )
    .filter((tok, idx, arr) => arr.indexOf(tok) === idx);

  const matchedGrammarTokens = grammarTokens.filter((tok) => clean.includes(tok));
  const matchedVocab = suggestedVocab.filter((w) => clean.includes(w));
  const hasPoliteEnding = /(です|ます|ません|でした|ました|じゃありません|か|。)$/.test(clean);

  const grammarRatio =
    grammarTokens.length > 0 ? matchedGrammarTokens.length / grammarTokens.length : 1;
  const vocabRatio =
    suggestedVocab.length > 0 ? matchedVocab.length / suggestedVocab.length : 1;

  const score = Math.min(
    95,
    Math.round(
      (lengthOk ? 35 : 10) +
        grammarRatio * 35 +
        Math.min(1, vocabRatio * 1.5) * 15 +
        (hasPoliteEnding ? 15 : 5)
    )
  );

  return {
    lengthOk,
    hasPoliteEnding,
    matchedGrammarTokens,
    grammarTokens,
    matchedVocab,
    targetGrammarUsed: lengthOk && (grammarTokens.length === 0 || matchedGrammarTokens.length > 0),
    score,
  };
}

export function WritingCompositionView() {
  const {
    activeLessonNumber,
    speakJapanese,
    uiLocale,
    t,
    writingSubmissions,
    saveWritingSubmission,
    deleteWritingSubmission,
    lessonStats,
    geminiKeyActive,
    setGeminiKeyModalOpen,
    showToast,
  } = useKoto();
  const isVi = uiLocale === 'vi';
  const clampedLesson = Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, activeLessonNumber));
  const prompts = useMemo(
    () => getLessonWritingPrompts(clampedLesson),
    [clampedLesson]
  );

  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const safePromptIdx = Math.min(selectedPromptIdx, Math.max(0, prompts.length - 1));
  const activePrompt = prompts[safePromptIdx] ?? prompts[0];
  const [historyFilter, setHistoryFilter] = useState<'lesson' | 'all'>('lesson');

  const [draftsByPromptId, setDraftsByPromptId] = useState<Record<string, string>>({});
  const draft = draftsByPromptId[activePrompt.id] ?? '';
  const [localCheckPromptId, setLocalCheckPromptId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultByPromptId, setResultByPromptId] = useState<
    Record<
      string,
      {
        naturalnessScore: number;
        targetGrammarUsed: boolean;
        grammarCheckNote: string;
        correctedJapanese: string;
        romaji: string;
        feedback: string;
        keyTakeaway: string;
      }
    >
  >({});

  const result = resultByPromptId[activePrompt.id] ?? null;
  const savedWritingIds = useMemo(
    () =>
      new Set([
        ...(lessonStats[String(clampedLesson)]?.writingCompletedIds ?? []),
        ...writingSubmissions
          .filter((item) => item.lessonNumber === clampedLesson)
          .map((item) => item.promptId),
      ]),
    [lessonStats, writingSubmissions, clampedLesson]
  );

  const localSelfCheck = useMemo(
    () =>
      evaluateLocalWritingSelfCheck(
        draft,
        activePrompt.targetGrammar,
        activePrompt.suggestedVocab
      ),
    [draft, activePrompt.targetGrammar, activePrompt.suggestedVocab]
  );

  const filteredArchive = useMemo(() => {
    if (historyFilter === 'all') return writingSubmissions;
    return writingSubmissions.filter((item) => item.lessonNumber === clampedLesson);
  }, [writingSubmissions, historyFilter, clampedLesson]);

  const setDraftForActive = (val: string) => {
    setDraftsByPromptId((prev) => ({
      ...prev,
      [activePrompt.id]: val,
    }));
  };

  const submitEvaluate = async () => {
    if (!geminiKeyActive) {
      setGeminiKeyModalOpen(true);
      return;
    }
    const cleanDraft = draft.trim();
    if (!cleanDraft || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await postSenseiApi<{
        naturalnessScore: number;
        targetGrammarUsed: boolean;
        grammarCheckNote: string;
        correctedJapanese: string;
        romaji: string;
        feedback: string;
        keyTakeaway: string;
      }>(
        {
          action: 'writing_evaluate',
          jlptLevel: getLessonMeta(activePrompt.lesson).jlpt,
          lessonNumber: activePrompt.lesson,
          requiredGrammar: activePrompt.targetGrammar,
          uiLocale,
          message: cleanDraft,
        },
        uiLocale
      );
      if (!ok) {
        setError(
          data.error ||
            t('Không thể chấm bài viết lúc này.', 'Could not evaluate composition.')
        );
      } else {
        setResultByPromptId((prev) => ({
          ...prev,
          [activePrompt.id]: data,
        }));
        saveWritingSubmission({
          lessonNumber: activePrompt.lesson,
          promptId: activePrompt.id,
          promptTitle: activePrompt.title,
          submissionText: cleanDraft,
          correctedJapanese: data.correctedJapanese ?? '',
          romaji: data.romaji ?? '',
          naturalnessScore: Number(data.naturalnessScore) || 0,
          targetGrammarUsed: Boolean(data.targetGrammarUsed),
          grammarCheckNote: data.grammarCheckNote ?? '',
          feedback: data.feedback ?? '',
          keyTakeaway: data.keyTakeaway ?? '',
          uiLocale,
        });
      }
    } catch {
      setError(
        t('Lỗi mạng khi gọi Google Gemini API.', 'Network error calling Google Gemini API.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitEvaluate();
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
          {t(
            `作文添削スタジオ · Luyện viết câu bám sát ngữ pháp từng bài (L01–${AVAILABLE_LESSONS_COUNT})`,
            `作文添削スタジオ · Lesson-Anchored Grammar Composition (L01–${AVAILABLE_LESSONS_COUNT})`
          )}
        </div>
        <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
          {t('Luyện Viết & Sửa Câu Nhật–Việt', 'Writing & Composition')}
        </h1>
      </div>

      <LessonSwitcherBar showSkillLinks showCompleteToggle={false} />

      {/* Lesson Prompt Switcher */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {prompts.map((p, idx) => {
          const selected = p.id === activePrompt.id;
          const evaluated = Boolean(resultByPromptId[p.id]) || savedWritingIds.has(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedPromptIdx(idx);
                setError(null);
              }}
              className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                selected
                  ? 'bg-primary-fixed/20 border-primary'
                  : 'bg-surface-container-lowest border-on-surface/10 hover:border-primary/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase">
                <span className="text-primary font-bold">
                  {t('Bài', 'Lesson')} {String(p.lesson).padStart(2, '0')} · {t('Đề', 'Task')}{' '}
                  {idx + 1}
                </span>
                {evaluated && (
                  <span className="inline-flex items-center gap-1 text-tertiary font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{t('Đã chấm', 'Checked')}</span>
                  </span>
                )}
              </div>
              <div className="font-serif text-base font-bold text-on-surface mt-1">
                {p.title}
              </div>
              <div className="text-xs font-mono text-secondary mt-1.5">
                {t('Bắt buộc dùng:', 'Required:')} {p.targetGrammar.join(' · ')}
              </div>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleEvaluate}
        className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4 max-w-4xl"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              <PenTool className="w-4 h-4" />
              <span>{activePrompt.title}</span>
            </span>
            <span className="text-[10px] font-mono text-outline uppercase">
              {t('Mẫu câu yêu cầu:', 'Target Patterns:')} {activePrompt.targetGrammar.join(' / ')}
            </span>
          </div>
          {isVi ? (
            <>
              <p className="text-sm font-medium text-on-surface leading-relaxed">
                {activePrompt.instructionVi}
              </p>
              <p className="text-xs text-on-surface-variant">{activePrompt.instructionEn}</p>
            </>
          ) : (
            <>
              <p className="text-sm text-on-surface leading-relaxed">
                {activePrompt.instructionEn}
              </p>
              <p className="text-xs text-on-surface-variant">{activePrompt.instructionVi}</p>
            </>
          )}
        </div>

        {/* Clickable Lesson Vocab Bank */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-mono uppercase text-outline mr-1">
            {t('Từ vựng gợi ý:', 'Lesson Vocab:')}
          </span>
          {activePrompt.suggestedVocab.map((word) => (
            <button
              key={word}
              type="button"
              onClick={() =>
                setDraftForActive(draft ? `${draft}${word}` : word)
              }
              className="px-2.5 py-1 rounded-xs bg-surface-container-low border border-on-surface/10 font-serif text-xs text-on-surface hover:border-primary/40 cursor-pointer"
            >
              + {word}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setDraftForActive(activePrompt.sampleStarter)}
            className="ml-auto text-[11px] font-mono text-secondary hover:underline cursor-pointer"
          >
            {t('Chèn khung câu mẫu', 'Insert Model Starter')}
          </button>
        </div>

        <textarea
          rows={4}
          value={draft}
          onChange={(e) => setDraftForActive(e.target.value)}
          className="w-full p-4 rounded-md bg-surface-container-low border border-outline-variant/30 font-serif text-lg outline-none focus:border-primary"
          placeholder={t(
            `Viết 1–3 câu tiếng Nhật có sử dụng ${activePrompt.targetGrammar.join(' / ')}...`,
            `Write 1–3 sentences using ${activePrompt.targetGrammar.join(' / ')}...`
          )}
        />

        {!geminiKeyActive ? (
          <div className="space-y-3">
            <div className="p-4 rounded-md bg-surface-container border border-dashed border-on-surface/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-outline">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {t(
                    'Chưa bật Gemini API Key — Bạn vẫn có thể tự kiểm tra mẫu câu & lưu bài ngay bên dưới, hoặc nhập Key để Sensei AI sửa chi tiết.',
                    'Gemini API key inactive — You can still run Local Pattern Self-Check & save your draft below, or enter a key for AI Sensei critique.'
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setGeminiKeyModalOpen(true)}
                className="px-4 py-2 rounded-md bg-surface-container-lowest border border-on-surface/20 hover:border-primary/50 text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5 text-primary" />
                <span>{t('Nhập Key kích hoạt AI Sensei', 'Enter Key to Unlock')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!draft.trim()}
                onClick={() => {
                  setLocalCheckPromptId(activePrompt.id);
                  saveWritingSubmission({
                    lessonNumber: activePrompt.lesson,
                    promptId: activePrompt.id,
                    promptTitle: activePrompt.title,
                    submissionText: draft.trim(),
                    correctedJapanese: activePrompt.sampleStarter,
                    romaji: '',
                    naturalnessScore: localSelfCheck.score,
                    targetGrammarUsed: localSelfCheck.targetGrammarUsed,
                    grammarCheckNote: t(
                      `[Tự kiểm tra cục bộ] Khớp ${localSelfCheck.matchedGrammarTokens.length}/${localSelfCheck.grammarTokens.length} thành phần ngữ pháp · ${localSelfCheck.matchedVocab.length}/${activePrompt.suggestedVocab.length} từ gợi ý.`,
                      `[Local Self-Check] Matched ${localSelfCheck.matchedGrammarTokens.length}/${localSelfCheck.grammarTokens.length} grammar tokens · ${localSelfCheck.matchedVocab.length}/${activePrompt.suggestedVocab.length} suggested words.`
                    ),
                    feedback: t(
                      'Đã lưu bản viết theo chế độ tự kiểm tra không cần AI. Hãy đối chiếu với câu mẫu bên cạnh.',
                      'Saved under offline Self-Check mode. Compare your sentence against the model pattern.'
                    ),
                    keyTakeaway: `${activePrompt.targetGrammar.join(' · ')}`,
                    uiLocale,
                  });
                  showToast(
                    t(
                      `Đã tự kiểm tra & lưu bài viết Bài ${String(activePrompt.lesson).padStart(2, '0')}.`,
                      `Saved self-checked writing for Lesson ${String(activePrompt.lesson).padStart(2, '0')}.`
                    )
                  );
                }}
                className="px-4 py-2.5 rounded-md bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('Tự kiểm tra mẫu câu & Lưu bài', 'Self-Check Pattern & Save')}</span>
              </button>
            </div>

            {(localCheckPromptId === activePrompt.id || draft.trim().length > 0) && (
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-secondary">
                    {t('Kiểm tra nhanh cấu trúc (Offline)', 'Quick Structure Check (Offline)')}
                  </span>
                  <span className="font-mono font-bold text-on-surface tabular-nums">
                    {t('Ước lượng khớp mẫu:', 'Pattern Match:')} {localSelfCheck.score}%
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                    <span className="text-outline">{t('Độ dài câu:', 'Sentence length:')}</span>{' '}
                    <strong className={localSelfCheck.lengthOk ? 'text-tertiary' : 'text-error'}>
                      {localSelfCheck.lengthOk ? t('Đạt', 'OK') : t('Quá ngắn', 'Too short')}
                    </strong>
                  </div>
                  <div className="p-2 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                    <span className="text-outline">{t('Ngữ pháp yêu cầu:', 'Target grammar:')}</span>{' '}
                    <strong
                      className={localSelfCheck.targetGrammarUsed ? 'text-tertiary' : 'text-error'}
                    >
                      {localSelfCheck.matchedGrammarTokens.length}/
                      {Math.max(1, localSelfCheck.grammarTokens.length)}
                    </strong>
                  </div>
                  <div className="p-2 rounded-sm bg-surface-container-lowest border border-on-surface/10">
                    <span className="text-outline">{t('Từ gợi ý đã dùng:', 'Suggested vocab:')}</span>{' '}
                    <strong className="text-on-surface">
                      {localSelfCheck.matchedVocab.length}/{activePrompt.suggestedVocab.length}
                    </strong>
                  </div>
                </div>
                <div className="p-2.5 rounded-sm bg-surface-container-lowest border border-on-surface/10 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-outline block">
                      {t('Câu mẫu tham khảo:', 'Model Reference:')}
                    </span>
                    <span className="font-serif text-sm font-bold text-on-surface">
                      {activePrompt.sampleStarter}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakJapanese(activePrompt.sampleStarter)}
                    className="p-1.5 rounded-sm border border-on-surface/10 text-secondary hover:text-primary shrink-0 cursor-pointer"
                    aria-label={t('Nghe câu mẫu', 'Play model sentence')}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            type="submit"
            disabled={loading || !draft.trim()}
            className="px-5 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {t('Đang chấm ngữ pháp & độ tự nhiên...', 'Evaluating Grammar & Style...')}
                </span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>{t('Nộp bài cho Sensei sửa', 'Submit for Sensei Critique')}</span>
              </>
            )}
          </button>
        )}

        {error && (
          <div className="p-3.5 rounded-md bg-error-container/50 border border-error/30 text-xs text-on-error-container space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <span className="font-medium leading-relaxed">{error}</span>
              <button
                type="button"
                onClick={submitEvaluate}
                disabled={loading || !draft.trim()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-error/40 text-on-surface font-semibold hover:border-primary shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{t('Thử lại', 'Retry (再試行)')}</span>
              </button>
            </div>
            <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-on-surface space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-secondary font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {t(
                    `Gợi ý tự kiểm tra (Bài ${String(activePrompt.lesson).padStart(2, '0')})`,
                    `Self-Check Guide (Lesson ${String(activePrompt.lesson).padStart(2, '0')})`
                  )}
                </span>
              </div>
              <p className="text-[11px] text-on-surface-variant leading-relaxed">
                {t('Kiểm tra bạn đã dùng đúng ', 'Verify you included ')}
                <strong>{activePrompt.targetGrammar.join(' / ')}</strong>{' '}
                {t('và đối chiếu câu mẫu: ', 'and reference the model pattern: ')}
                <span className="font-serif text-on-surface">{activePrompt.sampleStarter}</span>
              </p>
            </div>
          </div>
        )}

        {result && (
          <div className="p-5 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-secondary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('Nhận xét từ AI Sensei', 'Sensei Evaluation')}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold ${
                    result.targetGrammarUsed ? 'text-tertiary' : 'text-error'
                  }`}
                >
                  {result.targetGrammarUsed ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {result.targetGrammarUsed
                      ? t('Đã dùng đúng mẫu ngữ pháp', 'Target Grammar Verified')
                      : t('Chưa thấy mẫu bắt buộc', 'Target Grammar Missing')}
                  </span>
                </span>
              </div>
              <span className="font-mono text-xs font-bold text-tertiary tabular-nums">
                {t('Độ tự nhiên:', 'Naturalness:')} {result.naturalnessScore}%
              </span>
            </div>

            <div className="p-2.5 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-xs text-on-surface">
              <strong>{t('Kiểm tra ngữ pháp:', 'Grammar Check:')}</strong>{' '}
              {result.grammarCheckNote}
            </div>

            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-serif text-lg font-bold text-on-surface">
                  {result.correctedJapanese}
                </div>
                <div className="text-xs font-mono text-outline romaji-sub">
                  {result.romaji}
                </div>
              </div>
              <button
                type="button"
                onClick={() => speakJapanese(result.correctedJapanese)}
                className="p-2 rounded-md bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary shrink-0 cursor-pointer"
                aria-label={t('Nghe câu đã sửa', 'Listen to corrected Japanese')}
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              {result.feedback}
            </p>
            <div className="p-3 rounded-md bg-tertiary-fixed/30 border border-tertiary/20 text-xs text-on-surface">
              <strong>{t('Điểm cốt lõi cần nhớ:', 'Key Takeaway:')}</strong>{' '}
              {result.keyTakeaway}
            </div>
          </div>
        )}
      </form>

      {/* Graded Writing Submission Archive */}
      <section className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/15 pb-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" />
            <div>
              <h2 className="font-serif text-lg font-bold text-on-surface">
                {t('Lịch sử Bài viết đã chấm', 'Graded Writing Archive')}
              </h2>
              <p className="text-xs text-outline">
                {t(
                  'Tự động lưu trữ bản gốc, câu Sensei đã sửa và nhận xét ngữ pháp vào hồ sơ học tập.',
                  'Automatically saves your drafts, Sensei corrections, and grammar notes.'
                )}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-md border border-on-surface/10 bg-surface-container-low p-0.5">
            <button
              type="button"
              onClick={() => setHistoryFilter('lesson')}
              className={`px-3 py-1 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                historyFilter === 'lesson'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant'
              }`}
            >
              {t(`Bài ${String(clampedLesson).padStart(2, '0')}`, `Lesson ${String(clampedLesson).padStart(2, '0')}`)}
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter('all')}
              className={`px-3 py-1 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                historyFilter === 'all'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant'
              }`}
            >
              {t(`Tất cả N5–N1 (${writingSubmissions.length})`, `All N5–N1 (${writingSubmissions.length})`)}
            </button>
          </div>
        </div>

        {filteredArchive.length === 0 ? (
          <p className="text-xs text-outline py-6 text-center">
            {t(
              'Chưa có bài viết nào được lưu trong phạm vi lọc này. Hãy nộp bài ở khung trên để lưu kết quả.',
              'No graded submissions yet in this filter. Submit a composition above to archive it here.'
            )}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredArchive.map((item) => {
              const dateLabel = item.createdAtMs
                ? new Date(item.createdAtMs).toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })
                : '';
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-xs bg-primary-fixed text-primary font-mono text-[10px] font-bold">
                        L{String(item.lessonNumber).padStart(2, '0')}
                      </span>
                      <span className="font-serif font-bold text-on-surface">
                        {item.promptTitle}
                      </span>
                      {dateLabel && (
                        <span className="text-[10px] font-mono text-outline">{dateLabel}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          item.targetGrammarUsed ? 'text-tertiary' : 'text-error'
                        }`}
                      >
                        {item.targetGrammarUsed
                          ? t('Đạt ngữ pháp', 'Grammar OK')
                          : t('Thiếu mẫu', 'Missing Pattern')}
                      </span>
                      <span className="px-2 py-0.5 rounded-xs bg-tertiary-fixed/50 text-tertiary font-mono text-[11px] font-bold tabular-nums">
                        {item.naturalnessScore}%
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteWritingSubmission(item.id)}
                        className="p-1 rounded-sm text-outline hover:text-error cursor-pointer"
                        aria-label={t('Xóa bài viết khỏi lịch sử', 'Delete writing submission')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/10 space-y-1">
                      <div className="text-[10px] font-mono uppercase text-outline">
                        {t('Bài bạn đã viết', 'Your Draft')}
                      </div>
                      <div className="font-serif text-sm text-on-surface">
                        {item.submissionText}
                      </div>
                    </div>

                    <div className="p-3 rounded-sm bg-surface-container-lowest border border-tertiary/25 space-y-1 flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono uppercase text-tertiary font-bold">
                          {t('Sensei đề xuất sửa', 'Sensei Correction')}
                        </div>
                        <div className="font-serif text-sm font-bold text-on-surface">
                          {item.correctedJapanese}
                        </div>
                        {item.romaji && (
                          <div className="text-[11px] font-mono text-outline romaji-sub">
                            {item.romaji}
                          </div>
                        )}
                      </div>
                      {item.correctedJapanese && (
                        <button
                          type="button"
                          onClick={() => speakJapanese(item.correctedJapanese)}
                          className="p-1.5 rounded-sm border border-on-surface/10 text-secondary hover:text-primary shrink-0 cursor-pointer"
                          aria-label={t('Nghe câu đã sửa', 'Play corrected Japanese')}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {(item.feedback || item.keyTakeaway) && (
                    <div className="text-[11px] text-on-surface-variant leading-relaxed">
                      <span>{item.feedback}</span>
                      {item.keyTakeaway && (
                        <span className="block text-on-surface font-medium mt-1">
                          {t('Lưu ý:', 'Takeaway:')} {item.keyTakeaway}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <GuidedNextStepBar currentRoute="writing-and-composition" />
    </div>
  );
}

/* ============================================================================
 * 5. Culture & Keigo Handbook
 * ========================================================================== */
const KEIGO_MATRIX = [
  {
    meaningEn: 'To say / tell',
    meaningVi: 'Nói / kể',
    plain: '言う (いう)',
    teineigo: '言います',
    sonkeigo: 'おっしゃる',
    kenjougo: '申す (もうす)',
  },
  {
    meaningEn: 'To eat / drink',
    meaningVi: 'Ăn / uống',
    plain: '食べる / 飲む',
    teineigo: '食べます / 飲みます',
    sonkeigo: '召し上がる',
    kenjougo: 'いただく',
  },
  {
    meaningEn: 'To go / come',
    meaningVi: 'Đi / đến',
    plain: '行く / 来る',
    teineigo: '行きます / 来ます',
    sonkeigo: 'いらっしゃる',
    kenjougo: '参る (まいる)',
  },
  {
    meaningEn: 'To understand',
    meaningVi: 'Hiểu / tiếp thu',
    plain: '分かる',
    teineigo: '分かります',
    sonkeigo: 'お分かりになる',
    kenjougo: 'かしこまりました (Hospitality)',
  },
];

export function CultureKeigoView() {
  const { speakJapanese, uiLocale, t } = useKoto();
  const isVi = uiLocale === 'vi';
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
          {t(
            '文化・敬語ハンドブック · Cẩm nang Sắc thái & Kính ngữ',
            '文化・敬語ハンドブック · Sociolinguistic Registers'
          )}
        </div>
        <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
          {t('Văn hóa & Bảng Kính ngữ (Keigo)', 'Culture & Keigo Register Guide')}
        </h1>
      </div>

      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-primary">
          <Landmark className="w-4 h-4" />
          <span>
            {t(
              'Bảng đối chiếu Kính ngữ thiết yếu (敬語対照表)',
              'Essential Keigo Register Matrix (敬語対照表)'
            )}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-on-surface/10 text-[10px] font-mono uppercase text-outline">
                <th className="py-2 pr-3">{t('Nghĩa', 'Meaning')}</th>
                <th className="py-2 pr-3">{t('Thể thông thường (普通形)', 'Plain (普通形)')}</th>
                <th className="py-2 pr-3">{t('Thể lịch sự (丁寧語)', 'Polite (丁寧語)')}</th>
                <th className="py-2 pr-3">{t('Tôn kính ngữ (尊敬語)', 'Honorific (尊敬語)')}</th>
                <th className="py-2">{t('Khiêm nhường ngữ (謙譲語)', 'Humble (謙譲語)')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15">
              {KEIGO_MATRIX.map((row) => (
                <tr key={row.meaningEn}>
                  <td className="py-3 pr-3 font-semibold text-on-surface">
                    {isVi ? row.meaningVi : row.meaningEn}
                  </td>
                  <td className="py-3 pr-3 font-serif text-on-surface-variant">{row.plain}</td>
                  <td className="py-3 pr-3 font-serif text-on-surface">{row.teineigo}</td>
                  <td className="py-3 pr-3 font-serif font-bold text-primary">
                    <button
                      type="button"
                      onClick={() => speakJapanese(row.sonkeigo)}
                      className="hover:underline cursor-pointer"
                    >
                      {row.sonkeigo}
                    </button>
                  </td>
                  <td className="py-3 font-serif font-bold text-secondary">
                    <button
                      type="button"
                      onClick={() => speakJapanese(row.kenjougo)}
                      className="hover:underline cursor-pointer"
                    >
                      {row.kenjougo}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. Preferences & Study Settings
 * ========================================================================== */
export function SettingsView() {
  const {
    userAccount,
    userEmail,
    isSavingCloud,
    signOut,
    setRoute,
    activeLessonNumber,
    furiganaMode,
    setFuriganaMode,
    studyGoal,
    setStudyGoal,
    placementProfile,
    setPlacementModalOpen,
    showRomaji,
    toggleRomaji,
    audioEnabled,
    toggleAudioEnabled,
    speechRate,
    setSpeechRate,
    preferredVoice,
    setPreferredVoice,
    webSpeechVoiceUri,
    setWebSpeechVoiceUri,
    availableJaVoices,
    refreshJaVoices,
    speakJapanese,
    deviceLabel,
    lastCloudSyncAtMs,
    lastSyncOriginLabel,
    activeJlpt,
    setActiveJlpt,
    resetLocalProgress,
    deleteMyAccount,
    showToast,
    uiLocale,
    setUiLocale,
    t,
    geminiKeyActive,
    geminiKeyMasked,
    geminiKeyValidatedAt,
    geminiKeyValidating,
    activeTtsEngine,
    activateGeminiKey,
    clearGeminiKey,
  } = useKoto();
  const { pack: activeLessonPack } = useMinnaLesson(activeLessonNumber);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  const [vaultStats, setVaultStats] = useState<AudioVaultStats>({
    clipCount: 0,
    totalBytes: 0,
    maxBytes: 180 * 1024 * 1024,
    geminiCachedCount: 0,
    urlCachedCount: 0,
  });
  const [prewarmingVault, setPrewarmingVault] = useState(false);
  const [prewarmProgress, setPrewarmProgress] = useState<{ done: number; total: number } | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    void getAudioVaultStats().then((stats) => {
      if (!cancelled) {
        setVaultStats(stats);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefreshVaultStats = async () => {
    const stats = await getAudioVaultStats();
    setVaultStats(stats);
  };

  const handlePrewarmActiveLessonAudio = async () => {
    if (!activeLessonPack || prewarmingVault) return;
    setPrewarmingVault(true);
    setPrewarmProgress({ done: 0, total: 1 });
    try {
      const res = await prewarmLessonAudio(activeLessonPack, preferredVoice, {
        onProgress: (done, total) => setPrewarmProgress({ done, total }),
      });
      await handleRefreshVaultStats();
      showToast(
        res.usedWebSpeechOffline
          ? t(
              `Đã kiểm tra Bài ${activeLessonNumber}: dùng Web Speech ja-JP tức thì (${res.cachedCount}/${res.total} clip đã đệm).`,
              `Lesson ${activeLessonNumber} ready via ja-JP Web Speech (${res.cachedCount}/${res.total} cached).`
            )
          : t(
              `Đã tải sẵn ${res.cachedCount}/${res.total} clip âm thanh Bài ${activeLessonNumber} vào Kho Audio.`,
              `Preloaded ${res.cachedCount}/${res.total} audio clips for Lesson ${activeLessonNumber}.`
            )
      );
    } finally {
      setPrewarmingVault(false);
      setPrewarmProgress(null);
    }
  };

  const handleClearAudioVault = async () => {
    await clearAudioVault();
    await handleRefreshVaultStats();
    showToast(
      t('Đã dọn trống Kho đệm Audio trên thiết bị này.', 'Cleared local Audio Vault cache.')
    );
  };

  const handleActivateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim() || geminiKeyValidating) return;
    setApiKeyError(null);
    const res = await activateGeminiKey(apiKeyInput);
    if (res.ok) {
      setApiKeyInput('');
      setShowApiKey(false);
    } else {
      setApiKeyError(
        res.error ||
          t(
            'Không thể xác thực Gemini API Key. Vui lòng kiểm tra lại.',
            'Unable to verify Gemini API key.'
          )
      );
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline">
          {t(
            '学習設定 · Hồ sơ học viên & Thiết lập đồng bộ',
            '学習設定 · Learner Profile & Preferences'
          )}
        </div>
        <h1 className="font-serif text-3xl font-bold text-on-surface mt-1">
          {t('Tài khoản & Cài đặt học tập', 'Account & Study Preferences')}
        </h1>
      </div>

      {/* Signed-in Account Card */}
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
            <UserCheck className="w-4 h-4 text-primary" />
            <span>{t('Hồ sơ Học viên đã xác thực', 'Authenticated Learner Profile')}</span>
          </div>
          <span className="text-[11px] font-mono text-outline">
            {isSavingCloud
              ? t('Đang đồng bộ Firestore...', 'Syncing to Firestore...')
              : t('Đồng bộ đám mây đang bật', 'Cloud Sync Active')}
          </span>
        </div>

        <div className="p-4 rounded-md bg-surface-container-low grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <div className="text-outline text-[10px] font-mono uppercase">
              {t('Tên hiển thị', 'Display Name')}
            </div>
            <div className="font-semibold text-on-surface mt-0.5">
              {userAccount?.displayName || t('Học viên', 'Learner')}
            </div>
          </div>
          <div>
            <div className="text-outline text-[10px] font-mono uppercase">Email</div>
            <div className="font-mono text-on-surface mt-0.5 truncate">{userEmail}</div>
          </div>
          <div>
            <div className="text-outline text-[10px] font-mono uppercase">
              {t('Vai trò & Trạng thái', 'Role & Access')}
            </div>
            <div className="font-mono font-semibold text-primary mt-0.5 uppercase">
              {userAccount?.role || 'student'} · {userAccount?.status || 'active'}
            </div>
          </div>
          <div>
            <div className="text-outline text-[10px] font-mono uppercase">
              {t('Số bài đã hoàn thành', 'Lessons Completed')}
            </div>
            <div className="font-mono font-semibold text-on-surface mt-0.5 tabular-nums">
              {userAccount?.completedLessonsCount ?? 0} / {AVAILABLE_LESSONS_COUNT}
            </div>
          </div>
          <div>
            <div className="text-outline text-[10px] font-mono uppercase">
              {t('Thiết bị hiện tại', 'Current Device')}
            </div>
            <div className="font-mono font-semibold text-on-surface mt-0.5 truncate">
              {deviceLabel}
            </div>
          </div>
          <div>
            <div className="text-outline text-[10px] font-mono uppercase">
              {t('Đồng bộ đám mây gần nhất', 'Latest Cloud Merge')}
            </div>
            <div className="font-mono text-on-surface mt-0.5 tabular-nums truncate">
              {lastCloudSyncAtMs
                ? `${new Date(lastCloudSyncAtMs).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}${lastSyncOriginLabel ? ` · ${lastSyncOriginLabel}` : ''}`
                : t('Đang đồng bộ nền', 'Background sync active')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {userAccount?.role === 'admin' ? (
            <button
              type="button"
              onClick={() => setRoute('admin-database')}
              className="px-3.5 py-2 rounded-md bg-secondary text-on-secondary text-xs font-semibold cursor-pointer"
            >
              {t('Mở Bảng Quản trị & Google Sheets →', 'Open Admin & Google Sheets Console →')}
            </button>
          ) : (
            <span className="text-[11px] text-outline">
              {t(
                'Mọi dữ liệu học tập được lưu riêng tư theo tài khoản của bạn.',
                'All progress is stored privately per user account.'
              )}
            </span>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-on-surface/15 text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('Đăng xuất', 'Sign Out')}</span>
          </button>
        </div>
      </div>

      {/* BYOK Gemini API Key & Hybrid TTS Engine Card */}
      <div
        className={`rounded-lg border p-6 space-y-4 transition-colors ${
          geminiKeyActive
            ? 'bg-surface-container-lowest border-tertiary/30'
            : 'bg-surface-container border-dashed border-on-surface/20'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
            {geminiKeyActive ? (
              <Sparkles className="w-4 h-4 text-primary" />
            ) : (
              <Lock className="w-4 h-4 text-outline" />
            )}
            <span>{t('AI Sensei & Gemini API Key (BYOK)', 'AI Sensei & Gemini API Key (BYOK)')}</span>
          </div>
          {geminiKeyActive ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-tertiary-fixed/50 text-tertiary uppercase">
              <CheckCircle2 className="w-3 h-3" />
              <span>{t('Đã kích hoạt', 'Active')}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-surface-container-high text-outline border border-on-surface/10 uppercase">
              <Lock className="w-3 h-3" />
              <span>{t('Chưa kích hoạt (Xám)', 'Inactive')}</span>
            </span>
          )}
        </div>

        <p className="text-xs text-on-surface-variant leading-relaxed">
          {t(
            'KOTO hoạt động hoàn toàn phía trình duyệt (không cần server/billing). Key của bạn được lưu cục bộ trong localStorage để mở khóa AI Sensei và tự động chuyển phát âm sang Gemini TTS.',
            'KOTO runs 100% client-side with zero server billing. Your key is stored locally in browser localStorage to unlock AI Sensei and auto-upgrade audio to Gemini TTS.'
          )}
        </p>

        {/* Hybrid TTS Engine Indicator */}
        <div className="p-3.5 rounded-md bg-surface-container-lowest border border-on-surface/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-secondary shrink-0" />
            <span className="font-semibold text-on-surface">
              {t('Động cơ phát âm hiện tại:', 'Active Audio Engine:')}
            </span>
          </div>
          <span
            className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-xs ${
              activeTtsEngine === 'gemini-tts'
                ? 'bg-primary-fixed/50 text-primary'
                : 'bg-secondary-fixed/50 text-secondary'
            }`}
          >
            {activeTtsEngine === 'gemini-tts'
              ? t('Gemini TTS (Tự động bật theo Key)', 'Gemini TTS (Auto-Enabled)')
              : t('Web Speech API (ja-JP · Mặc định)', 'Web Speech API (ja-JP · Default)')}
          </span>
        </div>

        {geminiKeyActive && (
          <div className="p-3.5 rounded-md bg-tertiary-fixed/25 border border-tertiary/25 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-mono font-bold text-on-surface">
                {geminiKeyMasked}
              </div>
              {geminiKeyValidatedAt && (
                <div className="text-[11px] text-outline font-mono">
                  {t('Xác thực lúc:', 'Validated:')}{' '}
                  {new Date(geminiKeyValidatedAt).toLocaleString()}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => clearGeminiKey()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-error/35 text-error text-xs font-semibold hover:bg-error-container/30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('Xóa Key', 'Remove Key')}</span>
            </button>
          </div>
        )}

        <form onSubmit={handleActivateApiKey} className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 flex items-center">
              <KeyRound className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  geminiKeyActive
                    ? t('Dán Gemini API Key mới nếu muốn thay thế...', 'Paste a new Gemini API key to replace...')
                    : 'AIzaSy...'
                }
                autoComplete="off"
                spellCheck={false}
                className="w-full pl-9 pr-9 py-2 rounded-md bg-surface-container-lowest border border-outline-variant/40 font-mono text-xs text-on-surface outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                className="absolute right-2.5 p-1 text-outline hover:text-on-surface cursor-pointer"
                aria-label={showApiKey ? t('Ẩn key', 'Hide key') : t('Hiện key', 'Show key')}
              >
                {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={geminiKeyValidating || !apiKeyInput.trim()}
              className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              {geminiKeyValidating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t('Đang kiểm tra...', 'Validating...')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('Kiểm tra & Kích hoạt', 'Validate & Activate')}</span>
                </>
              )}
            </button>
          </div>

          {apiKeyError && (
            <div className="p-3 rounded-md bg-error-container/50 border border-error/30 text-xs text-on-error-container">
              {apiKeyError}
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-outline">
            <span>
              {t(
                'Key chỉ lưu trong trình duyệt của bạn.',
                'Key stays strictly in your browser.'
              )}
            </span>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-secondary hover:text-primary"
            >
              <span>{t('Lấy key miễn phí', 'Get free key')}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </form>
      </div>

      {/* Bilingual Interface Selector Card */}
      <div className="bg-surface-container-lowest rounded-lg border border-primary/25 p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
            <Languages className="w-4 h-4 text-primary" />
            <span>{t('Ngôn ngữ giao diện & AI Sensei', 'Interface & AI Sensei Language')}</span>
          </div>
          <span className="text-[10px] font-mono text-outline uppercase">
            {t('Đồng bộ Firestore', 'Synced to Cloud')}
          </span>
        </div>
        <p className="text-xs text-outline leading-relaxed">
          {t(
            'Chuyển đổi toàn bộ nút bấm, nhãn hướng dẫn, nghĩa ưu tiên trong từ vựng/bài đọc và ngôn ngữ giải thích của AI Sensei giữa Tiếng Việt và Tiếng Anh.',
            'Switch all app navigation, study instructions, prioritized vocabulary glosses, and AI Sensei explanations between Vietnamese and English.'
          )}
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setUiLocale('vi')}
            className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
              uiLocale === 'vi'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low border-on-surface/10 text-on-surface hover:border-primary/40'
            }`}
          >
            <div className="font-mono text-xs font-bold">VI · Tiếng Việt (Mặc định)</div>
            <div
              className={`text-[11px] mt-0.5 ${
                uiLocale === 'vi' ? 'text-on-primary/85' : 'text-outline'
              }`}
            >
              Giao diện thuần Việt &amp; giải thích ngữ pháp tiếng Việt
            </div>
          </button>
          <button
            type="button"
            onClick={() => setUiLocale('en')}
            className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
              uiLocale === 'en'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low border-on-surface/10 text-on-surface hover:border-primary/40'
            }`}
          >
            <div className="font-mono text-xs font-bold">EN · English</div>
            <div
              className={`text-[11px] mt-0.5 ${
                uiLocale === 'en' ? 'text-on-primary/85' : 'text-outline'
              }`}
            >
              English UI labels &amp; Sensei tutoring notes
            </div>
          </button>
        </div>
      </div>

      {/* PWA Install & Offline Study Pack Card */}
      <PWAInstallCard />

      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
          <SlidersHorizontal className="w-4 h-4 text-primary" />
          <span>{t('Hiển thị Chữ viết & Âm thanh', 'Script & Audio Ergonomics')}</span>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-md bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-on-surface">
                {t('Chế độ Furigana (振仮名)', 'Furigana Display Mode (振仮名)')}
              </div>
              <div className="text-xs text-outline mt-0.5">
                {t(
                  'Smart tự ẩn phiên âm trên từ đã thuộc SRS hoặc từ N3+; bạn luôn có thể chạm vào chữ Kanji bất kỳ để xem lại.',
                  'Smart hides readings on SRS-mastered words and N3+ tracks; tap any hidden kanji to peek inline.'
                )}
              </div>
            </div>
            <div className="inline-flex rounded-md border border-on-surface/15 bg-surface-container-lowest p-0.5 shrink-0">
              {(
                [
                  { id: 'always', label: t('Luôn hiện', 'Always') },
                  { id: 'smart', label: t('Thông minh', 'Smart') },
                  { id: 'off', label: t('Ẩn (Chạm)', 'Off (Tap)') },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFuriganaMode(m.id)}
                  className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    furiganaMode === m.id
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {[
            {
              label: t('Hiển thị Romaji chuẩn Hepburn', 'Display Hepburn Romaji'),
              desc: t(
                'Hiện phiên âm Latinh bên dưới các câu ví dụ tiếng Nhật.',
                'Show Latin phonetic guides beneath Japanese sentences.'
              ),
              active: showRomaji,
              onToggle: toggleRomaji,
            },
            {
              label: t('Tổng hợp giọng đọc Tiếng Nhật', 'Japanese Audio Synthesis'),
              desc: t(
                'Mặc định dùng Web Speech API (ja-JP) miễn phí và tự động nâng cấp lên Gemini TTS khi đã kích hoạt Key.',
                'Defaults to free Web Speech API (ja-JP) and automatically upgrades to Gemini TTS when your API key is active.'
              ),
              active: audioEnabled,
              onToggle: toggleAudioEnabled,
            },
          ].map((pref) => (
            <div
              key={pref.label}
              className="p-4 rounded-md bg-surface-container-low flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-sm font-semibold text-on-surface">{pref.label}</div>
                <div className="text-xs text-outline mt-0.5">{pref.desc}</div>
              </div>
              <button
                type="button"
                onClick={pref.onToggle}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                  pref.active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                {pref.active ? t('Đang bật', 'Enabled') : t('Đã tắt', 'Off')}
              </button>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-md bg-surface-container-low space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span>{t('Tốc độ đọc mẫu', 'Speech Synthesis Cadence')}</span>
            <span className="font-mono text-primary tabular-nums">{speechRate.toFixed(1)}×</span>
          </div>
          <div className="flex gap-2">
            {[0.7, 0.85, 1.0, 1.15].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setSpeechRate(r);
                  showToast(t(`Đã đặt tốc độ đọc ${r}×`, `Speech speed set to ${r}×`));
                }}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold cursor-pointer tabular-nums ${
                  speechRate === r
                    ? 'bg-secondary text-on-secondary'
                    : 'bg-surface-container-lowest text-on-surface'
                }`}
              >
                {r}×
              </button>
            ))}
          </div>
        </div>

        {/* Cross-Device Voice Persona + Local Browser ja-JP Voice + Audio Vault */}
        <div className="p-4 rounded-md bg-surface-container-low space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-on-surface">
                {t('Chuẩn hóa Giọng đọc Tiếng Nhật (Đồng bộ đa thiết bị)', 'Normalized Japanese Voice Persona')}
              </div>
              <div className="text-[11px] text-outline mt-0.5">
                {t(
                  'Chọn giọng mẫu chính (đồng bộ qua Firestore); hội thoại 2 vai tự động ghép cặp giọng đối xứng.',
                  'Synced via Firestore across devices; Kaiwa dialogues automatically pair contrasting voices.'
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                speakJapanese('おはようございます。今日も日本語を頑張りましょう。')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-secondary hover:border-primary/40 cursor-pointer shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{t('Nghe thử', 'Test Voice')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KOTO_VOICE_PERSONAS.map((v) => {
              const selected = preferredVoice === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setPreferredVoice(v.id);
                    showToast(
                      t(
                        `Đã chọn giọng đọc ${uiLocale === 'vi' ? v.labelVi : v.labelEn}`,
                        `Selected voice ${v.labelEn}`
                      )
                    );
                  }}
                  className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-lowest border-on-surface/10 text-on-surface hover:border-primary/40'
                  }`}
                >
                  <div className="font-mono text-xs font-bold">
                    {uiLocale === 'vi' ? v.labelVi : v.labelEn}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      selected ? 'text-on-primary/85' : 'text-outline'
                    }`}
                  >
                    {uiLocale === 'vi' ? v.descVi : v.descEn}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Local Browser Web Speech Voice Override (Device-local) */}
          <div className="pt-3 border-t border-outline-variant/15 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-on-surface">
                  {t('Giọng Web Speech trình duyệt trên thiết bị này (ja-JP)', 'Device Browser ja-JP Voice')}
                </div>
                <div className="text-[11px] text-outline">
                  {t(
                    'Dùng khi ngoại tuyến hoặc chưa bật Gemini Key (chỉ lưu riêng trên máy này).',
                    'Used offline or without Gemini Key (stored locally per browser).'
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refreshJaVoices()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-[11px] font-semibold text-outline hover:text-on-surface cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{t('Quét giọng', 'Refresh')}</span>
              </button>
            </div>
            <select
              value={webSpeechVoiceUri ?? ''}
              onChange={(e) => setWebSpeechVoiceUri(e.target.value || null)}
              className="w-full px-3 py-2 rounded-md bg-surface-container-lowest border border-outline-variant/30 text-xs font-mono text-on-surface outline-none focus:border-primary"
            >
              <option value="">
                {t(
                  `Tự động chọn giọng ja-JP tốt nhất (${availableJaVoices.length} giọng tìm thấy)`,
                  `Auto-select highest quality ja-JP voice (${availableJaVoices.length} found)`
                )}
              </option>
              {availableJaVoices.map((jv) => (
                <option key={jv.voiceURI} value={jv.voiceURI}>
                  {jv.name} ({jv.lang}
                  {jv.localService ? ' · Offline' : ''})
                </option>
              ))}
            </select>
          </div>

          {/* IndexedDB Audio Vault Prewarm & Storage Stats */}
          <div className="pt-3 border-t border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-on-surface">
                {t('Kho đệm Audio IndexedDB', 'IndexedDB Audio Vault')}
              </div>
              <div className="text-[11px] font-mono text-outline mt-0.5 tabular-nums">
                {t(
                  `Đã lưu ${vaultStats.clipCount} clip · ${(vaultStats.totalBytes / (1024 * 1024)).toFixed(2)} MB / 180 MB`,
                  `${vaultStats.clipCount} clips cached · ${(vaultStats.totalBytes / (1024 * 1024)).toFixed(2)} MB / 180 MB`
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!activeLessonPack || prewarmingVault}
                onClick={() => void handlePrewarmActiveLessonAudio()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-secondary text-on-secondary text-[11px] font-semibold cursor-pointer disabled:opacity-50 tabular-nums"
              >
                {prewarmingVault ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <HardDriveDownload className="w-3.5 h-3.5" />
                )}
                <span>
                  {prewarmProgress
                    ? `${prewarmProgress.done}/${prewarmProgress.total}`
                    : t(
                        `Tải sẵn Audio Bài L${String(activeLessonNumber).padStart(2, '0')}`,
                        `Preload L${String(activeLessonNumber).padStart(2, '0')} Audio`
                      )}
                </span>
              </button>
              <button
                type="button"
                disabled={vaultStats.clipCount === 0}
                onClick={() => void handleClearAudioVault()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-surface-container-lowest border border-on-surface/15 text-[11px] font-semibold text-outline hover:text-error cursor-pointer disabled:opacity-45"
              >
                <Trash2 className="w-3 h-3" />
                <span>{t('Xóa đệm Audio', 'Clear Audio Cache')}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-md bg-surface-container-low space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-on-surface">
                {t('Mục tiêu cấp độ JLPT & Phân luồng', 'Target JLPT Track & Placement')}
              </div>
              {placementProfile && (
                <div className="text-[11px] font-mono text-tertiary mt-0.5">
                  {t(
                    `Chẩn đoán gần nhất: ${placementProfile.level} · Bài ${String(placementProfile.recommendedLesson).padStart(2, '0')} (${placementProfile.scorePct}%)`,
                    `Last placement: ${placementProfile.level} · Lesson ${String(placementProfile.recommendedLesson).padStart(2, '0')} (${placementProfile.scorePct}%)`
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPlacementModalOpen(true)}
              className="px-3 py-1.5 rounded-sm bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t('Làm bài kiểm tra đầu vào (5p)', 'Take 5-Min Placement Test')}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setActiveJlpt(lvl)}
                className={`px-3 py-1.5 rounded-sm font-mono text-xs font-semibold cursor-pointer ${
                  activeJlpt === lvl
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest border border-on-surface/10 text-on-surface'
                }`}
              >
                JLPT {lvl}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-outline-variant/15 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface">
              {t('Định hướng học tập ưu tiên:', 'Adaptive Study Goal:')}
            </span>
            <div className="inline-flex rounded-md border border-on-surface/15 bg-surface-container-lowest p-0.5">
              {(
                [
                  { id: 'jlpt', label: t('Luyện thi JLPT', 'JLPT Track') },
                  { id: 'conversation', label: t('Giao tiếp Thực dụng', 'Conversation') },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setStudyGoal(g.id)}
                  className={`px-3 py-1.5 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    studyGoal === g.id
                      ? 'bg-secondary text-on-secondary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-md bg-surface-container-low border border-error/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-on-surface">
              {t('Đặt lại toàn bộ tiến độ học (0%)', 'Reset My Study Progress (0%)')}
            </div>
            <div className="text-xs text-outline mt-0.5">
              {t(
                'Xóa toàn bộ bài đã học, thẻ SRS, chuỗi ngày học, điểm thi và lịch sử AI Sensei về 0 trên Firestore và bộ nhớ máy.',
                'Resets your completed lessons, SRS queue, streaks, and exam scores back to zero in Firestore and local cache.'
              )}
            </div>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-error/40 text-error text-xs font-semibold hover:bg-error-container/30 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('Đặt lại tiến độ', 'Reset Progress')}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetLocalProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-sm bg-error text-on-error text-xs font-semibold cursor-pointer"
              >
                {t('Xác nhận Xóa', 'Confirm Reset')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-xs font-semibold text-on-surface cursor-pointer"
              >
                {t('Hủy', 'Cancel')}
              </button>
            </div>
          )}
        </div>

        {/* Permanent Self-Delete Account */}
        <div className="p-4 rounded-md bg-surface-container-low border border-error/35 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-error">
                {t('Xóa vĩnh viễn tài khoản KOTO', 'Delete Account Permanently')}
              </div>
              <div className="text-xs text-outline mt-0.5">
                {userEmail.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
                  ? t(
                      'Tài khoản Quản trị gốc (Bootstrap Admin) được bảo vệ khỏi tự xóa.',
                      'The root Bootstrap Admin account is protected from self-deletion.'
                    )
                  : t(
                      'Xóa toàn bộ hồ sơ Firestore, subcollections, dữ liệu offline và tài khoản Firebase Auth. Không thể hoàn tác.',
                      'Permanently removes your Firestore profile, subcollections, offline cache, and Firebase Auth account. This cannot be undone.'
                    )}
              </div>
            </div>

            {userEmail.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
              !confirmDeleteStep && (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteConfirmInput('');
                    setConfirmDeleteStep(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-error/50 text-error text-xs font-semibold hover:bg-error-container/30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t('Xóa tài khoản', 'Delete Account')}</span>
                </button>
              )}
          </div>

          {confirmDeleteStep && (
            <div className="pt-3 border-t border-error/20 space-y-2.5">
              <div className="text-[11px] font-mono text-on-surface-variant">
                {t(
                  'Nhập chính xác chữ DELETE để xác nhận xóa vĩnh viễn:',
                  'Type DELETE in uppercase to confirm permanent account removal:'
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={deleteConfirmInput}
                  onChange={(e) => setDeleteConfirmInput(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-40 px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-error/40 font-mono text-xs text-on-surface outline-none focus:border-error"
                />
                <button
                  type="button"
                  disabled={deleteConfirmInput.trim() !== 'DELETE' || deletingAccount}
                  onClick={async () => {
                    setDeletingAccount(true);
                    setDeleteError(null);
                    try {
                      await deleteMyAccount();
                    } catch (err) {
                      setDeleteError(
                        err instanceof Error
                          ? err.message
                          : t('Không thể xóa tài khoản.', 'Unable to delete account.')
                      );
                    } finally {
                      setDeletingAccount(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-error text-on-error text-xs font-semibold cursor-pointer disabled:opacity-45"
                >
                  {deletingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('Xóa vĩnh viễn ngay', 'Delete Forever')}</span>
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => {
                    setConfirmDeleteStep(false);
                    setDeleteConfirmInput('');
                    setDeleteError(null);
                  }}
                  className="px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-xs font-semibold text-on-surface cursor-pointer"
                >
                  {t('Hủy', 'Cancel')}
                </button>
              </div>
              {deleteError && (
                <div className="text-[11px] text-error font-mono">{deleteError}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
