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
}

/** Two-component crafting recipe owned by a set: `a` + `b` → `result` (item id). */
interface ItemRecipe {
  a: string;
  b: string;
  result: string;
}
