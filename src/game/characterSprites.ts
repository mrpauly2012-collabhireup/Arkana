import {
  APPROVED_MAPPED_SPRITES,
  ApprovedAnimKey,
  ApprovedStripMeta,
  ApprovedVfxMeta,
} from './approvedSpritesManifest';
import { AnimationState } from './types';
import { getImportedAssetForGameCharacter, getImportedGameCharacterIds, getImportedMainHeroGameCharacterIds } from './importedCharacterPack';

/**
 * Approved 2D Sprite-Sheet Asset Registry, Frame Animator, Outline Refiner & Preloader.
 *
 * Serves real transparent PNG multi-frame animation strips extracted directly from the
 * approved ARKANA: SHATTERED REALMS 24-unit artwork pack across ALL 24 active roster units:
 * - 20 three-form units (authentic Lv.1 Base Form, Lv.2 Upgrade 1, Lv.3 Upgrade 2 sprites)
 * - 4 single-form units (Cloudstrike, Master Bombardier, Mushroom Shaman, Soul Archer)
 *
 * Non-destructively strips the baked-in grey matte halo & thick pure-black outer borders at
 * decode time, preserving 100% of original character artwork, colours, shading, and proportions:
 * - 'neutral': clean refined cartoon silhouette for portraits, draft cards, and reward cards
 * - 'player': thin, subtle soft blue edge outline (~1–1.5 rendered px) for friendly battlefield units
 * - 'ai': thin, subtle soft red edge outline (~1–1.5 rendered px) for enemy battlefield units
 */

export type SpriteImageSource = HTMLImageElement | HTMLCanvasElement;
export type SpriteOutlineVariant = 'neutral' | 'player' | 'ai';

export const TEAM_OUTLINE_PALETTE = {
  player: {
    edge: [56, 134, 224] as const,
    inner: [38, 92, 174] as const,
    css: '#3886e0',
  },
  ai: {
    edge: [218, 68, 78] as const,
    inner: [162, 42, 52] as const,
    css: '#da444e',
  },
} as const;

export interface LoadedStripAsset {
  image: SpriteImageSource;
}

export interface ApprovedFrameDrawSpec {
  image: SpriteImageSource;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number;
  anchorY: number;
  localHeight: number;
  /** Reference frame height from the form's Idle strip so body scale never shifts between animations */
  refFrameH: number;
}

export interface ApprovedVfxDrawSpec {
  image: SpriteImageSource;
  meta: ApprovedVfxMeta;
}

interface QueuedStripRequest {
  cacheKey: string;
  url: string;
  variant: SpriteOutlineVariant;
  frameW?: number;
  softenOutlines: boolean;
}

const loadedImages = new Map<string, LoadedStripAsset>();
const pendingKeys = new Set<string>();
const queuedRequests: QueuedStripRequest[] = [];
const queuedKeySet = new Set<string>();
const failedUrls = new Set<string>();
const cacheKeyToCharacterId = new Map<string, string>();
const loadListeners = new Set<(characterId?: string) => void>();
const warmedForms = new Set<string>();

/** Cap simultaneous PNG decodes and total decoded bitmaps so mobile WebViews never OOM */
function getMaxConcurrentImageLoads(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 2;
  }
  return 4;
}
let activeImageLoads = 0;

function makeCacheKey(url: string, variant: SpriteOutlineVariant, softenOutlines: boolean): string {
  if (!softenOutlines) return `${url}|raw`;
  return `${url}|${variant}`;
}

function getMaxCachedStripImages(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 64;
  }
  return 220;
}

function releaseSpriteSource(src: SpriteImageSource): void {
  if (typeof HTMLCanvasElement !== 'undefined' && src instanceof HTMLCanvasElement) {
    src.width = 0;
    src.height = 0;
    return;
  }
  const img = src as HTMLImageElement;
  img.onload = null;
  img.onerror = null;
  img.src = '';
}

function storeLoadedImage(cacheKey: string, asset: LoadedStripAsset): void {
  if (loadedImages.has(cacheKey)) {
    const prev = loadedImages.get(cacheKey);
    loadedImages.delete(cacheKey);
    if (prev && prev.image !== asset.image) {
      releaseSpriteSource(prev.image);
    }
  }
  loadedImages.set(cacheKey, asset);
  const maxEntries = getMaxCachedStripImages();
  while (loadedImages.size > maxEntries) {
    const oldestKey = loadedImages.keys().next().value;
    if (!oldestKey || oldestKey === cacheKey) break;
    const evicted = loadedImages.get(oldestKey);
    loadedImages.delete(oldestKey);
    if (evicted) {
      releaseSpriteSource(evicted.image);
    }
    const charId = cacheKeyToCharacterId.get(oldestKey);
    if (charId) {
      for (const v of ['neutral', 'player', 'ai'] as const) {
        warmedForms.delete(`${charId}:1:${v}`);
        warmedForms.delete(`${charId}:2:${v}`);
        warmedForms.delete(`${charId}:3:${v}`);
      }
    }
  }
}

/**
 * Computes 4-neighbor BFS distance from transparent pixels (alpha < 40), strictly clamped
 * within each individual animation frame [frameStart, frameEnd - 1] so outlines never bleed
 * across adjacent strip frames.
 */
function computeFrameBoundedDist(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  frameW: number,
  maxD: number,
  distBuf?: Int16Array,
  queueBuf?: Int32Array
): Int16Array {
  const total = w * h;
  const dist = distBuf && distBuf.length >= total ? distBuf : new Int16Array(total);
  dist.fill(-1, 0, total);
  const q = queueBuf && queueBuf.length >= total ? queueBuf : new Int32Array(total);
  let head = 0;
  let tail = 0;

  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] < 40) {
      dist[i] = 0;
      q[tail++] = i;
    }
  }

  // Seed distance 1 for opaque pixels touching the top/bottom or per-frame left/right bounds
  for (let x = 0; x < w; x++) {
    if (dist[x] === -1) {
      dist[x] = 1;
      q[tail++] = x;
    }
    const bot = (h - 1) * w + x;
    if (dist[bot] === -1) {
      dist[bot] = 1;
      q[tail++] = bot;
    }
  }
  for (let frameStart = 0; frameStart < w; frameStart += frameW) {
    const frameEnd = Math.min(w, frameStart + frameW) - 1;
    for (let y = 1; y < h - 1; y++) {
      const leftIdx = y * w + frameStart;
      if (dist[leftIdx] === -1) {
        dist[leftIdx] = 1;
        q[tail++] = leftIdx;
      }
      const rightIdx = y * w + frameEnd;
      if (dist[rightIdx] === -1) {
        dist[rightIdx] = 1;
        q[tail++] = rightIdx;
      }
    }
  }

  while (head < tail) {
    const idx = q[head++];
    const d = dist[idx];
    if (d >= maxD) continue;
    const x = idx % w;
    const y = (idx - x) / w;
    const fStart = Math.floor(x / frameW) * frameW;
    const fEnd = Math.min(w, fStart + frameW);
    const nd = d + 1;

    if (x > fStart && dist[idx - 1] === -1) {
      dist[idx - 1] = nd;
      q[tail++] = idx - 1;
    }
    if (x + 1 < fEnd && dist[idx + 1] === -1) {
      dist[idx + 1] = nd;
      q[tail++] = idx + 1;
    }
    if (y > 0 && dist[idx - w] === -1) {
      dist[idx - w] = nd;
      q[tail++] = idx - w;
    }
    if (y + 1 < h && dist[idx + w] === -1) {
      dist[idx + w] = nd;
      q[tail++] = idx + w;
    }
  }

  return dist;
}

/**
 * Non-destructive runtime character sprite outline refiner.
 * 1. Strips the 1px grey/white extraction matte halo left on outer edges.
 * 2. Peels the excessively thick baked-in pure-black outer border while preserving
 *    thin 1px weapons, dark armor/cloaks, shading, facial details, and proportions.
 * 3. Softens remaining harsh #000000 interior ink into subtle color-matched dark ink.
 * 4. Applies a fine (~1px source / ~1–1.5px rendered) anti-aliased edge outline:
 *    - 'player': subtle soft blue (#3886e0) for friendly battlefield units
 *    - 'ai': subtle soft red (#da444e) for enemy battlefield units
 *    - 'neutral': subtle color-harmonized cartoon edge for portraits & cards
 */
export function refineSpriteStripImageData(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  variant: SpriteOutlineVariant = 'neutral',
  frameWidth?: number
): void {
  const total = w * h;
  if (total <= 0 || data.length < total * 4) return;
  const fw = frameWidth && frameWidth > 0 && frameWidth <= w ? frameWidth : w;

  // Reuse single scratch buffers across all passes to eliminate heap spikes on mobile WebViews
  const snap = new Uint8ClampedArray(data.length);
  const distBuf = new Int16Array(total);
  const queueBuf = new Int32Array(total);

  // PASS 1: Strip 1px desaturated grey/white extraction matte halo at d === 1
  let dist = computeFrameBoundedDist(data, w, h, fw, 3, distBuf, queueBuf);
  snap.set(data);
  const snap1 = snap;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = rowOff + x;
      if (dist[idx] !== 1) continue;
      const o = idx * 4;
      const a = snap1[o + 3];
      if (a < 40) continue;
      const r = snap1[o];
      const g = snap1[o + 1];
      const b = snap1[o + 2];
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      const fStart = Math.floor(x / fw) * fw;
      const fEnd = Math.min(w, fStart + fw);
      let touchesDarkInner = false;
      let touchesInner = false;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        const nRow = ny * w;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < fStart || nx >= fEnd) continue;
          const ni = nRow + nx;
          if (dist[ni] >= 2) {
            touchesInner = true;
            const no = ni * 4;
            const nLum = 0.299 * snap1[no] + 0.587 * snap1[no + 1] + 0.114 * snap1[no + 2];
            if (nLum < 68) touchesDarkInner = true;
          }
        }
      }

      if (
        touchesInner &&
        ((chroma <= 26 && touchesDarkInner) || (chroma <= 22 && lum >= 150) || a < 135)
      ) {
        data[o + 3] = 0;
      }
    }
  }

  // PASS 2: Peel 1px outer pure-black border (preserving saturated armor/cloaks & thin 1px weapons)
  dist = computeFrameBoundedDist(data, w, h, fw, 4, distBuf, queueBuf);
  snap.set(data);
  const snap2 = snap;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = rowOff + x;
      if (dist[idx] !== 1) continue;
      const o = idx * 4;
      const r = snap2[o];
      const g = snap2[o + 1];
      const b = snap2[o + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum >= 54 || chroma >= 34) continue;

      const fStart = Math.floor(x / fw) * fw;
      const fEnd = Math.min(w, fStart + fw);
      let hasInner = false;
      for (let dy = -1; dy <= 1 && !hasInner; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        const nRow = ny * w;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < fStart || nx >= fEnd) continue;
          if (dist[nRow + nx] >= 2) {
            hasInner = true;
            break;
          }
        }
      }
      if (hasInner) {
        data[o + 3] = 0;
      }
    }
  }

  // PASS 3: Peel extra 2nd pure-black border layer ONLY where pure #000 ink directly borders bright interior art
  dist = computeFrameBoundedDist(data, w, h, fw, 4, distBuf, queueBuf);
  snap.set(data);
  const snap3 = snap;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = rowOff + x;
      if (dist[idx] !== 1) continue;
      const o = idx * 4;
      const r = snap3[o];
      const g = snap3[o + 1];
      const b = snap3[o + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum >= 34 || chroma >= 20) continue;

      const fStart = Math.floor(x / fw) * fw;
      const fEnd = Math.min(w, fStart + fw);
      let brightInnerCount = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        const nRow = ny * w;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < fStart || nx >= fEnd) continue;
          const ni = nRow + nx;
          if (dist[ni] >= 2) {
            const no = ni * 4;
            const nLum = 0.299 * snap3[no] + 0.587 * snap3[no + 1] + 0.114 * snap3[no + 2];
            if (nLum >= 68) brightInnerCount++;
          }
        }
      }
      if (brightInnerCount >= 2) {
        data[o + 3] = 0;
      }
    }
  }

  // PASS 4: Gently soften ONLY remaining harsh pure-black pixels on the outer perimeter (d <= 2)
  // while keeping interior eyes, armor seams, weapon ink, and facial contrast razor-sharp.
  dist = computeFrameBoundedDist(data, w, h, fw, 5, distBuf, queueBuf);
  snap.set(data);
  const snap4 = snap;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = rowOff + x;
      const d = dist[idx];
      if (d <= 0 || d > 2) continue;
      const o = idx * 4;
      if (snap4[o + 3] < 40) continue;
      const r = snap4[o];
      const g = snap4[o + 1];
      const b = snap4[o + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum >= 36 || chroma >= 22) continue;

      const fStart = Math.floor(x / fw) * fw;
      const fEnd = Math.min(w, fStart + fw);
      const yMin = Math.max(0, y - 2);
      const yMax = Math.min(h - 1, y + 2);
      const xMin = Math.max(fStart, x - 2);
      const xMax = Math.min(fEnd - 1, x + 2);
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sw = 0;

      for (let ny = yMin; ny <= yMax; ny++) {
        const dy = ny - y;
        const dy2 = dy * dy;
        const nRow = ny * w;
        for (let nx = xMin; nx <= xMax; nx++) {
          const dx = nx - x;
          const d2 = dx * dx + dy2;
          if (d2 === 0) continue;
          const no = (nRow + nx) * 4;
          if (snap4[no + 3] < 140) continue;
          const nLum = 0.299 * snap4[no] + 0.587 * snap4[no + 1] + 0.114 * snap4[no + 2];
          if (nLum >= 60) {
            const wt = 1 / d2;
            sr += snap4[no] * wt;
            sg += snap4[no + 1] * wt;
            sb += snap4[no + 2] * wt;
            sw += wt;
          }
        }
      }

      if (sw > 0) {
        const nr = sr / sw;
        const ng = sg / sw;
        const nb = sb / sw;
        const mult = d === 1 ? 0.38 : 0.28;
        const lift = d === 1 ? 14 : 8;
        const tr = Math.min(255, nr * mult + lift);
        const tg = Math.min(255, ng * mult + lift);
        const tb = Math.min(255, nb * mult + lift + 4);
        const blend = Math.max(0, Math.min(1, (36 - lum) / 34)) * (d === 1 ? 0.68 : 0.36);
        data[o] = Math.round(r + (tr - r) * blend);
        data[o + 1] = Math.round(g + (tg - g) * blend);
        data[o + 2] = Math.round(b + (tb - b) * blend);
      }
    }
  }

  // PASS 4.5: Edge-safe micro-clarity unsharp pass on compact (< 90px tall) animation strips
  // so small cartoon sprites stay crisp and readable when displayed on high-DPI mobile screens.
  if (h < 90) {
    snap.set(data);
    const snapSharp = snap;
    const amount = 0.28;
    for (let y = 1; y < h - 1; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const idx = rowOff + x;
        const d = dist[idx];
        if (d < 2 && d !== -1) continue;
        const fStart = Math.floor(x / fw) * fw;
        const fEnd = Math.min(w, fStart + fw);
        if (x <= fStart || x >= fEnd - 1) continue;
        const o = idx * 4;
        if (snapSharp[o + 3] < 200) continue;

        const oL = o - 4;
        const oR = o + 4;
        const oU = o - w * 4;
        const oD = o + w * 4;
        if (
          snapSharp[oL + 3] < 160 ||
          snapSharp[oR + 3] < 160 ||
          snapSharp[oU + 3] < 160 ||
          snapSharp[oD + 3] < 160
        ) {
          continue;
        }

        const avgR = (snapSharp[oL] + snapSharp[oR] + snapSharp[oU] + snapSharp[oD]) * 0.25;
        const avgG = (snapSharp[oL + 1] + snapSharp[oR + 1] + snapSharp[oU + 1] + snapSharp[oD + 1]) * 0.25;
        const avgB = (snapSharp[oL + 2] + snapSharp[oR + 2] + snapSharp[oU + 2] + snapSharp[oD + 2]) * 0.25;

        const dr = snapSharp[o] - avgR;
        const dg = snapSharp[o + 1] - avgG;
        const db = snapSharp[o + 2] - avgB;
        const deltaLum = 0.299 * dr + 0.587 * dg + 0.114 * db;
        // Skip tiny flat noise; sharpen real line/color boundaries without ringing
        if (Math.abs(deltaLum) < 5) continue;
        const clampedBoost = Math.max(-24, Math.min(24, deltaLum * amount));
        data[o] = Math.max(0, Math.min(255, Math.round(snapSharp[o] + clampedBoost)));
        data[o + 1] = Math.max(0, Math.min(255, Math.round(snapSharp[o + 1] + clampedBoost)));
        data[o + 2] = Math.max(0, Math.min(255, Math.round(snapSharp[o + 2] + clampedBoost)));
      }
    }
  }

  // PASS 5: Fine ~1px crisp edge outline (blue for player, red for enemy, neutral for portraits/cards)
  snap.set(data);
  const snap5 = snap;
  if (variant === 'player' || variant === 'ai') {
    const pal = TEAM_OUTLINE_PALETTE[variant];
    const [or, og, ob] = pal.edge;
    const [dr, dg, db] = pal.inner;

    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const idx = rowOff + x;
        const o = idx * 4;
        const fStart = Math.floor(x / fw) * fw;
        const fEnd = Math.min(w, fStart + fw);

        if (snap5[o + 3] < 40) {
          let n4 = 0;
          if (x > fStart && snap5[o - 4 + 3] >= 140) n4++;
          if (x + 1 < fEnd && snap5[o + 4 + 3] >= 140) n4++;
          if (y > 0 && snap5[o - w * 4 + 3] >= 140) n4++;
          if (y + 1 < h && snap5[o + w * 4 + 3] >= 140) n4++;

          if (n4 > 0) {
            data[o] = or;
            data[o + 1] = og;
            data[o + 2] = ob;
            data[o + 3] = n4 >= 2 ? 232 : 196;
          } else {
            let nDiag = 0;
            if (x > fStart && y > 0 && snap5[(idx - w - 1) * 4 + 3] >= 160) nDiag++;
            if (x + 1 < fEnd && y > 0 && snap5[(idx - w + 1) * 4 + 3] >= 160) nDiag++;
            if (x > fStart && y + 1 < h && snap5[(idx + w - 1) * 4 + 3] >= 160) nDiag++;
            if (x + 1 < fEnd && y + 1 < h && snap5[(idx + w + 1) * 4 + 3] >= 160) nDiag++;
            if (nDiag > 0) {
              data[o] = or;
              data[o + 1] = og;
              data[o + 2] = ob;
              data[o + 3] = nDiag >= 2 ? 74 : 40;
            }
          }
        } else if (dist[idx] === 1) {
          // Harmonize leftover dark outer edge pixels into deeper team ink; never recolour colored art
          const r = snap5[o];
          const g = snap5[o + 1];
          const b = snap5[o + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          if (lum < 64 && chroma < 38) {
            data[o] = Math.round(r * 0.42 + dr * 0.58);
            data[o + 1] = Math.round(g * 0.42 + dg * 0.58);
            data[o + 2] = Math.round(b * 0.42 + db * 0.58);
          }
        }
      }
    }
  } else {
    // Neutral portraits & cards: delicate color-matched anti-aliased silhouette edge (no blue/red team tint)
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const idx = rowOff + x;
        const o = idx * 4;
        if (snap5[o + 3] >= 40) continue;

        const fStart = Math.floor(x / fw) * fw;
        const fEnd = Math.min(w, fStart + fw);
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let n4 = 0;

        if (x > fStart && snap5[o - 4 + 3] >= 160) {
          sr += snap5[o - 4];
          sg += snap5[o - 3];
          sb += snap5[o - 2];
          n4++;
        }
        if (x + 1 < fEnd && snap5[o + 4 + 3] >= 160) {
          sr += snap5[o + 4];
          sg += snap5[o + 5];
          sb += snap5[o + 6];
          n4++;
        }
        if (y > 0 && snap5[o - w * 4 + 3] >= 160) {
          const uo = o - w * 4;
          sr += snap5[uo];
          sg += snap5[uo + 1];
          sb += snap5[uo + 2];
          n4++;
        }
        if (y + 1 < h && snap5[o + w * 4 + 3] >= 160) {
          const lo = o + w * 4;
          sr += snap5[lo];
          sg += snap5[lo + 1];
          sb += snap5[lo + 2];
          n4++;
        }

        if (n4 > 0) {
          data[o] = Math.round((sr / n4) * 0.34 + 16);
          data[o + 1] = Math.round((sg / n4) * 0.34 + 14);
          data[o + 2] = Math.round((sb / n4) * 0.34 + 22);
          data[o + 3] = n4 >= 2 ? 155 : 112;
        }
      }
    }
  }
}

/** Backward-compatible helper alias */
export function softenSpriteImageData(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  variant: SpriteOutlineVariant = 'neutral',
  frameWidth?: number
): void {
  refineSpriteStripImageData(data, w, h, variant, frameWidth);
}

function buildRefinedSpriteCanvas(
  img: HTMLImageElement,
  variant: SpriteOutlineVariant,
  frameW?: number
): SpriteImageSource {
  if (typeof document === 'undefined') return img;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return img;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return img;
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, w, h);
    refineSpriteStripImageData(imageData.data, w, h, variant, frameW);
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  } catch {
    return img;
  }
}

/** Single reusable offscreen scratch canvas for white hit-flash overlays (0 startup GPU memory) */
let sharedFlashCanvas: HTMLCanvasElement | null = null;
let sharedFlashCtx: CanvasRenderingContext2D | null = null;

function notifyListeners(characterId?: string) {
  for (const cb of loadListeners) {
    try {
      cb(characterId);
    } catch {
      // ignore listener errors
    }
  }
}

/**
 * Renders a white silhouette of ONLY the single active sprite frame into a shared scratch canvas.
 * Called lazily only during active hitFlash > 0.05 in live combat, avoiding dozens of persistent
 * offscreen GPU canvases on mobile devices.
 */
export function getHitFlashFrameCanvas(
  img: SpriteImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || sw <= 0 || sh <= 0) return null;
  try {
    if (!sharedFlashCanvas) {
      sharedFlashCanvas = document.createElement('canvas');
      sharedFlashCtx = sharedFlashCanvas.getContext('2d');
    }
    if (!sharedFlashCanvas || !sharedFlashCtx) return null;
    const cw = Math.max(1, Math.ceil(sw));
    const ch = Math.max(1, Math.ceil(sh));
    if (sharedFlashCanvas.width !== cw || sharedFlashCanvas.height !== ch) {
      sharedFlashCanvas.width = cw;
      sharedFlashCanvas.height = ch;
    } else {
      sharedFlashCtx.globalCompositeOperation = 'source-over';
      sharedFlashCtx.clearRect(0, 0, cw, ch);
    }
    sharedFlashCtx.globalCompositeOperation = 'source-over';
    sharedFlashCtx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    sharedFlashCtx.globalCompositeOperation = 'source-in';
    sharedFlashCtx.fillStyle = '#ffffff';
    sharedFlashCtx.fillRect(0, 0, cw, ch);
    sharedFlashCtx.globalCompositeOperation = 'source-over';
    return sharedFlashCanvas;
  } catch {
    return null;
  }
}

function pumpImageQueue(): void {
  if (typeof Image === 'undefined') return;
  const maxConcurrent = getMaxConcurrentImageLoads();
  while (activeImageLoads < maxConcurrent && queuedRequests.length > 0) {
    const req = queuedRequests.shift()!;
    queuedKeySet.delete(req.cacheKey);
    if (loadedImages.has(req.cacheKey) || failedUrls.has(req.url)) {
      pendingKeys.delete(req.cacheKey);
      continue;
    }
    activeImageLoads += 1;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      activeImageLoads = Math.max(0, activeImageLoads - 1);
      pendingKeys.delete(req.cacheKey);
      const processed = req.softenOutlines
        ? buildRefinedSpriteCanvas(img, req.variant, req.frameW)
        : img;
      if (processed !== img) {
        img.onload = null;
        img.onerror = null;
        img.src = '';
      }
      storeLoadedImage(req.cacheKey, { image: processed });
      notifyListeners(cacheKeyToCharacterId.get(req.cacheKey));
      // Yield one tick before pumping next strip so mobile main thread stays responsive
      if (queuedRequests.length > 0) {
        setTimeout(pumpImageQueue, 0);
      }
    };
    img.onerror = () => {
      activeImageLoads = Math.max(0, activeImageLoads - 1);
      pendingKeys.delete(req.cacheKey);
      failedUrls.add(req.url);
      if (queuedRequests.length > 0) {
        setTimeout(pumpImageQueue, 0);
      }
    };
    img.src = req.url;
  }
}

function requestImage(
  url: string,
  characterId?: string,
  priority = false,
  softenOutlines = true,
  variant: SpriteOutlineVariant = 'neutral',
  frameW?: number
): LoadedStripAsset | null {
  const cacheKey = makeCacheKey(url, variant, softenOutlines);
  if (characterId) {
    cacheKeyToCharacterId.set(cacheKey, characterId);
  }
  const cached = loadedImages.get(cacheKey);
  if (cached) {
    // Refresh LRU position on active use
    loadedImages.delete(cacheKey);
    loadedImages.set(cacheKey, cached);
    return cached;
  }
  if (typeof Image === 'undefined' || pendingKeys.has(cacheKey) || failedUrls.has(url)) {
    return null;
  }
  pendingKeys.add(cacheKey);
  if (!queuedKeySet.has(cacheKey)) {
    queuedKeySet.add(cacheKey);
    const req: QueuedStripRequest = {
      cacheKey,
      url,
      variant,
      frameW,
      softenOutlines,
    };
    if (priority) {
      queuedRequests.unshift(req);
    } else {
      queuedRequests.push(req);
    }
  }
  pumpImageQueue();
  return null;
}

function clampEvo(evoLevel: number): 1 | 2 | 3 {
  const n = Math.max(1, Math.min(3, Math.round(evoLevel)));
  return n as 1 | 2 | 3;
}

function resolveAnimKey(
  state: AnimationState,
  moveSpeed: number,
  available: Partial<Record<ApprovedAnimKey, ApprovedStripMeta>>
): ApprovedAnimKey {
  if (state === 'death') return available.defeat ? 'defeat' : 'idle';
  if (state === 'hit') return available.hit ? 'hit' : 'idle';
  if (state === 'ability') {
    if (available.special) return 'special';
    if (available.attack) return 'attack';
    return 'idle';
  }
  if (state === 'attack') return available.attack ? 'attack' : 'idle';
  if (state === 'walk') {
    if (moveSpeed >= 90 && available.run) return 'run';
    return available.walk ? 'walk' : 'idle';
  }
  return 'idle';
}

function computeFrameIndex(
  animKey: ApprovedAnimKey,
  frameCount: number,
  animTime: number,
  actionAnimDuration: number,
  deathProgress?: number
): number {
  if (frameCount <= 1) return 0;
  if (animKey === 'defeat') {
    const p = Math.max(0, Math.min(1, deathProgress ?? Math.min(1, animTime / 0.72)));
    return Math.min(frameCount - 1, Math.floor(p * frameCount));
  }
  if (animKey === 'attack' || animKey === 'special') {
    const dur = Math.max(0.24, actionAnimDuration);
    const p = Math.max(0, Math.min(0.999, (animTime % dur) / dur));
    return Math.min(frameCount - 1, Math.floor(p * frameCount));
  }
  if (animKey === 'hit') {
    const dur = 0.24;
    const p = Math.max(0, Math.min(0.999, (animTime % dur) / dur));
    return Math.min(frameCount - 1, Math.floor(p * frameCount));
  }
  const fps = animKey === 'run' ? 12.5 : animKey === 'walk' ? 10.5 : 6.2;
  return Math.floor(Math.max(0, animTime) * fps) % frameCount;
}

function warmUnitFormCombatStrips(
  characterId: string,
  evo: 1 | 2 | 3,
  variant: SpriteOutlineVariant = 'neutral'
): void {
  const key = `${characterId}:${evo}:${variant}`;
  if (warmedForms.has(key)) return;
  const importedAsset = getImportedAssetForGameCharacter(characterId);
  if (importedAsset) {
    warmedForms.add(key);
    for (const state of ['idle', 'run', 'attack', 'death'] as const) {
      requestImage(
        `/assets/arkana-character-pack/sprites/${importedAsset.id}/${state}.webp`,
        characterId,
        false,
        false,
        variant,
        256
      );
    }
    return;
  }
  const entry = APPROVED_MAPPED_SPRITES[characterId];
  if (!entry) return;
  const form = entry.forms[evo];
  if (!form) return;
  warmedForms.add(key);
  for (const strip of Object.values(form.animations)) {
    if (strip) requestImage(strip.src, characterId, false, true, variant, strip.frameW);
  }
  if (form.vfxAttack) requestImage(form.vfxAttack.src, characterId, false, false);
  if (form.vfxSpecial) requestImage(form.vfxSpecial.src, characterId, false, false);
}


const IMPORTED_ANIMATION_STATE: Record<AnimationState, 'idle' | 'run' | 'attack' | 'death'> = {
  idle: 'idle',
  walk: 'run',
  attack: 'attack',
  ability: 'attack',
  hit: 'idle',
  death: 'death',
};

function getImportedFrameIndex(
  animation: { frameCount: number; fps: number; loop: boolean; durationMs: number },
  state: 'idle' | 'run' | 'attack' | 'death',
  animTime: number,
  actionAnimDuration: number,
  deathProgress?: number
): number {
  const count = Math.max(1, animation.frameCount);
  if (state === 'death') {
    const duration = Math.max(0.1, animation.durationMs / 1000);
    const progress = Math.max(0, Math.min(1, deathProgress ?? animTime / duration));
    return Math.min(count - 1, Math.floor(progress * count));
  }
  if (state === 'attack') {
    const duration = Math.max(0.24, animation.durationMs / 1000, actionAnimDuration);
    const progress = Math.max(0, Math.min(0.999, animTime / duration));
    return Math.min(count - 1, Math.floor(progress * count));
  }
  return Math.floor(Math.max(0, animTime) * Math.max(1, animation.fps)) % count;
}

function getImportedAnimatedFrame(
  characterId: string,
  state: AnimationState,
  animTime: number,
  actionAnimDuration: number,
  deathProgress: number | undefined,
  outlineVariant: SpriteOutlineVariant
): ApprovedFrameDrawSpec | null {
  const asset = getImportedAssetForGameCharacter(characterId);
  if (!asset) return null;
  const animationState = IMPORTED_ANIMATION_STATE[state];
  const animation = asset.animations[animationState];
  const url = `/assets/arkana-character-pack/sprites/${asset.id}/${animationState}.webp`;
  const loaded = requestImage(url, characterId, true, false, outlineVariant, 256);
  if (!loaded && animationState !== 'idle') {
    const idle = asset.animations.idle;
    const idleUrl = `/assets/arkana-character-pack/sprites/${asset.id}/idle.webp`;
    const idleLoaded = requestImage(idleUrl, characterId, true, false, outlineVariant, 256);
    if (idleLoaded) {
      const index = getImportedFrameIndex(idle, 'idle', animTime, actionAnimDuration);
      return {
        image: idleLoaded.image,
        sx: (index % 6) * 256,
        sy: Math.floor(index / 6) * 256,
        sw: 256,
        sh: 256,
        anchorX: 128,
        anchorY: 199.68,
        localHeight: 123,
        refFrameH: 256,
      };
    }
  }
  if (!loaded) return null;
  const index = getImportedFrameIndex(animation, animationState, animTime, actionAnimDuration, deathProgress);
  return {
    image: loaded.image,
    sx: (index % 6) * 256,
    sy: Math.floor(index / 6) * 256,
    sw: 256,
    sh: 256,
    anchorX: 128,
    anchorY: 199.68,
    localHeight: 123,
    refFrameH: 256,
  };
}

/**
 * Returns true if this roster character has verified approved artwork sprite strips integrated.
 */
export function hasCharacterSpriteAsset(characterId: string): boolean {
  return Boolean(getImportedAssetForGameCharacter(characterId) || APPROVED_MAPPED_SPRITES[characterId]);
}

/**
 * Returns all roster character IDs backed by verified approved sprite sheets.
 */
export function getRegisteredSpriteCharacterIds(): string[] {
  return Array.from(new Set([...Object.keys(APPROVED_MAPPED_SPRITES), ...getImportedGameCharacterIds(), ...getImportedMainHeroGameCharacterIds()]));
}

/**
 * Resolves the exact transparent PNG frame slice for a mapped unit across Lv.1–Lv.3
 * and all combat animation states. Triggers lazy loading on first access and falls back cleanly
 * to the decoded idle strip (matching the same team outline variant) until combat strips finish decoding.
 */
export function getApprovedAnimatedFrame(
  characterId: string,
  evoLevel: number,
  state: AnimationState,
  animTime: number,
  moveSpeed: number,
  actionAnimDuration = 0.42,
  deathProgress?: number,
  outlineVariant: SpriteOutlineVariant = 'neutral'
): ApprovedFrameDrawSpec | null {
  const importedAsset = getImportedAssetForGameCharacter(characterId);
  if (importedAsset) {
    // Imported identities must never silently fall back to the replaced legacy artwork.
    // A missing image stays on the renderer's procedural fallback until the supplied pack is installed.
    return getImportedAnimatedFrame(
      characterId, state, animTime, actionAnimDuration, deathProgress, outlineVariant
    );
  }

  const entry = APPROVED_MAPPED_SPRITES[characterId];
  if (!entry) return null;

  const evo = clampEvo(evoLevel);
  const form = entry.forms[evo];
  if (!form) return null;

  if (state !== 'idle') {
    warmUnitFormCombatStrips(characterId, evo, outlineVariant);
  }

  const animKey = resolveAnimKey(state, moveSpeed, form.animations);
  const strip = form.animations[animKey] ?? form.animations.idle;
  if (!strip) return null;

  const loaded = requestImage(strip.src, characterId, true, true, outlineVariant, strip.frameW);
  // Also warm the idle strip for the same variant if requesting another animation first
  const idleStrip = form.animations.idle;
  if (idleStrip && idleStrip.src !== strip.src) {
    requestImage(idleStrip.src, characterId, true, true, outlineVariant, idleStrip.frameW);
  }

  if (!loaded) {
    // Fallback to already-decoded idle strip of the SAME team outline variant
    if (idleStrip && idleStrip.src !== strip.src) {
      const idleLoaded = loadedImages.get(makeCacheKey(idleStrip.src, outlineVariant, true));
      if (idleLoaded) {
        const idx = computeFrameIndex('idle', idleStrip.frameCount, animTime, actionAnimDuration);
        return {
          image: idleLoaded.image,
          sx: idx * idleStrip.frameW,
          sy: 0,
          sw: idleStrip.frameW,
          sh: idleStrip.frameH,
          anchorX: idleStrip.anchorX,
          anchorY: idleStrip.anchorY,
          localHeight: entry.localHeight,
          refFrameH: idleStrip.frameH,
        };
      }
    }
    return null;
  }

  const frameIndex = computeFrameIndex(
    animKey,
    strip.frameCount,
    animTime,
    actionAnimDuration,
    deathProgress
  );

  const idleH = idleStrip?.frameH ?? strip.frameH;
  const effectiveRefH =
    animKey === 'idle' || animKey === 'defeat'
      ? idleH
      : Math.max(strip.frameH * 0.86, Math.min(strip.frameH * 1.12, strip.frameH * 0.72 + idleH * 0.28));

  return {
    image: loaded.image,
    sx: frameIndex * strip.frameW,
    sy: 0,
    sw: strip.frameW,
    sh: strip.frameH,
    anchorX: strip.anchorX,
    anchorY: strip.anchorY,
    localHeight: entry.localHeight,
    refFrameH: effectiveRefH,
  };
}

/**
 * Retrieves an extracted approved combat VFX sprite (e.g., Forest Druid rising ground vines,
 * Necromancer purple skull orb) for a mapped unit.
 */
export function getApprovedVfxSprite(
  characterId: string,
  evoLevel: number,
  kind: 'attack' | 'special'
): ApprovedVfxDrawSpec | null {
  const entry = APPROVED_MAPPED_SPRITES[characterId];
  if (!entry) return null;
  const form = entry.forms[clampEvo(evoLevel)];
  if (!form) return null;
  const meta = kind === 'special' ? form.vfxSpecial : form.vfxAttack;
  if (!meta) return null;
  const loaded = requestImage(meta.src, characterId, false, false);
  if (!loaded) return null;
  return { image: loaded.image, meta };
}

/**
 * Lightweight startup preload: warms only the HomeScreen hero showcase sprites immediately (neutral).
 */
const HOME_SHOWCASE_PRELOAD_IDS = [
  'dread_reaver',
  'frost_wolf',
];

export function preloadCharacterSprites(): void {
  if (typeof Image === 'undefined') return;
  for (const charId of HOME_SHOWCASE_PRELOAD_IDS) {
    const importedAsset = getImportedAssetForGameCharacter(charId);
    if (importedAsset) {
      requestImage(
        `/assets/arkana-character-pack/sprites/${importedAsset.id}/idle.webp`,
        charId,
        true,
        false,
        'neutral',
        256
      );
      continue;
    }
    const entry = APPROVED_MAPPED_SPRITES[charId];
    const form = entry?.forms[3] ?? entry?.forms[1];
    if (form?.animations.idle) {
      requestImage(form.animations.idle.src,charId,true,true,'neutral',form.animations.idle.frameW);
    }
  }
}

/**
 * Preloads Lv.1 combat strips for deployed squads through the concurrency-capped queue
 * using the specified team outline variant ('player' blue, 'ai' red, or 'neutral').
 */
export function preloadSquadBattleSprites(
  characterIds: string[],
  variant: SpriteOutlineVariant = 'neutral'
): void {
  if (typeof Image === 'undefined') return;
  const seen = new Set<string>();
  for (const id of characterIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    warmUnitFormCombatStrips(id, 1, variant);
  }
}

/**
 * Subscribes to sprite decode completions so static portrait canvases repaint immediately.
 * If filterCharacterId is provided, only invokes listener when that character's sprite finishes decoding.
 */
export function subscribeCharacterSpritesLoaded(
  listener: () => void,
  filterCharacterId?: string
): () => void {
  const wrapped = (loadedCharId?: string) => {
    if (filterCharacterId && loadedCharId && loadedCharId !== filterCharacterId) return;
    listener();
  };
  loadListeners.add(wrapped);
  return () => {
    loadListeners.delete(wrapped);
  };
}
