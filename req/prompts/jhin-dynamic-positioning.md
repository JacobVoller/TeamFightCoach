# Jazz Jhin: dynamic unit positioning (replace the static layout tables)

Scope: **only the Set 19 `jhin` strategy** (Jazz Jhin). Do not touch Hyperpop Reroll, Ionic Spark, or any Set 18 file. Hyperpop Reroll stays `strategies[0]` / the default. Do not add a "Contested" checkbox, field or flag anywhere. No "round won" button.

Read first: `src/sets/19/strats/jhin.ts` (positioning block, about lines 60–100 and 243–360), `req/set19-jhin.md` §7 "Positions", `tests/sets/19/strats/jhin.test.ts`.

## The bug

The app told me to put **Katarina** at row 4, column 3 (back row). She is a melee Classical/Slayer unit (range 1) and the game labels her frontline.

Cause: `Set19JhinStrategy.suggestPositions` in `jhin.ts` is a static lookup of the **end-game** board. `POS_STD` (levels 3–7) and `POS_L1` (level 8+) hold hard-coded hexes for the nine final units. Any unit not in the tables (samira, katarina, renata, rell, missfortune) takes the first free hex of `FLEX_HEXES = [[3,2],[3,1],[3,0],[2,3],[2,4]]`, which are all back-row/mid hexes, and nothing checks whether the unit is melee. A level 4 board therefore looks like an end-game board with gaps.

## What I want

Positions must be **computed every time from what I currently have on the board**: which units are fielded, the level (number of units), who owns Vladimir, and who holds items. Nothing may be pinned to the end-game layout. Delete the static layout tables.

Hex notation is `[row, col]`, row 0 = front, row 3 = back, cols 0–6. The UI shows 1-indexed ("row 4, column 3" = `[3,2]`).

## 1. Unit role data (add range to the Set 19 roster)

`UnitDef` (`src/types/unit-def.d.ts`) has no range/role field. Add an **optional** `range?: number` to `UnitDef` and fill it for **every** unit in `src/sets/19/set.ts`. Optional, so Set 18 and other data is unaffected. Source: LoL Wiki "TFT:List of champions/Base statistics/Set 19" (Range column), cross-checked against tft.tools and tft.ninja unit pages for Katarina (1), Samira (4) and Renata (4). Use these values:

| id | range | id | range | id | range |
|---|---|---|---|---|---|
| jhin | 5 | thresh | 1 | katarina | 1 |
| mel | 4 | nasus | 1 | smeech | 1 |
| vladimir | 2 | ksante | 1 | samira | 4 |
| lucian | 4 | galio | 1 | renata | 4 |
| rell | 1 | missfortune | 4 | | |

Other Set 19 units (for completeness): ziggs 4, kobuko 1, lulu 4, tristana 4, teemo 4, swain 1, garen 1, elise 1, yunara 4, annie 1, lux 4, tibbers 1, aurora 4, shyvana 1, jinx 4, leona19 1, gwen 2, seraphine 4, braum 1, yuumi 4. **Before you finish, spot-check three or four of these against the wiki page** (https://wiki.leagueoflegends.com/en-us/TFT:List_of_champions/Base_statistics/Set_19, use the ⭐ 1-star row). If the wiki and in-game disagree, in-game wins; flag it in your summary.

Roles used by the Jhin strategy (add as constants in `jhin.ts`, derived from `range`, not a second hand-kept list):

- **Front group** = every unit with range ≤ 1 (thresh, nasus, ksante, galio, rell, katarina, smeech). Order inside the group: tanks first in `TANK_PRIO = [thresh, nasus, ksante, galio, rell]`, then other melee in `[katarina, smeech]`, then any other melee by unit id.
- **Back group** = every unit with range ≥ 2 (jhin, mel, vladimir, lucian, samira, renata, missfortune). Vladimir is range 2 but is a back-row caster in this comp. Order inside the group is `RANGED_PRIO = [jhin, mel, vladimir, lucian, samira, renata, missfortune]`, then any other by unit id.
- A unit with no `range` value is treated as back group (log nothing, just don't crash).

## 2. New algorithm for `suggestPositions(placed, st)`

Keep the existing unit selection exactly as is (`ownedPlacedPool` → `selectForBoard(pool, boardCap(st), boardPrefer(st))`). That part is already dynamic. Replace everything after it.

Constants: `FRONT_COLS = [3,4,2,5,1,6,0]` (centre-out, contiguous, no gaps) and `BACK_COLS = [6,5,4,3,2,1,0]` (right corner first).

1. Split the selected units into the front group and back group (section 1), each sorted as described.
2. **Quest rule.** The Vladimir unlock needs "only 1 champion in your front two rows". It is **active when** `st` is non-null, `levelOf(st) >= 8` and Vladimir is **not owned** (`st.stars.vladimir` is 0 or missing). When active:
   - the first unit of the front group takes row 0, col 3 (`[0,3]`);
   - every other front-group unit goes to **row 2** using `FRONT_COLS` in order (so the 2nd front unit is `[2,3]`, then `[2,4]`, `[2,2]`, `[2,5]`, …);
   - nothing else may be in rows 0–1.
   When not active (level below 8, Vladimir owned, or `st` null): fill row 0 with the front group using `FRONT_COLS`; if more than 7, overflow into row 1 with the same column order.
3. **Back group.** Pick the **carry**: Jhin if he is selected; otherwise the back-group unit holding the most damage items (count of equipped ids in `DAMAGE_ITEMS` via `worn(st, id)`; ties go to `RANGED_PRIO` order, so Samira beats Renata); if `st` is null, the first by `RANGED_PRIO`. The carry takes `[3,6]`. The remaining back units follow in `RANGED_PRIO` order along row 3 using `BACK_COLS` (next is `[3,5]`, `[3,4]`, …). If row 3 is ever full, overflow into free hexes of row 2 in `FRONT_COLS` order, skipping occupied hexes.
4. A melee unit is **never** placed in row 3 and a ranged unit is **never** placed in row 0 (the Jhin hard rule "Jhin never leaves the back row" is a special case of this). A melee unit holding items (for example Katarina with Infinity Edge) still plays front.
5. **Deterministic and stable.** The result may depend only on: the set of selected unit ids, the level (only through the level 8 quest rule and `boardCap`), whether Vladimir is owned, and (only when Jhin is absent) who holds damage items. It must not depend on input order, on the units' current hexes, on star levels beyond `selectForBoard`, or on call history. Calling it twice, or with the same units in a different order or at different current hexes, returns identical hexes. Units move only when the board composition (or the quest-rule state) changes, and a unit being added must not shuffle units that were not affected by it (front units are added at the end of their group's ordering where possible; do not reorder by unit cost or stars).
6. Output array keeps the existing shape (`PlacedUnit` with `pos` replaced; `stars` kept). If `selectForBoard` drops a unit (over cap) it is not returned, same as today.

Delete: `POS_STD`, `POS_L1`, `POS_FRONT`, `FLEX_ORDER`, `FLEX_HEXES`, `STAND_IN_TANKS`, `STAND_IN_HEX`, `layoutOne()`, and the matching `posFront` / `posStd` entries in the `registerStrategy("set19", { id: "jhin", ... })` call (they are optional in `StrategyDef`; nothing else reads them for Jhin, confirm with `tsc`). Keep `FRONT`, `TANK_IDS`, `CARRY_IDS`.

Keep the whole algorithm inside `jhin.ts` (helpers as methods on `Set19JhinStrategy`). Do **not** add a new source file (classic-script loading would need `index.html` and validate-scripts wiring). Hyperpop's `suggestPositions` is separate code in `hyperpop-reroll.ts`; there is no shared helper, so do not create one.

## 3. `placementNotes` (same file)

It currently calls `layoutOne` and the old front/back checks. Rewrite those checks on the new role data, keeping the exact note texts (the action-section classifier in `jhin.ts` around line 1273 matches `/^MOVE .+ to (the )?(front|back) row/`):

- a back-group unit standing in row 0 → `MOVE <Name> to the back row`;
- a front-group unit standing in row 3 → `MOVE <Name> to the front row`;
- every remaining unit whose hex differs from the new `suggestPositions` result → the existing `MOVE <Name> to row R, column C`.

Remove the old "Layout 2: front row" block. BENCH notes stay as they are.

## 4. Tests (`tests/sets/19/strats/jhin.test.ts`)

Use the suite's `st()` helper and call `suite.sets.suggestPositions(s.placed, s)`; the input hexes can be anything (use `[3,3]` like the existing cases). Expected hexes below were worked out from the algorithm above. Re-derive any that disagree and tell me, do not silently change expectations.

Rewrite **Case 19**, **Case 20**, and the test "Layout 1 with Thresh missing…", and update `FULL_HEXES` (used by two tests at ~lines 202 and 215) to the level 9 full-board result of case F below. Add:

| # | Name | Level | Owned units (and items) | Expected hexes |
|---|---|---|---|---|
| A | early Katarina + Nasus + Renata | 3 | nasus, katarina, renata | nasus [0,3], katarina [0,4], renata [3,6]. Katarina must be in row 0/1, never row 3. |
| B | Samira with Infinity Edge in back | 5 | nasus, katarina, samira (gear ie, lw), renata | nasus [0,3], katarina [0,4], samira [3,6], renata [3,5] |
| C | level 6 mixed | 6 | jhin, thresh, nasus, mel, katarina, samira | thresh [0,3], nasus [0,4], katarina [0,2], jhin [3,6], mel [3,5], samira [3,4] |
| D | level 7, no Vladimir (quest rule off) | 7 | jhin, thresh, mel, nasus, ksante, galio, lucian | thresh [0,3], nasus [0,4], ksante [0,2], galio [0,5], jhin [3,6], mel [3,5], lucian [3,4]. No unit in row 2. |
| E | level 8, no Vladimir (quest rule on) | 8 | jhin, thresh, mel, nasus, ksante, galio, lucian, katarina | thresh [0,3], nasus [2,3], ksante [2,4], galio [2,2], katarina [2,5], jhin [3,6], mel [3,5], lucian [3,4]. Exactly one unit in rows 0–1. |
| E2 | the old Case 19 board, same quest rule | 8 | jhin, thresh, mel, nasus, ksante, galio, lucian | thresh [0,3], nasus [2,3], ksante [2,4], galio [2,2], jhin [3,6], mel [3,5], lucian [3,4] |
| E3 | no Thresh, quest rule on | 8 | jhin, mel, nasus, ksante, galio, lucian | nasus [0,3] alone in rows 0–1, ksante [2,3], galio [2,4], jhin [3,6], mel [3,5], lucian [3,4] |
| E4 | level 8 with Vladimir owned (quest over) | 8 | jhin, thresh, mel, vladimir, nasus, ksante, galio, lucian | thresh [0,3], nasus [0,4], ksante [0,2], galio [0,5], jhin [3,6], mel [3,5], vladimir [3,4], lucian [3,3] |
| F | level 9 full board | 9 | jhin, thresh, mel, vladimir, nasus, ksante, galio, lucian, smeech | thresh [0,3], nasus [0,4], ksante [0,2], galio [0,5], smeech [0,1], jhin [3,6], mel [3,5], vladimir [3,4], lucian [3,3] |
| G | stability | 6 | board from C | Same hexes when the input array is reversed and when the input hexes are scrambled; calling twice gives deep-equal output. Adding `ksante` (level 7) leaves jhin, mel, samira, thresh, nasus, katarina on the same hexes except where the front row re-packs per the column order; assert only that the back-group hexes are unchanged. |
| H | role rule | 3–10 | for several boards from above | assert every unit with range ≤ 1 is in row 0, 1 or (quest rule only) 2, never row 3, and every unit with range ≥ 2 is in row 3. |
| I | placementNotes | 4 | nasus at [0,3], katarina placed at [3,2], renata at [3,6] | notes include `MOVE Katarina to the front row` and the unit is flagged in `bad`; with katarina at [0,4] there are no MOVE notes. |

Other existing Jhin tests that assert old positions or `MOVE` lines (for example the "Preferred components" test with katarina at [3,2], any `lines()` assertion that depended on the old layout) must be updated to the new output, not weakened.

**Hyperpop regression.** Before you change anything, record Hyperpop Reroll's current `suggestPositions` output for two or three fixed states (one early, one level 8+ with Ziggs/Kobuko/Teemo/Tristana/Lulu as in the existing tests near `tests/sets/19/strats/hyperpop-reroll.test.ts:350`) and add a test that asserts those exact hexes. It must pass without touching any Hyperpop source file. Run `git diff --stat` at the end and confirm nothing under `src/sets/19/strats/hyperpop-reroll/` or `src/sets/18/` changed.

## 5. Spec (`req/set19-jhin.md`, the copy in the repo is the source of truth)

- §7 "Positions": replace the Layout 1 table, the "Second layout" table, the "Sparse board" paragraph and the "Hard placement rules" paragraph with the algorithm in section 2 above (role rule from range, `FRONT_COLS`, `BACK_COLS`, quest rule, carry rule, stability). Add the range table from section 1 and say where the numbers come from. State that positions are computed from the fielded units and level, not from a final board.
- §3 (the sentence "At level 8 and above only Thresh plays row 0 and the other three play row 2"), §10 (the line "Do not show the Layout 1 positions or the Vladimir unlock line before level 8" becomes: the quest rule applies only at level 8+ with Vladimir not owned; the Vladimir unlock line itself is unchanged), §13 Cases 19 and 20 (replace with the new cases A–I, numbered 19–28 in the same Case format as the rest), the "Covered above" line that mentions both layouts, and Appendix C (the Layout 1 / Layout 2 / FLEX bullets and the "Board layout" row in the differences table). Search the whole file for "Layout", "[3,2]" and "POS_" to catch every reference.
- Leave the Vladimir quest wording, unlock lines and everything else untouched.

## 6. Done when

- `npm run lint` and `npm test` pass (add `npm run ci` if it is quick).
- In the app at level 3–4 with Nasus + Katarina (+ Renata/Samira) the board shows Katarina next to Nasus in the front row and the ranged units bottom-right; at level 8 without Vladimir exactly one champion is in the front two rows; with Vladimir owned the tanks are in row 1 (index 0).
- Final summary lists: files changed, the range values you verified against the wiki (and any you changed), any expected hex from section 4 that you had to correct and why, and confirmation that no Hyperpop/Set 18 file changed.
