import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import * as vm from "node:vm";
import { loadCoach, type CoachVm } from "../harness";

/**
 * ActionCapacity.guard on hand-written batches (req/site-requirements.md "Slot capacity rule"):
 * a unit holds 3 pieces; a PLACE / MOVE onto a unit with no free slot is rerouted (bench items) or held (STRATEGY HOLD line).
 */
interface Guard {
  guard: (
    st: CoachState,
    focus: DecideResult | null,
    built: SuggestBuildsResult | null,
    actions: SuggestedAction[],
    strat: StrategyDef | null
  ) => SuggestedAction[];
}

const item = (id: string): Equip => ({ kind: "item", id: id });
const comp = (id: string): Equip => ({ kind: "comp", id: id });

describe("action-capacity-guard", () => {
  let ctx: CoachVm;
  let guard: Guard;
  let strat: StrategyDef;

  function st(over: Partial<CoachState>): CoachState {
    const state = ctx
      .coach
      .state;
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const next = Object.assign({}, state.defaultState(), { set: "set19", strategy: "hyperpop-reroll", reforger: "1", level: "7", stage: "4-2" }, over);
    next.stars = Object.assign(state.emptyStars(), { ziggs: 2, kobuko: 2, tristana: 2 });
    next.extras = state.emptyExtras();
    next.comps = Object.assign(state.emptyComps(), over.comps || {});
    next.gear = Object.assign(state.emptyGear(), over.gear || {});
    return next;
  }

  function run(s: CoachState, actions: SuggestedAction[]): SuggestedAction[] {
    return guard.guard(s, null, null, actions, strat);
  }

  before(() => {
    ctx = loadCoach();
    guard = vm.runInContext("actionCapacity", ctx as unknown as vm.Context) as Guard;
    strat = ctx
      .coach
      .sets
      .strategiesForSet("set19")
      .filter((x) => x.id === "hyperpop-reroll")[0];
  });

  it("MOVE of an item onto a full unit becomes HOLD <item> on <From>", () => {
    const s = st({
      gear: {
        ziggs: [item("jg"), item("rb"), item("flail")],
        kobuko: [item("warmog"), item("rb"), item("even")]
      }
    });
    const out = run(s, [{
      text: "MOVE Guinsoo's Rageblade off Kobuko onto Ziggs",
      move: { kind: "item", from: "kobuko", to: "ziggs", item: "rb" } as unknown as MoveAction
    }]);
    assert.equal(out.length, 1);
    assert.match(out[0].text, /^HOLD /);
    assert.match(String(out[0].why), /Ziggs is full \(3\/3\)/);
    assert.equal(out[0].move || null, null);
  });

  it("a bench item PLACE on a full unit is rerouted to a unit with room, never left on the full one", () => {
    const s = st({
      loot: [item("rb")],
      gear: {
        ziggs: [item("jg"), item("flail"), item("gs")],
        tristana: [null, null, null],
        kobuko: [null, null, null]
      }
    });
    const out = run(s, [{
      text: "PLACE Guinsoo's Rageblade on Ziggs",
      place: { loot: 0, unit: "ziggs" } as unknown as PlaceAction
    }]);
    assert.equal(out.length, 1);
    assert.ok(!/ on Ziggs$/.test(out[0].text), out[0].text);
    assert.ok(/^(PLACE|HOLD) /.test(out[0].text), out[0].text);
  });

  it("a PLACE that fits passes through unchanged", () => {
    const s = st({ loot: [item("rb")], gear: { ziggs: [item("jg"), null, null] } });
    const input: SuggestedAction[] = [{
      text: "PLACE Guinsoo's Rageblade on Ziggs",
      place: { loot: 0, unit: "ziggs" } as unknown as PlaceAction
    }];
    const out = run(s, input);
    assert.equal(out.length, 1);
    assert.equal(out[0].text, "PLACE Guinsoo's Rageblade on Ziggs");
  });

  it("two PLACEs fill a unit in order: the third piece is held", () => {
    const s = st({
      loot: [item("rb"), item("jg"), item("gs")],
      gear: { ziggs: [item("flail"), null, null] }
    });
    const mk = (n: number, name: string): SuggestedAction => ({
      text: `PLACE ${name} on Ziggs`,
      place: { loot: n, unit: "ziggs" } as unknown as PlaceAction
    });
    const out = run(s, [mk(0, "Guinsoo's Rageblade"), mk(1, "Jeweled Gauntlet"), mk(2, "Giant Slayer")]);
    assert.equal(out[0].text, "PLACE Guinsoo's Rageblade on Ziggs");
    assert.equal(out[1].text, "PLACE Jeweled Gauntlet on Ziggs");
    assert.ok(!/^PLACE Giant Slayer on Ziggs/.test(out[2].text), out[2].text);
  });

  it("a component that merges with its worn partner is allowed on a full unit", () => {
    const s = st({
      comps: { bow: 1 },
      gear: { ziggs: [comp("rod"), item("jg"), item("flail")] }
    });
    const out = run(s, [{
      text: "PLACE Recurve Bow on Ziggs",
      place: { comp: "bow", unit: "ziggs" } as unknown as PlaceAction
    }]);
    assert.equal(out.length, 1);
    assert.equal(out[0].text, "PLACE Recurve Bow on Ziggs");
  });

  it("a component with nothing to merge with is held on the bench when the unit is full", () => {
    const s = st({
      comps: { bow: 1 },
      gear: { ziggs: [item("gs"), item("jg"), item("flail")] }
    });
    const out = run(s, [{
      text: "PLACE Recurve Bow on Ziggs",
      place: { comp: "bow", unit: "ziggs" } as unknown as PlaceAction
    }]);
    assert.equal(out.length, 1);
    assert.equal(out[0].text, "HOLD Recurve Bow on bench");
    assert.match(String(out[0].why), /Ziggs is full \(3\/3\)/);
  });
});
