import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";

describe("domain-game-engine", () => {
  let ctx: CoachVm;

  before(() => {
    ctx = loadCoach();
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  });

  function baseState(over?: Partial<CoachState>): GameState {
    const st = Object.assign({}, ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "3-2",
      level: "5",
      gold: "40",
      hp: "60",
      xp: "0"
    }, over || {});
    return ctx
      .gameStateFactory
      .fromCoachState(st);
  }

  it("HP decrease advances to the next playable stage", () => {
    const before = baseState({ stage: "3-2", hp: "60", xp: "0", level: "5" });
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "HpChanged", hp: 55 });
    assert.equal(after.hp, 55);
    assert.equal(after.stage, "3-3");
    assert.equal(after.xp, 2, "round end grants +2 XP");
    assert.equal(after.level, 5);
  });

  it("HP decrease at last playable round of a stage moves to next stage round 1", () => {
    // playable in stage 3: 1,2,3,5,6 (skip 4,7) → last is 3-6 → next 4-1
    const before = baseState({ stage: "3-6", hp: "40" });
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "HpChanged", hp: 30 });
    assert.equal(after.stage, "4-1");
  });

  it("HP increase does not advance stage or grant XP", () => {
    const before = baseState({ stage: "3-2", hp: "50", xp: "4", level: "5" });
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "HpChanged", hp: 60 });
    assert.equal(after.hp, 60);
    assert.equal(after.stage, "3-2");
    assert.equal(after.xp, 4);
    assert.equal(after.level, 5);
  });

  it("StageSet does not auto-advance or grant XP", () => {
    const before = baseState({ stage: "3-2", hp: "60", xp: "4", level: "5" });
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "StageSet", stage: "5-1" });
    assert.equal(after.stage, "5-1");
    assert.equal(after.hp, 60);
    assert.equal(after.xp, 4);
    assert.equal(after.level, 5);
  });

  it("StageIncrement grants +2 XP", () => {
    const before = baseState({ stage: "3-2", xp: "0", level: "5" });
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "StageIncrement" });
    assert.equal(after.stage, "3-3");
    assert.equal(after.xp, 2);
    assert.equal(after.level, 5);
  });

  it("round XP that hits the level cap resets XP and increments level", () => {
    // Level 3 needs 6 XP; start at 4 → +2 hits 6 → level 4 / XP 0.
    const before = baseState({ stage: "2-1", level: "3", xp: "4" });
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "StageIncrement" });
    assert.equal(after.stage, "2-2");
    assert.equal(after.level, 4);
    assert.equal(after.xp, 0);
  });

  it("round XP overflow past the cap carries into the next level bar", () => {
    // Level 3 needs 6 XP; start at 5 → +2 = 7 → level 4 / XP 1.
    const before = baseState({ stage: "2-1", level: "3", xp: "5" });
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "StageIncrement" });
    assert.equal(after.level, 4);
    assert.equal(after.xp, 1);
  });

  it("undo via StateReplaced restores previous state exactly", () => {
    const before = baseState({ stage: "3-2", hp: "60", gold: "40" });
    const mid = ctx
      .gameEngine
      .applyEvent(before, { type: "HpChanged", hp: 50 });
    assert.notEqual(mid.stage, before.stage);
    const undone = ctx
      .gameEngine
      .applyEvent(mid, { type: "StateReplaced", state: before });
    assert.deepEqual(
      JSON.parse(JSON.stringify(undone)),
      JSON.parse(JSON.stringify(before))
    );
  });

  it("applyEvent does not mutate the input GameState", () => {
    const before = baseState({ stage: "3-2", hp: "60" });
    const snap = JSON.stringify(before);
    ctx
      .gameEngine
      .applyEvent(before, { type: "GoldChanged", gold: 99 });
    assert.equal(JSON.stringify(before), snap);
  });

  it("StageSet normalizes carousel/special rounds 4 and 7", () => {
    const before = baseState({ stage: "3-2", hp: "60" });
    assert.equal(ctx
      .gameEngine
      .applyEvent(before, { type: "StageSet", stage: "3-4" })
      .stage, "3-5");
    assert.equal(ctx
      .gameEngine
      .applyEvent(before, { type: "StageSet", stage: "3-7" })
      .stage, "4-1");
    assert.equal(ctx
      .gameEngine
      .applyEvent(before, { type: "StageSet", stage: "7-7" })
      .stage, "7-6");
  });
});
