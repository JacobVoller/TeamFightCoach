# Set 19 K/DA Reroll — reference guides

Strategy id `kda` (`src/sets/19/strats/kda.ts`, spec `req/set19-kda.md`). Written **before** the spec, as `req/strategy-template.md` §14 and `.cursor/rules/strategy-guides.mdc` require. Documentation only: nothing here is read by code. Same layout as `req/set19-jhin-guides.md`.

Not the same thing as the in-app **GUIDANCE** bullet (`req/prompts/strategy-guidance-panel.md`).

**Patch / date.** Fetched **Dec 15 2026**, patch **19.1c**. Patch 19.2 is expected Dec 15–16 2026 (tftanalytics.com: Dec 15 Pacific; TFTips and earlier specs: Dec 16); its PBE preview is recorded under `K-TFTIPS-192`. Refresh this file and the spec together on 19.2.

**Fetch method.** Pages were read with WebFetch (markdown) and, where the markdown dropped data, with a plain HTTP GET of the page HTML (TFT Academy embeds the comp as JSON in the page; Blitz champion and comps pages were read from their HTML; the HTTP tool caps a page at 512 KB). Web search was used to find the pages.

## How to use

1. Before changing a K/DA Reroll recommendation (board, holders, BiS, roll targets, level gates, unlocks, positions, augments), read the matching cross-check row and the guide it cites.
2. Cite guide ids (`K-ACADEMY`, `K-BLITZ-GUIDE`, …) in the code comment, spec cell and test comment of the decision, e.g. `// Guide: K-ACADEMY, K-MOBA-COMP (level 6 after Neeko + Lillia 3★)`.
3. If guides conflict, say so in that comment and in the PR/report, with the choice made and why (see "Guide conflicts").
4. A decision no guide supports is marked `// UNGUIDED: <reason>` and listed under "Possible mismatches to review".
5. When behaviour changes, update the cross-check row and the date.

## Guides

| Id | Publisher / URL | Patch | Authoritative for | Fetched | Status |
|---|---|---|---|---|---|
| `K-ACADEMY` | TFT Academy, "K/DA RE/ROLL" (B tier, 1-Cost Reroll, easy; page JSON updated 2026-12-14 18:52 UTC). https://tftacademy.com/tierlist/comps/set-19-kda-reroll | 19.1c | Final board with stars, items and board indexes; early board; stage 2/3/4 tips; carousel; augments and econ overlay; main champion; alt build | Dec 15 2026 | fetched (comp JSON embedded in the page) |
| `K-BLITZ-GUIDE` | Blitz.gg, "Neeko's Fan Club Comp Guide" (K/DA Reroll, published ~Dec 6 2026). https://blitz.gg/tft/comp-guide/neekos-fan-club-comp-guide | 19.1 | Level stages, roll levels, early / mid / late boards with hex numbers, Akali unlock path, Akali items, flex slot and pivots-within-comp, carousel | Dec 15 2026 | fetched (item icons in the "Carries and Items" block did not come through) |
| `K-BLITZ-STATS` | Blitz.gg, "K/DA Reroll TFT Set 19 Comp Stats" (115,487 games). https://blitz.gg/tft/comps/c_qm2ioldj | 19.1 | Avg place 4.62, top 4 47.5%, win 16.4%, pick 12.1%; level stages (4 at 2-3, 5 at 3-2, 6 at 4-1, 7 at 5-1, "Slowroll – Lvl 6"); core items; win conditions; flex variations; augments | Dec 15 2026 | fetched (item-holder icons missing) |
| `K-BLITZ-ARTICLE` | Blitz.gg, "K/DA TFT 19 Guide: Star Levels, Reroll Comp and Akali" (Kubi, Nov 28 2026, PBE values). https://blitz.gg/tft/articles/tft-set-19-kda-guide | PBE / 19.1 | How star levels count; breakpoint placements (13 → 3.8, 15 → 3.0, 7 → 5.1); champion list and traits; reroll step table; Akali unlock text and mutual exclusion; augments; common mistakes | Dec 15 2026 | fetched |
| `K-BLITZ-UNIT` | Blitz.gg champion pages: https://blitz.gg/tft/champions/neeko (also evelynn, gragas, lillia, akali-kda, ekko) | 19.1 | Item icons shown on each page (page order; **not** confirmed as a ranking) | Dec 15 2026 | partial (HTML, icon alt text only) |
| `K-BLITZ-COMPS` | Blitz.gg Set 19 comps list. https://blitz.gg/tft/comps | 19.1 | Alternative K/DA comps and tiers (K/DA Manager Ahri S 3.65, Bodyguard Reroll S 4.26, K/DA Trickshot Reroll A); Leona and Kai'Sa items on those boards | Dec 15 2026 | partial (first 512 KB = 13 comps; K/DA Reroll not in that part) |
| `K-MOBA-COMP` | Mobalytics, "K/DA Rising Stars" comp guide. https://mobalytics.gg/tft/comps-guide/k-da-3M95xmCFeWuHZ2lPVRLkMsP3mRX | 19.1c | Level guide (3 at 2-1 10+, 4 at 2-3 20+, 5 at 3-2, then 3-7, 4-5, 5-2, 6-2), mid-game plan, K/DA Emblem on Seraphine, carousel | Dec 15 2026 | partial (page text only; board and items rendered as images) |
| `K-MOBA-GUIDE` | Mobalytics, "TFT Set 19 Guide: How to Play K/DA" (updated Dec 9 2026). https://mobalytics.gg/tft/guides/set-19-kda | 19.1 | K/DA comps overview (Rising Stars, Dancin n Prancin, World Tour, Deadly Duet), roster with traits | Dec 15 2026 | fetched |
| `K-LACASITA` | La Casita del TFT, "Full Potencial K/DA" (B tier, 1-cost reroll). https://lacasitadeltft.com/en/tierlist/comps/19/full-potencial-reroll-kda | 19.1 | Written how-to (opening, roll plan, itemization per unit, final board), augments, trait rosters | Dec 15 2026 | fetched (positioning grid had no unit names) |
| `K-TFTDESK` | TFT Desk, "K/DA Seraphine" comp (B, avg 4.64) and "Akali (K/DA) Unlock Guide". https://tftdesk.com/en/comps/kda-seraphine/ , https://tftdesk.com/en/unlocks/akali-kda/ | 19.1 | Core board with stars, item priorities (Gragas, Seraphine, Neeko), positioning style, augments, Akali unlock and mutual exclusion | Dec 15 2026 | fetched |
| `K-TFTGUIDES` | tftguides.net, "K/DA Rising Stars" (A tier, updated 2026-12-15). https://tftguides.net/comps/k-da/ | 19.1 | Carries and their items (Akali HoJ / EoN / Red Buff; Seraphine Void / Shojin / K/DA Emblem; Gragas; Neeko), level table, augments | Dec 15 2026 | fetched |
| `K-METASRC` | METAsrc, "K/DA Neeko" (labelled "Hyper Roll", 6.8M boards, avg 4.44). https://www.metasrc.com/tft/comps/k-da-neeko | 19.1 | Item holders (Neeko JG / Shojin / Flail; Gragas and Lillia tank items), component priority | Dec 15 2026 | fetched (the "Hyper Roll" label may mean the Hyper Roll queue; used for items only) |
| `K-NINJA` | tft.ninja K/DA trait page and unit pages (Neeko, Evelynn, Ekko), game files build 19.1.0.6056524. https://tft.ninja/sets/19/traits/k-da | 19.1 | Costs, traits, roles, ranges, unlock text, K/DA augments list | Dec 15 2026 | fetched (Kai'Sa unit page returned 404) |
| `K-WIKI` | League of Legends Wiki, "TFT:List of champions/Base statistics/Set 19" and "TFT:K/DA". https://wiki.leagueoflegends.com/en-us/TFT:List_of_champions/Base_statistics/Set_19 | 19 | Range (1★ row) for every unit; cost; trait text | Dec 15 2026 | fetched |
| `K-METATFTCC` | metatft.cc (independent site, not metatft.com), K/DA trait page. https://metatft.cc/en/traits/k-da | 19.1 | Champion list and costs, per-champion avg place, one "K/DA Neeko" comp (Lv 5 → 8, 4.67) | Dec 15 2026 | fetched |
| `K-TFTIPS-192` | TFTips, "Patch 19.2 PBE Preview". https://tftips.app/en/patches/19.2 | 19.2 PBE | Upcoming changes to K/DA units | Dec 15 2026 | fetched (PBE values, may change) |
| `K-PIVOT` | PivotTFT, "K/DA Ahri" (C tier, Fast 8, avg 4.31). https://www.pivottft.com/comps/k-da-ahri/ | 19.1 | Alternative comp only | Dec 15 2026 | fetched |
| `K-METATFT` | MetaTFT comps (metatft.com). https://www.metatft.com/comps | — | would be: comp clusters and averages (the "K/DA Ahri Alune" Dec 12 number) | Dec 15 2026 attempt | **not fetched** (empty JS shell, 4 KB of script, no data) |

### What each fetched guide says (K/DA Reroll)

**`K-ACADEMY`**
- Stage 2: "Roll 4 times before Stage 2 carousel to unlock Seraphine and field her. Slam items on Neeko and Lillia for win streak. Don't spend any gold into EXP."
- Stage 3: "Slow roll above 50g on level 5 for your K/DA units and Seraphine. Once you finish 1 cost 3*, level to 6 and roll for the 2 costs."
- Stage 4: "Once you finish Gragas 3, go to level 7 and roll for Eve 3*. Then level for 15 K/DA for more damage. Akali 2 with items cap your board."
- Tip: "Play Evelynn / Seraphine items early on Neeko but transfer items as soon as she starts falling off. Evelynn 2 > Neeko 3. Seraphine holds utility or extra AP carry items. Akali is also extremely powerful with red buff / anti-heal late game."
- Early board: Kennen 2★, Lillia 2★, Neeko 2★ (Spear of Shojin, Jeweled Gauntlet), Seraphine 2★.
- Final board (index, row*7+col, row 0 front): Evelynn 0 = [0,0] 3★ (Jeweled Gauntlet, Striker's Flail, Rabadon's Deathcap); Gragas 2 = [0,2] 3★ (Gargoyle Stoneplate, Spirit Visage, Crownguard); Leona 3 = [0,3] 1★; Ekko 4 = [0,4] 1★; Lillia 5 = [0,5] 3★; Neeko 21 = [3,0] 3★; Seraphine 22 = [3,1] 3★ (Void Staff, Morellonomicon, Spear of Shojin); Kai'Sa 23 = [3,2] 1★. Level-up unit: Akali 1★ at level 9. Main champion Evelynn; main item K/DA Emblem; alt build Seraphine + K/DA Emblem.
- Item priority: Spear of Shojin, Jeweled Gauntlet, Gargoyle Stoneplate, (Tear). Carousel: Spear of Shojin, Jeweled Gauntlet, Gargoyle Stoneplate, Tear of the Goddess.
- Augments: Deadlier Caps, Prismatic Ticket, Pandora's Bench, Star Power, Chalice of Power, Staffsmith, Staffsmith I, NO SCOUT NO PIVOT. Econ overlay: Trade Sector, Patience Is A Virtue, Cloning, Bundle o' Shrooms (gold, silver), Crafted Crafting.

**`K-BLITZ-GUIDE`**
- "A level 5 reroll board. It rolls for 3-star Lillia, Neeko and Gragas, then adds Akali at level 7." Leveling: 4 at 2-3, 5 at 3-1 (stage text says 3-2) slow roll for 3★, 6 at 4-1 (stage text 4-2) final upgrades, 7/8 ASAP.
- Early: open Lillia, Neeko, Gragas; Evelynn joins at level 4 (her unlock is covered by those three); Ekko joins at level 5 (Juggernaut 2, Prodigy 2). Mid: Leona at level 6 (Bodyguard 2); keep rolling at 6 until the three are 3★, then level. Akali needs 12 star levels: three 3★ = 9, plus 1★ Leona and 2★ Evelynn. Late: level 7 at 5-1, add Akali; finished board 3★ Lillia, Neeko, Gragas, 2★ Leona, Evelynn, Akali = 15. "If Lillia, Neeko or Gragas is still 2-star at level 7, spend the last gold on that unit." "Give Akali Edge of Night and Hand of Justice." "Neeko and Gragas hold the finished items."
- Final board hexes (1-based, row 0 = hexes 1–7): Evelynn 1, Lillia 2, Ekko 3, Gragas 4, Leona 5, Akali 8, Neeko 22 → [0,0], [0,1], [0,2], [0,3], [0,4], [1,0], [3,0]. No Seraphine on this board.
- Pivots within the comp: no Leona at 6 → Ahri or Kai'Sa closes the 12; Akali not unlocked at 7 → finish the 3★s, add Ahri in the back row instead of Ekko; "Ekko is the flex slot. At level 8 the eighth slot goes to Ahri or Kai'Sa ... or Dr. Mundo."
- Carousel: Giant's Belt, Tear, Needlessly Large Rod. Augments: K/DA Circlet, Star Power, Running Wild.

**`K-BLITZ-STATS`**: avg 4.62 (final board variation 4.24 over 74,148 boards). Levels: 4 at 2-3, 5 at 3-2 (save), 6 at 4-1 (stabilize / slow roll), 7 at 5-1. Core items: Jeweled Gauntlet, Spear of Shojin, Striker's Flail, Crownguard, Gargoyle Stoneplate, Spirit Visage, Morellonomicon, Void Staff, Edge of Night, Hand of Justice, Red Buff. Win conditions: Gragas 3★, Seraphine 3★, Evelynn 3★, Neeko 3★, Jeweled Gauntlet, Gargoyle Stoneplate, Spear of Shojin. Flex: drop Akali, or drop Leona, or add Kai'Sa and drop Akali. Augments: Star Power, Running Wild, U.R.F.

**`K-BLITZ-ARTICLE`**: star levels count once per champion (3★ = 3); 15 is the target (3.0 avg, 78.7% top 4 over 690 games), 13 → 3.8, 7 → 5.1 ("either stay at 3 or push to 13"). Roster: Lillia 1 (Bodyguard), Neeko 1 (Encore, Prodigy), Gragas 2 (Juggernaut), Evelynn 3 (Renegade), Kai'Sa 3 (Trickshot), Ahri 4 (Choreographer), Leona 4 (Bodyguard, Manager), Akali 5 (none). Akali unlock: "12 unique star levels of K/DA without True Damage Akali unlocked"; "don't chase the 320 True Damage Bling". Evelynn unlock: 3 unique K/DA or Renegade champions. K/DA Emblem = Rod + Spatula; how the holder's star level counts is not stated. Augments: Star Power (early), Running Wild (mid/late), K/DA Crown, K/DA Circlet, K/DA Prismatic Tour (21 star levels quest). Mistakes: stopping at 5 or 7, fielding 1★ reroll units, counting copies, farming True Damage Bling.

**`K-BLITZ-UNIT`** (icons in page order): Neeko: Jeweled Gauntlet, Spear of Shojin, Archangel's, Blue Buff, Striker's Flail, Deathcap, Thief's Gloves. Evelynn: Giant Slayer, Hand of Justice, Nashor's, Spear of Shojin, Striker's Flail, Jeweled Gauntlet, Deathcap. Gragas: Evenshroud, Ionic Spark, Sunfire, Crownguard, Warmog's, Spirit Visage, Gargoyle. Lillia: Ionic Spark, Thief's Gloves, Warmog's, Deathblade, Evenshroud, Steadfast, Dragon's Claw, Gargoyle. Akali: Edge of Night, Hand of Justice, Red Buff, Infinity Edge, Sterak's, Deathblade, Blue Buff. Ekko: Evenshroud, Ionic Spark, Sunfire, Warmog's, Protector's Vow, Crownguard, Spirit Visage.

**`K-MOBA-COMP`**: carries Neeko, Seraphine, Akali, Gragas; level 5 slow roll; "Avoid buying XP so you're still level 4 on Stage 3-1"; 3-1 roll to 30 or slow roll; "Once you have 3-star Lillia and Neeko, level to 6"; add Ekko for Prodigy and Juggernaut; aim for 15 K/DA (21 with the Prismatic quest); "much stronger with a K/DA Emblem on Seraphine"; carousel Spear of Shojin, K/DA Emblem, Warmog's / Gargoyle.

**`K-LACASITA`**: Neeko main carry (Shojin, JG, Flail; alt Deathcap, Archangel's, Giant Slayer); Gragas tank items (Gargoyle, Warmog's, Crownguard, Visage); Lillia remaining tank items (Warmog's, Gargoyle, Thief's Gloves); Seraphine spare AP (Void, Morello; K/DA Emblem). Final board Neeko, Gragas, Lillia, Seraphine, Ekko, Evelynn, Leona, Akali; focus K/DA 15. Augments: Heroic Grab Bag, Ascension, Running Wild, Deadlier Caps, Staffsmith I, Staffsmith, Challenger's Grace, Pandora's Bench.

**`K-TFTDESK`**: core board 3★ Gragas, Seraphine, Neeko, Evelynn, Lillia; 2★ Leona, Ekko; Akali. "Bruiser stagger", melee carries on row 2 / flanks, Neeko / Seraphine in the back. Items: Gragas Gargoyle (alt Visage, Warmog's, Crownguard); Seraphine Void, Morello (alt Shojin, Red Buff, Blue Buff); Neeko JG, Shojin (alt Flail, Deathcap, Nashor's). Augments: Star Power A, Makeshift Armor II A, K/DA Circlet B, Weight The Worth B, Aim High A, K/DA Crown B. Akali page: 12 unique K/DA star levels if True Damage Akali is locked; mutually exclusive; lists Akali as "K/DA Bodyguard" (disagrees with every other source).

**`K-TFTGUIDES`**: Akali main carry (Hand of Justice, Edge of Night, Red Buff); Seraphine (Void Staff, Spear of Shojin, K/DA Emblem); Gragas (Steadfast, Warmog's, Gargoyle); Neeko (Flail, JG, Shojin). Levels 4 at 2-3, 5 at 3-2, 6 at 3-7, 7 at 4-5, 8 at 5-2, 9 at 6-2. Augments: Buried Treasures III, Baron's Lair, Golden Gamble, Worth the Wait, Exclusive Customization, NO SCOUT NO PIVOT, Partial Ascension, Missed Connections, Pandora's Items.

**`K-METASRC`**: Neeko JG, Shojin, Flail; Gragas Gargoyle, Warmog's, Visage; Lillia Gargoyle, Warmog's, Sunfire; components Belt, Vest, Tear, Gloves; stage 2-1 do not buy XP.

**`K-NINJA` / `K-WIKI`**: Neeko 1-cost K/DA, Encore, Prodigy, range 4; Lillia 1 K/DA, Bodyguard, range 1; Gragas 2 K/DA, Juggernaut, range 1; Evelynn 3 K/DA, Renegade, range 1, unlockable ("3 unique K/DA or Renegade champions"); Kai'Sa 3 K/DA, Trickshot, range 5; Ahri 4 K/DA, Choreographer, range 4; Leona 4 K/DA, Bodyguard, Manager, range 1; Akali (K/DA) 5, range 1, unlockable; Ekko 3 True Damage, Juggernaut, Prodigy, range 1; Seraphine range 4. K/DA breakpoints 3/5/7/10/13/15/21. K/DA augments: Running Wild, Star Power, K/DA Circlet, K/DA Crown, K/DA Prismatic Tour, K/DA Prismatic Tour+.

**`K-TFTIPS-192`** (PBE): Neeko 70/105/155 → 74/110/165; Lillia heal 305/375/575 → 330/400/600; Ekko rewind 30% → 35%; Gragas heal 79/100/136 → 74/94/127; Seraphine 550/825/1160 → 520/780/1150; Evelynn MR ignore 40% → 35%; Akali Vulnerable 10% → 8%; Leona 3★ shield 2000 → 1500. No change to the K/DA trait was listed.

## Guide cross-check

Source of "ours": `req/set19-kda.md`.

| Decision (ours) | Verdict | What the guides say |
|---|---|---|
| Comp = K/DA Reroll (Neeko, Lillia, Gragas 3★ + Seraphine, Evelynn, Leona, Akali, Ekko, Kai'Sa) | agree | Every guide with a K/DA comp lists this board first (K-ACADEMY, K-BLITZ-GUIDE, K-BLITZ-STATS, K-MOBA-COMP, K-LACASITA, K-TFTDESK, K-TFTGUIDES, K-METASRC). Seraphine is absent only from K-BLITZ-GUIDE. |
| Unit costs, traits, ranges (§2) | agree | K-NINJA, K-WIKI, K-BLITZ-ARTICLE, K-MOBA-GUIDE. Exception: K-TFTDESK gives Akali Bodyguard (see conflicts). |
| Quest units Evelynn, Akali, Seraphine | agree | K-NINJA, K-BLITZ-ARTICLE, K-TFTDESK; Seraphine K-ACADEMY. |
| BOARD_PRIO neeko, lillia, gragas, seraphine, evelynn, leona19, akalikda, ekko, kaisa | partial | Unit set agrees; exact order is ours. K-BLITZ-GUIDE brings Evelynn at 4 and Ekko at 5 when Seraphine is not there; K-ACADEMY has Kai'Sa at 8 and Akali at 9 (we field Akali at 7/8 when owned, Kai'Sa as filler). |
| STAR3 neeko, lillia, gragas, seraphine, evelynn | agree | K-ACADEMY (all five 3★ on the final board), K-BLITZ-STATS win conditions, K-TFTDESK. |
| Holder order: Neeko primary carry, Gragas primary tank | partial | Neeko + Gragas hold items: K-BLITZ-GUIDE, K-LACASITA, K-METASRC, K-TFTDESK, K-TFTGUIDES. K-ACADEMY's main carry is Evelynn and its final Neeko has no items. |
| Neeko BiS shojin, jg, flail | agree | K-ACADEMY (early Shojin + JG; priority Shojin, JG), K-LACASITA, K-METASRC, K-TFTGUIDES, K-TFTDESK (JG, Shojin; Flail alt). |
| Gragas BiS gargoyle, visage, crown | agree | K-ACADEMY exact; K-LACASITA, K-METASRC, K-TFTDESK overlap. |
| Seraphine BiS void, morello, shojin; K/DA Emblem on Seraphine | agree | K-ACADEMY exact; K-TFTDESK; K-TFTGUIDES (Void, Shojin, Emblem); K-MOBA-COMP (Emblem). |
| Evelynn BiS jg, flail, dcap as leftover holder | partial | K-ACADEMY exact (as main carry); K-BLITZ-UNIT shows the same three among others. |
| Akali BiS hoj, eon, red | agree | K-TFTGUIDES exact; K-BLITZ-GUIDE (EoN, HoJ); K-ACADEMY tip (Red Buff); K-BLITZ-STATS core items. |
| Lillia temporary tank holder, then leftover; Leona leftover tank | partial | K-ACADEMY "slam items on Neeko and Lillia"; K-LACASITA Lillia gets remaining tank items. Leona items from K-BLITZ-COMPS (different comp). |
| Ekko and Kai'Sa hold nothing | agree | K-ACADEMY (no items on either), K-TFTDESK (Ekko 2★, no items). |
| Level 4 at 2-3, no XP before 2-3 | agree | K-BLITZ-GUIDE, K-BLITZ-STATS, K-MOBA-COMP, K-TFTGUIDES; K-ACADEMY "no EXP in Stage 2". |
| Level 5 at 3-2, slow roll above 50 | agree | K-ACADEMY, K-BLITZ-GUIDE, K-MOBA-COMP, K-LACASITA, K-TFTGUIDES. |
| Level 6 after Neeko + Lillia 3★, deadline 4-1 | partial | Gate: K-ACADEMY, K-MOBA-COMP. Deadline: K-BLITZ-STATS 4-1, K-BLITZ-GUIDE 4-1/4-2; K-TFTGUIDES and K-MOBA-COMP level table say 3-7. |
| Level 7 after Gragas 3★ and roll for Evelynn 3★, deadline 4-5 | partial | Gate: K-ACADEMY. Deadline: K-MOBA-COMP, K-TFTGUIDES 4-5; K-BLITZ-GUIDE / K-BLITZ-STATS 5-1. |
| 50-gold floor at levels 6 and 7 | partial | Level 6: K-BLITZ-GUIDE / K-BLITZ-STATS (second slow-roll level). Level 7: not covered (unguided). |
| Level 8 at 5-2, 9 at 6-2, never 10 | agree / not covered | K-MOBA-COMP, K-TFTGUIDES; K-ACADEMY Akali at level 9. No guide on level 10. |
| Evelynn unlock line (visible, both sentences) | agree | K-NINJA, K-BLITZ-ARTICLE, K-BLITZ-GUIDE. |
| Akali unlock line with star-level count; True Damage warning | agree | K-BLITZ-ARTICLE, K-BLITZ-GUIDE, K-TFTDESK. |
| Star-level count ignores K/DA Emblem holder | not covered | K-BLITZ-ARTICLE says it is not stated. Unguided. |
| "Push to 13, then 15" line; "keep K/DA at 3" bail-out | agree (threshold not covered) | K-BLITZ-ARTICLE. The stage 4-5 trigger is unguided. |
| No PIVOT lines | not covered | No guide names a TFC strategy to switch to. |
| Positions: Gragas [0,3], Leona [0,2], Evelynn [0,6], Akali [1,6], Neeko [3,6], Seraphine [3,5], Kai'Sa [3,4] | partial | Mirror of K-BLITZ-GUIDE / K-ACADEMY (both carry corner left). Lillia [0,4] / Ekko [0,5] is ours (guides disagree). Mirroring puts Neeko on the owner's preferred corner [3,6]. |
| Thief's Gloves on Lillia first | partial | K-LACASITA, K-BLITZ-UNIT; Seraphine / Evelynn as further candidates unguided. |
| Component pick (Shojin, JG, Gargoyle interleave) | partial | K-ACADEMY item priority and carousel; K-BLITZ-GUIDE prefers Belt, Tear, Rod; K-METASRC Belt, Vest, Tear, Gloves. |
| Augments (Star Power, Running Wild, K/DA Circlet / Crown / Prismatic Tour, then K-ACADEMY list) | agree (order partial) | K-BLITZ-ARTICLE, K-BLITZ-GUIDE, K-BLITZ-STATS, K-TFTDESK, K-ACADEMY, K-LACASITA. Order below the first six is listing order. |
| Target traits K/DA 6 units, Bodyguard 2, Juggernaut 2, Prodigy 2 | agree | K-BLITZ-GUIDE trait strip, K-TFTDESK header, K-TFTGUIDES. |

## Guide conflicts (and the choice made)

1. **Main carry.** K-ACADEMY: Evelynn (Neeko's items move to her when Neeko falls off; "Evelynn 2 > Neeko 3"). K-BLITZ-GUIDE, K-LACASITA, K-METASRC, K-TFTDESK: Neeko keeps the AP items. K-TFTGUIDES: Akali is the main carry. **Choice:** Neeko primary (majority), Evelynn and Akali as leftover holders with their own builds; the Academy transfer is not implemented.
2. **Level 6 / 7 timing.** Gate on 3★ units (K-ACADEMY, K-MOBA-COMP) vs fixed stages (K-BLITZ 4-1 / 5-1; K-TFTGUIDES 3-7 / 4-5). **Choice:** gate on the 3★ units with deadlines 4-1 and 4-5 (earliest guided deadlines that still leave the stage 3 slow roll), matching the owner's "deadline beats unfinished 3★" rule.
3. **Seraphine.** In every final board except K-BLITZ-GUIDE. **Choice:** included (4th in fielding order).
4. **Level 8 unit.** K-ACADEMY: Kai'Sa at 8, Akali at 9. Others: Akali at 8. **Choice:** Akali when owned, Kai'Sa fills her slot until then and joins at 9.
5. **Akali's traits.** K-TFTDESK: K/DA + Bodyguard. K-NINJA, K-BLITZ-ARTICLE, K-MOBA-GUIDE, K-LACASITA: K/DA only. **Choice:** K/DA only.
6. **Front-line order.** K-ACADEMY (mirrored): Leona [0,3], Gragas [0,4], Ekko [0,2], Lillia [0,1]. K-BLITZ-GUIDE (mirrored): Gragas [0,3], Leona [0,2], Ekko [0,4], Lillia [0,5]. **Choice:** Blitz anchor and Leona; Lillia / Ekko swapped (unguided) so a two-tank early board is compact.
7. **K/DA trait values.** POP/STARS 8% (game files, K-NINJA) vs 10% (K-BLITZ-ARTICLE PBE, K-MOBA-GUIDE); FIRESTARTER 8% (K-NINJA) vs 10% (K-WIKI, K-METATFTCC). Not used by any rule.
8. **Blitz leveling label.** K-BLITZ-STATS "Slowroll – Lvl 6" vs K-BLITZ-GUIDE "Slowroll – Lvl 5". **Choice:** level 5 slow roll (K-ACADEMY, K-MOBA-COMP, K-LACASITA agree).
9. **Patch 19.2 date.** Dec 15 (tftanalytics) vs Dec 16 (TFTips, earlier specs). Spec says refresh Dec 16.

## Possible mismatches to review

No code or behaviour was changed by this file.

1. **Unguided:** Lillia [0,4] / Ekko [0,5]; Kennen (K-ACADEMY early unit) not added; star-level helper ignores the K/DA Emblem holder; 50-gold floor at level 7; "K/DA 3★ units are not coming" trigger at stage 4-5; Seraphine and Evelynn as Thief's Gloves candidates; component tie order; Leona ahead of Lillia as leftover tank holder; no pivots; level 10 never.
2. **Not implemented on purpose:** K-ACADEMY's late transfer of Neeko's items to Evelynn; K-BLITZ-GUIDE's "spend the last gold" on unfinished 3★ units at level 7; K-BLITZ-GUIDE's Ahri / Dr. Mundo flex options.
3. **Sprites:** the seven new tiles need the League Wiki art; the repo's generator script is not checked in, so Cursor may have to use `fallback: true` monograms.

## Caveats

- Blitz data is its default rank filter (not stated on the pages read); TFT Academy is editor judgement; METAsrc may be Hyper Roll data.
- Board indexes assume `row*7+col` with row 0 front for TFT Academy and 1-based hex numbers for Blitz.
- MetaTFT (metatft.com) could not be read, so the "K/DA Ahri Alune avg 4.07 on Dec 12" figure is unverified. Blitz's similar "K/DA Manager Ahri" (S, avg 3.65) is a Fast 9 Manager / Choreographer board with K/DA 3 only.
