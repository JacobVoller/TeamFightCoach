# STRATEGY panel: GUIDANCE bullet, structured PLAY, Unlock bullets (shared, every set and strategy)

Scope: the **shared STRATEGY panel and the shared strategy contract**, then **migrate every registered strategy** (Set 19: hyperpop-reroll, jhin, ionic; Set 18: eclipse, teemo). Do not build this for Hyperpop only.

Standing rules (do not break any):
- Never add a "Contested" checkbox, field or flag anywhere.
- `hyperpop-reroll` stays `strategies[0]` and the default.
- No "round won" button. The existing Increment button is the manual advance.
- A MOVE requires Reforger >= 1. GUIDANCE never emits a MOVE or any clickable action. It only lists icons.
- Do not change ORDER callout lines, ACTIONS lines, HOLD lines, `STRATEGY: ...` lines, board positions, the Suggested Items rail, or the augments rail. (Exceptions are listed in section 6.)

Read first:
- `src/ui/view.ts`: `actionSection` (about line 366), `renderActionItems` and `sectionCallout` (about 1780-1870), `preferredComponentsIcons`, `needPairIcons`, `actionRichLine`, `richLine` / `markPlayList` (the green/red unit-ownership tint).
- `src/logic/sets.ts` `SetRegistry.suggestedActions` (about line 575-615; prepends the Preferred line).
- `src/logic/craft.ts` `needPairLine`, `preferredComponentIds`, `sharedPreferredComponentIds`, `preferredComponentsLine` (about lines 52-180).
- `src/ui/action-reason.ts` (classifies lines into reason codes: `isPreferredComponentsTip` ~197, `need.pair` ~386, `preferred.components` ~670), `src/ui/formatter.ts`, `src/domain/strategy-facade.ts` `classify` (~106).
- `src/types/strategy-def.d.ts`, `strategy.d.ts`, `suggest-builds-result.d.ts`, `suggested-action.d.ts`, `src/logic/strategy-base.ts`, `src/domain/player-recommendations.d.ts`, `recommended-action.d.ts`.
- Producers: Hyperpop `policies/component-picks.ts` (`rank`, `preferredComponentIds`), `policies/components.ts` (~630-660 builds the Need `pickLine`), `policies/items.ts`, `policies/leveling.ts` (PLAY at ~487, STRATEGY lines ~340-350, ORDER ~100-160); `jhin.ts` `preferredComponentIds` (~954), `BIS` / `coreOf`, `strategyLines` (~728), `orderLines` (~687); `ionic.ts` (~760-880, 943, ~1261); `eclipse.ts` (~325, ~1912, ~2360); `teemo.ts` (~917, ~1059, ~1078, ~1518).
- `tests/ui/view.test.ts`, `tests/sets/19/strats/jhin.test.ts` (the "Preferred components are live" block, ~827), `tests/sets/19/strats/hyperpop-actions.test.ts` (the `OTHER_ACTIONS_SNAPSHOT` block, ~230), `tests/golden/*`, `tests/domain/no-action-strings.test.ts`, `layer-guard.test.ts`, `strategy-encapsulation.test.ts`.
- Style reference: `req/prompts/jhin-dynamic-positioning.md`.

Code constraints you must respect: TypeScript target ES5, lib ES2015, `module: None` (classic scripts, no imports). Use `indexOf`, not `includes`; no `Object.entries/values`. A new source file must be added to `src/index.html` (script order) **and** to the `rels` list in `tests/coach-page.ts`, in the same relative position. `src/domain/` must not contain display strings (see `no-action-strings.test.ts`) or DOM references, and shared layers must not special-case `hyperpop-reroll` (see `strategy-encapsulation.test.ts`). Strategy-specific data goes in the strategy files, shared logic in a shared file.

## 1. What is wrong today (STRATEGY panel for Set 19 Hyperpop)

Current panel text, in order:
1. Preferred components — [4 component icons]
2. HOLD — Thief's Gloves on bench
3. PLAY — Swain and Garen — Frontman 2 is Kobuko + Swain (not Garen), Choreographer 2 is Lulu + Garen (Synthwave). Unlock Teemo with 900 Hype for Hyperpop 5
4. Need — Complete: [icon]+[icon]; Pick: [icon] → [icon] → [icon]
5. STRATEGY: — Lock Hyperpop by 4-1 — craft remaining components; hold Teemo comps or strip via Hype removers later

Problems: (a) "Preferred components" and "Need" are two bullets saying the same kind of thing. (b) PLAY is one long prose string with an unlock hint glued on. (c) There is no list of completed items to take from a carousel or an augment.

## 2. Target panel

Same state, after this change:

```
1. GUIDANCE —
     - Components — [up to 5 component icons, most valuable first]
     - Items — [exactly 10 completed-item icons, best first]
2. HOLD — Thief's Gloves on bench
3. PLAY —
     1. Swain: Frontman 2 is Kobuko + Swain
     2. Garen: Choreographer 2 is Lulu + Garen (Synthwave)
4. Unlock Teemo with 900 Hype for Hyperpop 5
5. STRATEGY: Lock Hyperpop by 4-1 — craft remaining components; hold Teemo comps or strip via Hype removers later
```

Rules:
- The top-level bullets stay in one `<ol class="action-list">` so numbering is automatically sequential. When a bullet is absent the rest renumber (Teemo owned: 1 GUIDANCE, 2 HOLD, 3 PLAY, 4 STRATEGY).
- GUIDANCE sub-bullets are bullets (disc). PLAY sub-items are numbered (1., 2., ...). Check `src/styles.css` (~1138-1142 `.action-list .action-list` currently forces disc for every nested list) and add a modifier class for the nested numbered PLAY list so it shows "1." and "2.". Keep the existing ORDER sub-bullet look unchanged.
- GUIDANCE sub-bullets are **icons only** after their short label (tooltip / aria-label keep the full names, as `entityIconOnly` already does). No item or component names as visible text.
- Order of top-level bullets: GUIDANCE first (always present), then every other line in the order the strategy produced it, except that the UNLOCK bullets are placed directly after PLAY (if there is no PLAY, directly after HOLD, else directly after GUIDANCE), and `STRATEGY: ...` lines keep their place after them. HOLD and `STRATEGY: ...` lines are unchanged.

## 3. Shared contract (new types + one shared module)

Add a new shared file `src/logic/guidance.ts` (class + `var guidance = new ...` in the same style as `craft.ts` / `gear.ts`), loaded after `craft.ts` and before `sets.ts`. Add these declarations in `src/types/`:

- `GuidanceNeed { unitId: string; itemId: string; tier: 0 | 1 }`: one missing item for one holder. tier 0 = core BiS, tier 1 = fallback. Strategy-supplied lists are in the strategy's own holder priority order and are already filtered to exclude items the holder wears.
- `GuidanceResult { components: string[]; items: string[]; componentsCovered: boolean }`.
- `PlayEntry { unit: string; reason: string }`: `unit` is a unit id (never a display name), `reason` is a short phrase without the unit name.
- `UnlockHint { unit: string; how: string }`: `unit` is a unit id, `how` is the rest of the sentence, rendered as "Unlock <UNIT[unit].name> <how>".

Optional strategy hooks (add to `StrategyDef`, `Strategy`, `StrategyBase.toDefinition`; the strategy files that need them implement them, everything else uses the defaults):
- `guidanceNeeds?(st: CoachState): GuidanceNeed[]` default: derived from `itemPrio || rankOrder` and `UNIT[uid].ranked` using `remainingBisNeed(st, uid)` (tier 0 = the top-3 ranked items, tier 1 = the rest of `ranked`), same holders and owned-first order that `sharedPreferredComponentIds` uses today.
- `preferredComponentIds?(st, limit)` already exists; keep it as the source of the **base** component order.
- `DecideResult` gets two optional fields: `play?: PlayEntry[]` and `unlocks?: UnlockHint[]`. Strategies fill these instead of pushing prose `PLAY ...` / `Unlock ...` strings into `reasons`.

Do the work in one place: after the strategy's own `suggestedActions` run (including the capacity guard and craft-removal annotate), `SetRegistry.suggestedActions` in `sets.ts` calls one finalizer, `guidance.finalize(st, strat, focus, actions)`, which:
1. Removes any legacy `Preferred components...` line and any `Need ...` line (they no longer exist; this is a safety net for stray producers).
2. Computes GUIDANCE (section 4) and prepends it. It is recomputed from the live `CoachState` on every call. No caching, no memoizing by strategy id.
3. Turns `focus.play` into one PLAY line (merge all entries; dedupe by unit id, first reason wins; keep order).
4. Turns `focus.unlocks` into one line per hint, **dropping every hint whose unit is owned** (`(st.stars[unit] || 0) > 0`, the same ownership test strategies use; that covers board and bench).
5. Places the lines in the order from section 2.

Text encoding: lines are still `SuggestedAction.text` strings (everything downstream: `actionSection`, `strategy-facade.classify`, `action-reason.ts`, `formatter.ts`, golden capture, `tests/*` all work on text). Follow the ORDER precedent for sub-bullets (head line, then `\n- ` sub-lines). Suggested encoding, change it only if you must:
- `GUIDANCE\n- Components: sword → gloves → bow\n- Items: ie → lw → db → ...` (ids joined by " → ", exactly as the old Preferred line did)
- `PLAY\n- <unitId>: <reason>\n- <unitId>: <reason>`
- `Unlock <Unit name> <how>` (one line per hint)
Build the text in **one** shared encoder next to a decoder (view and action-reason use the decoder; do not regex-parse prose in two places). Add a round-trip test (encode then decode returns the same structure). Update `actionSection` and `strategy-facade.classify` so these three line kinds land in the STRATEGY callout (and keep the existing `Do not buy XP / SAVE / STAY / KEEP / HOLD / PIVOT / BUILD / STRATEGY:` rules). Add reason codes in `action-reason.ts` for the new lines so they round-trip through `PlayerRecommendations` and golden capture. Update `no-action-strings.test.ts` FORBIDDEN_PREFIXES: replace `"Preferred components:"` with `"GUIDANCE"` and `"PLAY"` (domain must not hold these literals either).

View changes (`view.ts`): in `renderActionItems` render `GUIDANCE` (disc sub-list of two label+icon rows) and `PLAY` (numbered sub-list; unit name shown as the display name with the existing green/red ownership tint from `markPlayList` / `orderSlamUnitOwnership`-style logic, display only) from the decoded structure. `needPairIcons`, `preferredComponentsIcons` and the `NEED` branch of `actionRichLine` can be deleted (update their tests).

## 4. GUIDANCE computation (deterministic)

Inputs: the whole `CoachState`: `stars` (owned units), `placed` (board), `gear` (worn items and worn components per unit), `comps` (bench components), `loot` (bench strip: loose components and completed items), `level`, `stage`, `gold`, `reforger`, plus the strategy hooks. Strategy hooks decide which holders are live at this level / stage / ownership (for example Jhin always counts Jhin and Thresh's Gargoyle; Hyperpop counts Ziggs always and the others only once owned). Gold does not change the ranking by default (it only matters to a strategy hook that chooses to use it).

### 4a. Components sub-bullet (max 5 icons, most valuable first)
1. **Complete first.** Take the held leftover halves (a held component, on the bench or loose on a unit, that has no partner yet; this is what the old "Need — Complete: ..." showed) and, for each tier-0 need (then tier-1) of a holder with a free slot, whose recipe uses a held half, add the *other half* (the partner). Order these by holder priority, then tier, then slot order. These are the old "Pick:" picks and go first. Reuse the logic that builds `pickLine` today in `components.ts` (Hyperpop), `ionic.ts`, `eclipse.ts`, `teemo.ts`: extend `SuggestBuildsResult` with `need?: { held: string[]; picks: string[] }` filled next to `pickLine` (keep `pickLine` populated so the existing builds tests still pass), and read it in the finalizer.
2. Then the strategy's `preferredComponentIds(st, 8)` order (Hyperpop: its live component-picks policy, which already weights "completes an item" x3; Jhin: its live `preferredComponentIds`; everyone else: `sharedPreferredComponentIds`).
3. De-duplicate (first occurrence wins), take the first 5. If nothing is useful, show the existing text "Any component — builds are covered" in place of icons (the Items sub-bullet still shows 10).

### 4b. Items sub-bullet (exactly 10 icons, best first, for carousel or augment picks)
Candidate pool = completed items only: `ITEMS` with role CARRY or TANK, excluding emblems, artifacts, SPECIAL (Tactician), and `tg` (Thief's Gloves is role TANK in `items.yaml` so it must be excluded by id). That is 35 ids today, so 10 is always reachable.

Build the list top to bottom, de-duplicating by id (first occurrence wins), and stop at 10:
- **Tier 0, core BiS needs**: `guidanceNeeds(st)` tier-0 entries. Holders are in the strategy's holder priority order (Hyperpop: Ziggs > Kobuko > Teemo > Seraphine > Tristana; Jhin: `ITEM_PRIO`). Owned holders (and the strategy's always-live holders) before any not-owned target. Inside a holder, slot order of its BiS list.
  - Exclude an item the holder already wears (and every copy already worn: Kobuko with one Gargoyle still needs the second copy, so Gargoyle stays until both copies are worn; it appears once in the icon list).
  - Exclude every holder that already has 3 things on it (worn items, emblems, artifacts or components; reuse `freeSlots(st, uid)` / `holdsTg`). A full holder contributes nothing in any tier.
  - A completed item sitting on the bench (`st.loot` kind item) covers one matching need (same rule Jhin's `counts()` uses) and is skipped once per copy.
  - **Recipe feed (Complete):** an item whose **both** recipe halves are already in hand (bench comps, loose comps worn on units, loot comps) can be crafted without a carousel pick. Move such items to the **end of tier 0** (they stay in the list, below every tier-0 item that is not craftable now). An item with only one half in hand gets no change here (its missing half is already pushed to the top of the Components sub-bullet).
- **Tier 1, fallbacks**: `guidanceNeeds(st)` tier-1 entries for holders that still have a free slot, same holder order, same exclusions. Jhin: `BIS[uid].fallback` entries are used only once the unit's core list is covered or capped by slots (the same rule the current Jhin code has). Hyperpop: `holderBuild(uid).fallbacks` and the BiS tail (Kobuko bramble, claw), only after that holder's primaries are worn and a slot remains.
- **Tier 2, generically strong**: every candidate item scored by how often it appears in `UNIT[x].ranked` for the units of the active strategy's `rankOrder` (weight = 6 - index in that unit's `ranked` list, ignore index >= 6; units you own count double). Sort by score descending, then by catalog order in `ITEMS`. Skip items already worn by an owned unit whose BiS list says that copy is covered.
- **Tier 3, final padding**: remaining candidate items in `ITEMS` catalog order until there are 10.

Result invariants (assert them in tests): length is exactly 10; no duplicates; all ids are in the candidate pool; always 10 even on an empty board, a full board, or an unknown strategy.

### 4c. Strategy migration (do all of these)
- **Hyperpop**: implement `guidanceNeeds` from the existing policies: holders = `hyperpopComponentPicksPolicy.countedHolders(st)` order; primary = `holderBuild(uid).primary` minus worn copies (use `hyperpopItemsPolicy.holderBisList / nextMissingBis / holdsItemAtCap`), fallbacks = `holderBuild(uid).fallbacks`. Components base order = `hyperpopComponentPicksPolicy.preferredComponentIds`. Keep `set19HyperpopRerollStrategy` out of shared files.
- **Jhin**: `guidanceNeeds` from `BIS[uid].core / fallback`, `wearsItem`, `holderGate`, the temp-holder earmark rule (items worn by Samira / Katarina / Nasus for Jhin / Thresh count as covered, like `counts()` in `preferredComponentIds`), and `itemTotal(st, uid) < ITEM_CAP` for open slots. Components base order = existing `preferredComponentIds`.
- **Ionic, Eclipse, Teemo (Set 18)**: use the defaults unless a strategy already has a more specific holder/BiS source; if it does, wire it as `guidanceNeeds` and say so in your summary.
- Delete the per-strategy code that pushes the `Need ...` action (Hyperpop `components.ts` ~660 still computes `pickLine`, but no action text is emitted from it) and the `Preferred components` prepend in `sets.ts` (~590). `craft.preferredComponentsLine` and `needPairLine` become unused by the panel; remove them, or keep them only if tests still need them, and update those tests.

## 5. PLAY and Unlock, per strategy (migrate every one)

PLAY lines become `focus.play = [{ unit, reason }]` (unit ids, reasons exactly as below; drop the clutter such as "(not Garen)"). Unlock hints become `focus.unlocks = [{ unit, how }]`. Do not leave any prose `PLAY ...` string in a `reasons` list.

| File and current text | New `play` entries / `unlocks` |
|---|---|
| Hyperpop `leveling.ts` ~487: "PLAY Swain and Garen — Frontman 2 is Kobuko + Swain (not Garen), Choreographer 2 is Lulu + Garen (Synthwave). Unlock Teemo with 900 Hype for Hyperpop 5" | play: `swain` "Frontman 2 is Kobuko + Swain"; `garen` "Choreographer 2 is Lulu + Garen (Synthwave)". unlocks: `teemo` "with 900 Hype for Hyperpop 5" (hidden once Teemo is owned) |
| Hyperpop `leveling.ts` ~349: "STRATEGY: Need Hyperpop 5 for Teemo (3x multiplier at 5) — unlock him with 900 Hype" | shorten to "STRATEGY: Need Hyperpop 5 for Teemo (3x multiplier at 5)" so it no longer repeats the unlock text. The UNLOCK bullet carries it. |
| Jhin `strategyLines` ~731: "PLAY Jazz Jhin: Fast 8, roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★." | play: `jhin` "Fast 8: roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★" |
| Ionic ~943 "PLAY Miss Fortune and Leona" | play: `missfortune` "level 9 board", `leona19` "level 9 board" (Ionic has no spec; keep the reason neutral) |
| Ionic ~774 "STRATEGY: 2-star Annie + one item unlocks Tibbers; slam three tank items on Shyvana (or Ionic/Hitmaker) for the Jinx quest" | unlocks: `tibbers` "with a 2★ Annie holding 1 item". Keep "STRATEGY: Slam three tank items on Shyvana (or Ionic/Hitmaker) for the Jinx quest" as the STRATEGY line. |
| Ionic ~876 / ~878 Jinx quest ready / needs | unlocks: `jinx` "at level 7 with 3 items on an Ionic Spark or Hitmaker champion" (drop the STRATEGY: ready/needs lines; the ready-or-not wording can be one hint whose `how` is chosen by the strategy from state, e.g. prefix "ready: " when the condition is met) |
| Ionic ~882 "STRATEGY: Keep Ionic Spark active — Gwen unlocks after fans cheer (in-game text wins)" | unlocks: `gwen` "after fans cheer while Ionic Spark stays active (in-game text wins)" |
| Eclipse ~325-329 "PLAY Aphelios and Alune — activates Eclipse" / "PLAY Aphelios with Lunar Emblem — activates Eclipse" / "PLAY Aphelios — Lunar Emblem activates Eclipse" | play: `aphelios` + `alune` each "activates Eclipse"; `aphelios` "with Lunar Emblem, activates Eclipse"; `aphelios` "Lunar Emblem activates Eclipse" |
| Eclipse ~1912 "PLAY Diana at level 7. Play Aphelios and Amumu at level 8" (and the Tactician variant with `dianaLv` / `lateLv`) | play: `diana` "level 7", `aphelios` "level 8", `amumu` "level 8" (numbers from the same variables in the Tactician variant, with the existing "(+N board from Tactician)" note moved into each reason) |
| Teemo ~917 "PLAY Morgana as the utility holder only after Teemo, Alistar and LeBlanc have 3 items" | play: `morgana` "utility holder only after Teemo, Alistar and LeBlanc have 3 items" |
| Teemo ~1059 "PLAY Morgana and Sentinel at level 8 for Invoker 3" | play: `morgana` "level 8 for Invoker 3", plus the Sentinel unit entry (look up its real unit id in `sets/18/set.ts` and use it) with the same reason |
| Teemo ~1078 "PLAY Kog'Maw at level 9 for Invoker 4" | play: `kogmaw` (check the id in `set.ts`) "level 9 for Invoker 4" |

If a strategy emits PLAY from more than one place in the same pass, the finalizer merges them into one PLAY bullet (first reason per unit wins).

**Unlock mechanism scope.** The ORDER callout already has its own "ORDER: Unlock ..." lines (Hyperpop Kobuko / Seraphine / Lulu / Tristana / Teemo; Jhin Thresh / Galio / Vladimir / Smeech). Those are an ordered quest checklist that already hides when the unit is owned. **Leave them exactly as they are** (their tests and the Jhin / Hyperpop ORDER text do not change). The new Unlock **bullets** in the STRATEGY panel cover only unlock hints that today live inside PLAY or `STRATEGY: ...` prose (Hyperpop Teemo, Ionic Tibbers / Jinx / Gwen). Jhin has none of those in its STRATEGY section, so Jhin gets no new Unlock bullet. Note: while Teemo is not owned, Hyperpop will show the Teemo unlock both in ORDER and in the STRATEGY bullet; leave that, and mention it in your summary.

## 6. Existing lines you may touch (and nothing else)

Only the lines listed in section 5, the removed Preferred / Need lines, and whatever the encoder / decoder / classifier changes force. `HOLD ...`, `BUILD ...`, `SAVE ...`, `KEEP ...` and every other `STRATEGY: ...` line keep their exact text.

## 7. Specs and docs

Update `req/strategy-template.md` and every `req/set*-*.md` spec (today: `req/set19-jhin.md`, `req/set19-juggernaut-vayne.md`; there are no specs for hyperpop, ionic, eclipse or teemo, do not create any):
- §10 Callouts table: replace the `Preferred components`, `Need` and `PLAY` rows. STRATEGY lines start with `STRATEGY:`, `GUIDANCE`, `PLAY`, `Unlock <Unit>`, `Do not buy XP`, `Do not push`, `SAVE`, `STAY`, `KEEP`, `HOLD`, `PIVOT`, `BUILD`, or a "Spend all gold" line that is not a `ROLL`.
- Add a new template section "GUIDANCE" (under §5 Components or as §5b): the holder priority list, each holder's tier-0 and tier-1 items in slot order (use Appendix A ids), always-live holders, and the generic tier rules from section 4b (state "default" or the override). Fill the Jhin and Vayne specs accordingly from what each spec already says (Jhin §4/§5, Vayne §4/§5). Do not invent items the spec does not contain.
- §10: add a "PLAY entries" table (condition, unit id, reason) and an "Unlock bullets" table (unit id, how, shown while). Fill Jhin: PLAY `jhin` per section 5, Unlock bullets `none` (its unlocks stay in ORDER, §8/§9). Fill Vayne from its existing PLAY / unlock sentences.
- §8 Unlocks table: add a column "Shown in" (ORDER or STRATEGY bullet).
- Appendix B: map "GUIDANCE data -> `guidanceNeeds`, `preferredComponentIds`", "PLAY entries -> `DecideResult.play`", "Unlock bullets -> `DecideResult.unlocks`".
- Add a short "Panel behaviour" note to `req/site-requirements.md` describing GUIDANCE (two sub-bullets, recomputed on every state change, 10 item icons), PLAY (numbered {unit, reason}), and Unlock bullets (hide when owned).

## 8. Acceptance tests (add them, and update the ones the change breaks)

Create `tests/logic/guidance.test.ts` (ranking, encoder/decoder, finalizer) and `tests/ui/strategy-panel.test.ts` (rendered HTML of the STRATEGY callout, using the same page-building helper the existing `view.test.ts` uses). Build states with the same helpers as `tests/sets/19/strats/hyperpop-actions.test.ts` (`snapOther` style). The expected ids below were worked out by hand from `data/items.yaml` recipes and the BiS tables; **if the code disagrees on a hand-worked id, check the rule in section 4 first, fix the code if it violates the rule, and report any expectation you changed and why.** Recipes used: flail = belt+gloves, visage = belt+tear, shojin = tear+sword, rb = bow+rod, jg = gloves+rod, ie = sword+gloves, lw = bow+gloves, gargoyle = vest+cloak.

Notation: a panel is its list of top-level bullets, e.g. `[GUIDANCE, HOLD, PLAY(2), Unlock Teemo, STRATEGY]`.

1. **Hyperpop, screenshot-like state.** set19 / hyperpop-reroll, stage 4-1, level 6, Ziggs / Kobuko / Lulu 3★, Seraphine 1★, Tristana 1★, Teemo 0; Ziggs wears `rb` and `jg`; bench comps: one `tear`; loot strip: `tg` (Thief's Gloves); Reforger 0. If an earlier branch of `decide` (pivot, level deadline) returns before the PLAY branch (~`leveling.ts` 487) fires, adjust the fixture, not the rule: the screenshot proves this branch is reachable. Expect:
   - top-level bullets are exactly `GUIDANCE, HOLD, PLAY, Unlock Teemo, STRATEGY` (numbered 1-5; HOLD and STRATEGY text unchanged from today);
   - PLAY has exactly two numbered sub-items with text "Swain: Frontman 2 is Kobuko + Swain" and "Garen: Choreographer 2 is Lulu + Garen (Synthwave)", and no "(not Garen)" anywhere;
   - Unlock bullet text is exactly "Unlock Teemo with 900 Hype for Hyperpop 5" and it is a top-level bullet, not inside PLAY;
   - no line starts with "Preferred components", "Need" or "PLAY " followed by prose;
   - Components sub-bullet: first icon is `belt` (it completes Visage with the held Tear and also feeds Ziggs's missing Striker's Flail), at most 5 icons, no duplicates;
   - Items sub-bullet: first eight are `flail, visage, gargoyle, shojin, morello, void, ie, lw` (Ziggs wears rb and jg so only flail is missing; Kobuko needs visage and gargoyle; Seraphine adds shojin, morello, void; Tristana adds ie, lw; Teemo is not owned so his BiS is not counted), length exactly 10, items 9-10 come from tier 1-3 and are not among the first eight.
2. **Teemo owned.** Test 1 plus Teemo 1★ on the bench. Expect: Unlock bullet gone; bullets are `GUIDANCE, HOLD, PLAY, STRATEGY` numbered 1-4; Items sub-bullet becomes `flail, visage, gargoyle, nashor, jg, shojin, morello, void, ie, lw` (Teemo's BiS enters after Kobuko; his own `jg` still counts even though Ziggs wears one). Also check Teemo on the **board** hides it too.
3. **GUIDANCE recomputes.** Starting from test 1, call the registry again after each change and assert the sub-bullets change as stated (this proves nothing is cached):
   - add a bench `belt` (belt + tear now craftable as Visage): `visage` moves to the end of tier 0, so Items starts `flail, gargoyle, shojin, morello, void, ie, lw, visage`; Components no longer lists `belt` first;
   - instead add a bench `sword` (sword + tear = Shojin craftable): `shojin` moves behind `lw` in tier 0;
   - instead complete Ziggs's third item (Ziggs now wears `rb, jg, flail`): `flail` disappears from Items (Ziggs is full, contributes nothing) and `visage` is first;
   - instead fill Kobuko with 3 items: none of Kobuko's tier-0 / tier-1 items appear except where another holder needs the same id;
   - remove every holder's open need (a late full board): Items is still 10 icons (tier 2-3 padding) and Components shows "Any component — builds are covered" or <=5 icons.
4. **Exactly 10, always.** For every strategy of every registered set (use `strategiesForSet` for `set18` and `set19`) and for at least these states: default empty state; the golden fixtures from `tests/golden/fixtures.ts`; a full-board late-game state; assert `items.length === 10`, all ids distinct, all in the candidate pool (no emblem, artifact, SPECIAL, or `tg`), and `components.length <= 5`. Also assert the rendered Items sub-bullet has exactly 10 icon elements and no visible item-name text inside it.
5. **Jhin.** set19 / jhin, stage 2-1, level 4, Katarina / Samira / Nasus 1★ on the board, Katarina wears `ie`. Expect: Components `[gloves, bow, sword, vest, cloak]` (this is the current test "Katarina already wears Infinity Edge: Jhin's IE is covered"); Items start `lw, db, gargoyle` (Jhin's IE is earmarked by Katarina so it is not first; Thresh's Gargoyle is always live); PLAY has one numbered sub-item "Jhin: Fast 8: roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★"; no Unlock bullet; its `ORDER: Unlock ...` lines are byte-identical to today.
6. **Set 18.** set18 / eclipse, level 6, default early state: bullets include GUIDANCE with 10 item icons; PLAY has three numbered sub-items "Diana: level 7", "Aphelios: level 8", "Amumu: level 8" (text per section 5; if the default state does not reach that branch of `eclipse.ts` ~1905, pick the smallest state that does and keep the same expectation). For set18 / teemo the PLAY entry for Morgana and the GUIDANCE bullet render. One extra Ionic test: Tibbers unowned shows "Unlock Tibbers with a 2★ Annie holding 1 item", Tibbers owned hides it.
7. **Every registered strategy renders GUIDANCE.** Loop over all strategies of all registered sets with the default state and one mid-game state, render the STRATEGY callout, and assert the first top-level `<li>` is GUIDANCE with exactly two nested `<li>` (Components, Items). Add a stub strategy registered via `registerStrategy("set50", stub)` (as `tests/sets/registry.test.ts` does) with **no** guidance hooks and assert it still renders GUIDANCE with 10 items.
8. **Numbering.** Render with 5, 4 and 3 top-level bullets and assert the `<ol>` has that many direct `<li>` children and the nested PLAY list is its own `<ol>` with the numbered modifier class. Unit test the encoder / decoder round trip for GUIDANCE, PLAY (including merged duplicates) and Unlock.
9. **Hide-when-owned for every Unlock hint**, generic: for each strategy with `focus.unlocks`, own the unit (on the board, then on the bench via `stars`) and assert its bullet is gone and the remaining bullets renumber.
10. **Guards stay green**: `no-action-strings.test.ts`, `layer-guard.test.ts`, `strategy-encapsulation.test.ts` (no `hyperpop-reroll` special case in shared files: the `strat.id === "hyperpop-reroll"` branches in `craft.ts` / `sets.ts` that exist today must not grow, and your new shared file must contain none). Add a test that `hyperpop-reroll` is still `strategiesForSet("set19")[0]` and the default.

Update the tests this breaks (do not delete coverage): `hyperpop-actions.test.ts` `OTHER_ACTIONS_SNAPSHOT` (Preferred / Need lines are replaced by one GUIDANCE line; PLAY becomes the new PLAY encoding), `jhin.test.ts` "Preferred components are live" (move those assertions to the Components sub-bullet), `craft.test.ts` (preferred / need line tests), `view.test.ts` (NEED / Preferred rich-line tests), `game.test.ts` (~74 "Need Complete" text), `eclipse.test.ts` (~531-573), `hyperpop-reroll.test.ts` (~655-679), `hyperpop-fresh-actions.test.ts` (the line filter at ~32). Regenerate `tests/golden/recommendations.json` with `npm run prepare:test && node out-tests/golden/generate.js` and review the diff: the only differences allowed are the GUIDANCE / PLAY / Unlock lines. Anything else changing is a bug.

## 9. Finish

Run `npm run ci` (build, lint, validate:scripts, tests) and fix everything. In your summary list: files changed, the encoding you used, the final 10-item ranking implementation, any hand-worked expectation you had to change, any strategy that needed a custom `guidanceNeeds`, and anything in section 5 you could not map cleanly (for example a unit id you had to look up).
