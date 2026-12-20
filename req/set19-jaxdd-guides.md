# Set 19 JAXDD — reference guides

Strategy id `jaxdd` (not implemented yet; spec `req/set19-jaxdd.md`). Written **before** the spec, as `req/strategy-template.md` §14 and `.cursor/rules/strategy-guides.mdc` require. Documentation only: nothing here is read by code. Same layout as `req/set19-kda-guides.md`.

Not the same thing as the in-app **GUIDANCE** bullet (`req/prompts/strategy-guidance-panel.md`).

**Patch / date.** Fetched **Dec 19 2026**, patch **19.2b**. TFT Academy homepage and the JAXDD page both showed Patch 19.2b; the Academy page said "Updated 5 hours ago" when read (embedded JSON `updated`: 2026-12-19 16:54:43 UTC). tft.ninja unit pages cite game files build 19.2.0.6144448 (Dec 15 2026), updated Dec 18 2026.

**Fetch method.** Web search to find pages, then WebFetch (markdown) for each URL. The TFT Academy page is JS-rendered, so the visible text dropped items, hexes and augments; those were read from the page HTML (`curl` of the same URL, SvelteKit payload `data-url="/api/tierlist/comps?set=19"`, guide `compSlug` `set-19-jaxdd`). A live browser snapshot of the same URL confirmed the written tips, early units, item-priority icons (Spear of Shojin, Titan's Resolve, Bloodthirster, Giant's Belt) and the positioning example. HexKey's JAXDD page reprints the Academy tips almost verbatim, so it is treated as a mirror of Academy plus its own match stats, not as an independent publisher. MetaTFT (metatft.com) comps list was fetched; JAXDD was not in the first screen of comps and the page is JS, so no JAXDD cluster was read.

## How to use

1. Before writing or changing a JAXDD recommendation (board, holders, BiS, roll targets, level gates, unlocks, positions, augments), read the matching cross-check row and the guide it cites.
2. Cite guide ids (`JX-ACADEMY`, `JX-MOBA-COMP`, …) in the code comment, spec cell and test comment of the decision.
3. If guides conflict, say so in that comment and in the report, with the choice made and why (see "Guide conflicts").
4. A decision no guide supports is marked `// UNGUIDED: <reason>` and listed under "Possible mismatches to review".
5. When behaviour changes, update the cross-check row and the date.

## Guides

| Id | Publisher / URL | Patch | Authoritative for | Fetched | Status |
|---|---|---|---|---|---|
| `JX-ACADEMY` | TFT Academy, "JAXDD" (meta title "Bodyguard Jax EDM Reroll", tier A, 2-Cost Reroll, EASY; JSON updated 2026-12-19 16:54 UTC). https://tftacademy.com/tierlist/comps/set-19-jaxdd | 19.2b | Final board with stars, items and board indexes; early board; stage 2/3/4 tips; carousel; augments; main champion; main item Bodyguard Emblem; alt builds; max cap Zeri / Tibbers; homepage A-tier listing | Dec 19 2026 | fetched (comp JSON embedded in the page; browser snapshot of the same URL) |
| `JX-HEXKEY` | HexKey, "JAXDD". https://hexkey.app/comps/jaxdd | 19.2 | Match stats (avg 4.17 / 4.22 across two reads, 158,444 games on the later fetch); roster items; level 9 Zeri / level 10 Dr. Mundo flex; Thief's Gloves on Vi; emblems. Tips copy `JX-ACADEMY` | Dec 19 2026 | fetched (Academy mirror for tips; independent for stats) |
| `JX-MOBA-COMP` | Mobalytics, "SeraGuards" (Easy, Level 6 Slow Roll), last updated ~2 hours before fetch, 19.2. https://mobalytics.gg/tft/comps-guide/renata-glasc-bodyguard-3MHaNtMcoJlUgssgk9IEdSxCOOB | 19.2 | When to play, level guide (3 at 2-1 10+ do not buy XP, 4 at 2-3 20+, 5 at 3-1 30+, 6 at 3-2 30+ slowroll, 7 at 4-7, 8 at 5-7, 9 at 6-5), 4 Bodyguard at 5, roll for 3★ Jax / Nasus / Seraphine plus Kennen or Lillia, 6 Bodyguard then Vi, Rising Star / 4 three-stars, Renata substitute, artifacts, Seraphine unlock rolls | Dec 19 2026 | fetched (page text; board and item icons rendered as images) |
| `JX-MOBA-TRAIT` | Mobalytics, "How to Play Bodyguard" (updated Dec 8 2026). https://mobalytics.gg/tft/guides/set-19-bodyguard | 19.2 | Bodyguard roster, breakpoints 2/4/6, trait bonuses, Jax as melee reroll carry, Vi for EDM | Dec 19 2026 | fetched |
| `JX-APEX` | ApexTFT, "Bodyguard Jax Reroll". https://apextft.com/comps/bodyguard-jax-reroll/ | 19.2b | Avg 4.39, top 4 52.2%, win 17.4%, pick 6.7%; Jax and Seraphine items; 2-1 level 4, 3-2 level 6 slowroll, 4-2 level 7 after primary 3★, 5-1 level 8; mid board at 6 | Dec 19 2026 | fetched (first search snippet had slightly different stats; the fetched page numbers are the ones used) |
| `JX-ALLGUIDES` | AllGuides, "Bodyguard Jax". https://allguides.app/tft/comps/bodyguard-jax | 19.2 (page updated 2026-12-19) | GM+ snapshot: avg 4.13, top 4 58.0%, win 21.4%, 276 games; 6 Bodyguard 3 K/DA 2 EDM 1 Heartsteel 1 Superstar; 3★ Jax / Nasus / Seraphine / Lillia / Kennen; level table 4 at 2-1, 5 at 2-5, 6 at 3-1, 7 at 4-1, 8 at 4-5; Jax items. Boards and positions are the site's own suggestions, not match positions | Dec 19 2026 | fetched (low sample; used as a secondary vote) |
| `JX-TFTGUIDES` | tftguides.net, "SeraGuards" (A tier, #8, updated 2026-12-19). https://tftguides.net/comps/renata-glasc-bodyguard/ | 19.2 | Jax / Seraphine / Nasus items; 3★ targets; level 6 at 3-2 slow roll above 50 until five 3★s; level table; augments; early Kennen / Jax / Nasus / Seraphine | Dec 19 2026 | fetched |
| `JX-METATFTCC` | metatft.cc (independent, not metatft.com), "Bodyguard Jax". https://metatft.cc/en/comps/s19-bodyguard19-jax19 | 19.2 | Avg 4.31, pick 7.4%, win 18.1%, top 4 53.2%; level 6 → 8; Jax / Nasus / Seraphine / Vi item holders; carousel components; leveling 4 at 2-3, 5 at 3-1, 6 at 3-2, 7 at 5-1, 8 at 5-2; unit rates; augments | Dec 19 2026 | fetched (item letters decoded from the page's own "Most played" text) |
| `JX-METASRC` | METAsrc, "Bodyguard Jax". https://www.metasrc.com/tft/comps/bodyguard-jax | 19.2 | Avg 5.52 over 49K boards (C tier on this site); Jax Titan's / BT / Shojin; Nasus Visage / Warmog / Gargoyle; Seraphine Morello / Void / Shojin; K'Sante tank items; level 6 at 3-2, 7 by 4-5, 8 at 5-2; Jax in row 2; reroll augments. Final lineup includes Kai'Sa and only 5 Bodyguard | Dec 19 2026 | fetched |
| `JX-BLITZ-GUIDE` | Blitz.gg, "Jax's Instant Crush" (Bodyguard Reroll with **Renata**, not Seraphine). https://blitz.gg/tft/comp-guide/jaxs-instant-crush-comp-guide | 19.1 / ~Dec 5 2026 | Jax items (BT, Shojin, Titan's); Nasus Sunfire / Warmog / Visage; 4 at 2-3, 5 at 3-1, 6 at 3-2 slow roll above 50; 4 Bodyguard open; K'Sante at 6; Leona at 7; Vi at 9. Different backline (Renata) | Dec 19 2026 | fetched (item icons in "Carries and Items" did not come through; Jax / Nasus items are in the mid-game text) |
| `JX-BLITZ-STATS` | Blitz.gg Bodyguard Reroll stats. https://blitz.gg/tft/comps/c_fm5daewf and https://blitz.gg/tft/set19/comps/c_7q4lw5ru | 19.1 | Avg 4.26 / 3.96 on two cluster ids; slowroll level 6; win conditions include 3★ Renata | Dec 19 2026 | partial (search snippets; pages are JS; Renata variant, not JAXDD) |
| `JX-PIVOT` | PivotTFT, "Bodyguard Jax Reroll" (S, 19.1, Renata board). https://www.pivottft.com/comps/bodyguard-jax-reroll/ | 19.1 | Jax Titan's / BT / Shojin; Tibbers from 2★ Annie; contested pivot hint toward K/DA Akali | Dec 19 2026 | fetched (Renata variant) |
| `JX-TFTDESK-UNLOCK` | TFT Desk, Seraphine unlock. https://tftdesk.com/en/unlocks/seraphine/ | 19.2 | 4 rerolls before 2-4; Rising Star at 1× 3★, Superstar at 4× 3★; "Bodyguard Jax / Seraphine" avg 4.26 over 34,164 games; recommended hex list | Dec 19 2026 | fetched |
| `JX-TFTDESK-KENNEN` | TFT Desk, "Bodyguard Kennen" (He's Electric). https://tftdesk.com/en/comps/bodyguard-kennen/ | 19.2 | Same 8-unit board as JAXDD; this page is the hero-augment Kennen carry, so items on Kennen are **not** used for JAXDD | Dec 19 2026 | fetched (different carry) |
| `JX-NINJA-UNITS` | tft.ninja Set 19 units (build 19.2.0.6144448). https://tft.ninja/sets/19/units | 19.2 | Costs, traits, shop vs unlockable. Nasus is unlockable ("Equip the required number of items to a Classical champion"); Kennen, Jax, Vi, Zeri, K'Sante, Leona, Lillia in the shop from the start; Seraphine 4 rerolls; Tibbers 2★ Annie + 1 item | Dec 19 2026 | fetched |
| `JX-NINJA-JAX` | tft.ninja Jax. https://tft.ninja/sets/19/units/jax | 19.2 | Cost 2, EDM / Bodyguard / Swiftstriker, range 1, Instant Crush, EDM beams | Dec 19 2026 | fetched |
| `JX-NINJA-NASUS` | tft.ninja Nasus. https://tft.ninja/sets/19/units/nasus | 19.2 | Cost 2, Classical / Bodyguard, range 1, unlockable | Dec 19 2026 | fetched |
| `JX-NINJA-SERA` | tft.ninja Seraphine. https://tft.ninja/sets/19/units/seraphine | 19.2 | Indie; Rising Star at one 3★; Superstar at four 3★s; unlock 4 rerolls | Dec 19 2026 | fetched |
| `JX-NINJA-KENNEN` | tft.ninja Kennen. https://tft.ninja/sets/19/units/kennen | 19.2 | Cost 1, True Damage / Bodyguard, range 1 | Dec 19 2026 | fetched |
| `JX-NINJA-VI` | tft.ninja Vi. https://tft.ninja/sets/19/units/vi | 19.2 | Cost 5, EDM / Juggernaut, range 1 | Dec 19 2026 | fetched |
| `JX-NINJA-ZERI` | tft.ninja Zeri. https://tft.ninja/sets/19/units/zeri | 19.2 | Cost 5, Goth / Swiftstriker, range 4 | Dec 19 2026 | fetched |
| `JX-NINJA-TIBBERS` | tft.ninja Tibbers. https://tft.ninja/sets/19/units/tibbers | 19.2 | Cost 3, Ionic Spark / Bodyguard, range 1, unlock 2★ Annie + 1 item | Dec 19 2026 | fetched |
| `JX-NINJA-EDM` | tft.ninja EDM trait. https://tft.ninja/traits/edm | 19.2b | EDM is 2 units (Jax, Vi); no EDM emblem | Dec 19 2026 | fetched |
| `JX-WIKI` | League Wiki, Set 19 base statistics. https://wiki.leagueoflegends.com/en-us/TFT:List_of_champions/Base_statistics/Set_19 | 19 | Range (1★ row): Jax 1, Kennen 1, Nasus 1, Lillia 1, K'Sante 1, Leona 1, Vi 1, Tibbers 1, Annie 1, Seraphine 4, Zeri 4, Yunara 4, Renata 4 | Dec 19 2026 | fetched |
| `JX-NASUS-UNLOCK` | TFTraits Nasus ("A Classical Champion with 2 items") https://tftraits.com/champions/nasus/ ; Hex & Roll Nasus ("Have a Classical champion hold 2 items") https://www.hexandroll.com/en/champions/set-19/nasus/ ; Hex & Roll Classical guide (Nasus / Renata / Samira unlock at 2 items) https://www.hexandroll.com/en/guides/tft-beach-pop-classical-guide/ | 19.1 / 19.2 | Nasus shop gate = 2 items on a Classical champion | Dec 19 2026 | fetched |
| `JX-SUPERSTAR` | Blitz Superstar trait. https://blitz.gg/tft/set19/traits/superstar ; teamfight.lol Seraphine https://teamfight.lol/database/champions/Set19/seraphine ; TFTips Seraphine https://tftips.app/en/champs/19_seraphine | 19.1–19.2 | Rising Star after 1 distinct 3★; Superstar after 4 distinct 3★s | Dec 19 2026 | fetched |
| `JX-STAR-ATTRACTION` | TFTraits Star Attraction encounter. https://tftraits.com/encounters/star-attraction/ ; TFT Academy encounter odds https://tftacademy.com/tools/tables/encounter-odds | 19.2 | Star Attraction is a Lee Sin **encounter** (~3%), not an augment: a 5-cost with a recommended item that cannot be fielded until 4-6. Academy's "Star Attraction Vi guarantee on 4-6" refers to this | Dec 19 2026 | fetched |
| `JX-METATFT` | MetaTFT comps. https://www.metatft.com/comps | 19.2b | would be: JAXDD cluster averages | Dec 19 2026 | **not fetched** (list page loaded; JAXDD not in the returned top comps; no cluster URL found) |

### What each fetched guide says (JAXDD)

**`JX-ACADEMY`**
- Homepage, Patch 19.2b: JAXDD is the first A-tier comp ("JAXDD 2-Cost Reroll"). No S-tier comps this patch.
- Tip: "Play when you have good items for Jax or good econ augment. Also good with Star Attraction Vi guarantee on 4-6 for 2 EDM spike. Swiftstriker is not important. You only need one of Kennen or Lillia 3star for Superstar Seraphine."
- Stage 2: "Roll 4 times before carousel to unlock Seraphine. Prioritize BIS on Jax items. You can also play around early Annie to unlock Tibbers."
- Stage 3: "Level to 6 and roll for your 2* upgrades to stabilize and win streak Stage 3. Econ up and slow roll above 50g for 3*."
- Stage 4: "If Lillia or Kennen 3 is too hard to get, abandon Seraphine's 4th 3* and get to 6 Bodyguard ASAP. Look for Vi for 2 EDM. Cap with Zeri."
- Early board (2★): Kennen, Yunara, Annie, Jax (Spear of Shojin, Titan's Resolve, Bloodthirster).
- Final board (index `row*7+col`, row 0 front): Nasus 1 = [0,1] 3★ (Warmog's, Spirit Visage, Crownguard); K'Sante 3 = [0,3] 1★; Vi 4 = [0,4] 1★ (Thief's Gloves); Lillia 5 = [0,5] 3★; Kennen 6 = [0,6] 3★; Jax 7 = [1,0] 3★ (Titan's Resolve, Bloodthirster, Spear of Shojin); Leona 15 = [2,1] 1★; Seraphine 21 = [3,0] 3★ (Morellonomicon, Void Staff, Spear of Shojin). Main champion Jax. Main item Bodyguard Emblem.
- Item priority / carousel: Spear of Shojin, Titan's Resolve, Bloodthirster, Giant's Belt.
- Flex / max cap: Zeri (IE, Shojin) at board 27 = [3,6]; Tibbers 2★ replaces Kennen.
- Alt build: Jax Dawncore + Lich Bane, 2★, labelled AD on the page.
- Augments (order shown): Portable Forge, Living Forge, Forged In Strength, Heroic Grab Bag, Submit to the Pit, Stats On Stats, Stats On Stats II, Boxing Lessons. Overlay: Frontline Foundation. Types: items, econ, combat.

**`JX-HEXKEY`**: same board, stars, items and tips as Academy. Vi holds Thief's Gloves. Stats on the later fetch: avg 4.17, top 4 52.7%, win 18.3%, 158,444 games. Level 9 Zeri 59% of 27,300 boards; level 10 Zeri 100%, Dr. Mundo 67% of 505 boards. Emblems listed: K/DA (2→3), Classical (1→2), Swiftstriker (1→2).

**`JX-MOBA-COMP`**: play when core units appear naturally, a reroll augment, Seraphine or Jax components, or an Artifact Anvil. Level 6 slow roll above 50 for 3★ 2-costs. Leveling: 3 at 2-1 with 10+ and "DO NOT buy XP"; 4 at 2-3 20+; 5 at 3-1 30+; 6 at 3-2 30+ slowroll; 7 at 4-7 50+; 8 at 5-7 20+; 9 at 6-5 20+. Early: roll 4 times before the stage 2 carousel; at level 5 activate 4 Bodyguard. Mid: level 6 at 3-2; slow roll 3★ Jax, Nasus and Seraphine; look for Kennen or Lillia 3 as well to get 4 three-stars; once the core is 3★, push levels to 6 Bodyguard, then add Vi. Artifacts: Dawncore, Lich Bane, Blighting Jewel. Renata over Seraphine if Seraphine is contested. Carries shown: Jax, Nasus, Seraphine, Vi, Leona, Lillia.

**`JX-APEX`**: units Lillia 3, Kennen 3, Jax 3, Seraphine 3, Nasus 3, K'Sante, Leona (Vi is not on this 7-unit list). Jax Titan's, Shojin, BT. Seraphine Morello, Void, Shojin. 2-1 level 4; early Lillia, Kennen, Jax, Seraphine; 3-2 level 6 slowroll; mid board Lillia, Kennen, Jax, Seraphine, Nasus, K'Sante; 4-2 level 7 once primary carry is 3★; 5-1 level 8. Stats: 4.39 / 52.2% / 17.4% / 6.7%.

**`JX-ALLGUIDES`**: 3★ Jax, Nasus, Seraphine, Lillia, Kennen at level 6 above 50, then level. Jax items Titan's, Shojin, BT. Level 6 at **3-1** (disagrees with the others). Final 8: Lillia, Nasus, Jax, K'Sante, Kennen, Leona, Vi, Seraphine. Positioning note: tanks in front, Jax up close with tanks beside him. Sample 276 GM+ games.

**`JX-TFTGUIDES`**: Jax Titan's, BT, Shojin; Seraphine Shojin, Void, Morello; Nasus Crown, Warmog, Visage. 3★ Jax, Nasus, Seraphine, Kennen, Lillia. Level 6 at 3-2, stay until those five are 3★, then level. Level table 4 at 2-3, 5 at 3-1, 6 at 3-2, 7 at 4-7, 8 at 5-7, 9 at 6-5. Early: Kennen, Jax, Nasus, Seraphine. Augments: Baron's Lair, Prismatic Ticket, Living Forge; Ascension, Heroic Grab Bag, Portable Forge; Team Building, Partial Ascension, Latent Forge. Was S #1 on Dec 15–18, A #8 on Dec 19.

**`JX-METATFTCC`**: Jax most played Titan's, Shojin, BT (the item letters on the page). Nasus Warmog, Gargoyle, Spirit Visage on one board and Warmog, Gargoyle, Crown on the level-up board. Seraphine Morello, Void, Shojin. Vi Sterak's / BT as second carry. Carousel components: B.F. Sword, Giant's Belt, Tear, Rod. Leveling: 4 at 2-3 (10+ gold), 5 at 3-1 (25+), 6 at 3-2 (50 gold), 7 at 5-1, 8 at 5-2. 36% of games end at level 8. Jax 3★ on 93% of boards (avg 4.11). Augments: Seraphim's Staff, He's Electric, Dancin' n' Prancin'.

**`JX-METASRC`**: slow-roll 3★ Jax. Level 6 at 3-2, 7 by 4-5, 8 at 5-2. Jax Titan's / BT / Shojin. Nasus Visage / Warmog / Gargoyle. Do not level to 7 before 3★ Jax. Place Jax in row 2 behind the tanks. Trade Sector or Pandora's Bench. Lineup is 5 Bodyguard with Kai'Sa, so it is a weaker match to Academy's 6 Bodyguard + Vi board; used for items, Jax row, and the "do not leave 6 before Jax 3" rule.

**`JX-BLITZ-GUIDE`**: Jax BT, Shojin, Titan's. Level 6 at 3-2 slow roll above 50. Vi at level 9. Backline is Renata, not Seraphine, so this is the Renata Bodyguard Reroll, recorded because Jax items and the level-6 plan match.

**`JX-NINJA-*` / `JX-WIKI` / `JX-NASUS-UNLOCK`**: Bodyguard units are Kennen, Lillia, Jax, Nasus, K'Sante, Tibbers, Leona. EDM is Jax + Vi only. Nasus is not in the shop until a Classical champion holds 2 items. Current repo `set.ts` still treats Nasus as a shop unit (19.1 data); live 19.2 game files disagree.

**`JX-SUPERSTAR` / `JX-NINJA-SERA`**: Superstar needs 4 distinct champions at 3★, not 4 copies of one unit. Academy's "one of Kennen or Lillia 3star" is the fourth 3★ after Jax, Nasus and Seraphine.

## Guide cross-check

Source of "ours": `req/set19-jaxdd.md`.

| Decision (ours) | Verdict | What the guides say |
|---|---|---|
| Comp = JAXDD / Bodyguard Jax EDM Reroll (Jax, Nasus, Seraphine, Kennen, Lillia 3★ + K'Sante, Leona, Vi) | agree | JX-ACADEMY, JX-HEXKEY, JX-MOBA-COMP, JX-TFTGUIDES, JX-ALLGUIDES, JX-METATFTCC, JX-TFTDESK-UNLOCK. JX-APEX omits Vi on the 7-unit card. JX-BLITZ-GUIDE / JX-PIVOT play Renata instead of Seraphine. JX-METASRC plays Kai'Sa and 5 Bodyguard. |
| Display name JAXDD | agree | JX-ACADEMY title and homepage; JX-HEXKEY. Other sites say Bodyguard Jax or SeraGuards. |
| Unit costs, traits, ranges | agree | JX-NINJA-*, JX-WIKI, JX-MOBA-TRAIT. |
| Quest units Seraphine, Nasus, Tibbers | agree | Seraphine: every play guide. Nasus: JX-NINJA-UNITS, JX-NASUS-UNLOCK. Tibbers: JX-ACADEMY stage 2, JX-NINJA-TIBBERS, JX-PIVOT. |
| STAR3 jax, nasus, seraphine, kennen, lillia | agree | JX-ACADEMY final stars; JX-TFTGUIDES; JX-ALLGUIDES; JX-MOBA-COMP (Kennen or Lillia). Academy stage 4 allows dropping the last 1-cost 3★. |
| Holder order Jax, Nasus, Seraphine | agree | Every JAXDD / SeraGuards item list. Vi Thief's Gloves: JX-ACADEMY, JX-HEXKEY. |
| Jax BiS titan, bt, shojin | agree | JX-ACADEMY (final slot order Titan's, BT, Shojin; early board Shojin, Titan's, BT), JX-APEX, JX-ALLGUIDES, JX-TFTGUIDES, JX-METASRC, JX-BLITZ-GUIDE, JX-PIVOT. |
| Nasus BiS warmog, visage, crown | agree | JX-ACADEMY, JX-HEXKEY, JX-TFTGUIDES. JX-METATFTCC / JX-METASRC swap Crownguard for Gargoyle. |
| Seraphine BiS morello, void, shojin | agree | JX-ACADEMY, JX-HEXKEY, JX-APEX, JX-TFTGUIDES, JX-METASRC, JX-METATFTCC. |
| Level 4 at 2-3, no XP at 2-1 | agree | JX-MOBA-COMP, JX-TFTGUIDES, JX-METATFTCC, JX-BLITZ-GUIDE. JX-ALLGUIDES / JX-APEX say level 4 at 2-1. |
| Level 6 at 3-2, slow roll above 50 | agree | JX-ACADEMY (level 6, slow roll above 50), JX-MOBA-COMP, JX-APEX, JX-TFTGUIDES, JX-METATFTCC, JX-METASRC, JX-BLITZ-GUIDE. JX-ALLGUIDES says 3-1. |
| Stay at 6 until Jax 3★ | agree | JX-METASRC "do not level to 7 until 3-star Jax"; JX-MOBA-COMP push levels once core 3★s are done; JX-APEX level 7 once primary carry is 3★. |
| Level 7 deadline 4-5 | partial | JX-METASRC 4-5; JX-APEX 4-2; JX-ALLGUIDES 4-1; JX-MOBA-COMP / JX-TFTGUIDES 4-7; JX-METATFTCC 5-1. Choice: 4-5. |
| Level 8 at 5-2 | partial | JX-METASRC, JX-METATFTCC 5-2; JX-APEX 5-1; JX-MOBA-COMP / JX-TFTGUIDES 5-7. |
| Level 9 with Zeri | agree | JX-ACADEMY "Cap with Zeri"; JX-HEXKEY level 9 Zeri; JX-MOBA-COMP / JX-TFTGUIDES level 9 at 6-5. |
| Positions: mirror Academy so Seraphine is [3,6] and Jax is [1,6] | partial | Unmirrored Academy is the source; the mirror is the owner's carry-corner rule used by Hyperpop and K/DA. JX-METASRC also puts Jax in row 2. |
| Bodyguard Emblem is the main emblem | agree (holder not covered) | JX-ACADEMY `mainItem` Bodyguard Emblem. Holder Seraphine is **unguided**. JX-HEXKEY lists K/DA / Classical / Swiftstriker emblems instead. |
| Superstar = 4 distinct 3★s; one of Kennen or Lillia is enough | agree | JX-ACADEMY tip; JX-NINJA-SERA; JX-SUPERSTAR; JX-MOBA-COMP. |
| No PIVOT to another TFC strategy | not covered | JX-MOBA-COMP allows Renata instead of Seraphine inside the same line. JX-PIVOT's contested hint names K/DA Akali, which is not a TFC strategy. |
| Augment rail starts with Academy's eight, then SeraGuards / METAsrc reroll augments | agree (order partial) | JX-ACADEMY order first. JX-TFTGUIDES and JX-METASRC add ticket / trade sector / pandora. |
| Target traits Bodyguard 6, EDM 2, Indie 1, Heartsteel 1 | agree | JX-ACADEMY board; JX-HEXKEY; JX-TFTGUIDES; JX-ALLGUIDES also lists K/DA 3 and Superstar. |

## Guide conflicts (and the choice made)

1. **Backline: Seraphine vs Renata.** Academy, Mobalytics SeraGuards, tftguides, Apex, AllGuides, metatft.cc: Seraphine. Blitz Instant Crush and PivotTFT: Renata. **Choice:** Seraphine (the JAXDD board Academy lists). Renata is a within-comp substitute (Mobalytics), not a second strategy.
2. **When to hit level 6.** AllGuides: 3-1. Everyone else with a stage: 3-2. **Choice:** 3-2.
3. **When to leave level 6.** Deadlines span 4-1 to 5-1. **Choice:** leave when Jax is 3★, and by 4-5 at the latest (METAsrc; sits between Apex 4-2 and Mobalytics 4-7).
4. **Level 8.** 5-1 (Apex), 5-2 (METAsrc, metatft.cc), 5-7 (Mobalytics, tftguides). **Choice:** 5-2.
5. **Nasus third item.** Academy / tftguides: Crownguard. metatft.cc / METAsrc: Gargoyle. **Choice:** Crownguard core (Academy), Gargoyle first fallback.
6. **Vi timing.** Academy: look for Vi in stage 4; Star Attraction can field her at 4-6. Blitz Renata guide: Vi at level 9. **Choice:** field Vi when owned, once 6 Bodyguard is the goal (Academy / Mobalytics).
7. **Level 4 timing.** 2-1 (Apex, AllGuides) vs 2-3 (Mobalytics, tftguides, metatft.cc, Blitz). **Choice:** 2-3, with "do not buy XP at 2-1" from Mobalytics.
8. **Nasus shop status.** Repo `set.ts` (19.1 notes): Nasus is a shop unit. tft.ninja 19.2 game files: Nasus is unlockable. **Choice:** JAXDD treats Nasus as a quest unit. Jazz Jhin is not changed by this spec.

## Possible mismatches to review

No code exists yet. These are spec choices the implementer must not silently "fix":

1. **Unguided:** Bodyguard Emblem holder Seraphine; K/DA Emblem as a second emblem on Seraphine; Katarina as the Classical body that unlocks Nasus; component tie order; Thief's Gloves candidates after Vi; 50-gold floor after leaving level 6; level 10 never; no PIVOT lines; Yunara kept as a tempo unit because Academy's early board lists her; Superstar STRATEGY line (the trait is guided, the exact sentence is ours).
2. **Not implemented on purpose:** Academy alt build Jax Dawncore + Lich Bane (artifacts are not in `data/items.yaml`); Mobalytics Blighting Jewel; Renata-as-Seraphine substitute as a full board rewrite; Blitz / PivotTFT Renata Bodyguard Reroll; METAsrc Kai'Sa Swiftstriker line; He's Electric Kennen carry; Star Attraction encounter tracking (the coach cannot see encounters).
3. **Repo data is behind 19.2:** Nasus is still a shop unit in `set.ts` and Jazz Jhin still assumes that. JAXDD must gate him. Changing Jazz Jhin is a separate request.
4. **Sprites:** Jax, Kennen, Vi, Zeri need tiles 70–73 and an 8th `units.png` row. Cells 54–62 stay reserved for the unimplemented Juggernaut Vayne spec.

## Caveats

- HexKey reprints Academy. Do not count it as a second independent vote on tips.
- AllGuides GM+ sample is 276 games; Apex / HexKey / metatft.cc samples are larger and disagree slightly on averages.
- Academy board indexes assume `row*7+col`, row 0 front, same as the K/DA and Jhin guides docs.
- tft.ninja's Nasus unlock string still says "required number of items"; TFTraits and Hex & Roll fill in **2**. The spec uses 2 and says the in-game text wins.
- MetaTFT.com was not used.
