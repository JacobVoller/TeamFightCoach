/**
 * Formats structured RecommendedAction values into legacy SuggestedAction text/why strings.
 * Domain recommend() must not build display copy — this module is the text authority.
 */
class CoachFormatter {

  /** Hyperpop preferred-component tip from structured picks (no domain display strings). */
  formatHyperpopComponentPicksLine(result: HyperpopComponentPicksResult): string {

    if (!result || result.covered || !result.picks || !result
      .picks
      .length) {
      return formatRecommendedActionText({
        kind: "strategy",
        reasonCode: "preferred.components.covered",
        params: {}
      });
    }

    const ids = result
      .picks
      .map((p) => p.compId);
    return formatRecommendedActionText({
      kind: "strategy",
      reasonCode: "preferred.components",
      params: { compIds: ids.join(",") }
    });
  }

  /** Why clause for the top Hyperpop component pick. */
  formatHyperpopComponentPickWhy(pick: HyperpopComponentPick | null | undefined): string | null {
    if (!pick)
      return null;

    const text = formatRecommendedActionText({
      kind: "strategy",
      reasonCode: pick.reasonCode,
      params: pick.params
    });
    return text
      ? text
      : null;
  }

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
    // Drop tips that format to empty (unknown / missing copy) so ACTIONS never shows a blank #1.
    return list
      .map((a) => this.formatAction(a))
      .filter((a) => String(a
        .text || "")
        .trim()
        .length > 0);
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
