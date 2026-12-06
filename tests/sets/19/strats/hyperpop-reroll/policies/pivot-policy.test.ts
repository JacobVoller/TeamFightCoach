import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../../../harness";

type PivotPolicy = {
  eclipsePlan: (
    owned: string[],
    _spat: number,
    _tear: number,
    stage: string,
    _emblemWorn: boolean
  ) => EclipsePlan;
  jazzPivotReason: (st: CoachState) => string | null;
  star3Target: (st: CoachState, miss: string) => { who: string; note: string | null };
  questUnitIds: () => readonly UnitId[];
};

describe("hyperpop-pivot-policy (direct)", () => {
  let pivot: PivotPolicy;
  let base: () => CoachState;

  before(() => {
    const ctx = loadCoach() as CoachVm & { hyperpopPivotPolicy: PivotPolicy };
    pivot = ctx.hyperpopPivotPolicy;
    base = ctx
      .coach
      .state
      .defaultState;
    assert.ok(pivot);
  });

  it("eclipsePlan: Kobuko owned commits true", () => {
    assert.equal(pivot.eclipsePlan(["ziggs", "kobuko"], 0, 0, "2-1", false), true);
  });

  it("eclipsePlan: pre-3-2 without Kobuko is null", () => {
    assert.equal(pivot.eclipsePlan(["ziggs"], 0, 0, "2-3", false), null);
  });

  it("jazzPivotReason from 3-2 with no Ziggs/Kobuko", () => {
    const st = Object.assign(base(), { stage: "3-2", stars: {} });
    const tip = pivot.jazzPivotReason(st);
    assert.match(String(tip || ""), /PIVOT to Ionic Spark Jazz Jinx/);
  });

  it("star3Target notes Kobuko not in shop", () => {
    const st = Object.assign(base(), { stars: { ziggs: 2 } });
    const t = pivot.star3Target(st, "kobuko");
    assert.match(t.who, /Ziggs 3/);
    assert.match(String(t.note || ""), /not unlocked yet/);
  });

  it("questUnitIds lists four quest units", () => {
    assert.deepEqual([...pivot.questUnitIds()], ["lulu", "tristana", "teemo", "seraphine"]);
  });
});