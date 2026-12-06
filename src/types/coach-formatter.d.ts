interface CoachFormatter {
  formatAction(a: RecommendedAction): SuggestedAction;
  formatRecommendations(rec: PlayerRecommendations): SuggestedAction[];
  formatFocus(rec: PlayerRecommendations): DecideResult;
}
