import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";

/** Set-layer API (SetRegistry + Set 18/19 catalogs). No coaching case exhaustiveness. */
class SetsSuite {
  ctx: CoachVm;
  sets: CoachVm["coach"]["sets"];
  state: CoachVm["coach"]["state"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.sets = ctx.coach.sets;
    this.state = ctx.coach.state;
  }

  /** Copy ids out of the vm realm for deepEqual. */
  ids(units: UnitDef[]): string[] {
    return JSON.parse(JSON.stringify(units.map((u) => u.id)));
  }

  activate(set: string, strategy: string): void {
    this.sets.applyActiveFromState({ set, strategy });
  }
}

const suite = new SetsSuite(loadCoach());

describe("set registry / catalogs", () => {
  it("Set18Catalog and Set19Catalog register via SetCatalog contract", () => {
    const all = suite.sets.allSets();
    const ids = all.map((s) => s.id);
    assert.ok(ids.includes("set18"));
    assert.ok(ids.includes("set19"));
    // Sorted by set number ascending.
    for (let i = 1; i < all.length; i++) {
      assert.ok(all[i].number >= all[i - 1].number);
    }

    const set18 = suite.sets.findSet("set18");
    assert.ok(set18);
    assert.equal(set18.number, 18);
    assert.match(set18.name, /Enchanted Wilds|Set 18/);
    assert.ok(Array.isArray(set18.units));
    assert.ok(set18.units.length >= 10, `Set 18 roster should include Eclipse + Teemo units, got ${  set18.units.length}`);
    assert.ok(Array.isArray(set18.traits));
    assert.ok(set18.traits.some((t) => t.name === "Lunar"));
    assert.ok(set18.store && set18.store.items.length > 0);
    assert.ok(set18.store.emblems.includes("lunar"));

    const set19 = suite.sets.findSet("set19");
    assert.ok(set19);
    assert.equal(set19.number, 19);
    assert.match(set19.name, /Prismatic Tour|Set 19/);
    assert.ok(Array.isArray(set19.units));
    assert.ok(set19.units.length >= 30, `Set 19 roster should include Comp A/B/C units, got ${set19.units.length}`);
    assert.ok(set19.traits.some((t) => t.name === "Hyperpop"));
    assert.deepEqual(JSON.parse(JSON.stringify(set19.store.emblems)), []);
    // Real portraits on units.png rows 3–6 (sprites 20–50) — not letter monograms.
    for (const u of set19.units) {
      assert.equal(u.fallback, undefined, `${u.id} should not use monogram fallback`);
      assert.ok(u.sprite >= 20 && u.sprite <= 50, `${u.id} sprite ${u.sprite}`);
    }
    assert.ok(set19.units.some((u) => u.id === "leona19"));
    assert.ok(set19.units.some((u) => u.id === "teemo"));
    assert.ok(set19.units.some((u) => u.id === "kobuko"));

    assert.equal(suite.sets.findSet("set99"), null);
    assert.equal(suite.sets.latestSet()!.id, "set19");
  });

  it("lists strategies per set; unknown set yields empty list", () => {
    const s18 = JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set18").map((s) => s.id)));
    assert.deepEqual(s18, ["eclipse", "teemo"]);
    const s19 = JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set19").map((s) => s.id)));
    assert.deepEqual(s19, ["hyperpop-reroll", "ionic", "jhin"]);
    assert.equal(suite.sets.strategiesForSet("set99").length, 0);
  });

  it("migrateLegacyStrategyId parses setN-strategy; rejects empty/plain ids", () => {
    const a = suite.sets.migrateLegacyStrategyId("set18-eclipse");
    assert.ok(a);
    assert.equal(a.set, "set18");
    assert.equal(a.strategy, "eclipse");
    const b = suite.sets.migrateLegacyStrategyId("set19-default");
    assert.ok(b);
    assert.equal(b.set, "set19");
    assert.equal(b.strategy, "default"); // raw parse; resolve maps default → hyperpop-reroll
    assert.equal(suite.sets.migrateLegacyStrategyId(""), null);
    assert.equal(suite.sets.migrateLegacyStrategyId("eclipse"), null);
    assert.equal(suite.sets.migrateLegacyStrategyId("set18"), null);
  });

  it("resolveSetAndStrategy defaults to latest set / first strategy; migrates legacy ids", () => {
    const empty = suite.sets.resolveSetAndStrategy("", "");
    assert.equal(empty.set, "set19");
    assert.equal(empty.strategy, "hyperpop-reroll");

    const set18First = suite.sets.resolveSetAndStrategy("set18", "");
    assert.equal(set18First.set, "set18");
    assert.equal(set18First.strategy, "eclipse");

    const missingStrat = suite.sets.resolveSetAndStrategy("set18", "missing");
    assert.equal(missingStrat.set, "set18");
    assert.equal(missingStrat.strategy, "eclipse");

    const legacy = suite.sets.resolveSetAndStrategy("", "set18-eclipse");
    assert.equal(legacy.set, "set18");
    assert.equal(legacy.strategy, "eclipse");

    // Pre-set-field saves: bare "eclipse" with empty set → Set 18.
    const bareEclipse = suite.sets.resolveSetAndStrategy("", "eclipse");
    assert.equal(bareEclipse.set, "set18");
    assert.equal(bareEclipse.strategy, "eclipse");

    // Legacy strategy id is stripped; set stays set19 → "eclipse" missing → first strategy.
    const legacyKeepSet = suite.sets.resolveSetAndStrategy("set19", "set18-eclipse");
    assert.equal(legacyKeepSet.set, "set19");
    assert.equal(legacyKeepSet.strategy, "hyperpop-reroll");

    // Unknown set → latest; unknown strategy on that set → first strategy.
    const unknown = suite.sets.resolveSetAndStrategy("set99", "nope");
    assert.equal(unknown.set, "set19");
    assert.equal(unknown.strategy, "hyperpop-reroll");
  });

  it("switching sets keeps matching strategy or falls back to first", () => {
    suite.activate("set18", "eclipse");
    assert.equal(suite.sets.activeSet()!.id, "set18");
    assert.equal(suite.sets.activeStrategy()!.id, "eclipse");

    const to19 = suite.sets.setActiveSet("set19");
    assert.ok(to19);
    assert.equal(to19.id, "set19");
    // "eclipse" is not on set19 → first strategy.
    assert.equal(suite.sets.activeStrategy()!.id, "hyperpop-reroll");

    suite.activate("set19", "hyperpop-reroll");
    suite.sets.setActiveSet("set18");
    assert.equal(suite.sets.activeSet()!.id, "set18");
    assert.equal(suite.sets.activeStrategy()!.id, "eclipse");

    // Unknown id leaves current active set unchanged.
    const before = suite.sets.activeSet()!.id;
    const kept = suite.sets.setActiveSet("set99");
    assert.equal(kept!.id, before);
    assert.equal(suite.sets.activeSet()!.id, before);
  });

  it("setActiveStrategy selects within active set; unknown id keeps current", () => {
    suite.activate("set18", "eclipse");
    const kept = suite.sets.setActiveStrategy("nope");
    assert.equal(kept!.id, "eclipse");
    assert.equal(suite.sets.activeStrategy()!.id, "eclipse");

    suite.activate("set19", "hyperpop-reroll");
    const picked = suite.sets.setActiveStrategy("hyperpop-reroll");
    assert.ok(picked);
    assert.equal(picked.id, "hyperpop-reroll");
  });

  it("clearing active set nulls globals; decide still follows st.set/strategy", () => {
    suite.activate("set18", "eclipse");
    assert.equal(suite.sets.setActiveSet(""), null);
    assert.equal(suite.sets.activeSet(), null);
    assert.equal(suite.sets.activeStrategy(), null);

    const st = Object.assign(suite.state.defaultState(), { set: "set18", strategy: "eclipse" });
    // defaultState re-applies active; clear again to prove coaching reads st.
    suite.sets.setActiveSet("");
    assert.equal(suite.sets.activeStrategy(), null);
    const decided = suite.sets.decide(st);
    assert.ok(decided.action);
    assert.ok(Array.isArray(decided.reasons));

    const empty = suite.sets.emptyDecide();
    assert.equal(empty.action, "");
    assert.equal(suite.sets.emptyPlacement().notes.length, 0);
    assert.equal(suite.sets.emptyBuilds().builds.length, 0);

    // Restore so later tests / shared vm stay usable.
    suite.activate("set19", "hyperpop-reroll");
  });

  it("activeUnits / activeTraits / activeStoreOrders follow the active set", () => {
    suite.activate("set19", "hyperpop-reroll");
    const set19Ids = suite.ids(suite.sets.activeUnits());
    ["ziggs", "kobuko", "jinx", "jhin", "leona19", "smeech"].forEach((id) => {
      assert.ok(set19Ids.includes(id), `missing ${id}`);
    });
    assert.equal(set19Ids.length, suite.sets.findSet("set19")!.units.length);
    assert.ok(suite.sets.activeTraits().some((t) => t.name === "Hyperpop"));
    assert.ok(suite.sets.activeTraits().some((t) => t.name === "Ionic Spark"));
    assert.ok(suite.sets.activeTraits().some((t) => t.name === "Classical"));
    assert.equal(suite.sets.activeStoreOrders().emblems.length, 0);
    assert.ok(suite.sets.activeTraitColors().Hyperpop);

    suite.activate("set18", "eclipse");
    const set18Active = suite.ids(suite.sets.activeUnits());
    assert.ok(set18Active.includes("kayle"));
    assert.equal(set18Active.includes("ziggs"), false);
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.sets.traitUnitIds("Lunar"))),
      ["diana", "aphelios", "alune"]
    );
    assert.ok(suite.sets.activeStoreOrders().emblems.includes("lunar"));

    // With no active set, helpers return empty.
    suite.sets.setActiveSet("");
    assert.deepEqual(suite.ids(suite.sets.activeUnits()), []);
    assert.equal(suite.sets.activeTraits().length, 0);
    assert.equal(suite.sets.activeStoreOrders().items.length, 0);

    suite.activate("set19", "hyperpop-reroll");
  });

  it("allKnownUnits merges every registered set roster", () => {
    const known = suite.ids(suite.sets.allKnownUnits());
    assert.ok(known.includes("kayle"));
    assert.ok(known.includes("ziggs"));
    assert.ok(known.includes("tristana"));
    // Deduped: each id once.
    assert.equal(known.filter((id) => id === "kayle").length, 1);
    assert.equal(known.filter((id) => id === "ziggs").length, 1);
  });

  it("registerSet updates existing metadata/units; rejects invalid defs", () => {
    const before = suite.sets.allSets().length;
    suite.sets.registerSet({ id: "", number: 1, name: "bad" });
    suite.sets.registerSet({ id: "set0", number: 0, name: "zero" });
    assert.equal(suite.sets.allSets().length, before);
    assert.equal(suite.sets.findSet("set0"), null);

    const probeId = "set18";
    const set18 = suite.sets.findSet(probeId)!;
    const priorName = set18.name;
    suite.sets.registerSet({ id: probeId, number: 18, name: "Set 18 Renamed" });
    assert.equal(suite.sets.findSet(probeId)!.name, "Set 18 Renamed");
    // Restore catalog name.
    suite.sets.registerSet({ id: probeId, number: 18, name: priorName });
    assert.equal(suite.sets.findSet(probeId)!.name, priorName);
  });

  it("registerStrategy can attach a stub strategy to a new set id", () => {
    const stub: StrategyDef = {
      id: "probe",
      name: "Probe",
      rankOrder: [],
      decide: () => ({ action: "PROBE", reasons: [], eclipse: null, traits: [] }),
      suggestBuilds: () => ({ builds: [], places: [], pickLine: null }),
      placementNotes: () => ({ notes: [], bad: {} }),
      itemNotes: () => [],
      suggestedActions: () => [],
      suggestPositions: (placed) => (placed || []).slice(),
      eclipsePlan: () => null,
      hasLunarEmblem: () => false,
      relocateDest: () => null
    };
    suite.sets.registerStrategy("set50", stub);
    const created = suite.sets.findSet("set50");
    assert.ok(created);
    assert.equal(created.number, 50);
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set50").map((s) => s.id))),
      ["probe"]
    );

    suite.activate("set50", "probe");
    const st = Object.assign(suite.state.defaultState(), { set: "set50", strategy: "probe" });
    suite.activate("set50", "probe");
    assert.equal(suite.sets.decide(st).action, "PROBE");

    // Re-register replaces same id.
    const stub2 = Object.assign({}, stub, {
      name: "Probe v2",
      decide: (): DecideResult => ({ action: "PROBE2", reasons: [], eclipse: null, traits: [] })
    });
    suite.sets.registerStrategy("set50", stub2);
    assert.equal(suite.sets.strategiesForSet("set50").length, 1);
    assert.equal(suite.sets.activeStrategy()!.name, "Probe v2");
    assert.equal(suite.sets.decide(st).action, "PROBE2");

    suite.activate("set19", "hyperpop-reroll");
  });
});
