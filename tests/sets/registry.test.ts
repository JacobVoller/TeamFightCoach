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
    this.sets = ctx
      .coach
      .sets;
    this.state = ctx
      .coach
      .state;
  }

  /** Copy ids out of the vm realm for deepEqual. */
  ids(units: UnitDef[]): string[] {
    return JSON.parse(JSON.stringify(units.map((u) => u.id)));
  }

  activate(set: string, strategy: string): void {
    this
      .sets
      .applyActiveFromState({ set, strategy });
  }
}

const suite = new SetsSuite(loadCoach());

describe("set registry / catalogs", () => {
  it("Set18Catalog and Set19Catalog register via SetCatalog contract", () => {
    const all = suite
      .sets
      .allSets();
    const ids = all.map((s) => s.id);
    assert.ok(ids.includes("set18"));
    assert.ok(ids.includes("set19"));
    // Sorted by set number ascending.
    for (let i = 1; i < all.length; i++) {
      assert.ok(all[i].number >= all[i - 1].number);
    }

    const set18 = suite
      .sets
      .findSet("set18");
    assert.ok(set18);
    assert.equal(set18.number, 18);
    assert.match(set18.name, /Enchanted Wilds|Set 18/);
    assert.ok(Array.isArray(set18.units));
    assert.ok(set18
      .units
      .length >= 10, `Set 18 roster should include Eclipse + Teemo units, got ${  set18
      .units
      .length}`);
    assert.ok(Array.isArray(set18.traits));
    assert.ok(set18.traits.some((t) => t.name === "Lunar"));
    assert.ok(set18.store && set18
      .store
      .items
      .length > 0);
    assert.ok(set18.store.emblems.includes("lunar"));

    const set19 = suite
      .sets
      .findSet("set19");
    assert.ok(set19);
    assert.equal(set19.number, 19);
    assert.match(set19.name, /Prismatic Tour|Set 19/);
    assert.ok(Array.isArray(set19.units));
    assert.ok(set19
      .units
      .length >= 30, `Set 19 roster should include Comp A/B/C units, got ${set19
      .units
      .length}`);
    assert.ok(set19.traits.some((t) => t.name === "Hyperpop"));
    assert.equal(set19
      .store
      .emblems
      .length, 22, "Set 19 store should list all 22 Prismatic Tour emblems");
    assert.ok(set19.store.emblems.includes("s19-bodyguard"));
    assert.ok(set19.store.emblems.includes("s19-kda"));
    assert.ok(set19.store.emblems.includes("s19-hyperpop"));
    assert.ok(set19.store.emblems.includes("s19-frontman"));
    // No Set 19 emblem id may collide with Set 18 emblem ids.
    for (const eid of set19
      .store
      .emblems) {
      assert.ok(!set18
        .store
        .emblems
        .includes(eid), `emblem id clash with set18: ${eid}`);
    }
    // Real portraits on units.png: rows 3–6 (sprites 20–53), K/DA row 7 (63–69), JAXDD and Renegade row 8 (70–78). 54–62 reserved.
    for (const u of set19.units) {
      assert.equal(u.fallback, undefined, `${u.id} should not use monogram fallback`);

      if (u.sprite >= 70) {
        assert.ok(u.sprite <= 78, `${u.id} sprite ${u.sprite}`);
        continue;
      }

      if (u.sprite >= 63) {
        assert.ok(u.sprite <= 69, `${u.id} sprite ${u.sprite}`);
        continue;
      }

      assert.ok(u.sprite >= 20 && u.sprite <= 53, `${u.id} sprite ${u.sprite}`);
    }
    assert.ok(set19.units.some((u) => u.id === "leona19"));
    assert.ok(set19.units.some((u) => u.id === "teemo"));
    assert.ok(set19.units.some((u) => u.id === "kobuko"));

    assert.equal(suite.sets.findSet("set99"), null);
    assert.equal(suite
      .sets
      .latestSet()!.id, "set19");
  });

  it("sets expose augments(); Set 18 empty, Set 19 catalog includes reroll.exe", () => {
    const set18 = suite
      .sets
      .findSet("set18")!;
    assert.ok(Array.isArray(set18.augments));
    assert.equal(set18
      .augments
      .length, 0);

    const set19 = suite
      .sets
      .findSet("set19")!;
    assert.ok(Array.isArray(set19.augments));
    assert.ok(set19
      .augments
      .length >= 300, `expected full Set 19 augment catalog, got ${set19
      .augments
      .length}`);
    const reroll = set19
      .augments
      .find((a) => a.id === "reroll-exe");
    assert.ok(reroll);
    assert.equal(reroll.name, "reroll.exe");
    assert.match(reroll.description, /Ziggs/i);

    const adapter18 = suite
      .ctx
      .findSetAdapter("set18");
    assert.ok(adapter18);
    assert.deepEqual(JSON.parse(JSON.stringify(adapter18.augments())), []);

    const adapter19 = suite
      .ctx
      .findSetAdapter("set19");
    assert.ok(adapter19);
    assert.equal(adapter19
      .augments()
      .length, set19
      .augments
      .length);
  });

  it("Hyperpop rankAugments orders priority ids that resolve in the Set 19 catalog", () => {
    suite.activate("set19", "hyperpop-reroll");
    const strat = suite
      .sets
      .activeStrategy()!;
    assert.equal(typeof strat.rankAugments, "function");
    const st = Object.assign(suite.state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" });
    const ids = strat.rankAugments!(st);
    assert.ok(ids.length > 0);
    assert.equal(ids[0], "reroll-exe");
    assert.ok(ids.includes("bonus-gifts-plus"), "Bonus Gifts+ should be ranked for Hyperpop");
    assert.ok(ids.includes("bonus-gifts"));
    assert.ok(ids.includes("rare-collection"));
    assert.ok(ids.includes("pandoras-bench"));
    const catalog = suite
      .sets
      .findSet("set19")!.augments;
    const byId = new Map(catalog.map((a) => [a.id, a]));
    for (const id of ids) {
      assert.ok(byId.has(id), `rankAugments id missing from catalog: ${id}`);
    }
    // GOLD column resolves Bonus Gifts+ from the ranked list.
    const goldRanked = ids
      .map((id) => byId.get(id)!)
      .filter((a) => a.tier === "gold");
    assert.ok(goldRanked.some((a) => a.id === "bonus-gifts-plus"));
    assert.ok(goldRanked.some((a) => a.id === "reroll-exe"));

    suite.activate("set19", "ionic");
    assert.equal(typeof suite
      .sets
      .activeStrategy()!.rankAugments, "undefined");
    suite.activate("set18", "eclipse");
    assert.equal(typeof suite
      .sets
      .activeStrategy()!.rankAugments, "undefined");
  });

  it("lists strategies per set; unknown set yields empty list", () => {
    const s18 = JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set18").map((s) => s.id)));
    assert.deepEqual(s18, ["eclipse", "teemo"]);
    const s19 = JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set19").map((s) => s.id)));
    assert.deepEqual(s19, ["hyperpop-reroll", "ionic", "jhin", "kda", "jaxdd", "renegade-reroll"]);
    assert.equal(suite
      .sets
      .strategiesForSet("set99")
      .length, 0);
  });

  it("migrateLegacyStrategyId parses setN-strategy; rejects empty/plain ids", () => {
    const a = suite
      .sets
      .migrateLegacyStrategyId("set18-eclipse");
    assert.ok(a);
    assert.equal(a.set, "set18");
    assert.equal(a.strategy, "eclipse");
    const b = suite
      .sets
      .migrateLegacyStrategyId("set19-default");
    assert.ok(b);
    assert.equal(b.set, "set19");
    assert.equal(b.strategy, "default"); // raw parse; resolve maps default → hyperpop-reroll
    assert.equal(suite.sets.migrateLegacyStrategyId(""), null);
    assert.equal(suite.sets.migrateLegacyStrategyId("eclipse"), null);
    assert.equal(suite.sets.migrateLegacyStrategyId("set18"), null);
  });

  it("resolveSetAndStrategy defaults to latest set / first strategy; migrates legacy ids", () => {
    const empty = suite
      .sets
      .resolveSetAndStrategy("", "");
    assert.equal(empty.set, "set19");
    assert.equal(empty.strategy, "hyperpop-reroll");

    const set18First = suite
      .sets
      .resolveSetAndStrategy("set18", "");
    assert.equal(set18First.set, "set18");
    assert.equal(set18First.strategy, "eclipse");

    const missingStrat = suite
      .sets
      .resolveSetAndStrategy("set18", "missing");
    assert.equal(missingStrat.set, "set18");
    assert.equal(missingStrat.strategy, "eclipse");

    const legacy = suite
      .sets
      .resolveSetAndStrategy("", "set18-eclipse");
    assert.equal(legacy.set, "set18");
    assert.equal(legacy.strategy, "eclipse");

    // Pre-set-field saves: bare "eclipse" with empty set → Set 18.
    const bareEclipse = suite
      .sets
      .resolveSetAndStrategy("", "eclipse");
    assert.equal(bareEclipse.set, "set18");
    assert.equal(bareEclipse.strategy, "eclipse");

    // Legacy strategy id is stripped; set stays set19 → "eclipse" missing → first strategy.
    const legacyKeepSet = suite
      .sets
      .resolveSetAndStrategy("set19", "set18-eclipse");
    assert.equal(legacyKeepSet.set, "set19");
    assert.equal(legacyKeepSet.strategy, "hyperpop-reroll");

    // Unknown set → latest; unknown strategy on that set → first strategy.
    const unknown = suite
      .sets
      .resolveSetAndStrategy("set99", "nope");
    assert.equal(unknown.set, "set19");
    assert.equal(unknown.strategy, "hyperpop-reroll");
  });

  it("switching sets keeps matching strategy or falls back to first", () => {
    suite.activate("set18", "eclipse");
    assert.equal(suite
      .sets
      .activeSet()!.id, "set18");
    assert.equal(suite
      .sets
      .activeStrategy()!.id, "eclipse");

    const to19 = suite
      .sets
      .setActiveSet("set19");
    assert.ok(to19);
    assert.equal(to19.id, "set19");
    // "eclipse" is not on set19 → first strategy.
    assert.equal(suite
      .sets
      .activeStrategy()!.id, "hyperpop-reroll");

    suite.activate("set19", "hyperpop-reroll");
    suite
      .sets
      .setActiveSet("set18");
    assert.equal(suite
      .sets
      .activeSet()!.id, "set18");
    assert.equal(suite
      .sets
      .activeStrategy()!.id, "eclipse");

    // Unknown id leaves current active set unchanged.
    const before = suite
      .sets
      .activeSet()!.id;
    const kept = suite
      .sets
      .setActiveSet("set99");
    assert.equal(kept!.id, before);
    assert.equal(suite
      .sets
      .activeSet()!.id, before);
  });

  it("setActiveStrategy selects within active set; unknown id keeps current", () => {
    suite.activate("set18", "eclipse");
    const kept = suite
      .sets
      .setActiveStrategy("nope");
    assert.equal(kept!.id, "eclipse");
    assert.equal(suite
      .sets
      .activeStrategy()!.id, "eclipse");

    suite.activate("set19", "hyperpop-reroll");
    const picked = suite
      .sets
      .setActiveStrategy("hyperpop-reroll");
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
    suite
      .sets
      .setActiveSet("");
    assert.equal(suite.sets.activeStrategy(), null);
    const decided = suite
      .sets
      .decide(st);
    assert.ok(decided.action);
    assert.ok(Array.isArray(decided.reasons));

    const empty = suite
      .sets
      .emptyDecide();
    assert.equal(empty.action, "");
    assert.equal(suite
      .sets
      .emptyPlacement()
      .notes
      .length, 0);
    assert.equal(suite
      .sets
      .emptyBuilds()
      .builds
      .length, 0);

    // Restore so later tests / shared vm stay usable.
    suite.activate("set19", "hyperpop-reroll");
  });

  it("activeUnits / activeTraits / activeStoreOrders follow the active set", () => {
    suite.activate("set19", "hyperpop-reroll");
    const set19Ids = suite.ids(suite.sets.activeUnits());
    ["ziggs", "kobuko", "jinx", "jhin", "leona19", "smeech"].forEach((id) => {
      assert.ok(set19Ids.includes(id), `missing ${id}`);
    });
    assert.equal(set19Ids.length, suite
      .sets
      .findSet("set19")!
      .units
      .length);
    assert.ok(suite.sets.activeTraits().some((t) => t.name === "Hyperpop"));
    assert.ok(suite.sets.activeTraits().some((t) => t.name === "Ionic Spark"));
    assert.ok(suite.sets.activeTraits().some((t) => t.name === "Classical"));
    assert.equal(suite
      .sets
      .activeStoreOrders()
      .emblems
      .length, 22);
    assert.ok(suite.sets.activeStoreOrders().emblems.includes("s19-bodyguard"));
    assert.ok(suite.sets.activeStoreOrders().emblems.includes("s19-kda"));
    assert.ok(suite
      .sets
      .activeTraitColors()
      .Hyperpop);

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
    suite
      .sets
      .setActiveSet("");
    assert.deepEqual(suite.ids(suite.sets.activeUnits()), []);
    assert.equal(suite
      .sets
      .activeTraits()
      .length, 0);
    assert.equal(suite
      .sets
      .activeStoreOrders()
      .items
      .length, 0);

    suite.activate("set19", "hyperpop-reroll");
  });

  it("allKnownUnits merges every registered set roster", () => {
    const known = suite.ids(suite.sets.allKnownUnits());
    assert.ok(known.includes("kayle"));
    assert.ok(known.includes("ziggs"));
    assert.ok(known.includes("tristana"));
    // Deduped: each id once.
    assert.equal(known
      .filter((id) => id === "kayle")
      .length, 1);
    assert.equal(known
      .filter((id) => id === "ziggs")
      .length, 1);
  });

  it("registerSet updates existing metadata/units; rejects invalid defs", () => {
    const before = suite
      .sets
      .allSets()
      .length;
    suite
      .sets
      .registerSet({ id: "", number: 1, name: "bad" });
    suite
      .sets
      .registerSet({ id: "set0", number: 0, name: "zero" });
    assert.equal(suite
      .sets
      .allSets()
      .length, before);
    assert.equal(suite.sets.findSet("set0"), null);

    const probeId = "set18";
    const set18 = suite
      .sets
      .findSet(probeId)!;
    const priorName = set18.name;
    suite
      .sets
      .registerSet({ id: probeId, number: 18, name: "Set 18 Renamed" });
    assert.equal(suite
      .sets
      .findSet(probeId)!.name, "Set 18 Renamed");
    // Restore catalog name.
    suite
      .sets
      .registerSet({ id: probeId, number: 18, name: priorName });
    assert.equal(suite
      .sets
      .findSet(probeId)!.name, priorName);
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
    suite
      .sets
      .registerStrategy("set50", stub);
    const created = suite
      .sets
      .findSet("set50");
    assert.ok(created);
    assert.equal(created.number, 50);
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set50").map((s) => s.id))),
      ["probe"]
    );

    suite.activate("set50", "probe");
    const st = Object.assign(suite.state.defaultState(), { set: "set50", strategy: "probe" });
    suite.activate("set50", "probe");
    assert.equal(suite
      .sets
      .decide(st)
      .action, "PROBE");

    // Re-register replaces same id.
    const stub2 = Object.assign({}, stub, {
      name: "Probe v2",
      decide: (): DecideResult => ({ action: "PROBE2", reasons: [], eclipse: null, traits: [] })
    });
    suite
      .sets
      .registerStrategy("set50", stub2);
    assert.equal(suite
      .sets
      .strategiesForSet("set50")
      .length, 1);
    assert.equal(suite
      .sets
      .activeStrategy()!.name, "Probe v2");
    assert.equal(suite
      .sets
      .decide(st)
      .action, "PROBE2");

    suite.activate("set19", "hyperpop-reroll");
  });

  it("every recipe result exists in its set's catalog; no cross-set emblem leaks", () => {
    const set18 = suite
      .sets
      .findSet("set18")!;
    const set19 = suite
      .sets
      .findSet("set19")!;
    const set18Only = new Set(set18
      .store
      .emblems);
    const set19Only = new Set(set19
      .store
      .emblems);

    for (const setDef of [set18, set19]) {
      const storeIds = new Set([
        ...setDef
          .store
          .items,
        ...setDef
          .store
          .specialItems,
        ...setDef
          .store
          .emblems
      ]);
      assert.ok(setDef
        .recipes
        .length > 0, `${setDef.id} should define recipes`);
      for (const rec of setDef.recipes) {
        assert.ok(suite.ctx.ITEM[rec.result], `${setDef.id}: recipe result "${rec.result}" missing from ITEM`);
        assert.ok(
          storeIds.has(rec.result),
          `${setDef.id}: recipe result "${rec.result}" is not in ${setDef.id}.store`
        );
        assert.equal(suite.sets.setHasItem(setDef, rec.result), true);
      }
    }

    for (const rec of set19.recipes) {
      assert.equal(
        set18Only.has(rec.result),
        false,
        `Set 19 recipe ${rec.a}+${rec.b} must not yield Set 18-only item "${rec.result}"`
      );
    }
    for (const rec of set18.recipes) {
      assert.equal(
        set19Only.has(rec.result),
        false,
        `Set 18 recipe ${rec.a}+${rec.b} must not yield Set 19-only item "${rec.result}"`
      );
    }

    // Sets without a recipe for a pair yield undefined from pairItem (and can override base recipes).
    suite
      .sets
      .registerSet({
      id: "set51",
      number: 51,
      name: "Probe Recipes",
      recipes: [{ a: "sword", b: "sword", result: "rb" }]
    });
    suite
      .sets
      .setActiveSet("set51");
    assert.equal(suite.ctx.coach.craft.pairItem("spatula", "tear"), undefined);
    assert.equal(suite
      .ctx
      .coach
      .craft
      .pairItem("sword", "sword")!.id, "rb");

    suite.activate("set19", "hyperpop-reroll");
  });

  it("Set 19 unit costs and traits match verified Patch 19.1 catalog and trait lists stay bidirectional", () => {
    const set19 = suite
      .sets
      .findSet("set19")!;
    // Verified against Patch 19.1 game files (tft.ninja build 19.1.0.6056524), MetaTFT, Blitz.gg, Mobalytics, LoL Wiki.
    const expected: Record<string, { cost: number; traits: string[] }> = {
      ziggs: { cost: 1, traits: ["Hyperpop", "Arcanist", "Swiftstriker"] },
      kobuko: { cost: 1, traits: ["Hyperpop", "Frontman"] },
      lulu: { cost: 2, traits: ["Hyperpop", "Choreographer"] },
      tristana: { cost: 2, traits: ["Hyperpop", "Hitmaker"] },
      teemo: { cost: 5, traits: ["Hyperpop", "Hype Man"] },
      swain: { cost: 3, traits: ["Rock", "Arcanist", "Frontman"] },
      garen: { cost: 4, traits: ["Synthwave", "Choreographer"] },
      elise: { cost: 1, traits: ["Ionic Spark", "Frontman"] },
      yunara: { cost: 1, traits: ["Ionic Spark", "Swiftstriker"] },
      katarina: { cost: 1, traits: ["Classical", "Slayer"] },
      annie: { cost: 2, traits: ["Ionic Spark", "Arcanist", "Juggernaut"] },
      nasus: { cost: 2, traits: ["Classical", "Bodyguard"] },
      lucian: { cost: 2, traits: ["Jazz", "Hitmaker", "Encore"] },
      renata: { cost: 2, traits: ["Classical", "Choreographer"] },
      lux: { cost: 2, traits: ["Ionic Spark", "Prodigy"] },
      tibbers: { cost: 3, traits: ["Ionic Spark", "Bodyguard"] },
      ksante: { cost: 3, traits: ["Heartsteel", "Bodyguard"] },
      galio: { cost: 3, traits: ["Jazz", "Frontman"] },
      aurora: { cost: 4, traits: ["Ionic Spark", "Renegade"] },
      shyvana: { cost: 4, traits: ["Ionic Spark", "Frontman"] },
      jinx: { cost: 4, traits: ["Ionic Spark", "Hitmaker"] },
      jhin: { cost: 4, traits: ["Classical", "Encore"] },
      thresh: { cost: 4, traits: ["Classical", "Frontman"] },
      mel: { cost: 4, traits: ["R&B", "Arcanist"] },
      leona19: { cost: 4, traits: ["K/DA", "Bodyguard", "Manager"] },
      gwen: { cost: 5, traits: ["Ionic Spark", "Melodic Heart"] },
      vladimir: { cost: 5, traits: ["Classical", "Arcanist"] },
      missfortune: { cost: 5, traits: ["8-Bit", "Hitmaker"] },
      rell: { cost: 5, traits: ["R&B", "Beat Master"] },
      smeech: { cost: 7, traits: ["Jazz", "Slayer"] },
      samira: { cost: 2, traits: ["Classical", "Renegade", "Trickshot"] },
      seraphine: { cost: 2, traits: ["Indie"] },
      braum: { cost: 3, traits: ["Illbeats", "Juggernaut"] },
      yuumi: { cost: 4, traits: ["Illbeats", "Encore"] },
      lillia: { cost: 1, traits: ["K/DA", "Bodyguard"] },
      neeko: { cost: 1, traits: ["K/DA", "Encore", "Prodigy"] },
      gragas: { cost: 2, traits: ["K/DA", "Juggernaut"] },
      evelynn: { cost: 3, traits: ["K/DA", "Renegade"] },
      kaisa: { cost: 3, traits: ["K/DA", "Trickshot"] },
      ekko: { cost: 3, traits: ["True Damage", "Juggernaut", "Prodigy"] },
      akalikda: { cost: 5, traits: ["K/DA"] },
      jax: { cost: 2, traits: ["EDM", "Bodyguard", "Swiftstriker"] },
      kennen: { cost: 1, traits: ["True Damage", "Bodyguard"] },
      vi: { cost: 5, traits: ["EDM", "Juggernaut"] },
      zeri: { cost: 5, traits: ["Goth", "Swiftstriker"] },
      qiyana: { cost: 2, traits: ["True Damage", "Renegade"] },
      graves: { cost: 4, traits: ["Beach Pop", "Renegade"] },
      pyke: { cost: 5, traits: ["Rock", "Renegade"] },
      akalitd: { cost: 5, traits: ["True Damage", "Freestyle"] },
      illaoi: { cost: 2, traits: ["Illbeats", "Frontman"] }
    };

    assert.deepEqual(
      JSON.parse(JSON.stringify(set19.units.map((u) => u.id).sort())),
      Object.keys(expected).sort(),
      "expected table should cover every unit in Set 19 catalog"
    );

    const byId: Record<string, UnitDef> = {};
    for (const u of set19.units) {
      byId[u.id] = u;
      const spec = expected[u.id];
      assert.equal(u.cost, spec.cost, `${u.id} cost`);
      assert.deepEqual(
        JSON.parse(JSON.stringify(u.traits)),
        spec.traits,
        `${u.id} traits`
      );
    }

    // Bidirectional consistency: every unit trait lists that unit in traits[].ids, and vice versa.
    const traitMap: Record<string, string[]> = {};
    for (const t of set19.traits) {
      traitMap[t.name] = JSON.parse(JSON.stringify(t.ids));
      for (const uid of t.ids) {
        assert.ok(byId[uid], `trait ${t.name} references unknown unit ${uid}`);
        assert.ok(
          byId[uid].traits.includes(t.name),
          `trait ${t.name} lists ${uid}, but ${uid}.traits does not include ${t.name}`
        );
      }
    }
    for (const u of set19.units) {
      for (const tName of u.traits) {
        assert.ok(traitMap[tName], `unit ${u.id} references missing trait ${tName}`);
        assert.ok(
          traitMap[tName].includes(u.id),
          `unit ${u.id} has trait ${tName}, but traits[${tName}].ids omits ${u.id}`
        );
      }
    }
    assert.ok(traitMap.Classical.includes("vladimir"));
    assert.ok(!traitMap
      .Frontman
      .includes("garen"));
    assert.ok(!traitMap
      .Hyperpop
      .includes("garen"));
    assert.ok(traitMap.Synthwave.includes("garen"));
    assert.ok(traitMap.Choreographer.includes("garen"));
  });
});
