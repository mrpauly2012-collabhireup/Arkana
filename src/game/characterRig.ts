import { AnimationState, CharacterDef } from './types';

/**
 * Separated-Limb Multi-Frame 2D Animation Rig for ARKANA: SHATTERED REALMS.
 *
 * Drives discrete-feeling, snappy cartoon keyframe poses across independent
 * articulated body parts (head, torso, back arm, front weapon arm, left/right
 * legs/paws/wheels, wings, tail, plume, facial expressions, and attack/hit/defeat VFX)
 * matching the exact multi-frame Idle / Walk / Attack / Hit / Defeat animation sheets.
 */
export interface LimbPose {
  /** Active keyframe slot (0..3) */
  frame: number;
  /** Independent torso/pelvis offset & lean */
  bodyX: number;
  bodyY: number;
  bodyRot: number;
  /** Independent oversized head offset & tilt */
  headX: number;
  headY: number;
  headRot: number;
  /** Independent left & right leg/boot/paw offsets and swing rotation */
  leftLegX: number;
  leftLegY: number;
  leftLegRot: number;
  rightLegX: number;
  rightLegY: number;
  rightLegRot: number;
  /** Continuous wheel rotation angle (for wheeled units like Volt Turret) */
  wheelRot: number;
  /** Independent back arm / shield arm offset & rotation */
  backArmX: number;
  backArmY: number;
  backArmRot: number;
  /** Independent front arm / weapon arm offset & rotation */
  frontArmX: number;
  frontArmY: number;
  frontArmRot: number;
  /** Independent secondary motion */
  wingFlap: number;
  tailWag: number;
  plumeSwing: number;
  /** Slight localized impact squash only on strike/land (never used as fake animation!) */
  bodySquashX: number;
  bodySquashY: number;
  /** Dynamic facial expression override */
  eyeOverride: 'hit' | 'dead' | 'angry' | null;
  /** 0..1 when unit-specific flat cartoon Attack VFX should render */
  attackVfx: number;
  /** 0..1 when 3 yellow comic Hit impact sparks should render */
  hitSparks: number;
  /** Defeat progression stage: -1 (alive), 0 (stagger), 1 (tumble), 2 (flattened defeated) */
  defeatStage: -1 | 0 | 1 | 2;
  /** Smooth 0..1 progress within defeat */
  defeatProgress: number;
}

interface RawKey {
  bodyX: number;
  bodyY: number;
  bodyRot: number;
  headX: number;
  headY: number;
  headRot: number;
  leftLegX: number;
  leftLegY: number;
  leftLegRot: number;
  rightLegX: number;
  rightLegY: number;
  rightLegRot: number;
  backArmX: number;
  backArmY: number;
  backArmRot: number;
  frontArmX: number;
  frontArmY: number;
  frontArmRot: number;
  wingFlap: number;
  plumeSwing: number;
  bodySquashX: number;
  bodySquashY: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Snappy cartoon easing: holds near keyframes and snaps briskly across transitions */
function snappyEase(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function blendKeys(a: RawKey, b: RawKey, k: number): RawKey {
  return {
    bodyX: lerp(a.bodyX, b.bodyX, k),
    bodyY: lerp(a.bodyY, b.bodyY, k),
    bodyRot: lerp(a.bodyRot, b.bodyRot, k),
    headX: lerp(a.headX, b.headX, k),
    headY: lerp(a.headY, b.headY, k),
    headRot: lerp(a.headRot, b.headRot, k),
    leftLegX: lerp(a.leftLegX, b.leftLegX, k),
    leftLegY: lerp(a.leftLegY, b.leftLegY, k),
    leftLegRot: lerp(a.leftLegRot, b.leftLegRot, k),
    rightLegX: lerp(a.rightLegX, b.rightLegX, k),
    rightLegY: lerp(a.rightLegY, b.rightLegY, k),
    rightLegRot: lerp(a.rightLegRot, b.rightLegRot, k),
    backArmX: lerp(a.backArmX, b.backArmX, k),
    backArmY: lerp(a.backArmY, b.backArmY, k),
    backArmRot: lerp(a.backArmRot, b.backArmRot, k),
    frontArmX: lerp(a.frontArmX, b.frontArmX, k),
    frontArmY: lerp(a.frontArmY, b.frontArmY, k),
    frontArmRot: lerp(a.frontArmRot, b.frontArmRot, k),
    wingFlap: lerp(a.wingFlap, b.wingFlap, k),
    plumeSwing: lerp(a.plumeSwing, b.plumeSwing, k),
    bodySquashX: lerp(a.bodySquashX, b.bodySquashX, k),
    bodySquashY: lerp(a.bodySquashY, b.bodySquashY, k),
  };
}

// ---------- 3-FRAME IDLE KEYFRAMES (breathing, head bob, weapon poise, wings) ----------
const IDLE_KEYS: RawKey[] = [
  {
    bodyX: 0, bodyY: 0, bodyRot: 0,
    headX: 0, headY: 0, headRot: 0,
    leftLegX: 0, leftLegY: 0, leftLegRot: 0,
    rightLegX: 0, rightLegY: 0, rightLegRot: 0,
    backArmX: 0, backArmY: 0, backArmRot: 0,
    frontArmX: 0, frontArmY: 0, frontArmRot: 0,
    wingFlap: -0.25, plumeSwing: -0.06,
    bodySquashX: 1, bodySquashY: 1,
  },
  {
    bodyX: 0, bodyY: 0.9, bodyRot: 0.02,
    headX: 0.3, headY: 1.3, headRot: 0.035,
    leftLegX: 0, leftLegY: 0, leftLegRot: 0,
    rightLegX: 0, rightLegY: 0, rightLegRot: 0,
    backArmX: -0.4, backArmY: 0.9, backArmRot: -0.08,
    frontArmX: 0.4, frontArmY: 1.0, frontArmRot: 0.07,
    wingFlap: 0.45, plumeSwing: 0.08,
    bodySquashX: 1.03, bodySquashY: 0.97,
  },
  {
    bodyX: 0, bodyY: -0.7, bodyRot: -0.015,
    headX: -0.2, headY: -1.0, headRot: -0.03,
    leftLegX: 0, leftLegY: 0, leftLegRot: 0,
    rightLegX: 0, rightLegY: 0, rightLegRot: 0,
    backArmX: 0.3, backArmY: -0.6, backArmRot: 0.06,
    frontArmX: -0.2, frontArmY: -0.8, frontArmRot: -0.06,
    wingFlap: -0.55, plumeSwing: -0.09,
    bodySquashX: 0.98, bodySquashY: 1.02,
  },
];

// ---------- 4-FRAME WALK / RUN GAIT KEYFRAMES (true alternating legs & opposing arms) ----------
const WALK_KEYS: RawKey[] = [
  // Frame 0: Left leg forward stride, right leg lifted back, arms counter-swing
  {
    bodyX: 0.6, bodyY: -1.6, bodyRot: 0.07,
    headX: 0.8, headY: -1.8, headRot: -0.04,
    leftLegX: 3.1, leftLegY: -1.4, leftLegRot: -0.32,
    rightLegX: -2.8, rightLegY: -2.4, rightLegRot: 0.36,
    backArmX: -1.8, backArmY: -0.6, backArmRot: -0.38,
    frontArmX: 1.8, frontArmY: -1.0, frontArmRot: 0.28,
    wingFlap: 0.72, plumeSwing: -0.18,
    bodySquashX: 0.98, bodySquashY: 1.03,
  },
  // Frame 1: Passing contact downbeat (both feet near center, slight settle)
  {
    bodyX: 0, bodyY: 0.7, bodyRot: 0.02,
    headX: 0.2, headY: 0.9, headRot: 0.03,
    leftLegX: 0.5, leftLegY: 0, leftLegRot: -0.05,
    rightLegX: -0.4, rightLegY: -0.5, rightLegRot: 0.06,
    backArmX: -0.2, backArmY: 0.6, backArmRot: -0.04,
    frontArmX: 0.2, frontArmY: 0.5, frontArmRot: 0.04,
    wingFlap: -0.15, plumeSwing: 0.06,
    bodySquashX: 1.04, bodySquashY: 0.96,
  },
  // Frame 2: Right leg forward stride, left leg lifted back, opposite arm counter-swing
  {
    bodyX: 0.6, bodyY: -1.6, bodyRot: 0.07,
    headX: 0.8, headY: -1.8, headRot: 0.04,
    leftLegX: -2.8, leftLegY: -2.4, leftLegRot: 0.36,
    rightLegX: 3.1, rightLegY: -1.4, rightLegRot: -0.32,
    backArmX: 1.6, backArmY: -1.0, backArmRot: 0.32,
    frontArmX: -1.6, frontArmY: -0.6, frontArmRot: -0.32,
    wingFlap: -0.68, plumeSwing: -0.15,
    bodySquashX: 0.98, bodySquashY: 1.03,
  },
  // Frame 3: Opposite passing downbeat
  {
    bodyX: 0, bodyY: 0.7, bodyRot: 0.02,
    headX: 0.2, headY: 0.9, headRot: -0.03,
    leftLegX: -0.4, leftLegY: -0.5, leftLegRot: 0.06,
    rightLegX: 0.5, rightLegY: 0, rightLegRot: -0.05,
    backArmX: 0.2, backArmY: 0.6, backArmRot: 0.04,
    frontArmX: -0.2, frontArmY: 0.5, frontArmRot: -0.04,
    wingFlap: 0.22, plumeSwing: 0.08,
    bodySquashX: 1.04, bodySquashY: 0.96,
  },
];

// ---------- 3-FRAME ATTACK KEYFRAMES (Windup -> Strike + VFX -> Recovery) ----------
const ATTACK_MELEE_KEYS: RawKey[] = [
  // Frame 0: Coiled windup — weapon arm cocked way back, front leg braced
  {
    bodyX: -2.4, bodyY: 0.8, bodyRot: -0.15,
    headX: -2.2, headY: 0.6, headRot: -0.1,
    leftLegX: -1.8, leftLegY: 0, leftLegRot: 0.14,
    rightLegX: 1.4, rightLegY: -0.4, rightLegRot: -0.14,
    backArmX: -2.0, backArmY: -1.8, backArmRot: -0.48,
    frontArmX: -3.2, frontArmY: -4.2, frontArmRot: -0.95,
    wingFlap: -0.85, plumeSwing: 0.22,
    bodySquashX: 0.95, bodySquashY: 1.05,
  },
  // Frame 1: Full-extension strike lunge! Weapon slashes hard forward + custom VFX!
  {
    bodyX: 5.0, bodyY: -1.2, bodyRot: 0.18,
    headX: 5.4, headY: -1.0, headRot: 0.12,
    leftLegX: -2.6, leftLegY: -0.8, leftLegRot: 0.34,
    rightLegX: 3.4, rightLegY: 0, rightLegRot: -0.24,
    backArmX: -2.4, backArmY: 0.4, backArmRot: -0.35,
    frontArmX: 5.8, frontArmY: 1.4, frontArmRot: 1.25,
    wingFlap: 0.9, plumeSwing: -0.34,
    bodySquashX: 1.08, bodySquashY: 0.94,
  },
  // Frame 2: Follow-through settle back to ready stance
  {
    bodyX: 1.6, bodyY: 0.3, bodyRot: 0.05,
    headX: 1.4, headY: 0.2, headRot: 0.03,
    leftLegX: -0.6, leftLegY: 0, leftLegRot: 0.06,
    rightLegX: 1.0, rightLegY: 0, rightLegRot: -0.06,
    backArmX: -0.6, backArmY: 0.2, backArmRot: -0.08,
    frontArmX: 2.0, frontArmY: 0.8, frontArmRot: 0.42,
    wingFlap: 0.15, plumeSwing: -0.08,
    bodySquashX: 1.01, bodySquashY: 0.99,
  },
];

const ATTACK_RANGED_KEYS: RawKey[] = [
  // Frame 0: Draw / Charge — lean back, draw bow / raise staff / charge cannon
  {
    bodyX: -1.8, bodyY: 0.4, bodyRot: -0.1,
    headX: -1.5, headY: 0.2, headRot: -0.06,
    leftLegX: -1.4, leftLegY: 0, leftLegRot: 0.1,
    rightLegX: 1.4, rightLegY: 0, rightLegRot: -0.1,
    backArmX: -2.2, backArmY: -0.8, backArmRot: -0.35,
    frontArmX: 1.4, frontArmY: -2.4, frontArmRot: -0.32,
    wingFlap: -0.55, plumeSwing: 0.14,
    bodySquashX: 0.96, bodySquashY: 1.04,
  },
  // Frame 1: Fire / Release! Recoil kickback + extended casting arm + projectile VFX!
  {
    bodyX: -2.6, bodyY: -1.0, bodyRot: -0.08,
    headX: -1.8, headY: -1.2, headRot: 0.05,
    leftLegX: -2.2, leftLegY: 0, leftLegRot: 0.18,
    rightLegX: 2.2, rightLegY: -1.2, rightLegRot: -0.22,
    backArmX: -2.5, backArmY: -1.2, backArmRot: -0.45,
    frontArmX: 4.4, frontArmY: -1.6, frontArmRot: 0.36,
    wingFlap: 0.85, plumeSwing: -0.25,
    bodySquashX: 1.06, bodySquashY: 0.95,
  },
  // Frame 2: Settle back to aim
  {
    bodyX: 0.4, bodyY: 0.2, bodyRot: 0.02,
    headX: 0.3, headY: 0.2, headRot: 0.01,
    leftLegX: -0.4, leftLegY: 0, leftLegRot: 0.03,
    rightLegX: 0.4, rightLegY: 0, rightLegRot: -0.03,
    backArmX: -0.5, backArmY: 0, backArmRot: -0.08,
    frontArmX: 1.4, frontArmY: -0.4, frontArmRot: 0.1,
    wingFlap: 0.1, plumeSwing: -0.05,
    bodySquashX: 1, bodySquashY: 1,
  },
];

// ---------- 3-FRAME HIT RECOIL KEYFRAMES (Impact snap -> Stumble -> Recover) ----------
const HIT_KEYS: RawKey[] = [
  // Frame 0: Sharp impact recoil! Head & torso snapped back, arms flung wide, > < eyes!
  {
    bodyX: -4.2, bodyY: -1.4, bodyRot: -0.28,
    headX: -4.8, headY: -2.2, headRot: -0.24,
    leftLegX: -2.0, leftLegY: -0.4, leftLegRot: 0.24,
    rightLegX: 2.4, rightLegY: -2.4, rightLegRot: -0.35,
    backArmX: -3.2, backArmY: -4.2, backArmRot: -0.85,
    frontArmX: 2.2, frontArmY: -4.6, frontArmRot: -0.78,
    wingFlap: -0.95, plumeSwing: 0.4,
    bodySquashX: 1.1, bodySquashY: 0.9,
  },
  // Frame 1: Stumble back on heels
  {
    bodyX: -2.8, bodyY: 0.6, bodyRot: -0.16,
    headX: -3.0, headY: 0.2, headRot: -0.14,
    leftLegX: -1.4, leftLegY: 0, leftLegRot: 0.12,
    rightLegX: 1.6, rightLegY: -0.6, rightLegRot: -0.16,
    backArmX: -1.8, backArmY: -2.2, backArmRot: -0.42,
    frontArmX: 1.2, frontArmY: -2.2, frontArmRot: -0.38,
    wingFlap: 0.45, plumeSwing: 0.2,
    bodySquashX: 1.04, bodySquashY: 0.96,
  },
  // Frame 2: Catch balance
  {
    bodyX: -0.8, bodyY: 0.2, bodyRot: -0.05,
    headX: -0.6, headY: 0.1, headRot: -0.04,
    leftLegX: -0.4, leftLegY: 0, leftLegRot: 0.04,
    rightLegX: 0.4, rightLegY: 0, rightLegRot: -0.04,
    backArmX: -0.4, backArmY: -0.6, backArmRot: -0.1,
    frontArmX: 0.4, frontArmY: -0.6, frontArmRot: -0.1,
    wingFlap: -0.1, plumeSwing: 0.05,
    bodySquashX: 1, bodySquashY: 1,
  },
];

// ---------- 3-FRAME ABILITY CAST KEYFRAMES (Charge -> Heroic Surge -> Land) ----------
const ABILITY_KEYS: RawKey[] = [
  {
    bodyX: 0, bodyY: 1.6, bodyRot: -0.08,
    headX: 0, headY: 1.2, headRot: -0.08,
    leftLegX: -1.5, leftLegY: 0, leftLegRot: 0.12,
    rightLegX: 1.5, rightLegY: 0, rightLegRot: -0.12,
    backArmX: -2.4, backArmY: -2.0, backArmRot: -0.55,
    frontArmX: 2.0, frontArmY: -3.2, frontArmRot: -0.55,
    wingFlap: -0.9, plumeSwing: 0.18,
    bodySquashX: 1.08, bodySquashY: 0.92,
  },
  {
    bodyX: 2.4, bodyY: -5.8, bodyRot: 0.1,
    headX: 2.6, headY: -6.4, headRot: -0.05,
    leftLegX: -1.8, leftLegY: -3.8, leftLegRot: 0.28,
    rightLegX: 2.4, rightLegY: -4.2, rightLegRot: -0.28,
    backArmX: -3.2, backArmY: -4.8, backArmRot: -0.88,
    frontArmX: 4.8, frontArmY: -4.6, frontArmRot: 0.85,
    wingFlap: 1.0, plumeSwing: -0.32,
    bodySquashX: 0.94, bodySquashY: 1.08,
  },
  {
    bodyX: 0.8, bodyY: 0.8, bodyRot: 0.03,
    headX: 0.8, headY: 0.8, headRot: 0.02,
    leftLegX: -0.5, leftLegY: 0, leftLegRot: 0.05,
    rightLegX: 0.5, rightLegY: 0, rightLegRot: -0.05,
    backArmX: -0.8, backArmY: 0.2, backArmRot: -0.12,
    frontArmX: 1.6, frontArmY: 0.2, frontArmRot: 0.22,
    wingFlap: 0.2, plumeSwing: -0.06,
    bodySquashX: 1.03, bodySquashY: 0.97,
  },
];

// ---------- DEFEAT STAGES 0 & 1 (Stage 2 draws dedicated flattened defeat sprite) ----------
const DEFEAT_STAGE_0: RawKey = {
  bodyX: -2.2, bodyY: 2.2, bodyRot: -0.32,
  headX: -3.4, headY: 1.8, headRot: -0.28,
  leftLegX: -1.8, leftLegY: 0, leftLegRot: 0.25,
  rightLegX: 2.2, rightLegY: -1.6, rightLegRot: -0.32,
  backArmX: -3.2, backArmY: -2.0, backArmRot: -0.7,
  frontArmX: 2.8, frontArmY: -1.2, frontArmRot: 0.65,
  wingFlap: -0.6, plumeSwing: 0.32,
  bodySquashX: 1.08, bodySquashY: 0.92,
};

const DEFEAT_STAGE_1: RawKey = {
  bodyX: -4.2, bodyY: 6.4, bodyRot: -0.88,
  headX: -6.2, headY: 6.8, headRot: -0.62,
  leftLegX: -1.0, leftLegY: 1.4, leftLegRot: 0.65,
  rightLegX: 3.6, rightLegY: 0.4, rightLegRot: -0.72,
  backArmX: -4.5, backArmY: 2.0, backArmRot: -1.2,
  frontArmX: 4.5, frontArmY: 2.5, frontArmRot: 1.15,
  wingFlap: -0.95, plumeSwing: 0.55,
  bodySquashX: 1.14, bodySquashY: 0.86,
};

function sampleLoopKeys(keys: RawKey[], phase: number): { key: RawKey; frame: number } {
  const n = keys.length;
  const wrapped = ((phase % n) + n) % n;
  const idx = Math.floor(wrapped);
  const next = (idx + 1) % n;
  const localT = wrapped - idx;
  return {
    key: blendKeys(keys[idx], keys[next], snappyEase(localT)),
    frame: idx,
  };
}

function sampleOneShot3(keys: RawKey[], p: number): { key: RawKey; frame: number } {
  const c = Math.max(0, Math.min(1, p));
  if (c < 0.28) {
    // Windup hold into peak Frame 0
    const k = snappyEase(c / 0.28);
    return { key: blendKeys(IDLE_KEYS[0], keys[0], k), frame: 0 };
  }
  if (c < 0.66) {
    // Snappy transition from Windup (Frame 0) to Full Strike (Frame 1) and brief hold
    const sub = (c - 0.28) / 0.38;
    const k = sub < 0.35 ? snappyEase(sub / 0.35) : 1;
    return { key: blendKeys(keys[0], keys[1], k), frame: 1 };
  }
  // Recovery from Strike (Frame 1) through Follow-Through (Frame 2) back to Idle
  const sub = (c - 0.66) / 0.34;
  if (sub < 0.55) {
    return { key: blendKeys(keys[1], keys[2], snappyEase(sub / 0.55)), frame: 2 };
  }
  return { key: blendKeys(keys[2], IDLE_KEYS[0], snappyEase((sub - 0.55) / 0.45)), frame: 2 };
}

/**
 * Computes the complete separated-limb keyframe pose for any unit, animation state,
 * elapsed time, movement speed, damage flash, or defeat progress.
 */
export function evaluateRigPose(
  def: CharacterDef,
  state: AnimationState,
  t: number,
  actionDuration: number,
  moveSpeed: number,
  deathProgress?: number,
  hitFlash: number = 0
): LimbPose {
  let raw: RawKey = IDLE_KEYS[0];
  let frame = 0;
  let eyeOverride: 'hit' | 'dead' | 'angry' | null = null;
  let attackVfx = 0;
  let hitSparks = 0;
  let defeatStage: -1 | 0 | 1 | 2 = -1;
  let resolvedDeathP = 0;
  let wheelRot = 0;

  const isMelee = def.attackType === 'melee';

  if (state === 'death') {
    // If deathProgress wasn't explicitly supplied (e.g. Collection preview), loop cleanly across all 3 Defeat frames!
    if (deathProgress === undefined) {
      const cycle = (t * 0.72) % 1.35;
      resolvedDeathP = Math.min(1, cycle);
    } else {
      resolvedDeathP = Math.max(0, Math.min(1, deathProgress));
    }

    if (resolvedDeathP < 0.32) {
      defeatStage = 0;
      frame = 0;
      raw = blendKeys(IDLE_KEYS[0], DEFEAT_STAGE_0, snappyEase(resolvedDeathP / 0.32));
      eyeOverride = 'hit';
    } else if (resolvedDeathP < 0.64) {
      defeatStage = 1;
      frame = 1;
      raw = blendKeys(DEFEAT_STAGE_0, DEFEAT_STAGE_1, snappyEase((resolvedDeathP - 0.32) / 0.32));
      eyeOverride = 'dead';
    } else {
      defeatStage = 2;
      frame = 2;
      raw = DEFEAT_STAGE_1;
      eyeOverride = 'dead';
    }
  } else if (state === 'hit') {
    // 3-frame comic recoil sequence (loops cleanly in Collection preview, plays briskly in combat)
    const cycle = (t * 4.2) % 3;
    const sampled = sampleLoopKeys(HIT_KEYS, cycle);
    raw = sampled.key;
    frame = sampled.frame;
    eyeOverride = 'hit';
    hitSparks = frame === 0 ? 1 : frame === 1 ? 0.75 : 0.35;
  } else if (state === 'attack') {
    const dur = Math.max(0.28, actionDuration);
    // Support continuous looping in Collection preview when t exceeds dur
    const p = t > dur * 1.15 ? ((t % (dur * 1.55)) / (dur * 1.55)) : Math.min(1, t / dur);
    const sampled = sampleOneShot3(isMelee ? ATTACK_MELEE_KEYS : ATTACK_RANGED_KEYS, p);
    raw = sampled.key;
    frame = sampled.frame;
    if (p >= 0.3 && p <= 0.76) {
      attackVfx = Math.sin(((p - 0.3) / 0.46) * Math.PI);
      eyeOverride = 'angry';
    }
  } else if (state === 'ability') {
    const dur = Math.max(0.36, actionDuration);
    const p = t > dur * 1.15 ? ((t % (dur * 1.6)) / (dur * 1.6)) : Math.min(1, t / dur);
    const sampled = sampleOneShot3(ABILITY_KEYS, p);
    raw = sampled.key;
    frame = sampled.frame;
    if (p >= 0.25 && p <= 0.8) {
      attackVfx = Math.sin(((p - 0.25) / 0.55) * Math.PI);
      eyeOverride = 'angry';
    }
  } else if (state === 'walk') {
    const isRunning = moveSpeed >= 88;
    const strideHz = isRunning ? 10.5 : 7.6;
    const sampled = sampleLoopKeys(WALK_KEYS, t * strideHz);
    raw = sampled.key;
    frame = sampled.frame;
    wheelRot = t * (isRunning ? 10.5 : 7.2);
    if (def.isFlying) {
      // Flying units lean forward gracefully with pronounced wing beats instead of heavy leg stomps
      raw = {
        ...raw,
        bodyY: raw.bodyY * 0.45,
        bodyRot: 0.14 + Math.sin(t * 9) * 0.04,
        leftLegY: 0,
        rightLegY: 0,
        wingFlap: Math.sin(t * (def.archetype === 'wasp' ? 30 : 14)),
      };
    }
  } else {
    // 3-frame Idle loop
    const sampled = sampleLoopKeys(IDLE_KEYS, t * 2.8);
    raw = sampled.key;
    frame = sampled.frame;
    if (def.archetype === 'wasp') {
      raw = { ...raw, wingFlap: Math.sin(t * 28) };
    } else if (def.isFlying) {
      raw = { ...raw, wingFlap: Math.sin(t * 9.5) };
    }
  }

  // Live combat hit-reaction overlay when taking damage (even during walk/idle/attack!)
  if (state !== 'death' && state !== 'hit' && hitFlash > 0.2) {
    const k = Math.min(1, (hitFlash - 0.2) / 0.8);
    raw = blendKeys(raw, HIT_KEYS[0], k * 0.62);
    eyeOverride = 'hit';
    hitSparks = Math.max(hitSparks, k);
  }

  return {
    frame,
    bodyX: raw.bodyX,
    bodyY: raw.bodyY,
    bodyRot: raw.bodyRot,
    headX: raw.headX,
    headY: raw.headY,
    headRot: raw.headRot,
    leftLegX: raw.leftLegX,
    leftLegY: raw.leftLegY,
    leftLegRot: raw.leftLegRot,
    rightLegX: raw.rightLegX,
    rightLegY: raw.rightLegY,
    rightLegRot: raw.rightLegRot,
    wheelRot,
    backArmX: raw.backArmX,
    backArmY: raw.backArmY,
    backArmRot: raw.backArmRot,
    frontArmX: raw.frontArmX,
    frontArmY: raw.frontArmY,
    frontArmRot: raw.frontArmRot,
    wingFlap: raw.wingFlap,
    tailWag: Math.sin(t * (state === 'walk' ? 14 : 6.5)) * 0.28,
    plumeSwing: raw.plumeSwing + Math.sin(t * 5.2) * 0.06,
    bodySquashX: raw.bodySquashX,
    bodySquashY: raw.bodySquashY,
    eyeOverride,
    attackVfx,
    hitSparks,
    defeatStage,
    defeatProgress: resolvedDeathP,
  };
}
