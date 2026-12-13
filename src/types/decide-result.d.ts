interface DecideResult {
  action: string;
  reasons: string[];
  eclipse: EclipsePlan;
  traits: TraitCountRow[];
  /** STRATEGY panel PLAY sub-items (unit id + short reason). Merged by the shared guidance finalizer. */
  play?: PlayEntry[];
  /** STRATEGY panel Unlock bullets; the finalizer drops every hint whose unit is already owned. */
  unlocks?: UnlockHint[];
}
