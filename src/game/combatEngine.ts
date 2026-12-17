import { ARENA_H, ARENA_W } from './arenaRenderer';
import {
  CHARACTER_MAP,
  getLevelVisualScale,
  getUnitCombatLine,
  getUnitStatsForEvo,
} from './roster';
import { getArkanaAnimationDuration } from './arkanaCharacterAnimationManifest';
import { MAIN_HERO_ABILITY_RULES, MAIN_HERO_BATTLE_RULES } from './mainHeroRoster';
import {
  ArenaMutatorId,
  ArmyState,
  BattleStats,
  BossBattleModifier,
  BossEntityConfig,
  ChallengeWaveDef,
  CombatLine,
  CombatUnit,
  FloatingText,
  MAX_EVOLUTION_LEVEL,
  MainHeroBattleContribution,
  MainHeroBattleState,
  MainHeroCombatStats,
  MainHeroHudSnapshot,
  Projectile,
  RewardCard,
  SquadState,
  StageChallengeConfig,
  ShopCosmeticId,
  UnitBattleContribution,
  VisualEffect,
} from './types';

/**
 * Computes a stable gameplay collision radius decoupled from visual sprite zoom so
 * visual scaling never alters attack distances, combat balance, or hit detection.
 */
export function computeCombatCollisionRadius(baseRadius: number, evoLevel: number): number {
  const clampedLv = Math.max(1, Math.min(MAX_EVOLUTION_LEVEL, Math.round(evoLevel)));
  const gameplayGrowth = 1 + (clampedLv - 1) * 0.14;
  return Math.min(34, Number((baseRadius * gameplayGrowth * 0.92).toFixed(2)));
}

export interface BossHudSnapshot {
  name: string;
  title: string;
  characterId: string;
  hp: number;
  maxHp: number;
  shield: number;
  phase: 1 | 2 | 3;
  maxPhases: 2 | 3;
  phaseName: string;
  phaseDescription?: string;
  accentColor: string;
  alive: boolean;
  enraged?: boolean;
  incomingTelegraphLabel?: string;
}

export interface ChallengeHudSnapshot {
  mode: StageChallengeConfig['mode'];
  title: string;
  timeRemainingSec?: number;
  timeLimitSec?: number;
  currentWave?: number;
  totalWaves?: number;
  reinforcementsLeft?: number;
}

export type CombatImpactEventKind =
  | 'crit'
  | 'boss_telegraph'
  | 'boss_slam'
  | 'boss_phase'
  | 'boss_enrage'
  | 'overtime';

export interface BattleMomentumSnapshot {
  elapsedSec: number;
  overtime: boolean;
  playerHpPct: number;
  aiHpPct: number;
}

export interface CombatCallbacks {
  onHitSfx?: (kind: 'melee' | 'ranged' | 'magic' | 'heal' | 'ability' | 'death') => void;
  onImpactEvent?: (kind: CombatImpactEventKind) => void;
  bossModifier?: BossBattleModifier;
  bossEntity?: BossEntityConfig;
  challenge?: StageChallengeConfig;
  /** When true (Story Mode), disables faction/tag synergy bonuses completely */
  disableSynergies?: boolean;
  /** Optional Arena mutators active for this battle */
  mutators?: ArenaMutatorId[];
  /** Optional starting HP ratio (0.25..1.0) for player units in multi-wave Arena carryover */
  playerInitialHpRatio?: number;
  hordeSiege?: { castleHp: number; castleMaxHp: number; towerHp: number; towerMaxHp: number; towerLevel: number; towerCount: number; routeCount: number };
  onUnitDefeated?: (unit: CombatUnit) => void;
  deploymentEffectId?: ShopCosmeticId;
  attackEffectId?: ShopCosmeticId;
  spellEffectId?: ShopCosmeticId;
  castleAppearanceId?: ShopCosmeticId;
}

interface PendingBossTelegraph {
  id: string;
  bossUid: string;
  label: string;
  remainingSec: number;
  onImpact: (boss: CombatUnit, livingUnits: CombatUnit[]) => void;
}

export function isAssassinUnit(characterId: string): boolean {
  return characterId === 'scrap_imp' || characterId === 'pulse_drone';
}

export class CombatEngine {
  units: CombatUnit[] = [];
  projectiles: Projectile[] = [];
  effects: VisualEffect[] = [];
  floatingTexts: FloatingText[] = [];

  elapsed = 0;
  finished = false;
  winner: 'player' | 'ai' | 'draw' | null = null;
  playerStartUnits = 0;
  aiStartUnits = 0;
  damageDealtByPlayer = 0;
  damageDealtByAi = 0;

  private uidSeq = 1;
  private sfxCooldown = 0;
  private callbacks: CombatCallbacks;
  private bossModifier?: BossBattleModifier;
  private bossModifierTimer = 0;
  private bossEntityConfig?: BossEntityConfig;
  private bossUnitUid: string | null = null;
  private challengeConfig?: StageChallengeConfig;
  private disableSynergies: boolean;
  private aiArmyRef: ArmyState;
  private currentWaveIdx = 0;
  private reinforcementTimer = 0;
  private reinforcementSpawnsDone = 0;
  private timedOut = false;
  private bossDefeated = false;
  private playerMainHeroDefeated = false;
  private aiMainHeroDefeated = false;
  private mutators: Set<ArenaMutatorId>;
  private playerInitialHpRatio = 1;
  private deploymentEffectId?: ShopCosmeticId;
  private attackEffectId?: ShopCosmeticId;
  private spellEffectId?: ShopCosmeticId;
  private castleAppearanceId?: ShopCosmeticId;
  private hordeSiegeRouteCount = 0;
  private playerStartingMaxHpSum = 1;
  private aiStartingMaxHpSum = 1;
  private overtimeAnnounced = false;
  private frontlineEngaged = false;
  private stepParity = 0;
  private pendingTelegraphs: PendingBossTelegraph[] = [];
  private playerUnitStats = new Map<string, UnitBattleContribution>();
  private mainHeroBattleStats = new Map<string, MainHeroBattleContribution>();

  constructor(playerArmy: ArmyState, aiArmy: ArmyState, callbacks: CombatCallbacks = {}) {
    this.callbacks = callbacks;
    this.bossModifier = callbacks.bossModifier;
    this.bossModifierTimer = callbacks.bossModifier ? callbacks.bossModifier.intervalSec * 0.72 : 0;
    this.bossEntityConfig = callbacks.bossEntity;
    this.challengeConfig = callbacks.challenge;
    this.disableSynergies = Boolean(callbacks.disableSynergies);
    this.mutators = new Set(callbacks.mutators ?? []);
    this.playerInitialHpRatio = clamp(callbacks.playerInitialHpRatio ?? 1, 0.25, 1);
    this.deploymentEffectId = callbacks.deploymentEffectId;
    this.attackEffectId = callbacks.attackEffectId;
    this.spellEffectId = callbacks.spellEffectId;
    this.castleAppearanceId = callbacks.castleAppearanceId;
    this.hordeSiegeRouteCount = callbacks.hordeSiege
      ? clamp(Math.floor(callbacks.hordeSiege.routeCount || 1), 1, 3)
      : 0;
    this.aiArmyRef = aiArmy;

    this.spawnArmy(playerArmy, 'player');
    this.spawnArmy(aiArmy, 'ai');
    if (callbacks.bossEntity) {
      this.spawnBossEntity(callbacks.bossEntity, aiArmy);
    }
    if (callbacks.hordeSiege) this.spawnHordeSiegeStructures(callbacks.hordeSiege);
    if (callbacks.challenge?.reinforcement) {
      this.reinforcementTimer = callbacks.challenge.reinforcement.intervalSec;
    }

    const playerUnits = this.units.filter((u) => u.team === 'player' && !u.siegeStructure);
    const aiUnits = this.units.filter((u) => u.team === 'ai');
    this.playerStartUnits = playerUnits.length;
    this.playerStartingMaxHpSum = Math.max(
      1,
      playerUnits.reduce((sum, u) => sum + u.maxHp, 0)
    );
    this.aiStartUnits = aiUnits.length;
    this.aiStartingMaxHpSum = Math.max(
      1,
      aiUnits.reduce((sum, u) => sum + u.maxHp, 0)
    );
  }

  private spawnHordeSiegeStructures(config: { castleHp: number; castleMaxHp: number; towerHp: number; towerMaxHp: number; towerLevel: number; towerCount: number }) {
    const addStructure = (kind: 'castle' | 'tower', x: number, y: number, hp: number, maxHp = hp) => {
      const tower = kind === 'tower';
      this.units.push({
        uid: this.nextId(tower ? 'SIEGE_TOWER' : 'SIEGE_CASTLE'),
        characterId: 'cogshot_hedgeguard', team: 'player', evoLevel: Math.max(1, Math.min(5, config.towerLevel)),
        combatLine: 'frontline', x, y, homeX: x, homeY: y, vx: 0, vy: 0, facing: 1,
        hp: Math.min(hp, maxHp), maxHp, armor: tower ? 12 + config.towerLevel * 4 : 24, shield: 0,
        damage: tower ? 22 + config.towerLevel * 12 : 0,
        attackSpeed: tower ? 0.78 + config.towerLevel * 0.08 : 0, moveSpeed: 0,
        attackRange: tower ? 760 : 0, radius: tower ? 34 : 58,
        isFlying: false, isStationary: true, attackCooldown: tower ? 0.25 : 999,
        abilityCooldown: 999, abilityMaxCooldown: 999, abilityUnlocked: false, abilityRank: 1,
        targetUid: null, animState: 'idle', animTimer: 0, hitFlash: 0, deathTimer: 0, dead: false,
        poisonTimer: 0, poisonDps: 0, buffTimer: 0, buffAtkSpdMult: 1, buffDmgMult: 1,
        stunTimer: 0, knockbackVx: 0, knockbackVy: 0, damageReduction: 0,
        damageReductionTimer: 0, seed: tower ? x / 100 : 8.4,
        siegeStructure: kind, siegeTowerLevel: config.towerLevel,
        bossAccentColor: this.castleAppearanceId === 'castle_astral'
          ? '#a78bfa'
          : this.castleAppearanceId === 'castle_verdant'
            ? '#34d399'
            : this.castleAppearanceId === 'castle_gilded' || this.castleAppearanceId === 'castle_sunspire'
              ? '#facc15'
              : this.castleAppearanceId === 'castle_frostkeep'
                ? '#7dd3fc'
                : '#dc2626',
      });
    };
    addStructure('tower', 118, 782, config.towerHp, config.towerMaxHp / 2);
    addStructure('tower', 522, 782, config.towerHp, config.towerMaxHp / 2);
    const towers = this.units.filter((unit) => unit.siegeStructure === 'tower');
    towers.forEach((tower, index) => {
      if (index >= config.towerCount) { tower.dead = true; tower.hp = 0; tower.deathTimer = 1; }
    });
    addStructure('castle', 320, 850, config.castleHp, config.castleMaxHp);
  }

  getHordeSiegeSnapshot() {
    const castle = this.units.find((unit) => unit.siegeStructure === 'castle');
    const towers = this.units.filter((unit) => unit.siegeStructure === 'tower');
    return {
      castleHp: Math.max(0, castle?.hp ?? 0), castleMaxHp: castle?.maxHp ?? 0,
      castleAlive: Boolean(castle && !castle.dead),
      towerHp: towers.reduce((sum, tower) => sum + Math.max(0, tower.hp), 0),
      towerMaxHp: towers.reduce((sum, tower) => sum + tower.maxHp, 0),
      towerCount: towers.filter((tower) => !tower.dead).length,
      towerLevel: Math.max(1, ...towers.map((tower) => tower.siegeTowerLevel ?? 1)),
    };
  }

  repairHordeSiegeCastle(amount: number) {
    const castle = this.units.find((unit) => unit.siegeStructure === 'castle');
    if (!castle || castle.dead || amount <= 0) return 0;
    const restored = Math.min(amount, castle.maxHp - castle.hp);
    castle.hp += restored;
    return restored;
  }

  repairHordeSiegeTowers(amount: number) {
    let remaining = Math.max(0, amount);
    let restored = 0;
    const towers = this.units.filter((unit) => unit.siegeStructure === 'tower');
    for (const tower of towers) {
      if (tower.dead && remaining > 0) {
        const rebuildHp = Math.min(tower.maxHp, Math.round(tower.maxHp * 0.35));
        if (remaining < rebuildHp) continue;
        tower.dead = false;
        tower.deathTimer = 0;
        tower.animState = 'idle';
        tower.animTimer = 0;
        tower.hp = rebuildHp;
        remaining -= rebuildHp;
        restored += rebuildHp;
      }
      if (!tower.dead && remaining > 0) {
        const repair = Math.min(remaining, tower.maxHp - tower.hp);
        tower.hp += repair;
        remaining -= repair;
        restored += repair;
      }
      if (remaining <= 0) break;
    }
    return restored;
  }

  upgradeHordeSiegeTowers() {
    const towers = this.units.filter((unit) => unit.siegeStructure === 'tower' && !unit.dead);
    if (towers.length === 0 || towers.some((tower) => (tower.siegeTowerLevel ?? 1) >= 5)) return false;
    for (const tower of towers) {
      tower.siegeTowerLevel = (tower.siegeTowerLevel ?? 1) + 1;
      tower.evoLevel = tower.siegeTowerLevel;
      tower.damage = Math.round(tower.damage * 1.28);
      tower.attackSpeed *= 1.08;
      tower.maxHp = Math.round(tower.maxHp * 1.12);
      tower.hp = Math.min(tower.maxHp, Math.round(tower.hp + tower.maxHp * 0.12));
    }
    return true;
  }

  /**
   * Applies a live reward to the player side without rebuilding the battle.
   * Existing fallen units stay dead; only genuinely added squad members spawn.
   */
  applyLivePlayerArmyUpdate(army: ArmyState): void {
    const totalHpBonus = 1 + (army.globalHpBonusPct ?? 0) / 100;
    const totalDmgBonus = 1 + (army.globalDmgBonusPct ?? 0) / 100;
    const totalSpdBonus = 1 + (army.globalAtkSpdPct ?? 0) / 100;

    for (const squad of army.squads) {
      const def = CHARACTER_MAP[squad.characterId];
      if (!def) continue;
      const existing = this.units
        .filter((unit) => unit.team === 'player' && !unit.isSummon && !unit.isBossUnit && unit.characterId === squad.characterId)
        .sort((a, b) => Number(a.uid.split('_').pop()) - Number(b.uid.split('_').pop()));
      const isVanguardRole = def.role === 'Tank' || def.role === 'Frontline' || def.role === 'Melee';
      const isArcaneRole =
        def.role === 'Mage' || def.role === 'Archer' || def.role === 'Sniper' ||
        def.role === 'Support' || def.role === 'Healer' || def.role === 'Engineer';
      const damageMult =
        (this.mutators.has('vanguard_might') && isVanguardRole ? 1.25 : 1) *
        (this.mutators.has('arcane_surge') && isArcaneRole ? 1.25 : 1);
      const armorBonus = this.mutators.has('vanguard_might') && isVanguardRole ? 10 : 0;
      const cooldownMult = this.mutators.has('arcane_surge') && isArcaneRole ? 0.82 : 1;

      for (let index = 0; index < Math.min(existing.length, squad.unitLevels.length); index++) {
        const unit = existing[index];
        if (unit.dead) continue;
        const evoLevel = squad.unitLevels[index] ?? unit.evoLevel;
        const stats = getUnitStatsForEvo(def, evoLevel, squad.masteryIds, squad.statUpgrades, squad.cardLevel ?? 1);
        const hpRatio = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
        unit.evoLevel = evoLevel;
        unit.masteryIds = squad.masteryIds ? [...squad.masteryIds] : [];
        unit.maxHp = Math.round(stats.hp * totalHpBonus * (1 + (squad.bonusHpPct ?? 0) / 100));
        unit.hp = Math.max(1, Math.min(unit.maxHp, Math.round(unit.maxHp * hpRatio)));
        unit.damage = Math.max(4, Math.round(
          stats.damage * 0.82 * totalDmgBonus *
          (1 + (squad.bonusDmgPct ?? 0) / 100) * damageMult
        ));
        unit.armor = stats.armor + armorBonus;
        unit.attackSpeed = stats.attackSpeed * 0.78 * totalSpdBonus *
          (1 + (squad.bonusAtkSpdPct ?? 0) / 100);
        unit.moveSpeed = stats.moveSpeed;
        unit.attackRange = def.attackRange;
        unit.radius = computeCombatCollisionRadius(def.radius, evoLevel);
        unit.abilityUnlocked = squad.abilityUnlocked;
        unit.abilityRank = Math.max(1, squad.abilityRank ?? 1);
        unit.abilityMaxCooldown = Math.max(2.4, stats.abilityCooldown * cooldownMult);
      }

      if (squad.unitLevels.length > existing.length) {
        const addedLevels = squad.unitLevels.slice(existing.length);
        const partialArmy: ArmyState = {
          ...army,
          squads: [{ ...squad, unitLevels: addedLevels }],
        };
        const firstNewUnitIndex = this.units.length;
        this.spawnArmy(partialArmy, 'player');
        for (const unit of this.units.slice(firstNewUnitIndex)) {
          if (unit.team !== 'player') continue;
          unit.hp = unit.maxHp;
          unit.abilityUnlocked = squad.abilityUnlocked;
          unit.abilityRank = Math.max(1, squad.abilityRank ?? 1);
          unit.masteryIds = squad.masteryIds ? [...squad.masteryIds] : [];
        }
      }
    }
  }

  private nextId(prefix: string): string {
    return `${prefix}_${this.uidSeq++}`;
  }

  private emitSfx(kind: 'melee' | 'ranged' | 'magic' | 'heal' | 'ability' | 'death') {
    if (this.sfxCooldown <= 0 && this.callbacks.onHitSfx) {
      this.callbacks.onHitSfx(kind);
      this.sfxCooldown = 0.065;
    }
  }

  /**
   * Spawns individual units in clean, symmetric formations respecting role lanes:
   * Frontline -> Midline/Flying -> Backline/Stationary.
   */
  private spawnArmy(army: ArmyState, team: 'player' | 'ai') {
    // Pure unit + army bonus multipliers (no hidden faction or squad synergy bonuses)
    const totalHpBonus = 1 + (army.globalHpBonusPct ?? 0) / 100;
    const totalDmgBonus = 1 + (army.globalDmgBonusPct ?? 0) / 100;
    const totalSpdBonus = 1 + (army.globalAtkSpdPct ?? 0) / 100;
    const startShield = 0;

    const formationPositions = computeArmyRowFormationPositions(army, team, 'combat');
    let siegeSpawnIndex = 0;
    const siegeRouteStarts =
      this.hordeSiegeRouteCount === 1 ? [320]
        : this.hordeSiegeRouteCount === 2 ? [116, 524]
          : [92, 320, 548];

    for (const sq of army.squads) {
      const def = CHARACTER_MAP[sq.characterId];
      if (!def) continue;
      const slots = formationPositions.get(sq.characterId) ?? [];

      sq.unitLevels.forEach((evoLevel, unitIdx) => {
        const slot = slots[unitIdx] ?? {
          x: ARENA_W * 0.5,
          y: team === 'player' ? ARENA_H - 180 : 180,
        };
        const siegeRouteStartX =
          team === 'ai' && this.hordeSiegeRouteCount > 0
            ? siegeRouteStarts[siegeSpawnIndex++ % this.hordeSiegeRouteCount]
            : undefined;
        const x = clamp(
          siegeRouteStartX === undefined
            ? slot.x
            : siegeRouteStartX + (slot.x - ARENA_W * 0.5) * 0.18,
          54,
          ARENA_W - 54
        );
        const y = clamp(slot.y, 102, ARENA_H - 42);
        const stats = getUnitStatsForEvo(def, evoLevel, sq.masteryIds, sq.statUpgrades, sq.cardLevel ?? 1);
        const combatLine = getUnitCombatLine(def);
        const isVanguardRole = def.role === 'Tank' || def.role === 'Frontline' || def.role === 'Melee';
        const isArcaneRole =
          def.role === 'Mage' ||
          def.role === 'Archer' ||
          def.role === 'Sniper' ||
          def.role === 'Support' ||
          def.role === 'Healer' ||
          def.role === 'Engineer';

        const mutatorDmgMult =
          (this.mutators.has('vanguard_might') && isVanguardRole ? 1.25 : 1) *
          (this.mutators.has('arcane_surge') && isArcaneRole ? 1.25 : 1);
        const mutatorArmorBonus = this.mutators.has('vanguard_might') && isVanguardRole ? 10 : 0;
        const mutatorAtkSpdMult = team === 'ai' && this.mutators.has('enemy_haste') ? 1.25 : 1;
        const mutatorMoveMult = team === 'ai' && this.mutators.has('enemy_haste') ? 1.18 : 1;
        const mutatorCdMult = this.mutators.has('arcane_surge') && isArcaneRole ? 0.82 : 1;

        const maxHp = Math.round(stats.hp * totalHpBonus * (1 + (sq.bonusHpPct ?? 0) / 100));
        const startHp =
          team === 'player' ? Math.max(1, Math.round(maxHp * this.playerInitialHpRatio)) : maxHp;
        const damage = Math.max(
          4,
          Math.round(stats.damage * 0.82 * totalDmgBonus * (1 + (sq.bonusDmgPct ?? 0) / 100) * mutatorDmgMult)
        );
        const atkSpd = stats.attackSpeed * 0.78 * totalSpdBonus * (1 + (sq.bonusAtkSpdPct ?? 0) / 100) * mutatorAtkSpdMult;
        const abilityMaxCd = Math.max(2.4, stats.abilityCooldown * mutatorCdMult);

        if (team === 'player') {
          const existingStat = this.playerUnitStats.get(def.id) ?? {
            characterId: def.id,
            deployedCount: 0,
            survivorCount: 0,
            kills: 0,
            damageDealt: 0,
            damageReceived: 0,
            healingDone: 0,
          };
          existingStat.deployedCount += 1;
          this.playerUnitStats.set(def.id, existingStat);
        }

        this.units.push({
          uid: this.nextId(team === 'player' ? 'P' : 'A'),
          characterId: def.id,
          team,
          evoLevel,
          combatLine,
          masteryIds: sq.masteryIds ? [...sq.masteryIds] : [],
          x,
          y,
          homeX: x,
          homeY: y,
          vx: 0,
          vy: 0,
          facing: team === 'player' ? 1 : -1,
          hp: startHp,
          maxHp,
          shield: 0,
          armor: stats.armor + mutatorArmorBonus,
          damage,
          attackSpeed: atkSpd,
          moveSpeed: stats.moveSpeed * mutatorMoveMult,
          attackRange: def.attackRange,
          radius: computeCombatCollisionRadius(def.radius, evoLevel),
          isFlying: def.isFlying,
          isStationary: def.isStationary || def.role === 'Sniper',
          attackCooldown: 0.55 + Math.random() * 0.55,
          abilityCooldown: abilityMaxCd * (0.48 + Math.random() * 0.28),
          abilityMaxCooldown: abilityMaxCd,
          abilityUnlocked: false,
          abilityRank: Math.max(1, sq.abilityRank ?? 1),
          targetUid: null,
          animState: 'idle',
          animTimer: 0,
          hitFlash: 0,
          deathTimer: 0,
          dead: false,
          poisonTimer: 0,
          poisonDps: 0,
          buffTimer: 0,
          buffAtkSpdMult: 1,
          buffDmgMult: 1,
          stunTimer: 0,
          knockbackVx: 0,
          knockbackVy: 0,
          damageReduction: 0,
          damageReductionTimer: 0,
          seed: Math.random() * 10,
          ...(siegeRouteStartX !== undefined ? { siegeRouteStartX } : {}),
          ...(isAssassinUnit(def.id)
            ? {
                assassinPhase: 'ready' as const,
                assassinTimer: 0.24 + (unitIdx % 5) * 0.055,
                assassinIndex: unitIdx,
                vanished: false,
              }
            : {}),
        });
        if (team === 'player' && this.deploymentEffectId) {
          let kind: VisualEffect['kind'] = 'level_glow';
          let color = '#facc15';
          if (this.deploymentEffectId === 'deploy_void') {
            kind = 'summon_portal';
            color = '#c084fc';
          } else if (this.deploymentEffectId === 'deploy_glacial') {
            kind = 'smoke_poof';
            color = '#7dd3fc';
          } else if (this.deploymentEffectId === 'deploy_blossom') {
            kind = 'level_glow';
            color = '#f9a8d4';
          } else if (this.deploymentEffectId === 'deploy_starlight') {
            kind = 'summon_portal';
            color = '#c4b5fd';
          } else if (this.deploymentEffectId === 'deploy_mossburst') {
            kind = 'level_glow';
            color = '#86efac';
          }
          this.effects.push({
            id: this.nextId('fx'),
            kind,
            x,
            y: y - 8,
            radius: 28,
            color,
            age: 0,
            duration: 0.48,
          });
        }
      });
    }
  }

  /**
   * Spawns a giant, distinct Multi-Phase Story Boss unit directly on the battlefield.
   */
  private spawnBossEntity(boss: BossEntityConfig, aiArmy: ArmyState) {
    const def = CHARACTER_MAP[boss.characterId];
    if (!def) return;
    const stats = getUnitStatsForEvo(def, boss.evoLevel);
    const hpBonus = 1 + aiArmy.globalHpBonusPct / 100;
    const dmgBonus = 1 + aiArmy.globalDmgBonusPct / 100;
    const titanMult = this.mutators.has('titan_bosses') ? 1.3 : 1;
    const hasteMult = this.mutators.has('enemy_haste') ? 1.2 : 1;
    // Substantial boss survivability multiplier so bosses feel like epic multi-phase encounters without stalemating
    const maxHp = Math.round(stats.hp * boss.hpMult * 1.45 * hpBonus * titanMult);
    const damage = Math.round(stats.damage * boss.dmgMult * dmgBonus);
    const uid = this.nextId('BOSS');
    this.bossUnitUid = uid;

    this.units.push({
      uid,
      characterId: def.id,
      team: 'ai',
      evoLevel: boss.evoLevel,
      x: ARENA_W / 2,
      y: 184,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: maxHp,
      maxHp,
      shield: 0,
      armor: stats.armor + 12 + (this.mutators.has('titan_bosses') ? 10 : 0),
      damage,
      attackSpeed: def.attackSpeed * (1 + aiArmy.globalAtkSpdPct / 100) * hasteMult,
      moveSpeed: Math.max(46, def.moveSpeed * 0.88 * (this.mutators.has('enemy_haste') ? 1.15 : 1)),
      attackRange: Math.max(def.attackRange, def.attackType === 'melee' ? 42 : def.attackRange),
      radius: def.radius * stats.scale * boss.scale * 0.78,
      isFlying: def.isFlying,
      isStationary: false,
      attackCooldown: 0.4,
      abilityCooldown: stats.abilityCooldown * 0.7,
      abilityMaxCooldown: stats.abilityCooldown,
      abilityUnlocked: true,
      abilityRank: 3,
      targetUid: null,
      animState: 'idle',
      animTimer: 0,
      hitFlash: 0,
      deathTimer: 0,
      dead: false,
      poisonTimer: 0,
      poisonDps: 0,
      buffTimer: 0,
      buffAtkSpdMult: 1,
      buffDmgMult: 1,
      stunTimer: 0,
      knockbackVx: 0,
      knockbackVy: 0,
      damageReduction: 0.08,
      damageReductionTimer: 0,
      seed: 4.2,
      isBossUnit: true,
      bossName: boss.name,
      bossTitle: boss.title,
      bossScale: boss.scale,
      bossPhase: 1,
      bossMaxPhases: boss.maxPhases,
      bossAccentColor: boss.accentColor,
      bossArchetype: boss.archetype,
      bossAbilityTimer: boss.abilityIntervalSec * 0.65,
      bossEnraged: false,
    });
  }

  private spawnBossSummon(bossUnit: CombatUnit, summonCharId: string, evoLevel: number, count: number) {
    const def = CHARACTER_MAP[summonCharId];
    if (!def) return;
    const currentAiSummons = this.units.filter((o) => o.team === 'ai' && o.isSummon && !o.dead).length;
    const room = Math.max(0, 8 - currentAiSummons);
    const toSpawn = Math.min(count, room);
    if (toSpawn <= 0) return;

    const stats = getUnitStatsForEvo(def, evoLevel);
    for (let i = 0; i < toSpawn; i++) {
      const ang = (i / Math.max(1, toSpawn)) * Math.PI * 2 + 0.5;
      const sx = clamp(bossUnit.x + Math.cos(ang) * 58, 46, ARENA_W - 46);
      const sy = clamp(bossUnit.y + Math.sin(ang) * 38 + 22, 46, ARENA_H - 96);
      const maxHp = Math.round(stats.hp * 0.85);
      const damage = Math.round(stats.damage * 0.88);
      this.units.push({
        uid: this.nextId('BSUM'),
        characterId: def.id,
        team: 'ai',
        evoLevel,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: maxHp,
        maxHp,
        shield: 0,
        armor: stats.armor,
        damage,
        attackSpeed: def.attackSpeed,
        moveSpeed: def.moveSpeed,
        attackRange: def.attackRange,
        radius: def.radius * stats.scale * 0.88,
        isFlying: def.isFlying,
        isStationary: def.isStationary,
        isSummon: true,
        attackCooldown: 0.35,
        abilityCooldown: def.abilityCooldown * 0.7,
        abilityMaxCooldown: def.abilityCooldown,
        abilityUnlocked: false,
        abilityRank: 1,
        targetUid: null,
        animState: 'idle',
        animTimer: 0,
        hitFlash: 0,
        deathTimer: 0,
        dead: false,
        poisonTimer: 0,
        poisonDps: 0,
        buffTimer: 0,
        buffAtkSpdMult: 1,
        buffDmgMult: 1,
        stunTimer: 0,
        knockbackVx: 0,
        knockbackVy: 0,
        damageReduction: 0,
        damageReductionTimer: 0,
        seed: Math.random() * 10,
      });
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'smoke_poof',
        x: sx,
        y: sy - 8,
        radius: 26,
        color: bossUnit.bossAccentColor ?? '#f97316',
        age: 0,
        duration: 0.45,
      });
    }
  }

  private spawnChallengeWave(wave: ChallengeWaveDef) {
    const hpBonus = 1 + this.aiArmyRef.globalHpBonusPct / 100;
    const dmgBonus = 1 + this.aiArmyRef.globalDmgBonusPct / 100;
    const totalCount = wave.unitIds.length;

    wave.unitIds.forEach((charId, idx) => {
      const def = CHARACTER_MAP[charId];
      if (!def) return;
      const stats = getUnitStatsForEvo(def, wave.evoLevel);
      const frac = (idx + 0.5) / Math.max(1, totalCount);
      const x = clamp(68 + frac * (ARENA_W - 136), 46, ARENA_W - 46);
      const y = clamp(56 + (idx % 3) * 28, 46, 150);
      const maxHp = Math.round(stats.hp * hpBonus);
      const damage = Math.round(stats.damage * dmgBonus);

      this.units.push({
        uid: this.nextId('WAV'),
        characterId: def.id,
        team: 'ai',
        evoLevel: wave.evoLevel,
        x,
        y,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: maxHp,
        maxHp,
        shield: 0,
        armor: stats.armor,
        damage,
        attackSpeed: def.attackSpeed * (1 + this.aiArmyRef.globalAtkSpdPct / 100),
        moveSpeed: def.moveSpeed,
        attackRange: def.attackRange,
        radius: def.radius * stats.scale * 0.9,
        isFlying: def.isFlying,
        isStationary: def.isStationary,
        attackCooldown: 0.25,
        abilityCooldown: def.abilityCooldown * 0.6,
        abilityMaxCooldown: def.abilityCooldown,
        abilityUnlocked: wave.evoLevel >= 3,
        abilityRank: 1,
        targetUid: null,
        animState: 'walk',
        animTimer: 0,
        hitFlash: 0,
        deathTimer: 0,
        dead: false,
        poisonTimer: 0,
        poisonDps: 0,
        buffTimer: 0,
        buffAtkSpdMult: 1,
        buffDmgMult: 1,
        stunTimer: 0,
        knockbackVx: 0,
        knockbackVy: 0,
        damageReduction: 0,
        damageReductionTimer: 0,
        seed: Math.random() * 10,
      });
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'smoke_poof',
        x,
        y: y - 6,
        radius: 22,
        color: '#38bdf8',
        age: 0,
        duration: 0.45,
      });
    });

    this.emitSfx('ability');
    this.floatingTexts.push({
      id: this.nextId('ft'),
      x: ARENA_W * 0.5,
      y: 120,
      text: `${wave.label.toUpperCase()}!`,
      color: '#fde047',
      age: 0,
      duration: 1.4,
      isCrit: true,
    });
  }

  private spawnChallengeReinforcement() {
    const reinf = this.challengeConfig?.reinforcement;
    if (!reinf || this.reinforcementSpawnsDone >= reinf.maxSpawns) return;

    this.reinforcementSpawnsDone++;
    const hpBonus = 1 + this.aiArmyRef.globalHpBonusPct / 100;
    const dmgBonus = 1 + this.aiArmyRef.globalDmgBonusPct / 100;

    reinf.unitIds.forEach((charId, i) => {
      const def = CHARACTER_MAP[charId];
      if (!def) return;
      const stats = getUnitStatsForEvo(def, reinf.evoLevel);
      const frac = (i + 0.5) / Math.max(1, reinf.unitIds.length);
      const x = clamp(120 + frac * (ARENA_W - 240) + (Math.random() - 0.5) * 40, 48, ARENA_W - 48);
      const y = 50 + (i % 2) * 20;
      const maxHp = Math.round(stats.hp * hpBonus);
      const damage = Math.round(stats.damage * dmgBonus);
      this.units.push({
        uid: this.nextId('REINF'),
        characterId: def.id,
        team: 'ai',
        evoLevel: reinf.evoLevel,
        x,
        y,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: maxHp,
        maxHp,
        shield: 0,
        armor: stats.armor,
        damage,
        attackSpeed: def.attackSpeed,
        moveSpeed: def.moveSpeed,
        attackRange: def.attackRange,
        radius: def.radius * stats.scale * 0.9,
        isFlying: def.isFlying,
        isStationary: def.isStationary,
        attackCooldown: 0.25,
        abilityCooldown: def.abilityCooldown * 0.6,
        abilityMaxCooldown: def.abilityCooldown,
        abilityUnlocked: false,
        abilityRank: 1,
        targetUid: null,
        animState: 'walk',
        animTimer: 0,
        hitFlash: 0,
        deathTimer: 0,
        dead: false,
        poisonTimer: 0,
        poisonDps: 0,
        buffTimer: 0,
        buffAtkSpdMult: 1,
        buffDmgMult: 1,
        stunTimer: 0,
        knockbackVx: 0,
        knockbackVy: 0,
        damageReduction: 0,
        damageReductionTimer: 0,
        seed: Math.random() * 10,
      });
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'smoke_poof',
        x,
        y: y - 6,
        radius: 24,
        color: '#f97316',
        age: 0,
        duration: 0.45,
      });
    });

    this.emitSfx('ability');
    this.floatingTexts.push({
      id: this.nextId('ft'),
      x: ARENA_W * 0.5,
      y: 112,
      text: `ENEMY REINFORCEMENTS (${this.reinforcementSpawnsDone}/${reinf.maxSpawns})!`,
      color: '#fb923c',
      age: 0,
      duration: 1.3,
      isCrit: true,
    });
  }

  /**
   * Handles multi-phase transitions (HP <= 65% Phase 2, HP <= 30% Phase 3), boss summons,
   * tactic shifts, and signature boss abilities for giant Story Boss units.
   */
  private updateBossBehavior(u: CombatUnit, dt: number, livingUnits: CombatUnit[], overtimeMult: number) {
    const cfg = this.bossEntityConfig;
    if (!cfg || u.dead) return;
    const hpPct = u.hp / Math.max(1, u.maxHp);
    const currentPhase = u.bossPhase ?? 1;

    // Phase 2 transition at <= 65% HP
    if (currentPhase === 1 && hpPct <= 0.65) {
      u.bossPhase = 2;
      u.damage = Math.round(u.damage * 1.14);
      u.attackSpeed *= 1.12;
      u.buffTimer = Math.max(u.buffTimer, 4.0);
      u.buffDmgMult = Math.max(u.buffDmgMult, 1.15);

      const phaseLabel = cfg.phaseNames[1] ?? 'Enraged';
      this.emitSfx('ability');
      this.callbacks.onImpactEvent?.('boss_phase');
      this.effects.push(
        {
          id: this.nextId('fx'),
          kind: 'quake_ring',
          x: u.x,
          y: u.y,
          radius: 120,
          color: cfg.accentColor,
          age: 0,
          duration: 0.75,
        },
        {
          id: this.nextId('fx'),
          kind: 'level_glow',
          x: u.x,
          y: u.y - 16,
          radius: 74,
          color: '#fde047',
          age: 0,
          duration: 0.8,
        }
      );
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: ARENA_W * 0.5,
        y: Math.max(96, u.y - 54),
        text: `PHASE 2: ${phaseLabel.toUpperCase()}!`,
        color: '#fde047',
        age: 0,
        duration: 1.5,
        isCrit: true,
      });

      if (cfg.summonUnitId && cfg.summonCount) {
        this.spawnBossSummon(u, cfg.summonUnitId, Math.max(1, cfg.evoLevel - 1), cfg.summonCount);
      }

      // Void Sovereign tactic shift: blink across arena on phase shift
      if (cfg.archetype === 'void_sovereign') {
        u.x = u.x < ARENA_W * 0.5 ? ARENA_W * 0.72 : ARENA_W * 0.28;
        u.y = clamp(u.y + 45, 110, ARENA_H - 220);
      }
      this.triggerBossEntityAbility(u, livingUnits, overtimeMult);
    }
    // Phase 3 transition at <= 30% HP (3-phase bosses)
    else if (cfg.maxPhases === 3 && currentPhase === 2 && hpPct <= 0.3) {
      u.bossPhase = 3;
      u.damage = Math.round(u.damage * 1.16);
      u.attackSpeed *= 1.16;
      u.buffTimer = Math.max(u.buffTimer, 5.5);
      u.buffAtkSpdMult = Math.max(u.buffAtkSpdMult, 1.24);
      u.buffDmgMult = Math.max(u.buffDmgMult, 1.22);

      const phaseLabel = cfg.phaseNames[2] ?? 'Cataclysm';
      this.emitSfx('ability');
      this.callbacks.onImpactEvent?.('boss_phase');
      this.effects.push(
        {
          id: this.nextId('fx'),
          kind: 'quake_ring',
          x: u.x,
          y: u.y,
          radius: 148,
          color: cfg.accentColor,
          age: 0,
          duration: 0.85,
        },
        {
          id: this.nextId('fx'),
          kind: 'explosion',
          x: u.x,
          y: u.y - 12,
          radius: 95,
          color: cfg.accentColor,
          age: 0,
          duration: 0.65,
        }
      );
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: ARENA_W * 0.5,
        y: Math.max(96, u.y - 58),
        text: `PHASE 3: ${phaseLabel.toUpperCase()}!`,
        color: '#f472b6',
        age: 0,
        duration: 1.65,
        isCrit: true,
      });

      if (cfg.summonUnitId) {
        this.spawnBossSummon(
          u,
          cfg.summonUnitId,
          Math.min(MAX_EVOLUTION_LEVEL, cfg.evoLevel),
          Math.max(2, cfg.summonCount ?? 2)
        );
      }
      this.triggerBossEntityAbility(u, livingUnits, overtimeMult);
    }

    // Final Enrage below 20% HP: dramatic visual aura & heightened cadence without unfair instant kills
    if (!u.bossEnraged && hpPct <= 0.2) {
      u.bossEnraged = true;
      u.damage = Math.round(u.damage * 1.18);
      u.attackSpeed *= 1.22;
      u.buffTimer = Math.max(u.buffTimer, 99);
      u.buffDmgMult = Math.max(u.buffDmgMult, 1.12);
      u.buffAtkSpdMult = Math.max(u.buffAtkSpdMult, 1.15);
      this.emitSfx('ability');
      this.callbacks.onImpactEvent?.('boss_enrage');
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'quake_ring',
        x: u.x,
        y: u.y,
        radius: 155,
        color: '#ef4444',
        age: 0,
        duration: 0.85,
      });
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: ARENA_W * 0.5,
        y: Math.max(88, u.y - 62),
        text: 'BOSS ENRAGED!',
        color: '#f87171',
        age: 0,
        duration: 1.75,
        isCrit: true,
      });
    }

    // Periodic signature boss ability (telegraphed heavy attacks)
    u.bossAbilityTimer = (u.bossAbilityTimer ?? cfg.abilityIntervalSec) - dt;
    if (u.bossAbilityTimer <= 0) {
      const enrageFactor = u.bossEnraged ? 0.82 : 1;
      const phaseSpeedFactor = (u.bossPhase === 3 ? 0.78 : u.bossPhase === 2 ? 0.88 : 1) * enrageFactor;
      u.bossAbilityTimer = Math.max(3.6, cfg.abilityIntervalSec * 1.15 * phaseSpeedFactor);
      this.triggerBossEntityAbility(u, livingUnits, overtimeMult);
    }
  }

  private queueBossTelegraph(
    boss: CombatUnit,
    label: string,
    delaySec: number,
    telegraphFx: Array<Omit<VisualEffect, 'id' | 'age' | 'duration'>>,
    onImpact: (b: CombatUnit, living: CombatUnit[]) => void
  ) {
    for (const fx of telegraphFx) {
      this.effects.push({
        id: this.nextId('fx'),
        ...fx,
        age: 0,
        duration: delaySec,
      });
    }
    this.floatingTexts.push({
      id: this.nextId('ft'),
      x: boss.x,
      y: Math.max(76, boss.y - 52),
      text: `INCOMING: ${label}!`,
      color: '#fde047',
      age: 0,
      duration: Math.max(1.0, delaySec),
      isCrit: true,
    });
    this.callbacks.onImpactEvent?.('boss_telegraph');
    this.pendingTelegraphs.push({
      id: this.nextId('tel'),
      bossUid: boss.uid,
      label,
      remainingSec: delaySec,
      onImpact,
    });
  }

  private resolvePendingTelegraphs(dt: number, livingUnits: CombatUnit[]) {
    if (this.pendingTelegraphs.length === 0) return;
    const remaining: PendingBossTelegraph[] = [];
    for (const t of this.pendingTelegraphs) {
      t.remainingSec -= dt;
      if (t.remainingSec <= 0) {
        const boss = livingUnits.find((u) => u.uid === t.bossUid && !u.dead);
        if (boss) {
          this.callbacks.onImpactEvent?.('boss_slam');
          t.onImpact(boss, livingUnits);
        }
      } else {
        remaining.push(t);
      }
    }
    this.pendingTelegraphs = remaining;
  }

  private triggerBossEntityAbility(u: CombatUnit, livingUnits: CombatUnit[], overtimeMult: number) {
    const cfg = this.bossEntityConfig;
    if (!cfg) return;
    const playerUnits = livingUnits.filter((o) => o.team === 'player' && !o.dead);
    const aiUnits = livingUnits.filter((o) => o.team === 'ai' && !o.dead);
    if (playerUnits.length === 0) return;

    const phaseMult = u.bossPhase === 3 ? 1.32 : u.bossPhase === 2 ? 1.15 : 1;
    const baseDmg = Math.round(u.damage * 1.05 * phaseMult * overtimeMult);
    const telegraphDelay = u.bossEnraged ? 1.0 : 1.25;
    this.emitSfx('ability');

    switch (cfg.archetype) {
      case 'royal_warlord': {
        // Sovereign Bastion: nearby royal guards brace behind the boss's protective aura.
        for (const ally of aiUnits.filter((ally) => ally.uid !== u.uid).slice(0, 5)) {
          ally.damageReduction = Math.max(ally.damageReduction, 0.22);
          ally.damageReductionTimer = Math.max(ally.damageReductionTimer, 3.25);
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'buff_aura',
            x: ally.x,
            y: ally.y - 8,
            radius: 30,
            color: '#facc15',
            age: 0,
            duration: 0.62,
          });
        }
        u.damageReduction = Math.max(u.damageReduction, 0.16);
        u.damageReductionTimer = Math.max(u.damageReductionTimer, 3.25);
        const target = nearestUnit(u, playerUnits);
        const tx = target.x;
        const ty = target.y;
        this.queueBossTelegraph(
          u,
          'SOVEREIGN CLEAVE',
          telegraphDelay,
          [{ kind: 'telegraph_ring', x: tx, y: ty, radius: 92, color: '#facc15' }],
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            for (const p of pUnits) {
              if (Math.hypot(p.x - tx, p.y - ty) <= 92) {
                this.applyDamage(boss, p, baseDmg);
                this.applyKnockback(boss, p, 145);
              }
            }
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'quake_ring',
              x: tx,
              y: ty,
              radius: 94,
              color: '#facc15',
              age: 0,
              duration: 0.62,
            });
            this.emitSfx('ability');
          }
        );
        break;
      }

      case 'forest_guardian': {
        // Brambleheart's regeneration intensifies in its final phase; Thorn Armor
        // briefly reduces incoming damage while the Rootquake is being prepared.
        this.applyHeal(u, Math.round(u.maxHp * (u.bossPhase === 3 ? 0.055 : 0.025)));
        u.damageReduction = Math.max(u.damageReduction, u.bossPhase === 3 ? 0.38 : 0.28);
        u.damageReductionTimer = Math.max(u.damageReductionTimer, 3.4);
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'buff_aura',
          x: u.x,
          y: u.y - 10,
          radius: 58,
          color: '#22c55e',
          age: 0,
          duration: 0.72,
        });
        const bx = u.x;
        const by = u.y;
        this.queueBossTelegraph(
          u,
          'ROOTQUAKE',
          telegraphDelay,
          [{ kind: 'telegraph_ring', x: bx, y: by, radius: 125, color: '#22c55e' }],
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            for (const p of pUnits) {
              if (Math.hypot(p.x - boss.x, p.y - boss.y) <= 125) {
                this.applyDamage(boss, p, baseDmg);
                this.applyKnockback(boss, p, 170);
                p.stunTimer = Math.max(p.stunTimer, 0.75);
              }
            }
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'quake_ring',
              x: boss.x,
              y: boss.y,
              radius: 126,
              color: '#22c55e',
              age: 0,
              duration: 0.65,
            });
            this.emitSfx('ability');
          }
        );
        break;
      }

      case 'swamp_matriarch': {
        const target = playerUnits[Math.floor(Math.random() * playerUnits.length)];
        const tx = target.x;
        const ty = target.y;
        this.queueBossTelegraph(
          u,
          'BLIGHT MIASMA',
          telegraphDelay,
          [{ kind: 'telegraph_ring', x: tx, y: ty, radius: 96, color: '#84cc16' }],
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            for (const p of pUnits) {
              if (Math.hypot(p.x - tx, p.y - ty) <= 96) {
                this.applyDamage(boss, p, Math.round(baseDmg * 0.85));
                p.poisonTimer = Math.max(p.poisonTimer, 5.5);
                p.poisonDps = Math.max(p.poisonDps, Math.round(boss.damage * 0.34));
              }
            }
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'poison_pool',
              x: tx,
              y: ty,
              radius: 96,
              color: '#84cc16',
              age: 0,
              duration: 2.2,
            });
            this.emitSfx('magic');
          }
        );
        break;
      }

      case 'desert_colossus': {
        // Solar Phalanx: Solarius grants the front of his army a temporary radiant guard.
        for (const ally of aiUnits.filter((ally) => ally.uid !== u.uid).slice(0, 6)) {
          ally.damageReduction = Math.max(ally.damageReduction, 0.18);
          ally.damageReductionTimer = Math.max(ally.damageReductionTimer, 3.2);
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'buff_aura',
            x: ally.x,
            y: ally.y - 8,
            radius: 28,
            color: '#f59e0b',
            age: 0,
            duration: 0.58,
          });
        }
        const shots = u.bossPhase === 3 ? 3 : 2;
        const targets: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < shots; i++) {
          const t = playerUnits[(i * 2) % playerUnits.length];
          targets.push({ x: t.x, y: t.y });
        }
        this.queueBossTelegraph(
          u,
          'SOLAR ZENITH',
          telegraphDelay,
          targets.map((pt) => ({ kind: 'telegraph_ring' as const, x: pt.x, y: pt.y, radius: 76, color: '#f59e0b' })),
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            for (const pt of targets) {
              for (const p of pUnits) {
                if (Math.hypot(p.x - pt.x, p.y - pt.y) <= 76) {
                  this.applyDamage(boss, p, Math.round(baseDmg * 0.9));
                }
              }
              this.effects.push(
                {
                  id: this.nextId('fx'),
                  kind: 'lightning_arc',
                  x: boss.x,
                  y: boss.y - 26,
                  x2: pt.x,
                  y2: pt.y - 8,
                  radius: 18,
                  color: '#facc15',
                  age: 0,
                  duration: 0.42,
                },
                {
                  id: this.nextId('fx'),
                  kind: 'explosion',
                  x: pt.x,
                  y: pt.y,
                  radius: 76,
                  color: '#f59e0b',
                  age: 0,
                  duration: 0.55,
                }
              );
            }
            this.emitSfx('ability');
          }
        );
        break;
      }

      case 'volcanic_demon': {
        const meteors = u.bossPhase === 3 ? 3 : 2;
        const targets: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < meteors; i++) {
          const t = playerUnits[Math.floor(Math.random() * playerUnits.length)];
          targets.push({ x: t.x, y: t.y });
        }
        this.queueBossTelegraph(
          u,
          'METEOR CATACLYSM',
          telegraphDelay,
          targets.map((pt) => ({ kind: 'telegraph_ring' as const, x: pt.x, y: pt.y, radius: 84, color: '#ef4444' })),
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            for (const pt of targets) {
              for (const p of pUnits) {
                if (Math.hypot(p.x - pt.x, p.y - pt.y) <= 84) {
                  this.applyDamage(boss, p, Math.round(baseDmg * 0.92));
                  this.applyKnockback(boss, p, 125);
                }
              }
              this.effects.push({
                id: this.nextId('fx'),
                kind: 'explosion',
                x: pt.x,
                y: pt.y,
                radius: 84,
                color: '#ef4444',
                age: 0,
                duration: 0.62,
              });
            }
            this.emitSfx('ability');
          }
        );
        break;
      }

      case 'ice_dragon': {
        // Glacial Scale Armor hardens Cryovex while its freezing breath charges.
        u.damageReduction = Math.max(u.damageReduction, 0.3);
        u.damageReductionTimer = Math.max(u.damageReductionTimer, 3.6);
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'buff_aura',
          x: u.x,
          y: u.y - 12,
          radius: 62,
          color: '#38bdf8',
          age: 0,
          duration: 0.7,
        });
        const target = nearestUnit(u, playerUnits);
        const tx = target.x;
        const ty = target.y;
        this.queueBossTelegraph(
          u,
          'GLACIAL BREATH',
          telegraphDelay,
          [{ kind: 'telegraph_cone', x: u.x, y: u.y, x2: tx, y2: ty, radius: 210, color: '#38bdf8' }],
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            const ang = Math.atan2(ty - boss.y, tx - boss.x);
            for (const p of pUnits) {
              const d = Math.hypot(p.x - boss.x, p.y - boss.y);
              const pa = Math.atan2(p.y - boss.y, p.x - boss.x);
              const diff = Math.abs(Math.atan2(Math.sin(pa - ang), Math.cos(pa - ang)));
              if (d <= 215 && diff <= 0.72) {
                this.applyDamage(boss, p, Math.round(baseDmg * 0.95));
                p.stunTimer = Math.max(p.stunTimer, boss.bossPhase === 3 ? 0.95 : 0.65);
                p.chillTimer = Math.max(p.chillTimer ?? 0, 3.2);
              }
            }
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'flame_cone',
              x: boss.x,
              y: boss.y - 22,
              x2: tx,
              y2: ty,
              radius: 205,
              color: '#38bdf8',
              age: 0,
              duration: 0.6,
            });
            this.emitSfx('magic');
          }
        );
        break;
      }

      case 'arcane_construct': {
        // Quantum Barrier: VEX-9 reinforces its nearby drones and vanguard before chaining arcs.
        for (const ally of aiUnits.filter((ally) => ally.uid !== u.uid).slice(0, 6)) {
          ally.damageReduction = Math.max(ally.damageReduction, 0.2);
          ally.damageReductionTimer = Math.max(ally.damageReductionTimer, 3.0);
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'level_glow',
            x: ally.x,
            y: ally.y - 8,
            radius: 30,
            color: '#22d3ee',
            age: 0,
            duration: 0.6,
          });
        }
        u.damageReduction = Math.max(u.damageReduction, 0.16);
        u.damageReductionTimer = Math.max(u.damageReductionTimer, 3.0);
        const previewTargets = [...playerUnits]
          .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))
          .slice(0, u.bossPhase === 3 ? 4 : 3);
        this.queueBossTelegraph(
          u,
          'HYPERION ARC',
          telegraphDelay * 0.9,
          previewTargets.map((ct) => ({ kind: 'telegraph_ring' as const, x: ct.x, y: ct.y, radius: 44, color: '#22d3ee' })),
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            const chain = [...pUnits]
              .sort((a, b) => Math.hypot(a.x - boss.x, a.y - boss.y) - Math.hypot(b.x - boss.x, b.y - boss.y))
              .slice(0, boss.bossPhase === 3 ? 5 : 4);
            let px = boss.x;
            let py = boss.y - 26;
            chain.forEach((ct, idx) => {
              this.applyDamage(boss, ct, Math.round(baseDmg * (0.95 - idx * 0.12)));
              this.effects.push({
                id: this.nextId('fx'),
                kind: 'lightning_arc',
                x: px,
                y: py,
                x2: ct.x,
                y2: ct.y - 10,
                radius: 12,
                color: '#22d3ee',
                age: 0,
                duration: 0.42,
              });
              px = ct.x;
              py = ct.y - 10;
            });
            this.emitSfx('ability');
          }
        );
        break;
      }

      case 'void_sovereign': {
        if ((u.bossPhase ?? 1) >= 2) {
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'smoke_poof',
            x: u.x,
            y: u.y - 14,
            radius: 36,
            color: '#c084fc',
            age: 0,
            duration: 0.45,
          });
          u.x = clamp(ARENA_W - u.x + (Math.random() - 0.5) * 90, 95, ARENA_W - 95);
          u.y = clamp(150 + Math.random() * 140, 120, 320);
        }
        const blasts = u.bossPhase === 3 ? 2 : 1;
        const pts: Array<{ x: number; y: number }> = [];
        for (let b = 0; b < blasts; b++) {
          const t = playerUnits[Math.floor(Math.random() * playerUnits.length)];
          pts.push({ x: t.x, y: t.y });
        }
        this.queueBossTelegraph(
          u,
          'VOID SHATTER',
          telegraphDelay,
          pts.map((pt) => ({ kind: 'telegraph_ring' as const, x: pt.x, y: pt.y, radius: 90, color: '#c084fc' })),
          (boss, live) => {
            const pUnits = live.filter((o) => o.team === 'player' && !o.dead);
            for (const pt of pts) {
              for (const p of pUnits) {
                if (Math.hypot(p.x - pt.x, p.y - pt.y) <= 90) {
                  this.applyDamage(boss, p, Math.round(baseDmg * 0.94));
                }
              }
              this.effects.push(
                {
                  id: this.nextId('fx'),
                  kind: 'lightning_arc',
                  x: boss.x,
                  y: boss.y - 24,
                  x2: pt.x,
                  y2: pt.y - 8,
                  radius: 14,
                  color: '#c084fc',
                  age: 0,
                  duration: 0.42,
                },
                {
                  id: this.nextId('fx'),
                  kind: 'explosion',
                  x: pt.x,
                  y: pt.y,
                  radius: 90,
                  color: '#a855f7',
                  age: 0,
                  duration: 0.62,
                }
              );
            }
            this.emitSfx('ability');
          }
        );
        break;
      }
    }
  }

  /**
   * Triggers a fair, telegraphed Story Boss special battlefield ability using the exact
   * same shield, buff, damage, and VFX systems as regular combat units.
   */
  private triggerBossModifier(mod: BossBattleModifier) {
    const aiUnits = this.units.filter((u) => !u.dead && u.team === 'ai');
    const playerUnits = this.units.filter((u) => !u.dead && u.team === 'player');
    if (aiUnits.length === 0 || playerUnits.length === 0) return;

    this.emitSfx('ability');

    if (mod.kind === 'royal_aegis') {
      const targets = aiUnits.slice(0, 6);
      for (const a of targets) {
        a.damageReduction = Math.max(a.damageReduction, 0.25);
        a.damageReductionTimer = Math.max(a.damageReductionTimer, 3.5);
      }
      const lead = targets[0];
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'buff_aura',
        x: lead.x,
        y: lead.y - 8,
        radius: 75,
        color: '#38bdf8',
        age: 0,
        duration: 0.7,
      });
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: ARENA_W * 0.5,
        y: 120,
        text: 'ROYAL AEGIS!',
        color: '#fde047',
        age: 0,
        duration: 1.15,
        isCrit: true,
      });
    } else if (mod.kind === 'chaos_meteor') {
      const target = playerUnits[Math.floor(Math.random() * playerUnits.length)];
      const source = aiUnits[0];
      const dmg = Math.round(28 + this.elapsed * 0.9);
      for (const p of playerUnits) {
        if (Math.hypot(p.x - target.x, p.y - target.y) <= 78) {
          this.applyDamage(source, p, dmg);
        }
      }
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'explosion',
        x: target.x,
        y: target.y,
        radius: 78,
        color: '#ef4444',
        age: 0,
        duration: 0.65,
      });
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: target.x,
        y: target.y - 34,
        text: 'HELLFIRE!',
        color: '#fb923c',
        age: 0,
        duration: 1.1,
        isCrit: true,
      });
    } else if (mod.kind === 'primal_howl') {
      for (const a of aiUnits) {
        a.buffTimer = Math.max(a.buffTimer, 3.5);
        a.buffAtkSpdMult = Math.max(a.buffAtkSpdMult, 1.22);
        a.buffDmgMult = Math.max(a.buffDmgMult, 1.22);
      }
      const lead = aiUnits[0];
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'buff_aura',
        x: lead.x,
        y: lead.y,
        radius: 90,
        color: '#22c55e',
        age: 0,
        duration: 0.75,
      });
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: ARENA_W * 0.5,
        y: 130,
        text: 'PRIMAL HOWL!',
        color: '#4ade80',
        age: 0,
        duration: 1.1,
        isCrit: true,
      });
    } else if (mod.kind === 'frost_nova') {
      const center = playerUnits[Math.floor(Math.random() * playerUnits.length)];
      const source = aiUnits[0];
      for (const p of playerUnits) {
        if (Math.hypot(p.x - center.x, p.y - center.y) <= 85) {
          p.stunTimer = Math.max(p.stunTimer, 0.75);
          p.chillTimer = Math.max(p.chillTimer ?? 0, 2.8);
          this.applyDamage(source, p, 18);
        }
      }
      for (const a of aiUnits.slice(0, 5)) {
      }
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'frost_nova',
        x: center.x,
        y: center.y,
        radius: 85,
        color: '#38bdf8',
        age: 0,
        duration: 0.7,
      });
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: center.x,
        y: center.y - 34,
        text: 'FROST NOVA!',
        color: '#bae6fd',
        age: 0,
        duration: 1.1,
        isCrit: true,
      });
    } else if (mod.kind === 'orbital_overclock') {
      for (const a of aiUnits) {
        a.buffTimer = Math.max(a.buffTimer, 3.5);
        a.buffAtkSpdMult = Math.max(a.buffAtkSpdMult, 1.2);
      }
      const lead = aiUnits[0];
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'level_glow',
        x: lead.x,
        y: lead.y,
        radius: 95,
        color: '#a855f7',
        age: 0,
        duration: 0.7,
      });
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: ARENA_W * 0.5,
        y: 120,
        text: 'OVERCLOCK!',
        color: '#c084fc',
        age: 0,
        duration: 1.1,
        isCrit: true,
      });
    } else if (mod.kind === 'shatter_pulse') {
      const target = playerUnits[Math.floor(Math.random() * playerUnits.length)];
      const source = aiUnits[0];
      for (const p of playerUnits) {
        if (Math.hypot(p.x - target.x, p.y - target.y) <= 74) {
          this.applyDamage(source, p, 32);
        }
      }
      for (const a of aiUnits.slice(0, 6)) {
        a.buffTimer = Math.max(a.buffTimer, 3.0);
        a.buffDmgMult = Math.max(a.buffDmgMult, 1.16);
      }
      this.effects.push(
        {
          id: this.nextId('fx'),
          kind: 'lightning_arc',
          x: source.x,
          y: source.y - 14,
          x2: target.x,
          y2: target.y - 10,
          radius: 40,
          color: '#fbbf24',
          age: 0,
          duration: 0.45,
        },
        {
          id: this.nextId('fx'),
          kind: 'explosion',
          x: target.x,
          y: target.y,
          radius: 72,
          color: '#a855f7',
          age: 0,
          duration: 0.6,
        }
      );
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: target.x,
        y: target.y - 36,
        text: 'SHATTER RIFT!',
        color: '#fde047',
        age: 0,
        duration: 1.2,
        isCrit: true,
      });
    }
  }

  /**
   * Advances the real-time battle simulation by dt seconds.
   */
  step(dt: number) {
    if (this.finished) return;
    const clampedDt = Math.min(dt, 0.05);
    this.elapsed += clampedDt;
    this.stepParity = (this.stepParity + 1) & 1;
    if (this.sfxCooldown > 0) this.sfxCooldown -= clampedDt;

    // Rare anti-stall safety overtime (2m00s normal / 4m00s boss); normal battles finish organically in 30-50s
    const overtimeStart = this.bossEntityConfig ? 240 : 120;
    const overtimeMult = this.elapsed > overtimeStart ? 1 + (this.elapsed - overtimeStart) * 0.03 : 1;
    if (!this.overtimeAnnounced && this.elapsed > overtimeStart) {
      this.overtimeAnnounced = true;
      this.callbacks.onImpactEvent?.('overtime');
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: ARENA_W * 0.5,
        y: ARENA_H * 0.44,
        text: 'OVERTIME! DMG SURGE!',
        color: '#fb923c',
        age: 0,
        duration: 1.8,
        isCrit: true,
      });
    }

    // Story Mode Time Challenge real-time limit check
    if (this.challengeConfig?.timeLimitSec && this.elapsed >= this.challengeConfig.timeLimitSec) {
      const aiStillAlive = this.units.some((u) => u.team === 'ai' && !u.dead);
      if (aiStillAlive) {
        this.finished = true;
        this.winner = 'ai';
        this.timedOut = true;
        this.floatingTexts.push({
          id: this.nextId('ft'),
          x: ARENA_W * 0.5,
          y: ARENA_H * 0.42,
          text: 'TIME UP!',
          color: '#f87171',
          age: 0,
          duration: 1.5,
          isCrit: true,
        });
        return;
      }
    }

    // Story Mode Reinforcement Challenge live periodic spawns
    if (
      this.challengeConfig?.reinforcement &&
      this.reinforcementSpawnsDone < this.challengeConfig.reinforcement.maxSpawns
    ) {
      this.reinforcementTimer -= clampedDt;
      if (this.reinforcementTimer <= 0) {
        this.reinforcementTimer = this.challengeConfig.reinforcement.intervalSec;
        this.spawnChallengeReinforcement();
      }
    }

    // Story Mode Boss Special Ability periodic trigger (uses the same unit/effect/damage pipeline)
    if (this.bossModifier) {
      this.bossModifierTimer -= clampedDt;
      if (this.bossModifierTimer <= 0) {
        this.bossModifierTimer = this.bossModifier.intervalSec;
        this.triggerBossModifier(this.bossModifier);
      }
    }

    // 1. Update Units & Pending Telegraphs (alternate traversal order each tick for 100% Player vs AI fairness)
    const livingUnits = this.units.filter((u) => !u.dead);
    this.resolvePendingTelegraphs(clampedDt, livingUnits);
    const unitCount = this.units.length;
    for (let idx = 0; idx < unitCount; idx++) {
      const u = this.units[this.stepParity === 0 ? idx : unitCount - 1 - idx];
      if (!u) continue;
      if (u.dead) {
        u.deathTimer += clampedDt;
        continue;
      }

      if (u.isBossUnit) {
        this.updateBossBehavior(u, clampedDt, livingUnits, overtimeMult);
      }

      const def = CHARACTER_MAP[u.characterId];
      if (!def) continue;

      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - clampedDt * 5);
      if (u.animTimer > 0) u.animTimer += clampedDt;

      // Status timers
      if (u.poisonTimer > 0) {
        u.poisonTimer -= clampedDt;
        const pDmg = u.poisonDps * clampedDt;
        u.hp -= pDmg;
        if (u.hp <= 0) {
          this.killUnit(u);
          continue;
        }
      }
      if (u.buffTimer > 0) {
        u.buffTimer -= clampedDt;
        if (u.buffTimer <= 0) {
          u.buffAtkSpdMult = 1;
          u.buffDmgMult = 1;
        }
      }
      if (u.damageReductionTimer > 0) {
        u.damageReductionTimer -= clampedDt;
        if (u.damageReductionTimer <= 0) {
          u.damageReduction = 0;
        }
      }
      if (u.shieldVisualTimer && u.shieldVisualTimer > 0) {
        u.shieldVisualTimer = Math.max(0, u.shieldVisualTimer - clampedDt);
      }
      if (u.chillTimer && u.chillTimer > 0) {
        u.chillTimer = Math.max(0, u.chillTimer - clampedDt);
      }
      const chillMoveMult = (u.chillTimer ?? 0) > 0 ? 0.65 : 1;
      const chillAtkMult = (u.chillTimer ?? 0) > 0 ? 0.8 : 1;

      // Knockback velocity decay
      if (Math.hypot(u.knockbackVx, u.knockbackVy) > 2) {
        u.x = clamp(u.x + u.knockbackVx * clampedDt, 34, ARENA_W - 34);
        u.y = clamp(u.y + u.knockbackVy * clampedDt, 36, ARENA_H - 36);
        u.knockbackVx *= Math.pow(0.04, clampedDt);
        u.knockbackVy *= Math.pow(0.04, clampedDt);
      }

      if (u.stunTimer > 0) {
        u.stunTimer -= clampedDt;
        u.animState = 'hit';
        continue;
      }

      // Specialist Assassin behaviour: disappear from original position -> reappear behind enemy back row -> strike!
      if (isAssassinUnit(u.characterId) && !u.isBossUnit) {
        if (u.assassinPhase === 'ready') {
          u.assassinTimer = (u.assassinTimer ?? 0) - clampedDt;
          u.vx = 0;
          u.vy = 0;
          u.animState = 'idle';
          if (u.assassinTimer <= 0) {
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'smoke_poof',
              x: u.x,
              y: u.y - 12,
              radius: 26,
              color: u.characterId === 'scrap_imp' ? '#a855f7' : '#e879f9',
              age: 0,
              duration: 0.42,
            });
            u.vanished = true;
            u.assassinPhase = 'vanished';
            u.assassinTimer = 0.44;
            u.targetUid = null;
            u.vx = 0;
            u.vy = 0;
          }
          continue;
        }
        if (u.assassinPhase === 'vanished') {
          u.assassinTimer = (u.assassinTimer ?? 0) - clampedDt;
          u.vx = 0;
          u.vy = 0;
          if (u.assassinTimer <= 0) {
            const visibleEnemies = livingUnits.filter(
              (o) => o.team !== u.team && !o.dead && !o.vanished
            );
            if (visibleEnemies.length === 0 && this.elapsed < 1.1) {
              u.assassinTimer = 0.08;
              continue;
            }
            const rearEnemies = visibleEnemies.filter(
              (e) => this.getUnitLine(e) === 'rearline' && e.assassinPhase !== 'reappeared'
            );
            const midEnemies = visibleEnemies.filter(
              (e) => this.getUnitLine(e) === 'midline' && e.assassinPhase !== 'reappeared'
            );
            const backRow = (
              rearEnemies.length > 0
                ? rearEnemies
                : midEnemies.length > 0
                ? midEnemies
                : visibleEnemies
            )
              .slice()
              .sort((a, b) => a.x - b.x);

            const idx = u.assassinIndex ?? 0;
            const anchor = backRow.length > 0 ? backRow[idx % backRow.length] : null;
            const spreadOffset = ((idx % 3) - 1) * 26;
            const reappearX = anchor
              ? clamp(anchor.x + spreadOffset, 58, ARENA_W - 58)
              : clamp(u.homeX ?? ARENA_W * 0.5, 58, ARENA_W - 58);
            const reappearY =
              u.team === 'player'
                ? clamp(
                    (backRow.length > 0 ? Math.min(...backRow.map((e) => e.y)) : 120) - 38,
                    66,
                    ARENA_H - 56
                  )
                : clamp(
                    (backRow.length > 0 ? Math.max(...backRow.map((e) => e.y)) : ARENA_H - 120) + 38,
                    92,
                    ARENA_H - 28
                  );

            u.x = reappearX;
            u.y = reappearY;
            u.vanished = false;
            u.assassinPhase = 'reappeared';
            u.attackCooldown = 0.12;
            u.animState = 'attack';
            u.actionAnimDuration = 0.34;
            u.animTimer = 0.01;
            u.facing = anchor && anchor.x < u.x ? -1 : 1;

            this.effects.push(
              {
                id: this.nextId('fx'),
                kind: 'smoke_poof',
                x: u.x,
                y: u.y - 12,
                radius: 28,
                color: u.characterId === 'scrap_imp' ? '#c084fc' : '#f472b6',
                age: 0,
                duration: 0.44,
              },
              {
                id: this.nextId('fx'),
                kind: 'slash',
                x: u.x,
                y: u.y - 14,
                radius: 24,
                color: '#f0abfc',
                age: 0,
                duration: 0.24,
              }
            );
          }
          continue;
        }
      }

      // Cooldown ticks
      u.attackCooldown = Math.max(0, u.attackCooldown - clampedDt);
      u.abilityCooldown = Math.max(0, u.abilityCooldown - clampedDt);
      if (u.isMainHero) {
        u.mainHeroActive2Cooldown = Math.max(0, (u.mainHeroActive2Cooldown ?? 0) - clampedDt);
        const hasPossessionTargets = u.mainHeroId !== 'witch_doctor' || this.units.some((enemy) => enemy.team !== u.team && !enemy.dead && !enemy.isMainHero && !enemy.siegeStructure);
        if (u.team === 'ai' && u.mainHeroId && u.abilityCooldown <= 0 && hasPossessionTargets && this.hasMainHeroSignatureAbility(u.mainHeroId)) {
          this.activateMainHeroActive(u.uid, 1);
          if (u.dead) continue;
        }
      }

      // Acquire / Validate target with crowd-aware distribution so units don't dogpile one foe
      const target = this.selectTarget(u, livingUnits);
      u.targetUid = target ? target.uid : null;

      if (!target) {
        // Finish an in-progress exported attack before returning to idle, even if its target disappears.
        if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
          u.animState = 'idle';
        }
        continue;
      }

      const dx = target.x - u.x;
      const dy = target.y - u.y;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) {
        u.facing = dx >= 0 ? 1 : -1;
      }

      const effectiveRange = u.attackRange + target.radius + u.radius * 0.7;
      const isHealingAlly = target.team === u.team;
      const unitLine = this.getUnitLine(u);
      const isBackline = unitLine !== 'frontline';

      const hasFriendlyFrontline =
        isBackline &&
        livingUnits.some(
          (o) =>
            o.team === u.team &&
            !o.dead &&
            !o.vanished &&
            o.assassinPhase !== 'reappeared' &&
            this.getUnitLine(o) === 'frontline'
        );
      // Ranged units must not become the first attacking line while friendly frontline is closing to clash
      const waitingForFrontlineClash =
        isBackline &&
        !isHealingAlly &&
        !this.frontlineEngaged &&
        hasFriendlyFrontline &&
        this.elapsed < 2.6 &&
        dist > 155;

      // Regular unit abilities are disabled: combat relies on each unit's distinct basic attack.
      // Story bosses retain their separate, dedicated boss-phase mechanics.

      // Attack / Heal when inside range — with smart tactical kiting for backline units under melee pressure
      if (dist <= effectiveRange) {
        u.vx = 0;
        u.vy = 0;
        if (waitingForFrontlineClash) {
          u.attackCooldown = Math.max(u.attackCooldown, 0.06);
          if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
            u.animState = 'idle';
          }
          continue;
        }
        const canBackstep =
          !isHealingAlly &&
          !u.isStationary &&
          (def.attackType === 'ranged' || def.attackType === 'laser' || def.attackType === 'magic' || def.attackType === 'heal') &&
          dist < 88 &&
          u.attackCooldown > 0.14;

        if (canBackstep) {
          const flipY = u.team === 'player' ? 1 : -1;
          const awayX = -dx / (dist || 1);
          const awayY = -dy / (dist || 1);
          // Smoothly reposition backward/diagonally away from melee diver while attack is recharging
          const kiteSpeed = u.moveSpeed * 0.68 * chillMoveMult;
          const stepX = awayX * kiteSpeed * clampedDt;
          const stepY =
            (awayY * flipY >= -0.2 ? awayY : flipY * 0.65) * kiteSpeed * clampedDt;
          const nextX = clamp(u.x + stepX, 42, ARENA_W - 42);
          const nextY = clamp(u.y + stepY, 82, ARENA_H - 42);
          u.vx = (nextX - u.x) / Math.max(0.001, clampedDt);
          u.vy = (nextY - u.y) / Math.max(0.001, clampedDt);
          u.x = nextX;
          u.y = nextY;
          const animDur = u.actionAnimDuration ?? 0.34;
          if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > animDur) {
            u.animState = 'walk';
          }
        }

        // Never restart a second swing while the exported non-looping attack is still playing.
        if (
          u.attackCooldown <= 0 &&
          (u.animState === 'attack' || u.animState === 'ability') &&
          u.animTimer <= (u.actionAnimDuration ?? 0.42)
        ) {
          continue;
        }

        if (u.attackCooldown <= 0) {
          if (isHealingAlly) {
            this.performHealAction(u, target);
          } else {
            if (!isBackline && !isAssassinUnit(u.characterId)) {
              this.frontlineEngaged = true;
            }
            this.performBasicAttack(u, target, overtimeMult);
          }
          const finalAtkSpd = u.attackSpeed * u.buffAtkSpdMult * chillAtkMult;
          u.attackCooldown = def.attackType === 'heal' ? Math.max(3.2, 3.8 / Math.max(0.5, finalAtkSpd)) : 1.18 / Math.max(0.24, finalAtkSpd);
          u.actionAnimDuration = getArkanaAnimationDuration(u.characterId, 'attack') ?? clamp(0.56 / Math.max(0.45, finalAtkSpd), 0.24, 0.64);
          u.animState = 'attack';
          u.animTimer = 0.01;
        } else if (!canBackstep) {
          const animDur = u.actionAnimDuration ?? 0.34;
          if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > animDur) {
            u.animState = 'idle';
          }
        }
      } else if (isBackline) {
        // 3-LINE FORMATION POSITIONING:
        // - Midline units hold smoothly behind surviving friendly Frontline, advancing into range cleanly.
        // - Rearline units hold behind surviving friendly Midline (or Frontline), advancing smoothly if protective lines fall.
        const flipY = u.team === 'player' ? 1 : -1;
        const myLine: CombatLine = u.combatLine ?? getUnitCombatLine(def);
        const friendlyFront = livingUnits.filter(
          (o) =>
            o.team === u.team &&
            !o.dead &&
            !o.vanished &&
            o.assassinPhase !== 'reappeared' &&
            o.uid !== u.uid &&
            (o.combatLine ?? (CHARACTER_MAP[o.characterId] ? getUnitCombatLine(CHARACTER_MAP[o.characterId]!) : 'frontline')) === 'frontline'
        );
        const friendlyMid = livingUnits.filter(
          (o) =>
            o.team === u.team &&
            !o.dead &&
            !o.vanished &&
            o.assassinPhase !== 'reappeared' &&
            o.uid !== u.uid &&
            (o.combatLine ?? (CHARACTER_MAP[o.characterId] ? getUnitCombatLine(CHARACTER_MAP[o.characterId]!) : 'midline')) === 'midline'
        );
        const protectiveScreen =
          myLine === 'rearline'
            ? friendlyMid.length > 0
              ? friendlyMid
              : friendlyFront
            : friendlyFront;

        // Snipers are true stand-ground units: they never advance, even after their
        // protective frontline or midline has been eliminated.
        if (def.role === 'Sniper') {
          u.vx = 0;
          u.vy = 0;
          if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
            u.animState = 'idle';
          }
          continue;
        }

        // Other stationary units hold their assigned rear row while any protective screen stands
        if (u.isStationary && protectiveScreen.length > 0) {
          u.vx = 0;
          u.vy = 0;
          if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
            u.animState = 'idle';
          }
          continue;
        }

        // Compute the active protective screen Y line so midline stays behind frontline and rearline behind midline
        let safeFrontCapY: number | null = null;
        if (protectiveScreen.length > 0) {
          const sortedScreen = [...protectiveScreen].sort((a, b) =>
            u.team === 'player' ? a.y - b.y : b.y - a.y
          );
          const leadCount = Math.max(1, Math.ceil(sortedScreen.length * 0.6));
          let sumY = 0;
          for (let k = 0; k < leadCount; k++) sumY += sortedScreen[k].y;
          const screenY = sumY / leadCount;
          const lineBuffer =
            myLine === 'midline'
              ? u.isFlying
                ? 84
                : 108
              : friendlyMid.length > 0
              ? 112
              : 158;
          safeFrontCapY = clamp(screenY + flipY * lineBuffer, 46, ARENA_H - 46);
        }

        // Healers with no wounded ally advance smoothly to support distance behind their frontline and hold cleanly
        if (def.attackType === 'heal' && !isHealingAlly && protectiveScreen.length > 0 && safeFrontCapY !== null) {
          const holdY = safeFrontCapY;
          const distFromHold = Math.abs(u.y - holdY);
          if (distFromHold <= 18) {
            u.vx = 0;
            u.vy = 0;
            if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
              u.animState = 'idle';
            }
            continue;
          }
        }

        // Compute the minimal valid attack/heal position preserving assigned column (homeX)
        const homeX = u.homeX ?? u.x;
        const desiredDist = Math.max(40, effectiveRange * 0.94);
        // Keep ranged and support units in their assigned formation columns.
        // Following a target's X position pulled whole rear rows towards the arena centre.
        const goalX = clamp(homeX, 42, ARENA_W - 42);

        const horizOffset = target.x - goalX;
        const vertReach = Math.sqrt(Math.max(16, desiredDist * desiredDist - horizOffset * horizOffset));
        let goalY = clamp(target.y + flipY * vertReach, 44, ARENA_H - 44);

        // Never advance past our own melee frontline screen while friendly melee remain alive
        if (safeFrontCapY !== null) {
          goalY =
            u.team === 'player'
              ? Math.max(safeFrontCapY, goalY)
              : Math.min(safeFrontCapY, goalY);
        }

        // Never needlessly retreat backward past current position if target is already forward
        const targetIsAhead = (target.y - u.y) * flipY < 0;
        if (targetIsAhead) {
          goalY = u.team === 'player' ? Math.min(u.y, goalY) : Math.max(u.y, goalY);
        }

        const toGoalX = goalX - u.x;
        const toGoalY = goalY - u.y;
        const distToGoal = Math.hypot(toGoalX, toGoalY);

        if (distToGoal <= 3) {
          // Already positioned as far forward as safe behind frontline; hold row and wait for range
          u.vx = 0;
          u.vy = 0;
          if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
            u.animState = 'idle';
          }
        } else {
          const effSpeed = u.moveSpeed * chillMoveMult;
          const steer = this.computeBacklineSteering(u, goalX, goalY, livingUnits);
          const stepLen = Math.min(effSpeed * clampedDt, distToGoal);
          const nextX = clamp(u.x + steer.x * stepLen, 36, ARENA_W - 36);
          let nextY = clamp(u.y + steer.y * stepLen, 38, ARENA_H - 38);
          if (safeFrontCapY !== null) {
            // Only cap forward movement; never teleport a unit backward if melee moved behind it
            const forwardCapY =
              u.team === 'player'
                ? Math.min(u.y, safeFrontCapY)
                : Math.max(u.y, safeFrontCapY);
            nextY =
              u.team === 'player'
                ? Math.max(forwardCapY, nextY)
                : Math.min(forwardCapY, nextY);
          }
          u.vx = (nextX - u.x) / Math.max(0.001, clampedDt);
          u.vy = (nextY - u.y) / Math.max(0.001, clampedDt);
          u.x = nextX;
          u.y = nextY;
          if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
            u.animState = 'walk';
          }
        }
      } else {
        // FRONTLINE / MELEE: Advance naturally to engage enemies with crowd-aware slots
        const effSpeed = u.moveSpeed * chillMoveMult;
        const steer = this.computeSteering(u, target, livingUnits, effectiveRange);
        const desiredStep = effSpeed * clampedDt;
        const gapToRange = Math.max(0, dist - effectiveRange + 2);
        const actualStep = Math.min(desiredStep, Math.max(desiredStep * 0.45, gapToRange));
        u.vx = steer.x * (actualStep / Math.max(0.001, clampedDt));
        u.vy = steer.y * (actualStep / Math.max(0.001, clampedDt));
        const minMoveY = u.assassinPhase === 'reappeared' ? 64 : 96;
        const maxMoveY = u.assassinPhase === 'reappeared' ? ARENA_H - 26 : ARENA_H - 40;
        u.x = clamp(u.x + steer.x * actualStep, 50, ARENA_W - 50);
        u.y = clamp(u.y + steer.y * actualStep, minMoveY, maxMoveY);
        if ((u.animState !== 'attack' && u.animState !== 'ability') || u.animTimer > (u.actionAnimDuration ?? 0.42)) {
          u.animState = 'walk';
        }
      }
    }

    // Crisp anti-overlap relaxation: prevents unit blobs & overlapping silhouettes while
    // NEVER shoving engaged melee units out of strike reach or causing jitter.
    const activeAlive = this.units.filter((u) => !u.dead && !u.vanished);
    if (this.stepParity === 1) activeAlive.reverse();
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < activeAlive.length; i++) {
        const a = activeAlive[i];
        for (let j = i + 1; j < activeAlive.length; j++) {
          const b = activeAlive[j];
          if (a.isFlying !== b.isFlying) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const sameTeam = a.team === b.team;
          const enemyReachCap = Math.max(
            32,
            Math.max(a.attackRange, b.attackRange) + a.radius + b.radius * 0.65 - 2
          );
          const minGap = sameTeam
            ? Math.max(52, (a.radius + b.radius) * 1.72 + 16)
            : Math.min(Math.max(38, (a.radius + b.radius) * 1.42 + 8), enemyReachCap);
          if (dist < minGap) {
            const nx = dist > 0.01 ? dx / dist : Math.cos(a.seed + j);
            const ny = dist > 0.01 ? dy / dist : Math.sin(a.seed + j);
            const aSwinging = a.animState === 'attack' || a.animState === 'ability';
            const bSwinging = b.animState === 'attack' || b.animState === 'ability';
            const basePush = Math.min(11.5, (minGap - dist) * 0.52) * Math.min(1, clampedDt * 18);
            const pushA = aSwinging && sameTeam ? basePush * 0.45 : basePush;
            const pushB = bSwinging && sameTeam ? basePush * 0.45 : basePush;
            if (!a.isStationary) {
              const aMinY = a.assassinPhase === 'reappeared' ? 64 : 88;
              const aMaxY = a.assassinPhase === 'reappeared' ? ARENA_H - 26 : ARENA_H - 40;
              a.x = clamp(a.x - nx * pushA, 48, ARENA_W - 48);
              a.y = clamp(a.y - ny * pushA, aMinY, aMaxY);
            }
            if (!b.isStationary) {
              const bMinY = b.assassinPhase === 'reappeared' ? 64 : 88;
              const bMaxY = b.assassinPhase === 'reappeared' ? ARENA_H - 26 : ARENA_H - 40;
              b.x = clamp(b.x + nx * pushB, 48, ARENA_W - 48);
              b.y = clamp(b.y + ny * pushB, bMinY, bMaxY);
            }
          }
        }
      }
    }

    // Remove finished death animations
    this.units = this.units.filter(
      (u) => !u.dead || u.deathTimer < (getArkanaAnimationDuration(u.characterId, 'death') ?? 0.5)
    );

    // 2. Update Projectiles
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      if (p.targetUid) {
        const tgt = this.units.find((u) => u.uid === p.targetUid && !u.dead && !u.vanished);
        if (tgt) {
          p.targetX = tgt.x;
          p.targetY = tgt.y - (tgt.isFlying ? 12 : 6);
        }
      }
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 7) p.trail.shift();

      if (p.curveOffset && p.startX !== undefined && p.startY !== undefined) {
        const totalDist = Math.max(18, Math.hypot(p.targetX - p.startX, p.targetY - p.startY));
        const nextProg = Math.min(1, (p.progress ?? 0) + (p.speed * clampedDt) / totalDist);
        p.progress = nextProg;
        const baseX = p.startX + (p.targetX - p.startX) * nextProg;
        const baseY = p.startY + (p.targetY - p.startY) * nextProg;
        const nx = -(p.targetY - p.startY) / totalDist;
        const ny = (p.targetX - p.startX) / totalDist;
        const arc = Math.sin(nextProg * Math.PI) * p.curveOffset;
        p.x = baseX + nx * arc;
        p.y = baseY + ny * arc;
        if (nextProg >= 0.99 || Math.hypot(p.targetX - p.x, p.targetY - p.y) <= 10) {
          this.resolveProjectileHit(p);
          p.alive = false;
        }
      } else {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        const stepDist = p.speed * clampedDt;

        if (dist <= stepDist + 8) {
          this.resolveProjectileHit(p);
          p.alive = false;
        } else {
          p.x += (dx / dist) * stepDist;
          p.y += (dy / dist) * stepDist;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);

    // 3. Update Visual Effects & Floating Texts (with soft caps so 3x speed late-game waves stay locked at 60 FPS)
    for (const fx of this.effects) {
      fx.age += clampedDt;
    }
    this.effects = this.effects.filter((fx) => fx.age < fx.duration);
    if (this.effects.length > 110) {
      // Never drop telegraphs or poison pools; prune oldest routine particles first
      const kept: VisualEffect[] = [];
      let excess = this.effects.length - 110;
      for (const fx of this.effects) {
        if (
          excess > 0 &&
          fx.kind !== 'telegraph_ring' &&
          fx.kind !== 'telegraph_cone' &&
          fx.kind !== 'poison_pool'
        ) {
          excess--;
          continue;
        }
        kept.push(fx);
      }
      this.effects = kept;
    }

    for (const ft of this.floatingTexts) {
      ft.age += clampedDt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.age < ft.duration);
    if (this.floatingTexts.length > 44) {
      const keptFt: FloatingText[] = [];
      let excessFt = this.floatingTexts.length - 44;
      for (const ft of this.floatingTexts) {
        if (excessFt > 0 && !ft.isCrit) {
          excessFt--;
          continue;
        }
        keptFt.push(ft);
      }
      this.floatingTexts = keptFt;
    }

    // 4. Victory / Defeat Check (with live Survival waves & Reinforcement spawns!)
    const playerAlive = this.units.some((u) => u.team === 'player' && !u.dead);
    let aiAlive = this.units.some((u) => u.team === 'ai' && !u.dead);

    if (playerAlive && !aiAlive) {
      // Spawn next Survival wave immediately if more waves remain
      if (this.challengeConfig?.waves && this.currentWaveIdx < this.challengeConfig.waves.length) {
        const nextWave = this.challengeConfig.waves[this.currentWaveIdx];
        this.currentWaveIdx++;
        this.spawnChallengeWave(nextWave);
        aiAlive = this.units.some((u) => u.team === 'ai' && !u.dead);
      } else if (
        this.challengeConfig?.reinforcement &&
        this.reinforcementSpawnsDone < this.challengeConfig.reinforcement.maxSpawns
      ) {
        // Fast-forward next reinforcement drop so there is zero dead air
        this.reinforcementTimer = this.challengeConfig.reinforcement.intervalSec;
        this.spawnChallengeReinforcement();
        aiAlive = this.units.some((u) => u.team === 'ai' && !u.dead);
      }
    }

    const siegeCastleDestroyed = this.units.some((u) => u.siegeStructure === 'castle' && u.dead);
    if (siegeCastleDestroyed) {
      this.finished = true;
      this.winner = 'ai';
      return;
    }

    if (!playerAlive || !aiAlive) {
      this.finished = true;
      if (playerAlive && !aiAlive) this.winner = 'player';
      else if (aiAlive && !playerAlive) this.winner = 'ai';
      else this.winner = 'draw';
    }
  }

  private getUnitLine(u: CombatUnit): CombatLine {
    if (u.combatLine) return u.combatLine;
    const def = CHARACTER_MAP[u.characterId];
    return def ? getUnitCombatLine(def) : 'frontline';
  }

  private selectTarget(u: CombatUnit, living: CombatUnit[]): CombatUnit | null {
    const def = CHARACTER_MAP[u.characterId];
    const enemies = living.filter((o) => o.team !== u.team && !o.dead && !o.vanished);
    if (enemies.length === 0) return null;

    const distTo = (cand: CombatUnit) => Math.hypot(cand.x - u.x, cand.y - u.y);
    const isInRangeOf = (cand: CombatUnit) =>
      distTo(cand) <= u.attackRange + cand.radius + u.radius * 0.7;

    // Healers check for wounded allies first — prioritizing allies ALREADY within heal range
    if (def?.targetPriority === 'lowest_hp_ally') {
      const woundedAllies = living.filter(
        (o) =>
          o.team === u.team &&
          !o.dead &&
          !o.vanished &&
          o.uid !== u.uid &&
          o.hp < o.maxHp * 0.96
      );
      if (woundedAllies.length > 0) {
        const inRangeWounded = woundedAllies.filter(isInRangeOf);
        const pool = inRangeWounded.length > 0 ? inRangeWounded : woundedAllies;
        pool.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        return pool[0];
      }
    }

    // Horde attackers push toward the keep. Nearby army defenders intercept first;
    // once the immediate threat is clear, attackers can destroy defensive towers before the keep.
    if (u.team === 'ai') {
      const nearbyDefenders = enemies
        .filter((enemy) => !enemy.siegeStructure && distTo(enemy) <= 122)
        .sort((a, b) => distTo(a) - distTo(b));
      if (nearbyDefenders.length > 0) return nearbyDefenders[0];

      const nearbyTowers = enemies
        .filter((enemy) => enemy.siegeStructure === 'tower' && distTo(enemy) <= 240)
        .sort((a, b) => distTo(a) - distTo(b));
      if (nearbyTowers.length > 0) return nearbyTowers[0];

      const castle = enemies.find((enemy) => enemy.siegeStructure === 'castle' && !enemy.dead);
      if (castle) return castle;
    }

    const isMeleeOrFrontline =
      def?.attackType === 'melee' || this.getUnitLine(u) === 'frontline';
    const isBacklineAttacker = !isMeleeOrFrontline;
    const isReappearedAssassin =
      isAssassinUnit(u.characterId) && u.assassinPhase === 'reappeared';

    // Partition opposing formation lines (exclude enemy assassins who teleported behind our backline
    // from counting as the opposing frontline wall)
    const enemyFrontline = enemies.filter(
      (e) => this.getUnitLine(e) === 'frontline' && e.assassinPhase !== 'reappeared'
    );
    const enemyMidline = enemies.filter(
      (e) => this.getUnitLine(e) === 'midline' && e.assassinPhase !== 'reappeared'
    );
    const enemyRearline = enemies.filter(
      (e) => this.getUnitLine(e) === 'rearline' && e.assassinPhase !== 'reappeared'
    );

    // Each unit acquires the nearest valid target and keeps attacking it until it is
    // defeated or otherwise invalid. This prevents target switching and split damage.
    const nearestWithRetention = (pool: CombatUnit[]): CombatUnit | null => {
      if (pool.length === 0) return null;
      if (u.targetUid) {
        const currentTarget = pool.find((enemy) => enemy.uid === u.targetUid);
        if (currentTarget) return currentTarget;
      }
      return pool.reduce((closest, candidate) =>
        distTo(candidate) < distTo(closest) ? candidate : closest
      );
    };

    // Assassins that have reappeared behind the enemy formation hunt the rear line first,
    // then the mid line, and only fall back to the nearest survivor when those lines are gone.
    if (isReappearedAssassin) {
      const assassinTargets =
        enemyRearline.length > 0
          ? enemyRearline
          : enemyMidline.length > 0
            ? enemyMidline
            : enemies;
      return nearestWithRetention(assassinTargets);
    }

    // Snipers remain at the rear and focus the enemy back line. They only switch to
    // mid/front line targets when no rear-line enemies remain.
    if (def?.role === 'Sniper') {
      const nearbyAssassins = enemies.filter(
        (enemy) => enemy.assassinPhase === 'reappeared' && distTo(enemy) <= 135
      );
      if (nearbyAssassins.length > 0) {
        return nearestWithRetention(nearbyAssassins);
      }
      const sniperTargets =
        enemyRearline.length > 0
          ? enemyRearline
          : enemyMidline.length > 0
            ? enemyMidline
            : enemies;
      return nearestWithRetention(sniperTargets);
    }

    // All other fighters attack the closest enemy and stay committed until it is defeated.
    return nearestWithRetention(enemies);
  }

  /**
   * Gentle row-preserving steering for backline units stepping forward ONLY to their minimal
   * valid attack position (maintains horizontal row spacing without drifting into melee).
   */
  private computeBacklineSteering(
    u: CombatUnit,
    goalX: number,
    goalY: number,
    living: CombatUnit[]
  ): { x: number; y: number } {
    const dx = goalX - u.x;
    const dy = goalY - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    const dirX = dx / dist;
    const dirY = dy / dist;

    let sepX = 0;
    let sepY = 0;
    for (const other of living) {
      if (other.uid === u.uid || other.dead) continue;
      if (u.isFlying !== other.isFlying) continue;
      if (other.team !== u.team) continue;
      const ox = u.x - other.x;
      const oy = u.y - other.y;
      const d = Math.hypot(ox, oy);
      const minSep = Math.max(36, (u.radius + other.radius) * 1.25 + 10);
      if (d > 0.01 && d < minSep) {
        const push = ((minSep - d) / minSep) * 1.1;
        sepX += (ox / d) * push;
        sepY += (oy / d) * push * 0.35;
      }
    }

    const tx = dirX + sepX;
    const ty = dirY + sepY;
    const mag = Math.hypot(tx, ty) || 1;
    return { x: tx / mag, y: ty / mag };
  }

  private computeSteering(
    u: CombatUnit,
    target: CombatUnit,
    living: CombatUnit[],
    effectiveRange: number
  ): { x: number; y: number } {
    const def = CHARACTER_MAP[u.characterId];
    let goalX = target.x;
    let goalY = target.y;

    // When multiple melee allies share the same target, fan into distinct angular engagement slots
    // around the target instead of walking onto the exact same point (melee-only, symmetric left-to-right for both teams)
    if (def?.attackType === 'melee' && target.team !== u.team) {
      const coAttackers = living.filter(
        (o) =>
          o.team === u.team &&
          !o.dead &&
          o.targetUid === target.uid &&
          CHARACTER_MAP[o.characterId]?.attackType === 'melee'
      );
      if (coAttackers.length > 1) {
        coAttackers.sort((a, b) => a.x - b.x || (a.uid < b.uid ? -1 : 1));
        const slotIdx = coAttackers.findIndex((o) => o.uid === u.uid);
        if (slotIdx >= 0) {
          const baseAng = u.team === 'player' ? Math.PI * 0.5 : -Math.PI * 0.5;
          const spreadStep = Math.min(0.85, (Math.PI * 1.15) / Math.max(2, coAttackers.length));
          const offset = (slotIdx - (coAttackers.length - 1) / 2) * spreadStep;
          const angle = u.team === 'player' ? baseAng - offset : baseAng + offset;
          const ringR = Math.max(28, effectiveRange * 0.84);
          goalX = clamp(target.x + Math.cos(angle) * ringR, 40, ARENA_W - 40);
          goalY = clamp(target.y + Math.sin(angle) * ringR, 42, ARENA_H - 42);
        }
      }
    }

    // Horde attackers follow their assigned curved lane while advancing on the keep.
    // Nearby defenders and towers can still intercept them through normal target selection.
    if (u.team === 'ai' && target.siegeStructure === 'castle' && u.siegeRouteStartX !== undefined) {
      const startX = u.siegeRouteStartX;
      const middleX = 320 + (startX - 320) * 0.45;
      const routeXAt = (routeY: number) => {
        if (routeY <= 300) return startX;
        if (routeY <= 520) {
          const t = (routeY - 300) / 220;
          return startX + (middleX - startX) * t;
        }
        const t = clamp((routeY - 520) / 270, 0, 1);
        return middleX + (320 - middleX) * t;
      };
      const waypointY = Math.min(790, u.y + 105);
      goalX = routeXAt(waypointY);
      goalY = waypointY;
    }

    const dx = goalX - u.x;
    const dy = goalY - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    let dirX = dx / dist;
    let dirY = dy / dist;

    // Soft separation + lateral bypass around blocking allies so row formations never jam or bunch
    let sepX = 0;
    let sepY = 0;
    for (const other of living) {
      if (other.uid === u.uid || other.dead) continue;
      if (u.isFlying !== other.isFlying) continue;
      const ox = u.x - other.x;
      const oy = u.y - other.y;
      const d = Math.hypot(ox, oy);
      const sameTeam = other.team === u.team;
      const minSep = sameTeam
        ? Math.max(38, (u.radius + other.radius) * 1.35 + 14)
        : Math.max(28, (u.radius + other.radius) * 1.1 + 10);
      if (d > 0.01 && d < minSep) {
        const push = ((minSep - d) / minSep) * (sameTeam ? 2.25 : 1.75);
        sepX += (ox / d) * push;
        sepY += (oy / d) * push;

        // If a friendly unit is directly between us and our goal, steer cleanly around its flank
        if (sameTeam) {
          const toOtherX = -ox / d;
          const toOtherY = -oy / d;
          const forwardDot = toOtherX * dirX + toOtherY * dirY;
          if (forwardDot > 0.5) {
            const bypassSide = u.x < other.x ? -1 : u.x > other.x ? 1 : u.seed % 2 > 1 ? 1 : -1;
            const tangentX = -dirY;
            const tangentY = dirX;
            const bypassWeight = (forwardDot - 0.5) * 1.85;
            sepX += tangentX * bypassSide * bypassWeight;
            sepY += tangentY * bypassSide * bypassWeight;
          }
        }
      }
    }

    const tx = dirX + sepX;
    const ty = dirY + sepY;
    const mag = Math.hypot(tx, ty) || 1;
    return { x: tx / mag, y: ty / mag };
  }

  private performBasicAttack(u: CombatUnit, target: CombatUnit, overtimeMult: number) {
    const def = CHARACTER_MAP[u.characterId];
    // Approved combat rules: attacks use their normal calculated damage; no critical-hit rolls.
    const dmg = Math.round(u.damage * u.buffDmgMult * overtimeMult);

    if (def.attackType === 'melee') {
      this.applyDamage(u, target, dmg);
      const isHeavySlam = def.archetype === 'brute' || def.archetype === 'golem';
      const isBruiser = def.archetype === 'reaver' || def.archetype === 'paladin' || def.archetype === 'knight';
      const isIceClaw = def.archetype === 'wolf';
      // Crisp, controlled physical knockback & hit recoil scaled to weapon weight (never flings targets across screen)
      if (!target.dead && !target.isBossUnit) {
        if (isHeavySlam) {
          this.applyKnockback(u, target, 58);
        } else if (isBruiser) {
          this.applyKnockback(u, target, 34);
        }
      }
      const slashRadius = isHeavySlam ? 22 : isBruiser ? 17 : 13;
      this.effects.push({
        id: this.nextId('fx'),
        kind: isHeavySlam ? 'quake_ring' : 'slash',
        x: (u.x + target.x) / 2,
        y: (u.y + target.y) / 2 - (isHeavySlam ? 2 : 10),
        radius: slashRadius,
        color: isIceClaw ? '#bae6fd' : def.archetype === 'paladin' ? '#e879f9' : def.archetype === 'goblin' ? '#c084fc' : '#f8fafc',
        age: 0,
        duration: isHeavySlam ? 0.24 : 0.17,
      });
      this.emitSfx('melee');
    } else if (def.id === 'thorn_weaver') {
      // Forest Druid: summons rising green vines directly from the ground beneath the target (no flying leaf projectile)
      this.applyDamage(u, target, dmg);
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'vine_eruption',
        x: target.x,
        y: target.y + 4,
        radius: 26,
        color: '#22c55e',
        age: 0,
        duration: 0.46,
      });
      this.emitSfx('magic');
    } else {
      const kind: Projectile['kind'] =
        def.attackType === 'laser'
          ? def.archetype === 'sniper'
            ? 'rail'
            : 'laser'
          : def.attackType === 'magic'
          ? 'magic'
          : def.attackType === 'aoe'
          ? def.archetype === 'mech'
            ? 'missile'
            : 'fireball'
          : def.archetype === 'alchemist'
          ? 'poison'
          : def.archetype === 'wasp'
          ? 'stinger'
          : 'arrow';

      const sx = u.x + u.facing * 8;
      const sy = u.y - (u.isFlying ? 22 : 14);
      const curveOffset =
        kind === 'poison'
          ? -18
          : kind === 'missile'
          ? (Math.floor(this.elapsed * 3) % 2 === 0 ? -20 : 20)
          : 0;

      this.projectiles.push({
        id: this.nextId('pr'),
        team: u.team,
        sourceUid: u.uid,
        targetUid: target.uid,
        x: sx,
        y: sy,
        startX: curveOffset ? sx : undefined,
        startY: curveOffset ? sy : undefined,
        progress: curveOffset ? 0 : undefined,
        curveOffset: curveOffset || undefined,
        targetX: target.x,
        targetY: target.y - 10,
        speed:
          kind === 'rail'
            ? 580
            : kind === 'laser'
            ? 440
            : kind === 'stinger'
            ? 410
            : kind === 'arrow'
            ? 370
            : 290,
        damage: dmg,
        kind,
        color: def.id === 'ember_drake' ? '#38bdf8' : def.palette.glow,
        aoeRadius: def.attackType === 'aoe' ? (kind === 'missile' ? 44 : 48) : 0,
        knockback: def.attackType === 'aoe' ? (kind === 'missile' ? 42 : 52) : 0,
        poisonDps: kind === 'poison' ? Math.round(dmg * 0.34) : 0,
        chillDuration: def.id === 'ember_drake' || def.id === 'skybow' ? 1.4 : 0,
        alive: true,
        isCrit: false,
        trail: [],
      });
      this.emitSfx(def.attackType === 'magic' || def.attackType === 'aoe' ? 'magic' : 'ranged');
    }
  }

  private performHealAction(u: CombatUnit, ally: CombatUnit) {
    const healAmt = Math.max(1, Math.round(u.damage * (0.48 + (u.abilityRank - 1) * 0.06)));
    this.projectiles.push({
      id: this.nextId('pr'),
      team: u.team,
      sourceUid: u.uid,
      targetUid: ally.uid,
      x: u.x,
      y: u.y - 18,
      targetX: ally.x,
      targetY: ally.y - 10,
      speed: 340,
      damage: -healAmt,
      kind: 'heal',
      color: '#4ade80',
      aoeRadius: 0,
      alive: true,
      trail: [],
    });
    this.emitSfx('heal');
  }

  private castAbility(
    u: CombatUnit,
    target: CombatUnit,
    living: CombatUnit[],
    overtimeMult: number
  ) {
    const def = CHARACTER_MAP[u.characterId];
    const rankMult = 1 + (u.abilityRank - 1) * 0.22;
    const dmgBase = Math.round(u.damage * u.buffDmgMult * rankMult * overtimeMult);
    const enemies = living.filter((o) => o.team !== u.team && !o.dead && !o.vanished);
    const allies = living.filter((o) => o.team === u.team && !o.dead && !o.vanished);

    this.emitSfx('ability');

    switch (def.abilityType) {
      case 'shield_wall': {
        // Orc Warrior — Bastion Shield: tactical barrier absorbing incoming frontline burst without stalling battles
        // Bastion retains temporary damage reduction and knockback without health shields.
        u.damageReduction = Math.max(u.damageReduction, 0.2);
        u.damageReductionTimer = Math.max(u.damageReductionTimer, 2.8);
        for (const a of allies) {
          if (a.uid !== u.uid && Math.hypot(a.x - u.x, a.y - u.y) < 84) {
            a.damageReduction = Math.max(a.damageReduction, 0.14);
            a.damageReductionTimer = Math.max(a.damageReductionTimer, 2.4);
          }
        }
        this.effects.push(
          {
            id: this.nextId('fx'),
            kind: 'buff_aura',
            x: u.x,
            y: u.y - 8,
            radius: 48,
            color: '#38bdf8',
            age: 0,
            duration: 0.55,
          },
          {
            id: this.nextId('fx'),
            kind: 'level_glow',
            x: u.x,
            y: u.y - 6,
            radius: 36,
            color: '#fbbf24',
            age: 0,
            duration: 0.65,
          }
        );
        this.floatingTexts.push({
          id: this.nextId('ft'),
          x: u.x,
          y: u.y - 36,
          text: 'BASTION!',
          color: '#fde047',
          age: 0,
          duration: 0.9,
          isCrit: false,
        });
        if (u.abilityUnlocked) {
          let hitAny = false;
          for (const e of enemies) {
            const d = Math.hypot(e.x - u.x, e.y - u.y);
            if (d < 68) {
              hitAny = true;
              this.applyDamage(u, e, Math.round(dmgBase * 0.72));
              this.applyKnockback(u, e, 165);
            }
          }
          if (hitAny) {
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'quake_ring',
              x: u.x,
              y: u.y,
              radius: 68,
              color: '#fbbf24',
              age: 0,
              duration: 0.42,
            });
          }
        }
        break;
      }

      case 'energy_barrier': {
        // Ice Golem — Frost Barrier: crystalline glacier dome absorbing incoming hits cleanly
        // Frost Barrier retains temporary damage reduction and knockback without health shields.
        u.damageReduction = Math.max(u.damageReduction, 0.15);
        u.damageReductionTimer = Math.max(u.damageReductionTimer, 2.4);
        for (const a of allies) {
          if (a.uid !== u.uid && Math.hypot(a.x - u.x, a.y - u.y) < 78) {
          }
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'hex_barrier',
          x: u.x,
          y: u.y - 10,
          radius: 44,
          color: '#22d3ee',
          age: 0,
          duration: 0.54,
        });
        if (u.abilityUnlocked) {
          for (const e of enemies) {
            const d = Math.hypot(e.x - u.x, e.y - u.y);
            if (d < 68) {
              this.applyDamage(u, e, Math.round(dmgBase * 0.72));
              this.applyKnockback(u, e, 145);
              this.effects.push({
                id: this.nextId('fx'),
                kind: 'lightning_arc',
                x: u.x,
                y: u.y - 14,
                x2: e.x,
                y2: e.y - 10,
                radius: 8,
                color: '#22d3ee',
                age: 0,
                duration: 0.28,
              });
            }
          }
        }
        break;
      }

      case 'plasma_twin': {
        // Nightblade Assassin — Twin Nightblades: rapid dual close-range shadow slashes + Shadow Step haste
        const strikeCount = u.abilityUnlocked ? 3 : 2;
        const strikeDmg = Math.round(dmgBase * 0.78);
        const nearbyFoes = enemies.filter(
          (e) => Math.hypot(e.x - u.x, e.y - u.y) <= u.attackRange + e.radius + 36
        );
        const targets = nearbyFoes.length > 0 ? nearbyFoes : [target];
        for (let i = 0; i < strikeCount; i++) {
          const t = targets[i % targets.length];
          if (!t || t.dead) continue;
          this.applyDamage(u, t, strikeDmg);
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'slash',
            x: (u.x + t.x) / 2 + (i - 0.5) * 8,
            y: (u.y + t.y) / 2 - 10 + (i % 2 === 0 ? -4 : 4),
            radius: 17,
            color: i % 2 === 0 ? '#e879f9' : '#c084fc',
            age: 0,
            duration: 0.22,
          });
        }
        if (u.abilityUnlocked) {
          u.buffTimer = Math.max(u.buffTimer, 2.8);
          u.buffAtkSpdMult = Math.max(u.buffAtkSpdMult, 1.35);
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'frenzy_burst',
            x: u.x,
            y: u.y - 12,
            radius: 26,
            color: '#c084fc',
            age: 0,
            duration: 0.35,
          });
        }
        break;
      }

      case 'volley':
      case 'stinger_burst': {
        const shots = def.abilityType === 'volley' ? 3 : u.abilityUnlocked ? 3 : 2;
        const sortedEnemies = [...enemies].sort(
          (a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)
        );
        for (let i = 0; i < shots; i++) {
          const t = sortedEnemies[i % sortedEnemies.length];
          if (!t) break;
          const spreadIdx = i - (shots - 1) / 2;
          const sx = u.x + u.facing * 6;
          const sy = u.y - (u.isFlying ? 22 : 16);
          const curveOffset = def.abilityType === 'volley' ? spreadIdx * 20 : spreadIdx * 16;
          this.projectiles.push({
            id: this.nextId('pr'),
            team: u.team,
            sourceUid: u.uid,
            targetUid: t.uid,
            x: sx,
            y: sy,
            startX: curveOffset ? sx : undefined,
            startY: curveOffset ? sy : undefined,
            progress: curveOffset ? 0 : undefined,
            curveOffset: curveOffset || undefined,
            targetX: t.x,
            targetY: t.y - 10,
            speed:
              def.abilityType === 'stinger_burst'
                ? 435
                : u.abilityUnlocked
                ? 435
                : 385,
            damage: Math.round(dmgBase * (u.abilityUnlocked ? 0.95 : 0.78)),
            kind: def.abilityType === 'volley' ? 'arrow' : 'stinger',
            color: def.palette.glow,
            aoeRadius: 0,
            poisonDps: def.abilityType === 'stinger_burst' ? Math.round(dmgBase * 0.36) : 0,
            chillDuration: def.abilityType === 'volley' ? 1.8 : 0,
            alive: true,
            trail: [],
          });
        }
        break;
      }

      case 'fireball':
      case 'hellfire_orb': {
        const isCloudstrike = def.abilityType === 'hellfire_orb';
        this.projectiles.push({
          id: this.nextId('pr'),
          team: u.team,
          sourceUid: u.uid,
          targetUid: target.uid,
          x: u.x,
          y: u.y - 18,
          targetX: target.x,
          targetY: target.y - 8,
          speed: isCloudstrike ? 290 : 300,
          damage: Math.round(dmgBase * (isCloudstrike ? 1.48 : 1.42)),
          kind: isCloudstrike ? 'magic' : 'fireball',
          color: isCloudstrike ? '#38bdf8' : '#60a5fa',
          aoeRadius: u.abilityUnlocked ? 74 : 58,
          knockback: isCloudstrike && u.abilityUnlocked ? 135 : 64,
          alive: true,
          trail: [],
        });
        break;
      }

      case 'radiant_smite': {
        // Sunblade — Radiant Smite: towering golden pillar of light + self-heal + ally ward
        this.applyDamage(u, target, Math.round(dmgBase * 1.55));
        const selfHeal = Math.round(u.maxHp * 0.18 * rankMult);
        this.applyHeal(u, selfHeal);
        this.effects.push(
          {
            id: this.nextId('fx'),
            kind: 'smite_pillar',
            x: target.x,
            y: target.y,
            radius: 44,
            color: '#fde047',
            age: 0,
            duration: 0.48,
          },
          {
            id: this.nextId('fx'),
            kind: 'heal_ring',
            x: u.x,
            y: u.y - 4,
            radius: 34,
            color: '#fef08a',
            age: 0,
            duration: 0.42,
          }
        );
        if (u.abilityUnlocked) {
          const ally = allies.find((a) => a.uid !== u.uid);
          if (ally) {
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'buff_aura',
              x: ally.x,
              y: ally.y - 6,
              radius: 26,
              color: '#fde047',
              age: 0,
              duration: 0.36,
            });
          }
        }
        break;
      }

      case 'blossom_heal':
      case 'nanite_overdrive':
      case 'briar_buff': {
        const healAmt = Math.max(1, Math.round(u.damage * 0.62 * rankMult));
        const wounded = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 3);
        for (const a of wounded) {
          this.applyHeal(a, healAmt);
          if (def.abilityType === 'nanite_overdrive' || u.abilityUnlocked) {
            a.buffTimer = Math.max(a.buffTimer, 3.4);
            a.buffAtkSpdMult = Math.max(a.buffAtkSpdMult, 1.35);
            if (def.abilityType === 'briar_buff' && u.abilityUnlocked) {
              a.buffDmgMult = Math.max(a.buffDmgMult, 1.25);
            }
          }
          if (def.abilityType === 'briar_buff' || (def.abilityType === 'nanite_overdrive' && u.abilityUnlocked)) {
          }
          if (def.abilityType === 'blossom_heal' && u.abilityUnlocked) {
            a.poisonTimer = 0;
            a.chillTimer = 0;
          }
          if (def.abilityType === 'nanite_overdrive') {
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'nanite_beam',
              x: u.x,
              y: u.y - 16,
              x2: a.x,
              y2: a.y - 12,
              radius: 12,
              color: '#34d399',
              age: 0,
              duration: 0.42,
            });
          } else {
            this.effects.push({
              id: this.nextId('fx'),
              kind: 'heal_ring',
              x: a.x,
              y: a.y - 4,
              radius: 24,
              color: def.palette.glow,
              age: 0,
              duration: 0.38,
            });
          }
        }

        if (def.abilityType === 'blossom_heal') {
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'blossom_wave',
            x: u.x,
            y: u.y - 6,
            radius: 72,
            color: '#4ade80',
            age: 0,
            duration: 0.56,
          });
        } else if (def.abilityType === 'briar_buff') {
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'briar_ring',
            x: u.x,
            y: u.y - 4,
            radius: 70,
            color: '#4ade80',
            age: 0,
            duration: 0.55,
          });
          // Forest Druid rising ground vines erupt beneath nearest foe
          if (enemies.length > 0) {
            const closeFoe = nearestUnit(u, enemies);
            if (Math.hypot(closeFoe.x - u.x, closeFoe.y - u.y) <= 160) {
              this.applyDamage(u, closeFoe, Math.round(dmgBase * 0.85));
              this.effects.push({
                id: this.nextId('fx'),
                kind: 'vine_eruption',
                x: closeFoe.x,
                y: closeFoe.y + 4,
                radius: 32,
                color: '#22c55e',
                age: 0,
                duration: 0.52,
              });
            }
          }
        }
        break;
      }

      case 'dive_lance': {
        // Valkyr Lancer — Sky Dive: aerial lance streak from launch position into target burst
        const origX = u.x;
        const origY = u.y;
        const ang = Math.atan2(target.y - u.y, target.x - u.x);
        u.x = clamp(target.x - Math.cos(ang) * 24, 34, ARENA_W - 34);
        u.y = clamp(target.y - Math.sin(ang) * 24, 36, ARENA_H - 36);
        this.applyDamage(u, target, Math.round(dmgBase * 1.55));
        this.effects.push(
          {
            id: this.nextId('fx'),
            kind: 'dive_trail',
            x: origX,
            y: origY - 18,
            x2: u.x,
            y2: u.y - 14,
            radius: 18,
            color: '#38bdf8',
            age: 0,
            duration: 0.42,
          },
          {
            id: this.nextId('fx'),
            kind: 'explosion',
            x: target.x,
            y: target.y - 10,
            radius: u.abilityUnlocked ? 52 : 34,
            color: '#38bdf8',
            age: 0,
            duration: 0.36,
          }
        );
        if (u.abilityUnlocked) {
          for (const e of enemies) {
            if (e.uid !== target.uid && Math.hypot(e.x - target.x, e.y - target.y) < 58) {
              this.applyDamage(u, e, Math.round(dmgBase * 0.75));
            }
          }
        }
        break;
      }

      case 'frenzy': {
        // Scrap Imp — Scrap Frenzy: fiery crimson speed-burst + life-steal heal when unlocked
        u.buffTimer = Math.max(u.buffTimer, 3.6);
        u.buffAtkSpdMult = Math.max(u.buffAtkSpdMult, 1.6);
        if (u.abilityUnlocked) {
          this.applyHeal(u, Math.round(u.maxHp * 0.18));
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'frenzy_burst',
          x: u.x,
          y: u.y - 10,
          radius: 34,
          color: '#ef4444',
          age: 0,
          duration: 0.45,
        });
        break;
      }

      case 'pack_howl': {
        // Frost Wolf — Frost Howl: icy frost nova chilling nearby foes + pack speed/damage surge
        u.buffTimer = Math.max(u.buffTimer, 3.5);
        u.buffAtkSpdMult = Math.max(u.buffAtkSpdMult, 1.5);
        for (const a of allies) {
          if (Math.hypot(a.x - u.x, a.y - u.y) < 110) {
            a.buffTimer = Math.max(a.buffTimer, 3.2);
            a.buffAtkSpdMult = Math.max(a.buffAtkSpdMult, 1.38);
            if (u.abilityUnlocked) a.buffDmgMult = Math.max(a.buffDmgMult, 1.2);
          }
        }
        for (const e of enemies) {
          if (Math.hypot(e.x - u.x, e.y - u.y) < 115) {
            e.chillTimer = Math.max(e.chillTimer ?? 0, 2.6);
            this.applyDamage(u, e, Math.round(dmgBase * 0.45));
          }
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'frost_nova',
          x: u.x,
          y: u.y,
          radius: 108,
          color: '#7dd3fc',
          age: 0,
          duration: 0.56,
        });
        break;
      }

      case 'cleave': {
        // Dread Reaver — Ruin Cleave: consistent heavy cleave damage with a Bloodrage bonus below 60% HP.
        const bloodrageMultiplier = u.abilityUnlocked && u.hp < u.maxHp * 0.6 ? 1.35 : 1;
        for (const e of enemies) {
          if (Math.hypot(e.x - u.x, e.y - u.y) < 64) {
            this.applyDamage(u, e, Math.round(dmgBase * 1.28 * bloodrageMultiplier));
          }
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'cleave_arc',
          x: u.x + u.facing * 12,
          y: u.y - 10,
          x2: u.x + u.facing * 52,
          y2: u.y - 10,
          radius: 46,
          color: bloodrageMultiplier > 1 ? '#facc15' : '#ef4444',
          age: 0,
          duration: 0.34,
        });
        break;
      }

      case 'summon_wisp':
      case 'slime_split': {
        // Spawn real autonomous summoned unit (cap 6 per team so mobile stays 60fps!)
        const currentSummons = this.units.filter((o) => o.team === u.team && o.isSummon && !o.dead).length;
        const isSlime = def.abilityType === 'slime_split';
        if (currentSummons < 6) {
          const sx = clamp(u.x + (Math.random() - 0.5) * 38, 42, ARENA_W - 42);
          const sy = clamp(u.y + (u.team === 'player' ? -24 : 24), 42, ARENA_H - 42);
          const summonHp = Math.round(u.maxHp * 0.48 * rankMult);
          const summonDmg = Math.round(u.damage * 0.62 * rankMult);
          this.units.push({
            uid: this.nextId('SUM'),
            characterId: isSlime ? 'gel_hopper' : 'scrap_imp',
            team: u.team,
            evoLevel: Math.max(1, u.evoLevel - 1),
            x: sx,
            y: sy,
            vx: 0,
            vy: 0,
            facing: u.facing,
            hp: summonHp,
            maxHp: summonHp,
            shield: 0,
            armor: isSlime ? 4 : 0,
            damage: summonDmg,
            attackSpeed: isSlime ? 1.05 : 1.35,
            moveSpeed: isSlime ? 84 : 112,
            attackRange: 26,
            radius: 9,
            isFlying: false,
            isStationary: false,
            isSummon: true,
            attackCooldown: 0.3,
            abilityCooldown: 99,
            abilityMaxCooldown: 99,
            abilityUnlocked: !isSlime && u.abilityUnlocked,
            abilityRank: 1,
            targetUid: null,
            animState: 'idle',
            animTimer: 0,
            hitFlash: 0,
            deathTimer: 0,
            dead: false,
            poisonTimer: 0,
            poisonDps: 0,
            buffTimer: 0,
            buffAtkSpdMult: 1,
            buffDmgMult: 1,
            stunTimer: 0,
            knockbackVx: 0,
            knockbackVy: 0,
            damageReduction: 0,
            damageReductionTimer: 0,
            seed: Math.random() * 10,
          });
          this.effects.push({
            id: this.nextId('fx'),
            kind: isSlime ? 'slime_splash' : 'summon_portal',
            x: sx,
            y: sy - (isSlime ? 4 : 2),
            radius: isSlime ? 30 : 28,
            color: isSlime ? '#34d399' : '#c084fc',
            age: 0,
            duration: 0.55,
          });
        }
        if (isSlime && u.abilityUnlocked) {
          this.applyHeal(u, Math.round(u.maxHp * 0.2));
        }
        break;
      }

      case 'venom_cloud': {
        // Plague Thrower — Blight Flask: high arcing venom flask shattering into bubbling toxic pool
        const sx = u.x;
        const sy = u.y - 16;
        this.projectiles.push({
          id: this.nextId('pr'),
          team: u.team,
          sourceUid: u.uid,
          targetUid: target.uid,
          x: sx,
          y: sy,
          startX: sx,
          startY: sy,
          progress: 0,
          curveOffset: -28,
          targetX: target.x,
          targetY: target.y - 6,
          speed: 265,
          damage: Math.round(dmgBase * 0.9),
          kind: 'poison',
          color: '#84cc16',
          aoeRadius: 64,
          poisonDps: Math.round(dmgBase * (u.abilityUnlocked ? 0.52 : 0.38)),
          alive: true,
          trail: [],
        });
        break;
      }

      case 'quake_slam': {
        // Obsidian Brute — Magma Slam: lava-cracked shockwave + stun + knockback
        for (const e of enemies) {
          if (Math.hypot(e.x - u.x, e.y - u.y) < 84) {
            this.applyDamage(u, e, Math.round(dmgBase * 1.25));
            this.applyKnockback(u, e, 195);
            e.stunTimer = Math.max(e.stunTimer, 0.75);
          }
        }
        if (u.abilityUnlocked) {
          u.damageReduction = Math.max(u.damageReduction, 0.35);
          u.damageReductionTimer = Math.max(u.damageReductionTimer, 3.0);
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'quake_ring',
          x: u.x,
          y: u.y,
          radius: 84,
          color: '#f97316',
          age: 0,
          duration: 0.52,
        });
        break;
      }

      case 'boulder_armor': {
        // Moss Golem — Stone Skin: orbiting emerald-rune boulders + heavy damage reduction
        u.damageReduction = Math.max(u.damageReduction, 0.34);
        u.damageReductionTimer = Math.max(u.damageReductionTimer, 3.4);
        if (u.abilityUnlocked) {
          this.applyHeal(u, Math.round(u.maxHp * 0.1));
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'stone_armor',
          x: u.x,
          y: u.y - 10,
          radius: 40,
          color: '#4ade80',
          age: 0,
          duration: 0.62,
        });
        break;
      }

      case 'flame_breath': {
        // Frost Giant — Glacial Sweep: wide freezing shockwave cone chilling & knocking back frontline clusters
        const ang = Math.atan2(target.y - u.y, target.x - u.x);
        for (const e of enemies) {
          const d = Math.hypot(e.x - u.x, e.y - u.y);
          const ea = Math.atan2(e.y - u.y, e.x - u.x);
          const diff = Math.abs(Math.atan2(Math.sin(ea - ang), Math.cos(ea - ang)));
          if (d < 142 && diff < 0.68) {
            this.applyDamage(u, e, Math.round(dmgBase * 1.32));
            e.chillTimer = Math.max(e.chillTimer ?? 0, 2.2);
            this.applyKnockback(u, e, 105);
          }
        }
        if (u.abilityUnlocked) {
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'flame_cone',
          x: u.x,
          y: u.y - 16,
          x2: target.x,
          y2: target.y,
          radius: 136,
          color: '#38bdf8',
          age: 0,
          duration: 0.46,
        });
        break;
      }

      case 'rail_pierce': {
        // Rail Vanguard — Rail Pierce: hyper-velocity piercing beam hitting primary + all enemies along line!
        // The unlocked trait strengthens the beam consistently; damage never depends on a critical-hit roll or target-health threshold.
        const damageMultiplier = u.abilityUnlocked ? 2.15 : 1.75;
        const dx = target.x - u.x;
        const dy = target.y - u.y;
        const dLen = Math.hypot(dx, dy) || 1;
        const dirX = dx / dLen;
        const dirY = dy / dLen;
        const beamLen = Math.max(dLen + 40, u.attackRange + 55);
        const endX = clamp(u.x + dirX * beamLen, 20, ARENA_W - 20);
        const endY = clamp(u.y + dirY * beamLen, 20, ARENA_H - 20);

        this.applyDamage(u, target, Math.round(dmgBase * damageMultiplier));
        for (const e of enemies) {
          if (e.uid === target.uid) continue;
          const relX = e.x - u.x;
          const relY = e.y - u.y;
          const proj = relX * dirX + relY * dirY;
          if (proj > 12 && proj <= beamLen) {
            const perp = Math.abs(relX * -dirY + relY * dirX);
            if (perp <= e.radius + 16) {
              this.applyDamage(u, e, Math.round(dmgBase * damageMultiplier * 0.65));
            }
          }
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind: 'rail_beam',
          x: u.x,
          y: u.y - 16,
          x2: endX,
          y2: endY - 10,
          radius: 12,
          color: '#22d3ee',
          age: 0,
          duration: 0.36,
        });
        break;
      }

      case 'arc_lightning': {
        // Volt Turret — Chain Coil: crackling arc jumping across up to 3 targets + stun on primary
        const chainTargets = [...enemies]
          .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))
          .slice(0, 3);
        let prevX = u.x;
        let prevY = u.y - 24;
        chainTargets.forEach((ct, i) => {
          this.applyDamage(u, ct, Math.round(dmgBase * (1.15 - i * 0.18)));
          if (i === 0 && u.abilityUnlocked) {
            ct.stunTimer = Math.max(ct.stunTimer, 0.7);
          }
          this.effects.push({
            id: this.nextId('fx'),
            kind: 'lightning_arc',
            x: prevX,
            y: prevY,
            x2: ct.x,
            y2: ct.y - 10,
            radius: 10,
            color: '#38bdf8',
            age: 0,
            duration: 0.34,
          });
          prevX = ct.x;
          prevY = ct.y - 10;
        });
        break;
      }

      case 'missile_barrage': {
        // Mech Striker — Salvo Pods: curved arcing homing missiles from left/right shoulder pods
        const count = u.abilityUnlocked ? 4 : 3;
        const arcOffsets = [-44, 44, -26, 26];
        for (let i = 0; i < count; i++) {
          const t = enemies[i % enemies.length];
          if (!t) break;
          const sx = u.x + (i % 2 === 0 ? -12 : 12);
          const sy = u.y - 26;
          this.projectiles.push({
            id: this.nextId('pr'),
            team: u.team,
            sourceUid: u.uid,
            targetUid: t.uid,
            x: sx,
            y: sy,
            startX: sx,
            startY: sy,
            progress: 0,
            curveOffset: arcOffsets[i % arcOffsets.length],
            targetX: t.x,
            targetY: t.y - 8,
            speed: 275 + i * 22,
            damage: Math.round(dmgBase * 0.78),
            kind: 'missile',
            color: '#fb923c',
            aoeRadius: u.abilityUnlocked ? 54 : 42,
            alive: true,
            trail: [],
          });
        }
        break;
      }
    }
  }

  private resolveProjectileHit(p: Projectile) {
    const source = this.units.find((u) => u.uid === p.sourceUid);
    if (p.kind === 'heal') {
      const ally = this.units.find((u) => u.uid === p.targetUid && !u.dead);
      if (ally) this.applyHeal(ally, Math.abs(p.damage));
      return;
    }

    // All attacks respect the target's full Defence; no armour penetration.

    if (p.aoeRadius > 0) {
      const enemies = this.units.filter((u) => u.team !== p.team && !u.dead && !u.vanished);
      for (const e of enemies) {
        if (Math.hypot(e.x - p.targetX, e.y - p.targetY) <= p.aoeRadius + e.radius) {
          this.applyDamage(source ?? null, e, p.damage);
          if (p.poisonDps) {
            e.poisonTimer = 4.0;
            e.poisonDps = Math.max(e.poisonDps, p.poisonDps);
          }
          if (p.chillDuration) {
            e.chillTimer = Math.max(e.chillTimer ?? 0, p.chillDuration);
          }
          if (p.knockback) {
            const fakeOrigin = { x: p.targetX, y: p.targetY } as CombatUnit;
            this.applyKnockback(fakeOrigin, e, p.knockback);
          }
        }
      }
      this.effects.push({
        id: this.nextId('fx'),
        kind: p.kind === 'poison' ? 'poison_pool' : 'explosion',
        x: p.targetX,
        y: p.targetY,
        radius: p.aoeRadius,
        color: p.color,
        age: 0,
        duration: p.kind === 'poison' ? 1.5 : 0.38,
      });
    } else {
      const tgt = this.units.find((u) => u.uid === p.targetUid && !u.dead && !u.vanished);
      if (tgt) {
        this.applyDamage(source ?? null, tgt, p.damage);
        if (p.poisonDps) {
          tgt.poisonTimer = 3.5;
          tgt.poisonDps = Math.max(tgt.poisonDps, p.poisonDps);
        }
        if (p.chillDuration) {
          tgt.chillTimer = Math.max(tgt.chillTimer ?? 0, p.chillDuration);
        }
      }
    }
  }

  private applyDamage(
    source: CombatUnit | null,
    target: CombatUnit,
    rawDmg: number
  ) {
    if (target.dead || target.vanished) return;
    const armorFactor = 100 / (100 + Math.max(0, target.armor ?? 0));
    const sourceAttackType = source
      ? source.mainHeroAttackType ?? CHARACTER_MAP[source.characterId]?.attackType
      : undefined;
    const heroResistance = sourceAttackType
      ? clamp(target.mainHeroResistances?.[sourceAttackType] ?? 0, 0, 0.95)
      : 0;
    let dmg = Math.max(
      1,
      Math.round(rawDmg * armorFactor * (1 - target.damageReduction) * (1 - heroResistance))
    );

    // Anti-one-shot boss burst protection: cap any single hit against a Boss to 6% (4.5% Enraged) of max HP
    if (target.isBossUnit) {
      const capPct = target.bossEnraged ? 0.045 : 0.06;
      const maxSingleHit = Math.max(14, Math.round(target.maxHp * capPct));
      if (dmg > maxSingleHit) {
        dmg = maxSingleHit;
      }
    }

    if (dmg > 0) {
      if (target.isMainHero && target.mainHeroId) {
        const heroStats = this.mainHeroBattleStats.get(`${target.team}:${target.mainHeroId}`);
        if (heroStats) heroStats.damageReceived += dmg;
        if (target.mainHeroId === 'voodoo_doll' && target.mainHeroPinnedTargetUids?.length && source?.mainHeroId !== 'voodoo_doll') {
          const reflected = Math.max(1, Math.round(dmg * 0.22));
          for (const pinnedUid of target.mainHeroPinnedTargetUids) {
            const pinnedTarget = this.units.find((unit) => unit.uid === pinnedUid && !unit.dead && unit.team !== target.team);
            if (pinnedTarget) this.applyDamage(target, pinnedTarget, reflected);
          }
        }
      }
      if (source?.isMainHero && source.mainHeroId) {
        const heroStats = this.mainHeroBattleStats.get(`${source.team}:${source.mainHeroId}`);
        if (heroStats) heroStats.damageDealt += dmg;
      }
      target.hp -= dmg;
      target.hitFlash = 1;
      if (target.team === 'player' && !target.isSummon) {
        const targetStat = this.playerUnitStats.get(target.characterId);
        if (targetStat) targetStat.damageReceived += dmg;
      }
      const impactEffectId = sourceAttackType === 'magic' || sourceAttackType === 'aoe' ? (this.spellEffectId ?? this.attackEffectId) : this.attackEffectId;
      if (source?.team === 'player' && impactEffectId) {
        let kind: VisualEffect['kind'] = 'slash';
        let color = '#facc15';
        let radius = 14;
        if (impactEffectId === 'spell_arcane') {
          kind = 'explosion'; color = '#c084fc'; radius = 24;
        } else if (impactEffectId === 'spell_frost') {
          kind = 'frost_nova'; color = '#7dd3fc'; radius = 24;
        } else if (impactEffectId === 'spell_ember') {
          kind = 'explosion'; color = '#fb923c'; radius = 24;
        } else if (impactEffectId === 'spell_storm') {
          kind = 'slash'; color = '#38bdf8'; radius = 24;
        } else if (impactEffectId === 'attack_arcane') {
          kind = 'explosion';
          color = '#c084fc';
          radius = 20;
        } else if (impactEffectId === 'attack_frost') {
          kind = 'frost_nova';
          color = '#7dd3fc';
          radius = 20;
        } else if (impactEffectId === 'attack_ember') {
          kind = 'explosion';
          color = '#fb923c';
          radius = 18;
        } else if (impactEffectId === 'attack_thunder') {
          kind = 'slash';
          color = '#38bdf8';
          radius = 19;
        } else if (impactEffectId === 'attack_bloom') {
          kind = 'explosion';
          color = '#f472b6';
          radius = 19;
        } else if (impactEffectId === 'attack_crystal') {
          kind = 'frost_nova';
          color = '#5eead4';
          radius = 21;
        }
        this.effects.push({
          id: this.nextId('fx'),
          kind,
          x: target.x,
          y: target.y - 8,
          radius,
          color,
          age: 0,
          duration: 0.2,
        });
      }
      if (source) {
        if (source.team === 'player') {
          this.damageDealtByPlayer += dmg;
          const pStat = this.playerUnitStats.get(source.characterId);
          if (pStat && !source.isSummon) {
            pStat.damageDealt += dmg;
          }
        } else {
          this.damageDealtByAi += dmg;
        }
      }
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: target.x + (Math.random() - 0.5) * 14,
        y: target.y - 30,
        text: `${dmg}`,
        color: '#ffffff',
        age: 0,
        duration: 0.65,
      });
    }

    if (target.hp <= 0) {
      if (source?.isMainHero && source.mainHeroId && target.team !== source.team) {
        const heroStats = this.mainHeroBattleStats.get(`${source.team}:${source.mainHeroId}`);
        if (heroStats) heroStats.kills += 1;
      }
      if (source && source.team === 'player' && !source.isSummon && target.team !== 'player') {
        const pStat = this.playerUnitStats.get(source.characterId);
        if (pStat) pStat.kills += 1;
      }
      this.killUnit(target);
    }
  }

  private applyHeal(target: CombatUnit, amount: number) {
    if (target.dead) return;
    let healMult = this.mutators.has('reduced_healing') ? 0.42 : 0.55;
    const overtimeStart = this.bossEntityConfig ? 240 : 120;
    if (this.elapsed > overtimeStart) {
      healMult *= Math.max(0.2, 1 - (this.elapsed - overtimeStart) * 0.012);
    }
    const actual = Math.min(target.maxHp - target.hp, Math.round(amount * healMult));
    if (actual <= 0) return;
    target.hp += actual;
    this.floatingTexts.push({
      id: this.nextId('ft'),
      x: target.x + (Math.random() - 0.5) * 10,
      y: target.y - 32,
      text: `+${actual}`,
      color: '#4ade80',
      age: 0,
      duration: 0.7,
    });
  }

  private applyKnockback(origin: CombatUnit, target: CombatUnit, force: number) {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const d = Math.hypot(dx, dy) || 1;
    const effectiveForce = force * (1 - clamp(target.knockbackResistance ?? 0, 0, 0.95));
    target.knockbackVx += (dx / d) * effectiveForce;
    target.knockbackVy += (dy / d) * effectiveForce;
  }

  private killUnit(u: CombatUnit) {
    if (u.dead) return;
    u.dead = true;
    u.hp = 0;
    u.animState = 'death';
    if (u.isMainHero) {
      if (u.team === 'player') this.playerMainHeroDefeated = true;
      else this.aiMainHeroDefeated = true;
    }
    if (u.isMainHero && u.mainHeroId) {
      const heroStats = this.mainHeroBattleStats.get(`${u.team}:${u.mainHeroId}`);
      if (heroStats) heroStats.survived = false;
    }
    if (u.team === 'ai' && !u.isSummon) this.callbacks.onUnitDefeated?.(u);
    u.deathTimer = 0;

    // Hex Caller Twin Ritual: summoned wisps explode in dark violet magic on death!
    if (u.isSummon && u.characterId === 'scrap_imp' && u.abilityUnlocked) {
      const blastDmg = Math.max(12, Math.round(u.damage * 1.4));
      for (const foe of this.units) {
        if (!foe.dead && foe.team !== u.team && Math.hypot(foe.x - u.x, foe.y - u.y) <= 58) {
          this.applyDamage(u, foe, blastDmg);
        }
      }
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'explosion',
        x: u.x,
        y: u.y - 10,
        radius: 56,
        color: '#a855f7',
        age: 0,
        duration: 0.42,
      });
    }

    if (u.isBossUnit) {
      this.bossDefeated = true;
      this.effects.push({
        id: this.nextId('fx'),
        kind: 'explosion',
        x: u.x,
        y: u.y - 14,
        radius: 95,
        color: u.bossAccentColor ?? '#facc15',
        age: 0,
        duration: 0.75,
      });
      this.floatingTexts.push({
        id: this.nextId('ft'),
        x: u.x,
        y: u.y - 54,
        text: 'BOSS DEFEATED!',
        color: '#fde047',
        age: 0,
        duration: 1.5,
        isCrit: true,
      });
    }
    this.effects.push({
      id: this.nextId('fx'),
      kind: 'smoke_poof',
      x: u.x,
      y: u.y - 10,
      radius: u.isBossUnit ? 38 : 18,
      color: '#f8fafc',
      age: 0,
      duration: 0.42,
    });
    this.emitSfx('death');
  }

  /**
   * Returns a persistent army containing only player units that survived this battle.
   * Used by endless survival and Elite Gauntlet so fallen units cannot reappear next wave.
   */
  getSurvivingPlayerArmy(army: ArmyState): ArmyState {
    const survivingUnits = this.units.filter(
      (unit) => unit.team === 'player' && !unit.isSummon && !unit.isBossUnit && !unit.dead && unit.hp > 0
    );
    const squads = army.squads
      .map((squad) => {
        const unitLevels = survivingUnits
          .filter((unit) => unit.characterId === squad.characterId)
          .map((unit) => unit.evoLevel);
        return { ...squad, unitLevels };
      })
      .filter((squad) => squad.unitLevels.length > 0);
    return {
      ...army,
      squads,
      rosterIds: squads.map((squad) => squad.characterId),
    };
  }

  /**
   * Builds and deploys a Main Hero using its approved per-hero combat profile.
   * No fallback combat values or artwork are invented: a valid visual character
   * mapping and complete combat profile are required before deployment.
   */
  deployMainHero(args: {
    heroId: string;
    heroName: string;
    heroLevel: number;
    visualCharacterId: string;
    team: 'player' | 'ai';
    x: number;
    y: number;
    facing: number;
    stats: MainHeroCombatStats;
    equippedWeaponIds: string[];
    battleState?: MainHeroBattleState;
  }): boolean {
    if (!CHARACTER_MAP[args.visualCharacterId]) return false;
    if (args.battleState && (!args.battleState.alive || args.battleState.heroId !== args.heroId || args.battleState.team !== args.team)) return false;
    const stats = args.stats;
    const battleState = args.battleState;
    const unit: CombatUnit = {
      uid: this.nextId('MAIN_HERO'),
      characterId: args.visualCharacterId,
      mainHeroId: args.heroId,
      mainHeroName: args.heroName,
      mainHeroLevel: args.heroLevel,
      isMainHero: true,
      equippedWeaponIds: [...args.equippedWeaponIds],
      mainHeroAttackType: stats.attackType,
      mainHeroResistances: { ...stats.attackResistances },
      knockbackResistance: stats.knockbackResistance,
      mainHeroActive2Cooldown: battleState?.active2Cooldown ?? 0,
      mainHeroActive2MaxCooldown: stats.active2Cooldown,
      mainHeroUltimateUsesRemaining: battleState?.ultimateUsesRemaining ?? MAIN_HERO_ABILITY_RULES.ultimateUsesPerBattle,
      team: args.team,
      evoLevel: 1,
      x: args.x,
      y: args.y,
      homeX: args.x,
      homeY: args.y,
      vx: 0,
      vy: 0,
      facing: args.facing,
      hp: battleState?.hp ?? stats.hp,
      maxHp: battleState?.maxHp ?? stats.hp,
      armor: stats.armor,
      shield: 0,
      damage: stats.damage,
      attackSpeed: stats.attackSpeed,
      moveSpeed: stats.moveSpeed,
      attackRange: stats.attackRange,
      radius: stats.radius,
      isFlying: false,
      isStationary: false,
      attackCooldown: 0,
      abilityCooldown: battleState?.active1Cooldown ?? 0,
      abilityMaxCooldown: stats.active1Cooldown,
      abilityUnlocked: true,
      abilityRank: 1,
      targetUid: null,
      animState: 'idle',
      animTimer: 0,
      hitFlash: 0,
      deathTimer: 0,
      dead: false,
      poisonTimer: 0,
      poisonDps: 0,
      buffTimer: 0,
      buffAtkSpdMult: 1,
      buffDmgMult: 1,
      stunTimer: 0,
      knockbackVx: 0,
      knockbackVy: 0,
      damageReduction: 0,
      damageReductionTimer: 0,
      seed: Math.random() * 10,
      bossScale: stats.visualScale,
    };
    return this.addMainHeroUnit(unit);
  }

  /** True only for heroes whose signature ability has already been designed and approved. */
  private hasMainHeroSignatureAbility(heroId: string): boolean {
    return [
      'the_bickering_chefs',
      'blue_genie',
      'crazy_scientist',
      'voodoo_doll',
      'witch_doctor',
      'crazy_cat_lady',
      'walking_termite_nest',
    ].includes(heroId);
  }

  /** Adds small battlefield allies for the Cat Lady and Termite Nest signature abilities. */
  private spawnMainHeroMinions(hero: CombatUnit, count: number, hpRatio: number, damageRatio: number): void {
    for (let index = 0; index < count; index += 1) {
      const hp = Math.max(35, Math.round(hero.maxHp * hpRatio));
      this.units.push({
        ...hero,
        uid: this.nextId('HERO_SWARM'),
        mainHeroId: undefined,
        mainHeroName: undefined,
        mainHeroLevel: undefined,
        isMainHero: false,
        equippedWeaponIds: undefined,
        mainHeroAttackType: undefined,
        mainHeroResistances: undefined,
        mainHeroActive2Cooldown: undefined,
        mainHeroActive2MaxCooldown: undefined,
        mainHeroUltimateUsesRemaining: undefined,
        mainHeroPinnedTargetUids: undefined,
        hp,
        maxHp: hp,
        armor: 0,
        shield: 0,
        damage: Math.max(8, Math.round(hero.damage * damageRatio)),
        attackSpeed: 1.25,
        moveSpeed: hero.moveSpeed * 1.25,
        radius: Math.max(7, hero.radius * 0.46),
        bossScale: undefined,
        isSummon: true,
        isFlying: false,
        isStationary: false,
        attackCooldown: 0.12 + index * 0.08,
        abilityCooldown: 999,
        abilityMaxCooldown: 999,
        abilityUnlocked: false,
        abilityRank: 0,
        targetUid: null,
        animState: 'idle',
        animTimer: 0,
        actionAnimDuration: undefined,
        hitFlash: 0,
        deathTimer: 0,
        dead: false,
        poisonTimer: 0,
        poisonDps: 0,
        chillTimer: 0,
        buffTimer: 0,
        buffAtkSpdMult: 1,
        buffDmgMult: 1,
        stunTimer: 0,
        knockbackVx: 0,
        knockbackVy: 0,
        damageReduction: 0,
        damageReductionTimer: 0,
        shieldVisualTimer: 0,
        seed: Math.random() * 10,
      });
    }
  }

  /** Resolves the approved signature ability without inventing abilities for undecided heroes. */
  private castMainHeroSignatureAbility(hero: CombatUnit): boolean {
    const heroId = hero.mainHeroId;
    if (!heroId || !this.hasMainHeroSignatureAbility(heroId)) return false;
    const enemies = this.units.filter(
      (unit) => unit.team !== hero.team && !unit.dead && !unit.vanished && !unit.siegeStructure
    );
    if (heroId === 'crazy_cat_lady') {
      this.spawnMainHeroMinions(hero, 3, 0.16, 0.24);
      this.effects.push({ id: this.nextId('fx'), kind: 'explosion', x: hero.x, y: hero.y - 8, radius: 62, color: '#f9a8d4', age: 0, duration: 0.42 });
      return true;
    }
    if (heroId === 'walking_termite_nest') {
      this.spawnMainHeroMinions(hero, 8, 0.075, 0.11);
      this.effects.push({ id: this.nextId('fx'), kind: 'explosion', x: hero.x, y: hero.y - 8, radius: 78, color: '#a3a34b', age: 0, duration: 0.48 });
      return true;
    }
    if (enemies.length === 0) return false;

    if (heroId === 'the_bickering_chefs') {
      const centre = [...enemies].sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
      const targets = enemies.filter((unit) => Math.hypot(unit.x - centre.x, unit.y - centre.y) <= 118);
      for (const target of targets) this.applyDamage(hero, target, hero.damage * 1.35);
      this.effects.push({ id: this.nextId('fx'), kind: 'explosion', x: centre.x, y: centre.y - 8, radius: 118, color: '#fb923c', age: 0, duration: 0.45 });
      return true;
    }

    if (heroId === 'blue_genie') {
      const targets = [...enemies].sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y)).slice(0, 5);
      for (const target of targets) {
        this.applyDamage(hero, target, hero.damage * 0.72);
        target.stunTimer = Math.max(target.stunTimer, 1.8);
        this.effects.push({ id: this.nextId('fx'), kind: 'explosion', x: target.x, y: target.y - 8, radius: 38, color: '#38bdf8', age: 0, duration: 0.38 });
      }
      return true;
    }

    if (heroId === 'crazy_scientist') {
      const centre = [...enemies].sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
      const targets = enemies.filter((unit) => Math.hypot(unit.x - centre.x, unit.y - centre.y) <= 126);
      for (const target of targets) {
        this.applyDamage(hero, target, hero.damage * 0.5);
        target.chillTimer = Math.max(target.chillTimer ?? 0, 3.2);
        target.stunTimer = Math.max(target.stunTimer, 0.35);
      }
      this.effects.push({ id: this.nextId('fx'), kind: 'poison_pool', x: centre.x, y: centre.y, radius: 126, color: '#a3e635', age: 0, duration: 1.1 });
      return true;
    }

    if (heroId === 'voodoo_doll') {
      const targets = [...enemies].sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y)).slice(0, 3);
      hero.mainHeroPinnedTargetUids = targets.map((target) => target.uid);
      for (const target of targets) {
        this.applyDamage(hero, target, hero.damage * 0.28);
        this.effects.push({ id: this.nextId('fx'), kind: 'slash', x: target.x, y: target.y - 8, radius: 24, color: '#c084fc', age: 0, duration: 0.32 });
      }
      return targets.length > 0;
    }

    if (heroId === 'witch_doctor') {
      const targets = [...enemies]
        .filter((unit) => !unit.isMainHero)
        .sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))
        .slice(0, 4);
      if (targets.length === 0) return false;
      for (const target of targets) {
        target.team = hero.team;
        target.buffTimer = Math.max(target.buffTimer, 8);
        target.buffDmgMult = Math.max(target.buffDmgMult, 1.12);
      }
      this.effects.push({ id: this.nextId('fx'), kind: 'explosion', x: hero.x, y: hero.y - 8, radius: 76, color: '#a78bfa', age: 0, duration: 0.55 });
      this.killUnit(hero);
      return true;
    }

    return false;
  }

  /** Casts a defined signature ability; undecided hero abilities remain unavailable rather than invented. */
  activateMainHeroActive(heroUid: string, slot: 1 | 2): boolean {
    const hero = this.units.find((unit) => unit.uid === heroUid && unit.isMainHero);
    if (!hero || hero.dead || slot !== 1 || hero.abilityCooldown > 0) return false;
    if (!this.castMainHeroSignatureAbility(hero)) return false;
    hero.abilityCooldown = Math.max(0, hero.abilityMaxCooldown * (hero.mainHeroId === 'walking_termite_nest' ? 2 : 1));
    return true;
  }

  /** Consumes one of the two per-battle Main Hero ultimate uses. */
  consumeMainHeroUltimateUse(heroUid: string): boolean {
    const hero = this.units.find((unit) => unit.uid === heroUid && unit.isMainHero);
    if (!hero || hero.dead || (hero.mainHeroUltimateUsesRemaining ?? 0) <= 0) return false;
    hero.mainHeroUltimateUsesRemaining = (hero.mainHeroUltimateUsesRemaining ?? 0) - 1;
    return true;
  }

  /**
   * Adds a fully configured Main Hero to the existing live battlefield.
   * A team can receive only one Main Hero for the entire battle; defeated heroes
   * remain in the unit history, so this also prevents respawn or re-entry.
   */
  addMainHeroUnit(unit: CombatUnit): boolean {
    if (!unit.isMainHero || !unit.mainHeroId || unit.dead) return false;
    if (
      this.units.filter((existing) => existing.isMainHero && existing.team === unit.team).length >=
      MAIN_HERO_BATTLE_RULES.maxOnBattlefieldPerTeam
    ) {
      return false;
    }

    this.units.push(unit);
    this.mainHeroBattleStats.set(`${unit.team}:${unit.mainHeroId}`, {
      heroId: unit.mainHeroId,
      team: unit.team,
      kills: 0,
      damageDealt: 0,
      damageReceived: 0,
      survived: true,
    });
    if (unit.team === 'player') {
      this.playerStartUnits += 1;
      this.playerStartingMaxHpSum += Math.max(1, unit.maxHp);
    } else {
      this.aiStartUnits += 1;
      this.aiStartingMaxHpSum += Math.max(1, unit.maxHp);
    }
    return true;
  }

  getLivingCounts(): { player: number; ai: number } {
    let player = 0;
    let ai = 0;
    for (const u of this.units) {
      if (!u.dead && !u.siegeStructure) {
        if (u.team === 'player') player++;
        else ai++;
      }
    }
    return { player, ai };
  }

  getMomentumSnapshot(): BattleMomentumSnapshot {
    let pHp = 0;
    let aHp = 0;
    for (const u of this.units) {
      if (!u.dead && !u.siegeStructure) {
        if (u.team === 'player') pHp += Math.max(0, u.hp);
        else aHp += Math.max(0, u.hp);
      }
    }
    const overtimeStart = this.bossEntityConfig ? 240 : 120;
    return {
      elapsedSec: Math.floor(this.elapsed),
      overtime: this.elapsed > overtimeStart,
      playerHpPct: Math.round(clamp((pHp / Math.max(1, this.playerStartingMaxHpSum)) * 100, 0, 100)),
      aiHpPct: Math.round(clamp((aHp / Math.max(1, this.aiStartingMaxHpSum)) * 100, 0, 100)),
    };
  }

  getBossHudState(): BossHudSnapshot | null {
    const cfg = this.bossEntityConfig;
    if (!cfg || !this.bossUnitUid) return null;
    const boss = this.units.find((u) => u.uid === this.bossUnitUid);
    if (!boss) {
      return {
        name: cfg.name,
        title: cfg.title,
        characterId: cfg.characterId,
        hp: 0,
        maxHp: 1,
        shield: 0,
        phase: cfg.maxPhases,
        maxPhases: cfg.maxPhases,
        phaseName: 'Defeated',
        accentColor: cfg.accentColor,
        alive: false,
      };
    }
    const phase = boss.bossPhase ?? 1;
    const activeTelegraph = this.pendingTelegraphs.find((t) => t.bossUid === boss.uid);
    return {
      name: cfg.name,
      title: cfg.title,
      characterId: cfg.characterId,
      hp: Math.max(0, Math.round(boss.hp)),
      maxHp: boss.maxHp,
      shield: 0,
      phase,
      maxPhases: cfg.maxPhases,
      phaseName: boss.bossEnraged ? 'ENRAGED!' : cfg.phaseNames[phase - 1] ?? `Phase ${phase}`,
      phaseDescription: cfg.phaseDescriptions[phase - 1] ?? '',
      accentColor: boss.bossEnraged ? '#ef4444' : cfg.accentColor,
      alive: !boss.dead,
      enraged: Boolean(boss.bossEnraged),
      incomingTelegraphLabel: activeTelegraph?.label,
    };
  }

  getMainHeroBattleStates(): MainHeroBattleState[] {
    return this.units
      .filter((unit) => unit.isMainHero && unit.mainHeroId)
      .map((unit) => ({
        heroId: unit.mainHeroId!,
        team: unit.team,
        hp: Math.max(0, unit.hp),
        maxHp: Math.max(1, unit.maxHp),
        alive: !unit.dead,
        active1Cooldown: Math.max(0, unit.abilityCooldown),
        active2Cooldown: Math.max(0, unit.mainHeroActive2Cooldown ?? 0),
        ultimateUsesRemaining: Math.max(0, unit.mainHeroUltimateUsesRemaining ?? 0),
      }));
  }

  getMainHeroHudStates(): MainHeroHudSnapshot[] {
    return this.units
      .filter((unit) => unit.isMainHero && unit.mainHeroId)
      .map((unit) => ({
        uid: unit.uid,
        heroId: unit.mainHeroId!,
        name: unit.mainHeroName ?? unit.mainHeroId!,
        level: unit.mainHeroLevel ?? 1,
        team: unit.team,
        hp: Math.max(0, Math.round(unit.hp)),
        maxHp: Math.max(1, unit.maxHp),
        alive: !unit.dead,
        active1Cooldown: Math.max(0, unit.abilityCooldown),
        active2Cooldown: Math.max(0, unit.mainHeroActive2Cooldown ?? 0),
        ultimateUsesRemaining: Math.max(0, unit.mainHeroUltimateUsesRemaining ?? 0),
      }));
  }

  getChallengeHudState(): ChallengeHudSnapshot | null {
    const ch = this.challengeConfig;
    if (!ch) return null;
    return {
      mode: ch.mode,
      title: ch.badgeLabel,
      timeLimitSec: ch.timeLimitSec,
      timeRemainingSec: ch.timeLimitSec ? Math.max(0, ch.timeLimitSec - this.elapsed) : undefined,
      currentWave: ch.waves ? this.currentWaveIdx + 1 : undefined,
      totalWaves: ch.waves ? ch.waves.length + 1 : undefined,
      reinforcementsLeft: ch.reinforcement
        ? Math.max(0, ch.reinforcement.maxSpawns - this.reinforcementSpawnsDone)
        : undefined,
    };
  }

  getStats(): BattleStats {
    const alive = this.getLivingCounts();
    const survivingPlayerHp = this.units
      .filter((u) => u.team === 'player' && !u.dead && !u.siegeStructure)
      .reduce((sum, u) => sum + Math.max(0, u.hp), 0);

    // Finalize exact survivor counts for every deployed player unit (non-deployed units are NOT included)
    const unitCombatStats: Record<string, UnitBattleContribution> = {};
    for (const [charId, rec] of this.playerUnitStats.entries()) {
      const survivors = this.units.filter(
        (u) => u.team === 'player' && !u.dead && !u.isSummon && u.characterId === charId
      ).length;
      unitCombatStats[charId] = {
        ...rec,
        survivorCount: survivors,
        damageDealt: Math.round(rec.damageDealt),
        damageReceived: Math.round(rec.damageReceived),
      };
    }

    return {
      playerStartUnits: this.playerStartUnits,
      aiStartUnits: this.aiStartUnits,
      playerSurvivors: alive.player,
      aiSurvivors: alive.ai,
      duration: this.elapsed,
      damageDealtByPlayer: Math.round(this.damageDealtByPlayer),
      damageDealtByAi: Math.round(this.damageDealtByAi),
      winner: this.winner ?? 'draw',
      timedOut: this.timedOut,
      bossDefeated: this.bossDefeated,
      playerMainHeroDefeated: this.playerMainHeroDefeated,
      aiMainHeroDefeated: this.aiMainHeroDefeated,
      mainHeroCombatStats: Object.fromEntries(this.mainHeroBattleStats.entries()),
      wavesCleared: this.challengeConfig?.waves ? this.currentWaveIdx + 1 : undefined,
      playerHpRemainingRatio: clamp(survivingPlayerHp / Math.max(1, this.playerStartingMaxHpSum), 0, 1),
      unitCombatStats,
    };
  }
}

function isFlankSpecialist(def: {
  role: string;
  moveSpeed: number;
  isFlying: boolean;
}): boolean {
  return def.isFlying || def.role === 'Swarm' || def.moveSpeed >= 100;
}

/**
 * Splits a single unit type's squad count into strict full-capacity horizontal rows.
 */
function computeStrictUnitRowCounts(count: number, rowCapacity: number): number[] {
  if (count <= 0) return [];
  const cap = Math.max(1, Math.floor(rowCapacity));
  const rows: number[] = [];
  let remaining = count;
  while (remaining > 0) {
    const take = Math.min(cap, remaining);
    rows.push(take);
    remaining -= take;
  }
  return rows;
}

/**
 * Unified 3-LINE LOGICAL FORMATION ENGINE used for BOTH Live Combat (`mode: 'combat'`)
 * and Draft / Between-Round Staging (`mode: 'staging'`).
 *
 * Guarantees:
 * - Explicit 3-line tactical separation: FRONT LINE -> MID LINE -> REAR LINE
 * - Distinct vertical spacing gap between lines so all 3 lines read clearly on the battlefield
 * - Dynamic horizontal/vertical spacing aware of enlarged Lv.2–Lv.5 unit scales
 * - Strict single unit type per row, centred and mirrored cleanly for Player vs Enemy AI
 * - Zero units outside safe battlefield boundaries
 */
export function computeArmyRowFormationPositions(
  army: ArmyState,
  team: 'player' | 'ai',
  mode: 'combat' | 'staging'
): Map<string, Array<{ x: number; y: number }>> {
  const result = new Map<string, Array<{ x: number; y: number }>>();
  if (army.squads.length === 0) return result;

  // Keep enlarged unit sprites completely inside the wooden arena borders with zero clipping
  const minX = 64;
  const maxX = ARENA_W - 64;
  const usableW = maxX - minX;
  const flipY = team === 'player' ? 1 : -1;

  // Safe vertical zones accounting for foot-anchored enlarged sprites:
  // Preserves exact frontline engagement distance while giving front/mid/rear ranks generous visual breathing room.
  const zoneFrontY =
    mode === 'combat'
      ? team === 'player'
        ? 556
        : 364
      : team === 'player'
      ? 634
      : 282;
  const zoneRearY =
    mode === 'combat'
      ? team === 'player'
        ? 886
        : 84
      : team === 'player'
      ? 884
      : 80;
  const zoneMinY = Math.min(zoneFrontY, zoneRearY);
  const zoneMaxY = Math.max(zoneFrontY, zoneRearY);
  const availableDepth = zoneMaxY - zoneMinY;

  // 1. Order squads strictly by 3-line combat formation: Frontline (0) -> Midline (1) -> Rearline (2)
  const lineRank: Record<CombatLine, number> = {
    frontline: 0,
    midline: 1,
    rearline: 2,
  };

  const orderedSquads = army.squads
    .filter((sq) => Boolean(CHARACTER_MAP[sq.characterId]) && sq.unitLevels.length > 0)
    .sort((a, b) => {
      const da = CHARACTER_MAP[a.characterId]!;
      const db = CHARACTER_MAP[b.characterId]!;
      const la = lineRank[getUnitCombatLine(da)];
      const lb = lineRank[getUnitCombatLine(db)];
      if (la !== lb) return la - lb;
      const fa = isFlankSpecialist(da) ? 1 : 0;
      const fb = isFlankSpecialist(db) ? 1 : 0;
      if (fa !== fb) return fa - fb;
      if (db.baseHp !== da.baseHp) return db.baseHp - da.baseHp;
      return a.characterId.localeCompare(b.characterId);
    });

  if (orderedSquads.length === 0) return result;

  // 2. Build strict single-unit-type rows with row capacity tuned to enlarged sprite widths
  interface StrictUnitRow {
    characterId: string;
    line: CombatLine;
    maxScale: number;
    maxSpriteScale: number;
    unitIndices: number[];
  }

  const buildRows = (): StrictUnitRow[] => {
    const rows: StrictUnitRow[] = [];
    for (const sq of orderedSquads) {
      const def = CHARACTER_MAP[sq.characterId]!;
      const line = getUnitCombatLine(def);
      const topEvo = Math.max(1, ...sq.unitLevels);
      const visScale = getLevelVisualScale(topEvo);
      // Base artwork scale classifies small units independently of their temporary evolution size.
      // Small units: 12 per row. Medium and large units: 10 per row.
      const isSmallUnit = (def.spriteScale ?? 1) <= 1.0;
      const rowCapacity = isSmallUnit ? 12 : 10;
      const rowCounts = computeStrictUnitRowCounts(sq.unitLevels.length, rowCapacity);
      let cursor = 0;
      for (const countInRow of rowCounts) {
        const indices: number[] = [];
        for (let i = 0; i < countInRow; i++) indices.push(cursor + i);
        rows.push({
          characterId: sq.characterId,
          line,
          maxScale: visScale,
          maxSpriteScale: def.spriteScale ?? 1,
          unitIndices: indices,
        });
        cursor += countInRow;
      }
    }
    return rows;
  };

  const allRows = buildRows();

  // 3. Compute weighted vertical gaps: extra clear band separation whenever the CombatLine transitions!
  const gapWeights: number[] = [];
  for (let i = 1; i < allRows.length; i++) {
    const prev = allRows[i - 1];
    const curr = allRows[i];
    const scaleBoost = 1 + (Math.max(prev.maxScale, curr.maxScale) - 1) * 0.35;
    const isLineTransition = prev.line !== curr.line;
    const baseWeight = isLineTransition ? 1.65 : 1.0;
    gapWeights.push(baseWeight * scaleBoost);
  }

  const totalWeight = gapWeights.reduce((s, w) => s + w, 0);
  const preferredUnitGap = mode === 'combat' ? 88 : team === 'player' ? 78 : 68;
  const rawTotalDepth = totalWeight * preferredUnitGap;
  const scaleFactorY = rawTotalDepth > availableDepth && rawTotalDepth > 0 ? availableDepth / rawTotalDepth : 1;
  const actualDepth = rawTotalDepth * scaleFactorY;
  const slack = Math.max(0, availableDepth - actualDepth);
  const startOffset = mode === 'combat' ? slack * 0.14 : slack * 0.3;
  let cursorY = zoneFrontY + startOffset * flipY;

  for (const sq of army.squads) {
    result.set(sq.characterId, new Array(sq.unitLevels.length));
  }

  allRows.forEach((row, rIdx) => {
    if (rIdx > 0) {
      cursorY += gapWeights[rIdx - 1] * preferredUnitGap * scaleFactorY * flipY;
    }
    const y = clamp(cursorY, zoneMinY, zoneMaxY);
    const inRow = row.unitIndices.length;
    const arr = result.get(row.characterId);
    if (!arr) return;

    // Horizontal spacing adapted to enlarged sprite widths so units stay crisply separated
    const preferredStepX = clamp(
      (mode === 'combat' ? 46 : 44) +
        (row.maxSpriteScale - 0.75) * 18 +
        (row.maxScale - 1) * 8,
      42,
      64
    );
    const stepX = inRow > 1 ? Math.min(preferredStepX, usableW / (inRow - 1)) : preferredStepX;
    // Slight alternating X stagger when consecutive rows share parity so rear units peek cleanly between shoulders
    const staggerX = rIdx > 0 && inRow > 1 && inRow < 6 ? (rIdx % 2 === 1 ? 14 : -14) : 0;

    row.unitIndices.forEach((unitIdx, cIdx) => {
      const x = clamp(ARENA_W * 0.5 + (cIdx - (inRow - 1) / 2) * stepX + staggerX, minX, maxX);
      arr[unitIdx] = { x, y };
    });
  });

  return result;
}

function nearestUnit(u: CombatUnit, list: CombatUnit[]): CombatUnit {
  let best = list[0];
  let bestDist = Infinity;
  for (const cand of list) {
    const d = Math.hypot(cand.x - u.x, cand.y - u.y);
    if (d < bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  return best;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface GrowthProgressInfo {
  headline: string;
  subline: string;
  charId?: string;
  currentValue: number;
  targetValue: number;
  unitLabel: string;
  accent: 'emerald' | 'sky' | 'amber' | 'purple' | 'rose';
}

interface PendingStageEvent {
  triggerAt: number;
  run: () => void;
}

export interface LiveArmyStage {
  units: CombatUnit[];
  effects: VisualEffect[];
  floatingTexts: FloatingText[];
  displayCounts: Record<string, number>;
  displayTopEvo: Record<string, number>;
  animating: boolean;
  elapsed: number;
  finishAt: number;
  events: PendingStageEvent[];
  onComplete: (() => void) | null;
  seq: number;
}

function computeArmyBuffMultipliers(army: ArmyState) {
  return {
    totalHpBonus: 1 + army.globalHpBonusPct / 100,
    totalDmgBonus: 1 + army.globalDmgBonusPct / 100,
    totalSpdBonus: 1 + army.globalAtkSpdPct / 100,
    startShield: 0,
  };
}

function makeStageUnit(
  uid: string,
  army: ArmyState,
  sq: SquadState,
  evoLevel: number,
  x: number,
  y: number,
  team: 'player' | 'ai' = 'player'
): CombatUnit {
  const def = CHARACTER_MAP[sq.characterId];
  const { totalHpBonus, totalDmgBonus, totalSpdBonus } = computeArmyBuffMultipliers(army);
  const stats = getUnitStatsForEvo(def, evoLevel, sq.masteryIds, sq.statUpgrades, sq.cardLevel ?? 1);
  const maxHp = Math.round(stats.hp * totalHpBonus * (1 + sq.bonusHpPct / 100));
  const damage = Math.round(stats.damage * totalDmgBonus * (1 + sq.bonusDmgPct / 100));

  return {
    uid,
    characterId: def.id,
    team,
    evoLevel,
    combatLine: getUnitCombatLine(def),
    masteryIds: sq.masteryIds ? [...sq.masteryIds] : [],
    x,
    y,
    homeX: x,
    homeY: y,
    targetX: x,
    targetY: y,
    vx: 0,
    vy: 0,
    facing: team === 'player' ? 1 : -1,
    hp: maxHp,
    maxHp,
    shield: 0,
    armor: stats.armor,
    damage,
    attackSpeed: stats.attackSpeed * totalSpdBonus * (1 + sq.bonusAtkSpdPct / 100),
    moveSpeed: stats.moveSpeed,
    attackRange: def.attackRange,
    radius: computeCombatCollisionRadius(def.radius, evoLevel),
    isFlying: def.isFlying,
    isStationary: def.isStationary,
    attackCooldown: 0,
    abilityCooldown: 0,
    abilityMaxCooldown: def.abilityCooldown,
    abilityUnlocked: sq.abilityUnlocked,
    abilityRank: sq.abilityRank,
    targetUid: null,
    animState: 'idle',
    animTimer: 0,
    hitFlash: 0,
    deathTimer: 0,
    dead: false,
    poisonTimer: 0,
    poisonDps: 0,
    buffTimer: 0,
    buffAtkSpdMult: 1,
    buffDmgMult: 1,
    stunTimer: 0,
    knockbackVx: 0,
    knockbackVy: 0,
    damageReduction: 0,
    damageReductionTimer: 0,
    seed: Math.random() * 100,
    spawnDropHeight: 0,
    spawnScale: 1,
    evoFlash: 0,
  };
}

/**
 * Creates a live floating-island battlefield staging view keeping the player's entire army
 * consistently positioned at the BOTTOM of the battlefield (never flipped or moved to the top!)
 * using the exact same lower-arena formation layout as Draft and Combat.
 */
export function createLiveArmyStage(army: ArmyState): LiveArmyStage {
  const units: CombatUnit[] = [];
  const displayCounts: Record<string, number> = {};
  const displayTopEvo: Record<string, number> = {};
  let seq = 1;

  const playerPositions = computeStagingFormationPositions(army, 'player');
  army.squads.forEach((sq) => {
    const def = CHARACTER_MAP[sq.characterId];
    if (!def) return;
    const slots = playerPositions.get(sq.characterId) ?? [];
    displayCounts[sq.characterId] = sq.unitLevels.length;
    displayTopEvo[sq.characterId] = Math.max(1, ...sq.unitLevels);

    sq.unitLevels.forEach((evoLevel, unitIdx) => {
      const slot = slots[unitIdx] ?? { x: ARENA_W * 0.5, y: 774 };
      units.push(makeStageUnit(`STG_${seq++}`, army, sq, evoLevel, slot.x, slot.y, 'player'));
    });
  });

  return {
    units,
    effects: [],
    floatingTexts: [],
    displayCounts,
    displayTopEvo,
    animating: false,
    elapsed: 0,
    finishAt: 0,
    events: [],
    onComplete: null,
    seq,
  };
}

export interface RewardAnimationCallbacks {
  onProgress: (info: GrowthProgressInfo, counts: Record<string, number>, topEvo: Record<string, number>) => void;
  onUnitPop: (stepIndex: number) => void;
  onEvolve: (stepIndex: number) => void;
  onComplete: () => void;
}

/**
 * Queues a progressive, unit-by-unit visual animation directly on the player's lower-arena army
 * for the selected reward card (reinforcements & multipliers walk in one-by-one into formation,
 * evolutions transform each unit's actual model sequentially, abilities/synergies/surges sweep across units).
 */
export function queueLiveRewardAnimation(
  stage: LiveArmyStage,
  updatedArmy: ArmyState,
  card: RewardCard,
  callbacks: RewardAnimationCallbacks
) {
  stage.events = [];
  stage.elapsed = 0;
  stage.animating = true;
  stage.onComplete = callbacks.onComplete;

  const isSpawnReward = card.type === 'reinforce' || card.type === 'double_squad';
  const isEvolveReward = card.type === 'evolve';

  if (isSpawnReward && card.characterId) {
    const sq = updatedArmy.squads.find((s) => s.characterId === card.characterId);
    const def = sq ? CHARACTER_MAP[sq.characterId] : null;
    if (sq && def) {
      const newPositions = computeStagingFormationPositions(updatedArmy, 'player');

      // Smoothly walk ALL existing player squads to their refreshed balanced lower-arena slots
      for (const otherSq of updatedArmy.squads) {
        const existingForSq = stage.units.filter(
          (u) => u.team === 'player' && u.characterId === otherSq.characterId
        );
        const slots = newPositions.get(otherSq.characterId) ?? [];
        existingForSq.forEach((u, idx) => {
          const slot = slots[idx];
          if (slot) {
            u.targetX = slot.x;
            u.targetY = slot.y;
          }
        });
      }

      const existingUnits = stage.units.filter(
        (u) => u.team === 'player' && u.characterId === sq.characterId
      );
      const startCount = existingUnits.length;
      const targetCount = sq.unitLevels.length;
      const addCount = Math.max(0, targetCount - startCount);
      const targetSlots = newPositions.get(sq.characterId) ?? [];

      const headline = card.type === 'double_squad'
        ? `${def.name.toUpperCase()} ×2!`
        : `+${addCount} ${def.name.toUpperCase()}!`;

      callbacks.onProgress(
        {
          headline,
          subline: `Deploying ${addCount} new Level 1 ${def.name} into your formation`,
          charId: def.id,
          currentValue: startCount,
          targetValue: targetCount,
          unitLabel: 'Units',
          accent: card.type === 'double_squad' ? 'sky' : 'emerald',
        },
        { ...stage.displayCounts },
        { ...stage.displayTopEvo }
      );

      const interval = addCount <= 3 ? 0.24 : addCount <= 6 ? 0.18 : 0.13;
      for (let i = 0; i < addCount; i++) {
        const slotIdx = startCount + i;
        const slot = targetSlots[slotIdx] ?? { x: ARENA_W * 0.5, y: 774 };
        const tx = slot.x;
        const ty = slot.y;
        const evoLv = sq.unitLevels[slotIdx] ?? 1;
        const arrivalCount = startCount + i + 1;

        // Enter from the lower edge flanks and march smoothly into assigned lower-arena position
        const fromLeft = tx < ARENA_W * 0.5;
        const spawnX = clamp(tx + (fromLeft ? -54 : 54), 40, ARENA_W - 40);
        const spawnY = ARENA_H + 14;

        stage.events.push({
          triggerAt: 0.14 + i * interval,
          run: () => {
            const u = makeStageUnit(`STG_${stage.seq++}`, updatedArmy, sq, evoLv, spawnX, spawnY, 'player');
            u.targetX = tx;
            u.targetY = ty;
            u.spawnScale = 0.68;
            u.animState = 'walk';
            u.buffTimer = 1.4;
            stage.units.push(u);

            stage.effects.push(
              {
                id: `fx_dust_${stage.seq++}`,
                kind: 'smoke_poof',
                x: spawnX,
                y: ARENA_H - 10,
                radius: 26,
                color: '#fef3c7',
                age: 0,
                duration: 0.5,
              },
              {
                id: `fx_ring_${stage.seq++}`,
                kind: 'buff_aura',
                x: tx,
                y: ty,
                radius: 28,
                color: card.type === 'double_squad' ? '#38bdf8' : '#34d399',
                age: 0,
                duration: 0.9,
              }
            );
            stage.floatingTexts.push({
              id: `ft_pop_${stage.seq++}`,
              x: tx,
              y: ty - 34,
              text: '+1',
              color: '#86efac',
              age: 0,
              duration: 1.0,
              isCrit: true,
            });

            stage.displayCounts[def.id] = arrivalCount;
            stage.displayTopEvo[def.id] = Math.max(stage.displayTopEvo[def.id] ?? 1, evoLv);
            callbacks.onUnitPop(i);
            callbacks.onProgress(
              {
                headline,
                subline:
                  arrivalCount >= targetCount
                    ? `${targetCount} ${def.name} assembled and ready!`
                    : `Deploying reinforcements (${arrivalCount}/${targetCount})`,
                charId: def.id,
                currentValue: arrivalCount,
                targetValue: targetCount,
                unitLabel: 'Units',
                accent: card.type === 'double_squad' ? 'sky' : 'emerald',
              },
              { ...stage.displayCounts },
              { ...stage.displayTopEvo }
            );
          },
        });
      }

      const lastAt = 0.14 + Math.max(0, addCount - 1) * interval;
      stage.finishAt = lastAt + 0.85;
      return;
    }
  }

  if (isEvolveReward && card.characterId) {
    const sq = updatedArmy.squads.find((s) => s.characterId === card.characterId);
    const def = sq ? CHARACTER_MAP[sq.characterId] : null;
    if (sq && def) {
      const targetUnits = stage.units.filter(
        (u) => u.team === 'player' && u.characterId === sq.characterId
      );
      const total = targetUnits.length;
      const newTopEvo = Math.min(MAX_EVOLUTION_LEVEL, Math.max(1, ...sq.unitLevels));
      const tierName = def.evolutions[Math.min(MAX_EVOLUTION_LEVEL - 1, newTopEvo - 1)].title;
      const { totalHpBonus, totalDmgBonus, totalSpdBonus } = computeArmyBuffMultipliers(updatedArmy);

      callbacks.onProgress(
        {
          headline: `${def.name.toUpperCase()} EVOLUTION!`,
          subline: `Transforming into ${tierName} (Lv.${newTopEvo})`,
          charId: def.id,
          currentValue: 0,
          targetValue: total,
          unitLabel: 'Evolved',
          accent: 'amber',
        },
        { ...stage.displayCounts },
        { ...stage.displayTopEvo }
      );

      // Recompute formation positions so newly enlarged Lv.2–Lv.5 sprites smoothly slide into clean spacing
      const refreshedPositions = computeStagingFormationPositions(updatedArmy, 'player');
      for (const s of updatedArmy.squads) {
        const slots = refreshedPositions.get(s.characterId) ?? [];
        const sqUnits = stage.units.filter((u) => u.team === 'player' && u.characterId === s.characterId);
        sqUnits.forEach((u, i) => {
          const slot = slots[i];
          if (slot) {
            u.targetX = slot.x;
            u.targetY = slot.y;
          }
        });
      }

      const interval = total <= 4 ? 0.26 : total <= 7 ? 0.19 : 0.14;
      targetUnits.forEach((u, idx) => {
        const nextEvo = Math.min(MAX_EVOLUTION_LEVEL, sq.unitLevels[idx] ?? Math.min(MAX_EVOLUTION_LEVEL, u.evoLevel + 1));
        stage.events.push({
          triggerAt: 0.16 + idx * interval,
          run: () => {
            const stats = getUnitStatsForEvo(def, nextEvo, sq.masteryIds, sq.statUpgrades, sq.cardLevel ?? 1);
            u.evoLevel = nextEvo;
            u.masteryIds = sq.masteryIds ? [...sq.masteryIds] : [];
            u.maxHp = Math.round(stats.hp * totalHpBonus * (1 + sq.bonusHpPct / 100));
            u.hp = u.maxHp;
            u.armor = stats.armor;
            u.damage = Math.round(stats.damage * totalDmgBonus * (1 + sq.bonusDmgPct / 100));
            u.attackSpeed = stats.attackSpeed * totalSpdBonus * (1 + sq.bonusAtkSpdPct / 100);
            u.abilityUnlocked = sq.abilityUnlocked;
            u.abilityRank = sq.abilityRank;
            u.radius = computeCombatCollisionRadius(def.radius, nextEvo);
            u.evoFlash = 1.0;
            u.spawnScale = 1.24;
            u.animState = 'ability';
            u.animTimer = 0.85;
            u.buffTimer = 2.0;

            stage.effects.push(
              {
                id: `fx_evo_${stage.seq++}`,
                kind: 'level_glow',
                x: u.x,
                y: u.y,
                radius: 38 + nextEvo * 4,
                color: '#fbbf24',
                age: 0,
                duration: 1.0,
              },
              {
                id: `fx_burst_${stage.seq++}`,
                kind: 'heal_ring',
                x: u.x,
                y: u.y,
                radius: 34,
                color: '#fde047',
                age: 0,
                duration: 0.75,
              }
            );
            stage.floatingTexts.push({
              id: `ft_evo_${stage.seq++}`,
              x: u.x,
              y: u.y - 38,
              text: `Lv.${nextEvo}!`,
              color: '#fde047',
              age: 0,
              duration: 1.25,
              isCrit: true,
            });

            stage.displayTopEvo[def.id] = Math.max(stage.displayTopEvo[def.id] ?? 1, nextEvo);
            callbacks.onEvolve(idx);
            callbacks.onProgress(
              {
                headline: `${def.name.toUpperCase()} EVOLUTION!`,
                subline:
                  idx + 1 >= total
                    ? `All ${total} ${def.name} evolved to Lv.${nextEvo} (${tierName})!`
                    : `Evolving squad (${idx + 1}/${total}) → Lv.${nextEvo}`,
                charId: def.id,
                currentValue: idx + 1,
                targetValue: total,
                unitLabel: 'Evolved',
                accent: 'amber',
              },
              { ...stage.displayCounts },
              { ...stage.displayTopEvo }
            );
          },
        });
      });

      const lastAt = 0.16 + Math.max(0, total - 1) * interval;
      stage.finishAt = lastAt + 1.0;
      return;
    }
  }

  // Rare Special: Vanguard Call (Army-wide +1/+2 Level 1 reinforcements across all non-capped squads)
  if (card.type === 'rare_special' && card.bonusKind === 'vanguard_reinforce') {
    const newPositions = computeStagingFormationPositions(updatedArmy, 'player');
    const spawnsToQueue: Array<{ sq: SquadState; evoLv: number; tx: number; ty: number }> = [];

    for (const sq of updatedArmy.squads) {
      const existingForSq = stage.units.filter(
        (u) => u.team === 'player' && u.characterId === sq.characterId
      );
      const slots = newPositions.get(sq.characterId) ?? [];
      existingForSq.forEach((u, idx) => {
        const slot = slots[idx];
        if (slot) {
          u.targetX = slot.x;
          u.targetY = slot.y;
        }
      });

      for (let i = existingForSq.length; i < sq.unitLevels.length; i++) {
        const slot = slots[i] ?? { x: ARENA_W * 0.5, y: 780 };
        spawnsToQueue.push({ sq, evoLv: sq.unitLevels[i] ?? 1, tx: slot.x, ty: slot.y });
      }
    }

    const totalNew = spawnsToQueue.length;
    callbacks.onProgress(
      {
        headline: card.title.toUpperCase(),
        subline: `Deploying ${totalNew} reinforcements across your entire army`,
        currentValue: 0,
        targetValue: Math.max(1, totalNew),
        unitLabel: 'Reinforcements',
        accent: 'purple',
      },
      { ...stage.displayCounts },
      { ...stage.displayTopEvo }
    );

    const interval = totalNew <= 4 ? 0.2 : 0.14;
    spawnsToQueue.forEach((item, i) => {
      const def = CHARACTER_MAP[item.sq.characterId];
      if (!def) return;
      const fromLeft = item.tx < ARENA_W * 0.5;
      const spawnX = clamp(item.tx + (fromLeft ? -52 : 52), 38, ARENA_W - 38);
      const spawnY = ARENA_H + 14;
      stage.events.push({
        triggerAt: 0.14 + i * interval,
        run: () => {
          const u = makeStageUnit(`STG_${stage.seq++}`, updatedArmy, item.sq, item.evoLv, spawnX, spawnY, 'player');
          u.targetX = item.tx;
          u.targetY = item.ty;
          u.spawnScale = 0.7;
          u.animState = 'walk';
          u.buffTimer = 1.4;
          stage.units.push(u);

          stage.effects.push({
            id: `fx_van_${stage.seq++}`,
            kind: 'buff_aura',
            x: item.tx,
            y: item.ty,
            radius: 30,
            color: '#c084fc',
            age: 0,
            duration: 0.9,
          });
          stage.floatingTexts.push({
            id: `ft_van_${stage.seq++}`,
            x: item.tx,
            y: item.ty - 34,
            text: '+1',
            color: '#f5d0fe',
            age: 0,
            duration: 1.0,
            isCrit: true,
          });

          stage.displayCounts[def.id] = (stage.displayCounts[def.id] ?? 0) + 1;
          callbacks.onUnitPop(i);
          callbacks.onProgress(
            {
              headline: card.title.toUpperCase(),
              subline: `Army Muster (${i + 1}/${Math.max(1, totalNew)}) · Reinforcements Ready`,
              currentValue: i + 1,
              targetValue: Math.max(1, totalNew),
              unitLabel: 'Reinforcements',
              accent: 'purple',
            },
            { ...stage.displayCounts },
            { ...stage.displayTopEvo }
          );
        },
      });
    });

    stage.finishAt = 0.14 + Math.max(0, totalNew - 1) * interval + 0.9;
    return;
  }

  // Rare Special: Ascension Catalyst (Evolves lowest-level fighter(s) across every non-maxed squad)
  if (card.type === 'rare_special' && card.bonusKind === 'ascend_all') {
    const { totalHpBonus, totalDmgBonus, totalSpdBonus } = computeArmyBuffMultipliers(updatedArmy);
    const upgradedEntries: Array<{ u: CombatUnit; sq: SquadState; nextEvo: number }> = [];

    for (const sq of updatedArmy.squads) {
      const sqUnits = stage.units.filter((u) => u.team === 'player' && u.characterId === sq.characterId);
      sqUnits.forEach((u, idx) => {
        const targetLv = sq.unitLevels[idx] ?? u.evoLevel;
        if (targetLv > u.evoLevel) {
          upgradedEntries.push({ u, sq, nextEvo: targetLv });
        }
      });
    }

    const total = Math.max(1, upgradedEntries.length);
    callbacks.onProgress(
      {
        headline: card.title.toUpperCase(),
        subline: `Ascending ${upgradedEntries.length} fighters across your army`,
        currentValue: 0,
        targetValue: total,
        unitLabel: 'Evolved',
        accent: 'amber',
      },
      { ...stage.displayCounts },
      { ...stage.displayTopEvo }
    );

    const interval = upgradedEntries.length <= 4 ? 0.22 : 0.14;
    upgradedEntries.forEach(({ u, sq, nextEvo }, idx) => {
      const def = CHARACTER_MAP[sq.characterId];
      if (!def) return;
      stage.events.push({
        triggerAt: 0.14 + idx * interval,
        run: () => {
          const stats = getUnitStatsForEvo(def, nextEvo, sq.masteryIds, sq.statUpgrades, sq.cardLevel ?? 1);
          u.evoLevel = nextEvo;
          u.maxHp = Math.round(stats.hp * totalHpBonus * (1 + sq.bonusHpPct / 100));
          u.hp = u.maxHp;
          u.armor = stats.armor;
          u.damage = Math.round(stats.damage * totalDmgBonus * (1 + sq.bonusDmgPct / 100));
          u.attackSpeed = def.attackSpeed * totalSpdBonus * (1 + sq.bonusAtkSpdPct / 100);
          u.abilityUnlocked = sq.abilityUnlocked;
          u.abilityRank = sq.abilityRank;
          u.radius = def.radius * stats.scale * 0.95;
          u.evoFlash = 1.0;
          u.spawnScale = 1.36;
          u.animState = 'ability';
          u.animTimer = 0.85;
          u.buffTimer = 2.0;

          stage.effects.push({
            id: `fx_asc_${stage.seq++}`,
            kind: 'level_glow',
            x: u.x,
            y: u.y,
            radius: 40 + nextEvo * 4,
            color: '#fbbf24',
            age: 0,
            duration: 1.0,
          });
          stage.floatingTexts.push({
            id: `ft_asc_${stage.seq++}`,
            x: u.x,
            y: u.y - 38,
            text: `Lv.${nextEvo}!`,
            color: '#fde047',
            age: 0,
            duration: 1.2,
            isCrit: true,
          });

          stage.displayTopEvo[def.id] = Math.max(stage.displayTopEvo[def.id] ?? 1, nextEvo);
          callbacks.onEvolve(idx);
          callbacks.onProgress(
            {
              headline: card.title.toUpperCase(),
              subline: `Ascended ${idx + 1}/${total} fighters across your army`,
              currentValue: idx + 1,
              targetValue: total,
              unitLabel: 'Evolved',
              accent: 'amber',
            },
            { ...stage.displayCounts },
            { ...stage.displayTopEvo }
          );
        },
      });
    });

    stage.finishAt = 0.14 + Math.max(0, upgradedEntries.length - 1) * interval + 0.95;
    return;
  }

  // Army-wide special reward animation: permanent army-stat upgrades.
  const allUnits = stage.units.filter((u) => u.team === 'player');
  const { totalHpBonus, totalDmgBonus, totalSpdBonus } = computeArmyBuffMultipliers(updatedArmy);
  const total = allUnits.length;
  const bonusKind = card.effect?.bonusKind ?? card.bonusKind ?? 'war_drums';
  const bonusAmount = card.effect?.amount ?? card.amount ?? 160;
  const waveColor =
    bonusKind === 'war_drums'
      ? '#c084fc'
      : bonusKind === 'battle_hardened'
        ? '#fb923c'
        : bonusKind === 'deadly_precision'
          ? '#f43f5e'
          : '#38bdf8';
  const floatTag =
    bonusKind === 'war_drums'
      ? `+${bonusAmount}% SPD!`
      : bonusKind === 'battle_hardened'
        ? `+${bonusAmount}% HP!`
        : bonusKind === 'deadly_precision'
          ? `+${bonusAmount}% DMG!`
          : 'ARMY UPGRADED!';

  callbacks.onProgress(
    {
      headline: card.title.toUpperCase(),
      subline: card.subtitle,
      currentValue: 0,
      targetValue: total,
      unitLabel: 'Upgraded',
      accent: 'purple',
    },
    { ...stage.displayCounts },
    { ...stage.displayTopEvo }
  );

  const interval = Math.min(0.09, 0.72 / Math.max(1, total));
  allUnits.forEach((u, idx) => {
    stage.events.push({
      triggerAt: 0.12 + idx * interval,
      run: () => {
        const sq = updatedArmy.squads.find((s) => s.characterId === u.characterId);
        const def = CHARACTER_MAP[u.characterId];
        if (sq && def) {
          const stats = getUnitStatsForEvo(def, u.evoLevel, sq.masteryIds, sq.statUpgrades, sq.cardLevel ?? 1);
          const hpRatio = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
          u.maxHp = Math.round(stats.hp * totalHpBonus * (1 + sq.bonusHpPct / 100));
          u.hp = Math.max(1, Math.round(u.maxHp * hpRatio));
          u.damage = Math.round(stats.damage * totalDmgBonus * (1 + sq.bonusDmgPct / 100));
          u.attackSpeed = stats.attackSpeed * totalSpdBonus * (1 + sq.bonusAtkSpdPct / 100);
          
        }
        u.evoFlash = 0.55;
        u.spawnScale = 1.2;
        u.animState = 'ability';
        u.animTimer = 0.7;
        

        stage.effects.push({
          id: `fx_gl_${stage.seq++}`,
          kind: 'buff_aura',
          x: u.x,
          y: u.y,
          radius: 32,
          color: waveColor,
          age: 0,
          duration: 0.9,
        });

        if (idx % Math.max(1, Math.floor(total / 4)) === 0) {
          stage.floatingTexts.push({
            id: `ft_gl_${stage.seq++}`,
            x: u.x,
            y: u.y - 34,
            text: floatTag,
            color: '#7dd3fc',
            age: 0,
            duration: 1.2,
            isCrit: true,
          });
          callbacks.onUnitPop(Math.min(6, Math.floor(idx / 2)));
        }

        callbacks.onProgress(
          {
            headline: card.title.toUpperCase(),
            subline: `Army Upgrade Applied (${idx + 1}/${total})`,
            currentValue: idx + 1,
            targetValue: total,
            unitLabel: 'Ready',
            accent: 'sky',
          },
          { ...stage.displayCounts },
          { ...stage.displayTopEvo }
        );
      },
    });
  });

  const lastAt = 0.12 + Math.max(0, total - 1) * interval;
  stage.finishAt = lastAt + 0.85;
}

/**
 * Advances the live floating-island stage animation at 60fps:
 * fires scheduled spawns/evolutions, interpolates sliding formation slots,
 * drops new units with bounce physics, and decays transformation glows.
 */
export function stepLiveArmyStage(stage: LiveArmyStage, dt: number) {
  if (stage.animating) {
    stage.elapsed += dt;

    for (let i = stage.events.length - 1; i >= 0; i--) {
      if (stage.elapsed >= stage.events[i].triggerAt) {
        const ev = stage.events[i];
        stage.events.splice(i, 1);
        ev.run();
      }
    }

    if (stage.elapsed >= stage.finishAt) {
      stage.animating = false;
      const done = stage.onComplete;
      stage.onComplete = null;
      if (done) done();
    }
  }

  for (const u of stage.units) {
    // Walk or slide units smoothly into assigned formation positions
    if (u.targetX !== undefined && u.targetY !== undefined) {
      const dx = u.targetX - u.x;
      const dy = u.targetY - u.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 3.5) {
        const walkSpeed = Math.max(195, u.moveSpeed * 3.1);
        const stepDist = Math.min(dist, walkSpeed * dt);
        u.x += (dx / dist) * stepDist;
        u.y += (dy / dist) * stepDist;
        if (Math.abs(dx) > 1.5) {
          u.facing = dx >= 0 ? 1 : -1;
        }
        if ((u.spawnDropHeight ?? 0) <= 2 && u.animTimer <= 0) {
          u.animState = 'walk';
        }
      } else {
        u.x = u.targetX;
        u.y = u.targetY;
        u.facing = u.team === 'player' ? 1 : -1;
        if (u.animState === 'walk') {
          u.animState = 'idle';
        }
      }
    }

    // Crisp drop-in gravity + landing bounce
    if ((u.spawnDropHeight ?? 0) > 0) {
      const prevH = u.spawnDropHeight ?? 0;
      const nextH = Math.max(0, prevH - 360 * dt);
      u.spawnDropHeight = nextH;
      if (prevH > 0 && nextH === 0) {
        u.spawnScale = 1.28; // Bouncy landing squash/pop
      }
    }

    // Elastic scale settle back toward 1.0
    if (u.spawnScale !== undefined && Math.abs(u.spawnScale - 1) > 0.005) {
      u.spawnScale += (1 - u.spawnScale) * Math.min(1, dt * 11);
    } else {
      u.spawnScale = 1;
    }

    // Decay golden evolution energy flash
    if ((u.evoFlash ?? 0) > 0) {
      u.evoFlash = Math.max(0, (u.evoFlash ?? 0) - dt * 1.45);
    }

    if (u.animTimer > 0) {
      u.animTimer = Math.max(0, u.animTimer - dt);
      if (u.animTimer === 0 && u.animState !== 'walk') u.animState = 'idle';
    }
    if (u.buffTimer > 0) {
      u.buffTimer = Math.max(0, u.buffTimer - dt);
    }
  }

  for (let i = stage.effects.length - 1; i >= 0; i--) {
    stage.effects[i].age += dt;
    if (stage.effects[i].age >= stage.effects[i].duration) {
      stage.effects.splice(i, 1);
    }
  }

  for (let i = stage.floatingTexts.length - 1; i >= 0; i--) {
    stage.floatingTexts[i].age += dt;
    stage.floatingTexts[i].y -= 20 * dt;
    if (stage.floatingTexts[i].age >= stage.floatingTexts[i].duration) {
      stage.floatingTexts.splice(i, 1);
    }
  }
}

/**
 * Computes spacious, row-based staging coordinates for every individual unit in an army
 * used identically across Draft and Between-Round Rewards:
 * - Enemy army ('ai') stands cleanly in horizontal rows at the top of the arena (y ≈ 52..198)
 * - Player army ('player') ALWAYS stands cleanly in horizontal rows at the bottom (y ≈ 652..874)
 * leaving generous open space in the upper-middle arena for the 3 selection cards.
 */
function computeStagingFormationPositions(
  army: ArmyState,
  team: 'player' | 'ai'
): Map<string, Array<{ x: number; y: number }>> {
  return computeArmyRowFormationPositions(army, team, 'staging');
}

/**
 * Initializes the Live Draft Battlefield Stage with the actual Enemy Army visible at the top
 * and any currently drafted Player units visible in the lower arena.
 */
export function createLiveDraftStage(aiArmy: ArmyState, playerArmy: ArmyState): LiveArmyStage {
  const units: CombatUnit[] = [];
  const displayCounts: Record<string, number> = {};
  const displayTopEvo: Record<string, number> = {};
  let seq = 1;

  // Spawn Enemy Army at the top of the arena
  const aiPositions = computeStagingFormationPositions(aiArmy, 'ai');
  for (const sq of aiArmy.squads) {
    const slots = aiPositions.get(sq.characterId) ?? [];
    sq.unitLevels.forEach((evoLv, idx) => {
      const slot = slots[idx] ?? { x: ARENA_W * 0.5, y: 106 };
      units.push(makeStageUnit(`DAI_${seq++}`, aiArmy, sq, evoLv, slot.x, slot.y, 'ai'));
    });
  }

  // Spawn any already-drafted Player units in the lower arena
  const playerPositions = computeStagingFormationPositions(playerArmy, 'player');
  for (const sq of playerArmy.squads) {
    const slots = playerPositions.get(sq.characterId) ?? [];
    displayCounts[sq.characterId] = sq.unitLevels.length;
    displayTopEvo[sq.characterId] = Math.max(1, ...sq.unitLevels);
    sq.unitLevels.forEach((evoLv, idx) => {
      const slot = slots[idx] ?? { x: ARENA_W * 0.5, y: 774 };
      units.push(makeStageUnit(`DPL_${seq++}`, playerArmy, sq, evoLv, slot.x, slot.y, 'player'));
    });
  }

  return {
    units,
    effects: [],
    floatingTexts: [],
    displayCounts,
    displayTopEvo,
    animating: false,
    elapsed: 0,
    finishAt: 0,
    events: [],
    onComplete: null,
    seq,
  };
}

export interface DraftSpawnCallbacks {
  onUnitSpawned: (spawnedTotalForPlayer: number, squadName: string, stepIndex: number) => void;
  onComplete: () => void;
}

/**
 * Spawns the newly drafted squad's individual units ONE AT A TIME into the lower battlefield,
 * animating each unit walking smoothly into its assigned formation slot while previously drafted
 * units remain visible and gracefully adjust into a spacious, balanced formation.
 */
export function queueLiveDraftSquadSpawn(
  stage: LiveArmyStage,
  updatedPlayerArmy: ArmyState,
  characterId: string,
  callbacks: DraftSpawnCallbacks
) {
  stage.events = [];
  stage.elapsed = 0;
  stage.animating = true;
  stage.onComplete = callbacks.onComplete;

  const newPositions = computeStagingFormationPositions(updatedPlayerArmy, 'player');

  // 1. Smoothly walk all previously drafted player units into their updated balanced formation slots
  for (const sq of updatedPlayerArmy.squads) {
    if (sq.characterId === characterId) continue;
    const existing = stage.units.filter(
      (u) => u.team === 'player' && u.characterId === sq.characterId
    );
    const slots = newPositions.get(sq.characterId) ?? [];
    existing.forEach((u, idx) => {
      const slot = slots[idx];
      if (slot) {
        u.targetX = slot.x;
        u.targetY = slot.y;
      }
    });
  }

  // 2. Schedule the newly drafted squad's individual units to enter one-by-one and walk into position
  const newSq = updatedPlayerArmy.squads.find((s) => s.characterId === characterId);
  const def = newSq ? CHARACTER_MAP[newSq.characterId] : null;
  if (!newSq || !def) {
    stage.finishAt = 0.2;
    return;
  }

  const targetSlots = newPositions.get(characterId) ?? [];
  const count = newSq.unitLevels.length;
  const interval = count <= 2 ? 0.2 : count <= 4 ? 0.16 : 0.12;
  const baseCountBefore = stage.units.filter((u) => u.team === 'player').length;

  for (let i = 0; i < count; i++) {
    const slot = targetSlots[i] ?? { x: ARENA_W * 0.5, y: 774 };
    const evoLv = newSq.unitLevels[i] ?? 1;

    // Enter from the lower entrance / bottom flanks so each unit visibly walks into its slot!
    const fromLeft = slot.x < ARENA_W * 0.5;
    const spawnX = clamp(slot.x + (fromLeft ? -56 : 56), 40, ARENA_W - 40);
    const spawnY = ARENA_H + 14;

    stage.events.push({
      triggerAt: 0.08 + i * interval,
      run: () => {
        const u = makeStageUnit(`DPL_${stage.seq++}`, updatedPlayerArmy, newSq, evoLv, spawnX, spawnY, 'player');
        u.targetX = slot.x;
        u.targetY = slot.y;
        u.animState = 'walk';
        u.spawnScale = 0.72;
        u.buffTimer = 0.9;
        stage.units.push(u);

        stage.effects.push(
          {
            id: `fx_dr_dust_${stage.seq++}`,
            kind: 'smoke_poof',
            x: spawnX,
            y: ARENA_H - 8,
            radius: 22,
            color: '#fef3c7',
            age: 0,
            duration: 0.45,
          },
          {
            id: `fx_dr_ring_${stage.seq++}`,
            kind: 'buff_aura',
            x: slot.x,
            y: slot.y,
            radius: 22,
            color: '#38bdf8',
            age: 0,
            duration: 0.65,
          }
        );

        if (i === 0 || i === count - 1) {
          stage.floatingTexts.push({
            id: `ft_dr_${stage.seq++}`,
            x: slot.x,
            y: slot.y - 30,
            text: i === count - 1 ? `${def.name} ×${count}!` : '+1',
            color: '#fde047',
            age: 0,
            duration: 0.95,
            isCrit: i === count - 1,
          });
        }

        stage.displayCounts[def.id] = i + 1;
        stage.displayTopEvo[def.id] = Math.max(stage.displayTopEvo[def.id] ?? 1, evoLv);
        callbacks.onUnitSpawned(baseCountBefore + i + 1, def.name, i);
      },
    });
  }

  const lastSpawnAt = 0.08 + Math.max(0, count - 1) * interval;
  // Give the last unit plenty of time (~0.58s) to finish walking cleanly into its formation slot
  stage.finishAt = lastSpawnAt + 0.58;
}

export interface DualFormationSpawnCallbacks {
  onPlayerUnitSpawned: (totalPlayerUnits: number, squadName: string, stepIndex: number) => void;
  onAiReveal?: (squadName: string, addedCount: number, isReinforce: boolean) => void;
  onAiUnitSpawned?: (totalAiUnits: number, squadName: string, stepIndex: number) => void;
  onComplete: () => void;
}

/**
 * Animates a Starting Formation pick for BOTH the player (bottom half) and the enemy AI
 * (top half) visibly on the same live battlefield stage. Supports both initial deployment
 * of a roster unit and reinforcing an already-deployed squad, keeping strict single-unit-type rows.
 */
export function queueLiveFormationDualSpawn(
  stage: LiveArmyStage,
  updatedPlayerArmy: ArmyState,
  playerCharId: string,
  updatedAiArmy: ArmyState | null,
  aiCharId: string | null,
  callbacks: DualFormationSpawnCallbacks
) {
  stage.events = [];
  stage.elapsed = 0;
  stage.animating = true;
  stage.onComplete = callbacks.onComplete;

  let maxEventTime = 0.25;

  const scheduleTeamFormationSpawn = (
    team: 'player' | 'ai',
    updatedArmy: ArmyState,
    charId: string,
    startOffsetSec: number
  ) => {
    const newPositions = computeStagingFormationPositions(updatedArmy, team);
    const existingForSquad = stage.units.filter(
      (u) => u.team === team && u.characterId === charId
    );
    const prevSquadCount = existingForSquad.length;
    const baseTeamCount = stage.units.filter((u) => u.team === team).length;

    // 1. Reposition all existing units on this team smoothly into their updated strict single-unit-type rows
    for (const sq of updatedArmy.squads) {
      const existing = stage.units.filter(
        (u) => u.team === team && u.characterId === sq.characterId
      );
      const slots = newPositions.get(sq.characterId) ?? [];
      existing.forEach((u, idx) => {
        const slot = slots[idx];
        if (slot) {
          u.targetX = slot.x;
          u.targetY = slot.y;
        }
      });
    }

    const sq = updatedArmy.squads.find((s) => s.characterId === charId);
    const def = sq ? CHARACTER_MAP[sq.characterId] : null;
    if (!sq || !def) return startOffsetSec;

    const totalForSquad = sq.unitLevels.length;
    const addCount = Math.max(0, totalForSquad - prevSquadCount);
    const targetSlots = newPositions.get(charId) ?? [];
    const interval = addCount <= 2 ? 0.18 : addCount <= 4 ? 0.14 : 0.1;

    if (team === 'ai' && addCount > 0 && callbacks.onAiReveal) {
      stage.events.push({
        triggerAt: Math.max(0.02, startOffsetSec - 0.04),
        run: () => {
          callbacks.onAiReveal?.(def.name, addCount, prevSquadCount > 0);
        },
      });
    }

    for (let i = 0; i < addCount; i++) {
      const slotIdx = prevSquadCount + i;
      const slot =
        targetSlots[slotIdx] ?? { x: ARENA_W * 0.5, y: team === 'player' ? 774 : 112 };
      const evoLv = sq.unitLevels[slotIdx] ?? 1;
      const fromLeft = slot.x < ARENA_W * 0.5;
      const spawnX = clamp(slot.x + (fromLeft ? -56 : 56), 40, ARENA_W - 40);
      const spawnY = team === 'player' ? ARENA_H + 14 : -14;
      const triggerAt = startOffsetSec + i * interval;
      if (triggerAt > maxEventTime) maxEventTime = triggerAt;

      stage.events.push({
        triggerAt,
        run: () => {
          const u = makeStageUnit(
            `${team === 'player' ? 'FPL' : 'FAI'}_${stage.seq++}`,
            updatedArmy,
            sq,
            evoLv,
            spawnX,
            spawnY,
            team
          );
          u.targetX = slot.x;
          u.targetY = slot.y;
          u.animState = 'walk';
          u.spawnScale = 0.72;
          u.buffTimer = 0.85;
          stage.units.push(u);

          stage.effects.push(
            {
              id: `fx_fm_dust_${stage.seq++}`,
              kind: 'smoke_poof',
              x: spawnX,
              y: team === 'player' ? ARENA_H - 10 : 34,
              radius: 22,
              color: team === 'player' ? '#fef3c7' : '#fecdd3',
              age: 0,
              duration: 0.45,
            },
            {
              id: `fx_fm_ring_${stage.seq++}`,
              kind: 'buff_aura',
              x: slot.x,
              y: slot.y,
              radius: 24,
              color: team === 'player' ? '#38bdf8' : '#fb7185',
              age: 0,
              duration: 0.7,
            }
          );

          if (i === 0 || i === addCount - 1) {
            const label =
              i === addCount - 1
                ? prevSquadCount > 0
                  ? `${def.name} +${addCount}!`
                  : `${def.name} ×${addCount}!`
                : '+1';
            stage.floatingTexts.push({
              id: `ft_fm_${stage.seq++}`,
              x: slot.x,
              y: slot.y - 30,
              text: label,
              color: team === 'player' ? '#fde047' : '#fda4af',
              age: 0,
              duration: 1.0,
              isCrit: i === addCount - 1,
            });
          }

          if (team === 'player') {
            stage.displayCounts[def.id] = prevSquadCount + i + 1;
            stage.displayTopEvo[def.id] = Math.max(stage.displayTopEvo[def.id] ?? 1, evoLv);
            callbacks.onPlayerUnitSpawned(baseTeamCount + i + 1, def.name, i);
          } else {
            callbacks.onAiUnitSpawned?.(baseTeamCount + i + 1, def.name, i);
          }
        },
      });
    }

    return startOffsetSec + Math.max(0, addCount - 1) * interval;
  };

  // Player deploys immediately; Enemy AI visibly reveals & deploys its pick right alongside
  const playerEnd = scheduleTeamFormationSpawn('player', updatedPlayerArmy, playerCharId, 0.08);
  if (updatedAiArmy && aiCharId) {
    scheduleTeamFormationSpawn('ai', updatedAiArmy, aiCharId, playerEnd + 0.24);
  }

  stage.finishAt = maxEventTime + 0.56;
}

/**
 * Updates the top-half Enemy Army on an active LiveArmyStage so visible enemy rewards
 * or upgrades appear accurately before Round 1 begins.
 */
export function syncStageEnemyArmy(stage: LiveArmyStage, aiArmy: ArmyState) {
  stage.units = stage.units.filter((u) => u.team !== 'ai');
  const aiPositions = computeStagingFormationPositions(aiArmy, 'ai');
  for (const sq of aiArmy.squads) {
    const slots = aiPositions.get(sq.characterId) ?? [];
    sq.unitLevels.forEach((evoLv, idx) => {
      const slot = slots[idx] ?? { x: ARENA_W * 0.5, y: 106 };
      stage.units.push(makeStageUnit(`SAI_${stage.seq++}`, aiArmy, sq, evoLv, slot.x, slot.y, 'ai'));
    });
  }
}

/**
 * Smoothly moves both armies on the live stage from outer staging margins into their
 * balanced, symmetric Round 1 battle formations so both complete armies are prominently
 * visible face-to-face on the unobstructed pre-battle battlefield.
 */
export function repositionStageToPreBattle(
  stage: LiveArmyStage,
  playerArmy: ArmyState,
  aiArmy: ArmyState
) {
  const playerSlots = computeArmyRowFormationPositions(playerArmy, 'player', 'combat');
  const aiSlots = computeArmyRowFormationPositions(aiArmy, 'ai', 'combat');

  for (const sq of playerArmy.squads) {
    const existing = stage.units.filter(
      (u) => u.team === 'player' && u.characterId === sq.characterId
    );
    const slots = playerSlots.get(sq.characterId) ?? [];
    existing.forEach((u, idx) => {
      const slot = slots[idx];
      if (slot) {
        u.targetX = slot.x;
        u.targetY = slot.y;
        u.animState = 'walk';
      }
    });
  }

  for (const sq of aiArmy.squads) {
    const existing = stage.units.filter(
      (u) => u.team === 'ai' && u.characterId === sq.characterId
    );
    const slots = aiSlots.get(sq.characterId) ?? [];
    existing.forEach((u, idx) => {
      const slot = slots[idx];
      if (slot) {
        u.targetX = slot.x;
        u.targetY = slot.y;
        u.animState = 'walk';
      }
    });
  }
}

/**
 * Visibly updates the Enemy Army on the top half of the live stage when the AI selects
 * a between-round reward or upgrade, spawning highlight auras and a clear floating callout.
 */
export function animateStageEnemyReward(
  stage: LiveArmyStage,
  updatedAiArmy: ArmyState,
  card: RewardCard
) {
  syncStageEnemyArmy(stage, updatedAiArmy);

  const aiUnits = stage.units.filter((u) => u.team === 'ai');
  const affectedUnits = card.characterId
    ? aiUnits.filter((u) => u.characterId === card.characterId)
    : aiUnits;

  const anchorUnits = affectedUnits.length > 0 ? affectedUnits : aiUnits;
  for (const u of anchorUnits) {
    u.spawnScale = card.type === 'evolve' ? 1.24 : 0.82;
    u.buffTimer = 0.95;
  }

  if (anchorUnits.length > 0) {
    const avgX = anchorUnits.reduce((sum, u) => sum + u.x, 0) / anchorUnits.length;
    const avgY = anchorUnits.reduce((sum, u) => sum + u.y, 0) / anchorUnits.length;

    stage.effects.push({
      id: `fx_ai_rew_${stage.seq++}`,
      kind: card.type === 'evolve' ? 'level_glow' : 'buff_aura',
      x: avgX,
      y: avgY,
      radius: card.type === 'evolve' ? 46 : 36,
      color: card.type === 'evolve' ? '#fbbf24' : '#fb7185',
      age: 0,
      duration: 0.78,
    });

    stage.floatingTexts.push({
      id: `ft_ai_rew_${stage.seq++}`,
      x: clamp(avgX, 110, ARENA_W - 110),
      y: Math.max(36, avgY - 26),
      text: `Enemy: ${card.title}`,
      color: card.type === 'evolve' ? '#fde047' : '#fda4af',
      age: 0,
      duration: 1.25,
      isCrit: card.type === 'evolve' || card.type === 'double_squad',
    });
  }
}



