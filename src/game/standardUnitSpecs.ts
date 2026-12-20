import type { UnitRarity, IncomingDamageType } from './types';

/**
 * Authority: ARKANA Standard Unit Character Bible v2.2 (19 Dec 2026),
 * consisting of the complete v2.1 master plus the v2.2 approved balance addendum.
 *
 * Identity, positions, rarity and assigned mechanics below follow the approved register.
 * HP, normal attack sequence baselines, movement, attack range, Defence/Resistance ratings,
 * squad spawn counts, and timing estimates are the v1.6 provisional testing values unless
 * a named v2.2 rule explicitly approves the value. They are not represented as final balance.
 */
export type StandardUnitPosition = 'melee' | 'assassin' | 'ranged' | 'magic' | 'support' | 'tank';
export type StandardUnitSpecialRule =
  | 'assassin'
  | 'skeleton-bard-defence-buff'
  | 'cactus-bard-defence-debuff-reflection'
  | 'fire-trail'
  | 'instant-heal'
  | 'paralysis-sting'
  | 'stationary-artillery'
  | 'retreat-fire'
  | 'keep-distance-retreat'
  | 'healing-over-time'
  | 'cloud-whale-support'
  | 'knockback'
  | 'burn'
  | 'poison'
  | 'slow'
  | 'stun'
  | 'fear-stun'
  | 'canonical-moss-golem'
  | 'none';

export type StandardUnitEffect = 'none' | 'burn' | 'poison' | 'slow' | 'stun' | 'paralysis' | 'fear-stun' | 'knockback';

export interface StandardUnitSpec {
  entry: number;
  packId: string | null;
  gameId: string;
  name: string;
  rarity: UnitRarity;
  position: StandardUnitPosition;

  /** v1.6 provisional starting values; not approved final balance. */
  spawnCount: number;
  hpEach: number;
  normalAttackSequenceDamage: number;
  movementUnitsPerSecond: number;
  attackRangeEdgeUnits: number;
  defenceRating: number;
  resistanceType: IncomingDamageType | null;
  resistanceRating: number | null;
  attackDamageType: 'physical' | 'magic' | 'none';
  attackAnimationMs: number | null;
  postAnimationRecoverySeconds: number | null;
  hitCount: number;

  /** These sequence totals are approved only for the five v2.2 Knockback units and the Bards' zero direct damage. */
  attackSequenceDamageApproved: boolean;
  /** v1.6 proposed hit-count/split values; the shared sequence rule remains authoritative. */
  hitDamageSplitProvisional: boolean;

  movementBehaviour: 'standard' | 'assassin' | 'retreat-fire' | 'keep-distance-retreat' | 'stationary';
  specialRule: StandardUnitSpecialRule;
  statusEffect: StandardUnitEffect;

  /** Approved v2.2 Poison / Burn values are damage per tick, interval and duration. */
  statusDamagePerTick?: number;
  statusTickIntervalSeconds?: number;
  statusDurationSeconds?: number;
  /** Approved v2.2 Slow values. Slime Knight is deliberately unresolved. */
  slowPercent?: number;
  /** Approved v2.2 Stun / Fear Stun durations. */
  disableDurationSeconds?: number;
  /** Approved v2.2 Knockback values. */
  knockbackDistanceUnits?: number;
  knockbackInterruptSeconds?: number;
  /** The existing Jellyfish Cleric override: post-animation wait, not animation length. */
  postAttackRecoveryOverrideSeconds?: number;
  supportAuraRadiusUnits?: number;
  supportOnly: boolean;
  stationary: boolean;
  provisionalBaseCombatValues: true;
}

type SpecRow = Omit<StandardUnitSpec, 'gameId' | 'provisionalBaseCombatValues'>;

const rows: SpecRow[] = [
  {entry:1,packId:'mimic-chest',name:'Mimic Chest',rarity:'common',position:'melee',spawnCount:2,hpEach:1340,normalAttackSequenceDamage:32,movementUnitsPerSecond:86,attackRangeEdgeUnits:36,defenceRating:6,resistanceType:'physical',resistanceRating:4,attackDamageType:'physical',attackAnimationMs:930,postAnimationRecoverySeconds:1.00,hitCount:2,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:2,packId:'samurai-snail',name:'Samurai Snail',rarity:'common',position:'melee',spawnCount:2,hpEach:1100,normalAttackSequenceDamage:36,movementUnitsPerSecond:58,attackRangeEdgeUnits:36,defenceRating:7,resistanceType:'physical',resistanceRating:7,attackDamageType:'physical',attackAnimationMs:810,postAnimationRecoverySeconds:2.15,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:3,packId:'skeleton-bard',name:'Skeleton Bard',rarity:'uncommon',position:'support',spawnCount:3,hpEach:860,normalAttackSequenceDamage:0,movementUnitsPerSecond:105,attackRangeEdgeUnits:120,defenceRating:3,resistanceType:'magic',resistanceRating:8,attackDamageType:'none',attackAnimationMs:null,postAnimationRecoverySeconds:null,hitCount:0,attackSequenceDamageApproved:true,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'skeleton-bard-defence-buff',statusEffect:'none',supportAuraRadiusUnits:120,supportOnly:true,stationary:false},
  {entry:4,packId:'cactus-bard',name:'Cactus Bard',rarity:'common',position:'support',spawnCount:3,hpEach:860,normalAttackSequenceDamage:0,movementUnitsPerSecond:105,attackRangeEdgeUnits:120,defenceRating:3,resistanceType:null,resistanceRating:null,attackDamageType:'none',attackAnimationMs:null,postAnimationRecoverySeconds:null,hitCount:0,attackSequenceDamageApproved:true,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'cactus-bard-defence-debuff-reflection',statusEffect:'none',supportAuraRadiusUnits:120,supportOnly:true,stationary:false},
  {entry:5,packId:'flame-sprite',name:'Flame Sprite',rarity:'uncommon',position:'melee',spawnCount:3,hpEach:1340,normalAttackSequenceDamage:32,movementUnitsPerSecond:142,attackRangeEdgeUnits:24,defenceRating:1,resistanceType:'fire',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:740,postAnimationRecoverySeconds:0.70,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'fire-trail',statusEffect:'burn',statusDamagePerTick:4,statusTickIntervalSeconds:0.5,statusDurationSeconds:3,supportOnly:false,stationary:false},
  {entry:6,packId:'owl-alchemist',name:'Owl Alchemist',rarity:'common',position:'ranged',spawnCount:3,hpEach:610,normalAttackSequenceDamage:30,movementUnitsPerSecond:95,attackRangeEdgeUnits:128,defenceRating:1,resistanceType:'magic',resistanceRating:8,attackDamageType:'magic',attackAnimationMs:1040,postAnimationRecoverySeconds:1.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:7,packId:'lantern-ghost',name:'Lantern Ghost',rarity:'common',position:'ranged',spawnCount:4,hpEach:610,normalAttackSequenceDamage:29,movementUnitsPerSecond:105,attackRangeEdgeUnits:180,defenceRating:2,resistanceType:'magic',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:985,postAnimationRecoverySeconds:1.65,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:8,packId:'crystal-golem',name:'Crystal Golem',rarity:'rare',position:'melee',spawnCount:1,hpEach:2560,normalAttackSequenceDamage:44,movementUnitsPerSecond:58,attackRangeEdgeUnits:24,defenceRating:10,resistanceType:'physical',resistanceRating:7,attackDamageType:'physical',attackAnimationMs:1180,postAnimationRecoverySeconds:2.15,hitCount:1,attackSequenceDamageApproved:true,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'knockback',statusEffect:'knockback',knockbackDistanceUnits:45,knockbackInterruptSeconds:1.5,supportOnly:false,stationary:false},
  {entry:9,packId:'bee-lancer',name:'Bee Lancer',rarity:'uncommon',position:'melee',spawnCount:3,hpEach:1590,normalAttackSequenceDamage:30,movementUnitsPerSecond:142,attackRangeEdgeUnits:36,defenceRating:1,resistanceType:'physical',resistanceRating:9,attackDamageType:'physical',attackAnimationMs:790,postAnimationRecoverySeconds:0.55,hitCount:3,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:10,packId:'pirate-octopus',name:'Pirate Octopus',rarity:'uncommon',position:'ranged',spawnCount:2,hpEach:1590,normalAttackSequenceDamage:37,movementUnitsPerSecond:95,attackRangeEdgeUnits:180,defenceRating:6,resistanceType:'physical',resistanceRating:5,attackDamageType:'physical',attackAnimationMs:910,postAnimationRecoverySeconds:1.65,hitCount:2,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:11,packId:'teapot-wizard',name:'Teapot Wizard',rarity:'common',position:'ranged',spawnCount:3,hpEach:370,normalAttackSequenceDamage:29,movementUnitsPerSecond:105,attackRangeEdgeUnits:152,defenceRating:1,resistanceType:'magic',resistanceRating:9,attackDamageType:'magic',attackAnimationMs:990,postAnimationRecoverySeconds:1.65,hitCount:2,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'slow',statusEffect:'slow',slowPercent:20,statusDurationSeconds:2,supportOnly:false,stationary:false},
  {entry:12,packId:'cactus-sheriff',name:'Cactus Sheriff',rarity:'common',position:'ranged',spawnCount:2,hpEach:1340,normalAttackSequenceDamage:31,movementUnitsPerSecond:123,attackRangeEdgeUnits:152,defenceRating:4,resistanceType:'physical',resistanceRating:6,attackDamageType:'physical',attackAnimationMs:855,postAnimationRecoverySeconds:1.00,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:13,packId:'fox-rogue',name:'Fox Rogue',rarity:'uncommon',position:'assassin',spawnCount:3,hpEach:1100,normalAttackSequenceDamage:37,movementUnitsPerSecond:142,attackRangeEdgeUnits:52,defenceRating:1,resistanceType:'physical',resistanceRating:6,attackDamageType:'physical',attackAnimationMs:690,postAnimationRecoverySeconds:0.55,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'assassin',specialRule:'assassin',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:14,packId:'wisp-lantern-ghost',name:'Wisp Lantern Ghost',rarity:'common',position:'ranged',spawnCount:3,hpEach:610,normalAttackSequenceDamage:31,movementUnitsPerSecond:95,attackRangeEdgeUnits:152,defenceRating:3,resistanceType:'magic',resistanceRating:8,attackDamageType:'magic',attackAnimationMs:935,postAnimationRecoverySeconds:1.20,hitCount:3,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:15,packId:'moss-troll',name:'Moss Troll',rarity:'rare',position:'melee',spawnCount:1,hpEach:2560,normalAttackSequenceDamage:42,movementUnitsPerSecond:58,attackRangeEdgeUnits:24,defenceRating:8,resistanceType:'physical',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:1120,postAnimationRecoverySeconds:1.90,hitCount:1,attackSequenceDamageApproved:true,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'knockback',statusEffect:'knockback',knockbackDistanceUnits:40,knockbackInterruptSeconds:1.5,supportOnly:false,stationary:false},
  {entry:16,packId:'badger-paladin',name:'Badger Paladin',rarity:'uncommon',position:'melee',spawnCount:1,hpEach:1830,normalAttackSequenceDamage:41,movementUnitsPerSecond:95,attackRangeEdgeUnits:52,defenceRating:9,resistanceType:'magic',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:1050,postAnimationRecoverySeconds:2.15,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'instant-heal',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:17,packId:'jellyfish-cleric',name:'Jellyfish Cleric',rarity:'uncommon',position:'melee',spawnCount:3,hpEach:860,normalAttackSequenceDamage:31,movementUnitsPerSecond:95,attackRangeEdgeUnits:24,defenceRating:1,resistanceType:'magic',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:975,postAnimationRecoverySeconds:null,postAttackRecoveryOverrideSeconds:7.00,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'paralysis-sting',statusEffect:'paralysis',disableDurationSeconds:3,supportOnly:false,stationary:false},
  {entry:18,packId:'luminescent-jellyfish',name:'Luminescent Jellyfish',rarity:'uncommon',position:'ranged',spawnCount:2,hpEach:1340,normalAttackSequenceDamage:33,movementUnitsPerSecond:114,attackRangeEdgeUnits:180,defenceRating:3,resistanceType:'lightning',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:890,postAnimationRecoverySeconds:1.00,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'stun',statusEffect:'stun',disableDurationSeconds:1,supportOnly:false,stationary:false},
  {entry:19,packId:'rat-ninja',name:'Rat Ninja',rarity:'epic',position:'assassin',spawnCount:3,hpEach:1340,normalAttackSequenceDamage:33,movementUnitsPerSecond:142,attackRangeEdgeUnits:52,defenceRating:2,resistanceType:'physical',resistanceRating:4,attackDamageType:'physical',attackAnimationMs:760,postAnimationRecoverySeconds:0.55,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'assassin',specialRule:'assassin',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:20,packId:'carrot-archer',name:'Carrot Archer',rarity:'common',position:'ranged',spawnCount:3,hpEach:1100,normalAttackSequenceDamage:31,movementUnitsPerSecond:105,attackRangeEdgeUnits:180,defenceRating:2,resistanceType:'physical',resistanceRating:6,attackDamageType:'physical',attackAnimationMs:870,postAnimationRecoverySeconds:0.70,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'retreat-fire',specialRule:'retreat-fire',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:21,packId:'beetle-knight',name:'Beetle Knight',rarity:'common',position:'melee',spawnCount:1,hpEach:2320,normalAttackSequenceDamage:34,movementUnitsPerSecond:95,attackRangeEdgeUnits:24,defenceRating:10,resistanceType:'physical',resistanceRating:7,attackDamageType:'physical',attackAnimationMs:915,postAnimationRecoverySeconds:1.20,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'stun',statusEffect:'stun',disableDurationSeconds:1.5,supportOnly:false,stationary:false},
  {entry:22,packId:'yeti-baker',name:'Yeti Baker',rarity:'common',position:'melee',spawnCount:1,hpEach:2560,normalAttackSequenceDamage:40,movementUnitsPerSecond:67,attackRangeEdgeUnits:36,defenceRating:8,resistanceType:'ice',resistanceRating:7,attackDamageType:'physical',attackAnimationMs:1085,postAnimationRecoverySeconds:2.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'slow',statusEffect:'slow',slowPercent:25,statusDurationSeconds:3,supportOnly:false,stationary:false},
  {entry:23,packId:'ember-imp',name:'Ember Imp',rarity:'common',position:'magic',spawnCount:3,hpEach:370,normalAttackSequenceDamage:35,movementUnitsPerSecond:133,attackRangeEdgeUnits:128,defenceRating:2,resistanceType:'fire',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:880,postAnimationRecoverySeconds:1.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'burn',statusEffect:'burn',statusDamagePerTick:5,statusTickIntervalSeconds:0.5,statusDurationSeconds:3,supportOnly:false,stationary:false},
  {entry:24,packId:'hedgehog-cannoneer',name:'Hedgehog Cannoneer',rarity:'rare',position:'ranged',spawnCount:3,hpEach:1100,normalAttackSequenceDamage:42,movementUnitsPerSecond:0,attackRangeEdgeUnits:210,defenceRating:2,resistanceType:'physical',resistanceRating:6,attackDamageType:'physical',attackAnimationMs:1030,postAnimationRecoverySeconds:2.15,hitCount:1,attackSequenceDamageApproved:true,hitDamageSplitProvisional:false,movementBehaviour:'stationary',specialRule:'knockback',statusEffect:'knockback',knockbackDistanceUnits:55,knockbackInterruptSeconds:1.75,supportOnly:false,stationary:true},
  {entry:25,packId:'cloud-whale',name:'Cloud Whale',rarity:'uncommon',position:'support',spawnCount:2,hpEach:1830,normalAttackSequenceDamage:33,movementUnitsPerSecond:105,attackRangeEdgeUnits:152,defenceRating:6,resistanceType:'water',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:1015,postAnimationRecoverySeconds:1.65,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'cloud-whale-support',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:26,packId:'raccoon-thief',name:'Raccoon Thief',rarity:'uncommon',position:'assassin',spawnCount:2,hpEach:1340,normalAttackSequenceDamage:29,movementUnitsPerSecond:142,attackRangeEdgeUnits:128,defenceRating:3,resistanceType:'physical',resistanceRating:5,attackDamageType:'physical',attackAnimationMs:895,postAnimationRecoverySeconds:0.70,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'assassin',specialRule:'assassin',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:27,packId:'sunflower-druid',name:'Sunflower Druid',rarity:'common',position:'magic',spawnCount:2,hpEach:1590,normalAttackSequenceDamage:33,movementUnitsPerSecond:105,attackRangeEdgeUnits:180,defenceRating:6,resistanceType:'nature',resistanceRating:8,attackDamageType:'magic',attackAnimationMs:995,postAnimationRecoverySeconds:1.65,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'healing-over-time',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:28,packId:'stone-gargoyle',name:'Stone Gargoyle',rarity:'rare',position:'melee',spawnCount:1,hpEach:1830,normalAttackSequenceDamage:38,movementUnitsPerSecond:133,attackRangeEdgeUnits:36,defenceRating:9,resistanceType:'physical',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:925,postAnimationRecoverySeconds:1.65,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:29,packId:'goblin-archer',name:'Goblin Archer',rarity:'common',position:'ranged',spawnCount:4,hpEach:1100,normalAttackSequenceDamage:31,movementUnitsPerSecond:114,attackRangeEdgeUnits:180,defenceRating:1,resistanceType:'physical',resistanceRating:5,attackDamageType:'physical',attackAnimationMs:825,postAnimationRecoverySeconds:0.55,hitCount:2,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'retreat-fire',specialRule:'retreat-fire',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:30,packId:'dwarf-barbarian',name:'Dwarf Barbarian',rarity:'rare',position:'melee',spawnCount:1,hpEach:2070,normalAttackSequenceDamage:45,movementUnitsPerSecond:105,attackRangeEdgeUnits:52,defenceRating:9,resistanceType:'physical',resistanceRating:7,attackDamageType:'physical',attackAnimationMs:1010,postAnimationRecoverySeconds:1.90,hitCount:1,attackSequenceDamageApproved:true,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'knockback',statusEffect:'knockback',knockbackDistanceUnits:30,knockbackInterruptSeconds:1.25,supportOnly:false,stationary:false},
  {entry:31,packId:'shadow-cat',name:'Shadow Cat',rarity:'rare',position:'assassin',spawnCount:3,hpEach:1100,normalAttackSequenceDamage:37,movementUnitsPerSecond:142,attackRangeEdgeUnits:36,defenceRating:3,resistanceType:'physical',resistanceRating:5,attackDamageType:'physical',attackAnimationMs:655,postAnimationRecoverySeconds:0.55,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'assassin',specialRule:'assassin',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:32,packId:'ruby-whelp',name:'Ruby Whelp',rarity:'uncommon',position:'magic',spawnCount:2,hpEach:1590,normalAttackSequenceDamage:39,movementUnitsPerSecond:123,attackRangeEdgeUnits:180,defenceRating:2,resistanceType:'fire',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:1025,postAnimationRecoverySeconds:1.90,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'burn',statusEffect:'burn',statusDamagePerTick:5,statusTickIntervalSeconds:0.5,statusDurationSeconds:3,supportOnly:false,stationary:false},
  {entry:33,packId:null,name:'Moss Golem',rarity:'common',position:'tank',spawnCount:1,hpEach:2320,normalAttackSequenceDamage:48,movementUnitsPerSecond:67,attackRangeEdgeUnits:36,defenceRating:8,resistanceType:null,resistanceRating:null,attackDamageType:'physical',attackAnimationMs:1050,postAnimationRecoverySeconds:2.15,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'canonical-moss-golem',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:34,packId:'devil-imp',name:'Devil Imp',rarity:'common',position:'melee',spawnCount:2,hpEach:1590,normalAttackSequenceDamage:32,movementUnitsPerSecond:142,attackRangeEdgeUnits:36,defenceRating:4,resistanceType:'fire',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:775,postAnimationRecoverySeconds:0.70,hitCount:3,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'burn',statusEffect:'burn',statusDamagePerTick:4,statusTickIntervalSeconds:0.5,statusDurationSeconds:2,supportOnly:false,stationary:false},
  {entry:35,packId:'slime-knight',name:'Slime Knight',rarity:'common',position:'melee',spawnCount:1,hpEach:2320,normalAttackSequenceDamage:31,movementUnitsPerSecond:86,attackRangeEdgeUnits:36,defenceRating:7,resistanceType:'physical',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:920,postAnimationRecoverySeconds:1.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'slow',statusEffect:'slow',supportOnly:false,stationary:false},
  {entry:36,packId:'iron-knight',name:'Iron Knight',rarity:'common',position:'melee',spawnCount:1,hpEach:2320,normalAttackSequenceDamage:35,movementUnitsPerSecond:95,attackRangeEdgeUnits:24,defenceRating:10,resistanceType:'physical',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:890,postAnimationRecoverySeconds:1.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:37,packId:'arcane-wizard',name:'Arcane Wizard',rarity:'epic',position:'ranged',spawnCount:3,hpEach:610,normalAttackSequenceDamage:37,movementUnitsPerSecond:86,attackRangeEdgeUnits:210,defenceRating:1,resistanceType:'magic',resistanceRating:8,attackDamageType:'magic',attackAnimationMs:960,postAnimationRecoverySeconds:1.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'keep-distance-retreat',specialRule:'stun',statusEffect:'stun',disableDurationSeconds:1.5,supportOnly:false,stationary:false},
  {entry:38,packId:'spore-mage',name:'Spore Mage',rarity:'common',position:'magic',spawnCount:2,hpEach:1340,normalAttackSequenceDamage:31,movementUnitsPerSecond:123,attackRangeEdgeUnits:152,defenceRating:3,resistanceType:'nature',resistanceRating:9,attackDamageType:'magic',attackAnimationMs:950,postAnimationRecoverySeconds:1.20,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'keep-distance-retreat',specialRule:'poison',statusEffect:'poison',statusDamagePerTick:5,statusTickIntervalSeconds:0.5,statusDurationSeconds:4,supportOnly:false,stationary:false},
  {entry:39,packId:'skeleton-warrior',name:'Skeleton Warrior',rarity:'common',position:'melee',spawnCount:2,hpEach:1340,normalAttackSequenceDamage:33,movementUnitsPerSecond:114,attackRangeEdgeUnits:52,defenceRating:4,resistanceType:'physical',resistanceRating:9,attackDamageType:'physical',attackAnimationMs:805,postAnimationRecoverySeconds:1.00,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:40,packId:'queen-bee',name:'Queen Bee',rarity:'rare',position:'magic',spawnCount:2,hpEach:1590,normalAttackSequenceDamage:42,movementUnitsPerSecond:123,attackRangeEdgeUnits:128,defenceRating:4,resistanceType:'magic',resistanceRating:9,attackDamageType:'magic',attackAnimationMs:965,postAnimationRecoverySeconds:1.65,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'keep-distance-retreat',specialRule:'poison',statusEffect:'poison',statusDamagePerTick:7,statusTickIntervalSeconds:0.5,statusDurationSeconds:3,supportOnly:false,stationary:false},
  {entry:41,packId:'goblin-chef',name:'Goblin Chef',rarity:'common',position:'melee',spawnCount:2,hpEach:2070,normalAttackSequenceDamage:40,movementUnitsPerSecond:133,attackRangeEdgeUnits:24,defenceRating:5,resistanceType:'physical',resistanceRating:9,attackDamageType:'physical',attackAnimationMs:895,postAnimationRecoverySeconds:1.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'burn',statusEffect:'burn',statusDamagePerTick:4,statusTickIntervalSeconds:0.5,statusDurationSeconds:2,supportOnly:false,stationary:false},
  {entry:42,packId:'clockwork-chicken',name:'Clockwork Chicken',rarity:'uncommon',position:'melee',spawnCount:2,hpEach:1100,normalAttackSequenceDamage:39,movementUnitsPerSecond:142,attackRangeEdgeUnits:52,defenceRating:5,resistanceType:'physical',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:845,postAnimationRecoverySeconds:0.55,hitCount:3,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:43,packId:'ember-drake',name:'Ember Drake',rarity:'epic',position:'magic',spawnCount:2,hpEach:2070,normalAttackSequenceDamage:47,movementUnitsPerSecond:123,attackRangeEdgeUnits:180,defenceRating:5,resistanceType:'fire',resistanceRating:10,attackDamageType:'magic',attackAnimationMs:965,postAnimationRecoverySeconds:2.15,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'keep-distance-retreat',specialRule:'burn',statusEffect:'burn',statusDamagePerTick:7,statusTickIntervalSeconds:0.5,statusDurationSeconds:4,supportOnly:false,stationary:false},
  {entry:44,packId:'reaper-ghost',name:'Reaper Ghost',rarity:'epic',position:'melee',spawnCount:2,hpEach:2070,normalAttackSequenceDamage:49,movementUnitsPerSecond:142,attackRangeEdgeUnits:36,defenceRating:5,resistanceType:'magic',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:765,postAnimationRecoverySeconds:1.00,hitCount:2,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'fear-stun',statusEffect:'fear-stun',disableDurationSeconds:2.5,supportOnly:false,stationary:false},
  {entry:46,packId:'three-headed-hydra',name:'Three-Headed Hydra',rarity:'legendary',position:'ranged',spawnCount:1,hpEach:2560,normalAttackSequenceDamage:49,movementUnitsPerSecond:58,attackRangeEdgeUnits:128,defenceRating:8,resistanceType:'poison',resistanceRating:9,attackDamageType:'magic',attackAnimationMs:1005,postAnimationRecoverySeconds:2.40,hitCount:3,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'keep-distance-retreat',specialRule:'burn',statusEffect:'burn',statusDamagePerTick:6,statusTickIntervalSeconds:0.5,statusDurationSeconds:4,supportOnly:false,stationary:false},
  {entry:47,packId:'chaos-jester',name:'Chaos Jester',rarity:'rare',position:'magic',spawnCount:2,hpEach:1590,normalAttackSequenceDamage:42,movementUnitsPerSecond:142,attackRangeEdgeUnits:128,defenceRating:3,resistanceType:'magic',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:875,postAnimationRecoverySeconds:1.00,hitCount:3,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'keep-distance-retreat',specialRule:'slow',statusEffect:'slow',slowPercent:15,statusDurationSeconds:2,supportOnly:false,stationary:false},
  {entry:48,packId:'mushroom-knight',name:'Mushroom Knight',rarity:'common',position:'melee',spawnCount:1,hpEach:2320,normalAttackSequenceDamage:42,movementUnitsPerSecond:86,attackRangeEdgeUnits:24,defenceRating:10,resistanceType:'physical',resistanceRating:7,attackDamageType:'physical',attackAnimationMs:865,postAnimationRecoverySeconds:1.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'poison',statusEffect:'poison',statusDamagePerTick:4,statusTickIntervalSeconds:0.5,statusDurationSeconds:3,supportOnly:false,stationary:false},
  {entry:49,packId:'mystic-moth',name:'Mystic Moth',rarity:'rare',position:'ranged',spawnCount:3,hpEach:1100,normalAttackSequenceDamage:44,movementUnitsPerSecond:114,attackRangeEdgeUnits:180,defenceRating:1,resistanceType:'magic',resistanceRating:7,attackDamageType:'magic',attackAnimationMs:1000,postAnimationRecoverySeconds:1.65,hitCount:3,attackSequenceDamageApproved:false,hitDamageSplitProvisional:true,movementBehaviour:'keep-distance-retreat',specialRule:'slow',statusEffect:'slow',slowPercent:25,statusDurationSeconds:4,supportOnly:false,stationary:false},
  {entry:50,packId:'pumpkin-executioner',name:'Pumpkin Executioner',rarity:'legendary',position:'melee',spawnCount:1,hpEach:2560,normalAttackSequenceDamage:53,movementUnitsPerSecond:77,attackRangeEdgeUnits:36,defenceRating:9,resistanceType:'fire',resistanceRating:8,attackDamageType:'physical',attackAnimationMs:1090,postAnimationRecoverySeconds:2.40,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:51,packId:'boxer-slime',name:'Boxer Slime',rarity:'uncommon',position:'melee',spawnCount:2,hpEach:1830,normalAttackSequenceDamage:40,movementUnitsPerSecond:142,attackRangeEdgeUnits:36,defenceRating:5,resistanceType:'physical',resistanceRating:5,attackDamageType:'physical',attackAnimationMs:860,postAnimationRecoverySeconds:0.55,hitCount:3,attackSequenceDamageApproved:true,hitDamageSplitProvisional:true,movementBehaviour:'standard',specialRule:'knockback',statusEffect:'knockback',knockbackDistanceUnits:25,knockbackInterruptSeconds:1.0,supportOnly:false,stationary:false},
  {entry:52,packId:'ronin-snail',name:'Ronin Snail',rarity:'epic',position:'melee',spawnCount:2,hpEach:1830,normalAttackSequenceDamage:48,movementUnitsPerSecond:77,attackRangeEdgeUnits:36,defenceRating:8,resistanceType:'physical',resistanceRating:9,attackDamageType:'physical',attackAnimationMs:735,postAnimationRecoverySeconds:1.00,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'standard',specialRule:'none',statusEffect:'none',supportOnly:false,stationary:false},
  {entry:54,packId:'king-toad',name:'King Toad',rarity:'epic',position:'magic',spawnCount:2,hpEach:2320,normalAttackSequenceDamage:52,movementUnitsPerSecond:105,attackRangeEdgeUnits:128,defenceRating:4,resistanceType:'lightning',resistanceRating:9,attackDamageType:'magic',attackAnimationMs:1095,postAnimationRecoverySeconds:1.65,hitCount:1,attackSequenceDamageApproved:false,hitDamageSplitProvisional:false,movementBehaviour:'keep-distance-retreat',specialRule:'stun',statusEffect:'stun',disableDurationSeconds:2,supportOnly:false,stationary:false}
];

const specs: StandardUnitSpec[] = rows.map(row => ({
  ...row,
  gameId: row.packId ? `pack_${row.packId}` : 'moss_golem',
  provisionalBaseCombatValues: true
}));

export const STANDARD_UNIT_SPECS: readonly StandardUnitSpec[] = specs;
const byGameId = new Map(specs.map(spec => [spec.gameId, spec]));
const byPackId = new Map(specs.filter(spec => spec.packId).map(spec => [spec.packId!, spec]));

export function getStandardUnitSpec(characterId: string): StandardUnitSpec | undefined {
  return byGameId.get(characterId) ??
    (characterId.startsWith('pack_')
      ? byPackId.get(characterId.slice(5))
      : byPackId.get(characterId));
}

export function isApprovedStandardUnitId(characterId: string): boolean {
  return byGameId.has(characterId);
}

export function getStandardUnitIds(): string[] {
  return specs.map(spec => spec.gameId);
}
