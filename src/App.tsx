import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { HomeScreen } from './components/HomeScreen';
import { ARENA_MODE_MAP, ARENA_MUTATOR_MAP } from './game/arenaMode';
import {
  addMainHeroToArmy,
  createEmptyArmy,
  randomAiName,
  removeDefeatedMainHero,
} from './game/matchManager';
import { useOfflineManager } from './game/offlineManager';
import { preloadCharacterSprites } from './game/characterSprites';
import { MAIN_HERO_CHARACTERS } from './game/roster';
import { sound } from './game/sound';
import {
  allocateUnitExp,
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
} from './game/storage';
import {
  getNextCampaignStageAfter,
  STORY_REGION_MAP,
} from './game/storyCampaign';
import {
  AppScreen,
  ArenaModeId,
  ArenaMutatorId,
  ArmyState,
  BattleStats,
  CosmeticId,
  PlayerProgress,
  RareCampaignCardId,
  StoryBattleNode,
  UnitExpGainSummary,
} from './game/types';

const ArenaHubScreen = lazy(() =>
  import('./components/ArenaHubScreen').then((m) => ({ default: m.ArenaHubScreen }))
);
const ArenaRunScreen = lazy(() =>
  import('./components/ArenaRunScreen').then((m) => ({ default: m.ArenaRunScreen }))
);
const BattleScreen = lazy(() =>
  import('./components/BattleScreen').then((m) => ({ default: m.BattleScreen }))
);
const CollectionScreen = lazy(() =>
  import('./components/CollectionScreen').then((m) => ({ default: m.CollectionScreen }))
);
const HeroSelectionScreen = lazy(() =>
  import('./components/HeroSelectionScreen').then((m) => ({ default: m.HeroSelectionScreen }))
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
  const [pendingHeroSelection, setPendingHeroSelection] = useState<{
    playerArmy: ArmyState;
    aiArmy: ArmyState;
    nextScreen: 'draft' | 'battle';
  } | null>(null);

  const addAiMainHeroAtTwoLives = (army: ArmyState, remainingLives: number): ArmyState => {
    if (remainingLives !== 2 || army.mainHeroId || army.mainHeroStatus === 'defeated') return army;
    const options = MAIN_HERO_CHARACTERS;
    if (options.length === 0) return army;
    const chosen = options[Math.floor(Math.random() * options.length)];
    return addMainHeroToArmy(army, chosen.id);
  };

  // Arena Mode State
  const [arenaMode, setArenaMode] = useState<ArenaModeId>('endless_survival');
  const [arenaCustomMutators, setArenaCustomMutators] = useState<ArenaMutatorId[]>(['enemy_haste']);
  const [arenaActiveMutators, setArenaActiveMutators] = useState<ArenaMutatorId[]>([]);
  const [arenaTeamIds, setArenaTeamIds] = useState<string[]>([]);
  const [arenaRunKey, setArenaRunKey] = useState(1);

  // Accumulated per-unit EXP gains across rounds of the active match
  const [matchUnitExpGains, setMatchUnitExpGains] = useState<UnitExpGainSummary[]>([]);

  // Match Summary State
  const [matchSummary, setMatchSummary] = useState<{
    won: boolean;
    goldEarned: number;
    gemsEarned: number;
    xpEarned: number;
    leveledUp: boolean;
    unitExpGains?: UnitExpGainSummary[];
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
    setActiveStoryBattle(null);
    setPendingHeroSelection(null);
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
    setMatchSummary(null);
    setScreen('draft');
  };

  /**
   * STEP 1 (Story Mode): Prepares the Story Commander's 4-unit roster & stage modifiers
   * (un-deployed so they visibly pick alongside the player!) and opens RosterSelectScreen.
   */
  const startStoryBattle = (battle: StoryBattleNode) => {
    setActiveStoryBattle(battle);
    setPendingHeroSelection(null);
    const storyEnemyRoster = [...battle.enemyRoster];
    const freshPlayer = createEmptyArmy('player', progress.playerName, []);
    const storyEnemy: ArmyState = {
      ...createEmptyArmy('ai', battle.commanderName, storyEnemyRoster),
      globalHpBonusPct: battle.enemyBonusHpPct,
      globalDmgBonusPct: battle.enemyBonusDmgPct,
      startShieldBonus: battle.enemyStartShield,
    };
    setPlayerRosterIds([]);
    setAiRosterIds(storyEnemyRoster);
    setPlayerArmy(freshPlayer);
    setAiArmy(storyEnemy);
    setRound(1);
    setPlayerLives(battle.playerLives);
    setAiLives(battle.enemyLives);
    setMatchUnitExpGains([]);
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
    const nextPlayerArmy = createEmptyArmy('player', progress.playerName, cleanRoster);
    const nextAiArmy = addAiMainHeroAtTwoLives(aiArmy, aiLives);
    setPlayerRosterIds(cleanRoster);
    setPlayerArmy(nextPlayerArmy);
    setAiArmy(nextAiArmy);

    const mergedDiscovered = Array.from(new Set([...progress.discoveredUnits, ...cleanRoster]));
    if (mergedDiscovered.length !== progress.discoveredUnits.length) {
      handleUpdateProgress({
        ...progress,
        discoveredUnits: mergedDiscovered,
      });
    }

    // Story stages can begin with two lives; unlock the same one-time choice before drafting.
    if (playerLives === 2 && !nextPlayerArmy.mainHeroId && nextPlayerArmy.mainHeroStatus !== 'defeated') {
      setPendingHeroSelection({ playerArmy: nextPlayerArmy, aiArmy: nextAiArmy, nextScreen: 'draft' });
      setScreen('hero_select');
      return;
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

  const handleAllocateUnitExp = useCallback((characterId: string, amount: number) => {
    setProgress((prev) => {
      const { next } = allocateUnitExp(prev, characterId, amount);
      return next;
    });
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
      squads: finalPlayerArmy.squads.map((sq) => {
        const savedMasteries = progress.unitProgression?.[sq.characterId]?.selectedMasteries ?? [];
        const merged = Array.from(new Set([...(sq.masteryIds ?? []), ...savedMasteries]));
        return { ...sq, masteryIds: merged };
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

    // A dead Main Hero is removed now and marked permanently unavailable for the rest of this match.
    const playerArmyAfterBattle = stats.playerMainHeroDefeated
      ? removeDefeatedMainHero(updatedPlayerArmy)
      : updatedPlayerArmy;
    const aiArmyAfterBattle = stats.aiMainHeroDefeated
      ? removeDefeatedMainHero(updatedAiArmy)
      : updatedAiArmy;
    const aiArmyWithUnlock = addAiMainHeroAtTwoLives(aiArmyAfterBattle, nextAiLives);

    setPlayerArmy(playerArmyAfterBattle);
    setAiArmy(aiArmyWithUnlock);

    const expAward = awardUnitBattleExp(
      progress,
      stats.unitCombatStats,
      stats.winner === 'player',
      1 + Math.max(0, round - 1) * 0.08
    );
    if (expAward.summaries.length > 0) {
      setMatchUnitExpGains((prev) => mergeUnitExpSummaries(prev, expAward.summaries));
    }

    const mergedEvos = mergeEvolutionDiscoveries(
      expAward.next.discoveredEvolutions,
      playerArmyAfterBattle
    );
    handleUpdateProgress({ ...expAward.next, discoveredEvolutions: mergedEvos });

    setRound((r) => r + 1);

    // Player chooses exactly once when their life total first reaches two.
    if (
      nextPlayerLives === 2 &&
      !playerArmyAfterBattle.mainHeroId &&
      playerArmyAfterBattle.mainHeroStatus !== 'defeated'
    ) {
      setPendingHeroSelection({
        playerArmy: playerArmyAfterBattle,
        aiArmy: aiArmyWithUnlock,
        nextScreen: 'battle',
      });
      setScreen('hero_select');
    }
  };

  const handleSelectMainHero = (heroId: string) => {
    if (!pendingHeroSelection) return;
    const playerArmyWithHero = addMainHeroToArmy(pendingHeroSelection.playerArmy, heroId);
    if (playerArmyWithHero.mainHeroId !== heroId) return;
    setPlayerArmy(playerArmyWithHero);
    setAiArmy(pendingHeroSelection.aiArmy);
    setPendingHeroSelection(null);
    setScreen(pendingHeroSelection.nextScreen);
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
    const totalMatchUnitExpGains = mergeUnitExpSummaries(
      matchUnitExpGains,
      finalExpAward.summaries
    );
    setMatchUnitExpGains(totalMatchUnitExpGains);

    if (activeStoryBattle) {
      const region = STORY_REGION_MAP[activeStoryBattle.regionId];
      const awarded = awardStoryBattleProgress(
        finalExpAward.next,
        activeStoryBattle,
        region,
        won,
        round,
        playerArmy
      );
      setProgress(awarded.next);
      const nextNode = won
        ? getNextCampaignStageAfter(activeStoryBattle, awarded.next.story.completedBattleIds)
        : null;

      setMatchSummary({
        won,
        goldEarned: awarded.goldEarned,
        gemsEarned: awarded.gemsEarned,
        xpEarned: awarded.xpEarned,
        leveledUp: awarded.leveledUp,
        unitExpGains: totalMatchUnitExpGains,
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
      const awarded = awardMatchProgress(finalExpAward.next, won, round, playerArmy);
      setProgress(awarded.next);
      setMatchSummary({
        won,
        goldEarned: awarded.goldEarned,
        gemsEarned: awarded.gemsEarned,
        xpEarned: awarded.xpEarned,
        leveledUp: awarded.leveledUp,
        unitExpGains: totalMatchUnitExpGains,
        storyContext: null,
      });
    }

    setScreen('match_end');
  };

  const toggleSound = () => {
    const nextEnabled = !progress.settings.soundEnabled;
    sound.enabled = nextEnabled;
    handleUpdateProgress({
      ...progress,
      settings: { ...progress.settings, soundEnabled: nextEnabled },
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

  const handleSelectArenaMode = (mode: ArenaModeId, mutators: ArenaMutatorId[]) => {
    setArenaMode(mode);
    setArenaActiveMutators(mutators);
    setScreen('arena_roster');
  };

  const handleConfirmArenaRoster = (rosterIds: string[]) => {
    const clean = rosterIds.slice(0, 4);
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
          onOpenStoryMode={() => setScreen('story_map')}
          onOpenArena={() => setScreen('arena_hub')}
          onOpenCollection={() => setScreen('collection')}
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
              }}
              onConfirmRoster={handleConfirmArenaRoster}
              onBack={() => setScreen('arena_hub')}
            />
          )}

          {screen === 'arena_run' && arenaTeamIds.length === 4 && (
            <ArenaRunScreen
              key={arenaRunKey}
              mode={arenaMode}
              mutators={arenaActiveMutators}
              teamRosterIds={arenaTeamIds}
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
              initialSpeed={progress.settings.battleSpeed}
              soundEnabled={progress.settings.soundEnabled}
              showDamageNumbers={progress.settings.showDamageNumbers}
              onToggleSound={toggleSound}
              onCompleteRewardsAfterBattle={handleCompleteRewardsAfterBattle}
              onMatchEnded={handleMatchEnded}
              onExitToHome={() => setScreen(activeStoryBattle ? 'story_map' : 'home')}
            />
          )}

          {screen === 'hero_select' && (
            <HeroSelectionScreen onSelectHero={handleSelectMainHero} />
          )}

          {screen === 'collection' && (
            <CollectionScreen
              discoveredUnits={progress.discoveredUnits}
              discoveredEvolutions={progress.discoveredEvolutions}
              unitProgression={progress.unitProgression}
              unallocatedUnitExp={progress.unallocatedUnitExp ?? 0}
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
              xpEarned={matchSummary.xpEarned}
              leveledUp={matchSummary.leveledUp}
              newLevel={progress.level}
              unitExpGains={matchSummary.unitExpGains}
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

