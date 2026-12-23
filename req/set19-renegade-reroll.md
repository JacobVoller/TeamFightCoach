# Strategy spec

Filled copy for Set 19 Renegade Reroll. Source of truth for implementing the strategy. Guides: `req/set19-renegade-reroll-guides.md`.

Implement from this file only. Do not invent units, items, gold floors, hexes, pivot lines, or player-facing sentences that this file does not contain.

**New strategy notice.** Adds strategy id `renegade-reroll` ("Renegade Reroll") in `src/sets/19/strats/renegade-reroll.ts` plus facade `src/sets/19/strats/renegade-reroll-strategy.ts` (same shape as `jaxdd-strategy.ts`). Adds Qiyana, Graves, Pyke, Akali (True Damage) and Illaoi to `src/sets/19/set.ts`. Existing strategies keep their output. Standing rules: no Contested checkbox; `hyperpop-reroll` stays the default; a completed-item MOVE needs Reforger >= 1; positions are computed from the live board.

**Code constraints.** TypeScript ES5, classic scripts, `indexOf` not `includes`. Add the two source files to `src/index.html` and `tests/coach-page.ts`.

---

## 1. Identity

| Field | Value |
|---|---|
| Set id | `set19` |
| Strategy id | `renegade-reroll` |
| Display name | `Renegade Reroll` |
| One-line style | `Level 6 slow roll above 50 gold for 3★ Qiyana and Gragas, then level 7 for 3★ Evelynn; cap with Aurora and Graves` |
| Patch / date | `19.2b, Dec 20 2026 (TFT Academy Renegade Reroll updated 2026-12-20 09:23 UTC)` |
| Sources | `RR-ACADEMY, RR-ACADEMY-HOME, RR-MOBA-DUET, RR-MOBA-RR, RR-MOBA-TRAIT, RR-APEX, RR-TFTBUILD, RR-TFTFLOW, RR-HEXKEY, RR-CODEX, RR-NINJA-UNITS, RR-NINJA-RENEGADE, RR-NINJA-TD, RR-NINJA-SAMIRA, RR-WIKI. Full list: req/set19-renegade-reroll-guides.md` |
| Guides doc | `req/set19-renegade-reroll-guides.md` |
| Provisional | yes. Refresh by `Dec 27 2026`, or sooner if TFT Academy drops Renegade Reroll from S tier |
| Dropdown order | `7`. Registers after `jaxdd`. `hyperpop-reroll` stays first and default |

**Why this comp.** On Dec 20 2026 TFT Academy listed Renegade Reroll as the only S-tier Set 19 comp (`RR-ACADEMY-HOME`).

---

## 2. Units

| Unit id | Name | New unit? | Cost | Traits | Role | In shop from the start? | Sprite |
|---|---|---|---|---|---|---|---|
| qiyana | Qiyana | yes | 2 | True Damage, Renegade | main carry, 3★ | yes | 74 |
| gragas | Gragas | no | 2 | K/DA, Juggernaut | main tank, 3★ | yes | existing |
| evelynn | Evelynn | no | 3 | K/DA, Renegade | second carry, 3★ | no (quest) | existing |
| kennen | Kennen | no | 1 | True Damage, Bodyguard | early tank, True Damage | yes | existing |
| ekko | Ekko | no | 3 | True Damage, Juggernaut, Prodigy | tank, True Damage | yes | existing |
| ksante | K'Sante | no | 3 | Heartsteel, Bodyguard | tank | yes | existing |
| aurora | Aurora | no | 4 | Ionic Spark, Renegade | level 8 Renegade | yes | existing |
| graves | Graves | yes | 4 | Beach Pop, Renegade | level 8 Renegade, Thief's Gloves | yes | 75 |
| pyke | Pyke | yes | 5 | Rock, Renegade | cap, replaces K'Sante | no (quest) | 76 |
| akalitd | Akali | yes | 5 | True Damage, Freestyle | cap, replaces Kennen | no (quest) | 77 |
| samira | Samira | no | 2 | Classical, Renegade, Trickshot | tempo Renegade until Aurora or Graves | no (quest) | existing |
| lillia | Lillia | no | 1 | K/DA, Bodyguard | Evelynn unlock body, early tank | yes | existing |
| neeko | Neeko | no | 1 | K/DA, Encore, Prodigy | Evelynn unlock body | yes | existing |
| illaoi | Illaoi | yes | 2 | Illbeats, Frontman | temporary tank when Gragas is missing | yes | 78 |

New roster rows, append after `zeri`:

```ts
{ id: "qiyana", name: "Qiyana", cost: 2, traits: ["True Damage", "Renegade"], ranked: ["hoj", "eon", "db", "hoj", "ie", "sterak"], sprite: 74, range: 1 },
{ id: "graves", name: "Graves", cost: 4, traits: ["Beach Pop", "Renegade"], ranked: ["tg", "hoj", "sterak", "ie", "lw", "db"], sprite: 75, range: 2 },
{ id: "pyke", name: "Pyke", cost: 5, traits: ["Rock", "Renegade"], ranked: ["ie", "lw", "db", "gs", "eon", "hoj"], sprite: 76, range: 1 },
{ id: "akalitd", name: "Akali", cost: 5, traits: ["True Damage", "Freestyle"], ranked: ["jg", "dcap", "hoj", "nashor", "flail", "gs"], sprite: 77, range: 1 },
{ id: "illaoi", name: "Illaoi", cost: 2, traits: ["Illbeats", "Frontman"], ranked: ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw"], sprite: 78, range: 1 }
```

Qiyana ranked follows `RR-ACADEMY` then the second Hand of Justice fallback. Graves ranked follows Academy Thief's Gloves then `RR-CODEX` HoJ / Sterak. Pyke and Akali ranked lists are fallbacks only; Academy gives them no items. Illaoi ranked is leftover tank items. **Unguided:** Pyke, Akali and Illaoi ranked order, because Academy lists no items for them.

Do not change ranked lists of existing units.

**Sprites.** `units.png` is 720×576, 8 rows. Sprites 74–78 are free on row 8. Paste Set 19 shop-style square tiles scaled to 72×72. If a tile cannot be fetched, keep the index and set `fallback: true`.

**Trait list updates** (append ids, do not remove existing ids):

- Renegade += qiyana, graves, pyke
- True Damage += qiyana, akalitd
- Beach Pop += graves
- Rock += pyke
- Illbeats += illaoi
- Frontman += illaoi
- New trait Freestyle, ids `["akalitd"]`, color `#ff4d6d`

Add comment lines to `SET19_UNLOCK`:

- Samira: 2 items on a Classical, Renegade, or Trickshot champion.
- Pyke: level 7 and 85 or more gold at the end of combat.
- Akali (True Damage, id akalitd): 320 True Damage Bling without K/DA Akali unlocked.

**Quest units** (`questUnitIds`):

`evelynn, samira, pyke, akalitd`

**Units this strategy must never count toward a trait:** `none`

**New traits:** Freestyle, as above. Illbeats, Frontman, Rock, Beach Pop, True Damage and Renegade already exist; only their id lists change.

---

## 3. Board

**Fielding order** (`BOARD_PRIO`):

`qiyana, gragas, evelynn, kennen, ekko, ksante, aurora, graves, pyke, akalitd, samira, illaoi, lillia, neeko`

Guide: `RR-ACADEMY` final board, then cap units, then tempo units from `RR-TFTBUILD` and `RR-MOBA-DUET`.

**Front line** (`FRONT`): `qiyana, gragas, kennen, ekko, ksante, pyke, akalitd, illaoi, lillia, neeko`

Evelynn is range 1 but stands behind Qiyana (`RR-ACADEMY` boardIndex 14, `RR-MOBA-RR` C1), so she is not in `FRONT`. Ekko is range 1 and Academy places him at boardIndex 27 (row 3); he is still listed in `FRONT` for trait/role, and §7 overrides his hex.

**3★ roll targets** (`STAR3`): `qiyana, gragas, evelynn`

**Who is on the board at each level**

| Level | Field these ids (in order) | Drop / bench when over cap |
|---|---|---|
| 4 | qiyana, gragas, kennen, and the next owned id in fielding order | bench the latest fielding-order id |
| 5 | qiyana, gragas, kennen, ekko, lillia (Lillia only while Evelynn is not owned; otherwise the next owned id) | bench lillia or neeko first once Evelynn is owned |
| 6 | qiyana, gragas, evelynn, kennen, ekko, ksante | bench samira, lillia, neeko, illaoi |
| 7 | the level 6 six, plus graves if owned, else samira if owned, else aurora if owned | bench the unused tempo unit |
| 8 | qiyana, gragas, evelynn, kennen, ekko, ksante, aurora, graves | bench samira, lillia, neeko, illaoi |
| 9 | level 8, with pyke replacing ksante when Pyke is owned and Qiyana and Gragas are 3★; akalitd replacing kennen when Akali is owned | bench the replaced unit |
| 10 | level 9 board | same |

Level 7 seventh unit is **unguided** as a single named unit: `RR-HEXKEY` puts Aurora at level 8, so level 7 keeps the six and adds Graves if owned.

Pyke fielding condition: `RR-TFTFLOW` (only after Qiyana and Gragas 3★) and `RR-ACADEMY` (Pyke replaces K'Sante).

**Target traits**

| Trait name | Count these unit ids | need |
|---|---|---|
| Renegade | qiyana, samira, evelynn, aurora, graves, pyke | 4 |
| True Damage | kennen, qiyana, ekko, akalitd | 3 |
| Bodyguard | kennen, ksante, lillia | 2 |
| Juggernaut | gragas, ekko | 2 |
| K/DA | gragas, evelynn, lillia, neeko | 2 |
| Heartsteel | ksante | 1 |

Need 4 Renegade and 3 True Damage: `RR-ACADEMY` board, `RR-NINJA-RENEGADE`, `RR-NINJA-TD`. K/DA need 2 is the count on the final board, not a K/DA breakpoint the comp plays toward; the trait panel may show it. **Unguided:** showing K/DA at need 2.

---

## 4. Items

**Holder order** (`ITEM_PRIO`): `qiyana, evelynn, gragas, graves, aurora, ksante, ekko, kennen, pyke, akalitd, illaoi, samira, lillia`

**Primary holders:** `qiyana, evelynn, gragas`

**Leftover holders:** `graves, aurora, ksante, ekko, kennen, pyke, akalitd, illaoi, samira, lillia`

**Tanks / carries**

| Tanks | Carries | Early / tempo carry |
|---|---|---|
| gragas, kennen, ekko, ksante, illaoi, lillia | qiyana, evelynn, aurora, graves, pyke, akalitd, samira | qiyana |

**Damage item ids:** `hoj, eon, db, jg, dcap, nashor, flail, morello, ie, lw, gs, sterak, rb, blue, arch, void, gb, bt, red, shojin, qss, kraken`

**Tank item ids:** `gargoyle, visage, crown, even, spark, sunfire, warmog, steadfast, claw, bramble, vow, helm`

Hand of Justice is a damage item on this board (`RR-ACADEMY` Qiyana and Evelynn).

**Best-in-slot**

| Unit id | Core | Fallbacks | Duplicates allowed |
|---|---|---|---|
| qiyana | hoj, eon, db | hoj, ie, sterak | yes, Hand of Justice, max 2 |
| evelynn | jg, dcap, hoj | nashor, flail | no |
| gragas | gargoyle, visage, crown | even, spark, sunfire | no |
| graves | tg | hoj, sterak | no |
| aurora | morello | none | no |
| ksante | gargoyle, warmog, visage | crown | no |
| ekko | even, spark, sunfire | gargoyle, visage | no |
| kennen | gargoyle, warmog, visage | crown | no |
| illaoi | gargoyle, warmog, visage | crown | no |
| lillia | gargoyle, warmog, visage | crown | no |
| pyke | none | none | no |
| akalitd | none | none | no |
| samira | none | none | no |

Qiyana core: `RR-ACADEMY`. Second HoJ fallback: `RR-HEXKEY`, `RR-CODEX`. Evelynn core: `RR-ACADEMY`; Nashor and Flail fallbacks: `RR-HEXKEY`, `RR-CODEX`. Gragas core: `RR-ACADEMY`; fallbacks: `RR-HEXKEY`, `RR-CODEX`. Graves TG: `RR-ACADEMY`; HoJ and Sterak: `RR-CODEX`. Aurora Morello: `RR-ACADEMY`. Ekko utility leftovers: `RR-TFTFLOW`. K'Sante, Kennen, Illaoi, Lillia tank leftovers: **unguided** as specific trios; they receive tank items only after Gragas is full.

**Item assignment algorithm**

```
1. Only owned units on the board may hold a craft or a completed item. Evelynn, Samira, Pyke and Akali count only after they are owned. Neeko never holds an item.
2. Holder priority is the ITEM_PRIO list. A holder that already wears the item id is skipped, except Qiyana may wear a second Hand of Justice after every other board holder that lists Hand of Justice already wears one.
3. Fill Qiyana, then Evelynn, then Gragas to 3 completed items before a leftover holder of the same line gets a craft. A leftover receives an item only when the owned primary of that line is at 3, or does not list the item, or already wears it and cannot take another copy.
4. Damage items go to carry ids. Tank items go to tank ids. A craft goes only to a holder whose core or fallback list contains it, except Thief's Gloves which follow the TG rule. A completed item that no listed holder can take is still PLACEd on a matching-line unit with a free slot so the bench item is used in combat. Hold that completed item only when no matching-line unit has a free slot.
5. Craft the missing core item of the first holder that is missing one and can take it now. Then craft a fallback. Otherwise hold the components.
6. Max copies of each item id per unit: 1, except Qiyana Hand of Justice max 2. The first Hand of Justice copies go to each board holder that lists it (Qiyana, then Evelynn, then Graves). Qiyana takes a second Hand of Justice only when no other board holder still needs a first copy.
7. A MOVE needs Reforger >= 1. The item must be in the target's core or fallback list. The target must be earlier in ITEM_PRIO than the source, or the source must not list the item. Items never move off Qiyana, Evelynn or Gragas onto a lower holder, except a second Hand of Justice may MOVE from Qiyana to Evelynn when Evelynn is missing Hand of Justice. One clickable MOVE per Reforger.
8. If Qiyana, Evelynn or Gragas is only on the bench, treat that unit as the holder anyway: field it first and do not craft its items onto another unit.
9. Before Gragas is owned, tank items go to Kennen, then Illaoi, then Lillia. Once Gragas is owned, a tank item those temps hold that Gragas lists is MOVEd to Gragas when a Reforger pays; with 0 Reforgers the line is the non-clickable STRATEGY advisory.
10. Never PLACE then REMOVE the same item on the same unit. Never put an item on Neeko. Never put a tank item on Kennen, Illaoi or Lillia while Gragas is owned, on the board, and missing that id.
```

**Thief's Gloves:** candidates `graves` only (`RR-ACADEMY`). PLACE on Graves when he has 3 empty slots. Otherwise `HOLD Thief's Gloves on bench`.

**Completed-item mistakes**

`A damage item on a tank while a carry that lists it has a free slot: MOVE (Reforger >= 1).`
`A tank item on a carry while Gragas or another tank that lists it has a free slot: MOVE (Reforger >= 1).`
`No Reforger: STRATEGY: Move <item> from <unit> to <unit> as soon as you get a Reforger`

---

## 5. Components

**Tank-line components:** `belt, cloak, vest`

Vest is tank-line here because Gragas core uses Vest (Gargoyle = vest + vest, Crownguard = rod + vest) and Qiyana's Edge of Night is sword + vest. Edge of Night is still crafted for Qiyana by the item algorithm when both halves are in hand. **Unguided:** putting vest on the tank line while Edge of Night also needs vest.

**Auto-combine:** shared Set 19 rule.

**Carousel / armory pick:** score Qiyana hoj, eon, db, then Evelynn jg, dcap, hoj, then Gragas gargoyle, visage, crown. Qiyana always counts. Evelynn counts once owned. Gragas counts once owned. Tie component order: `gloves, sword, bow, rod, tear, vest, cloak, belt` (`RR-ACADEMY` carousel: Hand of Justice, Sparring Gloves, B.F. Sword, Chain Vest; the rest of the tie order is **unguided**). Return at most 5.

**Components to hold uncrafted:** `none`, except Thief's Gloves components stay uncombined until Graves is owned and has 3 empty slots. Pan + gloves makes Renegade Emblem and is combined only when the emblem rule in §6 can place it.

### 5b. GUIDANCE

**Holder priority:** `qiyana, evelynn, gragas, graves, aurora`

| Holder | Tier 0 | Tier 1 | Always live? |
|---|---|---|---|
| qiyana | hoj, eon, db | hoj, ie, sterak | yes |
| evelynn | jg, dcap, hoj | nashor, flail | once owned |
| gragas | gargoyle, visage, crown | even, spark, sunfire | once owned |
| graves | tg | hoj, sterak | once owned |
| aurora | morello | none | once owned |

**Generic tier-2 override:** `default`

---

## 6. Emblems and artifacts

**Emblems**

| Emblem id | Holder unit ids, in order | Does not go on | Trait effect |
|---|---|---|---|
| s19-renegade | kennen, ksante, ekko, gragas, then other board units that are not Renegade | aurora, graves, evelynn, qiyana | `RR-HEXKEY` takes Renegade from 3 to 4. Counts as a Renegade stack only when the holder is not already Renegade |
| s19-kda | kennen, ksante, ekko, qiyana, then other board units that are not K/DA | gragas, evelynn | `RR-HEXKEY`, `RR-TFTFLOW`; takes K/DA from 2 to 3. Counts as K/DA only when the holder is not already K/DA |
| any other emblem, including Prodigy | board units that do not already have that trait, frontliners first | units that already have the trait | `RR-HEXKEY` lists Prodigy Emblem (Prodigy 1 to 2). Place every emblem that can add a stack |

Hold an emblem only when no board unit without that trait has a free slot.

**Artifacts**

| Name | Icon path | Holder | Note |
|---|---|---|---|
| Infinity Force | ../assets/artifact-generic.png | Qiyana | TFT Academy alt build. |
| Mittens | ../assets/artifact-generic.png | Qiyana | TFT Academy alt build. |
| Gold Collector | ../assets/artifact-generic.png | Qiyana | TFT Academy alt build. TFT Flow also lists Gold Collector. |

---

## 7. Positions

Academy boardIndex as `row * 7 + col`, row 0 front (`RR-ACADEMY`). Confirmed by `RR-MOBA-RR` (Qiyana A1, Gragas A2, Evelynn C1).

| Unit id | Hex |
|---|---|
| qiyana | [0, 0] |
| gragas | [0, 1] |
| ksante | [0, 6] |
| kennen | [1, 6] |
| evelynn | [2, 0] |
| graves | [3, 0] |
| aurora | [3, 1] |
| ekko | [3, 6] |
| pyke | [0, 6] |
| akalitd | [1, 6] |
| samira | [3, 2] |
| illaoi | [0, 2] |
| lillia | [0, 3] |
| neeko | [3, 3] |

Pyke takes K'Sante's hex. Akali takes Kennen's hex. Samira, Illaoi, Lillia and Neeko hexes are **unguided**.

**Second layout:** `none`

**Sparse board.** If Qiyana is owned she takes `[0,0]`. If Gragas is owned he takes `[0,1]`, or `[0,0]` when Qiyana is not selected. Other selected units take their table hex when free; otherwise the next free hex on their row. Fill order when a hex is taken is **unguided**: columns `0,1,6,2,5,3,4` on that unit's row, then the next row toward the back for backliners and toward the front for frontliners.

**Hard placement rules.** Qiyana stays on row 0. Evelynn stays on row 2, column 0, when Qiyana is selected. Gragas stays adjacent to Qiyana on row 0 when both are selected. No other hard rule.

---

## 8. Unlocks

| Unit id | Visible in coach state? | ORDER line while locked | ORDER line once the visible condition is met | Drop the line when | Shown in |
|---|---|---|---|---|---|
| evelynn | yes: 3 different owned units whose traits include K/DA or Renegade | Unlock Evelynn — field 3 different K/DA or Renegade champions | Unlock Evelynn — unlocked, buy from shop | owned | ORDER |
| samira | yes: some owned unit with Classical, Renegade or Trickshot holds 2 items | Unlock Samira — put 2 items on a Classical, Renegade, or Trickshot champion | Unlock Samira — unlocked, buy from shop | owned | ORDER |
| pyke | partial: level >= 7 is visible; 85 gold at end of combat is not | Unlock Pyke — level 7 and 85 gold at the end of combat | none | owned | ORDER |
| akalitd | no: Bling is not in coach state | Unlock Akali — 320 True Damage Bling | none | owned | ORDER |

Evelynn unlock counts owned units, not only the board (`RR-NINJA-UNITS` says unique champions; the coach can see ownership). **Unguided:** counting bench units toward the 3.

---

## 9. Economy, leveling, and ORDER

**Overrides:** `none`

**Interest disabled.** Say the level goal instead of SAVE. Same as other Set 19 strategies: `BUY XP` / `LEVEL` lines without a save tail.

**Level curve**

| Reach level | By stage | Only if this is true | Gold rule | Roll for | Do not |
|---|---|---|---|---|---|
| 4 | 2-3 | 20+ gold | save | none | buy XP at 2-1 |
| 5 | 3-1 | 30+ gold | save | none | |
| 6 | 3-2 | | spend gold above 50 | qiyana, gragas | level to 7 before both are 3★, unless stage is 4-7 or later |
| 7 | when Qiyana and Gragas are 3★, else by 4-7 | | after 2★ stabilize, slow roll above 50 | evelynn | |
| 8 | 5-1 if already 7, else by 5-7 | level 7 | save to 50 when HP allows | none | |
| 9 | 6-5 | | | none | |
| 10 | none | | | | |

Sources: early gates `RR-MOBA-DUET`; level 6 slow roll `RR-ACADEMY`; level 7 after 2-cost 3★ `RR-MOBA-DUET`, `RR-APEX`, `RR-TFTBUILD`; deadline 4-7 `RR-MOBA-DUET`; level 8 at 5-1 `RR-APEX`, `RR-TFTBUILD`; level 8 deadline 5-7 `RR-MOBA-DUET`; level 9 at 6-5 `RR-MOBA-DUET`.

**ORDER lines**

| # | Exact text (no `ORDER:` prefix) | Show while | Hide when |
|---|---|---|---|
| 1 | Do not buy XP before 2-3 (keep 10+ gold at 2-1) | stage before 2-3 and level <= 3 | stage >= 2-3 or level >= 4 |
| 2 | Unlock Evelynn — field 3 different K/DA or Renegade champions | Evelynn not owned and fewer than 3 qualifying owned units | Evelynn owned or unlock condition met |
| 3 | Unlock Evelynn — unlocked, buy from shop | Evelynn not owned and unlock condition met | Evelynn owned |
| 4 | Level 4 at 2-3 (20+ gold) | level <= 3 | level >= 4 |
| 5 | Level 5 at 3-1 (30+ gold) | level == 4 | level >= 5 |
| 6 | Level 6 at 3-2 | level == 5 | level >= 6 |
| 7 | Stage 3 at level 6 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50) | level == 6 and stage >= 3-2 and stage < 4-7 | level != 6 or stage >= 4-7 |
| 8 | Level 7 once Qiyana and Gragas are 3★ — until then stay at 6 and only roll gold above 50 | level == 6 and stage < 4-7 and (Qiyana or Gragas below 3★) | otherwise |
| 9 | Level 7 — Qiyana and Gragas are 3★ | level == 6 and stage < 4-7 and both 3★ | otherwise |
| 10 | Level 7 by 4-7 — level deadline beats unfinished 3★ units | level == 6 and stage >= 4-7 | level >= 7 |
| 11 | Unlock Samira — put 2 items on a Classical, Renegade, or Trickshot champion | Samira not owned and unlock not met and Aurora and Graves are not both owned | otherwise |
| 12 | Unlock Samira — unlocked, buy from shop | Samira not owned and unlock met and Aurora and Graves are not both owned | otherwise |
| 13 | Level 8 at 5-1 | level == 7 and stage < 5-7 | otherwise |
| 14 | Level 8 by 5-7 — level deadline beats an unfinished Evelynn 3★ | level == 7 and stage >= 5-7 | level >= 8 |
| 15 | Unlock Pyke — level 7 and 85 gold at the end of combat | Pyke not owned and Qiyana and Gragas are 3★ | Pyke owned or 2-costs not both 3★ |
| 16 | Unlock Akali — 320 True Damage Bling | Akali not owned and level >= 8 | Akali owned or level < 8 |
| 17 | Level 9 at 6-5 | level == 8 and stage >= 6-5 | level >= 9 |

Samira lines hide once Aurora and Graves are both owned, because Samira is only the tempo Renegade (`RR-TFTBUILD`).

**ORDER lines the player may hide:** `none`

**ACTION lines the player may hide:** `none`

---

## 10. Callouts

**PLAY entries**

| Condition | Unit id | Reason |
|---|---|---|
| always while this strategy is selected | qiyana | level 6 slow roll above 50 gold for 3★ Qiyana and Gragas, then Evelynn |
| Gragas owned or always as the tank | gragas | 3★ tank for the level 6 slow roll |
| Evelynn owned | evelynn | second carry; 3★ at level 7 |

PLAY reasons are coach sentences built from the guided plan. Exact wording is **unguided**.

**Unlock bullets:** `none` (unlocks live in ORDER).

| Callout | Exact sentence | Show when | Hide when |
|---|---|---|---|
| STRATEGY | STAY at level 6. Hold XP until Qiyana and Gragas are 3-star | level 6, stage < 4-7, and either is below 3★ | otherwise |
| STRATEGY | BUILD Qiyana: Hand of Justice, Edge of Night, Deathblade. | Qiyana owned and not wearing all three | otherwise |
| STRATEGY | BUILD Evelynn: Jeweled Gauntlet, Rabadon's Deathcap, Hand of Justice. | Evelynn owned and not wearing all three | otherwise |
| STRATEGY | BUILD Gragas: Gargoyle Stoneplate, Spirit Visage, Crownguard. | Gragas owned and not wearing all three | otherwise |
| ACTIONS | ROLL for Qiyana and Gragas. Only spend gold above 50 | level 6, stage >= 3-2, and either below 3★, gold > 50 | otherwise |
| ACTIONS | ROLL for Evelynn. Only spend gold above 50 | level 7, Evelynn below 3★, gold > 50 | otherwise |

STAY sentence has no `STRATEGY:` prefix in the action text; the panel files STAY under STRATEGY. Same pattern as JAXDD.

**ACTIONS priority:** default order in the template.

**Guards**

`Do not recommend buying Evelynn, Samira, Pyke or Akali before they are owned.`
`Do not MOVE an item off Qiyana, Evelynn or Gragas onto a later holder.`
`Do not level to 7 before Qiyana and Gragas are 3★ unless the stage is 4-7 or later.`

---

## 11. Pivots

| Id | Show when | Exact sentence | Switch dropdown to |
|---|---|---|---|
| none | never | none | none |

**Contested checkboxes:** `ignore`

**When the opener is still alive:** always; there is no pivot line.

No fetched guide names a strategy to switch to.

---

## 12. Augments

`high-rolling, marksman-apprentice, trade-sector, solo-plate, renegade-circlet, renegade-crown, all-that-shimmers, radiant-relics`

Order is `RR-ACADEMY` augment list. `DA_RadiantRelic` maps to catalog id `radiant-relics`.

---

## 13. Acceptance cases

### Case 1 — first slam

```text
set: set19
strategy: renegade-reroll
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: qiyana 1, gragas 1, kennen 1
comps: gloves 1, tear 1
worn: none
bench: none
hexes: auto
```

- Must show: `COMBINE` line that makes Hand of Justice and places it on Qiyana
- Must not show: a PLACE of Hand of Justice on Gragas
- Callout: ACTIONS

The shared craft line is `COMBINE ... to make Hand of Justice, place it on Qiyana`. Tests assert that wording.

### Case 2 — Evelynn locked

```text
set: set19
strategy: renegade-reroll
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: qiyana 1
comps: none
worn: none
bench: none
hexes: auto
```

- Must show: `Unlock Evelynn — field 3 different K/DA or Renegade champions`
- Must not show: a buy or field recommendation for Evelynn
- Callout: ORDER

### Case 3 — Evelynn unlocked

```text
set: set19
strategy: renegade-reroll
stage: 2-5
level: 5
gold: 32
hp: 90
players: 8
stars: qiyana 1, gragas 1, lillia 1
comps: none
worn: none
bench: none
hexes: auto
```

- Must show: `Unlock Evelynn — unlocked, buy from shop`
- Must not show: `Unlock Evelynn — field 3 different K/DA or Renegade champions`
- Callout: ORDER

### Case 4 — level 6 slow roll

```text
set: set19
strategy: renegade-reroll
stage: 3-2
level: 6
gold: 54
hp: 70
players: 8
stars: qiyana 2, gragas 2, evelynn 2, kennen 2, ekko 1, ksante 1
comps: none
worn: none
bench: none
hexes: auto
```

- Must show: `ROLL for Qiyana and Gragas. Only spend gold above 50`
- Must show: `STAY at level 6. Hold XP until Qiyana and Gragas are 3-star`
- Must not show: `LEVEL` to 7
- Callout: ACTIONS and STRATEGY

### Case 5 — level 7 after both 3★

```text
set: set19
strategy: renegade-reroll
stage: 4-1
level: 6
gold: 50
hp: 60
players: 7
stars: qiyana 3, gragas 3, evelynn 2, kennen 2, ekko 2, ksante 1
comps: none
worn: none
bench: none
hexes: auto
```

- Must show: `Level 7 — Qiyana and Gragas are 3★`
- Must not show: `STAY at level 6`
- Callout: ORDER

### Case 6 — wrong holder

```text
set: set19
strategy: renegade-reroll
stage: 3-2
level: 6
gold: 50
hp: 70
players: 8
stars: qiyana 2, gragas 2, kennen 1
comps: none
worn: gragas wears hoj
bench: none
hexes: qiyana [0,0], gragas [0,1], kennen [1,6]
reforger: 1
```

- Must show: a MOVE of Hand of Justice off Gragas onto Qiyana
- Must not show: Hand of Justice staying on Gragas with no MOVE
- Callout: ACTIONS

### Case 7 — goal hexes

```text
set: set19
strategy: renegade-reroll
stage: 4-2
level: 8
gold: 40
hp: 50
players: 6
stars: qiyana 3, gragas 3, evelynn 2, kennen 2, ekko 2, ksante 2, aurora 1, graves 1
comps: none
worn: none
bench: none
hexes: auto
```

- Must show positions: qiyana [0,0], gragas [0,1], ksante [0,6], kennen [1,6], evelynn [2,0], graves [3,0], aurora [3,1], ekko [3,6]
- Callout: board

### Case 8 — Samira locked

```text
set: set19
strategy: renegade-reroll
stage: 3-1
level: 5
gold: 30
hp: 80
players: 8
stars: qiyana 1, kennen 1
comps: none
worn: none
bench: none
hexes: auto
```

- Must show: `Unlock Samira — put 2 items on a Classical, Renegade, or Trickshot champion`
- Callout: ORDER

### Case 9 — no pivot

```text
set: set19
strategy: renegade-reroll
stage: 4-2
level: 7
gold: 20
hp: 30
players: 6
stars: qiyana 2, kennen 1
comps: none
worn: none
bench: none
hexes: auto
```

- Must not show: any line starting with `PIVOT`
- Strategy stays `renegade-reroll`

### Case 10 — registration

Hyperpop stays the first Set 19 strategy. Renegade Reroll registers after JAXDD. Existing golden keys stay byte-identical; new `__set19__renegade-reroll` keys are allowed.

---

## 14. Reference guides

Completed in `req/set19-renegade-reroll-guides.md` before this file.

---

## Appendix A — Ids

Same ids as `req/strategy-template.md` Appendix A. This spec also uses unit ids `qiyana`, `graves`, `pyke`, `akalitd`, `illaoi`.

## Appendix B — Where this lands

| Spec | Code |
|---|---|
| identity and order | `renegade-reroll.ts`, script tags after `jaxdd` |
| new units and traits | `src/sets/19/set.ts` |
| cases | `tests/sets/19/strats/renegade-reroll.test.ts` |
| guides | `req/set19-renegade-reroll-guides.md` |
