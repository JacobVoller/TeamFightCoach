/** Store strip ordering for a set (completed items, comps, specials, emblems). */
interface SetStoreOrders {
  items: string[];
  comps: string[];
  specialComps: string[];
  specialItems: string[];
  /** Emblem ids shown in the store strip for this set (may be empty). */
  emblems: string[];
}
