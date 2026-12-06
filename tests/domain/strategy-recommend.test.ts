import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";
import { captureRecommendations, stableStringify } from "../golden/capture";

describe("domain-strategy-recommend", () => {
  let ctx: CoachVm;

  before(() => {
    ctx = loadCoach();
  });

  function sampleState(): CoachState {
    const state = ctx
      .coach
      .state;
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const g = state.emptyGear();
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.kobuko = [null, null, null];
    return Object.assign({}, state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "2-1",
      level: "3",
      gold: "10",
      hp: "100",
      reforger: "0",
      stars: Object.assign(state.emptyStars(), { ziggs: 1, kobuko: 1 }),
      comps: Object.assign(state.emptyComps(), { vest: 1 }),
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 1 }
      ]
    });
  }

  it("resolveStrategy keeps hyperpop-reroll as set19 default", () => {
    const s = ctx.resolveStrategy("set19", "default");
    assert.equal(s.id, "hyperpop-reroll");
    assert.equal(ctx
      .resolveStrategy("set19", "")
      .id, "hyperpop-reroll");
  });

  it("recommend() matches legacy capture blob actions/decide for same state", () => {
    const st = sampleState();
    const legacy = captureRecommendations(ctx, st);
    const gs = ctx
      .gameStateFactory
      .fromCoachState(st);
    const strat = ctx.resolveStrategy("set19", "hyperpop-reroll");
    const rec = strat.recommend(gs);
    const suggested = ctx
      .coachFormatter
      .formatRecommendations(rec);
    assert.equal(rec.focusAction, legacy
      .decide
      .action);
    assert.deepEqual(
      suggested.map((a) => a.text),
      legacy.actions.map((a) => a.text)
    );
  });

  it("recommend() 20× same state is deep-equal", () => {
    const gs = ctx
      .gameStateFactory
      .fromCoachState(sampleState());
    const strat = ctx.resolveStrategy("set19", "hyperpop-reroll");
    const first = JSON.parse(stableStringify(strat.recommend(gs)));
    for (let i = 0; i < 20; i++) {
      assert.deepEqual(JSON.parse(stableStringify(strat.recommend(gs))), first);
    }
  });

  it("recommend() does not mutate frozen GameState", () => {
    const gs = ctx
      .gameStateFactory
      .freeze(ctx.gameStateFactory.fromCoachState(sampleState()));
    const before = JSON.stringify(gs);
    ctx
      .resolveStrategy("set19", "hyperpop-reroll")
      .recommend(gs);
    assert.equal(JSON.stringify(gs), before);
  });

  it("shuffled placed order yields identical recommend text", () => {
    const st = sampleState();
    const strat = ctx.resolveStrategy("set19", "hyperpop-reroll");
    const a = ctx
      .coachFormatter
      .formatRecommendations(
      strat.recommend(ctx.gameStateFactory.fromCoachState(st))
    )
      .map((x) => x.text);
    const shuffled = Object.assign({}, st, {
      placed: st
        .placed
        .slice()
        .reverse()
    });
    const b = ctx
      .coachFormatter
      .formatRecommendations(
      strat.recommend(ctx.gameStateFactory.fromCoachState(shuffled))
    )
      .map((x) => x.text);
    assert.deepEqual(b, a);
  });

  it("interleaved strategies on the same state match solo runs (no active-strategy coupling)", () => {
    const st = sampleState();
    const gs = ctx
      .gameStateFactory
      .fromCoachState(st);
    const hyper = ctx.resolveStrategy("set19", "hyperpop-reroll");
    const ionic = ctx.resolveStrategy("set19", "ionic");
    const soloHyper = stableStringify(hyper.recommend(gs));
    const soloIonic = stableStringify(ionic.recommend(gs));
    const interleaved: string[] = [];
    for (let i = 0; i < 5; i++) {
      interleaved.push(stableStringify(hyper.recommend(gs)));
      interleaved.push(stableStringify(ionic.recommend(gs)));
    }
    for (let i = 0; i < interleaved.length; i += 2) {
      assert.equal(interleaved[i], soloHyper, `hyperpop pass ${i / 2}`);
      assert.equal(interleaved[i + 1], soloIonic, `ionic pass ${i / 2}`);
    }
  });
});
