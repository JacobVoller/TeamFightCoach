import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoachApp, type CoachVm } from "./harness";

class ReforgeSuite {
  ctx: CoachVm;
  app: NonNullable<CoachVm["coachApp"]>;
  state: CoachVm["coach"]["state"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    assert.ok(ctx.coachApp, "coachApp must load with app.js");
    this.app = ctx.coachApp;
    this.state = ctx
      .coach
      .state;
  }

  base(over?: Partial<CoachState>): CoachState {
    // defaultState() applies the latest set — re-select Eclipse after building the shell.
    const next = Object.assign({}, this.state.defaultState(), { set: "set18", strategy: "eclipse" }, over);
    this
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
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

    next.loot = this
      .state
      .sanitizeLoot(over && over.loot
      ? over.loot
      : []);
    return next;
  }
}

const suite = new ReforgeSuite(loadCoachApp());

describe("CoachApp", { concurrency: false }, () => {

describe("REFORGE apply", () => {
  it("applyMoveAction reforge strips item to bench and spends one reforger", () => {
    // Build gear under set18 so sanitizeGear/activeUnits keep Leona's slot.
    const st = suite.base({
      reforger: "2",
      stars: { leona: 2, kayle: 2 },
      loot: []
    });
    st
      .gear
      .leona = [{ kind: "item", id: "tg" }, null, null];
    suite
      .app
      .st = st;

    suite
      .app
      .applyMoveAction!({
      kind: "reforge",
      from: "leona",
      eq: { kind: "item", id: "tg" }
    });

    assert.equal(suite.app.st.gear.leona.every((e) => !e), true, "Thief's Gloves removed from Leona");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .app
        .st
        .loot)),
      [{ kind: "item", id: "tg" }],
      "stripped item must land on bench/loot"
    );
    assert.equal(String(suite
      .app
      .st
      .reforger), "1", "one reforger consumed");
  });
});

describe("action history export", () => {
  type HistoryApp = {
    actionLog: string[];
    ready: boolean;
    st: CoachState;
    logAction: (line: string) => void;
    formatGameFile: () => string;
    parseGameFile: (text: string) => {
      set: string;
      strategy: string;
      actions: string[];
      snapshot: Record<string, unknown> | null;
    };
    loadGameFile: (text: string) => { ok: boolean; error?: string };
    resetAll: () => void;
  };
  const hist = (): HistoryApp => suite.app as unknown as HistoryApp;

  it("formatGameFile includes set/strategy header, actions since reset, and @snapshot", () => {
    const app = hist();
    app.actionLog = [];
    app.st = suite.base({ set: "set19", strategy: "hyperpop-reroll", gold: "44", stage: "3-2" });
    app.ready = true;
    app.logAction("add-comp sword 1");
    app.logAction("set-star ziggs 2");
    const text = app.formatGameFile();
    assert.match(text, /^set: set19\nstrategy: hyperpop-reroll\n---\n/);
    assert.match(text, /add-comp sword 1/);
    assert.match(text, /set-star ziggs 2/);
    assert.match(text, /\n@snapshot\n\{/);
    assert.match(text, /"gold":"44"/);
    assert.match(text, /"stage":"3-2"/);
    const parsed = app.parseGameFile(text);
    assert.equal(parsed.set, "set19");
    assert.equal(parsed.strategy, "hyperpop-reroll");
    assert.equal(JSON.stringify(parsed.actions), JSON.stringify(["add-comp sword 1", "set-star ziggs 2"]));
    assert.ok(parsed.snapshot);
    assert.equal(parsed.snapshot!.gold, "44");
  });

  it("formatGameFile snapshot alone still describes the board when actionLog is empty", () => {
    const app = hist();
    app.actionLog = [];
    app.st = suite.base({
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "3-2",
      gold: "44",
      stars: { ziggs: 2, kobuko: 2 }
    });
    app.ready = true;
    const text = app.formatGameFile();
    assert.match(text, /^set: set19\nstrategy: hyperpop-reroll\n---\n@snapshot\n/);
    assert.match(text, /"ziggs":2/);
    assert.match(text, /"kobuko":2/);
  });

  it("resetAll clears actionLog", () => {
    const app = hist();
    app.ready = true;
    app.st = suite.base();
    app.actionLog = ["add-comp rod 1"];
    app.resetAll();
    assert.equal(app
      .actionLog
      .length, 0);
  });

  it("loadGameFile replays actions and lands on snapshot state", () => {
    const app = hist();
    app.ready = true;
    app.st = suite.base({ set: "set19", strategy: "hyperpop-reroll", gold: "10", stage: "2-1" });
    app.actionLog = [];
    const file = [
      "set: set19",
      "strategy: hyperpop-reroll",
      "---",
      "add-comp sword 1",
      "set-star ziggs 2",
      "set-gold 44",
      "set-stage 3-2",
      "@snapshot",
      JSON.stringify({
        level: "5",
        xp: "0",
        gold: "44",
        hp: "88",
        stage: "3-2",
        players: "7",
        reforger: "0",
        randomize: false,
        interestDisabled: false,
        cheapLevels: false,
        hideOptionalOrderSteps: false,
        stars: { ziggs: 2, kobuko: 2 },
        extras: {},
        comps: { sword: 2 },
        placed: [{ id: "ziggs", pos: [3, 0], stars: 2 }, { id: "kobuko", pos: [0, 1], stars: 2 }],
        gear: {},
        loot: [{ kind: "item", id: "tg" }]
      })
    ].join("\n");
    const result = app.loadGameFile(file);
    assert.equal(result.ok, true, result.error || "load ok");
    assert.equal(app
      .st
      .gold, "44");
    assert.equal(app
      .st
      .hp, "88");
    assert.equal(app
      .st
      .stage, "3-2");
    assert.equal(app
      .st
      .players, "7");
    assert.equal(app
      .st
      .stars
      .ziggs, 2);
    assert.equal(app
      .st
      .stars
      .kobuko, 2);
    assert.equal(app
      .st
      .comps
      .sword, 2);
    assert.equal(app
      .st
      .loot
      .length, 1);
    assert.equal(app.st.loot[0].id, "tg");
    // VM-realm arrays are not deepStrictEqual to host arrays — compare by value.
    assert.equal(
      JSON.stringify([].slice.call(app.actionLog)),
      JSON.stringify(["add-comp sword 1", "set-star ziggs 2", "set-gold 44", "set-stage 3-2"])
    );
  });

  it("loadGameFile with actions only (no snapshot) rebuilds from steps", () => {
    const app = hist();
    app.ready = true;
    app.st = suite.base({ set: "set19", strategy: "hyperpop-reroll" });
    const file = [
      "set: set19",
      "strategy: hyperpop-reroll",
      "---",
      "set-stat gold 30",
      "set-stat stage 3-2",
      "set-star ziggs 2",
      "add-comp rod 1",
      "to-bench item:tg"
    ].join("\n");
    const result = app.loadGameFile(file);
    assert.equal(result.ok, true, result.error || "load ok");
    assert.equal(app
      .st
      .gold, "30");
    assert.equal(app
      .st
      .stage, "3-2");
    assert.equal(app
      .st
      .stars
      .ziggs, 2);
    assert.equal(app
      .st
      .comps
      .rod, 1);
    assert.equal(app.st.loot.some((e) => e.kind === "item" && e.id === "tg"), true);
  });

  it("loadGameFile rejects empty paste", () => {
    const app = hist();
    app.ready = true;
    const result = app.loadGameFile("   ");
    assert.equal(result.ok, false);
    assert.match(String(result.error || ""), /paste/i);
  });
});

describe("equipRecommended", () => {
  it("allows a second BiS copy when ranked wants duplicates (Kobuko 2× Gargoyle)", () => {
    const equip = (suite.app as unknown as { equipRecommended: (u: string, i: string) => void })
      .equipRecommended
      .bind(suite.app);
    const st = suite.base({
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: { kobuko: 2 }
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    st.gear = suite
      .state
      .emptyGear();
    st
      .gear
      .kobuko = [{ kind: "item", id: "gargoyle" }, null, null];
    suite
      .app
      .st = st;
    suite
      .app
      .ready = true;

    equip("kobuko", "gargoyle");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .app
        .st
        .gear
        .kobuko)),
      [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "gargoyle" }, null],
      "second Stoneplate click equips another copy"
    );
  });

  it("crafts a second Gargoyle from components while one is already equipped", () => {
    const equipComp = (suite.app as unknown as { equipRecommendedComp: (u: string, c: string) => void })
      .equipRecommendedComp
      .bind(suite.app);
    const st = suite.base({
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: { kobuko: 2 }
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    st.gear = suite
      .state
      .emptyGear();
    st
      .gear
      .kobuko = [
      { kind: "item", id: "gargoyle" },
      { kind: "comp", id: "vest" },
      null
    ];
    suite
      .app
      .st = st;
    suite
      .app
      .ready = true;

    equipComp("kobuko", "cloak");
    const row = suite
      .app
      .st
      .gear
      .kobuko;
    const gargoyles = row.filter((e) => e && e.kind === "item" && e.id === "gargoyle");
    assert.equal(gargoyles.length, 2, "vest+cloak combine into a second Stoneplate");
  });

  it("fills the first empty gear slot and no-ops when full", () => {
    const equip = (suite.app as unknown as { equipRecommended: (u: string, i: string) => void })
      .equipRecommended
      .bind(suite.app);
    const st1 = suite.base({
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: { ziggs: 2 }
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    st1.gear = suite
      .state
      .emptyGear();
    st1
      .gear
      .ziggs = [null, null, null];
    suite
      .app
      .st = st1;
    suite
      .app
      .ready = true;

    equip("ziggs", "rb");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .app
        .st
        .gear
        .ziggs)),
      [{ kind: "item", id: "rb" }, null, null]
    );

    equip("ziggs", "jg");
    assert.equal(suite.app.st.gear.ziggs[1]!.id, "jg");

    const stFull = Object.assign({}, suite
      .app
      .st, {
      gear: Object.assign({}, suite
        .app
        .st
        .gear, {
        ziggs: [
          { kind: "item", id: "rb" },
          { kind: "item", id: "jg" },
          { kind: "comp", id: "belt" }
        ] as [Equip | null, Equip | null, Equip | null]
      })
    });
    suite
      .app
      .st = stFull;
    equip("ziggs", "flail");
    assert.equal(suite.app.st.gear.ziggs[2]!.kind, "comp", "full slots: recommended click is a no-op");
    assert.equal(suite.app.st.gear.ziggs[2]!.id, "belt");
  });
});

describe("equipRecommendedComp", () => {
  it("fills the first empty gear slot, crafts when pairing, and no-ops when blocked", () => {
    const equip = (suite.app as unknown as { equipRecommendedComp: (u: string, c: string) => void })
      .equipRecommendedComp
      .bind(suite.app);
    const st1 = suite.base({
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: { ziggs: 2 }
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    st1.gear = suite
      .state
      .emptyGear();
    st1
      .gear
      .ziggs = [null, null, null];
    suite
      .app
      .st = st1;
    suite
      .app
      .ready = true;

    equip("ziggs", "bow");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .app
        .st
        .gear
        .ziggs)),
      [{ kind: "comp", id: "bow" }, null, null]
    );

    equip("ziggs", "rod");
    const afterPair = suite
      .app
      .st
      .gear
      .ziggs;
    const crafted = afterPair.some((e) => e && e.kind === "item" && e.id === "rb");
    assert.ok(crafted, "bow + rod click crafts Recurve Blade when allowed");

    const stFull = Object.assign({}, suite
      .app
      .st, {
      gear: Object.assign({}, suite
        .app
        .st
        .gear, {
        ziggs: [
          { kind: "item", id: "rb" },
          { kind: "item", id: "jg" },
          { kind: "item", id: "dcap" }
        ] as [Equip | null, Equip | null, Equip | null]
      })
    });
    suite
      .app
      .st = stFull;
    equip("ziggs", "belt");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .app
        .st
        .gear
        .ziggs)),
      [
        { kind: "item", id: "rb" },
        { kind: "item", id: "jg" },
        { kind: "item", id: "dcap" }
      ],
      "full slots with no craft pair: recommended component click is a no-op"
    );
  });
});

describe("extras star-up", () => {
  it("1★ + extras 3 promotes to 2★ and clears that unit's bench only", () => {
    suite
      .app
      .st = suite.base({
      stars: { kayle: 1, leona: 1 },
      extras: { kayle: 0, leona: 4 },
      placed: [{ id: "kayle", pos: [3, 6], stars: 1 }]
    });

    (suite.app as unknown as { setExtras: (id: string, n: number) => void }).setExtras("kayle", 3);

    assert.equal(suite
      .app
      .st
      .stars
      .kayle, 2, "Kayle should star up to 2★");
    assert.equal(suite
      .app
      .st
      .extras
      .kayle, 0, "Kayle bench extras cleared");
    assert.equal(suite
      .app
      .st
      .extras
      .leona, 4, "other unit extras untouched");
    assert.equal(suite
      .app
      .st
      .stars
      .leona, 1, "other unit stars untouched");
    const kaylePlaced = (suite
      .app
      .st
      .placed || []).find((p) => p.id === "kayle");
    assert.ok(kaylePlaced, "Kayle stays placed");
    assert.equal(kaylePlaced!.stars, 2, "board star matches 2★");
  });
});

});
