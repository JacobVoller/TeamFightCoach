/** Class-side strategy contract (StrategyBase + concrete strategies). */
interface Strategy {
  id: string;
  name: string;
  rankOrder: string[];
  decide(st: CoachState): DecideResult;
  suggestBuilds(st: CoachState, eclipse: EclipsePlan): SuggestBuildsResult;
  placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes;
  itemNotes(st: CoachState): CoachNote[];
  suggestedActions(
    st: CoachState,
    focus: DecideResult,
    spots: PlacementNotes,
    mistakes: CoachNote[],
    built: SuggestBuildsResult
  ): SuggestedAction[];
  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[];
  eclipsePlan(owned: string[], spat: number, tear: number, stage: string, emblemWorn: boolean): EclipsePlan;
  hasLunarEmblem(st: CoachState): boolean;
  relocateDest(
    st: CoachState,
    it: ItemDef | null | undefined,
    fromId: string | null,
    eclipse: EclipsePlan,
    claimed: ClaimMap
  ): string | null;
  itemDest?(
    it: ItemDef | null | undefined,
    fromId: string | null,
    st: CoachState,
    eclipse: EclipsePlan,
    claimed: ClaimMap
  ): string | null;
  saveLine?(gold: number, floor: number): string | null;
  buyXpLine?(st: CoachState, target: number, opts?: BuyXpOpts): string | null;
  /** Optional: strategy-owned component picks for GUIDANCE Components. */
  preferredComponentIds?(st: CoachState, limit?: number): string[];
  /** Optional: missing completed items per holder for the STRATEGY panel GUIDANCE (see StrategyDef.guidanceNeeds). */
  guidanceNeeds?(st: CoachState): GuidanceNeed[];
  /** Optional: augment ids from the set catalog, highest priority first. */
  rankAugments?(st: CoachState): string[];
  toDefinition(): StrategyDef;
}