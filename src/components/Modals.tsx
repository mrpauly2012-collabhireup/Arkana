import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Download,
  Gem,
  HardDrive,
  Home,
  Info,
  RotateCcw,
  Share,
  Smartphone,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { getTotalUnitCount } from '../game/matchManager';
import { OfflineManagerState } from '../game/offlineManager';
import { CHARACTERS, CHARACTER_MAP, RARITY_META } from '../game/roster';
import { sound } from '../game/sound';
import {
  COSMETIC_MAP,
  RARE_CAMPAIGN_CARDS,
  STORY_BATTLES,
  STORY_REGION_MAP,
} from '../game/storyCampaign';
import {
  ArmyState,
  BattleRewardBreakdown,
  CosmeticId,
  MAX_EVOLUTION_LEVEL,
  PlayerProgress,
  RareCampaignCardId,
  ShopCosmeticId,
  StoryBattleNode,
  UnitBattleContribution,
  UnitExpGainSummary,
} from '../game/types';
import { GoldDiamondsBar, RoleCartoonIcon, StarLevelBadge } from './CartoonUnitCard';
import { UnitPortrait } from './UnitPortrait';

interface SettingsModalProps {
  progress: PlayerProgress;
  offline: OfflineManagerState;
  onUpdateProgress: (next: PlayerProgress) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  progress,
  offline,
  onUpdateProgress,
  onResetProgress,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(progress.playerName);
  const [confirmClearSave, setConfirmClearSave] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const handleSaveName = () => {
    const trimmed = nameInput.trim().slice(0, 18) || 'Commander';
    onUpdateProgress({ ...progress, playerName: trimmed });
    sound.playClick();
  };

  const evoDiscoveryTotal = Object.values(progress.discoveredEvolutions).reduce(
    (sum, lv) => sum + Math.max(0, lv - 1),
    0
  );

  return (
    <div className="arkana-settings-modal fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl game-card-frame max-w-md w-full overflow-hidden my-auto max-h-[92dvh] flex flex-col">
        <div className="shrink-0 bg-gradient-to-r from-sky-500 to-blue-600 px-5 py-3.5 text-white flex items-center justify-between">
          <h2 className="font-display font-bold text-2xl text-stroke-sm">Game Settings</h2>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="Close settings"
            className="h-9 w-9 rounded-xl bg-slate-950/35 hover:bg-slate-950/55 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50">
          {/* Commander Name */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Commander Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={18}
                className="flex-1 rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>

          {/* Audio & Gameplay Toggles */}
          <div className="space-y-2.5 bg-white border border-slate-200 rounded-2xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800 inline-flex items-center gap-2">
                {progress.settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-blue-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                Sound Effects
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextEnabled = !progress.settings.soundEnabled;
                  sound.enabled = nextEnabled;
                  if (nextEnabled) sound.playClick();
                  onUpdateProgress({
                    ...progress,
                    settings: { ...progress.settings, soundEnabled: nextEnabled },
                  });
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  progress.settings.soundEnabled
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {progress.settings.soundEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-sm font-bold text-slate-800">Default Battle Speed</span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {([1, 2, 3] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onUpdateProgress({
                        ...progress,
                        settings: { ...progress.settings, battleSpeed: spd },
                      });
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-num font-bold cursor-pointer ${
                      progress.settings.battleSpeed === spd
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-sm font-bold text-slate-800">Floating Damage Numbers</span>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onUpdateProgress({
                    ...progress,
                    settings: {
                      ...progress.settings,
                      showDamageNumbers: !progress.settings.showDamageNumbers,
                    },
                  });
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  progress.settings.showDamageNumbers
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {progress.settings.showDamageNumbers ? 'Shown' : 'Hidden'}
              </button>
            </div>
          </div>

          {/* DOWNLOAD GAME / OFFLINE PLAY SECTION */}
          <div className="bg-white border-2 border-sky-200 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900 leading-tight">
                    Download Game / Offline Play
                  </h3>
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                    {offline.isOnline ? (
                      <>
                        <Wifi className="w-3 h-3 text-emerald-600" />
                        <span>Online</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3 h-3 text-amber-600" />
                        <span>Offline Mode Active</span>
                      </>
                    )}
                    {offline.isStandalone && (
                      <span className="ml-1 text-blue-600">· Installed App</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Badge */}
              <span
                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold shrink-0 ${
                  offline.status === 'ready'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : offline.status === 'downloading'
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : offline.status === 'unsupported' || offline.status === 'error'
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {offline.status === 'ready'
                  ? 'Offline Ready'
                  : offline.status === 'downloading'
                    ? `${offline.progressPct}%`
                    : offline.status === 'unsupported'
                      ? 'HTTPS Needed'
                      : offline.status === 'error'
                        ? 'Limited'
                        : 'Not Cached'}
              </span>
            </div>

            {/* Live Status Confirmation & Cached Stats */}
            <div
              className={`rounded-xl p-2.5 text-xs font-semibold flex items-start gap-2 ${
                offline.status === 'ready'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-slate-50 text-slate-700 border border-slate-200'
              }`}
            >
              {offline.status === 'ready' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div>{offline.statusMessage}</div>
                {offline.cachedFileCount > 0 && (
                  <div className="text-[11px] text-slate-600 font-num">
                    Cached assets: {offline.cachedFileCount} files
                    {offline.estimatedSizeLabel ? ` · Storage: ${offline.estimatedSizeLabel}` : ''}
                  </div>
                )}
              </div>
            </div>

            {/* Download Progress Bar */}
            {offline.status === 'downloading' && (
              <div className="space-y-1">
                <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full transition-all duration-200"
                    style={{ width: `${offline.progressPct}%` }}
                  />
                </div>
                <div className="text-[11px] font-bold text-slate-500 text-right font-num">
                  Caching game files... {offline.progressPct}%
                </div>
              </div>
            )}

            {/* Action Buttons: Download Offline / Install PWA / iOS Guide / Remove */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={offline.status === 'downloading' || !offline.swSupported}
                onClick={() => {
                  sound.playDraftPick();
                  void offline.downloadForOffline();
                }}
                className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  offline.status === 'downloading' || !offline.swSupported
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : offline.status === 'ready'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow'
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow'
                }`}
              >
                <Download className="w-4 h-4" />
                <span>
                  {offline.status === 'downloading'
                    ? 'Downloading Assets...'
                    : offline.status === 'ready'
                      ? 'Update Offline Cache'
                      : 'Download for Offline Play'}
                </span>
              </button>

              {/* Native Chromium / Android Install Prompt Button (hides automatically when standalone) */}
              {!offline.isStandalone && offline.isInstallable && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playDraftPick();
                    void offline.installApp();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 border-2 border-slate-900 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Install Game to Home Screen</span>
                </button>
              )}

              {/* iOS Safari Install Guide Button */}
              {!offline.isStandalone && !offline.isInstallable && offline.isIOS && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setShowIOSGuide((v) => !v);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-900 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share className="w-3.5 h-3.5" />
                  <span>How to Install on iPhone / iPad</span>
                </button>
              )}

              {showIOSGuide && (
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-2.5 text-xs text-sky-950 font-semibold leading-relaxed">
                  1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                  <br />
                  2. Tap <strong>Add to Home Screen</strong> to launch ARKANA fullscreen offline.
                </div>
              )}

              {/* Remove Offline Installation Button */}
              {(offline.status === 'ready' || offline.cachedFileCount > 0 || offline.swActive) && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    void offline.removeOfflineInstallation();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Offline Installation</span>
                </button>
              )}
            </div>

            {/* Honest Hosting / HTTPS Environment Explanation */}
            {offline.environmentNote && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 text-[11px] font-semibold text-amber-950 leading-snug">
                {offline.environmentNote}
              </div>
            )}
          </div>

          {/* LOCAL SAVE DATA & CLEAR SAVE WITH WARNING */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-600">
              <HardDrive className="w-4 h-4 text-slate-500" />
              <span>Local Save Data</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                <div className="text-[10px] font-bold text-slate-500">Story Mode</div>
                <div className="font-num font-bold text-sm text-indigo-700">
                  {progress.story.completedBattleIds.length}/{STORY_BATTLES.length}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                <div className="text-[10px] font-bold text-slate-500">Heroes</div>
                <div className="font-num font-bold text-sm text-emerald-700">
                  {progress.discoveredUnits.length}/{CHARACTERS.length}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2">
                <div className="text-[10px] font-bold text-slate-500">Evolutions</div>
                <div className="font-num font-bold text-sm text-purple-700">
                  +{evoDiscoveryTotal} Found
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 font-semibold flex items-center justify-between">
              <span>
                Matches: <strong className="font-num text-slate-800">{progress.matchesPlayed}</strong> ·
                Best Round: <strong className="font-num text-slate-800">{progress.highestRound}</strong>
              </span>
              <span className="text-emerald-700 font-bold">Auto-Saved</span>
            </div>

            {!confirmClearSave ? (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setConfirmClearSave(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Local Save</span>
              </button>
            ) : (
              <div className="bg-rose-50 border-2 border-rose-400 rounded-xl p-3 space-y-2">
                <div className="flex items-start gap-2 text-xs font-bold text-rose-900">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    Warning: This permanently erases your Story campaign progress, unlocked regions,
                    collection, evolutions, gold, and settings.
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setConfirmClearSave(false);
                    }}
                    className="py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onResetProgress();
                      setConfirmClearSave(false);
                    }}
                    className="py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                  >
                    Yes, Clear Save
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 p-4 bg-white border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="btn-game-gold w-full py-3 rounded-2xl font-display font-bold text-lg text-slate-950 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

interface MatchEndScreenProps {
  won: boolean;
  roundReached: number;
  playerArmy: ArmyState;
  goldEarned: number;
  gemsEarned: number;
  essenceEarned: number;
  rewardBreakdown: BattleRewardBreakdown;
  victoryAnimationId?: ShopCosmeticId;
  xpEarned: number;
  leveledUp: boolean;
  newLevel: number;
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
  onPlayAgain: () => void;
  onNextStoryBattle?: (next: StoryBattleNode) => void;
  onOpenStoryMap?: () => void;
  onGoHome: () => void;
}

export const MatchEndScreen: React.FC<MatchEndScreenProps> = ({
  won,
  roundReached,
  playerArmy,
  goldEarned,
  gemsEarned,
  essenceEarned,
  rewardBreakdown,
  victoryAnimationId,
  xpEarned,
  leveledUp,
  newLevel,
  unitExpGains = [],
  unitCombatStats = {},
  storyContext,
  onPlayAgain,
  onNextStoryBattle,
  onOpenStoryMap,
  onGoHome,
}) => {
  const [showBattleAnnouncement, setShowBattleAnnouncement] = useState(true);

  useEffect(() => {
    const announcementTimer = window.setTimeout(() => {
      setShowBattleAnnouncement(false);
    }, won ? 2600 : 1900);
    return () => window.clearTimeout(announcementTimer);
  }, [won, victoryAnimationId]);

  const storyBattle = storyContext?.battle;
  const storyRegion = storyBattle ? STORY_REGION_MAP[storyBattle.regionId] : null;
  const isFinalCampaignVictory =
    Boolean(won && storyContext?.regionJustCompleted && storyBattle?.regionId === 'citadel_realm');

  const hasNextStoryBattle = Boolean(won && storyContext?.nextBattle && onNextStoryBattle);
  const victoryAnimationClass = won && victoryAnimationId === 'victory_wildbloom'
    ? 'victory-wildbloom-title'
    : won && victoryAnimationId === 'victory_stormcall'
      ? 'victory-stormcall-title'
      : won && victoryAnimationId === 'victory_crown'
        ? 'animate-bounce'
        : won && victoryAnimationId === 'victory_astral'
          ? 'animate-pulse'
          : '';
  const hasSpecialVictoryEffect = won && (
    victoryAnimationId === 'victory_wildbloom' || victoryAnimationId === 'victory_stormcall'
  );
  const isChapterOrRegionClear = Boolean(won && storyContext?.regionJustCompleted);

  if (showBattleAnnouncement) {
    return (
      <div
        data-testid="battle-announcement"
        aria-live="assertive"
        className="fixed inset-0 z-[70] h-dvh w-full bg-arkana-stars flex items-center justify-center p-4 overflow-hidden"
      >
        {hasSpecialVictoryEffect && (
          <div
            aria-hidden="true"
            className={`victory-particles ${victoryAnimationId === 'victory_wildbloom' ? 'victory-particles-bloom' : 'victory-particles-storm'}`}
          >
            <span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span />
          </div>
        )}
        <div className="relative z-10 w-full max-w-xl rounded-[30px] border-[4px] border-[#181026] bg-gradient-to-b from-[#251754] to-[#120d2b] px-6 py-10 text-center shadow-[0_12px_0_#080617,0_24px_60px_rgba(0,0,0,0.7)]">
          <div className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border-[3px] border-[#181026] ${won ? 'bg-gradient-to-b from-amber-200 to-amber-500' : 'bg-gradient-to-b from-rose-300 to-rose-700'}`}>
            {won
              ? <Trophy className="h-11 w-11 text-[#3b2105]" />
              : <AlertTriangle className="h-11 w-11 text-white" />}
          </div>
          <h1 className={`font-display text-5xl sm:text-7xl font-black tracking-wide text-white text-stroke-cartoon ${victoryAnimationClass}`}>
            {won ? 'VICTORY!' : 'DEFEAT'}
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-violet-100">
            {storyBattle ? storyBattle.title : 'Battle complete'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="match-end-screen"
      className="arkana-ui-screen fixed inset-0 z-40 h-dvh w-full bg-arkana-stars flex items-center justify-center p-2.5 sm:p-4 overflow-hidden"
    >
      <div className="bg-white rounded-[24px] sm:rounded-[28px] border-[4px] border-[#181026] shadow-[0_10px_0_#181026,0_20px_48px_rgba(0,0,0,0.65)] max-w-lg w-full max-h-full flex flex-col overflow-hidden text-center">
        {/* Zone 1: Non-Scrolling Result Header */}
        <div
          className={`shrink-0 px-5 sm:px-6 py-4 sm:py-5 text-white border-b-[3px] border-[#181026] ${
            won
              ? storyContext?.regionJustCompleted
                ? 'bg-gradient-to-b from-[#a855f7] via-[#f59e0b] to-[#ea580c]'
                : victoryAnimationId === 'victory_astral' || victoryAnimationId === 'victory_stormcall'
                  ? 'bg-gradient-to-b from-[#c4b5fd] via-[#9333ea] to-[#312e81]'
                  : victoryAnimationId === 'victory_wildbloom'
                    ? 'bg-gradient-to-b from-[#d9f99d] via-[#65a30d] to-[#166534]'
                    : victoryAnimationId === 'victory_crown'
                      ? 'bg-gradient-to-b from-[#fef3c7] via-[#f59e0b] to-[#b45309]'
                      : 'bg-gradient-to-b from-[#fde047] via-[#fbbf24] to-[#f59e0b]'
              : 'bg-gradient-to-b from-[#4c3a8a] via-[#312266] to-[#1e1345]'
          }`}
        >
          <div className={`inline-flex items-center justify-center h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-[#181026]/35 border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] mb-1.5 ${victoryAnimationClass}`}>
            {won ? (
              <Crown className="w-7 h-7 sm:w-8 sm:h-8 text-[#fef08a] fill-[#fde047]" />
            ) : (
              <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-[#7dd3fc]" />
            )}
          </div>
          <h1 className={`font-display font-black text-2xl sm:text-4xl text-white text-stroke-cartoon leading-tight ${victoryAnimationClass}`}>
            {isFinalCampaignVictory
              ? 'REALMS RESTORED!'
              : storyContext?.regionJustCompleted && won
                ? 'REGION CONQUERED!'
                : won
                  ? 'VICTORY!'
                  : 'DEFEAT'}
          </h1>
          <p className="font-semibold text-xs sm:text-sm text-white/95 mt-1 leading-snug">
            {storyBattle
              ? won
                ? `${storyBattle.title} cleared · ${storyBattle.commanderName} defeated in ${roundReached} rounds!`
                : `${storyBattle.commanderName} held the line at ${storyBattle.title}. Retry to advance!`
              : won
                ? `You conquered the Floating Arena in ${roundReached} rounds!`
                : `Your army fought bravely through Round ${roundReached}.`}
          </p>
        </div>

        {/* Zone 2: Scrollable Results, Unlocks, Rewards & Final Army Body */}
        <div
          data-testid="match-end-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 space-y-4 bg-slate-50"
        >
          {/* Story Outro Dialogue on Victory */}
          {storyBattle && won && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3 text-xs sm:text-sm font-semibold text-amber-950 leading-snug text-left">
              {storyBattle.storyOutro}
            </div>
          )}

          {/* Region / Chapter Completion Celebration */}
          {storyRegion && isChapterOrRegionClear && (
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-2 border-slate-900 rounded-2xl p-3 shadow">
              <div className="font-display font-bold text-base text-amber-300">
                {storyRegion.name} Complete!
              </div>
              <div className="text-xs font-semibold text-white/95 mt-0.5">
                {isFinalCampaignVictory
                  ? 'You have conquered all 8 realms of The Shattered Realms!'
                  : 'Region Bonus claimed & the next Campaign Region is now unlocked!'}
              </div>
            </div>
          )}

          {/* Campaign Unlock Banners (Hero, Ability, Cosmetic, Rare Card, Boss Trophy, Secret Trail, Evolution) */}
          {won &&
            (storyContext?.unlockedUnitId ||
              storyContext?.unlockedAbilityCharacterId ||
              storyContext?.unlockedCosmeticId ||
              storyContext?.unlockedRareCardId ||
              storyContext?.bossTrophyClaimed ||
              (storyContext?.newlyDiscoveredSecrets &&
                storyContext.newlyDiscoveredSecrets.length > 0) ||
              storyContext?.discoveredEvolution) && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {storyContext.unlockedUnitId && (
                  <div className="inline-flex items-center gap-1.5 bg-emerald-100 border-2 border-emerald-400 rounded-2xl px-3 py-1.5 text-xs font-bold text-emerald-950">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Hero Unlocked: {CHARACTER_MAP[storyContext.unlockedUnitId]?.name}
                    </span>
                  </div>
                )}
                {storyContext.unlockedAbilityCharacterId && (
                  <div className="inline-flex items-center gap-1.5 bg-indigo-100 border-2 border-indigo-400 rounded-2xl px-3 py-1.5 text-xs font-bold text-indigo-950">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>
                      Hero Ability Unlocked:{' '}
                      {CHARACTER_MAP[storyContext.unlockedAbilityCharacterId]?.name}
                    </span>
                  </div>
                )}
                {storyContext.unlockedCosmeticId && (
                  <div className="inline-flex items-center gap-1.5 bg-fuchsia-100 border-2 border-fuchsia-400 rounded-2xl px-3 py-1.5 text-xs font-bold text-fuchsia-950">
                    <Crown className="w-4 h-4 text-fuchsia-600 shrink-0" />
                    <span>
                      Cosmetic Unlocked: {COSMETIC_MAP[storyContext.unlockedCosmeticId]?.name}
                    </span>
                  </div>
                )}
                {storyContext.unlockedRareCardId && (
                  <div className="inline-flex items-center gap-1.5 bg-amber-100 border-2 border-amber-400 rounded-2xl px-3 py-1.5 text-xs font-bold text-amber-950">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Rare Card:{' '}
                      {RARE_CAMPAIGN_CARDS.find((c) => c.id === storyContext.unlockedRareCardId)
                        ?.title ?? 'Campaign Surge'}
                    </span>
                  </div>
                )}
                {storyContext.bossTrophyClaimed && (
                  <div className="inline-flex items-center gap-1.5 bg-rose-100 border-2 border-rose-400 rounded-2xl px-3 py-1.5 text-xs font-bold text-rose-950">
                    <Trophy className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Trophy: {storyContext.bossTrophyClaimed}</span>
                  </div>
                )}
                {storyContext.discoveredEvolution && (
                  <div className="inline-flex items-center gap-1.5 bg-purple-100 border-2 border-purple-400 rounded-2xl px-3 py-1.5 text-xs font-bold text-purple-950">
                    <Crown className="w-4 h-4 text-purple-600 shrink-0" />
                    <span>
                      Evolution Discovered:{' '}
                      {CHARACTER_MAP[storyContext.discoveredEvolution.characterId]?.name} Lv.
                      {Math.min(MAX_EVOLUTION_LEVEL, storyContext.discoveredEvolution.level)}
                    </span>
                  </div>
                )}
                {storyContext.newlyDiscoveredSecrets &&
                  storyContext.newlyDiscoveredSecrets.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 bg-purple-900 border-2 border-fuchsia-400 rounded-2xl px-3 py-1.5 text-xs font-bold text-fuchsia-100">
                      <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
                      <span>New Secret Trail Revealed on World Map!</span>
                    </div>
                  )}
              </div>
            )}

          {/* Rewards Earned */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
              <div className="text-[11px] font-bold text-slate-500">Gold</div>
              <div className="mt-0.5 font-num font-bold text-lg text-amber-600 inline-flex items-center gap-1">
                <Coins className="w-4 h-4" /> +{goldEarned}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
              <div className="text-[11px] font-bold text-slate-500">Gems</div>
              <div className="mt-0.5 font-num font-bold text-lg text-cyan-600 inline-flex items-center gap-1">
                <Gem className="w-4 h-4" /> +{gemsEarned}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
              <div className="text-[11px] font-bold text-slate-500">Essence</div>
              <div className="mt-0.5 font-num font-bold text-lg text-violet-700 inline-flex items-center gap-1">
                <Atom className="w-4 h-4" /> +{essenceEarned}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
              <div className="text-[11px] font-bold text-slate-500">XP</div>
              <div className="mt-0.5 font-num font-bold text-lg text-blue-600 inline-flex items-center gap-1">
                <Sparkles className="w-4 h-4" /> +{xpEarned}
              </div>
            </div>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-2xl p-3 text-left">
            <div className="text-[11px] font-display font-black uppercase tracking-wide text-slate-800 mb-2">Reward Breakdown</div>
            <div className="grid grid-cols-[1fr_repeat(4,minmax(0,1fr))] gap-1 text-[9px] font-black uppercase text-slate-500 mb-1">
              <span>Reward</span><span className="text-right">Base</span><span className="text-right">Performance</span><span className="text-right">Bonus</span><span className="text-right">Total</span>
            </div>
            {([
              { label: 'Gold', line: rewardBreakdown.gold },
              { label: 'Gems', line: rewardBreakdown.gems },
              { label: 'Essence', line: rewardBreakdown.essence },
              { label: 'Commander XP', line: rewardBreakdown.xp },
            ] as const).map(({ label, line }) => (
              <div key={label} className="grid grid-cols-[1fr_repeat(4,minmax(0,1fr))] gap-1 py-1.5 border-t border-slate-100 text-[10px]">
                <span className="font-bold text-slate-700">{label}</span>
                <span className="font-num text-right text-slate-700">{line.base.toLocaleString()}</span>
                <span className="font-num text-right text-emerald-700">+{line.performance.toLocaleString()}</span>
                <span className="font-num text-right text-amber-700">+{line.additional.toLocaleString()}</span>
                <span className="font-num text-right font-black text-slate-950">{line.total.toLocaleString()}</span>
              </div>
            ))}
          </div>

          {leveledUp && (
            <div className="bg-amber-100 border-2 border-amber-400 rounded-2xl py-2 px-4 font-display font-bold text-amber-950 text-sm sm:text-base">
              Level Up! You reached Commander Level {newLevel}!
            </div>
          )}

          {/* Next Battle Preview Note (when advancing Story Mode) */}
          {storyBattle && hasNextStoryBattle && storyContext?.nextBattle && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-2xl px-3 py-2 text-xs font-semibold text-indigo-950 flex items-center justify-between gap-2 text-left">
              <span className="text-indigo-700 font-extrabold uppercase tracking-wide shrink-0">
                Up Next
              </span>
              <span className="truncate font-bold">
                {storyContext.nextBattle.title} · {storyContext.nextBattle.commanderName}
              </span>
            </div>
          )}

          {/* Unit Battle EXP Earned (Strictly Deployed Units) */}
          {unitExpGains.length > 0 && (
            <div className="bg-sky-50 border-2 border-sky-300 rounded-2xl p-3 text-left">
              <div className="text-[11px] font-display font-black uppercase tracking-wide text-sky-900 mb-2">
                Unit Combat EXP Earned (Deployed Units)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {unitExpGains.map((g) => {
                  const def = CHARACTER_MAP[g.characterId];
                  if (!def) return null;
                  return (
                    <div
                      key={g.characterId}
                      className="rounded-xl bg-white border border-sky-200 px-2 py-1.5 flex items-center gap-2"
                    >
                      <UnitPortrait characterId={g.characterId} evoLevel={g.toLevel} size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-[11px] text-slate-900 truncate">
                          {def.name}
                        </div>
                        <div className="font-num text-[10px] font-extrabold text-sky-700">
                          +{g.expGained} EXP
                          {g.leveledUp && (
                            <span className="ml-1 text-emerald-700">
                              Lv.{g.fromLevel}→Lv.{g.toLevel}!
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Individual deployed character battle statistics; no ranking or MVP */}
          {Object.keys(unitCombatStats).length > 0 && (
            <div className="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-3 text-left">
              <div className="text-[11px] font-display font-black uppercase tracking-wide text-indigo-950 mb-2">
                Deployed Character Battle Statistics
              </div>
              <div className="space-y-1.5">
                {playerArmy.squads.filter((sq) => unitCombatStats[sq.characterId]).map((sq) => {
                  const def = CHARACTER_MAP[sq.characterId];
                  const stat = unitCombatStats[sq.characterId];
                  if (!def) return null;
                  return (
                    <div key={sq.characterId} className="rounded-xl bg-white border border-indigo-200 px-2.5 py-2">
                      <div className="flex items-center gap-2 mb-1.5">
                        <UnitPortrait characterId={sq.characterId} evoLevel={Math.max(1, ...sq.unitLevels)} size={30} />
                        <span className="font-display font-bold text-xs text-slate-900 flex-1">{def.name}</span>
                        <span className="text-[9px] font-black text-indigo-700">{stat.survivorCount > 0 ? 'SURVIVED' : 'DEFEATED'}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-center">
                        <div className="rounded-lg bg-slate-50 py-1">
                          <div className="text-[9px] font-bold text-slate-500">Kills</div>
                          <div className="font-num text-xs font-black text-slate-900">{stat.kills}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 py-1">
                          <div className="text-[9px] font-bold text-slate-500">Damage dealt</div>
                          <div className="font-num text-xs font-black text-slate-900">{Math.round(stat.damageDealt).toLocaleString()}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 py-1">
                          <div className="text-[9px] font-bold text-slate-500">Damage received</div>
                          <div className="font-num text-xs font-black text-slate-900">{Math.round(stat.damageReceived).toLocaleString()}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 py-1">
                          <div className="text-[9px] font-bold text-slate-500">Survived</div>
                          <div className="font-num text-xs font-black text-slate-900">{stat.survivorCount}/{stat.deployedCount}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Final Squads Showcase (Collectible 2D Cartoon Mini-Cards) */}
          <div>
            <div className="text-xs font-display font-black uppercase tracking-wide text-[#312e81] mb-3">
              Final Army ({getTotalUnitCount(playerArmy)} Individual Units)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {playerArmy.squads.map((sq) => {
                const def = CHARACTER_MAP[sq.characterId];
                if (!def) return null;
                const rarity = RARITY_META[def.rarity];
                const topEvo = Math.min(MAX_EVOLUTION_LEVEL, Math.max(1, ...sq.unitLevels));
                return (
                  <div
                    key={sq.characterId}
                    className={`relative rounded-[18px] border-[2.5px] border-[#181026] bg-gradient-to-b ${rarity.cardBodyGradient} shadow-[0_4px_0_#181026] pt-3 pb-1.5 px-1.5 flex flex-col items-center`}
                  >
                    <div
                      className="pointer-events-none absolute inset-[2px] rounded-[14px] border-[1.5px] border-white/50"
                      aria-hidden="true"
                    />
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10">
                      <GoldDiamondsBar filled={Math.min(3, topEvo)} size="sm" />
                    </div>
                    <div className="absolute -top-2 -right-2 z-10">
                      <StarLevelBadge value={`×${sq.unitLevels.length}`} size="sm" color="blue" />
                    </div>
                    <div className="relative z-10">
                      <UnitPortrait characterId={sq.characterId} evoLevel={topEvo} size={54} />
                    </div>
                    <div className="relative z-10 font-display font-black text-xs text-white text-stroke-cartoon truncate max-w-full mt-0.5">
                      {def.name}
                    </div>
                    <div
                      className={`relative z-10 mt-1 w-full rounded-lg border-[1.5px] border-[#181026] ${rarity.ribbonBg} py-0.5 px-1 flex items-center justify-center gap-1`}
                    >
                      <RoleCartoonIcon role={def.role} className="w-3 h-3 shrink-0" />
                      <span className="font-num text-[9.5px] font-black text-white text-stroke-cartoon">
                        Lv.{topEvo}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Zone 3: Always-Accessible Pinned Bottom Navigation Footer */}
        <div
          data-testid="match-end-actions"
          className="shrink-0 px-4 sm:px-5 py-3 bg-white border-t-[3px] border-slate-200 space-y-2"
        >
          {storyBattle ? (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                {won ? (
                  hasNextStoryBattle && storyContext?.nextBattle ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playDraftPick();
                        onNextStoryBattle?.(storyContext.nextBattle!);
                      }}
                      className="btn-game-gold min-h-[48px] py-3 px-3.5 rounded-2xl font-display font-bold text-sm sm:text-base text-slate-950 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                    >
                      <Swords className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                      <span>Next Battle</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playDraftPick();
                        onOpenStoryMap?.();
                      }}
                      className="btn-game-gold min-h-[48px] py-3 px-3.5 rounded-2xl font-display font-bold text-sm sm:text-base text-slate-950 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                    >
                      <Compass className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                      <span>Story Map</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playDraftPick();
                      onPlayAgain();
                    }}
                    className="btn-game-gold min-h-[48px] py-3 px-3.5 rounded-2xl font-display font-bold text-sm sm:text-base text-slate-950 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                  >
                    <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span>Retry</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onGoHome();
                  }}
                  className="btn-game-blue min-h-[48px] py-3 px-3.5 rounded-2xl font-display font-bold text-sm sm:text-base text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                >
                  <Home className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>Home</span>
                </button>
              </div>

              {/* Secondary Story Map link (or Replay Stage when final battle won) */}
              <div className="flex items-center justify-center gap-3">
                {(!won || hasNextStoryBattle) && onOpenStoryMap && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onOpenStoryMap();
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-extrabold text-indigo-700 hover:bg-indigo-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                    <span>Back to Story Map</span>
                  </button>
                )}
                {won && !hasNextStoryBattle && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playDraftPick();
                      onPlayAgain();
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-extrabold text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Replay Stage</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playDraftPick();
                  onPlayAgain();
                }}
                className="btn-game-gold min-h-[48px] py-3 px-4 rounded-2xl font-display font-bold text-base sm:text-lg text-slate-950 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Swords className="w-5 h-5 shrink-0" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGoHome();
                }}
                className="btn-game-blue min-h-[48px] py-3 px-4 rounded-2xl font-display font-bold text-base sm:text-lg text-white inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Home className="w-5 h-5 shrink-0" />
                <span>Home</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
