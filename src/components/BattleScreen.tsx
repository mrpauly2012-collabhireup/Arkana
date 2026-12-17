import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  FastForward,
  Heart,
  Home,
  Hourglass,
  Pause,
  Play,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ARENA_H, ARENA_W, ArenaBiomeTheme, ArenaViewportInsets, renderBattleCanvas } from '../game/arenaRenderer';
import { preloadSquadBattleSprites } from '../game/characterSprites';
import {
  animateStageEnemyReward,
  BattleMomentumSnapshot,
  BossHudSnapshot,
  ChallengeHudSnapshot,

  CombatEngine,
  CombatImpactEventKind,
  createLiveDraftStage,
  GrowthProgressInfo,
  LiveArmyStage,
  queueLiveRewardAnimation,
  repositionStageToPreBattle,
  stepLiveArmyStage,
} from '../game/combatEngine';
import {
  applyRewardToArmy,
  computeRoundArmyChanges,
  generateRewardOffer,
  getRewardCardSignature,
  getTotalUnitCount,
  pickNextAiRewardCard,
} from '../game/matchManager';
import { CHARACTER_MAP } from '../game/roster';
import { sound } from '../game/sound';
import {
  ArmyState,
  BattleStats,
  CosmeticId,
  RareCampaignCardId,
  RewardCard,
  ShopCosmeticId,
  StoryBattleNode,
  MainHeroBattleState,
  MainHeroHudSnapshot,
} from '../game/types';
import { ArmyOverviewModal } from './ArmyOverviewModal';
import { ArmyRosterBar } from './ArmyRosterBar';
import { BattleCountdownOverlay, BattleCountdownPhase } from './BattleCountdownOverlay';
import { RewardScreen } from './RewardScreen';
import { UnitPortrait } from './UnitPortrait';
import { MAIN_HERO_SIGNATURE_ABILITIES } from '../game/mainHeroRoster';
import type { MainHeroDeploymentConfig } from '../game/mainHeroRoster';

interface BattleScreenProps {
  round: number;
  playerArmy: ArmyState;
  aiArmy: ArmyState;
  playerLives: number;
  aiLives: number;
  storyBattle?: StoryBattleNode | null;
  playerCosmeticId?: CosmeticId;
  deploymentEffectId?: ShopCosmeticId;
  attackEffectId?: ShopCosmeticId;
  spellEffectId?: ShopCosmeticId;
  battlefieldThemeId?: ShopCosmeticId;
  decorativeFeatureId?: ShopCosmeticId;
  characterSkinId?: ShopCosmeticId;
  unlockedRareCards?: RareCampaignCardId[];
  eligibleOwnedUnitIds?: string[];
  masteryLevels?: Record<string, number>;
  isMainHeroDuel?: boolean;
  playerMainHeroConfig?: MainHeroDeploymentConfig | null;
  aiMainHeroConfig?: MainHeroDeploymentConfig | null;
  initialSpeed: 1 | 2 | 3;
  soundEnabled: boolean;
  showDamageNumbers: boolean;
  onToggleSound: () => void;
  onCompleteRewardsAfterBattle: (
    stats: BattleStats,
    updatedPlayerArmy: ArmyState,
    updatedAiArmy: ArmyState
  ) => void;
  onMatchEnded: (stats: BattleStats) => void;
  onExitToHome: () => void;
}

type PostBattlePhase = 'fighting' | 'reward' | 'animating' | 'pre_round_preview';

const BANNER_ACCENT: Record<GrowthProgressInfo['accent'], string> = {
  emerald: 'from-emerald-500 via-teal-500 to-emerald-600 border-emerald-950',
  sky: 'from-sky-500 via-blue-500 to-indigo-600 border-blue-950',
  amber: 'from-amber-400 via-orange-500 to-amber-600 border-amber-950',
  purple: 'from-fuchsia-500 via-purple-600 to-indigo-700 border-purple-950',
  rose: 'from-rose-500 via-pink-500 to-red-600 border-rose-950',
};

export const BattleScreen: React.FC<BattleScreenProps> = ({
  round,
  playerArmy,
  aiArmy,
  playerLives,
  aiLives,
  storyBattle,
  playerCosmeticId = 'none',
  deploymentEffectId,
  attackEffectId,
  spellEffectId,
  battlefieldThemeId,
  decorativeFeatureId,
  characterSkinId,
  unlockedRareCards = [],
  eligibleOwnedUnitIds = [],
  masteryLevels = {},
  isMainHeroDuel = false,
  playerMainHeroConfig = null,
  aiMainHeroConfig = null,
  initialSpeed,
  soundEnabled,
  showDamageNumbers,
  onToggleSound,
  onCompleteRewardsAfterBattle,
  onMatchEnded,
  onExitToHome,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CombatEngine | null>(null);
  const mainHeroBattleStateRef = useRef<MainHeroBattleState[]>([]);
  const stageRef = useRef<LiveArmyStage | null>(null);
  const usedSignaturesRef = useRef<Set<string>>(new Set());
  const aiUsedSignaturesRef = useRef<Set<string>>(new Set());
  const recentRewardTypesRef = useRef<RewardCard['type'][]>([]);
  const aiRecentRewardTypesRef = useRef<RewardCard['type'][]>([]);
  const rewardLockRef = useRef(false);
  const nextRoundCommittedRef = useRef(false);

  const [countdown, setCountdown] = useState<BattleCountdownPhase>('3');
  const shakeControls = useAnimationControls();
  const shakeControlsRef = useRef(shakeControls);
  shakeControlsRef.current = shakeControls;
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 3>(initialSpeed);
  const [aliveCounts, setAliveCounts] = useState({ player: 0, ai: 0 });
  const [momentum, setMomentum] = useState<BattleMomentumSnapshot>({
    elapsedSec: 0,
    overtime: false,
    playerHpPct: 100,
    aiHpPct: 100,
  });
  const [bossHud, setBossHud] = useState<BossHudSnapshot | null>(null);
  const [mainHeroHuds, setMainHeroHuds] = useState<MainHeroHudSnapshot[]>([]);
  const [challengeHud, setChallengeHud] = useState<ChallengeHudSnapshot | null>(null);
  const [battleResult, setBattleResult] = useState<BattleStats | null>(null);
  const playerMainHeroHud = mainHeroHuds.find((hero) => hero.team === 'player' && hero.alive) ?? null;
  const aiMainHeroHud = mainHeroHuds.find((hero) => hero.team === 'ai' && hero.alive) ?? null;
  const playerMainHeroAbility = playerMainHeroHud ? MAIN_HERO_SIGNATURE_ABILITIES[playerMainHeroHud.heroId] : undefined;
  const playerMainHeroAbilityRequiresTroops = Boolean(isMainHeroDuel && playerMainHeroHud?.heroId === 'witch_doctor');

  // Continuous 4-step live-battlefield reward & recurring Pre-Round Preview state.
  const [postPhase, setPostPhase] = useState<PostBattlePhase>('fighting');
  const [rewardStep, setRewardStep] = useState<1 | 2 | 3 | 4>(1);
  const [rewardCards, setRewardCards] = useState<RewardCard[] | null>(null);
  const [workingArmy, setWorkingArmy] = useState<ArmyState>(playerArmy);
  const [workingAiArmy, setWorkingAiArmy] = useState<ArmyState>(aiArmy);
  const [playerRoundPicks, setPlayerRoundPicks] = useState<RewardCard[]>([]);
  const [aiRoundPicks, setAiRoundPicks] = useState<RewardCard[]>([]);
  const [aiRevealBanner, setAiRevealBanner] = useState<string | null>(null);
  const [growthInfo, setGrowthInfo] = useState<GrowthProgressInfo | null>(null);
  const [liveCounts, setLiveCounts] = useState<Record<string, number>>({});
  const [liveTopEvo, setLiveTopEvo] = useState<Record<string, number>>({});
  const [armyOverviewOpen, setArmyOverviewOpen] = useState(false);
  const [armyOverviewTab, setArmyOverviewTab] = useState<'player' | 'ai'>('player');
  const [selectedInspectCharId, setSelectedInspectCharId] = useState<string | null>(null);
  const [changesDrawerOpen, setChangesDrawerOpen] = useState(false);
  const [previewCountdownMs, setPreviewCountdownMs] = useState<number>(3800);

  const pausedRef = useRef(paused);
  const speedRef = useRef(speed);
  const fightingRef = useRef(false);
  const damageNumRef = useRef(showDamageNumbers);
  const playerArmyRef = useRef(playerArmy);
  const aiArmyRef = useRef(aiArmy);
  const workingArmyRef = useRef(workingArmy);
  const workingAiArmyRef = useRef(workingAiArmy);
  const livesRef = useRef({ player: playerLives, ai: aiLives });
  const roundRef = useRef(round);
  const postPhaseRef = useRef<PostBattlePhase>(postPhase);
  const battleResultRef = useRef<BattleStats | null>(battleResult);
  const onCompleteRewardsRef = useRef(onCompleteRewardsAfterBattle);
  const cosmeticRef = useRef<CosmeticId>(playerCosmeticId);
  const storyBattleRef = useRef(storyBattle);
  const unlockedRareCardsRef = useRef(unlockedRareCards);
  const eligibleOwnedUnitIdsRef = useRef(eligibleOwnedUnitIds);
  const masteryLevelsRef = useRef(masteryLevels);

  pausedRef.current = paused;
  speedRef.current = speed;
  damageNumRef.current = showDamageNumbers;
  playerArmyRef.current = playerArmy;
  aiArmyRef.current = aiArmy;
  workingArmyRef.current = workingArmy;
  workingAiArmyRef.current = workingAiArmy;
  livesRef.current = { player: playerLives, ai: aiLives };
  roundRef.current = round;
  postPhaseRef.current = postPhase;
  battleResultRef.current = battleResult;
  onCompleteRewardsRef.current = onCompleteRewardsAfterBattle;
  cosmeticRef.current = playerCosmeticId;
  storyBattleRef.current = storyBattle;
  unlockedRareCardsRef.current = unlockedRareCards;
  eligibleOwnedUnitIdsRef.current = eligibleOwnedUnitIds;
  masteryLevelsRef.current = masteryLevels;

  // Safe vertical camera insets during between-round rewards, Pre-Round Preview, and live combat
  // (including extra top clearance whenever a Giant Boss HP bar is active).
  const stageInsetsRef = useRef<ArenaViewportInsets | undefined>(undefined);
  stageInsetsRef.current =
    postPhase === 'pre_round_preview'
      ? { top: 88, bottom: 70 }
      : postPhase === 'reward' || postPhase === 'animating'
        ? { top: 90, bottom: 132 }
        : undefined;

  const liveCombatInsetsRef = useRef<ArenaViewportInsets | undefined>(undefined);
  liveCombatInsetsRef.current =
    (bossHud && bossHud.alive) || mainHeroHuds.length > 0 ? { top: 156, bottom: 64 } : undefined;

  // Initialize fresh CombatEngine for each new round & run 3 -> 2 -> 1 -> FIGHT! countdown
  useEffect(() => {
    // Preload all active squad + boss combat strips with exact team outline variants before the first clash
    preloadSquadBattleSprites(
      [
        ...playerArmy.squads.map((s) => s.characterId),
        ...(playerMainHeroConfig ? [playerMainHeroConfig.visualCharacterId] : []),
      ],
      'player'
    );
    preloadSquadBattleSprites(
      [
        ...aiArmy.squads.map((s) => s.characterId),
        ...(aiMainHeroConfig ? [aiMainHeroConfig.visualCharacterId] : []),
        ...(storyBattle?.bossEntity ? [storyBattle.bossEntity.characterId] : []),
        ...(storyBattle?.bossEntity?.summonUnitId ? [storyBattle.bossEntity.summonUnitId] : []),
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

    const engine = new CombatEngine(playerArmy, aiArmy, {
      onHitSfx: (k) => sound.playCombat(k),
      onImpactEvent: handleImpactEvent,
      bossModifier: storyBattle?.bossModifier,
      bossEntity: storyBattle?.bossEntity,
      challenge: storyBattle?.challenge,
      disableSynergies: Boolean(storyBattle),
      deploymentEffectId,
      attackEffectId,
      spellEffectId,
    });
    const previousMainHeroStates = mainHeroBattleStateRef.current;
    const deployForTeam = (
      config: MainHeroDeploymentConfig | null,
      team: 'player' | 'ai',
      remainingLives: number
    ) => {
      if (!config) return;
      const previousState = previousMainHeroStates.find((state) => state.team === team);
      if (previousState && previousState.heroId !== config.heroId) return;
      if (previousState && !previousState.alive) return;
      const startingLives = team === 'player'
        ? storyBattle?.playerLives ?? 5
        : storyBattle?.enemyLives ?? 5;
      const deploymentThreshold = startingLives === 3 ? 1 : 2;
      if (!previousState && remainingLives !== deploymentThreshold && !isMainHeroDuel) return;

      engine.deployMainHero({
        ...config,
        team,
        x: ARENA_W / 2,
        y: team === 'player' ? ARENA_H - 64 : 64,
        facing: team === 'player' ? 1 : -1,
        battleState: previousState,
      });
    };
    deployForTeam(playerMainHeroConfig, 'player', livesRef.current.player);
    deployForTeam(aiMainHeroConfig, 'ai', livesRef.current.ai);

    engineRef.current = engine;
    stageRef.current = null;
    usedSignaturesRef.current = new Set();
    aiUsedSignaturesRef.current = new Set();
    rewardLockRef.current = false;
    nextRoundCommittedRef.current = false;
    fightingRef.current = false;

    const initCounts: Record<string, number> = {};
    const initEvos: Record<string, number> = {};
    for (const sq of playerArmy.squads) {
      initCounts[sq.characterId] = sq.unitLevels.length;
      initEvos[sq.characterId] = Math.max(1, ...sq.unitLevels);
    }

    setBattleResult(null);
    setPostPhase('fighting');
    setRewardStep(1);
    setRewardCards(null);
    setWorkingArmy(playerArmy);
    setWorkingAiArmy(aiArmy);
    setPlayerRoundPicks([]);
    setAiRoundPicks([]);
    setAiRevealBanner(null);
    setGrowthInfo(null);
    setLiveCounts(initCounts);
    setLiveTopEvo(initEvos);
    setArmyOverviewOpen(false);
    setChangesDrawerOpen(false);
    setPreviewCountdownMs(3800);
    setSelectedInspectCharId(null);
    setAliveCounts(engine.getLivingCounts());
    setMomentum(engine.getMomentumSnapshot());
    setBossHud(engine.getBossHudState());
    setMainHeroHuds(engine.getMainHeroHudStates());
    setChallengeHud(engine.getChallengeHudState());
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
    }, 680);
    const t2 = window.setTimeout(() => {
      if (cancelled) return;
      setCountdown('1');
      triggerShake('tick');
      sound.playCountdown(false, 1);
    }, 1360);
    const t3 = window.setTimeout(() => {
      if (cancelled || fightStarted) return;
      fightStarted = true;
      setCountdown('FIGHT!');
      triggerShake('fight');
      fightingRef.current = true;
      sound.playCountdown(true);
    }, 2040);
    const t4 = window.setTimeout(() => {
      if (cancelled) return;
      setCountdown(null);
    }, 2680);

    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [round, playerArmy, aiArmy, storyBattle, deploymentEffectId, attackEffectId, spellEffectId, battlefieldThemeId, decorativeFeatureId, playerLives, aiLives, playerMainHeroConfig?.heroId, playerMainHeroConfig?.visualCharacterId, playerMainHeroConfig?.stats, aiMainHeroConfig?.heroId, aiMainHeroConfig?.visualCharacterId, aiMainHeroConfig?.stats]);

  // Main 60fps simulation & HTML5 Canvas render loop (handles both live battle and live army-growth stage)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTime = performance.now();
    let visualTime = 0;
    let hudSyncAccum = 0;
    let resultEmitted = false;

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      const isMobile = window.innerWidth < 768;
      const rawDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.45 : 2);
      const maxPixels = isMobile ? 1_050_000 : 2_000_000;
      const area = Math.max(1, w * h);
      const dpr = Math.min(rawDpr, Math.sqrt(maxPixels / area));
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

    const tick = (now: number) => {
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const shopBiomeTheme: ArenaBiomeTheme | undefined = battlefieldThemeId === 'theme_forest'
        ? 'forest_realm'
        : battlefieldThemeId === 'theme_volcanic'
          ? 'volcano_realm'
          : battlefieldThemeId === 'theme_astral' || battlefieldThemeId === 'theme_moonlit'
            ? 'arcane_realm'
            : battlefieldThemeId === 'theme_frost'
              ? 'frozen_realm'
              : battlefieldThemeId === 'theme_sunmeadow'
                ? 'kingdoms_realm'
                : undefined;
      const biomeTheme: ArenaBiomeTheme = shopBiomeTheme ?? storyBattleRef.current?.regionId ?? 'kingdoms_realm';

      // Post-battle live dual-army staging, visible reward animations & Pre-Round Preview
      const stage = stageRef.current;
      if (stage && postPhaseRef.current !== 'fighting') {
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
          { biomeTheme, isLiveCombat: false, decorativeFeatureId, characterSkinId }
        );
        raf = requestAnimationFrame(tick);
        return;
      }

      const engine = engineRef.current;
      if (engine) {
        if (!pausedRef.current && !resultEmitted) {
          visualTime += rawDt;
          if (fightingRef.current && !engine.finished) {
            const simSteps = speedRef.current;
            for (let i = 0; i < simSteps; i++) {
              engine.step(rawDt);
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
          const nextMainHeroHuds = engine.getMainHeroHudStates();
          setMainHeroHuds((prev) => {
            if (
              prev.length === nextMainHeroHuds.length &&
              prev.every((hero, index) =>
                hero.uid === nextMainHeroHuds[index]?.uid &&
                hero.heroId === nextMainHeroHuds[index]?.heroId &&
                hero.hp === nextMainHeroHuds[index]?.hp &&
                hero.alive === nextMainHeroHuds[index]?.alive &&
                hero.active1Cooldown === nextMainHeroHuds[index]?.active1Cooldown &&
                hero.active2Cooldown === nextMainHeroHuds[index]?.active2Cooldown &&
                hero.ultimateUsesRemaining === nextMainHeroHuds[index]?.ultimateUsesRemaining
              )
            ) return prev;
            return nextMainHeroHuds;
          });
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
          setChallengeHud(engine.getChallengeHudState());
        }

        if (engine.finished && !resultEmitted) {
          resultEmitted = true;
          mainHeroBattleStateRef.current = engine.getMainHeroBattleStates();
          const stats = engine.getStats();
          setAliveCounts(engine.getLivingCounts());
          setMomentum(engine.getMomentumSnapshot());
          setBossHud(engine.getBossHudState());
          setMainHeroHuds(engine.getMainHeroHudStates());
          setChallengeHud(engine.getChallengeHudState());
          setBattleResult(stats);
          if (stats.winner === 'player') sound.playVictory();
          else sound.playDefeat();

          const nextPLives =
            stats.winner === 'ai' ? Math.max(0, livesRef.current.player - 1) : livesRef.current.player;
          const nextALives =
            stats.winner === 'player' ? Math.max(0, livesRef.current.ai - 1) : livesRef.current.ai;

          // If match continues, render BOTH Player (bottom) & Enemy (top) on the live battlefield
          // so every player AND enemy upgrade is visible live before the next round begins!
          if (isMainHeroDuel) {
            onMatchEnded(stats);
          } else if (nextPLives > 0 && nextALives > 0) {
            const currentArmy = playerArmyRef.current;
            const currentAi = aiArmyRef.current;
            const liveStage = createLiveDraftStage(currentAi, currentArmy);
            stageRef.current = liveStage;
            setLiveCounts({ ...liveStage.displayCounts });
            setLiveTopEvo({ ...liveStage.displayTopEvo });

            const used = new Set<string>();
            const isStory = Boolean(storyBattleRef.current);
            const firstSet = generateRewardOffer(currentArmy, roundRef.current, 0, used, {
              unlockedRareCards: isStory ? unlockedRareCardsRef.current : undefined,
              eligibleOwnedUnitIds: eligibleOwnedUnitIdsRef.current,
              masteryLevels: masteryLevelsRef.current,
              recentRewardTypes: recentRewardTypesRef.current,
              allowReserveRecruit: false,
              maxActiveSquads: 6,
            });
            firstSet.forEach((c) => used.add(getRewardCardSignature(c)));
            recentRewardTypesRef.current = firstSet.map((c) => c.type);
            usedSignaturesRef.current = used;
            aiUsedSignaturesRef.current = new Set();

            rewardLockRef.current = false;
            nextRoundCommittedRef.current = false;
            setWorkingArmy(currentArmy);
            setWorkingAiArmy(currentAi);
            setPlayerRoundPicks([]);
            setAiRoundPicks([]);
            setAiRevealBanner(null);
            setRewardStep(1);
            if (firstSet.length > 0) {
              setRewardCards(firstSet);
              setPostPhase('reward');
            } else {
              // A fully upgraded army may have no legal rewards left. Skip the empty
              // reward overlay and continue through the normal pre-round countdown.
              repositionStageToPreBattle(liveStage, currentArmy, currentAi);
              setRewardCards(null);
              setChangesDrawerOpen(false);
              setPreviewCountdownMs(3800);
              setPostPhase('pre_round_preview');
            }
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
          { biomeTheme, isLiveCombat: true, decorativeFeatureId, characterSkinId }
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
  }, [round, playerArmy, aiArmy]);

  // Desktop keyboard shortcuts during live combat (Space = Pause, 1/2/3 = Speed, M = Mute)
  useEffect(() => {
    if (postPhase !== 'fighting') return;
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
  }, [postPhase, onToggleSound]);

  // Single-fire helper that commits BOTH visibly upgraded armies into the next round (triggering 3-2-1-FIGHT!)
  const commitNextRound = () => {
    if (nextRoundCommittedRef.current) return;
    const stats = battleResultRef.current;
    if (!stats) return;
    nextRoundCommittedRef.current = true;
    setArmyOverviewOpen(false);
    setChangesDrawerOpen(false);
    onCompleteRewardsRef.current(stats, workingArmyRef.current, workingAiArmyRef.current);
  };

  // Recurring Pre-Round Preview auto-start timer (pauses cleanly while inspecting/comparing armies!)
  useEffect(() => {
    if (postPhase !== 'pre_round_preview') return;
    if (armyOverviewOpen || changesDrawerOpen) return;

    const intervalId = window.setInterval(() => {
      setPreviewCountdownMs((prev) => Math.max(0, prev - 100));
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [postPhase, armyOverviewOpen, changesDrawerOpen]);

  // Trigger Round N+1 automatically once preview countdown hits 0 (outside state updater!)
  useEffect(() => {
    if (postPhase !== 'pre_round_preview') return;
    if (armyOverviewOpen || changesDrawerOpen) return;
    if (previewCountdownMs > 0) return;
    commitNextRound();
  }, [postPhase, armyOverviewOpen, changesDrawerOpen, previewCountdownMs]);

  /**
   * Handles selecting one reward card from each of the four post-battle reward screens:
   * 1. Locks selection to prevent double-taps.
   * 2. Applies player reward & visibly picks the Enemy AI's matching step reward so enemy upgrades
   *    appear live on the top half of the battlefield (zero hidden upgrades!).
   * 3. After Step 4/4, repositions BOTH complete upgraded armies face-to-face and enters the
   *    recurring Pre-Round Preview before automatically launching Round N+1's 3-2-1-FIGHT!
   */
  const handleSelectRewardCard = (card: RewardCard, targetCharacterId?: string) => {
    if (rewardLockRef.current || postPhase !== 'reward') return;
    const stage = stageRef.current;
    if (!stage) return;

    rewardLockRef.current = true;
    const currentStep = rewardStep;
    const resolvedTargetId = targetCharacterId ?? card.characterId;
    const resolvedCard: RewardCard =
      resolvedTargetId && resolvedTargetId !== card.characterId
        ? {
            ...card,
            characterId: resolvedTargetId,
            affectedName: CHARACTER_MAP[resolvedTargetId]?.name ?? card.affectedName,
          }
        : card;
    const updatedArmy = applyRewardToArmy(workingArmy, card, targetCharacterId);
    setWorkingArmy(updatedArmy);
    workingArmyRef.current = updatedArmy;
    setPlayerRoundPicks((prev) => [...prev, resolvedCard]);

    // Enemy AI visibly picks its own reward for this step right alongside the player
    const aiPick = pickNextAiRewardCard(
      workingAiArmyRef.current,
      roundRef.current,
      currentStep - 1,
      aiUsedSignaturesRef.current,
      storyBattleRef.current?.enemyAiSmartness,
      aiRecentRewardTypesRef.current
    );
    const updatedAi = aiPick ? aiPick.updatedArmy : workingAiArmyRef.current;
    if (aiPick) {
      aiRecentRewardTypesRef.current = [
        ...aiRecentRewardTypesRef.current.slice(-2),
        aiPick.pickedCard.type,
      ];
      setWorkingAiArmy(updatedAi);
      workingAiArmyRef.current = updatedAi;
      setAiRoundPicks((prev) => [...prev, aiPick.pickedCard]);
      setAiRevealBanner(
        `${updatedAi.name} chose ${aiPick.pickedCard.title} (${currentStep}/4)`
      );
      animateStageEnemyReward(stage, updatedAi, aiPick.pickedCard);
    }

    setPostPhase('animating');

    queueLiveRewardAnimation(stage, updatedArmy, resolvedCard, {
      onProgress: (info, counts, topEvo) => {
        setGrowthInfo(info);
        setLiveCounts(counts);
        setLiveTopEvo(topEvo);
      },
      onUnitPop: (stepIdx) => sound.playUnitPop(stepIdx),
      onEvolve: (stepIdx) => sound.playEvolve(stepIdx),
      onComplete: () => {
        setGrowthInfo(null);
        setAiRevealBanner(null);

        if (currentStep < 4) {
          const nextStep = (currentStep + 1) as 2 | 3 | 4;
          const isStory = Boolean(storyBattleRef.current);
          const freshSet = generateRewardOffer(
            updatedArmy,
            roundRef.current,
            nextStep - 1,
            usedSignaturesRef.current,
            {
              unlockedRareCards: isStory ? unlockedRareCardsRef.current : undefined,
              eligibleOwnedUnitIds: eligibleOwnedUnitIdsRef.current,
              masteryLevels: masteryLevelsRef.current,
              recentRewardTypes: recentRewardTypesRef.current,
              allowReserveRecruit: false,
              maxActiveSquads: 6,
            }
          );
          freshSet.forEach((c) => usedSignaturesRef.current.add(getRewardCardSignature(c)));
          recentRewardTypesRef.current = freshSet.map((c) => c.type);
          if (freshSet.length > 0) {
            setRewardStep(nextStep);
            setRewardCards(freshSet);
            rewardLockRef.current = false;
            setPostPhase('reward');
          } else {
            // No legal choices remain, so finish the reward sequence without blocking
            // the battle behind an empty selection screen.
            repositionStageToPreBattle(stage, updatedArmy, updatedAi);
            setRewardCards(null);
            setChangesDrawerOpen(false);
            setPreviewCountdownMs(3800);
            rewardLockRef.current = false;
            setPostPhase('pre_round_preview');
          }
        } else {
          // All 4 player & enemy rewards complete! Align BOTH upgraded armies face-to-face
          // for the recurring Pre-Round Preview before Round N+1's 3-2-1-FIGHT! begins.
          repositionStageToPreBattle(stage, updatedArmy, updatedAi);
          setRewardCards(null);
          setChangesDrawerOpen(false);
          setPreviewCountdownMs(3800);
          rewardLockRef.current = false;
          setPostPhase('pre_round_preview');
        }
      },
    });
  };

  const playerChanges = useMemo(
    () =>
      playerRoundPicks.length > 0
        ? computeRoundArmyChanges(playerArmy, workingArmy, playerRoundPicks)
        : null,
    [playerArmy, workingArmy, playerRoundPicks]
  );

  const aiChanges = useMemo(
    () =>
      aiRoundPicks.length > 0
        ? computeRoundArmyChanges(aiArmy, workingAiArmy, aiRoundPicks)
        : null,
    [aiArmy, workingAiArmy, aiRoundPicks]
  );

  const playerLeadId = workingArmy.squads[0]?.characterId ?? 'stoneguard';
  const aiLeadId =
    storyBattle?.commanderPortraitId ?? workingAiArmy.squads[0]?.characterId ?? 'dread_reaver';
  const aiLeadEvo =
    storyBattle?.commanderPortraitEvo ??
    Math.max(1, ...(workingAiArmy.squads[0]?.unitLevels ?? [1]));
  const maxPlayerHearts = storyBattle?.playerLives ?? 5;
  const maxAiHearts = storyBattle?.enemyLives ?? 5;

  const projectedPlayerLives =
    battleResult && battleResult.winner === 'ai' ? Math.max(0, playerLives - 1) : playerLives;
  const projectedAiLives =
    battleResult && battleResult.winner === 'player' ? Math.max(0, aiLives - 1) : aiLives;
  const isMatchEnding = Boolean(battleResult) && (projectedPlayerLives <= 0 || projectedAiLives <= 0);

  const liveTotalUnits = Object.values(liveCounts).reduce((sum, n) => sum + n, 0);
  const enemyTotalUnits = getTotalUnitCount(workingAiArmy);
  const displayPlayerCount =
    postPhase === 'fighting' ? `${aliveCounts.player} alive` : `${liveTotalUnits} units`;
  const canInspectArmies =
    (postPhase === 'reward' || postPhase === 'animating' || postPhase === 'pre_round_preview') &&
    !isMatchEnding;

  const openArmyOverview = (tab: 'player' | 'ai', charId: string | null = null) => {
    sound.playClick();
    setArmyOverviewTab(tab);
    setSelectedInspectCharId(charId);
    setArmyOverviewOpen(true);
  };

  return (
    <div className="arkana-battle-screen relative h-dvh w-full overflow-hidden bg-sky-400">
      {/* Live Floating Island Battlefield Canvas with brief non-blocking countdown impact shake (never remounts canvas!) */}
      <motion.div animate={shakeControls} className="h-full w-full">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </motion.div>

      {/* Ornate Fantasy Top Battle HUD (Blue Player vs Crimson Opponent + VS Shield Crest + Hearts) */}
      <div className="absolute top-1.5 left-1.5 right-1.5 z-50 max-w-3xl mx-auto pointer-events-none flex flex-col items-center">
        {/* Compact ARKANA Crest Ribbon (updates clearly for Round N+1 Preview!) */}
        <div
          className={`mb-[-6px] z-20 px-3.5 py-0.5 rounded-xl border-2 border-slate-900 shadow-[0_2px_0_#0f172a] flex items-center gap-1.5 ${
            postPhase === 'pre_round_preview'
              ? 'bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-600'
              : storyBattle?.isBoss
                ? 'bg-gradient-to-b from-rose-500 via-red-600 to-amber-600'
                : 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600'
          }`}
        >
          {postPhase === 'pre_round_preview' && (
            <Check className="w-3 h-3 text-white stroke-[3] shrink-0" />
          )}
          <span className="font-display font-bold text-[11px] sm:text-xs tracking-wider text-white text-stroke-sm">
            {postPhase === 'pre_round_preview'
              ? `ROUND ${round + 1} PREVIEW · BOTH ARMIES READY`
              : storyBattle
                ? `${storyBattle.isBoss ? 'BOSS' : `STAGE ${storyBattle.globalOrder}`} · ROUND ${round}`
                : `ARKANA · ROUND ${round}`}
          </span>
          {postPhase === 'fighting' && !battleResult && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSpeed((current) => (current === 1 ? 2 : current === 2 ? 3 : 1));
              }}
              aria-label={`Battle speed ${speed}x`}
              className={`ml-1 h-7 px-2 rounded-lg border-2 border-slate-900 font-display font-bold text-xs flex items-center gap-1 shadow-[0_2px_0_#0f172a] pointer-events-auto cursor-pointer active:translate-y-0.5 ${
                speed === 3
                  ? 'bg-gradient-to-b from-fuchsia-400 via-purple-600 to-indigo-700 text-white ring-1 ring-amber-300'
                  : speed === 2
                    ? 'bg-gradient-to-b from-sky-300 via-blue-500 to-blue-600 text-white ring-1 ring-amber-300'
                    : 'bg-gradient-to-b from-sky-400 to-blue-600 text-white'
              }`}
            >
              <span className="font-num">{speed}×</span>
              <FastForward className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="relative w-full grid grid-cols-2 items-stretch rounded-2xl border-[2.5px] border-amber-300 shadow-[0_4px_0_rgba(15,23,42,0.55),0_6px_16px_rgba(15,23,42,0.35)] overflow-hidden">
          {/* Player Blue Header Half (clickable between rounds to inspect My Army) */}
          <button
            type="button"
            disabled={!canInspectArmies}
            onClick={() => openArmyOverview('player', null)}
            className={`bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 px-2 py-1 flex items-center gap-1.5 sm:gap-2 min-w-0 pr-5 text-left ${
              canInspectArmies ? 'pointer-events-auto cursor-pointer hover:brightness-110' : ''
            }`}
          >
            <div className="h-8 w-8 rounded-xl bg-slate-900/50 border-2 border-amber-300 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
              <UnitPortrait
                characterId={playerLeadId}
                evoLevel={liveTopEvo[playerLeadId] ?? 1}
                size={34}
              />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-xs sm:text-sm truncate text-white text-stroke-sm leading-tight">
                {playerArmy.name}
              </div>
              <div className="font-num text-[10px] sm:text-[11px] text-sky-100 font-extrabold leading-tight flex items-center gap-1">
                <span>{displayPlayerCount}</span>
                {canInspectArmies && (
                  <span className="text-[9.5px] text-amber-200 underline decoration-amber-300/70">
                    Inspect
                  </span>
                )}
              </div>
            </div>
          </button>

          {/* Opponent Crimson Header Half (clickable between rounds to scout Enemy Army) */}
          <button
            type="button"
            disabled={!canInspectArmies}
            onClick={() => openArmyOverview('ai', null)}
            className={`bg-gradient-to-l from-rose-700 via-red-600 to-rose-600 px-2 py-1 flex items-center gap-1.5 sm:gap-2 min-w-0 flex-row-reverse text-right pl-5 ${
              canInspectArmies ? 'pointer-events-auto cursor-pointer hover:brightness-110' : ''
            }`}
          >
            <div className="h-8 w-8 rounded-xl bg-slate-900/50 border-2 border-amber-300 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
              <UnitPortrait
                characterId={aiLeadId}
                evoLevel={aiLeadEvo}
                size={34}
              />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-xs sm:text-sm truncate text-white text-stroke-sm leading-tight">
                {aiArmy.name}
              </div>
              <div className="font-num text-[10px] sm:text-[11px] text-rose-100 font-extrabold leading-tight flex items-center justify-end gap-1">
                {postPhase === 'fighting' ? (
                  <span>{aliveCounts.ai} alive</span>
                ) : (
                  <>
                    <span>{enemyTotalUnits} units</span>
                    <span className="text-[9.5px] text-amber-200 underline decoration-amber-300/70">
                      Scout
                    </span>
                  </>
                )}
              </div>
            </div>
          </button>

          {/* Center Metallic VS Shield Badge */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-xl bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 border-2 border-amber-300 shadow-lg flex items-center justify-center">
            <span className="font-display font-bold text-amber-300 text-xs text-stroke-sm">
              VS
            </span>
          </div>
        </div>

        {/* Glossy Blue Player 5-Hearts (left), Live Battle Momentum + Timer (center), Red Opponent 5-Hearts (right) */}
        <div className="w-full flex items-center justify-between gap-2 px-2.5 mt-1">
          <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-950/45 backdrop-blur-[1px] px-2 py-0.5 rounded-full border border-sky-300/40 shrink-0">
            {Array.from({ length: maxPlayerHearts }, (_, i) => (
              <Heart
                key={i}
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.6)] ${
                  i < projectedPlayerLives
                    ? 'fill-sky-400 text-blue-950'
                    : 'fill-slate-800/80 text-slate-950'
                }`}
              />
            ))}
            {playerMainHeroHud && (
              <div className="ml-1 flex items-center gap-[2px]" role="img" aria-label={`Your Main Hero health: ${Math.round((playerMainHeroHud.hp / Math.max(1, playerMainHeroHud.maxHp)) * 100)} percent`} title={`Main Hero · ${playerMainHeroHud.hp.toLocaleString()} / ${playerMainHeroHud.maxHp.toLocaleString()} HP`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className={`h-3 w-1.5 skew-x-[-12deg] rounded-[2px] ${playerMainHeroHud.hp / Math.max(1, playerMainHeroHud.maxHp) * 5 > i ? 'bg-sky-300 shadow-[0_0_4px_rgba(125,211,252,0.8)]' : 'bg-slate-700'}`} />
                ))}
              </div>
            )}
          </div>

          {postPhase === 'fighting' && (
            <div className="flex-1 max-w-[230px] flex flex-col items-center gap-0.5">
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
                  <span className="px-1.5 py-0.5 rounded bg-orange-600 border border-amber-300 text-[8.5px] font-display uppercase tracking-wide text-amber-100 animate-pulse">
                    OVERTIME
                  </span>
                )}
              </div>
            </div>
          )}

          {storyBattle?.bossModifier && postPhase === 'fighting' && (
            <div className="hidden md:flex items-center gap-1 bg-rose-950/85 text-amber-200 border border-amber-300/70 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow shrink-0">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>{storyBattle.bossModifier.name}</span>
            </div>
          )}

          <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-950/45 backdrop-blur-[1px] px-2 py-0.5 rounded-full border border-rose-300/40 shrink-0">
            {Array.from({ length: maxAiHearts }, (_, i) => (
              <Heart
                key={i}
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.6)] ${
                  i < projectedAiLives
                    ? 'fill-rose-500 text-red-950'
                    : 'fill-slate-800/80 text-slate-950'
                }`}
              />
            ))}
            {aiMainHeroHud && (
              <div className="ml-1 flex items-center gap-[2px]" role="img" aria-label={`Opponent Main Hero health: ${Math.round((aiMainHeroHud.hp / Math.max(1, aiMainHeroHud.maxHp)) * 100)} percent`} title={`Opponent Main Hero · ${aiMainHeroHud.hp.toLocaleString()} / ${aiMainHeroHud.maxHp.toLocaleString()} HP`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className={`h-3 w-1.5 skew-x-[-12deg] rounded-[2px] ${aiMainHeroHud.hp / Math.max(1, aiMainHeroHud.maxHp) * 5 > i ? 'bg-rose-300 shadow-[0_0_4px_rgba(253,164,175,0.8)]' : 'bg-slate-700'}`} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* LIVE GIANT BOSS HEALTH, MULTI-PHASE, ENRAGE & TELEGRAPH WARNING BAR */}
        {postPhase === 'fighting' && bossHud && bossHud.alive && (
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
                style={{ width: `${Math.max(2, Math.min(100, (bossHud.hp / Math.max(1, bossHud.maxHp)) * 100))}%` }}
              />
              {/* Phase 2 (65%), Phase 3 (30%) & Enrage (20%) threshold markers */}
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

        {/* Main Hero health is kept out of the arena view; compact status indicators are handled in the battle HUD. */}

        {postPhase === 'fighting' && playerMainHeroHud && playerMainHeroAbility && !battleResult && (
          <div className="pointer-events-auto absolute bottom-[66px] left-1/2 z-20 flex w-[min(94vw,430px)] -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-amber-300/80 bg-slate-950/95 p-2 shadow-[0_4px_18px_rgba(0,0,0,0.55)]">
            <button
              type="button"
              disabled={playerMainHeroAbilityRequiresTroops || playerMainHeroHud.active1Cooldown > 0 || paused}
              onClick={() => {
                sound.playClick();
                const engine = engineRef.current;
                if (engine?.activateMainHeroActive(playerMainHeroHud.uid, 1)) {
                  setMainHeroHuds(engine.getMainHeroHudStates());
                }
              }}
              className="shrink-0 rounded-xl border-2 border-amber-200 bg-gradient-to-b from-amber-300 to-orange-500 px-3 py-2 text-[11px] font-black text-slate-950 shadow-[0_2px_0_#78350f] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {playerMainHeroAbilityRequiresTroops
                ? 'REQUIRES ENEMY TROOPS'
                : playerMainHeroHud.active1Cooldown > 0
                  ? `READY IN ${playerMainHeroHud.active1Cooldown.toFixed(1)}s`
                  : `CAST ${playerMainHeroAbility.name}`}
            </button>
            <span className="min-w-0 text-[10px] font-semibold leading-tight text-violet-100">
              {playerMainHeroAbility.description}
            </span>
          </div>
        )}

        {/* LIVE CHALLENGE MODE HUD (Time Limit / Survival Waves / Incoming Reinforcements) */}
        {postPhase === 'fighting' && challengeHud && (
          <div className="mt-1 inline-flex items-center gap-2 bg-slate-950/88 border-2 border-sky-400/80 text-white px-3 py-1 rounded-xl text-[11px] font-extrabold shadow-lg">
            {challengeHud.timeRemainingSec !== undefined ? (
              <>
                <Hourglass
                  className={`w-3.5 h-3.5 ${
                    challengeHud.timeRemainingSec <= 10
                      ? 'text-rose-400 animate-pulse'
                      : 'text-amber-300'
                  }`}
                />
                <span
                  className={`font-num ${
                    challengeHud.timeRemainingSec <= 10 ? 'text-rose-300' : 'text-amber-200'
                  }`}
                >
                  TIME LEFT: {Math.ceil(challengeHud.timeRemainingSec)}s
                </span>
              </>
            ) : challengeHud.currentWave !== undefined && challengeHud.totalWaves !== undefined ? (
              <>
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-200">
                  SURVIVAL · WAVE {challengeHud.currentWave}/{challengeHud.totalWaves}
                </span>
              </>
            ) : challengeHud.reinforcementsLeft !== undefined ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-orange-200">
                  REINFORCEMENTS LEFT: {challengeHud.reinforcementsLeft}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-amber-200">{challengeHud.title}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* 3 - 2 - 1 - FIGHT! High-Impact Fantasy Battle Intro Overlay */}
      {postPhase === 'fighting' && <BattleCountdownOverlay phase={countdown} />}

      {/* LIVE REWARD GROWTH + ENEMY SELECTION REVEAL BANNERS */}
      <AnimatePresence>
        {postPhase === 'animating' && (growthInfo || aiRevealBanner) && (
          <motion.div
            key="growth-banner"
            initial={{ opacity: 0, y: -18, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            className="absolute top-[98px] left-2 right-2 z-40 pointer-events-none flex flex-col items-center gap-1.5"
          >
            {aiRevealBanner && (
              <div className="bg-gradient-to-r from-rose-700 via-red-600 to-rose-700 border-2 border-amber-300 rounded-2xl px-4 py-1 shadow-[0_4px_14px_rgba(15,23,42,0.5)] flex items-center gap-1.5 text-white">
                <Swords className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="font-display font-bold text-xs sm:text-sm text-stroke-sm">
                  {aiRevealBanner}
                </span>
              </div>
            )}
            {growthInfo && (
              <div
                className={`bg-gradient-to-r ${BANNER_ACCENT[growthInfo.accent]} border-[2.5px] rounded-2xl px-4 sm:px-6 py-1.5 sm:py-2 shadow-[0_5px_0_rgba(15,23,42,0.5),0_10px_24px_rgba(15,23,42,0.35)] text-center max-w-md w-full`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-200 shrink-0" />
                  <span className="font-display font-bold text-sm sm:text-lg text-white text-stroke-sm leading-tight">
                    {growthInfo.headline}
                  </span>
                  <span className="bg-slate-950/75 text-amber-300 border border-amber-300/70 rounded-lg px-2 py-0.5 font-num font-bold text-xs sm:text-sm leading-none shrink-0">
                    {growthInfo.currentValue}/{growthInfo.targetValue}
                  </span>
                </div>
                <div className="text-[10px] sm:text-xs font-extrabold text-white/95 mt-0.5 leading-tight">
                  {growthInfo.subline}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* INTERACTIVE BOTTOM ARMY PANEL (Clean, responsive, zero right-edge clipping) */}
      <AnimatePresence>
        {(postPhase === 'reward' || postPhase === 'animating') && !isMatchEnding && (
          <motion.div
            key="live-squad-strip"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="absolute bottom-1.5 left-1.5 right-1.5 z-30 max-w-3xl mx-auto pointer-events-auto"
          >
            <ArmyRosterBar
              army={workingArmy}
              rosterIds={workingArmy.rosterIds}
              liveCounts={liveCounts}
              liveTopEvo={liveTopEvo}
              isAnimatingReward={postPhase === 'animating' && growthInfo !== null}
              activeTargetCharId={growthInfo ? (growthInfo.charId ?? '*') : null}
              onInspectUnit={(charId) => openArmyOverview('player', charId)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* RECURRING PRE-ROUND ARMY & UPGRADE PREVIEW DOCK (Before Round 2, Round 3, Round 4...)
          Keeps BOTH upgraded armies completely unobstructed on the battlefield while letting the
          player inspect round changes or open the full comparison modal before 3-2-1-FIGHT! */}
      <AnimatePresence>
        {postPhase === 'pre_round_preview' && !isMatchEnding && (
          <motion.div
            key="pre-round-preview-dock"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="absolute bottom-1.5 left-1.5 right-1.5 z-30 max-w-2xl mx-auto pointer-events-none flex flex-col gap-1.5"
          >
            {/* Expandable Compact Round N+1 Changes Summary Drawer (Pauses auto-start while open!) */}
            <AnimatePresence>
              {changesDrawerOpen && (
                <motion.div
                  key="round-changes-drawer"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.16 }}
                  className="pointer-events-auto rounded-2xl bg-slate-950/94 backdrop-blur-md border-2 border-amber-300/85 p-2.5 shadow-2xl text-white"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Player Round Upgrades */}
                    <div className="rounded-xl bg-blue-950/75 border border-sky-400/55 p-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-display font-bold text-sky-300 uppercase">
                          My New Upgrades (R{round + 1})
                        </span>
                        <span className="font-num text-[10px] font-extrabold text-emerald-300">
                          {liveTotalUnits} total
                          {playerChanges && playerChanges.totalUnitsDelta > 0
                            ? ` (+${playerChanges.totalUnitsDelta})`
                            : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {playerRoundPicks.map((c, idx) => (
                          <button
                            key={`${c.id}_${idx}`}
                            type="button"
                            onClick={() => openArmyOverview('player', c.characterId ?? null)}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-900/90 border border-sky-400/50 text-sky-100 hover:brightness-115 cursor-pointer"
                          >
                            {c.title}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Enemy Round Upgrades */}
                    <div className="rounded-xl bg-rose-950/75 border border-rose-400/55 p-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-display font-bold text-rose-300 uppercase truncate">
                          {workingAiArmy.name} Upgrades (R{round + 1})
                        </span>
                        <span className="font-num text-[10px] font-extrabold text-amber-300 shrink-0">
                          {enemyTotalUnits} total
                          {aiChanges && aiChanges.totalUnitsDelta > 0
                            ? ` (+${aiChanges.totalUnitsDelta})`
                            : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {aiRoundPicks.map((c, idx) => (
                          <button
                            key={`${c.id}_${idx}`}
                            type="button"
                            onClick={() => openArmyOverview('ai', c.characterId ?? null)}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-900/90 border border-rose-400/55 text-rose-100 hover:brightness-115 cursor-pointer"
                          >
                            {c.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Slim Single-Row Pre-Round Preview Bar (Below battlefield safe zone!) */}
            <div className="pointer-events-auto w-full rounded-2xl bg-slate-950/90 backdrop-blur-sm border-2 border-emerald-400/75 px-2 py-1.5 shadow-xl flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setChangesDrawerOpen((open) => !open);
                }}
                className={`h-10 px-2.5 sm:px-3 rounded-xl border-2 font-display font-bold text-[11px] sm:text-xs flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all ${
                  changesDrawerOpen
                    ? 'bg-amber-400 border-slate-950 text-slate-950'
                    : 'bg-slate-800/95 hover:bg-slate-700 border-slate-600 text-amber-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Changes</span>
                {changesDrawerOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => openArmyOverview('ai', null)}
                className="h-10 px-2.5 sm:px-3 rounded-xl bg-blue-700/95 hover:bg-blue-600 border-2 border-sky-300/80 font-display font-bold text-[11px] sm:text-xs text-white flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all"
              >
                <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Compare</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  commitNextRound();
                }}
                className="btn-game-gold flex-1 h-10 px-3 rounded-xl font-display font-bold text-xs sm:text-sm text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-4 h-4 stroke-[2.5] shrink-0" />
                <span>
                  {armyOverviewOpen || changesDrawerOpen
                    ? `START ROUND ${round + 1}`
                    : `ROUND ${round + 1} IN ${Math.max(1, Math.ceil(previewCountdownMs / 1000))}s`}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Fantasy Control Bar (Sound/Home left, Wood-and-Gold Round Bar center, Pause right) */}
      {postPhase === 'fighting' && !battleResult && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 max-w-3xl mx-auto flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onToggleSound();
              }}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="h-11 w-11 rounded-2xl bg-gradient-to-b from-sky-200 to-sky-400 border-2 border-slate-900 text-slate-950 flex items-center justify-center shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5"
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onExitToHome();
              }}
              aria-label="Leave match"
              className="h-11 w-11 sm:w-auto sm:px-3 rounded-2xl bg-slate-900/90 hover:bg-slate-900 border-2 border-amber-300/70 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </button>
          </div>

          {/* Carved Wood-and-Gold Center Round Progress Bar */}
          <div className="flex-1 max-w-[210px] sm:max-w-[260px] bg-gradient-to-b from-amber-800 via-amber-900 to-amber-950 border-2 border-amber-300 rounded-2xl px-2.5 py-1 shadow-[0_4px_0_#451a03] flex flex-col items-center">
            <div className="font-display font-bold text-[11px] sm:text-xs text-amber-100 leading-none mb-1">
              Round {round}
            </div>
            <div className="w-full flex items-center gap-1.5">
              <Hourglass className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <div className="flex-1 h-2.5 rounded-full bg-slate-950/80 border border-amber-400/50 overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 transition-all duration-300"
                  style={{
                    width: `${Math.max(
                      12,
                      Math.min(
                        100,
                        aliveCounts.player + aliveCounts.ai > 0
                          ? (aliveCounts.player / (aliveCounts.player + aliveCounts.ai)) * 100
                          : 50
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Glossy 1x / 2x / 3x Speed + Golden Pause Buttons */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPaused((p) => !p);
              }}
              aria-label={paused ? 'Resume battle' : 'Pause battle'}
              className="h-11 w-11 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 border-2 border-slate-900 text-slate-950 flex items-center justify-center shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5"
            >
              {paused ? <Play className="w-5 h-5 fill-slate-950" /> : <Pause className="w-5 h-5" />}
            </button>
          </div>
        </div>
      )}

      {/* Paused Overlay */}
      {paused && postPhase === 'fighting' && !battleResult && (
        <div className="absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl game-card-frame p-6 max-w-xs w-full text-center space-y-4">
            <h2 className="font-display font-bold text-2xl text-slate-900">Battle Paused</h2>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setPaused(false);
              }}
              className="btn-game-gold w-full py-3 rounded-2xl font-display font-bold text-lg text-slate-950 cursor-pointer"
            >
              Resume Battle
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onExitToHome();
              }}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-700 cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      )}

      {/* UPPER-MIDDLE REWARD OVERLAY (Player's Live Army stays at the bottom!) */}
      <AnimatePresence>
        {battleResult && !isMatchEnding && postPhase === 'reward' && rewardCards && (
          <RewardScreen
            round={round}
            rewardStep={rewardStep}
            totalSteps={4}
            battleStats={battleResult}
            cards={rewardCards}
            playerArmy={workingArmy}
            aiName={aiArmy.name}
            locked={rewardLockRef.current}
            topSafeOffset={94}
            onSelectReward={handleSelectRewardCard}
          />
        )}
      </AnimatePresence>

      {/* Match-Ending Result Modal (only when a side reaches 0 lives) */}
      {battleResult && isMatchEnding && (
        <div className="absolute inset-0 z-40 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl game-card-frame p-5 sm:p-6 max-w-sm w-full text-center space-y-4">
            <div
              className={`inline-block px-5 py-1.5 rounded-2xl font-display font-bold text-2xl sm:text-3xl text-white text-stroke-sm ${
                projectedAiLives <= 0
                  ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-emerald-900'
                  : 'bg-gradient-to-b from-rose-500 to-red-700 border-2 border-red-950'
              }`}
            >
              {projectedAiLives <= 0
                ? 'MATCH VICTORY!'
                : battleResult.timedOut
                ? 'TIME UP — DEFEAT'
                : 'MATCH DEFEAT'}
            </div>

            <div className="grid grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-left">
              <div>
                <div className="text-[11px] font-bold text-sky-700">{playerArmy.name}</div>
                <div className="font-num text-sm font-bold text-slate-900 mt-0.5">
                  {battleResult.playerSurvivors}/{battleResult.playerStartUnits} Survived
                </div>
                <div className="font-num text-xs text-slate-500">
                  {battleResult.damageDealtByPlayer.toLocaleString()} DMG
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-bold text-rose-700">{aiArmy.name}</div>
                <div className="font-num text-sm font-bold text-slate-900 mt-0.5">
                  {battleResult.aiSurvivors}/{battleResult.aiStartUnits} Survived
                </div>
                <div className="font-num text-xs text-slate-500">
                  {battleResult.damageDealtByAi.toLocaleString()} DMG
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-6 text-xs font-bold text-slate-700">
              <div className="flex items-center gap-1">
                <Shield className="w-4 h-4 text-blue-600" />
                <span>You:</span>
                <span className="font-num text-slate-900">{projectedPlayerLives} ❤️</span>
              </div>
              <div className="flex items-center gap-1">
                <span>AI:</span>
                <span className="font-num text-slate-900">{projectedAiLives} ❤️</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playDraftPick();
                onMatchEnded(battleResult);
              }}
              className="btn-game-gold w-full py-3.5 rounded-2xl font-display font-bold text-xl text-slate-950 cursor-pointer"
            >
              View Match Summary
            </button>
          </div>
        </div>
      )}
      {/* Between-Round & Pre-Round My Army & Enemy Army Intelligence Overview Modal */}
      {armyOverviewOpen && (
        <ArmyOverviewModal
          round={postPhase === 'pre_round_preview' ? round + 1 : round}
          playerArmy={workingArmy}
          aiArmy={workingAiArmy}
          initialTab={armyOverviewTab}
          highlightCharacterId={selectedInspectCharId}
          storyBattle={storyBattle}
          playerChanges={playerChanges}
          aiChanges={aiChanges}
          titleText={
            postPhase === 'pre_round_preview'
              ? `Round ${round + 1} Pre-Battle Army Comparison`
              : `Between-Round Army Intelligence · Round ${round}`
          }
          subtitleText={`Inspect both armies' troops, levels, unlocked abilities, and newly selected upgrades before Round ${round + 1}.`}
          closeLabel={
            postPhase === 'pre_round_preview'
              ? `Back to Round ${round + 1} Preview`
              : 'Back to Rewards'
          }
          onClose={() => setArmyOverviewOpen(false)}
        />
      )}
    </div>
  );
};
