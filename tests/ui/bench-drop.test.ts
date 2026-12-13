/**
 * Bench drop routing: the Bench is ONE drop zone. Whatever is dropped on it (a palette item or component,
 * a worn piece dragged off a unit) is filed by what it IS: components in the comps bag (left section),
 * everything else on the loot strip (right section). Mis-sectioned saved state heals on load.
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoachApp, type CoachVm } from "../harness";

type Zone = { getAttribute(name: string): string | null };
type DropApp = NonNullable<CoachVm["coachApp"]> & {
  applyEquip: (raw: string, zone: Zone) => void;
};

const BENCH_ZONE: Zone = { getAttribute: (a: string) => (a === "data-drop"
  ? "bench"
  : null) };

function slotZone(unit: string, n: number): Zone {
  return {
    getAttribute: (a: string) => (a === "data-drop"
      ? "slot"
      : a === "data-unit"
      ? unit
      : a === "data-n"
      ? String(n)
      : null)
  };
}

describe("bench drop zone", () => {
  let ctx: CoachVm;
  let app: DropApp;

  function fresh(set: string, strategy: string, over?: Partial<CoachState>): CoachState {
    const st = Object.assign({}, ctx.coach.state.defaultState(), { set: set, strategy: strategy }, over || {});
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: set, strategy: strategy });
    st.stars = Object.assign(ctx.coach.state.emptyStars(), (over && over.stars) || {});
    st.gear = Object.assign(ctx.coach.state.emptyGear(), (over && over.gear) || {});
    st.comps = Object.assign(ctx.coach.state.emptyComps(), (over && over.comps) || {});
    st.loot = (over && over.loot) || [];
    app.st = st;
    return st;
  }

  const lootOf = (): Array<{ kind: string; id: string }> => JSON.parse(JSON.stringify(app
    .st
    .loot));
  const sets = (): Array<{ set: string; strategy: string }> => {
    const out: Array<{ set: string; strategy: string }> = [];
    ctx
      .coach
      .sets
      .allSets()
      .forEach((setDef) => {
      ctx
        .coach
        .sets
        .strategiesForSet(setDef.id)
        .forEach((s) => { out.push({ set: setDef.id, strategy: s.id }); });
    });
    return out;
  };

  before(() => {
    ctx = loadCoachApp();
    assert.ok(ctx.coachApp, "coachApp must load with app.js");
    app = ctx.coachApp as DropApp;
  });

  it("routes every component to the comps bag, whatever the payload kind says (all sets and strategies)", () => {
    let checked = 0;
    sets().forEach((target) => {
      ctx
        .COMPS
        .forEach((c) => {
        ["comp", "item"].forEach((label) => {
          fresh(target.set, target.strategy);
          app.applyEquip(`${label}:${c.id}`, BENCH_ZONE);
          assert.equal(app.st.comps[c.id], 1, `${label}:${c.id} on ${target.set}/${target.strategy} must land in the component bag`);
          assert.deepEqual(lootOf(), [], `${label}:${c.id} must not enter the item section`);
          checked++;
        });
      });
    });
    assert.ok(checked >= 60);
  });

  it("routes every completed item, emblem and artifact to the item section, whatever the payload kind says", () => {
    let checked = 0;
    sets().forEach((target) => {
      fresh(target.set, target.strategy);
      ctx
        .ITEMS
        .forEach((it) => {
        ["comp", "item"].forEach((label) => {
          fresh(target.set, target.strategy);
          app.applyEquip(`${label}:${it.id}`, BENCH_ZONE);
          assert.deepEqual(lootOf(), [{ kind: "item", id: it.id }], `${label}:${it.id} on ${target.set}/${target.strategy} must land in the item section`);
          assert.ok(Object.keys(app
            .st
            .comps).every((k) => !app.st.comps[k]), `${label}:${it.id} must not enter the component bag`);
          checked++;
        });
      });
    });
    assert.ok(checked >= 200);
  });

  it("ignores a drop whose id is neither an item nor a component", () => {
    fresh("set19", "jhin");
    app.applyEquip("comp:not-a-thing", BENCH_ZONE);
    app.applyEquip("item:not-a-thing", BENCH_ZONE);
    assert.deepEqual(lootOf(), []);
    assert.ok(Object.keys(app
      .st
      .comps).every((k) => !app.st.comps[k]));
  });

  it("a worn component dragged off a unit onto the bench goes to the component bag; a worn item to the item section", () => {
    fresh("set19", "jhin", {
      stars: { jhin: 1 },
      gear: { jhin: [{ kind: "comp", id: "bow" }, { kind: "item", id: "ie" }, null] }
    });
    app.applyEquip("slot:jhin:0", BENCH_ZONE);
    assert.equal(app
      .st
      .comps
      .bow, 1);
    assert.deepEqual(lootOf(), []);
    app.applyEquip("slot:jhin:1", BENCH_ZONE);
    assert.deepEqual(lootOf(), [{ kind: "item", id: "ie" }]);
    assert.equal(app
      .st
      .comps
      .bow, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(app
      .st
      .gear
      .jhin)), [null, null, null]);
  });

  it("dropping a bench chip back on the bench changes nothing (no duplicate, no loss, no cross-section move)", () => {
    fresh("set19", "jhin", { comps: { bow: 2 } as never, loot: [{ kind: "item", id: "ie" }] });
    app.applyEquip("bench-comp:bow", BENCH_ZONE);
    app.applyEquip("bench-loot:0", BENCH_ZONE);
    assert.equal(app
      .st
      .comps
      .bow, 2);
    assert.deepEqual(lootOf(), [{ kind: "item", id: "ie" }]);
  });

  it("bench chips still drag onto a unit's slots (component from the bag, item from the strip)", () => {
    fresh("set19", "jhin", { stars: { jhin: 1 }, comps: { bow: 1 } as never, loot: [{ kind: "item", id: "ie" }] });
    app.applyEquip("bench-comp:bow", slotZone("jhin", 0));
    assert.equal(app
      .st
      .comps
      .bow, 0);
    assert.deepEqual(JSON.parse(JSON.stringify(app.st.gear.jhin[0])), { kind: "comp", id: "bow" });
    app.applyEquip("bench-loot:0", slotZone("jhin", 1));
    assert.deepEqual(lootOf(), []);
    assert.deepEqual(JSON.parse(JSON.stringify(app.st.gear.jhin[1])), { kind: "item", id: "ie" });
  });

  it("self-heals saved or imported state with components on the item strip (all sets)", () => {
    sets().forEach((target) => {
      const st = fresh(target.set, target.strategy, {
        comps: { bow: 1 } as never,
        loot: [{ kind: "comp", id: "bow" }, { kind: "item", id: "ie" }, { kind: "comp", id: "cloak" }]
      });
      assert.ok(st);
      assert.equal(app
        .st
        .comps
        .bow, 2, `${target.set}/${target.strategy}: stray bow joins the bag`);
      assert.equal(app
        .st
        .comps
        .cloak, 1);
      assert.deepEqual(lootOf(), [{ kind: "item", id: "ie" }], `${target.set}/${target.strategy}: only finished items stay on the strip`);
    });
  });

  it("normalizeBench leaves a correct bench untouched and never loses a piece", () => {
    const good = { comps: ctx
      .coach
      .state
      .emptyComps(), loot: [{ kind: "item", id: "ie" } as Equip] };
    assert.equal(ctx.coach.state.normalizeBench(good), good);
    const bad = { comps: ctx
      .coach
      .state
      .emptyComps(), loot: [{ kind: "comp", id: "rod" } as Equip, { kind: "item", id: "lw" } as Equip] };
    const healed = ctx
      .coach
      .state
      .normalizeBench(bad);
    assert.equal(healed
      .comps
      .rod, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(healed.loot)), [{ kind: "item", id: "lw" }]);
    assert.equal(bad
      .loot
      .length, 2, "input is not mutated");
  });

  it("renders one bench drop zone holding both sections: components first, then items", () => {
    fresh("set19", "jhin", { comps: { bow: 1 } as never, loot: [{ kind: "item", id: "ie" }] });
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const html = ctx
      .coachView
      .page([], focus, { notes: [], bad: {} }, []);
    assert.equal((html.match(/data-drop="bench"/g) || []).length, 1, "a single drop zone, so a drop on either half is a drop on the bench");
    const zoneAt = html.indexOf('data-drop="bench"');
    const compAt = html.indexOf('data-drag="bench-comp"', zoneAt);
    const sepAt = html.indexOf("bench-sep", zoneAt);
    const lootAt = html.indexOf('data-drag="bench-loot"', zoneAt);
    assert.ok(zoneAt >= 0 && compAt > zoneAt && sepAt > compAt && lootAt > sepAt);
  });
});
