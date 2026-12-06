import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

class IonicSuite {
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
      .applyActiveFromState({ set: "set19", strategy: "ionic" });
  }

  st(over?: Partial<CoachState>): CoachState {
    this
      .state
      .defaultState();
    this.activate();
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "ionic" }, over);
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

const suite = new IonicSuite(loadCoach());

describe("set19-ionic", () => {
  it("registers Ionic Spark strategy", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "ionic" });
    assert.equal(suite
      .sets
      .activeStrategy()
      .name, "Ionic Spark");
    assert.equal(suite
      .sets
      .activeStrategy()
      .id, "ionic");
  });

  it("set data: Jinx / Gwen / Tibbers / Leona19 costs and traits", () => {
    suite.activate();
    assert.equal(suite
      .ctx
      .UNIT
      .jinx
      .cost, 4);
    assert.ok(suite.ctx.UNIT.jinx.traits.includes("Ionic Spark"));
    assert.ok(suite.ctx.UNIT.jinx.traits.includes("Hitmaker"));
    assert.equal(suite
      .ctx
      .UNIT
      .gwen
      .cost, 5);
    assert.equal(suite
      .ctx
      .UNIT
      .tibbers
      .cost, 3);
    assert.equal(suite
      .ctx
      .UNIT
      .leona19
      .cost, 4);
  });

  it("Fast 9 leveling checkpoints: 4@2-1, 5@2-5, 6@3-2, 7@3-6, 8@4-2, then toward 9", () => {
    const l4 = suite
      .sets
      .decide(suite.st({ level: "3", gold: "40", stage: "2-1", xp: "0", stars: { elise: 1, annie: 1 } }));
    assert.equal(l4.action, "LEVEL");
    assert.match((l4.reasons || []).join(" "), /level 4|BUY XP/i);

    const hold5 = suite
      .sets
      .decide(suite.st({ level: "4", gold: "40", stage: "2-4", xp: "0", stars: { elise: 1, annie: 1 } }));
    assert.equal(hold5.action, "HOLD");

    const l5 = suite
      .sets
      .decide(suite.st({ level: "4", gold: "40", stage: "2-5", xp: "0", stars: { elise: 1, annie: 1 } }));
    assert.equal(l5.action, "LEVEL");

    const l6 = suite
      .sets
      .decide(suite.st({ level: "5", gold: "40", stage: "3-2", xp: "0", stars: { elise: 1, annie: 2, shyvana: 1 } }));
    assert.equal(l6.action, "LEVEL");

    const l7 = suite
      .sets
      .decide(suite.st({ level: "6", gold: "48", stage: "3-6", xp: "0", stars: { elise: 1, annie: 2, shyvana: 1 } }));
    assert.equal(l7.action, "LEVEL");

    const l8 = suite
      .sets
      .decide(suite.st({ level: "7", gold: "60", stage: "4-2", xp: "0", stars: { elise: 1, annie: 2, shyvana: 1, jinx: 1 } }));
    assert.equal(l8.action, "LEVEL");

    const to9 = suite
      .sets
      .decide(suite.st({
      level: "8", gold: "80", stage: "4-5", xp: "0",
      stars: { shyvana: 2, jinx: 2, annie: 2, tibbers: 1, gwen: 1 }
    }));
    assert.equal(to9.action, "LEVEL");
    assert.doesNotMatch((to9.reasons || []).join(" "), /Do not level to 9/);
  });

  it("level 5 with 56 gold does not slow roll for Annie 3", () => {
    const focus = suite
      .sets
      .decide(suite.st({
      level: "5", gold: "56", stage: "3-2",
      stars: { annie: 2, elise: 2, yunara: 1 }
    }));
    assert.doesNotMatch((focus.reasons || []).join(" "), /STAY at level 5/);
  });

  it("positions: Shyvana front, Jinx back corner, Annie in front of Tibbers", () => {
    const s = suite.st({
      level: "8",
      stars: { shyvana: 2, jinx: 2, tibbers: 1, annie: 2, gwen: 1 },
      placed: [
        { id: "shyvana", pos: [3, 0], stars: 2 },
        { id: "jinx", pos: [0, 0], stars: 2 },
        { id: "tibbers", pos: [0, 4], stars: 1 },
        { id: "annie", pos: [3, 6], stars: 2 },
        { id: "gwen", pos: [3, 5], stars: 1 }
      ]
    });
    const placed = suite
      .sets
      .suggestPositions(s.placed, s);
    const shy = suite.posOf(placed, "shyvana");
    const jinx = suite.posOf(placed, "jinx");
    const annie = suite.posOf(placed, "annie");
    const tib = suite.posOf(placed, "tibbers");
    assert.ok(shy); assert.equal(shy[0], 0);
    assert.ok(jinx); assert.equal(jinx[0], 3); assert.ok(jinx[1] >= 4);
    assert.ok(annie); assert.ok(!(annie[0] === 3 && annie[1] >= 6), "Annie not in Jinx corner");
    assert.ok(tib);
    assert.ok(annie[0] <= 1 || Math.abs(annie[1] - tib[1]) <= 1);

    const notes = suite
      .sets
      .placementNotes([
      { id: "jinx", pos: [0, 3], stars: 2 },
      { id: "shyvana", pos: [3, 3], stars: 2 }
    ], s);
    const blob = (notes.notes || []).join(" | ");
    assert.match(blob, /Jinx|back|Shyvana|front/i);
  });

  it("items: tank crafts to Shyvana; Rageblade/IE/LW to Jinx", () => {
    const tank = suite.st({
      level: "7",
      stars: { shyvana: 1, annie: 2, elise: 1 },
      comps: { vest: 1, cloak: 1, belt: 1 },
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 1 },
        { id: "annie", pos: [1, 4], stars: 2 },
        { id: "elise", pos: [0, 2], stars: 1 }
      ]
    });
    const builtTank = suite
      .sets
      .suggestBuilds(tank, true);
    assert.ok(builtTank.builds.some((b) => b.unit === "shyvana" && (b
      .item
      .id === "gargoyle" || b
      .item
      .id === "warmog" || b
      .item
      .id === "visage")));

    const carry = suite.st({
      level: "7",
      stars: { shyvana: 2, jinx: 1 },
      comps: { sword: 1, bow: 1, gloves: 2 },
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 2 },
        { id: "jinx", pos: [3, 6], stars: 1 }
      ]
    });
    const builtCarry = suite
      .sets
      .suggestBuilds(carry, true);
    const jinxIds = builtCarry
      .builds
      .filter((b) => b.unit === "jinx")
      .map((b) => b
      .item
      .id);
    assert.ok(jinxIds.includes("rb") || jinxIds.includes("ie") || jinxIds.includes("lw"));
    assert.ok(!builtCarry
      .builds
      .some((b) => b.unit === "shyvana" && (b
      .item
      .id === "rb" || b
      .item
      .id === "ie" || b
      .item
      .id === "lw")));
    assert.equal(suite.sets.itemDest(suite
      .ctx
      .ITEM
      .rb, null, carry, true, {}), "jinx");
  });

  it("STRATEGY mentions Jinx 3-item / level-7 unlock when Shyvana holds 3 items", () => {
    const s = suite.st({
      level: "7", stage: "4-1", gold: "30",
      stars: { shyvana: 2, annie: 2, jinx: 0 },
      gear: Object.assign(suite.state.emptyGear(), {
        shyvana: [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "warmog" }, { kind: "item", id: "visage" }]
      }),
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 2 },
        { id: "annie", pos: [1, 4], stars: 2 }
      ]
    });
    const focus = suite
      .sets
      .decide(s);
    assert.match((focus.reasons || []).join(" | "), /Jinx quest|3 items/i);
  });

  it("pivot when Ionic dead with Hyperpop opener", () => {
    const s = suite.st({
      level: "5", stage: "4-2", gold: "20",
      stars: { ziggs: 2, kobuko: 0 }
    });
    const focus = suite
      .sets
      .decide(s);
    assert.equal(focus.eclipse, false);
    assert.match((focus.reasons || []).join(" | "), /PIVOT to Hyperpop Reroll/);
  });
});
