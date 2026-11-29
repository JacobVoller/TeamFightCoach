# Fix Eclipse coach strategy so it matches the coaching rules

The TypeScript rewrite (`src/sets/18/strats/eclipse.ts`, `src/data.ts`) drifted from the Set 18 Eclipse plan this app is supposed to coach. Do not invent a new comp. Restore the rules below, then update `req/site-requirements.md` so it matches the code.

Work in this repo. Do not drive item or board decisions with a single shared priority list when those decisions conflict.

## Source of truth (do not change these rules)

- **Eclipse** activates only with **3 Lunar + 3 Solar**. Lunar 3 means: 3 Lunar units (Diana, Aphelios, Alune), **or** 2 Lunar units + a **worn** Lunar Emblem (Spatula + Tear) on a unit that is **on the board**. An emblem on a Lunar unit does not add a stack. Spatula+Tear in inventory means “you can still play Eclipse — craft and equip the emblem,” not “Eclipse is already on.”
- **At/after 4-1:** you must have 3 Lunar, or 2 Lunar plus the emblem (or the spat+tear to craft it). If you have 2 Lunar and no emblem/spat+tear: **do not slow-roll at 7**. Buy XP to **level 8 to fit Alune** and stay on Eclipse. Pivot only if you cannot hit 8 / Alune.
- **Pivot board** (only when Eclipse is truly dead): Kayle, Varus, Sejuani, Leona, Shen, Amumu, Xayah. Drop the pure Lunar line.
- **Item order:** Kayle’s 3-item core first (Rageblade, Jeweled Gauntlet, Rabadon’s). Then Sejuani gets **3 tank items** (Warmog’s, Bramble, Gargoyle’s, Spirit Visage, Crownguard, Claw, etc.). Then Varus is the 2nd carry. **Never** put carry items on Diana, Aphelios, Alune, or tanks.
- **Slam** leftover component pairs into items (by stage 4 at the latest). Don’t leave raw components sitting on units when a completed item can be crafted.
- After Kayle / Sejuani / Leona / Shen / Varus are **3★**, **level to 8 and beyond**. Do not stay at 6 or 7. Do not hard-block 9/10. The only 9-caution: don’t greed 9 just for Alune if Eclipse is already on at 8 via the emblem.
- **Position:** Sejuani is the center front tank; Shen is adjacent to her. Full front wall on row 0: Amumu, Leona, Sejuani, Shen, Diana. **Tuck the carries in the back-row corner:** Kayle sits in the corner at `[3,6]`. Varus and the Lunar backliners sit next to her so Kayle stays adjacent to Lunar. Keep a separate Double Lunar layout when both Aphelios and Alune are on the board, also tucked into that same corner. Frontliners (Leona, Sejuani, Shen, Amumu, Diana) are never placed off row 0, including early game when you have few or no other tanks — do not park Leona on row 1.

Traits (unchanged): Solar = Kayle, Sejuani, Leona. Lunar = Diana, Aphelios, Alune. Inferno = Varus, Shen, Amumu. Rapidfire = Kayle, Varus, Aphelios, Xayah.

---

## 1. Restore unit / item / board constants

**`src/sets/18/strats/eclipse.ts` (top of file)**

Split board order from item order. Today `ECLIPSE_PRIO` is `["aphelios", "kayle", "sejuani", "diana", "alune", "leona", "amumu", "shen", "varus"]` — that benches Varus/Shen, items Aphelios first, and is the root bug.

Set:

```js
var STAR3 = ["kayle", "sejuani", "leona", "shen", "varus"];
// Board inclusion (do not bench Varus for a 1★ Lunar)
var ECLIPSE_PRIO = ["kayle", "varus", "sejuani", "leona", "shen", "amumu", "diana", "aphelios", "alune"];
var PIVOT_PRIO = ["kayle", "varus", "sejuani", "leona", "shen", "amumu", "xayah"];
// Item craft / place / move (Kayle, then Sejuani, then Varus)
var ITEM_PRIO = ["kayle", "sejuani", "varus", "leona", "shen", "amumu", "diana", "xayah"];
var FRONT = ["amumu", "leona", "sejuani", "shen", "diana"];
var TANK_IDS = ["sejuani", "leona", "shen", "amumu", "diana"];
var CARRY_IDS = ["kayle", "varus", "xayah"]; // Aphelios / Alune are Lunar bodies, not item carries
```

Use `ITEM_PRIO` (not `ECLIPSE_PRIO`) in `suggestBuilds`, `itemDest`, `relocateDest` (non-emblem), `bestHolder`, `isCompUseful` / `isItemUseful`, and leftover pairing. Keep `ECLIPSE_PRIO` / `PIVOT_PRIO` only for `selectForBoard` / `suggestPositions` / `suggestedBoardIds`.

Lunar Emblem still prefers **Varus**, then a front tank with a free slot (`emblemHolderDest` / `suggestBuilds` emblem branch). That is already right; don’t let `ITEM_PRIO` send the emblem to Kayle.

**Positions — restore the coached front wall, tuck carries in the back-row corner, and keep Double Lunar** (replace current `POS_FRONT` / `POS_STD` / `POS_DBL`, and make `layoutMap` / `suggestPositions` actually use Double Lunar when both Aphelios and Alune are selected).

Row 3 is an odd hex row, so Kayle at `[3,6]` has only two neighbors: `[3,5]` and `[2,6]`. Put a Lunar on one and Varus (standard) or the other Lunar (double) on the other, so Kayle stays adjacent to Lunar.

```js
var POS_FRONT = { amumu: [0, 1], leona: [0, 2], sejuani: [0, 3], shen: [0, 4], diana: [0, 5] };
// Standard: Kayle in the back-right corner; Aphelios beside her; Varus on the only other adjacent hex.
var POS_STD = Object.assign({ kayle: [3, 6], aphelios: [3, 5], varus: [2, 6], alune: [3, 4], xayah: [3, 3] }, POS_FRONT);
// Double Lunar: both Lunars touch Kayle; Varus sits at [2,5] touching both Lunars.
var POS_DBL = Object.assign({ kayle: [3, 6], aphelios: [3, 5], alune: [2, 6], varus: [2, 5], xayah: [3, 3] }, POS_FRONT);
```

Do not leave Leona/Diana on row 1 — including early game (stage 2-x / 3-x) when few or no other tanks are owned. Sejuani stays [0,3] with Shen beside her. `suggestPositions` / `placementNotes` must never suggest a frontliner (Leona, Sejuani, Shen, Amumu, Diana) off row 0, and never suggest a carry (Kayle, Varus, Aphelios, Alune, Xayah) on the front row.

**`src/data.ts` — restore ranked items** to the cheat-sheet / original coach lists (especially Diana / Aphelios / Alune / Kayle / Sejuani):

| Unit | `ranked` |
|---|---|
| Kayle | `rb, jg, dcap, gb, gs, red` |
| Sejuani | `gargoyle, warmog, visage, crown, steadfast, claw` |
| Leona | `gargoyle, warmog, visage, steadfast, bramble, vow` |
| Varus | `shojin, ie, db, lunar, lw, blue` |
| Shen | `gargoyle, warmog, visage, crown, bramble, claw` |
| Diana | `spark, gargoyle, warmog, visage, crown, steadfast` (tank items, not EoN / HoJ / BT / Rapidfire Emblem) |
| Aphelios / Xayah | `rb, ie, kraken, db, gs, red` (display only; logic must not feed them carry items) |
| Amumu | `gargoyle, warmog, visage, sunfire, vow, crown` |
| Alune | `shojin, blue, arch, void, helm, morello` (no JG, no Deathcap) |

`suggestBuilds` must skip emblems other than the Lunar Emblem plan (Diana must not consume Pan+Bow for a Rapidfire Emblem). It must also **not** `give()` carry items to Diana / Aphelios / Alune even if those items appear in `ranked`.

---

## 2. Item routing bugs to fix

**`itemDest` / `bestHolder` / `suggestBuilds`:** a ranked match on Aphelios, Alune, or Diana must not beat Kayle / Sejuani / Varus. Carry-role items go Kayle → Varus → (pivot) Xayah only. Tank-role items go Sejuani first, then other `TANK_IDS`.

**`itemNotes` (around the carry-on-tank / tank-on-carry moves and the Kayle core check):**

- Move carry items off Diana, Aphelios, and Alune onto Kayle (or Varus if Kayle is full), same as off tanks.
- The Kayle core check (`rb` / `jg` / `dcap`) must look at **Kayle’s own items**, not “the item exists anywhere on the board.” If Aphelios is holding Rageblade, Kayle is still missing Rageblade — say so and MOVE it.
- Restore a slam warning when a unit is still wearing a raw component and a completed item can be crafted, especially at/after 4-1.

**`hasLunarEmblem`:** count the emblem only if it is worn by a unit **on the board** (`st.placed`), not a benched unit. Same for marking Eclipse `on` in `traitCounts` — inventory Spatula+Tear must not flip Eclipse to on.

---

## 3. `decide()` / 4-1 / leveling (`eclipse.ts`)

Replace the current 4-1 behavior that immediately sets `eclipsePlan` false and then **rolls at 7** on the pivot line when STAR3 are missing.

- `eclipsePlan` may still treat spat+tear as “emblem available” for *staying on the Eclipse plan*.
- New branch in `decide`, at/after 4-1, when `lunarCount == 2` and there is no worn emblem and no spat+tear: if level < 8, action is **LEVEL** (“Buy XP to 8 and add Alune for Lunar 3 / Eclipse. Do not roll at 7 with only 2 Lunar”). Pivot only when that path is dead (already 8+ without Alune and still no emblem, or no way to hit 8).
- After all `STAR3` are 3★: buy XP to 8, then allow 9+ . **Delete** the blanket lines `"Do not level to 9"` and `"Do not buy XP further"` (including the pivot path at lines ~763–766 and the post-3★ block at ~827–860). Optional caution only: “Eclipse is already on — don’t greed 9 just for Alune.”
- Restore visible HP pressure lines when bleeding (under 30 HP, or under 50 with 4 players left), so they can be ordered first in Recommended Actions.

---

## 4. Recommended Actions order

Jacob’s ASAP order (this was the previous coach page, then it got inverted):

1. HP problems  
2. Board mistakes (wrong hex, Sejuani not front, carry in front, Kayle not next to Lunar, bench extras)  
3. Item mistakes (wrong holder, carry items on Lunar/tanks, Sejuani under-itemized, raw components to slam)  
4. Craft now (Kayle core first, then Sejuani tanks, then Varus / Lunar Emblem)  
5. Roll, level, or econ  
6. Longer-term notes (holds, “need a second component,” optional 9 caution)

Fix this in `suggestedActions` (it currently pushes `focus.reasons` first and `placementNotes` last) and in `src/app.ts` `lineSection` / the ACTIONS vs STRATEGY split. Keep a single short Strategy sentence plus a numbered Recommended Actions list in that order. Do not lead the actionable list with roll/level/econ, and do not bury board/item fixes under crafts.

---

## Acceptance checks (do these)

1. Level 7, 2 Lunar, no emblem, no spat+tear, stage 4-1+: advice is **level to 8 for Alune**, not “pivot and roll for 3★,” and not “stay 7 and roll.”
2. Kayle + Aphelios both on the board, Rageblade (or bow+rod) available: craft/place/move **on Kayle**, never Aphelios. Same for JG / Deathcap vs Alune.
3. Carry item on Aphelios, Diana, or Alune: action is MOVE it onto Kayle (or Varus if Kayle is full).
4. Sejuani owned with empty slots and another tank holding more tank items: move tank items onto Sejuani **before** itemizing Varus further.
5. Full Eclipse roster at level 7 (7 slots): suggested board keeps **Kayle, Varus, Sejuani** and does **not** bench Varus in favor of Aphelios / Alune / Diana.
6. Lunar Emblem still goes to Varus (or a non-Lunar tank if Varus is full / off-board). Eclipse is not marked on while the emblem sits on a benched unit.
7. After all STAR3 are 3★ at level 6 or 7: **LEVEL** toward 8+, never “stay 6/7.” No generic “Do not level to 9.”
8. Recommended Actions come out in the ASAP order above (HP, board, items, craft, econ, later).
9. Position update: Sejuani at front center with Shen adjacent; Leona and Diana on the front row, not row 1. Kayle is in the back-row corner `[3,6]`, with Varus and Lunar backliners next to her (adjacent to Lunar in both `POS_STD` and `POS_DBL`). Double Lunar layout is used when both Aphelios and Alune are on the board. Early game with few/no tanks, Leona is still suggested on row 0 — never “move Leona to row 1 / the second row.”

Update `req/site-requirements.md` section 2 so `ECLIPSE_PRIO`, `ITEM_PRIO`, item tables, 4-1/Alune rule, leveling, action order, and corner positions match the fixed code.

---

## 5. Unit test framework + tests for these rules

### Framework

This repo compiles classic (non-module) TypeScript under `src/` to `out/` via `tsc` (`scripts/build.sh`, `package.json` `"build": "tsc -p . && node scripts/copy-static.js"`), then copies `src/index.html` + `src/styles.css` into `out/` so `out/index.html` can load scripts under `file://`. Do **not** convert the app to ESM just to test it.

Use **Node’s built-in `node:test` + `assert`** (no Jest/Vitest). That stays dependency-light and matches the classic-script build. Write tests as TypeScript under `tests/` (`tsconfig.tests.json` → CommonJS in `out-tests/`). `npm run prepare:test` builds `src/` → `out/` and `tests/` → `out-tests/`, then the harness (`tests/harness.ts`) uses `node:vm` / `node:fs` so `data.js`, `logic.js`, and each `out/sets/<setId>/*.js` run as scripts and expose the same globals the page uses (`defaultState`, `decide`, `suggestPositions`, `placementNotes`, `suggestBuilds`, `itemNotes`, `suggestedActions`, `itemDest`, `hasLunarEmblem`, `eclipsePlan`, `eclOf`, `traitCounts`, `pairItem`, `canMake`, `boardCap`, `areAdj`, `worn`, `ITEM`, `UNIT`, …).

Add to `package.json`:

```json
"scripts": {
  "build": "tsc -p . && node scripts/copy-static.js",
  "build:tests": "tsc -p tsconfig.tests.json",
  "prepare:test": "npm run build && npm run build:tests",
  "test:node": "node --test out-tests/game.test.js out-tests/sets",
  "test": "npm run prepare:test && npm run test:node"
}
```

**Layout (discover strategy suites automatically; a strategy may ship with no tests):**

- `tests/harness.ts` — load `out/` scripts into a shared context and return it.
- `tests/game.test.ts` — **required** suite for the game core: item recipes (`pairItem`, `ITEMS` recipes, `canMake`), board/placement primitives (`boardCap`, `areAdj`, `hexNeighbors`, `placeUnit` / `moveOrSwap`), and state (`defaultState`, `gearSlots` / `worn`). Not strategy-specific win conditions.
- `tests/sets/18/strats/eclipse.test.ts` — optional per-strategy suite for the current Eclipse plan. Future strategies add `tests/sets/<n>/strats/<id>.test.ts` or add no file at all.

Do not fail the test run if `tests/sets/` is empty (the runner should simply run zero strategy files). `npm test` must be the one command.

### Eclipse strategy tests

In `tests/sets/18/strats/eclipse.test.ts`, cover every acceptance check plus the early-game Leona bug. Use a fixture helper. The following is the expected skeleton — keep the real function names, fill any obvious wiring, and make these assertions pass after the strategy fixes.

```ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach } from "../../../harness";

const c = loadCoach();

function st(over) {
  const base = c.defaultState();
  const next = Object.assign({}, base, over);
  if (over && over.stars) next.stars = Object.assign(c.emptyStars(), over.stars);
  if (over && over.comps) next.comps = Object.assign(c.emptyComps(), over.comps);
  if (over && over.gear) next.gear = Object.assign(c.emptyGear(), over.gear);
  return next;
}
function texts(actions) {
  return actions.map((a) => (typeof a === "string" ? a : (a.text || "")));
}
function posOf(placed, id) {
  const p = placed.find((x) => x.id === id);
  return p ? p.pos : null;
}

describe("set18-eclipse", () => {
  it("4-1 with 2 Lunar, no emblem, no spat+tear, level 7: LEVEL to 8 for Alune, do not roll at 7", () => {
    const s = st({
      level: "7", gold: "50", stage: "4-1",
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, shen: 2, diana: 2, aphelios: 1 },
      comps: { spatula: 0, tear: 0 },
    });
    const focus = c.decide(s);
    assert.equal(focus.action, "LEVEL");
    assert.equal(focus.eclipse, true); // still on the Eclipse plan, hunting Alune
    const blob = (focus.reasons || []).join(" ");
    assert.match(blob, /8/);
    assert.match(blob, /Alune|Lunar/i);
    assert.doesNotMatch(blob, /PIVOT off Eclipse/i);
    assert.doesNotMatch((focus.reasons || [])[0] || "", /^ROLL\b/);
  });

  it("Rageblade / bow+rod goes to Kayle, never Aphelios; JG/Deathcap never Alune", () => {
    const s = st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, aphelios: 2, alune: 1, varus: 2, sejuani: 2 },
      comps: { bow: 1, rod: 2, gloves: 1 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "aphelios", pos: [3, 5], stars: 2 },
        { id: "alune", pos: [2, 6], stars: 1 },
        { id: "varus", pos: [2, 5], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
      ],
    });
    const built = c.suggestBuilds(s, c.eclOf(s));
    const rb = built.builds.filter((b) => b.item && b.item.id === "rb");
    assert.ok(rb.length, "should suggest Rageblade");
    assert.equal(rb[0].unit, "kayle");
    assert.ok(!built.builds.some((b) => b.unit === "aphelios" && b.item && b.item.id === "rb"));
    assert.ok(!built.builds.some((b) => b.unit === "alune" && b.item && (b.item.id === "jg" || b.item.id === "dcap")));
    const dest = c.itemDest(c.ITEM.rb, null, s, c.eclOf(s), {});
    assert.equal(dest, "kayle");
  });

  it("moves carry items off Aphelios / Diana / Alune onto Kayle", () => {
    const gear = c.emptyGear();
    gear.aphelios = [{ kind: "item", id: "rb" }, null, null];
    const s = st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, aphelios: 2, sejuani: 2, varus: 2 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "aphelios", pos: [3, 5], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
      ],
    });
    const notes = c.itemNotes(s).map((n) => (typeof n === "string" ? n : n.text)).join(" ");
    assert.match(notes, /MOVE /);
    assert.match(notes, /Rageblade|Guinsoo/i);
    assert.match(notes, /Aphelios/);
    assert.match(notes, /Kayle/);
  });

  it("moves tank items onto Sejuani before further Varus items when she has empty slots", () => {
    const gear = c.emptyGear();
    gear.shen = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, null];
    const s = st({
      level: "7", stage: "4-1",
      stars: { kayle: 3, sejuani: 2, shen: 2, varus: 2 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "shen", pos: [0, 4], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
      ],
    });
    const notes = c.itemNotes(s).map((n) => (typeof n === "string" ? n : n.text)).join(" ");
    assert.match(notes, /Sejuani/);
    assert.match(notes, /Shen|tank/i);
  });

  it("level 7 full roster: suggested board keeps Kayle, Varus, Sejuani; does not bench Varus for Aphelios/Alune/Diana", () => {
    const s = st({
      level: "7", stage: "4-2",
      stars: { kayle: 2, varus: 2, sejuani: 2, leona: 2, shen: 2, amumu: 1, diana: 2, aphelios: 1, alune: 1 },
    });
    const placed = c.suggestPositions([], s);
    const ids = placed.map((p) => p.id);
    assert.ok(ids.includes("kayle"));
    assert.ok(ids.includes("varus"));
    assert.ok(ids.includes("sejuani"));
    assert.equal(placed.length, c.boardCap(s)); // 7
  });

  it("Lunar Emblem goes to Varus; Eclipse is off if the emblem is only on a benched unit", () => {
    const gear = c.emptyGear();
    gear.varus = [{ kind: "item", id: "lunar" }, null, null];
    const s = st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, sejuani: 2, leona: 2, varus: 2, diana: 2, aphelios: 1 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "leona", pos: [0, 2], stars: 2 },
        { id: "diana", pos: [0, 5], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 1 },
        // varus owned but not placed — emblem is on the bench
      ],
    });
    assert.equal(c.hasLunarEmblem(s), false);
    const focus = c.decide(s);
    const ecl = (focus.traits || []).find((t) => t.name === "Eclipse");
    assert.ok(ecl);
    assert.equal(ecl.on, false);
  });

  it("after all STAR3 are 3-star at level 6/7: LEVEL toward 8+, no 'Do not level to 9'", () => {
    const s = st({
      level: "7", gold: "80", stage: "5-1",
      stars: { kayle: 3, sejuani: 3, leona: 3, shen: 3, varus: 3, diana: 2, aphelios: 2 },
    });
    const focus = c.decide(s);
    assert.equal(focus.action, "LEVEL");
    const blob = (focus.reasons || []).join(" ");
    assert.doesNotMatch(blob, /Do not level to 9/);
    assert.doesNotMatch(blob, /Do not buy XP further/);
  });

  it("Recommended Actions order is HP, board, items, craft, econ, later", () => {
    const gear = c.emptyGear();
    gear.aphelios = [{ kind: "item", id: "rb" }, null, null];
    const s = st({
      level: "7", gold: "20", hp: "20", stage: "4-1",
      stars: { kayle: 2, sejuani: 2, leona: 1, varus: 2, diana: 2, aphelios: 1 },
      comps: { bow: 1, rod: 1 },
      gear,
      placed: [
        { id: "kayle", pos: [0, 3], stars: 2 }, // carry wrongly on front — board fix
        { id: "sejuani", pos: [3, 3], stars: 2 }, // tank not front
        { id: "leona", pos: [0, 2], stars: 1 },
        { id: "varus", pos: [3, 6], stars: 2 },
        { id: "diana", pos: [0, 5], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 1 },
      ],
    });
    const focus = c.decide(s);
    const built = c.suggestBuilds(s, focus.eclipse);
    const spots = c.placementNotes(s.placed, s);
    const mistakes = c.itemNotes(s);
    const actions = c.suggestedActions(s, focus, spots, mistakes, built);
    const lines = texts(actions);
    function firstIndex(re) {
      return lines.findIndex((t) => re.test(t));
    }
    const iHp = firstIndex(/Under \d+ HP|spend everything|spend to stabilize/i);
    const iBoard = firstIndex(/MOVE (Kayle|Sejuani)|front row|back row/i);
    const iItem = firstIndex(/MOVE .+ off Aphelios|MOVE .+ onto Kayle|Raw /i);
    const iCraft = firstIndex(/COMBINE |Craft |BUILD /i);
    const iEcon = firstIndex(/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/);
    assert.ok(iHp >= 0 && iBoard >= 0 && iItem >= 0 && iCraft >= 0 && iEcon >= 0, lines.join(" | "));
    assert.ok(iHp < iBoard && iBoard < iItem && iItem < iCraft && iCraft < iEcon, lines.join(" | "));
  });

  it("Kayle is in the back-row corner [3,6] and adjacent to a Lunar in STD and DBL", () => {
    const std = st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, varus: 2, aphelios: 2, sejuani: 2, leona: 2, shen: 2 },
    });
    const stdPos = c.suggestPositions([], std);
    assert.deepEqual(posOf(stdPos, "kayle"), [3, 6]);
    const kayle = stdPos.find((p) => p.id === "kayle");
    const lunar = stdPos.find((p) => p.id === "aphelios" || p.id === "alune");
    assert.ok(lunar, "a Lunar should be on the standard board when owned");
    assert.ok(c.areAdj(kayle.pos, lunar.pos), "Kayle must be adjacent to Lunar");

    const dbl = st({
      level: "8", stage: "5-1",
      stars: { kayle: 3, varus: 2, aphelios: 2, alune: 1, sejuani: 2, leona: 2, shen: 2, diana: 2 },
    });
    const dblPos = c.suggestPositions([], dbl);
    assert.deepEqual(posOf(dblPos, "kayle"), [3, 6]);
    const k2 = dblPos.find((p) => p.id === "kayle");
    for (const lid of ["aphelios", "alune"]) {
      const lp = dblPos.find((p) => p.id === lid);
      assert.ok(lp, lid + " should be placed in Double Lunar");
      assert.ok(c.areAdj(k2.pos, lp.pos), "Kayle must touch " + lid + " in Double Lunar");
    }
  });

  it("early game, few/no tanks: Leona is suggested on the front row, never moved to row 1", () => {
    const s = st({
      level: "5", gold: "20", stage: "2-4",
      stars: { leona: 2, kayle: 1 }, // no Sejuani / Shen / Amumu
    });
    const placed = c.suggestPositions([], s);
    const leona = placed.find((p) => p.id === "leona");
    assert.ok(leona, "Leona should be placed");
    assert.equal(leona.pos[0], 0, "Leona belongs on the front row, even with no other tanks");
    const notes = (c.placementNotes(placed, s).notes || []).join(" ");
    assert.doesNotMatch(notes, /MOVE Leona to row 1|second row/i);
  });

  it("frontliners stay on row 0; carries are never suggested on the front row", () => {
    const s = st({
      level: "8", stage: "4-5",
      stars: { kayle: 3, varus: 2, sejuani: 2, leona: 2, shen: 2, amumu: 1, diana: 2, aphelios: 2, alune: 1 },
    });
    const placed = c.suggestPositions([], s);
    const front = ["leona", "sejuani", "shen", "amumu", "diana"];
    const carries = ["kayle", "varus", "aphelios", "alune", "xayah"];
    for (const id of front) {
      const p = placed.find((x) => x.id === id);
      if (p) assert.equal(p.pos[0], 0, id + " must be on row 0");
    }
    for (const id of carries) {
      const p = placed.find((x) => x.id === id);
      if (p) assert.notEqual(p.pos[0], 0, id + " must not be on the front row");
    }
    const notes = (c.placementNotes(placed, s).notes || []).join(" ");
    assert.doesNotMatch(notes, /MOVE (Leona|Sejuani|Shen|Amumu|Diana) to row 1|second row/i);
  });
});
```

Also add a couple of game-core tests in `tests/game.test.ts` (recipes for Rageblade = bow+rod, Lunar Emblem = spatula+tear, `defaultState` shape, `areAdj` on the corner hexes `[3,6]`–`[3,5]` and `[3,6]`–`[2,6]`).
