/** One TFT set (season). Owns units, traits, store order, item recipes, and N strategies. */
interface SetDef {
  id: string;
  /** Set number used for "latest set" default (higher wins). */
  number: number;
  name: string;
  /** Set-owned champion roster (canonical UnitDef source for this set). */
  units: UnitDef[];
  /** Set-owned trait unlock lists and colors. */
  traits: SetTraitDef[];
  /** Set-owned store strip ordering. */
  store: SetStoreOrders;
  /** Set-owned two-component crafting recipes (base items + set emblems). */
  recipes: ItemRecipe[];
  strategies: StrategyDef[];
}