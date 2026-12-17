import type { MainHeroCategory, MainHeroCombatStats } from './types';
import { getArkanaAnimationSet } from './arkanaCharacterAnimationManifest';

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
  deployWhenTeamLivesRemainingInThreeLifeBattle: 1,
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
  {
    id: 'prismatic_bastion',
    name: 'Prismatic Bastion',
    category: 'Tank',
    concept: 'A prismatic crystal guardian reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'nimbus_whale',
    name: 'Nimbus Whale',
    category: 'Tank',
    concept: 'A colossal cloud whale reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'gelgrit',
    name: 'Gelgrit',
    category: 'Melee',
    concept: 'A powerful gelatinous fighter reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'gloamstone_gargoyle',
    name: 'Gloamstone Gargoyle',
    category: 'Melee',
    concept: 'A massive stone gargoyle reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'satchel_slink',
    name: 'Satchel Slink',
    category: 'Mage',
    concept: 'A satchel-carrying magical trickster reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'jinxle',
    name: 'Jinxle',
    category: 'Mage',
    concept: 'A chaotic jester mage reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'mossstring_bard',
    name: 'Mossstring Bard',
    category: 'Troop Support',
    concept: 'A moss-themed bard reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
  {
    id: 'dirgebone_minstrel',
    name: 'Dirgebone Minstrel',
    category: 'Troop Support',
    concept: 'A skeletal minstrel reassigned from the regular unit roster.',
    abilityConcept: 'Existing unit concept retained for now; Main Hero abilities will be refined later.',
    abilityStatus: 'undecided',
    startingWeaponIds: [],
    artworkStatus: 'to_create',
    combatValuesStatus: 'to_define',
    defeatAnimationStatus: 'to_create',
  },
];


/** Approved signature abilities whose concepts have already been defined. */
export const MAIN_HERO_SIGNATURE_ABILITIES: Record<string, { name: string; description: string }> = {
  the_bickering_chefs: {
    name: 'Bickering Banquet',
    description: 'The two chefs unleash a magical food blast against nearby enemies.',
  },
  blue_genie: {
    name: 'Genie Lamp Capture',
    description: 'The flying lamp traps and damages up to five enemies.',
  },
  crazy_scientist: {
    name: 'Runaway Oil Spill',
    description: 'The broken machine spills oil, damaging nearby enemies and making them slip.',
  },
  voodoo_doll: {
    name: 'Pin Curse',
    description: 'Pins up to three enemies; damage dealt to the doll is partly reflected onto them.',
  },
  witch_doctor: {
    name: 'Possession Sacrifice',
    description: 'Sacrifices the Witch Doctor to possess up to four enemy troops until they are defeated.',
  },
  crazy_cat_lady: {
    name: 'Cat Swarm',
    description: 'Throws three small cat allies onto the battlefield.',
  },
  walking_termite_nest: {
    name: 'Termite Swarm',
    description: 'Releases a larger swarm of six small termite allies.',
  },
};

/**
 * First playable deployment profiles for the approved Main Hero roster.
 * These are deliberately separate from regular-unit progression and use the
 * existing combat engine's stat model. Hero-specific abilities remain attached
 * to their approved concepts and are not replaced by generic unit abilities.
 */
const MAIN_HERO_DEPLOYMENT_PROFILES: Record<string, {
  visualCharacterId: string;
  hp: number;
  damage: number;
  armor: number;
  attackSpeed: number;
  moveSpeed: number;
  attackRange: number;
  radius: number;
  visualScale: number;
  attackType: MainHeroCombatStats['attackType'];
  knockbackResistance: number;
  attackResistances: MainHeroCombatStats['attackResistances'];
}> = {
  prismatic_bastion: { visualCharacterId: 'prismatic_bastion', hp: 3500, damage: 125, armor: 55, attackSpeed: 0.9, moveSpeed: 42, attackRange: 38, radius: 28, visualScale: 2.55, attackType: 'melee', knockbackResistance: 0.8, attackResistances: { melee: 0.34, ranged: 0.2, magic: 0.18, aoe: 0.22, laser: 0.16 } },
  nimbus_whale: { visualCharacterId: 'nimbus_whale', hp: 3300, damage: 132, armor: 48, attackSpeed: 0.9, moveSpeed: 45, attackRange: 145, radius: 29, visualScale: 2.6, attackType: 'aoe', knockbackResistance: 0.78, attackResistances: { melee: 0.3, ranged: 0.18, magic: 0.22, aoe: 0.2, laser: 0.14 } },
  gelgrit: { visualCharacterId: 'gelgrit', hp: 2450, damage: 165, armor: 24, attackSpeed: 0.9, moveSpeed: 72, attackRange: 34, radius: 23, visualScale: 2.35, attackType: 'melee', knockbackResistance: 0.48, attackResistances: { melee: 0.2, ranged: 0.14, magic: 0.22, aoe: 0.18, laser: 0.1 } },
  gloamstone_gargoyle: { visualCharacterId: 'gloamstone_gargoyle', hp: 2350, damage: 178, armor: 22, attackSpeed: 0.9, moveSpeed: 78, attackRange: 38, radius: 22, visualScale: 2.35, attackType: 'melee', knockbackResistance: 0.46, attackResistances: { melee: 0.22, ranged: 0.12, magic: 0.18, aoe: 0.18, laser: 0.1 } },
  satchel_slink: { visualCharacterId: 'satchel_slink', hp: 2100, damage: 155, armor: 16, attackSpeed: 0.9, moveSpeed: 52, attackRange: 180, radius: 20, visualScale: 2.3, attackType: 'magic', knockbackResistance: 0.4, attackResistances: { melee: 0.14, ranged: 0.18, magic: 0.28, aoe: 0.2, laser: 0.14 } },
  jinxle: { visualCharacterId: 'jinxle', hp: 2150, damage: 150, armor: 18, attackSpeed: 0.9, moveSpeed: 50, attackRange: 185, radius: 20, visualScale: 2.3, attackType: 'magic', knockbackResistance: 0.42, attackResistances: { melee: 0.14, ranged: 0.2, magic: 0.26, aoe: 0.18, laser: 0.12 } },
  mossstring_bard: { visualCharacterId: 'mossstring_bard', hp: 2400, damage: 108, armor: 24, attackSpeed: 0.9, moveSpeed: 48, attackRange: 150, radius: 21, visualScale: 2.25, attackType: 'magic', knockbackResistance: 0.5, attackResistances: { melee: 0.2, ranged: 0.18, magic: 0.28, aoe: 0.22, laser: 0.12 } },
  dirgebone_minstrel: { visualCharacterId: 'dirgebone_minstrel', hp: 2250, damage: 112, armor: 20, attackSpeed: 0.9, moveSpeed: 50, attackRange: 155, radius: 21, visualScale: 2.25, attackType: 'magic', knockbackResistance: 0.46, attackResistances: { melee: 0.16, ranged: 0.18, magic: 0.26, aoe: 0.2, laser: 0.1 } },
  giant_mammoth: { visualCharacterId: 'mosswall_colossus', hp: 3600, damage: 118, armor: 58, attackSpeed: 0.62, moveSpeed: 40, attackRange: 38, radius: 29, visualScale: 2.65, attackType: 'melee', knockbackResistance: 0.82, attackResistances: { melee: 0.38, ranged: 0.18, magic: 0.16, aoe: 0.22, laser: 0.12 } },
  green_ogre_destroyer: { visualCharacterId: 'logmaw_brute', hp: 3250, damage: 148, armor: 48, attackSpeed: 0.72, moveSpeed: 48, attackRange: 40, radius: 27, visualScale: 2.55, attackType: 'melee', knockbackResistance: 0.76, attackResistances: { melee: 0.32, ranged: 0.16, magic: 0.2, aoe: 0.18, laser: 0.12 } },
  the_bickering_chefs: { visualCharacterId: 'frostpan_chef', hp: 2450, damage: 166, armor: 24, attackSpeed: 1.02, moveSpeed: 70, attackRange: 42, radius: 23, visualScale: 2.35, attackType: 'aoe', knockbackResistance: 0.48, attackResistances: { melee: 0.18, ranged: 0.12, magic: 0.28, aoe: 0.2, laser: 0.08 } },
  monster_centaur: { visualCharacterId: 'hollow_reaper', hp: 2300, damage: 184, armor: 20, attackSpeed: 1.08, moveSpeed: 82, attackRange: 40, radius: 22, visualScale: 2.3, attackType: 'melee', knockbackResistance: 0.44, attackResistances: { melee: 0.2, ranged: 0.1, magic: 0.16, aoe: 0.18, laser: 0.08 } },
  blue_genie: { visualCharacterId: 'astral_sage', hp: 2050, damage: 158, armor: 16, attackSpeed: 0.78, moveSpeed: 52, attackRange: 190, radius: 20, visualScale: 2.35, attackType: 'magic', knockbackResistance: 0.4, attackResistances: { melee: 0.12, ranged: 0.18, magic: 0.3, aoe: 0.22, laser: 0.14 } },
  crazy_scientist: { visualCharacterId: 'vialwing', hp: 2150, damage: 146, armor: 18, attackSpeed: 0.84, moveSpeed: 50, attackRange: 180, radius: 20, visualScale: 2.3, attackType: 'magic', knockbackResistance: 0.42, attackResistances: { melee: 0.14, ranged: 0.2, magic: 0.24, aoe: 0.18, laser: 0.12 } },
  voodoo_doll: { visualCharacterId: 'dirgebone_minstrel', hp: 2400, damage: 102, armor: 26, attackSpeed: 0.88, moveSpeed: 48, attackRange: 150, radius: 21, visualScale: 2.25, attackType: 'magic', knockbackResistance: 0.5, attackResistances: { melee: 0.2, ranged: 0.18, magic: 0.28, aoe: 0.22, laser: 0.12 } },
  witch_doctor: { visualCharacterId: 'coral_oracle', hp: 2250, damage: 112, armor: 20, attackSpeed: 0.82, moveSpeed: 50, attackRange: 155, radius: 21, visualScale: 2.25, attackType: 'magic', knockbackResistance: 0.46, attackResistances: { melee: 0.16, ranged: 0.18, magic: 0.26, aoe: 0.2, laser: 0.1 } },
  crazy_cat_lady: { visualCharacterId: 'gloamclaw', hp: 1950, damage: 136, armor: 12, attackSpeed: 0.94, moveSpeed: 56, attackRange: 205, radius: 19, visualScale: 2.25, attackType: 'ranged', knockbackResistance: 0.32, attackResistances: { melee: 0.1, ranged: 0.22, magic: 0.16, aoe: 0.14, laser: 0.12 } },
  walking_termite_nest: { visualCharacterId: 'queen_hexara', hp: 2100, damage: 124, armor: 16, attackSpeed: 0.68, moveSpeed: 46, attackRange: 195, radius: 22, visualScale: 2.4, attackType: 'ranged', knockbackResistance: 0.38, attackResistances: { melee: 0.14, ranged: 0.2, magic: 0.18, aoe: 0.16, laser: 0.1 } },
};

/** Validate every deployed Main Hero visual template against the approved animation atlas manifest. */
const missingMainHeroAnimationMappings = Object.entries(MAIN_HERO_DEPLOYMENT_PROFILES)
  .filter(([, profile]) => !getArkanaAnimationSet(profile.visualCharacterId))
  .map(([heroId, profile]) => `${heroId} (${profile.visualCharacterId})`);

if (missingMainHeroAnimationMappings.length > 0) {
  throw new Error(`Main Hero animation mappings are missing: ${missingMainHeroAnimationMappings.join(', ')}`);
}

for (const hero of MAIN_HEROES) {
  const profile = MAIN_HERO_DEPLOYMENT_PROFILES[hero.id];
  if (!profile) continue;
  hero.visualCharacterId = profile.visualCharacterId;
  hero.combatStats = {
    hp: profile.hp,
    damage: profile.damage,
    armor: profile.armor,
    attackSpeed: profile.attackSpeed,
    active1Cooldown: 10,
    active2Cooldown: 18,
    moveSpeed: profile.moveSpeed,
    attackRange: profile.attackRange,
    radius: profile.radius,
    visualScale: profile.visualScale,
    attackType: profile.attackType,
    attackResistances: profile.attackResistances,
    knockbackResistance: profile.knockbackResistance,
  };
}

const expectedMainHeroCategoryCounts: Record<MainHeroCategory, number> = {
  Tank: 4,
  Melee: 4,
  Mage: 4,
  'Troop Support': 4,
  Ranged: 2,
};

for (const category of MAIN_HERO_CATEGORIES) {
  const actualCount = MAIN_HEROES.filter((hero) => hero.category === category).length;
  if (actualCount !== expectedMainHeroCategoryCounts[category]) {
    throw new Error(`Expected exactly two Main Heroes in the ${category} category.`);
  }
}

if (MAIN_HEROES.length !== 18 || new Set(MAIN_HEROES.map((hero) => hero.id)).size !== 18) {
  throw new Error('The Main Hero roster must contain exactly 18 unique heroes.');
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
