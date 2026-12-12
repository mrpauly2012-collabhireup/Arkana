import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, CircleHelp, Crown, Eye, EyeOff } from 'lucide-react';
import { computeArenaTransform } from '../game/arenaRenderer';
import { sortRewardCards } from '../game/matchManager';
import { sound } from '../game/sound';
import { ArmyState, BattleStats, MAX_EVOLUTION_LEVEL, RewardCard } from '../game/types';
import { UnitPortrait } from './UnitPortrait';

interface RewardOverlayProps {
  round: number;
  rewardStep: 1 | 2 | 3;
  totalSteps?: number;
  /** Optional post-battle stats; omitted during the Pre-Round 1 First Reward Phase */
  battleStats?: BattleStats | null;
  /** Custom banner headline (e.g. "PRE-ROUND 1 · REWARD 1/3") */
  phaseLabel?: string;
  cards: RewardCard[];
  playerArmy: ArmyState;
  aiName: string;
  locked?: boolean;
  /** Minimum top pixel offset so the reward tray clears top HUD / live AI picks bar */
  topSafeOffset?: number;
  onSelectReward: (card: RewardCard, targetCharacterId?: string) => void;
}

interface ReferenceCardStyle {
  borderClass: string;
  outerShadow: string;
  bodyBg: string;
  radialGlow: string;
  sawtoothStroke: string;
  bannerBg: string;
  bannerFillHex: string;
  subtitleClass: string;
  hasDiagonalSheen?: boolean;
  hasSparkles?: boolean;
}

/**
 * Approved 2D Cartoon Fantasy Reward Card Palette matching the reference designs:
 * - Reinforce: warm cream-peach-gold body + warm caramel-tan sawtooth banner + clustered units
 * - ×2 Quantity: bright sky-blue body with diagonal light rays + vivid golden-yellow sawtooth banner
 * - Evolve: fresh vivid lime-green body with sparkles + warm caramel-tan sawtooth banner + diagonal before->after arc
 * Consistent card height, sawtooth banner baseline, typography, and zero unauthorised rarity badges or ability cards.
 */
function getApprovedCardStyle(card: RewardCard): ReferenceCardStyle {
  if (card.type === 'random_pick') {
    return {
      borderClass: 'border-[#6b3aa8]',
      outerShadow: 'shadow-[0_5px_0_#44216f,0_10px_20px_rgba(168,85,247,0.38)]',
      bodyBg: 'bg-gradient-to-b from-[#f3e8ff] via-[#c4a1ff] to-[#8b5cf6]',
      radialGlow: 'rgba(255, 255, 255, 0.85)',
      sawtoothStroke: '#6b3aa8',
      bannerBg: 'bg-gradient-to-b from-[#facc15] via-[#f59e0b] to-[#d97706]',
      bannerFillHex: '#facc15',
      subtitleClass: 'text-[#4a2400]',
      hasSparkles: true,
    };
  }

  if (card.type === 'double_squad') {
    return {
      borderClass: 'border-[#4a76b0]',
      outerShadow: 'shadow-[0_5px_0_#9b6700,0_10px_20px_rgba(37,99,235,0.38)]',
      bodyBg: 'bg-gradient-to-b from-[#eef7ff] via-[#b7daff] to-[#6cb0ff]',
      radialGlow: 'rgba(255, 255, 255, 0.85)',
      sawtoothStroke: '#9c6800',
      bannerBg: 'bg-gradient-to-b from-[#ffe761] via-[#ffd128] to-[#f4ae00]',
      bannerFillHex: '#ffe761',
      subtitleClass: 'text-[#6c4200]',
      hasDiagonalSheen: true,
      hasSparkles: true,
    };
  }

  if (card.type === 'evolve') {
    return {
      borderClass: 'border-[#2f8c37]',
      outerShadow: 'shadow-[0_5px_0_#75481d,0_10px_20px_rgba(34,197,94,0.38)]',
      bodyBg: 'bg-gradient-to-b from-[#dcffd0] via-[#89f17a] to-[#3fd04b]',
      radialGlow: 'rgba(255, 255, 255, 0.74)',
      sawtoothStroke: '#5d3817',
      bannerBg: 'bg-gradient-to-b from-[#ddb282] via-[#c7945d] to-[#a9723c]',
      bannerFillHex: '#ddb282',
      subtitleClass: 'text-[#fff7e6] drop-shadow-[0_1px_0_#5c3614]',
      hasSparkles: true,
    };
  }

  // Approved Reinforce default
  return {
    borderClass: 'border-[#7c4d21]',
    outerShadow: 'shadow-[0_5px_0_#7c4d21,0_10px_20px_rgba(92,54,20,0.36)]',
    bodyBg: 'bg-gradient-to-b from-[#fffaf0] via-[#ffebc4] to-[#f8ce8e]',
    radialGlow: 'rgba(255, 255, 255, 0.72)',
    sawtoothStroke: '#8f5a28',
    bannerBg: 'bg-gradient-to-b from-[#ddb282] via-[#c7945d] to-[#a9723c]',
    bannerFillHex: '#ddb282',
    subtitleClass: 'text-[#fff7e6] drop-shadow-[0_1px_0_#5c3614]',
  };
}

/** Crisp 4-point cartoon sparkle matching the approved reference cards */
const CartoonSparkle: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
      fill="#ffffff"
      stroke="rgba(255,255,255,0.65)"
      strokeWidth="0.8"
    />
  </svg>
);

/** Curved glossy cyan evolution arrow matching the approved Evolve reference card */
const EvolveArcArrow: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 44 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e0f9ff" />
          <stop offset="55%" stopColor="#4cc9ff" />
          <stop offset="100%" stopColor="#1b82f6" />
        </linearGradient>
      </defs>
      <path
        d="M5 10 C15 3, 28 5, 33 16 L39 14 L33 28 L20 21 L26 19 C22 12, 13 10, 5 13 Z"
        fill={`url(#${gradId})`}
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const RewardScreen: React.FC<RewardOverlayProps> = ({
  round,
  rewardStep,
  totalSteps = 3,
  battleStats = null,
  phaseLabel,
  cards,
  playerArmy,
  aiName,
  locked = false,
  topSafeOffset = 100,
  onSelectReward,
}) => {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [peekingBoard, setPeekingBoard] = useState(false);
  const submittingRef = useRef(false);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  });

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setPickedId(null);
    setPeekingBoard(false);
    submittingRef.current = false;
  }, [rewardStep, cards]);

  /**
   * Computes exact upper-middle screen placement directly from the live 640×920 arena
   * transform so the 3 cartoon reward cards sit cleanly between the enemy army
   * at top and the player's army at bottom with zero scrolling and zero text clipping.
   */
  const cardLayout = useMemo(() => {
    const bottomInset = viewport.w < 640 ? 132 : 96;
    const tr = computeArenaTransform(viewport.w, viewport.h, {
      top: topSafeOffset,
      bottom: bottomInset,
    });
    const hudSafeTop = topSafeOffset;
    const headerReserve = 40;
    const topBoundary = Math.max(hudSafeTop, tr.offsetY + 286 * tr.scale);
    const playerTopPx = tr.offsetY + 612 * tr.scale;
    const availableForCards = Math.max(174, playerTopPx - 8 - topBoundary - headerReserve);

    const idealHeight = viewport.w < 640 ? 204 : 244;
    const cardHeight = Math.round(Math.max(174, Math.min(idealHeight, availableForCards)));
    const extraSpace = Math.max(0, availableForCards - cardHeight);
    const trayTop = Math.round(topBoundary + extraSpace * 0.28);

    return {
      trayTop,
      cardHeight,
      isCompact: cardHeight < 206,
    };
  }, [viewport, topSafeOffset]);

  const commitSelection = (card: RewardCard, targetCharacterId?: string) => {
    if (locked || submittingRef.current || pickedId !== null) return;
    submittingRef.current = true;
    sound.playDraftPick();
    setPickedId(card.id);
    window.setTimeout(() => {
      onSelectReward(card, targetCharacterId);
    }, 200);
  };

  const handleChoose = (card: RewardCard) => {
    if (locked || submittingRef.current || pickedId !== null || peekingBoard) return;
    commitSelection(card, card.characterId);
  };

  const wonRound = battleStats?.winner === 'player';
  const lostRound = battleStats?.winner === 'ai';
  const orderedCards = useMemo(
    () => sortRewardCards(Array.isArray(cards) ? cards : [], playerArmy),
    [cards, playerArmy]
  );
  const animateCardPortraits = viewport.w >= 640;

  const ribbonText = phaseLabel
    ? phaseLabel
    : wonRound
      ? `ROUND ${round} WIN · REWARD ${rewardStep}/${totalSteps}`
      : lostRound
        ? `COMEBACK · REWARD ${rewardStep}/${totalSteps}`
        : `ROUND ${round} · REWARD ${rewardStep}/${totalSteps}`;

  return (
    <div
      className="absolute left-1.5 right-1.5 z-40 flex justify-center pointer-events-none"
      style={{ top: `${cardLayout.trayTop}px` }}
    >
      <motion.div
        key={`reward-tray-${rewardStep}`}
        initial={{ opacity: 0, y: -14, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.94, transition: { duration: 0.14 } }}
        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
        className="w-full max-w-[440px] sm:max-w-[584px] flex flex-col items-center gap-1.5"
      >
        {/* Top Progress Ribbon + Board Peek Eye Toggle */}
        <div className="w-full flex items-center justify-center gap-2 pointer-events-auto">
          <div
            className={`px-3 sm:px-4 py-1 rounded-2xl border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] flex items-center gap-2 ${
              !battleStats
                ? 'bg-gradient-to-b from-[#fbbf24] via-[#f59e0b] to-[#d97706]'
                : wonRound
                  ? 'bg-gradient-to-b from-[#a855f7] via-[#7c3aed] to-[#5b21b6]'
                  : lostRound
                    ? 'bg-gradient-to-b from-[#38bdf8] via-[#2563eb] to-[#1d4ed8]'
                    : 'bg-gradient-to-b from-[#fbbf24] to-[#d97706]'
            }`}
          >
            <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#fde047] fill-[#fde047] shrink-0" />
            <span className="font-display font-black text-[11px] sm:text-sm text-white text-stroke-cartoon leading-none whitespace-nowrap">
              {ribbonText}
            </span>

            <div className="flex items-center gap-1 ml-0.5">
              {Array.from({ length: totalSteps }, (_, idx) => {
                const stepNum = idx + 1;
                const isDone = stepNum < rewardStep;
                const isCurrent = stepNum === rewardStep;
                return (
                  <span
                    key={stepNum}
                    className={`h-4 w-4 rounded-full border-[1.5px] border-[#181026] flex items-center justify-center font-num font-black text-[8.5px] leading-none transition-all ${
                      isDone
                        ? 'bg-[#22c55e] text-white'
                        : isCurrent
                          ? 'bg-[#fde047] text-[#181026] scale-110'
                          : 'bg-[#181026]/55 text-white/80'
                    }`}
                  >
                    {isDone ? '✓' : stepNum}
                  </span>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setPeekingBoard((p) => !p);
            }}
            aria-label={peekingBoard ? 'Show reward cards' : 'Peek at battlefield'}
            className={`h-8 px-2.5 rounded-xl border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] flex items-center gap-1 font-display font-black text-[11px] cursor-pointer active:translate-y-0.5 transition-colors ${
              peekingBoard
                ? 'bg-[#fbbf24] text-[#181026]'
                : 'bg-[#fde047] hover:bg-[#fef08a] text-[#181026]'
            }`}
          >
            {peekingBoard ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{peekingBoard ? 'Show Cards' : 'Peek'}</span>
          </button>
        </div>

        {/* 3 Side-by-Side Approved 2D Cartoon Reward Cards */}
        {!peekingBoard && (
          <div
            className="w-full grid grid-cols-3 gap-2 sm:gap-3 items-stretch pointer-events-auto"
            style={{ height: `${cardLayout.cardHeight}px` }}
            aria-label={wonRound ? `${aiName} lost 1 life — choose a reward` : 'Choose a reward'}
          >
            {orderedCards.map((card, idx) => {
              const style = getApprovedCardStyle(card);
              const previewCharId =
                card.characterId ?? playerArmy.squads[0]?.characterId ?? 'stoneguard';
              const targetSquad = card.characterId
                ? playerArmy.squads.find((s) => s.characterId === card.characterId)
                : undefined;
              const currentTopEvo = targetSquad
                ? Math.max(1, ...targetSquad.unitLevels)
                : card.currentEvoLevel ?? 1;
              const evolveFromLv =
                card.effect?.fromLevel ?? card.currentEvoLevel ?? currentTopEvo;
              const evolveToLv =
                card.effect?.toLevel ??
                card.previewEvoLevel ??
                Math.min(MAX_EVOLUTION_LEVEL, evolveFromLv + 1);
              const isPicked = pickedId === card.id;
              const isDimmed = pickedId !== null && !isPicked;

              // Concise, non-redundant subtitle (kept absent on Reinforce & ×2 so cards match the ultra-clean reference screenshots!)
              const bannerSubtitle: string | null =
                card.type === 'reinforce' || card.type === 'double_squad'
                  ? null
                  : card.type === 'evolve'
                    ? `Lv.${evolveFromLv} → Lv.${evolveToLv}`
                    : card.type === 'random_pick'
                      ? 'MYSTERY REWARD'
                      : card.subtitle;

              return (
                <motion.button
                  key={card.id}
                  type="button"
                  disabled={locked || pickedId !== null}
                  onClick={() => handleChoose(card)}
                  initial={{ opacity: 0, y: 14, scale: 0.9 }}
                  animate={{
                    opacity: isDimmed ? 0.2 : 1,
                    y: isPicked ? -8 : 0,
                    scale: isPicked ? 1.04 : isDimmed ? 0.92 : 1,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 26,
                    delay: pickedId ? 0 : idx * 0.04,
                  }}
                  className={`group relative h-full min-h-0 w-full rounded-[18px] sm:rounded-[22px] border-[2.5px] sm:border-[3px] ${style.borderClass} ${style.outerShadow} ${style.bodyBg} overflow-hidden flex flex-col justify-between text-center cursor-pointer focus-visible:outline-3 focus-visible:outline-amber-300 transition-transform ${
                    isPicked
                      ? 'ring-4 ring-[#4ade80] z-20'
                      : 'hover:-translate-y-1 active:scale-[0.97]'
                  }`}
                >
                  {/* Crisp White Inner Rim matching reference cards */}
                  <div
                    className="pointer-events-none absolute inset-[2px] rounded-[15px] sm:rounded-[18px] border-[2px] border-white/60"
                    aria-hidden="true"
                  />

                  {/* Diagonal Sky Light Sheen for ×2 Cards */}
                  {style.hasDiagonalSheen && (
                    <div
                      className="pointer-events-none absolute inset-[3px] rounded-[14px] overflow-hidden opacity-45"
                      aria-hidden="true"
                      style={{
                        background:
                          'repeating-linear-gradient(128deg, rgba(255,255,255,0.55) 0px 14px, rgba(255,255,255,0) 14px 30px)',
                      }}
                    />
                  )}

                  {/* Soft Radial Highlight */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `radial-gradient(circle at 50% 42%, ${style.radialGlow} 0%, rgba(255,255,255,0) 68%)`,
                    }}
                  />

                  {/* CENTER ARTWORK SHOWCASE (Uniform height, clear, unobstructed across all reward types) */}
                  <div className="relative z-10 flex-1 w-full px-1.5 pt-2 pb-2 flex flex-col items-center justify-center min-h-0">
                    <div className="relative w-full h-full flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                      {card.type === 'random_pick' ? (
                        <div className="relative flex h-full w-full flex-col items-center justify-center gap-2">
                          <span className="absolute left-3 top-2 text-amber-300"><CartoonSparkle className="h-5 w-5" /></span>
                          <span className="absolute right-3 bottom-2 text-white"><CartoonSparkle className="h-6 w-6" /></span>
                          <div className="flex h-20 w-20 items-center justify-center rounded-[24px] border-[4px] border-[#181026] bg-gradient-to-b from-amber-200 via-yellow-400 to-orange-500 shadow-[0_6px_0_#181026]">
                            <CircleHelp className="h-14 w-14 stroke-[3.5] text-purple-950" />
                          </div>
                          <span className="rounded-full border-2 border-[#181026] bg-purple-950 px-3 py-1 font-display text-[10px] font-black uppercase tracking-widest text-white">Mystery</span>
                        </div>
                      ) : card.type === 'double_squad' ? (
                        <div className="relative flex items-center justify-center w-full">
                          <CartoonSparkle className="w-5 h-5 sm:w-7 sm:h-7 absolute top-0.5 right-1.5 opacity-95 drop-shadow-[0_1px_2px_rgba(37,99,235,0.35)]" />
                          <CartoonSparkle className="w-3.5 h-3.5 sm:w-4 sm:h-4 absolute bottom-1 left-2 opacity-90" />
                          <div className="flex items-center justify-center">
                            <UnitPortrait
                              characterId={previewCharId}
                              evoLevel={currentTopEvo}
                              size={112}
                              animate={animateCardPortraits}
                              animState={isPicked ? 'attack' : 'idle'}
                              responsiveClassName={
                                cardLayout.isCompact
                                  ? 'w-[58px] h-[58px] sm:w-[80px] sm:h-[80px]'
                                  : 'w-[68px] h-[68px] sm:w-[92px] sm:h-[92px]'
                              }
                            />
                            <span className="font-display font-black text-[26px] sm:text-[36px] text-white text-stroke-cartoon leading-none -ml-2 drop-shadow-[0_3px_0_#2b4d82]">
                              ×2
                            </span>
                          </div>
                        </div>
                      ) : card.type === 'evolve' ? (
                        /* Approved diagonal Evolve composition: smaller Lv.N top-left -> curved cyan arc arrow -> larger Lv.N+1 bottom-right + white sparkles */
                        <div className="relative w-full h-full max-w-[126px] sm:max-w-[162px] flex items-center justify-center">
                          <div className="absolute top-0.5 left-1 sm:top-1 sm:left-2">
                            <UnitPortrait
                              characterId={previewCharId}
                              evoLevel={evolveFromLv}
                              size={56}
                              responsiveClassName={
                                cardLayout.isCompact
                                  ? 'w-[34px] h-[34px] sm:w-[46px] sm:h-[46px]'
                                  : 'w-[40px] h-[40px] sm:w-[52px] sm:h-[52px]'
                              }
                            />
                          </div>

                          <EvolveArcArrow className="w-7 h-6 sm:w-10 sm:h-8 absolute top-1.5 right-3 sm:top-2 sm:right-5 drop-shadow-[0_2px_2px_rgba(21,128,61,0.35)]" />

                          <CartoonSparkle className="w-5 h-5 sm:w-7 sm:h-7 absolute bottom-2 left-2.5 sm:left-4 opacity-95 drop-shadow-[0_1px_2px_rgba(21,128,61,0.3)]" />
                          <CartoonSparkle className="w-3 h-3 sm:w-4 sm:h-4 absolute bottom-8 right-1 opacity-90" />

                          <div className="absolute bottom-0 right-0.5 sm:right-1.5">
                            <UnitPortrait
                              characterId={previewCharId}
                              evoLevel={evolveToLv}
                              size={102}
                              animate={animateCardPortraits}
                              animState={isPicked ? 'ability' : 'idle'}
                              responsiveClassName={
                                cardLayout.isCompact
                                  ? 'w-[56px] h-[56px] sm:w-[76px] sm:h-[76px]'
                                  : 'w-[66px] h-[66px] sm:w-[86px] sm:h-[86px]'
                              }
                            />
                          </div>
                        </div>
                      ) : (
                        <UnitPortrait
                          characterId={previewCharId}
                          evoLevel={1}
                          size={120}
                          countPreview={Math.min(2, Math.max(1, card.amount ?? 2))}
                          animate={animateCardPortraits}
                          animState={isPicked ? 'walk' : 'idle'}
                          responsiveClassName={
                            cardLayout.isCompact
                              ? 'w-[74px] h-[74px] sm:w-[100px] sm:h-[100px]'
                              : 'w-[86px] h-[86px] sm:w-[112px] sm:h-[112px]'
                          }
                        />
                      )}
                    </div>
                  </div>

                  {/* Approved Cartoon Sawtooth Bottom Banner — uniform fixed height across all 3 cards */}
                  <div
                    className={`relative z-10 w-full shrink-0 ${style.bannerBg} h-[50px] sm:h-[58px] px-1.5 sm:px-2 pt-1.5 pb-1.5 flex flex-col items-center justify-center`}
                  >
                    <svg
                      viewBox="0 0 120 12"
                      preserveAspectRatio="none"
                      className="absolute -top-[10px] left-0 w-full h-[11px] pointer-events-none"
                      aria-hidden="true"
                    >
                      <path
                        d="M0,12 L0,8 L15,1 L30,9 L45,1 L60,9 L75,1 L90,9 L105,1 L120,8 L120,12 Z"
                        fill={style.bannerFillHex}
                      />
                      <path
                        d="M0,8 L15,1 L30,9 L45,1 L60,9 L75,1 L90,9 L105,1 L120,8"
                        fill="none"
                        stroke={style.sawtoothStroke}
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                    </svg>

                    <div className="w-full font-display font-black text-[11px] sm:text-[14px] text-white text-stroke-cartoon leading-[1.12] break-words">
                      {card.title}
                    </div>
                    {bannerSubtitle && (
                      <div
                        className={`w-full text-[8.5px] sm:text-[10px] font-black leading-[1.12] break-words mt-0.5 ${style.subtitleClass}`}
                      >
                        {bannerSubtitle}
                      </div>
                    )}
                  </div>

                  {/* Chosen Confirmation Stamp */}
                  {isPicked && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.65 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute inset-0 bg-emerald-400/25 flex items-center justify-center pointer-events-none z-20"
                    >
                      <div className="bg-[#22c55e] text-white border-[2.5px] border-[#181026] rounded-xl px-2.5 py-1 font-display font-black text-xs text-stroke-cartoon shadow-[0_3px_0_#181026] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>PICKED</span>
                      </div>
                    </motion.div>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
};
