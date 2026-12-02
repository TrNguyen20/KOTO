export const runtime = 'edge';

import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { checkTtsRateLimit, verifyFirebaseBearerToken } from '@/lib/sensei-auth';

const TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const ALLOWED_VOICES = new Set(['Kore', 'Aoede', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const MAX_TEXT_LENGTH = 1500;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      apiVersion: 'v1beta',
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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

  // RIFF chunk descriptor
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"

  // fmt sub-chunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data sub-chunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, dataSize, true);

  const wavBytes = new Uint8Array(wavBuffer);
  wavBytes.set(pcmBytes, 44);
  return wavBytes;
}

export async function POST(req: NextRequest) {
  try {
    const caller = await verifyFirebaseBearerToken(req.headers.get('Authorization'));
    if (!caller) {
      return NextResponse.json(
        { error: 'Unauthorized: valid Firebase ID token required.' },
        { status: 401 }
      );
    }

    const rateDecision = checkTtsRateLimit(caller.uid);
    if (!rateDecision.allowed) {
      return NextResponse.json(
        {
          error: `TTS rate limit reached (${rateDecision.retryAfterSec}s).`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateDecision.retryAfterSec),
            'X-RateLimit-Remaining-Minute': String(rateDecision.remainingMinute),
            'X-RateLimit-Remaining-Day': String(rateDecision.remainingDay),
          },
        }
      );
    }

    const ai = getAiClient();
    if (!ai) {
      return NextResponse.json(
        {
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        },
        { status: 503 }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      text?: unknown;
      voice?: unknown;
    } | null;

    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!rawText || rawText.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: `Text must be between 1 and ${MAX_TEXT_LENGTH} characters.` },
        { status: 400 }
      );
    }

    const requestedVoice = typeof body?.voice === 'string' ? body.voice.trim() : 'Kore';
    const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: [{ role: 'user', parts: [{ text: rawText }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((p) => Boolean(p.inlineData?.data));
    const base64Audio = audioPart?.inlineData?.data;
    const rawMimeType = (audioPart?.inlineData?.mimeType || 'audio/pcm').toLowerCase();

    if (!base64Audio) {
      return NextResponse.json(
        { error: 'Gemini TTS returned no audio data.' },
        { status: 502 }
      );
    }

    const rawBytes = base64ToUint8Array(base64Audio);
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

    return new NextResponse(outputBytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': outputMimeType,
        'Content-Length': String(outputBytes.byteLength),
        'Cache-Control': 'private, max-age=86400',
      },
    });
  } catch (error) {
    console.error('Gemini TTS route error:', error);
    const message =
      error instanceof Error ? error.message : 'Unexpected server error generating TTS audio.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
