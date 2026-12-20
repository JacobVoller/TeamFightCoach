# TeamFightCoach — Site Requirements

When the user says **“research the new best meta and update the tool”** (new TFT season / patch), use this doc as the map: what the app does, what the current coach encodes, and which files/sections to refresh.

## Color palette

Source: CRAFTING GRID reference UI (orange = carry, teal = tank).

| Role | Hex | Use |
|------|-----|-----|
| Background | `#1E1E1E` | Page / app chrome |
| Surface | `#212A32` | Panels, elevated areas |
| Text | `#ECECEC` | Primary copy |
| Text muted | `#A8A098` | Muted hints / labels (`--text-secondary`; not the brand secondary accent) |
| Accent | `#F6B00D` | CTAs, brand gold |
| Secondary accent | `#1AA89A` | Site secondary = tank/recipe teal (`--tank` / `--color-secondary`); stage rounds 4 & 7 (`.seg-secondary`), recipe TANK cells |
| Border | `#C4981E` | Panel outlines |
| Focus | `#3894DC` | Selection / focus rings |
| Carry | `#F6B00D` | Carry items (orange) |
| Tank | `#1AA89A` | Tank items (teal); same as secondary accent |
| Star 1★ | `#B87333` | `--star-bronze` |
| Star 2★ | `#C8CCD0` | `--star-silver` |
| Star 3★ | `#FFD700` | `--star-gold` |

---

## 1. Site functionality

Offline **Eclipse Coach** for TFT Set 18 (Enchanted Wilds). TypeScript under `src/` compiles to classic scripts in `out/` (`npm run build` / `./scripts/build.sh`); build also copies `src/index.html` + `src/styles.css` into `out/`. Open `out/index.html` under `file://` (scripts and CSS are same-folder relative; assets via `../assets/`). State persists in `localStorage` (`tft-eclipse-coach-v1`).

### Architecture: sets vs strategies

- **Set** = roster, traits, set mechanic, emblems (`registerSet`). Lives in `src/sets/<number>/set.ts`.
- **Strategy** = coaching plan for that set (`registerStrategy(setId, …)`). Lives under `strats/`, e.g. `src/sets/18/strats/eclipse.ts`.
- Coach state stores `set` + `strategy` (not a combined id). Legacy `"set18-eclipse"` migrates via `resolveSetAndStrategy`.
- UI: **SET** and **STRATEGY** dropdowns. Strategy select is disabled until a set is chosen; switching set keeps a matching strategy when possible.
- Adding a future set means a new `src/sets/<number>/` folder with its own `set.ts` + `strats/` — no need to invent roster details here.

### What it does

- Tracks level, stage, lobby size, gold / XP / HP, reforger count, owned units (stars), components, equipped gear, and hex placement.
- Runs coaching rules (`decide`, item craft/place suggestions, trait progress, position notes) and shows prioritized **ACTIONS** + longer-term **STRATEGY** lists.
- Optional **RANDOMIZED ITEMS** and **DISABLE INTEREST** toggles.
- **Contested** tracking is game state (`CoachState.contested`): a checkbox on each unit tile; strategies read it for pivot / scout tips.
- **First-obtained stage** is optional game state (`CoachState.acquired`, `GameState.acquired`: unit id → the `stage` string such as `"3-2"` at which the unit's stars first went 0 → ≥1). It has no UI. `GameEngine.applyEvent` writes it (never overwrites it; `Reset` / `StateReplaced` clear it) only when the active strategy sets `StrategyDef.tracksAcquisition` (today: Jazz Jhin). It is persisted in `localStorage` and the game-file `@snapshot` only when non-empty, so saves, game files and golden snapshots for every other strategy are unchanged; missing in older saves means "no tracking".

### Main UI surfaces (`src/app.ts` → `out/app.js`)

| Surface | Role |
|---------|------|
| **Controls** | SET / STRATEGY selects; Level (3–10), stage/round, players (2–8), gold / XP / HP / reforger steppers, randomize + interest toggles, UNDO / RESET |
| **ACTIONS** | ASAP advice: board / item / craft / place / move. Craft, place, and move lines are **clickable** buttons that apply the change |
| **ORDER** | Numbered unlock / level checklist between ACTIONS and STRATEGY (Set 19 Hyperpop Reroll). Tips use an `ORDER:` prefix; `coachView.actionSection` returns `order`. Done steps drop off; callout hidden when empty. ORDER lines without a header/sub-list shape (exact `Header\n- sub` only) render as one inline line: the ORDER callout carries `.order-callout`, which overrides the flex-wrap `.richline` so unit names, icons and text flow inline (e.g. `Unlock Galio: at level 7, …`) |
| **STRATEGY** | Longer-term notes: SAVE / HOLD / BUY XP / Pivot / BUILD BiS goals, etc. (`lineSection` in `app.ts`). **Panel behaviour (every set and strategy):** the first bullet is always `GUIDANCE` with two icon-only sub-bullets, **Components** (at most 5 component icons, or "Any component — builds are covered") and **Items** (exactly 10 distinct completed-item icons, best first; tooltip = name). It is never clickable and is recomputed from the live state on every render (no caching; ranking in `src/logic/guidance.ts`, strategies feed it through the optional `guidanceNeeds` / `preferredComponentIds` hooks). `PLAY` is one bullet with a numbered sub-list of `{unit, reason}` entries (unit name tinted green when owned, red when missing). `Unlock <Unit> <how>` bullets come from `DecideResult.unlocks`, sit directly after PLAY (else after HOLD, else after GUIDANCE) and disappear once the unit is owned (board or bench). The top-level bullets are one numbered list, so they renumber when a bullet is absent. All three line kinds go through one shared encoder / decoder (`guidance.encode*` / `decode*`). The ORDER callout's own `ORDER: Unlock …` quest lines are separate and unchanged |
| **Position board** | 4×7 hex grid (FRONT labeled). Place / replace / remove / drag-swap. **UPDATE** re-packs via `suggestPositions` (centered front/back when sparse; Kayle-clump when present). **Hex letters (all strategies, now and going forward):** every placed unit's hex shows the first letter of its display name (`coachView.hexLetterOf`, uppercased) centered over the portrait (`.hex-letter`, drawn in `renderHexBoard`; no per-strategy flag). The letter's fill is the unit's **Units-section card background**: the same `unitBg(u)` value (inline `--letter-bg`, identical to the card's `background:`), flattened over the card backdrop to an opaque `--letter-fg` (`coachView.hexLetterColor`), so the two cannot drift. **Readability rule:** the fill stays that card color, and the glyph must always have a contrasting halo: a solid near-white `text-shadow` ring (`--letter-halo`, default `#fff`, offsets in `em` so it scales with the per-glyph size) plus a soft dark outer edge, so the dark fill reads on any portrait (card color vs halo is >= 4.5:1 for every unit; measured ~7–10:1; previously ~1–3:1 against the portrait). Never fix contrast by changing the fill color. Strategies must not add their own letter/color logic. |
| **Units** | Team chips by Solar / Inferno / Lunar / Fallback (Xayah). Toggle own, set 1/2/3★ (bronze / silver / gold), three item slots per unit |
| **BENCH** | Component + completed-item **inventory** (not champions). Drag store → bench; drag bench → unit slots; drag off to remove. Reforger can reforge equipped completed items. **One drop zone, two sections:** the whole BENCH callout is a single `data-drop="bench"` target, so a drop on either half (or between them) is the same drop. The piece is filed by what it **is**, never by the payload's kind label or the half it landed on: components (`COMPS` ids) go to the left section (`st.comps`, the component bag), every other piece (completed item, emblem, artifact, Tactician item) goes to the right section (`st.loot`). This holds for palette drops, click-to-bench, worn pieces dragged off a unit, and craft/reforge leftovers (`benchEquipOf` / `benchSectionOf` / `benchAdd` in `src/logic/state.ts`). Dropping a bench chip back on the bench is a no-op. **Self-heal:** `normalizeBench` (run by `gameStateFactory.fromCoachState`, so on load, import, undo and every edit, and by the strategy registry before any strategy reads the state) moves a component found on the loot strip into the component bag, so older saves with a mis-sectioned bench are repaired and every strategy reads the same bench. |
| **Store** | Catalog: components, completed items, emblems — drag onto bench or unit slots |
| **Left rail modals** | **SUGGESTED ITEMS**, **RECEPIES** (spelling as in UI), **ITEM EFFECTS** (finished items of the active set grouped by stat: Attack Damage, Ability Power, Attack Speed, Crit, Mana, Health, Armor, Magic Resist; icons only, name in the tooltip; an item appears under every stat its two components give), **TRAITS** |

### Slot capacity rule (all sets and strategies)

A unit holds at most **3 pieces** (completed items, emblems, artifacts, components; Thief's Gloves occupy all 3). ACTIONS never offers a COMBINE / PLACE / MOVE whose destination is full at that point of the list: `ActionCapacity.guard` replays every strategy's batch in order (earlier MOVE / COMBINE / PLACE lines included) and rewrites any line that would be refused by the button. A component merging with its worn partner, or a craft made from components the target wears, frees a slot and passes. Rewrites: a bench item / emblem is rerouted via the strategy's `itemDest` to another unit with room; otherwise the line becomes a STRATEGY `HOLD` line (`HOLD A + B → Item`, `HOLD <comp> on bench`, `HOLD <item> on <Unit>`) with the reason `<Unit> is full (3/3) — …`. The engine side matches: `craftResult` first uses bench components, then retries with the target's own worn components when bench use would overflow the unit. Tests: `tests/domain/action-capacity.test.ts` (sweep of every registered set × strategy × 250 boards against an independent oracle), `tests/domain/action-capacity-guard.test.ts`, `tests/sets/19/strats/hyperpop-slot-capacity.test.ts`.
### Combine from another unit's component (all sets and strategies)

A COMBINE line makes an item from two components. `craftResult` (what the COMBINE button runs) takes them **bench first, then the destination's own worn components, then components worn by any other unit**. When a component comes off a unit other than the one receiving the item, ACTIONS now says which unit to take it off, as its own line **directly before** the COMBINE:

- `REMOVE Negatron Cloak from Kobuko` then `COMBINE Negatron Cloak and Tear of the Goddess to make Adaptive Helm, place it on Ziggs`. Why text: `for <Item> on <Unit>`.
- One line per source unit, in the order the craft takes them (both components worn by different units: two lines). A unit giving up two components gets one line, `REMOVE A and B from <Unit>`. A component worn by the destination itself, or on the bench, needs no line (same unit or bench = no advice). With chained crafts in one batch each COMBINE gets its own lines, computed against the state left by the earlier lines (a component an earlier COMBINE already took is not named again).
- **Components come off freely.** Only completed items need a Reforger (`MOVE … off … onto`, Reforger rule). The repo already models this: `craftAttempt` strips worn components off any unit with no Reforger cost, and every strategy plans COMBINEs from components parked on any unit. So the line is allowed at Reforger 0 and is worded `REMOVE … from …` (never `MOVE`, never contains ` off `), so the Case 4 / Reforger-0 regexes (`^MOVE .+ off .+ onto`, `^MOVE .+ off .+ to the bench`) never match it and it is not a STRATEGY pivot of the Reforger rule. It is informational (no payload, no button, ACTIONS section; `classify` kind `other`, reason code `remove.comp`, params `compIds` + `unitId`). Clicking the COMBINE already removes the component from the other unit (`craftResult` / `craftItem`), so nothing else has to be clicked; if the player removes it by hand first the line disappears on the next update and the COMBINE stays. Removing a component frees a slot on that unit, consistent with the slot capacity rule (the replay applies the craft's real effect).
- `actionCompIconsOnly` strategies (Jazz Jhin) show the component in the REMOVE line as an icon only (name in the tooltip), like every other ACTIONS line; the unit name stays visible text.
- Implementation: one shared post-processor, `CraftRemoval.annotate` (`src/logic/craft-removal.ts`), run after `ActionCapacity.guard` by both `SetRegistry.suggestedActions` and `StrategyFacade.recommend`, so no strategy has its own copy. It replays the finished list with the capacity replay, calls `craftResult` for each COMBINE and reads `CraftResult.taken` (the worn components the craft strips, with their unit). Wording is owned by `ItemCraft.removeCompLine`; UI parse/format is the `remove.comp` reason in `src/ui/action-reason.ts` (only matches when every name resolves to a component and the unit, so item `REMOVE <n> <item> from <unit> and place …` lines are untouched). `COMBINE` lines keep their `craft` build index, `SWAP … off … onto …. COMBINE` prefixes are unchanged. Tests: `tests/domain/craft-removal.test.ts` (per-set cases, annotate edge cases, UI parse / render / click, and a sweep of every registered set × strategy × random boards + golden fixtures against a state-diff oracle).

### Key files for season / meta updates

| File | Touchpoints |
|------|-------------|
| `data/comps.yaml` / `data/items.yaml` | Source of truth for `COMPS` / `ITEMS` (build → `out/data/*.js` globals; `GameData` initializes from them) |
| `src/data.ts` | Shared catalog shell: stages/levels/XP, sprite meta, `LS_KEY`; loads COMPS/ITEMS from YAML-built globals |
| `src/sets/18/set.ts` | `registerSet({ id: "set18", … })` |
| `src/sets/18/strats/eclipse.ts` | Strategy: `ECLIPSE_PRIO` / `ITEM_PRIO` / `PIVOT_PRIO`, `STAR3`, `FRONT`, roles, `POS_*`, `saveLine` / `buyXpLine`, `decide`, `suggestBuilds`, `itemNotes`, `suggestPositions`, action order |
| `src/logic/action-capacity.ts` | `ActionCapacity.guard`: slot-capacity replay over the finished ACTIONS list (run by `SetRegistry.suggestedActions` and `StrategyFacade.recommend`); see "Slot capacity rule" above |
| `src/logic/craft-removal.ts` | `CraftRemoval.annotate`: inserts `REMOVE <component> from <unit>` before a COMBINE that takes a worn component off another unit (run after the capacity guard); see "Combine from another unit's component" above |
| `src/logic.ts` | Game-owned helpers, `defaultState`, set/strategy registry + migration |
| `src/app.ts` | UI wiring; ACTIONS vs STRATEGY split; clickable action apply |
| `src/types.d.ts` | Shared types / ambient declarations |
| `scripts/build.sh` / `package.json` | `tsc` → `out/`, `compile-data` (YAML → `out/data/`), copy static HTML/CSS; `npm test` builds then runs node:test |
| `README.md` | User-facing set/patch note and high-level coaching rule |
| `assets/` | Sprites + rail icons + `reforger.png` when art changes (stays at repo root; page uses `../assets/`) |
| `src/styles.css` / `src/index.html` | Theme/layout; copied to `out/`; script load order (`data/comps` → `data/items` → `data` → `logic` → sets → app) |
| `tests/` | TypeScript suites (`harness.ts`, `*.test.ts`); `tsc -p tsconfig.tests.json` → `out-tests/` |
| `.vscode/settings.json` | Test Explorer: include `./out-tests`, pretest `npm run prepare:test` |

---

## 2. Current season meta

**Set 18 — Enchanted Wilds** (patch **18.7**). Source of truth: `src/` → `out/`. Strategies under `set18`: **Eclipse** (default) and **Teemo Reroll** (backup when Eclipse units are contested).

**Set 19 — Prismatic Tour** (patch **19.1**, live Dec 2 2026). Strategies under `set19` (registration order = strategies[0] default):

| Strategy | Id | Style |
|---|---|---|
| **Hyperpop Reroll** | `hyperpop-reroll` | Level-5 slowroll (Comp A) — default |
| **Ionic Spark** | `ionic` | Fast 9 Jinx + Gwen (Comp B) |
| **Jazz Jhin** | `jhin` | Fast 8 Jhin carry; roll at 8 for 2★ Jhin and Thresh (`req/set19-jhin.md`) |
| **K/DA Reroll** | `kda` | Level-5 slow roll for 3★ Neeko, Lillia, Gragas; push K/DA to 15 (`req/set19-kda.md`) |
| **JAXDD** | `jaxdd` | Level-6 slow roll for 3★ Jax, Nasus and Seraphine; 6 Bodyguard and Vi (`req/set19-jaxdd.md`) |
| **Renegade Reroll** | `renegade-reroll` | Level-6 slow roll for 3★ Qiyana and Gragas, then Evelynn; cap with Aurora and Graves (`req/set19-renegade-reroll.md`) |

- **Hyperpop board:** Ziggs, Kobuko, Seraphine, Lulu, Tristana, Teemo, Swain, Garen. Traits: Hyperpop 5, Frontman 2 (**Kobuko + Swain** — Garen is Synthwave/Choreographer, not Frontman), Choreographer 2 (Lulu + Garen), Arcanist 2 (Ziggs + Swain). 3★: Ziggs/Kobuko/Lulu. Level 4@2-3, 5@3-2, slowroll above 50 until 3★s, then 6@~3-7 (latest 4-1) / 7@4-5 / 8@5-2 / 9@6-2.
- **Hyperpop positioning (dynamic, no layout table):** `suggestPositions` computes hexes from the fielded units (`req/prompts/hyperpop-dynamic-positioning.md`; `[row, col]`, row 0 = front, UI 1-indexed). Unit selection is unchanged (`ownedPlacedPool` then `selectForBoard(BOARD_PRIO)`); then, on the id-sorted selection:
  - **Role** = `UnitDef.range`: `<= 1` front group, everything else (or no range) back group. Front units never stand in row 3; back units never in row 0. No hand-kept melee list.
  - **Front group** (Kobuko, Garen, Swain first, then other melee by id): the first unit is the anchor on `[0,3]`. With Kobuko as anchor, Swain takes `[1,3]` and Garen `[1,2]` (fixed slots). Every other front unit takes the first free hex of row 0 in col order `4,2,5,1,6,0`, then row 1 in `3,2,4,1,5,0,6`, then row 2.
  - **Back group:** Ziggs always `[3,6]`. Tristana takes the far-corner bait hex `[3,0]` when the back group (Ziggs included) has 5 or more units; with fewer she is an ordinary back unit. The rest fill row 3 from col 6 down (overflow row 2). With Teemo selected the order is Seraphine, Teemo, Lulu, Tristana, then others by id (item counts ignored); without Teemo, Seraphine / Lulu / Tristana are ranked by completed damage items worn (components do not count; ties Seraphine, Lulu, Tristana), then others by id, so Lulu stands next to Ziggs while she holds Teemo's items.
  - **Level 8 goal board:** Kobuko `[0,3]`, Garen `[1,2]`, Swain `[1,3]`, Tristana `[3,0]`, Lulu `[3,3]`, Teemo `[3,4]`, Seraphine `[3,5]`, Ziggs `[3,6]`.
  - **Deterministic and stable:** the result depends only on the selected ids, whether Teemo is selected, damage-item counts (only while Teemo is not selected) and the board cap; never on input order, current hexes, stars beyond selection, stage or call history. Adding Teemo moves only Lulu and Tristana.
  - **placementNotes:** back unit in row 0 -> `MOVE X to the back row`; front unit in row 3 -> `MOVE X to the front row`; any other unit off its suggested hex -> `MOVE X to row R, column C`; `BENCH` notes unchanged. These are hex MOVEs; an item MOVE still needs Reforger >= 1.
  - Guides: `HP-ACADEMY`, `HP-BLITZ-COMPS` (see `req/set19-hyperpop-reroll-guides.md`). Unguided: row-0 / overflow fill order, Swain and Garen slot swap, bait threshold 5, damage-item ranking before Teemo. Tests: `tests/sets/19/strats/hyperpop-reroll.test.ts` ("dynamic positioning" and "other strategies keep their positioning").
- **Hyperpop 50-gold floor note:** every gold-spending Hyperpop line states what it does to the 50-gold interest floor, with the gold left. Priced `LEVEL to N now (C gold)` lines end ` — stays above 50 (leaves G gold)`, ` — stays at 50 (leaves 50 gold)`, ` — drops you below 50 (leaves G gold)` (had 50+, ends under), or ` — already below 50 (leaves G gold)` (started under 50); G = gold − C, never negative. When slamming (low HP / all-in) the line keeps ` — spend everything to level` before the note. `ROLL for X until F gold` (F < 50) and `ROLL for X. Spend all gold` append the same note (`~F` for a roll-down to a floor; `ROLL for X until 50 gold` already names the floor, `BUY XP … — only buy XP down to 50 gold` already states the stop). INTEREST DISABLED: no note (floor irrelevant). Wording is owned by `formatGoldFloorNote` (`src/ui/action-reason.ts`); parsed back as `floorNote`/`leaves`/`approx` params. Tests: `tests/sets/19/strats/hyperpop-gold-floor.test.ts`.
- **Ionic board:** Elise, Annie, Tibbers, Shyvana, Aurora, Jinx, Gwen; at 9 Miss Fortune + Leona (`leona19`). Level 4@2-1 … 8@4-2, push 9. Tank items on Shyvana first (Jinx quest), then Jinx RB/IE/LW, then Gwen. Annie dies in front of Tibbers.
- **Jazz Jhin board:** Jhin, Thresh, Mel, Vladimir, Nasus, K'Sante, Galio, Lucian; Smeech at 9 (flex Miss Fortune / Rell). Nasus is **not** an unlock. Level 4@2-1 … 7@3-7, 8@4-2, then roll for 2★ Jhin and Thresh; level 9 only once both are 2★. Positions are computed from range, level and Vladimir ownership (melee front, ranged back; from level 8 without Vladimir exactly one unit in rows 0–1). Unlocks are ORDER lines (Thresh, Galio, Vladimir, Smeech). Set 19 Leona id is `leona19` (Set 18 keeps `leona`).
- **Reference guides (design-time, not UI):** recommendations are backed by documented outside guides. Guides docs: `req/set19-hyperpop-reroll-guides.md` and `req/set19-jhin-guides.md` (URL, publisher, date fetched, what each guide is authoritative for, a guide cross-check, and possible mismatches). Every **new** strategy must add `req/<setId>-<strategyId>-guides.md` (`req/strategy-template.md` §14, `.cursor/rules/strategy-guides.mdc`) and mark any unsupported decision as unguided. Other existing strategies are not backfilled. Unrelated to the in-app GUIDANCE panel bullet.
- **Pivots:** STRATEGY-only `PIVOT to …` lines when the current opener/comp is dead; coach never auto-switches. Contested checkbox is **not** used for Set 19 pivots in this pass.

### Traits

- **Eclipse (hidden):** needs **3 Solar + 3 Lunar**. Progress shown as `min(3, Solar) + min(3, Lunar)` toward 6; **on** only when both sides ≥ 3.
- **Lunar 3:** 3 Lunar units (Diana, Aphelios, Alune), *or* **2 Lunar units + a worn Lunar Emblem on a unit that is on the board**. Emblem on a Lunar unit does not add a stack. Spatula+Tear in inventory keeps you on the Eclipse *plan* but does **not** flip Eclipse trait on.
- **Solar 3:** Kayle, Sejuani, Leona. **Inferno 3:** Varus, Shen, Amumu. **Rapidfire 3:** Kayle, Varus, Aphelios, Xayah.
- **Secondary in trait panel:** Defender (Leona/Shen/Rammus, need 2), Juggernaut (Sejuani/Amumu, need 2), Elderwood (Xayah/Alistar/LeBlanc/Hecarim, need **3**), Fae (Xayah, need 2), plus Sprykin / Invoker / Brawler / Spellweaver / Vanguard for Teemo Reroll.
- **Tactician items (SPECIAL, +1 board slot each):** Crown / Cape / Shield. Board size = `min(level, 10) +` worn/bench Tactician count (`boardCap`).

### Units (roster)

| Unit | Cost | Traits | Role (coach) |
|------|------|--------|----------------|
| Leona | 1 | Solar, Defender | Front tank (always row 0) |
| Varus | 1 | Inferno, Rapidfire | 2nd carry; preferred Lunar Emblem holder |
| Xayah | 1 | Elderwood, Fae, Rapidfire | **Pivot fallback** only (`fallback: true`) |
| Kayle | 2 | Solar, Rapidfire | Primary carry |
| Sejuani | 2 | Solar, Juggernaut | Center front tank; preferred tank-item sink |
| Shen | 2 | Inferno, Defender | Front tank (adjacent to Sejuani) |
| Diana | 3 | Lunar, Ravager, Vanguard | Front tank-fighter (Lunar body; tank items only) |
| Aphelios | 4 | Lunar, Rapidfire | Lunar body (display ranked only; no carry items) |
| Amumu | 4 | Inferno, Juggernaut | Front tank |
| Alune | 5 | Attuned, Lunar, Spellweaver | Lunar body (display ranked only; no carry items) |

**Board inclusion** (`ECLIPSE_PRIO`): Kayle → Varus → Sejuani → Leona → Shen → Amumu → Diana → Aphelios → Alune.

**Item craft / place / move** (`ITEM_PRIO`): Kayle → Sejuani → Varus → Leona → Shen → Amumu → Diana → Xayah. Do not drive board selection with this list.

**No-Eclipse pivot** (`PIVOT_PRIO`): Kayle, Varus, Sejuani, Leona, Shen, Amumu, Xayah (drop pure Lunar).

**3★ roll targets** (`STAR3`): Kayle, Sejuani, Leona, Shen, Varus.

**Item carries** (`CARRY_IDS`): Kayle, Varus, Xayah. **Tanks** (`TANK_IDS`): Sejuani, Leona, Shen, Amumu, Diana. **Lunar bodies** (`LUNAR_BODIES`): Aphelios, Alune, Diana — park carry items here only when real carries are full.

### Ideal comps & items

Ranked items from each unit’s `ranked` in `src/data.ts` (cheat sheet / SUGGESTED ITEMS). Logic uses `ITEM_PRIO` and must **not** feed carry items to Diana / Aphelios / Alune even when those units show ranked lists for display.

| Unit | Ranked items (priority order) |
|------|-------------------------------|
| Kayle | Rageblade, Jeweled Gauntlet, Deathcap, Gunblade, Giant Slayer, Red Buff |
| Sejuani | Stoneplate, Warmog’s, Spirit Visage, Crownguard, Steadfast, Dragon’s Claw |
| Leona | Stoneplate, Warmog’s, Spirit Visage, Steadfast, Bramble, Protector’s Vow |
| Varus | Shojin, IE, Deathblade, **Lunar Emblem**, Last Whisper, Blue Buff |
| Shen | Stoneplate, Warmog’s, Spirit Visage, Crownguard, Bramble, Dragon’s Claw |
| Diana | Ionic Spark, Stoneplate, Warmog’s, Spirit Visage, Crownguard, Steadfast |
| Aphelios / Xayah | Rageblade, IE, Kraken’s Fury, Deathblade, Giant Slayer, Red Buff |
| Amumu | Stoneplate, Warmog’s, Spirit Visage, Sunfire, Protector’s Vow, Crownguard |
| Alune | Shojin, Blue Buff, Archangel’s, Void Staff, Adaptive Helm, Morello |

**Item order:** Kayle’s 3-item core first (Rageblade, JG, Deathcap — checked on **Kayle’s own slots**). Then Sejuani 3 tank items. Then Varus. Never put carry items on Diana / Aphelios / Alune / tanks. Craft leftover component pairs by stage 4. Lunar Emblem → Varus (or a non-Lunar tank). Skip other emblems in `suggestBuilds`.

**PLACE / REMOVE guards** (avoid advice loops):

- Do not REMOVE carry items off Aphelios/Alune/Diana to the bench when no better holder has a free slot; if already on bench with no better holder, PLACE them back on the Lunar body.
- Do not PLACE↔REMOVE bounce Bloodthirster / Thief’s Gloves onto tanks when carries are full — leave on bench rather than wrong-role PLACE.
- Thief’s Gloves need a unit with all 3 slots empty. ACTIONS never says “PUT … when she has 3 empty slots”: it PLACEs them on the first empty carrier or the STRATEGY section says `HOLD Thief’s Gloves on bench` with the reason (Hyperpop Reroll: `req/strategy-template.md` §4).
- Keep Spatula already parked on a valid emblem holder (avoid PLACE→MOVE bounce).

### Position

Ideal coords (`POS_FRONT` / `POS_STD` / `POS_DBL`); `suggestPositions` then **packs/centers** sparse boards:

- **Front wall ideals (row 0):** Amumu `[0,1]`, Leona `[0,2]`, Sejuani `[0,3]`, Shen `[0,4]`, Diana `[0,5]`. Frontliners never leave row 0. With few tanks, pack adjacent on centered cols (solo tank → `[0,3]`; two → cols `[2,3]`).
- **Standard back** (`POS_STD`, with Kayle): Kayle corner `[3,6]`, Aphelios `[3,5]`, Varus `[2,6]` (both touch Kayle); Alune `[3,4]`, Xayah `[3,3]`.
- **Double Lunar** (`POS_DBL`, Aphelios + Alune): Kayle `[3,6]`, Aphelios `[3,5]`, Alune `[2,6]`, Varus `[2,5]`.
- **Without Kayle:** Varus and other backliners pack on **row 3** (centered), not stranded on the Kayle-clump row-2 hex.
- Carries / Lunar backliners are never suggested on the front row.

### Economy helpers (strategy-owned)

`saveLine` / `buyXpLine` live on the Eclipse strategy — **not** game globals (`logic.ts` keeps `xpToReach` / `goldToBuyXp` / `nextInterest` only).

- Interest bank cap is **50** — never advise `SAVE to 72` (or any target > 50).
- When `interestDisabled`, skip SAVE-to-N and state the BUY XP goal instead.
- Spend-all (low lobby) and SAVE are mutually exclusive — prefer spend-all.

### General strategy (`decide`)

1. **Eclipse plan** (`eclipsePlan`): `true` if 3 Lunar, or 2 Lunar + worn emblem / Spatula+Tear. Before **4-1**, if not yet enabled → `null` (keep Lunar; hold Spatula + Tear). At/after **4-1** with **2 Lunar and no emblem/spat+tear**: stay on plan and **LEVEL to 8 for Alune** (do not roll at 7). Pivot only when that path is dead (already 8+ without Alune and still no emblem, or &lt;2 Lunar).
2. **Economy / levels:**
   - Prefer interest / SAVE until ready to hit **level 6** around **3-2**; bleed / low lobby accelerates. Visible HP pressure lines when under 30 HP (or under 50 with 4 players left).
   - At 6+: roll for missing `STAR3` 3★ above gold floors (~50 / ~30 late; all-in if ≤3 players).
   - After all `STAR3` are 3★: **LEVEL to 8 and beyond** (allow 9+). No blanket “Do not level to 9.” Optional caution only: Eclipse already on at 8 via emblem — don’t greed 9 just for Alune.
3. **Recommended Actions ASAP order:** (1) HP problems (2) board mistakes (3) item mistakes (4) craft now (5) roll / level / econ (6) longer-term notes. ACTIONS vs STRATEGY split in `app.ts` `lineSection` keeps a short Strategy list; do not lead ACTIONS with roll/level/econ or bury board/item fixes under crafts. BUILD BiS lines are STRATEGY, not ACTIONS.

---

### Teemo Reroll (`id: "teemo"`)

Backup when Eclipse units are contested (Kayle / Sejuani / Leona / Diana / Aphelios / Alune). Zero overlap with Eclipse cores.

- **Roster:** Teemo (`teemo18`), Alistar, LeBlanc, Kobuko (`kobuko18`), Veigar, Hecarim, Morgana, Sentinel; flex Rammus; level-9 Kog'Maw.
- **Traits (need = first breakpoint):** Sprykin 3, Invoker 3, Elderwood 3, Brawler 2, Spellweaver 2, Vanguard 2.
- **`BOARD_PRIO`:** teemo18 → alistar → leblanc → kobuko18 → veigar → hecarim → morgana → sentinel → kogmaw → rammus.
- **`ITEM_PRIO`:** teemo18 → alistar → leblanc → morgana → kobuko18 → sentinel → hecarim → rammus → veigar.
- **Positions:** tanks row 0 (Alistar `[0,3]`); Teemo `[3,6]`, LeBlanc `[3,5]`; without Teemo, backliners pack centered on row 3.
- **Leveling:** 4 @ 2-1, 5 @ 2-5, 6 @ 3-2; slow-roll above 50 at 6 until Teemo+Alistar 3★; then 7 → 8 (Morgana/Sentinel) → 9 (Kog'Maw). Never “Do not level to 9.”
- **Eclipse pivot tip:** contested Kayle (or ≥2 of TEEMO_PIVOT_CORE) before 4-1, or dead Eclipse with Teemo/Alistar 2★ — STRATEGY recommends switching; never auto-switches.

## 3. Tests & tooling

| Piece | Role |
|-------|------|
| `tests/harness.ts` | Loads `out/data.js`, `out/logic.js`, `out/sets/18/set.js`, `out/sets/18/strats/eclipse.js`, `out/sets/18/strats/teemo.js` (and set 19) into a `vm` context |
| `tests/game.test.ts` | Game core: recipes, `defaultState` (`contested: {}`), isolateRoster contested sanitize, board primitives, XP math (no `saveLine`/`buyXpLine` globals) |
| `tests/sets/18/strats/eclipse.test.ts` | Set/strategy nesting + migration, SAVE cap 50, interestDisabled, board/item/position/PLACE-REMOVE rules, ASAP vs STRATEGY split, Teemo pivot hooks |
| `tests/sets/18/strats/teemo.test.ts` | Teemo Reroll registration, set data ids, economy, level/roll plan, contested tip, item routing / Morgana rule, positions, ASAP vs STRATEGY |
| `tests/domain/action-capacity.test.ts` | Slot capacity sweep: every set × strategy × 250 deterministic boards; `sets.suggestedActions` and `recommend` never PLACE / COMBINE / MOVE onto a unit with no free slot (oracle in `tests/capacity-oracle.ts`) |
| `tests/domain/action-capacity-guard.test.ts` | Guard on hand-written batches: MOVE into a full unit → HOLD, reroute, in-order fill, merge exception |
| `tests/sets/19/strats/hyperpop-slot-capacity.test.ts` | Hyperpop repro: a Tactician's Shield COMBINE planned onto Kobuko after a MOVE filled him becomes a STRATEGY HOLD |
| `tests/domain/craft-removal.test.ts` | REMOVE-before-COMBINE rule: bench + worn-elsewhere, same unit, both worn on different units, chained batch, Set 18 + Set 19 strategies, UI parse / render / click, all-strategies sweep |
| `tests/sets/19/strats/hyperpop-gold-floor.test.ts` | Hyperpop 50-gold floor note on LEVEL / ROLL spend lines (above, at, below, already below, interest disabled, UI round-trip) |
| `tests/sets/19/strats/hyperpop-thief-gloves.test.ts` | Hyperpop Thief's Gloves: PLACE on the first empty ranked carrier (Tristana, Teemo, Seraphine), STRATEGY HOLD when none is empty, two copies, wrong-section bench entry, and a sweep of every strategy proving no conditional "when she has N empty slots" action text (see `req/strategy-template.md` §4 "Observable state is never delegated") |
| `tests/sets/19/strats/hyperpop-reroll.test.ts` | Hyperpop Reroll (default): registration, roster/traits (Garen not Frontman, `leona19`), econ, unlock slam, dynamic positions (cases A-K, sweep over every roster subset, other-strategy regression pins), items |
| `tests/sets/19/strats/ionic.test.ts` | Ionic Spark: Fast 9 levels, no lv5 slowroll, positions/Annie, tank→Shyvana then Jinx crafts, dead-opener pivot |
| `tests/sets/19/strats/jhin.test.ts` | Jazz Jhin: the 20 acceptance cases of `req/set19-jhin.md` (Fast 8 roll gate, Layout 1/2, item holders, ORDER/STRATEGY lines, pivots, Slayer Emblem) |
| `tests/sets/19/strats/kda.test.ts` | K/DA Reroll: Cases 1–34 of `req/set19-kda.md` |
| `tests/sets/19/strats/jaxdd.test.ts` | JAXDD: Cases 1–15 of `req/set19-jaxdd.md` |
| `tests/sets/19/strats/renegade-reroll.test.ts` | Renegade Reroll: Cases 1–10 of `req/set19-renegade-reroll.md` |
| `tsconfig.tests.json` | Compiles `tests/**/*.ts` → CommonJS under `out-tests/` |
| `npm test` | `npm run prepare:test` (src + tests) then `node --test out-tests/game.test.js out-tests/sets` |
| `.vscode` | Node.js Test Explorer (`connor4312.nodejs-testing`); `nodejs-testing.pretest` runs `npm run prepare:test` so harness sees fresh `out/` + `out-tests/` |

---

## Season update checklist

When meta / set changes, refresh in roughly this order:

- [ ] **Confirm set/patch** in `src/data.ts` header, `README.md`, and this section’s title/patch note.
- [ ] **`data/comps.yaml` / `data/items.yaml` — components/items:** recipes, sprites, roles/emblems.
- [ ] **Set catalogs — units:** roster, costs, traits, sprites, `ranked` orders; trait id lists.
- [ ] **New or updated set folder** `src/sets/<number>/set.ts` + `strats/`; register with `registerSet` / `registerStrategy`.
- [ ] **Strategy file:** split board prio vs `ITEM_PRIO`; `POS_*` + centering rules; `decide` / stage gates; strategy-owned `saveLine`/`buyXpLine`; ASAP action order; PLACE/REMOVE guards.
- [ ] **`src/logic.ts` / `src/app.ts`:** game-owned state; SET/STRATEGY UI only as needed.
- [ ] **`tests/`:** extend `tests/game.test.ts` and/or add `tests/sets/<n>/strats/<id>.test.ts`; update harness script list; run `npm test`.
- [ ] **`assets/`:** unit / item / component sprites if the set art changes.
- [ ] **Smoke-test:** open `out/index.html` (after build), switch SET/STRATEGY, toggle Eclipse vs pivot boards, UPDATE positions, craft Lunar Emblem path, click ACTIONS to apply, confirm ASAP order.
- [ ] **Guides:** for a new strategy, look up current guides (search + fetch) and add `req/<setId>-<strategyId>-guides.md` with URL, publisher, date fetched and what each guide is authoritative for; refresh the dates of the existing Hyperpop Reroll and Jazz Jhin guides docs when their numbers change; mark unsupported decisions unguided (`req/strategy-template.md` §14).
- [ ] **Update this doc** (`req/site-requirements.md`) so the next season handoff stays accurate.
