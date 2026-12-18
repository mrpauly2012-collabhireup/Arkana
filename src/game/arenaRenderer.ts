import { CHARACTER_MAP, getLevelVisualScale } from './roster';
import { drawCartoonUnit } from './characterRenderer';
import { getApprovedVfxSprite } from './characterSprites';
import { getArkanaAnimationDuration } from './arkanaCharacterAnimationManifest';
import { ArenaModeId, CombatUnit, CosmeticId, FloatingText, Projectile, ShopCosmeticId, StoryRegionId, VisualEffect } from './types';

export const ARENA_W = 640;
export const ARENA_H = 920;

export type ArenaBiomeTheme = StoryRegionId | 'colosseum';

export interface ArenaTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface ArenaViewportInsets {
  top?: number;
  bottom?: number;
}

export interface BattleCanvasRenderOptions {
  biomeTheme?: ArenaBiomeTheme;
  isLiveCombat?: boolean;
  arenaEnvironment?: 'colosseum';
  arenaMode?: ArenaModeId;
  landscapeView?: boolean;
  siegeRouteCount?: number;
  decorativeFeatureId?: ShopCosmeticId;
  characterSkinId?: ShopCosmeticId;
}

interface BiomeSkyPalette {
  top: string;
  mid: string;
  bottom: string;
  sunInner: string;
  sunOuter: string;
  cloudFill: string;
  particleColor: string;
  particleMode: 'mote' | 'snow' | 'ember' | 'spore' | 'star';
}

const BIOME_SKY_PALETTES: Record<ArenaBiomeTheme, BiomeSkyPalette> = {
  kingdoms_realm: {
    top: '#38bdf8',
    mid: '#7dd3fc',
    bottom: '#bae6fd',
    sunInner: 'rgba(254, 249, 195, 0.72)',
    sunOuter: 'rgba(254, 240, 138, 0.20)',
    cloudFill: 'rgba(255, 255, 255, 0.85)',
    particleColor: 'rgba(254, 249, 195, 0.65)',
    particleMode: 'mote',
  },
  forest_realm: {
    top: '#0ea5e9',
    mid: '#5eead4',
    bottom: '#bbf7d0',
    sunInner: 'rgba(236, 253, 245, 0.72)',
    sunOuter: 'rgba(134, 239, 172, 0.24)',
    cloudFill: 'rgba(240, 253, 244, 0.84)',
    particleColor: 'rgba(163, 230, 53, 0.72)',
    particleMode: 'spore',
  },
  swamp_realm: {
    top: '#0f766e',
    mid: '#2dd4bf',
    bottom: '#99f6e4',
    sunInner: 'rgba(217, 249, 157, 0.56)',
    sunOuter: 'rgba(94, 234, 212, 0.20)',
    cloudFill: 'rgba(204, 251, 241, 0.65)',
    particleColor: 'rgba(190, 242, 100, 0.72)',
    particleMode: 'spore',
  },
  desert_realm: {
    top: '#0284c7',
    mid: '#7dd3fc',
    bottom: '#fde68a',
    sunInner: 'rgba(254, 243, 199, 0.86)',
    sunOuter: 'rgba(251, 191, 36, 0.28)',
    cloudFill: 'rgba(255, 251, 235, 0.82)',
    particleColor: 'rgba(254, 240, 138, 0.72)',
    particleMode: 'mote',
  },
  volcano_realm: {
    top: '#7c2d12',
    mid: '#ea580c',
    bottom: '#fdba74',
    sunInner: 'rgba(254, 215, 170, 0.72)',
    sunOuter: 'rgba(239, 68, 68, 0.28)',
    cloudFill: 'rgba(254, 215, 170, 0.55)',
    particleColor: 'rgba(253, 224, 71, 0.88)',
    particleMode: 'ember',
  },
  frozen_realm: {
    top: '#0369a1',
    mid: '#38bdf8',
    bottom: '#e0f2fe',
    sunInner: 'rgba(224, 242, 254, 0.80)',
    sunOuter: 'rgba(125, 211, 252, 0.24)',
    cloudFill: 'rgba(240, 249, 255, 0.88)',
    particleColor: 'rgba(255, 255, 255, 0.88)',
    particleMode: 'snow',
  },
  arcane_realm: {
    top: '#312e81',
    mid: '#6366f1',
    bottom: '#a5f3fc',
    sunInner: 'rgba(224, 231, 255, 0.74)',
    sunOuter: 'rgba(56, 189, 248, 0.26)',
    cloudFill: 'rgba(224, 231, 255, 0.68)',
    particleColor: 'rgba(103, 232, 249, 0.85)',
    particleMode: 'star',
  },
  citadel_realm: {
    top: '#3b0764',
    mid: '#7e22ce',
    bottom: '#f0abfc',
    sunInner: 'rgba(250, 232, 255, 0.72)',
    sunOuter: 'rgba(192, 132, 252, 0.28)',
    cloudFill: 'rgba(245, 208, 254, 0.54)',
    particleColor: 'rgba(245, 208, 254, 0.88)',
    particleMode: 'star',
  },
  colosseum: {
    top: '#1d4ed8',
    mid: '#38bdf8',
    bottom: '#fde68a',
    sunInner: 'rgba(254, 249, 195, 0.82)',
    sunOuter: 'rgba(251, 191, 36, 0.26)',
    cloudFill: 'rgba(255, 255, 255, 0.86)',
    particleColor: 'rgba(254, 240, 138, 0.78)',
    particleMode: 'mote',
  },
};

// Reusable sorting buffers to eliminate per-frame array allocations during 60fps combat
const groundSortBuf: CombatUnit[] = [];
const airSortBuf: CombatUnit[] = [];
const compareUnitY = (a: CombatUnit, b: CombatUnit) => a.y - b.y;

// Cached sky gradients keyed by (width, height, theme)
let cachedSkyKey = '';
let cachedSkyGrad: CanvasGradient | null = null;
let cachedSunGrad: CanvasGradient | null = null;

// Pre-baked static floating island backdrop (renders ~160 static paths ONCE instead of 60x/sec)
const ISLAND_PAD_L = 150;
const ISLAND_PAD_T = 130;
const ISLAND_PAD_R = 150;
const ISLAND_PAD_B = 210;
let staticIslandCanvas: HTMLCanvasElement | null = null;

function getStaticIslandCanvas(): HTMLCanvasElement | null {
  if (staticIslandCanvas) return staticIslandCanvas;
  if (typeof document === 'undefined') return null;

  const cacheScale = typeof window !== 'undefined' && window.innerWidth < 768 ? 1.0 : 1.5;
  const logicalW = ARENA_W + ISLAND_PAD_L + ISLAND_PAD_R;
  const logicalH = ARENA_H + ISLAND_PAD_T + ISLAND_PAD_B;
  const off = document.createElement('canvas');
  off.width = Math.ceil(logicalW * cacheScale);
  off.height = Math.ceil(logicalH * cacheScale);
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.scale(cacheScale, cacheScale);
  octx.translate(ISLAND_PAD_L, ISLAND_PAD_T);
  drawStaticFloatingIslandGeometry(octx);
  staticIslandCanvas = off;
  return staticIslandCanvas;
}

export function computeArenaTransform(
  canvasW: number,
  canvasH: number,
  insets?: ArenaViewportInsets
): ArenaTransform {
  const isCompactViewport = canvasW < 540;
  const isShortLandscape = canvasH < 520 && canvasW > canvasH;
  const hasExplicitInsets = Boolean(
    insets && (insets.top !== undefined || insets.bottom !== undefined)
  );
  // Always keep playable arena cleanly framed between the top VS HUD and bottom controls
  const defaultTop = isShortLandscape
    ? Math.round(canvasH * 0.14)
    : isCompactViewport
      ? 96
      : 104;
  const defaultBottom = isShortLandscape ? Math.round(canvasH * 0.12) : 64;
  const safeTop = Math.max(0, hasExplicitInsets ? (insets?.top ?? 0) : defaultTop);
  const safeBottom = Math.max(0, hasExplicitInsets ? (insets?.bottom ?? 0) : defaultBottom);
  const availH = Math.max(240, canvasH - safeTop - safeBottom);
  const availW = Math.max(260, canvasW);

  // Fill mobile screen width cleanly without excessive empty borders; show island scenery on wider viewports
  const islandW = isCompactViewport ? ARENA_W + 4 : ARENA_W + 32;
  const islandH = isShortLandscape ? ARENA_H : isCompactViewport ? ARENA_H + 18 : ARENA_H + 28;
  const fitScale = Math.min(availW / islandW, availH / islandH);
  // A restrained camera zoom makes units and battlefield details easier to read.
  // Keep extra zoom subtle on compact and short-landscape screens to avoid clipping
  // important formations; wider portrait/desktop layouts receive a slightly closer view.
  const zoomFactor = isShortLandscape ? 1.02 : isCompactViewport ? 1.025 : 1.05;
  const scale = fitScale * zoomFactor;
  const offsetX = (canvasW - ARENA_W * scale) / 2;
  const offsetY = safeTop + (availH - ARENA_H * scale) / 2;
  return { scale, offsetX, offsetY };
}

export function renderBattleCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  units: CombatUnit[],
  projectiles: Projectile[],
  effects: VisualEffect[],
  floatingTexts: FloatingText[],
  showDamageNumbers: boolean,
  playerCosmeticId: CosmeticId = 'none',
  viewportInsets?: ArenaViewportInsets,
  renderOpts?: BattleCanvasRenderOptions
) {
  const biomeTheme: ArenaBiomeTheme = renderOpts?.biomeTheme ?? 'kingdoms_realm';
  const isLiveCombat = Boolean(renderOpts?.isLiveCombat);

  ctx.clearRect(0, 0, width, height);

  // 1. Biome-tinted cerulean/fantasy sky, sun glow & drifting clouds
  drawSkyAndClouds(ctx, width, height, time, biomeTheme);

  // Landscape view rotates the same live battlefield canvas; the combat simulation and
  // unit coordinates remain untouched. This keeps health, attacks and formations continuous.
  const landscapeView = Boolean(renderOpts?.landscapeView);
  let renderWidth = width;
  let renderHeight = height;
  ctx.save();
  if (landscapeView) {
    ctx.translate(width, 0);
    ctx.rotate(Math.PI / 2);
    renderWidth = height;
    renderHeight = width;
  }
  const tr = computeArenaTransform(renderWidth, renderHeight, viewportInsets);
  ctx.translate(tr.offsetX, tr.offsetY);
  ctx.scale(tr.scale, tr.scale);

  // Arena modes use broad, straight-edged battlefields. Story battles keep their floating-island environment.
  if (renderOpts?.arenaMode) {
    drawArenaBattlefield(ctx, time, renderOpts.arenaMode, biomeTheme, renderOpts.siegeRouteCount);
  } else if (renderOpts?.arenaEnvironment === 'colosseum') {
    drawColosseumEnvironment(ctx, time);
  } else {
    drawFloatingIslandEnvironment(ctx, time);
  }
  drawShopDecorativeFeatures(ctx, time, renderOpts?.decorativeFeatureId);

  // 3. Ground-level effects (telegraphs, poison pools, quake rings, summon portals, frost novas)
  for (let i = 0; i < effects.length; i++) {
    const fx = effects[i];
    if (
      fx.kind === 'telegraph_ring' ||
      fx.kind === 'telegraph_cone' ||
      fx.kind === 'poison_pool' ||
      fx.kind === 'quake_ring' ||
      fx.kind === 'summon_portal' ||
      fx.kind === 'frost_nova'
    ) {
      drawVisualEffect(ctx, fx);
    }
  }

  // 4. Depth-sorted Units using reusable buffers (zero per-frame array churn)
  groundSortBuf.length = 0;
  airSortBuf.length = 0;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.vanished) continue;
    if (u.isFlying) airSortBuf.push(u);
    else groundSortBuf.push(u);
  }
  groundSortBuf.sort(compareUnitY);
  airSortBuf.sort(compareUnitY);

  for (let i = 0; i < groundSortBuf.length; i++) {
    drawCombatUnitWithHud(ctx, groundSortBuf[i], time, playerCosmeticId, isLiveCombat, renderOpts?.characterSkinId);
  }
  for (let i = 0; i < airSortBuf.length; i++) {
    drawCombatUnitWithHud(ctx, airSortBuf[i], time, playerCosmeticId, isLiveCombat, renderOpts?.characterSkinId);
  }

  // 5. Projectiles
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (p.alive) drawProjectile(ctx, p);
  }

  // 6. Airborne / Impact Visual Effects
  for (let i = 0; i < effects.length; i++) {
    const fx = effects[i];
    if (
      fx.kind !== 'telegraph_ring' &&
      fx.kind !== 'telegraph_cone' &&
      fx.kind !== 'poison_pool' &&
      fx.kind !== 'quake_ring' &&
      fx.kind !== 'summon_portal' &&
      fx.kind !== 'frost_nova'
    ) {
      drawVisualEffect(ctx, fx);
    }
  }

  // 7. Damage & Heal Floating Indicators
  if (showDamageNumbers) {
    for (let i = 0; i < floatingTexts.length; i++) {
      drawFloatingText(ctx, floatingTexts[i]);
    }
  }

  // 8. Lightweight ambient biome particles (snowflakes, embers, firefly spores, astral motes)
  drawBiomeAmbientParticles(ctx, time, biomeTheme);

  ctx.restore();
}

const CLOUD_SEEDS = [
  { x: 0.12, y: 0.12, s: 1.0, spd: 8 },
  { x: 0.78, y: 0.16, s: 1.25, spd: 6 },
  { x: 0.25, y: 0.84, s: 1.4, spd: 5 },
  { x: 0.86, y: 0.76, s: 1.15, spd: 7 },
  { x: 0.52, y: 0.92, s: 1.5, spd: 4.5 },
  { x: 0.06, y: 0.5, s: 0.9, spd: 6.5 },
];

function drawSkyAndClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  theme: ArenaBiomeTheme
) {
  const pal = BIOME_SKY_PALETTES[theme] ?? BIOME_SKY_PALETTES.kingdoms_realm;
  const skyKey = `${Math.round(w)}x${Math.round(h)}:${theme}`;
  if (cachedSkyKey !== skyKey || !cachedSkyGrad || !cachedSunGrad) {
    cachedSkyKey = skyKey;
    const sg = ctx.createLinearGradient(0, 0, 0, h);
    sg.addColorStop(0, pal.top);
    sg.addColorStop(0.5, pal.mid);
    sg.addColorStop(1, pal.bottom);
    cachedSkyGrad = sg;

    const sun = ctx.createRadialGradient(
      w * 0.85,
      h * 0.12,
      10,
      w * 0.85,
      h * 0.12,
      Math.max(w, h) * 0.45
    );
    sun.addColorStop(0, pal.sunInner);
    sun.addColorStop(0.4, pal.sunOuter);
    sun.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cachedSunGrad = sun;
  }

  ctx.fillStyle = cachedSkyGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = cachedSunGrad;
  ctx.fillRect(0, 0, w, h);

  // Drifting fluffy cartoon clouds
  ctx.fillStyle = pal.cloudFill;
  for (let i = 0; i < CLOUD_SEEDS.length; i++) {
    const c = CLOUD_SEEDS[i];
    const cx = ((c.x * w + time * c.spd) % (w + 220)) - 110;
    const cy = c.y * h;
    drawCloud(ctx, cx, cy, 36 * c.s);
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x - r * 0.58, y + r * 0.12, r * 0.46, 0, Math.PI * 2);
  ctx.arc(x + r * 0.58, y + r * 0.14, r * 0.48, 0, Math.PI * 2);
  ctx.arc(x + r * 0.2, y - r * 0.22, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBiomeAmbientParticles(
  ctx: CanvasRenderingContext2D,
  time: number,
  theme: ArenaBiomeTheme
) {
  const pal = BIOME_SKY_PALETTES[theme];
  if (!pal) return;
  ctx.save();
  ctx.fillStyle = pal.particleColor;
  const count = pal.particleMode === 'snow' ? 18 : 12;
  for (let i = 0; i < count; i++) {
    const seed = i * 73.13;
    let px: number;
    let py: number;
    let r: number;
    if (pal.particleMode === 'snow') {
      px = ((seed * 19 + Math.sin(time * 1.1 + i) * 28 + time * 14) % (ARENA_W + 120)) - 60;
      py = ((seed * 29 + time * (42 + (i % 4) * 10)) % (ARENA_H + 80)) - 40;
      r = 2.0 + (i % 3) * 0.9;
    } else if (pal.particleMode === 'ember') {
      px = ((seed * 23 + Math.sin(time * 2.3 + i) * 20) % ARENA_W + ARENA_W) % ARENA_W;
      py = ARENA_H - (((seed * 17 + time * (38 + (i % 3) * 14)) % (ARENA_H + 60)) - 20);
      r = 1.9 + (i % 2) * 1.1;
    } else if (pal.particleMode === 'spore' || pal.particleMode === 'star') {
      px = ((seed * 27 + Math.sin(time * 0.8 + i * 1.7) * 26) % ARENA_W + ARENA_W) % ARENA_W;
      py = ((seed * 31 + Math.cos(time * 0.7 + i * 1.3) * 22) % ARENA_H + ARENA_H) % ARENA_H;
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 2.6 + i));
      ctx.globalAlpha = twinkle * 0.75;
      r = 2.0 + (i % 3) * 0.75;
    } else {
      px = ((seed * 21 + time * 9 + Math.sin(time + i) * 14) % (ARENA_W + 60)) - 30;
      py = ((seed * 37 + Math.cos(time * 0.6 + i) * 16) % ARENA_H + ARENA_H) % ARENA_H;
      ctx.globalAlpha = 0.28 + 0.25 * Math.sin(time * 1.8 + i);
      r = 2.1;
    }
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}


function drawShopDecorativeFeatures(ctx: CanvasRenderingContext2D, time: number, featureId?: ShopCosmeticId) {
  if (!featureId) return;
  ctx.save();
  if (featureId === 'decorative_lanterns') {
    const lanterns = [
      { x: 42, y: 255 }, { x: ARENA_W - 42, y: 330 },
      { x: 42, y: 610 }, { x: ARENA_W - 42, y: 690 },
    ];
    lanterns.forEach((lantern, index) => {
      const y = lantern.y + Math.sin(time * 0.8 + index * 1.7) * 7;
      ctx.globalAlpha = 0.7;
      const glow = ctx.createRadialGradient(lantern.x, y, 1, lantern.x, y, 25);
      glow.addColorStop(0, 'rgba(255, 220, 130, 0.55)');
      glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lantern.x, y, 25, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(lantern.x - 5, y - 8, 10, 16, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff7cc';
      ctx.fillRect(lantern.x - 2, y - 5, 4, 10);
    });
  } else if (featureId === 'decorative_runes') {
    for (const x of [34, ARENA_W - 34]) {
      for (const y of [260, 460, 660]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 0.12);
        ctx.globalAlpha = 0.42;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI / 4, Math.PI * 1.65); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
        ctx.moveTo(0, -8); ctx.lineTo(0, 8);
        ctx.moveTo(-6, -6); ctx.lineTo(6, 6);
        ctx.moveTo(6, -6); ctx.lineTo(-6, 6);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (featureId === 'decorative_fireflies') {
    for (let i = 0; i < 12; i++) {
      const x = i % 2 === 0 ? 28 + (i % 3) * 8 : ARENA_W - 28 - (i % 3) * 8;
      const baseY = 220 + (i * 73) % 520;
      const y = baseY + Math.sin(time * 1.4 + i * 1.7) * 10;
      const pulse = 0.45 + 0.45 * Math.sin(time * 2.2 + i);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = pulse * 0.32;
      ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
    }
  } else if (featureId === 'decorative_crystals') {
    for (const x of [32, ARENA_W - 32]) {
      for (const y of [300, 500, 700]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(time * 0.5 + y) * 0.06);
        ctx.fillStyle = '#67e8f9';
        ctx.strokeStyle = '#164e63';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -17); ctx.lineTo(11, -3); ctx.lineTo(7, 15); ctx.lineTo(-7, 15); ctx.lineTo(-11, -3); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cffafe';
        ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, 8); ctx.lineTo(-7, 15); ctx.lineTo(-11, -3); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

function drawArenaBattlefield(
  ctx: CanvasRenderingContext2D,
  time: number,
  mode: ArenaModeId,
  biome: ArenaBiomeTheme,
  siegeRouteCount = 1
) {
  const palettes: Record<ArenaModeId, { ground: string; light: string; dark: string; trim: string }> = {
    endless_survival: { ground: '#78964d', light: '#b7cf79', dark: '#405d35', trim: '#e8d18a' },
    boss_rush: { ground: '#9a7556', light: '#d6b58a', dark: '#594538', trim: '#f2c46d' },
    elite_gauntlet: { ground: '#777b91', light: '#b7b9ca', dark: '#393e59', trim: '#d9c7ff' },
    daily_challenge: { ground: '#6f9b6d', light: '#b7d49a', dark: '#3e674b', trim: '#f1df9b' },
    mutator_clash: { ground: '#625b91', light: '#a69bd1', dark: '#302b59', trim: '#74e5ef' },
    horde_mode: { ground: '#8b704b', light: '#c9a36b', dark: '#4e3b2d', trim: '#f0a34d' },
    king_of_hill: { ground: '#8c8b78', light: '#c9c2a0', dark: '#4a4c45', trim: '#e5c56e' },
    relic_hunt: { ground: '#a58a5b', light: '#dec58b', dark: '#655039', trim: '#f7df83' },
    rift_defence: { ground: '#596c83', light: '#9eb3c8', dark: '#303c58', trim: '#8de6ef' },
    mirror_match: { ground: '#668a9b', light: '#b1d1d8', dark: '#354f68', trim: '#f2e6bb' },
  };
  const p = palettes[mode];
  const fieldX = 22;
  const fieldY = 22;
  const fieldW = ARENA_W - 44;
  const fieldH = ARENA_H - 44;

  // Large rectangular ground plane with a strong, straight-edged perimeter.
  const ground = ctx.createLinearGradient(fieldX, fieldY, fieldX + fieldW, fieldY + fieldH);
  ground.addColorStop(0, p.light);
  ground.addColorStop(0.48, p.ground);
  ground.addColorStop(1, p.dark);
  ctx.fillStyle = '#342f36';
  ctx.fillRect(fieldX - 10, fieldY - 10, fieldW + 20, fieldH + 20);
  ctx.fillStyle = ground;
  ctx.fillRect(fieldX, fieldY, fieldW, fieldH);

  // Subtle terrain texture in broad, evenly spaced bands; the play area stays open.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = p.light;
  ctx.lineWidth = 2;
  for (let y = fieldY + 48; y < fieldY + fieldH - 24; y += 92) {
    ctx.beginPath();
    ctx.moveTo(fieldX + 8, y);
    ctx.lineTo(fieldX + fieldW - 8, y);
    ctx.stroke();
  }
  ctx.restore();

  if (mode === 'horde_mode') {
    const routes = Math.max(1, Math.min(3, siegeRouteCount));
    const starts = routes === 1 ? [320] : routes === 2 ? [116, 524] : [92, 320, 548];
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 55, 25, 0.42)';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.setLineDash([16, 12]);
    for (const startX of starts) {
      ctx.beginPath();
      ctx.moveTo(startX, fieldY + 10);
      ctx.bezierCurveTo(startX, 300, 320 + (startX - 320) * 0.45, 520, 320, 790);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255, 226, 160, 0.62)';
    ctx.lineWidth = 3;
    for (const startX of starts) {
      ctx.beginPath();
      ctx.moveTo(startX, fieldY + 10);
      ctx.bezierCurveTo(startX, 300, 320 + (startX - 320) * 0.45, 520, 320, 790);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Straight boundary walls, reinforced corners and long side rails.
  ctx.strokeStyle = '#292536';
  ctx.lineWidth = 9;
  ctx.strokeRect(fieldX, fieldY, fieldW, fieldH);
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 3;
  ctx.strokeRect(fieldX + 8, fieldY + 8, fieldW - 16, fieldH - 16);
  for (const x of [fieldX + 12, fieldX + fieldW - 12]) {
    for (const y of [fieldY + 12, fieldY + fieldH - 12]) {
      ctx.fillStyle = p.dark;
      ctx.fillRect(x - 10, y - 10, 20, 20);
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 10, y - 10, 20, 20);
    }
  }

  // A broad central marking and opposing deployment bands, not an enclosed arena.
  ctx.strokeStyle = 'rgba(35, 31, 43, 0.25)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(fieldX + 18, ARENA_H / 2);
  ctx.lineTo(fieldX + fieldW - 18, ARENA_H / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(fieldX + 18, fieldY + 22, fieldW - 36, 96);
  ctx.fillRect(fieldX + 18, fieldY + fieldH - 118, fieldW - 36, 96);

  // Mode-specific landmarks sit against the perimeter so they never obstruct formations.
  const drawBanner = (x: number, y: number, colour: string, flip = false) => {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = '#493a32';
    ctx.fillRect(-3, -20, 6, 48);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(25, -12);
    ctx.lineTo(22, 12);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#292536';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };
  drawBanner(fieldX + 30, fieldY + 32, p.trim);
  drawBanner(fieldX + fieldW - 30, fieldY + 32, p.trim, true);
  drawBanner(fieldX + 30, fieldY + fieldH - 32, p.trim);
  drawBanner(fieldX + fieldW - 30, fieldY + fieldH - 32, p.trim, true);

  if (mode === 'king_of_hill') {
    // Fortress approach: straight stone ramparts and gate markings at the far edge.
    ctx.fillStyle = 'rgba(48, 47, 43, 0.58)';
    ctx.fillRect(fieldX + 62, fieldY + 20, fieldW - 124, 18);
    for (let x = fieldX + 78; x < fieldX + fieldW - 70; x += 54) {
      ctx.fillRect(x, fieldY + 10, 24, 20);
    }
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 5;
    ctx.strokeRect(fieldX + 84, fieldY + 58, fieldW - 168, 42);
  } else if (mode === 'relic_hunt') {
    // Ancient ruin columns and a rectangular treasure dais at midfield.
    ctx.fillStyle = 'rgba(77, 55, 35, 0.5)';
    for (const x of [fieldX + 34, fieldX + fieldW - 46]) {
      ctx.fillRect(x, ARENA_H / 2 - 88, 12, 176);
      ctx.fillRect(x - 6, ARENA_H / 2 - 92, 24, 10);
      ctx.fillRect(x - 6, ARENA_H / 2 + 82, 24, 10);
    }
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 4;
    ctx.strokeRect(ARENA_W / 2 - 58, ARENA_H / 2 - 42, 116, 84);
  } else if (mode === 'rift_defence' || mode === 'mutator_clash') {
    // Rift energy gates on the outer flanks; keep the centre lane clear.
    for (const y of [ARENA_H * 0.34, ARENA_H * 0.66]) {
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 5;
      ctx.strokeRect(fieldX + 16, y - 30, 22, 60);
      ctx.strokeRect(fieldX + fieldW - 38, y - 30, 22, 60);
      ctx.fillStyle = 'rgba(80, 220, 255, 0.22)';
      ctx.fillRect(fieldX + 20, y - 24, 14, 48);
      ctx.fillRect(fieldX + fieldW - 34, y - 24, 14, 48);
    }
  } else if (mode === 'horde_mode') {
    // Horde barricades are placed beyond the deployment zones, not across the field.
    ctx.fillStyle = 'rgba(57, 42, 31, 0.55)';
    for (let i = 0; i < 5; i++) {
      const x = fieldX + 76 + i * 104;
      ctx.fillRect(x, fieldY + 54, 42, 8);
      ctx.fillRect(x, fieldY + fieldH - 62, 42, 8);
    }
  } else if (mode === 'mirror_match') {
    // Mirrored standards and perfectly symmetric deployment markings.
    ctx.strokeStyle = p.trim;
    ctx.lineWidth = 4;
    ctx.strokeRect(fieldX + 54, fieldY + 132, fieldW - 108, 8);
    ctx.strokeRect(fieldX + 54, fieldY + fieldH - 140, fieldW - 108, 8);
  } else if (mode === 'boss_rush') {
    // A broad champion's sigil at the centre, scaled to stay clear of unit sprites.
    ctx.strokeStyle = 'rgba(255, 225, 150, 0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(ARENA_W / 2 - 52, ARENA_H / 2 - 52, 104, 104);
    ctx.beginPath();
    ctx.moveTo(ARENA_W / 2 - 22, ARENA_H / 2);
    ctx.lineTo(ARENA_W / 2 + 22, ARENA_H / 2);
    ctx.moveTo(ARENA_W / 2, ARENA_H / 2 - 22);
    ctx.lineTo(ARENA_W / 2, ARENA_H / 2 + 22);
    ctx.stroke();
  } else if (mode === 'elite_gauntlet') {
    // Trial lanes are indicated by straight guide lines.
    ctx.strokeStyle = 'rgba(235, 230, 255, 0.25)';
    ctx.lineWidth = 3;
    for (const x of [ARENA_W / 2 - 96, ARENA_W / 2 + 96]) {
      ctx.beginPath();
      ctx.moveTo(x, fieldY + 126);
      ctx.lineTo(x, fieldY + fieldH - 126);
      ctx.stroke();
    }
  } else if (mode === 'daily_challenge') {
    // Daily challenge gets a simple ceremonial start/finish line.
    ctx.fillStyle = 'rgba(255, 246, 190, 0.3)';
    ctx.fillRect(fieldX + 24, fieldY + 132, fieldW - 48, 6);
    ctx.fillRect(fieldX + 24, fieldY + fieldH - 138, fieldW - 48, 6);
  } else {
    // Endless survival gets long, open Realm-ground markings.
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    ctx.strokeRect(fieldX + 42, fieldY + 42, fieldW - 84, fieldH - 84);
  }

  // Light animated dust/magic flecks make the ground feel alive without clutter.
  ctx.fillStyle = p.trim;
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 18; i++) {
    const x = fieldX + 54 + ((i * 97 + time * (mode === 'rift_defence' ? 8 : 3)) % (fieldW - 108));
    const y = fieldY + 150 + ((i * 137) % (fieldH - 300));
    ctx.beginPath();
    ctx.arc(x, y, 1.8 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawColosseumEnvironment(ctx: CanvasRenderingContext2D, time: number) {
  const cx = ARENA_W / 2;
  const cy = ARENA_H / 2;

  // Vast stone stadium shell and tiered spectator stands.
  const outer = ctx.createLinearGradient(0, 0, ARENA_W, ARENA_H);
  outer.addColorStop(0, '#b8a58a');
  outer.addColorStop(0.48, '#75634f');
  outer.addColorStop(1, '#493b35');
  ctx.fillStyle = outer;
  ctx.strokeStyle = '#30251f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 318, 452, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Concentric seating tiers, kept outside the fighting floor.
  for (let tier = 0; tier < 5; tier++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 298 - tier * 13, 430 - tier * 17, 0, 0, Math.PI * 2);
    ctx.strokeStyle = tier % 2 === 0 ? '#e8d4ad' : '#8f765b';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 291 - tier * 13, 423 - tier * 17, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(40, 28, 22, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Small colourful spectator pennants and crowd dots around the tiers.
  const crowdColours = ['#dc2626', '#2563eb', '#facc15', '#f8fafc', '#16a34a', '#9333ea'];
  for (let i = 0; i < 108; i++) {
    const angle = (i / 108) * Math.PI * 2;
    const rx = 272 + Math.sin(i * 2.1) * 7;
    const ry = 399 + Math.cos(i * 1.7) * 8;
    ctx.fillStyle = crowdColours[i % crowdColours.length];
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry, 2.8 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grand gate at the far end and a matching lower entrance.
  const gate = (x: number, y: number, flip: boolean) => {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.rotate(Math.PI);
    ctx.fillStyle = '#5b4637';
    ctx.strokeStyle = '#2d211b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-78, -28, 156, 76, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.roundRect(-45, -20, 90, 58, 38);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -26); ctx.lineTo(-13, -48); ctx.lineTo(0, -31);
    ctx.lineTo(13, -48); ctx.lineTo(24, -26);
    ctx.stroke();
    ctx.restore();
  };
  gate(cx, 36, false);
  gate(cx, ARENA_H - 36, true);

  // Huge circular sandy fighting floor with a broad stone boundary.
  ctx.fillStyle = '#5c4635';
  ctx.strokeStyle = '#30251f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 238, 346, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const sand = ctx.createRadialGradient(cx - 45, cy - 80, 25, cx, cy, 390);
  sand.addColorStop(0, '#f9df9a');
  sand.addColorStop(0.65, '#e9bd70');
  sand.addColorStop(1, '#c78c49');
  ctx.fillStyle = sand;
  ctx.strokeStyle = '#8b5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 226, 334, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inlaid concentric markings and a central crown medallion.
  ctx.strokeStyle = 'rgba(133, 83, 35, 0.42)';
  ctx.lineWidth = 3;
  for (let ring = 0; ring < 3; ring++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 72 + ring * 48, 108 + ring * 70, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 226, 150, 0.55)';
  ctx.strokeStyle = '#a66b2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 43, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b7791f';
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy + 13);
  ctx.lineTo(cx - 18, cy - 15);
  ctx.lineTo(cx - 5, cy - 2);
  ctx.lineTo(cx, cy - 22);
  ctx.lineTo(cx + 8, cy - 2);
  ctx.lineTo(cx + 20, cy - 15);
  ctx.lineTo(cx + 25, cy + 13);
  ctx.closePath();
  ctx.fill();

  // Animated braziers at the four cardinal points.
  const flicker = Math.sin(time * 8) * 2;
  for (const [x, y] of [[cx, 112], [cx, ARENA_H - 112], [cx - 205, cy], [cx + 205, cy]]) {
    ctx.fillStyle = '#59402d';
    ctx.strokeStyle = '#2d211b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 7, 18, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(x, y - 12 - flicker, 7, 13 + flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(x, y - 12 - flicker, 3, 7 + flicker * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Coloured royal banners on the inner stadium rim.
  for (const [x, y, colour] of [
    [cx - 286, cy - 190, '#dc2626'],
    [cx + 286, cy - 190, '#2563eb'],
    [cx - 286, cy + 190, '#2563eb'],
    [cx + 286, cy + 190, '#dc2626'],
  ] as Array<[number, number, string]>) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x - 3, y - 22, 6, 58);
    ctx.fillStyle = colour;
    ctx.strokeStyle = '#3b2418';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 20); ctx.lineTo(x + 30, y - 12); ctx.lineTo(x + 27, y + 20); ctx.lineTo(x, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawFloatingIslandEnvironment(ctx: CanvasRenderingContext2D, time: number) {
  const cx = ARENA_W / 2;

  // --- DISTANT FLOATING CASTLE ISLANDS IN SKY (animated bobbing) ---
  drawCastleIslet(ctx, -108, -72 + Math.sin(time * 0.9) * 4, 0.92);
  drawCastleIslet(ctx, ARENA_W + 104, -58 + Math.sin(time * 0.8 + 1.5) * 4, 0.85);
  drawCastleIslet(ctx, ARENA_W + 102, ARENA_H + 86 + Math.sin(time * 1.1 + 2.4) * 3.5, 0.68);

  // --- PRE-BAKED STATIC FLOATING ISLAND (1 single GPU blit instead of ~160 paths/frame) ---
  const cached = getStaticIslandCanvas();
  if (cached) {
    const logicalW = ARENA_W + ISLAND_PAD_L + ISLAND_PAD_R;
    const logicalH = ARENA_H + ISLAND_PAD_T + ISLAND_PAD_B;
    ctx.drawImage(cached, -ISLAND_PAD_L, -ISLAND_PAD_T, logicalW, logicalH);
  } else {
    drawStaticFloatingIslandGeometry(ctx);
  }

  // --- ANIMATED FLOATING ROCK SHARDS BELOW CLIFF ---
  drawFloatingShard(ctx, cx - 84, ARENA_H + 148 + Math.sin(time * 2.1) * 3, 14);
  drawFloatingShard(ctx, cx + 115, ARENA_H + 132 + Math.sin(time * 1.8 + 1) * 3, 11);
  drawFloatingShard(ctx, -64, ARENA_H + 108 + Math.sin(time * 2.3 + 2) * 2.5, 9);

  // --- THREE CASCADING WATERFALLS PLUNGING OFF THE CLIFF EDGES ---
  drawWaterfall(ctx, 26, ARENA_H + 46, 28, 128, time + 0.5);
  drawWaterfall(ctx, ARENA_W - 82, ARENA_H + 42, 42, 145, time);
  drawWaterfall(ctx, ARENA_W + 44, ARENA_H - 18, 22, 118, time + 1.3);

  // --- CORNER STONE FIRE BRAZIER PILLARS (flickering flames!) ---
  drawStoneBrazier(ctx, 18, 22, time);
  drawStoneBrazier(ctx, ARENA_W - 18, 22, time + 0.7);
  drawStoneBrazier(ctx, 18, ARENA_H - 22, time + 1.4);
  drawStoneBrazier(ctx, ARENA_W - 18, ARENA_H - 22, time + 2.1);

  // --- CHEERING SPECTATOR GRANDSTANDS ---
  drawSpectatorStand(ctx, -74, ARENA_H * 0.18, 60, 210, '#dc2626', '#fef2f2', time);
  drawTopGrandstand(ctx, cx - 126, -74, 236, 54, time);

  // --- WAVING ROYAL BANNERS ---
  drawBannerFlag(ctx, -20, -28, '#dc2626', time);
  drawBannerFlag(ctx, ARENA_W + 22, -26, '#1d4ed8', time + 1.0);
  drawBannerFlag(ctx, -22, ARENA_H + 14, '#1d4ed8', time + 0.5);
}

function drawStaticFloatingIslandGeometry(ctx: CanvasRenderingContext2D) {
  const cx = ARENA_W / 2;

  // --- FLOATING ISLAND FACETED ROCKY CLIFF UNDERSIDE ---
  ctx.save();
  const cliffGrad = ctx.createLinearGradient(0, ARENA_H - 40, 0, ARENA_H + 178);
  cliffGrad.addColorStop(0, '#78716c');
  cliffGrad.addColorStop(0.45, '#57534e');
  cliffGrad.addColorStop(1, '#3b3754');
  ctx.fillStyle = cliffGrad;
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-88, 120);
  ctx.lineTo(-98, ARENA_H - 6);
  ctx.lineTo(-52, ARENA_H + 88);
  ctx.lineTo(-10, ARENA_H + 124);
  ctx.lineTo(cx - 48, ARENA_H + 158);
  ctx.lineTo(cx + 18, ARENA_H + 174);
  ctx.lineTo(cx + 96, ARENA_H + 136);
  ctx.lineTo(ARENA_W + 46, ARENA_H + 92);
  ctx.lineTo(ARENA_W + 96, ARENA_H - 16);
  ctx.lineTo(ARENA_W + 84, 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const facets: Array<{ pts: Array<[number, number]>; fill: string }> = [
    {
      pts: [
        [-94, ARENA_H - 12],
        [-52, ARENA_H + 88],
        [-14, ARENA_H + 46],
        [-58, ARENA_H - 22],
      ],
      fill: '#a8a29e',
    },
    {
      pts: [
        [-52, ARENA_H + 88],
        [-10, ARENA_H + 124],
        [44, ARENA_H + 62],
        [-14, ARENA_H + 46],
      ],
      fill: '#78716c',
    },
    {
      pts: [
        [44, ARENA_H + 62],
        [cx - 48, ARENA_H + 158],
        [cx + 18, ARENA_H + 174],
        [cx + 22, ARENA_H + 74],
      ],
      fill: '#9ca3af',
    },
    {
      pts: [
        [cx + 22, ARENA_H + 74],
        [cx + 18, ARENA_H + 174],
        [cx + 96, ARENA_H + 136],
        [ARENA_W - 70, ARENA_H + 58],
      ],
      fill: '#64748b',
    },
    {
      pts: [
        [ARENA_W - 70, ARENA_H + 58],
        [cx + 96, ARENA_H + 136],
        [ARENA_W + 46, ARENA_H + 92],
        [ARENA_W + 92, ARENA_H - 14],
        [ARENA_W + 30, ARENA_H + 16],
      ],
      fill: '#475569',
    },
  ];
  for (const f of facets) {
    ctx.fillStyle = f.fill;
    ctx.beginPath();
    f.pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // --- MAIN LUSH EMERALD-LIME GRASS PLATEAU ---
  ctx.save();
  const grassGrad = ctx.createLinearGradient(0, -72, 0, ARENA_H + 75);
  grassGrad.addColorStop(0, '#a3e635');
  grassGrad.addColorStop(0.45, '#65a30d');
  grassGrad.addColorStop(1, '#4d7c0f');
  ctx.fillStyle = grassGrad;
  ctx.strokeStyle = '#365314';
  ctx.lineWidth = 3.5;

  ctx.beginPath();
  ctx.moveTo(36, -72);
  ctx.quadraticCurveTo(cx, -104, ARENA_W - 36, -72);
  ctx.quadraticCurveTo(ARENA_W + 100, -34, ARENA_W + 90, 122);
  ctx.lineTo(ARENA_W + 96, ARENA_H - 32);
  ctx.quadraticCurveTo(ARENA_W + 84, ARENA_H + 54, ARENA_W - 34, ARENA_H + 66);
  ctx.quadraticCurveTo(cx, ARENA_H + 86, 34, ARENA_H + 66);
  ctx.quadraticCurveTo(-84, ARENA_H + 54, -94, ARENA_H - 32);
  ctx.lineTo(-88, 122);
  ctx.quadraticCurveTo(-98, -34, 36, -72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(217, 249, 157, 0.34)';
  ctx.beginPath();
  ctx.roundRect(-58, -40, ARENA_W + 116, ARENA_H + 74, 52);
  ctx.fill();
  ctx.restore();

  // Sparkling blue stream pools feeding the waterfalls
  ctx.save();
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ARENA_W - 82, ARENA_H + 40, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(26, ARENA_H + 44, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // --- CENTRAL WARM GOLDEN-TAN SANDY BATTLEGROUND ---
  ctx.save();
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.roundRect(12, 12, ARENA_W - 24, ARENA_H - 24, 34);
  ctx.fill();

  const sandGrad = ctx.createRadialGradient(
    cx,
    ARENA_H * 0.48,
    40,
    cx,
    ARENA_H * 0.5,
    Math.max(ARENA_W, ARENA_H) * 0.6
  );
  sandGrad.addColorStop(0, '#fde68a');
  sandGrad.addColorStop(0.55, '#f6c978');
  sandGrad.addColorStop(1, '#e4ae5c');
  ctx.fillStyle = sandGrad;
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(16, 16, ARENA_W - 32, ARENA_H - 32, 30);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(180, 118, 42, 0.22)';
  const pebbles: Array<[number, number, number]> = [
    [ARENA_W * 0.13, ARENA_H * 0.14, 5],
    [ARENA_W * 0.85, ARENA_H * 0.18, 4.8],
    [ARENA_W * 0.18, ARENA_H * 0.44, 4.5],
    [ARENA_W * 0.84, ARENA_H * 0.52, 5.2],
    [ARENA_W * 0.21, ARENA_H * 0.82, 5.5],
    [ARENA_W * 0.81, ARENA_H * 0.85, 4.5],
    [ARENA_W * 0.34, ARENA_H * 0.34, 4.2],
    [ARENA_W * 0.68, ARENA_H * 0.66, 4.4],
  ];
  for (const [px, py, pr] of pebbles) {
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.4, pr * 0.85, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEmbossedSandCrest(ctx, cx, ARENA_H / 2);

  // Subtle tactical staging zones (top AI crimson tint, bottom Player sapphire tint)
  ctx.fillStyle = 'rgba(220, 38, 38, 0.065)';
  ctx.beginPath();
  ctx.roundRect(44, 38, ARENA_W - 88, 178, 22);
  ctx.fill();
  ctx.fillStyle = 'rgba(37, 99, 235, 0.065)';
  ctx.beginPath();
  ctx.roundRect(44, ARENA_H - 216, ARENA_W - 88, 178, 22);
  ctx.fill();
  ctx.restore();

  // --- WOODEN POST-AND-RAIL ARENA FENCING ---
  drawWoodenFenceRow(ctx, 48, 11, ARENA_W - 48, 11);
  drawWoodenFenceRow(ctx, 48, ARENA_H - 11, ARENA_W - 48, ARENA_H - 11);
  drawWoodenFenceRow(ctx, 11, 62, 11, ARENA_H - 62);
  drawWoodenFenceRow(ctx, ARENA_W - 11, 62, ARENA_W - 11, ARENA_H - 62);

  // --- ROYAL PAVILION TENTS, WATCHTOWERS & LION BANNERS ---
  drawRoyalPavilionTent(ctx, ARENA_W + 34, 62, '#1d4ed8', '#facc15', true);
  drawRoyalPavilionTent(ctx, ARENA_W + 46, ARENA_H - 175, '#1d4ed8', '#facc15', false);
  drawStripedWarTent(ctx, -44, ARENA_H - 122);

  drawWatchtowerWithBanner(ctx, ARENA_W - 22, -32);
  drawWatchtowerWithBanner(ctx, ARENA_W + 52, ARENA_H * 0.34);
  drawWatchtowerWithBanner(ctx, -56, 54);

  // --- TREES, PINE EVERGREENS, BOULDERS, WILDFLOWERS & CRATES ---
  const leafyTrees = [
    { x: -64, y: -26, s: 1.0 },
    { x: 128, y: -50, s: 0.85 },
    { x: ARENA_W + 60, y: ARENA_H * 0.5, s: 0.98 },
    { x: cx + 10, y: ARENA_H + 42, s: 1.05 },
  ];
  for (const tr of leafyTrees) {
    drawCartoonTree(ctx, tr.x, tr.y, tr.s);
  }

  const pines = [
    { x: -62, y: ARENA_H - 22, s: 0.95 },
    { x: -46, y: ARENA_H + 12, s: 0.85 },
    { x: ARENA_W + 58, y: -12, s: 0.92 },
    { x: ARENA_W + 62, y: ARENA_H - 68, s: 0.9 },
  ];
  for (const p of pines) {
    drawPineTree(ctx, p.x, p.y, p.s);
  }

  drawStoneBoulder(ctx, cx - 96, ARENA_H + 46, 1.0);
  drawStoneBoulder(ctx, ARENA_W - 36, ARENA_H + 34, 0.85);
  drawStoneBoulder(ctx, -56, ARENA_H * 0.54, 0.92);

  const flowerClusters = [
    { x: -34, y: ARENA_H * 0.49, c: '#f472b6' },
    { x: -30, y: ARENA_H * 0.64, c: '#facc15' },
    { x: ARENA_W * 0.22, y: ARENA_H + 34, c: '#ffffff' },
    { x: ARENA_W * 0.36, y: ARENA_H + 42, c: '#f97316' },
    { x: ARENA_W * 0.68, y: ARENA_H + 34, c: '#facc15' },
    { x: ARENA_W + 28, y: ARENA_H * 0.58, c: '#f472b6' },
    { x: 38, y: -36, c: '#facc15' },
  ];
  for (const f of flowerClusters) {
    drawFlowerBush(ctx, f.x, f.y, f.c);
  }

  drawCrateCluster(ctx, ARENA_W + 20, ARENA_H * 0.2);
  drawCrateCluster(ctx, ARENA_W + 24, ARENA_H - 102);
  drawCrateCluster(ctx, -20, ARENA_H + 16);
}

function drawCastleIslet(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.globalAlpha = 0.86;
  // Floating rocky cone
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(-12, 34);
  ctx.lineTo(4, 42);
  ctx.lineTo(24, 24);
  ctx.lineTo(34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Green islet grass cap
  ctx.fillStyle = '#65a30d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Distant Fantasy Castle Towers
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-16, -24, 12, 22);
  ctx.fillRect(-4, -30, 10, 28);
  ctx.fillRect(6, -22, 10, 20);
  ctx.strokeRect(-16, -24, 12, 22);
  ctx.strokeRect(-4, -30, 10, 28);
  ctx.strokeRect(6, -22, 10, 20);

  // Red & blue spire roofs
  const drawSpire = (sx: number, sy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sx - w / 2, sy);
    ctx.lineTo(sx, sy - h);
    ctx.lineTo(sx + w / 2, sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  drawSpire(-10, -24, 15, 13, '#dc2626');
  drawSpire(1, -30, 14, 15, '#2563eb');
  drawSpire(11, -22, 13, 12, '#dc2626');
  ctx.restore();
}

function drawFloatingShard(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.2);
  ctx.lineTo(0, -r * 0.65);
  ctx.lineTo(r * 0.9, -r * 0.1);
  ctx.lineTo(r * 0.2, r);
  ctx.lineTo(-r * 0.55, r * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#84cc16';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.3, r * 0.72, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmbossedSandCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(180, 118, 42, 0.16)';
  ctx.strokeStyle = 'rgba(180, 118, 42, 0.22)';
  ctx.lineWidth = 3;

  // Outer carved shield silhouette
  ctx.beginPath();
  ctx.moveTo(-64, -52);
  ctx.quadraticCurveTo(0, -72, 64, -52);
  ctx.lineTo(56, 8);
  ctx.quadraticCurveTo(38, 56, 0, 76);
  ctx.quadraticCurveTo(-38, 56, -56, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner embossed winged crown / diamond sigil
  ctx.fillStyle = 'rgba(254, 243, 199, 0.34)';
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(24, -14);
  ctx.lineTo(44, -22);
  ctx.lineTo(22, 16);
  ctx.lineTo(0, 48);
  ctx.lineTo(-22, 16);
  ctx.lineTo(-44, -22);
  ctx.lineTo(-24, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStoneBrazier(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  ctx.save();
  ctx.translate(x, y);

  // Warm ambient firelight glow
  const glowR = 26 + Math.sin(time * 9) * 3;
  const glow = ctx.createRadialGradient(0, -14, 2, 0, -14, glowR);
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
  glow.addColorStop(0.5, 'rgba(251, 146, 60, 0.26)');
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -14, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Stone pedestal pillar
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-10, -8, 20, 18, 3);
  ctx.fill();
  ctx.stroke();

  // Iron brazier bowl
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-12, -13, 24, 7, 2);
  ctx.fill();
  ctx.stroke();

  // Flickering layered cartoon fire
  const flick = Math.sin(time * 13) * 2.5;
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(-8, -12);
  ctx.quadraticCurveTo(-9, -24, flick * 0.6, -29 - Math.abs(flick) * 0.4);
  ctx.quadraticCurveTo(9, -23, 8, -12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-4.5, -12);
  ctx.quadraticCurveTo(-4, -19, flick * 0.4, -23);
  ctx.quadraticCurveTo(4, -19, 4.5, -12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWaterfall(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number) {
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#7dd3fc');
  grad.addColorStop(1, 'rgba(224, 242, 254, 0.12)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, w, h, 8);
  ctx.fill();

  // Animated sparkling foam streaks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 3; i++) {
    const sx = x - w * 0.28 + i * (w * 0.28);
    const offset = (time * 95 + i * 34) % (h - 24);
    ctx.beginPath();
    ctx.moveTo(sx, y + offset);
    ctx.lineTo(sx, y + offset + 24);
    ctx.stroke();
  }

  // Crest foam & bottom cloud mist
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  const puff = Math.sin(time * 4.2) * 2.5;
  ctx.beginPath();
  ctx.arc(x - w * 0.26, y + 3, 6.5 + puff * 0.4, 0, Math.PI * 2);
  ctx.arc(x + w * 0.22, y + 4, 7.5 - puff * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(x - w * 0.22, y + h - 8, 12 + puff, 0, Math.PI * 2);
  ctx.arc(x + w * 0.22, y + h - 6, 13 - puff, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWoodenFenceRow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.save();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - 1);
  ctx.lineTo(x2, y2 - 1);
  ctx.stroke();

  const dist = Math.hypot(x2 - x1, y2 - y1);
  const count = Math.max(3, Math.floor(dist / 36));
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= count; i++) {
    const px = x1 + ((x2 - x1) * i) / count;
    const py = y1 + ((y2 - y1) * i) / count;
    ctx.beginPath();
    ctx.roundRect(px - 4, py - 4, 8, 8, 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpectatorStand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stripeA: string,
  stripeB: string,
  time: number
) {
  ctx.save();
  // Stone & timber base deck
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x + 12, y, w - 12, h, 7);
  ctx.fill();
  ctx.stroke();

  // Tiered cheering cartoon spectators
  const crowdColors = ['#f59e0b', '#38bdf8', '#f43f5e', '#4ade80', '#a855f7'];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 9; i++) {
      const bounce = Math.abs(Math.sin(time * 5.2 + i * 1.3 + row)) * 2.5;
      const sx = x + 30 + row * 12;
      const sy = y + 14 + i * 17.5 - bounce;
      ctx.fillStyle = crowdColors[(i + row * 2) % crowdColors.length];
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(sx, sy - 3.6, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Striped Awning Canopy
  const stripes = 8;
  const sh = h / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(x, y + i * sh, 26, sh + 0.5);
  }
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 26, h);
  ctx.restore();
}

function drawTopGrandstand(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number) {
  ctx.save();
  // Stone base wall + wooden bleacher deck
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y + 34, w, h - 26, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#451a03';
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 16, w - 8, h - 26, 6);
  ctx.fill();
  ctx.stroke();

  // Cheering crowd
  const colors = ['#38bdf8', '#f43f5e', '#facc15', '#34d399', '#a855f7'];
  for (let i = 0; i < 11; i++) {
    const bounce = Math.abs(Math.sin(time * 5.4 + i * 0.9)) * 2.4;
    const sx = x + 16 + i * 18;
    const sy = y + 32 - bounce;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(sx, sy - 3.6, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blue & white striped canopy roof
  const stripes = 10;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1d4ed8' : '#f8fafc';
    ctx.fillRect(x + i * sw, y, sw + 0.5, 20);
  }
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 20);
  ctx.restore();
}

function drawRoyalPavilionTent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  primary: string,
  gold: string,
  large: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  const s = large ? 1.18 : 0.88;
  ctx.scale(s, s);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 18, 34, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Royal Blue Pavilion Walls with gold trim stripes
  ctx.fillStyle = primary;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-28, -8, 56, 26, 4);
  ctx.fill();
  ctx.stroke();

  // Pitched peaked roof with golden starburst crest
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(-32, -6);
  ctx.lineTo(-14, -28);
  ctx.lineTo(14, -28);
  ctx.lineTo(32, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold roof ridges & trim
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-30, -6);
  ctx.lineTo(30, -6);
  ctx.moveTo(-14, -28);
  ctx.lineTo(-14, 18);
  ctx.moveTo(14, -28);
  ctx.lineTo(14, 18);
  ctx.stroke();

  // Central golden 4-point star emblem
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(4, -17);
  ctx.lineTo(11, -15);
  ctx.lineTo(4, -13);
  ctx.lineTo(0, -6);
  ctx.lineTo(-4, -13);
  ctx.lineTo(-11, -15);
  ctx.lineTo(-4, -17);
  ctx.closePath();
  ctx.fill();

  // Dark arched tent entrance
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-7, 18);
  ctx.lineTo(0, 2);
  ctx.lineTo(7, 18);
  ctx.closePath();
  ctx.fill();

  // Roof pennants
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-15, -38, 2, 10);
  ctx.beginPath();
  ctx.moveTo(-13, -38);
  ctx.lineTo(-4, -35);
  ctx.lineTo(-13, -32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStripedWarTent(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 16, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-24, -6, 48, 22, 4);
  ctx.fill();
  ctx.stroke();

  // Red & white striped roof
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-28, -4);
  ctx.lineTo(0, -26);
  ctx.lineTo(28, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef2f2';
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(0, -26);
  ctx.lineTo(12, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(-6, 16);
  ctx.lineTo(0, 2);
  ctx.lineTo(6, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWatchtowerWithBanner(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  // Wooden stilts
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-11, -8, 4.5, 24);
  ctx.fillRect(6.5, -8, 4.5, 24);
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.lineTo(9, 12);
  ctx.moveTo(9, -4);
  ctx.lineTo(-9, 12);
  ctx.stroke();
  // Platform
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.roundRect(-15, -20, 30, 13, 2);
  ctx.fill();
  ctx.stroke();
  // Hanging royal blue & gold banner on front of tower
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, -16);
  ctx.lineTo(6, -16);
  ctx.lineTo(6, 1);
  ctx.lineTo(0, 6);
  ctx.lineTo(-6, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Tiny gold lion dot on banner
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(0, -7, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPineTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#78350f';
  ctx.fillRect(-3.5, -4, 7, 10);

  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 1.8;
  const tiers = [
    { y: -4, w: 16, h: 15, c: '#15803d' },
    { y: -13, w: 13, h: 14, c: '#16a34a' },
    { y: -22, w: 9.5, h: 13, c: '#22c55e' },
  ];
  for (const tier of tiers) {
    ctx.fillStyle = tier.c;
    ctx.beginPath();
    ctx.moveTo(-tier.w, tier.y);
    ctx.lineTo(0, tier.y - tier.h);
    ctx.lineTo(tier.w, tier.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawStoneBoulder(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.lineTo(-9, -6);
  ctx.lineTo(2, -9);
  ctx.lineTo(12, -2);
  ctx.lineTo(10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(-7, -5);
  ctx.lineTo(2, -8);
  ctx.lineTo(8, -2);
  ctx.lineTo(-2, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBannerFlag(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, time: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-2, -32, 4, 34);
  const wave = Math.sin(time * 5) * 3;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, -30);
  ctx.quadraticCurveTo(12, -32 + wave, 22, -26 - wave);
  ctx.lineTo(17, -21);
  ctx.lineTo(22, -16 - wave);
  ctx.quadraticCurveTo(12, -18 + wave, 2, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCartoonTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trunk
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4, -8, 8, 14, 2);
  ctx.fill();
  ctx.stroke();
  // Lush layered foliage puffs
  ctx.fillStyle = '#15803d';
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-8, -14, 11, 0, Math.PI * 2);
  ctx.arc(8, -14, 11, 0, Math.PI * 2);
  ctx.arc(0, -23, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Sunlit highlight puff
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.arc(-2, -24, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlowerBush(ctx: CanvasRenderingContext2D, x: number, y: number, flowerColor: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#22c55e';
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-6, 0, 8, 0, Math.PI * 2);
  ctx.arc(6, 0, 8, 0, Math.PI * 2);
  ctx.arc(0, -5, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = flowerColor;
  ctx.beginPath();
  ctx.arc(-4, -5, 2.4, 0, Math.PI * 2);
  ctx.arc(5, -2, 2.4, 0, Math.PI * 2);
  ctx.arc(1, -9, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrateCluster(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-10, -8, 12, 12);
  ctx.strokeRect(-10, -8, 12, 12);
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.lineTo(2, 4);
  ctx.stroke();
  // Barrel
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.ellipse(7, -1, 5.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Authoritative base scale for battlefield sprites so Lv.1 units render ~2.35x larger
 * (~50 CSS px on standard mobile phones) as bold, readable cartoon figures across all classes,
 * while higher levels and bosses remain proportional and unclipped inside the 640x920 arena.
 */
export const BATTLEFIELD_UNIT_VISUAL_BOOST = 1.72;
export const BATTLEFIELD_UNIT_BASE_SCALE = 1.0 * BATTLEFIELD_UNIT_VISUAL_BOOST;

export function getBattlefieldUnitRenderScale(evoLevel: number, popScale = 1, bossScale = 1): number {
  const levelScale = getLevelVisualScale(evoLevel);
  const clampedBossScale = bossScale > 1 ? Math.min(1.32, bossScale) : bossScale;
  return BATTLEFIELD_UNIT_BASE_SCALE * levelScale * popScale * clampedBossScale;
}

function drawCombatUnitWithHud(
  ctx: CanvasRenderingContext2D,
  u: CombatUnit,
  time: number,
  playerCosmeticId: CosmeticId = 'none',
  isLiveCombat = false,
  characterSkinId?: ShopCosmeticId
) {
  if (u.vanished) return;
  if (u.siegeStructure) {
    drawHordeSiegeStructure(ctx, u, time);
    return;
  }
  const def = CHARACTER_MAP[u.characterId];
  if (!def) return;

  const dropH = u.spawnDropHeight ?? 0;
  const popScale = u.spawnScale ?? 1;
  const rawBossScale = u.bossScale ?? 1;
  const bossScale = rawBossScale > 1 ? Math.min(1.32, rawBossScale) : rawBossScale;
  const levelScale = getLevelVisualScale(u.evoLevel);
  const effectiveRenderScale = BATTLEFIELD_UNIT_BASE_SCALE * levelScale * bossScale;
  const evoFlash = u.evoFlash ?? 0;

  // Subtle team-colored base indicator scaled cleanly to unit footprint
  if (isLiveCombat && !u.dead && !u.isBossUnit && dropH <= 0.5) {
    const ringScale = Math.min(2.6, effectiveRenderScale * 0.76);
    ctx.save();
    ctx.strokeStyle =
      u.team === 'player' ? 'rgba(56, 189, 248, 0.58)' : 'rgba(244, 63, 94, 0.58)';
    ctx.lineWidth = Math.min(3.4, 2.0 + (levelScale - 1) * 1.1);
    ctx.beginPath();
    ctx.ellipse(
      u.x,
      u.y + 4.5,
      15.5 * ringScale,
      6.4 * ringScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // If dropping in from above, draw a shrinking/growing landing shadow right on the ground
  if (dropH > 0.5) {
    const shadowRatio = Math.max(0.35, 1 - dropH / 110);
    ctx.save();
    ctx.fillStyle = `rgba(15, 23, 42, ${(0.28 * shadowRatio).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(
      u.x,
      u.y + 4,
      13.5 * effectiveRenderScale * shadowRatio,
      5.6 * effectiveRenderScale * shadowRatio,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // Pulsing crimson aura beneath enraged Boss units
  if (u.isBossUnit && u.bossEnraged && !u.dead) {
    const pulse = 0.85 + Math.sin(time * 9) * 0.15;
    const auraR = (22 + 16 * effectiveRenderScale) * pulse;
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + 4, auraR, auraR * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + 4, auraR * 1.06, auraR * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  if (u.team === 'player' && characterSkinId) {
    const skinFilters: Partial<Record<ShopCosmeticId, string>> = {
      skin_ember_kin: 'sepia(.35) saturate(1.65) hue-rotate(-18deg)',
      skin_frostborn: 'hue-rotate(155deg) saturate(.9) brightness(1.12)',
      skin_verdant: 'hue-rotate(65deg) saturate(1.35)',
      skin_royal: 'sepia(.55) saturate(1.45) brightness(1.08)',
      skin_astral: 'hue-rotate(235deg) saturate(1.45)',
      skin_obsidian: 'grayscale(.58) brightness(.76) contrast(1.28)',
      skin_coral: 'hue-rotate(315deg) saturate(1.35)',
      skin_prismatic: 'saturate(1.9) hue-rotate(28deg)',
    };
    ctx.filter = skinFilters[characterSkinId] ?? 'none';
  }
  drawCartoonUnit(ctx, def, u.evoLevel, {
    x: u.x,
    y: u.y - dropH,
    scale: BATTLEFIELD_UNIT_BASE_SCALE * popScale * bossScale,
    facing: u.facing,
    team: u.team,
    mainHeroId: u.isMainHero ? u.mainHeroId : undefined,
    animState: u.animState,
    animTime:
      u.animState === 'attack' || u.animState === 'ability' || u.animState === 'hit'
        ? u.animTimer
        : time + u.seed,
    hitFlash: u.hitFlash,
    deathProgress: u.dead
      ? Math.min(1, u.deathTimer / (u.isMainHero ? 1.1 : (getArkanaAnimationDuration(u.characterId, 'death') ?? 0.5)))
      : undefined,
    shield: (u.shieldVisualTimer ?? 0) > 0 ? u.shield : 0,
    bastionActive: u.damageReductionTimer > 0,
    poisoned: u.poisonTimer > 0,
    chilled: (u.chillTimer ?? 0) > 0,
    stunned: u.stunTimer > 0,
    buffed: u.buffTimer > 0,
    isSummon: u.isSummon,
    showShadow: dropH <= 0.5,
    showTeamRing: false,
    cosmeticId: u.team === 'player' ? playerCosmeticId : 'none',
    isBoss: u.isBossUnit,
    bossPhase: u.bossPhase,
    bossAccentColor: u.bossAccentColor,
    actionAnimDuration: u.actionAnimDuration,
    moveSpeed: u.moveSpeed * ((u.chillTimer ?? 0) > 0 ? 0.65 : 1),
  });
  ctx.restore();

  // Radiant golden/arcane transformation pillar & aura during evolution
  if (evoFlash > 0.02) {
    ctx.save();
    const alpha = Math.min(1, evoFlash);
    const fxScale = Math.min(2.6, effectiveRenderScale);
    const beamW = 28 * fxScale * popScale;
    const beamH = 62 * fxScale;
    const beamGrad = ctx.createLinearGradient(u.x, u.y - beamH, u.x, u.y + 10);
    beamGrad.addColorStop(0, `rgba(254, 240, 138, 0)`);
    beamGrad.addColorStop(0.5, `rgba(251, 191, 36, ${(0.55 * alpha).toFixed(2)})`);
    beamGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.72 * alpha).toFixed(2)})`);
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.roundRect(u.x - beamW / 2, u.y - beamH + 10, beamW, beamH, 14);
    ctx.fill();

    // Expanding starlight ring
    ctx.strokeStyle = `rgba(254, 240, 138, ${(0.9 * alpha).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      u.x,
      u.y - 20 * fxScale,
      (16 + (1 - alpha) * 24) * fxScale,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  if (u.dead || dropH > 12) return;
}

function drawHordeSiegeStructure(ctx: CanvasRenderingContext2D, u: CombatUnit, time: number) {
  ctx.save();
  const damaged = u.hp / Math.max(1, u.maxHp) < 0.35;
  const appearanceAccent = u.bossAccentColor ?? '#dc2626';
  if (u.siegeStructure === 'castle') {
    const x = u.x, y = u.y;
    if (u.dead) {
      ctx.fillStyle = '#51433b';
      ctx.fillRect(x - 66, y - 16, 132, 24);
      ctx.fillStyle = '#76604b';
      ctx.fillRect(x - 48, y - 31, 30, 18);
      ctx.fillRect(x + 14, y - 28, 38, 15);
      ctx.strokeStyle = '#292536'; ctx.lineWidth = 4;
      ctx.strokeRect(x - 66, y - 16, 132, 24);
    } else {
      const pulse = 0.92 + Math.sin(time * 2.2) * 0.035;
      ctx.fillStyle = '#45352e';
      ctx.fillRect(x - 72, y - 40, 144, 42);
      ctx.fillStyle = damaged ? '#956047' : '#d5b477';
      ctx.fillRect(x - 62, y - 54, 124, 50);
      ctx.fillStyle = '#ead39a';
      ctx.fillRect(x - 54, y - 48, 108, 7);
      ctx.fillStyle = '#8b5e3c';
      ctx.fillRect(x - 19, y - 42, 38, 38);
      ctx.fillStyle = '#2b2330';
      ctx.beginPath(); ctx.arc(x, y - 21, 17, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#b98a54';
      ctx.fillRect(x - 68, y - 78, 34, 42);
      ctx.fillRect(x + 34, y - 78, 34, 42);
      ctx.fillStyle = '#e6c98a';
      for (const bx of [x - 68, x + 34]) {
        ctx.fillRect(bx - 2, y - 87, 10, 12);
        ctx.fillRect(bx + 12, y - 87, 10, 12);
        ctx.fillRect(bx + 26, y - 87, 10, 12);
      }
      ctx.fillStyle = appearanceAccent;
      ctx.beginPath(); ctx.moveTo(x - 75, y - 79); ctx.lineTo(x - 51, y - 104); ctx.lineTo(x - 27, y - 79); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 27, y - 79); ctx.lineTo(x + 51, y - 104); ctx.lineTo(x + 75, y - 79); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#292536'; ctx.lineWidth = 5; ctx.strokeRect(x - 72, y - 40, 144, 42);
      ctx.strokeRect(x - 62, y - 54, 124, 50);
      ctx.fillStyle = '#facc15'; ctx.fillRect(x - 2, y - 132, 4, 30);
      ctx.fillStyle = appearanceAccent; ctx.beginPath(); ctx.moveTo(x + 2, y - 130); ctx.lineTo(x + 29, y - 122); ctx.lineTo(x + 2, y - 113); ctx.closePath(); ctx.fill();
      if (damaged) {
        ctx.strokeStyle = '#3f2d2a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x - 45, y - 49); ctx.lineTo(x - 31, y - 29); ctx.lineTo(x - 39, y - 8); ctx.stroke();
      }
      ctx.globalAlpha = pulse;
    }
  } else {
    const x = u.x, y = u.y;
    if (u.dead) {
      ctx.fillStyle = '#51433b'; ctx.fillRect(x - 27, y - 8, 54, 15);
      ctx.fillStyle = '#8a6a4c'; ctx.fillRect(x - 17, y - 19, 34, 12);
    } else {
      ctx.fillStyle = '#45352e'; ctx.fillRect(x - 29, y - 4, 58, 12);
      ctx.fillStyle = damaged ? '#9a5941' : '#c7a16b';
      ctx.fillRect(x - 21, y - 42, 42, 42);
      ctx.fillStyle = '#e7c98e'; ctx.fillRect(x - 16, y - 36, 32, 5);
      ctx.fillStyle = '#8b5e3c'; ctx.fillRect(x - 8, y - 28, 16, 28);
      ctx.fillStyle = '#5a3c31'; ctx.fillRect(x - 26, y - 47, 52, 9);
      ctx.fillStyle = '#e8c987'; ctx.fillRect(x - 22, y - 53, 9, 12); ctx.fillRect(x + 13, y - 53, 9, 12);
      ctx.fillStyle = '#64748b'; ctx.fillRect(x - 7, y - 63, 14, 16);
      ctx.fillStyle = '#334155'; ctx.fillRect(x - 4, y - 75, 8, 14);
      ctx.strokeStyle = '#292536'; ctx.lineWidth = 3; ctx.strokeRect(x - 21, y - 42, 42, 42);
    }
  }
  if (!u.dead) {
    const width = u.siegeStructure === 'castle' ? 124 : 52;
    const ratio = Math.max(0, u.hp / Math.max(1, u.maxHp));
    const barY = u.y - (u.siegeStructure === 'castle' ? 145 : 88);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(u.x - width / 2 - 2, barY - 2, width + 4, 9);
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(u.x - width / 2, barY, width, 5);
    ctx.fillStyle = ratio > 0.55 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(u.x - width / 2, barY, width * ratio, 5);
  }
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile) {
  ctx.save();
  // Distinct projectile trails (missile smoke puffs, flaming comet wake, rail energy streak)
  if (p.trail.length > 1) {
    if (p.kind === 'missile') {
      for (let i = 0; i < p.trail.length; i++) {
        const pt = p.trail[i];
        const frac = (i + 1) / p.trail.length;
        ctx.fillStyle = `rgba(241, 245, 249, ${(frac * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2 + (1 - frac) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(p.trail[0].x, p.trail[0].y);
      for (let i = 1; i < p.trail.length; i++) {
        ctx.lineTo(p.trail[i].x, p.trail[i].y);
      }
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = p.kind === 'rail' ? 0.72 : 0.48;
      ctx.lineWidth = p.kind === 'fireball' || p.kind === 'rail' ? 5.2 : 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  const prev = p.trail.length > 0 ? p.trail[p.trail.length - 1] : null;
  const angle =
    prev && Math.hypot(p.x - prev.x, p.y - prev.y) > 0.5
      ? Math.atan2(p.y - prev.y, p.x - prev.x)
      : Math.atan2(p.targetY - p.y, p.targetX - p.x);
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);

  if (p.kind === 'arrow') {
    // Feathered war-arrow with golden tip
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(7, 0);
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();
    // Fletching feathers
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-12, -3.5);
    ctx.lineTo(-5, -2.5);
    ctx.lineTo(-5, 2.5);
    ctx.lineTo(-12, 3.5);
    ctx.closePath();
    ctx.fill();
    // Arrowhead
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(4, -3.4);
    ctx.lineTo(4, 3.4);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'stinger') {
    // Electric-venom dart
    ctx.fillStyle = '#bef264';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -3);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-6, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'fireball') {
    const isFrostOrb = p.color === '#38bdf8' || p.color === '#7dd3fc' || p.color === '#22d3ee';
    if (isFrostOrb) {
      // Glacial frost orb with crisp icy corona & bright white-cyan core (Frost Giant)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.arc(-2, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath();
      ctx.arc(1.8, -0.8, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Blazing ember core + flame corona
      ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.beginPath();
      ctx.arc(-2, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(2, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === 'laser' || p.kind === 'rail') {
    const len = p.kind === 'rail' ? 28 : 14;
    const thick = p.kind === 'rail' ? 6 : 4.6;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.roundRect(-len / 2, -thick / 2, len, thick, thick / 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-len / 2 + 2, -1.2, len - 4, 2.4);
  } else if (p.kind === 'missile') {
    // Homing micro-missile with exhaust flame
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-13, -3.2);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-13, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-6, -3.2, 13, 6.4, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(5, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'poison') {
    // Glowing alchemical glass flask
    ctx.fillStyle = '#84cc16';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9f99d';
    ctx.beginPath();
    ctx.arc(-1.8, -1.8, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(4.5, -2, 3, 4);
  } else if (p.kind === 'heal') {
    ctx.fillStyle = p.color || '#4ade80';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1.1, -3.8, 2.2, 7.6);
    ctx.fillRect(-3.8, -1.1, 7.6, 2.2);
  } else {
    // Approved Necromancer (hex_caller) purple skull dark-magic bolt when loaded
    const necroOrb = p.color === '#d946ef' ? getApprovedVfxSprite('hex_caller', 1, 'attack') : null;
    if (necroOrb) {
      const targetH = 22;
      const sc = targetH / Math.max(1, necroOrb.meta.frameH);
      const dw = necroOrb.meta.frameW * sc;
      const dh = necroOrb.meta.frameH * sc;
      ctx.drawImage(necroOrb.image, -dw * 0.55, -dh * 0.5, dw, dh);
    } else {
      // Arcane / Chaos Magic Orb with inner core shine
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(1.5, -1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawVisualEffect(ctx: CanvasRenderingContext2D, fx: VisualEffect) {
  const p = Math.min(1, fx.age / fx.duration);
  const alpha = Math.max(0, 1 - p);

  ctx.save();
  ctx.globalAlpha = alpha;

  if (fx.kind === 'slash') {
    // Crisp physical melee impact arc + micro spark cross (readable without obscuring silhouettes)
    ctx.translate(fx.x, fx.y);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.4 * (1 - p * 0.45);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, fx.radius, -0.82 + p * 0.38, 0.82 + p * 0.38);
    ctx.stroke();
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 2.0 * (1 - p * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, fx.radius, -0.78 + p * 0.38, 0.78 + p * 0.38);
    ctx.stroke();
    if (p < 0.45) {
      const sp = (1 - p / 0.45) * 4.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx.radius - sp, 0);
      ctx.lineTo(fx.radius + sp, 0);
      ctx.moveTo(fx.radius, -sp);
      ctx.lineTo(fx.radius, sp);
      ctx.stroke();
    }
  } else if (fx.kind === 'cleave_arc') {
    // Crisp Bone Reaver / heavy melee wide sweep arc
    ctx.translate(fx.x, fx.y);
    const r = fx.radius * (0.76 + p * 0.28);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4.6 * (1 - p * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.25 + p * 0.3, 1.25 + p * 0.3);
    ctx.stroke();
    ctx.strokeStyle = fx.color || '#f8fafc';
    ctx.lineWidth = 2.2 * (1 - p * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.5, -1.15 + p * 0.3, 1.15 + p * 0.3);
    ctx.stroke();
  } else if (fx.kind === 'vine_eruption') {
    // Forest Druid rising green ground vines erupting from earth beneath target
    const rise = p < 0.35 ? 0.25 + (p / 0.35) * 0.85 : 1.1 - ((p - 0.35) / 0.65) * 0.12;
    const vineSprite = getApprovedVfxSprite('thorn_weaver', 1, 'special');
    ctx.save();
    ctx.translate(fx.x, fx.y);
    // Earth mound ring
    ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, fx.radius * 0.72, fx.radius * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    if (vineSprite) {
      const targetH = fx.radius * 1.95;
      const sc = targetH / Math.max(1, vineSprite.meta.frameH);
      const dw = vineSprite.meta.frameW * sc;
      const dh = vineSprite.meta.frameH * sc * rise;
      ctx.drawImage(
        vineSprite.image,
        -dw * (vineSprite.meta.anchorX / Math.max(1, vineSprite.meta.frameW)),
        -dh + 4,
        dw,
        dh
      );
    } else {
      // Crisp vector rising emerald vines fallback while sprite decodes
      for (let i = -1; i <= 1; i++) {
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(i * 7, 0);
        ctx.quadraticCurveTo(i * 12, -fx.radius * 0.75 * rise, i * 5, -fx.radius * 1.45 * rise);
        ctx.stroke();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (fx.kind === 'explosion') {
    // Layered fiery / elemental burst with flying sparks
    const r = fx.radius * (0.32 + p * 0.78);
    ctx.fillStyle = fx.color;
    ctx.globalAlpha = alpha * 0.52;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r * 0.48 * (1 - p * 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    // Radiating flame embers
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + p * 0.7;
      const d = r * (0.65 + p * 0.45);
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : fx.color;
      ctx.beginPath();
      ctx.arc(fx.x + Math.cos(a) * d, fx.y + Math.sin(a) * d, 3.2 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'smite_pillar') {
    // Sunblade descending heavenly pillar of golden light!
    const beamW = fx.radius * 0.55 * (1 - p * 0.45);
    const beamH = 175;
    const grad = ctx.createLinearGradient(fx.x, fx.y - beamH, fx.x, fx.y + 8);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0)');
    grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.72)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(fx.x - beamW / 2, fx.y - beamH, beamW, beamH);
    // Impact sun-ring on ground
    const rr = fx.radius * (0.4 + p * 0.75);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, rr, rr * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.kind === 'blossom_wave') {
    // Sylph Mender pink-emerald petal wave + floating blossoms
    const r = fx.radius * (0.35 + p * 0.78);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r * 0.76, r * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + p * 2.1;
      const px = fx.x + Math.cos(a) * r * 0.85;
      const py = fx.y + Math.sin(a) * r * 0.5 - p * 16;
      ctx.fillStyle = i % 2 === 0 ? '#f9a8d4' : '#4ade80';
      ctx.beginPath();
      ctx.ellipse(px, py, 4.2, 2.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'nanite_beam' && fx.x2 !== undefined && fx.y2 !== undefined) {
    // Nano Medic glowing teal nanite repair beam + healing pulse at destination
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 5 * (1 - p * 0.4);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx.x, fx.y);
    ctx.lineTo(fx.x2, fx.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(fx.x, fx.y);
    ctx.lineTo(fx.x2, fx.y2);
    ctx.stroke();
    // Plus sign shimmer on ally
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(fx.x2 - 1.5, fx.y2 - 6 - p * 8, 3, 12);
    ctx.fillRect(fx.x2 - 6, fx.y2 - 1.5 - p * 8, 12, 3);
  } else if (fx.kind === 'briar_ring') {
    // Thorn Weaver verdant vine & blossom shield ring
    const r = fx.radius * (0.45 + p * 0.65);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - p * 1.6;
      ctx.fillStyle = i % 2 === 0 ? '#86efac' : '#f472b6';
      ctx.beginPath();
      ctx.arc(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r * 0.58, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'hex_barrier') {
    // Aegis Bot sci-fi hexagonal cyan holographic dome
    const r = fx.radius * (0.55 + p * 0.52);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + p * 0.5;
      const hx = fx.x + Math.cos(a) * r;
      const hy = fx.y + Math.sin(a) * r * 0.72;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fx.kind === 'stone_armor') {
    // Moss Golem orbiting rune-carved stone plates
    const r = fx.radius * (0.7 + p * 0.35);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + p * 3.2;
      const bx = fx.x + Math.cos(a) * r * 0.85;
      const by = fx.y + Math.sin(a) * r * 0.45 - 6;
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx - 4.5, by - 4.5, 9, 9);
      ctx.strokeRect(bx - 4.5, by - 4.5, 9, 9);
    }
  } else if (fx.kind === 'frost_nova') {
    // Frost Wolf icy glacial nova shockwave + radial crystal shards
    const r = fx.radius * (0.28 + p * 0.82);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + p * 0.4;
      const x1 = fx.x + Math.cos(a) * r * 0.55;
      const y1 = fx.y + Math.sin(a) * r * 0.32;
      const x2 = fx.x + Math.cos(a) * (r + 8);
      const y2 = fx.y + Math.sin(a) * (r + 8) * 0.56;
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  } else if (fx.kind === 'summon_portal') {
    // Hex Caller spinning violet Chaos Rift summoning portal
    const r = fx.radius * (0.45 + Math.sin(p * Math.PI) * 0.65);
    ctx.fillStyle = 'rgba(147, 51, 234, 0.45)';
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r * 1.1, r * 0.62, p * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (fx.kind === 'slime_splash') {
    // Gel Hopper bouncy emerald gel mitosis burst
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const d = fx.radius * (0.25 + p * 0.85);
      const gy = fx.y + Math.sin(a) * d * 0.55 - Math.sin(p * Math.PI) * 14;
      ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#6ee7b7';
      ctx.beginPath();
      ctx.arc(fx.x + Math.cos(a) * d, gy, 4.5 * (1 - p * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'frenzy_burst') {
    // Scrap Imp fiery crimson fury speed-lines
    const r = fx.radius * (0.45 + p * 0.7);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + p * 2;
      ctx.strokeStyle = i % 2 === 0 ? '#ef4444' : '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fx.x + Math.cos(a) * (r * 0.4), fx.y + Math.sin(a) * (r * 0.25) - 6);
      ctx.lineTo(fx.x + Math.cos(a) * (r * 1.1), fx.y + Math.sin(a) * (r * 0.6) - 16);
      ctx.stroke();
    }
  } else if (fx.kind === 'dive_trail' && fx.x2 !== undefined && fx.y2 !== undefined) {
    // Valkyr Lancer high-speed azure sky-dive streak
    const grad = ctx.createLinearGradient(fx.x, fx.y, fx.x2, fx.y2);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.55, 'rgba(125, 211, 252, 0.78)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.96)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 8 * (1 - p * 0.65);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx.x, fx.y);
    ctx.lineTo(fx.x2, fx.y2);
    ctx.stroke();
  } else if (fx.kind === 'rail_beam' && fx.x2 !== undefined && fx.y2 !== undefined) {
    // Rail Vanguard piercing hyper-velocity cyan-white railgun beam + ionized rings
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
    ctx.lineWidth = 10 * (1 - p * 0.6);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx.x, fx.y);
    ctx.lineTo(fx.x2, fx.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2 * (1 - p * 0.5);
    ctx.beginPath();
    ctx.moveTo(fx.x, fx.y);
    ctx.lineTo(fx.x2, fx.y2);
    ctx.stroke();
    // Ionized shock-rings along beam
    for (let i = 1; i <= 3; i++) {
      const frac = i / 4;
      const rx = fx.x + (fx.x2 - fx.x) * frac;
      const ry = fx.y + (fx.y2 - fx.y) * frac;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rx, ry, 5 + p * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (fx.kind === 'heal_ring' || fx.kind === 'buff_aura' || fx.kind === 'shield_pop' || fx.kind === 'level_glow') {
    const r = fx.radius * (0.5 + p * 0.65);
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.kind === 'quake_ring') {
    // Jagged volcanic fissure shockwave
    const r = fx.radius * (0.25 + p * 0.85);
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 5.2 * (1 - p * 0.6);
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(fx.x + Math.cos(a) * r * 0.2, fx.y + Math.sin(a) * r * 0.12);
      ctx.lineTo(fx.x + Math.cos(a + 0.15) * r * 0.65, fx.y + Math.sin(a + 0.15) * r * 0.36);
      ctx.lineTo(fx.x + Math.cos(a) * r * 0.95, fx.y + Math.sin(a) * r * 0.52);
      ctx.stroke();
    }
  } else if (fx.kind === 'poison_pool') {
    // Bubbling toxic acid pool with rising neon-lime bubbles
    ctx.fillStyle = 'rgba(132, 204, 22, 0.32)';
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, fx.radius, fx.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bef264';
    for (let i = 0; i < 5; i++) {
      const bx = fx.x + Math.cos(i * 1.4) * fx.radius * 0.52;
      const by = fx.y + Math.sin(i * 1.4) * fx.radius * 0.3 - ((fx.age * 28 + i * 7) % 14);
      ctx.beginPath();
      ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fx.kind === 'lightning_arc' && fx.x2 !== undefined && fx.y2 !== undefined) {
    const jitter = Math.floor(fx.age * 30);
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4.4;
    drawJaggedLine(ctx, fx.x, fx.y, fx.x2, fx.y2, jitter);
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 2.2;
    drawJaggedLine(ctx, fx.x, fx.y, fx.x2, fx.y2, jitter + 1);
  } else if (fx.kind === 'flame_cone' && fx.x2 !== undefined && fx.y2 !== undefined) {
    // Respects fx.color cleanly (Ember Drake roaring fire vs Ice Dragon freezing glacial cone!)
    const isFrost = fx.color.toLowerCase().includes('38bdf8') || fx.color.toLowerCase().includes('7dd3fc');
    const ang = Math.atan2(fx.y2 - fx.y, fx.x2 - fx.x);
    ctx.translate(fx.x, fx.y);
    ctx.rotate(ang);
    const reach = fx.radius * (0.48 + p * 0.55);
    ctx.fillStyle = isFrost ? 'rgba(56, 189, 248, 0.52)' : 'rgba(249, 115, 22, 0.56)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, reach, -0.46, 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isFrost ? 'rgba(224, 242, 254, 0.78)' : 'rgba(254, 240, 138, 0.78)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, reach * 0.62, -0.25, 0.25);
    ctx.closePath();
    ctx.fill();
  } else if (fx.kind === 'telegraph_ring') {
    // Boss telegraphed heavy AoE warning zone: pulsing dashed crimson/gold ring + filling charge disc
    ctx.globalAlpha = 0.92;
    const pulse = 0.72 + Math.sin(fx.age * 16) * 0.2;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, fx.radius, fx.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner filling countdown disc matching telegraph progress p (0 -> 1)
    ctx.fillStyle = `rgba(239, 68, 68, ${(0.22 + p * 0.34).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, fx.radius * p, fx.radius * 0.62 * p, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer warning rim
    ctx.strokeStyle = p > 0.75 ? '#fef08a' : fx.color || '#ef4444';
    ctx.lineWidth = 3.4 * pulse;
    ctx.setLineDash([9, 5]);
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, fx.radius, fx.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bold exclamation marker at impact center
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3;
    ctx.font = '900 18px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', fx.x, fx.y + 6);
    ctx.fillText('!', fx.x, fx.y + 6);
  } else if (fx.kind === 'telegraph_cone' && fx.x2 !== undefined && fx.y2 !== undefined) {
    // Boss telegraphed directional breath/slam cone warning
    ctx.globalAlpha = 0.9;
    const ang = Math.atan2(fx.y2 - fx.y, fx.x2 - fx.x);
    ctx.translate(fx.x, fx.y);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fx.radius, -0.62, 0.62);
    ctx.closePath();
    ctx.fill();

    // Filling sweep showing impending detonation
    ctx.fillStyle = `rgba(249, 115, 22, ${(0.22 + p * 0.32).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fx.radius * p, -0.62, 0.62);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p > 0.75 ? '#fef08a' : fx.color || '#ef4444';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fx.radius, -0.62, 0.62);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (fx.kind === 'crit_spark') {
    // Crisp cartoon golden starburst on critical hits
    const r = fx.radius * (0.45 + p * 0.75);
    ctx.translate(fx.x, fx.y);
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const spikes = 6;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes + p * 0.5;
      const rad = i % 2 === 0 ? r : r * 0.42;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (fx.kind === 'smoke_poof') {
    ctx.fillStyle = fx.color || '#f8fafc';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + p;
      const dist = p * 14;
      ctx.beginPath();
      ctx.arc(fx.x + Math.cos(a) * dist, fx.y + Math.sin(a) * dist - p * 8, 6 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawJaggedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed = 0
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const steps = 6;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sign = (i + seed) % 2 === 0 ? 1 : -1;
    const mx = x1 + (x2 - x1) * t + sign * 8;
    const my = y1 + (y2 - y1) * t - sign * 6;
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFloatingText(ctx: CanvasRenderingContext2D, ft: FloatingText) {
  const p = Math.min(1, ft.age / ft.duration);
  const alpha = p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3);
  const popScale = ft.isCrit
    ? p < 0.18
      ? 0.85 + (p / 0.18) * 0.45
      : Math.max(1, 1.3 - ((p - 0.18) / 0.25) * 0.3)
    : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  const y = ft.y - p * (ft.isCrit ? 32 : 25);
  ctx.translate(ft.x, y);
  if (popScale !== 1) ctx.scale(popScale, popScale);
  ctx.font = ft.isCrit
    ? '700 15px "Fredoka", sans-serif'
    : '700 12px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = ft.isCrit ? 3.5 : 3;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeText(ft.text, 0, 0);
  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, 0, 0);
  ctx.restore();
}
