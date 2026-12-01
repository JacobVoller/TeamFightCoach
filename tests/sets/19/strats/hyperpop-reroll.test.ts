import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

class Set19Suite {
  ctx: CoachVm;
  sets: CoachVm["coach"]["sets"];
  state: CoachVm["coach"]["state"];
  strategy: StrategyDef;

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.sets = ctx.coach.sets;
    this.state = ctx.coach.state;
    this.strategy = ctx.set19HyperpopRerollStrategy;
  }

  activate(): void {
    this.sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  }

  st(over?: Partial<CoachState>): CoachState {
    this.state.defaultState();
    this.activate();
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" }, over);
    this.activate();
    if (over && over.stars) next.stars = Object.assign(this.state.emptyStars(), over.stars);
    else next.stars = this.state.emptyStars();
    if (over && over.extras) next.extras = Object.assign(this.state.emptyExtras(), over.extras);
    else next.extras = this.state.emptyExtras();
    if (over && over.comps) next.comps = Object.assign(this.state.emptyComps(), over.comps);
    if (over && over.gear) next.gear = Object.assign(this.state.emptyGear(), over.gear);
    else next.gear = this.state.emptyGear();
    return next;
  }

  posOf(placed: PlacedUnit[], id: string): PosCoord | null {
    const p = placed.find((x) => x.id === id);
    return p && p.pos ? [p.pos[0], p.pos[1]] : null;
  }
}

const suite = new Set19Suite(loadCoach());

describe("set19-hyperpop-reroll", () => {
  it("registers Set 19 with Hyperpop Reroll default; empty resolve picks latest set", () => {
    const set19 = suite.sets.findSet("set19");
    assert.ok(set19);
    assert.equal(set19.number, 19);
    assert.match(set19.name, /Prismatic Tour|Set 19/);
    assert.ok(Array.isArray(set19.units));
    assert.ok(set19.units.some((u) => u.id === "tristana"));

    const ids = suite.sets.strategiesForSet("set19").map((s) => s.id);
    assert.deepEqual(JSON.parse(JSON.stringify(ids)), ["hyperpop-reroll", "ionic", "jhin"]);

    const latest = suite.sets.latestSet();
    assert.ok(latest);
    assert.equal(latest.id, "set19");
    assert.equal(latest.number, 19);

    const resolved = suite.sets.resolveSetAndStrategy("", "");
    assert.equal(resolved.set, "set19");
    assert.equal(resolved.strategy, "hyperpop-reroll");
    assert.equal(suite.sets.resolveSetAndStrategy("set19", "default").strategy, "hyperpop-reroll");

    suite.activate();
    assert.equal(suite.sets.activeSet().id, "set19");
    assert.equal(suite.sets.activeStrategy().id, "hyperpop-reroll");
    assert.equal(suite.sets.activeStrategy().name, "Hyperpop Reroll");
    assert.equal(suite.strategy.id, "hyperpop-reroll");
    assert.equal(suite.strategy.name, "Hyperpop Reroll");
  });

  it("merges Set 19 units into UNIT and activeUnits / allKnownUnits", () => {
    suite.activate();
    assert.ok(suite.ctx.UNIT.ziggs);
    assert.ok(suite.ctx.UNIT.tristana);
    assert.ok(suite.ctx.UNIT.kobuko);
    assert.equal(suite.ctx.UNIT.tristana.ranked[0], "ie");
    assert.ok(suite.ctx.UNIT.ziggs.traits.includes("Arcanist"));
    assert.ok(suite.ctx.UNIT.lulu.traits.includes("Choreographer"));
    assert.ok(suite.ctx.UNIT.tristana.traits.includes("Hitmaker"));
    assert.ok(suite.ctx.UNIT.teemo.traits.includes("Hype Man"));
    assert.ok(suite.ctx.UNIT.swain.traits.includes("Rock"));
    assert.ok(!suite.ctx.UNIT.garen.traits.includes("Frontman"));
    assert.ok(suite.ctx.UNIT.garen.traits.includes("Synthwave"));
    assert.equal(suite.ctx.UNIT.leona19.cost, 4);
    assert.equal(suite.ctx.UNIT.leona.cost, 1);
    // JSON round-trip copies out of the vm realm (cross-context deepStrictEqual fails on strings).
    const activeIds = JSON.parse(JSON.stringify(suite.sets.activeUnits().map((u) => u.id)));
    ["ziggs", "tristana", "kobuko", "teemo", "swain", "garen", "lulu", "jinx", "gwen", "jhin", "thresh", "leona19"].forEach((id) => {
      assert.ok(activeIds.includes(id), `missing ${id}`);
    });
    // No unit id appears in more than one set's roster
    const set18 = suite.sets.findSet("set18")!.units.map((u) => u.id);
    const set19ids = suite.sets.findSet("set19")!.units.map((u) => u.id);
    set19ids.forEach((id) => {
      assert.ok(!set18.includes(id), `id clash: ${id}`);
    });
    const known = suite.sets.allKnownUnits().map((u) => u.id);
    assert.ok(known.includes("kayle"));
    assert.ok(known.includes("ziggs"));
    assert.equal(suite.state.emptyStars().ziggs, 0);
    // Active-set stars table — Set 18 ids are not present while Set 19 is active.
    assert.equal(suite.state.emptyStars().kayle, undefined);
  });

  it("owned pool / board ignore Set 18 stars after switching to Set 19", () => {
    suite.sets.applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const prior: CoachState = Object.assign(suite.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      stars: Object.assign(suite.state.emptyStars(), { kayle: 3, leona: 2 }),
      placed: [
        { id: "kayle", pos: [3, 6] as PosCoord, stars: 3 },
        { id: "leona", pos: [0, 3] as PosCoord, stars: 2 }
      ]
    });
    suite.sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const st: CoachState = suite.state.isolateRoster(Object.assign({}, prior, { set: "set19", strategy: "hyperpop-reroll" }));
    st.stars = Object.assign(suite.state.emptyStars(), st.stars, { ziggs: 1, kobuko: 1 });
    assert.equal(st.stars.kayle || 0, 0);
    assert.ok(!(st.placed || []).some((p) => p.id === "kayle"));
    const pool = suite.ctx.ownedPlacedPool(st, st.placed || []);
    assert.ok(!pool.some((p) => p.id === "kayle"));
    assert.ok(pool.some((p) => p.id === "ziggs"));
    const notes = suite.strategy.itemNotes!(st);
    assert.ok(!notes.some((n) => /Kayle/i.test(typeof n === "string" ? n : n.text)));
  });

  it("suggestBuilds crafts when halves are already worn on the target", () => {
    const s = suite.st({
      level: "7",
      stage: "4-1",
      stars: { ziggs: 2, kobuko: 2, tristana: 2, lulu: 2 },
      comps: { bow: 0, rod: 0 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "comp", id: "bow" }, { kind: "comp", id: "rod" }, null]
      }),
      placed: [
        { id: "ziggs", pos: [3, 4] as PosCoord, stars: 2 },
        { id: "kobuko", pos: [0, 3] as PosCoord, stars: 2 },
        { id: "tristana", pos: [3, 6] as PosCoord, stars: 2 },
        { id: "lulu", pos: [3, 3] as PosCoord, stars: 2 }
      ]
    });
    const built = suite.sets.suggestBuilds(s, true);
    assert.ok(built.builds.some((b) => b.unit === "ziggs" && b.item.id === "rb"));
  });

  it("early stage: craft / item-on-2★-Ziggs unlock language", () => {
    const s = suite.st({
      level: "4", gold: "20", stage: "2-3",
      stars: { ziggs: 2 }
    });
    const focus = suite.sets.decide(s);
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /Ziggs/i);
    assert.match(blob, /item|unlock|Kobuko/i);
    assert.equal(focus.eclipse, null);
  });

  it("level 5, gold > 50, missing 3★ → ROLL and stay 5", () => {
    const s = suite.st({
      level: "5", gold: "56", stage: "3-2",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 1 }
    });
    const focus = suite.sets.decide(s);
    assert.equal(focus.action, "ROLL");
    assert.equal(focus.eclipse, true);
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /ROLL/i);
    assert.match(blob, /STAY at level 5|Hold XP/i);
    assert.doesNotMatch(blob, /BUY XP to level 6/);
  });

  it("all STAR3 done → LEVEL toward 6 at 4-1", () => {
    const s = suite.st({
      level: "5", gold: "50", stage: "4-1", xp: "0",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, tristana: 3 }
    });
    const focus = suite.sets.decide(s);
    assert.equal(focus.action, "LEVEL");
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /level 6|BUY XP/i);
    assert.match(blob, /Swain|Garen|Teemo|Frontman|Hyperpop/i);
  });

  it("positions: Kobuko front, Tristana back", () => {
    const s = suite.st({
      level: "5", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      placed: [
        { id: "ziggs", pos: [0, 0], stars: 2 },
        { id: "kobuko", pos: [3, 6], stars: 2 },
        { id: "lulu", pos: [0, 1], stars: 2 },
        { id: "tristana", pos: [0, 3], stars: 2 }
      ]
    });
    const placed = suite.sets.suggestPositions(s.placed, s);
    const kobuko = suite.posOf(placed, "kobuko");
    const trist = suite.posOf(placed, "tristana");
    assert.ok(kobuko);
    assert.ok(trist);
    assert.equal(kobuko[0], 0, "Kobuko should be front row");
    assert.equal(trist[0], 3, "Tristana should be back row");
    assert.ok(trist[1] >= 4, "Tristana toward back corner");
  });

  it("builds: Tristana gets IE / LW / Shojin when comps allow", () => {
    const s = suite.st({
      level: "5", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      comps: { sword: 2, gloves: 2, bow: 1, tear: 1 },
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ]
    });
    const built = suite.sets.suggestBuilds(s, suite.state.eclOf(s));
    const tristBuilds = built.builds.filter((b) => b.unit === "tristana");
    assert.ok(tristBuilds.length, "should suggest items for Tristana");
    const ids = tristBuilds.map((b) => b.item.id);
    assert.ok(ids.includes("ie") || ids.includes("lw") || ids.includes("shojin"),
      `Tristana BiS among suggestions, got: ${  ids.join(",")}`);
  });

  it("hasLunarEmblem is always false; pivot path is STRATEGY text", () => {
    suite.activate();
    const s = suite.st({ level: "5", stage: "4-2", stars: {} });
    assert.equal(suite.sets.activeStrategy().hasLunarEmblem(s), false);
    const focus = suite.sets.decide(s);
    assert.equal(focus.eclipse, false);
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /STRATEGY:.*Jinx|Jhin|Ionic|Classical/i);
  });

  it("eclipsePlan unlocks with Kobuko or late Ziggs; false when opener dead", () => {
    const strat = suite.sets.activeStrategy();
    assert.equal(strat.eclipsePlan(["kobuko"], 0, 0, "2-1", false), true);
    assert.equal(strat.eclipsePlan(["ziggs"], 0, 0, "3-2", false), true);
    assert.equal(strat.eclipsePlan(["ziggs"], 0, 0, "4-1", false), true);
    assert.equal(strat.eclipsePlan([], 0, 0, "3-1", false), null);
    assert.equal(strat.eclipsePlan([], 0, 0, "4-1", false), false);
  });

  it("saveLine / buyXpLine / roll helpers for Hyperpop econ", () => {
    const s19 = suite.strategy;
    assert.equal(s19.saveLine!(10, 50), "SAVE to 50 gold.");
    assert.equal(s19.saveLine!(50, 50), null);
    assert.equal(s19.saveLine!(10, 0), null);
    const buy = s19.buyXpLine!(suite.st({ level: "5", xp: "0", gold: "40", interestDisabled: true }), 6)!;
    assert.match(buy, /BUY XP to level 6/);
    const save = s19.buyXpLine!(suite.st({ level: "5", xp: "0", gold: "0", interestDisabled: false }), 6)!;
    assert.match(save, /^SAVE/);
  });

  it("level 4 before 2-3 HOLDs; at 2-3 with gold LEVELs", () => {
    const hold = suite.sets.decide(suite.st({
      level: "3", gold: "20", stage: "2-1",
      stars: { ziggs: 1 }
    }));
    assert.equal(hold.action, "HOLD");
    const level = suite.sets.decide(suite.st({
      level: "3", gold: "40", stage: "2-3", xp: "0",
      stars: { ziggs: 2 }
    }));
    assert.equal(level.action, "LEVEL");
    assert.match((level.reasons || []).join(" "), /level 4|BUY XP/i);
  });

  it("level 5 push at 3-2 and low-HP bleed spend", () => {
    const level = suite.sets.decide(suite.st({
      level: "4", gold: "40", stage: "3-2", xp: "0",
      stars: { ziggs: 2, kobuko: 1 }
    }));
    assert.equal(level.action, "LEVEL");
    const bleed = suite.sets.decide(suite.st({
      level: "5", gold: "20", hp: "20", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, lulu: 1, tristana: 1 }
    }));
    assert.match((bleed.reasons || []).join(" "), /Under 20 HP|stabilize/i);
  });

  it("missing 3★ after leveling past 5 still ROLLs", () => {
    const focus = suite.sets.decide(suite.st({
      level: "6", gold: "60", stage: "4-2",
      stars: { ziggs: 3, kobuko: 3, lulu: 2, tristana: 3 }
    }));
    assert.equal(focus.action, "ROLL");
    assert.match((focus.reasons || []).join(" "), /Lulu|3-star|Do not push/i);
  });

  it("all STAR3 at level 6 before 5-1 HOLDs; at 5-1 LEVELs to 7", () => {
    const hold = suite.sets.decide(suite.st({
      level: "6", gold: "40", stage: "4-5",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, tristana: 3 }
    }));
    assert.equal(hold.action, "HOLD");
    const level = suite.sets.decide(suite.st({
      level: "6", gold: "50", stage: "5-1", xp: "0",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, tristana: 3 }
    }));
    assert.equal(level.action, "LEVEL");
    assert.match((level.reasons || []).join(" "), /level 7|BUY XP/i);
  });

  it("placementNotes flags wrong rows and bench extras", () => {
    const s = suite.st({
      level: "5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      placed: [
        { id: "tristana", pos: [0, 3], stars: 2 },
        { id: "kobuko", pos: [3, 3], stars: 2 },
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "lulu", pos: [3, 2], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 1 }
      ]
    });
    const notes = suite.sets.placementNotes(s.placed, s);
    const blob = (notes.notes || []).join(" | ");
    assert.match(blob, /MOVE Tristana to the back row|MOVE Kobuko to the front row|BENCH/i);
    assert.ok(notes.bad.tristana || notes.bad.kobuko || notes.bad.teemo);
  });

  it("itemDest crafts unlock item on 2★ Ziggs before Kobuko", () => {
    const s = suite.st({
      level: "4",
      stars: { ziggs: 2 },
      placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }]
    });
    const dest = suite.sets.itemDest(suite.ctx.ITEM.rb, null, s, null, {});
    assert.equal(dest, "ziggs");
  });

  it("itemDest prefers Tristana for carry items once board is online", () => {
    const s = suite.st({
      level: "5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ]
    });
    const dest = suite.sets.itemDest(suite.ctx.ITEM.ie, null, s, true, {});
    assert.equal(dest, "tristana");
  });

  it("itemNotes moves carry loot off tanks onto Tristana", () => {
    const s = suite.st({
      level: "5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kobuko: [{ kind: "item", id: "ie" }, null, null],
        tristana: [null, null, null]
      }),
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ]
    });
    const notes = suite.sets.itemNotes(s);
    const blob = notes.map((n) => (typeof n === "string" ? n : n.text)).join(" | ");
    assert.match(blob, /MOVE .+ off Kobuko onto Tristana/i);
  });

  it("suggestedActions order craft/place/econ and include builds", () => {
    const s = suite.st({
      level: "5", gold: "56", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      comps: { sword: 2, gloves: 2, bow: 1, tear: 1, vest: 1, cloak: 1 },
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ]
    });
    const focus = suite.sets.decide(s);
    const spots = suite.sets.placementNotes(s.placed, s);
    const mistakes = suite.sets.itemNotes(s);
    const built = suite.sets.suggestBuilds(s, focus.eclipse);
    const actions = suite.sets.suggestedActions(s, focus, spots, mistakes, built);
    assert.ok(actions.length > 0);
    const texts = actions.map((a) => a.text || "").join(" | ");
    assert.match(texts, /COMBINE|PLACE|ROLL|HOLD|BUY|LEVEL|MOVE|STRATEGY/i);
  });

  it("suggestBuilds parks components and can emit pickLine", () => {
    const s = suite.st({
      level: "5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      comps: { sword: 1 },
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ]
    });
    const built = suite.sets.suggestBuilds(s, true);
    assert.ok(built.places.length || built.pickLine);
    if (built.pickLine) assert.match(built.pickLine, /Need a second component|Pick/i);
  });

  it("low lobby players forces spend-all messaging", () => {
    const focus = suite.sets.decide(suite.st({
      level: "5", gold: "30", stage: "4-2", players: "2",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 1 }
    }));
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /2 players left|Spend all gold|ROLL/i);
  });
});
