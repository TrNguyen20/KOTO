import { LessonStatRecord, SrsCardRecord, SrsGrade } from '@/lib/koto-db-types';

const DAY_MS = 86_400_000;
const TEN_MINUTES_MS = 10 * 60 * 1000;

/**
 * Computes ISO 8601 week key (YYYY-Wxx) in the user's local calendar.
 */
export function getIsoWeekKey(date: Date = new Date()): string {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = (target.getDay() + 6) % 7; // Mon=0 .. Sun=6
  target.setDate(target.getDate() - dayNum + 3); // Nearest Thursday
  const isoYear = target.getFullYear();
  const firstThursday = new Date(isoYear, 0, 4);
  const firstDayNum = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNum + 3);
  const weekNumber =
    1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * DAY_MS));
  return `${isoYear}-W${String(weekNumber).padStart(2, '0')}`;
}

/**
 * Generates a collision-free, deterministic Firestore document ID matching ^[a-zA-Z0-9_-]{1,128}$.
 */
export function buildDeterministicSrsId(sourceId: string, fallbackFront = ''): string {
  const raw = (sourceId || fallbackFront || 'card').trim();
  let encoded = '';
  for (const ch of raw) {
    if (/^[a-zA-Z0-9_-]$/.test(ch)) {
      encoded += ch;
    } else {
      const cp = ch.codePointAt(0);
      if (cp !== undefined) {
        encoded += `_u${cp.toString(16)}`;
      }
    }
  }
  const normalized = encoded.replace(/^_+/, '') || 'item';
  return `srs_${normalized}`.slice(0, 120);
}

/**
 * SM-2 spaced repetition scheduler with 10-minute in-session relearning on "Again"
 * and 1-day base interval reset.
 */
export function computeSm2Next(
  card: SrsCardRecord,
  grade: SrsGrade,
  now: number = Date.now()
): SrsCardRecord {
  const prevEase = typeof card.easeFactor === 'number' ? card.easeFactor : 2.5;
  const prevReps = typeof card.reps === 'number' ? card.reps : 0;
  const prevInterval = typeof card.intervalDays === 'number' ? card.intervalDays : 0;
  const prevLapses = typeof card.lapses === 'number' ? card.lapses : 0;

  if (grade === 'again') {
    const nextEase = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
    const relearnAt = now + TEN_MINUTES_MS;
    return {
      ...card,
      reps: 0,
      intervalDays: 1,
      easeFactor: nextEase,
      lapses: prevLapses + 1,
      dueAt: relearnAt,
      relearnDueAt: relearnAt,
      lastReviewedAt: now,
    };
  }

  if (grade === 'hard') {
    const nextInterval =
      prevReps === 0 ? 1 : Math.max(1, Math.round(Math.max(1, prevInterval) * 1.2));
    const nextEase = Math.max(1.3, Number((prevEase - 0.15).toFixed(2)));
    return {
      ...card,
      reps: prevReps + 1,
      intervalDays: nextInterval,
      easeFactor: nextEase,
      relearnDueAt: 0,
      dueAt: now + nextInterval * DAY_MS,
      lastReviewedAt: now,
    };
  }

  if (grade === 'good') {
    const nextInterval =
      prevReps === 0
        ? 1
        : prevReps === 1
          ? 6
          : Math.max(1, Math.round(Math.max(1, prevInterval) * prevEase));
    return {
      ...card,
      reps: prevReps + 1,
      intervalDays: nextInterval,
      easeFactor: prevEase,
      relearnDueAt: 0,
      dueAt: now + nextInterval * DAY_MS,
      lastReviewedAt: now,
    };
  }

  // 'easy'
  const nextInterval =
    prevReps === 0
      ? 4
      : Math.max(2, Math.round(Math.max(1, prevInterval) * prevEase * 1.3));
  const nextEase = Math.min(3.0, Number((prevEase + 0.15).toFixed(2)));
  return {
    ...card,
    reps: prevReps + 1,
    intervalDays: nextInterval,
    easeFactor: nextEase,
    relearnDueAt: 0,
    dueAt: now + nextInterval * DAY_MS,
    lastReviewedAt: now,
  };
}

export function formatSrsIntervalPreview(card: SrsCardRecord, grade: SrsGrade): string {
  if (grade === 'again') return '10m · 1d';
  const next = computeSm2Next(card, grade, 0);
  if (next.intervalDays >= 30) {
    const months = (next.intervalDays / 30).toFixed(1).replace(/\.0$/, '');
    return `${months}mo`;
  }
  return `${next.intervalDays}d`;
}

export function isSrsCardMastered(card: SrsCardRecord): boolean {
  return card.reps >= 2 && card.intervalDays >= 6;
}

export function createEmptyLessonStat(): LessonStatRecord {
  return {
    drillsCorrect: 0,
    drillsTotal: 0,
    challengesSolved: 0,
    challengesTotal: 0,
    grammarCorrect: 0,
    grammarTotal: 0,
    listeningCorrect: 0,
    listeningTotal: 0,
    readingCorrect: 0,
    readingTotal: 0,
    overallScore: 0,
    mastered: false,
    drillAnswers: {},
    grammarAnswers: {},
    listeningAnswers: {},
    readingAnswers: {},
    readingChoice: '',
    vocabQueuedCount: 0,
    vocabTotal: 0,
    kanjiPracticedChars: [],
    kanjiTracedChars: [],
    kanjiBlindPassedChars: [],
    kanjiBestScores: {},
    kanjiTotal: 0,
    speakingCompletedIds: [],
    speakingTotal: 0,
    writingCompletedIds: [],
    writingTotal: 0,
    vocabCompletedIds: [],
    grammarCompletedIds: [],
    drillCompletedIds: [],
    listeningCompletedIds: [],
    readingCompletedIds: [],
    coreCompletionPct: 0,
    coreCompleted: false,
  };
}

export interface LessonCoreTotals {
  vocabTotal: number;
  kanjiTotal: number;
  grammarTotal: number;
  drillsTotal: number;
  challengesTotal: number;
  listeningTotal: number;
  readingTotal: number;
}

export interface CorePillarMetric {
  done: number;
  total: number;
  pct: number;
  completed: boolean;
}

export interface LessonCoreProgressBreakdown {
  vocab: CorePillarMetric;
  kanji: CorePillarMetric;
  grammar: CorePillarMetric;
  drills: CorePillarMetric;
  listening: CorePillarMetric;
  reading: CorePillarMetric;
  completedPillars: number;
  totalCoreDone: number;
  totalCoreItems: number;
  coreCompletionPct: number;
  coreCompleted: boolean;
}

function buildPillarMetric(rawDone: number, rawTotal: number): CorePillarMetric {
  const total = Math.max(0, Math.round(rawTotal));
  const done = total > 0 ? Math.min(total, Math.max(0, Math.round(rawDone))) : 0;
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const completed = total > 0 && done >= total;
  return { done, total, pct, completed };
}

export function computeLessonCoreProgress(
  stat: LessonStatRecord,
  fallbackTotals?: Partial<LessonCoreTotals>
): LessonCoreProgressBreakdown {
  const vocabTotal = Math.max(stat.vocabTotal ?? 0, fallbackTotals?.vocabTotal ?? 0);
  const kanjiTotal = Math.max(stat.kanjiTotal ?? 0, fallbackTotals?.kanjiTotal ?? 0);
  const grammarTotal = Math.max(stat.grammarTotal ?? 0, fallbackTotals?.grammarTotal ?? 0);
  const drillsTotal = Math.max(stat.drillsTotal ?? 0, fallbackTotals?.drillsTotal ?? 0);
  const challengesTotal = Math.max(
    stat.challengesTotal ?? 0,
    fallbackTotals?.challengesTotal ?? 0
  );
  const listeningTotal = Math.max(
    stat.listeningTotal ?? 0,
    fallbackTotals?.listeningTotal ?? 0
  );
  const readingTotal = Math.max(stat.readingTotal ?? 0, fallbackTotals?.readingTotal ?? 0);

  const vocab = buildPillarMetric(
    Math.max((stat.vocabCompletedIds ?? []).length, stat.vocabQueuedCount ?? 0),
    vocabTotal
  );
  const kanji = buildPillarMetric((stat.kanjiPracticedChars ?? []).length, kanjiTotal);
  const grammar = buildPillarMetric(
    Math.max((stat.grammarCompletedIds ?? []).length, stat.grammarCorrect ?? 0),
    grammarTotal
  );
  const drillsDone =
    drillsTotal > 0
      ? Math.min(
          drillsTotal,
          Math.max((stat.drillCompletedIds ?? []).length, stat.drillsCorrect ?? 0)
        )
      : 0;
  const challengesDone =
    challengesTotal > 0 ? Math.min(challengesTotal, stat.challengesSolved ?? 0) : 0;
  const drills = buildPillarMetric(drillsDone + challengesDone, drillsTotal + challengesTotal);
  const listening = buildPillarMetric(
    Math.max((stat.listeningCompletedIds ?? []).length, stat.listeningCorrect ?? 0),
    listeningTotal
  );
  const reading = buildPillarMetric(
    Math.max((stat.readingCompletedIds ?? []).length, stat.readingCorrect ?? 0),
    readingTotal
  );

  const pillars = [vocab, kanji, grammar, drills, listening, reading];
  const completedPillars = pillars.filter((p) => p.completed).length;
  const totalCoreDone = pillars.reduce((acc, p) => acc + p.done, 0);
  const totalCoreItems = pillars.reduce((acc, p) => acc + p.total, 0);
  const coreCompleted = pillars.every((p) => p.completed);
  const rawPct =
    totalCoreDone === 0
      ? 0
      : Math.max(
          1,
          Math.round(pillars.reduce((acc, p) => acc + p.pct, 0) / pillars.length)
        );
  const coreCompletionPct = coreCompleted ? 100 : Math.min(99, rawPct);

  return {
    vocab,
    kanji,
    grammar,
    drills,
    listening,
    reading,
    completedPillars,
    totalCoreDone,
    totalCoreItems,
    coreCompletionPct,
    coreCompleted,
  };
}

export function computeLessonMasteryBreakdown(stat: LessonStatRecord): {
  drillsPct: number;
  grammarPct: number;
  listeningPct: number;
  readingPct: number;
  overallScore: number;
  mastered: boolean;
} {
  const drillsNum = stat.drillsCorrect + stat.challengesSolved;
  const drillsDen = stat.drillsTotal + stat.challengesTotal;
  const drillsPct = drillsDen > 0 ? Math.min(100, Math.round((drillsNum / drillsDen) * 100)) : 0;

  const grammarPct =
    stat.grammarTotal > 0 ? Math.min(100, Math.round((stat.grammarCorrect / stat.grammarTotal) * 100)) : 0;

  const listeningPct =
    stat.listeningTotal > 0
      ? Math.min(100, Math.round((stat.listeningCorrect / stat.listeningTotal) * 100))
      : 0;

  const readingPct =
    stat.readingTotal > 0 ? Math.min(100, Math.round((stat.readingCorrect / stat.readingTotal) * 100)) : 0;

  const overallScore = Math.round((drillsPct + grammarPct + listeningPct + readingPct) / 4);
  return {
    drillsPct,
    grammarPct,
    listeningPct,
    readingPct,
    overallScore,
    mastered: overallScore >= 70,
  };
}

export function computeKanaLesson00Metrics(stat: LessonStatRecord | undefined): {
  tracedCount: number;
  tracedTarget: number;
  queuedCount: number;
  quizBestCorrect: number;
  quizTotal: number;
  quizPct: number;
  overallPct: number;
  mastered: boolean;
} {
  const s = stat ?? createEmptyLessonStat();
  const tracedTarget = Math.max(92, s.kanjiTotal ?? 92);
  const tracedCount = Math.min(tracedTarget, (s.kanjiPracticedChars ?? []).length);
  const queuedCount = Math.max((s.vocabCompletedIds ?? []).length, s.vocabQueuedCount ?? 0);
  const quizTotal = Math.max(20, s.drillsTotal || 20);
  const quizBestCorrect = Math.min(quizTotal, Math.max(0, s.drillsCorrect ?? 0));
  const quizPct = s.drillsTotal > 0 ? Math.min(100, Math.round((quizBestCorrect / quizTotal) * 100)) : 0;

  const tracedPct = Math.min(100, Math.round((tracedCount / tracedTarget) * 100));
  const srsPct = Math.min(100, Math.round((queuedCount / 46) * 100));
  const overallPct = s.drillsTotal > 0
    ? Math.min(100, Math.round(quizPct * 0.6 + tracedPct * 0.25 + srsPct * 0.15))
    : Math.min(100, Math.round(tracedPct * 0.65 + srsPct * 0.35));
  const mastered = s.drillsTotal > 0 && quizPct >= 75;

  return {
    tracedCount,
    tracedTarget,
    queuedCount,
    quizBestCorrect,
    quizTotal,
    quizPct,
    overallPct,
    mastered,
  };
}
