import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "./harness";

class BoardStateSuite {
  ctx: CoachVm;
  board: CoachVm["coach"]["board"];
  state: CoachVm["coach"]["state"];
  gear: CoachVm["coach"]["gear"];
  sets: CoachVm["coach"]["sets"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.board = ctx
      .coach
      .board;
    this.state = ctx
      .coach
      .state;
    this.gear = ctx
      .coach
      .gear;
    this.sets = ctx
      .coach
      .sets;
  }

  st(over?: Partial<CoachState>): CoachState {
    this
      .state
      .defaultState();
    this
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const next = Object.assign({}, this.state.defaultState(), { set: "set18", strategy: "eclipse" }, over);
    this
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

    return next;
  }

  pos(placed: PlacedUnit[], id: string): PosCoord | null {
    const p = placed.find((x) => x.id === id);
    return p && p.pos
      ? [p.pos[0], p.pos[1]]
      : null;
  }
}

const suite = new BoardStateSuite(loadCoach());

describe("board + state helpers", () => {
  it("hexNeighbors / firstEmpty / removeUnit / cols helpers", () => {
    const even = suite
      .board
      .hexNeighbors(0, 3);
    assert.ok(even.some((p) => p[0] === 0 && p[1] === 2));
    const odd = suite
      .board
      .hexNeighbors(1, 3);
    assert.ok(odd.some((p) => p[0] === 1 && p[1] === 4));

    const placed = [
      { id: "kayle", pos: [3, 6] as PosCoord, stars: 2 },
      { id: "leona", pos: [0, 3] as PosCoord, stars: 1 }
    ];
    assert.deepEqual(JSON.parse(JSON.stringify(suite.board.firstEmpty(placed, [3, 6]))), [3, 0]);
    assert.deepEqual(JSON.parse(JSON.stringify(suite.board.firstEmpty(placed, null))), [0, 0]);
    assert.equal(suite
      .board
      .removeUnit(placed, "kayle")
      .length, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(suite.board.colsCentered(3))), [2, 3, 4]);
    assert.deepEqual(JSON.parse(JSON.stringify(suite.board.anchorMid(["a", "b", "c"], "b"))), ["a", "b", "c"]);
    assert.deepEqual(JSON.parse(JSON.stringify(suite.board.anchorMid(["a", "b", "c"], "x"))), ["a", "b", "c"]);
    const byId: Record<string, PlacedUnit> = {
      a: { id: "a", pos: [0, 0], stars: 1 },
      b: { id: "b", pos: [0, 1], stars: 3 },
      c: { id: "c", pos: [0, 2], stars: 2 }
    };
    // Board priority first; stars only tiebreak within the same priority band.
    assert.deepEqual(JSON.parse(JSON.stringify(suite.board.sortByStars(["a", "b", "c"], byId, ["c", "a"]))), ["c", "a", "b"]);
    assert.deepEqual(JSON.parse(JSON.stringify(suite.board.sortByStars(["a", "b"], byId, ["a", "b"]))), ["a", "b"]);
    assert.ok(suite
      .board
      .colsCenterFirst(3)
      .indexOf(3) === 0);
  });

  it("moveOrSwap no-ops same hex / missing unit and swaps occupants", () => {
    const placed = [
      { id: "kayle", pos: [3, 6] as PosCoord, stars: 2 },
      { id: "varus", pos: [3, 5] as PosCoord, stars: 1 }
    ];
    assert.equal(suite.board.moveOrSwap(placed, [3, 6], [3, 6]), placed);
    assert.equal(suite.board.moveOrSwap(placed, [1, 1], [0, 0]), placed);
    const swapped = suite
      .board
      .moveOrSwap(placed, [3, 6], [3, 5]);
    assert.deepEqual(suite.pos(swapped, "kayle"), [3, 5]);
    assert.deepEqual(suite.pos(swapped, "varus"), [3, 6]);
  });

  it("ownedPlacedPool / autoPlace / migratePlaced / tacticianCount / boardCap", () => {
    const s = suite.st({
      level: "6",
      stars: { kayle: 2, leona: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "item", id: "tcrown" }, null, null]
      }),
      loot: [{ kind: "item", id: "tcape" }],
      placed: [{ id: "kayle", pos: [3, 6], stars: 2 }]
    });
    const pool = suite
      .board
      .ownedPlacedPool(s, s.placed);
    assert.ok(pool.some((p) => p.id === "kayle"));
    assert.ok(pool.some((p) => p.id === "leona"));
    const auto = suite
      .board
      .autoPlace([], "kayle", 2, s);
    assert.ok(auto.some((p) => p.id === "kayle"));
    const migrated = suite
      .board
      .migratePlaced({ kayle: 2, leona: 1 } as StarMap, true, s);
    assert.ok(migrated.length >= 1);
    assert.equal(suite.board.tacticianCount(s), 2);
    assert.equal(suite.board.boardCap(s), 8); // level 6 + 2 tactician
    assert.equal(suite.board.boardCap(7), 7);
    const flooded = suite.st({
      level: "10",
      loot: Array.from({ length: 40 }, () => ({ kind: "item" as const, id: "tcrown" }))
    });
    assert.equal(suite.board.boardCap(flooded), 28); // hex grid cap
  });

  it("sanitizeExtras clamps 0–5 and drops unknown / inactive ids", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    assert.equal(suite
      .state
      .sanitizeExtras(null)
      .kayle, 0);
    const cleaned = suite
      .state
      .sanitizeExtras({
      kayle: 5.9,
      leona: -2,
      varus: "3",
      nobody: 4,
      shen: 99
    });
    assert.equal(cleaned.kayle, 5);
    assert.equal(cleaned.leona, 0);
    assert.equal(cleaned.varus, 3);
    assert.equal(cleaned.shen, 5);
    assert.equal(cleaned.nobody, undefined);

    // Set switch isolates extras like stars (Set 18 ids dropped on Set 19).
    const prior = Object.assign(suite.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      extras: Object.assign(suite.state.emptyExtras(), { kayle: 4, leona: 2 })
    });
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const isolated = suite
      .state
      .isolateRoster(Object.assign({}, prior, { set: "set19", strategy: "hyperpop-reroll" }));
    assert.equal(Object.prototype.hasOwnProperty.call(isolated.extras, "kayle"), false);
    assert.equal(isolated
      .extras
      .ziggs, 0);
    suite
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  it("sanitizeLoot / sanitizeGear / sanitizePlaced / starsFromPlaced / syncBoard", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    assert.equal(suite
      .state
      .sanitizeLoot(null)
      .length, 0);
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.state.sanitizeLoot([{ kind: "item", id: "rb" }, { kind: "nope" }]))),
      [{ kind: "item", id: "rb" }]
    );

    const fromGear = suite
      .state
      .sanitizeGear({
      kayle: [{ kind: "item", id: "rb" }, null, "bad"]
    });
    assert.deepEqual(JSON.parse(JSON.stringify(fromGear.kayle[0])), { kind: "item", id: "rb" });

    const fromPlaced = suite
      .state
      .sanitizeGear(null, [
      { id: "kayle", items: [{ kind: "comp", id: "bow" }] }
    ]);
    assert.deepEqual(JSON.parse(JSON.stringify(fromPlaced.kayle[0])), { kind: "comp", id: "bow" });

    assert.equal(suite
      .state
      .sanitizePlaced(null)
      .length, 0);
    const placed = suite
      .state
      .sanitizePlaced([
      { id: "kayle", pos: [3, 6], stars: 2 },
      { id: "kayle", pos: [0, 0], stars: 3 },
      { id: "nobody", pos: [0, 1], stars: 1 },
      { id: "leona", pos: [9, 9], stars: 1 },
      { id: "varus", pos: [3, 6], stars: 1 },
      { id: "shen", pos: "bad", stars: 1 }
    ]);
    assert.equal(placed.length, 1);
    assert.equal(placed[0].id, "kayle");

    const stars = suite
      .state
      .starsFromPlaced([{ id: "kayle", pos: [3, 6], stars: 3 }]);
    assert.equal(stars.kayle, 3);

    const synced = suite
      .state
      .syncBoard(suite.st({ stars: { leona: 2 } }), [
      { id: "kayle", pos: [3, 6], stars: 2 }
    ]);
    assert.equal(synced
      .stars
      .kayle, 2);
    assert.equal(synced
      .stars
      .leona, 2);
  });

  it("xpCap / clampXp / stageGe / ownedIds / missing3 / unitBg / traitTint", () => {
    assert.ok(suite
      .state
      .xpCap(3) > 0);
    assert.equal(suite.state.xpCap(99), 0);
    assert.equal(suite.state.clampXp("3", "999"), suite
      .state
      .xpCap(3) - 1);
    assert.equal(suite.state.clampXp("10", "5"), 0);
    assert.equal(suite.state.stageGe("4-1", "3-7"), true);
    assert.equal(suite.state.stageGe("3-2", "3-5"), false);
    assert.equal(suite.state.num("x", 7), 7);
    assert.equal(suite.state.goldToBuyXp(0), 0);
    assert.equal(suite.state.goldToBuyXp(5), 8);
    assert.equal(suite.state.nextInterest(50), null);
    assert.equal(suite.state.nextInterest(12), 20);
    assert.equal(suite.state.missing3({ kayle: 3, leona: 2 } as StarMap, ["kayle", "leona"]), "leona");
    assert.equal(suite.state.missing3({ kayle: 3, leona: 3 } as StarMap, ["kayle", "leona"]), null);

    const kayle = suite
      .ctx
      .UNIT
      .kayle;
    assert.match(suite.state.unitBg(kayle), /^rgba\(/);
    // Fallback units still use trait tint (Set 19 monogram chips); gray only when no trait color.
    const fallback = Object.assign({}, kayle, { fallback: true });
    assert.equal(suite.state.unitBg(fallback), suite.state.unitBg(kayle));
    const noTrait = Object.assign({}, kayle, { fallback: true, traits: [] });
    assert.equal(suite.state.unitBg(noTrait), "rgba(140,144,150,0.28)");
    assert.equal(suite.state.traitTint("not-hex"), "rgba(140,144,150,0.28)");
    assert.match(suite.state.traitTint("#ff8800"), /rgba\(255,136,0,0\.28\)/);
  });

  it("cheapLevels xpCap / xpToReach use max(2, normal-2)", () => {
    // Set 19 table: 1:2, 2:2, 3:6, 4:10, 5:20, 6:36, 7:60, 8:68, 9:68
    assert.equal(suite.state.xpCap(1), 2);
    assert.equal(suite.state.xpCap(1, true), 2); // floored at 2
    assert.equal(suite.state.xpCap(2, true), 2);
    assert.equal(suite.state.xpCap(3), 6);
    assert.equal(suite.state.xpCap(3, true), 4);
    assert.equal(suite.state.xpCap(4, true), 8);
    assert.equal(suite.state.xpCap(5, true), 18);
    assert.equal(suite.state.xpCap(6, true), 34);
    assert.equal(suite.state.xpCap(7), 60);
    assert.equal(suite.state.xpCap(7, true), 58);
    assert.equal(suite.state.xpCap(8, true), 66);
    assert.equal(suite.state.xpCap(9, true), 66);
    assert.equal(suite.state.xpCap(99, true), 0);

    assert.equal(suite.state.clampXp("3", "999", true), 3); // cap 4 → max xp 3
    assert.equal(suite.state.xpToReach(3, 0, 4), 6);
    assert.equal(suite.state.xpToReach(3, 0, 4, true), 4);
    assert.equal(suite.state.xpToReach(5, 0, 6), 20);
    assert.equal(suite.state.xpToReach(5, 0, 6, true), 18);
    assert.equal(suite
      .state
      .defaultState()
      .cheapLevels, false);
  });

  it("gear holdsTg / freeSlots / isEquip / heldOf edge cases", () => {
    const s = suite.st({
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "item", id: "tg" }, null, null]
      })
    });
    assert.equal(suite.gear.holdsTg(s, "kayle"), true);
    assert.equal(suite.gear.freeSlots(s, "kayle"), 0);
    assert.equal(suite.gear.isEquip(null), false);
    assert.equal(suite.gear.isEquip({ kind: "item", id: "nope" }), false);
    assert.equal(suite
      .gear
      .heldOf({})
      .length, 0);
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.gear.heldOf({ items: [{ kind: "comp", id: "bow" }] }))),
      [{ kind: "comp", id: "bow" }]
    );
  });

  it("global board/state facades are callable", () => {
    assert.equal(suite.ctx.boardCap(5), 5);
    assert.equal(suite.ctx.areAdj([0, 3], [0, 4]), true);
    assert.ok(Array.isArray(suite.ctx.hexNeighbors(0, 0)));
    assert.equal(suite.ctx.stageGe("2-1", "2-1"), true);
    assert.equal(suite.ctx.num("4", 0), 4);
    assert.ok(typeof suite
      .ctx
      .unitBg(suite
      .ctx
      .UNIT
      .kayle) === "string");
    assert.equal(suite.ctx.missing3({ kayle: 1 } as StarMap, ["kayle"]), "kayle");
    assert.ok(Array.isArray(suite.ctx.ownedIds({ kayle: 1 } as StarMap)));
    assert.equal(suite
      .ctx
      .xpCap(4) > 0, true);
    assert.equal(suite.ctx.clampXp("4", "0"), 0);
    assert.ok(Array.isArray(suite.ctx.sanitizePlaced([])));
    assert.ok(suite.ctx.sanitizeGear({}));
    assert.ok(suite.ctx.starsFromPlaced([]));
    const st = suite.st();
    assert.ok(suite.ctx.syncBoard(st, []));
    assert.ok("eclOf" in suite.ctx);
    suite
      .ctx
      .eclOf(st);
    assert.equal(suite.ctx.tacticianCount(st), 0);
    assert.ok(Array.isArray(suite.ctx.colsCentered(2)));
    assert.ok(Array.isArray(suite.ctx.colsCenterFirst(2)));
    assert.ok(Array.isArray(suite.ctx.anchorMid(["a"], "a")));
    assert.ok(Array.isArray(suite.ctx.firstEmpty([], [0, 0])));
    assert.ok(Array.isArray(suite.ctx.removeUnit([], "x")));
    assert.ok(Array.isArray(suite.ctx.migratePlaced({}, null, st)));
    assert.ok(Array.isArray(suite.ctx.autoPlace([], "kayle", 1, st)));
    assert.ok(Array.isArray(suite.ctx.fillEmptyFromSuggest([], st)));
    assert.ok(Array.isArray(suite.ctx.ownedPlacedPool(st, [])));
    assert.equal(suite.ctx.holdsTg(st, "kayle"), false);
    assert.equal(suite.ctx.freeSlots(st, "kayle"), 3);
    assert.equal(suite.ctx.isEquip({ kind: "item", id: "rb" }), true);
    assert.ok(Array.isArray(suite.ctx.heldOf({ items: [] })));
    assert.equal(typeof suite
      .ctx
      .emptyStars(), "object");
    assert.ok(suite.ctx.emptyComps());
    assert.ok(suite.ctx.emptyGear());
    assert.ok(suite.ctx.defaultState());
    assert.equal(suite
      .ctx
      .sanitizeLoot([])
      .length, 0);
  });
});
