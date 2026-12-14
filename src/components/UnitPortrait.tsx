import React, { useEffect, useRef } from 'react';
import { CHARACTER_MAP } from '../game/roster';
import { drawCartoonUnit } from '../game/characterRenderer';
import { subscribeCharacterSpritesLoaded } from '../game/characterSprites';
import { subscribeRosebudSpriteLoaded } from '../game/rosebudSpriteLoader';
import { AnimationState } from '../game/types';

interface UnitPortraitProps {
  characterId: string;
  evoLevel?: number;
  size?: number;
  animate?: boolean;
  animState?: AnimationState;
  countPreview?: number;
  className?: string;
  responsiveClassName?: string;
}

/**
 * Renders a crisp high-DPI character portrait (or mini squad preview)
 * using the exact same integrated sprite & cartoon rendering engine as the live battlefield.
 */
export const UnitPortrait: React.FC<UnitPortraitProps> = ({
  characterId,
  evoLevel = 1,
  size = 96,
  animate = false,
  animState = 'idle',
  countPreview = 1,
  className = '',
  responsiveClassName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const def = CHARACTER_MAP[characterId];
    if (!canvas || !def) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
    canvas.width = Math.max(1, Math.round(size * dpr));
    canvas.height = Math.max(1, Math.round(size * dpr));

    let raf = 0;
    let lastDraw = 0;
    const start = performance.now();

    // Gently keep upgraded forms (Lv.2–Lv.5) centered cleanly inside fixed UI portrait frames
    const clampedEvo = Math.max(1, Math.min(5, Math.round(evoLevel)));
    const evoFit = clampedEvo >= 3 ? 0.92 : clampedEvo === 2 ? 0.96 : 1;

    const renderFrame = (now: number, force = false) => {
      if (!force && animate && (document.hidden || (lastDraw !== 0 && now - lastDraw < 48))) {
        raf = requestAnimationFrame((ts) => renderFrame(ts));
        return;
      }
      lastDraw = now;
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, size, size);

      if (countPreview > 1) {
        const previewCount = Math.max(2, Math.min(5, Math.round(countPreview)));
        const offsets =
          previewCount === 2
            ? [
                { dx: -size * 0.21, dy: size * 0.04, s: 0.78 },
                { dx: size * 0.21, dy: size * 0.08, s: 0.82 },
              ]
            : previewCount === 3
              ? [
                  { dx: -size * 0.24, dy: -size * 0.04, s: 0.68 },
                  { dx: size * 0.24, dy: -size * 0.04, s: 0.68 },
                  { dx: 0, dy: size * 0.13, s: 0.78 },
                ]
              : previewCount === 4
                ? [
                    { dx: -size * 0.2, dy: -size * 0.1, s: 0.61 },
                    { dx: size * 0.2, dy: -size * 0.1, s: 0.61 },
                    { dx: -size * 0.2, dy: size * 0.15, s: 0.61 },
                    { dx: size * 0.2, dy: size * 0.15, s: 0.61 },
                  ]
                : [
                    { dx: -size * 0.27, dy: -size * 0.12, s: 0.53 },
                    { dx: 0, dy: -size * 0.17, s: 0.56 },
                    { dx: size * 0.27, dy: -size * 0.12, s: 0.53 },
                    { dx: -size * 0.14, dy: size * 0.14, s: 0.59 },
                    { dx: size * 0.14, dy: size * 0.14, s: 0.59 },
                  ];
        for (const o of offsets) {
          drawCartoonUnit(ctx, def, evoLevel, {
            x: size / 2 + o.dx,
            y: size * 0.77 + o.dy,
            scale: (size / 64) * o.s * evoFit,
            facing: 1,
            animState,
            animTime: t,
            showShadow: true,
            normalizePortraitScale: true,
          });
        }
      } else {
        drawCartoonUnit(ctx, def, evoLevel, {
          x: size / 2,
          y: size * 0.80,
          scale: (size / 60) * evoFit,
          facing: 1,
          animState,
          animTime: t,
          showShadow: true,
          normalizePortraitScale: true,
        });
      }

      if (animate) {
        raf = requestAnimationFrame((ts) => renderFrame(ts));
      }
    };

    renderFrame(start, true);

    // Repaint this static portrait automatically only when its own sprite strip finishes loading
    const unsubscribe = subscribeCharacterSpritesLoaded(() => {
      if (!animate) {
        renderFrame(performance.now());
      }
    }, characterId);
    const unsubscribeRosebud = subscribeRosebudSpriteLoaded(characterId, () => {
      renderFrame(performance.now(), true);
    });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      unsubscribe();
      unsubscribeRosebud();
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [characterId, evoLevel, size, animate, animState, countPreview]);

  return (
    <canvas
      ref={canvasRef}
      style={responsiveClassName ? undefined : { width: size, height: size }}
      className={`block pointer-events-none ${responsiveClassName ?? ''} ${className}`}
    />
  );
};
