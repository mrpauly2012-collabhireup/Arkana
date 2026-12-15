import {
  CHARACTERS,
  CHARACTER_MAP,
  getActiveMasteriesForUnit,
  getMilestoneMasteryForLevel,
  getUnitStatsForEvo,
} from './roster';
import {
  ArmyState,
  CharacterDef,
  MAX_EVOLUTION_LEVEL,
  RareCampaignCardId,
  RareSpecialKind,
  RewardCard,
  RewardEffect,
  RewardType,
  SquadState,
  StartingFormationOption,
} from './types';

export interface RewardOfferOptions {
  /** Campaign-unlocked rare special cards (retained for API compatibility) */
  unlockedRareCards?: RareCampaignCardId[];
  /** Eligible owned unit IDs (retained for API compatibility) */
  eligibleOwnedUnitIds?: string[];
  /** Per-character Mastery ranks; X2 and Evolve are only eligible at rank 3+. */
  masteryLevels?: Record<string, number>;
  /** Reward types shown on the immediately preceding reward screen (anti-repeat control) */
  recentRewardTypes?: RewardType[];
  /** Retained for API compatibility; reserve recruitment is disabled */
  allowReserveRecruit?: boolean;
  /** Retained for API compatibility */
  allowRecovery?: boolean;
  /** Maximum active squads allowed in formation */
  maxActiveSquads?: number;
}

/**
 * Approved reward probabilities for the established reward pool (Reinforce, Evolve, Squad ×2).
 */
export const UPGRADE_CARD_APPEARANCE_CHANCE = 0.42;
export const MAX_UPGRADE_CARDS_PER_LINEUP = 1;
export const X2_REWARD_APPEARANCE_CHANCE = 0.22;
export const RARE_SPECIAL_APPEARANCE_CHANCE = 0;
export const RESERVE_RECRUIT_APPEARANCE_CHANCE = 0;
export const DEFAULT_MAX_ACTIVE_SQUADS = 6;

/**
 * Configurable X2 Reward Card behaviour: strictly doubles the target squad's exact unit count
 * (only offered when count * 2 <= maxQuantity so displayed "×2" ALWAYS equals actual +count).
 */
export const X2_REWARD_CONFIG = {
  mode: 'double_squad_size' as const,
  respectsMaxCap: true,
  maxPerLineup: 1,
};

const APPROVED_REWARD_TYPES: ReadonlySet<RewardType> = new Set([
  'reinforce',
  'double_squad',
  'evolve',
  'rare_special',
]);

/** Canonical display order so reward cards always appear in a logical, predictable sequence */
export const REWARD_CATEGORY_ORDER: Record<RewardType, number> = {
  reinforce: 0,
  recruit_reserve: 1,
  evolve: 2,
  double_squad: 3,
  rare_special: 4,
};

const AI_NAMES = [
  'NovaStrike',
  'IronCrest',
  'SkyWarden',
  'EmberVane',
  'FrostHelm',
  'ChronoRex',
  'Valkyrion',
  'GaleForge',
];

export function randomAiName(): string {
  return AI_NAMES[Math.floor(Math.random() * AI_NAMES.length)];
}

export function createEmptyArmy(
  owner: 'player' | 'ai',
  name: string,
  rosterIds: string[] = []
): ArmyState {
  return {
    owner,
    name,
    rosterIds: [...rosterIds],
    squads: [],
    activeSynergyIds: [],
    globalHpBonusPct: 0,
    globalDmgBonusPct: 0,
    globalAtkSpdPct: 0,
    startShieldBonus: 0,
  };
}

export function createSquadFromDef(
  def: CharacterDef,
  abilityUnlocked = false,
  startLevel = 1,
  selectedMasteries?: string[]
): SquadState {
  const clampedLv = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(startLevel)));
  const activeMasteries = getActiveMasteriesForUnit(def, clampedLv, selectedMasteries).map((m) => m.id);
  return {
    characterId: def.id,
    unitLevels: Array.from({ length: def.baseQuantity }, () => clampedLv),
    abilityUnlocked: abilityUnlocked || clampedLv >= 2,
    abilityRank: Math.max(1, clampedLv),
    bonusHpPct: 0,
    bonusDmgPct: 0,
    bonusAtkSpdPct: 0,
    masteryIds: activeMasteries,
    unitExp: 0,
  };
}

export function addDraftedCharacter(
  army: ArmyState,
  characterId: string,
  unlockedAbilities?: string[],
  _disableSynergies = true
): ArmyState {
  const def = CHARACTER_MAP[characterId];
  if (!def) return army;
  const startUnlocked = Boolean(unlockedAbilities?.includes(characterId));
  const squads = [...army.squads, createSquadFromDef(def, startUnlocked)];
  // Zero faction synergies or hidden squad combination bonuses
  return { ...army, squads, activeSynergyIds: [] };
}

/**
 * Every draft offer deliberately presents three different tactical choices:
 * one Mage, one ground melee/frontline fighter, and one non-mage ranged attacker.
 * This prevents repeated offers that leave the player without a ranged option.
 */
export function generateDraftOffer(excludeIds: string[]): CharacterDef[] {
  const pool = CHARACTERS.filter((c) => !excludeIds.includes(c.id));
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const mage = shuffled.find((c) => c.role === 'Mage' || c.attackType === 'magic');
  const melee = shuffled.find((c) =>
    c.id !== mage?.id &&
    !c.isFlying &&
    (c.attackType === 'melee' || c.role === 'Tank' || c.role === 'Frontline' || c.role === 'Melee')
  );
  const ranged = shuffled.find((c) =>
    c.id !== mage?.id &&
    !c.isFlying &&
    (c.attackType === 'ranged' || c.attackType === 'laser' || c.role === 'Archer' || c.role === 'Sniper' || c.role === 'Engineer')
  );

  const offer: CharacterDef[] = [];
  for (const choice of [mage, melee, ranged]) {
    if (choice && !offer.some((c) => c.id === choice.id)) offer.push(choice);
  }

  // Defensive fallback for unusual/custom rosters, while keeping all cards unique.
  for (const choice of shuffled) {
    if (offer.length >= 3) break;
    if (!offer.some((c) => c.id === choice.id)) offer.push(choice);
  }
  return offer;
}

/**
 * AI independently drafts 4 balanced roster character IDs using the existing 4x (pick 1 of 3)
 * tactical scoring rules, without immediately deploying all 4 into Round 1.
 */
export function draftAiRosterIds(): string[] {
  // No character definitions remain in the roster.
  return [];
}

/**
 * Draft Mode step-by-step AI draft pick: generates a real 3-card offer excluding
 * already-drafted AI units, chooses the best unit via existing AI tactical scoring,
 * and adds it raw (Level 1, zero upgrades/rewards) to the AI army.
 */
export function pickNextAiDraftUnit(
  aiArmy: ArmyState
): { updatedArmy: ArmyState; pickedDef: CharacterDef } | null {
  const alreadyPicked = aiArmy.squads.map((s) => s.characterId);
  if (alreadyPicked.length >= 4) return null;
  const offer = generateDraftOffer(alreadyPicked);
  if (offer.length === 0) return null;
  const pickedDef = chooseBestAiDraftCard(offer, alreadyPicked);
  const nextArmy = addDraftedCharacter(aiArmy, pickedDef.id);
  return {
    updatedArmy: {
      ...nextArmy,
      rosterIds: nextArmy.squads.map((s) => s.characterId),
    },
    pickedDef,
  };
}

/**
 * Legacy helper preserved for backwards compatibility: drafts a 4-squad AI army directly.
 */
export function draftAiArmy(aiName: string): ArmyState {
  const rosterIds = draftAiRosterIds();
  let army = createEmptyArmy('ai', aiName, rosterIds);
  for (const id of rosterIds) {
    army = addDraftedCharacter(army, id);
  }
  return army;
}

/**
 * Generates 3 starting-formation choices drawn strictly from a team's 4-unit roster
 * before Round 1. Ensures the player chooses their starting formation deliberately rather
 * than auto-deploying all 4 roster units.
 */
export function generateStartingFormationOffer(
  army: ArmyState,
  rosterIds: string[],
  pickStep: number,
  startEvoLevel = 1
): StartingFormationOption[] {
  const validIds = rosterIds.filter((id) => Boolean(CHARACTER_MAP[id]));
  if (validIds.length === 0) return [];

  const deployedIds = new Set(army.squads.map((s) => s.characterId));
  const undeployed = validIds.filter((id) => !deployedIds.has(id));
  const deployed = validIds.filter((id) => {
    if (!deployedIds.has(id)) return false;
    const sq = army.squads.find((s) => s.characterId === id);
    const def = CHARACTER_MAP[id];
    return Boolean(sq && def && sq.unitLevels.length < def.maxQuantity);
  });

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const chosenIds: string[] = [];
  const shuffledUndeployed = shuffle(undeployed);
  const shuffledDeployed = shuffle(deployed);

  if (pickStep === 0 || deployed.length === 0) {
    // First pick: offer 3 distinct units from the 4-unit roster to deploy
    chosenIds.push(...shuffledUndeployed.slice(0, 3));
  } else {
    // Picks 2 & 3: offer a strategic mix of undeployed roster units (up to 2) + deployed reinforce (1)
    // so the player can either broaden their starting formation OR strengthen an existing unit
    chosenIds.push(...shuffledUndeployed.slice(0, 2));
    if (shuffledDeployed.length > 0 && chosenIds.length < 3) {
      chosenIds.push(shuffledDeployed[0]);
    }
    for (const id of [...shuffledUndeployed, ...shuffledDeployed]) {
      if (chosenIds.length >= 3) break;
      if (!chosenIds.includes(id)) chosenIds.push(id);
    }
  }

  // Sort consistently by roster order so the 3 cards feel organised and easy to scan
  const rosterOrder = new Map<string, number>();
  validIds.forEach((id, idx) => rosterOrder.set(id, idx));
  chosenIds.sort((a, b) => (rosterOrder.get(a) ?? 99) - (rosterOrder.get(b) ?? 99));

  return chosenIds.slice(0, 3).map((characterId) => {
    const def = CHARACTER_MAP[characterId]!;
    const existing = army.squads.find((s) => s.characterId === characterId);
    if (!existing) {
      const amount = Math.min(def.baseQuantity, def.maxQuantity);
      return {
        characterId,
        action: 'deploy',
        amount,
        beforeCount: 0,
        afterCount: amount,
        startEvoLevel: Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, startEvoLevel)),
      };
    }
    const beforeCount = existing.unitLevels.length;
    const amount = Math.min(Math.max(2, def.baseQuantity), Math.max(0, def.maxQuantity - beforeCount));
    return {
      characterId,
      action: 'reinforce',
      amount,
      beforeCount,
      afterCount: beforeCount + amount,
      startEvoLevel: Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, startEvoLevel)),
    };
  });
}

/**
 * Applies a chosen starting-formation pick (either deploying a roster unit into the
 * Round 1 formation or reinforcing an already-deployed starting unit).
 */
export function applyStartingFormationPick(
  army: ArmyState,
  option: StartingFormationOption,
  unlockedAbilities?: string[]
): ArmyState {
  const def = CHARACTER_MAP[option.characterId];
  if (!def) return army;
  const evo = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, option.startEvoLevel));
  const nextSquads = army.squads.map((s) => ({ ...s, unitLevels: [...s.unitLevels] }));
  const existing = nextSquads.find((s) => s.characterId === option.characterId);

  if (!existing) {
    const startUnlocked = evo >= 2 || Boolean(unlockedAbilities?.includes(option.characterId));
    nextSquads.push({
      characterId: def.id,
      unitLevels: Array.from({ length: Math.min(option.amount, def.maxQuantity) }, () => evo),
      abilityUnlocked: startUnlocked,
      abilityRank: Math.max(1, evo),
      bonusHpPct: 0,
      bonusDmgPct: 0,
      bonusAtkSpdPct: 0,
    });
  } else {
    const add = Math.min(option.amount, Math.max(0, def.maxQuantity - existing.unitLevels.length));
    for (let i = 0; i < add; i++) {
      existing.unitLevels.push(evo);
    }
  }

  return {
    ...army,
    squads: nextSquads,
    activeSynergyIds: [],
  };
}

/**
 * AI selects 1 starting-formation pick from its own 3-card offer (drawn from its 4-unit roster),
 * preserving balanced frontline -> ranged/magic -> support/flying role priorities.
 */
export function chooseAiStartingFormationPick(
  aiArmy: ArmyState,
  aiRosterIds: string[],
  pickStep: number,
  startEvoLevel = 1
): StartingFormationOption | null {
  const offer = generateStartingFormationOffer(aiArmy, aiRosterIds, pickStep, startEvoLevel);
  if (offer.length === 0) return null;

  const deployedDefs = aiArmy.squads
    .map((s) => CHARACTER_MAP[s.characterId])
    .filter((d): d is CharacterDef => Boolean(d));
  const hasTank = deployedDefs.some((d) => d.role === 'Tank' || d.role === 'Frontline');
  const hasRanged = deployedDefs.some(
    (d) =>
      d.lane === 'backline' ||
      d.lane === 'midline' ||
      d.role === 'Archer' ||
      d.role === 'Mage' ||
      d.role === 'Sniper'
  );
  const hasHealer = deployedDefs.some((d) => d.role === 'Healer' || d.role === 'Support');

  let best = offer[0];
  let bestScore = -999;

  for (const opt of offer) {
    const def = CHARACTER_MAP[opt.characterId];
    if (!def) continue;
    let score = Math.random() * 6;
    if (opt.action === 'deploy') {
      // Strongly prefer deploying a balanced 3-unit starting formation first
      score += 18;
      if (!hasTank && (def.role === 'Tank' || def.role === 'Frontline')) score += 28;
      if (hasTank && !hasRanged && (def.lane === 'backline' || def.lane === 'midline')) score += 24;
      if (!hasHealer && (def.role === 'Healer' || def.role === 'Support')) score += 14;
      if (hasHealer && def.role === 'Healer') score -= 14;
    } else {
      // Reinforcing an already-deployed frontline or carry is also viable
      score += 12 + (def.role === 'Tank' || def.lane === 'backline' ? 6 : 0);
    }
    if (score > bestScore) {
      bestScore = score;
      best = opt;
    }
  }

  return best;
}

function chooseBestAiDraftCard(offer: CharacterDef[], alreadyPicked: string[]): CharacterDef {
  const pickedDefs = alreadyPicked.map((id) => CHARACTER_MAP[id]).filter(Boolean);
  const hasTank = pickedDefs.some((d) => d.role === 'Tank' || d.role === 'Frontline');
  const hasRanged = pickedDefs.some(
    (d) => d.lane === 'backline' || d.lane === 'midline' || d.role === 'Archer' || d.role === 'Mage' || d.role === 'Sniper'
  );
  const hasHealer = pickedDefs.some((d) => d.role === 'Healer' || d.role === 'Support');
  const hasFlying = pickedDefs.some((d) => d.isFlying);

  let best = offer[0];
  let bestScore = -999;

  for (const cand of offer) {
    let score = Math.random() * 6;
    if (!hasTank && (cand.role === 'Tank' || cand.role === 'Frontline')) score += 26;
    if (hasTank && !hasRanged && (cand.lane === 'backline' || cand.lane === 'midline')) score += 22;
    if (!hasHealer && (cand.role === 'Healer' || cand.role === 'Support')) score += 14;
    if (!hasFlying && cand.isFlying) score += 10;
    if (hasHealer && cand.role === 'Healer') score -= 18;

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

/**
 * Semantic signature identifying a reward option so choices within an offer
 * and across sequential post-battle sets are never duplicated.
 */
export function getRewardCardSignature(card: RewardCard): string {
  if (card.type === 'rare_special') {
    return `${card.type}:${card.title}:${card.bonusKind ?? ''}:${card.characterId ?? ''}`;
  }
  return `${card.type}:${card.characterId ?? card.title}`;
}

/**
 * Sorts offered reward cards into a logical, consistent display order.
 * Deterministic tie-breaking by drafted squad order, then title.
 */
export function sortRewardCards(cards: RewardCard[], army: ArmyState): RewardCard[] {
  const squadRank = new Map<string, number>();
  const displayOrder = army.rosterIds?.length
    ? [...army.rosterIds, ...army.squads.map((sq) => sq.characterId).filter((id) => !army.rosterIds!.includes(id))]
    : army.squads.map((sq) => sq.characterId);
  displayOrder.forEach((characterId, idx) => {
    if (!squadRank.has(characterId)) squadRank.set(characterId, idx);
  });

  return [...cards].sort((a, b) => {
    const typeDiff = REWARD_CATEGORY_ORDER[a.type] - REWARD_CATEGORY_ORDER[b.type];
    if (typeDiff !== 0) return typeDiff;

    const sqA = a.characterId ? (squadRank.get(a.characterId) ?? 99) : 99;
    const sqB = b.characterId ? (squadRank.get(b.characterId) ?? 99) : 99;
    if (sqA !== sqB) return sqA - sqB;

    return a.title.localeCompare(b.title);
  });
}

/**
 * Validates that a reward card belongs to the approved pool and can actually be applied
 * to the player's current army or eligible owned reserve collection with ZERO misleading quantities.
 */
export function isRewardCardValidForArmy(
  army: ArmyState,
  card: RewardCard,
  _maxActiveSquads = DEFAULT_MAX_ACTIVE_SQUADS
): boolean {
  if (!APPROVED_REWARD_TYPES.has(card.type)) return false;
  if (card.type === 'rare_special') {
    const bonusKind = card.effect?.bonusKind ?? card.bonusKind;
    if (bonusKind === 'war_drums') return army.globalAtkSpdPct < 40;
    if (bonusKind === 'battle_hardened') return army.globalHpBonusPct < 40;
    if (bonusKind === 'deadly_precision') return army.globalDmgBonusPct < 40;
    return false;
  }
  if (!card.characterId) return false;

  const sq = army.squads.find((s) => s.characterId === card.characterId);
  const def = CHARACTER_MAP[card.characterId];
  if (!def) return false;

  if (card.type === 'reinforce') {
    // Every one of the four drafted units can be offered, including a unit not yet deployed.
    if (!sq && !army.rosterIds?.includes(card.characterId)) return false;
    const count = sq?.unitLevels.length ?? 0;
    // Match the character's normal squad size, with a minimum +2 batch, reduced only by the remaining cap.
    const expectedAdd = Math.min(def.baseQuantity === 1 ? 1 : Math.max(2, def.baseQuantity), Math.max(0, def.maxQuantity - count));
    const requested = card.effect?.addCount ?? card.amount ?? expectedAdd;
    return expectedAdd >= 1 && requested === expectedAdd;
  }

  if (!sq || sq.unitLevels.length === 0) return false;
  const count = sq.unitLevels.length;
  if (card.type === 'double_squad') {
    // Strictly require exact 2× doubling without cap truncation so "Name ×2" is NEVER misleading
    return def.baseQuantity !== 1 && count >= 1 && count * 2 <= def.maxQuantity;
  }
  if (card.type === 'evolve') {
    const minEvo = Math.min(...sq.unitLevels);
    return minEvo < MAX_EVOLUTION_LEVEL;
  }

  return false;
}

/**
 * Generates 3 strictly valid, unique reward cards spanning deployed squads AND eligible
 * owned/reserve collection units, with rebalanced frequencies and anti-repeat protection.
 */
export function generateRewardOffer(
  army: ArmyState,
  round: number,
  stepIdx = 0,
  excludeSignatures?: Set<string>,
  options?: RewardOfferOptions
): RewardCard[] {
  return generateSingleRewardSet(army, round, stepIdx, excludeSignatures, options);
}

export function generateRewardSets(
  army: ArmyState,
  round: number,
  options?: RewardOfferOptions
): [RewardCard[], RewardCard[], RewardCard[]] {
  const used = new Set<string>();
  const recent: RewardType[] = [...(options?.recentRewardTypes ?? [])];

  const set1 = generateSingleRewardSet(army, round, 0, used, { ...options, recentRewardTypes: recent });
  set1.forEach((c) => used.add(getRewardCardSignature(c)));

  const set2 = generateSingleRewardSet(army, round, 1, used, {
    ...options,
    recentRewardTypes: set1.map((c) => c.type),
  });
  set2.forEach((c) => used.add(getRewardCardSignature(c)));

  const set3 = generateSingleRewardSet(army, round, 2, used, {
    ...options,
    recentRewardTypes: set2.map((c) => c.type),
  });
  return [set1, set2, set3];
}

function buildValidRewardCandidates(
  army: ArmyState,
  setIdx: number,
  options?: RewardOfferOptions
): RewardCard[] {
  const candidates: RewardCard[] = [];
  const maxActiveSquads = options?.maxActiveSquads ?? DEFAULT_MAX_ACTIVE_SQUADS;
  // Reward choices rotate across all four drafted team units, not only the squads deployed so far.
  const rosterIds = army.rosterIds?.length
    ? army.rosterIds
    : army.squads.map((sq) => sq.characterId);
  const candidateIds = Array.from(new Set([...rosterIds, ...army.squads.map((sq) => sq.characterId)]));
  const shuffledUnitIds = [...candidateIds].sort(() => Math.random() - 0.5);

  for (const characterId of shuffledUnitIds) {
    const def = CHARACTER_MAP[characterId];
    if (!def) continue;
    const sq = army.squads.find((s) => s.characterId === characterId);
    const count = sq?.unitLevels.length ?? 0;
    const maxEvo = sq?.unitLevels.length ? Math.max(...sq.unitLevels) : 1;
    const minEvo = sq?.unitLevels.length ? Math.min(...sq.unitLevels) : 1;

    // 1. REINFORCE: show drafted units even when they are not deployed yet.
    // Reinforcement quantity follows that character's normal base squad size, with +2 minimum.
    // Near the squad cap, offer exactly the remaining space rather than hiding Reinforce altogether.
    const reinforceAmount = def.baseQuantity === 1 ? 1 : Math.max(2, def.baseQuantity);
    const add = Math.min(reinforceAmount, Math.max(0, def.maxQuantity - count));
    if (add >= 1) {
      const effect: RewardEffect = {
        type: 'reinforce',
        characterId: def.id,
        addCount: add,
        amount: add,
      };
      candidates.push({
        id: `reinf_${def.id}_${setIdx}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'reinforce',
        categoryLabel: 'Reinforce',
        affectedName: def.name,
        title: `+${add} ${def.name}`,
        subtitle: `Add ${add} Lv.1 ${def.role}${add === 1 ? '' : 's'}`,
        description: sq
          ? `Add ${add} new Level 1 ${def.name} fighter${add === 1 ? '' : 's'} directly into your formation.`
          : `Deploy ${add} Level 1 ${def.name} reinforcements from your four drafted team units.`,
        characterId: def.id,
        rarity: 'common',
        beforeText: `${count} Units`,
        afterText: `${count + add} Units`,
        currentEvoLevel: maxEvo,
        previewEvoLevel: 1,
        amount: add,
        effect,
      });
    }

    // Undeployed roster characters can be brought into the active army via Reinforce.
    if (!sq) continue;

    // Mastery rank is tracked separately from unit evolution and combat specialisations.
    const masteryLevel = options?.masteryLevels?.[def.id] ?? 1;

    // 2. SQUAD MULTIPLIER (strictly exact 2× doubling; NEVER offered if cap would truncate it)
    if (masteryLevel >= 3 && def.baseQuantity !== 1 && count >= 1 && count * 2 <= def.maxQuantity) {
      const gain = count;
      const effect: RewardEffect = {
        type: 'double_squad',
        characterId: def.id,
        addCount: gain,
        amount: gain,
      };
      candidates.push({
        id: `dbl_${def.id}_${setIdx}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'double_squad',
        categoryLabel: 'Squad Multiplier',
        affectedName: def.name,
        title: `${def.name} ×2`,
        subtitle: 'Double Squad Size',
        description: `Double your ${def.name} squad by adding +${gain} reinforcements.`,
        characterId: def.id,
        rarity: 'epic',
        beforeText: `${count} Units`,
        afterText: `${count * 2} Units`,
        currentEvoLevel: maxEvo,
        previewEvoLevel: maxEvo,
        amount: gain,
        effect,
      });
    }

    // Evolve reward eligibility is character-specific and begins at Mastery Rank 3.
    if (minEvo < MAX_EVOLUTION_LEVEL && masteryLevel >= 3) {
      const fromEvo = maxEvo < MAX_EVOLUTION_LEVEL ? maxEvo : minEvo;
      const nextPreview = Math.min(MAX_EVOLUTION_LEVEL, fromEvo + 1);
      const nextTierTitle = def.evolutions[nextPreview - 1].title;
      const milestone = getMilestoneMasteryForLevel(def, nextPreview, sq.masteryIds);
      const affectedCount = sq.unitLevels.filter((lv) => lv < MAX_EVOLUTION_LEVEL).length;
      const effect: RewardEffect = {
        type: 'evolve',
        characterId: def.id,
        fromLevel: fromEvo,
        toLevel: nextPreview,
        affectedCount,
        masteryId: milestone?.id,
        masteryName: milestone?.name,
        masteryDesc: milestone?.description,
      };
      const description = milestone
        ? `Lv.${fromEvo} → Lv.${nextPreview} · Unlocks Combat Specialisation ${milestone.name}: ${milestone.description}`
        : `Evolve ${def.name} from Lv.${fromEvo} to Lv.${nextPreview} (${nextTierTitle}).`;

      candidates.push({
        id: `evo_${def.id}_${setIdx}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'evolve',
        categoryLabel: 'Evolve',
        affectedName: def.name,
        title: `${def.name} UP!`,
        subtitle: `Lv.${fromEvo} → Lv.${nextPreview}${milestone ? ` · ${milestone.name}` : ''}`,
        description,
        characterId: def.id,
        rarity: nextPreview >= 4 ? 'legendary' : nextPreview >= 3 ? 'epic' : 'rare',
        beforeText: `Lv.${fromEvo}`,
        afterText: `Lv.${nextPreview}`,
        currentEvoLevel: fromEvo,
        previewEvoLevel: nextPreview,
        masteryName: milestone?.name,
        masteryDesc: milestone?.description,
        effect,
      });
    }

  }

  return candidates.filter((c) => isRewardCardValidForArmy(army, c, maxActiveSquads));
}

function buildEmergencyArmyRewardCandidates(army: ArmyState, setIdx: number): RewardCard[] {
  const candidates: RewardCard[] = [];
  const percentOptions: Array<{
    kind: RareSpecialKind;
    current: number;
    title: string;
    category: string;
    subtitle: string;
    description: string;
  }> = [
    {
      kind: 'war_drums',
      current: army.globalAtkSpdPct,
      title: 'War Drums',
      category: 'Army Training',
      subtitle: '+8% Attack Speed',
      description: 'Train the entire army to attack 8% faster.',
    },
    {
      kind: 'battle_hardened',
      current: army.globalHpBonusPct,
      title: 'Battle Hardened',
      category: 'Army Training',
      subtitle: '+8% Max Health',
      description: 'Increase the maximum health of every unit in your army by 8%.',
    },
    {
      kind: 'deadly_precision',
      current: army.globalDmgBonusPct,
      title: 'Deadly Precision',
      category: 'Army Training',
      subtitle: '+8% Attack Damage',
      description: 'Increase the attack damage of every unit in your army by 8%.',
    },
  ];

  for (const option of percentOptions) {
    const amount = Math.min(8, Math.max(0, 40 - option.current));
    if (amount <= 0) continue;
    candidates.push({
      id: `army_${option.kind}_${setIdx}`,
      type: 'rare_special',
      categoryLabel: option.category,
      affectedName: 'Entire Army',
      title: option.title,
      subtitle: option.subtitle.replace('8%', `${amount}%`),
      description: option.description.replace('8%', `${amount}%`),
      rarity: 'epic',
      beforeText: `+${option.current}%`,
      afterText: `+${option.current + amount}%`,
      bonusKind: option.kind,
      amount,
      effect: { type: 'rare_special', bonusKind: option.kind, amount },
    });
  }

  return candidates.filter((card) => isRewardCardValidForArmy(army, card));
}

function generateSingleRewardSet(
  army: ArmyState,
  round: number,
  setIdx: number,
  excludeSignatures?: Set<string>,
  options?: RewardOfferOptions
): RewardCard[] {
  const maxActiveSquads = options?.maxActiveSquads ?? DEFAULT_MAX_ACTIVE_SQUADS;
  const allCandidates = buildValidRewardCandidates(army, setIdx, options);
  if (allCandidates.length < 3) {
    const emergencyCandidates = buildEmergencyArmyRewardCandidates(army, setIdx);
    const missingSlots = 3 - allCandidates.length;
    const start = emergencyCandidates.length > 0 ? setIdx % emergencyCandidates.length : 0;
    for (let i = 0; i < emergencyCandidates.length && allCandidates.length < 3; i++) {
      const candidate = emergencyCandidates[(start + i) % emergencyCandidates.length];
      if (!allCandidates.some((existing) => getRewardCardSignature(existing) === getRewardCardSignature(candidate))) {
        allCandidates.push(candidate);
      }
    }
  }
  if (allCandidates.length === 0) return [];

  const recentSet = new Set<RewardType>(options?.recentRewardTypes ?? []);

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const pickFreshFirst = (pool: RewardCard[]): RewardCard[] => {
    if (!excludeSignatures || excludeSignatures.size === 0) return shuffle(pool);
    const fresh = pool.filter((c) => !excludeSignatures.has(getRewardCardSignature(c)));
    const stale = pool.filter((c) => excludeSignatures.has(getRewardCardSignature(c)));
    return [...shuffle(fresh), ...shuffle(stale)];
  };

  const reinforcePool = pickFreshFirst(allCandidates.filter((c) => c.type === 'reinforce'));
  const evolvePool = pickFreshFirst(allCandidates.filter((c) => c.type === 'evolve'));
  const x2Pool = pickFreshFirst(allCandidates.filter((c) => c.type === 'double_squad'));

  const chosen: RewardCard[] = [];
  const chosenSigs = new Set<string>();
  const countOfType = (type: RewardType) => chosen.filter((c) => c.type === type).length;

  const tryAdd = (cand: RewardCard | undefined, allowSameChar = false): boolean => {
    if (!cand || chosen.length >= 3) return false;
    if (!isRewardCardValidForArmy(army, cand, maxActiveSquads)) return false;
    const sig = getRewardCardSignature(cand);
    if (chosenSigs.has(sig)) return false;
    if (cand.type === 'evolve' && countOfType('evolve') >= MAX_UPGRADE_CARDS_PER_LINEUP) return false;
    if (cand.type === 'double_squad' && countOfType('double_squad') >= X2_REWARD_CONFIG.maxPerLineup) return false;
    if (
      !allowSameChar &&
      cand.characterId &&
      chosen.some((x) => x.characterId === cand.characterId)
    ) {
      return false;
    }
    chosen.push(cand);
    chosenSigs.add(sig);
    return true;
  };

  const pickDistinctFrom = (pool: RewardCard[]): RewardCard | undefined =>
    pool.find((c) => !chosen.some((x) => x.characterId && x.characterId === c.characterId)) ??
    pool[0];

  // Mastery Rank 3 unlocks Evolve; higher ranks improve its random appearance chance.
  const highestEvolveMastery = Math.max(1, ...evolvePool.map((card) => options?.masteryLevels?.[card.characterId ?? ''] ?? 1));
  const evolveChance = Math.min(0.58, UPGRADE_CARD_APPEARANCE_CHANCE + Math.max(0, highestEvolveMastery - 3) * 0.08);
  if (evolvePool.length > 0 && Math.random() < evolveChance) {
    tryAdd(pickDistinctFrom(evolvePool));
  }

  // 2. Squad ×2 (~22% chance, blocked on Round 1 step 0 & consecutive screens, strictly exact 2×)
  const highestX2Mastery = Math.max(1, ...x2Pool.map((card) => options?.masteryLevels?.[card.characterId ?? ''] ?? 1));
  const x2Chance = Math.min(0.38, X2_REWARD_APPEARANCE_CHANCE + Math.max(0, highestX2Mastery - 3) * 0.08);
  const allowX2Now =
    x2Pool.length > 0 && !(round <= 1 && setIdx === 0) && !recentSet.has('double_squad');
  if (allowX2Now && chosen.length < 3 && Math.random() < x2Chance) {
    tryAdd(pickDistinctFrom(x2Pool));
  }

  // Every reward screen should offer at least one Reinforce choice when any drafted unit can grow.
  // The fresh-first pool naturally rotates between the four drafted characters across reward steps.
  if (reinforcePool.length > 0 && chosen.length < 3) {
    tryAdd(reinforcePool[0], true);
  }

  // 3. Fill remaining core slots cleanly with approved Reinforce -> Evolve -> Squad ×2 (distinct squads first)
  for (const pool of [reinforcePool, evolvePool, x2Pool]) {
    for (const cand of pool) {
      if (chosen.length >= 3) break;
      tryAdd(cand, false);
    }
  }

  // Secondary pass allowing same character with a distinct approved reward type if needed
  for (const pool of [reinforcePool, evolvePool, x2Pool]) {
    for (const cand of pool) {
      if (chosen.length >= 3) break;
      tryAdd(cand, true);
    }
  }

  // Final pass over remaining valid approved candidates (no invented/placeholder fallbacks)
  if (chosen.length < 3) {
    for (const cand of pickFreshFirst(allCandidates)) {
      if (chosen.length >= 3) break;
      const sig = getRewardCardSignature(cand);
      if (!chosenSigs.has(sig) && isRewardCardValidForArmy(army, cand, maxActiveSquads)) {
        chosen.push(cand);
        chosenSigs.add(sig);
      }
    }
  }

  return sortRewardCards(chosen, army);
}

function syncSquadMasteriesForLevel(sq: SquadState, def: CharacterDef, extraMasteryId?: string): void {
  const topEvo = Math.min(MAX_EVOLUTION_LEVEL, Math.max(1, ...sq.unitLevels));
  const permanentCardLevel = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, sq.cardLevel ?? 1));
  const current = new Set(sq.masteryIds ?? []);
  if (extraMasteryId) current.add(extraMasteryId);
  const resolved = getActiveMasteriesForUnit(def, permanentCardLevel, Array.from(current)).map((m) => m.id);
  sq.masteryIds = Array.from(new Set(resolved));
  if (topEvo >= 2) {
    sq.abilityUnlocked = true;
  }
  sq.abilityRank = Math.max(sq.abilityRank, Math.min(MAX_EVOLUTION_LEVEL, topEvo));
}

/**
 * Applies a chosen reward card to an army using its single authoritative RewardEffect payload.
 * Guarantees 100% parity between displayed reward card text and actual army modification.
 */
export function applyRewardToArmy(
  army: ArmyState,
  card: RewardCard,
  overrideTargetCharacterId?: string
): ArmyState {
  const next: ArmyState = {
    ...army,
    rosterIds: army.rosterIds ? [...army.rosterIds] : undefined,
    activeSynergyIds: [],
    squads: army.squads.map((s) => ({
      ...s,
      unitLevels: [...s.unitLevels],
      masteryIds: s.masteryIds ? [...s.masteryIds] : [],
      unitExp: s.unitExp ?? 0,
    })),
  };

  const eff = card.effect;
  const targetCharId = overrideTargetCharacterId ?? eff?.characterId ?? card.characterId;

  if (card.type === 'reinforce' && targetCharId) {
    const sq = next.squads.find((s) => s.characterId === targetCharId);
    const def = CHARACTER_MAP[targetCharId];
    if (sq && def) {
      const requested = eff?.addCount ?? card.amount ?? (def.baseQuantity === 1 ? 1 : Math.max(2, def.baseQuantity));
      const add = Math.min(requested, Math.max(0, def.maxQuantity - sq.unitLevels.length));
      for (let i = 0; i < add; i++) sq.unitLevels.push(1);
    } else if (def && next.rosterIds?.includes(targetCharId)) {
      // Deploy a drafted-but-not-yet-active team unit through its Reinforce card.
      const add = Math.min(
        eff?.addCount ?? card.amount ?? (def.baseQuantity === 1 ? 1 : Math.max(2, def.baseQuantity)),
        def.maxQuantity
      );
      if (add > 0) {
        next.squads.push({
          characterId: def.id,
          unitLevels: Array.from({ length: add }, () => 1),
          cardLevel: next.rosterCardLevels?.[targetCharId] ?? 1,
          masteryIds: [...(next.rosterMasteryIds?.[targetCharId] ?? [])],
          statUpgrades: next.rosterStatUpgrades?.[targetCharId] ?? { health: 0, attack: 0, defence: 0 },
          abilityUnlocked: false,
          abilityRank: 1,
          bonusHpPct: 0,
          bonusDmgPct: 0,
          bonusAtkSpdPct: 0,
          masteryIds: [],
          unitExp: 0,
        });
      }
    }
  } else if (card.type === 'double_squad' && targetCharId && CHARACTER_MAP[targetCharId]?.baseQuantity !== 1) {
    const sq = next.squads.find((s) => s.characterId === targetCharId);
    const def = CHARACTER_MAP[targetCharId];
    if (sq && def) {
      const exactDoubleAdd = eff?.addCount ?? sq.unitLevels.length;
      const add = Math.max(0, Math.min(exactDoubleAdd, def.maxQuantity - sq.unitLevels.length));
      for (let i = 0; i < add; i++) sq.unitLevels.push(1);
    }
  } else if (card.type === 'evolve' && targetCharId) {
    const sq = next.squads.find((s) => s.characterId === targetCharId);
    const def = CHARACTER_MAP[targetCharId];
    if (sq && def) {
      sq.unitLevels = sq.unitLevels.map((lv) => Math.min(MAX_EVOLUTION_LEVEL, lv + 1));
      syncSquadMasteriesForLevel(sq, def, eff?.masteryId);
    }
  } else if (card.type === 'rare_special') {
    const bonusKind = eff?.bonusKind ?? card.bonusKind;
    const amt = eff?.amount ?? card.amount ?? 1;
    if (bonusKind === 'war_drums') {
      next.globalAtkSpdPct = Math.min(40, next.globalAtkSpdPct + amt);
    } else if (bonusKind === 'battle_hardened') {
      next.globalHpBonusPct = Math.min(40, next.globalHpBonusPct + amt);
    } else if (bonusKind === 'deadly_precision') {
      next.globalDmgBonusPct = Math.min(40, next.globalDmgBonusPct + amt);
    } else if (bonusKind === 'vanguard_reinforce') {
      const perSquad = Math.max(1, amt);
      for (const sq of next.squads) {
        const def = CHARACTER_MAP[sq.characterId];
        if (!def) continue;
        const add = Math.min(perSquad, def.maxQuantity - sq.unitLevels.length);
        for (let i = 0; i < add; i++) sq.unitLevels.push(1);
      }
    } else if (bonusKind === 'ascend_all') {
      const picksPerSquad = Math.max(1, amt);
      for (const sq of next.squads) {
        const def = CHARACTER_MAP[sq.characterId];
        for (let n = 0; n < picksPerSquad; n++) {
          let lowestIdx = -1;
          let lowestLv: number = MAX_EVOLUTION_LEVEL;
          sq.unitLevels.forEach((lv, idx) => {
            if (lv < lowestLv) {
              lowestLv = lv;
              lowestIdx = idx;
            }
          });
          if (lowestIdx >= 0) {
            sq.unitLevels[lowestIdx] = Math.min(MAX_EVOLUTION_LEVEL, sq.unitLevels[lowestIdx] + 1);
          }
        }
        if (def) syncSquadMasteriesForLevel(sq, def);
      }
    }
  }

  return next;
}

/**
 * Pure simulation preview helper verifying exact army deltas before applying a reward card.
 */
export function previewRewardOutcome(
  army: ArmyState,
  card: RewardCard,
  overrideTargetCharacterId?: string
): {
  nextArmy: ArmyState;
  totalUnitsDelta: number;
  targetUnitsBefore: number;
  targetUnitsAfter: number;
  targetTopLevelBefore: number;
  targetTopLevelAfter: number;
  shieldDelta: number;
} {
  const targetId = overrideTargetCharacterId ?? card.effect?.characterId ?? card.characterId;
  const beforeSq = targetId ? army.squads.find((s) => s.characterId === targetId) : undefined;
  const nextArmy = applyRewardToArmy(army, card, overrideTargetCharacterId);
  const afterSq = targetId ? nextArmy.squads.find((s) => s.characterId === targetId) : undefined;

  return {
    nextArmy,
    totalUnitsDelta: getTotalUnitCount(nextArmy) - getTotalUnitCount(army),
    targetUnitsBefore: beforeSq ? beforeSq.unitLevels.length : 0,
    targetUnitsAfter: afterSq ? afterSq.unitLevels.length : 0,
    targetTopLevelBefore: beforeSq ? Math.max(1, ...beforeSq.unitLevels) : 0,
    targetTopLevelAfter: afterSq ? Math.max(1, ...afterSq.unitLevels) : 0,
    shieldDelta: 0,
  };
}

export interface SquadRoundDelta {
  unitDelta: number;
  evoDelta: number;
  newlyUnlockedTrait: boolean;
  isNewSquad: boolean;
  badges: string[];
}

export interface RoundArmyChangeSummary {
  totalUnitsDelta: number;
  shieldDelta: number;
  pickedCards: RewardCard[];
  squadDeltas: Record<string, SquadRoundDelta>;
}

/**
 * Selects a SINGLE visible reward card for the Enemy AI during between-round progression
 * using the exact same reward pool rules and anti-repeat controls as the player.
 */
export function pickNextAiRewardCard(
  aiArmy: ArmyState,
  round: number,
  stepIdx: number,
  usedSigs: Set<string>,
  storySmartness?: number,
  recentRewardTypes?: RewardType[]
): { updatedArmy: ArmyState; pickedCard: RewardCard } | null {
  const options = generateRewardOffer(aiArmy, round, stepIdx, usedSigs, {
    allowReserveRecruit: false,
    maxActiveSquads: DEFAULT_MAX_ACTIVE_SQUADS,
    recentRewardTypes,
  });
  if (options.length === 0) return null;
  options.forEach((c) => usedSigs.add(getRewardCardSignature(c)));

  let chosen: RewardCard;
  if (storySmartness !== undefined && Math.random() > storySmartness) {
    chosen = options[Math.floor(Math.random() * options.length)];
  } else {
    const hasHealer = aiArmy.squads.some((s) => CHARACTER_MAP[s.characterId]?.role === 'Healer');
    const hasTank = aiArmy.squads.some((s) => CHARACTER_MAP[s.characterId]?.role === 'Tank');
    let best = options[0];
    let bestVal = -1;
    for (const c of options) {
      let val = Math.random() * 6;
      if (c.type === 'evolve') val += 30;
      if (c.type === 'double_squad') val += 28;
      if (c.type === 'rare_special') val += 26;
      if (c.type === 'reinforce') val += 22;
      if (c.type === 'recruit_reserve' && c.characterId) {
        const def = CHARACTER_MAP[c.characterId];
        val += 23;
        if (def && !hasTank && def.role === 'Tank') val += 10;
        if (def && !hasHealer && def.role === 'Healer') val += 8;
      }
      if (val > bestVal) {
        bestVal = val;
        best = c;
      }
    }
    chosen = best;
  }

  return {
    updatedArmy: applyRewardToArmy(aiArmy, chosen),
    pickedCard: chosen,
  };
}

/**
 * Computes exact, accurate round-over-round changes between the previous round's army
 * and the newly upgraded army so players can inspect every new unit, evolution, and shield gain.
 */
export function computeRoundArmyChanges(
  prevArmy: ArmyState,
  nextArmy: ArmyState,
  pickedCards: RewardCard[]
): RoundArmyChangeSummary {
  const prevTotal = getTotalUnitCount(prevArmy);
  const nextTotal = getTotalUnitCount(nextArmy);
  const shieldDelta = 0;
  const squadDeltas: Record<string, SquadRoundDelta> = {};

  for (const sq of nextArmy.squads) {
    const prevSq = prevArmy.squads.find((s) => s.characterId === sq.characterId);
    const prevCount = prevSq ? prevSq.unitLevels.length : 0;
    const nextCount = sq.unitLevels.length;
    const prevMaxEvo = prevSq ? Math.max(1, ...prevSq.unitLevels) : 1;
    const nextMaxEvo = Math.max(1, ...sq.unitLevels);
    const prevAvgEvo = prevSq
      ? prevSq.unitLevels.reduce((s, lv) => s + lv, 0) / Math.max(1, prevSq.unitLevels.length)
      : 1;
    const nextAvgEvo = sq.unitLevels.reduce((s, lv) => s + lv, 0) / Math.max(1, sq.unitLevels.length);

    const isNewSquad = !prevSq;
    const unitDelta = nextCount - prevCount;
    const evoDelta = Math.max(0, nextMaxEvo - prevMaxEvo);
    const anyUnitEvolved = evoDelta > 0 || nextAvgEvo > prevAvgEvo + 0.01;
    const newlyUnlockedTrait = sq.abilityUnlocked && !(prevSq?.abilityUnlocked ?? false);

    const badges: string[] = [];
    if (isNewSquad) badges.push('NEW SQUAD');
    if (unitDelta > 0) badges.push(`+${unitDelta} ${unitDelta === 1 ? 'Unit' : 'Units'}`);
    if (evoDelta > 0) badges.push(`Lv.${prevMaxEvo}→${nextMaxEvo}`);
    else if (anyUnitEvolved) badges.push('Evolved');
    if (newlyUnlockedTrait) badges.push('Trait Unlocked');

    if (badges.length > 0) {
      squadDeltas[sq.characterId] = {
        unitDelta,
        evoDelta,
        newlyUnlockedTrait,
        isNewSquad,
        badges,
      };
    }
  }

  return {
    totalUnitsDelta: nextTotal - prevTotal,
    shieldDelta,
    pickedCards: [...pickedCards],
    squadDeltas,
  };
}

/**
 * AI receives the exact same 3 sequential 1-of-3 reward selections after each battle
 * so progression stays balanced and competitive across all rounds.
 */
export function upgradeAiArmyBetweenRounds(aiArmy: ArmyState, round: number): ArmyState {
  let current = aiArmy;
  const used = new Set<string>();

  for (let step = 0; step < 3; step++) {
    const picked = pickNextAiRewardCard(current, round, step, used);
    if (!picked) break;
    current = picked.updatedArmy;
  }

  return current;
}

export function getTotalUnitCount(army: ArmyState): number {
  return army.squads.reduce((sum, sq) => sum + sq.unitLevels.length, 0);
}

/**
 * Computes effective combat stats for a squad's lead/highest-tier unit including
 * actual squad stat surges and army-wide bonuses (zero hidden synergies).
 */
export function computeSquadEffectiveStats(army: ArmyState, sq: SquadState): {
  hp: number;
  damage: number;
  armor: number;
  topEvo: number;
  evoBreakdown: string;
} {
  const def = CHARACTER_MAP[sq.characterId];
  if (!def) {
    return { hp: 0, damage: 0, armor: 0, topEvo: 1, evoBreakdown: '1×Lv.1' };
  }

  const topEvo = Math.min(MAX_EVOLUTION_LEVEL, Math.max(1, ...sq.unitLevels));
  const stats = getUnitStatsForEvo(def, topEvo, sq.masteryIds, sq.statUpgrades, sq.cardLevel ?? 1);
  const hp = Math.round(
    stats.hp * (1 + army.globalHpBonusPct / 100) * (1 + sq.bonusHpPct / 100)
  );
  const damage = Math.round(
    stats.damage * (1 + army.globalDmgBonusPct / 100) * (1 + sq.bonusDmgPct / 100)
  );

  const counts: Record<number, number> = {};
  for (const lv of sq.unitLevels) counts[lv] = (counts[lv] ?? 0) + 1;
  const evoBreakdown = Object.entries(counts)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .map(([lv, cnt]) => `${cnt}×Lv.${lv}`)
    .join(' · ');

  return { hp, damage, armor: stats.armor, topEvo, evoBreakdown };
}
