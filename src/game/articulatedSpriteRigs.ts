import type { LayeredCharacterRig } from './articulatedSpriteRig';

/**
 * Approved, reference-derived articulated character profiles.
 *
 * Keep this registry empty until the corresponding reference artwork has been
 * separated into transparent body/limb/weapon layers and its pivots verified.
 * A character is switched to the layered renderer only when its complete rig
 * is added here. This prevents placeholder art or guessed anatomy from entering
 * the battlefield.
 */
const LAYERED_CHARACTER_RIGS: Readonly<Record<string, LayeredCharacterRig>> = {};

export function getLayeredCharacterRig(characterId: string): LayeredCharacterRig | null {
  return LAYERED_CHARACTER_RIGS[characterId] ?? null;
}
