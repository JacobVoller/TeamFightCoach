/** Strategy contract: pure recommend(state). */
interface IStrategy{
  readonly id: StrategyId;
  readonly name: string;
  readonly setId: SetId;
  /** Units never recommended before unlock (quest units). */
  readonly questUnitIds: readonly UnitId[];
  targetUnits(state: GameState): StrategyTargetUnit[];
  recommend(state: GameState): PlayerRecommendations;
}
