'use client';

import type { GoogleGenAI } from '@google/genai';
import { UiLocale } from '@/lib/koto-i18n';

export const GEMINI_KEY_STORAGE = 'koto_gemini_api_key_v1';
export const GEMINI_META_STORAGE = 'koto_gemini_api_meta_v1';

export const PRIMARY_TEXT_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_TEXT_MODEL = 'gemini-2.5-flash';

export const PRIMARY_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
export const FALLBACK_TTS_MODEL = 'gemini-2.5-flash-preview-tts';

export interface StoredGeminiMeta {
  validatedAt: number;
  modelUsed?: string;
}

export type GeminiKeyStatus = 'unconfigured' | 'validating' | 'active' | 'invalid';

const geminiKeyListeners = new Set<() => void>();

function notifyGeminiKeyListeners(): void {
  for (const listener of geminiKeyListeners) {
    listener();
  }
}

export function subscribeGeminiKey(callback: () => void): () => void {
  geminiKeyListeners.add(callback);
  if (typeof window === 'undefined') {
    return () => {
      geminiKeyListeners.delete(callback);
    };
  }
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === GEMINI_KEY_STORAGE || e.key === GEMINI_META_STORAGE) {
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    geminiKeyListeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

export function getStoredGeminiKey(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GEMINI_KEY_STORAGE);
    const trimmed = raw?.trim() ?? '';
    return trimmed.length >= 16 ? trimmed : null;
  } catch {
    return null;
  }
}

export function getStoredGeminiMetaRaw(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(GEMINI_META_STORAGE);
  } catch {
    return null;
  }
}

export function parseStoredGeminiMeta(raw: string | null): StoredGeminiMeta | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredGeminiMeta>;
    if (typeof parsed.validatedAt === 'number') {
      return {
        validatedAt: parsed.validatedAt,
        modelUsed: typeof parsed.modelUsed === 'string' ? parsed.modelUsed : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getStoredGeminiMeta(): StoredGeminiMeta | null {
  return parseStoredGeminiMeta(getStoredGeminiMetaRaw());
}

export function saveValidatedGeminiKey(key: string, modelUsed?: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = key.trim();
  try {
    window.localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    window.localStorage.setItem(
      GEMINI_META_STORAGE,
      JSON.stringify({
        validatedAt: Date.now(),
        ...(modelUsed ? { modelUsed } : {}),
      } satisfies StoredGeminiMeta)
    );
    notifyGeminiKeyListeners();
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredGeminiKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    window.localStorage.removeItem(GEMINI_META_STORAGE);
    notifyGeminiKeyListeners();
  } catch {
    // Ignore storage errors
  }
}

export function maskGeminiKey(key: string | null | undefined): string {
  const clean = key?.trim() ?? '';
  if (!clean) return '';
  if (clean.length <= 10) return '••••••••';
  return `${clean.slice(0, 6)}••••••${clean.slice(-4)}`;
}

export async function createBrowserGeminiClient(
  apiKey: string,
  apiVersion?: 'v1' | 'v1beta'
): Promise<GoogleGenAI> {
  const { GoogleGenAI: GoogleGenAICtor } = await import('@google/genai');
  if (apiVersion) {
    return new GoogleGenAICtor({
      apiKey: apiKey.trim(),
      apiVersion,
      httpOptions: { apiVersion },
    });
  }
  return new GoogleGenAICtor({
    apiKey: apiKey.trim(),
  });
}

export function isGeminiModelNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('not found') ||
    lower.includes('404') ||
    lower.includes('is not supported for generatecontent') ||
    lower.includes('unknown model')
  );
}

export function classifyGeminiError(
  err: unknown,
  uiLocale: UiLocale = 'vi'
): {
  code: 'invalid_key' | 'quota' | 'network' | 'model_not_found' | 'unknown';
  status: number;
  message: string;
} {
  const rawMsg = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMsg.toLowerCase();
  const isVi = uiLocale === 'vi';

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return {
      code: 'invalid_key',
      status: 401,
      message: isVi
        ? 'Gemini API Key không hợp lệ hoặc đã bị thu hồi. Vui lòng kiểm tra lại key cá nhân của bạn.'
        : 'Your Gemini API key is invalid or revoked. Please check and update your personal key.',
    };
  }

  if (
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('429')
  ) {
    return {
      code: 'quota',
      status: 429,
      message: isVi
        ? 'Gemini API Key của bạn tạm thời chạm giới hạn lượt gọi miễn phí (429). Vui lòng đợi vài giây rồi thử lại.'
        : 'Your Gemini API key temporarily reached its free-tier rate/quota limit (429). Please retry shortly.',
    };
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network error') ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return {
      code: 'network',
      status: 503,
      message: isVi
        ? 'Không thể kết nối tới máy chủ Google Gemini. Vui lòng kiểm tra kết nối Internet.'
        : 'Unable to reach Google Gemini API. Please check your Internet connection.',
    };
  }

  if (isGeminiModelNotFoundError(err)) {
    return {
      code: 'model_not_found',
      status: 404,
      message: isVi
        ? 'Model Gemini được yêu cầu không khả dụng với API Key này.'
        : 'The requested Gemini model is not available for this API key.',
    };
  }

  return {
    code: 'unknown',
    status: 500,
    message:
      rawMsg ||
      (isVi
        ? 'Có lỗi khi gọi Gemini API trực tiếp từ trình duyệt.'
        : 'Unexpected error calling Gemini API from browser.'),
  };
}

export async function validateGeminiApiKey(
  rawKey: string,
  uiLocale: UiLocale = 'vi'
): Promise<{
  valid: boolean;
  normalizedKey?: string;
  modelUsed?: string;
  error?: string;
}> {
  const isVi = uiLocale === 'vi';
  const trimmed = rawKey.trim();

  if (!trimmed || trimmed.length < 20 || /\s/.test(trimmed)) {
    return {
      valid: false,
      error: isVi
        ? 'Định dạng Gemini API Key chưa đúng (không chứa khoảng trắng và tối thiểu 20 ký tự).'
        : 'Invalid Gemini API key format (no spaces, at least 20 characters).',
    };
  }

  const ai = await createBrowserGeminiClient(trimmed);
  const candidateModels = [PRIMARY_TEXT_MODEL, FALLBACK_TEXT_MODEL];
  let lastError: unknown = null;

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: 'Reply with a single word: OK',
      });
      if (typeof response.text === 'string' || response.candidates?.length) {
        return {
          valid: true,
          normalizedKey: trimmed,
          modelUsed: model,
        };
      }
      return {
        valid: true,
        normalizedKey: trimmed,
        modelUsed: model,
      };
    } catch (err) {
      lastError = err;
      if (isGeminiModelNotFoundError(err)) {
        continue;
      }
      const classified = classifyGeminiError(err, uiLocale);
      return {
        valid: false,
        error: classified.message,
      };
    }
  }

  const classified = classifyGeminiError(lastError, uiLocale);
  return {
    valid: false,
    error: classified.message,
  };
}
