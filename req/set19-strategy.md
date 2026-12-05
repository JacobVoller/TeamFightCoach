# Set 19 (Prismatic Tour) strategies — Dec 5 live update: Hyperpop Reroll primary + K/DA Ahri Alune backup

Updates the Dec 2 spec with three days of live data (patch 19.1b). Set 19 is live since Dec 2, 2026; 19.2 is Dec 15. Every placement / pick-rate number is **PROVISIONAL** (days 1–4, filters differ). Mark them in code with `// PROVISIONAL: refresh ~Dec 15 (patch 19.2)`. Do not invent stats, item holders, hexes or unlock counts. **Data gap** means leave that behaviour out.

Jacob (NA, Iron#XJDQ) is **Silver III 44 LP** on MetaTFT, not Gold. His lobbies are Bronze/Silver. Use Silver–Gold numbers for him. Work in `/workspace/tfc_src3` style: `StrategyBase` subclass, one singleton, `registerStrategy("set19", {…})` at the bottom. Do not rewrite `default.ts` from scratch.

## What changed since Dec 2 (say this plainly)

1. **Hyperpop Reroll is still a good primary.** Mobalytics (Dec 5): A tier, Easy, "Hype Train". MetaTFT Silver–Gold: 4.21 avg, 54.9% top 4, 18.1% win. It did slip: Blitz went from 3.87 to 4.07 avg, pick 28.0% to 18.7%. op.gg went from 4.21 to 4.28.
2. **Patch 19.1b (Dec 2–3) did not touch Hyperpop, Ziggs, Kobuko, Jazz or Jinx.** Only Seraphine changed: 3★ ability damage 1240 AP → 1160 AP (about -6%). Also changed: Collab rewards lowered, Ahri, Kayle, Yone, Sona. Source: Riot patch 19.1 notes and lolchess (Dec 3).
3. **Ionic Spark Jazz Jinx dropped.** Dec 2 numbers were early. Now MetaTFT Silver–Gold 4.15 / 56.9%, Plat+ 4.48 / 50.6%; Blitz 3.90 / 61.7% (was 3.69). Mobalytics lists it A tier, Fast 9, not Easy. No nerf; the early numbers regressed. **Replace it as the backup.**
4. **New backup: K/DA Ahri Alune** ("Fox in the Spotlight", Choreographer K/DA Ahri Alune). Best Silver–Gold result of the common comps: 3.92 avg / 61.7% top 4 (MetaTFT). Mobalytics S tier (Medium); TFT Academy "Easy, Fast 8" (19.1b). Fast 8 also fixes Jacob's real problem (see below).
5. **Jacob's real problem is leveling, not the comp.** From his 23 Set 19 games (MetaTFT public match files): all 23 were Hyperpop, avg 4.70, 12 top 4s, 1 win. Final level vs place: level 5 → avg 7.67 (3 games), level 6 → 5.88 (8 games), level 7 → 3.50 (8 games), level 8 → 2.50 (4 games). Lobbies: 14 of 23 had no other Hyperpop board, so contest is not the cause. Eight games ended at level 6 between 5-2 and 5-7, with about 0 gold left. Three ended at level 5 at 4-3/4-4. **Match files only show the final board, so the exact turn he leveled is unknown.**

## Why these comps (live, Dec 5, 2026)

MetaTFT public API (`api-hc.metatft.com/tft-comps-api/comps_stats`, queue 1100, current patch 19.1b, last 3 days). Web page matches the Plat+ filter exactly.

| Comp | Silver–Gold avg / top 4 / pick | Plat+ avg / top 4 / pick | Blitz avg / top 4 / pick (filter not stated) | Mobalytics Dec 5 |
|---|---|---|---|---|
| K/DA Ahri Alune | 3.92 / 61.7% / 4.7% | 4.28 / 54.9% / 9.5% | 3.75 / 64.9% / 6.3% | S, Medium, Fast 8 |
| Classical Jhin | 3.96 / 59.6% / 8.9% | 4.24 / 54.5% / 10.6% | 3.70 / 64.2% / 16.9% | S, Medium, Fast 8 |
| Juggernaut Vayne (TF / Pyke) | 4.12 / 58.7% / 3.8% | 4.34 / 54.9% / 8.2% | 3.52 / 69.9% / 7.5% | A (Wall of Sound), Fast 8 |
| Hyperpop Reroll | 4.21 / 54.9% / 6.8% | 4.28 / 53.7% / 4.5% | 4.07 / 57.1% / 18.7% | A (Hype Train), Easy, Lvl 5 |
| Ionic Spark Jazz Jinx | 4.15 / 56.9% / 5.2% | 4.48 / 50.6% / 7.7% | 3.90 / 61.7% / 20.4% | A (Jazz Fusion), Fast 9 |
| K/DA Neeko reroll | 4.48 / 49.9% / 4.8% | 4.28 / 53.9% / 5.0% | 4.20 / 55.0% / 11.6% | S (Rising Stars), Easy |

Notes: Silver–Gold = MetaTFT `rank=SILVER,GOLD`, 6.68M comps; Plat+ = `PLATINUM…CHALLENGER`, 666k comps. K/DA Neeko is rank-sensitive (bad at Silver–Gold, 4.18 at Emerald+, only 72k Emerald+ comps, small sample). Swiftstriker Zeri has a 20–24% win rate but only 43–47% top 4 in MetaTFT (Blitz shows 3.76): a high-variance trap, not recommended. tactics.tools page text was garbled (labelled "Set 15"); not used. TFT Academy (19.1b): "No S tier"; lists Ahri Alune as Easy Fast 8.

## 1. Set data — `src/sets/19/set.ts`

Keep the Dec 2 unit table for Hyperpop (ziggs, kobuko, lulu, tristana, seraphine, swain, garen, teemo). Remove Garen from `frontman`. **Drop the Ionic/Jazz Jinx units** from the plan (they stay only if already registered). Add for Ahri Alune (costs from tft.ninja, Dec 1; traits only where confirmed, else leave off):

| id | name | cost | traits / unlock |
|---|---|---|---|
| neeko | Neeko | 1 | K/DA, Encore, Prodigy |
| gragas | Gragas | 2 | K/DA, Juggernaut |
| lux | Lux | 2 | Ionic Spark, Prodigy |
| ekko | Ekko | 3 | Heartsteel? (**verify**) |
| ksante | K'Sante | 3 | Heartsteel (Mobalytics: Heartsteel route) |
| malzahar | Malzahar | 3 | Prodigy (Mobalytics) |
| viego | Viego | 3 | (**data gap**) |
| yone | Yone | 4 | Heartsteel (Mobalytics) |
| leona | Leona | 4 | K/DA, Bodyguard, Manager |
| ahri | Ahri | 4 | K/DA, Choreographer |
| alune | Alune | 4 | Heartsteel, Manager, Prodigy. **Unlock: level 7 + 4 unique Heartsteel or Prodigy champions fielded.** |
| garen | Garen | 4 | Synthwave, Choreographer (already registered) |

- Check id collisions with Set 18 (`UNIT` map overwrites by id); prefix `s19-` if needed.
- `ranked` (cited): ahri = Jeweled Gauntlet, Rabadon's Deathcap, Spear of Shojin (Mobalytics + TFT Codex). alune = Morellonomicon, Spear of Shojin, Jeweled Gauntlet. garen = Sterak's Gage, Gargoyle Stoneplate, Warmog's Armor. yone = Thief's Gloves (Mobalytics). leona = Gargoyle Stoneplate, Warmog's Armor (TFT Codex). Other units: data gap.
- Hyperpop `ranked` as in the Dec 2 spec (ziggs AP: Rageblade / Jeweled Gauntlet / Striker's Flail; seraphine Shojin / Morello / Void; teemo Nashor's / JG / Flail; kobuko Warmog's / Gargoyle / Gargoyle; tristana IE / LW / Shojin).
- Unlock text block (no code): Kobuko = 2★ Ziggs holding 1 item. Seraphine = 4 rerolls before the Stage 2 carousel. Lulu = Hyperpop casts 10 times with the trait active. Tristana = 5 kills with Hyperpop active. Teemo = 900 Hype. Alune as above.

## 2. Hyperpop Reroll — `src/sets/19/strats/default.ts`

Registered `id: "hyperpop-reroll"` (stays `strategies[0]`; the comp still exists and is still the primary). Name **Hyperpop Reroll**. Old saves with `strategy: "default"` fall back to `strategies[0]` (checked in `resolveSetAndStrategy`).

Plan (Mobalytics Hype Train, Dec 5, Easy; PROVISIONAL):
- Level 3 at 2-1 (10+ gold, **no XP before 2-1**), level 4 at 2-3 (20+), level 5 at 3-2 and slowroll above 50, level 6 at 3-7 (50+), level 7 at 4-5 (50+), level 8 at 5-2 (30+), level 9 at 6-2 (20+).
- Roll 4 times before the Stage 2 carousel (Seraphine). Item on 2★ Ziggs for Kobuko. Final board: Teemo, Seraphine, Kobuko, Ziggs, Garen, Swain, Lulu, Tristana.
- STAR3 gate = Ziggs, Kobuko, Lulu (Tristana is optional).
- **New hard deadlines from Jacob's data (level beats rolling):** the engine must recommend leveling and stop rolling when any of these is true regardless of 3★ progress: level 6 by 4-1, level 7 by 4-5, level 8 by 5-2. Message example: "Stop rolling: you are level N at <stage>. Level now; your games at level 7+ averaged 3.2, at level 6 or lower 6.4." (Show only the first clause in the coach; the stats stay in comments.) The existing latest-allowed checkpoints (4-1 / 5-1) become 4-1 / 4-5 / 5-2.
- Pivot (no Contested): at 3-2 or later with no Ziggs and no Kobuko owned, add `PIVOT to K/DA Ahri Alune` if the player holds an AP opener or AP components (data gap on exact test: use any 2★ unit with an item, or Neeko/Gragas/Lux owned). Text-only scout line at 3-2 (existing).
- Keep the Seraphine 3★ nerf in a comment: 1240 → 1160 AP (19.1b); do not change decisions for it.

## 3. New strategy — `src/sets/19/strats/ahri-alune.ts`

Register `id: "ahri-alune"`, name **K/DA Ahri Alune**, Fast 8 (MetaTFT Silver–Gold 3.92 / 61.7%, PROVISIONAL). Replaces `ionic-jazz-jinx` from the Dec 2 spec (drop that file from the plan).
- Final board (Mobalytics Fox in the Spotlight, Blitz): Ahri, Alune, Garen, Yone, Leona, K'Sante, Malzahar, Viego; Dr. Mundo at level 9 (TFT Academy / Blitz). Traits: Choreographer, K/DA, Heartsteel. Flex: Nidalee instead of Viego late (TFT Academy).
- Early openers: Neeko, Ekko, Gragas, Lux. Play an upgraded AP opener and slam items on a temporary holder for Ahri. Keep Neekos: Prodigy helps the Alune unlock (Blitz option boards, TFT Academy).
- Levels (Blitz; Mobalytics agrees on 8): 4 at 2-1, 5 at 2-5, 6 at 3-2 (keep about 30 gold per Mobalytics), 7 at 3-5 (Blitz; stabilize, 20+ gold) or 4-1 with 50+ gold (Mobalytics), 8 at 4-2 then roll for 2★ Ahri, Alune and Garen (Mobalytics 30+ gold at level 8). Level 9 at 5-5 with 20+ gold. Do not roll before 8.
- Alune unlock: at level 7+, field 4 unique Heartsteel or Prodigy units (K'Sante, Yone, Malzahar, Neeko, Lux; Sett, Kayn, Ezreal also Heartsteel). Do it before the level-8 rolldown. Ahri on the Manager Spotlight hex (hex id: **data gap**).
- Items: Ahri first (Jeweled Gauntlet, Rabadon's, Shojin), then Alune, then Garen / Leona tank items. Augments (Blitz/Mobalytics): econ augment to reach 8, early AP opener. Names: **data gap**.
- Pivot (text): back to Hyperpop Reroll if before 3-2 you own 2★ Ziggs plus Kobuko and have no AP opener. If Ahri/Alune/Garen are contested, compare flex boards (Blitz).

## 4. Pivot summary (no Contested checkbox)

No contested field in `CoachState`, no UI, no checkbox. `tests/game.test.ts` line 56 (`"contested" in fresh === false`) must pass.

## 5. Wiring

- `src/index.html`, `tests/harness.ts`: add `sets/19/strats/ahri-alune.js` after `default.js`.
- Registry test: `s19` strategy ids `["hyperpop-reroll", "ahri-alune"]`. Replace `"default"` with `"hyperpop-reroll"` in `registry.test.ts`, `default.test.ts`, `ui/view.test.ts`.

## 6. Tests

`tests/sets/19/strats/default.test.ts`: id `hyperpop-reroll`; `resolveSetAndStrategy("set19","default").strategy === "hyperpop-reroll"`; Seraphine exists cost 2; Garen not Frontman; level-6 gate Ziggs/Kobuko/Lulu 3★; **hard deadline cases**: level 5 at 4-1 with 60 gold and no 3★ → level up (not roll); level 6 at 4-5 → level 7; level 7 at 5-2 → level 8; level 8 at 5-2 → no extra push; pivot line at 3-2 with no Ziggs/Kobuko and an AP opener; none otherwise; no `contested` text.

`tests/sets/19/strats/ahri-alune.test.ts` (new): id; level plan 4 at 2-1, 5 at 2-5, 6 at 3-2, 8 at 4-2; Alune unlock text at level 7 with four Heartsteel/Prodigy units; `ranked` for Ahri/Alune/Garen; pivot-back text; no `contested`.

`tests/sets/registry.test.ts`: two strategies, first is `hyperpop-reroll`; id-collision test for new unit ids.

## 7. Docs

README/strategy doc: both strategies, the stats table (dated Dec 5, filters named), unlock model, and the leveling-deadline rule with a one-line reason.

## 8. Acceptance checks

- `tsc` and the full suite pass; no `contested` in `src/` or UI.
- A level-6 board at 4-5 with 3★ Ziggs/Kobuko and 20 gold says "level to 7 now", not "roll".
- Level-3 board with Ziggs + Kobuko still recommends item on Ziggs and 4 rerolls before the Stage 2 carousel.
- The coach never tells the player to buy Lulu, Tristana, Seraphine, Teemo or Alune from the shop before they are unlocked.

## Data gaps

- Exact turns Jacob leveled (match files show only the final board); his augments (field is empty in the data).
- Juggernaut Vayne / Classical Jhin item holders and unlocks beyond Thresh (275 s Captivated by Classical) and Smeech (9+ non-unique traits): not implemented.
- Traits for Ekko, Viego; hex positions; live augment names; Set 19 shop odds.

## Sources (read Dec 5, 2026, about 8–9 AM America/Chicago)

- MetaTFT public API `comps_stats` + `comps_data` (patch 19.1b, 3 days, Silver–Gold / Gold–Plat / Plat+ / Emerald+ / all); MetaTFT comps page (Plat+, 664,632 comps, 19.1b); MetaTFT profile and match files for Iron#XJDQ (23 Set 19 games, Dec 2–4).
- Blitz comps tier list (19.1, 1,168,577 comps, filter not stated) and Blitz Ahri Alune page.
- op.gg meta-trends (19.1b, 2,221,605 boards, Global).
- Mobalytics: best comps (Dec 5), Hype Train and Fox in the Spotlight guides, unlock guide (Dec 2).
- TFT Academy Ahri Alune guide (19.1b); TFT Codex (Dec 4, Diamond+, 48 games, small sample).
- Riot patch 19.1 notes and lolchess patch list (19.1b, Dec 3); tft.ninja game files (Dec 1).
