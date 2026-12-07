import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../../../harness";

type ItemsPolicy = {
  assignItems: (input: HyperpopAssignInput) => HyperpopAssignRec[];
  holderScore: (uid: string, it: ItemDef, st: CoachState, fromId?: string | null) => number;
};

describe("hyperpop-items-policy (direct)", () => {
  let items: ItemsPolicy;
  let boardPrio: string[];

  before(() => {
    const ctx = loadCoach() as CoachVm & {
      hyperpopItemsPolicy: ItemsPolicy;
      hyperpopRerollConstants: { BOARD_PRIO: string[] };
    };
    items = ctx.hyperpopItemsPolicy;
    boardPrio = ctx
      .hyperpopRerollConstants
      .BOARD_PRIO;
    assert.ok(items && boardPrio);
  });

  function craftOn(recs: HyperpopAssignRec[], unit: string, item?: string): HyperpopAssignRec[] {
    return recs.filter((r) => r.kind === "craft" && r.unit === unit && (!item || r.item === item));
  }

  it("assignItems: Kobuko unlock slam Rageblade on 2★ Ziggs", () => {
    const recs = items.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: [] },
        { id: "garen", stars: 1, items: [] }
      ],
      bench: [],
      components: ["bow", "rod"],
      stage: "2-3"
    });
    const top = recs.find((r) => r.kind === "craft");
    assert.equal(top?.item, "rb");
    assert.equal(top?.unit, "ziggs");
    assert.equal(craftOn(recs, "garen").length, 0);
  });

  it("assignItems: tank Warmog on Kobuko not Ziggs", () => {
    const recs = items.assignItems({
      board: [
        { id: "ziggs", stars: 2, items: ["rb"] },
        { id: "kobuko", stars: 2, items: [] }
      ],
      bench: [],
      components: ["belt", "belt"],
      stage: "3-2"
    });
    assert.ok(craftOn(recs, "kobuko", "warmog").length >= 1);
    assert.equal(craftOn(recs, "ziggs", "warmog").length, 0);
  });

  it("assignItems: no Ziggs→Teemo MOVE; Nashor crafts on Teemo", () => {
    const recs = items.assignItems({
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
    assert.ok(!moves.some((m) => m.from === "ziggs" && m.to === "teemo"), JSON.stringify(moves));
    assert.ok(craftOn(recs, "teemo", "nashor").length >= 1);
  });

  it("constants BOARD_PRIO matches strategy surface", () => {
    const ctx = loadCoach() as CoachVm;
    const want = ["ziggs", "seraphine", "kobuko", "lulu", "tristana", "teemo", "swain", "garen"];
    assert.deepEqual(JSON.parse(JSON.stringify(boardPrio)), want);
    assert.deepEqual(JSON.parse(JSON.stringify(ctx
      .set19HyperpopRerollStrategy
      .BOARD_PRIO)), want);
  });
});