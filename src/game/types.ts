export type FactionId = 'kingdoms' | 'chaos' | 'monsters' | 'scifi';

export type UnitRole =
  | 'Tank'
  | 'Frontline'
  | 'Melee'
  | 'Archer'
  | 'Sniper'
  | 'Mage'
  | 'Healer'
  | 'Support'
  | 'Summoner'
  | 'Flying'
  | 'Engineer'
  | 'Swarm';

export type PositionLane = 'frontline' | 'midline' | 'backline' | 'flying' | 'stationary';

export type CombatLine = 'frontline' | 'midline' | 'rearline';

export type AttackType = 'melee' | 'ranged' | 'magic' | 'heal' | 'laser' | 'aoe';

export type TargetPriority =
  | 'nearest'
  | 'backline'
  | 'lowest_hp_ally'
  | 'highest_hp_enemy'
  | 'cluster';

export type AbilityEffectType =
  | 'shield_wall'
  | 'volley'
  | 'fireball'
  | 'radiant_smite'
  | 'blossom_heal'
  | 'dive_lance'
  | 'frenzy'
  | 'cleave'
  | 'summon_wisp'
  | 'hellfire_orb'
  | 'venom_cloud'
  | 'quake_slam'
  | 'pack_howl'
  | 'boulder_armor'
  | 'slime_split'
  | 'flame_breath'
  | 'briar_buff'
  | 'stinger_burst'
  | 'energy_barrier'
  | 'rail_pierce'
  | 'arc_lightning'
  | 'plasma_twin'
  | 'nanite_overdrive'
  | 'missile_barrage';

export const MAX_EVOLUTION_LEVEL = 5 as const;

export interface EvolutionTier {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  visualNote: string;
  hpMult: number;
  dmgMult: number;
  scaleMult: number;
}

export type MasteryBranch = 'offensive' | 'defensive' | 'tactical' | 'special' | 'ultimate';

export interface UnitMasteryDef {
  id: string;
  branch: MasteryBranch;
  unlockLevel: 2 | 3 | 4 | 5;
  name: string;
  description: string;
  hpBonusPct?: number;
  dmgBonusPct?: number;
  armorBonus?: number;
  atkSpdBonusPct?: number;
  moveSpdBonusPct?: number;
  cooldownReductionPct?: number;
  abilityPowerPct?: number;
}

export interface UnitStatUpgrades {
  health: number;
  attack: number;
  defence: number;
}

export type UnitStatUpgradeType = keyof UnitStatUpgrades;

export interface UnitProgressionState {
  characterId: string;
  level: number;
  exp: number;
  totalExp: number;
  battlesParticipated: number;
  battlesSurvived?: number;
  kills: number;
  selectedMasteries: string[];
  statUpgrades?: UnitStatUpgrades;
  /** Separate battlefield mastery progression; never contributes combat stats. */
  masteryXp?: number;
  masteryLevel?: number;
  masteryCosmeticLevels?: number[];
  upgradeHistory: Array<{ timestamp: string; note: string }>;
}

export interface UnitBattleContribution {
  characterId: string;
  deployedCount: number;
  survivorCount: number;
  kills: number;
  damageDealt: number;
  damageReceived: number;
  healingDone: number;
}

export interface UnitExpGainSummary {
  characterId: string;
  expGained: number;
  fromLevel: number;
  toLevel: number;
  leveledUp: boolean;
  unlockedMasteries: string[];
}

export interface CharacterPalette {
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  weapon: string;
  glow: string;
}

export type BodyArchetype =
  | 'knight'
  | 'archer'
  | 'mage'
  | 'paladin'
  | 'fairy'
  | 'valkyrie'
  | 'goblin'
  | 'reaver'
  | 'warlock'
  | 'demon'
  | 'alchemist'
  | 'brute'
  | 'wolf'
  | 'golem'
  | 'slime'
  | 'dragon'
  | 'treant'
  | 'wasp'
  | 'robot'
  | 'sniper'
  | 'turret'
  | 'drone'
  | 'medic'
  | 'mech';

export type UnitRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CharacterDef {
  id: string;
  name: string;
  faction: FactionId;
  rarity: UnitRarity;
  role: UnitRole;
  lane: PositionLane;
  attackType: AttackType;
  targetPriority: TargetPriority;
  baseQuantity: number;
  maxQuantity: number;
  baseHp: number;
  baseDamage: number;
  /** Innate defensive armor rating (reduces incoming damage by armor / (armor + 100)) */
  baseArmor: number;
  attackSpeed: number; // attacks per second
  moveSpeed: number; // arena units per second
  attackRange: number; // arena units
  radius: number; // collision radius
  isFlying: boolean;
  isStationary: boolean;
  abilityName: string;
  abilityDesc: string;
  unlockAbilityName: string;
  unlockAbilityDesc: string;
  abilityType: AbilityEffectType;
  abilityCooldown: number; // seconds
  archetype: BodyArchetype;
  palette: CharacterPalette;
  evolutions: [EvolutionTier, EvolutionTier, EvolutionTier, EvolutionTier, EvolutionTier];
  synergyTags: string[];
  /** Optional local Rosebud WebP artwork; kept separate from the legacy approved sprite sheets. */
  spritePath?: string;
  /** Displayable name and description for this unit's normal attack. */
  basicAttackName?: string;
  basicAttackDesc?: string;
  /** Per-character body-size multiplier for the imported artwork. */
  spriteScale?: number;
  /** Unique data-driven motion profile for this character's static source artwork. */
  spriteAttackMotion?: {
    idleBob: number; idleSway: number; attackLunge: number; attackLift: number;
    attackRotation: number; attackSquash: number; recoil: number; attackSpin: number; deathTilt: number;
  };
}

export interface SquadState {
  characterId: string;
  /** Individual evolution level (1..5) for every individual unit in this squad */
  unitLevels: number[];
  /** Whether the secondary unlocked trait/ability is active */
  abilityUnlocked: boolean;
  /** Ability upgrade rank (1 = base, up to 3) */
  abilityRank: number;
  /** Flat bonus multipliers from rare/synergy rewards */
  bonusHpPct: number;
  bonusDmgPct: number;
  bonusAtkSpdPct: number;
  /** Permanent unit-card progression level; independent of temporary battle evolution. */
  cardLevel?: number;
  /** Permanent Essence-funded character stat upgrades, copied from saved progression at battle start. */
  statUpgrades?: UnitStatUpgrades;
  /** Active mastery specialization IDs for this squad */
  masteryIds?: string[];
  /** Match-time EXP accumulated toward next unit level */
  unitExp?: number;
}

export interface SynergyBonus {
  id: string;
  name: string;
  description: string;
  requiredTag?: string;
  requiredFaction?: FactionId;
  requiredCount: number;
  hpBonusPct: number;
  dmgBonusPct: number;
  spdBonusPct: number;
  shieldStart: number;
}

export interface ArmyState {
  owner: 'player' | 'ai';
  name: string;
  /** The 4 character IDs forming this team's available match roster (distinct from active deployed squads) */
  rosterIds?: string[];
  /** Permanent card levels for roster characters, including units recruited mid-battle. */
  rosterCardLevels?: Record<string, number>;
  /** Saved permanent mastery selections and Essence upgrades for roster recruits. */
  rosterMasteryIds?: Record<string, string[]>;
  rosterStatUpgrades?: Record<string, UnitStatUpgrades>;
  squads: SquadState[];
  activeSynergyIds: string[];
  globalHpBonusPct: number;
  globalDmgBonusPct: number;
  globalAtkSpdPct: number;
  startShieldBonus: number;
}

export interface StartingFormationOption {
  characterId: string;
  action: 'deploy' | 'reinforce';
  amount: number;
  beforeCount: number;
  afterCount: number;
  startEvoLevel: number;
}

export type RewardType =
  | 'reinforce'
  | 'recruit_reserve'
  | 'double_squad'
  | 'evolve'
  | 'rare_special';

export type RareSpecialKind =
  | 'shield'
  | 'vanguard_reinforce'
  | 'ascend_all'
  | 'elite_recruit'
  | 'war_drums'
  | 'battle_hardened'
  | 'deadly_precision';

/**
 * Single authoritative reward definition consumed by BOTH the Reward Card UI
 * and applyRewardToArmy / live battlefield staging animations so preview and result never diverge.
 */
export interface RewardEffect {
  type: RewardType;
  characterId?: string;
  addCount?: number;
  fromLevel?: number;
  toLevel?: number;
  affectedCount?: number;
  masteryId?: string;
  masteryName?: string;
  masteryDesc?: string;
  bonusKind?: RareSpecialKind;
  amount?: number;
}

export interface RewardCard {
  id: string;
  type: RewardType;
  categoryLabel: string;
  affectedName: string;
  title: string;
  subtitle: string;
  description: string;
  characterId?: string;
  synergyId?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  beforeText: string;
  afterText: string;
  currentEvoLevel?: number;
  previewEvoLevel?: number;
  /** Authoritative payload shared by UI and execution */
  effect?: RewardEffect;
  /** Payload metadata */
  amount?: number;
  bonusKind?: RareSpecialKind;
  masteryName?: string;
  masteryDesc?: string;
}

export type AnimationState = 'idle' | 'walk' | 'attack' | 'ability' | 'hit' | 'death';

export interface MainHeroBattleContribution {
  heroId: string;
  team: 'player' | 'ai';
  kills: number;
  damageDealt: number;
  damageReceived: number;
  survived: boolean;
}

export interface MainHeroBattleState {
  heroId: string;
  team: 'player' | 'ai';
  hp: number;
  maxHp: number;
  alive: boolean;
  active1Cooldown: number;
  active2Cooldown: number;
  ultimateUsesRemaining: number;
}

export interface MainHeroHudSnapshot {
  uid: string;
  heroId: string;
  name: string;
  level: number;
  team: 'player' | 'ai';
  hp: number;
  maxHp: number;
  alive: boolean;
  active1Cooldown: number;
  active2Cooldown: number;
  ultimateUsesRemaining: number;
}

export interface MainHeroCombatStats {
  hp: number;
  damage: number;
  armor: number;
  attackSpeed: number;
  /** Independent cooldown lengths for the two player-controlled active abilities. */
  active1Cooldown: number;
  active2Cooldown: number;
  moveSpeed: number;
  attackRange: number;
  radius: number;
  /** Boss-sized render scale for the dedicated Main Hero model. */
  visualScale: number;
  attackType: AttackType;
  /** Fractional damage reduction by incoming attack type, e.g. 0.15 = 15%. */
  attackResistances: Partial<Record<AttackType, number>>;
  /** Fractional resistance to knockback, e.g. 0.2 = 20%. */
  knockbackResistance: number;
}

export interface CombatUnit {
  uid: string;
  characterId: string;
  /** Present only on the additional Main Hero combat entity. */
  mainHeroId?: string;
  mainHeroName?: string;
  mainHeroLevel?: number;
  isMainHero?: boolean;
  /** Inventory equipment IDs are separate from the base hero artwork and can be empty. */
  equippedWeaponIds?: string[];
  mainHeroAttackType?: AttackType;
  mainHeroResistances?: Partial<Record<AttackType, number>>;
  knockbackResistance?: number;
  /** Second active ability has its own cooldown; ultimate has a fixed two-use battle allowance. */
  mainHeroActive2Cooldown?: number;
  mainHeroActive2MaxCooldown?: number;
  mainHeroUltimateUsesRemaining?: number;
  /** Enemy unit IDs currently pinned by the Voodoo Doll's signature ability. */
  mainHeroPinnedTargetUids?: string[];
  team: 'player' | 'ai';
  evoLevel: number;
  combatLine?: CombatLine;
  masteryIds?: string[];
  x: number;
  y: number;
  /** Assigned starting formation row coordinates used to preserve 3-line formation positioning */
  homeX?: number;
  homeY?: number;
  vx: number;
  vy: number;
  facing: number; // +1 right/up-right, -1 left/down-left
  hp: number;
  maxHp: number;
  armor: number;
  shield: number;
  damage: number;
  attackSpeed: number;
  moveSpeed: number;
  attackRange: number;
  radius: number;
  isFlying: boolean;
  isStationary: boolean;
  isSummon?: boolean;
  attackCooldown: number;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  abilityUnlocked: boolean;
  abilityRank: number;
  targetUid: string | null;
  animState: AnimationState;
  animTimer: number;
  /** Duration of current attack/ability swing synced to weapon weight & attack speed */
  actionAnimDuration?: number;
  hitFlash: number;
  deathTimer: number;
  dead: boolean;
  /** Temporary combat statuses */
  poisonTimer: number;
  poisonDps: number;
  chillTimer?: number;
  buffTimer: number;
  buffAtkSpdMult: number;
  buffDmgMult: number;
  stunTimer: number;
  knockbackVx: number;
  knockbackVy: number;
  damageReduction: number;
  damageReductionTimer: number;
  /** Brief timer set only when an active shield ability is cast (prevents permanent passive shield bubbles) */
  shieldVisualTimer?: number;
  seed: number;
  /** Optional live army-growth staging animation properties */
  spawnDropHeight?: number;
  spawnScale?: number;
  evoFlash?: number;
  targetX?: number;
  targetY?: number;
  /** Live Story Mode Boss entity metadata */
  isBossUnit?: boolean;
  bossName?: string;
  bossTitle?: string;
  bossScale?: number;
  bossPhase?: 1 | 2 | 3;
  bossMaxPhases?: 2 | 3;
  bossAccentColor?: string;
  bossArchetype?: BossEntityKind;
  bossAbilityTimer?: number;
  bossEnraged?: boolean;
  /** Specialist Assassin vanish -> reappear behind enemy back row state */
  assassinPhase?: 'ready' | 'vanished' | 'reappeared';
  assassinTimer?: number;
  assassinIndex?: number;
  vanished?: boolean;
  siegeStructure?: 'castle' | 'tower';
  /** Assigned Horde Mode attack lane used while advancing on the keep. */
  siegeRouteStartX?: number;
  siegeTowerLevel?: number;
}

export interface Projectile {
  id: string;
  team: 'player' | 'ai';
  sourceUid: string;
  targetUid: string | null;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  damage: number;
  kind: 'arrow' | 'fireball' | 'magic' | 'laser' | 'poison' | 'heal' | 'missile' | 'lightning' | 'stinger' | 'rail';
  color: string;
  aoeRadius: number;
  piercing?: boolean;
  poisonDps?: number;
  knockback?: number;
  chillDuration?: number;
  /** Optional lateral arc curve offset for arcing missiles / flasks */
  curveOffset?: number;
  startX?: number;
  startY?: number;
  progress?: number;
  alive: boolean;
  isCrit?: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface VisualEffect {
  id: string;
  kind:
    | 'slash'
    | 'cleave_arc'
    | 'explosion'
    | 'heal_ring'
    | 'blossom_wave'
    | 'nanite_beam'
    | 'briar_ring'
    | 'shield_pop'
    | 'hex_barrier'
    | 'stone_armor'
    | 'lightning_arc'
    | 'rail_beam'
    | 'smite_pillar'
    | 'dive_trail'
    | 'frost_nova'
    | 'summon_portal'
    | 'slime_splash'
    | 'frenzy_burst'
    | 'poison_pool'
    | 'buff_aura'
    | 'smoke_poof'
    | 'level_glow'
    | 'flame_cone'
    | 'quake_ring'
    | 'vine_eruption'
    | 'telegraph_ring'
    | 'telegraph_cone'
    | 'crit_spark';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  color: string;
  age: number;
  duration: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  duration: number;
  isCrit?: boolean;
}

export interface RewardBreakdownLine {
  base: number;
  performance: number;
  additional: number;
  total: number;
}

export interface BattleRewardBreakdown {
  gold: RewardBreakdownLine;
  gems: RewardBreakdownLine;
  essence: RewardBreakdownLine;
  xp: RewardBreakdownLine;
}

export interface BattleStats {
  playerStartUnits: number;
  aiStartUnits: number;
  playerSurvivors: number;
  aiSurvivors: number;
  duration: number;
  damageDealtByPlayer: number;
  damageDealtByAi: number;
  winner: 'player' | 'ai' | 'draw';
  timedOut?: boolean;
  bossDefeated?: boolean;
  /** True when a Main Hero on the named team was defeated during this battle. */
  playerMainHeroDefeated?: boolean;
  aiMainHeroDefeated?: boolean;
  mainHeroCombatStats?: Record<string, MainHeroBattleContribution>;
  wavesCleared?: number;
  /** Ratio of surviving player army total HP to starting max HP (0..1), used by Arena carryover */
  playerHpRemainingRatio?: number;
  /** Per-character combat contributions for deployed player units (drives combat EXP awards) */
  unitCombatStats?: Record<string, UnitBattleContribution>;
}

export type BossModifierKind =
  | 'royal_aegis'
  | 'chaos_meteor'
  | 'primal_howl'
  | 'frost_nova'
  | 'orbital_overclock'
  | 'shatter_pulse';

export interface BossBattleModifier {
  id: string;
  name: string;
  description: string;
  intervalSec: number;
  kind: BossModifierKind;
  accentColor: string;
}

export type BossEntityKind =
  | 'royal_warlord'
  | 'forest_guardian'
  | 'swamp_matriarch'
  | 'desert_colossus'
  | 'volcanic_demon'
  | 'ice_dragon'
  | 'arcane_construct'
  | 'void_sovereign';

export interface BossEntityConfig {
  id: string;
  name: string;
  title: string;
  /** Base visual character template rendered at giant boss scale */
  characterId: string;
  evoLevel: number;
  archetype: BossEntityKind;
  scale: number;
  hpMult: number;
  dmgMult: number;
  maxPhases: 2 | 3;
  accentColor: string;
  phaseNames: [string, string] | [string, string, string];
  phaseDescriptions: string[];
  summonUnitId: string;
  summonCount: number;
  abilityIntervalSec: number;
}

export type StageKind =
  | 'normal'
  | 'mini_boss'
  | 'region_boss'
  | 'chapter_boss'
  | 'challenge'
  | 'secret';

export type ChallengeMode =
  | 'standard'
  | 'survival'
  | 'elite_army'
  | 'treasure'
  | 'time_challenge'
  | 'guardian_trial'
  | 'reinforcement';

export interface ChallengeWaveDef {
  label: string;
  unitIds: string[];
  evoLevel: number;
}

export interface StageChallengeConfig {
  mode: ChallengeMode;
  badgeLabel: string;
  ruleSummary: string;
  timeLimitSec?: number;
  waves?: ChallengeWaveDef[];
  reinforcement?: {
    intervalSec: number;
    maxSpawns: number;
    unitIds: string[];
    evoLevel: number;
  };
}

export type CosmeticId =
  | 'none'
  | 'royal_gilded'
  | 'verdant_warden'
  | 'volcanic_ember'
  | 'glacial_frost'
  | 'void_astral'
  | 'sapphire_tide'
  | 'rose_quartz'
  | 'sunpetal'
  | 'prismatic_dream'
  | 'stormlight';

export interface CosmeticDef {
  id: CosmeticId;
  name: string;
  description: string;
  ringColor: string;
  glowColor: string;
  sparkleColor: string;
  badgeGradient: string;
}

export type RareCampaignCardId =
  | 'sovereign_vitality'
  | 'vanguard_fury'
  | 'bastion_ward'
  | 'astral_tempo';

export interface RareCampaignCardDef {
  id: RareCampaignCardId;
  title: string;
  subtitle: string;
  description: string;
  bonusKind: RareSpecialKind;
  amount: number;
}

export interface StoryBattleReward {
  gold: number;
  gems: number;
  xp: number;
  unlockUnitId?: string;
  unlockAbilityCharacterId?: string;
  unlockCosmeticId?: CosmeticId;
  unlockRareCardId?: RareCampaignCardId;
  evolutionDiscovery?: {
    characterId: string;
    level: number;
  };
  bossTrophyName?: string;
}

export type StoryRegionId =
  | 'kingdoms_realm'
  | 'forest_realm'
  | 'swamp_realm'
  | 'desert_realm'
  | 'volcano_realm'
  | 'frozen_realm'
  | 'arcane_realm'
  | 'citadel_realm';

export interface StoryBattleNode {
  id: string;
  regionId: StoryRegionId;
  chapter: 1 | 2;
  indexInRegion: number;
  globalOrder: number;
  title: string;
  stageKind: StageKind;
  isElite: boolean;
  isBoss: boolean;
  isSecret?: boolean;
  isBonus?: boolean;
  /** Normalized coordinates (0..100%) on the 16:9 interactive fantasy world map */
  mapX: number;
  mapY: number;
  /** IDs of prerequisite stages required to unlock this node (any empty = unlocked at start) */
  prereqIds: string[];
  /** Optional connected map path parent node ID for drawing roads / secret trails */
  pathFromId?: string;
  /** Hint shown on map for discoverable secret stages */
  secretHint?: string;
  commanderName: string;
  commanderTitle: string;
  commanderPortraitId: string;
  commanderPortraitEvo: number;
  commanderQuote: string;
  storyIntro?: string;
  storyOutro: string;
  difficulty: number; // 1..8
  playerLives: number;
  enemyLives: number;
  enemyRoster: [string, string, string, string];
  enemyStartEvo: number;
  enemyBonusHpPct: number;
  enemyBonusDmgPct: number;
  enemyStartShield: number;
  enemyAiSmartness: number; // 0.4..1.0
  bossModifier?: BossBattleModifier;
  bossEntity?: BossEntityConfig;
  challenge?: StageChallengeConfig;
  rewards: StoryBattleReward;
}

export interface StoryRegion {
  id: StoryRegionId;
  chapter: 1 | 2;
  order: number;
  name: string;
  subtitle: string;
  biomeLabel: string;
  description: string;
  /** World map camera focus point (0..100%) */
  focusX: number;
  focusY: number;
  focusZoom: number;
  themeGradient: string;
  mapBgGradient: string;
  accentColor: string;
  badgeBg: string;
  bossName: string;
  bossPortraitId: string;
  bossStageId: string;
  completionBonus: {
    gold: number;
    gems: number;
    xp: number;
  };
}

export type StoryDifficulty = 'easy' | 'normal' | 'hard' | 'nightmare';

export interface StoryProgress {
  storyDifficulty: StoryDifficulty;
  completedBattleIds: string[];
  completedRegionIds: StoryRegionId[];
  unlockedRegionIds: StoryRegionId[];
  bossesDefeated: string[];
  discoveredSecretIds: string[];
  unlockedAbilities: string[];
  unlockedCosmetics: CosmeticId[];
  equippedCosmeticId: CosmeticId;
  unlockedRareCards: RareCampaignCardId[];
  claimedBossTrophies: string[];
  introSeen: boolean;
}

export type ArenaModeId =
  | 'endless_survival'
  | 'boss_rush'
  | 'elite_gauntlet'
  | 'daily_challenge'
  | 'mutator_clash'
  | 'horde_mode'
  | 'king_of_hill'
  | 'relic_hunt'
  | 'rift_defence'
  | 'mirror_match';

export type ArenaMutatorId =
  | 'enemy_haste'
  | 'reduced_healing'
  | 'titan_bosses'
  | 'vanguard_might'
  | 'arcane_surge'
  | 'compact_squad';

export interface ArenaProgress {
  bestEndlessWave: number;
  bestEndlessScore: number;
  bestBossRushCleared: number;
  bestEliteGauntletCleared: number;
  bestMutatorWave: number;
  totalWavesCleared: number;
  totalArenaBossesDefeated: number;
  arenaRunsPlayed: number;
  lastDailyCompletedDate: string | null;
  bestDailyScore: number;
  claimedWaveMilestones: number[];
}

export type ShopCosmeticCategory = 'profile_frame' | 'player_banner' | 'victory_animation' | 'deployment_effect' | 'attack_effect' | 'battlefield_theme' | 'castle_appearance' | 'commander_portrait' | 'decorative_feature' | 'character_skin' | 'spell_effect';
export type ShopCosmeticId =
  | 'frame_royal'
  | 'frame_verdant'
  | 'frame_astral'
  | 'banner_kingdoms'
  | 'banner_astral'
  | 'victory_crown'
  | 'victory_astral'
  | 'deploy_sunburst'
  | 'deploy_void'
  | 'deploy_glacial'
  | 'attack_solar'
  | 'attack_arcane'
  | 'attack_frost'
  | 'attack_ember'
  | 'theme_forest'
  | 'theme_volcanic'
  | 'theme_astral'
  | 'theme_frost'
  | 'castle_gilded'
  | 'castle_astral'
  | 'castle_verdant'
  | 'portrait_crown'
  | 'portrait_astral'
  | 'portrait_frost'
  | 'portrait_dragon'
  | 'portrait_colossus'
  | 'portrait_grudgecleaver'
  | 'portrait_forkflame'
  | 'portrait_bubblebrine'
  | 'decorative_lanterns'
  | 'decorative_runes'
  | 'frame_sunpetal'
  | 'frame_stormlight'
  | 'banner_wilds'
  | 'banner_sunspire'
  | 'victory_wildbloom'
  | 'victory_stormcall'
  | 'deploy_blossom'
  | 'deploy_starlight'
  | 'deploy_mossburst'
  | 'attack_thunder'
  | 'attack_bloom'
  | 'attack_crystal'
  | 'theme_sunmeadow'
  | 'theme_moonlit'
  | 'castle_sunspire'
  | 'castle_frostkeep'
  | 'decorative_fireflies'
  | 'decorative_crystals'
  | 'skin_ember_kin'
  | 'skin_frostborn'
  | 'skin_verdant'
  | 'skin_royal'
  | 'skin_astral'
  | 'skin_obsidian'
  | 'skin_coral'
  | 'skin_prismatic'
  | 'spell_arcane'
  | 'spell_frost'
  | 'spell_ember'
  | 'spell_storm';

export interface ShopCosmeticProgress {
  unlocked: ShopCosmeticId[];
  equipped: Partial<Record<ShopCosmeticCategory, ShopCosmeticId>>;
}

export type MainHeroCategory = 'Tank' | 'Melee' | 'Mage' | 'Troop Support' | 'Ranged';

export interface MainHeroProgressState {
  heroId: string;
  level: number;
  exp: number;
  totalExp: number;
  battlesParticipated: number;
  battlesSurvived: number;
  kills: number;
  damageDealt: number;
  damageReceived: number;
  /** Ability ranks strengthen the hero's own abilities as the hero levels. */
  abilityRanks: {
    passive: number;
    active1: number;
    active2: number;
    ultimate: number;
  };
  /** Visual effects unlocked through Main Hero progression; effect IDs are added when designed. */
  unlockedVisualEffectIds: string[];
  /** Weapon inventory is separate from the hero model; heroes start with empty hands. */
  equippedWeaponIds: string[];
}

export interface PlayerProgress {
  playerName: string;
  level: number;
  xp: number;
  gold: number;
  gems: number;
  essence: number;
  wins: number;
  matchesPlayed: number;
  highestRound: number;
  discoveredUnits: string[];
  /** Highest evolution tier (1..5) discovered per characterId */
  discoveredEvolutions: Record<string, number>;
  /** Individual persistent unit leveling, EXP, and mastery state per characterId */
  unitProgression?: Record<string, UnitProgressionState>;
  /** Banked EXP earned from EXP Tome rewards that the player can allocate to any unit */
  unallocatedUnitExp?: number;
  /** Gem-purchased mastery XP tokens waiting to be assigned to a chosen character. */
  unallocatedMasteryXp?: number;
  /** Persistent progression and separately equipped inventory weapons for Main Heroes. */
  mainHeroProgress?: Record<string, MainHeroProgressState>;
  /** Currently selected Main Hero; null means the player has not selected one. */
  selectedMainHeroId?: string | null;
  /** Owned Main Hero weapon inventory IDs; empty until weapon items are added. */
  mainHeroWeaponInventory?: string[];
  /** Owned and equipped visual-only profile frames and player banners from the shop. */
  shopCosmetics?: ShopCosmeticProgress;
  story: StoryProgress;
  arena: ArenaProgress;
  offline: {
    installedOffline: boolean;
    lastCachedAt: string | null;
  };
  settings: {
    soundEnabled: boolean;
    battleSpeed: 1 | 2 | 3;
    showDamageNumbers: boolean;
  };
}

export type AppScreen =
  | 'home'
  | 'story_map'
  | 'roster_select'
  | 'draft'
  | 'battle'
  | 'collection'
  | 'heroes'
  | 'shop'
  | 'character_creator'
  | 'match_end'
  | 'arena_hub'
  | 'arena_roster'
  | 'arena_run';
