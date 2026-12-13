import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";
import { randomStates } from "../capacity-states";
import { capacityViolations } from "../capacity-oracle";

/**
 * Slot rule sweep: every registered set x strategy x a few hundred deterministic boards.
 * A unit holds at most 3 pieces (items, emblems, components; TG fills all three). For every CRAFT / PLACE / MOVE
 * in the ACTIONS batch, replayed in order, the destination unit must have a free slot (or the piece must merge with
 * a worn component) at the time of the action.
 */
const STATES_PER_STRATEGY = 250;
const SET_IDS = ["set18", "set19"];
const MIN_REPLAYED = 500;
const MIN_STRATEGIES = 5;
const SHOW = 12;

describe("action-capacity-sweep", () => {
  let ctx: CoachVm;

  before(() => {
    ctx = loadCoach();
  });

  function pipeline(st: CoachState): { built: SuggestBuildsResult; actions: SuggestedAction[] } {
    const sets = ctx
      .coach
      .sets;
    sets.applyActiveFromState(st);
    const focus = sets.decide(st);
    const built = sets.suggestBuilds(st, focus.eclipse);
    const spots = sets.placementNotes(st.placed, st);
    const mistakes = sets.itemNotes(st);
    return { built: built, actions: sets.suggestedActions(st, focus, spots, mistakes, built) };
  }

  function sweep(check: (setId: string, stratId: string, st: CoachState) => string[]): string[] {
    const bad: string[] = [];
    SET_IDS.forEach((setId) => {
      ctx
        .coach
        .sets
        .strategiesForSet(setId)
        .forEach((strat) => {
        randomStates(ctx, setId, strat.id, STATES_PER_STRATEGY).forEach((st, n) => {
          check(setId, strat.id, st).forEach((line) => { bad.push(`${setId}/${strat.id} #${n}: ${line}`); });
        });
      });
    });
    return bad;
  }

  it("covers every registered strategy of every set", () => {
    const ids: string[] = [];
    SET_IDS.forEach((setId) => {
      ctx
        .coach
        .sets
        .strategiesForSet(setId)
        .forEach((s) => { ids.push(`${setId}/${s.id}`); });
    });
    assert.ok(ids.length >= MIN_STRATEGIES, `expected set18 + set19 strategies, got ${ids.join(", ")}`);
  });

  it("sets.suggestedActions never places / crafts / moves onto a unit with no free slot", () => {
    let replayed = 0;
    const bad = sweep((_setId, _stratId, st) => {
      const r = pipeline(st);
      replayed += r
        .actions
        .filter((a) => a.craft != null || !!a.place || !!a.move)
        .length;
      return capacityViolations(ctx, st, r.built, r.actions).map((v) => `${v.text} :: ${v.why}`);
    });
    assert.ok(replayed > MIN_REPLAYED, `sweep replayed only ${replayed} actionable lines`);
    assert.deepEqual(bad.slice(0, SHOW), [], `${bad.length} capacity violations`);
  });

  it("IStrategy.recommend (what the UI renders) obeys the same rule", () => {
    const bad = sweep((setId, stratId, st) => {
      ctx
        .coach
        .sets
        .applyActiveFromState(st);
      const gs = ctx
        .gameStateFactory
        .fromCoachState(st);
      const rec = ctx
        .resolveStrategy(setId, stratId)
        .recommend(gs);
      const actions = ctx
        .coachFormatter
        .formatRecommendations(rec);
      return capacityViolations(ctx, ctx.gameStateFactory.toCoachState(gs), rec.builds, actions).map((v) => `${v.text} :: ${v.why}`);
    });
    assert.deepEqual(bad.slice(0, SHOW), [], `${bad.length} capacity violations`);
  });
});
