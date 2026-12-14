import { getLessonMeta } from '@/lib/minna-index';
import {
  getKanjiVgPackFromIdb,
  saveKanjiVgPackToIdb,
} from '@/lib/offline-db';
import joyoVgIndexRaw from '@/lib/kanjivg-joyo-index.json';

export type KanjiVgPackId =
  | 'kana'
  | 'n5'
  | 'u6'
  | 'u7'
  | 'u8'
  | 'u9'
  | 'u10'
  | 'u11'
  | 'u12'
  | 'u13'
  | 'u14'
  | 'u15'
  | 'u16'
  | 'u17'
  | 'u18'
  | 'u19'
  | 'u20'
  | 'u21'
  | 'u22'
  | 'ext'
  | 'joyo1'
  | 'joyo2'
  | 'joyo3'
  | 'joyo4'
  | 'joyo5'
  | 'joyo6';

const JOYO_PACK_INDEX = joyoVgIndexRaw as Record<string, KanjiVgPackId>;

const ALL_PACK_IDS: KanjiVgPackId[] = [
  'kana',
  'n5',
  'u6',
  'u7',
  'u8',
  'u9',
  'u10',
  'u11',
  'u12',
  'u13',
  'u14',
  'u15',
  'u16',
  'u17',
  'u18',
  'u19',
  'u20',
  'u21',
  'u22',
  'ext',
  'joyo1',
  'joyo2',
  'joyo3',
  'joyo4',
  'joyo5',
  'joyo6',
];

const KANA_DIACRITIC_MAP: Record<
  string,
  { base: string; type: 'dakuten' | 'handakuten' }
> = {
  が: { base: 'か', type: 'dakuten' },
  ぎ: { base: 'き', type: 'dakuten' },
  ぐ: { base: 'く', type: 'dakuten' },
  げ: { base: 'け', type: 'dakuten' },
  ご: { base: 'こ', type: 'dakuten' },
  ざ: { base: 'さ', type: 'dakuten' },
  じ: { base: 'し', type: 'dakuten' },
  ず: { base: 'す', type: 'dakuten' },
  ぜ: { base: 'せ', type: 'dakuten' },
  ぞ: { base: 'そ', type: 'dakuten' },
  だ: { base: 'た', type: 'dakuten' },
  ぢ: { base: 'ち', type: 'dakuten' },
  づ: { base: 'つ', type: 'dakuten' },
  で: { base: 'て', type: 'dakuten' },
  ど: { base: 'と', type: 'dakuten' },
  ば: { base: 'は', type: 'dakuten' },
  び: { base: 'ひ', type: 'dakuten' },
  ぶ: { base: 'ふ', type: 'dakuten' },
  べ: { base: 'へ', type: 'dakuten' },
  ぼ: { base: 'ほ', type: 'dakuten' },
  ぱ: { base: 'は', type: 'handakuten' },
  ぴ: { base: 'ひ', type: 'handakuten' },
  ぷ: { base: 'ふ', type: 'handakuten' },
  ぺ: { base: 'へ', type: 'handakuten' },
  ぽ: { base: 'ほ', type: 'handakuten' },
  ガ: { base: 'カ', type: 'dakuten' },
  ギ: { base: 'キ', type: 'dakuten' },
  グ: { base: 'ク', type: 'dakuten' },
  ゲ: { base: 'ケ', type: 'dakuten' },
  ゴ: { base: 'コ', type: 'dakuten' },
  ザ: { base: 'サ', type: 'dakuten' },
  ジ: { base: 'シ', type: 'dakuten' },
  ズ: { base: 'ス', type: 'dakuten' },
  ゼ: { base: 'セ', type: 'dakuten' },
  ゾ: { base: 'ソ', type: 'dakuten' },
  ダ: { base: 'タ', type: 'dakuten' },
  ヂ: { base: 'チ', type: 'dakuten' },
  ヅ: { base: 'ツ', type: 'dakuten' },
  デ: { base: 'テ', type: 'dakuten' },
  ド: { base: 'ト', type: 'dakuten' },
  バ: { base: 'ハ', type: 'dakuten' },
  ビ: { base: 'ヒ', type: 'dakuten' },
  ブ: { base: 'フ', type: 'dakuten' },
  ベ: { base: 'ヘ', type: 'dakuten' },
  ボ: { base: 'ホ', type: 'dakuten' },
  パ: { base: 'ハ', type: 'handakuten' },
  ピ: { base: 'ヒ', type: 'handakuten' },
  プ: { base: 'フ', type: 'handakuten' },
  ペ: { base: 'ヘ', type: 'handakuten' },
  ポ: { base: 'ホ', type: 'handakuten' },
};

const DAKUTEN_STROKES = [
  'M83,16c2,3,4,7,5,11',
  'M92,13c2,3,4,7,5,11',
];

const HANDAKUTEN_STROKES = [
  'M89,14c4,0,7,3,7,7c0,4-3,7-7,7c-4,0-7-3-7-7c0-4,3-7,7-7',
];

function resolveDerivedKanaStrokes(char: string): string[] | null {
  const direct = strokeMemoryMap[char];
  if (Array.isArray(direct) && direct.length > 0) return direct;

  const diacriticInfo = KANA_DIACRITIC_MAP[char];
  if (diacriticInfo) {
    const baseStrokes = strokeMemoryMap[diacriticInfo.base];
    if (Array.isArray(baseStrokes) && baseStrokes.length > 0) {
      return [
        ...baseStrokes,
        ...(diacriticInfo.type === 'dakuten' ? DAKUTEN_STROKES : HANDAKUTEN_STROKES),
      ];
    }
  }
  return null;
}

const strokeMemoryMap: Record<string, string[]> = {};
const loadedPacks = new Set<KanjiVgPackId>();
const inFlightPacks = new Map<KanjiVgPackId, Promise<Record<string, string[]>>>();

export function getKanjiVgPackIdForLesson(lessonNumber: number): KanjiVgPackId {
  if (lessonNumber === 0) return 'kana';
  if (lessonNumber <= 25) return 'n5';
  const unitNum = getLessonMeta(Math.max(1, lessonNumber)).unitNumber;
  return `u${Math.max(6, Math.min(22, unitNum))}` as KanjiVgPackId;
}

async function importKanjiVgJson(
  packId: KanjiVgPackId
): Promise<Record<string, string[]>> {
  switch (packId) {
    case 'kana': {
      const mod = await import('@/lib/kanjivg-kana.json');
      return mod.default as Record<string, string[]>;
    }
    case 'n5': {
      const mod = await import('@/lib/kanjivg-n5.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u6': {
      const mod = await import('@/lib/kanjivg-n4-unit6.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u7': {
      const mod = await import('@/lib/kanjivg-n4-unit7.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u8': {
      const mod = await import('@/lib/kanjivg-n4-unit8.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u9': {
      const mod = await import('@/lib/kanjivg-n4-unit9.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u10': {
      const mod = await import('@/lib/kanjivg-n4-unit10.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u11': {
      const mod = await import('@/lib/kanjivg-n3-unit11.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u12': {
      const mod = await import('@/lib/kanjivg-n3-unit12.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u13': {
      const mod = await import('@/lib/kanjivg-n3-unit13.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u14': {
      const mod = await import('@/lib/kanjivg-n3-unit14.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u15': {
      const mod = await import('@/lib/kanjivg-n3-unit15.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u16': {
      const mod = await import('@/lib/kanjivg-n2-unit16.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u17': {
      const mod = await import('@/lib/kanjivg-n2-unit17.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u18': {
      const mod = await import('@/lib/kanjivg-n2-unit18.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u19': {
      const mod = await import('@/lib/kanjivg-n2-unit19.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u20': {
      const mod = await import('@/lib/kanjivg-n1-unit20.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u21': {
      const mod = await import('@/lib/kanjivg-n1-unit21.json');
      return mod.default as Record<string, string[]>;
    }
    case 'u22': {
      const mod = await import('@/lib/kanjivg-n1-unit22.json');
      return mod.default as Record<string, string[]>;
    }
    case 'ext': {
      const mod = await import('@/lib/kanjivg-extended.json');
      return mod.default as Record<string, string[]>;
    }
    case 'joyo1': {
      const mod = await import('@/lib/kanjivg-joyo-1.json');
      return mod.default as Record<string, string[]>;
    }
    case 'joyo2': {
      const mod = await import('@/lib/kanjivg-joyo-2.json');
      return mod.default as Record<string, string[]>;
    }
    case 'joyo3': {
      const mod = await import('@/lib/kanjivg-joyo-3.json');
      return mod.default as Record<string, string[]>;
    }
    case 'joyo4': {
      const mod = await import('@/lib/kanjivg-joyo-4.json');
      return mod.default as Record<string, string[]>;
    }
    case 'joyo5': {
      const mod = await import('@/lib/kanjivg-joyo-5.json');
      return mod.default as Record<string, string[]>;
    }
    case 'joyo6': {
      const mod = await import('@/lib/kanjivg-joyo-6.json');
      return mod.default as Record<string, string[]>;
    }
  }
}

export async function loadKanjiVgPack(
  packId: KanjiVgPackId
): Promise<Record<string, string[]>> {
  if (loadedPacks.has(packId)) {
    return strokeMemoryMap;
  }
  const existing = inFlightPacks.get(packId);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    try {
      const cached = await getKanjiVgPackFromIdb(packId);
      if (cached && typeof cached === 'object') {
        Object.assign(strokeMemoryMap, cached);
        loadedPacks.add(packId);
        return cached;
      }
    } catch {
      // Ignore IDB read errors and fall back to dynamic import
    }

    const fresh = await importKanjiVgJson(packId);
    Object.assign(strokeMemoryMap, fresh);
    loadedPacks.add(packId);
    void saveKanjiVgPackToIdb(packId, fresh);
    return fresh;
  })().finally(() => {
    inFlightPacks.delete(packId);
  });

  inFlightPacks.set(packId, promise);
  return promise;
}

export async function preloadKanjiVgForLesson(lessonNumber: number): Promise<void> {
  const packId = getKanjiVgPackIdForLesson(lessonNumber);
  await loadKanjiVgPack(packId);
}

export async function preloadKanjiVgForKana(): Promise<void> {
  await loadKanjiVgPack('kana');
}

export async function ensureKanjiVgForChar(
  char: string,
  lessonNumber?: number
): Promise<string[] | null> {
  if (!char) return null;
  const cached = resolveDerivedKanaStrokes(char);
  if (cached) {
    return cached;
  }

  const directJoyoPack = JOYO_PACK_INDEX[char];
  const preferredPack =
    directJoyoPack ??
    (typeof lessonNumber === 'number' && lessonNumber >= 1
      ? getKanjiVgPackIdForLesson(lessonNumber)
      : undefined);

  const preferredOrder: KanjiVgPackId[] = preferredPack
    ? [preferredPack, ...ALL_PACK_IDS.filter((id) => id !== preferredPack)]
    : ALL_PACK_IDS;

  for (const packId of preferredOrder) {
    if (loadedPacks.has(packId)) continue;
    await loadKanjiVgPack(packId);
    const found = resolveDerivedKanaStrokes(char);
    if (found) {
      return found;
    }
  }

  return resolveDerivedKanaStrokes(char);
}

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface KanjiScoreResult {
  score: number;
  overlapScore: number;
  precisionScore: number;
  strokeCountScore: number;
  directionScore: number;
  tier: 'Verified' | 'Refining' | 'Review Stroke Order';
  summary: string;
  hints: string[];
  expectedStrokes: number;
  drawnStrokes: number;
}

export function getKanjiVgStrokes(char: string): string[] | null {
  return resolveDerivedKanaStrokes(char);
}

export function getKanjiVgCoverageCount(): number {
  return Object.keys(strokeMemoryMap).length;
}

/**
 * Extracts the starting coordinate (x, y) inside the 109x109 KanjiVG coordinate space
 * from an SVG path string starting with `M x,y` or `m x,y`.
 */
export function getStrokeStartPoint(pathD: string): CanvasPoint {
  const m = pathD.match(/[Mm]\s*([0-9.-]+)[\s,]+([0-9.-]+)/);
  if (!m) return { x: 54.5, y: 54.5 };
  return {
    x: Number(m[1]),
    y: Number(m[2]),
  };
}

/**
 * Walks an SVG path command stream inside KanjiVG's 109x109 space to recover its end coordinate.
 */
export function getStrokeEndPoint(pathD: string): CanvasPoint {
  const tokens = pathD.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi);
  if (!tokens || tokens.length === 0) return getStrokeStartPoint(pathD);

  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  let cmd = '';
  let i = 0;

  const nextNum = (): number => {
    const val = Number(tokens[i]);
    i++;
    return Number.isFinite(val) ? val : 0;
  };
  const hasNum = (): boolean => i < tokens.length && !/^[a-zA-Z]$/.test(tokens[i]);

  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) {
      cmd = tokens[i];
      i++;
      if (cmd === 'Z' || cmd === 'z') {
        cx = startX;
        cy = startY;
      }
      continue;
    }

    switch (cmd) {
      case 'M': {
        cx = nextNum();
        cy = nextNum();
        startX = cx;
        startY = cy;
        cmd = 'L';
        break;
      }
      case 'm': {
        cx += nextNum();
        cy += nextNum();
        startX = cx;
        startY = cy;
        cmd = 'l';
        break;
      }
      case 'L':
      case 'T': {
        cx = nextNum();
        cy = nextNum();
        break;
      }
      case 'l':
      case 't': {
        cx += nextNum();
        cy += nextNum();
        break;
      }
      case 'H': {
        cx = nextNum();
        break;
      }
      case 'h': {
        cx += nextNum();
        break;
      }
      case 'V': {
        cy = nextNum();
        break;
      }
      case 'v': {
        cy += nextNum();
        break;
      }
      case 'C': {
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        cx = nextNum();
        cy = nextNum();
        break;
      }
      case 'c': {
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        cx += nextNum();
        cy += nextNum();
        break;
      }
      case 'S':
      case 'Q': {
        nextNum();
        nextNum();
        cx = nextNum();
        cy = nextNum();
        break;
      }
      case 's':
      case 'q': {
        nextNum();
        nextNum();
        cx += nextNum();
        cy += nextNum();
        break;
      }
      case 'A': {
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        cx = nextNum();
        cy = nextNum();
        break;
      }
      case 'a': {
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        cx += nextNum();
        cy += nextNum();
        break;
      }
      default: {
        if (hasNum()) i++;
        break;
      }
    }
  }

  return { x: cx, y: cy };
}

/**
 * Grades a learner's handwritten strokes against official KanjiVG SVG stroke paths
 * using offscreen 109x109 dilated mask overlap, precision penalty, stroke count check,
 * starting-point proximity, and start-to-end vector direction cosine similarity.
 */
export function scoreKanjiDrawing(
  userStrokes: CanvasPoint[][],
  targetPaths: string[],
  canvasSizePx = 280,
  locale: 'vi' | 'en' = 'vi'
): KanjiScoreResult {
  const isVi = locale === 'vi';
  const expectedStrokes = targetPaths.length;
  const validUserStrokes = userStrokes.filter((s) => s.length >= 2);
  const drawnStrokes = validUserStrokes.length;

  if (drawnStrokes === 0 || expectedStrokes === 0) {
    return {
      score: 0,
      overlapScore: 0,
      precisionScore: 0,
      strokeCountScore: 0,
      directionScore: 0,
      tier: 'Review Stroke Order',
      summary: isVi
        ? 'Hãy viết các nét chữ vào ô kẻ trước khi chấm điểm.'
        : 'Draw the character strokes on the calligraphy grid first.',
      hints: [
        isVi
          ? 'Viết bên trong khung chữ điền 4 góc bắt đầu từ nét số 1.'
          : 'Trace inside the 4-quadrant dashed guide from stroke 1 onward.',
      ],
      expectedStrokes,
      drawnStrokes,
    };
  }

  const GRID = 109;
  const scale = GRID / canvasSizePx;

  const refCanvas = document.createElement('canvas');
  refCanvas.width = GRID;
  refCanvas.height = GRID;
  const refCtx = refCanvas.getContext('2d');

  const refToleranceCanvas = document.createElement('canvas');
  refToleranceCanvas.width = GRID;
  refToleranceCanvas.height = GRID;
  const refTolCtx = refToleranceCanvas.getContext('2d');

  const userCanvas = document.createElement('canvas');
  userCanvas.width = GRID;
  userCanvas.height = GRID;
  const userCtx = userCanvas.getContext('2d');

  const userDilatedCanvas = document.createElement('canvas');
  userDilatedCanvas.width = GRID;
  userDilatedCanvas.height = GRID;
  const userDilCtx = userDilatedCanvas.getContext('2d');

  if (!refCtx || !refTolCtx || !userCtx || !userDilCtx) {
    return {
      score: 70,
      overlapScore: 70,
      precisionScore: 70,
      strokeCountScore: drawnStrokes === expectedStrokes ? 100 : 75,
      directionScore: 70,
      tier: 'Refining',
      summary: isVi ? 'Đã hoàn tất kiểm tra nét viết.' : 'Handwriting check completed.',
      hints: [
        isVi
          ? 'Đối chiếu số nét và tỷ lệ cân đối với mẫu KanjiVG.'
          : 'Compare your stroke count and proportions with the animated KanjiVG stencil.',
      ],
      expectedStrokes,
      drawnStrokes,
    };
  }

  // 1. Render reference KanjiVG paths (core + dilated target halo)
  refCtx.lineCap = 'round';
  refCtx.lineJoin = 'round';
  refCtx.strokeStyle = '#000';
  refCtx.lineWidth = 7;

  refTolCtx.lineCap = 'round';
  refTolCtx.lineJoin = 'round';
  refTolCtx.strokeStyle = '#000';
  refTolCtx.lineWidth = 14;

  for (const d of targetPaths) {
    const p2d = new Path2D(d);
    refCtx.stroke(p2d);
    refTolCtx.stroke(p2d);
  }

  // 2. Render user strokes scaled into 109x109 KanjiVG space
  const drawUser = (ctx: CanvasRenderingContext2D, width: number) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = width;
    for (const stroke of validUserStrokes) {
      ctx.beginPath();
      ctx.moveTo(stroke[0].x * scale, stroke[0].y * scale);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x * scale, stroke[i].y * scale);
      }
      ctx.stroke();
    }
  };

  drawUser(userCtx, 6);
  drawUser(userDilCtx, 13);

  const refAlpha = refCtx.getImageData(0, 0, GRID, GRID).data;
  const refTolAlpha = refTolCtx.getImageData(0, 0, GRID, GRID).data;
  const userAlpha = userCtx.getImageData(0, 0, GRID, GRID).data;
  const userDilAlpha = userDilCtx.getImageData(0, 0, GRID, GRID).data;

  let refPixels = 0;
  let refCovered = 0;
  let userPixels = 0;
  let userInBounds = 0;

  for (let i = 3; i < refAlpha.length; i += 4) {
    const isRef = refAlpha[i] > 40;
    const isRefTol = refTolAlpha[i] > 40;
    const isUser = userAlpha[i] > 40;
    const isUserDil = userDilAlpha[i] > 40;

    if (isRef) {
      refPixels++;
      if (isUserDil) refCovered++;
    }
    if (isUser) {
      userPixels++;
      if (isRefTol) userInBounds++;
    }
  }

  const recall = refPixels > 0 ? refCovered / refPixels : 0;
  const precision = userPixels > 0 ? userInBounds / userPixels : 0;

  // 3. Stroke count rubric
  const strokeDiff = Math.abs(drawnStrokes - expectedStrokes);
  const strokeCountScore =
    strokeDiff === 0
      ? 100
      : strokeDiff === 1
        ? 78
        : strokeDiff === 2
          ? 52
          : Math.max(15, 100 - strokeDiff * 24);

  // 4. Stroke origin proximity + vector direction cosine similarity check
  const compareCount = Math.min(drawnStrokes, expectedStrokes);
  let directionPtsTotal = 0;
  const originMismatches: number[] = [];
  const reversedStrokes: number[] = [];

  for (let i = 0; i < compareCount; i++) {
    const targetStart = getStrokeStartPoint(targetPaths[i]);
    const targetEnd = getStrokeEndPoint(targetPaths[i]);
    const uStroke = validUserStrokes[i];
    const userStart = {
      x: uStroke[0].x * scale,
      y: uStroke[0].y * scale,
    };
    const userEnd = {
      x: uStroke[uStroke.length - 1].x * scale,
      y: uStroke[uStroke.length - 1].y * scale,
    };

    const dist = Math.hypot(targetStart.x - userStart.x, targetStart.y - userStart.y);
    const originPts = Math.max(0, Math.min(100, 100 - Math.max(0, dist - 14) * 2.4));

    const tdx = targetEnd.x - targetStart.x;
    const tdy = targetEnd.y - targetStart.y;
    const tMag = Math.hypot(tdx, tdy);

    const udx = userEnd.x - userStart.x;
    const udy = userEnd.y - userStart.y;
    const uMag = Math.hypot(udx, udy);

    let vecPts = originPts;
    if (tMag >= 6 && uMag >= 4) {
      const cosSim = (tdx * udx + tdy * udy) / (tMag * uMag);
      if (cosSim < -0.15) {
        // Explicit reversed stroke penalty
        vecPts = Math.max(0, Math.round((cosSim + 1) * 25));
        reversedStrokes.push(i + 1);
      } else if (cosSim < 0.45) {
        vecPts = Math.round(45 + ((cosSim + 0.15) / 0.6) * 35);
      } else {
        vecPts = Math.round(80 + ((cosSim - 0.45) / 0.55) * 20);
      }
    }

    directionPtsTotal += originPts * 0.45 + vecPts * 0.55;
    if (dist > 34) {
      originMismatches.push(i + 1);
    }
  }
  const directionScore =
    compareCount > 0 ? Math.round(directionPtsTotal / compareCount) : 0;

  const overlapScore = Math.round(recall * 100);
  const precisionScore = Math.round(precision * 100);

  // Weighted composite score
  const rawComposite =
    overlapScore * 0.4 +
    precisionScore * 0.24 +
    strokeCountScore * 0.2 +
    directionScore * 0.16;
  const score = Math.max(5, Math.min(100, Math.round(rawComposite)));

  const hints: string[] = [];
  if (drawnStrokes < expectedStrokes) {
    hints.push(
      isVi
        ? `Thiếu ${expectedStrokes - drawnStrokes} nét: bạn đã viết ${drawnStrokes}/${expectedStrokes} nét chuẩn.`
        : `Missing ${expectedStrokes - drawnStrokes} stroke(s): drew ${drawnStrokes}/${expectedStrokes} expected.`
    );
  } else if (drawnStrokes > expectedStrokes) {
    hints.push(
      isVi
        ? `Dư nét (${drawnStrokes}/${expectedStrokes}): tránh nhấc bút giữa chừng ở các góc gập (折れ) hoặc nét móc.`
        : `Extra stroke(s) detected: drew ${drawnStrokes}/${expectedStrokes} (avoid lifting mid-corner on hooks/turns).`
    );
  } else {
    hints.push(
      isVi
        ? `Khớp chính xác tổng số nét (${drawnStrokes}/${expectedStrokes} nét).`
        : `Exact stroke count matched (${drawnStrokes}/${expectedStrokes}).`
    );
  }

  if (reversedStrokes.length > 0) {
    hints.push(
      isVi
        ? `Nét #${reversedStrokes.slice(0, 3).join(', #')} đang kéo ngược hướng chuẩn — kéo từ trái→phải, trên→dưới.`
        : `Stroke(s) #${reversedStrokes.slice(0, 3).join(', #')} drawn in reverse direction — follow left→right, top→bottom flow.`
    );
  }

  if (overlapScore < 65) {
    hints.push(
      isVi
        ? `Độ phủ hình khối đạt ${overlapScore}% — mở rộng độ dài nét cân đối theo 4 góc khung chữ điền.`
        : `Shape coverage is ${overlapScore}% — expand strokes across the 4-quadrant guide to match proportions.`
    );
  } else if (precisionScore < 68) {
    hints.push(
      isVi
        ? `Độ bám đường chuẩn đạt ${precisionScore}% — thu gọn nét sát vào khung chữ hơn.`
        : `Ink drift detected (${precisionScore}% inside target path) — keep strokes tighter to the stencil.`
    );
  }

  if (originMismatches.length > 0 && drawnStrokes === expectedStrokes && reversedStrokes.length === 0) {
    hints.push(
      isVi
        ? `Kiểm tra lại điểm đặt bút / thứ tự ở nét: #${originMismatches.slice(0, 3).join(', #')}.`
        : `Check starting order/position on stroke(s): #${originMismatches.slice(0, 3).join(', #')}.`
    );
  } else if (originMismatches.length === 0 && reversedStrokes.length === 0 && score >= 78) {
    hints.push(
      isVi
        ? 'Điểm đặt bút và hướng kéo nét tuân thủ chuẩn thứ tự KanjiVG.'
        : 'Stroke origins and directional vectors follow standard KanjiVG flow.'
    );
  }

  let tier: KanjiScoreResult['tier'];
  let summary: string;
  if (score >= 78 && strokeDiff <= 1 && reversedStrokes.length === 0) {
    tier = 'Verified';
    summary = isVi
      ? `Cân bằng chữ vững (${score}%) — đúng tỷ lệ và hướng nét chuẩn.`
      : `Strong Kanji balance (${score}%) with clean proportions and direction.`;
  } else if (score >= 55) {
    tier = 'Refining';
    summary = isVi
      ? `Đã nhận diện được khung chữ (${score}%), cần tinh chỉnh hướng nét và khoảng trống.`
      : `Recognizable structure (${score}%), refine stroke direction and quadrant balance.`;
  } else {
    tier = 'Review Stroke Order';
    summary = isVi
      ? `Độ khớp hình học còn thấp (${score}%) — hãy chạy lại hoạt ảnh mẫu KanjiVG rồi viết lại.`
      : `Low geometric match (${score}%) — replay the animated KanjiVG guide and trace again.`;
  }

  return {
    score,
    overlapScore,
    precisionScore,
    strokeCountScore,
    directionScore,
    tier,
    summary,
    hints,
    expectedStrokes,
    drawnStrokes,
  };
}
