# Team Fight Coach

Offline TFT coach that stays current across sets. Pick a **SET** and **STRATEGY**, track your board and items, and get stage-aware ACTIONS, an ordered ORDER checklist (Set 19 Hyperpop unlocks and level gates), and longer-term STRATEGY notes — no server, no internet.

New sets register under `src/sets/<N>/` with their own strategies. The UI exposes **SET** and **STRATEGY** selectors so you can switch without rebuilding the app shell.

**Shipping now**

| Set | Strategy | Focus |
| --- | --- | --- |
| 18 Enchanted Wilds | Eclipse | Solar / Lunar / Inferno / Rapidfire Eclipse line |
| 18 Enchanted Wilds | Teemo Reroll | Backup when Eclipse units are contested |
| 19 Prismatic Tour | Hyperpop Reroll (default) | Level-5 Hyperpop slowroll |
| 19 Prismatic Tour | Ionic Spark | Fast 9 Jinx + Gwen |
| 19 Prismatic Tour | Jazz Jhin | Fast 8 Jhin carry |

Add another set the same way when the next season lands.

## Open it

1. Build once (TypeScript → classic scripts, YAML → JS, static copy into `out/`):
   ```
   npm run build
   ```
2. Open `out/index.html` in Chrome (or your default browser) as a `file://` page
   (double-click `out/index.html` after a build).
3. Assets live at repo-root `assets/`; the page loads them via `../assets/`.

No local server required. Scripts are plain (non-module) JavaScript so they work under `file://` — do not switch them to `type="module"` unless you also serve over HTTP.

Board, gold, items, and other inputs persist in `localStorage` (`tft-eclipse-coach-v1`) for the same browser.

### GitHub Pages

After CI passes on `main`/`master`, the workflow publishes a self-contained site via GitHub Actions: compiled app files at the Pages root with `assets/` beside them (CI rewrites `../assets/` → `assets/` for root serving; local `out/` + `../assets/` is unchanged). Pages requires a **public** repo on GitHub Free (or Pro+ for private). Source must be **GitHub Actions** under Settings → Pages. Live URL: `https://jacobvoller.com/TeamFightCoach/` (no `/out/`).

## Test & lint

```
npm test
npm run lint
```

Coverage: `npm run test:coverage`.

## Architecture (high level)

| Layer | Role |
| --- | --- |
| `src/sets/<N>/set.ts` | Set catalog: roster, traits, store strip order. Calls `registerSet`. |
| `src/sets/<N>/strats/*.ts` | Coaching plans for that set. Call `registerStrategy(setId, …)`. |
| `src/logic/` | Shared engine: state, board, gear, craft, set registry, strategy base, coach. |
| `src/ui/view.ts` + `src/app.ts` | UI shell and wiring (SET / STRATEGY selects, board, bench, store, ACTIONS). |
| `data/comps.yaml` / `data/items.yaml` | Component and completed-item catalogs (source of truth). Build emits `out/data/*.js`. |
| `out/` | Built page — open this; do not edit compiled JS by hand. |

**Set vs strategy:** a set owns units and traits; a strategy is one ideal line for that set. Coach state stores `set` + `strategy` separately. Switching set keeps a matching strategy id when possible.

**Adding a set:** create `src/sets/<N>/set.ts` plus at least one file under `strats/`, register them, then load the compiled scripts from `src/index.html` (mirrored into `out/` on build).

After editing sources, run `npm run build` and refresh the browser.

## Board tips

- **SET** / **STRATEGY** — choose the season and the line you are playing.
- Click a unit portrait to own or drop it; use 1 / 2 / 3 for stars.
- Components and completed items: drag store → bench → unit slots (or off to remove). Numbered craft rows spend comps and can be undone.
- Hex board: click to place / replace / remove; drag to swap. **UPDATE** re-packs via the active strategy’s placement rules.
- Left rail opens reference panels (artifacts, traits, suggested items, recipes). Esc or × closes them.
