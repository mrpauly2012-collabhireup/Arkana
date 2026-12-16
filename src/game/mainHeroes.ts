export type MainHeroCategory = 'Tank' | 'Melee' | 'Mage' | 'Troop Support' | 'Ranged';

export interface MainHeroDefinition {
  id: string;
  name: string;
  category: MainHeroCategory;
  concept: string;
  appearance: string[];
  abilityName: string;
  abilityDescription: string;
  designStatus: 'concept' | 'partially-defined';
  /** Temporary sandbox values only; final balance values are not approved. */
  testStats: { health: number; damage: number; attackIntervalMs: number };
}

const SANDBOX_STATS = { health: 1000, damage: 100, attackIntervalMs: 1200 };

export const MAIN_HEROES: MainHeroDefinition[] = [
  {
    id: 'main_hero_mammoth', name: 'Giant Mammoth', category: 'Tank',
    concept: 'Enormous, smooth-bodied, whimsical mammoth. Its remaining unique trait and combat ability are still undecided.',
    appearance: ['Smooth appearance', 'Enormous scale', 'Whimsical personality'],
    abilityName: 'Ability to be designed', abilityDescription: 'Not yet specified.',
    designStatus: 'partially-defined', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_ogre', name: 'Green Ogre Destroyer', category: 'Tank',
    concept: 'Enormous green ogre with two eyes and a whimsical personality. Its remaining unique trait and combat ability are still undecided.',
    appearance: ['Green', 'Enormous scale', 'Two eyes', 'Whimsical personality'],
    abilityName: 'Ability to be designed', abilityDescription: 'Not yet specified.',
    designStatus: 'partially-defined', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_bickering_chefs', name: 'The Bickering Chefs', category: 'Melee',
    concept: 'One shared body with two heads and two arms. The traditional chef controls one arm and uses a ladle; the dessert chef controls the other and uses a fork. They bicker and use magical food attacks.',
    appearance: ['Two heads, one shared body', 'One arm controlled by each head', 'Chef with ladle', 'Dessert chef with fork'],
    abilityName: 'Kitchen Chaos', abilityDescription: 'Food magic including soup splashes, thrown cakes and sticky hazards. Exact combat values are not set.',
    designStatus: 'concept', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_monster_centaur', name: 'Monster Centaur', category: 'Melee',
    concept: 'A non-gendered monster centaur with an unusual lower body, monster upper body, a weapon and a wild, unpredictable personality. Exact anatomy and weapon remain undecided.',
    appearance: ['Unusual non-horse lower body', 'Monster upper body', 'Neither male nor female', 'Wild and unpredictable'],
    abilityName: 'Weapon attack', abilityDescription: 'Weapon-based melee combat; exact weapon and special ability remain undecided.',
    designStatus: 'partially-defined', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_blue_genie', name: 'Blue Genie', category: 'Mage',
    concept: 'Large male blue Genie with an oversized ornate magical lamp. The lamp flies around collecting enemies.',
    appearance: ['Male', 'Blue', 'Large build', 'Oversized ornate magical lamp'],
    abilityName: 'Lamp Prison', abilityDescription: 'The lamp flies around collecting up to 5 enemy units. Trapped enemies cannot move or attack and take damage while imprisoned, then are released.',
    designStatus: 'concept', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_crazy_scientist', name: 'Crazy Scientist', category: 'Mage',
    concept: 'A crazy old scientist who pushes a broken magical machine. Uses bouncy spells.',
    appearance: ['Crazy old scientist', 'Pushes a broken machine'],
    abilityName: 'Bouncy Spells & Oil Spill', abilityDescription: 'Bouncing spells ricochet. The machine can malfunction, spilling oil that remains temporarily and makes enemies slip.',
    designStatus: 'concept', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_voodoo_doll', name: 'Voodoo Doll', category: 'Troop Support',
    concept: 'Cute, lovable living voodoo doll that removes pins from its own body and throws them at enemies.',
    appearance: ['Cute appearance', 'Living stitched doll', 'Pins embedded in its body'],
    abilityName: 'Pain Link', abilityDescription: 'Throws pins at up to 3 enemies. Pins remain stuck in those enemies. When the doll is attacked, pinned enemies also feel the pain. Removing pins does not damage the doll.',
    designStatus: 'concept', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_witch_doctor', name: 'Witch Doctor', category: 'Troop Support',
    concept: 'Whimsical witch doctor who sacrifices its own life to possess enemy units.',
    appearance: ['Witch doctor', 'No animal companion'],
    abilityName: 'Enemy Possession', abilityDescription: 'Sacrifices its own life to take control of up to 4 enemy units. They switch sides and fight for our team until defeated.',
    designStatus: 'concept', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_crazy_cat_lady', name: 'Crazy Cat Lady', category: 'Ranged',
    concept: 'Whimsical eccentric cat lady who throws individual cats at enemy units.',
    appearance: ['Crazy cat lady', 'Throws individual cats'],
    abilityName: 'Cat Deployment', abilityDescription: 'Each thrown cat stays on the battlefield and fights for our team, like the existing ant behaviour.',
    designStatus: 'concept', testStats: SANDBOX_STATS,
  },
  {
    id: 'main_hero_termite_nest', name: 'Walking Termite Nest', category: 'Ranged',
    concept: 'A giant termite nest with a face and legs that walks around the battlefield.',
    appearance: ['Giant termite nest', 'Face and legs'],
    abilityName: 'Termite Swarm', abilityDescription: 'Periodically releases enormous swarms less often. Termites fight for our team, remain until defeated and are individually weak.',
    designStatus: 'concept', testStats: SANDBOX_STATS,
  },
];

export const MAIN_HERO_CATEGORIES: MainHeroCategory[] = [
  'Tank', 'Melee', 'Mage', 'Troop Support', 'Ranged',
];
