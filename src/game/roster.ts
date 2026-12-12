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
      visualNote: `Lv.4 Ascended Titan Form — ${notes[2]}`,
      hpMult: 2.95,
      dmgMult: 2.68,
      scaleMult: LEVEL_VISUAL_SCALES[3],
    },
    {
      level: 5,
      title: `Mythic ${names[2]}`,
      visualNote: `Lv.5 Mythic Colossus Form — ${notes[2]}`,
      hpMult: 3.9,
      dmgMult: 3.5,
      scaleMult: LEVEL_VISUAL_SCALES[4],
    },
  ];
}


type PdfReferenceUnitConfig = Omit<CharacterDef, 'faction' | 'isStationary' | 'evolutions'> & {
  evoNames: [string, string, string];
  evoNotes: [string, string, string];
};

/** Creates a unit from the approved PDF sheet while reusing the game's existing evolution scaling. */
function makePdfReferenceUnit(config: PdfReferenceUnitConfig): CharacterDef {
  const { evoNames, evoNotes, ...unit } = config;
  return {
    ...unit,
    faction: 'monsters',
    isStationary: false,
    evolutions: makeEvolutions(evoNames, evoNotes),
  };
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

export const CHARACTERS: CharacterDef[] = [
  // ======================== FANTASY KINGDOMS (6) ========================
  {
    id: 'stoneguard',
    name: 'Orc Warrior',
    faction: 'kingdoms',
    rarity: 'epic',
    role: 'Tank',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 495,
    baseDamage: 36,
    baseArmor: 22,
    attackSpeed: 0.9,
    moveSpeed: 76,
    attackRange: 34,
    radius: 15,
    isFlying: false,
    isStationary: false,
    abilityName: 'Iron Bastion',
    abilityDesc: 'Raises a fortified battle guard absorbing 40% damage for 5s and protecting nearby allies.',
    unlockAbilityName: 'Warlord Aegis',
    unlockAbilityDesc: 'Iron Bastion activation also knocks back adjacent attackers.',
    abilityType: 'shield_wall',
    abilityCooldown: 6.2,
    archetype: 'knight',
    palette: {
      primary: '#4d7c0f',
      secondary: '#78350f',
      accent: '#f59e0b',
      skin: '#65a30d',
      weapon: '#cbd5e1',
      glow: '#facc15',
    },
    evolutions: makeEvolutions(
      ['Orc Warrior', 'Ironhorn Orc', 'Orc Warlord'],
      [
        'Base Form: tusked green orc fighter with leather bracers and heavy battleaxe',
        'Upgrade 1: studded iron shoulder plates, horned war-helm, and notched great-axe',
        'Upgrade 2: gilded obsidian-plate orc warlord with crested helm and blazing twin-edge axe',
      ]
    ),
    synergyTags: ['vanguard', 'armored', 'kingdoms'],
  },
  {
    id: 'skybow',
    name: 'Frost Archer',
    faction: 'kingdoms',
    rarity: 'common',
    role: 'Archer',
    lane: 'backline',
    attackType: 'ranged',
    targetPriority: 'nearest',
    baseQuantity: 3,
    maxQuantity: 12,
    baseHp: 242,
    baseDamage: 26,
    baseArmor: 5,
    attackSpeed: 1.22,
    moveSpeed: 86,
    attackRange: 215,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Frost Volley',
    abilityDesc: 'Looses a spread of 3 chilled ice arrows across enemy lines.',
    unlockAbilityName: 'Glacier Piercer',
    unlockAbilityDesc: 'Frost Volley arrows gain +25% speed and critical strike chance.',
    abilityType: 'volley',
    abilityCooldown: 4.9,
    archetype: 'archer',
    palette: {
      primary: '#0284c7',
      secondary: '#0369a1',
      accent: '#7dd3fc',
      skin: '#fed7aa',
      weapon: '#38bdf8',
      glow: '#bae6fd',
    },
    evolutions: makeEvolutions(
      ['Frost Archer', 'Glacier Ranger', 'Winter Sovereign'],
      [
        'Base Form: fur-trimmed icy hood, frost cape, and crystalline recurve bow',
        'Upgrade 1: silver-blue frost armour, feathered snow-helm, and glacier warbow',
        'Upgrade 2: crowned arctic marksman with radiant ice pauldrons and starfrost greatbow',
      ]
    ),
    synergyTags: ['marksman', 'swift', 'kingdoms'],
  },
  {
    id: 'blazeling',
    name: 'Gravity Mage',
    faction: 'kingdoms',
    rarity: 'epic',
    role: 'Mage',
    lane: 'midline',
    attackType: 'magic',
    targetPriority: 'cluster',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 365,
    baseDamage: 52,
    baseArmor: 8,
    attackSpeed: 1.04,
    moveSpeed: 76,
    attackRange: 185,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Gravity Well',
    abilityDesc: 'Hurls a swirling gravitational singularity dealing heavy area splash damage.',
    unlockAbilityName: 'Singularity Surge',
    unlockAbilityDesc: 'Gravity orbs have a 35% larger blast radius and shock nearby foes.',
    abilityType: 'fireball',
    abilityCooldown: 5.0,
    archetype: 'mage',
    palette: {
      primary: '#7c3aed',
      secondary: '#3b0764',
      accent: '#facc15',
      skin: '#1e1b4b',
      weapon: '#c084fc',
      glow: '#a855f7',
    },
    evolutions: makeEvolutions(
      ['Arcane Adept', 'Gravity Scholar', 'Gravity Mage'],
      [
        'Level 1 - Arcane Adept: hooded violet gravity robe, glowing eyes, floating pebbles, and vortex staff',
        'Level 2 - Gravity Scholar: gilded purple mantle conjuring orbiting stones and a dark gravity orb',
        'Level 3 - Gravity Mage: master of gravitational magic ringed by glowing arcane runes and a massive vortex',
      ]
    ),
    synergyTags: ['arcane', 'flame', 'kingdoms'],
  },
  {
    id: 'sunblade',
    name: 'Dark Paladin',
    faction: 'kingdoms',
    rarity: 'epic',
    role: 'Frontline',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 1,
    maxQuantity: 6,
    baseHp: 930,
    baseDamage: 69,
    baseArmor: 22,
    attackSpeed: 0.94,
    moveSpeed: 82,
    attackRange: 38,
    radius: 16,
    isFlying: false,
    isStationary: false,
    abilityName: 'Eclipse Smite',
    abilityDesc: 'Strikes with violet-crimson energy, restoring health and blasting nearby foes.',
    unlockAbilityName: 'Oath Ward',
    unlockAbilityDesc: 'Eclipse Smite also grants a protective shield to the nearest ally.',
    abilityType: 'radiant_smite',
    abilityCooldown: 5.2,
    archetype: 'paladin',
    palette: {
      primary: '#7e22ce',
      secondary: '#312e81',
      accent: '#f43f5e',
      skin: '#e2e8f0',
      weapon: '#c084fc',
      glow: '#e879f9',
    },
    evolutions: makeEvolutions(
      ['Dark Paladin', 'Dread Templar', 'Abyssal Sovereign'],
      [
        'Base Form: spiked violet-dark plate armour, crimson cape, and runic greatsword',
        'Upgrade 1: horned dread helm, glowing magenta chest crest, and broad eclipse blade',
        'Upgrade 2: crowned dark champion with flared demon-wing pauldrons and blazing void claymore',
      ]
    ),
    synergyTags: ['vanguard', 'holy', 'kingdoms'],
  },
  {
    id: 'sylph_mender',
    name: 'Mushroom Druid',
    faction: 'kingdoms',
    rarity: 'epic',
    role: 'Healer',
    lane: 'backline',
    attackType: 'heal',
    targetPriority: 'lowest_hp_ally',
    baseQuantity: 2,
    maxQuantity: 8,
    baseHp: 340,
    baseDamage: 28,
    baseArmor: 7,
    attackSpeed: 1.12,
    moveSpeed: 84,
    attackRange: 185,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Spore Burst',
    abilityDesc: 'Restores health to wounded allies in a sparkling woodland spore wave.',
    unlockAbilityName: 'Pure Mycelium',
    unlockAbilityDesc: 'Heals also cleanse poison and boost ally attack speed.',
    abilityType: 'blossom_heal',
    abilityCooldown: 5.2,
    archetype: 'fairy',
    palette: {
      primary: '#dc2626',
      secondary: '#fef3c7',
      accent: '#4ade80',
      skin: '#ffedd5',
      weapon: '#84cc16',
      glow: '#4ade80',
    },
    evolutions: makeEvolutions(
      ['Spore Acolyte', 'Fungal Druid', 'Mushroom Druid'],
      [
        'Level 1 - Spore Acolyte: spotted red mushroom hood, leafy collar, and spiral spore wand',
        'Level 2 - Fungal Druid: layered fungal cap with violet side-caps and glowing nature staff',
        'Level 3 - Mushroom Druid: grand spotted crimson mushroom mantle, glowing potion, and elder spore staff',
      ]
    ),
    synergyTags: ['healer', 'arcane', 'kingdoms'],
  },
  {
    id: 'valkyr_lancer',
    name: 'Wind Sprite',
    faction: 'kingdoms',
    rarity: 'epic',
    role: 'Flying',
    lane: 'flying',
    attackType: 'melee',
    targetPriority: 'backline',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 465,
    baseDamage: 49,
    baseArmor: 15,
    attackSpeed: 1.18,
    moveSpeed: 138,
    attackRange: 40,
    radius: 14,
    isFlying: true,
    isStationary: false,
    abilityName: 'Gust Burst',
    abilityDesc: 'Surges over frontline blockers on howling winds to strike enemy backline units.',
    unlockAbilityName: 'Tempest Gust',
    unlockAbilityDesc: 'Gust Burst strikes deal splash wind damage around the target.',
    abilityType: 'dive_lance',
    abilityCooldown: 4.8,
    archetype: 'valkyrie',
    palette: {
      primary: '#0ea5e9',
      secondary: '#e0f2fe',
      accent: '#facc15',
      skin: '#f0f9ff',
      weapon: '#38bdf8',
      glow: '#7dd3fc',
    },
    evolutions: makeEvolutions(
      ['Breeze Sprite', 'Gale Sprite', 'Storm Sprite'],
      [
        'Level 1 - Breeze Sprite: cheerful cloud-puff wind spirit with golden swirl curl and drifting leaves',
        'Level 2 - Gale Sprite: goggled elemental wind sprite riding a swirling turquoise cyclone',
        'Level 3 - Storm Sprite: gold-crowned storm elemental channeling roaring gales and crackling lightning',
      ]
    ),
    synergyTags: ['flying', 'swift', 'kingdoms'],
  },

  // ======================== CHAOS ARMY (6) ========================
  {
    id: 'scrap_imp',
    name: 'Shadow Assassin',
    faction: 'chaos',
    rarity: 'common',
    role: 'Swarm',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 5,
    maxQuantity: 16,
    baseHp: 222,
    baseDamage: 21,
    baseArmor: 5,
    attackSpeed: 1.56,
    moveSpeed: 136,
    attackRange: 26,
    radius: 10,
    isFlying: false,
    isStationary: false,
    abilityName: 'Shadow Frenzy',
    abilityDesc: 'Enters a rapid shadow flurry, slashing 60% faster for 3 seconds.',
    unlockAbilityName: 'Siphon Blades',
    unlockAbilityDesc: 'Each shadow frenzy strike steals a small amount of health.',
    abilityType: 'frenzy',
    abilityCooldown: 4.8,
    archetype: 'goblin',
    palette: {
      primary: '#581c87',
      secondary: '#1e1b4b',
      accent: '#ec4899',
      skin: '#312e81',
      weapon: '#c084fc',
      glow: '#d946ef',
    },
    evolutions: makeEvolutions(
      ['Shadow Assassin', 'Phantom Rogue', 'Void Executioner'],
      [
        'Base Form: hooded purple shadow cloak, glowing eyes, and twin curved daggers',
        'Upgrade 1: spiked stealth scarf, dark violet bracers, and twin energy-edged blades',
        'Upgrade 2: crowned phantom assassin with billowing shadow mantle and glowing void twin-blades',
      ]
    ),
    synergyTags: ['swarm', 'swift', 'chaos'],
  },
  {
    id: 'dread_reaver',
    name: 'Soul Harvester',
    faction: 'chaos',
    rarity: 'epic',
    role: 'Melee',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 3,
    maxQuantity: 12,
    baseHp: 396,
    baseDamage: 41,
    baseArmor: 18,
    attackSpeed: 0.98,
    moveSpeed: 84,
    attackRange: 36,
    radius: 14,
    isFlying: false,
    isStationary: false,
    abilityName: 'Soul Reap',
    abilityDesc: 'Sweeps a spectral violet scythe hitting all enemies in a front arc.',
    unlockAbilityName: 'Soul Harvest',
    unlockAbilityDesc: 'Deals extra damage when below 60% health.',
    abilityType: 'cleave',
    abilityCooldown: 4.9,
    archetype: 'reaver',
    palette: {
      primary: '#7e22ce',
      secondary: '#3b0764',
      accent: '#22d3ee',
      skin: '#1e1b4b',
      weapon: '#facc15',
      glow: '#38bdf8',
    },
    evolutions: makeEvolutions(
      ['Reaper Acolyte', 'Soul Collector', 'Soul Harvester'],
      [
        'Level 1 - Reaper Acolyte: hooded purple spirit reaper with glowing cyan eyes and gilded crescent scythe',
        'Level 2 - Soul Collector: tattered mystic cloak adorned with twin golden skulls and gleaming soul scythe',
        'Level 3 - Soul Harvester: grand spectral reaper draped in chained skulls wielding a blazing spirit scythe',
      ]
    ),
    synergyTags: ['vanguard', 'armored', 'chaos'],
  },
  {
    id: 'hex_caller',
    name: 'Necromancer',
    faction: 'chaos',
    rarity: 'epic',
    role: 'Summoner',
    lane: 'backline',
    attackType: 'magic',
    targetPriority: 'nearest',
    baseQuantity: 2,
    maxQuantity: 8,
    baseHp: 335,
    baseDamage: 36,
    baseArmor: 5,
    attackSpeed: 0.96,
    moveSpeed: 72,
    attackRange: 185,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Summon Wisp',
    abilityDesc: 'Conjures an autonomous dark spirit to join the fight alongside skull orbs.',
    unlockAbilityName: 'Twin Ritual',
    unlockAbilityDesc: 'Summoned spirits explode in dark magic upon defeat.',
    abilityType: 'summon_wisp',
    abilityCooldown: 5.6,
    archetype: 'warlock',
    palette: {
      primary: '#9333ea',
      secondary: '#4c1d95',
      accent: '#f43f5e',
      skin: '#e9d5ff',
      weapon: '#c084fc',
      glow: '#d946ef',
    },
    evolutions: makeEvolutions(
      ['Necromancer', 'Soul Weaver', 'Void Archon'],
      [
        'Base Form: dark purple hooded robe, skull-topped staff, and violet dark magic',
        'Upgrade 1: horned violet mantle, ornate skull scepter, and glowing purple soul runes',
        'Upgrade 2: crowned arch-necromancer with spiked bone pauldrons and blazing dark-purple skull magic',
      ]
    ),
    synergyTags: ['arcane', 'summoner', 'chaos'],
  },
  {
    id: 'cinder_fiend',
    name: 'Mirage Djinn',
    faction: 'chaos',
    rarity: 'epic',
    role: 'Flying',
    lane: 'flying',
    attackType: 'magic',
    targetPriority: 'cluster',
    baseQuantity: 1,
    maxQuantity: 6,
    baseHp: 765,
    baseDamage: 80,
    baseArmor: 13,
    attackSpeed: 1.02,
    moveSpeed: 122,
    attackRange: 165,
    radius: 14,
    isFlying: true,
    isStationary: false,
    abilityName: 'Mirage Duplicate',
    abilityDesc: 'Hurls a shimmering mirage orb from above that erupts on impact across enemy clusters.',
    unlockAbilityName: 'Desert Mirage',
    unlockAbilityDesc: 'Mirage orbs also knock enemies back from the blast center.',
    abilityType: 'hellfire_orb',
    abilityCooldown: 5.0,
    archetype: 'demon',
    palette: {
      primary: '#0ea5e9',
      secondary: '#9333ea',
      accent: '#facc15',
      skin: '#38bdf8',
      weapon: '#c084fc',
      glow: '#e879f9',
    },
    evolutions: makeEvolutions(
      ['Sand Spirit', 'Mirage Genie', 'Mirage Djinn'],
      [
        'Level 1 - Sand Spirit: playful azure spirit wearing a jeweled turban with a swirling violet tail',
        'Level 2 - Mirage Genie: mischievous gold-cuffed genie in a purple vest wreathed in shimmering mist',
        'Level 3 - Mirage Djinn: grand reality-bending djinn with golden earrings, goatee, and radiant mirage swirls',
      ]
    ),
    synergyTags: ['flying', 'flame', 'chaos'],
  },
  {
    id: 'plague_thrower',
    name: 'Bombardier Goblin',
    faction: 'chaos',
    rarity: 'epic',
    role: 'Support',
    lane: 'midline',
    attackType: 'ranged',
    targetPriority: 'cluster',
    baseQuantity: 4,
    maxQuantity: 14,
    baseHp: 200,
    baseDamage: 20,
    baseArmor: 5,
    attackSpeed: 1.04,
    moveSpeed: 82,
    attackRange: 180,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Bomb Barrage',
    abilityDesc: 'Lobs a sputtering goblin bomb that blasts and burns enemies over time.',
    unlockAbilityName: 'Volatile Powder',
    unlockAbilityDesc: 'Affected targets take +20% bonus damage from all attacks.',
    abilityType: 'venom_cloud',
    abilityCooldown: 5.0,
    archetype: 'alchemist',
    palette: {
      primary: '#65a30d',
      secondary: '#dc2626',
      accent: '#f97316',
      skin: '#84cc16',
      weapon: '#f59e0b',
      glow: '#fb923c',
    },
    evolutions: makeEvolutions(
      ['Tosser', 'Bomber', 'Bombardier'],
      [
        'Level 1 - Tosser: grinning green goblin with crimson cap, brass goggles, barrel pack, and skull bomb',
        'Level 2 - Bomber: loaded explosives goblin hefting twin barrel bombs and a blazing flame bomb',
        'Level 3 - Bombardier: reckless goblin demolisher strapped with rocket fireworks and heavy skull munitions',
      ]
    ),
    synergyTags: ['marksman', 'toxic', 'chaos'],
  },
  {
    id: 'obsidian_brute',
    name: 'Ogre Brute',
    faction: 'chaos',
    rarity: 'legendary',
    role: 'Tank',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 1,
    maxQuantity: 6,
    baseHp: 1320,
    baseDamage: 84,
    baseArmor: 29,
    attackSpeed: 0.8,
    moveSpeed: 64,
    attackRange: 40,
    radius: 18,
    isFlying: false,
    isStationary: false,
    abilityName: 'Shatter Slam',
    abilityDesc: 'Smashes the arena floor, stunning and knocking back nearby foes.',
    unlockAbilityName: 'Iron Hide',
    unlockAbilityDesc: 'Gains temporary damage reduction after every slam.',
    abilityType: 'quake_slam',
    abilityCooldown: 5.8,
    archetype: 'brute',
    palette: {
      primary: '#78350f',
      secondary: '#451a03',
      accent: '#f97316',
      skin: '#b45309',
      weapon: '#92400e',
      glow: '#fb923c',
    },
    evolutions: makeEvolutions(
      ['Ogre Brute', 'Ironclad Ogre', 'Warlord Ogre'],
      [
        'Base Form: hulking scarred ogre with leather loincloth and heavy wooden club',
        'Upgrade 1: spiked iron pauldrons, armoured belt, and studded war-maul',
        'Upgrade 2: horned iron battle-helm, heavy plate guards, and massive spiked war-club',
      ]
    ),
    synergyTags: ['vanguard', 'flame', 'chaos'],
  },

  // ======================== MONSTER REALMS (6) ========================
  {
    id: 'frost_wolf',
    name: 'Frost Wolf',
    faction: 'monsters',
    rarity: 'common',
    role: 'Swarm',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'backline',
    baseQuantity: 4,
    maxQuantity: 14,
    baseHp: 262,
    baseDamage: 25,
    baseArmor: 7,
    attackSpeed: 1.38,
    moveSpeed: 142,
    attackRange: 28,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Pack Howl',
    abilityDesc: 'Howls in a frost nova that chills nearby foes and boosts ally attack speed.',
    unlockAbilityName: 'Frost Fang',
    unlockAbilityDesc: 'Pack Howl also grants bonus attack damage to nearby allies.',
    abilityType: 'pack_howl',
    abilityCooldown: 5.2,
    archetype: 'wolf',
    palette: {
      primary: '#0ea5e9',
      secondary: '#e0f2fe',
      accent: '#38bdf8',
      skin: '#94a3b8',
      weapon: '#f8fafc',
      glow: '#7dd3fc',
    },
    evolutions: makeEvolutions(
      ['Frost Wolf', 'Glacier Fang', 'Alpha Frostwolf'],
      [
        'Base Form: icy blue-white coat, frosty mane, and swift frozen claws',
        'Upgrade 1: thick glacier fur, crystalline ice spikes along shoulders, and frost-rimmed fangs',
        'Upgrade 2: armoured frost-crystal alpha wolf with radiant ice crest and frozen tail',
      ]
    ),
    synergyTags: ['swarm', 'swift', 'monsters'],
  },
  {
    id: 'moss_golem',
    name: 'Crystal Golem',
    faction: 'monsters',
    rarity: 'epic',
    role: 'Tank',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 1,
    maxQuantity: 6,
    baseHp: 1115,
    baseDamage: 60,
    baseArmor: 32,
    attackSpeed: 0.76,
    moveSpeed: 58,
    attackRange: 38,
    radius: 18,
    isFlying: false,
    isStationary: false,
    abilityName: 'Crystal Eruption',
    abilityDesc: 'Hardens into crystalline stone, reducing incoming damage by 45%.',
    unlockAbilityName: 'Living Crystal',
    unlockAbilityDesc: 'Regenerates health while Crystal Eruption armor is active.',
    abilityType: 'boulder_armor',
    abilityCooldown: 5.8,
    archetype: 'golem',
    palette: {
      primary: '#9333ea',
      secondary: '#64748b',
      accent: '#38bdf8',
      skin: '#94a3b8',
      weapon: '#c084fc',
      glow: '#e879f9',
    },
    evolutions: makeEvolutions(
      ['Crystal Shard', 'Crystal Sentinel', 'Crystal Golem'],
      [
        'Level 1 - Crystal Shard: compact stone construct crowned with amethyst shards and glowing blue eyes',
        'Level 2 - Crystal Sentinel: moss-draped stone guardian bristling with violet crystal clusters',
        'Level 3 - Crystal Golem: towering ancient crystal construct with glowing spiral core and massive amethyst spikes',
      ]
    ),
    synergyTags: ['vanguard', 'armored', 'monsters'],
  },
  {
    id: 'gel_hopper',
    name: 'Dire Wolf',
    faction: 'monsters',
    rarity: 'common',
    role: 'Swarm',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 4,
    maxQuantity: 14,
    baseHp: 274,
    baseDamage: 21,
    baseArmor: 8,
    attackSpeed: 1.22,
    moveSpeed: 112,
    attackRange: 28,
    radius: 13,
    isFlying: false,
    isStationary: false,
    abilityName: 'Pack Call',
    abilityDesc: 'Summons a swift pack companion into the fray to overwhelm enemies.',
    unlockAbilityName: 'Alpha Instinct',
    unlockAbilityDesc: 'Restores health whenever it calls a pack ally.',
    abilityType: 'slime_split',
    abilityCooldown: 5.6,
    archetype: 'wolf',
    palette: {
      primary: '#78350f',
      secondary: '#b45309',
      accent: '#f59e0b',
      skin: '#92400e',
      weapon: '#fef3c7',
      glow: '#fbbf24',
    },
    evolutions: makeEvolutions(
      ['Dire Wolf', 'Timber Stalker', 'Alpha Direwolf'],
      [
        'Base Form: rugged brown-grey dire wolf with sharp fangs and bristling fur',
        'Upgrade 1: battle-scarred pelt, spiked iron collar, and fierce amber eyes',
        'Upgrade 2: armoured alpha direwolf with plated shoulder ridge and glowing mane',
      ]
    ),
    synergyTags: ['swarm', 'summoner', 'monsters'],
  },
  {
    id: 'ember_drake',
    name: 'Frost Giant',
    faction: 'monsters',
    rarity: 'legendary',
    role: 'Frontline',
    lane: 'frontline',
    attackType: 'aoe',
    targetPriority: 'cluster',
    baseQuantity: 1,
    maxQuantity: 6,
    baseHp: 965,
    baseDamage: 63,
    baseArmor: 18,
    attackSpeed: 0.84,
    moveSpeed: 76,
    attackRange: 82,
    radius: 20,
    isFlying: false,
    isStationary: false,
    abilityName: 'Glacial Sweep',
    abilityDesc: 'Unleashes a wide frost shockwave that batters a cone of enemies.',
    unlockAbilityName: 'Permafrost Hide',
    unlockAbilityDesc: 'Gains an ice barrier whenever Glacial Sweep triggers.',
    abilityType: 'flame_breath',
    abilityCooldown: 4.9,
    archetype: 'brute',
    palette: {
      primary: '#0284c7',
      secondary: '#1e3a8a',
      accent: '#7dd3fc',
      skin: '#38bdf8',
      weapon: '#bae6fd',
      glow: '#e0f2fe',
    },
    evolutions: makeEvolutions(
      ['Frost Giant', 'Glacier Titan', 'Jotun Sovereign'],
      [
        'Base Form: towering frost-skinned giant with frozen beard and glacier club',
        'Upgrade 1: horned ice-iron pauldrons, rune belt, and jagged crystal war-axe',
        'Upgrade 2: crowned frost titan clad in glacial plate with colossal frozen great-hammer',
      ]
    ),
    synergyTags: ['vanguard', 'flame', 'monsters'],
  },
  {
    id: 'thorn_weaver',
    name: 'Vine Snapdragon',
    faction: 'monsters',
    rarity: 'epic',
    role: 'Support',
    lane: 'midline',
    attackType: 'magic',
    targetPriority: 'nearest',
    baseQuantity: 3,
    maxQuantity: 12,
    baseHp: 258,
    baseDamage: 23,
    baseArmor: 9,
    attackSpeed: 0.96,
    moveSpeed: 76,
    attackRange: 170,
    radius: 13,
    isFlying: false,
    isStationary: false,
    abilityName: 'Vine Snare',
    abilityDesc: 'Lashes out with thorny vines beneath foes while bolstering nearby allies.',
    unlockAbilityName: 'Thorn Aura',
    unlockAbilityDesc: 'Bolstered allies also gain bonus attack damage.',
    abilityType: 'briar_buff',
    abilityCooldown: 6.0,
    archetype: 'treant',
    palette: {
      primary: '#16a34a',
      secondary: '#dc2626',
      accent: '#facc15',
      skin: '#22c55e',
      weapon: '#ef4444',
      glow: '#86efac',
    },
    evolutions: makeEvolutions(
      ['Vine Bud', 'Thorn Bloom', 'Vine Snapdragon'],
      [
        'Level 1 - Vine Bud: coiled emerald vines cradling a fiery crimson-and-gold predatory bud',
        'Level 2 - Thorn Bloom: snapping crimson-petaled plant beast with jagged golden fangs and broad leaves',
        'Level 3 - Vine Snapdragon: colossal predatory snapdragon surrounded by auxiliary vine-chompers and razor brambles',
      ]
    ),
    synergyTags: ['healer', 'arcane', 'monsters'],
  },
  {
    id: 'storm_wasp',
    name: 'Soul Archer',
    faction: 'monsters',
    rarity: 'rare',
    role: 'Archer',
    lane: 'backline',
    attackType: 'ranged',
    targetPriority: 'backline',
    baseQuantity: 3,
    maxQuantity: 12,
    baseHp: 230,
    baseDamage: 27,
    baseArmor: 6,
    attackSpeed: 1.48,
    moveSpeed: 106,
    attackRange: 195,
    radius: 11,
    isFlying: false,
    isStationary: false,
    abilityName: 'Spirit Burst',
    abilityDesc: 'Fires rapid spectral arrows that afflict high-priority backline targets.',
    unlockAbilityName: 'Phantom Arrow',
    unlockAbilityDesc: 'Fires an extra spirit arrow at a secondary nearby enemy.',
    abilityType: 'stinger_burst',
    abilityCooldown: 4.6,
    archetype: 'archer',
    palette: {
      primary: '#7c3aed',
      secondary: '#1e1b4b',
      accent: '#22d3ee',
      skin: '#a78bfa',
      weapon: '#38bdf8',
      glow: '#c084fc',
    },
    evolutions: makeEvolutions(
      ['Soul Archer', 'Wraith Marksman', 'Spectral Hunter'],
      [
        'Single-Form Approved Art: hooded spectral archer loosing glowing spirit arrows',
        'Lv.2 Stat & Ability Tier (preserves authentic single-form Soul Archer art)',
        'Lv.3 Max Stat & Ability Tier (preserves authentic single-form Soul Archer art)',
      ]
    ),
    synergyTags: ['marksman', 'toxic', 'monsters'],
  },

  // ======================== FROST & ARCANE (6) ========================
  {
    id: 'aegis_bot',
    name: 'Terraturtle',
    faction: 'scifi',
    rarity: 'epic',
    role: 'Tank',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 3,
    maxQuantity: 12,
    baseHp: 374,
    baseDamage: 27,
    baseArmor: 19,
    attackSpeed: 0.94,
    moveSpeed: 74,
    attackRange: 34,
    radius: 15,
    isFlying: false,
    isStationary: false,
    abilityName: 'Earth Rise',
    abilityDesc: 'Rumbles the ground to raise a protective earthen barrier absorbing incoming hits.',
    unlockAbilityName: 'Stone Spire',
    unlockAbilityDesc: 'Barrier activation blasts nearby attackers with erupting stone shards.',
    abilityType: 'energy_barrier',
    abilityCooldown: 5.8,
    archetype: 'golem',
    palette: {
      primary: '#16a34a',
      secondary: '#92400e',
      accent: '#38bdf8',
      skin: '#4ade80',
      weapon: '#a855f7',
      glow: '#67e8f9',
    },
    evolutions: makeEvolutions(
      ['Stone Shell', 'Landward', 'Terraturtle'],
      [
        'Level 1 - Stone Shell: sturdy green earth turtle with rune-carved rocky shell and amethyst ridge crystals',
        'Level 2 - Landward: moss-and-bush covered crystal tortoise with glowing azure terrain runes',
        'Level 3 - Terraturtle: living mountain-shell colossus bearing lush trees, blossoms, crystals, and cascading waterfalls',
      ]
    ),
    synergyTags: ['vanguard', 'armored', 'scifi'],
  },
  {
    id: 'rail_vanguard',
    name: 'Gravity Wizkid',
    faction: 'scifi',
    rarity: 'legendary',
    role: 'Mage',
    lane: 'backline',
    attackType: 'laser',
    targetPriority: 'highest_hp_enemy',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 290,
    baseDamage: 62,
    baseArmor: 5,
    attackSpeed: 0.72,
    moveSpeed: 74,
    attackRange: 255,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Orbit Bounce',
    abilityDesc: 'Channels a piercing arcane gravity beam for massive long-range damage.',
    unlockAbilityName: 'Orbital Lock',
    unlockAbilityDesc: 'Gravity beams deal +35% bonus damage to high-health targets.',
    abilityType: 'rail_pierce',
    abilityCooldown: 5.4,
    archetype: 'mage',
    palette: {
      primary: '#7c3aed',
      secondary: '#312e81',
      accent: '#facc15',
      skin: '#fed7aa',
      weapon: '#fde047',
      glow: '#c084fc',
    },
    evolutions: makeEvolutions(
      ['Star Pupil', 'Orbit Mage', 'Gravity Wizkid'],
      [
        'Level 1 - Star Pupil: starry violet wizard hat, golden goggles, and glowing star wand',
        'Level 2 - Orbit Mage: sweeping star-cape, orbital rings, and charged celestial star staff',
        'Level 3 - Gravity Wizkid: grand astral wizard mantle, floating gravity orbs, and radiant orbit scepter',
      ]
    ),
    synergyTags: ['marksman', 'arcane', 'scifi'],
  },
  {
    id: 'volt_turret',
    name: 'Bombardier',
    faction: 'scifi',
    rarity: 'rare',
    role: 'Engineer',
    lane: 'backline',
    attackType: 'laser',
    targetPriority: 'nearest',
    baseQuantity: 2,
    maxQuantity: 8,
    baseHp: 388,
    baseDamage: 41,
    baseArmor: 18,
    attackSpeed: 1.18,
    moveSpeed: 54,
    attackRange: 225,
    radius: 15,
    isFlying: false,
    isStationary: false,
    abilityName: 'Chain Blast Salvo',
    abilityDesc: 'Heavy artillery specialist chaining explosive shock blasts across up to 3 foes.',
    unlockAbilityName: 'Overcharged Powder',
    unlockAbilityDesc: 'Blast salvos briefly stun the primary target.',
    abilityType: 'arc_lightning',
    abilityCooldown: 4.8,
    archetype: 'turret',
    palette: {
      primary: '#ea580c',
      secondary: '#334155',
      accent: '#fbbf24',
      skin: '#fed7aa',
      weapon: '#f97316',
      glow: '#fde047',
    },
    evolutions: makeEvolutions(
      ['Bombardier', 'Siege Gunner', 'Grand Bombardier'],
      [
        'Base Form: sturdy armoured artillery gunner carrying heavy iron bombs',
        'Upgrade 1: gilded siege helm, twin powder canisters, and reinforced blast launcher',
        'Upgrade 2: crowned fortress bombardier with flame-crested armour and heavy siege mortar',
      ]
    ),
    synergyTags: ['tech', 'armored', 'scifi'],
  },
  {
    id: 'pulse_drone',
    name: 'Nightblade Assassin',
    faction: 'scifi',
    rarity: 'common',
    role: 'Melee',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'nearest',
    baseQuantity: 4,
    maxQuantity: 14,
    baseHp: 280,
    baseDamage: 27,
    baseArmor: 9,
    attackSpeed: 1.36,
    moveSpeed: 134,
    attackRange: 40,
    radius: 11,
    isFlying: false,
    isStationary: false,
    abilityName: 'Twin Nightblades',
    abilityDesc: 'Unleashes rapid dual shadow-strike slashes from sleek twin assassin blades.',
    unlockAbilityName: 'Shadow Step',
    unlockAbilityDesc: 'Gains an attack speed boost after unleashing Twin Nightblades.',
    abilityType: 'plasma_twin',
    abilityCooldown: 4.5,
    archetype: 'goblin',
    palette: {
      primary: '#4c1d95',
      secondary: '#1e293b',
      accent: '#f43f5e',
      skin: '#cbd5e1',
      weapon: '#a855f7',
      glow: '#e879f9',
    },
    evolutions: makeEvolutions(
      ['Nightblade', 'Dusk Stalker', 'Eclipse Master'],
      [
        'Base Form: masked dark-armour assassin wielding twin swift shadow blades',
        'Upgrade 1: horned stealth cowl, crimson sash, and lengthened crescent nightblades',
        'Upgrade 2: sovereign shadow duelist with glowing dark-mantle plates and twin eclipse daggers',
      ]
    ),
    synergyTags: ['swift', 'tech', 'scifi'],
  },
  {
    id: 'nano_medic',
    name: 'Forest Guardian',
    faction: 'scifi',
    rarity: 'rare',
    role: 'Healer',
    lane: 'backline',
    attackType: 'heal',
    targetPriority: 'lowest_hp_ally',
    baseQuantity: 2,
    maxQuantity: 8,
    baseHp: 345,
    baseDamage: 24,
    baseArmor: 9,
    attackSpeed: 1.08,
    moveSpeed: 82,
    attackRange: 190,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Grove Vitality',
    abilityDesc: 'Channels healing nature energy and boosts ally attack speed by 35%.',
    unlockAbilityName: 'Verdant Ward',
    unlockAbilityDesc: 'Also wraps the healed ally in a protective leaf-light barrier.',
    abilityType: 'nanite_overdrive',
    abilityCooldown: 5.0,
    archetype: 'medic',
    palette: {
      primary: '#16a34a',
      secondary: '#fef3c7',
      accent: '#4ade80',
      skin: '#fed7aa',
      weapon: '#22c55e',
      glow: '#86efac',
    },
    evolutions: makeEvolutions(
      ['Forest Guardian', 'Verdant Warden', 'Grove Sovereign'],
      [
        'Base Form: emerald woodland guardian with leaf crest and nature-infused staff',
        'Upgrade 1: bark-and-gold shoulder plates, blooming crown, and glowing verdant halberd',
        'Upgrade 2: ascended forest sentinel with radiant emerald wings of foliage and golden relic staff',
      ]
    ),
    synergyTags: ['healer', 'arcane', 'scifi'],
  },
  {
    id: 'mech_striker',
    name: 'Master Bombardier',
    faction: 'scifi',
    rarity: 'legendary',
    role: 'Engineer',
    lane: 'midline',
    attackType: 'aoe',
    targetPriority: 'cluster',
    baseQuantity: 1,
    maxQuantity: 6,
    baseHp: 835,
    baseDamage: 69,
    baseArmor: 20,
    attackSpeed: 0.92,
    moveSpeed: 64,
    attackRange: 185,
    radius: 16,
    isFlying: false,
    isStationary: false,
    abilityName: 'Bomb Barrage',
    abilityDesc: 'Launches 3 arcing explosive shells that detonate on enemy clusters.',
    unlockAbilityName: 'Cluster Payload',
    unlockAbilityDesc: 'Fires an extra explosive shell and expands blast radius.',
    abilityType: 'missile_barrage',
    abilityCooldown: 5.2,
    archetype: 'mech',
    palette: {
      primary: '#d97706',
      secondary: '#451a03',
      accent: '#f97316',
      skin: '#fed7aa',
      weapon: '#fb923c',
      glow: '#fde047',
    },
    evolutions: makeEvolutions(
      ['Master Bombardier', 'Artillery Captain', 'Siege Marshal'],
      [
        'Single-Form Approved Art: veteran heavy bombardier with classic iron bombs and fuse packs',
        'Lv.2 Stat & Ability Tier (preserves authentic single-form Bombardier Legacy art)',
        'Lv.3 Max Stat & Ability Tier (preserves authentic single-form Bombardier Legacy art)',
      ]
    ),
    synergyTags: ['armored', 'tech', 'scifi'],
  },

  // ======================== APPROVED BATCH 01-08 NEW UNITS (5) ========================
  {
    id: 'echo_whisper_bat',
    name: 'Echo Whisper Bat',
    faction: 'monsters',
    rarity: 'epic',
    role: 'Support',
    lane: 'flying',
    attackType: 'magic',
    targetPriority: 'cluster',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 350,
    baseDamage: 38,
    baseArmor: 12,
    attackSpeed: 1.05,
    moveSpeed: 120,
    attackRange: 185,
    radius: 13,
    isFlying: true,
    isStationary: false,
    abilityName: 'Echo Pulse',
    abilityDesc: 'Releases a pulsing wave of echo magic that chills enemies and boosts nearby allies.',
    unlockAbilityName: 'Resonant Surge',
    unlockAbilityDesc: 'Echo Pulse also grants bonus attack damage to nearby allies.',
    abilityType: 'pack_howl',
    abilityCooldown: 5.2,
    archetype: 'wasp',
    palette: {
      primary: '#7e22ce',
      secondary: '#3b0764',
      accent: '#facc15',
      skin: '#581c87',
      weapon: '#d946ef',
      glow: '#c084fc',
    },
    evolutions: makeEvolutions(
      ['Echo Pup', 'Echo Adept', 'Echo Whisper Bat'],
      [
        'Level 1 - Echo Pup: arcane purple bat wearing a crescent-moon wizard hat and gold collar',
        'Level 2 - Echo Adept: wider neon-violet wings, leather crystal satchel, and moon-crest hat',
        'Level 3 - Echo Whisper Bat: grand arcane bat radiating violet sound-wave rings with starlit hat',
      ]
    ),
    synergyTags: ['flying', 'arcane', 'monsters'],
  },
  {
    id: 'river_otter_mystic',
    name: 'River Otter Mystic',
    faction: 'kingdoms',
    rarity: 'epic',
    role: 'Support',
    lane: 'midline',
    attackType: 'magic',
    targetPriority: 'cluster',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 385,
    baseDamage: 42,
    baseArmor: 14,
    attackSpeed: 1.08,
    moveSpeed: 90,
    attackRange: 180,
    radius: 13,
    isFlying: false,
    isStationary: false,
    abilityName: 'Tidal Toss',
    abilityDesc: 'Channels flowing water magic to shield and heal nearby allies while disrupting foes.',
    unlockAbilityName: 'Surging Current',
    unlockAbilityDesc: 'Shielded allies also gain bonus attack damage.',
    abilityType: 'briar_buff',
    abilityCooldown: 5.4,
    archetype: 'treant',
    palette: {
      primary: '#0284c7',
      secondary: '#92400e',
      accent: '#38bdf8',
      skin: '#b45309',
      weapon: '#7dd3fc',
      glow: '#bae6fd',
    },
    evolutions: makeEvolutions(
      ['River Pup', 'Stream Mystic', 'River Otter Mystic'],
      [
        'Level 1 - River Pup: cheerful river otter with brass goggles, scroll pack, and blue cape',
        'Level 2 - Stream Mystic: gold-trimmed azure mystic cloak and shimmering water orb',
        'Level 3 - River Otter Mystic: master water mystic raising twin glowing tidal spheres',
      ]
    ),
    synergyTags: ['healer', 'arcane', 'kingdoms'],
  },
  {
    id: 'sandstorm_scorpion',
    name: 'Sandstorm Scorpion',
    faction: 'chaos',
    rarity: 'epic',
    role: 'Melee',
    lane: 'frontline',
    attackType: 'melee',
    targetPriority: 'backline',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 460,
    baseDamage: 52,
    baseArmor: 18,
    attackSpeed: 1.15,
    moveSpeed: 118,
    attackRange: 34,
    radius: 14,
    isFlying: false,
    isStationary: false,
    abilityName: 'Sand Burrow',
    abilityDesc: 'Erupts with a desert shockwave that stuns and knocks back nearby enemies.',
    unlockAbilityName: 'Dune Carapace',
    unlockAbilityDesc: 'Gains temporary damage reduction after each Sand Burrow eruption.',
    abilityType: 'quake_slam',
    abilityCooldown: 5.2,
    archetype: 'brute',
    palette: {
      primary: '#d97706',
      secondary: '#78350f',
      accent: '#38bdf8',
      skin: '#f59e0b',
      weapon: '#0ea5e9',
      glow: '#7dd3fc',
    },
    evolutions: makeEvolutions(
      ['Dune Stalker', 'Sand Predator', 'Sandstorm Scorpion'],
      [
        'Level 1 - Dune Stalker: golden desert scorpion with glowing cyan crystal stinger',
        'Level 2 - Sand Predator: spiked amber carapace, rune-marked brow, and charged azure tail',
        'Level 3 - Sandstorm Scorpion: colossal runic desert scorpion with blazing blue crystal stinger',
      ]
    ),
    synergyTags: ['vanguard', 'swift', 'chaos'],
  },
  {
    id: 'spikeshell_ranger',
    name: 'Spikeshell Ranger',
    faction: 'monsters',
    rarity: 'epic',
    role: 'Archer',
    lane: 'backline',
    attackType: 'ranged',
    targetPriority: 'nearest',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 360,
    baseDamage: 46,
    baseArmor: 16,
    attackSpeed: 1.24,
    moveSpeed: 94,
    attackRange: 210,
    radius: 13,
    isFlying: false,
    isStationary: false,
    abilityName: 'Spike Volley',
    abilityDesc: 'Fires a rapid volley of razor quills that deal sustained damage over time.',
    unlockAbilityName: 'Barbed Quills',
    unlockAbilityDesc: 'Fires an extra razor quill at a secondary nearby enemy.',
    abilityType: 'stinger_burst',
    abilityCooldown: 4.8,
    archetype: 'archer',
    palette: {
      primary: '#b45309',
      secondary: '#78350f',
      accent: '#ef4444',
      skin: '#fef3c7',
      weapon: '#f59e0b',
      glow: '#fbbf24',
    },
    evolutions: makeEvolutions(
      ['Spike Scout', 'Quill Shooter', 'Spikeshell Ranger'],
      [
        'Level 1 - Spike Scout: spiked hedgehog scout with aviator goggles, red scarf, and quill quiver',
        'Level 2 - Quill Shooter: bristling golden-brown spines and rapid-fire quill volley',
        'Level 3 - Spikeshell Ranger: armoured desert-woodland ranger launching a full fan of razor quills',
      ]
    ),
    synergyTags: ['marksman', 'toxic', 'monsters'],
  },
  {
    id: 'clockwork_jester',
    name: 'Clockwork Jester',
    faction: 'scifi',
    rarity: 'epic',
    role: 'Support',
    lane: 'midline',
    attackType: 'magic',
    targetPriority: 'cluster',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 370,
    baseDamage: 45,
    baseArmor: 14,
    attackSpeed: 1.12,
    moveSpeed: 96,
    attackRange: 190,
    radius: 13,
    isFlying: false,
    isStationary: false,
    abilityName: 'Time Flip',
    abilityDesc: 'Hurls an enchanted chrono-burst dealing heavy area splash damage to clustered enemies.',
    unlockAbilityName: 'Chrono Cascade',
    unlockAbilityDesc: 'Time Flip bursts expand by 35% and shock nearby foes.',
    abilityType: 'fireball',
    abilityCooldown: 5.0,
    archetype: 'mage',
    palette: {
      primary: '#db2777',
      secondary: '#6b21a8',
      accent: '#facc15',
      skin: '#fef3c7',
      weapon: '#f59e0b',
      glow: '#f472b6',
    },
    evolutions: makeEvolutions(
      ['Jester Automaton', 'Time Trickster', 'Clockwork Jester'],
      [
        'Level 1 - Jester Automaton: mechanical jester with crimson-violet cap, brass goggles, and chest clock',
        'Level 2 - Time Trickster: grinning clockwork prankster juggling floating gears and hourglasses',
        'Level 3 - Clockwork Jester: grand chrono-jester surrounded by enchanted time cards and glowing hourglass',
      ]
    ),
    synergyTags: ['arcane', 'tech', 'scifi'],
  },

  // ======================== APPROVED BATCH 09-16 NEW UNITS (1) ========================
  {
    id: 'chrono_pixie',
    name: 'Chrono Pixie',
    faction: 'kingdoms',
    rarity: 'epic',
    role: 'Support',
    lane: 'midline',
    attackType: 'magic',
    targetPriority: 'cluster',
    baseQuantity: 2,
    maxQuantity: 10,
    baseHp: 375,
    baseDamage: 38,
    baseArmor: 14,
    attackSpeed: 1.1,
    moveSpeed: 102,
    attackRange: 190,
    radius: 12,
    isFlying: false,
    isStationary: false,
    abilityName: 'Time Twist',
    abilityDesc: 'Distorts time around enemies to slow nearby foes while speeding nearby allies.',
    unlockAbilityName: 'Chrono Surge',
    unlockAbilityDesc: 'Time Twist also grants bonus attack damage to nearby allies.',
    abilityType: 'pack_howl',
    abilityCooldown: 5.2,
    archetype: 'fairy',
    palette: {
      primary: '#c026d3',
      secondary: '#7e22ce',
      accent: '#facc15',
      skin: '#fed7aa',
      weapon: '#38bdf8',
      glow: '#f472b6',
    },
    evolutions: makeEvolutions(
      ['Time Sprite', 'Time Warden', 'Chrono Pixie'],
      [
        'Level 1 - Time Sprite: playful violet-haired time fae with brass clock goggles and shimmering wings',
        'Level 2 - Time Warden: winged chrono-warden carrying twin glowing golden hourglasses',
        'Level 3 - Chrono Pixie: radiant master time fae wreathed in a luminous Roman-numeral clockwork halo',
      ]
    ),
    synergyTags: ['arcane', 'swift', 'kingdoms'],
  },

  // ======================== APPROVED PDF REFERENCE UNITS (10) ========================
  makePdfReferenceUnit({
    id: 'fox_spirit', name: 'Fox Spirit', rarity: 'epic', role: 'Support', lane: 'midline',
    attackType: 'magic', targetPriority: 'backline', baseQuantity: 1, maxQuantity: 6,
    baseHp: 1040, baseDamage: 92, baseArmor: 20, attackSpeed: 1.8, moveSpeed: 96,
    attackRange: 190, radius: 13, isFlying: false, abilityName: 'Spirit Orb',
    abilityDesc: 'Fires a mystical spirit orb at an enemy, dealing damage and briefly charming them.',
    unlockAbilityName: 'Kitsune Charm', unlockAbilityDesc: 'Spirit Orb can charm a second nearby enemy.',
    abilityType: 'summon_wisp', abilityCooldown: 5.4, archetype: 'fox_spirit',
    palette: { primary: '#f97316', secondary: '#9a3412', accent: '#facc15', skin: '#fff7ed', weapon: '#fef08a', glow: '#fb923c' },
    evoNames: ['Wild Fox', 'Spirit Fox', 'Kitsune'],
    evoNotes: ['Orange spirit fox cub with a white-tipped tail.', 'Mystical fox with violet spirit flames and a fuller tail.', 'Radiant kitsune surrounded by foxfire and golden markings.'],
    synergyTags: ['spirit', 'arcane', 'swift', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'crystal_crab', name: 'Crystal Crab', rarity: 'epic', role: 'Tank', lane: 'frontline',
    attackType: 'melee', targetPriority: 'nearest', baseQuantity: 1, maxQuantity: 5,
    baseHp: 1150, baseDamage: 104, baseArmor: 28, attackSpeed: 1.9, moveSpeed: 76,
    attackRange: 34, radius: 16, isFlying: false, abilityName: 'Pincer Pull',
    abilityDesc: 'Rushes forward, grabs an enemy with its crystal pincers and pulls it into the frontline.',
    unlockAbilityName: 'Prism Clamp', unlockAbilityDesc: 'Pincer Pull roots its target and grants a crystal guard.',
    abilityType: 'quake_slam', abilityCooldown: 5.8, archetype: 'crystal_crab',
    palette: { primary: '#0e7490', secondary: '#164e63', accent: '#67e8f9', skin: '#a5f3fc', weapon: '#c084fc', glow: '#22d3ee' },
    evoNames: ['Tide Crab', 'Reef Crab', 'Crystal Crab'],
    evoNotes: ['Armoured tide crab with broad pincers.', 'Reef crab with thicker shell plates and glowing crystals.', 'Massive crystal crab crowned with radiant blue-violet shards.'],
    synergyTags: ['armored', 'vanguard', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'scarecrow', name: 'Scarecrow', rarity: 'epic', role: 'Sniper', lane: 'backline',
    attackType: 'ranged', targetPriority: 'backline', baseQuantity: 1, maxQuantity: 5,
    baseHp: 940, baseDamage: 106, baseArmor: 20, attackSpeed: 1.8, moveSpeed: 68,
    attackRange: 210, radius: 13, isFlying: false, abilityName: 'Binding Tether',
    abilityDesc: 'Hurls cursed straw bindings that tether an enemy in place.',
    unlockAbilityName: 'Harvest Snare', unlockAbilityDesc: 'Binding Tether can spread to a second nearby enemy.',
    abilityType: 'venom_cloud', abilityCooldown: 5.6, archetype: 'scarecrow',
    palette: { primary: '#a16207', secondary: '#78350f', accent: '#fbbf24', skin: '#d6a34a', weapon: '#92400e', glow: '#fde68a' },
    evoNames: ['Field Scarecrow', 'Cursed Scarecrow', 'Harvest Reaper'],
    evoNotes: ['Straw and burlap scarecrow with stitched face.', 'Cursed scarecrow wrapped in dark vines and runes.', 'Spectral harvest reaper with ragged cloak and scythe.'],
    synergyTags: ['spirit', 'control', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'wraith', name: 'Wraith', rarity: 'legendary', role: 'Mage', lane: 'backline',
    attackType: 'magic', targetPriority: 'highest_hp_enemy', baseQuantity: 1, maxQuantity: 4,
    baseHp: 920, baseDamage: 104, baseArmor: 18, attackSpeed: 2.1, moveSpeed: 74,
    attackRange: 205, radius: 13, isFlying: true, abilityName: 'Soul Drain',
    abilityDesc: 'Fires a spectral wisp that drains an enemy and restores part of the Wraith’s health.',
    unlockAbilityName: 'Bound Soul', unlockAbilityDesc: 'Soul Drain weakens its target and restores more health.',
    abilityType: 'hellfire_orb', abilityCooldown: 5.2, archetype: 'wraith',
    palette: { primary: '#312e81', secondary: '#1e1b4b', accent: '#c084fc', skin: '#e2e8f0', weapon: '#a78bfa', glow: '#8b5cf6' },
    evoNames: ['Lost Spirit', 'Bound Wraith', 'Soul Reaper'],
    evoNotes: ['Lost spirit in a dark hood with a cold blue glow.', 'Bound wraith with spectral chains and violet aura.', 'Legendary soul reaper with shadow cloak and arcane scythe.'],
    synergyTags: ['spirit', 'arcane', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'mimic_overlord', name: 'Mimic Overlord', rarity: 'legendary', role: 'Frontline', lane: 'frontline',
    attackType: 'melee', targetPriority: 'nearest', baseQuantity: 1, maxQuantity: 4,
    baseHp: 1000, baseDamage: 110, baseArmor: 22, attackSpeed: 1.9, moveSpeed: 72,
    attackRange: 34, radius: 15, isFlying: false, abilityName: 'Chest Snap',
    abilityDesc: 'Lunges with a terrifying bite, dealing heavy damage and briefly stunning the target.',
    unlockAbilityName: 'Treasure Trap', unlockAbilityDesc: 'Chest Snap can stun a second adjacent enemy.',
    abilityType: 'cleave', abilityCooldown: 5.0, archetype: 'mimic',
    palette: { primary: '#92400e', secondary: '#451a03', accent: '#fbbf24', skin: '#f59e0b', weapon: '#fde68a', glow: '#facc15' },
    evoNames: ['Disguise Chest', 'Hungry Mimic', 'Mimic Overlord'],
    evoNotes: ['Treasure chest with hidden mouth and sharp teeth.', 'Hungry mimic with tooth-lined lid and clawed corners.', 'Enormous treasure mimic with ornate gold armour and monstrous jaw.'],
    synergyTags: ['construct', 'ambush', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'ram_stampede', name: 'Ram Stampede', rarity: 'epic', role: 'Frontline', lane: 'frontline',
    attackType: 'melee', targetPriority: 'cluster', baseQuantity: 1, maxQuantity: 5,
    baseHp: 980, baseDamage: 96, baseArmor: 24, attackSpeed: 1.8, moveSpeed: 92,
    attackRange: 36, radius: 15, isFlying: false, abilityName: 'Stampede Charge',
    abilityDesc: 'Charges through the enemy formation, knocking units aside and creating space for allies.',
    unlockAbilityName: 'Thunder Stampede', unlockAbilityDesc: 'Stampede Charge travels farther and leaves a damaging shockwave.',
    abilityType: 'quake_slam', abilityCooldown: 5.7, archetype: 'ram',
    palette: { primary: '#d6d3d1', secondary: '#78350f', accent: '#facc15', skin: '#fef3c7', weapon: '#a16207', glow: '#fde68a' },
    evoNames: ['Ram Kid', 'Thunder Ram', 'Stampede King'],
    evoNotes: ['Young ram with small curled horns.', 'Thunder ram with larger horns and golden markings.', 'Armoured stampede king with massive curled horns.'],
    synergyTags: ['vanguard', 'brute', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'giant_hornet', name: 'Giant Hornet', rarity: 'legendary', role: 'Flying', lane: 'flying',
    attackType: 'ranged', targetPriority: 'backline', baseQuantity: 2, maxQuantity: 8,
    baseHp: 920, baseDamage: 108, baseArmor: 16, attackSpeed: 1.6, moveSpeed: 128,
    attackRange: 185, radius: 12, isFlying: true, abilityName: 'Venom Volley',
    abilityDesc: 'Fires a rapid volley of venom stingers, dealing damage and applying poison.',
    unlockAbilityName: 'Queen’s Venom', unlockAbilityDesc: 'Venom Volley fires additional stingers and strengthens its poison.',
    abilityType: 'stinger_burst', abilityCooldown: 4.8, archetype: 'hornet',
    palette: { primary: '#facc15', secondary: '#292524', accent: '#fef08a', skin: '#fbbf24', weapon: '#1f2937', glow: '#fde047' },
    evoNames: ['Hornet Larva', 'Hive Hornet', 'Giant Hornet'],
    evoNotes: ['Young hornet with bright yellow body and small wings.', 'Armoured hive hornet with stronger stingers and dark bands.', 'Giant golden hornet with broad wings and venomous stinger.'],
    synergyTags: ['flying', 'swarm', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'chameleon_trickster', name: 'Chameleon Trickster', rarity: 'epic', role: 'Sniper', lane: 'midline',
    attackType: 'ranged', targetPriority: 'backline', baseQuantity: 2, maxQuantity: 7,
    baseHp: 740, baseDamage: 96, baseArmor: 12, attackSpeed: 1.7, moveSpeed: 112,
    attackRange: 175, radius: 11, isFlying: false, abilityName: 'Mirage Spore',
    abilityDesc: 'Spits a hallucinogenic spore that confuses an enemy and makes it briefly miss its target.',
    unlockAbilityName: 'Illusion Shift', unlockAbilityDesc: 'Mirage Spore briefly camouflages the Chameleon after it strikes.',
    abilityType: 'venom_cloud', abilityCooldown: 4.9, archetype: 'chameleon',
    palette: { primary: '#65a30d', secondary: '#166534', accent: '#bef264', skin: '#d9f99d', weapon: '#84cc16', glow: '#a3e635' },
    evoNames: ['Chameleon', 'Trickster Chameleon', 'Illusion Master'],
    evoNotes: ['Bright-green chameleon with curled tail and large eyes.', 'Trickster chameleon with stronger colour-shifting markings.', 'Illusion master with magical scales and spiralling mirage aura.'],
    synergyTags: ['ambush', 'swift', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'bee_hive_beast', name: 'Bee Hive Beast', rarity: 'epic', role: 'Summoner', lane: 'midline',
    attackType: 'ranged', targetPriority: 'cluster', baseQuantity: 1, maxQuantity: 4,
    baseHp: 780, baseDamage: 92, baseArmor: 18, attackSpeed: 1.7, moveSpeed: 82,
    attackRange: 175, radius: 15, isFlying: false, abilityName: 'Hive Swarm',
    abilityDesc: 'Unleashes a swarm of bees that harass a target area and deal repeated damage.',
    unlockAbilityName: 'Hive Colossus', unlockAbilityDesc: 'Hive Swarm lasts longer and slows enemies caught within its area.',
    abilityType: 'summon_wisp', abilityCooldown: 5.6, archetype: 'bee_hive_beast',
    palette: { primary: '#d97706', secondary: '#292524', accent: '#facc15', skin: '#fde68a', weapon: '#78350f', glow: '#fbbf24' },
    evoNames: ['Hive Grub', 'Hive Guardian', 'Hive Colossus'],
    evoNotes: ['Small golden hive creature with dark bands and tiny wings.', 'Bulky hive guardian with stronger shell armour and buzzing wings.', 'Massive hive colossus covered in golden armour and surrounded by bees.'],
    synergyTags: ['swarm', 'construct', 'monsters'],
  }),
  makePdfReferenceUnit({
    id: 'blood_mosquito', name: 'Blood Mosquito', rarity: 'legendary', role: 'Swarm', lane: 'flying',
    attackType: 'ranged', targetPriority: 'highest_hp_enemy', baseQuantity: 3, maxQuantity: 10,
    baseHp: 620, baseDamage: 88, baseArmor: 10, attackSpeed: 1.9, moveSpeed: 124,
    attackRange: 165, radius: 10, isFlying: true, abilityName: 'Blood Siphon',
    abilityDesc: 'Pierces an enemy and drains life force, restoring a portion of the mosquito’s health.',
    unlockAbilityName: 'Sanguisqueen', unlockAbilityDesc: 'Blood Siphon heals more and briefly weakens enemy attack damage.',
    abilityType: 'venom_cloud', abilityCooldown: 5.0, archetype: 'blood_mosquito',
    palette: { primary: '#be123c', secondary: '#4c0519', accent: '#fb7185', skin: '#fecdd3', weapon: '#881337', glow: '#f43f5e' },
    evoNames: ['Blood Mosquito', 'Drainer Mosquito', 'Sanguisqueen'],
    evoNotes: ['Crimson mosquito with long proboscis and translucent wings.', 'Drainer mosquito with a larger red abdomen and needle.', 'Sanguisqueen with ornate crimson plating and blood aura.'],
    synergyTags: ['flying', 'swarm', 'monsters'],
  }),
];

export const CHARACTER_MAP: Record<string, CharacterDef> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c])
);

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
  critChance: number;
  cooldownScale: number;
} {
  switch (def.role) {
    case 'Tank':
      return { hpScale: 1.94, dmgScale: 1.0, armorBonus: 4, critChance: 0.08, cooldownScale: 1.0 };
    case 'Frontline':
      return { hpScale: 1.92, dmgScale: 1.0, armorBonus: 3, critChance: 0.12, cooldownScale: 1.0 };
    case 'Melee':
      return { hpScale: 1.9, dmgScale: 1.0, armorBonus: 2, critChance: 0.16, cooldownScale: 1.0 };
    case 'Swarm':
      return { hpScale: 1.92, dmgScale: 1.0, armorBonus: 1, critChance: 0.18, cooldownScale: 1.0 };
    case 'Flying':
      return { hpScale: 1.88, dmgScale: 1.0, armorBonus: 2, critChance: 0.16, cooldownScale: 1.0 };
    case 'Healer':
      return { hpScale: 1.84, dmgScale: 1.0, armorBonus: 2, critChance: 0.06, cooldownScale: 1.05 };
    case 'Support':
      return { hpScale: 1.86, dmgScale: 1.0, armorBonus: 2, critChance: 0.1, cooldownScale: 1.0 };
    case 'Summoner':
      return { hpScale: 1.84, dmgScale: 1.0, armorBonus: 2, critChance: 0.12, cooldownScale: 1.05 };
    case 'Engineer':
      return { hpScale: 1.88, dmgScale: 1.0, armorBonus: 4, critChance: 0.14, cooldownScale: 1.0 };
    case 'Mage':
      return { hpScale: 1.84, dmgScale: 1.0, armorBonus: 0, critChance: 0.15, cooldownScale: 1.0 };
    case 'Archer':
    case 'Sniper':
    default:
      return { hpScale: 1.84, dmgScale: 1.0, armorBonus: 0, critChance: 0.2, cooldownScale: 1.0 };
  }
}

/**
 * Classifies every unit into a clear 3-line logical formation:
 * - frontline: Tanks, Frontline, Melee, melee Swarms
 * - midline: Mid-range casters, tactical supports, skirmishers, flying strikers
 * - rearline: Archers, Snipers, backline Mages, Healers, Summoners, siege artillery
 */
export function getUnitCombatLine(def: CharacterDef): CombatLine {
  if (def.lane === 'frontline') return 'frontline';
  if (
    def.role === 'Tank' ||
    def.role === 'Frontline' ||
    (def.attackType === 'melee' && !def.isFlying)
  ) {
    return 'frontline';
  }
  if (
    def.lane === 'midline' ||
    def.lane === 'flying' ||
    def.role === 'Flying' ||
    def.role === 'Support' ||
    def.id === 'plague_thrower' ||
    def.id === 'mech_striker'
  ) {
    return 'midline';
  }
  return 'rearline';
}

export function getCombatLineLabel(line: CombatLine): string {
  if (line === 'frontline') return 'Front Line';
  if (line === 'midline') return 'Mid Line';
  return 'Rear Line';
}

/**
 * Generates meaningful, role-tuned Mastery specializations for each character across Lv.2–Lv.5.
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
        ? '+16% Heal Power & +6% Critical Mend chance.'
        : '+16% Attack Damage & +6% Critical Hit chance.',
      dmgBonusPct: 16,
      critBonus: 0.06,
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
      description: '+22% Max HP, +22% Damage, +8% Crit & -12% Ability Cooldown.',
      hpBonusPct: 22,
      dmgBonusPct: 22,
      critBonus: 0.08,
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
  selectedMasteries?: string[]
) {
  const clamped = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(evoLevel)));
  const tier = def.evolutions[clamped - 1];
  const tuning = getRoleCombatTuning(def);
  const evoArmorBonus = def.baseArmor >= 12 ? (clamped - 1) * 4 : (clamped - 1) * 2;

  const activeMasteries = getActiveMasteriesForUnit(def, clamped, selectedMasteries);
  let masteryHpPct = 0;
  let masteryDmgPct = 0;
  let masteryArmor = 0;
  let masteryAtkSpdPct = 0;
  let masteryMoveSpdPct = 0;
  let masteryCrit = 0;
  let masteryCdrPct = 0;

  for (const m of activeMasteries) {
    masteryHpPct += m.hpBonusPct ?? 0;
    masteryDmgPct += m.dmgBonusPct ?? 0;
    masteryArmor += m.armorBonus ?? 0;
    masteryAtkSpdPct += m.atkSpdBonusPct ?? 0;
    masteryMoveSpdPct += m.moveSpdBonusPct ?? 0;
    masteryCrit += m.critBonus ?? 0;
    masteryCdrPct += m.cooldownReductionPct ?? 0;
  }

  const cdrMult = Math.max(0.55, 1 - masteryCdrPct / 100);
  return {
    hp: Math.round(def.baseHp * tuning.hpScale * tier.hpMult * (1 + masteryHpPct / 100)),
    damage: Math.max(
      6,
      Math.round(def.baseDamage * tuning.dmgScale * tier.dmgMult * (1 + masteryDmgPct / 100))
    ),
    armor: def.baseArmor + tuning.armorBonus + evoArmorBonus + masteryArmor,
    attackSpeed: Number((def.attackSpeed * (1 + masteryAtkSpdPct / 100)).toFixed(2)),
    moveSpeed: Math.round(def.moveSpeed * (1 + masteryMoveSpdPct / 100)),
    critChance: Math.min(0.65, tuning.critChance + (clamped - 1) * 0.025 + masteryCrit),
    abilityCooldown: Number((def.abilityCooldown * tuning.cooldownScale * cdrMult).toFixed(2)),
    scale: tier.scaleMult,
    title: tier.title,
    activeMasteries,
  };
}
