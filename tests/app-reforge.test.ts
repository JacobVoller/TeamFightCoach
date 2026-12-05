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
    this.state = ctx.coach.state;
  }

  base(over?: Partial<CoachState>): CoachState {
    // defaultState() applies the latest set — re-select Eclipse after building the shell.
    const next = Object.assign({}, this.state.defaultState(), { set: "set18", strategy: "eclipse" }, over);
    this.ctx.coach.sets.applyActiveFromState({ set: "set18", strategy: "eclipse" });
    if (over && over.stars) next.stars = Object.assign(this.state.emptyStars(), over.stars);
    else next.stars = this.state.emptyStars();
    if (over && over.extras) next.extras = Object.assign(this.state.emptyExtras(), over.extras);
    else next.extras = this.state.emptyExtras();
    if (over && over.comps) next.comps = Object.assign(this.state.emptyComps(), over.comps);
    if (over && over.gear) next.gear = Object.assign(this.state.emptyGear(), over.gear);
    else next.gear = this.state.emptyGear();
    next.loot = this.state.sanitizeLoot(over && over.loot ? over.loot : []);
    return next;
  }
}

const suite = new ReforgeSuite(loadCoachApp());

describe("CoachApp", { concurrency: false }, () => {

describe("REFORGE apply", () => {
  it("applyMoveAction reforge strips item to bench and spends one reforger", () => {
    // Build gear under set18 so sanitizeGear/activeUnits keep Leona's slot.
    suite.app.st = suite.base({
      reforger: "2",
      stars: { leona: 2, kayle: 2 },
      loot: []
    });
    suite.app.st.gear.leona = [{ kind: "item", id: "tg" }, null, null];

    suite.app.applyMoveAction!({
      kind: "reforge",
      from: "leona",
      eq: { kind: "item", id: "tg" }
    });

    assert.equal(suite.app.st.gear.leona.every((e) => !e), true, "Thief's Gloves removed from Leona");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.app.st.loot)),
      [{ kind: "item", id: "tg" }],
      "stripped item must land on bench/loot"
    );
    assert.equal(String(suite.app.st.reforger), "1", "one reforger consumed");
  });
});

describe("action history export", () => {
  type HistoryApp = {
    actionLog: string[];
    ready: boolean;
    st: CoachState;
    logAction: (line: string) => void;
    formatGameFile: () => string;
    parseGameFile: (text: string) => { set: string; strategy: string; actions: string[] };
    resetAll: () => void;
  };
  const hist = (): HistoryApp => suite.app as unknown as HistoryApp;

  it("formatGameFile includes set/strategy header and actions since reset", () => {
    const app = hist();
    app.actionLog = [];
    app.st = suite.base({ set: "set19", strategy: "hyperpop-reroll" });
    app.ready = true;
    app.logAction("add-comp sword 1");
    app.logAction("set-star ziggs 2");
    const text = app.formatGameFile();
    assert.match(text, /^set: set19\nstrategy: hyperpop-reroll\n---\n/);
    assert.match(text, /add-comp sword 1/);
    assert.match(text, /set-star ziggs 2/);
    const parsed = app.parseGameFile(text);
    assert.equal(parsed.set, "set19");
    assert.equal(parsed.strategy, "hyperpop-reroll");
    assert.equal(JSON.stringify(parsed.actions), JSON.stringify(["add-comp sword 1", "set-star ziggs 2"]));
  });

  it("resetAll clears actionLog", () => {
    const app = hist();
    app.ready = true;
    app.st = suite.base();
    app.actionLog = ["add-comp rod 1"];
    app.resetAll();
    assert.equal(app.actionLog.length, 0);
  });
});

describe("equipRecommended", () => {
  it("fills the first empty gear slot and no-ops when full", () => {
    const equip = (suite.app as unknown as { equipRecommended: (u: string, i: string) => void }).equipRecommended.bind(suite.app);
    suite.app.st = suite.base({
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: { ziggs: 2 }
    });
    suite.ctx.coach.sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    suite.app.st.gear = suite.state.emptyGear();
    suite.app.st.gear.ziggs = [null, null, null];
    suite.app.ready = true;

    equip("ziggs", "rb");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.app.st.gear.ziggs)),
      [{ kind: "item", id: "rb" }, null, null]
    );

    equip("ziggs", "jg");
    assert.equal(suite.app.st.gear.ziggs[1]!.id, "jg");

    suite.app.st.gear.ziggs = [
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
      { kind: "comp", id: "belt" }
    ];
    equip("ziggs", "flail");
    assert.equal(suite.app.st.gear.ziggs[2]!.kind, "comp", "full slots: recommended click is a no-op");
    assert.equal(suite.app.st.gear.ziggs[2]!.id, "belt");
  });
});

describe("extras star-up", () => {
  it("1★ + extras 3 promotes to 2★ and clears that unit's bench only", () => {
    suite.app.st = suite.base({
      stars: { kayle: 1, leona: 1 },
      extras: { kayle: 0, leona: 4 },
      placed: [{ id: "kayle", pos: [3, 6], stars: 1 }]
    });

    (suite.app as unknown as { setExtras: (id: string, n: number) => void }).setExtras("kayle", 3);

    assert.equal(suite.app.st.stars.kayle, 2, "Kayle should star up to 2★");
    assert.equal(suite.app.st.extras.kayle, 0, "Kayle bench extras cleared");
    assert.equal(suite.app.st.extras.leona, 4, "other unit extras untouched");
    assert.equal(suite.app.st.stars.leona, 1, "other unit stars untouched");
    const kaylePlaced = (suite.app.st.placed || []).find((p) => p.id === "kayle");
    assert.ok(kaylePlaced, "Kayle stays placed");
    assert.equal(kaylePlaced!.stars, 2, "board star matches 2★");
  });
});

});
