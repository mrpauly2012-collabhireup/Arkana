import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Crown, Heart, Play, RotateCcw, Swords } from 'lucide-react';
import { MAIN_HEROES, MAIN_HERO_CATEGORIES, MainHeroDefinition } from '../game/mainHeroes';
import { advanceMainHeroDuel, createMainHeroDuel, MainHeroDuelState } from '../game/mainHeroDuelEngine';

interface MainHeroTestScreenProps {
  onBack: () => void;
}

const panelClass = 'rounded-2xl border-[3px] border-[#181026] bg-[#38266f] p-3 text-white shadow-[0_4px_0_#181026]';

export const MainHeroTestScreen: React.FC<MainHeroTestScreenProps> = ({ onBack }) => {
  const [playerHeroId, setPlayerHeroId] = useState(MAIN_HEROES[0].id);
  const [opponentHeroId, setOpponentHeroId] = useState(MAIN_HEROES[1].id);
  const [duel, setDuel] = useState<MainHeroDuelState | null>(null);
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
      setDuel((current) => current
        ? advanceMainHeroDuel(current, playerHero, opponentHero)
        : current);
    }, 600);
    return () => window.clearInterval(timer);
  }, [duel?.winner, playerHero, opponentHero]);

  const startDuel = () => setDuel(createMainHeroDuel(playerHero, opponentHero));

  const heroCard = (hero: MainHeroDefinition) => {
    const selected = hero.id === playerHeroId || hero.id === opponentHeroId;
    return (
      <button key={hero.id} type="button" onClick={() => {
        setDuel(null);
        setPlayerHeroId(hero.id);
      }} className={`rounded-xl border-2 p-3 text-left transition ${selected ? 'border-amber-300 bg-[#5b438f]' : 'border-white/20 bg-[#2b1c56] hover:bg-[#493277]'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-display font-black">{hero.name}</span>
          <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold">{hero.category}</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-violet-100">{hero.concept}</p>
        <p className="mt-2 text-xs font-bold text-amber-200">{hero.abilityName}</p>
        <p className="mt-1 text-[11px] text-violet-200">Click to assign to Player 1</p>
      </button>
    );
  };

  const renderFighter = (
    hero: MainHeroDefinition,
    hp: number,
    side: 'PLAYER 1' | 'PLAYER 2',
    minions: number,
    trappedMs: number,
    oilMs: number,
    pins: number,
    possessed: boolean,
  ) => (
    <div key={hero.id} className="rounded-xl border-2 border-white/20 bg-[#2b1c56] p-3">
      <p className="text-xs font-black tracking-widest text-amber-200">{side}</p>
      <h3 className="font-display text-lg font-black">{hero.name}</h3>
      <div className="mt-2 flex items-center gap-2 text-sm"><Heart size={15} className="text-rose-300"/>{Math.max(0, hp)} / {hero.testStats.health} HP</div>
      <div className="mt-1 h-3 overflow-hidden rounded-full bg-black/40"><div className="h-full bg-rose-400 transition-all" style={{width:`${Math.max(0,hp/hero.testStats.health*100)}%`}}/></div>
      <p className="mt-2 text-xs text-violet-100">{hero.abilityName}: {hero.abilityDescription}</p>
      {minions > 0 && <p className="mt-2 rounded-lg bg-emerald-900/60 px-2 py-1 text-xs font-bold text-emerald-100">Allied reinforcements: {minions} {hero.id === 'main_hero_termite_nest' ? 'termites' : 'cat(s)'}</p>}
      {trappedMs > 0 && <p className="mt-1 text-xs font-bold text-amber-200">Trapped: {Math.ceil(trappedMs/1000)}s</p>}
      {oilMs > 0 && <p className="mt-1 text-xs font-bold text-amber-200">Slipping on oil: {Math.ceil(oilMs/1000)}s</p>}
      {pins > 0 && <p className="mt-1 text-xs font-bold text-rose-200">Voodoo pins stuck in target: {pins}/3</p>}
      {possessed && <p className="mt-1 text-xs font-black text-emerald-300">POSSESSED · SWITCHED TEAMS</p>}
    </div>
  );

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
            {renderFighter(playerHero, duel?.playerHp ?? playerHero.testStats.health, 'PLAYER 1', duel?.playerMinions ?? 0, duel?.playerTrappedMs ?? 0, duel?.playerOilMs ?? 0, duel?.playerPins ?? 0, duel?.playerPossessed ?? false)}
            {renderFighter(opponentHero, duel?.opponentHp ?? opponentHero.testStats.health, 'PLAYER 2', duel?.opponentMinions ?? 0, duel?.opponentTrappedMs ?? 0, duel?.opponentOilMs ?? 0, duel?.opponentPins ?? 0, duel?.opponentPossessed ?? false)}
          </div>
          {duel && <div className="mt-3 rounded-xl border border-white/20 bg-[#251754] p-3">
            <div className="mb-2 flex items-center gap-2 font-bold">{duel.winner ? <Crown className="text-amber-300"/> : <Swords/>}{duel.winner ? `${duel.winner === 'player' ? playerHero.name : opponentHero.name} wins!` : `Battle in progress · ${Math.floor(duel.elapsedMs/1000)}s`}</div>
            <div className="space-y-1 text-xs text-violet-100">{duel.events.map((event,index)=><p key={index}>{event}</p>)}</div>
            {duel.winner && <button onClick={startDuel} className="mt-3 flex items-center gap-2 rounded-lg bg-amber-300 px-3 py-2 text-sm font-black text-[#39200b]"><RotateCcw size={15}/> Run it again</button>}
          </div>}
          <p className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-xs font-bold text-amber-950">Experimental rules simulation: this mode tests the agreed ability concepts and temporary placeholder stats. It does not yet use the live battlefield renderer, final hero artwork, approved balance values or standard battle integration. No progression or rewards are changed.</p>
        </section>
      </div>
    </div>
  );
};
