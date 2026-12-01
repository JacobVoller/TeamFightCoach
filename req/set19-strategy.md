# Add Set 19 Prismatic Tour strategies (Hyperpop default + two Fast 9 backups)

Add two more Set 19 strategies next to the existing Hyperpop reroll default, and expand the Set 19 roster so the coach can run all three comps from `req`-style rules. Jacob is a new TFT player (Gold IV, was Silver). His Set 18 line was Eclipse Kayle. These are his day-one Set 19 plans: a checklist reroll (closest to Eclipse) plus two Fast 9 outs when that line is contested or the opener is dead.

Set 19 (Prismatic Tour) goes live Wednesday, December 2, 2026, with patch 19.1. This spec is written from PBE / preview sources on Monday, November 30, 2026 (America/Chicago). **Every placement number, pick rate, and PBE-only combat value is provisional.** Mark those values in code comments as `// PROVISIONAL: refresh ~Dec 9 with live MetaTFT data`. Do not invent stats, item holders, hexes, or unlock counts. If this doc says **data gap**, leave that behavior out.

Work in this repo. Follow `src/sets/19/strats/default.ts` and `src/sets/18/strats/eclipse.ts`: each strategy is a class that extends `StrategyBase`, there is one singleton, `registerStrategy("set19", {…})` sits at the bottom, and economy helpers belong to the strategy. **Do not rewrite `default.ts` from scratch** — it already implements Comp A (see section 9). Update it, then add the two new files.

## Source of truth (do not change these rules)

- **Three strategies** under `set19`. `default` stays `strategies[0]` (empty resolve / latest set still picks it).
  - `id: "default"`, display name **Hyperpop Reroll** — Comp A, level-5 slowroll.
  - `id: "ionic"`, display name **Ionic Spark** — Comp B, Fast 9, Jinx + Gwen.
  - `id: "jhin"`, display name **Classical Jhin** — Comp C, Fast 9, Jhin carry.
- The coach **recommends** a switch with a `PIVOT to …` STRATEGY line. It never writes `st.strategy` itself.
- **Comp A final board** (Blitz Hyperpop guide / comps article, updated Nov 28): **Ziggs, Kobuko, Lulu, Tristana, Teemo, Swain, Garen**. Traits to play: Hyperpop 5, Frontman 2 (Kobuko + Swain). Lulu + Garen also makes Choreographer 2, and Ziggs + Swain makes Arcanist 2 — those come for free; do not reroll just to force a higher breakpoint.
  - **3★ targets:** Ziggs, Kobuko, Lulu, Tristana. Teemo, Swain, and Garen are 1–2★.
  - **Items (cited):** Tristana first — Infinity Edge, Last Whisper, Spear of Shojin. Teemo second — Morellonomicon, Spear of Shojin, Void Staff. Kobuko — Gargoyle Stoneplate ×2 + Warmog's. Never put carry items on Kobuko / Swain / Garen, and never put tank items on Tristana / Teemo.
  - **Leveling:** level 4 at 2-3, level 5 at 3-2, then slow roll above 50 gold until the four Yordles are 3★. Do not level to 6 while those 3★ are unfinished. Level 6 at 4-1, level 7 at 5-1, then add Swain and Garen and buy Teemo for Hyperpop 5.
  - **Unlock clock:** put **one completed item on 2★ Ziggs immediately** — that opens Kobuko. Field Kobuko with Ziggs to turn Hyperpop on before Lulu / Tristana / Teemo counters start.
- **Comp B final board** (Blitz comps article, 7 Ionic Spark): **Elise, Annie, Tibbers, Shyvana, Aurora, Jinx, Gwen**, then at 9 **Miss Fortune** (Hitmaker 2 with Jinx) and **Leona** (Bodyguard 2 with Tibbers).
  - **Items (cited):** Shyvana first — Gargoyle, Spirit Visage, Warmog's (three items on an Ionic Spark or Hitmaker champ at level 7 is the Jinx quest; the quest checks the count, not which items). Jinx — Guinsoo's Rageblade, Infinity Edge, Last Whisper. Gwen — Edge of Night, Hand of Justice, Jeweled Gauntlet.
  - **Leveling (Blitz article):** level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-6, 8 at 4-2, then push 9. Roll at 8 only to stabilize or 2★ units you already have.
  - **Annie 2★ + one item unlocks Tibbers.** Put Annie just in front of Tibbers so she dies first (Tibbers enrages when your strongest Annie dies).
- **Comp C typical late board** (Blitz Classical Jhin page, read Nov 30): **Jhin, Thresh, Mel, Nasus, K'Sante, Lucian, Galio, Vladimir**, with **Smeech** as the optional level-9 cap (flex: Rell for R&B 2 with Mel, or Miss Fortune).
  - **Jhin items (cited):** Last Whisper, Infinity Edge, Deathblade (TFT Flow default; Blitz lists the same three as core). Gold Collector is a cited best-in-slot alternative — only add it to `ranked` if that item already exists in `data/items.yaml`; **do not invent an item id**.
  - **Thresh items (TFT Flow):** Crownguard, Gargoyle Stoneplate, flex Spirit Visage.
  - **Mel / Galio / Nasus / K'Sante / Vladimir item holders:** **data gap.** Blitz lists Blue Buff, Jeweled Gauntlet, Bloodthirster, and Sterak's Gage as additional core items on the comp page, but the fetched text does not name a holder. Do not invent a 1-2-3 BiS for those units. Leftover AP items may go to Mel only after Jhin has 3 items; leftover tank / bruiser items may go to Thresh first, then the front line. Skip a craft rather than guess a holder.
  - **Leveling (Blitz Fast 9):** level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-7 (stabilize, stay 20g+), 8 at 4-2 (stabilize, stay 20g+), then push 9 to 2★ Jhin / Thresh / Vladimir.
  - **Nasus is not an unlock.** He is a 2-cost Classical / Bodyguard in the shop from the start (tftanalytics champion list, Nov 28; Nasus is absent from the 32-name official unlock list). The earlier starter note was wrong about this. Have **Classical active by 2-5** so Thresh (275 seconds Captivated) can realistically open by 4-2.
  - **Vladimir setup (TFT Flow):** at level 8, for one combat you can afford to lose, solo a tank in the front line with **no other units in the front two rows**, then restore a full front wall. This is the only positioning exception in the spec.
- **Positioning (all three), except the Vladimir fight:** tanks on **row 0**; carries in a **back-row corner**. Exact published hex grids were not readable on the JS-heavy comp pages — use the ideals in each strategy section, then pack/center like Eclipse / the current Hyperpop code. Do not invent a grid that a page did not show.
- **Scout at 3-2. Lock a line by 4-1.** Same habits as Set 18. Slam leftover components into items by stage 4.

## Why these comps (cited, pulled Nov 30 2026)

All figures below are **PBE, not live ranked.** // PROVISIONAL: refresh ~Dec 9 with live MetaTFT data (Gold, last 3 days, patch 19.1 or 19.2 if 19.1 week is messy).

Primary table: [Blitz Set 19 comps](https://blitz.gg/tft/set19/comps), Patch 19.1, **126,158 comps**, page said "updated 1 minute ago" when read on Nov 30.

| Comp | Style | Avg place | Top 4 | Win | Pick |
|---|---|---|---|---|---|
| Classical Jhin | Fast 9 | **3.54** | **67.8%** | 21.4% | **40.4%** |
| Ionic Spark Jazz Jinx (related splash) | Fast 9 | 3.69 | 65.1% | 19.0% | 28.1% |
| Ionic Spark Jinx Shyvana (vertical 7, Comp B) | Fast 9 | **3.88** | **60.6%** | 16.1% | 14.2% |
| Hyperpop Reroll (Comp A) | Slowroll lv 5 | **3.90** | **61.3%** | 18.1% | **27.2%** |

[Classical Jhin comp page](https://blitz.gg/tft/set19/comps/c_p6bshq37) on the same day: 3.54 / 67.8% / 21.4% / 40.4%, from **13,868 observed games**.

Why this trio, not the slightly higher Blitz names:

- **Hyperpop is the beginner default.** Fixed unlock chain, one slowroll level, and the trait pays gold and duplicators while you 3★. Closest thing in the set to the Eclipse checklist Jacob already knows. The catch: you must reach **5 Hyperpop** (Teemo). Blitz Hyperpop guide (updated Nov 28): boards at 5 Hyperpop placed **2.71** average and finished top 4 in **83%**; boards that stopped at 3 or 4 placed **5.42**. // PROVISIONAL
- **Ionic Spark is the Fast 9 out when Hyperpop is contested or the Ziggs opener misses.** Tank-item slams *are* the Jinx unlock. Rageblade + crit is a familiar Kayle-like carry set. Gwen comes online by leaving Ionic Spark on the board. Implement the **vertical 7** board from the Blitz comps article (clear checklist). The **Jazz Jinx** cluster is currently stronger and more contested (3.69 / 65.1% / 28.1% pick on Blitz). If both are open, a STRATEGY line should say to prefer the Jazz splash over forcing 7 Ionic Spark on a weak board (same advice as the Nov 29 starter note, still supported by Nov 30 Blitz). Do not build a fourth strategy engine for Jazz in this pass.
- **Classical Jhin is the high-sample PBE leader**, so Jacob will see it and can play it when the opener is Classical and the items are AD. It is less beginner-friendly (several unlocks, Fast 9 economy, **40.4% pick** — scout at 3-2 and leave if two others are already in). TFT Flow listed it as B tier earlier in PBE and moved it **B → A** in its Nov 30 change log. Use it as backup #2, not the default, because of contest rate and unlock load.

Other strong PBE names, **not** implemented here (leave a short STRATEGY-only "other lines exist" note at most; do not add units just for these):

- Blitz Nov 30 also shows Swiftstriker Jazz Zeri at 3.82 / 61.9% / 15.5% pick, Beach Pop Zac Taliyah at 3.97 / 60.4% / 10.0%, and a low-sample Gu Feng Xayah Galio at 3.47 / 67.2% / 1.1% pick. MetaTFT's PBE list (web snapshot Nov 30, last 3 days, patch 19.1 Nov-20) had **Beach Pop Graves** at 3.14 / 74.4% top 4 / 0.26 pick rate, **Hyperpop Kobuko** at 3.93 / 60.7% / 19.6% win / 0.56 pick, and **Ionic Spark Jinx** at 4.10 / 57.9% / 12.5% win / 0.62 pick. MetaTFT numbers already shifted between loads on Nov 29 and again vs the Blitz table — cite them as a second look, not the primary table. // PROVISIONAL
- tft.ninja last-day numbers from the Nov 29 starter (512.6k boards): Ziggs Reroll 3.67 / 65.5%; Jazz Jinx 3.68 / 65.0%; Classical Jhin 3.61 / 65.3% / 8.6% play. A Nov 30 re-fetch of a stable tft.ninja filter was not pinned; do not invent a newer snapshot.
- tactics.tools and Mobalytics did not publish a usable Set 19 comp tier list when checked on Nov 30 (Mobalytics `/tft/set19/comps` 404; Mobalytics Hyperpop trait page is still a pre-PBE draft from Nov 14).
- Jazz / Pentakill Kayle is still mid (Blitz Pentakill Kayle 4.27 / 53.9% / 18.3% pick) and is **not** a day-one default.

## 1. Set data — `src/sets/19/set.ts`

Costs and traits were checked against [tftanalytics Set 19](https://tftanalytics.com/en/set-19) (updated Nov 28, 2026) and cross-checked with Blitz / TFT Flow / tft.ninja pages cited above. The Community Dragon dump in `/workspace/tft/fresh/cd_latest.json` (pulled Nov 29) **does not include Set 19** — do not copy costs or traits from Set 18 or from memory.

**ID collision warning.** `UNIT` is a global map, and `registerSet` overwrites by id. Set 18 already registers `leona` (1-cost Solar / Defender). Set 19 Leona is a 4-cost K/DA / Bodyguard / Manager. Use **`leona19`** with display name `"Leona"`. Set 19 already owns `teemo` (5-cost Hyperpop) and `kobuko`; if `req/teemo-strategy.md` is also implemented, that spec correctly uses `teemo18` / `kobuko18` for the Set 18 versions — do not rename the Set 19 ids. Other current Set 18 ids (`kayle`, `varus`, `aphelios`, `alune`, `amumu`, `xayah`) are **not** on these three boards; if a later spec adds them to Set 19, they will need a `19` suffix too. Set 19 Alistar (Country unlock) is not in this trio; if Set 18 Teemo adds `alistar`, leave Set 19 Alistar out of this pass rather than clash.

**Bug fix on units already in the file:**

| id | Fix |
|---|---|
| `ziggs` | traits must be `["Hyperpop","Arcanist","Swiftstriker"]` (currently only Hyperpop). |
| `kobuko` | traits `["Hyperpop","Frontman"]` — already correct. |
| `lulu` | add `"Choreographer"`. |
| `tristana` | add `"Hitmaker"`. |
| `teemo` | add `"Hype Man"`. |
| `swain` | traits must be `["Rock","Arcanist","Frontman"]` (currently only Frontman). |
| `garen` | traits must be `["Synthwave","Choreographer"]`. **Garen is not Frontman.** The current catalog puts him in `frontman` and on the Frontman trait — that is wrong. Frontman 2 on this board is **Kobuko + Swain**. Garen stays a front-line tank, just not a Frontman stack. |

Keep existing `ranked` for Ziggs and Lulu unless you find a cited BiS list (none is in the sources above). Ziggs's current AD `ranked` list is not a cited AP build; do not invent a replacement. The Kobuko unlock slam is **any one completed item**, not a specific BiS. Tristana / Teemo / Kobuko `ranked` already match the cited lists; keep them.

Add these units (`fallback: true`, `sprite: 0` until a Set 19 sheet lands — same as the current Hyperpop units). Only add units that appear on the three boards or as named early replacements / flexes:

| id | name | cost | traits | ranked (only where cited) |
|---|---|---|---|---|
| `elise` | Elise | 1 | Ionic Spark, Frontman | no cited BiS — `gargoyle, warmog, visage, crown, steadfast, claw` is a tank fallback list, not a published core. Comment it `// PROVISIONAL: no cited BiS, tank leftovers only`. |
| `yunara` | Yunara | 1 | Ionic Spark, Swiftstriker | early Ionic body; no cited carry BiS. Leave `ranked` as leftover AD (`rb, ie, lw, gs, db, red`) and do not craft onto her once Jinx exists. `// PROVISIONAL` |
| `katarina` | Katarina | 1 | Classical, Slayer | early Classical body / item holder for tempo; no cited late BiS. Do not keep her on the final board. |
| `annie` | Annie | 2 | Ionic Spark, Arcanist, Juggernaut | one item is the Tibbers unlock; no cited 3-item core. After Tibbers is unlocked, do not sink carry items here. |
| `nasus` | Nasus | 2 | Classical, Bodyguard | early tank; no cited 3-item core on the pages read. Tank leftovers after Thresh. |
| `lucian` | Lucian | 2 | Jazz, Hitmaker, Encore | no cited BiS on the Classical Jhin pages read (Blitz Encore Heartsteel lists LW / Red / Shojin for a *different* comp — do not copy that here). |
| `renata` | Renata | 2 | Classical, Choreographer | unlock (see section 5); early Classical body, replaced later. |
| `tibbers` | Tibbers | 3 | Ionic Spark, Bodyguard | tank leftovers after Shyvana. Unlock. |
| `ksante` | K'Sante | 3 | Heartsteel, Bodyguard | tank leftovers after Thresh. |
| `galio` | Galio | 3 | Jazz, Frontman | tank leftovers after Thresh. Unlock (level 7). |
| `aurora` | Aurora | 4 | Ionic Spark, Renegade | no cited carry BiS. Do not take Jinx / Gwen items. |
| `shyvana` | Shyvana | 4 | Ionic Spark, Frontman | `gargoyle, visage, warmog, crown, steadfast, claw` (first three cited; Crownguard is TFT Flow flex). |
| `jinx` | Jinx | 4 | Ionic Spark, Hitmaker | `rb, ie, lw, red, gs, db` (first three cited; Red Buff is a TFT Flow small-sample alt, not the default). Unlock. |
| `jhin` | Jhin | 4 | Classical, Encore | `lw, ie, db, flail, gs, rb` (first three cited; Flail is in TFT Flow's Gold Collector / alt builds; Rageblade is "not ideal but playable early for tempo"). |
| `thresh` | Thresh | 4 | Classical, Frontman | `crown, gargoyle, visage, warmog, steadfast, claw` (first three from TFT Flow default + flex). Unlock. |
| `mel` | Mel | 4 | R&B, Arcanist | **data gap on order.** You may put `blue, jg, void, morello, dcap, arch` only as a leftover-AP sink after Jhin is full, and comment `// PROVISIONAL: holder/order not confirmed on Blitz/TFT Flow text`. Do not treat this as a published core. |
| `gwen` | Gwen | 5 | Ionic Spark, Melodic Heart | `eon, hoj, jg, ie, gs, flail` (first three cited). Unlock. |
| `vladimir` | Vladimir | 5 | Classical, Arcanist | leftover AP after Jhin (and Mel if she already has items). Unlock. No cited 3-item core in the fetched text. |
| `missfortune` | Miss Fortune | 5 | 8-Bit, Hitmaker | level-9 Ionic splash with Jinx; no cited BiS in the sources above — do not invent one. |
| `leona19` | Leona | 4 | K/DA, Bodyguard, Manager | level-9 Ionic splash with Tibbers; tank leftovers. |
| `rell` | Rell | 5 | R&B, Beat Master | Classical Jhin flex for R&B 2 with Mel; no cited BiS. |
| `smeech` | Smeech | 7 | Jazz, Slayer | optional level-9 cap. No cited BiS in the fetched text. Unlock. |
| `samira` | Samira | 2 | Classical, Renegade, Trickshot | early Classical replacement (Blitz early boards). Unlock. Do not keep on the final board. |

`lux` is an optional early Ionic Spark body (Ionic Spark, Prodigy, 2-cost). Add her only if you need an early Ionic unit that is already in shops; she is not on the final Comp B board. If added, no cited BiS.

Update `traits: SetTraitDef[]` so every trait that appears on the roster has an `ids` list and a color. Minimum traits to register (breakpoints in comments, from tftanalytics / tft.ninja / Blitz):

- Hyperpop `2/3/4/5`, Hype Man `1`, Frontman `2/4/6`, Choreographer `2/3/4/5`, Arcanist `2/4/6`, Swiftstriker `2/3/4/5`, Hitmaker `2/4`, Synthwave `1`, Rock `3/4/5/7`
- Ionic Spark `3/5/7/10`, Melodic Heart `1`, Juggernaut `2/4/6`, Renegade `2/3/4/5`, Bodyguard `2/4/6`, 8-Bit `1`, Manager `2/3/4`, K/DA `3/5/7/10/13/15/21` (only if `leona19` is in the catalog)
- Classical `2/4/6`, Encore `2/4`, Jazz `2/3/4`, Heartsteel `1/3/5/7`, R&B `1/2`, Beat Master `1`, Slayer `2/4/6`, Trickshot `2/3/4`

Store strip: keep the current BiS-forward order. If Gold Collector already exists in `data/items.yaml`, you may add its id to `store.items` and to Jhin's `ranked`. **Do not invent `gc` or any other new item id.** No emblems are required for these boards; leave `emblems: []` unless the set already gained some elsewhere.

## 2. Update Comp A — `src/sets/19/strats/default.ts`

Keep `id = "default"`. Change `name` to `"Hyperpop Reroll"`. Update the test that expects `"Default"`.

Keep the existing engine (STAR3, BOARD_PRIO, ITEM_PRIO, POS_*, decide checkpoints, Ziggs unlock slam, item routing). Apply these fixes and hooks:

- `FRONTMAN` / `traitIds("Frontman")` must **not** include `garen` after the catalog fix. `TARGET_TRAITS` stays `{ Hyperpop, need: 5 }` and `{ Frontman, need: 2 }`. You may also display Choreographer need 2 and Arcanist need 2; do not change econ lines to chase them.
- `FRONT` / `TANK_IDS` still include Garen (he is a front-line tank). `POS_FRONT` may keep `garen: [0, 4]`.
- Keep current back-row ideals, which the tests already use: `tristana [3,6]`, `teemo [3,5]`, `ziggs [3,4]`, `lulu [3,3]`; Kobuko `[0,3]`, Swain `[0,2]`. Exact published hexes were a **data gap**; these are the repo's standing convention, not a copied comp-page grid.
- Keep `eclipsePlan` / `hasLunarEmblem` method names (they are on the `Strategy` interface). `hasLunarEmblem` stays `false`. Existing commit flag:
  - `true` if Kobuko is owned, or Ziggs is owned at/after 3-2, or Ziggs is owned at/after 4-1
  - `null` before 4-1 without that
  - `false` at/after 4-1 with no Ziggs and no Kobuko
- Add the pivot helper in section 5. Put the `PIVOT to …` line **right after the main action line**, before `pack()` trims, so it survives trimming. It must not change Comp A's action word or roll/level lines except on the existing `ecl === false` branch (that branch may still return `LEVEL` / `PIVOT` as it does today).
- STRATEGY-only additions (never ACTIONS):
  - Before Kobuko: `BUY every Ziggs` and the 2★ + one item unlock line (already present).
  - At 3-2 before 4-1: scout contested Hyperpop (already present) — keep it, and add the structured pivot line from section 5 when it fires.
  - At 4-1 once committed: slam remaining components; hold Teemo comps or strip via Hype removers at 450 Hype (already present).
  - If Hyperpop count is 3–4 at/after 4-1: need Hyperpop 5 / Teemo (already present). The 2.71 vs 5.42 figures may be mentioned only with a provisional comment, not as live ranked fact.
  - Augment when offered: **reroll.exe** (cited: 2★ Ziggs, 2 free rerolls each stage, plus 1 per 250 Hype). Do not invent other Hyperpop augment tiers.
- Unlock / Hype math the coach may mention, all **PROVISIONAL** PBE values from Blitz: Hype after player combat is 3/6/12 at 1★/2★/3★ plus 1 per takedown, multiplied by 1.5/2.5/3 at 3/4/5 Hyperpop; Teemo at 900 Hype; Item Removers at 450 Hype; four 3★ Yordles at 4 Hyperpop ≈ 120 Hype a combat ≈ 8 combats to Teemo. Do not build a Hype counter unless state already tracks it (it does not today). Text reminders only.

## 3. New strategy file — `src/sets/19/strats/ionic.ts`

Class `Set19IonicStrategy`, singleton `set19IonicStrategy`, `id: "ionic"`, `name: "Ionic Spark"`. Mirror `default.ts` method signatures.

```
STAR3: []            // this is not a 3★ reroll; do not invent 3★ roll targets
BOARD_PRIO: ["jinx","gwen","shyvana","tibbers","annie","aurora","elise","missfortune","leona19"]
ITEM_PRIO:  ["shyvana","jinx","gwen","tibbers","leona19","annie"]
FRONT:      ["shyvana","tibbers","elise","leona19","annie"]
TANK_IDS:   same front wall (Annie is a front/die-first unit, not a carry)
CARRY_IDS:  ["jinx","gwen"]
EARLY_CARRY: ["yunara"]  // only if yunara is in the catalog; tempo until Jinx
```

`TARGET_TRAITS`: Ionic Spark need **7** (play 7; breakpoints 3/5/7/10), Hitmaker need **2** (Jinx + Miss Fortune at 9), Bodyguard need **2** (Tibbers + Leona at 9). Early boards will sit at Ionic 3 then 5 — `traitCounts` should show progress, but `decide` does not roll at 5 for a 7th member.

**Positions (convention, not a published grid):**

- Front: Shyvana `[0,3]`, Tibbers `[0,4]`, Elise `[0,2]`, Leona `[0,1]`.
- Annie on **row 1**, same column as Tibbers (ideally `[1,4]`), so she is "just in front of Tibbers" and dies first. If row 1 is awkward on a short board, keep her on row 0 adjacent to Tibbers and still not in a back corner. Never put Annie in the back-row carry corner.
- Back: Jinx `[3,6]`, Gwen `[3,5]` (horizontal snip — back row, not front; exact snip column is a **data gap**). Aurora packs on row 3. Miss Fortune on row 3 once added.
- Carries never on row 0. Shyvana / Tibbers / Elise / Leona never leave row 0.

**`eclipsePlan` for this line:** `true` once Ionic Spark is on (2+ Ionic members fielded, or Shyvana / Annie 2★ owned, or 3 tank items already on an Ionic Spark or Hitmaker unit). `null` before 4-1 otherwise. `false` at/after 4-1 with no Ionic Spark members and no slammed tank items on an Ionic unit.

**`decide` checkpoints (Blitz article), plus the usual bleed / all-in / interestDisabled helpers from `default.ts`:**

1. Stage 1–2: play Ionic Spark as soon as possible (Elise, Annie, Yunara or Lux). STRATEGY: 2★ Annie + one item unlocks Tibbers; slam toward three tank items on Shyvana (or any Ionic Spark / Hitmaker) so Jinx can appear the round you hit 7. Level 4 at 2-1.
2. Level 5 at 2-5, level 6 at 3-2, level 7 at 3-6, level 8 at 4-2. Before those stages, `interestSave` / `HOLD` unless bleed or all-in.
3. At 7+: STRATEGY: Jinx quest is "level 7 and 3 items on an Ionic Spark or Hitmaker champion." If three tank items are already on Shyvana, say so. Gwen unlocks after fans cheer 250 times while the trait stays active — text only; no cheer counter in state. // PROVISIONAL: 250 cheers, gift tables 3/5/7.
4. Level 8: if the board is unstable (no 2★ tank or carry) or bleed, roll down toward 10g (TFT Flow: try not to roll below 10g unless weak / low HP). If stable, `BUY XP` toward 9. If gold covers 9, level. Never write "Do not level to 9."
5. Level 9+: PLAY Miss Fortune and Leona. With all-in and gold > 0, `ROLL. Spend all gold`. Otherwise `Play the board`.
6. Do not slow roll at level 5 for 3★ Annie. That is Hyperpop's pattern, not this one.

**Items:** Shyvana's 3 tank items first, then Jinx's Rageblade / IE / LW, then Gwen's Edge of Night / HoJ / JG. Before Jinx is owned, Jinx components may be held or parked on a temporary AD holder (`yunara` only if she is on the suggested board); move them to Jinx when she arrives. Never put Rageblade / IE / LW / JG / HoJ / EoN on Shyvana, Tibbers, Elise, or Leona. Never put Gargoyle / Warmog / Visage on Jinx or Gwen.

**Augment (STRATEGY only):** **Light up the Sky** (cited: 3 Ionic Spark champions; its damage grows with every member you field). TFT Flow also names Ionic Spark Emblem, Rolling For Days, Slice of Life, Epic Rolldown, and Knowledge Download II as +1 tier conditions — list them only as "named conditions," not as a required pick order.

**Jazz splash note (STRATEGY only, at/after 3-2):** if the board already has Lucian / Mel / other Jazz units and 7 Ionic is far away, prefer the Jazz Jinx splash over forcing a weak vertical 7. Do not auto-swap the unit list to a Jazz board in this pass (no cited hexes or a full Jazz item split in this spec).

## 4. New strategy file — `src/sets/19/strats/jhin.ts`

Class `Set19JhinStrategy`, singleton `set19JhinStrategy`, `id: "jhin"`, `name: "Classical Jhin"`.

```
STAR3: []
BOARD_PRIO: ["jhin","thresh","mel","vladimir","nasus","ksante","galio","lucian","smeech"]
ITEM_PRIO:  ["jhin","thresh","mel","vladimir","nasus","ksante","galio"]
FRONT:      ["thresh","nasus","ksante","galio"]
TANK_IDS:   same
CARRY_IDS:  ["jhin"]
```

Vladimir is a backline caster, not a tank — do not put him on `FRONT`. Rell / Miss Fortune are flex replacements for Smeech (see Blitz variations); include them in a `FLEX` list for board selection at 9 if Smeech is missing, not as STAR3.

`TARGET_TRAITS`: Classical need **4** (breakpoints 2/4/6; early boards may sit at 2), Encore need **2** (Jhin + Lucian), Bodyguard need **2** (Nasus + K'Sante), Frontman need **2** (Galio + Thresh).

**Positions (convention, not a published grid):**

- Front: Thresh `[0,3]`, Nasus `[0,2]`, K'Sante `[0,4]`, Galio `[0,1]`.
- Back: Jhin `[3,6]`, Mel `[3,5]`, Lucian `[3,4]`, Vladimir `[3,3]`, Smeech packs on the back or as a secondary fighter — **data gap** on his hex; if he is a Slayer, do not put him in the Jhin corner; if you have no cited hex, pack him off the carry cell, not on row 0 unless you later find a tank placement.
- **Vladimir unlock override:** when `st.level >= 8` and Vladimir is not yet owned, `suggestPositions` may use a one-combat layout: **exactly one unit on rows 0–1** (the solo tank, Thresh if owned else Nasus), everyone else on rows 2–3. `placementNotes` should explain this is for Vladimir's level-8 "only 1 champion in the two front rows" quest, and to restore the full front wall after that combat. If Vladimir is already owned, never use this layout.

**`eclipsePlan`:** `true` if Classical is active (2+ Classical owned: Katarina, Nasus, Renata, Samira, Jhin, Thresh, Mel is R&B — Mel does **not** count), or Jhin is owned, or Thresh is owned. `null` before 4-1 otherwise. `false` at/after 4-1 with no Classical members and no Jhin.

**`decide` checkpoints (Blitz Fast 9 + TFT Flow roll-down notes):**

1. Stage 1–2: play **2 Classical as soon as possible** (Katarina is the 1-cost in the shop; Nasus is also in the shop). STRATEGY: have Classical active by **2-5** for a realistic shot at Thresh by 4-2 (275 seconds Captivated). // PROVISIONAL: 275s. Level 4 at 2-1 if you have upgrades and a good item (TFT Flow); otherwise the Blitz checkpoint is still 2-1 — use 2-1 as the coach's default, and do not invent a third timing.
2. Level 5 at 2-5, level 6 at 3-2, level 7 at 3-7 (if gold would drop under 20, `HOLD` / stabilize unless bleed or all-in), level 8 at 4-2 (stabilize, stay 20g+). TFT Flow: do not roll below 10g on the 8 rolldown unless weak; if stable with a 2★ itemized 4-cost, save for 9; if low HP without those upgrades, roll.
3. Unlock reminders (STRATEGY only): Renata — items on a Classical or Choreographer champion (exact count **data gap**; in-game text wins). Galio — level 7, a Bodyguard / Juggernaut / Frontman trait-count quest (exact number **data gap**). Vladimir — level 8, one unit in the front two rows. Smeech — level 9, a non-unique trait-count quest. tft.ninja (Nov 23 files) said 8; TFT Flow (Nov 28–30) says a PBE patch raised it to 9 and the tip is "play any Hitmaker for 1 turn at 9, then replace that unit with Smeech" (an earlier Flow tip said Heartsteel). **Trust the in-game text.** The coach may say: at 9, field a Hitmaker (Lucian or Miss Fortune) for one combat if Smeech is still locked, then swap to Smeech.
4. Level 9: roll to 2★ Jhin / Thresh / Vladimir when gold allows. Never write "Do not level to 9."
5. Rageblade STRATEGY note: not ideal on Jhin, but playable early for tempo (TFT Flow). Prefer LW / IE / DB as the completed core.

**Items:** Jhin first (LW, IE, DB). Thresh second (Crownguard, Gargoyle, Visage). Then leftover AP toward Mel, leftover tank toward Nasus / K'Sante / Galio. Do not invent Mel's order in craft notes (`BUILD Mel BiS` only if you have a cited list — you do not). Skip emblem crafts other than Tactician slots, same as Hyperpop.

**Augments (STRATEGY only, named on pages, not a ranked pick list):** Blitz Classical Jhin trait/augment section named Immortalized in Theater, Good FOURtune, and Classical Circlet. TFT Flow change log added Knowledge Download and Knowledge Download II as +1 tier conditions. Do not invent a "always take X" rule.

## 5. Pivot and contested

### Contested checkbox

`tests/game.test.ts` currently asserts `"contested" in fresh === false`, and `req/site-requirements.md` says contested tracking was removed. These three lines need it.

If `req/teemo-strategy.md` has already restored `CoachState.contested`, **reuse that work**. If not, restore it the same way that spec does (its section 4): `contested: Record<string, boolean>`, `defaultState() → {}`, sanitize to active-set ids, persist, RESET clears, UNDO covers toggles, a small Contested checkbox on each unit tile, update `tests/game.test.ts` to `deepEqual(fresh.contested, {})`, and update `site-requirements.md`. Do not implement two competing contested systems.

### When each line should suggest a pivot

Helpers live on each strategy. The coach never auto-switches.

**Shared timing:** evaluate at/after 3-2. After 4-1, only pivot if the current line's `eclipsePlan` is `false` **or** the player already holds a 2★ starter for the destination line (Ziggs 2 / Kobuko for Hyperpop; Annie 2 or itemized Shyvana for Ionic; 2★ Nasus or Thresh / Jhin owned for Jhin). Too-late contest with no destination opener → no pivot line.

**Do not pivot into a line that is also contested.** Hyperpop is contested if `contested.tristana` or `contested.teemo` or `contested.ziggs` or `contested.kobuko` (2+ of those four also counts even if the carry isn't marked). Ionic is contested if `contested.jinx` or `contested.gwen` or `contested.shyvana`. Jhin is contested if `contested.jhin` or `contested.thresh`.

**From Hyperpop (`default.ts`):**

- Before 4-1, if 2+ of `{ziggs, kobuko, lulu, tristana, teemo}` are contested, **or** the existing `ecl === false` dead-opener path fires:
  - If vest/cloak/belt tank items are already slammed (or Shyvana / Annie 2★ is owned) and Ionic is not contested → `PIVOT to Ionic Spark: Hyperpop is contested or the opener is dead (switch STRATEGY to Ionic Spark)`.
  - Else if AD components / completed LW, IE, or DB are in play, or 2+ Classical units are owned, and Jhin is not contested → `PIVOT to Classical Jhin: Hyperpop is contested or the opener is dead (switch STRATEGY to Classical Jhin)`.
  - If both destinations fit, prefer the one whose items were already slammed. If still both, show Ionic first when tank items lead, Jhin first when AD items lead. If neither destination is playable, keep the current `ecl === false` "prefer Ionic Spark … or Classical Jhin" wording and do not name a single switch.
- Keep the 3-2 scout line even when the pivot helper returns null.

**From Ionic:** before 4-1, if Ionic is contested and Hyperpop is not, and Ziggs 2★ or Kobuko is owned → `PIVOT to Hyperpop Reroll: …`. If Ionic is contested and Classical is open (2 Classical or Jhin items) and Hyperpop is not available → `PIVOT to Classical Jhin: …`.

**From Jhin:** before 4-1, if Jhin is contested (this line's pick rate is the reason — 40.4% PBE, provisional) and Ionic or Hyperpop is open and not contested, pivot to the one whose items/opener you already have, same wording style.

## 6. Wiring

- `src/index.html`: add `<script src="sets/19/strats/ionic.js"></script>` and `<script src="sets/19/strats/jhin.js"></script>` **after** `sets/19/strats/default.js` (so `default` remains `strategies[0]`).
- `tests/harness.ts`: same script order.
- Add both to `scripts/validate-scripts.js` and `scripts/copy-static.js` if those files list scripts.
- `README.md` "Shipping now" table: change the Set 19 row from `Default | Hyperpop reroll` to three rows, or one row that lists **Hyperpop Reroll (default)**, **Ionic Spark**, **Classical Jhin**.

## 7. Tests

### `tests/sets/19/strats/default.test.ts` (update, keep existing cases green)

- Display name is `"Hyperpop Reroll"`, id is still `"default"`.
- `strategiesForSet("set19")` ids deep-equal `["default","ionic","jhin"]`.
- `resolveSetAndStrategy("set19","")` and empty resolve still return `default`.
- `activeUnits()` grows to the new roster (do not keep the old 7-id deep-equal). Still includes ziggs / tristana / kobuko / teemo / swain / garen / lulu, plus the new Comp B/C ids. `UNIT.garen.traits` does not include `"Frontman"`. `UNIT.leona` (Set 18) stays the 1-cost Solar unit; `UNIT.leona19` is the 4-cost Set 19 Leona.
- **No unit id appears in more than one set's roster.**
- Existing econ, unlock-slam, position, itemDest, itemNotes, suggestedActions, and bleed tests stay valid.
- Add: `contested.tristana = true` and `contested.teemo = true` at 3-2, with vest/cloak already slammed or Annie 2★, and Ionic not contested → a reason matches `/^PIVOT to Ionic Spark/`, and the action word is unchanged if `ecl !== false`.
- Add: `ecl === false` at 4-1 with no destination opener → existing pivot/LEVEL path still runs; no "switch STRATEGY to Ionic" line that claims a missing opener.

### `tests/sets/19/strats/ionic.test.ts` (new, same fixture style as `default.test.ts`)

1. Registration: applying `ionic` → `activeStrategy().name === "Ionic Spark"`.
2. Set data: `UNIT.jinx` is cost 4, traits include Ionic Spark and Hitmaker; `UNIT.gwen` is cost 5; `UNIT.tibbers` is cost 3; `UNIT.leona19` is cost 4.
3. Level 3 at 2-1 with gold → `LEVEL` toward 4. Level 4 at 2-4 (before 2-5) HOLDs; at 2-5 LEVELs toward 5. Level 6 at 3-2, 7 at 3-6, 8 at 4-2, then BUY XP toward 9 when gold covers it. No reason matches `/Do not level to 9/`.
4. Level 5 with 56 gold does **not** slow roll for Annie 3 (`doesNotMatch /STAY at level 5/`).
5. Positions: Shyvana row 0, Jinx row 3 col ≥ 4, Annie not in the Jinx corner and in front of / adjacent to Tibbers when both are placed. `placementNotes` flags Jinx on row 0 and Shyvana on row 3.
6. Items: with vest/cloak/belt, the first tank crafts go to Shyvana. With sword/bow/gloves and Jinx + Shyvana owned, Rageblade / IE / LW go to Jinx, not Shyvana. After Jinx exists, `itemDest` for `rb` is `jinx`.
7. STRATEGY mentions the Jinx 3-item / level-7 unlock when Shyvana holds 3 items at level 7.
8. Pivot: `contested.jinx = true` at 3-2 with Ziggs 2★ and Hyperpop not contested → `/^PIVOT to Hyperpop Reroll/`.

### `tests/sets/19/strats/jhin.test.ts` (new)

1. Registration: `name === "Classical Jhin"`.
2. `UNIT.jhin` cost 4 Classical + Encore; `UNIT.nasus` cost 2, **not** treated as an unlock in STRATEGY text; `UNIT.thresh` cost 4; `UNIT.smeech` cost 7; `UNIT.vladimir` cost 5.
3. Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-7, 8 at 4-2, then toward 9. At 8 with plenty of gold and a 2★ itemized Jhin, prefer leveling / saving for 9 over rolling to 0. At 8 with low HP and no 2★ 4-cost, ROLL is allowed.
4. Positions: Jhin `[3,6]` (or back corner), Thresh row 0. Vladimir-not-owned at level 8 → only one unit on rows 0–1. After Vladimir is owned, two or more frontliners may return to row 0.
5. Items: LW / IE / DB craft onto Jhin, not Thresh. Crownguard / Gargoyle onto Thresh when Jhin does not take tank items.
6. STRATEGY by 2-5 mentions Classical / Thresh if Classical is not yet active.
7. Pivot: `contested.jhin = true` at 3-2 with a Hyperpop or Ionic opener and that line not contested → the matching `PIVOT to …` line.

### `tests/game.test.ts`

If contested is restored in this change: `defaultState().contested` deep-equals `{}`. Unknown / off-set ids are dropped by `isolateRoster`.

Run `npm test` and `npm run lint`. Both must be green.

## 8. Docs

Update `req/site-requirements.md`:

- Section 1: contested is back if this change restores it; Set 19 has three strategies.
- Section 2: add a Set 19 subsection (Hyperpop default, Ionic Spark, Classical Jhin) with rosters, traits, `BOARD_PRIO` / `ITEM_PRIO`, positions, leveling, and unlock reminders. Keep the Set 18 Eclipse section.
- Tests table: add `ionic.test.ts` and `jhin.test.ts`, and note the default-test updates.

## 9. Existing code to work with (do not fight it)

These are already true in the copy of the repo this spec was written against (`tfc_src3` / the workspace app):

- `src/sets/19/strats/default.ts` already implements Comp A and even comments "Comp A from req/set19-strategy.md," but this file did not exist yet. Treat **this spec** as the source of truth. Update the file; do not replace the whole engine unless a rule here contradicts it.
- Pivot from Hyperpop is currently **STRATEGY text only** — no Ionic / Jhin board engines, no contested checkboxes. This spec adds those engines and hooks.
- `eclipsePlan` / `hasLunarEmblem` are leftover Set 18 names on the shared `Strategy` interface. Keep them. Do not rename the interface in this pass.
- `tests/sets/19/strats/default.test.ts` expects display name `"Default"`, a 7-unit `activeUnits()` list, and a text-only pivot path. Update those assertions as this spec describes; leave the rest green.
- Garen is incorrectly catalogued as Frontman. Fix it.
- Secondary traits are missing on Ziggs, Lulu, Tristana, Teemo, and Swain. Fix them.
- Set 19 `teemo` / `kobuko` ids are already claimed. Do not change them.
- Item definitions live in `data/items.yaml` (compiled to `out/data/items.js`). This extract may not include that yaml; use ids already referenced in `src/sets/19/set.ts` (`ie`, `lw`, `shojin`, `rb`, `morello`, `void`, `gargoyle`, `warmog`, `visage`, `eon`, `hoj`, `jg`, `crown`, `db`, `flail`, and the rest of the current store list).

## Acceptance checks

- [ ] SET 19 shows three strategies: **Hyperpop Reroll** (default), **Ionic Spark**, **Classical Jhin**. Switching keeps board and gear for shared units (e.g. Lucian, Miss Fortune, Swain if he appears on a flex board).
- [ ] On Hyperpop, UPDATE still places Tristana at the back corner, Kobuko on row 0, and slams the first item onto 2★ Ziggs before Kobuko exists.
- [ ] Garen does not contribute Frontman. Kobuko + Swain does.
- [ ] Set 18 Leona is still the 1-cost Eclipse tank. Set 19 Leona is `leona19`.
- [ ] Checking **Contested** on Tristana and Teemo during Hyperpop at 3-2, with tank items already slammed, shows `PIVOT to Ionic Spark…` under STRATEGY and does not change the roll/level action by itself.
- [ ] Ionic Spark at 2-1 says level 4; at 3-2 says level 6; at 4-2 says level 8; then it pushes 9. It does not stay at 5 and slow roll.
- [ ] Ionic Spark slams tank items onto Shyvana first, then Rageblade / IE / LW onto Jinx, then Gwen. Annie sits in front of Tibbers.
- [ ] Classical Jhin has Classical on by 2-5 in STRATEGY, levels on the Fast 9 checkpoints, puts Jhin in the back corner and Thresh on row 0, and uses the one-combat solo-front layout only while Vladimir is still locked at level 8.
- [ ] `npm test` and `npm run lint` pass.

## Sources (read Nov 30, 2026, America/Chicago)

- [Blitz Set 19 comps list](https://blitz.gg/tft/set19/comps) — 126,158 comps, patch 19.1, primary placement table.
- [Blitz Set 19 comps article](https://blitz.gg/tft/articles/tft-set-19-comps) and [Hyperpop guide](https://blitz.gg/tft/articles/tft-set-19-hyperpop-guide) — both updated Nov 28; boards, items, leveling, unlocks, 2.71 / 5.42 Hyperpop split.
- [Blitz Classical Jhin](https://blitz.gg/tft/set19/comps/c_p6bshq37) — 13,868 games, Fast 9 checkpoints, early boards, core item *names* (holder split incomplete in the fetched text).
- [TFT Flow Classical Jhin](https://tftflow.com/composition/set19/classical-jhin), [Jhin items](https://tftflow.com/champions/set19/jhin), [Thresh items](https://tftflow.com/champions/set19/thresh), [Ionic Spark](https://tftflow.com/composition/set19/ionic-spark), [change log](https://tftflow.com/change-log/set19) (Classical Jhin B → A on Nov 30; Smeech 8 vs 9).
- [tftanalytics Set 19](https://tftanalytics.com/en/set-19) — costs, secondary traits, 32-name unlock list, trait breakpoints (updated Nov 28).
- [MetaTFT PBE comps](https://www.metatft.com/pbe-comps) — secondary look only; numbers moved between loads.
- Starter draft: `set19-strategy.md` in the workspace set19 folder (written Nov 29). This spec supersedes it where they disagree (Nasus is not an unlock; Garen is not Frontman; Blitz numbers refreshed Nov 30).

**Still a data gap (do not fill from memory):** exact published hex grids; Mel / Galio / Nasus / K'Sante / Vladimir / Smeech BiS order; Renata and Galio exact unlock counts; Gold Collector's item id if it is not already in `data/items.yaml`; live ranked stats (set is on PBE until Dec 2). Rebuild the provisional numbers from live MetaTFT / Blitz ranked comps around December 9, 2026, or after 19.2 (Dec 15) if launch week is messy.
