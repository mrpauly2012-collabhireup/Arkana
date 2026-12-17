import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import {
  Check,
  Coins,
  Crown,
  FastForward,
  Flame,
  Gem,
  Heart,
  Home,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  ARENA_MODE_MAP,
  ARENA_MUTATOR_MAP,
  ARENA_WAVE_MILESTONES,
  ArenaWaveConfig,
  calculateArenaPayout,
  computeMutatorRewardMultiplier,
  generateArenaWave,
  getTodayDateKey,
} from '../game/arenaMode';
import { ArenaBiomeTheme, ArenaViewportInsets, renderBattleCanvas } from '../game/arenaRenderer';
import { preloadSquadBattleSprites } from '../game/characterSprites';
import {
  BattleMomentumSnapshot,
  BossHudSnapshot,
  CombatEngine,
  CombatImpactEventKind,
  createLiveDraftStage,
  GrowthProgressInfo,
  LiveArmyStage,
  queueLiveRewardAnimation,
  stepLiveArmyStage,
} from '../game/combatEngine';
import {
  addDraftedCharacter,
  applyRewardToArmy,
  createEmptyArmy,
  generateRewardOffer,
  getRewardCardSignature,
  getTotalUnitCount,
} from '../game/matchManager';
import { CHARACTERS, CHARACTER_MAP, RARITY_META } from '../game/roster';
import { sound } from '../game/sound';
import { ArenaRunRecordInput, ArenaRunRecordResult } from '../game/storage';
import {
  ArenaModeId,
  ArenaMutatorId,
  ArmyState,
  BattleStats,
  CosmeticId,
  PlayerProgress,
  RareCampaignCardId,
  RewardCard,
} from '../game/types';
import { BattleCountdownOverlay, BattleCountdownPhase } from './BattleCountdownOverlay';
import { GoldDiamondsBar, RoleCartoonIcon, StarLevelBadge } from './CartoonUnitCard';
import { RewardScreen } from './RewardScreen';
import { UnitPortrait } from './UnitPortrait';

interface ArenaRunScreenProps {
  mode: ArenaModeId;
  mutators: ArenaMutatorId[];
  teamRosterIds: string[];
  kingOfHillRounds: number | 'all';
  progress: PlayerProgress;
  onToggleSound: () => void;
  onUnitBattleExp?: (stats: BattleStats, won: boolean, waveNumber: number) => void;
  onPersistRunResult: (input: ArenaRunRecordInput) => ArenaRunRecordResult;
  onPlayAgain: () => void;
  onBackToArenaHub: () => void;
  onGoHome: () => void;
}

type ArenaPhase = 'fighting' | 'camp_reward' | 'camp_animating' | 'camp_decision' | 'run_summary';
type CampActionId = 'mend' | 'fortify' | 'rally';

function buildInitialArenaArmy(
  playerName: string,
  rosterIds: string[],
  unlockedAbilities: string[],
  unitProgression?: PlayerProgress['unitProgression']
): ArmyState {
  let army = createEmptyArmy('player', playerName, rosterIds);
  for (const id of rosterIds.slice(0, 4)) {
    army = addDraftedCharacter(army, id);
  }
  return {
    ...army,
    rosterCardLevels: Object.fromEntries(rosterIds.map((id) => [id, Math.max(1, Math.min(5, unitProgression?.[id]?.level ?? 1))])),
    rosterMasteryIds: Object.fromEntries(rosterIds.map((id) => [id, [...(unitProgression?.[id]?.selectedMasteries ?? [])]])),
    rosterStatUpgrades: Object.fromEntries(rosterIds.map((id) => [id, unitProgression?.[id]?.statUpgrades ?? { health: 0, attack: 0, defence: 0 }])),
    squads: army.squads.map((sq) => ({
      ...sq,
      abilityUnlocked: unlockedAbilities.includes(sq.characterId),
      abilityRank: 1,
      cardLevel: Math.max(1, Math.min(5, unitProgression?.[sq.characterId]?.level ?? 1)),
      masteryIds: unitProgression?.[sq.characterId]?.selectedMasteries
        ? [...unitProgression[sq.characterId].selectedMasteries]
        : [],
      statUpgrades: unitProgression?.[sq.characterId]?.statUpgrades ?? { health: 0, attack: 0, defence: 0 },
    })),
  };
}

export const ArenaRunScreen: React.FC<ArenaRunScreenProps> = ({
  mode,
  mutators,
  teamRosterIds,
  kingOfHillRounds,
  progress,
  onToggleSound,
  onUnitBattleExp,
  onPersistRunResult,
  onPlayAgain,
  onBackToArenaHub,
  onGoHome,
}) => {
  const modeMeta = ARENA_MODE_MAP[mode];
  const dailyDateKey = useMemo(() => getTodayDateKey(), []);
  const rewardMult = useMemo(() => computeMutatorRewardMultiplier(mutators), [mutators]);

  const [waveNumber, setWaveNumber] = useState(1);
  const [playerArmy, setPlayerArmy] = useState<ArmyState>(() =>
    buildInitialArenaArmy(
      progress.playerName,
      teamRosterIds,
      progress.story.unlockedAbilities,
      progress.unitProgression
    )
  );
  const [armyVitality, setArmyVitality] = useState<number>(1.0); // 0.35 -> 1.0 carryover between waves
  const [nextWaveShieldBonus, setNextWaveShieldBonus] = useState<number>(0);
  const [phase, setPhase] = useState<ArenaPhase>('fighting');

  const [wavesCleared, setWavesCleared] = useState(0);
  const [bossesSlain, setBossesSlain] = useState(0);
  const [score, setScore] = useState(0);
  const [bankedGold, setBankedGold] = useState(0);
  const [bankedGems, setBankedGems] = useState(0);
  const [bankedXp, setBankedXp] = useState(0);

  const [countdown, setCountdown] = useState<BattleCountdownPhase>('3');
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 3>(progress.settings.battleSpeed);
  const [aliveCounts, setAliveCounts] = useState({ player: 0, ai: 0 });
  const [momentum, setMomentum] = useState<BattleMomentumSnapshot>({
    elapsedSec: 0,
    overtime: false,
    playerHpPct: 100,
    aiHpPct: 100,
  });
  const [bossHud, setBossHud] = useState<BossHudSnapshot | null>(null);
  const [lastWaveStats, setLastWaveStats] = useState<BattleStats | null>(null);
  const [rewardCards, setRewardCards] = useState<RewardCard[] | null>(null);
  const [liveRewardCards, setLiveRewardCards] = useState<RewardCard[] | null>(null);
  const liveRewardStepRef = useRef(0);
  const [growthInfo, setGrowthInfo] = useState<GrowthProgressInfo | null>(null);
  const [campActionTaken, setCampActionTaken] = useState<CampActionId | null>(null);
  const [gauntletSwapUsed, setGauntletSwapUsed] = useState(false);
  const [siegeSnapshot, setSiegeSnapshot] = useState({ castleHp: 2500, castleMaxHp: 2500, castleAlive: true, towerHp: 1400, towerMaxHp: 1400, towerCount: 2, towerLevel: 1 });
  const [siegeSupplies, setSiegeSupplies] = useState(0);
  const siegeSuppliesRef = useRef(0);
  siegeSuppliesRef.current = siegeSupplies;
  const siegeSnapshotRef = useRef(siegeSnapshot);
  siegeSnapshotRef.current = siegeSnapshot;

  const [summaryData, setSummaryData] = useState<{
    outcome: 'victory' | 'claimed' | 'defeat';
    finalGold: number;
    finalGems: number;
    finalEssence: number;
    finalXp: number;
    milestoneGold: number;
    milestoneGems: number;
    dailyBonusGold: number;
    dailyBonusGems: number;
    newlyClaimedMilestones: number[];
    leveledUp: boolean;
    newLevel: number;
    isNewBestWave: boolean;
    isNewBestScore: boolean;
  } | null>(null);

  const currentWave: ArenaWaveConfig = useMemo(
    () => generateArenaWave(mode, waveNumber, mutators, dailyDateKey, teamRosterIds, kingOfHillRounds),
    [mode, waveNumber, mutators, dailyDateKey, teamRosterIds, kingOfHillRounds]
  );

  const nextWavePreview: ArenaWaveConfig | null = useMemo(() => {
    if (currentWave.totalWaves !== null && waveNumber >= currentWave.totalWaves) return null;
    return generateArenaWave(mode, waveNumber + 1, mutators, dailyDateKey, teamRosterIds, kingOfHillRounds);
  }, [mode, currentWave.totalWaves, waveNumber, mutators, dailyDateKey, teamRosterIds, kingOfHillRounds]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CombatEngine | null>(null);
  const stageRef = useRef<LiveArmyStage | null>(null);
  const recentRewardTypesRef = useRef<RewardCard['type'][]>([]);
  const rewardLockRef = useRef(false);
  const liveRewardCardsRef = useRef<RewardCard[] | null>(null);
  const liveRewardTimerRef = useRef(0);
  const liveRewardPendingRef = useRef(0);
  const liveRewardLockRef = useRef(false);
  const runPersistedRef = useRef(false);

  const shakeControls = useAnimationControls();
  const shakeControlsRef = useRef(shakeControls);
  shakeControlsRef.current = shakeControls;

  const pausedRef = useRef(paused);
  const speedRef = useRef(speed);
  const fightingRef = useRef(false);
  const phaseRef = useRef<ArenaPhase>(phase);
  const damageNumRef = useRef(progress.settings.showDamageNumbers);
  const cosmeticRef = useRef<CosmeticId>(progress.story.equippedCosmeticId);
  const unlockedRareCardsRef = useRef<RareCampaignCardId[]>(progress.story.unlockedRareCards);
  const eligibleOwnedRef = useRef<string[]>(progress.discoveredUnits);
  const masteryLevelsRef = useRef<Record<string, number>>(Object.fromEntries(Object.entries(progress.unitProgression ?? {}).map(([id, unit]) => [id, unit.masteryLevel ?? 1])));
  const playerArmyRef = useRef(playerArmy);
  const currentWaveRef = useRef(currentWave);
  const wavesClearedRef = useRef(wavesCleared);
  const bossesSlainRef = useRef(bossesSlain);
  const scoreRef = useRef(score);
  const bankedGoldRef = useRef(bankedGold);
  const bankedGemsRef = useRef(bankedGems);
  const bankedXpRef = useRef(bankedXp);
  const onPersistRef = useRef(onPersistRunResult);

  pausedRef.current = paused;
  speedRef.current = speed;
  phaseRef.current = phase;
  damageNumRef.current = progress.settings.showDamageNumbers;
  cosmeticRef.current = progress.story.equippedCosmeticId;
  unlockedRareCardsRef.current = progress.story.unlockedRareCards;
  eligibleOwnedRef.current = progress.discoveredUnits;
  masteryLevelsRef.current = Object.fromEntries(Object.entries(progress.unitProgression ?? {}).map(([id, unit]) => [id, unit.masteryLevel ?? 1]));
  playerArmyRef.current = playerArmy;
  currentWaveRef.current = currentWave;
  wavesClearedRef.current = wavesCleared;
  bossesSlainRef.current = bossesSlain;
  scoreRef.current = score;
  bankedGoldRef.current = bankedGold;
  bankedGemsRef.current = bankedGems;
  bankedXpRef.current = bankedXp;
  onPersistRef.current = onPersistRunResult;

  const stageInsetsRef = useRef<ArenaViewportInsets | undefined>(undefined);
  stageInsetsRef.current =
    phase === 'camp_reward' || phase === 'camp_animating'
      ? { top: 120, bottom: 72 }
      : undefined;

  const liveCombatInsetsRef = useRef<ArenaViewportInsets | undefined>(undefined);
  liveCombatInsetsRef.current =
    bossHud && bossHud.alive ? { top: 162, bottom: 64 } : undefined;

  const spendSiegeSupplies = (
    cost: number,
    action: () => number | boolean | undefined
  ) => {
    if (mode !== 'horde_mode' || siegeSuppliesRef.current < cost) return;
    const engine = engineRef.current;
    if (!engine) return;

    // Only charge supplies when the requested repair, rebuild, or upgrade succeeds.
    const result = action();
    if (result === false || result === 0 || result === undefined) return;

    siegeSuppliesRef.current -= cost;
    setSiegeSupplies(siegeSuppliesRef.current);
    const next = engine.getHordeSiegeSnapshot();
    siegeSnapshotRef.current = next;
    setSiegeSnapshot(next);
    sound.playDraftPick();
  };

  const repairCastle = () => spendSiegeSupplies(100, () => engineRef.current?.repairHordeSiegeCastle(500));
  const repairTowers = () => spendSiegeSupplies(75, () => engineRef.current?.repairHordeSiegeTowers(400));
  const upgradeTowers = () => spendSiegeSupplies(180, () => engineRef.current?.upgradeHordeSiegeTowers());

  const finalizeRun = (
    outcome: 'victory' | 'claimed' | 'defeat',
    overrides?: {
      wavesCleared: number;
      bossesSlain: number;
      score: number;
      bankedGold: number;
      bankedGems: number;
      bankedXp: number;
    }
  ) => {
    if (runPersistedRef.current) return;
    runPersistedRef.current = true;

    const finalWaves = overrides ? overrides.wavesCleared : wavesClearedRef.current;
    const finalBosses = overrides ? overrides.bossesSlain : bossesSlainRef.current;
    const finalScore = overrides ? overrides.score : scoreRef.current;
    const bGold = overrides ? overrides.bankedGold : bankedGoldRef.current;
    const bGems = overrides ? overrides.bankedGems : bankedGemsRef.current;
    const bXp = overrides ? overrides.bankedXp : bankedXpRef.current;

    const isDailyFirstClear = progress.arena.lastDailyCompletedDate !== dailyDateKey;
    const payout = calculateArenaPayout({
      mode,
      wavesCleared: finalWaves,
      bankedGold: bGold,
      bankedGems: bGems,
      bankedXp: bXp,
      claimedSafely: outcome === 'claimed',
      completedAllWaves: outcome === 'victory',
      claimedMilestonesAlready: progress.arena.claimedWaveMilestones,
      isDailyFirstClear,
      dailyDateKey,
    });

    const recorded = onPersistRef.current({
      mode,
      wavesCleared: finalWaves,
      bossesSlain: finalBosses,
      score: finalScore,
      goldEarned: payout.finalGold,
      gemsEarned: payout.finalGems,
      xpEarned: payout.finalXp,
      newlyClaimedMilestones: payout.newlyClaimedMilestones,
      dailyDateKey: mode === 'daily_challenge' ? dailyDateKey : null,
      playerArmy: playerArmyRef.current,
    });

    setSummaryData({
      outcome,
      finalGold: payout.finalGold,
      finalGems: payout.finalGems,
      finalEssence: recorded.essenceEarned,
      finalXp: payout.finalXp,
      milestoneGold: payout.milestoneGold,
      milestoneGems: payout.milestoneGems,
      dailyBonusGold: payout.dailyBonusGold,
      dailyBonusGems: payout.dailyBonusGems,
      newlyClaimedMilestones: payout.newlyClaimedMilestones,
      leveledUp: recorded.leveledUp,
      newLevel: recorded.next.level,
      isNewBestWave: recorded.isNewBestWave,
      isNewBestScore: recorded.isNewBestScore,
    });
    setPhase('run_summary');
  };

  // Start a fresh CombatEngine & 3-2-1-FIGHT! intro whenever entering a new Wave
  useEffect(() => {
    if (phase !== 'fighting') return;

    // Preload all player, enemy wave, and boss combat strips with exact team outline variants
    preloadSquadBattleSprites(
      playerArmyRef.current.squads.map((s) => s.characterId),
      'player'
    );
    preloadSquadBattleSprites(
      [
        ...currentWave.aiArmy.squads.map((s) => s.characterId),
        ...(currentWave.bossEntity ? [currentWave.bossEntity.characterId] : []),
        ...(currentWave.bossEntity?.summonUnitId ? [currentWave.bossEntity.summonUnitId] : []),
      ],
      'ai'
    );

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const triggerImpactShake = (px: number, dur: number) => {
      if (prefersReducedMotion) return;
      void shakeControlsRef.current.start({
        x: [0, -px, px * 0.85, -px * 0.5, 0],
        y: [0, px * 0.55, -px * 0.45, 0],
        transition: { duration: dur, ease: 'easeOut' },
      });
    };

    const handleImpactEvent = (kind: CombatImpactEventKind) => {
      if (kind === 'crit') {
        sound.playCrit();
      } else if (kind === 'boss_telegraph') {
        sound.playTelegraphWarn();
      } else if (kind === 'boss_slam') {
        triggerImpactShake(3.5, 0.16);
      } else if (kind === 'boss_phase') {
        sound.playBossPhase();
        triggerImpactShake(5.5, 0.24);
      } else if (kind === 'boss_enrage') {
        sound.playBossEnrage();
        triggerImpactShake(6.5, 0.28);
      } else if (kind === 'overtime') {
        sound.playTelegraphWarn();
      }
    };

    const battleArmy: ArmyState =
      nextWaveShieldBonus > 0
        ? {
            ...playerArmyRef.current,
            startShieldBonus: playerArmyRef.current.startShieldBonus + nextWaveShieldBonus,
          }
        : playerArmyRef.current;

    const engine = new CombatEngine(battleArmy, currentWave.aiArmy, {
      onHitSfx: (k) => sound.playCombat(k),
      onImpactEvent: handleImpactEvent,
      bossEntity: currentWave.bossEntity,
      bossModifier: currentWave.bossModifier,
      disableSynergies: true,
      deploymentEffectId: progress.shopCosmetics?.equipped?.deployment_effect,
      attackEffectId: progress.shopCosmetics?.equipped?.attack_effect,
      castleAppearanceId: progress.shopCosmetics?.equipped?.castle_appearance,
      mutators,
      playerInitialHpRatio: armyVitality,
      ...(mode === 'horde_mode' ? {
        hordeSiege: {
          castleHp: siegeSnapshotRef.current.castleHp,
          castleMaxHp: siegeSnapshotRef.current.castleMaxHp,
          towerHp: siegeSnapshotRef.current.towerCount > 0 ? siegeSnapshotRef.current.towerHp / siegeSnapshotRef.current.towerCount : 700,
          towerMaxHp: siegeSnapshotRef.current.towerMaxHp,
          towerLevel: siegeSnapshotRef.current.towerLevel,
          towerCount: siegeSnapshotRef.current.towerCount,
          routeCount: currentWaveRef.current.siegeRouteCount ?? 1,
        },
        onUnitDefeated: (unit) => {
          const resourceGain = unit.isBossUnit ? 45 : Math.max(3, Math.round((unit.evoLevel || 1) * 2.5));
          setSiegeSupplies((current) => {
            const next = current + resourceGain;
            siegeSuppliesRef.current = next;
            return next;
          });
        },
      } : {}),
    });

    engineRef.current = engine;
    stageRef.current = null;
    fightingRef.current = false;
    rewardLockRef.current = false;
    setLastWaveStats(null);
    setAliveCounts(engine.getLivingCounts());
    setMomentum(engine.getMomentumSnapshot());
    setBossHud(engine.getBossHudState());

    let cancelled = false;
    let fightStarted = false;

    const triggerShake = (strength: 'tick' | 'fight') => {
      if (strength === 'fight') {
        void shakeControlsRef.current.start({
          x: [0, -10, 9, -7, 5, -3, 0],
          y: [0, 6, -6, 4, -3, 1, 0],
          scale: [1, 1.02, 1.005, 1],
          transition: { duration: 0.34, ease: 'easeOut' },
        });
      } else {
        void shakeControlsRef.current.start({
          x: [0, -4, 3, -2, 0],
          y: [0, 2, -2, 1, 0],
          scale: [1, 1.006, 1],
          transition: { duration: 0.18, ease: 'easeOut' },
        });
      }
    };

    setCountdown('3');
    triggerShake('tick');
    sound.playCountdown(false, 3);

    const t1 = window.setTimeout(() => {
      if (cancelled) return;
      setCountdown('2');
      triggerShake('tick');
      sound.playCountdown(false, 2);
    }, 620);
    const t2 = window.setTimeout(() => {
      if (cancelled) return;
      setCountdown('1');
      triggerShake('tick');
      sound.playCountdown(false, 1);
    }, 1240);
    const t3 = window.setTimeout(() => {
      if (cancelled || fightStarted) return;
      fightStarted = true;
      setCountdown('FIGHT!');
      triggerShake('fight');
      fightingRef.current = true;
      sound.playCountdown(true);
    }, 1860);
    const t4 = window.setTimeout(() => {
      if (cancelled) return;
      setCountdown(null);
    }, 2480);

    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [waveNumber, phase, currentWave, mutators]);

  // Main 60fps Simulation & Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTime = performance.now();
    let visualTime = 0;
    let hudSyncAccum = 0;
    let waveFinishedHandled = false;

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      const isMobile = window.innerWidth < 768;
      const rawDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.45 : 2);
      const maxPixels = isMobile ? 1_050_000 : 2_000_000;
      const dpr = Math.min(rawDpr, Math.sqrt(maxPixels / Math.max(1, w * h)));
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && canvas.parentElement
        ? new ResizeObserver(handleResize)
        : null;
    if (resizeObserver && canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const resolveArenaBiome = (): ArenaBiomeTheme => {
      const equippedTheme = progress.shopCosmetics?.equipped?.battlefield_theme;
      if (equippedTheme === 'theme_forest') return 'forest_realm';
      if (equippedTheme === 'theme_volcanic') return 'volcano_realm';
      if (equippedTheme === 'theme_astral' || equippedTheme === 'theme_moonlit') return 'arcane_realm';
      if (equippedTheme === 'theme_frost') return 'frozen_realm';
      if (equippedTheme === 'theme_sunmeadow') return 'kingdoms_realm';
      const wave = currentWaveRef.current;
      const arch = wave.bossEntity?.archetype;
      // Boss arenas stay tied to their Realm. Endless waves rotate through all eight
      // campaign environments so the battlefield changes as the run progresses.
      if (arch === 'forest_guardian') return 'forest_realm';
      if (arch === 'swamp_matriarch') return 'swamp_realm';
      if (arch === 'desert_colossus') return 'desert_realm';
      if (arch === 'volcanic_demon') return 'volcano_realm';
      if (arch === 'ice_dragon') return 'frozen_realm';
      if (arch === 'arcane_construct') return 'arcane_realm';
      if (arch === 'void_sovereign') return 'citadel_realm';
      if (mode === 'endless_survival' || mode === 'mutator_clash' || mode === 'horde_mode') {
        const rotatingRealms: ArenaBiomeTheme[] = [
          'kingdoms_realm',
          'forest_realm',
          'swamp_realm',
          'desert_realm',
          'volcano_realm',
          'frozen_realm',
          'arcane_realm',
          'citadel_realm',
        ];
        return rotatingRealms[(Math.max(1, wave.waveNumber) - 1) % rotatingRealms.length];
      }
      const modeBiomes: Partial<Record<ArenaModeId, ArenaBiomeTheme>> = {
        boss_rush: 'kingdoms_realm',
        elite_gauntlet: 'citadel_realm',
        daily_challenge: 'forest_realm',
        mutator_clash: 'arcane_realm',
        horde_mode: 'desert_realm',
        king_of_hill: 'kingdoms_realm',
        relic_hunt: 'desert_realm',
        rift_defence: 'swamp_realm',
        mirror_match: 'frozen_realm',
      };
      return modeBiomes[mode] ?? 'kingdoms_realm';
    };

    const tick = (now: number) => {
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const biomeTheme = resolveArenaBiome();

      const stage = stageRef.current;
      if (stage && phaseRef.current !== 'fighting') {
        visualTime += rawDt;
        stepLiveArmyStage(stage, rawDt);
        renderBattleCanvas(
          ctx,
          w,
          h,
          visualTime,
          stage.units,
          [],
          stage.effects,
          stage.floatingTexts,
          true,
          cosmeticRef.current,
          stageInsetsRef.current,
          { biomeTheme: resolveArenaBiome(), isLiveCombat: false, arenaMode: mode, siegeRouteCount: currentWaveRef.current.siegeRouteCount, decorativeFeatureId: progress.shopCosmetics?.equipped?.decorative_feature }
        );
        raf = requestAnimationFrame(tick);
        return;
      }

      const engine = engineRef.current;
      if (engine && phaseRef.current === 'fighting') {
        if (!pausedRef.current && !waveFinishedHandled) {
          visualTime += rawDt;
          if (fightingRef.current && !engine.finished) {
            const steps = speedRef.current;
            for (let i = 0; i < steps; i++) {
              engine.step(rawDt);
            }
            if (mode === 'endless_survival') {
              liveRewardTimerRef.current += rawDt;
              while (liveRewardTimerRef.current >= 15) {
                liveRewardTimerRef.current -= 15;
                liveRewardPendingRef.current += 1;
              }
              if (liveRewardPendingRef.current > 0 && !liveRewardCardsRef.current) {
                const army = playerArmyRef.current;
                const maxSquads = mutators.includes('compact_squad') ? 4 : 6;
                const offer = generateRewardOffer(
                  army,
                  waveNumber,
                  liveRewardStepRef.current + 1,
                  new Set(),
                  {
                    unlockedRareCards: unlockedRareCardsRef.current,
                    eligibleOwnedUnitIds: eligibleOwnedRef.current,
                    masteryLevels: masteryLevelsRef.current,
                    recentRewardTypes: recentRewardTypesRef.current,
                    allowReserveRecruit: false,
                    allowRecovery: false,
                    maxActiveSquads: maxSquads,
                  }
                );
                liveRewardPendingRef.current = Math.max(0, liveRewardPendingRef.current - 1);
                if (offer.length > 0) {
                  recentRewardTypesRef.current = offer.map((card) => card.type);
                  liveRewardCardsRef.current = offer;
                  setLiveRewardCards(offer);
                }
              }
            }
          }
        }

        hudSyncAccum += rawDt;
        if (hudSyncAccum >= 0.14) {
          hudSyncAccum = 0;
          const nextCounts = engine.getLivingCounts();
          setAliveCounts((prev) =>
            prev.player === nextCounts.player && prev.ai === nextCounts.ai ? prev : nextCounts
          );
          const nextMom = engine.getMomentumSnapshot();
          setMomentum((prev) =>
            prev.elapsedSec === nextMom.elapsedSec &&
            prev.overtime === nextMom.overtime &&
            prev.playerHpPct === nextMom.playerHpPct &&
            prev.aiHpPct === nextMom.aiHpPct
              ? prev
              : nextMom
          );
          if (mode === 'horde_mode') {
            const nextSiege = engine.getHordeSiegeSnapshot();
            siegeSnapshotRef.current = nextSiege;
            setSiegeSnapshot((prev) =>
              prev.castleHp === nextSiege.castleHp && prev.towerHp === nextSiege.towerHp &&
              prev.towerCount === nextSiege.towerCount && prev.towerLevel === nextSiege.towerLevel
                ? prev : nextSiege
            );
          }
          const nextBoss = engine.getBossHudState();
          setBossHud((prev) => {
            if (!prev && !nextBoss) return prev;
            if (
              prev &&
              nextBoss &&
              prev.hp === nextBoss.hp &&
              prev.shield === nextBoss.shield &&
              prev.phase === nextBoss.phase &&
              prev.alive === nextBoss.alive &&
              prev.enraged === nextBoss.enraged &&
              prev.phaseName === nextBoss.phaseName &&
              prev.phaseDescription === nextBoss.phaseDescription &&
              prev.incomingTelegraphLabel === nextBoss.incomingTelegraphLabel
            ) {
              return prev;
            }
            return nextBoss;
          });
        }

        if (engine.finished && !waveFinishedHandled) {
          waveFinishedHandled = true;
          const stats = engine.getStats();
          setAliveCounts(engine.getLivingCounts());
          setMomentum(engine.getMomentumSnapshot());
          setBossHud(engine.getBossHudState());
          setLastWaveStats(stats);

          const wave = currentWaveRef.current;
          onUnitBattleExp?.(stats, stats.winner === 'player', wave.waveNumber);

          if (stats.winner === 'player') {
            sound.playVictory();
            const nextCleared = wavesClearedRef.current + 1;
            const nextBosses = bossesSlainRef.current + (wave.isBossWave ? 1 : 0);
            const vitalityBonusScore = Math.round((stats.playerHpRemainingRatio ?? 0.5) * 180);
            const nextScore = scoreRef.current + wave.scoreValue + vitalityBonusScore;
            if (mode === 'endless_survival' || mode === 'elite_gauntlet') {
              const survivingArmy = engine.getSurvivingPlayerArmy(playerArmyRef.current);
              playerArmyRef.current = survivingArmy;
              setPlayerArmy(survivingArmy);
            }
            const nextGold = bankedGoldRef.current + wave.rewardGold;
            const nextGems = bankedGemsRef.current + wave.rewardGems;
            const nextXp = bankedXpRef.current + wave.rewardXp;

            setWavesCleared(nextCleared);
            setBossesSlain(nextBosses);
            setScore(nextScore);
            setBankedGold(nextGold);
            setBankedGems(nextGems);
            setBankedXp(nextXp);
            setNextWaveShieldBonus(0);

            // Carry over army vitality cleanly (minimum 38% so battered armies can always recover at Camp)
            const survivorRatio = stats.playerHpRemainingRatio ?? 0.55;
            const carriedVitality = Math.max(0.38, Math.min(1, survivorRatio * 0.72 + 0.28));
            setArmyVitality(carriedVitality);

            // Check if finite mode (Boss Rush / Elite Gauntlet / Daily Challenge) is completely cleared!
            if (wave.totalWaves !== null && nextCleared >= wave.totalWaves) {
              finalizeRun('victory', {
                wavesCleared: nextCleared,
                bossesSlain: nextBosses,
                score: nextScore,
                bankedGold: nextGold,
                bankedGems: nextGems,
                bankedXp: nextXp,
              });
            } else if (mode === 'endless_survival') {
              // Endless Survival continues without a camp; its rewards are selected live during combat.
              setRewardCards(null);
              setCampActionTaken(null);
              stageRef.current = null;
              rewardLockRef.current = false;
              setWaveNumber(wave.waveNumber + 1);
              setPhase('fighting');
            } else if (mode === 'king_of_hill') {
              // King of the Hill restores the selected champion fully between duels.
              // No reward cards, army upgrades, or extra difficulty scaling are applied.
              setArmyVitality(1);
              setRewardCards(null);
              setCampActionTaken(null);
              stageRef.current = null;
              rewardLockRef.current = false;
              setWaveNumber(wave.waveNumber + 1);
              setPhase('fighting');
            } else {
              // Enter Between-Wave Tactical Camp with 1-of-3 rebalanced Reward Offer!
              const currentArmy = playerArmyRef.current;
              const previewNext = generateArenaWave(mode, wave.waveNumber + 1, mutators, dailyDateKey, teamRosterIds, kingOfHillRounds);
              stageRef.current = createLiveDraftStage(previewNext.aiArmy, currentArmy);

              const used = new Set<string>();
              const maxSquads = mutators.includes('compact_squad') ? 4 : 6;
              const offer = generateRewardOffer(currentArmy, wave.waveNumber + 1, 0, used, {
                unlockedRareCards: unlockedRareCardsRef.current,
                eligibleOwnedUnitIds: eligibleOwnedRef.current,
                masteryLevels: masteryLevelsRef.current,
                recentRewardTypes: recentRewardTypesRef.current,
                allowReserveRecruit: false,
                allowRecovery: carriedVitality < 0.92,
                maxActiveSquads: maxSquads,
              });
              recentRewardTypesRef.current = offer.map((c) => c.type);
              setCampActionTaken(null);
              rewardLockRef.current = false;
              if (offer.length > 0) {
                setRewardCards(offer);
                setPhase('camp_reward');
              } else {
                // A fully upgraded army can exhaust every legal card. Keep the
                // between-wave camp accessible instead of displaying an empty tray.
                setRewardCards(null);
                setPhase('camp_decision');
              }
            }
          } else {
            sound.playDefeat();
            finalizeRun('defeat');
          }
        }

        renderBattleCanvas(
          ctx,
          w,
          h,
          visualTime,
          engine.units,
          engine.projectiles,
          engine.effects,
          engine.floatingTexts,
          damageNumRef.current,
          cosmeticRef.current,
          liveCombatInsetsRef.current,
          { biomeTheme, isLiveCombat: true, arenaMode: mode, siegeRouteCount: currentWaveRef.current.siegeRouteCount, decorativeFeatureId: progress.shopCosmetics?.equipped?.decorative_feature }
        );
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [waveNumber, phase, mode, currentWave.totalWaves, mutators, dailyDateKey, kingOfHillRounds, progress.shopCosmetics?.equipped?.battlefield_theme]);

  // Desktop keyboard shortcuts during live Arena wave combat (Space = Pause, 1/2/3 = Speed, M = Mute)
  useEffect(() => {
    if (phase !== 'fighting') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        sound.playClick();
        setPaused((p) => !p);
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        sound.playClick();
        setSpeed(Number(e.key) as 1 | 2 | 3);
      } else if (e.key === 'm' || e.key === 'M') {
        onToggleSound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, onToggleSound]);

  const handleSelectCampReward = (card: RewardCard, targetCharacterId?: string) => {
    if (rewardLockRef.current || phase !== 'camp_reward') return;
    const stage = stageRef.current;
    if (!stage) return;

    rewardLockRef.current = true;
    const resolvedTargetId = targetCharacterId ?? card.characterId;
    const resolvedCard: RewardCard =
      resolvedTargetId && resolvedTargetId !== card.characterId
        ? {
            ...card,
            characterId: resolvedTargetId,
            affectedName: CHARACTER_MAP[resolvedTargetId]?.name ?? card.affectedName,
          }
        : card;
    const updatedArmy = applyRewardToArmy(playerArmy, card, targetCharacterId);
    setPlayerArmy(updatedArmy);
    playerArmyRef.current = updatedArmy;

    setPhase('camp_animating');
    queueLiveRewardAnimation(stage, updatedArmy, resolvedCard, {
      onProgress: (info) => setGrowthInfo(info),
      onUnitPop: (idx) => sound.playUnitPop(idx),
      onEvolve: (idx) => sound.playEvolve(idx),
      onComplete: () => {
        setGrowthInfo(null);
        setRewardCards(null);
        rewardLockRef.current = false;
        setPhase('camp_decision');
      },
    });
  };

  const handleSelectLiveReward = (card: RewardCard, targetCharacterId?: string) => {
    if (liveRewardLockRef.current || !liveRewardCardsRef.current) return;
    const engine = engineRef.current;
    if (!engine) return;
    liveRewardLockRef.current = true;
    const updatedArmy = applyRewardToArmy(playerArmyRef.current, card, targetCharacterId);
    playerArmyRef.current = updatedArmy;
    setPlayerArmy(updatedArmy);
    engine.applyLivePlayerArmyUpdate(updatedArmy);
    liveRewardCardsRef.current = null;
    setLiveRewardCards(null);
    liveRewardStepRef.current += 1;
    liveRewardLockRef.current = false;
  };

  const handleGauntletUnitSwap = (replaceCharacterId: string) => {
    if (mode !== 'elite_gauntlet' || gauntletSwapUsed || !nextWavePreview) return;
    const currentArmy = playerArmyRef.current;
    const currentIds = currentArmy.squads.map((squad) => squad.characterId);
    const replacementPool = CHARACTERS.filter(
      (character) => !currentIds.includes(character.id)
    );
    if (replacementPool.length === 0) return;

    const replacement = replacementPool[Math.floor(Math.random() * replacementPool.length)];
    const replacementArmy = addDraftedCharacter(
      createEmptyArmy('player', currentArmy.name, []),
      replacement.id,
      progress.story.unlockedAbilities
    );
    const baseSquad = replacementArmy.squads[0];
    if (!baseSquad) return;

    const selectedMasteries =
      progress.unitProgression?.[replacement.id]?.selectedMasteries ?? [];
    const replacementSquad = {
      ...baseSquad,
      abilityUnlocked: progress.story.unlockedAbilities.includes(replacement.id),
      abilityRank: 1,
      cardLevel: Math.max(1, Math.min(5, progress.unitProgression?.[replacement.id]?.level ?? 1)),
      masteryIds: [...selectedMasteries],
      statUpgrades: progress.unitProgression?.[replacement.id]?.statUpgrades ?? { health: 0, attack: 0, defence: 0 },
    };
    const squads = currentArmy.squads.map((squad) =>
      squad.characterId === replaceCharacterId ? replacementSquad : squad
    );
    if (!squads.some((squad) => squad.characterId === replacement.id)) return;

    const updatedArmy: ArmyState = {
      ...currentArmy,
      squads,
      rosterIds: squads.map((squad) => squad.characterId),
    };
    playerArmyRef.current = updatedArmy;
    setPlayerArmy(updatedArmy);
    stageRef.current = createLiveDraftStage(nextWavePreview.aiArmy, updatedArmy);
    setGauntletSwapUsed(true);
    sound.playDraftPick();
  };

  const handleCampAction = (action: CampActionId) => {
    if (campActionTaken) return;
    sound.playDraftPick();
    setCampActionTaken(action);

    if (action === 'mend') {
      setArmyVitality((v) => Math.min(1, v + 0.3));
    } else if (action === 'fortify') {
      setNextWaveShieldBonus((s) => s + 110);
    } else if (action === 'rally') {
      setPlayerArmy((prev) => {
        const next = { ...prev, globalDmgBonusPct: prev.globalDmgBonusPct + 8 };
        playerArmyRef.current = next;
        return next;
      });
    }
  };

  const handleAdvanceToNextWave = () => {
    sound.playDraftPick();
    setCampActionTaken(null);
    setWaveNumber((w) => w + 1);
    setPhase('fighting');
  };

  const playerLeadId = playerArmy.squads[0]?.characterId ?? 'stoneguard';
  const enemyLeadId =
    currentWave.bossEntity?.characterId ?? currentWave.aiArmy.squads[0]?.characterId ?? 'dread_reaver';
  const vitalityPct = Math.round(armyVitality * 100);
  const nextMilestone = ARENA_WAVE_MILESTONES.find((m) => m.wave > wavesCleared);

  return (
    <div className="arkana-battle-screen relative h-dvh w-full overflow-hidden bg-sky-400">
      {/* Live Arena Canvas */}
      <motion.div animate={shakeControls} className="h-full w-full">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </motion.div>

      {/* Top Arena Battle HUD */}
      {phase !== 'run_summary' && (
        <div className="absolute top-1.5 left-1.5 right-1.5 z-50 max-w-3xl mx-auto pointer-events-none flex flex-col items-center">
          {/* Mode & Wave Ribbon */}
          <div
            className={`mb-[-6px] z-20 px-3.5 py-0.5 rounded-xl border-2 border-slate-900 shadow-[0_2px_0_#0f172a] flex items-center gap-1.5 ${
              currentWave.isBossWave
                ? 'bg-gradient-to-b from-rose-500 via-red-600 to-amber-600'
                : currentWave.isElite
                  ? 'bg-gradient-to-b from-purple-500 via-indigo-600 to-violet-700'
                  : 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600'
            }`}
          >
            {currentWave.isBossWave && <Skull className="w-3.5 h-3.5 text-amber-200 shrink-0" />}
            <span className="font-display font-bold text-[11px] sm:text-xs tracking-wider text-white text-stroke-sm">
              {modeMeta.title.toUpperCase()} ·{' '}
              {currentWave.isBossWave
                ? `BOSS WAVE ${waveNumber}`
                : currentWave.totalWaves
                  ? `WAVE ${waveNumber}/${currentWave.totalWaves}`
                  : `WAVE ${waveNumber}`}
            </span>
          </div>

          {/* Always-visible battle speed control */}
          <div className="w-full flex justify-end items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSpeed((s) => (s === 1 ? 2 : s === 2 ? 3 : 1));
              }}
              aria-label={`Battle speed ${speed}x`}
              className={`h-10 px-3 rounded-xl border-2 border-slate-950 font-display font-black text-sm flex items-center gap-1 shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5 ${
                speed === 3
                  ? 'bg-gradient-to-b from-fuchsia-400 via-purple-600 to-indigo-700 text-white ring-2 ring-amber-300'
                  : speed === 2
                    ? 'bg-gradient-to-b from-sky-300 via-blue-500 to-blue-600 text-white ring-2 ring-amber-300'
                    : 'bg-gradient-to-b from-sky-400 to-blue-600 text-white'
              }`}
            >
              <span className="font-num">{speed}×</span>
              <FastForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative w-full grid grid-cols-2 items-stretch rounded-2xl border-[2.5px] border-amber-300 shadow-[0_5px_0_rgba(15,23,42,0.55)] overflow-hidden">
            {/* Player Half */}
            <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 px-2 py-1.5 flex items-center gap-2 min-w-0 pr-5">
              <div className="h-9 w-9 rounded-xl bg-slate-900/50 border-2 border-amber-300 flex items-center justify-center overflow-hidden shrink-0">
                <UnitPortrait characterId={playerLeadId} evoLevel={2} size={38} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold text-xs sm:text-sm truncate text-white text-stroke-sm leading-tight">
                  {playerArmy.name}
                </div>
                <div className="flex items-center gap-1.5 font-num text-[10px] font-extrabold text-sky-100">
                  <span>
                    {phase === 'fighting'
                      ? `${aliveCounts.player} alive`
                      : `${getTotalUnitCount(playerArmy)} units`}
                  </span>
                  <span className="text-emerald-200 inline-flex items-center gap-0.5">
                    <Heart className="w-3 h-3 fill-emerald-300 text-emerald-950" />
                    {vitalityPct}%
                  </span>
                </div>
              </div>
            </div>

            {/* Enemy Wave Half */}
            <div className="bg-gradient-to-l from-rose-700 via-red-600 to-rose-600 px-2 py-1.5 flex items-center gap-2 min-w-0 flex-row-reverse text-right pl-5">
              <div className="h-9 w-9 rounded-xl bg-slate-900/50 border-2 border-amber-300 flex items-center justify-center overflow-hidden shrink-0">
                <UnitPortrait characterId={enemyLeadId} evoLevel={3} size={38} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold text-xs sm:text-sm truncate text-white text-stroke-sm leading-tight">
                  {currentWave.aiArmy.name}
                </div>
                <div className="font-num text-[10px] font-extrabold text-rose-100">
                  {phase === 'fighting'
                    ? `${aliveCounts.ai} alive`
                    : `${getTotalUnitCount(currentWave.aiArmy)} units`}
                </div>
              </div>
            </div>

            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-xl bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 border-2 border-amber-300 shadow-lg flex items-center justify-center">
              <span className="font-display font-bold text-amber-300 text-xs text-stroke-sm">VS</span>
            </div>
          </div>

          {/* Score, Banked Loot, Live Momentum Tug-of-War & Mutator Strip */}
          <div className="w-full flex flex-wrap items-center justify-between gap-1.5 px-2 mt-1">
            <div className="flex items-center gap-2 bg-slate-950/65 px-2.5 py-0.5 rounded-full border border-amber-300/45 text-[10.5px] font-num font-extrabold text-white">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Trophy className="w-3 h-3" /> {score.toLocaleString()}
              </span>
              <span className="text-slate-400">·</span>
              <span className="inline-flex items-center gap-0.5 text-yellow-300">
                <Coins className="w-3 h-3" /> {bankedGold}
              </span>
              <span className="inline-flex items-center gap-0.5 text-cyan-300">
                <Gem className="w-3 h-3" /> {bankedGems}
              </span>
            </div>

            {phase === 'fighting' && (
              <div className="flex-1 min-w-[110px] max-w-[190px] flex flex-col items-center gap-0.5">
                <div className="w-full h-2 rounded-full bg-slate-950/75 border border-slate-700/90 overflow-hidden flex shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-[width] duration-150"
                    style={{
                      width: `${
                        momentum.playerHpPct + momentum.aiHpPct > 0
                          ? (momentum.playerHpPct / (momentum.playerHpPct + momentum.aiHpPct)) * 100
                          : 50
                      }%`,
                    }}
                  />
                  <div className="h-full flex-1 bg-gradient-to-r from-rose-500 to-red-600" />
                </div>
                <div className="flex items-center gap-1.5 text-[9.5px] font-num font-bold text-white text-stroke-sm leading-none">
                  <span>
                    {Math.floor(momentum.elapsedSec / 60)}:
                    {String(momentum.elapsedSec % 60).padStart(2, '0')}
                  </span>
                  {momentum.overtime && (
                    <span className="px-1.5 py-0.5 rounded bg-orange-600 border border-amber-300 text-[8.5px] font-display uppercase text-amber-100 animate-pulse">
                      OVERTIME
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center gap-1 flex-wrap justify-end">
              {rewardMult > 1 && (
                <span className="px-2 py-0.5 rounded-full bg-fuchsia-700/90 border border-amber-300/80 text-[10px] font-num font-black text-amber-200">
                  {rewardMult.toFixed(2)}× LOOT
                </span>
              )}
              {mutators.slice(0, 2).map((mId) => (
                <span
                  key={mId}
                  className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-slate-950/75 border border-purple-400/60 text-[10px] font-bold text-purple-200"
                >
                  <Zap className="w-2.5 h-2.5 text-amber-300" />
                  {ARENA_MUTATOR_MAP[mId]?.name}
                </span>
              ))}
            </div>
          </div>

          {mode === 'horde_mode' && phase === 'fighting' && (
            <div className="mt-1.5 w-full max-w-xl rounded-2xl border-2 border-amber-300/80 bg-slate-950/90 px-2.5 py-2 shadow-[0_4px_14px_rgba(15,23,42,0.65)]">
              <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wide">
                <span className="inline-flex items-center gap-1 text-amber-200"><Home className="w-3.5 h-3.5" /> Castle Keep</span>
                <span className={siegeSnapshot.castleHp / Math.max(1, siegeSnapshot.castleMaxHp) < 0.35 ? 'text-rose-300' : 'text-emerald-300'}>
                  {Math.ceil(siegeSnapshot.castleHp).toLocaleString()} / {siegeSnapshot.castleMaxHp.toLocaleString()} HP
                </span>
                <span className="text-sky-200">Towers {siegeSnapshot.towerCount}/2 · Lv.{siegeSnapshot.towerLevel}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-600">
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${Math.max(0, siegeSnapshot.castleHp / Math.max(1, siegeSnapshot.castleMaxHp) * 100)}%` }} />
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                <button type="button" disabled={siegeSupplies < 100 || !siegeSnapshot.castleAlive || siegeSnapshot.castleHp >= siegeSnapshot.castleMaxHp} onClick={repairCastle} className="rounded-lg bg-emerald-700 disabled:opacity-40 border border-emerald-300/70 px-1.5 py-1 text-[9px] font-black text-white">Repair Keep · 100 Supplies</button>
                <button type="button" disabled={siegeSupplies < 75 || (siegeSnapshot.towerCount === 2 && siegeSnapshot.towerHp >= siegeSnapshot.towerMaxHp)} onClick={repairTowers} className="rounded-lg bg-sky-700 disabled:opacity-40 border border-sky-300/70 px-1.5 py-1 text-[9px] font-black text-white">Repair / Rebuild · 75 Supplies</button>
                <button type="button" disabled={siegeSupplies < 180 || siegeSnapshot.towerCount === 0 || siegeSnapshot.towerLevel >= 5} onClick={upgradeTowers} className="rounded-lg bg-amber-700 disabled:opacity-40 border border-amber-300/70 px-1.5 py-1 text-[9px] font-black text-white">Upgrade Towers · 180 Supplies</button>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[9px] font-bold text-amber-100/80"><span>Kill supplies: <strong className="text-amber-300">{siegeSupplies}</strong> · Used only for defences</span><span>Routes: {currentWave.siegeRouteCount ?? 1}</span></div>
            </div>
          )}

          {/* LIVE BOSS HEALTH, PHASE, ENRAGE & TELEGRAPH BAR */}
          {phase === 'fighting' && bossHud && bossHud.alive && (
            <div
              className={`mt-1.5 w-full max-w-md bg-slate-950/92 border-2 rounded-2xl px-2.5 py-1.5 shadow-[0_4px_14px_rgba(15,23,42,0.65)] ${
                bossHud.enraged
                  ? 'border-rose-500 ring-2 ring-rose-500/45'
                  : 'border-amber-400/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[10px] sm:text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 text-amber-300 truncate">
                  <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="font-display truncate">{bossHud.name}</span>
                  {bossHud.enraged && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-md bg-rose-600 text-[9px] font-black uppercase text-white animate-pulse">
                      ENRAGED
                    </span>
                  )}
                </span>
                <span className="text-rose-200 uppercase tracking-wide shrink-0">
                  Phase {bossHud.phase}/{bossHud.maxPhases} · {bossHud.phaseName}
                </span>
              </div>
              {bossHud.phaseDescription && (
                <p className="mt-1 text-[9px] sm:text-[10px] leading-snug text-slate-300/90 line-clamp-2">
                  {bossHud.phaseDescription}
                </p>
              )}
              <div className="relative mt-1 h-3 w-full rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    bossHud.enraged
                      ? 'bg-gradient-to-r from-red-700 via-rose-500 to-amber-400'
                      : bossHud.phase === 3
                        ? 'bg-gradient-to-r from-fuchsia-500 via-pink-500 to-rose-500'
                        : bossHud.phase === 2
                          ? 'bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500'
                          : 'bg-gradient-to-r from-rose-600 via-red-500 to-amber-500'
                  }`}
                  style={{
                    width: `${Math.max(2, Math.min(100, (bossHud.hp / Math.max(1, bossHud.maxHp)) * 100))}%`,
                  }}
                />
                <div className="absolute top-0 bottom-0 left-[65%] w-[2px] bg-amber-200/90" />
                {bossHud.maxPhases >= 3 && (
                  <div className="absolute top-0 bottom-0 left-[30%] w-[2px] bg-amber-200/90" />
                )}
                <div className="absolute top-0 bottom-0 left-[20%] w-[2px] bg-rose-400/90" />
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-2 text-[9.5px] font-num font-bold text-slate-300">
                <span>
                  HP {bossHud.hp.toLocaleString()} / {bossHud.maxHp.toLocaleString()}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {bossHud.incomingTelegraphLabel && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-300/80 text-amber-200 font-display uppercase tracking-wide text-[9px] animate-pulse">
                      ! {bossHud.incomingTelegraphLabel}
                    </span>
                  )}
                  {bossHud.shield > 0 && (
                    <span className="text-sky-300">Shield +{bossHud.shield}</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3-2-1-FIGHT! Intro */}
      {phase === 'fighting' && <BattleCountdownOverlay phase={countdown} />}

      {/* Live Growth Animation Banner */}
      <AnimatePresence>
        {phase === 'camp_animating' && growthInfo && (
          <motion.div
            key="arena-growth-banner"
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14 }}
            className="absolute top-[120px] left-2 right-2 z-40 pointer-events-none flex justify-center"
          >
            <div className="bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 border-[2.5px] border-[#181026] rounded-2xl px-5 py-2 shadow-xl text-center max-w-md w-full">
              <div className="font-display font-black text-base sm:text-lg text-white text-stroke-cartoon">
                {growthInfo.headline}
              </div>
              <div className="text-xs font-extrabold text-white/95">{growthInfo.subline}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Fighting Control Bar */}
      {phase === 'fighting' && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 max-w-3xl mx-auto flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onToggleSound();
              }}
              aria-label={progress.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="h-11 w-11 rounded-2xl bg-gradient-to-b from-sky-200 to-sky-400 border-2 border-slate-900 text-slate-950 flex items-center justify-center shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5"
            >
              {progress.settings.soundEnabled ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPaused(true);
              }}
              className="h-11 px-3 rounded-2xl bg-slate-900/90 hover:bg-slate-900 border-2 border-amber-300/70 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>

          {/* Center Wave Banner */}
          <div className="flex-1 max-w-[260px] bg-gradient-to-b from-amber-800 via-amber-900 to-amber-950 border-2 border-amber-300 rounded-2xl px-3 py-1.5 shadow-[0_4px_0_#451a03] text-center">
            <div className="font-display font-bold text-xs text-amber-100 truncate">
              {currentWave.title}
            </div>
            <div className="text-[10px] font-bold text-amber-300/90 truncate">
              {currentWave.subtitle}
            </div>
          </div>

          {/* Pause remains in the lower battle controls */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPaused((p) => !p);
              }}
              aria-label={paused ? 'Resume' : 'Pause'}
              className="h-11 w-11 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 border-2 border-slate-900 text-slate-950 flex items-center justify-center shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5"
            >
              {paused ? <Play className="w-5 h-5 fill-slate-950" /> : <Pause className="w-5 h-5" />}
            </button>
          </div>
        </div>
      )}
      {/* Paused Overlay */}
      {paused && phase === 'fighting' && (
        <div className="absolute inset-0 z-40 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl game-card-frame p-6 max-w-xs w-full text-center space-y-3">
            <h2 className="font-display font-bold text-2xl text-slate-900">Arena Paused</h2>
            <p className="text-xs font-bold text-slate-500">
              {wavesCleared > 0
                ? `You have cleared ${wavesCleared} ${wavesCleared === 1 ? 'wave' : 'waves'} (${bankedGold} Gold banked).`
                : 'Your squad is mid-battle!'}
            </p>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPaused(false);
              }}
              className="btn-game-gold w-full py-3 rounded-2xl font-display font-bold text-lg text-slate-950 cursor-pointer"
            >
              Resume Wave {waveNumber}
            </button>
            {wavesCleared > 0 && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setPaused(false);
                  finalizeRun('claimed');
                }}
                className="btn-game-emerald w-full py-2.5 rounded-xl font-display font-bold text-sm text-white cursor-pointer"
              >
                Retreat & Claim Banked Loot
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onBackToArenaHub();
              }}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-700 cursor-pointer"
            >
              Exit to Arena Hub
            </button>
          </div>
        </div>
      )}

      {/* ENDLESS SURVIVAL LIVE REWARD — combat continues behind the selectable cards. */}
      <AnimatePresence>
        {mode === 'endless_survival' && phase === 'fighting' && liveRewardCards && (
          <RewardScreen
            round={waveNumber}
            rewardStep={1}
            totalSteps={1}
            phaseLabel="ENDLESS SURVIVAL · 15-SECOND REWARD"
            cards={liveRewardCards}
            playerArmy={playerArmy}
            aiName={currentWave.aiArmy.name}
            locked={liveRewardLockRef.current}
            topSafeOffset={118}
            onSelectReward={handleSelectLiveReward}
          />
        )}
      </AnimatePresence>

      {/* BETWEEN-WAVE STEP 1: PICK 1-OF-3 REBALANCED REWARD CARD */}
      <AnimatePresence>
        {phase === 'camp_reward' && rewardCards && (
          <RewardScreen
            round={waveNumber}
            rewardStep={1}
            totalSteps={1}
            battleStats={lastWaveStats}
            phaseLabel={`WAVE ${waveNumber} CLEARED · CHOOSE CAMP UPGRADE`}
            cards={rewardCards}
            playerArmy={playerArmy}
            aiName={currentWave.aiArmy.name}
            locked={rewardLockRef.current}
            topSafeOffset={118}
            onSelectReward={handleSelectCampReward}
          />
        )}
      </AnimatePresence>

      {/* BETWEEN-WAVE STEP 2: TACTICAL CAMP & PUSH-YOUR-LUCK DECISION */}
      {phase === 'camp_decision' && nextWavePreview && (
        <div className="fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-[26px] border-[4px] border-[#181026] shadow-[0_10px_0_#181026,0_20px_48px_rgba(0,0,0,0.65)] max-w-lg w-full max-h-[92dvh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="shrink-0 bg-gradient-to-b from-[#34d399] via-[#10b981] to-[#059669] border-b-[3px] border-[#181026] px-5 py-3.5 text-center text-white">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#181026]/40 text-amber-200 font-display font-bold text-xs mb-1">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>TACTICAL CAMP · WAVE {waveNumber} CLEARED!</span>
              </div>
              <h2 className="font-display font-black text-2xl sm:text-3xl text-stroke-cartoon leading-tight">
                Prepare for Wave {waveNumber + 1}
              </h2>
            </div>

            {/* Scrollable Camp Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50 text-slate-900">
              {/* Army Vitality + Banked Loot */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-white border-2 border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-600 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-emerald-500 text-emerald-700" />
                      Army Vitality
                    </span>
                    <span className="font-num text-emerald-700">{vitalityPct}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        vitalityPct >= 75
                          ? 'bg-emerald-500'
                          : vitalityPct >= 50
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${vitalityPct}%` }}
                    />
                  </div>
                  {nextWaveShieldBonus > 0 && (
                    <div className="mt-1 text-[10.5px] font-bold text-sky-600">
                      +{nextWaveShieldBonus} Opening Shield Ready!
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-white border-2 border-slate-200 p-3">
                  <div className="text-xs font-extrabold text-slate-600 mb-1">Banked Run Loot</div>
                  <div className="flex items-center gap-3 font-num font-black text-sm">
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      <Coins className="w-4 h-4" /> {bankedGold}
                    </span>
                    <span className="inline-flex items-center gap-1 text-cyan-600">
                      <Gem className="w-4 h-4" /> {bankedGems}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-bold text-slate-500 mt-0.5">
                    Score: <span className="font-num text-slate-800">{score.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {mode === 'elite_gauntlet' && !gauntletSwapUsed && (
                <section className="rounded-2xl border-2 border-violet-300 bg-violet-50 p-3 space-y-2">
                  <div>
                    <div className="font-display font-black text-sm text-violet-950">
                      One-Time Random Unit Swap
                    </div>
                    <p className="text-[11px] font-semibold text-violet-800">
                      Replace one selected character with a random new character at its normal base quantity. This can only be used once per run.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {playerArmy.squads.map((squad) => (
                      <button
                        key={squad.characterId}
                        type="button"
                        onClick={() => handleGauntletUnitSwap(squad.characterId)}
                        className="rounded-xl border-2 border-violet-300 bg-white px-2.5 py-2 text-left text-xs font-black text-violet-950 hover:bg-violet-100 cursor-pointer"
                      >
                        Swap {CHARACTER_MAP[squad.characterId]?.name ?? squad.characterId}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Free Camp Action (Pick 1) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-display font-black uppercase tracking-wide text-indigo-900">
                    Free Camp Action {campActionTaken ? '(Applied ✓)' : '(Pick 1)'}
                  </span>
                  {nextMilestone && (mode === 'endless_survival' || mode === 'mutator_clash') && (
                    <span className="text-[10.5px] font-extrabold text-amber-700">
                      Next Milestone: Wave {nextMilestone.wave} (+{nextMilestone.bonusGold}g)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      id: 'mend' as CampActionId,
                      title: 'Rest & Mend',
                      sub: '+30% Vitality',
                      icon: <Heart className="w-4 h-4 text-emerald-600" />,
                    },
                    {
                      id: 'fortify' as CampActionId,
                      title: 'Fortify Camp',
                      sub: '+110 Shield',
                      icon: <Shield className="w-4 h-4 text-sky-600" />,
                    },
                    {
                      id: 'rally' as CampActionId,
                      title: 'War Cry',
                      sub: '+8% Run DMG',
                      icon: <Flame className="w-4 h-4 text-orange-600" />,
                    },
                  ].map((act) => {
                    const picked = campActionTaken === act.id;
                    const disabled = campActionTaken !== null;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleCampAction(act.id)}
                        className={`rounded-2xl border-2 p-2.5 text-center transition-all ${
                          picked
                            ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-300'
                            : disabled
                              ? 'bg-slate-100 border-slate-200 opacity-55 cursor-not-allowed'
                              : 'bg-white border-slate-300 hover:border-amber-400 hover:bg-amber-50 cursor-pointer active:scale-95'
                        }`}
                      >
                        <div className="flex justify-center mb-1">{act.icon}</div>
                        <div className="font-display font-bold text-xs text-slate-900 leading-tight">
                          {act.title}
                        </div>
                        <div className="text-[10px] font-extrabold text-slate-600 mt-0.5">
                          {act.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Next Wave Intel Card */}
              <div
                className={`rounded-2xl border-2 p-3 ${
                  nextWavePreview.isBossWave
                    ? 'bg-rose-50 border-rose-400'
                    : nextWavePreview.isElite
                      ? 'bg-indigo-50 border-indigo-400'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {nextWavePreview.isBossWave && (
                        <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-black uppercase">
                          BOSS WAVE!
                        </span>
                      )}
                      {!nextWavePreview.isBossWave && nextWavePreview.isElite && (
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase">
                          ELITE WAVE
                        </span>
                      )}
                      <span className="font-display font-bold text-sm text-slate-900 truncate">
                        {nextWavePreview.title}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      {nextWavePreview.tacticalHint}
                    </div>
                  </div>
                  <div className="text-right shrink-0 text-[10.5px] font-num font-black text-amber-700">
                    +{nextWavePreview.rewardGold}g
                    <br />+{nextWavePreview.rewardGems} Gems
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {nextWavePreview.aiArmy.squads.map((squad) => {
                    const def = CHARACTER_MAP[squad.characterId];
                    if (!def) return null;
                    const topEvolution = Math.max(1, ...squad.unitLevels);
                    return (
                      <div
                        key={squad.characterId}
                        className="flex items-start gap-2 rounded-xl bg-white border border-slate-300 p-2"
                      >
                        <UnitPortrait characterId={squad.characterId} evoLevel={topEvolution} size={38} />
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-slate-900 leading-tight">
                            {def.name} · ×{squad.unitLevels.length}
                          </div>
                          <div className="text-[10px] font-bold text-indigo-700">
                            {def.role} · Evolution {topEvolution}
                          </div>
                          <div className="text-[10px] font-black text-slate-700 mt-0.5">
                            {def.abilityName}
                          </div>
                          <div className="text-[9px] leading-snug text-slate-600">
                            {def.abilityDesc}
                          </div>
                          {squad.abilityUnlocked && (
                            <div className="text-[9px] font-bold text-emerald-700 mt-0.5">
                              Unlocked: {def.unlockAbilityName}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pinned Push-Your-Luck Footer */}
            <div className="shrink-0 p-4 bg-white border-t-[3px] border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleAdvanceToNextWave}
                className={`py-3 px-4 rounded-2xl border-[3px] border-[#181026] font-display font-black text-base flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5 ${
                  nextWavePreview.isBossWave
                    ? 'bg-gradient-to-b from-rose-400 via-red-600 to-rose-700 text-white text-stroke-cartoon shadow-[0_4px_0_#181026]'
                    : 'btn-game-gold text-slate-950'
                }`}
              >
                {nextWavePreview.isBossWave ? (
                  <Skull className="w-5 h-5" />
                ) : (
                  <Swords className="w-5 h-5" />
                )}
                <span>
                  {nextWavePreview.isBossWave
                    ? `FIGHT BOSS WAVE ${waveNumber + 1}`
                    : `FIGHT WAVE ${waveNumber + 1}`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playVictory();
                  finalizeRun('claimed');
                }}
                className="btn-game-blue py-3 px-4 rounded-2xl font-display font-black text-base text-white text-stroke-cartoon flex items-center justify-center gap-2 cursor-pointer"
              >
                <Coins className="w-5 h-5 text-amber-300" />
                <span>CLAIM LOOT & LEAVE</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINAL ARENA RUN SUMMARY MODAL */}
      {phase === 'run_summary' && summaryData && (
        <div className="fixed inset-0 z-50 h-dvh w-full bg-arkana-stars flex items-center justify-center p-3 sm:p-4 overflow-hidden">
          <div className="bg-white rounded-[26px] border-[4px] border-[#181026] shadow-[0_10px_0_#181026,0_20px_48px_rgba(0,0,0,0.65)] max-w-lg w-full max-h-full flex flex-col overflow-hidden text-center">
            <div
              className={`shrink-0 px-5 py-4 text-white border-b-[3px] border-[#181026] ${
                summaryData.outcome === 'victory'
                  ? progress.shopCosmetics?.equipped?.victory_animation === 'victory_astral'
                    ? 'bg-gradient-to-b from-[#c4b5fd] via-[#9333ea] to-[#312e81]'
                    : progress.shopCosmetics?.equipped?.victory_animation === 'victory_crown'
                      ? 'bg-gradient-to-b from-[#fef3c7] via-[#f59e0b] to-[#b45309]'
                      : 'bg-gradient-to-b from-[#a855f7] via-[#f59e0b] to-[#ea580c]'
                  : summaryData.outcome === 'claimed'
                    ? 'bg-gradient-to-b from-[#34d399] via-[#10b981] to-[#059669]'
                    : 'bg-gradient-to-b from-[#4c3a8a] via-[#312266] to-[#1e1345]'
              }`}
            >
              <div className={`inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-[#181026]/35 border-[2.5px] border-[#181026] mb-1.5 ${summaryData.outcome === 'victory' && progress.shopCosmetics?.equipped?.victory_animation === 'victory_crown' ? 'animate-bounce' : summaryData.outcome === 'victory' && progress.shopCosmetics?.equipped?.victory_animation === 'victory_astral' ? 'animate-pulse' : ''}`}>
                {summaryData.outcome === 'defeat' ? (
                  <Trophy className="w-7 h-7 text-sky-300" />
                ) : (
                  <Crown className="w-7 h-7 text-amber-300 fill-amber-300" />
                )}
              </div>
              <h1 className={`font-display font-black text-2xl sm:text-4xl text-stroke-cartoon leading-tight ${summaryData.outcome === 'victory' && progress.shopCosmetics?.equipped?.victory_animation === 'victory_crown' ? 'animate-bounce' : summaryData.outcome === 'victory' && progress.shopCosmetics?.equipped?.victory_animation === 'victory_astral' ? 'animate-pulse' : ''}`}>
                {summaryData.outcome === 'victory'
                  ? 'ARENA CONQUERED!'
                  : summaryData.outcome === 'claimed'
                    ? 'LOOT CLAIMED!'
                    : 'RUN COMPLETE'}
              </h1>
              <p className="text-xs sm:text-sm font-bold text-white/95 mt-0.5">
                {modeMeta.title} · {wavesCleared} {wavesCleared === 1 ? 'Wave' : 'Waves'} Cleared
                {bossesSlain > 0 ? ` · ${bossesSlain} ${bossesSlain === 1 ? 'Boss' : 'Bosses'} Slain` : ''}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-slate-50">
              {/* New Record & Milestone Badges */}
              {(summaryData.isNewBestWave ||
                summaryData.isNewBestScore ||
                summaryData.newlyClaimedMilestones.length > 0 ||
                summaryData.dailyBonusGold > 0) && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {summaryData.isNewBestWave && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-2xl bg-amber-100 border-2 border-amber-400 text-xs font-black text-amber-950">
                      <Flame className="w-4 h-4 text-orange-600" />
                      NEW BEST WAVE: {wavesCleared}!
                    </span>
                  )}
                  {summaryData.isNewBestScore && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-2xl bg-sky-100 border-2 border-sky-400 text-xs font-black text-sky-950">
                      <Trophy className="w-4 h-4 text-sky-600" />
                      NEW HIGH SCORE: {score.toLocaleString()}!
                    </span>
                  )}
                  {summaryData.newlyClaimedMilestones.map((w) => (
                    <span
                      key={w}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-2xl bg-emerald-100 border-2 border-emerald-400 text-xs font-black text-emerald-950"
                    >
                      <Crown className="w-4 h-4 text-emerald-600" />
                      Wave {w} Milestone Bonus!
                    </span>
                  ))}
                  {summaryData.dailyBonusGold > 0 && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-2xl bg-teal-100 border-2 border-teal-400 text-xs font-black text-teal-950">
                      <Sparkles className="w-4 h-4 text-teal-600" />
                      Daily Bonus: +{summaryData.dailyBonusGold}g & +{summaryData.dailyBonusGems} Gems!
                    </span>
                  )}
                </div>
              )}

              {/* Rewards Grid */}
              <div className="grid grid-cols-5 gap-2">
                <div className="bg-white border border-slate-200 rounded-2xl p-2">
                  <div className="text-[10px] font-bold text-slate-500">Score</div>
                  <div className="font-num font-black text-sm sm:text-base text-purple-700 mt-0.5">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-2">
                  <div className="text-[10px] font-bold text-slate-500">Gold</div>
                  <div className="font-num font-black text-sm sm:text-base text-amber-600 mt-0.5">
                    +{summaryData.finalGold}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-2">
                  <div className="text-[10px] font-bold text-slate-500">Gems</div>
                  <div className="font-num font-black text-sm sm:text-base text-cyan-600 mt-0.5">
                    +{summaryData.finalGems}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-2">
                  <div className="text-[10px] font-bold text-slate-500">Essence</div>
                  <div className="font-num font-black text-sm sm:text-base text-violet-700 mt-0.5">
                    +{summaryData.finalEssence}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-2">
                  <div className="text-[10px] font-bold text-slate-500">XP</div>
                  <div className="font-num font-black text-sm sm:text-base text-blue-600 mt-0.5">
                    +{summaryData.finalXp}
                  </div>
                </div>
              </div>

              {summaryData.outcome === 'defeat' && wavesCleared > 0 && (
                <div className="text-[11px] font-bold text-slate-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
                  Fallen in Wave {waveNumber}: Kept 70% of banked loot. Claim safely at Camp to keep 100%!
                </div>
              )}

              {summaryData.leveledUp && (
                <div className="bg-amber-100 border-2 border-amber-400 rounded-2xl py-2 px-4 font-display font-bold text-amber-950 text-sm">
                  Level Up! You reached Commander Level {summaryData.newLevel}!
                </div>
              )}

              {/* Final Arena Army */}
              <div>
                <div className="text-xs font-display font-black uppercase tracking-wide text-[#312e81] mb-2.5">
                  Final Arena Army ({getTotalUnitCount(playerArmy)} Units)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {playerArmy.squads.map((sq) => {
                    const def = CHARACTER_MAP[sq.characterId];
                    if (!def) return null;
                    const rarity = RARITY_META[def.rarity];
                    const topEvo = Math.min(3, Math.max(1, ...sq.unitLevels));
                    return (
                      <div
                        key={sq.characterId}
                        className={`relative rounded-[16px] border-[2.5px] border-[#181026] bg-gradient-to-b ${rarity.cardBodyGradient} shadow-[0_3px_0_#181026] pt-3 pb-1.5 px-1.5 flex flex-col items-center`}
                      >
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10">
                          <GoldDiamondsBar filled={topEvo} size="sm" />
                        </div>
                        <div className="absolute -top-2 -right-2 z-10">
                          <StarLevelBadge value={`×${sq.unitLevels.length}`} size="sm" color="blue" />
                        </div>
                        <UnitPortrait characterId={sq.characterId} evoLevel={topEvo} size={48} />
                        <div className="font-display font-black text-[11px] text-white text-stroke-cartoon leading-[1.12] whitespace-normal break-words text-center max-w-full mt-0.5">
                          {def.name}
                        </div>
                        <div
                          className={`mt-1 w-full rounded-lg border border-[#181026] ${rarity.ribbonBg} py-0.5 px-1 flex items-center justify-center gap-1`}
                        >
                          <RoleCartoonIcon role={def.role} className="w-3 h-3 shrink-0" />
                          <span className="font-num text-[9px] font-black text-white">Lv.{topEvo}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="shrink-0 p-4 bg-white border-t-[3px] border-slate-200 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playDraftPick();
                  onPlayAgain();
                }}
                className="btn-game-gold py-3 px-2 rounded-2xl font-display font-bold text-sm sm:text-base text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onBackToArenaHub();
                }}
                className="btn-game-emerald py-3 px-2 rounded-2xl font-display font-bold text-sm sm:text-base text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span>Arena Hub</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGoHome();
                }}
                className="btn-game-blue py-3 px-2 rounded-2xl font-display font-bold text-sm sm:text-base text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
