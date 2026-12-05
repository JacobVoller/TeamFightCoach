---
name: game-case-from-log
description: Saves a TeamFightCoach game-file log and generates a regression unit test when the user reports wrong recommended actions, order, or strategy. Use when the user pastes a game file / action history and a complaint about ACTIONS/ORDER/STRATEGY advice.
disable-model-invocation: false
---

# Game case from action log

Turn a pasted **game file** (Action History export) into a durable regression fixture and a focused unit test.

## When to use

- User pastes a game file and says ACTIONS, ORDER, or STRATEGY advice is wrong (missing step, bad item holder, wrong text, wrong priority).
- User wants that scenario locked in `npm test`.

## Game file format

```text
set: set19
strategy: hyperpop-reroll
---
set-star ziggs 2
add-comp sword 1
to-bench item:tg
@snapshot
{"level":"5","gold":"44",...}
```

Header lines `set:` and `strategy:` are required, then `---`, then session action lines. Live exports also append `@snapshot` + JSON of the current board (authoritative). Action vocabulary is documented in `tests/game-file.ts`.

## Workflow

1. **Save the fixture** — Copy the user's log (ensure set + strategy header) to:
   - `tests/game-cases/<short-slug>.txt`
   - Slug: lowercase, hyphenated, describes the bug (e.g. `hyperpop-missing-place-tg`).

2. **Add or extend a test** — In `tests/game-file.test.ts` or a strategy file under `tests/sets/...`:
   - `import { applyGameFile, loadGameCase } from "../game-file"` (adjust path).
   - `const st = applyGameFile(loadCoach(), loadGameCase("<slug>"));`
   - Assert the **specific complaint**: action text, ORDER line, item holder, placement, etc.
   - Write expectations for the **correct** behavior (test may fail until the strategy/logic fix lands).

3. **Keep fixtures minimal** — Only actions needed to reproduce; trim unrelated clicks.

4. **Run tests** — `npm test` (or target the new file via `node --test out-tests/game-file.test.js` after `npm run prepare:test`).

5. **Fix** — Implement the strategy/UI fix until the new test passes; do not weaken assertions to match buggy output unless the user changes the spec.

## Harness API

| Function | Purpose |
|----------|---------|
| `parseGameFile(text)` | `{ set, strategy, actions }` |
| `loadGameCase(slug)` / `loadGameFile(slug)` | Parse `tests/game-cases/<slug>.txt` |
| `loadGameCaseText(slug)` | Raw file text |
| `applyGameFile(loadCoach(), file)` | `CoachState` after replay |
| `GAME_CASES_DIR` | Absolute path to `tests/game-cases/` |

Use `loadCoach()` from `tests/harness.ts` for coach globals (same as other unit tests).

## Example

User: "At 3-2 with TG on bench, ACTIONS should say PLACE TG on Ziggs, not HOLD sword."

1. Save paste as `tests/game-cases/hyperpop-place-tg.txt`.
2. Add to `tests/sets/19/strats/hyperpop-reroll.test.ts`:

```typescript
import { applyGameFile, loadGameCase } from "../../../game-file";
import { loadCoach } from "../../../harness";

it("places TG on Ziggs when on bench at 3-2", () => {
  const ctx = loadCoach();
  const st = applyGameFile(ctx, loadGameCase("hyperpop-place-tg"));
  const focus = ctx.coach.sets.decide(st);
  const built = ctx.coach.sets.suggestBuilds(st, ctx.coach.state.eclOf(st));
  const actions = ctx.coach.sets.suggestedActions(
    st,
    focus,
    ctx.coach.sets.placementNotes(st.placed, st),
    ctx.coach.sets.itemNotes(st),
    built
  );
  const labels = actions.map((a) => a.text).join("\n");
  assert.match(labels, /PLACE.*TG.*Ziggs/i);
});
```

3. Run `npm test`; fix `hyperpop-reroll` (or item routing) until green.

## Notes

- Prefer **action lines** over JSON snapshots in fixtures (matches user workflow).
- Align export tokens with `tests/game-file.ts`; if the app adds new verbs, extend `applyTokens` there first.
- Do not commit secrets; game files are in-repo test data only.