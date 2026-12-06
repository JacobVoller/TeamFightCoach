/** Set-independent engine contract. */
interface IGameEngine {
  readonly stages: readonly StageId[];
  applyEvent(state: GameState, event: GameEvent): GameState;
  nextPlayableStage(stage: StageId): StageId | null;
  interestGold(gold: number): number;
}