import fs from 'node:fs';
import path from 'node:path';
import { AVAILABLE_LESSON_NUMBERS, getLessonMeta } from '../lib/minna-index';
import { loadBaseMinnaLessonPack } from '../lib/minna/loader';
import { N5_UNIT_1_LESSONS } from '../lib/minna/n5-unit1';
import { N5_UNIT_2_LESSONS } from '../lib/minna/n5-unit2';
import { N5_UNIT_3_LESSONS } from '../lib/minna/n5-unit3';
import { N5_UNIT_4_LESSONS } from '../lib/minna/n5-unit4';
import { N5_UNIT_5_LESSONS } from '../lib/minna/n5-unit5';
import { N4_UNIT_6_LESSONS } from '../lib/minna/n4-unit6';
import { N4_UNIT_7_LESSONS } from '../lib/minna/n4-unit7';
import { N4_UNIT_8_LESSONS } from '../lib/minna/n4-unit8';
import { N4_UNIT_9_LESSONS } from '../lib/minna/n4-unit9';
import { N4_UNIT_10_LESSONS } from '../lib/minna/n4-unit10';
import { getReadingQuestions } from '../lib/minna/reading-questions';
import type { LessonChallenge, LessonTile, RubySegment } from '../lib/koto-data';
import type {
  ContentTier,
  MinnaDrillQuestion,
  MinnaKanjiEntry,
  MinnaLessonPack,
  MinnaReadingPassage,
  MinnaReadingQuestion,
  MinnaVocabEntry,
} from '../lib/minna-types';
import type { N5SearchEntry } from '../lib/minna/n5-engine';

const ROOT = process.cwd();
const SEARCH_INDEX_PATH = path.resolve(ROOT, 'lib/minna/search-index.json');

interface UnitConfig {
  unitNum: number;
  startLesson: number;
  endLesson: number;
  jlptDefault: 'N5' | 'N4';
  csvDir: string;
  kanjivgPath: string;
  lessons: MinnaLessonPack[];
}

const UNIT_CONFIGS: Record<number, UnitConfig> = {
  1: {
    unitNum: 1,
    startLesson: 1,
    endLesson: 5,
    jlptDefault: 'N5',
    csvDir: path.resolve(ROOT, 'content/sheets/unit1'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n5.json'),
    lessons: N5_UNIT_1_LESSONS,
  },
  2: {
    unitNum: 2,
    startLesson: 6,
    endLesson: 10,
    jlptDefault: 'N5',
    csvDir: path.resolve(ROOT, 'content/sheets/unit2'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n5.json'),
    lessons: N5_UNIT_2_LESSONS,
  },
  3: {
    unitNum: 3,
    startLesson: 11,
    endLesson: 15,
    jlptDefault: 'N5',
    csvDir: path.resolve(ROOT, 'content/sheets/unit3'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n5.json'),
    lessons: N5_UNIT_3_LESSONS,
  },
  4: {
    unitNum: 4,
    startLesson: 16,
    endLesson: 20,
    jlptDefault: 'N5',
    csvDir: path.resolve(ROOT, 'content/sheets/unit4'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n5.json'),
    lessons: N5_UNIT_4_LESSONS,
  },
  5: {
    unitNum: 5,
    startLesson: 21,
    endLesson: 25,
    jlptDefault: 'N5',
    csvDir: path.resolve(ROOT, 'content/sheets/unit5'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n5.json'),
    lessons: N5_UNIT_5_LESSONS,
  },
  6: {
    unitNum: 6,
    startLesson: 26,
    endLesson: 30,
    jlptDefault: 'N4',
    csvDir: path.resolve(ROOT, 'content/sheets/unit6'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n4-unit6.json'),
    lessons: N4_UNIT_6_LESSONS,
  },
  7: {
    unitNum: 7,
    startLesson: 31,
    endLesson: 35,
    jlptDefault: 'N4',
    csvDir: path.resolve(ROOT, 'content/sheets/unit7'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n4-unit7.json'),
    lessons: N4_UNIT_7_LESSONS,
  },
  8: {
    unitNum: 8,
    startLesson: 36,
    endLesson: 40,
    jlptDefault: 'N4',
    csvDir: path.resolve(ROOT, 'content/sheets/unit8'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n4-unit8.json'),
    lessons: N4_UNIT_8_LESSONS,
  },
  9: {
    unitNum: 9,
    startLesson: 41,
    endLesson: 45,
    jlptDefault: 'N4',
    csvDir: path.resolve(ROOT, 'content/sheets/unit9'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n4-unit9.json'),
    lessons: N4_UNIT_9_LESSONS,
  },
  10: {
    unitNum: 10,
    startLesson: 46,
    endLesson: 50,
    jlptDefault: 'N4',
    csvDir: path.resolve(ROOT, 'content/sheets/unit10'),
    kanjivgPath: path.resolve(ROOT, 'lib/kanjivg-n4-unit10.json'),
    lessons: N4_UNIT_10_LESSONS,
  },
};

function getUnitConfig(unitNum: number): UnitConfig {
  const cfg = UNIT_CONFIGS[unitNum];
  if (!cfg) {
    throw new Error(`Unsupported unit ${unitNum} (supported: 1..10)`);
  }
  return cfg;
}

// ---------------------------------------------------------------------------
// RFC-4180 CSV parser & writer
// ---------------------------------------------------------------------------

function escapeCsvCell(raw: string | number | undefined | null): string {
  const s = raw === undefined || raw === null ? '' : String(raw);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function writeCsvFile(filePath: string, headers: string[], rows: Record<string, string | number>[]): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines: string[] = [headers.map((h) => escapeCsvCell(h)).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h] ?? '')).join(','));
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

function parseCsvRows(content: string): Record<string, string>[] {
  const clean = content.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(field);
      records.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      records.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }

  const nonEmpty = records.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmpty.length === 0) return [];
  const headers = nonEmpty[0].map((h) => h.trim());
  const out: Record<string, string>[] = [];
  for (let r = 1; r < nonEmpty.length; r++) {
    const rec: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      rec[headers[c]] = (nonEmpty[r][c] ?? '').trim();
    }
    out.push(rec);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Ruby notation serializer & parser: 私[わたし] & {お手洗い}[おてあらい]
// ---------------------------------------------------------------------------

const PURE_KANJI_OR_NUM_RE = /^[\u4E00-\u9FAF\u3400-\u4DBF々ヶ0-9０-９A-Za-z]+$/;

function serializeRubySegments(segments: RubySegment[]): string {
  return segments
    .map((seg) => {
      if (!seg.rt) return seg.text;
      if (PURE_KANJI_OR_NUM_RE.test(seg.text)) {
        return `${seg.text}[${seg.rt}]`;
      }
      return `{${seg.text}}[${seg.rt}]`;
    })
    .join('');
}

function parseRubyNotation(notation: string): RubySegment[] {
  const segments: RubySegment[] = [];
  const pattern =
    /\{([^}]+)\}\[([^\[\]]+)\]|([\u4E00-\u9FAF\u3400-\u4DBF々ヶ0-9０-９A-Za-z]+)\[([^\[\]]+)\]/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(notation)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ text: notation.slice(lastIdx, match.index) });
    }
    if (match[1] !== undefined && match[2] !== undefined) {
      segments.push({ text: match[1], rt: match[2] });
    } else if (match[3] !== undefined && match[4] !== undefined) {
      segments.push({ text: match[3], rt: match[4] });
    }
    lastIdx = pattern.lastIndex;
  }

  if (lastIdx < notation.length) {
    segments.push({ text: notation.slice(lastIdx) });
  }

  return segments.filter((s) => s.text.length > 0);
}

// ---------------------------------------------------------------------------
// Deterministic tile shuffler (avoids answer-order leaks & keeps git diff stable)
// ---------------------------------------------------------------------------

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(items: T[], seedKey: string): T[] {
  const arr = [...items];
  let seed = hashString(seedKey) || 1337;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------------------------------------------------------------------------
// CSV Headers
// ---------------------------------------------------------------------------

const VOCAB_HEADERS = [
  'id',
  'lesson',
  'tier',
  'status',
  'word',
  'reading',
  'romaji',
  'pos',
  'meaningEn',
  'meaningVi',
  'pitchType',
  'pitchMarker',
  'register',
  'nuanceNote',
  'exampleRuby',
  'exampleRomaji',
  'exampleEn',
  'exampleVi',
];

const KANJI_HEADERS = [
  'char',
  'lesson',
  'tier',
  'status',
  'jlpt',
  'meaning',
  'meaningVi',
  'strokes',
  'radical',
  'onyomi',
  'kunyomi',
  'compoundsSpec',
  'mnemonic',
];

const READING_PASSAGES_HEADERS = [
  'passageId',
  'lesson',
  'tier',
  'status',
  'textType',
  'title',
  'titleEn',
  'titleVi',
  'sentencesRuby',
  'sentencesRomaji',
  'sentencesEn',
  'sentencesVi',
];

const READING_QUESTIONS_HEADERS = [
  'passageId',
  'lesson',
  'questionId',
  'tier',
  'status',
  'questionType',
  'prompt',
  'promptVi',
  'optionsSpec',
  'correctId',
  'explanation',
  'explanationVi',
];

const CHALLENGES_HEADERS = [
  'id',
  'lesson',
  'tier',
  'status',
  'code',
  'category',
  'venue',
  'promptTitle',
  'promptDesc',
  'slotsSpec',
  'distractorsSpec',
  'literalTranslation',
  'fullJapanese',
  'pitchMorasSpec',
];

const DRILLS_HEADERS = [
  'id',
  'lesson',
  'tier',
  'status',
  'skillTag',
  'prompt',
  'en',
  'optionsSpec',
  'correctIdx',
  'explanation',
];

// ---------------------------------------------------------------------------
// Export Unit (1..10) -> content/sheets/unit{N}/*.csv
// ---------------------------------------------------------------------------

function exportUnit(unitNum: number) {
  const cfg = getUnitConfig(unitNum);
  const vocabRows: Record<string, string | number>[] = [];
  const kanjiRows: Record<string, string | number>[] = [];
  const passageRows: Record<string, string | number>[] = [];
  const questionRows: Record<string, string | number>[] = [];
  const challengeRows: Record<string, string | number>[] = [];
  const drillRows: Record<string, string | number>[] = [];

  for (const pack of cfg.lessons) {
    const lesson = pack.lessonNumber;
    const tag = `l${String(lesson).padStart(2, '0')}`;

    for (const v of pack.vocab) {
      vocabRows.push({
        id: v.id,
        lesson,
        tier: v.tier ?? 'core',
        status: 'ready',
        word: v.word,
        reading: v.reading,
        romaji: v.romaji,
        pos: v.pos,
        meaningEn: v.meaningEn,
        meaningVi: v.meaningVi,
        pitchType: v.pitchType,
        pitchMarker: v.pitchMarker,
        register: v.register ?? '',
        nuanceNote: v.nuanceNote ?? '',
        exampleRuby: serializeRubySegments(v.example.segments),
        exampleRomaji: v.example.romaji,
        exampleEn: v.example.en,
        exampleVi: v.example.vi,
      });
    }

    for (const k of pack.kanji) {
      kanjiRows.push({
        char: k.char,
        lesson,
        tier: k.tier ?? 'core',
        status: 'ready',
        jlpt: k.jlpt,
        meaning: k.meaning,
        meaningVi: k.meaningVi,
        strokes: k.strokes,
        radical: k.radical,
        onyomi: k.onyomi,
        kunyomi: k.kunyomi,
        compoundsSpec: k.compounds
          .map((c) => `${c.word}::${c.reading}::${c.romaji}::${c.meaning}::${c.meaningVi}`)
          .join('||'),
        mnemonic: k.mnemonic,
      });
    }

    const passages = [pack.reading, ...(pack.extraReadings ?? [])];
    passages.forEach((p, idx) => {
      const passageId = `${tag}-p${idx + 1}`;
      passageRows.push({
        passageId,
        lesson,
        tier: p.tier ?? (idx === 0 ? 'core' : 'deep'),
        status: 'ready',
        textType: p.textType ?? 'narrative',
        title: p.title,
        titleEn: p.titleEn,
        titleVi: p.titleVi,
        sentencesRuby: p.sentences.map((s) => serializeRubySegments(s.segments)).join('||'),
        sentencesRomaji: p.sentences.map((s) => s.romaji).join('||'),
        sentencesEn: p.sentences.map((s) => s.en).join('||'),
        sentencesVi: p.sentences.map((s) => s.vi).join('||'),
      });

      const qs = getReadingQuestions(p);
      qs.forEach((q, qIdx) => {
        questionRows.push({
          passageId,
          lesson,
          questionId: q.id || (idx === 0 ? `q${qIdx + 1}` : `p2_q${qIdx + 1}`),
          tier: q.tier ?? (p.tier ?? (idx === 0 ? 'core' : 'deep')),
          status: 'ready',
          questionType: q.questionType ?? 'detail',
          prompt: q.prompt,
          promptVi: q.promptVi ?? '',
          optionsSpec: q.options.map((o) => `${o.id}::${o.label}`).join('||'),
          correctId: q.correctId,
          explanation: q.explanation,
          explanationVi: q.explanationVi ?? '',
        });
      });
    });

    for (const ch of pack.exercises.challenges) {
      const slotWords = new Set(ch.slots.map((s) => s.expectedWord));
      const tileByWord = new Map(ch.tiles.map((t) => [t.word, t]));
      const distractors = ch.tiles.filter((t) => !slotWords.has(t.word));
      challengeRows.push({
        id: ch.id,
        lesson,
        tier: ch.tier ?? 'core',
        status: 'ready',
        code: ch.code,
        category: ch.category,
        venue: ch.venue,
        promptTitle: ch.promptTitle,
        promptDesc: ch.promptDesc,
        slotsSpec: ch.slots
          .map((s) => {
            const tile = tileByWord.get(s.expectedWord);
            const kana = tile?.kana ?? s.expectedWord;
            return `${s.role}::${s.expectedWord}::${kana}::${s.accent ?? 'neutral'}`;
          })
          .join('||'),
        distractorsSpec: distractors
          .map((d) => `${d.word}::${d.kana}::${d.role || 'Distractor'}`)
          .join('||'),
        literalTranslation: ch.literalTranslation,
        fullJapanese: ch.fullJapanese,
        pitchMorasSpec: ch.pitchMoras.join('||'),
      });
    }

    for (const d of pack.exercises.drills) {
      drillRows.push({
        id: d.id,
        lesson,
        tier: d.tier ?? 'core',
        status: 'ready',
        skillTag: d.skillTag ?? 'grammar',
        prompt: d.prompt,
        en: d.en,
        optionsSpec: d.options.join('||'),
        correctIdx: d.correctIdx,
        explanation: d.explanation,
      });
    }
  }

  writeCsvFile(path.join(cfg.csvDir, 'Vocab_Bank.csv'), VOCAB_HEADERS, vocabRows);
  writeCsvFile(path.join(cfg.csvDir, 'Kanji_Bank.csv'), KANJI_HEADERS, kanjiRows);
  writeCsvFile(path.join(cfg.csvDir, 'Reading_Passages.csv'), READING_PASSAGES_HEADERS, passageRows);
  writeCsvFile(path.join(cfg.csvDir, 'Reading_Questions.csv'), READING_QUESTIONS_HEADERS, questionRows);
  writeCsvFile(path.join(cfg.csvDir, 'Challenges_Bank.csv'), CHALLENGES_HEADERS, challengeRows);
  writeCsvFile(path.join(cfg.csvDir, 'Drills_Bank.csv'), DRILLS_HEADERS, drillRows);

  console.log(
    `[KOTO CSV] Exported Unit ${unitNum} (L${cfg.startLesson}–L${cfg.endLesson}) -> ${path.relative(ROOT, cfg.csvDir)}: ${vocabRows.length} vocab, ${kanjiRows.length} kanji, ${passageRows.length} passages, ${questionRows.length} reading Qs, ${challengeRows.length} challenges, ${drillRows.length} drills.`
  );
}

// ---------------------------------------------------------------------------
// Import Unit (1..10) from content/sheets/unit{N}/*.csv
// ---------------------------------------------------------------------------

function normalizeTier(raw: string, fallback: ContentTier = 'core'): ContentTier {
  const clean = raw.trim().toLowerCase();
  if (clean === 'deep') return 'deep';
  if (clean === 'core' || clean === '') return fallback;
  throw new Error(`Invalid tier "${raw}" (expected "core" or "deep")`);
}

function parseStatusReady(raw: string): boolean {
  const clean = (raw || 'ready').trim().toLowerCase();
  if (clean === 'ready') return true;
  if (clean === 'draft' || clean === 'archived') return false;
  throw new Error(`Invalid status "${raw}" (expected "ready", "draft", or "archived")`);
}

async function importUnit(unitNum: number, skipSearchIndex = false): Promise<MinnaLessonPack[]> {
  const cfg = getUnitConfig(unitNum);
  const errors: string[] = [];
  const kanjivgMap = JSON.parse(fs.readFileSync(cfg.kanjivgPath, 'utf8')) as Record<string, string[]>;
  const kvgName = path.basename(cfg.kanjivgPath);

  const vocabCsv = parseCsvRows(fs.readFileSync(path.join(cfg.csvDir, 'Vocab_Bank.csv'), 'utf8'));
  const kanjiCsv = parseCsvRows(fs.readFileSync(path.join(cfg.csvDir, 'Kanji_Bank.csv'), 'utf8'));
  const passageCsv = parseCsvRows(fs.readFileSync(path.join(cfg.csvDir, 'Reading_Passages.csv'), 'utf8'));
  const questionCsv = parseCsvRows(fs.readFileSync(path.join(cfg.csvDir, 'Reading_Questions.csv'), 'utf8'));
  const challengeCsv = parseCsvRows(fs.readFileSync(path.join(cfg.csvDir, 'Challenges_Bank.csv'), 'utf8'));
  const drillCsv = parseCsvRows(fs.readFileSync(path.join(cfg.csvDir, 'Drills_Bank.csv'), 'utf8'));

  const baseByLesson = new Map<number, MinnaLessonPack>(
    cfg.lessons.map((l) => [l.lessonNumber, l])
  );

  const vocabByLesson = new Map<number, MinnaVocabEntry[]>();
  const kanjiByLesson = new Map<number, MinnaKanjiEntry[]>();
  const passagesByLesson = new Map<
    number,
    { passageId: string; passage: MinnaReadingPassage; tier: ContentTier }[]
  >();
  const questionsByPassage = new Map<string, MinnaReadingQuestion[]>();
  const challengesByLesson = new Map<number, LessonChallenge[]>();
  const drillsByLesson = new Map<number, MinnaDrillQuestion[]>();

  const seenVocabIds = new Set<string>();
  for (const row of vocabCsv) {
    try {
      if (!parseStatusReady(row.status)) continue;
      const lesson = Number(row.lesson);
      if (lesson < cfg.startLesson || lesson > cfg.endLesson) {
        throw new Error(`Out-of-range Unit ${unitNum} lesson "${row.lesson}"`);
      }
      if (!row.id || seenVocabIds.has(row.id)) {
        throw new Error(`Duplicate or empty vocab id "${row.id}"`);
      }
      seenVocabIds.add(row.id);

      const segments = parseRubyNotation(row.exampleRuby);
      if (!row.word || !row.reading || !row.meaningEn || !row.meaningVi || segments.length === 0) {
        throw new Error(`Incomplete vocab row "${row.id}"`);
      }

      const baseVocab = baseByLesson.get(lesson)?.vocab.find((v) => v.id === row.id);
      const tier = normalizeTier(row.tier, 'core');

      const entry: MinnaVocabEntry = {
        id: row.id,
        lesson,
        word: row.word,
        reading: row.reading,
        romaji: row.romaji,
        pos: row.pos || 'Noun',
        meaningEn: row.meaningEn,
        meaningVi: row.meaningVi,
        pitchType: row.pitchType || 'Heiban [0]',
        pitchMarker: row.pitchMarker || row.reading,
        ...(row.register ? { register: row.register } : {}),
        ...(row.nuanceNote ? { nuanceNote: row.nuanceNote } : {}),
        ...(tier === 'deep' ? { tier } : {}),
        ...(baseVocab?.audioUrl ? { audioUrl: baseVocab.audioUrl } : {}),
        example: {
          segments,
          romaji: row.exampleRomaji,
          en: row.exampleEn,
          vi: row.exampleVi,
        },
      };

      const arr = vocabByLesson.get(lesson) ?? [];
      arr.push(entry);
      vocabByLesson.set(lesson, arr);
    } catch (err) {
      errors.push(`Vocab[${row.id || '?'}]: ${(err as Error).message}`);
    }
  }

  for (const row of kanjiCsv) {
    try {
      if (!parseStatusReady(row.status)) continue;
      const lesson = Number(row.lesson);
      if (lesson < cfg.startLesson || lesson > cfg.endLesson) {
        throw new Error(`Out-of-range Unit ${unitNum} lesson "${row.lesson}"`);
      }
      const strokes = Number(row.strokes);
      if (!row.char || !row.meaning || !row.meaningVi || !Number.isFinite(strokes) || strokes <= 0) {
        throw new Error(`Invalid kanji metadata for "${row.char}"`);
      }
      const kvgStrokes = kanjivgMap[row.char];
      if (!Array.isArray(kvgStrokes) || kvgStrokes.length === 0) {
        throw new Error(`Missing KanjiVG SVG strokes in ${kvgName} for "${row.char}"`);
      }
      if (kvgStrokes.length !== strokes) {
        throw new Error(
          `Stroke count mismatch for "${row.char}" (CSV=${strokes}, ${kvgName}=${kvgStrokes.length})`
        );
      }

      const compounds = (row.compoundsSpec || '')
        .split('||')
        .map((c) => c.trim())
        .filter(Boolean)
        .map((item) => {
          const [word, reading, romaji, meaning, meaningVi] = item.split('::');
          if (!word || !reading || !meaning || !meaningVi) {
            throw new Error(`Malformed compound "${item}" on kanji "${row.char}"`);
          }
          return { word, reading, romaji: romaji ?? '', meaning, meaningVi };
        });

      const tier = normalizeTier(row.tier, 'core');
      const entry: MinnaKanjiEntry = {
        char: row.char,
        lesson,
        jlpt: (row.jlpt as MinnaKanjiEntry['jlpt']) || cfg.jlptDefault,
        meaning: row.meaning,
        meaningVi: row.meaningVi,
        strokes,
        radical: row.radical,
        onyomi: row.onyomi,
        kunyomi: row.kunyomi,
        compounds,
        mnemonic: row.mnemonic,
        ...(tier === 'deep' ? { tier } : {}),
      };
      const arr = kanjiByLesson.get(lesson) ?? [];
      if (arr.some((k) => k.char === entry.char)) {
        throw new Error(`Duplicate kanji "${entry.char}" in Lesson ${lesson}`);
      }
      arr.push(entry);
      kanjiByLesson.set(lesson, arr);
    } catch (err) {
      errors.push(`Kanji[${row.char || '?'}]: ${(err as Error).message}`);
    }
  }

  for (const row of questionCsv) {
    try {
      if (!parseStatusReady(row.status)) continue;
      if (!row.passageId || !row.questionId || !row.prompt || !row.correctId) {
        throw new Error(`Incomplete reading question "${row.questionId}"`);
      }
      const options = (row.optionsSpec || '')
        .split('||')
        .map((o) => o.trim())
        .filter(Boolean)
        .map((pair) => {
          const sepIdx = pair.indexOf('::');
          if (sepIdx === -1) throw new Error(`Malformed option "${pair}"`);
          return { id: pair.slice(0, sepIdx).trim(), label: pair.slice(sepIdx + 2).trim() };
        });
      if (options.length < 2 || !options.some((o) => o.id === row.correctId)) {
        throw new Error(`correctId "${row.correctId}" missing from options`);
      }
      const tier = normalizeTier(row.tier, 'core');
      const q: MinnaReadingQuestion = {
        id: row.questionId,
        prompt: row.prompt,
        ...(row.promptVi ? { promptVi: row.promptVi } : {}),
        options,
        correctId: row.correctId,
        explanation: row.explanation,
        ...(row.explanationVi ? { explanationVi: row.explanationVi } : {}),
        ...(tier === 'deep' ? { tier } : {}),
        ...(row.questionType ? { questionType: row.questionType } : {}),
      };
      const arr = questionsByPassage.get(row.passageId) ?? [];
      if (arr.some((item) => item.id === q.id)) {
        throw new Error(`Duplicate questionId "${q.id}" on passage "${row.passageId}"`);
      }
      arr.push(q);
      questionsByPassage.set(row.passageId, arr);
    } catch (err) {
      errors.push(`ReadingQ[${row.passageId}:${row.questionId || '?'}]: ${(err as Error).message}`);
    }
  }

  for (const row of passageCsv) {
    try {
      if (!parseStatusReady(row.status)) continue;
      const lesson = Number(row.lesson);
      if (lesson < cfg.startLesson || lesson > cfg.endLesson) {
        throw new Error(`Out-of-range Unit ${unitNum} lesson "${row.lesson}"`);
      }
      const rubyList = row.sentencesRuby.split('||');
      const romajiList = row.sentencesRomaji.split('||');
      const enList = row.sentencesEn.split('||');
      const viList = row.sentencesVi.split('||');
      if (
        rubyList.length === 0 ||
        rubyList.length !== romajiList.length ||
        rubyList.length !== enList.length ||
        rubyList.length !== viList.length
      ) {
        throw new Error(
          `Sentence array length mismatch (ruby=${rubyList.length}, romaji=${romajiList.length}, en=${enList.length}, vi=${viList.length})`
        );
      }
      const qs = questionsByPassage.get(row.passageId) ?? [];
      if (qs.length === 0) {
        throw new Error(`No ready questions linked to passageId "${row.passageId}"`);
      }

      const tier = normalizeTier(row.tier, 'core');
      const firstQ = qs[0];
      const basePack = baseByLesson.get(lesson);
      const isPrimary = tier === 'core' || row.passageId.endsWith('-p1');

      if (!isPrimary && !qs.some((q) => q.id.startsWith('p2_'))) {
        throw new Error(
          `Extra reading passage "${row.passageId}" question IDs must start with "p2_" (found: ${qs.map((q) => q.id).join(', ')})`
        );
      }

      const passage: MinnaReadingPassage = {
        lesson,
        title: row.title,
        titleEn: row.titleEn,
        titleVi: row.titleVi,
        ...(tier === 'deep' ? { tier } : {}),
        ...(row.textType ? { textType: row.textType } : {}),
        ...(isPrimary && basePack?.reading.audioUrl ? { audioUrl: basePack.reading.audioUrl } : {}),
        sentences: rubyList.map((rb, i) => ({
          segments: parseRubyNotation(rb),
          plain: parseRubyNotation(rb)
            .map((s) => s.text)
            .join(''),
          romaji: romajiList[i].trim(),
          en: enList[i].trim(),
          vi: viList[i].trim(),
        })),
        question: {
          prompt: firstQ.prompt,
          ...(firstQ.promptVi ? { promptVi: firstQ.promptVi } : {}),
          options: firstQ.options,
          correctId: firstQ.correctId,
          explanation: firstQ.explanation,
          ...(firstQ.explanationVi ? { explanationVi: firstQ.explanationVi } : {}),
          ...(firstQ.tier ? { tier: firstQ.tier } : {}),
          ...(firstQ.questionType ? { questionType: firstQ.questionType } : {}),
        },
        ...(isPrimary
          ? qs.length > 1
            ? { questions: qs.slice(1) }
            : {}
          : { questions: qs }),
      };

      const arr = passagesByLesson.get(lesson) ?? [];
      arr.push({ passageId: row.passageId, passage, tier });
      passagesByLesson.set(lesson, arr);
    } catch (err) {
      errors.push(`ReadingPassage[${row.passageId || '?'}]: ${(err as Error).message}`);
    }
  }

  const seenChallengeIds = new Set<string>();
  for (const row of challengeCsv) {
    try {
      if (!parseStatusReady(row.status)) continue;
      const lesson = Number(row.lesson);
      if (lesson < cfg.startLesson || lesson > cfg.endLesson) {
        throw new Error(`Out-of-range Unit ${unitNum} lesson "${row.lesson}"`);
      }
      if (!row.id || seenChallengeIds.has(row.id)) {
        throw new Error(`Duplicate or empty challenge id "${row.id}"`);
      }
      seenChallengeIds.add(row.id);

      const parsedSlots = (row.slotsSpec || '')
        .split('||')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((part) => {
          const [role, expectedWord, kana, accent] = part.split('::');
          if (!role || !expectedWord) {
            throw new Error(`Malformed slot "${part}"`);
          }
          const validAccent =
            accent === 'primary' || accent === 'secondary' || accent === 'neutral'
              ? accent
              : 'neutral';
          return {
            role,
            expectedWord,
            kana: kana || expectedWord,
            accent: validAccent as 'primary' | 'secondary' | 'neutral',
          };
        });
      if (parsedSlots.length === 0) throw new Error('Empty slotsSpec');

      const parsedDistractors = (row.distractorsSpec || '')
        .split('||')
        .map((d) => d.trim())
        .filter(Boolean)
        .map((part) => {
          const [word, kana, role] = part.split('::');
          if (!word) throw new Error(`Malformed distractor "${part}"`);
          return { word, kana: kana || word, role: role || 'Distractor' };
        });

      const rawTiles: LessonTile[] = [];
      let tileCounter = 1;
      const seenTileWords = new Set<string>();
      for (const s of parsedSlots) {
        if (seenTileWords.has(s.expectedWord)) continue;
        seenTileWords.add(s.expectedWord);
        rawTiles.push({
          id: `${row.id}-t${tileCounter++}`,
          word: s.expectedWord,
          kana: s.kana,
          role: s.role,
          accent: s.accent,
        });
      }
      for (const d of parsedDistractors) {
        if (seenTileWords.has(d.word)) continue;
        seenTileWords.add(d.word);
        rawTiles.push({
          id: `${row.id}-t${tileCounter++}`,
          word: d.word,
          kana: d.kana,
          role: d.role,
        });
      }

      const tiles = deterministicShuffle(rawTiles, row.id);
      const tileWords = new Set(tiles.map((t) => t.word));
      for (const s of parsedSlots) {
        if (!tileWords.has(s.expectedWord)) {
          throw new Error(`Slot expectedWord "${s.expectedWord}" missing from generated tiles`);
        }
      }

      const tier = normalizeTier(row.tier, 'core');
      const challenge: LessonChallenge = {
        id: row.id,
        code: row.code,
        category: row.category,
        venue: row.venue,
        promptTitle: row.promptTitle,
        promptDesc: row.promptDesc,
        slots: parsedSlots.map((s) => ({
          role: s.role,
          expectedWord: s.expectedWord,
          accent: s.accent,
        })),
        tiles,
        literalTranslation: row.literalTranslation,
        fullJapanese: row.fullJapanese,
        pitchMoras: row.pitchMorasSpec
          .split('||')
          .map((m) => m.trim())
          .filter(Boolean),
        ...(tier === 'deep' ? { tier } : {}),
      };

      const arr = challengesByLesson.get(lesson) ?? [];
      arr.push(challenge);
      challengesByLesson.set(lesson, arr);
    } catch (err) {
      errors.push(`Challenge[${row.id || '?'}]: ${(err as Error).message}`);
    }
  }

  const seenDrillIds = new Set<string>();
  for (const row of drillCsv) {
    try {
      if (!parseStatusReady(row.status)) continue;
      const lesson = Number(row.lesson);
      if (lesson < cfg.startLesson || lesson > cfg.endLesson) {
        throw new Error(`Out-of-range Unit ${unitNum} lesson "${row.lesson}"`);
      }
      if (!row.id || seenDrillIds.has(row.id)) {
        throw new Error(`Duplicate or empty drill id "${row.id}"`);
      }
      seenDrillIds.add(row.id);

      const options = row.optionsSpec
        .split('||')
        .map((o) => o.trim())
        .filter(Boolean);
      const correctIdx = Number(row.correctIdx);
      if (options.length < 2 || !Number.isInteger(correctIdx) || correctIdx < 0 || correctIdx >= options.length) {
        throw new Error(`Invalid correctIdx=${row.correctIdx} for ${options.length} options`);
      }

      const tier = normalizeTier(row.tier, 'core');
      const drill: MinnaDrillQuestion = {
        id: row.id,
        prompt: row.prompt,
        en: row.en,
        options,
        correctIdx,
        explanation: row.explanation,
        ...(tier === 'deep' ? { tier } : {}),
        ...(row.skillTag ? { skillTag: row.skillTag } : {}),
      };

      const arr = drillsByLesson.get(lesson) ?? [];
      arr.push(drill);
      drillsByLesson.set(lesson, arr);
    } catch (err) {
      errors.push(`Drill[${row.id || '?'}]: ${(err as Error).message}`);
    }
  }

  for (let lesson = cfg.startLesson; lesson <= cfg.endLesson; lesson++) {
    const tag = `L${String(lesson).padStart(2, '0')}`;
    if (!baseByLesson.get(lesson)) errors.push(`Missing base lesson pack ${tag}`);
    if ((vocabByLesson.get(lesson)?.length ?? 0) === 0) errors.push(`${tag}: Empty vocab`);
    if ((kanjiByLesson.get(lesson)?.length ?? 0) === 0) errors.push(`${tag}: Empty kanji`);
    if ((passagesByLesson.get(lesson)?.length ?? 0) === 0) errors.push(`${tag}: Empty reading`);
    if ((challengesByLesson.get(lesson)?.length ?? 0) === 0) errors.push(`${tag}: Empty challenges`);
    if ((drillsByLesson.get(lesson)?.length ?? 0) === 0) errors.push(`${tag}: Empty drills`);
  }

  if (errors.length > 0) {
    console.error(`[KOTO CSV] Unit ${unitNum} import aborted due to ${errors.length} validation error(s):`);
    for (const e of errors) {
      console.error(`  x ${e}`);
    }
    process.exit(1);
  }

  const updatedPacks: MinnaLessonPack[] = [];
  for (let lesson = cfg.startLesson; lesson <= cfg.endLesson; lesson++) {
    const base = baseByLesson.get(lesson)!;
    const lessonPassages = passagesByLesson.get(lesson)!;
    const corePassage =
      lessonPassages.find((p) => p.tier === 'core' || p.passageId.endsWith('-p1'))?.passage ??
      lessonPassages[0].passage;
    const extraReadings = lessonPassages
      .filter((p) => p.passage !== corePassage)
      .map((p) => p.passage);

    const updated: MinnaLessonPack = {
      lessonNumber: lesson,
      vocab: vocabByLesson.get(lesson)!,
      grammar: base.grammar,
      kanji: kanjiByLesson.get(lesson)!,
      listening: base.listening,
      reading: corePassage,
      ...(extraReadings.length > 0 ? { extraReadings } : {}),
      exercises: {
        challenges: challengesByLesson.get(lesson)!,
        drills: drillsByLesson.get(lesson)!,
      },
    };
    updatedPacks.push(updated);

    const tsContent =
      `import { MinnaLessonPack } from '@/lib/minna-types';\n\n` +
      `export const LESSON_${lesson}: MinnaLessonPack = ${JSON.stringify(updated, null, 2)};\n`;
    const outPath = path.resolve(ROOT, `lib/minna/unit${unitNum}/lesson${lesson}.ts`);
    fs.writeFileSync(outPath, tsContent, 'utf8');
  }

  console.log(
    `[KOTO CSV] Imported Unit ${unitNum} (L${cfg.startLesson}–L${cfg.endLesson}) into lib/minna/unit${unitNum}/lesson${cfg.startLesson}..${cfg.endLesson}.ts: ` +
      `${updatedPacks.reduce((s, p) => s + p.vocab.length, 0)} vocab, ` +
      `${updatedPacks.reduce((s, p) => s + p.kanji.length, 0)} kanji, ` +
      `${updatedPacks.reduce((s, p) => s + 1 + (p.extraReadings?.length ?? 0), 0)} passages, ` +
      `${updatedPacks.reduce((s, p) => s + p.exercises.challenges.length, 0)} challenges, ` +
      `${updatedPacks.reduce((s, p) => s + p.exercises.drills.length, 0)} drills.`
  );

  if (!skipSearchIndex) {
    await buildSearchIndexJson(new Map(updatedPacks.map((p) => [p.lessonNumber, p])));
  }
  return updatedPacks;
}

// ---------------------------------------------------------------------------
// Build lightweight static search index -> lib/minna/search-index.json
// ---------------------------------------------------------------------------

async function buildSearchIndexJson(overridePacks?: Map<number, MinnaLessonPack>) {
  const entries: N5SearchEntry[] = [];

  for (const lessonNum of AVAILABLE_LESSON_NUMBERS) {
    const pack = overridePacks?.get(lessonNum) ?? (await loadBaseMinnaLessonPack(lessonNum));
    if (!pack) continue;
    const lessonCode = `L${String(pack.lessonNumber).padStart(2, '0')}`;
    const jlptLevel = getLessonMeta(pack.lessonNumber).jlpt;

    for (const v of pack.vocab) {
      entries.push({
        key: `vocab-${v.id}`,
        sourceId: v.id,
        kind: 'vocab',
        lesson: pack.lessonNumber,
        jlpt: jlptLevel,
        title: v.word,
        reading: v.reading,
        romaji: v.romaji,
        meaningEn: v.meaningEn,
        meaningVi: v.meaningVi,
        meta: `${jlptLevel} ${lessonCode} · ${v.pos} · ${v.pitchType}`,
        searchBlob: [
          v.word,
          v.reading,
          v.romaji,
          v.meaningEn,
          v.meaningVi,
          lessonCode,
          jlptLevel,
          `bài ${pack.lessonNumber}`,
        ]
          .join(' ')
          .toLowerCase(),
      });
    }

    for (const k of pack.kanji) {
      const compoundTerms = k.compounds
        .map((c) => `${c.word} ${c.reading} ${c.meaning} ${c.meaningVi}`)
        .join(' ');
      entries.push({
        key: `kanji-${pack.lessonNumber}-${k.char}`,
        sourceId: k.char,
        kind: 'kanji',
        lesson: pack.lessonNumber,
        jlpt: jlptLevel,
        title: k.char,
        reading: `${k.onyomi} · ${k.kunyomi}`,
        romaji: '',
        meaningEn: k.meaning,
        meaningVi: k.meaningVi,
        meta: `${jlptLevel} ${lessonCode} · ${k.strokes} strokes · ${k.radical}`,
        searchBlob: [
          k.char,
          k.onyomi,
          k.kunyomi,
          k.meaning,
          k.meaningVi,
          k.mnemonic,
          compoundTerms,
          lessonCode,
          jlptLevel,
        ]
          .join(' ')
          .toLowerCase(),
      });
    }

    for (const g of pack.grammar) {
      entries.push({
        key: `grammar-${g.id}`,
        sourceId: g.id,
        kind: 'grammar',
        lesson: pack.lessonNumber,
        jlpt: jlptLevel,
        title: g.shortLabel,
        reading: g.patternFormula,
        romaji: '',
        meaningEn: g.summaryEn,
        meaningVi: g.summaryVi,
        meta: `${jlptLevel} ${lessonCode} · ${g.title}`,
        searchBlob: [
          g.title,
          g.shortLabel,
          g.patternFormula,
          g.summaryEn,
          g.summaryVi,
          lessonCode,
          jlptLevel,
          `bài ${pack.lessonNumber}`,
        ]
          .join(' ')
          .toLowerCase(),
      });
    }
  }

  fs.writeFileSync(SEARCH_INDEX_PATH, JSON.stringify(entries), 'utf8');
  const sizeKb = (fs.statSync(SEARCH_INDEX_PATH).size / 1024).toFixed(1);
  console.log(
    `[KOTO Search Index] Built ${entries.length} entries -> ${path.relative(ROOT, SEARCH_INDEX_PATH)} (${sizeKb} KB).`
  );
}

// ---------------------------------------------------------------------------
// Main CLI Entrypoint
// ---------------------------------------------------------------------------

function parseRangeArg(raw: string): number[] {
  const m = /^(\d+)-(\d+)$/.exec(raw.trim());
  if (!m) throw new Error(`Invalid range "${raw}" (expected e.g. 2-10)`);
  const start = Number(m[1]);
  const end = Number(m[2]);
  if (start > end || start < 1 || end > 10) {
    throw new Error(`Unit range must be within 1..10 (got ${start}-${end})`);
  }
  const units: number[] = [];
  for (let u = start; u <= end; u++) units.push(u);
  return units;
}

async function main() {
  const args = process.argv.slice(2);

  const exportUnitArg = args.find((a) => a.startsWith('--export-unit='));
  if (exportUnitArg) {
    const unitNum = Number(exportUnitArg.split('=')[1]);
    exportUnit(unitNum);
    return;
  }

  const exportRangeArg = args.find((a) => a.startsWith('--export-range='));
  if (exportRangeArg) {
    const units = parseRangeArg(exportRangeArg.split('=')[1]);
    for (const u of units) exportUnit(u);
    return;
  }

  const importUnitArg = args.find((a) => a.startsWith('--import-unit='));
  if (importUnitArg) {
    const unitNum = Number(importUnitArg.split('=')[1]);
    await importUnit(unitNum, args.includes('--skip-search-index'));
    return;
  }

  const importRangeArg = args.find((a) => a.startsWith('--import-range='));
  if (importRangeArg) {
    const units = parseRangeArg(importRangeArg.split('=')[1]);
    const overrideMap = new Map<number, MinnaLessonPack>();
    for (const u of units) {
      const packs = await importUnit(u, true);
      for (const p of packs) overrideMap.set(p.lessonNumber, p);
    }
    if (!args.includes('--skip-search-index')) {
      await buildSearchIndexJson(overrideMap);
    }
    return;
  }

  if (args.includes('--build-search-index')) {
    await buildSearchIndexJson();
    return;
  }

  console.log(
    'Usage: tsx scripts/curriculum-csv.ts [--export-unit=N | --export-range=A-B | --import-unit=N | --import-range=A-B | --build-search-index]'
  );
  process.exit(1);
}

void main();
