/* Shared item/component catalog and board constants (not set-scoped).
   Units, traits, and store strip orders live on each set catalog.
   COMPS / ITEMS source of truth: data/comps.yaml + data/items.yaml
   (build emits out/data/comps.js + out/data/items.js → GAME_DATA_* globals). */
class GameData {
  LS_KEY = "tft-eclipse-coach-v1";

  COMPS: CompDef[] = [];

  ITEMS: ItemDef[] = [];

  ITEM: Record<string, ItemDef> = {};

  /** Shared non-emblem base recipes derived from ITEMS (sets extend/override in set.ts). */
  BASE_RECIPES: ItemRecipe[] = [];

  COMP8 = ["sword", "bow", "rod", "tear", "vest", "cloak", "belt", "gloves"];

  /** Merged unit lookup filled by registerSet from each set's roster. */
  UNIT: Record<string, UnitDef> = {};

  STAGES: string[] = (() => {
    const o = ["1-2", "1-3", "1-4"];
    for (let s = STAGE_MIN; s <= STAGE_MAX; s++) {
      for (let r = ROUND_MIN; r <= ROUND_MAX; r++)
        o.push(`${s}-${r}`);
    }
    return o;
  })();

  LEVELS = ["3", "4", "5", "6", "7", "8", "9", "10"];

  /* XP required at this level to reach the next (TFT Set 19 / patch 19.1). Level 10 is max. */
  XP_TO_NEXT: { [level: number]: number | undefined } = { 1: 2, 2: 2, 3: 6, 4: 10, 5: 20, 6: 36, 7: 60, 8: 68, 9: 68 };

  PLAYERS = ["2", "3", "4", "5", "6", "7", "8"];

  BOARD_ROWS = 4;

  BOARD_COLS = 7;

  SHEETS: SpriteSheets = {
    unit: { src: "../assets/units.png", cols: 10, rows: 6 },
    comp: { src: "../assets/comps.png", cols: 10, rows: 1 },
    item: { src: "../assets/items.png", cols: 8, rows: 11 }
  };
  constructor() {

    if (typeof GAME_DATA_COMPS === "undefined" || !Array.isArray(GAME_DATA_COMPS) || GAME_DATA_COMPS.length === 0) {
      throw new Error("GAME_DATA_COMPS missing — run npm run build (scripts/compile-data.js)");
    }

    if (typeof GAME_DATA_ITEMS === "undefined" || !Array.isArray(GAME_DATA_ITEMS) || GAME_DATA_ITEMS.length === 0) {
      throw new Error("GAME_DATA_ITEMS missing — run npm run build (scripts/compile-data.js)");
    }

    this.COMPS = GAME_DATA_COMPS;
    this.ITEMS = GAME_DATA_ITEMS;
    this
      .ITEMS
      .forEach(it => {
      this.ITEM[it.id] = it;

      if (!it.emblem && it.a && it.b) {
        this
          .BASE_RECIPES
          .push({ a: it.a, b: it.b, result: it.id });
      }

    });
  }

  /** Shallow copy of the shared non-emblem base recipe table for set catalogs to extend/override. */
  baseRecipes(): ItemRecipe[] {
    return this
      .BASE_RECIPES
      .map(r => ({ a: r.a, b: r.b, result: r.result }));
  }
}
const gameData = new GameData();
const LS_KEY = gameData.LS_KEY;
const COMPS = gameData.COMPS;
const ITEMS = gameData.ITEMS;
const ITEM = gameData.ITEM;
const COMP8 = gameData.COMP8;
const UNIT = gameData.UNIT;
const STAGES = gameData.STAGES;
const LEVELS = gameData.LEVELS;
const XP_TO_NEXT = gameData.XP_TO_NEXT;
const PLAYERS = gameData.PLAYERS;
const BOARD_ROWS = gameData.BOARD_ROWS;
const BOARD_COLS = gameData.BOARD_COLS;
const SHEETS = gameData.SHEETS;

function baseRecipes(): ItemRecipe[] {
  return gameData.baseRecipes();
}
