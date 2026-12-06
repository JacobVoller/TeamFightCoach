/**
 * Formats structured RecommendedAction values into legacy SuggestedAction text/why strings.
 * Domain recommend() must not build display copy — this module is the text authority.
 */
class CoachFormatter {

  /** Turn one RecommendedAction into a SuggestedAction (bit-identical to prior strategy strings). */
  formatAction(a: RecommendedAction): SuggestedAction {
    const text = formatRecommendedActionText(a);
    const out: SuggestedAction = { text: text };
    const why = formatWhy(a);
    if (why)
      out.why = why;

    if (a.craft != null)
      out.craft = a.craft;

    if (a.place)
      out.place = a.place;

    if (a.move)
      out.move = a.move;

    return out;
  }

  /** Flatten PlayerRecommendations → SuggestedAction[] in display order. */
  formatRecommendations(rec: PlayerRecommendations): SuggestedAction[] {
    const list = rec.displayActions && rec
      .displayActions
      .length
      ? rec.displayActions
      : rec
        .order
        .concat(rec.actions)
        .concat(rec.strategyNotes);
    return list.map((a) => this.formatAction(a));
  }

  /** Focus/decide projection for legacy page(). */
  formatFocus(rec: PlayerRecommendations): DecideResult {
    const reasonActs = rec
      .strategyNotes
      .concat(rec.order);
    return {
      action: rec.focusAction,
      reasons: reasonActs.map((a) => this
        .formatAction(a)
        .text),
      eclipse: rec.eclipse,
      traits: rec
        .traits
        .slice()
    };
  }
}

var coachFormatter = new CoachFormatter();
