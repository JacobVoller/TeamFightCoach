import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";

describe("domain-consistency", () => {
  let ctx: CoachVm;

  before(() => {
    ctx = loadCoach();
  });

  function board(): CoachState {
    const state = ctx
      .coach
      .state;
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const g = state.emptyGear();
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.kobuko = [null, null, null];
    return Object.assign({}, state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stage: "2-1",
      level: "3",
      gold: "10",
      hp: "100",
      reforger: "0",
      stars: Object.assign(state.emptyStars(), { ziggs: 1, kobuko: 1 }),
      comps: Object.assign(state.emptyComps(), { vest: 1, cloak: 1 }),
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 1 }
      ]
    });
  }

  /** ACTIONS PLACE and STRATEGY HOLD must never name the same component. */
  function assertHoldPlaceConsistent(texts: string[], label: string): void {
    const holdComps = new Set<string>();
    const placeComps = new Set<string>();
    texts.forEach((t) => {
      const sec = ctx
        .coachView
        .actionSection(t);
      const hold = /^HOLD (.+) on bench/i.exec(t);
      const place = /^PLACE (.+) on /i.exec(t);
      if (sec === "strategy" && hold)
        holdComps.add(hold[1].toLowerCase());

      if (sec === "actions" && place)
        placeComps.add(place[1].toLowerCase());
    });
    holdComps.forEach((c) => {
      assert.ok(!placeComps.has(c), `${label}: ${c} in both HOLD and PLACE — ${texts.join(" | ")}`);
    });
  }

  it("ACTIONS vs STRATEGY never PLACE+HOLD the same component (domain recommend)", () => {
    const st = board();
    const gs = ctx
      .gameStateFactory
      .fromCoachState(st);
    const strat = ctx.resolveStrategy("set19", "hyperpop-reroll");
    const texts = ctx
      .coachFormatter
      .formatRecommendations(strat.recommend(gs))
      .map((a) => a.text);
    assertHoldPlaceConsistent(texts, "sample board");
  });

  it("applying first PLACE/MOVE repeatedly converges within 10 steps", () => {
    let st = board();
    const strat = ctx.resolveStrategy("set19", "hyperpop-reroll");
    const seen = new Set<string>();
    let steps = 0;
    for (; steps < 10; steps++) {
      const rec = strat.recommend(ctx.gameStateFactory.fromCoachState(st));
      const first = rec.actions.filter((a: RecommendedAction) => a.kind === "place" || a.kind === "move")[0];
      if (!first)
        break;

      const key = ctx
        .coachFormatter
        .formatAction(first)
        .text;
      assert.ok(!seen.has(key), `cycled on ${key} at step ${steps}`);
      seen.add(key);

      if (first.kind === "place" && first.place && first
        .place
        .comp) {
        const place = first.place;
        const comps = Object.assign({}, st.comps);
        comps[place.comp!] = Math.max(0, (comps[place.comp!] || 0) - 1);
        const gear = ctx.sanitizeGear(st.gear);
        const row = ((gear[place.unit] || [null, null, null]) as (Equip | null)[]).slice();

        if (place.from) {
          const fromRow = ((gear[place.from] || [null, null, null]) as (Equip | null)[]).slice();
          const fi = fromRow.findIndex((e) => e && e.kind === "comp" && e.id === place.comp);
          if (fi >= 0)
            fromRow[fi] = null;

          gear[place.from] = fromRow as [Equip | null, Equip | null, Equip | null];
        } else {
          const slot = row.indexOf(null);
          if (slot >= 0)
            row[slot] = { kind: "comp", id: place.comp! };

          gear[place.unit] = row as [Equip | null, Equip | null, Equip | null];
        }

        st = Object.assign({}, st, { comps: comps, gear: gear });
      } else if (first.kind === "move" && first.move && first
        .move
        .kind === "item") {
        const mv = first.move;
        const gear = Object.assign({}, st.gear);
        const fromRow = ((gear[mv.from] || [null, null, null]) as (Equip | null)[]).slice();
        const fi = fromRow.findIndex((e) => e && e.id === mv.item);
        const eq = fi >= 0
          ? fromRow[fi]
          : null;
        if (fi >= 0)
          fromRow[fi] = null;

        gear[mv.from] = fromRow as [Equip | null, Equip | null, Equip | null];

        if (mv.to && eq) {
          const toRow = ((gear[mv.to] || [null, null, null]) as (Equip | null)[]).slice();
          const slot = toRow.indexOf(null);
          if (slot >= 0)
            toRow[slot] = eq;

          gear[mv.to] = toRow as [Equip | null, Equip | null, Equip | null];
        }

        st = Object.assign({}, st, { gear: gear });
      } else {
        break;
      }

    }
    assert.ok(steps < 10, "did not converge within 10 PLACE/MOVE steps");
  });
});
