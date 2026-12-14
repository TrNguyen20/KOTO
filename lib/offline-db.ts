'use client';

import {
  CurriculumOverridesRecord,
  ExamAttemptRecord,
  SenseiSessionRecord,
  SrsCardRecord,
  UserAccountRecord,
  UserProgressPayload,
  WritingSubmissionRecord,
} from '@/lib/koto-db-types';
import { MinnaLessonPack } from '@/lib/minna-types';
import { AVAILABLE_LESSONS_COUNT } from '@/lib/minna-index';

const DB_NAME = 'koto_offline_v1';
const DB_VERSION = 1;

const STORE_LESSONS = 'lessonPacks';
const STORE_META = 'meta';
const STORE_SNAPSHOTS = 'learnerSnapshots';
const STORE_PENDING = 'pendingSyncQueue';

export interface LearnerOfflineSnapshot {
  uid: string;
  account?: UserAccountRecord;
  email?: string;
  photoURL?: string;
  progress: Omit<UserProgressPayload, 'updatedAt'>;
  srsCards: SrsCardRecord[];
  examAttempts: ExamAttemptRecord[];
  senseiSessions: SenseiSessionRecord[];
  writingSubmissions?: WritingSubmissionRecord[];
  savedAt: number;
}

export type PendingSyncKind =
  | 'progress'
  | 'srsCard'
  | 'examAttempt'
  | 'senseiSession'
  | 'deleteSenseiSession'
  | 'writingSubmission'
  | 'deleteWritingSubmission';

export interface PendingSyncOperation {
  key: string;
  uid: string;
  kind: PendingSyncKind;
  entityId: string;
  payload: unknown;
  displayName?: string;
  isNew?: boolean;
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_LESSONS)) {
          db.createObjectStore(STORE_LESSONS, { keyPath: 'lessonNumber' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
          db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'uid' });
        }
        if (!db.objectStoreNames.contains(STORE_PENDING)) {
          const pending = db.createObjectStore(STORE_PENDING, { keyPath: 'key' });
          pending.createIndex('by_uid', 'uid', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return openOfflineDb().then((db) => {
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  });
}

export async function saveLessonPackToIdb(pack: MinnaLessonPack): Promise<void> {
  await runTx(STORE_LESSONS, 'readwrite', (store) => store.put(pack));
}

export async function getLessonPackFromIdb(
  lessonNumber: number
): Promise<MinnaLessonPack | null> {
  const res = await runTx<MinnaLessonPack>(STORE_LESSONS, 'readonly', (store) =>
    store.get(lessonNumber)
  );
  return res ?? null;
}

export async function getAllCachedLessonNumbersFromIdb(): Promise<number[]> {
  const res = await runTx<IDBValidKey[]>(STORE_LESSONS, 'readonly', (store) =>
    store.getAllKeys()
  );
  if (!Array.isArray(res)) return [];
  return res
    .map((k) => Number(k))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= AVAILABLE_LESSONS_COUNT)
    .sort((a, b) => a - b);
}

export async function saveCurriculumOverridesToIdb(
  overrides: CurriculumOverridesRecord
): Promise<void> {
  await runTx(STORE_META, 'readwrite', (store) =>
    store.put({ key: 'curriculum_overrides', value: overrides, savedAt: Date.now() })
  );
}

export async function getCurriculumOverridesFromIdbWithMeta(): Promise<{
  value: CurriculumOverridesRecord;
  savedAt: number;
} | null> {
  const rec = await runTx<{
    key: string;
    value?: CurriculumOverridesRecord;
    savedAt?: number;
  }>(STORE_META, 'readonly', (store) => store.get('curriculum_overrides'));
  if (!rec?.value) return null;
  return { value: rec.value, savedAt: rec.savedAt ?? 0 };
}

export async function getCurriculumOverridesFromIdb(): Promise<CurriculumOverridesRecord | null> {
  const rec = await getCurriculumOverridesFromIdbWithMeta();
  return rec?.value ?? null;
}

export async function saveLearnerSnapshotToIdb(
  snapshot: LearnerOfflineSnapshot
): Promise<void> {
  await runTx(STORE_SNAPSHOTS, 'readwrite', (store) => store.put(snapshot));
}

export async function getLearnerSnapshotFromIdb(
  uid: string
): Promise<LearnerOfflineSnapshot | null> {
  if (!uid) return null;
  const res = await runTx<LearnerOfflineSnapshot>(STORE_SNAPSHOTS, 'readonly', (store) =>
    store.get(uid)
  );
  return res ?? null;
}

export async function enqueuePendingSync(
  op: Omit<PendingSyncOperation, 'key' | 'updatedAt'>
): Promise<void> {
  if (!op.uid) return;
  const fullOp: PendingSyncOperation = {
    ...op,
    key: `${op.uid}::${op.kind}::${op.entityId}`,
    updatedAt: Date.now(),
  };
  await runTx(STORE_PENDING, 'readwrite', (store) => store.put(fullOp));
}

export async function getPendingSyncOpsForUser(
  uid: string
): Promise<PendingSyncOperation[]> {
  if (!uid) return [];
  const db = await openOfflineDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PENDING, 'readonly');
      const store = tx.objectStore(STORE_PENDING);
      const index = store.index('by_uid');
      const req = index.getAll(uid);
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? (req.result as PendingSyncOperation[]) : [];
        resolve(items.sort((a, b) => a.updatedAt - b.updatedAt));
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function removePendingSyncKeys(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const db = await openOfflineDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_PENDING, 'readwrite');
      const store = tx.objectStore(STORE_PENDING);
      for (const k of keys) {
        store.delete(k);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearLearnerOfflineData(uid: string): Promise<void> {
  if (!uid) return;
  await runTx(STORE_SNAPSHOTS, 'readwrite', (store) => store.delete(uid));
  const pending = await getPendingSyncOpsForUser(uid);
  await removePendingSyncKeys(pending.map((p) => p.key));
}

export async function saveKanjiVgPackToIdb(
  packId: string,
  strokesMap: Record<string, string[]>
): Promise<void> {
  if (!packId) return;
  await runTx(STORE_META, 'readwrite', (store) =>
    store.put({
      key: `kanjivg_pack_${packId}`,
      value: strokesMap,
      savedAt: Date.now(),
    })
  );
}

export async function getKanjiVgPackFromIdb(
  packId: string
): Promise<Record<string, string[]> | null> {
  if (!packId) return null;
  const rec = await runTx<{ key: string; value?: Record<string, string[]> }>(
    STORE_META,
    'readonly',
    (store) => store.get(`kanjivg_pack_${packId}`)
  );
  return rec?.value ?? null;
}

export async function saveKanjiVocabPackToIdb(
  packId: string,
  vocabMap: Record<string, unknown>
): Promise<void> {
  if (!packId) return;
  await runTx(STORE_META, 'readwrite', (store) =>
    store.put({
      key: `kanji_vocab_pack_${packId}`,
      value: vocabMap,
      savedAt: Date.now(),
    })
  );
}

export async function getKanjiVocabPackFromIdb<T = Record<string, unknown>>(
  packId: string
): Promise<T | null> {
  if (!packId) return null;
  const rec = await runTx<{ key: string; value?: T }>(
    STORE_META,
    'readonly',
    (store) => store.get(`kanji_vocab_pack_${packId}`)
  );
  return rec?.value ?? null;
}
