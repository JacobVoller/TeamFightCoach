/*
 * Cross-file globals. Top-level functions are thin facades over `coach`
 * (`coach.state`, `coach.board`, `coach.gear`, `coach.craft`, `coach.sets`).
 * Value globals (COMPS, ITEMS, UNIT, …) alias fields on `gameData`.
 * GAME_DATA_COMPS / GAME_DATA_ITEMS come from out/data/*.js (compiled from data/*.yaml).
 */
declare var GAME_DATA_COMPS: CompDef[];
declare var GAME_DATA_ITEMS: ItemDef[];

declare var ITEM_RANK_NONE: number;
declare var BOARD_PRIO_NONE: number;
declare var HOLDER_SCORE_RANKED_BASE: number;
declare var HOLDER_SCORE_PRIO_STEP: number;
declare var HOLDER_SCORE_STAR_STEP: number;
declare var HOLDER_SCORE_UNRANKED: number;
declare function hideOptionalOrderSnapshotKey(): string;
declare function readHideOptionalOrderFromSnapshot(
  raw: Record<string, unknown>,
  prev: boolean
): boolean;
declare var HOLDER_SCORE_NEUTRAL: number;
declare var HOLDER_SCORE_WRONG_ROLE: number;
declare var GOLD_INTEREST: number;
declare var GOLD_ROLL_FLOOR: number;
declare var GOLD_SAVE_MID: number;
declare var GOLD_SAVE_LOW: number;
declare var HP_FULL: number;
declare var HP_CRITICAL: number;
declare var HP_SOFT: number;
declare var HP_LATE_CUT: number;
declare var HP_MID: number;
declare var HP_ALLIN_CUT: number;
declare var BOARD_CAP_HINT: number;
declare var TIP_SCORE_BASE: number;
declare var ITEM_PRIO_FALLBACK: number;
declare var EXTRAS_SCORE_SHOP: number;
declare var EXTRAS_SCORE_BASE: number;
declare var CRAFT_SCORE_NONE: number;
declare var LOOT_CAP: number;
declare var COMP_BENCH_CAP: number;
declare var BYTE_MASK: number;
declare var RGB_RED_SHIFT: number;
declare var HP_STAGE_BUMP_MS: number;
declare var REFORGE_SCORE_JUNK_COMP: number;
declare var REFORGE_SCORE_WRONG_ROLE: number;
declare var REFORGE_SCORE_STUCK: number;
declare var REFORGE_SCORE_OFF_PLAN: number;
declare var REFORGE_SCORE_DUPE: number;
declare var COMP_HOLDER_SCORE_NONE: number;
declare var COMP_HOLDER_PRIO_WEIGHT: number;
declare var COMP_HOLDER_BIS_WEIGHT: number;
declare var COMP_HOLDER_TIE_WEIGHT: number;
declare var COMP_HOLDER_TIE_FALLBACK: number;
declare var BOARD_SLOT_MISSING: number;
declare var DEST_RANK_SCORE_WEIGHT: number;
declare var DEST_RANK_TIE_WEIGHT: number;
declare var DEST_RANK_TIE_FALLBACK: number;
declare var STAGE_MIN: number;
declare var STAGE_MAX: number;
declare var ROUND_MIN: number;
declare var ROUND_MAX: number;
declare var ROUND_CAROUSEL: number;
declare var ROUND_SPECIAL: number;
declare var ROUND_LAST_PLAYABLE: number;
declare var INTEREST_GOLD_PER: number;
declare var INTEREST_GOLD_MAX: number;
declare var STAGE_BUMP_GUARD: number;
declare var LEVEL_MIN: number;
declare var LEVEL_MAX: number;
declare var XP_PER_ROUND: number;
declare var PLAYERS_MIN: number;
declare var PLAYERS_MAX: number;
declare var GEAR_SLOT_MAX: number;
declare var PARSE_INT_RADIX: number;

declare function emptyStars(): StarMap;
declare function emptyExtras(): ExtrasMap;
declare function emptyComps(): CompBag;
declare function emptyGear(): GearTable;
declare function defaultState(): CoachState;
declare function sanitizeLoot(raw: unknown): Equip[];
declare function benchEquipOf(id: unknown): Equip | null;
declare function benchSectionOf(eq: { id: string }): BenchSection;
declare function benchAdd(bench: BenchFields, eq: Equip): BenchFields;
declare function normalizeBench<T extends BenchFields>(st: T): T;
declare function xpCap(level: number, cheapLevels?: boolean): number;
declare function clampXp(level: string | number | null | undefined, xp: string | number | null | undefined, cheapLevels?: boolean): number;
declare function xpToReach(level: string | number | null | undefined, xp: string | number | null | undefined, target: string | number | null | undefined, cheapLevels?: boolean): number;
declare function goldToBuyXp(xpAmount: number): number;
declare function isEquip(x: unknown): x is Equip;
declare function heldOf(p: { items?: unknown }): Equip[];
declare function gearSlots(st: HasGear | null | undefined, id: string): (Equip | null)[];
declare function worn(st: HasGear | null | undefined, id: string): Equip[];
declare function sanitizeGear(raw: unknown, placedRaw?: unknown): GearTable;
declare function sanitizePlaced(raw: unknown): PlacedUnit[];
declare function starsFromPlaced(placed: PlacedUnit[]): StarMap;
declare function syncBoard(st: CoachState, placed: PlacedUnit[]): CoachState;
declare function eclOf(st: CoachState): EclipsePlan;
declare function hexNeighbors(r: number, c: number): PosCoord[];
declare function areAdj(a: PosCoord, b: PosCoord): boolean;
declare function firstEmpty(placed: PlacedUnit[], prefer: PosCoord | null | undefined): PosCoord | null;
declare function placeUnit(placed: PlacedUnit[], id: string, pos: PosCoord, stars: number): PlacedUnit[];
declare function moveOrSwap(placed: PlacedUnit[], from: PosCoord, to: PosCoord): PlacedUnit[];
declare function removeUnit(placed: PlacedUnit[], id: string): PlacedUnit[];
declare function colsCentered(n: number): number[];
declare function anchorMid(ids: string[], anchor: string): string[];
declare function sortByStars(ids: string[], byId: Record<string, PlacedUnit | undefined>, preferred: string[]): string[];
declare function colsCenterFirst(n: number): number[];
declare function ownedPlacedPool(st: CoachState, placed: PlacedUnit[]): PlacedUnit[];
declare function autoPlace(placed: PlacedUnit[], id: string, stars: number, st: CoachState | null | undefined): PlacedUnit[];
declare function fillEmptyFromSuggest(placed: PlacedUnit[], st: CoachState): PlacedUnit[];
declare function migratePlaced(stars: StarMap, eclipse: EclipsePlan, st: Partial<CoachState> | null | undefined): PlacedUnit[];
declare function tacticianCount(st: CoachState): number;
declare function boardCap(st: CoachState | number): number;
declare function compFull(id: string | null | undefined): string;
declare function craftLine(item: ItemDef, unitName: string, swapPrefix: string | null | undefined): string;
declare function holdRecipeLine(aId: string, bId: string, itemId: string): string;
declare function needPairLine(heldIds: string[], pickIds: string[]): string;
declare function preferredComponentIds(st: CoachState, strat: StrategyDef | null | undefined, limit?: number): string[];
declare function preferredComponentsLine(st: CoachState, strat: StrategyDef | null | undefined): string | null;
declare function holdsTg(st: HasGear | null | undefined, id: string): boolean;
declare function freeSlots(st: HasGear | null | undefined, id: string): number;
declare function wantsBisItem(st: HasGear | null | undefined, unitId: string, itemId: string): boolean;
declare function isArtifactItem(id: string | null | undefined): boolean;
declare function itemEquipRank(uid: string, iid: string): number;
declare function artifactBisCredit(st: HasGear | null | undefined, id: string): number;
declare function remainingBisNeed(st: HasGear | null | undefined, id: string, limit?: number): string[];
declare function unitBg(u: UnitDef): string;
declare function num(s: string | number | null | undefined, fallback: number): number;
declare function stageGe(a: string, b: string): boolean;
declare function ownedIds(stars: StarMap): string[];
declare function nextInterest(gold: number): number | null;
declare function missing3(stars: StarMap, ids: string[]): string | null;
declare function canMake(pool: CompBag, a: string | null | undefined, b: string | null | undefined): boolean;
declare function take(pool: CompBag, a: string, b: string): void;
declare function craftResult(st: CoachState, item: ItemDef | null | undefined, unitId: string | null | undefined, offId: string | null | undefined): CraftResult | null;
declare function lex(text: string): LexToken[];
declare function placeCompResult(st: CoachState, compId: string | null | undefined, unitId: string | null | undefined): PlaceCompResult | null;
declare function pairItem(a: string | null | undefined, b: string | null | undefined, setId?: string): ItemDef | undefined;
declare function recipeOf(itemOrId: ItemDef | string | null | undefined, setId?: string): ItemRecipe | null;
declare function baseRecipes(): ItemRecipe[];
declare function pickWornCraftPair(st: CoachState, unitId: string | null | undefined, incomingId: string | null | undefined, excludeSlot: number | null | undefined): WornCraftPick | null;
declare function craftWornIncomingResult(st: CoachState, unitId: string | null | undefined, incomingId: string | null | undefined, excludeSlot: number | null | undefined): WornCraftResult | null;
declare function allKnownUnits(): UnitDef[];
declare function activeUnits(): UnitDef[];
declare function activeTraits(): SetTraitDef[];
declare function activeTraitColors(): Record<string, string>;
declare function traitUnitIds(name: string): string[];
declare function activeStoreOrders(): SetStoreOrders;
declare function activeRecipes(): ItemRecipe[];
declare function recipesForSet(setId: string): ItemRecipe[];
declare function activeItems(): ItemDef[];
declare function setHasItem(setDef: SetDef | null | undefined, itemId: string): boolean;
declare function registerSet(def: Omit<SetDef, "strategies" | "units" | "traits" | "store" | "recipes" | "augments"> & {
  strategies?: StrategyDef[];
  units?: UnitDef[];
  traits?: SetTraitDef[];
  store?: SetStoreOrders;
  recipes?: ItemRecipe[];
  augments?: AugmentDef[];
}): void;
declare function registerStrategy(setId: string, def: StrategyDef): void;
declare function setActiveSet(id: string): SetDef | null;
declare function setActiveStrategy(id: string): StrategyDef | null;
declare function activeSet(): SetDef | null;
declare function activeStrategy(): StrategyDef | null;
declare function latestSet(): SetDef | null;
declare function strategiesForSet(setId: string): StrategyDef[];
declare function allSets(): SetDef[];
declare function resolveSetAndStrategy(setId: string, strategyId: string): { set: string; strategy: string };
declare function applyActiveFromState(st: Pick<CoachState, "set" | "strategy">): void;
declare function sanitizeStars(raw: unknown): StarMap;
declare function sanitizeExtras(raw: unknown): ExtrasMap;
declare function sanitizeAcquired(raw: unknown): Record<string, string>;
declare function isolateRoster(st: CoachState): CoachState;
declare function suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[];
declare function placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes;
declare function itemNotes(st: CoachState): CoachNote[];
declare function decide(st: CoachState): DecideResult;
declare function suggestBuilds(st: CoachState, eclipse: EclipsePlan): SuggestBuildsResult;
declare function suggestedActions(st: CoachState, focus: DecideResult, spots: PlacementNotes, mistakes: CoachNote[], built: SuggestBuildsResult): SuggestedAction[];
declare function eclipsePlan(owned: string[], spat: number, tear: number, stage: string, emblemWorn: boolean): EclipsePlan;
declare function hasLunarEmblem(st: CoachState): boolean;
declare function relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null;
declare function itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, eclipse: EclipsePlan, claimed: ClaimMap): string | null;

declare function isPreferredComponentsTip(text: string): boolean;
declare function inferReasonFromSuggested(
  a: SuggestedAction,
  kind: RecommendedActionKind
): {
  reasonCode: string;
  params: Record<string, string | number | boolean | null>;
  whyCode?: string;
  whyParams?: Record<string, string | number | boolean | null>;
};
declare function formatRecommendedActionText(a: RecommendedAction): string;
declare function formatWhy(a: RecommendedAction): string | undefined;
declare function proseReasonCodeForText(text: string): string | null;
declare function formatProseCopy(code: string): string;

declare var coachFormatter: CoachFormatter;
declare var hyperpopComponentPicksPolicy: HyperpopComponentPicksPolicy;

declare var gameStateFactory: GameStateFactory;
declare var gameEngine: GameEngine;
declare function findSetAdapter(setId: SetId): ISet | null;
declare function strategiesForSetId(setId: SetId): IStrategy[];
declare function resolveStrategy(setId: SetId, strategyId: StrategyId | "" | null | undefined): IStrategy;
declare function registerStrategyInstance(
  strategyId: StrategyId,
  factory: (setId: SetId, def: StrategyDef) => IStrategy
): void;
declare function policyInterestGold(gold: number): number;
