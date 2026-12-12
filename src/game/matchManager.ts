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
  MAX_BATTLE_EVOLUTION_LEVEL,
  MAX_EVOLUTION_LEVEL,
  UnitProgressionState,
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
  /** Reward types shown on the immediately preceding reward screen (anti-repeat control) */
  recentRewardTypes?: RewardType[];
  /** Retained for API compatibility; reserve recruitment is disabled */
  allowReserveRecruit?: boolean;
  /** Retained for API compatibility */
  allowRecovery?: boolean;
  /** Maximum active squads allowed in formation */
  maxActiveSquads?: number;
  /** Optional mode-specific evolution ceiling; omitted to preserve the global five-level progression. */
  maxEvolutionLevel?: number;
}

/**
 * Approved reward probabilities for the established reward pool (Reinforce, Evolve, Squad ×2).
 */
export const UPGRADE_CARD_APPEARANCE_CHANCE = 0.42;
export const MAX_UPGRADE_CARDS_PER_LINEUP = 1;
export const X2_REWARD_APPEARANCE_CHANCE = 0.22;
export const RARE_SPECIAL_APPEARANCE_CHANCE = 0;
export const RANDOM_PICK_APPEARANCE_CHANCE = 0.22;
export const RESERVE_RECRUIT_APPEARANCE_CHANCE = 0;
export const DEFAULT_MAX_ACTIVE_SQUADS = 6;

/** Resolve a mode-specific evolution ceiling without changing the global roster progression. */
function resolveEvolutionCap(requested?: number): number {
  return Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.floor(requested ?? MAX_EVOLUTION_LEVEL)));
}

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
  'random_pick',
]);

/** Canonical display order so reward cards always appear in a logical, predictable sequence */
export const REWARD_CATEGORY_ORDER: Record<RewardType, number> = {
  reinforce: 0,
  recruit_reserve: 1,
  evolve: 2,
  double_squad: 3,
  rare_special: 4,
  random_pick: 5,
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
 * Applies persistent player unit-card progression to a deployed army.
 * Card levels 1–3 set the minimum starting battle evolution; card levels 4–5
 * keep the battle form at Level 3 and activate their additional mastery milestones.
 */
export function applyPersistentUnitProgression(
  army: ArmyState,
  unitProgression?: Record<string, UnitProgressionState>
): ArmyState {
  return {
    ...army,
    squads: army.squads.map((sq) => {
      const saved = unitProgression?.[sq.characterId];
      const progressionLevel = Math.max(
        1,
        Math.min(MAX_EVOLUTION_LEVEL, Math.floor(saved?.level ?? 1))
      );
      const startingBattleEvolution = Math.min(MAX_BATTLE_EVOLUTION_LEVEL, progressionLevel);
      return {
        ...sq,
        progressionLevel,
        unitLevels: sq.unitLevels.map((level) =>
          Math.min(MAX_BATTLE_EVOLUTION_LEVEL, Math.max(level, startingBattleEvolution))
        ),
        abilityUnlocked: sq.abilityUnlocked || startingBattleEvolution >= 2,
        abilityRank: Math.min(3, Math.max(sq.abilityRank ?? 1, startingBattleEvolution)),
        masteryIds:
          saved?.selectedMasteries.length
            ? [...saved.selectedMasteries]
            : [...(sq.masteryIds ?? [])],
      };
    }),
  };
}

/**
 * Generates 3 unique random character cards excluding already-drafted character IDs
 * using an unbiased Fisher-Yates shuffle.
 */
export function generateDraftOffer(excludeIds: string[]): CharacterDef[] {
  const pool = CHARACTERS.filter((c) => !excludeIds.includes(c.id));
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 3);
}

/**
 * AI independently drafts 4 balanced roster character IDs using the existing 4x (pick 1 of 3)
 * tactical scoring rules, without immediately deploying all 4 into Round 1.
 */
export function draftAiRosterIds(): string[] {
  const picked: string[] = [];
  for (let step = 0; step < 4; step++) {
    const offer = generateDraftOffer(picked);
    const chosen = chooseBestAiDraftCard(offer, picked);
    picked.push(chosen.id);
  }
  return picked;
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
    const amount = Math.min(2, Math.max(1, def.maxQuantity - beforeCount));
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
  if (card.type === 'random_pick') {
    return card.randomizedReward ? getRewardCardSignature(card.randomizedReward) : card.id;
  }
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
  army.squads.forEach((sq, idx) => squadRank.set(sq.characterId, idx));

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
  _maxActiveSquads = DEFAULT_MAX_ACTIVE_SQUADS,
  maxEvolutionLevel: number = MAX_EVOLUTION_LEVEL
): boolean {
  if (!APPROVED_REWARD_TYPES.has(card.type)) return false;
  if (card.type === 'random_pick') {
    return Boolean(
      card.randomizedReward &&
      card.randomizedReward.type !== 'random_pick' &&
      isRewardCardValidForArmy(army, card.randomizedReward, _maxActiveSquads, maxEvolutionLevel)
    );
  }
  if (!card.characterId) return false;
  const sq = army.squads.find((s) => s.characterId === card.characterId);
  const def = CHARACTER_MAP[card.characterId];
  if (!sq || !def || sq.unitLevels.length === 0) return false;

  const count = sq.unitLevels.length;
  if (card.type === 'reinforce') {
    const requested = card.effect?.addCount ?? card.amount ?? 2;
    const add = Math.min(requested, def.maxQuantity - count);
    return count < def.maxQuantity && add === requested && add >= 1;
  }
  if (card.type === 'double_squad') {
    // Strictly require exact 2× doubling without cap truncation so "Name ×2" is NEVER misleading
    return count >= 1 && count * 2 <= def.maxQuantity;
  }
  if (card.type === 'evolve') {
    const minEvo = Math.min(...sq.unitLevels);
    return minEvo < resolveEvolutionCap(maxEvolutionLevel);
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
  const maxEvolutionLevel = resolveEvolutionCap(options?.maxEvolutionLevel);
  const shuffledSquads = [...army.squads].sort(() => Math.random() - 0.5);

  for (const sq of shuffledSquads) {
    const def = CHARACTER_MAP[sq.characterId];
    if (!def || sq.unitLevels.length === 0) continue;
    const count = sq.unitLevels.length;
    const maxEvo = Math.max(...sq.unitLevels);
    const minEvo = Math.min(...sq.unitLevels);

    // 1. REINFORCE (adds 2 new Level 1 units of the selected squad, or 1 if 1 below cap)
    if (count < def.maxQuantity) {
      const add = Math.min(2, def.maxQuantity - count);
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
        description: `Add ${add} new Level 1 ${def.name} fighter${add === 1 ? '' : 's'} directly into your formation.`,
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

    // 2. SQUAD MULTIPLIER (strictly exact 2× doubling; NEVER offered if cap would truncate it)
    if (count >= 1 && count * 2 <= def.maxQuantity) {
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

    // 3. EVOLVE (evolve eligible units by +1 up to this mode's evolution cap; clearly displays Lv.X → Lv.Y & unlocked Mastery!)
    if (minEvo < maxEvolutionLevel) {
      const fromEvo = maxEvo < maxEvolutionLevel ? maxEvo : minEvo;
      const nextPreview = Math.min(maxEvolutionLevel, fromEvo + 1);
      const nextTierTitle = def.evolutions[nextPreview - 1].title;
      const milestone = getMilestoneMasteryForLevel(def, nextPreview, sq.masteryIds);
      const affectedCount = sq.unitLevels.filter((lv) => lv < maxEvolutionLevel).length;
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
        ? `Lv.${fromEvo} → Lv.${nextPreview} · Unlocks ${milestone.name}: ${milestone.description}`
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

  return candidates.filter((c) => isRewardCardValidForArmy(army, c, maxActiveSquads, maxEvolutionLevel));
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
    if (!isRewardCardValidForArmy(army, cand, maxActiveSquads, options?.maxEvolutionLevel)) return false;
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

  // 1. Evolution (~42% roll, max 1 per lineup)
  if (evolvePool.length > 0 && Math.random() < UPGRADE_CARD_APPEARANCE_CHANCE) {
    tryAdd(pickDistinctFrom(evolvePool));
  }

  // 2. Squad ×2 (~22% chance, blocked on Round 1 step 0 & consecutive screens, strictly exact 2×)
  const allowX2Now =
    x2Pool.length > 0 && !(round <= 1 && setIdx === 0) && !recentSet.has('double_squad');
  if (allowX2Now && chosen.length < 3 && Math.random() < X2_REWARD_APPEARANCE_CHANCE) {
    tryAdd(pickDistinctFrom(x2Pool));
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
      if (!chosenSigs.has(sig) && isRewardCardValidForArmy(army, cand, maxActiveSquads, options?.maxEvolutionLevel)) {
        chosen.push(cand);
        chosenSigs.add(sig);
      }
    }
  }

  // Random Pick is a meta-choice: its hidden payload is selected from the entire valid pool,
  // including eligible cards that did not make the three visible offers.
  const recentRandomPick = recentSet.has('random_pick');
  if (chosen.length > 0 && !recentRandomPick && Math.random() < RANDOM_PICK_APPEARANCE_CHANCE) {
    const freshPool = allCandidates.filter((candidate) =>
      !excludeSignatures?.has(getRewardCardSignature(candidate))
    );
    const unseenPool = (freshPool.length > 0 ? freshPool : allCandidates).filter((candidate) =>
      !chosen.some((visible) => getRewardCardSignature(visible) === getRewardCardSignature(candidate))
    );
    const randomPool = unseenPool.length > 0 ? unseenPool : freshPool.length > 0 ? freshPool : allCandidates;
    const randomizedReward = randomPool[Math.floor(Math.random() * randomPool.length)];
    const randomCard: RewardCard = {
      id: `random_pick_${setIdx}_${Math.random().toString(36).slice(2, 8)}`,
      type: 'random_pick',
      categoryLabel: 'Random Reward',
      affectedName: 'Mystery Reward',
      title: 'Random Pick',
      subtitle: 'Mystery Reward',
      description: 'Receive one random eligible reward from your current army’s full reward pool.',
      rarity: 'epic',
      beforeText: '?',
      afterText: '?',
      randomizedReward,
    };
    const replaceIndex = Math.floor(Math.random() * chosen.length);
    chosen[replaceIndex] = randomCard;
  }

  return sortRewardCards(chosen, army);
}

function syncSquadMasteriesForLevel(sq: SquadState, def: CharacterDef, extraMasteryId?: string): void {
  const topEvo = Math.min(MAX_EVOLUTION_LEVEL, Math.max(1, ...sq.unitLevels));
  const masteryLevel = Math.max(topEvo, sq.progressionLevel ?? 1);
  const current = new Set(sq.masteryIds ?? []);
  if (extraMasteryId) current.add(extraMasteryId);
  const resolved = getActiveMasteriesForUnit(def, masteryLevel, Array.from(current)).map((m) => m.id);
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
  overrideTargetCharacterId?: string,
  maxEvolutionLevel: number = MAX_EVOLUTION_LEVEL
): ArmyState {
  const evolutionCap = resolveEvolutionCap(maxEvolutionLevel);
  if (card.type === 'random_pick') {
    return card.randomizedReward
      ? applyRewardToArmy(army, card.randomizedReward, overrideTargetCharacterId, maxEvolutionLevel)
      : army;
  }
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
      const requested = eff?.addCount ?? card.amount ?? 2;
      const add = Math.max(0, Math.min(requested, def.maxQuantity - sq.unitLevels.length));
      for (let i = 0; i < add; i++) sq.unitLevels.push(1);
    }
  } else if (card.type === 'recruit_reserve' && targetCharId) {
    const def = CHARACTER_MAP[targetCharId];
    const existing = next.squads.find((s) => s.characterId === targetCharId);
    if (def && !existing) {
      const qty = Math.max(1, Math.min(eff?.addCount ?? card.amount ?? def.baseQuantity, def.maxQuantity));
      next.squads.push({
        characterId: def.id,
        unitLevels: Array.from({ length: qty }, () => 1),
        abilityUnlocked: false,
        abilityRank: 1,
        bonusHpPct: 0,
        bonusDmgPct: 0,
        bonusAtkSpdPct: 0,
        masteryIds: [],
        unitExp: 0,
      });
      if (next.rosterIds && !next.rosterIds.includes(def.id)) {
        next.rosterIds.push(def.id);
      }
    }
  } else if (card.type === 'double_squad' && targetCharId) {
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
      sq.unitLevels = sq.unitLevels.map((lv) => Math.min(evolutionCap, lv + 1));
      syncSquadMasteriesForLevel(sq, def, eff?.masteryId);
    }
  } else if (card.type === 'rare_special') {
    const bonusKind = eff?.bonusKind ?? card.bonusKind;
    const amt = eff?.amount ?? card.amount ?? 1;
    if (bonusKind === 'shield') {
      next.startShieldBonus += amt || 160;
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
          let lowestLv: number = evolutionCap;
          sq.unitLevels.forEach((lv, idx) => {
            if (lv < lowestLv) {
              lowestLv = lv;
              lowestIdx = idx;
            }
          });
          if (lowestIdx >= 0) {
            sq.unitLevels[lowestIdx] = Math.min(evolutionCap, sq.unitLevels[lowestIdx] + 1);
          }
        }
        if (def) syncSquadMasteriesForLevel(sq, def);
      }
    } else if (bonusKind === 'elite_recruit' && targetCharId) {
      const sq = next.squads.find((s) => s.characterId === targetCharId);
      const def = CHARACTER_MAP[targetCharId];
      if (sq && def && sq.unitLevels.length < def.maxQuantity) {
        const vetLevel = Math.max(2, Math.min(evolutionCap, amt || 2));
        sq.unitLevels.push(vetLevel);
        syncSquadMasteriesForLevel(sq, def);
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
  const targetId = card.type === 'random_pick'
    ? card.randomizedReward?.effect?.characterId ?? card.randomizedReward?.characterId
    : overrideTargetCharacterId ?? card.effect?.characterId ?? card.characterId;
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
    shieldDelta: nextArmy.startShieldBonus - army.startShieldBonus,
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
  recentRewardTypes?: RewardType[],
  maxEvolutionLevel: number = MAX_EVOLUTION_LEVEL
): { updatedArmy: ArmyState; pickedCard: RewardCard } | null {
  const options = generateRewardOffer(aiArmy, round, stepIdx, usedSigs, {
    allowReserveRecruit: false,
    maxActiveSquads: DEFAULT_MAX_ACTIVE_SQUADS,
    recentRewardTypes,
    maxEvolutionLevel,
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
    updatedArmy: applyRewardToArmy(aiArmy, chosen, undefined, maxEvolutionLevel),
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
  const shieldDelta = Math.max(0, nextArmy.startShieldBonus - prevArmy.startShieldBonus);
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
  const stats = getUnitStatsForEvo(def, topEvo, sq.masteryIds);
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
