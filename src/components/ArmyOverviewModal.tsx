import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  computeSquadEffectiveStats,
  getTotalUnitCount,
  RoundArmyChangeSummary,
} from '../game/matchManager';
import {
  CHARACTER_MAP,
  FACTION_META,
  getActiveMasteriesForUnit,
  getCombatLineLabel,
  getLevelVisualScale,
  getUnitCombatLine,
  RARITY_META,
} from '../game/roster';
import { sound } from '../game/sound';
import { ArmyState, MAX_EVOLUTION_LEVEL, StoryBattleNode } from '../game/types';
import { RoleCartoonIcon, StarLevelBadge } from './CartoonUnitCard';
import { UnitPortrait } from './UnitPortrait';

interface ArmyOverviewModalProps {
  round: number;
  playerArmy: ArmyState;
  aiArmy: ArmyState;
  initialTab?: 'player' | 'ai';
  highlightCharacterId?: string | null;
  storyBattle?: StoryBattleNode | null;
  /** Optional round-over-round changes for Player & Enemy so newly picked upgrades stand out clearly */
  playerChanges?: RoundArmyChangeSummary | null;
  aiChanges?: RoundArmyChangeSummary | null;
  /** Optional header / subtitle / close button overrides */
  titleText?: string;
  subtitleText?: string;
  closeLabel?: string;
  /** Conceals unpicked enemy roster units while starting team selection is in progress */
  concealEnemyReserve?: boolean;
  onClose: () => void;
}

const ArmyColumn: React.FC<{
  side: 'player' | 'ai';
  army: ArmyState;
  highlightCharacterId?: string | null;
  storyBattle?: StoryBattleNode | null;
  concealEnemyReserve?: boolean;
  changes?: RoundArmyChangeSummary | null;
}> = ({ side, army, highlightCharacterId, storyBattle, concealEnemyReserve = false, changes }) => {
  const isPlayer = side === 'player';
  const totalUnits = getTotalUnitCount(army);
  const highestEvo = army.squads.reduce(
    (max, sq) => Math.max(max, ...sq.unitLevels),
    1
  );
  const deployedIds = new Set(army.squads.map((s) => s.characterId));
  const reserveIds = (army.rosterIds ?? []).filter(
    (id) => !deployedIds.has(id) && Boolean(CHARACTER_MAP[id])
  );

  return (
    <div
      className={`rounded-2xl border-2 overflow-hidden flex flex-col ${
        isPlayer
          ? 'border-sky-400/90 bg-sky-50/75'
          : 'border-rose-400/90 bg-rose-50/75'
      }`}
    >
      {/* Army Banner Header */}
      <div
        className={`px-3.5 py-2.5 text-white flex items-center justify-between gap-2 ${
          isPlayer
            ? 'bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600'
            : 'bg-gradient-to-r from-rose-700 via-red-600 to-rose-600'
        }`}
      >
        <div className="min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/85 leading-none">
            {isPlayer ? 'MY ARMY' : 'ENEMY ARMY'}
          </div>
          <div className="font-display font-bold text-base sm:text-lg truncate text-stroke-sm leading-tight">
            {army.name}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 font-num text-xs font-extrabold">
          <span className="bg-slate-950/50 border border-white/25 rounded-lg px-2 py-1 inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-amber-300" />
            {totalUnits} Troops
          </span>
          <span className="bg-slate-950/50 border border-white/25 rounded-lg px-2 py-1 text-amber-200">
            Top Lv.{highestEvo}
          </span>
        </div>
      </div>

      {/* Match-Wide Applied Enhancements Strip */}
      {(army.startShieldBonus > 0 ||
        (!isPlayer && (storyBattle?.bossModifier || storyBattle?.bossEntity))) && (
        <div className="px-3 py-1.5 bg-slate-900 text-white text-[11px] font-bold flex flex-wrap items-center gap-2 border-b border-slate-700">
          {army.startShieldBonus > 0 && (
            <span className="inline-flex items-center gap-1 text-sky-300">
              <Shield className="w-3.5 h-3.5" />
              Opening Battle Shield: +{army.startShieldBonus} SHD
            </span>
          )}
          {!isPlayer && storyBattle?.bossEntity && (
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              Boss: {storyBattle.bossEntity.name}
            </span>
          )}
          {!isPlayer && storyBattle?.bossModifier && (
            <span className="inline-flex items-center gap-1 text-rose-300">
              <Sparkles className="w-3.5 h-3.5" />
              Power: {storyBattle.bossModifier.name}
            </span>
          )}
        </div>
      )}

      {/* Newly Selected Upgrades / Changes This Round */}
      {changes && changes.pickedCards.length > 0 && (
        <div
          className={`px-3 py-2 border-b ${
            isPlayer
              ? 'bg-sky-950/90 border-sky-700 text-sky-100'
              : 'bg-rose-950/90 border-rose-700 text-rose-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Selected This Round ({changes.pickedCards.length})</span>
            </span>
            <span className="font-num text-[10px] font-extrabold text-emerald-300">
              {changes.totalUnitsDelta > 0 ? `+${changes.totalUnitsDelta} Troops` : 'Upgraded'}
              {changes.shieldDelta > 0 ? ` · +${changes.shieldDelta} SHD` : ''}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {changes.pickedCards.map((card, idx) => (
              <span
                key={`${card.id}_${idx}`}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                  card.type === 'evolve'
                    ? 'bg-amber-400/20 border-amber-300/70 text-amber-200'
                    : card.type === 'double_squad'
                      ? 'bg-fuchsia-500/20 border-fuchsia-300/70 text-fuchsia-200'
                      : card.type === 'rare_special'
                        ? 'bg-emerald-500/20 border-emerald-300/70 text-emerald-200'
                        : 'bg-white/10 border-white/25 text-white'
                }`}
              >
                {card.title}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Selected Squads & Individual Troop Details */}
      <div className="p-2.5 sm:p-3 space-y-2.5">
        {army.squads.map((sq) => {
          const def = CHARACTER_MAP[sq.characterId];
          if (!def) return null;
          const faction = FACTION_META[def.faction];
          const rarity = RARITY_META[def.rarity];
          const eff = computeSquadEffectiveStats(army, sq);
          const tier = def.evolutions[Math.min(MAX_EVOLUTION_LEVEL - 1, Math.max(0, eff.topEvo - 1))];
          const combatLine = getUnitCombatLine(def);
          const lineLabel = getCombatLineLabel(combatLine);
          const activeMasteries = getActiveMasteriesForUnit(def, eff.topEvo, sq.masteryIds);
          const visualScale = getLevelVisualScale(eff.topEvo);
          const isHighlighted = isPlayer && highlightCharacterId === sq.characterId;
          const sqDelta = changes?.squadDeltas[sq.characterId];

          // Group individual troops by evolution level for crisp readability
          const levelCounts: Array<{ lv: number; count: number }> = [];
          const countMap = new Map<number, number>();
          for (const lv of sq.unitLevels) {
            countMap.set(lv, (countMap.get(lv) ?? 0) + 1);
          }
          Array.from(countMap.entries())
            .sort((a, b) => b[0] - a[0])
            .forEach(([lv, count]) => levelCounts.push({ lv, count }));

          return (
            <div
              key={sq.characterId}
              className={`rounded-2xl bg-white border-2 p-2.5 shadow-sm transition-all ${
                isHighlighted
                  ? 'border-amber-400 ring-2 ring-amber-300'
                  : sqDelta
                    ? isPlayer
                      ? 'border-sky-400 ring-1 ring-sky-200'
                      : 'border-rose-400 ring-1 ring-rose-200'
                    : 'border-slate-200'
              }`}
            >
              {/* Per-Squad Round Change Badges */}
              {sqDelta && sqDelta.badges.length > 0 && (
                <div className="mb-1.5 flex flex-wrap items-center gap-1">
                  <span className="text-[9.5px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-600 text-white">
                    UPDATED
                  </span>
                  {sqDelta.badges.map((badge) => (
                    <span
                      key={badge}
                      className="font-num text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              )}
              {/* Top Row: Rarity-Framed 2D Cartoon Portrait + Identity + Troop Count */}
              <div className="flex items-start gap-2.5">
                <div
                  className={`relative shrink-0 rounded-2xl p-1 bg-gradient-to-b ${rarity.cardBodyGradient} border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026]`}
                >
                  <div
                    className="pointer-events-none absolute inset-[2px] rounded-[11px] border border-white/55"
                    aria-hidden="true"
                  />
                  <UnitPortrait
                    characterId={sq.characterId}
                    evoLevel={eff.topEvo}
                    size={54}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="font-display font-black text-sm sm:text-base text-[#181026] truncate leading-tight">
                        {def.name}
                      </div>
                      <div className="text-[10.5px] font-bold text-slate-600 flex items-center gap-1.5 flex-wrap mt-0.5">
                        <span className="inline-flex items-center gap-0.5 text-[#181026] font-extrabold">
                          <RoleCartoonIcon role={def.role} className="w-3.5 h-3.5 shrink-0" />
                          <span>{def.role}</span>
                        </span>
                        <span
                          className={`rounded-full border-[1.5px] border-[#181026] px-1.5 py-0.2 text-[9px] font-black uppercase text-stroke-cartoon ${rarity.ribbonBg} ${rarity.ribbonText}`}
                        >
                          {rarity.label}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[9px] font-extrabold border ${
                            combatLine === 'frontline'
                              ? 'bg-rose-100 text-rose-900 border-rose-300'
                              : combatLine === 'midline'
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-sky-100 text-sky-900 border-sky-300'
                          }`}
                        >
                          {lineLabel}
                        </span>
                        <span className="font-bold" style={{ color: faction.color }}>
                          {faction.short}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end">
                      <div className="flex items-center gap-1">
                        <StarLevelBadge value={`×${sq.unitLevels.length}`} size="sm" color="blue" />
                        <span className="font-num text-[10px] font-extrabold text-slate-500">
                          /{def.maxQuantity}
                        </span>
                      </div>
                      <div className="font-num text-[10px] font-extrabold text-amber-700 mt-0.5">
                        {tier.title} · {visualScale}×
                      </div>
                    </div>
                  </div>

                  {/* Individual Troop Roster Composition (by Evolution Tier) */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    {levelCounts.map(({ lv, count }) => (
                      <span
                        key={lv}
                        className={`font-num text-[10.5px] font-extrabold px-1.5 py-0.5 rounded-md border ${
                          lv >= 5
                            ? 'bg-fuchsia-600 text-white border-fuchsia-900'
                            : lv === 4
                              ? 'bg-purple-200 text-purple-950 border-purple-400'
                              : lv === 3
                                ? 'bg-amber-300 text-slate-950 border-amber-600'
                                : lv === 2
                                  ? 'bg-sky-100 text-sky-950 border-sky-300'
                                  : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        {count}× Lv.{lv}
                      </span>
                    ))}
                    <span className="text-[10px] font-semibold text-slate-500 ml-0.5">
                      ({sq.unitLevels.length} active {sq.unitLevels.length === 1 ? 'troop' : 'troops'})
                    </span>
                  </div>
                </div>
              </div>

              {/* Effective Combat Stats Bar */}
              <div className="mt-2 grid grid-cols-4 gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-center font-num text-[11px] font-bold text-slate-900">
                <div className="inline-flex items-center justify-center gap-1">
                  <Heart className="w-3 h-3 text-rose-500 fill-rose-500 shrink-0" />
                  <span>{eff.hp}</span>
                </div>
                <div className="inline-flex items-center justify-center gap-1 border-l border-slate-200">
                  <Swords className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>{eff.damage}</span>
                </div>
                <div className="inline-flex items-center justify-center gap-1 border-l border-slate-200">
                  <Shield className="w-3 h-3 text-indigo-600 shrink-0" />
                  <span>{eff.armor}</span>
                </div>
                <div className="border-l border-slate-200 text-slate-600">
                  {def.attackRange <= 40 ? 'Melee' : `Rng ${def.attackRange}`}
                </div>
              </div>

              {/* Active Masteries Strip */}
              {activeMasteries.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {activeMasteries.map((m) => (
                    <span
                      key={m.id}
                      title={m.description}
                      className="inline-flex items-center gap-1 rounded-lg bg-purple-50 border border-purple-300 px-1.5 py-0.5 text-[9.5px] font-extrabold text-purple-900"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-purple-600 shrink-0" />
                      <span>
                        Lv.{m.unlockLevel} {m.name}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {/* Applied Abilities & Evolution Upgrades */}
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <div className="flex items-center justify-between gap-1 font-bold text-slate-900">
                    <span className="truncate">{def.abilityName}</span>
                    <span className="font-num text-[10px] text-blue-700 shrink-0">
                      Rank {sq.abilityRank}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
                    {def.abilityDesc}
                  </p>
                </div>

                <div
                  className={`rounded-xl border px-2.5 py-1.5 ${
                    sq.abilityUnlocked
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-bold">
                    <span
                      className={`truncate ${
                        sq.abilityUnlocked ? 'text-emerald-950' : 'text-slate-500'
                      }`}
                    >
                      {def.unlockAbilityName}
                    </span>
                    {sq.abilityUnlocked ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500 shrink-0">
                        <Lock className="w-2.5 h-2.5" /> Lv.2
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-[10px] leading-snug mt-0.5 line-clamp-2 ${
                      sq.abilityUnlocked ? 'text-emerald-900/85' : 'text-slate-500'
                    }`}
                  >
                    {def.unlockAbilityDesc}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {army.squads.length === 0 && (
          <div className="rounded-2xl bg-white/80 border-2 border-dashed border-slate-300 p-4 text-center text-xs font-bold text-slate-500">
            {isPlayer
              ? 'No starting units deployed yet. Select a starting formation card to deploy.'
              : 'Enemy starting units have not been revealed yet.'}
          </div>
        )}

        {/* Roster Units Remaining in Reserve (Player always visible; Enemy concealed if hidden by rules) */}
        {reserveIds.length > 0 && (
          <div className="rounded-2xl bg-slate-200/75 border border-slate-300 p-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              {isPlayer
                ? `Team Roster Reserve (${reserveIds.length} Not Deployed)`
                : concealEnemyReserve
                  ? `Concealed Enemy Reserve (${reserveIds.length})`
                  : `Enemy Roster Reserve (${reserveIds.length} Not Deployed)`}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {reserveIds.map((rid, idx) => {
                if (!isPlayer && concealEnemyReserve) {
                  return (
                    <div
                      key={`hidden_${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800/85 border border-slate-600 px-2.5 py-1 text-[11px] font-bold text-slate-300"
                    >
                      <Lock className="w-3 h-3 text-rose-400" />
                      <span>Hidden Unit</span>
                    </div>
                  );
                }
                const def = CHARACTER_MAP[rid];
                if (!def) return null;
                return (
                  <div
                    key={rid}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-300 px-2 py-1 text-[11px] font-bold text-slate-700"
                  >
                    <UnitPortrait characterId={rid} evoLevel={1} size={24} />
                    <span>{def.name}</span>
                    <span className="text-[9.5px] font-extrabold text-slate-500 uppercase">
                      Reserve
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const ArmyOverviewModal: React.FC<ArmyOverviewModalProps> = ({
  round,
  playerArmy,
  aiArmy,
  initialTab = 'player',
  highlightCharacterId = null,
  storyBattle = null,
  playerChanges = null,
  aiChanges = null,
  titleText,
  subtitleText,
  closeLabel = 'Back to Rewards',
  concealEnemyReserve = false,
  onClose,
}) => {
  const [mobileTab, setMobileTab] = useState<'player' | 'ai'>(initialTab);
  const playerTotal = getTotalUnitCount(playerArmy);
  const aiTotal = getTotalUnitCount(aiArmy);

  return (
    <div className="fixed inset-0 z-[70] bg-[#0d081d]/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5">
      <div className="bg-white rounded-[28px] border-[4px] border-[#181026] shadow-[0_10px_0_#181026,0_20px_48px_rgba(0,0,0,0.65)] w-full max-w-5xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="shrink-0 bg-gradient-to-r from-[#2e1a66] via-[#4c2889] to-[#2e1a66] px-4 py-3 text-white flex items-center justify-between gap-3 border-b-[3px] border-[#181026]">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="w-5 h-5 text-[#fde047] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-black text-lg sm:text-xl leading-none text-white text-stroke-cartoon truncate">
                {titleText ?? `Battlefield Army Intelligence · Round ${round}`}
              </h2>
              <p className="text-[11px] font-bold text-[#e9d5ff] mt-0.5 truncate">
                {subtitleText ??
                  `Inspect selected troops, evolution levels, unlocked abilities, and enemy forces before Round ${round + 1}.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="Close army overview"
            className="h-9 w-9 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Tab Switcher (MY ARMY vs ENEMY ARMY) */}
        <div className="md:hidden shrink-0 px-3 pt-2.5 pb-1 bg-slate-100 border-b border-slate-200 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setMobileTab('player');
            }}
            className={`py-2 px-3 rounded-xl font-display font-bold text-xs border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              mobileTab === 'player'
                ? 'bg-blue-600 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            <span>MY ARMY</span>
            <span className="font-num text-[11px] opacity-90">({playerTotal})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setMobileTab('ai');
            }}
            className={`py-2 px-3 rounded-xl font-display font-bold text-xs border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              mobileTab === 'ai'
                ? 'bg-rose-600 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            <span>ENEMY ARMY</span>
            <span className="font-num text-[11px] opacity-90">({aiTotal})</span>
          </button>
        </div>

        {/* Scrollable Dual-Army Comparison Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-100">
          {/* Desktop Side-by-Side Comparison */}
          <div className="hidden md:grid md:grid-cols-2 gap-4 items-start">
            <ArmyColumn
              side="player"
              army={playerArmy}
              highlightCharacterId={highlightCharacterId}
              storyBattle={storyBattle}
              changes={playerChanges}
            />
            <ArmyColumn
              side="ai"
              army={aiArmy}
              storyBattle={storyBattle}
              concealEnemyReserve={concealEnemyReserve}
              changes={aiChanges}
            />
          </div>

          {/* Mobile Single Active Tab View */}
          <div className="md:hidden">
            {mobileTab === 'player' ? (
              <ArmyColumn
                side="player"
                army={playerArmy}
                highlightCharacterId={highlightCharacterId}
                storyBattle={storyBattle}
                changes={playerChanges}
              />
            ) : (
              <ArmyColumn
                side="ai"
                army={aiArmy}
                storyBattle={storyBattle}
                concealEnemyReserve={concealEnemyReserve}
                changes={aiChanges}
              />
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="shrink-0 px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="text-[11px] font-semibold text-slate-600">
            Enemy forces shown reflect their visible deployed army ({aiArmy.squads.length} squads · {aiTotal} troops).
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="btn-game-gold px-5 py-2 rounded-xl font-display font-bold text-sm text-slate-950 shrink-0 cursor-pointer"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
