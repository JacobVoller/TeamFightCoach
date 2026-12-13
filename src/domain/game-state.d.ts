/**
 * Domain model for the OO refactor (req/refactor.md).
 * GameState is the immutable coaching input; PlayerRecommendations is the pure output of IStrategy.recommend.
 */

/** Validated immutable game snapshot (JSON-serializable). */
interface GameState{
  readonly setId: SetId;
  readonly strategyId: StrategyId;
  readonly stage: StageId;
  readonly level: number;
  readonly xp: number;
  readonly gold: number;
  readonly hp: number;
  readonly players: number;
  readonly reforger: number;
  readonly randomize: boolean;
  readonly interestDisabled: boolean;
  readonly cheapLevels: boolean;
  readonly hideOptionalOrderSteps: boolean;
  readonly stars: Readonly<StarMap>;
  readonly extras: Readonly<ExtrasMap>;
  readonly comps: Readonly<CompBag>;
  readonly gear: Readonly<GearTable>;
  readonly loot: readonly Equip[];
  readonly placed: readonly PlacedUnit[];
  /** First-obtained stage per unit (see CoachState.acquired). Key is omitted when empty. */
  readonly acquired?: Readonly<Record<string, string>>;
}
