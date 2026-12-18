import React, { useState } from 'react';
import { Crown, Shield, Swords } from 'lucide-react';
import { MAIN_HERO_CHARACTERS } from '../game/roster';
import { sound } from '../game/sound';
import { UnitPortrait } from './UnitPortrait';

interface HeroSelectionScreenProps {
  onSelectHero: (heroId: string) => void;
}

/** Mandatory one-time selection shown when a player reaches exactly two remaining lives. */
export const HeroSelectionScreen: React.FC<HeroSelectionScreenProps> = ({ onSelectHero }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedHero = MAIN_HERO_CHARACTERS.find((hero) => hero.id === selectedId) ?? null;

  return (
    <div className="h-dvh w-full overflow-y-auto bg-arkana-stars text-white flex flex-col">
      <header className="shrink-0 px-4 py-5 text-center bg-[#251754]/95 border-b-[3px] border-[#181026] shadow-lg">
        <div className="mx-auto mb-2 h-14 w-14 rounded-2xl border-[3px] border-[#181026] bg-gradient-to-b from-amber-300 to-amber-600 flex items-center justify-center shadow-[0_4px_0_#181026]">
          <Crown className="h-8 w-8 text-white fill-amber-400" />
        </div>
        <p className="text-xs font-black tracking-[0.22em] text-amber-300">TWO LIVES REMAINING</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-display font-black text-white text-stroke-cartoon">CHOOSE YOUR MAIN HERO</h1>
        <p className="mt-2 text-sm font-bold text-purple-100">Choose one giant hero to join your army as an additional unit.</p>
      </header>

      <main className="w-full max-w-6xl mx-auto flex-1 px-3 sm:px-5 py-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {MAIN_HERO_CHARACTERS.map((hero) => {
            const active = selectedId === hero.id;
            return (
              <button
                key={hero.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  sound.playClick();
                  setSelectedId(hero.id);
                }}
                className={`min-w-0 rounded-2xl border-[3px] p-2 sm:p-3 text-center transition-all shadow-[0_4px_0_#181026] ${active ? 'border-amber-300 bg-gradient-to-b from-amber-100 to-amber-300 text-slate-950 ring-2 ring-amber-200 scale-[1.02]' : 'border-[#181026] bg-gradient-to-b from-white to-slate-200 text-slate-900 hover:brightness-105'}`}
              >
                <div className="flex items-center justify-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wide">
                  <Crown className={`h-3.5 w-3.5 ${active ? 'text-amber-700' : 'text-purple-700'}`} />
                  MAIN HERO
                </div>
                <div className="h-28 sm:h-32 flex items-center justify-center">
                  <UnitPortrait characterId={hero.id} size={124} />
                </div>
                <div className="font-display font-black text-sm sm:text-base leading-tight">{hero.name}</div>
                <div className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-black border-2 ${active ? 'border-amber-800 bg-amber-200' : 'border-slate-800 bg-slate-300'}`}>
                  {hero.role}
                </div>
                <p className={`mt-2 text-[10px] sm:text-[11px] font-bold leading-snug ${active ? 'text-amber-950' : 'text-slate-700'}`}>{hero.abilityName}</p>
              </button>
            );
          })}
        </div>

        <div className="max-w-2xl mx-auto mt-5 rounded-2xl border-2 border-purple-300/50 bg-[#251754]/90 p-3 sm:p-4 flex items-start gap-3">
          <Shield className="w-5 h-5 shrink-0 text-amber-300 mt-0.5" />
          <div className="text-xs sm:text-sm font-bold text-purple-100 leading-relaxed">
            Your Main Hero joins in addition to your normal squads and does not use a regular squad slot. Each team can have only one Main Hero. A defeated Main Hero is permanently removed and cannot re-enter.
          </div>
        </div>
      </main>

      <footer className="shrink-0 sticky bottom-0 p-3 sm:p-4 bg-[#170f35]/95 border-t-2 border-purple-300/40">
        <div className="max-w-xl mx-auto">
          <button
            type="button"
            disabled={!selectedHero}
            onClick={() => {
              if (!selectedHero) return;
              sound.playDraftPick();
              onSelectHero(selectedHero.id);
            }}
            className="w-full rounded-2xl border-[3px] border-[#181026] bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-5 py-3.5 font-display font-black text-lg sm:text-xl text-slate-950 shadow-[0_4px_0_#181026] disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Swords className="h-5 w-5" />
            {selectedHero ? `SELECT ${selectedHero.name.toUpperCase()}` : 'SELECT A MAIN HERO'}
          </button>
        </div>
      </footer>
    </div>
  );
};
