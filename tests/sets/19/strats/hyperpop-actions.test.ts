import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/**
 * Hyperpop ACTIONS contract (reforger-gated MOVE, BiS PLACE/HOLD, gold deadline).
 * Case K snapshots every non-hyperpop strategy's suggestedActions — must stay identical.
 */

function moveLines(texts: string[]): string[] {
  return texts.filter((t) => /^MOVE .+ off .+ onto /.test(t) || /^MOVE .+ off .+ to the bench/.test(t));
}

/** Fixed board for cases A–C (screenshot regression). */
function caseABoard(suite: {
  state: CoachVm["coach"]["state"];
  st: (over?: Partial<CoachState>) => CoachState;
}, reforger: string): CoachState {
  const g = suite
    .state
    .emptyGear();
  g.ziggs = [
    { kind: "item", id: "jg" },
    { kind: "item", id: "rb" },
    { kind: "item", id: "flail" }
  ];
  g.seraphine = [
    { kind: "item", id: "shojin" },
    { kind: "item", id: "morello" },
    { kind: "item", id: "dcap" }
  ];
  g.kobuko = [
    { kind: "item", id: "gargoyle" },
    { kind: "item", id: "gargoyle" },
    { kind: "item", id: "warmog" }
  ];
  g.lulu = [null, null, null];
  g.tristana = [
    { kind: "item", id: "lw" },
    { kind: "item", id: "shojin" },
    null
  ];
  g.teemo = [{ kind: "item", id: "jg" }, null, null];
  g.swain = [null, null, null];
  g.garen = [null, null, null];
  return suite.st({
    stage: "5-2",
    level: "7",
    xp: "24",
    gold: "50",
    hp: "45",
    players: "8",
    reforger,
    stars: {
      ziggs: 2,
      seraphine: 2,
      kobuko: 2,
      lulu: 2,
      tristana: 2,
      teemo: 1,
      swain: 1,
      garen: 1
    },
    comps: { sword: 1, cloak: 1 },
    gear: g,
    placed: [
      { id: "kobuko", pos: [0, 3], stars: 2 },
      { id: "swain", pos: [0, 4], stars: 1 },
      { id: "garen", pos: [0, 2], stars: 1 },
      { id: "ziggs", pos: [3, 0], stars: 2 },
      { id: "seraphine", pos: [3, 6], stars: 2 },
      { id: "lulu", pos: [3, 3], stars: 2 },
      { id: "tristana", pos: [3, 5], stars: 2 },
      { id: "teemo", pos: [3, 1], stars: 1 }
    ]
  });
}

describe("set19-hyperpop-actions", () => {
  let ctx: CoachVm;
  let sets: CoachVm["coach"]["sets"];
  let state: CoachVm["coach"]["state"];

  function activate(): void {
    sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
  }

  function st(over?: Partial<CoachState>): CoachState {
    state.defaultState();
    activate();
    const next = Object.assign({}, state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" }, over);
    activate();
    if (over && over.stars)
      next.stars = Object.assign(state.emptyStars(), over.stars);
    else
      next.stars = state.emptyStars();

    if (over && over.extras)
      next.extras = Object.assign(state.emptyExtras(), over.extras);
    else
      next.extras = state.emptyExtras();

    if (over && over.comps)
      next.comps = Object.assign(state.emptyComps(), over.comps);

    if (over && over.gear)
      next.gear = Object.assign(state.emptyGear(), over.gear);
    else
      next.gear = state.emptyGear();

    if (over && over.reforger != null)
      next.reforger = String(over.reforger);

    return next;
  }

  function actionsFor(s: CoachState): SuggestedAction[] {
    activate();
    sets.applyActiveFromState(s);
    const focus = sets.decide(s);
    const spots = sets.placementNotes(s.placed, s);
    const mistakes = sets.itemNotes(s);
    const built = sets.suggestBuilds(s, focus.eclipse);
    return sets.suggestedActions(s, focus, spots, mistakes, built);
  }

  function actionTexts(actions: SuggestedAction[]): string[] {
    return actions
      .map((a) => String(ctx
        .coachView
        .actionLabel(a) || a.text || "").trim())
      .filter(Boolean);
  }

  function blob(actions: SuggestedAction[]): string {
    return actionTexts(actions).join(" | ");
  }

  function sectioned(actions: SuggestedAction[]): { actions: string[]; strategy: string[] } {
    const out = { actions: [] as string[], strategy: [] as string[] };
    actionTexts(actions).forEach((t) => {
      const sec = ctx
        .coachView
        .actionSection(t);
      if (sec === "strategy")
        out
          .strategy
          .push(t);
      else if (sec === "actions")
        out
          .actions
          .push(t);
    });
    return out;
  }

  /** Assert no component appears in both a STRATEGY HOLD and an ACTIONS PLACE. */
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

  /** Stage 2-1 bug board: Ziggs/Seraphine (1 item each), Kobuko empty, bench component. */
  function caseLBoard(compId: string, over?: Partial<CoachState>): CoachState {
    const g = state.emptyGear();
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.seraphine = [{ kind: "item", id: "shojin" }, null, null];
    g.kobuko = [null, null, null];
    const comps: CompBag = {};
    comps[compId] = 1;
    return st(Object.assign({
      stage: "2-1",
      level: "3",
      xp: "0",
      gold: "0",
      hp: "100",
      players: "8",
      reforger: "0",
      stars: { ziggs: 1, seraphine: 1, kobuko: 1 },
      comps,
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 1 },
        { id: "seraphine", pos: [3, 6], stars: 1 }
      ]
    }, over || {}));
  }

  /** Snapshot non-hyperpop ACTIONS for case K. */
  function snapOther(setId: string, stratId: string, over: Partial<CoachState> & {
    stars: StarMap;
    comps: CompBag;
    placed: PlacedUnit[];
  }): string[] {
    sets.applyActiveFromState({ set: setId, strategy: stratId });
    const s = Object.assign({}, state.defaultState(), { set: setId, strategy: stratId }, over);
    s.stars = Object.assign(state.emptyStars(), over.stars);
    s.comps = Object.assign(state.emptyComps(), over.comps);
    s.gear = over.gear
      ? Object.assign(state.emptyGear(), over.gear)
      : state.emptyGear();
    s.placed = over.placed;
    sets.applyActiveFromState(s);
    const focus = sets.decide(s);
    const spots = sets.placementNotes(s.placed, s);
    const mistakes = sets.itemNotes(s);
    const built = sets.suggestBuilds(s, focus.eclipse);
    return sets
      .suggestedActions(s, focus, spots, mistakes, built)
      .map((a) => String(ctx
        .coachView
        .actionLabel(a) || a.text || "").trim())
      .filter(Boolean);
  }

  /** ACTIONS baselines for ionic / jhin / eclipse: only the GUIDANCE / PLAY / Unlock lines replaced the Preferred / Need / PLAY / unlock prose. */
  const OTHER_ACTIONS_SNAPSHOT = [
    {
      label: "ionic",
      texts: [
        "GUIDANCE\n- Components: belt → gloves → vest → cloak → bow\n- Items: visage → warmog → rb → ie → lw → eon → hoj → jg → gargoyle → crown",
        "Unlock Tibbers with a 2★ Annie holding 1 item",
        "Unlock Gwen after fans cheer while Ionic Spark stays active (in-game text wins)",
        "MOVE Annie to row 1, column 5",
        "COMBINE Chain Vest and Negatron Cloak to make Gargoyle Stoneplate, place it on Shyvana (BiS for Shyvana)",
        "PLACE Tear of the Goddess on Shyvana (for Spirit Visage)",
        "SAVE to 50 gold.",
        "STRATEGY: Slam three tank items on Shyvana (or Ionic/Hitmaker) for the Jinx quest",
        "STRATEGY: Augment — prefer Light up the Sky; named conditions include Ionic Spark Emblem / Rolling For Days / Slice of Life / Epic Rolldown / Knowledge Download II",
        "STRATEGY: If Jazz pieces are open and 7 Ionic is far, prefer Jazz Jinx splash over forcing a weak vertical 7"
      ]
    },
    {
      label: "jhin",
      texts: [
        "GUIDANCE\n- Components: sword → gloves → vest → cloak → belt\n- Items: ie → db → gargoyle → visage → crown → morello → shojin → void → lw → warmog",
        "MOVE Mel to row 4, column 6",
        "COMBINE Recurve Bow and Sparring Gloves to make Last Whisper, place it on Jhin (Jhin #2)",
        "SAVE to 50 gold.",
        "PLAY\n- jhin: Fast 8: roll at level 8 for 2★ Jhin and Thresh, level 9 once both are 2★",
        "BUILD Jhin: Infinity Edge, Last Whisper, Deathblade.",
        "BUILD Thresh: Gargoyle Stoneplate, Spirit Visage, Crownguard.",
        "STRATEGY: Rageblade is not ideal on Jhin but playable early for tempo — prefer IE / LW / DB",
        "ORDER: Unlock Galio: at level 7, have enough Bodyguard, Frontman or Juggernaut traits active.",
        "ORDER: Unlock Vladimir: at level 8, fight once with only 1 champion in your front two rows.",
        "ORDER: Level to 9 once Jhin and Thresh are 2★."
      ]
    },
    {
      label: "eclipse",
      texts: [
        "GUIDANCE\n- Components: belt → rod → cloak → vest → bow\n- Items: jg → dcap → gargoyle → warmog → visage → shojin → ie → db → spark → kraken",
        "COMBINE Recurve Bow and Needlessly Large Rod to make Guinsoo's Rageblade, place it on Kayle (BiS for Kayle)",
        "SAVE to 50 gold.",
        "STAY at level 6. Hold XP until 3-stars are done",
        "HOLD Spatula + Tear of the Goddess → Lunar Emblem",
        "BUILD Jeweled Gauntlet and Rabadon's Deathcap for Kayle",
        "KEEP Diana, Aphelios, and Alune"
      ]
    }
  ] as const;

  before(() => {
    ctx = loadCoach();
    sets = ctx
      .coach
      .sets;
    state = ctx
      .coach
      .state;
    activate();
    assert.equal(sets
      .activeStrategy()
      .id, "hyperpop-reroll");
  });

  it("A. Screenshot regression — Reforger 0: no MOVE, PLACE sword, HOLD cloak, level do not roll", () => {
    const s = caseABoard({ state, st }, "0");
    const actions = actionsFor(s);
    const texts = actionTexts(actions);
    const all = texts.join(" | ");
    assert.equal(moveLines(texts).length, 0, `expected 0 MOVEs, got: ${moveLines(texts).join(" | ")}`);
    assert.ok(
      texts.some((t) => /PLACE B\.F\. Sword on Tristana/i.test(t) && /Infinity Edge/i.test(t)),
      `expected PLACE B.F. Sword on Tristana for Infinity Edge, got: ${all}`
    );
    assert.ok(
      texts.some((t) => /HOLD Negatron Cloak on bench/i.test(t)),
      `expected HOLD Negatron Cloak on bench, got: ${all}`
    );
    assert.ok(!/PLACE .+ on Swain/i.test(all), `no PLACE on Swain: ${all}`);
    assert.ok(
      texts.some((t) => /LEVEL to 8 now \(36 gold\), do not roll — drops you below 50 \(leaves 14 gold\)$/i.test(t)),
      `expected level to 8 now (36 gold), do not roll — drops you below 50 (leaves 14 gold), got: ${all}`
    );
    assert.ok(!/spend (everything )?to stabilize/i.test(all), `no spend to stabilize: ${all}`);
  });

  it("B. Reforger 1 — no MOVE off Ziggs onto Teemo", () => {
    const s = caseABoard({ state, st }, "1");
    const texts = actionTexts(actionsFor(s));
    const moves = moveLines(texts);
    assert.ok(
      !moves.some((t) => /off Ziggs onto Teemo/i.test(t)),
      `no Ziggs→Teemo MOVE, got: ${moves.join(" | ") || texts.join(" | ")}`
    );
    assert.ok(!moves.some((t) => /Jeweled Gauntlet|Striker's Flail|Rageblade/i.test(t) && /off Ziggs/i.test(t)),
      `Ziggs keeps BiS, got: ${moves.join(" | ")}`);
  });

  it("C. Reforger 3 — still no MOVE off Ziggs; never Rageblade/Gauntlet/Flail off Ziggs", () => {
    const s = caseABoard({ state, st }, "3");
    const texts = actionTexts(actionsFor(s));
    const moves = moveLines(texts);
    assert.ok(!moves.some((t) => /off Ziggs onto /i.test(t)), `no MOVE off Ziggs, got: ${moves.join(" | ")}`);
    assert.ok(!moves.some((t) => /Rageblade|Jeweled Gauntlet|Striker's Flail|Rabadon|Deathcap/i.test(t) && /off Ziggs/i.test(t)));
  });

  it("D. No Ziggs→Teemo handoff — Reforger 1 with JG+Flail on Ziggs yields 0 MOVE off Ziggs", () => {
    const g = state.emptyGear();
    g.ziggs = [{ kind: "item", id: "jg" }, { kind: "item", id: "flail" }, null];
    g.teemo = [null, null, null];
    const s = st({
      stage: "5-2",
      level: "8",
      gold: "20",
      hp: "60",
      reforger: "1",
      stars: { ziggs: 2, teemo: 1, kobuko: 2 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 1 }
      ]
    });
    const moves = moveLines(actionTexts(actionsFor(s)));
    assert.ok(!moves.some((t) => /off Ziggs onto Teemo/i.test(t)), `no Ziggs→Teemo, got: ${moves.join(" | ")}`);
    assert.ok(!moves.some((t) => /Jeweled Gauntlet|Striker's Flail/i.test(t)), `no JG/Flail MOVE, got: ${moves.join(" | ")}`);
  });

  it("E. No cross-type moves — Jeweled Gauntlet never goes to Tristana", () => {
    const g = state.emptyGear();
    g.ziggs = [{ kind: "item", id: "jg" }, null, null];
    g.tristana = [null, null, null];
    const s = st({
      stage: "4-5",
      level: "7",
      gold: "30",
      hp: "60",
      reforger: "2",
      stars: { ziggs: 2, tristana: 2, kobuko: 2 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 }
      ]
    });
    const moves = moveLines(actionTexts(actionsFor(s)));
    assert.ok(
      !moves.some((t) => /Jeweled Gauntlet.+Tristana/i.test(t)),
      `no JG→Tristana, got: ${moves.join(" | ")}`
    );
  });

  it("F. Duplicate stays put — Ziggs keeps Gauntlet when Teemo already has one", () => {
    const g = state.emptyGear();
    g.ziggs = [{ kind: "item", id: "jg" }, null, null];
    g.teemo = [{ kind: "item", id: "jg" }, null, null];
    const s = st({
      stage: "5-1",
      level: "8",
      gold: "25",
      hp: "55",
      reforger: "2",
      stars: { ziggs: 2, teemo: 1, kobuko: 2 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 1 }
      ]
    });
    const moves = moveLines(actionTexts(actionsFor(s)));
    assert.ok(
      !moves.some((t) => /Jeweled Gauntlet/i.test(t)),
      `Ziggs keeps JG, got: ${moves.join(" | ")}`
    );
  });

  it("G2. Gloves go to Ziggs for JG — not Tristana IE — while Ziggs still has an open slot", () => {
    // Screenshot regression: Ziggs #1 with Shojin+RB (no JG); Tristana has DB+LW; gloves on bench.
    const g = state.emptyGear();
    g.ziggs = [
      { kind: "item", id: "shojin" },
      { kind: "item", id: "rb" },
      null
    ];
    g.seraphine = [
      { kind: "item", id: "shojin" },
      { kind: "item", id: "morello" },
      { kind: "item", id: "archangel" }
    ];
    g.kobuko = [
      { kind: "item", id: "bramble" },
      { kind: "item", id: "claw" },
      { kind: "item", id: "warmog" }
    ];
    g.lulu = [
      { kind: "item", id: "blue" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "shojin" }
    ];
    g.tristana = [
      { kind: "item", id: "db" },
      { kind: "item", id: "lw" },
      null
    ];
    g.teemo = [null, null, null];
    const s = st({
      stage: "3-2",
      level: "5",
      xp: "0",
      gold: "0",
      hp: "50",
      reforger: "0",
      interestDisabled: true,
      stars: {
        ziggs: 2,
        kobuko: 2,
        lulu: 2,
        tristana: 2,
        seraphine: 2,
        teemo: 1,
        swain: 1,
        garen: 1
      },
      comps: { gloves: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 }
      ]
    });
    const texts = actionTexts(actionsFor(s));
    const all = texts.join(" | ");
    assert.ok(
      texts.some((t) => /PLACE Sparring Gloves on Ziggs/i.test(t) && /Jeweled Gauntlet/i.test(t)),
      `expected PLACE Gloves on Ziggs for JG, got: ${all}`
    );
    assert.ok(
      !/PLACE Sparring Gloves on Tristana/i.test(all),
      `must not prefer Tristana IE over Ziggs JG: ${all}`
    );
  });

  it("G. Low-priority units get no components — HOLD Chain Vest on bench", () => {
    const g = state.emptyGear();
    g.kobuko = [
      { kind: "item", id: "warmog" },
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "gargoyle" }
    ];
    g.ziggs = [
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" }
    ];
    const s = st({
      stage: "4-2",
      level: "7",
      gold: "40",
      hp: "60",
      reforger: "0",
      stars: { ziggs: 2, kobuko: 2, swain: 1, garen: 1, lulu: 2 },
      comps: { vest: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "swain", pos: [0, 4], stars: 1 },
        { id: "garen", pos: [0, 2], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 }
      ]
    });
    const texts = actionTexts(actionsFor(s));
    const all = texts.join(" | ");
    assert.ok(/HOLD Chain Vest on bench/i.test(all), `expected HOLD Chain Vest, got: ${all}`);
    assert.ok(!/PLACE Chain Vest on (Swain|Garen|Lulu)/i.test(all), all);
  });

  it("H. No BiS labels on Swain, Garen, Lulu", () => {
    const g = state.emptyGear();
    g.kobuko = [
      { kind: "item", id: "warmog" },
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "gargoyle" }
    ];
    g.ziggs = [
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" }
    ];
    const s = st({
      stage: "5-2",
      level: "8",
      gold: "30",
      hp: "50",
      reforger: "0",
      stars: { ziggs: 2, kobuko: 2, swain: 1, garen: 1, lulu: 2, seraphine: 2, tristana: 2 },
      comps: { cloak: 1, vest: 1, belt: 1 },
      gear: g,
      loot: [{ kind: "item", id: "bramble" }],
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "swain", pos: [0, 4], stars: 1 },
        { id: "garen", pos: [0, 2], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 }
      ]
    });
    const all = blob(actionsFor(s));
    assert.ok(
      !/\bBiS\b.*\b(Swain|Garen|Lulu)\b|\b(Swain|Garen|Lulu)\b.*\bBiS\b/i.test(all),
      `no BiS with leftovers: ${all}`
    );
  });

  it("I. Deadline beats rolling — stage 4-1 level 5 gold 60", () => {
    const s = st({
      stage: "4-1",
      level: "5",
      xp: "0",
      gold: "60",
      hp: "30",
      players: "8",
      reforger: "0",
      stars: { ziggs: 2, kobuko: 2, lulu: 1 },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 1 }
      ]
    });
    const all = blob(actionsFor(s));
    assert.ok(/LEVEL to \d+ now/i.test(all) && /do not roll/i.test(all), all);
    assert.ok(!/spend (everything )?to stabilize/i.test(all), all);
  });

  it("J. Stabilize allowed after deadline — stage 5-3 level 8", () => {
    const s = st({
      stage: "5-3",
      level: "8",
      xp: "0",
      gold: "40",
      hp: "25",
      players: "8",
      reforger: "0",
      stars: { ziggs: 3, kobuko: 3, lulu: 3, teemo: 2, seraphine: 2, tristana: 2, swain: 1, garen: 1 },
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 3 },
        { id: "swain", pos: [0, 4], stars: 1 },
        { id: "garen", pos: [0, 2], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 3 },
        { id: "lulu", pos: [3, 3], stars: 3 },
        { id: "teemo", pos: [3, 1], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 }
      ]
    });
    const all = blob(actionsFor(s));
    assert.ok(/spend (everything )?to stabilize/i.test(all), `stabilize allowed: ${all}`);
    assert.ok(!/LEVEL to \d+ now|BUY XP to level/i.test(all), `no level-up push: ${all}`);
  });

  it("K. Other strategies untouched — ACTIONS snapshot identical", () => {
    const again = [
      {
        label: "ionic",
        texts: snapOther("set19", "ionic", {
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
        })
      },
      {
        label: "jhin",
        texts: snapOther("set19", "jhin", {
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
        })
      },
      {
        label: "eclipse",
        texts: snapOther("set18", "eclipse", {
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
      }
    ];
    const j = (x: unknown): unknown => JSON.parse(JSON.stringify(x));
    again.forEach((row, i) => {
      assert.deepEqual(j(row.texts), j(OTHER_ACTIONS_SNAPSHOT[i].texts), row.label);
    });
    activate();
  });

  it("L. Regression — PLACE Chain Vest on Kobuko for Gargoyle; no HOLD / no empty ACTIONS", () => {
    const s = caseLBoard("vest");
    const actions = actionsFor(s);
    const texts = actionTexts(actions);
    const all = texts.join(" | ");
    const sec = sectioned(actions);
    assert.ok(
      sec.actions.some((t) => /PLACE Chain Vest on Kobuko \(for Gargoyle Stoneplate\)/i.test(t)),
      `expected PLACE Chain Vest on Kobuko (for Gargoyle Stoneplate), got: ${all}`
    );
    assert.ok(!sec
      .strategy
      .some((t) => /HOLD Chain Vest/i.test(t)), `no HOLD Chain Vest: ${all}`);
    assert.ok(!/No immediate actions/i.test(all), `ACTIONS not empty: ${all}`);
    assert.ok(sec
      .actions
      .length > 0, `ACTIONS section non-empty: ${all}`);
  });

  it("M. Negatron Cloak → PLACE on Kobuko for Gargoyle Stoneplate", () => {
    const s = caseLBoard("cloak");
    const texts = actionTexts(actionsFor(s));
    const all = texts.join(" | ");
    assert.ok(
      texts.some((t) => /PLACE Negatron Cloak on Kobuko \(for Gargoyle Stoneplate\)/i.test(t)),
      `expected PLACE Negatron Cloak on Kobuko (for Gargoyle Stoneplate), got: ${all}`
    );
    assert.ok(!/HOLD Negatron Cloak/i.test(all), `no HOLD cloak: ${all}`);
  });

  it("N. Giant's Belt → PLACE on Kobuko for Spirit Visage", () => {
    const s = caseLBoard("belt");
    const texts = actionTexts(actionsFor(s));
    const all = texts.join(" | ");
    assert.ok(
      texts.some((t) => /PLACE Giant's Belt on Kobuko \(for Spirit Visage\)/i.test(t)),
      `expected PLACE Giant's Belt on Kobuko (for Spirit Visage), got: ${all}`
    );
    assert.ok(!/HOLD Giant's Belt/i.test(all), `no HOLD belt: ${all}`);
  });

  it("O. Completes soonest — worn cloak + bench vest → PLACE Gargoyle and combines", () => {
    const g = state.emptyGear();
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.seraphine = [{ kind: "item", id: "shojin" }, null, null];
    g.kobuko = [{ kind: "comp", id: "cloak" }, null, null];
    const s = st({
      stage: "2-1",
      level: "3",
      gold: "0",
      hp: "100",
      reforger: "0",
      stars: { ziggs: 1, seraphine: 1, kobuko: 1 },
      comps: { vest: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 1 },
        { id: "seraphine", pos: [3, 6], stars: 1 }
      ]
    });
    const texts = actionTexts(actionsFor(s));
    const all = texts.join(" | ");
    assert.ok(
      texts.some((t) => /PLACE Chain Vest on Kobuko \(for Gargoyle Stoneplate\)/i.test(t))
        || texts.some((t) =>
          /COMBINE Chain Vest and Negatron Cloak to make Gargoyle Stoneplate/i.test(t)
          && /Kobuko/i.test(t)),
      `expected PLACE or COMBINE vest→Gargoyle on Kobuko, got: ${all}`
    );
    assert.ok(
      texts.some((t) => /COMBINE/i.test(t) && /Gargoyle Stoneplate/i.test(t) && /Kobuko/i.test(t)),
      `expected combine Gargoyle on Kobuko, got: ${all}`
    );
    assert.ok(!/HOLD Chain Vest/i.test(all), `no HOLD vest: ${all}`);
  });

  it("P. Kobuko full — HOLD Chain Vest; never on Lulu/Garen/Swain", () => {
    const g = state.emptyGear();
    g.kobuko = [
      { kind: "item", id: "warmog" },
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "gargoyle" }
    ];
    g.ziggs = [
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" }
    ];
    const s = st({
      stage: "4-2",
      level: "7",
      gold: "40",
      hp: "60",
      reforger: "0",
      stars: { ziggs: 2, kobuko: 2, lulu: 2, garen: 1, swain: 1 },
      comps: { vest: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "swain", pos: [0, 4], stars: 1 },
        { id: "garen", pos: [0, 2], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 }
      ]
    });
    const texts = actionTexts(actionsFor(s));
    const all = texts.join(" | ");
    assert.ok(/HOLD Chain Vest on bench/i.test(all), `expected HOLD Chain Vest, got: ${all}`);
    assert.ok(!/PLACE Chain Vest on (Lulu|Garen|Swain)/i.test(all), all);
  });

  it("Q. Kobuko off board — HOLD Chain Vest (not Ziggs/Seraphine)", () => {
    const g = state.emptyGear();
    g.ziggs = [null, null, null];
    g.seraphine = [{ kind: "item", id: "shojin" }, null, null];
    const s = st({
      stage: "2-1",
      level: "3",
      gold: "0",
      hp: "100",
      reforger: "0",
      stars: { ziggs: 1, seraphine: 1 },
      comps: { vest: 1 },
      gear: g,
      placed: [
        { id: "ziggs", pos: [3, 0], stars: 1 },
        { id: "seraphine", pos: [3, 6], stars: 1 }
      ]
    });
    const texts = actionTexts(actionsFor(s));
    const all = texts.join(" | ");
    assert.ok(/HOLD Chain Vest on bench/i.test(all), `expected HOLD Chain Vest, got: ${all}`);
    assert.ok(!/PLACE Chain Vest on (Ziggs|Seraphine)/i.test(all), all);
  });

  it("R. Consistency — no component in both STRATEGY HOLD and ACTIONS PLACE", () => {
    const states: { label: string; s: CoachState }[] = [
      { label: "L", s: caseLBoard("vest") },
      { label: "M", s: caseLBoard("cloak") },
      { label: "N", s: caseLBoard("belt") },
      { label: "A", s: caseABoard({ state, st }, "0") },
      { label: "G-full", s: (() => {
        const g = state.emptyGear();
        g.kobuko = [
          { kind: "item", id: "warmog" },
          { kind: "item", id: "gargoyle" },
          { kind: "item", id: "gargoyle" }
        ];
        g.ziggs = [
          { kind: "item", id: "rb" },
          { kind: "item", id: "jg" },
          { kind: "item", id: "flail" }
        ];
        return st({
          stage: "4-2",
          level: "7",
          gold: "40",
          reforger: "0",
          stars: { ziggs: 2, kobuko: 2, swain: 1, garen: 1, lulu: 2 },
          comps: { vest: 1 },
          gear: g,
          placed: [
            { id: "kobuko", pos: [0, 3], stars: 2 },
            { id: "swain", pos: [0, 4], stars: 1 },
            { id: "garen", pos: [0, 2], stars: 1 },
            { id: "ziggs", pos: [3, 0], stars: 2 },
            { id: "lulu", pos: [3, 3], stars: 2 }
          ]
        });
      })() },
      { label: "Q", s: (() => {
        const g = state.emptyGear();
        g.ziggs = [null, null, null];
        g.seraphine = [{ kind: "item", id: "shojin" }, null, null];
        return st({
          stage: "2-1",
          level: "3",
          gold: "0",
          reforger: "0",
          stars: { ziggs: 1, seraphine: 1 },
          comps: { vest: 1 },
          gear: g,
          placed: [
            { id: "ziggs", pos: [3, 0], stars: 1 },
            { id: "seraphine", pos: [3, 6], stars: 1 }
          ]
        });
      })() },
      { label: "O", s: (() => {
        const g = state.emptyGear();
        g.ziggs = [{ kind: "item", id: "rb" }, null, null];
        g.seraphine = [{ kind: "item", id: "shojin" }, null, null];
        g.kobuko = [{ kind: "comp", id: "cloak" }, null, null];
        return st({
          stage: "2-1",
          level: "3",
          gold: "0",
          reforger: "0",
          stars: { ziggs: 1, seraphine: 1, kobuko: 1 },
          comps: { vest: 1 },
          gear: g,
          placed: [
            { id: "kobuko", pos: [0, 3], stars: 1 },
            { id: "ziggs", pos: [3, 0], stars: 1 },
            { id: "seraphine", pos: [3, 6], stars: 1 }
          ]
        });
      })() }
    ];
    states.forEach((row) => {
      assertHoldPlaceConsistent(actionTexts(actionsFor(row.s)), row.label);
    });
  });

  it("S. Other strategies untouched — ACTIONS snapshot identical", () => {
    const again = [
      {
        label: "ionic",
        texts: snapOther("set19", "ionic", {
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
        })
      },
      {
        label: "jhin",
        texts: snapOther("set19", "jhin", {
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
        })
      },
      {
        label: "eclipse",
        texts: snapOther("set18", "eclipse", {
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
      }
    ];
    const j = (x: unknown): unknown => JSON.parse(JSON.stringify(x));
    again.forEach((row, i) => {
      assert.deepEqual(j(row.texts), j(OTHER_ACTIONS_SNAPSHOT[i].texts), row.label);
    });
    activate();
    const set19 = sets.activeSet();
    assert.ok(set19 && set19.id === "set19");
    assert.equal(set19!.strategies[0].id, "hyperpop-reroll");
  });

  /** Bug board: Seraphine 2 items, Tristana 1, bench Tear, Reforger 0. */
  function caseTBoard(over?: Partial<CoachState>): CoachState {
    const g = state.emptyGear();
    g.seraphine = [{ kind: "item", id: "shojin" }, { kind: "item", id: "morello" }, null];
    g.tristana = [{ kind: "item", id: "ie" }, null, null];
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.kobuko = [{ kind: "item", id: "warmog" }, null, null];
    return st(Object.assign({
      stage: "3-3",
      level: "5",
      gold: "51",
      hp: "60",
      reforger: "0",
      stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2, lulu: 1 },
      comps: { tear: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 1 }
      ]
    }, over || {}));
  }

  function firstPlaceOrMove(actions: SuggestedAction[]): SuggestedAction | null {
    return actions.find((a) => {
      if (a.place && (a
        .place
        .comp || a
        .place
        .loot != null))
        return true;

      if (a.move && a
        .move
        .kind === "item")
        return true;

      const t = String(a.text || "");
      return /^PLACE\b/.test(t) || /^MOVE .+ off .+ onto /.test(t);
    }) || null;
  }

  function applyPlaceOrMove(s: CoachState, a: SuggestedAction): CoachState {
    const next = JSON.parse(JSON.stringify(s)) as CoachState;

    if (a.place) {
      const { comp, unit, from, loot } = a.place;
      const compId = comp || (loot != null && next.loot && next.loot[loot]
        ? next.loot[loot]!.id
        : "");
      if (!compId || !unit)
        return next;

      if (from) {
        const src = next.gear[from] || [null, null, null];
        const si = src.findIndex((e) => e && e.kind === "comp" && e.id === compId);
        const dest = next.gear[unit] || [null, null, null];
        const di = dest.findIndex((e) => !e);

        if (si >= 0 && di >= 0) {
          dest[di] = src[si];
          src[si] = null;
          next.gear[from] = src;
          next.gear[unit] = dest;
        }

        return next;
      }

      if (loot != null && next.loot) {
        const eq = next.loot[loot];
        const dest = next.gear[unit] || [null, null, null];
        const di = dest.findIndex((e) => !e);

        if (eq && di >= 0) {
          dest[di] = { kind: eq.kind, id: eq.id };
          next.loot[loot] = null;
          next.gear[unit] = dest;
        }

        return next;
      }

      if ((next.comps[compId] || 0) > 0) {
        next.comps[compId] = (next.comps[compId] || 0) - 1;
        const dest = next.gear[unit] || [null, null, null];
        const di = dest.findIndex((e) => !e);

        if (di >= 0) {
          dest[di] = { kind: "comp", id: compId };
          next.gear[unit] = dest;
        }

      }

      return next;
    }

    if (a.move && a
      .move
      .kind === "item") {
      const { from, to, item } = a.move;
      const src = next.gear[from] || [null, null, null];
      const si = src.findIndex((e) => e && e.id === item);
      if (si < 0)
        return next;

      const eq = src[si];
      src[si] = null;
      next.gear[from] = src;

      if (to && eq) {
        const dest = next.gear[to] || [null, null, null];
        const di = dest.findIndex((e) => !e);

        if (di >= 0) {
          dest[di] = eq;
          next.gear[to] = dest;
        }

      }

    }

    return next;
  }

  function boardFingerprint(s: CoachState): string {
    const gear = Object
      .keys(s.gear || {})
      .sort()
      .map((id) => {
      const row = (s.gear[id] || [])
        .map((e) => (e
        ? `${e.kind}:${e.id}`
        : "-"))
        .join(",");
      return `${id}=[${row}]`;
    });
    const comps = Object
      .keys(s.comps || {})
      .sort()
      .map((c) => `${c}:${s.comps[c] || 0}`);
    return `${gear.join(";")  }|${  comps.join(",")}`;
  }

  it("T. Regression — PLACE Tear on Kobuko for Spirit Visage; after apply, no Tear MOVE", () => {
    let s = caseTBoard();
    const first = actionsFor(s);
    const texts = actionTexts(first);
    assert.ok(
      texts.some((t) => /PLACE Tear of the Goddess on Kobuko \(for Spirit Visage\)/i.test(t)),
      `expected PLACE Tear on Kobuko for Spirit Visage, got: ${texts.join(" | ")}`
    );
    const act = firstPlaceOrMove(first);
    assert.ok(act, `expected a PLACE action, got: ${texts.join(" | ")}`);
    s = applyPlaceOrMove(s, act!);
    const again = actionTexts(actionsFor(s));
    const all = again.join(" | ");
    assert.ok(
      !again.some((t) => /Tear of the Goddess/i.test(t) && (/MOVE .+ off /i.test(t) || /from=/i.test(t) || /PLACE Tear .+ on (Tristana|Seraphine)/i.test(t))),
      `no Tear move after PLACE, got: ${all}`
    );
    assert.ok(!/PLACE Tear of the Goddess on (Tristana|Seraphine)/i.test(all), all);
  });

  it("U. Reforger 0 — Tear on Tristana stays (no MOVE to Seraphine)", () => {
    const g = state.emptyGear();
    g.seraphine = [{ kind: "item", id: "shojin" }, { kind: "item", id: "morello" }, null];
    g.tristana = [{ kind: "item", id: "ie" }, { kind: "comp", id: "tear" }, null];
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.kobuko = [{ kind: "item", id: "warmog" }, null, null];
    const s = st({
      stage: "3-3",
      level: "5",
      gold: "51",
      hp: "60",
      reforger: "0",
      stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2 },
      comps: {},
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 }
      ]
    });
    const all = blob(actionsFor(s));
    assert.ok(!/MOVE Tear of the Goddess off Tristana/i.test(all), `no MOVE, got: ${all}`);
    assert.ok(!/PLACE Tear of the Goddess on Seraphine/i.test(all), `no disguised PLACE-from, got: ${all}`);
  });

  it("V. Reforger 1 — one MOVE Tristana→Kobuko for Spirit Visage; no reverse", () => {
    const g = state.emptyGear();
    g.seraphine = [{ kind: "item", id: "shojin" }, { kind: "item", id: "morello" }, null];
    g.tristana = [{ kind: "item", id: "ie" }, { kind: "comp", id: "tear" }, null];
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.kobuko = [{ kind: "item", id: "warmog" }, null, null];
    let s = st({
      stage: "3-3",
      level: "5",
      gold: "51",
      hp: "60",
      reforger: "1",
      stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2 },
      comps: {},
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "seraphine", pos: [3, 6], stars: 2 },
        { id: "tristana", pos: [3, 5], stars: 2 }
      ]
    });
    const first = actionsFor(s);
    const moves = actionTexts(first).filter((t) => /MOVE Tear of the Goddess off /i.test(t));
    assert.ok(moves.length <= 1, `at most one Tear MOVE, got: ${moves.join(" | ")}`);
    assert.ok(
      moves.some((t) => /MOVE Tear of the Goddess off Tristana onto Kobuko/i.test(t)),
      `expected Tristana→Kobuko, got: ${actionTexts(first).join(" | ")}`
    );
    const act = firstPlaceOrMove(first);
    assert.ok(act);
    s = applyPlaceOrMove(s, act!);
    const again = blob(actionsFor(s));
    assert.ok(!/MOVE Tear of the Goddess off Kobuko/i.test(again), `no reverse, got: ${again}`);
  });

  it("W. Convergence — apply first PLACE/MOVE up to 10 times; no cycles", () => {
    const boards: CoachState[] = [
      caseTBoard(),
      caseTBoard({ reforger: "1" }),
      caseLBoard("vest"),
      caseLBoard("cloak"),
      caseABoard({ state, st }, "0"),
      caseABoard({ state, st }, "1"),
      (() => {
        const g = state.emptyGear();
        g.seraphine = [{ kind: "item", id: "shojin" }, { kind: "item", id: "morello" }, null];
        g.tristana = [{ kind: "item", id: "ie" }, { kind: "comp", id: "tear" }, null];
        return st({
          stage: "3-3",
          level: "5",
          gold: "40",
          reforger: "1",
          stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2 },
          gear: g,
          placed: [
            { id: "kobuko", pos: [0, 3], stars: 2 },
            { id: "ziggs", pos: [3, 0], stars: 2 },
            { id: "seraphine", pos: [3, 6], stars: 2 },
            { id: "tristana", pos: [3, 5], stars: 2 }
          ]
        });
      })()
    ];
    boards.forEach((base, bi) => {
      let s = JSON.parse(JSON.stringify(base)) as CoachState;
      const seen = new Set<string>();
      seen.add(boardFingerprint(s));
      let settled = false;
      for (let step = 0; step < 10; step++) {
        const acts = actionsFor(s);
        const act = firstPlaceOrMove(acts);

        if (!act) {
          settled = true;
          break;
        }

        s = applyPlaceOrMove(s, act);
        const fp = boardFingerprint(s);
        assert.ok(!seen.has(fp), `board ${bi} cycle at step ${step}: ${actionTexts(acts).join(" | ")}`);
        seen.add(fp);
      }
      assert.ok(settled, `board ${bi} did not settle within 10 PLACE/MOVE steps`);
    });
  });

  it("X. Determinism — same ACTIONS 20× including shuffled placed", () => {
    const base = caseTBoard();
    const baseline = actionTexts(actionsFor(base));
    for (let i = 0; i < 20; i++) {
      const s = JSON.parse(JSON.stringify(base)) as CoachState;
      // Fisher–Yates shuffle of placed array (iteration order must not affect output).
      for (let j = s
        .placed
        .length - 1; j > 0; j--) {
        const k = (i * 17 + j * 3) % (j + 1);
        const tmp = s.placed[j];
        s.placed[j] = s.placed[k];
        s.placed[k] = tmp;
      }
      assert.deepEqual(actionTexts(actionsFor(s)), baseline, `shuffle iter ${i}`);
    }
  });

  it("Y. Other strategies untouched — ACTIONS snapshot identical", () => {
    const again = [
      {
        label: "ionic",
        texts: snapOther("set19", "ionic", {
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
        })
      },
      {
        label: "jhin",
        texts: snapOther("set19", "jhin", {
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
        })
      },
      {
        label: "eclipse",
        texts: snapOther("set18", "eclipse", {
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
      }
    ];
    const j = (x: unknown): unknown => JSON.parse(JSON.stringify(x));
    again.forEach((row, i) => {
      assert.deepEqual(j(row.texts), j(OTHER_ACTIONS_SNAPSHOT[i].texts), row.label);
    });
    activate();
  });

  /** Stage 5-3 bug board: Ziggs full BiS, Teemo empty, Reforger N. */
  function caseZBoard(reforger: string, over?: Partial<CoachState>): CoachState {
    const g = state.emptyGear();
    g.ziggs = [
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" },
      { kind: "item", id: "rb" }
    ];
    g.teemo = [null, null, null];
    g.kobuko = [
      { kind: "item", id: "warmog" },
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "gargoyle" }
    ];
    return st(Object.assign({
      stage: "5-3",
      level: "7",
      gold: "44",
      hp: "56",
      reforger,
      stars: { ziggs: 2, teemo: 1, kobuko: 2 },
      comps: {},
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 1 }
      ]
    }, over || {}));
  }

  it("Z1. Bug state Reforger 2 — no MOVE off Ziggs; no JG/Flail MOVE text", () => {
    const texts = actionTexts(actionsFor(caseZBoard("2")));
    const moves = moveLines(texts);
    assert.ok(!moves.some((t) => /off Ziggs/i.test(t)), `no MOVE off Ziggs, got: ${moves.join(" | ")}`);
    assert.ok(
      !texts.some((t) => /MOVE .+Jeweled Gauntlet/i.test(t) || /MOVE .+Striker's Flail/i.test(t)),
      `no JG/Flail MOVE, got: ${texts.join(" | ")}`
    );
  });

  it("Z2. Same bug state Reforger 5 — still no MOVE off Ziggs", () => {
    const texts = actionTexts(actionsFor(caseZBoard("5")));
    const moves = moveLines(texts);
    assert.ok(!moves.some((t) => /off Ziggs/i.test(t)), `no MOVE off Ziggs, got: ${moves.join(" | ")}`);
    assert.ok(
      !texts.some((t) => /MOVE .+Jeweled Gauntlet/i.test(t) || /MOVE .+Striker's Flail/i.test(t)),
      `no JG/Flail MOVE, got: ${texts.join(" | ")}`
    );
  });

  it("Z3. JG on Lulu, Teemo empty, Reforger 1 — MOVE JG Lulu→Teemo", () => {
    const g = state.emptyGear();
    g.lulu = [{ kind: "item", id: "jg" }, null, null];
    g.teemo = [null, null, null];
    // Ziggs already full BiS (incl. JG) so Lulu's spare JG routes to Teemo, not Ziggs.
    g.ziggs = [
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" },
      { kind: "item", id: "rb" }
    ];
    g.kobuko = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "gargoyle" }];
    const s = st({
      stage: "5-3",
      level: "7",
      gold: "44",
      hp: "56",
      reforger: "1",
      stars: { ziggs: 2, teemo: 1, kobuko: 2, lulu: 2 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 1 },
        { id: "lulu", pos: [3, 3], stars: 2 }
      ]
    });
    const moves = moveLines(actionTexts(actionsFor(s)));
    assert.ok(
      moves.some((t) => /MOVE Jeweled Gauntlet off Lulu onto Teemo/i.test(t)),
      `expected JG Lulu→Teemo, got: ${moves.join(" | ")}`
    );
  });

  it("Z4. JG on Seraphine (not her BiS), Teemo empty, Reforger 1 — MOVE onto Teemo", () => {
    const g = state.emptyGear();
    g.seraphine = [{ kind: "item", id: "jg" }, { kind: "item", id: "shojin" }, null];
    g.teemo = [null, null, null];
    g.ziggs = [
      { kind: "item", id: "jg" },
      { kind: "item", id: "flail" },
      { kind: "item", id: "rb" }
    ];
    g.kobuko = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "gargoyle" }];
    const s = st({
      stage: "5-3",
      level: "7",
      gold: "44",
      hp: "56",
      reforger: "1",
      stars: { ziggs: 2, teemo: 1, kobuko: 2, seraphine: 2 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "teemo", pos: [3, 1], stars: 1 },
        { id: "seraphine", pos: [3, 6], stars: 2 }
      ]
    });
    const moves = moveLines(actionTexts(actionsFor(s)));
    assert.ok(
      moves.some((t) => /MOVE Jeweled Gauntlet off Seraphine onto Teemo/i.test(t)),
      `expected JG Seraphine→Teemo, got: ${moves.join(" | ")}`
    );
  });

  it("Z5. Teemo on board — no action text contains \"when he arrives\"", () => {
    const texts = actionTexts(actionsFor(caseZBoard("2")));
    assert.ok(
      !texts.some((t) => /when he arrives/i.test(t)),
      `no "when he arrives" with Teemo owned, got: ${texts.join(" | ")}`
    );
  });

  it("Z6. Convergence from bug state — nothing leaves Ziggs; no item moves twice", () => {
    let s = JSON.parse(JSON.stringify(caseZBoard("5"))) as CoachState;
    const ziggsBefore = (s
      .gear
      .ziggs || [])
      .filter((e) => e && e.kind === "item")
      .map((e) => e!.id)
      .sort()
      .join(",");
    const movedKeys = new Set<string>();
    const movedItems = new Set<string>();
    let settled = false;
    for (let step = 0; step < 12 && !settled; step++) {
      const acts = actionsFor(s);
      const act = acts.find((a) => a.move && a
        .move
        .kind === "item" && !!(a.move as { to?: string | null }).to);

      if (!act || !act.move || act
        .move
        .kind !== "item") {
        settled = true;
        break;
      }

      const mv = act.move;
      assert.notEqual(mv.from, "ziggs", `step ${step}: item left Ziggs (${mv.item} → ${mv.to})`);
      const key = `${mv.item}:${mv.from}->${mv.to}`;
      assert.ok(!movedKeys.has(key), `item moved twice: ${key}`);
      assert.ok(!movedItems.has(mv.item), `same item id moved again: ${mv.item}`);
      movedKeys.add(key);
      movedItems.add(mv.item);
      s = applyPlaceOrMove(s, act);
    }
    assert.ok(settled, "did not settle");
    const ziggsAfter = (s
      .gear
      .ziggs || [])
      .filter((e) => e && e.kind === "item")
      .map((e) => e!.id)
      .sort()
      .join(",");
    assert.equal(ziggsAfter, ziggsBefore, "Ziggs items unchanged");
  });

  /** Hyperpop board at 2-3: Ziggs wears `ziggs`, Kobuko is owned + fielded with `kobuko` gear. */
  function tankOnCarryBoard(ziggs: Array<[string, "item" | "comp"] | null>, reforger: string, kobuko?: Array<[string, "item" | "comp"] | null>): CoachState {
    const g = state.emptyGear();
    g.ziggs = ziggs.map((e) => e
      ? { kind: e[1], id: e[0] }
      : null) as never;
    g.kobuko = (kobuko || [null, null, null]).map((e) => e
      ? { kind: e[1], id: e[0] }
      : null) as never;
    return st({
      stage: "2-3",
      level: "3",
      gold: "0",
      hp: "89",
      reforger,
      stars: { ziggs: 1, kobuko: 1, seraphine: 1 },
      gear: g,
      placed: [
        { id: "kobuko", pos: [0, 3], stars: 1 },
        { id: "ziggs", pos: [3, 0], stars: 1 },
        { id: "seraphine", pos: [3, 6], stars: 1 }
      ]
    });
  }

  function itemMove(a: SuggestedAction): { from: string; to: string | null; item: string } | null {
    const m = a.move;
    return m && m.kind === "item"
      ? m
      : null;
  }

  function tankMoves(actions: SuggestedAction[]): SuggestedAction[] {
    return actions.filter((a) => /^MOVE .+ off Ziggs onto Kobuko/.test(a.text));
  }

  it("T1. Reforger 0 — tank items on Ziggs: told to move them onto Kobuko (no clickable move, no reforger spent)", () => {
    const s = tankOnCarryBoard([["visage", "item"], ["warmog", "item"], ["rb", "item"]], "0");
    const acts = actionsFor(s);
    const moves = tankMoves(acts);
    assert.deepEqual(
      JSON.parse(JSON.stringify(moves.map((a) => a.text))),
      ["MOVE Spirit Visage off Ziggs onto Kobuko", "MOVE Warmog's Armor off Ziggs onto Kobuko"]
    );
    moves.forEach((a) => {
      assert.equal(a.move, null, "nothing to click without a Reforger");
      assert.match(String(a.why), /needs a Reforger, you have 0/);
    });
    assert.ok(!acts.some((a) => /Rageblade/.test(a.text) && /^MOVE/.test(a.text)), "Ziggs keeps his damage item");
  });

  it("T2. Reforger 1 — one clickable MOVE; the other tank item says it needs another Reforger", () => {
    const s = tankOnCarryBoard([["visage", "item"], ["warmog", "item"], ["rb", "item"]], "1");
    const moves = tankMoves(actionsFor(s));
    assert.equal(moves.length, 2);
    const clickable = moves.filter((a) => a.move);
    const waiting = moves.filter((a) => !a.move);
    assert.equal(clickable.length, 1, moves.map((a) => a.text).join(" | "));
    assert.equal(waiting.length, 1);
    assert.match(String(waiting[0].why), /needs another Reforger/);
    assert.notEqual(clickable[0].text, waiting[0].text);
  });

  it("T3. Reforger 2 — both tank items get a clickable MOVE onto Kobuko", () => {
    const s = tankOnCarryBoard([["gargoyle", "item"], ["warmog", "item"], null], "2");
    const moves = tankMoves(actionsFor(s));
    assert.equal(moves.length, 2);
    moves.forEach((a) => {
      const m = itemMove(a);
      assert.ok(m && m.from === "ziggs" && m.to === "kobuko", a.text);
    });
  });

  it("T4. No advice when Kobuko is full, not owned, or the item is already on Kobuko", () => {
    const full = tankOnCarryBoard(
      [["warmog", "item"], null, null],
      "0",
      [["visage", "item"], ["gargoyle", "item"], ["gargoyle", "item"]]
    );
    assert.equal(tankMoves(actionsFor(full)).length, 0);

    const noKobuko = tankOnCarryBoard([["warmog", "item"], null, null], "0");
    noKobuko
      .stars
      .kobuko = 0;
    noKobuko.placed = noKobuko
      .placed
      .filter((p) => p.id !== "kobuko");
    assert.equal(tankMoves(actionsFor(noKobuko)).length, 0);

    const onKobuko = tankOnCarryBoard([["rb", "item"], null, null], "2", [["warmog", "item"], null, null]);
    assert.ok(!actionsFor(onKobuko).some((a) => /^MOVE .+ off Kobuko/.test(a.text)), "tank items stay on Kobuko");
  });

  it("T5. Applying the tank MOVEs settles: Kobuko ends with the tank items, Ziggs keeps his damage item, nothing moves back", () => {
    let s = tankOnCarryBoard([["gargoyle", "item"], ["warmog", "item"], ["rb", "item"]], "3");
    const seen = new Set<string>();
    for (let step = 0; step < 8; step++) {
      const act = actionsFor(s).find((a) => !!itemMove(a));
      const m = act
        ? itemMove(act)
        : null;
      if (!act || !m)
        break;

      const key = `${m.item}:${m.from}->${m.to}`;
      assert.ok(!seen.has(key), `moved twice: ${key}`);
      assert.notEqual(m.from, "kobuko", `moved back off Kobuko: ${key}`);
      seen.add(key);
      s = applyPlaceOrMove(s, act);
    }    const ids = (u: string): string[] => (s.gear[u] || [])
      .filter((e) => e && e.kind === "item")
      .map((e) => e!.id)
      .sort();
    assert.deepEqual(JSON.parse(JSON.stringify(ids("kobuko"))), ["gargoyle", "warmog"]);
    assert.deepEqual(JSON.parse(JSON.stringify(ids("ziggs"))), ["rb"]);
  });
});
