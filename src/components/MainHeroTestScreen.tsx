import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Crown, Heart, Play, RotateCcw, Swords } from 'lucide-react';
import { MAIN_HEROES, MAIN_HERO_CATEGORIES, MainHeroDefinition } from '../game/mainHeroes';

interface MainHeroTestScreenProps {
  onBack: () => void;
}

interface DuelState {
  playerHp: number;
  opponentHp: number;
  elapsedMs: number;
  events: string[];
  winner: 'player' | 'opponent' | null;
}

const panelClass = 'rounded-2xl border-[3px] border-[#181026] bg-[#38266f] p-3 text-white shadow-[0_4px_0_#181026]';

export const MainHeroTestScreen: React.FC<MainHeroTestScreenProps> = ({ onBack }) => {
  const [playerHeroId, setPlayerHeroId] = useState(MAIN_HEROES[0].id);
  const [opponentHeroId, setOpponentHeroId] = useState(MAIN_HEROES[1].id);
  const [duel, setDuel] = useState<DuelState | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const playerHero = MAIN_HEROES.find((hero) => hero.id === playerHeroId) ?? MAIN_HEROES[0];
  const opponentHero = MAIN_HEROES.find((hero) => hero.id === opponentHeroId) ?? MAIN_HEROES[1];
  const visibleHeroes = useMemo(
    () => selectedCategory === 'All' ? MAIN_HEROES : MAIN_HEROES.filter((hero) => hero.category === selectedCategory),
    [selectedCategory],
  );

  useEffect(() => {
    if (!duel || duel.winner) return;
    const timer = window.setInterval(() => {
      setDuel((current) => {
        if (!current || current.winner) return current;
        const elapsedMs = current.elapsedMs + 600;
        if (elapsedMs % 1200 !== 0) return { ...current, elapsedMs };
        const playerDamage = playerHero.testStats.damage;
        const opponentDamage = opponentHero.testStats.damage;
        const nextPlayerHp = Math.max(0, current.playerHp - opponentDamage);
        const nextOpponentHp = Math.max(0, current.opponentHp - playerDamage);
        const events = [
          ...current.events,
          `${playerHero.name} deals ${playerDamage} damage.`,
          `${opponentHero.name} deals ${opponentDamage} damage.`,
        ].slice(-8);
        const winner = nextPlayerHp <= 0 && nextOpponentHp <= 0
          ? 'player'
          : nextOpponentHp <= 0 ? 'player'
          : nextPlayerHp <= 0 ? 'opponent'
          : null;
        return { playerHp: nextPlayerHp, opponentHp: nextOpponentHp, elapsedMs, events, winner };
      });
    }, 600);
    return () => window.clearInterval(timer);
  }, [duel?.winner, playerHero, opponentHero]);

  const startDuel = () => setDuel({
    playerHp: playerHero.testStats.health,
    opponentHp: opponentHero.testStats.health,
    elapsedMs: 0,
    events: ['The test duel begins!'],
    winner: null,
  });

  const heroCard = (hero: MainHeroDefinition) => {
    const selected = hero.id === playerHeroId || hero.id === opponentHeroId;
    return (
      <button key={hero.id} type="button" onClick={() => {
        setDuel(null);
        if (hero.id === playerHeroId) setPlayerHeroId(hero.id);
        else if (hero.id === opponentHeroId) setOpponentHeroId(hero.id);
        else if (selectedCategory === 'All' || hero.category === selectedCategory) setPlayerHeroId(hero.id);
      }} className={`rounded-xl border-2 p-3 text-left transition ${selected ? 'border-amber-300 bg-[#5b438f]' : 'border-white/20 bg-[#2b1c56] hover:bg-[#493277]'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-display font-black">{hero.name}</span>
          <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold">{hero.category}</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-violet-100">{hero.concept}</p>
        <p className="mt-2 text-xs font-bold text-amber-200">{hero.abilityName}</p>
      </button>
    );
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-gradient-to-b from-sky-500 via-sky-300 to-emerald-200 p-3 sm:p-5">
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="flex items-center justify-between gap-3">
          <button onClick={onBack} className="flex items-center gap-2 rounded-xl border-2 border-[#181026] bg-[#38266f] px-3 py-2 font-bold text-white shadow-[0_3px_0_#181026]"><ArrowLeft size={18}/> Back</button>
          <div className="text-right">
            <p className="text-xs font-black tracking-[0.18em] text-[#251754]">ARKANA · EXPERIMENTAL MODE</p>
            <h1 className="font-display text-2xl font-black text-[#251754] sm:text-3xl">MAIN HERO 1 VS 1</h1>
          </div>
        </header>

        <section className={panelClass}>
          <div className="mb-3 flex items-center gap-2"><Crown className="text-amber-300"/><h2 className="font-display text-lg font-black">Choose your fighters</h2></div>
          <div className="mb-3 flex flex-wrap gap-2">
            {['All', ...MAIN_HERO_CATEGORIES].map((category) => (
              <button key={category} onClick={() => setSelectedCategory(category)} className={`rounded-full border px-3 py-1 text-xs font-black ${selectedCategory === category ? 'border-amber-200 bg-amber-300 text-[#251754]' : 'border-white/25 bg-[#251754] text-white'}`}>{category}</button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">{visibleHeroes.map(heroCard)}</div>
          <p className="mt-3 text-xs text-violet-100">Select a hero card to assign it to Player 1. Use the opponent selector below for Player 2.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-bold">Player 1
              <select value={playerHeroId} onChange={(event) => { setPlayerHeroId(event.target.value); setDuel(null); }} className="w-full rounded-xl border-2 border-[#181026] bg-white p-2 font-bold text-[#251754]">
                {MAIN_HEROES.map((hero) => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm font-bold">Player 2
              <select value={opponentHeroId} onChange={(event) => { setOpponentHeroId(event.target.value); setDuel(null); }} className="w-full rounded-xl border-2 border-[#181026] bg-white p-2 font-bold text-[#251754]">
                {MAIN_HEROES.map((hero) => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
              </select>
            </label>
          </div>
        </section>

        <section className={panelClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-black">Test arena</h2>
            <button onClick={startDuel} className="flex items-center gap-2 rounded-xl border-2 border-amber-950 bg-amber-300 px-4 py-2 font-display font-black text-[#39200b] shadow-[0_3px_0_#181026]"><Play size={17}/> Start 1 vs 1</button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[{hero:playerHero,hp:duel?.playerHp ?? playerHero.testStats.health,side:'PLAYER 1'},{hero:opponentHero,hp:duel?.opponentHp ?? opponentHero.testStats.health,side:'PLAYER 2'}].map(({hero,hp,side}) => (
              <div key={hero.id} className="rounded-xl border-2 border-white/20 bg-[#2b1c56] p-3">
                <p className="text-xs font-black tracking-widest text-amber-200">{side}</p>
                <h3 className="font-display text-lg font-black">{hero.name}</h3>
                <div className="mt-2 flex items-center gap-2 text-sm"><Heart size={15} className="text-rose-300"/>{hp} / {hero.testStats.health} HP</div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-black/40"><div className="h-full bg-rose-400 transition-all" style={{width:`${Math.max(0,hp/hero.testStats.health*100)}%`}}/></div>
                <p className="mt-2 text-xs text-violet-100">{hero.abilityName}: {hero.abilityDescription}</p>
              </div>
            ))}
          </div>
          {duel && <div className="mt-3 rounded-xl border border-white/20 bg-[#251754] p-3">
            <div className="mb-2 flex items-center gap-2 font-bold">{duel.winner ? <Crown className="text-amber-300"/> : <Swords/>}{duel.winner ? `${duel.winner === 'player' ? playerHero.name : opponentHero.name} wins!` : `Battle in progress · ${Math.floor(duel.elapsedMs/1000)}s`}</div>
            <div className="space-y-1 text-xs text-violet-100">{duel.events.map((event,index)=><p key={index}>{event}</p>)}</div>
            {duel.winner && <button onClick={startDuel} className="mt-3 flex items-center gap-2 rounded-lg bg-amber-300 px-3 py-2 text-sm font-black text-[#39200b]"><RotateCcw size={15}/> Run it again</button>}
          </div>}
          <p className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-xs font-bold text-amber-950">Prototype test only: this first pass checks hero selection and baseline 1 vs 1 combat. All ten heroes currently use identical temporary test stats. Their unique abilities, character artwork, animations and integration into standard battles are the next implementation stage; no progression or rewards are changed here.</p>
        </section>
      </div>
    </div>
  );
};
