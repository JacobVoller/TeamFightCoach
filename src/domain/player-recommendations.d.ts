/** Pure strategy output. */
interface PlayerRecommendations{
  readonly actions: readonly RecommendedAction[];
  readonly order: readonly RecommendedAction[];
  readonly strategyNotes: readonly RecommendedAction[];
  /** Classified actions in legacy suggestedActions order (formatter authority). */
  readonly displayActions: readonly RecommendedAction[];
  readonly positioning: readonly string[];
  readonly traits: readonly TraitCountRow[];
  /** Legacy decide.action for adapters / golden lock. */
  readonly focusAction: string;
  readonly eclipse: EclipsePlan;
  readonly builds: SuggestBuildsResult;
  readonly itemNotes: readonly CoachNote[];
  readonly placementBad: Readonly<Record<string, boolean>>;
}
