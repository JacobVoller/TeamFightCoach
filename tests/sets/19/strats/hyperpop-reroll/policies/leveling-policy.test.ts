import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../../../harness";

type LevelingPolicy = {
  saveLine: (gold: number, floor: number) => string | null;
  buyXpLine: (st: CoachState, target: number, opts?: BuyXpOpts) => string | null;
  rollUntilLine: (unitName: string, floor: number, gold: number, interestOff?: boolean) => string | null;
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

  it("buyXpLine states the 50-gold floor when it can afford, spend-everything when slam", () => {
    const afford = Object.assign(base(), { gold: 55, level: 3, xp: 0, stage: "2-3" });
    assert.match(
      String(leveling.buyXpLine(afford, 4) || ""),
      /LEVEL to 4 now \(\d+ gold\), do not roll — drops you below 50 \(leaves \d+ gold\)$/
    );
    const slam = Object.assign(base(), { gold: 20, level: 3, xp: 0, stage: "2-3" });
    assert.match(
      String(leveling.buyXpLine(slam, 4, { spendAll: true }) || ""),
      /spend everything to level — already below 50 \(leaves \d+ gold\)$/
    );
  });

  it("buyXpLine keeps interest — only buy XP down to 50 when short of the level", () => {
    // Level 8 costs 60g from 7/0 XP; with 55g you cannot finish — buy XP down to 50 only.
    const st = Object.assign(base(), { gold: 55, level: 7, xp: 0, stage: "5-1" });
    assert.match(
      String(leveling.buyXpLine(st, 8) || ""),
      /BUY XP to level 8 \(60 gold\)\. Do not roll — only buy XP down to 50 gold/
    );
  });

  it("rollUntilLine spend-all at floor 0 states the 50-gold floor (silent when interest is off)", () => {
    assert.equal(
      leveling.rollUntilLine("Ziggs 3", 0, 44),
      "ROLL for Ziggs 3. Spend all gold — already below 50 (leaves 0 gold)"
    );
    assert.equal(leveling.rollUntilLine("Ziggs 3", 0, 44, true), "ROLL for Ziggs 3. Spend all gold");
    assert.equal(leveling.rollUntilLine("Ziggs 3", 50, 62), "ROLL for Ziggs 3 until 50 gold");
    assert.equal(
      leveling.rollUntilLine("Ziggs 3", 30, 62),
      "ROLL for Ziggs 3 until 30 gold — drops you below 50 (leaves ~30 gold)"
    );
  });

  it("orderLines includes level 4 gate before 2-3", () => {
    const st = Object.assign(base(), { level: 3, stage: "2-1" });
    const lines = leveling.orderLines(st, "2-1", 3, { noXpGate: true });
    assert.ok(lines.some((l) => /Level 4 at 2-3/.test(l)));
    assert.ok(lines.some((l) => /Do not buy XP before 2-3/.test(l)));
  });
});