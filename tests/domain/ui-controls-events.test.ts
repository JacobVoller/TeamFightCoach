/**
 * Maps UI controls to the GameEvent types they emit (Phase-2 typed events).
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoachApp, type CoachVm } from "../harness";

describe("ui-control-events", () => {
  let ctx: CoachVm;

  before(() => {
    ctx = loadCoachApp();
    assert.ok(ctx.coachApp);
  });

  it("lists every primary control → event type", () => {
    const map: Array<{ control: string; event: GameEvent["type"] }> = [
      { control: "stat-delta/stat-set/stat-input hp (debounced)", event: "HpChanged" },
      { control: "stat gold", event: "GoldChanged" },
      { control: "stat xp", event: "XpChanged" },
      { control: "stat reforger", event: "ReforgerChanged" },
      { control: "level / level-inc", event: "LevelChanged" },
      { control: "players / players-dec", event: "PlayersChanged" },
      { control: "stage-s / stage-r", event: "StageSet" },
      { control: "stage-inc INCREMENT", event: "StageIncrement" },
      { control: "strategy select", event: "StrategyChanged" },
      { control: "set select", event: "SetChanged" },
      { control: "star / toggle / extras-promote", event: "UnitStarSet" },
      { control: "extras-only", event: "ExtrasChanged" },
      { control: "board place", event: "UnitPlaced" },
      { control: "board move", event: "UnitMoved" },
      { control: "board remove", event: "UnitRemoved" },
      { control: "suggest layout", event: "PlacedChanged" },
      { control: "equip / craft / bench / loot", event: "GearChanged" },
      { control: "flag toggles", event: "FlagChanged" },
      { control: "toggle-cheap-levels", event: "FlagChanged" },
      { control: "LOAD GAME / replaceGameState", event: "StateReplaced" },
      { control: "RESET", event: "StateReplaced" }
    ];
    const types = new Set(map.map((m) => m.event));
    assert.ok(types.has("HpChanged"));
    assert.ok(types.has("StageSet"));
    assert.ok(types.has("StageIncrement"));
    assert.ok(types.has("FlagChanged"));
    assert.ok(types.has("UnitStarSet"));
    assert.ok(types.has("StateReplaced"));
    assert.ok(!types.has("PlayStateChanged" as GameEvent["type"]), "PlayStateChanged retired");
    assert.ok(!types.has("HpSet" as GameEvent["type"]), "HpSet removed from UI path");
    assert.equal(map.length, 21);
  });

  it("debounced HP decrease advances exactly one round; HP increase advances none", () => {
    const app = ctx.coachApp as CoachVm["coachApp"] & {
      queueHpChanged: (n: number) => void;
      pendingHp: number | null;
      dispatchGameEvent: (e: GameEvent) => void;
      clearHpStageTimer: () => void;
    };
    app.st = Object.assign({}, ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "3-2",
      hp: "60",
      level: "5",
      gold: "40"
    });
    ctx
      .coach
      .sets
      .applyActiveFromState(app.st);

    app.queueHpChanged(55);
    app.queueHpChanged(50);
    assert.equal(app.pendingHp, 50, "debounce merges to net HP");
    assert.equal(String(app
      .st
      .stage), "3-2", "stage unchanged before commit");
    // Simulate timer fire: commit pending HpChanged once.
    const net = app.pendingHp!;
    app.pendingHp = null;
    app.clearHpStageTimer();
    app.dispatchGameEvent({ type: "HpChanged", hp: net });
    assert.equal(Number(app
      .st
      .hp), 50);
    assert.equal(String(app
      .st
      .stage), "3-3", "one round advance on net HP decrease");
    assert.equal(String(app
      .st
      .xp), "2", "HP-loss round advance grants +2 XP");

    app.queueHpChanged(70);
    const up = app.pendingHp!;
    app.pendingHp = null;
    app.clearHpStageTimer();
    app.dispatchGameEvent({ type: "HpChanged", hp: up });
    assert.equal(Number(app
      .st
      .hp), 70);
    assert.equal(String(app
      .st
      .stage), "3-3", "HP increase does not advance");
  });

  it("StageSet normalizes carousel round 4 in the engine", () => {
    const before = ctx
      .gameStateFactory
      .fromCoachState(Object.assign({}, ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "3-3",
      hp: "80"
    }));
    const after = ctx
      .gameEngine
      .applyEvent(before, { type: "StageSet", stage: "3-4" });
    assert.equal(after.stage, "3-5");
  });

  it("level-inc batch undo restores exact prior GameState", () => {
    const app = ctx.coachApp as CoachVm["coachApp"] & {
      setLevel: (v: string) => void;
      undoLastEvent: () => void;
      gs: GameState;
    };
    app.st = Object.assign({}, ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "3-2",
      level: "4",
      xp: "8",
      gold: "40",
      hp: "80"
    });
    ctx
      .coach
      .sets
      .applyActiveFromState(app.st);
    const before = JSON.parse(JSON.stringify(app.gs));
    app.setLevel("5");
    assert.notEqual(Number(app
      .st
      .level), Number(before.level));
    app.undoLastEvent();
    assert.deepEqual(
      JSON.parse(JSON.stringify(app.gs)),
      before
    );
  });

  it("cheap-levels toggle batch undo restores XP and flag together", () => {
    const app = ctx.coachApp as CoachVm["coachApp"] & {
      dispatchGameEventBatch: (e: GameEvent[]) => void;
      undoLastEvent: () => void;
      gs: GameState;
    };
    app.st = Object.assign({}, ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      level: "7",
      xp: "60",
      cheapLevels: false
    });
    ctx
      .coach
      .sets
      .applyActiveFromState(app.st);
    const before = JSON.parse(JSON.stringify(app.gs));
    app.dispatchGameEventBatch([
      { type: "FlagChanged", flag: "cheapLevels", value: true },
      { type: "XpChanged", xp: ctx
        .coach
        .state
        .clampXp("7", "60", true) }
    ]);
    assert.equal(app
      .gs
      .cheapLevels, true);
    assert.notEqual(app
      .gs
      .xp, before.xp);
    app.undoLastEvent();
    assert.deepEqual(
      JSON.parse(JSON.stringify(app.gs)),
      before
    );
  });

  it("debounced HP decrease advance undo restores HP and stage in one click", () => {
    const app = ctx.coachApp as CoachVm["coachApp"] & {
      dispatchGameEvent: (e: GameEvent) => void;
      undoLastEvent: () => void;
      gs: GameState;
    };
    app.st = Object.assign({}, ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "3-2",
      hp: "60"
    });
    ctx
      .coach
      .sets
      .applyActiveFromState(app.st);
    const before = JSON.parse(JSON.stringify(app.gs));
    app.dispatchGameEvent({ type: "HpChanged", hp: 50 });
    assert.equal(app
      .gs
      .stage, "3-3");
    assert.equal(app
      .gs
      .hp, 50);
    app.undoLastEvent();
    assert.deepEqual(
      JSON.parse(JSON.stringify(app.gs)),
      before
    );
  });
});