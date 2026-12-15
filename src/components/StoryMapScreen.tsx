import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Heart,
  HelpCircle,
  Hourglass,
  Lock,
  Palette,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTER_MAP, RARITY_META } from '../game/roster';
import { sound } from '../game/sound';
import {
  CAMPAIGN_COSMETICS,
  CAMPAIGN_PREMISE,
  COSMETIC_MAP,
  getBattlesForRegion,
  getNextUnlockedBattle,
  isRegionUnlocked,
  RARE_CAMPAIGN_CARDS,
  STORY_BATTLES,
  STORY_REGIONS,
  STORY_REGION_MAP,
} from '../game/storyCampaign';
import {
  CosmeticId,
  PlayerProgress,
  StoryBattleNode,
  StoryDifficulty,
  StoryRegion,
  StoryRegionId,
} from '../game/types';
import { GoldDiamondsBar, RoleCartoonIcon, StarLevelBadge } from './CartoonUnitCard';
import { MapCameraTarget, StoryWorldMap } from './StoryWorldMap';
import { UnitPortrait } from './UnitPortrait';

interface StoryMapScreenProps {
  progress: PlayerProgress;
  onStartStoryBattle: (battle: StoryBattleNode) => void;
  onSetDifficulty: (difficulty: StoryDifficulty) => void;
  onEquipCosmetic: (cosmeticId: CosmeticId) => void;
  onMarkIntroSeen: () => void;
  onBack: () => void;
}

export const StoryMapScreen: React.FC<StoryMapScreenProps> = ({
  progress,
  onStartStoryBattle,
  onSetDifficulty,
  onEquipCosmetic,
  onMarkIntroSeen,
  onBack,
}) => {
  const completedIds = progress.story.completedBattleIds;
  const nextBattle = useMemo(() => getNextUnlockedBattle(completedIds), [completedIds]);

  const [selectedRegionId, setSelectedRegionId] = useState<StoryRegionId>(nextBattle.regionId);
  const [chapterFilter, setChapterFilter] = useState<'all' | 1 | 2>('all');
  const [cameraTarget, setCameraTarget] = useState<MapCameraTarget | null>(null);
  const [previewBattle, setPreviewBattle] = useState<StoryBattleNode | null>(null);
  const [secretHintBattle, setSecretHintBattle] = useState<StoryBattleNode | null>(null);
  const [showPremise, setShowPremise] = useState<boolean>(!progress.story.introSeen);
  const [showVault, setShowVault] = useState<boolean>(false);

  const totalBattles = STORY_BATTLES.length;
  const completedCount = completedIds.length;
  const progressPct = Math.round((completedCount / totalBattles) * 100);
  const completedRegionsCount = progress.story.completedRegionIds.length;

  const visibleRegions = useMemo(
    () =>
      chapterFilter === 'all'
        ? STORY_REGIONS
        : STORY_REGIONS.filter((r) => r.chapter === chapterFilter),
    [chapterFilter]
  );

  const handleClosePremise = () => {
    sound.playClick();
    setShowPremise(false);
    if (!progress.story.introSeen) {
      onMarkIntroSeen();
    }
  };

  const handleFocusRegion = (region: StoryRegion) => {
    setSelectedRegionId(region.id);
    setCameraTarget({
      xPct: region.focusX,
      yPct: region.focusY,
      zoom: region.focusZoom,
      nonce: Date.now() + Math.random(),
    });
  };

  const handleFocusNextObjective = () => {
    sound.playDraftPick();
    setSelectedRegionId(nextBattle.regionId);
    setCameraTarget({
      xPct: nextBattle.mapX,
      yPct: nextBattle.mapY,
      zoom: 1.55,
      nonce: Date.now() + Math.random(),
    });
    setPreviewBattle(nextBattle);
  };

  const equippedCosmetic = COSMETIC_MAP[progress.story.equippedCosmeticId] ?? CAMPAIGN_COSMETICS[0];

  return (
    <div className="arkana-ui-screen arkana-story-screen h-dvh w-full flex flex-col overflow-hidden">
      {/* Compact Top Campaign Header */}
      <header className="shrink-0 z-30 bg-slate-900/95 backdrop-blur-md text-white border-b-2 border-slate-700 px-2.5 sm:px-4 py-2">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onBack();
            }}
            className="h-9 px-2.5 sm:px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </button>

          <div className="text-center min-w-0 flex-1">
            <h1 className="font-display font-bold text-base sm:text-xl text-amber-300 leading-none truncate">
              THE SHATTERED REALMS
            </h1>
            <div className="mt-1 flex items-center justify-center gap-2 text-[10px] sm:text-[11px] font-bold text-sky-200">
              <span className="font-num">
                {completedCount}/{totalBattles} Stages ({progressPct}%)
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-amber-300 font-num">
                <Trophy className="w-3 h-3" /> {completedRegionsCount}/{STORY_REGIONS.length} Realms
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowVault(true);
              }}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-purple-600/30 hover:bg-purple-600/45 border border-purple-400/70 text-purple-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Palette className="w-4 h-4 text-fuchsia-300" />
              <span className="hidden sm:inline">Rewards</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowPremise(true);
              }}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/60 text-amber-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Lore</span>
            </button>
          </div>
        </div>
        <div className="max-w-6xl mx-auto flex items-center justify-center gap-1.5 pt-2">
          <span className="text-[10px] font-black uppercase tracking-wide text-slate-400 mr-1">Difficulty</span>
          {(['easy', 'normal', 'hard', 'nightmare'] as const).map((difficulty) => (
            <button
              key={difficulty}
              type="button"
              onClick={() => { sound.playClick(); onSetDifficulty(difficulty); }}
              className={`rounded-lg border px-2.5 py-1 text-[10px] sm:text-xs font-black capitalize transition-colors ${progress.story.storyDifficulty === difficulty ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-slate-600 bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              {difficulty}
            </button>
          ))}
        </div>
      </header>

      {/* Main Interactive Fantasy World Map Viewport */}
      <StoryWorldMap
        completedIds={completedIds}
        completedRegionIds={progress.story.completedRegionIds}
        nextBattle={nextBattle}
        selectedRegionId={selectedRegionId}
        cameraTarget={cameraTarget}
        onSelectBattle={(battle) => {
          setSelectedRegionId(battle.regionId);
          setPreviewBattle(battle);
        }}
        onSelectLockedSecret={(battle) => setSecretHintBattle(battle)}
        onSelectRegion={handleFocusRegion}
      />

      {/* Sleek Bottom Region Navigator & Next Objective Dock */}
      <footer className="shrink-0 z-30 bg-slate-900/96 border-t-2 border-slate-700 px-2.5 sm:px-4 py-2 text-white">
        <div className="max-w-6xl mx-auto flex flex-col gap-2">
          {/* Chapter Filter + 8-Region Quick-Jump Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700 shrink-0">
              {(['all', 1, 2] as const).map((ch) => (
                <button
                  key={String(ch)}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setChapterFilter(ch);
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-extrabold uppercase cursor-pointer transition-colors ${
                    chapterFilter === ch
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {ch === 'all' ? 'All' : `Ch.${ch}`}
                </button>
              ))}
            </div>

            {visibleRegions.map((region) => {
              const unlocked = isRegionUnlocked(region.id, completedIds);
              const regionCleared = progress.story.completedRegionIds.includes(region.id);
              const rBattles = getBattlesForRegion(region.id);
              const rDone = rBattles.filter((b) => completedIds.includes(b.id)).length;
              const active = selectedRegionId === region.id;

              return (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    handleFocusRegion(region);
                  }}
                  className={`px-2.5 py-1 rounded-xl border-2 text-left transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-white shadow'
                      : unlocked
                      ? 'bg-slate-800 text-white border-slate-600 hover:border-amber-300/80'
                      : 'bg-slate-900/80 text-slate-400 border-slate-700/70 opacity-85'
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-md flex items-center justify-center shrink-0 font-num font-bold text-[10px] ${
                      regionCleared
                        ? 'bg-emerald-500 text-white'
                        : unlocked
                        ? active
                          ? 'bg-slate-950 text-amber-300'
                          : 'bg-slate-700 text-amber-300'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {regionCleared ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : unlocked ? (
                      region.order
                    ) : (
                      <Lock className="w-2.5 h-2.5" />
                    )}
                  </span>
                  <div className="leading-tight">
                    <div className="font-display font-bold text-[11px] whitespace-nowrap">
                      {region.name}
                    </div>
                    <div
                      className={`text-[9px] font-num font-bold ${
                        active ? 'text-slate-900' : regionCleared ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      {unlocked ? `${rDone}/${rBattles.length}` : 'Locked'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Jump to Next Battle Bar */}
          <div className="flex items-center justify-between gap-2.5 bg-slate-800/90 border border-slate-700 rounded-2xl px-2.5 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-b from-[#fde047] to-[#f59e0b] border-[2.5px] border-[#181026] shadow-[0_2px_0_#181026] flex items-center justify-center shrink-0 overflow-hidden">
                <UnitPortrait
                  characterId={nextBattle.bossEntity?.characterId ?? nextBattle.commanderPortraitId}
                  evoLevel={nextBattle.bossEntity?.evoLevel ?? nextBattle.commanderPortraitEvo}
                  size={38}
                />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  {completedCount >= totalBattles ? 'Campaign Mastered!' : 'Next Campaign Stage'}
                </div>
                <div className="font-display font-bold text-xs sm:text-sm truncate">
                  {STORY_REGION_MAP[nextBattle.regionId].name} · {nextBattle.title}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleFocusNextObjective}
              className="btn-game-gold px-3.5 py-2 rounded-xl font-display font-bold text-xs sm:text-sm text-slate-950 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>Battle</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Campaign Story Lore Modal */}
      <AnimatePresence>
        {showPremise && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              className="bg-white rounded-3xl game-card-frame max-w-md w-full overflow-hidden"
            >
              <div className="bg-gradient-to-r from-indigo-700 via-purple-700 to-amber-600 px-5 py-5 text-white text-center relative">
                <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-amber-400/25 border-2 border-amber-300 mb-2">
                  <Crown className="w-7 h-7 text-amber-300" />
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-stroke-sm">
                  {CAMPAIGN_PREMISE.title}
                </h2>
                <p className="text-xs sm:text-sm font-bold text-amber-200 mt-1">
                  {CAMPAIGN_PREMISE.tagline}
                </p>
              </div>
              <div className="p-5 bg-amber-50/80 space-y-3">
                {CAMPAIGN_PREMISE.paragraphs.map((p, i) => (
                  <p key={i} className="text-sm font-semibold text-slate-800 leading-relaxed">
                    {p}
                  </p>
                ))}
                <button
                  type="button"
                  onClick={handleClosePremise}
                  className="btn-game-gold w-full py-3.5 rounded-2xl font-display font-bold text-lg text-slate-950 mt-2 cursor-pointer"
                >
                  Explore World Map
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Locked Secret Stage Hint Modal */}
      <AnimatePresence>
        {secretHintBattle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
              className="bg-slate-900 text-white rounded-3xl border-[3px] border-fuchsia-400 max-w-sm w-full p-5 shadow-2xl text-center"
            >
              <div className="mx-auto h-14 w-14 rounded-2xl bg-fuchsia-500/20 border-2 border-fuchsia-400 flex items-center justify-center mb-3">
                <HelpCircle className="w-8 h-8 text-fuchsia-300" />
              </div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-fuchsia-300">
                Hidden Secret Trail
              </div>
              <h3 className="font-display font-bold text-xl text-white mt-0.5">
                Uncharted Territory
              </h3>
              <p className="text-sm font-semibold text-slate-200 mt-2 leading-relaxed">
                {secretHintBattle.secretHint ??
                  'Conquer nearby guardian encounters to reveal this secret stage.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSecretHintBattle(null);
                }}
                className="mt-4 w-full py-2.5 rounded-2xl bg-fuchsia-600 hover:bg-fuchsia-500 font-display font-bold text-base cursor-pointer"
              >
                Got It
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Campaign Rewards, Cosmetics Wardrobe & Boss Trophies Modal */}
      <AnimatePresence>
        {showVault && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.93, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              className="bg-white rounded-3xl game-card-frame max-w-lg w-full overflow-hidden my-auto max-h-[88dvh] flex flex-col"
            >
              <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-sky-700 px-5 py-4 text-white flex items-center justify-between shrink-0">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                    Campaign Unlocks
                  </div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl leading-tight">
                    Rewards &amp; Cosmetics
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setShowVault(false);
                  }}
                  aria-label="Close rewards vault"
                  className="h-9 w-9 rounded-xl bg-slate-950/35 hover:bg-slate-950/55 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 bg-slate-50 overflow-y-auto space-y-4">
                {/* 1. Army Aura Cosmetics (purely visual) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-purple-600" />
                      <span>Army Aura Cosmetics</span>
                    </h3>
                    <span className="text-[11px] font-bold text-slate-500">
                      Equipped: {equippedCosmetic.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {CAMPAIGN_COSMETICS.map((cos) => {
                      const unlocked = progress.story.unlockedCosmetics.includes(cos.id);
                      const equipped = progress.story.equippedCosmeticId === cos.id;
                      return (
                        <button
                          key={cos.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            sound.playDraftPick();
                            onEquipCosmetic(cos.id);
                          }}
                          className={`p-2.5 rounded-2xl border-2 text-left transition-all flex items-center gap-2.5 ${
                            equipped
                              ? 'bg-amber-50 border-amber-500 shadow-sm'
                              : unlocked
                              ? 'bg-white border-slate-200 hover:border-purple-400 cursor-pointer'
                              : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <div
                            className={`h-10 w-10 rounded-xl bg-gradient-to-br ${cos.badgeGradient} border-2 border-slate-900 flex items-center justify-center shrink-0 text-white`}
                          >
                            {unlocked ? (
                              equipped ? (
                                <Check className="w-5 h-5 stroke-[3]" />
                              ) : (
                                <Sparkles className="w-5 h-5" />
                              )
                            ) : (
                              <Lock className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 leading-tight">
                            <div className="font-display font-bold text-xs text-slate-900 truncate">
                              {cos.name}
                            </div>
                            <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                              {equipped ? 'Equipped' : unlocked ? 'Tap to Equip' : 'Secret Stage Unlock'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Campaign Rare Power Surge Cards */}
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-900 mb-1.5 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Rare Campaign Cards ({progress.story.unlockedRareCards.length}/{RARE_CAMPAIGN_CARDS.length})</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {RARE_CAMPAIGN_CARDS.map((card) => {
                      const unlocked = progress.story.unlockedRareCards.includes(card.id);
                      return (
                        <div
                          key={card.id}
                          className={`p-2.5 rounded-2xl border-2 ${
                            unlocked
                              ? 'bg-amber-50/70 border-amber-300'
                              : 'bg-slate-100 border-slate-200 opacity-65'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display font-bold text-xs text-slate-900 truncate">
                              {card.title}
                            </span>
                            {unlocked ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[10px] font-semibold text-slate-600 mt-0.5 leading-snug">
                            {card.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Unlocked Starting Hero Abilities & Boss Trophies */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white border-2 border-slate-200 rounded-2xl p-2.5">
                    <div className="text-[10px] font-extrabold uppercase text-indigo-600">
                      Hero Abilities Unlocked
                    </div>
                    <div className="font-num font-extrabold text-lg text-slate-900 mt-0.5">
                      {progress.story.unlockedAbilities.length} Heroes
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 leading-tight mt-0.5">
                      Start battles with their secondary ability trait already active.
                    </div>
                  </div>
                  <div className="bg-white border-2 border-slate-200 rounded-2xl p-2.5">
                    <div className="text-[10px] font-extrabold uppercase text-amber-600">
                      Boss Trophies Claimed
                    </div>
                    <div className="font-num font-extrabold text-lg text-slate-900 mt-0.5">
                      {progress.story.claimedBossTrophies.length} Trophies
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 leading-tight mt-0.5">
                      Earned from conquering Giant Realm Bosses &amp; Secret Guardians.
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rich Stage / Boss / Challenge Detail Modal */}
      <AnimatePresence>
        {previewBattle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.92, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 14 }}
              className="bg-white rounded-3xl game-card-frame max-w-lg w-full overflow-hidden my-auto max-h-[92dvh] flex flex-col"
            >
              {/* Stage Header Banner */}
              <div
                className={`shrink-0 bg-gradient-to-r ${
                  previewBattle.isSecret
                    ? 'from-purple-800 via-fuchsia-700 to-indigo-800'
                    : previewBattle.isBoss
                    ? 'from-rose-700 via-red-700 to-amber-600'
                    : STORY_REGION_MAP[previewBattle.regionId].themeGradient
                } px-4 sm:px-5 py-3.5 text-white relative`}
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPreviewBattle(null);
                  }}
                  aria-label="Close battle preview"
                  className="absolute top-3 right-3 h-9 w-9 rounded-xl bg-slate-950/40 hover:bg-slate-950/60 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-3 pr-8">
                  <div className="relative h-16 w-16 rounded-2xl bg-gradient-to-b from-[#fff499] via-[#ffcc38] to-[#ef8e0c] border-[3px] border-[#181026] flex items-center justify-center shrink-0 overflow-hidden shadow-[0_4px_0_#181026]">
                    <div
                      className="pointer-events-none absolute inset-[2px] rounded-[12px] border-[1.5px] border-white/55"
                      aria-hidden="true"
                    />
                    <UnitPortrait
                      characterId={
                        previewBattle.bossEntity?.characterId ?? previewBattle.commanderPortraitId
                      }
                      evoLevel={
                        previewBattle.bossEntity?.evoLevel ?? previewBattle.commanderPortraitEvo
                      }
                      size={64}
                      animate
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                      {previewBattle.isSecret ? (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Secret Stage · {STORY_REGION_MAP[previewBattle.regionId].name}</span>
                        </>
                      ) : previewBattle.stageKind === 'chapter_boss' ? (
                        <>
                          <Crown className="w-3.5 h-3.5" />
                          <span>Chapter {previewBattle.chapter} Boss</span>
                        </>
                      ) : previewBattle.stageKind === 'region_boss' ? (
                        <>
                          <Skull className="w-3.5 h-3.5" />
                          <span>Region Boss · {STORY_REGION_MAP[previewBattle.regionId].name}</span>
                        </>
                      ) : previewBattle.stageKind === 'mini_boss' ? (
                        <>
                          <Flame className="w-3.5 h-3.5" />
                          <span>Mini-Boss Encounter</span>
                        </>
                      ) : previewBattle.challenge ? (
                        <>
                          <Hourglass className="w-3.5 h-3.5" />
                          <span>{previewBattle.challenge.badgeLabel}</span>
                        </>
                      ) : (
                        <>
                          <Swords className="w-3.5 h-3.5" />
                          <span>
                            {STORY_REGION_MAP[previewBattle.regionId].name} · Stage{' '}
                            {previewBattle.indexInRegion}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display font-bold text-xl sm:text-2xl text-stroke-sm leading-tight truncate">
                      {previewBattle.title}
                    </h2>
                    <div className="text-xs font-bold text-white/95">
                      {previewBattle.bossEntity
                        ? `${previewBattle.bossEntity.name} · ${previewBattle.bossEntity.title}`
                        : `${previewBattle.commanderName} · ${previewBattle.commanderTitle}`}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 space-y-3 overflow-y-auto">
                {/* Story Intro */}
                {previewBattle.storyIntro && (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-2.5 text-xs sm:text-sm font-semibold text-amber-950 leading-snug">
                    {previewBattle.storyIntro}
                  </div>
                )}

                {/* Challenge Rule Callout */}
                {previewBattle.challenge && (
                  <div className="bg-sky-50 border-2 border-sky-300 rounded-2xl p-2.5 flex items-start gap-2.5">
                    <div className="h-8 w-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                      <Hourglass className="w-4 h-4" />
                    </div>
                    <div className="text-xs leading-snug">
                      <div className="font-display font-bold text-sm text-sky-950">
                        {previewBattle.challenge.badgeLabel}
                      </div>
                      <p className="text-sky-900/90 font-semibold mt-0.5">
                        {previewBattle.challenge.ruleSummary}
                      </p>
                    </div>
                  </div>
                )}

                {/* Giant Multi-Phase Boss Intel Card */}
                {previewBattle.bossEntity && (
                  <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display font-bold text-sm text-rose-950 flex items-center gap-1.5">
                        <Skull className="w-4 h-4 text-rose-600" />
                        <span>
                          Giant Boss: {previewBattle.bossEntity.name} ({previewBattle.bossEntity.maxPhases}{' '}
                          Phases)
                        </span>
                      </div>
                      <span className="text-[10px] font-extrabold uppercase bg-rose-600 text-white px-2 py-0.5 rounded-lg">
                        Live Boss Unit
                      </span>
                    </div>
                    <div className="space-y-1">
                      {previewBattle.bossEntity.phaseNames.map((pName, idx) => (
                        <div
                          key={pName}
                          className="text-[11px] bg-white/85 border border-rose-200 rounded-xl px-2.5 py-1.5 leading-snug"
                        >
                          <span className="font-extrabold text-rose-700">
                            Phase {idx + 1} · {pName}:{' '}
                          </span>
                          <span className="font-semibold text-slate-700">
                            {previewBattle.bossEntity?.phaseDescriptions[idx]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Enemy Squad Preview */}
                <div>
                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-600 mb-1.5">
                    <span>
                      {previewBattle.bossEntity ? 'Boss Guard Squads' : 'Enemy Commander Army'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-600 font-num">
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-700" />
                      {previewBattle.enemyLives} Lives · Lv.{previewBattle.enemyStartEvo} Start
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 pt-1.5">
                    {previewBattle.enemyRoster.map((cid, i) => {
                      const def = CHARACTER_MAP[cid];
                      if (!def) return null;
                      const rarity = RARITY_META[def.rarity];
                      const evoLv =
                        i === 0 || previewBattle.isBoss
                          ? previewBattle.enemyStartEvo
                          : Math.max(
                              1,
                              previewBattle.enemyStartEvo -
                                (previewBattle.difficulty <= 3 ? 1 : 0)
                            );
                      return (
                        <div
                          key={`${cid}_${i}`}
                          className={`relative rounded-[16px] border-[2.5px] border-[#181026] bg-gradient-to-b ${rarity.cardBodyGradient} shadow-[0_3px_0_#181026] pt-2.5 pb-1.5 px-1 flex flex-col items-center text-center`}
                        >
                          <div
                            className="pointer-events-none absolute inset-[2px] rounded-[12px] border-[1.5px] border-white/50"
                            aria-hidden="true"
                          />
                          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10">
                            <GoldDiamondsBar
                              filled={def.rarity === 'legendary' || def.rarity === 'epic' ? 3 : def.rarity === 'rare' ? 2 : 1}
                              size="sm"
                            />
                          </div>
                          <div className="absolute -top-2 -right-1.5 z-10">
                            <StarLevelBadge value={`L${evoLv}`} size="sm" color="blue" />
                          </div>
                          <div className="relative z-10">
                            <UnitPortrait characterId={cid} evoLevel={evoLv} size={46} />
                          </div>
                          <div className="relative z-10 font-display font-black text-[10px] text-white text-stroke-cartoon truncate max-w-full mt-0.5 leading-tight">
                            {def.name}
                          </div>
                          <div
                            className={`relative z-10 mt-1 w-full rounded-lg border-[1.5px] border-[#181026] ${rarity.ribbonBg} py-0.5 px-1 inline-flex items-center justify-center gap-0.5`}
                          >
                            <RoleCartoonIcon role={def.role} className="w-2.5 h-2.5 shrink-0" />
                            <span className="text-[8.5px] font-black text-white text-stroke-cartoon truncate">
                              {def.role}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Victory Rewards Preview (Zero Synergy Bonuses!) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                    <span>
                      {completedIds.includes(previewBattle.id)
                        ? 'Replay Victory Rewards'
                        : 'First-Clear Campaign Rewards'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-blue-600">
                      <Shield className="w-3 h-3" /> {previewBattle.playerLives} Player Lives
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-lg font-num">
                      <Coins className="w-3.5 h-3.5 text-amber-500" /> +
                      {completedIds.includes(previewBattle.id)
                        ? Math.round(previewBattle.rewards.gold * 0.45)
                        : previewBattle.rewards.gold}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-cyan-50 text-cyan-800 border border-cyan-200 px-2 py-0.5 rounded-lg font-num">
                      <Gem className="w-3.5 h-3.5 text-cyan-500" /> +
                      {completedIds.includes(previewBattle.id) ? 0 : previewBattle.rewards.gems}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-lg font-num">
                      <Sparkles className="w-3.5 h-3.5 text-blue-500" /> +
                      {completedIds.includes(previewBattle.id) ? 0 : previewBattle.rewards.xp}{' '}
                      XP
                    </span>
                    <span className="inline-flex items-center gap-1 bg-violet-50 text-violet-800 border border-violet-200 px-2 py-0.5 rounded-lg font-num">
                      <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                      Essence earned on victory
                    </span>
                    {!completedIds.includes(previewBattle.id) &&
                      previewBattle.rewards.unlockUnitId && (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg">
                          Hero: {CHARACTER_MAP[previewBattle.rewards.unlockUnitId]?.name}
                        </span>
                      )}
                    {!completedIds.includes(previewBattle.id) &&
                      previewBattle.rewards.unlockAbilityCharacterId && (
                        <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-lg">
                          Ability:{' '}
                          {CHARACTER_MAP[previewBattle.rewards.unlockAbilityCharacterId]?.name}
                        </span>
                      )}
                    {!completedIds.includes(previewBattle.id) &&
                      previewBattle.rewards.unlockCosmeticId && (
                        <span className="inline-flex items-center gap-1 bg-fuchsia-50 text-fuchsia-800 border border-fuchsia-200 px-2 py-0.5 rounded-lg">
                          Cosmetic: {COSMETIC_MAP[previewBattle.rewards.unlockCosmeticId]?.name}
                        </span>
                      )}
                    {!completedIds.includes(previewBattle.id) &&
                      previewBattle.rewards.unlockRareCardId && (
                        <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-lg">
                          Rare Card:{' '}
                          {RARE_CAMPAIGN_CARDS.find(
                            (c) => c.id === previewBattle.rewards.unlockRareCardId
                          )?.title ?? 'Power Surge'}
                        </span>
                      )}
                    {!completedIds.includes(previewBattle.id) &&
                      previewBattle.rewards.evolutionDiscovery && (
                        <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-lg">
                          Evo Lv.{previewBattle.rewards.evolutionDiscovery.level}{' '}
                          {CHARACTER_MAP[previewBattle.rewards.evolutionDiscovery.characterId]?.name}
                        </span>
                      )}
                    {!completedIds.includes(previewBattle.id) &&
                      previewBattle.rewards.bossTrophyName && (
                        <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-lg">
                          <Trophy className="w-3 h-3" /> {previewBattle.rewards.bossTrophyName}
                        </span>
                      )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setPreviewBattle(null);
                    }}
                    className="py-3 rounded-2xl bg-slate-200 hover:bg-slate-300 font-display font-bold text-slate-800 text-base cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playDraftPick();
                      const target = previewBattle;
                      setPreviewBattle(null);
                      onStartStoryBattle(target);
                    }}
                    className="col-span-2 btn-game-gold py-3 px-4 rounded-2xl font-display font-bold text-lg text-slate-950 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Swords className="w-5 h-5" />
                    <span>DRAFT &amp; BATTLE</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
