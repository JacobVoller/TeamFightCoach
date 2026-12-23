# Set 19 Renegade Reroll — reference guides

Strategy id `renegade-reroll`. Written **before** the spec `req/set19-renegade-reroll.md`, as `req/strategy-template.md` §14 and `.cursor/rules/strategy-guides.mdc` require. Documentation only: nothing here is read by code.

Not the same thing as the in-app **GUIDANCE** bullet (`req/prompts/strategy-guidance-panel.md`).

**Patch / date.** Fetched **Dec 20 2026**, patch **19.2b**. TFT Academy homepage and the Renegade Reroll page both showed Patch 19.2b. The Academy page said "Updated 8 hours ago" when the markdown fetch ran; the embedded JSON `updated` is `2026-12-20 09:23:24.034Z`. tft.ninja unit and trait pages cite game files build 19.2.0.6144448 (Dec 15 2026), updated Dec 18 2026.

**Fetch method.** Web search, then WebFetch. The TFT Academy page is JS-rendered, so items, hexes, augments and the board were read from the page HTML (`curl` of `https://tftacademy.com/tierlist/comps/set-19-samira-qiyana`, SvelteKit payload `data-url="/api/tierlist/comps?set=19"`, guide `compSlug` `set-19-samira-qiyana`, title `Renegade Reroll`, tier `S`). The homepage markdown listed **Renegade Reroll** as the only S-tier comp, style 2-Cost Reroll. HexKey reprints the Academy tips, so it is a mirror for tips and an independent source for match stats and its own item table. MetaTFT comps were not fetched.

## How to use

1. Before writing or changing a Renegade Reroll recommendation, read the matching cross-check row and the guide it cites.
2. Cite guide ids (`RR-ACADEMY`, `RR-MOBA-DUET`, …) in the code comment, spec cell and test comment of the decision.
3. If guides conflict, say so in that comment and in the report, with the choice made and why.
4. A decision no guide supports is marked `// UNGUIDED: <reason>` and listed under "Possible mismatches to review".
5. When behaviour changes, update the cross-check row and the date.

## Guides

| Id | Publisher / URL | Patch | Authoritative for | Fetched | Status |
|---|---|---|---|---|---|
| `RR-ACADEMY` | TFT Academy, "Renegade Reroll" (meta title "Renegade Qiyana Reroll", tier S, 2-Cost Reroll, MEDIUM; JSON updated 2026-12-20 09:23 UTC). https://tftacademy.com/tierlist/comps/set-19-samira-qiyana | 19.2b | Only S-tier listing; final board with stars, items and board indexes; early board; stage tips; carousel; augments; main champion Qiyana; alt artifacts; max cap Akali (True Damage) replaces Kennen and Pyke replaces K'Sante; level-up Pyke | Dec 20 2026 | fetched (comp JSON embedded in the page) |
| `RR-ACADEMY-HOME` | TFT Academy homepage. https://tftacademy.com/ | 19.2b | S tier contains only Renegade Reroll | Dec 20 2026 | fetched |
| `RR-HEXKEY` | HexKey, "Renegade Qiyana". https://hexkey.app/comps/metatft-renegade-qiyana | 19.2 | Avg 4.21, top 4 56.2%, win 13.3%, 149.7k games; roster items (Qiyana EoN + 2 HoJ; Evelynn Nashor / DCap / Flail; Ekko and Gragas Even / Spark / Sunfire); Aurora at 8, Pyke at 9; Akali replaces Kennen, Pyke replaces K'Sante. Tips copy `RR-ACADEMY` | Dec 20 2026 | fetched (Academy mirror for tips; independent for stats and items) |
| `RR-MOBA-DUET` | Mobalytics, "Deadly Duet", updated ~17 hours before fetch, patch 19.2. https://mobalytics.gg/tft/comps-guide/deadly-duet-3N1HKhpl2smMDozGVzPEwigJNYc | 19.2 | Level guide (3 at 2-1 10+ do not buy XP, 4 at 2-3 20+, 5 at 3-1 30+, slowroll at 3-2, 7 at 4-7, 8 at 5-7, 9 at 6-5); A-side / B-side; unlock Evelynn with Qiyana, Gragas, Lillia; slow roll above 50 for Qiyana and Gragas 3★; level 7 and roll Evelynn 3★ after the 2-costs; Qiyana outer front hex, Evelynn behind her, other frontliners split | Dec 20 2026 | fetched (board and item icons rendered as images; carousel text only partly returned) |
| `RR-MOBA-RR` | Mobalytics community, "ME : Qiyana Evelynn RR", patch 19.2. https://mobalytics.gg/tft/comps-guide/me-qiyana-evelynn-rr-3Nawkb1AqX5t0nFwZrQFPDTibiK | 19.2 | Level 7 after Qiyana 3★; Qiyana A1, Gragas A2, Evelynn C1; Pyke with Aurora if Evelynn 3★ is out of reach; early Sterak / EoN / HoJ on Qiyana | Dec 20 2026 | fetched (community guide, secondary) |
| `RR-MOBA-TRAIT` | Mobalytics, "How to Play Renegade" (updated Dec 8 2026). https://mobalytics.gg/tft/guides/set-19-renegade | 19.2 | Renegade roster and breakpoints 2/3/4/5; Deadly Duet line: slow roll 6 for Qiyana and Gragas, level 7 for Evelynn, Aurora and Graves complete 4 Renegade; Pyke unlock 85 gold at level 7 | Dec 20 2026 | fetched |
| `RR-APEX` | ApexTFT, "Renegade Qiyana Reroll". https://apextft.com/comps/renegade-qiyana-reroll/ | 19.2b | Avg 4.05, top 4 59.0%, win 14.5%, pick 6.7%; Qiyana EoN / HoJ / Deathblade; Evelynn DCap / Nashor / HoJ; 2-1 level 4; 3-2 level 6 slowroll; 4-2 level 7 once primary carry is 3★; 5-1 level 8; level 6 board Kennen, Qiyana, Gragas, Evelynn, Ekko, K'Sante | Dec 20 2026 | fetched |
| `RR-TFTBUILD` | tft.build, "Renegade Qiyana". https://tft.build/comps/renegade-qiyana/ | 19.2, updated Dec 20 2026 | Avg 4.1, top 4 57%, 5,686 games; early level 5 board Ekko, Gragas, Kennen, Lillia, Qiyana; mid level 6 adds Evelynn and K'Sante and drops Lillia; level 8 adds Aurora and Graves; Samira swaps for Aurora until Aurora; 2 items on Qiyana unlock Samira; level 5 at 2-5, level 6 at 3-2, level 7 at 4-2, level 8 at 5-1 | Dec 20 2026 | fetched (item names listed; per-champion item rows did not include the item names) |
| `RR-TFTFLOW` | TFT Flow, "Renegade Reroll". https://tftflow.com/composition/set19/renegade-reroll | 19.2 (comments through Dec 17) | 3★ Gragas, Qiyana, Evelynn; if Evelynn 3★ fails, level 8 and upgrade Graves; Pyke only after Gragas 3 and Qiyana 3 when far ahead; do not die stockpiling for Pyke; utility tank items, surplus can move to Ekko; High Rolling; K/DA emblem | Dec 20 2026 | fetched (item grids are images) |
| `RR-CODEX` | TFT Codex, "True Damage Qiyana & Evelynn". https://tftcodex.com/comps/true-damage-qiyana.html | 19.2, updated Dec 20 2026 | Diamond+ avg 4.25, 41,587 games; roll level 6 for Qiyana and Gragas 3★; most played Qiyana EoN + 2 HoJ; Academy Qiyana build second; Evelynn best avg Nashor / DCap / Flail, Academy build also listed; Gragas Gargoyle / Even / Visage; Graves HoJ / Sterak; level 8 adds Aurora; Samira for Graves is a common swap | Dec 20 2026 | fetched (positions on this page are a site rule, not match positions — not used for hexes) |
| `RR-NINJA-UNITS` | tft.ninja Set 19 units (build 19.2.0.6144448). https://tft.ninja/sets/19/units | 19.2 | Costs, traits, shop vs unlockable. Qiyana, Gragas, Kennen, Ekko, K'Sante, Graves, Aurora, Illaoi, Lillia, Neeko in the shop. Evelynn: 3 unique K/DA or Renegade. Samira: 2 items on a Classical, Renegade, or Trickshot champion. Pyke: 85+ gold at end of combat, level 7. Akali (True Damage): 320 True Damage Bling without K/DA Akali | Dec 20 2026 | fetched |
| `RR-NINJA-RENEGADE` | tft.ninja Renegade trait. https://tft.ninja/sets/19/traits/renegade | 19.2 | Breakpoints 2/3/4/5; six champions Qiyana, Samira, Evelynn, Aurora, Graves, Pyke; augments High Rolling, Renegade Circlet, Renegade Crown | Dec 20 2026 | fetched |
| `RR-NINJA-TD` | tft.ninja True Damage trait. https://tft.ninja/sets/19/traits/true-damage | 19.2 | Breakpoints 3/5; champions Kennen, Qiyana, Ekko, Senna, Yasuo, Akali (True Damage); A-side / B-side Bling | Dec 20 2026 | fetched |
| `RR-NINJA-BEACH` | tft.ninja Beach Pop trait. https://tft.ninja/sets/19/traits/beach-pop | 19.2 | Graves is Beach Pop; breakpoints 3/5/7. This board fields one Beach Pop | Dec 20 2026 | fetched |
| `RR-NINJA-SAMIRA` | tft.ninja Samira. https://tft.ninja/sets/19/units/samira | 19.2 | Cost 2, Classical / Renegade / Trickshot, range 4, unlock 2 items on a Classical, Renegade, or Trickshot champion | Dec 20 2026 | fetched |
| `RR-MOBA-UNLOCK` | Mobalytics, Set 19 unlockable champions (Dec 10 2026). https://mobalytics.gg/tft/guides/set-19-unlockable-champions | 19.2 | Samira: 2 items on Classical, Renegade, or Trickshot. Pyke: level 7 and 85 gold at end of combat | Dec 20 2026 | fetched |
| `RR-WIKI` | League Wiki, Set 19 base statistics. https://wiki.leagueoflegends.com/en-us/TFT:List_of_champions/Base_statistics/Set_19 | 19 | Range (1★): Qiyana 1, Graves 2, Pyke 1, Ekko 1, Illaoi 1, Akali True Damage 1, Evelynn 1, Aurora 4, Samira 4, K'Sante 1, Kennen 1, Gragas 1 | Dec 20 2026 | fetched |
| `RR-OPGG` | OP.GG Set 19. https://op.gg/tft/set/19 | 19.2 | Qiyana, Graves range 2, Pyke, Illaoi, Akali (True Damage) unlock text and roles | Dec 20 2026 | fetched |
| `RR-METATFT` | MetaTFT comps. https://www.metatft.com/comps | 19.2b | would be: Renegade Qiyana cluster averages | Dec 20 2026 | **not fetched** (not requested after the Academy and match-data pages above; MetaTFT pages are JS shells in prior set research) |

## Key claims

**Board (`RR-ACADEMY` finalComp).** Kennen 2★, Gragas 3★, Qiyana 3★, Ekko 2★, K'Sante 2★, Evelynn 3★, Aurora 2★, Graves 2★. Early: Kennen, Qiyana, Ekko, Evelynn. Max cap: Akali (True Damage) replaces Kennen; Pyke replaces K'Sante. `RR-TFTBUILD` early level 5: Ekko, Gragas, Kennen, Lillia, Qiyana, then drop Lillia at 6 when Evelynn and K'Sante arrive. `RR-APEX` level 6: Kennen, Qiyana, Gragas, Evelynn, Ekko, K'Sante.

**Items (`RR-ACADEMY`).** Qiyana: Hand of Justice, Edge of Night, Deathblade. Evelynn: Jeweled Gauntlet, Rabadon's Deathcap, Hand of Justice. Gragas: Gargoyle Stoneplate, Spirit Visage, Crownguard. Aurora: Morellonomicon. Graves: Thief's Gloves. Carousel: Hand of Justice, Sparring Gloves, B.F. Sword, Chain Vest. Alt: Infinity Force, Mittens, Gold Collector on Qiyana.

**Leveling.** Academy: level to 6 in stage 3, roll 2★ upgrades, then econ and slow roll above 50 for 3★; stage 4 cash out True Damage and push levels. Mobalytics Deadly Duet supplies the early gates Academy omits, and level 7 once the 2-cost 3★s are done (also Apex, tft.build, community Mobalytics). Deadly Duet dates level 7 at 4-7 and level 8 at 5-7; Apex and tft.build date level 7 at 4-2 and level 8 at 5-1.

**Unlocks.** Evelynn: 3 unique K/DA or Renegade (`RR-NINJA-UNITS`, `RR-MOBA-DUET`). Samira: 2 items on Classical, Renegade, or Trickshot (`RR-NINJA-SAMIRA`, `RR-TFTBUILD`). Pyke: level 7 and 85 gold (`RR-NINJA-UNITS`, `RR-TFTFLOW`). Akali True Damage: 320 Bling (`RR-NINJA-UNITS`, `RR-ACADEMY` stage 4). The coach cannot see Bling or end-of-combat gold.

**Positions.** Academy boardIndex, read as `row * 7 + col`, row 0 front: Qiyana 0 → `[0,0]`, Gragas 1 → `[0,1]`, K'Sante 6 → `[0,6]`, Kennen 13 → `[1,6]`, Evelynn 14 → `[2,0]`, Graves 21 → `[3,0]`, Aurora 22 → `[3,1]`, Ekko 27 → `[3,6]`. `RR-MOBA-RR` agrees Qiyana A1, Gragas A2, Evelynn C1. `RR-MOBA-DUET`: Qiyana outer front, Evelynn behind her, other frontliners across the board.

## Guide cross-check

| Decision | Guides | Result | Choice |
|---|---|---|---|
| Main carry Qiyana | `RR-ACADEMY`, `RR-MOBA-DUET`, `RR-APEX`, `RR-TFTBUILD` | agree | Qiyana |
| Second carry Evelynn | same | agree | Evelynn |
| Tank Gragas, 3★ | same | agree | Gragas 3★ |
| 3★ targets | Academy stars Qiyana, Gragas, Evelynn; Apex same | agree | those three |
| Final 8 | Academy, Apex, tft.build | agree | Kennen, Qiyana, Gragas, Ekko, K'Sante, Evelynn, Aurora, Graves |
| Qiyana BiS | Academy HoJ / EoN / DB; Apex same order different; Codex most played EoN + 2 HoJ; HexKey EoN + 2 HoJ | partial | Academy core; second HoJ and Codex/HexKey order are fallbacks after Evelynn has her Hand of Justice |
| Evelynn BiS | Academy JG / DCap / HoJ; Apex DCap / Nashor / HoJ; HexKey and Codex best avg Nashor / DCap / Flail | disagree | Academy core; Nashor and Flail are fallbacks |
| Gragas BiS | Academy Gargoyle / Visage / Crown; HexKey Even / Spark / Sunfire; Codex Gargoyle / Even / Visage | disagree | Academy core; Even, Spark, Sunfire fallbacks |
| Graves items | Academy Thief's Gloves; Codex HoJ / Sterak | partial | Thief's Gloves when Graves has 3 empty slots; otherwise HoJ / Sterak as fallback only if a guide named them — Codex named them, so they are fallbacks |
| Level 6 slow roll above 50 | Academy, Mobalytics, Apex, tft.build | agree | stay 6, spend only gold above 50 |
| Level 7 timing | after 2-cost 3★ (Mobalytics, Apex, tft.build) vs calendar 4-2 or 4-7 | partial | level 7 when Qiyana and Gragas are 3★; deadline 4-7 from Deadly Duet |
| Level 8 timing | Apex / tft.build 5-1; Deadly Duet 5-7 | disagree | 5-1 after level 7, because Apex and tft.build name the stage and Deadly Duet's 5-7 is the later safety date — record both; spec uses 5-1 and keeps 5-7 as the deadline |
| Early level gates | Academy silent; Deadly Duet 4 at 2-3, 5 at 3-1; Apex 4 at 2-1; tft.build 5 at 2-5 | disagree | Deadly Duet gates, because Academy omitted them and Deadly Duet is the named Mobalytics guide for this line |
| Hexes | Academy indexes; Mobalytics community A1/A2/C1 | agree | Academy hexes |
| Samira | tft.build swap for Aurora; Academy board has no Samira | partial | Samira is a tempo Renegade until Aurora or Graves is owned, then benched |
| Illaoi | Academy tip only, not on the board | partial | Illaoi may be fielded as a temporary tank when Gragas is not owned |
| Pyke | Academy cap replaces K'Sante; TFT Flow only after Qiyana and Gragas 3★ and high HP | partial | field Pyke only when owned and Qiyana and Gragas are 3★; otherwise keep K'Sante |
| Pivots | no fetched guide names a dropdown to switch to | not covered | no pivot lines |

## Guide conflicts

1. **Evelynn items.** Academy wants Jeweled Gauntlet, Deathcap, Hand of Justice. Match-data pages prefer Nashor's, Deathcap, Striker's Flail. Spec uses Academy as the editorial source the user named, with the match-data trio as fallbacks.
2. **Gragas items.** Academy wants Gargoyle, Visage, Crownguard. HexKey wants Evenshroud, Ionic Spark, Sunfire. Spec uses Academy core and the HexKey trio as fallbacks.
3. **Qiyana third item.** Academy and Apex use Deathblade. HexKey and the most-played Codex build use a second Hand of Justice. Spec uses Deathblade as the third core item and allows a second Hand of Justice as the first fallback, after Evelynn has her Hand of Justice.
4. **Level 8 date.** 5-1 versus 5-7. Spec levels to 8 at 5-1 once already level 7, and if still level 7 at 5-7, levels anyway.
5. **Early levels.** Apex says level 4 at 2-1. Deadly Duet says do not buy XP at 2-1 and level 4 at 2-3. Spec follows Deadly Duet.

## Possible mismatches to review

- Repo `set.ts` Renegade ids are only Aurora, Samira, Evelynn. Live trait pages list Qiyana, Graves and Pyke as well. The Renegade Reroll change must add those ids.
- True Damage in `set.ts` is Kennen and Ekko only. Qiyana and Akali (True Damage) must be added for the trait panel.
- Samira is already in the roster and is unlockable in live data. Existing strategies are not changed; this strategy gates Samira.
- Beach Pop trait ids are empty in `set.ts`. Graves should be added so the trait panel can count him. One Beach Pop does not reach the breakpoint of 3.
- Akali (True Damage) is a different champion from `akalikda`. New id `akalitd`.
- Coach cannot see True Damage side, Bling, or end-of-combat gold. ORDER lines state the instruction; they do not claim the unlock is done.
- Graves range is 2. Academy places him on row 3. Range ≤ 1 is the front-line rule used by other strategies; Graves is backline because range is 2.
- Evelynn and Ekko have range 1, but Academy places Evelynn on row 2 and Ekko on row 3. Hexes follow Academy, not the range rule.
- Level 7 board composition (which seventh unit) is not stated as a single list. Spec fields the level-6 six plus Graves when owned.
- Sparse-board fill order when Qiyana is missing is **unguided**.
- Exact ORDER and STRATEGY sentences are written for the coach UI; guides supply the advice, not the wording.
- No pivot target is named by a guide, so the spec has no pivot line.

## Refresh

Refresh when the patch changes, or by **Dec 27 2026**, or sooner if TFT Academy drops Renegade Reroll from S tier.
