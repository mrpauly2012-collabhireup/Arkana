import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Shuffle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { CHARACTERS, CHARACTER_MAP, RARITY_META } from '../game/roster';
import { sound } from '../game/sound';
import { FactionId, StoryBattleNode } from '../game/types';
import {
  CartoonUnitCard,
  GoldDiamondsBar,
  StarLevelBadge,
} from './CartoonUnitCard';
import { UnitPortrait } from './UnitPortrait';

interface RosterSelectScreenProps {
  playerName: string;
  aiName: string;
  storyBattle?: StoryBattleNode | null;
  arenaContext?: {
    modeTitle: string;
    mutatorSummary?: string;
    singleUnit?: boolean;
  } | null;
  onConfirmRoster: (rosterIds: string[]) => void;
  onBack: () => void;
}

const FACTION_TABS: Array<{ id: 'all' | FactionId; label: string }> = [
  { id: 'all', label: `All (${CHARACTERS.length})` },
  { id: 'kingdoms', label: 'Kingdoms' },
  { id: 'chaos', label: 'Chaos' },
  { id: 'monsters', label: 'Monsters' },
  { id: 'scifi', label: 'Frost & Arcane' },
];

export const RosterSelectScreen: React.FC<RosterSelectScreenProps> = ({
  playerName,
  aiName,
  storyBattle,
  arenaContext = null,
  onConfirmRoster,
  onBack,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeFaction, setActiveFaction] = useState<'all' | FactionId>('all');

  const visibleUnits = useMemo(() => {
    if (activeFaction === 'all') return CHARACTERS;
    return CHARACTERS.filter((c) => c.faction === activeFaction);
  }, [activeFaction]);

  const toggleUnit = (charId: string) => {
    sound.playClick();
    setSelectedIds((prev) => {
      if (prev.includes(charId)) {
        return prev.filter((id) => id !== charId);
      }
      const maxSelection = arenaContext?.singleUnit ? 1 : 4;
      if (prev.length >= maxSelection) {
        return [...prev.slice(0, maxSelection - 1), charId];
      }
      return [...prev, charId];
    });
  };

  const handleRandomRoster = () => {
    sound.playDraftPick();
    const tanks = CHARACTERS.filter((c) => c.role === 'Tank' || c.role === 'Frontline');
    const ranged = CHARACTERS.filter(
      (c) =>
        c.lane === 'backline' ||
        c.lane === 'midline' ||
        c.role === 'Archer' ||
        c.role === 'Mage'
    );
    const supports = CHARACTERS.filter((c) => c.role === 'Healer' || c.role === 'Support');
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    if (arenaContext?.singleUnit) {
      const randomUnit = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
      setSelectedIds(randomUnit ? [randomUnit.id] : []);
      return;
    }
    const chosen: string[] = [];
    const addUnique = (id?: string) => {
      if (id && !chosen.includes(id)) chosen.push(id);
    };
    addUnique(pick(tanks)?.id);
    addUnique(pick(ranged)?.id);
    addUnique(pick(supports)?.id);
    while (chosen.length < 4) {
      addUnique(pick(CHARACTERS)?.id);
    }
    setSelectedIds(chosen.slice(0, 4));
  };

  const requiredSelection = arenaContext?.singleUnit ? 1 : 4;
  const ready = selectedIds.length === requiredSelection;

  if (CHARACTERS.length === 0) {
    return (
      <div className="h-dvh w-full bg-arkana-stars flex flex-col items-center justify-center gap-5 px-6 text-center text-white">
        <div className="max-w-md rounded-3xl border-[3px] border-[#181026] bg-[#251754]/95 p-7 shadow-[0_6px_0_#181026]">
          <h1 className="font-display text-2xl font-black">Roster being prepared</h1>
          <p className="mt-3 text-sm font-semibold text-[#e9d5ff]">
            The previous units have been cleared. The 47 approved characters will be added here when their artwork and animation assets are ready.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 rounded-xl border-2 border-[#181026] bg-gradient-to-b from-[#fde047] to-[#f59e0b] px-6 py-3 font-display font-black text-[#181026]"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="arkana-ui-screen h-dvh w-full bg-arkana-stars flex flex-col overflow-hidden text-white select-none">
      {/* Top Bar */}
      <header className="shrink-0 bg-[#251754]/92 border-b-[3px] border-[#181026] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 shadow-[0_4px_14px_rgba(12,8,28,0.45)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onBack();
            }}
            aria-label="Back"
            className="h-10 w-10 rounded-2xl bg-gradient-to-b from-[#60a5fa] to-[#2563eb] hover:brightness-110 border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5"
          >
            <ArrowLeft className="w-4 h-4 stroke-[3]" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border-[2px] border-[#181026] bg-gradient-to-b from-[#fde047] to-[#f59e0b] text-[#181026]">
                {arenaContext ? 'ARENA SQUAD' : 'STEP 1 OF 3'}
              </span>
              <span className="text-[11px] font-bold text-[#e9d5ff] truncate">
                {arenaContext
                  ? `${arenaContext.modeTitle}${arenaContext.mutatorSummary ? ` · ${arenaContext.mutatorSummary}` : ''}`
                  : storyBattle
                    ? `${storyBattle.title} vs ${aiName}`
                    : `${playerName} vs ${aiName}`}
              </span>
            </div>
            <h1 className="font-display font-black text-base sm:text-xl text-white text-stroke-cartoon leading-tight truncate">
              {arenaContext ? (arenaContext.singleUnit ? 'Select Your Champion' : 'Select Your 4 Starting Arena Squads') : 'Build Your 4-Unit Team Roster'}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRandomRoster}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#38bdf8] to-[#2563eb] hover:brightness-110 border-[2.5px] border-[#181026] px-3 py-1.5 font-display font-black text-xs sm:text-sm text-white text-stroke-cartoon shadow-[0_3px_0_#181026] cursor-pointer active:translate-y-0.5"
        >
          <Shuffle className="w-3.5 h-3.5 stroke-[2.8]" />
          <span>{arenaContext?.singleUnit ? 'Random Champion' : 'Random 4'}</span>
        </button>
      </header>

      {/* Active 4-Slot Team Roster Tray (Approved Golden Cartoon Deck Tray) */}
      <section className="shrink-0 bg-gradient-to-b from-[#fde047] via-[#fbbf24] to-[#f59e0b] border-b-[3px] border-[#181026] px-3 sm:px-5 py-2.5 shadow-[0_6px_18px_rgba(12,8,28,0.45)]">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[#181026]">
              <Users className="w-4 h-4 stroke-[2.8]" />
              <span className="font-display font-black text-xs sm:text-sm">
                {arenaContext?.singleUnit ? 'SELECTED CHAMPION' : `AVAILABLE TEAM ROSTER (${selectedIds.length}/4)`}
              </span>
            </div>
            <span className="text-[10.5px] sm:text-xs font-extrabold text-[#78350f] text-right">
              {arenaContext
                ? arenaContext.singleUnit ? 'One champion · Normal base unit quantity' : 'Start Wave 1 with these 4 squads · Unlock reserves & upgrades between waves!'
                : 'Next: Pick your Round 1 starting formation from these 4'}
            </span>
          </div>

          <div className={arenaContext?.singleUnit ? 'grid grid-cols-1 max-w-[150px] mx-auto gap-2' : 'grid grid-cols-4 gap-2 sm:gap-3'}>
            {Array.from({ length: requiredSelection }, (_, slotIdx) => slotIdx).map((slotIdx) => {
              const charId = selectedIds[slotIdx];
              const def = charId ? CHARACTER_MAP[charId] : null;
              if (!def) {
                return (
                  <div
                    key={slotIdx}
                    className="h-[92px] sm:h-[108px] rounded-[18px] border-[2.5px] border-dashed border-[#78350f]/60 bg-[#78350f]/15 flex flex-col items-center justify-center text-[#78350f]"
                  >
                    <span className="font-display font-black text-xs sm:text-sm">
                      Slot {slotIdx + 1}
                    </span>
                    <span className="text-[9.5px] font-extrabold opacity-85">Tap unit below</span>
                  </div>
                );
              }
              const rarity = RARITY_META[def.rarity];

              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => toggleUnit(def.id)}
                  className={`relative h-[92px] sm:h-[108px] rounded-[18px] border-[3px] border-[#181026] bg-gradient-to-b ${rarity.cardBodyGradient} shadow-[0_4px_0_#181026] cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-transform flex flex-col items-center justify-between p-1.5`}
                >
                  {/* Crisp white inner highlight rim */}
                  <div
                    className="pointer-events-none absolute inset-[2px] rounded-[14px] border-[1.5px] border-white/55"
                    aria-hidden="true"
                  />

                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 hidden sm:block">
                    <GoldDiamondsBar
                      filled={def.rarity === 'legendary' || def.rarity === 'epic' ? 3 : def.rarity === 'rare' ? 2 : 1}
                      size="sm"
                    />
                  </div>

                  {/* Remove X button */}
                  <span className="absolute -top-2 -left-2 z-20 h-5 w-5 rounded-full bg-[#ef4444] border-[2px] border-[#181026] flex items-center justify-center text-white shadow-[0_2px_0_#181026]">
                    <X className="w-3 h-3 stroke-[3.2]" />
                  </span>

                  {/* Top-right Blue Star Badge */}
                  <div className="absolute -top-2 -right-2 z-20">
                    <StarLevelBadge value={`×${def.baseQuantity}`} size="sm" color="blue" />
                  </div>

                  <div className="relative z-10 flex-1 flex items-center justify-center mt-1">
                    <UnitPortrait characterId={def.id} evoLevel={1} size={52} />
                  </div>

                  <div
                    className={`relative z-10 w-full rounded-lg border-[1.5px] border-[#181026] ${rarity.ribbonBg} px-1 py-0.5 text-center`}
                  >
                    <div className="font-display font-black text-[10px] sm:text-xs text-white text-stroke-cartoon truncate leading-none">
                      {def.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bold Cartoon Faction Filter Tabs */}
      <div className="shrink-0 px-3 sm:px-5 pt-2.5 pb-1.5">
        <div className="max-w-5xl mx-auto flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {FACTION_TABS.map((tab) => {
            const isActive = activeFaction === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setActiveFaction(tab.id);
                }}
                className={`px-3.5 py-1.5 rounded-2xl font-display font-black text-xs sm:text-sm border-[2.5px] border-[#181026] shrink-0 cursor-pointer transition-all active:translate-y-0.5 ${
                  isActive
                    ? 'bg-gradient-to-b from-[#fde047] via-[#fbbf24] to-[#f59e0b] text-white text-stroke-cartoon shadow-[0_3px_0_#181026]'
                    : 'bg-gradient-to-b from-[#4c3a8a] to-[#312266] text-[#e2d9ff] shadow-[0_3px_0_#181026] hover:brightness-110'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable 24-Unit Collectible Cartoon Roster Grid */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-5 pb-5 pt-3">
        <div className="max-w-5xl mx-auto grid grid-cols-3 min-[420px]:grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5">
          {visibleUnits.map((char) => {
            const isPicked = selectedIds.includes(char.id);
            return (
              <CartoonUnitCard
                key={char.id}
                char={char}
                evoLevel={1}
                badgeValue={`×${char.baseQuantity}`}
                selected={isPicked}
                compact
                portraitSize={68}
                onClick={() => toggleUnit(char.id)}
              />
            );
          })}
        </div>
      </main>

      {/* Bottom Confirm Dock */}
      <footer className="shrink-0 bg-[#1e1345]/95 border-t-[3px] border-[#181026] px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="text-xs font-bold text-[#e2d9ff] hidden sm:block">
            {ready
              ? arenaContext
                ? arenaContext?.singleUnit ? 'Champion locked! Enter the Hill!' : '4 Arena squads locked! Deploy directly into Wave 1!'
                : '4-unit team roster ready! Next, select your Round 1 starting formation.'
              : `Select ${requiredSelection - selectedIds.length} more ${requiredSelection - selectedIds.length === 1 ? 'unit' : 'units'} to continue.`}
          </div>
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              if (!ready) return;
              sound.playDraftPick();
              onConfirmRoster(selectedIds);
            }}
            className={`w-full sm:w-auto sm:min-w-[260px] py-3 px-5 rounded-2xl border-[3px] border-[#181026] font-display font-black text-base sm:text-lg flex items-center justify-center gap-2 transition-all ${
              ready
                ? 'bg-gradient-to-b from-[#fde047] via-[#fbbf24] to-[#f59e0b] text-white text-stroke-cartoon shadow-[0_4px_0_#181026] hover:brightness-105 active:translate-y-0.5 cursor-pointer'
                : 'bg-[#3b2e6e] text-[#a5b4fc] cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span>
              {ready
                ? arenaContext
                  ? arenaContext?.singleUnit ? 'Enter the Hill →' : 'Enter Arena Wave 1 →'
                  : 'Choose Starting Team →'
                : arenaContext?.singleUnit ? `Choose Champion (${selectedIds.length}/1)` : `Pick 4 Units (${selectedIds.length}/4)`}
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
};
