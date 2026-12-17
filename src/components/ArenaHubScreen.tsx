import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ARENA_MODES,
  ARENA_MUTATORS,
  ARENA_WAVE_MILESTONES,
  computeMutatorRewardMultiplier,
  getDailyChallengeInfo,
  getTodayDateKey,
} from '../game/arenaMode';
import { sound } from '../game/sound';
import { ArenaModeId, ArenaMutatorId, PlayerProgress } from '../game/types';
import { UnitPortrait } from './UnitPortrait';

interface ArenaHubScreenProps {
  progress: PlayerProgress;
  selectedMutators: ArenaMutatorId[];
  onToggleMutator: (id: ArenaMutatorId) => void;
  onSelectMode: (mode: ArenaModeId, mutators: ArenaMutatorId[], options?: { kingOfHillRounds?: number | 'all' }) => void;
  mainHeroDuelReady: boolean;
  onStartMainHeroDuel: () => void;
  onBack: () => void;
}

export const ArenaHubScreen: React.FC<ArenaHubScreenProps> = ({
  progress,
  selectedMutators,
  onToggleMutator,
  onSelectMode,
  mainHeroDuelReady,
  onStartMainHeroDuel,
  onBack,
}) => {
  const arena = progress.arena;
  const [kingOfHillRounds, setKingOfHillRounds] = useState<number | 'all'>(5);
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailyInfo = useMemo(() => getDailyChallengeInfo(todayKey), [todayKey]);
  const dailyClearedToday = arena.lastDailyCompletedDate === todayKey;

  const customMultiplier = computeMutatorRewardMultiplier(selectedMutators);
  const nextMilestone =
    ARENA_WAVE_MILESTONES.find((m) => !arena.claimedWaveMilestones.includes(m.wave)) ??
    ARENA_WAVE_MILESTONES[ARENA_WAVE_MILESTONES.length - 1];

  const endlessMeta = ARENA_MODES[0];
  const bossRushMeta = ARENA_MODES[1];
  const eliteMeta = ARENA_MODES[2];
  const dailyMeta = ARENA_MODES[3];
  const mutatorMeta = ARENA_MODES[4];

  return (
    <div className="arkana-ui-screen h-dvh w-full bg-arkana-stars flex flex-col overflow-hidden text-white select-none">
      {/* Top Cartoon Header */}
      <header className="shrink-0 bg-[#251754]/94 border-b-[3px] border-[#181026] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 shadow-[0_4px_14px_rgba(12,8,28,0.45)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onBack();
            }}
            aria-label="Back to Home"
            className="h-10 w-10 rounded-2xl bg-gradient-to-b from-[#60a5fa] to-[#2563eb] hover:brightness-110 border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5"
          >
            <ArrowLeft className="w-4 h-4 stroke-[3]" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border-[2px] border-[#181026] bg-gradient-to-b from-[#fde047] to-[#f59e0b] text-[#181026]">
                ARENA COLOSSEUM
              </span>
              <span className="hidden sm:inline text-[11px] font-bold text-[#e9d5ff]">
                Wave Survival · Boss Rush · Gauntlet · Daily · Mutators
              </span>
            </div>
            <h1 className="font-display font-black text-lg sm:text-2xl text-white text-stroke-cartoon leading-tight truncate">
              Choose Your Colosseum Challenge
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-[#181026]/85 border-[2.5px] border-[#181026] rounded-2xl px-3 py-1.5 shadow-[0_3px_0_#181026] text-xs sm:text-sm font-black font-num shrink-0">
          <span className="inline-flex items-center gap-1 text-[#fde047]">
            <Coins className="w-4 h-4 text-[#fbbf24]" />
            {progress.gold.toLocaleString()}
          </span>
          <span className="text-[#6d59a8]">|</span>
          <span className="inline-flex items-center gap-1 text-[#67e8f9]">
            <Gem className="w-4 h-4 text-[#22d3ee]" />
            {progress.gems.toLocaleString()}
          </span>
        </div>
      </header>

      {/* Scrollable Hub Body */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-5 py-4">
        <div className="max-w-5xl mx-auto space-y-4 pb-6">
          {/* Main Hero Duel is a game mode, not a collection action. */}
          <section className="rounded-[24px] border-[3px] border-[#181026] bg-gradient-to-br from-[#1e3a8a] via-[#312266] to-[#581c87] p-4 shadow-[0_6px_0_#181026] flex flex-col sm:flex-row items-center gap-3">
            <div className="h-16 w-16 shrink-0 rounded-2xl border-2 border-sky-200/70 bg-[#181026]/45 flex items-center justify-center"><Swords className="h-9 w-9 text-sky-200" /></div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="text-[10px] font-black uppercase tracking-[0.16em] text-sky-200">Main Hero Mode</div>
              <h2 className="font-display text-xl font-black text-white">1v1 Hero Duel</h2>
              <p className="text-xs font-semibold text-violet-100">Choose your Main Hero in Heroes, then fight one AI-controlled Main Hero. No regular troops.</p>
              {!mainHeroDuelReady && <p className="mt-1 text-[10px] font-bold text-amber-200">Select a deployable Main Hero first.</p>}
            </div>
            <button type="button" disabled={!mainHeroDuelReady} onClick={() => { sound.playDraftPick(); onStartMainHeroDuel(); }} className="shrink-0 rounded-xl border-[2.5px] border-[#181026] bg-gradient-to-b from-sky-300 to-blue-600 px-5 py-3 font-display text-sm font-black text-white shadow-[0_4px_0_#181026] disabled:cursor-not-allowed disabled:opacity-45">PLAY 1v1 DUEL</button>
          </section>
          {/* Personal Arena Records Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-2xl bg-[#251754]/90 border-[2.5px] border-[#181026] shadow-[0_4px_0_#181026] px-3 py-2 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-amber-400/20 border-2 border-amber-300/70 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase text-purple-200">Best Wave</div>
                <div className="font-num font-black text-lg text-amber-300 leading-tight">
                  Wave {arena.bestEndlessWave}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#251754]/90 border-[2.5px] border-[#181026] shadow-[0_4px_0_#181026] px-3 py-2 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-sky-400/20 border-2 border-sky-300/70 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-sky-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase text-purple-200">High Score</div>
                <div className="font-num font-black text-lg text-sky-300 leading-tight">
                  {arena.bestEndlessScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#251754]/90 border-[2.5px] border-[#181026] shadow-[0_4px_0_#181026] px-3 py-2 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-rose-500/20 border-2 border-rose-400/70 flex items-center justify-center shrink-0">
                <Skull className="w-5 h-5 text-rose-400" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase text-purple-200">Bosses Slain</div>
                <div className="font-num font-black text-lg text-rose-300 leading-tight">
                  {arena.totalArenaBossesDefeated}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#251754]/90 border-[2.5px] border-[#181026] shadow-[0_4px_0_#181026] px-3 py-2 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-emerald-400/20 border-2 border-emerald-300/70 flex items-center justify-center shrink-0">
                <Swords className="w-5 h-5 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase text-purple-200">Total Waves</div>
                <div className="font-num font-black text-lg text-emerald-300 leading-tight">
                  {arena.totalWavesCleared}
                </div>
              </div>
            </div>
          </div>

          {/* PRIORITY #1 FEATURED HERO CARD: ENDLESS WAVE SURVIVAL */}
          <section className="relative rounded-[26px] border-[3.5px] border-[#181026] bg-gradient-to-br from-[#fbbf24] via-[#f97316] to-[#dc2626] p-4 sm:p-5 shadow-[0_7px_0_#181026,0_16px_32px_rgba(0,0,0,0.45)] overflow-hidden">
            <div
              className="pointer-events-none absolute inset-[3px] rounded-[21px] border-[2px] border-white/40"
              aria-hidden="true"
            />
            <div className="relative z-10 flex flex-col md:flex-row items-center gap-4">
              {/* Left Portrait Trio */}
              <div className="flex items-end justify-center shrink-0 bg-[#181026]/30 border-[2.5px] border-[#181026] rounded-2xl px-3 py-2 shadow-inner">
                <div className="-mr-3 mb-1">
                  <UnitPortrait characterId="stoneguard" evoLevel={3} size={64} animate />
                </div>
                <div className="z-10">
                  <UnitPortrait characterId="cinder_fiend" evoLevel={3} size={92} animate />
                </div>
                <div className="-ml-3 mb-1">
                  <UnitPortrait characterId="skybow" evoLevel={3} size={64} animate />
                </div>
              </div>

              {/* Center Details & Milestone Track */}
              <div className="flex-1 text-center md:text-left space-y-2 min-w-0">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#181026] text-amber-300 font-display font-black text-[11px] uppercase tracking-wider">
                    <Crown className="w-3.5 h-3.5" />
                    {endlessMeta.badge}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-rose-950/75 border border-amber-300/60 text-white font-bold text-[11px]">
                    <Skull className="w-3.5 h-3.5 text-amber-300" />
                    Boss Wave Every 5 Waves
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#181026]/65 text-emerald-200 font-bold text-[11px]">
                    Claim Safely or Push Deeper
                  </span>
                </div>

                <h2 className="font-display font-black text-2xl sm:text-3xl text-white text-stroke-cartoon leading-tight">
                  {endlessMeta.title}
                </h2>
                <p className="text-xs sm:text-sm font-bold text-white/95 leading-snug max-w-2xl">
                  {endlessMeta.description}
                </p>

                {/* Wave Milestone Strip */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 pt-1">
                  {ARENA_WAVE_MILESTONES.map((m) => {
                    const claimed = arena.claimedWaveMilestones.includes(m.wave);
                    return (
                      <div
                        key={m.wave}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border-[2px] border-[#181026] text-[10.5px] font-black ${
                          claimed
                            ? 'bg-emerald-500 text-white'
                            : m.wave === nextMilestone.wave
                              ? 'bg-[#fef08a] text-[#181026]'
                              : 'bg-[#181026]/60 text-amber-100'
                        }`}
                      >
                        {claimed ? <Check className="w-3 h-3 stroke-[3]" /> : <Flame className="w-3 h-3" />}
                        <span>W{m.wave}</span>
                        <span className="font-num opacity-90">+{m.bonusGold}g</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Play CTA */}
              <div className="shrink-0 w-full md:w-auto flex flex-col items-stretch gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playDraftPick();
                    onSelectMode('endless_survival', []);
                  }}
                  className="btn-game-gold py-3.5 px-6 rounded-2xl font-display font-black text-lg sm:text-xl text-slate-950 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Swords className="w-6 h-6 stroke-[2.6]" />
                  <span>PLAY ENDLESS</span>
                </button>
                <div className="text-center text-[11px] font-extrabold text-amber-100">
                  Best: Wave {arena.bestEndlessWave} · High Score {arena.bestEndlessScore.toLocaleString()}
                </div>
              </div>
            </div>
          </section>

          {/* ADDITIONAL ARENA MODES GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* 1. BOSS RUSH */}
            <div className="rounded-[24px] border-[3px] border-[#181026] bg-gradient-to-b from-[#4c1d4b] via-[#34163d] to-[#200e2b] p-4 shadow-[0_6px_0_#181026] flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-b from-rose-500 to-red-800 border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] flex items-center justify-center shrink-0 overflow-hidden">
                  <UnitPortrait characterId="hex_caller" evoLevel={3} size={62} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-rose-600 border border-[#181026] text-[10px] font-black uppercase">
                      {bossRushMeta.badge}
                    </span>
                    <span className="font-num text-xs font-extrabold text-amber-300">
                      Best {arena.bestBossRushCleared}/8
                    </span>
                  </div>
                  <h3 className="font-display font-black text-xl text-white text-stroke-cartoon mt-1">
                    {bossRushMeta.title}
                  </h3>
                  <p className="text-xs font-semibold text-rose-100/90 leading-snug mt-0.5">
                    {bossRushMeta.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playDraftPick();
                  onSelectMode('boss_rush', []);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-b from-rose-400 via-red-600 to-rose-700 hover:brightness-110 border-[2.5px] border-[#181026] shadow-[0_4px_0_#181026] font-display font-black text-base text-white text-stroke-cartoon flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
              >
                <Skull className="w-5 h-5" />
                <span>ENTER BOSS RUSH</span>
              </button>
            </div>

            {/* 2. ELITE GAUNTLET */}
            <div className="rounded-[24px] border-[3px] border-[#181026] bg-gradient-to-b from-[#2e246e] via-[#231b57] to-[#17113b] p-4 shadow-[0_6px_0_#181026] flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-b from-indigo-400 to-violet-700 border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] flex items-center justify-center shrink-0 overflow-hidden">
                  <UnitPortrait characterId="valkyr_lancer" evoLevel={3} size={62} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-500 border border-[#181026] text-[10px] font-black uppercase">
                      {eliteMeta.badge}
                    </span>
                    <span className="font-num text-xs font-extrabold text-sky-300">
                      Best Wave {arena.bestEliteGauntletCleared}
                    </span>
                  </div>
                  <h3 className="font-display font-black text-xl text-white text-stroke-cartoon mt-1">
                    {eliteMeta.title}
                  </h3>
                  <p className="text-xs font-semibold text-indigo-100/90 leading-snug mt-0.5">
                    {eliteMeta.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playDraftPick();
                  onSelectMode('elite_gauntlet', []);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-b from-sky-400 via-indigo-500 to-violet-700 hover:brightness-110 border-[2.5px] border-[#181026] shadow-[0_4px_0_#181026] font-display font-black text-base text-white text-stroke-cartoon flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
              >
                <Shield className="w-5 h-5" />
                <span>ENTER ELITE GAUNTLET</span>
              </button>
            </div>

            {/* 3. DAILY CHALLENGE */}
            <div className="rounded-[24px] border-[3px] border-[#181026] bg-gradient-to-b from-[#134e4a] via-[#113b3c] to-[#0b272a] p-4 shadow-[0_6px_0_#181026] flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-700 border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] flex items-center justify-center shrink-0 overflow-hidden">
                  <UnitPortrait characterId={dailyInfo.bossCharacterId} evoLevel={3} size={62} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500 border border-[#181026] text-[10px] font-black uppercase text-slate-950">
                      <Calendar className="w-3 h-3" />
                      {todayKey}
                    </span>
                    {dailyClearedToday ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-400/25 border border-emerald-300 text-[10px] font-black text-emerald-200">
                        <Check className="w-3 h-3 stroke-[3]" />
                        BONUS CLAIMED
                      </span>
                    ) : (
                      <span className="text-[11px] font-num font-black text-amber-300">
                        +{dailyInfo.bonusGold}g · +{dailyInfo.bonusGems} Gems
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-black text-xl text-white text-stroke-cartoon mt-1">
                    {dailyMeta.title}
                  </h3>
                  <p className="text-xs font-semibold text-teal-100/90 leading-snug mt-0.5">
                    Today’s Finale: <strong className="text-amber-300">{dailyInfo.bossName}</strong>
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {dailyInfo.mutators.map((mId) => {
                      const def = ARENA_MUTATORS.find((m) => m.id === mId);
                      if (!def) return null;
                      return (
                        <span
                          key={mId}
                          className="px-2 py-0.5 rounded-lg bg-[#181026]/70 border border-teal-300/50 text-[10px] font-bold text-teal-100"
                        >
                          {def.name}: {def.shortTag}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playDraftPick();
                  onSelectMode('daily_challenge', dailyInfo.mutators);
                }}
                className="btn-game-emerald w-full py-2.5 px-4 rounded-2xl font-display font-black text-base text-white text-stroke-cartoon flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                <span>{dailyClearedToday ? 'REPLAY DAILY TRIAL' : 'PLAY DAILY CHALLENGE'}</span>
              </button>
            </div>

            {/* 4. MUTATOR CLASH (CUSTOM MODIFIERS) */}
            <div className="rounded-[24px] border-[3px] border-[#181026] bg-gradient-to-b from-[#4a1d75] via-[#341459] to-[#200c3b] p-4 shadow-[0_6px_0_#181026] flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-fuchsia-500 border border-[#181026] text-[10px] font-black uppercase">
                    <Zap className="w-3 h-3" />
                    {mutatorMeta.badge}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-xl bg-amber-400 border-[2px] border-[#181026] font-num font-black text-xs text-[#181026]">
                    Loot {customMultiplier.toFixed(2)}×
                  </span>
                </div>

                <div>
                  <h3 className="font-display font-black text-xl text-white text-stroke-cartoon">
                    {mutatorMeta.title}
                  </h3>
                  <p className="text-xs font-semibold text-fuchsia-100/90 leading-snug">
                    Toggle mutators below to raise the challenge and multiply Gold, Gems & Score!
                  </p>
                </div>

                {/* Mutator Toggle Pills */}
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  {ARENA_MUTATORS.map((m) => {
                    const active = selectedMutators.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onToggleMutator(m.id);
                        }}
                        title={m.description}
                        className={`px-2 py-1.5 rounded-xl border-[2px] text-left transition-all cursor-pointer active:scale-[0.98] ${
                          active
                            ? `bg-gradient-to-r ${m.accentClass} border-amber-300 text-white shadow-[0_2px_0_#181026]`
                            : 'bg-[#181026]/65 border-purple-400/35 text-purple-100 hover:border-purple-300/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10.5px] font-black leading-tight">
                          <span className="truncate">{m.name}</span>
                          <span className="font-num text-amber-200 shrink-0">+{m.rewardBonusPct}%</span>
                        </div>
                        <div className="text-[9.5px] font-semibold opacity-90 truncate">
                          {m.shortTag}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playDraftPick();
                  onSelectMode(
                    'mutator_clash',
                    selectedMutators.length > 0 ? selectedMutators : ['enemy_haste']
                  );
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-b from-fuchsia-400 via-purple-600 to-indigo-700 hover:brightness-110 border-[2.5px] border-[#181026] shadow-[0_4px_0_#181026] font-display font-black text-base text-white text-stroke-cartoon flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
              >
                <Zap className="w-5 h-5 text-amber-300" />
                <span>
                  START CLASH ({selectedMutators.length > 0 ? `${customMultiplier.toFixed(2)}×` : '1.25×'})
                </span>
              </button>
            </div>
          </div>

          {/* NEW SPECIALIST MODES */}
          <section className="space-y-2.5">
            <div className="flex items-end justify-between gap-2 px-1">
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">More ways to battle</div>
                <h2 className="font-display font-black text-xl sm:text-2xl text-white text-stroke-cartoon">Specialist Challenges</h2>
              </div>
              <span className="text-[10px] sm:text-xs font-bold text-purple-200">5 NEW MODES</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ARENA_MODES.slice(5).map((mode) => (
                <article
                  key={mode.id}
                  className={`rounded-[22px] border-[3px] border-[#181026] bg-gradient-to-br ${mode.accentGradient} p-4 shadow-[0_5px_0_#181026] flex flex-col gap-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex px-2 py-0.5 rounded-lg bg-[#181026]/80 border border-white/30 text-[9px] font-black tracking-wider">
                        {mode.badge}
                      </span>
                      <h3 className="font-display font-black text-xl text-white text-stroke-cartoon mt-1">{mode.title}</h3>
                      <p className="text-[11px] font-black text-white/90">{mode.tagline}</p>
                    </div>
                    <div className="h-11 w-11 rounded-xl bg-[#181026]/45 border-2 border-white/35 flex items-center justify-center shrink-0">
                      <Sparkles className="w-6 h-6 text-amber-200" />
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-white/95 leading-snug flex-1">{mode.description}</p>
                  {mode.rewardTag && (
                    <div className="inline-flex self-start px-2.5 py-1 rounded-lg bg-[#181026]/65 border border-amber-200/35 text-[10px] font-black uppercase tracking-wide text-amber-100">
                      {mode.rewardTag}
                    </div>
                  )}
                  {mode.id === 'king_of_hill' && (
                    <div className="flex flex-wrap gap-1.5">
                      {[5, 10, 15, 20].map((rounds) => (
                        <button key={rounds} type="button" onClick={() => setKingOfHillRounds(rounds)}
                          className={`px-3 py-1.5 rounded-lg border-2 border-[#181026] text-xs font-black ${kingOfHillRounds === rounds ? 'bg-amber-300 text-[#181026]' : 'bg-[#181026]/65 text-white'}`}>
                          {rounds} Rounds
                        </button>
                      ))}
                      <button type="button" onClick={() => setKingOfHillRounds('all')}
                        className={`px-3 py-1.5 rounded-lg border-2 border-[#181026] text-xs font-black ${kingOfHillRounds === 'all' ? 'bg-amber-300 text-[#181026]' : 'bg-[#181026]/65 text-white'}`}>
                        Vs All
                      </button>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase text-white/85">
                      {mode.id === 'king_of_hill'
                        ? kingOfHillRounds === 'all' ? 'Every opposing character' : `${kingOfHillRounds} opponents · No reward cards`
                        : mode.maxWaves === null ? 'Endless challenge' : `${mode.maxWaves} battles · Complete the run`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playDraftPick();
                        onSelectMode(mode.id, [], mode.id === 'king_of_hill' ? { kingOfHillRounds } : undefined);
                      }}
                      className="shrink-0 px-4 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-orange-500 border-[2px] border-[#181026] shadow-[0_3px_0_#181026] text-[#181026] font-display font-black text-xs cursor-pointer active:translate-y-0.5"
                    >
                      PLAY MODE
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
