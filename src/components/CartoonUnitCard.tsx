import React from 'react';
import { CharacterDef, UnitRole } from '../game/types';
import { RARITY_META } from '../game/roster';
import { UnitPortrait } from './UnitPortrait';

/**
 * Approved Reference Logo:
 * Fiery gold dark-outlined "ARKANA" with purple crystal gem perched on top
 * and a bold magenta-plum "SHATTERED REALMS" ribbon beneath.
 */
export const ArkanaEmblemLogo: React.FC<{
  compact?: boolean;
  className?: string;
}> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <div className="relative flex flex-col items-center">
        {/* Perched purple crystal gem */}
        <svg
          viewBox="0 0 40 36"
          className={`${compact ? 'w-5 h-5 -mb-2' : 'w-8 h-8 -mb-3'} relative z-10 drop-shadow-[0_3px_4px_rgba(24,16,38,0.8)]`}
          aria-hidden="true"
        >
          <polygon
            points="20,2 34,14 26,33 14,33 6,14"
            fill="url(#arkanaGemGrad)"
            stroke="#181026"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <polygon points="20,5 28,14 20,26 12,14" fill="#e9d5ff" opacity="0.55" />
          <polygon points="20,5 12,14 20,16" fill="#ffffff" opacity="0.7" />
          <defs>
            <linearGradient id="arkanaGemGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0abfc" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#581c87" />
            </linearGradient>
          </defs>
        </svg>

        {/* Bold Fiery Gold Outlined ARKANA Wordmark */}
        <div
          className={`font-black tracking-wide leading-none ${
            compact ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl'
          }`}
          style={{
            background: 'linear-gradient(180deg, #fff6a8 0%, #ffd23f 42%, #ff8c1a 78%, #d9480f 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            WebkitTextStroke: compact ? '1.6px #181026' : '2.4px #181026',
            filter: 'drop-shadow(0 4px 0 #181026) drop-shadow(0 6px 12px rgba(24,16,38,0.55))',
          }}
        >
          ARKANA
        </div>

        {/* Plum-Magenta SHATTERED REALMS Ribbon */}
        <div
          className={`relative -mt-0.5 rounded-full border-[2.5px] border-[#181026] bg-gradient-to-b from-[#6b215c] via-[#4a1545] to-[#2e0b2e] shadow-[0_3px_0_#181026] ${
            compact ? 'px-3 py-0.5' : 'px-4 py-1'
          }`}
        >
          <span
            className={`block font-black uppercase tracking-[0.2em] text-[#fce7f3] text-stroke-cartoon ${
              compact ? 'text-[8px] sm:text-[9px]' : 'text-[10px] sm:text-xs'
            }`}
          >
            SHATTERED REALMS
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Crisp dark-outlined 2D cartoon SVG icons for each unit role
 * matching the approved reference (Shield, Crosshair, Sword, Plus, Flame, Cog).
 */
export const RoleCartoonIcon: React.FC<{
  role: UnitRole | string;
  className?: string;
}> = ({ role, className = 'w-4 h-4' }) => {
  switch (role.toLowerCase()) {
    case 'tank':
    case 'frontline':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 2.5L20 5.5V12C20 16.8 16.4 20.5 12 22C7.6 20.5 4 16.8 4 12V5.5L12 2.5Z"
            fill="#2563eb"
            stroke="#0d0b14"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M12 5.2L17.2 7.2V12C17.2 15.2 14.8 17.8 12 19V5.2Z"
            fill="#e0f2fe"
          />
        </svg>
      );
    case 'archer':
    case 'ranged':
    case 'sniper':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.4" fill="#ffffff" stroke="#0d0b14" strokeWidth="2.8" />
          <circle cx="12" cy="12" r="2.8" fill="#0d0b14" />
          <path
            d="M12 1.8V6.2M12 17.8V22.2M1.8 12H6.2M17.8 12H22.2"
            stroke="#0d0b14"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'healer':
    case 'support':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M9 3H15V9H21V15H15V21H9V15H3V9H9V3Z"
            fill="#4ade80"
            stroke="#0d0b14"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="10.4" y="5.2" width="3.2" height="3.6" rx="1" fill="#dcfce7" />
        </svg>
      );
    case 'mage':
    case 'summoner':
    case 'flying':
    case 'swarm':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M19.5 4.5L13 6L7.5 11.5L12.5 16.5L18 11L19.5 4.5Z"
            fill="#fb923c"
            stroke="#0d0b14"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 10.5L13.5 17.5M4.5 19.5L8.5 15.5"
            stroke="#0d0b14"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'engineer':
    case 'melee':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M19.5 4.5L14 5.5L7.5 12L12 16.5L18.5 10L19.5 4.5Z"
            fill="#e2e8f0"
            stroke="#0d0b14"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 11L13 17.5M4.5 19.5L8.5 15.5"
            stroke="#38bdf8"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M6.5 11L13 17.5M4.5 19.5L8.5 15.5"
            stroke="#0d0b14"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

/** 3 Golden Diamond Pips perched along the top rim of unit cards (reference style) */
export const GoldDiamondsBar: React.FC<{
  filled?: number;
  total?: number;
  size?: 'sm' | 'md';
  className?: string;
}> = ({ filled = 3, total = 3, size = 'md', className = '' }) => {
  const dim = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  return (
    <div className={`inline-flex items-center gap-0.5 ${className}`} aria-hidden="true">
      {Array.from({ length: total }).map((_, idx) => {
        const isLit = idx < filled;
        return (
          <svg
            key={idx}
            viewBox="0 0 20 20"
            className={`${dim} drop-shadow-[0_1.5px_0_rgba(24,16,38,0.85)]`}
          >
            <polygon
              points="10,1.5 18.5,10 10,18.5 1.5,10"
              fill={isLit ? '#ffd83d' : '#475569'}
              stroke="#181026"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {isLit && <polygon points="10,4 14.5,10 10,10" fill="#fffbeb" opacity="0.8" />}
          </svg>
        );
      })}
    </div>
  );
};

/** Blue 5-point cartoon star badge in the top-right corner of unit cards */
export const StarLevelBadge: React.FC<{
  value: string | number;
  size?: 'sm' | 'md';
  color?: 'blue' | 'gold' | 'green';
  className?: string;
}> = ({ value, size = 'md', color = 'blue', className = '' }) => {
  const fill =
    color === 'gold' ? '#fbbf24' : color === 'green' ? '#22c55e' : '#3b82f6';
  const hi =
    color === 'gold' ? '#fef08a' : color === 'green' ? '#86efac' : '#93c5fd';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'
      } ${className}`}
    >
      <svg
        viewBox="0 0 40 40"
        className="w-full h-full drop-shadow-[0_2px_0_rgba(24,16,38,0.75)]"
        aria-hidden="true"
      >
        <polygon
          points="20,2 25.4,13.2 37.8,14.8 28.6,23.5 31,35.8 20,29.8 9,35.8 11.4,23.5 2.2,14.8 14.6,13.2"
          fill={fill}
          stroke="#181026"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <polygon
          points="20,5.5 24,13.6 15,15.5"
          fill={hi}
          opacity="0.65"
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-black text-white text-stroke-cartoon leading-none ${
          size === 'sm' ? 'text-[10px]' : 'text-xs'
        }`}
      >
        {value}
      </span>
    </div>
  );
};

export interface CartoonUnitCardProps {
  char: CharacterDef;
  evoLevel?: number;
  /** Number shown inside the top-right blue star badge (e.g., squad count or level) */
  badgeValue?: string | number;
  /** Lit count of the 3 top golden diamonds (default: derived from rarity/evo) */
  diamonds?: number;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  portraitSize?: number;
  animatePortrait?: boolean;
  onClick?: () => void;
  footerExtra?: React.ReactNode;
  className?: string;
}

/**
 * Collectible 2D Cartoon Unit Card matching the approved ARKANA Style Guide (No Health Bars):
 * - Silver (Common), Royal Blue (Rare), Royal Purple (Epic), Radiant Gold (Legendary)
 * - Thick smooth black outline (#0d0b14) + crisp white inner highlight rim
 * - Top 3 golden diamond pips + top-right blue star badge
 * - Large centered 2D cartoon unit sprite
 * - Bold white black-outlined unit name
 * - Crisp Role badge with simple bold cartoon class icon
 * - Bottom darker rarity band ("Common" / "Rare" / "Epic" / "Legendary")
 */
export const CartoonUnitCard: React.FC<CartoonUnitCardProps> = ({
  char,
  evoLevel = 1,
  badgeValue,
  diamonds,
  selected = false,
  disabled = false,
  compact = false,
  portraitSize,
  animatePortrait = false,
  onClick,
  footerExtra,
  className = '',
}) => {
  const rarity = RARITY_META[char.rarity];
  const isLegendary = char.rarity === 'legendary';
  const isEpic = char.rarity === 'epic';

  const litDiamonds =
    diamonds ??
    (char.rarity === 'legendary'
      ? 3
      : char.rarity === 'epic'
        ? 3
        : char.rarity === 'rare'
          ? 2
          : 1);

  const starText = badgeValue ?? `×${char.baseQuantity}`;
  const roleLabel = char.role;

  const pSize = portraitSize ?? (compact ? 76 : 94);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`group relative flex flex-col items-center text-center rounded-[20px] border-[3.5px] border-[#0d0b14] bg-gradient-to-b ${rarity.cardBodyGradient} transition-all duration-150 ${
        selected
          ? 'ring-4 ring-[#4ade80] -translate-y-1 shadow-[0_6px_0_#0d0b14,0_0_24px_rgba(74,222,128,0.65)]'
          : `${rarity.glowShadow} hover:-translate-y-1 active:translate-y-0.5`
      } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${
        compact ? 'pt-3 pb-2 px-1.5' : 'pt-4 pb-2.5 px-2'
      } ${className}`}
    >
      {/* Crisp white inner specular rim matching the reference cards */}
      <div
        className="pointer-events-none absolute inset-[2px] rounded-[16px] border-[2px] border-white/55"
        aria-hidden="true"
      />

      {/* Legendary Sunburst Rays + Animated Gleam */}
      {isLegendary && (
        <div
          className="pointer-events-none absolute inset-[3px] rounded-[15px] overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background:
                'repeating-conic-gradient(from 0deg at 50% 42%, rgba(255,255,255,0.55) 0deg 15deg, transparent 15deg 30deg)',
            }}
          />
          <div className="animate-legendary-gleam absolute -inset-y-6 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
        </div>
      )}

      {/* Subtle bright radiant radial aura behind the character */}
      <div
        className="pointer-events-none absolute top-[14%] left-1/2 -translate-x-1/2 w-[82%] aspect-square rounded-full bg-white/35 blur-md"
        aria-hidden="true"
      />

      {/* Top-edge 3 Golden Diamonds */}
      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20">
        <GoldDiamondsBar filled={litDiamonds} size={compact ? 'sm' : 'md'} />
      </div>

      {/* Top-left Selected Green Checkmark Badge */}
      {selected && (
        <div className="absolute -top-2 -left-2 z-20 w-7 h-7 rounded-full border-[2.5px] border-[#181026] bg-[#22c55e] flex items-center justify-center shadow-[0_2px_0_#181026]">
          <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
            <path
              d="M4 10.5L8.2 14.5L16 6"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Top-right Blue 5-Point Star Badge */}
      <div className="absolute -top-2.5 -right-2 z-20">
        <StarLevelBadge
          value={starText}
          size={compact ? 'sm' : 'md'}
          color={isLegendary ? 'blue' : 'blue'}
        />
      </div>

      {/* Character 2D Cartoon Portrait */}
      <div className="relative z-10 flex items-center justify-center my-0.5 transition-transform duration-150 group-hover:scale-105">
        <UnitPortrait
          characterId={char.id}
          evoLevel={evoLevel}
          size={pSize}
          animate={animatePortrait}
          className="drop-shadow-[0_4px_2px_rgba(24,16,38,0.35)]"
        />
      </div>

      {/* Bold White Dark-Outlined Unit Name */}
      <div
        className={`relative z-10 w-full font-display font-black text-white text-stroke-cartoon leading-[1.12] whitespace-normal break-words min-h-[2.2em] flex items-center justify-center px-0.5 ${
          compact ? 'text-[12px] sm:text-[13px]' : 'text-[13px] sm:text-[15px]'
        }`}
      >
        {char.name}
      </div>

      {/* Crisp Role Pill with Simple & Bold Cartoon Class Icon */}
      <div
        className={`relative z-10 mt-1 inline-flex items-center justify-center gap-1 rounded-full border-[2px] border-[#0d0b14] bg-[#0d0b14]/35 px-2 py-0.5 ${
          compact ? 'text-[10px]' : 'text-[11px]'
        }`}
      >
        <RoleCartoonIcon role={char.role} className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span className="font-extrabold text-white text-stroke-cartoon tracking-tight">
          {roleLabel}
        </span>
      </div>

      {/* Zero health bars or stat clutter inside unit cards (Style Guide: No Health Bars) */}
      {footerExtra && <div className="relative z-10 mt-1.5 w-full">{footerExtra}</div>}

      {/* Bottom Rarity Capsule Ribbon */}
      <div
        className={`relative z-10 mt-1.5 w-full rounded-xl border-[2px] border-[#0d0b14] ${rarity.ribbonBg} ${rarity.ribbonText} py-0.5 font-black uppercase tracking-wider text-stroke-cartoon shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] ${
          compact ? 'text-[9px]' : 'text-[10px]'
        }`}
      >
        {rarity.label}
      </div>

      {/* Subtle corner sparkles for Epic / Legendary */}
      {(isLegendary || isEpic) && (
        <svg
          viewBox="0 0 20 20"
          className="pointer-events-none absolute top-7 left-2 w-3.5 h-3.5 z-10 opacity-90"
          aria-hidden="true"
        >
          <path
            d="M10 1L12.3 7.7L19 10L12.3 12.3L10 19L7.7 12.3L1 10L7.7 7.7L10 1Z"
            fill={isLegendary ? '#fffbeb' : '#f5d0fe'}
            stroke="#181026"
            strokeWidth="1.4"
          />
        </svg>
      )}
    </button>
  );
};
