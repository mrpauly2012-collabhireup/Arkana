# ARKANA: SHATTERED REALMS — Complete 24-Unit Roster Audit & Approved Artwork Mapping

## Roster Audit Finding

- **Initial Active Roster Count:** **24 units** in `src/game/roster.ts` (6 Fantasy Kingdoms, 6 Chaos Army, 6 Monster Realms, 6 Frost & Arcane — internal faction key `'scifi'` preserved for save compatibility).
  - Note: Although the redesign brief referenced 36 units, a full workspace audit confirmed the existing project already contained **24 playable units** (not 36). Zero playable units needed deletion; instead, all **28 obsolete legacy sprite PNGs** in `src/assets/sprites/` were removed so no outdated artwork remains in the repository.
- **Approved Artwork Pack Coverage:** **24 / 24 active units (100%)** now render using real transparent RGBA PNG multi-frame animation strips extracted directly from `ARKANA_24_Unit_Approved_Art_Reference.pdf` and stored in `/public/assets/arkana-approved-unit-art/frames/`.
- **Evolution Tiers:** Strictly **Lv.1, Lv.2, and Lv.3** (`MAX_EVOLUTION_LEVEL = 3`).
  - **20 three-form units** display distinct extracted sprites for **Lv.1 (Base Form)**, **Lv.2 (Upgrade 1)**, and **Lv.3 (Upgrade 2)**.
  - **4 single-form units** (`21_cloudstrike`, `22_bombardier_legacy`, `23_mushroom_shaman`, `24_soul_archer`) display their authentic single-form approved artwork across Lv.1–Lv.3 with **no fake recolours**, while retaining full Lv.1–Lv.3 stat and ability progression.

---

## Complete 24-Unit 1-to-1 Roster Mapping

All 24 original internal IDs are preserved for 100% compatibility with Story Mode encounters, Draft Mode, boss waves, saved progress, and combat engine abilities.

| # | Internal ID | Original Unit Name | New Display Name | Approved Character | Forms | Faction | Role / Attack / Movement |
|---|---|---|---|---|---|---|---|
| 1 | `stoneguard` | Stoneguard | **Orc Warrior** | `11_orc_warrior` | 3 (Lv.1–3) | Kingdoms | Tank · Melee · Ground · Iron Bastion Shield |
| 2 | `skybow` | Skybow | **Frost Archer** | `03_frost_archer` | 3 (Lv.1–3) | Kingdoms | Archer · Ranged · Ground · Frost Volley |
| 3 | `blazeling` | Blazeling | **Storm Mage** | `06_storm_mage` | 3 (Lv.1–3) | Kingdoms | Mage · Magic AoE · Ground · Thunder Burst |
| 4 | `sunblade` | Sunblade | **Dark Paladin** | `15_dark_paladin` | 3 (Lv.1–3) | Kingdoms | Frontline · Melee · Ground · Eclipse Smite |
| 5 | `sylph_mender` | Sylph Mender | **Mushroom Shaman** | `23_mushroom_shaman` | 1 (Single-Form) | Kingdoms | Healer · Heal · Ground · Spore Blossom |
| 6 | `valkyr_lancer` | Valkyr Lancer | **Sky Harpy** | `19_sky_harpy` | 3 (Lv.1–3) | Kingdoms | Flying · Melee Diver · Air · Sky Dive |
| 7 | `scrap_imp` | Scrap Imp | **Shadow Assassin** | `05_shadow_assassin_05` | 3 (Lv.1–3) | Chaos | Swarm · Fast Melee · Ground · Shadow Frenzy |
| 8 | `dread_reaver` | Dread Reaver | **Bone Reaver** | `09_bone_reaver` | 3 (Lv.1–3) | Chaos | Melee · Frontline Cleave · Ground · Reaper Cleave |
| 9 | `hex_caller` | Hex Caller | **Necromancer** | `20_necromancer` | 3 (Lv.1–3) | Chaos | Summoner · Magic Skull Orb · Ground · Summon Wisp |
| 10 | `cinder_fiend` | Cinder Fiend | **Cloudstrike** | `21_cloudstrike` | 1 (Single-Form) | Chaos | Flying · Magic AoE · Air · Thundercloud Orb |
| 11 | `plague_thrower` | Plague Thrower | **Goblin Bomber** | `16_goblin_bomber` | 3 (Lv.1–3) | Chaos | Support · Lobbed AoE · Ground · Blight Bomb |
| 12 | `obsidian_brute` | Obsidian Brute | **Ogre Brute** | `12_ogre_brute` | 3 (Lv.1–3) | Chaos | Tank · Heavy Melee · Ground · Shatter Slam |
| 13 | `frost_wolf` | Frost Wolf | **Frost Wolf** | `14_frost_wolf` | 3 (Lv.1–3) | Monsters | Swarm · Fast Melee · Ground · Pack Howl |
| 14 | `moss_golem` | Moss Golem | **Rock Golem** | `04_rock_golem` | 3 (Lv.1–3) | Monsters | Tank · Heavy Melee · Ground · Boulder Armor |
| 15 | `gel_hopper` | Gel Hopper | **Dire Wolf** | `07_dire_wolf` | 3 (Lv.1–3) | Monsters | Swarm · Melee Pack · Ground · Pack Call |
| 16 | `ember_drake` | Ember Drake | **Frost Giant** | `08_frost_giant` | 3 (Lv.1–3) | Monsters | Frontline · AoE Cone · Ground · Glacial Sweep |
| 17 | `thorn_weaver` | Thorn Weaver | **Forest Druid** | `17_forest_druid` | 3 (Lv.1–3) | Monsters | Support · Rising Ground Vines · Ground · Briar Blessing |
| 18 | `storm_wasp` | Storm Wasp | **Soul Archer** | `24_soul_archer` | 1 (Single-Form) | Monsters | Archer · Fast Ranged · Ground · Spirit Burst |
| 19 | `aegis_bot` | Aegis Bot | **Ice Golem** | `18_ice_golem` | 3 (Lv.1–3) | Frost & Arcane | Tank · Melee Shield · Ground · Frost Barrier |
| 20 | `rail_vanguard` | Rail Vanguard | **Ice Mage** | `13_ice_mage` | 3 (Lv.1–3) | Frost & Arcane | Mage · Piercing Line · Ground · Piercing Frost Lance |
| 21 | `volt_turret` | Volt Turret | **Bombardier** | `02_bombardier` | 3 (Lv.1–3) | Frost & Arcane | Engineer · Artillery Chain · Ground · Chain Blast Salvo |
| 22 | `pulse_drone` | Pulse Drone | **Nightblade Assassin** | `10_shadow_assassin_10` | 3 (Lv.1–3) | Frost & Arcane | Melee · Fast Skirmisher · Ground · Twin Nightblades |
| 23 | `nano_medic` | Nano Medic | **Forest Guardian** | `01_forest_guardian` | 3 (Lv.1–3) | Frost & Arcane | Healer · Heal & Haste · Ground · Grove Vitality |
| 24 | `mech_striker` | Mech Striker | **Master Bombardier** | `22_bombardier_legacy` | 1 (Single-Form) | Frost & Arcane | Engineer · Multi-Bomb AoE · Ground · Bomb Barrage |

---

## Distinct Handling of Duplicate Sheet Names

- **Unit 05 (`05_shadow_assassin_05`)** -> **Shadow Assassin** (`scrap_imp`, Chaos Swarm Assassin)
- **Unit 10 (`10_shadow_assassin_10`)** -> **Nightblade Assassin** (`pulse_drone`, Frost & Arcane Twin-Blade Skirmisher)
- **Unit 02 (`02_bombardier`)** -> **Bombardier** (`volt_turret`, 3-form Siege Artillery)
- **Unit 22 (`22_bombardier_legacy`)** -> **Master Bombardier** (`mech_striker`, Single-Form Heavy Barrage)

All 4 characters remain distinct playable units in the 24-unit roster with zero overwrite or collision.
