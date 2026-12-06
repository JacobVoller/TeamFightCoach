interface DecideResult {
  action: string;
  reasons: string[];
  eclipse: EclipsePlan;
  traits: TraitCountRow[];
}