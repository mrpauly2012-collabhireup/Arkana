import React from 'react';
import { ArrowLeft, Crown, Dice5, Flame, Lock, Swords, Trophy } from 'lucide-react';
import { sound } from '../game/sound';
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
  <section className={`relative overflow-hidden rounded-[24px] border-[3px] border-[#181026] bg-gradient-to-br ${accent} p-3.5 shadow-[0_6px_0_#181026]`}>
    <div className="pointer-events-none absolute inset-[3px] rounded-[19px] border-2 border-white/40" />
    <div className="relative z-10 flex items-center gap-3">
      <div className="flex h-24 w-28 shrink-0 items-end justify-center overflow-hidden rounded-2xl border-[2.5px] border-[#181026] bg-[#181026]/25 shadow-inner">
        {children}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 inline-flex items-center gap-1 rounded-lg border-[1.5px] border-[#181026] bg-[#181026]/75 px-2 py-0.5 text-[9px] font-black uppercase text-white">
          {icon}{disabled ? 'Optional mode' : 'Game mode'}
        </div>
        <h2 className="font-display text-xl font-black leading-tight text-white text-stroke-cartoon">{title}</h2>
        <p className="mt-1 text-[10.5px] font-bold leading-snug text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">{description}</p>
      </div>
    </div>
    <button
      type="button"
      disabled={disabled}
      onClick={() => { sound.playDraftPick(); onClick?.(); }}
      className={`relative z-10 mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border-[2.5px] border-[#181026] px-3 py-2 font-display text-sm font-black shadow-[0_4px_0_#181026] ${disabled ? 'cursor-not-allowed bg-slate-500 text-white/90 opacity-90' : 'cursor-pointer bg-gradient-to-b from-emerald-300 via-green-500 to-green-700 text-white text-stroke-cartoon active:translate-y-0.5 active:shadow-[0_2px_0_#181026]'}`}
    >
      {disabled ? <Lock className="h-4 w-4" /> : <Swords className="h-4 w-4" />}
      {actionLabel}
    </button>
  </section>
);

export const ArenaModesScreen: React.FC<ArenaModesScreenProps> = ({
  onBack, onArenaClash, onHordeMode, onBossRush, onRandomDraft, onOpenMoreChallenges,
}) => (
  <div className="h-dvh w-full overflow-hidden bg-arkana-stars text-white flex flex-col">
    <header className="shrink-0 border-b-[3px] border-[#181026] bg-[#251754]/95 px-3 py-2.5 shadow-[0_5px_16px_rgba(12,8,28,0.4)]">
      <div className="mx-auto flex max-w-2xl items-center gap-3">
        <button type="button" onClick={() => { sound.playClick(); onBack(); }} aria-label="Back to home" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#181026] bg-gradient-to-b from-sky-400 to-blue-700 shadow-[0_3px_0_#181026] active:translate-y-0.5">
          <ArrowLeft className="h-5 w-5 stroke-[3]" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <div className="font-display text-2xl font-black leading-none tracking-wide text-amber-300 text-stroke-cartoon">ARENA MODES</div>
          <div className="mt-1 text-[10px] font-bold text-purple-100">Choose how you want to battle</div>
        </div>
        <div className="h-10 w-10 shrink-0 rounded-xl border-2 border-[#181026] bg-gradient-to-b from-fuchsia-400 to-purple-800 flex items-center justify-center shadow-[0_3px_0_#181026]">
          <Crown className="h-5 w-5 text-amber-200" />
        </div>
      </div>
    </header>

    <main className="flex-1 overflow-y-auto px-3 py-3">
      <div className="mx-auto max-w-2xl space-y-3 pb-6">
        <ModeCard title="Arena Clash" description="Standard battles. Use your normal four-unit draft, fight enemy teams and earn rewards as you progress." accent="from-sky-600 via-blue-700 to-indigo-950" icon={<Swords className="h-3 w-3" />} actionLabel="PLAY ARENA CLASH" onClick={onArenaClash}>
          <div className="flex items-end -space-x-4"><UnitPortrait characterId="stoneguard" evoLevel={2} size={70} /><UnitPortrait characterId="skybow" evoLevel={2} size={70} /><UnitPortrait characterId="blazeling" evoLevel={2} size={70} /></div>
        </ModeCard>

        <ModeCard title="Horde Mode" description="Survive wave after wave of enemies. Every wave gets harder, with elite foes and mini-bosses at milestones." accent="from-rose-600 via-red-700 to-purple-950" icon={<Flame className="h-3 w-3" />} actionLabel="SURVIVE THE HORDE" onClick={onHordeMode}>
          <div className="flex items-end -space-x-5"><UnitPortrait characterId="hex_caller" evoLevel={3} size={76} /><UnitPortrait characterId="cinder_fiend" evoLevel={3} size={82} /><UnitPortrait characterId="stoneguard" evoLevel={2} size={64} /></div>
        </ModeCard>

        <ModeCard title="Boss Rush" description="Fight a sequence of powerful bosses, each harder than the last. Defeat them all for special rewards." accent="from-amber-500 via-orange-700 to-rose-950" icon={<Crown className="h-3 w-3" />} actionLabel="ENTER BOSS RUSH" onClick={onBossRush}>
          <div className="flex items-end"><UnitPortrait characterId="cinder_fiend" evoLevel={3} size={92} animate /></div>
        </ModeCard>

        <ModeCard title="Random Draft" description="Build a four-unit squad from random character choices. Every run gives you a different team to experiment with." accent="from-emerald-500 via-teal-700 to-indigo-950" icon={<Dice5 className="h-3 w-3" />} actionLabel="START RANDOM DRAFT" onClick={onRandomDraft}>
          <div className="flex items-end -space-x-5"><UnitPortrait characterId="skybow" evoLevel={1} size={65} /><UnitPortrait characterId="blazeling" evoLevel={1} size={70} /><UnitPortrait characterId="sylph_mender" evoLevel={1} size={65} /></div>
        </ModeCard>

        <ModeCard title="Duel" description="One unit versus one unit. A separate optional mode to test the strength of individual characters." accent="from-violet-600 via-purple-800 to-indigo-950" icon={<Trophy className="h-3 w-3" />} actionLabel="COMING LATER" disabled>
          <div className="flex items-end -space-x-4"><UnitPortrait characterId="stoneguard" evoLevel={2} size={76} /><UnitPortrait characterId="hex_caller" evoLevel={2} size={76} /></div>
        </ModeCard>

        <button type="button" onClick={() => { sound.playClick(); onOpenMoreChallenges(); }} className="w-full rounded-2xl border-[2.5px] border-[#181026] bg-gradient-to-b from-[#a855f7] to-[#4c1d95] px-4 py-3 font-display text-sm font-black text-white text-stroke-cartoon shadow-[0_4px_0_#181026] active:translate-y-0.5">
          MORE ARENA CHALLENGES
        </button>
        <p className="text-center text-[10px] font-bold text-purple-200">More Arena Challenges opens the existing Elite Gauntlet, Daily Challenge and Mutator options.</p>
      </div>
    </main>
  </div>
);
