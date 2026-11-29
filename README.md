# Eclipse Coach

A standalone, offline coach for Teamfight Tactics Set 18 **Enchanted Wilds** (patch 18.7), focused on the Eclipse / Solar / Lunar / Inferno / Rapidfire line.

Ported from the interactive Eclipse coach Page so it can live on your PC and open without Cursor.

## How to open

1. Build once (compiles TypeScript and copies the page into `out/`):
   ```
   npm run build
   ```
2. Open `out/index.html` in Chrome (or your default browser) as a `file://` page.
   - Double-click `out/index.html`, or open the root `index.html` redirect after a build.
3. Assets stay at repo-root `assets/`; the page loads them via `../assets/`.

No internet and no local server are required. If it opens in a browser that is not Chrome and something looks off, right-click `out/index.html` → Open with → Google Chrome.

Your board, gold, items, and other inputs are saved in the browser’s `localStorage` under the key `tft-eclipse-coach-v1`, so they come back the next time you open the same file in the same browser.

## How to edit

| File | What it is |
| --- | --- |
| `src/index.html` | Page shell. Copied to `out/` on build. Loads CSS and scripts in order. |
| `src/styles.css` | Dark theme, layout, buttons, hex board, and modal styling. Copied to `out/` on build. |
| `src/*.ts` | TypeScript sources; `npm run build` / `./scripts/build.sh` emit classic scripts under `out/`. |
| `data/comps.yaml` / `data/items.yaml` | Component and completed-item catalogs (source of truth). Build emits `out/data/*.js`. |
| `out/*.js` | Compiled scripts (do not edit by hand). |
| `assets/` | Padded sprite sheets (`units.png`, `comps.png`, `items.png`) and the white rail icons. |

Scripts are plain (non-module) JavaScript so they work under `file://`. Do not switch them to `type="module"` unless you also start a local server — Chrome blocks ES modules on `file://`.

After you edit sources, run `npm run build`, then refresh the browser tab (or open `out/index.html` again).

## Coaching rule (4-1 Lunar)

Eclipse needs **3 Lunar**. That is either:

- 3 Lunar units (Diana, Aphelios, Alune), or
- 2 Lunar units plus a worn Lunar Emblem (crafted from Spatula + Tear).

At 4-1, if you don’t have that, the coach tells you to pivot to the no-Eclipse board (Kayle, Varus, Leona, Sejuani, Shen, Amumu, and Xayah).

## Board tips

- Click a unit portrait to add or remove them. Use the 1 / 2 / 3 buttons under a portrait for stars.
- Click a component tile (including Spatula) to add one; use − / + under the icon to change the count.
- Numbered craft rows spend the components, auto-equip the item when the unit is on the board, and can be undone.
- Click a hex to place, replace, or remove a unit. Drag a placed unit (mouse or touch) onto another hex to move or swap; both units keep their items. Or select a unit, click **Move**, then click the destination hex.
- Hexes show portraits and item icons only — no names and no star numbers. Names appear on hover.
- The left rail opens **Item ranks** and the **Crafting grid**, one at a time. Press Esc or the × to close. In Item ranks, click an item to fill the `box + box = box` recipe at the top.
