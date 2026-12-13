# Strategy spec

Copy this file to `req/<setId>-<strategyId>.md` (example: `req/set19-hyperpop-reroll.md`) and replace every placeholder. A filled copy is the source of truth for implementing the strategy. Write `none` for a section that does not apply. Leave nothing blank and do not leave anything undecided.

Implement from the filled file only. Do not invent units, items, gold floors, hexes, pivot lines, or player-facing sentences that this file does not contain. If a required cell is missing, stop and ask.

Reference implementation: Set 19 Hyperpop Reroll (`src/sets/19/strats/hyperpop-reroll/`). Smaller strategies are one file, as in `src/sets/19/strats/ionic.ts`.

**Replacement notice.** This spec is a full replacement for the existing Set 19 strategy `jhin` ("Classical Jhin", Fast 9, `src/sets/19/strats/jhin.ts`). It is the same nine-unit comp (Jhin, Thresh, Mel, Vladimir, Nasus, K'Sante, Galio, Lucian, Smeech, which is exactly the unit list of MetaTFT cluster 430000), so the strategy id stays `jhin` and the file stays `jhin.ts`. What changes: the display name, Fast 9 becomes Fast 8 with a roll-down at level 8, the item lists, the holder order, the level 8+ board layout, the unlock lines and the augment rail. §1 and Appendix C list every difference from the current code. Nothing in this spec adds a Contested checkbox, field or flag, and `hyperpop-reroll` stays the first registered strategy and the default.

---

## 1. Identity

| Field | Value |
|---|---|
| Set id | `set19` |
| Strategy id | `jhin` (unchanged; replaces the existing `jhin` strategy in place) |
| Display name | `Jazz Jhin` (was "Classical Jhin"; MetaTFT calls the comp "Classical Jazz Jhin", TFT Academy calls it "Jazz Jhin") |
| One-line style | `Fast 8, roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★ (Classical 4, Jazz 3)` |
| Patch / date the numbers come from | `19.1c, Dec 12 2026 (MetaTFT Silver+Gold data of the last 3 days on 19.1c; TFT Academy guide updated Dec 10 2026)` |
| Sources | `MetaTFT comps_stats / comps_data (cluster 430000 "Virtuosos Jhin", levelling label Fast 8; Silver+Gold and all-rank cluster builds); TFT Academy "Jazz Jhin" guide (tier A, 4-Cost Fast 8, updated Dec 10 2026); tactics.tools Set 19 data (unit traits, unlock flags, artifact values); tft.ninja and TFT Flow notes already in req/set19-strategy.pbe-v1.bak.md (unlock quests, Classical-by-2-5 tip); Blitz Classical Jhin page (level 4 to 8 timings, kept from the current code); the repo's own `jhin.ts` for everything not re-sourced. Appendix C says which part comes from where. Verified guide list, cross-check and mismatches: `req/set19-jhin-guides.md`.` |
| Provisional | yes. If yes, the date to refresh: `Dec 15 2026 (patch 19.2; TFTips lists the expected 19.2 release as Wed Dec 16)` |
| Dropdown order | `3` (integer; lower registers first). `src/index.html` already registers hyperpop-reroll, ionic, jhin in that order and this strategy keeps the `jhin` slot, so Hyperpop Reroll stays the first registered strategy and the default. The Juggernaut Vayne spec takes order 4. |
**Provisional caveats (patch 19.1c numbers; refresh after 19.2).**

- Patch 19.2 (PBE preview, datamined Dec 10 2026) reworks Jazz 4: each active non-unique trait gives 1.5% Health and 1.5% damage amp (was 2% and 1.75%) and Jazz units get 50% more than their teammates. This comp plays Jazz 3 (Lucian, Galio, Smeech), not Jazz 4, so the rework only matters if a fourth Jazz unit or a Jazz Emblem is added. No source lists a 19.2 change to Jazz 2 or Jazz 3.
- Other 19.2 PBE changes that touch this board: Classical 4 heal on the Classical ally 10% to 8% max Health (nerf); Classical 6 damage amp 35% to 38%; Thresh active heal 320/440/2000 to 340/475/1500 (1★ and 2★ up, 3★ down); Vladimir 3★ ability damage 999 to 1500; K'Sante shield 550/650/800 to 600/700/850; Crownguard base Health 150 to 100 and heal/shield amp 20% to 25%; Dragon's Claw Health bonus 6% to 9%; Steadfast Heart base Health 250 to 300. Patch 19.1c (live Dec 8–9) already nerfed Smeech. Numbers can change before 19.2 goes live.

---

## 2. Units

One row per champion this strategy fields, buys, or uses as a tempo holder. `Unit id` must match `src/sets/<n>/set.ts`. New units need a roster row; existing units need only the id plus the columns that differ from the set file.

No new units. All fourteen units below already exist in `src/sets/19/set.ts` with the ids, costs, traits and sprite indexes shown; nothing is added to `units` and no sprite is added. (Lillia, who TFT Academy lists as a stage 2 body, is not in `set.ts` and is deliberately not used.)

| Unit id | Name | New unit? | Cost | Traits (exact set names) | Role | In shop from the start? | Sprite index or “existing” |
|---|---|---|---|---|---|---|---|
| jhin | Jhin | no | 4 | Classical, Encore | main carry, level 8 roll target | yes | existing (41) |
| thresh | Thresh | no | 4 | Classical, Frontman | main tank, level 8 roll target | no (quest, §8) | existing (42) |
| mel | Mel | no | 4 | R&B, Arcanist | AP carry, leftover AP holder | yes | existing (43) |
| vladimir | Vladimir | no | 5 | Classical, Arcanist | AP carry, Classical count | no (quest, §8) | existing (46) |
| nasus | Nasus | no | 2 | Classical, Bodyguard | early tank, Classical anchor, Gargoyle holder until Thresh | yes | existing (31) |
| ksante | K'Sante | no | 3 | Heartsteel, Bodyguard | tank, Bodyguard count | yes | existing (36) |
| galio | Galio | no | 3 | Jazz, Frontman | tank, Jazz and Frontman count | no (quest per tft.ninja and `set.ts`; tactics.tools lists no quest, see Appendix C) | existing (37) |
| lucian | Lucian | no | 2 | Jazz, Hitmaker, Encore | Jazz and Encore count, never holds items | yes | existing (32) |
| smeech | Smeech | no | 7 | Jazz, Slayer | level 9 cap, Jazz count, never holds items | no (quest, §8) | existing (49) |
| katarina | Katarina | no | 1 | Classical, Slayer | early Classical body, tempo AD holder | yes | existing (29) |
| renata | Renata | no | 2 | Classical, Choreographer | early Classical body | yes | existing (33) |
| samira | Samira | no | 2 | Classical, Renegade, Trickshot | early Classical body, tempo AD holder for Jhin's items | no (quest, §8) | existing (50) |
| rell | Rell | no | 5 | R&B, Beat Master | level 9 and 10 flex (R&B 2 with Mel) | yes | existing (48) |
| missfortune | Miss Fortune | no | 5 | 8-Bit, Hitmaker | one-combat Hitmaker used to unlock Smeech | yes | existing (47) |

**Quest units** (`questUnitIds`): units the coach must not recommend buying or fielding before the unlock in §8. List ids, or `none`.

`thresh, vladimir, smeech, samira, galio`

(`thresh`, `vladimir`, `smeech` and `samira` are quest units in every source. `galio` is a quest unit per tft.ninja and `set.ts` but tactics.tools shows no unlock flag for it; it is listed so the coach never pushes a purchase the game may not offer. The in-game text wins. `renata` is in the shop from the start and is not a quest unit.)

**Units this strategy must never count toward a trait** (example: Garen is not Frontman). One line per exception, or `none`.

`none`

**New traits** (only if §2 names a trait that is not already on the set). Otherwise `none`.

`none` (every trait named in this spec already exists in `set.ts`: Classical, Encore, Jazz, Frontman, Bodyguard, Arcanist, R&B, Heartsteel, Slayer, Hitmaker, Choreographer, Renegade, Trickshot, Beat Master, 8-Bit.)

---

## 3. Board

**Fielding order** (`BOARD_PRIO` / `rankOrder`). First id is the unit to field first. Include every unit that belongs on the final board, in the order to add them. Cap is `min(level, 10)` plus one slot per worn or benched Tactician item (Crown, Cape, Shield).

`jhin, thresh, mel, vladimir, nasus, ksante, galio, lucian, smeech` (unchanged from the current code). Early-game override, unchanged in spirit: while Thresh is not owned, field Nasus and the first owned of `renata, katarina, samira` right after Jhin, so Classical 2 stays active for the Thresh quest. Flex units that are not in this list are listed in the level table below.

**Units strip.** The Units grid, the board picker and the Suggested Items modal follow `rankOrder`, which is `STRIP_ORDER`: the order in which a Fast 8 game most likely obtains the units (display only). It is `katarina, samira, nasus, renata, lucian, ksante, thresh, galio, jhin, mel, vladimir, smeech`, each unit once (Miss Fortune and Rell are flex units and are not in the strip). Reasoning: Katarina (1-cost) is in every stage 2 shop; Samira unlocks with the first two items on a Classical unit (stage 2); Nasus, Renata and Lucian are 2-cost shop units (level 4 at 2-1), Classical bodies first and Jazz Lucian last; K'Sante is a 3-cost shop unit (level 6 at 3-2); Thresh needs 275 seconds Captivated (mid stage 3 at best, realistically 3-7 to 4-2); Galio unlocks at level 7 (3-7); Jhin and Mel are 4-cost shop units found by the level 8 roll-down at 4-2 (Jhin first); Vladimir unlocks at level 8 after one fight with 1 unit in the front two rows; Smeech unlocks at level 9. `BOARD_PRIO` itself stays the fielding order (`jhin, thresh, mel, vladimir, nasus, ksante, galio, lucian, smeech`); `boardPrefer()` and board selection do not read `STRIP_ORDER`.

**Front line** (`FRONT`): unit ids that play on row 0. Everyone else is backline.

`thresh, nasus, ksante, galio` (unchanged). At level 8 and above, while Vladimir is not owned, only one front unit plays row 0 and the other melee units play row 2; §7 computes positions from the fielded units and says when that applies.

**3★ roll targets** (`STAR3`). Ids to roll to 3★, in roll priority. `none` if this is not a reroll comp.

`none` (the roll targets at levels 8 and 9 are 2★ units, written in §9.)

**Who is on the board at each level** once owned. “Flex” means the next ids in fielding order that fit the cap. State who to drop when the cap is tight.

| Level | Field these ids (in order) | Drop / bench when over cap |
|---|---|---|
| 4 | jhin, thresh, nasus, renata, katarina, samira, then flex (mel, ksante) | none for the first four owned; bench ksante, mel first |
| 5 | jhin, thresh, nasus, renata, katarina, samira, mel, ksante (first five owned) | bench ksante, mel first |
| 6 | jhin, thresh, nasus, renata, katarina, samira, mel, ksante, lucian, galio (first six owned) | bench galio, lucian first, then the early bodies renata, katarina, samira once Thresh is owned |
| 7 | jhin, thresh, mel, nasus, ksante, galio, lucian (first seven owned; vladimir is not unlocked yet) | bench renata, katarina, samira first; bench lucian before galio |
| 8 | jhin, thresh, mel, vladimir, nasus, ksante, galio, lucian | if Vladimir is not owned, field the first owned of smeech, renata, katarina, samira in his slot; bench that flex unit first when he arrives |
| 9 | jhin, thresh, mel, vladimir, nasus, ksante, galio, lucian, smeech | if Smeech is not owned, field missfortune while Smeech is still locked, otherwise rell; bench that flex unit first when Smeech arrives |
| 10 | jhin, thresh, mel, vladimir, nasus, ksante, galio, lucian, smeech, then flex | the 10th slot is flex: rell, then missfortune; bench it first. No source recommends level 10 (§9). |

**Target traits** (`targetTraits`). `need` is the breakpoint this comp plays toward, not the trait’s maximum.

| Trait name | Count these unit ids | need |
|---|---|---|
| Classical | jhin, thresh, vladimir, nasus, katarina, renata, samira | 4 |
| Jazz | lucian, galio, smeech | 3 |
| Encore | jhin, lucian | 2 |
| Bodyguard | nasus, ksante | 2 |
| Frontman | galio, thresh | 2 |
| Arcanist | mel, vladimir | 2 |

(Classical, Encore, Bodyguard and Frontman are the current four rows. Jazz and Arcanist are added: MetaTFT cluster 430000 lists Jazz at its second breakpoint (3 with Smeech) and Arcanist at its first (2) on the nine-unit board.)

**New unit → board (first obtained).** Assumption (the request read "when new units are obtained for the first time, add them to the board and/or remove a unit from the board; state that in actions until the next stage/round"): when a unit's stars go from 0 to 1 or more for the first time in the game, ACTIONS tells the player what to do with the board for the rest of that round.

- **State.** The game state records `acquired[unitId] = stage` (the full `st.stage` round string, e.g. `3-2`) at that moment. It is written once per unit and never overwritten (selling and re-buying keeps the first stage), cleared by RESET, optional (absent in older saves and in game files without it, which means no lines), persisted in the save and the game-file `@snapshot`, and written only because Jazz Jhin registers `tracksAcquisition: true`. No other strategy reads or writes it.
- **Decision** reuses `suggestPositions` / `selectForBoard` (`boardPrefer` priority, `boardCap`), the same selection the UPDATE button and `placementNotes` use. The unit is "wanted" when that layout fields it; a fielded unit is "dropped" when that layout does not field it.
- **Lines** (both ACTIONS, board bucket, before the item lines): `PLACE <Unit> on the board` when the unit is wanted and not on the hex board, with the target cell as the reason (`row R, column C`); and, only while such a PLACE is pending, `BENCH <Other>` for every fielded unit the layout drops, with the reason `<Unit> takes the slot`. A newly obtained unit that is not wanted (board full, lower priority) gets no line. `BENCH <Name>` is the existing `placementNotes` text; the new reason is the only addition.
- **Boundary.** The lines show while `st.acquired[unit] === st.stage` (equality of the full round string) and disappear automatically when the stage string changes, even if the player did nothing. They also disappear as soon as the unit is on the hex board (PLACE) or the unit to drop is off it (BENCH), whichever comes first. A plain `BENCH <Name>` from `placementNotes` (a fielded unit the layout drops) still shows for as long as it is true, as it always did.

---

## 4. Items

Use item ids from the appendix, not display names.

**Holder order** (`ITEM_PRIO`). Who receives the next craft or completed item. This list does not decide who is fielded.

`jhin, thresh, vladimir, mel, nasus, ksante, galio` (the current order was jhin, thresh, mel, vladimir, nasus, ksante, galio; Vladimir and Mel are swapped, see Appendix C).

**Primary holders**: fill each of these to 3 completed items before leftover holders get a craft.

`jhin, thresh`

**Leftover holders**: receive items only under the rule in the algorithm below.

`vladimir, mel, nasus, ksante, galio`

**Tanks** (`TANK_IDS`) and **carries** (`CARRY_IDS`). A unit may be in neither (tempo / trait bot).

| Tanks | Carries | Early / tempo carry (`EARLY_CARRY`) |
|---|---|---|
| thresh, nasus, ksante, galio | jhin, vladimir, mel | samira, katarina |

(`CARRY_IDS` was `jhin` alone; Vladimir and Mel are added so AP items route to them. `EARLY_CARRY` is unchanged except the order: Samira first, because TFT Academy slams Jhin's items on Samira.)

**Damage item ids** (follow the damage holder line):

`ie, lw, db, gs, flail, rb, blue, morello, shojin, void, jg, dcap, arch`

**Tank item ids** (follow the tank holder line):

`gargoyle, visage, crown, warmog, steadfast, claw`

**Best-in-slot** (`BIS`). Up to 3 items that should be worn, in slam order. Extra ids after the third are fallbacks once the core is done. Repeat an id when duplicates are allowed (example: `gargoyle, gargoyle`).

| Unit id | Core (slot order) | Fallbacks | Duplicates allowed |
|---|---|---|---|
| jhin | ie, lw, db | flail, gs, rb | no |
| thresh | gargoyle, visage, crown | warmog, steadfast, claw | no |
| vladimir | blue, morello | jg, dcap, arch, void | no |
| mel | morello, shojin, void | blue | no |
| nasus | gargoyle, warmog, visage | crown, steadfast, claw | no |
| ksante | gargoyle, warmog, visage | crown, steadfast, claw | no |
| galio | gargoyle, warmog, visage | crown, steadfast, claw | no |
| samira | ie, lw | rb, gs, db | no |
| katarina | ie, lw | gs, db, rb | no |

(Vladimir has two core items on purpose: his third slot is the Slayer Emblem when one is owned, §6; without it the first fallback is crafted.)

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
1. Only units that are owned and on the board may hold a craft or a completed item. Thresh, Vladimir and Galio count only after they are owned. Lucian, Smeech, Rell and Miss Fortune never hold an item. Katarina, Samira and Nasus hold items only as temporary holders (rule 9).
2. Holder priority is jhin, thresh, vladimir, mel, nasus, ksante, galio. Ties between two holders that both lack the item break by that order (earlier id wins). A holder that already wears the item id is skipped.
3. Fill each primary holder (jhin, thresh) to 3 completed items, in that order, before a leftover holder gets a craft. Leftover holders (vladimir, mel, nasus, ksante, galio) receive an item only when every owned primary holder of the same line (damage for jhin, tank for thresh) is at 3 items, or when no owned primary holder of that line can use the item (it is in none of their core or fallback lists, or all of them already wear that id). Because AP items are in no primary holder's list, AP items go straight to Vladimir, then Mel, as soon as either is owned.
4. Damage items (the damage list in this section) go to jhin, vladimir, mel (and samira or katarina as temporary holders). Tank items (the tank list) go to thresh, nasus, ksante, galio. A damage item is never placed on a tank-line unit, and a tank item is never placed on jhin, vladimir, mel, samira or katarina.
5. Craft a missing core item of the first holder in rule 2 order that is missing it. When no owned holder is missing a core item, craft a fallback item for the first holder missing a fallback. When neither exists, hold the components on the bench; do not craft a finished item that no owned holder lists.
6. No duplicate copies on one unit. A different unit may hold its own copy of the same id (for example gargoyle on thresh and on nasus, morello on vladimir and on mel). Max copies of each id per unit: 1.
7. A MOVE needs Reforger >= 1 and is allowed only if all of these hold: the item is in the target's core or fallback list; the target is strictly higher in the rule 2 order than the source, or the source does not list the item; the target does not already wear the item. Items never move off jhin or thresh onto a lower holder. Placed components count as items for this rule. No MOVE is ever recommended back to the unit it just left.
8. If Jhin is only on the bench, treat him as the first holder anyway: PLACE him (field him) before any item goes to a lower holder, and do not craft Jhin's items onto another unit except the temporary holders in rule 9. The same holds for Thresh and tank items.
9. Before Jhin is owned, damage items that are in Jhin's core or fallback list go to Samira (if owned and on the board), otherwise Katarina. Before Thresh is owned, tank items go to Nasus. When Jhin (or Thresh) is owned and Reforger >= 1, MOVE the item from the temporary holder to him if it is in his core or fallback list. Owning him is enough (he always ranks first on the suggested board, so the board gate never hides the move; the source unit may even be benched). One clickable MOVE per available Reforger, in priority order (holder order, then the item's rank in the target's core list: Jhin gets ie, lw, db in that order); a holder may take several moves in one pass up to its free slots. Every move the Reforger count cannot pay for (Reforger 0, or fewer Reforgers than moves) is advised as a non-clickable STRATEGY line instead (§10); the item stays where it is until the player has the Reforger. Temp-to-temp shuffles (Katarina onto Samira) are never advised without a Reforger. Katarina, Samira and Nasus never receive a second item while a higher owned holder still lacks that id. AP items have no temporary holder: hold the components until Mel or Vladimir is owned.
10. Never recommend PLACE and then REMOVE of the same item on the same unit, never recommend two MOVEs of one item in a row, and never put an item on nasus, samira or katarina when jhin (damage) or thresh (tank) is owned and lacks that id.
```

**Completed-item mistakes** the ACTIONS list must correct (wrong holder, missing BiS, item on a sell unit). One rule per line, or `none`.

`A damage item sits on thresh, nasus, ksante, galio, lucian, smeech, rell or missfortune while a damage holder could use it: MOVE it (needs Reforger >= 1).`
`A tank item sits on jhin, vladimir, mel, samira or katarina while thresh, nasus, ksante or galio could use it: MOVE it (needs Reforger >= 1).`
`An item sits on nasus, samira or katarina while jhin (damage) or thresh (tank) is owned and lists that item: MOVE it (needs Reforger >= 1).`
`Jhin lacks a core item (ie, lw, db) while another unit wears that id and Reforger >= 1: MOVE it onto Jhin.`
`The same, but the player has no Reforger left for it (Reforger 0, or more moves than Reforgers): STRATEGY: Move <item> and <item> from <unit> to <unit> as soon as you get a Reforger (another Reforger when at least one is in hand). One line per source and destination, never clickable, never starting with MOVE, and gone as soon as the items are on the real holder. The same applies to Thresh and tank items worn by Nasus.`
`The same item id is worn twice on one unit: no MOVE advice; list it as a mistake only.`

---

## 5. Components

**Loose components that follow the tank line** (`TANK_COMP_IDS`). Other components follow the damage line. Ids: `sword` `bow` `rod` `tear` `vest` `cloak` `belt` `gloves` `spatula` `pan`.

`vest, cloak, belt` (Gargoyle Stoneplate is vest + cloak, Spirit Visage is belt + tear, Crownguard is rod + vest. `tear` and `rod` stay on the damage line because Blue Buff, Void Staff, Shojin and Morellonomicon need them. A belt and a rod sitting together on the bench are crafted into Morellonomicon for Vladimir or Mel when one of them is owned.)

**Auto-combine rule.** Never advise placing two components that auto-combine into an unintended item on the same unit. In TFT two components on one unit merge into whatever item they make (Recurve Bow + Needlessly Large Rod = Guinsoo's Rageblade, not Last Whisper). A component is never PLACEd (or MOVEd) onto a unit whose worn components, or components already advised for it in the same ACTIONS pass, form a craftable pair with it. The next eligible holder is used instead; with none, no PLACE is emitted and the component stays on the bench. An intended pair is covered by the COMBINE line, never by PLACE (a bow worn by Samira plus gloves on the bench is the Last Whisper COMBINE). The pair lookup lives in the shared `set19AutoCombine` helper (`src/sets/19/auto-combine.ts`), also used by Hyperpop Reroll and Ionic Spark.

**Bench accounting rule.** Every component on the bench or loot strip (and every finished item or emblem on the loot strip) is accounted for in the advice: either a PLACE / COMBINE / MOVE line references it, or an explicit `HOLD <name> on bench (<reason>)` line explains why it stays benched. HOLD lines classify as STRATEGY (never ACTIONS), one per distinct component or item id, and disappear when every copy on the bench is covered by a PLACE / COMBINE line or has left the bench. A PLACE / COMBINE line covers **one copy** of each piece it names; a second copy of the same id on the bench is not covered and keeps its HOLD line, with the reason starting `extra copy — `. Components and finished items are read from the same bench: a component that sits on the loot strip (mis-sectioned saved state) is treated as a bench component, exactly like one in the component bag (`normalizeBench`).

The HOLD reason says **what the piece is held for**, then what blocks it: `for <Item> on <Unit> — <blocker>`, for example `HOLD Negatron Cloak on bench (for Gargoyle Stoneplate on Nasus — Nasus holds Needlessly Large Rod, would auto-combine into Ionic Spark)`. The target is the first holder, in holder order, whose BiS list still uses the piece and who does not wear that item yet; an owned holder with a free slot wins, then a holder who is not on the board yet, then a full holder. Blockers: `no unit that can carry items is on your board yet`, `waiting for Thresh`, `Thresh is not on your board yet`, `Nasus has no free slot`, `Nasus already has <item>`, `Nasus holds Needlessly Large Rod, would auto-combine into Ionic Spark`, and the generic fallback `no valid holder yet — keep it for the next BiS item`. A piece with no use on this board says so: `no use yet — no BiS item for your current holders uses it`, `no use yet — no holder on your board lists it as BiS`, `no use yet — this comp only uses the Slayer Emblem, keep the <Emblem> for another comp`, `no use yet — this comp's artifact plan is Gold Collector or Fishbones on Jhin`. The Slayer Emblem reason is `for Slayer Emblem on Jhin — Jhin takes it once he wears Infinity Edge + Last Whisper (or Vladimir with Blue Buff + Morellonomicon)`. A MOVE line is still never produced without a Reforger and the auto-combine guard still applies, so a piece that would need either stays HOLD.

**Carousel / armory / augment component pick.** Who is scored, in what order, and whether a unit counts only when owned. State the primary build versus fallbacks if they differ from §4 BiS.

`Score holders in this order: jhin, thresh, vladimir, mel, using only their core items from §4 (fallbacks score only after every core item of every counted holder is covered or impossible). Jhin always counts, owned or not (his items are built early on Samira or Katarina). Thresh counts only after he is owned, except that his Gargoyle Stoneplate components (vest, cloak) always count because Nasus wears the first Gargoyle. Vladimir and Mel count only after they are owned. A holder at 3 items counts for nothing. The pick is recomputed from the live state on every update, so it changes as the game goes on. Components on the bench, on the loot strip, or worn on any unit count as in hand: a recipe with one half in hand ranks its other half first, and a recipe with both halves in hand needs nothing. An item already worn by the holder, sitting finished on the loot strip, or worn by that holder's temporary holder (Samira or Katarina for Jhin, Nasus for Thresh) counts as covered, the last only while the holder is not owned or a Reforger is available to move it. Level and gold do not change the pick. Rank by holder order, then slot order, then this fixed component order: sword, gloves, bow, vest, cloak, belt, tear, rod. With nothing owned the order is therefore: B.F. Sword, Sparring Gloves, Recurve Bow, Chain Vest, Negatron Cloak. Return only components that score above 0, at most 5. (TFT Academy's carousel preference for this comp is Gargoyle Stoneplate, B.F. Sword, Sparring Gloves, Recurve Bow; the order above is the closest component form of it.)`

**Components to hold uncrafted** (example: Spatula + Tear until a stage). Or `none`.

`none`

### 5b. GUIDANCE (STRATEGY panel: Components and Items icon rows)

Implemented by `guidanceNeeds` and `preferredComponentIds` in `jhin.ts` plus the shared ranking in `src/logic/guidance.ts` (see `req/strategy-template.md` §5b). Recomputed from the live state on every update.

**Holder priority list:** `jhin, thresh, vladimir, mel` (the §5 pick order; Jhin and the Gargoyle Stoneplate (`gargoyle`) of Thresh always count, the rest only once owned).

| Holder unit id | Tier 0 (slot order) | Tier 1 (fallbacks) | Always live? |
|---|---|---|---|
| jhin | ie, lw, db | flail, gs, rb | yes (counted owned or not; an item worn by Samira / Katarina counts as covered) |
| thresh | gargoyle, visage, crown | warmog, steadfast, claw | `gargoyle` only; the rest once Thresh is owned |
| vladimir | blue, morello | jg, dcap, arch, void | once owned |
| mel | morello, shojin, void | blue | once owned |

**Generic tier-2 override:** `default`.

---

## 6. Emblems and artifacts

**Emblems.** For each emblem id this comp cares about: who wears it, who must not wear it, and whether it counts as a trait stack. Emblems not listed are skipped (left on the bench, no PLACE advice). `none` if this comp ignores emblems.

| Emblem id | Holder unit ids, in order | Does not go on | Trait effect |
|---|---|---|---|
| s19-slayer | jhin, vladimir | thresh, nasus, ksante, galio, mel, lucian, smeech, samira, katarina | Adds one Slayer unit (Slayer 2 together with Smeech or Katarina). Not a target trait, no trait stack to chase. It takes the holder's third item slot. |

Emblem rule: PLACE the Slayer Emblem only when it is already a finished emblem on the bench. Put it on Jhin only when Jhin already wears `ie` and `lw`; otherwise on Vladimir only when Vladimir already wears `blue` and `morello`; otherwise leave it on the bench with a HOLD line (see the Bench accounting rule in §5). Never spend Spatula or Pan components to craft an emblem for this comp. All other emblems are skipped, including the Classical Emblem: TFT Academy names it this comp's "main item" but no source says who wears it.

**Artifacts** (ARTIFACT callout). Best first. `icon` is a path such as `../assets/artifact-generic.png`. `none` if this comp has no artifact column.

| Name | Icon path | Holder display name | Note (one sentence) |
|---|---|---|---|
| Gold Collector | ../assets/artifact-generic.png | Jhin | Raw tactics.tools values: 0.4 attack damage, 0.2 crit chance, 0.12 execute threshold and a 0.33 gold drop chance. |
| Fishbones | ../assets/artifact-generic.png | Jhin | Raw tactics.tools values: 1.25 attack speed, 0.25 attack damage and 2 extra attack range. |

(Both are TFT Academy's alternative Jhin builds. Gold Collector got worse in patch 19.1c per tft.ninja. No source gives a ranked order beyond TFT Academy listing Gold Collector first.)

---

## 7. Positions

Board is 4 rows by 7 columns. Coordinates are `[row, col]`. Row `0` is the front (the FRONT label). Row `3` is the back. Columns `0`–`6` run left to right.

**Positions are computed, not looked up.** `suggestPositions` works out every hex from what is on the board right now: which units are fielded (after the existing `selectForBoard` cut), the level, whether Vladimir is owned, and who holds items. There is no end-game layout table; a level 4 board is never drawn as an end-game board with gaps.

**Range data.** `UnitDef.range` (optional) is filled for every Set 19 unit in `src/sets/19/set.ts`. Source: LoL Wiki "TFT:List of champions/Base statistics/Set 19" (Range column, 1★ row), cross-checked against tft.tools and tft.ninja for Katarina (1), Samira (4) and Renata (4). Strategy units: jhin 5, mel 4, vladimir 2, lucian 4, rell 1, thresh 1, nasus 1, ksante 1, galio 1, missfortune 4, katarina 1, smeech 1, samira 4, renata 4.

**Roles** (derived from `range`, not a second list):

- Front group: range ≤ 1 (thresh, nasus, ksante, galio, rell, katarina, smeech). Order: `TANK_PRIO` = thresh, nasus, ksante, galio, rell; then katarina, smeech; then any other melee by unit id.
- Back group: range ≥ 2 (jhin, mel, vladimir, lucian, samira, renata, missfortune). Vladimir is range 2 but is a back-row caster in this comp. Order: `RANGED_PRIO` = jhin, mel, vladimir, lucian, samira, renata, missfortune; then any other by unit id. A unit with no `range` is back group.
- A melee unit is never placed in row 3 and a ranged unit is never placed in row 0 (Jhin never leaves the back row is the special case). A melee unit holding items (Katarina with Infinity Edge) still plays front.

**Algorithm** (columns: `FRONT_COLS` = 3, 4, 2, 5, 1, 6, 0 centre-out with no gaps; `BACK_COLS` = 6, 5, 4, 3, 2, 1, 0 right corner first):

1. Split the selected units into the two groups and sort each as above.
2. Quest rule. Active when `st` is set, level ≥ 8 and Vladimir is not owned (`stars.vladimir` is 0 or missing). Active: the first front unit takes `[0,3]`; every other front unit goes to row 2 in `FRONT_COLS` order; nothing else is in rows 0–1. Not active (level below 8, Vladimir owned, or no state): the front group fills row 0 in `FRONT_COLS` order and overflows into row 1.
3. Back group. The carry is Jhin if selected; otherwise the back unit holding the most damage items (ties in `RANGED_PRIO` order, so Samira beats Renata); with no state, the first by `RANGED_PRIO`. The carry takes `[3,6]`; the rest follow in `RANGED_PRIO` order along row 3 in `BACK_COLS` order (`[3,5]`, `[3,4]`, …). If row 3 is full, overflow into free hexes of row 2 in `FRONT_COLS` order.
4. Deterministic. The result depends only on the set of selected unit ids, the level (through the quest rule and the board cap), Vladimir ownership, and (only when Jhin is absent) damage item holders. It ignores input order, current hexes and call history. Front units are ordered by role priority, never by cost or stars, so adding a unit moves only the units after it in its group.

`placementNotes` keeps the note texts: a back-group unit in row 0 gives `MOVE <Name> to the back row`; a front-group unit in row 3 gives `MOVE <Name> to the front row`; any other unit off its computed hex gives `MOVE <Name> to row R, column C`.
---

## 8. Unlocks

Quest text the player must finish before the unit is in the shop. The coach does not track combat counters it cannot see; it shows the instruction until the unit is owned, then drops the line. If the coach *can* see the condition (stars, items, level, stage), say so and give both the locked sentence and the unlocked sentence.

| Unit id | Visible in coach state? | ORDER line while locked | ORDER line once the visible condition is met | Drop the line when |
|---|---|---|---|---|
| thresh | no | Unlock Thresh: keep Classical active until enemies have spent 275 seconds Captivated; itemize him as soon as he arrives. | none | owned |
| galio | no | Unlock Galio: at level 7, have enough Bodyguard, Frontman or Juggernaut traits active. | none | owned |
| vladimir | no | Unlock Vladimir: at level 8, fight once with only 1 champion in your front two rows. | none | owned |
| smeech | no | Unlock Smeech: at level 9, have 9 or more non-unique traits active; field Miss Fortune with Lucian for one combat, then swap in Smeech. | none | owned |
| samira | no | none (no ORDER line; her quest is two items on a Classical, Renegade or Trickshot unit) | none | owned |

(The Thresh, Vladimir and Smeech conditions are from tft.ninja and TFT Flow as recorded in this repo's notes. Smeech's trait count was 8 on tft.ninja's Nov 23 files and 9 after a PBE patch per TFT Flow; the in-game text wins for every row.)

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
| 4 | 2-1 | always | save toward the next interest step (up to 50) after leveling | none | roll |
| 5 | 2-5 | always | save toward the next interest step (up to 50) after leveling | none | roll |
| 6 | 3-2 | always | save toward the next interest step (up to 50) after leveling | none | roll |
| 7 | 3-7 | always | stabilize: stay above 20 gold until ready to level, then level | none | level below 20 gold left unless bleeding or 3 or fewer players remain |
| 8 | 4-2 | always (TFT Academy: 4-1 or 4-2 with Thresh unlocked) | stay above 20 gold until ready to level; at level 8 roll for 2★ Jhin and Thresh and stop below 10 gold | none | level to 9 while Jhin or Thresh is not 2★ |
| 9 | none (no stage gate; level as soon as the condition holds) | Jhin and Thresh are 2★ (Thresh is only required once he is owned; Mel 2★ is not required) | buy XP when gold covers it; then roll for 2★ Jhin, Thresh and Vladimir and stop below 10 gold | none | level to 9 while Jhin is not 2★, or while Thresh is owned and not 2★ |
| 10 | none | never | none | none | level to 10 (no source recommends it) |

**ORDER lines.** Exact text, in display order. The UI strips a leading `ORDER:` and numbers the rest. A line disappears when its “hide when” condition is true. Sub-bullets under one step use a parent line plus child lines. ORDER lines without a header/sub-list shape render as one inline line (e.g. `Unlock Galio: at level 7, …` is a single wrapped line, never split at the unit name or colon).

| # | Exact text (no `ORDER:` prefix) | Show while | Hide when |
|---|---|---|---|
| 1 | `Leveling:` header plus one sub-line per level still ahead of the player (up to four; see “Step 1 shape” below) | at least one of levels 4, 5, 6, 7 is above the player's level (level is 6 or lower) | level is 7 or higher (no sub-lines left) |
| 2 | `Slam:` header plus two sub-lines (see below) | Jhin is not owned or Thresh is not owned, and level is 6 or lower | Jhin and Thresh are both owned, or level is 7 or higher |
| 3 | Unlock Thresh: keep Classical active until enemies have spent 275 seconds Captivated; itemize him as soon as he arrives. | Thresh is not owned and stage is 2-5 or later | Thresh is owned |
| 4 | Unlock Galio: at level 7, have enough Bodyguard, Frontman or Juggernaut traits active. | Galio is not owned and level is 6 or higher | Galio is owned |
| 5 | Level to 8 at 4-2, then roll for 2★ Jhin and Thresh. | level is 7 or higher | level is 9 or higher, or level is 8 and Jhin and Thresh are both 2★ |
| 6 | Unlock Vladimir: at level 8, fight once with only 1 champion in your front two rows. | Vladimir is not owned and level is 8 or higher | Vladimir is owned |
| 7 | Level to 9 once Jhin and Thresh are 2★. | level is 8 | level is 9 or higher |
| 8 | Unlock Smeech: at level 9, have 9 or more non-unique traits active; field Miss Fortune with Lucian for one combat, then swap in Smeech. | Smeech is not owned and level is 9 or higher | Smeech is owned |

**Step 1 shape.** A header followed by up to four indented sub-lines, one per level still ahead of the player (emitted as `ORDER: Leveling:` then `\n- <line>` per sub-line; the same header-plus-sub-list form as step 2). Plain text, no icons. Shown here for a level 3 player (all four sub-lines):

```
Leveling:
    Level 4 at 2-1 — natural XP
    Level 5 at 2-5 — buy XP (~4 gold)
    Level 6 at 3-2 — buy XP (~12 gold)
    Level 7 at 3-7 — buy XP (~24 gold)
```

- A sub-line is dropped once the player is at or above its target level (current level ≥ the sub-line's level). The text is a pure function of the current level, so it updates as soon as the level changes:

| Player level | Sub-lines shown |
|---|---|
| 3 (or missing/invalid, which counts as 3) | Level 4, Level 5, Level 6, Level 7 |
| 4 | Level 5, Level 6, Level 7 |
| 5 | Level 6, Level 7 |
| 6 | Level 7 |
| 7 or higher | none — the whole `Leveling:` step is omitted |

- Remaining sub-lines keep their wording and `~N gold` figures exactly as in the table below (the extra gold stays relative to the previous milestone of the full level 3 plan, even when earlier sub-lines are no longer shown); the figures are not recomputed from the player's current level.
- The UI numbers the ORDER steps automatically (an ordered list), so the next remaining step takes the number automatically when this step is omitted.
- `natural XP` means the level arrives from the 2 XP per round alone by the start of that round; `buy XP (~N gold)` means a shortfall that needs bought XP, and N is the extra gold over the previous bullet (cumulative total: 4, 16, 40 gold).
- How it is computed (the repo's own economy model, no XP augments, `cheapLevels` off): `XP_TO_NEXT` from level 3 is 6 / 10 / 20 / 36, so reaching level 4 / 5 / 6 / 7 needs 6 / 16 / 36 / 72 total XP. The app's earliest tracked state is level 3 with 0 XP at 1-2, stage 1 contributes 1-2, 1-3 and 1-4 (3 rounds) and each later stage has 7 rounds; every round adds 2 XP. XP bought comes in 4 XP for 4 gold.

| Level | At | XP needed (total) | Natural XP at that round | Deficit | Gold (cumulative → extra) |
|---|---|---|---|---|---|
| 4 | 2-1 | 6 | 6 | 0 | 0 → natural XP |
| 5 | 2-5 | 16 | 14 | 2 (one 4 XP buy) | 4 → ~4 |
| 6 | 3-2 | 36 | 22 | 14 (four buys) | 16 → ~12 |
| 7 | 3-7 | 72 | 32 | 40 (ten buys) | 40 → ~24 |

- The wording is fixed text (it assumes the numbers above); it does not change with the player's current XP or the `cheapLevels` option.
- If the game actually grants the first XP a round later (level 3 reached at 1-3 instead of 1-2), level 4 at 2-1 would also need one 4 XP buy; the repo's start state (level 3, 0 XP at the earliest stage 1-2) is what this step follows.

**Step 2 shape.** The step is a header followed by two indented sub-lines (the emitted text is `ORDER: Slam:` then `\n- <line>` per sub-line, the same header-plus-sub-list form the UI renders as a nested list):

```
Slam:
    Infinity Edge + Last Whisper on Samira or Katarina
    Gargoyle Stoneplate on Nasus
```

- Sub-line 1: the two items joined with ` + `, then `on`, then the units joined with ` or `.
- Sub-line 2: the single item, then `on Nasus`.
- Item references render as icons only (the name stays in the tooltip, never as visible text); unit names render as text.
- The step still files under the ORDER callout (the first line starts with `ORDER:`), and no sub-line is ever empty.
- **Unit ownership colors (display-only, `orderSlamUnitOwnership`):** every unit name in the Slam sub-lines (Samira, Katarina, Nasus) renders green (`strong.own`, `--unit-own`) when the player owns that unit (`stars[id] > 0`, same as `owns()`) and red (`strong.miss`, `--unit-miss`) when not. The color is chosen at render time from live state (the action text never carries ownership, so text and golden snapshots are unchanged) and follows add/remove immediately. Color is not the only cue: each name has `title` and `aria-label` of `<Unit> — owned` / `<Unit> — not owned`. Unit names in every other ORDER line and every other strategy are not recolored.

**ACTIONS component icons (Jhin only, `actionCompIconsOnly`):** in the ACTIONS section, component references (PLACE / MOVE / COMBINE lines and the `REMOVE <component> from <unit>` line that precedes a COMBINE taking a component off another unit, see `req/site-requirements.md`) render as the component icon only (name in the tooltip and the icon/button `aria-label`, never as visible text). The verb, unit names, completed item names (e.g. Last Whisper) and the reason stay as text; the action `text`/`aria-label` keep full names. Other strategies are unchanged.

**ORDER lines the player may hide** with the optional-steps toggle (`hideableOrderPatterns`). Substring or regex source, or `none`.

`Unlock Galio|Unlock Smeech`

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

`GUIDANCE`, `PLAY` and `Unlock <Unit>` are structured STRATEGY bullets (shared encoder / decoder; see `req/strategy-template.md` §10). Panel order: GUIDANCE first, then the strategy's lines in order, with `Unlock` bullets directly after PLAY.

**PLAY entries** (`DecideResult.play`):

| Condition | Unit id | Reason |
|---|---|---|
| this strategy is selected | jhin | Fast 8: roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★ |

**Unlock bullets** (`DecideResult.unlocks`): `none`. Thresh, Galio, Vladimir and Smeech stay in ORDER (§8, §9) as `ORDER: Unlock …` lines.

Write the exact sentence. Name the callout. Say when it appears and when it disappears.

| Callout | Exact sentence | Show when | Hide when |
|---|---|---|---|
| STRATEGY | PLAY (numbered sub-item) Jhin: Fast 8: roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★ | this strategy is selected | never |
| STRATEGY | BUILD Jhin: Infinity Edge, Last Whisper, Deathblade. | Jhin is owned and does not wear all three of ie, lw, db | Jhin wears all three, or Jhin is not owned |
| STRATEGY | BUILD Thresh: Gargoyle Stoneplate, Spirit Visage, Crownguard. | Thresh is owned and does not wear all three of gargoyle, visage, crown | Thresh wears all three, or Thresh is not owned |
| STRATEGY | BUILD Vladimir: Blue Buff, Morellonomicon. | Vladimir is owned and does not wear both blue and morello | Vladimir wears both, or Vladimir is not owned |
| STRATEGY | GUIDANCE: Components row (up to 5 component icons from §5 / §5b) and Items row (exactly 10 completed-item icons) | always (first STRATEGY bullet) | never; Components shows "Any component — builds are covered" when the §5 pick returns none |
| STRATEGY | SAVE to N gold. (N is the next interest step above current gold, at most 50; existing wording from `saveLine`) | level is 4, 5 or 6, the level gate from §9 has not been met yet, interest is not disabled and gold is below N | gold is N or more, or level is 7 or higher |
| STRATEGY | Do not buy XP to level 9 while Jhin or Thresh is not 2★. Roll at level 8. | level is 8 and Jhin is not owned or is 1★, or Thresh is owned and is 1★ | Jhin is 2★ and Thresh is 2★ (or not owned), or level is 9 or higher |
| STRATEGY | STRATEGY: Play 2 Classical ASAP (Katarina / Nasus) — need Classical active by 2-5 for a realistic Thresh unlock by 4-2 | fewer than 2 Classical units are owned (nasus, katarina, renata, samira, jhin, thresh, vladimir) and stage is before 3-1 | 2 or more Classical units are owned, or stage is 3-1 or later |
| STRATEGY | STRATEGY: Classical still off — buy Katarina / Nasus / Renata / Samira so Thresh can open | fewer than 2 Classical units are owned and stage is 3-1 or later but before 4-1 | 2 or more Classical units are owned, or stage is 4-1 or later |
| STRATEGY | STRATEGY: Rageblade is not ideal on Jhin but playable early for tempo — prefer IE / LW / DB | stage is 3-2 or later and Jhin does not wear all three of ie, lw, db | Jhin wears all three |
| STRATEGY | STRATEGY: Jazz Jhin opener is dead — switch to Ionic Spark or Hyperpop Reroll if you hold that opener | no Classical unit is owned and stage is 4-1 or later | any Classical unit is owned, or stage is before 4-1 |
| ACTIONS | ROLL for 2★ Jhin and Thresh. Stop below 10 gold. | level is 8, gold is above 10, and Jhin is not owned or is 1★, or Thresh is owned and is 1★ | Jhin and Thresh are 2★ (Thresh may be unowned), or gold is 10 or less |
| ACTIONS | ROLL for 2★ Jhin, Thresh and Vladimir. Stop below 10 gold. | level is 9, gold is above 10, and any of Jhin, Thresh, Vladimir is owned and 1★ | all owned ones of the three are 2★, or gold is 10 or less |
| ACTIONS | Stabilize — stay above 20 gold until ready to level | level is 6, stage is 3-7 or later, interest is not disabled, not bleeding, more than 3 players remain, and gold minus the XP cost to level 7 is below 20 gold and gold is below that cost plus 20 (existing wording and rule from `decide`) | the condition is false |
| ACTIONS | LEVEL up to N. Do not roll | the stage gate in §9 has been reached, level is below N, and XP needed is 0 (existing wording from `buyXpLine`) | level is N or higher |
| ACTIONS | BUY XP to level N (G gold). Do not roll | the stage gate in §9 has been reached, level is below N, and gold covers G (existing wording from `buyXpLine`) | level is N or higher |
| ACTIONS | PLACE <item name> on <unit name>. | §4 rules 1 to 5 name that holder for that item, or §6 names that holder for the emblem | the item is worn, or the holder is not on the board |
| ACTIONS | MOVE <item name> off <unit name> onto <unit name>. | §4 rule 7 allows it and a Reforger is available for it (at most one such line per Reforger in hand) | Reforger is 0, or the move would reverse the last MOVE |
| STRATEGY | STRATEGY: Move <item> and <item> from <unit> to <unit> as soon as you get a Reforger | §4 rule 7 allows the move onto a real holder (Jhin, Thresh, ...), the move has no Reforger to pay for it, and the unit named as target is owned | the items are already on the target, the target has no free slot, the target is not owned, or the target is only a temporary holder |
| ACTIONS | Play the board | level is 9 or higher and no roll line applies (existing wording) | a roll or level line applies |
| ACTIONS | PLACE <unit name> on the board (reason: row R, column C) | the unit was obtained for the first time this round (`acquired[unit]` equals the current stage), the §3 board layout fields it, and it is not on the hex board yet | the unit is on the hex board, the stage string changes, or the layout no longer fields it |
| ACTIONS | BENCH <unit name> (reason: <new unit> takes the slot) | the PLACE line above is showing and the §3 layout drops this fielded unit (board at cap, the new unit outranks it) | the unit is off the hex board, or the PLACE line is gone |

**ACTIONS priority** (top of the list first). Default used by current strategies: (1) HP / bleed (2) board mistakes (3) item mistakes (4) craft or place now (5) roll / level / econ (6) longer-term notes. Replace this list only if this comp needs a different order.

`Default: (1) HP / bleed (2) board mistakes (3) item mistakes (4) craft or place now (5) roll / level / econ (6) longer-term notes.`

**Guards.** Situations where the coach must stay silent or must not undo its own last line (PLACE then REMOVE of the same item, MOVE off the main carry onto a worse holder). One rule per line, or `none`.

`Never MOVE an item off Jhin or Thresh onto a lower holder in §4 holder order.`
`Never recommend a PLACE followed by a REMOVE of the same item on the same unit.`
`Never recommend two MOVEs of the same item in a row; the second would reverse the first.`
`Do not show any item advice for a unit that is not owned (Thresh, Vladimir, Galio, Smeech, Samira before their unlock).`
`Do not show the level 8 ROLL line while level is 9 or higher, and do not show the level 9 ROLL line while level is 8 or lower.`
`At 3 or fewer players the coach keeps its existing "N players left. Spend all gold" line and the ROLL lines above drop their 10-gold floor; while HP is below the bleed cut the HP line comes first and the 10-gold floor is dropped the same way.`
`The Vladimir quest positioning (one front unit, the rest in row 2) applies only at level 8 and above while Vladimir is not owned; the Vladimir unlock line is unchanged.`

---

## 11. Pivots

Pivots are STRATEGY text. The coach never changes the selected strategy by itself. The line tells the player which dropdown id to switch to.

These two pivots are the current `jhin.ts` `pivotReason` behaviour, kept as is except that the strategy name in the sentence changes from "Classical Jhin" to "Jazz Jhin". No other source gives a pivot target.

| Id | Show when all of these are true | Exact sentence (must start with `PIVOT`) | Switch dropdown to strategy id |
|---|---|---|---|
| ionic-spark | stage is 4-1 or later; none of nasus, katarina, renata, samira, jhin, thresh, vladimir is owned; and Annie is 2★ or Shyvana is owned or Shyvana wears at least one item | PIVOT to Ionic Spark: Jazz Jhin opener is dead (switch STRATEGY to Ionic Spark) | ionic |
| hyperpop-reroll | stage is 4-1 or later; none of nasus, katarina, renata, samira, jhin, thresh, vladimir is owned; the Ionic row above is not true; and Ziggs is 2★ or Kobuko is owned | PIVOT to Hyperpop Reroll: Jazz Jhin opener is dead (switch STRATEGY to Hyperpop Reroll) | hyperpop-reroll |

**Contested checkboxes.** `use` or `ignore`. If `use`, say which contested unit ids change the pivot or the board.

`ignore`

**When the opener is still alive** (pivot lines must stay hidden): 

`At least one Classical unit (nasus, katarina, renata, samira, jhin, thresh, vladimir) is owned, or stage is before 4-1.`

---

## 12. Augments

Ordered augment ids from the set catalog (`src/sets/<n>/augments.ts`), best first. Presence of this list turns on the AUGMENTS rail. `none` leaves the rail off for this strategy.

`swordsmith, swordsmith-ii, sword-overflow, classical-circlet, immortalized-in-theater, epic-rolldown, deadlier-blades, focused-fire, good-fourtune`

(The first eight are TFT Academy's list for this comp, in its order; it is not stated to be a ranking. `good-fourtune` is added from the Blitz Classical Jhin page recorded in this repo. Guides also say to take economy augments first; no ids are given for those.)

---

## 13. Acceptance cases

Each case is a board the implementer must lock in with a unit test. Give enough state to rebuild it (stage, level, gold, HP, players, stars, components, worn items, bench loot, hexes). Then the exact line that must appear, and any line that must not.

Existing tests in `tests/sets/19/strats/jhin.test.ts` that assert the old behaviour must be rewritten to match these cases: the "Classical Jhin" name assertion, "Fast 9 leveling", the Vladimir solo-front position test and the item-order test (see Appendix C).

### Case 1 — `first-slam-on-samira`

```text
set: set19
strategy: jhin
stage: 2-1
level: 4
gold: 10
hp: 100
players: 8
stars: nasus 1, samira 1, katarina 1
comps: sword, gloves
worn: none
bench: none
hexes: nasus [0,2], samira [3,2], katarina [3,1]
```

- Must show: `PLACE Infinity Edge on Samira.`
- Must not show: `PLACE Infinity Edge on Nasus.` and `PLACE Infinity Edge on Katarina.`
- Callout: ACTIONS

### Case 2 — `first-gargoyle-on-nasus`

```text
set: set19
strategy: jhin
stage: 2-1
level: 4
gold: 10
hp: 100
players: 8
stars: nasus 1, samira 1
comps: vest, cloak
worn: none
bench: none
hexes: nasus [0,2], samira [3,2]
```

- Must show: `PLACE Gargoyle Stoneplate on Nasus.`
- Must not show: `PLACE Gargoyle Stoneplate on Samira.`
- Callout: ACTIONS

### Case 3 — `move-ie-to-jhin`

```text
set: set19
strategy: jhin
stage: 3-2
level: 6
gold: 30
hp: 80
players: 7
stars: nasus 2, thresh 1, jhin 1, samira 2, mel 1, ksante 1
comps: none
worn: samira: ie
reforger: 1
bench: none
hexes: nasus [0,2], thresh [0,3], ksante [0,4], mel [3,5], jhin [3,6], samira [3,2]
```

- Must show: `MOVE Infinity Edge off Samira onto Jhin.`
- Must not show: `MOVE Infinity Edge off Jhin`
- Callout: ACTIONS

### Case 4 — `no-move-without-reforger`

```text
set: set19
strategy: jhin
stage: 3-2
level: 6
gold: 30
hp: 80
players: 7
stars: nasus 2, thresh 1, jhin 1, samira 2, mel 1, ksante 1
comps: none
worn: samira: ie
reforger: 0
bench: none
hexes: nasus [0,2], thresh [0,3], ksante [0,4], mel [3,5], jhin [3,6], samira [3,2]
```

- Must show: `BUILD Jhin: Infinity Edge, Last Whisper, Deathblade.`
- Must show: `STRATEGY: Move Infinity Edge from Samira to Jhin as soon as you get a Reforger` (non-clickable advisory)
- Must not show: any ACTIONS line of the form `MOVE <item> off <unit> onto <unit>` (no clickable MOVE without a Reforger)
- Callout: STRATEGY

### Case 4b — `advise-items-to-jhin-without-reforger`

```text
set: set19
strategy: jhin
stage: 2-1
level: 5
gold: 63
hp: 100
players: 8
stars: jhin 1, katarina 1, samira 1, nasus 1, renata 1, lucian 1, ksante 1, thresh 1, galio 1
comps: none
worn: samira: ie, lw; katarina: db; nasus: gargoyle
reforger: 0, then 1, then 2
bench: none
hexes: nasus [0,3], thresh [0,4], katarina [3,2], samira [3,3], jhin [3,4]
```

- Reforger 0 must show (STRATEGY, non-clickable): `STRATEGY: Move Infinity Edge and Last Whisper from Samira to Jhin as soon as you get a Reforger`, `STRATEGY: Move Deathblade from Katarina to Jhin as soon as you get a Reforger`, `STRATEGY: Move Gargoyle Stoneplate from Nasus to Thresh as soon as you get a Reforger`
- Reforger 1 must show: clickable `MOVE Infinity Edge off Samira onto Jhin`, and STRATEGY advisories (`... as soon as you get another Reforger`) for Last Whisper, Deathblade and the Gargoyle
- Reforger 2 must show: clickable `MOVE Infinity Edge off Samira onto Jhin` and `MOVE Last Whisper off Samira onto Jhin`; advisories for Deathblade and the Gargoyle
- Must not show: any advice when Jhin is not owned, when the items already sit on Jhin, or when Jhin has no free slot; never an advice to move items off Jhin or Thresh
- Callout: ACTIONS (clickable MOVEs) and STRATEGY (advisories)

### Case 5 — `no-move-off-jhin`

```text
set: set19
strategy: jhin
stage: 5-1
level: 8
gold: 30
hp: 70
players: 5
stars: jhin 2, thresh 2, mel 1, vladimir 1, nasus 2, ksante 2, galio 1, lucian 2
comps: none
worn: jhin: ie, lw, db; thresh: gargoyle; nasus: gargoyle
reforger: 3
bench: none
hexes: thresh [0,4], ksante [2,1], nasus [2,2], vladimir [2,3], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6]
```

- Must show: `BUILD Thresh: Gargoyle Stoneplate, Spirit Visage, Crownguard.`
- Must not show: `off Jhin` and `MOVE Gargoyle Stoneplate off Thresh`
- Callout: STRATEGY

### Case 6 — `ap-item-to-vladimir-first`

```text
set: set19
strategy: jhin
stage: 4-2
level: 8
gold: 15
hp: 75
players: 6
stars: jhin 1, thresh 1, mel 1, vladimir 1, nasus 2, ksante 1, galio 1, lucian 1
comps: belt, rod
worn: jhin: ie, lw, db; thresh: gargoyle, visage, crown
bench: none
hexes: thresh [0,4], ksante [2,1], nasus [2,2], vladimir [2,3], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6]
```

- Must show: `PLACE Morellonomicon on Vladimir.`
- Must not show: `PLACE Morellonomicon on Mel.`
- Callout: ACTIONS

### Case 7 — `level-gate-before`

```text
set: set19
strategy: jhin
stage: 3-5
level: 6
gold: 80
hp: 100
players: 8
stars: nasus 2, katarina 2, ksante 1, mel 1, lucian 1, galio 1
comps: none
worn: none
bench: none
hexes: galio [0,1], nasus [0,2], ksante [0,4], mel [3,5], lucian [3,4], katarina [3,2]
```

- Must show: the `ORDER` step `Leveling:` with only its Level 7 sub-line (the player is at level 6; see §9 “Step 1 shape”)
- Must not show: a line starting `BUY XP to level 7` and a line starting `LEVEL up to 7`
- Callout: ORDER

### Case 8 — `level-gate-after`

```text
set: set19
strategy: jhin
stage: 3-7
level: 6
gold: 80
hp: 100
players: 8
stars: nasus 2, katarina 2, ksante 1, mel 1, lucian 1, galio 1
comps: none
worn: none
bench: none
hexes: galio [0,1], nasus [0,2], ksante [0,4], mel [3,5], lucian [3,4], katarina [3,2]
```

- Must show: a line starting `BUY XP to level 7` (xp: 0 on the state)
- Must not show: any line starting `ROLL`
- Callout: ACTIONS

### Case 9 — `roll-at-8-fires`

```text
set: set19
strategy: jhin
stage: 4-2
level: 8
gold: 40
hp: 75
players: 6
stars: jhin 1, thresh 2, mel 1, vladimir 1, nasus 2, ksante 2, galio 1, lucian 1
comps: none
worn: jhin: ie, lw
bench: none
hexes: thresh [0,4], ksante [2,1], nasus [2,2], vladimir [2,3], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6]
```

- Must show: `ROLL for 2★ Jhin and Thresh. Stop below 10 gold.` and `Do not buy XP to level 9 while Jhin or Thresh is not 2★. Roll at level 8.`
- Must not show: `LEVEL up to 9` and `BUY XP to level 9`
- Callout: ACTIONS (ROLL), STRATEGY (Do not buy XP)

### Case 10 — `roll-at-8-stops`

```text
set: set19
strategy: jhin
stage: 4-3
level: 8
gold: 10
hp: 75
players: 6
stars: jhin 1, thresh 2, mel 1, vladimir 1, nasus 2, ksante 2, galio 1, lucian 1
comps: none
worn: jhin: ie, lw
bench: none
hexes: thresh [0,4], ksante [2,1], nasus [2,2], vladimir [2,3], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6]
```

- Must show: `Do not buy XP to level 9 while Jhin or Thresh is not 2★. Roll at level 8.`
- Must not show: `ROLL for 2★ Jhin and Thresh.`
- Callout: STRATEGY

### Case 11 — `level-9-gate-ready`

```text
set: set19
strategy: jhin
stage: 4-5
level: 8
gold: 100
hp: 70
players: 6
stars: jhin 2, thresh 2, mel 1, vladimir 1, nasus 2, ksante 2, galio 1, lucian 2
comps: none
worn: jhin: ie, lw, db; thresh: gargoyle, visage, crown
bench: none
hexes: thresh [0,4], ksante [2,1], nasus [2,2], vladimir [2,3], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6]
```

- Must show: `ORDER` line `Level to 9 once Jhin and Thresh are 2★.` and a line starting `BUY XP to level 9` (xp: 0 on the state)
- Must not show: `Do not buy XP to level 9` and `ROLL for 2★ Jhin and Thresh.`
- Callout: ORDER (and ACTIONS for BUY XP)

### Case 12 — `level-9-roll`

```text
set: set19
strategy: jhin
stage: 5-1
level: 9
gold: 50
hp: 60
players: 5
stars: jhin 2, thresh 2, mel 1, vladimir 1, nasus 2, ksante 2, galio 2, lucian 2, smeech 1
comps: none
worn: jhin: ie, lw, db; thresh: gargoyle, visage, crown
bench: none
hexes: thresh [0,4], ksante [2,1], nasus [2,2], vladimir [2,3], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6], smeech [2,5]
```

- Must show: `ROLL for 2★ Jhin, Thresh and Vladimir. Stop below 10 gold.`
- Must not show: `ROLL for 2★ Jhin and Thresh.` and any line starting `BUY XP to level 10`
- Callout: ACTIONS

### Case 13 — `quest-units-not-recommended-before-unlock`

```text
set: set19
strategy: jhin
stage: 2-5
level: 4
gold: 20
hp: 100
players: 8
stars: katarina 1
comps: sword, gloves
worn: none
bench: none
hexes: katarina [3,2]
```

- Must show: `STRATEGY: Play 2 Classical ASAP (Katarina / Nasus) — need Classical active by 2-5 for a realistic Thresh unlock by 4-2` and the `ORDER` line `Unlock Thresh: keep Classical active until enemies have spent 275 seconds Captivated; itemize him as soon as he arrives.`
- Must not show: a PLACE, MOVE or BUILD line naming Thresh, Vladimir, Smeech, Galio or Samira
- Callout: STRATEGY and ORDER

### Case 14 — `pivot-to-ionic-fires`

```text
set: set19
strategy: jhin
stage: 4-1
level: 6
gold: 30
hp: 60
players: 7
stars: annie 2, elise 1
comps: none
worn: none
bench: none
hexes: none
```

- Must show: `PIVOT to Ionic Spark: Jazz Jhin opener is dead (switch STRATEGY to Ionic Spark)` and `STRATEGY: Jazz Jhin opener is dead — switch to Ionic Spark or Hyperpop Reroll if you hold that opener`
- Must not show: `PIVOT to Hyperpop Reroll`
- Callout: STRATEGY

### Case 15 — `pivot-to-hyperpop-fires`

```text
set: set19
strategy: jhin
stage: 4-1
level: 6
gold: 30
hp: 60
players: 7
stars: ziggs 2, kobuko 1
comps: none
worn: none
bench: none
hexes: none
```

- Must show: `PIVOT to Hyperpop Reroll: Jazz Jhin opener is dead (switch STRATEGY to Hyperpop Reroll)`
- Must not show: `PIVOT to Ionic Spark`
- Callout: STRATEGY

### Case 16 — `pivot-stays-hidden`

```text
set: set19
strategy: jhin
stage: 4-1
level: 6
gold: 30
hp: 60
players: 7
stars: annie 2, nasus 1
comps: none
worn: none
bench: none
hexes: nasus [0,2]
```

- Must show: the `ORDER` step `Leveling:` with only its Level 7 sub-line (the player is at level 6; see §9 “Step 1 shape”)
- Must not show: any line starting `PIVOT` and the line `STRATEGY: Jazz Jhin opener is dead`
- Callout: ORDER

### Case 17 — `slayer-emblem-on-jhin`

```text
set: set19
strategy: jhin
stage: 4-2
level: 8
gold: 20
hp: 75
players: 6
stars: jhin 1, thresh 1, mel 1, nasus 2, ksante 1, galio 1, lucian 1, samira 1
comps: none
worn: jhin: ie, lw
bench: s19-slayer
hexes: thresh [0,4], ksante [2,1], nasus [2,2], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6], samira [3,2]
```

- Must show: `PLACE Slayer Emblem on Jhin.`
- Must not show: `PLACE Slayer Emblem on Thresh.` and `PLACE Deathblade on Jhin.`
- Callout: ACTIONS

### Case 18 — `smeech-unlock-line`

```text
set: set19
strategy: jhin
stage: 5-1
level: 9
gold: 40
hp: 60
players: 5
stars: jhin 2, thresh 2, mel 1, vladimir 2, nasus 2, ksante 2, galio 1, lucian 1
comps: none
worn: jhin: ie, lw, db; thresh: gargoyle, visage, crown
bench: none
hexes: thresh [0,4], ksante [2,1], nasus [2,2], vladimir [2,3], galio [2,4], mel [3,0], lucian [3,4], jhin [3,6]
```

- Must show: `ORDER` line `Unlock Smeech: at level 9, have 9 or more non-unique traits active; field Miss Fortune with Lucian for one combat, then swap in Smeech.`
- Must not show: a PLACE, MOVE or BUILD line naming Smeech
- Callout: ORDER

### Case 19 — `early-katarina-front`

```text
set: set19
strategy: jhin
stage: 2-1
level: 3
gold: 30
hp: 80
players: 6
stars: nasus 1, katarina 1, renata 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: nasus [0,3], katarina [0,4], renata [3,6].
- Must not show: Katarina in row 3.
- Callout: none (this is the positions result, not a callout)

### Case 20 — `samira-items-back`

```text
set: set19
strategy: jhin
stage: 3-2
level: 5
gold: 30
hp: 80
players: 6
stars: nasus 1, katarina 1, samira 1, renata 1
comps: none
worn: samira ie, lw
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: nasus [0,3], katarina [0,4], samira [3,6], renata [3,5].
- Callout: none (this is the positions result, not a callout)

### Case 21 — `level-6-mixed`

```text
set: set19
strategy: jhin
stage: 3-2
level: 6
gold: 30
hp: 80
players: 6
stars: jhin 1, thresh 1, nasus 1, mel 1, katarina 1, samira 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: thresh [0,3], nasus [0,4], katarina [0,2], jhin [3,6], mel [3,5], samira [3,4].
- Callout: none (this is the positions result, not a callout)

### Case 22 — `level-7-no-quest-rule`

```text
set: set19
strategy: jhin
stage: 3-7
level: 7
gold: 30
hp: 80
players: 6
stars: jhin 1, thresh 1, mel 1, nasus 1, ksante 1, galio 1, lucian 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: thresh [0,3], nasus [0,4], ksante [0,2], galio [0,5], jhin [3,6], mel [3,5], lucian [3,4].
- Must not show: Any unit in row 2.
- Callout: none (this is the positions result, not a callout)

### Case 23 — `level-8-quest-rule`

```text
set: set19
strategy: jhin
stage: 4-2
level: 8
gold: 30
hp: 80
players: 6
stars: jhin 1, thresh 1, mel 1, nasus 1, ksante 1, galio 1, lucian 1, katarina 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: thresh [0,3], nasus [2,3], ksante [2,4], galio [2,2], katarina [2,5], jhin [3,6], mel [3,5], lucian [3,4]; exactly one unit in rows 0-1.
- Callout: none (this is the positions result, not a callout)

### Case 24 — `level-8-seven-units`

```text
set: set19
strategy: jhin
stage: 4-2
level: 8
gold: 30
hp: 80
players: 6
stars: jhin 1, thresh 1, mel 1, nasus 1, ksante 1, galio 1, lucian 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: thresh [0,3], nasus [2,3], ksante [2,4], galio [2,2], jhin [3,6], mel [3,5], lucian [3,4].
- Must not show: Any unit other than Thresh in rows 0-1.
- Callout: none (this is the positions result, not a callout)

### Case 25 — `level-8-no-thresh`

```text
set: set19
strategy: jhin
stage: 4-2
level: 8
gold: 30
hp: 80
players: 6
stars: jhin 1, mel 1, nasus 1, ksante 1, galio 1, lucian 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: nasus [0,3] alone in rows 0-1, ksante [2,3], galio [2,4], jhin [3,6], mel [3,5], lucian [3,4].
- Callout: none (this is the positions result, not a callout)

### Case 26 — `level-8-vladimir-owned`

```text
set: set19
strategy: jhin
stage: 4-2
level: 8
gold: 30
hp: 80
players: 6
stars: jhin 1, thresh 1, mel 1, vladimir 1, nasus 1, ksante 1, galio 1, lucian 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: thresh [0,3], nasus [0,4], ksante [0,2], galio [0,5], jhin [3,6], mel [3,5], vladimir [3,4], lucian [3,3].
- Callout: none (this is the positions result, not a callout)

### Case 27 — `level-9-full-board`

```text
set: set19
strategy: jhin
stage: 5-1
level: 9
gold: 30
hp: 80
players: 6
stars: jhin 1, thresh 1, mel 1, vladimir 1, nasus 1, ksante 1, galio 1, lucian 1, smeech 1
comps: none
worn: none
bench: none
hexes: none (call suggestPositions on the owned units)
```

- Must show: thresh [0,3], nasus [0,4], ksante [0,2], galio [0,5], smeech [0,1], jhin [3,6], mel [3,5], vladimir [3,4], lucian [3,3].
- Callout: none (this is the positions result, not a callout)

### Case 28 — `positions-stable`

- Board: Case 21 (level 6). Must show: the same hexes when the input array is reversed, when the input hexes are scrambled, and on a second call. Adding `ksante` (level 7) leaves the back-group hexes (jhin, mel, samira) unchanged.
- Callout: none

### Case 29 — `role-rule`

- Boards: Cases 19 to 27 and a level 10 board with Rell. Must show: every unit with range 1 or less is in row 0, 1 or (quest rule only) 2, never row 3; every unit with range 2 or more is in row 3.
- Callout: none

### Case 30 — `placement-notes-melee-in-back`

- Board: level 4, nasus [0,3], katarina [3,2], renata [3,6]. Must show: `MOVE Katarina to the front row` and Katarina flagged in `bad`. With Katarina on [0,4] there is no MOVE note.
- Callout: none (placement note)

(Covered above: first item slam = Cases 1 and 2, wrong-holder MOVE = Cases 3 and 5, level gate before and after = Cases 7 and 8, roll gate = Cases 9, 10, 11 and 12, pivot that fires = Cases 14 and 15, pivot that stays hidden = Case 16, quest unit not recommended before unlock = Case 13, emblem = Case 17, unlock line = Case 18, computed positions = Cases 19 to 30.)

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
| §3 board, §4 holders, §7 hexes | `BOARD_PRIO`, `ITEM_PRIO`, `STAR3`, `FRONT`, `TANK_IDS`, `CARRY_IDS`, `targetTraits` |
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

**Why this comp, and the numbers.** MetaTFT comps_stats, cluster 430000 ("Virtuosos Jhin"; its nine units are exactly Galio, Jhin, K'Sante, Lucian, Mel, Nasus, Smeech, Thresh, Vladimir; levelling label Fast 8), pulled Dec 12 2026 on patch 19.1c:

| Filter | Games | Avg place | Top 4 | Wins | Play rate |
|---|---|---|---|---|---|
| Silver + Gold, last 3 days (the filter used for this spec) | 962,204 | 3.94 | 60.2% | 18.9% | 8.2% |
| Silver + Gold, last 1 day | 303,134 | 3.96 | 59.9% | 18.5% | 8.1% |
| Silver only | 265,101 | 3.81 | 62.3% | 21.4% | 6.5% |
| Gold only | 697,135 | 3.99 | 59.4% | 17.9% | 9.1% |
| Platinum | 404,306 | 4.15 | 56.2% | 15.5% | 10.7% |
| Diamond | 19,972 | 4.47 | 50.1% | 13.1% | 8.4% |
| All ranks, last 3 days | 1,585,014 | 4.01 | 58.8% | 17.9% | 8.6% |

Among Silver + Gold clusters with at least 2% play rate it has the best average place (next: cluster 430015 Ocean Song Ashe/Annie at 3.98, K/DA Ahri Alune at 4.07, Juggernaut Vayne Graves at 4.17). Play rate is games divided by all Silver + Gold games.

**From MetaTFT (comps_data, cluster 430000)** (window and rank filter of that file not recorded, 134,380 games, avg 4.32; the most played builds in it):

| Unit | Build (games, avg place) |
|---|---|
| Thresh | Gargoyle Stoneplate, Spirit Visage, Spirit Visage (4,565 games, 3.80) |
| Jhin | Infinity Edge, Last Whisper, Slayer ("Mosher") Emblem (4,100 games, 2.93) |
| Vladimir | Blue Buff, Morellonomicon, Slayer ("Mosher") Emblem (1,266 games, 2.61) |
| Mel | Morellonomicon, Spear of Shojin, Void Staff (1,173 games, 3.95) |

Most frequent single items in the cluster (per game): Gargoyle Stoneplate 1.07, Infinity Edge 0.91, Last Whisper 0.79, Spirit Visage 0.76, Crownguard 0.61, Morellonomicon 0.55, Deathblade 0.53. Traits active on the nine-unit board: Classical at its second breakpoint (4), Jazz at its second (3 with Smeech), Arcanist, Bodyguard, Encore, Frontman, Heartsteel and R&B at their first. "Mosher" is the internal name of Slayer (Katarina is Classical + Mosher, Smeech is Jazz + Mosher in tactics.tools data and in `set.ts` as Slayer), so the MetaTFT "Mosher Emblem" is `s19-slayer`.

**From TFT Academy "Jazz Jhin"** (tier A, 4-Cost Fast 8, medium difficulty, updated Dec 10 2026): early comp Lillia 2★, Renata 2★, Nasus 2★ with Gargoyle Stoneplate, Samira 2★ with Infinity Edge + Last Whisper; final board Thresh (Spirit Visage, Crownguard, Gargoyle Stoneplate), Jhin (Deathblade, Infinity Edge, Last Whisper), Vladimir (Blue Buff, Morellonomicon), Mel, Nasus, K'Sante, Galio, Lucian; level-9 flex Smeech or Rell at 2★; alternative Jhin builds Gold Collector, Fishbones, Hitmaker Emblem (artifacts shown in §6); main item the Classical Emblem; carousel Gargoyle Stoneplate, B.F. Sword, Sparring Gloves, Recurve Bow; its eight augments (§12). Its tips: Stage 2 "Play Classical ASAP, preferably around Renata and Nasus. Samira can hold Jhin items, but she isn't great until 2* so prioritize playing stronger board." Stage 3 "Level and add in frontline for more stall. Econ up heavily. If all goes well, unlock Thresh by mid Stage 3. Itemize him immediately." Stage 4 "Level to 8 at 4-1/4-2 with Thresh unlocked. Position to unlock Vladimir. Look for Jhin 2, Thresh 2, and Mel then go 9 for Smeech / 5 costs." Augment tip: itemize Vladimir with a mana item so he casts; "Play 6 Classical only with emblem."

**What comes from where**

- Units, fielding order, front line, target traits, board per level: the current `jhin.ts` (from the Nov 30 Blitz Classical Jhin page recorded in `req/set19-strategy.pbe-v1.bak.md`), checked against the MetaTFT cluster unit list (identical) and the TFT Academy final board. Jazz and Arcanist target rows come from the MetaTFT cluster trait list.
- Level 4 / 5 / 6 / 7 at 2-1 / 2-5 / 3-2 / 3-7 and level 8 at 4-2: Blitz Fast 9 checkpoints in the current code; TFT Academy confirms level 8 at 4-1 or 4-2. The roll at level 8 for 2★ Jhin and Thresh, then level 9, is Jacob's research summary plus TFT Academy's stage 4 tip. The 10-gold roll floor is the current code's floor (TFT Flow, as used in the Juggernaut Vayne spec).
- Item lists: Jhin ie, lw, db from TFT Academy and MetaTFT (both list IE and LW; db from TFT Academy; the emblem from MetaTFT); Thresh gargoyle, visage, crown from TFT Academy with Gargoyle first because it is the most frequent MetaTFT item and Nasus wears the first one; Vladimir blue, morello from both; Mel morello, shojin, void from MetaTFT. Samira and Katarina holding Jhin's items early: TFT Academy (Samira), the current code (Katarina).
- Unlocks: Thresh (275 seconds Captivated by Classical), Vladimir (level 8, one champion in the front two rows), Smeech (level 9, non-unique trait count; Hitmaker tip), Samira (two items on a Classical, Renegade or Trickshot unit) and Galio: tft.ninja and TFT Flow notes in `req/set19-strategy.pbe-v1.bak.md` and `/workspace/tft/set19/starter_strategy.md`. tactics.tools unit data flags Thresh, Vladimir, Smeech and Samira as unlock units but not Galio; that disagreement is why Galio is in `questUnitIds` with an "in-game text wins" note. Renata is in the shop from the start and is not a quest unit.
- Positions: computed from the fielded units (§7). Unit range comes from the LoL Wiki Set 19 base statistics page (cross-checked on tft.tools and tft.ninja); the TFT Academy board only informed the quest-rule idea of one front unit at level 8+.
- Augments: TFT Academy (ids resolved from the tactics.tools augment table: `DA_SwordSmith1` is Swordsmith, `DA_Swordsmith` is Swordsmith II, `DA_Classical19_CombatAugment` is Immortalized in Theater) plus Good FOURtune from the Blitz page.
- Pivots: the current code, only renamed.

**Assigned, not sourced** (say so if asked)

- The column packing orders (FRONT_COLS, BACK_COLS) and the group priority lists in §7.
- The rule that the Vladimir quest positioning starts at level 8 while Vladimir is not owned, and that Vladimir is treated as a back-row caster despite range 2.
- Level 9 requires only Jhin and Thresh at 2★ (and Thresh only once owned); TFT Academy says "Jhin 2, Thresh 2, and Mel", it is unclear whether it means 2★ Mel.
- Level 7 timing 3-7 (kept from Blitz Fast 9); a Fast 8 comp could level at 3-5 (the Juggernaut Vayne spec uses 3-5). No source for this comp says 3-5.
- Holder order Vladimir before Mel; `nasus`, `ksante`, `galio` item lists (no source, current `set.ts` order); Mel's fallback `blue`; Vladimir's fallbacks.
- The Slayer Emblem placement conditions in §6, the artifact notes (raw values), and the choice not to give the Classical Emblem a holder.
- The component pick order in §5.
- The Smeech unlock sentence's "field Miss Fortune with Lucian" detail: the nine-unit board already has eight non-unique traits active (Classical, Jazz, Encore, Bodyguard, Frontman, Heartsteel, Arcanist, R&B), and Miss Fortune plus Lucian makes Hitmaker the ninth. This is my count, not a published number; the tip itself ("play any Hitmaker for one turn at 9, then replace it with Smeech") is TFT Flow's.

**Differences from the current `jhin.ts` / `set.ts` / tests (what Cursor must change)**

| Area | Now | After this spec |
|---|---|---|
| Display name | Classical Jhin | Jazz Jhin (id `jhin` unchanged; the name assertion in `jhin.test.ts` changes) |
| Level 8 | level to 9 as soon as gold covers it; roll at 8 only when bleeding or unstable | roll at level 8 for 2★ Jhin and Thresh (10-gold floor), no XP to 9 until both are 2★ |
| Level 9 | roll for 2★ Jhin, Thresh, Vladimir, floor 10 | same targets, new sentence in §10 |
| Item order Jhin | lw, ie, db | ie, lw, db |
| Item order Thresh | crown, gargoyle, visage | gargoyle, visage, crown |
| Vladimir, Mel | Vladimir blue, jg, dcap, arch, morello, void; Mel blue, morello, void | Vladimir blue, morello, then jg, dcap, arch, void; Mel morello, shojin, void, then blue |
| `set.ts` `ranked` | as above | update `ranked` of jhin, thresh, vladimir, mel to Core + Fallbacks from §4 only if no other strategy reads those units' `ranked` (check `ionic.ts` and Hyperpop); otherwise keep the lists in this strategy's own tables |
| `ITEM_PRIO`, `CARRY_IDS` | mel before vladimir; carries jhin only | vladimir before mel; carries jhin, vladimir, mel |
| Board layout | static end-game hex tables (POS_STD, POS_L1) plus a flex list | positions computed from range, level, Vladimir ownership and items (§7); no tables |
| Unlock text | STRATEGY reminders | ORDER lines in §9 |
| Augment line | STRATEGY text naming three augments | AUGMENTS rail from §12; remove the old "Augments named on pages" STRATEGY line |
| Emblems, artifacts | none | §6 |
| `questUnitIds` | none | thresh, vladimir, smeech, samira, galio |
| Pivot sentences | "Classical Jhin opener is dead" | "Jazz Jhin opener is dead" |
| Docs | `req/site-requirements.md` strategy table row "Classical Jhin, Fast 9 Jhin carry (Comp C)" and the line about the board and levels | one row: "Jazz Jhin", `jhin`, Fast 8 Jhin carry; update the board and levels line to this spec |

**Not in this spec on purpose:** a Contested checkbox or flag (never added); any change to the strategy order beyond keeping Hyperpop Reroll first; level 10 guidance (no source).
