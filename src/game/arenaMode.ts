import { addDraftedCharacter, createEmptyArmy } from './matchManager';
import { CHARACTERS, CHARACTER_MAP } from './roster';
import { BOSS_ENTITIES, BOSS_MODIFIERS } from './storyCampaign';
import {
  ArenaModeId,
  ArenaMutatorId,
  ArmyState,
  BossBattleModifier,
  BossEntityConfig,
  MAX_EVOLUTION_LEVEL,
  StoryRegionId,
} from './types';

export interface ArenaModeMeta {
  id: ArenaModeId;
  title: string;
  tagline: string;
  badge: string;
  description: string;
  maxWaves: number | null; // null = endless
  accentGradient: string;
  borderHex: string;
  allowCustomMutators: boolean;
  rewardTag?: string;
}

export interface ArenaMutatorDef {
  id: ArenaMutatorId;
  name: string;
  shortTag: string;
  description: string;
  rewardBonusPct: number;
  category: 'challenge' | 'tactical';
  accentClass: string;
}

export interface ArenaWaveConfig {
  waveNumber: number;
  totalWaves: number | null;
  title: string;
  subtitle: string;
  isElite: boolean;
  isBossWave: boolean;
  aiArmy: ArmyState;
  bossEntity?: BossEntityConfig;
  bossModifier?: BossBattleModifier;
  rewardGold: number;
  rewardGems: number;
  rewardXp: number;
  scoreValue: number;
  previewRosterIds: string[];
  tacticalHint: string;
  siegeRouteCount?: number;
}

export interface ArenaMilestoneDef {
  wave: number;
  label: string;
  bonusGold: number;
  bonusGems: number;
}

export const ARENA_WAVE_MILESTONES: ArenaMilestoneDef[] = [
  { wave: 5, label: 'First Boss Slain', bonusGold: 320, bonusGems: 25 },
  { wave: 10, label: 'Arena Veteran', bonusGold: 620, bonusGems: 48 },
  { wave: 15, label: 'Shattered Champion', bonusGold: 980, bonusGems: 75 },
  { wave: 20, label: 'Legend of the Pit', bonusGold: 1450, bonusGems: 115 },
  { wave: 25, label: 'Immortal Sovereign', bonusGold: 2200, bonusGems: 180 },
];

export const ARENA_MODES: ArenaModeMeta[] = [
  {
    id: 'endless_survival',
    title: 'Endless Wave Survival',
    tagline: 'Continuous Combat · Reward Every 15 Seconds',
    badge: 'FEATURED MODE',
    description:
      'Fight continuously against an endless invasion. Every 15 seconds, choose a reward while combat keeps running. Rewards add to your surviving army; fallen units stay dead and are never resurrected by a reward.',
    maxWaves: null,
    accentGradient: 'from-amber-400 via-orange-500 to-rose-600',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'boss_rush',
    title: 'Boss Rush',
    tagline: '8 Multi-Phase Realm Bosses',
    badge: '8 BOSSES',
    description:
      'Go head-to-head against all 8 iconic Realm Bosses back-to-back—from Lord Aurelius to Xylaroth—with tactical camp upgrades and healing between titans.',
    maxWaves: 8,
    accentGradient: 'from-rose-500 via-red-600 to-purple-700',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'elite_gauntlet',
    title: 'Elite Gauntlet',
    tagline: 'Counter Revealed Enemy Armies · Endless Gauntlet',
    badge: 'ENDLESS TRIALS',
    description:
      'Face a rotating series of tactical elite armies. Each enemy formation is revealed after the previous victory, giving you time to inspect its units and prepare a counter.',
    maxWaves: null,
    accentGradient: 'from-violet-500 via-indigo-600 to-blue-700',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'daily_challenge',
    title: 'Daily Challenge',
    tagline: 'Fresh Seeded 4-Wave Trial Every Day',
    badge: 'DAILY BONUS',
    description:
      'Every calendar day locks in a unique 4-wave encounter capped by a Daily Boss and signature Mutator. Complete it for a huge once-per-day bonus payout!',
    maxWaves: 4,
    accentGradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'mutator_clash',
    title: 'Mutator Clash',
    tagline: 'Stack Modifiers · Multiply Loot',
    badge: 'CUSTOM RULES',
    description:
      'Activate bold battlefield mutators—Faster Enemies, Reduced Healing, Titan Bosses, Compact Squads—and stack up to 2.25× Gold, Gems & Score!',
    maxWaves: null,
    accentGradient: 'from-fuchsia-500 via-purple-600 to-indigo-700',
    borderHex: '#181026',
    allowCustomMutators: true,
  },
  {
    id: 'horde_mode',
    title: 'Horde Mode: Castle Siege',
    tagline: 'Defend the Keep · Repair & Upgrade',
    badge: 'CASTLE DEFENCE',
    description: 'Hold the castle against endless enemy assaults. Defensive towers cover changing attack routes; earn gold from kills to repair the keep and rebuild or upgrade its defences.',
    rewardTag: 'Siege Supplies · Gold from Kills',
    maxWaves: null,
    accentGradient: 'from-orange-500 via-red-600 to-rose-800',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'king_of_hill',
    title: 'King of the Hill',
    tagline: 'One Character · 5 / 10 / 15 / 20 / Vs All',
    badge: 'FORTRESS BREAKER',
    description: 'Choose one character and fight one opposing character group at a time, using both characters’ normal base quantities. Choose 5, 10, 15, 20 rounds or Vs All. Your character stays selected, fully heals after each win, and there are no reward cards or artificial difficulty scaling.',
    maxWaves: 5,
    accentGradient: 'from-amber-400 via-yellow-600 to-orange-700',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'relic_hunt',
    title: 'Relic Hunt',
    tagline: 'Elite Guardians · Treasure Rewards',
    badge: 'TREASURE RUN',
    description: 'Defeat elite guardian squads protecting ancient relics. Later guardians are tougher, but each victory brings extra Gems.',
    rewardTag: 'Relic Spoils · Extra Gems',
    maxWaves: 8,
    accentGradient: 'from-cyan-400 via-blue-600 to-indigo-800',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'rift_defence',
    title: 'Rift Defence',
    tagline: 'Realm Breaches · Mixed Enemy Waves',
    badge: 'REALM INVASION',
    description: 'Hold against mixed armies spilling from unstable Realm Rifts. Every wave combines different enemy factions and escalates the invasion.',
    rewardTag: 'Rift Spoils · Gold, Gems & XP',
    maxWaves: 10,
    accentGradient: 'from-fuchsia-500 via-violet-700 to-slate-900',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
  {
    id: 'mirror_match',
    title: 'Mirror Match',
    tagline: 'Fight Your Own Team · 6 Rival Trials',
    badge: 'YOUR RIVAL',
    description: 'Face an enemy copy of your chosen four-character roster. Each rematch evolves the rival army and strengthens its battlefield bonuses.',
    rewardTag: 'Rival’s Insight · Bonus XP & Score',
    maxWaves: 6,
    accentGradient: 'from-emerald-400 via-teal-600 to-green-900',
    borderHex: '#181026',
    allowCustomMutators: false,
  },
];

export const ARENA_MODE_MAP: Record<ArenaModeId, ArenaModeMeta> = Object.fromEntries(
  ARENA_MODES.map((m) => [m.id, m])
) as Record<ArenaModeId, ArenaModeMeta>;

export const ARENA_MUTATORS: ArenaMutatorDef[] = [
  {
    id: 'enemy_haste',
    name: 'Relentless Tempo',
    shortTag: '+18% Enemy Speed',
    description: 'Enemy armies attack 18% faster and advance 15% quicker across the field.',
    rewardBonusPct: 25,
    category: 'challenge',
    accentClass: 'from-rose-500 to-red-600',
  },
  {
    id: 'reduced_healing',
    name: 'Blighted Mists',
    shortTag: '-40% Healing',
    description: 'All in-combat healing across the battlefield is reduced by 40%. Shields & armor shine!',
    rewardBonusPct: 25,
    category: 'challenge',
    accentClass: 'from-teal-500 to-emerald-700',
  },
  {
    id: 'titan_bosses',
    name: 'Titan Overlords',
    shortTag: '+30% Boss HP/DMG',
    description: 'Boss enemies arrive with +30% extra health and +15% heavier strikes.',
    rewardBonusPct: 30,
    category: 'challenge',
    accentClass: 'from-amber-500 to-orange-600',
  },
  {
    id: 'compact_squad',
    name: 'Tactician Cap',
    shortTag: 'Max 4 Active Squads',
    description: 'Caps your active battlefield roster at 4 squads—forcing surgical evolutions over swarm width.',
    rewardBonusPct: 25,
    category: 'challenge',
    accentClass: 'from-indigo-500 to-blue-700',
  },
  {
    id: 'vanguard_might',
    name: 'Iron Vanguard',
    shortTag: '+25% Tank/Frontline HP',
    description: 'Both sides’ Tanks and Frontline bruisers gain +25% bonus max HP for brutal melee clashes.',
    rewardBonusPct: 10,
    category: 'tactical',
    accentClass: 'from-sky-500 to-cyan-600',
  },
  {
    id: 'arcane_surge',
    name: 'Arcane Overclock',
    shortTag: '25% Faster Abilities',
    description: 'Every unit on both sides charges special abilities 25% faster for explosive spell duels.',
    rewardBonusPct: 10,
    category: 'tactical',
    accentClass: 'from-purple-500 to-fuchsia-600',
  },
];

export const ARENA_MUTATOR_MAP: Record<ArenaMutatorId, ArenaMutatorDef> = Object.fromEntries(
  ARENA_MUTATORS.map((m) => [m.id, m])
) as Record<ArenaMutatorId, ArenaMutatorDef>;

export function computeMutatorRewardMultiplier(mutators: ArenaMutatorId[]): number {
  const unique = Array.from(new Set(mutators));
  const bonusPct = unique.reduce((sum, id) => sum + (ARENA_MUTATOR_MAP[id]?.rewardBonusPct ?? 0), 0);
  return Number((1 + bonusPct / 100).toFixed(2));
}

/** Deterministic YYYY-MM-DD key for Daily Challenge */
export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Deterministic PRNG (Mulberry32) from string seed */
function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REALM_BOSS_CYCLE: Array<{
  bossKey: keyof typeof BOSS_ENTITIES;
  regionId: StoryRegionId;
  guards: string[];
  hint: string;
}> = [
  {
    bossKey: 'aurelius',
    regionId: 'kingdoms_realm',
    guards: ['stoneguard', 'skybow', 'sylph_mender'],
    hint: 'Break Aurelius’s Golden Bastion shields and prepare for his Phase 2 Stoneguard call!',
  },
  {
    bossKey: 'brambleheart',
    regionId: 'forest_realm',
    guards: ['moss_golem', 'thorn_weaver', 'gel_hopper'],
    hint: 'Brambleheart regenerates in Phase 3—bring focused DPS and sturdy frontline tanks.',
  },
  {
    bossKey: 'vexra',
    regionId: 'swamp_realm',
    guards: ['plague_thrower', 'hex_caller', 'scrap_imp'],
    hint: 'Matriarch Vexra blankets clusters in poison—healers and shields keep your backline alive!',
  },
  {
    bossKey: 'solarius',
    regionId: 'desert_realm',
    guards: ['sunblade', 'skybow', 'blazeling'],
    hint: 'Solarius cleaves frontlines and summons marksmen at 65% HP.',
  },
  {
    bossKey: 'malakor',
    regionId: 'volcano_realm',
    guards: ['obsidian_brute', 'cinder_fiend', 'dread_reaver'],
    hint: 'Watch for Malakor’s telegraphed Hellfire Meteors and relentless Phase 3 tempo!',
  },
  {
    bossKey: 'cryovex',
    regionId: 'frozen_realm',
    guards: ['frost_wolf', 'valkyr_lancer', 'sylph_mender'],
    hint: 'Cryovex chills frontlines with Glacial Breath cones and summons Frost Wolves.',
  },
  {
    bossKey: 'vex9',
    regionId: 'arcane_realm',
    guards: ['aegis_bot', 'rail_vanguard', 'nano_medic'],
    hint: 'Arch-Core VEX-9 deploys Pulse Drones and locks onto clustered squads with orbital fire.',
  },
  {
    bossKey: 'xylaroth',
    regionId: 'citadel_realm',
    guards: ['cinder_fiend', 'ember_drake', 'mech_striker'],
    hint: 'Xylaroth blinks across the arena at 65% and 30% HP—expect flanking Void Rifts!',
  },
];

const ELITE_GAUNTLET_TRIALS: Array<{
  title: string;
  subtitle: string;
  roster: string[];
  evo: number;
  countMult: number;
  hpBonus: number;
  dmgBonus: number;
  shield: number;
  hint: string;
}> = [
  {
    title: 'Phalanx Bastion',
    subtitle: 'Impenetrable Shield Wall & Cleric Core',
    roster: ['stoneguard', 'sunblade', 'skybow', 'sylph_mender'],
    evo: 2,
    countMult: 0.95,
    hpBonus: 12,
    dmgBonus: 5,
    shield: 60,
    hint: 'Heavy armored vanguard backed by steady healing—sustained AoE and armor shred excel.',
  },
  {
    title: 'Shadow Ambush',
    subtitle: 'High-Crit Assassins & Rapid Flankers',
    roster: ['dread_reaver', 'frost_wolf', 'valkyr_lancer', 'scrap_imp'],
    evo: 2,
    countMult: 1.0,
    hpBonus: 10,
    dmgBonus: 14,
    shield: 35,
    hint: 'Fast divers will pressure your backline—protect archers and healers with tough Tanks.',
  },
  {
    title: 'Glacial Artillery',
    subtitle: 'Frost Control & Long-Range Snipers',
    roster: ['aegis_bot', 'rail_vanguard', 'skybow', 'nano_medic'],
    evo: 2,
    countMult: 1.05,
    hpBonus: 16,
    dmgBonus: 16,
    shield: 70,
    hint: 'Long-range volleys punish slow marches—dive units or opening shields swing the duel.',
  },
  {
    title: 'Primal Stampede',
    subtitle: 'Regenerating Golems & Canopy Swarms',
    roster: ['moss_golem', 'obsidian_brute', 'thorn_weaver', 'storm_wasp'],
    evo: 3,
    countMult: 1.0,
    hpBonus: 20,
    dmgBonus: 16,
    shield: 55,
    hint: 'Massive health pools plus aerial harassment—upgrade your primary damage carries.',
  },
  {
    title: 'Arcane Syndicate',
    subtitle: 'Chain Lightning, Turrets & Summoners',
    roster: ['volt_turret', 'mech_striker', 'hex_caller', 'pulse_drone'],
    evo: 3,
    countMult: 1.05,
    hpBonus: 24,
    dmgBonus: 22,
    shield: 85,
    hint: 'Explosive ability combos and airborne drones—spread threat and prioritize high-level units.',
  },
  {
    title: 'Shattered Vanguard',
    subtitle: 'Apex Champions of All Eight Realms',
    roster: ['stoneguard', 'cinder_fiend', 'ember_drake', 'nano_medic'],
    evo: 3,
    countMult: 1.15,
    hpBonus: 32,
    dmgBonus: 26,
    shield: 110,
    hint: 'The ultimate 4-squad Elite formation test—every unit enters at Level 3 with abilities unlocked!',
  },
];

const WAVE_ARCHETYPES: Array<{ name: string; roster: string[]; hint: string }> = [
  {
    name: 'Kingdom Vanguard',
    roster: ['stoneguard', 'skybow', 'sylph_mender', 'blazeling'],
    hint: 'Balanced frontline shields with archer & healer support.',
  },
  {
    name: 'Wildwood Pack',
    roster: ['moss_golem', 'frost_wolf', 'thorn_weaver', 'gel_hopper'],
    hint: 'High-HP beasts and leaping slimes pressuring frontline tanks.',
  },
  {
    name: 'Blight Raiders',
    roster: ['obsidian_brute', 'plague_thrower', 'scrap_imp', 'hex_caller'],
    hint: 'Poison clouds and swarming imps wear down unprotected clusters.',
  },
  {
    name: 'Skyguard Squadron',
    roster: ['sunblade', 'valkyr_lancer', 'storm_wasp', 'skybow'],
    hint: 'Flying strikers dive past frontlines—keep ranged coverage sharp.',
  },
  {
    name: 'Arcane Foundry',
    roster: ['aegis_bot', 'volt_turret', 'rail_vanguard', 'nano_medic'],
    hint: 'Shielded constructs backed by repair drones and sniper rails.',
  },
  {
    name: 'Infernal Legion',
    roster: ['obsidian_brute', 'dread_reaver', 'cinder_fiend', 'ember_drake'],
    hint: 'Heavy burst cleave and fiery AoE barrages.',
  },
];

/** Builds a scaled BossEntityConfig for Arena waves (keeps Arena bosses thrilling across loops) */
function buildScaledArenaBoss(
  base: BossEntityConfig,
  waveNumber: number,
  loopIndex: number
): BossEntityConfig {
  const loopHpBoost = 1 + loopIndex * 0.24 + Math.max(0, waveNumber - 5) * 0.03;
  const loopDmgBoost = 1 + loopIndex * 0.14 + Math.max(0, waveNumber - 5) * 0.018;
  return {
    ...base,
    hpMult: Number((base.hpMult * loopHpBoost).toFixed(2)),
    dmgMult: Number((base.dmgMult * loopDmgBoost).toFixed(2)),
    abilityIntervalSec: Math.max(4.4, Number((base.abilityIntervalSec - loopIndex * 0.25).toFixed(2))),
  };
}

/** Builds an Arena enemy ArmyState from a roster and wave scaling parameters */
function buildArenaEnemyArmy(
  name: string,
  rosterIds: string[],
  opts: {
    baseEvo: number;
    promoteCount: number;
    sizeScale: number;
    hpBonusPct: number;
    dmgBonusPct: number;
    startShield: number;
    unlockAbilities: boolean;
  }
): ArmyState {
  let army = createEmptyArmy('ai', name, rosterIds);
  for (const id of rosterIds) {
    if (CHARACTER_MAP[id]) {
      army = addDraftedCharacter(army, id);
    }
  }

  let promotionsLeft = opts.promoteCount;
  const squads = army.squads.map((sq, idx) => {
    const baseCount = sq.unitLevels.length;
    const count = Math.max(1, Math.min(10, Math.round(baseCount * opts.sizeScale)));
    const levels: number[] = [];
    for (let i = 0; i < count; i++) {
      let lv = opts.baseEvo;
      if (promotionsLeft > 0 && lv < MAX_EVOLUTION_LEVEL && (i === 0 || idx === 0)) {
        lv = Math.min(MAX_EVOLUTION_LEVEL, lv + 1);
        promotionsLeft -= 1;
      }
      levels.push(Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, lv)));
    }
    const maxLv = Math.max(1, ...levels);
    return {
      ...sq,
      unitLevels: levels,
      abilityUnlocked: opts.unlockAbilities || maxLv >= 2,
      abilityRank: Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, maxLv)),
    };
  });

  return {
    ...army,
    activeSynergyIds: [],
    globalHpBonusPct: opts.hpBonusPct,
    globalDmgBonusPct: opts.dmgBonusPct,
    startShieldBonus: opts.startShield,
    squads,
  };
}

/** Deterministic daily challenge descriptor (for UI preview & run setup) */
export function getDailyChallengeInfo(dateKey: string = getTodayDateKey()): {
  dateKey: string;
  title: string;
  mutators: ArenaMutatorId[];
  bossName: string;
  bossCharacterId: string;
  bonusGold: number;
  bonusGems: number;
} {
  const rng = createSeededRng(`arkana_daily_${dateKey}`);
  const bossIdx = Math.floor(rng() * REALM_BOSS_CYCLE.length);
  const bossEntry = REALM_BOSS_CYCLE[bossIdx];
  const bossDef = BOSS_ENTITIES[bossEntry.bossKey];

  const challengeMutators = ARENA_MUTATORS.filter((m) => m.category === 'challenge');
  const tacticalMutators = ARENA_MUTATORS.filter((m) => m.category === 'tactical');
  const m1 = challengeMutators[Math.floor(rng() * challengeMutators.length)];
  const m2 = tacticalMutators[Math.floor(rng() * tacticalMutators.length)];

  return {
    dateKey,
    title: `${bossDef.name}’s Daily Trial`,
    mutators: [m1.id, m2.id],
    bossName: bossDef.name,
    bossCharacterId: bossDef.characterId,
    bonusGold: 650,
    bonusGems: 55,
  };
}

/**
 * Generates Arena waves for the original five modes plus five specialist challenges.
 * - Endless Wave Survival / Mutator Clash: Escalates smoothly forever with BOSS WAVES every 5 waves (5, 10, 15, ...).
 * - Boss Rush: All 8 Realm Bosses in progressive order (Waves 1–8).
 * - Elite Gauntlet: six curated tactical formations cycling endlessly with escalating strength.
 * - Daily Challenge: Deterministic 4-wave trial capped by today's Boss on Wave 4.
 * - Horde, King of the Hill, Relic Hunt, Rift Defence and Mirror Match each use dedicated enemy lineups and reward curves.
 */
export function generateArenaWave(
  mode: ArenaModeId,
  waveNumber: number,
  mutators: ArenaMutatorId[] = [],
  dateKey?: string,
  playerRosterIds: string[] = [],
  kingOfHillRounds: number | 'all' = 5
): ArenaWaveConfig {
  const rewardMult = computeMutatorRewardMultiplier(mutators);

  // 1. BOSS RUSH (8 Realm Bosses back-to-back)
  if (mode === 'boss_rush') {
    const idx = Math.max(0, Math.min(REALM_BOSS_CYCLE.length - 1, waveNumber - 1));
    const entry = REALM_BOSS_CYCLE[idx];
    const baseBoss = BOSS_ENTITIES[entry.bossKey];
    const scaledBoss = buildScaledArenaBoss(baseBoss, waveNumber + 2, Math.floor(idx / 4));
    const aiArmy = buildArenaEnemyArmy(baseBoss.name, entry.guards, {
      baseEvo: waveNumber <= 2 ? 1 : waveNumber <= 5 ? 2 : 3,
      promoteCount: waveNumber,
      sizeScale: 0.65 + idx * 0.05,
      hpBonusPct: Math.round(-6 + idx * 6),
      dmgBonusPct: Math.round(-4 + idx * 5),
      startShield: 20 + idx * 12,
      unlockAbilities: waveNumber >= 2,
    });

    return {
      waveNumber,
      totalWaves: REALM_BOSS_CYCLE.length,
      title: `BOSS ${waveNumber}/${REALM_BOSS_CYCLE.length}: ${baseBoss.name}`,
      subtitle: baseBoss.title,
      isElite: true,
      isBossWave: true,
      aiArmy,
      bossEntity: scaledBoss,
      bossModifier: BOSS_MODIFIERS[entry.regionId],
      rewardGold: Math.round((220 + waveNumber * 65) * rewardMult),
      rewardGems: Math.round((14 + waveNumber * 4) * rewardMult),
      rewardXp: Math.round((140 + waveNumber * 35) * rewardMult),
      scoreValue: Math.round((650 + waveNumber * 180) * rewardMult),
      previewRosterIds: [baseBoss.characterId, ...entry.guards],
      tacticalHint: entry.hint,
    };
  }

  // 2. ELITE GAUNTLET — endless rotating tactical formations.
  if (mode === 'elite_gauntlet') {
    const idx = (waveNumber - 1) % ELITE_GAUNTLET_TRIALS.length;
    const cycle = Math.floor((waveNumber - 1) / ELITE_GAUNTLET_TRIALS.length);
    const trial = ELITE_GAUNTLET_TRIALS[idx];
    const nextTrial = ELITE_GAUNTLET_TRIALS[(idx + 1) % ELITE_GAUNTLET_TRIALS.length];
    const tacticalMixCount = Math.min(nextTrial.roster.length, cycle);
    const mixedRoster = [
      ...trial.roster,
      ...nextTrial.roster.filter((id) => !trial.roster.includes(id)).slice(0, tacticalMixCount),
    ];
    const aiArmy = buildArenaEnemyArmy(trial.title, mixedRoster, {
      baseEvo: Math.min(MAX_EVOLUTION_LEVEL, trial.evo + Math.floor(cycle / 2)),
      promoteCount: idx + 1 + cycle * 2,
      sizeScale: Math.min(1.75, trial.countMult + cycle * 0.12),
      hpBonusPct: Math.min(100, trial.hpBonus + cycle * 12),
      dmgBonusPct: Math.min(85, trial.dmgBonus + cycle * 9),
      startShield: Math.min(220, trial.shield + cycle * 22),
      unlockAbilities: true,
    });

    return {
      waveNumber,
      totalWaves: null,
      title: `TRIAL ${waveNumber}: ${trial.title}`,
      subtitle: cycle > 0 ? `${trial.subtitle} · Gauntlet Cycle ${cycle + 1}` : trial.subtitle,
      isElite: true,
      isBossWave: false,
      aiArmy,
      rewardGold: Math.round((190 + waveNumber * 55) * rewardMult),
      rewardGems: Math.round((12 + waveNumber * 3) * rewardMult),
      rewardXp: Math.round((125 + waveNumber * 30) * rewardMult),
      scoreValue: Math.round((500 + waveNumber * 140) * rewardMult),
      previewRosterIds: mixedRoster,
      tacticalHint: cycle > 0
        ? `${trial.hint} This cycle also combines ${tacticalMixCount} extra unit type${tacticalMixCount === 1 ? '' : 's'} from the next elite formation.`
        : trial.hint,
    };
  }

  // 3. DAILY CHALLENGE (Deterministic 4-Wave Trial capped by Today's Boss)
  if (mode === 'daily_challenge') {
    const dayKey = dateKey ?? getTodayDateKey();
    const rng = createSeededRng(`arkana_daily_${dayKey}_w${waveNumber}`);
    const info = getDailyChallengeInfo(dayKey);

    if (waveNumber >= 4) {
      const bossEntry =
        REALM_BOSS_CYCLE.find((e) => BOSS_ENTITIES[e.bossKey].name === info.bossName) ??
        REALM_BOSS_CYCLE[0];
      const baseBoss = BOSS_ENTITIES[bossEntry.bossKey];
      const scaledBoss = buildScaledArenaBoss(baseBoss, 6, 0);
      const aiArmy = buildArenaEnemyArmy(baseBoss.name, bossEntry.guards, {
        baseEvo: 2,
        promoteCount: 3,
        sizeScale: 0.78,
        hpBonusPct: 10,
        dmgBonusPct: 10,
        startShield: 45,
        unlockAbilities: true,
      });

      return {
        waveNumber: 4,
        totalWaves: 4,
        title: `DAILY BOSS: ${baseBoss.name}`,
        subtitle: `Daily Trial Finale · ${dayKey}`,
        isElite: true,
        isBossWave: true,
        aiArmy,
        bossEntity: scaledBoss,
        bossModifier: BOSS_MODIFIERS[bossEntry.regionId],
        rewardGold: Math.round(360 * rewardMult),
        rewardGems: Math.round(28 * rewardMult),
        rewardXp: Math.round(240 * rewardMult),
        scoreValue: Math.round(1200 * rewardMult),
        previewRosterIds: [baseBoss.characterId, ...bossEntry.guards],
        tacticalHint: bossEntry.hint,
      };
    }

    const arch = WAVE_ARCHETYPES[Math.floor(rng() * WAVE_ARCHETYPES.length)];
    const isElite = waveNumber === 3;
    const aiArmy = buildArenaEnemyArmy(arch.name, arch.roster, {
      baseEvo: waveNumber === 1 ? 1 : 2,
      promoteCount: waveNumber,
      sizeScale: 0.8 + waveNumber * 0.1,
      hpBonusPct: -4 + waveNumber * 7,
      dmgBonusPct: -4 + waveNumber * 6,
      startShield: waveNumber * 18,
      unlockAbilities: waveNumber >= 2,
    });

    return {
      waveNumber,
      totalWaves: 4,
      title: `Daily Wave ${waveNumber}/4 · ${arch.name}`,
      subtitle: isElite ? 'Elite Daily Vanguard' : `Seeded Encounter · ${dayKey}`,
      isElite,
      isBossWave: false,
      aiArmy,
      rewardGold: Math.round((130 + waveNumber * 45) * rewardMult),
      rewardGems: Math.round((8 + waveNumber * 3) * rewardMult),
      rewardXp: Math.round((90 + waveNumber * 28) * rewardMult),
      scoreValue: Math.round((320 + waveNumber * 120) * rewardMult),
      previewRosterIds: arch.roster,
      tacticalHint: arch.hint,
    };
  }

  // 4. HORDE MODE — dense swarms with a Realm Boss every fifth wave.
  if (mode === 'horde_mode') {
    // Stable seeded variation gives each wave a fresh 1–3 route layout without preview/run mismatches.
    const siegeRouteCount = 1 + Math.floor(createSeededRng(`castle-siege-route-${waveNumber}`)() * 3);
    const isBossWave = waveNumber % 5 === 0;
    const loopIndex = Math.floor((waveNumber - 1) / 5);
    if (isBossWave) {
      const bossSlot = (Math.floor(waveNumber / 5) - 1) % REALM_BOSS_CYCLE.length;
      const entry = REALM_BOSS_CYCLE[bossSlot];
      const baseBoss = BOSS_ENTITIES[entry.bossKey];
      const aiArmy = buildArenaEnemyArmy(baseBoss.name, entry.guards, {
        baseEvo: Math.min(MAX_EVOLUTION_LEVEL, 1 + Math.floor(waveNumber / 8)),
        promoteCount: Math.min(10, Math.floor(waveNumber / 2)),
        sizeScale: Math.min(1.65, 0.9 + loopIndex * 0.12),
        hpBonusPct: Math.min(95, loopIndex * 13),
        dmgBonusPct: Math.min(80, loopIndex * 10),
        startShield: Math.min(190, 35 + loopIndex * 25),
        unlockAbilities: true,
      });
      return {
        waveNumber, totalWaves: null,
        siegeRouteCount: siegeRouteCount,
        title: `HORDE BOSS · ${baseBoss.name}`,
        subtitle: 'Major boss wave · The horde intensifies',
        isElite: true, isBossWave: true, aiArmy,
        bossEntity: buildScaledArenaBoss(baseBoss, waveNumber + 2, loopIndex),
        bossModifier: BOSS_MODIFIERS[entry.regionId],
        rewardGold: Math.round((300 + waveNumber * 48) * rewardMult),
        rewardGems: Math.round((20 + waveNumber * 2) * rewardMult),
        rewardXp: Math.round((190 + waveNumber * 25) * rewardMult),
        scoreValue: Math.round((850 + waveNumber * 145) * rewardMult),
        previewRosterIds: [baseBoss.characterId, ...entry.guards],
        tacticalHint: entry.hint,
      };
    }
    const arch = WAVE_ARCHETYPES[(waveNumber - 1) % WAVE_ARCHETYPES.length];
    const aiArmy = buildArenaEnemyArmy(`Horde · ${arch.name}`, arch.roster, {
      baseEvo: Math.min(MAX_EVOLUTION_LEVEL, 1 + Math.floor(waveNumber / 8)),
      promoteCount: Math.floor(waveNumber * 0.8),
      sizeScale: Math.min(1.85, 0.92 + waveNumber * 0.065),
      hpBonusPct: Math.min(90, Math.max(-8, waveNumber * 5)),
      dmgBonusPct: Math.min(75, Math.max(-6, waveNumber * 4)),
      startShield: Math.min(150, Math.max(0, (waveNumber - 2) * 9)),
      unlockAbilities: waveNumber >= 3,
    });
    return {
      waveNumber, totalWaves: null,
      siegeRouteCount: siegeRouteCount,
      title: `CASTLE SIEGE · WAVE ${waveNumber} · ${arch.name}`,
      subtitle: 'Enemy levels and pressure rise endlessly · Major boss every 5 waves',
      isElite: waveNumber % 3 === 0, isBossWave: false, aiArmy,
      rewardGold: Math.round((125 + waveNumber * 34) * rewardMult),
      rewardGems: Math.round((7 + waveNumber * 1.5) * rewardMult),
      rewardXp: Math.round((95 + waveNumber * 22) * rewardMult),
      scoreValue: Math.round((330 + waveNumber * 92) * rewardMult),
      previewRosterIds: arch.roster,
      tacticalHint: `Defend the castle against the ${arch.name} assault. Towers cover ${siegeRouteCount} attack route${siegeRouteCount === 1 ? '' : 's'}.`,
    };
  }

  // 5. MIRROR MATCH — fight an upgraded copy of the commander's selected roster.
  if (mode === 'mirror_match') {
    const mirrorRoster = playerRosterIds.filter((id, index, all) => CHARACTER_MAP[id] && all.indexOf(id) === index).slice(0, 4);
    const fallbackRoster = WAVE_ARCHETYPES[(waveNumber - 1) % WAVE_ARCHETYPES.length].roster;
    const roster = mirrorRoster.length > 0 ? mirrorRoster : fallbackRoster;
    const aiArmy = buildArenaEnemyArmy('Mirror Rival', roster, {
      baseEvo: Math.min(5, 1 + Math.floor(waveNumber / 2)),
      promoteCount: waveNumber * 2,
      sizeScale: 0.9 + waveNumber * 0.045,
      hpBonusPct: 5 + waveNumber * 7,
      dmgBonusPct: 5 + waveNumber * 6,
      startShield: 20 + waveNumber * 16,
      unlockAbilities: true,
    });
    return {
      waveNumber, totalWaves: 6,
      title: `MIRROR MATCH ${waveNumber}/6`,
      subtitle: 'Your own chosen team returns as the rival army',
      isElite: true, isBossWave: false, aiArmy,
      rewardGold: Math.round((210 + waveNumber * 52) * rewardMult),
      rewardGems: Math.round((16 + waveNumber * 4) * rewardMult),
      rewardXp: Math.round((175 + waveNumber * 34) * rewardMult),
      scoreValue: Math.round((620 + waveNumber * 170) * rewardMult),
      previewRosterIds: roster,
      tacticalHint: 'Your rival uses the same character lineup you selected. Adapt your formation and upgrades to beat your own strategy.',
    };
  }

  // 6. KING OF THE HILL — one selected champion against one opponent at a time.
  if (mode === 'king_of_hill') {
    const selectedId = playerRosterIds.find((id) => CHARACTER_MAP[id]) ?? 'stoneguard';
    const opponents = CHARACTERS.filter((character) => character.id !== selectedId);
    const totalOpponents = kingOfHillRounds === 'all' ? opponents.length : Math.max(1, kingOfHillRounds);
    const opponent = opponents[(waveNumber - 1) % Math.max(1, opponents.length)] ?? CHARACTERS[0];
    const aiArmy = buildArenaEnemyArmy(`${opponent.name} Challenger`, [opponent.id], {
      baseEvo: 1,
      promoteCount: 0,
      sizeScale: 1,
      hpBonusPct: 0,
      dmgBonusPct: 0,
      startShield: 0,
      unlockAbilities: false,
    });
    return {
      waveNumber,
      totalWaves: totalOpponents,
      title: `KING OF THE HILL ${waveNumber}/${totalOpponents} · ${opponent.name}`,
      subtitle: 'One champion versus one opposing character group · Normal base quantities',
      isElite: false,
      isBossWave: false,
      aiArmy,
      rewardGold: 0,
      rewardGems: 0,
      rewardXp: 0,
      scoreValue: 500,
      previewRosterIds: [opponent.id],
      tacticalHint: `Face ${opponent.name} using its normal base quantity and character stats. Your chosen champion remains the same throughout.`,
    };
  }

  // 7. RELIC HUNT — elite guardian squads with a larger Gem payout.
  if (mode === 'relic_hunt') {
    const arch = WAVE_ARCHETYPES[(waveNumber * 2 + 1) % WAVE_ARCHETYPES.length];
    const guardianRoster = [...arch.roster].reverse();
    const aiArmy = buildArenaEnemyArmy(`Relic Guardians · ${arch.name}`, guardianRoster, {
      baseEvo: 1 + Math.floor(waveNumber / 3),
      promoteCount: waveNumber + 2,
      sizeScale: 0.78 + waveNumber * 0.06,
      hpBonusPct: 8 + waveNumber * 5,
      dmgBonusPct: 8 + waveNumber * 5,
      startShield: 35 + waveNumber * 12,
      unlockAbilities: true,
    });
    return {
      waveNumber, totalWaves: 8,
      title: `RELIC HUNT ${waveNumber}/8 · ${arch.name}`,
      subtitle: 'Elite relic guardians · Bonus Gems for every recovered relic',
      isElite: true, isBossWave: false, aiArmy,
      rewardGold: Math.round((150 + waveNumber * 38) * rewardMult),
      rewardGems: Math.round((28 + waveNumber * 7) * rewardMult),
      rewardXp: Math.round((115 + waveNumber * 27) * rewardMult),
      scoreValue: Math.round((460 + waveNumber * 135) * rewardMult),
      previewRosterIds: guardianRoster,
      tacticalHint: 'Defeat the relic guardians to recover their treasure. Prioritise healers and high-damage threats.',
    };
  }

  // 8. RIFT DEFENCE — mixed rosters from two different Realm formations each wave.
  if (mode === 'rift_defence') {
    const first = WAVE_ARCHETYPES[(waveNumber - 1) % WAVE_ARCHETYPES.length];
    const second = WAVE_ARCHETYPES[(waveNumber + 2) % WAVE_ARCHETYPES.length];
    const mixedRoster = Array.from(new Set([...first.roster.slice(0, 2), ...second.roster.slice(0, 2)]));
    const aiArmy = buildArenaEnemyArmy(`Rift Breach · ${first.name} / ${second.name}`, mixedRoster, {
      baseEvo: 1 + Math.floor(waveNumber / 4),
      promoteCount: waveNumber + 1,
      sizeScale: 0.9 + waveNumber * 0.06,
      hpBonusPct: 4 + waveNumber * 6,
      dmgBonusPct: 5 + waveNumber * 5,
      startShield: 25 + waveNumber * 14,
      unlockAbilities: waveNumber >= 2,
    });
    return {
      waveNumber, totalWaves: 10,
      title: `RIFT DEFENCE ${waveNumber}/10`,
      subtitle: `Realm breach · ${first.name} meets ${second.name}`,
      isElite: waveNumber % 2 === 0, isBossWave: false, aiArmy,
      rewardGold: Math.round((170 + waveNumber * 44) * rewardMult),
      rewardGems: Math.round((18 + waveNumber * 4) * rewardMult),
      rewardXp: Math.round((135 + waveNumber * 30) * rewardMult),
      scoreValue: Math.round((510 + waveNumber * 150) * rewardMult),
      previewRosterIds: mixedRoster,
      tacticalHint: 'The rift mixes two enemy factions. Identify the dangerous backline units before they overwhelm your formation.',
    };
  }

  // 4. ENDLESS WAVE SURVIVAL & MUTATOR CLASH (Infinite waves, BOSS EVERY 5 WAVES!)
  const isBossWave = waveNumber % 5 === 0;
  const isElite = !isBossWave && (waveNumber % 3 === 0 || waveNumber >= 8);
  const loopIndex = Math.floor((waveNumber - 1) / 5);

  if (isBossWave) {
    const bossSlot = (Math.floor(waveNumber / 5) - 1) % REALM_BOSS_CYCLE.length;
    const entry = REALM_BOSS_CYCLE[bossSlot];
    const baseBoss = BOSS_ENTITIES[entry.bossKey];
    const scaledBoss = buildScaledArenaBoss(baseBoss, waveNumber, Math.floor(waveNumber / 10));

    const aiArmy = buildArenaEnemyArmy(baseBoss.name, entry.guards, {
      baseEvo: waveNumber <= 5 ? 1 : waveNumber <= 10 ? 2 : 3,
      promoteCount: Math.min(8, Math.floor(waveNumber / 2)),
      sizeScale: Math.min(1.3, 0.65 + loopIndex * 0.1),
      hpBonusPct: Math.min(75, Math.round(loopIndex * 10)),
      dmgBonusPct: Math.min(60, Math.round(loopIndex * 8)),
      startShield: Math.min(160, 25 + loopIndex * 22),
      unlockAbilities: true,
    });

    return {
      waveNumber,
      totalWaves: null,
      title: `BOSS WAVE ${waveNumber} · ${baseBoss.name}`,
      subtitle: `${baseBoss.title} · Multi-Phase Boss Encounter`,
      isElite: true,
      isBossWave: true,
      aiArmy,
      bossEntity: scaledBoss,
      bossModifier: BOSS_MODIFIERS[entry.regionId],
      rewardGold: Math.round((240 + waveNumber * 42) * rewardMult),
      rewardGems: Math.round((16 + waveNumber * 2) * rewardMult),
      rewardXp: Math.round((160 + waveNumber * 24) * rewardMult),
      scoreValue: Math.round((700 + waveNumber * 130) * rewardMult),
      previewRosterIds: [baseBoss.characterId, ...entry.guards],
      tacticalHint: entry.hint,
    };
  }

  // Regular & Elite progressive Endless wave
  const archIndex = (waveNumber - 1 + loopIndex * 2) % WAVE_ARCHETYPES.length;
  const arch = WAVE_ARCHETYPES[archIndex];
  // Rotate in extra variety past Wave 6
  const roster = [...arch.roster];
  if (waveNumber >= 7) {
    const wildCard = CHARACTERS[(waveNumber * 5 + archIndex * 3) % CHARACTERS.length];
    if (wildCard && !roster.includes(wildCard.id)) {
      roster[3] = wildCard.id;
    }
  }

  const baseEvo = waveNumber <= 3 ? 1 : waveNumber <= 9 ? 2 : 3;
  const sizeScale = Math.min(1.45, 0.72 + waveNumber * 0.055 + (isElite ? 0.12 : 0));
  const hpBonusPct = Math.round(
    waveNumber === 1 ? -14 : waveNumber === 2 ? -6 : (waveNumber - 3) * 6 + (isElite ? 8 : 0)
  );
  const dmgBonusPct = Math.round(
    waveNumber === 1 ? -14 : waveNumber === 2 ? -6 : (waveNumber - 3) * 5 + (isElite ? 7 : 0)
  );
  const startShield = waveNumber <= 2 ? 0 : Math.min(150, (waveNumber - 2) * 10 + (isElite ? 20 : 0));

  const aiArmy = buildArenaEnemyArmy(
    isElite ? `Elite ${arch.name}` : arch.name,
    roster,
    {
      baseEvo,
      promoteCount: Math.floor(waveNumber / 2) + (isElite ? 1 : 0),
      sizeScale,
      hpBonusPct,
      dmgBonusPct,
      startShield,
      unlockAbilities: waveNumber >= 3,
    }
  );

  return {
    waveNumber,
    totalWaves: null,
    title: isElite ? `ELITE WAVE ${waveNumber} · ${arch.name}` : `Wave ${waveNumber} · ${arch.name}`,
    subtitle: isElite
      ? 'High-Threat Elite Squad · Extra Loot & Score'
      : waveNumber % 5 === 4
        ? 'Warning: Realm Boss approaches next wave!'
        : `Endless Survival · Sector ${loopIndex + 1}`,
    isElite,
    isBossWave: false,
    aiArmy,
    rewardGold: Math.round((95 + waveNumber * 28 + (isElite ? 55 : 0)) * rewardMult),
    rewardGems: Math.round((5 + Math.floor(waveNumber * 1.4) + (isElite ? 4 : 0)) * rewardMult),
    rewardXp: Math.round((70 + waveNumber * 18 + (isElite ? 35 : 0)) * rewardMult),
    scoreValue: Math.round((220 + waveNumber * 75 + (isElite ? 140 : 0)) * rewardMult),
    previewRosterIds: roster,
    tacticalHint: arch.hint,
  };
}

/**
 * Calculates final Arena payout:
 * - Claiming safely at Camp banks 100% of accumulated loot + safe-extraction streak bonus.
 * - Being defeated mid-wave still keeps 70% of banked loot (never punishingly zero!).
 * - First-time Endless milestones & Daily first-clear bonuses are added cleanly.
 */
export function calculateArenaPayout(params: {
  mode: ArenaModeId;
  wavesCleared: number;
  bankedGold: number;
  bankedGems: number;
  bankedXp: number;
  claimedSafely: boolean;
  completedAllWaves: boolean;
  claimedMilestonesAlready: number[];
  isDailyFirstClear: boolean;
  dailyDateKey?: string;
}): {
  finalGold: number;
  finalGems: number;
  finalXp: number;
  newlyClaimedMilestones: number[];
  milestoneGold: number;
  milestoneGems: number;
  dailyBonusGold: number;
  dailyBonusGems: number;
} {
  const retention = params.claimedSafely || params.completedAllWaves ? 1.0 : 0.7;
  const clearBonusMult = params.completedAllWaves ? 1.25 : 1.0;

  let milestoneGold = 0;
  let milestoneGems = 0;
  const newlyClaimedMilestones: number[] = [];

  if (params.mode === 'endless_survival' || params.mode === 'mutator_clash') {
    for (const m of ARENA_WAVE_MILESTONES) {
      if (params.wavesCleared >= m.wave && !params.claimedMilestonesAlready.includes(m.wave)) {
        newlyClaimedMilestones.push(m.wave);
        milestoneGold += m.bonusGold;
        milestoneGems += m.bonusGems;
      }
    }
  }

  let dailyBonusGold = 0;
  let dailyBonusGems = 0;
  if (params.mode === 'daily_challenge' && params.completedAllWaves && params.isDailyFirstClear) {
    const info = getDailyChallengeInfo(params.dailyDateKey);
    dailyBonusGold = info.bonusGold;
    dailyBonusGems = info.bonusGems;
  }

  return {
    finalGold: Math.round(params.bankedGold * retention * clearBonusMult) + milestoneGold + dailyBonusGold,
    finalGems: Math.round(params.bankedGems * retention * clearBonusMult) + milestoneGems + dailyBonusGems,
    finalXp: Math.round(params.bankedXp * retention * clearBonusMult),
    newlyClaimedMilestones,
    milestoneGold,
    milestoneGems,
    dailyBonusGold,
    dailyBonusGems,
  };
}
