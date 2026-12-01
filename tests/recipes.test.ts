import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "./harness";

/** Data-driven coverage of every ITEMS recipe via ItemCraft.pairItem / canMake. */
class RecipeSuite {
  ctx: CoachVm;
  data: CoachVm["gameData"];
  craft: CoachVm["coach"]["craft"];
  items: ItemDef[];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.data = ctx.gameData;
    this.craft = ctx.coach.craft;
    this.items = this.data.ITEMS as ItemDef[];
  }

  /** Completed items with a two-component recipe (excludes null-recipe emblems). */
  recipes(): ItemDef[] {
    return this.items.filter((it) => it.a != null && it.b != null);
  }

  /** Emblems / specials that exist in the table but cannot be crafted from comps. */
  noRecipe(): ItemDef[] {
    return this.items.filter((it) => it.a == null || it.b == null);
  }

  poolFor(a: string, b: string): CompBag {
    const pool = this.ctx.coach.state.emptyComps() as CompBag;
    if (a === b) pool[a] = 2;
    else {
      pool[a] = 1;
      pool[b] = 1;
    }
    return pool;
  }

  pairKey(a: string, b: string): string {
    return a <= b ? `${a}+${b}` : `${b}+${a}`;
  }
}

const suite = new RecipeSuite(loadCoach());
const recipes = suite.recipes();
const noRecipe = suite.noRecipe();

describe("item recipes", () => {
  it("every ITEMS entry either has both comps or neither", () => {
    for (const it of suite.items) {
      const hasA = it.a != null;
      const hasB = it.b != null;
      assert.equal(
        hasA,
        hasB,
        `${it.id}: recipe sides must both be set or both null (a=${it.a}, b=${it.b})`
      );
    }
  });

  it("inventories every craftable recipe from ITEMS", () => {
    assert.equal(recipes.length, 55, "expected 55 craftable recipes in ITEMS");
    assert.equal(noRecipe.length, 5, "expected 5 null-recipe emblems");
    assert.equal(recipes.length + noRecipe.length, suite.items.length);
  });

  it("each component pair maps to at most one completed item", () => {
    const seen = new Map<string, string>();
    for (const it of recipes) {
      const key = suite.pairKey(it.a as string, it.b as string);
      const prior = seen.get(key);
      assert.equal(prior, undefined, `duplicate recipe ${key}: ${prior} and ${it.id}`);
      seen.set(key, it.id);
    }
  });

  it("null-recipe emblems are not craftable via pairItem", () => {
    for (const it of noRecipe) {
      assert.equal(it.a, null, `${it.id}.a`);
      assert.equal(it.b, null, `${it.id}.b`);
      assert.equal(suite.data.ITEM[it.id].a, null);
      assert.equal(suite.data.ITEM[it.id].b, null);
    }
  });

  for (const item of recipes) {
    const a = item.a as string;
    const b = item.b as string;
    const label = a === b ? `${a}+${a}` : `${a}+${b}`;

    it(`${item.id}: ${label} → ${item.short}`, () => {
      const forward = suite.craft.pairItem(a, b);
      assert.ok(forward, `pairItem(${a}, ${b})`);
      assert.equal(forward.id, item.id);

      const reverse = suite.craft.pairItem(b, a);
      assert.ok(reverse, `pairItem(${b}, ${a})`);
      assert.equal(reverse.id, item.id, "craft is commutative");

      // Reverse lookup from ITEM table (components of completed item).
      const fromTable = suite.data.ITEM[item.id];
      assert.ok(fromTable);
      assert.equal(fromTable.a, a);
      assert.equal(fromTable.b, b);
      assert.equal(suite.craft.pairItem(fromTable.a, fromTable.b)!.id, item.id);

      const pool = suite.poolFor(a, b);
      assert.equal(suite.craft.canMake(pool, a, b), true);
      assert.equal(suite.craft.canMake(pool, b, a), true);
      assert.equal(suite.craft.canMake(suite.ctx.coach.state.emptyComps() as CompBag, a, b), false);
    });
  }
});
