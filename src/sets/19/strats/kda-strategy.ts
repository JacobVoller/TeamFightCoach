/**
 * K/DA Reroll IStrategy — facade over kda.ts.
 * Quest units (req/set19-kda.md §2, §8): the coach must not push buying them before the unlock.
 * Guide: K-NINJA, K-BLITZ-ARTICLE, K-ACADEMY.
 */
class KdaStrategy extends StrategyFacade {
  constructor(setId: SetId, def: StrategyDef) {
    super(setId, def, ["evelynn", "akalikda", "seraphine"]);
  }
}

registerStrategyInstance("kda", function (setId: SetId, def: StrategyDef): IStrategy {
  return new KdaStrategy(setId, def);
});
