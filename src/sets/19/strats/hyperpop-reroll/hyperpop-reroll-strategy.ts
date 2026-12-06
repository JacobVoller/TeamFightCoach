/**
 * Hyperpop Reroll IStrategy — composes leveling / items / components / pivot policies.
 * recommend() runs the legacy def pipeline so golden output stays bit-identical.
 */
class HyperpopRerollStrategy extends StrategyFacade {
  readonly leveling = hyperpopLevelingPolicy;
  readonly items = hyperpopItemsPolicy;
  readonly components = hyperpopComponentsPolicy;
  readonly pivot = hyperpopPivotPolicy;
  readonly constants = hyperpopRerollConstants;

  constructor(setId: SetId, def: StrategyDef) {
    super(setId, def, hyperpopQuestUnitIds().slice());
  }
}

registerStrategyInstance("hyperpop-reroll", function (setId: SetId, def: StrategyDef): IStrategy {
  return new HyperpopRerollStrategy(setId, def);
});