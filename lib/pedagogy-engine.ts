import { JlptLevel, KotoRoute } from '@/lib/koto-data';
import {
  ExamAttemptRecord,
  FuriganaMode,
  LessonStatRecord,
  SrsCardRecord,
  StudyGoalTrack,
} from '@/lib/koto-db-types';
import {
  computeKanaLesson00Metrics,
  computeLessonMasteryBreakdown,
} from '@/lib/koto-srs';
import { KANA_CONFUSED_PAIRS } from '@/lib/kana-data';
import { AVAILABLE_LESSONS_COUNT, getLessonMeta } from '@/lib/minna-index';
import { loadAllN5Lessons } from '@/lib/minna/n5-engine';
import { UiLocale } from '@/lib/koto-i18n';
import { stripOptionEnglishGloss } from '@/lib/minna/jlpt-standards';

export function normalizeFuriganaMode(
  mode: unknown,
  legacyShowFurigana?: boolean
): FuriganaMode {
  if (mode === 'always' || mode === 'smart' || mode === 'off') return mode;
  return legacyShowFurigana === false ? 'off' : 'always';
}

const KANJI_CHAR_RE = /[\u4e00-\u9faf々]/g;

/**
 * Determines whether a RubySegment's furigana reading should be concealed automatically
 * under 'smart' mode:
 * - If the word/kanji is currently fragile/lapsed in SRS, keep reading visible as scaffolding.
 * - For N3/N2/N1 tracks, conceal furigana by default on kanji tokens (tap-to-reveal peeks inline).
 * - For N5/N4 tracks, conceal furigana once the word (or all its kanji components) is mastered in SRS.
 */
export function shouldAutoConcealFurigana(params: {
  baseText: string;
  furigana?: string;
  mode: FuriganaMode;
  activeJlpt: JlptLevel;
  masteredFrontSet: ReadonlySet<string>;
  fragileFrontSet?: ReadonlySet<string>;
}): boolean {
  const {
    baseText,
    furigana,
    mode,
    activeJlpt,
    masteredFrontSet,
    fragileFrontSet,
  } = params;

  if (!furigana) return false;
  if (mode === 'always') return false;
  if (mode === 'off') return true;

  const kanjiChars = baseText.match(KANJI_CHAR_RE);
  if (!kanjiChars || kanjiChars.length === 0) return false;

  if (fragileFrontSet?.has(baseText)) return false;

  if (activeJlpt === 'N3' || activeJlpt === 'N2' || activeJlpt === 'N1') {
    return true;
  }

  if (masteredFrontSet.has(baseText)) return true;
  return kanjiChars.every((k) => masteredFrontSet.has(k));
}

/**
 * Applies a gentle cross-skill SM-2 setback when a learner makes a mistake on a drill,
 * grammar quiz, listening comprehension check, reading comprehension, or mock exam.
 */
export function applyCrossSkillMistakePenalty(
  card: SrsCardRecord,
  now = Date.now()
): SrsCardRecord {
  return {
    ...card,
    lapses: Math.min(10000, card.lapses + 1),
    easeFactor: Math.max(1.3, Number((card.easeFactor - 0.15).toFixed(2))),
    reps: Math.min(card.reps, 1),
    intervalDays: 0,
    dueAt: now,
    relearnDueAt: now,
  };
}

export interface LearnerDiagnosticInsight {
  badgeText: string;
  title: string;
  explanation: string;
  prescription: string;
  primaryCtaLabel: string;
  primaryRoute: KotoRoute;
  primaryLessonNumber?: number;
  secondaryCtaLabel: string;
  secondaryRoute: KotoRoute;
}

export function resolveLearnerDiagnosticInsight(params: {
  lessonStats: Record<string, LessonStatRecord>;
  srsCards: SrsCardRecord[];
  examAttempts: ExamAttemptRecord[];
  activeLessonNumber: number;
  studyGoal: StudyGoalTrack;
  uiLocale: UiLocale;
}): LearnerDiagnosticInsight {
  const {
    lessonStats,
    srsCards,
    examAttempts,
    activeLessonNumber,
    studyGoal,
    uiLocale,
  } = params;
  const isVi = uiLocale === 'vi';
  const activeCode = String(activeLessonNumber).padStart(2, '0');
  const activeMeta = getLessonMeta(activeLessonNumber);

  // 0. Check Lesson 00 (Kana) confused pairs & quiz accuracy
  const kanaStat = lessonStats['0'];
  const kanaMetrics = computeKanaLesson00Metrics(kanaStat);
  const topConfusedPairEntry = kanaStat
    ? Object.entries(kanaStat.drillAnswers ?? {})
        .filter(([k, val]) => k.startsWith('pair_') && Number(val) > 0)
        .sort((a, b) => Number(b[1]) - Number(a[1]))[0]
    : undefined;
  const topConfusedGroup = topConfusedPairEntry
    ? KANA_CONFUSED_PAIRS.find((g) => g.pairKey === topConfusedPairEntry[0])
    : undefined;
  const hasKanaWeakness = Boolean(
    kanaStat &&
      ((topConfusedPairEntry && Number(topConfusedPairEntry[1]) > 0) ||
        (kanaStat.drillsTotal > 0 && kanaMetrics.quizPct < 75))
  );

  // 1. Check for weakest answered lesson pillar (prioritize active lesson, then global)
  const lessonCandidates = Object.entries(lessonStats)
    .map(([key, stat]) => {
      const lessonNum = Number(key);
      const breakdown = computeLessonMasteryBreakdown(stat);
      const pillars: {
        key: 'drills' | 'grammar' | 'listening' | 'reading';
        pct: number;
        total: number;
        route: KotoRoute;
        labelVi: string;
        labelEn: string;
      }[] = [
        {
          key: 'grammar',
          pct: breakdown.grammarPct,
          total: stat.grammarTotal,
          route: 'grammar-studio',
          labelVi: 'Ngữ pháp',
          labelEn: 'Grammar',
        },
        {
          key: 'drills',
          pct: breakdown.drillsPct,
          total: stat.drillsTotal + stat.challengesTotal,
          route: 'lesson',
          labelVi: 'Bài tập ghép câu & trắc nghiệm',
          labelEn: 'Sentence Drills',
        },
        {
          key: 'listening',
          pct: breakdown.listeningPct,
          total: stat.listeningTotal,
          route: 'listening-and-shadowing',
          labelVi: 'Nghe hiểu',
          labelEn: 'Listening',
        },
        {
          key: 'reading',
          pct: breakdown.readingPct,
          total: stat.readingTotal,
          route: 'reading-and-library',
          labelVi: 'Đọc hiểu',
          labelEn: 'Reading',
        },
      ];
      const weakest = pillars
        .filter((p) => p.total > 0 && p.pct < 75)
        .sort((a, b) => a.pct - b.pct)[0];
      return { lessonNum, weakest };
    })
    .filter(
      (entry) =>
        Boolean(entry.weakest) &&
        entry.lessonNum >= 1 &&
        entry.lessonNum <= AVAILABLE_LESSONS_COUNT
    );

  const activeWeak = lessonCandidates.find((c) => c.lessonNum === activeLessonNumber);
  const pickedWeak =
    activeWeak ??
    lessonCandidates.sort((a, b) => (a.weakest?.pct ?? 100) - (b.weakest?.pct ?? 100))[0];

  if (
    hasKanaWeakness &&
    (!pickedWeak?.weakest ||
      kanaMetrics.quizPct < pickedWeak.weakest.pct ||
      (topConfusedPairEntry && Number(topConfusedPairEntry[1]) >= 2))
  ) {
    const pairChars = topConfusedGroup
      ? topConfusedGroup.chars.map((c) => `${c.char} (${c.romaji})`).join(' · ')
      : '';
    return {
      badgeText: isVi ? 'NHẦM MẶT CHỮ · BÀI 00 KANA' : 'KANA CONFUSION · LESSON 00',
      title: topConfusedGroup
        ? isVi
          ? `Hay nhầm nhóm ${pairChars}`
          : `Confused Kana: ${pairChars}`
        : isVi
          ? `Phản xạ Kana Bài 00 đạt ${kanaMetrics.quizPct}%`
          : `Lesson 00 Kana Quiz at ${kanaMetrics.quizPct}%`,
      explanation: topConfusedGroup
        ? isVi
          ? `${topConfusedGroup.ruleVi} (Ghi nhận ${topConfusedPairEntry?.[1] ?? 1} lần nhầm trong Kana Quiz).`
          : `${topConfusedGroup.ruleEn} (${topConfusedPairEntry?.[1] ?? 1} mistake(s) logged in Kana Quiz).`
        : isVi
          ? `Điểm Kana Quiz hiện tại là ${kanaMetrics.quizBestCorrect}/${kanaMetrics.quizTotal} (${kanaMetrics.quizPct}%), dưới ngưỡng chuẩn 75%.`
          : `Current Kana Quiz best is ${kanaMetrics.quizBestCorrect}/${kanaMetrics.quizTotal} (${kanaMetrics.quizPct}%), below the 75% threshold.`,
      prescription: isVi
        ? 'Mở Bài 00 để tập viết nét từng cặp dễ nhầm và làm lại bài phản xạ 20 câu.'
        : 'Open Lesson 00 to trace confusable pairs and retake the 20-question Kana Quiz.',
      primaryCtaLabel: isVi ? 'Ôn Bài 00 Kana' : 'Fix Lesson 00 Kana',
      primaryRoute: 'kana-foundation',
      secondaryCtaLabel: isVi ? 'Mở Hàng đợi SRS' : 'Open SRS Queue',
      secondaryRoute: 'review-center',
    };
  }

  if (pickedWeak?.weakest) {
    const w = pickedWeak.weakest;
    const code = String(pickedWeak.lessonNum).padStart(2, '0');
    const meta = getLessonMeta(pickedWeak.lessonNum);
    return {
      badgeText: isVi ? `CẦN CỦNG CỐ · BÀI ${code}` : `WEAK SPOT · L${code}`,
      title: isVi
        ? `${w.labelVi} Bài ${code} đang ở mức ${w.pct}%`
        : `Lesson ${code} ${w.labelEn} at ${w.pct}%`,
      explanation: isVi
        ? `Chủ đề "${meta.titleVi}" (${meta.grammarSummary.slice(0, 2).join(', ')}) đang dưới ngưỡng thành thạo 70%. Các câu làm sai đã được ưu tiên vào hàng đợi SRS.`
        : `"${meta.titleEn}" (${meta.grammarSummary.slice(0, 2).join(', ')}) is below the 70% mastery gate. Missed items are queued into SRS.`,
      prescription: isVi
        ? `Làm lại ${w.labelVi.toLowerCase()} Bài ${code} kết hợp ôn thẻ SRS để nâng lên ≥75%.`
        : `Re-practice Lesson ${code} ${w.labelEn.toLowerCase()} and clear linked SRS cards to pass 75%.`,
      primaryCtaLabel: isVi ? `Ôn ${w.labelVi} B${code}` : `Fix L${code} ${w.labelEn}`,
      primaryRoute: w.route,
      primaryLessonNumber: pickedWeak.lessonNum,
      secondaryCtaLabel: isVi ? 'Mở Hàng đợi SRS' : 'Open SRS Queue',
      secondaryRoute: 'review-center',
    };
  }

  // 2. Check fragile/lapsed SRS cards triggered by reviews or cross-skill mistakes
  const lapsedCards = [...srsCards]
    .filter((c) => c.lapses > 0 || c.easeFactor < 2.2)
    .sort((a, b) => b.lapses - a.lapses || a.easeFactor - b.easeFactor);

  if (lapsedCards.length > 0) {
    const topCard = lapsedCards[0];
    const isKanaCard = topCard.lesson === 0 && topCard.kind === 'custom';
    const cardCode =
      topCard.lesson >= 1
        ? `B${String(topCard.lesson).padStart(2, '0')}`
        : isKanaCard
          ? 'B00'
          : topCard.jlpt;
    return {
      badgeText: isVi ? `CẢNH BÁO QUÊN · ${lapsedCards.length} THẺ` : `LAPSE ALERT · ${lapsedCards.length}`,
      title: isVi
        ? `Thẻ dễ nhầm nhất: ${topCard.front}`
        : `Highest-Lapse Item: ${topCard.front}`,
      explanation: isVi
        ? `${topCard.reading ? `(${topCard.reading}) · ` : ''}${topCard.meaning} — đã ghi nhận ${topCard.lapses} lần sai/quên (${cardCode}).`
        : `${topCard.reading ? `(${topCard.reading}) · ` : ''}${topCard.meaning} — logged ${topCard.lapses} lapses (${cardCode}).`,
      prescription: isVi
        ? 'Ôn lại nhóm thẻ đang yếu bằng SM-2 ngay để phục hồi hệ số ghi nhớ.'
        : 'Clear fragile SM-2 cards now to restore your retention interval.',
      primaryCtaLabel: isVi ? `Ôn ngay (${lapsedCards.length} thẻ)` : `Review (${lapsedCards.length})`,
      primaryRoute: 'review-center',
      secondaryCtaLabel:
        topCard.lesson >= 1
          ? isVi
            ? `Mở Bài ${String(topCard.lesson).padStart(2, '0')}`
            : `Open L${String(topCard.lesson).padStart(2, '0')}`
          : isKanaCard
            ? isVi
              ? 'Mở Bài 00 Kana'
              : 'Open Lesson 00'
            : isVi
              ? 'Mở Lộ trình'
              : 'Open Path',
      secondaryRoute:
        topCard.lesson >= 1
          ? 'grammar-studio'
          : isKanaCard
            ? 'kana-foundation'
            : 'learning-path',
      primaryLessonNumber: topCard.lesson >= 1 ? topCard.lesson : undefined,
    };
  }

  // 3. Check weakest exam topic across recent attempts
  const topicTotals: Record<string, { correct: number; total: number }> = {};
  for (const att of examAttempts.slice(0, 5)) {
    for (const [k, v] of Object.entries(att.topicStats ?? {})) {
      if (!k.startsWith('L')) continue;
      if (!topicTotals[k]) topicTotals[k] = { correct: 0, total: 0 };
      topicTotals[k].correct += v.correct;
      topicTotals[k].total += v.total;
    }
  }
  const weakExamTopic = Object.entries(topicTotals)
    .map(([k, v]) => ({
      lessonNum: Number(k.replace('L', '')),
      pct: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 100,
      correct: v.correct,
      total: v.total,
    }))
    .filter((x) => !Number.isNaN(x.lessonNum) && x.total > 0 && x.pct < 75)
    .sort((a, b) => a.pct - b.pct)[0];

  if (weakExamTopic) {
    const code = String(weakExamTopic.lessonNum).padStart(2, '0');
    const meta = getLessonMeta(weakExamTopic.lessonNum);
    return {
      badgeText: isVi ? `PHÂN TÍCH ĐỀ THI · L${code}` : `EXAM DRIFT · L${code}`,
      title: isVi
        ? `Đề thi gần đây: Bài ${code} đạt ${weakExamTopic.pct}%`
        : `Recent Exam Accuracy: Lesson ${code} at ${weakExamTopic.pct}%`,
      explanation: isVi
        ? `Bạn trả lời đúng ${weakExamTopic.correct}/${weakExamTopic.total} câu thuộc Bài ${code} (${meta.titleVi}).`
        : `You scored ${weakExamTopic.correct}/${weakExamTopic.total} on Lesson ${code} (${meta.titleEn}).`,
      prescription: isVi
        ? `Ôn lại mẫu "${meta.grammarSummary[0] ?? meta.titleVi}" và luyện đề ưu tiên câu sai.`
        : `Revisit "${meta.grammarSummary[0] ?? meta.titleEn}" and drill missed exam items.`,
      primaryCtaLabel: isVi ? `Ôn Ngữ pháp B${code}` : `Review L${code} Grammar`,
      primaryRoute: 'grammar-studio',
      primaryLessonNumber: weakExamTopic.lessonNum,
      secondaryCtaLabel: isVi ? 'Vào Thi thử' : 'Exam Center',
      secondaryRoute: 'jlpt-exam-center',
    };
  }

  // 4. Clean adaptive state (no recorded weaknesses yet) -> tailor to active lesson & study goal
  const isConv = studyGoal === 'conversation';
  return {
    badgeText: isConv
      ? isVi
        ? 'MỤC TIÊU: GIAO TIẾP'
        : 'GOAL: CONVERSATION'
      : isVi
        ? 'MỤC TIÊU: LUYỆN THI JLPT'
        : 'GOAL: JLPT TRACK',
    title: isVi
      ? `Trọng tâm Bài ${activeCode}: ${activeMeta.grammarSummary.slice(0, 2).join(' · ') || activeMeta.titleVi}`
      : `Lesson ${activeCode} Focus: ${activeMeta.grammarSummary.slice(0, 2).join(' · ') || activeMeta.titleEn}`,
    explanation: isVi
      ? isConv
        ? `Chưa ghi nhận lỗi sai nào. Với mục tiêu Giao tiếp Thực dụng, hãy ưu tiên nghe nhại âm & hội thoại Kaiwa ở Bài ${activeCode} (${activeMeta.titleVi}).`
        : `Chưa ghi nhận lỗi sai nào. Với mục tiêu Luyện thi JLPT, hãy hoàn thành ngữ pháp và bài tập trắc nghiệm Bài ${activeCode} (${activeMeta.titleVi}).`
      : isConv
        ? `No errors flagged yet. For Practical Conversation, prioritize listening shadowing and Kaiwa roleplay in Lesson ${activeCode} (${activeMeta.titleEn}).`
        : `No errors flagged yet. For JLPT Mastery, complete contrastive grammar and syntax drills for Lesson ${activeCode} (${activeMeta.titleEn}).`,
    prescription: isVi
      ? isConv
        ? `Mở Nghe & Shadowing hoặc Luyện nói Kaiwa Bài ${activeCode} để rèn phản xạ tự nhiên.`
        : `Hoàn tất Ngữ pháp & Bài tập Bài ${activeCode}, mọi câu nhầm lẫn sẽ tự động vào SRS.`
      : isConv
        ? `Run Listening Shadowing or Speaking Kaiwa for Lesson ${activeCode} to build spoken reflex.`
        : `Complete Lesson ${activeCode} Grammar & Drills; any mistakes will auto-queue into SRS.`,
    primaryCtaLabel: isConv
      ? isVi
        ? `Luyện nói B${activeCode}`
        : `Practice Kaiwa L${activeCode}`
      : isVi
        ? `Ngữ pháp B${activeCode}`
        : `Grammar L${activeCode}`,
    primaryRoute: isConv ? 'speaking-and-dialogue' : 'grammar-studio',
    primaryLessonNumber: activeLessonNumber,
    secondaryCtaLabel: isConv
      ? isVi
        ? `Nghe Shadowing B${activeCode}`
        : `Shadowing L${activeCode}`
      : isVi
        ? 'Kiểm tra trình độ'
        : 'Placement Check',
    secondaryRoute: isConv ? 'listening-and-shadowing' : 'jlpt-exam-center',
  };
}

/* ============================================================================
 * 5-Minute Adaptive Placement Diagnostic (N5 -> N4 -> N3 -> N2 -> N1)
 * ========================================================================== */
export interface PlacementQuestion {
  id: string;
  level: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  lesson: number;
  kind: 'grammar' | 'drill';
  prompt: string;
  promptTranslation: string;
  options: string[];
  correctIdx: number;
  explanationVi: string;
  explanationEn: string;
}

export interface PlacementScoreResult {
  recommendedLevel: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  recommendedLesson: number;
  overallPct: number;
  answeredCount: number;
  n5Pct: number;
  n4Pct: number;
  n3Pct: number;
  n2Pct: number;
  n1Pct: number;
  suggestedFuriganaMode: FuriganaMode;
}

export async function generateAdaptivePlacementQuestions(
  uiLocale: UiLocale = 'vi'
): Promise<PlacementQuestion[]> {
  const allLessons = await loadAllN5Lessons();
  const isVi = uiLocale === 'vi';

  const pickFromLessons = (
    level: 'N5' | 'N4' | 'N3' | 'N2' | 'N1',
    targetLessons: number[]
  ): PlacementQuestion[] => {
    const picked: PlacementQuestion[] = [];
    for (const num of targetLessons) {
      const pack = allLessons.find((l) => l.lessonNumber === num);
      if (!pack) continue;

      const firstGrammar = pack.grammar[0]?.quiz?.[0];
      if (firstGrammar && picked.length < 3) {
        const idx = firstGrammar.options.findIndex((o) => o.key === firstGrammar.correctKey);
        if (idx >= 0) {
          picked.push({
            id: `place-${level}-${num}-g-${firstGrammar.id}`,
            level,
            lesson: num,
            kind: 'grammar',
            prompt: `${firstGrammar.promptBefore}（ ＿＿＿ ）${firstGrammar.promptAfter}`,
            promptTranslation: isVi ? firstGrammar.vi || firstGrammar.en : firstGrammar.en,
            options: firstGrammar.options.map((o) =>
              isVi ? stripOptionEnglishGloss(o.label) : o.label
            ),
            correctIdx: idx,
            explanationVi: firstGrammar.explanationVi ?? firstGrammar.explanation,
            explanationEn: firstGrammar.explanation,
          });
          continue;
        }
      }

      const firstDrill = pack.exercises.drills[0];
      if (firstDrill && picked.length < 3) {
        picked.push({
          id: `place-${level}-${num}-d-${firstDrill.id}`,
          level,
          lesson: num,
          kind: 'drill',
          prompt: firstDrill.prompt,
          promptTranslation: isVi ? firstDrill.vi || firstDrill.en : firstDrill.en,
          options: isVi
            ? firstDrill.optionsVi ??
              firstDrill.options.map((opt) => stripOptionEnglishGloss(opt))
            : [...firstDrill.options],
          correctIdx: firstDrill.correctIdx,
          explanationVi: firstDrill.explanationVi ?? firstDrill.explanation,
          explanationEn: firstDrill.explanation,
        });
      }
    }
    return picked.slice(0, 3);
  };

  const n5Qs = pickFromLessons('N5', [2, 10, 21, 1, 14]);
  const n4Qs = pickFromLessons('N4', [27, 36, 48, 30, 41]);
  const n3Qs = pickFromLessons('N3', [52, 62, 72, 56, 68]);
  const n2Qs = pickFromLessons('N2', [76, 83, 89, 78, 86]);
  const n1Qs = pickFromLessons('N1', [91, 96, 101, 93, 99]);

  return [...n5Qs, ...n4Qs, ...n3Qs, ...n2Qs, ...n1Qs];
}

export function scoreAdaptivePlacement(
  questions: PlacementQuestion[],
  answers: Record<string, number>
): PlacementScoreResult {
  const byLevel: Record<'N5' | 'N4' | 'N3' | 'N2' | 'N1', { correct: number; total: number }> = {
    N5: { correct: 0, total: 0 },
    N4: { correct: 0, total: 0 },
    N3: { correct: 0, total: 0 },
    N2: { correct: 0, total: 0 },
    N1: { correct: 0, total: 0 },
  };

  let totalCorrect = 0;
  let answeredCount = 0;

  for (const q of questions) {
    byLevel[q.level].total += 1;
    const chosen = answers[q.id];
    if (typeof chosen === 'number') {
      answeredCount += 1;
      if (chosen === q.correctIdx) {
        totalCorrect += 1;
        byLevel[q.level].correct += 1;
      }
    }
  }

  const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);
  const n5Pct = pct(byLevel.N5.correct, byLevel.N5.total);
  const n4Pct = pct(byLevel.N4.correct, byLevel.N4.total);
  const n3Pct = pct(byLevel.N3.correct, byLevel.N3.total);
  const n2Pct = pct(byLevel.N2.correct, byLevel.N2.total);
  const n1Pct = pct(byLevel.N1.correct, byLevel.N1.total);
  const overallPct = pct(totalCorrect, questions.length);

  let recommendedLevel: 'N5' | 'N4' | 'N3' | 'N2' | 'N1' = 'N5';
  let recommendedLesson = 1;

  if (n5Pct < 65) {
    recommendedLevel = 'N5';
    recommendedLesson = n5Pct < 35 ? 1 : n5Pct < 55 ? 9 : 17;
  } else if (n4Pct < 65) {
    recommendedLevel = 'N4';
    recommendedLesson = n4Pct < 35 ? 26 : n4Pct < 55 ? 34 : 42;
  } else if (n3Pct < 65) {
    recommendedLevel = 'N3';
    recommendedLesson = n3Pct < 35 ? 51 : n3Pct < 55 ? 59 : 67;
  } else if (n2Pct < 65) {
    recommendedLevel = 'N2';
    recommendedLesson = n2Pct < 35 ? 75 : n2Pct < 55 ? 81 : 86;
  } else {
    recommendedLevel = 'N1';
    recommendedLesson = n1Pct < 40 ? 91 : n1Pct < 70 ? 95 : 99;
  }

  const suggestedFuriganaMode: FuriganaMode =
    recommendedLevel === 'N3' ||
    recommendedLevel === 'N2' ||
    recommendedLevel === 'N1' ||
    overallPct >= 75
      ? 'smart'
      : 'always';

  return {
    recommendedLevel,
    recommendedLesson,
    overallPct,
    answeredCount,
    n5Pct,
    n4Pct,
    n3Pct,
    n2Pct,
    n1Pct,
    suggestedFuriganaMode,
  };
}
