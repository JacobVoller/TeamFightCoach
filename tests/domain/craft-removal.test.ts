import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, loadCoachApp, type CoachVm } from "../harness";
import { randomStates } from "../capacity-states";
import { allGoldenFixtures, strategiesForSet } from "../golden/fixtures";

/**
 * Combine from another unit's component (all sets, all strategies).
 * When a COMBINE takes a component that is worn by a unit other than the one receiving the item, ACTIONS says which
 * unit to take it off first: `REMOVE <component> from <unit>` directly before the COMBINE line.
 */

type RemovalVm = {
  craftRemoval: {
    annotate: (st: CoachState, built: SuggestBuildsResult | null | undefined, actions: SuggestedAction[]) => SuggestedAction[];
  };
  actionCapacity: {
    begin: (st: CoachState) => { st: CoachState };
    replay: (sim: { st: CoachState }, a: SuggestedAction, built: SuggestBuildsResult | null | undefined) => unknown;
  };
};

type FacadeVm = {
  classify: (a: SuggestedAction) => RecommendedAction;
};

const SETS = ["set18", "set19"];
const STATES_PER_STRATEGY = 120;
const SHOW = 12;
const MIN_REMOVALS_PER_SET = 100;
const REMOVE_RE = /^REMOVE (.+) from (.+)$/;

class Suite {
  ctx: CoachVm;
  vm: RemovalVm;

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.vm = ctx as unknown as RemovalVm;
  }

  /** A mid-game board for `strat` with the given stars / bench / gear (units placed in order). */
  board(setId: string, strat: string, over: Partial<CoachState> & { placedIds?: string[] }): CoachState {
    const state = this
      .ctx
      .coach
      .state;
    this
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: setId, strategy: strat });
    const base = state.defaultState();
    const ids = over.placedIds || Object.keys(over.stars || {});
    const st = Object.assign({}, base, {
      set: setId,
      strategy: strat,
      stage: "4-1",
      level: "7",
      gold: "30",
      hp: "80",
      players: "8",
      reforger: "0"
    }, over);
    st.stars = Object.assign(state.emptyStars(), over.stars || {});
    st.comps = Object.assign(state.emptyComps(), over.comps || {});
    st.gear = Object.assign(state.emptyGear(), over.gear || {});
    st.loot = over.loot || [];
    st.placed = ids.map((id, i) => ({ id: id, pos: [i % 4, i % 7] as PosCoord, stars: st.stars[id] || 1 }));
    return st;
  }

  /** The legacy pipeline (what tests / app helpers call): sets.suggestedActions. */
  actions(st: CoachState): { built: SuggestBuildsResult; actions: SuggestedAction[] } {
    const sets = this
      .ctx
      .coach
      .sets;
    sets.applyActiveFromState(st);
    const focus = sets.decide(st);
    const built = sets.suggestBuilds(st, focus.eclipse);
    const spots = sets.placementNotes(st.placed, st);
    const mistakes = sets.itemNotes(st);
    return { built: built, actions: sets.suggestedActions(st, focus, spots, mistakes, built) };
  }

  /** The domain pipeline the UI renders: IStrategy.recommend → formatter. */
  recommended(st: CoachState): { st: CoachState; built: SuggestBuildsResult; actions: SuggestedAction[] } {
    this
      .ctx
      .coach
      .sets
      .applyActiveFromState(st);
    const gs = this
      .ctx
      .gameStateFactory
      .fromCoachState(st);
    const rec = this
      .ctx
      .resolveStrategy(st.set, st.strategy)
      .recommend(gs);
    return {
      st: this
        .ctx
        .gameStateFactory
        .toCoachState(gs),
      built: rec.builds,
      actions: this
        .ctx
        .coachFormatter
        .formatRecommendations(rec)
    };
  }

  /** `REMOVE <comps> from <unit>` lines, parsed (null when the line is something else, e.g. an item REMOVE). */
  parseRemove(a: SuggestedAction, st?: CoachState | null): { unit: string; comps: string[] } | null {
    const m = REMOVE_RE.exec(String(a.text || ""));
    if (!m)
      return null;

    const comps = m[1]
      .split(" and ")
      .map((label) => this.ctx.COMPS.filter((c) => (c.full || c.name) === label || c.name === label)[0]);
    if (!comps.every(Boolean))
      return null;

    const compIds = comps.map((c) => c.id);
    const matches = this
      .ctx
      .coach
      .sets
      .activeUnits()
      .filter((u) => u.name === m[2])
      .map((u) => u.id);
    const unit = this.unitNamed(matches, st, compIds);
    return unit
      ? { unit: unit, comps: compIds }
      : null;
  }

  /** Duplicate display names (Akali) resolve to the unit that currently wears the removed components. */
  unitNamed(matches: string[], st: CoachState | null | undefined, comps: string[]): string | null {
    if (!matches.length)
      return null;

    if (st && matches.length > 1) {
      const wearer = matches.filter((id) => {
        const bag: Record<string, number> = {};
        this
          .ctx
          .coach
          .gear
          .worn(st, id)
          .forEach((e) => {
          if (e.kind === "comp")
            bag[e.id] = (bag[e.id] || 0) + 1;
        });
        return comps.every((c) => {
          if ((bag[c] || 0) <= 0)
            return false;

          bag[c] -= 1;
          return true;
        });
      })[0];
      if (wearer)
        return wearer;
    }

    return matches[0];
  }

  texts(list: SuggestedAction[]): string[] {
    // Copy into a test-realm array: the VM's arrays do not deep-equal plain literals.
    return Array.from(list, (a) => a.text);
  }

  /** The REMOVE lines (comp removals only) directly before action `i`, nearest last. */
  removalsBefore(list: SuggestedAction[], i: number, st?: CoachState | null): Array<{ unit: string; comps: string[] }> {
    const out: Array<{ unit: string; comps: string[] }> = [];
    for (let k = i - 1; k >= 0; k--) {
      const r = this.parseRemove(list[k], st);
      if (!r || list[k].craft != null)
        break;

      out.unshift(r);
    }
    return out;
  }

  /** Components each other unit loses when the COMBINE for `b` is clicked on `st` (state diff, independent of CraftResult.taken). */
  lostElsewhere(st: CoachState, b: BuildRow): Record<string, string[]> {
    const made = this
      .ctx
      .craftResult(st, b.item, b.unit, b.off || null);
    const out: Record<string, string[]> = {};
    if (!made)
      return out;

    Object
      .keys(st.gear)
      .forEach((uid) => {
      if (uid === b.unit)
        return;

      const after = (made.gear[uid] || [])
        .filter((e) => !!e && e.kind === "comp")
        .map((e) => (e as Equip).id);
      const before = (st.gear[uid] || [])
        .filter((e) => !!e && e.kind === "comp")
        .map((e) => (e as Equip).id);
      after.forEach((id) => { before.splice(before.indexOf(id), 1); });
      if (before.length)
        out[uid] = before.sort();
    });
    return out;
  }

  /**
   * Replays `actions` in order (same replay the capacity guard uses) and returns every rule violation:
   * a COMBINE whose component comes off another unit without an immediately preceding REMOVE naming that unit and
   * component, a REMOVE that is not followed by its COMBINE, or a REMOVE that carries a payload / looks like a MOVE.
   */
  violations(st: CoachState, built: SuggestBuildsResult, actions: SuggestedAction[]): string[] {
    const bad: string[] = [];
    const sim = this
      .vm
      .actionCapacity
      .begin(st);
    actions.forEach((a, i) => {
      const rm = this.parseRemove(a, sim.st);

      if (rm) {
        const next = actions[i + 1];
        if (a.craft != null || a.place || a.move)
          bad.push(`REMOVE line carries a payload: ${a.text}`);

        if (/^MOVE\b|^SWAP\b| off /.test(a.text))
          bad.push(`REMOVE line looks like a MOVE: ${a.text}`);

        if (!next || (next.craft == null && !this.parseRemove(next, sim.st)))
          bad.push(`REMOVE not followed by a COMBINE: ${a.text}`);

        return;
      }

      const b = a.craft != null
        ? built.builds[a.craft]
        : null;

      if (b) {
        const lost = this.lostElsewhere(sim.st, b);
        const named: Record<string, string[]> = {};
        this
          .removalsBefore(actions, i, sim.st)
          .forEach((r) => { named[r.unit] = (named[r.unit] || [])
            .concat(r.comps)
            .sort(); });
        if (JSON.stringify(lost) !== JSON.stringify(named))
          bad.push(`${a.text}: components leave ${JSON.stringify(lost)} but REMOVE names ${JSON.stringify(named)}`);
      }

      this
        .vm
        .actionCapacity
        .replay(sim, a, built);
    });
    return bad;
  }
}

describe("craft-removal", () => {
  let ctx: CoachVm;
  let s: Suite;

  before(() => {
    ctx = loadCoach();
    s = new Suite(ctx);
  });

  const belt: Equip = { kind: "comp", id: "belt" };

  describe("Set 19 Hyperpop Reroll", () => {
    it("bench Tear + Giant's Belt worn by Seraphine: REMOVE names Seraphine, directly before the COMBINE onto Kobuko", () => {
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        comps: { tear: 1 },
        gear: { seraphine: [belt, null, null] }
      });
      const { actions } = s.actions(st);
      const texts = s.texts(actions);
      const at = texts.indexOf("COMBINE Giant's Belt and Tear of the Goddess to make Spirit Visage, place it on Kobuko");
      assert.ok(at > 0, texts.join(" | "));
      assert.equal(texts[at - 1], "REMOVE Giant's Belt from Seraphine");
      assert.equal(actions[at - 1].why, "for Spirit Visage on Kobuko");
      assert.equal(actions[at].craft, 0, "the COMBINE keeps its build index (button still crafts)");
      assert.equal(texts
        .filter((t) => /^REMOVE /.test(t))
        .length, 1);
    });

    it("same unit: the Belt is worn by the unit that gets Spirit Visage, no REMOVE line", () => {
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        comps: { tear: 1 },
        gear: { kobuko: [belt, null, null] }
      });
      const texts = s.texts(s
        .actions(st)
        .actions);
      assert.ok(texts.some((t) => /^COMBINE Giant's Belt and Tear of the Goddess to make Spirit Visage, place it on Kobuko$/.test(t)), texts.join(" | "));
      assert.deepEqual(texts.filter((t) => /^REMOVE /.test(t)), []);
    });

    it("both components worn by different units: one REMOVE per unit, in take order, then the COMBINE", () => {
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        gear: { seraphine: [belt, null, null], ziggs: [{ kind: "comp", id: "tear" }, null, null] }
      });
      const texts = s.texts(s
        .actions(st)
        .actions);
      const at = texts.findIndex((t) => /^COMBINE .* Spirit Visage, place it on Kobuko$/.test(t));
      assert.ok(at >= 2, texts.join(" | "));
      assert.deepEqual(texts.slice(at - 2, at), ["REMOVE Tear of the Goddess from Ziggs", "REMOVE Giant's Belt from Seraphine"]);
    });

    it("one worn on the destination, the other worn elsewhere: only the other unit is named", () => {
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        gear: { kobuko: [belt, null, null], ziggs: [{ kind: "comp", id: "tear" }, null, null] }
      });
      const texts = s.texts(s
        .actions(st)
        .actions);
      const at = texts.findIndex((t) => /^COMBINE .* Spirit Visage, place it on Kobuko$/.test(t));
      assert.ok(at > 0, texts.join(" | "));
      assert.equal(texts[at - 1], "REMOVE Tear of the Goddess from Ziggs");
      assert.ok(!texts.some((t) => /^REMOVE .* from Kobuko$/.test(t)));
    });

    it("Reforger 0: the REMOVE line is allowed and never looks like a MOVE ... off ... onto line", () => {
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        reforger: "0",
        comps: { tear: 1 },
        gear: { seraphine: [belt, null, null] }
      });
      const { actions } = s.actions(st);
      const remove = actions.filter((a) => /^REMOVE /.test(a.text));
      assert.equal(remove.length, 1);
      assert.equal(remove[0].move, null);
      assert.equal(actions
        .filter((a) => /^MOVE .+ off .+ onto /.test(a.text) || /^MOVE .+ off .+ to the bench/.test(a.text))
        .length, 0);
      assert.equal(ctx.coachView.actionSection(remove[0].text), "actions");
    });
  });

  describe("Set 18", () => {
    it("Eclipse: Rod worn by Sejuani, bench Sword -> REMOVE Rod from Sejuani before the Kayle COMBINE", () => {
      const st = s.board("set18", "eclipse", {
        stars: { kayle: 2, sejuani: 2, leona: 2 },
        placedIds: ["sejuani", "leona", "kayle"],
        comps: { sword: 1 },
        gear: { sejuani: [{ kind: "comp", id: "rod" }, null, null] }
      });
      const texts = s.texts(s
        .actions(st)
        .actions);
      const at = texts.findIndex((t) => /^COMBINE .*, place it on Kayle$/.test(t));
      assert.ok(at > 0, texts.join(" | "));
      assert.equal(texts[at - 1], "REMOVE Needlessly Large Rod from Sejuani");
    });

    it("Eclipse: both worn by different units -> two REMOVE lines; same unit as destination -> none", () => {
      const two = s.board("set18", "eclipse", {
        stars: { kayle: 2, sejuani: 2, leona: 2 },
        placedIds: ["sejuani", "leona", "kayle"],
        gear: { sejuani: [{ kind: "comp", id: "rod" }, null, null], leona: [{ kind: "comp", id: "bow" }, null, null] }
      });
      const texts = s.texts(s
        .actions(two)
        .actions);
      const at = texts.findIndex((t) => /^COMBINE .*, place it on Kayle$/.test(t));
      assert.deepEqual(texts.slice(at - 2, at), ["REMOVE Needlessly Large Rod from Sejuani", "REMOVE Recurve Bow from Leona"]);

      const own = s.board("set18", "eclipse", {
        stars: { kayle: 2, sejuani: 2, leona: 2 },
        placedIds: ["sejuani", "leona", "kayle"],
        comps: { sword: 1 },
        gear: { kayle: [{ kind: "comp", id: "rod" }, null, null] }
      });
      const ownTexts = s.texts(s
        .actions(own)
        .actions);
      assert.ok(ownTexts.some((t) => /^COMBINE .*, place it on Kayle$/.test(t)), ownTexts.join(" | "));
      assert.deepEqual(ownTexts.filter((t) => /^REMOVE /.test(t)), []);
    });

    it("Teemo Reroll: a component worn by another unit is named", () => {
      const st = s.board("set18", "teemo", {
        stars: { teemo18: 2, alistar: 2, leblanc: 2 },
        placedIds: ["alistar", "leblanc", "teemo18"],
        comps: { tear: 1 },
        gear: { alistar: [{ kind: "comp", id: "sword" }, null, null] }
      });
      const { built, actions } = s.actions(st);
      assert.deepEqual(s.violations(st, built, actions), []);
      const crafts = actions.filter((a) => a.craft != null);
      const removed = actions.filter((a) => /^REMOVE .+ from /.test(a.text));
      crafts.forEach((c) => {
        const b = built.builds[c.craft as number];
        if (b.unit !== "alistar" && /B\.F\. Sword/.test(c.text))
          assert.ok(removed.some((r) => r.text === "REMOVE B.F. Sword from Alistar"), actions.map((a) => a.text).join(" | "));
      });
    });
  });

  describe("Set 19 other strategies", () => {
    it("Jazz Jhin: Sword worn by Nasus, bench Gloves -> REMOVE B.F. Sword from Nasus before Infinity Edge on Jhin", () => {
      const st = s.board("set19", "jhin", {
        stars: { jhin: 1, samira: 1, nasus: 1 },
        placedIds: ["nasus", "samira", "jhin"],
        comps: { gloves: 1 },
        gear: { nasus: [{ kind: "comp", id: "sword" }, null, null] }
      });
      const texts = s.texts(s
        .actions(st)
        .actions);
      const at = texts.indexOf("COMBINE B.F. Sword and Sparring Gloves to make Infinity Edge, place it on Jhin");
      assert.ok(at > 0, texts.join(" | "));
      assert.equal(texts[at - 1], "REMOVE B.F. Sword from Nasus");
    });

    it("Ionic Spark: Bow worn by Gwen, bench Rod -> REMOVE Recurve Bow from Gwen before the Jinx COMBINE", () => {
      const st = s.board("set19", "ionic", {
        stars: { jinx: 1, shyvana: 1, gwen: 1 },
        placedIds: ["shyvana", "gwen", "jinx"],
        comps: { rod: 1 },
        gear: { gwen: [{ kind: "comp", id: "bow" }, null, null] }
      });
      const texts = s.texts(s
        .actions(st)
        .actions);
      const at = texts.findIndex((t) => /^COMBINE .*, place it on Jinx$/.test(t));
      assert.ok(at > 0, texts.join(" | "));
      assert.equal(texts[at - 1], "REMOVE Recurve Bow from Gwen");
    });
  });

  describe("annotate (shared post-processor)", () => {
    function build(unit: string, itemId: string): BuildRow {
      return { unit: unit, unitName: ctx.UNIT[unit].name, have: true, item: ctx.ITEM[itemId], note: "", off: null };
    }

    function combine(b: BuildRow, i: number): SuggestedAction {
      return { text: ctx.craftLine(b.item, b.unitName, null), craft: i, place: null, move: null, why: null };
    }

    it("chained crafts in one batch: each COMBINE gets its own REMOVE, later ones see the earlier craft's effect", () => {
      // 1) Spirit Visage on Kobuko = bench Tear + Belt worn by Seraphine; 2) Guinsoo's on Ziggs = bench Bow + Rod worn by Kobuko.
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        comps: { tear: 1, bow: 1 },
        gear: { seraphine: [belt, null, null], kobuko: [{ kind: "comp", id: "rod" }, null, null] }
      });
      const built: SuggestBuildsResult = Object.assign(ctx.coach.sets.emptyBuilds(), {
        builds: [build("kobuko", "visage"), build("ziggs", "rb")]
      });
      const batch = [combine(built.builds[0], 0), combine(built.builds[1], 1)];
      const out = s
        .vm
        .craftRemoval
        .annotate(st, built, batch);
      assert.deepEqual(s.texts(out), [
        "REMOVE Giant's Belt from Seraphine",
        batch[0].text,
        "REMOVE Needlessly Large Rod from Kobuko",
        batch[1].text
      ]);
      assert.deepEqual(Array.from(out, (a) => a.craft), [null, 0, null, 1]);
    });

    it("a component already taken by an earlier COMBINE is not named again", () => {
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        comps: { tear: 2 },
        gear: { seraphine: [belt, null, null] }
      });
      const built: SuggestBuildsResult = Object.assign(ctx.coach.sets.emptyBuilds(), {
        builds: [build("kobuko", "visage"), build("ziggs", "visage")]
      });
      const out = s
        .vm
        .craftRemoval
        .annotate(st, built, [combine(built.builds[0], 0), combine(built.builds[1], 1)]);
      assert.equal(s
        .texts(out)
        .filter((t) => /^REMOVE /.test(t))
        .length, 1, s.texts(out).join(" | "));
    });

    it("both components worn by the same other unit: one line naming both; worn by the destination: none", () => {
      const both = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        gear: { seraphine: [belt, { kind: "comp", id: "tear" }, null] }
      });
      const built: SuggestBuildsResult = Object.assign(ctx.coach.sets.emptyBuilds(), { builds: [build("kobuko", "visage")] });
      const out = s
        .vm
        .craftRemoval
        .annotate(both, built, [combine(built.builds[0], 0)]);
      assert.equal(out.length, 2);
      assert.ok(/^REMOVE (Giant's Belt and Tear of the Goddess|Tear of the Goddess and Giant's Belt) from Seraphine$/.test(out[0].text), out[0].text);

      const own = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        gear: { kobuko: [belt, { kind: "comp", id: "tear" }, null] }
      });
      assert.equal(s
        .vm
        .craftRemoval
        .annotate(own, built, [combine(built.builds[0], 0)])
        .length, 1);
    });

    it("never mutates the incoming batch or the state", () => {
      const st = s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        comps: { tear: 1 },
        gear: { seraphine: [belt, null, null] }
      });
      const built: SuggestBuildsResult = Object.assign(ctx.coach.sets.emptyBuilds(), { builds: [build("kobuko", "visage")] });
      const batch = [combine(built.builds[0], 0)];
      const before = JSON.stringify([st.gear, st.comps, batch]);
      s
        .vm
        .craftRemoval
        .annotate(st, built, batch);
      assert.equal(JSON.stringify([st.gear, st.comps, batch]), before);
    });
  });

  describe("UI parse / render / execute", () => {
    const REMOVE_TEXT = "REMOVE Giant's Belt from Seraphine";

    function removeBoard(): CoachState {
      return s.board("set19", "hyperpop-reroll", {
        stars: { ziggs: 2, kobuko: 2, seraphine: 2 },
        placedIds: ["kobuko", "ziggs", "seraphine"],
        comps: { tear: 1 },
        gear: { seraphine: [belt, null, null] }
      });
    }

    it("recommend() carries the line as remove.comp (kind other, keeps its why) and formats it back to the same text", () => {
      const st = removeBoard();
      ctx
        .coach
        .sets
        .applyActiveFromState(st);
      const gs = ctx
        .gameStateFactory
        .fromCoachState(st);
      const strat = ctx.resolveStrategy("set19", "hyperpop-reroll");
      const rec = strat.recommend(gs);
      const row = rec.displayActions.filter((a) => a.reasonCode === "remove.comp")[0];
      assert.ok(row, "remove.comp row present");
      assert.equal(row.kind, "other");
      assert.deepEqual({ ...row.params }, { compIds: "belt", unitId: "seraphine" });
      assert.equal(row.whyCode, "for.item");
      const formatted = ctx
        .coachFormatter
        .formatAction(row);
      assert.equal(formatted.text, REMOVE_TEXT);
      assert.equal(formatted.why, "for Spirit Visage on Kobuko");
      assert.equal(row.craft ?? null, null);
      assert.equal(row.move ?? null, null);
      assert.equal(ctx.coachView.actionSection(formatted.text), "actions");
      assert.ok(rec.actions.some((a) => a.reasonCode === "remove.comp"), "stays in ACTIONS");
    });

    it("an item REMOVE line (Eclipse) is not mistaken for a component removal", () => {
      const facade = ctx.resolveStrategy("set18", "eclipse") as unknown as FacadeVm;
      ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set18", strategy: "eclipse" });
      const rec = facade.classify({ text: "REMOVE 1 Gargoyle Stoneplate from Leona and place it on Shen", why: null, craft: null, place: null, move: null });
      assert.notEqual(rec.reasonCode, "remove.comp");
    });

    it("renders as a plain ACTIONS row (no button); icons-only strategies show the component as an icon", () => {
      const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
      const spots: PlacementNotes = { notes: [], bad: {} };
      const actions: SuggestedAction[] = [
        { text: "REMOVE Negatron Cloak from Seraphine", why: "for Dragon's Claw on Kobuko", craft: null, place: null, move: null },
        { text: "COMBINE Negatron Cloak and Negatron Cloak to make Dragon's Claw, place it on Kobuko", why: null, craft: 0, place: null, move: null }
      ];
      const visibleOf = (html: string): string => html
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ");
      const use = (strategy: string): void => {
        ctx.coachApp = Object.assign({ st: null as unknown as CoachState }, ctx.coachApp || {}, {
          st: Object.assign(ctx.coach.state.defaultState(), { set: "set19", strategy: strategy }),
          pick: null,
          moving: false,
          dragOver: null,
          dragging: null,
          recipe: null,
          folded: { traits: true, artifacts: true },
          refTab: null
        });
        ctx
          .coach
          .sets
          .applyActiveFromState({ set: "set19", strategy: strategy });
      };
      const block = (html: string): string => (html.match(/data-id="actions"[\s\S]*?<\/ol>/) || [""])[0];

      use("hyperpop-reroll");
      const named = block(ctx.coachView.page([], focus, spots, actions));
      assert.match(visibleOf(named), /REMOVE .*Negatron Cloak.* from .*Seraphine.*\(for Dragon(?:'|&#39;)s Claw on Kobuko\)/);
      assert.equal((named.match(/<button type="button" class="craft-btn"/g) || []).length, 1, "only the COMBINE is a button");

      use("jhin");
      const icons = block(ctx.coachView.page([], focus, spots, actions));
      const removeLi = (icons.match(/<li>(?:(?!<\/li>)[\s\S])*REMOVE[\s\S]*?<\/li>/) || [""])[0];
      assert.ok(removeLi.length > 0, "REMOVE row renders");
      assert.ok(!/<button/.test(removeLi), "REMOVE row is informational");
      assert.match(removeLi, /<span class="tok" title="Negatron Cloak">/);
      assert.ok(!visibleOf(removeLi).includes("Negatron Cloak"), "component name is not visible text");
      assert.match(visibleOf(removeLi), /REMOVE .* from .*Seraphine/);
    });

    it("clicking the COMBINE (app craft handler) takes the component off the other unit; the REMOVE line is gone afterwards", () => {
      const app = loadCoachApp();
      const coachApp = app.coachApp as unknown as {
        st: CoachState;
        craftItem: (item: ItemDef, unitId: string, offId: string | null | undefined) => void;
      };
      const st = removeBoard();
      app
        .coach
        .sets
        .applyActiveFromState(st);
      coachApp.st = st;
      const view = new Suite(app);
      const { built, actions } = view.recommended(st);
      assert.ok(actions.some((a) => a.text === REMOVE_TEXT), view.texts(actions).join(" | "));
      const combine = actions.filter((a) => a.craft != null)[0];
      const b = built.builds[combine.craft as number];
      assert.equal(b.unit, "kobuko");

      // Exactly what the data-act="craft" button does: pendingCraftApply[i] -> craftItem(item, unit, off).
      coachApp.craftItem(b.item, b.unit, b.off || null);
      const after = coachApp.st;
      assert.equal(after
        .gear
        .seraphine
        .filter(Boolean)
        .length, 0, "Giant's Belt left Seraphine");
      assert.ok(after.gear.kobuko.some((e) => !!e && e.kind === "item" && e.id === "visage"), "Spirit Visage is on Kobuko");
      assert.equal(after
        .comps
        .tear || 0, 0, "the bench Tear was used");
      assert.equal(after
        .comps
        .belt || 0, 0, "the Belt is consumed, not left on the bench");
      assert.ok(!view
        .recommended(after)
        .actions
        .some((a) => /^REMOVE .+ from /.test(a.text)), "no stale REMOVE line");
    });

    it("taking the component off by hand first (to the bench) drops the REMOVE line and keeps the COMBINE", () => {
      const st = removeBoard();
      const done: CoachState = Object.assign({}, st, {
        gear: Object.assign({}, st.gear, { seraphine: [null, null, null] }),
        comps: Object.assign({}, st.comps, { belt: 1 })
      });
      const texts = s.texts(s
        .actions(done)
        .actions);
      assert.ok(texts.some((t) => /^COMBINE .* Spirit Visage, place it on Kobuko$/.test(t)), texts.join(" | "));
      assert.ok(!texts.some((t) => /^REMOVE /.test(t)));
    });
  });

  describe("sweep: all sets x strategies x fixtures", () => {
    function sweep(check: (st: CoachState, setId: string, stratId: string) => string[]): { bad: string[]; removals: Record<string, number>; crafts: number } {
      const bad: string[] = [];
      const removals: Record<string, number> = { set18: 0, set19: 0 };
      let crafts = 0;
      const run = (setId: string, stratId: string, label: string, st: CoachState): void => {
        const found = check(st, setId, stratId);
        found.forEach((line) => { bad.push(`${setId}/${stratId} ${label}: ${line}`); });
      };

      SETS.forEach((setId) => {
        ctx
          .coach
          .sets
          .strategiesForSet(setId)
          .forEach((strat) => {
          randomStates(ctx, setId, strat.id, STATES_PER_STRATEGY).forEach((st, n) => {
            run(setId, strat.id, `#${n}`, st);
            const { actions } = s.actions(st);
            crafts += actions
              .filter((a) => a.craft != null)
              .length;
            removals[setId] += actions
              .filter((a) => !!s.parseRemove(a))
              .length;
          });
        });
      });
      allGoldenFixtures(ctx).forEach((fx) => {
        strategiesForSet(ctx, fx.setId).forEach((stratId) => {
          run(fx.setId, stratId, fx.id, Object.assign({}, fx.state, { set: fx.setId, strategy: stratId }));
        });
      });
      return { bad: bad, removals: removals, crafts: crafts };
    }

    it("sets.suggestedActions: every COMBINE that takes a component off another unit is preceded by REMOVE naming that unit", () => {
      const r = sweep((st) => {
        const { built, actions } = s.actions(st);
        return s.violations(st, built, actions);
      });
      assert.ok(r.crafts > 500, `sweep saw only ${r.crafts} COMBINE lines`);
      SETS.forEach((setId) => {
        assert.ok(r.removals[setId] >= MIN_REMOVALS_PER_SET, `${setId}: only ${r.removals[setId]} REMOVE lines exercised`);
      });
      assert.deepEqual(r.bad.slice(0, SHOW), [], `${r
        .bad
        .length} violations`);
    });

    it("IStrategy.recommend (what the UI renders): same rule, and every REMOVE line round-trips through the formatter", () => {
      const r = sweep((st, setId, stratId) => {
        const got = s.recommended(Object.assign({}, st, { set: setId, strategy: stratId }));
        const strat = ctx.resolveStrategy(setId, stratId) as unknown as FacadeVm;
        const trips = got
          .actions
          .filter((a) => !!s.parseRemove(a))
          .filter((a) => ctx
            .coachFormatter
            .formatAction(strat.classify(a))
            .text !== a.text)
          .map((a) => `REMOVE line does not round-trip: ${a.text}`);
        return s
          .violations(got.st, got.built, got.actions)
          .concat(trips);
      });
      assert.deepEqual(r.bad.slice(0, SHOW), [], `${r
        .bad
        .length} violations`);
    });
  });
});
