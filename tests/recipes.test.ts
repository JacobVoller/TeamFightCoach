import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, loadCoachApp, type CoachVm } from "./harness";

/** Data-driven coverage of set-scoped item recipes via SetRegistry + ItemCraft. */
class RecipeSuite {
  ctx: CoachVm;
  data: CoachVm["gameData"];
  craft: CoachVm["coach"]["craft"];
  sets: CoachVm["coach"]["sets"];
  items: ItemDef[];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.data = ctx.gameData;
    this.craft = ctx
      .coach
      .craft;
    this.sets = ctx
      .coach
      .sets;
    this.items = this
      .data
      .ITEMS as ItemDef[];
  }

  poolFor(a: string, b: string): CompBag {
    const pool = this
      .ctx
      .coach
      .state
      .emptyComps() as CompBag;
    if (a === b)
      pool[a] = 2;
    else {
      pool[a] = 1;
      pool[b] = 1;
    }
    return pool;
  }

  pairKey(a: string, b: string): string {
    return a <= b
      ? `${a}+${b}`
      : `${b}+${a}`;
  }
}

const suite = new RecipeSuite(loadCoach());
const set18Recipes = suite
  .sets
  .recipesForSet("set18");
const set19Recipes = suite
  .sets
  .recipesForSet("set19");

describe("item recipes (set-scoped)", () => {
  it("shared ITEMS table keeps base recipes on non-emblems and null on all emblems", () => {
    for (const it of suite.items) {
      const hasA = it.a != null;
      const hasB = it.b != null;
      assert.equal(
        hasA,
        hasB,
        `${it.id}: recipe sides must both be set or both null (a=${it.a}, b=${it.b})`
      );

      if (it.emblem) {
        assert.equal(it.a, null, `${it.id}: emblem recipe must be set-owned, not global`);
        assert.equal(it.b, null, `${it.id}: emblem recipe must be set-owned, not global`);
      }

    }
    const base = suite
      .ctx
      .baseRecipes();
    assert.equal(base.length, 39, "expected 39 shared base recipes (36 standard + 3 Tactician)");
  });

  it("Set 18: Spatula + Tear produces Lunar Emblem (and all 16 Set 18 emblems craft)", () => {
    suite
      .sets
      .setActiveSet("set18");
    const lunar = suite
      .craft
      .pairItem("spatula", "tear");
    assert.ok(lunar, "Set 18 Spatula + Tear must produce Lunar Emblem");
    assert.equal(lunar.id, "lunar");
    assert.equal(lunar.name, "Lunar Emblem");
    assert.equal(suite
      .craft
      .pairItem("tear", "spatula")!.id, "lunar");
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.craft.recipeOf("lunar"))),
      { a: "spatula", b: "tear", result: "lunar" }
    );
    assert.equal(set18Recipes.length, 55, "expected 55 Set 18 recipes (39 base + 16 emblems)");

    // Set 18 elusive emblems have no recipe.
    for (const elusive of ["defender", "jugger", "coven", "flora"]) {
      assert.equal(suite.craft.recipeOf(elusive), null, `${elusive} should be uncraftable in Set 18`);
    }
  });

  it("Set 19: Spatula + Tear does NOT produce Lunar Emblem or any Set 18 emblem", () => {
    suite
      .sets
      .setActiveSet("set19");
    const spatTear = suite
      .craft
      .pairItem("spatula", "tear");
    assert.ok(spatTear, "Set 19 Spatula + Tear produces Beach Pop Emblem");
    assert.notEqual(spatTear.id, "lunar", "Set 19 must not yield Set 18 Lunar Emblem");
    assert.equal(spatTear.id, "s19-beachpop");
    assert.equal(suite
      .craft
      .pairItem("tear", "spatula")!.id, "s19-beachpop");

    // Set 18 emblems must not have recipes in Set 19.
    const set18Emblems = suite
      .sets
      .findSet("set18")!
      .store
      .emblems;
    for (const eid of set18Emblems) {
      assert.equal(suite.craft.recipeOf(eid), null, `Set 18 emblem ${eid} must not be craftable in Set 19`);
    }

    // Verified Set 19 recipes (patch 19.1: EmblemComp.gg / League Wiki / Blitz.gg).
    assert.equal(suite
      .craft
      .pairItem("spatula", "rod")!.id, "s19-kda");
    assert.equal(suite
      .craft
      .pairItem("pan", "vest")!.id, "s19-bodyguard");
    assert.equal(suite
      .craft
      .pairItem("pan", "belt")!.id, "s19-frontman");
    assert.equal(suite
      .craft
      .pairItem("spatula", "cloak")!.id, "s19-ionicspark");
    assert.equal(suite
      .craft
      .pairItem("spatula", "vest")!.id, "s19-heartsteel");
    assert.equal(set19Recipes.length, 55, "expected 55 Set 19 recipes (39 base + 16 emblems)");

    // Set 19 elusive emblems have no recipe.
    for (const elusive of [
      "s19-choreographer", "s19-hyperpop", "s19-jazz",
      "s19-juggernaut", "s19-manager", "s19-truedamage"
    ]) {
      assert.equal(suite.craft.recipeOf(elusive), null, `${elusive} should be uncraftable in Set 19`);
    }
  });

  it("switching sets switches pairItem, craftResult, worn-combine, lex, and craft grid", () => {
    const appCtx = loadCoachApp();
    // Start on Set 18
    appCtx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    assert.equal(appCtx
      .coach
      .craft
      .pairItem("spatula", "tear")!.id, "lunar");
    assert.match(appCtx.coachView.renderCraftGrid(), /Lunar Emblem/);
    assert.doesNotMatch(appCtx.coachView.renderCraftGrid(), /Beach Pop Emblem/);

    const base18 = appCtx
      .coach
      .state
      .defaultState();
    appCtx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const st18 = Object.assign(base18, {
      set: "set18",
      strategy: "eclipse",
      stars: Object.assign(appCtx.coach.state.emptyStars(), { varus: 2 }),
      comps: Object.assign(appCtx.coach.state.emptyComps(), { spatula: 1, tear: 1 }),
      gear: Object.assign(appCtx.coach.state.emptyGear(), {
        varus: [{ kind: "comp", id: "spatula" }, null, null]
      })
    });
    const worn18 = appCtx
      .coach
      .craft
      .craftWornIncomingResult(st18, "varus", "tear", null);
    assert.ok(worn18);
    assert.equal(worn18
      .item
      .id, "lunar");
    const crafted18 = appCtx
      .coach
      .craft
      .craftResult(st18, appCtx
      .ITEM
      .lunar, "varus", null);
    assert.ok(crafted18);

    // Switch to Set 19
    appCtx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    assert.equal(appCtx
      .coach
      .craft
      .pairItem("spatula", "tear")!.id, "s19-beachpop");
    assert.match(appCtx.coachView.renderCraftGrid(), /Beach Pop Emblem/);
    assert.doesNotMatch(appCtx.coachView.renderCraftGrid(), /Lunar Emblem/);

    const st19 = Object.assign(appCtx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: Object.assign(appCtx.coach.state.emptyStars(), { ziggs: 2 }),
      comps: Object.assign(appCtx.coach.state.emptyComps(), { spatula: 1, tear: 1 }),
      gear: Object.assign(appCtx.coach.state.emptyGear(), {
        ziggs: [{ kind: "comp", id: "spatula" }, null, null]
      })
    });
    // Combining Spatula + Tear on a Set 19 unit produces Beach Pop Emblem, NOT Lunar Emblem.
    const worn19 = appCtx
      .coach
      .craft
      .craftWornIncomingResult(st19, "ziggs", "tear", null);
    assert.ok(worn19);
    assert.equal(worn19
      .item
      .id, "s19-beachpop");
    assert.notEqual(worn19
      .item
      .id, "lunar");
    // Attempting to craft Set 18 Lunar Emblem in Set 19 state is rejected.
    assert.equal(appCtx.coach.craft.craftResult(st19, appCtx
      .ITEM
      .lunar, "ziggs", null), null);
    // Crafting Set 19 Beach Pop Emblem in Set 19 state succeeds.
    const crafted19 = appCtx
      .coach
      .craft
      .craftResult(st19, appCtx.ITEM["s19-beachpop"], "ziggs", null);
    assert.ok(crafted19);
    // lex resolves colliding display name ("Juggernaut Emblem") to active set's item id.
    const jugTok19 = appCtx
      .coach
      .craft
      .lex("Juggernaut Emblem")
      .find((t) => t.kind === "item");
    assert.ok(jugTok19 && jugTok19.kind === "item" && jugTok19.id === "s19-juggernaut");
    appCtx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const jugTok18 = appCtx
      .coach
      .craft
      .lex("Juggernaut Emblem")
      .find((t) => t.kind === "item");
    assert.ok(jugTok18 && jugTok18.kind === "item" && jugTok18.id === "jugger");
  });

  it("each set's component pairs map to at most one result and have valid comps", () => {
    const compIds = new Set((suite
      .ctx
      .COMPS as CompDef[]).map((c) => c.id));
    for (const setDef of suite
      .sets
      .allSets()) {
      const seen = new Map<string, string>();
      for (const rec of setDef.recipes) {
        assert.ok(compIds.has(rec.a), `${setDef.id}: unknown comp a=${rec.a}`);
        assert.ok(compIds.has(rec.b), `${setDef.id}: unknown comp b=${rec.b}`);
        const key = suite.pairKey(rec.a, rec.b);
        const prior = seen.get(key);
        assert.equal(prior, undefined, `${setDef.id}: duplicate recipe ${key}: ${prior} and ${rec.result}`);
        seen.set(key, rec.result);
      }
    }
  });

  for (const { setId, list } of [
    { setId: "set18", list: set18Recipes },
    { setId: "set19", list: set19Recipes }
  ]) {
    for (const rec of list) {
      const label = rec.a === rec.b
        ? `${rec.a}+${rec.a}`
        : `${rec.a}+${rec.b}`;
      const item = suite.data.ITEM[rec.result];

      it(`${setId} ${rec.result}: ${label} → ${item
        ? item.short
        : rec.result}`, () => {
        suite
          .sets
          .setActiveSet(setId);
        const forward = suite
          .craft
          .pairItem(rec.a, rec.b);
        assert.ok(forward, `${setId} pairItem(${rec.a}, ${rec.b})`);
        assert.equal(forward.id, rec.result);
        assert.equal(forward.a, rec.a);
        assert.equal(forward.b, rec.b);

        const reverse = suite
          .craft
          .pairItem(rec.b, rec.a);
        assert.ok(reverse, `${setId} pairItem(${rec.b}, ${rec.a})`);
        assert.equal(reverse.id, rec.result, "craft is commutative");

        const lookedUp = suite
          .craft
          .recipeOf(rec.result);
        assert.ok(lookedUp);
        assert.equal(suite
          .craft
          .pairItem(lookedUp.a, lookedUp.b)!.id, rec.result);

        const pool = suite.poolFor(rec.a, rec.b);
        assert.equal(suite.craft.canMake(pool, rec.a, rec.b), true);
        assert.equal(suite.craft.canMake(pool, rec.b, rec.a), true);
        assert.equal(suite.craft.canMake(suite
          .ctx
          .coach
          .state
          .emptyComps() as CompBag, rec.a, rec.b), false);
      });
    }
  }
});
