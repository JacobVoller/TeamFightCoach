import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach } from "./harness";
import {
  applyGameFile,
  loadGameCase,
  loadGameCaseText,
  parseGameFile,
} from "./game-file";

const ctx = loadCoach();

describe("game-file regression harness", () => {
  it("parses header and action lines", () => {
    const parsed = parseGameFile(loadGameCaseText("hyperpop-tg-bench"));
    assert.equal(parsed.set, "set19");
    assert.equal(parsed.strategy, "hyperpop-reroll");
    assert.ok(parsed.actions.length >= 5);
    const verbs = parsed.actions
      .filter((a) => a.kind === "tokens")
      .map((a) => (a.kind === "tokens" ? a.tokens[0] : ""));
    assert.ok(verbs.includes("set-star"));
    assert.ok(verbs.includes("to-bench"));
  });

  it("applyGameFile loads hyperpop-tg-bench and suggestedActions runs", () => {
    const file = loadGameCase("hyperpop-tg-bench");
    const st = applyGameFile(ctx, file);

    assert.equal(st.set, "set19");
    assert.equal(st.strategy, "hyperpop-reroll");
    assert.equal(st.stars.ziggs, 2);
    assert.equal(st.comps.sword, 1);
    assert.equal(st.level, "5");
    assert.equal(st.gold, "30");
    assert.ok(st.loot.some((e) => e.kind === "item" && e.id === "tg"));

    const focus = ctx.coach.sets.decide(st);
    const built = ctx.coach.sets.suggestBuilds(st, ctx.coach.state.eclOf(st));
    const spots = ctx.coach.sets.placementNotes(st.placed, st);
    const mistakes = ctx.coach.sets.itemNotes(st);
    const actions = ctx.coach.sets.suggestedActions(st, focus, spots, mistakes, built);
    assert.ok(Array.isArray(actions));
    actions.forEach((a) => {
      assert.equal(typeof a.text, "string");
    });
  });
});