interface StrategyFacade extends IStrategy {
  classify(a: SuggestedAction): RecommendedAction;
}