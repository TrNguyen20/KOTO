import { CurriculumOverridesRecord } from '@/lib/koto-db-types';
import {
  getLessonMeta,
  isLessonAvailable,
  MINNA_UNITS_META,
} from '@/lib/minna-index';
import { MinnaDrillQuestion, MinnaLessonPack, MinnaVocabEntry } from '@/lib/minna-types';
import {
  getAllCachedLessonNumbersFromIdb,
  getLessonPackFromIdb,
  saveLessonPackToIdb,
} from '@/lib/offline-db';

const baseLessonCache = new Map<number, MinnaLessonPack>();
let activeOverrides: CurriculumOverridesRecord | null = null;
let overrideVersion = 0;
const overrideListeners = new Set<() => void>();

export function subscribeCurriculumOverrides(listener: () => void): () => void {
  overrideListeners.add(listener);
  return () => {
    overrideListeners.delete(listener);
  };
}

export function getCurriculumOverrideVersion(): number {
  return overrideVersion;
}

async function loadUnitLessons(unitNum: number): Promise<MinnaLessonPack[]> {
  switch (unitNum) {
    case 1: {
      const mod = await import('@/lib/minna/n5-unit1');
      return mod.N5_UNIT_1_LESSONS;
    }
    case 2: {
      const mod = await import('@/lib/minna/n5-unit2');
      return mod.N5_UNIT_2_LESSONS;
    }
    case 3: {
      const mod = await import('@/lib/minna/n5-unit3');
      return mod.N5_UNIT_3_LESSONS;
    }
    case 4: {
      const mod = await import('@/lib/minna/n5-unit4');
      return mod.N5_UNIT_4_LESSONS;
    }
    case 5: {
      const mod = await import('@/lib/minna/n5-unit5');
      return mod.N5_UNIT_5_LESSONS;
    }
    case 6: {
      const mod = await import('@/lib/minna/n4-unit6');
      return mod.N4_UNIT_6_LESSONS;
    }
    case 7: {
      const mod = await import('@/lib/minna/n4-unit7');
      return mod.N4_UNIT_7_LESSONS;
    }
    case 8: {
      const mod = await import('@/lib/minna/n4-unit8');
      return mod.N4_UNIT_8_LESSONS;
    }
    case 9: {
      const mod = await import('@/lib/minna/n4-unit9');
      return mod.N4_UNIT_9_LESSONS;
    }
    case 10: {
      const mod = await import('@/lib/minna/n4-unit10');
      return mod.N4_UNIT_10_LESSONS;
    }
    case 11: {
      const mod = await import('@/lib/minna/n3-unit11');
      return mod.N3_UNIT_11_LESSONS;
    }
    case 12: {
      const mod = await import('@/lib/minna/n3-unit12');
      return mod.N3_UNIT_12_LESSONS;
    }
    case 13: {
      const mod = await import('@/lib/minna/n3-unit13');
      return mod.N3_UNIT_13_LESSONS;
    }
    case 14: {
      const mod = await import('@/lib/minna/n3-unit14');
      return mod.N3_UNIT_14_LESSONS;
    }
    case 15: {
      const mod = await import('@/lib/minna/n3-unit15');
      return mod.N3_UNIT_15_LESSONS;
    }
    case 16: {
      const mod = await import('@/lib/minna/n2-unit16');
      return mod.N2_UNIT_16_LESSONS;
    }
    case 17: {
      const mod = await import('@/lib/minna/n2-unit17');
      return mod.N2_UNIT_17_LESSONS;
    }
    case 18: {
      const mod = await import('@/lib/minna/n2-unit18');
      return mod.N2_UNIT_18_LESSONS;
    }
    case 19: {
      const mod = await import('@/lib/minna/n2-unit19');
      return mod.N2_UNIT_19_LESSONS;
    }
    case 20: {
      const mod = await import('@/lib/minna/n1-unit20');
      return mod.N1_UNIT_20_LESSONS;
    }
    case 21: {
      const mod = await import('@/lib/minna/n1-unit21');
      return mod.N1_UNIT_21_LESSONS;
    }
    case 22: {
      const mod = await import('@/lib/minna/n1-unit22');
      return mod.N1_UNIT_22_LESSONS;
    }
    default:
      return [];
  }
}

export function setActiveCurriculumOverrides(
  overrides: CurriculumOverridesRecord | null
): void {
  activeOverrides = overrides;
  overrideVersion += 1;
  for (const listener of overrideListeners) {
    listener();
  }
}

export function getActiveCurriculumOverrides(): CurriculumOverridesRecord | null {
  return activeOverrides;
}

export function applyOverridesToLessonPack(
  basePack: MinnaLessonPack,
  overrides: CurriculumOverridesRecord | null = activeOverrides
): MinnaLessonPack {
  if (!overrides) return basePack;

  const lessonVocabOverrides = overrides.customVocab.filter(
    (v) => v.lesson === basePack.lessonNumber
  );
  const lessonDrillOverrides = overrides.customDrills.filter(
    (d) => d.lesson === basePack.lessonNumber
  );

  if (lessonVocabOverrides.length === 0 && lessonDrillOverrides.length === 0) {
    return basePack;
  }

  let mergedVocab = [...basePack.vocab];
  if (lessonVocabOverrides.length > 0) {
    const overrideMap = new Map(lessonVocabOverrides.map((v) => [v.id, v]));
    mergedVocab = mergedVocab.map((existing) => {
      const ov = overrideMap.get(existing.id);
      if (!ov) return existing;
      overrideMap.delete(existing.id);
      return {
        ...existing,
        word: ov.word || existing.word,
        reading: ov.reading || existing.reading,
        romaji: ov.romaji || existing.romaji,
        pos: ov.pos || existing.pos,
        meaningEn: ov.meaningEn || existing.meaningEn,
        meaningVi: ov.meaningVi || existing.meaningVi,
        pitchType: ov.pitchType || existing.pitchType,
        audioUrl: ov.audioUrl ?? existing.audioUrl,
      };
    });
    for (const ov of overrideMap.values()) {
      const newEntry: MinnaVocabEntry = {
        id: ov.id,
        lesson: ov.lesson,
        word: ov.word,
        reading: ov.reading,
        romaji: ov.romaji,
        pos: ov.pos || 'Noun',
        meaningEn: ov.meaningEn,
        meaningVi: ov.meaningVi,
        pitchType: ov.pitchType || 'Heiban [0]',
        pitchMarker: 'LHH',
        audioUrl: ov.audioUrl || undefined,
        example: {
          segments: [{ text: ov.word, rt: ov.reading !== ov.word ? ov.reading : undefined }],
          romaji: ov.romaji,
          en: ov.meaningEn,
          vi: ov.meaningVi,
        },
      };
      mergedVocab.push(newEntry);
    }
  }

  let mergedDrills = [...basePack.exercises.drills];
  if (lessonDrillOverrides.length > 0) {
    const drillMap = new Map(lessonDrillOverrides.map((d) => [d.id, d]));
    mergedDrills = mergedDrills.map((existing) => {
      const ov = drillMap.get(existing.id);
      if (!ov) return existing;
      drillMap.delete(existing.id);
      return {
        ...existing,
        prompt: ov.prompt || existing.prompt,
        en: ov.en || existing.en,
        options: ov.options.length >= 2 ? ov.options : existing.options,
        correctIdx: ov.correctIdx,
        explanation: ov.explanation || existing.explanation,
      };
    });
    for (const ov of drillMap.values()) {
      const newDrill: MinnaDrillQuestion = {
        id: ov.id,
        prompt: ov.prompt,
        en: ov.en,
        options: ov.options,
        correctIdx: ov.correctIdx,
        explanation: ov.explanation,
      };
      mergedDrills.push(newDrill);
    }
  }

  return {
    ...basePack,
    vocab: mergedVocab,
    exercises: {
      ...basePack.exercises,
      drills: mergedDrills,
    },
  };
}

export function getUnitNumberForLesson(lessonNumber: number): number {
  if (lessonNumber < 1) return 1;
  return getLessonMeta(lessonNumber).unitNumber;
}

export function getCachedMinnaLessonPack(lessonNumber: number): MinnaLessonPack | null {
  const base = baseLessonCache.get(lessonNumber) ?? null;
  return base ? applyOverridesToLessonPack(base) : null;
}

export async function loadBaseMinnaLessonPack(
  lessonNumber: number
): Promise<MinnaLessonPack | null> {
  if (!isLessonAvailable(lessonNumber)) {
    return null;
  }
  const cached = baseLessonCache.get(lessonNumber);
  if (cached) return cached;

  const unitNum = getUnitNumberForLesson(lessonNumber);
  try {
    const unitLessons = await loadUnitLessons(unitNum);
    for (const pack of unitLessons) {
      baseLessonCache.set(pack.lessonNumber, pack);
      void saveLessonPackToIdb(pack);
    }
    const found = baseLessonCache.get(lessonNumber);
    if (found) return found;
  } catch {
    // Offline fallback if JS dynamic chunk wasn't cached yet
  }

  const fromIdb = await getLessonPackFromIdb(lessonNumber);
  if (fromIdb) {
    baseLessonCache.set(lessonNumber, fromIdb);
    return fromIdb;
  }
  return null;
}

export async function loadMinnaLessonPack(
  lessonNumber: number
): Promise<MinnaLessonPack | null> {
  const base = await loadBaseMinnaLessonPack(lessonNumber);
  if (!base) return null;
  return applyOverridesToLessonPack(base);
}

export async function precacheAllAvailableLessonsToIdb(
  onProgress?: (cachedCount: number) => void
): Promise<number> {
  for (const unitMeta of MINNA_UNITS_META) {
    const unit = unitMeta.unitNumber;
    try {
      const unitLessons = await loadUnitLessons(unit);
      for (const pack of unitLessons) {
        baseLessonCache.set(pack.lessonNumber, pack);
        await saveLessonPackToIdb(pack);
      }
      if (onProgress) {
        const keys = await getAllCachedLessonNumbersFromIdb();
        onProgress(keys.length);
      }
    } catch {
      // Skip if offline and chunk unavailable
    }
  }
  const finalKeys = await getAllCachedLessonNumbersFromIdb();
  if (onProgress) {
    onProgress(finalKeys.length);
  }
  return finalKeys.length;
}

export const precacheAll25LessonsToIdb = precacheAllAvailableLessonsToIdb;
