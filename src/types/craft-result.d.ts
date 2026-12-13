interface CraftResult {
  comps: CompBag;
  gear: GearTable;
  lootAdd: Equip | null;
  /** Worn components the craft strips off units (target's own or any other unit), in the order they were taken. */
  taken: CraftTake[];
}
