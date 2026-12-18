# ARKANA: SHATTERED REALMS — Character and Main Hero implementation audit

Audit branch: `implementation/main-hero-foundation`

## Standard unit roster — 54 total (the complete selectable standard roster)

The supplied character pack's **54 standard units are now the complete standard roster** used by Draft, AI Draft and Collection. The earlier 30 character definitions are no longer additional selectable standard units. They remain available internally in `CHARACTER_MAP` under their original IDs so existing Story Mode, boss, summon and saved-character references can still resolve while those systems are reviewed separately.

- `src/game/importedCharacterPack.ts` contains the 54 imported unit identities and animation metadata.
- `public/assets/arkana-character-pack/sprites/` contains 216 WebP animation sheets: four states per imported unit (idle, run, attack and death).
- `src/game/characterSprites.ts` resolves those sheets in the shared battlefield and portrait renderer.
- `src/game/roster.ts` builds `CHARACTERS` from the 54 imported standard units only. This is the selectable standard-unit pool.
- The internal `CHARACTER_MAP` contains both the 54 selectable units and the 30 legacy definitions for compatibility. Legacy definitions do not appear as extra entries in `CHARACTERS`.
- Every imported unit uses a new namespaced ID, `pack_<asset-id>`. None of the original 30 IDs are reused or repointed.
- Imported troop sprite height is normalized to the existing roster's 46.5-unit median, close to the existing roster's approximately 41–52 unit values. The earlier import attempt's 123-unit height is not used.

### Imported standard-unit mapping

| # | Pack asset ID | Unit name | Game ID | Pack family | Rarity |
|---:|---|---|---|---|---|
| 01 | `mimic-chest` | Mimic Chest | `pack_mimic-chest` | melee | common |
| 02 | `samurai-snail` | Samurai Snail | `pack_samurai-snail` | melee | common |
| 03 | `skeleton-bard` | Skeleton Bard | `pack_skeleton-bard` | magic | common |
| 04 | `cactus-bard` | Cactus Bard | `pack_cactus-bard` | ranged | common |
| 05 | `flame-sprite` | Flame Sprite | `pack_flame-sprite` | melee | common |
| 06 | `owl-alchemist` | Owl Alchemist | `pack_owl-alchemist` | ranged | common |
| 07 | `lantern-ghost` | Lantern Ghost | `pack_lantern-ghost` | magic | common |
| 08 | `crystal-golem` | Crystal Golem | `pack_crystal-golem` | melee | common |
| 09 | `bee-lancer` | Bee Lancer | `pack_bee-lancer` | melee | common |
| 10 | `pirate-octopus` | Pirate Octopus | `pack_pirate-octopus` | ranged | common |
| 11 | `teapot-wizard` | Teapot Wizard | `pack_teapot-wizard` | magic | common |
| 12 | `cactus-sheriff` | Cactus Sheriff | `pack_cactus-sheriff` | ranged | common |
| 13 | `fox-rogue` | Fox Rogue | `pack_fox-rogue` | melee | common |
| 14 | `wisp-lantern-ghost` | Wisp Guide | `pack_wisp-lantern-ghost` | magic | common |
| 15 | `moss-troll` | Moss Troll | `pack_moss-troll` | melee | common |
| 16 | `badger-paladin` | Badger Paladin | `pack_badger-paladin` | melee | common |
| 17 | `jellyfish-cleric` | Jellyfish Cleric | `pack_jellyfish-cleric` | magic | common |
| 18 | `luminescent-jellyfish` | Prism Jellyfish | `pack_luminescent-jellyfish` | magic | common |
| 19 | `rat-ninja` | Rat Ninja | `pack_rat-ninja` | ranged | common |
| 20 | `carrot-archer` | Carrot Archer | `pack_carrot-archer` | ranged | common |
| 21 | `beetle-knight` | Beetle Knight | `pack_beetle-knight` | melee | common |
| 22 | `yeti-baker` | Yeti Baker | `pack_yeti-baker` | melee | common |
| 23 | `ember-imp` | Ember Imp | `pack_ember-imp` | magic | common |
| 24 | `hedgehog-cannoneer` | Hedgehog Cannoneer | `pack_hedgehog-cannoneer` | ranged | common |
| 25 | `cloud-whale` | Cloud Whale | `pack_cloud-whale` | magic | common |
| 26 | `raccoon-thief` | Raccoon Thief | `pack_raccoon-thief` | ranged | common |
| 27 | `sunflower-druid` | Sunflower Druid | `pack_sunflower-druid` | magic | common |
| 28 | `stone-gargoyle` | Stone Gargoyle | `pack_stone-gargoyle` | melee | common |
| 29 | `goblin-archer` | Goblin Archer | `pack_goblin-archer` | ranged | common |
| 30 | `dwarf-barbarian` | Dwarf Barbarian | `pack_dwarf-barbarian` | melee | common |
| 31 | `shadow-cat` | Shadow Cat | `pack_shadow-cat` | melee | common |
| 32 | `ruby-whelp` | Ruby Whelp | `pack_ruby-whelp` | magic | common |
| 33 | `moss-golem` | Moss Golem | `pack_moss-golem` | melee | common |
| 34 | `devil-imp` | Devil Imp | `pack_devil-imp` | melee | common |
| 35 | `slime-knight` | Slime Knight | `pack_slime-knight` | melee | common |
| 36 | `iron-knight` | Iron Knight | `pack_iron-knight` | melee | common |
| 37 | `arcane-wizard` | Arcane Wizard | `pack_arcane-wizard` | magic | common |
| 38 | `spore-mage` | Spore Mage | `pack_spore-mage` | magic | common |
| 39 | `skeleton-warrior` | Skeleton Warrior | `pack_skeleton-warrior` | melee | common |
| 40 | `queen-bee` | Queen Bee | `pack_queen-bee` | magic | uncommon |
| 41 | `goblin-chef` | Goblin Chef | `pack_goblin-chef` | melee | uncommon |
| 42 | `clockwork-chicken` | Clockwork Chicken | `pack_clockwork-chicken` | melee | uncommon |
| 43 | `ember-drake` | Ember Drake | `pack_ember-drake` | magic | uncommon |
| 44 | `reaper-ghost` | Reaper Ghost | `pack_reaper-ghost` | melee | uncommon |
| 45 | `frost-golem` | Frost Golem | `pack_frost-golem` | melee | uncommon |
| 46 | `three-headed-hydra` | Three-Headed Hydra | `pack_three-headed-hydra` | ranged | uncommon |
| 47 | `chaos-jester` | Chaos Jester | `pack_chaos-jester` | magic | uncommon |
| 48 | `mushroom-knight` | Mushroom Knight | `pack_mushroom-knight` | melee | uncommon |
| 49 | `mystic-moth` | Mystic Moth | `pack_mystic-moth` | magic | uncommon |
| 50 | `pumpkin-executioner` | Pumpkin Executioner | `pack_pumpkin-executioner` | melee | uncommon |
| 51 | `boxer-slime` | Boxer Slime | `pack_boxer-slime` | melee | uncommon |
| 52 | `ronin-snail` | Ronin Snail | `pack_ronin-snail` | melee | uncommon |
| 53 | `shogun-snail` | Shogun Snail | `pack_shogun-snail` | melee | uncommon |
| 54 | `king-toad` | King Toad | `pack_king-toad` | magic | uncommon |

### Combat-data boundary

The source pack provides identities, broad attack families (Melee, Magic, Ranged), rarity, palette, animation metadata, attack names/styles, damage ranges and descriptive text. It does **not** provide ARKANA's full faction assignments or complete game-combat definitions.

To keep imported units playable without redirecting legacy character IDs:
- Each imported unit uses a role-matched existing character template as a compatibility baseline for HP, damage, armour, attack speed, movement, attack range, collision, lane/role and executable ability behaviour.
- Faction and synergy tags are inherited from that same role-matched template because the source pack does not define factions.
- Pack attack names, styles, damage ranges, descriptions and animation metadata are retained in the imported asset registry, but bespoke ability execution and per-unit balance are not claimed complete.

These inherited values are provisional compatibility baselines, not final individually approved balance values. The 30 pre-existing units remain byte-for-byte unchanged in their gameplay definitions.

## Approved Main Hero contract

The approved Main Hero rules remain separate from the standard-unit roster:

- 12 Main Heroes in total.
- Exactly two Main Heroes in each category: Tank, Melee, Mage, Troop Support, Summoner and Ranged.
- No Assassin Main Hero category.
- A team may have at most one Main Hero on the battlefield.
- A Main Hero joins as an additional unit and does not consume a regular squad slot.
- Main Heroes are boss-sized.

The contract is recorded in `src/game/mainHeroRoster.ts`. The supplied pack's first ten hero assets have **not** been presented as the completed Main Hero roster because ten does not satisfy the approved twelve-hero requirement. Individual hero names, approved category assignments, final stats, abilities and final integration remain outstanding.

## Scope and verification

This branch integrates the 54 standard-unit identities and sprite sheets, and records the approved 12-hero contract. It does not change the battle HUD, formation logic, combat engine algorithms, or the existing arena layout.

Source-level audit confirms 54 standard-unit records, 54 asset folders, and 216 matching animation sheets. TypeScript and production build checks have **not yet** been run against this branch locally. They remain required before merging.
