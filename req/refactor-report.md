# 08-DEC OO Refactor — Report (updated after Phase 3)

## 1. Folder structure and main types

| Path / symbol | Purpose |
|---------------|---------|
| `src/domain/*.d.ts` | One declaration per file: `GameState`, `RecommendedAction`, `GameEvent`, `IGameEngine`, `ISet`, `IStrategy`, id aliases, … |
| `src/domain/game-state-factory.ts` | Validate + adapt CoachState ↔ GameState; freeze/clone. |
| `src/domain/game-engine.ts` | Stage normalize (carousel/special), HP-decrease advance, typed `applyEvent`. |
| `src/domain/strategy-facade.ts` | Generic `StrategyFacade` + `registerStrategyInstance` (no strategy-id branches). |
| `src/sets/19/strats/hyperpop-reroll/` | Hyperpop-only implementation: strategy, policies, constants, legacy game-file keys. |
| `src/sets/19/strats/hyperpop-reroll/policies/*` | Leveling / items / components / pivot algorithms (moved out of the fat strat file). |
| `src/ui/formatter.ts` + `action-reason.ts` + `action-copy.ts` | Display authority: `reasonCode` + params → SuggestedAction text. |
| `src/logic/constants.ts` | Shared numerics including `STAGE_*` / `ROUND_*` for engine/UI stage structure. |
| `tests/golden/` | Behavior-lock snapshot + lock test. |
| `tests/domain/` | Engine, inject/interleave, layer-guard, encapsulation, no-action-strings, control→event, undo batches. |

**UI source of truth:** `CoachApp.gs: GameState`. Edits go through `dispatchGameEvent` / `dispatchGameEventBatch`.

## 2. Phase-3 changes

### Step 0 — Lint / hygiene
- ESLint `local/one-declaration-per-file`; split multi-decl `.d.ts` / harness / golden types.
- `RecAction` → `RecommendedAction` (and related kind/aliases).
- Stage/round named constants; `playableStages` / normalize / app stage paths use them.
- `local/chained-member-own-line`, `local/if-return-ternary` (+ existing layout rules).

### Step 1 — Hyperpop encapsulation + policies
- Hyperpop code under `src/sets/19/strats/hyperpop-reroll/` only.
- Generic `StrategyDef` hooks: `showBoardHexLetters`, `hideableOrderPatterns`, `hideableActionPatterns`, `itemPrio`.
- `hideOptionalOrderSteps` (legacy JSON key `hideSeraphineStep` via strat `game-file-legacy.ts`).
- Algorithms in strat-local policy modules; strategy file is registration, positioning, thin forwards, `suggestedActions` orchestration.
- Guard: `tests/domain/strategy-encapsulation.test.ts`.

### Step 2 — Typed events + batch undo
- `FlagToggled` → `FlagChanged`.
- `dispatchGameEventBatch`: one undo snapshot for N events.
- `PlayStateChanged` **removed**; controls map to typed events / `dispatchCoachPatch` field diffs.
- Engine `Unit*` / `PlacedChanged` re-sync stars from board.

### Step 3 — Formatter / seedText removed
- `RecommendedAction` requires `reasonCode` (+ params / why fields); **no `seedText`/`seedWhy`**.
- Facade `classify` infers reason codes; UI formatter regenerates bit-identical lines.
- `tests/domain/no-action-strings.test.ts` for `src/domain/**`.

### Step 4 — Undo batches
- Level-inc / cheap-levels / debounced HP+stage advance: one undo restores the full prior `GameState`.

## 3. Test import / setup changes

- Harness split (`coach-page.ts`, `coach-vm.ts`, …); `validate-scripts` reads `tests/coach-page.ts`.
- Domain `.d.ts` included via `tsconfig.json`.
- Script order: constants before `data.js`; UI `action-copy` / `action-reason` before facade; Hyperpop policies under strat folder.
- No assertion expected values weakened; golden lock unchanged.

## 4. Bugs found but not fixed

- Strat files under `src/sets/**` still emit legacy `SuggestedAction.text`; reason codes are inferred at the facade boundary (display copy not yet authored only as reason codes inside policies).
- Positioning remains on the Hyperpop strategy composer (no `positioning` policy module yet).
- Blanket ESLint ban on literals `4`/`7` was not applied repo-wide (board columns / levels collide); stage structure uses named constants in engine/app/data paths.

## 5. Deviations from refactor.md / Phase-3 brief

- Other strategies (eclipse/ionic/jhin) remain `StrategyFacade` wrappers over legacy classes (not strat-local policy extraction).
- Registry default alias in `src/logic/sets.ts` still names `"hyperpop-reroll"` (allowed).
- Legacy persist/log keys `hideSeraphineStep` / `hide-seraphine-step` kept for game-file golden compatibility (mapped in strat legacy helper).
- Fixed coaching prose for ORDER/STRATEGY lives in `src/ui/action-copy.ts` (UI layer), not domain.

## 6. Verification

- `tsc -p .` / `npm run build:compile` — pass
- `npm run validate:scripts` — pass
- `npm run lint` — pass
- `npm test` — pass (**432** tests)
- Golden lock — pass
