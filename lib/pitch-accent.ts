export interface PitchMoraNode {
  index: number;
  mora: string;
  high: boolean;
  dropAfter: boolean;
  isParticle?: boolean;
}

export interface KaiwaTurn {
  index: number;
  speaker: string;
  role: 'A' | 'B';
  text: string;
  pitch: number;
}

const SMALL_COMBINING_KANA = new Set([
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

/**
 * Splits a Japanese kana string into phonemic moras.
 * Keeps small yoon kana (ゃ/ゅ/ょ, ャ/ュ/ョ, etc.) attached to the base kana,
 * while treating っ, ん, and ー as standalone moras.
 */
export function splitJapaneseMoras(kana: string): string[] {
  const cleaned = kana
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[\s・、。〜～「」『』]/g, '')
    .trim();

  if (!cleaned) return [];
  const chars = Array.from(cleaned);
  const moras: string[] = [];

  for (const ch of chars) {
    if (SMALL_COMBINING_KANA.has(ch) && moras.length > 0) {
      moras[moras.length - 1] += ch;
    } else {
      moras.push(ch);
    }
  }
  return moras;
}

/**
 * Parses downstep integer N from labels such as "Heiban [0]", "Atamadaka [1]", "Nakadaka [3]".
 */
export function parsePitchAccentNumber(pitchType: string): number | null {
  const match = pitchType.match(/\[(\d+)\]/);
  if (match) return Number(match[1]);
  const lower = pitchType.toLowerCase();
  if (lower.includes('heiban')) return 0;
  if (lower.includes('atamadaka')) return 1;
  if (lower.includes('nakadaka')) return 2;
  if (lower.includes('odaka')) return -1;
  return null;
}

/**
 * Parses bracketed pitchMarker (e.g., "わ[たし]", "[きょ]うし", "あ[な]た")
 * to determine per-mora H/L state when explicit numeric downstep is missing or ambiguous.
 */
function parseBracketMask(pitchMarker: string, expectedMorasCount: number): boolean[] | null {
  if (!pitchMarker || !pitchMarker.includes('[')) return null;
  const cleaned = pitchMarker.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '');
  let inHigh = false;
  const highFlags: boolean[] = [];

  const chars = Array.from(cleaned);
  for (const ch of chars) {
    if (ch === '[') {
      inHigh = true;
      continue;
    }
    if (ch === ']') {
      inHigh = false;
      continue;
    }
    if (/[\s・〜～]/.test(ch)) continue;
    if (SMALL_COMBINING_KANA.has(ch) && highFlags.length > 0) {
      highFlags[highFlags.length - 1] = highFlags[highFlags.length - 1] || inHigh;
    } else {
      highFlags.push(inHigh);
    }
  }

  if (highFlags.length === 0 || highFlags.length !== expectedMorasCount) {
    return null;
  }
  return highFlags;
}

/**
 * Builds accurate standard Tokyo Japanese pitch-accent nodes for a lexical item.
 * Always produces at least 1 node and optionally appends a trailing particle node ("が")
 * so learners can distinguish Heiban [0] from Odaka [N].
 */
export function buildVocabPitchNodes(
  reading: string,
  pitchType: string,
  pitchMarker?: string,
  includeParticle = true
): PitchMoraNode[] {
  const moras = splitJapaneseMoras(reading);
  if (moras.length === 0) return [];

  const n = moras.length;
  let accentNum = parsePitchAccentNumber(pitchType);
  if (accentNum === -1) {
    accentNum = n; // Odaka drops after the last mora
  }

  let highs: boolean[] | null = null;

  if (accentNum !== null) {
    if (accentNum === 0) {
      // Heiban: L H H ... (particle H)
      highs = moras.map((_, idx) => (n === 1 ? false : idx >= 1));
    } else if (accentNum === 1) {
      // Atamadaka: H L L ... (particle L)
      highs = moras.map((_, idx) => idx === 0);
    } else {
      // Nakadaka / Odaka [k]: L H ... H (up to index k-1), then L
      const dropAt = Math.min(accentNum, n);
      highs = moras.map((_, idx) => idx >= 1 && idx < dropAt);
    }
  } else if (pitchMarker) {
    highs = parseBracketMask(pitchMarker, n);
  }

  if (!highs) {
    highs = moras.map((_, idx) => (n === 1 ? true : idx >= 1));
  }

  const nodes: PitchMoraNode[] = moras.map((mora, idx) => {
    const currHigh = highs![idx];
    const nextHigh = idx + 1 < n ? highs![idx + 1] : accentNum === 0;
    const dropAfter = currHigh && !nextHigh;
    return {
      index: idx,
      mora,
      high: currHigh,
      dropAfter,
    };
  });

  if (includeParticle) {
    const lastHigh = nodes[nodes.length - 1]?.high ?? false;
    const isHeiban = accentNum === 0;
    const particleHigh = isHeiban ? (n === 1 ? true : lastHigh) : false;
    nodes.push({
      index: nodes.length,
      mora: 'が',
      high: particleHigh,
      dropAfter: false,
      isParticle: true,
    });
  }

  return nodes;
}

/**
 * Parses Minna listening `pitchMoras` entries such as:
 *   "は・じ・め・ま・し・て" OR "は(L)・じ(H)・め(H)・ま(H)・し(H)・て(H)"
 * Returns per-phrase PitchMoraNode arrays suitable for dynamic SVG rendering.
 */
export function buildListeningPitchPhrases(
  pitchMoras: string[],
  plainText?: string
): { phrase: string; nodes: PitchMoraNode[] }[] {
  const sourcePhrases =
    pitchMoras && pitchMoras.length > 0
      ? pitchMoras
      : plainText
        ? plainText
            .split(/[。！？—\n]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 2)
        : [];

  return sourcePhrases.map((entry, phraseIdx) => {
    const rawParts = entry.includes('・')
      ? entry.split('・').map((p) => p.trim()).filter(Boolean)
      : splitJapaneseMoras(entry);

    const hasExplicitTags = rawParts.some((p) => /\((L|H)\)/i.test(p));
    const isQuestionPhrase = Boolean(plainText && plainText.includes('か') && phraseIdx === sourcePhrases.length - 1);

    const nodes: PitchMoraNode[] = rawParts.map((part, idx) => {
      const explicitMatch = part.match(/^(.*?)\((L|H)\)$/i);
      const mora = explicitMatch ? explicitMatch[1] : part;
      let high: boolean;

      if (explicitMatch) {
        high = explicitMatch[2].toUpperCase() === 'H';
      } else {
        const len = rawParts.length;
        if (len === 1) {
          high = true;
        } else if (len === 2) {
          high = idx === 1;
        } else if (isQuestionPhrase && idx === len - 1) {
          // Question final rise
          high = true;
        } else if (len >= 5 && idx >= len - 2) {
          // Natural prosodic downstep near phrase ending
          high = idx === len - 2 && phraseIdx === 0;
        } else {
          // Standard initial Tokyo rise: mora 0 Low -> moras 1..n-1 High
          high = idx >= 1;
        }
      }

      return {
        index: idx,
        mora,
        high,
        dropAfter: false,
      };
    });

    for (let i = 0; i < nodes.length - 1; i++) {
      if (nodes[i].high && !nodes[i + 1].high) {
        nodes[i].dropAfter = true;
      }
    }

    return {
      phrase: nodes.map((n) => n.mora).join(''),
      nodes,
    };
  });
}

/**
 * Splits a Japanese dialogue script into alternating speaker turns for multi-voice TTS.
 * Supports:
 *   1) "A: ... \n B: ..." or "佐藤: ... \n ミラー: ..."
 *   2) Minna Kaiwa inline em-dash "—": "Prompt... — Reply... — Follow-up..."
 *   3) Single-speaker fallback returning 1 turn.
 */
export function parseKaiwaDialogue(plain: string, speakerMeta = 'Speaker'): KaiwaTurn[] {
  const cleanText = plain.trim();
  if (!cleanText) return [];

  const speakerNames = speakerMeta
    .split(/[&/・,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const nameA = speakerNames[0] || 'Speaker A';
  const nameB = speakerNames[1] || 'Speaker B';

  // Pattern 1: Explicit line/label prefixes such as "A:" or "B:" or "店員:"
  const lineSplit = cleanText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lineSplit.length > 1) {
    const explicitTurns: KaiwaTurn[] = [];
    lineSplit.forEach((line, idx) => {
      const prefixMatch = line.match(/^([A-Za-z0-9\u3040-\u30ff\u4e00-\u9faf]+)\s*[:：]\s*(.+)$/);
      const role: 'A' | 'B' =
        prefixMatch && /^B$/i.test(prefixMatch[1])
          ? 'B'
          : idx % 2 === 1
            ? 'B'
            : 'A';
      const speakerLabel = prefixMatch
        ? prefixMatch[1]
        : role === 'A'
          ? nameA
          : nameB;
      const body = prefixMatch ? prefixMatch[2].trim() : line;
      if (body) {
        explicitTurns.push({
          index: explicitTurns.length,
          speaker: speakerLabel,
          role,
          text: body,
          pitch: role === 'A' ? 0.9 : 1.15,
        });
      }
    });
    if (explicitTurns.length > 0) return explicitTurns;
  }

  // Pattern 2: Inline A: ... B: ... markers on a single line
  if (/(?:^|\s)[AB][:：]\s*/.test(cleanText)) {
    const inlineParts = cleanText
      .split(/(?=(?:^|\s)[AB][:：]\s*)/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (inlineParts.length > 1) {
      return inlineParts.map((part, idx) => {
        const m = part.match(/^([AB])[:：]\s*(.+)$/);
        const role: 'A' | 'B' = m && m[1] === 'B' ? 'B' : idx % 2 === 1 ? 'B' : 'A';
        return {
          index: idx,
          speaker: role === 'A' ? nameA : nameB,
          role,
          text: m ? m[2].trim() : part,
          pitch: role === 'A' ? 0.9 : 1.15,
        };
      });
    }
  }

  // Pattern 3: Minna Kaiwa em-dash separator ("... — ...")
  if (cleanText.includes('—')) {
    const dashParts = cleanText
      .split(/\s*—\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (dashParts.length > 1) {
      return dashParts.map((part, idx) => {
        const role: 'A' | 'B' = idx % 2 === 0 ? 'A' : 'B';
        return {
          index: idx,
          speaker: role === 'A' ? nameA : nameB,
          role,
          text: part,
          pitch: role === 'A' ? 0.9 : 1.15,
        };
      });
    }
  }

  return [
    {
      index: 0,
      speaker: nameA,
      role: 'A',
      text: cleanText,
      pitch: 1.0,
    },
  ];
}
