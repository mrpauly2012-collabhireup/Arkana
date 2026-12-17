import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Atom,
  CheckCircle2,
  Coins,
  Crown,
  Compass,
  Download,
  Flame,
  Gem,
  HardDriveDownload,
  RefreshCw,
  Settings,
  Snowflake,
  Sparkles,
  Smartphone,
  Swords,
  ShoppingBag,
  Trophy,
  X,
} from 'lucide-react';
import { OfflineManagerState } from '../game/offlineManager';

import { sound } from '../game/sound';
import { STORY_BATTLES } from '../game/storyCampaign';
import { CHARACTERS } from '../game/roster';
import { MAIN_HEROES } from '../game/mainHeroRoster';
import { UnitPortrait } from './UnitPortrait';
import { PlayerProgress } from '../game/types';
import { ArkanaEmblemLogo, GoldDiamondsBar } from './CartoonUnitCard';

interface HomeScreenProps {
  progress: PlayerProgress;
  offline: OfflineManagerState;
  onPlayBattle: () => void;
  canPlayBattle: boolean;
  onOpenStoryMode: () => void;
  onOpenArena: () => void;
  onOpenCollection: () => void;
  onOpenHeroes: () => void;
  onOpenShop: () => void;
  onOpenCharacterCreator: () => void;
  onOpenSettings: () => void;
}



function pickHomeScreenCharacters() {
  const available = [...CHARACTERS];
  const selected: typeof CHARACTERS = [];
  const count = Math.min(3, available.length);

  while (selected.length < count) {
    const index = Math.floor(Math.random() * available.length);
    selected.push(available.splice(index, 1)[0]);
  }

  return selected;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  progress,
  offline,
  onPlayBattle,
  canPlayBattle,
  onOpenStoryMode,
  onOpenArena,
  onOpenCollection,
  onOpenHeroes,
  onOpenShop,
  onOpenCharacterCreator,
  onOpenSettings,
}) => {
  const bgRef = useRef<HTMLCanvasElement | null>(null);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [installNotice, setInstallNotice] = useState<string | null>(null);
  const [battleNotice, setBattleNotice] = useState<string | null>(null);
  const [featuredCharacters, setFeaturedCharacters] = useState(pickHomeScreenCharacters);

  useEffect(() => {
    const rotation = window.setInterval(() => {
      setFeaturedCharacters(pickHomeScreenCharacters());
    }, 12000);

    return () => window.clearInterval(rotation);
  }, []);

  const activeMainHero = MAIN_HEROES.find((hero) => hero.id === progress.selectedMainHeroId) ?? null;
  const xpNeeded = progress.level * 150;
  const xpPct = Math.min(100, Math.round((progress.xp / xpNeeded) * 100));
  const equippedProfileFrame = progress.shopCosmetics?.equipped?.profile_frame;
  const equippedPlayerBanner = progress.shopCosmetics?.equipped?.player_banner;
  const equippedCommanderPortrait = progress.shopCosmetics?.equipped?.commander_portrait;
  const commanderPortraitCharacterId: Record<string, string> = {
    portrait_crown: 'starshield_squire',
    portrait_astral: 'gloamclaw',
    portrait_frost: 'bramble_deadeye',
    portrait_dragon: 'cinderwing',
    portrait_colossus: 'mosswall_colossus',
    portrait_grudgecleaver: 'grudgecleaver',
    portrait_forkflame: 'forkflame',
    portrait_bubblebrine: 'bubblebrine',
  };
  const profileFrameClass = equippedProfileFrame === 'frame_royal'
    ? 'border-amber-300 ring-2 ring-amber-300'
    : equippedProfileFrame === 'frame_verdant'
      ? 'border-emerald-300 ring-2 ring-emerald-400'
      : equippedProfileFrame === 'frame_astral'
        ? 'border-violet-300 ring-2 ring-violet-400'
        : equippedProfileFrame === 'frame_sunpetal'
          ? 'border-yellow-300 ring-2 ring-yellow-400'
          : equippedProfileFrame === 'frame_stormlight'
            ? 'border-sky-300 ring-2 ring-sky-400'
            : 'border-[#181026]';
  const playerBannerStyle = equippedPlayerBanner === 'banner_kingdoms'
    ? { background: 'linear-gradient(110deg, #1e3a8a 0%, #312266 58%, #92400e 100%)' }
    : equippedPlayerBanner === 'banner_astral'
      ? { background: 'linear-gradient(110deg, #312e81 0%, #6b21a8 55%, #831843 100%)' }
      : equippedPlayerBanner === 'banner_wilds'
        ? { background: 'linear-gradient(110deg, #166534 0%, #15803d 58%, #365314 100%)' }
        : equippedPlayerBanner === 'banner_sunspire'
          ? { background: 'linear-gradient(110deg, #b45309 0%, #f59e0b 58%, #c2410c 100%)' }
          : undefined;

  const handleDownloadClick = async () => {
    sound.playClick();
    setInstallNotice(null);
    if (offline.isInstallable) {
      const accepted = await offline.installApp();
      if (accepted) {
        setInstallNotice('Arkana installed! You can launch it directly from your home screen.');
        return;
      }
      // If dismissed, open the modal so the player can still cache offline assets or retry.
      setDownloadModalOpen(true);
      return;
    }
    setDownloadModalOpen(true);
  };

  // Animated bright sky + floating fantasy island backdrop canvas
  useEffect(() => {
    const canvas = bgRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastDraw = 0;
    const start = performance.now();

    const resize = () => {
      const isMobile = window.innerWidth < 768;
      const rawDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
      const maxPixels = isMobile ? 850_000 : 1_800_000;
      const dpr = Math.min(rawDpr, Math.sqrt(maxPixels / Math.max(1, window.innerWidth * window.innerHeight)));
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDraw = 0;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      if (document.hidden || (lastDraw !== 0 && now - lastDraw < 40)) {
        raf = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const t = (now - start) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0ea5e9');
      sky.addColorStop(0.45, '#38bdf8');
      sky.addColorStop(0.8, '#bae6fd');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sunburst glow
      const sun = ctx.createRadialGradient(w * 0.5, h * 0.34, 15, w * 0.5, h * 0.34, Math.max(w, h) * 0.52);
      sun.addColorStop(0, 'rgba(254, 249, 195, 0.9)');
      sun.addColorStop(0.45, 'rgba(254, 240, 138, 0.28)');
      sun.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);

      // Drifting clouds
      const clouds = [
        { x: 0.14, y: 0.18, r: 44, spd: 9 },
        { x: 0.82, y: 0.22, r: 52, spd: 7 },
        { x: 0.3, y: 0.72, r: 56, spd: 6 },
        { x: 0.76, y: 0.66, r: 48, spd: 8 },
        { x: 0.5, y: 0.88, r: 64, spd: 5 },
      ];
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (const c of clouds) {
        const cx = ((c.x * w + t * c.spd) % (w + 220)) - 110;
        const cy = c.y * h;
        ctx.beginPath();
        ctx.arc(cx, cy, c.r * 0.65, 0, Math.PI * 2);
        ctx.arc(cx - c.r * 0.58, cy + 8, c.r * 0.45, 0, Math.PI * 2);
        ctx.arc(cx + c.r * 0.58, cy + 8, c.r * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant floating castle island silhouette behind hero
      const icx = w / 2;
      const icy = h * 0.64 + Math.sin(t * 1.4) * 5;
      const iw = Math.min(w * 0.88, 520);

      // Rocky floating cone
      ctx.fillStyle = '#a88958';
      ctx.strokeStyle = '#5c4326';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(icx - iw * 0.46, icy);
      ctx.lineTo(icx - iw * 0.24, icy + 110);
      ctx.lineTo(icx + 8, icy + 148);
      ctx.lineTo(icx + iw * 0.26, icy + 106);
      ctx.lineTo(icx + iw * 0.46, icy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cascading twin waterfalls
      for (const wx of [icx - iw * 0.2, icx + iw * 0.22]) {
        const wfGrad = ctx.createLinearGradient(wx, icy + 10, wx, icy + 140);
        wfGrad.addColorStop(0, '#38bdf8');
        wfGrad.addColorStop(0.7, '#bae6fd');
        wfGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = wfGrad;
        ctx.beginPath();
        ctx.roundRect(wx - 11, icy + 8, 22, 130, 6);
        ctx.fill();
      }

      // Lush grassy meadow cap
      const meadow = ctx.createLinearGradient(0, icy - 42, 0, icy + 35);
      meadow.addColorStop(0, '#84cc16');
      meadow.addColorStop(1, '#4d7c0f');
      ctx.fillStyle = meadow;
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(icx, icy, iw * 0.5, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sunlit center arena stone ring
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(icx, icy - 4, iw * 0.3, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col justify-between">
      <canvas ref={bgRef} className="absolute inset-0 h-full w-full pointer-events-none" />

      {/* Player identity and settings */}
      <header className="relative z-10 w-full max-w-4xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => { sound.playClick(); onOpenSettings(); }}
            className="flex min-w-0 items-center gap-2.5 rounded-2xl border-[3px] border-[#181026] bg-[#38266f] py-1.5 pl-1.5 pr-3 text-white shadow-[0_4px_0_#181026] transition-transform active:translate-y-0.5"
            style={playerBannerStyle}
          >
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-[3px] ${profileFrameClass} bg-[#39bde0]`}>
              {commanderPortraitCharacterId[equippedCommanderPortrait ?? '']
                ? <UnitPortrait characterId={commanderPortraitCharacterId[equippedCommanderPortrait ?? '']} size={48} animate={false} className="h-11 w-11" />
                : <span className="font-display text-xl font-black text-white">A</span>}
            </div>
            <div className="min-w-0 text-left leading-tight">
              <div className="max-w-[145px] truncate font-display text-sm font-black tracking-wide text-white text-stroke-cartoon sm:text-base">{progress.playerName}</div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] font-extrabold text-violet-100">
                <span className="font-num">LEVEL {progress.level}</span>
                <span className="inline-flex items-center gap-1 text-amber-200"><Trophy className="h-3 w-3" />{progress.wins} WINS</span>
              </div>
              <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full border border-white/20 bg-[#180f38]">
                <div className="h-full rounded-full bg-[#facc15]" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </button>
          <button onClick={() => { sound.playClick(); onOpenSettings(); }} aria-label="Settings" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[3px] border-[#181026] bg-[#38266f] text-white shadow-[0_4px_0_#181026] transition-transform active:translate-y-0.5">
            <Settings className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2" aria-label="Player resources">
          <div className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border-[2.5px] border-[#181026] bg-[#60451c] px-1.5 py-2 text-[11px] font-black text-[#fff1a8] shadow-[0_3px_0_#181026] sm:text-sm">
            <Coins className="h-4 w-4 shrink-0 text-[#ffdf55]" /><span className="truncate font-num">{progress.gold.toLocaleString()}</span>
          </div>
          <div className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border-[2.5px] border-[#181026] bg-[#15536a] px-1.5 py-2 text-[11px] font-black text-[#baf5ff] shadow-[0_3px_0_#181026] sm:text-sm">
            <Gem className="h-4 w-4 shrink-0 text-[#67e8f9]" /><span className="truncate font-num">{progress.gems.toLocaleString()}</span>
          </div>
          <div className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border-[2.5px] border-[#181026] bg-[#49306f] px-1.5 py-2 text-[11px] font-black text-[#ead8ff] shadow-[0_3px_0_#181026] sm:text-sm">
            <Atom className="h-4 w-4 shrink-0 text-[#d8b4fe]" /><span className="truncate font-num">{(progress.essence ?? 0).toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* Whimsical illustrated hero stage */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-3 py-2 text-center sm:px-4">
        <div className="mb-2 shrink-0">
          <div className="inline-flex items-center gap-2 rounded-full border-[2.5px] border-[#181026] bg-[#ffe58a] px-3 py-1 text-[10px] font-black tracking-[0.16em] text-[#422006] shadow-[0_3px_0_#181026] sm:text-xs">
            <Sparkles className="h-3.5 w-3.5" /> YOUR NEXT GREAT ADVENTURE
          </div>
          <div className="mt-1.5 drop-shadow-[0_4px_0_rgba(24,16,38,0.28)]"><ArkanaEmblemLogo /></div>
        </div>

        <section className="relative w-full max-w-xl overflow-hidden rounded-[26px] border-[3px] border-[#181026] bg-[#38266f]/95 px-3 pb-3 pt-2.5 shadow-[0_6px_0_#181026]">
          <div className="pointer-events-none absolute inset-[5px] rounded-[19px] border-2 border-[#a78bfa]/45" aria-hidden="true" />
          <div className="relative z-10 flex items-center justify-center gap-2">
            <span className="h-[2px] w-7 bg-[#e9b949]" />
            <span className="rounded-full border-2 border-[#e9b949] bg-[#4c347f] px-3 py-0.5 text-[10px] font-black tracking-[0.16em] text-[#ffe7a0] sm:text-[11px]">MEET YOUR HEROES</span>
            <span className="h-[2px] w-7 bg-[#e9b949]" />
          </div>
          <div className="relative mt-1 flex h-[clamp(108px,19vh,166px)] w-full items-end justify-center gap-1 sm:gap-3" aria-label="Featured characters">
            <div className="pointer-events-none absolute bottom-2 left-1/2 h-7 w-[76%] -translate-x-1/2 rounded-[50%] bg-[#52d5d4]/30 blur-lg" />
            {featuredCharacters.map((character, index) => (
              <div key={character.id} className={`relative flex flex-col items-center justify-end ${index === 1 ? 'z-10 -translate-y-2 sm:-translate-y-3' : 'z-0'}`}>
                <UnitPortrait characterId={character.id} size={144} animate className="drop-shadow-[0_5px_2px_rgba(0,0,0,0.38)]" responsiveClassName="h-[clamp(76px,19vh,142px)] w-[clamp(76px,25vw,142px)]" />
                <span className="max-w-[112px] -mt-1 truncate rounded-full border-[2px] border-[#181026] bg-[#ffe58a] px-2.5 py-0.5 text-[10px] font-black text-[#422006] shadow-[0_2px_0_#181026] sm:text-xs">{character.name}</span>
              </div>
            ))}
          </div>
          <div className="relative z-10 mt-1 text-[9px] font-extrabold uppercase tracking-wider text-[#d9c9ff] sm:text-[10px]">A colourful world of heroes, monsters and adventure</div>
        </section>
        {installNotice && <div className="mt-2 rounded-xl border-2 border-[#181026] bg-[#16865c] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_3px_0_#181026]">{installNotice}</div>}
      </main>

      {/* Adventure selection and quick navigation */}
      <footer className="relative z-10 mx-auto flex w-full max-w-xl shrink-0 flex-col gap-2 rounded-t-[26px] border-x-[3px] border-t-[3px] border-[#181026] bg-[#251754]/96 px-3 pb-3 pt-2.5 shadow-[0_-4px_0_rgba(24,16,38,0.25)] sm:gap-2.5 sm:px-4 sm:pb-5">
        <div className="flex items-center justify-center gap-2 text-[10px] font-black tracking-[0.18em] text-[#ffe7a0]"><span className="h-[2px] w-7 bg-[#e9b949]" />CHOOSE YOUR ADVENTURE<span className="h-[2px] w-7 bg-[#e9b949]" /></div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { sound.playDraftPick(); if (!canPlayBattle) { setBattleNotice('The character roster is being rebuilt. Battles will be available once the new characters are added.'); return; } setBattleNotice(null); onPlayBattle(); }} className="flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border-[3px] border-[#5b3000] bg-[#f7b928] px-2 py-2 text-[#39200b] shadow-[0_4px_0_#181026] transition-transform active:translate-y-1 active:shadow-[0_1px_0_#181026]">
            <Swords className="h-6 w-6 shrink-0 stroke-[2.6]" /><span className="font-display text-base font-black leading-tight sm:text-xl">PLAY BATTLE</span>
          </button>
          <button type="button" onClick={() => { sound.playDraftPick(); onOpenStoryMode(); }} className="flex min-h-[58px] items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#181026] bg-[#6241a0] px-2 py-2 text-white shadow-[0_4px_0_#181026] transition-transform active:translate-y-1 active:shadow-[0_1px_0_#181026]">
            <Compass className="h-6 w-6 shrink-0 text-[#ffe58a]" /><span className="font-display text-base font-black leading-tight sm:text-xl">STORY MODE</span>
            <span className="rounded-lg border border-[#ffe58a] bg-[#38266f] px-1.5 py-0.5 text-[10px] font-black text-[#ffe58a]">{progress.story.completedBattleIds.length}/{STORY_BATTLES.length}</span>
          </button>
        </div>
        {battleNotice && <p role="status" className="rounded-xl border-2 border-[#181026] bg-[#ffe9a8] px-3 py-2 text-center text-xs font-bold text-[#422006]">{battleNotice}</p>}
        <button type="button" onClick={() => { sound.playDraftPick(); onOpenArena(); }} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-[#181026] bg-[#b94d43] px-3 py-2 text-white shadow-[0_4px_0_#181026] transition-transform active:translate-y-1 active:shadow-[0_1px_0_#181026]">
          <Flame className="h-5 w-5 text-[#ffe58a]" /><span className="font-display text-base font-black tracking-wide">COLOSSEUM</span>
          <span className="rounded-lg border border-[#ffe58a]/80 bg-[#762d39] px-2 py-0.5 text-[10px] font-black text-[#ffe58a]">{progress.arena.bestEndlessWave > 0 ? `BEST WAVE ${progress.arena.bestEndlessWave}` : 'SURVIVAL · BOSS RUSH'}</span>
        </button>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <button type="button" onClick={() => { sound.playClick(); onOpenCollection(); }} className="flex min-h-[43px] flex-col items-center justify-center gap-0.5 rounded-xl border-[2.5px] border-[#181026] bg-[#276e9a] px-1 py-1.5 text-white shadow-[0_3px_0_#181026]"><BookOpen className="h-4 w-4" /><span className="text-[10px] font-black sm:text-xs">COLLECTION</span></button>
          <button type="button" onClick={() => { sound.playClick(); onOpenHeroes(); }} className="flex min-h-[43px] flex-col items-center justify-center gap-0.5 rounded-xl border-[2.5px] border-[#181026] bg-[#6941a5] px-1 py-1.5 text-white shadow-[0_3px_0_#181026]"><Crown className="h-4 w-4 text-amber-200" /><span className="text-[10px] font-black sm:text-xs">HEROES</span></button>
          <button type="button" onClick={() => { sound.playClick(); onOpenShop(); }} className="flex min-h-[43px] flex-col items-center justify-center gap-0.5 rounded-xl border-[2.5px] border-[#181026] bg-[#a66b24] px-1 py-1.5 text-white shadow-[0_3px_0_#181026]"><ShoppingBag className="h-4 w-4" /><span className="text-[10px] font-black sm:text-xs">SHOP</span></button>
          <button type="button" onClick={() => { sound.playClick(); onOpenCharacterCreator(); }} className="flex min-h-[43px] flex-col items-center justify-center gap-0.5 rounded-xl border-[2.5px] border-[#181026] bg-[#7650a9] px-1 py-1.5 text-white shadow-[0_3px_0_#181026]"><Sparkles className="h-4 w-4 text-amber-200" /><span className="text-[10px] font-black sm:text-xs">CREATE</span></button>
          <button type="button" onClick={handleDownloadClick} aria-label="Download Arkana" className={`flex min-h-[43px] flex-col items-center justify-center gap-0.5 rounded-xl border-[2.5px] border-[#181026] px-1 py-1.5 text-white shadow-[0_3px_0_#181026] ${offline.isStandalone ? 'bg-[#16865c]' : 'bg-[#167b9c]'}`}>
            {offline.isStandalone ? <CheckCircle2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}<span className="text-[10px] font-black sm:text-xs">{offline.isStandalone ? 'INSTALLED' : 'DOWNLOAD'}</span>
          </button>
          <button type="button" onClick={() => { sound.playClick(); onOpenSettings(); }} className="flex min-h-[43px] flex-col items-center justify-center gap-0.5 rounded-xl border-[2.5px] border-[#181026] bg-[#39784a] px-1 py-1.5 text-white shadow-[0_3px_0_#181026]"><Settings className="h-4 w-4" /><span className="text-[10px] font-black sm:text-xs">SETTINGS</span></button>
        </div>
        <p className="text-center text-[10px] font-black text-amber-200">
          ACTIVE MAIN HERO: {activeMainHero ? `${activeMainHero.name} · ${activeMainHero.category} · LV ${progress.mainHeroProgress?.[activeMainHero.id]?.level ?? 1}` : 'NOT SELECTED'}
        </p>
        <p className="text-center text-[9px] font-bold text-[#cfc0f2] sm:text-[10px]">Draft 4 squads · Individual unit combat · 3 Evolution Tiers</p>
      </footer>

      {/* Download & Install PWA / Offline Assets Modal */}
      {downloadModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDownloadModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border-[3px] border-slate-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-700 px-5 py-4 flex items-center justify-between text-white border-b-2 border-slate-900">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-white/15 border border-white/30 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg leading-tight">Download Arkana</h2>
                  <p className="text-[11px] font-semibold text-sky-100">
                    Install to device & play offline anytime
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setDownloadModalOpen(false);
                }}
                aria-label="Close download dialog"
                className="h-9 w-9 rounded-xl bg-slate-900/40 hover:bg-slate-900/60 border border-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 space-y-3.5 text-slate-800">
              {/* Install App Section */}
              <div className="rounded-2xl bg-sky-50 border-2 border-sky-200 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-display font-bold text-sm text-slate-900">
                    Install as App
                  </span>
                  {offline.isStandalone && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Installed
                    </span>
                  )}
                </div>

                {offline.isStandalone ? (
                  <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                    Arkana: Shattered Realms is already installed on this device and running in standalone app mode.
                  </p>
                ) : offline.isInstallable ? (
                  <>
                    <p className="text-xs font-semibold text-slate-600 leading-relaxed mb-3">
                      Install Arkana directly to your home screen for fullscreen play, instant launch, and offline battles.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        sound.playClick();
                        const ok = await offline.installApp();
                        if (ok) {
                          setDownloadModalOpen(false);
                          setInstallNotice('Arkana installed to your device!');
                        }
                      }}
                      className="btn-game-blue w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-white font-display font-bold text-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Install App Now</span>
                    </button>
                  </>
                ) : offline.isIOS ? (
                  <div className="space-y-1.5 text-xs font-semibold text-slate-700 leading-relaxed">
                    <p>To install Arkana on iPhone or iPad:</p>
                    <ol className="list-decimal list-inside space-y-1 text-slate-600">
                      <li>Tap the <strong>Share</strong> icon in Safari.</li>
                      <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                      <li>Tap <strong>Add</strong> to launch Arkana like a native app.</li>
                    </ol>
                  </div>
                ) : (
                  <div className="space-y-1.5 text-xs font-semibold text-slate-700 leading-relaxed">
                    <p>To install Arkana on your device:</p>
                    <ol className="list-decimal list-inside space-y-1 text-slate-600">
                      <li>Open your browser menu (<strong>⋮</strong> or the address bar install icon).</li>
                      <li>Select <strong>Install App</strong> or <strong>Add to Home Screen</strong>.</li>
                    </ol>
                    {offline.inIframe && offline.environmentNote && (
                      <p className="mt-2 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-2 text-[11px] text-amber-900">
                        {offline.environmentNote}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Offline Cache Download Section */}
              <div className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <HardDriveDownload className="w-4 h-4 text-emerald-600" />
                    Offline Game Package
                  </span>
                  <span
                    className={`text-[11px] font-extrabold px-2 py-0.5 rounded-lg border ${
                      offline.status === 'ready'
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                        : offline.status === 'downloading'
                          ? 'bg-sky-100 border-sky-300 text-sky-800'
                          : 'bg-slate-200 border-slate-300 text-slate-700'
                    }`}
                  >
                    {offline.status === 'ready'
                      ? 'Ready Offline'
                      : offline.status === 'downloading'
                        ? `${offline.progressPct}%`
                        : 'Not Cached'}
                  </span>
                </div>

                <p className="text-xs font-semibold text-slate-600 leading-relaxed mb-3">
                  {offline.statusMessage}
                </p>

                {offline.status === 'downloading' && (
                  <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden mb-3 border border-slate-300">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-200"
                      style={{ width: `${Math.max(8, offline.progressPct)}%` }}
                    />
                  </div>
                )}

                <button
                  type="button"
                  disabled={offline.status === 'downloading' || !offline.isOnline}
                  onClick={() => {
                    sound.playClick();
                    void offline.downloadForOffline();
                  }}
                  className="btn-game-emerald w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-white font-display font-bold text-sm cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  {offline.status === 'downloading' ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <HardDriveDownload className="w-4 h-4" />
                  )}
                  <span>
                    {offline.status === 'ready'
                      ? 'Refresh Offline Package'
                      : offline.status === 'downloading'
                        ? `Downloading (${offline.progressPct}%)...`
                        : 'Download for Offline Play'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

