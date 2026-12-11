import React from 'react';
import { motion } from 'motion/react';
import { CHARACTER_MAP, getActiveMasteriesForUnit, RARITY_META } from '../game/roster';
import { ArmyState } from '../game/types';
import { UnitPortrait } from './UnitPortrait';

export interface ArmyRosterBarProps {
  army: ArmyState;
  /** Optional explicit roster IDs to show reserve slots alongside active squads */
  rosterIds?: string[];
  /** Draft mode: renders fixed 4 draft slots (including empty PICK/SLOT placeholders) */
  draftSlotsMode?: boolean;
  activeDraftSlot?: number;
  isDraftPicking?: boolean;
  /** Optional live animated count/level overrides during reward growth staging */
  liveCounts?: Record<string, number>;
  liveTopEvo?: Record<string, number>;
  /** Highlight a specific character card (or all cards when activeTargetCharId === '*') */
  isAnimatingReward?: boolean;
  activeTargetCharId?: string | null;
  onInspectUnit: (characterId: string | null) => void;
}

/**
 * Responsive, large cartoon-styled Army Roster Bar for the bottom of the battlefield.
 * Guarantees COMPLETE, unclipped unit names (zero ellipses / zero truncation),
 * large legible character portraits, clear quantity & level badges, and rarity color coding.
 * Scrolls smoothly horizontally on narrow mobile screens without obstructing the battlefield.
 */
export const ArmyRosterBar: React.FC<ArmyRosterBarProps> = ({
  army,
  rosterIds,
  draftSlotsMode = false,
  activeDraftSlot = 0,
  isDraftPicking = false,
  liveCounts,
  liveTopEvo,
  isAnimatingReward = false,
  activeTargetCharId = null,
  onInspectUnit,
}) => {
  if (draftSlotsMode) {
    return (
      <div className="w-full overflow-hidden bg-slate-950/90 backdrop-blur-sm border-2 border-slate-700/90 rounded-2xl p-1.5 sm:p-2 shadow-xl">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
          {[0, 1, 2, 3].map((slotIdx) => {
            const sq = army.squads[slotIdx];
            if (!sq) {
              const isCurrentPick = slotIdx === activeDraftSlot && isDraftPicking;
              return (
                <div
                  key={slotIdx}
                  className={`w-full min-w-0 min-h-[54px] sm:min-h-[62px] rounded-[14px] border-2 border-dashed flex flex-col items-center justify-center px-2 py-1 text-center font-display font-black text-[11px] sm:text-xs ${
                    isCurrentPick
                      ? 'border-amber-400 text-amber-300 bg-amber-400/15'
                      : 'border-slate-600 text-slate-400 bg-slate-900/55'
                  }`}
                >
                  <span>{isCurrentPick ? `PICK ${slotIdx + 1}` : `SLOT ${slotIdx + 1}`}</span>
                  <span className="text-[9.5px] font-bold opacity-80 leading-tight">
                    {isCurrentPick ? 'Choose unit' : 'Empty'}
                  </span>
                </div>
              );
            }

            const def = CHARACTER_MAP[sq.characterId];
            if (!def) return null;
            const rarity = RARITY_META[def.rarity];
            const shownEvo = Math.max(1, ...sq.unitLevels);
            const shownCardLevel = sq.progressionLevel ?? 1;
            const activeMasteryCount = getActiveMasteriesForUnit(
              def,
              Math.max(shownEvo, shownCardLevel),
              sq.masteryIds
            ).length;

            return (
              <button
                key={sq.characterId}
                type="button"
                onClick={() => onInspectUnit(sq.characterId)}
                className={`relative w-full min-w-0 min-h-[54px] sm:min-h-[62px] px-1.5 sm:px-2 py-1 rounded-[14px] border-[2.5px] border-[#181026] bg-gradient-to-b ${rarity.cardBodyGradient} shadow-[0_3px_0_#181026] flex items-center gap-1.5 sm:gap-2 text-left cursor-pointer hover:brightness-110 active:scale-[0.98] transition-transform overflow-hidden`}
              >
                <div
                  className="pointer-events-none absolute inset-[2px] rounded-[11px] border-[1.5px] border-white/45"
                  aria-hidden="true"
                />
                <div className="relative z-10 shrink-0">
                  <UnitPortrait
                    characterId={sq.characterId}
                    evoLevel={shownEvo}
                    size={48}
                    responsiveClassName="w-[40px] h-[40px] sm:w-[46px] sm:h-[46px]"
                  />
                </div>
                <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                  <div className="font-display font-black text-[11px] sm:text-[12.5px] text-white text-stroke-cartoon leading-[1.1] whitespace-normal break-words">
                    {def.name}
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="inline-flex items-center rounded-md bg-[#181026]/85 border border-amber-300/80 px-1.5 py-0.5 font-num font-black text-[10px] sm:text-[10.5px] text-amber-300 leading-none">
                      ×{sq.unitLevels.length}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-[#075985]/95 border border-cyan-300/80 px-1.5 py-0.5 font-num font-black text-[9px] sm:text-[9.5px] text-cyan-100 leading-none">
                      Card Lv.{shownCardLevel}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-[#0c4a6e]/90 border border-sky-300/80 px-1.5 py-0.5 font-num font-black text-[9px] sm:text-[9.5px] text-sky-100 leading-none">
                      Evo Lv.{shownEvo}
                    </span>
                    {activeMasteryCount > 0 && (
                      <span className="inline-flex items-center rounded-md bg-purple-950/90 border border-fuchsia-300/80 px-1.5 py-0.5 font-num font-black text-[9px] sm:text-[9.5px] text-fuchsia-100 leading-none">
                        Mastery ×{activeMasteryCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Show active deployed squads cleanly (no clipped cards or off-screen overflow)
  const orderedIds: string[] = [];
  const seen = new Set<string>();
  for (const sq of army.squads) {
    if (!seen.has(sq.characterId)) {
      seen.add(sq.characterId);
      orderedIds.push(sq.characterId);
    }
  }
  const sourceRoster = rosterIds && rosterIds.length > 0 ? rosterIds : army.rosterIds ?? [];
  for (const id of sourceRoster) {
    if (!seen.has(id)) {
      seen.add(id);
      orderedIds.push(id);
    }
  }

  const gridColsClass =
    orderedIds.length <= 2
      ? 'grid-cols-2'
      : orderedIds.length === 3
        ? 'grid-cols-3'
        : orderedIds.length === 4
          ? 'grid-cols-2 sm:grid-cols-4'
          : 'grid-cols-2 sm:grid-cols-3';

  return (
    <div className="w-full overflow-hidden bg-slate-950/90 backdrop-blur-sm border-2 border-slate-700/90 rounded-2xl p-1.5 sm:p-2 shadow-xl">
      <div
        className={`grid ${gridColsClass} gap-1.5 sm:gap-2 ${
          orderedIds.length > 4 ? 'max-h-[126px] overflow-y-auto pr-0.5' : ''
        }`}
      >
        {orderedIds.map((charId) => {
          const sq = army.squads.find((s) => s.characterId === charId);
          const def = CHARACTER_MAP[charId];
          if (!def) return null;
          const rarity = RARITY_META[def.rarity];
          const shownCount =
            liveCounts?.[charId] ?? (sq ? sq.unitLevels.length : 0);
          const shownEvo =
            liveTopEvo?.[charId] ?? (sq ? Math.max(1, ...sq.unitLevels) : 1);
          const activeMasteryCount = sq
            ? getActiveMasteriesForUnit(
                def,
                Math.max(shownEvo, sq.progressionLevel ?? 1),
                sq.masteryIds
              ).length
            : 0;
          const isDeployed = Boolean(sq) && shownCount > 0;
          const isActiveTarget =
            isDeployed &&
            isAnimatingReward &&
            (activeTargetCharId === '*' || activeTargetCharId === charId);

          return (
            <motion.button
              key={charId}
              type="button"
              onClick={() => onInspectUnit(isDeployed ? charId : null)}
              animate={isActiveTarget ? { scale: [1, 1.04, 1] } : { scale: 1 }}
              transition={{ duration: 0.25 }}
              className={`relative w-full min-w-0 min-h-[54px] sm:min-h-[62px] px-1.5 sm:px-2 py-1 rounded-[14px] border-[2.5px] flex items-center gap-1.5 sm:gap-2 text-left cursor-pointer transition-all active:scale-[0.98] overflow-hidden ${
                !isDeployed
                  ? 'bg-slate-900/75 border-dashed border-slate-500 opacity-75 hover:opacity-100'
                  : isActiveTarget
                    ? `bg-gradient-to-b ${rarity.cardBodyGradient} border-amber-300 ring-2 ring-amber-300 shadow-[0_3px_0_#181026,0_0_14px_rgba(251,191,36,0.6)]`
                    : `bg-gradient-to-b ${rarity.cardBodyGradient} border-[#181026] shadow-[0_3px_0_#181026] hover:brightness-110`
              }`}
            >
              {isDeployed && (
                <div
                  className="pointer-events-none absolute inset-[2px] rounded-[11px] border-[1.5px] border-white/45"
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10 shrink-0">
                <UnitPortrait
                  characterId={charId}
                  evoLevel={shownEvo}
                  size={48}
                  responsiveClassName="w-[40px] h-[40px] sm:w-[46px] sm:h-[46px]"
                />
              </div>

              <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                <div className="font-display font-black text-[11px] sm:text-[12.5px] text-white text-stroke-cartoon leading-[1.1] whitespace-normal break-words">
                  {def.name}
                </div>
                {isDeployed ? (
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="inline-flex items-center rounded-md bg-[#181026]/85 border border-amber-300/80 px-1.5 py-0.5 font-num font-black text-[10px] sm:text-[10.5px] text-amber-300 leading-none">
                      ×{shownCount}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-[#075985]/95 border border-cyan-300/80 px-1.5 py-0.5 font-num font-black text-[9px] sm:text-[9.5px] text-cyan-100 leading-none">
                      Card Lv.{sq?.progressionLevel ?? (army.owner === 'ai' ? shownEvo : 1)}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-[#0c4a6e]/90 border border-sky-300/80 px-1.5 py-0.5 font-num font-black text-[9px] sm:text-[9.5px] text-sky-100 leading-none">
                      Evo Lv.{shownEvo}
                    </span>
                    {activeMasteryCount > 0 && (
                      <span className="inline-flex items-center rounded-md bg-purple-950/90 border border-fuchsia-300/80 px-1.5 py-0.5 font-num font-black text-[9px] sm:text-[9.5px] text-fuchsia-100 leading-none">
                        Mastery ×{activeMasteryCount}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="inline-flex items-center self-start rounded-md bg-slate-800/90 border border-slate-500/70 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-slate-200 leading-none">
                    Reserve
                  </div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
