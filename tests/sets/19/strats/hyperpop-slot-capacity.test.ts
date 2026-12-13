import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";
import { capacityViolations } from "../../../capacity-oracle";

/**
 * "Never craft an item just to put it on a full unit" (req/site-requirements.md "Slot capacity rule").
 * A unit holds 3 pieces. Hyperpop plans each craft against the board it was handed, but earlier lines in the same ACTIONS
 * batch (MOVE onto the unit, another COMBINE, a PLACE) also take slots, so the last line used to land on a unit that was
 * already full and the button refused it. The shared ActionCapacity guard now replays the batch and turns such a line
 * into a STRATEGY "HOLD ..." line instead.
 */
const gear = (id: string): Equip => ({ kind: "item", id: id });

describe("hyperpop-slot-capacity", () => {
  let ctx: CoachVm;
  let sets: CoachVm["coach"]["sets"];
  let state: CoachVm["coach"]["state"];

  function st(over: Partial<CoachState>): CoachState {
    sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const next = Object.assign({}, state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" }, over);
    next.stars = Object.assign(state.emptyStars(), over.stars || {});
    next.extras = state.emptyExtras();
    next.comps = Object.assign(state.emptyComps(), over.comps || {});
    next.gear = Object.assign(state.emptyGear(), over.gear || {});
    return next;
  }

  /** Level 7, stage 4-2, one Reforger: Kobuko wears 2 Gargoyle's, Tristana wears Evenshroud (a tank item the strategy moves to Kobuko). */
  function kobukoBoard(): CoachState {
    return st({
      level: "7",
      stage: "4-2",
      gold: "30",
      reforger: "1",
      stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2, lulu: 2 },
      comps: { pan: 2 },
      gear: {
        kobuko: [gear("gargoyle"), gear("gargoyle"), null],
        tristana: [gear("ie"), gear("even"), null],
        ziggs: [gear("jg"), gear("rb"), gear("flail")],
        seraphine: [gear("shojin"), null, null]
      },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 }
      ]
    });
  }

  function run(s: CoachState): { built: SuggestBuildsResult; raw: SuggestedAction[]; actions: SuggestedAction[] } {
    sets.applyActiveFromState(s);
    const focus = sets.decide(s);
    const built = sets.suggestBuilds(s, focus.eclipse);
    const spots = sets.placementNotes(s.placed, s);
    const mistakes = sets.itemNotes(s);
    const def = sets
      .strategiesForSet("set19")
      .filter((x) => x.id === "hyperpop-reroll")[0];
    return {
      built: built,
      raw: def.suggestedActions(s, focus, spots, mistakes, built),
      actions: sets.suggestedActions(s, focus, spots, mistakes, built)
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
  });

  it("repro: the strategy alone plans a Tactician's Shield on a unit its own MOVE just filled", () => {
    const r = run(kobukoBoard());
    const texts = r
      .raw
      .map((a) => a.text);
    assert.ok(texts.some((t) => /^MOVE Evenshroud off Tristana onto Kobuko/.test(t)), texts.join("\n"));
    assert.ok(texts.some((t) => /^COMBINE Frying Pan and Frying Pan .* place it on Kobuko/.test(t)), texts.join("\n"));
    assert.ok(capacityViolations(ctx, kobukoBoard(), r.built, r.raw).length > 0, "raw batch should overfill Kobuko");
  });

  it("ACTIONS never COMBINEs onto the full unit; a STRATEGY HOLD line names it instead", () => {
    const s = kobukoBoard();
    const r = run(s);
    const texts = r
      .actions
      .map((a) => a.text);
    assert.ok(!texts.some((t) => /^COMBINE .*place it on Kobuko/.test(t)), texts.join("\n"));
    const hold = r
      .actions
      .filter((a) => /^HOLD /.test(a.text) && /Tactician's Shield/.test(a.text));
    assert.equal(hold.length, 1, texts.join("\n"));
    assert.equal(ctx.coachView.actionSection(hold[0].text), "strategy");
    assert.match(String(hold[0].why), /Kobuko is full \(3\/3\)/);
    assert.deepEqual(capacityViolations(ctx, s, r.built, r.actions), []);
  });

  it("keeps the earlier MOVE (the batch is truncated at the full unit, not rewritten)", () => {
    const r = run(kobukoBoard());
    assert.ok(r.actions.some((a) => /^MOVE Evenshroud off Tristana onto Kobuko/.test(a.text)));
  });

  it("a component PLACE after crafts and a MOVE fill the unit becomes HOLD <comp> on bench", () => {
    const s = st({
      level: "5",
      stage: "3-2",
      gold: "30",
      reforger: "1",
      stars: { ziggs: 2, teemo: 1, kobuko: 2 },
      comps: { spatula: 1, pan: 1, bow: 1 },
      gear: {
        teemo: [gear("flail"), { kind: "comp", id: "spatula" }, { kind: "comp", id: "pan" }],
        kobuko: [gear("warmog"), gear("gs"), null]
      },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 4], stars: 2 }
      ]
    });
    const r = run(s);
    assert.deepEqual(capacityViolations(ctx, s, r.built, r.actions), []);
  });
});
