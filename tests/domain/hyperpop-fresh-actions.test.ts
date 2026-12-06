import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";

describe("hyperpop-fresh-actions", () => {
  let ctx: CoachVm;

  before(() => {
    ctx = loadCoach();
  });

  it("fresh Hyperpop default never shows an empty ACTIONS line", () => {
    const st = ctx
      .coach
      .state
      .defaultState();
    assert.equal(st.set, "set19");
    assert.equal(st.strategy, "hyperpop-reroll");

    const gs = ctx
      .gameStateFactory
      .fromCoachState(st);
    const rec = ctx
      .resolveStrategy("set19", "hyperpop-reroll")
      .recommend(gs);
    const formatted = ctx
      .coachFormatter
      .formatRecommendations(rec);

    const actionTexts = formatted
      .map((a) => String(a.text || ""))
      .filter((t) => (!(/^ORDER:/i.test(t) || /^STRATEGY:/i.test(t) || /^Preferred components\b/i.test(t))));

    assert.ok(actionTexts.length >= 1, "expected at least one ACTIONS tip");
    actionTexts.forEach((t, i) => {
      assert.ok(String(t)
        .trim()
        .length > 0, `ACTIONS #${i + 1} was empty`);
    });
    assert.ok(
      actionTexts.some((t) => /^BUY every Ziggs$/i.test(t)),
      `missing BUY every Ziggs; got ${JSON.stringify(actionTexts)}`
    );
  });
});
