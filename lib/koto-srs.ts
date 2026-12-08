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
    kanjiTotal: 0,
    speakingCompletedIds: [],
    speakingTotal: 0,
    writingCompletedIds: [],
    writingTotal: 0,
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
