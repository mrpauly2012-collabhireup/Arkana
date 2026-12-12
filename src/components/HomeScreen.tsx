import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Download,
  Flame,
  Gem,
  HardDriveDownload,
  RefreshCw,
  Settings,
  Smartphone,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { OfflineManagerState } from '../game/offlineManager';
import { CHARACTERS, CHARACTER_MAP, RARITY_META } from '../game/roster';
import { sound } from '../game/sound';
import { STORY_BATTLES } from '../game/storyCampaign';
import { PlayerProgress } from '../game/types';
import { ArkanaEmblemLogo, GoldDiamondsBar, RoleCartoonIcon } from './CartoonUnitCard';
import { UnitPortrait } from './UnitPortrait';

interface HomeScreenProps {
  progress: PlayerProgress;
  offline: OfflineManagerState;
  onPlayBattle: () => void;
  onOpenStoryMode: () => void;
  onOpenArena: () => void;
  onOpenCollection: () => void;
  onOpenCommanderProfile: () => void;
  onOpenSettings: () => void;
}

function pickShowcaseTrio(): string[] {
  const available = CHARACTERS.map((character) => character.id);
  const picked: string[] = [];
  while (picked.length < 3 && available.length > 0) {
    const index = Math.floor(Math.random() * available.length);
    picked.push(available.splice(index, 1)[0]);
  }
  return picked;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  progress,
  offline,
  onPlayBattle,
  onOpenStoryMode,
  onOpenArena,
  onOpenCollection,
  onOpenCommanderProfile,
  onOpenSettings,
}) => {
  const bgRef = useRef<HTMLCanvasElement | null>(null);
  const [featuredIds, setFeaturedIds] = useState<string[]>(() => pickShowcaseTrio());
  const [heroAction, setHeroAction] = useState<'idle' | 'attack'>('idle');
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [installNotice, setInstallNotice] = useState<string | null>(null);

  const featured = { id: featuredIds[1] ?? 'stoneguard', evo: 3 };
  const leftFeaturedId = featuredIds[0] ?? 'skybow';
  const rightFeaturedId = featuredIds[2] ?? 'sylph_mender';
  const featuredDef = CHARACTER_MAP[featured.id];
  const xpNeeded = progress.level * 150;
  const xpPct = Math.min(100, Math.round((progress.xp / xpNeeded) * 100));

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

  const handleTapHero = () => {
    sound.playClick();
    setHeroAction('attack');
    setTimeout(() => {
      setHeroAction('idle');
      setFeaturedIds((current) => {
        let next = pickShowcaseTrio();
        if (next.join('|') === current.join('|')) next = pickShowcaseTrio();
        return next;
      });
    }, 340);
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto flex flex-col text-white bg-[#150b43]">
      <canvas ref={bgRef} className="fixed inset-0 h-full w-full pointer-events-none" />
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-[#063a91]/45 via-[#21106b]/35 to-[#120936]/95" />
      <div className="fixed -top-28 left-1/2 -translate-x-1/2 h-72 w-[44rem] rounded-full bg-cyan-300/20 blur-3xl pointer-events-none" />
      <div className="fixed -left-24 top-1/3 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-3xl pointer-events-none" />
      <div className="fixed -right-24 top-1/2 h-72 w-72 rounded-full bg-violet-500/25 blur-3xl pointer-events-none" />

      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 pt-3 sm:px-6 sm:pt-5">
        <button
          type="button"
          onClick={() => { sound.playClick(); onOpenCommanderProfile(); }}
          aria-label="Open commander profile"
          className="flex min-w-0 items-center gap-2 rounded-[20px] border-[3px] border-[#160b35] bg-gradient-to-r from-[#25145f]/95 to-[#54228c]/95 p-1.5 pr-3 shadow-[0_5px_0_#100726,0_0_18px_rgba(216,180,254,.28)]"
        >
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-[2.5px] border-[#160b35] bg-gradient-to-b from-sky-300 to-blue-700 shadow-inner">
            <UnitPortrait characterId={progress.discoveredUnits[0] ?? "stoneguard"} evoLevel={1} size={48} />
          </div>
          <div className="min-w-0 text-left">
            <div className="max-w-[105px] truncate font-display text-sm font-black text-white text-stroke-cartoon sm:max-w-[150px] sm:text-base">{progress.playerName}</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-extrabold text-purple-100 sm:text-xs">
              <span className="rounded-md border border-amber-300/80 bg-amber-500 px-1.5 py-0.5 text-[#241038]">Lv.{progress.level}</span>
              <span className="inline-flex items-center gap-0.5 text-amber-200"><Trophy className="h-3 w-3" />{progress.wins}W</span>
            </div>
            <div className="mt-1 h-2 w-24 overflow-hidden rounded-full border border-[#100726] bg-[#100726] sm:w-32">
              <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-purple-300 to-cyan-300" style={{width:`${xpPct}%`}} />
            </div>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2 rounded-[18px] border-[3px] border-[#160b35] bg-gradient-to-b from-[#30206d]/95 to-[#171047]/95 px-2.5 py-2 shadow-[0_5px_0_#100726] sm:gap-3 sm:px-4">
            <span className="inline-flex items-center gap-1 font-num text-xs font-black text-amber-200 sm:text-sm"><Coins className="h-4 w-4 text-yellow-300" />{progress.gold.toLocaleString()}</span>
            <span className="h-5 w-px bg-purple-300/40" />
            <span className="inline-flex items-center gap-1 font-num text-xs font-black text-cyan-100 sm:text-sm"><Gem className="h-4 w-4 text-cyan-300" />{progress.gems.toLocaleString()}</span>
          </div>
          <button type="button" onClick={() => { sound.playClick(); onOpenSettings(); }} aria-label="Settings" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] border-[3px] border-[#160b35] bg-gradient-to-b from-sky-400 to-blue-700 text-white shadow-[0_5px_0_#100726,0_0_12px_rgba(56,189,248,.35)] active:translate-y-1 active:shadow-[0_2px_0_#100726]">
            <Settings className="h-6 w-6 stroke-[2.8]" />
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-3 pb-3 pt-2 text-center sm:px-6">
        <div className="relative z-20 -mb-1 scale-[.78] sm:scale-100">
          <ArkanaEmblemLogo />
        </div>
        <div className="relative mt-1 flex w-full max-w-2xl flex-col items-center">
          <div className="absolute top-8 h-56 w-[94%] rounded-[50%] border-[5px] border-[#302052] bg-gradient-to-b from-lime-300 via-emerald-600 to-[#17452e] shadow-[0_15px_0_#241342,0_0_38px_rgba(34,211,238,.45)] sm:h-64" />
          <div className="absolute top-12 h-44 w-[82%] rounded-[50%] border-[3px] border-white/50 bg-gradient-to-b from-[#b5f46b]/80 via-[#4cae45]/75 to-[#2b6c45]/90 shadow-inner sm:h-52" />
          <div className="pointer-events-none absolute left-[8%] top-8 rotate-12 text-cyan-200 drop-shadow-[0_0_12px_#22d3ee]"><Gem className="h-10 w-10 fill-cyan-300/40 sm:h-14 sm:w-14" /></div>
          <div className="pointer-events-none absolute right-[8%] top-14 -rotate-12 text-fuchsia-200 drop-shadow-[0_0_12px_#e879f9]"><Gem className="h-8 w-8 fill-fuchsia-300/40 sm:h-12 sm:w-12" /></div>
          <button type="button" onClick={handleTapHero} aria-label="Show a different squad" className="group relative z-10 flex h-[220px] w-full items-end justify-center px-2 pt-2 sm:h-[270px]">
            <div className="mb-1 -mr-8 transition-transform group-hover:-translate-x-1 sm:-mr-12"><UnitPortrait characterId={leftFeaturedId} evoLevel={3} size={112} animate /></div>
            <div className="z-10 -mb-1 transition-transform group-hover:scale-105">
              <UnitPortrait characterId={featured.id} evoLevel={featured.evo} size={170} animate animState={heroAction} />
            </div>
            <div className="mb-1 -ml-8 transition-transform group-hover:translate-x-1 sm:-ml-12"><UnitPortrait characterId={rightFeaturedId} evoLevel={3} size={112} animate /></div>
          </button>
          <div className="relative z-20 -mt-1 flex min-w-[230px] items-center justify-center gap-2 rounded-2xl border-[3px] border-[#24113e] bg-gradient-to-b from-fuchsia-500 via-purple-700 to-indigo-950 px-5 py-2 shadow-[0_5px_0_#100726,0_0_18px_rgba(232,121,249,.4)]">
            <Sparkles className="h-4 w-4 text-amber-200" />
            <span className="font-display text-sm font-black tracking-wider text-white text-stroke-cartoon sm:text-base">YOUR SQUAD</span>
            <Sparkles className="h-4 w-4 text-amber-200" />
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-full border-2 border-[#24113e] bg-[#21104f]/90 px-4 py-1.5 text-xs font-black text-white shadow-lg">
            <RoleCartoonIcon role={featuredDef.role} className="h-4 w-4" />
            <span>{featuredDef.name}</span>
            <span className="text-amber-300">· Lv.{featured.evo}</span>
            <span className="text-purple-100">{featuredDef.evolutions[featured.evo - 1].title}</span>
          </div>
          <div className="mt-2 flex items-center gap-2" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full border border-[#170b39] bg-amber-300 shadow-[0_0_7px_#fde047]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#170b39] bg-purple-400" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#170b39] bg-purple-400" />
          </div>
          {installNotice && <div className="mt-2 rounded-xl border-2 border-emerald-200 bg-emerald-700/95 px-3 py-1.5 text-xs font-bold text-white">{installNotice}</div>}
        </div>
      </main>

      <footer className="relative z-20 mx-auto flex w-full max-w-4xl flex-col gap-2.5 px-3 pb-4 pt-2 sm:px-6 sm:pb-6">
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => { sound.playDraftPick(); onPlayBattle(); }} className="flex min-h-[78px] items-center justify-center gap-2 rounded-[24px] border-[4px] border-[#692a00] bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 px-2 py-3 font-display text-xl font-black leading-tight text-[#5b170c] shadow-[0_6px_0_#7c2d12,0_0_20px_rgba(251,191,36,.5),inset_0_3px_0_rgba(255,255,255,.8)] active:translate-y-1 active:shadow-[0_2px_0_#7c2d12] sm:text-2xl">
            <Swords className="h-8 w-8 shrink-0 stroke-[3] text-white drop-shadow-[0_2px_2px_#7c2d12]" /><span>PLAY<br/>BATTLE</span>
          </button>
          <button type="button" onClick={() => { sound.playDraftPick(); onOpenStoryMode(); }} className="flex min-h-[78px] items-center justify-center gap-2 rounded-[24px] border-[4px] border-[#3a135f] bg-gradient-to-b from-fuchsia-300 via-purple-500 to-indigo-700 px-2 py-3 font-display text-xl font-black leading-tight text-white text-stroke-cartoon shadow-[0_6px_0_#281052,0_0_20px_rgba(192,132,252,.4),inset_0_3px_0_rgba(255,255,255,.5)] active:translate-y-1 active:shadow-[0_2px_0_#281052] sm:text-2xl">
            <BookOpen className="h-8 w-8 shrink-0 text-amber-200 drop-shadow-[0_2px_2px_#32105d]" /><span>STORY<br/>MODE</span>
          </button>
        </div>

        <button type="button" onClick={() => { sound.playDraftPick(); onOpenArena(); }} className="flex min-h-[68px] w-full items-center justify-center gap-3 rounded-[24px] border-[4px] border-[#71152e] bg-gradient-to-b from-rose-300 via-rose-500 to-red-700 px-4 py-3 font-display text-xl font-black tracking-wide text-white text-stroke-cartoon shadow-[0_6px_0_#450a0a,0_0_20px_rgba(251,113,133,.45),inset_0_3px_0_rgba(255,255,255,.5)] active:translate-y-1 active:shadow-[0_2px_0_#450a0a] sm:text-2xl">
          <Trophy className="h-8 w-8 text-amber-200 drop-shadow-[0_2px_2px_#7f1d1d]" /><span>ARENA MODES</span>
          <span className="rounded-lg border border-amber-200/80 bg-red-950/50 px-2 py-1 font-num text-[10px] text-amber-100">{progress.arena.bestEndlessWave > 0 ? `BEST WAVE ${progress.arena.bestEndlessWave}` : 'BATTLE CHALLENGES'}</span>
        </button>

        <nav className="grid grid-cols-3 gap-2 rounded-[24px] border-[3px] border-[#2a124c] bg-gradient-to-b from-fuchsia-500 via-purple-700 to-indigo-950 p-2 shadow-[0_6px_0_#100726,0_0_20px_rgba(192,132,252,.28)]">
          <button type="button" onClick={() => { sound.playClick(); onOpenCollection(); }} className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-2xl border-[2.5px] border-[#170b39] bg-gradient-to-b from-violet-300 to-purple-600 px-1.5 font-display text-xs font-black text-white text-stroke-cartoon shadow-[0_3px_0_#170b39] sm:text-sm"><BookOpen className="h-5 w-5 shrink-0 text-amber-200" />COLLECTION</button>
          <button type="button" onClick={handleDownloadClick} className={`flex min-h-[54px] items-center justify-center gap-1 rounded-2xl border-[2.5px] border-[#170b39] px-1.5 font-display text-[10px] font-black text-white text-stroke-cartoon shadow-[0_3px_0_#170b39] sm:text-xs ${offline.isStandalone ? 'bg-gradient-to-b from-emerald-300 to-green-700' : 'bg-gradient-to-b from-sky-300 to-blue-700'}`}>
            {offline.isStandalone ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <Download className="h-5 w-5 shrink-0" />}<span>{offline.isStandalone ? 'INSTALLED' : 'DOWNLOAD / OFFLINE'}</span>
          </button>
          <button type="button" onClick={() => { sound.playClick(); onOpenSettings(); }} className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-2xl border-[2.5px] border-[#170b39] bg-gradient-to-b from-emerald-300 to-emerald-700 px-1.5 font-display text-xs font-black text-white text-stroke-cartoon shadow-[0_3px_0_#170b39] sm:text-sm"><Settings className="h-5 w-5 shrink-0" />SETTINGS</button>
        </nav>
        <p className="text-center text-[10px] font-extrabold tracking-wide text-purple-100 drop-shadow-md">Draft your squad · Master your units · Defend the realms</p>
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