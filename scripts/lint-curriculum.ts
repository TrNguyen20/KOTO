import fs from 'node:fs';
import path from 'node:path';
import { AVAILABLE_LESSONS_COUNT, MINNA_LESSONS_META } from '../lib/minna-index';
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
import { N3_UNIT_11_LESSONS } from '../lib/minna/n3-unit11';
import { N3_UNIT_12_LESSONS } from '../lib/minna/n3-unit12';
import { N3_UNIT_13_LESSONS } from '../lib/minna/n3-unit13';
import { N3_UNIT_14_LESSONS } from '../lib/minna/n3-unit14';
import { N3_UNIT_15_LESSONS } from '../lib/minna/n3-unit15';
import { N2_UNIT_16_LESSONS } from '../lib/minna/n2-unit16';
import { N2_UNIT_17_LESSONS } from '../lib/minna/n2-unit17';
import { N2_UNIT_18_LESSONS } from '../lib/minna/n2-unit18';
import { N2_UNIT_19_LESSONS } from '../lib/minna/n2-unit19';
import { N1_UNIT_20_LESSONS } from '../lib/minna/n1-unit20';
import { N1_UNIT_21_LESSONS } from '../lib/minna/n1-unit21';
import { N1_UNIT_22_LESSONS } from '../lib/minna/n1-unit22';
import { getLessonReadings, getReadingQuestions } from '../lib/minna/reading-questions';
import { getLessonWritingPrompts } from '../lib/minna-writing-prompts';
import { MinnaLessonPack } from '../lib/minna-types';

const KANJIVG_FILES = [
  'lib/kanjivg-n5.json',
  'lib/kanjivg-n4-unit6.json',
  'lib/kanjivg-n4-unit7.json',
  'lib/kanjivg-n4-unit8.json',
  'lib/kanjivg-n4-unit9.json',
  'lib/kanjivg-n4-unit10.json',
  'lib/kanjivg-n3-unit11.json',
  'lib/kanjivg-n3-unit12.json',
  'lib/kanjivg-n3-unit13.json',
  'lib/kanjivg-n3-unit14.json',
  'lib/kanjivg-n3-unit15.json',
  'lib/kanjivg-n2-unit16.json',
  'lib/kanjivg-n2-unit17.json',
  'lib/kanjivg-n2-unit18.json',
  'lib/kanjivg-n2-unit19.json',
  'lib/kanjivg-n1-unit20.json',
  'lib/kanjivg-n1-unit21.json',
  'lib/kanjivg-n1-unit22.json',
];

function loadAllKanjiVgMap(): Record<string, string[]> {
  const merged: Record<string, string[]> = {};
  for (const rel of KANJIVG_FILES) {
    const abs = path.resolve(process.cwd(), rel);
    const raw = JSON.parse(fs.readFileSync(abs, 'utf8')) as Record<string, string[]>;
    Object.assign(merged, raw);
  }
  return merged;
}

const ALL_LESSONS: MinnaLessonPack[] = [
  ...N5_UNIT_1_LESSONS,
  ...N5_UNIT_2_LESSONS,
  ...N5_UNIT_3_LESSONS,
  ...N5_UNIT_4_LESSONS,
  ...N5_UNIT_5_LESSONS,
  ...N4_UNIT_6_LESSONS,
  ...N4_UNIT_7_LESSONS,
  ...N4_UNIT_8_LESSONS,
  ...N4_UNIT_9_LESSONS,
  ...N4_UNIT_10_LESSONS,
  ...N3_UNIT_11_LESSONS,
  ...N3_UNIT_12_LESSONS,
  ...N3_UNIT_13_LESSONS,
  ...N3_UNIT_14_LESSONS,
  ...N3_UNIT_15_LESSONS,
  ...N2_UNIT_16_LESSONS,
  ...N2_UNIT_17_LESSONS,
  ...N2_UNIT_18_LESSONS,
  ...N2_UNIT_19_LESSONS,
  ...N1_UNIT_20_LESSONS,
  ...N1_UNIT_21_LESSONS,
  ...N1_UNIT_22_LESSONS,
];

function runContentLint() {
  const errors: string[] = [];
  const warnings: string[] = [];
  const kanjivg = loadAllKanjiVgMap();

  // 1. Metadata check
  if (MINNA_LESSONS_META.length !== AVAILABLE_LESSONS_COUNT) {
    errors.push(`Expected ${AVAILABLE_LESSONS_COUNT} lesson metadata entries, found ${MINNA_LESSONS_META.length}`);
  }
  const metaMap = new Map<number, (typeof MINNA_LESSONS_META)[number]>();
  for (const m of MINNA_LESSONS_META) {
    if (metaMap.has(m.lessonNumber)) {
      errors.push(`Duplicate lesson metadata for Lesson ${m.lessonNumber}`);
    }
    metaMap.set(m.lessonNumber, m);
    if (!m.titleJp.trim() || !m.titleEn.trim() || !m.titleVi.trim()) {
      errors.push(`L${m.lessonNumber}: Missing localized title in MINNA_LESSONS_META`);
    }
    if (m.grammarSummary.length === 0) {
      errors.push(`L${m.lessonNumber}: Empty grammarSummary in MINNA_LESSONS_META`);
    }
  }

  // 2. Lesson packs check
  const packMap = new Map<number, MinnaLessonPack>();
  for (const pack of ALL_LESSONS) {
    if (packMap.has(pack.lessonNumber)) {
      errors.push(`Duplicate lesson pack for Lesson ${pack.lessonNumber}`);
    }
    packMap.set(pack.lessonNumber, pack);
  }

  let totalVocab = 0;
  let totalKanji = 0;
  let totalGrammar = 0;
  let totalDrills = 0;
  let totalReadingQ = 0;

  for (let lessonNum = 1; lessonNum <= AVAILABLE_LESSONS_COUNT; lessonNum++) {
    const tag = `L${String(lessonNum).padStart(2, '0')}`;
    const pack = packMap.get(lessonNum);
    if (!pack) {
      errors.push(`${tag}: Missing MinnaLessonPack`);
      continue;
    }

    // Vocab
    if (!Array.isArray(pack.vocab) || pack.vocab.length === 0) {
      errors.push(`${tag}: Empty vocab array`);
    } else {
      const vocabIds = new Set<string>();
      for (const v of pack.vocab) {
        totalVocab++;
        if (vocabIds.has(v.id)) errors.push(`${tag}: Duplicate vocab id "${v.id}"`);
        vocabIds.add(v.id);
        if (!v.word.trim() || !v.reading.trim() || !v.meaningEn.trim() || !v.meaningVi.trim()) {
          errors.push(`${tag}: Incomplete vocab entry "${v.id}"`);
        }
        if (!v.example?.segments?.length) {
          errors.push(`${tag}: Missing example segments on vocab "${v.id}"`);
        }
      }
    }

    // Kanji + KanjiVG coverage
    if (!Array.isArray(pack.kanji) || pack.kanji.length === 0) {
      errors.push(`${tag}: Empty kanji array`);
    } else {
      const kanjiChars = new Set<string>();
      for (const k of pack.kanji) {
        totalKanji++;
        if (kanjiChars.has(k.char)) errors.push(`${tag}: Duplicate kanji "${k.char}"`);
        kanjiChars.add(k.char);
        if (!k.meaning.trim() || !k.meaningVi.trim() || k.strokes <= 0) {
          errors.push(`${tag}: Invalid kanji metadata for "${k.char}"`);
        }
        const strokes = kanjivg[k.char];
        if (!Array.isArray(strokes) || strokes.length === 0) {
          warnings.push(`${tag}: Missing KanjiVG SVG strokes for "${k.char}"`);
        } else if (strokes.length !== k.strokes) {
          warnings.push(
            `${tag}: Kanji "${k.char}" stroke count mismatch (metadata=${k.strokes}, kanjivg=${strokes.length})`
          );
        }
      }
    }

    // Grammar
    if (!Array.isArray(pack.grammar) || pack.grammar.length === 0) {
      errors.push(`${tag}: Empty grammar array`);
    } else {
      const grammarIds = new Set<string>();
      for (const g of pack.grammar) {
        totalGrammar++;
        if (grammarIds.has(g.id)) errors.push(`${tag}: Duplicate grammar id "${g.id}"`);
        grammarIds.add(g.id);
        if (!g.title.trim() || !g.summaryEn.trim() || !g.summaryVi.trim()) {
          errors.push(`${tag}: Incomplete grammar summary on "${g.id}"`);
        }
        if (!g.examples?.length) {
          errors.push(`${tag}: Missing grammar examples on "${g.id}"`);
        }
        if (!g.quiz?.length) {
          errors.push(`${tag}: Missing grammar quiz on "${g.id}"`);
        } else {
          for (const q of g.quiz) {
            if (!q.options.some((o) => o.key === q.correctKey)) {
              errors.push(`${tag}: Grammar quiz "${q.id}" correctKey "${q.correctKey}" not in options`);
            }
          }
        }
      }
    }

    // Listening
    if (!Array.isArray(pack.listening) || pack.listening.length === 0) {
      errors.push(`${tag}: Empty listening array`);
    } else {
      const segIds = new Set<string>();
      for (const seg of pack.listening) {
        if (segIds.has(seg.id)) errors.push(`${tag}: Duplicate listening id "${seg.id}"`);
        segIds.add(seg.id);
        if (!seg.plain.trim() || !seg.en.trim() || !seg.vi.trim()) {
          errors.push(`${tag}: Incomplete listening segment "${seg.id}"`);
        }
        if (!seg.comprehension.options.some((o) => o.id === seg.comprehension.correctId)) {
          errors.push(`${tag}: Listening "${seg.id}" correctId not found in options`);
        }
      }
    }

    // Reading (primary + extraReadings)
    const passages = getLessonReadings(pack);
    if (passages.length === 0) {
      errors.push(`${tag}: Missing reading passage or sentences`);
    } else {
      const rqIds = new Set<string>();
      for (const passage of passages) {
        for (const s of passage.sentences) {
          if (!s.plain.trim() || !s.en.trim() || !s.vi.trim() || !s.segments?.length) {
            errors.push(`${tag}: Incomplete reading sentence in passage "${passage.title}"`);
          }
        }
        const rQuestions = getReadingQuestions(passage);
        for (const rq of rQuestions) {
          totalReadingQ++;
          if (rqIds.has(rq.id)) errors.push(`${tag}: Duplicate reading question id "${rq.id}"`);
          rqIds.add(rq.id);
          if (!rq.options.some((o) => o.id === rq.correctId)) {
            errors.push(`${tag}: Reading question "${rq.id}" correctId "${rq.correctId}" not in options`);
          }
        }
      }
    }

    // Exercises (challenges & drills)
    if (!pack.exercises?.challenges?.length) {
      errors.push(`${tag}: Missing sentence assembly challenges`);
    } else {
      for (const ch of pack.exercises.challenges) {
        if (!ch.slots?.length || !ch.tiles?.length) {
          errors.push(`${tag}: Challenge "${ch.id}" missing slots or tiles`);
          continue;
        }
        const tileWords = new Set(ch.tiles.map((t) => t.word));
        for (const slot of ch.slots) {
          if (!tileWords.has(slot.expectedWord)) {
            errors.push(
              `${tag}: Challenge "${ch.id}" slot expectedWord "${slot.expectedWord}" missing from tiles`
            );
          }
        }
      }
    }

    if (!pack.exercises?.drills?.length) {
      errors.push(`${tag}: Missing drills`);
    } else {
      const drillIds = new Set<string>();
      for (const d of pack.exercises.drills) {
        totalDrills++;
        if (drillIds.has(d.id)) errors.push(`${tag}: Duplicate drill id "${d.id}"`);
        drillIds.add(d.id);
        if (d.correctIdx < 0 || d.correctIdx >= d.options.length) {
          errors.push(`${tag}: Drill "${d.id}" invalid correctIdx=${d.correctIdx}`);
        }
      }
    }

    // Writing prompts
    const prompts = getLessonWritingPrompts(lessonNum);
    if (prompts.length < 1) {
      errors.push(`${tag}: Expected at least 1 writing prompt, found 0`);
    } else {
      const wpIds = new Set<string>();
      for (const wp of prompts) {
        if (wpIds.has(wp.id)) errors.push(`${tag}: Duplicate writing prompt id "${wp.id}"`);
        wpIds.add(wp.id);
        if (!wp.title.trim() || !wp.instructionEn.trim() || !wp.instructionVi.trim() || !wp.sampleStarter.trim()) {
          errors.push(`${tag}: Incomplete writing prompt "${wp.id}"`);
        }
      }
    }

    // N5 x1.5 expansion invariants (L01–L25)
    if (lessonNum >= 1 && lessonNum <= 25) {
      if (pack.vocab.length < 45) errors.push(`${tag}: N5 x1.5 expects >=45 vocab, found ${pack.vocab.length}`);
      if (pack.kanji.length < 9) errors.push(`${tag}: N5 x1.5 expects >=9 kanji, found ${pack.kanji.length}`);
      if (passages.length < 2) errors.push(`${tag}: N5 x1.5 expects >=2 reading passages, found ${passages.length}`);
      const lessonReadingQs = passages.reduce((sum, p) => sum + getReadingQuestions(p).length, 0);
      const minReadingQs = lessonNum <= 5 ? 6 : 4;
      if (lessonReadingQs < minReadingQs) {
        errors.push(`${tag}: N5 x1.5 expects >=${minReadingQs} reading Qs, found ${lessonReadingQs}`);
      }
      if (pack.exercises.challenges.length < 5) {
        errors.push(`${tag}: N5 x1.5 expects >=5 challenges, found ${pack.exercises.challenges.length}`);
      }
      if (pack.exercises.drills.length < 15) {
        errors.push(`${tag}: N5 x1.5 expects >=15 drills, found ${pack.exercises.drills.length}`);
      }
    }

    // N4 x1.5 expansion invariants (L26–L50)
    if (lessonNum >= 26 && lessonNum <= 50) {
      if (pack.vocab.length < 27) errors.push(`${tag}: N4 x1.5 expects >=27 vocab, found ${pack.vocab.length}`);
      if (pack.kanji.length < 9) errors.push(`${tag}: N4 x1.5 expects >=9 kanji, found ${pack.kanji.length}`);
      if (passages.length < 2) errors.push(`${tag}: N4 x1.5 expects >=2 reading passages, found ${passages.length}`);
      const lessonReadingQs = passages.reduce((sum, p) => sum + getReadingQuestions(p).length, 0);
      if (lessonReadingQs < 4) {
        errors.push(`${tag}: N4 x1.5 expects >=4 reading Qs, found ${lessonReadingQs}`);
      }
      if (pack.exercises.challenges.length < 5) {
        errors.push(`${tag}: N4 x1.5 expects >=5 challenges, found ${pack.exercises.challenges.length}`);
      }
      if (pack.exercises.drills.length < 12) {
        errors.push(`${tag}: N4 x1.5 expects >=12 drills, found ${pack.exercises.drills.length}`);
      }
    }
  }

  console.log(
    `[KOTO Content Lint] Checked ${AVAILABLE_LESSONS_COUNT} lessons · ${totalVocab} vocab · ${totalKanji} kanji · ${totalGrammar} grammar · ${totalDrills} drills · ${totalReadingQ} reading Qs`
  );
  if (warnings.length > 0) {
    console.log(`[KOTO Content Lint] Warnings (${warnings.length}):`);
    for (const w of warnings.slice(0, 25)) {
      console.log(`  - ${w}`);
    }
    if (warnings.length > 25) {
      console.log(`  ...and ${warnings.length - 25} more warnings.`);
    }
  }
  if (errors.length > 0) {
    console.error(`[KOTO Content Lint] Errors (${errors.length}):`);
    for (const e of errors) {
      console.error(`  x ${e}`);
    }
    process.exit(1);
  }
  console.log(`[KOTO Content Lint] All ${AVAILABLE_LESSONS_COUNT} lessons passed integrity checks (0 errors).`);
}

runContentLint();
