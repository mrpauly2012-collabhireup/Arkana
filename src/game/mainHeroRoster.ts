import type { MainHeroCategory, MainHeroCombatStats } from './types';

export interface MainHeroDeploymentConfig {
  heroId: string;
  heroName: string;
  heroLevel: number;
  visualCharacterId: string;
  stats: MainHeroCombatStats;
  equippedWeaponIds: string[];
}

export interface MainHeroDefinition {
  id: string;
  name: string;
  category: MainHeroCategory;
  concept: string;
  abilityConcept: string;
  abilitySlots?: Partial<Record<'passive' | 'active1' | 'active2' | 'ultimate', string>>;
  abilityStatus: 'defined' | 'undecided';
  /** Main Heroes never spawn with a permanently held weapon. Equipment is inventory-driven. */
  startingWeaponIds: [];
  /** Hero artwork and final combat values are added only when those designs are approved. */
  artworkStatus: 'to_create';
  combatValuesStatus: 'to_define';
  combatStats?: MainHeroCombatStats;
  /** Registered visual template used by the existing battlefield renderer once hero art is created. */
  visualCharacterId?: string;
  defeatAnimationStatus: 'to_create';
}

/** Approved rules for the live Main Hero battle integration. */
export const MAIN_HERO_BATTLE_RULES = {
  maxOnBattlefieldPerTeam: 1,
  deployWhenTeamLivesRemaining: 2,
  entersAsAdditionalUnit: true,
  remainsUntilDefeated: true,
  respawnsAfterDefeat: false,
  usesDedicatedBossHealthBar: true,
  defeatingEnemyHeroGrantsBonusRewards: true,
  movementSpeedVariesByCategory: true,
  attackRangeVariesByCategory: true,
  attackResistancesVaryByCategory: true,
  knockbackResistanceVariesByHero: true,
  opposingMainHeroVersusBigUnitsUsesIndependentCoinFlip: true,
  coinFlipHeadsResult: 'survive',
  coinFlipTailsResult: 'defeated',
  deploymentRequiresPositionResetAndCountdown: true,
  deploymentWalksInFromTeamEdge: true,
  enemyDeploymentIsMirrored: true,
  deploymentCountdownSeconds: 3,
  uniqueDefeatAnimationPerHero: true,
} as const;

/** Approved Main Hero duel mode: a single opposing Main Hero is controlled by game AI. */
export const MAIN_HERO_DUEL_RULES = {
  playerUnits: 1,
  opposingUnits: 1,
  opponentControl: 'ai',
  usesExistingBattlefield: true,
  usesExistingCombatEngine: true,
  usesSeparateTestMode: false,
} as const;

/** Ability-slot structure is fixed; individual hero abilities are defined separately. */
export const MAIN_HERO_ABILITY_RULES = {
  passiveAbilities: 1,
  activeAbilities: 2,
  ultimateUsesPerBattle: 2,
  passiveTriggersAutomatically: true,
  activeAbilitiesArePlayerControlled: true,
  activeCooldownsAreIndividual: true,
  ultimateIsPlayerControlled: true,
  abilitiesCanAffectAlliesWhenDesignedTo: true,
  stunAndInterruptAreAbilitySpecific: true,
} as const;

/** The opening pair must contrast strongly; exact profiles and values remain unassigned. */
export const MAIN_HERO_DESIGN_RULES = {
  firstPairMustBeCompleteOpposites: true,
  exactOpposingProfilesAssigned: false,
} as const;

export const MAIN_HERO_CATEGORIES: MainHeroCategory[] = [
  'Tank',
  'Melee',
  'Mage',
  'Troop Support',
  'Ranged',
];

export const MAIN_HEROES: MainHeroDefinition[] = [
  {
    id: 'giant_mammoth',
    name: 'Giant Mammoth',
    category: 'Tank',
    concept: 'A smooth, enormous and whimsical mammoth.',
    abilityConcept: 'Unique feature and ability are still to be decided.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'green_ogre_destroyer',
    name: 'Green Ogre Destroyer',
    category: 'Tank',
    concept: 'An enormous, green, two-eyed and whimsical ogre.',
    abilityConcept: 'Unique feature and ability are still to be decided.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'the_bickering_chefs',
    name: 'The Bickering Chefs',
    category: 'Melee',
    concept: "One shared body with two heads and two arms. Each head controls one arm; they constantly bicker and use magical food attacks. The traditional chef's ladle and dessert chef's fork are separate inventory equipment, not permanently held in the base design. No extra arms.",
    abilityConcept: 'Magical food attacks powered by the chefs’ bickering.',
    abilityStatus: 'defined',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'monster_centaur',
    name: 'Monster Centaur',
    category: 'Melee',
    concept: 'An unusual, genderless monster-centaur, not a conventional horse-centaur. Its final lower-body design remains undecided.',
    abilityConcept: 'Unique ability details are still to be decided. Any weapon is separate inventory equipment, never permanently held in the base design.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'blue_genie',
    name: 'Blue Genie',
    category: 'Mage',
    concept: 'A large male blue genie accompanied by a magical lamp that flies around the battlefield.',
    abilityConcept: 'The lamp can collect up to five enemy units, trap them and cause damage.',
    abilityStatus: 'defined',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'crazy_scientist',
    name: 'Crazy Scientist',
    category: 'Mage',
    concept: 'A crazy old scientist pushed along by a broken machine.',
    abilityConcept: 'Uses bouncy spells. The machine can malfunction and spill oil, causing enemies to slip.',
    abilityStatus: 'defined',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'voodoo_doll',
    name: 'Voodoo Doll',
    category: 'Troop Support',
    concept: 'A cute voodoo doll that throws pins from its own body.',
    abilityConcept: 'Can pin up to three enemies. When the doll is attacked, the pinned enemies feel the pain. Removing pins does not damage the doll.',
    abilityStatus: 'defined',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'witch_doctor',
    name: 'Witch Doctor',
    category: 'Troop Support',
    concept: 'A witch doctor whose possession ability comes at a personal cost.',
    abilityConcept: 'Sacrifices its own life to possess up to four enemy units. Possessed units fight for the player until defeated.',
    abilityStatus: 'defined',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'crazy_cat_lady',
    name: 'Crazy Cat Lady',
    category: 'Ranged',
    concept: 'A ranged hero who throws individual cats onto the battlefield.',
    abilityConcept: 'Thrown cats remain on the battlefield and fight in the same way as ants.',
    abilityStatus: 'defined',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'walking_termite_nest',
    name: 'Walking Termite Nest',
    category: 'Ranged',
    concept: 'A giant termite nest with a face and legs.',
    abilityConcept: 'Releases enormous termite swarms less often. Individual termites are weak and fight like ants.',
    abilityStatus: 'defined',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
];

const expectedMainHeroCategoryCounts: Record<MainHeroCategory, number> = {
  Tank: 2,
  Melee: 2,
  Mage: 2,
  'Troop Support': 2,
  Ranged: 2,
};

for (const category of MAIN_HERO_CATEGORIES) {
  const actualCount = MAIN_HEROES.filter((hero) => hero.category === category).length;
  if (actualCount !== expectedMainHeroCategoryCounts[category]) {
    throw new Error(`Expected exactly two Main Heroes in the ${category} category.`);
  }
}

if (MAIN_HEROES.length !== 10 || new Set(MAIN_HEROES.map((hero) => hero.id)).size !== 10) {
  throw new Error('The approved Main Hero roster must contain exactly 10 unique heroes.');
}

export function isValidMainHeroCombatStats(stats: MainHeroCombatStats): boolean {
  const positiveValues = [
    stats.hp,
    stats.damage,
    stats.attackSpeed,
    stats.moveSpeed,
    stats.radius,
  ];
  const nonNegativeValues = [
    stats.armor,
    stats.active1Cooldown,
    stats.active2Cooldown,
    stats.attackRange,
  ];
  if (!positiveValues.every((value) => Number.isFinite(value) && value > 0)) return false;
  if (!nonNegativeValues.every((value) => Number.isFinite(value) && value >= 0)) return false;
  if (!Number.isFinite(stats.visualScale) || stats.visualScale <= 1) return false;
  if (!Number.isFinite(stats.knockbackResistance) || stats.knockbackResistance < 0 || stats.knockbackResistance > 0.95) return false;
  return Object.values(stats.attackResistances).every(
    (value) => Number.isFinite(value) && value >= 0 && value <= 0.95
  );
}

export function getMainHeroDeploymentConfig(heroId: string, equippedWeaponIds: string[] = [], heroLevel = 1): MainHeroDeploymentConfig | null {
  const hero = MAIN_HEROES.find((entry) => entry.id === heroId);
  if (!hero?.combatStats || !hero.visualCharacterId || !isValidMainHeroCombatStats(hero.combatStats)) return null;
  return {
    heroId: hero.id,
    heroName: hero.name,
    heroLevel: Math.max(1, Math.floor(heroLevel)),
    visualCharacterId: hero.visualCharacterId,
    stats: hero.combatStats,
    equippedWeaponIds: [...equippedWeaponIds],
  };
}

export const DEFAULT_MAIN_HERO_PROGRESS = Object.fromEntries(
  MAIN_HEROES.map((hero) => [
    hero.id,
    {
      heroId: hero.id,
      level: 1,
      exp: 0,
      totalExp: 0,
      battlesParticipated: 0,
      battlesSurvived: 0,
      kills: 0,
      damageDealt: 0,
      damageReceived: 0,
      abilityRanks: { passive: 1, active1: 1, active2: 1, ultimate: 1 },
      unlockedVisualEffectIds: [],
      equippedWeaponIds: [],
    },
  ])
);
