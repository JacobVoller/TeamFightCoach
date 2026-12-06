import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/**
 * Hyperpop assignItems contract tests (ALGORITHM in hyperpop-reroll.ts).
 * Case 14 snapshots non-hyperpop strategies — captured before the assignItems rewrite.
 */

type Strat = {
  assignItems: (input: HyperpopAssignInput) => HyperpopAssignRec[];
  id: string;
};

const OTHER_STRATEGY_SNAPSHOT = [
  {
    label: "ionic-tank",
    builds: ["shyvana:gargoyle"],
    dests: ["rb:null", "jg:null", "warmog:shyvana", "gargoyle:shyvana", "ie:null", "nashor:null"]
  },
  {
    label: "ionic-carry",
    builds: ["jinx:ie", "jinx:lw"],
    dests: ["rb:jinx", "jg:jinx", "warmog:shyvana", "gargoyle:shyvana", "ie:jinx", "nashor:jinx"]
  },
  {
    label: "jhin-basic",
    builds: ["jhin:lw"],
    dests: ["rb:jhin", "jg:jhin", "warmog:thresh", "gargoyle:thresh", "ie:jhin", "nashor:jhin"]
  },
  {
    label: "eclipse-kayle",
    builds: ["kayle:rb"],
    dests: ["rb:kayle", "jg:kayle", "warmog:leona", "gargoyle:leona", "ie:kayle", "nashor:kayle"]
  }
] as const;

describe("set19-hyperpop-items (assignItems)", () => {
  let ctx: CoachVm;
  let strat: Strat;

  before(() => {
    ctx = loadCoach();
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    strat = ctx.set19HyperpopRerollStrategy as unknown as Strat;
    assert.equal(strat.id, "hyperpop-reroll");
  });

  function craftOn(recs: HyperpopAssignRec[], unit: string, item?: string): HyperpopAssignRec[] {
    return recs.filter((r) => r.kind === "craft" && r.unit === unit && (!item || r.item === item));
  }

  function topCraft(recs: HyperpopAssignRec[]): HyperpopAssignRec | undefined {
    return recs.find((r) => r.kind === "craft");
  }

  it("1. Kobuko unlock slam — Rageblade on 2★ Ziggs is top recommendation", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: [] },
        { id: "garen", stars: 1, items: [] }
      ],
      bench: [],
      components: ["bow", "rod"],
      stage: "2-3"
    });
    const top = topCraft(recs);
    assert.ok(top, JSON.stringify(recs));
    assert.equal(top!.item, "rb");
    assert.equal(top!.unit, "ziggs");
    assert.match(String(top!.note || ""), /slam/i);
    assert.equal(craftOn(recs, "garen").length, 0);
  });

  it("2. 1★ Ziggs still gets damage — Deathcap on Ziggs, not Garen", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 1, items: [] },
        { id: "garen", stars: 1, items: [] }
      ],
      bench: [],
      components: ["rod", "rod"],
      stage: "2-2"
    });
    assert.ok(craftOn(recs, "ziggs", "dcap").length >= 1, JSON.stringify(recs));
    assert.equal(craftOn(recs, "garen").length, 0);
  });

  it("3. Tank item goes to Kobuko — Warmog's on Kobuko, not Ziggs", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb"] },
        { id: "kobuko", stars: 2, items: [] }
      ],
      bench: [],
      components: ["belt", "belt"],
      stage: "3-2"
    });
    assert.ok(craftOn(recs, "kobuko", "warmog").length >= 1, JSON.stringify(recs));
    assert.equal(craftOn(recs, "ziggs", "warmog").length, 0);
  });

  it("4. Kobuko duplicates allowed — second Gargoyle on Kobuko", () => {
    const recs = strat.assignItems({
      board: [
        { id: "kobuko", stars: 2, items: ["warmog", "gargoyle"] },
        { id: "ziggs", stars: 2, items: ["rb", "jg", "flail"] }
      ],
      bench: [],
      components: ["vest", "cloak"],
      stage: "3-5"
    });
    assert.ok(craftOn(recs, "kobuko", "gargoyle").length >= 1, JSON.stringify(recs));
  });

  it("5. Carries get no duplicates — Striker's Flail on Ziggs, never second JG", () => {
    const recs = strat.assignItems({
      board: [{ id: "ziggs", stars: 2, items: ["rb", "jg"] }],
      bench: [],
      components: ["gloves", "rod", "belt"],
      stage: "3-2"
    });
    assert.ok(craftOn(recs, "ziggs", "flail").length >= 1, JSON.stringify(recs));
    assert.equal(craftOn(recs, "ziggs", "jg").length, 0);
  });

  it("6. Fill before spreading — damage item to Ziggs, not Seraphine", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb"] },
        { id: "seraphine", stars: 1, items: [] }
      ],
      bench: [],
      components: ["gloves", "rod"],
      stage: "3-2"
    });
    assert.ok(craftOn(recs, "ziggs", "jg").length >= 1, JSON.stringify(recs));
    assert.equal(craftOn(recs, "seraphine").length, 0);
  });

  it("7. A full Ziggs overflows — Shojin on Seraphine", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb", "jg", "flail"] },
        { id: "seraphine", stars: 1, items: [] }
      ],
      bench: [],
      components: ["tear", "sword"],
      stage: "3-5"
    });
    assert.ok(craftOn(recs, "seraphine", "shojin").length >= 1, JSON.stringify(recs));
  });

  it("8. Teemo takes over — MOVE JG+Flail; Nashor crafts on Teemo", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb", "jg", "flail"] },
        { id: "teemo", stars: 1, items: [] },
        { id: "kobuko", stars: 2, items: ["warmog", "gargoyle", "gargoyle"] }
      ],
      bench: [],
      components: ["bow", "belt"],
      stage: "5-1"
    });
    const moves = recs.filter((r) => r.kind === "move");
    assert.ok(moves.some((m) => m.item === "jg" && m.from === "ziggs" && m.to === "teemo"), JSON.stringify(moves));
    assert.ok(moves.some((m) => m.item === "flail" && m.from === "ziggs" && m.to === "teemo"), JSON.stringify(moves));
    assert.ok(craftOn(recs, "teemo", "nashor").length >= 1, JSON.stringify(recs));
  });

  it("9. Locked units are never named", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: [] },
        { id: "kobuko", stars: 2, items: [] }
      ],
      bench: [],
      components: ["bow", "rod", "belt", "belt", "vest", "cloak", "tear", "sword", "gloves"],
      stage: "3-5"
    });
    const blob = JSON.stringify(recs);
    assert.doesNotMatch(blob, /"teemo"|"seraphine"|"tristana"|"lulu"/);
    assert.doesNotMatch(blob, /Teemo|Seraphine|Tristana|Lulu/);
  });

  it("10. Bench is ignored — field Ziggs; no crafts on benched Ziggs; Garen/Swain temporary only", () => {
    const recs = strat.assignItems({
      board: [
        { id: "garen", stars: 1, items: [] },
        { id: "swain", stars: 1, items: [] }
      ],
      bench: [{ id: "ziggs", stars: 2, items: [] }],
      components: ["belt", "belt"],
      stage: "2-5"
    });
    assert.ok(recs.some((r) => r.kind === "field" && r.unit === "ziggs"), JSON.stringify(recs));
    assert.equal(craftOn(recs, "ziggs").length, 0);
    const temps = recs.filter((r) => r.kind === "craft" && r.temporary);
    temps.forEach((r) => {
      assert.ok(r.unit === "garen" || r.unit === "swain", JSON.stringify(r));
      assert.match(String(r.note || ""), /temporary holder/i);
    });
  });

  it("11. Low-priority units wait — nothing to Lulu/Garen/Swain", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb"] },
        { id: "kobuko", stars: 2, items: ["warmog"] },
        { id: "lulu", stars: 2, items: [] },
        { id: "garen", stars: 1, items: [] },
        { id: "swain", stars: 1, items: [] }
      ],
      bench: [],
      components: ["bow", "rod", "vest", "cloak", "belt", "gloves"],
      stage: "4-1"
    });
    assert.equal(craftOn(recs, "lulu").length, 0, JSON.stringify(recs));
    assert.equal(craftOn(recs, "garen").length, 0, JSON.stringify(recs));
    assert.equal(craftOn(recs, "swain").length, 0, JSON.stringify(recs));
  });

  it("12. Leftovers are allowed — item goes to Lulu when primaries are full", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb", "jg", "flail"] },
        { id: "kobuko", stars: 2, items: ["warmog", "gargoyle", "gargoyle"] },
        { id: "teemo", stars: 1, items: ["nashor", "jg", "flail"] },
        { id: "seraphine", stars: 2, items: ["shojin", "morello", "void"] },
        { id: "lulu", stars: 2, items: [] }
      ],
      bench: [],
      components: ["bow", "rod"],
      stage: "5-2"
    });
    assert.ok(craftOn(recs, "lulu").length >= 1, JSON.stringify(recs));
  });

  it("13. Sell conflict — no item recommendation on Garen", () => {
    const recs = strat.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb", "jg", "flail"] },
        { id: "garen", stars: 1, items: [] }
      ],
      bench: [],
      components: ["belt", "belt", "vest", "vest"],
      stage: "3-5",
      sell: ["garen"]
    });
    assert.equal(craftOn(recs, "garen").length, 0, JSON.stringify(recs));
  });

  it("14. Other strategies are untouched (pre-change snapshot)", () => {
    const sets = ctx
      .coach
      .sets;
    const state = ctx
      .coach
      .state;
    function snap(setId: string, stratId: string, over: Partial<CoachState> & {
      stars: StarMap;
      comps: CompBag;
      placed: PlacedUnit[];
    }): { builds: string[]; dests: string[] } {
      sets.applyActiveFromState({ set: setId, strategy: stratId });
      const st = Object.assign({}, state.defaultState(), { set: setId, strategy: stratId }, over);
      st.stars = Object.assign(state.emptyStars(), over.stars);
      st.comps = Object.assign(state.emptyComps(), over.comps);
      st.gear = state.emptyGear();
      st.placed = over.placed;
      sets.applyActiveFromState(st);
      const built = sets.suggestBuilds(st, true);
      const dests = ["rb", "jg", "warmog", "gargoyle", "ie", "nashor"].map((id) => {
        const it = ctx.ITEM[id];
        return `${id}:${sets.itemDest(it, null, st, true, {}) || "null"}`;
      });
      return { builds: built
        .builds
        .map((b) => `${b.unit}:${b
        .item
        .id}`), dests };
    }

    const ionicTank = snap("set19", "ionic", {
      level: "7",
      stars: { shyvana: 1, annie: 2, elise: 1 },
      comps: { vest: 1, cloak: 1, belt: 1 },
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 1 },
        { id: "annie", pos: [1, 4], stars: 2 },
        { id: "elise", pos: [0, 2], stars: 1 }
      ]
    });
    const j = (x: unknown): unknown => JSON.parse(JSON.stringify(x));
    assert.deepEqual(j(ionicTank.builds), j(OTHER_STRATEGY_SNAPSHOT[0].builds));
    assert.deepEqual(j(ionicTank.dests), j(OTHER_STRATEGY_SNAPSHOT[0].dests));

    const ionicCarry = snap("set19", "ionic", {
      level: "7",
      stars: { shyvana: 2, jinx: 1 },
      comps: { sword: 1, bow: 1, gloves: 2 },
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 2 },
        { id: "jinx", pos: [3, 6], stars: 1 }
      ]
    });
    assert.deepEqual(j(ionicCarry.builds), j(OTHER_STRATEGY_SNAPSHOT[1].builds));
    assert.deepEqual(j(ionicCarry.dests), j(OTHER_STRATEGY_SNAPSHOT[1].dests));

    const jhin = snap("set19", "jhin", {
      level: "8",
      stars: { jhin: 2, thresh: 2 },
      comps: { bow: 1, gloves: 1, sword: 1 },
      placed: [
        { id: "jhin", pos: [3, 6], stars: 2 },
        { id: "thresh", pos: [0, 3], stars: 2 }
      ]
    });
    assert.deepEqual(j(jhin.builds), j(OTHER_STRATEGY_SNAPSHOT[2].builds));
    assert.deepEqual(j(jhin.dests), j(OTHER_STRATEGY_SNAPSHOT[2].dests));

    const eclipse = snap("set18", "eclipse", {
      level: "6",
      stage: "3-5",
      stars: { kayle: 2, leona: 2 },
      comps: { bow: 1, rod: 1 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "leona", pos: [0, 3], stars: 2 }
      ]
    });
    assert.deepEqual(j(eclipse.builds), j(OTHER_STRATEGY_SNAPSHOT[3].builds));
    assert.deepEqual(j(eclipse.dests), j(OTHER_STRATEGY_SNAPSHOT[3].dests));

    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  });
});
