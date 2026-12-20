/**
 * ARKANA: SHATTERED REALMS — approved Main Hero roster contract.
 *
 * This file records only decisions that have already been approved.
 * It deliberately contains no placeholder heroes, invented identities, artwork,
 * stats, abilities, cooldowns, movement values, resistances, or reward amounts.
 * Add actual Main Hero definitions only when their identities and designs are approved.
 */

export type MainHeroCategory =
  | 'Tank'
  | 'Melee'
  | 'Mage'
  | 'Troop Support'
  | 'Summoner'
  | 'Ranged';

/** Exactly two Main Heroes are required in each approved category. */
export const MAIN_HERO_CATEGORY_REQUIREMENTS = [
  { category: 'Tank', count: 2 },
  { category: 'Melee', count: 2 },
  { category: 'Mage', count: 2 },
  { category: 'Troop Support', count: 2 },
  { category: 'Summoner', count: 2 },
  { category: 'Ranged', count: 2 },
] as const satisfies ReadonlyArray<{
  category: MainHeroCategory;
  count: 2;
}>;

export const MAIN_HERO_ROSTER_SIZE = 12 as const;

/** Approved team deployment restrictions. */
export const MAIN_HERO_BATTLE_RULES = {
  maxOnBattlefieldPerTeam: 1,
  joinsAsAdditionalUnit: true,
  consumesRegularSquadSlot: false,
  bossSized: true,
} as const;

/**
 * This is a contract for future approved records, not a partially populated roster.
 * The artwork/identity fields must be supplied from approved character references.
 */
export interface MainHeroDefinition {
  id: string;
  name: string;
  category: MainHeroCategory;
}
