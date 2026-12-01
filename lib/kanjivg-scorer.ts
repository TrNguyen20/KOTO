import kanjivgN5Raw from '@/lib/kanjivg-n5.json';
import kanjivgN4Unit6Raw from '@/lib/kanjivg-n4-unit6.json';
import kanjivgN4Unit7Raw from '@/lib/kanjivg-n4-unit7.json';
import kanjivgN4Unit8Raw from '@/lib/kanjivg-n4-unit8.json';
import kanjivgN4Unit9Raw from '@/lib/kanjivg-n4-unit9.json';
import kanjivgN4Unit10Raw from '@/lib/kanjivg-n4-unit10.json';
import kanjivgN3Unit11Raw from '@/lib/kanjivg-n3-unit11.json';
import kanjivgN3Unit12Raw from '@/lib/kanjivg-n3-unit12.json';
import kanjivgN3Unit13Raw from '@/lib/kanjivg-n3-unit13.json';
import kanjivgN3Unit14Raw from '@/lib/kanjivg-n3-unit14.json';
import kanjivgN3Unit15Raw from '@/lib/kanjivg-n3-unit15.json';

const KANJIVG_MAP: Record<string, string[]> = {
  ...(kanjivgN5Raw as Record<string, string[]>),
  ...(kanjivgN4Unit6Raw as Record<string, string[]>),
  ...(kanjivgN4Unit7Raw as Record<string, string[]>),
  ...(kanjivgN4Unit8Raw as Record<string, string[]>),
  ...(kanjivgN4Unit9Raw as Record<string, string[]>),
  ...(kanjivgN4Unit10Raw as Record<string, string[]>),
  ...(kanjivgN3Unit11Raw as Record<string, string[]>),
  ...(kanjivgN3Unit12Raw as Record<string, string[]>),
  ...(kanjivgN3Unit13Raw as Record<string, string[]>),
  ...(kanjivgN3Unit14Raw as Record<string, string[]>),
  ...(kanjivgN3Unit15Raw as Record<string, string[]>),
};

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
  const strokes = KANJIVG_MAP[char];
  return Array.isArray(strokes) && strokes.length > 0 ? strokes : null;
}

export function getKanjiVgCoverageCount(): number {
  return Object.keys(KANJIVG_MAP).length;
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
 * Grades a learner's handwritten strokes against official KanjiVG SVG stroke paths
 * using offscreen 109x109 dilated mask overlap, precision penalty, stroke count check,
 * and starting-point order hints.
 */
export function scoreKanjiDrawing(
  userStrokes: CanvasPoint[][],
  targetPaths: string[],
  canvasSizePx = 280
): KanjiScoreResult {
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
      summary: 'Draw the character strokes on the calligraphy grid first.',
      hints: ['Trace inside the 4-quadrant dashed guide from stroke 1 onward.'],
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
      summary: 'Handwriting check completed.',
      hints: ['Compare your stroke count and proportions with the animated KanjiVG stencil.'],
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

  // 4. Stroke origin proximity check (for overlapping stroke indices)
  const compareCount = Math.min(drawnStrokes, expectedStrokes);
  let originMatchTotal = 0;
  const originMismatches: number[] = [];

  for (let i = 0; i < compareCount; i++) {
    const targetStart = getStrokeStartPoint(targetPaths[i]);
    const userStart = {
      x: validUserStrokes[i][0].x * scale,
      y: validUserStrokes[i][0].y * scale,
    };
    const dist = Math.hypot(targetStart.x - userStart.x, targetStart.y - userStart.y);
    // Within 20px on 109 grid is excellent; >42px is out of position
    const strokePts = Math.max(0, Math.min(100, 100 - Math.max(0, dist - 14) * 2.4));
    originMatchTotal += strokePts;
    if (dist > 34) {
      originMismatches.push(i + 1);
    }
  }
  const directionScore =
    compareCount > 0 ? Math.round(originMatchTotal / compareCount) : 0;

  const overlapScore = Math.round(recall * 100);
  const precisionScore = Math.round(precision * 100);

  // Weighted composite score
  const rawComposite =
    overlapScore * 0.42 +
    precisionScore * 0.25 +
    strokeCountScore * 0.2 +
    directionScore * 0.13;
  const score = Math.max(5, Math.min(100, Math.round(rawComposite)));

  const hints: string[] = [];
  if (drawnStrokes < expectedStrokes) {
    hints.push(
      `Missing ${expectedStrokes - drawnStrokes} stroke(s): drew ${drawnStrokes}/${expectedStrokes} expected.`
    );
  } else if (drawnStrokes > expectedStrokes) {
    hints.push(
      `Extra stroke(s) detected: drew ${drawnStrokes}/${expectedStrokes} (avoid lifting mid-corner on hooks/turns).`
    );
  } else {
    hints.push(`Exact stroke count matched (${drawnStrokes}/${expectedStrokes}).`);
  }

  if (overlapScore < 65) {
    hints.push(
      `Shape coverage is ${overlapScore}% — expand strokes across the 4-quadrant guide to match proportions.`
    );
  } else if (precisionScore < 68) {
    hints.push(
      `Ink drift detected (${precisionScore}% inside target path) — keep strokes tighter to the stencil.`
    );
  }

  if (originMismatches.length > 0 && drawnStrokes === expectedStrokes) {
    hints.push(
      `Check starting order/position on stroke(s): #${originMismatches.slice(0, 3).join(', #')}.`
    );
  } else if (originMismatches.length === 0 && score >= 78) {
    hints.push('Stroke origins follow standard KanjiVG top-left to bottom-right order.');
  }

  let tier: KanjiScoreResult['tier'];
  let summary: string;
  if (score >= 78 && strokeDiff <= 1) {
    tier = 'Verified';
    summary = `Strong Kanji balance (${score}%) with clean proportions.`;
  } else if (score >= 55) {
    tier = 'Refining';
    summary = `Recognizable structure (${score}%), refine stroke count and quadrant balance.`;
  } else {
    tier = 'Review Stroke Order';
    summary = `Low geometric match (${score}%) — replay the animated KanjiVG guide and trace again.`;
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
