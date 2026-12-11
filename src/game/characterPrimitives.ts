import { CharacterDef } from './types';
import { LimbPose } from './characterRig';

/**
 * ARKANA: SHATTERED REALMS — Approved 2D Cartoon Style Guide Ink & Primitives
 * Bold smooth black outlines, flat bright solid colours, compact chibi proportions,
 * simple expressive faces, and exact per-unit Attack / Hit / Defeat cartoon VFX.
 */
export const INK = '#2b2438';
export const LW = 1.65; // Clean, fine outline in 1x unit space

let activeInkColor = INK;

export function setActiveInk(color: string): void {
  activeInkColor = color;
}

export function resetActiveInk(): void {
  activeInkColor = INK;
}

export function getActiveInk(): string {
  return activeInkColor;
}

export function fillStroke(
  ctx: CanvasRenderingContext2D,
  fill: string,
  lineWidth: number = LW,
  stroke?: string
) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke ?? activeInkColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawCapsule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  lineWidth: number = LW
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  fillStroke(ctx, fill, lineWidth);
}

export function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  lineWidth: number = LW
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fillStroke(ctx, fill, lineWidth);
}

export function drawOval(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  lineWidth: number = LW,
  rot: number = 0
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  fillStroke(ctx, fill, lineWidth);
}

export function drawStar4(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  lineWidth: number = 1.6
) {
  const ir = r * 0.36;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : ir;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  fillStroke(ctx, fill, lineWidth);
}

/** Simple expressive cartoon eyes matching the Style Guide & 24-Unit Visual Sheet */
export function drawSimpleEyes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spacing: number,
  mode: 'dot' | 'angry' | 'happy' | 'glow' | 'hit' | 'dead',
  color: string = INK
) {
  const lx = cx - spacing / 2;
  const rx = cx + spacing / 2;

  if (mode === 'dead') {
    ctx.strokeStyle = color === INK ? INK : color;
    ctx.lineWidth = 2.3;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.3, cy - 2.3);
      ctx.lineTo(ex + 2.3, cy + 2.3);
      ctx.moveTo(ex + 2.3, cy - 2.3);
      ctx.lineTo(ex - 2.3, cy + 2.3);
      ctx.stroke();
    }
    return;
  }

  if (mode === 'hit') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(lx - 2.2, cy - 2.2);
    ctx.lineTo(lx + 1.6, cy);
    ctx.lineTo(lx - 2.2, cy + 2.2);
    ctx.moveTo(rx + 2.2, cy - 2.2);
    ctx.lineTo(rx - 1.6, cy);
    ctx.lineTo(rx + 2.2, cy + 2.2);
    ctx.stroke();
    return;
  }

  if (mode === 'glow') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(lx, cy, 2.35, 2.65, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, cy, 2.35, 2.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx - 0.55, cy - 0.8, 0.75, 0, Math.PI * 2);
    ctx.arc(rx - 0.55, cy - 0.8, 0.75, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Bold solid vertical black cartoon bean eyes (Style Guide signature)
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(lx, cy, 1.85, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(rx, cy, 1.85, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mode === 'angry') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(lx - 2.8, cy - 3.8);
    ctx.lineTo(lx + 2.3, cy - 2.0);
    ctx.moveTo(rx + 2.8, cy - 3.8);
    ctx.lineTo(rx - 2.3, cy - 2.0);
    ctx.stroke();
  } else if (mode === 'happy') {
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(lx - 2.7, cy + 2.3, 1.8, 1.1, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + 2.7, cy + 2.3, 1.8, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Articulated separated stubby cartoon boots driven by independent LimbPose left/right leg channels */
export function drawArticulatedBoots(
  ctx: CanvasRenderingContext2D,
  pose: LimbPose,
  color: string,
  spread: number = 4.6,
  w: number = 6.8,
  h: number = 5.6
) {
  // Left boot
  ctx.save();
  ctx.translate(-spread + pose.leftLegX, -2.6 + pose.leftLegY);
  ctx.rotate(pose.leftLegRot);
  drawCapsule(ctx, -w / 2, -h / 2, w, h, 2.6, color, LW);
  ctx.restore();

  // Right boot
  ctx.save();
  ctx.translate(spread + pose.rightLegX, -2.6 + pose.rightLegY);
  ctx.rotate(pose.rightLegRot);
  drawCapsule(ctx, -w / 2, -h / 2, w, h, 2.6, color, LW);
  ctx.restore();
}

/** Compact chunky heater shield with bright flat cross (Stoneguard: blue/gold + yellow cross, Aegis Bot: blue + white cross) */
export function drawCartoonShield(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fill: string,
  trim: string,
  crossColor: string,
  scale: number = 1,
  rot: number = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(0, -10.2);
  ctx.lineTo(8.6, -7.2);
  ctx.lineTo(7.8, 2.0);
  ctx.quadraticCurveTo(5.8, 8.8, 0, 10.8);
  ctx.quadraticCurveTo(-5.8, 8.8, -7.8, 2.0);
  ctx.lineTo(-8.6, -7.2);
  ctx.closePath();
  fillStroke(ctx, trim, LW);

  ctx.beginPath();
  ctx.moveTo(0, -7.0);
  ctx.lineTo(5.7, -4.9);
  ctx.lineTo(5.1, 1.4);
  ctx.quadraticCurveTo(3.8, 6.0, 0, 7.5);
  ctx.quadraticCurveTo(-3.8, 6.0, -5.1, 1.4);
  ctx.lineTo(-5.7, -4.9);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // Bold flat cross emblem
  ctx.fillStyle = crossColor;
  ctx.fillRect(-1.55, -4.8, 3.1, 9.8);
  ctx.fillRect(-4.1, -1.8, 8.2, 2.9);

  ctx.restore();
}

/** Chunky flat cartoon broadsword */
export function drawCartoonSword(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  bladeColor: string,
  hiltColor: string,
  len: number = 16
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  ctx.beginPath();
  ctx.moveTo(-2.8, 0);
  ctx.lineTo(-2.8, -len + 4.5);
  ctx.lineTo(0, -len - 1.8);
  ctx.lineTo(2.8, -len + 4.5);
  ctx.lineTo(2.8, 0);
  ctx.closePath();
  fillStroke(ctx, bladeColor, 2.6);

  // Crisp flat white gleam strip
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-1.3, -len + 5.0, 1.2, Math.max(2, len - 6.5));

  drawCapsule(ctx, -5.0, -1.3, 10.0, 3.4, 1.5, hiltColor, 2.3);
  drawCapsule(ctx, -1.8, 1.8, 3.6, 4.4, 1.4, '#78350f', 2.1);
  ctx.restore();
}

/** Heavy glowing orange magma warhammer (08 Dread Reaver & 12 Obsidian Brute on sheet!) */
export function drawMagmaHammer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  headColor: string = '#f97316',
  glowCore: string = '#facc15',
  handleLen: number = 14
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  // Dark iron handle
  drawCapsule(ctx, -2.0, -handleLen, 4.0, handleLen + 4, 1.6, '#475569', 2.4);
  // Chunky glowing orange magma hammerhead
  drawCapsule(ctx, -6.2, -handleLen - 6.8, 12.4, 8.4, 2.8, headColor, LW);
  // Flat bright top heat gleam
  drawCapsule(ctx, -3.6, -handleLen - 5.2, 7.2, 2.6, 1.2, glowCore, 0);
  ctx.restore();
}

/** Bold flat 2D golden royal crown (04 Sunblade & Lv.3 Sovereign Evo) */
export function drawRoyalCrown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number = 1,
  whiteBand: boolean = false
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(-8.6, 0);
  ctx.lineTo(-10.0, -9.0);
  ctx.lineTo(-4.0, -4.4);
  ctx.lineTo(0, -11.4);
  ctx.lineTo(4.0, -4.4);
  ctx.lineTo(10.0, -9.0);
  ctx.lineTo(8.6, 0);
  ctx.closePath();
  fillStroke(ctx, '#facc15', 2.7);

  if (whiteBand) {
    drawCapsule(ctx, -9.6, -2.0, 19.2, 4.2, 2.0, '#f8fafc', 2.4);
  }

  // Flat red center jewel
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, -4.2, 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Articulated flat cartoon wing (single or pair) */
export function drawCartoonWings(
  ctx: CanvasRenderingContext2D,
  y: number,
  flap: number,
  fill: string,
  style: 'angel' | 'bat' | 'fairy' | 'wasp',
  singleBackWing: boolean = false
) {
  const sides = singleBackWing ? [-1] : [-1, 1];
  for (const side of sides) {
    ctx.save();
    ctx.translate(side * 6.5, y);
    ctx.scale(side, 1);
    ctx.rotate(-0.2 + flap * 0.48);
    ctx.beginPath();
    if (style === 'angel') {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(9, -12, 16.5, -5.5);
      ctx.quadraticCurveTo(14.5, 0.5, 11.0, 1.8);
      ctx.quadraticCurveTo(12.5, 5.2, 7.2, 5.8);
      ctx.quadraticCurveTo(3.2, 6.0, 0, 3.2);
    } else if (style === 'bat') {
      ctx.moveTo(0, 0);
      ctx.lineTo(13.5, -11.0);
      ctx.lineTo(15.5, 0.5);
      ctx.lineTo(10.5, -2.0);
      ctx.lineTo(8.0, 5.5);
      ctx.lineTo(4.0, 2.0);
      ctx.lineTo(0, 4.2);
    } else if (style === 'wasp') {
      ctx.ellipse(7.5, -5.0, 8.6, 5.0, -0.45, 0, Math.PI * 2);
    } else {
      // Soft rounded fairy wing (Sylph Mender!)
      ctx.ellipse(8.2, -4.0, 9.2, 5.2, -0.32, 0, Math.PI * 2);
    }
    ctx.closePath();
    fillStroke(ctx, fill, 2.6);
    ctx.restore();
  }
}

/** Exact 3-ray yellow comic impact sparks matching Row 4 ("Hit") on the 24-Unit Visual Sheet! */
export function drawHitSparks(
  ctx: CanvasRenderingContext2D,
  strength: number
) {
  if (strength <= 0.05) return;
  ctx.save();
  ctx.translate(9.5, -25.5);
  const s = 0.72 + strength * 0.42;
  ctx.scale(s, s);
  const angles = [-0.85, -0.22, 0.42];
  for (const a of angles) {
    ctx.save();
    ctx.rotate(a);
    drawCapsule(ctx, 2.5, -1.6, 6.2, 3.2, 1.5, '#facc15', 1.8);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Exact unit-specific flat 2D cartoon Attack VFX matching Row 3 ("Attack")
 * across all 24 units on ARKANA_ALL_24_UNITS_VISUAL_SHEET.pdf!
 */
export function drawUnitAttackVfx(
  ctx: CanvasRenderingContext2D,
  def: CharacterDef,
  vfx: number
) {
  if (vfx <= 0.05) return;
  ctx.save();
  const s = 0.75 + vfx * 0.35;
  ctx.translate(15.5 + vfx * 4.5, -14.5);
  ctx.scale(s, s);

  switch (def.archetype) {
    // 01 Stoneguard — Cyan crescent slash arc
    case 'knight': {
      ctx.beginPath();
      ctx.arc(-4.0, 0, 13.5, -1.18, 1.18);
      ctx.arc(-7.8, 0, 10.2, 1.18, -1.18, true);
      ctx.closePath();
      fillStroke(ctx, '#38bdf8', 2.2);
      break;
    }

    // 04 Sunblade — Bright golden-yellow crescent slash arc
    case 'paladin': {
      ctx.beginPath();
      ctx.arc(-4.0, 0, 14.0, -1.2, 1.2);
      ctx.arc(-8.0, 0, 10.4, 1.2, -1.2, true);
      ctx.closePath();
      fillStroke(ctx, '#facc15', 2.2);
      break;
    }

    // 06 Valkyr Lancer — Cyan spear thrust + crescent arc
    case 'valkyrie': {
      ctx.beginPath();
      ctx.arc(-3.5, 0, 13.0, -1.12, 1.12);
      ctx.arc(-7.0, 0, 9.6, 1.12, -1.12, true);
      ctx.closePath();
      fillStroke(ctx, '#38bdf8', 2.0);
      drawCapsule(ctx, -9.0, -2.0, 15.5, 4.0, 1.8, '#bae6fd', 1.9);
      break;
    }

    // 02 Skybow & 07 Scrap Imp — Bold orange-yellow arrow / spear dart
    case 'archer':
    case 'goblin': {
      ctx.beginPath();
      ctx.moveTo(-9, -2.2);
      ctx.lineTo(3, -2.2);
      ctx.lineTo(3, -6.2);
      ctx.lineTo(12, 0);
      ctx.lineTo(3, 6.2);
      ctx.lineTo(3, 2.2);
      ctx.lineTo(-9, 2.2);
      ctx.closePath();
      fillStroke(ctx, '#fb923c', 2.2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-6, -1.0, 10, 2.0);
      break;
    }

    // 03 Blazeling & 19 Aegis Bot — Glowing cyan-blue energy orb with bolt trail
    case 'mage':
    case 'robot': {
      drawCapsule(ctx, -10.5, -2.6, 12.0, 5.2, 2.4, '#38bdf8', 2.0);
      drawCircle(ctx, 4.5, 0, 6.8, '#38bdf8', 2.3);
      drawCircle(ctx, 4.5, 0, 3.8, '#e0f2fe', 0);
      break;
    }

    // 05 Sylph Mender — Bright lime-green healing arrow beam with + flare
    case 'fairy': {
      drawCapsule(ctx, -9.5, -2.2, 14.5, 4.4, 2.0, '#4ade80', 2.0);
      ctx.beginPath();
      ctx.rect(1.8, -6.5, 4.0, 13.0);
      ctx.rect(-2.7, -2.0, 13.0, 4.0);
      fillStroke(ctx, '#4ade80', 2.0);
      break;
    }

    // 23 Nano Medic — Bold glowing neon-green + cross healing wave
    case 'medic': {
      drawCapsule(ctx, -10.0, -2.0, 11.0, 4.0, 1.8, '#86efac', 1.8);
      ctx.beginPath();
      ctx.moveTo(2.0, -7.2);
      ctx.lineTo(6.4, -7.2);
      ctx.lineTo(6.4, -2.2);
      ctx.lineTo(11.4, -2.2);
      ctx.lineTo(11.4, 2.2);
      ctx.lineTo(6.4, 2.2);
      ctx.lineTo(6.4, 7.2);
      ctx.lineTo(2.0, 7.2);
      ctx.lineTo(2.0, 2.2);
      ctx.lineTo(-3.0, 2.2);
      ctx.lineTo(-3.0, -2.2);
      ctx.lineTo(2.0, -2.2);
      ctx.closePath();
      fillStroke(ctx, '#4ade80', 2.2);
      break;
    }

    // 09 Hex Caller — Glowing purple-pink skull comet orb with 2 white eyes!
    case 'warlock': {
      drawCapsule(ctx, -10.0, -2.8, 12.0, 5.6, 2.6, '#c084fc', 2.0);
      drawCircle(ctx, 4.8, 0, 7.0, '#a855f7', 2.3);
      drawCircle(ctx, 4.8, 0, 4.8, '#e9d5ff', 0);
      // Tiny skull eyes inside hex orb!
      ctx.fillStyle = '#581c87';
      ctx.beginPath();
      ctx.arc(3.0, -0.6, 1.4, 0, Math.PI * 2);
      ctx.arc(6.6, -0.6, 1.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    // 08 Dread Reaver, 10 Cinder Fiend, 12 Obsidian Brute, 16 Ember Drake, 24 Mech Striker — Fiery orange-yellow fireball!
    case 'reaver':
    case 'demon':
    case 'brute':
    case 'dragon':
    case 'mech': {
      ctx.beginPath();
      ctx.moveTo(-10.5, 0);
      ctx.quadraticCurveTo(-3.0, -7.5, 5.5, -5.8);
      ctx.quadraticCurveTo(11.5, -4.0, 11.5, 0);
      ctx.quadraticCurveTo(11.5, 4.0, 5.5, 5.8);
      ctx.quadraticCurveTo(-3.0, 7.5, -10.5, 0);
      ctx.closePath();
      fillStroke(ctx, '#f97316', 2.3);
      drawOval(ctx, 4.5, 0, 4.8, 3.2, '#fef08a', 0);
      break;
    }

    // 11 Plague Thrower, 15 Gel Hopper, 17 Thorn Weaver — Bright neon-lime splash / nature orb!
    case 'alchemist':
    case 'slime':
    case 'treant': {
      drawCapsule(ctx, -10.0, -2.4, 12.0, 4.8, 2.2, '#4ade80', 2.0);
      drawCircle(ctx, 4.5, 0, 6.4, '#84cc16', 2.2);
      drawCircle(ctx, 3.2, -1.6, 2.2, '#fef9c3', 0);
      break;
    }

    // 13 Frost Wolf — Icy sky-blue & white frost breath burst!
    case 'wolf': {
      ctx.beginPath();
      ctx.moveTo(-9.5, 0);
      ctx.lineTo(1.0, -6.5);
      ctx.lineTo(5.5, -2.8);
      ctx.lineTo(12.0, 0);
      ctx.lineTo(5.5, 2.8);
      ctx.lineTo(1.0, 6.5);
      ctx.closePath();
      fillStroke(ctx, '#38bdf8', 2.2);
      drawOval(ctx, 2.5, 0, 5.2, 2.5, '#e0f2fe', 0);
      break;
    }

    // 14 Moss Golem — Smashing grey rock boulder cluster!
    case 'golem': {
      drawCircle(ctx, 1.5, 1.5, 6.5, '#64748b', 2.5);
      drawCircle(ctx, 7.5, 3.0, 4.2, '#94a3b8', 2.3);
      drawOval(ctx, 1.0, -3.6, 4.2, 2.2, '#4ade80', 1.8);
      break;
    }

    // 18 Storm Wasp & 20 Rail Vanguard — Piercing glowing cyan arrow / bolt
    case 'wasp':
    case 'sniper': {
      ctx.beginPath();
      ctx.moveTo(-10, -2.2);
      ctx.lineTo(3, -2.2);
      ctx.lineTo(3, -6.0);
      ctx.lineTo(12.5, 0);
      ctx.lineTo(3, 6.0);
      ctx.lineTo(3, 2.2);
      ctx.lineTo(-10, 2.2);
      ctx.closePath();
      fillStroke(ctx, '#38bdf8', 2.2);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-7, -1.0, 12, 2.0);
      break;
    }

    // 21 Volt Turret — Crackling bright yellow lightning bolt!
    case 'turret': {
      ctx.beginPath();
      ctx.moveTo(-10, -1.5);
      ctx.lineTo(0, -6.2);
      ctx.lineTo(-1.5, -1.2);
      ctx.lineTo(11.5, -1.2);
      ctx.lineTo(1.5, 6.2);
      ctx.lineTo(3.0, 1.2);
      ctx.lineTo(-10, 1.2);
      ctx.closePath();
      fillStroke(ctx, '#facc15', 2.2);
      break;
    }

    // 22 Pulse Drone — Cyan laser beam + circular pulse ring
    case 'drone': {
      drawCapsule(ctx, -10.5, -2.2, 13.0, 4.4, 2.0, '#38bdf8', 2.0);
      drawCircle(ctx, 5.5, 0, 6.0, '#bae6fd', 2.4);
      drawCircle(ctx, 5.5, 0, 2.6, '#38bdf8', 0);
      break;
    }

    default: {
      drawCircle(ctx, 4, 0, 5.8, '#facc15', 2.2);
      break;
    }
  }

  ctx.restore();
}

/**
 * Exact flattened Stage-2 Defeat pose matching Row 5 ("Defeat") on the 24-Unit Visual Sheet!
 * Unit-specific silhouettes (melted green slime puddle, crumbled mossy rocks, toppled turret/mech,
 * fallen knight + shield, fallen wizard + floppy hat, fallen hex caller + skull, etc.).
 */
export function drawUnitDefeatSprite(
  ctx: CanvasRenderingContext2D,
  def: CharacterDef,
  evo: number
) {
  ctx.save();

  switch (def.archetype) {
    // 15 Gel Hopper — Melted flat emerald puddle on ground (exact sheet row 5!)
    case 'slime': {
      ctx.beginPath();
      ctx.moveTo(-15.5, -1.0);
      ctx.quadraticCurveTo(-15.0, -8.5, -6.5, -9.2);
      ctx.quadraticCurveTo(0, -12.8, 6.5, -9.2);
      ctx.quadraticCurveTo(15.0, -8.5, 15.5, -1.0);
      ctx.quadraticCurveTo(0, 1.8, -15.5, -1.0);
      ctx.closePath();
      fillStroke(ctx, '#34d399', LW);
      drawSimpleEyes(ctx, 0.5, -5.2, 7.2, 'dead', INK);
      break;
    }

    // 14 Moss Golem — Crumbled pile of grey boulders + green moss cap
    case 'golem': {
      drawOval(ctx, -5.5, -5.2, 7.5, 5.2, '#64748b', LW);
      drawOval(ctx, 6.5, -4.4, 6.5, 4.4, '#94a3b8', LW);
      drawOval(ctx, -4.0, -9.5, 5.8, 2.8, '#22c55e', 2.3);
      drawSimpleEyes(ctx, -5.0, -5.2, 5.2, 'dead', '#4ade80');
      break;
    }

    // 03 Blazeling — Collapsed purple robe + floppy purple wizard hat & orb
    case 'mage': {
      drawOval(ctx, -2.0, -4.8, 11.2, 5.8, '#9333ea', LW);
      // Flopped wizard hat on left
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(-4, -14);
      ctx.lineTo(2, -6);
      ctx.closePath();
      fillStroke(ctx, '#a855f7', 2.4);
      drawSimpleEyes(ctx, 1.5, -5.0, 5.4, 'dead', '#fed7aa');
      drawCircle(ctx, 12.2, -3.5, 3.8, '#4ade80', 2.2);
      break;
    }

    // 09 Hex Caller — Collapsed purple hood + dropped white cartoon skull
    case 'warlock': {
      drawOval(ctx, -2.5, -5.2, 10.5, 6.2, '#7e22ce', LW);
      drawOval(ctx, -1.5, -5.2, 6.0, 4.0, '#1e1033', 2.0);
      drawSimpleEyes(ctx, -1.5, -5.2, 5.2, 'dead', '#f472b6');
      drawCircle(ctx, 11.2, -4.2, 4.4, '#f8fafc', 2.3);
      break;
    }

    // 10 Cinder Fiend — Collapsed red devil slumped in fiery embers
    case 'demon': {
      drawOval(ctx, -1.5, -5.0, 11.0, 6.2, '#ef4444', LW);
      drawOval(ctx, 9.5, -3.5, 5.2, 3.6, '#f97316', 2.2);
      drawSimpleEyes(ctx, -2.0, -5.6, 5.8, 'dead', '#fef08a');
      break;
    }

    // 21 Volt Turret — Tipped-over dark chassis + fallen yellow barrel
    case 'turret': {
      drawOval(ctx, -2.5, -5.5, 10.0, 6.0, '#475569', LW);
      drawCapsule(ctx, 3.0, -7.8, 10.5, 5.4, 2.4, '#facc15', 2.5);
      drawCircle(ctx, -7.0, -3.0, 3.8, '#1e293b', 2.4);
      drawCircle(ctx, 2.0, -3.0, 3.8, '#1e293b', 2.4);
      break;
    }

    // 24 Mech Striker — Toppled-over flat orange mech chassis + cyan dome
    case 'mech': {
      drawOval(ctx, -1.0, -5.5, 12.2, 6.6, '#f97316', LW);
      drawOval(ctx, -3.5, -9.2, 6.2, 3.8, '#38bdf8', 2.4);
      drawCapsule(ctx, 7.0, -6.0, 7.5, 4.8, 2.0, '#475569', 2.3);
      drawSimpleEyes(ctx, -3.0, -8.8, 4.8, 'dead', INK);
      break;
    }

    // 19 Aegis Bot & 01 Stoneguard — Fallen rounded helmet/chassis + shield lying flat beside!
    case 'knight':
    case 'robot': {
      const isBot = def.archetype === 'robot';
      if (!isBot) {
        // Red plume flopped behind
        drawOval(ctx, -11.5, -6.2, 5.2, 3.2, '#ef4444', 2.4, -0.3);
      }
      drawOval(ctx, -2.5, -5.5, 10.2, 6.6, isBot ? '#e0f2fe' : '#93c5fd', LW);
      drawSimpleEyes(ctx, -2.5, -5.8, 6.2, 'dead', isBot ? '#0f172a' : INK);
      // Dropped heater shield lying flat on right
      drawOval(ctx, 11.2, -3.4, 6.2, 4.0, isBot ? '#0284c7' : '#facc15', 2.4);
      drawOval(ctx, 11.2, -3.4, 3.8, 2.4, '#2563eb', 0);
      break;
    }

    // 17 Thorn Weaver — Fallen green leafy canopy + brown trunk
    case 'treant': {
      drawOval(ctx, -4.5, -5.2, 8.8, 5.5, '#92400e', LW);
      drawOval(ctx, 4.5, -6.2, 8.5, 5.4, '#22c55e', LW);
      drawCircle(ctx, 6.5, -7.2, 2.0, '#ec4899', 1.4);
      drawSimpleEyes(ctx, -4.5, -5.2, 4.8, 'dead', '#facc15');
      break;
    }

    // 13 Frost Wolf — Curled flat sky-blue & white wolf
    case 'wolf': {
      drawOval(ctx, -1.0, -5.2, 11.5, 6.2, '#0ea5e9', LW);
      drawOval(ctx, 4.5, -4.2, 6.2, 4.0, '#f8fafc', 2.0);
      drawSimpleEyes(ctx, 3.5, -5.5, 4.8, 'dead', INK);
      break;
    }

    // 22 Pulse Drone — Crashed white/cyan orb flat on ground
    case 'drone': {
      drawOval(ctx, 0, -5.5, 10.8, 6.2, '#f0f9ff', LW);
      drawCircle(ctx, 1.5, -5.5, 4.6, '#0f172a', 2.2);
      drawSimpleEyes(ctx, 1.5, -5.5, 3.8, 'dead', '#38bdf8');
      break;
    }

    // 23 Nano Medic — Fallen white red-cross medic helmet
    case 'medic': {
      drawOval(ctx, -1.5, -5.6, 10.5, 6.5, '#f8fafc', LW);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3.0, -10.5, 2.4, 5.0);
      ctx.fillRect(-4.3, -9.2, 5.0, 2.4);
      drawSimpleEyes(ctx, 1.0, -4.6, 5.2, 'dead', '#0f172a');
      break;
    }

    // Default clean flattened cartoon defeat sprite matching every other unit's palette + dropped weapon
    default: {
      const darkUnits = ['reaver', 'brute', 'alchemist', 'sniper'];
      const bodyCol =
        def.archetype === 'archer'
          ? '#22c55e'
          : def.archetype === 'paladin'
            ? '#facc15'
            : def.archetype === 'fairy'
              ? '#f472b6'
              : def.archetype === 'valkyrie'
                ? '#3b82f6'
                : def.archetype === 'goblin'
                  ? '#4ade80'
                  : def.archetype === 'reaver' || def.archetype === 'brute'
                    ? '#475569'
                    : def.archetype === 'alchemist'
                      ? '#16a34a'
                      : def.archetype === 'dragon'
                        ? '#f97316'
                        : def.archetype === 'wasp'
                          ? '#facc15'
                          : def.archetype === 'sniper'
                            ? '#93c5fd'
                            : def.palette.primary;
      drawOval(ctx, -2.0, -5.5, 10.8, 6.5, bodyCol, LW);
      const isDark = darkUnits.includes(def.archetype);
      drawSimpleEyes(ctx, -2.0, -5.8, 6.4, 'dead', isDark ? '#ffffff' : INK);
      drawCapsule(ctx, 7.5, -4.4, 9.5, 3.4, 1.6, def.palette.weapon, 2.2);
      break;
    }
  }

  // Cute comic dizzy stars hovering above defeated unit
  if (evo >= 1) {
    drawStar4(ctx, -7, -14.5, 2.7, '#facc15', 1.4);
    drawStar4(ctx, 5.5, -15.8, 2.2, '#38bdf8', 1.4);
  }

  ctx.restore();
}
