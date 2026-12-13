/** One missing completed item for one holder (STRATEGY panel GUIDANCE). tier 0 = core BiS, tier 1 = fallback. */
interface GuidanceNeed {
  unitId: string;
  itemId: string;
  tier: 0 | 1;
}
