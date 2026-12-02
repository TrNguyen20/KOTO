'use client';

import { auth } from '@/lib/firebase';

const DB_NAME = 'koto_audio_vault_v1';
const DB_VERSION = 1;
const STORE_CLIPS = 'clips';

const MAX_MEMORY_ENTRIES = 64;
const MAX_IDB_BYTES = 180 * 1024 * 1024; // 180 MB cap
const MAX_IDB_ENTRIES = 3500;

export type TtsVoiceName = 'Kore' | 'Aoede' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface AudioClipData {
  data: ArrayBuffer;
  mimeType: string;
}

interface StoredAudioClip {
  key: string;
  data: ArrayBuffer;
  mimeType: string;
  byteLength: number;
  createdAt: number;
  lastAccessedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryCache = new Map<string, AudioClipData>();
const inFlightCache = new Map<string, Promise<AudioClipData | null>>();
let pruneScheduled = false;

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CLIPS)) {
          const store = db.createObjectStore(STORE_CLIPS, { keyPath: 'key' });
          store.createIndex('by_accessed', 'lastAccessedAt', { unique: false });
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

function setMemoryClip(key: string, clip: AudioClipData): void {
  if (memoryCache.has(key)) {
    memoryCache.delete(key);
  } else if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, clip);
}

function getMemoryClip(key: string): AudioClipData | null {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  memoryCache.delete(key);
  memoryCache.set(key, hit);
  return hit;
}

async function getIdbClip(key: string): Promise<AudioClipData | null> {
  const db = await openAudioDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CLIPS, 'readonly');
      const store = tx.objectStore(STORE_CLIPS);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as StoredAudioClip | undefined;
        if (!record || !(record.data instanceof ArrayBuffer) || record.data.byteLength === 0) {
          resolve(null);
          return;
        }
        // Touch access timestamp asynchronously
        try {
          const writeTx = db.transaction(STORE_CLIPS, 'readwrite');
          writeTx.objectStore(STORE_CLIPS).put({
            ...record,
            lastAccessedAt: Date.now(),
          });
        } catch {
          // Ignore touch error
        }
        resolve({
          data: record.data,
          mimeType: record.mimeType || 'audio/wav',
        });
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function pruneIdbIfNeeded(): Promise<void> {
  if (pruneScheduled) return;
  pruneScheduled = true;

  try {
    const db = await openAudioDb();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_CLIPS, 'readwrite');
        const store = tx.objectStore(STORE_CLIPS);
        const index = store.index('by_accessed');
        const entries: { key: string; byteLength: number }[] = [];
        let totalBytes = 0;

        const cursorReq = index.openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (cursor) {
            const val = cursor.value as StoredAudioClip;
            const len = val.byteLength || (val.data?.byteLength ?? 0);
            totalBytes += len;
            entries.push({ key: val.key, byteLength: len });
            cursor.continue();
            return;
          }

          let idx = 0;
          while (
            idx < entries.length &&
            (totalBytes > MAX_IDB_BYTES || entries.length - idx > MAX_IDB_ENTRIES)
          ) {
            store.delete(entries[idx].key);
            totalBytes -= entries[idx].byteLength;
            idx += 1;
          }
          resolve();
        };
        cursorReq.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  } finally {
    pruneScheduled = false;
  }
}

async function setIdbClip(key: string, clip: AudioClipData): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;

  const now = Date.now();
  const record: StoredAudioClip = {
    key,
    data: clip.data,
    mimeType: clip.mimeType,
    byteLength: clip.data.byteLength,
    createdAt: now,
    lastAccessedAt: now,
  };

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_CLIPS, 'readwrite');
      tx.objectStore(STORE_CLIPS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  void pruneIdbIfNeeded();
}

function fnv1aFallback(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

async function computeCacheKey(voice: TtsVoiceName, cleanText: string): Promise<string> {
  const raw = `${voice}:${cleanText}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 20);
      return `tts:v1:${voice}:${hex}`;
    } catch {
      // Fallback below
    }
  }
  return `tts:v1:${voice}:${fnv1aFallback(raw)}_${cleanText.length}`;
}

async function fetchExplicitAudioUrl(url: string): Promise<AudioClipData | null> {
  const key = `url:${url}`;
  const memHit = getMemoryClip(key);
  if (memHit) return memHit;

  const idbHit = await getIdbClip(key);
  if (idbHit) {
    setMemoryClip(key, idbHit);
    return idbHit;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.arrayBuffer();
    if (!data || data.byteLength === 0) return null;
    const mimeType = res.headers.get('content-type') || 'audio/mpeg';
    const clip = { data, mimeType };
    setMemoryClip(key, clip);
    void setIdbClip(key, clip);
    return clip;
  } catch {
    return null;
  }
}

async function fetchFromTtsApi(
  cleanText: string,
  voice: TtsVoiceName,
  style?: string
): Promise<AudioClipData | null> {
  const user = auth.currentUser;
  if (!user) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const sendRequest = async (forceRefresh: boolean) => {
    const token = await user.getIdToken(forceRefresh);
    return fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        text: cleanText,
        voice,
        ...(style ? { style } : {}),
      }),
    });
  };

  try {
    let res = await sendRequest(false);
    if (res.status === 401) {
      res = await sendRequest(true);
    }
    if (!res.ok) return null;

    const data = await res.arrayBuffer();
    if (!data || data.byteLength < 64) return null;
    const mimeType = res.headers.get('content-type') || 'audio/wav';
    return { data, mimeType };
  } catch {
    return null;
  }
}

export async function resolveJapaneseAudio(options: {
  text: string;
  voice?: TtsVoiceName;
  explicitUrl?: string;
  style?: string;
}): Promise<AudioClipData | null> {
  const cleanText = options.text.trim();
  const voice: TtsVoiceName = options.voice ?? 'Kore';

  if (options.explicitUrl) {
    const explicitClip = await fetchExplicitAudioUrl(options.explicitUrl);
    if (explicitClip) return explicitClip;
  }

  if (!cleanText || cleanText.length > 1500) {
    return null;
  }

  const cacheKey = await computeCacheKey(voice, cleanText);

  const memHit = getMemoryClip(cacheKey);
  if (memHit) return memHit;

  const existingInFlight = inFlightCache.get(cacheKey);
  if (existingInFlight) return existingInFlight;

  const task = (async (): Promise<AudioClipData | null> => {
    const idbHit = await getIdbClip(cacheKey);
    if (idbHit) {
      setMemoryClip(cacheKey, idbHit);
      return idbHit;
    }

    const fetched = await fetchFromTtsApi(cleanText, voice, options.style);
    if (!fetched) return null;

    setMemoryClip(cacheKey, fetched);
    void setIdbClip(cacheKey, fetched);
    return fetched;
  })();

  inFlightCache.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightCache.delete(cacheKey);
  }
}

export function prefetchJapaneseAudio(
  text: string,
  voice: TtsVoiceName = 'Kore'
): void {
  const cleanText = text.trim();
  if (!cleanText || cleanText.length > 1500) return;
  void resolveJapaneseAudio({ text: cleanText, voice }).catch(() => null);
}
