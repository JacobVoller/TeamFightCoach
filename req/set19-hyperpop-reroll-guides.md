# Set 19 Hyperpop Reroll — reference guides

Strategy id `hyperpop-reroll` (`src/sets/19/strats/hyperpop-reroll/`). This file is the guide reference for that strategy: which outside guides back which decisions. It is not a spec; there is no `req/set19-hyperpop-reroll.md`, so the behaviour lives in the code and in `req/strategy-template.md` §4.

Naming: `req/set<N>-<strategyId>-guides.md` (same prefix as the spec `req/set19-jhin.md`). Rule for all future strategies: `.cursor/rules/strategy-guides.mdc` and `req/strategy-template.md` §14. Existing strategies other than this one and Jazz Jhin are **not** backfilled.

Not the same thing as the in-app **GUIDANCE** bullet of `req/prompts/strategy-guidance-panel.md` (components / item icons shown in the STRATEGY panel). This file is design-time documentation only; it defines no data shape and nothing here is read by code.

**Patch / date.** Guides were fetched **Dec 13 2026** on patch **19.1c** (Blitz labels its data patch `16.24`, Set 19 patch 19.1). Refresh when patch 19.2 lands (expected Dec 16 2026; code comments say "PROVISIONAL, refresh ~Dec 15").

**Fetch method (honest note).** The `WebFetch` / `WebSearch` tools were rejected in the session that wrote this file ("Interaction not available to subagent"), so every page was fetched with a plain HTTP GET from the dev machine and read as text. TFT Academy, Blitz and LoLCHESS are client-rendered apps that embed their data as JSON in the HTML; the numbers below come from that embedded JSON. No web search could be run, so "other guides" below are sites probed by known URL, not search results.

## How to use

1. Before changing any Hyperpop recommendation (carry, item holder or BiS, level or roll timing, gold floor, position, augment, unlock text), read the relevant row of the cross-check table and the guide it cites.
2. Cite the supporting guide ids (`HP-ACADEMY`, `HP-BLITZ-COMPS`, ...) in the code comment, spec text and test comment that carries the decision, e.g. `// Guide: HP-ACADEMY, HP-LOLCHESS (Ziggs rb/jg/flail)`.
3. If guides disagree, say so in that comment and in the PR/report, and state which one you followed and why.
4. If no guide supports a decision, mark it **unguided** (comment `// UNGUIDED: <reason>` and a line in the PR/report). Never decide silently.
5. When you change behaviour, update the cross-check row and the date.

## Guides

Status: **fetched** = content read and summarised; **partial** = page loads but the relevant part is not in the HTML; **not fetched** = could not read.

| Id | Publisher / URL | Authoritative for | Fetched | Status |
|---|---|---|---|---|
| `HP-ACADEMY` | TFT Academy, "Hyperpop Reroll" comp guide (tier A, 1-cost reroll, easy), updated Dec 10 2026, patch 19.1c. https://tftacademy.com/tierlist/comps/set-19-hyperpop-reroll | Written stage 2/3/4 plan, final board, item lists per unit, carousel, augment list, level-8/9 flex units, carry vs utility roles | Dec 13 2026 | fetched (the visible page is JS; the comp data is the embedded JSON of the same URL) |
| `HP-BLITZ-COMPS` | Blitz.gg Set 19 comps data, cluster 19 "Hyperpop Reroll" (the dataset behind https://blitz.gg/tft/traits/hyperpop/comps?comp=19); read from https://blitz.gg/tft/comps. Platinum+, ranked, world, patch 16.24 / 19.1, generated Dec 13 2026 17:59 UTC | Statistics, not prose: avg placement 4.23, pick 16.7%, top 4 53.9%, top 1 19.8%; levelling label "Slowroll - Lvl 6"; typical level stages; end-board units, stars and items; win conditions; item holders; positions; augments; carousel priority | Dec 13 2026 | fetched (the exact `?comp=19` URL renders client-side; its data is the same JSON) |
| `HP-BLITZ-TRAIT` | Blitz.gg Hyperpop trait page. https://blitz.gg/tft/traits/hyperpop | Trait text and breakpoints (Hype per star, Hype Levels, 100/150/200/350 at 2/3/4/5), unit list and unlock text, trait-tier placement stats | Dec 13 2026 | fetched (overview only; its Comps tab is client-rendered, see `HP-BLITZ-COMPS`) |
| `HP-BLITZ-UNITS` | Blitz.gg per-champion pages, e.g. https://blitz.gg/tft/champions/ziggs (also kobuko, seraphine, tristana, teemo, lulu, swain, garen). Platinum+, patch 16.24 | Per-unit statistics: top items in Blitz's order, star distribution, best item trios | Dec 13 2026 | fetched |
| `HP-LOLCHESS` | LoLCHESS (lolchess.gg/meta), guide deck "Hyperpop Ziggs Seraphine" (tier A), plus per-champion recommended items; v19.1c. https://lolchess.gg/meta | Final board with stars, items, hex indexes and three augments; recommended items per unit | Dec 13 2026 | fetched (Korean UI; item and unit ids read from the embedded data) |
| `HP-MOBALYTICS` | Mobalytics comp guide "Hyper Pop". https://mobalytics.gg/tft/comps-guide/hyper-pop-3M8yhC5RAV9atbxt8QeSlEeGvgi | Code comments cite it for the level-8 board, level gates (4-1 / 4-5 / 5-2 / 6-2) and Hyperpop 5 for Teemo | Dec 13 2026 attempt | **not fetched**: HTTP 403 (Cloudflare challenge). Nothing from it is summarised here. Claims that code comments attribute to Mobalytics are unverified until someone pastes the page. |
| `HP-OTHER` | MetaTFT (https://www.metatft.com/comps), tactics.tools, tftactics.gg, LoL Wiki, op.gg | none | Dec 13 2026 attempt | **not usable**: MetaTFT and tftactics.gg return an empty JS shell; tactics.tools returns only Diamond+ 19.1d cluster tables with no Hyperpop board in the server HTML; the LoL Wiki returned 403; op.gg redirected. Code comments also cite PivotTFT, METAsrc, LUM.GG, TFT Flow and MetaBot; none were re-fetched. |

### What each fetched guide says (Hyperpop)

**`HP-ACADEMY`** (A tier, 1-cost reroll, easy)
- Core: Ziggs, Kobuko, Lulu (3★) plus Seraphine (carry, "optional" but speeds econ). Tristana 3 / Swain 3 are "nice to have but luxury". End game: move utility items (Void Staff, Morello, Red Buff) to Teemo and carry Seraphine 3★ with pure AP.
- Stage 2: roll 4 times before the stage 2 carousel to unlock Seraphine and field her; always field max Hyperpop; slam Ziggs and Kobuko items.
- Stage 3: slow roll above 50g at level 5 for Ziggs, Kobuko, Seraphine and Lulu; finish 3 items on Ziggs and Kobuko.
- Stage 4: finish the 4th 3★, then level for frontline; level up for Choreographer or Arcanist; a 2★ Teemo with items "caps your board".
- Early comp: Ziggs 2★ (Guinsoo's), Kobuko 2★ (Gargoyle), Lulu 2★, Seraphine 2★.
- Final board: Kobuko 3★ (Gargoyle, Gargoyle, Spirit Visage), Ziggs 3★ (Guinsoo's, Jeweled Gauntlet, Striker's Flail), Seraphine 3★ (Void, Morello, Shojin), Lulu 3★, Tristana 1★ (no items), Teemo 1★ (no items), Swain 1★. Level 8 flex: Garen or Alistar; level 9 flex: Vladimir 2★.
- Carousel: Gargoyle Stoneplate, Guinsoo's Rageblade, Needlessly Large Rod, Sparring Gloves.
- Augments (8, order shown): reroll.exe, Caster Apprentice, Prismatic Ticket, Staffsmith (two entries), Solo Plate, Early Learnings, NO SCOUT NO PIVOT. Tip text: "Seraphine ... accelerate your econ heavily".
- Board indexes (0-based `row*7+col`, row 0 = front, assumed; Ziggs landing in the back-left corner matches our `[3,0]`): Kobuko 3, Swain 9, Ziggs 21, Seraphine 22, Teemo 23, Lulu 24, Tristana 27.

**`HP-BLITZ-COMPS`** (cluster 19)
- Blitz `strategy.level_stage` (read as the typical stage the cluster reaches each level): 4 at 2-3, 5 at 3-2, 6 at 4-1, 7 at 5-1. Blitz `level_rolling_gold` (read as average gold rolled while at that level): 5 → 31, 6 → 52, 7 → 15, 8 → 15, so most rolling happens at level 6 (label "Slowroll - Lvl 6"). Field meanings are inferred from the names; Blitz does not document them on the page.
- End board: Kobuko 3★ (Gargoyle ×2, Visage), Ziggs (Guinsoo's, Jeweled Gauntlet, Striker's Flail), Lulu 3★ (≈0.6 items), Seraphine 3★ (Morello, Shojin, Void), Tristana 3★ (≈0.8 items), Swain 2★, Teemo 2★ (Jeweled Gauntlet, Shojin, Striker's Flail), Garen 2★ (flex). Carry units flagged: Kobuko, Ziggs, Seraphine.
- Win conditions (share of boards): Kobuko 3★ 96%, Ziggs 3★ 90%, Seraphine 3★ 73%, Lulu 3★ 29%, Tristana 3★ 29%, Swain 3★ 15%, Teemo 2★ 19% (avg place 1.69 when reached). Hyperpop at 5 (style 4) on 83% of boards.
- Item holders (share of that item's boards): Gargoyle → Kobuko 98%; Guinsoo's → Ziggs 91%; Jeweled Gauntlet → Ziggs 70%, Teemo 34%, Seraphine 22%; Shojin → Seraphine 70%, Teemo 37%; Void → Seraphine 78%; Morello → Seraphine 80%; Visage → Kobuko 90%; Striker's Flail → Ziggs 68%, Teemo 25%; Thief's Gloves → Swain 29%, Lulu 24%, Tristana 18%, Garen 15%, Teemo 14%, Seraphine 5%.
- Carousel priority: Giant's Belt, Needlessly Large Rod, Tear. Augments: reroll.exe, Prismatic Ticket, Chalice of Power. Positions: same indexes as `HP-ACADEMY` plus Garen 10.

**`HP-BLITZ-TRAIT`**: Hyperpop champions get Health and Attack Speed; after combat they gain 3/6/12/40 Hype by star level (+1 per takedown). Breakpoints 2 / 3 / 4 / 5: 100 HP + 10% AS, 150 + 15% and 1.5× Hype, 200 + 20% and 2.5× Hype, 350 + 33% and 3× Hype. Unlocks: Kobuko 2★ Ziggs with 1 item; Lulu 10 Hyperpop casts; Tristana 5 kills; Teemo 900 Hype; Seraphine 4 rerolls before the stage 2 carousel (unlockables data). Trait-tier stats shown: 5 Hyperpop avg place 3.3 (top 4 69.9%), 4 → 6.7, 3 → 5.9, 2 → 4.1 (small samples at 3-4).

**`HP-BLITZ-UNITS`** (top items in Blitz order): Ziggs: Guinsoo's, Jeweled Gauntlet, Striker's Flail, Gunblade, Rabadon. Kobuko: Gargoyle, Visage, Warmog, Crownguard, Dragon's Claw (best trio Bramble + Gargoyle ×2). Seraphine: Void, Morello, Shojin, Jeweled Gauntlet. Tristana: Infinity Edge, Deathblade, Thief's Gloves, Guinsoo's, Giant Slayer, Shojin, Last Whisper. Teemo: Shojin, Jeweled Gauntlet, Rabadon, Void, Striker's Flail, Blue Buff, Nashor's Tooth. Lulu: Shojin, Archangel's, Blue Buff, Adaptive Helm, Thief's Gloves. Swain / Garen: tank items (Garen also Sterak's). Star distribution: Ziggs 3★ 77%, Kobuko 3★ 91%, Seraphine 3★ 81%, Teemo 2★ 29% (avg 1.74).

**`HP-LOLCHESS`** (A, 60 cost): Kobuko 3★ (Gargoyle ×2, Visage), Swain 2★, Garen 2★, Ziggs 3★ (Guinsoo's, Jeweled Gauntlet, Striker's Flail), Seraphine 3★ (Shojin, Morello, Void), Teemo 2★ (Shojin, Jeweled Gauntlet, Striker's Flail), Lulu 3★, Tristana 3★ (no items). Augments: reroll.exe, Solo Plate, Staffsmith II. Per-champion recommended items: Ziggs Guinsoo's, Jeweled Gauntlet, Striker's Flail; Kobuko Gargoyle, Warmog, Visage, Crownguard, Dragon's Claw; Seraphine Void, Shojin, Morello, Jeweled Gauntlet; Teemo Shojin, Jeweled Gauntlet, Void, Rabadon, Striker's Flail; Tristana Infinity Edge, Deathblade, Guinsoo's, Shojin, Giant Slayer; Lulu Shojin, Void, Blue Buff, Jeweled Gauntlet, Rabadon.

## Guide cross-check

Source of "ours": `policies/constants.ts`, `policies/leveling.ts`, `policies/items.ts`, `hyperpop-reroll.ts`, ORDER text. **agree** = at least two fetched guides back it; **partial** = backed in part; **disagree**; **not covered** = no fetched guide speaks to it (treat as unguided until a guide is added).

| Decision (ours) | Verdict | What the guides say |
|---|---|---|
| Ziggs is the early carry and first item holder (`EARLY_CARRY`, `ITEM_PRIO[0]`) | agree | `HP-ACADEMY` slam Ziggs items in stage 2; `HP-BLITZ-COMPS` carry unit; Blitz Kobuko unlock text needs 1 item on 2★ Ziggs. |
| Ziggs BiS `rb, jg, flail` | agree | All four fetched guides list Guinsoo's, Jeweled Gauntlet, Striker's Flail. |
| Ziggs's first completed item is any craftable finished item (unlocks Kobuko) | agree | `HP-BLITZ-TRAIT` / unlockables: "2-star Ziggs with 1 item"; `HP-ACADEMY` early comp has Guinsoo's on Ziggs. Guides do not say "any item"; they show Guinsoo's. |
| Kobuko is tank-only (visage, 2× gargoyle; fallbacks bramble, claw) | agree | `HP-ACADEMY`, `HP-LOLCHESS`, `HP-BLITZ-COMPS`: Gargoyle ×2 + Visage. Blitz stats also rank Warmog and Crownguard above Bramble/Claw (see mismatches). |
| Kobuko is a 3★ target (`STAR3`) and carries via health | agree | Kobuko 3★ on 96% of Blitz boards; `HP-ACADEMY` rolls for Kobuko. |
| `STAR3 = ziggs, kobuko, lulu`; hold level 5 until all three are 3★ | partial | `HP-ACADEMY` rolls for **four**: Ziggs, Kobuko, **Seraphine**, Lulu. Blitz: Seraphine 3★ 73% of boards, Lulu 3★ only 29%. See mismatches. |
| Seraphine BiS `shojin, morello, void` | agree (order differs) | Same three items in `HP-ACADEMY`, `HP-LOLCHESS`, `HP-BLITZ-COMPS`; guides list Void first (Blitz) or Void/Morello/Shojin (Academy). |
| Seraphine gets AP items after Ziggs (before Tristana) | agree | Seraphine is the AP carry in `HP-ACADEMY` ("carry Seraphine 3 with pure AP") and `HP-BLITZ-COMPS`. |
| Teemo BiS `nashor, jg, flail` | partial | Guides: Shojin, Jeweled Gauntlet, Striker's Flail (`HP-LOLCHESS`, `HP-BLITZ-COMPS`); Nashor's Tooth is only 7th in `HP-BLITZ-UNITS`. `HP-ACADEMY` gives Teemo no items. |
| `ITEM_PRIO`: Teemo before Seraphine | disagree / mixed | `HP-ACADEMY`: Seraphine is the carry, Teemo is utility only. `HP-BLITZ-COMPS`: Seraphine holds ≈2.6 items, Teemo ≈2.1. `HP-LOLCHESS`: both full. No guide puts Teemo ahead. |
| Tristana is a damage carrier with BiS `ie, lw, shojin` and an item holder | disagree | `HP-ACADEMY` (1★, no items), `HP-LOLCHESS` (3★, no items), `HP-BLITZ-COMPS` (≈0.8 items). Blitz unit stats prefer Infinity Edge, Deathblade, Thief's Gloves; Last Whisper is 7th. |
| Lulu holds Teemo's items until he arrives | not covered | Guides give Lulu ≈0.6 items or none; none recommends parking Teemo items on her. Unguided. |
| Thief's Gloves go on Tristana, Teemo, Seraphine (first empty) | partial | `HP-BLITZ-UNITS` lists Thief's Gloves 3rd on Tristana. `HP-BLITZ-COMPS` holder shares: Swain 29%, Lulu 24%, Tristana 18%, Teemo 14%, Seraphine 5%. `HP-ACADEMY` / `HP-LOLCHESS` show none. |
| Only roll gold above 50 at level 5 (50-gold floor) | agree | `HP-ACADEMY` stage 3: "Slow roll above 50g on level 5". |
| Level 4 at 2-3 | agree | `HP-BLITZ-COMPS` typical stage for level 4 is 2-3. |
| Level 5 at 3-2 | agree | `HP-BLITZ-COMPS` 3-2. |
| Level 6 by 4-1 | agree | `HP-BLITZ-COMPS` 4-1; `HP-ACADEMY` stage 4: finish the 4th 3★ then level. |
| Level 7 at 4-5 | disagree | `HP-BLITZ-COMPS` typical level 7 stage is 5-1. |
| Level 8 at 5-2, level 9 at 6-2 | not covered | No fetched guide gives stages for 8 or 9 (`HP-ACADEMY` shows 8/9 boards only). Code attributes them to the unfetched Mobalytics guide. |
| After the three 3★, level 6 → HOLD until 4-5, no rolling for Seraphine | partial / disagree | `HP-BLITZ-COMPS` rolls about 52 gold on average at level 6 ("Slowroll - Lvl 6") and `HP-ACADEMY` keeps rolling for Seraphine. |
| Level-8 board: Ziggs, Seraphine, Kobuko, Lulu, Tristana, Teemo, Swain, Garen (`BOARD_PRIO`) | agree | Same 8 units as `HP-BLITZ-COMPS`; `HP-ACADEMY` flex at 8 is Garen **or Alistar**. |
| Target trait Hyperpop 5; Frontman 2 (Kobuko + Swain), Choreographer 2 (Lulu + Garen) | agree | `HP-BLITZ-TRAIT` 5 Hyperpop = 3× Hype and the best placement row; `HP-BLITZ-COMPS` Hyperpop 5 on 83%, Frontman and Choreographer at 1st breakpoint. |
| Unlocks: Seraphine 4 rerolls before 2-4; Kobuko 2★ Ziggs + 1 item; Lulu 10 casts; Tristana 5 kills; Teemo 900 Hype | agree | Same text in Blitz unlockables; `HP-ACADEMY` for Seraphine. |
| Level-8 goal board (dynamic positioning, updated Dec 13 2026, `req/prompts/hyperpop-dynamic-positioning.md`): Kobuko `[0,3]`, Garen `[1,2]`, Swain `[1,3]`, Tristana `[3,0]`, Lulu `[3,3]`, Teemo `[3,4]`, Seraphine `[3,5]`, Ziggs `[3,6]` (replaces the old `POS_STD` table) | agree (back row mirrored), Swain / Garen slots unguided | `HP-ACADEMY` and `HP-BLITZ-COMPS` (index / 0-based assumption above): Kobuko `[0,3]` alone in row 0, Swain `[1,2]`, Garen `[1,3]`, Ziggs `[3,0]`, Seraphine `[3,1]`, Teemo `[3,2]`, Lulu `[3,3]`, Tristana `[3,6]`. Mirroring the columns (so Ziggs is in `[3,6]`, the champion-hex-augment corner) gives our back row exactly and puts Tristana alone in the opposite corner. Our Swain `[1,3]` / Garen `[1,2]` are the prompt's choice and are the **swap** of the guides' Swain / Garen order (unguided). |
| Dynamic rules: front/back by `UnitDef.range`; Tristana bait only with 5+ back units; before Teemo the damage-item holder (usually Lulu) stands next to Ziggs; row-0 filler order | not covered | No fetched guide describes intermediate boards or filler units. Unguided. The Mobalytics board and the PivotTFT / TFT Desk / METAsrc notes in the prompt were not fetched here (`HP-MOBALYTICS` is not fetched), so they are not summarised. |
| Augment rank (`rankAugments`): reroll.exe, Pandora's Bench, Rare Collection, Bonus Gifts, Prismatic Ticket, Cloning, ... | partial | reroll.exe and Prismatic Ticket appear in `HP-ACADEMY`, `HP-BLITZ-COMPS`; the other guides' picks (Caster Apprentice, Staffsmith, Solo Plate, Early Learnings, NO SCOUT NO PIVOT, Chalice of Power) are not in our list. Code attributes ours to LUM.GG (not re-fetched). |
| Component preference (live "completes an item" scorer) | partial | Guide carousel picks are components of the same BiS recipes (Belt, Rod, Tear in Blitz; Gargoyle, Guinsoo's, Rod, Gloves in Academy). No guide gives a ranking rule. |
| Artifact column (Flickerblades, Statikk Shiv, ... ) | not covered | Not mentioned by any fetched guide. Code cites TFT Flow / MetaBot. |
| Pivots to Ionic Spark / Classical Jhin when the opener is dead | not covered | No fetched Hyperpop guide discusses pivots. |

## Possible mismatches to review

No code or behaviour was changed. Items are ordered by how many guides disagree.

1. **Seraphine is not a 3★ roll target.** `STAR3` is ziggs, kobuko, lulu; `HP-ACADEMY` rolls for Seraphine too, and she is 3★ on 73–81% of Blitz boards and is the AP carry in all guides.
2. **Tristana gets items (`ie, lw, shojin`) and is a primary holder.** Three guides give her no items (she is a 3★ Hyperpop/Hitmaker body). If kept, Blitz unit stats favour Infinity Edge + Deathblade over Last Whisper.
3. **Teemo before Seraphine in `ITEM_PRIO`, and Teemo BiS has Nashor's Tooth.** Guides put Seraphine first and give Teemo Shojin / Jeweled Gauntlet / Flail (or nothing, `HP-ACADEMY`).
4. **Level 7 at 4-5** versus a typical 5-1 in `HP-BLITZ-COMPS`; and no rolling at level 6 after the three 3★ (guides keep rolling there).
5. **Thief's Gloves carriers** (Tristana, Teemo, Seraphine): Blitz holders are mostly Swain, Lulu, Tristana; Seraphine only 5%.
6. **Positions** (resolved Dec 13 2026 by the dynamic positioning change): the back row now matches the guides mirrored; still open: Swain / Garen second-line slots are swapped relative to the guides' indexes, and intermediate boards (5+ back units for the Tristana bait, damage-item ranking before Teemo) are unguided.
7. **Augment list** misses guide picks (Caster Apprentice, Staffsmith / II, Solo Plate, Early Learnings, NO SCOUT NO PIVOT, Chalice of Power).
8. **Kobuko fallbacks** (`bramble, claw`): Blitz and LoLCHESS rank Warmog and Crownguard above both.
9. **Unguided:** Lulu parks Teemo's items; levels 8 and 9 stage gates; artifact column; pivots. Three of these cite guides that were not fetched (Mobalytics, LUM.GG, TFT Flow).

## Caveats

- Blitz and TFT Academy statistics are for Platinum+ (Blitz) or editor judgement (Academy), not for our player's rank.
- Board indexes: `row*7+col` with row 0 as the front is an assumption confirmed only by Ziggs's corner and the front-line units; treat position rows as indicative.
- Mobalytics could not be read, so any decision justified only by "Mobalytics" in the code remains unverified.
