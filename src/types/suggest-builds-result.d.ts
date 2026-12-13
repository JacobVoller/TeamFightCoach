interface SuggestBuildsResult{
  builds: BuildRow[];
  places: PlaceRow[];
  pickLine: string | null;
  /** Structured form of `pickLine`: held leftover component halves and the partner picks (ids). */
  need?: { held: string[]; picks: string[] };
}
