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

### Main UI surfaces (`src/app.ts` → `out/app.js`)

| Surface | Role |
|---------|------|
| **Controls** | SET / STRATEGY selects; Level (3–10), stage/round, players (2–8), gold / XP / HP / reforger steppers, randomize + interest toggles, UNDO / RESET |
| **ACTIONS** | ASAP advice: board / item / craft / place / move. Craft, place, and move lines are **clickable** buttons that apply the change |
| **ORDER** | Numbered unlock / level checklist between ACTIONS and STRATEGY (Set 19 Hyperpop Reroll). Tips use an `ORDER:` prefix; `coachView.actionSection` returns `order`. Done steps drop off; callout hidden when empty |
| **STRATEGY** | Longer-term notes: SAVE / HOLD / BUY XP / Pivot / BUILD BiS goals, etc. (`lineSection` in `app.ts`) |
| **Position board** | 4×7 hex grid (FRONT labeled). Place / replace / remove / drag-swap. **UPDATE** re-packs via `suggestPositions` (centered front/back when sparse; Kayle-clump when present) |
| **Units** | Team chips by Solar / Inferno / Lunar / Fallback (Xayah). Toggle own, set 1/2/3★ (bronze / silver / gold), three item slots per unit |
| **BENCH** | Component + completed-item **inventory** (not champions). Drag store → bench; drag bench → unit slots; drag off to remove. Reforger can reforge equipped completed items |
| **Store** | Catalog: components, completed items, emblems — drag onto bench or unit slots |
| **Left rail modals** | **SUGGESTED ITEMS**, **RECEPIES** (spelling as in UI), **ITEM EFFECTS** (finished items of the active set grouped by stat: Attack Damage, Ability Power, Attack Speed, Crit, Mana, Health, Armor, Magic Resist; icons only, name in the tooltip; an item appears under every stat its two components give), **TRAITS** |

### Key files for season / meta updates

| File | Touchpoints |
|------|-------------|
| `data/comps.yaml` / `data/items.yaml` | Source of truth for `COMPS` / `ITEMS` (build → `out/data/*.js` globals; `GameData` initializes from them) |
| `src/data.ts` | Shared catalog shell: stages/levels/XP, sprite meta, `LS_KEY`; loads COMPS/ITEMS from YAML-built globals |
| `src/sets/18/set.ts` | `registerSet({ id: "set18", … })` |
| `src/sets/18/strats/eclipse.ts` | Strategy: `ECLIPSE_PRIO` / `ITEM_PRIO` / `PIVOT_PRIO`, `STAR3`, `FRONT`, roles, `POS_*`, `saveLine` / `buyXpLine`, `decide`, `suggestBuilds`, `itemNotes`, `suggestPositions`, action order |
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

- **Hyperpop board:** Ziggs, Kobuko, Seraphine, Lulu, Tristana, Teemo, Swain, Garen. Traits: Hyperpop 5, Frontman 2 (**Kobuko + Swain** — Garen is Synthwave/Choreographer, not Frontman), Choreographer 2 (Lulu + Garen), Arcanist 2 (Ziggs + Swain). 3★: Ziggs/Kobuko/Lulu. Level 4@2-3, 5@3-2, slowroll above 50 until 3★s, then 6@~3-7 (latest 4-1) / 7@4-5 / 8@5-2 / 9@6-2.
- **Ionic board:** Elise, Annie, Tibbers, Shyvana, Aurora, Jinx, Gwen; at 9 Miss Fortune + Leona (`leona19`). Level 4@2-1 … 8@4-2, push 9. Tank items on Shyvana first (Jinx quest), then Jinx RB/IE/LW, then Gwen. Annie dies in front of Tibbers.
- **Jazz Jhin board:** Jhin, Thresh, Mel, Vladimir, Nasus, K'Sante, Galio, Lucian; Smeech at 9 (flex Miss Fortune / Rell). Nasus is **not** an unlock. Level 4@2-1 … 7@3-7, 8@4-2, then roll for 2★ Jhin and Thresh; level 9 only once both are 2★. Layout 1 (Thresh alone in rows 0–1) from level 8, the full front wall below. Unlocks are ORDER lines (Thresh, Galio, Vladimir, Smeech). Set 19 Leona id is `leona19` (Set 18 keeps `leona`).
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
| `tests/sets/19/strats/hyperpop-reroll.test.ts` | Hyperpop Reroll (default): registration, roster/traits (Garen not Frontman, `leona19`), econ, unlock slam, positions, items |
| `tests/sets/19/strats/ionic.test.ts` | Ionic Spark: Fast 9 levels, no lv5 slowroll, positions/Annie, tank→Shyvana then Jinx crafts, dead-opener pivot |
| `tests/sets/19/strats/jhin.test.ts` | Jazz Jhin: the 20 acceptance cases of `req/set19-jhin.md` (Fast 8 roll gate, Layout 1/2, item holders, ORDER/STRATEGY lines, pivots, Slayer Emblem) |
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
- [ ] **Update this doc** (`req/site-requirements.md`) so the next season handoff stays accurate.
