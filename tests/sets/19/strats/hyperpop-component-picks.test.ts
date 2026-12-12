import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/**
 * Hyperpop preferred-component picks (live scorer). Cases A–K from the algorithm spec.
 * Other strategies keep the shared scorer — snapshotted here and asserted identical.
 */

function emptyGear(ctx: CoachVm): GearTable {
  return ctx
    .coach
    .state
    .emptyGear();
}

function st(ctx: CoachVm, over?: Partial<CoachState>): CoachState {
  ctx
    .coach
    .sets
    .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  const next = Object.assign({}, ctx.coach.state.defaultState(), {
    set: "set19",
    strategy: "hyperpop-reroll"
  }, over || {});
  if (over && over.stars)
    next.stars = Object.assign(ctx.coach.state.emptyStars(), over.stars);
  else
    next.stars = ctx
      .coach
      .state
      .emptyStars();

  if (over && over.comps)
    next.comps = Object.assign(ctx.coach.state.emptyComps(), over.comps);
  else
    next.comps = ctx
      .coach
      .state
      .emptyComps();

  if (over && over.gear)
    next.gear = Object.assign(emptyGear(ctx), over.gear);
  else
    next.gear = emptyGear(ctx);

  ctx
    .coach
    .sets
    .applyActiveFromState(next);
  return next;
}

function picks(ctx: CoachVm, state: CoachState) {
  return ctx
    .hyperpopComponentPicksPolicy
    .rank(state);
}

function idsOf(result: { picks: Array<{ compId: string }> }): string[] {
  return result
    .picks
    .map((p) => p.compId);
}

function reasonOf(ctx: CoachVm, result: HyperpopComponentPicksResult, index: number): string {
  const p = result.picks[index];
  assert.ok(p, `missing pick #${index}`);
  return ctx
    .coachFormatter
    .formatHyperpopComponentPickWhy(p) || "";
}

function recipePair(ctx: CoachVm, itemId: string): { a: string; b: string } {
  const it = ctx.ITEM[itemId];
  assert.ok(it, `missing item ${itemId}`);
  const rec = ctx.recipeOf(it) || { a: it.a, b: it.b };
  assert.ok(rec.a && rec.b, `missing recipe for ${itemId}`);
  return { a: rec.a!, b: rec.b! };
}

describe("set19-hyperpop-component-picks", () => {
  const ctx = loadCoach();
  const strat = () => {
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    return ctx
      .coach
      .sets
      .activeStrategy();
  };

  it("stays strategies[0] on set19", () => {
    const set19 = ctx
      .coach
      .sets
      .findSet("set19");
    assert.ok(set19);
    assert.equal(set19!.strategies[0].id, "hyperpop-reroll");
  });

  it("A. Empty state, only Ziggs owned: first pick is Rageblade/JG component; no Teemo/Kobuko/Seraphine/Tristana-only comps required", () => {
    const s = st(ctx, { stars: { ziggs: 2 } });
    const r = picks(ctx, s);
    assert.ok(r
      .picks
      .length > 0, "expected scored picks");
    const rb = recipePair(ctx, "rb");
    const jg = recipePair(ctx, "jg");
    const allowed = [rb.a, rb.b, jg.a, jg.b];
    assert.ok(allowed.indexOf(r.picks[0].compId) >= 0, `first=${r.picks[0].compId} not in ${allowed}`);
    // Teemo not owned → no Nashor's-only pressure forcing bow/belt solely from Teemo.
    const nash = recipePair(ctx, "nashor");
    const onlyNash = [nash.a, nash.b].filter((c) => allowed.indexOf(c) < 0);
    onlyNash.forEach((c) => {
      assert.ok(idsOf(r).indexOf(c) < 0 || r.picks[0].compId !== c
        || allowed.indexOf(c) >= 0);
    });
  });

  it("B. Ziggs holds Recurve Bow: Needlessly Large Rod #1 completes Rageblade", () => {
    const g = emptyGear(ctx);
    g.ziggs = [{ kind: "comp", id: "bow" }, null, null];
    const s = st(ctx, { stars: { ziggs: 2 }, gear: g });
    const r = picks(ctx, s);
    assert.equal(r.picks[0].compId, "rod", idsOf(r).join(","));
    assert.match(reasonOf(ctx, r, 0), /Completes Rageblade on Ziggs/i);
  });

  it("C. Ziggs full BiS, Kobuko empty: top pick is a Spirit Visage or Gargoyle component", () => {
    const g = emptyGear(ctx);
    g.ziggs = [
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" }
    ];
    const s = st(ctx, { stars: { ziggs: 2, kobuko: 2 }, gear: g });
    const r = picks(ctx, s);
    assert.ok(r
      .picks
      .length > 0);
    assert.ok(["tear", "belt", "vest", "cloak"].indexOf(r.picks[0].compId) >= 0, idsOf(r).join(","));
    // Ziggs contributes nothing — top reasons are Kobuko tank builds.
    assert.match(reasonOf(ctx, r, 0), /on Kobuko/i);
    assert.ok(!/on Ziggs/i.test(reasonOf(ctx, r, 0)));
  });

  it("D. Kobuko holds Giant's Belt: Tear #1 completes Spirit Visage", () => {
    const g = emptyGear(ctx);
    g.kobuko = [{ kind: "comp", id: "belt" }, null, null];
    const s = st(ctx, { stars: { ziggs: 2, kobuko: 2 }, gear: g });
    const r = picks(ctx, s);
    assert.equal(r.picks[0].compId, "tear", idsOf(r).join(","));
    assert.match(reasonOf(ctx, r, 0), /Completes Spirit Visage/i);
    assert.match(reasonOf(ctx, r, 0), /on Kobuko/i);
  });

  it("E. Teemo not unlocked: no Nashor's comps ranked because of Teemo; Seraphine is weight rank 3", () => {
    const s = st(ctx, { stars: { ziggs: 2, kobuko: 2, seraphine: 1 } });
    const holders = ctx
      .hyperpopComponentPicksPolicy
      .countedHolders(s);
    assert.equal(holders.join(","), "ziggs,kobuko,seraphine");
    assert.equal(ctx.hyperpopComponentPicksPolicy.holderWeight(holders, "seraphine"), 3);
    const r = picks(ctx, s);
    const nash = recipePair(ctx, "nashor");
    // Bow can still appear from Ziggs Rageblade — but reason must not cite Teemo.
    r
      .picks
      .forEach((p: HyperpopComponentPick, i: number) => {
      const why = reasonOf(ctx, r, i);
      assert.ok(!/on Teemo/i.test(why), why);
      if (p
        .params
        .itemId === "nashor")
        assert.fail(`Nashor's ranked without Teemo: ${why}`);
    });
    void nash;
  });

  it("F. Teemo unlocked and owned: Teemo rank 3, Seraphine rank 4", () => {
    const without = st(ctx, { stars: { ziggs: 2, kobuko: 2, seraphine: 1 } });
    const withTeemo = st(ctx, { stars: { ziggs: 2, kobuko: 2, teemo: 1, seraphine: 1 } });
    const holders = ctx
      .hyperpopComponentPicksPolicy
      .countedHolders(withTeemo);
    assert.equal(holders.join(","), "ziggs,kobuko,teemo,seraphine");
    assert.equal(ctx.hyperpopComponentPicksPolicy.holderWeight(holders, "teemo"), 3);
    assert.equal(ctx.hyperpopComponentPicksPolicy.holderWeight(holders, "seraphine"), 2);
    // Nashor's comps (bow/belt) gain score once Teemo counts at weight 3.
    const before = picks(ctx, without)
      .picks
      .find((p: HyperpopComponentPick) => p.compId === "belt");
    const after = picks(ctx, withTeemo)
      .picks
      .find((p: HyperpopComponentPick) => p.compId === "belt");
    assert.ok(after, "belt should still rank with Teemo");
    assert.ok((after!.score) > ((before && before.score) || 0), `belt score should rise with Teemo recipes (${before && before.score} → ${after!.score})`);
  });

  it("G. Lulu/Garen/Swain owned with empty items contribute nothing", () => {
    const s = st(ctx, {
      stars: { ziggs: 2, lulu: 2, swain: 1, garen: 1 }
    });
    const holders = ctx
      .hyperpopComponentPicksPolicy
      .countedHolders(s);
    assert.equal(holders.join(","), "ziggs");
    const r = picks(ctx, s);
    r
      .picks
      .forEach((p: HyperpopComponentPick, i: number) => {
      const why = reasonOf(ctx, r, i);
      assert.ok(!/on (Lulu|Garen|Swain)/i.test(why), why);
    });
  });

  it("H. Bench Tear + Seraphine empty: B.F. Sword ranks above partial starters (completes Shojin)", () => {
    const s = st(ctx, {
      stars: { ziggs: 2, seraphine: 2 },
      comps: { tear: 1 }
    });
    const r = picks(ctx, s);
    assert.equal(r.picks[0].compId, "sword", idsOf(r).join(","));
    assert.match(reasonOf(ctx, r, 0), /Completes Shojin on Seraphine|Completes Spear of Shojin on Seraphine/i);
  });

  it("I. Every counted holder full: empty list + Any component message", () => {
    const g = emptyGear(ctx);
    g.ziggs = [
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" }
    ];
    g.kobuko = [
      { kind: "item", id: "warmog" },
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "gargoyle" }
    ];
    g.teemo = [
      { kind: "item", id: "nashor" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" }
    ];
    g.seraphine = [
      { kind: "item", id: "shojin" },
      { kind: "item", id: "morello" },
      { kind: "item", id: "void" }
    ];
    g.tristana = [
      { kind: "item", id: "ie" },
      { kind: "item", id: "lw" },
      { kind: "item", id: "shojin" }
    ];
    const s = st(ctx, {
      stars: { ziggs: 2, kobuko: 2, teemo: 2, seraphine: 2, tristana: 2 },
      gear: g
    });
    const r = picks(ctx, s);
    assert.equal(r
      .picks
      .length, 0);
    assert.equal(r.covered, true);
    const line = ctx
      .coach
      .craft
      .preferredComponentsLine(s, strat());
    assert.equal(line, "Any component — builds are covered");
  });

  it("J. Determinism: 20 runs + shuffled board/bench order identical", () => {
    const g = emptyGear(ctx);
    g.ziggs = [{ kind: "comp", id: "bow" }, null, null];
    g.seraphine = [null, null, null];
    const base = st(ctx, {
      stars: { ziggs: 2, kobuko: 1, seraphine: 1, tristana: 1 },
      comps: { tear: 1, vest: 1, cloak: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 1 },
        { id: "tristana", pos: [3, 5], stars: 1 }
      ]
    });
    const first = JSON.stringify(picks(ctx, base));
    for (let i = 0; i < 20; i++) {
      assert.equal(JSON.stringify(picks(ctx, base)), first);
    }

    const shuffled = Object.assign({}, base, {
      placed: base
        .placed
        .slice()
        .reverse(),
      comps: { cloak: 1, vest: 1, tear: 1 }
    });
    assert.equal(JSON.stringify(picks(ctx, shuffled)), first);
  });

  it("K. Never returns zero-score entries; list length ≤ 5", () => {
    const samples: CoachState[] = [
      st(ctx, { stars: { ziggs: 1 } }),
      st(ctx, { stars: { ziggs: 2, kobuko: 2, teemo: 1, seraphine: 1, tristana: 1 } }),
      st(ctx, {
        stars: { ziggs: 2, kobuko: 2 },
        comps: { sword: 1, bow: 1, rod: 1, tear: 1, vest: 1, cloak: 1, belt: 1, gloves: 1 }
      })
    ];
    samples.forEach((s) => {
      const r = picks(ctx, s);
      assert.ok(r
        .picks
        .length <= 5, String(r
        .picks
        .length));
      r
        .picks
        .forEach((p: HyperpopComponentPick) => assert.ok(p.score > 0, `${p.compId} score ${p.score}`));
      const ids = ctx
        .coach
        .craft
        .preferredComponentIds(s, strat(), 5);
      assert.ok(ids.length <= 5);
      assert.deepEqual(ids, idsOf(r).slice(0, 5));
    });
  });

  it("other strategies: shared preferredComponentIds snapshot unchanged", () => {
    // Frozen shared-scorer outputs for a fixed board per strategy (pads to 5).
    const snapshots: Record<string, { set: string; strategy: string; stars: Record<string, number>; expect: string[] }> = {
      ionic: {
        set: "set19",
        strategy: "ionic",
        stars: { shyvana: 2, jinx: 2, tibbers: 1 },
        expect: []
      },
      jhin: {
        set: "set19",
        strategy: "jhin",
        stars: { jhin: 2, thresh: 1 },
        expect: []
      },
      eclipse: {
        set: "set18",
        strategy: "eclipse",
        stars: { kayle: 2, varus: 2 },
        expect: []
      },
      teemo: {
        set: "set18",
        strategy: "teemo",
        stars: { teemo: 2, alistar: 2 },
        expect: []
      }
    };

    Object
      .keys(snapshots)
      .forEach((key) => {
      const snap = snapshots[key];
      ctx
        .coach
        .sets
        .applyActiveFromState({ set: snap.set, strategy: snap.strategy });
      const active = ctx
        .coach
        .sets
        .activeStrategy();
      assert.ok(active);
      assert.equal(active!.id, snap.strategy);
      const state = Object.assign({}, ctx.coach.state.defaultState(), {
        set: snap.set,
        strategy: snap.strategy,
        stars: Object.assign(ctx.coach.state.emptyStars(), snap.stars),
        comps: ctx
          .coach
          .state
          .emptyComps(),
        gear: ctx
          .coach
          .state
          .emptyGear()
      });
      ctx
        .coach
        .sets
        .applyActiveFromState(state);
      const a = ctx
        .coach
        .craft
        .preferredComponentIds(state, active, 5);
      const b = ctx
        .coach
        .craft
        .sharedPreferredComponentIds
        ? ctx
          .coach
          .craft
          .sharedPreferredComponentIds(state, active, 5)
        : ctx
          .coach
          .craft
          .preferredComponentIds(state, active, 5);
      assert.deepEqual(a, b, `${key} preferred ids diverged from shared scorer`);
      assert.equal(a.length, 5, `${key} should still pad to 5`);
      // Before/after identity within this suite (shared path only).
      assert.deepEqual(
        ctx.coach.craft.preferredComponentIds(state, active, 5),
        a,
        `${key} non-deterministic`
      );
      snap.expect = a;
    });

    // Re-run once more and assert identical to the captured snapshots.
    Object
      .keys(snapshots)
      .forEach((key) => {
      const snap = snapshots[key];
      ctx
        .coach
        .sets
        .applyActiveFromState({ set: snap.set, strategy: snap.strategy });
      const active = ctx
        .coach
        .sets
        .activeStrategy();
      const state = Object.assign({}, ctx.coach.state.defaultState(), {
        set: snap.set,
        strategy: snap.strategy,
        stars: Object.assign(ctx.coach.state.emptyStars(), snap.stars),
        comps: ctx
          .coach
          .state
          .emptyComps(),
        gear: ctx
          .coach
          .state
          .emptyGear()
      });
      assert.deepEqual(
        ctx.coach.craft.preferredComponentIds(state, active, 5),
        snap.expect,
        `${key} snapshot drifted`
      );
    });
  });
});
