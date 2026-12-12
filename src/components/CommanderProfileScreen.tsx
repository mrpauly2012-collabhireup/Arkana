import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, Crown, Edit3, Gem, Shield, Swords, Trophy, UserRound, WandSparkles } from 'lucide-react';
import { COSMETIC_MAP } from '../game/storyCampaign';
import { CosmeticId, PlayerProgress } from '../game/types';
import { UnitPortrait } from './UnitPortrait';

type ProfileTab = 'overview' | 'stats' | 'cosmetics' | 'banners' | 'titles';

interface CommanderProfileScreenProps {
  progress: PlayerProgress;
  onBack: () => void;
  onUpdateProgress: (next: PlayerProgress) => void;
  onEquipCosmetic: (cosmeticId: CosmeticId) => void;
}

const TABS: Array<{ id: ProfileTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'stats', label: 'Stats' },
  { id: 'cosmetics', label: 'Cosmetics' },
  { id: 'banners', label: 'Banners' },
  { id: 'titles', label: 'Titles' },
];

export const CommanderProfileScreen: React.FC<CommanderProfileScreenProps> = ({
  progress,
  onBack,
  onUpdateProgress,
  onEquipCosmetic,
}) => {
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(progress.playerName);
  const avatarId = useMemo(() => progress.discoveredUnits[0] ?? 'stoneguard', [progress.discoveredUnits]);
  const xpNeeded = Math.max(1, progress.level * 150);
  const xpPct = Math.min(100, Math.round((progress.xp / xpNeeded) * 100));
  const losses = Math.max(0, progress.matchesPlayed - progress.wins);

  const saveName = () => {
    const nextName = nameDraft.trim().slice(0, 18) || 'Commander';
    onUpdateProgress({ ...progress, playerName: nextName });
    setNameDraft(nextName);
    setEditingName(false);
  };

  const StatTile = ({ label, value, icon, accent }: { label: string; value: string | number; icon: React.ReactNode; accent: string }) => (
    <div className="rounded-2xl border-[2.5px] border-[#181026] bg-white p-3 shadow-[0_3px_0_rgba(24,16,38,0.25)]">
      <div className={`mb-2 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#181026] ${accent}`}>{icon}</div>
      <div className="font-num text-xl font-black text-[#181026]">{value}</div>
      <div className="text-[10px] font-black uppercase tracking-wide text-slate-500">{label}</div>
    </div>
  );

  return (
    <div className="h-dvh w-full overflow-hidden bg-arkana-stars text-white flex flex-col">
      <header className="shrink-0 border-b-[3px] border-[#181026] bg-[#251754]/95 px-3 py-2.5 shadow-[0_5px_16px_rgba(12,8,28,0.4)]">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <button type="button" onClick={onBack} aria-label="Back to home" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#181026] bg-gradient-to-b from-sky-400 to-blue-700 shadow-[0_3px_0_#181026] active:translate-y-0.5">
            <ArrowLeft className="h-5 w-5 stroke-[3]" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="font-display text-xl font-black leading-tight text-white text-stroke-cartoon">COMMANDER PROFILE</div>
            <div className="text-[10px] font-bold text-purple-200">Your journey through the Shattered Realms</div>
          </div>
          <div className="rounded-xl border-2 border-[#181026] bg-indigo-950/80 px-2.5 py-1 text-right">
            <div className="text-[9px] font-black uppercase text-amber-200">Commander</div>
            <div className="font-num text-sm font-black text-white">Lv.{progress.level}</div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mx-auto max-w-3xl space-y-4 pb-7">
          <section className="relative overflow-hidden rounded-[26px] border-[3px] border-[#181026] bg-gradient-to-br from-sky-500 via-indigo-700 to-purple-900 p-4 shadow-[0_7px_0_#181026]">
            <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-fuchsia-300/20 blur-2xl" />
            <div className="relative z-10 flex items-center gap-3">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[24px] border-[3px] border-[#181026] bg-gradient-to-b from-amber-300 to-orange-600 shadow-[0_4px_0_#181026]">
                <UnitPortrait characterId={avatarId} evoLevel={1} size={98} />
              </div>
              <div className="min-w-0 flex-1">
                {editingName ? (
                  <div className="flex gap-1.5">
                    <input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} maxLength={18} className="min-w-0 flex-1 rounded-xl border-2 border-[#181026] bg-white px-2 py-1.5 text-sm font-bold text-slate-900" aria-label="Commander name" />
                    <button type="button" onClick={saveName} className="rounded-xl border-2 border-[#181026] bg-emerald-500 px-2.5 py-1 text-xs font-black text-white">Save</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="truncate font-display text-2xl font-black text-white text-stroke-cartoon">{progress.playerName}</h1>
                    <button type="button" onClick={() => { setNameDraft(progress.playerName); setEditingName(true); }} aria-label="Edit commander name" className="rounded-lg border border-white/30 bg-white/15 p-1.5"><Edit3 className="h-3.5 w-3.5" /></button>
                  </div>
                )}
                <div className="mt-1 inline-flex items-center gap-1 rounded-full border-2 border-[#181026] bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#181026]">
                  <Crown className="h-3 w-3" /> Commander Level {progress.level}
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-[#181026] bg-indigo-950">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400" style={{ width: `${xpPct}%` }} />
                </div>
                <div className="mt-1 flex justify-between text-[10px] font-bold text-indigo-100">
                  <span>{progress.xp.toLocaleString()} XP</span><span>{xpPct}% to next level</span>
                </div>
              </div>
            </div>
            <div className="relative z-10 mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-xl border-2 border-[#181026] bg-indigo-950/65 px-2 py-2 text-center"><div className="font-num text-lg font-black text-amber-300">{progress.wins}</div><div className="text-[9px] font-black uppercase text-indigo-100">Victories</div></div>
              <div className="rounded-xl border-2 border-[#181026] bg-indigo-950/65 px-2 py-2 text-center"><div className="font-num text-lg font-black text-cyan-200">{progress.matchesPlayed}</div><div className="text-[9px] font-black uppercase text-indigo-100">Battles</div></div>
              <div className="rounded-xl border-2 border-[#181026] bg-indigo-950/65 px-2 py-2 text-center"><div className="font-num text-lg font-black text-emerald-300">{progress.discoveredUnits.length}</div><div className="text-[9px] font-black uppercase text-indigo-100">Units Found</div></div>
            </div>
          </section>

          <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Commander profile sections">
            {TABS.map((item) => (
              <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`shrink-0 rounded-xl border-[2px] border-[#181026] px-3 py-2 font-display text-xs font-black shadow-[0_3px_0_#181026] ${tab === item.id ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-[#181026]' : 'bg-gradient-to-b from-indigo-600 to-purple-900 text-white'}`}>
                {item.label}
              </button>
            ))}
          </nav>

          {tab === 'overview' && (
            <section className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <StatTile label="Gold" value={progress.gold.toLocaleString()} icon={<Crown className="h-4 w-4 text-amber-200" />} accent="bg-amber-400" />
                <StatTile label="Gems" value={progress.gems.toLocaleString()} icon={<Gem className="h-4 w-4 text-cyan-100" />} accent="bg-cyan-500" />
                <StatTile label="Highest Round" value={progress.highestRound} icon={<Trophy className="h-4 w-4 text-white" />} accent="bg-indigo-500" />
                <StatTile label="Best Horde Wave" value={progress.arena.bestEndlessWave} icon={<Swords className="h-4 w-4 text-white" />} accent="bg-rose-500" />
              </div>
              <div className="rounded-2xl border-[2.5px] border-[#181026] bg-white p-3 text-slate-900 shadow-[0_3px_0_rgba(24,16,38,0.25)]">
                <div className="mb-2 flex items-center gap-2 font-display text-sm font-black text-indigo-950"><Award className="h-4 w-4 text-amber-600" /> Recent milestones</div>
                <div className="space-y-1.5 text-xs font-bold text-slate-600">
                  <div className="flex justify-between gap-2"><span>Story battles completed</span><strong className="font-num text-slate-900">{progress.story.completedBattleIds.length}</strong></div>
                  <div className="flex justify-between gap-2"><span>Realms completed</span><strong className="font-num text-slate-900">{progress.story.completedRegionIds.length}</strong></div>
                  <div className="flex justify-between gap-2"><span>Arena runs completed</span><strong className="font-num text-slate-900">{progress.arena.arenaRunsPlayed}</strong></div>
                </div>
              </div>
            </section>
          )}

          {tab === 'stats' && (
            <section className="grid grid-cols-2 gap-2">
              <StatTile label="Wins" value={progress.wins} icon={<Trophy className="h-4 w-4 text-amber-100" />} accent="bg-amber-500" />
              <StatTile label="Losses" value={losses} icon={<Shield className="h-4 w-4 text-white" />} accent="bg-rose-500" />
              <StatTile label="Matches Played" value={progress.matchesPlayed} icon={<Swords className="h-4 w-4 text-white" />} accent="bg-sky-500" />
              <StatTile label="Highest Round" value={progress.highestRound} icon={<Award className="h-4 w-4 text-white" />} accent="bg-purple-600" />
              <StatTile label="Total Waves" value={progress.arena.totalWavesCleared} icon={<WandSparkles className="h-4 w-4 text-white" />} accent="bg-emerald-600" />
              <StatTile label="Bosses Defeated" value={progress.arena.totalArenaBossesDefeated} icon={<Crown className="h-4 w-4 text-white" />} accent="bg-orange-600" />
            </section>
          )}

          {tab === 'cosmetics' && (
            <section className="space-y-2">
              <div className="rounded-2xl border-[2.5px] border-[#181026] bg-indigo-950/85 p-3 text-xs font-bold text-indigo-100">
                Commander cosmetic auras are visual only and do not change unit stats.
              </div>
              {progress.story.unlockedCosmetics.map((id) => {
                const cosmetic = COSMETIC_MAP[id];
                if (!cosmetic || id === 'none') return null;
                const equipped = progress.story.equippedCosmeticId === id;
                return (
                  <div key={id} className="flex items-center gap-3 rounded-2xl border-[2.5px] border-[#181026] bg-white p-3 text-slate-900 shadow-[0_3px_0_rgba(24,16,38,0.2)]">
                    <span className="h-9 w-9 shrink-0 rounded-xl border-2 border-[#181026]" style={{ background: `linear-gradient(135deg, ${cosmetic.ringColor}, ${cosmetic.sparkleColor})` }} />
                    <div className="min-w-0 flex-1"><div className="font-display text-sm font-black">{cosmetic.name}</div><div className="text-[10px] font-semibold text-slate-500">{cosmetic.description}</div></div>
                    <button type="button" onClick={() => onEquipCosmetic(id)} disabled={equipped} className={`rounded-xl border-2 border-[#181026] px-3 py-2 text-[10px] font-black ${equipped ? 'bg-emerald-500 text-white' : 'bg-amber-300 text-[#181026]'}`}>{equipped ? 'Equipped' : 'Equip'}</button>
                  </div>
                );
              })}
              {progress.story.unlockedCosmetics.filter((id) => id !== 'none').length === 0 && <div className="rounded-2xl border-2 border-dashed border-purple-300 bg-indigo-950/60 p-5 text-center text-xs font-bold text-purple-100">No commander cosmetics unlocked yet. Earn them through Story Mode.</div>}
            </section>
          )}

          {(tab === 'banners' || tab === 'titles') && (
            <section className="rounded-2xl border-[2.5px] border-dashed border-purple-300 bg-indigo-950/70 p-6 text-center">
              <UserRound className="mx-auto mb-2 h-8 w-8 text-purple-200" />
              <div className="font-display text-lg font-black text-white">{tab === 'banners' ? 'Commander Banners' : 'Commander Titles'}</div>
              <p className="mt-1 text-xs font-bold text-purple-100">This collection is not part of the current saved game data yet. No placeholder unlocks have been added.</p>
            </section>
          )}
        </div>
      </main>
    </div>
  );
};
