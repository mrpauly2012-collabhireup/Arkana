import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { HomeScreen } from './components/HomeScreen';
import { ARENA_MODE_MAP, ARENA_MUTATOR_MAP } from './game/arenaMode';
import {
  createEmptyArmy,
  randomAiName,
} from './game/matchManager';
import { useOfflineManager } from './game/offlineManager';
import { preloadCharacterSprites } from './game/characterSprites';
import { DEFAULT_MAIN_HERO_PROGRESS, getMainHeroDeploymentConfig, MAIN_HEROES } from './game/mainHeroRoster';
import { sound } from './game/sound';
import { CHARACTERS } from './game/roster';
import {
  allocateUnitExp,
  allocateUnitMasteryXp,
  equipMainHeroWeapon,
  purchaseUnitStatUpgrade,
  ArenaRunRecordInput,
  awardMatchProgress,
  awardStoryBattleProgress,
  awardUnitBattleExp,
  clearLocalSave,
  loadProgress,
  mergeEvolutionDiscoveries,
  recordArenaRunResult,
  saveProgress,
  selectUnitMastery,
  unequipMainHeroWeapon,
} from './game/storage';
import {
  getNextCampaignStageAfter,
  STORY_BATTLE_MAP,
  STORY_REGION_MAP,
} from './game/storyCampaign';
import {
  AppScreen,
  ArenaModeId,
  ArenaMutatorId,
  ArmyState,
  BattleStats,
  BattleRewardBreakdown,
  CosmeticId,
  PlayerProgress,
  RareCampaignCardId,
  StoryBattleNode,
  StoryDifficulty,
  UnitBattleContribution,
  UnitExpGainSummary,
  UnitStatUpgradeType,
} from './game/types';

function chooseOpponentMainHeroId(playerHeroId: string | null | undefined): string | null {
  if (!playerHeroId) return null;
  // The original approved roster is the first ten entries. Do not select later placeholder concepts.
  const candidates = MAIN_HEROES.slice(0, 10).filter(
    (hero) => hero.id !== playerHeroId && getMainHeroDeploymentConfig(hero.id)
  );
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)].id;
}

function applyMainHeroBattleProgress(progress: PlayerProgress, stats: BattleStats): PlayerProgress {
  const nextMainHeroProgress = {
    ...(progress.mainHeroProgress ?? DEFAULT_MAIN_HERO_PROGRESS),
  };
  let changed = false;

  for (const contribution of Object.values(stats.mainHeroCombatStats ?? {})) {
    if (contribution.team !== 'player') continue;
    const previous = nextMainHeroProgress[contribution.heroId];
    if (!previous) continue;

    nextMainHeroProgress[contribution.heroId] = {
      ...previous,
      battlesParticipated: previous.battlesParticipated + 1,
      battlesSurvived: previous.battlesSurvived + (contribution.survived ? 1 : 0),
      kills: previous.kills + contribution.kills,
      damageDealt: previous.damageDealt + contribution.damageDealt,
      damageReceived: previous.damageReceived + contribution.damageReceived,
    };
    changed = true;
  }

  return changed ? { ...progress, mainHeroProgress: nextMainHeroProgress } : progress;
}

const ArenaHubScreen = lazy(() =>
  import('./components/ArenaHubScreen').then((m) => ({ default: m.ArenaHubScreen }))
);
const ArenaRunScreen = lazy(() =>
  import('./components/ArenaRunScreen').then((m) => ({ default: m.ArenaRunScreen }))
);
const BattleScreen = lazy(() =>
  import('./components/BattleScreen').then((m) => ({ default: m.BattleScreen }))
);
const ShopScreen = lazy(() =>
  import('./components/ShopScreen').then((m) => ({ default: m.ShopScreen }))
);
const CollectionScreen = lazy(() =>
  import('./components/CollectionScreen').then((m) => ({ default: m.CollectionScreen }))
);
const DraftScreen = lazy(() =>
  import('./components/DraftScreen').then((m) => ({ default: m.DraftScreen }))
);
const MatchEndScreen = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.MatchEndScreen }))
);
const SettingsModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.SettingsModal }))
);
const RosterSelectScreen = lazy(() =>
  import('./components/RosterSelectScreen').then((m) => ({ default: m.RosterSelectScreen }))
);
const StoryMapScreen = lazy(() =>
  import('./components/StoryMapScreen').then((m) => ({ default: m.StoryMapScreen }))
);

const ScreenLoadingFallback = () => (
  <div className="h-full w-full bg-gradient-to-b from-sky-500 via-sky-400 to-sky-200 flex items-center justify-center">
    <div className="rounded-2xl bg-[#251754]/90 border-[2.5px] border-[#181026] px-5 py-3 text-white font-display font-bold text-base shadow-[0_4px_0_#181026]">
      Loading...
    </div>
  </div>
);

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [screen, setScreen] = useState<AppScreen>('home');
  const [isMainHeroDuel, setIsMainHeroDuel] = useState(false);
  const [mainHeroDuelOpponentId, setMainHeroDuelOpponentId] = useState<string | null>(null);
  const [aiMainHeroId, setAiMainHeroId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Active Match State (shared between standard Play Battle & Story Mode)
  const [activeStoryBattle, setActiveStoryBattle] = useState<StoryBattleNode | null>(null);
  const [round, setRound] = useState(1);
  const [playerLives, setPlayerLives] = useState(5);
  const [aiLives, setAiLives] = useState(5);
  const [playerRosterIds, setPlayerRosterIds] = useState<string[]>([]);
  const [aiRosterIds, setAiRosterIds] = useState<string[]>([]);
  const [playerArmy, setPlayerArmy] = useState<ArmyState>(() =>
    createEmptyArmy('player', progress.playerName)
  );
  const [aiArmy, setAiArmy] = useState<ArmyState>(() => createEmptyArmy('ai', 'NovaStrike'));

  // Arena Mode State
  const [arenaMode, setArenaMode] = useState<ArenaModeId>('endless_survival');
  const [arenaCustomMutators, setArenaCustomMutators] = useState<ArenaMutatorId[]>(['enemy_haste']);
  const [arenaActiveMutators, setArenaActiveMutators] = useState<ArenaMutatorId[]>([]);
  const [arenaTeamIds, setArenaTeamIds] = useState<string[]>([]);
  const [arenaRunKey, setArenaRunKey] = useState(1);
  const [arenaKingOfHillRounds, setArenaKingOfHillRounds] = useState<number | 'all'>(5);

  // Accumulated per-unit EXP gains across rounds of the active match
  const [matchUnitExpGains, setMatchUnitExpGains] = useState<UnitExpGainSummary[]>([]);
  const [matchUnitCombatStats, setMatchUnitCombatStats] = useState<Record<string, UnitBattleContribution>>({});

  // Match Summary State
  const [matchSummary, setMatchSummary] = useState<{
    won: boolean;
    goldEarned: number;
    gemsEarned: number;
    essenceEarned: number;
    rewardBreakdown: BattleRewardBreakdown;
    xpEarned: number;
    leveledUp: boolean;
    unitExpGains?: UnitExpGainSummary[];
    unitCombatStats?: Record<string, UnitBattleContribution>;
    storyContext?: {
      battle: StoryBattleNode;
      isFirstClear: boolean;
      regionJustCompleted: boolean;
      unlockedUnitId?: string;
      unlockedAbilityCharacterId?: string;
      unlockedCosmeticId?: CosmeticId;
      unlockedRareCardId?: RareCampaignCardId;
      bossTrophyClaimed?: string;
      newlyDiscoveredSecrets?: string[];
      discoveredEvolution?: { characterId: string; level: number };
      nextBattle?: StoryBattleNode | null;
    } | null;
  } | null>(null);

  useEffect(() => {
    sound.enabled = progress.settings.soundEnabled;
  }, [progress.settings.soundEnabled]);

  useEffect(() => {
    preloadCharacterSprites();
  }, []);

  const handleUpdateProgress = useCallback((next: PlayerProgress) => {
    setProgress(next);
    saveProgress(next);
  }, []);

  const handlePersistOfflineStatus = useCallback((installed: boolean, cachedAt: string | null) => {
    setProgress((prev) => {
      const next: PlayerProgress = {
        ...prev,
        offline: {
          installedOffline: installed,
          lastCachedAt: cachedAt,
        },
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const offline = useOfflineManager(progress.offline.lastCachedAt, handlePersistOfflineStatus);

  const handleResetProgress = () => {
    const fresh = clearLocalSave();
    setProgress(fresh);
    setActiveStoryBattle(null);
  };

  /**
   * DRAFT MODE (Play Battle): Skips Story Mode's 4-unit roster screen and enters
   * Draft Mode directly. Both player and enemy start with 0 units and visibly draft
   * their 4 raw units side-by-side before fighting Round 1 with zero pre-battle rewards.
   */
  const startNewMatch = () => {
    setIsMainHeroDuel(false);
    setMainHeroDuelOpponentId(null);
    setAiMainHeroId(chooseOpponentMainHeroId(progress.selectedMainHeroId));
    if (CHARACTERS.length === 0) return;
    setActiveStoryBattle(null);
    const enemyName = randomAiName();
    const freshPlayer = createEmptyArmy('player', progress.playerName, []);
    const freshAi = createEmptyArmy('ai', enemyName, []);
    setPlayerRosterIds([]);
    setAiRosterIds([]);
    setPlayerArmy(freshPlayer);
    setAiArmy(freshAi);
    setRound(1);
    setPlayerLives(5);
    setAiLives(5);
    setMatchUnitExpGains([]);
    setMatchUnitCombatStats({});
    setMatchSummary(null);
    setScreen('draft');
  };

  /**
   * STEP 1 (Story Mode): Prepares the Story Commander's 4-unit roster & stage modifiers
   * (un-deployed so they visibly pick alongside the player!) and opens RosterSelectScreen.
   */
  const startStoryBattle = (battle: StoryBattleNode) => {
    setAiMainHeroId(chooseOpponentMainHeroId(progress.selectedMainHeroId));
    const baseBattle = STORY_BATTLE_MAP[battle.id] ?? battle;
    const storyDifficulty = progress.story.storyDifficulty ?? 'normal';
    const difficultySettings = {
      easy: { enemyBonus: -15, smartness: -0.12, stageSteps: -1, rewardMult: 0.85 },
      normal: { enemyBonus: 0, smartness: 0, stageSteps: 0, rewardMult: 1 },
      hard: { enemyBonus: 18, smartness: 0.08, stageSteps: 1, rewardMult: 1.15 },
      nightmare: { enemyBonus: 35, smartness: 0.15, stageSteps: 2, rewardMult: 1.3 },
    }[storyDifficulty];
    const scaleReward = (value: number) => Math.round(value * difficultySettings.rewardMult);
    const configuredBattle: StoryBattleNode = {
      ...baseBattle,
      difficulty: Math.max(1, Math.min(8, baseBattle.difficulty + difficultySettings.stageSteps)),
      // Story battles always give both teams the same configured number of lives.
      playerLives: baseBattle.enemyLives,
      enemyBonusHpPct: baseBattle.enemyBonusHpPct + difficultySettings.enemyBonus,
      enemyBonusDmgPct: baseBattle.enemyBonusDmgPct + difficultySettings.enemyBonus,
      enemyAiSmartness: Math.max(0.4, Math.min(1, baseBattle.enemyAiSmartness + difficultySettings.smartness)),
      rewards: {
        ...baseBattle.rewards,
        gold: scaleReward(baseBattle.rewards.gold),
        gems: scaleReward(baseBattle.rewards.gems),
        xp: scaleReward(baseBattle.rewards.xp),
      },
    };
    setActiveStoryBattle(configuredBattle);
    const storyEnemyRoster = [...configuredBattle.enemyRoster];
    const freshPlayer = createEmptyArmy('player', progress.playerName, []);
    const storyEnemy: ArmyState = {
      ...createEmptyArmy('ai', configuredBattle.commanderName, storyEnemyRoster),
      globalHpBonusPct: configuredBattle.enemyBonusHpPct,
      globalDmgBonusPct: configuredBattle.enemyBonusDmgPct,
      startShieldBonus: configuredBattle.enemyStartShield,
    };
    setPlayerRosterIds([]);
    setAiRosterIds(storyEnemyRoster);
    setPlayerLives(configuredBattle.playerLives);
    setAiLives(configuredBattle.enemyLives);
    setPlayerArmy(freshPlayer);
    setAiArmy(storyEnemy);
    setRound(1);
    setMatchUnitExpGains([]);
    setMatchUnitCombatStats({});
    setMatchSummary(null);
    setScreen('roster_select');
  };

  /**
   * Player locked in their 4-unit team roster (NOT deployed yet!).
   * Advances to DraftScreen for Steps 2-7: Starting Formation (3 picks + visible AI picks)
   * -> Teams Confirmed -> First Reward Phase (3 picks) -> Ready for Round 1.
   */
  const handleConfirmRoster = (rosterIds: string[]) => {
    const cleanRoster = rosterIds.slice(0, 4);
    setPlayerRosterIds(cleanRoster);
    setPlayerArmy(createEmptyArmy('player', progress.playerName, cleanRoster));

    const mergedDiscovered = Array.from(new Set([...progress.discoveredUnits, ...cleanRoster]));
    if (mergedDiscovered.length !== progress.discoveredUnits.length) {
      handleUpdateProgress({
        ...progress,
        discoveredUnits: mergedDiscovered,
      });
    }

    setScreen('draft');
  };

  const mergeUnitExpSummaries = (
    prev: UnitExpGainSummary[],
    incoming: UnitExpGainSummary[]
  ): UnitExpGainSummary[] => {
    const byId = new Map<string, UnitExpGainSummary>();
    for (const item of prev) {
      byId.set(item.characterId, { ...item });
    }
    for (const inc of incoming) {
      const existing = byId.get(inc.characterId);
      if (!existing) {
        byId.set(inc.characterId, { ...inc });
      } else {
        existing.expGained += inc.expGained;
        existing.toLevel = inc.toLevel;
        existing.leveledUp = existing.toLevel > existing.fromLevel;
        existing.unlockedMasteries = Array.from(
          new Set([...existing.unlockedMasteries, ...inc.unlockedMasteries])
        );
      }
    }
    return Array.from(byId.values());
  };

  const mergeUnitCombatStats = (
    previous: Record<string, UnitBattleContribution>,
    incoming: Record<string, UnitBattleContribution>
  ): Record<string, UnitBattleContribution> => {
    const merged: Record<string, UnitBattleContribution> = { ...previous };
    for (const [characterId, current] of Object.entries(incoming)) {
      const existing = merged[characterId];
      if (!existing) {
        merged[characterId] = { ...current };
      } else {
        merged[characterId] = {
          ...current,
          deployedCount: existing.deployedCount + current.deployedCount,
          survivorCount: existing.survivorCount + current.survivorCount,
          kills: existing.kills + current.kills,
          damageDealt: existing.damageDealt + current.damageDealt,
          damageReceived: existing.damageReceived + current.damageReceived,
          healingDone: existing.healingDone + current.healingDone,
        };
      }
    }
    return merged;
  };

  const handleAllocateUnitExp = useCallback((characterId: string, amount: number) => {
    setProgress((prev) => {
      const { next } = allocateUnitExp(prev, characterId, amount);
      return next;
    });
  }, []);

  const handleAllocateUnitMasteryXp = useCallback((characterId: string, amount: number) => {
    setProgress((prev) => allocateUnitMasteryXp(prev, characterId, amount).next);
  }, []);

  const handleUpgradeUnitStat = useCallback((characterId: string, stat: UnitStatUpgradeType) => {
    setProgress((prev) => purchaseUnitStatUpgrade(prev, characterId, stat).next);
  }, []);

  const handleSelectUnitMastery = useCallback((characterId: string, masteryId: string) => {
    setProgress((prev) => selectUnitMastery(prev, characterId, masteryId));
  }, []);

  const handleArenaWaveUnitExp = useCallback(
    (stats: BattleStats, won: boolean, waveNumber: number) => {
      setProgress((prev) => {
        const modeMult = Math.min(1.8, 1 + Math.max(0, waveNumber - 1) * 0.08);
        const { next } = awardUnitBattleExp(prev, stats.unitCombatStats, won, modeMult);
        return next;
      });
    },
    []
  );

  /**
   * Commits both confirmed armies (raw drafted armies in Draft Mode; confirmed starting
   * formation + pre-round rewards in Story Mode), seeds saved mastery selections, records
   * newly discovered units/evolutions, and launches Round 1 combat!
   */
  const handleCompletePreBattle = (finalPlayerArmy: ArmyState, finalAiArmy: ArmyState) => {
    const seededPlayerArmy: ArmyState = {
      ...finalPlayerArmy,
      rosterCardLevels: Object.fromEntries(
        (finalPlayerArmy.rosterIds ?? finalPlayerArmy.squads.map((sq) => sq.characterId)).map((id) => [
          id,
          Math.max(1, Math.min(5, progress.unitProgression?.[id]?.level ?? 1)),
        ])
      ),
      rosterMasteryIds: Object.fromEntries(
        (finalPlayerArmy.rosterIds ?? finalPlayerArmy.squads.map((sq) => sq.characterId)).map((id) => [
          id,
          [...(progress.unitProgression?.[id]?.selectedMasteries ?? [])],
        ])
      ),
      rosterStatUpgrades: Object.fromEntries(
        (finalPlayerArmy.rosterIds ?? finalPlayerArmy.squads.map((sq) => sq.characterId)).map((id) => [
          id,
          progress.unitProgression?.[id]?.statUpgrades ?? { health: 0, attack: 0, defence: 0 },
        ])
      ),
      squads: finalPlayerArmy.squads.map((sq) => {
        const savedMasteries = progress.unitProgression?.[sq.characterId]?.selectedMasteries ?? [];
        const merged = Array.from(new Set([...(sq.masteryIds ?? []), ...savedMasteries]));
        const unitProgression = progress.unitProgression?.[sq.characterId];
        const statUpgrades = unitProgression?.statUpgrades ?? { health: 0, attack: 0, defence: 0 };
        const cardLevel = Math.max(1, Math.min(5, unitProgression?.level ?? 1));
        return { ...sq, cardLevel, masteryIds: merged, statUpgrades };
      }),
    };
    setPlayerArmy(seededPlayerArmy);
    setAiArmy(finalAiArmy);

    const draftedIds = seededPlayerArmy.squads.map((s) => s.characterId);
    const mergedDiscovered = Array.from(new Set([...progress.discoveredUnits, ...draftedIds]));
    const mergedEvos = mergeEvolutionDiscoveries(progress.discoveredEvolutions, seededPlayerArmy);
    handleUpdateProgress({
      ...progress,
      discoveredUnits: mergedDiscovered,
      discoveredEvolutions: mergedEvos,
    });

    setScreen('battle');
  };

  /**
   * Player and Enemy completed all 3 sequential visible reward picks, battlefield animations,
   * and the recurring Pre-Round Army Preview: awards combat EXP strictly to deployed units,
   * commits BOTH exact previewed armies, updates lives & evolution discoveries, and advances.
   */
  const handleCompleteRewardsAfterBattle = (
    stats: BattleStats,
    updatedPlayerArmy: ArmyState,
    updatedAiArmy: ArmyState
  ) => {
    const nextPlayerLives = stats.winner === 'ai' ? Math.max(0, playerLives - 1) : playerLives;
    const nextAiLives = stats.winner === 'player' ? Math.max(0, aiLives - 1) : aiLives;
    setPlayerLives(nextPlayerLives);
    setAiLives(nextAiLives);

    setPlayerArmy(updatedPlayerArmy);
    setAiArmy(updatedAiArmy);

    const expAward = awardUnitBattleExp(
      progress,
      stats.unitCombatStats,
      stats.winner === 'player',
      1 + Math.max(0, round - 1) * 0.08
    );
    const progressWithHeroStats = applyMainHeroBattleProgress(expAward.next, stats);
    if (expAward.summaries.length > 0) {
      setMatchUnitExpGains((prev) => mergeUnitExpSummaries(prev, expAward.summaries));
    }
    setMatchUnitCombatStats((prev) => mergeUnitCombatStats(prev, stats.unitCombatStats ?? {}));

    const mergedEvos = mergeEvolutionDiscoveries(
      progressWithHeroStats.discoveredEvolutions,
      updatedPlayerArmy
    );
    handleUpdateProgress({ ...progressWithHeroStats, discoveredEvolutions: mergedEvos });

    setRound((r) => r + 1);
  };

  const handleMatchEnded = (stats: BattleStats) => {
    const nextPlayerLives = stats.winner === 'ai' ? Math.max(0, playerLives - 1) : playerLives;
    const nextAiLives = stats.winner === 'player' ? Math.max(0, aiLives - 1) : aiLives;
    setPlayerLives(nextPlayerLives);
    setAiLives(nextAiLives);

    const won = nextAiLives <= 0 && nextPlayerLives > 0;

    // Award final-round combat EXP strictly to deployed participating units
    const finalExpAward = awardUnitBattleExp(
      progress,
      stats.unitCombatStats,
      stats.winner === 'player',
      1 + Math.max(0, round - 1) * 0.08
    );
    const finalProgress = applyMainHeroBattleProgress(finalExpAward.next, stats);
    const totalMatchUnitExpGains = mergeUnitExpSummaries(
      matchUnitExpGains,
      finalExpAward.summaries
    );
    setMatchUnitExpGains(totalMatchUnitExpGains);
    const totalMatchUnitCombatStats = mergeUnitCombatStats(matchUnitCombatStats, stats.unitCombatStats ?? {});
    setMatchUnitCombatStats(totalMatchUnitCombatStats);

    if (activeStoryBattle) {
      const region = STORY_REGION_MAP[activeStoryBattle.regionId];
      const awarded = awardStoryBattleProgress(
        finalProgress,
        activeStoryBattle,
        region,
        won,
        round,
        playerArmy,
        totalMatchUnitCombatStats
      );
      setProgress(awarded.next);
      const nextNode = won
        ? getNextCampaignStageAfter(activeStoryBattle, awarded.next.story.completedBattleIds)
        : null;

      setMatchSummary({
        won,
        goldEarned: awarded.goldEarned,
        gemsEarned: awarded.gemsEarned,
        essenceEarned: awarded.essenceEarned,
        rewardBreakdown: awarded.rewardBreakdown,
        xpEarned: awarded.xpEarned,
        leveledUp: awarded.leveledUp,
        unitExpGains: totalMatchUnitExpGains,
        unitCombatStats: totalMatchUnitCombatStats,
        storyContext: {
          battle: activeStoryBattle,
          isFirstClear: awarded.isFirstClear,
          regionJustCompleted: awarded.regionJustCompleted,
          unlockedUnitId: awarded.unlockedUnitId,
          unlockedAbilityCharacterId: awarded.unlockedAbilityCharacterId,
          unlockedCosmeticId: awarded.unlockedCosmeticId,
          unlockedRareCardId: awarded.unlockedRareCardId,
          bossTrophyClaimed: awarded.bossTrophyClaimed,
          newlyDiscoveredSecrets: awarded.newlyDiscoveredSecrets,
          discoveredEvolution: awarded.discoveredEvolution,
          nextBattle: nextNode,
        },
      });
    } else {
      const awarded = awardMatchProgress(finalProgress, won, round, playerArmy, totalMatchUnitCombatStats);
      setProgress(awarded.next);
      setMatchSummary({
        won,
        goldEarned: awarded.goldEarned,
        gemsEarned: awarded.gemsEarned,
        essenceEarned: awarded.essenceEarned,
        rewardBreakdown: awarded.rewardBreakdown,
        xpEarned: awarded.xpEarned,
        leveledUp: awarded.leveledUp,
        unitExpGains: totalMatchUnitExpGains,
        unitCombatStats: totalMatchUnitCombatStats,
        storyContext: null,
      });
    }

    setScreen('match_end');
  };

  const startMainHeroDuel = () => {
    const heroIds = MAIN_HEROES.slice(0, 10).map((hero) => hero.id);
    const playerHeroId = progress.selectedMainHeroId;
    if (!playerHeroId || !getMainHeroDeploymentConfig(playerHeroId)) return;
    const opponents = heroIds.filter((id) => id !== playerHeroId && getMainHeroDeploymentConfig(id));
    if (opponents.length === 0) return;
    const opponentId = opponents[Math.floor(Math.random() * opponents.length)];
    setIsMainHeroDuel(true);
    setMainHeroDuelOpponentId(opponentId);
    setAiMainHeroId(null);
    setActiveStoryBattle(null);
    setPlayerArmy(createEmptyArmy('player', progress.playerName, []));
    setAiArmy(createEmptyArmy('ai', 'Main Hero Challenger', []));
    setPlayerRosterIds([]);
    setAiRosterIds([]);
    setRound(1);
    setPlayerLives(1);
    setAiLives(1);
    setMatchUnitExpGains([]);
    setMatchUnitCombatStats({});
    setMatchSummary(null);
    setScreen('battle');
  };

  const toggleSound = () => {
    const nextEnabled = !progress.settings.soundEnabled;
    sound.enabled = nextEnabled;
    handleUpdateProgress({
      ...progress,
      settings: { ...progress.settings, soundEnabled: nextEnabled },
    });
  };

  const handleSetStoryDifficulty = (storyDifficulty: StoryDifficulty) => {
    handleUpdateProgress({
      ...progress,
      story: { ...progress.story, storyDifficulty },
    });
  };

  const handleMarkStoryIntroSeen = () => {
    handleUpdateProgress({
      ...progress,
      story: { ...progress.story, introSeen: true },
    });
  };

  const handleEquipCosmetic = (cosmeticId: CosmeticId) => {
    if (!progress.story.unlockedCosmetics.includes(cosmeticId)) return;
    handleUpdateProgress({
      ...progress,
      story: { ...progress.story, equippedCosmeticId: cosmeticId },
    });
  };

  const handleToggleArenaMutator = (id: ArenaMutatorId) => {
    setArenaCustomMutators((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleSelectArenaMode = (mode: ArenaModeId, mutators: ArenaMutatorId[], options?: { kingOfHillRounds?: number | 'all' }) => {
    if (CHARACTERS.length === 0) return;
    setArenaMode(mode);
    setArenaActiveMutators(mutators);
    if (mode === 'king_of_hill') setArenaKingOfHillRounds(options?.kingOfHillRounds ?? 5);
    setScreen('arena_roster');
  };

  const handleConfirmArenaRoster = (rosterIds: string[]) => {
    const requiredRosterSize = arenaMode === 'king_of_hill' ? 1 : 4;
    if (CHARACTERS.length === 0 || rosterIds.length !== requiredRosterSize) return;
    const clean = rosterIds.slice(0, requiredRosterSize);
    setArenaTeamIds(clean);
    const mergedDiscovered = Array.from(new Set([...progress.discoveredUnits, ...clean]));
    if (mergedDiscovered.length !== progress.discoveredUnits.length) {
      handleUpdateProgress({ ...progress, discoveredUnits: mergedDiscovered });
    }
    setArenaRunKey((k) => k + 1);
    setScreen('arena_run');
  };

  const handlePersistArenaRun = useCallback(
    (input: ArenaRunRecordInput) => {
      const recorded = recordArenaRunResult(progress, input);
      setProgress(recorded.next);
      return recorded;
    },
    [progress]
  );

  return (
    <div className="h-full w-full overflow-hidden">
      {screen === 'home' && (
        <HomeScreen
          progress={progress}
          offline={offline}
          onPlayBattle={startNewMatch}
          canPlayBattle={CHARACTERS.length > 0}
          onOpenStoryMode={() => {
            if (CHARACTERS.length > 0) setScreen('story_map');
          }}
          onOpenArena={() => {
            if (CHARACTERS.length > 0) setScreen('arena_hub');
          }}
          onOpenCollection={() => setScreen('collection')}
          onOpenHeroes={() => setScreen('heroes')}
          onOpenShop={() => setScreen('shop')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen !== 'home' && (
        <Suspense fallback={<ScreenLoadingFallback />}>
          {screen === 'arena_hub' && (
            <ArenaHubScreen
              progress={progress}
              selectedMutators={arenaCustomMutators}
              onToggleMutator={handleToggleArenaMutator}
              onSelectMode={handleSelectArenaMode}
              mainHeroDuelReady={Boolean(progress.selectedMainHeroId && getMainHeroDeploymentConfig(progress.selectedMainHeroId))}
              onStartMainHeroDuel={startMainHeroDuel}
              onBack={() => setScreen('home')}
            />
          )}

          {screen === 'arena_roster' && (
            <RosterSelectScreen
              playerName={progress.playerName}
              aiName={ARENA_MODE_MAP[arenaMode].title}
              arenaContext={{
                modeTitle: ARENA_MODE_MAP[arenaMode].title,
                mutatorSummary:
                  arenaActiveMutators.length > 0
                    ? arenaActiveMutators.map((id) => ARENA_MUTATOR_MAP[id]?.name ?? id).join(', ')
                    : undefined,
                singleUnit: arenaMode === 'king_of_hill',
              }}
              onConfirmRoster={handleConfirmArenaRoster}
              onBack={() => setScreen('arena_hub')}
            />
          )}

          {screen === 'arena_run' && arenaTeamIds.length >= 1 && (
            <ArenaRunScreen
              key={arenaRunKey}
              mode={arenaMode}
              mutators={arenaActiveMutators}
              teamRosterIds={arenaTeamIds}
              kingOfHillRounds={arenaKingOfHillRounds}
              progress={progress}
              onToggleSound={toggleSound}
              onUnitBattleExp={handleArenaWaveUnitExp}
              onPersistRunResult={handlePersistArenaRun}
              onPlayAgain={() => setArenaRunKey((k) => k + 1)}
              onBackToArenaHub={() => setScreen('arena_hub')}
              onGoHome={() => setScreen('home')}
            />
          )}

          {screen === 'story_map' && (
            <StoryMapScreen
              progress={progress}
              onStartStoryBattle={startStoryBattle}
              onSetDifficulty={handleSetStoryDifficulty}
              onEquipCosmetic={handleEquipCosmetic}
              onMarkIntroSeen={handleMarkStoryIntroSeen}
              onBack={() => setScreen('home')}
            />
          )}

          {screen === 'roster_select' && (
            <RosterSelectScreen
              playerName={progress.playerName}
              aiName={aiArmy.name}
              storyBattle={activeStoryBattle}
              onConfirmRoster={handleConfirmRoster}
              onBack={() => setScreen(activeStoryBattle ? 'story_map' : 'home')}
            />
          )}

          {screen === 'draft' && (
            <DraftScreen
              mode={activeStoryBattle ? 'story' : 'draft'}
              playerArmy={playerArmy}
              aiArmy={aiArmy}
              playerRosterIds={playerRosterIds}
              aiRosterIds={aiRosterIds}
              playerLives={playerLives}
              aiLives={aiLives}
              storyBattle={activeStoryBattle}
              playerCosmeticId={progress.story.equippedCosmeticId}
              unlockedAbilities={progress.story.unlockedAbilities}
              unlockedRareCards={progress.story.unlockedRareCards}
              eligibleOwnedUnitIds={progress.discoveredUnits}
              masteryLevels={Object.fromEntries(Object.entries(progress.unitProgression ?? {}).map(([id, unit]) => [id, unit.masteryLevel ?? 1]))}
              onCompletePreBattle={handleCompletePreBattle}
              onCancelToHome={() => setScreen(activeStoryBattle ? 'story_map' : 'home')}
            />
          )}

          {screen === 'battle' && (
            <BattleScreen
              round={round}
              playerArmy={playerArmy}
              aiArmy={aiArmy}
              playerLives={playerLives}
              aiLives={aiLives}
              storyBattle={activeStoryBattle}
              playerCosmeticId={progress.story.equippedCosmeticId}
              unlockedRareCards={progress.story.unlockedRareCards}
              eligibleOwnedUnitIds={progress.discoveredUnits}
              masteryLevels={Object.fromEntries(Object.entries(progress.unitProgression ?? {}).map(([id, unit]) => [id, unit.masteryLevel ?? 1]))}
              playerMainHeroConfig={progress.selectedMainHeroId ? getMainHeroDeploymentConfig(progress.selectedMainHeroId, (progress.mainHeroProgress?.[progress.selectedMainHeroId]?.equippedWeaponIds ?? []).filter((weaponId) => (progress.mainHeroWeaponInventory ?? []).includes(weaponId)), progress.mainHeroProgress?.[progress.selectedMainHeroId]?.level ?? 1) : null}
              isMainHeroDuel={isMainHeroDuel}
              aiMainHeroConfig={
                isMainHeroDuel && mainHeroDuelOpponentId
                  ? getMainHeroDeploymentConfig(mainHeroDuelOpponentId, [], progress.mainHeroProgress?.[mainHeroDuelOpponentId]?.level ?? 1)
                  : aiMainHeroId
                    ? getMainHeroDeploymentConfig(aiMainHeroId, [], progress.mainHeroProgress?.[aiMainHeroId]?.level ?? 1)
                    : null
              }
              deploymentEffectId={progress.shopCosmetics?.equipped?.deployment_effect}
              attackEffectId={progress.shopCosmetics?.equipped?.attack_effect}
              spellEffectId={progress.shopCosmetics?.equipped?.spell_effect}
              battlefieldThemeId={progress.shopCosmetics?.equipped?.battlefield_theme}
              decorativeFeatureId={progress.shopCosmetics?.equipped?.decorative_feature}
              characterSkinId={progress.shopCosmetics?.equipped?.character_skin}
              initialSpeed={progress.settings.battleSpeed}
              soundEnabled={progress.settings.soundEnabled}
              showDamageNumbers={progress.settings.showDamageNumbers}
              onToggleSound={toggleSound}
              onCompleteRewardsAfterBattle={handleCompleteRewardsAfterBattle}
              onMatchEnded={handleMatchEnded}
              onExitToHome={() => setScreen(activeStoryBattle ? 'story_map' : 'home')}
            />
          )}

          {screen === 'shop' && (
            <ShopScreen
              progress={progress}
              onUpdateProgress={handleUpdateProgress}
              onBack={() => setScreen('home')}
            />
          )}

          {(screen === 'collection' || screen === 'heroes') && (
            <CollectionScreen
              discoveredUnits={progress.discoveredUnits}
              unitProgression={progress.unitProgression}
              mainHeroProgress={progress.mainHeroProgress}
              mainHeroWeaponInventory={progress.mainHeroWeaponInventory}
              onEquipMainHeroWeapon={(heroId, weaponId) => handleUpdateProgress(equipMainHeroWeapon(progress, heroId, weaponId))}
              onUnequipMainHeroWeapon={(heroId, weaponId) => handleUpdateProgress(unequipMainHeroWeapon(progress, heroId, weaponId))}
              selectedMainHeroId={progress.selectedMainHeroId}
              initialTab={screen === 'heroes' ? 'heroes' : 'units'}
              onSelectMainHero={(heroId) => handleUpdateProgress({ ...progress, selectedMainHeroId: heroId })}
              unallocatedUnitExp={progress.unallocatedUnitExp ?? 0}
              essence={progress.essence ?? 0}
              unallocatedMasteryXp={progress.unallocatedMasteryXp ?? 0}
              onAllocateMasteryXp={handleAllocateUnitMasteryXp}
              onUpgradeStat={handleUpgradeUnitStat}
              onAllocateUnitExp={handleAllocateUnitExp}
              onSelectUnitMastery={handleSelectUnitMastery}
              onBack={() => setScreen('home')}
            />
          )}

          {screen === 'match_end' && matchSummary && (
            <MatchEndScreen
              won={matchSummary.won}
              roundReached={round}
              playerArmy={playerArmy}
              goldEarned={matchSummary.goldEarned}
              gemsEarned={matchSummary.gemsEarned}
              essenceEarned={matchSummary.essenceEarned}
              rewardBreakdown={matchSummary.rewardBreakdown}
              victoryAnimationId={progress.shopCosmetics?.equipped?.victory_animation}
              xpEarned={matchSummary.xpEarned}
              leveledUp={matchSummary.leveledUp}
              newLevel={progress.level}
              unitExpGains={matchSummary.unitExpGains}
              unitCombatStats={matchSummary.unitCombatStats ?? {}}
              storyContext={matchSummary.storyContext}
              onPlayAgain={() =>
                activeStoryBattle ? startStoryBattle(activeStoryBattle) : startNewMatch()
              }
              onNextStoryBattle={(next) => startStoryBattle(next)}
              onOpenStoryMap={() => {
                setMatchSummary(null);
                setActiveStoryBattle(null);
                setScreen('story_map');
              }}
              onGoHome={() => {
                setMatchSummary(null);
                setActiveStoryBattle(null);
                setRound(1);
                setScreen('home');
              }}
            />
          )}
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            progress={progress}
            offline={offline}
            onUpdateProgress={handleUpdateProgress}
            onResetProgress={handleResetProgress}
            onClose={() => setSettingsOpen(false)}
          />
        </Suspense>
      )}

      {/* Non-intrusive Offline Connectivity Indicator */}
      {!offline.isOnline && (
        <div className="fixed bottom-3 left-3 z-[60] flex items-center gap-1.5 rounded-xl bg-amber-500 border-2 border-slate-900 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-lg pointer-events-none">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode · Playing Locally</span>
        </div>
      )}
    </div>
  );
}

