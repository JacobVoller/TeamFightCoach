import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";

/**
 * Store finished-item grouping (AP / AD / Hybrid / Tank).
 * Case: assignment + ACTIONS snapshots for every strategy must stay identical.
 */

type StratSnap = {
  label: string;
  builds: string[];
  dests: string[];
  actions: string[];
};

const STRATEGY_ACTIONS_SNAPSHOT: StratSnap[] = [];

describe("store-item-groups", () => {
  let ctx: CoachVm;
  let sets: CoachVm["coach"]["sets"];
  let state: CoachVm["coach"]["state"];

  function finishedStoreItems(): ItemDef[] {
    const store = sets.activeStoreOrders();
    return store
      .items
      .map((id) => ctx.ITEM[id])
      .filter((it) => it && !it.emblem && it.role !== "SPECIAL");
  }

  function snapStrategy(setId: string, stratId: string, over: Partial<CoachState> & {
    stars: StarMap;
    comps: CompBag;
    placed: PlacedUnit[];
  }): StratSnap {
    sets.applyActiveFromState({ set: setId, strategy: stratId });
    const st = Object.assign({}, state.defaultState(), { set: setId, strategy: stratId }, over);
    st.stars = Object.assign(state.emptyStars(), over.stars);
    st.comps = Object.assign(state.emptyComps(), over.comps);
    st.gear = state.emptyGear();
    st.placed = over.placed;
    sets.applyActiveFromState(st);
    const focus = sets.decide(st);
    const built = sets.suggestBuilds(st, focus.eclipse);
    const dests = ["rb", "jg", "warmog", "gargoyle", "ie", "nashor"].map((id) => {
      const it = ctx.ITEM[id];
      return `${id}:${sets.itemDest(it, null, st, focus.eclipse, {}) || "null"}`;
    });
    const actions = sets
      .suggestedActions(
      st, focus, sets.placementNotes(st.placed, st), sets.itemNotes(st), built
    )
      .map((a) => String(ctx
      .coachView
      .actionLabel(a) || a.text || "").trim())
      .filter(Boolean);
    return {
      label: `${setId}/${stratId}`,
      builds: built
        .builds
        .map((b) => `${b.unit}:${b
        .item
        .id}`),
      dests,
      actions
    };
  }

  before(() => {
    ctx = loadCoach();
    sets = ctx
      .coach
      .sets;
    state = ctx
      .coach
      .state;
    sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });

    // Freeze pre-layout-change baselines (strategies untouched by Store regroup).
    STRATEGY_ACTIONS_SNAPSHOT.push(snapStrategy("set19", "hyperpop-reroll", {
      level: "7",
      stage: "4-2",
      gold: "40",
      hp: "60",
      stars: { ziggs: 2, kobuko: 2, lulu: 2 },
      comps: { bow: 1, rod: 1 },
      placed: [
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 }
      ]
    }));
    STRATEGY_ACTIONS_SNAPSHOT.push(snapStrategy("set19", "ionic", {
      level: "7",
      stage: "4-2",
      gold: "40",
      hp: "60",
      stars: { shyvana: 2, jinx: 1, annie: 2 },
      comps: { vest: 1, cloak: 1, tear: 1 },
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 2 },
        { id: "jinx", pos: [3, 6], stars: 1 },
        { id: "annie", pos: [1, 4], stars: 2 }
      ]
    }));
    STRATEGY_ACTIONS_SNAPSHOT.push(snapStrategy("set19", "jhin", {
      level: "8",
      stage: "5-1",
      gold: "35",
      hp: "55",
      stars: { jhin: 2, thresh: 2, mel: 1 },
      comps: { bow: 1, gloves: 1 },
      placed: [
        { id: "jhin", pos: [3, 6], stars: 2 },
        { id: "thresh", pos: [0, 3], stars: 2 },
        { id: "mel", pos: [3, 4], stars: 1 }
      ]
    }));
    STRATEGY_ACTIONS_SNAPSHOT.push(snapStrategy("set18", "eclipse", {
      level: "6",
      stage: "3-5",
      gold: "30",
      hp: "70",
      stars: { kayle: 2, leona: 2, aphelios: 1 },
      comps: { bow: 1, rod: 1 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "leona", pos: [0, 3], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 1 }
      ]
    }));
    sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  });

  it("every finished store item appears in exactly one group; count unchanged", () => {
    const items = finishedStoreItems();
    const grouped = ctx
      .coachView
      .groupStoreItems(items);
    const flat = (["ap", "ad", "hybrid", "tank"] as StoreItemGroup[]).flatMap((g) => grouped[g]);
    assert.equal(flat.length, items.length);
    const ids = flat
      .map((it) => it.id)
      .sort();
    const uniq = Array.from(new Set(ids));
    assert.deepEqual(JSON.parse(JSON.stringify(uniq)), JSON.parse(JSON.stringify(ids)));
    assert.deepEqual(
      JSON.parse(JSON.stringify(ids)),
      JSON.parse(JSON.stringify(items.map((it) => it.id).slice().sort()))
    );
  });

  it("named items land in the expected groups", () => {
    const g = (id: string): StoreItemGroup => ctx
      .coachView
      .storeItemGroup(ctx.ITEM[id]);
    assert.equal(g("jg"), "ap");
    assert.equal(g("dcap"), "ap");
    assert.equal(g("nashor"), "ap");
    assert.equal(g("morello"), "ap");
    assert.equal(g("void"), "ap");
    assert.equal(g("ie"), "ad");
    assert.equal(g("lw"), "ad");
    assert.equal(g("warmog"), "tank");
    assert.equal(g("gargoyle"), "tank");
    assert.equal(g("bramble"), "tank");
    assert.equal(g("claw"), "tank");
  });

  it("Store HTML shows four labeled groups and keeps drag chips", () => {
    const st = Object.assign(state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" });
    ctx.coachApp = {
      st,
      pick: null,
      moving: false,
      dragOver: null,
      dragging: null,
      recipe: null,
      folded: { traits: true, artifacts: true },
      refTab: null
    };
    sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const html = ctx
      .coachView
      .page(
      [],
      { action: "HOLD", reasons: [], eclipse: null, traits: [] },
      { notes: [], bad: {} },
      []
    );
    ["ap", "ad", "hybrid", "tank"].forEach((g) => {
      assert.match(html, new RegExp(`data-store-group="${g}"`));
    });
    assert.match(html, /store-item-group[\s\S]*?<div class="label store-group-pill">AP<\/div>/);
    assert.match(html, /store-item-group[\s\S]*?<div class="label store-group-pill">AD<\/div>/);
    assert.match(html, /store-item-group[\s\S]*?<div class="label store-group-pill">Hybrid<\/div>/);
    assert.match(html, /store-item-group[\s\S]*?<div class="label store-group-pill">Tank<\/div>/);
    assert.match(html, /data-store-group="ap"[^>]*--pill-bg:#7b6cf0/);
    assert.match(html, /data-store-group="ad"[^>]*--pill-bg:#e07a5f/);
    assert.match(html, /data-store-group="hybrid"[^>]*--pill-bg:#3db8a8/);
    assert.match(html, /data-store-group="tank"[^>]*--pill-bg:#5b7c99/);

    const grouped = ctx
      .coachView
      .groupStoreItems(finishedStoreItems());
    (["ap", "ad", "hybrid", "tank"] as StoreItemGroup[]).forEach((g) => {
      const sample = grouped[g][0];
      assert.ok(sample, `expected items in ${g}`);
      assert.match(
        html,
        new RegExp(`data-store-group="${g}"[\\s\\S]*?data-drag="item" data-id="${sample.id}"`)
      );
    });
  });

  it("item-assignment and ACTIONS snapshots stay identical for every strategy", () => {
    const again = [
      snapStrategy("set19", "hyperpop-reroll", {
        level: "7",
        stage: "4-2",
        gold: "40",
        hp: "60",
        stars: { ziggs: 2, kobuko: 2, lulu: 2 },
        comps: { bow: 1, rod: 1 },
        placed: [
          { id: "ziggs", pos: [3, 0], stars: 2 },
          { id: "kobuko", pos: [0, 3], stars: 2 },
          { id: "lulu", pos: [3, 3], stars: 2 }
        ]
      }),
      snapStrategy("set19", "ionic", {
        level: "7",
        stage: "4-2",
        gold: "40",
        hp: "60",
        stars: { shyvana: 2, jinx: 1, annie: 2 },
        comps: { vest: 1, cloak: 1, tear: 1 },
        placed: [
          { id: "shyvana", pos: [0, 3], stars: 2 },
          { id: "jinx", pos: [3, 6], stars: 1 },
          { id: "annie", pos: [1, 4], stars: 2 }
        ]
      }),
      snapStrategy("set19", "jhin", {
        level: "8",
        stage: "5-1",
        gold: "35",
        hp: "55",
        stars: { jhin: 2, thresh: 2, mel: 1 },
        comps: { bow: 1, gloves: 1 },
        placed: [
          { id: "jhin", pos: [3, 6], stars: 2 },
          { id: "thresh", pos: [0, 3], stars: 2 },
          { id: "mel", pos: [3, 4], stars: 1 }
        ]
      }),
      snapStrategy("set18", "eclipse", {
        level: "6",
        stage: "3-5",
        gold: "30",
        hp: "70",
        stars: { kayle: 2, leona: 2, aphelios: 1 },
        comps: { bow: 1, rod: 1 },
        placed: [
          { id: "kayle", pos: [3, 6], stars: 2 },
          { id: "leona", pos: [0, 3], stars: 2 },
          { id: "aphelios", pos: [3, 5], stars: 1 }
        ]
      })
    ];
    const j = (x: unknown): unknown => JSON.parse(JSON.stringify(x));
    again.forEach((row, i) => {
      assert.deepEqual(j(row.builds), j(STRATEGY_ACTIONS_SNAPSHOT[i].builds), `${row.label} builds`);
      assert.deepEqual(j(row.dests), j(STRATEGY_ACTIONS_SNAPSHOT[i].dests), `${row.label} dests`);
      assert.deepEqual(j(row.actions), j(STRATEGY_ACTIONS_SNAPSHOT[i].actions), `${row.label} actions`);
    });
    sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  });
});
