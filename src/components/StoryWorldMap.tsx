import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Crown,
  Flame,
  HelpCircle,
  Hourglass,
  Lock,
  Maximize2,
  Shield,
  Skull,
  Sparkles,
  Swords,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import worldMapArtwork from '../assets/images/arkana_fantasy_world_map_1796749646371.jpg';
import { sound } from '../game/sound';
import {
  getBattlesForRegion,
  isBattleUnlocked,
  isRegionUnlocked,
  STORY_BATTLES,
  STORY_BATTLE_MAP,
  STORY_REGIONS,
} from '../game/storyCampaign';
import { StoryBattleNode, StoryRegion, StoryRegionId } from '../game/types';
import { UnitPortrait } from './UnitPortrait';

export interface MapCameraTarget {
  xPct: number;
  yPct: number;
  zoom: number;
  nonce: number;
}

interface StoryWorldMapProps {
  completedIds: string[];
  completedRegionIds: StoryRegionId[];
  nextBattle: StoryBattleNode;
  selectedRegionId: StoryRegionId;
  cameraTarget: MapCameraTarget | null;
  onSelectBattle: (battle: StoryBattleNode) => void;
  onSelectLockedSecret: (battle: StoryBattleNode) => void;
  onSelectRegion: (region: StoryRegion) => void;
}

const WORLD_W = 1600;
const WORLD_H = 900;
const MIN_ZOOM = 0.62;
const MAX_ZOOM = 2.65;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const StoryWorldMap: React.FC<StoryWorldMapProps> = ({
  completedIds,
  completedRegionIds,
  nextBattle,
  selectedRegionId,
  cameraTarget,
  onSelectBattle,
  onSelectLockedSecret,
  onSelectRegion,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [viewportSize, setViewportSize] = useState({ w: 960, h: 600 });
  const [cam, setCam] = useState<{ x: number; y: number; zoom: number }>({
    x: 0,
    y: 0,
    zoom: 1.25,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [smoothTransition, setSmoothTransition] = useState(true);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  const clampCamera = useCallback(
    (x: number, y: number, zoom: number, vw = viewportSize.w, vh = viewportSize.h) => {
      const z = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
      const scaledW = WORLD_W * z;
      const scaledH = WORLD_H * z;
      const padX = Math.max(90, vw * 0.14);
      const padY = Math.max(80, vh * 0.14);

      const cx =
        scaledW <= vw
          ? (vw - scaledW) / 2
          : clamp(x, vw - scaledW - padX, padX);
      const cy =
        scaledH <= vh
          ? (vh - scaledH) / 2
          : clamp(y, vh - scaledH - padY, padY);
      return { x: cx, y: cy, zoom: z };
    },
    [viewportSize.w, viewportSize.h]
  );

  const focusPoint = useCallback(
    (xPct: number, yPct: number, zoom: number, animate = true) => {
      const vw = viewportRef.current?.clientWidth || viewportSize.w;
      const vh = viewportRef.current?.clientHeight || viewportSize.h;
      const z = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
      const worldX = (xPct / 100) * WORLD_W;
      const worldY = (yPct / 100) * WORLD_H;
      const tx = vw / 2 - worldX * z;
      const ty = vh / 2 - worldY * z;
      setSmoothTransition(animate);
      setCam(clampCamera(tx, ty, z, vw, vh));
    },
    [clampCamera, viewportSize.w, viewportSize.h]
  );

  // Track viewport resize & initialize camera on next playable battle
  const didInitRef = useRef(false);
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
        if (!didInitRef.current) {
          didInitRef.current = true;
          const isNarrow = rect.width < 640;
          const initialZoom = isNarrow ? 1.05 : 1.32;
          const worldX = (nextBattle.mapX / 100) * WORLD_W;
          const worldY = (nextBattle.mapY / 100) * WORLD_H;
          const tx = rect.width / 2 - worldX * initialZoom;
          const ty = rect.height / 2 - worldY * initialZoom;
          setSmoothTransition(false);
          setCam({
            x: clamp(tx, rect.width - WORLD_W * initialZoom - 100, 100),
            y: clamp(ty, rect.height - WORLD_H * initialZoom - 90, 90),
            zoom: initialZoom,
          });
        }
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [nextBattle.mapX, nextBattle.mapY]);

  // Respond to external camera focus requests (Region tabs / Next Battle button)
  useEffect(() => {
    if (!cameraTarget) return;
    const isNarrow = viewportSize.w < 640;
    const adjustedZoom = isNarrow
      ? Math.min(cameraTarget.zoom, 1.35)
      : Math.min(cameraTarget.zoom, 1.75);
    focusPoint(cameraTarget.xPct, cameraTarget.yPct, adjustedZoom, true);
  }, [cameraTarget, focusPoint, viewportSize.w]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: cam.x,
      originY: cam.y,
      moved: false,
    };
    setSmoothTransition(false);
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) {
      dragRef.current.moved = true;
    }
    setCam((prev) =>
      clampCamera(dragRef.current.originX + dx, dragRef.current.originY + dy, prev.zoom)
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      setIsDragging(false);
    }
  };

  const zoomAtCenter = (delta: number) => {
    sound.playClick();
    setSmoothTransition(true);
    setCam((prev) => {
      const nextZoom = clamp(prev.zoom + delta, MIN_ZOOM, MAX_ZOOM);
      const ratio = nextZoom / prev.zoom;
      const cx = viewportSize.w / 2;
      const cy = viewportSize.h / 2;
      const nx = cx - (cx - prev.x) * ratio;
      const ny = cy - (cy - prev.y) * ratio;
      return clampCamera(nx, ny, nextZoom);
    });
  };

  const fitFullWorld = () => {
    sound.playClick();
    const fitZoom = clamp(
      Math.min(viewportSize.w / WORLD_W, viewportSize.h / WORLD_H) * 0.98,
      MIN_ZOOM,
      1.3
    );
    focusPoint(50, 50, fitZoom, true);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.16 : -0.16;
    setSmoothTransition(false);
    setCam((prev) => {
      const nextZoom = clamp(prev.zoom + delta, MIN_ZOOM, MAX_ZOOM);
      const rect = viewportRef.current?.getBoundingClientRect();
      const px = rect ? e.clientX - rect.left : viewportSize.w / 2;
      const py = rect ? e.clientY - rect.top : viewportSize.h / 2;
      const ratio = nextZoom / prev.zoom;
      return clampCamera(px - (px - prev.x) * ratio, py - (py - prev.y) * ratio, nextZoom);
    });
  };

  // Precompute road & secret-trail SVG curve paths between connected stages
  const roadSegments = useMemo(() => {
    return STORY_BATTLES.filter((b) => Boolean(b.pathFromId)).map((node) => {
      const parent = node.pathFromId ? STORY_BATTLE_MAP[node.pathFromId] : null;
      if (!parent) return null;
      const x1 = parent.mapX;
      const y1 = parent.mapY;
      const x2 = node.mapX;
      const y2 = node.mapY;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      // Slight gentle curve perpendicular to the segment
      const curve = node.isSecret ? 3.2 : node.isBonus ? -2.6 : 1.6;
      const len = Math.hypot(dx, dy) || 1;
      const cx = mx + (-dy / len) * curve;
      const cy = my + (dx / len) * curve;

      const unlocked = isBattleUnlocked(node.id, completedIds);
      const completed = completedIds.includes(node.id);
      const parentDone = completedIds.includes(parent.id);

      return {
        id: `${parent.id}_${node.id}`,
        d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
        isSecret: Boolean(node.isSecret),
        isBonus: Boolean(node.isBonus),
        unlocked,
        completed,
        parentDone,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [completedIds]);

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={`relative flex-1 w-full overflow-hidden select-none touch-none bg-gradient-to-b from-sky-900 via-sky-800 to-indigo-950 ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Interactive Pan/Zoom World Layer */}
      <div
        style={{
          width: WORLD_W,
          height: WORLD_H,
          transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.zoom})`,
          transformOrigin: '0 0',
        }}
        className={`relative ${smoothTransition ? 'transition-transform duration-500 ease-out' : ''}`}
      >
        {/* 1. Bespoke Fantasy World Map Artwork with Procedural SVG Fallback */}
        {!imgFailed ? (
          <img
            src={worldMapArtwork}
            alt="Arkana: The Shattered Realms Fantasy World Map"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          />
        ) : (
          <svg
            viewBox="0 0 1600 900"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="oceanBg" cx="50%" cy="50%" r="70%">
                <stop offset="0%" stopColor="#0ea5e9" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </radialGradient>
            </defs>
            <rect width="1600" height="900" fill="url(#oceanBg)" />
            <ellipse cx="290" cy="650" rx="230" ry="170" fill="#4ade80" stroke="#14532d" strokeWidth="6" />
            <ellipse cx="560" cy="520" rx="210" ry="155" fill="#16a34a" stroke="#14532d" strokeWidth="6" />
            <ellipse cx="790" cy="730" rx="185" ry="110" fill="#0f766e" stroke="#134e4a" strokeWidth="6" />
            <ellipse cx="1180" cy="670" rx="220" ry="165" fill="#f59e0b" stroke="#78350f" strokeWidth="6" />
            <ellipse cx="1410" cy="460" rx="165" ry="190" fill="#991b1b" stroke="#450a0a" strokeWidth="6" />
            <ellipse cx="380" cy="240" rx="240" ry="135" fill="#e0f2fe" stroke="#0369a1" strokeWidth="6" />
            <ellipse cx="1230" cy="220" rx="180" ry="110" fill="#38bdf8" stroke="#1d4ed8" strokeWidth="6" />
            <ellipse cx="870" cy="180" rx="170" ry="115" fill="#581c87" stroke="#3b0764" strokeWidth="6" />
          </svg>
        )}

        {/* Soft atmospheric edge vignette so markers & ribbons pop cleanly */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(15,23,42,0) 62%, rgba(15,23,42,0.34) 100%)',
          }}
        />

        {/* 2. Connected Adventure Roads & Secret Trails SVG Overlay */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {roadSegments.map((seg) => {
            if (seg.isSecret) {
              return (
                <g key={seg.id}>
                  <path
                    d={seg.d}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={seg.unlocked ? '0.68' : '0.45'}
                    strokeDasharray="1.1 1.1"
                    strokeLinecap="round"
                    opacity={seg.unlocked ? 0.85 : 0.4}
                  />
                  <path
                    d={seg.d}
                    fill="none"
                    stroke={seg.completed ? '#34d399' : '#e879f9'}
                    strokeWidth={seg.unlocked ? '0.38' : '0.24'}
                    strokeDasharray="1.1 1.1"
                    strokeLinecap="round"
                    opacity={seg.unlocked ? 0.95 : 0.45}
                  />
                </g>
              );
            }

            return (
              <g key={seg.id}>
                <path
                  d={seg.d}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth={seg.isBonus ? '0.65' : '0.95'}
                  strokeLinecap="round"
                  strokeDasharray={seg.unlocked ? undefined : '1.2 1.2'}
                  opacity={seg.unlocked ? 0.82 : 0.48}
                />
                <path
                  d={seg.d}
                  fill="none"
                  stroke={
                    seg.completed
                      ? '#4ade80'
                      : seg.unlocked
                      ? seg.isBonus
                        ? '#38bdf8'
                        : '#fde047'
                      : '#94a3b8'
                  }
                  strokeWidth={seg.isBonus ? '0.36' : '0.52'}
                  strokeLinecap="round"
                  strokeDasharray={seg.unlocked ? (seg.isBonus ? '1.3 0.9' : undefined) : '1.2 1.2'}
                  opacity={seg.unlocked ? 0.95 : 0.55}
                />
              </g>
            );
          })}
        </svg>

        {/* 3. Interactive Region Banner Plaques */}
        {STORY_REGIONS.map((region) => {
          const unlocked = isRegionUnlocked(region.id, completedIds);
          const cleared = completedRegionIds.includes(region.id);
          const rBattles = getBattlesForRegion(region.id);
          const rDone = rBattles.filter((b) => completedIds.includes(b.id)).length;
          const isSelected = selectedRegionId === region.id;

          return (
            <button
              key={region.id}
              type="button"
              onClick={() => {
                sound.playClick();
                onSelectRegion(region);
              }}
              style={{
                left: `${region.focusX}%`,
                top: `${Math.max(5.5, region.focusY - 12.5)}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 px-3 py-1 rounded-xl border-2 shadow-[0_4px_0_rgba(15,23,42,0.55)] transition-transform hover:scale-105 cursor-pointer flex items-center gap-1.5 ${
                cleared
                  ? 'bg-emerald-900/92 border-emerald-300 text-emerald-100'
                  : isSelected
                  ? 'bg-amber-400 border-slate-950 text-slate-950'
                  : unlocked
                  ? 'bg-slate-950/88 border-amber-300/80 text-white'
                  : 'bg-slate-900/78 border-slate-600 text-slate-300'
              }`}
            >
              {!unlocked ? (
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              ) : cleared ? (
                <Check className="w-3.5 h-3.5 text-emerald-300 stroke-[3] shrink-0" />
              ) : (
                <Compass className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-slate-950' : 'text-amber-300'}`} />
              )}
              <span className="font-display font-bold text-xs tracking-wide whitespace-nowrap">
                {region.name}
              </span>
              <span
                className={`text-[10px] font-num font-extrabold px-1.5 py-0.5 rounded-md ${
                  isSelected
                    ? 'bg-slate-950/15 text-slate-950'
                    : cleared
                    ? 'bg-emerald-500/30 text-emerald-200'
                    : 'bg-white/12 text-amber-200'
                }`}
              >
                {rDone}/{rBattles.length}
              </span>
            </button>
          );
        })}

        {/* 4. All 39 Interactive Stage, Boss, Bonus Challenge & Secret Markers */}
        {STORY_BATTLES.map((battle) => {
          const completed = completedIds.includes(battle.id);
          const unlocked = isBattleUnlocked(battle.id, completedIds);
          const isNext = nextBattle.id === battle.id && !completed;
          const isMajorBoss = battle.stageKind === 'region_boss' || battle.stageKind === 'chapter_boss';
          const isMiniBoss = battle.stageKind === 'mini_boss';
          const isSecret = Boolean(battle.isSecret);
          const isChallenge = battle.stageKind === 'challenge';

          // Render locked secret stages as clickable mystery relic markers showing the unlock hint
          if (isSecret && !unlocked) {
            return (
              <div
                key={battle.id}
                style={{ left: `${battle.mapX}%`, top: `${battle.mapY}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-15 flex flex-col items-center"
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onSelectLockedSecret(battle);
                  }}
                  title={battle.secretHint ?? 'Hidden Secret Stage'}
                  className="h-10 w-10 rounded-full bg-purple-950/88 border-2 border-fuchsia-400/75 text-fuchsia-200 flex items-center justify-center shadow-[0_0_16px_rgba(217,70,239,0.55)] hover:scale-110 transition-transform cursor-pointer animate-pulse"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>
                <span className="mt-0.5 px-1.5 py-0.5 rounded-md bg-purple-950/85 border border-fuchsia-400/50 text-[9px] font-extrabold uppercase tracking-wider text-fuchsia-200 whitespace-nowrap">
                  Secret ?
                </span>
              </div>
            );
          }

          return (
            <div
              key={battle.id}
              style={{ left: `${battle.mapX}%`, top: `${battle.mapY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${
                isNext ? 'z-30' : isMajorBoss ? 'z-25' : 'z-20'
              }`}
            >
              {isNext && (
                <div className="mb-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 border-2 border-slate-950 font-display font-bold text-[10px] uppercase tracking-wider shadow-md animate-bounce whitespace-nowrap">
                  Next Battle
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!unlocked) {
                    sound.playClick();
                    return;
                  }
                  sound.playDraftPick();
                  onSelectBattle(battle);
                }}
                disabled={!unlocked}
                className={`group relative flex flex-col items-center transition-transform duration-150 ${
                  unlocked
                    ? 'cursor-pointer hover:scale-110 active:scale-95'
                    : 'cursor-not-allowed opacity-75'
                }`}
              >
                {/* Pulsing halo for Bosses & Next Stage */}
                {(isMajorBoss || isNext || isSecret) && unlocked && !completed && (
                  <span
                    className={`absolute inset-0 -m-1.5 rounded-full animate-ping opacity-35 pointer-events-none ${
                      isSecret
                        ? 'bg-fuchsia-400'
                        : isMajorBoss
                        ? 'bg-rose-500'
                        : 'bg-amber-300'
                    }`}
                  />
                )}

                {/* Medallion Body */}
                <div
                  className={`relative border-[3px] border-slate-950 flex items-center justify-center shadow-[0_5px_0_rgba(15,23,42,0.65)] ${
                    isMajorBoss
                      ? 'w-16 h-16 rounded-2xl'
                      : isMiniBoss
                      ? 'w-13 h-13 rounded-2xl'
                      : isSecret
                      ? 'w-12 h-12 rounded-2xl'
                      : 'w-11 h-11 rounded-full'
                  } ${
                    completed
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-600'
                      : isNext
                      ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 ring-4 ring-yellow-200/90'
                      : !unlocked
                      ? 'bg-gradient-to-b from-slate-600 to-slate-800'
                      : isSecret
                      ? 'bg-gradient-to-b from-fuchsia-500 via-purple-600 to-indigo-800'
                      : isMajorBoss
                      ? 'bg-gradient-to-b from-rose-500 via-red-600 to-red-900'
                      : isMiniBoss
                      ? 'bg-gradient-to-b from-orange-500 to-rose-700'
                      : isChallenge
                      ? 'bg-gradient-to-b from-cyan-400 via-sky-500 to-indigo-600'
                      : 'bg-gradient-to-b from-sky-400 to-blue-600'
                  }`}
                >
                  {!unlocked ? (
                    <Lock className="w-4 h-4 text-slate-300" />
                  ) : isMajorBoss || isMiniBoss || isSecret ? (
                    <UnitPortrait
                      characterId={battle.bossEntity?.characterId ?? battle.commanderPortraitId}
                      evoLevel={battle.bossEntity?.evoLevel ?? battle.commanderPortraitEvo}
                      size={isMajorBoss ? 56 : 44}
                    />
                  ) : isChallenge ? (
                    renderChallengeIcon(battle.challenge?.mode)
                  ) : (
                    <Swords className="w-5 h-5 text-white drop-shadow" />
                  )}

                  {/* Corner Status / Rank Emblem */}
                  <div
                    className={`absolute -top-2 -right-2 h-6 w-6 rounded-full border-2 border-slate-950 flex items-center justify-center shadow ${
                      completed
                        ? 'bg-emerald-500 text-white'
                        : isMajorBoss
                        ? 'bg-amber-400 text-slate-950'
                        : isSecret
                        ? 'bg-fuchsia-400 text-slate-950'
                        : isMiniBoss
                        ? 'bg-rose-600 text-white'
                        : isChallenge
                        ? 'bg-amber-300 text-slate-950'
                        : 'bg-slate-900 text-amber-300'
                    }`}
                  >
                    {completed ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : isMajorBoss ? (
                      <Crown className="w-3.5 h-3.5" />
                    ) : isSecret ? (
                      <Sparkles className="w-3.5 h-3.5" />
                    ) : isMiniBoss ? (
                      <Skull className="w-3.5 h-3.5" />
                    ) : isChallenge ? (
                      <Flame className="w-3.5 h-3.5" />
                    ) : (
                      <span className="font-num font-extrabold text-[10px]">{battle.indexInRegion}</span>
                    )}
                  </div>
                </div>

                {/* Compact Nameplate (always visible for Bosses/Next/Secret; compact tag for others) */}
                <div
                  className={`mt-1 px-2 py-0.5 rounded-lg border text-center shadow-md max-w-[130px] ${
                    isMajorBoss
                      ? 'bg-rose-950/92 border-amber-400 text-amber-200'
                      : isSecret
                      ? 'bg-purple-950/92 border-fuchsia-400 text-fuchsia-200'
                      : isNext
                      ? 'bg-slate-950/92 border-amber-400 text-amber-200'
                      : 'bg-slate-950/84 border-slate-700 text-white'
                  }`}
                >
                  <div className="font-display font-bold text-[10px] leading-tight truncate">
                    {isMajorBoss
                      ? `BOSS: ${battle.bossEntity?.name ?? battle.commanderName}`
                      : isSecret
                      ? `★ ${battle.title}`
                      : battle.title}
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Floating Map Navigation Controls (Zoom + / - / Full Map / Center on Next Battle) */}
      <div className="absolute right-3 bottom-3 z-30 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => zoomAtCenter(0.28)}
          aria-label="Zoom in map"
          className="h-10 w-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-white border-2 border-slate-600 shadow-lg flex items-center justify-center cursor-pointer"
        >
          <ZoomIn className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => zoomAtCenter(-0.28)}
          aria-label="Zoom out map"
          className="h-10 w-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-white border-2 border-slate-600 shadow-lg flex items-center justify-center cursor-pointer"
        >
          <ZoomOut className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={fitFullWorld}
          aria-label="View full world map"
          title="Full World View"
          className="h-10 w-10 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-amber-300 border-2 border-slate-600 shadow-lg flex items-center justify-center cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Subtle Drag-to-Explore Map Tip */}
      <div className="absolute left-3 bottom-3 z-20 pointer-events-none hidden sm:flex items-center gap-1.5 bg-slate-950/75 border border-slate-700/80 text-slate-200 px-2.5 py-1 rounded-xl text-[11px] font-bold backdrop-blur-xs">
        <Compass className="w-3.5 h-3.5 text-amber-300" />
        <span>Drag to explore · Scroll or tap +/- to zoom</span>
      </div>
    </div>
  );
};

function renderChallengeIcon(mode?: string) {
  switch (mode) {
    case 'time_challenge':
      return <Hourglass className="w-5 h-5 text-white drop-shadow" />;
    case 'survival':
      return <Shield className="w-5 h-5 text-white drop-shadow" />;
    case 'treasure':
      return <Crown className="w-5 h-5 text-amber-200 drop-shadow" />;
    case 'guardian_trial':
      return <Skull className="w-5 h-5 text-white drop-shadow" />;
    default:
      return <Flame className="w-5 h-5 text-white drop-shadow" />;
  }
}
