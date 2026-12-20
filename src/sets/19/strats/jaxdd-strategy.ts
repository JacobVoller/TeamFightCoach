/**
 * JAXDD IStrategy — facade over jaxdd.ts.
 * Quest units (req/set19-jaxdd.md §2, §8): the coach must not push buying them before the unlock.
 * Guide: JX-ACADEMY, JX-NINJA-SERA, JX-NINJA-NASUS, JX-NASUS-UNLOCK, JX-NINJA-TIBBERS.
 */
class JaxddStrategy extends StrategyFacade {
  constructor(setId: SetId, def: StrategyDef) {
    super(setId, def, ["seraphine", "nasus", "tibbers"]);
  }
}

registerStrategyInstance("jaxdd", function (setId: SetId, def: StrategyDef): IStrategy {
  return new JaxddStrategy(setId, def);
});
