/** One unfinished Hyperpop BiS recipe still needing components. */
interface HyperpopMissingRecipe {
  unitId: string;
  itemId: string;
  slotIndex: number;
  fallback: boolean;
  a: string;
  b: string;
  remaining: CompBag;
}
