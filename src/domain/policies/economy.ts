/**
 * Opt-in economy policy helpers shared by strategies that choose to use them.
 * No mutable module state — pure functions only.
 */

/** Interest gold for gold held (1 per 10, max 5). Delegates to GameEngine. */
function policyInterestGold(gold: number): number {
  return gameEngine.interestGold(gold);
}
