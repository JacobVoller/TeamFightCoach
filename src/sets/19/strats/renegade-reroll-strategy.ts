/**
 * Renegade Reroll IStrategy — facade over renegade-reroll.ts.
 * Quest units (req/set19-renegade-reroll.md §2, §8): the coach must not push buying them before the unlock.
 * Guide: RR-ACADEMY, RR-NINJA-UNITS, RR-NINJA-SAMIRA, RR-MOBA-UNLOCK.
 */
class RenegadeRerollStrategy extends StrategyFacade {
  constructor(setId: SetId, def: StrategyDef) {
    super(setId, def, ["evelynn", "samira", "pyke", "akalitd"]);
  }
}

registerStrategyInstance("renegade-reroll", function (setId: SetId, def: StrategyDef): IStrategy {
  return new RenegadeRerollStrategy(setId, def);
});
