/** Optional combat grants used for Store finished-item grouping (AP / AD / Hybrid / Tank). */
interface ItemStats {
  ap?: number;
  ad?: number;
  as?: number;
  crit?: number;
  mana?: number;
  armor?: number;
  mr?: number;
  hp?: number;
}

/** Store finished-item group id. */
type StoreItemGroup = "ap" | "ad" | "hybrid" | "tank";

interface ItemDef {
  id: string;
  name: string;
  short: string;
  role: ItemRole;
  a: string | null;
  b: string | null;
  sprite: number;
  emblem?: boolean;
  trait?: string;
  /** Completed generic artifact (premium BiS-quality; not a component recipe). */
  artifact?: boolean;
  /** Combat grants for Store grouping. Emblems / SPECIAL items omit this. */
  stats?: ItemStats;
}

/** Two-component crafting recipe owned by a set: `a` + `b` → `result` (item id). */
interface ItemRecipe {
  a: string;
  b: string;
  result: string;
}
