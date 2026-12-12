/**
 * Jazz Jhin IStrategy — facade over the legacy def pipeline (jhin.ts).
 * Quest units come from the spec (§2): the coach must not push buying them before the unlock.
 */
class JhinStrategy extends StrategyFacade {
  constructor(setId: SetId, def: StrategyDef) {
    super(setId, def, set19JhinStrategy.QUEST_UNIT_IDS.slice());
  }
}

registerStrategyInstance("jhin", function (setId: SetId, def: StrategyDef): IStrategy {
  return new JhinStrategy(setId, def);
});
