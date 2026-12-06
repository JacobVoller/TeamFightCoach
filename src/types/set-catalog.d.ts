/** Contract for set catalog modules under sets/N/set.ts (register via registerSet). */
interface SetCatalog{
  readonly id: string;
  readonly number: number;
  readonly name: string;
  readonly units: UnitDef[];
  readonly traits: SetTraitDef[];
  readonly store: SetStoreOrders;
  readonly recipes: ItemRecipe[];
  /** Augment catalog for this set (may be empty). */
  readonly augments: AugmentDef[];
  register(): void;
}
