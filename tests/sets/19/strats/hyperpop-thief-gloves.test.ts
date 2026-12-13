import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";
import { randomStates } from "../../../capacity-states";
import { capacityViolations } from "../../../capacity-oracle";

/**
 * Thief's Gloves on the Hyperpop bench (req/site-requirements.md "Thief's Gloves advice", req/strategy-template.md §5).
 * The gloves need a carrier with ALL 3 slots empty. The strategy sees every unit's slots, so ACTIONS never says
 * "PUT ... when she has 3 empty slots": it PLACEs the gloves on the first ranked carrier (Tristana, Teemo, Seraphine)
 * whose slots are all empty, or holds them with a STRATEGY line that names what fills each carrier.
 */
const TG: Equip = { kind: "item", id: "tg" };
const SWEEP_STATES = 60;
const MIN_TG_LINES = 20;
/**
 * Wording that makes the player do the state check themselves ("when she has 3 empty slots", "when a slot opens", "if empty").
 * "when he arrives" (an unowned unit) is future news, not observable state, and is out of scope.
 */
const CONDITIONAL = /\bwhen (she|he|they|it) (has|have|is|are)\b|\bwhen (a slot|\w+ (has|have|opens?))\b|\bif (empty|she|he|they)\b|\d+ empty slots?$/i;

describe("hyperpop-thief-gloves", () => {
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

  /** Level 6, stage 4-2: Ziggs + Kobuko + Tristana + Seraphine fielded, no Reforger. `gear` overrides rows, `loot` is the bench strip. */
  function board(gear: Record<string, (Equip | null)[]>, loot: Equip[], over?: Partial<CoachState>): CoachState {
    return st(Object.assign({
      level: "6",
      stage: "4-2",
      gold: "20",
      reforger: "0",
      stars: { ziggs: 2, kobuko: 2, tristana: 2, seraphine: 2 },
      gear: gear,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 },
        { id: "seraphine", pos: [3, 1], stars: 2 }
      ],
      loot: loot
    }, over || {}));
  }

  function actionsFor(s: CoachState): SuggestedAction[] {
    sets.applyActiveFromState(s);
    const focus = sets.decide(s);
    const spots = sets.placementNotes(s.placed, s);
    const mistakes = sets.itemNotes(s);
    const built = sets.suggestBuilds(s, focus.eclipse);
    return sets.suggestedActions(s, focus, spots, mistakes, built);
  }

  function tgLines(actions: SuggestedAction[]): SuggestedAction[] {
    return actions.filter((a) => /Thief.?s Gloves/i.test(a.text || ""));
  }

  function tgPlaces(actions: SuggestedAction[]): string[] {
    return tgLines(actions)
      .filter((a) => !!a.place && /^PLACE /.test(a.text))
      .map((a) => String(a.place!.unit));
  }

  function noConditional(actions: SuggestedAction[]): void {
    actions.forEach((a) => {
      assert.doesNotMatch(String(a.text), CONDITIONAL, `conditional wording: ${a.text}`);
    });
  }

  /** Values built inside the VM have another realm's prototypes; compare as plain JSON. */
  function deepEq(actual: unknown, expected: unknown, msg?: string): void {
    assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(expected)), msg);
  }

  function item(id: string): Equip {
    return { kind: "item", id: id };
  }

  function comp(id: string): Equip {
    return { kind: "comp", id: id };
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

  it("Tristana empty: the gloves go straight onto her (clickable PLACE, no conditional text)", () => {
    const acts = actionsFor(board({}, [TG]));
    const lines = tgLines(acts);
    assert.equal(lines.length, 1, lines.map((a) => a.text).join(" | "));
    assert.equal(lines[0].text, "PLACE Thief's Gloves on Tristana");
    deepEq(lines[0].place, { loot: 0, unit: "tristana" });
    assert.match(String(lines[0].why), /3 empty slots/);
    noConditional(acts);
  });

  it("Tristana has 1 item: the gloves go to the next empty carrier (Seraphine) and say why", () => {
    const acts = actionsFor(board({ tristana: [item("ie"), null, null] }, [TG]));
    const lines = tgLines(acts);
    assert.equal(lines.length, 1, lines.map((a) => a.text).join(" | "));
    assert.equal(lines[0].text, "PLACE Thief's Gloves on Seraphine");
    deepEq(lines[0].place, { loot: 0, unit: "seraphine" });
    assert.match(String(lines[0].why), /Tristana has 1 of 3 slots filled/);
    noConditional(acts);
  });

  it("a worn component also makes a carrier non-empty", () => {
    const acts = actionsFor(board({ tristana: [comp("bow"), null, null] }, [TG]));
    deepEq(tgPlaces(acts), ["seraphine"]);
  });

  it("Teemo (owned, on the board) ranks after Tristana and before Seraphine", () => {
    const s = board({ tristana: [item("ie"), null, null] }, [TG], {
      level: "7",
      stars: { ziggs: 2, kobuko: 2, tristana: 2, seraphine: 2, teemo: 1 },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 4], stars: 2 },
        { id: "tristana", pos: [3, 6], stars: 2 },
        { id: "seraphine", pos: [3, 1], stars: 2 },
        { id: "teemo", pos: [3, 2], stars: 1 }
      ]
    });
    deepEq(tgPlaces(actionsFor(s)), ["teemo"]);
  });

  it("nobody has 3 empty slots: STRATEGY HOLD line with the reason, no PUT / PLACE / MOVE", () => {
    const acts = actionsFor(board({
      tristana: [item("ie"), item("lw"), null],
      seraphine: [item("shojin"), null, null]
    }, [TG]));
    const lines = tgLines(acts);
    assert.equal(lines.length, 1, lines.map((a) => a.text).join(" | "));
    const line = lines[0];
    assert.equal(line.text, "HOLD Thief's Gloves on bench");
    assert.equal(line.place, null);
    assert.equal(line.move, null);
    assert.equal(line.craft, null);
    assert.equal(ctx.coachView.actionSection(line.text), "strategy");
    assert.match(String(line.why), /no unit has 3 free slots/);
    assert.match(String(line.why), /Tristana has 2 of 3 slots filled/);
    assert.match(String(line.why), /Seraphine has 1 of 3 slots filled/);
    assert.doesNotMatch(String(line.why), /extra copy/);
    assert.equal(acts
      .filter((a) => !!a.move && /Thief/.test(a.text))
      .length, 0, "making room is never a clickable MOVE at Reforger 0");
    noConditional(acts);
  });

  it("no Tristana / Teemo / Seraphine on the board: HOLD says so", () => {
    const s = st({
      level: "5",
      stage: "3-2",
      stars: { ziggs: 2 },
      placed: [{ id: "ziggs", pos: [3, 4], stars: 2 }],
      loot: [TG]
    });
    const acts = actionsFor(s);
    const lines = tgLines(acts);
    assert.equal(lines.length, 1);
    assert.equal(lines[0].text, "HOLD Thief's Gloves on bench");
    assert.match(String(lines[0].why), /^no Tristana, Teemo or Seraphine on your board$/);
    noConditional(acts);
  });

  it("two gloves, two empty carriers: one pair of PLACE lines, Tristana first then Seraphine", () => {
    const acts = actionsFor(board({}, [TG, TG]));
    deepEq(tgPlaces(acts), ["tristana", "seraphine"]);
    deepEq(tgLines(acts).map((a) => a.place), [{ loot: 0, unit: "tristana" }, { loot: 1, unit: "seraphine" }]);
    noConditional(acts);
  });

  it("two gloves, one empty carrier: the first is placed, the extra copy is held", () => {
    const acts = actionsFor(board({ seraphine: [item("shojin"), null, null] }, [TG, TG]));
    const lines = tgLines(acts);
    assert.equal(lines.length, 2, lines.map((a) => a.text).join(" | "));
    assert.equal(lines[0].text, "PLACE Thief's Gloves on Tristana");
    assert.equal(lines[1].text, "HOLD Thief's Gloves on bench");
    assert.match(String(lines[1].why), /^extra copy — no unit has 3 free slots/);
    assert.match(String(lines[1].why), /Tristana holds Thief's Gloves/);
    assert.equal(lines[1].place, null);
    noConditional(acts);
  });

  it("two gloves, nobody empty: a single HOLD line (no duplicate)", () => {
    const acts = actionsFor(board({
      tristana: [item("ie"), null, null],
      seraphine: [item("shojin"), null, null]
    }, [TG, TG]));
    const lines = tgLines(acts);
    assert.equal(lines.length, 1, lines.map((a) => a.text).join(" | "));
    assert.equal(lines[0].text, "HOLD Thief's Gloves on bench");
  });

  it("an empty tank (Kobuko) or Ziggs never receives the gloves", () => {
    const acts = actionsFor(board({
      tristana: [item("ie"), null, null],
      seraphine: [item("shojin"), null, null],
      kobuko: [null, null, null],
      ziggs: [null, null, null]
    }, [TG]));
    deepEq(tgPlaces(acts), []);
    assert.equal(tgLines(acts)[0].text, "HOLD Thief's Gloves on bench");
  });

  it("a Thief's Gloves already worn by Tristana: the next copy goes to the next empty carrier", () => {
    const acts = actionsFor(board({ tristana: [item("tg"), null, null] }, [TG]));
    deepEq(tgPlaces(acts), ["seraphine"]);
  });

  it("bench entry in the wrong section: a component filed on the loot strip is repaired and the gloves still get a PLACE", () => {
    const s = board({}, [comp("sword"), TG]);
    const acts = actionsFor(s);
    const line = tgLines(acts)[0];
    assert.ok(line, acts.map((a) => a.text).join(" | "));
    assert.equal(line.text, "PLACE Thief's Gloves on Tristana");
    const healed = ctx
      .coach
      .state
      .normalizeBench(s);
    assert.equal(healed.loot[line.place!.loot as number].id, "tg");
    assert.equal(healed
      .comps
      .sword, 1);
    noConditional(acts);
  });

  it("a mislabeled loot entry (kind comp) is not read as gloves and never produces advice", () => {
    const s = board({}, [{ kind: "comp", id: "tg" } as Equip]);
    const acts = actionsFor(s);
    assert.equal(tgLines(acts).length, 0);
  });

  it("auto-combine / same-batch interplay: components advised onto Tristana first make her non-empty, so the gloves skip her", () => {
    const s = board({}, [TG], { comps: { sword: 1 } });
    const acts = actionsFor(s);
    const compOnTristana = acts.some((a) => !!a.place && !!a
      .place
      .comp && a
      .place
      .unit === "tristana");
    const places = tgPlaces(acts);
    assert.equal(places.length + tgLines(acts)
      .filter((a) => /^HOLD/.test(a.text))
      .length, 1);
    if (compOnTristana)
      assert.notDeepEqual(places, ["tristana"]);

    const sim = capacityViolations(ctx, s, sets.suggestBuilds(s, sets
      .decide(s)
      .eclipse), acts);
    deepEq(sim, []);
  });

  describe("sweep: every strategy, gloves injected on the bench", () => {
    it("no action text is conditional, and Hyperpop always answers a bench Thief's Gloves with PLACE or HOLD", () => {
      let tgSeen = 0;
      const bad: string[] = [];
      ["set18", "set19"].forEach((setId) => {
        sets
          .strategiesForSet(setId)
          .forEach((strat) => {
          randomStates(ctx, setId, strat.id, SWEEP_STATES).forEach((s, n) => {
            s.loot = (s.loot || []).concat([TG, TG].slice(0, 1 + (n % 2)));
            const acts = actionsFor(s);
            acts.forEach((a) => {
              if (CONDITIONAL.test(String(a.text)))
                bad.push(`${setId}/${strat.id} #${n}: ${a.text}`);
            });
            if (strat.id !== "hyperpop-reroll")
              return;

            const lines = tgLines(acts).filter((a) => /^(PLACE|HOLD) /.test(a.text));
            tgSeen += lines.length;
            assert.ok(lines.length >= 1, `${setId}/${strat.id} #${n}: gloves on bench but no PLACE / HOLD line`);
            lines.forEach((a) => {

              if (/^PLACE /.test(a.text)) {
                const row = (s.gear[String(a.place && a
                  .place
                  .unit)] || []).filter(Boolean);
                assert.equal(row.length, 0, `${setId}/${strat.id} #${n}: ${a.text} onto a non-empty unit`);
              }

            });
          });
        });
      });
      assert.ok(tgSeen >= MIN_TG_LINES, `sweep saw only ${tgSeen} gloves lines`);
      deepEq(bad.slice(0, 10), [], `${bad.length} conditional lines`);
    });
  });
});
