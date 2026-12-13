/**
 * First-obtained tracking (`CoachState.acquired`): recorded once per unit by GameEngine for strategies that opt in
 * (`tracksAcquisition`, Jazz Jhin only); never overwritten, cleared on RESET, absent for every other strategy.
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoachApp, type CoachVm } from "../harness";

type AcquiredApp = {
  ready: boolean;
  actionLog: string[];
  st: CoachState;
  gs: GameState;
  setStar: (id: string, s: number) => void;
  toggleUnit: (id: string) => void;
  resetAll: () => void;
  formatGameFile: () => string;
  loadGameFile: (text: string) => { ok: boolean; error?: string };
  dispatchGameEvent: (e: GameEvent) => void;
};

describe("first-obtained tracking (acquired)", { concurrency: false }, () => {
  let ctx: CoachVm;
  let app: AcquiredApp;

  function jhinState(over?: Partial<CoachState>): CoachState {
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "jhin" });
    return Object.assign({}, ctx.coach.state.defaultState(), { set: "set19", strategy: "jhin", stage: "2-1", level: "4" }, over || {});
  }

  function gsOf(over?: Partial<CoachState>): GameState {
    return ctx
      .gameStateFactory
      .fromCoachState(jhinState(over));
  }

  function apply(gs: GameState, e: GameEvent): GameState {
    return ctx
      .gameEngine
      .applyEvent(gs, e);
  }

  before(() => {
    ctx = loadCoachApp();
    assert.ok(ctx.coachApp, "coachApp must load");
    app = ctx.coachApp as unknown as AcquiredApp;
  });

  it("records the stage when stars first go 0 → 1 (UnitStarSet, StarsChanged, PlacedChanged, UnitPlaced)", () => {
    const g0 = gsOf({ stage: "3-2" });
    assert.equal(g0.acquired, undefined, "nothing recorded on a fresh state");
    const a = apply(g0, { type: "UnitStarSet", unitId: "jhin", stars: 1 });
    assert.deepEqual({ ...a.acquired }, { jhin: "3-2" });
    const b = apply(g0, { type: "StarsChanged", stars: Object.assign({}, g0.stars, { katarina: 1 }) });
    assert.deepEqual({ ...b.acquired }, { katarina: "3-2" });
    const c = apply(g0, { type: "PlacedChanged", placed: [{ id: "nasus", pos: [0, 3], stars: 1 }] });
    assert.deepEqual({ ...c.acquired }, { nasus: "3-2" });
    const d = apply(g0, { type: "UnitPlaced", unitId: "samira", pos: [3, 3], stars: 1 });
    assert.deepEqual({ ...d.acquired }, { samira: "3-2" });
  });

  it("is recorded once and never overwritten (star-ups, selling and re-buying, other units)", () => {
    let g = apply(gsOf({ stage: "2-1" }), { type: "UnitStarSet", unitId: "jhin", stars: 1 });
    g = apply(g, { type: "StageSet", stage: "2-2" });
    g = apply(g, { type: "UnitStarSet", unitId: "jhin", stars: 2 });
    assert.equal(g
      .acquired?.jhin, "2-1", "2★ does not re-record");
    g = apply(g, { type: "UnitStarSet", unitId: "jhin", stars: 0 });
    g = apply(g, { type: "StageSet", stage: "3-1" });
    g = apply(g, { type: "UnitStarSet", unitId: "jhin", stars: 1 });
    assert.equal(g
      .acquired?.jhin, "2-1", "selling and re-buying keeps the first stage");
    g = apply(g, { type: "UnitStarSet", unitId: "mel", stars: 1 });
    assert.deepEqual({ ...g.acquired }, { jhin: "2-1", mel: "3-1" });
  });

  it("does not record anything for events that leave ownership alone (stage, gold, gear)", () => {
    const g = apply(gsOf({ stage: "2-1", stars: Object.assign(ctx.coach.state.emptyStars(), { jhin: 1 }) }), { type: "StageSet", stage: "4-1" });
    assert.equal(g.acquired, undefined, "units owned before tracking started are never back-filled");
    assert.equal(apply(g, { type: "GoldChanged", gold: 10 }).acquired, undefined);
  });

  it("Reset and StateReplaced (RESET / load) drop the map", () => {
    const g = apply(gsOf(), { type: "UnitStarSet", unitId: "jhin", stars: 1 });
    assert.ok(g.acquired);
    assert.equal(apply(g, { type: "Reset" }).acquired, undefined);
    assert.equal(apply(g, { type: "StateReplaced", state: gsOf() }).acquired, undefined);
  });

  it("is backward compatible: missing / invalid field is absent, GameState round-trips, key omitted when empty", () => {
    const st = jhinState();
    assert.ok(!("acquired" in st));
    const gs = ctx
      .gameStateFactory
      .fromCoachState(st);
    assert.ok(!("acquired" in gs), "no key on a state without the field");
    assert.ok(!("acquired" in ctx
      .gameStateFactory
      .toCoachState(gs)));
    const junk = ctx
      .gameStateFactory
      .fromCoachState(Object.assign({}, st, {
      acquired: { jhin: "2-1", nope: "2-1", mel: 5, nasus: "" } as unknown as Record<string, string>
    }));
    assert.deepEqual({ ...junk.acquired }, { jhin: "2-1" }, "unknown ids, non-strings and blanks are dropped");
    const back = ctx
      .gameStateFactory
      .toCoachState(junk);
    assert.deepEqual({ ...back.acquired }, { jhin: "2-1" });
    assert.ok(Object.isFrozen(junk.acquired));
    assert.deepEqual({ ...ctx
      .coach
      .state
      .sanitizeAcquired(null) }, {});
    assert.deepEqual({ ...ctx
      .coach
      .state
      .sanitizeAcquired(["jhin"]) }, {});
  });

  it("other strategies never get the field (Hyperpop Reroll, Ionic Spark)", () => {
    ["hyperpop-reroll", "ionic"].forEach((strategy) => {
      ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy });
      const base = Object.assign({}, ctx.coach.state.defaultState(), { set: "set19", strategy });
      let g = ctx
        .gameStateFactory
        .fromCoachState(base);
      g = apply(g, { type: "UnitStarSet", unitId: "ziggs", stars: 1 });
      g = apply(g, { type: "PlacedChanged", placed: [{ id: "katarina", pos: [3, 2], stars: 1 }] });
      assert.equal(g.acquired, undefined, `${strategy}: no acquired map`);
      assert.ok(!("acquired" in g));
    });
  });

  it("app: setStar / toggleUnit record under Jhin, RESET clears, undo-free re-adds keep the first stage", () => {
    app.ready = true;
    app.actionLog = [];
    app.st = jhinState({ stage: "2-1" });
    app.setStar("jhin", 1);
    assert.equal(app
      .st
      .acquired?.jhin, "2-1");
    app.dispatchGameEvent({ type: "StageIncrement" });
    app.setStar("jhin", 2);
    app.toggleUnit("katarina");
    assert.deepEqual({ ...app
      .st
      .acquired }, { jhin: "2-1", katarina: "2-2" });
    app.toggleUnit("katarina");
    app.dispatchGameEvent({ type: "StageIncrement" });
    app.toggleUnit("katarina");
    assert.equal(app
      .st
      .acquired?.katarina, "2-2", "toggle off then on later keeps the first stage");
    app.resetAll();
    assert.equal(app
      .st
      .acquired, undefined);
  });

  it("app: persisted game file carries the map (snapshot) and restores it; absent for other strategies", () => {
    app.ready = true;
    app.actionLog = [];
    app.st = jhinState({ stage: "3-2" });
    app.setStar("nasus", 1);
    const text = app.formatGameFile();
    assert.match(text, /"acquired":\{"nasus":"3-2"\}/);
    app.resetAll();
    assert.equal(app
      .st
      .acquired, undefined);
    const loaded = app.loadGameFile(text);
    assert.ok(loaded.ok, loaded.error);
    assert.deepEqual({ ...app
      .st
      .acquired }, { nasus: "3-2" });

    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    app.st = Object.assign({}, ctx.coach.state.defaultState(), { set: "set19", strategy: "hyperpop-reroll", stage: "3-2" });
    app.setStar("ziggs", 1);
    assert.ok(!/acquired/.test(app.formatGameFile()), "Hyperpop game files are byte-for-byte unchanged");

    app.st = jhinState({ stage: "3-2" });
    const legacy = app.formatGameFile();
    assert.ok(!/acquired/.test(legacy));
    assert.ok(app
      .loadGameFile(legacy)
      .ok);
    assert.equal(app
      .st
      .acquired, undefined, "old game files load without the field");
  });
});
