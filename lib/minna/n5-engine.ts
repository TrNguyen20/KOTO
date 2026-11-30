import { MinnaLessonPack } from '@/lib/minna-types';
import { getLessonMeta } from '@/lib/minna-index';
import {
  applyOverridesToLessonPack,
  getActiveCurriculumOverrides,
  loadBaseMinnaLessonPack,
} from '@/lib/minna/loader';

export interface N5SearchEntry {
  key: string;
  sourceId: string;
  kind: 'vocab' | 'kanji' | 'grammar';
  lesson: number;
  title: string;
  reading: string;
  romaji: string;
  meaningEn: string;
  meaningVi: string;
  meta: string;
  searchBlob: string;
}

export interface DynamicExamQuestion {
  id: string;
  lesson: number;
  kind: 'drill' | 'grammar';
  sectionLabel: string;
  prompt: string;
  promptEn: string;
  options: string[];
  correctIdx: number;
  explanation: string;
  grammarId?: string;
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
      Array.from({ length: 25 }, (_, i) => loadBaseMinnaLessonPack(i + 1))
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
  const packs = await loadAllN5Lessons();
  const entries: N5SearchEntry[] = [];

  for (const pack of packs) {
    const lessonCode = `L${String(pack.lessonNumber).padStart(2, '0')}`;

    for (const v of pack.vocab) {
      entries.push({
        key: `vocab-${v.id}`,
        sourceId: v.id,
        kind: 'vocab',
        lesson: pack.lessonNumber,
        title: v.word,
        reading: v.reading,
        romaji: v.romaji,
        meaningEn: v.meaningEn,
        meaningVi: v.meaningVi,
        meta: `${lessonCode} · ${v.pos} · ${v.pitchType}`,
        searchBlob: [
          v.word,
          v.reading,
          v.romaji,
          v.meaningEn,
          v.meaningVi,
          lessonCode,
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
        title: k.char,
        reading: `${k.onyomi} · ${k.kunyomi}`,
        romaji: '',
        meaningEn: k.meaning,
        meaningVi: k.meaningVi,
        meta: `${lessonCode} · ${k.strokes} strokes · ${k.radical}`,
        searchBlob: [
          k.char,
          k.onyomi,
          k.kunyomi,
          k.meaning,
          k.meaningVi,
          k.mnemonic,
          compoundTerms,
          lessonCode,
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
        title: g.shortLabel,
        reading: g.patternFormula,
        romaji: '',
        meaningEn: g.summaryEn,
        meaningVi: g.summaryVi,
        meta: `${lessonCode} · ${g.title}`,
        searchBlob: [
          g.title,
          g.shortLabel,
          g.patternFormula,
          g.summaryEn,
          g.summaryVi,
          lessonCode,
          `bài ${pack.lessonNumber}`,
        ]
          .join(' ')
          .toLowerCase(),
      });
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

export async function generateN5ExamQuestions(options: {
  mode: 'mock' | 'sprint';
  scope: 'all-n5' | 'studied-only';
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
    options.completedLessons.filter((n) => n >= 1 && n <= 25)
  );
  if (options.activeLessonNumber >= 1 && options.activeLessonNumber <= 25) {
    studiedSet.add(options.activeLessonNumber);
  }
  if (studiedSet.size === 0) studiedSet.add(1);

  const selectedPacks =
    options.scope === 'studied-only'
      ? packs.filter((p) => studiedSet.has(p.lessonNumber))
      : packs;

  const pool: DynamicExamQuestion[] = [];
  for (const pack of selectedPacks) {
    const meta = getLessonMeta(pack.lessonNumber);
    const lessonCode = `L${String(pack.lessonNumber).padStart(2, '0')}`;

    for (const d of pack.exercises.drills) {
      pool.push({
        id: d.id,
        lesson: pack.lessonNumber,
        kind: 'drill',
        sectionLabel: `${lessonCode} · Vocabulary & Usage Drill`,
        prompt: d.prompt,
        promptEn: `${meta.titleEn} — ${d.en}`,
        options: d.options,
        correctIdx: d.correctIdx,
        explanation: d.explanation,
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
          sectionLabel: `${lessonCode} · Grammar (${g.shortLabel})`,
          prompt: `${q.promptBefore}（ ＿＿＿ ）${q.promptAfter}`,
          promptEn: q.en,
          options: q.options.map((o) => `${o.label}${o.sub ? ` — ${o.sub}` : ''}`),
          correctIdx,
          explanation: q.explanation,
          grammarId: g.id,
        });
      }
    }
  }

  const targetCount = options.desiredCount ?? (options.mode === 'sprint' ? 10 : 30);
  const missedSet = new Set(options.prioritizeMissedIds ?? []);

  // Deterministic-feeling Fisher-Yates shuffle, while prioritizing missed questions first
  const shuffle = <T,>(arr: T[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const missedPool = shuffle(pool.filter((q) => missedSet.has(q.id)));
  const drillPool = shuffle(pool.filter((q) => !missedSet.has(q.id) && q.kind === 'drill'));
  const grammarPool = shuffle(
    pool.filter((q) => !missedSet.has(q.id) && q.kind === 'grammar')
  );

  const chosen: DynamicExamQuestion[] = [];
  const usedIds = new Set<string>();

  const pushUnique = (q: DynamicExamQuestion | undefined) => {
    if (!q || usedIds.has(q.id)) return false;
    usedIds.add(q.id);
    chosen.push(q);
    return true;
  };

  // Up to 35% of exam slots revisit previously missed questions
  const maxMissed = Math.min(missedPool.length, Math.ceil(targetCount * 0.35));
  for (let i = 0; i < maxMissed; i++) {
    pushUnique(missedPool[i]);
  }

  // Alternate drills (2) and grammar (1) to mirror JLPT N5 proportions
  let di = 0;
  let gi = 0;
  while (chosen.length < targetCount && (di < drillPool.length || gi < grammarPool.length)) {
    if (di < drillPool.length) pushUnique(drillPool[di++]);
    if (chosen.length >= targetCount) break;
    if (di < drillPool.length) pushUnique(drillPool[di++]);
    if (chosen.length >= targetCount) break;
    if (gi < grammarPool.length) pushUnique(grammarPool[gi++]);
  }

  return {
    questions: chosen,
    coveredLessons: selectedPacks.map((p) => p.lessonNumber),
    poolSize: pool.length,
  };
}
