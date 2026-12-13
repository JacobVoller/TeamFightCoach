/** Registered plain-object strategy (passed to registerStrategy). */
interface StrategyDef{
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
  /** Optional strategy-owned component picks for GUIDANCE Components (left = most valuable). */
  preferredComponentIds?: (st: CoachState, limit?: number) => string[];
  /**
   * Optional: missing completed items per holder for the STRATEGY panel GUIDANCE (strategy holder priority order, already
   * filtered to exclude items the holder wears). Default: derived from itemPrio || rankOrder and UNIT[uid].ranked.
   */
  guidanceNeeds?: (st: CoachState) => GuidanceNeed[];
  artifacts?: ArtifactTip[];
  /** ORDER: lines hidden when hideOptionalOrderSteps is on (RegExp sources). */
  hideableOrderPatterns?: string[];
  /** ACTIONS lines hidden when hideOptionalOrderSteps is on (RegExp sources). */
  hideableActionPatterns?: string[];
  /** When true, ACTIONS lines render component references as icons only (display-only; text/aria keep names). */
  actionCompIconsOnly?: boolean;
  /** When true, unit names in the ORDER "Slam:" sub-lines render green/red by live ownership (display-only). */
  orderSlamUnitOwnership?: boolean;
  /**
   * When true, GameEngine records `CoachState.acquired[unitId] = stage` the first time a unit's stars go 0 → ≥1.
   * Opt-in: strategies without this flag never get the field written (state, saves and game files stay unchanged).
   */
  tracksAcquisition?: boolean;
  /**
   * Optional: augment ids from the active set catalog, highest priority first.
   * Presence enables the AUGMENTS rail icon / modal.
   */
  rankAugments?: (st: CoachState) => string[];
}
