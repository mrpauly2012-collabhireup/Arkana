import React, { useMemo, useState } from 'react';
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
];

interface ShopScreenProps {
  progress: PlayerProgress;
  onUpdateProgress: (next: PlayerProgress) => void;
  onBack: () => void;
}

function dailyFeaturedItem(): ShopItem {
  const day = Math.floor(Date.now() / 86400000);
  return ITEMS[day % ITEMS.length];
}

function weeklyFeaturedItem(): ShopItem {
  // Rotate at 00:00 UTC every Monday and keep the weekly feature distinct from today's item.
  const mondayEpoch = Date.UTC(1970, 0, 5);
  const week = Math.floor((Date.now() - mondayEpoch) / 604800000);
  const day = Math.floor(Date.now() / 86400000);
  const dailyIndex = day % ITEMS.length;
  const weeklyIndex = (week * 7 + Math.floor(ITEMS.length / 2)) % ITEMS.length;
  return ITEMS[weeklyIndex === dailyIndex ? (weeklyIndex + 1) % ITEMS.length : weeklyIndex];
}

export const ShopScreen: React.FC<ShopScreenProps> = ({ progress, onUpdateProgress, onBack }) => {
  const [category, setCategory] = useState<'all' | 'gold' | 'gems'>('all');
  const [notice, setNotice] = useState('');
  const featured = useMemo(dailyFeaturedItem, []);
  const weeklyFeatured = useMemo(weeklyFeaturedItem, []);
  const owned = progress.story.unlockedCosmetics;
  const visibleItems = ITEMS.filter((item) => category === 'all' || item.currency === category);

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

        <section className="mb-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-2xl border-2 border-amber-300/70 bg-gradient-to-r from-amber-500/20 to-fuchsia-500/20 p-4">
            <div className="flex items-center gap-2 text-amber-200 font-black text-xs tracking-widest"><Sparkles size={16}/> DAILY FEATURE</div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-xl font-black">{featured.name}</h2><p className="text-sm text-slate-200">{featured.description}</p></div>
              <span className="rounded-xl bg-slate-950/70 px-3 py-2 font-black">{featured.price} {featured.currency === 'gold' ? 'Gold' : 'Gems'}</span>
            </div>
            <p className="mt-2 text-xs text-amber-100/80">Changes every day.</p>
          </div>
          <div className="rounded-2xl border-2 border-violet-300/70 bg-gradient-to-r from-violet-500/20 to-cyan-500/20 p-4">
            <div className="flex items-center gap-2 text-violet-200 font-black text-xs tracking-widest"><Sparkles size={16}/> WEEKLY FEATURE</div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-xl font-black">{weeklyFeatured.name}</h2><p className="text-sm text-slate-200">{weeklyFeatured.description}</p></div>
              <span className="rounded-xl bg-slate-950/70 px-3 py-2 font-black">{weeklyFeatured.price} {weeklyFeatured.currency === 'gold' ? 'Gold' : 'Gems'}</span>
            </div>
            <p className="mt-2 text-xs text-violet-100/80">Changes every Monday (UTC).</p>
          </div>
        </section>

        <nav className="mb-4 flex gap-2">
          {(['all', 'gold', 'gems'] as const).map((value) => <button key={value} onClick={() => setCategory(value)} className={`rounded-xl border-2 px-4 py-2 font-black capitalize ${category === value ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-slate-700 bg-slate-900/70'}`}>{value === 'all' ? 'All items' : value === 'gold' ? 'Gold shop' : 'Gem shop'}</button>)}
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
                <div className={`mb-3 h-28 rounded-xl bg-gradient-to-br ${item.accent} flex items-center justify-center overflow-hidden text-4xl font-black text-white drop-shadow-lg`}>{item.portraitCharacterId ? <UnitPortrait characterId={item.portraitCharacterId} size={112} animate={false} className="drop-shadow-xl" /> : <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-[5px] border-white/90 bg-slate-950/20 shadow-[0_3px_0_rgba(15,23,42,0.35)]"><div className="absolute inset-2 rounded-full border-[3px] border-white/70"/><span aria-hidden="true" className="relative text-4xl drop-shadow-md">✦</span><span aria-hidden="true" className="absolute -right-1 top-0 text-lg">✧</span><span aria-hidden="true" className="absolute -bottom-1 left-0 text-base">✧</span></div>}</div>
                <div className="mb-1 text-[9px] font-black uppercase tracking-widest text-violet-200">{item.slot === 'profile_frame' ? 'Profile Frame' : item.slot === 'player_banner' ? 'Player Banner' : item.slot === 'victory_animation' ? 'Victory Animation' : item.slot === 'deployment_effect' ? 'Deployment Effect' : item.slot === 'attack_effect' ? 'Attack / Hit Effect' : item.slot === 'battlefield_theme' ? 'Battlefield Theme' : item.slot === 'castle_appearance' ? 'Castle Appearance' : item.slot === 'commander_portrait' ? 'Commander Portrait' : item.slot === 'decorative_feature' ? 'Decorative Feature' : isToken ? 'Progression Token' : 'Army Aura'}</div>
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
