import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

class JhinSuite {
  ctx: CoachVm;
  sets: CoachVm["coach"]["sets"];
  state: CoachVm["coach"]["state"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.sets = ctx
      .coach
      .sets;
    this.state = ctx
      .coach
      .state;
  }

  activate(): void {
    this
      .sets
      .applyActiveFromState({ set: "set19", strategy: "jhin" });
  }

  st(over?: Partial<CoachState>): CoachState {
    this
      .state
      .defaultState();
    this.activate();
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "jhin" }, over);
    this.activate();
    if (over && over.stars)
      next.stars = Object.assign(this.state.emptyStars(), over.stars);
    else
      next.stars = this
        .state
        .emptyStars();

    if (over && over.comps)
      next.comps = Object.assign(this.state.emptyComps(), over.comps);

    if (over && over.gear)
      next.gear = Object.assign(this.state.emptyGear(), over.gear);
    else
      next.gear = this
        .state
        .emptyGear();

    return next;
  }

  posOf(placed: PlacedUnit[], id: string): PosCoord | null {
    const p = placed.find((x) => x.id === id);
    return p && p.pos
      ? [p.pos[0], p.pos[1]]
      : null;
  }
}

const suite = new JhinSuite(loadCoach());

describe("set19-jhin", () => {
  it("registers Classical Jhin strategy", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "jhin" });
    assert.equal(suite
      .sets
      .activeStrategy()
      .name, "Classical Jhin");
    assert.equal(suite
      .sets
      .activeStrategy()
      .id, "jhin");
  });

  it("set data: Jhin / Nasus / Thresh / Smeech / Vladimir", () => {
    suite.activate();
    assert.equal(suite
      .ctx
      .UNIT
      .jhin
      .cost, 4);
    assert.ok(suite.ctx.UNIT.jhin.traits.includes("Classical"));
    assert.ok(suite.ctx.UNIT.jhin.traits.includes("Encore"));
    assert.equal(suite
      .ctx
      .UNIT
      .nasus
      .cost, 2);
    assert.equal(suite
      .ctx
      .UNIT
      .thresh
      .cost, 4);
    assert.equal(suite
      .ctx
      .UNIT
      .smeech
      .cost, 7);
    assert.equal(suite
      .ctx
      .UNIT
      .vladimir
      .cost, 5);
    const early = suite
      .sets
      .decide(suite.st({
      level: "4", gold: "20", stage: "2-5",
      stars: { katarina: 1 }
    }));
    // Nasus is shop Classical / Bodyguard — not framed as an unlock target
    assert.doesNotMatch((early.reasons || []).join(" "), /Nasus is an unlock|unlock Nasus/i);
  });

  it("Fast 9 leveling: 4@2-1 … 8@4-2, then toward 9", () => {
    assert.equal(suite
      .sets
      .decide(suite.st({
      level: "3", gold: "40", stage: "2-1", xp: "0", stars: { katarina: 1, nasus: 1 }
    }))
      .action, "LEVEL");

    assert.equal(suite
      .sets
      .decide(suite.st({
      level: "4", gold: "40", stage: "2-5", xp: "0", stars: { katarina: 1, nasus: 1 }
    }))
      .action, "LEVEL");

    assert.equal(suite
      .sets
      .decide(suite.st({
      level: "5", gold: "40", stage: "3-2", xp: "0", stars: { katarina: 1, nasus: 1, jhin: 1 }
    }))
      .action, "LEVEL");

    assert.equal(suite
      .sets
      .decide(suite.st({
      level: "6", gold: "56", stage: "3-7", xp: "0", stars: { katarina: 1, nasus: 2, jhin: 1 }
    }))
      .action, "LEVEL");

    assert.equal(suite
      .sets
      .decide(suite.st({
      level: "7", gold: "60", stage: "4-2", xp: "0", stars: { nasus: 2, jhin: 1, thresh: 1 }
    }))
      .action, "LEVEL");

    const stable9 = suite
      .sets
      .decide(suite.st({
      level: "8", gold: "80", stage: "5-1", xp: "0", hp: "80",
      stars: { jhin: 2, thresh: 2, nasus: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        jhin: [{ kind: "item", id: "lw" }, { kind: "item", id: "ie" }, null]
      })
    }));
    assert.equal(stable9.action, "LEVEL");
    assert.doesNotMatch((stable9.reasons || []).join(" "), /Do not level to 9/);

    const weakRoll = suite
      .sets
      .decide(suite.st({
      level: "8", gold: "40", stage: "5-1", xp: "0", hp: "30",
      stars: { jhin: 1, nasus: 1 }
    }));
    assert.equal(weakRoll.action, "ROLL");
  });

  it("positions: Jhin back corner, Thresh front; Vladimir unlock solo front", () => {
    const normal = suite.st({
      level: "9",
      stars: { jhin: 2, thresh: 2, nasus: 2, vladimir: 1, mel: 1 },
      placed: [
        { id: "jhin", pos: [0, 0], stars: 2 },
        { id: "thresh", pos: [3, 3], stars: 2 },
        { id: "nasus", pos: [0, 2], stars: 2 },
        { id: "vladimir", pos: [3, 3], stars: 1 },
        { id: "mel", pos: [3, 5], stars: 1 }
      ]
    });
    const placed = suite
      .sets
      .suggestPositions(normal.placed, normal);
    const jhin = suite.posOf(placed, "jhin");
    const thresh = suite.posOf(placed, "thresh");
    assert.ok(jhin); assert.equal(jhin[0], 3); assert.ok(jhin[1] >= 4);
    assert.ok(thresh); assert.equal(thresh[0], 0);

    const unlock = suite.st({
      level: "8",
      stars: { jhin: 2, thresh: 2, nasus: 2, mel: 1, lucian: 1 },
      placed: [
        { id: "jhin", pos: [3, 6], stars: 2 },
        { id: "thresh", pos: [0, 3], stars: 2 },
        { id: "nasus", pos: [0, 2], stars: 2 },
        { id: "mel", pos: [3, 5], stars: 1 },
        { id: "lucian", pos: [3, 4], stars: 1 }
      ]
    });
    const uPlaced = suite
      .sets
      .suggestPositions(unlock.placed, unlock);
    const front = uPlaced.filter((p) => p.pos[0] <= 1);
    assert.equal(front.length, 1);
    const notes = suite
      .sets
      .placementNotes(unlock.placed, unlock);
    assert.match((notes.notes || []).join(" | "), /Vladimir unlock/i);

    const after = suite.st({
      level: "8",
      stars: { jhin: 2, thresh: 2, nasus: 2, vladimir: 1 },
      placed: [
        { id: "jhin", pos: [3, 6], stars: 2 },
        { id: "thresh", pos: [0, 3], stars: 2 },
        { id: "nasus", pos: [0, 2], stars: 2 },
        { id: "vladimir", pos: [3, 3], stars: 1 }
      ]
    });
    const aPlaced = suite
      .sets
      .suggestPositions(after.placed, after);
    assert.ok(aPlaced
      .filter((p) => p.pos[0] === 0)
      .length >= 2);
  });

  it("items: LW/IE/DB on Jhin; Crownguard/Gargoyle on Thresh", () => {
    const s = suite.st({
      level: "8",
      stars: { jhin: 2, thresh: 2 },
      comps: { sword: 2, bow: 1, gloves: 1, vest: 1, cloak: 1, rod: 1 },
      placed: [
        { id: "jhin", pos: [3, 6], stars: 2 },
        { id: "thresh", pos: [0, 3], stars: 2 }
      ]
    });
    const built = suite
      .sets
      .suggestBuilds(s, true);
    assert.ok(built.builds.some((b) => b.unit === "jhin" && (b
      .item
      .id === "lw" || b
      .item
      .id === "ie" || b
      .item
      .id === "db")));
    assert.ok(!built
      .builds
      .some((b) => b.unit === "thresh" && (b
      .item
      .id === "lw" || b
      .item
      .id === "ie" || b
      .item
      .id === "db")));
    assert.ok(built.builds.some((b) => b.unit === "thresh" && (b
      .item
      .id === "crown" || b
      .item
      .id === "gargoyle" || b
      .item
      .id === "visage")));
  });

  it("STRATEGY by 2-5 mentions Classical / Thresh if Classical not active", () => {
    const focus = suite
      .sets
      .decide(suite.st({
      level: "4", gold: "20", stage: "2-5",
      stars: { katarina: 1 }
    }));
    assert.match((focus.reasons || []).join(" | "), /Classical|Thresh/i);
  });

  it("pivot when Jhin dead with Hyperpop opener", () => {
    const focus = suite
      .sets
      .decide(suite.st({
      level: "5", stage: "4-2", gold: "20",
      stars: { ziggs: 2 }
    }));
    assert.equal(focus.eclipse, false);
    assert.match((focus.reasons || []).join(" | "), /PIVOT to Hyperpop Reroll|PIVOT to Ionic Spark/);
  });
});
