# 08-DEC Object-Oriented Refactor

This document is the only guidance for this refactor. Read all of it before changing any code.

## Goals

1. Make the source code object-oriented and follow standard TypeScript software engineering practices. Only the source needs this structure; the compiled output does not.
2. Make every recommendation deterministic: the same `GameState` always produces the same recommendations.
3. Separate the game, set, and strategy logic from the UI.
4. Make it easy to change game rules, add new sets, and add or change strategies.

## Non-goals

1. **Behavior does not change.** This is a refactor, not a feature or bug-fix pass. For every existing test state, the recommendations before and after the refactor must be identical (see "Behavior lock" below). If you find a bug, do not fix it: list it in your final report.
2. Do not change unit, item, or strategy data values, including any value marked `// PROVISIONAL`. Keep those comments.
3. Do not add a "Contested" field, flag, or checkbox anywhere (UI, `GameState`, strategy, or tests). It was removed on purpose.

## Instructions

1. The type and class names in this document are suggestions, not requirements. Choose the most descriptive names that follow TypeScript naming conventions (`PascalCase` for types, classes, and interfaces; `camelCase` for functions, methods, and properties). Use one naming style for interfaces throughout (either `I`-prefixed or not) and apply it consistently.
2. Do not remove or weaken any unit test. You may update a test's imports and setup code to match the new structure, but do not change any assertion or expected value. If a test cannot pass without changing an assertion, stop and list it in your report instead of changing it.
3. Refactor the game logic to meet the expectations in this document.
4. Validate the refactor against the existing unit tests (see instruction 2) and fix any discrepancies in the source, not the tests.
5. Decouple the UI interaction logic from the game, set, and strategy logic (see "Layering").
6. Design for extensibility: changing game rules, new sets, and new or evolving strategies should each need changes in one predictable place.
7. Keep the existing strategy ids. `hyperpop-reroll` ("Hyperpop Reroll") stays the first (default) Set 19 strategy, and `resolveSetAndStrategy("set19", "default")` still resolves to it.
8. Work in small phases (below). After each phase, `tsc` and the full test suite must pass before you start the next one.

## Phases

1. **Behavior lock.** Before changing any source, add a golden-output test: for every `GameState` used in the existing tests, and for every registered strategy, save the full recommendations output to a snapshot file. This snapshot must stay identical through every later phase.
2. **Domain types.** Introduce `GameState`, `PlayerRecommendations`, the typed recommendation actions, and the id types.
3. **GameEngine and Set.** Move the set-independent rules into `GameEngine` and the set data into `Set` classes, plus the set registry.
4. **Strategies.** Move each strategy behind `IStrategy`, plus the strategy factory and registry.
5. **UI.** Route all UI updates through the single update flow (see "UI"). Update the modals opened from the left menu bar.
6. **Cleanup.** Remove dead code and duplicate helpers, and write the final report.

## Components

### GameEngine

- `GameEngine` holds the data and rules that do **not** change between sets. Examples: the stage-round structure, interest (1 gold per 10 gold held, up to 5), XP and leveling costs, shop odds if they are not set-specific, and item-combining rules.
- `IGameEngine` is the interface for the methods and properties available on `GameEngine`.
- If a rule might differ in a future set, make it overridable by the set instead of hard-coding it in `GameEngine`.

### Set

- `Set` holds the data and rules that **do** change between sets: units, traits, emblems, set-specific items, unlock (quest) conditions, and any rule overrides.
- `ISet` is the interface for working with a set and reading its metadata (id, name, patch).
- A set registry creates or looks up an `ISet` by id (for example `"set19"`). Adding a new set means adding one folder and one registry entry.

### Strategies

- A strategy is an algorithm that maximizes a player's chance of success in a given set.
- `IStrategy` is the interface for working with a strategy and reading its metadata before a game starts (id, display name, set id).
- A strategy factory creates strategies for a given `ISet`. The strategy registry keeps them in a defined order. The first one is the set's default.
- `IStrategy` has a method that returns the units the player should target in this strategy, each with the three best items for that unit.
- `IStrategy` has one main method, `recommend(state: GameState): PlayerRecommendations`. It must be deterministic (see "Determinism").
- Build a strategy from smaller policies (for example economy, leveling, item assignment, positioning, pivot) that it chooses and configures. A shared helper changes a strategy's behavior only when that strategy opts in. Changing one strategy's item logic must never change another strategy's output.
- Each strategy declares the units it will never recommend before they are unlocked (quest units).

### Domain model

- `GameState` contains:
  - stage, round, HP, players remaining, level, XP, gold, and reforger count;
  - benched components, benched items, benched units, and units on the board with their positions;
  - the items, emblems, and components equipped on each unit, and each unit's star level;
  - game flags such as randomized items, interest disabled, and cheap levels.
- `GameState` is immutable (`readonly` properties and arrays) and serializable to plain JSON, so test cases can be saved and replayed.
- `GameState` is validated on creation, for example: level is 1–10, gold and HP are not negative, and no unit holds more than three items. Invalid state gives a clear error, not a silent fix.
- `PlayerRecommendations` contains: actions, order, strategy notes, unit positioning, and traits.
- Actions are typed objects, not strings, for example `PlaceAction`, `MoveAction`, `HoldAction`, `BuyXpAction`, `RollAction`, and `LevelAction`. The UI turns them into text. Tests assert on the objects.
- Units, items, components, emblems, and traits are referenced by typed ids (string-literal unions or branded types), never by display names.

### Determinism

- `recommend()` is a pure function of its input. It does not read the clock, `Math.random`, the DOM, `localStorage`, globals, or mutable module state.
- It never mutates the `GameState` it receives.
- Every sort and every choice between equal options uses an explicit, documented tie-breaker (for example holder priority, then board slot). Output never depends on object-key order, `Set` or `Map` iteration order, or the order of arrays in the input when that order is not meaningful.
- The "randomized items" flag is part of the input state. The engine itself is never random.
- Add tests for this:
  - calling `recommend()` 20 times on the same state gives deep-equal results;
  - shuffling the order of units, bench, and components in the input gives the same result;
  - the input state is unchanged after the call (deep-freeze it in tests);
  - repeatedly applying the first PLACE or MOVE action and recomputing never cycles and stops within 10 steps.

### State transitions

- `recommend()` never changes state. Game rules that change state, such as advancing the round, live in a separate engine method: `applyEvent(state: GameState, event: GameEvent): GameState`. It is also pure and deterministic, and returns a new state instead of editing the old one.
- Every UI control produces a typed `GameEvent` (for example `HpChanged`, `GoldChanged`, `LevelChanged`, `ItemPlaced`, `StageSet`). The UI sends the event to `applyEvent()`, stores the returned state, and then calls `recommend()` with it.
- Auto-advance rule: when HP decreases, a round has ended, so `applyEvent()` also advances to the next round (and to the next stage after the stage's last round). Use the engine's stage-round structure; don't hard-code round counts in the UI.
- Setting the stage or round directly does not trigger auto-advance, and increasing HP never does. The existing stage/round Increment button stays as the manual way to advance (for example after a won round); do not add a separate "round won" control.
- Keep an undo for the last event, so an HP typo that advanced the round can be reverted in one click.
- Add tests: HP decrease advances the round; at the stage's last round it moves to the next stage's first round; HP increase does not advance; setting stage/round directly does not advance; undo restores the previous state exactly.

### Layering

- Organize `src/` into layers, for example `domain/` (engine, sets, strategies, models), `ui/`, and `app/` (the wiring between them).
- `domain/` must not import anything from `ui/` or use DOM or browser APIs. Add a test or lint rule that fails if it does.
- Keep data (unit tables, builds, unlock rules) separate from logic, so a patch update changes data files only.

### UI

- The UI holds one `GameState`. Every UI change (button, drag-and-drop, reset, set or strategy select) produces a `GameEvent`, which `applyEvent()` turns into a new `GameState` (see "State transitions"). The UI never edits the current one in place.
- Whenever `GameState` changes, the app calls the selected strategy's `recommend()` with the new state and re-renders from the returned `PlayerRecommendations`. Nothing else triggers recommendation logic.
- Rendering does not calculate recommendations. It only displays them.
- The UI checks that its sections don't contradict each other, for example ACTIONS and STRATEGY never both PLACE and HOLD the same component. Add a test for this.

## Decisions on the open questions

1. **Components:** defined at the game level (`GameEngine`), because the eight base components rarely change between sets. A set can override the list if it needs to.
2. **Items:** a shared base item catalog at the game level, and each set declares its own item pool, stat changes, and set-only items.
3. **Emblems:** defined at the set level, because they are tied to that set's traits.

## Considerations

1. Consider the core application and also the modals opened from the left menu bar. They must use the same domain interfaces and the same update flow, and contain no game logic of their own.
2. Keep the existing UI behavior and look, including drag-and-drop, the Store groups (AP, AD, Hybrid, Tank), and the stage and round controls.
3. Add short doc comments to each public interface and to each strategy that explain its purpose and tie-break rules.

## Final report

When you are done, report:

1. The new folder structure and the main classes and interfaces, with a one-line purpose for each.
2. Any test whose imports or setup you changed, and why.
3. Any bugs you found but did not fix.
4. Any place where you deviated from this document, and why.
5. Confirmation that `tsc`, the full test suite, and the behavior-lock snapshot all pass.
