# ARKANA: SHATTERED REALMS — Character and Main Hero implementation audit

Audit branch: `implementation/main-hero-foundation`

## Standard unit roster — 54 units integrated

The supplied character pack is verified in its own manifest as containing 64 character designs: 10 entries marked as Main Heroes and 54 entries marked as standard units. This branch integrates the **54 standard units only** into the normal playable roster.

- `src/game/importedCharacterPack.ts` contains the 54 standard-unit identities and source animation metadata.
- `public/assets/arkana-character-pack/sprites/` contains 216 WebP animation sheets: four states per standard unit (idle, run, attack and death).
- `src/game/characterSprites.ts` resolves those sheets into the existing battlefield and portrait renderer.
- `src/game/roster.ts` builds the normal `CHARACTERS` list from the 54 pack entries. Existing draft, collection and AI selection systems consume that list.
- The first 30 pack units reuse the existing 30 character IDs so existing saves and Story Mode references remain resolvable. The remaining 24 use new `pack_<asset-id>` IDs.
- Imported troop sprite height is normalized to 50 renderer units, close to the existing roster's approximately 41–52 unit values. The earlier import attempt's 123-unit height is not used, avoiding oversized standard troops.

### Integrated standard-unit mapping

| # | Pack asset ID | Unit name | Game ID | Pack family | Rarity |
|---:|---|---|---|---|---|
| 01 | `mimic-chest` | Mimic Chest | `stoneguard` | melee | common |
| 02 | `samurai-snail` | Samurai Snail | `skybow` | melee | common |
| 03 | `skeleton-bard` | Skeleton Bard | `blazeling` | magic | common |
| 04 | `cactus-bard` | Cactus Bard | `sunblade` | ranged | common |
| 05 | `flame-sprite` | Flame Sprite | `sylph_mender` | melee | common |
| 06 | `owl-alchemist` | Owl Alchemist | `valkyr_lancer` | ranged | common |
| 07 | `lantern-ghost` | Lantern Ghost | `scrap_imp` | magic | common |
| 08 | `crystal-golem` | Crystal Golem | `dread_reaver` | melee | common |
| 09 | `bee-lancer` | Bee Lancer | `hex_caller` | melee | common |
| 10 | `pirate-octopus` | Pirate Octopus | `cinder_fiend` | ranged | common |
| 11 | `teapot-wizard` | Teapot Wizard | `plague_thrower` | magic | common |
| 12 | `cactus-sheriff` | Cactus Sheriff | `obsidian_brute` | ranged | common |
| 13 | `fox-rogue` | Fox Rogue | `frost_wolf` | melee | common |
| 14 | `wisp-lantern-ghost` | Wisp Guide | `moss_golem` | magic | common |
| 15 | `moss-troll` | Moss Troll | `gel_hopper` | melee | common |
| 16 | `badger-paladin` | Badger Paladin | `ember_drake` | melee | common |
| 17 | `jellyfish-cleric` | Jellyfish Cleric | `thorn_weaver` | magic | common |
| 18 | `luminescent-jellyfish` | Prism Jellyfish | `storm_wasp` | magic | common |
| 19 | `rat-ninja` | Rat Ninja | `aegis_bot` | ranged | common |
| 20 | `carrot-archer` | Carrot Archer | `rail_vanguard` | ranged | common |
| 21 | `beetle-knight` | Beetle Knight | `volt_turret` | melee | common |
| 22 | `yeti-baker` | Yeti Baker | `pulse_drone` | melee | common |
| 23 | `ember-imp` | Ember Imp | `nano_medic` | magic | common |
| 24 | `hedgehog-cannoneer` | Hedgehog Cannoneer | `mech_striker` | ranged | common |
| 25 | `cloud-whale` | Cloud Whale | `echo_whisper_bat` | magic | common |
| 26 | `raccoon-thief` | Raccoon Thief | `river_otter_mystic` | ranged | common |
| 27 | `sunflower-druid` | Sunflower Druid | `sandstorm_scorpion` | magic | common |
| 28 | `stone-gargoyle` | Stone Gargoyle | `spikeshell_ranger` | melee | common |
| 29 | `goblin-archer` | Goblin Archer | `clockwork_jester` | ranged | common |
| 30 | `dwarf-barbarian` | Dwarf Barbarian | `chrono_pixie` | melee | common |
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

The source pack provides identities, broad attack families (Melee, Magic, Ranged), rarity, palette, animation metadata, attack names/styles and descriptive text. It does **not** provide the game's full faction assignment or complete ARKANA combat-stat definitions.

To keep the 54 units playable without inventing a new balance model:
- Each imported unit uses an existing role-matched combat template for HP, damage, armour, attack speed, movement speed, attack range, collision radius, lane/role and ability execution.
- The existing 30-template faction and synergy-tag assignment is retained by roster position; the source pack itself does not define factions.
- The pack's attack names, styles, damage ranges, descriptions and animation metadata remain available in the imported asset registry, but bespoke ability execution and unit-by-unit balance are not claimed as complete.

These inherited values are a compatibility baseline for the playable roster, not final individually approved balance values. They can be tuned as a separate balancing pass without replacing the supplied artwork.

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
