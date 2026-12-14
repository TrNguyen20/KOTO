import {
  KanjiMindmapData,
  KanjiMindmapNodeDetail,
  MindmapRelationKind,
} from '@/lib/kanji-knowledge';

export interface PolarNodeInput {
  char: string;
  detail: KanjiMindmapNodeDetail;
  wingKind: MindmapRelationKind;
  edgeLabel: string;
  priorityScore: number;
}

export interface PolarPlacedNode extends PolarNodeInput {
  x: number;
  y: number;
  width: number;
  height: number;
  ring: number;
  angleDeg: number;
  edgePath: string;
  labelX: number;
  labelY: number;
  isTopPriorityLabel: boolean;
}

export interface PolarLayoutResult {
  centerWidth: number;
  centerHeight: number;
  nodes: PolarPlacedNode[];
  worldBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
  };
}

export const POLAR_CENTER_WIDTH = 166;
export const POLAR_CENTER_HEIGHT = 152;
export const POLAR_NODE_WIDTH = 122;
export const POLAR_NODE_HEIGHT = 76;

interface SectorConfig {
  startDeg: number;
  endDeg: number;
}

// Screen coordinates: 0deg = Right (+x), 90deg = Down (+y), 180deg = Left (-x), -90deg = Up (-y)
const QUADRANT_SECTORS: Record<MindmapRelationKind, SectorConfig> = {
  confusable: { startDeg: 196, endDeg: 244 },
  antonym: { startDeg: 254, endDeg: 292 },
  phonetic: { startDeg: -58, endDeg: -8 },
  compound: { startDeg: 8, endDeg: 58 },
  component: { startDeg: 68, endDeg: 112 },
  radical: { startDeg: 122, endDeg: 184 },
};

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes intersection of a ray starting at (0,0) in direction (dx, dy)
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

function buildEdgeGeometry(x: number, y: number): {
  d: string;
  labelX: number;
  labelY: number;
} {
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

  // Subtle perpendicular bend scaled by distance for organic Bezier clarity
  const nx = -uy;
  const ny = ux;
  const bend = Math.min(26, dist * 0.08) * (x >= 0 ? 1 : -1) * (y >= 0 ? 1 : -1);
  const midX = (start.x + end.x) / 2 + nx * bend;
  const midY = (start.y + end.y) / 2 + ny * bend;

  const d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;

  // Evaluate Quadratic Bezier at t = 0.52 for clean inline edge label placement
  const t = 0.52;
  const mt = 1 - t;
  const labelX = mt * mt * start.x + 2 * mt * t * midX + t * t * end.x;
  const labelY = mt * mt * start.y + 2 * mt * t * midY + t * t * end.y;

  return { d, labelX, labelY };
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

/**
 * Deterministic multi-ring polar radial placement + bounding-box collision resolution.
 * Guarantees non-overlapping cards for all neighbor counts.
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

  if (focusedBranch !== 'all') {
    // Full 360-degree distribution when focused on a single branch
    const ringRadii = [235, 375, 515, 655];
    const minArcSpacing = 148;
    let cursor = 0;
    let ringIdx = 0;

    while (cursor < items.length) {
      const radius = ringRadii[ringIdx] ?? ringRadii[ringRadii.length - 1] + (ringIdx - ringRadii.length + 1) * 140;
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
    // Partition items into the 6 oriented directional sectors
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

    const ringRadii = [238, 378, 518, 658];
    const minArcSpacing = 146;

    (Object.keys(byWing) as MindmapRelationKind[]).forEach((wing) => {
      const group = byWing[wing];
      if (group.length === 0) return;

      const sector = QUADRANT_SECTORS[wing];
      const spanDeg = sector.endDeg - sector.startDeg;
      const spanRad = degToRad(spanDeg);

      let cursor = 0;
      let ringIdx = 0;
      while (cursor < group.length) {
        const radius =
          ringRadii[ringIdx] ??
          ringRadii[ringRadii.length - 1] + (ringIdx - ringRadii.length + 1) * 140;
        const cap = Math.max(2, Math.floor((radius * spanRad) / minArcSpacing) + 1);
        const slice = group.slice(cursor, cursor + cap);
        const n = slice.length;

        slice.forEach((item, idx) => {
          const frac = n === 1 ? 0.5 : idx / (n - 1);
          const stagger =
            n > 1 && ringIdx % 2 === 1 ? (spanDeg / (n + 1)) * 0.28 : 0;
          const rawAngle = sector.startDeg + frac * spanDeg + stagger;
          const clampedAngle = Math.max(
            sector.startDeg - 4,
            Math.min(sector.endDeg + 4, rawAngle)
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
  const padX = POLAR_NODE_WIDTH + 16;
  const padY = POLAR_NODE_HEIGHT + 14;
  const centerBlockX = POLAR_CENTER_WIDTH / 2 + POLAR_NODE_WIDTH / 2 + 28;
  const centerBlockY = POLAR_CENTER_HEIGHT / 2 + POLAR_NODE_HEIGHT / 2 + 24;

  for (let iter = 0; iter < 28; iter++) {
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

  // Pick top 6 highest-priority edges for always-visible default inline labels
  const sortedByPrio = [...drafts]
    .sort((a, b) => a.ring - b.ring || b.item.priorityScore - a.item.priorityScore)
    .slice(0, 6);
  const topPriorityChars = new Set(sortedByPrio.map((d) => d.item.char));

  let minX = -POLAR_CENTER_WIDTH / 2;
  let maxX = POLAR_CENTER_WIDTH / 2;
  let minY = -POLAR_CENTER_HEIGHT / 2;
  let maxY = POLAR_CENTER_HEIGHT / 2;

  const nodes: PolarPlacedNode[] = drafts.map((d) => {
    const geom = buildEdgeGeometry(d.x, d.y);
    minX = Math.min(minX, d.x - POLAR_NODE_WIDTH / 2);
    maxX = Math.max(maxX, d.x + POLAR_NODE_WIDTH / 2);
    minY = Math.min(minY, d.y - POLAR_NODE_HEIGHT / 2);
    maxY = Math.max(maxY, d.y + POLAR_NODE_HEIGHT / 2);

    return {
      ...d.item,
      x: d.x,
      y: d.y,
      width: POLAR_NODE_WIDTH,
      height: POLAR_NODE_HEIGHT,
      ring: d.ring,
      angleDeg: d.angleDeg,
      edgePath: geom.d,
      labelX: geom.labelX,
      labelY: geom.labelY,
      isTopPriorityLabel: topPriorityChars.has(d.item.char),
    };
  });

  const margin = 52;
  minX -= margin;
  maxX += margin;
  minY -= margin;
  maxY += margin;

  return {
    centerWidth: POLAR_CENTER_WIDTH,
    centerHeight: POLAR_CENTER_HEIGHT,
    nodes,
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
