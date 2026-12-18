import { ExhibitionItem } from '../data/items';

export interface PlacedItem {
  item: ExhibitionItem;
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number; // normalized [0..1]
  centerY: number; // normalized [0..1]
}

export interface ScatteredLayout {
  items: PlacedItem[];
  canvasWidth: number;
  canvasHeight: number;
  resolvedSeed: number;
}

export interface TitleBoxDimensions {
  width: number;
  height: number;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const RUG_IDS = new Set(['meadow-rug', 'macaroni-rug', 'nail-clipper-rug']);
const TRIES_PER_SIZE = 200;
const SIZE_REDUCTION_FACTOR = 0.92; // -8% on retry
const MAX_SHRINK_STEPS = 5;
const CANVAS_GROWTH_FACTOR = 1.1; // +10% in both dimensions
const MAX_CANVAS_EXPANSIONS = 16;
const MAX_SEED_RETRIES = 64;

/** Fresh random 31-bit positive integer seed per page load (crypto.getRandomValues with Math.random fallback) */
export function generateRandomSeed(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return (buf[0] % 0x7fffffff) + 1;
  }
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

/** Deterministic Mulberry32 PRNG */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function boxDistance(a: Box, b: Box): number {
  const dx = Math.max(0, a.left - b.right, b.left - a.right);
  const dy = Math.max(0, a.top - b.bottom, b.top - a.bottom);
  return Math.hypot(dx, dy);
}

function boxesIntersect(a: Box, b: Box): boolean {
  return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
}

export function computeItemDimensions(
  item: ExhibitionItem,
  unitWidth: number,
  sizeFactor = 1
): { width: number; height: number } {
  const baseWidth = unitWidth * item.widthVw;
  const width = Math.max(24, Math.round(baseWidth * sizeFactor));
  const height = Math.max(24, Math.round(width / item.aspectRatio));
  return { width, height };
}

type PlacementZone =
  | 'anchor-top'
  | 'anchor-bottom'
  | 'anchor-left'
  | 'anchor-right'
  | 'outer-rug'
  | 'cluster'
  | 'even-fill'
  | 'gap-fill';

function tryGenerateWithSeed(
  items: ExhibitionItem[],
  seed: number,
  safeVw: number,
  safeVh: number,
  unit: number,
  clearPad: number,
  titleW: number,
  titleH: number
): ScatteredLayout | null {
  let canvasScale = 1;

  for (let expansion = 0; expansion <= MAX_CANVAS_EXPANSIONS; expansion++) {
    const canvasW = Math.round(Math.max(1, unit * 3 * canvasScale));
    const canvasH = Math.round(Math.max(1, unit * 2 * canvasScale));

    const marginX = canvasW * 0.03;
    const marginY = canvasH * 0.03;
    const minGap = canvasW * 0.015;

    const titleClearZone: Box = {
      left: canvasW / 2 - titleW / 2 - clearPad,
      right: canvasW / 2 + titleW / 2 + clearPad,
      top: canvasH / 2 - titleH / 2 - clearPad,
      bottom: canvasH / 2 + titleH / 2 + clearPad,
    };

    const homeLeft = (canvasW - safeVw) / 2;
    const homeRight = homeLeft + safeVw;
    const homeTop = (canvasH - safeVh) / 2;
    const homeBottom = homeTop + safeVh;

    const rng = createRng(seed + expansion * 104729);

    // 1. Separate rugs (outer ring) vs non-rugs
    const rugs = items
      .filter((it) => RUG_IDS.has(it.id))
      .sort((a, b) => b.widthVw - a.widthVw);

    const nonRugs = items.filter((it) => !RUG_IDS.has(it.id));

    // 2. Pick 4 home-view anchors (small/medium items, 9%..17% vw) from shuffled pool
    const anchorPool = shuffleWithRng(
      nonRugs.filter((it) => it.widthVw >= 0.09 && it.widthVw <= 0.17),
      rng
    );
    const anchors = anchorPool.slice(0, 4);
    const anchorIds = new Set(anchors.map((a) => a.id));

    // 3. Remaining non-rugs sorted large -> small with light jitter among equal widths
    const remainingNonRugs = shuffleWithRng(
      nonRugs.filter((it) => !anchorIds.has(it.id)),
      rng
    ).sort((a, b) => b.widthVw - a.widthVw);

    const clusterCount = Math.min(6, remainingNonRugs.length);
    const clusterItems = remainingNonRugs.slice(0, clusterCount);
    const fillAndGapItems = remainingNonRugs.slice(clusterCount);
    const evenFillCount = Math.ceil(fillAndGapItems.length / 2);

    const plan: Array<{ item: ExhibitionItem; zone: PlacementZone }> = [
      ...(anchors[0] ? [{ item: anchors[0], zone: 'anchor-top' as const }] : []),
      ...(anchors[1] ? [{ item: anchors[1], zone: 'anchor-bottom' as const }] : []),
      ...(anchors[2] ? [{ item: anchors[2], zone: 'anchor-left' as const }] : []),
      ...(anchors[3] ? [{ item: anchors[3], zone: 'anchor-right' as const }] : []),
      ...rugs.map((item) => ({ item, zone: 'outer-rug' as const })),
      ...clusterItems.map((item) => ({ item, zone: 'cluster' as const })),
      ...fillAndGapItems.map((item, idx) => ({
        item,
        zone: idx < evenFillCount ? ('even-fill' as const) : ('gap-fill' as const),
      })),
    ];

    const placedBoxes: Box[] = [];
    const placedItems: PlacedItem[] = [];
    const rugCenters: Array<{ x: number; y: number }> = [];
    const quadrantCounts = [0, 0, 0, 0]; // TL, TR, BL, BR relative to canvas center
    let passFailed = false;

    const canvasDiag = Math.hypot(canvasW / 2, canvasH / 2);

    for (const step of plan) {
      const { item, zone } = step;
      let placedBox: Box | null = null;
      let finalW = 0;
      let finalH = 0;

      for (let shrinkStep = 0; shrinkStep <= MAX_SHRINK_STEPS; shrinkStep++) {
        const sizeFactor = Math.pow(SIZE_REDUCTION_FACTOR, shrinkStep);
        const { width, height } = computeItemDimensions(item, unit, sizeFactor);

        const minValidX = marginX;
        const maxValidX = canvasW - marginX - width;
        const minValidY = marginY;
        const maxValidY = canvasH - marginY - height;

        if (maxValidX < minValidX || maxValidY < minValidY) {
          continue;
        }

        const relaxZone = shrinkStep >= 2;
        let bestCandidate: Box | null = null;
        let bestScore = -Infinity;
        let validFound = 0;

        for (let t = 0; t < TRIES_PER_SIZE; t++) {
          let x = 0;
          let y = 0;

          if (!relaxZone && zone === 'anchor-top') {
            const xMin = Math.max(minValidX, homeLeft - width * 0.15);
            const xMax = Math.min(maxValidX, homeRight - width * 0.85);
            x = xMin + rng() * Math.max(1, xMax - xMin);
            const yMax = Math.max(minValidY, titleClearZone.top - height);
            const yMin = Math.min(yMax, Math.max(minValidY, homeTop - height * 0.35));
            y = yMin + rng() * Math.max(1, yMax - yMin);
          } else if (!relaxZone && zone === 'anchor-bottom') {
            const xMin = Math.max(minValidX, homeLeft - width * 0.15);
            const xMax = Math.min(maxValidX, homeRight - width * 0.85);
            x = xMin + rng() * Math.max(1, xMax - xMin);
            const yMin = Math.min(maxValidY, titleClearZone.bottom);
            const yMax = Math.max(yMin, Math.min(maxValidY, homeBottom - height * 0.45));
            y = yMin + rng() * Math.max(1, yMax - yMin);
          } else if (!relaxZone && zone === 'anchor-left') {
            const xMax = Math.max(minValidX, titleClearZone.left - width);
            const xMin = Math.min(xMax, Math.max(minValidX, homeLeft - width * 0.72));
            x = xMin + rng() * Math.max(1, xMax - xMin);
            const yMin = Math.max(minValidY, homeTop - height * 0.2);
            const yMax = Math.min(maxValidY, homeBottom - height * 0.8);
            y = yMin + rng() * Math.max(1, yMax - yMin);
          } else if (!relaxZone && zone === 'anchor-right') {
            const xMin = Math.min(maxValidX, titleClearZone.right);
            const xMax = Math.max(xMin, Math.min(maxValidX, homeRight - width * 0.28));
            x = xMin + rng() * Math.max(1, xMax - xMin);
            const yMin = Math.max(minValidY, homeTop - height * 0.2);
            const yMax = Math.min(maxValidY, homeBottom - height * 0.8);
            y = yMin + rng() * Math.max(1, yMax - yMin);
          } else if (!relaxZone && zone === 'cluster') {
            // Triangle-distributed around center (central ~62% of canvas) for dense clustering around title
            const rx = (rng() + rng()) / 2;
            const ry = (rng() + rng()) / 2;
            const spanX = canvasW * 0.62 - width;
            const spanY = canvasH * 0.66 - height;
            x = canvasW * 0.19 + rx * Math.max(1, spanX);
            y = canvasH * 0.17 + ry * Math.max(1, spanY);
          } else {
            // Uniform random across full usable canvas (outer-rug, even-fill, gap-fill, or relaxed)
            x = minValidX + rng() * (maxValidX - minValidX);
            y = minValidY + rng() * (maxValidY - minValidY);
          }

          x = Math.round(Math.max(minValidX, Math.min(maxValidX, x)));
          y = Math.round(Math.max(minValidY, Math.min(maxValidY, y)));

          const cx = x + width / 2;
          const cy = y + height / 2;
          const normX = Math.abs(cx - canvasW / 2) / (canvasW / 2);
          const normY = Math.abs(cy - canvasH / 2) / (canvasH / 2);

          // Keep rugs in the outer ring of the canvas
          if (!relaxZone && zone === 'outer-rug') {
            const inInnerCore = normX < 0.44 && normY < 0.46;
            if (inInnerCore) continue;
          }

          const candidate: Box = {
            left: x,
            top: y,
            right: x + width,
            bottom: y + height,
          };

          if (boxesIntersect(candidate, titleClearZone)) continue;

          let nearestItemDist = Infinity;
          let tooClose = false;
          for (const existing of placedBoxes) {
            const d = boxDistance(candidate, existing);
            if (d < minGap) {
              tooClose = true;
              break;
            }
            if (d < nearestItemDist) nearestItemDist = d;
          }
          if (tooClose) continue;

          const distToTitle = boxDistance(candidate, titleClearZone);
          const minObsDist = Math.min(nearestItemDist, distToTitle);
          const distFromCenter = Math.hypot(cx - canvasW / 2, cy - canvasH / 2);
          const quadIdx = (cx >= canvasW / 2 ? 1 : 0) + (cy >= canvasH / 2 ? 2 : 0);

          let score = 0;

          if (zone.startsWith('anchor-')) {
            // Close to clear zone without bunching right on top of other anchors
            score = -distToTitle / canvasW + (minObsDist / canvasW) * 0.35;
          } else if (zone === 'outer-rug') {
            // Spread the 3 rugs far from each other & well into the outer ring
            let minRugDist = canvasDiag;
            for (const rc of rugCenters) {
              const rd = Math.hypot(cx - rc.x, cy - rc.y);
              if (rd < minRugDist) minRugDist = rd;
            }
            score =
              (minObsDist / canvasW) * 0.8 +
              (minRugDist / canvasDiag) * 1.4 -
              quadrantCounts[quadIdx] * 0.25;
          } else if (zone === 'cluster') {
            // Dense around title, balanced across quadrants, and not crammed against neighbors
            score =
              -(distToTitle / canvasW) * 1.15 +
              Math.min(0.18, minObsDist / canvasW) * 1.2 -
              quadrantCounts[quadIdx] * 0.14;
          } else if (zone === 'even-fill') {
            // Best-candidate void elimination across entire canvas with mild center weighting
            score =
              (minObsDist / canvasW) * 1.5 -
              (distFromCenter / canvasDiag) * 0.18 -
              quadrantCounts[quadIdx] * 0.05;
          } else {
            // gap-fill: slot small items into gaps between large items & remaining open pockets
            score =
              (minObsDist / canvasW) * 1.15 -
              (distFromCenter / canvasDiag) * 0.32 -
              quadrantCounts[quadIdx] * 0.04;
          }

          validFound++;
          if (score > bestScore) {
            bestScore = score;
            bestCandidate = candidate;
          }

          if (validFound >= 36) break;
        }

        if (bestCandidate) {
          placedBox = bestCandidate;
          finalW = width;
          finalH = height;
          break;
        }
      }

      if (!placedBox) {
        passFailed = true;
        break;
      }

      placedBoxes.push(placedBox);
      const cx = placedBox.left + finalW / 2;
      const cy = placedBox.top + finalH / 2;
      const quadIdx = (cx >= canvasW / 2 ? 1 : 0) + (cy >= canvasH / 2 ? 2 : 0);
      quadrantCounts[quadIdx] += 1;
      if (zone === 'outer-rug') {
        rugCenters.push({ x: cx, y: cy });
      }

      placedItems.push({
        item,
        x: Math.round(placedBox.left),
        y: Math.round(placedBox.top),
        width: finalW,
        height: finalH,
        centerX: cx / canvasW,
        centerY: cy / canvasH,
      });
    }

    if (!passFailed && placedItems.length === items.length) {
      const byId = new Map(placedItems.map((p) => [p.item.id, p]));
      return {
        items: items.map((item) => byId.get(item.id)!),
        canvasWidth: canvasW,
        canvasHeight: canvasH,
        resolvedSeed: seed,
      };
    }

    canvasScale *= CANVAS_GROWTH_FACTOR;
  }

  return null;
}

/**
 * Generates a seeded, non-overlapping scatter for all 21 items:
 * - unit = max(viewport width, 900px); item sizes use unit * widthVw and canvas is 3x unit by 2x unit
 * - 3% edge margins, 1.5% canvas width minimum gap between items, strict title clear zone
 * - Home-view anchors on every side of the wordmark + subtitle
 * - 3 rugs placed in the outer ring so they do not push items away from center
 * - Remaining items fill the whole canvas evenly (densest cluster around title, no large voids, small items filling gaps)
 * - Retries: 200 tries -> shrink 8% -> retry; if still unplaced, enlarge canvas 10% in both dimensions and rerun.
 * - If a seed still fails after all retry rules, draws a fresh random seed and retries until it passes.
 */
export function generateScatteredLayout(
  items: ExhibitionItem[],
  seed: number,
  viewportWidth: number,
  viewportHeight: number,
  titleBox?: TitleBoxDimensions
): ScatteredLayout {
  const safeVw = Math.max(240, viewportWidth);
  const safeVh = Math.max(240, viewportHeight);
  const unit = Math.max(safeVw, 900);

  const clearPad = safeVw * 0.03;
  const fallbackTitleW = safeVw * 0.9;
  const fallbackTitleH = Math.min(safeVh * 0.4, fallbackTitleW * 0.22) + 28;
  const titleW = titleBox && titleBox.width > 0 ? titleBox.width : fallbackTitleW;
  const titleH = titleBox && titleBox.height > 0 ? titleBox.height : fallbackTitleH;

  let currentSeed = seed;
  for (let seedAttempt = 0; seedAttempt < MAX_SEED_RETRIES; seedAttempt++) {
    const result = tryGenerateWithSeed(
      items,
      currentSeed,
      safeVw,
      safeVh,
      unit,
      clearPad,
      titleW,
      titleH
    );
    if (result) {
      return result;
    }
    currentSeed = generateRandomSeed();
  }

  // Last-resort safety grid if all 64 seed retries exhausted
  const fallbackW = Math.round(unit * 3 * Math.pow(CANVAS_GROWTH_FACTOR, MAX_CANVAS_EXPANSIONS));
  const fallbackH = Math.round(unit * 2 * Math.pow(CANVAS_GROWTH_FACTOR, MAX_CANVAS_EXPANSIONS));
  return {
    items: items.map((item, idx) => {
      const { width, height } = computeItemDimensions(item, unit, 0.7);
      const cols = 5;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = Math.round(fallbackW * 0.06 + col * ((fallbackW * 0.88 - width) / Math.max(1, cols - 1)));
      const y = Math.round(fallbackH * 0.06 + row * ((fallbackH * 0.88 - height) / 4));
      return {
        item,
        x,
        y,
        width,
        height,
        centerX: (x + width / 2) / fallbackW,
        centerY: (y + height / 2) / fallbackH,
      };
    }),
    canvasWidth: fallbackW,
    canvasHeight: fallbackH,
    resolvedSeed: currentSeed,
  };
}
