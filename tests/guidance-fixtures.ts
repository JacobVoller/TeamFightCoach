/** Shared states + pipeline helpers for the GUIDANCE / PLAY / Unlock panel tests. */
import type { CoachVm } from "./harness";
import type { PanelRun } from "./panel-run";

export class GuidanceFixtures {
  ctx: CoachVm;

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
  }

  /** Full CoachState for `setId` / `stratId` with the usual per-field defaults merged in. */
  state(setId: string, stratId: string, over?: Partial<CoachState>): CoachState {
    const st = this
      .ctx
      .coach
      .state;
    const sets = this
      .ctx
      .coach
      .sets;
    sets.applyActiveFromState({ set: setId, strategy: stratId });
    const next = Object.assign({}, st.defaultState(), { set: setId, strategy: stratId }, over || {});
    next.stars = Object.assign(st.emptyStars(), (over && over.stars) || {});
    next.extras = st.emptyExtras();
    next.comps = Object.assign(st.emptyComps(), (over && over.comps) || {});
    next.gear = Object.assign(st.emptyGear(), (over && over.gear) || {});
    next.loot = ((over && over.loot) || []).slice();
    next.placed = ((over && over.placed) || []).slice();

    if (over && over.reforger != null)
      next.reforger = String(over.reforger);

    sets.applyActiveFromState(next);
    return next;
  }

  /** The whole suggestedActions pipeline (decide → builds → actions) for a state. */
  run(s: CoachState): PanelRun {
    const sets = this
      .ctx
      .coach
      .sets;
    sets.applyActiveFromState(s);
    const focus = sets.decide(s);
    const spots = sets.placementNotes(s.placed, s);
    const mistakes = sets.itemNotes(s);
    const built = sets.suggestBuilds(s, focus.eclipse);
    return { state: s, focus: focus, actions: sets.suggestedActions(s, focus, spots, mistakes, built) };
  }

  /** The decoded GUIDANCE row of a run (always the first action). */
  guide(run: PanelRun): GuidanceResult {
    const hit = run
      .actions
      .map((a) => this
        .ctx
        .guidance
        .decodeGuidance(a.text))
      .find(Boolean);
    return {
      components: Array.from(hit.components),
      items: Array.from(hit.items),
      componentsCovered: hit.componentsCovered
    };
  }

  /** Kinds of the finalizer's lines in order ("guidance" | "play" | "unlock" | null for the rest). */
  kinds(run: PanelRun): Array<string | null> {
    return run
      .actions
      .map((a) => this
        .ctx
        .guidance
        .kindOf(a.text));
  }

  /** Screenshot-like Hyperpop state (stage 4-1, level 6, Ziggs / Kobuko / Lulu 3★, Teemo not owned). */
  hyperpop(over?: Partial<CoachState>): CoachState {
    const gear = this
      .ctx
      .coach
      .state
      .emptyGear();
    gear.ziggs = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, null];
    // Tristana / Seraphine carry a component each, so no unit has three empty slots and the gloves stay HELD.
    gear.tristana = [{ kind: "comp", id: "cloak" }, null, null];
    gear.seraphine = [{ kind: "comp", id: "rod" }, null, null];
    const placed: PlacedUnit[] = [
      { id: "kobuko", pos: [0, 3], stars: 3 },
      { id: "ziggs", pos: [3, 0], stars: 3 },
      { id: "lulu", pos: [3, 3], stars: 3 },
      { id: "seraphine", pos: [3, 6], stars: 1 },
      { id: "tristana", pos: [3, 5], stars: 1 }
    ];
    const base: Partial<CoachState> = {
      stage: "4-1",
      level: "6",
      xp: "0",
      gold: "30",
      hp: "60",
      players: "8",
      reforger: "0",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, seraphine: 1, tristana: 1 },
      comps: { tear: 1 },
      gear: gear,
      loot: [{ kind: "item", id: "tg" }],
      placed: placed
    };
    return this.state("set19", "hyperpop-reroll", Object.assign(base, over || {}));
  }

  /** Early Jhin board: Katarina / Samira / Nasus 1★, Katarina wears Infinity Edge. */
  jhinEarly(): CoachState {
    const gear = this
      .ctx
      .coach
      .state
      .emptyGear();
    gear.katarina = [{ kind: "item", id: "ie" }, null, null];
    return this.state("set19", "jhin", {
      stage: "2-1",
      level: "4",
      gold: "10",
      hp: "100",
      players: "8",
      stars: { katarina: 1, samira: 1, nasus: 1 },
      gear: gear,
      placed: [
        { id: "katarina", pos: [0, 3], stars: 1 },
        { id: "samira", pos: [3, 3], stars: 1 },
        { id: "nasus", pos: [0, 4], stars: 1 }
      ]
    });
  }

  /** Every registered strategy id of a set (registry order). */
  strategyIds(setId: string): string[] {
    return this
      .ctx
      .coach
      .sets
      .strategiesForSet(setId)
      .map((s) => s.id);
  }
}
