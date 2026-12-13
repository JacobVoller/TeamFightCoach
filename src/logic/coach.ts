/* TeamFightCoach root + global facades for classic scripts. */
class TeamFightCoach {
  state: CoachStateStore;
  board: HexBoard;
  gear: Gear;
  craft: ItemCraft;
  sets: SetRegistry;
  constructor() {
    this.state = new CoachStateStore();
    this.board = new HexBoard();
    this.gear = new Gear();
    this.craft = new ItemCraft();
    this.sets = new SetRegistry();
  }
}
const coach = new TeamFightCoach();
const coachState = coach.state;
const hexBoard = coach.board;
const gear = coach.gear;
const itemCraft = coach.craft;
const setRegistry = coach.sets;

function emptyStars(): StarMap {
  return coach
    .state
    .emptyStars();
}

function emptyExtras(): ExtrasMap {
  return coach
    .state
    .emptyExtras();
}

function emptyComps(): CompBag {
  return coach
    .state
    .emptyComps();
}

function emptyGear(): GearTable {
  return coach
    .state
    .emptyGear();
}

function defaultState(): CoachState {
  return coach
    .state
    .defaultState();
}

function sanitizeLoot(raw: unknown): Equip[] {
  return coach
    .state
    .sanitizeLoot(raw);
}

function benchEquipOf(id: unknown): Equip | null {
  return coach
    .state
    .benchEquipOf(id);
}

function benchSectionOf(eq: { id: string }): BenchSection {
  return coach
    .state
    .benchSectionOf(eq);
}

function benchAdd(bench: BenchFields, eq: Equip): BenchFields {
  return coach
    .state
    .benchAdd(bench, eq);
}

function normalizeBench<T extends BenchFields>(st: T): T {
  return coach
    .state
    .normalizeBench(st);
}

function xpCap(level: number, cheapLevels?: boolean): number {
  return coach
    .state
    .xpCap(level, cheapLevels);
}

function clampXp(level: string | number | null | undefined, xp: string | number | null | undefined, cheapLevels?: boolean): number {
  return coach
    .state
    .clampXp(level, xp, cheapLevels);
}

function xpToReach(level: string | number | null | undefined, xp: string | number | null | undefined, target: string | number | null | undefined, cheapLevels?: boolean): number {
  return coach
    .state
    .xpToReach(level, xp, target, cheapLevels);
}

function goldToBuyXp(xpAmount: number): number {
  return coach
    .state
    .goldToBuyXp(xpAmount);
}

function sanitizeGear(raw: unknown, placedRaw?: unknown): GearTable {
  return coach
    .state
    .sanitizeGear(raw, placedRaw);
}

function sanitizeStars(raw: unknown): StarMap {
  return coach
    .state
    .sanitizeStars(raw);
}

function sanitizeExtras(raw: unknown): ExtrasMap {
  return coach
    .state
    .sanitizeExtras(raw);
}

function sanitizeAcquired(raw: unknown): Record<string, string> {
  return coach
    .state
    .sanitizeAcquired(raw);
}

function isolateRoster(st: CoachState): CoachState {
  return coach
    .state
    .isolateRoster(st);
}

function sanitizePlaced(raw: unknown): PlacedUnit[] {
  return coach
    .state
    .sanitizePlaced(raw);
}

function starsFromPlaced(placed: PlacedUnit[]): StarMap {
  return coach
    .state
    .starsFromPlaced(placed);
}

function syncBoard(st: CoachState, placed: PlacedUnit[]): CoachState {
  return coach
    .state
    .syncBoard(st, placed);
}

function eclOf(st: CoachState): EclipsePlan {
  return coach
    .state
    .eclOf(st);
}

function unitBg(u: UnitDef): string {
  return coach
    .state
    .unitBg(u);
}

function num(s: string | number | null | undefined, fallback: number): number {
  return coach
    .state
    .num(s, fallback);
}

function stageGe(a: string, b: string): boolean {
  return coach
    .state
    .stageGe(a, b);
}

function ownedIds(stars: StarMap): string[] {
  return coach
    .state
    .ownedIds(stars);
}

function nextInterest(gold: number): number | null {
  return coach
    .state
    .nextInterest(gold);
}

function missing3(stars: StarMap, ids: string[]): string | null {
  return coach
    .state
    .missing3(stars, ids);
}

function hexNeighbors(r: number, c: number): PosCoord[] {
  return coach
    .board
    .hexNeighbors(r, c);
}

function areAdj(a: PosCoord, b: PosCoord): boolean {
  return coach
    .board
    .areAdj(a, b);
}

function firstEmpty(placed: PlacedUnit[], prefer: PosCoord | null | undefined): PosCoord | null {
  return coach
    .board
    .firstEmpty(placed, prefer);
}

function placeUnit(placed: PlacedUnit[], id: string, pos: PosCoord, stars: number): PlacedUnit[] {
  return coach
    .board
    .placeUnit(placed, id, pos, stars);
}

function moveOrSwap(placed: PlacedUnit[], from: PosCoord, to: PosCoord): PlacedUnit[] {
  return coach
    .board
    .moveOrSwap(placed, from, to);
}

function removeUnit(placed: PlacedUnit[], id: string): PlacedUnit[] {
  return coach
    .board
    .removeUnit(placed, id);
}

function colsCentered(n: number): number[] {
  return coach
    .board
    .colsCentered(n);
}

function anchorMid(ids: string[], anchor: string): string[] {
  return coach
    .board
    .anchorMid(ids, anchor);
}

function sortByStars(ids: string[], byId: Record<string, PlacedUnit | undefined>, preferred: string[]): string[] {
  return coach
    .board
    .sortByStars(ids, byId, preferred);
}

function colsCenterFirst(n: number): number[] {
  return coach
    .board
    .colsCenterFirst(n);
}

function ownedPlacedPool(st: CoachState, placed: PlacedUnit[]): PlacedUnit[] {
  return coach
    .board
    .ownedPlacedPool(st, placed);
}

function autoPlace(placed: PlacedUnit[], id: string, stars: number, st: CoachState | null | undefined): PlacedUnit[] {
  return coach
    .board
    .autoPlace(placed, id, stars, st);
}

function fillEmptyFromSuggest(placed: PlacedUnit[], st: CoachState): PlacedUnit[] {
  return coach
    .board
    .fillEmptyFromSuggest(placed, st);
}

function migratePlaced(stars: StarMap, eclipse: EclipsePlan, st: Partial<CoachState> | null | undefined): PlacedUnit[] {
  return coach
    .board
    .migratePlaced(stars, eclipse, st);
}

function tacticianCount(st: CoachState): number {
  return coach
    .board
    .tacticianCount(st);
}

function boardCap(st: CoachState | number): number {
  return coach
    .board
    .boardCap(st);
}

function isEquip(x: unknown): x is Equip {
  return coach
    .gear
    .isEquip(x);
}

function heldOf(p: { items?: unknown }): Equip[] {
  return coach
    .gear
    .heldOf(p);
}

function gearSlots(st: HasGear | null | undefined, id: string): (Equip | null)[] {
  return coach
    .gear
    .gearSlots(st, id);
}

function worn(st: HasGear | null | undefined, id: string): Equip[] {
  return coach
    .gear
    .worn(st, id);
}

function holdsTg(st: HasGear | null | undefined, id: string): boolean {
  return coach
    .gear
    .holdsTg(st, id);
}

function freeSlots(st: HasGear | null | undefined, id: string): number {
  return coach
    .gear
    .freeSlots(st, id);
}

function wantsBisItem(st: HasGear | null | undefined, unitId: string, itemId: string): boolean {
  return coach
    .gear
    .wantsBisItem(st, unitId, itemId);
}

function isArtifactItem(id: string | null | undefined): boolean {
  return coach
    .gear
    .isArtifactItem(id);
}

function itemEquipRank(uid: string, iid: string): number {
  return coach
    .gear
    .itemEquipRank(uid, iid);
}

function artifactBisCredit(st: HasGear | null | undefined, id: string): number {
  return coach
    .gear
    .artifactBisCredit(st, id);
}

function remainingBisNeed(st: HasGear | null | undefined, id: string, limit?: number): string[] {
  return coach
    .gear
    .remainingBisNeed(st, id, limit);
}

function compFull(id: string | null | undefined): string {
  return coach
    .craft
    .compFull(id);
}

function craftLine(item: ItemDef, unitName: string, swapPrefix: string | null | undefined): string {
  return coach
    .craft
    .craftLine(item, unitName, swapPrefix);
}

function holdRecipeLine(aId: string, bId: string, itemId: string): string {
  return coach
    .craft
    .holdRecipeLine(aId, bId, itemId);
}

function needPairLine(heldIds: string[], pickIds: string[]): string {
  return coach
    .craft
    .needPairLine(heldIds, pickIds);
}

function preferredComponentIds(st: CoachState, strat: StrategyDef | null | undefined, limit?: number): string[] {
  return coach
    .craft
    .preferredComponentIds(st, strat, limit);
}

function preferredComponentsLine(st: CoachState, strat: StrategyDef | null | undefined): string | null {
  return coach
    .craft
    .preferredComponentsLine(st, strat);
}

function canMake(pool: CompBag, a: string | null | undefined, b: string | null | undefined): boolean {
  return coach
    .craft
    .canMake(pool, a, b);
}

function take(pool: CompBag, a: string, b: string): void {
  return coach
    .craft
    .take(pool, a, b);
}

function craftResult(st: CoachState, item: ItemDef | null | undefined, unitId: string | null | undefined, offId: string | null | undefined): CraftResult | null {
  return coach
    .craft
    .craftResult(st, item, unitId, offId);
}

function isWordChar(ch: string | undefined): boolean {
  return coach
    .craft
    .isWordChar(ch);
}

function lex(text: string): LexToken[] {
  return coach
    .craft
    .lex(text);
}

function placeCompResult(st: CoachState, compId: string | null | undefined, unitId: string | null | undefined): PlaceCompResult | null {
  return coach
    .craft
    .placeCompResult(st, compId, unitId);
}

function pairItem(a: string | null | undefined, b: string | null | undefined, setId?: string): ItemDef | undefined {
  return coach
    .craft
    .pairItem(a, b, setId);
}

function recipeOf(itemOrId: ItemDef | string | null | undefined, setId?: string): ItemRecipe | null {
  return coach
    .craft
    .recipeOf(itemOrId, setId);
}

function pickWornCraftPair(st: CoachState, unitId: string | null | undefined, incomingId: string | null | undefined, excludeSlot: number | null | undefined): WornCraftPick | null {
  return coach
    .craft
    .pickWornCraftPair(st, unitId, incomingId, excludeSlot);
}

function craftWornIncomingResult(st: CoachState, unitId: string | null | undefined, incomingId: string | null | undefined, excludeSlot: number | null | undefined): WornCraftResult | null {
  return coach
    .craft
    .craftWornIncomingResult(st, unitId, incomingId, excludeSlot);
}

function allKnownUnits(): UnitDef[] {
  return coach
    .sets
    .allKnownUnits();
}

function activeUnits(): UnitDef[] {
  return coach
    .sets
    .activeUnits();
}

function activeTraits(): SetTraitDef[] {
  return coach
    .sets
    .activeTraits();
}

function activeTraitColors(): Record<string, string> {
  return coach
    .sets
    .activeTraitColors();
}

function traitUnitIds(name: string): string[] {
  return coach
    .sets
    .traitUnitIds(name);
}

function activeStoreOrders(): SetStoreOrders {
  return coach
    .sets
    .activeStoreOrders();
}

function activeRecipes(): ItemRecipe[] {
  return coach
    .sets
    .activeRecipes();
}

function recipesForSet(setId: string): ItemRecipe[] {
  return coach
    .sets
    .recipesForSet(setId);
}

function activeItems(): ItemDef[] {
  return coach
    .sets
    .activeItems();
}

function setHasItem(setDef: SetDef | null | undefined, itemId: string): boolean {
  return coach
    .sets
    .setHasItem(setDef, itemId);
}

function findSet(id: string): SetDef | null {
  return coach
    .sets
    .findSet(id);
}

function latestSet(): SetDef | null {
  return coach
    .sets
    .latestSet();
}

function strategiesForSet(setId: string): StrategyDef[] {
  return coach
    .sets
    .strategiesForSet(setId);
}

function allSets(): SetDef[] {
  return coach
    .sets
    .allSets();
}

function migrateLegacyStrategyId(raw: string): { set: string; strategy: string } | null {
  return coach
    .sets
    .migrateLegacyStrategyId(raw);
}

function resolveSetAndStrategy(setId: string, strategyId: string): { set: string; strategy: string } {
  return coach
    .sets
    .resolveSetAndStrategy(setId, strategyId);
}

function applyActiveFromState(st: Pick<CoachState, "set" | "strategy">): void {
  return coach
    .sets
    .applyActiveFromState(st);
}

function registerSet(def: Omit<SetDef, "strategies" | "units" | "traits" | "store" | "recipes" | "augments"> & {
  strategies?: StrategyDef[];
  units?: UnitDef[];
  traits?: SetTraitDef[];
  store?: SetStoreOrders;
  recipes?: ItemRecipe[];
  augments?: AugmentDef[];
}): void {
  return coach
    .sets
    .registerSet(def);
}

function registerStrategy(setId: string, def: StrategyDef): void {
  return coach
    .sets
    .registerStrategy(setId, def);
}

function setActiveSet(id: string): SetDef | null {
  return coach
    .sets
    .setActiveSet(id);
}

function setActiveStrategy(id: string): StrategyDef | null {
  return coach
    .sets
    .setActiveStrategy(id);
}

function activeSet(): SetDef | null {
  return coach
    .sets
    .activeSet();
}

function activeStrategy(): StrategyDef | null {
  return coach
    .sets
    .activeStrategy();
}

function emptyDecide(): DecideResult {
  return coach
    .sets
    .emptyDecide();
}

function emptyPlacement(): PlacementNotes {
  return coach
    .sets
    .emptyPlacement();
}

function emptyBuilds(): SuggestBuildsResult {
  return coach
    .sets
    .emptyBuilds();
}

function suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
  return coach
    .sets
    .suggestPositions(placed, st);
}

function placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes {
  return coach
    .sets
    .placementNotes(placed, st);
}

function itemNotes(st: CoachState): CoachNote[] {
  return coach
    .sets
    .itemNotes(st);
}

function decide(st: CoachState): DecideResult {
  return coach
    .sets
    .decide(st);
}

function suggestBuilds(st: CoachState, eclipse: EclipsePlan): SuggestBuildsResult {
  return coach
    .sets
    .suggestBuilds(st, eclipse);
}

function suggestedActions(st: CoachState, focus: DecideResult, spots: PlacementNotes, mistakes: CoachNote[], built: SuggestBuildsResult): SuggestedAction[] {
  return coach
    .sets
    .suggestedActions(st, focus, spots, mistakes, built);
}

function eclipsePlan(owned: string[], spat: number, tear: number, stage: string, emblemWorn: boolean): EclipsePlan {
  return coach
    .sets
    .eclipsePlan(owned, spat, tear, stage, emblemWorn);
}

function hasLunarEmblem(st: CoachState): boolean {
  return coach
    .sets
    .hasLunarEmblem(st);
}

function relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
  return coach
    .sets
    .relocateDest(st, it, fromId, eclipse, claimed);
}

function itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
  return coach
    .sets
    .itemDest(it, fromId, st, eclipse, claimed);
}
