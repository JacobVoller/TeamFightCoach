interface UnitDef {
  id: string;
  name: string;
  cost: number;
  traits: string[];
  ranked: string[];
  sprite: number;
  /** Attack range in hexes (Set 19 roster only; optional so other sets are unaffected). */
  range?: number;
  /** Missing set art — render monogram instead of units.png. */
  fallback?: boolean;
}
