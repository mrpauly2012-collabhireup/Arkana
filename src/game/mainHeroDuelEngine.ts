import { MainHeroDefinition } from './mainHeroes';

export interface MainHeroDuelState {
  playerHp: number;
  opponentHp: number;
  elapsedMs: number;
  events: string[];
  winner: 'player' | 'opponent' | null;
  playerAttackMs: number;
  opponentAttackMs: number;
  playerAbilityMs: number;
  opponentAbilityMs: number;
  playerMinions: number;
  opponentMinions: number;
  playerMinionAttackMs: number;
  opponentMinionAttackMs: number;
  playerTrappedMs: number;
  opponentTrappedMs: number;
  playerOilMs: number;
  opponentOilMs: number;
  playerStickyMs: number;
  opponentStickyMs: number;
  playerPins: number;
  opponentPins: number;
  playerPossessed: boolean;
  opponentPossessed: boolean;
}

const STEP_MS = 600;
const MAX_EVENTS = 10;

export function createMainHeroDuel(player: MainHeroDefinition, opponent: MainHeroDefinition): MainHeroDuelState {
  return {
    playerHp: player.testStats.health,
    opponentHp: opponent.testStats.health,
    elapsedMs: 0,
    events: ['The experimental 1 vs 1 begins.'],
    winner: null,
    playerAttackMs: 1200,
    opponentAttackMs: 1200,
    playerAbilityMs: 1800,
    opponentAbilityMs: 1800,
    playerMinions: 0,
    opponentMinions: 0,
    playerMinionAttackMs: 1200,
    opponentMinionAttackMs: 1200,
    playerTrappedMs: 0,
    opponentTrappedMs: 0,
    playerOilMs: 0,
    opponentOilMs: 0,
    playerStickyMs: 0,
    opponentStickyMs: 0,
    playerPins: 0,
    opponentPins: 0,
    playerPossessed: false,
    opponentPossessed: false,
  };
}

export function advanceMainHeroDuel(
  state: MainHeroDuelState,
  player: MainHeroDefinition,
  opponent: MainHeroDefinition,
): MainHeroDuelState {
  if (state.winner) return state;
  const next = { ...state, events: [...state.events] };
  const addEvent = (message: string) => next.events.push(message);
  const dt = STEP_MS;
  next.elapsedMs += dt;
  next.playerAttackMs -= dt;
  next.opponentAttackMs -= dt;
  next.playerAbilityMs -= dt;
  next.opponentAbilityMs -= dt;
  next.playerMinionAttackMs -= dt;
  next.opponentMinionAttackMs -= dt;
  next.playerTrappedMs = Math.max(0, next.playerTrappedMs - dt);
  next.opponentTrappedMs = Math.max(0, next.opponentTrappedMs - dt);
  next.playerOilMs = Math.max(0, next.playerOilMs - dt);
  next.opponentOilMs = Math.max(0, next.opponentOilMs - dt);
  next.playerStickyMs = Math.max(0, next.playerStickyMs - dt);
  next.opponentStickyMs = Math.max(0, next.opponentStickyMs - dt);

  const useAbility = (hero: MainHeroDefinition, side: 'player' | 'opponent') => {
    const isPlayer = side === 'player';
    const damageTarget = (amount: number) => {
      if (isPlayer) next.opponentHp = Math.max(0, next.opponentHp - amount);
      else next.playerHp = Math.max(0, next.playerHp - amount);
    };
    const targetName = isPlayer ? opponent.name : player.name;
    const setTargetTimer = (key: 'TrappedMs' | 'OilMs' | 'StickyMs', value: number) => {
      const field = (isPlayer ? 'opponent' : 'player') + key as keyof MainHeroDuelState;
      (next as unknown as Record<string, number>)[field] = value;
    };
    const setMinions = (amount: number) => {
      if (isPlayer) next.playerMinions += amount;
      else next.opponentMinions += amount;
    };
    switch (hero.id) {
      case 'main_hero_blue_genie':
        setTargetTimer('TrappedMs', 2400);
        damageTarget(35);
        addEvent(`${hero.name}'s lamp captures ${targetName}; the target is trapped and cannot attack for 2.4 seconds.`);
        return 8000;
      case 'main_hero_crazy_scientist':
        setTargetTimer('OilMs', 3600);
        damageTarget(30);
        addEvent(`${hero.name}'s machine malfunctions, bouncing a spell and spilling oil. ${targetName} slips!`);
        return 6500;
      case 'main_hero_bickering_chefs':
        setTargetTimer('StickyMs', 1800);
        damageTarget(105);
        addEvent('The chefs launch a hot-food and sticky-dessert combo!');
        return 5200;
      case 'main_hero_monster_centaur':
        damageTarget(145);
        addEvent('The Monster Centaur charges in with a heavy weapon strike!');
        return 5000;
      case 'main_hero_voodoo_doll':
        if (isPlayer) next.opponentPins = Math.min(3, next.opponentPins + 1);
        else next.playerPins = Math.min(3, next.playerPins + 1);
        damageTarget(25);
        addEvent(`${hero.name} throws a pin. ${targetName} now has ${isPlayer ? next.opponentPins : next.playerPins} pin(s) stuck in them.`);
        return 4500;
      case 'main_hero_witch_doctor':
        if (isPlayer) {
          next.opponentPossessed = true;
          next.playerHp = 0;
          next.winner = 'player';
        } else {
          next.playerPossessed = true;
          next.opponentHp = 0;
          next.winner = 'opponent';
        }
        addEvent(`${hero.name} sacrifices itself and possesses ${targetName}. The possessed Main Hero changes sides and fights for the Witch Doctor's team.`);
        return 999999;
      case 'main_hero_crazy_cat_lady':
        setMinions(1);
        addEvent('The Crazy Cat Lady throws a cat! It lands and joins the fight.');
        return 6200;
      case 'main_hero_termite_nest':
        setMinions(6);
        addEvent('The Walking Termite Nest releases an enormous swarm of six weak termites!');
        return 9000;
      default:
        return 999999;
    }
  };

  if (next.playerAbilityMs <= 0) next.playerAbilityMs = useAbility(player, 'player');
  if (!next.winner && next.opponentAbilityMs <= 0) next.opponentAbilityMs = useAbility(opponent, 'opponent');

  const attack = (side: 'player' | 'opponent') => {
    const isPlayer = side === 'player';
    const hero = isPlayer ? player : opponent;
    const targetHero = isPlayer ? opponent : player;
    const targetTrapped = isPlayer ? next.opponentTrappedMs : next.playerTrappedMs;
    const targetSticky = isPlayer ? next.opponentStickyMs : next.playerStickyMs;
    const ownOil = isPlayer ? next.playerOilMs : next.opponentOilMs;
    const ownTrapped = isPlayer ? next.playerTrappedMs : next.opponentTrappedMs;
    const attackField = isPlayer ? 'playerAttackMs' : 'opponentAttackMs';
    const interval = hero.testStats.attackIntervalMs + (targetSticky > 0 ? 600 : 0);
    if (ownTrapped > 0) {
      (next as unknown as Record<string, number>)[attackField] = Math.max(300, interval / 2);
      return;
    }
    if (ownOil > 0) {
      addEvent(`${hero.name} slips on the oil and misses an attack!`);
      (next as unknown as Record<string, number>)[attackField] = interval;
      if (isPlayer) next.playerOilMs = 0;
      else next.opponentOilMs = 0;
      return;
    }
    if (targetTrapped > 0) {
      (next as unknown as Record<string, number>)[attackField] = interval;
      return;
    }
    const damage = hero.testStats.damage;
    if (isPlayer) next.opponentHp = Math.max(0, next.opponentHp - damage);
    else next.playerHp = Math.max(0, next.playerHp - damage);
    addEvent(`${hero.name} hits for ${damage} damage.`);
    const pins = isPlayer ? next.playerPins : next.opponentPins;
    if (targetHero.id === 'main_hero_voodoo_doll' && pins > 0) {
      const reflected = pins * 12;
      if (isPlayer) next.playerHp = Math.max(0, next.playerHp - reflected);
      else next.opponentHp = Math.max(0, next.opponentHp - reflected);
      addEvent(`Voodoo pain link reflects ${reflected} damage to ${hero.name}.`);
    }
    (next as unknown as Record<string, number>)[attackField] = interval;
  };

  if (!next.winner && next.playerAttackMs <= 0) attack('player');
  if (!next.winner && next.opponentAttackMs <= 0) attack('opponent');

  const minionDamage = (side: 'player' | 'opponent') => {
    const isPlayer = side === 'player';
    const count = isPlayer ? next.playerMinions : next.opponentMinions;
    const timerField = isPlayer ? 'playerMinionAttackMs' : 'opponentMinionAttackMs';
    if (count <= 0 || (next as unknown as Record<string, number>)[timerField] > 0) return;
    const isTermiteSwarm = isPlayer ? player.id === 'main_hero_termite_nest' : opponent.id === 'main_hero_termite_nest';
    const damage = count * (isTermiteSwarm ? 4 : 10);
    if (isPlayer) next.opponentHp = Math.max(0, next.opponentHp - damage);
    else next.playerHp = Math.max(0, next.playerHp - damage);
    addEvent(`${count} allied ${isPlayer ? 'cat(s)' : 'cat(s)'} deal ${damage} combined damage.`);
    (next as unknown as Record<string, number>)[timerField] = 1200;
  };
  if (!next.winner) minionDamage('player');
  if (!next.winner) minionDamage('opponent');

  if (!next.winner && next.opponentHp <= 0) next.winner = 'player';
  if (!next.winner && next.playerHp <= 0) next.winner = 'opponent';
  next.events = next.events.slice(-MAX_EVENTS);
  return next;
}
