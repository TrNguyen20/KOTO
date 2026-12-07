import { JlptLevel } from '@/lib/koto-data';
import { ExamAttemptRecord } from '@/lib/koto-db-types';

export type ExamJlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type ExamQuestionKind = 'drill' | 'grammar' | 'reading' | 'listening';
export type ExamSectionId = 'lang_read' | 'vocab' | 'grammar_read' | 'listening';
export type ExamVerdict = 'PASS' | 'FAIL_CUTOFF' | 'FAIL_SCORE';

export type ExamScope =
  | 'all-n5'
  | 'n4-unit6'
  | 'n4-unit7'
  | 'n4-unit8'
  | 'n4-unit9'
  | 'n4-unit10'
  | 'all-n4'
  | 'n3-unit11'
  | 'n3-unit12'
  | 'n3-unit13'
  | 'n3-unit14'
  | 'n3-unit15'
  | 'all-n3'
  | 'n2-unit16'
  | 'n2-unit17'
  | 'n2-unit18'
  | 'n2-unit19'
  | 'all-n2'
  | 'n1-unit20'
  | 'n1-unit21'
  | 'n1-unit22'
  | 'all-n1'
  | 'all-available'
  | 'studied-only';

export interface JlptSectionSpec {
  id: ExamSectionId;
  kinds: ExamQuestionKind[];
  labelVi: string;
  labelEn: string;
  shortLabelVi: string;
  shortLabelEn: string;
  maxScore: number;
  minPass: number;
  mockSeconds: number;
  remediationRoute: 'vocabulary-lab' | 'grammar-studio' | 'listening-and-shadowing';
  remediationLabelVi: string;
  remediationLabelEn: string;
}

export interface JlptLevelStandard {
  level: ExamJlptLevel;
  totalMax: 180;
  passScore: number;
  officialMinutesNoteVi: string;
  officialMinutesNoteEn: string;
  sections: JlptSectionSpec[];
}

export const JLPT_STANDARDS: Record<ExamJlptLevel, JlptLevelStandard> = {
  N5: {
    level: 'N5',
    totalMax: 180,
    passScore: 80,
    officialMinutesNoteVi: 'Thi thật: 90 phút · Đỗ ≥ 80/180 · Liệt < 38 (Ngôn ngữ/Đọc) & < 19 (Nghe)',
    officialMinutesNoteEn: 'Official: 90m · Pass ≥ 80/180 · Cutoff < 38 (Lang/Read) & < 19 (Listening)',
    sections: [
      {
        id: 'lang_read',
        kinds: ['drill', 'grammar', 'reading'],
        labelVi: 'Tiết 1 · Kiến thức ngôn ngữ & Đọc hiểu',
        labelEn: 'Section 1 · Language Knowledge & Reading',
        shortLabelVi: 'Từ vựng · Ngữ pháp · Đọc',
        shortLabelEn: 'Lang & Reading',
        maxScore: 120,
        minPass: 38,
        mockSeconds: 20 * 60,
        remediationRoute: 'grammar-studio',
        remediationLabelVi: 'Luyện Ngữ pháp & Đọc hiểu',
        remediationLabelEn: 'Open Grammar & Reading Studio',
      },
      {
        id: 'listening',
        kinds: ['listening'],
        labelVi: 'Tiết 2 · Nghe hiểu (聴解)',
        labelEn: 'Section 2 · Listening (聴解)',
        shortLabelVi: 'Nghe hiểu (聴解)',
        shortLabelEn: 'Listening (聴解)',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 10 * 60,
        remediationRoute: 'listening-and-shadowing',
        remediationLabelVi: 'Mở Lab Nghe hiểu',
        remediationLabelEn: 'Open Listening Lab',
      },
    ],
  },
  N4: {
    level: 'N4',
    totalMax: 180,
    passScore: 90,
    officialMinutesNoteVi: 'Thi thật: 115 phút · Đỗ ≥ 90/180 · Liệt < 38 (Ngôn ngữ/Đọc) & < 19 (Nghe)',
    officialMinutesNoteEn: 'Official: 115m · Pass ≥ 90/180 · Cutoff < 38 (Lang/Read) & < 19 (Listening)',
    sections: [
      {
        id: 'lang_read',
        kinds: ['drill', 'grammar', 'reading'],
        labelVi: 'Tiết 1 · Kiến thức ngôn ngữ & Đọc hiểu',
        labelEn: 'Section 1 · Language Knowledge & Reading',
        shortLabelVi: 'Từ vựng · Ngữ pháp · Đọc',
        shortLabelEn: 'Lang & Reading',
        maxScore: 120,
        minPass: 38,
        mockSeconds: 20 * 60,
        remediationRoute: 'grammar-studio',
        remediationLabelVi: 'Luyện Ngữ pháp & Đọc hiểu',
        remediationLabelEn: 'Open Grammar & Reading Studio',
      },
      {
        id: 'listening',
        kinds: ['listening'],
        labelVi: 'Tiết 2 · Nghe hiểu (聴解)',
        labelEn: 'Section 2 · Listening (聴解)',
        shortLabelVi: 'Nghe hiểu (聴解)',
        shortLabelEn: 'Listening (聴解)',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 10 * 60,
        remediationRoute: 'listening-and-shadowing',
        remediationLabelVi: 'Mở Lab Nghe hiểu',
        remediationLabelEn: 'Open Listening Lab',
      },
    ],
  },
  N3: {
    level: 'N3',
    totalMax: 180,
    passScore: 95,
    officialMinutesNoteVi: 'Thi thật: 140 phút · Đỗ ≥ 95/180 · Liệt < 19/60 ở cả 3 phần thi',
    officialMinutesNoteEn: 'Official: 140m · Pass ≥ 95/180 · Cutoff < 19/60 across all 3 sections',
    sections: [
      {
        id: 'vocab',
        kinds: ['drill'],
        labelVi: 'Tiết 1 · Kiến thức ngôn ngữ (Từ vựng)',
        labelEn: 'Section 1 · Language Knowledge (Vocab)',
        shortLabelVi: 'Từ vựng (文字・語彙)',
        shortLabelEn: 'Vocabulary',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 6 * 60,
        remediationRoute: 'vocabulary-lab',
        remediationLabelVi: 'Mở Lab Từ vựng',
        remediationLabelEn: 'Open Vocabulary Lab',
      },
      {
        id: 'grammar_read',
        kinds: ['grammar', 'reading'],
        labelVi: 'Tiết 2 · Ngữ pháp & Đọc hiểu',
        labelEn: 'Section 2 · Grammar & Reading',
        shortLabelVi: 'Ngữ pháp · Đọc hiểu',
        shortLabelEn: 'Grammar & Reading',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 14 * 60,
        remediationRoute: 'grammar-studio',
        remediationLabelVi: 'Mở Studio Ngữ pháp',
        remediationLabelEn: 'Open Grammar Studio',
      },
      {
        id: 'listening',
        kinds: ['listening'],
        labelVi: 'Tiết 3 · Nghe hiểu (聴解)',
        labelEn: 'Section 3 · Listening (聴解)',
        shortLabelVi: 'Nghe hiểu (聴解)',
        shortLabelEn: 'Listening (聴解)',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 10 * 60,
        remediationRoute: 'listening-and-shadowing',
        remediationLabelVi: 'Mở Lab Nghe hiểu',
        remediationLabelEn: 'Open Listening Lab',
      },
    ],
  },
  N2: {
    level: 'N2',
    totalMax: 180,
    passScore: 90,
    officialMinutesNoteVi: 'Thi thật: 155 phút · Đỗ ≥ 90/180 · Liệt < 19/60 ở cả 3 phần thi',
    officialMinutesNoteEn: 'Official: 155m · Pass ≥ 90/180 · Cutoff < 19/60 across all 3 sections',
    sections: [
      {
        id: 'vocab',
        kinds: ['drill'],
        labelVi: 'Tiết 1 · Kiến thức ngôn ngữ (Hán tự & Từ vựng N2)',
        labelEn: 'Section 1 · Language Knowledge (N2 Vocab)',
        shortLabelVi: 'Từ vựng (文字・語彙)',
        shortLabelEn: 'Vocabulary',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 7 * 60,
        remediationRoute: 'vocabulary-lab',
        remediationLabelVi: 'Mở Lab Từ vựng',
        remediationLabelEn: 'Open Vocabulary Lab',
      },
      {
        id: 'grammar_read',
        kinds: ['grammar', 'reading'],
        labelVi: 'Tiết 2 · Ngữ pháp & Đọc hiểu chuyên sâu',
        labelEn: 'Section 2 · N2 Grammar & Reading',
        shortLabelVi: 'Ngữ pháp · Đọc hiểu',
        shortLabelEn: 'Grammar & Reading',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 15 * 60,
        remediationRoute: 'grammar-studio',
        remediationLabelVi: 'Mở Studio Ngữ pháp',
        remediationLabelEn: 'Open Grammar Studio',
      },
      {
        id: 'listening',
        kinds: ['listening'],
        labelVi: 'Tiết 3 · Nghe hiểu (聴解 N2)',
        labelEn: 'Section 3 · Listening (N2 聴解)',
        shortLabelVi: 'Nghe hiểu (聴解)',
        shortLabelEn: 'Listening (聴解)',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 10 * 60,
        remediationRoute: 'listening-and-shadowing',
        remediationLabelVi: 'Mở Lab Nghe hiểu',
        remediationLabelEn: 'Open Listening Lab',
      },
    ],
  },
  N1: {
    level: 'N1',
    totalMax: 180,
    passScore: 100,
    officialMinutesNoteVi: 'Thi thật: 170 phút · Đỗ ≥ 100/180 · Liệt < 19/60 ở cả 3 phần thi',
    officialMinutesNoteEn: 'Official: 170m · Pass ≥ 100/180 · Cutoff < 19/60 across all 3 sections',
    sections: [
      {
        id: 'vocab',
        kinds: ['drill'],
        labelVi: 'Tiết 1 · Kiến thức ngôn ngữ (Hán tự & Từ vựng N1)',
        labelEn: 'Section 1 · Language Knowledge (N1 Vocab)',
        shortLabelVi: 'Từ vựng (文字・語彙)',
        shortLabelEn: 'Vocabulary',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 7 * 60,
        remediationRoute: 'vocabulary-lab',
        remediationLabelVi: 'Mở Lab Từ vựng',
        remediationLabelEn: 'Open Vocabulary Lab',
      },
      {
        id: 'grammar_read',
        kinds: ['grammar', 'reading'],
        labelVi: 'Tiết 2 · Ngữ pháp & Đọc hiểu học thuật N1',
        labelEn: 'Section 2 · N1 Grammar & Reading',
        shortLabelVi: 'Ngữ pháp · Đọc hiểu',
        shortLabelEn: 'Grammar & Reading',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 16 * 60,
        remediationRoute: 'grammar-studio',
        remediationLabelVi: 'Mở Studio Ngữ pháp',
        remediationLabelEn: 'Open Grammar Studio',
      },
      {
        id: 'listening',
        kinds: ['listening'],
        labelVi: 'Tiết 3 · Nghe hiểu (聴解 N1)',
        labelEn: 'Section 3 · Listening (N1 聴解)',
        shortLabelVi: 'Nghe hiểu (聴解)',
        shortLabelEn: 'Listening (聴解)',
        maxScore: 60,
        minPass: 19,
        mockSeconds: 11 * 60,
        remediationRoute: 'listening-and-shadowing',
        remediationLabelVi: 'Mở Lab Nghe hiểu',
        remediationLabelEn: 'Open Listening Lab',
      },
    ],
  },
};

export function normalizeExamJlptLevel(jlpt?: JlptLevel | string): ExamJlptLevel {
  if (jlpt === 'N1') return 'N1';
  if (jlpt === 'N2') return 'N2';
  if (jlpt === 'N3') return 'N3';
  if (jlpt === 'N4') return 'N4';
  return 'N5';
}

export function resolveScopeJlptLevel(
  scope: ExamScope | string,
  fallbackActiveJlpt?: JlptLevel
): ExamJlptLevel {
  if (scope === 'all-n1' || scope.startsWith('n1-')) return 'N1';
  if (scope === 'all-n2' || scope.startsWith('n2-')) return 'N2';
  if (scope === 'all-n3' || scope.startsWith('n3-')) return 'N3';
  if (scope === 'all-n4' || scope.startsWith('n4-')) return 'N4';
  if (scope === 'all-n5') return 'N5';
  return normalizeExamJlptLevel(fallbackActiveJlpt);
}

export function getLessonJlptLevel(lessonNumber: number): ExamJlptLevel {
  if (lessonNumber >= 91) return 'N1';
  if (lessonNumber >= 75) return 'N2';
  if (lessonNumber >= 51) return 'N3';
  if (lessonNumber >= 26) return 'N4';
  return 'N5';
}

export function isFullLevelScope(scope: ExamScope | string): boolean {
  return (
    scope === 'all-n5' ||
    scope === 'all-n4' ||
    scope === 'all-n3' ||
    scope === 'all-n2' ||
    scope === 'all-n1'
  );
}

export function stripOptionEnglishGloss(raw: string): string {
  const withoutDash = raw.replace(/\s+—\s+[A-Za-z0-9“"'].*$/, '').trim();
  const stripped = withoutDash.replace(/\s*\([A-Za-z0-9“"'][^()]*\)\s*$/, '').trim();
  return stripped.length > 0 ? stripped : raw;
}

export interface SectionScoreResult {
  spec: JlptSectionSpec;
  correct: number;
  total: number;
  scaled: number;
  applicable: boolean;
  passedCutoff: boolean;
}

export interface JlptDiagnosticBreakdown {
  level: ExamJlptLevel;
  passScore: number;
  totalScaled: number;
  totalCorrect: number;
  totalQuestions: number;
  sectionResults: SectionScoreResult[];
  failedCutoffSections: SectionScoreResult[];
  verdict: ExamVerdict;
  hasSectionData: boolean;
}

function buildBreakdownFromSectionCounts(
  level: ExamJlptLevel,
  countsByKind: Record<ExamQuestionKind, { correct: number; total: number }>,
  overrideTotalScaled?: number
): JlptDiagnosticBreakdown {
  const standard = JLPT_STANDARDS[level];
  let totalCorrect = 0;
  let totalQuestions = 0;
  for (const kind of ['drill', 'grammar', 'reading', 'listening'] as const) {
    totalCorrect += countsByKind[kind].correct;
    totalQuestions += countsByKind[kind].total;
  }

  const sectionResults: SectionScoreResult[] = standard.sections.map((spec) => {
    let correct = 0;
    let total = 0;
    for (const kind of spec.kinds) {
      correct += countsByKind[kind].correct;
      total += countsByKind[kind].total;
    }
    const applicable = total > 0;
    const scaled = applicable ? Math.round((correct / total) * spec.maxScore) : 0;
    const passedCutoff = !applicable || scaled >= spec.minPass;
    return {
      spec,
      correct,
      total,
      scaled,
      applicable,
      passedCutoff,
    };
  });

  const allApplicable = sectionResults.every((s) => s.applicable);
  const sumSectionScaled = sectionResults.reduce((acc, s) => acc + s.scaled, 0);
  const computedTotalScaled =
    totalQuestions === 0
      ? 0
      : allApplicable
        ? Math.min(180, sumSectionScaled)
        : Math.min(180, Math.round((totalCorrect / Math.max(1, totalQuestions)) * 180));

  const totalScaled =
    typeof overrideTotalScaled === 'number' ? overrideTotalScaled : computedTotalScaled;
  const failedCutoffSections = sectionResults.filter((s) => s.applicable && !s.passedCutoff);

  const verdict: ExamVerdict =
    totalScaled >= standard.passScore && failedCutoffSections.length === 0
      ? 'PASS'
      : failedCutoffSections.length > 0 && totalScaled >= standard.passScore
        ? 'FAIL_CUTOFF'
        : 'FAIL_SCORE';

  return {
    level,
    passScore: standard.passScore,
    totalScaled,
    totalCorrect,
    totalQuestions,
    sectionResults,
    failedCutoffSections,
    verdict,
    hasSectionData: totalQuestions > 0,
  };
}

export function computeJlptScaledBreakdown(
  level: ExamJlptLevel,
  questions: { id: string; kind: ExamQuestionKind; correctIdx: number }[],
  answers: Record<string, number>
): JlptDiagnosticBreakdown {
  const counts: Record<ExamQuestionKind, { correct: number; total: number }> = {
    drill: { correct: 0, total: 0 },
    grammar: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
  };

  for (const q of questions) {
    counts[q.kind].total += 1;
    if (answers[q.id] === q.correctIdx) {
      counts[q.kind].correct += 1;
    }
  }

  return buildBreakdownFromSectionCounts(level, counts);
}

export function evaluateStoredExamAttempt(attempt: ExamAttemptRecord): JlptDiagnosticBreakdown {
  const level = normalizeExamJlptLevel(attempt.jlpt);
  const standard = JLPT_STANDARDS[level];
  const stats = attempt.topicStats ?? {};

  const hasSectionKeys =
    Boolean(stats.SEC_drill) ||
    Boolean(stats.SEC_grammar) ||
    Boolean(stats.SEC_reading) ||
    Boolean(stats.SEC_listening);

  if (!hasSectionKeys) {
    return {
      level,
      passScore: standard.passScore,
      totalScaled: attempt.scaledScore,
      totalCorrect: attempt.correctCount,
      totalQuestions: attempt.totalQuestions,
      sectionResults: [],
      failedCutoffSections: [],
      verdict: attempt.scaledScore >= standard.passScore ? 'PASS' : 'FAIL_SCORE',
      hasSectionData: false,
    };
  }

  const counts: Record<ExamQuestionKind, { correct: number; total: number }> = {
    drill: stats.SEC_drill ?? { correct: 0, total: 0 },
    grammar: stats.SEC_grammar ?? { correct: 0, total: 0 },
    reading: stats.SEC_reading ?? { correct: 0, total: 0 },
    listening: stats.SEC_listening ?? { correct: 0, total: 0 },
  };

  return buildBreakdownFromSectionCounts(level, counts);
}

export interface LevelExamSummary {
  level: ExamJlptLevel;
  bestScore: number;
  bestAttempt: ExamAttemptRecord | null;
  bestDiagnostic: JlptDiagnosticBreakdown | null;
  officialMockBestScore: number;
  latestAttempt: ExamAttemptRecord | null;
  latestDiagnostic: JlptDiagnosticBreakdown | null;
  attemptsCount: number;
}

export function summarizeExamAttemptsByLevel(
  attempts: ExamAttemptRecord[]
): Record<ExamJlptLevel, LevelExamSummary> {
  const createEmpty = (level: ExamJlptLevel): LevelExamSummary => ({
    level,
    bestScore: 0,
    bestAttempt: null,
    bestDiagnostic: null,
    officialMockBestScore: 0,
    latestAttempt: null,
    latestDiagnostic: null,
    attemptsCount: 0,
  });

  const result: Record<ExamJlptLevel, LevelExamSummary> = {
    N5: createEmpty('N5'),
    N4: createEmpty('N4'),
    N3: createEmpty('N3'),
    N2: createEmpty('N2'),
    N1: createEmpty('N1'),
  };

  for (const att of attempts) {
    const level = normalizeExamJlptLevel(att.jlpt);
    const bucket = result[level];
    const diag = evaluateStoredExamAttempt(att);
    const effectiveScore = diag.hasSectionData ? diag.totalScaled : att.scaledScore;

    bucket.attemptsCount += 1;
    if (!bucket.latestAttempt) {
      bucket.latestAttempt = att;
      bucket.latestDiagnostic = diag;
    }

    if (att.mode === 'mock' && isFullLevelScope(att.scope)) {
      bucket.officialMockBestScore = Math.max(bucket.officialMockBestScore, effectiveScore);
    }

    if (!bucket.bestAttempt || effectiveScore > bucket.bestScore) {
      bucket.bestScore = effectiveScore;
      bucket.bestAttempt = att;
      bucket.bestDiagnostic = diag;
    }
  }

  return result;
}
