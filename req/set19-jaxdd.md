# Strategy spec

Copy this file to `req/<setId>-<strategyId>.md` (example: `req/set19-hyperpop-reroll.md`) and replace every placeholder. A filled copy is the source of truth for implementing the strategy. Write `none` for a section that does not apply. Leave nothing blank and do not leave anything undecided.

Implement from the filled file only. Do not invent units, items, gold floors, hexes, pivot lines, or player-facing sentences that this file does not contain. If a required cell is missing, stop and ask.

Reference implementation: Set 19 Hyperpop Reroll (`src/sets/19/strats/hyperpop-reroll/`). Smaller strategies are one file, as in `src/sets/19/strats/ionic.ts`.

**New strategy notice.** This spec adds a new Set 19 strategy, `jaxdd` ("JAXDD"), in a new file `src/sets/19/strats/jaxdd.ts` plus a small facade `src/sets/19/strats/jaxdd-strategy.ts` (same shape as `kda-strategy.ts`; it passes `questUnitIds` to `StrategyFacade`). It adds four units to `src/sets/19/set.ts` (§2) and marks Nasus as a quest unit for this strategy. Nothing else changes behaviour: Hyperpop Reroll, Ionic Spark, Jazz Jhin, K/DA Reroll, the Juggernaut Vayne spec and every Set 18 strategy keep their output, and Case 15 (regression) locks that in. Standing rules that apply to every line below: never add a "Contested" checkbox, field or flag; `hyperpop-reroll` stays `strategies[0]` and the default; no "round won" button (the existing Increment button is the manual advance); a MOVE of a completed item needs Reforger >= 1, and with 0 Reforgers the coach only shows a non-clickable STRATEGY advisory; positions are computed from the live board (§7), never looked up from the end-game board.

**Guides.** Every decision below cites guide ids from `req/set19-jaxdd-guides.md` (written first, Dec 19 2026). Decisions no guide supports are marked **unguided** and listed in that file's "Possible mismatches to review". In code, carry the same ids in comments (`// Guide: JX-ACADEMY, JX-MOBA-COMP` or `// UNGUIDED: <reason>`).

**Code constraints.** TypeScript target ES5, lib ES2015, `module: None` (classic scripts, no imports). Use `indexOf`, not `includes`; no `Object.entries/values`. The two new source files must be added to `src/index.html` and to the `rels` list in `tests/coach-page.ts` in the same relative order (Appendix B).

**Repo data lag.** `src/sets/19/set.ts` and Jazz Jhin still treat Nasus as a shop unit (19.1 notes). Live 19.2 game files (JX-NINJA-UNITS, JX-NASUS-UNLOCK) make Nasus unlockable. This spec gates Nasus for JAXDD only. Do not edit `jhin.ts` in the JAXDD change.

---

## 1. Identity

| Field | Value |
|---|---|
| Set id | `set19` |
| Strategy id | `jaxdd` (stored on coach state and game files) |
| Display name | `JAXDD` (TFT Academy titles the card "JAXDD" and the page "Bodyguard Jax EDM Reroll"; Mobalytics and tftguides.net call the same Seraphine board "SeraGuards") |
| One-line style | `Level 6 slow roll above 50 gold for 3★ Jax, Nasus and Seraphine, plus one of Kennen or Lillia; then 6 Bodyguard, Vi for 2 EDM, cap with Zeri` |
| Patch / date the numbers come from | `19.2b, Dec 19 2026 (TFT Academy JAXDD updated 2026-12-19 16:54 UTC; Mobalytics SeraGuards read the same day; tft.ninja unit pages updated Dec 18 2026, game files build 19.2.0.6144448)` |
| Sources | `JX-ACADEMY (tier, board, items, hexes, stage tips, carousel, augments, Bodyguard Emblem, Zeri cap); JX-MOBA-COMP (level curve, 4 Bodyguard at 5, Superstar 3★s, Vi after 6 Bodyguard); JX-TFTGUIDES, JX-APEX, JX-ALLGUIDES, JX-METATFTCC, JX-METASRC (items, 3★ targets, level stages); JX-NINJA-* and JX-WIKI (costs, traits, ranges, unlocks); JX-NASUS-UNLOCK (2 items on a Classical champion); JX-SUPERSTAR (Rising Star / Superstar counts). Full list and cross-check: req/set19-jaxdd-guides.md.` |
| Guides doc | `req/set19-jaxdd-guides.md` |
| Provisional | yes. If yes, the date to refresh: `Dec 26 2026 (or sooner if TFT Academy drops JAXDD from A tier or a numbered patch after 19.2b lands)` |
| Dropdown order | `6` (integer; lower registers first). `src/index.html` currently registers hyperpop-reroll, ionic, jhin, kda. Order 4 is reserved by the unimplemented Juggernaut Vayne spec; K/DA Reroll took 5. JAXDD registers after `kda.js`, so `hyperpop-reroll` stays `strategies[0]` and the default. If Vayne is still missing, JAXDD is simply the next dropdown entry; do not renumber anything. |

**Why this comp.** On Dec 19 2026 TFT Academy's Set 19 homepage listed JAXDD first among the A-tier comps (no S-tier that patch). The board is the 2-cost Bodyguard reroll built around 3★ Jax, with Seraphine as the second carry.

---

## 2. Units

One row per champion this strategy fields, buys, or uses as a tempo holder. `Unit id` must match `src/sets/<n>/set.ts`. New units need a roster row; existing units need only the id plus the columns that differ from the set file.

Four units are new to `src/sets/19/set.ts`. Costs, traits and ranges: JX-NINJA-UNITS, JX-NINJA-JAX, JX-NINJA-KENNEN, JX-NINJA-VI, JX-NINJA-ZERI, JX-WIKI.

| Unit id | Name | New unit? | Cost | Traits (exact set names) | Role | In shop from the start? | Sprite index or "existing" |
|---|---|---|---|---|---|---|---|
| jax | Jax | yes | 2 | EDM, Bodyguard, Swiftstriker | main carry, 3★ roll target | yes | 70 |
| nasus | Nasus | no | 2 | Classical, Bodyguard | main tank, 3★ roll target | no (quest, §8; repo `set.ts` still lists him as a shop unit) | existing (31) |
| seraphine | Seraphine | no | 2 | Indie | second AP carry, 3★ roll target, emblem holder | no (quest, §8) | existing (51) |
| kennen | Kennen | yes | 1 | True Damage, Bodyguard | early tank, 3★ roll target | yes | 71 |
| lillia | Lillia | no | 1 | K/DA, Bodyguard | early tank, 3★ roll target, temporary tank holder before Nasus | yes | existing (63) |
| ksante | K'Sante | no | 3 | Heartsteel, Bodyguard | tank, Bodyguard and Heartsteel count | yes | existing (36) |
| leona19 | Leona | no | 4 | K/DA, Bodyguard, Manager | tank, Bodyguard count | yes | existing (44) |
| vi | Vi | yes | 5 | EDM, Juggernaut | EDM partner, Thief's Gloves holder | yes | 72 |
| zeri | Zeri | yes | 5 | Goth, Swiftstriker | level 9 cap | yes | 73 |
| tibbers | Tibbers | no | 3 | Ionic Spark, Bodyguard | Bodyguard flex; replaces Kennen | no (quest, §8) | existing (35) |
| annie | Annie | no | 2 | Ionic Spark, Arcanist, Juggernaut | tempo tank; Tibbers unlock | yes | existing (30) |
| yunara | Yunara | no | 1 | Ionic Spark, Swiftstriker | Academy early tempo | yes | existing (28) |
| katarina | Katarina | no | 1 | Classical, Slayer | Classical body that unlocks Nasus | yes | existing (29) |

New roster rows (append after `akalikda` in `units`, under a comment `/* JAXDD (req/set19-jaxdd.md) — sprites 70–73 */`):

```ts
{ id: "jax", name: "Jax", cost: 2, traits: ["EDM", "Bodyguard", "Swiftstriker"], ranked: ["titan", "bt", "shojin", "gs", "eon", "qss"], sprite: 70, range: 1 },
{ id: "kennen", name: "Kennen", cost: 1, traits: ["True Damage", "Bodyguard"], ranked: ["gargoyle", "warmog", "visage", "tg", "crown", "steadfast"], sprite: 71, range: 1 },
{ id: "vi", name: "Vi", cost: 5, traits: ["EDM", "Juggernaut"], ranked: ["tg", "sterak", "bt", "titan", "hoj", "eon"], sprite: 72, range: 1 },
{ id: "zeri", name: "Zeri", cost: 5, traits: ["Goth", "Swiftstriker"], ranked: ["ie", "shojin", "lw", "gs", "rb", "db"], sprite: 73, range: 4 }
```

(Jax ranked = JX-ACADEMY core then Giant Slayer / Edge of Night from JX-TFTDESK-KENNEN Jax alts, Quicksilver from JX-TFTGUIDES Jax champion page. Kennen ranked = leftover tank items; Kennen is not a carry on this board, JX-ACADEMY gives him no items. Vi ranked: Thief's Gloves from JX-ACADEMY; Sterak's / BT / Titan's from JX-METATFTCC and the Mobalytics Vi page. Zeri ranked: IE, Shojin from JX-ACADEMY maxCap.)

Also update existing ranked lists that this spec uses, without removing items already there: `nasus` becomes `["warmog", "visage", "crown", "gargoyle", "steadfast", "claw"]` (JX-ACADEMY core; Gargoyle from JX-METASRC / JX-METATFTCC). `seraphine` stays `["shojin", "morello", "void", ...]` as today; JAXDD BiS order is in §4, not in `ranked`.

**Ids.** `leona19` is the existing Set 19 Leona. None of `jax`, `kennen`, `vi`, `zeri` collides with a Set 18 id (checked in `src/sets/18/set.ts` on Dec 19).

**Sprites.** `assets/units.png` is 720×504 = 10 columns × 7 rows (`SHEETS.unit.rows = 7`). Sprites 20–53 and 63–69 are used; 54–62 stay reserved for Juggernaut Vayne. JAXDD takes **70–73**, which needs an 8th row: grow `units.png` to 720×576 and set `SHEETS.unit.rows` to 8. Leave 54–62 untouched. Art: Set 19 shop-style Square TFT tiles from the League Wiki, scaled to 72×72. If a tile cannot be fetched, keep the index and set `fallback: true`. After changing `rows`, check that every existing portrait still renders the same tile (Case 15).

**Quest units** (`questUnitIds`): units the coach must not recommend buying or fielding before the unlock in §8.

`seraphine, nasus, tibbers`

(Seraphine: JX-ACADEMY stage 2, JX-NINJA-SERA. Nasus: JX-NINJA-NASUS, JX-NASUS-UNLOCK. Tibbers: JX-ACADEMY stage 2, JX-NINJA-TIBBERS.)

**Units this strategy must never count toward a trait**

`none`

**New traits** (only if §2 names a trait that is not already on the set).

| Trait name | Unit ids | Breakpoints | Color hex |
|---|---|---|---|
| EDM | jax, vi | 2 | `#ff4d6d` |
| Goth | zeri | 1 | `#7b2cbf` |

Also append, do not replace:

- Bodyguard += jax, kennen (already has nasus, tibbers, ksante, leona19, lillia). Keep comment `// Bodyguard 2/4/6`.
- Swiftstriker += jax, zeri (already has ziggs, yunara).
- True Damage += kennen (already has ekko).
- Juggernaut += vi (already has annie, braum, gragas, ekko).
- Add `readonly bodyguard = ["kennen", "lillia", "jax", "nasus", "ksante", "tibbers", "leona19"];` and `readonly edm = ["jax", "vi"];` to `Set19Catalog`.
- Add SET19_UNLOCK lines: `- Nasus: 2 items on a Classical champion.` `- Tibbers: 2-star Annie holding 1 item.` (Tibbers line may already exist.)

Indie, Heartsteel, K/DA, Classical, Ionic Spark, Manager and Slayer already exist.

---

## 3. Board

**Fielding order** (`BOARD_PRIO` / `rankOrder`). First id is the unit to field first. Include every unit that belongs on the final board, in the order to add them. Cap is `min(level, 10)` plus one slot per worn or benched Tactician item (Crown, Cape, Shield).

`jax, nasus, seraphine, kennen, lillia, ksante, leona19, vi, zeri`

(JX-ACADEMY final board is those eight without Zeri; Zeri is the Academy cap. Early override: while Nasus is locked, field jax, kennen, lillia, then yunara / annie / katarina. Katarina is the Classical body that unlocks Nasus, **unguided** as a fielded unit because JX-ACADEMY's early board is Kennen, Yunara, Annie, Jax.)

**Units strip.** `rankOrder` is the fielding order above (display only, each unit once). Tempo units annie, yunara, katarina, tibbers are not in the strip.

**Front line** (`FRONT`): unit ids that play on row 0. Everyone else is backline.

`nasus, ksante, vi, lillia, kennen, leona19, tibbers, annie, katarina` (all range 1 except that Jax is range 1 and plays row 1, §7). Positions are computed from `range` plus the Jax exception; `FRONT` is kept for item and selection helpers.

**3★ roll targets** (`STAR3`). Ids to roll to 3★, in roll priority.

`jax, nasus, seraphine, kennen, lillia`

(JX-ACADEMY final board 3★ on all five; JX-TFTGUIDES; JX-ALLGUIDES. JX-ACADEMY tip: only one of Kennen or Lillia 3★ is required for Superstar Seraphine. JX-MOBA-COMP: 3★ Jax, Nasus, Seraphine, then Kennen or Lillia. K'Sante, Leona, Vi, Zeri stay 1★ or 2★: JX-ACADEMY final stars.)

**Who is on the board at each level** once owned. "Flex" means the next ids in fielding order that fit the cap. State who to drop when the cap is tight.

| Level | Field these ids (in order) | Drop / bench when over cap |
|---|---|---|
| 4 | jax, nasus, seraphine, kennen, lillia, then tempo yunara, annie, katarina | bench katarina, annie, yunara first |
| 5 | jax, nasus, seraphine, kennen, lillia (JX-MOBA-COMP: 4 Bodyguard at level 5) | bench tempo units first |
| 6 | jax, nasus, seraphine, kennen, lillia, ksante (JX-APEX mid board; JX-BLITZ-GUIDE K'Sante at 6) | bench tibbers, annie, yunara, katarina first |
| 7 | jax, nasus, seraphine, kennen, lillia, ksante, leona19 (JX-ALLGUIDES stage 4 board; JX-BLITZ-GUIDE Leona for 6 Bodyguard) | if Leona is not owned, field vi if owned, else tibbers; bench that flex first when Leona arrives |
| 8 | jax, nasus, seraphine, kennen, lillia, ksante, leona19, vi (JX-ACADEMY final eight) | if Vi is not owned, field tibbers or zeri if owned; bench that flex first when Vi arrives |
| 9 | the eight above, then zeri (JX-ACADEMY "Cap with Zeri"; JX-HEXKEY level 9 Zeri) | if Zeri is not owned, tibbers takes the slot; bench tibbers first when Zeri arrives |
| 10 | the nine above, then tibbers if owned | bench tibbers first. No guide makes level 10 the plan (JX-HEXKEY lists Dr. Mundo at 10; Mundo is not added). |

**Target traits** (`targetTraits`). `need` is the breakpoint this comp plays toward, not the trait's maximum.

| Trait name | Count these unit ids | need |
|---|---|---|
| Bodyguard | jax, nasus, kennen, lillia, ksante, leona19, tibbers | 6 |
| EDM | jax, vi | 2 |
| Indie | seraphine | 1 |
| Heartsteel | ksante | 1 |

(JX-ACADEMY / JX-HEXKEY / JX-TFTGUIDES active traits. JX-ALLGUIDES also lists K/DA 3 and Superstar; K/DA 3 needs Lillia + Leona + an emblem, which §6 covers as optional. Superstar is a Seraphine form, not a shop trait, and is handled in §9 / §10.)

---

## 4. Items

Use item ids from the appendix, not display names.

**Holder order** (`ITEM_PRIO`). Who receives the next craft or completed item.

`jax, nasus, seraphine, vi, zeri, ksante, leona19, lillia, kennen`

**Primary holders**: fill each of these to 3 completed items before leftover holders get a craft.

`jax, nasus`

**Leftover holders**: receive items only under the rule in the algorithm below.

`seraphine, vi, zeri, ksante, leona19, lillia, kennen`

**Tanks** (`TANK_IDS`) and **carries** (`CARRY_IDS`).

| Tanks | Carries | Early / tempo carry (`EARLY_CARRY`) |
|---|---|---|
| nasus, ksante, leona19, lillia, kennen, tibbers, annie | jax, seraphine, vi, zeri | none (Jax is the 2-cost carry from stage 2; JX-ACADEMY early board already puts Shojin / Titan's / BT on Jax) |

(`yunara` and `katarina` hold nothing. JX-ACADEMY early board gives Yunara no items.)

**Damage item ids** (follow the damage holder line):

`titan, bt, shojin, morello, void, ie, gs, eon, qss, lw, rb, db, sterak, hoj`

**Tank item ids** (follow the tank holder line):

`warmog, visage, crown, gargoyle, steadfast, claw, sunfire`

**Best-in-slot** (`BIS`). Up to 3 items that should be worn, in slam order. Extra ids after the third are fallbacks once the core is done.

| Unit id | Core (slot order) | Fallbacks | Duplicates allowed |
|---|---|---|---|
| jax | titan, bt, shojin | gs, eon, qss | no |
| nasus | warmog, visage, crown | gargoyle, steadfast, claw | no |
| seraphine | morello, void, shojin | blue, red | no |
| vi | tg | sterak, bt, titan | no |
| zeri | ie, shojin | lw | no |
| ksante | gargoyle, warmog, visage | crown, tg | no |
| leona19 | gargoyle, warmog, visage | crown, steadfast, claw | no |
| lillia | warmog, gargoyle, steadfast | claw, visage | no |
| kennen | gargoyle, warmog, visage | tg, crown, steadfast | no |
| tibbers | gargoyle, warmog, visage | crown, steadfast, claw | no |

(Jax: JX-ACADEMY final slot order Titan's, BT, Shojin. Nasus: JX-ACADEMY Warmog, Visage, Crownguard; Gargoyle fallback JX-METASRC / JX-METATFTCC. Seraphine: JX-ACADEMY Morello, Void, Shojin; Blue / Red from JX-TFTDESK-UNLOCK alternatives. Vi: Thief's Gloves JX-ACADEMY; other Vi items JX-METATFTCC. Zeri: JX-ACADEMY maxCap. K'Sante: JX-METASRC. Lillia / Kennen leftover tank items **unguided** beyond Thief's Gloves appearing on those units in METAsrc tables.)

**When Seraphine wears the Bodyguard Emblem** (§6), her core stays `morello, void` and `shojin` moves to the front of her fallbacks (the emblem takes one slot).

**Item assignment algorithm.** Numbered rules, in the order the coach applies them.

```
1. Only units that are owned and on the board may hold a craft or a completed item. Seraphine, Nasus and Tibbers count only after they are owned. Yunara and Katarina never hold an item. Lillia and Kennen hold tank items as temporary holders before Nasus is owned (rule 9) and as leftover tank holders after that.
2. Holder priority is jax, nasus, seraphine, vi, zeri, ksante, leona19, lillia, kennen, tibbers. Ties between two holders that both lack the item break by that order. A holder that already wears the item id is skipped. Vi's core is Thief's Gloves only; she is not filled with jax items while jax is owned and missing a core item.
3. Fill each primary holder (jax for the damage line, nasus for the tank line) to 3 completed items before a leftover holder of the same line gets a craft. A leftover holder receives an item only when the owned primary holder of that line is at 3 items, or when the primary holder does not list the item in its core or fallbacks, or already wears it. So Morellonomicon and Void Staff go straight to Seraphine, Infinity Edge goes to Zeri once she is owned, and tank leftovers go to K'Sante / Leona / Lillia / Kennen after Nasus is full.
4. Damage items go to jax, seraphine, vi, zeri. Tank items go to nasus, ksante, leona19, lillia, kennen, tibbers. A damage item is never placed on a tank-line unit and a tank item is never placed on a damage-line unit, except Titan's Resolve, Bloodthirster and Spear of Shojin, which are Jax core even though Titan's is tagged TANK in the item catalog. An item only goes to a holder whose core or fallback list contains it.
5. Craft the missing core item of the first holder, in rule 2 order, that is missing one and can take it now. When no owned holder is missing a core item, craft a fallback for the first holder missing one. When neither exists, hold the components on the bench. Never craft Infinity Edge or Last Whisper while Zeri is not owned (they have no other holder on this board); the components stay on the bench with a HOLD line (blocker "Zeri is not on your board yet").
6. No duplicate copies on one unit. Different units may each hold their own copy (Spear of Shojin on Jax, Seraphine and Zeri). Max copies of each id per unit: 1. Warmog's is belt + belt and still counts as one item.
7. A MOVE needs Reforger >= 1 and is allowed only if all of these hold: the item is in the target's core or fallback list; the target is strictly earlier in the rule 2 order than the source, or the source does not list the item; the target does not wear the item and has a free slot. Items never move off jax or nasus onto a lower holder. Placed components count as items for this rule. No MOVE is ever recommended back to the unit it just left. One clickable MOVE per Reforger in hand, in holder order then the item's rank in the target's core list.
8. If Jax (or Nasus) is only on the bench, treat him as the first holder anyway: field him first and do not craft his items onto another unit.
9. Before Nasus is owned, tank items go to Lillia, then Kennen. Once Nasus is owned, a tank item on Lillia or Kennen that Nasus lists (core or fallback) is MOVEd to Nasus when a Reforger pays for it; every move without a Reforger is a non-clickable STRATEGY advisory instead (§10). Jax has no temporary carry holder (JX-ACADEMY "Prioritize BIS on Jax items").
10. Never recommend PLACE and then REMOVE of the same item on the same unit, never recommend two MOVEs of one item in a row, never put an item on yunara or katarina, and never put a tank item on lillia or kennen while nasus is owned, on the board and lacks that id.
```

**Observable state, slot capacity, combine-from-another-unit.** The shared rules in `req/strategy-template.md` §4 apply unchanged (`ActionCapacity`, `craftRemoval.annotate`); JAXDD adds no copy of them.

**Thief's Gloves** (`tg`): candidates, in order, are `vi, lillia, kennen, ksante` (Vi: JX-ACADEMY, JX-HEXKEY; Lillia / Kennen / K'Sante: JX-METASRC item table, **unguided** as ordered candidates). Jax, Nasus and Seraphine (primary / second carry) are never candidates. Walk the candidates in order and `PLACE Thief's Gloves on` the first that has all 3 slots empty after the earlier lines of the same pass. Reasons follow the template wording. None empty: STRATEGY `HOLD Thief's Gloves on bench` with the template reason. A second copy takes the next empty candidate; leftovers collapse into one HOLD with `extra copy — …`.

**Completed-item mistakes** the ACTIONS list must correct.

`A damage item sits on nasus, ksante, leona19, lillia, kennen, tibbers, annie, yunara or katarina while a damage holder that lists it could use it: MOVE it (needs Reforger >= 1).`
`A tank item sits on jax, seraphine, vi or zeri while nasus, ksante, leona19, lillia or kennen could use it: MOVE it (needs Reforger >= 1). Titan's Resolve, Bloodthirster and Spear of Shojin on Jax are not mistakes.`
`A tank item sits on lillia or kennen while nasus is owned and lists it with a free slot: MOVE it to Nasus (needs Reforger >= 1).`
`The same, but the player has no Reforger left for it: STRATEGY: Move <item> from <unit> to <unit> as soon as you get a Reforger (same wording as K/DA Reroll). Never clickable.`
`The same item id is worn twice on one unit: no MOVE advice; list it as a mistake only.`

---

## 5. Components

**Loose components that follow the tank line** (`TANK_COMP_IDS`). Other components follow the damage line.

`belt, cloak` (Warmog's = belt + belt, Dragon's Claw = cloak + cloak. `vest` stays on the damage line because Titan's Resolve = bow + vest is Jax's first item; Crownguard = rod + vest is still crafted for Nasus by rule 5 when both halves are in hand and Nasus lacks it. `bow` stays on the damage line for Titan's and Void Staff.)

**Auto-combine rule.** The shared Set 19 rule applies (`set19AutoCombine`). Intended pairs are COMBINE lines. Blocked pieces stay on the bench with a HOLD line naming the target and the clash.

**Bench accounting rule.** Same as Jazz Jhin / K/DA Reroll: every bench or loot-strip piece is either referenced by a PLACE / COMBINE / MOVE line or has one `HOLD <name> on bench (<reason>)` line. JAXDD blockers: `no unit that can carry items is on your board yet`, `waiting for Nasus`, `Seraphine is not on your board yet`, `Zeri is not on your board yet`, `<Unit> has no free slot`, `<Unit> already has <item>`, the auto-combine blocker, and the fallback `no valid holder yet — keep it for the next BiS item`. No use: `no use yet — no BiS item for your current holders uses it`. Emblems: `no use yet — this comp only uses the Bodyguard Emblem and the K/DA Emblem, keep the <Emblem> for another comp`.

**Carousel / armory / augment component pick.**

`Score recipes in this interleaved order (JX-ACADEMY item priority "Spear of Shojin, Titan's Resolve, Bloodthirster", then Giant's Belt): Jax shojin, Jax titan, Jax bt, Nasus warmog, Nasus visage, Nasus crown, then Seraphine morello, void, shojin. Jax always counts (fielded first). Nasus counts for warmog always (Lillia / Kennen wear the first tank items before he arrives), the rest of his core once owned. Seraphine counts only once owned. Fallbacks score only after every core item of every counted holder is covered. A holder at 3 items counts for nothing. A recipe with one half in hand ranks its other half first; with both halves in hand it needs nothing. An item worn by the holder, finished on the loot strip, or (for Nasus) worn by Lillia or Kennen counts as covered. Ties break by this fixed component order: tear, sword, bow, vest, belt, cloak, rod, gloves. Return only components that score above 0, at most 5. With nothing owned the result is Tear of the Goddess, B.F. Sword, Recurve Bow, Chain Vest, Giant's Belt. (JX-ACADEMY carousel: Shojin, Titan's, BT, Giant's Belt; JX-METATFTCC carousel components: B.F. Sword, Giant's Belt, Tear, Rod. The interleave is the closest component form of JX-ACADEMY; the tie order is **unguided**.)`

**Components to hold uncrafted**

`sword + gloves (Infinity Edge) and bow + gloves (Last Whisper) are not combined while Zeri is not owned (§4 rule 5). bow + sword is Giant Slayer, a Jax fallback, and is craftable for Jax. pan + vest (Bodyguard Emblem) is combined only when Seraphine is owned and has a free slot (§6). spatula + rod (K/DA Emblem) is combined only when Seraphine is owned, has a free slot, and is not already wearing the Bodyguard Emblem (§6).`

### 5b. GUIDANCE (STRATEGY panel: Components and Items icon rows)

Implemented by `guidanceNeeds` and `preferredComponentIds` in `jaxdd.ts` plus the shared ranking in `src/logic/guidance.ts`. Recomputed from the live state on every update, no caching. Components come from `preferredComponentIds` (the §5 pick).

**Holder priority list:** `jax, nasus, seraphine, vi, zeri`

| Holder unit id | Tier 0 (slot order) | Tier 1 (fallbacks) | Always live? |
|---|---|---|---|
| jax | titan, bt, shojin | gs, eon, qss | yes (counted owned or not) |
| nasus | warmog, visage, crown | gargoyle, steadfast, claw | `warmog` always (an item worn by Lillia or Kennen counts as covered); the rest once Nasus is owned |
| seraphine | morello, void, shojin (morello, void when she wears an emblem) | blue, red | once owned |
| vi | tg | sterak, bt, titan | once owned |
| zeri | ie, shojin | lw | once owned |

**Generic tier-2 override:** `default`.

---

## 6. Emblems and artifacts

**Emblems.**

| Emblem id | Holder unit ids, in order | Does not go on | Trait effect |
|---|---|---|---|
| s19-bodyguard | seraphine | jax, nasus, kennen, lillia, ksante, leona19, tibbers, vi, zeri, annie, yunara, katarina | Seraphine gains Bodyguard (+1 on the shared trait strip), which is how the board can show 7 Bodyguard. Takes one of her 3 slots; her core becomes morello, void (§4). |
| s19-kda | seraphine | jax, nasus, kennen, ksante, vi, zeri, annie, yunara, katarina, tibbers | Seraphine gains K/DA. With Lillia and Leona that is K/DA 3 (JX-ALLGUIDES lists 3 K/DA; JX-HEXKEY lists the K/DA Emblem). Only placed when she is not wearing the Bodyguard Emblem. |

Emblem rule: PLACE the Bodyguard Emblem on Seraphine when it is a finished emblem on the bench (or loot strip), Seraphine is owned, on the board, and has a free slot after the earlier lines of the pass. COMBINE `pan + vest` into the Bodyguard Emblem for Seraphine when both are in hand and the same conditions hold (JX-ACADEMY `mainItem` is the Bodyguard Emblem; the holder is **unguided**). If the Bodyguard Emblem is not available, PLACE / COMBINE the K/DA Emblem on Seraphine under the same slot rule. Otherwise HOLD with the reason `for Bodyguard Emblem on Seraphine — Seraphine is not on your board yet` (or `— Seraphine has no free slot`). Every other emblem is skipped with the "no use yet" reason in §5. There is no EDM emblem (JX-NINJA-EDM).

**Artifacts** (ARTIFACT callout). Best first.

| Name | Icon path | Holder display name | Note (one sentence) |
|---|---|---|---|
| Dawncore | ../assets/artifact-generic.png | Jax | TFT Academy alt build and Mobalytics SeraGuards artifact list. |
| Lich Bane | ../assets/artifact-generic.png | Jax | Same two sources; Academy pairs it with Dawncore on a 2★ Jax. |
| Blighting Jewel | ../assets/artifact-generic.png | Jax | Mobalytics SeraGuards; Academy does not list it. |

(These artifacts are not in `data/items.yaml`. The ARTIFACT callout is display-only, same pattern as Jazz Jhin's Gold Collector / Fishbones. Do not add craft or PLACE advice for them.)

---

## 7. Positions

Board is 4 rows by 7 columns. Coordinates are `[row, col]`. Row `0` is the front. Row `3` is the back. Columns `0`–`6` run left to right. The UI shows 1-indexed.

**Positions are computed, not looked up.** `suggestPositions(placed, st)` keeps the existing selection (`ownedPlacedPool(st, placed)` then `selectForBoard(pool, boardCap(st), BOARD_PRIO)`; with `st` null use `placed` as is) and then computes every hex from the selected ids, the same pattern as Hyperpop Reroll, Jazz Jhin and K/DA Reroll. There is no end-game layout table. Sort the selected ids by id first so no step depends on input order.

**Goal board (level 8, Academy eight fielded).** Mirrored from JX-ACADEMY (Nasus [0,1], K'Sante [0,3], Vi [0,4], Lillia [0,5], Kennen [0,6], Jax [1,0], Leona [2,1], Seraphine [3,0]) so Seraphine stands in `[3,6]`, the hex the owner wants the back-corner carry on (same rule as Ziggs / Neeko). Jax is range 1 and stays in row 1 on that same side, matching Academy's second-row Jax and JX-METASRC "Jax in the second row".

```
row 0 (front)    Ke  Li  Vi  K'  .   Na  .
row 1              .   .   .   .   .   .   Ja
row 2              .   .   .   .   .   Le  .
row 3              .   .   .   .   .   .   Se
```

| Unit id | Hex [row, col] | Guide |
|---|---|---|
| kennen | [0,0] | JX-ACADEMY Kennen [0,6], mirrored |
| lillia | [0,1] | JX-ACADEMY Lillia [0,5], mirrored |
| vi | [0,2] | JX-ACADEMY Vi [0,4], mirrored |
| ksante | [0,3] | JX-ACADEMY K'Sante [0,3] (centre stays put) |
| nasus | [0,5] | JX-ACADEMY Nasus [0,1], mirrored |
| jax | [1,6] | JX-ACADEMY Jax [1,0], mirrored; JX-METASRC row 2 |
| leona19 | [2,5] | JX-ACADEMY Leona [2,1], mirrored |
| seraphine | [3,6] | JX-ACADEMY Seraphine [3,0], mirrored; owner's carry-corner rule |
| zeri | [3,5] | next to Seraphine; JX-ACADEMY maxCap puts Zeri in the opposite back corner [3,6], which this spec gives to Seraphine |
| tibbers | [0,0] | JX-ACADEMY maxCap: Tibbers replaces Kennen |

**Role data.** `UnitDef.range` (§2). Front group = `range <= 1` except Jax, who is a row-1 unit whenever selected. Zeri and Seraphine are back group. Do not keep a second melee list.

**Constants** (top of `jaxdd.ts`, same shape as K/DA Reroll's fixed hexes). These hexes are the mirrored Academy goal board. They are applied from the selected ids; they are not a lookup of the current hex board.

- `TANK_ORDER = ["ksante", "nasus", "lillia", "kennen", "leona19", "vi", "tibbers"]` (K'Sante is the centre tank of JX-ACADEMY, hex `[0,3]` before and after the mirror)
- `ANCHOR_HEX = [0, 3]`
- `FIXED_FRONT = { nasus: [0, 5], kennen: [0, 0], lillia: [0, 1], vi: [0, 2] }` (used only when K'Sante is the anchor)
- `JAX_HEX = [1, 6]`
- `LEONA_HEX = [2, 5]` (used when Nasus and K'Sante are both selected)
- `CARRY_HEX = [3, 6]`
- `BACK_ORDER = ["zeri"]`
- `ROW0_FILL = [5, 1, 2, 0, 4, 6, 3]`
- `OVERFLOW_FRONT_COLS = [5, 1, 2, 0, 4, 6, 3]` (row 2, then row 1 except `[1,6]`)
- `BACK_COLS = [6, 5, 4, 3, 2, 1, 0]`

**Algorithm.**

1. Split the selected ids into front (range <= 1, Jax excluded), Jax, and back groups.
2. If Jax is selected he takes `[1,6]`.
3. Anchor: if K'Sante is selected he takes `[0,3]`. Else the first selected id in `TANK_ORDER`, else the first other front unit by id, takes `[0,3]`.
4. If K'Sante is the anchor, each selected id in `FIXED_FRONT` takes that hex when it is free. Tibbers takes `[0,0]` only when Kennen is not selected (JX-ACADEMY: Tibbers replaces Kennen). If `[0,0]` is taken, Tibbers waits for step 7.
5. If Nasus is selected and was not placed in step 3 or 4, he takes `[0,5]` when free, else the first free hex of `ROW0_FILL`. When Nasus is the anchor he stays at `[0,3]`.
6. If Leona is selected, Nasus and K'Sante are both selected, and `[2,5]` is free, Leona takes `[2,5]`.
7. Every remaining front unit, `TANK_ORDER` first then other melee by id, takes the first free hex of row 0 in `ROW0_FILL` order, then row 2 in `OVERFLOW_FRONT_COLS` order, then row 1 except `[1,6]`. A front unit never goes to row 3.
8. Back group: Seraphine takes `[3,6]` when selected. Zeri takes `[3,5]` when selected and Seraphine is selected; otherwise Zeri takes `[3,6]`. Anyone else in the back group fills row 3 in `BACK_COLS` order. If row 3 is full, overflow into row 2. A back unit never goes to row 0.
9. Deterministic: the result depends only on the set of selected ids. It ignores input order, current hexes, stars, items, stage and call history.

Worked Case 12 board (level 8 eight): K'Sante `[0,3]`; fixed Nasus `[0,5]`, Kennen `[0,0]`, Lillia `[0,1]`, Vi `[0,2]`; Jax `[1,6]`; Leona `[2,5]`; Seraphine `[3,6]`. That is the §13 Case 12 expectation.

**Second layout:** `none`

**Sparse board.**

`One tank: it is the anchor at [0,3] (Kennen alone at level 3 stands at [0,3]). K'Sante, when selected, is always the anchor at [0,3]. Two tanks with K'Sante: K'Sante [0,3] and the other on its fixed hex (Nasus [0,5], Kennen [0,0], Lillia [0,1], Vi [0,2]). Two tanks with Nasus and no K'Sante: Nasus is the anchor at [0,3] and the other tank takes [0,5]. Jax, when selected, always takes [1,6]. Backline with Seraphine missing: Zeri, then any other ranged unit by id, takes [3,6].`

**Hard placement rules.**

`Range 1 units other than Jax never stand in row 3. Jax never stands in row 0 or row 3 while he is selected; he stays at [1,6]. Leona may stand in row 2 at [2,5] when Nasus and K'Sante are both selected. Seraphine never leaves [3,6] while she is selected. Range 2+ units never stand in row 0.`

**placementNotes** (same texts as Hyperpop / Jhin / K/DA): a back-group unit in row 0 gives `MOVE <Name> to the back row`; a front-group unit in row 3 gives `MOVE <Name> to the front row`; Jax in row 0 or row 3 gives `MOVE Jax to row 2, column 7`; any other unit off its computed hex gives `MOVE <Name> to row R, column C` (1-indexed). BENCH notes unchanged.

---

## 8. Unlocks

The coach can see stars, items on units, the hex board and stage, but not reroll counts.

| Unit id | Visible in coach state? | ORDER line while locked | ORDER line once the visible condition is met | Drop the line when | Shown in |
|---|---|---|---|---|---|
| seraphine | no | Unlock Seraphine — 4 rerolls before the 2-4 carousel | none | owned, or stage is 2-4 or later | ORDER |
| nasus | yes: some owned unit whose traits include Classical has 2 or more occupied slots (completed items, emblems, artifacts and components all count) | Unlock Nasus — put 2 items on a Classical champion | Unlock Nasus — unlocked, buy from shop | owned | ORDER |
| tibbers | yes: Annie is owned at 2★ or better and has at least 1 occupied slot | Unlock Tibbers — 2-star Annie holding 1 item | Unlock Tibbers — unlocked, buy from shop | owned | ORDER |

(Seraphine: existing Set 19 text; JX-ACADEMY "Roll 4 times before carousel to unlock Seraphine"; JX-MOBA-COMP. Nasus: JX-NINJA-NASUS "Equip the required number of items to a Classical champion"; JX-NASUS-UNLOCK fills in 2. Classical ids for the check: katarina, nasus, renata, samira, jhin, thresh, vladimir, plus any later Classical unit on the set. Tibbers: JX-NINJA-TIBBERS; JX-ACADEMY "play around early Annie to unlock Tibbers". The in-game text wins.)

Rising Star / Superstar are not shop unlocks. They are §10 STRATEGY lines. Superstar = 4 distinct owned champions at 3★ (JX-NINJA-SERA, JX-SUPERSTAR). The coach counts `st.stars[id] >= 3` over owned units; it does not need Seraphine to be on the board for the count, but the line is hidden while Seraphine is not owned.

---

## 9. Economy, leveling, and ORDER

| Name | Value | Meaning |
|---|---|---|
| `GOLD_INTEREST` | 50 | Interest cap. SAVE targets must be ≤ 50. |
| `HP_CRITICAL` | 30 | Bleed when more than 4 players remain. |
| `HP_LATE_CUT` | 50 | Bleed at 4 players left. |
| `HP_ALLIN_CUT` | 101 | At 3 or fewer players, spend all gold. |

**Overrides** of those cuts: `none`

**Interest disabled.** `Level up toward the next level gate in the table below. Do not SAVE.`

**Level curve.**

| Reach level | By stage | Only if this is true | Gold rule | Roll for | Do not |
|---|---|---|---|---|---|
| 4 | 2-3 | always | keep 10+ gold at 2-1, 20+ gold at 2-3; save toward the next interest step (up to 50) | none | buy XP before 2-3 |
| 5 | 3-1 | always | keep 30+ gold; save toward 50 | none | slow-roll at 5 (JX-MOBA-COMP levels 5 at 3-1 with 30+; the slow roll starts at 6) |
| 6 | 3-2 | always | from 3-2 on: hit 50 gold first, then each round only spend gold above 50 | jax, nasus, seraphine, then kennen, lillia | level to 7 while Jax is not 3★ and stage is before 4-5 |
| 7 | when Jax is 3★, and by 4-5 at the latest | Jax is 3★, or stage is 4-5 or later | only spend gold above 50 | nasus, seraphine, kennen, lillia that are not 3★ | level to 7 before 4-5 while Jax is not 3★ |
| 8 | 5-2 | always | level at the deadline even with unfinished 3★ units | leftover STAR3 ids | roll below the XP cost to level 8 before 5-2 |
| 9 | 6-5 | always | level at the deadline | none | none |
| 10 | none | never | none | none | level to 10 (no guide plays it as the plan) |

(Level 4 at 2-3 and no XP at 2-1: JX-MOBA-COMP, JX-TFTGUIDES, JX-METATFTCC, JX-BLITZ-GUIDE. Level 5 at 3-1: JX-MOBA-COMP, JX-TFTGUIDES, JX-METATFTCC. Level 6 at 3-2 slow roll above 50: JX-ACADEMY stage 3, JX-MOBA-COMP, JX-APEX, JX-TFTGUIDES, JX-METATFTCC, JX-METASRC. Stay at 6 until Jax 3★: JX-METASRC, JX-APEX, JX-MOBA-COMP. Deadline 4-5: JX-METASRC; see guides doc conflict 3. Level 8 at 5-2: JX-METASRC, JX-METATFTCC. Level 9 at 6-5: JX-MOBA-COMP, JX-TFTGUIDES. The 50-gold floor at level 7 is **unguided** beyond "slow roll" language that most guides attach to level 6. Deadlines beating unfinished 3★ units match the owner's coaching rule.)

**ORDER lines.** Exact text, in display order. Emit each as `ORDER: <text>`.

| # | Exact text (no `ORDER:` prefix) | Show while | Hide when |
|---|---|---|---|
| 1 | Do not buy XP before 2-3 (keep 10+ gold at 2-1) | stage is before 2-3 and level is 3 or lower | stage is 2-3 or later, or level is 4 or higher |
| 2 | Unlock Seraphine — 4 rerolls before the 2-4 carousel | Seraphine is not owned and stage is before 2-4 | Seraphine is owned, or stage is 2-4 or later |
| 3 | Unlock Nasus — put 2 items on a Classical champion | Nasus is not owned and no owned Classical unit has 2 occupied slots | Nasus is owned, or the condition is met (row 4 replaces it) |
| 4 | Unlock Nasus — unlocked, buy from shop | Nasus is not owned and a Classical unit has 2 occupied slots | Nasus is owned |
| 5 | Level 4 at 2-3 (20+ gold) | level is 3 or lower | level is 4 or higher |
| 6 | Level 5 at 3-1 (30+ gold) | level is 4 | level is 5 or higher |
| 7 | Level 6 at 3-2 | level is 5 | level is 6 or higher |
| 8 | Stage 3 at level 6 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50) | level is 6 and stage is 3-2 to 4-5 | level is not 6, or stage is 4-6 or later |
| 9 | Level 7 once Jax is 3★ — until then stay at 6 and only roll gold above 50 | level is 6, stage is before 4-5, and Jax is not 3★ | level is 7 or higher, stage is 4-5 or later, or Jax is 3★ |
| 10 | Level 7 — Jax is 3★ | level is 6, stage is before 4-5, and Jax is 3★ | level is 7 or higher, or stage is 4-5 or later |
| 11 | Level 7 by 4-5 — level deadline beats unfinished 3★ units | level is 6 and stage is 4-5 or later | level is 7 or higher |
| 12 | Unlock Tibbers — 2-star Annie holding 1 item | Tibbers is not owned, Annie is owned, and the visible condition is not met | Tibbers is owned, Annie is not owned, or the condition is met (row 13 replaces it) |
| 13 | Unlock Tibbers — unlocked, buy from shop | Tibbers is not owned and Annie is 2★ with 1 item | Tibbers is owned |
| 14 | Level 8 at 5-2 | level is 7 | level is 8 or higher |
| 15 | Level 9 at 6-5 — add Zeri | level is 8 | level is 9 or higher |

"Stage before 2-3" and similar comparisons use the existing stage-compare helper; a missing or invalid stage counts as the earliest stage.

**ORDER lines the player may hide** (`hideableOrderPatterns`).

`Unlock Seraphine`

**ACTION lines the player may hide** (`hideableActionPatterns`).

`none`

---

## 10. Callouts

The UI files a line by its wording (`actionSection` in `src/ui/view.ts`). `GUIDANCE`, `PLAY` and `Unlock` are built by the shared encoder, never as prose.

**PLAY entries** (`DecideResult.play`):

| Condition | Unit id | Reason (exact, shown after the unit name and a colon) |
|---|---|---|
| this strategy is selected | jax | level 6 slow roll above 50 gold for 3★ Jax, Nasus and Seraphine, then 6 Bodyguard and Vi |

**Unlock bullets** (`DecideResult.unlocks`): `none`. Seraphine, Nasus and Tibbers stay in ORDER (§8, §9).

| Callout | Exact sentence | Show when | Hide when |
|---|---|---|---|
| STRATEGY | GUIDANCE: Components row (up to 5 icons, §5) and Items row (exactly 10 icons, §5b) | always (first STRATEGY bullet) | never |
| STRATEGY | PLAY (numbered sub-item) Jax: level 6 slow roll above 50 gold for 3★ Jax, Nasus and Seraphine, then 6 Bodyguard and Vi | this strategy is selected | never |
| STRATEGY | BUILD Jax: Titan's Resolve, Bloodthirster, Spear of Shojin. | Jax is owned and does not wear all three of titan, bt, shojin | Jax wears all three, or is not owned |
| STRATEGY | BUILD Nasus: Warmog's Armor, Spirit Visage, Crownguard. | Nasus is owned and does not wear all three of warmog, visage, crown | Nasus wears all three, or is not owned |
| STRATEGY | BUILD Seraphine: Morellonomicon, Void Staff, Spear of Shojin. | Seraphine is owned, does not wear an emblem, and does not wear all three of morello, void, shojin | she wears all three, wears an emblem, or is not owned |
| STRATEGY | BUILD Seraphine: Morellonomicon, Void Staff. | Seraphine is owned, wears an emblem, and does not wear both morello and void | she wears both, or is not owned |
| STRATEGY | SAVE to N gold. (N is the next interest step above current gold, at most 50; existing `saveLine` wording) | level is 3, 4 or 5, stage is before 3-2, interest is not disabled and gold is below N | gold is N or more, level is 6 or higher, or stage is 3-2 or later |
| STRATEGY | STAY at level 6. Hold XP until Jax is 3-star | level is 6, stage is before 4-5, and Jax is not 3★ | Jax is 3★, level is 7 or higher, or stage is 4-5 or later |
| STRATEGY | STRATEGY: Superstar needs 4 different 3-star champions (now N). One of Kennen or Lillia is enough. | Seraphine is owned and N < 4 (N = count of distinct owned units with stars >= 3) | N >= 4, or Seraphine is not owned |
| STRATEGY | STRATEGY: Kennen or Lillia 3-star is too far — stop chasing the last 3-star and field 6 Bodyguard | stage is 4-1 or later, Seraphine is owned, Jax / Nasus / Seraphine are 3★, neither Kennen nor Lillia is 3★, and fewer than 6 Bodyguard units are on the hex board | any of those conditions fails |
| ACTIONS | ROLL above 50 gold for 3★ <names>. Stop at 50 | level is 6 or 7; stage is 3-2 or later; gold is above 50; <names> is not empty. <names> = the owned, not-3★ STAR3 ids in STAR3 order, at most 3, joined "A, B and C" | gold is 50 or less, <names> is empty, level is 8 or higher, or a LEVEL / BUY XP line from this table applies |
| ACTIONS | LEVEL up to N. Do not roll | the §9 gate for level N is met, level is below N, and XP needed is 0 | level is N or higher |
| ACTIONS | BUY XP to level N (G gold). Do not roll | the §9 gate for level N is met, level is below N, and gold covers G | level is N or higher |
| ACTIONS | Play the board | level is 8 or higher and no LEVEL / BUY XP line applies | a LEVEL or BUY XP line applies |
| ACTIONS | PLACE <item name> on <unit name>. | §4 rules 1 to 5 name that holder, or §6 names Seraphine for an emblem | the item is worn, or the holder is not on the board |
| ACTIONS | MOVE <item name> off <unit name> onto <unit name>. | §4 rule 7 allows it and a Reforger pays for it | Reforger is 0, or the move would reverse the last MOVE |
| STRATEGY | STRATEGY: Move <item> from <unit> to <unit> as soon as you get a Reforger | §4 rule 7 or rule 9 allows the move, no Reforger pays for it, and the target is owned with a free slot | the item is on the target, the target has no free slot, or the target is not owned |

(Superstar line: JX-ACADEMY tip, JX-NINJA-SERA. The stage 4-1 trigger on the "too far" line is **unguided**; the advice itself is JX-ACADEMY stage 4.)

**ACTIONS priority** (top of the list first).

`Default: (1) HP / bleed (2) board mistakes (3) item mistakes (4) craft or place now (5) roll / level / econ (6) longer-term notes.`

**Guards.**

`Never MOVE an item off Jax or Nasus onto a lower holder in §4 holder order.`
`Never recommend a PLACE followed by a REMOVE of the same item on the same unit.`
`Never recommend two MOVEs of the same item in a row.`
`Do not show any item, BUILD, PLACE or BENCH advice for Seraphine, Nasus or Tibbers while they are not owned (quest units).`
`Never advise buying XP to level 7 before 4-5 while Jax is not 3★ (the STAY line applies instead), unless HP is below the bleed cut or 3 or fewer players remain.`
`At 3 or fewer players the existing "N players left. Spend all gold" line applies and the ROLL line drops its 50-gold floor; while HP is below the bleed cut the HP line comes first and the floor is dropped the same way.`
`The ROLL line and a LEVEL / BUY XP line never show together; the level line wins.`

---

## 11. Pivots

**Pivot table.**

`none`. No fetched guide names a switch from JAXDD to Hyperpop Reroll, Ionic Spark, Jazz Jhin or K/DA Reroll. JX-MOBA-COMP's Renata substitute stays inside this strategy and is not a PIVOT. The coach never changes `state.strategy` (Case 11).

**Contested checkboxes.**

`ignore` (standing rule: no Contested checkbox, field or flag).

**When the opener is still alive** (pivot lines must stay hidden):

`Always: this strategy emits no PIVOT line.`

---

## 12. Augments

Ordered augment ids from `src/sets/19/augments.ts`, best first. This list turns on the AUGMENTS rail.

`portable-forge, living-forge, forged-in-strength, heroic-grab-bag, submit-to-the-pit, stats-on-stats, stats-on-stats-ii, boxing-lessons, frontline-foundation, prismatic-ticket, barons-lair, trade-sector, pandoras-bench, team-building, partial-ascension, latent-forge, ascension, weight-the-worth, celestial-blessing-iii, tons-of-stats-gold`

(First eight: JX-ACADEMY order. Frontline Foundation: JX-ACADEMY overlay. Then JX-TFTGUIDES SeraGuards list, then JX-METASRC Trade Sector / Pandora's Bench, then JX-METATFTCC / METAsrc combat leftovers that exist in the catalog. Duplicate ids removed. Every id was checked against `augments.ts` on Dec 19. Star Attraction is an encounter, not an augment, and is omitted because the coach cannot see encounters.)

---

## 13. Acceptance cases

Lock each case in `tests/sets/19/strats/jaxdd.test.ts` with the suite's `st()` helper; cite the guide ids in the test comments. "stars" lists owned units; "hexes" lists the board. Position cases call `suite.sets.suggestPositions(s.placed, s)` with every input hex set to `[3,3]`; expected hexes were worked out by hand from §7, so **re-derive any that disagree and report them; do not silently change expectations.**

### Case 1 — `first-slam-on-jax`

```text
set: set19
strategy: jaxdd
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: jax 1, kennen 1, lillia 1
comps: sword, tear
worn: none
bench: none
hexes: kennen [0,3], lillia [0,5], jax [1,6]
```

- Must show: `PLACE Spear of Shojin on Jax.`
- Must not show: `PLACE Spear of Shojin on Lillia.`
- Must not show: `PLACE Spear of Shojin on Kennen.`
- Callout: ACTIONS (JX-ACADEMY: prioritize BIS on Jax; early board already has Shojin on Jax)

### Case 2 — `titans-on-jax`

```text
set: set19
strategy: jaxdd
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: jax 1, kennen 1, lillia 1
comps: bow, vest
worn: none
bench: none
hexes: kennen [0,3], lillia [0,5], jax [1,6]
```

- Must show: `PLACE Titan's Resolve on Jax.`
- Must not show: `PLACE Titan's Resolve on Kennen.`
- Callout: ACTIONS (JX-ACADEMY item priority)

### Case 3 — `warmog-on-lillia-before-nasus`

```text
set: set19
strategy: jaxdd
stage: 2-3
level: 4
gold: 20
hp: 90
players: 8
stars: jax 1, lillia 2, kennen 1
comps: belt, belt
worn: none
bench: none
hexes: kennen [0,3], lillia [0,5], jax [1,6]
```

- Must show: `PLACE Warmog's Armor on Lillia.`
- Must not show: `PLACE Warmog's Armor on Jax.`
- Callout: ACTIONS (§4 rule 9)

### Case 4 — `nasus-locked-not-recommended`

```text
set: set19
strategy: jaxdd
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: jax 1, kennen 1, katarina 1
comps: none
worn: none
bench: none
hexes: kennen [0,3], jax [1,6], katarina [0,5]
```

- Must show: `ORDER: Unlock Nasus — put 2 items on a Classical champion`
- Must not show: a PLAY / buy recommendation for Nasus
- Callout: ORDER (JX-NASUS-UNLOCK)

### Case 5 — `nasus-unlocked-buy`

```text
set: set19
strategy: jaxdd
stage: 2-3
level: 4
gold: 20
hp: 90
players: 8
stars: jax 1, kennen 1, katarina 1
comps: none
worn: katarina: shojin, titan
bench: none
hexes: kennen [0,3], jax [1,6], katarina [0,5]
```

- Must show: `ORDER: Unlock Nasus — unlocked, buy from shop`
- Must not show: `Unlock Nasus — put 2 items on a Classical champion`
- Callout: ORDER

### Case 6 — `seraphine-unlock-before-carousel`

```text
set: set19
strategy: jaxdd
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: jax 1, kennen 1
comps: none
worn: none
bench: none
hexes: kennen [0,3], jax [1,6]
```

- Must show: `ORDER: Unlock Seraphine — 4 rerolls before the 2-4 carousel`
- Callout: ORDER (JX-ACADEMY)

### Case 7 — `stay-at-6-until-jax-3`

```text
set: set19
strategy: jaxdd
stage: 3-5
level: 6
gold: 52
hp: 70
players: 7
stars: jax 2, nasus 2, seraphine 2, kennen 2, lillia 2, ksante 1
comps: none
worn: jax: titan, bt, shojin
bench: none
hexes: kennen [0,0], lillia [0,1], ksante [0,3], nasus [0,5], jax [1,6], seraphine [3,6]
```

- Must show: `STRATEGY: STAY at level 6. Hold XP until Jax is 3-star` and `ROLL above 50 gold for 3★ Jax, Nasus and Seraphine. Stop at 50`
- Must not show: `BUY XP to level 7`
- Callout: STRATEGY / ACTIONS (JX-METASRC; JX-ACADEMY slow roll above 50)

### Case 8 — `level-7-deadline`

```text
set: set19
strategy: jaxdd
stage: 4-5
level: 6
gold: 50
hp: 60
players: 6
stars: jax 2, nasus 2, seraphine 2, kennen 2, lillia 2, ksante 1
comps: none
worn: jax: titan, bt, shojin
bench: none
hexes: kennen [0,0], lillia [0,1], ksante [0,3], nasus [0,5], jax [1,6], seraphine [3,6]
```

- Must show: `ORDER: Level 7 by 4-5 — level deadline beats unfinished 3★ units` and a LEVEL or BUY XP line to 7
- Must not show: `STAY at level 6`
- Callout: ORDER / ACTIONS

### Case 9 — `wrong-holder-shojin-on-nasus`

```text
set: set19
strategy: jaxdd
stage: 3-2
level: 6
gold: 50
hp: 80
players: 8
stars: jax 2, nasus 2, seraphine 1, kennen 2, lillia 2
comps: none
worn: nasus: shojin
bench: none
hexes: kennen [0,0], lillia [0,1], nasus [0,5], jax [1,6], seraphine [3,6]
reforger: 1
```

- Must show: `MOVE Spear of Shojin off Nasus onto Jax.`
- Callout: ACTIONS (§4 rule 7)

### Case 10 — `thiefs-gloves-on-vi`

```text
set: set19
strategy: jaxdd
stage: 5-2
level: 8
gold: 40
hp: 50
players: 5
stars: jax 3, nasus 3, seraphine 3, kennen 3, lillia 2, ksante 2, leona19 1, vi 1
comps: none
worn: jax: titan, bt, shojin; nasus: warmog, visage, crown; seraphine: morello, void, shojin
bench: tg
hexes: kennen [0,0], lillia [0,1], vi [0,2], ksante [0,3], nasus [0,5], jax [1,6], leona19 [2,5], seraphine [3,6]
```

- Must show: `PLACE Thief's Gloves on Vi.`
- Must not show: `PLACE Thief's Gloves on Jax.`
- Callout: ACTIONS (JX-ACADEMY Vi holds Thief's Gloves)

### Case 11 — `no-pivot`

```text
set: set19
strategy: jaxdd
stage: 4-2
level: 7
gold: 30
hp: 40
players: 6
stars: jax 2, nasus 2, seraphine 1, kennen 1, lillia 1
comps: none
worn: none
bench: none
hexes: kennen [0,0], lillia [0,1], nasus [0,5], jax [1,6], seraphine [3,6]
```

- Must not show: any line starting with `PIVOT`
- Callout: STRATEGY
- After the recommendation, `state.strategy` is still `jaxdd`

### Case 12 — `goal-positions`

```text
set: set19
strategy: jaxdd
stage: 5-2
level: 8
gold: 40
hp: 50
players: 5
stars: jax 3, nasus 3, seraphine 3, kennen 3, lillia 3, ksante 2, leona19 2, vi 1
comps: none
worn: none
bench: none
hexes: every owned unit placed at [3,3]; call suggestPositions
```

- Must show hexes: kennen [0,0], lillia [0,1], vi [0,2], ksante [0,3], nasus [0,5], jax [1,6], leona19 [2,5], seraphine [3,6]
- Callout: none (positions result). Guide: JX-ACADEMY mirrored.

### Case 13 — `superstar-count`

```text
set: set19
strategy: jaxdd
stage: 4-1
level: 7
gold: 50
hp: 55
players: 6
stars: jax 3, nasus 3, seraphine 3, kennen 2, lillia 2, ksante 1, leona19 1
comps: none
worn: none
bench: none
hexes: kennen [0,0], lillia [0,1], ksante [0,3], nasus [0,5], jax [1,6], leona19 [2,5], seraphine [3,6]
```

- Must show: `STRATEGY: Superstar needs 4 different 3-star champions (now 3). One of Kennen or Lillia is enough.`
- Callout: STRATEGY (JX-ACADEMY tip)

### Case 14 — `tibbers-not-before-unlock`

```text
set: set19
strategy: jaxdd
stage: 3-2
level: 6
gold: 50
hp: 80
players: 8
stars: jax 2, nasus 2, annie 1, kennen 2, lillia 2
comps: none
worn: none
bench: none
hexes: kennen [0,0], lillia [0,1], nasus [0,5], jax [1,6], annie [0,2]
```

- Must not show: a field / buy recommendation for Tibbers
- Callout: ORDER / ACTIONS (JX-NINJA-TIBBERS)

### Case 15 — `other-strategies-unchanged` (regression)

- Before changing any source file, copy `tests/golden/recommendations.json` aside. After the change, regenerate and diff: every existing key (`__set19__hyperpop-reroll`, `__set19__ionic`, `__set19__jhin`, `__set19__kda`, every `__set18__*`) must be byte-identical. New keys for `__set19__jaxdd` may be added.
- Pin `suggestPositions` for two Hyperpop boards, two Jazz Jhin boards, one K/DA board, one Ionic board, one Eclipse board and one Teemo board; they must pass with no edit outside the files Appendix B lists.
- The existing test that `hyperpop-reroll` is `strategies[0]` still passes.
- After `SHEETS.unit.rows` becomes 8, sprites 0, 20, 44, 51, 53 and 63 still point at the same pixel tile.
- Callout: none

---

## 14. Reference guides (required for every new strategy)

Completed before §2–§13. File: `req/set19-jaxdd-guides.md` (Dec 19 2026, patch 19.2b). Cross-check, conflicts and unguided decisions live there. This section is the pointer the template requires; do not duplicate the guide table here.

---

## Appendix A — Ids the spec must use

**Components:** `sword` `bow` `rod` `tear` `vest` `cloak` `belt` `gloves` `spatula` `pan`

**Completed items:** `arch` `bt` `blue` `db` `eon` `gs` `rb` `hoj` `gb` `ie` `jg` `kraken` `lw` `morello` `nashor` `qss` `dcap` `red` `shojin` `sterak` `flail` `void` `helm` `bramble` `crown` `claw` `even` `gargoyle` `spark` `vow` `visage` `steadfast` `sunfire` `tg` `titan` `warmog`

**Tactician:** `tcrown` `tcape` `tshield`

**Set 19 emblems:** `s19-arcanist` `s19-beachpop` `s19-bodyguard` `s19-choreographer` `s19-classical` `s19-frontman` `s19-heartsteel` `s19-hitmaker` `s19-hyperpop` `s19-illbeats` `s19-ionicspark` `s19-jazz` `s19-juggernaut` `s19-kda` `s19-manager` `s19-pentakill` `s19-prodigy` `s19-renegade` `s19-rock` `s19-slayer` `s19-swiftstriker` `s19-truedamage`

(Recipes used here: titan = bow + vest, bt = sword + cloak, shojin = tear + sword, morello = belt + rod, void = bow + tear, warmog = belt + belt, visage = belt + tear, crown = rod + vest, ie = sword + gloves, lw = bow + gloves, tg = gloves + gloves, gargoyle = vest + cloak; s19-bodyguard = pan + vest; s19-kda = spatula + rod.)

---

## Appendix B — Where a filled spec lands

| Spec | Code |
|---|---|
| §1 dropdown order | `<script src="sets/19/strats/jaxdd.js">` in `src/index.html` directly after `sets/19/strats/kda.js`, and `<script src="sets/19/strats/jaxdd-strategy.js">` directly after `sets/19/strats/kda-strategy.js`. Same two entries, same positions, in the `rels` list of `tests/coach-page.ts`. Confirm `scripts/validate-scripts.js` passes. |
| §2 new units / traits | `src/sets/19/set.ts` `units`, `traits`, new `bodyguard` / `edm` arrays, `SET19_UNLOCK` comment; `assets/units.png` 8th row and `SHEETS.unit.rows = 8` in `src/data.ts` |
| §3 board, §4 holders, §7 hexes | `BOARD_PRIO`, `ITEM_PRIO`, `STAR3`, `FRONT`, `TANK_IDS`, `CARRY_IDS`, position constants and `suggestPositions` / `placementNotes` in `jaxdd.ts` |
| §4 algorithm | `suggestBuilds`, `itemDest`, `relocateDest`, `itemNotes` in `jaxdd.ts` |
| §5 components, §5b | `preferredComponentIds`, `guidanceNeeds` on the `registerStrategy` object |
| §6 emblems | Emblem PLACE / COMBINE / HOLD branch inside `suggestedActions` |
| §6 artifacts | `artifacts` on the `registerStrategy` object |
| §8 / §9 ORDER, curve | `questUnitIds` (in `jaxdd-strategy.ts`), `decide`, `saveLine`, `buyXpLine`, `orderLines` |
| §10 PLAY, callouts | `DecideResult.play`, STRATEGY / ACTIONS lines |
| §11 pivots | none |
| §12 augments | `rankAugments` returning the §12 list |
| §13 cases | `tests/sets/19/strats/jaxdd.test.ts` |
| §14 guides | `req/set19-jaxdd-guides.md`; guide ids in code comments, spec cells and test comments |

JAXDD fits one module (`src/sets/19/strats/jaxdd.ts`, same shape as `kda.ts`) plus the facade `jaxdd-strategy.ts`. Do not edit `hyperpop-reroll/`, `ionic.ts`, `jhin.ts`, `jhin-strategy.ts`, `kda.ts`, `kda-strategy.ts`, shared helpers, or any Set 18 file. If a shared helper truly needs a change, stop and report it instead.

Wire-up after the code exists:

1. Script tags and `rels` entries as above.
2. `tests/sets/19/strats/jaxdd.test.ts` with Cases 1–15. Run `npm run lint` and `npm test`.
3. One row in the Set 19 strategy table of `req/site-requirements.md` (after K/DA Reroll): `| **JAXDD** | `jaxdd` | Level-6 slow roll for 3★ Jax, Nasus and Seraphine; 6 Bodyguard and Vi (`req/set19-jaxdd.md`) |`, and one row in its tests table for `jaxdd.test.ts`.
4. `req/set19-jaxdd-guides.md` exists and the code cites its ids; every **unguided** decision carries `// UNGUIDED: <reason>`.
5. Final report: files changed, any expected value in §13 you had to correct and why, the golden diff summary (only new `__set19__jaxdd` keys), and whether the four tiles were added or set to `fallback: true`.

---

## Appendix C — Source notes (informational; nothing here is implemented)

**Alternatives not specced (report to the owner).**
- Blitz "Jax's Instant Crush" and PivotTFT "Bodyguard Jax Reroll": same Jax items and level-6 plan, Renata instead of Seraphine, Classical 2. That is a different backline.
- TFT Desk "Bodyguard Kennen": same eight units, Kennen is the carry because of the He's Electric augment.
- METAsrc "Bodyguard Jax": 5 Bodyguard with Kai'Sa for Swiftstriker. Academy says Swiftstriker is not important.
- AllGuides level 6 at 3-1 was rejected (conflict 2 in the guides doc).

**Data not verified.** MetaTFT.com had no readable JAXDD cluster. HexKey tips are an Academy reprint. Nasus unlock "2 items" comes from TFTraits and Hex & Roll because tft.ninja still prints "required number".
