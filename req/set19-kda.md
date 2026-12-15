# Strategy spec

Copy this file to `req/<setId>-<strategyId>.md` (example: `req/set19-hyperpop-reroll.md`) and replace every placeholder. A filled copy is the source of truth for implementing the strategy. Write `none` for a section that does not apply. Leave nothing blank and do not leave anything undecided.

Implement from the filled file only. Do not invent units, items, gold floors, hexes, pivot lines, or player-facing sentences that this file does not contain. If a required cell is missing, stop and ask.

Reference implementation: Set 19 Hyperpop Reroll (`src/sets/19/strats/hyperpop-reroll/`). Smaller strategies are one file, as in `src/sets/19/strats/ionic.ts`.

**New strategy notice.** This spec adds a new Set 19 strategy, `kda` ("K/DA Reroll"), in a new file `src/sets/19/strats/kda.ts` plus a small facade `src/sets/19/strats/kda-strategy.ts` (same shape as `jhin-strategy.ts`, it passes `questUnitIds` to `StrategyFacade`). It adds seven units to `src/sets/19/set.ts` (§2). Nothing else changes behaviour: Hyperpop Reroll, Ionic Spark, Jazz Jhin, the Juggernaut Vayne spec and every Set 18 strategy keep their output, and Case 30 (regression) locks that in. Standing rules that apply to every line below: never add a "Contested" checkbox, field or flag; `hyperpop-reroll` stays `strategies[0]` and the default; no "round won" button (the existing Increment button is the manual advance); a MOVE of a completed item needs Reforger >= 1, and with 0 Reforgers the coach only shows a non-clickable STRATEGY advisory; positions are computed from the live board (§7), never looked up from the end-game board.

**Guides.** Every decision below cites guide ids from `req/set19-kda-guides.md` (written first, Dec 15 2026). Decisions no guide supports are marked **unguided** and listed in that file's "Possible mismatches to review". In code, carry the same ids in comments (`// Guide: K-ACADEMY, K-BLITZ-GUIDE` or `// UNGUIDED: <reason>`).

**Code constraints.** TypeScript target ES5, lib ES2015, `module: None` (classic scripts, no imports). Use `indexOf`, not `includes`; no `Object.entries/values`. The two new source files must be added to `src/index.html` and to the `rels` list in `tests/coach-page.ts` in the same relative order (Appendix B).

---

## 1. Identity

| Field | Value |
|---|---|
| Set id | `set19` |
| Strategy id | `kda` (stored on coach state and game files) |
| Display name | `K/DA Reroll` (TFT Academy titles it "K/DA RE/ROLL", Blitz "K/DA Reroll", Mobalytics "K/DA Rising Stars") |
| One-line style | `Level 5 slow roll above 50 gold for 3★ Neeko, Lillia and Gragas; level 6 for 3★ Gragas and Seraphine, level 7 for 3★ Evelynn; push K/DA to 13, then 15 star levels with Leona and Akali` |
| Patch / date the numbers come from | `19.1c, Dec 15 2026 (TFT Academy K/DA RE/ROLL updated Dec 14 2026; Blitz comp stats and comp guide read Dec 15 2026; Mobalytics updated Dec 9 2026; tftguides.net updated Dec 15 2026)` |
| Sources | `K-ACADEMY (final board, items, board indexes, stage tips, augments, carousel); K-BLITZ-GUIDE (level timings, Akali unlock path, positions, Akali items); K-BLITZ-STATS (115,487 games, avg 4.62, core items, flex variations); K-BLITZ-ARTICLE (star-level counting, 13/15 breakpoints, augments, mistakes); K-MOBA-COMP and K-MOBA-GUIDE (level stages, K/DA Emblem on Seraphine); K-LACASITA, K-TFTDESK, K-TFTGUIDES, K-METASRC (items, positions, unlocks); K-NINJA and K-WIKI (costs, traits, ranges, unlock text); K-TFTIPS-192 (19.2 PBE changes). Full list and cross-check: req/set19-kda-guides.md.` |
| Guides doc | `req/set19-kda-guides.md` |
| Provisional | yes. If yes, the date to refresh: `Dec 16 2026 (patch 19.2; tftanalytics.com lists 19.2 for Dec 15 Pacific, TFTips and this repo's earlier specs expect Dec 16; refresh once the official notes are up)` |
| Dropdown order | `5` (integer; lower registers first). `src/index.html` registers hyperpop-reroll (1), ionic (2), jhin (3); order 4 is reserved by the Juggernaut Vayne spec (`req/set19-juggernaut-vayne.md`), which is not implemented yet. K/DA Reroll registers after all of them, so `hyperpop-reroll` stays the first registered strategy, `strategies[0]`, and the default. If Juggernaut Vayne is still not implemented when this lands, K/DA Reroll is simply the 4th entry in the dropdown; do not renumber anything. |

**Provisional caveats (19.1c numbers; refresh after 19.2).** K-TFTIPS-192 (PBE preview, values may change): Neeko confetti damage 70/105/155 to 74/110/165 (buff); Lillia heal 305/375/575 to 330/400/600 (buff); Ekko rewind 30% to 35% (buff); Gragas heal 79/100/136 to 74/94/127 per second (nerf; his ability still grows 12% per 3★ K/DA ally); Seraphine damage 550/825/1160 to 520/780/1150 (nerf); Evelynn magic resist ignore 40% to 35% (nerf); K/DA Akali Vulnerable 10% to 8% (nerf); Leona 3★ shield 2000 to 1500. No 19.2 change to the K/DA trait itself was listed. None of these change a rule in this spec; refresh the guides doc and the item tables after 19.2.

---

## 2. Units

One row per champion this strategy fields, buys, or uses as a tempo holder. `Unit id` must match `src/sets/<n>/set.ts`. New units need a roster row; existing units need only the id plus the columns that differ from the set file.

Seven units are new to `src/sets/19/set.ts`; `leona19` and `seraphine` already exist. Costs, traits and ranges are verified against K-NINJA (game files, build 19.1.0.6056524) and K-WIKI (base statistics, Range column, 1★ row), cross-checked with K-BLITZ-ARTICLE and K-MOBA-GUIDE.

| Unit id | Name | New unit? | Cost | Traits (exact set names) | Role | In shop from the start? | Sprite index or “existing” |
|---|---|---|---|---|---|---|---|
| neeko | Neeko | yes | 1 | K/DA, Encore, Prodigy | main AP carry, 3★ roll target | yes | 64 |
| lillia | Lillia | yes | 1 | K/DA, Bodyguard | early tank, temporary tank holder before Gragas, 3★ roll target | yes | 63 |
| gragas | Gragas | yes | 2 | K/DA, Juggernaut | main tank, 3★ roll target | yes | 65 |
| seraphine | Seraphine | no | 2 | Indie | second AP carry, 3★ roll target, K/DA Emblem holder | no (quest, §8) | existing (51) |
| evelynn | Evelynn | yes | 3 | K/DA, Renegade | melee AP carry, 3★ roll target at level 7 | no (quest, §8) | 66 |
| leona19 | Leona | no | 4 | K/DA, Bodyguard, Manager | tank, K/DA and Bodyguard count | yes | existing (44) |
| akalikda | Akali | yes | 5 | K/DA | AD carry, K/DA count | no (quest, §8) | 69 |
| ekko | Ekko | yes | 3 | True Damage, Juggernaut, Prodigy | flex tank (Juggernaut 2 with Gragas, Prodigy 2 with Neeko), never holds items | yes | 68 |
| kaisa | Kai'Sa | yes | 3 | K/DA, Trickshot | level 9 K/DA count (level 8 filler while Akali is locked), never holds items | yes | 67 |

New roster rows (append after `yuumi` in `units`, under a comment `/* K/DA Reroll (req/set19-kda.md) — sprites 63–69 */`; the `ranked` lists are the §4 BiS core then fallbacks, so the generic GUIDANCE and Suggested Items modal read sensible items):

```ts
{ id: "lillia", name: "Lillia", cost: 1, traits: ["K/DA", "Bodyguard"], ranked: ["warmog", "gargoyle", "steadfast", "claw", "even"], sprite: 63, range: 1 },
{ id: "neeko", name: "Neeko", cost: 1, traits: ["K/DA", "Encore", "Prodigy"], ranked: ["shojin", "jg", "flail", "dcap", "arch", "blue"], sprite: 64, range: 4 },
{ id: "gragas", name: "Gragas", cost: 2, traits: ["K/DA", "Juggernaut"], ranked: ["gargoyle", "visage", "crown", "warmog", "steadfast", "even"], sprite: 65, range: 1 },
{ id: "evelynn", name: "Evelynn", cost: 3, traits: ["K/DA", "Renegade"], ranked: ["jg", "flail", "dcap", "gs", "hoj", "nashor"], sprite: 66, range: 1 },
{ id: "kaisa", name: "Kai'Sa", cost: 3, traits: ["K/DA", "Trickshot"], ranked: ["rb", "kraken", "lw"], sprite: 67, range: 5 },
{ id: "ekko", name: "Ekko", cost: 3, traits: ["True Damage", "Juggernaut", "Prodigy"], ranked: ["even", "warmog", "vow", "crown", "visage", "steadfast"], sprite: 68, range: 1 },
{ id: "akalikda", name: "Akali", cost: 5, traits: ["K/DA"], ranked: ["hoj", "eon", "red", "ie", "sterak", "db"], sprite: 69, range: 1 }
```

(Item sources per row: Lillia K-LACASITA, K-METASRC, K-BLITZ-UNIT; Neeko K-ACADEMY, K-LACASITA, K-METASRC, K-TFTDESK; Gragas K-ACADEMY, K-LACASITA, K-METASRC, K-BLITZ-UNIT; Evelynn K-ACADEMY (core) and K-BLITZ-UNIT (fallbacks); Kai'Sa K-BLITZ-COMPS "K/DA Trickshot Reroll" board, not used by this strategy; Ekko K-BLITZ-UNIT page order, not used by this strategy; Akali K-BLITZ-GUIDE, K-TFTGUIDES, K-BLITZ-UNIT.)

**Ids.** `akalikda` (display name "Akali") keeps the id free for True Damage Akali, a different unit that does not count toward K/DA (K-BLITZ-ARTICLE); True Damage Akali is not added. Set 18 already uses `leona` (hence `leona19`); none of the seven new ids collides with a Set 18 id (checked in `src/sets/18/set.ts` on Dec 15).

**Sprites.** `assets/units.png` is 720×432 = 10 columns × 6 rows of 72 px tiles (`SHEETS.unit = { cols: 10, rows: 6 }` in `src/data.ts`), so indexes 0–59 exist. 20–53 are used; 54–62 are reserved by the Juggernaut Vayne spec (not implemented). K/DA Reroll takes **63–69**, which needs a 7th row: grow `units.png` to 720×504 (cells 60–69) and set `SHEETS.unit.rows` to 7 in the same change. Leave cells 54–62 untouched (transparent if empty). Art: the Set 19 shop-style "Square TFT" tiles from the League Wiki (Module:TFTUnitData), the source named in the `set.ts` comment for sprites 20–53, scaled to 72×72. The generator `scripts/rebuild-set19-assets.py` calls `.tmp/rebuild_set19_assets.py`, which is gitignored and not in the repo (checked Dec 15), so do not rely on it. If a tile cannot be fetched, keep the reserved index and add `fallback: true` to that row (monogram portrait, already supported by `UnitDef.fallback` and `view.ts`); never point a row at an empty cell without `fallback`. After changing `rows`, check that every existing unit portrait still renders the same tile (Case 30).

**Quest units** (`questUnitIds`): units the coach must not recommend buying or fielding before the unlock in §8. List ids, or `none`.

`evelynn, akalikda, seraphine`

(Evelynn and K/DA Akali are unlockable in K-NINJA and K-BLITZ-ARTICLE; Seraphine's quest is the existing Set 19 one, 4 rerolls before the Stage 2 carousel, K-ACADEMY and the `SET19_UNLOCK` comment.)

**Units this strategy must never count toward a trait** (example: Garen is not Frontman). One line per exception, or `none`.

`True Damage Akali is not `akalikda` and is not a K/DA unit (K-BLITZ-ARTICLE). TFT Desk lists K/DA Akali as K/DA and Bodyguard; every other source (K-NINJA, K-BLITZ-ARTICLE, K-MOBA-GUIDE, K-LACASITA Bodyguard roster) gives K/DA only, so `akalikda` is never counted toward Bodyguard.`

**New traits** (only if §2 names a trait that is not already on the set). Otherwise `none`.

`none` (K/DA, Bodyguard, Encore, Prodigy, Juggernaut, Renegade, Trickshot, True Damage, Indie and Manager already exist in `set.ts`.) Only the `ids` lists of existing traits change; append, do not replace (the Juggernaut Vayne spec appends to some of the same lists):

- K/DA += lillia, neeko, gragas, evelynn, kaisa, akalikda (it already has leona19). Keep the comment `// K/DA 3/5/7/10/13/15/21`.
- Bodyguard += lillia
- Encore += neeko
- Prodigy += neeko, ekko
- Juggernaut += gragas, ekko
- Renegade += evelynn
- Trickshot += kaisa
- True Damage += ekko (its list is empty today)

Also add `readonly kda = ["lillia", "neeko", "gragas", "evelynn", "kaisa", "leona19", "akalikda"];` to `Set19Catalog` (same style as `hyperpop`) and use it for the K/DA trait `ids`, and add two lines to the `SET19_UNLOCK` comment: `- Evelynn: 3 unique K/DA or Renegade champions.` and `- Akali (K/DA, id akalikda): 12 unique star levels of K/DA while True Damage Akali is locked.`

**Star levels versus unit count.** The game's K/DA breakpoints count star levels (a 3★ adds 3, each champion once, K-BLITZ-ARTICLE, K-NINJA). TFC's shared trait strip counts units, and this spec does **not** change it (other strategies and the strip stay byte-identical). K/DA Reroll adds one helper in `kda.ts`: `kdaStarLevels(st)` = the sum of `st.stars[id]` over the distinct K/DA unit ids (`set19Catalog.kda`) that stand on the hex board (`st.placed`). Bench copies do not count. A K/DA Emblem holder does not count (K-BLITZ-ARTICLE says the feed does not say how the holder's star level counts; **unguided** choice to under-count rather than claim an unlock early). The helper drives the Akali ORDER line (§8, §9) and the star-level STRATEGY line (§10) only.

---

## 3. Board

**Fielding order** (`BOARD_PRIO` / `rankOrder`). First id is the unit to field first. Include every unit that belongs on the final board, in the order to add them. Cap is `min(level, 10)` plus one slot per worn or benched Tactician item (Crown, Cape, Shield).

`neeko, lillia, gragas, seraphine, evelynn, leona19, akalikda, ekko, kaisa`

(K-ACADEMY early board Lillia, Neeko, Seraphine (+ Kennen); K-BLITZ-GUIDE level 4 Lillia, Neeko, Gragas, Evelynn; final boards in K-ACADEMY, K-MOBA-COMP, K-TFTDESK, K-TFTGUIDES, K-LACASITA: Neeko, Lillia, Gragas, Seraphine, Evelynn, Leona, Akali, Ekko, with Kai'Sa as K-ACADEMY's extra unit. Ekko and Kai'Sa are last because K-BLITZ-GUIDE calls Ekko the flex slot and K-BLITZ-STATS drops him first among the core. Kennen (K-ACADEMY early unit) is not added; **unguided** omission to keep the roster to K/DA plus Ekko.)

**Units strip.** `rankOrder` is the fielding order above (display only, each unit once).

**Front line** (`FRONT`): unit ids that play on row 0. Everyone else is backline.

`gragas, leona19, lillia, ekko, evelynn` (all range 1). `akalikda` is range 1 but plays row 1 (§7). Positions are computed from `range` in §7; `FRONT` is kept only for item and selection helpers that already read it.

**3★ roll targets** (`STAR3`). Ids to roll to 3★, in roll priority. `none` if this is not a reroll comp.

`neeko, lillia, gragas, seraphine, evelynn`

(Lillia, Neeko, Gragas: every guide. Seraphine: K-ACADEMY final board 3★ and stage 3 tip "slow roll ... for your K/DA units and Seraphine", K-TFTDESK, K-BLITZ-STATS win condition. Evelynn: K-ACADEMY stage 4 tip "go to level 7 and roll for Eve 3*", K-BLITZ-STATS. Leona and Akali stay 1★ or 2★: K-BLITZ-ARTICLE says they work at lower star levels.)

**Who is on the board at each level** once owned. “Flex” means the next ids in fielding order that fit the cap. State who to drop when the cap is tight.

| Level | Field these ids (in order) | Drop / bench when over cap |
|---|---|---|
| 4 | neeko, lillia, gragas, then the first owned of seraphine, evelynn, leona19, ekko, kaisa | bench in reverse fielding order (kaisa, ekko, leona19, evelynn, seraphine) |
| 5 | neeko, lillia, gragas, seraphine, evelynn (first five owned; ekko fills a missing slot, K-BLITZ-GUIDE "Ekko joins at level 5") | bench kaisa, ekko first |
| 6 | neeko, lillia, gragas, seraphine, evelynn, leona19 (K-BLITZ-GUIDE "Leona joins" at 6) | bench kaisa, ekko, akalikda first |
| 7 | neeko, lillia, gragas, seraphine, evelynn, leona19, akalikda | if Akali is not owned (locked or not found), ekko takes her slot; bench ekko first when she arrives |
| 8 | neeko, lillia, gragas, seraphine, evelynn, leona19, akalikda, ekko | if Akali is not owned, kaisa takes her slot (K-ACADEMY level 8 board; K-BLITZ-GUIDE "Kai'Sa closes the gap"); bench kaisa first when she arrives |
| 9 | neeko, lillia, gragas, seraphine, evelynn, leona19, akalikda, ekko, kaisa | none (the whole comp) |
| 10 | the nine above, then any owned unit not listed (flex) | bench the flex unit first. No guide plays level 10 (§9). |

**Target traits** (`targetTraits`). `need` is the breakpoint this comp plays toward, not the trait’s maximum.

| Trait name | Count these unit ids | need |
|---|---|---|
| K/DA | neeko, lillia, gragas, evelynn, leona19, akalikda, kaisa | 6 |
| Bodyguard | lillia, leona19 | 2 |
| Juggernaut | gragas, ekko | 2 |
| Prodigy | neeko, ekko | 2 |

(K/DA `need` is the unit count shown by the shared trait strip: K-BLITZ-GUIDE and K-TFTGUIDES show "6 K/DA" on the level 8 board, which is 15 star levels with 3★ Neeko, Lillia, Gragas, Evelynn and 2★ Leona and Akali. Bodyguard 2, Juggernaut 2 and Prodigy 2: K-BLITZ-GUIDE trait strip and K-TFTDESK header "15 K/DA 2 Bodyguard 2 Juggernaut 2 Prodigy".)

---

## 4. Items

Use item ids from the appendix, not display names.

**Holder order** (`ITEM_PRIO`). Who receives the next craft or completed item. This list does not decide who is fielded.

`neeko, gragas, seraphine, evelynn, akalikda, leona19, lillia`

**Primary holders**: fill each of these to 3 completed items before leftover holders get a craft.

`neeko, gragas`

**Leftover holders**: receive items only under the rule in the algorithm below.

`seraphine, evelynn, akalikda, leona19, lillia`

**Tanks** (`TANK_IDS`) and **carries** (`CARRY_IDS`). A unit may be in neither (tempo / trait bot).

| Tanks | Carries | Early / tempo carry (`EARLY_CARRY`) |
|---|---|---|
| gragas, leona19, lillia | neeko, seraphine, evelynn, akalikda | none (Neeko is a 1-cost carry from stage 2 on; Lillia is the temporary *tank* holder, rule 9) |

(`ekko` and `kaisa` are in neither list and never hold items: K-ACADEMY gives both no items, K-TFTDESK has 2★ Ekko with none, K-BLITZ-GUIDE's item holders are Neeko, Gragas and Akali.)

**Damage item ids** (follow the damage holder line):

`shojin, jg, flail, dcap, arch, blue, void, morello, red, gs, hoj, nashor, eon, ie, sterak, db`

**Tank item ids** (follow the tank holder line):

`gargoyle, visage, crown, warmog, steadfast, claw, even`

**Best-in-slot** (`BIS`). Up to 3 items that should be worn, in slam order. Extra ids after the third are fallbacks once the core is done. Repeat an id when duplicates are allowed (example: `gargoyle, gargoyle`).

| Unit id | Core (slot order) | Fallbacks | Duplicates allowed |
|---|---|---|---|
| neeko | shojin, jg, flail | dcap, arch, blue | no |
| gragas | gargoyle, visage, crown | warmog, steadfast, even | no |
| seraphine | void, morello, shojin | red, blue | no |
| evelynn | jg, flail, dcap | gs, hoj, nashor | no |
| akalikda | hoj, eon, red | ie, sterak, db | no |
| leona19 | gargoyle, warmog, visage | crown, steadfast, claw | no |
| lillia | warmog, gargoyle, steadfast | claw, even | no |

(Neeko: K-ACADEMY early board Shojin + JG and item priority Shojin, JG, Gargoyle; Striker's Flail from K-LACASITA, K-METASRC, K-TFTGUIDES; fallbacks from K-LACASITA (Deathcap, Archangel's) and K-BLITZ-UNIT (Blue Buff). Gragas: K-ACADEMY exact; fallbacks K-LACASITA / K-METASRC (Warmog's), K-TFTGUIDES (Steadfast), K-BLITZ-UNIT (Evenshroud). Seraphine: K-ACADEMY exact; K-TFTDESK alternatives Red Buff, Blue Buff. Evelynn: K-ACADEMY exact; fallbacks K-BLITZ-UNIT. Akali: K-TFTGUIDES exact (HoJ, EoN, Red Buff), K-BLITZ-GUIDE (EoN + HoJ), K-ACADEMY tip (Red Buff); fallbacks K-BLITZ-UNIT. Leona: K-BLITZ-COMPS "K/DA Manager Ahri" board (Gargoyle, Spirit Visage, Warmog's). Lillia: K-LACASITA and K-METASRC (Gargoyle, Warmog's), K-BLITZ-UNIT (Steadfast, Evenshroud).)

**When Seraphine wears the K/DA Emblem** (§6), her core is `void, shojin` (K-TFTGUIDES: Void Staff, Spear of Shojin, K/DA Emblem) and `morello` moves to the front of her fallbacks.

**Item assignment algorithm.** Numbered rules, in the order the coach applies them. This block is the source of truth for craft, PLACE, and MOVE.

```
1. Only units that are owned and on the board may hold a craft or a completed item. Seraphine, Evelynn and Akali count only after they are owned. Ekko and Kai'Sa never hold an item. Lillia holds tank items as the temporary holder before Gragas is owned (rule 9) and as the last leftover tank holder after that.
2. Holder priority is neeko, gragas, seraphine, evelynn, akalikda, leona19, lillia. Ties between two holders that both lack the item break by that order (earlier id wins). A holder that already wears the item id is skipped.
3. Fill each primary holder (neeko for the damage line, gragas for the tank line) to 3 completed items before a leftover holder of the same line gets a craft. A leftover holder receives an item only when the owned primary holder of that line is at 3 items, or when the primary holder does not list the item in its core or fallbacks, or already wears it. So Void Staff and Morellonomicon go straight to Seraphine, and Hand of Justice, Edge of Night, Red Buff, Infinity Edge, Sterak's Gage and Deathblade go only to Akali.
4. Damage items go to neeko, seraphine, evelynn, akalikda. Tank items go to gragas, leona19, lillia. A damage item is never placed on a tank-line unit and a tank item is never placed on a damage-line unit. An item only goes to a holder whose core or fallback list contains it.
5. Craft the missing core item of the first holder, in rule 2 order, that is missing one and can take it now. When no owned holder is missing a core item, craft a fallback for the first holder missing one. When neither exists, hold the components on the bench. Never craft Hand of Justice, Edge of Night or Red Buff while Akali is not owned (they have no other holder); the components stay on the bench with a HOLD line (blocker "Akali is not on your board yet").
6. No duplicate copies on one unit. Different units may each hold their own copy (Spear of Shojin on Neeko and on Seraphine, Jeweled Gauntlet on Neeko and on Evelynn, Gargoyle Stoneplate on Gragas and on Leona). Max copies of each id per unit: 1.
7. A MOVE needs Reforger >= 1 and is allowed only if all of these hold: the item is in the target's core or fallback list; the target is strictly earlier in the rule 2 order than the source, or the source does not list the item; the target does not wear the item and has a free slot. Items never move off neeko or gragas onto a lower holder. Placed components count as items for this rule. No MOVE is ever recommended back to the unit it just left. One clickable MOVE per Reforger in hand, in holder order then the item's rank in the target's core list.
8. If Neeko (or Gragas) is only on the bench, treat her (him) as the first holder anyway: field her first (she is first in BOARD_PRIO) and do not craft her items onto another unit.
9. Before Gragas is owned, tank items go to Lillia. Once Gragas is owned, a tank item on Lillia that Gragas lists (core or fallback) is MOVEd to Gragas when a Reforger pays for it; every move without a Reforger to pay for it is a non-clickable STRATEGY advisory instead (§10), and the item stays on Lillia. Neeko has no temporary holder (she is the 1-cost carry from stage 2, K-ACADEMY "Slam items on Neeko and Lillia for win streak"). AP items that Neeko does not list (void, morello) wait as components until Seraphine is owned.
10. Never recommend PLACE and then REMOVE of the same item on the same unit, never recommend two MOVEs of one item in a row, never put an item on ekko or kaisa, and never put a tank item on lillia while gragas is owned, on the board and lacks that id. Do not move Neeko's items to Evelynn (see "Possible mismatches" in the guides doc: TFT Academy's late transfer is not implemented).
```

**Thief's Gloves** (`tg`): candidates, in order, are `lillia, seraphine, evelynn` (K-LACASITA names Thief's Gloves for Lillia, K-BLITZ-UNIT shows it on Lillia; Seraphine and Evelynn are **unguided** extra candidates). Neeko and Gragas (primary holders) and Ekko, Kai'Sa, Leona, Akali are never candidates. Walk the candidates in order and `PLACE Thief's Gloves on` the first that has all 3 slots empty after the earlier lines of the same pass. Reasons follow the template wording: `3 empty slots`, `only carrier with 3 empty slots`, or `<Unit> is the next carrier with 3 empty slots — Lillia has 1 of 3 slots filled`. None empty: STRATEGY `HOLD Thief's Gloves on bench` with reason `no unit has 3 free slots — <first candidate> has N of 3 slots filled` (or `no Lillia, Seraphine or Evelynn on your board`). A second copy takes the next empty candidate; leftovers collapse into one HOLD with `extra copy — …`.

**Completed-item mistakes** the ACTIONS list must correct (wrong holder, missing BiS, item on a sell unit). One rule per line, or `none`.

`A damage item sits on gragas, leona19, lillia, ekko or kaisa while a damage holder that lists it could use it: MOVE it (needs Reforger >= 1).`
`A tank item sits on neeko, seraphine, evelynn, akalikda, ekko or kaisa while gragas, leona19 or lillia could use it: MOVE it (needs Reforger >= 1).`
`A tank item sits on lillia while gragas is owned and lists it with a free slot: MOVE it to Gragas (needs Reforger >= 1).`
`The same, but the player has no Reforger left for it (Reforger 0, or more moves than Reforgers): STRATEGY: Move <item> from <unit> to <unit> as soon as you get a Reforger (`another Reforger` when at least one is in hand; `<item> and <item>` when two items share a source and target). Never clickable, never starting with MOVE, gone as soon as the item is on the target or the target has no free slot.`
`The same item id is worn twice on one unit: no MOVE advice; list it as a mistake only.`

**Observable state, slot capacity, combine-from-another-unit.** The shared rules in `req/strategy-template.md` §4 apply unchanged (`ActionCapacity`, `craftRemoval.annotate`); K/DA Reroll adds no copy of them.

---

## 5. Components

**Loose components that follow the tank line** (`TANK_COMP_IDS`). Other components follow the damage line.

`vest, cloak` (Gargoyle Stoneplate = vest + cloak, Crownguard = rod + vest, Steadfast Heart = vest + gloves. `belt` and `tear` stay on the damage line because Striker's Flail (belt + gloves), Spear of Shojin (tear + sword) and Morellonomicon (belt + rod) need them; Spirit Visage (belt + tear) is still crafted for Gragas by rule 5 when both halves are in hand and Gragas lacks it.)

**Auto-combine rule.** The shared Set 19 rule applies (`set19AutoCombine`, `src/sets/19/auto-combine.ts`): a component is never placed or moved onto a unit whose worn components, or components advised onto it in the same pass, would merge into an item that unit does not want. Intended pairs are COMBINE lines. Blocked pieces stay on the bench with a HOLD line naming the target and the clash (for example `HOLD Sparring Gloves on bench (for Jeweled Gauntlet on Neeko — Neeko holds Tear of the Goddess, would auto-combine into Hand of Justice)`).

**Bench accounting rule.** Same as Jazz Jhin (`req/set19-jhin.md` §5): every bench or loot-strip piece is either referenced by a PLACE / COMBINE / MOVE line or has one `HOLD <name> on bench (<reason>)` line (STRATEGY), one per distinct id, `extra copy — ` for uncovered copies. Reason shape `for <Item> on <Unit> — <blocker>`. K/DA blockers: `no unit that can carry items is on your board yet`, `waiting for Gragas` (tank piece while only Lillia could take it and she is full), `Seraphine is not on your board yet`, `Akali is not on your board yet`, `<Unit> has no free slot`, `<Unit> already has <item>`, the auto-combine blocker, and the fallback `no valid holder yet — keep it for the next BiS item`. No use: `no use yet — no BiS item for your current holders uses it`. Emblems: `no use yet — this comp only uses the K/DA Emblem, keep the <Emblem> for another comp`.

**Carousel / armory / augment component pick.** Who is scored, in what order, and whether a unit counts only when owned. State the primary build versus fallbacks if they differ from §4 BiS.

`Score recipes in this interleaved order (K-ACADEMY item priority "Spear of Shojin, Jeweled Gauntlet, Gargoyle Stoneplate", then the rest of each core): Neeko shojin, Neeko jg, Gragas gargoyle, Neeko flail, Gragas visage, Gragas crown, then Seraphine void, morello, shojin, then Evelynn jg, flail, dcap, then Akali hoj, eon, red. Neeko always counts (1-cost, fielded first). Gragas counts always for gargoyle (Lillia wears the first Gargoyle before he arrives), the rest of his core once owned. Seraphine, Evelynn and Akali count only once owned. Fallbacks score only after every core item of every counted holder is covered. A holder at 3 items counts for nothing. A recipe with one half in hand (bench, loot strip or worn) ranks its other half first; with both halves in hand it needs nothing. An item worn by the holder, finished on the loot strip, or (for Gragas) worn by Lillia counts as covered. Ties break by this fixed component order: tear, gloves, rod, sword, vest, cloak, belt, bow. Return only components that score above 0, at most 5. With nothing owned the result is Tear of the Goddess, B.F. Sword, Sparring Gloves, Needlessly Large Rod, Chain Vest. (K-ACADEMY carousel: Spear of Shojin, Jeweled Gauntlet, Gargoyle Stoneplate, Tear; K-BLITZ-GUIDE carousel: Giant's Belt, Tear, Rod; K-METASRC: Belt, Vest, Tear, Gloves. The interleave is the closest component form of K-ACADEMY; the tie order is **unguided**.)`

**Components to hold uncrafted** (example: Spatula + Tear until a stage). Or `none`.

`tear + gloves and sword + vest and bow + bow (Hand of Justice, Edge of Night, Red Buff) are not combined while Akali is not owned (§4 rule 5). spatula + rod (K/DA Emblem) is combined only when Seraphine is owned and has a free slot (§6).`

### 5b. GUIDANCE (STRATEGY panel: Components and Items icon rows)

Implemented by `guidanceNeeds` and `preferredComponentIds` in `kda.ts` plus the shared ranking in `src/logic/guidance.ts` (`req/strategy-template.md` §5b, `req/prompts/strategy-guidance-panel.md`). Recomputed from the live state on every update, no caching. Components come from `preferredComponentIds` (the §5 pick).

**Holder priority list:** `neeko, gragas, seraphine, evelynn, akalikda`

| Holder unit id | Tier 0 (slot order) | Tier 1 (fallbacks) | Always live? |
|---|---|---|---|
| neeko | shojin, jg, flail | dcap, arch, blue | yes (counted owned or not) |
| gragas | gargoyle, visage, crown | warmog, steadfast, even | `gargoyle` always (an item worn by Lillia counts as covered); the rest once Gragas is owned |
| seraphine | void, morello, shojin (void, shojin when she wears the K/DA Emblem) | red, blue | once owned |
| evelynn | jg, flail, dcap | gs, hoj, nashor | once owned |
| akalikda | hoj, eon, red | ie, sterak, db | once owned |

**Generic tier-2 override:** `default`.

---

## 6. Emblems and artifacts

**Emblems.** For each emblem id this comp cares about: who wears it, who must not wear it, and whether it counts as a trait stack. Emblems not listed are skipped (left on the bench, no PLACE advice).

| Emblem id | Holder unit ids, in order | Does not go on | Trait effect |
|---|---|---|---|
| s19-kda | seraphine | neeko, lillia, gragas, evelynn, leona19, akalikda, kaisa, ekko | Seraphine gains K/DA (+1 unit on the shared trait strip). Her star level is **not** added by `kdaStarLevels` (§2, unguided). Takes one of her 3 slots; her core becomes void, shojin (§4). |

Emblem rule: PLACE the K/DA Emblem on Seraphine when it is a finished emblem on the bench (or loot strip), Seraphine is owned, on the board, and has a free slot after the earlier lines of the pass. COMBINE `spatula + rod` into the K/DA Emblem for Seraphine when both are in hand and the same conditions hold (K-MOBA-COMP "much stronger with a K/DA Emblem on Seraphine"; K-ACADEMY alt build "Seraphine + K/DA Emblem" and main item K/DA Emblem; K-TFTGUIDES Seraphine "Void Staff, Spear of Shojin, K/DA Emblem"). Otherwise HOLD with the reason `for K/DA Emblem on Seraphine — Seraphine is not on your board yet` (or `— Seraphine has no free slot`). Every other emblem is skipped with the "no use yet" reason in §5.

**Artifacts** (ARTIFACT callout). Best first.

`none` (no fetched guide names an artifact for this comp).

---

## 7. Positions

Board is 4 rows by 7 columns. Coordinates are `[row, col]`. Row `0` is the front. Row `3` is the back. Columns `0`–`6` run left to right. The UI shows 1-indexed ("row 4, column 7" = `[3,6]`). Odd rows are drawn shifted half a hex right.

**Positions are computed, not looked up.** `suggestPositions(placed, st)` keeps the existing selection (`ownedPlacedPool(st, placed)` then `selectForBoard(pool, boardCap(st), BOARD_PRIO)`; with `st` null use `placed` as is) and then computes every hex from the selected ids, exactly the pattern of Hyperpop Reroll and Jazz Jhin (`req/prompts/hyperpop-dynamic-positioning.md`, `req/prompts/jhin-dynamic-positioning.md`). There is no end-game layout table; a level 4 board is never drawn as the level 9 board with holes. Sort the selected ids by id first so no step depends on input order.

**Goal board (level 9, everyone fielded).** Mirrored from K-BLITZ-GUIDE / K-ACADEMY (both put Neeko in the left back corner) so the carry stands in `[3,6]` (row 4, last column), the hex the owner wants the main carry on in case of a champion-hex augment (same rule as Ziggs in Hyperpop Reroll).

```
row 0 (front)    .   .   Le  Gr  Li  Ek  Ev
row 1              .   .   .   .   .   .   Ak
row 2            .   .   .   .   .   .   .
row 3              .   .   .   .   Ka  Se  Ne
```

| Unit id | Hex [row, col] | Guide |
|---|---|---|
| gragas | [0,3] | K-BLITZ-GUIDE (centre tank, hex 4 mirrored to col 3); K-ACADEMY has him at [0,2] unmirrored |
| leona19 | [0,2] | K-BLITZ-GUIDE (hex 5, mirrored) |
| lillia | [0,4] | partial: K-BLITZ-GUIDE has Lillia next to the corner and Ekko inside; K-ACADEMY the reverse. **Unguided** pick: Lillia next to the anchor so a two-tank early board is compact |
| ekko | [0,5] | partial (see Lillia) |
| evelynn | [0,6] | K-BLITZ-GUIDE and K-ACADEMY both put Evelynn in the front corner on the carry side (mirrored) |
| akalikda | [1,6] | K-BLITZ-GUIDE (hex 8, row 1 corner, mirrored); K-TFTDESK "Akali on a flank" |
| neeko | [3,6] | K-ACADEMY, K-BLITZ-GUIDE (back corner, mirrored); owner's carry-corner rule |
| seraphine | [3,5] | K-ACADEMY (next to Neeko, mirrored); K-TFTDESK "Neeko/Seraphine in the back corners" (partial) |
| kaisa | [3,4] | K-ACADEMY (next to Seraphine, mirrored) |

**Role data.** `UnitDef.range` (§2 rows; existing for leona19 1 and seraphine 4). Front group = `range <= 1`; everything else, and any unit with no range, is back group. Do not keep a second melee list.

**Constants** (top of `kda.ts`, in a `set19KdaStrategy` constants object like Hyperpop's):

- `TANK_ORDER = ["gragas", "leona19", "lillia", "ekko"]`
- `ANCHOR_HEX = [0, 3]`
- `FIXED_FRONT = { leona19: [0, 2], lillia: [0, 4], ekko: [0, 5] }` (used only when Gragas is the anchor)
- `FLANK_HEX = { evelynn: [0, 6], akalikda: [1, 6] }`
- `ROW0_FILL = [2, 4, 5, 1, 0, 6]`
- `OVERFLOW_FRONT_COLS = [3, 2, 4, 1, 5, 0, 6]` (row 1, then row 2)
- `CARRY_HEX = [3, 6]`
- `BACK_ORDER = ["seraphine", "kaisa"]`
- `BACK_COLS = [6, 5, 4, 3, 2, 1, 0]`

**Algorithm.**

1. Split the selected ids into front (range <= 1) and back groups.
2. Flank units: Evelynn takes `[0,6]` and Akali takes `[1,6]` whenever selected.
3. Anchor: the first selected id in `TANK_ORDER`, else the first other front unit by id (Evelynn and Akali excluded), takes `[0,3]`.
4. If the anchor is Gragas, Leona, Lillia and Ekko take their `FIXED_FRONT` hexes when selected (fixed, so adding a tank never moves another tank).
5. Every remaining front unit (TANK_ORDER first, then other melee by id: Nasus, Galio and so on as fillers) takes the first free hex of row 0 in `ROW0_FILL` order, then row 1 in `OVERFLOW_FRONT_COLS` order, then row 2. A front unit never goes to row 3.
6. Back group: Neeko takes `[3,6]` when selected. Everyone else in the back group is ranked by `BACK_ORDER`, then by id, and fills row 3 in `BACK_COLS` order (first free column). If Neeko is not selected, the top-ranked back unit takes `[3,6]`. If row 3 is full, overflow into row 2 in `BACK_COLS` order. A back unit never goes to row 0.
7. Deterministic: the result depends only on the set of selected ids (and so on the level through `boardCap`). It ignores input order, current hexes, stars, items, stage and call history.

**Second layout**, if emblems or a specific pair of units change the backline. Or `none`.

`none`

**Sparse board.** How `suggestPositions` packs when only some of those units are owned.

`One tank: it is the anchor at [0,3] (Lillia alone at level 3 stands at [0,3]). Two tanks with Gragas: Gragas [0,3] and the other on its fixed hex (Lillia [0,4], Leona [0,2], Ekko [0,5]). Two tanks without Gragas: the first in TANK_ORDER at [0,3], the next at [0,2] (ROW0_FILL). When Gragas arrives he becomes the anchor and the others move to their fixed hexes (the one planned move of the early game). Backline with Neeko missing: the first of Seraphine, Kai'Sa, then other ranged units by id takes [3,6]. Evelynn and Akali keep their flank hexes even on a sparse board.`

**Hard placement rules.**

`Range 1 units never stand in row 3; range 2+ units never stand in row 0. Neeko never leaves [3,6] while she is selected. Evelynn stays at [0,6] and Akali at [1,6] while selected.`

**placementNotes** (same texts as Hyperpop / Jhin, so the classifier keeps working): a back-group unit in row 0 gives `MOVE <Name> to the back row` (flagged in `bad`); a front-group unit in row 3 gives `MOVE <Name> to the front row` (flagged); any other unit off its computed hex gives `MOVE <Name> to row R, column C` (1-indexed). Akali in row 1 and fillers in rows 1–2 never get "MOVE … to the front row". BENCH notes unchanged.

---

## 8. Unlocks

The coach can see stars, the hex board and stage, but not reroll counts or True Damage Bling.

| Unit id | Visible in coach state? | ORDER line while locked | ORDER line once the visible condition is met | Drop the line when | Shown in |
|---|---|---|---|---|---|
| seraphine | no | Unlock Seraphine — 4 rerolls before the 2-4 carousel | none | owned, or stage is 2-4 or later | ORDER |
| evelynn | yes: 3 or more distinct units with the K/DA or Renegade trait on the hex board (`st.placed`; K/DA ids from `set19Catalog.kda`, Renegade from the set trait list) | Unlock Evelynn — field 3 different K/DA or Renegade champions | Unlock Evelynn — unlocked, buy from shop | owned | ORDER |
| akalikda | partly: `kdaStarLevels(st)` (§2) is visible; whether True Damage Akali is unlocked is not | Unlock Akali — reach 12 K/DA star levels (now N); do not cash in 320 True Damage Bling | Unlock Akali — 12 K/DA star levels reached, buy her from the shop | owned | ORDER |

(Seraphine: existing Set 19 text, same wording as Hyperpop Reroll; K-ACADEMY "Roll 4 times before Stage 2 carousel to unlock Seraphine". Evelynn: K-NINJA "3 unique K/DA or Renegade champions"; K-MOBA-GUIDE / K-TFTDESK "field". Akali: K-BLITZ-ARTICLE "12 unique star levels of K/DA without True Damage Akali unlocked" and "don't chase the 320 True Damage Bling"; K-TFTDESK mutual exclusion. `N` is `kdaStarLevels(st)`. The in-game text wins for every row.)

---

## 9. Economy, leveling, and ORDER

| Name | Value | Meaning |
|---|---|---|
| `GOLD_INTEREST` | 50 | Interest cap. SAVE targets must be ≤ 50. |
| `HP_CRITICAL` | 30 | Bleed when more than 4 players remain. |
| `HP_LATE_CUT` | 50 | Bleed at 4 players left. |
| `HP_ALLIN_CUT` | 101 | At 3 or fewer players, spend all gold. |

**Overrides** of those cuts, or `none`.

`none`

**Interest disabled.** What to say instead of SAVE.

`Level up toward the next level gate in the table below. Do not SAVE.`

**Level curve.**

| Reach level | By stage | Only if this is true | Gold rule | Roll for | Do not |
|---|---|---|---|---|---|
| 4 | 2-3 | always | keep 10+ gold at 2-1, 20+ gold at 2-3; save toward the next interest step (up to 50) | none | buy XP before 2-3 |
| 5 | 3-2 | always | from 3-2 on: hit 50 gold first, then each round only spend gold above 50 | neeko, lillia, gragas, seraphine | roll below 50 gold unless bleeding |
| 6 | when Neeko and Lillia are 3★, and by 4-1 at the latest (deadline beats unfinished 3★ units) | Neeko and Lillia are 3★, or stage is 4-1 or later | only spend gold above 50 | gragas, seraphine, then any of neeko, lillia not 3★ | level to 6 before 4-1 while Neeko or Lillia is not 3★ |
| 7 | when Gragas is 3★, and by 4-5 at the latest | Gragas is 3★, or stage is 4-5 or later | only spend gold above 50 | evelynn, then any of neeko, lillia, gragas, seraphine not 3★ | level to 7 before 4-5 while Gragas is not 3★ |
| 8 | 5-2 | always | level at the deadline even with unfinished 3★ units | none | roll below the XP cost to level 8 before 5-2 |
| 9 | 6-2 | always | level at the deadline | none | none |
| 10 | none | never | none | none | level to 10 (no guide plays it) |

(Level 4 at 2-3, 5 at 3-2: K-BLITZ-GUIDE, K-BLITZ-STATS, K-MOBA-COMP, K-TFTGUIDES; "10+ at 2-1, 20+ at 2-3, do not buy XP": K-MOBA-COMP; K-ACADEMY "Don't spend any gold into EXP" in stage 2. Slow roll above 50 at 5: K-ACADEMY, K-BLITZ-GUIDE, K-LACASITA, K-MOBA-COMP. Level 6 after the 1-cost 3★s: K-ACADEMY ("Once you finish 1 cost 3*, level to 6"), K-MOBA-COMP ("Once you have 3-star Lillia and Neeko, level to 6"); deadline 4-1: K-BLITZ-STATS (6 at 4-1), K-BLITZ-GUIDE (6 at 4-1 / 4-2). Level 7 after Gragas 3★ and roll for Evelynn: K-ACADEMY; deadline 4-5: K-MOBA-COMP, K-TFTGUIDES (K-BLITZ-GUIDE says 5-1). Level 8 at 5-2, 9 at 6-2: K-MOBA-COMP, K-TFTGUIDES; K-ACADEMY "level for 15 K/DA", Akali at level 9. The "above 50" floor at levels 6 and 7 is from K-BLITZ-STATS / K-BLITZ-GUIDE (level 6 is the second slow-roll level); K-ACADEMY's "roll for Eve 3*" at 7 gives no floor, so the floor at 7 is **unguided**. Deadlines beating unfinished 3★ units match the owner's coaching rule and the Hyperpop Reroll ORDER wording.)

**ORDER lines.** Exact text, in display order (the UI strips a leading `ORDER:` and numbers the rest). Emit each as `ORDER: <text>`.

| # | Exact text (no `ORDER:` prefix) | Show while | Hide when |
|---|---|---|---|
| 1 | Do not buy XP before 2-3 (keep 10+ gold at 2-1) | stage is before 2-3 and level is 3 or lower | stage is 2-3 or later, or level is 4 or higher |
| 2 | Unlock Seraphine — 4 rerolls before the 2-4 carousel | Seraphine is not owned and stage is before 2-4 | Seraphine is owned, or stage is 2-4 or later |
| 3 | Level 4 at 2-3 (20+ gold) | level is 3 or lower | level is 4 or higher |
| 4 | Unlock Evelynn — field 3 different K/DA or Renegade champions | Evelynn is not owned and fewer than 3 distinct K/DA or Renegade units are on the hex board | Evelynn is owned, or the condition is met (row 5 replaces it) |
| 5 | Unlock Evelynn — unlocked, buy from shop | Evelynn is not owned and 3 or more distinct K/DA or Renegade units are on the hex board | Evelynn is owned |
| 6 | Level 5 at 3-2 | level is 4 or lower | level is 5 or higher |
| 7 | Stage 3 at level 5 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50) | level is 5 and stage is 3-1 to 3-7 | level is not 5, or stage is 4-1 or later |
| 8 | Level 6 once Neeko and Lillia are 3★ — until then stay at 5 and only roll gold above 50 | level is 5 or lower, stage is before 4-1, and Neeko or Lillia is not 3★ | level is 6 or higher, stage is 4-1 or later, or both are 3★ |
| 9 | Level 6 — Neeko and Lillia are 3★ | level is 5 or lower, stage is before 4-1, and Neeko and Lillia are both 3★ | level is 6 or higher, or stage is 4-1 or later |
| 10 | Level 6 by 4-1 — level deadline beats unfinished 3★ units | level is 5 or lower and stage is 4-1 or later | level is 6 or higher |
| 11 | Level 7 once Gragas is 3★ — until then stay at 6 and only roll gold above 50 | level is 6, stage is before 4-5, and Gragas is not 3★ | level is 7 or higher, stage is 4-5 or later, or Gragas is 3★ |
| 12 | Level 7 — Gragas is 3★ | level is 6, stage is before 4-5, and Gragas is 3★ | level is 7 or higher, or stage is 4-5 or later |
| 13 | Level 7 by 4-5 — level deadline beats unfinished 3★ units | level is 6 and stage is 4-5 or later | level is 7 or higher |
| 14 | Unlock Akali — reach 12 K/DA star levels (now N); do not cash in 320 True Damage Bling | Akali is not owned, level is 5 or higher, and N < 12 (N = `kdaStarLevels(st)`) | Akali is owned, or N >= 12 (row 15 replaces it) |
| 15 | Unlock Akali — 12 K/DA star levels reached, buy her from the shop | Akali is not owned and N >= 12 | Akali is owned |
| 16 | Level 8 at 5-2 | level is 7 | level is 8 or higher |
| 17 | Level 9 at 6-2 — add Kai'Sa for 15 K/DA | level is 8 | level is 9 or higher |

"Stage before 2-3" and similar comparisons use the existing stage-compare helper (`stageKey` or the strategy's equivalent); a missing or invalid stage counts as the earliest stage.

**ORDER lines the player may hide** with the optional-steps toggle (`hideableOrderPatterns`).

`Unlock Seraphine`

**ACTION lines the player may hide** (`hideableActionPatterns`).

`none`

---

## 10. Callouts

The UI files a line by its wording (`actionSection` in `src/ui/view.ts`): ORDER = `ORDER:`; STRATEGY = `STRATEGY:`, `GUIDANCE`, `PLAY`, `Unlock <Unit>`, `Do not buy XP`, `Do not push`, `SAVE`, `STAY`, `KEEP`, `HOLD`, `PIVOT`, `BUILD`; ACTIONS = everything else (`LEVEL`, `BUY XP`, `ROLL`, `PLACE`, `MOVE`, `REMOVE`). `GUIDANCE`, `PLAY` and `Unlock` are built by the shared encoder (`guidance.encode*`), never as prose. Panel order: GUIDANCE, then the strategy's lines in order, with Unlock bullets directly after PLAY.

**PLAY entries** (`DecideResult.play`):

| Condition | Unit id | Reason (exact, shown after the unit name and a colon) |
|---|---|---|
| this strategy is selected | neeko | level 5 slow roll above 50 gold for 3★ Neeko, Lillia and Gragas, then push K/DA to 15 star levels |

**Unlock bullets** (`DecideResult.unlocks`): `none`. Seraphine, Evelynn and Akali stay in ORDER (§8, §9).

| Callout | Exact sentence | Show when | Hide when |
|---|---|---|---|
| STRATEGY | GUIDANCE: Components row (up to 5 icons, §5) and Items row (exactly 10 icons, §5b) | always (first STRATEGY bullet) | never |
| STRATEGY | PLAY (numbered sub-item) Neeko: level 5 slow roll above 50 gold for 3★ Neeko, Lillia and Gragas, then push K/DA to 15 star levels | this strategy is selected | never |
| STRATEGY | BUILD Neeko: Spear of Shojin, Jeweled Gauntlet, Striker's Flail. | Neeko is owned and does not wear all three of shojin, jg, flail | Neeko wears all three, or is not owned |
| STRATEGY | BUILD Gragas: Gargoyle Stoneplate, Spirit Visage, Crownguard. | Gragas is owned and does not wear all three of gargoyle, visage, crown | Gragas wears all three, or is not owned |
| STRATEGY | BUILD Seraphine: Void Staff, Morellonomicon, Spear of Shojin. | Seraphine is owned, does not wear the K/DA Emblem, and does not wear all three of void, morello, shojin | she wears all three, wears the K/DA Emblem, or is not owned |
| STRATEGY | BUILD Seraphine: K/DA Emblem, Void Staff, Spear of Shojin. | Seraphine is owned, wears the K/DA Emblem, and does not wear both void and shojin | she wears both, or is not owned |
| STRATEGY | BUILD Akali: Hand of Justice, Edge of Night, Red Buff. | Akali is owned and does not wear all three of hoj, eon, red | Akali wears all three, or is not owned |
| STRATEGY | SAVE to N gold. (N is the next interest step above current gold, at most 50; existing `saveLine` wording) | level is 3 or 4, stage is before 3-2, interest is not disabled and gold is below N | gold is N or more, level is 5 or higher, or stage is 3-2 or later |
| STRATEGY | STAY at level 5. Hold XP until Neeko and Lillia are 3-star | level is 5, stage is 3-2 or later and before 4-1, and Neeko or Lillia is not 3★ | both are 3★, level is 6 or higher, or stage is 4-1 or later |
| STRATEGY | STAY at level 6. Hold XP until Gragas is 3-star | level is 6, stage is before 4-5, and Gragas is not 3★ | Gragas is 3★, level is 7 or higher, or stage is 4-5 or later |
| ACTIONS | ROLL above 50 gold for 3★ <names>. Stop at 50 | level is 5, 6 or 7; stage is 3-1 or later; gold is above 50; <names> is not empty. <names> = the owned, not-3★ STAR3 ids whose roll level is at or below the current level (neeko, lillia, gragas, seraphine from level 5; evelynn from level 7), in STAR3 order, at most 3, joined "A, B and C" with display names | gold is 50 or less, <names> is empty, level is 8 or higher, or a LEVEL / BUY XP line from this table applies |
| ACTIONS | LEVEL up to N. Do not roll | the §9 gate for level N is met (condition true or deadline reached), level is below N, and XP needed is 0 (existing `buyXpLine` wording) | level is N or higher |
| ACTIONS | BUY XP to level N (G gold). Do not roll | the §9 gate for level N is met, level is below N, and gold covers G (existing `buyXpLine` wording) | level is N or higher |
| ACTIONS | Play the board | level is 8 or higher and no LEVEL / BUY XP line applies (existing wording) | a LEVEL or BUY XP line applies |
| STRATEGY | STRATEGY: K/DA is at N star levels — push to 13, then 15 (5 to 10 is the weakest place to stop) | level is 6 or higher and 5 <= N < 13 (N = `kdaStarLevels(st)`) | N < 5, N >= 13, or level is 5 or lower |
| STRATEGY | STRATEGY: K/DA 3★ units are not coming — keep K/DA at 3 and play your strongest board | stage is 4-5 or later and none of neeko, lillia, gragas is 3★ | any of them is 3★, or stage is before 4-5 |
| ACTIONS | PLACE <item name> on <unit name>. | §4 rules 1 to 5 name that holder for that item, or §6 names Seraphine for the K/DA Emblem | the item is worn, or the holder is not on the board |
| ACTIONS | MOVE <item name> off <unit name> onto <unit name>. | §4 rule 7 allows it and a Reforger pays for it (at most one line per Reforger in hand) | Reforger is 0, or the move would reverse the last MOVE |
| STRATEGY | STRATEGY: Move <item> from <unit> to <unit> as soon as you get a Reforger | §4 rule 7 or rule 9 allows the move, no Reforger pays for it, and the target is owned with a free slot (`another Reforger` when at least one is in hand) | the item is on the target, the target has no free slot, or the target is not owned |

(The star-level line and the "not coming" line: K-BLITZ-ARTICLE "7 is the weakest place to stop ... either stay at 3 or push to 13" and "if the 3-stars are not coming, keep K/DA at 3 and play the board for other traits". The 4-5 threshold of the second line is **unguided** (it matches the level 7 deadline).)

**ACTIONS priority** (top of the list first).

`Default: (1) HP / bleed (2) board mistakes (3) item mistakes (4) craft or place now (5) roll / level / econ (6) longer-term notes.`

**Guards.**

`Never MOVE an item off Neeko or Gragas onto a lower holder in §4 holder order.`
`Never recommend a PLACE followed by a REMOVE of the same item on the same unit.`
`Never recommend two MOVEs of the same item in a row.`
`Do not show any item, BUILD, PLACE or BENCH advice for Seraphine, Evelynn or Akali while they are not owned (quest units).`
`Never advise buying XP to level 6 before 4-1 while Neeko or Lillia is not 3★, or to level 7 before 4-5 while Gragas is not 3★ (the STAY lines apply instead), unless HP is below the bleed cut or 3 or fewer players remain.`
`At 3 or fewer players the existing "N players left. Spend all gold" line applies and the ROLL line drops its 50-gold floor; while HP is below the bleed cut the HP line comes first and the floor is dropped the same way.`
`The ROLL line and a LEVEL / BUY XP line never show together; the level line wins.`

---

## 11. Pivots

**Pivot table.**

`none`. No fetched guide names a switch from K/DA Reroll to Hyperpop Reroll, Ionic Spark, Jazz Jhin or Juggernaut Vayne. The guided bail-out ("keep K/DA at 3 and play your strongest board", K-BLITZ-ARTICLE) is the §10 STRATEGY line, not a PIVOT. The coach never changes `state.strategy` (Case 22).

**Contested checkboxes.**

`ignore` (standing rule: no Contested checkbox, field or flag).

**When the opener is still alive** (pivot lines must stay hidden):

`Always: this strategy emits no PIVOT line.`

---

## 12. Augments

Ordered augment ids from `src/sets/19/augments.ts`, best first. This list turns on the AUGMENTS rail for this strategy.

`star-power, running-wild, k-da-circlet, k-da-crown, k-da-prismatic-tour, k-da-prismatic-tour-plus, deadlier-caps, prismatic-ticket, pandoras-bench, chalice-of-power, staffsmith-ii, staffsmith, no-scout-no-pivot, trade-sector, patience-is-a-virtue, cloning, bundle-o-shrooms-ii, bundle-o-shrooms, crafted-crafting, makeshift-armor-ii, weight-the-worth, u-r-f, heroic-grab-bag`

(Star Power first: K-BLITZ-ARTICLE "the early augment for the reroll", K-TFTDESK A, K-BLITZ-STATS, K-BLITZ-GUIDE. Running Wild: K-BLITZ-ARTICLE, K-BLITZ-STATS, K-BLITZ-GUIDE, K-LACASITA. K/DA Circlet and Crown: K-BLITZ-GUIDE, K-BLITZ-ARTICLE, K-TFTDESK B. K/DA Prismatic Tour (+): K-BLITZ-ARTICLE, K-MOBA-COMP (aim for 21 with the quest). Then K-ACADEMY's eight in its order (Deadlier Caps, Prismatic Ticket, Pandora's Bench, Star Power (already first), Chalice of Power, Staffsmith (two-item version = `staffsmith-ii`), Staffsmith I (= `staffsmith`), NO SCOUT NO PIVOT), then K-ACADEMY's econ overlay (Trade Sector, Patience Is A Virtue, Cloning, Bundle o' Shrooms gold and silver, Crafted Crafting), then Makeshift Armor II and Weight The Worth (K-TFTDESK), U.R.F (K-BLITZ-STATS) and Heroic Grab Bag (K-LACASITA). Below the first six the order is the guides' listing order, not a measured ranking. Every id was checked against `augments.ts` on Dec 15; the K-ACADEMY "Staffsmith / Staffsmith I" mapping is inferred from the descriptions.)

---

## 13. Acceptance cases

Lock each case in `tests/sets/19/strats/kda.test.ts` with the suite's `st()` helper; cite the guide ids in the test comments. "stars" lists owned units (board and bench); "hexes" lists the board; a unit in "stars" but not in "hexes" is on the bench. Position cases call `suite.sets.suggestPositions(s.placed, s)` with every input hex set to `[3,3]`; expected hexes were worked out by hand from §7, so **re-derive any that disagree and report them; do not silently change expectations.**
### Case 1 — `first-slam-on-neeko`

```text
set: set19
strategy: kda
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: neeko 1, lillia 1, gragas 1
comps: sword, tear
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], neeko [3,6]
```

- Must show: `PLACE Spear of Shojin on Neeko.`
- Must not show: `PLACE Spear of Shojin on Lillia.`
- Must not show: `PLACE Spear of Shojin on Gragas.`
- Callout: ACTIONS (K-ACADEMY: Neeko holds Shojin + JG early)

### Case 2 — `first-gargoyle-on-gragas`

```text
set: set19
strategy: kda
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: neeko 1, lillia 1, gragas 1
comps: vest, cloak
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], neeko [3,6]
```

- Must show: `PLACE Gargoyle Stoneplate on Gragas.`
- Must not show: `PLACE Gargoyle Stoneplate on Lillia.`
- Callout: ACTIONS

### Case 3 — `gargoyle-on-lillia-before-gragas`

```text
set: set19
strategy: kda
stage: 2-1
level: 3
gold: 10
hp: 100
players: 8
stars: neeko 1, lillia 2
comps: vest, cloak
worn: none
bench: none
hexes: lillia [0,3], neeko [3,6]
```

- Must show: `PLACE Gargoyle Stoneplate on Lillia.`
- Must not show: `PLACE Gargoyle Stoneplate on Neeko.`
- Callout: ACTIONS (§4 rule 9; K-ACADEMY "Slam items on Neeko and Lillia")

### Case 4 — `move-gargoyle-lillia-to-gragas`

```text
set: set19
strategy: kda
stage: 3-2
level: 5
gold: 50
hp: 80
players: 8
stars: neeko 2, lillia 2, gragas 1, seraphine 1
comps: none
worn: lillia: gargoyle
reforger: 1
bench: none
hexes: gragas [0,3], lillia [0,4], neeko [3,6], seraphine [3,5]
```

- Must show: `MOVE Gargoyle Stoneplate off Lillia onto Gragas.`
- Must not show: `MOVE Gargoyle Stoneplate off Gragas`
- Callout: ACTIONS

### Case 5 — `no-move-without-reforger`

```text
set: set19
strategy: kda
stage: 3-2
level: 5
gold: 50
hp: 80
players: 8
stars: neeko 2, lillia 2, gragas 1, seraphine 1
comps: none
worn: lillia: gargoyle
reforger: 0
bench: none
hexes: gragas [0,3], lillia [0,4], neeko [3,6], seraphine [3,5]
```

- Must show: `BUILD Gragas: Gargoyle Stoneplate, Spirit Visage, Crownguard.`
- Must show: `STRATEGY: Move Gargoyle Stoneplate from Lillia to Gragas as soon as you get a Reforger` (non-clickable)
- Must not show: any ACTIONS line of the form `MOVE <item> off <unit> onto <unit>`
- Callout: STRATEGY

With reforger 1 and a second tank item on Lillia (warmog), the first move is the clickable MOVE and the second reads `... as soon as you get another Reforger`.

### Case 6 — `no-move-off-neeko`

```text
set: set19
strategy: kda
stage: 4-5
level: 7
gold: 30
hp: 60
players: 6
stars: neeko 3, lillia 3, gragas 3, seraphine 2, evelynn 2, leona19 1
comps: rod, gloves
worn: neeko: shojin, jg, flail; seraphine: void, morello, shojin; gragas: gargoyle, visage, crown
reforger: 2
bench: none
hexes: gragas [0,3], leona19 [0,2], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: `PLACE Jeweled Gauntlet on Evelynn.`
- Must not show: `off Neeko`
- Must not show: `BUILD Neeko`
- Callout: ACTIONS (§4 rules 3, 7 and 10; Neeko's items are not transferred to Evelynn)

### Case 7 — `void-staff-to-seraphine`

```text
set: set19
strategy: kda
stage: 3-5
level: 5
gold: 50
hp: 80
players: 8
stars: neeko 2, lillia 2, gragas 2, seraphine 2
comps: bow, tear
worn: neeko: shojin
bench: none
hexes: gragas [0,3], lillia [0,4], neeko [3,6], seraphine [3,5]
```

- Must show: `PLACE Void Staff on Seraphine.`
- Must not show: `PLACE Void Staff on Neeko.`
- Callout: ACTIONS (§4 rule 3: Neeko does not list Void Staff)

### Case 8 — `akali-items-wait`

```text
set: set19
strategy: kda
stage: 4-2
level: 6
gold: 30
hp: 70
players: 7
stars: neeko 2, lillia 2, gragas 2, ekko 1
comps: sword, vest
worn: neeko: shojin, jg, flail; gragas: gargoyle, visage, crown; lillia: warmog, gargoyle, steadfast
bench: none
hexes: gragas [0,3], lillia [0,4], ekko [0,5], neeko [3,6]
```

- Must show: a STRATEGY line starting `HOLD B.F. Sword on bench`
- Must show: a STRATEGY line starting `HOLD Chain Vest on bench`
- Must not show: `Edge of Night`
- Must not show: any PLACE, BUILD or BENCH line naming Akali, Evelynn or Seraphine
- Must not show: any item line naming Ekko
- Callout: STRATEGY (§4 rule 5: no Edge of Night while Akali is not owned; quest units get no advice)

### Case 9 — `kda-emblem-on-seraphine`

```text
set: set19
strategy: kda
stage: 4-1
level: 6
gold: 30
hp: 70
players: 7
stars: neeko 3, lillia 3, gragas 2, seraphine 2, evelynn 1, ekko 1
comps: none
worn: seraphine: void
bench: s19-kda
hexes: gragas [0,3], lillia [0,4], ekko [0,5], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: `PLACE K/DA Emblem on Seraphine.`
- Must show: `BUILD Seraphine: Void Staff, Morellonomicon, Spear of Shojin.` before the PLACE is done; `BUILD Seraphine: K/DA Emblem, Void Staff, Spear of Shojin.` once she wears the emblem
- Must not show: `PLACE K/DA Emblem on Neeko.`
- Must not show: `PLACE K/DA Emblem on Ekko.`
- Callout: ACTIONS (K-MOBA-COMP, K-ACADEMY, K-TFTGUIDES)

### Case 10 — `level-6-gate-before`

```text
set: set19
strategy: kda
stage: 3-5
level: 5
gold: 54
hp: 70
players: 8
stars: neeko 3, lillia 2, gragas 2, seraphine 1, evelynn 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: ORDER `Level 6 once Neeko and Lillia are 3★ — until then stay at 5 and only roll gold above 50`
- Must show: `STAY at level 5. Hold XP until Neeko and Lillia are 3-star`
- Must show: `ROLL above 50 gold for 3★ Lillia, Gragas and Seraphine. Stop at 50`
- Must not show: a line starting `BUY XP to level 6`
- Must not show: a line starting `LEVEL up to 6`
- Callout: ORDER, STRATEGY, ACTIONS (K-ACADEMY, K-MOBA-COMP)

### Case 11 — `level-6-gate-after`

```text
set: set19
strategy: kda
stage: 3-5
level: 5
gold: 60
hp: 70
players: 8
stars: neeko 3, lillia 3, gragas 2, seraphine 1, evelynn 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: ORDER `Level 6 — Neeko and Lillia are 3★`
- Must show: an ACTIONS line starting `BUY XP to level 6` (or `LEVEL up to 6` when no XP is needed)
- Must not show: `STAY at level 5`
- Must not show: a line starting `ROLL above 50 gold`
- Callout: ORDER, ACTIONS

### Case 12 — `level-6-deadline`

```text
set: set19
strategy: kda
stage: 4-1
level: 5
gold: 40
hp: 70
players: 8
stars: neeko 2, lillia 3, gragas 2, seraphine 1, evelynn 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: ORDER `Level 6 by 4-1 — level deadline beats unfinished 3★ units`
- Must show: an ACTIONS line starting `BUY XP to level 6`
- Must not show: `STAY at level 5`
- Must not show: a line starting `ROLL above 50 gold`
- Callout: ORDER, ACTIONS (K-BLITZ-STATS level 6 at 4-1)

### Case 13 — `level-7-gate-after`

```text
set: set19
strategy: kda
stage: 4-2
level: 6
gold: 56
hp: 65
players: 7
stars: neeko 3, lillia 3, gragas 3, seraphine 2, evelynn 2, leona19 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], leona19 [0,2], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: ORDER `Level 7 — Gragas is 3★`
- Must show: an ACTIONS line starting `BUY XP to level 7`
- Must not show: `STAY at level 6`
- Callout: ORDER, ACTIONS (K-ACADEMY "Once you finish Gragas 3, go to level 7")

Before-variant: the same board with gragas 2 at stage 4-2 shows ORDER `Level 7 once Gragas is 3★ — until then stay at 6 and only roll gold above 50`, `STAY at level 6. Hold XP until Gragas is 3-star` and `ROLL above 50 gold for 3★ Gragas and Seraphine. Stop at 50`; at stage 4-5 it shows `Level 7 by 4-5 — level deadline beats unfinished 3★ units` and a `BUY XP to level 7` line instead.

### Case 14 — `no-roll-at-50`

```text
set: set19
strategy: kda
stage: 3-5
level: 5
gold: 50
hp: 70
players: 8
stars: neeko 3, lillia 2, gragas 2, seraphine 1, evelynn 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: `STAY at level 5. Hold XP until Neeko and Lillia are 3-star`
- Must not show: a line starting `ROLL above 50 gold`
- Callout: STRATEGY

### Case 15 — `evelynn-unlock-locked`

```text
set: set19
strategy: kda
stage: 2-2
level: 3
gold: 8
hp: 100
players: 8
stars: neeko 1, lillia 1, gragas 1
comps: none
worn: none
bench: none
hexes: lillia [0,3], neeko [3,6] (gragas on the bench)
```

- Must show: ORDER `Unlock Evelynn — field 3 different K/DA or Renegade champions`
- Must show: ORDER `Unlock Seraphine — 4 rerolls before the 2-4 carousel`
- Must show: ORDER `Do not buy XP before 2-3 (keep 10+ gold at 2-1)`
- Must not show: `Unlock Evelynn — unlocked, buy from shop`
- Callout: ORDER (a bench unit does not count toward the Evelynn quest)

### Case 16 — `evelynn-unlock-met`

```text
set: set19
strategy: kda
stage: 2-5
level: 4
gold: 20
hp: 90
players: 8
stars: neeko 1, lillia 1, gragas 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], neeko [3,6]
```

- Must show: ORDER `Unlock Evelynn — unlocked, buy from shop`
- Must not show: `Unlock Evelynn — field`
- Must not show: any PLACE, BUILD or BENCH line naming Evelynn
- Must not show: `Unlock Seraphine` (stage is past 2-4)
- Callout: ORDER (K-BLITZ-GUIDE: Lillia, Neeko and Gragas already cover it)

### Case 17 — `akali-unlock-count`

```text
set: set19
strategy: kda
stage: 4-1
level: 6
gold: 30
hp: 60
players: 7
stars: neeko 3, lillia 3, gragas 2, evelynn 1, seraphine 2, ekko 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], lillia [0,4], ekko [0,5], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: ORDER `Unlock Akali — reach 12 K/DA star levels (now 9); do not cash in 320 True Damage Bling`
- Must show: `STRATEGY: K/DA is at 9 star levels — push to 13, then 15 (5 to 10 is the weakest place to stop)`
- Must not show: `Unlock Akali — 12 K/DA star levels reached`
- Must not show: any PLACE, BUILD or BENCH line naming Akali
- Callout: ORDER, STRATEGY (Seraphine and Ekko are not K/DA; N = 3 + 3 + 2 + 1)

Variant: move Lillia to the bench (not in hexes) and N becomes 6: `(now 6)` and `K/DA is at 6 star levels`.

### Case 18 — `akali-unlock-met`

```text
set: set19
strategy: kda
stage: 4-5
level: 7
gold: 30
hp: 55
players: 6
stars: neeko 3, lillia 3, gragas 3, evelynn 2, leona19 1, seraphine 2, ekko 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], leona19 [0,2], lillia [0,4], ekko [0,5], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: ORDER `Unlock Akali — 12 K/DA star levels reached, buy her from the shop`
- Must show: `STRATEGY: K/DA is at 12 star levels — push to 13, then 15 (5 to 10 is the weakest place to stop)`
- Must show: ORDER `Level 8 at 5-2`
- Must not show: `Unlock Akali — reach 12`
- Callout: ORDER (K-BLITZ-GUIDE: three 3★ plus 2★ Evelynn and 1★ Leona = 12)

### Case 19 — `kda-not-coming-no-pivot`

```text
set: set19
strategy: kda
stage: 4-5
level: 7
gold: 20
hp: 45
players: 6
stars: neeko 2, lillia 2, gragas 2, seraphine 2, evelynn 1, leona19 1, ekko 1
comps: none
worn: none
bench: none
hexes: gragas [0,3], leona19 [0,2], lillia [0,4], ekko [0,5], evelynn [0,6], neeko [3,6], seraphine [3,5]
```

- Must show: `STRATEGY: K/DA is at 8 star levels — push to 13, then 15 (5 to 10 is the weakest place to stop)` (N = 2 + 2 + 2 + 1 + 1)
- Must show: `STRATEGY: K/DA 3★ units are not coming — keep K/DA at 3 and play your strongest board`, after the star-level line
- Must not show: any line starting `PIVOT` (in this case and in every other case of this file)
- Must not show: any change to `state.strategy` (it stays `kda`)
- Callout: STRATEGY (K-BLITZ-ARTICLE; §11 has no pivots)

### Case 20 — `thiefs-gloves-on-lillia`

```text
set: set19
strategy: kda
stage: 2-5
level: 4
gold: 20
hp: 90
players: 8
stars: neeko 1, lillia 1, gragas 1, seraphine 1
comps: none
worn: none
bench: tg
hexes: gragas [0,3], lillia [0,4], neeko [3,6], seraphine [3,5]
```

- Must show: `PLACE Thief's Gloves on Lillia.` with reason `3 empty slots`
- Must not show: `PLACE Thief's Gloves on Neeko.`
- Must not show: `PLACE Thief's Gloves on Gragas.`
- Callout: ACTIONS (K-LACASITA, K-BLITZ-UNIT)

### Case 21 — `guidance-rows-start`

```text
set: set19
strategy: kda
stage: 1-4
level: 3
gold: 4
hp: 100
players: 8
stars: neeko 1
comps: none
worn: none
bench: none
hexes: neeko [3,6]
```

- Must show: `GUIDANCE` as the first STRATEGY bullet; Components row ids in order `tear, sword, gloves, rod, vest`; the first seven Items row ids in order `shojin, jg, flail, gargoyle, dcap, arch, blue`
- Must show: `PLAY` with the entry `Neeko: level 5 slow roll above 50 gold for 3★ Neeko, Lillia and Gragas, then push K/DA to 15 star levels`
- Must not show: any `Preferred components` or `Need ...` line
- Callout: STRATEGY (§5, §5b)

### Case 22 — `pos-level3-lillia-anchor`

```text
set: set19
strategy: kda
stage: 2-1
level: 3
gold: 30
hp: 80
players: 6
stars: neeko 1, lillia 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: lillia [0,3], neeko [3,6].
- Callout: none (positions result)

### Case 23 — `pos-level4-gragas-anchor`

```text
set: set19
strategy: kda
stage: 2-5
level: 4
gold: 30
hp: 80
players: 6
stars: neeko 1, lillia 1, gragas 1, seraphine 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: gragas [0,3], lillia [0,4], neeko [3,6], seraphine [3,5]. (Lillia moves from [0,3] to [0,4] when Gragas arrives: the one planned move, §7 Sparse board.)
- Callout: none (positions result)

### Case 24 — `pos-level5-evelynn-flank`

```text
set: set19
strategy: kda
stage: 3-2
level: 5
gold: 30
hp: 80
players: 6
stars: neeko 1, lillia 1, gragas 1, seraphine 1, evelynn 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: gragas [0,3], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5].
- Callout: none (positions result)

### Case 25 — `pos-level5-ekko-filler`

```text
set: set19
strategy: kda
stage: 3-2
level: 5
gold: 30
hp: 80
players: 6
stars: neeko 1, lillia 1, gragas 1, evelynn 1, ekko 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: gragas [0,3], lillia [0,4], ekko [0,5], evelynn [0,6], neeko [3,6].
- Callout: none (positions result)

### Case 26 — `pos-level6`

```text
set: set19
strategy: kda
stage: 4-1
level: 6
gold: 30
hp: 80
players: 6
stars: neeko 1, lillia 1, gragas 1, seraphine 1, evelynn 1, leona19 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: gragas [0,3], leona19 [0,2], lillia [0,4], evelynn [0,6], neeko [3,6], seraphine [3,5].
- Callout: none (positions result)

### Case 27 — `pos-level8-full`

```text
set: set19
strategy: kda
stage: 5-2
level: 8
gold: 30
hp: 80
players: 6
stars: neeko 1, lillia 1, gragas 1, seraphine 1, evelynn 1, leona19 1, akalikda 1, ekko 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: gragas [0,3], leona19 [0,2], lillia [0,4], ekko [0,5], evelynn [0,6], akalikda [1,6], neeko [3,6], seraphine [3,5].
- Variant (no Akali, Kai'Sa owned): the same hexes without akalikda, plus kaisa [3,4].
- Callout: none (positions result)

### Case 28 — `pos-level9-goal`

```text
set: set19
strategy: kda
stage: 6-2
level: 9
gold: 30
hp: 80
players: 6
stars: neeko 1, lillia 1, gragas 1, seraphine 1, evelynn 1, leona19 1, akalikda 1, ekko 1, kaisa 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: Case 27 hexes plus kaisa [3,4] (the §7 goal board).
- Callout: none (positions result)

### Case 29 — `pos-sparse-variants`

```text
set: set19
strategy: kda
stage: 2-5
level: 4
gold: 30
hp: 80
players: 6
stars: A: neeko 1, lillia 1, leona19 1, seraphine 1. B: gragas 1, lillia 1, seraphine 1, kaisa 1. C (level 5): neeko 1, lillia 1, gragas 1, seraphine 1, nasus 1
comps: none
worn: none
bench: none
hexes: none (every owned unit placed at [3,3]; call suggestPositions)
```

- Must show: A (no Gragas): leona19 [0,3], lillia [0,2], neeko [3,6], seraphine [3,5]. B (no Neeko): gragas [0,3], lillia [0,4], seraphine [3,6], kaisa [3,5]. C (melee filler): gragas [0,3], lillia [0,4], nasus [0,2], neeko [3,6], seraphine [3,5].
- Callout: none (positions result)

### Case 30 — `other-strategies-unchanged` (regression)

- Before changing any source file, copy `tests/golden/recommendations.json` aside. After the change, regenerate (`npm run prepare:test && node out-tests/golden/generate.js`) and diff: every existing key (`__set19__hyperpop-reroll`, `__set19__ionic`, `__set19__jhin`, every `__set18__*`) must be byte-identical. New keys for `__set19__kda` may be added.
- Before changing any source file, record the current `suggestPositions` output for two Hyperpop Reroll boards (cases E and F of `tests/sets/19/strats/hyperpop-reroll.test.ts`), two Jazz Jhin boards (cases 21 and 27 of `jhin.test.ts`), one Ionic Spark board and one Set 18 Eclipse and one Set 18 Teemo board, and pin those exact hexes in a `describe("other strategies keep their positioning")` block in `kda.test.ts`. They must pass with no edit outside the files Appendix B lists.
- The existing test that `hyperpop-reroll` is `strategies[0]` and the default still passes unchanged.
- After `SHEETS.unit.rows` becomes 7, the background position of sprites 0, 20, 44, 51 and 53 points at the same pixel tile as before (compute the expected offsets from the 72 px grid).
- Callout: none

### Case 31 — `registration-and-roster`

- Must show: the Set 19 strategy list is `hyperpop-reroll, ionic, jhin, kda` (or `hyperpop-reroll, ionic, jhin, juggernaut-vayne, kda` if Juggernaut Vayne has landed); `strategies[0]` is `hyperpop-reroll` and is the default; `kda` has display name `K/DA Reroll`.
- Must show: `UNIT.neeko`, `lillia`, `gragas`, `evelynn`, `kaisa`, `ekko`, `akalikda` with the cost, traits, range and sprite of §2; the K/DA trait ids are `lillia, neeko, gragas, evelynn, kaisa, leona19, akalikda` (any order); Bodyguard, Encore, Prodigy, Juggernaut, Renegade, Trickshot and True Damage contain the §2 additions and keep every existing id.
- Must show: `kdaStarLevels` returns 9 for Case 17, 6 for its bench variant, 12 for Case 18, and 0 for an empty board; a K/DA Emblem on Seraphine does not change it.
- Must not show: any "Contested" field, checkbox or flag on the coach state, the strategy object, the UI or the game file.
- Callout: none

### Case 32 — `positions-stable`

- Boards: Cases 23, 24, 26 and 27. Must show: identical output when the input array is reversed, when input hexes are scrambled, and on a second call (deep-equal). Going from Case 23 to 24 only adds evelynn; from 26 to 27 only adds ekko and akalikda: every unit of the smaller board keeps its hex.
- Callout: none

### Case 33 — `role-rule`

- Boards: Cases 22 to 29 and a level 10 board (the nine of Case 28 plus nasus). Must show: every unit with range 1 or less is in row 0, 1 or 2, never row 3; every unit with range 2 or more is in row 3 (or row 2 on overflow), never row 0; no two units share a hex; neeko is at [3,6] whenever selected.
- Callout: none

### Case 34 — `placement-notes`

- Board: level 4, Case 23 units with gragas [0,3], lillia [0,4], seraphine [0,5], neeko [3,0]. Must show: `MOVE Seraphine to the back row` (flagged in `bad`) and `MOVE Neeko to row 4, column 7`. With every unit on its Case 23 hex there are no MOVE notes. At level 8 with akalikda on [1,6] there is no `MOVE Akali to the front row`.
- Callout: none (placement notes)

(Covered: first item slam = Cases 1–3; wrong-holder MOVE = Case 4; Reforger rule = Cases 4, 5; no move off the carry = Case 6; leftover holders = Cases 6, 7; held components and quest units not advised = Case 8; emblem = Case 9; level gates before / after / deadline = Cases 10–14; unlock lines = Cases 15–18; star-level and bail-out lines, no pivot = Cases 17–19; Thief's Gloves = Case 20; GUIDANCE and PLAY = Case 21; computed positions = Cases 22–29, 32–34; regression and registration = Cases 30, 31.)

---

## 14. Reference guides

Written before §2–§13: `req/set19-kda-guides.md` (18 guide rows, fetched Dec 15 2026, patch 19.1c). Every decision above names its guide ids; the guides doc has the full cross-check table (agree / partial / disagree / not covered), the guide conflicts and the choice made for each, the **unguided** decisions, and the sources that could not be fetched. Refresh both files together on patch 19.2.

---

## Appendix A — Ids the spec must use

**Components:** `sword` `bow` `rod` `tear` `vest` `cloak` `belt` `gloves` `spatula` `pan`

**Completed items:** `arch` `bt` `blue` `db` `eon` `gs` `rb` `hoj` `gb` `ie` `jg` `kraken` `lw` `morello` `nashor` `qss` `dcap` `red` `shojin` `sterak` `flail` `void` `helm` `bramble` `crown` `claw` `even` `gargoyle` `spark` `vow` `visage` `steadfast` `sunfire` `tg` `titan` `warmog`

**Tactician:** `tcrown` `tcape` `tshield`

**Set 19 emblems:** `s19-arcanist` `s19-beachpop` `s19-bodyguard` `s19-choreographer` `s19-classical` `s19-frontman` `s19-heartsteel` `s19-hitmaker` `s19-hyperpop` `s19-illbeats` `s19-ionicspark` `s19-jazz` `s19-juggernaut` `s19-kda` `s19-manager` `s19-pentakill` `s19-prodigy` `s19-renegade` `s19-rock` `s19-slayer` `s19-swiftstriker` `s19-truedamage`

(Recipes used in this spec, from `data/items.yaml`: shojin = tear + sword, jg = gloves + rod, flail = belt + gloves, dcap = rod + rod, arch = rod + tear, blue = tear + tear, void = bow + tear, morello = belt + rod, red = bow + bow, hoj = tear + gloves, eon = sword + vest, gs = bow + sword, nashor = bow + belt, gargoyle = vest + cloak, visage = belt + tear, crown = rod + vest, warmog = belt + belt, steadfast = vest + gloves, claw = cloak + cloak, tg = gloves + gloves; s19-kda = spatula + rod.)

---

## Appendix B — Where a filled spec lands

| Spec | Code |
|---|---|
| §1 dropdown order | `<script src="sets/19/strats/kda.js">` in `src/index.html` directly after `sets/19/strats/jhin.js` (after `juggernaut-vayne.js` if that exists), and `<script src="sets/19/strats/kda-strategy.js">` directly after `sets/19/strats/jhin-strategy.js`. Same two entries, same positions, in the `rels` list of `tests/coach-page.ts`. Confirm `scripts/validate-scripts.js` passes. |
| §2 new units / traits | `src/sets/19/set.ts` `units`, `traits`, new `kda` array, `SET19_UNLOCK` comment; `assets/units.png` 7th row and `SHEETS.unit.rows = 7` in `src/data.ts` |
| §3 board, §4 holders, §7 hexes | `BOARD_PRIO`, `ITEM_PRIO`, `STAR3`, `FRONT`, `TANK_IDS`, `CARRY_IDS`, position constants and `suggestPositions` / `placementNotes` in `kda.ts` |
| §4 algorithm | `suggestBuilds`, `itemDest`, `relocateDest`, `itemNotes` in `kda.ts` |
| §5 components, §5b | `preferredComponentIds`, `guidanceNeeds` on the `registerStrategy` object |
| §6 emblems | Emblem PLACE / COMBINE / HOLD branch inside `suggestedActions` |
| §8 / §9 ORDER, curve | `questUnitIds` (in `kda-strategy.ts`, like `jhin-strategy.ts`), `kdaStarLevels`, `decide`, `saveLine`, `buyXpLine`, `orderLines` |
| §10 PLAY, callouts | `DecideResult.play`, STRATEGY / ACTIONS lines |
| §11 pivots | none |
| §12 augments | `rankAugments` returning the §12 list |
| §13 cases | `tests/sets/19/strats/kda.test.ts` |
| §14 guides | `req/set19-kda-guides.md`; guide ids in code comments, spec cells and test comments |

K/DA Reroll fits one module (`src/sets/19/strats/kda.ts`, same shape as `ionic.ts` / `jhin.ts`) plus the facade `kda-strategy.ts`. Do not edit `hyperpop-reroll/`, `ionic.ts`, `jhin.ts`, `jhin-strategy.ts`, shared helpers (`board.ts`, `coach.ts`, `guidance.ts`, `action-capacity.ts`, `craft-removal.ts`, `auto-combine.ts`) or any Set 18 file. If a shared helper truly needs a change, stop and report it instead.

Wire-up after the code exists:

1. Script tags and `rels` entries as above.
2. `tests/sets/19/strats/kda.test.ts` with Cases 1–34. Run `npm run lint` and `npm test` (`npm run ci` if quick).
3. One row in the Set 19 strategy table of `req/site-requirements.md` (after Jazz Jhin): `| **K/DA Reroll** | `kda` | Level-5 slow roll for 3★ Neeko, Lillia, Gragas; push K/DA to 15 (`req/set19-kda.md`) |`, and one row in its tests table for `kda.test.ts`.
4. `req/set19-kda-guides.md` exists and the code cites its ids; every **unguided** decision carries `// UNGUIDED: <reason>`.
5. Final report: files changed, any expected value in §13 you had to correct and why, the golden diff summary (only new `__set19__kda` keys), and whether the seven tiles were added or set to `fallback: true`.

---

## Appendix C — Source notes (informational; nothing here is implemented)

**Why this comp.** "K/DA strat" here means the comp that plays the K/DA trait to 13–15 star levels. Every guide that has a K/DA comp lists the same reroll board first: TFT Academy "K/DA RE/ROLL" (B tier, 1-cost reroll, easy, updated Dec 14), Blitz "K/DA Reroll" / "Neeko's Fan Club" (Blitz's K/DA article calls it the only K/DA comp on its comps page and the most played), Mobalytics "K/DA Rising Stars", La Casita "Full Potencial K/DA", TFT Desk "K/DA Seraphine", tftguides.net "K/DA Rising Stars" (A tier, Dec 15), METAsrc "K/DA Neeko", metatft.cc "K/DA Neeko". Stats: Blitz comp stats avg 4.62 / top 4 47.5% over 115,487 games; TFT Desk avg 4.64; METAsrc 4.44 (labelled "Hyper Roll"); Blitz's PBE article: boards at 15 K/DA star levels placed 3.0, at 13 placed 3.8.

**Alternatives not specced (report to the owner).**
- K/DA Manager Ahri (Blitz comps page, S tier, avg 3.65, Fast 9: Ahri, Alune, Dr. Mundo, Nidalee, Garen, Leona, K'Sante, Malzahar; K/DA only at 3). This is probably the "K/DA Ahri Alune" comp seen on MetaTFT on Dec 12 (MetaTFT itself could not be fetched). It scores better but is a Manager / Choreographer Fast 9 board that only touches K/DA 3, so it would be its own strategy.
- K/DA Ahri (PivotTFT, C tier, avg 4.31, Fast 8: Ahri, Mel, Leona, Garen, K'Sante, Galio, Swain, Viego, Smeech); TFT Academy "K/DA Ahri Akali Kai'Sa" (C tier, Fast 8); Mobalytics "K/DA World Tour".
- TFT Academy "K/DA Kai'Sa Reroll" (B tier, 3-cost reroll); Blitz "K/DA Trickshot Reroll" (A tier: Draven, Kai'Sa, Vayne, Twisted Fate, Braum, Gragas).
- Mobalytics "Deadly Duet" (Evelynn + Qiyana) and "Dancin n Prancin" (Lillia hero augment `dancin-n-prancin`); Blitz "Bodyguard Reroll" (S tier, K/DA 5 with Lillia, Leona, Seraphine).

**Data not verified.** MetaTFT (metatft.com) returns an empty JS shell, so its numbers are not used. Blitz's main comps page was read only up to 512 KB (13 comps; K/DA Reroll is not in that part). Blitz champion pages give item icons in page order, not a confirmed ranking. TFT Academy board indexes are read as `row*7+col`, row 0 front (same assumption as the Jhin guides doc). The K/DA trait numbers differ slightly between sources (POP/STARS 8% in game files vs 10% on Blitz's PBE article; FIRESTARTER 8% vs 10%); no rule here depends on them.
