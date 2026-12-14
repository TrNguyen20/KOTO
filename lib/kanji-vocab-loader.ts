import {
  getKanjiVocabPackFromIdb,
  saveKanjiVocabPackToIdb,
} from '@/lib/offline-db';

export type JoyoVocabPackId = 'n5' | 'n4' | 'n3' | 'n2' | 'n1a' | 'n1b';

export interface RawJoyoCompoundRow {
  w: string;
  r: string;
  rm: string;
  vi: string;
  en: string;
}

export interface JoyoCompoundEntry {
  word: string;
  reading: string;
  romaji: string;
  meaningVi: string;
  meaningEn: string;
}

const ALL_VOCAB_PACKS: JoyoVocabPackId[] = ['n5', 'n4', 'n3', 'n2', 'n1a', 'n1b'];

const compoundMemoryMap: Record<string, JoyoCompoundEntry[]> = {};
const loadedVocabPacks = new Set<JoyoVocabPackId>();
const inFlightVocabPacks = new Map<JoyoVocabPackId, Promise<void>>();
const listeners = new Set<() => void>();
let vocabVersion = 0;

function notifyVocabUpdated() {
  vocabVersion++;
  for (const cb of listeners) {
    cb();
  }
}

export function subscribeJoyoVocabUpdates(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getJoyoVocabVersion(): number {
  return vocabVersion;
}

export function getCachedJoyoCompounds(char: string): JoyoCompoundEntry[] {
  return compoundMemoryMap[char] ?? [];
}

function hydrateRowsIntoMemory(rawMap: Record<string, RawJoyoCompoundRow[]>) {
  for (const [ch, rows] of Object.entries(rawMap)) {
    if (!Array.isArray(rows)) continue;
    compoundMemoryMap[ch] = rows.map((row) => ({
      word: row.w,
      reading: row.r,
      romaji: row.rm,
      meaningVi: row.vi,
      meaningEn: row.en,
    }));
  }
}

async function importJoyoVocabJson(
  packId: JoyoVocabPackId
): Promise<Record<string, RawJoyoCompoundRow[]>> {
  switch (packId) {
    case 'n5': {
      const mod = await import('@/lib/kanji-vocab-joyo-n5.json');
      return mod.default as Record<string, RawJoyoCompoundRow[]>;
    }
    case 'n4': {
      const mod = await import('@/lib/kanji-vocab-joyo-n4.json');
      return mod.default as Record<string, RawJoyoCompoundRow[]>;
    }
    case 'n3': {
      const mod = await import('@/lib/kanji-vocab-joyo-n3.json');
      return mod.default as Record<string, RawJoyoCompoundRow[]>;
    }
    case 'n2': {
      const mod = await import('@/lib/kanji-vocab-joyo-n2.json');
      return mod.default as Record<string, RawJoyoCompoundRow[]>;
    }
    case 'n1a': {
      const mod = await import('@/lib/kanji-vocab-joyo-n1a.json');
      return mod.default as Record<string, RawJoyoCompoundRow[]>;
    }
    case 'n1b': {
      const mod = await import('@/lib/kanji-vocab-joyo-n1b.json');
      return mod.default as Record<string, RawJoyoCompoundRow[]>;
    }
  }
}

export async function loadJoyoVocabPack(packId: JoyoVocabPackId): Promise<void> {
  if (loadedVocabPacks.has(packId)) return;
  const existing = inFlightVocabPacks.get(packId);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const cached = await getKanjiVocabPackFromIdb<Record<string, RawJoyoCompoundRow[]>>(packId);
      if (cached && typeof cached === 'object') {
        hydrateRowsIntoMemory(cached);
        loadedVocabPacks.add(packId);
        notifyVocabUpdated();
        return;
      }
    } catch {
      // Fall back to dynamic JSON import
    }

    const fresh = await importJoyoVocabJson(packId);
    hydrateRowsIntoMemory(fresh);
    loadedVocabPacks.add(packId);
    notifyVocabUpdated();
    void saveKanjiVocabPackToIdb(packId, fresh);
  })().finally(() => {
    inFlightVocabPacks.delete(packId);
  });

  inFlightVocabPacks.set(packId, promise);
  return promise;
}

export async function ensureJoyoCompoundsForChar(
  char: string,
  packId?: JoyoVocabPackId
): Promise<JoyoCompoundEntry[]> {
  if (!char) return [];
  const existing = compoundMemoryMap[char];
  if (existing && existing.length > 0) return existing;

  if (packId) {
    await loadJoyoVocabPack(packId);
    if (compoundMemoryMap[char]?.length) {
      return compoundMemoryMap[char];
    }
  }

  for (const pid of ALL_VOCAB_PACKS) {
    if (loadedVocabPacks.has(pid)) continue;
    await loadJoyoVocabPack(pid);
    if (compoundMemoryMap[char]?.length) {
      return compoundMemoryMap[char];
    }
  }

  return compoundMemoryMap[char] ?? [];
}

export async function preloadAllJoyoVocabPacks(): Promise<void> {
  await Promise.all(ALL_VOCAB_PACKS.map((pid) => loadJoyoVocabPack(pid)));
}
