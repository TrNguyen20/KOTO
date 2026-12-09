import { JlptLevel, LessonChallenge, RubySegment } from '@/lib/koto-data';

export type MinnaLessonStatus = 'available' | 'coming-soon';
export type ContentTier = 'core' | 'deep';

export interface MinnaUnitMeta {
  unitNumber: number;
  jlpt: JlptLevel;
  titleJp: string;
  titleEn: string;
  titleVi: string;
  lessonRange: [number, number];
  description: string;
  descriptionVi?: string;
}

export interface MinnaLessonMeta {
  lessonNumber: number;
  jlpt: JlptLevel;
  unitNumber: number;
  titleJp: string;
  titleEn: string;
  titleVi: string;
  topicTag: string;
  topicTagVi?: string;
  grammarSummary: string[];
  status: MinnaLessonStatus;
}

export interface MinnaVocabEntry {
  id: string;
  lesson: number;
  word: string;
  reading: string;
  romaji: string;
  pos: string;
  meaningEn: string;
  meaningVi: string;
  pitchType: string;
  pitchMarker: string;
  register?: string;
  registerVi?: string;
  nuanceNote?: string;
  nuanceNoteVi?: string;
  tier?: ContentTier;
  audioUrl?: string;
  example: {
    segments: RubySegment[];
    romaji: string;
    en: string;
    vi: string;
  };
}

export interface MinnaGrammarEntry {
  id: string;
  lesson: number;
  title: string;
  shortLabel: string;
  patternFormula: string;
  summaryEn: string;
  summaryVi: string;
  register?: string;
  registerVi?: string;
  ruleAlpha: {
    tag: string;
    tagVi?: string;
    jpLabel: string;
    lhs: string;
    lhsVi?: string;
    particle: string;
    rhs: string;
    rhsVi?: string;
    examples: string;
    examplesVi?: string;
  };
  ruleBeta: {
    tag: string;
    tagVi?: string;
    jpLabel: string;
    lhs: string;
    lhsVi?: string;
    particle: string;
    rhs: string;
    rhsVi?: string;
    examples: string;
    examplesVi?: string;
  };
  mnemonic: string;
  mnemonicVi?: string;
  examples: {
    segments: RubySegment[];
    plainText: string;
    romaji: string;
    en: string;
    vi: string;
    audioUrl?: string;
  }[];
  trap: {
    wrong: string;
    right: string;
    note: string;
    noteVi?: string;
  };
  quiz: {
    id: string;
    promptBefore: string;
    promptAfter: string;
    en: string;
    vi?: string;
    correctKey: string;
    options: { key: string; label: string; sub: string; subVi?: string }[];
    explanation: string;
    explanationVi?: string;
  }[];
}

export interface MinnaKanjiEntry {
  char: string;
  lesson: number;
  jlpt: JlptLevel;
  meaning: string;
  meaningVi: string;
  strokes: number;
  radical: string;
  radicalVi?: string;
  onyomi: string;
  kunyomi: string;
  compounds: {
    word: string;
    reading: string;
    romaji: string;
    meaning: string;
    meaningVi: string;
  }[];
  mnemonic: string;
  mnemonicVi?: string;
  tier?: ContentTier;
}

export interface MinnaListeningToken {
  surface: string;
  reading: string;
  pos: string;
  gloss: string;
  glossVi?: string;
  particle?: boolean;
}

export interface MinnaListeningSegment {
  id: string;
  lesson: number;
  title: string;
  titleVi?: string;
  speaker: string;
  plain: string;
  romaji: string;
  en: string;
  vi: string;
  audioUrl?: string;
  tokens: MinnaListeningToken[];
  comprehension: {
    question: string;
    questionVi?: string;
    options: { id: string; label: string; labelVi?: string }[];
    correctId: string;
  };
  pitchMoras: string[];
}

export interface MinnaReadingQuestion {
  id: string;
  prompt: string;
  promptJp?: string;
  promptVi?: string;
  options: { id: string; label: string; labelVi?: string }[];
  correctId: string;
  explanation: string;
  explanationVi?: string;
  tier?: ContentTier;
  questionType?: string;
}

export interface MinnaReadingPassage {
  lesson: number;
  title: string;
  titleEn: string;
  titleVi: string;
  tier?: ContentTier;
  textType?: string;
  audioUrl?: string;
  sentences: {
    segments: RubySegment[];
    plain: string;
    romaji: string;
    en: string;
    vi: string;
  }[];
  question: {
    prompt: string;
    promptVi?: string;
    options: { id: string; label: string; labelVi?: string }[];
    correctId: string;
    explanation: string;
    explanationVi?: string;
    tier?: ContentTier;
    questionType?: string;
  };
  questions?: MinnaReadingQuestion[];
}

export interface MinnaDrillQuestion {
  id: string;
  prompt: string;
  en: string;
  vi?: string;
  options: string[];
  optionsVi?: string[];
  correctIdx: number;
  explanation: string;
  explanationVi?: string;
  tier?: ContentTier;
  skillTag?: string;
  skillTagVi?: string;
}

export interface MinnaLessonPack {
  lessonNumber: number;
  vocab: MinnaVocabEntry[];
  grammar: MinnaGrammarEntry[];
  kanji: MinnaKanjiEntry[];
  listening: MinnaListeningSegment[];
  reading: MinnaReadingPassage;
  extraReadings?: MinnaReadingPassage[];
  exercises: {
    challenges: LessonChallenge[];
    drills: MinnaDrillQuestion[];
  };
}
