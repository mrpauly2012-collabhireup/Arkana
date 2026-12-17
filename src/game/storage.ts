import {
  ArenaModeId,
  ArenaProgress,
  BattleRewardBreakdown,
  ArmyState,
  CosmeticId,
  MAX_EVOLUTION_LEVEL,
  PlayerProgress,
  ShopCosmeticId,
  ShopCosmeticProgress,
  RareCampaignCardId,
  StoryBattleNode,
  StoryRegion,
  StoryRegionId,
  UnitBattleContribution,
  UnitExpGainSummary,
  UnitProgressionState,
  UnitStatUpgradeType,
} from './types';
import { computeDiscoveredSecretIds, computeUnlockedRegionIds } from './storyCampaign';
import { DEFAULT_MAIN_HERO_PROGRESS, MAIN_HEROES } from './mainHeroRoster';
import {
  CHARACTER_MAP,
  CHARACTERS,
  getActiveMasteriesForUnit,
  getExpRequiredForNextLevel,
  getMilestoneMasteryForLevel,
  getMasteryLevelFromXp,
  getMasteryCosmeticLevels,
  getUnitMasteriesForCharacter,
} from './roster';

const STORAGE_KEY = 'arkana_shattered_realms_save_v1';

/** Maps legacy 6-region IDs cleanly onto the expanded 8-region map without losing any player progress */
const LEGACY_REGION_MAP: Record<string, StoryRegionId> = {
  kingdoms_realm: 'kingdoms_realm',
  monsters_realm: 'forest_realm',
  forest_realm: 'forest_realm',
  swamp_realm: 'swamp_realm',
  desert_realm: 'desert_realm',
  chaos_realm: 'volcano_realm',
  volcano_realm: 'volcano_realm',
  frozen_realm: 'frozen_realm',
  scifi_realm: 'arcane_realm',
  arcane_realm: 'arcane_realm',
  citadel_realm: 'citadel_realm',
};

export const DEFAULT_ARENA_PROGRESS: ArenaProgress = {
  bestEndlessWave: 0,
  bestEndlessScore: 0,
  bestBossRushCleared: 0,
  bestEliteGauntletCleared: 0,
  bestMutatorWave: 0,
  totalWavesCleared: 0,
  totalArenaBossesDefeated: 0,
  arenaRunsPlayed: 0,
  lastDailyCompletedDate: null,
  bestDailyScore: 0,
  claimedWaveMilestones: [],
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  playerName: 'Commander',
  level: 1,
  xp: 0,
  gold: 500,
  gems: 120,
  essence: 0,
  wins: 0,
  matchesPlayed: 0,
  highestRound: 1,
  discoveredUnits: [],
  discoveredEvolutions: {},
  unitProgression: {},
  mainHeroProgress: DEFAULT_MAIN_HERO_PROGRESS,
  selectedMainHeroId: MAIN_HEROES[0]?.id ?? null,
  mainHeroWeaponInventory: [],
  unallocatedUnitExp: 0,
  unallocatedMasteryXp: 0,
  shopCosmetics: { unlocked: [], equipped: {} },
  story: {
    storyDifficulty: 'normal',
    completedBattleIds: [],
    completedRegionIds: [],
    unlockedRegionIds: ['kingdoms_realm'],
    bossesDefeated: [],
    discoveredSecretIds: [],
    unlockedAbilities: [],
    unlockedCosmetics: ['none'],
    equippedCosmeticId: 'none',
    unlockedRareCards: [],
    claimedBossTrophies: [],
    introSeen: false,
  },
  arena: { ...DEFAULT_ARENA_PROGRESS },
  offline: {
    installedOffline: false,
    lastCachedAt: null,
  },
  settings: {
    soundEnabled: true,
    battleSpeed: 1,
    showDamageNumbers: true,
  },
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    // Preserve the player's existing collection and discovered evolution tiers.
    // These values must be migrated from the save rather than reset during loading.
    const discoveredUnits: string[] = Array.isArray(parsed.discoveredUnits)
      ? Array.from(new Set(parsed.discoveredUnits.filter((id): id is string => typeof id === 'string')))
      : [];

    const rawEvos: Record<string, number> =
      parsed.discoveredEvolutions && typeof parsed.discoveredEvolutions === 'object'
        ? parsed.discoveredEvolutions
        : {};
    const mergedEvos: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawEvos)) {
      mergedEvos[k] = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(Number(v) || 1)));
    }
    for (const uid of discoveredUnits) {
      if (!mergedEvos[uid]) mergedEvos[uid] = 1;
    }

    const mainHeroProgress = Object.fromEntries(
      Object.entries(DEFAULT_MAIN_HERO_PROGRESS).map(([heroId, base]) => {
        const saved = parsed.mainHeroProgress?.[heroId];
        return [
          heroId,
          {
            ...base,
            ...(saved ?? {}),
            heroId,
            level: safeNum(saved?.level, 1, 1),
            exp: safeNum(saved?.exp, 0, 0),
            totalExp: safeNum(saved?.totalExp, 0, 0),
            battlesParticipated: safeNum(saved?.battlesParticipated, 0, 0),
            battlesSurvived: safeNum(saved?.battlesSurvived, 0, 0),
            kills: safeNum(saved?.kills, 0, 0),
            damageDealt: safeNum(saved?.damageDealt, 0, 0),
            damageReceived: safeNum(saved?.damageReceived, 0, 0),
            abilityRanks: {
              passive: safeNum(saved?.abilityRanks?.passive, 1, 1),
              active1: safeNum(saved?.abilityRanks?.active1, 1, 1),
              active2: safeNum(saved?.abilityRanks?.active2, 1, 1),
              ultimate: safeNum(saved?.abilityRanks?.ultimate, 1, 1),
            },
            unlockedVisualEffectIds: Array.isArray(saved?.unlockedVisualEffectIds)
              ? saved.unlockedVisualEffectIds.filter((id): id is string => typeof id === 'string')
              : [],
            equippedWeaponIds: Array.isArray(saved?.equippedWeaponIds)
              ? saved.equippedWeaponIds.filter((id): id is string => typeof id === 'string')
              : [],
          },
        ];
      })
    );

    const completedBattleIds = Array.isArray(parsed.story?.completedBattleIds)
      ? parsed.story.completedBattleIds
      : [];

    const migratedRegions = Array.isArray(parsed.story?.completedRegionIds)
      ? Array.from(
          new Set(
            parsed.story.completedRegionIds
              .map((rid) => LEGACY_REGION_MAP[String(rid)])
              .filter(Boolean)
          )
        )
      : [];

    const migratedUnlockedRegions = Array.isArray(parsed.story?.unlockedRegionIds)
      ? parsed.story.unlockedRegionIds
          .map((rid) => LEGACY_REGION_MAP[String(rid)])
          .filter(Boolean)
      : [];

    const unlockedRegionIds = Array.from(
      new Set<StoryRegionId>([
        ...computeUnlockedRegionIds(completedBattleIds),
        ...migratedUnlockedRegions,
      ])
    );
    const discoveredSecretIds = Array.from(
      new Set([
        ...(Array.isArray(parsed.story?.discoveredSecretIds) ? parsed.story.discoveredSecretIds : []),
        ...computeDiscoveredSecretIds(completedBattleIds),
      ])
    );

    const unlockedCosmetics: CosmeticId[] = Array.from(
      new Set<CosmeticId>([
        'none',
        ...(Array.isArray(parsed.story?.unlockedCosmetics) ? parsed.story.unlockedCosmetics : []),
      ])
    );

    const equippedCosmeticId: CosmeticId =
      parsed.story?.equippedCosmeticId && unlockedCosmetics.includes(parsed.story.equippedCosmeticId)
        ? parsed.story.equippedCosmeticId
        : 'none';

    const rawProgression = parsed.unitProgression ?? {};
    const mergedUnitProgression: Record<string, UnitProgressionState> = {};
    for (const c of CHARACTERS) {
      const existing = rawProgression[c.id];
      if (existing) {
        const lvl = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(Number(existing.level) || 1)));
        mergedUnitProgression[c.id] = {
          characterId: c.id,
          level: lvl,
          exp: Math.max(0, Math.round(Number(existing.exp) || 0)),
          totalExp: Math.max(0, Math.round(Number(existing.totalExp) || 0)),
          battlesParticipated: Math.max(0, Math.round(Number(existing.battlesParticipated) || 0)),
          kills: Math.max(0, Math.round(Number(existing.kills) || 0)),
          selectedMasteries: Array.isArray(existing.selectedMasteries)
            ? existing.selectedMasteries
            : [],
          statUpgrades: {
            health: Math.max(0, Math.round(Number(existing.statUpgrades?.health) || 0)),
            attack: Math.max(0, Math.round(Number(existing.statUpgrades?.attack) || 0)),
            defence: Math.max(0, Math.round(Number(existing.statUpgrades?.defence) || 0)),
          },
          masteryXp: Math.max(0, Math.round(Number(existing.masteryXp) || 0)),
          masteryLevel: getMasteryLevelFromXp(Math.max(0, Math.round(Number(existing.masteryXp) || 0))),
          masteryCosmeticLevels: getMasteryCosmeticLevels(getMasteryLevelFromXp(Math.max(0, Math.round(Number(existing.masteryXp) || 0)))),
          upgradeHistory: Array.isArray(existing.upgradeHistory)
            ? existing.upgradeHistory.slice(-20)
            : [],
        };
      }
    }

    const safeNum = (val: unknown, fallback: number, min = 0) => {
      const n = Number(val);
      return Number.isFinite(n) && val !== null && val !== '' ? Math.max(min, Math.round(n)) : fallback;
    };
    const validShopCosmeticIds: ShopCosmeticId[] = [
      'frame_royal', 'frame_verdant', 'frame_astral', 'banner_kingdoms', 'banner_astral', 'victory_crown', 'victory_astral', 'deploy_sunburst', 'deploy_void', 'deploy_glacial', 'attack_solar', 'attack_arcane', 'attack_frost', 'attack_ember', 'theme_forest', 'theme_volcanic', 'theme_astral', 'theme_frost', 'castle_gilded', 'castle_astral', 'castle_verdant', 'portrait_crown', 'portrait_astral', 'portrait_frost', 'portrait_dragon', 'portrait_colossus', 'portrait_grudgecleaver', 'portrait_forkflame', 'portrait_bubblebrine', 'decorative_lanterns', 'decorative_runes', 'frame_sunpetal', 'frame_stormlight', 'banner_wilds', 'banner_sunspire', 'victory_wildbloom', 'victory_stormcall', 'deploy_blossom', 'deploy_starlight', 'deploy_mossburst', 'attack_thunder', 'attack_bloom', 'attack_crystal', 'theme_sunmeadow', 'theme_moonlit', 'castle_sunspire', 'castle_frostkeep', 'decorative_fireflies', 'decorative_crystals', 'skin_ember_kin', 'skin_frostborn', 'skin_verdant', 'skin_royal', 'skin_astral', 'skin_obsidian', 'skin_coral', 'skin_prismatic', 'spell_arcane', 'spell_frost', 'spell_ember', 'spell_storm',
    ];
    const unlockedShopCosmetics = Array.from(new Set(
      (Array.isArray(parsed.shopCosmetics?.unlocked) ? parsed.shopCosmetics.unlocked : [])
        .filter((id: string) => validShopCosmeticIds.includes(id as ShopCosmeticId))
    )) as ShopCosmeticId[];
    const rawShopEquipped = parsed.shopCosmetics?.equipped ?? {};
    const equippedShopCosmetics: ShopCosmeticProgress['equipped'] = {
      profile_frame: rawShopEquipped.profile_frame && validShopCosmeticIds.includes(rawShopEquipped.profile_frame) ? rawShopEquipped.profile_frame : undefined,
      player_banner: rawShopEquipped.player_banner && validShopCosmeticIds.includes(rawShopEquipped.player_banner) ? rawShopEquipped.player_banner : undefined,
      victory_animation: rawShopEquipped.victory_animation && validShopCosmeticIds.includes(rawShopEquipped.victory_animation) ? rawShopEquipped.victory_animation : undefined,
      deployment_effect: rawShopEquipped.deployment_effect && validShopCosmeticIds.includes(rawShopEquipped.deployment_effect) ? rawShopEquipped.deployment_effect : undefined,
      attack_effect: rawShopEquipped.attack_effect && validShopCosmeticIds.includes(rawShopEquipped.attack_effect) ? rawShopEquipped.attack_effect : undefined,
      battlefield_theme: rawShopEquipped.battlefield_theme && validShopCosmeticIds.includes(rawShopEquipped.battlefield_theme) ? rawShopEquipped.battlefield_theme : undefined,
      castle_appearance: rawShopEquipped.castle_appearance && validShopCosmeticIds.includes(rawShopEquipped.castle_appearance) ? rawShopEquipped.castle_appearance : undefined,
      commander_portrait: rawShopEquipped.commander_portrait && validShopCosmeticIds.includes(rawShopEquipped.commander_portrait) ? rawShopEquipped.commander_portrait : undefined,
      decorative_feature: rawShopEquipped.decorative_feature && validShopCosmeticIds.includes(rawShopEquipped.decorative_feature) ? rawShopEquipped.decorative_feature : undefined,
      character_skin: rawShopEquipped.character_skin && validShopCosmeticIds.includes(rawShopEquipped.character_skin) ? rawShopEquipped.character_skin : undefined,
      spell_effect: rawShopEquipped.spell_effect && validShopCosmeticIds.includes(rawShopEquipped.spell_effect) ? rawShopEquipped.spell_effect : undefined,
    };

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
          ? parsed.playerName
          : DEFAULT_PROGRESS.playerName,
      level: safeNum(parsed.level, DEFAULT_PROGRESS.level, 1),
      xp: safeNum(parsed.xp, DEFAULT_PROGRESS.xp, 0),
      gold: safeNum(parsed.gold, DEFAULT_PROGRESS.gold, 0),
      gems: safeNum(parsed.gems, DEFAULT_PROGRESS.gems, 0),
      essence: safeNum(parsed.essence, DEFAULT_PROGRESS.essence, 0),
      wins: safeNum(parsed.wins, DEFAULT_PROGRESS.wins, 0),
      matchesPlayed: safeNum(parsed.matchesPlayed, DEFAULT_PROGRESS.matchesPlayed, 0),
      highestRound: safeNum(parsed.highestRound, DEFAULT_PROGRESS.highestRound, 1),
      discoveredUnits,
      discoveredEvolutions: mergedEvos,
      unitProgression: mergedUnitProgression,
      mainHeroProgress,
      selectedMainHeroId:
        typeof parsed.selectedMainHeroId === 'string' && MAIN_HEROES.some((hero) => hero.id === parsed.selectedMainHeroId)
          ? parsed.selectedMainHeroId
          : MAIN_HEROES[0]?.id ?? null,
      mainHeroWeaponInventory: Array.isArray(parsed.mainHeroWeaponInventory)
        ? parsed.mainHeroWeaponInventory.filter((id): id is string => typeof id === 'string')
        : [],
      unallocatedUnitExp: Math.max(0, Math.round(Number(parsed.unallocatedUnitExp) || 0)),
      unallocatedMasteryXp: Math.max(0, Math.round(Number(parsed.unallocatedMasteryXp) || 0)),
      shopCosmetics: { unlocked: unlockedShopCosmetics, equipped: equippedShopCosmetics },
      story: {
        ...DEFAULT_PROGRESS.story,
        ...(parsed.story ?? {}),
        storyDifficulty: parsed.story?.storyDifficulty === 'easy'
          ? 'easy'
          : parsed.story?.storyDifficulty === 'hard'
            ? 'hard'
            : parsed.story?.storyDifficulty === 'nightmare'
              ? 'nightmare'
              : 'normal',
        completedBattleIds,
        completedRegionIds: migratedRegions,
        unlockedRegionIds,
        bossesDefeated: Array.isArray(parsed.story?.bossesDefeated)
          ? parsed.story.bossesDefeated
          : [],
        discoveredSecretIds,
        unlockedAbilities: Array.isArray(parsed.story?.unlockedAbilities)
          ? parsed.story.unlockedAbilities
          : [],
        unlockedCosmetics,
        equippedCosmeticId,
        unlockedRareCards: Array.isArray(parsed.story?.unlockedRareCards)
          ? parsed.story.unlockedRareCards
          : [],
        claimedBossTrophies: Array.isArray(parsed.story?.claimedBossTrophies)
          ? parsed.story.claimedBossTrophies
          : [],
      },
      arena: {
        ...DEFAULT_ARENA_PROGRESS,
        ...(parsed.arena ?? {}),
        claimedWaveMilestones: Array.isArray(parsed.arena?.claimedWaveMilestones)
          ? parsed.arena.claimedWaveMilestones
          : [],
      },
      offline: {
        ...DEFAULT_PROGRESS.offline,
        ...(parsed.offline ?? {}),
      },
      settings: {
        ...DEFAULT_PROGRESS.settings,
        ...(parsed.settings ?? {}),
        battleSpeed:
          parsed.settings?.battleSpeed === 1 ||
          parsed.settings?.battleSpeed === 2 ||
          parsed.settings?.battleSpeed === 3
            ? parsed.settings.battleSpeed
            : 1,
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

/** Equips only an owned weapon; no weapon item definitions are invented here. */
export function equipMainHeroWeapon(
  progress: PlayerProgress,
  heroId: string,
  weaponId: string
): PlayerProgress {
  if (!MAIN_HEROES.some((hero) => hero.id === heroId)) return progress;
  if (!(progress.mainHeroWeaponInventory ?? []).includes(weaponId)) return progress;

  const baseProgress = progress.mainHeroProgress ?? DEFAULT_MAIN_HERO_PROGRESS;
  const heroProgress = baseProgress[heroId];
  if (!heroProgress) return progress;
  if (heroProgress.equippedWeaponIds.includes(weaponId)) return progress;

  return {
    ...progress,
    mainHeroProgress: {
      ...baseProgress,
      [heroId]: {
        ...heroProgress,
        equippedWeaponIds: [...heroProgress.equippedWeaponIds, weaponId],
      },
    },
  };
}

/** Removes an equipped weapon without deleting it from the owned inventory. */
export function unequipMainHeroWeapon(
  progress: PlayerProgress,
  heroId: string,
  weaponId: string
): PlayerProgress {
  const heroProgress = progress.mainHeroProgress?.[heroId];
  if (!heroProgress?.equippedWeaponIds.includes(weaponId)) return progress;

  return {
    ...progress,
    mainHeroProgress: {
      ...(progress.mainHeroProgress ?? DEFAULT_MAIN_HERO_PROGRESS),
      [heroId]: {
        ...heroProgress,
        equippedWeaponIds: heroProgress.equippedWeaponIds.filter((id) => id !== weaponId),
      },
    },
  };
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function clearLocalSave(): PlayerProgress {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
  saveProgress(DEFAULT_PROGRESS);
  return DEFAULT_PROGRESS;
}

/**
 * Merges any newly achieved squad evolution levels from an active ArmyState
 * into the player's persistent discoveredEvolutions map.
 */
export function mergeEvolutionDiscoveries(
  current: Record<string, number>,
  army: ArmyState
): Record<string, number> {
  const next = { ...current };
  for (const sq of army.squads) {
    const topEvo = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.max(1, ...sq.unitLevels)));
    if ((next[sq.characterId] ?? 0) < topEvo) {
      next[sq.characterId] = topEvo;
    }
  }
  return next;
}

function getPerformanceRewardBonuses(stats: Record<string, UnitBattleContribution> = {}) {
  const totals = Object.values(stats).reduce(
    (sum, unit) => ({
      kills: sum.kills + Math.max(0, unit.kills),
      damageDealt: sum.damageDealt + Math.max(0, unit.damageDealt),
      healingDone: sum.healingDone + Math.max(0, unit.healingDone),
      survivors: sum.survivors + Math.max(0, unit.survivorCount),
    }),
    { kills: 0, damageDealt: 0, healingDone: 0, survivors: 0 }
  );
  return {
    gold: Math.min(200, totals.kills * 5 + Math.floor(totals.damageDealt / 500) + Math.floor(totals.healingDone / 500) + totals.survivors * 3),
    essence: Math.min(25, Math.floor(totals.kills / 2) + Math.floor(totals.damageDealt / 1200) + Math.floor(totals.healingDone / 1000) + totals.survivors),
    xp: Math.min(100, totals.kills * 3 + Math.floor(totals.damageDealt / 400) + Math.floor(totals.healingDone / 300) + totals.survivors * 2),
  };
}

function makeRewardBreakdown(
  base: number,
  performance: number,
  additional: number
) {
  return { base, performance, additional, total: base + performance + additional };
}

export function awardMatchProgress(
  prev: PlayerProgress,
  won: boolean,
  roundReached: number,
  playerArmy: ArmyState,
  performanceStats: Record<string, UnitBattleContribution> = {}
): { next: PlayerProgress; goldEarned: number; xpEarned: number; gemsEarned: number; essenceEarned: number; leveledUp: boolean; rewardBreakdown: BattleRewardBreakdown } {
  const goldBase = won ? 250 + roundReached * 40 : 90 + roundReached * 25;
  const xpBase = won ? 120 + roundReached * 20 : 50 + roundReached * 15;
  const gemsBase = won ? 15 : 5;
  const essenceBase = (won ? 25 : 10) + Math.max(1, roundReached) * (won ? 6 : 3);
  const performance = getPerformanceRewardBonuses(performanceStats);
  const goldEarned = goldBase + performance.gold;
  const xpEarned = xpBase + performance.xp;
  const gemsEarned = gemsBase;
  const essenceEarned = essenceBase + performance.essence;
  const rewardBreakdown: BattleRewardBreakdown = {
    gold: makeRewardBreakdown(goldBase, performance.gold, 0),
    gems: makeRewardBreakdown(gemsBase, 0, 0),
    essence: makeRewardBreakdown(essenceBase, performance.essence, 0),
    xp: makeRewardBreakdown(xpBase, performance.xp, 0),
  };

  let xp = prev.xp + xpEarned;
  let level = prev.level;
  let leveledUp = false;
  while (xp >= level * 150) {
    xp -= level * 150;
    level += 1;
    leveledUp = true;
  }

  const draftedIds = playerArmy.squads.map((s) => s.characterId);
  const discoveredSet = new Set([...prev.discoveredUnits, ...draftedIds]);
  const discoveredEvolutions = mergeEvolutionDiscoveries(prev.discoveredEvolutions, playerArmy);

  const next: PlayerProgress = {
    ...prev,
    level,
    xp,
    gold: prev.gold + goldEarned,
    gems: prev.gems + gemsEarned,
    essence: (prev.essence ?? 0) + essenceEarned,
    wins: prev.wins + (won ? 1 : 0),
    matchesPlayed: prev.matchesPlayed + 1,
    highestRound: Math.max(prev.highestRound, roundReached),
    discoveredUnits: Array.from(discoveredSet),
    discoveredEvolutions,
  };

  saveProgress(next);
  return { next, goldEarned, xpEarned, gemsEarned, essenceEarned, leveledUp, rewardBreakdown };
}

export interface StoryAwardResult {
  next: PlayerProgress;
  goldEarned: number;
  gemsEarned: number;
  essenceEarned: number;
  xpEarned: number;
  rewardBreakdown: BattleRewardBreakdown;
  leveledUp: boolean;
  isFirstClear: boolean;
  regionJustCompleted: boolean;
  unlockedUnitId?: string;
  unlockedAbilityCharacterId?: string;
  unlockedCosmeticId?: CosmeticId;
  unlockedRareCardId?: RareCampaignCardId;
  newlyDiscoveredSecrets: string[];
  bossTrophyClaimed?: string;
  discoveredEvolution?: { characterId: string; level: number };
}

/**
 * Records a Story Mode battle result cleanly and persistently.
 * Only winning unlocks the battle, region, bosses defeated, secret trails,
 * abilities, cosmetics, and rare campaign cards.
 */
export function awardStoryBattleProgress(
  prev: PlayerProgress,
  battle: StoryBattleNode,
  region: StoryRegion,
  won: boolean,
  roundReached: number,
  playerArmy: ArmyState,
  performanceStats: Record<string, UnitBattleContribution> = {}
): StoryAwardResult {
  const alreadyCompleted = prev.story.completedBattleIds.includes(battle.id);
  const isFirstClear = won && !alreadyCompleted;

  const goldBase = won
    ? isFirstClear
      ? battle.rewards.gold
      : Math.round(battle.rewards.gold * 0.45)
    : 65 + roundReached * 15;
  const gemsBase = won && isFirstClear ? battle.rewards.gems : 0;
  let essenceBase = (won ? 25 : 10) + Math.max(1, roundReached) * (won ? 6 : 3);
  let essenceAdditional = Math.max(0, battle.difficulty - 1) * 4;
  if (won && isFirstClear) essenceAdditional += battle.isBoss ? 30 : 15;
  // Repeat Story victories still award battle Essence; first-clear bonuses remain one-time only.
  const xpBase = won
    ? isFirstClear
      ? battle.rewards.xp
      : 0
    : 45 + roundReached * 12;
  const performance = getPerformanceRewardBonuses(performanceStats);
  const goldPerformance = performance.gold;
  const essencePerformance = performance.essence;
  const xpPerformance = won && !isFirstClear ? 0 : performance.xp;
  let goldAdditional = 0;
  let gemsAdditional = 0;
  let xpAdditional = 0;

  const completedBattleIds =
    won && !alreadyCompleted
      ? [...prev.story.completedBattleIds, battle.id]
      : prev.story.completedBattleIds;

  const bossesDefeated =
    won && battle.isBoss && !prev.story.bossesDefeated.includes(battle.id)
      ? [...prev.story.bossesDefeated, battle.id]
      : prev.story.bossesDefeated;

  const isMainRegionBoss = battle.id === region.bossStageId;
  const regionJustCompleted =
    won && isMainRegionBoss && !prev.story.completedRegionIds.includes(region.id);

  const completedRegionIds = regionJustCompleted
    ? [...prev.story.completedRegionIds, region.id]
    : prev.story.completedRegionIds;

  if (regionJustCompleted) {
    goldAdditional += region.completionBonus.gold;
    gemsAdditional += region.completionBonus.gems;
    essenceAdditional += 40;
    xpAdditional += region.completionBonus.xp;
  }

  const goldEarned = goldBase + goldPerformance + goldAdditional;
  const gemsEarned = gemsBase + gemsAdditional;
  const essenceEarned = essenceBase + essencePerformance + essenceAdditional;
  const xpEarned = xpBase + xpPerformance + xpAdditional;
  const rewardBreakdown: BattleRewardBreakdown = {
    gold: makeRewardBreakdown(goldBase, goldPerformance, goldAdditional),
    gems: makeRewardBreakdown(gemsBase, 0, gemsAdditional),
    essence: makeRewardBreakdown(essenceBase, essencePerformance, essenceAdditional),
    xp: makeRewardBreakdown(xpBase, xpPerformance, xpAdditional),
  };

  // Recompute newly unlocked regions & newly revealed secret paths
  const unlockedRegionIds = computeUnlockedRegionIds(completedBattleIds);
  const updatedSecrets = computeDiscoveredSecretIds(completedBattleIds);
  const prevSecretSet = new Set(prev.story.discoveredSecretIds);
  const newlyDiscoveredSecrets = won
    ? updatedSecrets.filter((sid) => !prevSecretSet.has(sid))
    : [];
  const discoveredSecretIds = Array.from(new Set([...prev.story.discoveredSecretIds, ...updatedSecrets]));

  let xp = prev.xp + xpEarned;
  let level = prev.level;
  let leveledUp = false;
  while (xp >= level * 150) {
    xp -= level * 150;
    level += 1;
    leveledUp = true;
  }

  const draftedIds = playerArmy.squads.map((s) => s.characterId);
  const discoveredSet = new Set([...prev.discoveredUnits, ...draftedIds]);
  let unlockedUnitId: string | undefined;
  if (won && battle.rewards.unlockUnitId) {
    if (!discoveredSet.has(battle.rewards.unlockUnitId)) {
      unlockedUnitId = battle.rewards.unlockUnitId;
    }
    discoveredSet.add(battle.rewards.unlockUnitId);
  }

  // Ability unlock (permanently unlocks that hero's secondary trait in future battles)
  const abilitiesSet = new Set(prev.story.unlockedAbilities);
  let unlockedAbilityCharacterId: string | undefined;
  if (won && battle.rewards.unlockAbilityCharacterId) {
    if (!abilitiesSet.has(battle.rewards.unlockAbilityCharacterId)) {
      unlockedAbilityCharacterId = battle.rewards.unlockAbilityCharacterId;
    }
    abilitiesSet.add(battle.rewards.unlockAbilityCharacterId);
  }

  // Cosmetic unlock
  const cosmeticsSet = new Set<CosmeticId>(prev.story.unlockedCosmetics);
  let unlockedCosmeticId: CosmeticId | undefined;
  let equippedCosmeticId = prev.story.equippedCosmeticId;
  if (won && battle.rewards.unlockCosmeticId) {
    if (!cosmeticsSet.has(battle.rewards.unlockCosmeticId)) {
      unlockedCosmeticId = battle.rewards.unlockCosmeticId;
      // Auto-equip newly won cosmetic if player still on default
      if (equippedCosmeticId === 'none') {
        equippedCosmeticId = battle.rewards.unlockCosmeticId;
      }
    }
    cosmeticsSet.add(battle.rewards.unlockCosmeticId);
  }

  // Rare campaign card unlock (non-synergy universal combat card)
  const rareCardsSet = new Set<RareCampaignCardId>(prev.story.unlockedRareCards);
  let unlockedRareCardId: RareCampaignCardId | undefined;
  if (won && battle.rewards.unlockRareCardId) {
    if (!rareCardsSet.has(battle.rewards.unlockRareCardId)) {
      unlockedRareCardId = battle.rewards.unlockRareCardId;
    }
    rareCardsSet.add(battle.rewards.unlockRareCardId);
  }

  // Boss trophy
  const trophiesSet = new Set(prev.story.claimedBossTrophies);
  let bossTrophyClaimed: string | undefined;
  if (won && battle.rewards.bossTrophyName) {
    if (!trophiesSet.has(battle.rewards.bossTrophyName)) {
      bossTrophyClaimed = battle.rewards.bossTrophyName;
    }
    trophiesSet.add(battle.rewards.bossTrophyName);
  }

  const discoveredEvolutions = mergeEvolutionDiscoveries(prev.discoveredEvolutions, playerArmy);
  let discoveredEvolution: { characterId: string; level: number } | undefined;
  if (won && battle.rewards.evolutionDiscovery) {
    const { characterId, level } = battle.rewards.evolutionDiscovery;
    const evoLv = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, level));
    discoveredSet.add(characterId);
    if ((discoveredEvolutions[characterId] ?? 0) < evoLv) {
      discoveredEvolutions[characterId] = evoLv;
      discoveredEvolution = { characterId, level: evoLv };
    }
  }

  const next: PlayerProgress = {
    ...prev,
    level,
    xp,
    gold: prev.gold + goldEarned,
    gems: prev.gems + gemsEarned,
    essence: (prev.essence ?? 0) + essenceEarned,
    wins: prev.wins + (won ? 1 : 0),
    matchesPlayed: prev.matchesPlayed + 1,
    highestRound: Math.max(prev.highestRound, roundReached),
    discoveredUnits: Array.from(discoveredSet),
    discoveredEvolutions,
    story: {
      ...prev.story,
      completedBattleIds,
      completedRegionIds,
      unlockedRegionIds,
      bossesDefeated,
      discoveredSecretIds,
      unlockedAbilities: Array.from(abilitiesSet),
      unlockedCosmetics: Array.from(cosmeticsSet),
      equippedCosmeticId,
      unlockedRareCards: Array.from(rareCardsSet),
      claimedBossTrophies: Array.from(trophiesSet),
    },
  };

  saveProgress(next);
  return {
    next,
    goldEarned,
    gemsEarned,
    essenceEarned,
    xpEarned,
    rewardBreakdown,
    leveledUp,
    isFirstClear,
    regionJustCompleted,
    unlockedUnitId,
    unlockedAbilityCharacterId,
    unlockedCosmeticId,
    unlockedRareCardId,
    newlyDiscoveredSecrets,
    bossTrophyClaimed,
    discoveredEvolution,
  };
}

export interface ArenaRunRecordInput {
  mode: ArenaModeId;
  wavesCleared: number;
  bossesSlain: number;
  score: number;
  goldEarned: number;
  gemsEarned: number;
  xpEarned: number;
  newlyClaimedMilestones?: number[];
  dailyDateKey?: string | null;
  playerArmy: ArmyState;
}

export interface ArenaRunRecordResult {
  next: PlayerProgress;
  leveledUp: boolean;
  isNewBestWave: boolean;
  isNewBestScore: boolean;
  essenceEarned: number;
}

/**
 * Persists an Arena run's records, wave milestones, currency rewards, and evolution discoveries.
 */
export function recordArenaRunResult(
  prev: PlayerProgress,
  input: ArenaRunRecordInput
): ArenaRunRecordResult {
  let xp = prev.xp + input.xpEarned;
  let level = prev.level;
  let leveledUp = false;
  while (xp >= level * 150) {
    xp -= level * 150;
    level += 1;
    leveledUp = true;
  }

  const draftedIds = input.playerArmy.squads.map((s) => s.characterId);
  const discoveredSet = new Set([...prev.discoveredUnits, ...draftedIds]);
  const discoveredEvolutions = mergeEvolutionDiscoveries(prev.discoveredEvolutions, input.playerArmy);

  const essenceEarned = Math.max(0, input.wavesCleared) * 5 + Math.max(0, input.bossesSlain) * 15 + 10;
  const prevArena = prev.arena ?? DEFAULT_ARENA_PROGRESS;
  const isNewBestWave =
    (input.mode === 'endless_survival' && input.wavesCleared > prevArena.bestEndlessWave) ||
    (input.mode === 'boss_rush' && input.wavesCleared > prevArena.bestBossRushCleared) ||
    (input.mode === 'elite_gauntlet' && input.wavesCleared > prevArena.bestEliteGauntletCleared) ||
    (input.mode === 'mutator_clash' && input.wavesCleared > prevArena.bestMutatorWave);

  const isNewBestScore =
    (input.mode === 'endless_survival' && input.score > prevArena.bestEndlessScore) ||
    (input.mode === 'daily_challenge' && input.score > prevArena.bestDailyScore);

  const mergedMilestones = Array.from(
    new Set([...prevArena.claimedWaveMilestones, ...(input.newlyClaimedMilestones ?? [])])
  ).sort((a, b) => a - b);

  const nextArena: ArenaProgress = {
    ...prevArena,
    bestEndlessWave:
      input.mode === 'endless_survival'
        ? Math.max(prevArena.bestEndlessWave, input.wavesCleared)
        : prevArena.bestEndlessWave,
    bestEndlessScore:
      input.mode === 'endless_survival'
        ? Math.max(prevArena.bestEndlessScore, input.score)
        : prevArena.bestEndlessScore,
    bestBossRushCleared:
      input.mode === 'boss_rush'
        ? Math.max(prevArena.bestBossRushCleared, input.wavesCleared)
        : prevArena.bestBossRushCleared,
    bestEliteGauntletCleared:
      input.mode === 'elite_gauntlet'
        ? Math.max(prevArena.bestEliteGauntletCleared, input.wavesCleared)
        : prevArena.bestEliteGauntletCleared,
    bestMutatorWave:
      input.mode === 'mutator_clash'
        ? Math.max(prevArena.bestMutatorWave, input.wavesCleared)
        : prevArena.bestMutatorWave,
    totalWavesCleared: prevArena.totalWavesCleared + input.wavesCleared,
    totalArenaBossesDefeated: prevArena.totalArenaBossesDefeated + input.bossesSlain,
    arenaRunsPlayed: prevArena.arenaRunsPlayed + 1,
    lastDailyCompletedDate:
      input.mode === 'daily_challenge' && input.wavesCleared >= 4 && input.dailyDateKey
        ? input.dailyDateKey
        : prevArena.lastDailyCompletedDate,
    bestDailyScore:
      input.mode === 'daily_challenge'
        ? Math.max(prevArena.bestDailyScore, input.score)
        : prevArena.bestDailyScore,
    claimedWaveMilestones: mergedMilestones,
  };

  const next: PlayerProgress = {
    ...prev,
    level,
    xp,
    gold: prev.gold + input.goldEarned,
    gems: prev.gems + input.gemsEarned,
    essence: (prev.essence ?? 0) + essenceEarned,
    wins: prev.wins + (input.wavesCleared > 0 ? 1 : 0),
    matchesPlayed: prev.matchesPlayed + 1,
    highestRound: Math.max(prev.highestRound, input.wavesCleared),
    discoveredUnits: Array.from(discoveredSet),
    discoveredEvolutions,
    arena: nextArena,
  };

  saveProgress(next);
  return { next, leveledUp, isNewBestWave, isNewBestScore, essenceEarned };
}

/**
 * Returns the persistent progression record for a unit, synthesizing a clean Lv.1 record if absent.
 */
export function getUnitProgression(
  progress: PlayerProgress,
  characterId: string
): UnitProgressionState {
  const existing = progress.unitProgression?.[characterId];
  if (existing) return existing;
  return {
    characterId,
    level: 1,
    exp: 0,
    totalExp: 0,
    battlesParticipated: 0,
    battlesSurvived: 0,
    kills: 0,
    selectedMasteries: [],
    statUpgrades: { health: 0, attack: 0, defence: 0 },
    masteryXp: 0,
    masteryLevel: 1,
    masteryCosmeticLevels: [],
    upgradeHistory: [],
  };
}


/** Essence costs rise with every stat upgrade purchased for the selected character. */
export function getEssenceUpgradeCost(upgradeCount: number): number {
  const count = Math.max(0, Math.floor(upgradeCount));
  return Math.min(Number.MAX_SAFE_INTEGER, Math.round(25 * Math.pow(1.2, count)));
}

/** Permanently upgrades one character stat. There is no fixed upgrade-level cap. */
export function purchaseUnitStatUpgrade(
  prev: PlayerProgress,
  characterId: string,
  stat: UnitStatUpgradeType
): { next: PlayerProgress; cost: number; purchased: boolean } {
  if (!CHARACTER_MAP[characterId]) return { next: prev, cost: 0, purchased: false };
  const existing = getUnitProgression(prev, characterId);
  const statUpgrades = existing.statUpgrades ?? { health: 0, attack: 0, defence: 0 };
  const totalUpgrades = statUpgrades.health + statUpgrades.attack + statUpgrades.defence;
  const cost = getEssenceUpgradeCost(totalUpgrades);
  if ((prev.essence ?? 0) < cost) return { next: prev, cost, purchased: false };

  const updated: UnitProgressionState = {
    ...existing,
    statUpgrades: { ...statUpgrades, [stat]: statUpgrades[stat] + 1 },
    upgradeHistory: [
      ...existing.upgradeHistory,
      { timestamp: new Date().toISOString(), note: `Essence upgrade: +1 ${stat}` },
    ].slice(-20),
  };
  const next: PlayerProgress = {
    ...prev,
    essence: (prev.essence ?? 0) - cost,
    discoveredUnits: Array.from(new Set([...prev.discoveredUnits, characterId])),
    unitProgression: { ...(prev.unitProgression ?? {}), [characterId]: updated },
  };
  saveProgress(next);
  return { next, cost, purchased: true };
}

function applyExpToUnitRecord(
  record: UnitProgressionState,
  expGain: number,
  reason: string,
  extraBattles = 0,
  extraKills = 0
): { updated: UnitProgressionState; summary: UnitExpGainSummary } {
  const def = CHARACTER_MAP[record.characterId];
  const fromLevel = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, record.level));
  let level = fromLevel;
  let exp = record.exp + Math.max(0, Math.round(expGain));
  const totalExp = record.totalExp + Math.max(0, Math.round(expGain));
  const unlockedMasteries: string[] = [];
  const nextHistory = [...record.upgradeHistory];
  const selectedMasteries = [...record.selectedMasteries];

  while (level < MAX_EVOLUTION_LEVEL) {
    const needed = getExpRequiredForNextLevel(level);
    if (needed <= 0 || exp < needed) break;
    exp -= needed;
    level += 1;
    if (def) {
      const milestone = getMilestoneMasteryForLevel(def, level, selectedMasteries);
      if (milestone) {
        if (!selectedMasteries.includes(milestone.id)) {
          selectedMasteries.push(milestone.id);
        }
        unlockedMasteries.push(milestone.name);
        nextHistory.push({
          timestamp: new Date().toISOString(),
          note: `Reached Lv.${level} (${reason}) — Unlocked ${milestone.name}`,
        });
      }
    }
  }

  if (level >= MAX_EVOLUTION_LEVEL) {
    exp = 0;
  }

  const updated: UnitProgressionState = {
    characterId: record.characterId,
    level,
    exp,
    totalExp,
    battlesParticipated: record.battlesParticipated + extraBattles,
    kills: record.kills + extraKills,
    selectedMasteries,
    statUpgrades: record.statUpgrades ?? { health: 0, attack: 0, defence: 0 },
    masteryXp: record.masteryXp ?? 0,
    masteryLevel: record.masteryLevel ?? 1,
    masteryCosmeticLevels: record.masteryCosmeticLevels ?? [],
    upgradeHistory: nextHistory.slice(-20),
  };

  return {
    updated,
    summary: {
      characterId: record.characterId,
      expGained: Math.max(0, Math.round(expGain)),
      fromLevel,
      toLevel: level,
      leveledUp: level > fromLevel,
      unlockedMasteries,
    },
  };
}

/**
 * Awards combat EXP strictly to units that actually participated in combat (deployedCount > 0).
 * Non-participating / benched units receive ZERO combat EXP.
 */
export function awardUnitBattleExp(
  prev: PlayerProgress,
  contributions: Record<string, UnitBattleContribution> | undefined,
  won: boolean,
  modeBonusMult = 1.0
): { next: PlayerProgress; summaries: UnitExpGainSummary[] } {
  if (!contributions) return { next: prev, summaries: [] };

  const nextProgression: Record<string, UnitProgressionState> = {
    ...(prev.unitProgression ?? {}),
  };
  const nextDiscoveredEvos = { ...prev.discoveredEvolutions };
  const summaries: UnitExpGainSummary[] = [];

  for (const contrib of Object.values(contributions)) {
    if (!contrib || contrib.deployedCount <= 0 || !CHARACTER_MAP[contrib.characterId]) {
      continue;
    }
    const baseParticipation = 35;
    const victoryBonus = won ? 30 : 10;
    const killBonus = Math.min(80, contrib.kills * 12);
    const survivalBonus = contrib.survivorCount > 0 ? 20 : 0;
    const totalGain = Math.round(
      (baseParticipation + victoryBonus + killBonus + survivalBonus) * modeBonusMult
    );

    const existing = getUnitProgression(prev, contrib.characterId);
    const { updated, summary } = applyExpToUnitRecord(
      existing,
      totalGain,
      won ? 'Battle Victory' : 'Combat Participation',
      1,
      contrib.kills
    );
    const performanceBonus = Math.min(15, Math.floor(Math.max(0, contrib.damageDealt) / 250)) +
      Math.min(10, Math.floor(Math.max(0, contrib.healingDone) / 150));
    const masteryXpGain = Math.round(
      (15 + Math.min(24, contrib.kills * 4) + (contrib.survivorCount > 0 ? 15 : 0) +
        (won ? 10 : 0) + Math.min(12, contrib.deployedCount * 3) + performanceBonus) * modeBonusMult
    );
    const masteryXp = (existing.masteryXp ?? 0) + masteryXpGain;
    const masteryLevel = getMasteryLevelFromXp(masteryXp);
    const updatedWithMastery: UnitProgressionState = {
      ...updated,
      battlesSurvived: (existing.battlesSurvived ?? 0) + (contrib.survivorCount > 0 ? 1 : 0),
      masteryXp,
      masteryLevel,
      masteryCosmeticLevels: getMasteryCosmeticLevels(masteryLevel),
    };

    nextProgression[contrib.characterId] = updatedWithMastery;
    if ((nextDiscoveredEvos[contrib.characterId] ?? 1) < updated.level) {
      nextDiscoveredEvos[contrib.characterId] = updated.level;
    }
    summaries.push(summary);
  }

  const next: PlayerProgress = {
    ...prev,
    discoveredEvolutions: nextDiscoveredEvos,
    unitProgression: nextProgression,
  };
  saveProgress(next);
  return { next, summaries };
}

/**
 * Adds banked EXP (e.g. from EXP Tome rewards) that can be invested into any chosen unit.
 */
export function addUnallocatedUnitExp(prev: PlayerProgress, expAmount: number): PlayerProgress {
  const safeAdd = Math.max(0, Math.round(expAmount));
  if (safeAdd <= 0) return prev;
  const next: PlayerProgress = {
    ...prev,
    unallocatedUnitExp: (prev.unallocatedUnitExp ?? 0) + safeAdd,
  };
  saveProgress(next);
  return next;
}

/**
 * Allocates EXP directly to a chosen unit (either from banked unallocatedUnitExp or direct card reward).
 */
export function allocateUnitExp(
  prev: PlayerProgress,
  characterId: string,
  expAmount: number,
  spendBankedPool = true,
  reason = 'EXP Tome Allocation'
): { next: PlayerProgress; summary: UnitExpGainSummary | null } {
  if (!CHARACTER_MAP[characterId]) return { next: prev, summary: null };
  const banked = prev.unallocatedUnitExp ?? 0;
  const spend = spendBankedPool ? Math.min(banked, Math.max(0, Math.round(expAmount))) : Math.max(0, Math.round(expAmount));
  if (spend <= 0) return { next: prev, summary: null };

  const existing = getUnitProgression(prev, characterId);
  if (existing.level >= MAX_EVOLUTION_LEVEL) {
    return { next: prev, summary: null };
  }

  const { updated, summary } = applyExpToUnitRecord(existing, spend, reason);
  const nextProgression: Record<string, UnitProgressionState> = {
    ...(prev.unitProgression ?? {}),
    [characterId]: updated,
  };
  const nextDiscoveredEvos = {
    ...prev.discoveredEvolutions,
    [characterId]: Math.max(prev.discoveredEvolutions[characterId] ?? 1, updated.level),
  };

  const next: PlayerProgress = {
    ...prev,
    discoveredUnits: Array.from(new Set([...prev.discoveredUnits, characterId])),
    discoveredEvolutions: nextDiscoveredEvos,
    unitProgression: nextProgression,
    unallocatedUnitExp: spendBankedPool ? Math.max(0, banked - spend) : banked,
  };
  saveProgress(next);
  return { next, summary };
}

/** Adds purchased Mastery XP tokens to the shared bank for later character assignment. */
export function addUnallocatedMasteryXp(prev: PlayerProgress, amount: number): PlayerProgress {
  const safeAdd = Math.max(0, Math.round(amount));
  if (safeAdd <= 0) return prev;
  const next: PlayerProgress = {
    ...prev,
    unallocatedMasteryXp: (prev.unallocatedMasteryXp ?? 0) + safeAdd,
  };
  saveProgress(next);
  return next;
}

/** Assigns banked token XP to one chosen character's separate Mastery progression. */
export function allocateUnitMasteryXp(
  prev: PlayerProgress,
  characterId: string,
  amount: number
): { next: PlayerProgress; xpSpent: number; masteryLevel: number } {
  if (!CHARACTER_MAP[characterId]) return { next: prev, xpSpent: 0, masteryLevel: 1 };
  const existing = getUnitProgression(prev, characterId);
  const currentXp = existing.masteryXp ?? 0;
  const currentLevel = getMasteryLevelFromXp(currentXp);
  if (currentLevel >= 5) return { next: prev, xpSpent: 0, masteryLevel: currentLevel };
  const banked = prev.unallocatedMasteryXp ?? 0;
  const xpSpent = Math.min(banked, Math.max(0, Math.round(amount)));
  if (xpSpent <= 0) return { next: prev, xpSpent: 0, masteryLevel: currentLevel };

  const masteryXp = currentXp + xpSpent;
  const masteryLevel = getMasteryLevelFromXp(masteryXp);
  const updated: UnitProgressionState = {
    ...existing,
    masteryXp,
    masteryLevel,
    masteryCosmeticLevels: getMasteryCosmeticLevels(masteryLevel),
    upgradeHistory: [
      ...existing.upgradeHistory,
      { timestamp: new Date().toISOString(), note: `Allocated ${xpSpent} Mastery XP` },
    ].slice(-20),
  };
  const next: PlayerProgress = {
    ...prev,
    unallocatedMasteryXp: Math.max(0, banked - xpSpent),
    discoveredUnits: Array.from(new Set([...prev.discoveredUnits, characterId])),
    unitProgression: { ...(prev.unitProgression ?? {}), [characterId]: updated },
  };
  saveProgress(next);
  return { next, xpSpent, masteryLevel };
}

/**
 * Selects an unlocked Mastery branch (e.g. Offensive vs Defensive at Lv.2) for a specific unit.
 */
export function selectUnitMastery(
  prev: PlayerProgress,
  characterId: string,
  masteryId: string
): PlayerProgress {
  const def = CHARACTER_MAP[characterId];
  if (!def) return prev;
  const existing = getUnitProgression(prev, characterId);
  const all = getUnitMasteriesForCharacter(def);
  const target = all.find((m) => m.id === masteryId);
  if (!target || existing.level < target.unlockLevel) return prev;

  // Replace any other mastery at the same unlockLevel (e.g. Lv.2 Offensive vs Defensive choice)
  const sameTierIds = new Set(all.filter((m) => m.unlockLevel === target.unlockLevel).map((m) => m.id));
  const filtered = existing.selectedMasteries.filter((id) => !sameTierIds.has(id));
  filtered.push(target.id);

  // Preserve chosen preference plus any higher unlocked milestones
  const active = getActiveMasteriesForUnit(def, existing.level, filtered).map((m) => m.id);
  const updated: UnitProgressionState = {
    ...existing,
    selectedMasteries: Array.from(new Set([...filtered, ...active])),
    upgradeHistory: [
      ...existing.upgradeHistory,
      { timestamp: new Date().toISOString(), note: `Selected Mastery: ${target.name}` },
    ].slice(-20),
  };

  const next: PlayerProgress = {
    ...prev,
    unitProgression: {
      ...(prev.unitProgression ?? {}),
      [characterId]: updated,
    },
  };
  saveProgress(next);
  return next;
}
