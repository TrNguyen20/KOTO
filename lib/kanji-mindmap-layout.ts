import {
  KanjiMindmapData,
  KanjiMindmapNodeDetail,
  MindmapRelationKind,
  UnifiedKanjiEntry,
} from '@/lib/kanji-knowledge';
import { JlptLevel } from '@/lib/koto-data';

export interface PolarNodeInput {
  char: string;
  detail: KanjiMindmapNodeDetail;
  wingKind: MindmapRelationKind;
  edgeLabel: string;
  priorityScore: number;
}

export interface PolarTrunkPath {
  wingKind: MindmapRelationKind;
  d: string;
  startX: number;
  startY: number;
  hubX: number;
  hubY: number;
  nodeCount: number;
}

export interface PolarPlacedNode extends PolarNodeInput {
  x: number;
  y: number;
  width: number;
  height: number;
  ring: number;
  angleDeg: number;
  edgePath: string;
  fullEdgePath: string;
  edgeStartX: number;
  edgeStartY: number;
  edgeEndX: number;
  edgeEndY: number;
  arrivalAngleDeg: number;
  usesTrunk: boolean;
  labelX: number;
  labelY: number;
  labelWidth: number;
  labelHeight: number;
  isTopPriorityLabel: boolean;
}

export interface PolarLayoutResult {
  centerWidth: number;
  centerHeight: number;
  nodes: PolarPlacedNode[];
  trunkPaths: PolarTrunkPath[];
  worldBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
  };
}

export interface JlptUsageDensityInfo {
  jlpt: JlptLevel;
  densityPct: number;
  tier: 'high' | 'medium' | 'low';
}

export const POLAR_CENTER_WIDTH = 166;
export const POLAR_CENTER_HEIGHT = 152;
export const POLAR_NODE_WIDTH = 128;
export const POLAR_NODE_HEIGHT = 68;
export const POLAR_TRUNK_MIN_NODES = 6;

interface SectorConfig {
  startDeg: number;
  endDeg: number;
}

interface BoxRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

// Clockwise screen coordinates: 0deg = Right (+x), 90deg = Down (+y), 180deg = Left (-x), 270deg (-90deg) = Up (-y)
const CYCLIC_WING_ORDER: MindmapRelationKind[] = [
  'compound',
  'component',
  'radical',
  'confusable',
  'antonym',
  'phonetic',
];

const CANONICAL_CENTER_DEG: Record<MindmapRelationKind, number> = {
  compound: 33,
  component: 90,
  radical: 153,
  confusable: 220,
  antonym: 273,
  phonetic: 327,
};

const JLPT_RANK: Record<JlptLevel, number> = {
  N5: 1,
  N4: 2,
  N3: 3,
  N2: 4,
  N1: 5,
};

const JLPT_DEFAULT_FALLBACK_FREQ: Record<JlptLevel, number> = {
  N5: 420,
  N4: 780,
  N3: 1220,
  N2: 1680,
  N1: 2180,
};

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/**
 * Computes intersection of a ray starting at (cx, cy) in direction (dirX, dirY)
 * with an axis-aligned box centered at (cx, cy) with half-extents (hx, hy).
 */
function intersectBoxPerimeter(
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  dirX: number,
  dirY: number
): { x: number; y: number } {
  const ax = Math.abs(dirX);
  const ay = Math.abs(dirY);
  if (ax < 1e-6 && ay < 1e-6) return { x: cx, y: cy };
  const tx = ax > 1e-6 ? hx / ax : Infinity;
  const ty = ay > 1e-6 ? hy / ay : Infinity;
  const t = Math.min(tx, ty);
  return {
    x: cx + dirX * t,
    y: cy + dirY * t,
  };
}

/**
 * Dynamically allocates non-overlapping directional angular sectors for active wings.
 * Crowded branches (e.g. 18+ `component` nodes) expand smoothly into unused space left by empty branches
 * while preserving cyclic directional order and keeping canonical orientations centered.
 */
function allocateDynamicSectors(
  byWing: Record<MindmapRelationKind, PolarNodeInput[]>
): Partial<Record<MindmapRelationKind, SectorConfig>> {
  const active = CYCLIC_WING_ORDER.filter((w) => byWing[w].length > 0);
  if (active.length === 0) return {};

  if (active.length === 1) {
    const only = active[0];
    const center = CANONICAL_CENTER_DEG[only];
    return {
      [only]: {
        startDeg: center - 165,
        endDeg: center + 165,
      },
    };
  }

  const gapDeg = active.length >= 5 ? 11 : 13;
  const totalGap = active.length * gapDeg;
  const totalAvail = 360 - totalGap;

  // Weight each sector by baseline presence + sqrt(nodeCount) so large branches expand cleanly
  // without starving small 1-2 node branches.
  const weights = active.map((w) => {
    const n = byWing[w].length;
    return 0.55 + Math.sqrt(n);
  });
  const weightSum = weights.reduce((acc, v) => acc + v, 0) || 1;

  const minSpan = Math.min(28, totalAvail / active.length);
  const maxSpan = active.length === 2 ? 210 : 178;

  // Bounded proportional allocation preserving exact sum === totalAvail
  const spans = weights.map((w) => (w / weightSum) * totalAvail);
  for (let pass = 0; pass < 4; pass++) {
    let excess = 0;
    const flexible: number[] = [];
    spans.forEach((s, i) => {
      if (s < minSpan) {
        excess -= minSpan - s;
        spans[i] = minSpan;
      } else if (s > maxSpan) {
        excess += s - maxSpan;
        spans[i] = maxSpan;
      } else {
        flexible.push(i);
      }
    });
    if (Math.abs(excess) < 0.05 || flexible.length === 0) break;
    const flexWeightSum = flexible.reduce((acc, idx) => acc + weights[idx], 0) || 1;
    for (const idx of flexible) {
      spans[idx] += excess * (weights[idx] / flexWeightSum);
    }
  }

  // Place intervals sequentially from unshifted 0deg cursor, then find optimal circular shift
  // maximizing weighted alignment to each wing's canonical direction.
  const rawStarts: number[] = [];
  const rawCenters: number[] = [];
  let cursor = 0;
  for (let i = 0; i < active.length; i++) {
    rawStarts.push(cursor);
    rawCenters.push(cursor + spans[i] / 2);
    cursor += spans[i] + gapDeg;
  }

  let sinSum = 0;
  let cosSum = 0;
  for (let i = 0; i < active.length; i++) {
    const wing = active[i];
    const desiredShift = degToRad(CANONICAL_CENTER_DEG[wing] - rawCenters[i]);
    const w = 1 + Math.sqrt(byWing[wing].length);
    sinSum += w * Math.sin(desiredShift);
    cosSum += w * Math.cos(desiredShift);
  }
  const bestShiftDeg = radToDeg(Math.atan2(sinSum, cosSum));

  const out: Partial<Record<MindmapRelationKind, SectorConfig>> = {};
  for (let i = 0; i < active.length; i++) {
    const wing = active[i];
    const shiftedCenter = normalizeDeg(rawCenters[i] + bestShiftDeg);
    // Keep startDeg <= endDeg smoothly around shiftedCenter for downstream linear interpolation
    out[wing] = {
      startDeg: shiftedCenter - spans[i] / 2,
      endDeg: shiftedCenter + spans[i] / 2,
    };
  }

  // Ensure monotonic non-overlapping check just in case of rounding
  for (let i = 0; i < active.length; i++) {
    const cur = out[active[i]]!;
    const next = out[active[(i + 1) % active.length]]!;
    const curEnd = cur.endDeg;
    const nextStart = next.startDeg;
    const gap = normalizeDeg(nextStart - curEnd);
    if (gap > 340 || gap < gapDeg * 0.5) {
      // Fall back to strictly unshifted monotonic offsets around bestShiftDeg of index 0
      const anchor = rawStarts[0] + bestShiftDeg;
      for (let j = 0; j < active.length; j++) {
        const s = anchor + rawStarts[j];
        out[active[j]] = { startDeg: s, endDeg: s + spans[j] };
      }
      break;
    }
  }

  return out;
}

interface CurveEvaluator {
  evalPoint: (t: number) => { x: number; y: number; nx: number; ny: number };
}

interface DirectCurveGeom extends CurveEvaluator {
  d: string;
  fullD: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  arrivalAngleDeg: number;
}

function buildDirectEdgeGeometry(x: number, y: number): DirectCurveGeom {
  const dist = Math.hypot(x, y) || 1;
  const ux = x / dist;
  const uy = y / dist;

  const start = intersectBoxPerimeter(
    0,
    0,
    POLAR_CENTER_WIDTH / 2 + 4,
    POLAR_CENTER_HEIGHT / 2 + 4,
    ux,
    uy
  );
  const end = intersectBoxPerimeter(
    x,
    y,
    POLAR_NODE_WIDTH / 2 + 4,
    POLAR_NODE_HEIGHT / 2 + 4,
    -ux,
    -uy
  );

  const nx = -uy;
  const ny = ux;
  const bendSign = (x >= 0 ? 1 : -1) * (y >= 0 ? 1 : -1);
  const bend = Math.min(24, dist * 0.075) * bendSign;
  const midX = (start.x + end.x) / 2 + nx * bend;
  const midY = (start.y + end.y) / 2 + ny * bend;

  const d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  const arrivalAngleDeg = radToDeg(Math.atan2(end.y - midY, end.x - midX));

  const evalPoint = (t: number) => {
    const mt = 1 - t;
    const px = mt * mt * start.x + 2 * mt * t * midX + t * t * end.x;
    const py = mt * mt * start.y + 2 * mt * t * midY + t * t * end.y;
    const dx = 2 * mt * (midX - start.x) + 2 * t * (end.x - midX);
    const dy = 2 * mt * (midY - start.y) + 2 * t * (end.y - midY);
    const len = Math.hypot(dx, dy) || 1;
    return { x: px, y: py, nx: -dy / len, ny: dx / len };
  };

  return {
    d,
    fullD: d,
    startX: start.x,
    startY: start.y,
    endX: end.x,
    endY: end.y,
    arrivalAngleDeg,
    evalPoint,
  };
}

function buildTrunkBranchEdgeGeometry(
  x: number,
  y: number,
  trunk: PolarTrunkPath
): DirectCurveGeom {
  const dx = x - trunk.hubX;
  const dy = y - trunk.hubY;
  const branchDist = Math.hypot(dx, dy) || 1;
  const bux = dx / branchDist;
  const buy = dy / branchDist;

  const end = intersectBoxPerimeter(
    x,
    y,
    POLAR_NODE_WIDTH / 2 + 4,
    POLAR_NODE_HEIGHT / 2 + 4,
    -bux,
    -buy
  );

  const hubDist = Math.hypot(trunk.hubX, trunk.hubY) || 1;
  const tux = trunk.hubX / hubDist;
  const tuy = trunk.hubY / hubDist;

  const segDist = Math.hypot(end.x - trunk.hubX, end.y - trunk.hubY) || 1;
  const c1Len = Math.max(16, Math.min(54, segDist * 0.36));
  const c2Len = Math.max(16, Math.min(52, segDist * 0.32));

  const c1x = trunk.hubX + tux * c1Len;
  const c1y = trunk.hubY + tuy * c1Len;
  const c2x = end.x - bux * c2Len;
  const c2y = end.y - buy * c2Len;

  const branchCmd = `C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  const d = `M ${trunk.hubX.toFixed(1)} ${trunk.hubY.toFixed(1)} ${branchCmd}`;
  const fullD = `M ${trunk.startX.toFixed(1)} ${trunk.startY.toFixed(1)} L ${trunk.hubX.toFixed(1)} ${trunk.hubY.toFixed(1)} ${branchCmd}`;
  const arrivalAngleDeg = radToDeg(Math.atan2(end.y - c2y, end.x - c2x));

  const evalPoint = (t: number) => {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    const px =
      mt2 * mt * trunk.hubX +
      3 * mt2 * t * c1x +
      3 * mt * t2 * c2x +
      t2 * t * end.x;
    const py =
      mt2 * mt * trunk.hubY +
      3 * mt2 * t * c1y +
      3 * mt * t2 * c2y +
      t2 * t * end.y;
    const ddx =
      3 * mt2 * (c1x - trunk.hubX) +
      6 * mt * t * (c2x - c1x) +
      3 * t2 * (end.x - c2x);
    const ddy =
      3 * mt2 * (c1y - trunk.hubY) +
      6 * mt * t * (c2y - c1y) +
      3 * t2 * (end.y - c2y);
    const len = Math.hypot(ddx, ddy) || 1;
    return { x: px, y: py, nx: -ddy / len, ny: ddx / len };
  };

  return {
    d,
    fullD,
    startX: trunk.hubX,
    startY: trunk.hubY,
    endX: end.x,
    endY: end.y,
    arrivalAngleDeg,
    evalPoint,
  };
}

function rectOverlapArea(a: BoxRect, b: BoxRect): number {
  const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  if (ox <= 0 || oy <= 0) return 0;
  return ox * oy;
}

function estimateLabelBoxSize(edgeLabel: string): { width: number; height: number } {
  const width = Math.max(54, Math.min(156, Math.round(edgeLabel.length * 6.8 + 18)));
  return { width, height: 22 };
}

export function buildCompactEdgeLabel(
  kind: MindmapRelationKind,
  center: KanjiMindmapData['center'],
  detail: KanjiMindmapNodeDetail,
  isVi: boolean
): string {
  switch (kind) {
    case 'compound': {
      const top = detail.compounds[0];
      if (!top) return isVi ? 'Từ ghép' : 'Comp';
      return detail.compounds.length > 1
        ? `${top.word} +${detail.compounds.length - 1}`
        : top.word;
    }
    case 'phonetic': {
      const prim = center.phoneticFamily?.primitive;
      const on = detail.entry?.onyomi.split('・')[0] || center.phoneticFamily?.onyomi || '';
      return prim ? `${prim} · ${on}` : on || (isVi ? 'Thanh phù' : 'Phon');
    }
    case 'confusable':
      return isVi ? '≠ Dễ nhầm' : '≠ Similar';
    case 'antonym':
      return isVi ? '⇄ Trái nghĩa' : '⇄ Antonym';
    case 'component':
      return detail.sharedComponents[0]
        ? `⊞ ${isVi ? 'Chung' : 'Part'} ${detail.sharedComponents[0].glyph}`
        : isVi
          ? '⊞ Thành phần'
          : '⊞ Part';
    case 'radical':
      return `${isVi ? 'Bộ' : 'Rad'} ${center.radicalNormalized}`;
  }
}

const KANJI_DENSITY_CACHE = new WeakMap<UnifiedKanjiEntry[], Map<string, JlptUsageDensityInfo>>();

function buildCatalogDensityMap(catalog: UnifiedKanjiEntry[]): Map<string, JlptUsageDensityInfo> {
  const cached = KANJI_DENSITY_CACHE.get(catalog);
  if (cached) return cached;

  const byLevel: Record<JlptLevel, UnifiedKanjiEntry[]> = {
    N5: [],
    N4: [],
    N3: [],
    N2: [],
    N1: [],
  };

  for (const entry of catalog) {
    byLevel[entry.officialJlpt].push(entry);
  }

  const effectiveFreq = (entry: UnifiedKanjiEntry): number => {
    if (typeof entry.frequency === 'number' && entry.frequency > 0) {
      return entry.frequency;
    }
    if (entry.lesson > 0) {
      return 320 + entry.lesson * 12;
    }
    return JLPT_DEFAULT_FALLBACK_FREQ[entry.officialJlpt];
  };

  const result = new Map<string, JlptUsageDensityInfo>();

  (Object.keys(byLevel) as JlptLevel[]).forEach((lvl) => {
    const list = byLevel[lvl];
    if (list.length === 0) return;

    const sorted = [...list].sort((a, b) => {
      const freqDiff = effectiveFreq(a) - effectiveFreq(b);
      if (freqDiff !== 0) return freqDiff;
      const appDiff = b.appearances.length - a.appearances.length;
      if (appDiff !== 0) return appDiff;
      return a.strokes - b.strokes;
    });

    const total = sorted.length;
    sorted.forEach((entry, idx) => {
      // Normalized within-JLPT cohort percentile [0..1]
      const cohortRatio = total <= 1 ? 0.85 : 1 - idx / (total - 1);
      // Level-calibrated absolute corpus frequency curve (Michaelis-Menten decay)
      const levelHalfFreq: Record<JlptLevel, number> = {
        N5: 380,
        N4: 680,
        N3: 1050,
        N2: 1450,
        N1: 1900,
      };
      const freqVal = effectiveFreq(entry);
      const absScore = levelHalfFreq[lvl] / (levelHalfFreq[lvl] + freqVal);
      const curriculumBoost =
        entry.lesson > 0
          ? Math.min(0.11, 0.04 + entry.appearances.length * 0.02 + Math.min(4, entry.vocabLinks.length) * 0.01)
          : 0;
      const blended = cohortRatio * 0.55 + absScore * 0.45 + curriculumBoost;
      const densityPct = Math.max(15, Math.min(99, Math.round(16 + Math.min(1, blended) * 83)));
      const tier: JlptUsageDensityInfo['tier'] =
        densityPct >= 75 ? 'high' : densityPct >= 45 ? 'medium' : 'low';

      result.set(entry.char, {
        jlpt: lvl,
        densityPct,
        tier,
      });
    });
  });

  KANJI_DENSITY_CACHE.set(catalog, result);
  return result;
}

/**
 * Computes deterministic JLPT-cohort usage density (15%..99%) for a Kanji entry
 * from its corpus frequency rank within its official JLPT level and curriculum presence.
 */
export function computeKanjiJlptUsageDensity(
  entry: UnifiedKanjiEntry | undefined,
  catalog: UnifiedKanjiEntry[]
): JlptUsageDensityInfo | null {
  if (!entry) return null;
  const map = buildCatalogDensityMap(catalog);
  return (
    map.get(entry.char) ?? {
      jlpt: entry.officialJlpt,
      densityPct: 50,
      tier: 'medium',
    }
  );
}

/**
 * Computes deterministic usage density (15%..99%) for a compound bridge word
 * at the effective JLPT level of the pair (or Minna vocabulary lesson level).
 */
export function computeCompoundJlptUsageDensity(
  word: string,
  center: UnifiedKanjiEntry,
  partner: UnifiedKanjiEntry | undefined,
  catalog: UnifiedKanjiEntry[],
  compoundIndex: number = 0
): JlptUsageDensityInfo {
  const matchedVocab =
    center.vocabLinks.find((v) => v.word === word) ??
    partner?.vocabLinks.find((v) => v.word === word);

  let targetJlpt: JlptLevel = center.officialJlpt;
  if (matchedVocab && matchedVocab.lesson > 0) {
    targetJlpt =
      matchedVocab.lesson <= 25
        ? 'N5'
        : matchedVocab.lesson <= 50
          ? 'N4'
          : matchedVocab.lesson <= 75
            ? 'N3'
            : 'N2';
  } else if (partner) {
    targetJlpt =
      JLPT_RANK[partner.officialJlpt] >= JLPT_RANK[center.officialJlpt]
        ? partner.officialJlpt
        : center.officialJlpt;
  }

  const centerInfo = computeKanjiJlptUsageDensity(center, catalog);
  const partnerInfo = computeKanjiJlptUsageDensity(partner, catalog);
  const cPct = centerInfo?.densityPct ?? 62;
  const pPct = partnerInfo?.densityPct ?? 56;
  // Geometric-biased blend pulls toward the rarer partner slightly, realistically reflecting compound rarity
  const basePairPct = Math.round(Math.sqrt(cPct * pPct) * 0.92 + Math.min(cPct, pPct) * 0.08);

  const isCoreWord =
    Boolean(matchedVocab) ||
    Boolean(center.coreItem?.compounds.some((c) => c.word === word)) ||
    Boolean(partner?.coreItem?.compounds.some((c) => c.word === word));

  const coreBonus = isCoreWord ? 14 : 0;
  const lenPenalty = word.length >= 4 ? -10 : word.length === 3 ? -4 : 3;
  const rankDelta = Math.max(-8, 4 - compoundIndex * 3);

  const densityPct = Math.max(15, Math.min(99, basePairPct + coreBonus + lenPenalty + rankDelta));
  const tier: JlptUsageDensityInfo['tier'] =
    densityPct >= 75 ? 'high' : densityPct >= 45 ? 'medium' : 'low';

  return {
    jlpt: targetJlpt,
    densityPct,
    tier,
  };
}

/**
 * Deterministic multi-ring polar radial placement + dynamic proportional sector allocation +
 * Metro trunk bundling (for >= 6 node wings) + AABB card & label collision resolution.
 */
export function computePolarMindmapLayout(
  items: PolarNodeInput[],
  focusedBranch: 'all' | MindmapRelationKind
): PolarLayoutResult {
  if (items.length === 0) {
    return {
      centerWidth: POLAR_CENTER_WIDTH,
      centerHeight: POLAR_CENTER_HEIGHT,
      nodes: [],
      trunkPaths: [],
      worldBounds: {
        minX: -POLAR_CENTER_WIDTH / 2 - 48,
        maxX: POLAR_CENTER_WIDTH / 2 + 48,
        minY: -POLAR_CENTER_HEIGHT / 2 - 48,
        maxY: POLAR_CENTER_HEIGHT / 2 + 48,
        width: POLAR_CENTER_WIDTH + 96,
        height: POLAR_CENTER_HEIGHT + 96,
      },
    };
  }

  interface DraftPos {
    item: PolarNodeInput;
    x: number;
    y: number;
    ring: number;
    angleDeg: number;
  }

  const drafts: DraftPos[] = [];
  const ringRadii = [226, 354, 482, 610];
  const minArcSpacing = 144;

  if (focusedBranch !== 'all') {
    // Full 360-degree distribution when focused on a single branch
    let cursor = 0;
    let ringIdx = 0;

    while (cursor < items.length) {
      const radius =
        ringRadii[ringIdx] ??
        ringRadii[ringRadii.length - 1] + (ringIdx - ringRadii.length + 1) * 128;
      const circumference = 2 * Math.PI * radius;
      const cap = Math.max(4, Math.floor(circumference / minArcSpacing));
      const slice = items.slice(cursor, cursor + cap);
      const count = slice.length;
      const angleOffset = ringIdx % 2 === 1 ? 180 / Math.max(count, 1) : -90;

      slice.forEach((item, i) => {
        const angleDeg = angleOffset + (360 / count) * i;
        const rad = degToRad(angleDeg);
        drafts.push({
          item,
          x: Math.cos(rad) * radius,
          y: Math.sin(rad) * radius,
          ring: ringIdx + 1,
          angleDeg,
        });
      });

      cursor += cap;
      ringIdx++;
    }
  } else {
    // Partition items into the 6 oriented directional wings with dynamic angular expansion
    const byWing: Record<MindmapRelationKind, PolarNodeInput[]> = {
      confusable: [],
      antonym: [],
      phonetic: [],
      compound: [],
      component: [],
      radical: [],
    };
    for (const it of items) {
      byWing[it.wingKind].push(it);
    }

    const dynamicSectors = allocateDynamicSectors(byWing);

    CYCLIC_WING_ORDER.forEach((wing) => {
      const group = byWing[wing];
      if (group.length === 0) return;

      const sector = dynamicSectors[wing] ?? {
        startDeg: CANONICAL_CENTER_DEG[wing] - 24,
        endDeg: CANONICAL_CENTER_DEG[wing] + 24,
      };
      const spanDeg = Math.max(18, sector.endDeg - sector.startDeg);
      const spanRad = degToRad(spanDeg);

      let cursor = 0;
      let ringIdx = 0;
      while (cursor < group.length) {
        const radius =
          ringRadii[ringIdx] ??
          ringRadii[ringRadii.length - 1] + (ringIdx - ringRadii.length + 1) * 128;
        const cap = Math.max(2, Math.floor((radius * spanRad) / minArcSpacing) + 1);
        const slice = group.slice(cursor, cursor + cap);
        const n = slice.length;

        // Alternate half-step radial stagger on odd rings so Ring 2 sits in gaps between Ring 1 cards
        const stepDeg = n > 1 ? spanDeg / n : spanDeg;
        const oddOffset = ringIdx % 2 === 1 ? stepDeg * 0.42 : 0;

        slice.forEach((item, idx) => {
          const baseFrac = n === 1 ? 0.5 : idx / (n - 1);
          const insetSpan = n === 1 ? 0 : Math.max(8, spanDeg - (ringIdx % 2 === 1 ? stepDeg * 0.48 : 0));
          const insetStart =
            n === 1
              ? sector.startDeg
              : sector.startDeg + (spanDeg - insetSpan) * 0.5 + oddOffset * 0.35;
          const rawAngle = n === 1 ? sector.startDeg + spanDeg * 0.5 : insetStart + baseFrac * insetSpan;
          const clampedAngle = Math.max(
            sector.startDeg - 2,
            Math.min(sector.endDeg + 2, rawAngle)
          );
          const rad = degToRad(clampedAngle);
          drafts.push({
            item,
            x: Math.cos(rad) * radius,
            y: Math.sin(rad) * radius,
            ring: ringIdx + 1,
            angleDeg: clampedAngle,
          });
        });

        cursor += cap;
        ringIdx++;
      }
    });
  }

  // Iterative bounding-box repulsion pass to guarantee zero card overlap
  const padX = POLAR_NODE_WIDTH + 18;
  const padY = POLAR_NODE_HEIGHT + 16;
  const centerBlockX = POLAR_CENTER_WIDTH / 2 + POLAR_NODE_WIDTH / 2 + 28;
  const centerBlockY = POLAR_CENTER_HEIGHT / 2 + POLAR_NODE_HEIGHT / 2 + 24;

  for (let iter = 0; iter < 36; iter++) {
    let moved = false;

    // 1. Keep outside center hub exclusion rectangle
    for (const d of drafts) {
      const ox = centerBlockX - Math.abs(d.x);
      const oy = centerBlockY - Math.abs(d.y);
      if (ox > 0 && oy > 0) {
        const dist = Math.hypot(d.x, d.y) || 1;
        const push = Math.min(ox, oy) * 0.65 + 4;
        d.x += (d.x / dist) * push;
        d.y += (d.y / dist) * push;
        moved = true;
      }
    }

    // 2. Pairwise AABB overlap resolution
    for (let i = 0; i < drafts.length; i++) {
      for (let j = i + 1; j < drafts.length; j++) {
        const a = drafts[i];
        const b = drafts[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = padX - Math.abs(dx);
        const overlapY = padY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          if (overlapX < overlapY) {
            const signX = dx >= 0 ? 1 : -1;
            const shift = overlapX * 0.52;
            a.x -= signX * shift;
            b.x += signX * shift;
          } else {
            const signY = dy >= 0 ? 1 : -1;
            const shift = overlapY * 0.52;
            a.y -= signY * shift;
            b.y += signY * shift;
          }
        }
      }
    }

    if (!moved) break;
  }

  // Re-sync angleDeg from final repelled coordinates
  for (const d of drafts) {
    d.angleDeg = radToDeg(Math.atan2(d.y, d.x));
  }

  // Build Metro trunks for crowded directional wings (>= POLAR_TRUNK_MIN_NODES and angular spread <= 155deg)
  const trunkPaths: PolarTrunkPath[] = [];
  const trunkByWing = new Map<MindmapRelationKind, PolarTrunkPath>();

  if (focusedBranch === 'all') {
    const draftsByWing = new Map<MindmapRelationKind, DraftPos[]>();
    for (const d of drafts) {
      const list = draftsByWing.get(d.item.wingKind) ?? [];
      list.push(d);
      draftsByWing.set(d.item.wingKind, list);
    }

    draftsByWing.forEach((group, wing) => {
      if (group.length < POLAR_TRUNK_MIN_NODES) return;

      // Skip trunk bundling if nodes wrap >155deg around the hub (e.g. single-wing layout)
      let sumUx = 0;
      let sumUy = 0;
      let nearestCardEdgeDist = Infinity;
      for (const d of group) {
        const dist = Math.hypot(d.x, d.y) || 1;
        sumUx += d.x / dist;
        sumUy += d.y / dist;
        nearestCardEdgeDist = Math.min(
          nearestCardEdgeDist,
          dist - Math.hypot(POLAR_NODE_WIDTH / 2, POLAR_NODE_HEIGHT / 2) * 0.65
        );
      }
      const vecLen = Math.hypot(sumUx, sumUy) || 1;
      const dirX = sumUx / vecLen;
      const dirY = sumUy / vecLen;

      // Check maximum angular deviation from mean trunk axis
      let maxDevDeg = 0;
      for (const d of group) {
        const dist = Math.hypot(d.x, d.y) || 1;
        const dot = Math.max(-1, Math.min(1, (d.x / dist) * dirX + (d.y / dist) * dirY));
        maxDevDeg = Math.max(maxDevDeg, radToDeg(Math.acos(dot)));
      }
      if (maxDevDeg > 78) return;

      const start = intersectBoxPerimeter(
        0,
        0,
        POLAR_CENTER_WIDTH / 2 + 4,
        POLAR_CENTER_HEIGHT / 2 + 4,
        dirX,
        dirY
      );
      const startDist = Math.hypot(start.x, start.y);
      const maxSafeTrunk = Math.max(18, nearestCardEdgeDist - startDist - 14);
      const trunkLen = Math.min(36, maxSafeTrunk);

      if (trunkLen < 16) return;

      const hubX = start.x + dirX * trunkLen;
      const hubY = start.y + dirY * trunkLen;
      const trunk: PolarTrunkPath = {
        wingKind: wing,
        d: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} L ${hubX.toFixed(1)} ${hubY.toFixed(1)}`,
        startX: start.x,
        startY: start.y,
        hubX,
        hubY,
        nodeCount: group.length,
      };
      trunkPaths.push(trunk);
      trunkByWing.set(wing, trunk);
    });
  }

  // Pick top 6 highest-priority edges for always-visible default inline labels
  const sortedByPrio = [...drafts].sort(
    (a, b) => a.ring - b.ring || b.item.priorityScore - a.item.priorityScore
  );
  const topPriorityChars = new Set(sortedByPrio.slice(0, 6).map((d) => d.item.char));

  // Build obstacle AABBs for collision-free label placement: Center Card + All Satellite Cards
  const cardObstacles: BoxRect[] = [
    {
      minX: -POLAR_CENTER_WIDTH / 2 - 12,
      maxX: POLAR_CENTER_WIDTH / 2 + 12,
      minY: -POLAR_CENTER_HEIGHT / 2 - 12,
      maxY: POLAR_CENTER_HEIGHT / 2 + 12,
    },
    ...drafts.map((d) => ({
      minX: d.x - POLAR_NODE_WIDTH / 2 - 8,
      maxX: d.x + POLAR_NODE_WIDTH / 2 + 8,
      minY: d.y - POLAR_NODE_HEIGHT / 2 - 8,
      maxY: d.y + POLAR_NODE_HEIGHT / 2 + 8,
    })),
  ];

  // Build raw edge geometries first
  const geomByChar = new Map<string, { geom: DirectCurveGeom; usesTrunk: boolean }>();
  for (const d of drafts) {
    const trunk = trunkByWing.get(d.item.wingKind);
    const geom = trunk
      ? buildTrunkBranchEdgeGeometry(d.x, d.y, trunk)
      : buildDirectEdgeGeometry(d.x, d.y);
    geomByChar.set(d.item.char, { geom, usesTrunk: Boolean(trunk) });
  }

  // Place labels in priority order (Ring 1 & top priority first) to avoid cards & prior labels
  const placedVisibleLabelRects: BoxRect[] = [];
  const placedAllLabelRects: BoxRect[] = [];
  const labelResultByChar = new Map<
    string,
    { x: number; y: number; width: number; height: number }
  >();

  const candidateTs = [0.54, 0.68, 0.40, 0.78, 0.30, 0.86, 0.22, 0.92, 0.14];
  const candidateNormalOffsets = [0, 14, -14, 28, -28, 44, -44, 62, -62];

  const evalLabelCost = (
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    bias: number
  ): { cost: number; cardPenalty: number; topPenalty: number } => {
    const rect: BoxRect = {
      minX: cx - halfW - 3,
      maxX: cx + halfW + 3,
      minY: cy - halfH - 3,
      maxY: cy + halfH + 3,
    };

    let cardPenalty = 0;
    for (const card of cardObstacles) {
      const area = rectOverlapArea(rect, card);
      if (area > 0) cardPenalty += area * 120;
    }

    let topLabelPenalty = 0;
    for (const lbl of placedVisibleLabelRects) {
      const area = rectOverlapArea(rect, lbl);
      if (area > 0) topLabelPenalty += area * 28;
    }

    let anyLabelPenalty = 0;
    for (const lbl of placedAllLabelRects) {
      const area = rectOverlapArea(rect, lbl);
      if (area > 0) anyLabelPenalty += area * 2.5;
    }

    return {
      cost: cardPenalty + topLabelPenalty + anyLabelPenalty + bias,
      cardPenalty,
      topPenalty: topLabelPenalty,
    };
  };

  for (const d of sortedByPrio) {
    const entry = geomByChar.get(d.item.char)!;
    const { width: lw, height: lh } = estimateLabelBoxSize(d.item.edgeLabel);
    const halfW = lw / 2;
    const halfH = lh / 2;
    const isTop = topPriorityChars.has(d.item.char);

    let bestX = entry.geom.evalPoint(0.54).x;
    let bestY = entry.geom.evalPoint(0.54).y;
    let bestCost = Infinity;
    let bestCardPen = Infinity;
    let bestTopPen = Infinity;

    for (let ti = 0; ti < candidateTs.length; ti++) {
      const t = candidateTs[ti];
      const pt = entry.geom.evalPoint(t);

      for (let oi = 0; oi < candidateNormalOffsets.length; oi++) {
        const off = candidateNormalOffsets[oi];
        const cx = pt.x + pt.nx * off;
        const cy = pt.y + pt.ny * off;
        const bias = ti * 12 + Math.abs(off) * 1.4;
        const res = evalLabelCost(cx, cy, halfW, halfH, bias);

        if (res.cost < bestCost) {
          bestCost = res.cost;
          bestCardPen = res.cardPenalty;
          bestTopPen = res.topPenalty;
          bestX = cx;
          bestY = cy;
          if (res.cost === 0 && oi === 0 && ti === 0) {
            break;
          }
        }
      }

      if (bestCost === 0) break;
    }

    // Radial ring fallback around the curve's midpoint / arrival point if narrow corridors caused overlap
    if (bestCardPen > 0 || (isTop && bestTopPen > 0)) {
      const anchor = entry.geom.evalPoint(0.76);
      const radii = [24, 42, 62, 84, 108];
      for (const r of radii) {
        for (let deg = 0; deg < 360; deg += 30) {
          const rad = degToRad(deg);
          const cx = anchor.x + Math.cos(rad) * r;
          const cy = anchor.y + Math.sin(rad) * r;
          const res = evalLabelCost(cx, cy, halfW, halfH, 160 + r * 1.2);
          if (res.cost < bestCost) {
            bestCost = res.cost;
            bestCardPen = res.cardPenalty;
            bestTopPen = res.topPenalty;
            bestX = cx;
            bestY = cy;
          }
        }
        if (bestCardPen === 0 && (!isTop || bestTopPen === 0)) break;
      }
    }

    const finalRect: BoxRect = {
      minX: bestX - halfW - 3,
      maxX: bestX + halfW + 3,
      minY: bestY - halfH - 3,
      maxY: bestY + halfH + 3,
    };
    if (isTop || focusedBranch !== 'all') {
      placedVisibleLabelRects.push(finalRect);
    }
    placedAllLabelRects.push(finalRect);
    labelResultByChar.set(d.item.char, { x: bestX, y: bestY, width: lw, height: lh });
  }

  let minX = -POLAR_CENTER_WIDTH / 2;
  let maxX = POLAR_CENTER_WIDTH / 2;
  let minY = -POLAR_CENTER_HEIGHT / 2;
  let maxY = POLAR_CENTER_HEIGHT / 2;

  const nodes: PolarPlacedNode[] = drafts.map((d) => {
    const { geom, usesTrunk } = geomByChar.get(d.item.char)!;
    const lbl = labelResultByChar.get(d.item.char)!;

    minX = Math.min(minX, d.x - POLAR_NODE_WIDTH / 2, lbl.x - lbl.width / 2);
    maxX = Math.max(maxX, d.x + POLAR_NODE_WIDTH / 2, lbl.x + lbl.width / 2);
    minY = Math.min(minY, d.y - POLAR_NODE_HEIGHT / 2, lbl.y - lbl.height / 2);
    maxY = Math.max(maxY, d.y + POLAR_NODE_HEIGHT / 2, lbl.y + lbl.height / 2);

    return {
      ...d.item,
      x: d.x,
      y: d.y,
      width: POLAR_NODE_WIDTH,
      height: POLAR_NODE_HEIGHT,
      ring: d.ring,
      angleDeg: d.angleDeg,
      edgePath: geom.d,
      fullEdgePath: geom.fullD,
      edgeStartX: geom.startX,
      edgeStartY: geom.startY,
      edgeEndX: geom.endX,
      edgeEndY: geom.endY,
      arrivalAngleDeg: geom.arrivalAngleDeg,
      usesTrunk,
      labelX: lbl.x,
      labelY: lbl.y,
      labelWidth: lbl.width,
      labelHeight: lbl.height,
      isTopPriorityLabel: topPriorityChars.has(d.item.char),
    };
  });

  const margin = 48;
  minX -= margin;
  maxX += margin;
  minY -= margin;
  maxY += margin;

  return {
    centerWidth: POLAR_CENTER_WIDTH,
    centerHeight: POLAR_CENTER_HEIGHT,
    nodes,
    trunkPaths,
    worldBounds: {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
    },
  };
}

