export const runtime = 'edge';

import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { checkTtsRateLimit, verifyFirebaseBearerToken } from '@/lib/sensei-auth';

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const MAX_TEXT_LENGTH = 1500;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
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
      style?: unknown;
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

    const rawStyle = typeof body?.style === 'string' ? body.style.trim() : '';
    const style =
      rawStyle && rawStyle.length <= 160
        ? rawStyle
        : 'Clear, natural Tokyo standard Japanese pronunciation with accurate pitch accent';

    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: rawText,
              speechMetadata: {
                style,
              },
            },
          ],
        },
      ],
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
    const mimeType = audioPart?.inlineData?.mimeType || 'audio/wav';

    if (!base64Audio) {
      return NextResponse.json(
        { error: 'Gemini TTS returned no audio data.' },
        { status: 502 }
      );
    }

    const audioBytes = base64ToUint8Array(base64Audio);

    return new NextResponse(audioBytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(audioBytes.byteLength),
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
