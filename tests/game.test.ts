import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "./harness";

class GameCore {
  ctx: CoachVm;
  data: CoachVm["gameData"];
  state: CoachVm["coach"]["state"];
  board: CoachVm["coach"]["board"];
  gear: CoachVm["coach"]["gear"];
  craft: CoachVm["coach"]["craft"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.data = ctx.gameData;
    this.state = ctx
      .coach
      .state;
    this.board = ctx
      .coach
      .board;
    this.gear = ctx
      .coach
      .gear;
    this.craft = ctx
      .coach
      .craft;
  }
}

const game = new GameCore(loadCoach());

describe("game core", () => {
  it("Rageblade recipe is bow+rod", () => {
    assert.equal(game
      .data
      .ITEM
      .rb
      .a, "bow");
    assert.equal(game
      .data
      .ITEM
      .rb
      .b, "rod");
    const rb = game
      .craft
      .pairItem("bow", "rod");
    assert.ok(rb);
    assert.equal(rb.id, "rb");
    assert.equal(game.craft.canMake({ bow: 1, rod: 1 }, "bow", "rod"), true);
  });

  it("Lunar Emblem recipe is spatula+tear (Set 18)", () => {
    game
      .ctx
      .coach
      .sets
      .setActiveSet("set18");
    const lunar = game
      .craft
      .pairItem("spatula", "tear");
    assert.ok(lunar);
    assert.equal(lunar.id, "lunar");
    assert.equal(game.craft.canMake({ spatula: 1, tear: 1 }, "spatula", "tear"), true);
  });

  it("holdRecipeLine / needPairLine encode icon coaching formats", () => {
    assert.equal(
      game.craft.holdRecipeLine("spatula", "tear", "lunar"),
      "HOLD Spatula + Tear of the Goddess \u2192 Lunar Emblem"
    );
    assert.equal(
      game.craft.needPairLine(["belt"], ["belt", "tear", "vest"]),
      "Need Complete: Giant's Belt; Pick: Giant's Belt \u2192 Tear of the Goddess \u2192 Chain Vest"
    );
  });

  it("defaultState and board primitives work", () => {
    const fresh = game
      .state
      .defaultState();
    assert.ok(fresh && typeof fresh === "object");
    assert.equal("contested" in fresh, false);
    assert.equal(game.board.boardCap({ level: "7" } as CoachState), 7);
    assert.equal(game.board.areAdj([3, 6], [3, 5]), true);
    assert.equal(game.board.areAdj([3, 6], [2, 6]), true);
    assert.equal(game.board.areAdj([3, 6], [3, 4]), false);
  });

  it("worn / gearSlots and placeUnit / moveOrSwap", () => {
    const st = game
      .state
      .defaultState();
    st
      .gear
      .kayle = [{ kind: "item", id: "rb" }, null, null];
    assert.equal(game
      .gear
      .worn(st, "kayle")
      .length, 1);
    assert.equal(game.gear.gearSlots(st, "kayle")[0]!.id, "rb");
    let placed = game
      .board
      .placeUnit([], "kayle", [3, 6], 2);
    assert.equal(placed.length, 1);
    placed = game
      .board
      .moveOrSwap(placed, [3, 6], [3, 5]);
    assert.deepEqual(placed[0].pos, [3, 5]);
  });

  it("game layer exposes XP cost math, not SAVE/BUY XP advice helpers", () => {
    assert.equal(typeof game
      .state
      .xpToReach, "function");
    assert.equal(typeof game
      .state
      .goldToBuyXp, "function");
    assert.equal(typeof game
      .state
      .nextInterest, "function");
    assert.equal(typeof game
      .ctx
      .xpToReach, "function");
    assert.equal(typeof game
      .ctx
      .goldToBuyXp, "function");
    assert.equal(typeof game
      .ctx
      .nextInterest, "function");
    assert.equal(typeof game
      .ctx
      .saveLine, "undefined");
    assert.equal(typeof game
      .ctx
      .buyXpLine, "undefined");
  });
});
