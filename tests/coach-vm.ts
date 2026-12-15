/** VM sandbox after loading out/ classic scripts (same globals as index.html). */
export interface CoachVm {
  gameData: { ITEM: Record<string, ItemDef>; [key: string]: unknown };
  coach: {
    state: {
      defaultState: () => CoachState;
      emptyStars: () => StarMap;
      emptyExtras: () => ExtrasMap;
      emptyComps: () => CompBag;
      emptyGear: () => GearTable;
      sanitizeGear: (raw: unknown, placedRaw?: unknown) => GearTable;
      sanitizeLoot: (raw: unknown) => Equip[];
      benchEquipOf: (id: unknown) => Equip | null;
      benchSectionOf: (eq: { id: string }) => BenchSection;
      benchAdd: (bench: BenchFields, eq: Equip) => BenchFields;
      normalizeBench: <T extends BenchFields>(st: T) => T;
      sanitizePlaced: (raw: unknown) => PlacedUnit[];
      starsFromPlaced: (placed: PlacedUnit[]) => StarMap;
      syncBoard: (st: CoachState, placed: PlacedUnit[]) => CoachState;
      eclOf: (st: CoachState) => EclipsePlan;
      xpCap: (level: number, cheapLevels?: boolean) => number;
      clampXp: (
        level: string | number | null | undefined,
        xp: string | number | null | undefined,
        cheapLevels?: boolean
      ) => number;
      xpToReach: (
        level: string | number | null | undefined,
        xp: string | number | null | undefined,
        target: string | number | null | undefined,
        cheapLevels?: boolean
      ) => number;
      goldToBuyXp: (xpAmount: number) => number;
      nextInterest: (gold: number) => number | null;
      num: (s: string | number | null | undefined, fallback: number) => number;
      stageGe: (a: string, b: string) => boolean;
      ownedIds: (stars: StarMap) => string[];
      missing3: (stars: StarMap, ids: string[]) => string | null;
      unitBg: (u: UnitDef) => string;
      traitTint: (hex: string) => string;
      sanitizeStars: (raw: unknown) => StarMap;
      sanitizeExtras: (raw: unknown) => ExtrasMap;
      sanitizeAcquired: (raw: unknown) => Record<string, string>;
      isolateRoster: (st: CoachState) => CoachState;
      [key: string]: unknown;
    };
    board: {
      boardCap: (st: CoachState | number) => number;
      areAdj: (a: PosCoord, b: PosCoord) => boolean;
      hexNeighbors: (r: number, c: number) => PosCoord[];
      firstEmpty: (placed: PlacedUnit[], prefer: PosCoord | null | undefined) => PosCoord | null;
      placeUnit: (placed: PlacedUnit[], id: string, pos: PosCoord, stars: number) => PlacedUnit[];
      moveOrSwap: (placed: PlacedUnit[], from: PosCoord, to: PosCoord) => PlacedUnit[];
      removeUnit: (placed: PlacedUnit[], id: string) => PlacedUnit[];
      colsCentered: (n: number) => number[];
      colsCenterFirst: (n: number) => number[];
      anchorMid: (ids: string[], anchor: string) => string[];
      sortByStars: (
        ids: string[],
        byId: Record<string, PlacedUnit | undefined>,
        preferred: string[]
      ) => string[];
      ownedPlacedPool: (st: CoachState, placed: PlacedUnit[]) => PlacedUnit[];
      autoPlace: (
        placed: PlacedUnit[],
        id: string,
        stars: number,
        st: CoachState | null | undefined
      ) => PlacedUnit[];
      fillEmptyFromSuggest: (placed: PlacedUnit[], st: CoachState) => PlacedUnit[];
      migratePlaced: (
        stars: StarMap,
        eclipse: EclipsePlan,
        st: Partial<CoachState> | null | undefined
      ) => PlacedUnit[];
      tacticianCount: (st: CoachState) => number;
      [key: string]: unknown;
    };
    gear: {
      worn: (st: HasGear | null | undefined, id: string) => Equip[];
      gearSlots: (st: HasGear | null | undefined, id: string) => (Equip | null)[];
      holdsTg: (st: HasGear | null | undefined, id: string) => boolean;
      freeSlots: (st: HasGear | null | undefined, id: string) => number;
      isEquip: (x: unknown) => x is Equip;
      heldOf: (p: { items?: unknown }) => Equip[];
      isArtifactItem: (id: string | null | undefined) => boolean;
      itemEquipRank: (uid: string, iid: string) => number;
      artifactBisCredit: (st: HasGear | null | undefined, id: string) => number;
      remainingBisNeed: (st: HasGear | null | undefined, id: string, limit?: number) => string[];
      [key: string]: unknown;
    };
    craft: {
      pairItem: (a: string | null | undefined, b: string | null | undefined, setId?: string) => ItemDef | undefined;
      recipeOf: (itemOrId: ItemDef | string | null | undefined, setId?: string) => ItemRecipe | null;
      canMake: (pool: CompBag, a: string | null | undefined, b: string | null | undefined) => boolean;
      holdRecipeLine: (aId: string, bId: string, itemId: string) => string;
      needPairLine: (heldIds: string[], pickIds: string[]) => string;
      preferredComponentIds: (st: CoachState, strat: StrategyDef | null | undefined, limit?: number) => string[];
      sharedPreferredComponentIds: (st: CoachState, strat: StrategyDef | null | undefined, limit?: number) => string[];
      compFull: (id: string | null | undefined) => string;
      craftLine: (item: ItemDef, unitName: string, swapPrefix: string | null | undefined) => string;
      take: (pool: CompBag, a: string, b: string) => void;
      craftResult: (
        st: CoachState,
        item: ItemDef | null | undefined,
        unitId: string | null | undefined,
        offId: string | null | undefined
      ) => CraftResult | null;
      placeCompResult: (
        st: CoachState,
        compId: string | null | undefined,
        unitId: string | null | undefined
      ) => PlaceCompResult | null;
      lex: (text: string) => LexToken[];
      pickWornCraftPair: (
        st: CoachState,
        unitId: string | null | undefined,
        incomingId: string | null | undefined,
        excludeSlot: number | null | undefined
      ) => WornCraftPick | null;
      craftWornIncomingResult: (
        st: CoachState,
        unitId: string | null | undefined,
        incomingId: string | null | undefined,
        excludeSlot: number | null | undefined
      ) => WornCraftResult | null;
      isWordChar: (ch: string | undefined) => boolean;
      [key: string]: unknown;
    };
    sets: {
      findSet: (id: string) => SetDef | null | undefined;
      allSets: () => SetDef[];
      strategiesForSet: (setId: string) => StrategyDef[];
      resolveSetAndStrategy: (setId: string, strategyId: string) => { set: string; strategy: string };
      migrateLegacyStrategyId: (raw: string) => { set: string; strategy: string } | null;
      applyActiveFromState: (st: Pick<CoachState, "set" | "strategy">) => void;
      registerSet: (def: Omit<SetDef, "strategies" | "units" | "traits" | "store" | "recipes" | "augments"> & {
        strategies?: StrategyDef[];
        units?: UnitDef[];
        traits?: SetTraitDef[];
        store?: SetStoreOrders;
        recipes?: ItemRecipe[];
        augments?: AugmentDef[];
      }) => void;
      registerStrategy: (setId: string, def: StrategyDef) => void;
      setActiveSet: (id: string) => SetDef | null;
      setActiveStrategy: (id: string) => StrategyDef | null;
      activeSet: () => SetDef | null;
      activeStrategy: () => StrategyDef | null;
      latestSet: () => SetDef | null;
      activeUnits: () => UnitDef[];
      allKnownUnits: () => UnitDef[];
      activeTraits: () => SetTraitDef[];
      activeTraitColors: () => Record<string, string>;
      traitUnitIds: (name: string) => string[];
      activeStoreOrders: () => SetStoreOrders;
      activeRecipes: () => ItemRecipe[];
      recipesForSet: (setId: string) => ItemRecipe[];
      activeItems: () => ItemDef[];
      setHasItem: (setDef: SetDef | null | undefined, itemId: string) => boolean;
      emptyDecide: () => DecideResult;
      emptyPlacement: () => PlacementNotes;
      emptyBuilds: () => SuggestBuildsResult;
      decide: (st: CoachState) => DecideResult;
      suggestBuilds: (st: CoachState, eclipse: EclipsePlan) => SuggestBuildsResult;
      itemNotes: (st: CoachState, eclipse?: EclipsePlan) => CoachNote[];
      placementNotes: (placed: PlacedUnit[], st: CoachState | number) => PlacementNotes;
      suggestedActions: (
        st: CoachState,
        focus: DecideResult,
        spots: PlacementNotes,
        mistakes: CoachNote[],
        built: SuggestBuildsResult
      ) => SuggestedAction[];
      suggestPositions: (placed: PlacedUnit[], st: CoachState | null | undefined) => PlacedUnit[];
      hasLunarEmblem: (st: CoachState) => boolean;
      eclipsePlan: (
        owned: string[],
        spat: number,
        tear: number,
        stage: string,
        emblemWorn: boolean
      ) => EclipsePlan;
      itemDest: (
        it: ItemDef | null | undefined,
        fromId: string | null,
        st: CoachState,
        eclipse: EclipsePlan,
        claimed: ClaimMap
      ) => string | null;
      [key: string]: unknown;
    };
  };
  UNIT: Record<string, UnitDef>;
  pairItem: (a: string | null | undefined, b: string | null | undefined, setId?: string) => ItemDef | undefined;
  recipeOf: (itemOrId: ItemDef | string | null | undefined, setId?: string) => ItemRecipe | null;
  baseRecipes: () => ItemRecipe[];
  activeRecipes: () => ItemRecipe[];
  recipesForSet: (setId: string) => ItemRecipe[];
  activeItems: () => ItemDef[];
  setHasItem: (setDef: SetDef | null | undefined, itemId: string) => boolean;
  holdRecipeLine: (aId: string, bId: string, itemId: string) => string;
  needPairLine: (heldIds: string[], pickIds: string[]) => string;
  preferredComponentIds: (st: CoachState, strat: StrategyDef | null | undefined, limit?: number) => string[];
  lex: (text: string) => LexToken[];
  take: (pool: CompBag, a: string, b: string) => void;
  craftLine: (item: ItemDef, unitName: string, swapPrefix: string | null | undefined) => string;
  craftResult: (
    st: CoachState,
    item: ItemDef | null | undefined,
    unitId: string | null | undefined,
    offId: string | null | undefined
  ) => CraftResult | null;
  placeCompResult: (
    st: CoachState,
    compId: string | null | undefined,
    unitId: string | null | undefined
  ) => PlaceCompResult | null;
  pickWornCraftPair: (
    st: CoachState,
    unitId: string | null | undefined,
    incomingId: string | null | undefined,
    excludeSlot: number | null | undefined
  ) => WornCraftPick | null;
  craftWornIncomingResult: (
    st: CoachState,
    unitId: string | null | undefined,
    incomingId: string | null | undefined,
    excludeSlot: number | null | undefined
  ) => WornCraftResult | null;
  isWordChar: (ch: string | undefined) => boolean;
  xpToReach: (
    level: string | number | null | undefined,
    xp: string | number | null | undefined,
    target: string | number | null | undefined,
    cheapLevels?: boolean
  ) => number;
  goldToBuyXp: (xpAmount: number) => number;
  nextInterest: (gold: number) => number | null;
  boardCap: (st: CoachState | number) => number;
  areAdj: (a: PosCoord, b: PosCoord) => boolean;
  hexNeighbors: (r: number, c: number) => PosCoord[];
  firstEmpty: (placed: PlacedUnit[], prefer: PosCoord | null | undefined) => PosCoord | null;
  removeUnit: (placed: PlacedUnit[], id: string) => PlacedUnit[];
  colsCentered: (n: number) => number[];
  colsCenterFirst: (n: number) => number[];
  anchorMid: (ids: string[], anchor: string) => string[];
  ownedPlacedPool: (st: CoachState, placed: PlacedUnit[]) => PlacedUnit[];
  autoPlace: (
    placed: PlacedUnit[],
    id: string,
    stars: number,
    st: CoachState | null | undefined
  ) => PlacedUnit[];
  fillEmptyFromSuggest: (placed: PlacedUnit[], st: CoachState) => PlacedUnit[];
  migratePlaced: (
    stars: StarMap,
    eclipse: EclipsePlan,
    st: Partial<CoachState> | null | undefined
  ) => PlacedUnit[];
  tacticianCount: (st: CoachState) => number;
  stageGe: (a: string, b: string) => boolean;
  num: (s: string | number | null | undefined, fallback: number) => number;
  unitBg: (u: UnitDef) => string;
  missing3: (stars: StarMap, ids: string[]) => string | null;
  ownedIds: (stars: StarMap) => string[];
  xpCap: (level: number, cheapLevels?: boolean) => number;
  clampXp: (
    level: string | number | null | undefined,
    xp: string | number | null | undefined,
    cheapLevels?: boolean
  ) => number;
  sanitizePlaced: (raw: unknown) => PlacedUnit[];
  sanitizeGear: (raw: unknown, placedRaw?: unknown) => GearTable;
  sanitizeLoot: (raw: unknown) => Equip[];
  starsFromPlaced: (placed: PlacedUnit[]) => StarMap;
  syncBoard: (st: CoachState, placed: PlacedUnit[]) => CoachState;
  eclOf: (st: CoachState) => EclipsePlan;
  holdsTg: (st: HasGear | null | undefined, id: string) => boolean;
  freeSlots: (st: HasGear | null | undefined, id: string) => number;
  isEquip: (x: unknown) => x is Equip;
  heldOf: (p: { items?: unknown }) => Equip[];
  emptyStars: () => StarMap;
  emptyExtras: () => ExtrasMap;
  emptyComps: () => CompBag;
  emptyGear: () => GearTable;
  defaultState: () => CoachState;
  sanitizeExtras: (raw: unknown) => ExtrasMap;
  saveLine?: unknown;
  buyXpLine?: unknown;
  set19HyperpopRerollStrategy: StrategyDef & {
    saveLine?: (gold: number, floor: number) => string | null;
    buyXpLine?: (st: CoachState, target: number, opts?: BuyXpOpts) => string | null;
    itemNotes?: (st: CoachState) => CoachNote[];
    suggestedActions?: (
      st: CoachState,
      focus: DecideResult,
      spots: PlacementNotes,
      mistakes: CoachNote[],
      built: SuggestBuildsResult
    ) => SuggestedAction[];
    [key: string]: unknown;
  };
  set19IonicStrategy: StrategyDef & { [key: string]: unknown };
  set19JhinStrategy: StrategyDef & { [key: string]: unknown };
  set19KdaStrategy: {
    kdaStarLevels: (st: CoachState) => number;
    [key: string]: unknown;
  };
  set19Catalog: {
    kda: string[];
    traits: Array<{ name: string; ids: string[] }>;
    units: UnitDef[];
  };
  StrategyBase: new () => Strategy;
  coachView: {
    esc: (s: string) => string;
    sprite: (kind: string, index: number, size: number, alt: string, fluid?: boolean) => string;
    unitIcon: (index: number, size: number, alt: string, fluid?: boolean) => string;
    unitPortrait: (u: UnitDef | null | undefined, size: number, fluid?: boolean) => string;
    actionSection: (text: string) => "strategy" | "actions" | "order";
    movesInDisplayOrder: (actions: SuggestedAction[]) => MoveAction[];
    compIcon: (index: number, size: number, alt: string, fluid?: boolean) => string;
    itemIcon: (index: number, size: number, alt: string, fluid?: boolean) => string;
    compMark: (c: CompDef | null | undefined, size: number, fluid?: boolean) => string;
    emblemMark: (it: ItemDef, size: number, fluid?: boolean) => string;
    heldIcon: (eq: Equip, size: number, fluid?: boolean) => string;
    unitOwnClass: (id: string) => string;
    markPlayList: (tokens: LexToken[], leadingPlay: boolean) => void;
    richLine: (text: string, size: number | null | undefined, leadingPlay?: boolean) => string;
    entityIconOnly: (tok: { kind: "comp" | "item"; id: string; label: string }, size: number) => string;
    holdRecipeIcons: (rest: string, size: number | null | undefined) => string | null;
    guidanceIcons: (kind: "comp" | "item", ids: string[], size: number | null | undefined) => string;
    structuredBullet: (text: string, size: number | null | undefined, whyHtml: string) => string | null;
    buildListIcons: (rest: string, size: number | null | undefined) => string | null;
    actionRichLine: (text: string, size: number | null | undefined, why: string | null | undefined) => string;
    actionLabel: (a: SuggestedAction | null | undefined) => string;
    storeItemGroup: (it: ItemDef | null | undefined) => StoreItemGroup;
    groupStoreItems: (items: ItemDef[]) => Record<StoreItemGroup, ItemDef[]>;
    setSelect: () => string;
    strategySelect: () => string;
    hexGeom: () => HexGeom;
    hexLetterOf: (u: UnitDef) => string;
    hexLetterColor: (u: UnitDef) => string;
    hexLetterCqw: (letter: string, boxPx: number, hexR: number) => string;
    renderHexBoard: (placed: PlacedUnit[], bad: Record<string, boolean>) => string;
    renderRanks: () => string;
    renderCraftGrid: () => string;
    page: (placed: PlacedUnit[], focus: DecideResult, spots: PlacementNotes, actions: SuggestedAction[]) => string;
    [key: string]: unknown;
  };
  coachApp?: {
    st: CoachState;
    pendingCraftApply?: BuildRow[];
    pendingActionApply?: MoveAction[];
    pick?: PosCoord | null;
    moving?: boolean;
    dragOver?: PosCoord | null;
    dragging?: PosCoord | null;
    recipe?: string | null;
    folded?: FoldState;
    refTab?: string | null;
    applyMoveAction?: (move: MoveAction | null | undefined) => void;
    render?: () => void;
    persist?: () => void;
    setSt?: (next: CoachState | ((prev: CoachState) => CoachState)) => void;
    [key: string]: unknown;
  };
  SHEETS: SpriteSheets;
  COMPS: CompDef[];
  ITEMS: ItemDef[];
  ITEM: Record<string, ItemDef>;
  gameStateFactory: GameStateFactory;
  gameEngine: GameEngine;
  resolveStrategy: (setId: SetId, strategyId: StrategyId | "" | null | undefined) => IStrategy;
  strategiesForSetId: (setId: SetId) => IStrategy[];
  findSetAdapter: (setId: SetId) => ISet | null;
  coachFormatter: CoachFormatter;
  guidance: StrategyGuidance;
  hyperpopComponentPicksPolicy: {
    rank: (st: CoachState) => HyperpopComponentPicksResult;
    countedHolders: (st: CoachState) => string[];
    holderWeight: (holders: string[], uid: string) => number;
    preferredComponentIds: (st: CoachState, limit?: number) => string[];
  };
  [key: string]: unknown;
}
