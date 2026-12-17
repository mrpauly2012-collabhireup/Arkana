import type { AnimationState } from './types';
import { ROSEBUD_CHARACTER_DEFINITIONS } from './rosebud54Roster';

/** Verified mapping from ARKANA's existing 54 roster IDs to the four exported sprite sheets. */
export interface ArkanaAnimationSet {
  folder: string;
  facing: 1 | -1;
  /** idle, run, attack, death durations in milliseconds, read from the exported JSON. */
  durationMs: readonly [number, number, number, number];
}

export const ARKANA_CHARACTER_ANIMATIONS: Record<string, ArkanaAnimationSet> = {
  aegis_anvil: { folder: 'badger-paladin', facing: 1, durationMs: [1826,471,1050,1141] },
  amber_iai: { folder: 'ronin-snail', facing: 1, durationMs: [1816,421,735,1101] },
  astral_sage: { folder: 'arcane-wizard', facing: 1, durationMs: [2001,418,960,1186] },
  azure_geode: { folder: 'frost-golem', facing: 1, durationMs: [2333,784,1220,1189] },
  azure_ramguard: { folder: 'beetle-knight', facing: 1, durationMs: [1819,465,915,1133] },
  bog_crown: { folder: 'king-toad', facing: 1, durationMs: [1882,596,1095,946] },
  bonechop: { folder: 'skeleton-warrior', facing: 1, durationMs: [1239,343,805,951] },
  bramble_deadeye: { folder: 'goblin-archer', facing: 1, durationMs: [1300,304,825,1076] },
  bubblebrine: { folder: 'slime-knight', facing: 1, durationMs: [1571,489,920,994] },
  cactus_calamity: { folder: 'cactus-sheriff', facing: 1, durationMs: [1595,388,855,1101] },
  capguard_knight: { folder: 'mushroom-knight', facing: 1, durationMs: [1803,393,865,1155] },
  cinderkip: { folder: 'ember-imp', facing: 1, durationMs: [2097,321,880,1084] },
  cinderwing: { folder: 'ruby-whelp', facing: 1, durationMs: [1470,409,1025,1233] },
  cogshot_hedgeguard: { folder: 'hedgehog-cannoneer', facing: 1, durationMs: [1864,433,1030,1042] },
  coral_oracle: { folder: 'jellyfish-cleric', facing: 1, durationMs: [2092,505,975,1026] },
  deepglow_drifter: { folder: 'luminescent-jellyfish', facing: 1, durationMs: [2182,473,890,1156] },
  dirgebone_minstrel: { folder: 'skeleton-bard', facing: 1, durationMs: [1322,370,970,1073] },
  dreadtentacle_corsair: { folder: 'pirate-octopus', facing: 1, durationMs: [1640,419,910,981] },
  flickerflint: { folder: 'flame-sprite', facing: 1, durationMs: [1463,332,740,1163] },
  forkflame: { folder: 'devil-imp', facing: 1, durationMs: [1450,306,775,1015] },
  foxglint: { folder: 'fox-rogue', facing: 1, durationMs: [1441,315,690,988] },
  frostpan_chef: { folder: 'yeti-baker', facing: 1, durationMs: [2314,554,1085,1272] },
  gelgrit: { folder: 'boxer-slime', facing: 1, durationMs: [1478,347,860,925] },
  gloamclaw: { folder: 'shadow-cat', facing: 1, durationMs: [1412,303,655,996] },
  gloamstone_gargoyle: { folder: 'stone-gargoyle', facing: 1, durationMs: [1777,447,925,1193] },
  grudgecleaver: { folder: 'dwarf-barbarian', facing: 1, durationMs: [2086,449,1010,1058] },
  gutterstar: { folder: 'rat-ninja', facing: 1, durationMs: [1306,297,760,966] },
  harvest_husk: { folder: 'pumpkin-executioner', facing: 1, durationMs: [2176,531,1090,1077] },
  hollow_reaper: { folder: 'reaper-ghost', facing: 1, durationMs: [1850,365,765,1216] },
  ironcrest_ronin: { folder: 'shogun-snail', facing: 1, durationMs: [1688,437,840,1053] },
  jinxle: { folder: 'chaos-jester', facing: 1, durationMs: [1822,336,875,945] },
  lanternwisp: { folder: 'lantern-ghost', facing: 1, durationMs: [1933,488,985,1137] },
  logmaw_brute: { folder: 'moss-troll', facing: 1, durationMs: [2310,628,1120,1200] },
  lunaloom: { folder: 'mystic-moth', facing: 1, durationMs: [1843,462,1000,1150] },
  moonmuffin_arcanist: { folder: 'teapot-wizard', facing: 1, durationMs: [1943,378,990,1046] },
  mossstring_bard: { folder: 'cactus-bard', facing: 1, durationMs: [1351,396,945,1046] },
  mosswall_colossus: { folder: 'moss-golem', facing: 1, durationMs: [2227,750,1150,1299] },
  needlecrest: { folder: 'bee-lancer', facing: 1, durationMs: [1725,325,790,1180] },
  nimbus_whale: { folder: 'cloud-whale', facing: -1, durationMs: [1961,592,1015,1018] },
  prismatic_bastion: { folder: 'crystal-golem', facing: 1, durationMs: [2150,709,1180,1163] },
  puffcap_sage: { folder: 'spore-mage', facing: 1, durationMs: [1975,392,950,1017] },
  queen_hexara: { folder: 'queen-bee', facing: 1, durationMs: [1776,391,965,1170] },
  rimebell: { folder: 'wisp-lantern-ghost', facing: 1, durationMs: [1888,491,935,1192] },
  satchel_slink: { folder: 'raccoon-thief', facing: 1, durationMs: [1527,333,895,986] },
  seedling_scout: { folder: 'carrot-archer', facing: 1, durationMs: [1342,336,870,956] },
  shellblade_ronin: { folder: 'samurai-snail', facing: 1, durationMs: [1765,457,810,1038] },
  skillet_snarl: { folder: 'goblin-chef', facing: 1, durationMs: [1242,341,895,1089] },
  solbloom_keeper: { folder: 'sunflower-druid', facing: 1, durationMs: [2014,376,995,1098] },
  starshield_squire: { folder: 'iron-knight', facing: 1, durationMs: [1854,461,890,1072] },
  sunspit_drake: { folder: 'ember-drake', facing: 1, durationMs: [1758,404,965,1242] },
  thricefang: { folder: 'three-headed-hydra', facing: 1, durationMs: [2211,538,1005,1150] },
  tickbeak: { folder: 'clockwork-chicken', facing: -1, durationMs: [1326,245,845,1023] },
  treasure_maw: { folder: 'mimic-chest', facing: 1, durationMs: [1638,449,930,1158] },
  vialwing: { folder: 'owl-alchemist', facing: 1, durationMs: [1895,380,1040,966] },
};

/** Fail fast if a future roster edit adds a character without its approved animation atlas. */
const missingRosterAnimations = ROSEBUD_CHARACTER_DEFINITIONS
  .filter((character) => !ARKANA_CHARACTER_ANIMATIONS[character.id])
  .map((character) => character.id);

if (Object.keys(ARKANA_CHARACTER_ANIMATIONS).length !== 54 || missingRosterAnimations.length > 0) {
  throw new Error(`ARKANA animation manifest must cover all 54 roster characters. Missing: ${missingRosterAnimations.join(', ') || 'none'}`);
}

const STATE_INDEX: Record<'idle' | 'walk' | 'attack' | 'ability' | 'death', number> = {
  idle: 0, walk: 1, attack: 2, ability: 2, death: 3,
};

export function getArkanaAnimationSet(characterId: string): ArkanaAnimationSet | null {
  return ARKANA_CHARACTER_ANIMATIONS[characterId] ?? null;
}

export function getArkanaAnimationDuration(characterId: string, state: AnimationState): number | null {
  const set = getArkanaAnimationSet(characterId);
  if (!set || !(state in STATE_INDEX)) return null;
  return set.durationMs[STATE_INDEX[state as keyof typeof STATE_INDEX]] / 1000;
}

export interface ArkanaAnimationFrame {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  facing: 1 | -1;
}

export function getArkanaAnimationFrame(
  characterId: string,
  state: AnimationState,
  elapsedSeconds: number,
  deathProgress?: number
): ArkanaAnimationFrame | null {
  const set = getArkanaAnimationSet(characterId);
  if (!set) return null;

  const animation = state === 'walk' ? 'run' : state === 'ability' ? 'attack' : state === 'hit' ? 'idle' : state;
  if (animation !== 'idle' && animation !== 'run' && animation !== 'attack' && animation !== 'death') return null;

  const stateIndex = animation === 'idle' ? 0 : animation === 'run' ? 1 : animation === 'attack' ? 2 : 3;
  const durationMs = set.durationMs[stateIndex];
  const frameCount = 12;
  const columns = 6;
  const frameDurationMs = durationMs / frameCount;
  const elapsedMs = animation === 'death' && deathProgress !== undefined
    ? Math.max(0, Math.min(1, deathProgress)) * durationMs
    : Math.max(0, elapsedSeconds * 1000);
  const frameIndex = animation === 'idle' || animation === 'run'
    ? Math.floor(elapsedMs / frameDurationMs) % frameCount
    : Math.min(frameCount - 1, Math.floor(elapsedMs / frameDurationMs));

  return {
    src: `/sprites/arkana-animations/characters/${set.folder}/atlas.webp`,
    x: (frameIndex % columns) * 256,
    y: stateIndex * 512 + Math.floor(frameIndex / columns) * 256,
    width: 256,
    height: 256,
    anchorX: 0.5,
    anchorY: 0.78,
    facing: set.facing,
  };
}
