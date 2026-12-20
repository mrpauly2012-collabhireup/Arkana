import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Flame,
  X,
  Sparkles,
  Sword,
  Swords,
} from 'lucide-react';
import {
  ArenaBiomeTheme,
  ArenaViewportInsets,
  computeArenaTransform,
  renderBattleCanvas,
} from '../game/arenaRenderer';
import { preloadSquadBattleSprites } from '../game/characterSprites';
import {
  createLiveDraftStage,
  GrowthProgressInfo,
  LiveArmyStage,
  queueLiveFormationDualSpawn,
  queueLiveRewardAnimation,
  repositionStageToPreBattle,
  stepLiveArmyStage,
} from '../game/combatEngine';
import {
  addDraftedCharacter,
  applyRewardToArmy,
  applyStartingFormationPick,
  chooseAiStartingFormationPick,
  generateDraftOffer,
  generateRewardOffer,
  generateStartingFormationOffer,
  getRewardCardSignature,
  getTotalUnitCount,
  pickNextAiDraftUnit,
} from '../game/matchManager';
import { CHARACTER_MAP, FACTION_META, RARITY_META } from '../game/roster';
import { sound } from '../game/sound';
import {
  ArmyState,
  CharacterDef,
  CosmeticId,
  RareCampaignCardId,
  RewardCard,
  StartingFormationOption,
  StoryBattleNode,
} from '../game/types';
import { ArmyOverviewModal } from './ArmyOverviewModal';
import { ArmyRosterBar } from './ArmyRosterBar';
import { GoldDiamondsBar, RoleCartoonIcon, StarLevelBadge } from './CartoonUnitCard';
import { RewardScreen } from './RewardScreen';
import { UnitPortrait } from './UnitPortrait';

interface DraftScreenProps {
  /** 'draft' = Play Battle Draft Mode (4 raw picks + visible AI draft -> Round 1 with NO pre-rewards); 'story' = Story Mode starting formation flow */
  mode: 'draft' | 'story';
  playerArmy: ArmyState;
  aiArmy: ArmyState;
  playerRosterIds: string[];
  aiRosterIds: string[];
  playerLives: number;
  aiLives: number;
  storyBattle?: StoryBattleNode | null;
  playerCosmeticId?: CosmeticId;
  unlockedAbilities?: string[];
  unlockedRareCards?: RareCampaignCardId[];
  eligibleOwnedUnitIds?: string[];
  onCompletePreBattle: (finalPlayerArmy: ArmyState, finalAiArmy: ArmyState) => void;
  onCancelToHome: () => void;
}

type SetupPhase =
  | 'draft_pick'
  | 'deploying'
  | 'teams_confirmed'
  | 'pre_reward'
  | 'pre_reward_animating'
  | 'ready_for_battle';

const DraftLifeIndicator: React.FC<{ active: boolean; team: 'player' | 'ai' }> = ({ active, team }) => {
  if (!active) {
    return <X className="h-4 w-4 text-rose-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" strokeWidth={3.5} />;
  }
  return (
    <span className="relative inline-flex h-4 w-4 items-center justify-center">
      <Flame className="absolute h-4 w-4 fill-orange-500/70 text-amber-300 drop-shadow-[0_0_3px_rgba(251,146,60,0.9)]" />
      <Sword className={`relative z-10 h-3.5 w-3.5 ${team === 'player' ? 'text-sky-100' : 'text-rose-100'} drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]`} strokeWidth={2.8} />
    </span>
  );
};

const BANNER_ACCENT: Record<GrowthProgressInfo['accent'], string> = {
  emerald: 'from-emerald-500 via-teal-500 to-emerald-600 border-emerald-950',
  sky: 'from-sky-500 via-blue-500 to-indigo-600 border-blue-950',
  amber: 'from-amber-400 via-orange-500 to-amber-600 border-amber-950',
  purple: 'from-fuchsia-500 via-purple-600 to-indigo-700 border-purple-950',
  rose: 'from-rose-500 via-pink-500 to-red-600 border-rose-950',
};

export const DraftScreen: React.FC<DraftScreenProps> = ({
  mode,
  playerArmy: initialPlayerArmy,
  aiArmy: initialAiArmy,
  playerRosterIds,
  aiRosterIds,
  playerLives,
  aiLives,
  storyBattle,
  playerCosmeticId = 'none',
  unlockedAbilities = [],
  unlockedRareCards = [],
  eligibleOwnedUnitIds = [],
  onCompletePreBattle,
  onCancelToHome,
}) => {
  const isDraftMode = mode === 'draft';
  const totalPicks = isDraftMode ? 4 : 3;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<LiveArmyStage | null>(null);
  const actionLockRef = useRef(false);
  const autoLaunchTriggeredRef = useRef(false);
  const usedRewardSigsRef = useRef<Set<string>>(new Set());
  const recentRewardTypesRef = useRef<RewardCard['type'][]>([]);
  const timersRef = useRef<number[]>([]);
  const cosmeticRef = useRef<CosmeticId>(playerCosmeticId);
  cosmeticRef.current = playerCosmeticId;
  const storyRegionRef = useRef<ArenaBiomeTheme>(storyBattle?.regionId ?? 'kingdoms_realm');
  storyRegionRef.current = storyBattle?.regionId ?? 'kingdoms_realm';
  const onCompletePreBattleRef = useRef(onCompletePreBattle);
  onCompletePreBattleRef.current = onCompletePreBattle;

  // Warm combat animation strips with exact team outline variants while drafting
  useEffect(() => {
    preloadSquadBattleSprites(playerRosterIds, 'player');
    preloadSquadBattleSprites(
      [
        ...aiRosterIds,
        ...(storyBattle?.bossEntity ? [storyBattle.bossEntity.characterId] : []),
      ],
      'ai'
    );
  }, [playerRosterIds, aiRosterIds, storyBattle]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  });

  // Live armies (both start at 0 units on the battlefield!)
  const [workingPlayerArmy, setWorkingPlayerArmy] = useState<ArmyState>(initialPlayerArmy);
  const [workingAiArmy, setWorkingAiArmy] = useState<ArmyState>(initialAiArmy);

  const [setupPhase, setSetupPhase] = useState<SetupPhase>('draft_pick');
  const [pickStep, setPickStep] = useState<number>(0);

  // Draft Mode offer (3 random heroes from the 24-unit pool)
  const [draftModeOffer, setDraftModeOffer] = useState<CharacterDef[]>(() =>
    isDraftMode ? generateDraftOffer([]) : []
  );

  // Story Mode starting formation offer (3 options from the 4-unit roster)
  const [storyFormationOffer, setStoryFormationOffer] = useState<StartingFormationOption[]>(() =>
    !isDraftMode ? generateStartingFormationOffer(initialPlayerArmy, playerRosterIds, 0, 1) : []
  );

  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [peekingBoard, setPeekingBoard] = useState(false);

  // Visible selection feedback banners & live enemy drafting state
  const [playerBanner, setPlayerBanner] = useState<string | null>(null);
  const [enemyRevealBanner, setEnemyRevealBanner] = useState<string | null>(null);
  const [aiIsActivelyPicking, setAiIsActivelyPicking] = useState(false);
  const [livePlayerCount, setLivePlayerCount] = useState<number>(() =>
    getTotalUnitCount(initialPlayerArmy)
  );
  const [liveAiCount, setLiveAiCount] = useState<number>(() => getTotalUnitCount(initialAiArmy));
  const [liveCounts, setLiveCounts] = useState<Record<string, number>>({});
  const [liveTopEvo, setLiveTopEvo] = useState<Record<string, number>>({});

  // Story Mode Pre-Round 1 Reward Phase state (NEVER entered in Draft Mode!)
  const [rewardStep, setRewardStep] = useState<1 | 2 | 3>(1);
  const [rewardCards, setRewardCards] = useState<RewardCard[] | null>(null);
  const [growthInfo, setGrowthInfo] = useState<GrowthProgressInfo | null>(null);

  // Army Comparison Modal (available during drafting & Story Mode setup)
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [overviewTab, setOverviewTab] = useState<'player' | 'ai'>('player');
  const [inspectCharId, setInspectCharId] = useState<string | null>(null);

  const isDraftPreBattle = isDraftMode && setupPhase === 'teams_confirmed';

  // Keep top & bottom safe camera insets tightly matched to active HUD chrome so neither
  // top enemy bar nor bottom controls ever overlap battlefield units on mobile or desktop.
  const viewportInsets = useMemo<ArenaViewportInsets>(() => {
    const isWideViewport = viewport.w >= 640 && viewport.w >= viewport.h * 0.82;
    if (isDraftPreBattle) {
      return isWideViewport ? { top: 68, bottom: 40 } : { top: 88, bottom: 52 };
    }
    if (isDraftMode) {
      return isWideViewport ? { top: 72, bottom: 44 } : { top: 134, bottom: 88 };
    }
    return isWideViewport ? { top: 72, bottom: 44 } : { top: 92, bottom: 88 };
  }, [isDraftMode, isDraftPreBattle, viewport.w, viewport.h]);

  const viewportInsetsRef = useRef<ArenaViewportInsets>(viewportInsets);
  viewportInsetsRef.current = viewportInsets;

  // Reset stage cleanly whenever a new match begins
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    stageRef.current = createLiveDraftStage(initialAiArmy, initialPlayerArmy);
    setWorkingPlayerArmy(initialPlayerArmy);
    setWorkingAiArmy(initialAiArmy);
    setSetupPhase('draft_pick');
    setPickStep(0);
    setDraftModeOffer(isDraftMode ? generateDraftOffer([]) : []);
    setStoryFormationOffer(
      !isDraftMode ? generateStartingFormationOffer(initialPlayerArmy, playerRosterIds, 0, 1) : []
    );
    setPickedOptionId(null);
    setPeekingBoard(false);
    setOverviewOpen(false);
    setPlayerBanner(null);
    setEnemyRevealBanner(null);
    setAiIsActivelyPicking(false);
    setLivePlayerCount(getTotalUnitCount(initialPlayerArmy));
    setLiveAiCount(getTotalUnitCount(initialAiArmy));
    setLiveCounts({});
    setLiveTopEvo({});
    setRewardStep(1);
    setRewardCards(null);
    setGrowthInfo(null);
    usedRewardSigsRef.current = new Set();
    actionLockRef.current = false;
    autoLaunchTriggeredRef.current = false;
  }, [initialPlayerArmy, initialAiArmy, playerRosterIds, isDraftMode]);

  // 60fps Live Floating Island Battlefield Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTime = performance.now();
    let visualTime = 0;

    const handleResize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const isMobile = window.innerWidth < 768;
      const rawDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.45 : 2);
      const maxPixels = isMobile ? 1_050_000 : 2_000_000;
      const dpr = Math.min(rawDpr, Math.sqrt(maxPixels / Math.max(1, w * h)));
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      setViewport({ w, h });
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
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      visualTime += dt;

      const stage = stageRef.current;
      if (stage) {
        stepLiveArmyStage(stage, dt);
        const parent = canvas.parentElement;
        const w = parent ? parent.clientWidth : window.innerWidth;
        const h = parent ? parent.clientHeight : window.innerHeight;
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
          viewportInsetsRef.current,
          { biomeTheme: storyRegionRef.current, isLiveCombat: false }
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
  }, []);

  const cardLayout = useMemo(() => {
    const tr = computeArenaTransform(viewport.w, viewport.h, viewportInsets);
    const hudSafeTop = (viewportInsets.top ?? 96) + 6;
    const headerReserve = 40;
    // Frame 3-card tray cleanly in the open middle corridor between enlarged Enemy rows (feet<=252) and Player rows (heads>=595)
    const enemyBottomPx = tr.offsetY + 258 * tr.scale;
    const playerTopPx = tr.offsetY + 592 * tr.scale;
    const topBoundary = Math.max(hudSafeTop, enemyBottomPx);
    const availableForCards = Math.max(152, playerTopPx - 8 - topBoundary - headerReserve);

    // Keep the three choices compact and lifted so more of both live formations remain visible.
    const idealHeight = viewport.w < 640 ? 160 : 184;
    const cardHeight = Math.round(Math.max(144, Math.min(idealHeight, availableForCards)));
    const extraSpace = Math.max(0, availableForCards - cardHeight);
    const trayTop = Math.round(topBoundary + extraSpace * 0.08);

    return {
      trayTop,
      cardHeight,
      isCompact: cardHeight < 204,
    };
  }, [viewport, viewportInsets]);

  /**
   * DRAFT MODE: Player picks 1 of 3 raw random heroes (Pick 1/4 -> 4/4).
   * Player's raw Lv.1 squad deploys onto the bottom half AND the Enemy AI visibly
   * drafts its own raw Lv.1 unit using existing AI draft rules, deploying one-by-one on top!
   */
  const handlePickDraftModeUnit = (char: CharacterDef) => {
    if (!isDraftMode || actionLockRef.current || setupPhase !== 'draft_pick' || peekingBoard) {
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;

    actionLockRef.current = true;
    sound.playDraftPick();
    setPickedOptionId(char.id);

    // Raw Lv.1 unit selection — NO rewards, NO upgrades, NO pre-battle enhancements!
    const rawAdded = addDraftedCharacter(workingPlayerArmy, char.id, undefined, true);
    const nextPlayerArmy: ArmyState = {
      ...rawAdded,
      rosterIds: rawAdded.squads.map((s) => s.characterId),
    };

    // Enemy AI visibly drafts its next raw Lv.1 unit using existing balanced AI draft logic
    const aiPickResult = pickNextAiDraftUnit(workingAiArmy);
    const nextAiArmy = aiPickResult ? aiPickResult.updatedArmy : workingAiArmy;
    const aiPickedDef = aiPickResult ? aiPickResult.pickedDef : null;

    const currentStep = pickStep;

    const t1 = window.setTimeout(() => {
      setSetupPhase('deploying');
      setAiIsActivelyPicking(true);
      setPlayerBanner(`Drafted ${char.name} ×${char.baseQuantity} (Raw Lv.1)`);
      setEnemyRevealBanner(`${workingAiArmy.name} is drafting Pick ${currentStep + 1}/4...`);

      queueLiveFormationDualSpawn(
        stage,
        nextPlayerArmy,
        char.id,
        aiPickedDef ? nextAiArmy : null,
        aiPickedDef ? aiPickedDef.id : null,
        {
          onPlayerUnitSpawned: (totalPlayer, _name, idx) => {
            setLivePlayerCount(totalPlayer);
            sound.playUnitPop(idx);
          },
          onAiReveal: (aiUnitName, addedCount) => {
            setEnemyRevealBanner(
              `${workingAiArmy.name} drafted ${aiUnitName} ×${addedCount}! (${currentStep + 1}/4)`
            );
            setWorkingAiArmy(nextAiArmy);
            sound.playClick();
          },
          onAiUnitSpawned: (totalAi, _name, idx) => {
            setLiveAiCount(totalAi);
            sound.playUnitPop(idx);
          },
          onComplete: () => {
            setWorkingPlayerArmy(nextPlayerArmy);
            setWorkingAiArmy(nextAiArmy);
            setLivePlayerCount(getTotalUnitCount(nextPlayerArmy));
            setLiveAiCount(getTotalUnitCount(nextAiArmy));

            const counts: Record<string, number> = {};
            const evos: Record<string, number> = {};
            for (const sq of nextPlayerArmy.squads) {
              counts[sq.characterId] = sq.unitLevels.length;
              evos[sq.characterId] = Math.max(1, ...sq.unitLevels);
            }
            setLiveCounts(counts);
            setLiveTopEvo(evos);

            setAiIsActivelyPicking(false);
            setPlayerBanner(null);
            setEnemyRevealBanner(null);
            setPickedOptionId(null);

            if (currentStep + 1 < 4) {
              const nextStep = currentStep + 1;
              const draftedIds = nextPlayerArmy.squads.map((s) => s.characterId);
              setPickStep(nextStep);
              setDraftModeOffer(generateDraftOffer(draftedIds));
              actionLockRef.current = false;
              setSetupPhase('draft_pick');
            } else {
              // Both 4/4 raw Lv.1 armies drafted! Reveal both complete formations face-to-face
              // on the unobstructed battlefield, then automatically start Round 1 (3-2-1-FIGHT!)
              // with zero manual button clicks or pre-battle rewards!
              repositionStageToPreBattle(stage, nextPlayerArmy, nextAiArmy);
              setOverviewOpen(false);
              setSetupPhase('teams_confirmed');

              if (!autoLaunchTriggeredRef.current) {
                const autoStartTimer = window.setTimeout(() => {
                  if (autoLaunchTriggeredRef.current) return;
                  autoLaunchTriggeredRef.current = true;
                  onCompletePreBattleRef.current(nextPlayerArmy, nextAiArmy);
                }, 950);
                timersRef.current.push(autoStartTimer);
              }
            }
          },
        }
      );
    }, 170);
    timersRef.current.push(t1);
  };

  /**
   * STORY MODE: Player selects 1 of 3 starting formation options from their 4-unit Story roster,
   * while the Story Commander visibly deploys its starting units alongside.
   */
  const handleSelectStoryFormationOption = (option: StartingFormationOption) => {
    if (isDraftMode || actionLockRef.current || setupPhase !== 'draft_pick' || peekingBoard) {
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;

    const def = CHARACTER_MAP[option.characterId];
    if (!def) return;

    actionLockRef.current = true;
    sound.playDraftPick();
    setPickedOptionId(option.characterId);

    const nextPlayerArmy = applyStartingFormationPick(
      workingPlayerArmy,
      option,
      unlockedAbilities
    );

    const aiStartEvo = storyBattle ? Math.max(1, storyBattle.enemyStartEvo) : 1;
    const aiPick = chooseAiStartingFormationPick(workingAiArmy, aiRosterIds, pickStep, aiStartEvo);
    const nextAiArmy = aiPick ? applyStartingFormationPick(workingAiArmy, aiPick) : workingAiArmy;

    const currentStep = pickStep;

    const t1 = window.setTimeout(() => {
      setSetupPhase('deploying');
      setAiIsActivelyPicking(true);
      setPlayerBanner(
        option.action === 'deploy'
          ? `Deploying ${def.name} ×${option.amount}...`
          : `Reinforcing ${def.name} +${option.amount}...`
      );
      setEnemyRevealBanner(`${workingAiArmy.name} is selecting a starting unit...`);

      queueLiveFormationDualSpawn(
        stage,
        nextPlayerArmy,
        option.characterId,
        aiPick ? nextAiArmy : null,
        aiPick ? aiPick.characterId : null,
        {
          onPlayerUnitSpawned: (totalPlayer, _name, idx) => {
            setLivePlayerCount(totalPlayer);
            sound.playUnitPop(idx);
          },
          onAiReveal: (aiUnitName, addedCount, isReinforce) => {
            setEnemyRevealBanner(
              isReinforce
                ? `${workingAiArmy.name} reinforced ${aiUnitName} +${addedCount}!`
                : `${workingAiArmy.name} deployed ${aiUnitName} ×${addedCount}!`
            );
            setWorkingAiArmy(nextAiArmy);
            sound.playClick();
          },
          onAiUnitSpawned: (totalAi, _name, idx) => {
            setLiveAiCount(totalAi);
            sound.playUnitPop(idx);
          },
          onComplete: () => {
            setWorkingPlayerArmy(nextPlayerArmy);
            setWorkingAiArmy(nextAiArmy);
            setLivePlayerCount(getTotalUnitCount(nextPlayerArmy));
            setLiveAiCount(getTotalUnitCount(nextAiArmy));

            const counts: Record<string, number> = {};
            const evos: Record<string, number> = {};
            for (const sq of nextPlayerArmy.squads) {
              counts[sq.characterId] = sq.unitLevels.length;
              evos[sq.characterId] = Math.max(1, ...sq.unitLevels);
            }
            setLiveCounts(counts);
            setLiveTopEvo(evos);

            setAiIsActivelyPicking(false);
            setPlayerBanner(null);
            setEnemyRevealBanner(null);
            setPickedOptionId(null);

            if (currentStep + 1 < 3) {
              const nextStep = currentStep + 1;
              setPickStep(nextStep);
              setStoryFormationOffer(
                generateStartingFormationOffer(nextPlayerArmy, playerRosterIds, nextStep, 1)
              );
              actionLockRef.current = false;
              setSetupPhase('draft_pick');
            } else {
              sound.playCountdown(false);
              actionLockRef.current = false;
              setSetupPhase('teams_confirmed');
            }
          },
        }
      );
    }, 170);
    timersRef.current.push(t1);
  };

  /**
   * STORY MODE ONLY: Starts Pre-Round 1 Rewards (never called in Draft Mode).
   */
  const handleStartStoryPreRewards = () => {
    if (isDraftMode) return;
    sound.playDraftPick();
    const used = new Set<string>();
    const firstOffer = generateRewardOffer(workingPlayerArmy, 1, 0, used, {
      unlockedRareCards: storyBattle ? unlockedRareCards : undefined,
      eligibleOwnedUnitIds,
      recentRewardTypes: recentRewardTypesRef.current,
      allowReserveRecruit: false,
      maxActiveSquads: 6,
    });
    firstOffer.forEach((c) => used.add(getRewardCardSignature(c)));
    recentRewardTypesRef.current = firstOffer.map((c) => c.type);
    usedRewardSigsRef.current = used;

    setRewardStep(1);
    setRewardCards(firstOffer);
    actionLockRef.current = false;
    setSetupPhase('pre_reward');
  };

  /**
   * STORY MODE ONLY: Picks 1 of 3 Pre-Round 1 rewards.
   */
  const handleSelectStoryPreRewardCard = (card: RewardCard, targetCharacterId?: string) => {
    if (isDraftMode || actionLockRef.current || setupPhase !== 'pre_reward') return;
    const stage = stageRef.current;
    if (!stage) return;

    actionLockRef.current = true;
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
    const updatedPlayer = applyRewardToArmy(workingPlayerArmy, card, targetCharacterId);
    setWorkingPlayerArmy(updatedPlayer);
    setSetupPhase('pre_reward_animating');

    queueLiveRewardAnimation(stage, updatedPlayer, resolvedCard, {
      onProgress: (info, counts, topEvo) => {
        setGrowthInfo(info);
        setLiveCounts(counts);
        setLiveTopEvo(topEvo);
        const total = Object.values(counts).reduce((s, n) => s + n, 0);
        setLivePlayerCount(total);
      },
      onUnitPop: (idx) => sound.playUnitPop(idx),
      onEvolve: (idx) => sound.playEvolve(idx),
      onComplete: () => {
        setGrowthInfo(null);
        setLivePlayerCount(getTotalUnitCount(updatedPlayer));

        if (currentStep < 3) {
          const nextStep = (currentStep + 1) as 2 | 3;
          const nextOffer = generateRewardOffer(
            updatedPlayer,
            1,
            nextStep - 1,
            usedRewardSigsRef.current,
            {
              unlockedRareCards: storyBattle ? unlockedRareCards : undefined,
              eligibleOwnedUnitIds,
              recentRewardTypes: recentRewardTypesRef.current,
              allowReserveRecruit: false,
              maxActiveSquads: 6,
            }
          );
          nextOffer.forEach((c) => usedRewardSigsRef.current.add(getRewardCardSignature(c)));
          recentRewardTypesRef.current = nextOffer.map((c) => c.type);
          setRewardStep(nextStep);
          setRewardCards(nextOffer);
          actionLockRef.current = false;
          setSetupPhase('pre_reward');
        } else {
          setRewardCards(null);
          actionLockRef.current = false;
          sound.playCountdown(false);
          setSetupPhase('ready_for_battle');
        }
      },
    });
  };

  const openOverview = (tab: 'player' | 'ai', charId: string | null = null) => {
    sound.playClick();
    setOverviewTab(tab);
    setInspectCharId(charId);
    setOverviewOpen(true);
  };

  const playerLeadId =
    workingPlayerArmy.squads[0]?.characterId ?? playerRosterIds[0] ?? 'stoneguard';
  const aiLeadId =
    storyBattle?.commanderPortraitId ??
    workingAiArmy.squads[0]?.characterId ??
    aiRosterIds[0] ??
    'dread_reaver';
  const aiLeadEvo =
    storyBattle?.commanderPortraitEvo ??
    Math.max(1, ...(workingAiArmy.squads[0]?.unitLevels ?? [1]));
  const maxPlayerHearts = storyBattle?.playerLives ?? 5;
  const maxAiHearts = storyBattle?.enemyLives ?? 5;

  const isPickingStage = setupPhase === 'draft_pick' || setupPhase === 'deploying';
  const aiDraftedCount = workingAiArmy.squads.length;
  const aiDraftDone = isDraftMode ? aiDraftedCount >= 4 : setupPhase !== 'draft_pick' && setupPhase !== 'deploying';

  const ribbonStepText = isDraftMode
    ? isDraftPreBattle
      ? 'DRAFT COMPLETE · RAW LV.1'
      : `DRAFT MODE · PICK ${Math.min(4, pickStep + 1)}/4`
    : setupPhase === 'draft_pick' || setupPhase === 'deploying'
      ? `STARTING TEAM · PICK ${Math.min(3, pickStep + 1)}/3`
      : setupPhase === 'teams_confirmed'
        ? 'STARTING TEAMS CONFIRMED'
        : setupPhase === 'pre_reward' || setupPhase === 'pre_reward_animating'
          ? `ROUND 1 REWARDS · ${rewardStep}/3`
          : 'READY FOR ROUND 1!';

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-sky-400 select-none">
      {/* LIVE FLOATING ISLAND BATTLEFIELD CANVAS */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* TOP BATTLE-STYLE DRAFT HUD */}
      <div className="absolute top-1 left-1.5 right-1.5 z-50 max-w-3xl mx-auto pointer-events-none flex flex-col items-center">
        {/* Compact Phase Progress / Unobtrusive Draft Complete Indicator */}
        <div
          className={`mb-[-6px] z-20 px-3.5 py-1 rounded-full border-2 border-[#ffe6a0] shadow-[0_3px_0_#09091f,0_0_16px_rgba(171,117,255,0.38)] flex items-center gap-1.5 ${
            isDraftPreBattle
              ? 'bg-gradient-to-b from-[#7952c5] via-[#50318e] to-[#24164f]'
              : 'bg-gradient-to-b from-[#59429e] via-[#39256f] to-[#191337]'
          }`}
        >
          {isDraftPreBattle && <Check className="w-3 h-3 text-white stroke-[3] shrink-0" />}
          <span className="font-display font-bold text-[10.5px] sm:text-xs tracking-wider text-white text-stroke-sm">
            {ribbonStepText}
          </span>
          {isPickingStage && (
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPicks }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 w-2.5 rounded-full border border-[#100b2d] transition-all ${
                    idx < pickStep
                      ? 'bg-[#f6d77e] shadow-[0_0_6px_rgba(255,222,140,0.8)]'
                      : idx === pickStep
                        ? 'bg-[#b98cff] scale-115 shadow-[0_0_7px_rgba(185,140,255,0.9)]'
                        : 'bg-[#100b2d]/75'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Royal ARKANA player vs opponent header (both sides remain clickable to inspect armies) */}
        <div className="relative w-full grid grid-cols-2 items-stretch rounded-[20px] border-[2.5px] border-[#f1cf7d] bg-[#100d32] shadow-[0_4px_0_rgba(8,7,28,0.72),0_9px_22px_rgba(8,7,28,0.38),inset_0_1px_0_rgba(255,244,194,0.35)] overflow-hidden">
          <div className="bg-gradient-to-r from-[#4b328e] via-[#30205f] to-[#21183f] px-2 sm:px-3 py-1.5 flex items-center gap-1.5 sm:gap-2 min-w-0 pr-5 pointer-events-auto shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onCancelToHome();
              }}
              aria-label="Back"
              className="h-8 w-8 rounded-xl bg-[#130d35]/85 hover:bg-[#21134d] border border-[#e6c16f]/75 text-[#ffe7a1] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_0_#08071d] active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openOverview('player', null)}
              className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer hover:brightness-110"
            >
              <div className="h-9 w-9 rounded-full bg-[#171039]/90 border-2 border-[#f4d27c] flex items-center justify-center overflow-hidden shrink-0 shadow-[0_0_0_2px_rgba(17,11,44,0.9),0_0_10px_rgba(190,146,255,0.28)]">
                <UnitPortrait
                  characterId={playerLeadId}
                  evoLevel={liveTopEvo[playerLeadId] ?? 1}
                  size={34}
                />
              </div>
              <div className="min-w-0">
                <div className="font-display font-extrabold text-[11px] sm:text-sm tracking-wide truncate text-white text-stroke-sm leading-tight">
                  {workingPlayerArmy.name}
                </div>
                <div className="font-num text-[9px] sm:text-[10px] text-[#f4dfaa] font-extrabold leading-tight flex items-center gap-1">
                  <span>{livePlayerCount} units</span>
                  <span className="text-[9px] text-[#d9b7ff] underline decoration-[#d9b7ff]/70">Inspect</span>
                </div>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={() => openOverview('ai', null)}
            className="bg-gradient-to-l from-[#71336f] via-[#4d245f] to-[#24143f] px-2 sm:px-3 py-1.5 flex items-center gap-1.5 sm:gap-2 min-w-0 flex-row-reverse text-right pl-5 pointer-events-auto cursor-pointer hover:brightness-110 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
          >
            <div className="h-9 w-9 rounded-full bg-[#171039]/90 border-2 border-[#f4d27c] flex items-center justify-center overflow-hidden shrink-0 shadow-[0_0_0_2px_rgba(17,11,44,0.9),0_0_10px_rgba(190,146,255,0.28)]">
              <UnitPortrait characterId={aiLeadId} evoLevel={aiLeadEvo} size={34} />
            </div>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-[11px] sm:text-sm tracking-wide truncate text-white text-stroke-sm leading-tight">
                {workingAiArmy.name}
              </div>
              <div className="font-num text-[9px] sm:text-[10px] text-[#f1d5e9] font-extrabold leading-tight flex items-center justify-end gap-1">
                <span>{liveAiCount} units</span>
                <span className="text-[9px] text-[#d9b7ff] underline decoration-[#d9b7ff]/70">Scout</span>
              </div>
            </div>
          </button>

          {/* Center VS badge */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-gradient-to-b from-[#a77ae7] via-[#53358d] to-[#211542] border-[2.5px] border-[#ffe7a0] shadow-[0_2px_0_#100a2c,0_0_12px_rgba(195,145,255,0.5)] flex items-center justify-center">
            <span className="font-display font-black text-[#fff0b2] text-xs text-stroke-sm">VS</span>
          </div>
        </div>

        {/* Player and opponent life swords, matching the battle HUD */}
        <div className="w-full flex items-center justify-between px-2.5 mt-1">
          <div className="flex items-center gap-1 bg-[#100d32]/85 backdrop-blur-sm px-2.5 py-1 rounded-full border border-[#c5a5ff]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_5px_rgba(0,0,0,0.22)]">
            {Array.from({ length: maxPlayerHearts }, (_, i) => (
              <DraftLifeIndicator key={i} active={i < playerLives} team="player" />
            ))}
          </div>
          <div className="flex items-center gap-1 bg-[#100d32]/85 backdrop-blur-sm px-2.5 py-1 rounded-full border border-[#d69acb]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_5px_rgba(0,0,0,0.22)]">
            {Array.from({ length: maxAiHearts }, (_, i) => (
              <DraftLifeIndicator key={i} active={i < aiLives} team="ai" />
            ))}
          </div>
        </div>

        {/* DRAFT MODE: VISIBLE LIVE ENEMY DRAFT STRIP (Shown during active drafting; collapses in pre-battle so full Enemy Army is unobstructed!) */}
        {isDraftMode && !isDraftPreBattle && (
          <div className="mt-1 w-full max-w-xl pointer-events-auto bg-[#100d32]/92 backdrop-blur-md border-2 border-[#d9b66f]/75 rounded-2xl px-2 py-1.5 shadow-[0_4px_14px_rgba(6,5,24,0.55)] flex items-center gap-2">
            <div className="shrink-0 flex flex-col items-start leading-tight pr-1.5 border-r border-[#d9b66f]/35">
              <span
                className={`text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-md ${
                  aiDraftDone
                    ? 'bg-[#51318e]/75 text-[#ffe8b0] border border-[#e9bd5b]/60'
                    : aiIsActivelyPicking
                      ? 'bg-[#a96a28] text-[#fff2c4] border border-[#f1cd7d]/80 animate-pulse'
                      : 'bg-[#2b1a50]/85 text-[#e7d5ff] border border-[#a889ca]/50'
                }`}
              >
                {aiDraftDone
                  ? 'AI Complete ✓'
                  : aiIsActivelyPicking
                    ? 'AI Picking...'
                    : `AI Drafting ${aiDraftedCount}/4`}
              </span>
            </div>

            <div className="flex-1 grid grid-cols-4 gap-1 min-w-0">
              {[0, 1, 2, 3].map((slotIdx) => {
                const sq = workingAiArmy.squads[slotIdx];
                if (!sq) {
                  return (
                    <div
                      key={slotIdx}
                      className={`h-7 rounded-lg border border-dashed flex items-center justify-center text-[9px] font-display font-bold ${
                        slotIdx === aiDraftedCount && aiIsActivelyPicking
                          ? 'border-[#f0cf7a] text-[#ffe8a7] bg-[#d3a44b]/15 animate-pulse'
                          : 'border-[#b99bd6]/40 text-[#ddc8f3]/65 bg-[#18133d]/65'
                      }`}
                    >
                      {slotIdx === aiDraftedCount && aiIsActivelyPicking ? 'Picking' : `AI #${slotIdx + 1}`}
                    </div>
                  );
                }
                const def = CHARACTER_MAP[sq.characterId];
                if (!def) return null;
                return (
                  <button
                    key={sq.characterId}
                    type="button"
                    onClick={() => openOverview('ai', sq.characterId)}
                    className="h-7 pl-0.5 pr-1 rounded-lg bg-[#3a205e]/95 border border-[#bd97e2]/65 flex items-center gap-1 min-w-0 text-left cursor-pointer hover:brightness-115"
                  >
                    <UnitPortrait characterId={sq.characterId} evoLevel={1} size={22} />
                    <div className="min-w-0 leading-none">
                      <div className="text-[8.5px] sm:text-[9.5px] font-bold text-white truncate">
                        {def.name}
                      </div>
                      <div className="text-[8px] font-num font-bold text-amber-300">
                        ×{sq.unitLevels.length}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* LIVE ENEMY & PLAYER DEPLOYMENT REVEAL BANNERS */}
      <AnimatePresence>
        {setupPhase === 'deploying' && (enemyRevealBanner || playerBanner) && (
          <motion.div
            key="dual-deploy-banners"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`absolute left-2 right-2 z-40 pointer-events-none flex flex-col items-center gap-1.5 ${
              isDraftMode ? 'top-[148px]' : 'top-[104px]'
            }`}
          >
            {enemyRevealBanner && (
              <div className="bg-gradient-to-r from-rose-700 via-red-600 to-rose-700 border-2 border-amber-300 rounded-2xl px-4 py-1.5 shadow-[0_4px_14px_rgba(15,23,42,0.5)] flex items-center gap-2 text-white">
                <Swords className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="font-display font-bold text-xs sm:text-sm text-stroke-sm">
                  {enemyRevealBanner}
                </span>
              </div>
            )}
            {playerBanner && (
              <div className="bg-gradient-to-r from-blue-600 via-sky-500 to-teal-500 border-2 border-slate-950 rounded-2xl px-4 py-1 shadow-lg flex items-center gap-1.5 text-white">
                <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span className="font-display font-bold text-xs sm:text-sm text-stroke-sm">
                  {playerBanner}
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* STORY MODE ONLY: LIVE REWARD GROWTH ANNOUNCEMENT BANNER */}
      <AnimatePresence>
        {!isDraftMode && setupPhase === 'pre_reward_animating' && growthInfo && (
          <motion.div
            key="pre-growth-banner"
            initial={{ opacity: 0, y: -18, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.94 }}
            className="absolute top-[104px] left-2 right-2 z-40 pointer-events-none flex justify-center"
          >
            <div
              className={`bg-gradient-to-r ${BANNER_ACCENT[growthInfo.accent]} border-[2.5px] rounded-2xl px-4 sm:px-6 py-1.5 sm:py-2 shadow-[0_5px_0_rgba(15,23,42,0.5)] text-center max-w-md w-full`}
            >
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
                <span className="font-display font-bold text-sm sm:text-lg text-white text-stroke-sm leading-tight">
                  {growthInfo.headline}
                </span>
                <span className="bg-slate-950/75 text-amber-300 border border-amber-300/70 rounded-lg px-2 py-0.5 font-num font-bold text-xs leading-none">
                  {growthInfo.currentValue}/{growthInfo.targetValue}
                </span>
              </div>
              <div className="text-[10px] sm:text-xs font-extrabold text-white/95 mt-0.5">
                {growthInfo.subline}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DRAFT MODE: 3-CARD HERO DRAFT SELECTION (4 Picks -> Raw Round 1 Battle!) */}
      {isDraftMode && setupPhase === 'draft_pick' && (
        <div
          className="absolute left-1.5 right-1.5 z-30 flex justify-center pointer-events-none"
          style={{ top: `${cardLayout.trayTop}px` }}
        >
          <div className="w-full max-w-[400px] sm:max-w-[520px] flex flex-col items-center gap-1.5">
            <div className="w-full flex items-center justify-center gap-2 pointer-events-auto">
              <div className="px-3 py-1 rounded-2xl bg-slate-950/88 border-2 border-amber-400 shadow-lg text-center">
                <div className="font-display font-bold text-[11px] sm:text-xs text-amber-300 leading-none">
                  DRAFT PHASE · PICK {pickStep + 1} OF 4
                </div>
                <div className="text-[9.5px] sm:text-[10.5px] font-semibold text-sky-100 mt-0.5 leading-none">
                  Choose a raw Lv.1 unit · {workingAiArmy.name} drafts visibly alongside you
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setPeekingBoard((p) => !p);
                }}
                aria-label={peekingBoard ? 'Show draft cards' : 'Peek at battlefield'}
                className="h-8 px-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 font-display font-bold text-[11px] text-slate-950 cursor-pointer active:translate-y-0.5"
              >
                {peekingBoard ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{peekingBoard ? 'Show' : 'Peek'}</span>
              </button>
            </div>

            {!peekingBoard && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`draft-mode-offer-${pickStep}`}
                  initial={{ opacity: 0, y: -12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.94, transition: { duration: 0.14 } }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  className="w-full grid grid-cols-3 gap-2 sm:gap-3 items-stretch pointer-events-auto"
                  style={{ height: `${cardLayout.cardHeight}px` }}
                >
                  {draftModeOffer.map((char, idx) => {
                    const rarity = RARITY_META[char.rarity];
                    const isLegendary = char.rarity === 'legendary';
                    const litDiamonds =
                      char.rarity === 'legendary' || char.rarity === 'epic'
                        ? 3
                        : char.rarity === 'rare'
                          ? 2
                          : 1;
                    const isPicked = pickedOptionId === char.id;
                    const isOther = pickedOptionId !== null && !isPicked;

                    return (
                      <motion.button
                        key={`${char.id}_${pickStep}`}
                        type="button"
                        disabled={pickedOptionId !== null}
                        onClick={() => handlePickDraftModeUnit(char)}
                        initial={{ opacity: 0, y: 14, scale: 0.9 }}
                        animate={{
                          opacity: isOther ? 0.2 : 1,
                          y: isPicked ? -8 : 0,
                          scale: isPicked ? 1.04 : isOther ? 0.92 : 1,
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 26,
                          delay: pickedOptionId ? 0 : idx * 0.04,
                        }}
                        className={`group relative h-full min-h-0 w-full rounded-[20px] sm:rounded-[22px] border-[3px] border-[#181026] bg-gradient-to-b ${rarity.cardBodyGradient} ${rarity.glowShadow} overflow-hidden flex flex-col justify-between text-center cursor-pointer transition-transform ${
                          isPicked
                            ? 'ring-4 ring-[#4ade80] z-20'
                            : 'hover:-translate-y-1 active:scale-[0.97]'
                        }`}
                      >
                        {/* White Inner Specular Rim */}
                        <div
                          className="pointer-events-none absolute inset-[2px] rounded-[16px] border-[2px] border-white/55"
                          aria-hidden="true"
                        />

                        {/* Legendary Sunburst + Gleam */}
                        {isLegendary && (
                          <div
                            className="pointer-events-none absolute inset-[3px] rounded-[15px] overflow-hidden"
                            aria-hidden="true"
                          >
                            <div
                              className="absolute inset-0 opacity-30"
                              style={{
                                background:
                                  'repeating-conic-gradient(from 0deg at 50% 42%, rgba(255,255,255,0.55) 0deg 15deg, transparent 15deg 30deg)',
                              }}
                            />
                            <div className="animate-legendary-gleam absolute -inset-y-6 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                          </div>
                        )}

                        {/* Radiant Radial Glow Behind Character */}
                        <div
                          className="pointer-events-none absolute top-[14%] left-1/2 -translate-x-1/2 w-[82%] aspect-square rounded-full bg-white/35 blur-md"
                          aria-hidden="true"
                        />

                        {/* Top Bar: Gold Diamonds + Blue Star Squad Badge */}
                        <div className="relative z-10 w-full px-1.5 pt-1 flex items-center justify-between gap-1">
                          <GoldDiamondsBar filled={litDiamonds} size="sm" />
                          <StarLevelBadge value={`×${char.baseQuantity}`} size="sm" color="blue" />
                        </div>

                        {/* Center 2D Cartoon Unit Artwork + Name + Role Pill */}
                        <div className="relative z-10 flex-1 w-full px-1 flex flex-col items-center justify-center min-h-0">
                          <div className="transition-transform duration-150 group-hover:scale-105">
                            <UnitPortrait
                              characterId={char.id}
                              evoLevel={1}
                              size={104}
                              countPreview={Math.min(2, char.baseQuantity)}
                              animate
                              animState={isPicked ? 'attack' : 'idle'}
                              responsiveClassName={
                                cardLayout.isCompact
                                  ? 'w-[48px] h-[48px] sm:w-[64px] sm:h-[64px]'
                                  : 'w-[56px] h-[56px] sm:w-[72px] sm:h-[72px]'
                              }
                            />
                          </div>

                          <div className="font-display font-black text-[11px] sm:text-[13.5px] text-white text-stroke-cartoon leading-[1.12] whitespace-normal break-words max-w-full px-0.5">
                            {char.name}
                          </div>

                          <div className="mt-0.5 inline-flex items-center justify-center gap-1 rounded-full border-[1.5px] border-[#181026] bg-[#181026]/45 px-1.5 py-0.5">
                            <RoleCartoonIcon role={char.role} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            <span className="font-extrabold text-[9px] sm:text-[10.5px] text-white text-stroke-cartoon leading-none">
                              {char.role}
                            </span>
                          </div>
                        </div>

                        {/* Bottom Rarity Ribbon (Clean Style Guide layout — no health/stat clutter) */}
                        <div className="relative z-10 w-full shrink-0 px-1.5 pb-1.5 pt-0.5">
                          <div
                            className={`w-full rounded-xl border-[2px] border-[#0d0b14] ${rarity.ribbonBg} ${rarity.ribbonText} py-0.5 font-black uppercase tracking-wider text-[9px] sm:text-[10px] text-stroke-cartoon shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]`}
                          >
                            {rarity.label}
                          </div>
                        </div>

                        {isPicked && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.65 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute inset-0 bg-emerald-400/25 flex items-center justify-center pointer-events-none z-20"
                          >
                            <div className="bg-[#22c55e] text-white border-[2.5px] border-[#181026] rounded-xl px-2.5 py-1 font-display font-black text-xs text-stroke-cartoon shadow-[0_3px_0_#181026] flex items-center gap-0.5">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>DRAFTED</span>
                            </div>
                          </motion.div>
                        )}
                      </motion.button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      )}

      {/* STORY MODE ONLY: 3-CARD STARTING FORMATION SELECTION (From 4-Unit Story Roster) */}
      {!isDraftMode && setupPhase === 'draft_pick' && (
        <div
          className="absolute left-1.5 right-1.5 z-30 flex justify-center pointer-events-none"
          style={{ top: `${cardLayout.trayTop}px` }}
        >
          <div className="w-full max-w-[436px] sm:max-w-[576px] flex flex-col items-center gap-1.5">
            <div className="w-full flex items-center justify-center gap-2 pointer-events-auto">
              <div className="px-3 py-1 rounded-2xl bg-slate-950/88 border-2 border-amber-400 shadow-lg text-center">
                <div className="font-display font-bold text-[11px] sm:text-xs text-amber-300 leading-none">
                  STEP 2 OF 3 · CHOOSE STARTING FORMATION ({pickStep + 1}/3)
                </div>
                <div className="text-[9.5px] sm:text-[10.5px] font-semibold text-sky-100 mt-0.5 leading-none">
                  Pick from your 4-unit roster · {workingAiArmy.name} picks alongside you
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setPeekingBoard((p) => !p);
                }}
                aria-label={peekingBoard ? 'Show formation cards' : 'Peek at battlefield'}
                className="h-8 px-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 font-display font-bold text-[11px] text-slate-950 cursor-pointer active:translate-y-0.5"
              >
                {peekingBoard ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{peekingBoard ? 'Show' : 'Peek'}</span>
              </button>
            </div>

            {!peekingBoard && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`story-formation-offer-${pickStep}`}
                  initial={{ opacity: 0, y: -12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.94, transition: { duration: 0.14 } }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  className="w-full grid grid-cols-3 gap-2 sm:gap-3 items-stretch pointer-events-auto"
                  style={{ height: `${cardLayout.cardHeight}px` }}
                >
                  {storyFormationOffer.map((opt, idx) => {
                    const char = CHARACTER_MAP[opt.characterId];
                    if (!char) return null;
                    const rarity = RARITY_META[char.rarity];
                    const isDeploy = opt.action === 'deploy';
                    const isPicked = pickedOptionId === opt.characterId;
                    const isOther = pickedOptionId !== null && !isPicked;

                    return (
                      <motion.button
                        key={`${opt.characterId}_${pickStep}`}
                        type="button"
                        disabled={pickedOptionId !== null}
                        onClick={() => handleSelectStoryFormationOption(opt)}
                        initial={{ opacity: 0, y: 14, scale: 0.9 }}
                        animate={{
                          opacity: isOther ? 0.2 : 1,
                          y: isPicked ? -8 : 0,
                          scale: isPicked ? 1.04 : isOther ? 0.92 : 1,
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 26,
                          delay: pickedOptionId ? 0 : idx * 0.04,
                        }}
                        className={`group relative h-full min-h-0 w-full rounded-[20px] sm:rounded-[22px] border-[3px] border-[#181026] overflow-hidden flex flex-col justify-between text-center cursor-pointer transition-transform bg-gradient-to-b ${
                          isDeploy
                            ? rarity.cardBodyGradient
                            : 'from-[#7ff26b] via-[#3bd443] to-[#179628]'
                        } shadow-[0_6px_0_#181026,0_12px_22px_rgba(15,23,42,0.42)] ${
                          isPicked
                            ? 'ring-4 ring-[#4ade80] z-20'
                            : 'hover:-translate-y-1 active:scale-[0.97]'
                        }`}
                      >
                        <div
                          className="pointer-events-none absolute inset-[2px] rounded-[16px] border-[2px] border-white/55"
                          aria-hidden="true"
                        />
                        <div
                          className="pointer-events-none absolute top-[14%] left-1/2 -translate-x-1/2 w-[80%] aspect-square rounded-full bg-white/35 blur-md"
                          aria-hidden="true"
                        />

                        <div className="relative z-10 w-full px-1.5 pt-1.5 flex items-center justify-start gap-1">
                          <span
                            className={`text-[7.5px] sm:text-[9px] font-display font-black px-1.5 py-0.5 rounded-lg border-[1.5px] border-[#181026] leading-none text-white text-stroke-cartoon ${
                              isDeploy ? 'bg-[#2563eb]' : 'bg-[#15803d]'
                            }`}
                          >
                            {isDeploy ? 'DEPLOY' : 'REINFORCE'}
                          </span>
                        </div>

                        <div className="relative z-10 flex-1 w-full px-1 flex flex-col items-center justify-center min-h-0">
                          <div className="transition-transform duration-150 group-hover:scale-105">
                            <UnitPortrait
                              characterId={char.id}
                              evoLevel={1}
                              size={108}
                              countPreview={Math.min(3, Math.max(1, opt.amount))}
                              animate
                              animState={isPicked ? 'attack' : 'idle'}
                              responsiveClassName={
                                cardLayout.isCompact
                                  ? 'w-[62px] h-[62px] sm:w-[84px] sm:h-[84px]'
                                  : 'w-[74px] h-[74px] sm:w-[96px] sm:h-[96px]'
                              }
                            />
                          </div>
                          <div className="font-display font-black text-[11px] sm:text-[13.5px] text-white text-stroke-cartoon leading-[1.12] whitespace-normal break-words max-w-full px-0.5 mt-0.5">
                            {isDeploy ? `+${opt.amount} ${char.name}` : `+${opt.amount} ${char.name}`}
                          </div>
                        </div>

                        <div className="relative z-10 w-full shrink-0 px-1.5 pb-1.5 pt-0.5">
                          <div
                            className={`w-full rounded-xl border-[2px] border-[#181026] ${
                              isDeploy ? rarity.ribbonBg : 'bg-[#0e6b1b]'
                            } py-0.5 px-1 flex items-center justify-center gap-1`}
                          >
                            <RoleCartoonIcon role={char.role} className="w-3 h-3 shrink-0" />
                            <span className="font-black text-[9px] sm:text-[10px] text-white text-stroke-cartoon truncate">
                              {char.role}
                            </span>
                          </div>
                        </div>

                        {isPicked && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.65 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute inset-0 bg-emerald-400/25 flex items-center justify-center pointer-events-none z-20"
                          >
                            <div className="bg-[#22c55e] text-white border-[2.5px] border-[#181026] rounded-xl px-2.5 py-1 font-display font-black text-xs text-stroke-cartoon shadow-[0_3px_0_#181026] flex items-center gap-0.5">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>DEPLOYING</span>
                            </div>
                          </motion.div>
                        )}
                      </motion.button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      )}

      {/* STORY MODE ONLY: STARTING TEAMS CONFIRMED -> Proceed to Story Pre-Round 1 Rewards
          (In Draft Mode, NO modal popup is shown — drafting transitions directly into the unobstructed pre-battle view!) */}
      <AnimatePresence>
        {!isDraftMode && setupPhase === 'teams_confirmed' && (
          <motion.div
            key="teams-confirmed-panel"
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            className="absolute inset-x-3 top-1/2 -translate-y-1/2 z-40 flex justify-center pointer-events-none"
          >
            <div className="pointer-events-auto w-full max-w-md rounded-3xl bg-slate-950/92 backdrop-blur-sm border-[3px] border-amber-400 p-4 shadow-[0_12px_34px_rgba(15,23,42,0.7)] text-center text-white">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 px-3 py-0.5 text-[11px] font-extrabold text-emerald-300 uppercase tracking-wider">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Starting Teams Locked In</span>
              </div>
              <h2 className="mt-1.5 font-display font-bold text-xl sm:text-2xl text-amber-200 text-stroke-sm">
                Both Armies Ready!
              </h2>
              <p className="mt-1 text-xs font-semibold text-slate-200">
                Your starting team ({livePlayerCount} units) faces {workingAiArmy.name} (
                {liveAiCount} units). Next, claim your 3 Pre-Round 1 rewards!
              </p>

              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => openOverview('player', null)}
                  className="btn-game-blue px-3.5 py-2.5 rounded-2xl font-display font-bold text-xs sm:text-sm text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-amber-300" />
                  <span>Compare Armies</span>
                </button>

                <button
                  type="button"
                  onClick={handleStartStoryPreRewards}
                  className="btn-game-gold flex-1 py-2.5 px-4 rounded-2xl font-display font-bold text-sm sm:text-base text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Claim 3 Rewards →</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STORY MODE ONLY: PRE-ROUND 1 REWARD PHASE */}
      <AnimatePresence>
        {!isDraftMode && setupPhase === 'pre_reward' && rewardCards && (
          <RewardScreen
            round={1}
            rewardStep={rewardStep}
            totalSteps={3}
            phaseLabel={`ROUND 1 REWARDS · PICK ${rewardStep}/3`}
            cards={rewardCards}
            playerArmy={workingPlayerArmy}
            aiName={workingAiArmy.name}
            locked={actionLockRef.current}
            onSelectReward={handleSelectStoryPreRewardCard}
          />
        )}
      </AnimatePresence>

      {/* STORY MODE ONLY: FORMATION & REWARDS CONFIRMED -> START ROUND 1 */}
      <AnimatePresence>
        {!isDraftMode && setupPhase === 'ready_for_battle' && (
          <motion.div
            key="ready-round-1-panel"
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            className="absolute inset-x-3 top-1/2 -translate-y-1/2 z-40 flex justify-center pointer-events-none"
          >
            <div className="pointer-events-auto w-full max-w-md rounded-3xl bg-slate-950/92 backdrop-blur-sm border-[3px] border-amber-400 p-4 shadow-[0_12px_34px_rgba(15,23,42,0.7)] text-center text-white">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/20 border border-amber-300/70 px-3 py-0.5 text-[11px] font-extrabold text-amber-200 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Formation & Rewards Confirmed</span>
              </div>
              <h2 className="mt-1.5 font-display font-bold text-2xl sm:text-3xl text-amber-300 text-stroke-sm">
                Ready for Round 1!
              </h2>
              <p className="mt-1 text-xs font-semibold text-slate-200">
                {workingPlayerArmy.name}:{' '}
                <strong className="text-sky-300">{livePlayerCount} troops</strong> vs{' '}
                {workingAiArmy.name}: <strong className="text-rose-300">{liveAiCount} troops</strong>
              </p>

              <div className="mt-3.5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => openOverview('player', null)}
                  className="btn-game-blue px-3.5 py-3 rounded-2xl font-display font-bold text-xs sm:text-sm text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-amber-300" />
                  <span>Inspect</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCountdown(true);
                    onCompletePreBattle(workingPlayerArmy, workingAiArmy);
                  }}
                  className="btn-game-gold flex-1 py-3 px-5 rounded-2xl font-display font-bold text-lg sm:text-xl text-slate-950 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Swords className="w-5 h-5 stroke-[2.6]" />
                  <span>START ROUND 1!</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOTTOM CONTROL AREA:
          - In Draft Mode Pre-Battle Reveal: Unobtrusive status indicator while both raw Lv.1 formations
            are revealed and Round 1 automatically initiates (no manual START ROUND 1 button!)
          - During active Drafting / Story Setup: Compact 4-slot squad bar safely framed below the battlefield */}
      {isDraftPreBattle ? (
        <div className="absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-2 right-2 z-30 mx-auto flex justify-center pointer-events-none">
          <div className="w-fit max-w-full rounded-full bg-gradient-to-r from-[#100d32]/95 via-[#30205f]/95 to-[#100d32]/95 backdrop-blur-xl border-2 border-[#e9bd5b] px-3 sm:px-4 py-2 shadow-[0_4px_0_#08071d,0_0_18px_rgba(164,111,255,0.28)] flex items-center gap-2 text-white">
            <Swords className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
            <span className="font-display font-extrabold text-[9px] sm:text-xs tracking-[0.06em] text-[#fff0bc] text-center leading-tight">
              RAW LV.1 ARMIES READY · STARTING ROUND 1...
            </span>
          </div>
        </div>
      ) : (
        <div className="absolute bottom-1.5 left-1.5 right-1.5 z-30 max-w-3xl mx-auto pointer-events-auto">
          <ArmyRosterBar
            army={workingPlayerArmy}
            rosterIds={playerRosterIds}
            draftSlotsMode={isDraftMode}
            activeDraftSlot={pickStep}
            isDraftPicking={setupPhase === 'draft_pick'}
            liveCounts={liveCounts}
            liveTopEvo={liveTopEvo}
            isAnimatingReward={setupPhase === 'pre_reward_animating' && growthInfo !== null}
            activeTargetCharId={growthInfo ? (growthInfo.charId ?? '*') : null}
            onInspectUnit={(charId) => openOverview('player', charId)}
          />
        </div>
      )}

      {/* Preserved Dual-Army Comparison Modal */}
      {overviewOpen && (
        <ArmyOverviewModal
          round={1}
          playerArmy={workingPlayerArmy}
          aiArmy={workingAiArmy}
          initialTab={overviewTab}
          highlightCharacterId={inspectCharId}
          storyBattle={storyBattle}
          subtitleText={
            isDraftMode
              ? 'Compare both raw drafted armies before Round 1 begins. Rewards unlock after Round 1.'
              : 'Inspect your deployed starting troops, roster reserves, and revealed enemy units before Round 1.'
          }
          closeLabel={isDraftMode ? 'Back to Draft' : 'Back to Setup'}
          concealEnemyReserve={!isDraftMode && (isPickingStage || setupPhase === 'teams_confirmed')}
          onClose={() => setOverviewOpen(false)}
        />
      )}
    </div>
  );
};
