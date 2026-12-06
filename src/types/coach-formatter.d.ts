interface CoachFormatter {
  formatHyperpopComponentPicksLine(result: HyperpopComponentPicksResult): string;
  formatHyperpopComponentPickWhy(pick: HyperpopComponentPick | null | undefined): string | null;
  formatAction(a: RecommendedAction): SuggestedAction;
  formatRecommendations(rec: PlayerRecommendations): SuggestedAction[];
  formatFocus(rec: PlayerRecommendations): DecideResult;
}
