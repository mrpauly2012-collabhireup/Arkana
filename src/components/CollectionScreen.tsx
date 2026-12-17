import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Crown,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { APPROVED_MAPPED_SPRITES } from '../game/approvedSpritesManifest';
import { ROSEBUD_MAIN_HERO_CHARACTERS } from '../game/rosebud54Roster';
import {
  CHARACTERS,
  FACTION_META,
  getCombatLineLabel,
  getExpRequiredForNextLevel,
  getLevelVisualScale,
  getUnitCombatLine,
  getUnitMasteriesForCharacter,
  getUnitStatsForEvo,
  RARITY_META,
} from '../game/roster';
import { sound } from '../game/sound';
import { getMasteryXpProgress } from '../game/roster';
import { getEssenceUpgradeCost } from '../game/storage';
import {
  AnimationState,
  CharacterDef,
  FactionId,
  MAX_EVOLUTION_LEVEL,
  UnitProgressionState,
  UnitStatUpgradeType,
  MainHeroProgressState,
} from '../game/types';
import {
  ArkanaEmblemLogo,
  CartoonUnitCard,
  GoldDiamondsBar,
  RoleCartoonIcon,
  StarLevelBadge,
} from './CartoonUnitCard';
import { UnitPortrait } from './UnitPortrait';
import { getMainHeroDeploymentConfig, MAIN_HEROES } from '../game/mainHeroRoster';

interface CollectionScreenProps {
  discoveredUnits: string[];
  unitProgression?: Record<string, UnitProgressionState>;
  mainHeroProgress?: Record<string, MainHeroProgressState>;
  mainHeroWeaponInventory?: string[];
  onEquipMainHeroWeapon?: (heroId: string, weaponId: string) => void;
  onUnequipMainHeroWeapon?: (heroId: string, weaponId: string) => void;
  selectedMainHeroId?: string | null;
  initialTab?: 'units' | 'heroes';
  onSelectMainHero?: (heroId: string) => void;
  onStartMainHeroDuel?: () => void;
  unallocatedUnitExp?: number;
  essence: number;
  unallocatedMasteryXp: number;
  onAllocateMasteryXp: (characterId: string, amount: number) => void;
  onUpgradeStat: (characterId: string, stat: UnitStatUpgradeType) => void;
  onAllocateUnitExp?: (characterId: string, amount: number) => void;
  onSelectUnitMastery?: (characterId: string, masteryId: string) => void;
  onBack: () => void;
}

const FACTION_TABS: Array<{ id: 'all' | FactionId; label: string }> = [
  { id: 'all', label: `All (${CHARACTERS.length})` },
  { id: 'kingdoms', label: 'Kingdoms' },
  { id: 'chaos', label: 'Chaos' },
  { id: 'monsters', label: 'Monsters' },
  { id: 'scifi', label: 'Frost & Arcane' },
];

const ANIM_PREVIEW_STATES: AnimationState[] = [
  'idle',
  'walk',
  'attack',
  'ability',
  'hit',
  'death',
];

export const CollectionScreen: React.FC<CollectionScreenProps> = ({
  discoveredUnits,
  unitProgression = {},
  mainHeroProgress = {},
  mainHeroWeaponInventory = [],
  onEquipMainHeroWeapon,
  onUnequipMainHeroWeapon,
  selectedMainHeroId = null,
  initialTab = 'units',
  onSelectMainHero,
  onStartMainHeroDuel,
  unallocatedUnitExp = 0,
  essence,
  unallocatedMasteryXp,
  onAllocateMasteryXp,
  onUpgradeStat,
  onAllocateUnitExp,
  onSelectUnitMastery,
  onBack,
}) => {
  const [collectionTab, setCollectionTab] = useState<'units' | 'heroes'>(initialTab);
  const [focusedMainHeroId, setFocusedMainHeroId] = useState<string>(MAIN_HEROES[0].id);
  const [factionFilter, setFactionFilter] = useState<'all' | FactionId>('all');
  const [selected, setSelected] = useState<CharacterDef | null>(null);
  const [previewEvo, setPreviewEvo] = useState<number>(1);
  const [previewAnim, setPreviewAnim] = useState<AnimationState>('idle');

  const filtered =
    factionFilter === 'all'
      ? CHARACTERS
      : CHARACTERS.filter((c) => c.faction === factionFilter);

  const activeFactionLabel =
    FACTION_TABS.find((t) => t.id === factionFilter)?.label ?? `All (${CHARACTERS.length})`;

  const duelReadyHeroCount = MAIN_HEROES.filter((hero) => getMainHeroDeploymentConfig(hero.id) !== null).length;
  const mainHeroAiDuelReady = duelReadyHeroCount >= 2;

  const getProg = (charId: string): UnitProgressionState => {
    const existing = unitProgression[charId];
    if (existing) return existing;
    return {
      characterId: charId,
      level: 1,
      exp: 0,
      totalExp: 0,
      battlesParticipated: 0,
      battlesSurvived: 0,
      kills: 0,
      selectedMasteries: [],
      statUpgrades: { health: 0, attack: 0, defence: 0 },
      masteryXp: 0,
      masteryLevel: 1,
      masteryCosmeticLevels: [],
      upgradeHistory: [],
    };
  };

  const openDetail = (char: CharacterDef) => {
    sound.playClick();
    const prog = getProg(char.id);
    setSelected(char);
    setPreviewEvo(1);
    setPreviewAnim('idle');
  };

  return (
    <div className="arkana-ui-screen h-dvh w-full bg-arkana-stars flex flex-col overflow-hidden text-white select-none">
      {/* Approved Reference Crowned Header */}
      <header className="shrink-0 z-20 bg-[#251754]/90 backdrop-blur-md border-b-[3px] border-[#181026] shadow-[0_6px_18px_rgba(12,8,28,0.45)] px-3 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onBack();
              }}
              className="h-10 px-3 sm:px-3.5 rounded-2xl bg-gradient-to-b from-[#60a5fa] to-[#2563eb] hover:brightness-110 border-[2.5px] border-[#181026] shadow-[0_3px_0_#181026] font-display font-black text-xs sm:text-sm text-white text-stroke-cartoon flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 shrink-0"
            >
              <ArrowLeft className="w-4 h-4 stroke-[3]" />
              <span>Home</span>
            </button>

            {/* Reference-style Crown Shield + Purple Ribbon Title */}
            <div className="flex items-center min-w-0">
              <div className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-[2.5px] border-[#181026] bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309] shadow-[0_3px_0_#181026] flex items-center justify-center shrink-0 -mr-2">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl border-[2px] border-[#181026] bg-gradient-to-b from-[#7c3aed] to-[#4c1d95] flex items-center justify-center">
                  <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-[#fde047] fill-[#fde047]" />
                </div>
              </div>
              <div className="rounded-r-2xl border-[2.5px] border-[#181026] bg-gradient-to-b from-[#a855f7] via-[#7c3aed] to-[#5b21b6] pl-4 pr-3.5 py-1 shadow-[0_3px_0_#181026] min-w-0">
                <h1 className="font-display font-black text-sm sm:text-lg text-white text-stroke-cartoon leading-tight truncate">
                  {factionFilter === 'all'
                    ? 'Unit Collection'
                    : `${activeFactionLabel} - Unit Collection`}
                </h1>
                <p className="text-[10px] sm:text-[11px] text-[#f3e8ff] font-bold leading-none mt-0.5 truncate">
                  {CHARACTERS.length} Units · {discoveredUnits.length} Drafted · Lv.1–Lv.5 Evolution
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {unallocatedUnitExp > 0 && (
              <div className="rounded-2xl border-[2.5px] border-[#181026] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-3 py-1.5 shadow-[0_3px_0_#181026] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#fde047]" />
                <span className="font-num font-black text-xs sm:text-sm text-white text-stroke-cartoon">
                  {unallocatedUnitExp} EXP Bank
                </span>
              </div>
            )}
            <div className="hidden md:block">
              <ArkanaEmblemLogo compact />
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-2.5 flex items-center gap-2 px-1">
          {([
            { id: 'units' as const, label: 'Units' },
            { id: 'heroes' as const, label: `Main Heroes (${MAIN_HEROES.length})` },
          ]).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setCollectionTab(tab.id);
                setSelected(null);
              }}
              className={`px-4 py-1.5 rounded-2xl border-[2.5px] border-[#181026] text-xs sm:text-sm font-display font-black whitespace-nowrap transition-all cursor-pointer active:translate-y-0.5 ${
                collectionTab === tab.id
                  ? 'bg-gradient-to-b from-[#fde047] via-[#fbbf24] to-[#f59e0b] text-white text-stroke-cartoon shadow-[0_3px_0_#181026]'
                  : 'bg-gradient-to-b from-[#4c3a8a] to-[#312266] text-[#e2d9ff] hover:brightness-110 shadow-[0_3px_0_#181026]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Collection filters and always-visible Main Heroes entry */}
        <div className="max-w-6xl mx-auto mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 px-1">
          {FACTION_TABS.map((tab) => {
            const active = collectionTab === 'units' && factionFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCollectionTab('units');
                  setFactionFilter(tab.id);
                  setSelected(null);
                }}
                className={`px-3.5 py-1.5 rounded-2xl border-[2.5px] border-[#181026] text-xs sm:text-sm font-display font-black whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-0.5 ${
                  active
                    ? 'bg-gradient-to-b from-[#fde047] via-[#fbbf24] to-[#f59e0b] text-white text-stroke-cartoon shadow-[0_3px_0_#181026]'
                    : 'bg-gradient-to-b from-[#4c3a8a] to-[#312266] text-[#e2d9ff] hover:brightness-110 shadow-[0_3px_0_#181026]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setCollectionTab('heroes');
              setSelected(null);
            }}
            className={`px-3.5 py-1.5 rounded-2xl border-[2.5px] border-amber-300 text-xs sm:text-sm font-display font-black whitespace-nowrap shrink-0 transition-all cursor-pointer active:translate-y-0.5 ${
              collectionTab === 'heroes'
                ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-[#251754] shadow-[0_3px_0_#181026]'
                : 'bg-gradient-to-b from-amber-500 to-amber-700 text-white shadow-[0_3px_0_#181026] hover:brightness-110'
            }`}
          >
            Main Heroes ({MAIN_HEROES.length})
          </button>
        </div>
      </header>

      {/* Main Hero collection: real roster data, persistent progression and inventory-ready empty hands. */}
      <main className="flex-1 overflow-y-auto w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-5 pb-8">
        {collectionTab === 'heroes' ? (
          <div className="space-y-5">
            <section className="rounded-3xl border-[2.5px] border-[#181026] bg-gradient-to-br from-[#46317f] via-[#302263] to-[#211744] p-4 sm:p-5 shadow-[0_5px_0_#181026]">
              <div className="flex items-center gap-2">
                <Crown className="h-6 w-6 text-amber-300" />
                <h2 className="font-display text-xl font-black text-white">Main Heroes</h2>
              </div>
              <p className="mt-2 max-w-3xl text-sm font-semibold leading-relaxed text-violet-100">
                Your boss-sized Main Heroes have their own collection and persistent progression. Each Hero's battlefield design, final combat values and unique defeat animation are tracked separately.
              </p>
              <p className="mt-2 text-xs font-black uppercase tracking-wide text-amber-200">
                Weapons are separate inventory equipment · Heroes start with empty hands
              </p>
              <div className="mt-4 rounded-2xl border border-white/15 bg-black/20 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-black uppercase tracking-wide text-white">1v1 Main Hero Duel · AI opponent</p>
                    <p className="mt-1 text-xs leading-relaxed text-violet-100">
                      Planned mode: one opposing Main Hero on the existing battlefield, controlled by the game AI.
                    </p>
                  </div>
                  <span className={`rounded-lg border px-2 py-1 text-[10px] font-black uppercase ${mainHeroAiDuelReady ? 'border-emerald-300/40 text-emerald-200' : 'border-amber-300/40 text-amber-200'}`}>
                    {mainHeroAiDuelReady ? 'Deployment profiles ready' : 'In development'}
                  </span>
                </div>
                {!mainHeroAiDuelReady && (
                  <p className="mt-2 text-[10px] font-semibold leading-relaxed text-amber-100">
                    This mode is not launchable yet. It requires two complete Hero designs and a dedicated duel launch flow using the existing battlefield and combat engine.
                  </p>
                )}
              </div>
                {mainHeroAiDuelReady && (
                  <button
                    type="button"
                    disabled={!selectedMainHeroId || !onStartMainHeroDuel}
                    onClick={() => {
                      sound.playClick();
                      onStartMainHeroDuel?.();
                    }}
                    className="mt-3 w-full rounded-xl border-[2px] border-[#181026] bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-3 text-sm font-display font-black text-white shadow-[0_3px_0_#181026] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    START 1v1 MAIN HERO DUEL
                  </button>
                )}
            </section>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {MAIN_HEROES.map((hero) => {
                const progress = mainHeroProgress[hero.id];
                const level = progress?.level ?? 1;
                const exp = progress?.exp ?? 0;
                const selectedHero = focusedMainHeroId === hero.id;
                return (
                  <button
                    key={hero.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setFocusedMainHeroId(hero.id);
                    }}
                    className={`rounded-2xl border-[2.5px] p-3 text-left shadow-[0_3px_0_#181026] transition-all ${
                      selectedHero
                        ? 'border-amber-300 bg-[#59418e]'
                        : 'border-[#181026] bg-[#302263] hover:bg-[#423078]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-amber-300/70 bg-gradient-to-br from-[#59418e] to-[#17102f] p-1">
                          {(() => {
                            const artwork = ROSEBUD_MAIN_HERO_CHARACTERS.find((character) => character.id === hero.id);
                            return artwork?.spritePath ? (
                              <img
                                src={artwork.spritePath}
                                alt={hero.name}
                                className="h-full w-full object-contain drop-shadow-[0_3px_3px_rgba(0,0,0,0.65)]"
                                loading="lazy"
                              />
                            ) : (
                              <Crown className="h-8 w-8 text-amber-300" />
                            );
                          })()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-black text-white">{hero.name}</h3>
                          <p className="text-xs font-bold text-amber-200">{hero.category}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg border border-white/20 bg-black/20 px-2 py-1 text-[10px] font-black text-violet-100">LV {level}</span>
                    </div>
                    <p className="mt-3 min-h-[54px] text-xs font-semibold leading-relaxed text-violet-100">{hero.concept}</p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/15 pt-2 text-[10px] font-black">
                      <span className="text-emerald-200">XP {exp}</span>
                      <span className="text-amber-200">No weapon equipped</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {(() => {
              const hero = MAIN_HEROES.find((entry) => entry.id === focusedMainHeroId) ?? MAIN_HEROES[0];
              const progress = mainHeroProgress[hero.id];
              return (
                <section className="rounded-3xl border-[2.5px] border-[#181026] bg-[#251754]/90 p-4 sm:p-5 shadow-[0_4px_0_#181026]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">Main Hero profile</p>
                      <h3 className="mt-1 font-display text-2xl font-black text-white">{hero.name}</h3>
                      <p className="text-sm font-bold text-violet-200">{hero.category}</p>
                    </div>
                    <div className="rounded-xl border border-amber-300/40 bg-amber-300/10 px-3 py-2 text-right">
                      <p className="text-[10px] font-black uppercase text-amber-200">Level</p>
                      <p className="font-display text-xl font-black text-white">{progress?.level ?? 1}</p>
                      <p className="text-[10px] font-bold text-violet-200">{progress?.exp ?? 0} XP</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-violet-100">{hero.concept}</p>
                  {hero.combatStats && (
                    <div className="mt-3 rounded-2xl border border-white/15 bg-black/20 p-3">
                      <p className="text-xs font-black uppercase tracking-wide text-amber-200">Combat profile</p>
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] font-bold text-violet-100">
                        <span>HP: {hero.combatStats.hp.toLocaleString()}</span>
                        <span>Damage: {hero.combatStats.damage.toLocaleString()}</span>
                        <span>Armour: {hero.combatStats.armor.toLocaleString()}</span>
                        <span>Attack speed: {hero.combatStats.attackSpeed.toFixed(2)}</span>
                        <span>Movement: {hero.combatStats.moveSpeed.toFixed(1)}</span>
                        <span>Range: {hero.combatStats.attackRange.toFixed(1)}</span>
                        <span>Visual scale: {hero.combatStats.visualScale.toFixed(2)}</span>
                        <span>Active 1 cooldown: {hero.combatStats.active1Cooldown.toFixed(1)}s</span>
                        <span>Active 2 cooldown: {hero.combatStats.active2Cooldown.toFixed(1)}s</span>
                      </div>
                      <div className="mt-2 text-[10px] font-bold text-violet-200">
                        Knockback resistance: {(hero.combatStats.knockbackResistance * 100).toFixed(0)}%
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2 text-[10px] font-bold text-violet-200">
                        {Object.entries(hero.combatStats.attackResistances).map(([attackType, resistance]) => (
                          <span key={attackType}>{attackType}: {((resistance ?? 0) * 100).toFixed(0)}%</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {selectedMainHeroId === hero.id ? (
                    <div className="mt-3 inline-flex items-center rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-xs font-black text-emerald-200">
                      ACTIVE MAIN HERO
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!onSelectMainHero}
                      onClick={() => {
                        sound.playClick();
                        onSelectMainHero?.(hero.id);
                      }}
                      className="mt-3 rounded-xl border-[2px] border-[#181026] bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2 text-xs font-display font-black text-white shadow-[0_3px_0_#181026] disabled:opacity-50"
                    >
                      Set as Active Main Hero
                    </button>
                  )}
                  <div className="mt-4 rounded-2xl border border-white/15 bg-black/20 p-3">
                    <p className="text-xs font-black uppercase tracking-wide text-amber-200">Ability concept</p>
                    <p className="mt-1 text-sm leading-relaxed text-white">{hero.abilityConcept}</p>
                    {hero.abilityStatus === 'undecided' && (
                      <p className="mt-2 text-[10px] font-black uppercase tracking-wide text-orange-200">Ability not decided yet</p>
                    )}
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {([
                        ['Passive', hero.abilitySlots?.passive],
                        ['Active 1', hero.abilitySlots?.active1],
                        ['Active 2', hero.abilitySlots?.active2],
                        ['Ultimate', hero.abilitySlots?.ultimate],
                      ] as const).map(([label, description]) => (
                        <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-2">
                          <p className="text-[10px] font-black uppercase text-amber-200">{label}</p>
                          <p className="mt-1 text-[10px] leading-relaxed text-violet-100">
                            {description ?? 'Ability details to be defined'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {([
                      ['Passive', progress?.abilityRanks?.passive ?? 1],
                      ['Active 1', progress?.abilityRanks?.active1 ?? 1],
                      ['Active 2', progress?.abilityRanks?.active2 ?? 1],
                      ['Ultimate', progress?.abilityRanks?.ultimate ?? 1],
                    ] as const).map(([label, rank]) => (
                      <div key={label} className="rounded-xl border border-white/10 bg-white/5 px-2 py-2 text-center">
                        <p className="text-[10px] font-black uppercase text-violet-200">{label}</p>
                        <p className="mt-0.5 font-display text-lg font-black text-white">R{rank}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] font-bold text-violet-300">
                    Unlocked visual effects: {progress?.unlockedVisualEffectIds?.length ?? 0}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {([
                      ['Battles', progress?.battlesParticipated ?? 0],
                      ['Survived', progress?.battlesSurvived ?? 0],
                      ['Kills', progress?.kills ?? 0],
                    ] as const).map(([label, value]) => (
                      <div key={label} className="rounded-xl border border-white/10 bg-white/5 px-2 py-2 text-center">
                        <p className="text-[10px] font-black uppercase text-violet-200">{label}</p>
                        <p className="mt-0.5 font-display text-base font-black text-white">{value.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] font-bold text-violet-300">
                    <span>Damage dealt: {(progress?.damageDealt ?? 0).toLocaleString()}</span>
                    <span>Damage received: {(progress?.damageReceived ?? 0).toLocaleString()}</span>
                  </div>
                  <div className="mt-3 rounded-2xl border border-amber-300/25 bg-amber-300/5 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-black uppercase tracking-wide text-amber-200">Weapon inventory slot</p>
                      <span className="rounded-lg border border-white/15 bg-black/20 px-2 py-1 text-[10px] font-black uppercase text-violet-100">
                        {progress?.equippedWeaponIds?.[0] ?? 'Empty'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-violet-100">
                      Base Hero designs have empty hands. Weapons will be equipped separately from inventory when weapon items are added to the game.
                    </p>
                    <p className="mt-2 text-[10px] font-black uppercase text-violet-200">
                      Owned Main Hero weapons: {mainHeroWeaponInventory.length}
                    </p>
                    {mainHeroWeaponInventory.length === 0 ? (
                      <p className="mt-1 text-[10px] font-semibold text-violet-300">No weapon items have been added to inventory yet.</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {mainHeroWeaponInventory.map((weaponId) => {
                          const equipped = progress?.equippedWeaponIds?.includes(weaponId) ?? false;
                          return (
                            <button
                              key={weaponId}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                if (equipped) onUnequipMainHeroWeapon?.(hero.id, weaponId);
                                else onEquipMainHeroWeapon?.(hero.id, weaponId);
                              }}
                              className={`rounded-lg border px-2 py-1 text-[10px] font-black transition-colors ${
                                equipped
                                  ? 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200'
                                  : 'border-amber-300/40 bg-amber-300/10 text-amber-200'
                              }`}
                            >
                              {weaponId} · {equipped ? 'UNEQUIP' : 'EQUIP'}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-black uppercase tracking-wide">
                    <span className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-violet-200">Artwork to create</span>
                    <span className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-violet-200">Combat values to define</span>
                    <span className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-violet-200">Unique defeat animation to create</span>
                    <span className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-emerald-200">Empty hands · inventory-ready</span>
                  </div>
                </section>
              );
            })()}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mx-auto mt-12 max-w-lg rounded-3xl border-2 border-white/20 bg-[#251754]/80 p-8 text-center shadow-xl">
            <h2 className="font-display text-xl font-black text-white">No units in the collection</h2>
            <p className="mt-2 text-sm font-semibold text-purple-100">The roster has been cleared. No locked or unlocked units are available.</p>
          </div>
        ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-2.5 gap-y-5 sm:gap-x-4 sm:gap-y-6">
          {filtered.map((char) => {
            const prog = getProg(char.id);
            const lineLabel = getCombatLineLabel(getUnitCombatLine(char));
            return (
              <CartoonUnitCard
                key={char.id}
                char={char}
                evoLevel={1}
                badgeValue={`L${prog.level}`}
                compact
                portraitSize={90}
                onClick={() => openDetail(char)}
                footerExtra={
                  <div className="flex items-center justify-between gap-1 rounded-lg border-[1.5px] border-[#181026] bg-[#181026]/40 px-1.5 py-0.5 text-[9px] font-black text-white text-stroke-cartoon">
                    <span className="truncate text-[#fde68a]">{lineLabel}</span>
                    <span className="text-fuchsia-200 shrink-0">M{prog.masteryLevel ?? 1}</span>
                    <span className="text-[#86efac] shrink-0">
                      Lv.{prog.level}/{MAX_EVOLUTION_LEVEL}
                    </span>
                    {(prog.masteryCosmeticLevels ?? []).length > 0 && (
                      <Sparkles className="w-3 h-3 text-amber-300 shrink-0" aria-label="Mastery crest cosmetic unlocked" />
                    )}
                  </div>
                }
              />
            );
          })}
        </div>
        )}
      </main>

      {/* Interactive Character, EXP Progression, Scale & Progression Inspector Modal */}
      {selected &&
        (() => {
          const prog = getProg(selected.id);
          const combatLine = getUnitCombatLine(selected);
          const lineLabel = getCombatLineLabel(combatLine);
          const expReq = getExpRequiredForNextLevel(prog.level);
          const expPct =
            prog.level >= MAX_EVOLUTION_LEVEL
              ? 100
              : Math.min(100, Math.round((prog.exp / Math.max(1, expReq)) * 100));
          const allMasteries = getUnitMasteriesForCharacter(selected);
          const st = getUnitStatsForEvo(selected, previewEvo, prog.selectedMasteries, prog.statUpgrades, prog.level);
          const tier =
            selected.evolutions[
              Math.min(MAX_EVOLUTION_LEVEL - 1, Math.max(0, previewEvo - 1))
            ];
          const visualScale = getLevelVisualScale(previewEvo);
          const investChunk = Math.min(unallocatedUnitExp, 60);
          const masteryProgress = getMasteryXpProgress(prog.masteryXp ?? 0);
          const masteryInvestChunk = Math.min(unallocatedMasteryXp, 100);

          const lv2Options = allMasteries.filter((m) => m.unlockLevel === 2);
          const chosenLv2 = lv2Options.find((m) => prog.selectedMasteries.includes(m.id));
          const upperMasteries = allMasteries.filter((m) => m.unlockLevel >= 3);

          return (
            <div className="fixed inset-0 z-50 bg-[#0d081d]/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
              <div className="relative rounded-[28px] border-[4px] border-[#181026] bg-[#fffbeb] shadow-[0_10px_0_#181026,0_22px_48px_rgba(0,0,0,0.65)] max-w-2xl w-full max-h-[92dvh] flex flex-col overflow-hidden">
                {/* Top Rarity-Colored Cartoon Showcase Stage */}
                <div
                  className={`relative shrink-0 bg-gradient-to-b ${RARITY_META[selected.rarity].cardBodyGradient} p-4 sm:p-5 text-white border-b-[3px] border-[#181026]`}
                >
                  <div
                    className="pointer-events-none absolute inset-[3px] rounded-t-[21px] border-[2px] border-white/50"
                    aria-hidden="true"
                  />
                  {selected.rarity === 'legendary' && (
                    <div
                      className="pointer-events-none absolute inset-0 opacity-25"
                      style={{
                        background:
                          'repeating-conic-gradient(from 0deg at 30% 45%, rgba(255,255,255,0.6) 0deg 15deg, transparent 15deg 30deg)',
                      }}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelected(null);
                    }}
                    aria-label="Close unit inspector"
                    className="absolute top-3 right-3 z-20 h-10 w-10 rounded-2xl border-[2.5px] border-[#181026] bg-gradient-to-b from-[#fb7185] to-[#e11d48] hover:brightness-110 text-white flex items-center justify-center shadow-[0_3px_0_#181026] cursor-pointer active:translate-y-0.5"
                  >
                    <X className="w-5 h-5 stroke-[3]" />
                  </button>

                  <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative bg-white/30 rounded-3xl p-2 border-[3px] border-[#181026] shadow-[0_4px_0_rgba(24,16,38,0.45)] shrink-0">
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <GoldDiamondsBar filled={Math.min(3, Math.max(1, previewEvo))} size="md" />
                      </div>
                      <div className="absolute -top-3 -right-3">
                        <StarLevelBadge value={`L${previewEvo}`} size="md" color="blue" />
                      </div>
                      <UnitPortrait
                        characterId={selected.id}
                        evoLevel={previewEvo}
                        size={132}
                        animate
                        animState={previewAnim}
                      />
                    </div>

                    <div className="text-center sm:text-left flex-1 min-w-0">
                      <div className="inline-flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        <span
                          className={`rounded-full border-[2px] border-[#181026] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-stroke-cartoon ${RARITY_META[selected.rarity].ribbonBg} ${RARITY_META[selected.rarity].ribbonText}`}
                        >
                          {RARITY_META[selected.rarity].label}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border-[2px] border-[#181026] bg-[#181026]/55 px-2.5 py-0.5 text-[11px] font-black text-white text-stroke-cartoon">
                          <RoleCartoonIcon role={selected.role} className="w-3.5 h-3.5" />
                          <span>{selected.role}</span>
                        </span>
                        <span className="rounded-full border-[2px] border-[#181026] bg-[#181026]/65 px-2.5 py-0.5 text-[10px] font-black text-[#bae6fd] text-stroke-cartoon">
                          {lineLabel}
                        </span>
                        <span className="rounded-full border-[2px] border-[#181026] bg-[#181026]/55 px-2.5 py-0.5 text-[10px] font-black text-[#fde68a] text-stroke-cartoon">
                          {FACTION_META[selected.faction].name}
                        </span>
                      </div>

                      <h2 className="font-display font-black text-2xl sm:text-3xl text-white text-stroke-cartoon mt-1 leading-tight">
                        {selected.name}
                      </h2>
                      <div className="font-display font-black text-sm sm:text-base text-[#fef08a] text-stroke-cartoon mt-0.5">
                        Battle Evolution {previewEvo}: {tier.title} · Battlefield Size {visualScale}×
                      </div>
                      <p className="text-xs font-bold text-white drop-shadow-[0_1.5px_0_rgba(24,16,38,0.8)] mt-0.5">
                        {tier.visualNote}
                      </p>

                      {/* Animation Preview Buttons */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        {ANIM_PREVIEW_STATES.map((stAnim) => (
                          <button
                            key={stAnim}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setPreviewAnim(stAnim);
                            }}
                            className={`px-2 py-0.5 rounded-xl border-[2px] border-[#181026] text-[10.5px] font-display font-black capitalize cursor-pointer shadow-[0_2px_0_#181026] active:translate-y-0.5 ${
                              previewAnim === stAnim
                                ? 'bg-gradient-to-b from-[#fde047] to-[#f59e0b] text-[#181026]'
                                : 'bg-[#181026]/55 text-white hover:bg-[#181026]/75'
                            }`}
                          >
                            {stAnim}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scrollable Body: Unit EXP, Evolution Preview, Stats & Progression */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-gradient-to-b from-[#eef2ff] to-[#e0e7ff] text-slate-900 space-y-4">
                  {/* Individual Unit Level & EXP Progression Bar */}
                  <div className="rounded-2xl bg-white border-[2.5px] border-[#181026] shadow-[0_3px_0_rgba(24,16,38,0.18)] p-3">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-black text-sm text-[#181026]">
                          Unit Card Level {prog.level}/{MAX_EVOLUTION_LEVEL}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500">
                          ({prog.battlesParticipated} fought · {prog.battlesSurvived ?? 0} survived · {prog.kills} kills)
                        </span>
                      </div>
                      <span className="font-num text-xs font-black text-sky-700">
                        {prog.level >= MAX_EVOLUTION_LEVEL
                          ? 'MAX LEVEL'
                          : `${prog.exp} / ${expReq} EXP`}
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-slate-200 border border-slate-400 overflow-hidden p-[1px]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 transition-all"
                        style={{ width: `${expPct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
                      <span>Earns combat EXP when deployed in battle or via EXP Tomes.</span>
                      {onAllocateUnitExp &&
                        unallocatedUnitExp > 0 &&
                        prog.level < MAX_EVOLUTION_LEVEL && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playEvolve(1);
                              onAllocateUnitExp(selected.id, investChunk);
                            }}
                            className="px-2.5 py-1 rounded-xl border-[2px] border-[#181026] bg-gradient-to-b from-[#fde047] to-[#f59e0b] text-[#181026] font-display font-black text-xs shadow-[0_2px_0_#181026] cursor-pointer active:translate-y-0.5 inline-flex items-center gap-1"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Invest +{investChunk} EXP</span>
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Permanent Essence-funded character stat upgrades */}
                  <div className="rounded-2xl bg-white border-[2.5px] border-[#181026] shadow-[0_3px_0_rgba(24,16,38,0.18)] p-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div>
                        <div className="font-display font-black text-sm text-[#181026]">Essence Stat Upgrades</div>
                        <div className="text-[10px] font-bold text-slate-500">Permanent bonuses for this character</div>
                      </div>
                      <div className="rounded-xl bg-violet-100 border border-violet-300 px-2 py-1 text-xs font-black text-violet-800">
                        ✦ {essence} Essence
                      </div>
                    </div>
                    {(() => {
                      const upgrades = prog.statUpgrades ?? { health: 0, attack: 0, defence: 0 };
                      const cost = getEssenceUpgradeCost(upgrades.health + upgrades.attack + upgrades.defence);
                      const options: Array<{ id: UnitStatUpgradeType; label: string; detail: string; icon: React.ReactNode }> = [
                        { id: 'health', label: 'Health', detail: `+2% HP · Level ${upgrades.health}`, icon: <Heart className="w-4 h-4 text-rose-600" /> },
                        { id: 'attack', label: 'Attack', detail: `+2% damage · Level ${upgrades.attack}`, icon: <Swords className="w-4 h-4 text-amber-600" /> },
                        { id: 'defence', label: 'Defence', detail: `+1 Defence · Level ${upgrades.defence}`, icon: <Shield className="w-4 h-4 text-indigo-600" /> },
                      ];
                      return (
                        <>
                          <div className="grid grid-cols-3 gap-2">
                            {options.map((option) => (
                              <button
                                key={option.id}
                                type="button"
                                disabled={essence < cost}
                                onClick={() => { sound.playClick(); onUpgradeStat(selected.id, option.id); }}
                                className="rounded-xl border-2 border-[#181026] bg-gradient-to-b from-violet-50 to-indigo-100 p-2 text-left shadow-[0_2px_0_#181026] disabled:opacity-45 disabled:cursor-not-allowed"
                              >
                                <span className="flex items-center gap-1 font-display font-black text-[11px] text-[#181026]">{option.icon}{option.label}</span>
                                <span className="block mt-1 text-[9px] font-bold text-slate-600">{option.detail}</span>
                                <span className="block mt-1 text-[10px] font-black text-violet-800">Upgrade</span>
                              </button>
                            ))}
                          </div>
                          <div className="mt-2 text-center text-[10px] font-bold text-slate-600">
                            Next upgrade costs {cost} Essence · Cost increases with every upgrade.
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Separate battlefield Mastery progression: cosmetic crests and reward-card eligibility only */}
                  <div className="rounded-2xl bg-white border-[2.5px] border-[#181026] shadow-[0_3px_0_rgba(24,16,38,0.18)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display font-black text-sm text-[#181026]">Battle Mastery · Rank {masteryProgress.level}/5</div>
                        <div className="text-[10px] font-bold text-slate-500">Earned through deployment, kills, survival and battle completion</div>
                      </div>
                      <span className="rounded-xl bg-fuchsia-100 border border-fuchsia-300 px-2 py-1 text-xs font-black text-fuchsia-800">
                        {prog.masteryXp ?? 0} Mastery XP
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200 border border-slate-300 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-fuchsia-500 to-violet-600" style={{ width: `${masteryProgress.percentage}%` }} />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-slate-500">
                      <span>{masteryProgress.level >= 5 ? 'MAX MASTERY RANK' : `${masteryProgress.current} / ${masteryProgress.required} XP to next rank`}</span>
                      <span>{unallocatedMasteryXp} banked XP</span>
                    </div>
                    <div className="mt-2 rounded-xl bg-violet-50 border border-violet-200 p-2 text-[10px] font-bold text-violet-900">
                      {masteryProgress.level >= 3 ? 'X2 and Evolve reward cards are unlocked for this character.' : `Reach Mastery Rank 3 to unlock X2 and Evolve cards for this character (Rank 3+).`}
                    </div>
                    {(prog.masteryCosmeticLevels ?? []).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(prog.masteryCosmeticLevels ?? []).map((level) => (
                          <span key={level} className="rounded-lg bg-amber-100 border border-amber-300 px-2 py-1 text-[9px] font-black text-amber-900">
                            <Sparkles className="inline w-3 h-3 mr-0.5" /> Mastery Crest {level}
                          </span>
                        ))}
                      </div>
                    )}
                    {unallocatedMasteryXp > 0 && masteryProgress.level < 5 && (
                      <button
                        type="button"
                        onClick={() => { sound.playClick(); onAllocateMasteryXp(selected.id, masteryInvestChunk); }}
                        className="mt-2 w-full rounded-xl border-[2px] border-[#181026] bg-gradient-to-b from-fuchsia-300 to-violet-400 px-3 py-2 text-xs font-display font-black text-[#181026] shadow-[0_2px_0_#181026]"
                      >
                        Assign +{masteryInvestChunk} Mastery XP to this character
                      </button>
                    )}
                  </div>

                  {/* Lv.1 -> Lv.5 Evolution & Visual Scale Preview Strip */}
                  <div>
                    <div className="text-xs font-display font-black uppercase tracking-wide text-[#312e81] mb-2">
                      {APPROVED_MAPPED_SPRITES[selected.id]?.formCount === 1
                        ? 'Battle Upgrade Tiers · Lv.1 – Lv.5 & Battlefield Size Scaling'
                        : 'Battle Evolution Tiers · Lv.1 – Lv.5 & Battlefield Size Scaling'}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {selected.evolutions.map((evoTier) => {
                        const active = previewEvo === evoTier.level;
                        const reached = evoTier.level === 1; // Every battle begins at Evolution 1.
                        return (
                          <button
                            key={evoTier.level}
                            type="button"
                            onClick={() => {
                              sound.playDraftPick();
                              setPreviewEvo(evoTier.level);
                            }}
                            className={`rounded-2xl p-1.5 flex flex-col items-center border-[2.5px] transition-all cursor-pointer ${
                              active
                                ? 'bg-gradient-to-b from-[#fef08a] to-[#fbbf24] border-[#181026] scale-105 shadow-[0_4px_0_#181026]'
                                : reached
                                  ? 'bg-emerald-100 border-[#181026] shadow-[0_3px_0_#181026] hover:-translate-y-0.5'
                                  : 'bg-white border-[#181026] shadow-[0_3px_0_#181026] hover:-translate-y-0.5'
                            }`}
                          >
                            <UnitPortrait
                              characterId={selected.id}
                              evoLevel={evoTier.level}
                              size={44}
                            />
                            <span className="font-num text-[10.5px] font-black text-[#181026] mt-0.5">
                              Lv.{evoTier.level}
                            </span>
                            <span className="font-num text-[9.5px] font-extrabold text-indigo-700">
                              {evoTier.scaleMult}×
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Computed Stats at Selected Level (with Active Masteries Applied) */}
                  <div className="grid grid-cols-4 gap-2 bg-white border-[2.5px] border-[#181026] shadow-[0_4px_0_rgba(24,16,38,0.2)] rounded-2xl p-3 text-center">
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500 inline-flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-500 fill-rose-500" /> HP
                      </div>
                      <div className="font-num font-black text-sm text-[#181026]">{st.hp}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500 inline-flex items-center gap-1">
                        <Swords className="w-3 h-3 text-amber-600" /> ATK
                      </div>
                      <div className="font-num font-black text-sm text-[#181026]">{st.damage}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500 inline-flex items-center gap-1">
                        <Shield className="w-3 h-3 text-indigo-600" /> ARMOR
                      </div>
                      <div className="font-num font-black text-sm text-[#181026]">{st.armor}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500 inline-flex items-center gap-1">
                        <Zap className="w-3 h-3 text-sky-600" /> ATK SPD
                      </div>
                      <div className="font-num font-black text-sm text-[#181026]">
                        {st.attackSpeed.toFixed(2)}/s
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500">MOVE SPD</div>
                      <div className="font-num font-black text-xs text-slate-800">
                        {st.moveSpeed}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500">RANGE</div>
                      <div className="font-num font-black text-xs text-slate-800">
                        {selected.attackRange <= 40 ? 'Melee' : selected.attackRange}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500">COOLDOWN</div>
                      <div className="font-num font-black text-xs text-slate-800">
                        {st.abilityCooldown.toFixed(1)}s
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold text-slate-500">SQUAD</div>
                      <div className="font-num font-black text-xs text-slate-800">
                        ×{selected.baseQuantity}
                      </div>
                    </div>
                  </div>

                  {/* Combat Specialisations (separate from Battle Mastery progression) */}
                  <div className="space-y-2">
                    <div className="text-xs font-display font-black uppercase tracking-wide text-[#312e81]">
                      Combat Specialisations (Evolution-based combat bonuses)
                    </div>

                    {/* Lv.2 Offensive vs Defensive Mastery Selector */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {lv2Options.map((m) => {
                        const isSelected = chosenLv2?.id === m.id;
                        const unlocked = prog.level >= 2;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => {
                              sound.playDraftPick();
                              onSelectUnitMastery?.(selected.id, m.id);
                            }}
                            className={`rounded-2xl border-[2.5px] p-2.5 text-left transition-all ${
                              isSelected
                                ? 'bg-amber-50 border-[#181026] ring-2 ring-amber-400 shadow-[0_3px_0_#181026]'
                                : unlocked
                                  ? 'bg-white border-slate-300 hover:border-[#181026] cursor-pointer'
                                  : 'bg-slate-100 border-slate-300 opacity-75 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display font-black text-xs text-[#181026]">
                                Lv.2 · {m.name}
                              </span>
                              <span
                                className={`text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                                  isSelected
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {isSelected ? (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Check className="w-2.5 h-2.5" /> {m.branch}
                                  </span>
                                ) : (
                                  m.branch
                                )}
                              </span>
                            </div>
                            <p className="text-[11px] font-semibold text-slate-700 mt-1 leading-snug">
                              {m.description}
                            </p>
                            {!unlocked && (
                              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                                <Lock className="w-2.5 h-2.5" /> Unlocks at Card Lv.2
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Lv.3 Tactical, Lv.4 Special, Lv.5 Ultimate */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {upperMasteries.map((m) => {
                        const activeAtPreview = prog.level >= m.unlockLevel;
                        return (
                          <div
                            key={m.id}
                            className={`rounded-2xl border-[2px] p-2.5 text-left ${
                              activeAtPreview
                                ? 'bg-purple-50 border-purple-500'
                                : 'bg-white/80 border-slate-300 opacity-85'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display font-black text-[11.5px] text-[#181026] truncate">
                                Lv.{m.unlockLevel} · {m.name}
                              </span>
                              <span className="text-[9px] font-black uppercase text-purple-700 shrink-0">
                                {m.branch}
                              </span>
                            </div>
                            <p className="text-[10.5px] font-semibold text-slate-700 mt-0.5 leading-snug">
                              {m.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Base & Unlockable Abilities */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-white border-[2.5px] border-[#181026] shadow-[0_3px_0_rgba(24,16,38,0.18)] rounded-2xl p-3">
                      <div className="font-display font-black text-sm text-[#181026]">
                        Active Ability: {selected.abilityName}
                      </div>
                      <p className="text-slate-700 font-medium mt-1 leading-snug">
                        {selected.abilityDesc}
                      </p>
                    </div>
                    <div className="bg-gradient-to-b from-[#fef9c3] to-[#fde68a] border-[2.5px] border-[#181026] shadow-[0_3px_0_rgba(24,16,38,0.18)] rounded-2xl p-3">
                      <div className="font-display font-black text-sm text-[#78350f] inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#d97706]" />
                        Unlock Trait: {selected.unlockAbilityName}
                      </div>
                      <p className="text-[#78350f] font-medium mt-1 leading-snug">
                        {selected.unlockAbilityDesc}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};
