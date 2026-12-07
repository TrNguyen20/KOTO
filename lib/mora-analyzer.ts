'use client';

export interface MoraAcousticAnalysis {
  moraCount: number;
  moraUnits: string[];
  expectedDurationSec: number;
  measuredDurationSec: number;
  voicedDurationSec: number;
  measuredMorasPerSec: number;
  targetMorasPerSec: number;
  pacingRatio: number; // 1.0 = exact target cadence
  pacingVerdict: 'steady' | 'too-fast' | 'too-slow' | 'clipped';
  moraRhythmScore: number; // 0-100
  energyEnvelope: number[]; // 16 normalized 0..100 amplitude bars across voiced window
}

const SMALL_YOOON = new Set([
  'ゃ',
  'ゅ',
  'ょ',
  'ぁ',
  'ぃ',
  'ぅ',
  'ぇ',
  'ぉ',
  'ゎ',
  'ャ',
  'ュ',
  'ョ',
  'ァ',
  'ィ',
  'ゥ',
  'ェ',
  'ォ',
  'ヮ',
]);

const PUNCTUATION_RE = /[。、！？「」『』（）()・\s—\-:：,.~〜A-Za-z0-9]/g;

export function splitKanaToMoras(kanaText: string): string[] {
  const cleaned = kanaText.replace(PUNCTUATION_RE, '');
  const moras: string[] = [];
  for (const ch of cleaned) {
    if (SMALL_YOOON.has(ch) && moras.length > 0) {
      moras[moras.length - 1] = `${moras[moras.length - 1]}${ch}`;
    } else {
      moras.push(ch);
    }
  }
  return moras;
}

/**
 * Extracts target Japanese mora units from explicit pitchMoras arrays or raw script.
 * Handles Kanji-mixed Japanese gracefully by estimating average mora yield per kanji
 * when explicit reading moras are absent.
 */
export function extractJapaneseMoraUnits(
  japanese: string,
  pitchMoras?: string[]
): { moraUnits: string[]; estimatedTotalMoras: number } {
  if (pitchMoras && pitchMoras.length > 0) {
    const units: string[] = [];
    for (const chunk of pitchMoras) {
      const parts = chunk
        .split(/[・\s/|]+/)
        .map((p) => p.replace(PUNCTUATION_RE, '').trim())
        .filter(Boolean);
      for (const p of parts) {
        const subMoras = splitKanaToMoras(p);
        units.push(...(subMoras.length > 0 ? subMoras : [p]));
      }
    }
    if (units.length > 0) {
      return { moraUnits: units, estimatedTotalMoras: units.length };
    }
  }

  const stripped = japanese.replace(PUNCTUATION_RE, '');
  const units: string[] = [];
  let estimatedTotalMoras = 0;

  for (const ch of stripped) {
    const isKana = /[\u3040-\u309f\u30a0-\u30ffー]/.test(ch);
    if (isKana) {
      if (SMALL_YOOON.has(ch) && units.length > 0) {
        units[units.length - 1] = `${units[units.length - 1]}${ch}`;
      } else {
        units.push(ch);
        estimatedTotalMoras += 1;
      }
    } else {
      // CJK Kanji typically represents ~2.0 Japanese moras on average
      units.push(ch);
      estimatedTotalMoras += 2;
    }
  }

  return {
    moraUnits: units,
    estimatedTotalMoras: Math.max(1, estimatedTotalMoras),
  };
}

/**
 * Computes local acoustic mora pacing & 16-bin voiced speech energy envelope
 * directly from a recorded MediaRecorder Blob via Web Audio API (100% offline).
 */
export async function analyzeRecordedAudioMoraPacing(
  blob: Blob,
  options: {
    targetJapanese: string;
    pitchMoras?: string[];
    speechRate?: number;
  }
): Promise<MoraAcousticAnalysis | null> {
  if (typeof window === 'undefined' || !blob || blob.size < 256) {
    return null;
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const { moraUnits, estimatedTotalMoras } = extractJapaneseMoraUnits(
    options.targetJapanese,
    options.pitchMoras
  );

  const rate = Math.max(0.6, Math.min(1.5, options.speechRate ?? 1.0));
  // Standard pedagogical Japanese speech rate ~6.0 moras/sec at 1.0x
  const targetMorasPerSec = Number((6.0 * rate).toFixed(2));
  const expectedDurationSec = Number(
    Math.max(0.5, estimatedTotalMoras / targetMorasPerSec).toFixed(2)
  );

  let ctx: AudioContext | null = null;
  try {
    ctx = new AudioCtx();
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate || 48000;
    const totalDurationSec = Number(audioBuffer.duration.toFixed(2));

    if (!channelData || channelData.length === 0 || totalDurationSec <= 0.05) {
      return null;
    }

    // Analyze 25ms RMS windows to detect voiced start/end and energy contour
    const windowSize = Math.max(256, Math.floor(sampleRate * 0.025));
    const windowRms: number[] = [];
    let peakRms = 0;

    for (let i = 0; i < channelData.length; i += windowSize) {
      const end = Math.min(channelData.length, i + windowSize);
      let sumSq = 0;
      for (let j = i; j < end; j += 1) {
        const s = channelData[j];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / Math.max(1, end - i));
      if (rms > peakRms) peakRms = rms;
      windowRms.push(rms);
    }

    const noiseThreshold = Math.max(0.012, peakRms * 0.12);
    let firstVoicedIdx = windowRms.findIndex((r) => r >= noiseThreshold);
    let lastVoicedIdx = -1;
    for (let i = windowRms.length - 1; i >= 0; i -= 1) {
      if (windowRms[i] >= noiseThreshold) {
        lastVoicedIdx = i;
        break;
      }
    }

    if (firstVoicedIdx < 0 || lastVoicedIdx < firstVoicedIdx) {
      firstVoicedIdx = 0;
      lastVoicedIdx = Math.max(0, windowRms.length - 1);
    }

    const windowSec = windowSize / sampleRate;
    const rawVoicedDuration = Math.max(
      0.2,
      (lastVoicedIdx - firstVoicedIdx + 1) * windowSec
    );
    const voicedDurationSec = Number(rawVoicedDuration.toFixed(2));
    const measuredMorasPerSec = Number(
      (estimatedTotalMoras / Math.max(0.25, voicedDurationSec)).toFixed(2)
    );
    const pacingRatio = Number(
      (voicedDurationSec / Math.max(0.3, expectedDurationSec)).toFixed(2)
    );

    let pacingVerdict: MoraAcousticAnalysis['pacingVerdict'] = 'steady';
    if (voicedDurationSec < expectedDurationSec * 0.55 || peakRms < 0.015) {
      pacingVerdict = 'clipped';
    } else if (pacingRatio < 0.78) {
      pacingVerdict = 'too-fast';
    } else if (pacingRatio > 1.32) {
      pacingVerdict = 'too-slow';
    }

    // Smooth calibration: ratio 1.0 => 98, +-25% => ~78, >50% off => lower
    const ratioDelta = Math.abs(1 - pacingRatio);
    const moraRhythmScore =
      peakRms < 0.012
        ? 30
        : Math.max(25, Math.min(98, Math.round(98 - ratioDelta * 70)));

    // Build 16-bin normalized amplitude envelope over the voiced region
    const voicedSlice = windowRms.slice(firstVoicedIdx, lastVoicedIdx + 1);
    const bins = 16;
    const energyEnvelope: number[] = [];
    const safePeak = Math.max(0.02, peakRms);

    for (let b = 0; b < bins; b += 1) {
      const start = Math.floor((b * voicedSlice.length) / bins);
      const end = Math.max(
        start + 1,
        Math.floor(((b + 1) * voicedSlice.length) / bins)
      );
      let sum = 0;
      let count = 0;
      for (let idx = start; idx < Math.min(end, voicedSlice.length); idx += 1) {
        sum += voicedSlice[idx];
        count += 1;
      }
      const avg = count > 0 ? sum / count : 0;
      energyEnvelope.push(Math.max(10, Math.min(100, Math.round((avg / safePeak) * 100))));
    }

    return {
      moraCount: estimatedTotalMoras,
      moraUnits: moraUnits.slice(0, 32),
      expectedDurationSec,
      measuredDurationSec: totalDurationSec,
      voicedDurationSec,
      measuredMorasPerSec,
      targetMorasPerSec,
      pacingRatio,
      pacingVerdict,
      moraRhythmScore,
      energyEnvelope,
    };
  } catch {
    return null;
  } finally {
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
  }
}
