'use client';

import {
  createBrowserGeminiClient,
  FALLBACK_TTS_MODEL,
  getStoredGeminiKey,
  isGeminiModelNotFoundError,
  PRIMARY_TTS_MODEL,
} from '@/lib/gemini-key';

import { TtsVoiceName } from '@/lib/koto-db-types';
import { MinnaLessonPack } from '@/lib/minna-types';

export type { TtsVoiceName };

const DB_NAME = 'koto_audio_vault_v1';
const DB_VERSION = 1;
const STORE_CLIPS = 'clips';

const MAX_MEMORY_ENTRIES = 64;
const MAX_IDB_BYTES = 180 * 1024 * 1024; // 180 MB cap
const MAX_IDB_ENTRIES = 3500;

export interface AudioClipData {
  data: ArrayBuffer;
  mimeType: string;
}

export interface AudioVaultStats {
  clipCount: number;
  totalBytes: number;
  maxBytes: number;
  geminiCachedCount: number;
  urlCachedCount: number;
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

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function hasRiffHeader(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x41 && // A
    bytes[10] === 0x56 && // V
    bytes[11] === 0x45 // E
  );
}

function parseSampleRateFromMime(mimeType: string): number {
  const match = mimeType.match(/rate=(\d+)/i);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) {
      return parsed;
    }
  }
  return 24000;
}

function wrapPcm16MonoAsWav(pcmBytes: Uint8Array, sampleRate = 24000): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.byteLength;

  const wavBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(wavBuffer);

  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"

  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, dataSize, true);

  const wavBytes = new Uint8Array(wavBuffer);
  wavBytes.set(pcmBytes, 44);
  return wavBytes;
}

async function fetchFromBrowserGeminiTts(
  cleanText: string,
  voice: TtsVoiceName,
  style?: string
): Promise<AudioClipData | null> {
  const apiKey = getStoredGeminiKey();
  if (!apiKey) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const ttsAi = await createBrowserGeminiClient(apiKey, 'v1beta');

  const callModel = async (model: string, includeSpeechMetadata: boolean) => {
    return ttsAi.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            includeSpeechMetadata && style
              ? { text: cleanText, speechMetadata: { style } }
              : { text: cleanText },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    });
  };

  try {
    let response;
    try {
      response = await callModel(PRIMARY_TTS_MODEL, true);
    } catch (err) {
      if (isGeminiModelNotFoundError(err)) {
        response = await callModel(FALLBACK_TTS_MODEL, false);
      } else {
        throw err;
      }
    }

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((p) => Boolean(p.inlineData?.data));
    const base64Audio = audioPart?.inlineData?.data;
    const rawMimeType = (audioPart?.inlineData?.mimeType || 'audio/pcm').toLowerCase();

    if (!base64Audio) return null;

    const rawBytes = base64ToUint8Array(base64Audio);
    if (rawBytes.byteLength < 64) return null;

    const isAlreadyEncoded =
      hasRiffHeader(rawBytes) ||
      rawMimeType.includes('mpeg') ||
      rawMimeType.includes('mp3') ||
      rawMimeType.includes('ogg') ||
      rawMimeType.includes('webm');

    const outputBytes = isAlreadyEncoded
      ? rawBytes
      : wrapPcm16MonoAsWav(rawBytes, parseSampleRateFromMime(rawMimeType));
    const outputMimeType = isAlreadyEncoded ? rawMimeType : 'audio/wav';

    const copyBuf = new ArrayBuffer(outputBytes.byteLength);
    new Uint8Array(copyBuf).set(outputBytes);

    return {
      data: copyBuf,
      mimeType: outputMimeType,
    };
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

  // Hybrid strategy: if user has not activated a personal Gemini API key,
  // check IndexedDB/memory cache first (in case clips were cached earlier),
  // otherwise skip Gemini TTS and let Web Speech API speak immediately.
  const hasGeminiKey = Boolean(getStoredGeminiKey());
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

    if (!hasGeminiKey) {
      return null;
    }

    const fetched = await fetchFromBrowserGeminiTts(cleanText, voice, options.style);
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
  if (!getStoredGeminiKey()) return;
  const cleanText = text.trim();
  if (!cleanText || cleanText.length > 1500) return;
  void resolveJapaneseAudio({ text: cleanText, voice }).catch(() => null);
}

export async function getAudioVaultStats(): Promise<AudioVaultStats> {
  const db = await openAudioDb();
  if (!db) {
    return {
      clipCount: memoryCache.size,
      totalBytes: 0,
      maxBytes: MAX_IDB_BYTES,
      geminiCachedCount: 0,
      urlCachedCount: 0,
    };
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CLIPS, 'readonly');
      const store = tx.objectStore(STORE_CLIPS);
      let clipCount = 0;
      let totalBytes = 0;
      let geminiCachedCount = 0;
      let urlCachedCount = 0;

      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          const val = cursor.value as StoredAudioClip;
          clipCount += 1;
          totalBytes += val.byteLength || val.data?.byteLength || 0;
          if (val.key.startsWith('tts:')) geminiCachedCount += 1;
          else if (val.key.startsWith('url:')) urlCachedCount += 1;
          cursor.continue();
          return;
        }
        resolve({
          clipCount,
          totalBytes,
          maxBytes: MAX_IDB_BYTES,
          geminiCachedCount,
          urlCachedCount,
        });
      };
      req.onerror = () =>
        resolve({
          clipCount: 0,
          totalBytes: 0,
          maxBytes: MAX_IDB_BYTES,
          geminiCachedCount: 0,
          urlCachedCount: 0,
        });
    } catch {
      resolve({
        clipCount: 0,
        totalBytes: 0,
        maxBytes: MAX_IDB_BYTES,
        geminiCachedCount: 0,
        urlCachedCount: 0,
      });
    }
  });
}

export async function clearAudioVault(): Promise<void> {
  memoryCache.clear();
  const db = await openAudioDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_CLIPS, 'readwrite');
      tx.objectStore(STORE_CLIPS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export interface LessonAudioPhrase {
  text: string;
  explicitUrl?: string;
}

export function extractLessonAudioPhrases(pack: MinnaLessonPack): LessonAudioPhrase[] {
  const seen = new Set<string>();
  const phrases: LessonAudioPhrase[] = [];

  const pushPhrase = (raw: string | undefined, explicitUrl?: string) => {
    const text = (raw || '').trim();
    if (!text || text.length > 1200 || seen.has(text)) return;
    seen.add(text);
    phrases.push({ text, explicitUrl });
  };

  for (const v of pack.vocabulary ?? []) {
    pushPhrase(v.word || v.reading, v.audioUrl);
  }
  for (const g of pack.grammar ?? []) {
    for (const ex of g.examples ?? []) {
      pushPhrase(ex.jp);
    }
  }
  for (const l of pack.listening ?? []) {
    pushPhrase(l.plain, l.audioUrl);
  }
  for (const s of pack.speaking ?? []) {
    pushPhrase(s.jp);
  }

  return phrases;
}

export async function isClipCachedInVault(
  text: string,
  voice: TtsVoiceName = 'Kore',
  explicitUrl?: string
): Promise<boolean> {
  if (explicitUrl) {
    const key = `url:${explicitUrl}`;
    if (getMemoryClip(key) || (await getIdbClip(key))) return true;
  }
  const cleanText = text.trim();
  if (!cleanText) return false;
  const cacheKey = await computeCacheKey(voice, cleanText);
  if (getMemoryClip(cacheKey)) return true;
  const hit = await getIdbClip(cacheKey);
  return Boolean(hit);
}

export async function countLessonCachedAudioClips(
  pack: MinnaLessonPack,
  voice: TtsVoiceName = 'Kore'
): Promise<{ cached: number; total: number }> {
  const phrases = extractLessonAudioPhrases(pack);
  let cached = 0;
  for (const p of phrases) {
    if (await isClipCachedInVault(p.text, voice, p.explicitUrl)) {
      cached += 1;
    }
  }
  return { cached, total: phrases.length };
}

export async function prewarmLessonAudio(
  pack: MinnaLessonPack,
  voice: TtsVoiceName = 'Kore',
  options?: {
    onProgress?: (done: number, total: number, cachedCount: number) => void;
    signal?: AbortSignal;
  }
): Promise<{
  total: number;
  cachedCount: number;
  newlyFetched: number;
  usedWebSpeechOffline: boolean;
}> {
  const phrases = extractLessonAudioPhrases(pack);
  const total = phrases.length;
  const hasGeminiKey = Boolean(getStoredGeminiKey());
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  let done = 0;
  let cachedCount = 0;
  let newlyFetched = 0;

  if (!hasGeminiKey || !isOnline) {
    // Check already vaulted clips + explicit URLs when possible
    for (const phrase of phrases) {
      if (options?.signal?.aborted) break;
      const already = await isClipCachedInVault(phrase.text, voice, phrase.explicitUrl);
      if (already) {
        cachedCount += 1;
      } else if (phrase.explicitUrl && isOnline) {
        const clip = await fetchExplicitAudioUrl(phrase.explicitUrl);
        if (clip) {
          cachedCount += 1;
          newlyFetched += 1;
        }
      }
      done += 1;
      options?.onProgress?.(done, total, cachedCount);
    }
    return {
      total,
      cachedCount,
      newlyFetched,
      usedWebSpeechOffline: !hasGeminiKey,
    };
  }

  let cursor = 0;
  const concurrency = 2;

  const worker = async () => {
    while (cursor < phrases.length) {
      if (options?.signal?.aborted) return;
      const item = phrases[cursor];
      cursor += 1;
      if (!item) continue;

      const hadBefore = await isClipCachedInVault(item.text, voice, item.explicitUrl);
      if (hadBefore) {
        cachedCount += 1;
      } else {
        const clip = await resolveJapaneseAudio({
          text: item.text,
          voice,
          explicitUrl: item.explicitUrl,
        });
        if (clip) {
          cachedCount += 1;
          newlyFetched += 1;
        }
      }
      done += 1;
      options?.onProgress?.(done, total, cachedCount);
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, total) }, () => worker()));

  return {
    total,
    cachedCount,
    newlyFetched,
    usedWebSpeechOffline: false,
  };
}

