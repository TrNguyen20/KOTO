import { MinnaLessonPack } from '@/lib/minna-types';
import {
  AVAILABLE_LESSON_NUMBERS,
  getLessonMeta,
  isLessonAvailable,
} from '@/lib/minna-index';
import { getLessonReadings, getReadingQuestions } from '@/lib/minna/reading-questions';
import {
  applyOverridesToLessonPack,
  getActiveCurriculumOverrides,
  loadBaseMinnaLessonPack,
} from '@/lib/minna/loader';
import { ExamScope, stripOptionEnglishGloss } from '@/lib/minna/jlpt-standards';

export interface N5SearchEntry {
  key: string;
  sourceId: string;
  kind: 'vocab' | 'kanji' | 'grammar';
  lesson: number;
  jlpt: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  title: string;
  reading: string;
  romaji: string;
  meaningEn: string;
  meaningVi: string;
  meta: string;
  searchBlob: string;
}

export type DynamicExamQuestionKind = 'drill' | 'grammar' | 'reading' | 'listening';

export interface DynamicExamQuestion {
  id: string;
  lesson: number;
  kind: DynamicExamQuestionKind;
  sectionLabel: string;
  sectionLabelVi?: string;
  prompt: string;
  promptEn: string;
  promptVi?: string;
  options: string[];
  optionsVi?: string[];
  optionsClean: string[];
  correctIdx: number;
  explanation: string;
  explanationVi?: string;
  grammarId?: string;
  passageId?: string;
  passageTitle?: string;
  passageTitleVi?: string;
  passageLines?: { plain: string; romaji: string; vi: string; en: string }[];
  audioText?: string;
  audioUrl?: string;
  audioSpeaker?: string;
  audioRomaji?: string;
  audioVi?: string;
  audioEn?: string;
  maxReplays?: number;
}

let allBaseN5Promise: Promise<MinnaLessonPack[]> | null = null;
let cachedBaseN5Lessons: MinnaLessonPack[] | null = null;
let cachedSearchIndex: N5SearchEntry[] | null = null;

export function invalidateN5EngineCache(): void {
  cachedSearchIndex = null;
}

export async function loadBaseN5Lessons(): Promise<MinnaLessonPack[]> {
  if (cachedBaseN5Lessons) return cachedBaseN5Lessons;
  if (!allBaseN5Promise) {
    allBaseN5Promise = Promise.all(
      AVAILABLE_LESSON_NUMBERS.map((num) => loadBaseMinnaLessonPack(num))
    ).then((packs) => {
      const clean = packs
        .filter((p): p is MinnaLessonPack => p !== null)
        .sort((a, b) => a.lessonNumber - b.lessonNumber);
      cachedBaseN5Lessons = clean;
      return clean;
    });
  }
  return allBaseN5Promise;
}

export async function loadAllN5Lessons(): Promise<MinnaLessonPack[]> {
  const base = await loadBaseN5Lessons();
  const overrides = getActiveCurriculumOverrides();
  if (!overrides) return base;
  return base.map((p) => applyOverridesToLessonPack(p, overrides));
}

export async function buildN5SearchIndex(): Promise<N5SearchEntry[]> {
  if (cachedSearchIndex) return cachedSearchIndex;
  const mod = await import('@/lib/minna/search-index.json');
  const baseEntries = (mod.default ?? mod) as N5SearchEntry[];
  const overrides = getActiveCurriculumOverrides();

  if (!overrides || overrides.customVocab.length === 0) {
    cachedSearchIndex = baseEntries;
    return baseEntries;
  }

  const entries = [...baseEntries];
  const indexByKey = new Map<string, number>();
  entries.forEach((entry, idx) => {
    indexByKey.set(entry.key, idx);
  });

  for (const ov of overrides.customVocab) {
    const key = `vocab-${ov.id}`;
    const lessonCode = `L${String(ov.lesson).padStart(2, '0')}`;
    const jlptLevel = getLessonMeta(ov.lesson).jlpt;
    const existingIdx = indexByKey.get(key);
    if (existingIdx !== undefined) {
      const prev = entries[existingIdx];
      const title = ov.word || prev.title;
      const reading = ov.reading || prev.reading;
      const romaji = ov.romaji || prev.romaji;
      const meaningEn = ov.meaningEn || prev.meaningEn;
      const meaningVi = ov.meaningVi || prev.meaningVi;
      const pos = ov.pos || 'Noun';
      const pitchType = ov.pitchType || 'Heiban [0]';
      entries[existingIdx] = {
        ...prev,
        title,
        reading,
        romaji,
        meaningEn,
        meaningVi,
        meta: `${jlptLevel} ${lessonCode} · ${pos} · ${pitchType}`,
        searchBlob: [
          title,
          reading,
          romaji,
          meaningEn,
          meaningVi,
          lessonCode,
          jlptLevel,
          `bài ${ov.lesson}`,
        ]
          .join(' ')
          .toLowerCase(),
      };
    } else {
      const newEntry: N5SearchEntry = {
        key,
        sourceId: ov.id,
        kind: 'vocab',
        lesson: ov.lesson,
        jlpt: jlptLevel,
        title: ov.word,
        reading: ov.reading,
        romaji: ov.romaji,
        meaningEn: ov.meaningEn,
        meaningVi: ov.meaningVi,
        meta: `${jlptLevel} ${lessonCode} · ${ov.pos || 'Noun'} · ${ov.pitchType || 'Heiban [0]'}`,
        searchBlob: [
          ov.word,
          ov.reading,
          ov.romaji,
          ov.meaningEn,
          ov.meaningVi,
          lessonCode,
          jlptLevel,
          `bài ${ov.lesson}`,
        ]
          .join(' ')
          .toLowerCase(),
      };
      indexByKey.set(key, entries.length);
      entries.push(newEntry);
    }
  }

  cachedSearchIndex = entries;
  return entries;
}

export function filterN5SearchIndex(
  entries: N5SearchEntry[],
  query: string,
  kindFilter: 'all' | 'vocab' | 'kanji' | 'grammar' = 'all',
  limit = 24
): N5SearchEntry[] {
  const q = query.trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (kindFilter !== 'all' && e.kind !== kindFilter) return false;
    if (!q) return true;
    return e.searchBlob.includes(q);
  });

  if (!q) return filtered.slice(0, limit);

  // Rank exact title/reading matches ahead of substring matches
  return filtered
    .sort((a, b) => {
      const aExact =
        a.title.toLowerCase() === q ||
        a.reading.toLowerCase() === q ||
        a.romaji.toLowerCase() === q;
      const bExact =
        b.title.toLowerCase() === q ||
        b.reading.toLowerCase() === q ||
        b.romaji.toLowerCase() === q;
      if (aExact !== bExact) return aExact ? -1 : 1;
      const aPrefix =
        a.title.toLowerCase().startsWith(q) ||
        a.meaningEn.toLowerCase().startsWith(q) ||
        a.meaningVi.toLowerCase().startsWith(q);
      const bPrefix =
        b.title.toLowerCase().startsWith(q) ||
        b.meaningEn.toLowerCase().startsWith(q) ||
        b.meaningVi.toLowerCase().startsWith(q);
      if (aPrefix !== bPrefix) return aPrefix ? -1 : 1;
      return a.lesson - b.lesson;
    })
    .slice(0, limit);
}

export function computeJlptN5ScaledBreakdown(
  questions: DynamicExamQuestion[],
  answers: Record<string, number>
): {
  langReadCorrect: number;
  langReadTotal: number;
  langReadScaled: number;
  listeningCorrect: number;
  listeningTotal: number;
  listeningScaled: number;
  totalScaled: number;
} {
  let langReadTotal = 0;
  let langReadCorrect = 0;
  let listeningTotal = 0;
  let listeningCorrect = 0;

  for (const q of questions) {
    const isCorrect = answers[q.id] === q.correctIdx;
    if (q.kind === 'listening') {
      listeningTotal += 1;
      if (isCorrect) listeningCorrect += 1;
    } else {
      langReadTotal += 1;
      if (isCorrect) langReadCorrect += 1;
    }
  }

  if (langReadTotal > 0 && listeningTotal > 0) {
    const langReadScaled = Math.round((langReadCorrect / langReadTotal) * 120);
    const listeningScaled = Math.round((listeningCorrect / listeningTotal) * 60);
    return {
      langReadCorrect,
      langReadTotal,
      langReadScaled,
      listeningCorrect,
      listeningTotal,
      listeningScaled,
      totalScaled: Math.min(180, langReadScaled + listeningScaled),
    };
  }

  const total = Math.max(1, questions.length);
  const correct = langReadCorrect + listeningCorrect;
  const totalScaled = Math.round((correct / total) * 180);
  return {
    langReadCorrect,
    langReadTotal,
    langReadScaled: listeningTotal === 0 ? Math.round((correct / total) * 120) : 0,
    listeningCorrect,
    listeningTotal,
    listeningScaled: langReadTotal === 0 ? Math.round((correct / total) * 60) : 0,
    totalScaled,
  };
}

export async function generateN5ExamQuestions(options: {
  mode: 'mock' | 'sprint';
  scope: ExamScope;
  completedLessons: number[];
  activeLessonNumber: number;
  prioritizeMissedIds?: string[];
  desiredCount?: number;
}): Promise<{
  questions: DynamicExamQuestion[];
  coveredLessons: number[];
  poolSize: number;
}> {
  const packs = await loadAllN5Lessons();

  const studiedSet = new Set<number>(
    options.completedLessons.filter((n) => isLessonAvailable(n))
  );
  if (isLessonAvailable(options.activeLessonNumber)) {
    studiedSet.add(options.activeLessonNumber);
  }
  if (studiedSet.size === 0) studiedSet.add(1);

  const selectedPacks =
    options.scope === 'studied-only'
      ? packs.filter((p) => studiedSet.has(p.lessonNumber))
      : options.scope === 'n4-unit6'
        ? packs.filter((p) => p.lessonNumber >= 26 && p.lessonNumber <= 30)
        : options.scope === 'n4-unit7'
          ? packs.filter((p) => p.lessonNumber >= 31 && p.lessonNumber <= 35)
          : options.scope === 'n4-unit8'
            ? packs.filter((p) => p.lessonNumber >= 36 && p.lessonNumber <= 40)
            : options.scope === 'n4-unit9'
              ? packs.filter((p) => p.lessonNumber >= 41 && p.lessonNumber <= 45)
              : options.scope === 'n4-unit10'
                ? packs.filter((p) => p.lessonNumber >= 46 && p.lessonNumber <= 50)
                : options.scope === 'all-n4'
                  ? packs.filter((p) => p.lessonNumber >= 26 && p.lessonNumber <= 50)
                  : options.scope === 'n3-unit11'
                    ? packs.filter((p) => p.lessonNumber >= 51 && p.lessonNumber <= 55)
                    : options.scope === 'n3-unit12'
                      ? packs.filter((p) => p.lessonNumber >= 56 && p.lessonNumber <= 60)
                      : options.scope === 'n3-unit13'
                        ? packs.filter((p) => p.lessonNumber >= 61 && p.lessonNumber <= 65)
                        : options.scope === 'n3-unit14'
                          ? packs.filter((p) => p.lessonNumber >= 66 && p.lessonNumber <= 70)
                          : options.scope === 'n3-unit15'
                            ? packs.filter((p) => p.lessonNumber >= 71 && p.lessonNumber <= 74)
                            : options.scope === 'all-n3'
                              ? packs.filter((p) => p.lessonNumber >= 51 && p.lessonNumber <= 74)
                              : options.scope === 'n2-unit16'
                                ? packs.filter((p) => p.lessonNumber >= 75 && p.lessonNumber <= 78)
                                : options.scope === 'n2-unit17'
                                  ? packs.filter((p) => p.lessonNumber >= 79 && p.lessonNumber <= 82)
                                  : options.scope === 'n2-unit18'
                                    ? packs.filter((p) => p.lessonNumber >= 83 && p.lessonNumber <= 86)
                                    : options.scope === 'n2-unit19'
                                      ? packs.filter((p) => p.lessonNumber >= 87 && p.lessonNumber <= 90)
                                      : options.scope === 'all-n2'
                                        ? packs.filter((p) => p.lessonNumber >= 75 && p.lessonNumber <= 90)
                                        : options.scope === 'n1-unit20'
                                          ? packs.filter((p) => p.lessonNumber >= 91 && p.lessonNumber <= 94)
                                          : options.scope === 'n1-unit21'
                                            ? packs.filter((p) => p.lessonNumber >= 95 && p.lessonNumber <= 98)
                                            : options.scope === 'n1-unit22'
                                              ? packs.filter((p) => p.lessonNumber >= 99 && p.lessonNumber <= 102)
                                              : options.scope === 'all-n1'
                                                ? packs.filter((p) => p.lessonNumber >= 91 && p.lessonNumber <= 102)
                                                : options.scope === 'all-available'
                                                  ? packs
                                                  : packs.filter((p) => p.lessonNumber >= 1 && p.lessonNumber <= 25);

  const maxReplays = options.mode === 'mock' ? 1 : 3;
  const pool: DynamicExamQuestion[] = [];
  const readingPassagesPool: DynamicExamQuestion[][] = [];

  for (const pack of selectedPacks) {
    const meta = getLessonMeta(pack.lessonNumber);
    const lessonCode = `L${String(pack.lessonNumber).padStart(2, '0')}`;

    for (const d of pack.exercises.drills) {
      pool.push({
        id: d.id,
        lesson: pack.lessonNumber,
        kind: 'drill',
        sectionLabel: `${lessonCode} · 語彙・表現 (Vocab & Usage)`,
        sectionLabelVi: `${lessonCode} · 語彙・表現 (Từ vựng & Cách dùng)`,
        prompt: d.prompt,
        promptEn: `${meta.titleEn} — ${d.en}`,
        promptVi: `${meta.titleVi} — ${d.vi || d.en}`,
        options: d.options,
        optionsVi: d.optionsVi ?? d.options.map((opt) => stripOptionEnglishGloss(opt)),
        optionsClean: d.options.map((opt) => stripOptionEnglishGloss(opt)),
        correctIdx: d.correctIdx,
        explanation: d.explanation,
        explanationVi: d.explanationVi || d.explanation,
      });
    }

    for (const g of pack.grammar) {
      for (const q of g.quiz) {
        const correctIdx = Math.max(
          0,
          q.options.findIndex((o) => o.key === q.correctKey)
        );
        pool.push({
          id: q.id,
          lesson: pack.lessonNumber,
          kind: 'grammar',
          sectionLabel: `${lessonCode} · 文法 (${g.shortLabel})`,
          sectionLabelVi: `${lessonCode} · 文法 (${g.shortLabel})`,
          prompt: `${q.promptBefore}（ ＿＿＿ ）${q.promptAfter}`,
          promptEn: q.en,
          promptVi: q.vi || q.en,
          options: q.options.map((o) => `${o.label}${o.sub ? ` — ${o.sub}` : ''}`),
          optionsVi: q.options.map((o) => `${o.label}${o.subVi || o.sub ? ` — ${o.subVi || o.sub}` : ''}`),
          optionsClean: q.options.map((o) => o.label),
          correctIdx,
          explanation: q.explanation,
          explanationVi: q.explanationVi || q.explanation,
          grammarId: g.id,
        });
      }
    }

    const lessonReadings = getLessonReadings(pack);
    lessonReadings.forEach((passage, pIdx) => {
      if (!passage.sentences || passage.sentences.length === 0) return;
      const rQuestions = getReadingQuestions(passage);
      const passageLines = passage.sentences.map((s) => ({
        plain: s.plain,
        romaji: s.romaji,
        vi: s.vi,
        en: s.en,
      }));
      const passageId =
        pIdx === 0
          ? `passage_L${pack.lessonNumber}`
          : `passage_L${pack.lessonNumber}_p${pIdx + 1}`;
      const idPrefix =
        pIdx === 0
          ? `read_L${pack.lessonNumber}`
          : `read_L${pack.lessonNumber}_p${pIdx + 1}`;
      const group: DynamicExamQuestion[] = [];
      for (const rq of rQuestions) {
        const correctIdx = Math.max(
          0,
          rq.options.findIndex((o) => o.id === rq.correctId)
        );
        const item: DynamicExamQuestion = {
          id: `${idPrefix}_${rq.id}`,
          lesson: pack.lessonNumber,
          kind: 'reading',
          sectionLabel: `${lessonCode} · 読解 (Dokkai Reading)`,
          sectionLabelVi: `${lessonCode} · 読解 (Đọc hiểu)`,
          prompt: rq.prompt,
          promptEn: rq.prompt,
          promptVi: rq.promptVi || rq.prompt,
          options: rq.options.map((o) => o.label),
          optionsVi: rq.options.map((o) => o.labelVi || stripOptionEnglishGloss(o.label)),
          optionsClean: rq.options.map((o) => stripOptionEnglishGloss(o.label)),
          correctIdx,
          explanation: rq.explanation,
          explanationVi: rq.explanationVi || rq.explanation,
          passageId,
          passageTitle: `${passage.title} (${passage.titleEn})`,
          passageTitleVi: `${passage.title} (${passage.titleVi})`,
          passageLines,
        };
        pool.push(item);
        group.push(item);
      }
      if (group.length > 0) {
        readingPassagesPool.push(group);
      }
    });

    for (const seg of pack.listening ?? []) {
      const correctIdx = Math.max(
        0,
        seg.comprehension.options.findIndex((o) => o.id === seg.comprehension.correctId)
      );
      pool.push({
        id: `listen_L${pack.lessonNumber}_${seg.id}`,
        lesson: pack.lessonNumber,
        kind: 'listening',
        sectionLabel: `${lessonCode} · 聴解 (${seg.title})`,
        sectionLabelVi: `${lessonCode} · 聴解 (${seg.titleVi || seg.title})`,
        prompt: seg.comprehension.question,
        promptEn: `${seg.speaker} — Listen carefully and choose the best answer.`,
        promptVi: `${seg.speaker} — ${seg.comprehension.questionVi || 'Nghe đoạn hội thoại và chọn đáp án đúng nhất.'}`,
        options: seg.comprehension.options.map((o) => o.label),
        optionsVi: seg.comprehension.options.map((o) => o.labelVi || stripOptionEnglishGloss(o.label)),
        optionsClean: seg.comprehension.options.map((o) => stripOptionEnglishGloss(o.label)),
        correctIdx,
        explanation: `${seg.plain} (${seg.en})`,
        explanationVi: `${seg.plain} — ${seg.vi}`,
        audioText: seg.plain,
        audioUrl: seg.audioUrl,
        audioSpeaker: seg.speaker,
        audioRomaji: seg.romaji,
        audioVi: seg.vi,
        audioEn: seg.en,
        maxReplays,
      });
    }
  }

  const targetCount = options.desiredCount ?? (options.mode === 'sprint' ? 10 : 30);
  const missedSet = new Set(options.prioritizeMissedIds ?? []);

  const shuffle = <T,>(arr: T[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Balanced JLPT N5 section quotas
  const quotas: Record<DynamicExamQuestionKind, number> =
    targetCount <= 12
      ? { drill: 4, grammar: 3, reading: 1, listening: 2 }
      : { drill: 12, grammar: 8, reading: 4, listening: 6 };

  const chosen: DynamicExamQuestion[] = [];
  const usedIds = new Set<string>();
  const kindCounts: Record<DynamicExamQuestionKind, number> = {
    drill: 0,
    grammar: 0,
    reading: 0,
    listening: 0,
  };

  const pushUnique = (q: DynamicExamQuestion | undefined, respectQuota = true) => {
    if (!q || usedIds.has(q.id)) return false;
    if (respectQuota && kindCounts[q.kind] >= quotas[q.kind]) return false;
    usedIds.add(q.id);
    chosen.push(q);
    kindCounts[q.kind] += 1;
    return true;
  };

  // Prioritize previously missed items (up to ~30% of exam)
  const missedPool = shuffle(pool.filter((q) => missedSet.has(q.id)));
  const maxMissed = Math.min(missedPool.length, Math.ceil(targetCount * 0.3));
  for (let i = 0; i < maxMissed && chosen.length < targetCount; i++) {
    pushUnique(missedPool[i], true);
  }

  // Pick cohesive reading passage questions first up to reading quota
  const shuffledPassages = shuffle(readingPassagesPool);
  for (const group of shuffledPassages) {
    if (kindCounts.reading >= quotas.reading || chosen.length >= targetCount) break;
    const takeCount = Math.min(2, quotas.reading - kindCounts.reading, group.length);
    for (let i = 0; i < takeCount; i++) {
      pushUnique(group[i], true);
    }
  }

  // Fill remaining quotas per section
  const drillPool = shuffle(pool.filter((q) => q.kind === 'drill'));
  const grammarPool = shuffle(pool.filter((q) => q.kind === 'grammar'));
  const listeningPool = shuffle(pool.filter((q) => q.kind === 'listening'));

  for (const q of drillPool) {
    if (kindCounts.drill >= quotas.drill || chosen.length >= targetCount) break;
    pushUnique(q, true);
  }
  for (const q of grammarPool) {
    if (kindCounts.grammar >= quotas.grammar || chosen.length >= targetCount) break;
    pushUnique(q, true);
  }
  for (const q of listeningPool) {
    if (kindCounts.listening >= quotas.listening || chosen.length >= targetCount) break;
    pushUnique(q, true);
  }

  // Backfill if studied-only scope had fewer items in one section
  if (chosen.length < targetCount) {
    for (const q of shuffle(pool)) {
      if (chosen.length >= targetCount) break;
      pushUnique(q, false);
    }
  }

  const sectionOrder: Record<DynamicExamQuestionKind, number> = {
    drill: 0,
    grammar: 1,
    reading: 2,
    listening: 3,
  };
  chosen.sort((a, b) => {
    const secDiff = sectionOrder[a.kind] - sectionOrder[b.kind];
    if (secDiff !== 0) return secDiff;
    if (a.kind === 'reading' && b.kind === 'reading') {
      return (a.passageId ?? '').localeCompare(b.passageId ?? '');
    }
    return 0;
  });

  // Shuffle answer option order for every question while keeping optionsClean and correctIdx synchronized
  const shuffledQuestions = chosen.map((q) => {
    const indices = q.options.map((_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return {
      ...q,
      options: indices.map((i) => q.options[i]),
      optionsVi: q.optionsVi ? indices.map((i) => q.optionsVi![i]) : undefined,
      optionsClean: indices.map((i) => q.optionsClean[i] ?? q.options[i]),
      correctIdx: Math.max(0, indices.indexOf(q.correctIdx)),
    };
  });

  return {
    questions: shuffledQuestions,
    coveredLessons: selectedPacks.map((p) => p.lessonNumber),
    poolSize: pool.length,
  };
}
