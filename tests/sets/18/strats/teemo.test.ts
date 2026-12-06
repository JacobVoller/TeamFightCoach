import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

const c = loadCoach();

class TeemoFixtures {
  ctx: CoachVm;
  state: CoachVm["coach"]["state"];
  sets: CoachVm["coach"]["sets"];
  board: CoachVm["coach"]["board"];
  data: CoachVm["gameData"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.state = ctx
      .coach
      .state;
    this.sets = ctx
      .coach
      .sets;
    this.board = ctx
      .coach
      .board;
    this.data = ctx.gameData;
  }

  st(over?: Partial<CoachState>): CoachState {
    this
      .state
      .defaultState();
    this
      .sets
      .applyActiveFromState({ set: "set18", strategy: "teemo" });
    const next = Object.assign({}, this.state.defaultState(), {
      set: "set18", strategy: "teemo"
    }, over);
    this
      .sets
      .applyActiveFromState({ set: "set18", strategy: "teemo" });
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

  texts(actions: CoachNote[]): string[] {
    return actions.map((a) => (typeof a === "string"
      ? a
      : a.text || ""));
  }

  posOf(placed: PlacedUnit[], id: string): PosCoord | null {
    const p = placed.find((x) => x.id === id);
    return p && p.pos
      ? [p.pos[0], p.pos[1]]
      : null;
  }
}

const fx = new TeemoFixtures(c);

describe("set18-teemo", () => {
  const strat = () => c
    .coach
    .sets
    .activeStrategy();

  it("registers Teemo after Eclipse; Eclipse stays default", () => {
    const ids = c
      .coach
      .sets
      .strategiesForSet("set18")
      .map((s) => s.id);
    assert.deepEqual(JSON.parse(JSON.stringify(ids)), ["eclipse", "teemo"]);
    const resolved = c
      .coach
      .sets
      .resolveSetAndStrategy("set18", "");
    assert.equal(resolved.strategy, "eclipse");
    c
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "teemo" });
    assert.equal(c
      .coach
      .sets
      .activeStrategy()
      .name, "Teemo Reroll");
  });

  it("Set 18 Teemo/Alistar data; Set 19 teemo/kobuko unchanged; no shared roster ids", () => {
    c
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "teemo" });
    assert.equal(c
      .UNIT
      .teemo18
      .cost, 2);
    assert.deepEqual(JSON.parse(JSON.stringify(c
      .UNIT
      .teemo18
      .traits)), ["Sprykin", "Invoker"]);
    assert.equal(c
      .UNIT
      .alistar
      .cost, 2);
    assert.ok(c.UNIT.alistar.traits.includes("Elderwood"));
    assert.ok(c.UNIT.alistar.traits.includes("Brawler"));
    assert.equal(c
      .UNIT
      .teemo
      .cost, 5);
    assert.ok(c.UNIT.teemo.traits.includes("Hyperpop"));
    assert.ok(c
      .UNIT
      .kobuko);
    assert.equal(c
      .UNIT
      .kobuko18
      .name, "Kobuko");

    const set18 = c
      .coach
      .sets
      .findSet("set18");
    const set19 = c
      .coach
      .sets
      .findSet("set19");
    const ids18 = new Set((set18.units || []).map((u: UnitDef) => u.id));
    const ids19 = new Set((set19.units || []).map((u: UnitDef) => u.id));
    for (const id of ids18) {
      assert.equal(ids19.has(id), false, `unit id ${id} appears in both sets`);
    }

    assert.ok(c.coach.sets.traitUnitIds("Sprykin").includes("teemo18"));
    assert.ok(c.coach.sets.traitUnitIds("Sprykin").includes("kobuko18"));
    assert.ok(c.coach.sets.traitUnitIds("Sprykin").includes("veigar"));
    assert.ok(c.coach.sets.traitUnitIds("Invoker").includes("teemo18"));
    assert.ok(c.coach.sets.traitUnitIds("Invoker").includes("morgana"));
    assert.ok(c.coach.sets.traitUnitIds("Invoker").includes("sentinel"));
  });

  it("economy helpers: saveLine caps at 50; buyXpLine skips SAVE when interestDisabled", () => {
    const s = strat();
    assert.equal(s.saveLine(0, 72), "SAVE to 50 gold.");
    assert.equal(s.saveLine(50, 72), null);
    const withInterest = s.buyXpLine!(Object.assign({}, { level: "6", xp: "13", gold: "0", interestDisabled: false }) as CoachState, 8)!;
    assert.match(withInterest, /^SAVE to (\d+) gold/);
    const noInterest = s.buyXpLine!(Object.assign({}, { level: "6", xp: "13", gold: "0", interestDisabled: true }) as CoachState, 8)!;
    assert.match(noInterest, /^BUY XP to level 8/);
    assert.doesNotMatch(noInterest, /^SAVE\b/);
  });

  it("level 5 at 3-2 with 40 gold → LEVEL to 6", () => {
    const s = fx.st({ level: "5", gold: "40", stage: "3-2", hp: "80", stars: { teemo18: 1 } });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "LEVEL");
    assert.match((focus.reasons || [])[0] || "", /^BUY XP to level 6/);
  });

  it("level 6 slow-roll above 50 for Teemo 3", () => {
    const s = fx.st({
      level: "6", gold: "62", hp: "80", stage: "3-5",
      stars: { teemo18: 2, alistar: 1 }
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "ROLL");
    const blob = (focus.reasons || []).join(" | ");
    assert.match(blob, /ROLL for Teemo 3 until 50 gold/);
    assert.match(blob, /STAY at level 6/);
  });

  it("level 6 under 50 gold → HOLD SAVE to 50", () => {
    const s = fx.st({
      level: "6", gold: "45", hp: "80", stage: "3-5",
      stars: { teemo18: 2, alistar: 1 }
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "HOLD");
    assert.match((focus.reasons || []).join(" "), /SAVE to 50 gold/);
  });

  it("level 6 at 4-1 under 70 HP digs to 20; under 40 spends all", () => {
    const deep = fx.st({
      level: "6", gold: "40", hp: "55", stage: "4-1",
      stars: { teemo18: 3, alistar: 2 }
    });
    const f1 = c
      .coach
      .sets
      .decide(deep);
    assert.equal(f1.action, "ROLL");
    assert.match((f1.reasons || []).join(" "), /ROLL for Alistar 3 until 20 gold/);

    const allInHp = fx.st({
      level: "6", gold: "40", hp: "25", stage: "4-1",
      stars: { teemo18: 3, alistar: 2 }
    });
    const f2 = c
      .coach
      .sets
      .decide(allInHp);
    assert.equal(f2.action, "ROLL");
    assert.match((f2.reasons || []).join(" "), /Spend all gold/);
  });

  it("CORE3 done at level 6 → LEVEL to 7", () => {
    const s = fx.st({
      level: "6", gold: "60", hp: "80", stage: "4-2",
      stars: { teemo18: 3, alistar: 3 }
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "LEVEL");
    assert.match((focus.reasons || [])[0] || "", /^BUY XP to level 7/);
  });

  it("LeBlanc dig rule at level 7", () => {
    const base = {
      level: "7", gold: "40", hp: "80", stage: "4-5",
      stars: { teemo18: 3, alistar: 3, leblanc: 2 }
    };
    const r20 = c
      .coach
      .sets
      .decide(fx.st(Object.assign({}, base, { extras: { leblanc: 5 } })));
    assert.equal(r20.action, "ROLL");
    assert.match((r20.reasons || []).join(" "), /ROLL for LeBlanc 3 until 20 gold/);

    const r30 = c
      .coach
      .sets
      .decide(fx.st(Object.assign({}, base, { extras: { leblanc: 4 } })));
    assert.equal(r30.action, "ROLL");
    assert.match((r30.reasons || []).join(" "), /ROLL for LeBlanc 3 until 30 gold/);

    const to8 = c
      .coach
      .sets
      .decide(fx.st(Object.assign({}, base, { gold: "80", extras: { leblanc: 1 } })));
    assert.equal(to8.action, "LEVEL");
    assert.match((to8.reasons || []).join(" "), /BUY XP to level 8/);
  });

  it("level 8 buys to 9; never says Do not level to 9", () => {
    const s = fx.st({
      level: "8", gold: "80", hp: "80", stage: "5-2",
      stars: { teemo18: 3, alistar: 3, leblanc: 3 }
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "LEVEL");
    const blob = (focus.reasons || []).join(" ");
    assert.match(blob, /BUY XP to level 9/);
    assert.doesNotMatch(blob, /Do not level to 9/);
  });

  it("eclipsePlan / pivot back to Eclipse", () => {
    const s = strat();
    assert.equal(s.eclipsePlan([], 0, 0, "3-1", false), null);
    assert.equal(s.eclipsePlan([], 0, 0, "4-1", false), false);
    assert.equal(s.eclipsePlan(["alistar"], 0, 0, "4-1", false), true);
    const dead = fx.st({ level: "7", gold: "40", stage: "4-1", stars: {} });
    const focus = c
      .coach
      .sets
      .decide(dead);
    assert.equal(focus.action, "PIVOT");
    assert.match((focus.reasons || []).join(" "), /^PIVOT back to Eclipse/);
  });

  it("JG crafts to teemo18; Gargoyle to alistar; overflow tank to kobuko then sentinel", () => {
    const s = fx.st({
      level: "8", stage: "4-2",
      stars: { teemo18: 2, alistar: 2, kobuko18: 2, sentinel: 1, leblanc: 1 },
      comps: { rod: 1, gloves: 1, vest: 1, cloak: 1 },
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 2 },
        { id: "alistar", pos: [0, 3], stars: 2 },
        { id: "kobuko18", pos: [0, 2], stars: 2 },
        { id: "sentinel", pos: [0, 5], stars: 1 },
        { id: "leblanc", pos: [3, 5], stars: 1 }
      ]
    });
    const built = c
      .coach
      .sets
      .suggestBuilds(s, true);
    const jg = built
      .builds
      .filter((b) => b.item && b
      .item
      .id === "jg");
    assert.ok(jg.length, "expected JG craft");
    assert.equal(jg[0].unit, "teemo18");
    assert.ok(!built
      .builds
      .some((b) => b.item && b
      .item
      .id === "jg" && ["alistar", "kobuko18", "sentinel"].includes(b.unit)));

    const garg = built
      .builds
      .filter((b) => b.item && b
      .item
      .id === "gargoyle");
    assert.ok(garg.length, "expected Gargoyle");
    assert.equal(garg[0].unit, "alistar");

    const gear = c
      .coach
      .state
      .emptyGear();
    gear.alistar = [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "warmog" }, { kind: "item", id: "visage" }];
    const fullAli = fx.st({
      level: "8", stage: "4-2",
      stars: { teemo18: 2, alistar: 2, kobuko18: 2, sentinel: 1 },
      gear,
      comps: { vest: 1, cloak: 1 },
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 2 },
        { id: "alistar", pos: [0, 3], stars: 2 },
        { id: "kobuko18", pos: [0, 2], stars: 2 },
        { id: "sentinel", pos: [0, 5], stars: 1 }
      ]
    });
    assert.equal(c.coach.sets.itemDest(c
      .gameData
      .ITEM
      .gargoyle, null, fullAli, true, {}), "kobuko18");
    const gear2 = c
      .coach
      .state
      .emptyGear();
    gear2.alistar = [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "warmog" }, { kind: "item", id: "visage" }];
    gear2.kobuko18 = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "visage" }];
    const fullBoth = fx.st({
      level: "8", stage: "4-2",
      stars: { teemo18: 2, alistar: 2, kobuko18: 2, sentinel: 1 },
      gear: gear2,
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 2 },
        { id: "alistar", pos: [0, 3], stars: 2 },
        { id: "kobuko18", pos: [0, 2], stars: 2 },
        { id: "sentinel", pos: [0, 5], stars: 1 }
      ]
    });
    assert.equal(c.coach.sets.itemDest(c
      .gameData
      .ITEM
      .gargoyle, null, fullBoth, true, {}), "sentinel");
  });

  it("Morgana only gets AP after Teemo, Alistar, and LeBlanc are full", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.teemo18 = [{ kind: "item", id: "jg" }, { kind: "item", id: "shojin" }, { kind: "item", id: "flail" }];
    gear.leblanc = [{ kind: "item", id: "blue" }, null, null];
    gear.alistar = [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "warmog" }, { kind: "item", id: "visage" }];
    const early = fx.st({
      level: "8", stage: "5-1",
      stars: { teemo18: 3, alistar: 3, leblanc: 2, morgana: 1 },
      gear,
      loot: [{ kind: "item", id: "dcap" }],
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 3 },
        { id: "alistar", pos: [0, 3], stars: 3 },
        { id: "leblanc", pos: [3, 5], stars: 2 },
        { id: "morgana", pos: [3, 4], stars: 1 }
      ]
    });
    assert.equal(c.coach.sets.itemDest(c
      .gameData
      .ITEM
      .dcap, null, early, true, {}), "leblanc");

    gear.leblanc = [{ kind: "item", id: "blue" }, { kind: "item", id: "dcap" }, { kind: "item", id: "shojin" }];
    const ready = fx.st({
      level: "8", stage: "5-1",
      stars: { teemo18: 3, alistar: 3, leblanc: 2, morgana: 1 },
      gear,
      loot: [{ kind: "item", id: "void" }],
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 3 },
        { id: "alistar", pos: [0, 3], stars: 3 },
        { id: "leblanc", pos: [3, 5], stars: 2 },
        { id: "morgana", pos: [3, 4], stars: 1 }
      ]
    });
    assert.equal(c.coach.sets.itemDest(c
      .gameData
      .ITEM
      .void, null, ready, true, {}), "morgana");
  });

  it("never PLACE CARRY on tanks or TANK on carries; no PLACE↔REMOVE bounce", () => {
    const tanks = ["alistar", "kobuko18", "hecarim", "sentinel", "rammus"];
    const placed: PlacedUnit[] = [
      { id: "teemo18", pos: [3, 6], stars: 3 },
      { id: "leblanc", pos: [3, 5], stars: 2 },
      { id: "alistar", pos: [0, 3], stars: 2 },
      { id: "kobuko18", pos: [0, 2], stars: 2 },
      { id: "hecarim", pos: [0, 4], stars: 1 },
      { id: "sentinel", pos: [0, 5], stars: 1 },
      { id: "morgana", pos: [3, 4], stars: 1 }
    ];
    const stars = { teemo18: 3, leblanc: 2, alistar: 2, kobuko18: 2, hecarim: 1, sentinel: 1, morgana: 1 };
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.teemo18 = [{ kind: "item", id: "jg" }, { kind: "item", id: "shojin" }, { kind: "item", id: "flail" }];
    gear.leblanc = [{ kind: "item", id: "blue" }, { kind: "item", id: "dcap" }, { kind: "item", id: "void" }];
    const s = fx.st({
      level: "8", gold: "0", hp: "40", stage: "4-2",
      stars, gear,
      loot: [{ kind: "item", id: "dcap" }, { kind: "item", id: "gargoyle" }],
      placed
    });
    function actionsFor(st: CoachState): SuggestedAction[] {
      const focus = c
        .coach
        .sets
        .decide(st);
      const built = c
        .coach
        .sets
        .suggestBuilds(st, focus.eclipse);
      const spots = c
        .coach
        .sets
        .placementNotes(st.placed, st);
      const mistakes = c
        .coach
        .sets
        .itemNotes(st);
      return c
        .coach
        .sets
        .suggestedActions(st, focus, spots, mistakes, built);
    }
    const lines = fx.texts(actionsFor(s));
    for (const t of lines) {
      if (!/^PLACE /.test(t))
        continue;

      for (const tank of tanks) {
        if (t.indexOf("Gargoyle") >= 0 || t.indexOf("Warmog") >= 0 || t.indexOf("Visage") >= 0)
          continue;

        assert.doesNotMatch(t, new RegExp(`PLACE .+ on ${c.UNIT[tank].name}`), t);
      }
      // CARRY place on tank
      assert.doesNotMatch(t, /PLACE (Jeweled Gauntlet|Rabadon|Deathcap|Spear of Shojin|Blue Buff|Striker) on (Alistar|Kobuko|Hecarim|Sentinel|Rammus)/i, t);
      // TANK place on carry/utility
      assert.doesNotMatch(t, /PLACE (Gargoyle|Warmog|Spirit Visage) on (Teemo|LeBlanc|Morgana)/i, t);
    }
    // Bounce: loot on bench with full carries — no wrong-role PLACE
    assert.doesNotMatch(lines.join(" | "), /PLACE Rabadon'?s Deathcap on (Alistar|Kobuko|Hecarim|Sentinel|Rammus)/i);
  });

  it("craft at 4-1 names Jeweled Gauntlet", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.teemo18 = [{ kind: "comp", id: "rod" }, null, null];
    const s = fx.st({
      level: "6", gold: "40", stage: "4-1",
      stars: { teemo18: 2, alistar: 2 },
      comps: { gloves: 1 },
      gear,
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 2 },
        { id: "alistar", pos: [0, 3], stars: 2 }
      ]
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const blob = fx
      .texts(actions)
      .join(" | ");
    assert.match(blob, /Jeweled Gauntlet/i);
  });

  it("full board positions: Teemo [3,6], LeBlanc [3,5], Alistar [0,3]; tanks row 0", () => {
    // 3 frontliners → colsCentered [2,3,4] puts Alistar at front center [0,3].
    const s = fx.st({
      level: "8", stage: "5-1",
      stars: {
        teemo18: 3, alistar: 3, leblanc: 2, kobuko18: 2, veigar: 2,
        hecarim: 1, morgana: 1
      }
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    assert.deepEqual(fx.posOf(placed, "teemo18"), [3, 6]);
    assert.deepEqual(fx.posOf(placed, "leblanc"), [3, 5]);
    assert.deepEqual(fx.posOf(placed, "alistar"), [0, 3]);
    const front = ["rammus", "kobuko18", "alistar", "hecarim", "sentinel"];
    for (const id of front) {
      const p = placed.find((x) => x.id === id);
      if (p)
        assert.equal(p.pos[0], 0, `${id} on row 0`);
    }
    for (const id of ["teemo18", "leblanc", "morgana", "veigar", "kogmaw"]) {
      const p = placed.find((x) => x.id === id);
      if (p)
        assert.notEqual(p.pos[0], 0, `${id} not on front`);
    }
  });

  it("setLevel 5→6 with owned Hecarim off-board places him on suggestPositions ideal", () => {
    // Same fitBoard / fillEmptyFromSuggest path as Eclipse — Teemo 6th prio is hecarim.
    const placed: PlacedUnit[] = [
      { id: "teemo18", pos: [1, 0], stars: 2 },
      { id: "alistar", pos: [1, 1], stars: 2 },
      { id: "leblanc", pos: [1, 2], stars: 2 },
      { id: "kobuko18", pos: [1, 3], stars: 2 },
      { id: "veigar", pos: [1, 4], stars: 2 },
    ];
    const s5 = fx.st({
      level: "5", stage: "3-3", xp: "4",
      stars: {
        teemo18: 2, alistar: 2, leblanc: 2, kobuko18: 2, veigar: 2, hecarim: 2,
      },
      placed,
    });
    const nextLv = Object.assign({}, s5, { level: "6", xp: "0" });
    const ideal = c
      .coach
      .sets
      .suggestPositions(placed, nextLv);
    const synced = c
      .coach
      .state
      .syncBoard(nextLv, c.coach.board.fillEmptyFromSuggest(placed, nextLv));
    assert.ok(synced.placed.some((p) => p.id === "hecarim"), "Hecarim must appear after level-up");
    assert.equal(synced
      .placed
      .length, 6);
    assert.deepEqual(fx.posOf(synced.placed, "hecarim"), fx.posOf(ideal, "hecarim"));
    for (const p of ideal) {
      assert.deepEqual(fx.posOf(synced.placed, p.id), [p.pos[0], p.pos[1]], `${p.id} hex`);
    }
  });

  it("early positions: solo Alistar [0,3]; Alistar+Kobuko cols [2,3]; Kobuko stays row 0", () => {
    const solo = fx.st({ level: "3", stage: "2-1", stars: { alistar: 1 } });
    assert.deepEqual(fx.posOf(c.coach.sets.suggestPositions([], solo), "alistar"), [0, 3]);

    const duo = fx.st({ level: "4", stage: "2-3", stars: { alistar: 1, kobuko18: 1, teemo18: 1 } });
    const placed = c
      .coach
      .sets
      .suggestPositions([], duo);
    assert.deepEqual(fx.posOf(placed, "kobuko18"), [0, 2]);
    assert.deepEqual(fx.posOf(placed, "alistar"), [0, 3]);
    const kobuko = placed.find((p) => p.id === "kobuko18");
    assert.equal(kobuko.pos[0], 0);

    const onlyK = fx.st({ level: "3", stage: "2-1", stars: { kobuko18: 1 } });
    const kPos = c
      .coach
      .sets
      .suggestPositions([], onlyK)
      .find((p) => p.id === "kobuko18");
    assert.ok(kPos);
    assert.equal(kPos.pos[0], 0);
    assert.notEqual(kPos.pos[0], 1);
  });

  it("without Teemo, LeBlanc and Veigar pack on row 3", () => {
    const s = fx.st({
      level: "5", stage: "2-5",
      stars: { leblanc: 2, veigar: 1, alistar: 1 }
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    for (const id of ["leblanc", "veigar"]) {
      const p = placed.find((x) => x.id === id);
      assert.ok(p, id);
      assert.equal(p.pos[0], 3);
      assert.notEqual(p.pos[0], 2);
    }
  });

  it("Recommended Actions order is HP, board, items, craft, econ, later", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.alistar = [{ kind: "item", id: "jg" }, null, null];
    const s = fx.st({
      level: "7", gold: "20", hp: "20", stage: "4-1",
      stars: { teemo18: 2, alistar: 2, leblanc: 1, kobuko18: 1 },
      comps: { rod: 1, gloves: 1 },
      gear,
      placed: [
        { id: "teemo18", pos: [0, 3], stars: 2 },
        { id: "alistar", pos: [3, 3], stars: 2 },
        { id: "leblanc", pos: [3, 5], stars: 1 },
        { id: "kobuko18", pos: [0, 2], stars: 1 }
      ]
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const lines = fx.texts(actions);
    function firstIndex(re: RegExp): number {
      return lines.findIndex((t) => re.test(t));
    }
    const iHp = firstIndex(/Under \d+ HP|spend everything|spend to stabilize/i);
    const iBoard = firstIndex(/MOVE (Teemo|Alistar)|front row|back row/i);
    const iItem = firstIndex(/MOVE .+ off Alistar|Raw /i);
    const iCraft = firstIndex(/COMBINE |Craft |PLACE /i);
    const iEcon = firstIndex(/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/);
    assert.ok(iHp >= 0 && iBoard >= 0 && iItem >= 0 && iCraft >= 0 && iEcon >= 0, lines.join(" | "));
    assert.ok(iHp < iBoard && iBoard < iItem && iItem < iCraft && iCraft < iEcon, lines.join(" | "));
  });

  it("BUILD Teemo BiS lines classify as STRATEGY", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.teemo18 = [{ kind: "comp", id: "rod" }, null, null];
    const s = fx.st({
      level: "8", gold: "50", stage: "4-2",
      stars: { teemo18: 2, alistar: 2, leblanc: 1 },
      gear,
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 2 },
        { id: "alistar", pos: [0, 3], stars: 2 },
        { id: "leblanc", pos: [3, 5], stars: 1 }
      ]
    });
    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    assert.match(mistakes.map((n) => (typeof n === "string"
      ? n
      : n.text || "")).join(" | "), /BUILD .+ for Teemo/);
    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, c.coach.sets.placementNotes(s.placed, s), mistakes, built);
    const buildLines = fx
      .texts(actions)
      .filter((t) => /^BUILD\b/.test(t));
    assert.ok(buildLines.length);
    for (const t of buildLines) {
      assert.equal(c.coachView.actionSection(t), "strategy");
    }
  });
});
