interface DecideResult {
  action: string;
  reasons: string[];
  eclipse: EclipsePlan;
  traits: TraitCountRow[];
}

interface PlacementNotes {
  notes: string[];
  bad: Record<string, boolean>;
}
