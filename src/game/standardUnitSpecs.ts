import type { UnitRarity } from './types';

/**
 * Authority: ARKANA Standard Unit Character Bible v1.4 (19 Dec 2026).
 * Ratings are comparative specification data, not engine units.
 * proposedLevel1Hp is explicitly provisional and MUST NOT be used as an approved HP value.
 */
export type StandardUnitPosition = 'melee' | 'assassin' | 'ranged' | 'magic' | 'support' | 'tank';
export type StandardUnitDamageType = 'physical' | 'magic' | 'fire' | 'lightning' | 'ice' | 'water' | 'nature' | 'poison' | 'none';
export type StandardUnitSpecialRule =
  | 'assassin'
  | 'skeleton-bard-support'
  | 'cactus-bard-support'
  | 'fire-trail'
  | 'jellyfish-sting'
  | 'stationary-artillery'
  | 'multi-target-sweep'
  | 'canonical-moss-golem';

export interface StandardUnitSpec {
  entry: number;
  packId: string | null;
  gameId: string;
  name: string;
  rarity: UnitRarity;
  position: StandardUnitPosition;
  hpRating: number | null;
  proposedLevel1Hp: number | null;
  movementRating: number | null;
  strengthRating: number | null;
  defenceRating: number | null;
  attackDamageRating: number | null;
  attackRangeRating: number | null;
  attackSpeedRating: number | null;
  attackDamageType: StandardUnitDamageType;
  resistanceType: StandardUnitDamageType | null;
  resistanceRating: number | null;
  postAttackRecoveryOverrideSeconds?: number;
  specialRule?: StandardUnitSpecialRule;
  isStationary?: boolean;
}

type SpecRow = [
  packId: string | null, entry: number, name: string, rarity: UnitRarity, position: StandardUnitPosition,
  hpRating: number | null, proposedLevel1Hp: number | null, movementRating: number | null,
  strengthRating: number | null, defenceRating: number | null, attackDamageRating: number | null,
  attackRangeRating: number | null, attackSpeedRating: number | null,
  attackDamageType: StandardUnitDamageType, resistanceType: StandardUnitDamageType | null,
  resistanceRating: number | null, specialRule?: StandardUnitSpecialRule,
  postAttackRecoveryOverrideSeconds?: number, isStationary?: boolean
];

const rows: SpecRow[] = [
  ['mimic-chest',1,'Mimic Chest','common','melee',5,1340,4,5,6,6,2,7,'physical','physical',4],
  ['samurai-snail',2,'Samurai Snail','common','melee',4,1100,1,8,7,8,2,2,'physical','physical',7],
  ['skeleton-bard',3,'Skeleton Bard','uncommon','support',3,860,6,1,3,null,6,null,'none','magic',8,'skeleton-bard-support'],
  ['cactus-bard',4,'Cactus Bard','common','support',3,860,6,1,null,null,null,null,'none',null,null,'cactus-bard-support'],
  ['flame-sprite',5,'Flame Sprite','uncommon','melee',5,1340,10,9,1,10,1,9,'fire','fire',7,'fire-trail'],
  ['owl-alchemist',6,'Owl Alchemist','common','ranged',2,610,5,1,1,8,7,5,'magic','magic',8],
  ['lantern-ghost',7,'Lantern Ghost','common','ranged',2,610,6,4,2,9,9,4,'magic','magic',7],
  ['crystal-golem',8,'Crystal Golem','rare','melee',10,2560,1,10,10,10,1,2,'physical','physical',7],
  ['bee-lancer',9,'Bee Lancer','uncommon','melee',6,1590,10,9,1,7,2,10,'physical','physical',9],
  ['pirate-octopus',10,'Pirate Octopus','uncommon','ranged',6,1590,5,9,6,10,9,4,'physical','physical',5],
  ['teapot-wizard',11,'Teapot Wizard','common','ranged',1,370,6,8,1,7,8,4,'magic','magic',9],
  ['cactus-sheriff',12,'Cactus Sheriff','common','ranged',5,1340,8,4,4,8,8,7,'physical','physical',6],
  ['fox-rogue',13,'Fox Rogue','uncommon','assassin',4,1100,10,9,1,10,3,10,'physical','physical',6,'assassin'],
  ['wisp-lantern-ghost',14,'Wisp Lantern Ghost','common','ranged',2,610,5,5,3,9,8,6,'magic','magic',8],
  ['moss-troll',15,'Moss Troll','rare','melee',10,2560,1,10,8,10,1,3,'physical','physical',8],
  ['badger-paladin',16,'Badger Paladin','uncommon','melee',7,1830,5,10,9,10,3,2,'magic','magic',7],
  ['jellyfish-cleric',17,'Jellyfish Cleric','uncommon','melee',3,860,5,6,1,7,1,null,'magic','magic',7,'jellyfish-sting',7],
  ['luminescent-jellyfish',18,'Luminescent Jellyfish','uncommon','ranged',5,1340,7,8,3,7,9,7,'lightning','lightning',7],
  ['rat-ninja',19,'Rat Ninja','epic','assassin',5,1340,10,7,2,10,3,10,'physical','physical',4,'assassin'],
  ['carrot-archer',20,'Carrot Archer','common','ranged',4,1100,6,4,2,9,9,9,'physical','physical',6],
  ['beetle-knight',21,'Beetle Knight','common','melee',9,2320,5,9,10,9,1,6,'physical','physical',7],
  ['yeti-baker',22,'Yeti Baker','common','melee',10,2560,2,7,8,8,2,1,'ice','ice',7],
  ['ember-imp',23,'Ember Imp','common','magic',1,370,9,9,2,10,7,5,'fire','fire',7],
  ['hedgehog-cannoneer',24,'Hedgehog Cannoneer','rare','ranged',4,1100,1,10,2,10,10,2,'physical','physical',6,'stationary-artillery',undefined,true],
  ['cloud-whale',25,'Cloud Whale','uncommon','magic',7,1830,6,7,6,9,8,4,'water','water',7],
  ['raccoon-thief',26,'Raccoon Thief','uncommon','assassin',5,1340,10,6,3,9,7,9,'physical','physical',5,'assassin'],
  ['sunflower-druid',27,'Sunflower Druid','common','magic',6,1590,6,7,6,9,9,4,'nature','nature',8],
  ['stone-gargoyle',28,'Stone Gargoyle','rare','melee',7,1830,9,10,9,10,2,4,'physical','physical',8],
  ['goblin-archer',29,'Goblin Archer','common','ranged',4,1100,7,4,1,7,9,10,'physical','physical',5],
  ['dwarf-barbarian',30,'Dwarf Barbarian','rare','melee',8,2070,6,10,9,10,3,3,'physical','physical',7,'multi-target-sweep'],
  ['shadow-cat',31,'Shadow Cat','rare','assassin',4,1100,10,9,3,10,2,10,'physical','physical',5,'assassin'],
  ['ruby-whelp',32,'Ruby Whelp','common','magic',6,1590,8,8,2,10,9,3,'fire','fire',7],
  [null,33,'Moss Golem','common','tank',null,null,null,null,null,null,null,null,'physical',null,null,'canonical-moss-golem'],
  ['devil-imp',34,'Devil Imp','common','melee',6,1590,10,7,4,9,2,9,'fire','fire',8],
  ['slime-knight',35,'Slime Knight','common','melee',9,2320,4,8,7,7,2,5,'physical','physical',8],
  ['iron-knight',36,'Iron Knight','common','melee',9,2320,5,8,10,9,1,5,'physical','physical',8],
  ['arcane-wizard',37,'Arcane Wizard','epic','ranged',2,610,4,10,1,10,10,5,'magic','magic',8],
  ['spore-mage',38,'Spore Mage','common','magic',5,1340,8,4,3,9,8,6,'nature','nature',9],
  ['skeleton-warrior',39,'Skeleton Warrior','common','melee',5,1340,7,7,4,8,3,7,'physical','physical',9],
  ['queen-bee',40,'Queen Bee','rare','magic',6,1590,8,10,4,10,7,4,'magic','magic',9],
  ['goblin-chef',41,'Goblin Chef','common','melee',8,2070,9,10,5,10,1,5,'physical','physical',9],
  ['clockwork-chicken',42,'Clockwork Chicken','uncommon','melee',4,1100,10,7,5,10,3,10,'physical','physical',8],
  ['ember-drake',43,'Ember Drake','epic','magic',8,2070,8,10,5,10,9,2,'fire','fire',10],
  ['reaper-ghost',44,'Reaper Ghost','epic','melee',8,2070,10,10,5,10,2,7,'physical','magic',8],
  ['three-headed-hydra',46,'Three-Headed Hydra','legendary','ranged',10,2560,1,10,8,10,7,1,'poison','poison',9],
  ['chaos-jester',47,'Chaos Jester','rare','magic',6,1590,10,9,3,10,7,7,'magic','magic',7],
  ['mushroom-knight',48,'Mushroom Knight','common','melee',9,2320,4,7,10,8,1,5,'physical','physical',7],
  ['mystic-moth',49,'Mystic Moth','rare','ranged',4,1100,7,8,1,10,9,4,'magic','magic',7],
  ['pumpkin-executioner',50,'Pumpkin Executioner','legendary','melee',10,2560,3,10,9,10,2,1,'fire','fire',8],
  ['boxer-slime',51,'Boxer Slime','uncommon','melee',7,1830,10,9,5,10,2,10,'physical','physical',5],
  ['ronin-snail',52,'Ronin Snail','epic','melee',7,1830,3,10,8,10,2,7,'physical','physical',9],
  ['king-toad',54,'King Toad','epic','magic',9,2320,6,10,4,10,7,4,'lightning','lightning',9],
];

const specs: StandardUnitSpec[] = rows.map((r) => ({
  packId: r[0], entry: r[1], name: r[2], rarity: r[3], position: r[4],
  hpRating: r[5], proposedLevel1Hp: r[6], movementRating: r[7], strengthRating: r[8],
  defenceRating: r[9], attackDamageRating: r[10], attackRangeRating: r[11],
  attackSpeedRating: r[12], attackDamageType: r[13], resistanceType: r[14],
  resistanceRating: r[15], specialRule: r[16],
  postAttackRecoveryOverrideSeconds: r[17], isStationary: r[18],
  gameId: r[0] ? `pack_${r[0]}` : 'moss_golem',
}));

export const STANDARD_UNIT_SPECS: readonly StandardUnitSpec[] = specs;
const byGameId = new Map(specs.map((spec) => [spec.gameId, spec]));
const byPackId = new Map(specs.filter((spec) => spec.packId).map((spec) => [spec.packId!, spec]));

export function getStandardUnitSpec(characterId: string): StandardUnitSpec | undefined {
  return byGameId.get(characterId) ?? (characterId.startsWith('pack_') ? byPackId.get(characterId.slice(5)) : byPackId.get(characterId));
}

export function isApprovedStandardUnitId(characterId: string): boolean {
  return byGameId.has(characterId);
}
