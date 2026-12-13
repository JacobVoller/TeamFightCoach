# Hyperpop Reroll: dynamic unit positioning (replace the static end-game layout)

Scope: **only the Set 19 `hyperpop-reroll` strategy.** Do not change Jazz Jhin, Ionic Spark, any Set 18 strategy, or any shared helper (`board.ts`, `coach.ts`, `sortByStars`, `colsCentered`, ...). Standing rules: Hyperpop Reroll stays `strategies[0]` and the default. Do not add a "Contested" checkbox, field or flag anywhere. No "round won" button (the existing Increment button is the manual advance). A MOVE hint for **items** still requires Reforger >= 1; this prompt only touches **hex** MOVE notes.

Read first: `src/sets/19/strats/hyperpop-reroll/hyperpop-reroll.ts` (`POS_FRONT`, `POS_STD`, `suggestPositions`, `placementNotes`, about lines 321-330 and 386-578, plus the `registerStrategy("set19", { id: "hyperpop-reroll" ... })` call at the bottom), `policies/constants.ts`, `src/sets/19/strats/jhin.ts` (`suggestPositions` / `isFront` / `orderGroup`, the pattern to copy), `req/prompts/jhin-dynamic-positioning.md` (style reference), `tests/sets/19/strats/hyperpop-reroll.test.ts` (test at ~line 333, "positions: ...").

Code constraints you must respect (same as the other prompts): TypeScript target ES5, lib ES2015, `module: None` (classic scripts, no imports). Use `indexOf`, not `includes`; no `Object.entries/values`. Do **not** add a new source file (classic-script loading would need `index.html` and validate-scripts wiring). Keep the algorithm in `hyperpop-reroll.ts`, static tables in `policies/constants.ts` (expose through a getter like the existing `get FRONT()`).

**Working-tree note.** `hyperpop-reroll.ts`, `components.ts`, `coach.ts` and others currently have uncommitted edits from the Strategy GUIDANCE panel work (`req/prompts/strategy-guidance-panel.md`). Keep every one of those edits. This prompt only touches the position tables, `suggestPositions`, the hex part of `placementNotes` and the two registration lines `posFront` / `posStd`. The GUIDANCE prompt says "do not change board positions", so the two prompts do not overlap. Do not touch GUIDANCE, PLAY, ORDER, ACTIONS or item logic.

## Hex notation

`[row, col]`, row 0 = front, row 3 = back, cols 0-6. The UI shows 1-indexed ("row 4, column 7" = `[3,6]`). Odd rows are drawn shifted half a hex right, so `[1,c]` touches `[0,c]` and `[0,c+1]`.

## The bug

Hyperpop positions are a lookup of the **end-game** board. `POS_STD` hard-codes a hex for each of the eight Hyperpop units (Ziggs `[3,0]`, Lulu `[3,2]`, Tristana `[3,4]`, Teemo `[3,5]`, Seraphine `[3,6]`; the three tanks centred in row 0 at `[0,2] [0,3] [0,4]` by `colsCentered`) and `suggestPositions` places every owned unit on its end-game hex. Result: a level 4 board is the final board with holes in it, and the same hexes are shown all game. Anything not in the table (Elise, Galio, Annie ...) falls through to `firstEmpty`, with no check on melee vs ranged.

Three things are also wrong with the *goal* board itself (evidence below):
1. **Ziggs is in the far-left corner.** I want him at `[3,6]` (row 4, last column) so he sits in the corner hex if I get a champion-hex augment.
2. **Tristana sits in the middle of the carries** (`[3,4]`, between Lulu and Teemo). Every guide isolates her in the far corner as bait.
3. **Seraphine holds the corner** opposite Ziggs, so the two main carries are split and Tristana is wedged between them. Blitz and TFT Academy keep Ziggs and Seraphine side by side (Mobalytics has Lulu between them).
(Also: all three tanks stand in row 0. Blitz, TFT Academy and TFT Desk put Kobuko alone in row 0 and Swain / Garen in row 1.)

## Decision: the goal board (level 8, everyone fielded)

Back row is mirrored from Blitz / TFT Academy so Ziggs is on the right, and shifted one hex so he stands in `[3,6]` exactly. Mobalytics also has him at `[3,6]`.

| unit | hex | UI |
|---|---|---|
| Kobuko | `[0,3]` | row 1, col 4 |
| Garen | `[1,2]` | row 2, col 3 |
| Swain | `[1,3]` | row 2, col 4 |
| Tristana | `[3,0]` | row 4, col 1 (far-corner bait) |
| Lulu | `[3,3]` | row 4, col 4 |
| Teemo | `[3,4]` | row 4, col 5 |
| Seraphine | `[3,5]` | row 4, col 6 |
| Ziggs | `[3,6]` | row 4, col 7 (corner) |

```
row 0 (front)    .   .   .   Ko  .   .   .
row 1              .   .   Ga  Sw  .   .   .
row 2            .   .   .   .   .   .   .      (empty at the goal board)
row 3              Tr  .   .   Lu  Te  Se  Zi
```

Why: the sources agree on (a) Tristana alone in the opposite corner as bait against jumpers, (b) the carries Ziggs / Seraphine / Teemo bunched on the carry side with Lulu (support) on the inside end, (c) a 3-star Kobuko as the first thing the enemy hits. They disagree on Kobuko solo (Blitz, TFT Academy, TFT Desk) vs a flat three-tank wall (Mobalytics, PivotTFT). Solo Kobuko wins 3-2 and keeps Swain / Garen out of row 0, so they live to hold leftover tank items. Seraphine sits next to Ziggs and Teemo goes inside her, because Teemo only arrives late: Seraphine never has to move when he does. Mobalytics orders the middle differently (Lulu next to Ziggs); that is why, before Teemo exists, the unit with the most damage items (usually Lulu holding Teemo's items) takes the hex next to Ziggs.

Sources (read 2026-12-13): Blitz Hyperpop Reroll diagram (screenshot supplied by me); TFT Academy https://tftacademy.com/tierlist/comps/set-19-hyperpop-reroll (page data: Kobuko 3, Swain 9, Ziggs 21, Seraphine 22, Teemo 23, Lulu 24, Tristana 27, i.e. Kobuko `[0,3]`, Swain `[1,2]`, back row Ziggs / Seraphine / Teemo / Lulu in cols 0-3, Tristana `[3,6]`); Mobalytics https://mobalytics.gg/tft/comps-guide/hyper-pop-3M8yhC5RAV9atbxt8QeSlEeGvgi (board image: Garen `[0,1]`, Swain `[0,2]`, Kobuko `[0,4]`, Tristana `[3,0]`, Teemo `[3,3]`, Seraphine `[3,4]`, Lulu `[3,5]`, Ziggs `[3,6]`); PivotTFT https://www.pivottft.com/comps/hyperpop-ziggs-reroll/ ("Ziggs and Seraphine take opposite back corners", the source of the current TFC board); TFT Desk https://tftdesk.com/en/comps/hyperpop-ziggs-seraphine/ (solo Kobuko front, off-tanks one row back, "anchor Kobuko + Garen in front of Ziggs"); METAsrc https://www.metasrc.com/tft/comps/hyperpop-ziggs (Ziggs / Kobuko / Tristana variant: Tristana in the corner as bait, mirror the whole backline if threats come from the other side).

## Role data

`UnitDef.range` already exists for every Set 19 unit (ziggs 4, kobuko 1, lulu 4, tristana 4, teemo 4, seraphine 4, swain 1, garen 1, elise 1, galio 1, annie 1 ...). **Do not add or change any range value.** Spot-check that those eleven are present before you start; if one is missing, add only that one. Role comes from range, exactly like Jhin: **front group = `range <= 1`; everything else, and any unit with no range, is back group.** Do not hand-maintain a second list of melee units.

## New algorithm for suggestPositions(placed, st)

Keep the existing unit selection exactly as is: `ownedPlacedPool(st, placed)` then `selectForBoard(pool, boardCap(st), BOARD_PRIO)` (when `st` is null, use `placed` as is). That part is already dynamic. Replace everything after it, and delete `POS_FRONT` and `POS_STD`. After selection, sort the selected ids by id first so the later steps never depend on input order.

Constants (put in `policies/constants.ts`):
- `TANK_ORDER = ["kobuko", "garen", "swain"]`
- `ANCHOR_HEX = [0, 3]`
- `SECOND_LINE_HEX = { swain: [1, 3], garen: [1, 2] }`
- `ROW0_FILL = [4, 2, 5, 1, 6, 0]` (cols, right of the anchor first)
- `OVERFLOW_FRONT_COLS = [3, 2, 4, 1, 5, 0, 6]` (used for row 1, then row 2)
- `CARRY_HEX = [3, 6]`
- `BAIT_HEX = [3, 0]`
- `BAIT_MIN_BACK = 5`
- `BACK_COLS = [6, 5, 4, 3, 2, 1, 0]`
- `GOAL_BACK_ORDER = ["seraphine", "teemo", "lulu", "tristana"]`
- `EARLY_BACK_ORDER = ["seraphine", "lulu", "tristana"]`

**Front group** (range <= 1), ordered by `TANK_ORDER` first, then every other melee unit by id.
1. The first unit is the **anchor** and takes `ANCHOR_HEX` `[0,3]`.
2. If the anchor is Kobuko: Swain takes `[1,3]` and Garen takes `[1,2]` (fixed slots, so they do not depend on who else is on the board).
3. Every remaining front unit (filler melee such as Elise / Galio / Annie, and Swain / Garen when Kobuko is not the anchor) takes the first free hex of row 0 in `ROW0_FILL` order, then row 1 in `OVERFLOW_FRONT_COLS` order, then row 2. A front unit is never placed in row 3.

**Back group** (range >= 2 or unknown).
1. **Ziggs always takes `CARRY_HEX` `[3,6]`** when he is selected.
2. **Bait.** If Tristana is selected and the back group (Ziggs included) has **5 or more** units, Tristana takes `BAIT_HEX` `[3,0]`. With fewer back units she is an ordinary back unit (a compact board, no isolated unit).
3. **Ranking of everybody else in the back group.**
   - If **Teemo is selected** (owned and on the board): fixed order `GOAL_BACK_ORDER` (seraphine, teemo, lulu, tristana), Tristana skipped if she is bait, then any other back unit by id. Item counts are ignored.
   - If **Teemo is not selected**: the carry-adjacent hexes belong to whoever is the current main damage. Rank Seraphine, Lulu and Tristana by the number of **completed damage items** they wear (`worn(st, id)` entries with `kind === "item"` and an id in `DAMAGE_ITEM_IDS`; components do not count), highest first; ties by `EARLY_BACK_ORDER` index. Then any other back unit by id. If `st` is null all counts are 0. This is what puts Lulu next to Ziggs while she is holding Teemo's items.
4. Fill the ranked list into row 3 using `BACK_COLS` (first free col; Ziggs and bait already took theirs). The first ranked unit therefore gets `[3,5]`, the next `[3,4]`, and so on. If Ziggs is not selected, `[3,6]` goes to the top-ranked unit. If row 3 is full, overflow into row 2 in `BACK_COLS` order. A back unit is never placed in row 0.

**Determinism and stability.** The result may depend only on: the set of selected unit ids, whether Teemo is selected, the damage-item counts (only while Teemo is not selected), and `boardCap` (through selection). It must not depend on input array order, on current hexes, on star level (beyond what `selectForBoard` already does), on the stage, or on call history. The same inputs in any order, or with the input hexes scrambled, return identical hexes. Adding a unit only moves the units whose rank or role it changes: adding Teemo moves Lulu and Tristana, and nobody else.

Output keeps the existing shape: `PlacedUnit` objects with `pos` replaced and `stars` kept. A unit that `selectForBoard` drops (over the cap) is not returned, same as today.

## placementNotes (same file)

Rewrite the hex part on the role data, keep the exact note texts (the action classifier near line 617 matches `/^MOVE .+ to (the )?(front|back) row/` and `/^MOVE .+ to row \d/`):
- a back-group unit standing in row 0 -> `MOVE <Name> to the back row` (flag it in `bad`);
- a front-group unit standing in row 3 -> `MOVE <Name> to the front row` (flag it);
- every other unit whose hex differs from the new `suggestPositions` result -> `MOVE <Name> to row R, column C` (1-indexed);
- BENCH notes stay exactly as they are.
Delete the old `CARRY_IDS.concat(EARLY_CARRY, ["lulu"])` row-0 check and the `FRONT` row-0 check: Swain and Garen legitimately stand in row 1 now and must not get "MOVE ... to the front row". Leave `FRONT`, `TANK_IDS`, `CARRY_IDS`, `EARLY_CARRY` and `BOARD_PRIO` in place; items and selection still use them.

In `registerStrategy("set19", { id: "hyperpop-reroll", ... })` remove `posFront` and `posStd` (both are optional in `StrategyDef`; `grep` shows nothing else reads them, confirm with `tsc`). Keep `front`. Replace the old comment "Positioning (PivotTFT / METAsrc Dec 2026, PROVISIONAL)" with a one-line pointer to this prompt and the sources above.

## Tests (`tests/sets/19/strats/hyperpop-reroll.test.ts`)

Use the suite's `st()` helper and `suite.sets.suggestPositions(s.placed, s)`. Input hexes can be anything, use `[3,3]` for all of them. Expected hexes below were worked out by hand from the algorithm above. **Re-derive any that disagree and tell me. Do not silently change expectations.** Rewrite the existing test "positions: Kobuko off-center front; Ziggs/Seraphine opposite back corners" into case F below.

| # | Name | Level | Units (and gear) | Expected hexes |
|---|---|---|---|---|
| A | Ziggs + Kobuko | 3 | ziggs, kobuko | ziggs [3,6], kobuko [0,3] |
| B1 | level 4, Seraphine + filler | 4 | ziggs, kobuko, seraphine, elise | ziggs [3,6], seraphine [3,5], kobuko [0,3], elise [0,4] |
| B2 | level 4, no-roll 4 Hyperpop opener | 4 | ziggs, kobuko, lulu, tristana | ziggs [3,6], lulu [3,5], tristana [3,4], kobuko [0,3] |
| C | level 5, Seraphine + two fillers | 5 | ziggs, kobuko, seraphine, elise, galio | ziggs [3,6], seraphine [3,5], kobuko [0,3], elise [0,4], galio [0,2] |
| D1 | level 6, Lulu + Tristana, no Teemo | 6 | ziggs, kobuko, seraphine, lulu, tristana, elise | ziggs [3,6], seraphine [3,5], lulu [3,4], tristana [3,3], kobuko [0,3], elise [0,4]. Tristana is NOT in the corner (only 4 back units). |
| D2 | level 6, Lulu holds Teemo's items | 6 | same units, gear: lulu wears nashor + jg, others nothing | lulu [3,5], seraphine [3,4], tristana [3,3], ziggs [3,6], kobuko [0,3], elise [0,4]. Components on Lulu (no completed items) must NOT change D1. |
| E | level 7, Swain + Garen, no Teemo | 7 | ziggs, kobuko, seraphine, lulu, tristana, swain, garen | back as D1; kobuko [0,3], swain [1,3], garen [1,2]. Row 0 holds only Kobuko. |
| F | level 8 full board | 8 | ziggs, kobuko, seraphine, lulu, tristana, teemo, swain, garen | ziggs [3,6], seraphine [3,5], teemo [3,4], lulu [3,3], tristana [3,0], kobuko [0,3], swain [1,3], garen [1,2]. Also: gear on Lulu (3 damage items) must not change it, because Teemo is selected. |
| F2 | level 7 with Teemo (Garen cut by the board cap) | 7 | same eight units | same as F without Garen (Garen not in the output). |
| G | no Ziggs yet | 4 | kobuko, seraphine, lulu | seraphine [3,6], lulu [3,5], kobuko [0,3] |
| H | unknown / filler ranged unit | 5 | ziggs, kobuko, seraphine, lux, elise | ziggs [3,6], seraphine [3,5], lux [3,4], kobuko [0,3], elise [0,4] |
| I | stability | 7 -> 8 | E, then E + teemo (level 8) | ziggs, kobuko, seraphine, swain, garen have the **same hex** in both; only lulu ([3,4] -> [3,3]) and tristana ([3,3] -> [3,0]) change, teemo appears at [3,4]. Reversed input array and scrambled input hexes give identical output; calling twice is deep-equal. |
| J | role rule | 3-10 | every board above | every unit with range <= 1 is in row 0, 1 or 2, never row 3; every unit with range >= 2 is in row 3 or 2, never row 0; no two units share a hex. |
| K | placementNotes | 5 | B1 units with ziggs at [3,0], kobuko [0,3], seraphine [0,5], elise [0,4] | notes contain `MOVE Seraphine to the back row` (flagged in `bad`) and `MOVE Ziggs to row 4, column 7`; with everyone on the case B1 hexes there are no MOVE notes; at level 8 with Swain on `[1,3]` there is no "MOVE Swain to the front row". |

Other existing tests that assert old Hyperpop hexes (check `hyperpop-*.test.ts`, `tests/ui/view.test.ts`, `tests/golden/fixtures.ts` boards, `tests/game-cases/hyperpop-*.txt`) must be updated to the new output, not weakened. Fixture boards that merely *start* from old hexes are fine; only assertions on suggested hexes change.

**Golden snapshots.** `tests/golden/recommendations.json` records `MOVE ... to row` lines. Copy the file aside first, then regenerate with `npm run prepare:test && node out-tests/golden/generate.js` and diff against the copy: **only keys ending `__set19__hyperpop-reroll` may change**, and inside them only hex-related lines (`MOVE X to row R, column C`, front/back row, BENCH). Every `__set19__jhin`, `__set19__ionic` and `__set18__*` key must be byte-identical.

**Regression: nothing else moves.** *Before* you change any source file, run the current `suggestPositions` for these fixed states and paste the exact hexes into a new `describe("other strategies keep their positioning")` block in the same test file: two Jazz Jhin boards (cases C and F from `tests/sets/19/strats/jhin.test.ts`), one Ionic Spark board from `ionic.test.ts`, one Set 18 Eclipse and one Set 18 Teemo board from their tests. Assert those exact hexes. They must pass without editing anything outside `hyperpop-reroll.ts`, `policies/constants.ts` and tests. Also keep the existing test that Hyperpop Reroll is `strategies[0]` / the default.

## Spec

No Hyperpop spec exists in `req/` (only `set19-jhin.md`, `set19-juggernaut-vayne.md`, `strategy-template.md`, `site-requirements.md`), so there is nothing to update and do not create one. This prompt file is the record.

## Done when

- `npm run lint` and `npm test` pass (`npm run ci` if it is quick).
- In the app: Ziggs + Kobuko shows Ziggs in the bottom-right corner (row 4, column 7) and Kobuko front centre; adding Seraphine puts her next to Ziggs and nobody else moves; Tristana only jumps to the far-left corner once there are 5 back-row units; Swain / Garen sit in row 2 behind Kobuko; the full board matches the table above.
- `git diff --stat` shows changes only in `hyperpop-reroll.ts`, `policies/constants.ts`, `tests/` (including the golden JSON) on top of the pre-existing GUIDANCE edits, and nothing under `src/sets/19/strats/jhin.ts`, `ionic.ts` or `src/sets/18/`.
- Final summary lists files changed, any expected hex above you had to correct and why, and confirms the golden diff touched only `__set19__hyperpop-reroll` keys.
