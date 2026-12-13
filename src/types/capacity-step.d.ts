/** One replayed action: verdict plus what is needed to explain / reroute a refusal. */
interface CapacityStep {
  verdict: CapacityVerdict;
  /** Unit that had no room (display name source). */
  unitId: string;
  /** Replacement HOLD line for a refused action. */
  hold: SuggestedAction | null;
  /** Completed item / emblem from the loot strip that a refused PLACE wanted to put on `unitId`. */
  loot: Equip | null;
}
