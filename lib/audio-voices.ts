'use client';

import { TtsVoiceName } from '@/lib/koto-db-types';

const WEB_SPEECH_VOICE_STORAGE_KEY = 'koto_webspeech_voice_v1';

export interface VoicePersonaMeta {
  id: TtsVoiceName;
  labelVi: string;
  labelEn: string;
  descVi: string;
  descEn: string;
  contrastPair: TtsVoiceName;
  defaultPitch: number;
}

export const KOTO_VOICE_PERSONAS: VoicePersonaMeta[] = [
  {
    id: 'Kore',
    labelVi: 'Kore · Nữ Tokyo chuẩn',
    labelEn: 'Kore · Tokyo Standard (F)',
    descVi: 'Rõ âm vị chuẩn NHK, phù hợp N5–N1',
    descEn: 'Crisp NHK-style clarity for all levels',
    contrastPair: 'Puck',
    defaultPitch: 1.04,
  },
  {
    id: 'Puck',
    labelVi: 'Puck · Nam tự nhiên',
    labelEn: 'Puck · Natural Male (M)',
    descVi: 'Trầm ấm, rõ trợ từ trong hội thoại',
    descEn: 'Warm conversational male cadence',
    contrastPair: 'Kore',
    defaultPitch: 0.92,
  },
  {
    id: 'Aoede',
    labelVi: 'Aoede · Nữ truyền cảm',
    labelEn: 'Aoede · Expressive (F)',
    descVi: 'Ngữ điệu mềm mại cho Kaiwa & Đọc hiểu',
    descEn: 'Gentle expressive cadence for reading',
    contrastPair: 'Charon',
    defaultPitch: 1.06,
  },
  {
    id: 'Charon',
    labelVi: 'Charon · Nam điềm đạm',
    labelEn: 'Charon · Calm Narrator (M)',
    descVi: 'Nhịp đọc chậm rãi cho bài nghe dài',
    descEn: 'Steady measured tone for longer passages',
    contrastPair: 'Aoede',
    defaultPitch: 0.9,
  },
];

export interface JapaneseBrowserVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  score: number;
}

export function getVoicePersonaMeta(voice: TtsVoiceName): VoicePersonaMeta {
  return KOTO_VOICE_PERSONAS.find((v) => v.id === voice) ?? KOTO_VOICE_PERSONAS[0];
}

function scoreJapaneseVoice(v: SpeechSynthesisVoice): number {
  const name = (v.name || '').toLowerCase();
  const lang = (v.lang || '').toLowerCase();
  if (!lang.startsWith('ja')) return -1;

  let score = 10;
  if (lang === 'ja-jp' || lang === 'ja_jp') score += 10;
  if (v.localService) score += 8;
  if (/google\s*日本語|nanami|keita|kyoko|otoya|haruka|ayumi|ichiro|sayaka|o-ren/i.test(name)) {
    score += 30;
  }
  if (/natural|neural|enhanced|premium|siri/i.test(name)) {
    score += 18;
  }
  return score;
}

export function rankJapaneseBrowserVoices(): JapaneseBrowserVoiceOption[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    const raw = window.speechSynthesis.getVoices();
    return raw
      .map((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        score: scoreJapaneseVoice(v),
      }))
      .filter((v) => v.score > 0)
      .sort((a, b) => b.score - a.score);
  } catch {
    return [];
  }
}

export function waitForJapaneseVoices(timeoutMs = 1200): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }

  const immediate = window.speechSynthesis.getVoices().filter((v) =>
    v.lang.toLowerCase().startsWith('ja')
  );
  if (immediate.length > 0) {
    return Promise.resolve(immediate);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      const list = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith('ja'));
      resolve(list);
    };

    const onVoicesChanged = () => {
      const list = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith('ja'));
      if (list.length > 0) {
        finish();
      }
    };

    window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    setTimeout(finish, timeoutMs);
  });
}

export function pickBestJapaneseVoiceForTurn(
  role: 'A' | 'B',
  totalTurns: number,
  preferredVoice: TtsVoiceName,
  preferredUri?: string | null
): { voice: SpeechSynthesisVoice | null; pitch: number } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, pitch: 1.0 };
  }

  const allJa = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('ja'))
    .sort((a, b) => scoreJapaneseVoice(b) - scoreJapaneseVoice(a));

  const persona = getVoicePersonaMeta(preferredVoice);
  const explicit = preferredUri
    ? allJa.find((v) => v.voiceURI === preferredUri) ?? null
    : null;

  const primaryVoice = explicit ?? allJa[0] ?? null;
  const secondaryVoice =
    allJa.find((v) => v.voiceURI !== primaryVoice?.voiceURI) ?? primaryVoice;

  if (totalTurns <= 1) {
    return {
      voice: primaryVoice,
      pitch: persona.defaultPitch,
    };
  }

  if (role === 'B') {
    return {
      voice: primaryVoice,
      pitch: Math.max(0.85, Math.min(1.2, persona.defaultPitch + 0.08)),
    };
  }

  return {
    voice: secondaryVoice,
    pitch: Math.max(0.82, Math.min(1.12, persona.defaultPitch - 0.1)),
  };
}

export function getStoredWebSpeechVoiceUri(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(WEB_SPEECH_VOICE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredWebSpeechVoiceUri(uri: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!uri) {
      window.localStorage.removeItem(WEB_SPEECH_VOICE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(WEB_SPEECH_VOICE_STORAGE_KEY, uri);
    }
  } catch {
    // Ignore storage errors
  }
}
