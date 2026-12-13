# Strategy spec

Copy this file to `req/<setId>-<strategyId>.md` (example: `req/set19-hyperpop-reroll.md`) and replace every `____`. A filled copy is the source of truth for implementing the strategy. Write `none` for a section that does not apply. Leave nothing blank and do not write TBD.

Implement from the filled file only. Do not invent units, items, gold floors, hexes, pivot lines, or player-facing sentences that this file does not contain. If a required cell is missing, stop and ask.

Reference implementation: Set 19 Hyperpop Reroll (`src/sets/19/strats/hyperpop-reroll/`). Smaller strategies are one file, as in `src/sets/19/strats/ionic.ts`.

---

## 1. Identity

| Field | Value |
|---|---|
| Set id | `____` (`set18`, `set19`, …) |
| Strategy id | `____` (lowercase, hyphenated; stored on coach state and game files) |
| Display name | `____` (STRATEGY dropdown) |
| One-line style | `____` (example: level-5 slow roll, fast 9) |
| Patch / date the numbers come from | `____` |
| Sources | `____` (site, guide, or “author”) |
| Provisional | yes / no. If yes, the date to refresh: `____` |
| Dropdown order | `____` (integer; lower registers first). The first strategy registered for the set is the default. |
---

## 2. Units

One row per champion this strategy fields, buys, or uses as a tempo holder. `Unit id` must match `src/sets/<n>/set.ts`. New units need a roster row; existing units need only the id plus the columns that differ from the set file.

| Unit id | Name | New unit? | Cost | Traits (exact set names) | Role | In shop from the start? | Sprite index or “existing” |
|---|---|---|---|---|---|---|---|
| EXAMPLE — delete | Ziggs | no | 1 | Hyperpop, Arcanist, Swiftstriker | early carry | yes | existing |

**Quest units** (`questUnitIds`): units the coach must not recommend buying or fielding before the unlock in §8. List ids, or `none`.

`____`

**Units this strategy must never count toward a trait** (example: Garen is not Frontman). One line per exception, or `none`.

`____`

**New traits** (only if §2 names a trait that is not already on the set). Otherwise `none`.

| Trait name | Unit ids | Breakpoints | Color hex |
|---|---|---|---|
| | | | |

---

## 3. Board

**Fielding order** (`BOARD_PRIO` / `rankOrder`). First id is the unit to field first. Include every unit that belongs on the final board, in the order to add them. Cap is `min(level, 10)` plus one slot per worn or benched Tactician item (Crown, Cape, Shield).

`____, ____, ____`

**Front line** (`FRONT`): unit ids that play on row 0. Everyone else is backline.

`____`

**3★ roll targets** (`STAR3`). Ids to roll to 3★, in roll priority. `none` if this is not a reroll comp.

`____`

**Who is on the board at each level** once owned. “Flex” means the next ids in fielding order that fit the cap. State who to drop when the cap is tight.

| Level | Field these ids (in order) | Drop / bench when over cap |
|---|---|---|
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |
| 8 | | |
| 9 | | |
| 10 | | |

**Target traits** (`targetTraits`). `need` is the breakpoint this comp plays toward, not the trait’s maximum.

| Trait name | Count these unit ids | need |
|---|---|---|
| | | |

---

## 4. Items

Use item ids from the appendix, not display names.

**Holder order** (`ITEM_PRIO`). Who receives the next craft or completed item. This list does not decide who is fielded.

`____, ____, ____`

**Primary holders**: fill each of these to 3 completed items before leftover holders get a craft.

`____`

**Leftover holders**: receive items only under the rule in the algorithm below.

`____`

**Tanks** (`TANK_IDS`) and **carries** (`CARRY_IDS`). A unit may be in neither (tempo / trait bot).

| Tanks | Carries | Early / tempo carry (`EARLY_CARRY`) |
|---|---|---|
| | | |

**Damage item ids** (follow the damage holder line):

`____`

**Tank item ids** (follow the tank holder line):

`____`

**Best-in-slot** (`BIS`). Up to 3 items that should be worn, in slam order. Extra ids after the third are fallbacks once the core is done. Repeat an id when duplicates are allowed (example: `gargoyle, gargoyle`).

| Unit id | Core (slot order) | Fallbacks | Duplicates allowed |
|---|---|---|---|
| | | | no |

**Item assignment algorithm.** Numbered rules, in the order the coach applies them. This block is the source of truth for craft, PLACE, and MOVE. Cover at least:

1. Who may hold a craft (board only, unlocked, not a sell target — confirm or replace).
2. Holder priority, including how ties break.
3. Whether a holder is filled to 3 items before the next holder of the same type.
4. Which items follow the damage line and which follow the tank line.
5. When to craft a missing BiS versus any finished item of that type.
6. Who may hold duplicate copies, and the max copies of each item id.
7. Who items may be MOVEd off, and who they may never be taken from.
8. What to do when the main holder is only on the bench.
9. Temporary holders, and when to move the item off them.
10. Anything that must never happen (wrong role, bounce between PLACE and REMOVE, emblem loops).

```
1. ____
2. ____
3. ____
```

**Observable state is never delegated (every strategy).** The coach sees every unit's slots, so ACTIONS never says "PUT X on Y when Y has N empty slots", "when a slot opens" or "if empty". A bench piece either gets a clickable `PLACE X on <unit>` (the unit can take it right now, counting pieces already advised in the same pass) or a STRATEGY `HOLD X on bench` line whose reason says why no unit can (what fills each candidate). A second copy that cannot be placed reads `extra copy — <reason>`. Making room by moving something off a unit is a MOVE and follows the Reforger rule (never an ACTIONS `MOVE … off … onto` at Reforger 0). Waiting on a fact the coach cannot see (a unit not owned yet, "when he arrives") is allowed.

**Slot capacity (every strategy, every set).** A unit holds 3 pieces (items, emblems, artifacts and components all count; Thief's Gloves fill all 3). ACTIONS never contains a COMBINE, PLACE or MOVE whose destination has no free slot at that point of the list, so the player is never told to craft an item only to find the button refuses it. The strategy plans against the board it was handed, but earlier lines in the same pass (a `MOVE … onto` the unit, another COMBINE, a PLACE) also take slots, so a shared guard (`ActionCapacity`, `src/logic/action-capacity.ts`) replays the finished list in order and enforces the rule for every strategy; a strategy does not need its own copy. Exceptions the guard honours: a component merging with its worn partner (or a COMBINE made from components the target wears) frees a slot, and a COMBINE with an `off` swap names what leaves. When a line does not fit: a bench item / emblem is rerouted to the strategy's own next destination (`itemDest`) that still has room; otherwise the line becomes a STRATEGY `HOLD` (`HOLD Frying Pan + Frying Pan → Tactician's Shield`, `HOLD Recurve Bow on bench`, `HOLD Evenshroud on Kobuko`) with the reason `<Unit> is full (3/3) — no slot for <Item>`. The guard never turns a hold into a MOVE: making room is the Reforger rule above. Strategies still own the alternative-holder choice before the guard runs (a sensible second holder is chosen by the strategy; the guard only catches what is left).
**Combine from another unit's component (every strategy, every set).** A COMBINE takes its components from the bench first, then the destination's own worn components, then components worn by any other unit. For every component that comes off a unit other than the destination, ACTIONS has one line directly before the COMBINE: `REMOVE <component> from <unit>` (`REMOVE A and B from <unit>` when one unit gives up both; one line per source unit). Components come off freely (only completed items need a Reforger), so the line is allowed at Reforger 0 and is never worded `MOVE`. No line when the component is on the bench or worn by the destination. It is informational (the COMBINE click removes the component itself) and is injected for every strategy by the shared `craftRemoval.annotate` (`src/logic/craft-removal.ts`) after the capacity guard; a strategy does not emit it and needs no copy. Details: `req/site-requirements.md` (Combine from another unit's component).

**Thief's Gloves** (`tg`) need a carrier whose slots are ALL empty (components, completed items, emblems and artifacts all count; the gloves then fill all 3 slots). Candidates are the strategy's damage carriers in rank order; tanks (Kobuko / Swain / Garen), Ziggs (Kobuko-unlock bank) and Lulu (holds Teemo's items until he arrives) are never candidates. Walk the candidates in order and `PLACE Thief's Gloves on` the first that is empty after the earlier PLACE / COMBINE / MOVE lines of the same pass (so a component advised onto Tristana first makes her non-empty and the gloves go to the next carrier). Hyperpop Reroll: Tristana, Teemo, Seraphine. Reason on the PLACE: `3 empty slots`, `only carrier with 3 empty slots`, or `<Unit> is the next carrier with 3 empty slots — Tristana has 2 of 3 slots filled`. No empty candidate: STRATEGY `HOLD Thief's Gloves on bench` with reason `no unit has 3 free slots — Tristana has 2 of 3 slots filled, Seraphine holds Thief's Gloves` (or `no Tristana, Teemo or Seraphine on your board`). Two copies: each copy takes the next empty carrier; copies left over collapse into one `HOLD Thief's Gloves on bench` line with `extra copy — …`.

**Completed-item mistakes** the ACTIONS list must correct (wrong holder, missing BiS, item on a sell unit). One rule per line, or `none`.

`____`

---

## 5. Components

**Loose components that follow the tank line** (`TANK_COMP_IDS`). Other components follow the damage line. Ids: `sword` `bow` `rod` `tear` `vest` `cloak` `belt` `gloves` `spatula` `pan`.

`____`

**Auto-combine rule (every Set 19 strategy).** In TFT two components on one unit merge into whatever item they make, so a component is never advised (PLACE, or a MOVE a Reforger allows) onto a unit whose worn components, or components already advised or moved onto it in the same ACTIONS pass, make an item with it that the strategy does not want. The pair is allowed only when its result is the intended item (a BiS item the unit still needs; for Hyperpop also any finished item banked on Ziggs for the Kobuko unlock). The next eligible holder is used instead; with none, no PLACE is emitted and the component stays on the bench with a STRATEGY line `HOLD <component> on bench` whose reason names the target and the clash (for example `for Spirit Visage on Kobuko — Kobuko holds Negatron Cloak, would auto-combine into Adaptive Helm`). Removing the wrong resident is a MOVE and follows the Reforger rule (never an ACTIONS `MOVE … off … onto` at Reforger 0). The shared helper is `set19AutoCombine` (`src/sets/19/auto-combine.ts`); Jazz Jhin's rule in `req/set19-jhin.md` is the same rule with "intended pair = COMBINE line".

**Carousel / armory / augment component pick.** Who is scored, in what order, and whether a unit counts only when owned. State the primary build versus fallbacks if they differ from §4 BiS.

`____`

**Components to hold uncrafted** (example: Spatula + Tear until a stage). Or `none`.

`____`

---

## 6. Emblems and artifacts

**Emblems.** For each emblem id this comp cares about: who wears it, who must not wear it, and whether it counts as a trait stack. Emblems not listed are skipped (left on the bench, no PLACE advice). `none` if this comp ignores emblems.

| Emblem id | Holder unit ids, in order | Does not go on | Trait effect |
|---|---|---|---|
| | | | |

**Artifacts** (ARTIFACT callout). Best first. `icon` is a path such as `../assets/artifact-generic.png`. `none` if this comp has no artifact column.

| Name | Icon path | Holder display name | Note (one sentence) |
|---|---|---|---|
| | | | |

---

## 7. Positions

Board is 4 rows by 7 columns. Coordinates are `[row, col]`. Row `0` is the front (the FRONT label). Row `3` is the back. Columns `0`–`6` run left to right.

**Ideal hex for every unit** in §3. Front-line ids use row 0 unless this table says otherwise.

| Unit id | Hex [row, col] |
|---|---|
| | |

**Second layout**, if emblems or a specific pair of units change the backline (Hyperpop does not; Eclipse uses a double-Lunar layout). Or `none`.

| Unit id | Hex [row, col] | When this layout is used |
|---|---|---|
| | | |

**Sparse board.** How `suggestPositions` packs when only some of those units are owned. State the rule for one tank, two tanks, and backliners when the corner carry is missing.

`____`

**Hard placement rules** (example: tanks never leave row 0; carries never move to row 0). Or `none`.

`____`

---

## 8. Unlocks

Quest text the player must finish before the unit is in the shop. The coach does not track combat counters it cannot see; it shows the instruction until the unit is owned, then drops the line. If the coach *can* see the condition (stars, items, level, stage), say so and give both the locked sentence and the unlocked sentence.

| Unit id | Visible in coach state? | ORDER line while locked | ORDER line once the visible condition is met | Drop the line when |
|---|---|---|---|---|
| | yes / no | | | owned |

---

## 9. Economy, leveling, and ORDER

Game constants the coach already uses, unless this table overrides them:

| Name | Value | Meaning |
|---|---|---|
| `GOLD_INTEREST` | 50 | Interest cap. SAVE targets must be ≤ 50. |
| `HP_CRITICAL` | 30 | Bleed when more than 4 players remain. |
| `HP_LATE_CUT` | 50 | Bleed at 4 players left. |
| `HP_ALLIN_CUT` | 101 | At 3 or fewer players, spend all gold. |

**Overrides** of those cuts, or `none` (use the table above).

`____`

**Interest disabled.** What to say instead of SAVE (usually the level goal). 

`____`

**Level curve.** One row per gate. “Gold rule” is the sentence fragment the player should follow (save to 50, spend all, only spend gold above 50). “Roll for” is a `STAR3` id or `none`.

| Reach level | By stage | Only if this is true | Gold rule | Roll for | Do not |
|---|---|---|---|---|---|
| 4 | 2-3 | | | | |
| 5 | | | | | |
| 6 | | | | | |
| 7 | | | | | |
| 8 | | | | | |
| 9 | | | | | |
| 10 | | | | | |

**ORDER lines.** Exact text, in display order. The UI strips a leading `ORDER:` and numbers the rest. A line disappears when its “hide when” condition is true. Sub-bullets under one step use a parent line plus child lines.

| # | Exact text (no `ORDER:` prefix) | Show while | Hide when |
|---|---|---|---|
| 1 | | | |

**ORDER lines the player may hide** with the optional-steps toggle (`hideableOrderPatterns`). Substring or regex source, or `none`.

`____`

**ACTION lines the player may hide** (`hideableActionPatterns`). Or `none`.

`____`

---

## 10. Callouts

The UI files a line by its wording (`actionSection` in `src/ui/view.ts`):

| Callout | The line starts with |
|---|---|
| ORDER | `ORDER:` |
| STRATEGY | `STRATEGY:`, `Preferred components`, `Do not buy XP`, `Do not push`, `SAVE`, `STAY`, `KEEP`, `HOLD`, `PIVOT`, `PLAY`, `BUILD`, `Need`, or a “Spend all gold” line that is not a `ROLL` |
| ACTIONS | everything else, including `LEVEL`, `BUY XP`, `ROLL`, `PLACE`, `MOVE`, `REMOVE` |

Write the exact sentence. Name the callout. Say when it appears and when it disappears.

| Callout | Exact sentence | Show when | Hide when |
|---|---|---|---|
| | | | |

**ACTIONS priority** (top of the list first). Default used by current strategies: (1) HP / bleed (2) board mistakes (3) item mistakes (4) craft or place now (5) roll / level / econ (6) longer-term notes. Replace this list only if this comp needs a different order.

`____`

**Guards.** Situations where the coach must stay silent or must not undo its own last line (PLACE then REMOVE of the same item, MOVE off the main carry onto a worse holder). One rule per line, or `none`.

`____`

---

## 11. Pivots

Pivots are STRATEGY text. The coach never changes the selected strategy by itself. The line tells the player which dropdown id to switch to.

| Id | Show when all of these are true | Exact sentence (must start with `PIVOT`) | Switch dropdown to strategy id |
|---|---|---|---|
| | | | |

**Contested checkboxes.** `use` or `ignore`. If `use`, say which contested unit ids change the pivot or the board.

`____`

**When the opener is still alive** (pivot lines must stay hidden): 

`____`

---

## 12. Augments

Ordered augment ids from the set catalog (`src/sets/<n>/augments.ts`), best first. Presence of this list turns on the AUGMENTS rail. `none` leaves the rail off for this strategy.

`____`

---

## 13. Acceptance cases

Each case is a board the implementer must lock in with a unit test. Give enough state to rebuild it (stage, level, gold, HP, players, stars, components, worn items, bench loot, hexes). Then the exact line that must appear, and any line that must not.

### Case 1 — `____` (short slug)

```text
set: ____
strategy: ____
stage: ____
level: ____
gold: ____
hp: ____
players: ____
stars: ____
comps: ____
worn: ____
bench: ____
hexes: ____
```

- Must show: `____`
- Must not show: `____`
- Callout: ACTIONS / ORDER / STRATEGY

### Case 2 — `____`

```text
set: ____
strategy: ____
stage: ____
level: ____
gold: ____
hp: ____
players: ____
stars: ____
comps: ____
worn: ____
bench: ____
hexes: ____
```

- Must show: `____`
- Must not show: `____`
- Callout: ACTIONS / ORDER / STRATEGY

Add more cases for: the first item slam, a wrong-holder MOVE, a level gate before and after its condition, a pivot that fires, a pivot that stays hidden, and a quest unit that is not recommended before unlock.

---

## Appendix A — Ids the spec must use

**Components:** `sword` `bow` `rod` `tear` `vest` `cloak` `belt` `gloves` `spatula` `pan`

**Completed items:** `arch` `bt` `blue` `db` `eon` `gs` `rb` `hoj` `gb` `ie` `jg` `kraken` `lw` `morello` `nashor` `qss` `dcap` `red` `shojin` `sterak` `flail` `void` `helm` `bramble` `crown` `claw` `even` `gargoyle` `spark` `vow` `visage` `steadfast` `sunfire` `tg` `titan` `warmog`

**Tactician:** `tcrown` `tcape` `tshield`

**Set 19 emblems:** `s19-arcanist` `s19-beachpop` `s19-bodyguard` `s19-choreographer` `s19-classical` `s19-frontman` `s19-heartsteel` `s19-hitmaker` `s19-hyperpop` `s19-illbeats` `s19-ionicspark` `s19-jazz` `s19-juggernaut` `s19-kda` `s19-manager` `s19-pentakill` `s19-prodigy` `s19-renegade` `s19-rock` `s19-slayer` `s19-swiftstriker` `s19-truedamage`

**Set 18 emblems:** `lunar` `rapid` `inferno` `elder` `fae` `blackthorn` `blossom` `primal` `sprykin` `hunter` `spell` `invoker` `vanguard` `ravager` `brawler` `exec` `defender` `jugger` `coven` `flora`

---

## Appendix B — Where a filled spec lands

| Spec | Code |
|---|---|
| §1 identity | `class` `id` / `name`, `registerStrategy("<setId>", { … })` |
| §1 dropdown order | `<script>` order in `src/index.html` (build copies it to `out/`). First strategy for that set is the default. |
| §2 new units / traits | `src/sets/<n>/set.ts` `units` and `traits` |
| §3 board, §4 holders, §7 hexes | `BOARD_PRIO`, `ITEM_PRIO`, `STAR3`, `FRONT`, `TANK_IDS`, `CARRY_IDS`, `POS_FRONT`, `POS_STD`, `targetTraits` |
| §4 algorithm | Item policy: `suggestBuilds`, `itemDest`, `relocateDest`, `itemNotes` |
| §5 components | Component policy and preferred-component picks |
| §6 emblems | Emblem PLACE / PARK branch inside `suggestedActions` |
| §6 artifacts | `artifacts` on the `registerStrategy` object |
| §8 quests | `questUnitIds` plus ORDER copy |
| §9 curve | `decide`, `saveLine`, `buyXpLine`, `orderLines` |
| §10 callouts | `suggestedActions` bucket order; prefix lines so Appendix callout rules match the named callout |
| §11 pivots | Pivot lines inside `decide` reasons. Do not change `state.strategy`. |
| §12 augments | `rankAugments` returning the id list |
| §13 cases | `tests/sets/<n>/strats/<strategyId>.test.ts` |

A strategy that fits in one module lives at `src/sets/<n>/strats/<strategyId>.ts`, same shape as `ionic.ts`. Split into `policies/` only when the file is too large to keep the algorithm in one place, same shape as `hyperpop-reroll/`.

Wire-up after the code exists:

1. Script tag in `src/index.html` in §1 dropdown order, after that set’s `set.js`.
2. Unit test file from §13. Run `npm test`.
3. One row in the strategy table in `req/site-requirements.md`.
