import React from 'react';
import { ArrowLeft, Crown, Dice5, Flame, Lock, Swords, Trophy } from 'lucide-react';
import { sound } from '../game/sound';
import { ArkanaEmblemLogo } from './CartoonUnitCard';
import { UnitPortrait } from './UnitPortrait';

interface ArenaModesScreenProps {
  onBack: () => void;
  onArenaClash: () => void;
  onHordeMode: () => void;
  onBossRush: () => void;
  onRandomDraft: () => void;
  onOpenMoreChallenges: () => void;
}

type ModeCardProps = {
  title: string;
  description: string;
  accent: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  actionLabel: string;
  onClick?: () => void;
  disabled?: boolean;
};

const ModeCard: React.FC<ModeCardProps> = ({
  title, description, accent, icon, children, actionLabel, onClick, disabled = false,
}) => (
  <section className={`relative overflow-hidden rounded-[25px] border-[4px] border-[#1b0c36] bg-gradient-to-b ${accent} p-2.5 shadow-[0_7px_0_#100726,0_0_18px_rgba(192,132,252,.2)]`}>
    <div className="pointer-events-none absolute inset-[3px] rounded-[19px] border-2 border-white/35" />
    <div className="relative h-[142px] overflow-hidden rounded-[18px] border-[2.5px] border-[#1b0c36] bg-[#100726]/40 shadow-inner">
      <div className="absolute inset-0 opacity-70" style={{background:'radial-gradient(circle at 50% 20%, rgba(255,255,255,.45), transparent 54%), linear-gradient(180deg, rgba(255,255,255,.12), rgba(10,5,35,.45))'}} />
      <div className="relative flex h-full items-end justify-center px-4 pt-2">{children}</div>
      <div className="absolute inset-x-3 bottom-2 rounded-xl border-[2.5px] border-[#1b0c36] bg-gradient-to-b from-[#20104c]/95 to-[#100726]/95 px-3 py-1.5 text-center shadow-[0_3px_0_#100726]">
        <div className="font-display text-xl font-black tracking-wide text-white text-stroke-cartoon">{title.toUpperCase()}</div>
      </div>
      <div className="absolute right-2 top-2 rounded-full border-[2px] border-[#1b0c36] bg-amber-300 px-2 py-0.5 text-[9px] font-black uppercase text-[#29103d] shadow">{disabled ? 'Coming later' : 'Game mode'}</div>
    </div>
    <div className="relative z-10 px-2 pb-1 pt-3 text-center">
      <div className="mx-auto mb-1 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-[.18em] text-amber-200">{icon}<span>{disabled ? 'Optional mode' : 'Choose your challenge'}</span></div>
      <p className="mx-auto max-w-sm text-xs font-bold leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.9)] sm:text-sm">{description}</p>
      <button
        type="button"
        disabled={disabled}
        onClick={() => { sound.playDraftPick(); onClick?.(); }}
        className={`mx-auto mt-3 flex min-h-[43px] w-full max-w-xs items-center justify-center gap-2 rounded-2xl border-[3px] border-[#1b0c36] px-4 py-2 font-display text-base font-black text-white text-stroke-cartoon shadow-[0_4px_0_#100726] ${disabled ? 'cursor-not-allowed bg-slate-600 opacity-80' : 'cursor-pointer bg-gradient-to-b from-lime-300 via-green-500 to-green-800 active:translate-y-1 active:shadow-[0_1px_0_#100726]'}`}
      >
        {disabled ? <Lock className="h-4 w-4" /> : <Swords className="h-4 w-4" />}
        {actionLabel}
      </button>
    </div>
  </section>
);

export const ArenaModesScreen: React.FC<ArenaModesScreenProps> = ({
  onBack, onArenaClash, onHordeMode, onBossRush, onRandomDraft, onOpenMoreChallenges,
}) => (
  <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#130936] text-white">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(91,33,182,.9),transparent_52%),linear-gradient(180deg,#1c1254,#130936_58%,#08051f)]" />
    <div className="pointer-events-none absolute -left-16 top-20 h-56 w-56 rounded-full bg-fuchsia-500/15 blur-3xl" />
    <div className="pointer-events-none absolute -right-16 bottom-20 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />
    <header className="relative z-10 shrink-0 border-b-[4px] border-[#100726] bg-gradient-to-b from-[#32206c]/95 to-[#160b42]/95 px-3 pb-3 pt-2 shadow-[0_6px_18px_rgba(0,0,0,.4)]">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
        <button type="button" onClick={() => { sound.playClick(); onBack(); }} aria-label="Back to home" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[3px] border-[#100726] bg-gradient-to-b from-amber-300 to-orange-600 text-[#35133f] shadow-[0_4px_0_#100726] active:translate-y-1">
          <ArrowLeft className="h-6 w-6 stroke-[3]" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <div className="mx-auto flex max-w-[220px] justify-center"><ArkanaEmblemLogo compact /></div>
          <div className="-mt-1 inline-flex items-center justify-center rounded-xl border-[3px] border-[#100726] bg-gradient-to-b from-fuchsia-500 via-purple-700 to-indigo-950 px-6 py-1 shadow-[0_4px_0_#100726]">
            <span className="font-display text-xl font-black tracking-wider text-amber-200 text-stroke-cartoon">ARENA MODES</span>
          </div>
          <div className="mt-1 text-[10px] font-extrabold text-purple-100">Choose your battle challenge</div>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[3px] border-[#100726] bg-gradient-to-b from-amber-300 to-orange-600 text-[#35133f] shadow-[0_4px_0_#100726]"><Crown className="h-6 w-6 fill-amber-100" /></div>
      </div>
    </header>

    <main className="relative z-10 flex-1 overflow-y-auto px-3 py-3">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-4 pb-6 sm:grid-cols-2 xl:grid-cols-5">
        <ModeCard title="Arena Clash" description="Standard battles. Choose your four-unit squad, fight enemy teams and earn rewards as you progress." accent="from-sky-700 via-blue-800 to-indigo-950" icon={<Swords className="h-3 w-3" />} actionLabel="PLAY ARENA CLASH" onClick={onArenaClash}>
          <div className="flex h-full items-end -space-x-5"><UnitPortrait characterId="stoneguard" evoLevel={2} size={116} animate /><UnitPortrait characterId="skybow" evoLevel={2} size={118} animate /><UnitPortrait characterId="blazeling" evoLevel={2} size={112} /></div>
        </ModeCard>

        <ModeCard title="Horde Mode" description="Survive consecutive enemy waves that grow stronger and tougher. How many waves can you survive?" accent="from-rose-700 via-red-800 to-purple-950" icon={<Flame className="h-3 w-3" />} actionLabel="SURVIVE THE HORDE" onClick={onHordeMode}>
          <div className="flex h-full items-end -space-x-7"><UnitPortrait characterId="hex_caller" evoLevel={3} size={120} animate /><UnitPortrait characterId="cinder_fiend" evoLevel={3} size={142} animate /><UnitPortrait characterId="stoneguard" evoLevel={2} size={105} /></div>
        </ModeCard>

        <ModeCard title="Boss Rush" description="Take on powerful bosses. Fight a sequence of unique boss battles, each harder than the last." accent="from-amber-600 via-orange-800 to-rose-950" icon={<Crown className="h-3 w-3" />} actionLabel="ENTER BOSS RUSH" onClick={onBossRush}>
          <div className="flex h-full items-end"><UnitPortrait characterId="cinder_fiend" evoLevel={3} size={154} animate /></div>
        </ModeCard>

        <ModeCard title="Random Draft" description="Build a random squad. Choose four units from a random selection, then battle with a new team combination." accent="from-emerald-600 via-teal-800 to-indigo-950" icon={<Dice5 className="h-3 w-3" />} actionLabel="START RANDOM DRAFT" onClick={onRandomDraft}>
          <div className="flex h-full items-end -space-x-7"><UnitPortrait characterId="skybow" evoLevel={1} size={110} /><UnitPortrait characterId="blazeling" evoLevel={1} size={122} animate /><UnitPortrait characterId="sylph_mender" evoLevel={1} size={112} /></div>
        </ModeCard>

        <ModeCard title="Duel" description="One unit versus one unit. Pick a single character to battle an enemy one-on-one. This optional mode is planned separately." accent="from-violet-700 via-purple-900 to-indigo-950" icon={<Trophy className="h-3 w-3" />} actionLabel="COMING LATER" disabled>
          <div className="flex h-full items-end -space-x-3"><UnitPortrait characterId="stoneguard" evoLevel={2} size={132} /><UnitPortrait characterId="hex_caller" evoLevel={2} size={132} /></div>
        </ModeCard>

        <button type="button" onClick={() => { sound.playClick(); onOpenMoreChallenges(); }} className="w-full rounded-2xl border-[3px] border-[#100726] bg-gradient-to-b from-fuchsia-500 via-purple-700 to-indigo-950 px-4 py-4 font-display text-base font-black text-white text-stroke-cartoon shadow-[0_5px_0_#100726] active:translate-y-1">MORE ARENA CHALLENGES</button>
      </div>
    </main>
  </div>
);
