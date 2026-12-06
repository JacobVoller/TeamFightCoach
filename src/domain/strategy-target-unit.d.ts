/** Units a strategy targets, each with up to three BiS item ids. */
interface StrategyTargetUnit{
  readonly unitId: UnitId;
  readonly bestItems: readonly ItemId[];
}
