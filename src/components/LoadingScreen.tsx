import React from 'react';
import { Sparkles, Swords } from 'lucide-react';
import { UnitPortrait } from './UnitPortrait';

/**
 * Cartoon loading fallback used while lazy game screens are being fetched.
 * All character art comes from the approved in-game ARKANA sprite renderer.
 * The bar is intentionally indeterminate: Vite does not expose real chunk-load progress.
 */
export const LoadingScreen: React.FC = () => (
  <div className="relative h-full min-h-[100dvh] w-full overflow-hidden flex flex-col items-center justify-between px-4 py-7 text-white bg-gradient-to-b from-sky-400 via-sky-500 to-indigo-800">
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute -top-16 -left-12 h-48 w-48 rounded-full bg-white/30 blur-2xl" />
      <div className="absolute top-24 -right-12 h-56 w-56 rounded-full bg-fuchsia-300/25 blur-3xl" />
      <div className="absolute bottom-20 left-1/2 h-72 w-[130%] -translate-x-1/2 rounded-[50%] border-[18px] border-emerald-950/25 bg-gradient-to-b from-lime-300 via-emerald-700 to-indigo-950 shadow-[0_-12px_0_rgba(255,255,255,0.3)]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-indigo-950/70 to-transparent" />
      {Array.from({ length: 12 }, (_, index) => (
        <span
          key={index}
          className="absolute h-2.5 w-2.5 rotate-45 rounded-sm bg-fuchsia-200 shadow-[0_0_14px_4px_rgba(216,180,254,0.65)] animate-pulse"
          style={{ left: `${8 + ((index * 37) % 84)}%`, top: `${14 + ((index * 23) % 60)}%`, animationDelay: `${(index % 5) * 180}ms` }}
        />
      ))}
    </div>

    <header className="relative z-10 w-full max-w-md text-center">
      <div className="inline-flex flex-col items-center rounded-[28px] border-[3px] border-[#24133c] bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 px-5 py-3 shadow-[0_6px_0_#24133c,0_12px_24px_rgba(15,23,42,0.3)]">
        <span className="font-display text-5xl font-black leading-none tracking-tight text-[#fff7c2] text-stroke-lg">ARKANA</span>
        <span className="mt-1 rounded-full border-2 border-[#24133c] bg-indigo-950 px-4 py-1 font-display text-lg font-black tracking-wide text-white">SHATTERED REALMS</span>
        <div className="mt-1.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.25em] text-indigo-950">
          <Sparkles className="h-3 w-3" /> Prepare for adventure <Sparkles className="h-3 w-3" />
        </div>
      </div>
    </header>

    <main className="relative z-10 flex w-full max-w-md flex-1 flex-col items-center justify-center">
      <div className="relative mb-4 flex h-64 w-full items-end justify-center">
        <div className="absolute bottom-2 h-10 w-72 rounded-[50%] border-[4px] border-amber-950 bg-gradient-to-b from-amber-300 to-amber-700 shadow-[0_8px_0_#24133c]" />
        <div className="absolute bottom-7 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-[0.25em] text-amber-100/80">Your champions</div>
        <div className="absolute bottom-7 left-[4%] -rotate-6 drop-shadow-[0_8px_3px_rgba(15,23,42,0.4)]">
          <UnitPortrait characterId="skybow" evoLevel={2} size={116} animate />
        </div>
        <div className="absolute bottom-10 left-1/2 z-10 -translate-x-1/2 drop-shadow-[0_10px_4px_rgba(15,23,42,0.45)]">
          <UnitPortrait characterId="stoneguard" evoLevel={2} size={148} animate />
        </div>
        <div className="absolute bottom-7 right-[4%] rotate-6 drop-shadow-[0_8px_3px_rgba(15,23,42,0.4)]">
          <UnitPortrait characterId="blazeling" evoLevel={2} size={116} animate />
        </div>
        <div className="absolute right-3 top-5 rounded-2xl border-2 border-[#24133c] bg-fuchsia-600 p-2 shadow-[0_4px_0_#24133c] rotate-6">
          <Sparkles className="h-6 w-6 text-yellow-200" />
        </div>
        <div className="absolute left-3 top-12 rounded-2xl border-2 border-[#24133c] bg-sky-500 p-2 shadow-[0_4px_0_#24133c] -rotate-6">
          <Swords className="h-6 w-6 text-white" />
        </div>
      </div>

      <div className="w-full rounded-[26px] border-[3px] border-[#24133c] bg-gradient-to-b from-fuchsia-600 via-purple-700 to-indigo-950 p-4 shadow-[0_7px_0_#24133c,0_16px_28px_rgba(15,23,42,0.35)]">
        <div className="mb-3 text-center">
          <div className="font-display text-2xl font-black tracking-wide text-white text-stroke-md">LOADING...</div>
          <p className="mt-1 text-xs font-extrabold text-purple-100">Preparing your realm</p>
        </div>
        <div className="h-5 overflow-hidden rounded-full border-[3px] border-[#24133c] bg-indigo-950 p-[2px] shadow-inner">
          <div className="h-full w-2/5 animate-pulse rounded-full bg-gradient-to-r from-sky-300 via-cyan-100 to-sky-400 shadow-[0_0_14px_4px_rgba(125,211,252,0.75)]" />
        </div>
        <div className="mt-2 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
          <Sparkles className="h-3 w-3" /> Entering the Shattered Realms
        </div>
      </div>
    </main>
    <div className="relative z-10 h-4" />
  </div>
);
