/** Live preferred-component scorer for Hyperpop Reroll. */
interface HyperpopComponentPicksPolicy {
  countedHolders(st: CoachState): string[];
  holderWeight(holders: string[], uid: string): number;
  rank(st: CoachState): HyperpopComponentPicksResult;
  preferredComponentIds(st: CoachState, limit?: number): string[];
}
