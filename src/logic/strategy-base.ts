/* StrategyBase — default no-op strategy + toDefinition(). */
class StrategyBase implements Strategy {
  id = "";
  name = "";
  rankOrder: string[] = [];
  decide(_st: CoachState): DecideResult {
    return { action: "", reasons: [], eclipse: null, traits: [] };
  }
  suggestBuilds(_st: CoachState, _eclipse: EclipsePlan): SuggestBuildsResult {
    return { builds: [], places: [], pickLine: null };
  }
  placementNotes(_placed: PlacedUnit[], _st: CoachState | number): PlacementNotes {
    return { notes: [], bad: {} };
  }
  itemNotes(_st: CoachState): CoachNote[] {
    return [];
  }
  suggestedActions(
    _st: CoachState,
    _focus: DecideResult,
    _spots: PlacementNotes,
    _mistakes: CoachNote[],
    _built: SuggestBuildsResult
  ): SuggestedAction[] {
    return [];
  }
  suggestPositions(placed: PlacedUnit[], _st: CoachState | null | undefined): PlacedUnit[] {
    return (placed || []).slice();
  }
  eclipsePlan(
    _owned: string[],
    _spat: number,
    _tear: number,
    _stage: string,
    _emblemWorn: boolean
  ): EclipsePlan {
    return null;
  }
  hasLunarEmblem(_st: CoachState): boolean {
    return false;
  }
  relocateDest(
    _st: CoachState,
    _it: ItemDef | null | undefined,
    _fromId: string | null,
    _eclipse: EclipsePlan,
    _claimed: ClaimMap
  ): string | null {
    return null;
  }
  itemDest(
    _it: ItemDef | null | undefined,
    _fromId: string | null,
    _st: CoachState,
    _eclipse: EclipsePlan,
    _claimed: ClaimMap
  ): string | null {
    return null;
  }
  toDefinition(): StrategyDef {
    const self = this as StrategyBase & Partial<Strategy>;
    const def: StrategyDef = {
      id: self.id,
      name: self.name,
      rankOrder: self.rankOrder,
      decide: (st) => self.decide(st),
      suggestBuilds: (st, eclipse) => self.suggestBuilds(st, eclipse),
      placementNotes: (placed, st) => self.placementNotes(placed, st),
      itemNotes: (st) => self.itemNotes(st),
      suggestedActions: (st, focus, spots, mistakes, built) => self.suggestedActions(st, focus, spots, mistakes, built),
      suggestPositions: (placed, st) => self.suggestPositions(placed, st),
      eclipsePlan: (owned, spat, tear, stage, emblemWorn) => self.eclipsePlan(owned, spat, tear, stage, emblemWorn),
      hasLunarEmblem: (st) => self.hasLunarEmblem(st),
      relocateDest: (st, it, fromId, eclipse, claimed) => self.relocateDest(st, it, fromId, eclipse, claimed),
      itemDest: (it, fromId, st, eclipse, claimed) => self.itemDest(it, fromId, st, eclipse, claimed)
    };

    // Optional GUIDANCE hook: only strategies that implement it carry it (the shared default covers the rest).
    if (typeof self.guidanceNeeds === "function")
      def.guidanceNeeds = (st) => self.guidanceNeeds!(st);

    return def;
  }
}
