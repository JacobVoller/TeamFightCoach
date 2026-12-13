# Set 19 Jazz Jhin — reference guides

Strategy id `jhin` (`src/sets/19/strats/jhin.ts`, spec `req/set19-jhin.md`). This file backfills the outside guides behind that spec and cross-checks the spec's key decisions against them. It is documentation only: it defines no data shape and nothing here is read by code. Same layout as `req/set19-hyperpop-reroll-guides.md`; rule for future strategies in `.cursor/rules/strategy-guides.mdc` and `req/strategy-template.md` §14. Other existing strategies are **not** backfilled.

Not the same thing as the in-app **GUIDANCE** bullet of `req/prompts/strategy-guidance-panel.md`.

**Patch / date.** Fetched **Dec 13 2026**, patch **19.1c** (Blitz labels its data patch `16.24`, Set 19 patch 19.1). The spec's own MetaTFT numbers (cluster 430000, Dec 12) are recorded in `req/set19-jhin.md` Appendix C and were **not** re-verified here (MetaTFT is a JS-only page with no HTML data). Refresh with the spec on patch 19.2 (expected Dec 16 2026).

**Fetch method (honest note).** `WebFetch` / `WebSearch` were rejected in the session that wrote this file ("Interaction not available to subagent"), so pages were fetched with a plain HTTP GET and the JSON that TFT Academy, Blitz and LoLCHESS embed in their HTML was read. No web search could be run; other sites were probed by known URL only.

## How to use

1. Before changing a Jazz Jhin recommendation (positions, quest rule, Slam, level timings, item priorities, unlocks, augments), read the matching cross-check row and the guide it cites.
2. Cite guide ids (`JH-ACADEMY`, `JH-BLITZ-COMPS`, ...) in the code comment, spec text and test comment of the decision, e.g. `// Guide: JH-ACADEMY, JH-BLITZ-UNLOCKS (Vladimir quest)`.
3. If guides conflict, say so in that comment and in the PR/report, and give the choice made and why.
4. If no guide supports a decision, mark it `// UNGUIDED: <reason>` and say so in the PR/report. Never decide silently.
5. When behaviour changes, update the cross-check row and the date.

## Guides

| Id | Publisher / URL | Authoritative for | Fetched | Status |
|---|---|---|---|---|
| `JH-ACADEMY` | TFT Academy, "Jazz Jhin" (comp "Classical Jazz Jhin", tier A, 4-cost Fast 8, medium), updated Dec 10 2026, patch 19.1c. https://tftacademy.com/tierlist/comps/set-19-jhin-flex (same comp list as the page used for Hyperpop) | Written stage 2/3/4 plan, early board, final board with items and board indexes, carousel, augments, level 9 flex | Dec 13 2026 | fetched (comp data read from the page's embedded JSON) |
| `JH-BLITZ-COMPS` | Blitz.gg Set 19 comps data, cluster 15 "Classical Jhin" (slug `virtuosos19-jhin19`), Platinum+, ranked, world, patch 16.24 / 19.1, generated Dec 13 2026 17:59 UTC. https://blitz.gg/tft/comps | Statistics: avg place 4.01 over 268k games, top 4 58.5%, top 1 17.6%; typical level stages; rolling gold per level; end board units, stars, items and holders; early boards; win conditions; positions; augments; carousel priority | Dec 13 2026 | fetched |
| `JH-BLITZ-UNIT` | Blitz.gg champion pages: https://blitz.gg/tft/champions/jhin (also thresh, vladimir, nasus, galio, samira, katarina), Platinum+ patch 16.24 | Per-unit top items in Blitz order, star distribution, item trios, single-item impact (Jhin) | Dec 13 2026 | fetched |
| `JH-BLITZ-UNLOCKS` | Blitz.gg Set 19 unlockables list, embedded in every Blitz Set 19 page (e.g. https://blitz.gg/tft/traits/hyperpop) | Official-style unlock text per unit (Thresh, Vladimir, Smeech, Samira) and the fact that Galio is **absent** from the list | Dec 13 2026 | fetched |
| `JH-LOLCHESS` | LoLCHESS guide deck "Classical Jazz Jhin" (tier A, "hot", cost 102), v19.1c, plus per-champion recommended items. https://lolchess.gg/meta | Final board with stars, items, hex indexes and three augments | Dec 13 2026 | fetched (Korean UI; ids read from embedded data) |
| `JH-METATFT` | MetaTFT comps (cluster 430000), cited by the spec | spec's win rates and item frequencies | not re-fetched | **not fetched** (empty JS shell). Spec Appendix C records the Dec 12 numbers. |
| `JH-OTHER` | Mobalytics (403 Cloudflare for any automated GET; no Jhin URL known), tactics.tools (cluster tables only, Diamond+ 19.1d), tftactics.gg (JS shell), LoL Wiki (403), op.gg (redirect), tft.ninja and TFT Flow (cited in the spec, not re-fetched) | none | Dec 13 2026 attempt | **not usable** |

### What each fetched guide says (Jhin)

**`JH-ACADEMY`**
- Stage 2: "Play Classical ASAP, preferably around Renata and Nasus. Samira can hold Jhin items, but she isn't great until 2* so prioritize playing stronger board."
- Stage 3: level and add frontline, econ up heavily; "unlock Thresh by mid Stage 3. Itemize him immediately."
- Stage 4: "Level to 8 at 4-1/4-2 with Thresh unlocked. Position to unlock Vladimir. Look for Jhin 2, Thresh 2, and Mel then go 9 for Smeech / 5 costs."
- Augment tip: early Renata + Nasus is the best way to unlock Thresh early; if you itemize Vladimir give him a mana item so he can cast; "Play 6 Classical only with emblem." Main item: Classical Emblem.
- Early board: Lillia 2★, Renata 2★, Nasus 2★ (Gargoyle Stoneplate), Samira 2★ (Infinity Edge, Last Whisper).
- Final board (0-based `row*7+col`, row 0 front, assumed): Thresh 4 (Spirit Visage, Crownguard, Gargoyle), KSante 15, Nasus 16, Vladimir 17 (Blue Buff, Morellonomicon), Galio 18, Mel 21, Lucian 25, Jhin 27 (Deathblade, Infinity Edge, Last Whisper). So only Thresh stands in the front two rows. Level 9 flex: Rell, Smeech at 2★. Alternative Jhin builds: Gold Collector, Fishbones, Hitmaker Emblem.
- Carousel: Gargoyle Stoneplate, B.F. Sword, Sparring Gloves, Recurve Bow. Augments (8, order shown): Swordsmith, Swordsmith II, Sword Overflow, Virtuoso's Circlet, Immortalized in Theater (Classical combat augment), Epic Rolldown, Deadlier Blades, Focused Fire.

**`JH-BLITZ-COMPS`** (cluster 15; Blitz levelling tag `fast_9`)
- Typical level stages (read from `strategy.level_stage`): 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-6, 8 at 4-2. Average gold rolled per level (`level_rolling_gold`): 8 → 26, 9 → 19, 6 → 2, 7 → 3, others ≈ 0. So the comp rolls at 8 and 9 (field meanings inferred).
- Early boards: Katarina + Nasus + Renata + Samira (best variation also adds K'Sante). Early carry-item holder: Samira → Jhin (similarity 0.96).
- End board 2★ everywhere: Lucian, Nasus, Galio, K'Sante (≈0.2–0.5 items), Jhin (Deathblade, Infinity Edge, Last Whisper), Mel (≈1.5 items), Thresh (Crownguard, Gargoyle, Spirit Visage), Vladimir (Adaptive Helm, Blue Buff, Morellonomicon), Smeech (≈2 items: Bloodthirster, Sterak's Gage, Titan's Resolve; flagged non-core).
- Win conditions: Thresh 2★ 87% of boards, Jhin 2★ 82%, Mel 2★ 49%, Vladimir 2★ 34%, Smeech 2★ 19%, Slayer Emblem 20% (avg place 2.54), Hitmaker Emblem 20% (2.60). Holders: Infinity Edge → Jhin 98%, Last Whisper → Jhin 92%, Deathblade → Jhin 93%, Gargoyle / Visage / Crownguard → Thresh 94–97%, Morellonomicon → Vladimir 68% / Mel 32%, Blue Buff → Vladimir 83%, Void → Mel 51% / Vladimir 46%, Shojin → Vladimir 60% / Mel 40%.
- Carousel priority: B.F. Sword, Sparring Gloves, Giant's Belt. Augments: Immortalized in Theater (Classical combat), Solo Plate, Good FOURtune. Positions (index): Thresh 3, K'Sante 2, Nasus 16, Vladimir 17, Galio 18, Jhin 21, Mel 22, Smeech 26, Lucian 27.

**`JH-BLITZ-UNIT`**: Jhin (tier 1, avg place 4.08, pick 10.1%) 2★ on 79% of boards (avg 3.65), 3★ 1%; top items Infinity Edge, Last Whisper, Deathblade, Giant Slayer, Guinsoo's, Striker's Flail, Hitmaker Emblem, Slayer Emblem, Gold Collector; best single items by impact: Slayer Emblem, Hitmaker Emblem, Gold Collector, Fishbones, Infinity Edge. Thresh: Gargoyle, Spirit Visage, Crownguard, Warmog, Protector's Vow, Dragon's Claw, Sunfire, Steadfast. Vladimir: Morellonomicon, Blue Buff, Jeweled Gauntlet, Adaptive Helm, Shojin, Void. Nasus / Galio: Gargoyle, Warmog, (Thief's Gloves on Galio), Visage. Samira: Last Whisper, Infinity Edge, Shojin, Deathblade.

**`JH-BLITZ-UNLOCKS`**: Thresh "Enemies spend 275 seconds Captivated by Classical"; Vladimir "Req. Lvl 8 – Only 1 champion in the 2 front rows of the battlefield"; Smeech "Req. Lvl 9 – Activate 9 or more non-unique traits"; Samira "2 items on a Classical, Renegade, or Trickshot champion". No Galio entry.

**`JH-LOLCHESS`**: Galio 2★, K'Sante 2★, Nasus 2★, Thresh 2★ (Gargoyle, Spirit Visage, Crownguard) in indexes 1–4; Vladimir 2★ (Morellonomicon, Blue Buff, Adaptive Helm) 17; Lucian 21; Mel 25; Smeech 2★ (Bloodthirster, Titan's Resolve, Sterak's Gage) 26; Jhin 2★ (Last Whisper, Infinity Edge, Deathblade) 27. Augments: Immortalized in Theater, Epic Rolldown, Swordsmith II. Per-champion items: Jhin Infinity Edge, Last Whisper, Deathblade, Guinsoo's, Giant Slayer.

## Guide cross-check

Source of "ours": `req/set19-jhin.md` and `src/sets/19/strats/jhin.ts`. Verdicts as in the Hyperpop guides file.

| Decision (ours) | Verdict | What the guides say |
|---|---|---|
| Comp = Jazz Jhin, Fast 8, Jhin main carry | agree | `JH-ACADEMY` "4-Cost Fast 8", Jhin main. Blitz tags the cluster `fast_9` but rolls at 8 and 9. |
| Early Classical bodies (Nasus, Renata, Katarina, Samira) by 2-5 | agree | `JH-ACADEMY` stage 2 tip; `JH-BLITZ-COMPS` early board Katarina, Nasus, Renata, Samira. |
| Slam: Infinity Edge + Last Whisper on Samira or Katarina, Gargoyle on Nasus | agree | `JH-ACADEMY` early comp (Samira IE+LW, Nasus Gargoyle); Blitz early holder Samira. Katarina as alternative holder is not in a guide. |
| Level 4 / 5 / 6 at 2-1 / 2-5 / 3-2 | agree | `JH-BLITZ-COMPS` exact stages. |
| Level 7 at 3-7 | partial | Blitz typical stage 3-6 (spec already notes no source for 3-5). |
| Level 8 at 4-2, roll at 8 for 2★ Jhin and Thresh | agree | `JH-ACADEMY` "8 at 4-1/4-2 ... Jhin 2, Thresh 2"; Blitz rolls 26 gold at level 8; Thresh 2★ 87%, Jhin 2★ 82%. |
| 10-gold roll floor | not covered | No guide gives a floor. |
| Level 9 only once Jhin and Thresh are 2★ (Mel not required) | partial | `JH-ACADEMY` lists "Jhin 2, Thresh 2, and Mel" before 9; Blitz Mel 2★ on 49% of boards. |
| Item order Jhin `ie, lw, db` | agree | Same three in all guides; Blitz holders 92–98%; LoLCHESS lists Last Whisper first. |
| Jhin fallbacks `flail, gs, rb` | partial | `JH-BLITZ-UNIT` Giant Slayer, Guinsoo's, Striker's Flail are 4th–6th; `JH-ACADEMY` alternatives are Gold Collector / Fishbones / Hitmaker Emblem (artifacts in spec §6 follow this). |
| Thresh `gargoyle, visage, crown` (fallbacks warmog, steadfast, claw) | agree (fallbacks partial) | Same three in all guides. Fallbacks: Blitz also ranks Protector's Vow, which we lack. |
| Vladimir `blue, morello` (third slot Slayer Emblem or fallback) | agree / partial | Blue Buff + Morellonomicon in all guides; third item Adaptive Helm in `JH-BLITZ-COMPS` and `JH-LOLCHESS` (we do not list `helm`). |
| Holder order Vladimir before Mel; Mel `morello, shojin, void` | agree | Blitz Vladimir ≈2.5 items vs Mel ≈1.5; Mel items Void, Shojin, Morello. |
| Nasus / K'Sante / Galio `gargoyle, warmog, visage` | agree | `JH-BLITZ-UNIT` top items. |
| Lucian never holds items | agree | ≈0.2 items on Blitz. |
| Smeech never holds items | disagree | `JH-BLITZ-COMPS` and `JH-LOLCHESS` give 2★ Smeech Bloodthirster, Titan's Resolve, Sterak's Gage. |
| Slayer Emblem on Jhin after IE + LW (else Vladimir) | agree | Blitz: Slayer Emblem is Jhin's top single item and a 20%-of-boards win condition. |
| Hitmaker Emblem / Classical Emblem have no holder | not covered / partial | Blitz ranks Hitmaker Emblem 2nd for Jhin; `JH-ACADEMY` names the Classical Emblem as main item. Spec says no source names a holder. |
| Positions: front group in row 0, centre-out | partial | `JH-LOLCHESS` puts four melee in row 0 (left-aligned); `JH-BLITZ-COMPS` puts only K'Sante and Thresh in row 0 and Nasus, Vladimir, Galio in row 2 even after Vladimir arrives. |
| Quest rule: at level 8, Vladimir not owned, one front unit at `[0,3]`, others in row 2 | agree | `JH-ACADEMY` final board (only Thresh in the front two rows) and tip "Position to unlock Vladimir"; Blitz unlock text. Academy's front unit is column 4, ours column 3. |
| Back row: Jhin in the right corner `[3,6]` | agree (2 of 3) | `JH-ACADEMY` and `JH-LOLCHESS` index 27; `JH-BLITZ-COMPS` has Jhin at index 21 (left corner). |
| Unlock Thresh (275 s Captivated by Classical) | agree | `JH-BLITZ-UNLOCKS`; `JH-ACADEMY` "mid Stage 3". |
| Unlock Vladimir (level 8, 1 champion in front two rows) | agree | `JH-BLITZ-UNLOCKS` verbatim. |
| Unlock Smeech (level 9, 9+ non-unique traits; Miss Fortune/Lucian Hitmaker detail) | agree (detail not covered) | `JH-BLITZ-UNLOCKS`; the Hitmaker swap tip is not in a fetched guide. |
| Unlock Samira (2 items on Classical/Renegade/Trickshot) | agree | `JH-BLITZ-UNLOCKS`. |
| Galio is a quest unit (level 7, Bodyguard/Frontman/Juggernaut) | disagree | `JH-BLITZ-UNLOCKS` has no Galio entry; no guide gives an unlock. The spec already notes tactics.tools also shows none. |
| Augments `swordsmith, swordsmith-ii, sword-overflow, classical-circlet, immortalized-in-theater, epic-rolldown, deadlier-blades, focused-fire, good-fourtune` | agree (Solo Plate missing) | `JH-ACADEMY` eight; `JH-BLITZ-COMPS` Immortalized, Solo Plate, Good FOURtune; `JH-LOLCHESS` Immortalized, Epic Rolldown, Swordsmith II. |
| Component preference sword, gloves, bow, vest, cloak, belt, tear, rod | agree (belt later) | Carousel: Blitz B.F. Sword, Sparring Gloves, Giant's Belt; Academy Gargoyle, Sword, Gloves, Bow. |
| Target traits Classical 4, Jazz 3, Encore 2, Bodyguard 2, Frontman 2, Arcanist 2 | agree | Blitz traits on the cluster: Classical style 2, Jazz style 2 (51% of boards), others first breakpoint. |
| Pivots to Ionic Spark / Hyperpop Reroll | not covered | No fetched guide. |

## Possible mismatches to review

No code or behaviour was changed.

1. **Galio is a quest unit** in `questUnitIds` and has an ORDER unlock line; the Blitz unlock list and the guides give none. (Spec already flags it; Blitz is a second data source.)
2. **Smeech "never holds items"** versus 2★ Smeech with three items in `JH-BLITZ-COMPS` and `JH-LOLCHESS`.
3. **Level 9 without Mel 2★** versus Academy's "Jhin 2, Thresh 2, and Mel"; **level 7 at 3-7** versus Blitz 3-6.
4. **Vladimir third item** Adaptive Helm (`helm`) appears in two guides; our third slot is the Slayer Emblem or fallbacks `jg, dcap, arch, void`.
5. **Emblems:** Hitmaker Emblem (Blitz #2 for Jhin) and Classical Emblem (Academy main item) have no holder rule.
6. **Front line layout once Vladimir is owned:** Blitz keeps three melee units in row 2; ours refills row 0.
7. **Unguided:** 10-gold roll floor, Katarina as Jhin's temporary holder, the Miss Fortune/Lucian Smeech trick, pivots, column packing orders. Several are cited in the spec to TFT Flow / tft.ninja, which were not re-fetched.

## Caveats

- Guide data is Platinum+ (Blitz) or editor judgement (Academy); the spec's own MetaTFT numbers are Silver + Gold.
- Board indexes assume `row*7+col`, row 0 front. LoLCHESS's index list disagrees with the other two on the front line, so use positions only as indicative.
- MetaTFT, tft.ninja and TFT Flow (cited by the spec) could not be re-verified.
