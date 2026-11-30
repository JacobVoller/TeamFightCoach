interface UnitDef {
  id: string;
  name: string;
  cost: number;
  traits: string[];
  ranked: string[];
  sprite: number;
  /** Missing set art — render monogram instead of units.png (Set 19 Hyperpop until a set sheet lands). */
  fallback?: boolean;
}
