interface BuyXpOpts {
  noRoll?: boolean;
  spendAll?: boolean;
}

interface ArtifactTip {
  name: string;
  icon: string;
  holder: string;
  note: string;
}

/** Registered plain-object strategy (passed to registerStrategy). */
interface StrategyDef {
  id: string;
  name: string;
  rankOrder: string[];
  pivotPrio?: string[];
  itemPrio?: string[];
  star3?: string[];
  front?: string[];
  tankIds?: string[];
  carryIds?: string[];
  backLunar?: string[];
  posFront?: PosMap;
  posStd?: PosMap;
  posDbl?: PosMap;
  targetTraits?: TargetTrait[];
  decide: (st: CoachState) => DecideResult;
  suggestBuilds: (st: CoachState, eclipse: EclipsePlan) => SuggestBuildsResult;
  placementNotes: (placed: PlacedUnit[], st: CoachState | number) => PlacementNotes;
  itemNotes: (st: CoachState) => CoachNote[];
  suggestedActions: (
    st: CoachState,
    focus: DecideResult,
    spots: PlacementNotes,
    mistakes: CoachNote[],
    built: SuggestBuildsResult
  ) => SuggestedAction[];
  suggestPositions: (placed: PlacedUnit[], st: CoachState | null | undefined) => PlacedUnit[];
  eclipsePlan: (owned: string[], spat: number, tear: number, stage: string, emblemWorn: boolean) => EclipsePlan;
  hasLunarEmblem: (st: CoachState) => boolean;
  relocateDest: (
    st: CoachState,
    it: ItemDef | null | undefined,
    fromId: string | null,
    eclipse: EclipsePlan,
    claimed: ClaimMap
  ) => string | null;
  itemDest?: (
    it: ItemDef | null | undefined,
    fromId: string | null,
    st: CoachState,
    eclipse: EclipsePlan,
    claimed: ClaimMap
  ) => string | null;
  saveLine?: (gold: number, floor: number) => string | null;
  buyXpLine?: (st: CoachState, target: number, opts?: BuyXpOpts) => string | null;
  artifacts?: ArtifactTip[];
}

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
  toDefinition(): StrategyDef;
}
