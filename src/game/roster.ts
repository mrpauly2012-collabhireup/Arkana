import {
  CharacterDef,
  CombatLine,
  EvolutionTier,
  FactionId,
  MAX_EVOLUTION_LEVEL,
  SynergyBonus,
  UnitMasteryDef,
  UnitRarity,
} from './types';
import { ROSEBUD_REGULAR_CHARACTERS, ROSEBUD_MAIN_HERO_CHARACTERS } from './rosebud54Roster';

/**
 * Balanced battlefield visual scale progression across Levels 1 to 5:
 * Starts at a prominent, high-visibility Lv.1 scale and grows noticeably each level
 * while keeping formations symmetrical, readable, and unclipped on mobile viewports.
 */
export const LEVEL_VISUAL_SCALES: readonly [number, number, number, number, number] = [
  1.0,
  1.16,
  1.32,
  1.48,
  1.64,
];

export function getLevelVisualScale(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(level)));
  return LEVEL_VISUAL_SCALES[clamped - 1];
}

export const MASTERY_XP_THRESHOLDS: readonly number[] = [0, 100, 250, 450, 700];
export const MASTERY_COSMETIC_LEVELS: readonly number[] = [2, 4, 5];

export function getMasteryLevelFromXp(totalXp: number): number {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  for (let i = 1; i < MASTERY_XP_THRESHOLDS.length; i++) {
    if (xp >= MASTERY_XP_THRESHOLDS[i]) level = i + 1;
  }
  return level;
}

export function getMasteryXpProgress(totalXp: number): {
  level: number;
  current: number;
  required: number;
  percentage: number;
} {
  const xp = Math.max(0, Math.floor(totalXp));
  const level = getMasteryLevelFromXp(xp);
  if (level >= 5) return { level, current: 0, required: 0, percentage: 100 };
  const floor = MASTERY_XP_THRESHOLDS[level - 1];
  const ceiling = MASTERY_XP_THRESHOLDS[level];
  const current = Math.max(0, xp - floor);
  const required = ceiling - floor;
  return { level, current, required, percentage: Math.min(100, Math.round((current / required) * 100)) };
}

export function getMasteryCosmeticLevels(level: number): number[] {
  return MASTERY_COSMETIC_LEVELS.filter((milestone) => level >= milestone);
}

export const UNIT_EXP_PER_LEVEL: readonly number[] = [120, 220, 360, 560, 0];

export function getExpRequiredForNextLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(level)));
  if (clamped >= MAX_EVOLUTION_LEVEL) return 0;
  return UNIT_EXP_PER_LEVEL[clamped - 1];
}

function makeEvolutions(
  names: [string, string, string],
  notes: [string, string, string]
): [EvolutionTier, EvolutionTier, EvolutionTier, EvolutionTier, EvolutionTier] {
  return [
    { level: 1, title: names[0], visualNote: notes[0], hpMult: 1.0, dmgMult: 1.0, scaleMult: LEVEL_VISUAL_SCALES[0] },
    { level: 2, title: names[1], visualNote: notes[1], hpMult: 1.5, dmgMult: 1.45, scaleMult: LEVEL_VISUAL_SCALES[1] },
    { level: 3, title: names[2], visualNote: notes[2], hpMult: 2.15, dmgMult: 2.0, scaleMult: LEVEL_VISUAL_SCALES[2] },
    {
      level: 4,
      title: `Ascended ${names[2]}`,
      visualNote: `Lv.4 Ascended Titan Form â€” ${notes[2]}`,
      hpMult: 2.95,
      dmgMult: 2.68,
      scaleMult: LEVEL_VISUAL_SCALES[3],
    },
    {
      level: 5,
      title: `Mythic ${names[2]}`,
      visualNote: `Lv.5 Mythic Colossus Form â€” ${notes[2]}`,
      hpMult: 3.9,
      dmgMult: 3.5,
      scaleMult: LEVEL_VISUAL_SCALES[4],
    },
  ];
}

export const FACTION_META: Record<
  FactionId,
  { name: string; short: string; color: string; bg: string; border: string; gradient: string }
> = {
  kingdoms: {
    name: 'Fantasy Kingdoms',
    short: 'Kingdoms',
    color: '#2563eb',
    bg: '#dbeafe',
    border: '#1d4ed8',
    gradient: 'from-sky-400 via-blue-500 to-indigo-600',
  },
  chaos: {
    name: 'Chaos Army',
    short: 'Chaos',
    color: '#dc2626',
    bg: '#fee2e2',
    border: '#b91c1c',
    gradient: 'from-rose-500 via-red-600 to-orange-700',
  },
  monsters: {
    name: 'Monster Realms',
    short: 'Monsters',
    color: '#16a34a',
    bg: '#dcfce7',
    border: '#15803d',
    gradient: 'from-emerald-400 via-green-500 to-teal-600',
  },
  scifi: {
    name: 'Frost & Arcane',
    short: 'Arcane',
    color: '#0891b2',
    bg: '#cffafe',
    border: '#0e7490',
    gradient: 'from-cyan-400 via-teal-500 to-sky-700',
  },
};

export const RARITY_META: Record<
  UnitRarity,
  {
    label: string;
    frameGradient: string;
    cardBodyGradient: string;
    innerRimColor: string;
    borderColor: string;
    ribbonBg: string;
    ribbonText: string;
    gemColor: string;
    gemHighlight: string;
    badgeBg: string;
    sunburstColor: string;
    glowShadow: string;
  }
> = {
  common: {
    label: 'Common',
    frameGradient: 'from-[#f4f7fc] via-[#c9d4e7] to-[#8f9eb9]',
    cardBodyGradient: 'from-[#f5f8ff] via-[#d3dcef] to-[#9eabca]',
    innerRimColor: 'rgba(255, 255, 255, 0.85)',
    borderColor: '#1b1328',
    ribbonBg: 'bg-[#4f5d7a]',
    ribbonText: 'text-white',
    gemColor: '#cbd5e1',
    gemHighlight: '#ffffff',
    badgeBg: 'bg-slate-600',
    sunburstColor: 'rgba(255, 255, 255, 0.65)',
    glowShadow: '0 5px 0 #1b1328, 0 10px 18px rgba(15, 10, 30, 0.34)',
  },
  rare: {
    label: 'Rare',
    frameGradient: 'from-[#8ce0ff] via-[#34a2ff] to-[#1666eb]',
    cardBodyGradient: 'from-[#8be0ff] via-[#3da6ff] to-[#1769ed]',
    innerRimColor: 'rgba(219, 244, 255, 0.85)',
    borderColor: '#161735',
    ribbonBg: 'bg-[#0e4ec7]',
    ribbonText: 'text-white',
    gemColor: '#38bdf8',
    gemHighlight: '#e0f2fe',
    badgeBg: 'bg-blue-600',
    sunburstColor: 'rgba(224, 247, 255, 0.65)',
    glowShadow: '0 5px 0 #161735, 0 10px 20px rgba(20, 102, 235, 0.36)',
  },
  epic: {
    label: 'Epic',
    frameGradient: 'from-[#f6b0ff] via-[#cb6bff] to-[#8c36e5]',
    cardBodyGradient: 'from-[#f5b3ff] via-[#cc6dff] to-[#8d37e6]',
    innerRimColor: 'rgba(252, 231, 255, 0.85)',
    borderColor: '#240f3d',
    ribbonBg: 'bg-[#6921b8]',
    ribbonText: 'text-white',
    gemColor: '#d946ef',
    gemHighlight: '#fae8ff',
    badgeBg: 'bg-purple-600',
    sunburstColor: 'rgba(253, 232, 255, 0.62)',
    glowShadow: '0 5px 0 #240f3d, 0 10px 20px rgba(140, 54, 229, 0.38)',
  },
  legendary: {
    label: 'Legendary',
    frameGradient: 'from-[#fff6a1] via-[#ffcb33] to-[#f08b08]',
    cardBodyGradient: 'from-[#fff499] via-[#ffcc38] to-[#ef8e0c]',
    innerRimColor: 'rgba(255, 251, 214, 0.95)',
    borderColor: '#3a1b05',
    ribbonBg: 'bg-[#b85a00]',
    ribbonText: 'text-[#fff7cc]',
    gemColor: '#facc15',
    gemHighlight: '#fefce8',
    badgeBg: 'bg-amber-600',
    sunburstColor: 'rgba(255, 252, 210, 0.78)',
    glowShadow: '0 5px 0 #3a1b05, 0 0 18px rgba(251, 191, 36, 0.55), 0 10px 22px rgba(180, 83, 9, 0.42)',
  },
};

export const UNCOMMON_VISUAL_THEME = {
  label: 'Uncommon',
  frameGradient: 'from-[#9cf774] via-[#4de052] to-[#1aa83a]',
  cardBodyGradient: 'from-[#9af674] via-[#50df55] to-[#1da93d]',
  innerRimColor: 'rgba(232, 255, 220, 0.88)',
  borderColor: '#122b18',
  ribbonBg: 'bg-[#147a2e]',
  ribbonText: 'text-white',
  sunburstColor: 'rgba(232, 255, 220, 0.65)',
};

export const CHARACTERS: CharacterDef[] = ROSEBUD_REGULAR_CHARACTERS;

const PRIMARY_CHARACTER_MAP: Record<string, CharacterDef> = Object.fromEntries(
  [...CHARACTERS, ...ROSEBUD_MAIN_HERO_CHARACTERS].map((c) => [c.id, c])
);

// Compatibility aliases keep the existing Story Campaign and boss encounters valid.
// They reuse the nearest matching new sprite without adding duplicate cards to the 54-unit collection.
const LEGACY_CHARACTER_ALIASES: Record<string, string> = {
  nano_medic: 'solbloom_keeper', volt_turret: 'cogshot_hedgeguard', skybow: 'bramble_deadeye',
  moss_golem: 'mosswall_colossus', scrap_imp: 'forkflame', blazeling: 'flickerflint',
  gel_hopper: 'gelgrit', ember_drake: 'sunspit_drake', dread_reaver: 'hollow_reaper',
  pulse_drone: 'deepglow_drifter', stoneguard: 'starshield_squire', obsidian_brute: 'grudgecleaver',
  rail_vanguard: 'cogshot_hedgeguard', frost_wolf: 'rimebell', sunblade: 'solbloom_keeper',
  plague_thrower: 'bubblebrine', thorn_weaver: 'seedling_scout', aegis_bot: 'aegis_anvil',
  valkyr_lancer: 'needlecrest', hex_caller: 'moonmuffin_arcanist', cinder_fiend: 'cinderkip',
  mech_striker: 'tickbeak', sylph_mender: 'coral_oracle', storm_wasp: 'queen_hexara',
  echo_whisper_bat: 'lanternwisp', river_otter_mystic: 'coral_oracle', sandstorm_scorpion: 'needlecrest',
  spikeshell_ranger: 'shellblade_ronin', clockwork_jester: 'jinxle', chrono_pixie: 'lunaloom',
};

export const CHARACTER_MAP: Record<string, CharacterDef> = {
  ...PRIMARY_CHARACTER_MAP,
  ...Object.fromEntries(
    Object.entries(LEGACY_CHARACTER_ALIASES).flatMap(([legacyId, currentId]) => {
      const source = PRIMARY_CHARACTER_MAP[currentId];
      return source ? [[legacyId, { ...source, id: legacyId }]] : [];
    })
  ),
};
export const SYNERGIES: SynergyBonus[] = [
  {
    id: 'kingdoms_banner',
    name: 'Royal Accord',
    description: '2+ Fantasy Kingdoms units grant +14% Max HP and starting shields.',
    requiredFaction: 'kingdoms',
    requiredCount: 2,
    hpBonusPct: 14,
    dmgBonusPct: 4,
    spdBonusPct: 0,
    shieldStart: 30,
  },
  {
    id: 'chaos_fury',
    name: 'Chaos Surge',
    description: '2+ Chaos Army units unleash +16% Attack Damage and +8% Attack Speed.',
    requiredFaction: 'chaos',
    requiredCount: 2,
    hpBonusPct: 0,
    dmgBonusPct: 16,
    spdBonusPct: 8,
    shieldStart: 0,
  },
  {
    id: 'wild_pack',
    name: 'Primal Stampede',
    description: '2+ Monster Realms units grant +12% Max HP and +12% Attack Speed.',
    requiredFaction: 'monsters',
    requiredCount: 2,
    hpBonusPct: 12,
    dmgBonusPct: 6,
    spdBonusPct: 12,
    shieldStart: 0,
  },
  {
    id: 'tech_grid',
    name: 'Arcane Frost Accord',
    description: '2+ Frost & Arcane units generate a 45-point Barrier and +10% Damage.',
    requiredFaction: 'scifi',
    requiredCount: 2,
    hpBonusPct: 4,
    dmgBonusPct: 10,
    spdBonusPct: 6,
    shieldStart: 45,
  },
  {
    id: 'sky_dominion',
    name: 'Sky Dominion',
    description: '2+ Flying units boost army Attack Speed by +16% and Damage by +10%.',
    requiredTag: 'flying',
    requiredCount: 2,
    hpBonusPct: 0,
    dmgBonusPct: 10,
    spdBonusPct: 16,
    shieldStart: 0,
  },
  {
    id: 'iron_wall',
    name: 'Iron Wall',
    description: '2+ Vanguard tanks fortify the whole army with +20% Max HP.',
    requiredTag: 'vanguard',
    requiredCount: 2,
    hpBonusPct: 20,
    dmgBonusPct: 0,
    spdBonusPct: 0,
    shieldStart: 25,
  },
  {
    id: 'ember_pact',
    name: 'Blazing Pact',
    description: '2+ Flame units supercharge all attacks with +18% Damage.',
    requiredTag: 'flame',
    requiredCount: 2,
    hpBonusPct: 5,
    dmgBonusPct: 18,
    spdBonusPct: 0,
    shieldStart: 0,
  },
  {
    id: 'swarm_tide',
    name: 'Relentless Tide',
    description: '2+ Swarm squads surge with +18% Attack Speed and +8% Damage.',
    requiredTag: 'swarm',
    requiredCount: 2,
    hpBonusPct: 6,
    dmgBonusPct: 8,
    spdBonusPct: 18,
    shieldStart: 0,
  },
  {
    id: 'arcane_nexus',
    name: 'Arcane Nexus',
    description: '2+ Arcane or Healer squads grant +12% Damage, +10% HP, and shields.',
    requiredTag: 'arcane',
    requiredCount: 2,
    hpBonusPct: 10,
    dmgBonusPct: 12,
    spdBonusPct: 5,
    shieldStart: 25,
  },
];

export function computeActiveSynergies(_characterIds: string[]): SynergyBonus[] {
  // Faction synergies and hidden squad combination bonuses are disabled across all game modes.
  return [];
}

/**
 * Role-aware combat balance tuning applied uniformly across ALL modes so Tanks anchor the
 * frontline, Healers sustain meaningfully without stalemates, DPS feel dangerous and decisive,
 * and balanced battles naturally resolve in ~30-50 seconds at 1x speed.
 */
export function getRoleCombatTuning(def: CharacterDef): {
  hpScale: number;
  dmgScale: number;
  armorBonus: number;
  cooldownScale: number;
} {
  switch (def.role) {
    // Reduced excess health and slightly stronger attacks shorten drawn-out battles
    // while preserving the relative durability of each role.
    case 'Tank':
      return { hpScale: 1.7, dmgScale: 1.06, armorBonus: 4, cooldownScale: 1.0 };
    case 'Frontline':
      return { hpScale: 1.68, dmgScale: 1.07, armorBonus: 3, cooldownScale: 1.0 };
    case 'Melee':
      return { hpScale: 1.64, dmgScale: 1.08, armorBonus: 2, cooldownScale: 1.0 };
    case 'Swarm':
      return { hpScale: 1.62, dmgScale: 1.08, armorBonus: 1, cooldownScale: 1.0 };
    case 'Flying':
      return { hpScale: 1.64, dmgScale: 1.08, armorBonus: 2, cooldownScale: 1.0 };
    case 'Healer':
      return { hpScale: 1.62, dmgScale: 0.96, armorBonus: 2, cooldownScale: 1.05 };
    case 'Support':
      return { hpScale: 1.64, dmgScale: 1.05, armorBonus: 2, cooldownScale: 1.0 };
    case 'Summoner':
      return { hpScale: 1.62, dmgScale: 1.06, armorBonus: 2, cooldownScale: 1.05 };
    case 'Engineer':
      return { hpScale: 1.66, dmgScale: 1.07, armorBonus: 4, cooldownScale: 1.0 };
    case 'Mage':
      return { hpScale: 1.6, dmgScale: 1.09, armorBonus: 0, cooldownScale: 1.0 };
    case 'Archer':
    case 'Sniper':
    default:
      return { hpScale: 1.58, dmgScale: 1.09, armorBonus: 0, cooldownScale: 1.0 };
  }
}

/**
 * Classifies every unit into a clear 3-line logical formation:
 * - frontline: Tanks, Frontline, Melee, melee Swarms
 * - midline: Mid-range casters, tactical supports, skirmishers, flying strikers
 * - rearline: Archers, Snipers, backline Mages, Healers, Summoners, siege artillery
 */
export function getUnitCombatLine(def: CharacterDef): CombatLine {
  // Ground melee units form the frontline. Non-melee attackers stay in the rear
  // and fire from behind their protective screen; flying units use the midline.
  if (def.lane === 'frontline' || def.role === 'Tank' || def.role === 'Frontline') {
    return 'frontline';
  }
  if (def.isFlying || def.lane === 'flying' || def.role === 'Flying') {
    return 'midline';
  }
  if (def.attackType === 'melee') return 'frontline';
  return 'rearline';
}

export function getCombatLineLabel(line: CombatLine): string {
  if (line === 'frontline') return 'Front Line';
  if (line === 'midline') return 'Mid Line';
  return 'Rear Line';
}

/**
 * Generates meaningful, role-tuned Mastery specializations for each character across Lv.2â€“Lv.5.
 */
export function getUnitMasteriesForCharacter(def: CharacterDef): UnitMasteryDef[] {
  const isFront = getUnitCombatLine(def) === 'frontline';
  const isHealer = def.attackType === 'heal' || def.role === 'Healer';

  return [
    {
      id: `${def.id}_offense`,
      branch: 'offensive',
      unlockLevel: 2,
      name: isHealer ? 'Radiant Surge' : 'Vanguard Edge',
      description: isHealer
        ? '+16% Heal Power.'
        : '+16% Attack Damage.',
      dmgBonusPct: 16,
    },
    {
      id: `${def.id}_defense`,
      branch: 'defensive',
      unlockLevel: 2,
      name: isFront ? 'Bulwark Plating' : 'Warded Stance',
      description: '+20% Max Health & +10 Defense Armor.',
      hpBonusPct: 20,
      armorBonus: 10,
    },
    {
      id: `${def.id}_tactical`,
      branch: 'tactical',
      unlockLevel: 3,
      name: isFront ? 'Formation Discipline' : 'Tactical Tempo',
      description: '+15% Attack Speed & +10% Movement Speed.',
      atkSpdBonusPct: 15,
      moveSpdBonusPct: 10,
    },
    {
      id: `${def.id}_special`,
      branch: 'special',
      unlockLevel: 4,
      name: def.unlockAbilityName,
      description: `${def.unlockAbilityDesc} (-18% Ability Cooldown, +22% Ability Power)`,
      cooldownReductionPct: 18,
      abilityPowerPct: 22,
    },
    {
      id: `${def.id}_ultimate`,
      branch: 'ultimate',
      unlockLevel: 5,
      name: `${def.evolutions[2].title} Supremacy`,
      description: '+22% Max HP, +22% Damage & -12% Ability Cooldown.',
      hpBonusPct: 22,
      dmgBonusPct: 22,
      cooldownReductionPct: 12,
    },
  ];
}

/**
 * Resolves the active unlocked masteries for a unit at a given level.
 * At Lv.2 the player picks between Offensive or Defensive (defaulting by combat role);
 * Lv.3 Tactical, Lv.4 Special Ability, and Lv.5 Ultimate unlock automatically at those milestones.
 */
export function getActiveMasteriesForUnit(
  def: CharacterDef,
  level: number,
  selectedMasteries?: string[]
): UnitMasteryDef[] {
  const clamped = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(level)));
  if (clamped < 2) return [];

  const all = getUnitMasteriesForCharacter(def);
  const chosen = new Set(selectedMasteries ?? []);
  const active: UnitMasteryDef[] = [];

  // Lv.2 branch choice: Defensive default for Tanks/Frontline, Offensive default for DPS/Support
  const defaultLv2Branch =
    def.role === 'Tank' || def.role === 'Frontline' ? 'defensive' : 'offensive';
  const lv2Options = all.filter((m) => m.unlockLevel === 2);
  const pickedLv2 =
    lv2Options.find((m) => chosen.has(m.id)) ??
    lv2Options.find((m) => m.branch === defaultLv2Branch) ??
    lv2Options[0];
  if (pickedLv2) active.push(pickedLv2);

  for (const m of all) {
    if (m.unlockLevel >= 3 && clamped >= m.unlockLevel) {
      active.push(m);
    }
  }
  return active;
}

/**
 * Returns the headline mastery unlocked when reaching `targetLevel`.
 */
export function getMilestoneMasteryForLevel(
  def: CharacterDef,
  targetLevel: number,
  selectedMasteries?: string[]
): UnitMasteryDef | null {
  const clamped = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(targetLevel)));
  if (clamped < 2) return null;
  const all = getUnitMasteriesForCharacter(def);
  if (clamped === 2) {
    const chosen = new Set(selectedMasteries ?? []);
    const defaultBranch =
      def.role === 'Tank' || def.role === 'Frontline' ? 'defensive' : 'offensive';
    return (
      all.find((m) => m.unlockLevel === 2 && chosen.has(m.id)) ??
      all.find((m) => m.unlockLevel === 2 && m.branch === defaultBranch) ??
      all[0]
    );
  }
  return all.find((m) => m.unlockLevel === clamped) ?? null;
}

export function getUnitStatsForEvo(
  def: CharacterDef,
  evoLevel: number,
  selectedMasteries?: string[],
  statUpgrades?: { health: number; attack: number; defence: number },
  permanentCardLevel = 1
) {
  const clamped = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(evoLevel)));
  const tier = def.evolutions[clamped - 1];
  const tuning = getRoleCombatTuning(def);
  const evoArmorBonus = def.baseArmor >= 12 ? (clamped - 1) * 4 : (clamped - 1) * 2;

  // Battle evolution controls the temporary form and evolution stats; permanent card level
  // controls which saved mastery bonuses are active in every battle.
  const activeMasteries = getActiveMasteriesForUnit(def, permanentCardLevel, selectedMasteries);
  let masteryHpPct = 0;
  let masteryDmgPct = 0;
  let masteryArmor = 0;
  let masteryAtkSpdPct = 0;
  let masteryMoveSpdPct = 0;
  let masteryCdrPct = 0;

  for (const m of activeMasteries) {
    masteryHpPct += m.hpBonusPct ?? 0;
    masteryDmgPct += m.dmgBonusPct ?? 0;
    masteryArmor += m.armorBonus ?? 0;
    masteryAtkSpdPct += m.atkSpdBonusPct ?? 0;
    masteryMoveSpdPct += m.moveSpdBonusPct ?? 0;
    masteryCdrPct += m.cooldownReductionPct ?? 0;
  }

  const cdrMult = Math.max(0.55, 1 - masteryCdrPct / 100);
  return {
    hp: Math.round(def.baseHp * tuning.hpScale * tier.hpMult * (1 + masteryHpPct / 100) * (1 + Math.max(0, statUpgrades?.health ?? 0) * 0.02)),
    damage: Math.max(
      6,
      Math.round(def.baseDamage * tuning.dmgScale * tier.dmgMult * (1 + masteryDmgPct / 100) * (1 + Math.max(0, statUpgrades?.attack ?? 0) * 0.02))
    ),
    armor: def.baseArmor + tuning.armorBonus + evoArmorBonus + masteryArmor + Math.max(0, statUpgrades?.defence ?? 0),
    attackSpeed: Number((def.attackSpeed * (1 + masteryAtkSpdPct / 100)).toFixed(2)),
    moveSpeed: Math.round(def.moveSpeed * (1 + masteryMoveSpdPct / 100)),
    abilityCooldown: Number((def.abilityCooldown * tuning.cooldownScale * cdrMult).toFixed(2)),
    scale: tier.scaleMult,
    title: tier.title,
    activeMasteries,
  };
}
