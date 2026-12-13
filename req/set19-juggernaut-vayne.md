# Strategy spec

Copy this file to `req/<setId>-<strategyId>.md` (example: `req/set19-hyperpop-reroll.md`) and replace every `____`. A filled copy is the source of truth for implementing the strategy. Write `none` for a section that does not apply. Leave nothing blank and do not write TBD.

Implement from the filled file only. Do not invent units, items, gold floors, hexes, pivot lines, or player-facing sentences that this file does not contain. If a required cell is missing, stop and ask.

Reference implementation: Set 19 Hyperpop Reroll (`src/sets/19/strats/hyperpop-reroll/`). Smaller strategies are one file, as in `src/sets/19/strats/ionic.ts`.

---

## 1. Identity

| Field | Value |
|---|---|
| Set id | `set19` |
| Strategy id | `juggernaut-vayne` |
| Display name | `Juggernaut Vayne` |
| One-line style | `Fast 8, level 9 push, 2★ four-cost core (Zac, Yorick, Graves, Vayne)` |
| Patch / date the numbers come from | `19.1, Dec 8 2026 (wiltstorm#NA1 games Dec 4–8 2026; guides updated Dec 5–8 2026)` |
| Sources | `wiltstorm#NA1 ranked Set 19 match history (MetaTFT profile and match files), 12 games of this comp; MetaTFT comp cluster 430002 "Juggernaut Vayne Graves" (247,835 games, 4.31 avg place, levelling label Fast 8) and MetaTFT Set 19 data lookup (unlock quests, traits, recipes); guides: PivotTFT, Mobalytics, TFT Flow, TFT Academy, EmblemComp, Blitz, metabot. Appendix C says which parts come from his games and which from guides.` |
| Provisional | yes. If yes, the date to refresh: `Dec 15 2026 (patch 19.2)` |
| Dropdown order | `4` (integer; lower registers first). `src/index.html` currently registers hyperpop-reroll, ionic, jhin in that order, so Hyperpop Reroll stays the default. |
---

## 2. Units

One row per champion this strategy fields, buys, or uses as a tempo holder. `Unit id` must match `src/sets/<n>/set.ts`. New units need a roster row; existing units need only the id plus the columns that differ from the set file.

All nine units are new to `src/sets/19/set.ts`. Sprite indexes 54–62 are the next free numbers after the current last sprite (53); the art for them must be added to `assets/units.png`.

| Unit id | Name | New unit? | Cost | Traits (exact set names) | Role | In shop from the start? | Sprite index or “existing” |
|---|---|---|---|---|---|---|---|
| taric | Taric | yes | 1 | Beach Pop, Juggernaut | opener tank, counts for Juggernaut and Beach Pop | yes | 54 |
| olaf | Olaf | yes | 1 | Pentakill, Rock, Juggernaut | opener front tank, counts for three traits | yes | 55 |
| gnar | Gnar | yes | 1 | Pentakill, Trickshot | opener AD carry, tempo holder until Vayne | yes | 56 |
| yorick | Yorick | yes | 4 | Pentakill, Juggernaut | tank | yes | 57 |
| zac | Zac | yes | 4 | Beach Pop, Juggernaut | main tank | no | 58 |
| graves | Graves | yes | 4 | Beach Pop, Renegade | second AD carry | yes | 59 |
| vayne | Vayne | yes | 4 | Rock, Trickshot | main carry | no | 60 |
| pyke | Pyke | yes | 5 | Rock, Renegade | front-line fighter, leftover AD items | no | 61 |
| twistedfate | Twisted Fate | yes | 5 | Tango, Trickshot | AP carry, Trickshot count | yes | 62 |

**Quest units** (`questUnitIds`): units the coach must not recommend buying or fielding before the unlock in §8. List ids, or `none`.

`zac, vayne, pyke`

**Units this strategy must never count toward a trait** (example: Garen is not Frontman). One line per exception, or `none`.

`none`

**New traits** (only if §2 names a trait that is not already on the set). Otherwise `none`.

| Trait name | Unit ids | Breakpoints | Color hex |
|---|---|---|---|
| Tango | twistedfate | 1 | #ffb703 |

The other traits above already exist in `set.ts` and only need these unit ids added to their `ids` lists: Juggernaut += taric, olaf, yorick, zac; Trickshot += gnar, vayne, twistedfate; Rock += olaf, vayne, pyke; Beach Pop += taric, zac, graves (its list is empty today); Pentakill += gnar, olaf, yorick (its list is empty today); Renegade += graves, pyke.

---

## 3. Board

**Fielding order** (`BOARD_PRIO` / `rankOrder`). First id is the unit to field first. Include every unit that belongs on the final board, in the order to add them. Cap is `min(level, 10)` plus one slot per worn or benched Tactician item (Crown, Cape, Shield).

`olaf, taric, gnar, yorick, zac, vayne, graves, pyke, twistedfate`

**Front line** (`FRONT`): unit ids that play on row 0. Everyone else is backline.

`olaf, taric, yorick, zac, pyke`

**3★ roll targets** (`STAR3`). Ids to roll to 3★, in roll priority. `none` if this is not a reroll comp.

`none`

**Who is on the board at each level** once owned. “Flex” means the next ids in fielding order that fit the cap. State who to drop when the cap is tight.

| Level | Field these ids (in order) | Drop / bench when over cap |
|---|---|---|
| 4 | olaf, taric, gnar, flex | none (3 listed ids plus 1 flex fill the cap) |
| 5 | olaf, taric, gnar, flex, flex | none |
| 6 | olaf, taric, gnar, flex, flex, flex | none |
| 7 | olaf, taric, gnar, yorick, zac, vayne, graves | if Zac or Vayne is not owned yet, field a flex unit in that slot; bench flex units first when either arrives |
| 8 | olaf, taric, gnar, yorick, zac, vayne, graves, pyke | if Pyke is not owned, field a flex unit; bench twistedfate first |
| 9 | olaf, taric, gnar, yorick, zac, vayne, graves, pyke, twistedfate | bench flex units first |
| 10 | olaf, taric, gnar, yorick, zac, vayne, graves, pyke, twistedfate, flex | bench the flex unit first; the 10th slot is a flex unit because the nine units above are the whole comp |

**Target traits** (`targetTraits`). `need` is the breakpoint this comp plays toward, not the trait’s maximum.

| Trait name | Count these unit ids | need |
|---|---|---|
| Juggernaut | taric, olaf, yorick, zac | 4 |
| Trickshot | gnar, vayne, twistedfate | 3 |
| Rock | olaf, vayne, pyke | 3 |
| Beach Pop | taric, zac, graves | 3 |
| Pentakill | gnar, olaf, yorick | 3 |
| Renegade | graves, pyke | 2 |

---

## 4. Items

Use item ids from the appendix, not display names.

**Holder order** (`ITEM_PRIO`). Who receives the next craft or completed item. This list does not decide who is fielded.

`vayne, graves, zac, yorick, pyke, twistedfate`

**Primary holders**: fill each of these to 3 completed items before leftover holders get a craft.

`vayne, graves, zac`

**Leftover holders**: receive items only under the rule in the algorithm below.

`yorick, pyke, twistedfate`

**Tanks** (`TANK_IDS`) and **carries** (`CARRY_IDS`). A unit may be in neither (tempo / trait bot).

| Tanks | Carries | Early / tempo carry (`EARLY_CARRY`) |
|---|---|---|
| zac, yorick, olaf, taric | vayne, graves, pyke, twistedfate | gnar |

**Damage item ids** (follow the damage holder line):

`rb, kraken, lw, ie, hoj, sterak, flail, db, gs, bt, qss, titan, red, gb, dcap`

**Tank item ids** (follow the tank holder line):

`gargoyle, crown, vow, warmog, visage, claw, steadfast, even, bramble, sunfire`

**Best-in-slot** (`BIS`). Up to 3 items that should be worn, in slam order. Extra ids after the third are fallbacks once the core is done. Repeat an id when duplicates are allowed (example: `gargoyle, gargoyle`).

| Unit id | Core (slot order) | Fallbacks | Duplicates allowed |
|---|---|---|---|
| vayne | rb, kraken, lw | ie | no |
| graves | hoj, sterak, flail | ie, db, bt, gs, qss | no |
| zac | gargoyle, crown, vow | warmog, visage, claw | no |
| yorick | gargoyle, visage, steadfast | even, vow, bramble, sunfire | no |
| pyke | hoj, ie, titan | db, lw, gs, eon | no |
| twistedfate | red, gb, dcap | rb, void, nashor, morello | no |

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
1. Only units that are owned and on the board may hold a craft or a completed item. Zac, Vayne and Pyke count only after they are owned. Olaf and Taric never hold an item once Vayne is owned. Gnar holds items only as the early carry (rule 9).
2. Holder priority is vayne, graves, zac, yorick, pyke, twistedfate. Ties between two holders that both lack the item break by that order (earlier id wins). A holder that already has the item id is skipped.
3. Fill each primary holder (vayne, graves, zac) to 3 completed items, in that order, before a leftover holder gets a craft. Leftover holders (yorick, pyke, twistedfate) receive an item only when every owned primary holder is at 3 items, or when no primary holder can use the item (it is in no primary holder's core or fallback list, or all of them already wear that id).
4. Damage items (the damage list in this section) go to vayne, graves, pyke, twistedfate. Tank items (the tank list) go to zac, yorick. A damage item is never placed on zac, yorick, olaf or taric. A tank item is never placed on vayne, graves, pyke or twistedfate.
5. Craft a missing core item of the first holder in rule 2 order that is missing it. When no owned holder is missing a core item, craft a fallback item for the first holder missing a fallback. When neither exists, hold the components on the bench; do not craft a finished item that no owned holder lists.
6. No duplicate copies on one unit. A different unit may hold its own copy of the same id (for example hoj on graves and on pyke). Max copies of each id per unit: 1.
7. A MOVE needs Reforger >= 1 and is allowed only if all of these hold: the item is in the target's core or fallback list; the target is strictly higher in the rule 2 order than the source, or the source does not list the item; the target does not already wear the item. Items never move off vayne, graves or zac onto a lower holder. Placed components count as items for this rule. No MOVE is ever recommended back to the unit it just left.
8. If Vayne is only on the bench, treat him as the first holder anyway: PLACE him (field him) before any item goes to graves, and do not craft vayne's items onto another unit except Gnar (rule 9).
9. Gnar is the temporary holder for damage items and Olaf for tank items before Vayne or Zac is owned, unless an owned Graves (damage) or Yorick (tank) still lacks a core item for it, in which case that unit takes it first. When Vayne (or Zac) is owned and Reforger >= 1, MOVE the item to Vayne (or Zac) if it is in his core or fallback list. Without a Reforger the item stays where it is. Taric never holds an item.
10. Never recommend PLACE and then REMOVE of the same item on the same unit, never recommend two MOVEs of one item in a row, and never put an item on olaf, taric or gnar when vayne (or zac for a tank item) is owned and lacks that id.
```

**Completed-item mistakes** the ACTIONS list must correct (wrong holder, missing BiS, item on a sell unit). One rule per line, or `none`.

`A damage item sits on zac, yorick, olaf or taric while a damage holder could use it: MOVE it (needs Reforger >= 1).`
`A tank item sits on vayne, graves, pyke or twistedfate while zac or yorick could use it: MOVE it (needs Reforger >= 1).`
`An item sits on olaf, taric or gnar while vayne (damage) or zac (tank) is owned and lists that item: MOVE it (needs Reforger >= 1).`
`Vayne lacks a core item (rb, kraken, lw) while another unit wears that id and Reforger >= 1: MOVE it onto Vayne.`
`The same item id is worn twice on one unit: no MOVE advice; list it as a mistake only.`

---

## 5. Components

**Loose components that follow the tank line** (`TANK_COMP_IDS`). Other components follow the damage line. Ids: `sword` `bow` `rod` `tear` `vest` `cloak` `belt` `gloves` `spatula` `pan`.

`vest, cloak, belt`

**Carousel / armory / augment component pick.** Who is scored, in what order, and whether a unit counts only when owned. State the primary build versus fallbacks if they differ from §4 BiS.

`Score the primary holders vayne, graves, zac in that order, using only their core items from §4 (fallbacks score only after every core item of every counted holder is covered or impossible). Vayne always counts, owned or not (his items are built early). Graves counts only when owned. Zac counts only after he is owned. A holder at 3 items counts for nothing. Components already on the bench or worn count as in hand: a recipe with one half in hand ranks its other half first. Rank by holder order, then slot order, then this fixed component order: bow, rod, cloak, gloves, belt, sword, tear, vest. With nothing owned the order is therefore: Recurve Bow, Needlessly Large Rod, Negatron Cloak, Sparring Gloves, Giant's Belt, B.F. Sword, Tear Of The Goddess, Chain Vest. Return only components that score above 0, at most 5.`

**Components to hold uncrafted** (example: Spatula + Tear until a stage). Or `none`.

`none`

---

## 6. Emblems and artifacts

**Emblems.** For each emblem id this comp cares about: who wears it, who must not wear it, and whether it counts as a trait stack. Emblems not listed are skipped (left on the bench, no PLACE advice). `none` if this comp ignores emblems.

| Emblem id | Holder unit ids, in order | Does not go on | Trait effect |
|---|---|---|---|
| none | none | none | none |

**Artifacts** (ARTIFACT callout). Best first. `icon` is a path such as `../assets/artifact-generic.png`. `none` if this comp has no artifact column.

| Name | Icon path | Holder display name | Note (one sentence) |
|---|---|---|---|
| none | none | none | none |

---

## 7. Positions

Board is 4 rows by 7 columns. Coordinates are `[row, col]`. Row `0` is the front (the FRONT label). Row `3` is the back. Columns `0`–`6` run left to right.

**Ideal hex for every unit** in §3. Front-line ids use row 0 unless this table says otherwise.

| Unit id | Hex [row, col] |
|---|---|
| olaf | [0, 1] |
| yorick | [0, 2] |
| zac | [0, 3] |
| taric | [0, 4] |
| pyke | [0, 5] |
| graves | [1, 3] |
| vayne | [3, 0] |
| gnar | [3, 1] |
| twistedfate | [3, 2] |

**Second layout**, if emblems or a specific pair of units change the backline (Hyperpop does not; Eclipse uses a double-Lunar layout). Or `none`.

| Unit id | Hex [row, col] | When this layout is used |
|---|---|---|
| none | none | none |

**Sparse board.** How `suggestPositions` packs when only some of those units are owned. State the rule for one tank, two tanks, and backliners when the corner carry is missing.

`Every owned unit goes to its own hex from the table above. No unit shifts into the hex of an unowned unit. One tank: it takes its own hex (zac [0,3], else yorick [0,2], else olaf [0,1], else taric [0,4]). Two tanks: both take their own hexes. When Vayne is missing, Graves stays at [1,3] and Gnar and Twisted Fate stay at [3,1] and [3,2]; [3,0] stays empty.`

**Hard placement rules** (example: tanks never leave row 0; carries never move to row 0). Or `none`.

`Zac, Yorick, Olaf, Taric and Pyke always stay in row 0. Vayne, Gnar and Twisted Fate never move to row 0 or row 1. Graves never moves to row 0.`

---

## 8. Unlocks

Quest text the player must finish before the unit is in the shop. The coach does not track combat counters it cannot see; it shows the instruction until the unit is owned, then drops the line. If the coach *can* see the condition (stars, items, level, stage), say so and give both the locked sentence and the unlocked sentence.

| Unit id | Visible in coach state? | ORDER line while locked | ORDER line once the visible condition is met | Drop the line when |
|---|---|---|---|---|
| zac | no | Unlock Zac: at level 7, field 5 unique Beach Pop or Juggernaut champions. | none | owned |
| vayne | no | Unlock Vayne: at level 7, field 5 unique star levels of Rock or Trickshot. | none | owned |
| pyke | no | Unlock Pyke: at level 7, end a combat with 85 or more gold. | none | owned |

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

`none`

**Interest disabled.** What to say instead of SAVE (usually the level goal). 

`Level up toward the next level gate in the table below. Do not SAVE.`

**Level curve.** One row per gate. “Gold rule” is the sentence fragment the player should follow (save to 50, spend all, only spend gold above 50). “Roll for” is a `STAR3` id or `none`.

| Reach level | By stage | Only if this is true | Gold rule | Roll for | Do not |
|---|---|---|---|---|---|
| 4 | 2-1 | always | save to 50 after leveling | none | roll |
| 5 | 2-5 | always | save to 50 after leveling | none | roll |
| 6 | 3-2 | always | save to 50 after leveling | none | roll |
| 7 | 3-5 | always (earlier if ahead, to unlock Zac, Vayne and Pyke sooner) | level, then stay on interest and keep at least 20 gold | none | roll below 20 gold |
| 8 | 4-2 | always | roll for 2★ Vayne, Zac, Graves and Yorick until the board is stable; do not roll below 10 gold | none | level to 9 while any of Vayne, Zac or Graves is not 2★ |
| 9 | 5-5 | Vayne, Zac and Graves are 2★ | level to 9 and keep at least 20 gold | none | level to 9 when the level 8 board is not stable; keep rolling at 8 instead |
| 10 | none | level 9 board is stable and gold is above 50 | only spend gold above 50 | none | level to 10 before Vayne, Zac, Graves and Yorick are 2★ |

**ORDER lines.** Exact text, in display order. The UI strips a leading `ORDER:` and numbers the rest. A line disappears when its “hide when” condition is true. Sub-bullets under one step use a parent line plus child lines.

| # | Exact text (no `ORDER:` prefix) | Show while | Hide when |
|---|---|---|---|
| 1 | Hold Olaf, Taric and Gnar from stage 2. | level is 6 or lower | Olaf, Taric and Gnar are all owned, or level is 7 or higher |
| 2 | Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-5. | level is 6 or lower | level is 7 or higher |
| 3 | Collect Recurve Bows and a Needlessly Large Rod for Vayne's Guinsoo's Rageblade. | Guinsoo's Rageblade is not worn by Vayne and level is 8 or lower | Guinsoo's Rageblade is worn by Vayne |
| 4 | Unlock Zac: at level 7, field 5 unique Beach Pop or Juggernaut champions. | Zac is not owned and level is 6 or higher | Zac is owned |
| 5 | Unlock Vayne: at level 7, field 5 unique star levels of Rock or Trickshot. | Vayne is not owned and level is 6 or higher | Vayne is owned |
| 6 | Unlock Pyke: at level 7, end a combat with 85 or more gold. | Pyke is not owned and level is 7 or higher | Pyke is owned |
| 7 | Level to 8 by 4-2, then roll for 2★ Vayne, Zac, Graves and Yorick. | level is 7 or higher | level is 9 or higher, or level is 8 and Vayne, Zac, Graves and Yorick are all 2★ |
| 8 | Level to 9 once Vayne, Zac and Graves are 2★. | level is 8 | level is 9 or higher |

**ORDER lines the player may hide** with the optional-steps toggle (`hideableOrderPatterns`). Substring or regex source, or `none`.

`Unlock Pyke`

**ACTION lines the player may hide** (`hideableActionPatterns`). Or `none`.

`none`

---

## 10. Callouts

The UI files a line by its wording (`actionSection` in `src/ui/view.ts`):

| Callout | The line starts with |
|---|---|
| ORDER | `ORDER:` |
| STRATEGY | `STRATEGY:`, `GUIDANCE`, `PLAY`, `Unlock <Unit>`, `Do not buy XP`, `Do not push`, `SAVE`, `STAY`, `KEEP`, `HOLD`, `PIVOT`, `BUILD`, or a “Spend all gold” line that is not a `ROLL` |
| ACTIONS | everything else, including `LEVEL`, `BUY XP`, `ROLL`, `PLACE`, `MOVE`, `REMOVE` |

`GUIDANCE`, `PLAY` and `Unlock <Unit>` are structured STRATEGY bullets (shared encoder / decoder; see `req/strategy-template.md` §10).

**PLAY entries** (`DecideResult.play`):

| Condition | Unit id | Reason |
|---|---|---|
| this strategy is selected | vayne | Fast 8: level 9 push, 2★ Vayne, Zac, Graves and Yorick |

**Unlock bullets** (`DecideResult.unlocks`): `none`. Zac, Vayne and Pyke stay in ORDER (§8, §9).

**GUIDANCE data** (`guidanceNeeds`, `preferredComponentIds`; see `req/strategy-template.md` §5b): holder priority `vayne, graves, zac` using the core and fallback lists of §4; Vayne always counts, Graves and Zac once owned; generic tier-2 ranking `default`.

Write the exact sentence. Name the callout. Say when it appears and when it disappears.

| Callout | Exact sentence | Show when | Hide when |
|---|---|---|---|
| STRATEGY | PLAY (numbered sub-item) Vayne: Fast 8: level 9 push, 2★ Vayne, Zac, Graves and Yorick | this strategy is selected | never |
| STRATEGY | BUILD Vayne: Guinsoo's Rageblade, Kraken's Fury, Last Whisper. | Vayne does not wear all three of rb, kraken, lw | Vayne wears all three |
| STRATEGY | BUILD Graves: Hand Of Justice, Sterak's Gage, Striker's Flail. | Graves is owned and does not wear all three of hoj, sterak, flail | Graves wears all three, or Graves is not owned |
| STRATEGY | BUILD Zac: Gargoyle Stoneplate, Crownguard, Protector's Vow. | Zac is owned and does not wear all three of gargoyle, crown, vow | Zac wears all three, or Zac is not owned |
| STRATEGY | GUIDANCE: Components row (up to 5 component icons from §5) and Items row (exactly 10 completed-item icons) | always (first STRATEGY bullet) | never; Components shows "Any component — builds are covered" when the §5 pick returns none |
| STRATEGY | SAVE to 50 gold. | level is 4, 5 or 6, the level gate from §9 has been met, and gold is below 50 | gold is 50 or more, or level is 7 or higher |
| STRATEGY | Do not buy XP to level 9 while Vayne, Zac or Graves is not 2★. Roll at level 8. | level is 8 and any of Vayne, Zac, Graves is not owned or is 1★ | Vayne, Zac and Graves are all 2★, or level is 9 or higher |
| ACTIONS | ROLL for 2★ Vayne, Zac, Graves and Yorick. Stop below 10 gold. | level is 8, gold is above 10, and any of Vayne, Zac, Graves, Yorick is not owned or is 1★ | all four are 2★, or gold is 10 or less |
| ACTIONS | LEVEL up to N. Do not roll | the stage gate in §9 has been reached, level is below N, and XP needed is 0 (existing wording from `buyXpLine`) | level is N or higher |
| ACTIONS | BUY XP to level N (G gold). Do not roll | the stage gate in §9 has been reached, level is below N, and gold covers G (existing wording from `buyXpLine`) | level is N or higher |
| ACTIONS | PLACE <item name> on <unit name>. | §4 rules 1 to 5 name that holder for that item | the item is worn, or the holder is not on the board |
| ACTIONS | MOVE <item name> off <unit name> onto <unit name>. | §4 rule 7 allows it and Reforger is 1 or more | Reforger is 0, or the move would reverse the last MOVE |

**ACTIONS priority** (top of the list first). Default used by current strategies: (1) HP / bleed (2) board mistakes (3) item mistakes (4) craft or place now (5) roll / level / econ (6) longer-term notes. Replace this list only if this comp needs a different order.

`Default: (1) HP / bleed (2) board mistakes (3) item mistakes (4) craft or place now (5) roll / level / econ (6) longer-term notes.`

**Guards.** Situations where the coach must stay silent or must not undo its own last line (PLACE then REMOVE of the same item, MOVE off the main carry onto a worse holder). One rule per line, or `none`.

`Never MOVE an item off Vayne, Graves or Zac onto a lower holder in §4 holder order.`
`Never recommend a PLACE followed by a REMOVE of the same item on the same unit.`
`Never recommend two MOVEs of the same item in a row; the second would reverse the first.`
`Do not show any item advice for a unit that is not owned (Zac, Vayne, Pyke before their unlock).`
`Do not show the ROLL line above while level is 9 or higher.`

---

## 11. Pivots

Pivots are STRATEGY text. The coach never changes the selected strategy by itself. The line tells the player which dropdown id to switch to.

| Id | Show when all of these are true | Exact sentence (must start with `PIVOT`) | Switch dropdown to strategy id |
|---|---|---|---|
| none | none | none | none |

No pivot is defined. The only pivot rule the guides give (metabot: scout other players' boards at 2-1 and 3-2) depends on state the coach cannot see, and no guide gives a pivot target that the coach state can detect.

**Contested checkboxes.** `use` or `ignore`. If `use`, say which contested unit ids change the pivot or the board.

`ignore`

**When the opener is still alive** (pivot lines must stay hidden): 

`none (there are no pivot lines)`

---

## 12. Augments

Ordered augment ids from the set catalog (`src/sets/<n>/augments.ts`), best first. Presence of this list turns on the AUGMENTS rail. `none` leaves the rail off for this strategy.

`rock-crown, rock-circlet, hold-the-line, boxing-lessons, glass-cannon`

---

## 13. Acceptance cases

Each case is a board the implementer must lock in with a unit test. Give enough state to rebuild it (stage, level, gold, HP, players, stars, components, worn items, bench loot, hexes). Then the exact line that must appear, and any line that must not.

### Case 1 — `first-slam-on-gnar` (short slug)

```text
set: set19
strategy: juggernaut-vayne
stage: 2-1
level: 4
gold: 10
hp: 100
players: 8
stars: olaf 1, taric 1, gnar 1
comps: none
worn: none
bench: bow, rod
hexes: olaf [0,1], taric [0,4], gnar [3,1]
```

- Must show: `PLACE Guinsoo's Rageblade on Gnar.`
- Must not show: `PLACE Guinsoo's Rageblade on Olaf.`
- Callout: ACTIONS

### Case 2 — `move-rageblade-to-vayne`

```text
set: set19
strategy: juggernaut-vayne
stage: 4-1
level: 7
gold: 20
hp: 80
players: 6
stars: olaf 2, taric 2, gnar 2, yorick 1, zac 1, vayne 1, graves 1
comps: none
worn: gnar: rb
reforger: 1
bench: none
hexes: olaf [0,1], yorick [0,2], zac [0,3], taric [0,4], graves [1,3], vayne [3,0], gnar [3,1]
```

- Must show: `MOVE Guinsoo's Rageblade off Gnar onto Vayne.`
- Must not show: `MOVE Guinsoo's Rageblade off Vayne`
- Callout: ACTIONS

### Case 3 — `no-move-without-reforger`

```text
set: set19
strategy: juggernaut-vayne
stage: 4-1
level: 7
gold: 20
hp: 80
players: 6
stars: olaf 2, taric 2, gnar 2, yorick 1, zac 1, vayne 1, graves 1
comps: none
worn: gnar: rb
reforger: 0
bench: none
hexes: olaf [0,1], yorick [0,2], zac [0,3], taric [0,4], graves [1,3], vayne [3,0], gnar [3,1]
```

- Must show: `BUILD Vayne: Guinsoo's Rageblade, Kraken's Fury, Last Whisper.`
- Must not show: `MOVE`
- Callout: STRATEGY

### Case 4 — `no-move-off-vayne`

```text
set: set19
strategy: juggernaut-vayne
stage: 5-1
level: 8
gold: 30
hp: 70
players: 5
stars: olaf 2, taric 2, gnar 2, yorick 2, zac 2, vayne 2, graves 2, twistedfate 1
comps: none
worn: vayne: rb, kraken, lw; graves: hoj, sterak
reforger: 3
bench: none
hexes: olaf [0,1], yorick [0,2], zac [0,3], taric [0,4], graves [1,3], vayne [3,0], gnar [3,1]
```

- Must show: `BUILD Graves: Hand Of Justice, Sterak's Gage, Striker's Flail.`
- Must not show: `off Vayne`
- Callout: STRATEGY

### Case 5 — `level-gate-before`

```text
set: set19
strategy: juggernaut-vayne
stage: 3-1
level: 5
gold: 60
hp: 100
players: 8
stars: olaf 2, taric 2, gnar 2
comps: none
worn: none
bench: none
hexes: olaf [0,1], taric [0,4], gnar [3,1]
```

- Must show: `ORDER` line `Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-5.`
- Must not show: a line starting `BUY XP to level 6` and a line starting `LEVEL up to 6`
- Callout: ORDER

### Case 6 — `level-gate-after`

```text
set: set19
strategy: juggernaut-vayne
stage: 3-2
level: 5
gold: 60
hp: 100
players: 8
stars: olaf 2, taric 2, gnar 2
comps: none
worn: none
bench: none
hexes: olaf [0,1], taric [0,4], gnar [3,1]
```

- Must show: a line starting `BUY XP to level 6`
- Must not show: `ROLL`
- Callout: ACTIONS

### Case 7 — `quest-units-not-recommended-before-unlock`

```text
set: set19
strategy: juggernaut-vayne
stage: 3-5
level: 7
gold: 60
hp: 90
players: 7
stars: olaf 2, taric 2, gnar 2, yorick 1, graves 1
comps: rod, bow
worn: none
bench: none
hexes: olaf [0,1], yorick [0,2], taric [0,4], graves [1,3], gnar [3,1]
```

- Must show: `Unlock Zac: at level 7, field 5 unique Beach Pop or Juggernaut champions.` and `Unlock Vayne: at level 7, field 5 unique star levels of Rock or Trickshot.` and `Unlock Pyke: at level 7, end a combat with 85 or more gold.`
- Must not show: a PLACE or MOVE line naming Zac, Vayne or Pyke, and no `BUILD Zac` line
- Callout: ORDER

### Case 8 — `roll-at-8-fires`

```text
set: set19
strategy: juggernaut-vayne
stage: 4-2
level: 8
gold: 40
hp: 75
players: 6
stars: olaf 2, taric 2, gnar 2, yorick 2, zac 2, vayne 1, graves 2, pyke 1
comps: none
worn: vayne: rb, kraken, lw
bench: none
hexes: olaf [0,1], yorick [0,2], zac [0,3], taric [0,4], pyke [0,5], graves [1,3], vayne [3,0], gnar [3,1]
```

- Must show: `ROLL for 2★ Vayne, Zac, Graves and Yorick. Stop below 10 gold.` and `Do not buy XP to level 9 while Vayne, Zac or Graves is not 2★. Roll at level 8.`
- Must not show: `LEVEL up to 9`
- Callout: ACTIONS (ROLL), STRATEGY (Do not buy XP)

### Case 9 — `roll-at-8-stops`

```text
set: set19
strategy: juggernaut-vayne
stage: 4-3
level: 8
gold: 10
hp: 75
players: 6
stars: olaf 2, taric 2, gnar 2, yorick 2, zac 2, vayne 1, graves 2, pyke 1
comps: none
worn: vayne: rb, kraken, lw
bench: none
hexes: olaf [0,1], yorick [0,2], zac [0,3], taric [0,4], pyke [0,5], graves [1,3], vayne [3,0], gnar [3,1]
```

- Must show: `Do not buy XP to level 9 while Vayne, Zac or Graves is not 2★. Roll at level 8.`
- Must not show: `ROLL for 2★ Vayne, Zac, Graves and Yorick.`
- Callout: STRATEGY

### Case 10 — `level-9-gate-ready`

```text
set: set19
strategy: juggernaut-vayne
stage: 5-5
level: 8
gold: 40
hp: 60
players: 4
stars: olaf 2, taric 2, gnar 2, yorick 2, zac 2, vayne 2, graves 2, pyke 1
comps: none
worn: vayne: rb, kraken, lw; graves: hoj, sterak, flail; zac: gargoyle, crown, vow
bench: none
hexes: olaf [0,1], yorick [0,2], zac [0,3], taric [0,4], pyke [0,5], graves [1,3], vayne [3,0], gnar [3,1]
```

- Must show: `ORDER` line `Level to 9 once Vayne, Zac and Graves are 2★.`
- Must not show: `Do not buy XP to level 9` and `ROLL for 2★ Vayne, Zac, Graves and Yorick.`
- Callout: ORDER

### Case 11 — `no-pivot-line`

```text
set: set19
strategy: juggernaut-vayne
stage: 3-5
level: 5
gold: 10
hp: 40
players: 7
stars: none
comps: none
worn: none
bench: none
hexes: none
```

- Must show: `ORDER` line `Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-5.`
- Must not show: any line starting `PIVOT`
- Callout: ORDER

Add more cases for: the first item slam, a wrong-holder MOVE, a level gate before and after its condition, a pivot that fires, a pivot that stays hidden, and a quest unit that is not recommended before unlock.

(Covered above: first item slam = Case 1, wrong-holder MOVE = Cases 2 and 4, level gate before and after = Cases 5 and 6, pivot that stays hidden = Case 11, quest unit not recommended before unlock = Case 7. A pivot that fires does not exist because §11 is `none`.)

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

---

## Appendix C — Source notes (informational; nothing here is implemented)

**Why this is wiltstorm#NA1's main comp.** MetaTFT lists 72 ranked Set 19 games for wiltstorm#NA1 (all patch 19.1, Dec 2–8 2026, average place 4.16, 11 wins). Grouped by their final board:

| Comp (by final board) | Games | Avg place | Top 4 | Wins |
|---|---|---|---|---|
| Juggernaut Vayne Graves (this spec) | 12 | 3.75 | 6 | 1 |
| K/DA, Heartsteel, Manager boards built around Leona (several different boards) | 13 | 4.23 | 7 | 2 |
| Ionic Spark Annie, Jinx, Braum | 9 | 5.33 | 3 | 2 |
| Pentakill Olaf, Karthus, Kayle | 7 | 4.86 | 4 | 0 |
| Jazz, Swiftstriker (Jax, Bard, Zeri) | 6 | 3.50 | 4 | 3 |
| Classical Nasus, Thresh, Jhin | 4 | 3.25 | 3 | 1 |
| Hyperpop | 2 | 3.50 | 1 | 0 |
| Other one-off boards | 19 | — | — | — |

Juggernaut Vayne Graves has the most games of any single board and a better average than the larger K/DA group, whose games are different boards grouped by Leona. Two more Taric/Zac boards (Beach Pop Taliyah / Zoe, games on Dec 7 and Dec 8) used the same 1-cost core but a different carry plan and are not counted here.

**The 12 games used** (all MetaTFT match files, final board only; no augments, gold curve or positions are recorded in them):

| Match id | Date (America/Chicago) | Place | Final level |
|---|---|---|---|
| NA1_5691799302 | Dec 4 | 5 | 9 |
| NA1_5691856241 | Dec 4 | 6 | 8 |
| NA1_5691880905 | Dec 4 | 5 | 8 |
| NA1_5692156067 | Dec 4 | 2 | 9 |
| NA1_5692828855 | Dec 5 | 1 | 10 |
| NA1_5692984701 | Dec 5 | 3 | 9 |
| NA1_5693043015 | Dec 5 | 2 | 9 |
| NA1_5694019391 | Dec 7 | 6 | 9 |
| NA1_5694034770 | Dec 7 | 2 | 9 |
| NA1_5694194377 | Dec 7 | 2 | 10 |
| NA1_5694490556 | Dec 7 | 5 | 8 |
| NA1_5694690420 | Dec 8 | 6 | 9 |

**From his games** (12 final boards): the nine units in §2 and the fielding order in §3 (Zac, Yorick and Graves were on every board; Olaf 11, Vayne 11, Pyke 11, Taric 10, Gnar 9, Twisted Fate 7); 2★ counts (Zac 11/12, Graves 10/12, Yorick 9/12, Vayne 10/11, Olaf 10/11, Taric 9/10, Gnar 9/9, Pyke 6/11, Twisted Fate 3/7, no 3★ unit on any board); final levels (9 in seven games, 8 in three, 10 in two; games ending at level 9 or 10 averaged 3.22 place, games ending at level 8 averaged 5.33); the core items in §4 (Vayne: Guinsoo's Rageblade 12 times, Kraken's Fury 10, Last Whisper 9; Graves: Sterak's Gage 9, Hand Of Justice 8, Striker's Flail / Infinity Edge / Deathblade 3 each; Zac: Gargoyle Stoneplate 10, Crownguard 5, Protector's Vow 5, Warmog's Armor 4, Spirit Visage 3; Yorick: Gargoyle Stoneplate 4, Spirit Visage 2, Evenshroud 2, Steadfast Heart 2; Pyke: Hand Of Justice 4, Infinity Edge 4, Titan's Resolve 2, Deathblade 2; Twisted Fate: Red Buff 3, Hextech Gunblade 2); the target traits in §3 (Juggernaut 4, Trickshot 3, Rock 3, Beach Pop 3, Pentakill 3, Renegade 2, Tango 1 on a full nine-unit board); Olaf, Taric and Gnar almost never hold items. Emblems appeared in one game of the twelve, so §6 is `none`.

**From guides, not from his games** (his match files do not show these):
- Unlock quests for Zac, Vayne and Pyke (MetaTFT Set 19 data; Mobalytics and TFT Flow agree).
- Level curve in §9: levels 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-5 (metabot, Blitz, Mobalytics), 8 at 4-2 (Mobalytics, Blitz; metabot says 4-1), 9 at 5-5 (Mobalytics); roll at 8 and stop below about 10 gold (TFT Flow); level 7 gold of at least 20 (Blitz); the label Fast 8 (MetaTFT, EmblemComp, Mobalytics, TFT Academy). The level 10 row has no guide source.
- Openers (Olaf, Taric, Gnar, Yorick) and early components (2 Recurve Bows, Needlessly Large Rod, B.F. Sword, Sparring Gloves, Negatron Cloak): PivotTFT. Gnar as the early AD holder: TFT Academy ("slam generic AD items and tank items", Gnar Juggernauts opener).
- Item order Vayne first, then Graves, then Zac (PivotTFT, MetaTFT); Vayne's Infinity Edge fallback (PivotTFT, Mobalytics); leftover items on Pyke (TFT Academy, Mobalytics); Twisted Fate fallbacks rb, void (Mobalytics).
- Positions in §7: the row order and front/back split from PivotTFT's board text (front: Olaf, Yorick, Zac, Taric, Pyke; Graves behind; Vayne, Gnar, Twisted Fate in the back). The exact columns are an assignment, not from a source.
- Augments in §12: Rock Crown and Rock Circlet (EmblemComp); Hold the Line, Boxing Lessons, Glass Cannon (TFT Flow, for the 4-Trickshot version). Guides also say to take economy augments first, then item augments; no augment ids are given for those. His match files record no augments.
- No pivot is defined (§11).
