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
    this.sets = ctx
      .coach
      .sets;
    this.state = ctx
      .coach
      .state;
    this.strategy = ctx.set19HyperpopRerollStrategy;
  }

  activate(): void {
    this
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  }

  st(over?: Partial<CoachState>): CoachState {
    this
      .state
      .defaultState();
    this.activate();
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" }, over);
    this.activate();
    if (over && over.stars)
      next.stars = Object.assign(this.state.emptyStars(), over.stars);
    else
      next.stars = this
        .state
        .emptyStars();

    if (over && over.extras)
      next.extras = Object.assign(this.state.emptyExtras(), over.extras);
    else
      next.extras = this
        .state
        .emptyExtras();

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

const suite = new Set19Suite(loadCoach());

describe("set19-hyperpop-reroll", () => {
  it("registers Set 19 with Hyperpop Reroll default; empty resolve picks latest set", () => {
    const set19 = suite
      .sets
      .findSet("set19");
    assert.ok(set19);
    assert.equal(set19.number, 19);
    assert.match(set19.name, /Prismatic Tour|Set 19/);
    assert.ok(Array.isArray(set19.units));
    assert.ok(set19.units.some((u) => u.id === "tristana"));

    const ids = suite
      .sets
      .strategiesForSet("set19")
      .map((s) => s.id);
    assert.deepEqual(JSON.parse(JSON.stringify(ids)), ["hyperpop-reroll", "ionic", "jhin", "kda", "jaxdd", "renegade-reroll"]);

    const latest = suite
      .sets
      .latestSet();
    assert.ok(latest);
    assert.equal(latest.id, "set19");
    assert.equal(latest.number, 19);

    const resolved = suite
      .sets
      .resolveSetAndStrategy("", "");
    assert.equal(resolved.set, "set19");
    assert.equal(resolved.strategy, "hyperpop-reroll");
    assert.equal(suite
      .sets
      .resolveSetAndStrategy("set19", "default")
      .strategy, "hyperpop-reroll");

    suite.activate();
    assert.equal(suite
      .sets
      .activeSet()
      .id, "set19");
    assert.equal(suite
      .sets
      .activeStrategy()
      .id, "hyperpop-reroll");
    assert.equal(suite
      .sets
      .activeStrategy()
      .name, "Hyperpop Reroll");
    assert.equal(suite
      .strategy
      .id, "hyperpop-reroll");
    assert.equal(suite
      .strategy
      .name, "Hyperpop Reroll");
  });

  it("exposes an ordered Hyperpop artifact tip list for the ARTIFACTS panel", () => {
    suite.activate();
    const arts = suite
      .sets
      .activeStrategy()
      .artifacts;
    assert.ok(Array.isArray(arts) && arts.length >= 5);
    // JSON round-trip: VM strings are not reference-equal to host literals under deepEqual.
    assert.deepEqual(
      JSON.parse(JSON.stringify(arts.map((a) => a.name))),
      [
        "Flickerblades",
        "Statikk Shiv",
        "Gambler's Blade",
        "Lich Bane",
        "Wit's End",
        "Lightshield Crest",
        "The Indomitable",
        "Infinity Force"
      ]
    );
    assert.equal(String(arts[0].holder), "Ziggs");
    assert.equal(String(arts[5].holder), "Kobuko");
    arts.forEach((a) => {
      assert.ok(a.icon && a.note);
    });
  });

  it("merges Set 19 units into UNIT and activeUnits / allKnownUnits", () => {
    suite.activate();
    assert.ok(suite
      .ctx
      .UNIT
      .ziggs);
    assert.ok(suite
      .ctx
      .UNIT
      .tristana);
    assert.ok(suite
      .ctx
      .UNIT
      .kobuko);
    assert.equal(suite.ctx.UNIT.tristana.ranked[0], "ie");
    assert.ok(suite.ctx.UNIT.ziggs.traits.includes("Arcanist"));
    assert.ok(suite.ctx.UNIT.lulu.traits.includes("Choreographer"));
    assert.ok(suite.ctx.UNIT.tristana.traits.includes("Hitmaker"));
    assert.ok(suite.ctx.UNIT.teemo.traits.includes("Hype Man"));
    assert.ok(suite.ctx.UNIT.swain.traits.includes("Rock"));
    assert.ok(!suite
      .ctx
      .UNIT
      .garen
      .traits
      .includes("Frontman"));
    assert.ok(suite.ctx.UNIT.garen.traits.includes("Synthwave"));
    assert.equal(suite
      .ctx
      .UNIT
      .leona19
      .cost, 4);
    assert.equal(suite
      .ctx
      .UNIT
      .leona
      .cost, 1);
    // JSON round-trip copies out of the vm realm (cross-context deepStrictEqual fails on strings).
    const activeIds = JSON.parse(JSON.stringify(suite.sets.activeUnits().map((u) => u.id)));
    ["ziggs", "tristana", "kobuko", "teemo", "swain", "garen", "lulu", "jinx", "gwen", "jhin", "thresh", "leona19"].forEach((id) => {
      assert.ok(activeIds.includes(id), `missing ${id}`);
    });
    // No unit id appears in more than one set's roster
    const set18 = suite
      .sets
      .findSet("set18")!
      .units
      .map((u) => u.id);
    const set19ids = suite
      .sets
      .findSet("set19")!
      .units
      .map((u) => u.id);
    set19ids.forEach((id) => {
      assert.ok(!set18.includes(id), `id clash: ${id}`);
    });
    const known = suite
      .sets
      .allKnownUnits()
      .map((u) => u.id);
    assert.ok(known.includes("kayle"));
    assert.ok(known.includes("ziggs"));
    assert.equal(suite
      .state
      .emptyStars()
      .ziggs, 0);
    // Active-set stars table — Set 18 ids are not present while Set 19 is active.
    assert.equal(suite
      .state
      .emptyStars()
      .kayle, undefined);
  });

  it("owned pool / board ignore Set 18 stars after switching to Set 19", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const prior: CoachState = Object.assign(suite.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      stars: Object.assign(suite.state.emptyStars(), { kayle: 3, leona: 2 }),
      placed: [
        { id: "kayle", pos: [3, 6] as PosCoord, stars: 3 },
        { id: "leona", pos: [0, 3] as PosCoord, stars: 2 }
      ]
    });
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const st: CoachState = suite
      .state
      .isolateRoster(Object.assign({}, prior, { set: "set19", strategy: "hyperpop-reroll" }));
    st.stars = Object.assign(suite.state.emptyStars(), st.stars, { ziggs: 1, kobuko: 1 });
    assert.equal(st
      .stars
      .kayle || 0, 0);
    assert.ok(!(st.placed || []).some((p) => p.id === "kayle"));
    const pool = suite
      .ctx
      .ownedPlacedPool(st, st.placed || []);
    assert.ok(!pool.some((p) => p.id === "kayle"));
    assert.ok(pool.some((p) => p.id === "ziggs"));
    const notes = suite
      .strategy
      .itemNotes!(st);
    assert.ok(!notes.some((n) => /Kayle/i.test(typeof n === "string"
      ? n
      : n.text)));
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
    const built = suite
      .sets
      .suggestBuilds(s, true);
    assert.ok(built.builds.some((b) => b.unit === "ziggs" && b
      .item
      .id === "rb"));
  });

  it("early stage: craft / item-on-2★-Ziggs unlock language", () => {
    const s = suite.st({
      level: "4", gold: "20", stage: "2-3",
      stars: { ziggs: 2 }
    });
    const focus = suite
      .sets
      .decide(s);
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
    const focus = suite
      .sets
      .decide(s);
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
    const focus = suite
      .sets
      .decide(s);
    assert.equal(focus.action, "LEVEL");
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /level 6|BUY XP/i);
    assert.match(blob, /Swain|Garen|Teemo|Frontman|Hyperpop/i);
  });

  it("positions: level 8 full board (case F): solo Kobuko front, Swain / Garen behind him, Tristana bait, Ziggs in the corner", () => {
    // Guide: HP-ACADEMY, HP-BLITZ-COMPS (Kobuko [0,3] alone in row 0, Tristana far corner); back row mirrored so Ziggs is [3,6].
    const s = suite.st({
      level: "8", stage: "5-2",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, tristana: 2, seraphine: 2, teemo: 1, swain: 2, garen: 1 },
      placed: [
        { id: "ziggs", pos: [0, 0], stars: 3 },
        { id: "kobuko", pos: [3, 6], stars: 3 },
        { id: "lulu", pos: [0, 1], stars: 3 },
        { id: "tristana", pos: [0, 3], stars: 2 },
        { id: "seraphine", pos: [0, 4], stars: 2 },
        { id: "teemo", pos: [0, 5], stars: 1 },
        { id: "swain", pos: [3, 0], stars: 2 },
        { id: "garen", pos: [3, 1], stars: 1 }
      ]
    });
    const placed = suite
      .sets
      .suggestPositions(s.placed, s);
    const hexes: Record<string, PosCoord | null> = {};
    placed.forEach((p) => { hexes[p.id] = suite.posOf(placed, p.id); });
    assert.deepEqual(JSON.parse(JSON.stringify(hexes)), {
      kobuko: [0, 3], swain: [1, 3], garen: [1, 2],
      ziggs: [3, 6], seraphine: [3, 5], teemo: [3, 4], lulu: [3, 3], tristana: [3, 0]
    });
  });

  it("builds: Tristana gets IE / LW / Shojin when primaries are full and comps allow", () => {
    const s = suite.st({
      level: "5", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2 },
      comps: { sword: 2, gloves: 2, bow: 1, tear: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        // Primaries ahead of Tristana already full so fill-3 opens Tristana.
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "flail" }],
        kobuko: [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "bramble" }],
        seraphine: [{ kind: "item", id: "shojin" }, { kind: "item", id: "morello" }, { kind: "item", id: "void" }]
      }),
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "seraphine", pos: [3, 5], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ]
    });
    const built = suite
      .sets
      .suggestBuilds(s, suite.state.eclOf(s));
    const tristBuilds = built
      .builds
      .filter((b) => b.unit === "tristana");
    assert.ok(tristBuilds.length, "should suggest items for Tristana");
    const ids = tristBuilds.map((b) => b
      .item
      .id);
    assert.ok(ids.includes("ie") || ids.includes("lw") || ids.includes("shojin"),
      `Tristana BiS among suggestions, got: ${  ids.join(",")}`);
  });

  it("hasLunarEmblem is always false; pivot path is STRATEGY text", () => {
    suite.activate();
    const s = suite.st({ level: "5", stage: "4-2", stars: {} });
    assert.equal(suite.sets.activeStrategy().hasLunarEmblem(s), false);
    const focus = suite
      .sets
      .decide(s);
    assert.equal(focus.eclipse, false);
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /STRATEGY:.*Jinx|Jhin|Ionic|Classical/i);
  });

  it("eclipsePlan unlocks with Kobuko or late Ziggs; false when opener dead", () => {
    const strat = suite
      .sets
      .activeStrategy();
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
    assert.match(buy, /LEVEL to 6 now \(20 gold\), do not roll — spend everything to level/);
    const save = s19.buyXpLine!(suite.st({ level: "5", xp: "0", gold: "0", interestDisabled: false }), 6)!;
    assert.match(save, /^SAVE/);
  });

  it("level 4 before 2-3 HOLDs; at 2-3 with gold LEVELs", () => {
    const hold = suite
      .sets
      .decide(suite.st({
      level: "3", gold: "20", stage: "2-1",
      stars: { ziggs: 1 }
    }));
    assert.equal(hold.action, "HOLD");
    const level = suite
      .sets
      .decide(suite.st({
      level: "3", gold: "40", stage: "2-3", xp: "0",
      stars: { ziggs: 2 }
    }));
    assert.equal(level.action, "LEVEL");
    assert.match((level.reasons || []).join(" "), /level 4|BUY XP/i);
  });

  it("level 5 push at 3-2 and low-HP bleed spend", () => {
    const level = suite
      .sets
      .decide(suite.st({
      level: "4", gold: "40", stage: "3-2", xp: "0",
      stars: { ziggs: 2, kobuko: 1 }
    }));
    assert.equal(level.action, "LEVEL");
    const bleed = suite
      .sets
      .decide(suite.st({
      level: "5", gold: "20", hp: "20", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, lulu: 1, tristana: 1 }
    }));
    assert.match((bleed.reasons || []).join(" "), /Under 30 HP|stabilize/i);
  });

  it("missing 3★ after leveling past 5 still ROLLs", () => {
    const focus = suite
      .sets
      .decide(suite.st({
      level: "6", gold: "60", stage: "4-2",
      stars: { ziggs: 3, kobuko: 3, lulu: 2, tristana: 3 }
    }));
    assert.equal(focus.action, "ROLL");
    assert.match((focus.reasons || []).join(" "), /Lulu|3-star|Do not push/i);
  });

  it("all STAR3 at level 6 before 4-5 HOLDs; at 4-5 LEVELs to 7", () => {
    const hold = suite
      .sets
      .decide(suite.st({
      level: "6", gold: "40", stage: "4-3",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, tristana: 3 }
    }));
    assert.equal(hold.action, "HOLD");
    const level = suite
      .sets
      .decide(suite.st({
      level: "6", gold: "50", stage: "4-5", xp: "0",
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
    const notes = suite
      .sets
      .placementNotes(s.placed, s);
    const blob = (notes.notes || []).join(" | ");
    assert.match(blob, /MOVE Tristana to the back row|MOVE Kobuko to the front row|BENCH/i);
    assert.ok(notes
      .bad
      .tristana || notes
      .bad
      .kobuko || notes
      .bad
      .teemo);
  });

  it("itemDest crafts unlock item on 2★ Ziggs before Kobuko", () => {
    const s = suite.st({
      level: "4",
      stars: { ziggs: 2 },
      placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }]
    });
    const dest = suite
      .sets
      .itemDest(suite
      .ctx
      .ITEM
      .rb, null, s, null, {});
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
    const dest = suite
      .sets
      .itemDest(suite
      .ctx
      .ITEM
      .ie, null, s, true, {});
    assert.equal(dest, "tristana");
  });

  it("itemNotes moves carry loot off tanks onto Tristana", () => {
    const s = suite.st({
      level: "5",
      reforger: "1",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        // Kobuko must already hold 3 items before we strip off-plan carry loot.
        kobuko: [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "ie" }],
        tristana: [null, null, null]
      }),
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ]
    });
    const notes = suite
      .sets
      .itemNotes(s);
    const blob = notes
      .map((n) => (typeof n === "string"
      ? n
      : n.text))
      .join(" | ");
    assert.match(blob, /MOVE .+ off Kobuko onto Tristana/i);
  });

  it("itemNotes does not MOVE gear off Kobuko until he holds 3 completed items", () => {
    const s = suite.st({
      level: "4",
      stage: "2-5",
      stars: { ziggs: 2, kobuko: 2, seraphine: 1, swain: 1 },
      comps: { vest: 1, cloak: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kobuko: [{ kind: "item", id: "visage" }, { kind: "item", id: "gargoyle" }, null],
        swain: [null, null, null]
      }),
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "swain", pos: [0, 4], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 1 }
      ]
    });
    const notes = suite
      .sets
      .itemNotes(s);
    const texts = notes.map((n) => (typeof n === "string"
      ? n
      : n.text));
    assert.ok(
      !texts.some((t) => /MOVE .+ off Kobuko/i.test(t)),
      `must not strip Kobuko before 3 items, got: ${texts.join(" | ")}`
    );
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
    const focus = suite
      .sets
      .decide(s);
    const spots = suite
      .sets
      .placementNotes(s.placed, s);
    const mistakes = suite
      .sets
      .itemNotes(s);
    const built = suite
      .sets
      .suggestBuilds(s, focus.eclipse);
    const actions = suite
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    assert.ok(actions.length > 0);
    const texts = actions
      .map((a) => a.text || "")
      .join(" | ");
    assert.match(texts, /COMBINE|PLACE|ROLL|HOLD|BUY|LEVEL|MOVE|STRATEGY/i);
    const stratTips = actions.filter((a) => suite
      .ctx
      .coachView
      .actionSection(a.text) === "strategy");
    assert.ok(stratTips.length >= 1);
    assert.equal(suite.ctx.guidance.kindOf(String(stratTips[0].text || "")), "guidance");
    assert.equal(actions
      .filter((a) => /^(Preferred components|Need)\b/.test(String(a.text || "")))
      .length, 0);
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
    const built = suite
      .sets
      .suggestBuilds(s, true);
    assert.ok(built
      .places
      .length || built.pickLine);

    if (built.pickLine) {
      assert.match(built.pickLine, /^Need Complete:/);
      assert.doesNotMatch(built.pickLine, /Need a second component|Pick Needlessly|, then /i);
    }

  });

  it("low lobby players forces spend-all messaging", () => {
    const focus = suite
      .sets
      .decide(suite.st({
      level: "5", gold: "30", stage: "4-2", players: "2",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 1 }
    }));
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /2 players left|Spend all gold|ROLL/i);
  });

  it("no-XP-before-2-3 tip is classified into ORDER, not ACTIONS or STRATEGY", () => {
    const s = suite.st({
      level: "3", gold: "12", stage: "2-1",
      stars: { ziggs: 1 }
    });
    const focus = suite
      .sets
      .decide(s);
    const spots = suite
      .sets
      .placementNotes(s.placed, s);
    const mistakes = suite
      .sets
      .itemNotes(s);
    const built = suite
      .sets
      .suggestBuilds(s, focus.eclipse);
    const actions = suite
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const xpTip = actions.find((a) => /not buy XP before 2-3/i.test(a.text || ""));
    assert.ok(xpTip, "expected no-XP-before-2-3 tip at level 3 / stage 2-1");
    assert.equal(suite.ctx.coachView.actionSection(xpTip!.text), "order");
    assert.match(xpTip!.text, /^ORDER: Do not buy XP before 2-3/);
    const strat = actions
      .filter((a) => suite
      .ctx
      .coachView
      .actionSection(a.text) === "strategy")
      .map((a) => a.text)
      .join(" | ");
    assert.doesNotMatch(strat, /Do not buy XP|Level 4 at 2-3|Unlock path|Items — first completed item/);
  });

  it("2★ Ziggs with no item → slam tip; disappears once Ziggs already has completed items", () => {
    const empty = suite.st({
      level: "3", gold: "14", stage: "2-2",
      stars: { ziggs: 2 },
      placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }]
    });
    const focusEmpty = suite
      .sets
      .decide(empty);
    assert.ok(
      (focusEmpty.reasons || []).some((r) => /slam .+ item on 2★ Ziggs/i.test(r)),
      "slam tip should appear when 2★ Ziggs has 0 completed items"
    );

    const geared = suite.st({
      level: "3", gold: "14", stage: "2-2",
      stars: { ziggs: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, null]
      }),
      placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }]
    });
    const focusGeared = suite
      .sets
      .decide(geared);
    assert.ok(
      !(focusGeared.reasons || []).some((r) => /slam .+ item on 2★ Ziggs/i.test(r)),
      "slam tip must disappear once 2★ Ziggs already holds completed items"
    );
  });

  it("item MOVE stability: Kraken's Fury is not BiS — never MOVE it Ziggs↔Kobuko", () => {
    const basePlaced: PlacedUnit[] = [
      { id: "ziggs", pos: [3, 4], stars: 2 },
      { id: "kobuko", pos: [0, 3], stars: 1 }
    ];
    // Kraken is not in Hyperpop BiS — reforger budget must not invent a MOVE.
    const onZiggs = suite.st({
      level: "4", stage: "2-5", reforger: "2",
      stars: { ziggs: 2, kobuko: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "kraken" }, null, null],
        kobuko: [null, null, null]
      }),
      placed: basePlaced
    });
    const notesOnZiggs = suite
      .sets
      .itemNotes(onZiggs);
    assert.ok(
      !notesOnZiggs.some((n) => /Kraken's Fury/i.test(typeof n === "string"
        ? n
        : n.text)),
      `must not MOVE Kraken (not BiS), got: ${JSON.stringify(notesOnZiggs)}`
    );

    const onKobuko = suite.st({
      level: "4", stage: "2-5", reforger: "2",
      stars: { ziggs: 2, kobuko: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [null, null, null],
        kobuko: [
          { kind: "item", id: "warmog" },
          { kind: "item", id: "gargoyle" },
          { kind: "item", id: "kraken" }
        ]
      }),
      placed: basePlaced
    });
    const notesA = suite
      .sets
      .itemNotes(onKobuko);
    assert.ok(
      !notesA.some((n) => typeof n === "object" && n.move && n
        .move
        .kind === "item" && n
        .move
        .item === "kraken"),
      `Kraken is not BiS — no MOVE off Kobuko, got: ${JSON.stringify(notesA)}`
    );
  });

  it("item MOVE stability: applying any suggested single-item MOVE never emits the reverse MOVE", () => {
    const cases: Array<{ stars: StarMap; placed: PlacedUnit[]; holder: string; item: string }> = [
      {
        stars: { ziggs: 2, kobuko: 2, tristana: 1 },
        placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }, { id: "kobuko", pos: [0, 3], stars: 2 }, { id: "tristana", pos: [3, 6], stars: 1 }],
        holder: "ziggs", item: "kraken"
      },
      {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }, { id: "kobuko", pos: [0, 3], stars: 2 }, { id: "seraphine", pos: [3, 5], stars: 2 }],
        holder: "ziggs", item: "kraken"
      },
      {
        stars: { ziggs: 2, kobuko: 2, lulu: 2 },
        placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }, { id: "kobuko", pos: [0, 3], stars: 2 }, { id: "lulu", pos: [3, 3], stars: 2 }],
        holder: "ziggs", item: "nashor"
      },
      {
        stars: { ziggs: 2, kobuko: 2 },
        placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }, { id: "kobuko", pos: [0, 3], stars: 2 }],
        holder: "ziggs", item: "warmog"
      }
    ];
    for (const c of cases) {
      const gA = suite
        .state
        .emptyGear();
      gA[c.holder] = [{ kind: "item", id: c.item }, null, null];
      const stA = suite.st({ level: "5", stage: "3-2", stars: c.stars, gear: gA, placed: c.placed });
      const notesA = suite
        .sets
        .itemNotes(stA);
      const mv = notesA.find((n) => typeof n === "object" && n.move && n
        .move
        .kind === "item" && n
        .move
        .item === c.item);
      if (!mv || typeof mv !== "object")
        continue;

      if (!mv.move || mv
        .move
        .kind !== "item")
        continue;

      if (!mv
        .move
        .to)
        continue;

      const mvFrom = mv
        .move
        .from;
      const mvTo = mv
        .move
        .to;
      const gB = suite
        .state
        .emptyGear();
      gB[mvTo] = [{ kind: "item", id: c.item }, null, null];
      const stB = suite.st({ level: "5", stage: "3-2", stars: c.stars, gear: gB, placed: c.placed });
      const notesB = suite
        .sets
        .itemNotes(stB);
      const rev = notesB.find((n) => typeof n === "object" && n.move && n
        .move
        .kind === "item"
        && n
          .move
          .item === c.item && n
          .move
          .from === mvTo && n
          .move
          .to === mvFrom);
      assert.equal(rev, undefined, `flip-flop for ${c.item}: ${mvFrom} <-> ${mvTo}`);
    }
  });

  it("ORDER lists the remaining unlock / level steps in order; ACTIONS shows only the current unlock step", () => {
    const view = suite
      .ctx
      .coachView;
    const orderOf = (acts: Array<{ text: string }>): string[] =>
      acts
        .filter((x) => view.actionSection(x.text) === "order")
        .map((x) => x.text);
    const idx = (lines: string[], re: RegExp): number => lines.findIndex((l) => re.test(l));

    // Early (2-1, Ziggs 1★ only): ORDER has XP gate → level 4 → Kobuko → Seraphine → …
    const s1 = suite.st({ level: "3", gold: "12", stage: "2-1", stars: { ziggs: 1 } });
    const f1 = suite
      .sets
      .decide(s1);
    const a1 = suite
      .sets
      .suggestedActions(s1, f1, { notes: [], bad: {} }, [], { builds: [], places: [], pickLine: null });
    const order1 = orderOf(a1);
    const strat1 = a1
      .filter((x) => view.actionSection(x.text) === "strategy")
      .map((x) => x.text)
      .join(" | ");
    const act1 = a1
      .filter((x) => view.actionSection(x.text) === "actions")
      .map((x) => x.text)
      .join(" | ");
    const seq1 = [/Do not buy XP before 2-3/, /Level 4 at 2-3/,
      /Unlock Kobuko — 1 completed item on 2★ Ziggs/, /Unlock Seraphine — 4 rerolls before the 2-4 carousel/,
      /Level 5 at 3-2/, /Unlock Lulu — 10 Hyperpop casts/, /Unlock Tristana — 5 Hyperpop kills/, /Unlock Teemo — 900 Hype/,
      /^ORDER: Items\n- Ziggs/, /Level 6/, /Level 7 at 4-5/, /Level 8 at 5-2/, /Level 9 at 6-2/];
    let prev = -1;
    seq1.forEach((re) => {
      const at = idx(order1, re);
      assert.ok(at > prev, `ORDER step ${re} missing or out of order: ${order1.join(" | ")}`);
      prev = at;
    });
    const itemsStep = order1.find((l) => /^ORDER: Items\n- /.test(l)) || "";
    assert.match(itemsStep, /Ziggs — first completed item; Ability Power items first/);
    assert.match(itemsStep, /Seraphine — Ability Power items after Ziggs/);
    assert.match(itemsStep, /Tristana — Attack Damage items/);
    assert.match(itemsStep, /Kobuko — tank items only/);
    assert.match(itemsStep, /Lulu — hold Teemo's items until he arrives/);
    assert.doesNotMatch(itemsStep, /\bAP\b|\bAD\b/);
    assert.doesNotMatch(strat1, /Unlock path|Do not buy XP|\bItems\b.*Ziggs|Ability Power items/);
    assert.doesNotMatch(act1, /Lulu|Tristana|Teemo/);

    // After Kobuko + Seraphine owned (2-5, level 4): ORDER omits those steps and level 4;
    // ACTIONS drops the Field-Lulu nag once Ziggs+Kobuko are owned (ORDER still tracks Unlock Lulu).
    const s2 = suite.st({ level: "4", gold: "20", stage: "2-5", stars: { ziggs: 2, kobuko: 1, seraphine: 1 } });
    const f2 = suite
      .sets
      .decide(s2);
    const a2 = suite
      .sets
      .suggestedActions(s2, f2, { notes: [], bad: {} }, [], { builds: [], places: [], pickLine: null });
    const order2 = orderOf(a2).join(" | ");
    const act2 = a2
      .filter((x) => view.actionSection(x.text) === "actions")
      .map((x) => x.text)
      .join(" | ");
    assert.match(order2, /Unlock Lulu.*Unlock Tristana.*Unlock Teemo/);
    assert.doesNotMatch(order2, /Unlock Kobuko|Unlock Seraphine|Level 4 at 2-3|Do not buy XP/);
    assert.doesNotMatch(act2, /Field Kobuko|Lulu|Tristana|Teemo/);

    // Seraphine step is time-gated: gone once 2-4 passes even if not owned
    const s2b = suite.st({ level: "4", gold: "20", stage: "2-5", stars: { ziggs: 2 } });
    const order2b = orderOf(suite.sets.suggestedActions(s2b, suite.sets.decide(s2b), { notes: [], bad: {} }, [], { builds: [], places: [], pickLine: null })).join(" | ");
    assert.match(order2b, /Unlock Kobuko/);
    assert.doesNotMatch(order2b, /Unlock Seraphine/);

    // All unlock units owned and level 9 reached → no ORDER lines left
    const s3 = suite.st({
      level: "9", gold: "40", stage: "6-2",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, tristana: 2, seraphine: 2, teemo: 1 }
    });
    const f3 = suite
      .sets
      .decide(s3);
    assert.ok(!(f3.reasons || []).some((r) => /^ORDER:/i.test(r)));
    // Mid-game, all unlocks owned: Stage 4+ gold tip + remaining level gates
    const s4 = suite.st({
      level: "7", gold: "40", stage: "5-1",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, tristana: 2, seraphine: 2, teemo: 1 }
    });
    const order4 = (suite
      .sets
      .decide(s4)
      .reasons || []).filter((r) => /^ORDER:/i.test(r));
    assert.deepEqual(Array.from(order4), [
      "ORDER: Stage 4+ gold — hit level deadlines (6 by 4-1, 7 by 4-5, 8 by 5-2); do not burn gold finishing 3★ units",
      "ORDER: Level 8 at 5-2",
      "ORDER: Level 9 at 6-2"
    ]);
  });

  it("ORDER Stage 3 level-5 gold plan and low-health tip; Stage 4 deadline beats unfinished 3★", () => {
    const orderOf = (st: CoachState): string[] =>
      (suite
        .sets
        .decide(st)
        .reasons || []).filter((r) => /^ORDER:/i.test(r));

    const mid = suite.st({
      level: "5", gold: "40", stage: "3-5", hp: "80",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 1, seraphine: 1 }
    });
    const midOrder = orderOf(mid).join(" | ");
    assert.match(midOrder, /Stage 3 at level 5 — hit 50 gold first/);
    assert.match(midOrder, /Low health — fine to drop below 50/);
    assert.doesNotMatch(midOrder, /Stage 2 gold|Stage 4\+ gold/);

    const focusMid = suite
      .sets
      .decide(mid);
    assert.equal(focusMid.action, "HOLD");
    assert.match((focusMid.reasons || []).join(" | "), /SAVE to 50/);

    const roll = suite.st({
      level: "5", gold: "58", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 1, seraphine: 1 }
    });
    const focusRoll = suite
      .sets
      .decide(roll);
    assert.equal(focusRoll.action, "ROLL");
    assert.match((focusRoll.reasons || []).join(" | "), /until 50 gold/i);

    // 4-1 with unfinished 3★: level deadline wins over slowroll
    const late = suite.st({
      level: "5", gold: "56", stage: "4-1", xp: "0",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 1, seraphine: 1 }
    });
    const focusLate = suite
      .sets
      .decide(late);
    assert.equal(focusLate.action, "LEVEL");
    const lateBlob = (focusLate.reasons || []).join(" | ");
    assert.match(lateBlob, /Level 6 deadline|BUY XP to level 6/i);
    assert.match(lateBlob, /Stage 4\+ gold/);
    assert.doesNotMatch(lateBlob, /STAY at level 5/);
  });

  it("ORDER steps are not truncated out of decide() reasons", () => {
    const s = suite.st({ level: "3", gold: "12", stage: "2-1", stars: { ziggs: 1 } });
    const reasons = suite
      .sets
      .decide(s)
      .reasons || [];
    const n = reasons
      .filter((r) => /^ORDER:/i.test(r))
      .length;
    assert.ok(n >= 10, `expected full ORDER checklist, got ${n}`);
  });
  it("Set 19 emblems count in traits and Hyperpop Emblem routes to a non-Hyperpop holder", () => {
    const s = suite.st({
      level: "6", stage: "4-1",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, tristana: 2, seraphine: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        seraphine: [{ kind: "item", id: "s19-hyperpop" }, null, null],
        kobuko: [{ kind: "item", id: "s19-bodyguard" }, null, null]
      }),
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 },
        { id: "seraphine", pos: [3, 5], stars: 2 }
      ]
    });
    const focus = suite
      .sets
      .decide(s);
    const hyper = focus
      .traits
      .find((t) => t.name === "Hyperpop");
    assert.ok(hyper && hyper.n === 5 && hyper.on, "Hyperpop Emblem on Seraphine completes Hyperpop 5");
    const bg = focus
      .traits
      .find((t) => t.name === "Bodyguard");
    assert.ok(bg && bg.n === 1, "Bodyguard Emblem on Kobuko registers Bodyguard trait stack");

    // Loot Hyperpop Emblem → routes to non-Hyperpop unit (Seraphine), not Ziggs/Kobuko
    const sLoot = suite.st({
      level: "5", stage: "3-2",
      stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "seraphine", pos: [3, 5], stars: 2 }
      ]
    });
    assert.equal(suite.sets.itemDest(suite.ctx.ITEM["s19-hyperpop"], null, sLoot, true, {}), "seraphine");
    // Off-comp emblems (Bodyguard / K/DA) route to a board unit lacking the trait, front line first
    assert.equal(suite.sets.itemDest(suite.ctx.ITEM["s19-bodyguard"], null, sLoot, true, {}), "kobuko");
    assert.equal(suite.sets.itemDest(suite.ctx.ITEM["s19-kda"], null, sLoot, true, {}), "kobuko");
  });

  it("screenshot state (4-2, lv5, 11 HP): BiS-only MOVEs — never flip-flop Sunfire/GS/Red Buff/Kraken", () => {
    const g = suite
      .state
      .emptyGear();
    g.ziggs = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "comp", id: "tear" }];
    g.kobuko = [{ kind: "item", id: "kraken" }, { kind: "item", id: "sunfire" }, { kind: "item", id: "warmog" }];
    g.seraphine = [null, null, null];
    g.tristana = [{ kind: "item", id: "gs" }, { kind: "item", id: "red" }, { kind: "item", id: "ie" }];
    g.lulu = [null, null, null];
    const s = suite.st({
      stage: "4-2", level: "5", hp: "11", gold: "20", players: "8", reforger: "3",
      stars: { ziggs: 3, kobuko: 2, seraphine: 1, tristana: 1, lulu: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 6], stars: 3 },
        { id: "seraphine", pos: [3, 4], stars: 1 },
        { id: "tristana", pos: [3, 5], stars: 1 },
        { id: "lulu", pos: [3, 3], stars: 1 }
      ]
    });
    const notes = suite
      .sets
      .itemNotes(s);
    const texts = notes.map((n) => (typeof n === "string"
      ? n
      : n.text));
    // Must NOT emit the bogus flip-flop MOVEs from the screenshot (Kraken is not Seraphine BiS).
    assert.ok(!texts.some((t) => /Sunfire Cape off Kobuko/i.test(t)), `unexpected Sunfire move: ${texts.join(" | ")}`);
    assert.ok(!texts.some((t) => /Giant Slayer off Tristana/i.test(t)), `unexpected GS move: ${texts.join(" | ")}`);
    assert.ok(!texts.some((t) => /Red Buff off Tristana/i.test(t)), `unexpected Red Buff move: ${texts.join(" | ")}`);
    assert.ok(!texts.some((t) => /Kraken's Fury/i.test(t)), `Kraken is not BiS — no MOVE: ${texts.join(" | ")}`);
  });

  it("placement & craft consistency: every suggestBuilds craft and loot PLACE never immediately triggers a MOVE off that holder", () => {
    const scenarios = [
      // Early 2★ Ziggs Kobuko-unlock craft with extra components
      suite.st({
        stage: "2-2", level: "4", gold: "10",
        stars: { ziggs: 2, seraphine: 1 },
        comps: { rod: 2, sword: 1, bow: 1, vest: 1, belt: 1 },
        placed: [
          { id: "ziggs", pos: [3, 4], stars: 2 },
          { id: "seraphine", pos: [3, 5], stars: 1 }
        ]
      }),
      // Mid-game full Hyperpop board with mixed carry/tank components (including Kraken, Sunfire, GS, Red Buff)
      suite.st({
        stage: "3-5", level: "5", gold: "30",
        stars: { ziggs: 2, kobuko: 2, seraphine: 1, tristana: 1, lulu: 1 },
        comps: { bow: 3, cloak: 1, vest: 1, belt: 1, sword: 2, gloves: 1 },
        placed: [
          { id: "kobuko", pos: [0, 3], stars: 2 },
          { id: "ziggs", pos: [3, 6], stars: 2 },
          { id: "seraphine", pos: [3, 4], stars: 1 },
          { id: "tristana", pos: [3, 5], stars: 1 },
          { id: "lulu", pos: [3, 3], stars: 1 }
        ]
      }),
      // Late board with Swain + Garen + Kobuko + Teemo
      suite.st({
        stage: "5-1", level: "8", gold: "40",
        stars: { ziggs: 3, kobuko: 3, seraphine: 2, tristana: 3, lulu: 3, teemo: 2, swain: 2, garen: 1 },
        comps: { vest: 2, cloak: 2, belt: 2, rod: 2, bow: 2, sword: 1 },
        placed: [
          { id: "kobuko", pos: [0, 3], stars: 3 },
          { id: "swain", pos: [0, 2], stars: 2 },
          { id: "garen", pos: [0, 4], stars: 1 },
          { id: "ziggs", pos: [3, 6], stars: 3 },
          { id: "seraphine", pos: [3, 4], stars: 2 },
          { id: "tristana", pos: [3, 5], stars: 3 },
          { id: "lulu", pos: [3, 3], stars: 3 },
          { id: "teemo", pos: [3, 1], stars: 2 }
        ]
      })
    ];

    for (const base of scenarios) {
      // 1) Apply every suggestBuilds craft in sequence; none may trigger an immediate MOVE off that holder
      const st = JSON.parse(JSON.stringify(base));
      const focus = suite
        .sets
        .decide(st);
      const { builds } = suite
        .sets
        .suggestBuilds(st, focus.eclipse);
      for (const b of builds) {
        if (!b.unit || !b.item || !(st.stars[b.unit] > 0))
          continue;

        const slots = st.gear[b.unit] || [null, null, null];
        const freeIdx = slots.findIndex((e: unknown) => !e);
        if (freeIdx < 0)
          continue;

        slots[freeIdx] = { kind: "item", id: b
          .item
          .id };
        st.gear[b.unit] = slots;
        const moves = suite
          .sets
          .itemNotes(st);
        const movedBack = moves.find((n) => typeof n === "object" && n.move && n
          .move
          .kind === "item"
          && n
            .move
            .from === b.unit && n
            .move
            .item === b
            .item
            .id);
        assert.equal(movedBack, undefined, `suggestBuilds placed ${b
          .item
          .id} on ${b.unit}, then itemNotes immediately moved it: ${movedBack && typeof movedBack === "object"
          ? movedBack.text
          : ""}`);
      }

      // 2) For every completed non-special/non-emblem item as loot, PLACE dest must never immediately MOVE off dest
      for (const itemId of ["rb", "jg", "shojin", "ie", "gs", "red", "kraken", "warmog", "gargoyle", "sunfire", "nashor", "blue"]) {
        const it = suite.ctx.ITEM[itemId];
        const stLoot = JSON.parse(JSON.stringify(base));
        const dest = suite
          .sets
          .itemDest(it, null, stLoot, null, {});
        if (!dest)
          continue;

        const slots = stLoot.gear[dest] || [null, null, null];
        const freeIdx = slots.findIndex((e: unknown) => !e);
        if (freeIdx < 0)
          continue;

        slots[freeIdx] = { kind: "item", id: itemId };
        stLoot.gear[dest] = slots;
        const moves = suite
          .sets
          .itemNotes(stLoot);
        const movedOff = moves.find((n) => typeof n === "object" && n.move && n
          .move
          .kind === "item"
          && n
            .move
            .from === dest && n
            .move
            .item === itemId);
        assert.equal(movedOff, undefined, `itemDest placed ${itemId} on ${dest}, then itemNotes immediately moved it: ${movedOff && typeof movedOff === "object"
          ? movedOff.text
          : ""}`);
      }
    }
  });

  it("convergence: applying all suggested MOVEs repeatedly terminates with no opposing moves and valid slots", () => {
    function applyMove(st: any, mv: any): void {
      if (!mv)
        return;

      if (mv.kind === "steps") {
        for (const step of mv.steps) applyMove(st, step);
        return;
      }

      if (mv.kind === "item") {
        const fromArr = st.gear[mv.from] || [null, null, null];
        const idx = fromArr.findIndex((e: any) => e && e.kind === "item" && e.id === mv.item);
        assert.ok(idx >= 0, `source ${mv.from} missing item ${mv.item}`);
        fromArr[idx] = null;

        if (mv.to) {
          const toArr = st.gear[mv.to] || [null, null, null];
          const free = toArr.findIndex((e: any) => !e);
          assert.ok(free >= 0, `destination ${mv.to} has no free slot for ${mv.item}`);
          toArr[free] = { kind: "item", id: mv.item };
        }

      }

    }

    const messyBoards = [
      // 1) Screenshot board with extra wrong-role clutter
      (() => {
        const g = suite
          .state
          .emptyGear();
        g.ziggs = [{ kind: "item", id: "sunfire" }, { kind: "item", id: "ie" }, null];
        g.kobuko = [{ kind: "item", id: "kraken" }, { kind: "item", id: "gs" }, { kind: "item", id: "warmog" }];
        g.seraphine = [{ kind: "item", id: "gargoyle" }, null, null];
        g.tristana = [{ kind: "item", id: "red" }, { kind: "item", id: "shojin" }, null];
        g.lulu = [{ kind: "item", id: "rb" }, { kind: "item", id: "nashor" }, null];
        return suite.st({
          stage: "4-2", level: "5", hp: "11", gold: "20",
          stars: { ziggs: 3, kobuko: 2, seraphine: 1, tristana: 1, lulu: 1 },
          gear: g,
          placed: [
            { id: "kobuko", pos: [0, 3], stars: 2 },
            { id: "ziggs", pos: [3, 6], stars: 3 },
            { id: "seraphine", pos: [3, 4], stars: 1 },
            { id: "tristana", pos: [3, 5], stars: 1 },
            { id: "lulu", pos: [3, 3], stars: 1 }
          ]
        });
      })(),
      // 2) Full carries + wrong-role swap board (tests explicit swap and no-free-slot guard)
      (() => {
        const g = suite
          .state
          .emptyGear();
        g.ziggs = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, null];
        g.kobuko = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "flail" }];
        g.tristana = [{ kind: "item", id: "gs" }, { kind: "item", id: "red" }, { kind: "item", id: "kraken" }];
        g.seraphine = [null, null, null];
        g.lulu = [null, null, null];
        return suite.st({
          stage: "4-1", level: "5", hp: "40", gold: "30",
          stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2, lulu: 2 },
          gear: g,
          placed: [
            { id: "kobuko", pos: [0, 3], stars: 2 },
            { id: "ziggs", pos: [3, 6], stars: 2 },
            { id: "seraphine", pos: [3, 4], stars: 2 },
            { id: "tristana", pos: [3, 5], stars: 2 },
            { id: "lulu", pos: [3, 3], stars: 2 }
          ]
        });
      })(),
      // 3) Early 2★ Ziggs before Kobuko with 2 items (must keep at least 1 item on Ziggs)
      (() => {
        const g = suite
          .state
          .emptyGear();
        g.ziggs = [{ kind: "item", id: "shojin" }, { kind: "item", id: "morello" }, null];
        g.seraphine = [null, null, null];
        return suite.st({
          stage: "2-3", level: "4", hp: "88", gold: "12",
          stars: { ziggs: 2, seraphine: 1 },
          gear: g,
          placed: [
            { id: "ziggs", pos: [3, 4], stars: 2 },
            { id: "seraphine", pos: [3, 5], stars: 1 }
          ]
        });
      })()
    ];

    for (let bIdx = 0; bIdx < messyBoards.length; bIdx++) {
      const st = JSON.parse(JSON.stringify(messyBoards[bIdx]));
      const seenDirected = new Set<string>();
      let converged = false;
      for (let round = 0; round < 15; round++) {
        const notes = suite
          .sets
          .itemNotes(st);
        const moveNotes = notes.filter((n) => typeof n === "object" && n.move);

        if (moveNotes.length === 0) {
          converged = true;
          break;
        }

        for (const note of moveNotes) {
          if (typeof note !== "object" || !note.move)
            continue;

          const mv = note.move;

          if (mv.kind === "item" && mv.to) {
            const revKey = `${mv.item}:${mv.to}->${mv.from}`;
            assert.ok(!seenDirected.has(revKey), `board #${bIdx}: opposing move detected for ${mv.item} (${mv.from} <-> ${mv.to})`);
            seenDirected.add(`${mv.item}:${mv.from}->${mv.to}`);
          }

          applyMove(st, mv);
        }
      }
      assert.ok(converged, `board #${bIdx} did not converge to a fixed point within 15 rounds`);
    }
  });

  describe("holderScore: stars and ITEM_PRIO (no fielded-Teemo override)", () => {
    const strat = suite
      .ctx
      .set19HyperpopRerollStrategy;
    const holderScore = (uid: string, it: unknown, st: unknown, from: string | null): number =>
      (strat.holderScore as (...a: unknown[]) => number).call(strat, uid, it, st, from);
  function board(teemo: boolean, jgOn: "teemo" | "ziggs" | null) {
      const g = suite
        .state
        .emptyGear();
      g.ziggs = [{ kind: "item", id: "rb" }, jgOn === "ziggs"
        ? { kind: "item", id: "jg" }
        : null, null];
      g.kobuko = [{ kind: "item", id: "warmog" }, null, null];
      if (teemo)
        g.teemo = [jgOn === "teemo"
        ? { kind: "item", id: "jg" }
        : null, null, null];

      const placed: { id: string; pos: [number, number]; stars: number }[] = [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 6], stars: 3 },
        { id: "seraphine", pos: [3, 4], stars: 1 },
        { id: "tristana", pos: [3, 5], stars: 1 },
        { id: "lulu", pos: [3, 3], stars: 1 }
      ];
      const stars: Record<string, number> = { ziggs: 3, kobuko: 2, seraphine: 1, tristana: 1, lulu: 1 };

      if (teemo) {
        placed.push({ id: "teemo", pos: [3, 1], stars: 1 });
        stars.teemo = 1;
      }

      return suite.st({ stage: "5-1", level: "8", hp: "60", gold: "30", stars, gear: g, placed });
    }

    it("Teemo unlocked: Jeweled Gauntlet still prefers Ziggs (#1 holder)", () => {
      const st = board(true, null);
      const jg = suite
        .ctx
        .ITEM
        .jg;
      assert.ok(holderScore("ziggs", jg, st, null) < holderScore("teemo", jg, st, null));
      assert.equal(suite.sets.itemDest(jg, null, st, null, {}), "ziggs");
    });

    it("Teemo not owned: Jeweled Gauntlet still routes to Ziggs", () => {
      const st = board(false, null);
      assert.equal(suite.sets.itemDest(suite
        .ctx
        .ITEM
        .jg, null, st, null, {}), "ziggs");
      const jg = suite
        .ctx
        .ITEM
        .jg;
      assert.equal(holderScore("ziggs", jg, st, null), 100 + 1 - 3 * 35);
    });

    it("equal-ish stars: Teemo still wins Nashor's Tooth over Ziggs (Teemo-only BiS)", () => {
      const g = suite
        .state
        .emptyGear();
      const st = suite.st({
        stage: "5-1", level: "8",
        stars: { ziggs: 2, teemo: 2, kobuko: 2 },
        placed: [
          { id: "kobuko", pos: [0, 3], stars: 2 },
          { id: "ziggs", pos: [3, 6], stars: 2 },
          { id: "teemo", pos: [3, 1], stars: 2 }
        ],
        gear: g
      });
      const nashor = suite
        .ctx
        .ITEM
        .nashor;
      assert.ok(holderScore("teemo", nashor, st, null) < holderScore("ziggs", nashor, st, null));
      assert.equal(suite.sets.itemDest(nashor, null, st, null, {}), "teemo");
    });

    it("Kobuko unlock rule survives: 2★ Ziggs with no item still outranks Teemo for the first completed item", () => {
      const g = suite
        .state
        .emptyGear();
      const st = suite.st({
        stage: "3-5", level: "6", hp: "60", gold: "30",
        stars: { ziggs: 2, seraphine: 1, teemo: 1 },
        gear: g,
        placed: [
          { id: "ziggs", pos: [3, 6], stars: 2 },
          { id: "seraphine", pos: [3, 4], stars: 1 },
          { id: "teemo", pos: [3, 1], stars: 1 }
        ]
      });
      assert.equal(holderScore("ziggs", suite
        .ctx
        .ITEM
        .jg, st, null), 0);
      assert.equal(suite.sets.itemDest(suite
        .ctx
        .ITEM
        .jg, null, st, null, {}), "ziggs");
    });

    it("1★ Ziggs banks first craft for Kobuko unlock before random Swain (vest+tear)", () => {
      const st = suite.st({
        stage: "2-1", level: "3", gold: "0", hp: "100",
        stars: { ziggs: 1, swain: 1 },
        comps: { vest: 1, tear: 1 },
        placed: [
          { id: "ziggs", pos: [3, 0], stars: 1 },
          { id: "swain", pos: [0, 3], stars: 1 }
        ]
      });
      const vow = suite
        .ctx
        .ITEM
        .vow || suite
        .ctx
        .ITEMS
        .find((it: ItemDef) => it.a === "vest" && it.b === "tear")
        || suite
          .ctx
          .ITEMS
          .find((it: ItemDef) => it.a === "tear" && it.b === "vest");
      assert.ok(vow, "vest+tear craft exists");
      assert.equal(holderScore("ziggs", vow, st, null), 0, "Ziggs unlock bank beats Swain");
      assert.ok(holderScore("ziggs", vow, st, null) < holderScore("swain", vow, st, null));
      assert.equal(suite.sets.itemDest(vow, null, st, null, {}), "ziggs");
      const built = suite
        .sets
        .suggestBuilds(st, suite.state.eclOf(st));
      assert.ok(built
        .builds
        .length, "suggests a craft");
      assert.equal(built.builds[0].unit, "ziggs", "first craft on Ziggs, not Swain");
      assert.match(String(built.builds[0].note || ""), /Kobuko unlock/i);
      const focus = suite
        .sets
        .decide(st);
      const actions = suite
        .sets
        .suggestedActions(
        st, focus, suite.sets.placementNotes(st.placed, st), suite.sets.itemNotes(st), built
      );
      const craft = actions
        .map((a: { text: string }) => a.text)
        .find((t: string) => /^COMBINE\b|^PLACE\b/i.test(t));
      assert.ok(craft, "expected a COMBINE/PLACE action");
      assert.match(craft!, /Ziggs/i);
      assert.equal(/Swain/i.test(craft!), false, "first craft must not target Swain");
    });

    it("convergence: applying suggested moves reaches a fixed point with no opposing moves", () => {
      for (const jgOn of ["teemo", "ziggs", null] as const) {
        const st = JSON.parse(JSON.stringify(board(true, jgOn)));
        const seen = new Set<string>();
        let converged = false;
        for (let round = 0; round < 15 && !converged; round++) {
          const moves = suite
            .sets
            .itemNotes(st)
            .filter((n: any) => typeof n === "object" && n.move && n
              .move
              .kind === "item" && n
              .move
              .to);

          if (!moves.length) { converged = true; break; }

          for (const n of moves as any[]) {
            const mv = n.move;
            assert.ok(!seen.has(`${mv.item}:${mv.to}->${mv.from}`), `opposing move for ${mv.item}: ${mv.from} <-> ${mv.to}`);
            seen.add(`${mv.item}:${mv.from}->${mv.to}`);
            const from = st.gear[mv.from];
            from[from.findIndex((e: any) => e && e.kind === "item" && e.id === mv.item)] = null;
            const to = st.gear[mv.to];
            const free = to.findIndex((e: any) => !e);
            assert.ok(free >= 0, `no free slot on ${mv.to}`);
            to[free] = { kind: "item", id: mv.item };
          }
        }
        assert.ok(converged, `jg on ${jgOn}: did not converge`);

        if (jgOn === "ziggs") {
          // Teemo is on the board — Ziggs keeps JG (no handoff).
          assert.ok(
            st
              .gear
              .ziggs
              .some((e: any) => e && e.id === "jg"),
            "jg stays on Ziggs"
          );
          assert.ok(
            !st
              .gear
              .teemo
              .some((e: any) => e && e.id === "jg"),
            "jg must not move to Teemo"
          );
        }

      }
    });
  });

  it("Kobuko accepts two Gargoyles (duplicate tank items allowed)", () => {
    const s = suite.st({
      level: "5", stage: "3-2",
      stars: { ziggs: 2, kobuko: 2 },
      comps: { vest: 2, cloak: 2, belt: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "flail" }]
      }),
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 }
      ]
    });
    const built = suite
      .sets
      .suggestBuilds(s, suite.state.eclOf(s));
    const gargs = built
      .builds
      .filter((b) => b.unit === "kobuko" && b
      .item
      .id === "gargoyle");
    assert.ok(gargs.length >= 2, `expected 2 Gargoyle crafts on Kobuko, got ${gargs.length}: ${built
      .builds
      .map((b) => `${b.unit}:${b
      .item
      .id}`)
      .join(",")}`);
  });

  it("Teemo unlocked → no MOVE of Ziggs damage items onto Teemo", () => {
    const s = suite.st({
      level: "8", stage: "5-1", reforger: "2",
      stars: { ziggs: 2, kobuko: 2, teemo: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, null],
        kobuko: [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "gargoyle" }],
        teemo: [null, null, null]
      }),
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 6], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 1 }
      ]
    });
    const notes = suite
      .sets
      .itemNotes(s);
    const texts = notes.map((n) => (typeof n === "string"
      ? n
      : n.text));
    assert.ok(
      !texts.some((t) => /MOVE .+ off Ziggs onto Teemo/i.test(t)),
      `no Ziggs→Teemo MOVE, got: ${texts.join(" | ")}`
    );
  });

  it("no items suggested for Lulu/Garen/Swain while a higher holder has open slots", () => {
    const s = suite.st({
      level: "7", stage: "4-2",
      stars: { ziggs: 2, kobuko: 2, seraphine: 1, lulu: 2, swain: 1, garen: 1 },
      comps: { belt: 2, vest: 2, cloak: 2, tear: 1, rod: 1, glove: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, null, null],
        kobuko: [null, null, null]
      }),
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "swain", pos: [0, 4], stars: 1 },
        { id: "garen", pos: [0, 2], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 1 },
        { id: "lulu", pos: [3, 3], stars: 2 }
      ]
    });
    const built = suite
      .sets
      .suggestBuilds(s, suite.state.eclOf(s));
    const leftover = built
      .builds
      .filter((b) => ["lulu", "swain", "garen"].indexOf(b.unit) >= 0);
    assert.equal(leftover.length, 0, `leftovers too early: ${leftover
      .map((b) => `${b.unit}:${b
      .item
      .id}`)
      .join(",")}`);
  });

  it("PLACE Dragon's Claw on fielded Swain at lv6 when Seraphine outranks him on the ideal board", () => {
    // Level 6 + Teemo + Seraphine owned → suggested board drops Swain for Seraphine.
    // Player kept Swain frontline; Kobuko is full → claw must PLACE on Swain, not PARK.
    const s = suite.st({
      level: "6", stage: "5-1",
      stars: {
        ziggs: 3, kobuko: 3, lulu: 3, tristana: 3, teemo: 3, swain: 2, seraphine: 1
      },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "flail" }],
        kobuko: [
          { kind: "item", id: "gargoyle" },
          { kind: "item", id: "gargoyle" },
          { kind: "item", id: "warmog" }
        ],
        lulu: [{ kind: "item", id: "blue" }, { kind: "item", id: "jg" }, { kind: "item", id: "shojin" }],
        tristana: [{ kind: "item", id: "rb" }, { kind: "item", id: "shojin" }, { kind: "item", id: "morello" }],
        teemo: [{ kind: "item", id: "blue" }, { kind: "item", id: "jg" }, { kind: "item", id: "dcap" }],
        swain: [null, null, null]
      }),
      loot: [{ kind: "item", id: "claw" }],
      placed: [
        { id: "kobuko", pos: [0, 2], stars: 3 },
        { id: "swain", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 1], stars: 3 },
        { id: "lulu", pos: [3, 2], stars: 3 },
        { id: "teemo", pos: [3, 3], stars: 3 },
        { id: "tristana", pos: [3, 5], stars: 3 }
      ]
    });
    assert.equal(
      suite.sets.itemDest(suite
        .ctx
        .ITEM
        .claw, null, s, null, {}),
      "swain",
      "fielded leftover tank should take Claw when Kobuko is full"
    );
    const focus = suite
      .sets
      .decide(s);
    const built = suite
      .sets
      .suggestBuilds(s, suite.state.eclOf(s));
    const acts = suite
      .sets
      .suggestedActions(
      s,
      focus,
      suite.sets.placementNotes(s.placed, s),
      suite.sets.itemNotes(s),
      built
    );
    const labels = acts
      .map((a) => a.text)
      .join("\n");
    assert.match(labels, /PLACE Dragon's Claw on Swain/i, labels);
    assert.ok(!/PARK Dragon's Claw on the bench — no board holder yet/i.test(labels), labels);
  });

  it("PLACE Gargoyle on Swain when Kobuko is full even if carries have open slots", () => {
    const s = suite.st({
      level: "8", stage: "5-6",
      stars: {
        ziggs: 2, kobuko: 2, teemo: 2, seraphine: 2, tristana: 2, lulu: 2, swain: 1, garen: 1
      },
      gear: Object.assign(suite.state.emptyGear(), {
        kobuko: [
          { kind: "item", id: "warmog" },
          { kind: "item", id: "claw" },
          { kind: "item", id: "bramble" }
        ],
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, null],
        teemo: [{ kind: "item", id: "nashor" }, null, null],
        seraphine: [{ kind: "item", id: "shojin" }, null, null],
        tristana: [{ kind: "item", id: "ie" }, null, null],
        lulu: [null, null, null],
        swain: [null, null, null],
        garen: [null, null, null]
      }),
      loot: [{ kind: "item", id: "gargoyle" }],
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "swain", pos: [0, 4], stars: 1 },
        { id: "garen", pos: [0, 2], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 }
      ]
    });
    assert.equal(
      suite.sets.itemDest(suite
        .ctx
        .ITEM
        .gargoyle, null, s, null, {}),
      "swain",
      "tank leftover should take Gargoyle once Kobuko is full"
    );
    const focus = suite
      .sets
      .decide(s);
    const built = suite
      .sets
      .suggestBuilds(s, suite.state.eclOf(s));
    const acts = suite
      .sets
      .suggestedActions(
      s,
      focus,
      suite.sets.placementNotes(s.placed, s),
      suite.sets.itemNotes(s),
      built
    );
    const labels = acts
      .map((a) => a.text)
      .join("\n");
    assert.match(labels, /PLACE Gargoyle Stoneplate on Swain/i, labels);
    assert.ok(!/PARK Gargoyle Stoneplate on the bench — no board holder yet/i.test(labels), labels);
  });

  it("no items on a locked (unowned) unit — Teemo not unlocked", () => {
    const s = suite.st({
      level: "5", stage: "3-5",
      stars: { ziggs: 2, kobuko: 2, lulu: 2 },
      comps: { rod: 2, bow: 1, belt: 1, gloves: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "flail" }],
        kobuko: [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "bramble" }]
      }),
      placed: [
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 }
      ]
    });
    assert.equal(s
      .stars
      .teemo || 0, 0);
    const built = suite
      .sets
      .suggestBuilds(s, suite.state.eclOf(s));
    assert.ok(!built
      .builds
      .some((b) => b.unit === "teemo"), "must not craft onto locked Teemo");
    // Nashor's parks on Lulu until Teemo unlocks — never onto phantom Teemo.
    assert.equal(suite.sets.itemDest(suite
      .ctx
      .ITEM
      .nashor, null, s, null, {}), "lulu");
  });

  it("other strategies' item output unchanged (ionic + eclipse snapshot)", () => {
    // Ionic: tank → Shyvana, Rageblade → Jinx (existing contract).
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "ionic" });
    const ionicTank = suite.st({
      set: "set19", strategy: "ionic",
      level: "8", stage: "4-5",
      stars: { shyvana: 2, jinx: 2, tibbers: 1 },
      comps: { vest: 1, cloak: 1, belt: 1 },
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 2 },
        { id: "tibbers", pos: [0, 4], stars: 1 },
        { id: "jinx", pos: [3, 6], stars: 2 }
      ]
    });
    // suite.st forces set18 — rebuild ionic state manually.
    const ionicState = Object.assign(suite.state.defaultState(), {
      set: "set19", strategy: "ionic", level: "8", stage: "4-5",
      stars: Object.assign(suite.state.emptyStars(), { shyvana: 2, jinx: 2, tibbers: 1 }),
      comps: Object.assign(suite.state.emptyComps(), { vest: 1, cloak: 1, belt: 1, bow: 1, rod: 1 }),
      gear: suite
        .state
        .emptyGear(),
      placed: ionicTank.placed
    });
    suite
      .sets
      .applyActiveFromState(ionicState);
    const ionicBuilt = suite
      .sets
      .suggestBuilds(ionicState, true);
    const ionicSnap = ionicBuilt
      .builds
      .map((b) => `${b.unit}:${b
      .item
      .id}`)
      .sort();
    assert.ok(ionicSnap.some((x) => /^shyvana:/.test(x)), `ionic tank craft present: ${ionicSnap.join(",")}`);
    assert.equal(suite.sets.itemDest(suite
      .ctx
      .ITEM
      .rb, null, ionicState, true, {}), "jinx");

    // Eclipse: Kayle still takes Rageblade.
    suite
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const eclipseState = Object.assign(suite.state.defaultState(), {
      set: "set18", strategy: "eclipse", level: "6", stage: "3-5",
      stars: Object.assign(suite.state.emptyStars(), { kayle: 2, leona: 2 }),
      comps: Object.assign(suite.state.emptyComps(), { bow: 1, rod: 1 }),
      gear: suite
        .state
        .emptyGear(),
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "leona", pos: [0, 3], stars: 2 }
      ]
    });
    suite
      .sets
      .applyActiveFromState(eclipseState);
    assert.equal(suite.sets.itemDest(suite
      .ctx
      .ITEM
      .rb, null, eclipseState, true, {}), "kayle");
    const eclipseBuilt = suite
      .sets
      .suggestBuilds(eclipseState, true);
    assert.ok(
      eclipseBuilt.builds.some((b) => b.unit === "kayle" && b
        .item
        .id === "rb"),
      `eclipse Kayle Rageblade craft, got: ${eclipseBuilt
        .builds
        .map((b) => `${b.unit}:${b
        .item
        .id}`)
        .join(",")}`
    );

    suite.activate();
  });

  it("BOARD_PRIO lists Seraphine before Kobuko (rankOrder / unit strip)", () => {
    const want = ["ziggs", "seraphine", "kobuko", "lulu", "tristana", "teemo", "swain", "garen"];
    const strat = suite
      .ctx
      .set19HyperpopRerollStrategy;
    assert.deepEqual(JSON.parse(JSON.stringify(strat.BOARD_PRIO)), want);
    const reg = suite
      .sets
      .strategiesForSet("set19")
      .find((s) => s.id === "hyperpop-reroll");
    assert.deepEqual(JSON.parse(JSON.stringify(reg!.rankOrder)), want);
  });

  it("Suggested Items rankOrder units expose six ranked slots (#1–6)", () => {
    const order = suite
      .ctx
      .set19HyperpopRerollStrategy
      .BOARD_PRIO as string[];
    order.forEach((id) => {
      const ranked = (suite
        .ctx
        .UNIT[id]
        .ranked || []) as string[];
      assert.ok(ranked.length >= 6, `${id} ranked length ${ranked.length} (need ≥ 6 for Suggested Items)`);
      ranked
        .slice(0, 6)
        .forEach((iid, i) => {
          assert.ok(suite.ctx.ITEM[iid], `${id} #${i + 1} unknown item id ${iid}`);
        });
    });
  });

  it("MOVE worn vest Ziggs→Kobuko when reforger ≥ 1 (warmog already held)", () => {
    const bestHolder = (suite.strategy as StrategyDef & {
      bestHolder: (c: string, st: CoachState, e: null, slots: null) => string | null;
    })
      .bestHolder
      .bind(suite.strategy);
    function vestBoard(reforger: string): CoachState {
      return suite.st({
        level: "5",
        stage: "3-5",
        reforger,
        stars: { ziggs: 2, kobuko: 2 },
        comps: { vest: 0 },
        gear: Object.assign(suite.state.emptyGear(), {
          ziggs: [{ kind: "comp", id: "vest" }, null, null],
          // Vest still builds Gargoyle on Kobuko (Spirit Visage is belt+tear).
          kobuko: [{ kind: "item", id: "warmog" }, null, null]
        }),
        placed: [
          { id: "ziggs", pos: [3, 4] as PosCoord, stars: 2 },
          { id: "kobuko", pos: [0, 3] as PosCoord, stars: 2 }
        ]
      });
    }
    const s0 = vestBoard("0");
    assert.equal(bestHolder("vest", s0, null, null), "kobuko");
    const acts0 = suite
      .sets
      .suggestedActions(
      s0,
      suite.sets.decide(s0),
      { notes: [], bad: {} },
      suite.sets.itemNotes(s0),
      suite.sets.suggestBuilds(s0, null)
    );
    assert.ok(
      !acts0.some((a) => /Chain Vest/i.test(a.text || "") && (/PLACE|MOVE .+ off Ziggs/i.test(a.text || ""))),
      `reforger 0: no vest relocate, got: ${acts0
        .map((a) => a.text)
        .join(" | ")}`
    );

    const s1 = vestBoard("1");
    const acts1 = suite
      .sets
      .suggestedActions(
      s1,
      suite.sets.decide(s1),
      { notes: [], bad: {} },
      suite.sets.itemNotes(s1),
      suite.sets.suggestBuilds(s1, null)
    );
    const mv = acts1.find((a) => /MOVE Chain Vest off Ziggs onto Kobuko/i.test(a.text || ""));
    assert.ok(mv && mv.move && mv
      .move
      .kind === "item", mv?.text || acts1
      .map((a) => a.text)
      .join(" | "));
    if (!mv || !mv.move || mv
      .move
      .kind !== "item")
      return;

    assert.equal(mv
      .move
      .from, "ziggs");
    assert.equal(mv
      .move
      .to, "kobuko");
    assert.equal(mv
      .move
      .item, "vest");
  });

  it("vest parked on Ziggs for unlock does not immediately flip to Seraphine", () => {
    const s = suite.st({
      stage: "2-1", level: "3", gold: "0",
      stars: { ziggs: 1, seraphine: 1, swain: 1 },
      comps: { vest: 0 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "comp", id: "vest" }, null, null],
        seraphine: [null, null, null],
        swain: [null, null, null]
      }),
      placed: [
        { id: "ziggs", pos: [3, 0], stars: 1 },
        { id: "seraphine", pos: [3, 6], stars: 1 },
        { id: "swain", pos: [0, 3], stars: 1 }
      ]
    });
    const bestHolderUnlock = (suite.strategy as StrategyDef & {
      bestHolder: (c: string, st: CoachState, e: null, slots: null) => string | null;
    })
      .bestHolder
      .bind(suite.strategy);
    assert.equal(bestHolderUnlock("vest", s, null, null), "ziggs");
    const built = suite
      .sets
      .suggestBuilds(s, suite.state.eclOf(s));
    assert.equal(
      (built.places || []).some((p) => p.comp === "vest" && p.unit !== "ziggs"),
      false,
      "no PLACE vest off Ziggs"
    );
  });

  it("Thief's Gloves on loot with no 3-slot carry emits a STRATEGY HOLD with the reason (never a conditional PUT)", () => {
    const s = suite.st({
      level: "6", stage: "4-2",
      stars: { ziggs: 2, kobuko: 2, tristana: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "flail" }],
        kobuko: [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, null],
        tristana: [{ kind: "item", id: "ie" }, { kind: "item", id: "lw" }, { kind: "item", id: "gs" }]
      }),
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 }
      ],
      loot: [{ kind: "item", id: "tg" }]
    });
    const focus = suite
      .sets
      .decide(s);
    const acts = suite
      .sets
      .suggestedActions(s, focus, { notes: [], bad: {} }, [], { builds: [], places: [], pickLine: null });
    const tgLine = acts.find((a) => /Thief.?s Gloves/i.test(a.text || ""));
    assert.ok(tgLine, acts.map((a) => a.text).join(" | "));
    assert.equal(tgLine!.text, "HOLD Thief's Gloves on bench");
    assert.match(tgLine!.why || "", /no unit has 3 free slots — Tristana has 3 of 3 slots filled/);
    assert.equal(tgLine!.place, null);
  });

  it("Garen is Synthwave + Choreographer (never counts toward Hyperpop or Frontman in strategy)", () => {
    // Kobuko + Garen alone: Hyperpop 1/5, Frontman 1/2 (inactive), Choreographer 1/2 (inactive)
    const onlyGaren = suite.st({
      level: "6", stage: "4-1", gold: "30",
      stars: { kobuko: 2, garen: 1 },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "garen", pos: [0, 4], stars: 1 }
      ]
    });
    const f1 = suite
      .sets
      .decide(onlyGaren);
    const hyper1 = f1
      .traits
      .find((t) => t.name === "Hyperpop");
    const front1 = f1
      .traits
      .find((t) => t.name === "Frontman");
    const choreo1 = f1
      .traits
      .find((t) => t.name === "Choreographer");
    assert.equal(hyper1?.n, 1, "Garen must not count toward Hyperpop");
    assert.equal(front1?.n, 1, "Garen must not count toward Frontman");
    assert.equal(front1?.on, false);
    assert.equal(choreo1?.n, 1);

    // Adding Ziggs + Lulu + Swain activates Frontman 2 (Kobuko+Swain), Choreographer 2 (Lulu+Garen), Arcanist 2 (Ziggs+Swain)
    const withSwain = suite.st({
      level: "6", stage: "4-1", gold: "40",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, garen: 1, swain: 1 },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 3 },
        { id: "garen", pos: [0, 4], stars: 1 },
        { id: "swain", pos: [0, 2], stars: 1 },
        { id: "ziggs", pos: [3, 4], stars: 3 },
        { id: "lulu", pos: [3, 3], stars: 3 }
      ]
    });
    const f2 = suite
      .sets
      .decide(withSwain);
    const hyper2 = f2
      .traits
      .find((t) => t.name === "Hyperpop");
    const front2 = f2
      .traits
      .find((t) => t.name === "Frontman");
    const choreo2 = f2
      .traits
      .find((t) => t.name === "Choreographer");
    const arc2 = f2
      .traits
      .find((t) => t.name === "Arcanist");
    assert.equal(hyper2?.n, 3, "Hyperpop is Ziggs+Kobuko+Lulu only (Garen excluded)");
    assert.equal(front2?.n, 2);
    assert.equal(front2?.on, true, "Kobuko + Swain activates Frontman 2");
    assert.equal(choreo2?.n, 2);
    assert.equal(choreo2?.on, true, "Lulu + Garen activates Choreographer 2");
    assert.equal(arc2?.n, 2);
    assert.equal(arc2?.on, true, "Ziggs + Swain activates Arcanist 2");

    // Tip clarifies Frontman 2 is Kobuko + Swain (not Garen) and Garen gives Choreographer 2
    const plays = Array.from((f2.play || []).map((e) => `${e.unit}: ${e.reason}`));
    assert.deepEqual(plays, ["swain: Frontman 2 is Kobuko + Swain", "garen: Choreographer 2 is Lulu + Garen (Synthwave)"]);
    assert.doesNotMatch((f2.reasons || []).join(" | "), /^PLAY /m);

    // Frontman Emblem can go on Garen (a non-Frontman frontline tank), preferring Garen over backline carries
    const fmLoot = suite.st({
      level: "6", stage: "4-1",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, garen: 1 },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 3 },
        { id: "garen", pos: [0, 4], stars: 1 },
        { id: "ziggs", pos: [3, 4], stars: 3 },
        { id: "lulu", pos: [3, 3], stars: 3 }
      ]
    });
    assert.equal(suite.sets.itemDest(suite.ctx.ITEM["s19-frontman"], null, fmLoot, true, {}), "garen");
  });

  describe("emblem on the bench always yields a placement ACTION", () => {
    const BOARD: PlacedUnit[] = [
      { id: "kobuko", pos: [0, 3], stars: 3 },
      { id: "swain", pos: [0, 2], stars: 2 },
      { id: "garen", pos: [0, 4], stars: 1 },
      { id: "ziggs", pos: [3, 6], stars: 3 },
      { id: "seraphine", pos: [3, 4], stars: 2 },
      { id: "tristana", pos: [3, 5], stars: 3 },
      { id: "lulu", pos: [3, 3], stars: 3 },
      { id: "teemo", pos: [3, 1], stars: 2 }
    ];
    const STARS = { ziggs: 3, kobuko: 3, lulu: 3, tristana: 3, seraphine: 2, swain: 2, garen: 1, teemo: 2 };

    function realistic(emblemId: string, gearOver?: Record<string, (Equip | null)[]>): CoachState {
      const gear = Object.assign(suite.state.emptyGear(), {
        ziggs: [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, null],
        kobuko: [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, null],
        tristana: [{ kind: "item", id: "ie" }, { kind: "item", id: "lw" }, null]
      }, gearOver || {});
      return suite.st({
        level: "8", stage: "5-2", gold: "30",
        stars: STARS,
        gear,
        placed: JSON.parse(JSON.stringify(BOARD)),
        loot: [{ kind: "item", id: emblemId }]
      });
    }
    function actionsFor(s: CoachState): SuggestedAction[] {
      const focus = suite
        .sets
        .decide(s);
      const spots = suite
        .sets
        .placementNotes(s.placed, s);
      const mistakes = suite
        .sets
        .itemNotes(s);
      const built = suite
        .sets
        .suggestBuilds(s, focus.eclipse);
      return suite
        .sets
        .suggestedActions(s, focus, spots, mistakes, built);
    }
    function emblemActions(actions: SuggestedAction[], name: string): SuggestedAction[] {
      return actions.filter((a) => (a.text || "").indexOf(name) >= 0);
    }
    function emblemIds(): string[] {
      const def = suite
        .sets
        .findSet("set19");
      assert.ok(def);
      return def
        .store
        .emblems
        .slice();
    }

    it("completed Bodyguard Emblem on the bench -> ACTION names a specific unit (not silent)", () => {
      const s = realistic("s19-bodyguard");
      const acts = emblemActions(actionsFor(s), "Bodyguard Emblem");
      assert.equal(acts.length, 1, "exactly one emblem action");
      assert.equal(acts[0].text, "PLACE Bodyguard Emblem on Kobuko");
      assert.deepEqual(JSON.parse(JSON.stringify(acts[0].place)), { loot: 0, unit: "kobuko" });
      assert.equal(suite.ctx.coachView.actionSection(acts[0].text), "actions");
      assert.ok(acts[0].why, "action carries a reason");
    });

    it("each of the 22 Set 19 emblems produces a placement action on a board unit that lacks the trait", () => {
      const ids = emblemIds();
      assert.equal(ids.length, 22);
      for (const id of ids) {
        const it = suite.ctx.ITEM[id];
        assert.ok(it && it.emblem && it.trait, `${id} is a Set 19 emblem with a trait`);
        const s = realistic(id);
        const acts = emblemActions(actionsFor(s), it.name);
        assert.equal(acts.length, 1, `${it.name}: exactly one action`);
        const a = acts[0];
        assert.match(a.text, /^(PLACE|PUT|PARK) /, `${it.name}: ${a.text}`);
        assert.equal(suite.ctx.coachView.actionSection(a.text), "actions", `${it.name} lands in ACTIONS`);
        assert.ok(a.place, `${it.name}: clickable PLACE with free slots`);
        const unitId = a.place!.unit;
        assert.ok(BOARD.some((p) => p.id === unitId), `${it.name}: ${unitId} is on the recommended board`);
        assert.ok(suite.ctx.UNIT[unitId]
          .traits
          .indexOf(it.trait!) < 0, `${it.name}: ${unitId} must not already have ${it.trait}`);
        assert.match(a.text, new RegExp(`on ${suite.ctx.UNIT[unitId].name}$`));
      }
    });

    it("emblem actions never go silent when slots are full or no board unit exists", () => {
      const full: Record<string, (Equip | null)[]> = {};
      for (const p of BOARD) full[p.id] = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "ie" }];
      for (const id of emblemIds()) {
        const it = suite.ctx.ITEM[id];
        const a = emblemActions(actionsFor(realistic(id, full)), it.name);
        assert.equal(a.length, 1, `${it.name}: full slots still produce one action`);
        assert.match(a[0].text, /^PUT .+ Emblem on .+ no free slot/, a[0].text);
        assert.equal(a[0].place, null);
        assert.equal(suite.ctx.coachView.actionSection(a[0].text), "actions");
      }
      const empty = suite.st({
        level: "3", stage: "2-1", stars: { ziggs: 0 }, placed: [],
        loot: [{ kind: "item", id: "s19-bodyguard" }]
      });
      const parked = emblemActions(actionsFor(empty), "Bodyguard Emblem");
      assert.equal(parked.length, 1);
      assert.match(parked[0].text, /^PARK Bodyguard Emblem on the bench/);
      assert.equal(suite.ctx.coachView.actionSection(parked[0].text), "actions");
    });

    it("placement action does not flip-flop: applying it leaves no opposing MOVE", () => {
      for (const id of emblemIds()) {
        const it = suite.ctx.ITEM[id];
        const s = realistic(id);
        const a = emblemActions(actionsFor(s), it.name)[0];
        assert.ok(a && a.place, `${it.name}: placement action`);
        const unitId = a.place!.unit;
        const gear = JSON.parse(JSON.stringify(s.gear));
        const slots: (Equip | null)[] = gear[unitId];
        const free = slots.findIndex((e) => !e);
        assert.ok(free >= 0, `${unitId} has a free slot`);
        slots[free] = { kind: "item", id };
        const after: CoachState = Object.assign({}, s, { gear, loot: [] });
        const notes = suite
          .sets
          .itemNotes(after);
        const opposing = notes.filter((n) => typeof n === "object" && n.move && JSON
          .stringify(n.move)
          .indexOf(`"item":"${id}"`) >= 0);
        assert.equal(opposing.length, 0, `${it.name} on ${unitId} was moved again: ${opposing
          .map((n) => (n as { text: string }).text)
          .join(" | ")}`);
        const later = emblemActions(actionsFor(after), it.name);
        assert.equal(later.length, 0, `${it.name} must produce no further action once placed`);
      }
    });

    it("emblem worn on a unit that already has the trait is moved to a unit that lacks it (and stays put)", () => {
      // Arcanist Emblem on Ziggs (already Arcanist) -> Kobuko
      const s = realistic("s19-arcanist", { ziggs: [{ kind: "item", id: "s19-arcanist" }, { kind: "item", id: "rb" }, null] });
      s.loot = [];
      s.reforger = "1";
      const notes = suite
        .sets
        .itemNotes(s);
      const mv = notes.find((n) => typeof n === "object" && /^MOVE Arcanist Emblem off Ziggs onto /.test(n.text));
      assert.ok(mv && typeof mv === "object");
      assert.equal((mv as { text: string }).text, "MOVE Arcanist Emblem off Ziggs onto Kobuko");
      // Once on Kobuko nothing opposes it
      const gear = JSON.parse(JSON.stringify(s.gear));
      gear.ziggs[0] = null;
      gear.kobuko[2] = { kind: "item", id: "s19-arcanist" };
      const after = Object.assign({}, s, { gear });
      const again = suite
        .sets
        .itemNotes(after)
        .filter((n) => typeof n === "object" && n
        .text
        .indexOf("Arcanist Emblem") >= 0);
      assert.equal(again.length, 0);
    });
  });

  it("suggestPositions output is pinned (early, mid, level 8 boards) — dynamic Hyperpop positioning", () => {
    const hexes = (s: CoachState): Record<string, PosCoord> => {
      const out: Record<string, PosCoord> = {};
      suite
        .sets
        .suggestPositions(s.placed, s)
        .forEach((p) => { out[p.id] = [p.pos[0], p.pos[1]]; });
      return JSON.parse(JSON.stringify(out));
    };
    const board = (stars: Record<string, number>): PlacedUnit[] => Object
      .keys(stars)
      .map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: stars[id] }));

    const early = { ziggs: 1, kobuko: 1, seraphine: 1 };
    assert.deepEqual(hexes(suite.st({ level: "4", stage: "2-5", stars: early, placed: board(early) })), {
      ziggs: [3, 6], seraphine: [3, 5], kobuko: [0, 3]
    });

    const mid = { ziggs: 2, kobuko: 2, lulu: 1, tristana: 1, seraphine: 1, teemo: 1 };
    assert.deepEqual(hexes(suite.st({ level: "6", stage: "4-1", stars: mid, placed: board(mid) })), {
      ziggs: [3, 6], seraphine: [3, 5], kobuko: [0, 3], lulu: [3, 3], tristana: [3, 0], teemo: [3, 4]
    });

    const late = { ziggs: 3, kobuko: 3, lulu: 3, tristana: 2, seraphine: 2, teemo: 1, swain: 2, garen: 1 };
    assert.deepEqual(hexes(suite.st({ level: "8", stage: "5-1", stars: late, placed: board(late) })), {
      ziggs: [3, 6], seraphine: [3, 5], kobuko: [0, 3], lulu: [3, 3], tristana: [3, 0], teemo: [3, 4], swain: [1, 3], garen: [1, 2]
    });
  });});

// Dynamic positioning: req/prompts/hyperpop-dynamic-positioning.md (hex = [row, col], row 0 = front, UI is 1-indexed).
// Guide: HP-ACADEMY, HP-BLITZ-COMPS (solo Kobuko, Tristana far-corner bait); mirrored back row (Ziggs [3,6]) per the prompt.
describe("set19-hyperpop-reroll dynamic positioning", () => {
  const HYPERPOP = ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "teemo", "swain", "garen"];
  const COLS = 7;
  const ROWS = 4;

  type Hexes = Record<string, PosCoord>;
  type Gear = Record<string, string[]>;

  /** State at `level` with every id owned (1 star) and placed on [3,3]; `gear` maps unit id -> completed item ids / "comp:<id>". */
  function board(level: number, ids: string[], gear?: Gear): CoachState {
    const stars: Record<string, number> = {};
    ids.forEach((id) => { stars[id] = 1; });
    const rows = suite
      .state
      .emptyGear();
    Object
      .keys(gear || {})
      .forEach((id) => {
      const row: Array<Equip | null> = [null, null, null];
      (gear as Gear)[id].forEach((g, i) => {
        row[i] = (g.indexOf("comp:") === 0)
          ? { kind: "comp", id: g.slice("comp:".length) }
          : { kind: "item", id: g };
      });
      rows[id] = row;
    });
    return suite.st({
      level: String(level), stage: "4-2", stars: stars, gear: rows,
      placed: ids.map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 }))
    });
  }

  function suggest(s: CoachState, placed?: PlacedUnit[]): PlacedUnit[] {
    return suite
      .sets
      .suggestPositions(placed || s.placed, s);
  }

  function hexes(out: PlacedUnit[]): Hexes {
    const res: Hexes = {};
    out.forEach((p) => { res[p.id] = [p.pos[0], p.pos[1]]; });
    return JSON.parse(JSON.stringify(res));
  }

  function check(level: number, ids: string[], want: Hexes, gear?: Gear): void {
    assert.deepEqual(hexes(suggest(board(level, ids, gear))), want);
  }

  /** VM objects have a foreign prototype; round-trip them before deepEqual. */
  function plain<T>(v: T): T {
    return JSON.parse(JSON.stringify(v));
  }

  const E_IDS = ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "swain", "garen"];
  const F_IDS = HYPERPOP;

  it("A: level 3 Ziggs + Kobuko puts Ziggs in the corner and Kobuko front centre", () => {
    check(3, ["ziggs", "kobuko"], { ziggs: [3, 6], kobuko: [0, 3] });
  });

  it("B1: level 4 Seraphine + Elise filler (Elise right of Kobuko)", () => {
    check(4, ["ziggs", "kobuko", "seraphine", "elise"], { ziggs: [3, 6], seraphine: [3, 5], kobuko: [0, 3], elise: [0, 4] });
  });

  it("B2: level 4 no-roll Hyperpop opener (Ziggs, Kobuko, Lulu, Tristana) is a compact line, no bait corner", () => {
    check(4, ["ziggs", "kobuko", "lulu", "tristana"], { ziggs: [3, 6], lulu: [3, 5], tristana: [3, 4], kobuko: [0, 3] });
  });

  it("C: level 5 two fillers fan out right then left of Kobuko", () => {
    check(5, ["ziggs", "kobuko", "seraphine", "elise", "galio"], {
      ziggs: [3, 6], seraphine: [3, 5], kobuko: [0, 3], elise: [0, 4], galio: [0, 2]
    });
  });

  it("D1: level 6 Lulu + Tristana without Teemo: Tristana is NOT in the corner (only 4 back units)", () => {
    check(6, ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "elise"], {
      ziggs: [3, 6], seraphine: [3, 5], lulu: [3, 4], tristana: [3, 3], kobuko: [0, 3], elise: [0, 4]
    });
  });

  it("D2: Lulu holding Teemo's completed items takes the hex next to Ziggs; components do not count", () => {
    const ids = ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "elise"];
    check(6, ids, {
      lulu: [3, 5], seraphine: [3, 4], tristana: [3, 3], ziggs: [3, 6], kobuko: [0, 3], elise: [0, 4]
    }, { lulu: ["nashor", "jg"] });
    // Components (no completed item) leave D1 unchanged.
    check(6, ids, {
      ziggs: [3, 6], seraphine: [3, 5], lulu: [3, 4], tristana: [3, 3], kobuko: [0, 3], elise: [0, 4]
    }, { lulu: ["comp:rod", "comp:tear", "comp:sword"] });
    // A tank item is not a damage item.
    check(6, ids, {
      ziggs: [3, 6], seraphine: [3, 5], lulu: [3, 4], tristana: [3, 3], kobuko: [0, 3], elise: [0, 4]
    }, { lulu: ["gargoyle", "visage"] });
  });

  it("D3: damage-item ties fall back to Seraphine, Lulu, Tristana; more items outrank the order", () => {
    const ids = ["ziggs", "kobuko", "seraphine", "lulu", "tristana"];
    check(5, ids, { ziggs: [3, 6], seraphine: [3, 5], lulu: [3, 4], tristana: [3, 3], kobuko: [0, 3] }, { lulu: ["nashor"], seraphine: ["shojin"] });
    check(5, ids, { ziggs: [3, 6], tristana: [3, 5], seraphine: [3, 4], lulu: [3, 3], kobuko: [0, 3] }, { tristana: ["ie", "lw"], seraphine: ["shojin"] });
  });

  it("E: level 7 Swain + Garen sit behind Kobuko, row 0 holds only Kobuko", () => {
    const out = hexes(suggest(board(7, E_IDS)));
    assert.deepEqual(out, {
      ziggs: [3, 6], seraphine: [3, 5], lulu: [3, 4], tristana: [3, 3], kobuko: [0, 3], swain: [1, 3], garen: [1, 2]
    });
    const row0 = Object
      .keys(out)
      .filter((id) => out[id][0] === 0);
    assert.deepEqual(row0, ["kobuko"]);
  });

  it("F: level 8 full board; Lulu's damage items do not matter once Teemo is selected", () => {
    const want: Hexes = {
      ziggs: [3, 6], seraphine: [3, 5], teemo: [3, 4], lulu: [3, 3], tristana: [3, 0], kobuko: [0, 3], swain: [1, 3], garen: [1, 2]
    };
    check(8, F_IDS, want);
    check(8, F_IDS, want, { lulu: ["nashor", "jg", "flail"] });
  });

  it("F2: level 7 with Teemo: Garen is cut by the board cap, everyone else is as in F", () => {
    const out = hexes(suggest(board(7, F_IDS)));
    assert.equal(out.garen, undefined);
    assert.deepEqual(out, {
      ziggs: [3, 6], seraphine: [3, 5], teemo: [3, 4], lulu: [3, 3], tristana: [3, 0], kobuko: [0, 3], swain: [1, 3]
    });
  });

  it("G: no Ziggs yet: the top-ranked back unit takes the corner", () => {
    check(4, ["kobuko", "seraphine", "lulu"], { seraphine: [3, 6], lulu: [3, 5], kobuko: [0, 3] });
  });

  it("H: an unranked ranged filler (Lux) follows the ranked back units", () => {
    check(5, ["ziggs", "kobuko", "seraphine", "lux", "elise"], {
      ziggs: [3, 6], seraphine: [3, 5], lux: [3, 4], kobuko: [0, 3], elise: [0, 4]
    });
  });

  it("anchor and filler rules: without Kobuko the next tank anchors, Swain / Garen fan out; melee never reach row 3", () => {
    check(5, ["ziggs", "garen", "swain", "elise", "annie"], {
      ziggs: [3, 6], garen: [0, 3], swain: [0, 4], annie: [0, 2], elise: [0, 5]
    });
    // Seven melee: row 0 cols 3,4,2,5,1,6,0 order is by id after the tanks.
    const melee = ["kobuko", "garen", "swain", "elise", "galio", "annie", "nasus"];
    const out = hexes(suggest(board(10, melee)));
    assert.deepEqual(out, {
      kobuko: [0, 3], swain: [1, 3], garen: [1, 2], annie: [0, 4], elise: [0, 2], galio: [0, 5], nasus: [0, 1]
    });
  });

  it("front overflow: row 0 fills right then left of the anchor, then row 1 starts at [1,3]", () => {
    const ids = ["kobuko", "elise", "galio", "annie", "nasus", "ksante", "tibbers", "katarina", "renata", "lucian"];
    const out = hexes(suggest(board(10, ids)));
    const front = ids.filter((id) => ["renata", "lucian"].indexOf(id) < 0);
    front.forEach((id) => { assert.ok(out[id][0] <= 2, `${id} in rows 0-2`); });
    assert.deepEqual(out.kobuko, [0, 3]);
    // Row 0 fills right of the anchor first: cols 4, 2, 5, 1, 6, 0 (ids ascending after Kobuko).
    const row0 = front
      .filter((id) => out[id][0] === 0)
      .sort((a, b) => out[a][1] - out[b][1])
      .map((id) => out[id][1]);
    assert.deepEqual(row0, [0, 1, 2, 3, 4, 5, 6]);
    // Overflow (row 1, [1,3] first since no Swain / Garen) happens only after row 0 is full.
    const rest = front.filter((id) => out[id][0] > 0);
    assert.equal(rest.length, 1);
    assert.deepEqual(out[rest[0]], [1, 3]);
  });

  it("back overflow goes to row 2 when row 3 is full; ranged units are never in row 0", () => {
    const ids = ["ziggs", "seraphine", "lulu", "tristana", "teemo", "lux", "yunara", "lucian", "renata"];
    const out = hexes(suggest(board(10, ids)));
    const row2 = ids.filter((id) => out[id][0] === 2);
    assert.equal(ids
      .filter((id) => out[id][0] === 3)
      .length, COLS);
    assert.equal(row2.length, ids.length - COLS);
    ids.forEach((id) => { assert.ok(out[id][0] >= 2, `${id} not in the front rows`); });
  });

  it("Tristana is bait only with 5 or more back units (Ziggs included)", () => {
    const four = hexes(suggest(board(6, ["ziggs", "kobuko", "seraphine", "lulu", "tristana"])));
    assert.deepEqual(four.tristana, [3, 3]);
    const five = hexes(suggest(board(6, ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "lux"])));
    assert.deepEqual(five.tristana, [3, 0]);
    // Front units do not count toward the back group.
    const fillers = hexes(suggest(board(8, ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "elise", "galio", "annie"])));
    assert.deepEqual(fillers.tristana, [3, 3]);
  });

  it("I: stability from level 7 (E) to level 8 (F): only Lulu and Tristana move, Teemo appears at [3,4]", () => {
    const before = hexes(suggest(board(7, E_IDS)));
    const after = hexes(suggest(board(8, F_IDS)));
    ["ziggs", "kobuko", "seraphine", "swain", "garen"].forEach((id) => {
      assert.deepEqual(after[id], before[id], `${id} stays`);
    });
    assert.deepEqual(before.lulu, [3, 4]);
    assert.deepEqual(after.lulu, [3, 3]);
    assert.deepEqual(before.tristana, [3, 3]);
    assert.deepEqual(after.tristana, [3, 0]);
    assert.deepEqual(after.teemo, [3, 4]);
  });

  it("I: adding Seraphine moves nobody else; adding Swain / Garen leaves the back group alone", () => {
    const a = hexes(suggest(board(4, ["ziggs", "kobuko", "elise"])));
    const b = hexes(suggest(board(5, ["ziggs", "kobuko", "elise", "seraphine"])));
    ["ziggs", "kobuko", "elise"].forEach((id) => { assert.deepEqual(b[id], a[id], id); });
    const c = hexes(suggest(board(6, ["ziggs", "kobuko", "seraphine", "lulu", "tristana"])));
    const d = hexes(suggest(board(7, ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "swain"])));
    Object
      .keys(c)
      .forEach((id) => { assert.deepEqual(d[id], c[id], id); });
    assert.deepEqual(d.swain, [1, 3]);
  });

  it("I: input order, input hexes and call history change nothing", () => {
    const s = board(8, F_IDS);
    const want = JSON.stringify(hexes(suggest(s)), Object.keys(hexes(suggest(s))).sort());
    const key = (placed: PlacedUnit[]): string => {
      const h = hexes(suggest(s, placed));
      return JSON.stringify(h, Object.keys(h).sort());
    };
    assert.equal(key(s.placed.slice().reverse()), want, "reversed input");
    assert.equal(key(s.placed.map((p, i) => Object.assign({}, p, { pos: [i % ROWS, (i * 3) % COLS] as PosCoord }))), want, "scrambled hexes");
    assert.equal(key(s.placed), want, "second call");
    assert.deepEqual(JSON.parse(JSON.stringify(suggest(s))), JSON.parse(JSON.stringify(suggest(s))), "deep-equal output");
  });

  it("output keeps stars, never mutates the input, and drops units over the board cap", () => {
    const s = board(5, F_IDS);
    s.placed = s
      .placed
      .map((p) => Object.assign({}, p, { stars: 2 }));
    const snapshot = JSON.stringify(s.placed);
    const out = suggest(s);
    assert.equal(JSON.stringify(s.placed), snapshot, "input untouched");
    assert.equal(out.length, 5);
    out.forEach((p) => { assert.equal(p.stars, 2); });
  });

  it("without a coach state every placed unit is positioned from the same rules", () => {
    const placed: PlacedUnit[] = ["ziggs", "kobuko", "seraphine"].map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 }));
    suite.activate();
    assert.deepEqual(hexes(suite.sets.suggestPositions(placed, null)), { ziggs: [3, 6], seraphine: [3, 5], kobuko: [0, 3] });
  });

  it("J: role rule + no overlap + inside the board, for every board from level 3 to 10", () => {
    const boards: Array<[number, string[]]> = [
      [3, ["ziggs", "kobuko"]],
      [4, ["ziggs", "kobuko", "seraphine", "elise"]],
      [4, ["ziggs", "kobuko", "lulu", "tristana"]],
      [5, ["ziggs", "kobuko", "seraphine", "elise", "galio"]],
      [6, ["ziggs", "kobuko", "seraphine", "lulu", "tristana", "elise"]],
      [7, E_IDS],
      [7, F_IDS],
      [8, F_IDS],
      [9, F_IDS.concat(["elise"])],
      [10, F_IDS.concat(["elise", "galio"])]
    ];
    boards.forEach((b) => {
      const s = board(b[0], b[1]);
      const out = suggest(s);
      assertSane(out, `level ${b[0]}`);
    });
  });

  function assertSane(out: PlacedUnit[], label: string): void {
    const seen: Record<string, string> = {};
    out.forEach((p) => {
      const [r, c] = p.pos;
      assert.ok(r >= 0 && r < ROWS && c >= 0 && c < COLS, `${label}: ${p.id} inside the 4x7 board`);
      const k = `${r},${c}`;
      assert.equal(seen[k], undefined, `${label}: ${p.id} overlaps ${seen[k]} at ${k}`);
      seen[k] = p.id;
      const range = suite.ctx.UNIT[p.id].range;
      if (range !== undefined && range <= 1)
        assert.ok(r <= 2, `${label}: melee ${p.id} never in row 3`);
      else
        assert.ok(r >= 2, `${label}: ranged ${p.id} never in row 0 or 1`);
    });
  }

  it("sweep: every subset of the Hyperpop roster plus fillers, levels 3-10, keeps all invariants and is deterministic", () => {
    const pool = HYPERPOP.concat(["elise", "galio", "lux"]);
    const base = board(10, pool);
    const total = 1 << pool.length;
    let checked = 0;
    for (let pass = 0; pass < 2; pass++) {
    for (let mask = 1; mask < total; mask++) {
      const ids = pool.filter((_id, i) => (mask & (1 << i)) !== 0);
      const level = (pass === 0)
        ? 3 + (mask % 8)
        : 10;
      const s = Object.assign({}, base, {
        level: String(level),
        stars: Object.assign(suite.state.emptyStars(), ids.reduce((acc: Record<string, number>, id) => { acc[id] = 1; return acc; }, {})),
        placed: ids.map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 }))
      });
      const out = suggest(s);
      const cap = Math.min(ids.length, level);
      assert.equal(out.length, cap, `mask ${mask}: selected count`);
      assertSane(out, `mask ${mask}`);
      out.forEach((p) => { assert.ok(ids.indexOf(p.id) >= 0, `${p.id} was owned`); });
      const h = hexes(out);
      if (h.ziggs)
        assert.deepEqual(h.ziggs, [3, 6], `mask ${mask}: Ziggs corner`);

      if (h.kobuko)
        assert.deepEqual(h.kobuko, [0, 3], `mask ${mask}: Kobuko anchor`);

      const rev = hexes(suggest(s, s.placed.slice().reverse()));
      assert.deepEqual(rev, h, `mask ${mask}: reversed input`);
      checked++;
    }
    }
    assert.equal(checked, (total - 1) * 2);
  });

  it("K: placementNotes use the role rule and the new target hexes", () => {
    const s = board(5, ["ziggs", "kobuko", "seraphine", "elise"]);
    const placed: PlacedUnit[] = [
      { id: "ziggs", pos: [3, 0], stars: 1 },
      { id: "kobuko", pos: [0, 3], stars: 1 },
      { id: "seraphine", pos: [0, 5], stars: 1 },
      { id: "elise", pos: [0, 4], stars: 1 }
    ];
    const notes = suite
      .sets
      .placementNotes(placed, s);
    assert.ok(notes
      .notes
      .indexOf("MOVE Seraphine to the back row") >= 0, notes.notes.join(" | "));
    assert.ok(notes
      .notes
      .indexOf("MOVE Ziggs to row 4, column 7") >= 0, notes.notes.join(" | "));
    assert.equal(notes
      .bad
      .seraphine, true);
    assert.equal(notes
      .bad
      .ziggs, true);
    assert.equal(notes
      .bad
      .kobuko, undefined);
    assert.equal(notes
      .bad
      .elise, undefined);

    const ideal = suggest(s);
    assert.deepEqual(plain(suite
      .sets
      .placementNotes(ideal, s)
      .notes), []);

    // A front-group unit in row 3 is told to move to the front row.
    const wrong = ideal.map((p) => (p.id === "elise"
      ? Object.assign({}, p, { pos: [3, 0] as PosCoord })
      : p));
    assert.ok(suite
      .sets
      .placementNotes(wrong, s)
      .notes
      .indexOf("MOVE Elise to the front row") >= 0);
  });

  it("K: Swain / Garen in row 1 are correct and never get 'MOVE ... to the front row'", () => {
    const s = board(8, F_IDS);
    const ideal = suggest(s);
    const notes = suite
      .sets
      .placementNotes(ideal, s);
    assert.deepEqual(plain(notes.notes), []);
    assert.deepEqual(plain(notes.bad), {});
    assert.deepEqual(hexes(ideal).swain, [1, 3]);
    // A stale old layout (Swain / Garen in row 0) is moved with the exact-hex note, not the row-only one.
    const stale = ideal.map((p) => (p.id === "swain"
      ? Object.assign({}, p, { pos: [0, 4] as PosCoord })
      : p));
    const blob = suite
      .sets
      .placementNotes(stale, s)
      .notes
      .join(" | ");
    assert.match(blob, /MOVE Swain to row 2, column 4/);
    assert.doesNotMatch(blob, /front row/);
  });

  it("K: units dropped by the board cap get a BENCH note each", () => {
    const s = board(4, F_IDS);
    const notes = suite
      .sets
      .placementNotes(s.placed, s);
    const benched = notes
      .notes
      .filter((n) => /^BENCH /.test(n));
    assert.equal(benched.length, F_IDS.length - 4);
    benched.forEach((n) => { assert.ok(!/row/.test(n), n); });
  });

  it("the registered Hyperpop strategy no longer exposes the static end-game tables", () => {
    suite.activate();
    const def = suite
      .sets
      .activeStrategy();
    assert.equal(def.id, "hyperpop-reroll");
    assert.equal(def.posFront, undefined);
    assert.equal(def.posStd, undefined);
    const asMap = suite.strategy as unknown as Record<string, unknown>;
    assert.equal(asMap.POS_STD, undefined);
    assert.equal(asMap.POS_FRONT, undefined);
  });
});

// Recorded from the code before the Hyperpop positioning rewrite; none of these strategies may move.
describe("other strategies keep their positioning", () => {
  function stateOf(set: string, strategy: string, over: Partial<CoachState>): CoachState {
    suite
      .state
      .defaultState();
    suite
      .sets
      .applyActiveFromState({ set: set, strategy: strategy });
    const next = Object.assign({}, suite.state.defaultState(), { set: set, strategy: strategy }, over);
    suite
      .sets
      .applyActiveFromState({ set: set, strategy: strategy });
    next.stars = Object.assign(suite.state.emptyStars(), over.stars || {});
    next.extras = suite
      .state
      .emptyExtras();
    next.gear = suite
      .state
      .emptyGear();
    return next;
  }

  function hexesOf(s: CoachState): Record<string, PosCoord> {
    const out: Record<string, PosCoord> = {};
    suite
      .sets
      .suggestPositions(s.placed || [], s)
      .forEach((p) => { out[p.id] = [p.pos[0], p.pos[1]]; });
    return JSON.parse(JSON.stringify(out));
  }

  function everyone(ids: string[]): { stars: Record<string, number>; placed: PlacedUnit[] } {
    const stars: Record<string, number> = {};
    ids.forEach((id) => { stars[id] = 1; });
    return { stars: stars, placed: ids.map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 })) };
  }

  it("Jazz Jhin level 6 mixed board (jhin.test.ts Case 21)", () => {
    const b = everyone(["jhin", "thresh", "nasus", "mel", "katarina", "samira"]);
    assert.deepEqual(hexesOf(stateOf("set19", "jhin", { stage: "4-2", level: "6", stars: b.stars, placed: b.placed })), {
      thresh: [0, 3], nasus: [0, 4], katarina: [0, 2], jhin: [3, 6], mel: [3, 5], samira: [3, 4]
    });
  });

  it("Jazz Jhin level 9 full board (jhin.test.ts Case 27)", () => {
    const b = everyone(["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"]);
    assert.deepEqual(hexesOf(stateOf("set19", "jhin", { stage: "4-2", level: "9", stars: b.stars, placed: b.placed })), {
      thresh: [0, 3], nasus: [0, 4], ksante: [0, 2], galio: [0, 5], smeech: [0, 1],
      jhin: [3, 6], mel: [3, 5], vladimir: [3, 4], lucian: [3, 3]
    });
  });

  it("Ionic Spark level 8 board (ionic.test.ts positions)", () => {
    assert.deepEqual(hexesOf(stateOf("set19", "ionic", {
      level: "8", stars: { shyvana: 2, jinx: 2, tibbers: 1, annie: 2, gwen: 1 },
      placed: [
        { id: "shyvana", pos: [3, 0], stars: 2 }, { id: "jinx", pos: [0, 0], stars: 2 }, { id: "tibbers", pos: [0, 4], stars: 1 },
        { id: "annie", pos: [3, 6], stars: 2 }, { id: "gwen", pos: [3, 5], stars: 1 }
      ]
    })), { jinx: [3, 6], gwen: [3, 5], shyvana: [0, 2], tibbers: [0, 3], annie: [1, 3] });
  });

  it("Set 18 Eclipse level 6 board with Amumu as the sixth unit (eclipse.test.ts)", () => {
    assert.deepEqual(hexesOf(stateOf("set18", "eclipse", {
      level: "6", gold: "47", hp: "64", stage: "3-3", xp: "0",
      stars: { kayle: 2, sejuani: 2, leona: 2, shen: 2, varus: 2, amumu: 2, diana: 2, aphelios: 2, alune: 2 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 }, { id: "sejuani", pos: [0, 3], stars: 2 }, { id: "leona", pos: [0, 2], stars: 2 },
        { id: "shen", pos: [0, 4], stars: 2 }, { id: "varus", pos: [2, 6], stars: 2 }
      ]
    })), { kayle: [3, 6], varus: [2, 6], sejuani: [0, 3], leona: [0, 2], shen: [0, 4], amumu: [0, 1] });
  });

  it("Set 18 Teemo Reroll level 8 board (teemo.test.ts full board positions)", () => {
    assert.deepEqual(hexesOf(stateOf("set18", "teemo", {
      level: "8", stage: "5-1",
      stars: { teemo18: 3, alistar: 3, leblanc: 2, kobuko18: 2, veigar: 2, hecarim: 1, morgana: 1 }
    })), { teemo18: [3, 6], alistar: [0, 3], leblanc: [3, 5], kobuko18: [0, 2], veigar: [3, 3], hecarim: [0, 4], morgana: [3, 4] });
  });
});