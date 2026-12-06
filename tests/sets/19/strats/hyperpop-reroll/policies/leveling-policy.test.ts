import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../../../harness";

type LevelingPolicy = {
  saveLine: (gold: number, floor: number) => string | null;
  buyXpLine: (st: CoachState, target: number, opts?: BuyXpOpts) => string | null;
  rollUntilLine: (unitName: string, floor: number, gold: number) => string | null;
  orderLines: (st: CoachState, stage: string, level: number, opts: { noXpGate: boolean }) => string[];
};

describe("hyperpop-leveling-policy (direct)", () => {
  let leveling: LevelingPolicy;
  let base: () => CoachState;

  before(() => {
    const ctx = loadCoach() as CoachVm & { hyperpopLevelingPolicy: LevelingPolicy };
    leveling = ctx.hyperpopLevelingPolicy;
    base = ctx
      .coach
      .state
      .defaultState;
    assert.ok(leveling);
  });

  it("saveLine interest floor", () => {
    assert.equal(leveling.saveLine(10, 50), "SAVE to 50 gold.");
    assert.equal(leveling.saveLine(50, 50), null);
    assert.equal(leveling.saveLine(10, 0), null);
  });

  it("buyXpLine defers when gold short", () => {
    const st = Object.assign(base(), { gold: 4, level: 3, xp: 0, stage: "2-1" });
    const line = leveling.buyXpLine(st, 4);
    assert.match(String(line || ""), /SAVE to \d+ gold/);
  });

  it("rollUntilLine spend-all at floor 0", () => {
    assert.equal(leveling.rollUntilLine("Ziggs 3", 0, 44), "ROLL for Ziggs 3. Spend all gold");
  });

  it("orderLines includes level 4 gate before 2-3", () => {
    const st = Object.assign(base(), { level: 3, stage: "2-1" });
    const lines = leveling.orderLines(st, "2-1", 3, { noXpGate: true });
    assert.ok(lines.some((l) => /Level 4 at 2-3/.test(l)));
    assert.ok(lines.some((l) => /Do not buy XP before 2-3/.test(l)));
  });
});