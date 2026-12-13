/** One pass of the recommendation pipeline for a state (see `GuidanceFixtures.run`). */
export interface PanelRun {
  state: CoachState;
  focus: DecideResult;
  actions: SuggestedAction[];
}
