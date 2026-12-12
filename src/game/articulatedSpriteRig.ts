import type { AnimationState } from './types';

/**
 * Layered artwork animation foundation.
 *
 * Each visual part is a separate transparent image (for example a wing, arm,
 * weapon or body section). The source artwork is never modified: transforms
 * are applied while drawing each layer to the battlefield canvas.
 *
 * This module deliberately contains no character artwork, guessed pivots or
 * character-specific attack choreography. Those values belong in a rig profile
 * authored from the approved reference artwork.
 */

export type LayeredAnimationName =
  | 'idle'
  | 'walk'
  | 'attack'
  | 'ability'
  | 'hit'
  | 'death';

export interface SpritePartImage {
  /** Decoded transparent image supplied by the asset loader. */
  image: CanvasImageSource;
  /** Pixel-space pivot within the source image. */
  pivotX: number;
  pivotY: number;
}

export interface PartTransform {
  /** Offset from the rig origin, in rig-local pixels. */
  x: number;
  y: number;
  /** Rotation in radians around the part pivot. */
  rotation: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
}

export interface PartKeyframe {
  /** Normalised animation time, from 0 to 1. */
  at: number;
  transform: Partial<PartTransform>;
}

export interface PartAnimationTrack {
  /** Keyframes are sorted by 'at' and should include endpoints 0 and 1. */
  keyframes: readonly PartKeyframe[];
}

export interface LayeredSpritePart {
  id: string;
  /** Lower values draw behind higher values. */
  zIndex: number;
  artwork: SpritePartImage;
  /** Transform applied when no animation track overrides it. */
  rest: PartTransform;
  /** A part can omit tracks it does not need. */
  animations: Partial<Record<LayeredAnimationName, PartAnimationTrack>>;
}

export interface LayeredCharacterRig {
  id: string;
  /** Shared local-space origin for all part pivots. */
  originX: number;
  originY: number;
  parts: readonly LayeredSpritePart[];
}

export interface LayeredRenderOptions {
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  state: AnimationState;
  elapsed: number;
  actionDuration?: number;
  deathProgress?: number;
}

const DEFAULT_TRANSFORM: PartTransform = {
  x: 0,
  y: 0,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
  alpha: 1,
};

const clamp01 = (value: number): number =>
  Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * t;

function resolveAnimation(state: AnimationState): LayeredAnimationName {
  if (state === 'ability') return 'ability';
  return state;
}

function resolveProgress(
  animation: LayeredAnimationName,
  elapsed: number,
  actionDuration: number,
  deathProgress?: number
): number {
  if (animation === 'death') return clamp01(deathProgress ?? elapsed / 0.72);

  if (animation === 'attack' || animation === 'ability' || animation === 'hit') {
    return clamp01(elapsed / Math.max(0.08, actionDuration));
  }

  // Idle and locomotion tracks loop continuously.
  const duration = animation === 'walk' ? 0.48 : 1.6;
  const safeElapsed = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
  return (safeElapsed % duration) / duration;
}

function sampleTrack(
  track: PartAnimationTrack | undefined,
  rest: PartTransform,
  progress: number
): PartTransform {
  if (!track || track.keyframes.length === 0) return rest;

  const frames = track.keyframes;
  if (progress <= frames[0].at) {
    return { ...rest, ...frames[0].transform };
  }

  for (let index = 1; index < frames.length; index += 1) {
    const right = frames[index];
    const left = frames[index - 1];
    if (progress <= right.at) {
      const span = Math.max(0.000001, right.at - left.at);
      const local = clamp01((progress - left.at) / span);
      const a = { ...rest, ...left.transform };
      const b = { ...rest, ...right.transform };
      return {
        x: lerp(a.x, b.x, local),
        y: lerp(a.y, b.y, local),
        rotation: lerp(a.rotation, b.rotation, local),
        scaleX: lerp(a.scaleX, b.scaleX, local),
        scaleY: lerp(a.scaleY, b.scaleY, local),
        alpha: lerp(a.alpha, b.alpha, local),
      };
    }
  }

  return { ...rest, ...frames[frames.length - 1].transform };
}

/**
 * Draws a rig composed of independently moving transparent artwork layers.
 * This is intentionally not connected to the current character renderer yet:
 * a character must not switch to it until its real artwork and pivots are ready.
 */
export function drawLayeredCharacter(
  ctx: CanvasRenderingContext2D,
  rig: LayeredCharacterRig,
  options: LayeredRenderOptions
): void {
  const animation = resolveAnimation(options.state);
  const progress = resolveProgress(
    animation,
    options.elapsed,
    options.actionDuration ?? 0.42,
    options.deathProgress
  );
  const scale = Math.max(0.01, options.scale ?? 1);
  const facing = options.facing === -1 ? -1 : 1;

  ctx.save();
  ctx.translate(options.x, options.y);
  ctx.scale(scale * facing, scale);

  const orderedParts = [...rig.parts].sort((a, b) => a.zIndex - b.zIndex);
  for (const part of orderedParts) {
    const track = part.animations[animation];
    const transform = sampleTrack(track, part.rest, progress);
    if (transform.alpha <= 0.001) continue;

    ctx.save();
    ctx.globalAlpha *= clamp01(transform.alpha);
    ctx.translate(
      rig.originX + transform.x,
      rig.originY + transform.y
    );
    ctx.rotate(transform.rotation);
    ctx.scale(transform.scaleX, transform.scaleY);
    ctx.drawImage(
      part.artwork.image,
      -part.artwork.pivotX,
      -part.artwork.pivotY
    );
    ctx.restore();
  }

  ctx.restore();
}

/** Small helper for profiles: fills omitted transform channels with safe defaults. */
export function partTransform(
  values: Partial<PartTransform> = {}
): PartTransform {
  return { ...DEFAULT_TRANSFORM, ...values };
}
