import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Check, Coins, Gem, Sparkles } from 'lucide-react';
import { PlayerProgress, CosmeticId, ShopCosmeticCategory, ShopCosmeticId } from '../game/types';
import { sound } from '../game/sound';
import { UnitPortrait } from './UnitPortrait';

type ShopItem = {
  id: CosmeticId | ShopCosmeticId | 'mastery_xp_token';
  slot?: ShopCosmeticCategory;
  name: string;
  description: string;
  currency: 'gold' | 'gems';
  price: number;
  accent: string;
  portraitCharacterId?: string;
};

const ITEMS: ShopItem[] = [
  { id: 'royal_gilded', name: 'Sovereign Gold Aura', description: 'Golden royal rings and shimmering gilded motes around your army.', currency: 'gold', price: 650, accent: 'from-amber-300 to-yellow-600' },
  { id: 'verdant_warden', name: 'Emerald Grove Aura', description: 'Glowing forest rings and verdant spore sparkles around your army.', currency: 'gold', price: 850, accent: 'from-lime-300 to-emerald-700' },
  { id: 'volcanic_ember', name: 'Ashen Ember Aura', description: 'Molten rings and rising volcanic sparks around your army.', currency: 'gold', price: 1000, accent: 'from-orange-400 to-red-700' },
  { id: 'glacial_frost', name: 'Glacial Aurora Aura', description: 'Crystalline frost halos and cyan snow-glint around your army.', currency: 'gems', price: 90, accent: 'from-cyan-200 to-blue-700' },
  { id: 'void_astral', name: 'Astral Void Aura', description: 'Orbiting amethyst starlight halos around your army.', currency: 'gems', price: 140, accent: 'from-violet-300 to-fuchsia-700' },
  { id: 'sapphire_tide', name: 'Sapphire Tide Aura', description: 'Deep-blue rings with bright, playful water-sparkle motes around your army.', currency: 'gold', price: 650, accent: 'from-sky-300 to-blue-700' },
  { id: 'rose_quartz', name: 'Rose Quartz Aura', description: 'Soft rose-pink rings with shimmering petal-coloured sparkles.', currency: 'gold', price: 850, accent: 'from-pink-300 to-rose-700' },
  { id: 'sunpetal', name: 'Sunpetal Aura', description: 'Warm golden-orange rings with cheerful sunny sparkles.', currency: 'gold', price: 1000, accent: 'from-yellow-200 to-amber-600' },
  { id: 'prismatic_dream', name: 'Prismatic Dream Aura', description: 'Bright lilac rings with magical pink and violet glimmers.', currency: 'gems', price: 90, accent: 'from-fuchsia-300 to-purple-700' },
  { id: 'stormlight', name: 'Stormlight Aura', description: 'Electric sky-blue rings with crisp icy-white sparkles.', currency: 'gems', price: 140, accent: 'from-cyan-200 to-blue-800' },
  { id: 'mastery_xp_token', name: 'Mastery XP Token', description: 'Adds 100 Mastery XP to your token bank. Assign it to any character in Collection.', currency: 'gems', price: 60, accent: 'from-fuchsia-300 to-violet-700' },
  { id: 'frame_royal', slot: 'profile_frame', name: 'Royal Crest Frame', description: 'A gilded profile frame for your Commander badge.', currency: 'gold', price: 420, accent: 'from-amber-300 to-yellow-700' },
  { id: 'frame_verdant', slot: 'profile_frame', name: 'Verdant Frame', description: 'An emerald profile frame inspired by the Whispering Wilds.', currency: 'gold', price: 480, accent: 'from-emerald-300 to-green-800' },
  { id: 'frame_astral', slot: 'profile_frame', name: 'Astral Frame', description: 'An exclusive amethyst profile frame from the Astral Rift.', currency: 'gems', price: 70, accent: 'from-violet-300 to-fuchsia-800' },
  { id: 'banner_kingdoms', slot: 'player_banner', name: 'Kingdoms Banner', description: 'A royal blue and gold Commander banner.', currency: 'gold', price: 550, accent: 'from-blue-400 to-amber-500' },
  { id: 'banner_astral', slot: 'player_banner', name: 'Astral Banner', description: 'An exclusive cosmic Commander banner.', currency: 'gems', price: 100, accent: 'from-indigo-400 to-fuchsia-700' },
  { id: 'victory_crown', slot: 'victory_animation', name: 'Crownflare Victory', description: 'A radiant gold-and-amber animated victory announcement.', currency: 'gold', price: 700, accent: 'from-yellow-300 to-orange-600' },
  { id: 'victory_astral', slot: 'victory_animation', name: 'Astral Victory', description: 'A cosmic violet animated victory announcement.', currency: 'gems', price: 125, accent: 'from-violet-300 to-indigo-800' },
  { id: 'deploy_sunburst', slot: 'deployment_effect', name: 'Sunburst Arrival', description: 'A bright golden portal effect when your units deploy.', currency: 'gold', price: 500, accent: 'from-yellow-200 to-orange-600' },
  { id: 'deploy_void', slot: 'deployment_effect', name: 'Void Arrival', description: 'A swirling violet portal effect when your units deploy.', currency: 'gems', price: 85, accent: 'from-purple-300 to-indigo-900' },
  { id: 'deploy_glacial', slot: 'deployment_effect', name: 'Glacial Arrival', description: 'A cool crystalline frost effect when your units deploy.', currency: 'gems', price: 95, accent: 'from-cyan-200 to-blue-700' },
  { id: 'attack_solar', slot: 'attack_effect', name: 'Solar Impact', description: 'Golden slash sparks on your army’s attacks and hits.', currency: 'gold', price: 600, accent: 'from-amber-200 to-yellow-700' },
  { id: 'attack_arcane', slot: 'attack_effect', name: 'Arcane Impact', description: 'Violet arcane bursts on your army’s attacks and hits.', currency: 'gems', price: 100, accent: 'from-fuchsia-300 to-violet-800' },
  { id: 'attack_frost', slot: 'attack_effect', name: 'Frost Impact', description: 'Cyan frost bursts on your army’s attacks and hits.', currency: 'gems', price: 120, accent: 'from-cyan-200 to-sky-800' },
  { id: 'attack_ember', slot: 'attack_effect', name: 'Ember Impact', description: 'Fiery orange sparks on your army’s attacks and hits.', currency: 'gold', price: 650, accent: 'from-orange-300 to-red-700' },
  { id: 'theme_forest', slot: 'battlefield_theme', name: 'Whispering Wilds', description: 'An emerald forest sky and drifting woodland particles across the battlefield.', currency: 'gold', price: 750, accent: 'from-emerald-300 to-green-900' },
  { id: 'theme_volcanic', slot: 'battlefield_theme', name: 'Obsidian Crucible', description: 'A volcanic battlefield sky with glowing ember ambience.', currency: 'gold', price: 850, accent: 'from-orange-400 to-red-900' },
  { id: 'theme_astral', slot: 'battlefield_theme', name: 'Astral Rift', description: 'A cosmic violet sky and drifting astral particles.', currency: 'gems', price: 145, accent: 'from-violet-300 to-indigo-950' },
  { id: 'theme_frost', slot: 'battlefield_theme', name: 'Frostspire Sanctum', description: 'A frozen battlefield sky with falling snow particles.', currency: 'gems', price: 135, accent: 'from-cyan-200 to-blue-900' },
  { id: 'castle_gilded', slot: 'castle_appearance', name: 'Gilded Citadel', description: 'A golden royal castle appearance for Horde Siege.', currency: 'gems', price: 110, accent: 'from-amber-200 to-yellow-800' },
  { id: 'castle_astral', slot: 'castle_appearance', name: 'Astral Fortress', description: 'A violet cosmic castle appearance for Horde Siege.', currency: 'gems', price: 135, accent: 'from-violet-300 to-indigo-950' },
  { id: 'castle_verdant', slot: 'castle_appearance', name: 'Verdant Keep', description: 'An emerald forest castle appearance for Horde Siege.', currency: 'gems', price: 120, accent: 'from-emerald-300 to-green-900' },
  { id: 'portrait_crown', slot: 'commander_portrait', name: 'Starshield Squire Portrait', description: 'A brave Kingdoms defender for your Commander profile.', currency: 'gold', price: 350, accent: 'from-amber-300 to-yellow-800', portraitCharacterId: 'starshield_squire' },
  { id: 'portrait_astral', slot: 'commander_portrait', name: 'Gloamclaw Portrait', description: 'A shadow-stalking Chaos champion for your Commander profile.', currency: 'gems', price: 65, accent: 'from-violet-300 to-indigo-900', portraitCharacterId: 'gloamclaw' },
  { id: 'portrait_frost', slot: 'commander_portrait', name: 'Bramble Deadeye Portrait', description: 'A sharp-eyed woodland archer for your Commander profile.', currency: 'gems', price: 65, accent: 'from-cyan-200 to-blue-800', portraitCharacterId: 'bramble_deadeye' },
  { id: 'portrait_dragon', slot: 'commander_portrait', name: 'Cinderwing Portrait', description: 'A fiery dragon champion for your Commander profile.', currency: 'gold', price: 420, accent: 'from-orange-300 to-red-800', portraitCharacterId: 'cinderwing' },
  { id: 'portrait_colossus', slot: 'commander_portrait', name: 'Mosswall Colossus Portrait', description: 'An ancient forest giant for your Commander profile.', currency: 'gems', price: 85, accent: 'from-emerald-300 to-green-900', portraitCharacterId: 'mosswall_colossus' },
  { id: 'portrait_grudgecleaver', slot: 'commander_portrait', name: 'Grudgecleaver Portrait', description: 'A fearsome heavy-armoured warrior for your Commander profile.', currency: 'gold', price: 390, accent: 'from-slate-300 to-stone-800', portraitCharacterId: 'grudgecleaver' },
  { id: 'portrait_forkflame', slot: 'commander_portrait', name: 'Forkflame Portrait', description: 'A fierce trident-wielding imp for your Commander profile.', currency: 'gold', price: 320, accent: 'from-red-300 to-orange-800', portraitCharacterId: 'forkflame' },
  { id: 'portrait_bubblebrine', slot: 'commander_portrait', name: 'Bubblebrine Portrait', description: 'A bubbling monster mascot for your Commander profile.', currency: 'gems', price: 55, accent: 'from-teal-200 to-cyan-800', portraitCharacterId: 'bubblebrine' },
  { id: 'decorative_lanterns', slot: 'decorative_feature', name: 'Sky Lanterns', description: 'Decorative floating lanterns along the battlefield edges.', currency: 'gold', price: 500, accent: 'from-amber-200 to-orange-700' },
  { id: 'decorative_runes', slot: 'decorative_feature', name: 'Ancient Runes', description: 'Glowing rune circles and arcane markings along the battlefield edges.', currency: 'gems', price: 90, accent: 'from-fuchsia-300 to-violet-900' },
  { id: 'frame_sunpetal', slot: 'profile_frame', name: 'Sunpetal Frame', description: 'A cheerful golden frame decorated with tiny flower emblems.', currency: 'gold', price: 520, accent: 'from-yellow-200 to-orange-600' },
  { id: 'frame_stormlight', slot: 'profile_frame', name: 'Stormlight Frame', description: 'A bright blue frame edged with little lightning motifs.', currency: 'gems', price: 95, accent: 'from-cyan-200 to-blue-800' },
  { id: 'banner_wilds', slot: 'player_banner', name: 'Wildwood Banner', description: 'A leafy green banner bearing the colours of the Whispering Wilds.', currency: 'gold', price: 620, accent: 'from-lime-300 to-emerald-800' },
  { id: 'banner_sunspire', slot: 'player_banner', name: 'Sunspire Banner', description: 'A bright orange-and-gold banner for a celebrated Commander.', currency: 'gold', price: 680, accent: 'from-yellow-200 to-orange-700' },
  { id: 'victory_wildbloom', slot: 'victory_animation', name: 'Wildbloom Victory', description: 'A playful burst of leaves and flower petals for your victory celebration.', currency: 'gold', price: 780, accent: 'from-lime-300 to-green-800' },
  { id: 'victory_stormcall', slot: 'victory_animation', name: 'Stormcall Victory', description: 'A lively blue-and-white lightning flourish for your victory celebration.', currency: 'gems', price: 145, accent: 'from-sky-200 to-indigo-800' },
  { id: 'deploy_blossom', slot: 'deployment_effect', name: 'Blossom Arrival', description: 'A cheerful swirl of pink petals as your units enter the battlefield.', currency: 'gold', price: 560, accent: 'from-pink-200 to-rose-700' },
  { id: 'deploy_starlight', slot: 'deployment_effect', name: 'Starlight Arrival', description: 'A twinkling trail of tiny stars as your units deploy.', currency: 'gems', price: 110, accent: 'from-indigo-300 to-violet-800' },
  { id: 'deploy_mossburst', slot: 'deployment_effect', name: 'Mossburst Arrival', description: 'A soft green magical burst with woodland motes as your units arrive.', currency: 'gold', price: 590, accent: 'from-green-300 to-teal-800' },
  { id: 'attack_thunder', slot: 'attack_effect', name: 'Thunderclap Impact', description: 'Bold blue crackles and bright sparks on attacks and hits.', currency: 'gems', price: 135, accent: 'from-sky-200 to-blue-900' },
  { id: 'attack_bloom', slot: 'attack_effect', name: 'Petalburst Impact', description: 'Colourful petal-shaped bursts on attacks and hits.', currency: 'gold', price: 620, accent: 'from-pink-200 to-fuchsia-800' },
  { id: 'attack_crystal', slot: 'attack_effect', name: 'Crystal Shatter Impact', description: 'Bright turquoise crystal glints on attacks and hits.', currency: 'gems', price: 150, accent: 'from-teal-200 to-cyan-900' },
  { id: 'theme_sunmeadow', slot: 'battlefield_theme', name: 'Sunmeadow Fields', description: 'A bright meadow-inspired battlefield look with warm sunny colours.', currency: 'gold', price: 900, accent: 'from-yellow-200 to-lime-800' },
  { id: 'theme_moonlit', slot: 'battlefield_theme', name: 'Moonlit Glade', description: 'A gentle twilight battlefield look in deep blue and soft lavender.', currency: 'gems', price: 165, accent: 'from-indigo-300 to-purple-950' },
  { id: 'castle_sunspire', slot: 'castle_appearance', name: 'Sunspire Citadel', description: 'A bright sandstone-and-gold castle appearance for Horde Siege.', currency: 'gems', price: 145, accent: 'from-yellow-200 to-amber-800' },
  { id: 'castle_frostkeep', slot: 'castle_appearance', name: 'Frostkeep Fortress', description: 'A cool ice-blue castle appearance for Horde Siege.', currency: 'gems', price: 155, accent: 'from-cyan-200 to-blue-900' },
  { id: 'decorative_fireflies', slot: 'decorative_feature', name: 'Firefly Festival', description: 'Tiny golden fireflies drifting around the battlefield edges.', currency: 'gold', price: 580, accent: 'from-lime-200 to-amber-700' },
  { id: 'decorative_crystals', slot: 'decorative_feature', name: 'Crystal Garden', description: 'Colourful little crystals decorating the battlefield edges.', currency: 'gems', price: 105, accent: 'from-cyan-200 to-fuchsia-800' },
  { id: 'skin_ember_kin', slot: 'character_skin', name: 'Emberkin Skin', description: 'A warm volcanic colour treatment for your battlefield characters.', currency: 'gold', price: 720, accent: 'from-orange-300 to-red-800', portraitCharacterId: 'cinderkip' },
  { id: 'skin_frostborn', slot: 'character_skin', name: 'Frostborn Skin', description: 'An icy blue transformation with a crisp winter sheen.', currency: 'gold', price: 760, accent: 'from-cyan-200 to-blue-800', portraitCharacterId: 'rimebell' },
  { id: 'skin_verdant', slot: 'character_skin', name: 'Verdant Skin', description: 'A bright woodland palette for your deployed army.', currency: 'gold', price: 790, accent: 'from-lime-300 to-emerald-900', portraitCharacterId: 'mosswall_colossus' },
  { id: 'skin_royal', slot: 'character_skin', name: 'Royal Gold Skin', description: 'A gilded champion finish for your battlefield characters.', currency: 'gold', price: 820, accent: 'from-yellow-200 to-amber-800', portraitCharacterId: 'starshield_squire' },
  { id: 'skin_astral', slot: 'character_skin', name: 'Astral Skin', description: 'A cosmic violet transformation with luminous colour.', currency: 'gems', price: 115, accent: 'from-violet-300 to-indigo-950', portraitCharacterId: 'moonmuffin_arcanist' },
  { id: 'skin_obsidian', slot: 'character_skin', name: 'Obsidian Skin', description: 'A dark stone finish with a powerful shadowed contrast.', currency: 'gems', price: 125, accent: 'from-slate-300 to-slate-950', portraitCharacterId: 'grudgecleaver' },
  { id: 'skin_coral', slot: 'character_skin', name: 'Coral Reef Skin', description: 'A vivid ocean-inspired transformation.', currency: 'gems', price: 120, accent: 'from-rose-300 to-teal-800', portraitCharacterId: 'coral_oracle' },
  { id: 'skin_prismatic', slot: 'character_skin', name: 'Prismatic Skin', description: 'A bright multi-colour finish for a rare champion look.', currency: 'gems', price: 165, accent: 'from-fuchsia-300 to-cyan-800', portraitCharacterId: 'prismatic_bastion' },
  { id: 'spell_arcane', slot: 'spell_effect', name: 'Arcane Spellburst', description: 'A violet magical flare when your characters cast spells.', currency: 'gold', price: 640, accent: 'from-fuchsia-300 to-violet-900', portraitCharacterId: 'moonmuffin_arcanist' },
  { id: 'spell_frost', slot: 'spell_effect', name: 'Frost Sigil', description: 'A bright icy burst on magical attacks and spell impacts.', currency: 'gold', price: 680, accent: 'from-cyan-200 to-blue-900', portraitCharacterId: 'rimebell' },
  { id: 'spell_ember', slot: 'spell_effect', name: 'Ember Glyph', description: 'A fiery orange spell impact with glowing sparks.', currency: 'gems', price: 105, accent: 'from-orange-300 to-red-900', portraitCharacterId: 'cinderkip' },
  { id: 'spell_storm', slot: 'spell_effect', name: 'Storm Rune', description: 'A sharp electric-blue magical burst on spell casts.', currency: 'gems', price: 125, accent: 'from-sky-200 to-indigo-900', portraitCharacterId: 'tickbeak' },
];


function shopPalette(item: ShopItem) {
  const a = item.accent;
  if (a.includes('pink') || a.includes('rose') || a.includes('fuchsia')) return { main: '#ec4899', light: '#fbcfe8', dark: '#9d174d', glow: '#fce7f3' };
  if (a.includes('emerald') || a.includes('green') || a.includes('lime')) return { main: '#22c55e', light: '#bbf7d0', dark: '#166534', glow: '#dcfce7' };
  if (a.includes('cyan') || a.includes('sky') || a.includes('blue')) return { main: '#38bdf8', light: '#bae6fd', dark: '#1e40af', glow: '#e0f2fe' };
  if (a.includes('violet') || a.includes('purple') || a.includes('indigo')) return { main: '#a78bfa', light: '#ddd6fe', dark: '#5b21b6', glow: '#f3e8ff' };
  if (a.includes('orange') || a.includes('red')) return { main: '#f97316', light: '#fed7aa', dark: '#9a3412', glow: '#ffedd5' };
  return { main: '#fbbf24', light: '#fef3c7', dark: '#92400e', glow: '#fef9c3' };
}

function ShopArtwork({ item }: { item: ShopItem }) {
  if (item.portraitCharacterId) {
    return <UnitPortrait characterId={item.portraitCharacterId} size={112} animate={false} className="drop-shadow-xl" />;
  }
  const p = shopPalette(item);
  const slot = item.slot;
  const isAura = !slot && item.id !== 'mastery_xp_token';
  const isToken = item.id === 'mastery_xp_token';
  return (
    <svg viewBox="0 0 240 112" role="img" aria-label={item.name} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id={`shop-bg-${item.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="100%" stopColor={p.main} />
        </linearGradient>
        <filter id={`shop-shadow-${item.id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="2" floodColor={p.dark} floodOpacity=".35" />
        </filter>
      </defs>
      <path d="M0 0H240V112H0Z" fill={`url(#shop-bg-${item.id})`} />
      <path d="M0 82Q55 62 110 84T240 78V112H0Z" fill={p.dark} opacity=".18" />
      <g fill="#fff" opacity=".72">
        <path d="M31 18l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
        <path d="M202 15l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        <circle cx="57" cy="72" r="2" /><circle cx="184" cy="75" r="2.5" />
      </g>
      {isAura && <>
        <ellipse cx="120" cy="82" rx="64" ry="15" fill="none" stroke={p.dark} strokeWidth="7" opacity=".55" />
        <ellipse cx="120" cy="78" rx="64" ry="15" fill="none" stroke="#fff" strokeWidth="5" />
        <ellipse cx="120" cy="78" rx="48" ry="9" fill="none" stroke={p.light} strokeWidth="4" />
        <path d="M69 47l7-13 7 13-7 7zM164 40l6-11 6 11-6 5zM115 26l5-10 5 10-5 4z" fill="#fff" stroke={p.dark} strokeWidth="2" />
        <path d="M93 59q-9-13 0-19 9 6 0 19M147 58q-8-12 0-18 8 6 0 18" fill={p.glow} stroke={p.dark} strokeWidth="2" />
      </>}
      {slot === 'profile_frame' && <>
        <rect x="84" y="12" width="72" height="88" rx="15" fill={p.dark} stroke="#fff" strokeWidth="5" filter={`url(#shop-shadow-${item.id})`} />
        <rect x="94" y="22" width="52" height="68" rx="10" fill={p.light} stroke={p.main} strokeWidth="5" />
        <path d="M85 28l-12-10 17-3 8 12M155 28l12-10-17-3-8 12M85 84l-12 10 17 3 8-12M155 84l12 10-17 3-8-12" fill={p.main} stroke="#fff" strokeWidth="3" />
        <path d="M120 35l7 9 11 2-8 8 2 11-12-5-12 5 2-11-8-8 11-2z" fill="#fff" stroke={p.dark} strokeWidth="2" />
      </>}
      {slot === 'player_banner' && <>
        <path d="M91 15v82" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
        <path d="M98 19h73v57l-36 19-37-19z" fill={p.dark} stroke="#fff" strokeWidth="4" strokeLinejoin="round" filter={`url(#shop-shadow-${item.id})`} />
        <path d="M105 25h59v46l-29 15-30-15z" fill={p.main} stroke={p.light} strokeWidth="3" />
        <path d="M134 34l7 12 14 2-10 10 2 13-13-6-13 6 2-13-10-10 14-2z" fill="#fff" stroke={p.dark} strokeWidth="2" />
      </>}
      {slot === 'victory_animation' && <>
        <path d="M120 10l12 23 25-11-5 27 28 5-21 18 15 22-29-2-10 16-15-22-22 13 2-27-28-8 22-18-10-24 27 8z" fill={p.main} stroke="#fff" strokeWidth="4" strokeLinejoin="round" filter={`url(#shop-shadow-${item.id})`} />
        <path d="M91 49l13-16 16 10 16-10 15 16-7 28H98z" fill={p.light} stroke={p.dark} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="105" cy="49" r="5" fill="#fff" /><circle cx="136" cy="49" r="5" fill="#fff" /><path d="M103 77h40" stroke={p.dark} strokeWidth="5" strokeLinecap="round" />
      </>}
      {slot === 'deployment_effect' && <>
        <ellipse cx="120" cy="88" rx="55" ry="12" fill={p.dark} opacity=".45" />
        <ellipse cx="120" cy="79" rx="52" ry="17" fill="none" stroke="#fff" strokeWidth="6" />
        <ellipse cx="120" cy="79" rx="39" ry="11" fill="none" stroke={p.light} strokeWidth="5" />
        <path d="M120 12v26M76 25l17 21M164 25l-17 21M62 59l25 8M178 59l-25 8" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <path d="M120 32l9 16 18 3-13 13 3 18-17-9-17 9 3-18-13-13 18-3z" fill={p.main} stroke={p.dark} strokeWidth="3" />
      </>}
      {slot === 'attack_effect' && <>
        <path d="M120 9l13 23 26-10-5 27 28 7-22 17 13 25-29-3-14 17-13-23-26 10 5-27-28-7 22-17-13-25 29 3z" fill={p.main} stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        <path d="M135 23l-25 32h17l-9 31 28-39h-17z" fill="#fff" stroke={p.dark} strokeWidth="3" strokeLinejoin="round" />
        <path d="M48 50l17-9M176 31l17-12M183 86l17 7M55 88l-13 8" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </>}
      {slot === 'battlefield_theme' && <>
        <circle cx="173" cy="30" r="17" fill="#fff3b0" stroke={p.dark} strokeWidth="3" />
        <path d="M0 79l48-37 39 34 38-30 48 39 33-25 34 25v27H0z" fill={p.main} stroke={p.dark} strokeWidth="4" strokeLinejoin="round" />
        <path d="M0 91q45-24 83 0t80-2 77 0v23H0z" fill={p.light} stroke={p.dark} strokeWidth="3" />
        <path d="M46 69l-12-19 12-18 12 18zM46 48v35M211 76l-10-16 10-16 10 16zM211 59v28" fill={p.dark} stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      </>}
      {slot === 'castle_appearance' && <>
        <path d="M58 91V45h22V26h24v19h32V26h24v19h22v46z" fill={p.main} stroke={p.dark} strokeWidth="5" strokeLinejoin="round" filter={`url(#shop-shadow-${item.id})`} />
        <path d="M53 46l16-15 16 15M130 46l16-15 16 15" fill={p.light} stroke={p.dark} strokeWidth="4" strokeLinejoin="round" />
        <path d="M103 91V70q17-23 34 0v21" fill={p.dark} stroke="#fff" strokeWidth="4" />
        <rect x="70" y="57" width="10" height="15" rx="3" fill={p.light} /><rect x="159" y="57" width="10" height="15" rx="3" fill={p.light} />
        <path d="M91 20v-9l17 5-17 5M150 20v-9l17 5-17 5" fill={p.main} stroke="#fff" strokeWidth="3" />
      </>}
      {slot === 'decorative_feature' && (item.id.includes('lantern') || item.id.includes('fireflies')) ? <>
        <path d="M120 14v12M77 28v12M164 25v12" stroke={p.dark} strokeWidth="3" />
        <path d="M103 28q17-14 34 0l-5 37q-12 15-24 0zM65 42q12-10 24 0l-4 26q-8 10-16 0zM151 39q12-10 24 0l-4 26q-8 10-16 0z" fill={p.main} stroke="#fff" strokeWidth="4" />
        <path d="M111 45h18M72 54h11M158 51h11" stroke={p.light} strokeWidth="5" strokeLinecap="round" />
      </> : slot === 'decorative_feature' && <>
        <path d="M120 13l21 32-9 49h-24l-9-49zM75 45l15-22 15 22-7 39H82zM150 45l15-22 15 22-7 39h-16z" fill={p.main} stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        <path d="M120 20l-1 67M75 51l15 27M165 51l-15 27" stroke={p.light} strokeWidth="4" />
      </>}
      {isToken && <>
        <path d="M82 27q38-17 76 0v61q-38-17-76 0z" fill={p.dark} stroke="#fff" strokeWidth="4" />
        <path d="M120 29v59M89 37q15-6 25-1M89 49q15-6 25-1M129 36q15-6 25-1M129 48q15-6 25-1" stroke={p.light} strokeWidth="4" strokeLinecap="round" />
        <path d="M120 10l7 10 12 2-9 9 2 12-12-6-12 6 2-12-9-9 12-2z" fill="#fff" stroke={p.dark} strokeWidth="2" />
      </>}
    </svg>
  );
}

interface ShopScreenProps {
  progress: PlayerProgress;
  onUpdateProgress: (next: PlayerProgress) => void;
  onBack: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({ progress, onUpdateProgress, onBack }) => {
  const [category, setCategory] = useState<'all' | 'gold' | 'gems'>('all');
  const [itemType, setItemType] = useState<'all' | 'army_aura' | 'progression' | ShopCosmeticCategory>('all');
  const [notice, setNotice] = useState('');
  const owned = progress.story.unlockedCosmetics;
  const visibleItems = ITEMS.filter((item) => {
    const matchesCurrency = category === 'all' || item.currency === category;
    const matchesType = itemType === 'all'
      || (itemType === 'army_aura' && !item.slot && item.id !== 'mastery_xp_token')
      || (itemType === 'progression' && item.id === 'mastery_xp_token')
      || item.slot === itemType;
    return matchesCurrency && matchesType;
  });

  const purchase = (item: ShopItem) => {
    const isToken = item.id === 'mastery_xp_token';
    const isOwned = item.slot
      ? (progress.shopCosmetics?.unlocked ?? []).includes(item.id as ShopCosmeticId)
      : !isToken && owned.includes(item.id as CosmeticId);
    if (!isToken && isOwned) {
      setNotice('You already own this cosmetic.');
      return;
    }
    const balance = item.currency === 'gold' ? progress.gold : progress.gems;
    if (balance < item.price) {
      setNotice(`You need ${item.price - balance} more ${item.currency === 'gold' ? 'Gold' : 'Gems'}.`);
      return;
    }
    sound.playClick();
    const next: PlayerProgress = {
      ...progress,
      gold: item.currency === 'gold' ? progress.gold - item.price : progress.gold,
      gems: item.currency === 'gems' ? progress.gems - item.price : progress.gems,
      unallocatedMasteryXp: isToken ? (progress.unallocatedMasteryXp ?? 0) + 100 : (progress.unallocatedMasteryXp ?? 0),
      story: isToken || item.slot
        ? progress.story
        : { ...progress.story, unlockedCosmetics: [...owned, item.id as CosmeticId] },
      shopCosmetics: item.slot
        ? {
            unlocked: Array.from(new Set([...(progress.shopCosmetics?.unlocked ?? []), item.id as ShopCosmeticId])),
            equipped: progress.shopCosmetics?.equipped ?? {},
          }
        : progress.shopCosmetics ?? { unlocked: [], equipped: {} },
    };
    onUpdateProgress(next);
    setNotice(isToken ? '100 Mastery XP added to your token bank.' : `${item.name} unlocked!`);
  };

  const equip = (item: ShopItem) => {
    sound.playClick();
    if (item.slot) {
      onUpdateProgress({
        ...progress,
        shopCosmetics: {
          unlocked: progress.shopCosmetics?.unlocked ?? [],
          equipped: { ...(progress.shopCosmetics?.equipped ?? {}), [item.slot]: item.id as ShopCosmeticId },
        },
      });
    } else if (item.id !== 'mastery_xp_token') {
      onUpdateProgress({ ...progress, story: { ...progress.story, equippedCosmeticId: item.id as CosmeticId } });
    }
    setNotice('Cosmetic equipped.');
  };

  return (
    <div className="arkana-ui-screen arkana-shop-screen h-full w-full overflow-y-auto text-white p-3 sm:p-6">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-3 mb-5">
          <button onClick={onBack} className="rounded-xl border-2 border-slate-950 bg-indigo-700 px-3 py-2 font-bold flex items-center gap-2"><ArrowLeft size={18}/> Back</button>
          <h1 className="text-2xl sm:text-4xl font-black tracking-wide">THE SHOP</h1>
          <div className="flex gap-2 text-sm font-black">
            <span className="rounded-xl bg-slate-950/70 px-3 py-2 text-amber-300 flex items-center gap-1"><Coins size={16}/>{progress.gold}</span>
            <span className="rounded-xl bg-slate-950/70 px-3 py-2 text-cyan-300 flex items-center gap-1"><Gem size={16}/>{progress.gems}</span>
            <span className="rounded-xl bg-slate-950/70 px-3 py-2 text-violet-300 flex items-center gap-1"><Sparkles size={16}/>{progress.essence} Essence</span>
            <span className="rounded-xl bg-slate-950/70 px-3 py-2 text-fuchsia-200 flex items-center gap-1"><BookOpen size={16}/>{progress.unallocatedMasteryXp ?? 0} Mastery XP</span>
          </div>
        </header>

        <nav className="mb-4 flex gap-2">
          {(['all', 'gold', 'gems'] as const).map((value) => <button key={value} onClick={() => setCategory(value)} className={`rounded-xl border-2 px-4 py-2 font-black capitalize ${category === value ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-slate-700 bg-slate-900/70'}`}>{value === 'all' ? 'All items' : value === 'gold' ? 'Gold shop' : 'Gem shop'}</button>)}
        </nav>

        <nav aria-label="Shop item type" className="mb-4 flex gap-2 overflow-x-auto pb-2">
          {([
            ['all', 'All types'], ['army_aura', 'Army Auras'], ['progression', 'Progression'],
            ['profile_frame', 'Frames'], ['player_banner', 'Banners'], ['victory_animation', 'Victory Effects'],
            ['deployment_effect', 'Deployment'], ['attack_effect', 'Attack Effects'],
            ['battlefield_theme', 'Battlefields'], ['castle_appearance', 'Castles'],
            ['commander_portrait', 'Portraits'], ['decorative_feature', 'Decorations'], ['character_skin', 'Skins'], ['spell_effect', 'Spell Effects'],
          ] as const).map(([value, label]) => (
            <button key={value} onClick={() => setItemType(value)} className={`shrink-0 rounded-xl border-2 px-3 py-2 text-xs font-black ${itemType === value ? 'border-cyan-200 bg-cyan-300 text-slate-950' : 'border-slate-700 bg-slate-900/70 text-white'}`}>{label}</button>
          ))}
        </nav>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleItems.map((item) => {
            const isToken = item.id === 'mastery_xp_token';
            const isOwned = item.slot
              ? (progress.shopCosmetics?.unlocked ?? []).includes(item.id as ShopCosmeticId)
              : !isToken && owned.includes(item.id as CosmeticId);
            const isEquipped = item.slot
              ? progress.shopCosmetics?.equipped?.[item.slot] === item.id
              : !isToken && progress.story.equippedCosmeticId === item.id;
            return <article key={item.id} className="overflow-hidden rounded-2xl border-2 border-slate-900 bg-[#251754] shadow-[0_4px_0_#080b1c]">
              <div className={`h-3 bg-gradient-to-r ${item.accent}`}/>
              <div className="p-4">
                <div className={`mb-3 h-28 rounded-xl bg-gradient-to-br ${item.accent} flex items-center justify-center overflow-hidden shadow-inner`}><ShopArtwork item={item} /></div>
                <div className="mb-1 text-[9px] font-black uppercase tracking-widest text-violet-200">{item.slot === 'profile_frame' ? 'Profile Frame' : item.slot === 'player_banner' ? 'Player Banner' : item.slot === 'victory_animation' ? 'Victory Animation' : item.slot === 'deployment_effect' ? 'Deployment Effect' : item.slot === 'attack_effect' ? 'Attack / Hit Effect' : item.slot === 'battlefield_theme' ? 'Battlefield Theme' : item.slot === 'castle_appearance' ? 'Castle Appearance' : item.slot === 'commander_portrait' ? 'Commander Portrait' : item.slot === 'decorative_feature' ? 'Decorative Feature' : item.slot === 'character_skin' ? 'Character Skin' : item.slot === 'spell_effect' ? 'Spell Effect' : isToken ? 'Progression Token' : 'Army Aura'}</div>
                <div className="flex items-start justify-between gap-2"><h3 className="font-black text-lg">{item.name}</h3>{isOwned && <span className="text-emerald-300 text-xs font-black">OWNED</span>}</div>
                <p className="min-h-10 text-sm text-slate-300">{item.description}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className={item.currency === 'gold' ? 'text-amber-300 font-black' : 'text-cyan-300 font-black'}>{item.price} {item.currency === 'gold' ? 'Gold' : 'Gems'}</span>
                  {isToken ? <button onClick={() => purchase(item)} className="rounded-lg bg-fuchsia-400 px-3 py-2 text-sm font-black text-slate-950">Buy Token</button> : isOwned ? <button disabled={isEquipped} onClick={() => equip(item)} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-black disabled:opacity-60">{isEquipped ? <><Check size={14} className="inline"/> Equipped</> : 'Equip'}</button> : <button onClick={() => purchase(item)} className="rounded-lg bg-amber-400 px-3 py-2 text-sm font-black text-slate-950">Unlock</button>}
                </div>
              </div>
            </article>;
          })}
        </div>
        {notice && <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-100 p-3 text-center font-bold text-amber-950">{notice}</p>}
        <p className="mt-5 text-center text-xs text-slate-400">Shop cosmetics are visual only and never change damage, attack speed, movement speed or battle performance. Mastery XP Tokens advance a character’s separate Mastery progression and can unlock special battlefield reward-card eligibility. Gold and Gems are separate currencies and cannot be exchanged. Essence and equipment are not sold here.</p>
      </div>
    </div>
  );
};
