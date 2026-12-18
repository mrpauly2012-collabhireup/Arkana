# ARKANA: SHATTERED REALMS — Character and Main Hero implementation audit

Audit target: `implementation/main-hero-foundation`, based on the current tested battle-HUD branch.

## Current standard character roster

The current source contains 30 standard playable character definitions in `src/game/roster.ts`. The approved sprite manifest contains 30 corresponding character entries in `src/game/approvedSpritesManifest.ts`. The manifest's `formCount` describes the available artwork forms; it does not change the game's separate evolution-level rules.

| Internal ID | Current name | Faction | Combat role | Artwork forms |
|---|---|---|---|---:|
| `stoneguard` | Orc Warrior | Kingdoms | Tank | 3 |
| `skybow` | Frost Archer | Kingdoms | Archer | 3 |
| `blazeling` | Gravity Mage | Kingdoms | Mage | 3 |
| `sunblade` | Dark Paladin | Kingdoms | Frontline | 3 |
| `sylph_mender` | Mushroom Druid | Kingdoms | Healer | 3 |
| `valkyr_lancer` | Wind Sprite | Kingdoms | Flying | 3 |
| `scrap_imp` | Shadow Assassin | Chaos | Swarm | 3 |
| `dread_reaver` | Soul Harvester | Chaos | Melee | 3 |
| `hex_caller` | Necromancer | Chaos | Summoner | 3 |
| `cinder_fiend` | Mirage Djinn | Chaos | Flying | 3 |
| `plague_thrower` | Bombardier Goblin | Chaos | Support | 3 |
| `obsidian_brute` | Ogre Brute | Chaos | Tank | 3 |
| `frost_wolf` | Frost Wolf | Monsters | Swarm | 3 |
| `moss_golem` | Crystal Golem | Monsters | Tank | 3 |
| `gel_hopper` | Dire Wolf | Monsters | Swarm | 3 |
| `ember_drake` | Frost Giant | Monsters | Frontline | 3 |
| `thorn_weaver` | Vine Snapdragon | Monsters | Support | 3 |
| `storm_wasp` | Soul Archer | Monsters | Archer | 1 |
| `aegis_bot` | Terraturtle | Frost & Arcane | Tank | 3 |
| `rail_vanguard` | Gravity Wizkid | Frost & Arcane | Mage | 3 |
| `volt_turret` | Bombardier | Frost & Arcane | Engineer | 3 |
| `pulse_drone` | Nightblade Assassin | Frost & Arcane | Melee | 3 |
| `nano_medic` | Forest Guardian | Frost & Arcane | Healer | 3 |
| `mech_striker` | Master Bombardier | Frost & Arcane | Engineer | 1 |
| `echo_whisper_bat` | Echo Whisper Bat | Monsters | Support | 3 |
| `river_otter_mystic` | River Otter Mystic | Kingdoms | Support | 3 |
| `sandstorm_scorpion` | Sandstorm Scorpion | Chaos | Melee | 3 |
| `spikeshell_ranger` | Spikeshell Ranger | Monsters | Archer | 3 |
| `clockwork_jester` | Clockwork Jester | Frost & Arcane | Support | 3 |
| `chrono_pixie` | Chrono Pixie | Kingdoms | Support | 3 |

Source-of-truth fields are the live `roster.ts` definitions and `approvedSpritesManifest.ts`. This audit does not change unit identities, stats, attack data, faction membership, evolution rules, or artwork.

## Approved Main Hero contract

- 12 Main Heroes in total.
- Exactly two Main Heroes in each category: Tank, Melee, Mage, Troop Support, Summoner, and Ranged.
- No Assassin Main Hero category.
- A team may have at most one Main Hero on the battlefield.
- A Main Hero joins as an additional unit and does not consume a regular squad slot.
- Main Heroes are boss-sized.

The contract is recorded in `src/game/mainHeroRoster.ts`. It intentionally does not create fake or provisional heroes.

## What is not yet approved or present in this branch

- Individual Main Hero names, IDs, category assignments, and final designs/artwork.
- Main Hero-specific stats, movement values, attack-type resistance values, ability definitions/cooldowns, and bonus reward amounts.
- The precise point in a match when a player receives or selects a Main Hero.
- The runtime selection screen, persistence, deployment, combat, defeat handling, and results/reward integration.

Those items must be implemented from the approved specifications, not inferred from an asset pack.

## Separate imported 64-character pack — not adopted

The unmerged `import-character-pack-v1` branch contains a separate 64-character pack: 10 entries designated as Main Heroes and 54 as standard units. That does not match the approved 12-Main-Hero requirement and the pack's proposed roster code derives combat values from existing role templates. It is therefore not merged or copied into this branch. Its sprite assets remain available on that unmerged branch and are not deleted by this work.

## Scope of this branch

This is a preparatory contract and audit only. It leaves the tested battle HUD, formations, current 30-unit roster, combat balance, and existing sprite rendering untouched. It does not claim that Main Heroes are implemented or playable.
