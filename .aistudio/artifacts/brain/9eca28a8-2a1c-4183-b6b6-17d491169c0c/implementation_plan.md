# ARKANA: SHATTERED REALMS — Story Mode Battle-End Fix, 3-Level Evolution & Approved Artwork Integration

This plan fixes the Story Mode battle-end screen navigation and vertical scrolling lock, streamlines the entire game's progression to a clean 3-level evolution system (Level 1, Level 2, and Level 3 only), and extracts and integrates the user's approved 24-unit character artwork directly from the supplied reference PDF while strictly preserving all working game systems and honest roster mapping.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The four choices below were confirmed during clarification and directly shape this plan:
>
> - **Artwork Source:** Extract all 24 full-resolution unit sheets, split 3-form panels, and slice transparent sprite animation frames directly from the attached 24-page approved art reference PDF (since the ZIP archives and manifest CSV were not uploaded to the workspace).
> - **Roster Mapping Policy:** Map **verified thematic matches only** onto existing roster units, and archive all unmapped fantasy units cleanly in the organized approved-artwork library alongside an explicit artwork-to-roster mapping document. Existing Sci-Fi and unmatched roster units remain intact and playable without forced mis-assignment.
> - **Duplicate Approved Names:** Keep all four duplicate-named sheets (**02 Bombardier**, **22 Bombardier Legacy**, **05 Shadow Assassin**, and **10 Shadow Assassin**) distinct and unmerged in the asset library and mapping document for review.
> - **3-Level Evolution Cap (No Level 4 or 5):** Remove Evolution Levels 4 and 5 across the entire game so every unit progresses cleanly through **Level 1 (Base Form)**, **Level 2 (Upgrade 1)**, and **Level 3 (Upgrade 2 / Max)**. Existing local saves with Level 4 or 5 records are safely clamped to Level 3 on load without erasing campaign progress.

> [!NOTE]
> **Verified Active Roster Mapping Proposed for Execution** (all 24 approved units will be extracted and cataloged in full; only unambiguous matches below will be wired to active playable units unless you request additions):
>
> | Approved Art Unit | Forms Available | Mapped Playable Unit | Mapping Basis |
> | :--- | :--- | :--- | :--- |
> | **14 Frost Wolf** | 3 Forms (Base, Upgrade 1, Upgrade 2) | **Frost Wolf** | Exact 1:1 identity & beast role |
> | **04 Rock Golem** | 3 Forms (Base, Upgrade 1, Upgrade 2) | **Moss Golem** | Direct mossy-boulder tank match (Base Form carries lush moss) |
> | **09 Bone Reaver** | 3 Forms (Base, Upgrade 1, Upgrade 2) | **Dread Reaver** | Direct melee reaper/reaver frontline match (scythe preserved in all 3 forms) |
> | **12 Ogre Brute** | 3 Forms (Base, Upgrade 1, Upgrade 2) | **Obsidian Brute** | Direct giant frontline brute tank match |
> | **17 Forest Druid** | 3 Forms (Base, Upgrade 1, Upgrade 2) | **Thorn Weaver** | Direct nature caster/support match (rising ground vines, no leaf projectiles) |
> | **20 Necromancer** | 3 Forms (Base, Upgrade 1, Upgrade 2) | **Hex Caller** | Direct dark skull-staff summoner match |
> | *Remaining 18 Approved Units* *(incl. 02/22 Bombardier & 05/10 Shadow Assassin)* | Extracted & frame-sliced into organized library | *Archived — Unmapped* | Preserved cleanly with full documentation so no Sci-Fi or mismatched hero is mis-assigned |

---

## 1. Overview & Core Concept

- **What It Delivers:**
  1. **Unblocked Story Mode Battle-End Flow (Priority #1):** Players can always view complete victory or defeat results, scroll comfortably on any screen height (desktop, tablet, and compact mobile), and reliably trigger **Next Battle**, **Retry**, **Campaign Map**, or **Home** without ever being trapped.
  2. **Clean 3-Tier Evolution Progression:** Every unit in Draft Mode, Story Mode, Collection, Reward Cards, Army Overview, and Campaign Stages scales across **Lv.1 → Lv.2 → Lv.3** (matching the 3 approved artwork tiers 1:1 with zero Level 4/5 references remaining).
  3. **Authentic Approved Artwork & Sprite-Frame Animation Pipeline:** Lossless extraction of all 24 high-resolution unit sheets from the supplied PDF into an organized public asset library, clean white-background removal into transparent PNG frames, multi-frame playback (`Idle`, `Walk`, `Run`, `Attack`, `Hit`, `Defeat`, and `Special` where present), restrained melee effects, and faithful special visuals (such as Forest Druid's rising ground vines and Bone Reaver's scythe in all 3 forms).
- **Target Audience:** Returning players of **ARKANA: SHATTERED REALMS** across desktop and mobile/PWA devices who expect smooth Story campaign progression and crisp, authentic approved character artwork.
- **Key Value:** Eliminates a campaign-blocking UI dead end, removes visual/progression mismatch between 3-form artwork and 5-tier levels, and establishes a transparent, honest, maintainable approved-artwork asset pipeline.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Story Mode Victory Flow:**
   - Battle concludes → transitions to Battle Results overlay.
   - Top header announces **Victory!** (or **Region Conquered!** / **Realms Restored!**) with stage name and commander summary.
   - Scrollable middle region smoothly displays story outro dialogue, region/chapter completion celebration, unlocked heroes/abilities/cosmetics/rare cards/trophies, earned Gold/Gems/XP, Commander Level-Up notice, and final army cards (showing Lv.1–Lv.3 badges).
   - Pinned, always-reachable bottom action bar (within the 15% mobile sticky budget, ≥ 44px touch targets) provides:
     - **Next Battle** (primary gold CTA when another unlocked story stage follows) — loads the exact next campaign battle while keeping all completed progress and rewards.
     - **Campaign Map** (prominent primary CTA on chapter/campaign completion, or secondary navigation alongside Next Battle).
     - **Home** (cleanly exits battle state back to the main menu while preserving saved progress).
2. **Story Mode Defeat Flow:**
   - Battle concludes → Defeat header clearly informs the player the stage remains locked.
   - Scrollable middle region displays consolation rewards and final army composition.
   - Always-accessible bottom action bar provides **Retry** (cleanly resets round, lives, and armies to restart the exact current Story battle without touching prior campaign clears), **Campaign Map**, and **Home**.
3. **3-Level Evolution & Collection Inspection Flow:**
   - Reward cards offer evolutions strictly from **Lv.1 → Lv.2** and **Lv.2 → Lv.3 (MAX)**; maxed Lv.3 squads stop receiving redundant evolution offers.
   - Unit cards show **1, 2, or 3 golden diamonds** corresponding 1:1 to Lv.1 (Base Form), Lv.2 (Upgrade 1), and Lv.3 (Upgrade 2).
   - Collection Inspector renders a clean 3-column evolution selector (**Lv.1 Base Form**, **Lv.2 Upgrade 1**, **Lv.3 Upgrade 2**) alongside live animation playback buttons (`Idle`, `Walk`, `Attack`, `Ability`, `Hit`, `Death`).

### Visual Identity & Layout Architecture

- **Preserved Visual Direction:** Retains the established **ARKANA: SHATTERED REALMS** royal-indigo starry backdrop, crisp dark-ink cartoon framing, warm parchment/slate results surfaces, Fredoka display headers, Plus Jakarta Sans body text, and tabular JetBrains Mono numerals (`tabular-nums`) for all rewards, counts, and stats.
- **Battle-End Viewport & Scroll Integrity:**
  - Replaces the broken `min-h-full` + `items-center` + parent `overflow-hidden` clip with a dedicated viewport-locked flex shell (`h-dvh`) containing a fixed-header / `flex-1 min-h-0 overflow-y-auto` scrollable results body / `shrink-0` pinned footer action bar.
  - Works seamlessly on 1440px desktop, tablets, and short mobile viewports (e.g., 360×640 and landscape phones) without shrinking font sizes to hide overflow.
  - All action buttons remain single-line (`whitespace-nowrap`), accessible (`focus-visible` rings, ≥ 44px height), and paired with explicit text labels and icons (never color-only state cues).
- **Approved Artwork Fidelity & Combat Restraint:**
  - Mapped units render directly from extracted transparent PNG frames drawn from the approved PDF sheets, maintaining original aspect ratio, grounding foot anchors, full weapon/effect clearance (no cropped scythes, clubs, vines, or wings), and crisp animation cadence.
  - Melee impacts stay crisp and restrained—removing thick glowing magic trails from melee swings while preserving clean slash ticks, Dire Wolf claw streaks, Frost Wolf frost bites, and Forest Druid ground-rising vines (no leaf projectile).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Pinned Footer + Dedicated Scroll Container for Battle Results**
  - *Chosen Approach:* Structure the Battle-End screen as a 3-zone vertical flex column inside a `100dvh` viewport container (non-scrolling header banner, scrollable middle results content, always-visible bottom action footer).
  - *Why:* Story Mode victories can stack story outro text, region banners, up to 7 campaign unlock callouts, reward counters, level-up notice, and 4 squad cards. Pinning navigation guarantees **Next Battle / Retry / Home** are reachable immediately on every viewport while allowing smooth touch and wheel scrolling through all rewards.
  - *Alternatives Considered:* Shrinking card padding/font sizes (rejected: hurts mobile legibility and breaks again whenever multiple unlocks trigger simultaneously).

- **Decision 2: Direct PDF Stream Extraction + Automated Background Keying & Frame Slicing**
  - *Chosen Approach:* Decode all 24 lossless embedded JPEG image XObjects directly from the supplied PDF (`2172×724` 3-panel sheets for Units 01–20; `1536×1024` single-form sheets for Units 21–24), split each 3-form unit cleanly into Base Form, Upgrade 1, and Upgrade 2 sub-sheets, detect sprite-row bounding boxes, flood-fill remove outer white backgrounds with edge-anti-aliasing into clean transparent PNG frames, and generate a verified asset manifest JSON.
  - *Why:* Gives 100% authentic pixels straight from the approved reference artwork without inventing or redrawing characters, while keeping honest metadata on exact frame dimensions, frame counts, and any rows where source layout differs (such as single-form Units 21–24).
  - *Alternatives Considered:* Hand-redrawing approximations on canvas (rejected: violates strict approved-art fidelity).

- **Decision 3: Streamlined 3-Level Evolution Scale (Lv.1–Lv.3)**
  - *Chosen Approach:* Rebalance the 3 evolution tiers (`Lv.1 = 1.0×`, `Lv.2 = 1.55× HP / 1.48× DMG`, `Lv.3 = 2.30× HP / 2.15× DMG` with progressive armor and clean 1–3 diamond indicators), clamp all Story campaign stage presets (`enemyStartEvo`, challenge waves, boss levels, evolution discoveries) to `1–3`, and auto-migrate existing `localStorage` saves safely on load.
  - *Why:* Matches the 3 approved visual forms (`Base Form`, `Upgrade 1`, `Upgrade 2`) 1:1 while preserving late-game power feel in both Draft Mode and Story Mode without orphaned Level 4/5 states.

- **Decision 4: Verified-Only Active Mapping + Complete Archived Art Library**
  - *Chosen Approach:* Wire only verified, unambiguous matches into live gameplay immediately, keep all 24 extracted units (including all 4 duplicate-named units `02/22 Bombardier` and `05/10 Shadow Assassin`) cleanly organized in the public asset library, and publish an explicit Markdown/JSON Artwork-to-Roster Mapping Document.
  - *Why:* Respects the strict rule against silent mis-mapping or overwriting Sci-Fi/unrelated units by slot number, while making future mapping swaps trivial and fully transparent.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture & Asset Flow

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   APPROVED ARTWORK PIPELINE (BUILD-TIME)                   │
│                                                                            │
│  Supplied 24-Page PDF ──▶ Lossless XObject Extractor (24 Full Sheets)      │
│                                    │                                       │
│                                    ▼                                       │
│             3-Form Panel Splitter (Units 01–20: Base / Upg1 / Upg2)        │
│             + Single-Form Parser (Units 21–24 + Directional Views)         │
│                                    │                                       │
│                                    ▼                                       │
│             Row & Connected-Component Slicer + Alpha Keying (PNG)          │
│                                    │                                       │
│        ┌───────────────────────────┴───────────────────────────┐           │
│        ▼                                                       ▼           │
│  Organized Public Asset Library                  Verified Art Manifest &   │
│  (Source Sheets · Forms · Frames)                Roster Mapping Document   │
└───────────────────────────┬────────────────────────────────────┬───────────┘
                            │                                    │
                            ▼                                    ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                     RUNTIME GAME & RENDERING LAYER                         │
│                                                                            │
│  Approved Sprite Loader & Animator ◄──▶ Unified Character Renderer         │
│   • Preloads mapped unit forms (Lv.1–3)  • Plays real extracted PNG frames │
│   • Hit-flash alpha silhouette cache     • Preserves unmapped 2D rig units │
│   • Restrained melee & custom vine VFX   • Shared by Arena & Unit Portraits│
│                                                                            │
│  3-Level Evolution & Progression Engine                                    │
│   • Max Evolution = 3 (Lv.1 Base · Lv.2 Upgrade 1 · Lv.3 Upgrade 2)        │
│   • Reward Pool, AI Scaling, Story Stages & Save Migration clamped to 1–3  │
│                                                                            │
│  Story Mode Battle-End Screen (Viewport-Locked Scroll Architecture)        │
│   ┌────────────────────────────────────────────────────────────────────┐   │
│   │ Fixed Result Header (Victory / Defeat / Region Conquered)          │   │
│   ├────────────────────────────────────────────────────────────────────┤   │
│   │ Scrollable Results Body (Outro · Unlocks · Rewards · Final Army)   │   │
│   ├────────────────────────────────────────────────────────────────────┤   │
│   │ Pinned Bottom Action Bar (Next Battle / Retry · Story Map · Home)  │   │
│   └────────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Evolution Tier Model:** Every character defines an exact 3-tuple of evolution tiers (`level: 1 | 2 | 3`) mapped to `Base Form` (Lv.1), `Upgrade 1` (Lv.2), and `Upgrade 2` (Lv.3). `MAX_EVOLUTION_LEVEL = 3` serves as the single source of truth for stat lookup, reward generation, reward application, combat spawning, AI upgrades, campaign enemy generation, and save-file migration.
- **Approved Unit Art Registry:** Stores structured metadata per extracted unit (`artId`, `approvedName`, `formMode: '3-form' | 'single-form'`, `mappedRosterId | null`, `duplicateGroup | null`, and per-form animation frame lists with verified width, height, frame count, and grounding anchor offsets).
- **Story Battle-End Navigation State:** Carries outcome (`won`), story node context (`battle`, `regionJustCompleted`, `isFinalCampaignVictory`, `nextBattle`), rewards earned, and clean callback handlers for `Next Battle`, `Retry`, `Campaign Map`, and `Home`.

### Interactive Component & State Mapping

- **Battle-End Screen & App Shell:**
  - `Next Battle` → invokes Story battle launcher with `storyContext.nextBattle`, preserving all newly saved completion flags, unlocks, gold, gems, and XP.
  - `Retry` → resets round, lives, and armies and relaunches the exact current `activeStoryBattle` without modifying saved campaign clears.
  - `Campaign Map` → clears active match summary and returns to the interactive Story World Map with newly unlocked nodes and trails visible.
  - `Home` → clears `activeStoryBattle` and `matchSummary` cleanly and returns to the Main Menu while preserving all saved progress.
  - Scroll container → `flex-1 min-h-0 overflow-y-auto overscroll-contain` with touch scrolling unlocked across desktop and mobile viewports.
- **Unified Character Renderer & Portrait Canvas:**
  - Checks the Approved Sprite Registry for `(characterId, clampedEvoLevel)` (1, 2, or 3).
  - When a verified approved sprite set is loaded, maps live combat states (`idle`, `walk`, `attack`, `ability`, `hit`, `death`) to the real extracted animation frame sequence (`Idle`, `Walk`/`Run`, `Attack`, `Special` or `Attack`, `Hit`, `Defeat`) at smooth frame timing with pre-baked white hit-flash silhouettes and foot-aligned grounding.
  - Automatically falls back gracefully while decoding or for unmapped units so zero broken image frames or flickers ever appear.
- **Combat VFX Alignment:**
  - Keeps melee combat impacts crisp without thick glowing magic trails on physical weapons.
  - Renders **Forest Druid / Thorn Weaver** attacks as rising ground vines beneath the target rather than flying leaf projectiles.
  - Ensures **Bone Reaver / Dread Reaver** renders its scythe consistently across Lv.1, Lv.2, and Lv.3.
- **Verification & Testing Strategy:**
  - Automated inspection verifying all 24 extracted sheets, Base/Upgrade 1/Upgrade 2 separation for Units 01–20, transparent PNG integrity and non-clipped frame bounds, and zero broken asset paths.
  - TypeScript type-check (`tsc --noEmit`), Vite production build (`npm run build`), PWA offline manifest/service-worker verification, and live browser testing across desktop and compact mobile viewports covering Story Mode Victory, Defeat, Next Battle, Retry, Home, Chapter Completion, and vertical scrolling.
