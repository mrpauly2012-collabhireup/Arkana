import { AnimationState, CharacterDef, CosmeticId, MAX_EVOLUTION_LEVEL } from './types';
import { evaluateRigPose, LimbPose } from './characterRig';
import {
  getApprovedAnimatedFrame,
  getHitFlashFrameCanvas,
  SpriteOutlineVariant,
} from './characterSprites';
import {
  INK,
  LW,
  setActiveInk,
  resetActiveInk,
  fillStroke,
  drawCapsule,
  drawCircle,
  drawOval,
  drawStar4,
  drawSimpleEyes,
  drawArticulatedBoots,
  drawCartoonShield,
  drawCartoonSword,
  drawMagmaHammer,
  drawRoyalCrown,
  drawCartoonWings,
  drawHitSparks,
  drawUnitAttackVfx,
  drawUnitDefeatSprite,
} from './characterPrimitives';

export interface RenderUnitOptions {
  x: number;
  y: number;
  scale?: number;
  facing?: number; // 1 = right, -1 = left
  team?: 'player' | 'ai' | 'neutral';
  animState?: AnimationState;
  animTime?: number;
  hitFlash?: number;
  deathProgress?: number; // 0..1 (undefined auto-loops in Collection preview)
  shield?: number;
  bastionActive?: boolean;
  poisoned?: boolean;
  chilled?: boolean;
  stunned?: boolean;
  buffed?: boolean;
  isSummon?: boolean;
  showShadow?: boolean;
  showTeamRing?: boolean;
  cosmeticId?: CosmeticId;
  isBoss?: boolean;
  bossPhase?: 1 | 2 | 3;
  bossAccentColor?: string;
  /** Duration of active attack/ability animation synced to weapon weight & attack speed */
  actionAnimDuration?: number;
  /** Live movement speed used to scale walk/run stride cadence */
  moveSpeed?: number;
  /** When true (UI cards/portraits), normalizes Lv.1-5 battlefield scale so portraits fit cleanly inside fixed card bounds */
  normalizePortraitScale?: boolean;
}

const COSMETIC_PALETTES: Record<
  Exclude<CosmeticId, 'none'>,
  { ring: string; sparkle: string }
> = {
  royal_gilded: { ring: '#facc15', sparkle: '#fef08a' },
  verdant_warden: { ring: '#4ade80', sparkle: '#bbf7d0' },
  volcanic_ember: { ring: '#fb923c', sparkle: '#fde047' },
  glacial_frost: { ring: '#38bdf8', sparkle: '#e0f2fe' },
  void_astral: { ring: '#a855f7', sparkle: '#f5d0fe' },
};

/** Helper to wrap an independent body part in its articulated LimbPose transform */
function withPart(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  ox: number,
  oy: number,
  rot: number,
  drawFn: () => void
) {
  ctx.save();
  ctx.translate(px + ox, py + oy);
  if (rot !== 0) ctx.rotate(rot);
  ctx.translate(-px, -py);
  drawFn();
  ctx.restore();
}

// ===================== ALL 24 EXACT SHEET CHARACTERS (SEPARATED-LIMB RIG) =====================

function drawArticulatedCharacter(
  ctx: CanvasRenderingContext2D,
  def: CharacterDef,
  evo: number,
  pose: LimbPose,
  t: number
) {
  const resolveEye = (normal: 'dot' | 'angry' | 'happy' | 'glow') => {
    if (pose.eyeOverride === 'dead') return 'dead' as const;
    if (pose.eyeOverride === 'hit') return 'hit' as const;
    if (pose.eyeOverride === 'angry' && normal === 'dot') return 'angry' as const;
    return normal;
  };

  const bX = pose.bodyX;
  const bY = pose.bodyY;
  const bR = pose.bodyRot;
  const hX = pose.headX;
  const hY = pose.headY;
  const hR = pose.headRot;

  switch (def.archetype) {
    // 01. STONEGUARD — Exact Sheet #01: Light-blue rounded knight, red plume, back-left sword, front-right blue/gold shield with yellow +
    case 'knight': {
      // Evo Lv.3+ heroic flowing cape behind
      if (evo >= 3) {
        withPart(ctx, -6, -15, bX, bY, bR - pose.plumeSwing * 0.5, () => {
          ctx.beginPath();
          ctx.moveTo(-6, -15);
          ctx.lineTo(-14.5, -1.5);
          ctx.lineTo(-2.5, -1.0);
          ctx.closePath();
          fillStroke(ctx, evo >= 5 ? '#ef4444' : '#2563eb', 2.5);
        });
      }

      // Independent articulated stubby light-blue boots
      drawArticulatedBoots(ctx, pose, evo >= 4 ? '#facc15' : '#93c5fd');

      // Back arm holding chunky sword pointing back-up-left (swings forward on attack!)
      withPart(
        ctx,
        -8.0,
        -11.5,
        bX + pose.backArmX,
        bY + pose.backArmY,
        -0.55 + pose.frontArmRot * 0.95 + pose.backArmRot * 0.35,
        () => {
          drawCartoonSword(
            ctx,
            -9.5,
            -11.0,
            -0.75,
            evo >= 4 ? '#38bdf8' : '#e2e8f0',
            '#facc15',
            evo >= 4 ? 16.5 : 13.5
          );
          drawCircle(ctx, -7.8, -10.8, 3.6, '#bfdbfe', 2.5);
        }
      );

      // Articulated armored torso
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.4, -15.4, 14.8, 11.4, 4.6, '#93c5fd');
        drawCapsule(ctx, -2.8, -14.4, 5.6, 9.2, 2.0, evo >= 3 ? '#facc15' : '#2563eb', 1.9);
      });

      // Independent articulated oversized knight helmet head + red plume
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        // Big bouncy crimson plume arching back-left (exact sheet #01!)
        ctx.save();
        ctx.translate(-2.0, -30.5);
        ctx.rotate(pose.plumeSwing);
        ctx.beginPath();
        ctx.moveTo(2.0, 0.5);
        ctx.quadraticCurveTo(-5.5, -12.0 - evo * 0.6, -12.5, -5.0);
        ctx.quadraticCurveTo(-15.0, -0.5, -8.5, 1.5);
        ctx.quadraticCurveTo(-3.0, 2.0, 2.0, 0.5);
        ctx.closePath();
        fillStroke(ctx, '#ef4444', 2.7);
        ctx.restore();

        // Rounded light-blue/silver helmet
        const helmColor = evo >= 5 ? '#fde047' : '#bfdbfe';
        drawCapsule(ctx, -10.2, -31.2, 20.4, 17.2, 8.2, helmColor);
        // Subtle flat highlight patch on top-right of helmet
        drawOval(ctx, 2.5, -27.5, 4.6, 2.2, '#e0f2fe', 0, 0.15);

        // Black-outlined visor face cutout + peach face + dot eyes
        drawCapsule(ctx, -4.2, -23.8, 12.6, 7.8, 3.2, '#fed7aa', 2.4);
        drawSimpleEyes(ctx, 2.2, -20.2, 5.0, resolveEye('dot'));

        // Helmet brow visor rim
        drawCapsule(ctx, -9.8, -26.2, 20.0, 3.2, 1.5, evo >= 3 ? '#facc15' : '#93c5fd', 2.2);

        if (evo >= 5) {
          drawRoyalCrown(ctx, 0, -32.2, 0.92);
        }
      });

      // Independent front-right arm carrying big blue/gold heater shield with yellow +
      withPart(
        ctx,
        8.8,
        -10.0,
        bX + pose.frontArmX * 0.65,
        bY + pose.frontArmY * 0.65,
        pose.frontArmRot * 0.28,
        () => {
          drawCartoonShield(
            ctx,
            9.2,
            -9.8,
            '#2563eb',
            '#facc15',
            '#facc15',
            evo >= 3 ? 1.06 : 0.98
          );
        }
      );
      break;
    }

    // 02. SKYBOW — Exact Sheet #02: Bright green pointy hood, peach face, green tunic, brown bow & arrow
    case 'archer': {
      drawArticulatedBoots(ctx, pose, '#78350f');

      // Compact green tunic torso + brown belt
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.0, -15.2, 14.0, 11.2, 4.4, '#22c55e');
        drawCapsule(ctx, -7.0, -9.0, 14.0, 3.2, 1.2, '#92400e', 2.1);
        drawCapsule(ctx, -2.0, -9.3, 4.0, 3.8, 1.0, '#facc15', 1.7);
      });

      // Back arm pulling bowstring
      withPart(ctx, -6.5, -11.0, bX + pose.backArmX, bY + pose.backArmY, pose.backArmRot * 0.4, () => {
        drawCircle(ctx, -6.8, -10.8, 3.4, '#b45309', 2.4);
      });

      // Independent articulated oversized green pointed hood head
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        // Pointy hood tail flicking back-left
        ctx.save();
        ctx.translate(-9.0, -25.0);
        ctx.rotate(pose.plumeSwing * 0.7);
        ctx.beginPath();
        ctx.moveTo(0, -4.5);
        ctx.lineTo(-7.2, -1.5);
        ctx.lineTo(-0.5, 4.2);
        ctx.closePath();
        fillStroke(ctx, evo >= 4 ? '#facc15' : '#16a34a', 2.6);
        ctx.restore();

        // Rounded bright emerald hood
        ctx.beginPath();
        ctx.moveTo(-11.4, -21.5);
        ctx.quadraticCurveTo(-11.0, -35.0, 0.8, -33.5);
        ctx.quadraticCurveTo(11.6, -32.0, 10.6, -20.2);
        ctx.quadraticCurveTo(8.0, -14.2, 0, -14.2);
        ctx.quadraticCurveTo(-9.5, -14.2, -11.4, -21.5);
        ctx.closePath();
        fillStroke(ctx, '#22c55e');

        // Cute round peach face + subtle chin trim + dot eyes
        drawOval(ctx, 1.8, -21.2, 7.2, 6.2, '#fed7aa', 2.5);
        drawSimpleEyes(ctx, 2.5, -21.6, 5.2, resolveEye('dot'));
      });

      // Front arm holding oversized curved wooden bow + nocked arrow
      withPart(
        ctx,
        9.2,
        -12.5,
        bX + pose.frontArmX * 0.65,
        bY + pose.frontArmY * 0.65,
        pose.frontArmRot * 0.32,
        () => {
          const drawPull = Math.max(0, -pose.frontArmRot) * 4.0;
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(8.2, -22.5);
          ctx.lineTo(4.2 - drawPull, -12.5);
          ctx.lineTo(8.2, -2.5);
          ctx.stroke();

          ctx.strokeStyle = INK;
          ctx.lineWidth = 6.6;
          ctx.beginPath();
          ctx.arc(6.8, -12.5, 10.6, -Math.PI * 0.44, Math.PI * 0.44);
          ctx.stroke();
          ctx.strokeStyle = evo >= 3 ? '#facc15' : '#b45309';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(6.8, -12.5, 10.6, -Math.PI * 0.44, Math.PI * 0.44);
          ctx.stroke();

          // Nocked arrow
          ctx.strokeStyle = evo >= 3 ? '#38bdf8' : '#fb923c';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(4.0 - drawPull, -12.5);
          ctx.lineTo(18.0, -12.5);
          ctx.stroke();
          // Tiny bow hand
          drawCircle(ctx, 11.2, -12.5, 2.8, '#b45309', 2.1);
        }
      );
      break;
    }

    // 03. BLAZELING — Exact Sheet #03: Wide purple wizard hat + yellow band, purple flowing robe, BIG glowing lime-yellow orb!
    case 'mage': {
      // Subtle peeking purple shoes under robe hem during walk
      drawArticulatedBoots(ctx, pose, '#4c1d95', 4.0, 5.4, 4.2);

      // Flowing purple wizard robe with flared base & gold clasp
      withPart(ctx, 0, -9, bX, bY, bR, () => {
        ctx.beginPath();
        ctx.moveTo(-7.2, -16.0);
        ctx.lineTo(7.2, -16.0);
        ctx.quadraticCurveTo(10.0, -5.5, 9.2, -1.5);
        ctx.quadraticCurveTo(0, 0.5, -9.8, -1.5);
        ctx.quadraticCurveTo(-10.2, -6.0, -7.2, -16.0);
        ctx.closePath();
        fillStroke(ctx, '#9333ea', LW);
        // Gold front tunic strip
        drawCapsule(ctx, -2.2, -14.2, 4.4, 8.2, 1.8, '#facc15', 1.8);
      });

      // Back purple sleeve arm
      withPart(ctx, -7.2, -11.5, bX + pose.backArmX, bY + pose.backArmY, pose.backArmRot * 0.5, () => {
        drawOval(ctx, -9.0, -10.5, 4.0, 3.0, '#a855f7', 2.5, -0.35);
      });

      // Independent articulated head + HUGE wide-brimmed floppy purple wizard hat with yellow band!
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        // Cute round peach face tucked under hat brim
        drawOval(ctx, 0.6, -19.8, 7.8, 6.2, '#fed7aa', 2.6);
        drawSimpleEyes(ctx, 1.4, -20.0, 5.4, resolveEye('dot'));

        // Wide purple hat brim
        drawOval(ctx, -0.5, -24.5, 14.6, 4.4, '#a855f7', LW);
        // Floppy pointy purple wizard cone
        ctx.save();
        ctx.translate(0, -25.0);
        ctx.rotate(pose.plumeSwing * 0.5);
        ctx.beginPath();
        ctx.moveTo(-9.6, 0);
        ctx.quadraticCurveTo(-5.5, -14.5, 2.8, -15.8);
        ctx.quadraticCurveTo(4.0, -9.5, 9.6, 0);
        ctx.closePath();
        fillStroke(ctx, evo >= 4 ? '#7c3aed' : '#a855f7', LW);
        // Bright yellow hat band
        drawCapsule(ctx, -8.8, -2.6, 17.6, 3.4, 1.4, '#facc15', 2.1);
        ctx.restore();
      });

      // Front casting arm holding BIG glowing bright lime-yellow orb (exact Sheet #03!)
      withPart(
        ctx,
        10.2,
        -12.5,
        bX + pose.frontArmX * 0.85,
        bY + pose.frontArmY * 0.85,
        pose.frontArmRot * 0.5,
        () => {
          drawCapsule(ctx, 4.5, -14.0, 6.2, 4.4, 2.0, '#9333ea', 2.3);
          const pulse = Math.sin(t * 7.5) * 0.55;
          const orbR = (evo >= 3 ? 7.2 : 6.4) + pulse;
          drawCircle(ctx, 12.6, -15.2, orbR, '#22c55e', 2.6);
          drawCircle(ctx, 12.6, -15.2, orbR * 0.68, '#bef264', 0);
          drawCircle(ctx, 11.4, -16.4, orbR * 0.34, '#fefce8', 0);
        }
      );
      break;
    }

    // 04. SUNBLADE — Exact Sheet #04: Golden royal crown with white rim & red gem, yellow-gold armor, blue cape, big silver broadsword
    case 'paladin': {
      // Fluttering royal blue cape behind
      withPart(ctx, -6, -14, bX, bY, bR - pose.plumeSwing * 0.5, () => {
        ctx.beginPath();
        ctx.moveTo(-5.5, -15.0);
        ctx.lineTo(-14.0, -2.5);
        ctx.lineTo(-2.0, -1.8);
        ctx.closePath();
        fillStroke(ctx, '#2563eb', 2.6);
      });

      drawArticulatedBoots(ctx, pose, '#3b82f6');

      // Bright yellow-gold paladin torso
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.4, -15.4, 14.8, 11.4, 4.6, '#facc15');
        drawCapsule(ctx, -2.8, -14.2, 5.6, 8.8, 1.8, '#fef08a', 1.6);
      });

      // Back oversized round golden shoulder pauldron
      withPart(ctx, -8.4, -12.6, bX + pose.backArmX * 0.6, bY + pose.backArmY * 0.6, pose.backArmRot * 0.4, () => {
        drawCircle(ctx, -8.8, -12.6, 4.8, '#facc15', 2.6);
        drawCircle(ctx, -9.6, -13.8, 1.6, '#fef9c3', 0);
      });

      // Independent articulated head + purple-plum trim + golden 3-point crown with white band & red jewel!
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        // Subtle plum-purple inner hair/hood rim on back-left
        drawOval(ctx, -6.5, -21.2, 4.6, 5.6, '#9333ea', 2.4);
        // Cute round peach face
        drawOval(ctx, 1.0, -21.2, 8.6, 7.0, '#fed7aa', LW);
        drawSimpleEyes(ctx, 1.8, -21.4, 5.6, resolveEye('dot'));
        // Exact Sheet #04 royal golden crown with crisp white headband rim!
        drawRoyalCrown(ctx, 0.2, -26.8, evo >= 4 ? 1.08 : 0.96, true);
      });

      // Independent front sword arm wielding big gleaming silver broadsword angled up-right
      withPart(
        ctx,
        8.6,
        -11.2,
        bX + pose.frontArmX,
        bY + pose.frontArmY,
        0.38 + pose.frontArmRot * 1.05,
        () => {
          drawCartoonSword(
            ctx,
            9.2,
            -11.2,
            0.35,
            evo >= 4 ? '#fef08a' : '#f1f5f9',
            '#facc15',
            evo >= 4 ? 19.0 : 16.2
          );
          drawCircle(ctx, 8.2, -10.8, 3.2, '#facc15', 2.2);
        }
      );
      break;
    }

    // 05. SYLPH MENDER — Exact Sheet #05: Bubblegum-pink rounded hood & dress, mint-white fairy wing, green + clover staff!
    case 'fairy': {
      // Independent flapping mint-white fairy wing(s) behind
      withPart(ctx, -6, -15, bX, bY, bR, () => {
        drawCartoonWings(ctx, -15.5, pose.wingFlap, '#dcfce7', 'fairy', evo < 3);
      });

      drawArticulatedBoots(ctx, pose, '#ec4899', 3.8, 5.6, 4.6);

      // Cute bright bubblegum-pink dress/tunic with tiny yellow gem
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        ctx.beginPath();
        ctx.moveTo(-6.8, -15.2);
        ctx.lineTo(6.8, -15.2);
        ctx.quadraticCurveTo(9.2, -6.5, 8.2, -3.5);
        ctx.lineTo(-8.2, -3.5);
        ctx.quadraticCurveTo(-9.2, -6.5, -6.8, -15.2);
        ctx.closePath();
        fillStroke(ctx, '#f472b6', LW);
        drawCircle(ctx, 0.5, -10.5, 1.9, '#fef08a', 0);
      });

      // Independent articulated pink hooded head + cute peach face
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        drawCapsule(ctx, -10.2, -31.0, 20.4, 16.8, 8.4, '#f472b6');
        drawOval(ctx, 1.4, -21.8, 7.0, 6.0, '#ffedd5', 2.4);
        drawSimpleEyes(ctx, 1.8, -21.8, 5.0, resolveEye('dot'));
      });

      // Front arm holding brown wooden staff topped with bold green 4-leaf + healing clover!
      withPart(
        ctx,
        9.8,
        -11.0,
        bX + pose.frontArmX * 0.8,
        bY + pose.frontArmY * 0.8,
        pose.frontArmRot * 0.55,
        () => {
          drawCapsule(ctx, 8.4, -22.5, 3.6, 20.5, 1.5, '#d97706', 2.4);
          // Bold 4-leaf green + clover emblem at top of staff
          const cx = 10.2;
          const cy = -25.2;
          drawCircle(ctx, cx, cy - 4.0, 3.2, '#22c55e', 2.2);
          drawCircle(ctx, cx, cy + 4.0, 3.2, '#22c55e', 2.2);
          drawCircle(ctx, cx - 4.0, cy, 3.2, '#22c55e', 2.2);
          drawCircle(ctx, cx + 4.0, cy, 3.2, '#22c55e', 2.2);
          drawCircle(ctx, cx, cy, 2.6, '#bbf7d0', 0);
        }
      );
      break;
    }

    // 06. VALKYR LANCER — Exact Sheet #06: Blue helmet with white curved Viking horns, white feathered angel wing, blue armor, silver lance!
    case 'valkyrie': {
      // Independent flapping white feathered angel wing(s)
      withPart(ctx, -6, -15, bX, bY, bR, () => {
        drawCartoonWings(ctx, -15.5, pose.wingFlap, '#f8fafc', 'angel', evo < 3);
      });

      drawArticulatedBoots(ctx, pose, '#6366f1');

      // Sky-blue armored valkyrie body with gold trim
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.2, -15.2, 14.4, 11.2, 4.6, '#3b82f6');
        drawCapsule(ctx, -2.8, -14.2, 5.6, 8.8, 1.8, '#93c5fd', 1.8);
      });

      // Independent articulated head + sky-blue horned helmet!
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        // Peach face
        drawOval(ctx, 0.8, -20.8, 8.2, 6.8, '#fed7aa', LW);
        drawSimpleEyes(ctx, 1.6, -21.0, 5.2, resolveEye('dot'));

        // Curved white/grey Valkyrie horns rising from helmet sides (exact Sheet #06!)
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 7.8, -26.5);
          ctx.quadraticCurveTo(s * 14.5, -29.8, s * 11.8, -36.5);
          ctx.quadraticCurveTo(s * 8.8, -32.2, s * 5.8, -29.2);
          ctx.closePath();
          fillStroke(ctx, '#e2e8f0', 2.5);
        }

        // Sky-blue dome helmet cap
        ctx.beginPath();
        ctx.arc(0.4, -23.2, 9.8, Math.PI, 0);
        ctx.closePath();
        fillStroke(ctx, '#3b82f6', LW);
        drawCircle(ctx, 0.4, -27.2, 1.8, '#bae6fd', 0);
      });

      // Independent front lance/sword arm!
      withPart(
        ctx,
        8.6,
        -11.2,
        bX + pose.frontArmX,
        bY + pose.frontArmY,
        0.42 + pose.frontArmRot * 1.0,
        () => {
          drawCartoonSword(
            ctx,
            9.2,
            -11.2,
            0.42,
            evo >= 4 ? '#38bdf8' : '#f8fafc',
            '#facc15',
            evo >= 4 ? 19.5 : 16.8
          );
          drawCircle(ctx, 8.0, -10.8, 3.0, '#facc15', 2.1);
        }
      );
      break;
    }

    // 07. SCRAP IMP — Exact Sheet #07: Bright lime-green goblin, HUGE pointy triangular ears, olive tunic + bright orange stripe, long spear!
    case 'goblin': {
      drawArticulatedBoots(ctx, pose, '#4ade80');

      // Compact olive-green tunic with bright orange-red sash stripe
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -6.8, -14.6, 13.6, 10.6, 4.2, '#15803d');
        drawCapsule(ctx, -6.8, -10.8, 13.6, 3.8, 1.2, '#f97316', 2.0);
      });

      // Independent articulated goblin head with HUGE pointy triangular ears!
      withPart(ctx, 0, -21, hX, hY, hR, () => {
        // Huge pointy ears (bounce subtly with plumeSwing)
        ctx.beginPath();
        ctx.moveTo(-7.5, -22.5);
        ctx.lineTo(-18.2, -25.8 + pose.plumeSwing * 6);
        ctx.lineTo(-8.5, -17.5);
        ctx.closePath();
        fillStroke(ctx, '#4ade80', 2.7);

        ctx.beginPath();
        ctx.moveTo(7.5, -22.5);
        ctx.lineTo(17.5, -25.8 - pose.plumeSwing * 6);
        ctx.lineTo(8.5, -17.5);
        ctx.closePath();
        fillStroke(ctx, '#4ade80', 2.7);

        // Oversized bright lime-green goblin head
        drawOval(ctx, 0, -21.5, 9.8, 8.2, '#4ade80', LW);
        drawSimpleEyes(ctx, 1.2, -21.8, 6.2, resolveEye('angry'));
        // Cheeky smirk
        if (pose.eyeOverride !== 'hit' && pose.eyeOverride !== 'dead') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(-2.0, -17.2);
          ctx.quadraticCurveTo(1.2, -15.6, 4.4, -17.2);
          ctx.stroke();
        }
      });

      // Independent front arm thrusting oversized wooden spear with white triangular blade tip!
      withPart(
        ctx,
        9.4,
        -10.5,
        bX + pose.frontArmX,
        bY + pose.frontArmY,
        0.18 + pose.frontArmRot * 0.95,
        () => {
          drawCapsule(ctx, 8.2, -23.0, 3.4, 21.5, 1.4, '#d97706', 2.4);
          ctx.beginPath();
          ctx.moveTo(5.6, -21.5);
          ctx.lineTo(9.9, -33.0);
          ctx.lineTo(14.2, -21.5);
          ctx.closePath();
          fillStroke(ctx, evo >= 3 ? '#fb923c' : '#f1f5f9', 2.5);
        }
      );
      break;
    }

    // 08. DREAD REAVER — Exact Sheet #08: Dark charcoal horned demon-iron helmet, black visor with glowing ORANGE eyes & fiery mouth bar, orange magma hammer!
    case 'reaver': {
      drawArticulatedBoots(ctx, pose, '#475569', 5.0);

      // Back arm spiky iron gauntlet
      withPart(ctx, -9.2, -12.0, bX + pose.backArmX, bY + pose.backArmY, pose.backArmRot * 0.6, () => {
        ctx.beginPath();
        ctx.moveTo(-7.2, -14.2);
        ctx.lineTo(-15.5, -15.2);
        ctx.lineTo(-12.2, -7.8);
        ctx.lineTo(-6.5, -9.5);
        ctx.closePath();
        fillStroke(ctx, '#64748b', 2.6);
      });

      // Dark iron armored torso with glowing orange chest diamond
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.8, -15.5, 15.6, 11.4, 4.6, '#475569');
        drawStar4(ctx, 0.5, -10.0, 3.2, '#f97316', 1.4);
      });

      // Independent articulated dark charcoal horned helmet + glowing orange eyes & fiery mouth!
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        // Thick curved dark-grey demon horns
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 7.8, -26.5);
          ctx.quadraticCurveTo(s * 15.2, -29.8, s * 12.6, -37.2);
          ctx.quadraticCurveTo(s * 9.0, -32.2, s * 5.8, -29.0);
          ctx.closePath();
          fillStroke(ctx, '#64748b', 2.6);
        }

        // Rounded charcoal iron helmet
        drawCapsule(ctx, -10.2, -31.0, 20.4, 16.8, 7.6, '#64748b');

        // Deep black visor + glowing orange round eyes + fiery orange jaw bar (exact Sheet #08!)
        drawCapsule(ctx, -6.8, -25.4, 14.6, 8.6, 3.4, '#0f172a', 2.2);
        drawSimpleEyes(ctx, 0.5, -22.2, 6.2, resolveEye('glow'), '#fb923c');
        // Fiery orange jaw/mouth bar
        drawCapsule(ctx, -4.6, -19.2, 10.2, 2.2, 1.0, '#f97316', 0);
      });

      // Independent front arm swinging glowing ORANGE magma warhammer!
      withPart(
        ctx,
        9.4,
        -11.2,
        bX + pose.frontArmX,
        bY + pose.frontArmY,
        0.3 + pose.frontArmRot * 1.15,
        () => {
          drawMagmaHammer(ctx, 9.8, -10.5, 0.38, '#f97316', '#fde047', 13.5);
        }
      );
      break;
    }

    // 09. HEX CALLER — Exact Sheet #09: Big round purple hood, dark interior, glowing PINK oval eyes, purple robe, staff with WHITE CARTOON SKULL!
    case 'warlock': {
      drawArticulatedBoots(ctx, pose, '#3b0764', 4.2, 5.8, 4.4);

      // Compact purple warlock robe with pink-lavender center panel
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.6, -15.4, 15.2, 11.4, 4.8, '#7e22ce');
        drawCapsule(ctx, -2.8, -14.2, 5.6, 9.4, 1.8, '#f472b6', 1.8);
      });

      // Back purple sleeve arm
      withPart(ctx, -7.8, -11.2, bX + pose.backArmX, bY + pose.backArmY, pose.backArmRot * 0.5, () => {
        drawOval(ctx, -9.2, -10.5, 3.6, 2.8, '#9333ea', 2.4, -0.3);
      });

      // Independent articulated big round purple hood + shadowed face + glowing pink oval eyes!
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        drawCapsule(ctx, -10.8, -32.2, 21.6, 18.2, 9.4, '#9333ea');
        drawOval(ctx, 1.0, -22.2, 7.2, 5.8, '#1e1033', 2.4);
        drawSimpleEyes(ctx, 1.2, -22.2, 6.0, resolveEye('glow'), '#f472b6');
      });

      // Independent front arm holding dark purple staff topped with WHITE CARTOON SKULL!
      withPart(
        ctx,
        10.2,
        -10.5,
        bX + pose.frontArmX * 0.8,
        bY + pose.frontArmY * 0.8,
        pose.frontArmRot * 0.55,
        () => {
          drawCapsule(ctx, 8.8, -21.0, 3.6, 19.0, 1.4, '#581c87', 2.3);
          // Cute white cartoon skull topper (exact Sheet #09!)
          drawCircle(ctx, 10.6, -24.2, 5.8, '#f8fafc', 2.6);
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(8.6, -24.4, 1.4, 0, Math.PI * 2);
          ctx.arc(12.6, -24.4, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      );
      break;
    }

    // 10. CINDER FIEND — Exact Sheet #10: Bright red horned devil, wide pointed bat wings, angry V-brows & glowing yellow eyes, fiery yellow dagger!
    case 'demon': {
      // Independent flapping wide red bat wings
      withPart(ctx, 0, -14, bX, bY, bR, () => {
        drawCartoonWings(ctx, -14.5, pose.wingFlap, '#dc2626', 'bat');
      });

      drawArticulatedBoots(ctx, pose, '#b91c1c');

      // Compact bright red demon body + golden-orange oval belly
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.4, -15.0, 14.8, 11.0, 4.8, '#ef4444');
        drawOval(ctx, 0.8, -9.5, 4.4, 3.5, '#fb923c', 1.8);
      });

      // Independent articulated red devil head + dark curved horns + glowing yellow angry eyes!
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 5.8, -27.5);
          ctx.quadraticCurveTo(s * 12.6, -33.2, s * 9.8, -38.0);
          ctx.quadraticCurveTo(s * 6.2, -33.6, s * 3.2, -29.0);
          ctx.closePath();
          fillStroke(ctx, evo >= 4 ? '#facc15' : '#7f1d1d', 2.5);
        }

        drawOval(ctx, 0.4, -22.0, 9.8, 8.2, '#ef4444', LW);
        drawSimpleEyes(ctx, 1.2, -21.8, 6.2, resolveEye('glow'), '#fef08a');
        // Bold angry V-brow
        if (pose.eyeOverride !== 'hit' && pose.eyeOverride !== 'dead') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-4.8, -25.6);
          ctx.lineTo(1.2, -23.2);
          ctx.lineTo(7.2, -25.6);
          ctx.stroke();
        }
      });

      // Front arm holding bright fiery yellow-orange blade!
      withPart(
        ctx,
        9.4,
        -10.5,
        bX + pose.frontArmX,
        bY + pose.frontArmY,
        0.25 + pose.frontArmRot * 1.05,
        () => {
          drawCartoonSword(ctx, 10.2, -10.5, 0.32, '#facc15', '#ea580c', 13.5);
        }
      );
      break;
    }

    // 11. PLAGUE THROWER — Exact Sheet #11: Rounded dark slate-teal hazmat hood, black mask, 2 HUGE glowing neon-green eyes, emerald tunic, BIG glowing lime orb!
    case 'alchemist': {
      drawArticulatedBoots(ctx, pose, '#334155');

      // Emerald-green tunic + reddish-brown belt
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.2, -15.2, 14.4, 11.2, 4.6, '#16a34a');
        drawCapsule(ctx, -7.2, -9.2, 14.4, 3.4, 1.2, '#9a3412', 2.0);
      });

      // Independent articulated rounded dark slate-teal hazmat hood + pitch-black face + HUGE glowing neon-green eyes!
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        drawCapsule(ctx, -10.8, -31.8, 21.6, 17.6, 9.0, '#475569');
        drawOval(ctx, 1.2, -22.2, 7.6, 6.2, '#0f172a', 2.4);

        if (pose.eyeOverride === 'hit' || pose.eyeOverride === 'dead') {
          drawSimpleEyes(ctx, 1.4, -22.2, 6.8, pose.eyeOverride, '#84cc16');
        } else {
          drawCircle(ctx, -2.0, -22.2, 3.0, '#4ade80', 0);
          drawCircle(ctx, 4.8, -22.2, 3.0, '#4ade80', 0);
          drawCircle(ctx, -2.8, -23.0, 1.1, '#dcfce7', 0);
          drawCircle(ctx, 4.0, -23.0, 1.1, '#dcfce7', 0);
        }
      });

      // Front arm holding BIG glowing round neon-lime toxic orb/flask (exact Sheet #11!)
      withPart(
        ctx,
        10.2,
        -11.5,
        bX + pose.frontArmX * 0.9,
        bY + pose.frontArmY * 0.9,
        pose.frontArmRot * 0.65,
        () => {
          const pulse = Math.sin(t * 7) * 0.45;
          drawCircle(ctx, 11.4, -12.8, 6.6 + pulse, '#84cc16', LW);
          drawCircle(ctx, 10.0, -14.4, 2.4, '#fef9c3', 0);
        }
      );
      break;
    }

    // 12. OBSIDIAN BRUTE — Exact Sheet #12: Wide bulky dark-charcoal armored juggernaut, 2 pointed iron ear-horns, glowing ORANGE eyes, big round shield-pauldron & magma hammer!
    case 'brute': {
      drawArticulatedBoots(ctx, pose, '#334155', 5.8, 7.8, 6.0);

      // Extra-wide dark charcoal armored torso with glowing orange core dot
      withPart(ctx, 0, -11, bX, bY, bR, () => {
        drawCapsule(ctx, -9.8, -17.0, 19.6, 13.0, 5.4, '#475569');
        drawStar4(ctx, 0.5, -10.8, 3.4, '#f97316', 1.4);
      });

      // Back arm HUGE oversized round dark-grey boulder pauldron/shield (exact Sheet #12!)
      withPart(ctx, -11.0, -12.0, bX + pose.backArmX * 0.7, bY + pose.backArmY * 0.7, pose.backArmRot * 0.4, () => {
        drawCircle(ctx, -11.4, -12.0, 6.2, '#64748b', LW);
        drawOval(ctx, -12.8, -14.0, 2.2, 1.3, '#94a3b8', 0, -0.4);
      });

      // Independent articulated charcoal helmet with 2 pointed iron ear-horns + glowing orange eyes!
      withPart(ctx, 0, -23, hX, hY, hR, () => {
        // Two pointed triangular iron ear-horns on top (exact Sheet #12!)
        ctx.beginPath();
        ctx.moveTo(-8.5, -28.5);
        ctx.lineTo(-9.5, -36.5);
        ctx.lineTo(-2.5, -30.5);
        ctx.closePath();
        fillStroke(ctx, '#64748b', 2.6);

        ctx.beginPath();
        ctx.moveTo(8.5, -28.5);
        ctx.lineTo(9.5, -36.5);
        ctx.lineTo(2.5, -30.5);
        ctx.closePath();
        fillStroke(ctx, '#64748b', 2.6);

        // Bulky dark charcoal helmet dome
        drawCapsule(ctx, -10.6, -31.8, 21.2, 16.4, 7.8, '#64748b');

        // Black visor with 2 bright glowing orange-amber round eyes!
        drawCapsule(ctx, -6.8, -25.2, 14.6, 7.4, 3.4, '#0f172a', 2.3);
        drawSimpleEyes(ctx, 0.6, -21.6, 6.2, resolveEye('glow'), '#fb923c');
      });

      // Independent front arm swinging glowing ORANGE magma hammer!
      withPart(
        ctx,
        11.2,
        -11.5,
        bX + pose.frontArmX,
        bY + pose.frontArmY,
        0.28 + pose.frontArmRot * 1.15,
        () => {
          drawMagmaHammer(ctx, 11.4, -10.5, 0.36, '#f97316', '#facc15', 14.5);
        }
      );
      break;
    }

    // 13. FROST WOLF — Exact Sheet #13: Cute chunky quadruped SKY-BLUE & WHITE wolf with fluffy white chest/muzzle, pointy ears, wagging white-tipped tail!
    case 'wolf': {
      // Independent wagging fluffy blue & white wolf tail behind
      withPart(ctx, -11.0, -10.0, bX, bY, bR + pose.tailWag, () => {
        ctx.beginPath();
        ctx.moveTo(-9.5, -10.0);
        ctx.quadraticCurveTo(-18.5, -14.5, -18.5, -6.5);
        ctx.quadraticCurveTo(-16.0, -2.5, -9.5, -6.0);
        ctx.closePath();
        fillStroke(ctx, '#f8fafc', 2.7);
      });

      // Articulated 4 quadruped paws (front & back pairs alternate cleanly on walk/run!)
      ctx.save();
      ctx.translate(-6.5 + pose.leftLegX, -3.0 + pose.leftLegY);
      ctx.rotate(pose.leftLegRot);
      drawCapsule(ctx, -3.0, -3.0, 6.0, 6.2, 2.5, '#0ea5e9', 2.7);
      ctx.restore();

      ctx.save();
      ctx.translate(6.2 + pose.rightLegX, -3.0 + pose.rightLegY);
      ctx.rotate(pose.rightLegRot);
      drawCapsule(ctx, -3.0, -3.0, 6.0, 6.2, 2.5, '#f8fafc', 2.7);
      ctx.restore();

      // Compact chubby sky-blue body with fluffy white chest/belly
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -10.8, -15.6, 20.6, 11.4, 5.6, '#0ea5e9');
        // Fluffy white chest & underbelly
        drawOval(ctx, 3.0, -8.5, 7.6, 4.4, '#f8fafc', 0);
      });

      // Independent articulated oversized cute sky-blue & white wolf head!
      withPart(ctx, 4.5, -20.5, hX, hY, hR, () => {
        // Pointy blue wolf ears
        ctx.beginPath();
        ctx.moveTo(-2.2, -25.8);
        ctx.lineTo(-3.8, -34.0);
        ctx.lineTo(2.4, -27.4);
        ctx.closePath();
        fillStroke(ctx, '#0284c7', 2.6);

        ctx.beginPath();
        ctx.moveTo(5.0, -26.2);
        ctx.lineTo(9.2, -33.8);
        ctx.lineTo(10.6, -24.5);
        ctx.closePath();
        fillStroke(ctx, '#0284c7', 2.6);

        // Sky-blue upper head
        drawOval(ctx, 4.2, -20.8, 9.6, 8.0, '#0ea5e9', LW);
        // Fluffy white lower cheek + big rounded snout (exact Sheet #13!)
        drawOval(ctx, 6.8, -17.6, 8.2, 5.2, '#f8fafc', 2.4);
        // Cute black button nose
        drawCircle(ctx, 13.6, -18.8, 2.0, INK, 0);
        // Friendly cartoon smile
        if (pose.eyeOverride !== 'hit' && pose.eyeOverride !== 'dead') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(10.8, -16.8, 2.6, 0.1 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
        drawSimpleEyes(ctx, 5.2, -21.8, 5.2, resolveEye('dot'));

        if (evo >= 3) {
          drawStar4(ctx, -3.5, -18.5, 3.6, '#bae6fd', 1.6);
        }
      });
      break;
    }

    // 14. MOSS GOLEM — Exact Sheet #14: Wide grey stone boulder body, 2 thick lush green moss pads on top, pale green eyes, 2 MASSIVE oversized round grey boulder fists!
    case 'golem': {
      drawArticulatedBoots(ctx, pose, '#475569', 5.8, 7.6, 5.6);

      // Wide chunky rounded grey stone boulder body + glowing lime eyes + lush moss pads on top!
      withPart(ctx, 0, -14, bX, bY, bR, () => {
        drawCapsule(ctx, -10.8, -25.0, 21.6, 20.4, 9.6, '#64748b');
        // Subtle flat stone highlight
        drawOval(ctx, -1.5, -19.0, 6.2, 4.2, '#94a3b8', 0);

        // Two thick lush bright-green moss pads across top (exact Sheet #14!)
        drawOval(ctx, -4.6, -24.8, 6.4, 3.8, '#22c55e', 2.5, -0.18);
        drawOval(ctx, 4.8, -24.2, 5.6, 3.4, '#4ade80', 2.5, 0.22);

        if (evo >= 3) {
          drawCircle(ctx, 0, -28.0, 3.2, '#f472b6', 2.0);
          drawCircle(ctx, 0, -28.0, 1.3, '#facc15', 0);
        }

        // Expressive glowing pale-green eyes right on stone face!
        drawSimpleEyes(ctx, 1.2, -17.5, 7.6, resolveEye('glow'), '#86efac');
      });

      // Independent articulated MASSIVE round grey stone fists (left & right punch independently!)
      withPart(ctx, -12.6, -11.0, bX + pose.backArmX * 1.15, bY + pose.backArmY * 1.15, 0, () => {
        drawCircle(ctx, -12.6, -11.0, 6.6, '#64748b', LW);
        drawOval(ctx, -14.2, -13.2, 2.2, 1.4, '#94a3b8', 0, -0.4);
      });

      withPart(
        ctx,
        12.6,
        -11.0,
        bX + pose.frontArmX * 1.35,
        bY + pose.frontArmY * 1.15,
        0,
        () => {
          drawCircle(ctx, 12.6, -11.0, 6.8, '#64748b', LW);
          drawOval(ctx, 11.2, -13.2, 2.2, 1.4, '#94a3b8', 0, -0.4);
        }
      );
      break;
    }

    // 15. GEL HOPPER — Exact Sheet #15: Adorable dome-shaped bright mint/emerald green slime blob, white gloss highlight, dot eyes, pink blush cheeks, cute U-smile!
    case 'slime': {
      // Hop & bounce articulated via pose.bodyY & pose.bodySquash
      const hopStretch = pose.leftLegY < -0.5 || pose.rightLegY < -0.5 ? 1.08 : 1.0;
      const hopWidth = hopStretch > 1 ? 0.92 : 1.04;
      ctx.save();
      ctx.translate(bX, bY + Math.min(pose.leftLegY, pose.rightLegY) * 1.4);
      ctx.rotate(bR);
      ctx.scale(hopWidth, hopStretch);

      // Cute smooth dome jelly silhouette (exact Sheet #15!)
      ctx.beginPath();
      ctx.moveTo(-13.2, -1.6);
      ctx.quadraticCurveTo(-13.6, -24.0, 0, -24.5);
      ctx.quadraticCurveTo(13.6, -24.0, 13.2, -1.6);
      ctx.quadraticCurveTo(0, 1.2, -13.2, -1.6);
      ctx.closePath();
      fillStroke(ctx, evo >= 4 ? '#10b981' : '#34d399', LW);

      // Crisp flat white glossy specular pill on top-left
      drawOval(ctx, -5.8, -17.5, 3.0, 1.7, '#ffffff', 0, -0.52);

      // Cute black dot eyes + pink blush cheeks + U-shaped smile!
      drawSimpleEyes(ctx, 0.8, -11.5, 7.6, resolveEye('happy'));
      if (pose.eyeOverride !== 'hit' && pose.eyeOverride !== 'dead') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0.8, -8.8, 2.7, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }

      if (evo >= 3) {
        drawCircle(ctx, -13.0, -21.5 + Math.sin(t * 6) * 2, 3.2, '#6ee7b7', 2.2);
      }
      ctx.restore();
      break;
    }

    // 16. EMBER DRAKE — Exact Sheet #16: Cute chunky bright ORANGE dragon, golden-yellow chest, red pointed bat wing, 2 red-tipped horns, cute smiling snout!
    case 'dragon': {
      // Independent flapping crimson bat wing on back
      withPart(ctx, -5.5, -14.5, bX, bY, bR, () => {
        drawCartoonWings(ctx, -14.8, pose.wingFlap, '#dc2626', 'bat', true);
      });

      // Wagging orange curling tail with golden tip
      withPart(ctx, -7.5, -7.5, bX, bY, bR + pose.tailWag, () => {
        ctx.beginPath();
        ctx.moveTo(-6.5, -7.5);
        ctx.quadraticCurveTo(-15.5, -6.5, -14.5, -14.0);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.0;
        ctx.stroke();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3.0;
        ctx.stroke();
        drawCircle(ctx, -14.5, -15.2, 2.8, '#facc15', 2.0);
      });

      drawArticulatedBoots(ctx, pose, '#ea580c', 4.4, 6.2, 5.0);

      // Compact round orange dragon body + bright golden-yellow chest/belly
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawOval(ctx, 0, -10.5, 9.0, 7.6, '#f97316', LW);
        drawOval(ctx, 2.2, -9.8, 5.4, 5.2, '#fde047', 1.8);
      });

      // Independent articulated cute orange dragon head + smiling snout + 2 red horns!
      withPart(ctx, 2.5, -21.5, hX, hY, hR, () => {
        // Two small red-tipped horns
        for (const hx of [-2.8, 2.8]) {
          ctx.beginPath();
          ctx.moveTo(hx - 2.2, -27.2);
          ctx.lineTo(hx - 1.2, -34.5);
          ctx.lineTo(hx + 2.4, -28.0);
          ctx.closePath();
          fillStroke(ctx, '#dc2626', 2.4);
        }

        // Rounded bright orange head + prominent cute snout
        drawOval(ctx, 2.2, -21.8, 9.6, 8.0, '#f97316', LW);
        drawOval(ctx, 9.6, -20.2, 5.6, 4.4, '#fb923c', 2.6);
        drawCircle(ctx, 12.6, -21.4, 1.1, INK, 0);

        // Happy dragon grin along snout (exact Sheet #16!)
        if (pose.eyeOverride !== 'hit' && pose.eyeOverride !== 'dead') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(6.2, -18.2);
          ctx.quadraticCurveTo(9.8, -16.8, 13.0, -18.4);
          ctx.stroke();
        }
        drawSimpleEyes(ctx, 4.4, -23.0, 5.4, resolveEye('dot'));
      });
      break;
    }

    // 17. THORN WEAVER — Exact Sheet #17: Warm brown tree-trunk body, BIG puffy bright-green leafy canopy dotted with PINK blossoms, HUGE glowing yellow-orange eyes, leafy blossom staff!
    case 'treant': {
      drawArticulatedBoots(ctx, pose, '#78350f', 4.6, 6.4, 5.2);

      // Chunky warm brown tree-trunk body + glowing amber-yellow eyes under leafy brow!
      withPart(ctx, 0, -12, bX, bY, bR, () => {
        drawCapsule(ctx, -8.2, -19.5, 16.4, 15.5, 5.4, '#92400e');
        drawOval(ctx, 0.8, -14.8, 6.8, 5.0, '#78350f', 2.1);
        // HUGE glowing yellow-orange eyes (exact Sheet #17!)
        drawSimpleEyes(ctx, 1.0, -14.8, 6.0, resolveEye('glow'), '#facc15');
      });

      // Independent articulated BIG puffy bright-green leafy canopy with pink blossoms!
      withPart(ctx, 0, -24, hX, hY, hR, () => {
        drawOval(ctx, 0, -24.5, 13.4, 8.6, '#22c55e', LW);
        drawCircle(ctx, -7.2, -26.5, 5.0, '#4ade80', 2.5);
        drawCircle(ctx, 7.2, -26.5, 5.0, '#4ade80', 2.5);
        drawCircle(ctx, 0, -29.2, 5.4, '#22c55e', 2.5);
        // Bright pink/magenta blossoms dotted on leafy canopy (exact Sheet #17!)
        drawCircle(ctx, -6.2, -27.5, 2.7, '#ec4899', 1.8);
        drawCircle(ctx, 5.4, -26.2, 2.7, '#ec4899', 1.8);
        if (evo >= 3) {
          drawCircle(ctx, 0, -31.2, 2.8, '#facc15', 1.8);
        }
      });

      // Front arm holding leafy pink-blossom nature staff!
      withPart(
        ctx,
        10.4,
        -11.5,
        bX + pose.frontArmX * 0.8,
        bY + pose.frontArmY * 0.8,
        pose.frontArmRot * 0.55,
        () => {
          drawCapsule(ctx, 9.0, -21.5, 3.6, 17.5, 1.5, '#78350f', 2.3);
          drawCircle(ctx, 10.8, -23.8, 5.4, '#22c55e', 2.5);
          drawCircle(ctx, 10.8, -23.8, 2.8, '#ec4899', 0);
        }
      );
      break;
    }

    // 18. STORM WASP — Exact Sheet #18: Chubby yellow-and-black striped wasp body, 2 crisp WHITE/ice-blue oval buzzing wings, black head with curly antennae & yellow dot eyes!
    case 'wasp': {
      // Independent rapid-buzzing crisp white/ice-blue oval wings
      withPart(ctx, 0, -16, bX, bY, bR, () => {
        drawCartoonWings(ctx, -18.5, pose.wingFlap, '#f0f9ff', 'wasp');
      });

      withPart(ctx, 0, -12, bX, bY, bR - 0.14, () => {
        // Pointy black stinger at bottom-left
        ctx.beginPath();
        ctx.moveTo(-8.5, -10.0);
        ctx.lineTo(-16.2, -7.2);
        ctx.lineTo(-8.5, -5.2);
        ctx.closePath();
        fillStroke(ctx, '#1e293b', 2.4);

        // Chubby yellow & black striped abdomen
        drawOval(ctx, -1.0, -11.5, 11.4, 9.0, '#facc15', LW);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(-1.0, -11.5, 10.6, 8.2, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-7.5, -21.0, 3.4, 20.0);
        ctx.fillRect(-1.2, -21.0, 3.4, 20.0);
        ctx.restore();
        // Clean outer stroke over stripes
        ctx.beginPath();
        ctx.ellipse(-1.0, -11.5, 11.4, 9.0, 0, 0, Math.PI * 2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = LW;
        ctx.stroke();
      });

      // Independent articulated dark head on right + curly antennae + bright yellow eyes (exact Sheet #18!)
      withPart(ctx, 7.2, -14.5, hX, hY, hR, () => {
        // Curly black antennae
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(5.0, -21.5);
        ctx.quadraticCurveTo(3.5, -28.0, 7.5, -27.5);
        ctx.moveTo(9.0, -20.5);
        ctx.quadraticCurveTo(10.5, -27.0, 14.2, -25.8);
        ctx.stroke();

        drawCircle(ctx, 7.2, -14.2, 6.2, '#1e293b', LW);
        drawSimpleEyes(ctx, 8.4, -14.6, 4.4, resolveEye('glow'), '#facc15');
      });
      break;
    }

    // 19. AEGIS BOT — Exact Sheet #19: Smooth round white/sky-blue robot, glowing cyan antenna ball, black visor with 2 cyan oval eyes, ROYAL-BLUE shield with WHITE + cross!
    case 'robot': {
      drawArticulatedBoots(ctx, pose, '#38bdf8');

      // Compact sky-blue robot torso with glowing cyan chest core
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.4, -15.4, 14.8, 11.4, 4.8, '#38bdf8');
        drawCircle(ctx, 0.2, -10.2, 3.2, '#e0f2fe', 2.0);
      });

      // Back robot arm
      withPart(ctx, -8.2, -11.5, bX + pose.backArmX, bY + pose.backArmY, pose.backArmRot * 0.5, () => {
        drawCapsule(ctx, -10.5, -13.5, 4.6, 7.6, 2.2, '#93c5fd', 2.4);
      });

      // Independent articulated oversized rounded white/sky-blue robot head + cyan antenna orb!
      withPart(ctx, 0, -23, hX, hY, hR, () => {
        // Glowing cyan round antenna ball on top (exact Sheet #19!)
        ctx.save();
        ctx.translate(0, -31.2);
        ctx.rotate(pose.plumeSwing * 0.7);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -4.5);
        ctx.stroke();
        drawCircle(ctx, 0, -7.0, 3.4, '#38bdf8', 2.4);
        drawCircle(ctx, -1.0, -8.0, 1.1, '#e0f2fe', 0);
        ctx.restore();

        drawCapsule(ctx, -10.4, -31.4, 20.8, 16.8, 8.4, '#e0f2fe');
        // Wide dark visor band + 2 glowing cyan oval eyes
        drawCapsule(ctx, -7.4, -26.2, 15.6, 7.8, 3.8, '#0f172a', 2.3);
        drawSimpleEyes(ctx, 0.8, -22.4, 6.4, resolveEye('glow'), '#38bdf8');
      });

      // Independent front arm holding ROYAL-BLUE heater shield with BOLD WHITE + CROSS (exact Sheet #19!)
      withPart(
        ctx,
        9.4,
        -10.0,
        bX + pose.frontArmX * 0.65,
        bY + pose.frontArmY * 0.65,
        pose.frontArmRot * 0.28,
        () => {
          drawCartoonShield(
            ctx,
            9.8,
            -9.8,
            '#2563eb',
            evo >= 3 ? '#38bdf8' : '#0284c7',
            '#ffffff',
            0.98
          );
        }
      );
      break;
    }

    // 20. RAIL VANGUARD — Exact Sheet #20: Smooth rounded white/light-blue visor helmet, black pill visor + glowing CYAN horizontal eye bar, slate-blue body, LONG glowing cyan railgun!
    case 'sniper': {
      drawArticulatedBoots(ctx, pose, '#475569');

      // Compact slate-grey & sky-blue armor torso
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.2, -15.2, 14.4, 11.2, 4.6, '#64748b');
        drawCapsule(ctx, -3.4, -14.2, 6.8, 8.8, 2.0, '#93c5fd', 1.8);
      });

      // Independent articulated smooth white/light-blue sci-fi trooper helmet!
      withPart(ctx, 0, -23, hX, hY, hR, () => {
        drawCapsule(ctx, -10.4, -31.4, 20.8, 17.0, 8.4, '#e0f2fe');
        // Wide dark pill visor + sleek glowing CYAN horizontal bar (exact Sheet #20!)
        drawCapsule(ctx, -5.8, -25.8, 14.6, 6.6, 3.3, '#0f172a', 2.3);
        if (pose.eyeOverride === 'hit' || pose.eyeOverride === 'dead') {
          drawSimpleEyes(ctx, 1.6, -22.5, 6.0, pose.eyeOverride, '#22d3ee');
        } else {
          drawCapsule(ctx, -3.4, -24.1, 10.2, 3.2, 1.5, '#22d3ee', 0);
          drawCircle(ctx, -1.2, -22.5, 1.1, '#ffffff', 0);
        }
      });

      // Independent front arm aiming LONG glowing CYAN railgun rifle straight right!
      withPart(
        ctx,
        5.0,
        -10.8,
        bX + pose.frontArmX * 0.75,
        bY + pose.frontArmY * 0.55,
        pose.frontArmRot * 0.3,
        () => {
          drawCapsule(ctx, -2.5, -14.0, 19.5, 6.8, 2.5, '#334155', 2.6);
          drawCapsule(ctx, 3.0, -12.4, 12.2, 3.6, 1.4, '#38bdf8', 0);
          drawCircle(ctx, 17.2, -10.6, 2.8, '#67e8f9', 2.0);
          // Front grip hand
          drawCircle(ctx, 4.5, -9.2, 2.8, '#64748b', 2.1);
        }
      );
      break;
    }

    // 21. VOLT TURRET — Exact Sheet #21: Dark-grey sloped armored chassis, TWO BIG CHUNKY ROTATING WHEELS, OVERSIZED angled BRIGHT YELLOW-ORANGE barrel!
    case 'turret': {
      // Sloped dark-grey armored carriage + oversized yellow-orange cannon barrel!
      withPart(ctx, 0, -14, bX, bY, bR, () => {
        drawCapsule(ctx, -10.8, -21.2, 19.6, 13.8, 6.0, '#64748b');
        drawOval(ctx, -4.0, -16.5, 4.8, 3.0, '#94a3b8', 0);

        // Oversized angled bright yellow-orange cannon barrel (recoils backward on attack!)
        const recoilX = -Math.max(0, pose.frontArmRot) * 3.0;
        ctx.save();
        ctx.translate(2.0 + recoilX, -20.0);
        ctx.rotate(-0.34 - pose.frontArmRot * 0.2);
        drawCapsule(ctx, -4.5, -5.8, 19.2, 10.6, 4.2, '#facc15', LW);
        // Dark recessed cannon muzzle rim on right end
        drawOval(ctx, 13.8, -0.5, 2.4, 4.6, '#0f172a', 2.2);
        // Bright yellow top sheen
        drawCapsule(ctx, -1.5, -4.0, 11.5, 2.4, 1.0, '#fef08a', 0);
        ctx.restore();
      });

      // TWO BIG CHUNKY DARK-GREY WHEELS that visibly rotate on walk/run (exact Sheet #21!)
      for (const wx of [-6.8, 6.4]) {
        ctx.save();
        ctx.translate(wx + bX * 0.4, -5.6);
        ctx.rotate(pose.wheelRot);
        drawCircle(ctx, 0, 0, 5.8, '#334155', LW);
        drawCircle(ctx, 0, 0, 2.6, '#94a3b8', 1.8);
        // Spoke mark so wheel rotation is super readable during Walk!
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-2.6, 0);
        ctx.lineTo(2.6, 0);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    // 22. PULSE DRONE — Exact Sheet #22: Floating round white/light-blue orb, LARGE black bezel + glowing CYAN circular lens eye, 2 curved glowing cyan side wing pods, cyan thruster jet!
    case 'drone': {
      // Hovering thruster jet beneath
      withPart(ctx, 0, -4, bX, bY, bR, () => {
        const thrustH = 4.0 + Math.sin(t * 22) * 1.6;
        ctx.beginPath();
        ctx.moveTo(-3.4, -5.5);
        ctx.lineTo(0, -5.5 + thrustH + 3.5);
        ctx.lineTo(3.4, -5.5);
        ctx.closePath();
        fillStroke(ctx, '#67e8f9', 1.8);
      });

      // Independent bobbing left & right glowing cyan side wing pods!
      withPart(ctx, -13.5, -16.0, bX + pose.backArmX * 0.4, bY + pose.wingFlap * 2.2, 0, () => {
        drawOval(ctx, -13.2, -16.0, 3.8, 6.2, '#38bdf8', LW);
        drawOval(ctx, -13.8, -17.2, 1.4, 2.2, '#e0f2fe', 0);
      });
      withPart(ctx, 13.5, -16.0, bX + pose.frontArmX * 0.4, bY - pose.wingFlap * 2.2, 0, () => {
        drawOval(ctx, 13.2, -16.0, 3.8, 6.2, '#38bdf8', LW);
        drawOval(ctx, 12.6, -17.2, 1.4, 2.2, '#e0f2fe', 0);
      });

      // Main smooth round white/light-blue orb + LARGE black bezel + glowing cyan circular lens eye!
      withPart(ctx, 0, -16, hX, hY, hR, () => {
        drawCircle(ctx, 0, -16.0, 11.2, '#f0f9ff', LW);
        drawCircle(ctx, 0.8, -16.0, 6.8, '#0f172a', 2.6);
        if (pose.eyeOverride === 'hit' || pose.eyeOverride === 'dead') {
          drawSimpleEyes(ctx, 0.8, -16.0, 5.2, pose.eyeOverride, '#38bdf8');
        } else {
          drawCircle(ctx, 0.8, -16.0, 4.2, '#38bdf8', 0);
          drawCircle(ctx, -0.6, -17.4, 1.5, '#ffffff', 0);
        }
      });
      break;
    }

    // 23. NANO MEDIC — Exact Sheet #23: Smooth WHITE sci-fi helmet with BOLD RED + CROSS, dark visor with 2 cyan oval eyes, blue/white robot body with glowing cyan chest core!
    case 'medic': {
      drawArticulatedBoots(ctx, pose, '#1e3a8a');

      // Compact blue & cyan sci-fi medic torso with bright glowing chest light
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.2, -15.2, 14.4, 11.2, 4.6, '#3b82f6');
        drawCircle(ctx, 0.2, -10.2, 3.2, '#67e8f9', 1.8);
      });

      // Articulated stubby arms
      withPart(ctx, -8.2, -11.5, bX + pose.backArmX, bY + pose.backArmY, pose.backArmRot * 0.5, () => {
        drawCapsule(ctx, -10.2, -13.5, 4.2, 7.4, 2.0, '#60a5fa', 2.4);
      });
      withPart(ctx, 8.2, -11.5, bX + pose.frontArmX, bY + pose.frontArmY, pose.frontArmRot * 0.6, () => {
        drawCapsule(ctx, 6.0, -13.5, 4.2, 7.4, 2.0, '#60a5fa', 2.4);
        if (pose.attackVfx > 0.1) {
          drawCircle(ctx, 9.2, -11.5, 3.6, '#4ade80', 1.8);
        }
      });

      // Independent articulated WHITE medic helmet with BOLD BRIGHT RED + MEDICAL CROSS!
      withPart(ctx, 0, -23, hX, hY, hR, () => {
        drawCapsule(ctx, -10.6, -32.0, 21.2, 17.6, 8.8, '#f8fafc');
        // Dark visor across lower face + 2 glowing cyan oval eyes
        drawCapsule(ctx, -7.4, -23.4, 15.6, 6.8, 3.2, '#0f172a', 2.3);
        drawSimpleEyes(ctx, 0.6, -20.0, 6.2, resolveEye('glow'), '#38bdf8');
        // Bold bright RED + medical cross right on white helmet forehead (exact Sheet #23!)
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-1.8, -30.5, 3.6, 7.2);
        ctx.fillRect(-3.6, -28.7, 7.2, 3.6);
      });
      break;
    }

    // 24. MECH STRIKER — Exact Sheet #24: Chunky BRIGHT ORANGE-AND-YELLOW mini-mech walker, SKY-BLUE domed helmet canopy with cyan goggles, grey shoulder radar dish, HUGE arm cannon!
    case 'mech': {
      drawArticulatedBoots(ctx, pose, '#ea580c', 5.4, 7.6, 6.2);

      // Circular grey radar/dish pod perched on back-left shoulder (exact Sheet #24!)
      withPart(ctx, -10.5, -24.5, bX, bY, bR + pose.plumeSwing * 0.4, () => {
        drawCircle(ctx, -10.8, -26.2, 5.4, '#94a3b8', LW);
        drawCircle(ctx, -10.8, -26.2, 2.2, '#475569', 1.6);
      });

      // Chunky bright orange & yellow mini-mech chassis + sky-blue domed canopy + cyan goggle visor!
      withPart(ctx, 0, -15, bX, bY, bR, () => {
        // Lower orange-yellow armored body
        drawCapsule(ctx, -10.4, -22.0, 20.8, 17.6, 6.8, '#f97316', LW);
        drawCapsule(ctx, -8.8, -20.6, 17.6, 5.4, 2.4, '#facc15', 0);

        // Sky-blue domed cockpit canopy on top (exact Sheet #24!)
        ctx.beginPath();
        ctx.arc(0, -21.2, 10.2, Math.PI, 0);
        ctx.closePath();
        fillStroke(ctx, '#38bdf8', LW);

        // Dark visor + glowing cyan goggle eyes
        drawCapsule(ctx, -5.8, -24.5, 13.8, 5.6, 2.8, '#0f172a', 2.2);
        drawSimpleEyes(ctx, 1.2, -21.8, 5.8, resolveEye('glow'), '#38bdf8');
      });

      // Independent front HUGE oversized dark-grey & orange arm cannon jutting forward!
      withPart(
        ctx,
        9.2,
        -13.2,
        bX + pose.frontArmX * 0.75,
        bY + pose.frontArmY * 0.45,
        pose.frontArmRot * 0.25,
        () => {
          drawCapsule(ctx, 2.5, -17.2, 14.2, 8.6, 3.4, '#64748b', LW);
          drawOval(ctx, 15.8, -12.9, 2.2, 3.8, '#0f172a', 2.0);
          drawCapsule(ctx, 4.5, -15.6, 8.2, 2.2, 1.0, '#cbd5e1', 0);
        }
      );
      break;
    }


    // PDF 17/47 — Fox Spirit: orange kitsune with a curled tail and pointed ears.
    case 'fox_spirit': {
      drawArticulatedBoots(ctx, pose, '#9a3412');
      withPart(ctx, -8, -14, bX, bY, bR + pose.tailWag * 0.5, () => {
        ctx.beginPath(); ctx.moveTo(-7, -12); ctx.bezierCurveTo(-24, -18, -23, -34, -11, -36);
        ctx.bezierCurveTo(0, -39, 0, -27, -8, -24); ctx.closePath(); fillStroke(ctx, '#f97316', 2.6);
        drawOval(ctx, -9, -32, 4.2, 2.2, '#fff7ed', 0, 0.35);
      });
      withPart(ctx, 0, -10, bX, bY, bR, () => drawCapsule(ctx, -8, -16, 16, 13, 6, '#f97316'));
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        ctx.beginPath(); ctx.moveTo(-9, -27); ctx.lineTo(-13, -40); ctx.lineTo(-2, -33); ctx.closePath(); fillStroke(ctx, '#ea580c', 2.4);
        ctx.beginPath(); ctx.moveTo(3, -33); ctx.lineTo(14, -40); ctx.lineTo(10, -26); ctx.closePath(); fillStroke(ctx, '#ea580c', 2.4);
        drawCapsule(ctx, -11, -32, 22, 18, 8, '#fb923c');
        drawOval(ctx, 0, -20, 7.2, 4.2, '#fff7ed', 0, 0);
        drawSimpleEyes(ctx, 1.6, -25, 5.5, resolveEye('glow'), '#fef08a');
      });
      break;
    }

    // PDF 18/47 — Crystal Crab: plated shell, eyestalks and oversized pincers.
    case 'crystal_crab': {
      ctx.save(); ctx.strokeStyle = '#334155'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x = side * (5 + i * 4);
        ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x + side * (5 + i), i * 2); ctx.lineTo(x + side * (8 + i), 5 + i * 2); ctx.stroke();
      } ctx.restore();
      withPart(ctx, -9, -13, bX + pose.backArmX, bY + pose.backArmY, pose.backArmRot, () => {
        drawCircle(ctx, -14, -13, 6.2, '#f97316', 2.5); drawCircle(ctx, -18, -18, 3.3, '#fb923c', 2.2);
      });
      withPart(ctx, 9, -13, bX + pose.frontArmX, bY + pose.frontArmY, pose.frontArmRot, () => {
        drawCircle(ctx, 14, -13, 6.2, '#f97316', 2.5); drawCircle(ctx, 18, -18, 3.3, '#fb923c', 2.2);
      });
      withPart(ctx, 0, -11, bX, bY, bR, () => {
        drawCapsule(ctx, -13, -19, 26, 17, 8, '#0e7490');
        ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-6, -29); ctx.lineTo(0, -22); ctx.lineTo(7, -29); ctx.lineTo(11, -19); ctx.closePath(); fillStroke(ctx, '#67e8f9', 2.2);
      });
      withPart(ctx, 0, -24, hX, hY, hR, () => {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-5, -28); ctx.lineTo(-7, -38); ctx.moveTo(5, -28); ctx.lineTo(7, -38); ctx.stroke();
        drawCircle(ctx, -7, -35, 3.3, '#fef08a', 2); drawCircle(ctx, 7, -35, 3.3, '#fef08a', 2);
        drawSimpleEyes(ctx, 0, -34, 5.2, resolveEye('angry'));
      });
      break;
    }

    // PDF 19/47 — Scarecrow: stitched burlap face and a crooked wide-brim hat.
    case 'scarecrow': {
      drawArticulatedBoots(ctx, pose, '#78350f');
      withPart(ctx, 0, -12, bX, bY, bR, () => {
        drawCapsule(ctx, -7.5, -18, 15, 17, 4.4, '#92400e');
        ctx.beginPath(); ctx.moveTo(-7, -16); ctx.lineTo(-17, -10); ctx.lineTo(-14, -5); ctx.lineTo(-4, -10); ctx.closePath(); fillStroke(ctx, '#d6a34a', 2.4);
        ctx.beginPath(); ctx.moveTo(7, -16); ctx.lineTo(17, -10); ctx.lineTo(14, -5); ctx.lineTo(4, -10); ctx.closePath(); fillStroke(ctx, '#d6a34a', 2.4);
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.2;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 2.2, -4); ctx.lineTo(i * 3, 2); ctx.stroke(); }
      });
      withPart(ctx, 0, -24, hX, hY, hR, () => {
        drawCapsule(ctx, -11, -31, 22, 18, 5, '#d6a34a');
        drawOval(ctx, 0, -25, 8, 3.8, '#fef3c7', 0, 0);
        drawSimpleEyes(ctx, 0, -29, 5.8, resolveEye('angry'));
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-5, -21); ctx.lineTo(5, -21); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -40, 16, 3.7, 0, 0, Math.PI * 2); fillStroke(ctx, '#92400e', 2.4);
        ctx.beginPath(); ctx.moveTo(-8, -41); ctx.lineTo(-5, -47); ctx.lineTo(3, -43); ctx.lineTo(9, -47); ctx.lineTo(11, -40); ctx.closePath(); fillStroke(ctx, '#a16207', 2.2);
      });
      break;
    }

    // PDF 20/47 — Wraith: floating shadow robe and spectral scythe.
    case 'wraith': {
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        ctx.beginPath(); ctx.moveTo(-12, -17); ctx.lineTo(-9, -3); ctx.lineTo(-16, 3); ctx.lineTo(-5, 0); ctx.lineTo(0, 5); ctx.lineTo(6, 0); ctx.lineTo(16, 4); ctx.lineTo(9, -4); ctx.lineTo(12, -17); ctx.closePath(); fillStroke(ctx, '#312e81', 2.8);
      });
      withPart(ctx, 11, -16, bX + pose.frontArmX, bY + pose.frontArmY, pose.frontArmRot, () => {
        ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(13, -6); ctx.lineTo(17, -42); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(17, -42); ctx.quadraticCurveTo(34, -48, 30, -31); ctx.quadraticCurveTo(25, -39, 17, -35); ctx.closePath(); fillStroke(ctx, '#a78bfa', 2.3);
      });
      withPart(ctx, 0, -25, hX, hY, hR, () => {
        ctx.beginPath(); ctx.moveTo(-13, -17); ctx.lineTo(-12, -30); ctx.quadraticCurveTo(-10, -42, 1, -43); ctx.quadraticCurveTo(14, -40, 13, -26); ctx.lineTo(8, -17); ctx.closePath(); fillStroke(ctx, '#1e1b4b', 2.8);
        drawOval(ctx, 0, -25, 7.2, 8, '#e2e8f0', 0, 0); drawSimpleEyes(ctx, 0, -27, 5.3, resolveEye('glow'), '#c084fc');
      });
      break;
    }

    // PDF 21/47 — Mimic Overlord: treasure chest body and a tooth-lined lid.
    case 'mimic': {
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -13, -17, 26, 19, 4.5, '#92400e');
        ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(-10, -26); ctx.quadraticCurveTo(0, -34, 10, -26); ctx.lineTo(12, -18); ctx.closePath(); fillStroke(ctx, '#fbbf24', 2.2);
        ctx.fillStyle = '#fde68a'; ctx.fillRect(-10, -17, 20, 2.5);
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 4, -8); ctx.lineTo(i * 4 + 1.5, -3); ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 2.2; ctx.stroke(); }
      });
      withPart(ctx, 0, -26, hX, hY, hR, () => {
        ctx.beginPath(); ctx.moveTo(-13, -22); ctx.lineTo(-12, -34); ctx.quadraticCurveTo(0, -47, 12, -34); ctx.lineTo(13, -22); ctx.closePath(); fillStroke(ctx, '#b45309', 2.8);
        drawSimpleEyes(ctx, 0, -28, 5.5, resolveEye('angry')); drawCircle(ctx, 0, -18.2, 2.6, '#facc15', 1.5);
      });
      break;
    }

    // PDF 22/47 — Ram Stampede: sturdy woolly ram with curled horns.
    case 'ram': {
      drawArticulatedBoots(ctx, pose, '#78350f', 4.6, 6, 4.6);
      withPart(ctx, 0, -11, bX, bY, bR, () => {
        drawCapsule(ctx, -9, -17, 18, 17, 6, '#d6d3d1');
        drawCapsule(ctx, -6, -15, 12, 8, 3, '#fef3c7', 1.4);
      });
      withPart(ctx, 0, -24, hX, hY, hR, () => {
        drawCapsule(ctx, -11, -32, 22, 19, 9, '#e7e5e4');
        ctx.beginPath(); ctx.arc(-10, -29, 7, -Math.PI * 0.3, Math.PI * 1.4); ctx.strokeStyle = '#92400e'; ctx.lineWidth = 4.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(10, -29, 7, -Math.PI * 0.8, Math.PI * 0.9); ctx.stroke();
        drawSimpleEyes(ctx, 0, -25, 5, resolveEye('angry')); drawOval(ctx, 0, -19, 4.2, 2.2, '#78350f', 0, 0);
      });
      break;
    }

    // PDF 23/47 — Giant Hornet: yellow-black segmented abdomen and wings.
    case 'hornet': {
      ctx.save(); ctx.translate(0, -18); ctx.rotate(pose.wingFlap * 0.45);
      drawOval(ctx, -9, -6, 8, 4, '#e0f2fe', 0, 0.9); drawOval(ctx, 10, -7, 8, 4, '#e0f2fe', 0, 0.9); ctx.restore();
      withPart(ctx, 0, -11, bX, bY, bR, () => {
        drawOval(ctx, 0, -8, 11, 7, '#facc15', 0, 0); drawCapsule(ctx, -10, -8, 20, 7, 3, '#facc15');
        ctx.fillStyle = '#111827'; for (const x of [-6, 0, 6]) ctx.fillRect(x - 1.1, -8, 2.2, 7);
        ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(16, -1); ctx.lineTo(9, -1); ctx.closePath(); fillStroke(ctx, '#1f2937', 1.6);
      });
      withPart(ctx, 0, -25, hX, hY, hR, () => {
        drawCircle(ctx, 0, -26, 10.5, '#facc15', 2.8);
        ctx.beginPath(); ctx.moveTo(-4, -34); ctx.quadraticCurveTo(-11, -45, -14, -38); ctx.moveTo(4, -34); ctx.quadraticCurveTo(11, -45, 14, -38); ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.4; ctx.stroke();
        drawSimpleEyes(ctx, 0, -27, 5.7, resolveEye('angry')); drawOval(ctx, 0, -18, 5.5, 2.3, '#78350f', 0, 0);
      });
      break;
    }

    // PDF 24/47 — Chameleon Trickster: curled tail, bulging eyes and a lashing tongue.
    case 'chameleon': {
      withPart(ctx, -7, -12, bX, bY, bR + pose.tailWag * 0.5, () => {
        ctx.beginPath(); ctx.moveTo(-7, -8); ctx.bezierCurveTo(-24, -2, -27, -22, -15, -24); ctx.bezierCurveTo(-8, -25, -9, -15, -16, -16); ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 5; ctx.stroke();
      });
      withPart(ctx, 0, -11, bX, bY, bR, () => {
        drawCapsule(ctx, -10, -16, 20, 12, 5.5, '#65a30d'); drawOval(ctx, -2, -10, 6, 3, '#bef264', 0, 0);
      });
      withPart(ctx, 1, -26, hX, hY, hR, () => {
        drawCapsule(ctx, -11, -31, 22, 15, 7, '#84cc16');
        drawCircle(ctx, -7, -35, 5, '#a3e635', 2.2); drawCircle(ctx, 7, -35, 5, '#a3e635', 2.2);
        drawCircle(ctx, -7, -35, 2.2, '#1e293b', 1.2); drawCircle(ctx, 7, -35, 2.2, '#1e293b', 1.2);
        drawSimpleEyes(ctx, 0, -32, 5.3, resolveEye('glow'), '#fef08a');
        ctx.beginPath(); ctx.moveTo(4, -24); ctx.lineTo(15, -18); ctx.lineTo(17, -20); ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2.2; ctx.stroke();
      });
      break;
    }

    // PDF 25/47 — Bee Hive Beast: chunky golden hive armour with dark bands.
    case 'bee_hive_beast': {
      ctx.save(); ctx.translate(0, -18); ctx.rotate(pose.wingFlap * 0.38);
      drawOval(ctx, -9, -7, 8, 4, '#dbeafe', 0, 0.8); drawOval(ctx, 9, -7, 8, 4, '#dbeafe', 0, 0.8); ctx.restore();
      withPart(ctx, 0, -11, bX, bY, bR, () => {
        drawCapsule(ctx, -11, -19, 22, 17, 8, '#d97706');
        for (const y of [-15, -9]) { ctx.fillStyle = '#292524'; ctx.fillRect(-9, y, 18, 3.2); }
        drawOval(ctx, 0, -4, 7, 3, '#fbbf24', 0, 0);
      });
      withPart(ctx, 0, -25, hX, hY, hR, () => {
        drawCircle(ctx, 0, -27, 10.5, '#facc15', 2.8); drawSimpleEyes(ctx, 0, -28, 5.6, resolveEye('angry'));
        ctx.beginPath(); ctx.moveTo(-5, -36); ctx.quadraticCurveTo(-12, -45, -14, -37); ctx.moveTo(5, -36); ctx.quadraticCurveTo(12, -45, 14, -37); ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.2; ctx.stroke();
      });
      break;
    }

    // PDF 26/47 — Blood Mosquito: crimson abdomen, long legs and needle-like proboscis.
    case 'blood_mosquito': {
      ctx.save(); ctx.strokeStyle = '#4c0519'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 3, -8); ctx.lineTo(side * 10, 0); ctx.lineTo(side * 12, 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(side, -12); ctx.lineTo(side * 7, -2); ctx.lineTo(side * 8, 5); ctx.stroke();
      } ctx.restore();
      ctx.save(); ctx.translate(0, -19); ctx.rotate(pose.wingFlap * 0.5);
      drawOval(ctx, -7, -6, 9, 3, '#e0f2fe', 0, 0.8); drawOval(ctx, 7, -6, 9, 3, '#e0f2fe', 0, 0.8); ctx.restore();
      withPart(ctx, 0, -12, bX, bY, bR, () => {
        drawCapsule(ctx, -4.5, -20, 9, 17, 4, '#be123c'); drawOval(ctx, 0, -10, 3.5, 9, '#7f1d1d', 0, 0);
      });
      withPart(ctx, 0, -27, hX, hY, hR, () => {
        drawCircle(ctx, 0, -28, 7, '#881337', 2.4); drawCircle(ctx, -3, -29, 2.1, '#fda4af', 1); drawCircle(ctx, 3, -29, 2.1, '#fda4af', 1);
        ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(0, -11); ctx.strokeStyle = '#fecdd3'; ctx.lineWidth = 2; ctx.stroke();
        drawSimpleEyes(ctx, 0, -30, 4.6, resolveEye('glow'), '#fb7185');
      });
      break;
    }
    default: {
      drawArticulatedBoots(ctx, pose, '#334155');
      withPart(ctx, 0, -10, bX, bY, bR, () => {
        drawCapsule(ctx, -7.2, -15.2, 14.4, 11.0, 4.6, def.palette.primary);
      });
      withPart(ctx, 0, -22, hX, hY, hR, () => {
        drawCapsule(ctx, -10.0, -30.5, 20.0, 16.5, 8.0, def.palette.skin);
        drawSimpleEyes(ctx, 1.0, -21.5, 5.6, resolveEye('dot'));
      });
      break;
    }
  }
}

// ===================== MAIN EXPORTED 2D CARTOON UNIT RENDERER =====================

/**
 * Draws any of the 24 ARKANA characters across all 3 evolution levels (Lv.1 Base, Lv.2 Upgrade 1, Lv.3 Upgrade 2).
 * For the 6 verified mapped units (frost_wolf, moss_golem, dread_reaver, obsidian_brute, thorn_weaver, hex_caller),
 * renders the real extracted transparent PNG animation frames from the approved artwork pack.
 * Unmapped units render through the unified outlined 2D cartoon canvas engine.
 */
export function drawCartoonUnit(
  ctx: CanvasRenderingContext2D,
  def: CharacterDef,
  evoLevel: number,
  opts: RenderUnitOptions
) {
  const evo = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(evoLevel)));
  const tier = def.evolutions[evo - 1];
  const effectiveLevelScale = opts.normalizePortraitScale ? 1 : tier.scaleMult;
  const baseScale = (opts.scale ?? 1) * effectiveLevelScale * (opts.isSummon ? 0.68 : 1);
  const t = opts.animTime ?? 0;
  const state = opts.animState ?? 'idle';
  const facing = opts.facing ?? 1;
  const spriteOutlineVariant: SpriteOutlineVariant =
    opts.team === 'player' ? 'player' : opts.team === 'ai' ? 'ai' : 'neutral';
  const approvedFrame = !opts.isSummon
    ? getApprovedAnimatedFrame(
        def.id,
        evo,
        state,
        t,
        opts.moveSpeed ?? def.moveSpeed,
        opts.actionAnimDuration ?? 0.42,
        opts.deathProgress,
        spriteOutlineVariant
      )
    : null;

  const pose = evaluateRigPose(
    def,
    state,
    t,
    opts.actionAnimDuration ?? 0.42,
    opts.moveSpeed ?? def.moveSpeed,
    opts.deathProgress,
    opts.hitFlash ?? 0
  );

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.translate(opts.x, opts.y);

  // Keep all 3 Defeat frames crisp and readable before fading cleanly on battle canvas
  if (state === 'death' && opts.deathProgress !== undefined) {
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, pose.defeatProgress - 0.68) * 3.1);
  }

  const flyHover =
    def.isFlying && pose.defeatStage < 2
      ? -9.5 - Math.sin(t * (def.archetype === 'wasp' ? 14 : 6.2)) * 2.4
      : 0;

  // Giant Story Boss flat cartoon ground ring
  if (opts.isBoss && state !== 'death') {
    ctx.save();
    const phase = opts.bossPhase ?? 1;
    const ringColor =
      phase >= 3 ? '#f472b6' : phase === 2 ? '#facc15' : opts.bossAccentColor ?? '#ef4444';
    const r = 21 * baseScale * (1 + Math.sin(t * 4.5) * 0.05);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.ellipse(0, 3.5, r, r * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 3.5, r, r * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Optional campaign aura cosmetic ring
  if (opts.cosmeticId && opts.cosmeticId !== 'none' && state !== 'death') {
    const pal = COSMETIC_PALETTES[opts.cosmeticId];
    if (pal) {
      ctx.save();
      ctx.strokeStyle = pal.ring;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 3.2, 13.5 * baseScale, 5.8 * baseScale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Clean flat oval ground shadow matching the Approved Style Guide
  if (opts.showShadow !== false) {
    ctx.save();
    const shadowScale = def.isFlying && pose.defeatStage < 2 ? 0.72 : 0.98;
    ctx.fillStyle = 'rgba(13, 11, 20, 0.26)';
    ctx.beginPath();
    ctx.ellipse(
      0,
      3.5,
      13.0 * baseScale * shadowScale,
      5.0 * baseScale * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(0, flyHover);
  ctx.scale(baseScale * facing, baseScale);

  if (approvedFrame) {
    // Render real extracted transparent PNG frame from approved 24-unit artwork pack.
    // Preserve distinctive archetype silhouettes (sleek wolves/assassins vs towering golems/giants)
    // while maintaining strong, consistent mobile readability across every unit class.
    const normalizedLocalHeight = 48 + (approvedFrame.localHeight - 48) * 0.62;
    const pxScale = normalizedLocalHeight / Math.max(1, approvedFrame.refFrameH);
    const dw = approvedFrame.sw * pxScale;
    const dh = approvedFrame.sh * pxScale;
    const dx = -approvedFrame.anchorX * pxScale;
    const dy = 3.0 - approvedFrame.anchorY * pxScale;

    // Role-aware physical animation juice applied cleanly around the unit's feet pivot (0, 3)
    // so attacks, weapon swings, bow draws, casts, and hit staggers read unmistakably in combat.
    let motionX = 0;
    let motionY = 0;
    let motionRot = 0;
    let sx = 1;
    let sy = 1;

    if (!opts.normalizePortraitScale && state !== 'death') {
      const actionDur = Math.max(0.22, opts.actionAnimDuration ?? 0.42);
      const isHeavy =
        def.archetype === 'golem' ||
        def.archetype === 'brute' ||
        def.archetype === 'dragon' ||
        def.archetype === 'mech' ||
        def.role === 'Tank';
      const isCaster =
        def.attackType === 'magic' || def.attackType === 'heal' || def.role === 'Summoner';
      const isRanged =
        def.attackType === 'ranged' || def.attackType === 'laser' || def.attackType === 'aoe';

      if (state === 'attack' || state === 'ability') {
        const p = Math.max(0, Math.min(1, t / actionDur));
        const amp = state === 'ability' ? 1.25 : 1.0;

        if (def.attackType === 'melee') {
          // Anticipation pull-back (0..0.28) -> explosive strike lunge (0.28..0.58) -> crisp recovery
          if (p < 0.28) {
            const k = p / 0.28;
            motionX = -(isHeavy ? 2.8 : 2.2) * k * amp;
            motionRot = -(isHeavy ? 0.08 : 0.06) * k * amp;
            sx = 1 + 0.04 * k;
            sy = 1 - 0.05 * k;
          } else if (p < 0.58) {
            const k = Math.sin(((p - 0.28) / 0.3) * Math.PI);
            motionX = (isHeavy ? 5.6 : 4.8) * k * amp;
            motionY = isHeavy ? -2.4 * k * amp : -1.2 * k * amp;
            motionRot = (isHeavy ? 0.13 : 0.1) * k * amp;
            sx = 1 + (isHeavy ? 0.08 : 0.06) * k;
            sy = 1 - (isHeavy ? 0.06 : 0.04) * k;
          } else {
            const k = 1 - (p - 0.58) / 0.42;
            motionX = 1.6 * k * amp;
            motionRot = 0.03 * k * amp;
            if (isHeavy) {
              // Heavy impact settle squash
              sx = 1 + 0.05 * k;
              sy = 1 - 0.05 * k;
            }
          }
        } else if (isCaster) {
          // Rising arcane channel -> crisp release pulse
          const lift = Math.sin(Math.min(1, p * 1.15) * Math.PI);
          motionY = -3.4 * lift * amp;
          motionX = p > 0.35 && p < 0.72 ? 2.0 * Math.sin(((p - 0.35) / 0.37) * Math.PI) * amp : 0;
          sx = 1 - 0.04 * lift;
          sy = 1 + 0.06 * lift;
        } else if (isRanged) {
          // Draw/aim brace -> crisp recoil kickback on projectile release
          if (p < 0.32) {
            const k = p / 0.32;
            motionX = 1.4 * k * amp;
            motionRot = 0.03 * k;
          } else {
            const k = Math.max(0, 1 - (p - 0.32) / 0.52);
            const recoil = Math.sin(k * Math.PI * 0.65);
            motionX = -(isHeavy ? 3.8 : 2.8) * recoil * amp;
            motionRot = -(isHeavy ? 0.08 : 0.055) * recoil * amp;
            sx = 1 - 0.04 * recoil;
            sy = 1 + 0.04 * recoil;
          }
        }
      } else if (state === 'walk') {
        const cadence = (opts.moveSpeed ?? def.moveSpeed) >= 95 ? 13 : 9.5;
        const stepWave = Math.sin(t * cadence);
        motionY = -Math.abs(stepWave) * (isHeavy ? 1.4 : 2.0);
        motionRot = stepWave * (isHeavy ? 0.035 : 0.05);
      }

      // Snappy hit stagger recoil when struck (layered cleanly without obscuring artwork)
      const hf = opts.hitFlash ?? 0;
      if (hf > 0.08 || state === 'hit') {
        const recoilStrength = Math.max(hf, state === 'hit' ? 0.72 : 0);
        motionX -= 3.2 * recoilStrength;
        motionRot -= 0.09 * recoilStrength;
        sx *= 1 + 0.06 * recoilStrength;
        sy *= 1 - 0.06 * recoilStrength;
      }
    }

    ctx.save();
    if (motionX !== 0 || motionY !== 0 || motionRot !== 0 || sx !== 1 || sy !== 1) {
      ctx.translate(motionX, 3.0 + motionY);
      if (motionRot !== 0) ctx.rotate(motionRot);
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
      ctx.translate(0, -3.0);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      approvedFrame.image,
      approvedFrame.sx,
      approvedFrame.sy,
      approvedFrame.sw,
      approvedFrame.sh,
      dx,
      dy,
      dw,
      dh
    );

    if ((opts.hitFlash ?? 0) > 0.05) {
      const flashCanvas = getHitFlashFrameCanvas(
        approvedFrame.image,
        approvedFrame.sx,
        approvedFrame.sy,
        approvedFrame.sw,
        approvedFrame.sh
      );
      if (flashCanvas) {
        ctx.globalAlpha = Math.min(0.68, (opts.hitFlash ?? 0) * 0.68);
        ctx.drawImage(
          flashCanvas,
          0,
          0,
          flashCanvas.width,
          flashCanvas.height,
          dx,
          dy,
          dw,
          dh
        );
      }
    }
    ctx.restore();
  } else if (pose.defeatStage === 2) {
    // Stage 2 Defeat: flattened defeated pose on ground
    drawUnitDefeatSprite(ctx, def, evo);
  } else {
    // Evo Lv.3 crisp floating comic star sparkles for procedural fallback units
    if (evo >= 3 && state !== 'death') {
      drawStar4(ctx, -15.5, -24 + Math.sin(t * 6) * 2, 3.2, '#facc15', 1.6);
      drawStar4(ctx, 15.5, -22 + Math.cos(t * 6) * 2, 2.8, '#fef08a', 1.6);
    }

    ctx.save();
    ctx.scale(pose.bodySquashX, pose.bodySquashY);
    const fallbackInk =
      spriteOutlineVariant === 'player'
        ? '#2e6ec4'
        : spriteOutlineVariant === 'ai'
          ? '#be3742'
          : INK;
    setActiveInk(fallbackInk);
    try {
      drawArticulatedCharacter(ctx, def, evo, pose, t);

      // Evo Lv.3 Sovereign Golden Crown for procedural fallback units without a built-in crown
      if (evo >= 3 && state !== 'death' && def.archetype !== 'knight' && def.archetype !== 'paladin') {
        const crownY =
          def.archetype === 'slime'
            ? -24.5
            : def.archetype === 'wasp'
              ? -22.5
              : def.archetype === 'golem'
                ? -26.5
                : def.archetype === 'turret'
                  ? -24.0
                  : def.archetype === 'drone'
                    ? -27.5
                    : -33.2;
        drawRoyalCrown(ctx, pose.headX, crownY + pose.headY, 0.82);
      }
    } finally {
      resetActiveInk();
    }
    ctx.restore();

    if (pose.attackVfx > 0.05) {
      drawUnitAttackVfx(ctx, def, pose.attackVfx);
    }

    if (pose.hitSparks > 0.05) {
      drawHitSparks(ctx, pose.hitSparks);
    }
  }

  // Crisp flat status effects (shield ring, poison bubbles, chill crystal, stun stars, buff sparkles)
  if (state !== 'death') {
    if ((opts.shield ?? 0) > 0 || opts.bastionActive) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(0, -15, 16.5, 19.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (opts.buffed) {
      drawStar4(ctx, -13, -30 + Math.sin(t * 7) * 2, 3.0, '#facc15', 1.4);
      drawStar4(ctx, 13, -28 + Math.cos(t * 7) * 2, 2.8, '#fde047', 1.4);
    }

    if (opts.poisoned) {
      drawCircle(ctx, -9, -28 - ((t * 14) % 8), 2.4, '#84cc16', 1.5);
      drawCircle(ctx, 8, -24 - (((t + 0.4) * 14) % 8), 2.0, '#4ade80', 1.5);
    }

    if (opts.chilled) {
      drawStar4(ctx, 0, -34, 3.2, '#38bdf8', 1.5);
    }

    if (opts.stunned) {
      for (let i = 0; i < 3; i++) {
        const a = t * 5.5 + (i * Math.PI * 2) / 3;
        drawStar4(ctx, Math.cos(a) * 10, -35 + Math.sin(a) * 3, 2.8, '#facc15', 1.4);
      }
    }
  }

  ctx.restore();
}
