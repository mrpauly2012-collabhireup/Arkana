import type { DamageType, ResistanceType } from './types';

/**
 * Source-reconciled combat classifications and comparative ratings from
 * ARKANA Standard Unit Character Bible v1.4.
 *
 * Damage classification is independent from the attack's animation, delivery
 * category, and elemental theme. resistanceType is a separate defensive
 * category. Ratings are comparative 1-10 values, not raw runtime values.
 *
 * Explicit null damageType means the profile says "None" / no direct attack.
 * An omitted field means that value is not recorded in the source.
 */
export interface ApprovedStandardUnitCombatProfile {
  damageType?: DamageType | null;
  attackDamageRating?: number;
  defenceRating?: number;
  resistanceType?: ResistanceType;
  resistanceRating?: number;
}

export const APPROVED_STANDARD_UNIT_COMBAT_PROFILES: Readonly<
  Record<string, ApprovedStandardUnitCombatProfile>
> = {
  'mimic-chest': { damageType: 'physical', attackDamageRating: 6, defenceRating: 6, resistanceType: 'physical', resistanceRating: 4 },
  'samurai-snail': { damageType: 'physical', attackDamageRating: 8, defenceRating: 7, resistanceType: 'physical', resistanceRating: 7 },
  'skeleton-bard': { damageType: null, defenceRating: 3, resistanceType: 'magic', resistanceRating: 8 },
  'cactus-bard': { damageType: null },
  'flame-sprite': { damageType: 'magic', attackDamageRating: 10, defenceRating: 1, resistanceType: 'fire', resistanceRating: 7 },
  'owl-alchemist': { damageType: 'magic', attackDamageRating: 8, defenceRating: 1, resistanceType: 'magic', resistanceRating: 8 },
  'lantern-ghost': { damageType: 'magic', attackDamageRating: 9, defenceRating: 2, resistanceType: 'magic', resistanceRating: 7 },
  'crystal-golem': { damageType: 'physical', attackDamageRating: 10, defenceRating: 10, resistanceType: 'physical', resistanceRating: 7 },
  'bee-lancer': { damageType: 'physical', attackDamageRating: 7, defenceRating: 1, resistanceType: 'physical', resistanceRating: 9 },
  'pirate-octopus': { damageType: 'physical', attackDamageRating: 10, defenceRating: 6, resistanceType: 'physical', resistanceRating: 5 },
  'teapot-wizard': { damageType: 'magic', attackDamageRating: 7, defenceRating: 1, resistanceType: 'magic', resistanceRating: 9 },
  'cactus-sheriff': { damageType: 'physical', attackDamageRating: 8, defenceRating: 4, resistanceType: 'physical', resistanceRating: 6 },
  'fox-rogue': { damageType: 'physical', attackDamageRating: 10, defenceRating: 1, resistanceType: 'physical', resistanceRating: 6 },
  'wisp-lantern-ghost': { damageType: 'magic', attackDamageRating: 9, defenceRating: 3, resistanceType: 'magic', resistanceRating: 8 },
  'moss-troll': { damageType: 'physical', attackDamageRating: 10, defenceRating: 8, resistanceType: 'physical', resistanceRating: 8 },
  'badger-paladin': { damageType: 'magic', attackDamageRating: 10, defenceRating: 9, resistanceType: 'magic', resistanceRating: 7 },
  'jellyfish-cleric': { damageType: 'magic', attackDamageRating: 7, defenceRating: 1, resistanceType: 'magic', resistanceRating: 7 },
  'luminescent-jellyfish': { damageType: 'magic', attackDamageRating: 7, defenceRating: 3, resistanceType: 'lightning', resistanceRating: 7 },
  'rat-ninja': { damageType: 'physical', attackDamageRating: 10, defenceRating: 2, resistanceType: 'physical', resistanceRating: 4 },
  'carrot-archer': { damageType: 'physical', attackDamageRating: 9, defenceRating: 2, resistanceType: 'physical', resistanceRating: 6 },
  'beetle-knight': { damageType: 'physical', attackDamageRating: 9, defenceRating: 10, resistanceType: 'physical', resistanceRating: 7 },
  'yeti-baker': { damageType: 'physical', attackDamageRating: 8, defenceRating: 8, resistanceType: 'ice', resistanceRating: 7 },
  'ember-imp': { damageType: 'magic', attackDamageRating: 10, defenceRating: 2, resistanceType: 'fire', resistanceRating: 7 },
  'hedgehog-cannoneer': { damageType: 'physical', attackDamageRating: 10, defenceRating: 2, resistanceType: 'physical', resistanceRating: 6 },
  'cloud-whale': { damageType: 'magic', attackDamageRating: 9, defenceRating: 6, resistanceType: 'water', resistanceRating: 7 },
  'raccoon-thief': { damageType: 'physical', attackDamageRating: 9, defenceRating: 3, resistanceType: 'physical', resistanceRating: 5 },
  'sunflower-druid': { damageType: 'magic', attackDamageRating: 9, defenceRating: 6, resistanceType: 'nature', resistanceRating: 8 },
  'stone-gargoyle': { damageType: 'physical', attackDamageRating: 10, defenceRating: 9, resistanceType: 'physical', resistanceRating: 8 },
  'goblin-archer': { damageType: 'physical', attackDamageRating: 7, defenceRating: 1, resistanceType: 'physical', resistanceRating: 5 },
  'dwarf-barbarian': { damageType: 'physical', attackDamageRating: 10, defenceRating: 9, resistanceType: 'physical', resistanceRating: 7 },
  'shadow-cat': { damageType: 'physical', attackDamageRating: 10, defenceRating: 3, resistanceType: 'physical', resistanceRating: 5 },
  'ruby-whelp': { damageType: 'magic', attackDamageRating: 10, defenceRating: 2, resistanceType: 'fire', resistanceRating: 7 },
  'moss-golem': {  }, // Canonical v1.4: Rock Slam; numeric attack damage, defence, and resistance are not recorded.
  'devil-imp': { damageType: 'physical', attackDamageRating: 9, defenceRating: 4, resistanceType: 'fire', resistanceRating: 8 },
  'slime-knight': { damageType: 'physical', attackDamageRating: 7, defenceRating: 7, resistanceType: 'physical', resistanceRating: 8 },
  'iron-knight': { damageType: 'physical', attackDamageRating: 9, defenceRating: 10, resistanceType: 'physical', resistanceRating: 8 },
  'arcane-wizard': { damageType: 'magic', attackDamageRating: 10, defenceRating: 1, resistanceType: 'magic', resistanceRating: 8 },
  'spore-mage': { damageType: 'magic', attackDamageRating: 9, defenceRating: 3, resistanceType: 'nature', resistanceRating: 9 },
  'skeleton-warrior': { damageType: 'physical', attackDamageRating: 8, defenceRating: 4, resistanceType: 'physical', resistanceRating: 9 },
  'queen-bee': { damageType: 'magic', attackDamageRating: 10, defenceRating: 4, resistanceType: 'magic', resistanceRating: 9 },
  'goblin-chef': { damageType: 'physical', attackDamageRating: 10, defenceRating: 5, resistanceType: 'physical', resistanceRating: 9 },
  'clockwork-chicken': { damageType: 'physical', attackDamageRating: 10, defenceRating: 5, resistanceType: 'physical', resistanceRating: 8 },
  'ember-drake': { damageType: 'magic', attackDamageRating: 10, defenceRating: 5, resistanceType: 'fire', resistanceRating: 10 },
  'reaper-ghost': { damageType: 'physical', attackDamageRating: 10, defenceRating: 5, resistanceType: 'magic', resistanceRating: 8 },
  'three-headed-hydra': { damageType: 'magic', attackDamageRating: 10, defenceRating: 8, resistanceType: 'poison', resistanceRating: 9 },
  'chaos-jester': { damageType: 'magic', attackDamageRating: 10, defenceRating: 3, resistanceType: 'magic', resistanceRating: 7 },
  'mushroom-knight': { damageType: 'physical', attackDamageRating: 8, defenceRating: 10, resistanceType: 'physical', resistanceRating: 7 },
  'mystic-moth': { damageType: 'magic', attackDamageRating: 10, defenceRating: 1, resistanceType: 'magic', resistanceRating: 7 },
  'pumpkin-executioner': { damageType: 'physical', attackDamageRating: 10, defenceRating: 9, resistanceType: 'fire', resistanceRating: 8 },
  'boxer-slime': { damageType: 'physical', attackDamageRating: 10, defenceRating: 5, resistanceType: 'physical', resistanceRating: 5 },
  'ronin-snail': { damageType: 'physical', attackDamageRating: 10, defenceRating: 8, resistanceType: 'physical', resistanceRating: 9 },
  'king-toad': { damageType: 'magic', attackDamageRating: 10, defenceRating: 4, resistanceType: 'lightning', resistanceRating: 9 },
};
