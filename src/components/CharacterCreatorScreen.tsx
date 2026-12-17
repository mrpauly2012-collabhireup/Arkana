import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download, Dices, Save, Sparkles, WandSparkles } from 'lucide-react';

type Silhouette = 'round' | 'tall' | 'wide' | 'slime' | 'winged' | 'beast' | 'mech' | 'small';
type CreatorAnimation = 'idle' | 'walk' | 'attack' | 'ability' | 'hit' | 'death';
type CreatorLayer = 'back-gear' | 'legs' | 'body' | 'left-arm' | 'right-arm' | 'head' | 'armour' | 'weapon' | 'feet';

interface ShapeOption { id: string; label: string; silhouette: Silhouette; }
interface CharacterDraft {
  id: string;
  name: string;
  bodyType: string;
  headFeature: string;
  armour: string;
  weapon: string;
  backGear: string;
  ability: string;
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  animation: CreatorAnimation;
}

const CREATURE_SHAPES: ShapeOption[] = [
  {id:'round_brute',label:'Round Brute',silhouette:'round'},
  {id:'tower_golem',label:'Tower Golem',silhouette:'tall'},
  {id:'wide_ogre',label:'Wide Ogre',silhouette:'wide'},
  {id:'gel_creature',label:'Gel Creature',silhouette:'slime'},
  {id:'winged_guardian',label:'Winged Guardian',silhouette:'winged'},
  {id:'wolf_beast',label:'Wolf Beast',silhouette:'beast'},
  {id:'clockwork_mech',label:'Clockwork Mech',silhouette:'mech'},
  {id:'little_goblin',label:'Little Goblin',silhouette:'small'},
  {id:'armoured_titan',label:'Armoured Titan',silhouette:'tall'},
  {id:'mushroom_folk',label:'Mushroom Folk',silhouette:'round'},
  {id:'horned_demon',label:'Horned Demon',silhouette:'wide'},
  {id:'forest_treant',label:'Forest Treant',silhouette:'tall'},
  {id:'crystal_beast',label:'Crystal Beast',silhouette:'beast'},
  {id:'swamp_monster',label:'Swamp Monster',silhouette:'wide'},
  {id:'arcane_sprite',label:'Arcane Sprite',silhouette:'small'},
  {id:'stone_colossus',label:'Stone Colossus',silhouette:'wide'},
  {id:'slime_knight',label:'Slime Knight',silhouette:'slime'},
  {id:'dragonkin',label:'Dragonkin',silhouette:'beast'},
  {id:'insectoid',label:'Insectoid',silhouette:'small'},
  {id:'frost_troll',label:'Frost Troll',silhouette:'tall'},
  {id:'desert_raider',label:'Desert Raider',silhouette:'round'},
  {id:'deep_sea_horror',label:'Deep-Sea Horror',silhouette:'wide'},
  {id:'living_plant',label:'Living Plant',silhouette:'tall'},
  {id:'iron_sentinel',label:'Iron Sentinel',silhouette:'mech'},
  {id:'shadow_stalker',label:'Shadow Stalker',silhouette:'beast'},
  {id:'bubble_mage',label:'Bubble Mage',silhouette:'round'},
  {id:'lava_titan',label:'Lava Titan',silhouette:'wide'},
  {id:'flying_familiar',label:'Flying Familiar',silhouette:'winged'},
  {id:'tiny_tinkerer',label:'Tiny Tinkerer',silhouette:'small'},
  {id:'ancient_warden',label:'Ancient Warden',silhouette:'tall'},
  {id:'marsh_gnasher',label:'Marsh Gnasher',silhouette:'beast'},
  {id:'storm_elemental',label:'Storm Elemental',silhouette:'slime'},
  {id:'bone_knight',label:'Bone Knight',silhouette:'tall'},
  {id:'cave_ogre',label:'Cave Ogre',silhouette:'wide'},
  {id:'ember_fox',label:'Ember Fox',silhouette:'beast'},
  {id:'moon_fairy',label:'Moon Fairy',silhouette:'winged'},
  {id:'scrap_automaton',label:'Scrap Automaton',silhouette:'mech'},
  {id:'spore_giant',label:'Spore Giant',silhouette:'round'},
  {id:'voidling',label:'Voidling',silhouette:'small'},
  {id:'thunder_ram',label:'Thunder Ram',silhouette:'beast'},
];

const HEAD_FEATURES = ['Classic Hero','Twin Horns','Crown Crest','Long Ears','Pointed Ears','Mushroom Cap','Dragon Crest','Stone Brow','Antennae','Feather Tuft','Ram Horns','Crystal Crown','Hooded Head','Round Helmet','Skull Mask','Single Eye','Four Eyes','Leaf Hair','Flame Hair','Mechanical Visor'];
const ARMOUR_OPTIONS = ['No Armour','Leather Tunic','Royal Breastplate','Heavy Plate','Scale Armour','Bone Armour','Crystal Guard','Forest Bark','Frost Mantle','Arcane Robes','Scrap Metal','Scout Outfit','Battle Apron','Monster Hide','Celestial Armour','Runic Chestplate','Warden Harness','Shadow Cloak','Warrior Sash','Champion Regalia'];
const WEAPONS = ['None','Short Sword','Long Sword','Greatsword','Twin Blades','Curved Blade','Rapier','War Axe','Double Axe','Battle Hammer','War Maul','Spear','Lance','Trident','Halberd','Javelin','Longbow','Shortbow','Crossbow','Repeating Crossbow','Hand Cannon','Magic Staff','Crystal Staff','Rune Wand','Spell Tome','Orb Focus','Fire Rod','Frost Rod','Lightning Rod','Poison Flask','Bomb Satchel','Boomerang','Whip','Claws','Gauntlets','Shield Bash','Tower Shield','War Fan','Scythe','Hook Blade','Drill Lance','Energy Blade','Laser Rifle','Pulse Cannon','Slingshot','Throwing Knives','Dagger','Anchor','Fishing Spear','Chef Ladle'];
const BACK_GEAR = ['None','Small Cape','Royal Cape','Feather Wings','Bat Wings','Dragon Wings','Crystal Wings','Mechanical Wings','Leaf Pack','Potion Backpack','Rocket Pack','Shell Carapace','Spiked Armour','Banner Pole','Quiver','Scroll Rack','Magic Lantern','Floating Orbs','Totem Pack','Mushroom Pack','Bone Trophies','Treasure Pack','Tool Harness','Frost Crystals','Flame Vents','Storm Coil','Mini Turbine','Pet Carrier','Warden Branches','Astral Halo'];
const ABILITIES = ['None','Shield Wall','Fireball','Frost Nova','Arc Lightning','Healing Pulse','Summon Wisps','Quake Slam','Venom Cloud','Briar Burst','Stinger Volley','Energy Barrier','Meteor Drop','Shadow Step','Battle Cry','Prismatic Beam','Slime Split','Flame Breath','Time Snare','Spirit Link','Vortex Pull','Stone Skin','Thunder Crash','Healing Bloom'];
const ANIMATIONS: CreatorAnimation[] = ['idle','walk','attack','ability','hit','death'];
const STORAGE_KEY = 'arkana.characterCreator.saved.v1';

const createDraft = (): CharacterDraft => ({
  id: `creator-${Date.now().toString(36)}`,
  name: 'New Arkana Hero',
  bodyType: CREATURE_SHAPES[0].id,
  headFeature: HEAD_FEATURES[0],
  armour: ARMOUR_OPTIONS[0],
  weapon: WEAPONS[1],
  backGear: BACK_GEAR[0],
  ability: ABILITIES[1],
  primary: '#6b4bd1',
  secondary: '#39246f',
  accent: '#f8c84a',
  skin: '#8ed7c4',
  animation: 'idle',
});

const safeColour = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#6b4bd1';
const escapeXml = (value: string) => value.replace(/[<>&"']/g, (char) => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[char] ?? char));

function buildLayeredSvg(draft: CharacterDraft, onlyLayer?: CreatorLayer): string {
  const shape = CREATURE_SHAPES.find((item) => item.id === draft.bodyType) ?? CREATURE_SHAPES[0];
  const primary = safeColour(draft.primary), secondary = safeColour(draft.secondary);
  const accent = safeColour(draft.accent), skin = safeColour(draft.skin);
  const isWinged = shape.silhouette === 'winged' || draft.backGear.toLowerCase().includes('wing');
  const isMech = shape.silhouette === 'mech' || draft.headFeature.includes('Mechanical');
  const bodyPath = shape.silhouette === 'tall'
    ? 'M105 155 Q92 192 98 255 L112 306 Q160 326 208 306 L222 255 Q228 192 215 155 Q160 126 105 155Z'
    : shape.silhouette === 'wide'
      ? 'M80 166 Q64 205 82 270 L105 307 Q160 328 215 307 L238 270 Q256 205 240 166 Q202 130 160 144 Q118 130 80 166Z'
      : shape.silhouette === 'slime'
        ? 'M78 270 Q80 182 119 155 Q160 122 201 155 Q240 182 242 270 Q210 316 160 316 Q110 316 78 270Z'
        : shape.silhouette === 'small'
          ? 'M112 170 Q98 210 108 275 L122 302 Q160 314 198 302 L212 275 Q222 210 208 170 Q160 140 112 170Z'
          : shape.silhouette === 'beast'
            ? 'M82 180 Q104 135 160 145 Q216 135 238 180 L226 256 Q200 290 160 292 Q120 290 94 256Z'
            : shape.silhouette === 'mech'
              ? 'M102 155 L218 155 L232 265 L206 308 L114 308 L88 265Z'
              : 'M94 165 Q100 132 160 138 Q220 132 226 165 L218 276 Q200 312 160 312 Q120 312 102 276Z';
  const hornMarkup = draft.headFeature.includes('Horn') || draft.headFeature.includes('Crest') || draft.headFeature.includes('Crown')
    ? '<path d="M125 94 Q103 65 112 42 Q137 56 145 88 M195 94 Q217 65 208 42 Q183 56 175 88" fill="' + accent + '" stroke="#20152f" stroke-width="9" stroke-linejoin="round"/>'
    : draft.headFeature.includes('Ears')
      ? '<path d="M116 103 Q82 42 92 35 Q137 54 145 98 M204 103 Q238 42 228 35 Q183 54 175 98" fill="' + skin + '" stroke="#20152f" stroke-width="9" stroke-linejoin="round"/>'
      : draft.headFeature.includes('Antennae')
        ? '<path d="M139 75 Q119 34 105 29 M181 75 Q201 34 215 29" fill="none" stroke="#20152f" stroke-width="9" stroke-linecap="round"/><circle cx="105" cy="29" r="10" fill="' + accent + '" stroke="#20152f" stroke-width="6"/><circle cx="215" cy="29" r="10" fill="' + accent + '" stroke="#20152f" stroke-width="6"/>'
        : '';
  const backMarkup = draft.backGear === 'None' ? '' : isWinged
    ? '<path d="M112 183 Q34 100 28 171 Q38 239 112 245 Q93 189 112 183Z M208 183 Q286 100 292 171 Q282 239 208 245 Q227 189 208 183Z" fill="' + accent + '" stroke="#20152f" stroke-width="10" stroke-linejoin="round"/><path d="M104 196L54 171 M216 196L266 171" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'
    : draft.backGear.toLowerCase().includes('cape')
      ? '<path d="M118 170 Q160 188 202 170 L235 300 Q160 338 85 300Z" fill="' + secondary + '" stroke="#20152f" stroke-width="10" stroke-linejoin="round"/><path d="M118 188Q160 211 202 188" fill="none" stroke="' + accent + '" stroke-width="8"/>'
      : '<rect x="105" y="170" width="110" height="105" rx="25" fill="' + secondary + '" stroke="#20152f" stroke-width="10"/><path d="M126 188L194 188L184 254L136 254Z" fill="' + accent + '" stroke="#20152f" stroke-width="7"/>';
  const weaponMarkup = draft.weapon === 'None' ? '' : draft.weapon.toLowerCase().includes('bow')
    ? '<path d="M244 166 Q295 222 244 278" fill="none" stroke="' + accent + '" stroke-width="12" stroke-linecap="round"/><path d="M244 166L244 278" stroke="#fff" stroke-width="4"/><path d="M232 222L294 222" stroke="#20152f" stroke-width="5"/>'
    : draft.weapon.toLowerCase().includes('staff') || draft.weapon.toLowerCase().includes('wand') || draft.weapon.toLowerCase().includes('rod')
      ? '<path d="M245 150L263 302" stroke="#20152f" stroke-width="15" stroke-linecap="round"/><path d="M245 150L263 302" stroke="' + accent + '" stroke-width="8" stroke-linecap="round"/><circle cx="242" cy="139" r="20" fill="' + skin + '" stroke="#20152f" stroke-width="8"/>'
      : '<path d="M244 166L262 183L249 205L273 280L252 296L225 216L235 196L222 182Z" fill="' + accent + '" stroke="#20152f" stroke-width="9" stroke-linejoin="round"/><path d="M237 205L260 193" stroke="#fff" stroke-width="5"/>';
  const armourMarkup = draft.armour === 'No Armour' ? '' : '<path d="M116 183 Q160 202 204 183 L215 255 Q160 285 105 255Z" fill="' + secondary + '" stroke="#20152f" stroke-width="9" stroke-linejoin="round"/><path d="M132 199L160 215L188 199L182 250L138 250Z" fill="' + accent + '" stroke="#20152f" stroke-width="6"/>';
  const groups: Record<CreatorLayer, string> = {
    'back-gear': '<g id="layer-back-gear" data-editable-layer="back-gear">' + backMarkup + '</g>',
    legs: '<g id="layer-legs" data-editable-layer="legs" class="limb-legs"><path d="M125 267L113 315L145 319L157 278 M195 267L207 315L175 319L163 278" fill="' + secondary + '" stroke="#20152f" stroke-width="11" stroke-linejoin="round"/></g>',
    body: '<g id="layer-body" data-editable-layer="body"><path d="' + bodyPath + '" fill="' + primary + '" stroke="#20152f" stroke-width="11" stroke-linejoin="round"/><path d="M105 215Q160 235 215 215" fill="none" stroke="' + accent + '" stroke-width="8" opacity=".8"/></g>',
    'left-arm': '<g id="layer-left-arm" data-editable-layer="left-arm" class="limb-left"><path d="M111 183Q78 202 83 247L105 259Q124 227 137 208Z" fill="' + primary + '" stroke="#20152f" stroke-width="10" stroke-linejoin="round"/><ellipse cx="95" cy="250" rx="16" ry="13" fill="' + skin + '" stroke="#20152f" stroke-width="7"/></g>',
    'right-arm': '<g id="layer-right-arm" data-editable-layer="right-arm" class="limb-right"><path d="M209 183Q242 202 237 247L215 259Q196 227 183 208Z" fill="' + primary + '" stroke="#20152f" stroke-width="10" stroke-linejoin="round"/><ellipse cx="225" cy="250" rx="16" ry="13" fill="' + skin + '" stroke="#20152f" stroke-width="7"/></g>',
    head: '<g id="layer-head" data-editable-layer="head">' + hornMarkup + '<ellipse cx="160" cy="112" rx="58" ry="55" fill="' + skin + '" stroke="#20152f" stroke-width="11"/><ellipse cx="139" cy="112" rx="10" ry="14" fill="#fff" stroke="#20152f" stroke-width="5"/><ellipse cx="181" cy="112" rx="10" ry="14" fill="#fff" stroke="#20152f" stroke-width="5"/><circle cx="141" cy="114" r="5" fill="#20152f"/><circle cx="183" cy="114" r="5" fill="#20152f"/><path d="M143 142Q160 154 177 142" fill="none" stroke="#20152f" stroke-width="6" stroke-linecap="round"/>' + (isMech ? '<path d="M111 100L209 100" stroke="' + accent + '" stroke-width="7"/>' : '') + '</g>',
    armour: '<g id="layer-armour" data-editable-layer="armour">' + armourMarkup + '</g>',
    weapon: '<g id="layer-weapon" data-editable-layer="weapon">' + weaponMarkup + '</g>',
    feet: '<g id="layer-feet" data-editable-layer="feet"><path d="M108 310Q94 321 102 337L151 337Q158 323 145 316Z M172 316Q159 323 166 337L215 337Q223 321 209 310Z" fill="' + accent + '" stroke="#20152f" stroke-width="9" stroke-linejoin="round"/></g>',
  };
  const animation = draft.animation;
  const chosen = onlyLayer ? groups[onlyLayer] : Object.values(groups).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="320" height="360" viewBox="0 0 320 360" role="img" aria-label="${escapeXml(draft.name)}">
  <title>${escapeXml(draft.name)} - editable ARKANA character</title>
  <metadata>Layered, editable 2D cartoon character. Body, head, armour, weapon and back gear are separated into named SVG groups.</metadata>
  <style>
    @keyframes idleBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
    @keyframes walkBob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-5px) rotate(2deg)}}
    @keyframes attackSwing{0%,100%{transform:rotate(0)}35%{transform:rotate(-8deg)}70%{transform:rotate(5deg)}}
    @keyframes abilityPulse{0%,100%{filter:drop-shadow(0 0 0 ${accent})}50%{filter:drop-shadow(0 0 16px ${accent})}}
    @keyframes hitShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
    @keyframes deathFall{0%{transform:rotate(0)}100%{transform:rotate(80deg) translateY(32px)}}
    @keyframes limbIdle{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
    @keyframes limbWalk{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}}
    @keyframes limbAttack{0%,100%{transform:rotate(0)}35%{transform:rotate(-24deg)}75%{transform:rotate(20deg)}}
    .limb-left,.limb-right{transform-box:fill-box;transform-origin:center;animation:${animation === 'walk' ? 'limbWalk' : animation === 'attack' || animation === 'ability' ? 'limbAttack' : 'limbIdle'} .55s ease-in-out infinite alternate}
    .limb-legs{transform-box:fill-box;transform-origin:center;animation:${animation === 'walk' ? 'limbWalk' : 'limbIdle'} .65s ease-in-out infinite alternate}
    .character-rig{transform-origin:160px 300px;animation:${animation === 'idle' ? 'idleBob' : animation === 'walk' ? 'walkBob' : animation === 'attack' ? 'attackSwing' : animation === 'ability' ? 'abilityPulse' : animation === 'hit' ? 'hitShake' : 'deathFall'} .85s ease-in-out infinite alternate}
    [data-editable-layer]{stroke-linecap:round;stroke-linejoin:round}
  </style>
  <ellipse cx="160" cy="332" rx="84" ry="13" fill="#20152f" opacity=".18"/>
  <g class="character-rig">${chosen}</g>
</svg>`;
}

function downloadText(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

interface CharacterCreatorScreenProps { onBack: () => void; }

export const CharacterCreatorScreen: React.FC<CharacterCreatorScreenProps> = ({ onBack }) => {
  const [draft, setDraft] = useState<CharacterDraft>(createDraft);
  const [saved, setSaved] = useState<CharacterDraft[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as CharacterDraft[]; }
    catch { return []; }
  });
  const [notice, setNotice] = useState('');
  const shape = useMemo(() => CREATURE_SHAPES.find((item) => item.id === draft.bodyType) ?? CREATURE_SHAPES[0], [draft.bodyType]);
  const update = <K extends keyof CharacterDraft>(key: K, value: CharacterDraft[K]) => setDraft((previous) => ({ ...previous, [key]: value }));
  const randomize = () => {
    const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
    const colours = [['#6b4bd1','#39246f','#f8c84a','#8ed7c4'],['#d94f43','#762c32','#f7d36a','#efb78e'],['#2c9c85','#145c5a','#f3d05b','#9bd7a5'],['#477fc8','#23406f','#b7f3f3','#d8c3a4'],['#b85bd6','#633078','#f6c45b','#e2a9d8']];
    const palette = pick(colours);
    setDraft((previous) => ({ ...previous, bodyType: pick(CREATURE_SHAPES).id, headFeature: pick(HEAD_FEATURES), armour: pick(ARMOUR_OPTIONS), weapon: pick(WEAPONS), backGear: pick(BACK_GEAR), ability: pick(ABILITIES), primary: palette[0], secondary: palette[1], accent: palette[2], skin: palette[3] }));
    setNotice('A new character design has been randomised.');
  };
  const saveCharacter = () => {
    const next = [{ ...draft }, ...saved.filter((item) => item.id !== draft.id)].slice(0, 40);
    setSaved(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setNotice('Character saved on this device.'); }
    catch { setNotice('Could not save: browser storage is unavailable.'); }
  };
  const exportConfig = () => downloadText(`${draft.name.toLowerCase().replace(/[^a-z0-9]+/g,'-') || 'arkana-character'}.json`, JSON.stringify({ ...draft, assetFormat: 'arkana-layered-svg-v1', layers: ['back-gear','legs','body','left-arm','right-arm','head','armour','weapon','feet'], animationReady: true }, null, 2), 'application/json');
  const exportLayer = (layer: CreatorLayer) => downloadText(`${draft.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${layer}.svg`, buildLayeredSvg(draft, layer), 'image/svg+xml;charset=utf-8');
  const loadSaved = (item: CharacterDraft) => { setDraft({ ...item }); setNotice(`${item.name} loaded.`); };

  const fieldClass = 'w-full rounded-xl border-2 border-[#181026] bg-[#1b1439] px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-300';
  const labelClass = 'mb-1 block text-[10px] font-black uppercase tracking-wider text-amber-200';

  return (
    <div className="arkana-ui-screen h-dvh w-full overflow-y-auto bg-arkana-stars p-3 text-white sm:p-5">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex items-center justify-between gap-3 rounded-2xl border-[3px] border-[#181026] bg-[#251754]/95 p-3 shadow-[0_4px_0_#181026]">
          <button type="button" onClick={onBack} className="flex items-center gap-2 rounded-xl border-2 border-[#181026] bg-blue-600 px-3 py-2 text-sm font-black"><ArrowLeft size={17}/> Home</button>
          <div className="text-center"><h1 className="font-display text-xl font-black sm:text-3xl">ARKANA CHARACTER FORGE</h1><p className="text-[10px] font-bold text-violet-200">Editable 2D cartoon character creator</p></div>
          <button type="button" onClick={randomize} className="flex items-center gap-2 rounded-xl border-2 border-[#181026] bg-gradient-to-b from-fuchsia-400 to-purple-700 px-3 py-2 text-sm font-black"><Dices size={17}/> Randomize</button>
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_390px]">
          <section className="grid grid-cols-1 gap-3 rounded-2xl border-[3px] border-[#181026] bg-[#251754]/95 p-4 shadow-[0_4px_0_#181026] sm:grid-cols-2">
            <label><span className={labelClass}>Character name</span><input className={fieldClass} value={draft.name} onChange={(event) => update('name', event.target.value)} maxLength={32}/></label>
            <label><span className={labelClass}>Creature body · {CREATURE_SHAPES.length} shapes</span><select className={fieldClass} value={draft.bodyType} onChange={(event) => update('bodyType', event.target.value)}>{CREATURE_SHAPES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            <label><span className={labelClass}>Head features</span><select className={fieldClass} value={draft.headFeature} onChange={(event) => update('headFeature', event.target.value)}>{HEAD_FEATURES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label><span className={labelClass}>Clothing / armour</span><select className={fieldClass} value={draft.armour} onChange={(event) => update('armour', event.target.value)}>{ARMOUR_OPTIONS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label><span className={labelClass}>Weapon · {WEAPONS.length} options</span><select className={fieldClass} value={draft.weapon} onChange={(event) => update('weapon', event.target.value)}>{WEAPONS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label><span className={labelClass}>Back gear · {BACK_GEAR.length} options</span><select className={fieldClass} value={draft.backGear} onChange={(event) => update('backGear', event.target.value)}>{BACK_GEAR.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="sm:col-span-2"><span className={labelClass}>Ability concept</span><select className={fieldClass} value={draft.ability} onChange={(event) => update('ability', event.target.value)}>{ABILITIES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="sm:col-span-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([['primary','Body'],['secondary','Secondary'],['accent','Accent'],['skin','Head / skin']] as const).map(([key,label]) => <label key={key}><span className={labelClass}>{label} colour</span><input type="color" className="h-11 w-full cursor-pointer rounded-xl border-2 border-[#181026] bg-[#1b1439] p-1" value={draft[key]} onChange={(event) => update(key,event.target.value)}/></label>)}
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3">
              <span className={labelClass}>Animation preview</span>
              {ANIMATIONS.map((animation) => <button key={animation} type="button" onClick={() => update('animation',animation)} className={`rounded-lg border px-3 py-1.5 text-[10px] font-black uppercase ${draft.animation===animation?'border-amber-300 bg-amber-300 text-slate-950':'border-white/20 bg-black/20 text-white'}`}>{animation}</button>)}
            </div>
            <div className="sm:col-span-2 flex flex-wrap gap-2">
              <button type="button" onClick={saveCharacter} className="flex items-center gap-2 rounded-xl border-2 border-[#181026] bg-emerald-500 px-4 py-2.5 text-sm font-black text-slate-950"><Save size={17}/> Save character</button>
              <button type="button" onClick={() => downloadText(`${draft.name.toLowerCase().replace(/[^a-z0-9]+/g,'-') || 'arkana-character'}.svg`,buildLayeredSvg(draft),'image/svg+xml;charset=utf-8')} className="flex items-center gap-2 rounded-xl border-2 border-[#181026] bg-sky-500 px-4 py-2.5 text-sm font-black text-slate-950"><Download size={17}/> Export layered SVG</button>
              <button type="button" onClick={exportConfig} className="flex items-center gap-2 rounded-xl border-2 border-[#181026] bg-violet-400 px-4 py-2.5 text-sm font-black text-slate-950"><Download size={17}/> Export JSON</button>
            </div>
            <div className="sm:col-span-2 rounded-xl border border-white/15 bg-black/20 p-3">
              <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-amber-200">Export individual editable layers</p>
              <div className="flex flex-wrap gap-2">{(['back-gear','legs','body','left-arm','right-arm','head','armour','weapon','feet'] as CreatorLayer[]).map((layer) => <button key={layer} type="button" onClick={() => exportLayer(layer)} className="rounded-lg border border-white/20 bg-[#423078] px-3 py-2 text-[10px] font-black uppercase">{layer}</button>)}</div>
            </div>
          </section>

          <aside className="space-y-3">
            <section className="rounded-2xl border-[3px] border-[#181026] bg-gradient-to-b from-[#4b3486] to-[#211744] p-3 shadow-[0_4px_0_#181026]">
              <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-lg font-black">Live character preview</h2><span className="rounded-lg bg-black/25 px-2 py-1 text-[9px] font-black uppercase text-amber-200">{shape.label}</span></div>
              <div className="mx-auto flex aspect-[4/5] max-h-[430px] items-center justify-center overflow-hidden rounded-xl border-2 border-white/15 bg-[radial-gradient(ellipse_at_50%_80%,rgba(94,234,212,.22),transparent_65%),linear-gradient(160deg,#302263,#17102f)] p-2">
                <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: buildLayeredSvg(draft) }} />
              </div>
              <p className="mt-2 text-center text-xs font-black text-amber-100">{draft.name || 'Unnamed Hero'}</p>
              <p className="text-center text-[10px] font-semibold text-violet-200">{draft.ability} · {draft.weapon}</p>
            </section>
            <section className="rounded-2xl border-[2px] border-[#181026] bg-[#251754]/95 p-3">
              <div className="mb-2 flex items-center gap-2"><WandSparkles size={17} className="text-amber-300"/><h2 className="font-display font-black">Saved characters</h2></div>
              {saved.length === 0 ? <p className="text-xs text-violet-200">Your saved designs will appear here.</p> : <div className="max-h-48 space-y-1 overflow-y-auto">{saved.map((item) => <button key={item.id} type="button" onClick={() => loadSaved(item)} className="flex w-full items-center justify-between rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-left text-xs font-bold"><span>{item.name}</span><span className="text-amber-200">Load</span></button>)}</div>}
            </section>
            {notice && <p role="status" className="rounded-xl border-2 border-amber-300 bg-amber-100 p-3 text-center text-xs font-black text-amber-950">{notice}</p>}
            <p className="text-[10px] leading-relaxed text-violet-200">The SVG export keeps back gear, legs, torso, left arm, right arm, head, armour, weapon and feet in separate named groups. Export each layer individually for further editing and animation work. This creator saves designs in this browser; it does not yet add them to the live battle roster.</p>
          </aside>
        </div>
      </div>
    </div>
  );
};
