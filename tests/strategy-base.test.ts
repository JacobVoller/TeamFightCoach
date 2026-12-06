import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "./harness";

const ctx: CoachVm = loadCoach();

describe("StrategyBase defaults", () => {
  it("toDefinition wires no-op methods and copies positions", () => {
    const base = new ctx.StrategyBase();
    base.id = "noop";
    base.name = "Noop";
    base.rankOrder = ["a"];
    const def = base.toDefinition();
    assert.equal(def.id, "noop");
    assert.equal(def.name, "Noop");
    assert.deepEqual(JSON.parse(JSON.stringify(def.rankOrder)), ["a"]);

    const st = ctx
      .coach
      .state
      .defaultState();
    assert.deepEqual(JSON.parse(JSON.stringify(def.decide(st))), {
      action: "",
      reasons: [],
      eclipse: null,
      traits: []
    });
    assert.deepEqual(JSON.parse(JSON.stringify(def.suggestBuilds(st, null))), {
      builds: [],
      places: [],
      pickLine: null
    });
    assert.deepEqual(JSON.parse(JSON.stringify(def.placementNotes([], st))), {
      notes: [],
      bad: {}
    });
    assert.deepEqual(JSON.parse(JSON.stringify(def.itemNotes(st))), []);
    assert.deepEqual(
      JSON.parse(JSON.stringify(def.suggestedActions(st, def.decide(st), def.placementNotes([], st), [], def.suggestBuilds(st, null)))),
      []
    );
    const placed = [{ id: "kayle", pos: [3, 6] as PosCoord, stars: 2 }];
    assert.deepEqual(
      JSON.parse(JSON.stringify(def.suggestPositions(placed, st))),
      JSON.parse(JSON.stringify(placed))
    );
    assert.equal(def
      .suggestPositions(null as unknown as PlacedUnit[], st)
      .length, 0);
    assert.equal(def.eclipsePlan([], 0, 0, "2-1", false), null);
    assert.equal(def.hasLunarEmblem(st), false);
    assert.equal(def.relocateDest(st, ctx
      .ITEM
      .rb, null, null, {}), null);
    assert.equal(def.itemDest(ctx
      .ITEM
      .rb, null, st, null, {}), null);
  });
});
