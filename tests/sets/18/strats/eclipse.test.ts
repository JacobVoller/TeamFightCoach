import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

const c = loadCoach();

class EclipseFixtures {
  ctx: CoachVm;
  state: CoachVm["coach"]["state"];
  sets: CoachVm["coach"]["sets"];
  board: CoachVm["coach"]["board"];
  data: CoachVm["gameData"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.state = ctx
      .coach
      .state;
    this.sets = ctx
      .coach
      .sets;
    this.board = ctx
      .coach
      .board;
    this.data = ctx.gameData;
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

  texts(actions: CoachNote[]): string[] {
    return actions.map((a) => (typeof a === "string"
      ? a
      : a.text || ""));
  }

  posOf(placed: PlacedUnit[], id: string): PosCoord | null {
    const p = placed.find((x) => x.id === id);
    // Copy into this realm — vm-loaded arrays fail deepStrictEqual across contexts.
    return p && p.pos
      ? [p.pos[0], p.pos[1]]
      : null;
  }
}

const fx = new EclipseFixtures(c);

describe("set18-eclipse", () => {
  const strat = () => {
    c
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    return c
      .coach
      .sets
      .activeStrategy();
  };

  it("nests Eclipse strategy under Set 18", () => {
    const set18 = c
      .coach
      .sets
      .findSet("set18");
    assert.ok(set18);
    assert.equal(set18.id, "set18");
    assert.equal(set18.number, 18);
    const ids = c
      .coach
      .sets
      .strategiesForSet("set18")
      .map((s) => s.id);
    assert.deepEqual(JSON.parse(JSON.stringify(ids)), ["eclipse", "teemo"]);
    assert.equal(ids[0], "eclipse");
    const legacy = c
      .coach
      .sets
      .resolveSetAndStrategy("", "set18-eclipse");
    assert.equal(legacy.set, "set18");
    assert.equal(legacy.strategy, "eclipse");
    c
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    assert.equal(c
      .coach
      .sets
      .activeSet()
      .id, "set18");
    assert.equal(c
      .coach
      .sets
      .activeStrategy()
      .id, "eclipse");
    assert.equal(c
      .coach
      .sets
      .activeStrategy()
      .name, "Eclipse");
  });

  it("strategy owns saveLine / buyXpLine (not game globals)", () => {
    const s = strat();
    assert.equal(typeof s.saveLine, "function");
    assert.equal(typeof s.buyXpLine, "function");
    assert.equal(typeof c.saveLine, "undefined");
    assert.equal(typeof c.buyXpLine, "undefined");
  });

  it("saveLine caps SAVE targets at 50 (interest max); never SAVE-to-72", () => {
    const s = strat();
    assert.equal(s.saveLine(0, 72), "SAVE to 50 gold.");
    assert.equal(s.saveLine(20, 100), "SAVE to 50 gold.");
    assert.equal(s.saveLine(0, 40), "SAVE to 40 gold.");
    assert.equal(s.saveLine(50, 72), null);
    assert.equal(s.saveLine(0, 0), null);
  });

  it("buyXpLine skips SAVE when interestDisabled", () => {
    const s = strat();
    const base = { level: "6", xp: "13", gold: "0" };
    const withInterest = s.buyXpLine!(Object.assign({}, base, { interestDisabled: false }) as CoachState, 8)!;
    assert.match(withInterest, /^SAVE to (\d+) gold/);
    const m = withInterest.match(/SAVE to (\d+) gold/);
    assert.ok(m && Number(m[1]) <= 50, `interest SAVE must be <= 50, got: ${withInterest}`);

    const noInterest = s.buyXpLine!(Object.assign({}, base, { interestDisabled: true }) as CoachState, 8)!;
    assert.match(noInterest, /^BUY XP to level 8/);
    assert.doesNotMatch(noInterest, /^SAVE\b/);
  });

  it("buyXpLine gold cost drops when cheapLevels is on", () => {
    const s = strat();
    // Level 3 → 4: normal 6 XP → 8 gold; cheap 4 XP → 4 gold.
    const normal = s.buyXpLine!(
      fx.st({ level: "3", xp: "0", gold: "50", interestDisabled: true, cheapLevels: false }),
      4
    )!;
    const cheap = s.buyXpLine!(
      fx.st({ level: "3", xp: "0", gold: "50", interestDisabled: true, cheapLevels: true }),
      4
    )!;
    assert.match(normal, /BUY XP to level 4 \(8 gold\)/);
    assert.match(cheap, /BUY XP to level 4 \(4 gold\)/);
  });

  it("ROLL prefers STAR3 with extras near 3★ and labels (1 away)", () => {
    // Kayle is first in STAR3 but has 0 extras; Sejuani 2★ + 5 extras is one shop hit from gold.
    const s = fx.st({
      level: "6", gold: "60", hp: "80", stage: "3-5", players: "8",
      interestDisabled: false,
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, shen: 2 },
      extras: { kayle: 0, sejuani: 5 },
      comps: { spatula: 1, tear: 1 },
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "ROLL");
    const roll = (focus.reasons || []).find((r) => /^ROLL\b/.test(String(r)));
    assert.ok(roll, `expected a ROLL reason, got: ${(focus.reasons || []).join(" | ")}`);
    assert.match(String(roll), /Sejuani 3 \(1 away\)/);
    assert.doesNotMatch(String(roll), /^ROLL for Kayle/);
  });

  it("4-1 with 2 Lunar, no emblem, no spat+tear, level 7: LEVEL to 8 for Alune, do not roll at 7", () => {
    const s = fx.st({
      level: "7", gold: "50", stage: "4-1",
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, shen: 2, diana: 2, aphelios: 1 },
      comps: { spatula: 0, tear: 0 },
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "LEVEL");
    assert.equal(focus.eclipse, true); // still on the Eclipse plan, hunting Alune
    const blob = (focus.reasons || []).join(" ");
    assert.match(blob, /8/);
    assert.match(blob, /Alune|Lunar/i);
    assert.doesNotMatch(blob, /PIVOT off Eclipse/i);
    assert.doesNotMatch((focus.reasons || [])[0] || "", /^ROLL\b/);
  });

  it("with interest enabled, SAVE target never exceeds 50 (Alune XP path)", () => {
    // Level 6 / 13 XP → 8 costs 72 gold; must bank to interest cap 50, never SAVE-to-72
    const s = fx.st({
      level: "6", xp: "13", gold: "0", hp: "61", stage: "4-3",
      interestDisabled: false,
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, shen: 2, diana: 2, aphelios: 1 },
      comps: { spatula: 0, tear: 0 },
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    const blob = (focus.reasons || []).join(" | ");
    const saves = (focus.reasons || []).filter((r) => /^SAVE\b/.test(String(r)));
    assert.ok(saves.length, `expected a SAVE line when interest is on and gold is short: ${  blob}`);
    for (const line of saves) {
      const m = String(line).match(/SAVE to (\d+) gold/);
      assert.ok(m, `SAVE line should include a gold target: ${  line}`);
      assert.ok(Number(m[1]) <= 50, `SAVE target must be <= 50, got ${  m[1]  } in ${  line}`);
    }
    assert.doesNotMatch(blob, /SAVE to 72/);
  });

  it("with interest disabled, no SAVE-to-N interest/bank line (especially not 72)", () => {
    const s = fx.st({
      level: "6", xp: "13", gold: "0", hp: "61", stage: "4-3",
      interestDisabled: true,
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, shen: 2, diana: 2, aphelios: 1 },
      comps: { spatula: 0, tear: 0 },
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    const blob = (focus.reasons || []).join(" | ");
    assert.doesNotMatch(blob, /SAVE to \d+/);
    assert.doesNotMatch(blob, /SAVE to 72/);
    // Still advise buying XP toward Alune / level 8
    assert.match(blob, /BUY XP|level 8|Alune/i);
  });

  it("Rageblade / bow+rod goes to Kayle, never Aphelios; JG/Deathcap never Alune", () => {
    const s = fx.st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, aphelios: 2, alune: 1, varus: 2, sejuani: 2 },
      comps: { bow: 1, rod: 2, gloves: 1 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "aphelios", pos: [3, 5], stars: 2 },
        { id: "alune", pos: [2, 6], stars: 1 },
        { id: "varus", pos: [2, 5], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
      ],
    });
    const built = c
      .coach
      .sets
      .suggestBuilds(s, c.coach.state.eclOf(s));
    const rb = built
      .builds
      .filter((b) => b.item && b
      .item
      .id === "rb");
    assert.ok(rb.length, "should suggest Rageblade");
    assert.equal(rb[0].unit, "kayle");
    assert.ok(!built
      .builds
      .some((b) => b.unit === "aphelios" && b.item && b
      .item
      .id === "rb"));
    assert.ok(!built
      .builds
      .some((b) => b.unit === "alune" && b.item && (b
      .item
      .id === "jg" || b
      .item
      .id === "dcap")));
    const dest = c
      .coach
      .sets
      .itemDest(c
      .gameData
      .ITEM
      .rb, null, s, c.coach.state.eclOf(s), {});
    assert.equal(dest, "kayle");
  });

  it("moves carry items off Aphelios / Diana / Alune onto Kayle", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.aphelios = [{ kind: "item", id: "rb" }, null, null];
    const s = fx.st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, aphelios: 2, sejuani: 2, varus: 2 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "aphelios", pos: [3, 5], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
      ],
    });
    const notes = c
      .coach
      .sets
      .itemNotes(s)
      .map((n) => (typeof n === "string"
      ? n
      : n.text))
      .join(" ");
    assert.match(notes, /MOVE /);
    assert.match(notes, /Rageblade|Guinsoo/i);
    assert.match(notes, /Aphelios/);
    assert.match(notes, /Kayle/);
  });

  it("moves tank items onto Sejuani before further Varus items when she has empty slots", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.shen = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, null];
    const s = fx.st({
      level: "7", stage: "4-1",
      stars: { kayle: 3, sejuani: 2, shen: 2, varus: 2 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "shen", pos: [0, 4], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
      ],
    });
    const notes = c
      .coach
      .sets
      .itemNotes(s)
      .map((n) => (typeof n === "string"
      ? n
      : n.text))
      .join(" ");
    assert.match(notes, /Sejuani/);
    assert.match(notes, /Shen|tank/i);
  });

  it("level 7 full roster: suggested board keeps Kayle, Varus, Sejuani; does not bench Varus for Aphelios/Alune/Diana", () => {
    const s = fx.st({
      level: "7", stage: "4-2",
      stars: { kayle: 2, varus: 2, sejuani: 2, leona: 2, shen: 2, amumu: 1, diana: 2, aphelios: 1, alune: 1 },
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    const ids = placed.map((p) => p.id);
    assert.ok(ids.includes("kayle"));
    assert.ok(ids.includes("varus"));
    assert.ok(ids.includes("sejuani"));
    assert.equal(placed.length, c.coach.board.boardCap(s)); // 7
  });

  it("level 7 full Eclipse line + lunar emblem path: field Alune/Aphelios (not KEEP Shen); PLAY entries activate Eclipse", () => {
    // Screenshot repro: owns STAR3 + Diana/Aphelios/Alune and spat+tear (or worn emblem),
    // but ECLIPSE_PRIO used to keep Shen/Amumu and bench Lunars — coaching never activated Eclipse.
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.varus = [{ kind: "item", id: "lunar" }, null, null];
    const placed: PlacedUnit[] = [
      { id: "kayle", pos: [3, 6], stars: 3 },
      { id: "sejuani", pos: [0, 3], stars: 2 },
      { id: "leona", pos: [0, 2], stars: 3 },
      { id: "shen", pos: [0, 4], stars: 2 },
      { id: "varus", pos: [2, 6], stars: 2 },
      { id: "diana", pos: [0, 5], stars: 3 },
      { id: "amumu", pos: [0, 1], stars: 1 },
    ];
    const s = fx.st({
      level: "7", gold: "0", hp: "9", stage: "5-5", xp: "2",
      stars: {
        kayle: 3, sejuani: 2, leona: 3, shen: 2, varus: 2, amumu: 1,
        diana: 3, aphelios: 2, alune: 2,
      },
      comps: { spatula: 1, tear: 1 },
      gear,
      placed,
    });
    assert.equal(c.coach.sets.hasLunarEmblem(s), true);
    assert.equal(c.coach.sets.eclipsePlan(
      c.coach.state.ownedIds(s.stars), s
        .comps
        .spatula, s
        .comps
        .tear, s.stage, true
    ), true);

    const ideal = c
      .coach
      .sets
      .suggestPositions(placed, s);
    const ids = ideal.map((p) => p.id);
    assert.ok(ids.includes("aphelios"), `Aphelios must be fielded for Eclipse, got: ${ids.join(",")}`);
    assert.ok(ids.includes("alune"), `Alune must be fielded for Eclipse, got: ${ids.join(",")}`);
    assert.ok(ids.includes("kayle") && ids.includes("varus"), "keep Kayle/Varus core");
    assert.ok(!ids.includes("shen") || !ids.includes("amumu"),
      "do not KEEP both Shen and Amumu over Lunar activation");
    // Prefer activating Eclipse over parking Shen when cap is tight.
    assert.ok(!ids.includes("shen"), `BENCH Shen for Lunar activation, got: ${ids.join(",")}`);

    const spots = c
      .coach
      .sets
      .placementNotes(placed, s);
    const noteBlob = (spots.notes || []).join(" | ");
    assert.match(noteBlob, /BENCH Shen/i, noteBlob);
    assert.match(noteBlob, /ADD (Aphelios|Alune)/i, noteBlob);

    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.eclipse, true);
    const reasonBlob = (focus.reasons || []).join(" | ");
    const playBlob = (focus.play || [])
      .map((e) => `${e.unit}: ${e.reason}`)
      .join(" | ");
    assert.match(playBlob, /aphelios: .*activates Eclipse/i, playBlob);
    assert.doesNotMatch(reasonBlob, /KEEP Shen/i);

    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, c.coach.sets.itemNotes(s), built);
    const actionBlob = fx
      .texts(actions)
      .join(" | ");
    assert.match(actionBlob, /activates Eclipse|ADD (Aphelios|Alune)|BENCH Shen/i, actionBlob);
  });

  it("before 4-1 while hunting Eclipse: HOLD spatula+tear → Lunar Emblem (icon recipe line)", () => {
    const s = fx.st({
      level: "5", gold: "30", stage: "3-2",
      stars: { kayle: 1, diana: 1 },
      comps: { spatula: 0, tear: 0 },
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.eclipse, null);
    const hold = (focus.reasons || []).find((r) => /^HOLD\b/.test(String(r)));
    assert.ok(hold, `expected a HOLD recipe reason, got: ${  (focus.reasons || []).join(" | ")}`);
    assert.equal(hold, c.holdRecipeLine("spatula", "tear", "lunar"));
    assert.doesNotMatch(hold, /Spatula and Tear of the Goddess for Lunar Emblem/);
  });

  it("before 4-1 with Lunar Emblem already on Varus: no HOLD spatula+tear → Lunar Emblem", () => {
    // Screenshot case: still hunting Eclipse (ecl null) but emblem is already crafted/equipped.
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.varus = [
      { kind: "item", id: "lunar" },
      { kind: "item", id: "rb" },
      { kind: "item", id: "rb" },
    ];
    const s = fx.st({
      level: "5", gold: "43", stage: "3-3",
      stars: { kayle: 1, sejuani: 2, leona: 2, varus: 2, diana: 1 },
      comps: { spatula: 0, tear: 1, bow: 1, sword: 1 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 1 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "leona", pos: [0, 2], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
        { id: "diana", pos: [0, 5], stars: 1 },
      ],
    });
    assert.equal(c.coach.sets.hasLunarEmblem(s), true);
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.eclipse, null);
    const reasonBlob = (focus.reasons || []).join(" | ");
    assert.match(reasonBlob, /KEEP Diana, Aphelios, and Alune/);
    assert.ok(
      !(focus.reasons || []).some((r) => String(r) === c.holdRecipeLine("spatula", "tear", "lunar")),
      `must not HOLD spatula+tear for Lunar when emblem owned, got: ${reasonBlob}`
    );
    // Spatula/tear leftovers must not reserve or place "for Lunar Emblem" once owned.
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    assert.ok(!(built.builds || []).some((b) => b.item && b
      .item
      .id === "lunar"), "must not craft another Lunar Emblem");
    assert.ok(
      !(built.places || []).some((p) => (p.comp === "spatula" || p.comp === "tear") && /Lunar Emblem/i.test(p.why || "")),
      `places must not park spatula/tear for Lunar Emblem, got: ${JSON.stringify(built.places)}`
    );
  });

  it("leftover comps fill SuggestBuildsResult.need and the pickLine; the panel shows GUIDANCE instead of a Need line", () => {
    const s = fx.st({
      level: "7", gold: "40", stage: "4-1",
      stars: { kayle: 2, sejuani: 2, varus: 2, leona: 2 },
      comps: { belt: 1 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "varus", pos: [3, 5], stars: 2 },
        { id: "leona", pos: [0, 4], stars: 2 },
      ],
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    assert.ok(built.pickLine, "expected pickLine for leftover belt");
    assert.match(built.pickLine, /^Need Complete: Giant's Belt/);
    assert.doesNotMatch(built.pickLine, /Need a second component to finish a pair/);
    assert.doesNotMatch(built.pickLine, /, then /);
    assert.ok(built
      .pickLine
      .indexOf("; Pick:") >= 0, built.pickLine);
    // pickLine should match needPairLine(held, picks) for the lexed partner comps.
    const pickChunk = built.pickLine.split("; Pick: ")[1] || "";
    const pickIds: string[] = [];
    for (const t of c.lex(pickChunk)) {
      if (t.kind === "comp")
        pickIds.push(t.id);
    }
    assert.equal(built.pickLine, c.needPairLine(["belt"], pickIds));
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, c.coach.sets.placementNotes(s.placed, s), [], built);
    assert.equal(fx
      .texts(actions)
      .filter((t) => /^Need\b/.test(t))
      .length, 0, "no Need action line any more");
    assert.deepEqual(Array.from(built
      .need
      .held), ["belt"]);
    assert.deepEqual(Array.from(built
      .need
      .picks), pickIds);
    const guide = c
      .guidance
      .decodeGuidance(actions[0].text);
    assert.ok(guide, "GUIDANCE is the first STRATEGY line");
    assert.equal(guide.components[0], pickIds[0], "Complete-first picks lead the Components sub-bullet");
  });

  it("Lunar Emblem goes to Varus; Eclipse is off if the emblem is only on a benched unit", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.varus = [{ kind: "item", id: "lunar" }, null, null];
    const s = fx.st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, sejuani: 2, leona: 2, varus: 2, diana: 2, aphelios: 1 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 3 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "leona", pos: [0, 2], stars: 2 },
        { id: "diana", pos: [0, 5], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 1 },
        // varus owned but not placed — emblem is on the bench
      ],
    });
    assert.equal(c.coach.sets.hasLunarEmblem(s), false);
    const focus = c
      .coach
      .sets
      .decide(s);
    const ecl = (focus.traits || []).find((t) => t.name === "Eclipse");
    assert.ok(ecl);
    assert.equal(ecl.on, false);
  });

  it("prefers Varus over Sejuani for Lunar Emblem — never MOVE off Varus onto Sejuani", () => {
    // Screenshot case: 3★ Varus full (Lunar + combat items), Sejuani has a free slot.
    // Old LUNAR freer treated Sejuani as a "better emblem holder" and stripped Varus.
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.varus = [
      { kind: "item", id: "lunar" },
      { kind: "item", id: "shojin" },
      { kind: "item", id: "rb" },
    ];
    gear.sejuani = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, null];
    gear.kayle = [{ kind: "item", id: "jg" }, { kind: "item", id: "dcap" }, null];
    const s = fx.st({
      level: "7", gold: "0", hp: "41", stage: "4-6",
      stars: { kayle: 2, sejuani: 2, leona: 2, shen: 2, varus: 3, diana: 1, amumu: 2 },
      gear,
      placed: [
        { id: "sejuani", pos: [0, 2], stars: 2 },
        { id: "leona", pos: [0, 3], stars: 2 },
        { id: "shen", pos: [0, 4], stars: 2 },
        { id: "amumu", pos: [0, 1], stars: 2 },
        { id: "diana", pos: [0, 5], stars: 1 },
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 3 },
      ],
    });
    const notes = fx.texts(c.coach.sets.itemNotes(s));
    const blob = notes.join(" | ");
    assert.doesNotMatch(blob, /MOVE Lunar Emblem off Varus onto Sejuani/i, blob);
    assert.doesNotMatch(blob, /MOVE Lunar Emblem off Varus/i, blob);
    const strat = c
      .coach
      .sets
      .activeStrategy();
    assert.equal(strat.relocateDest(s, c
      .ITEM
      .lunar, "varus", true, {}), null);

    // Sejuani holding Lunar with Varus open → MOVE onto Varus (preferred holder).
    const gear2 = c
      .coach
      .state
      .emptyGear();
    gear2.sejuani = [{ kind: "item", id: "lunar" }, { kind: "item", id: "warmog" }, null];
    gear2.varus = [{ kind: "item", id: "shojin" }, null, null];
    const s2 = fx.st({
      level: "7", stage: "4-6",
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, diana: 1 },
      gear: gear2,
      placed: [
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "leona", pos: [0, 2], stars: 2 },
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
        { id: "diana", pos: [0, 5], stars: 1 },
      ],
    });
    const notes2 = fx
      .texts(c.coach.sets.itemNotes(s2))
      .join(" | ");
    assert.match(notes2, /MOVE Lunar Emblem off Sejuani onto Varus/i, notes2);
    assert.equal(c.coach.sets.activeStrategy().relocateDest(s2, c
      .ITEM
      .lunar, "sejuani", true, {}), "varus");
  });

  it("after all STAR3 are 3-star at level 6/7: LEVEL toward 8+, no 'Do not level to 9'", () => {
    const s = fx.st({
      level: "7", gold: "80", stage: "5-1",
      stars: { kayle: 3, sejuani: 3, leona: 3, shen: 3, varus: 3, diana: 2, aphelios: 2 },
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    assert.equal(focus.action, "LEVEL");
    const blob = (focus.reasons || []).join(" ");
    assert.doesNotMatch(blob, /Do not level to 9/);
    assert.doesNotMatch(blob, /Do not buy XP further/);
  });

  it("Recommended Actions order is HP, board, items, craft, econ, later", () => {
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.aphelios = [{ kind: "item", id: "rb" }, null, null];
    const s = fx.st({
      level: "7", gold: "20", hp: "20", stage: "4-1",
      stars: { kayle: 2, sejuani: 2, leona: 1, varus: 2, diana: 2, aphelios: 1 },
      comps: { bow: 1, rod: 1 },
      gear,
      placed: [
        { id: "kayle", pos: [0, 3], stars: 2 }, // carry wrongly on front — board fix
        { id: "sejuani", pos: [3, 3], stars: 2 }, // tank not front
        { id: "leona", pos: [0, 2], stars: 1 },
        { id: "varus", pos: [3, 6], stars: 2 },
        { id: "diana", pos: [0, 5], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 1 },
      ],
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const lines = fx.texts(actions);
    function firstIndex(re: RegExp): number {
      return lines.findIndex((t) => re.test(t));
    }
    const iHp = firstIndex(/Under \d+ HP|spend everything|spend to stabilize/i);
    const iBoard = firstIndex(/MOVE (Kayle|Sejuani)|front row|back row/i);
    const iItem = firstIndex(/MOVE .+ off Aphelios|MOVE .+ onto Kayle|Raw /i);
    const iCraft = firstIndex(/COMBINE |Craft |PLACE /i);
    const iEcon = firstIndex(/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/);
    assert.ok(iHp >= 0 && iBoard >= 0 && iItem >= 0 && iCraft >= 0 && iEcon >= 0, lines.join(" | "));
    assert.ok(iHp < iBoard && iBoard < iItem && iItem < iCraft && iCraft < iEcon, lines.join(" | "));
  });

  it("BUILD Kayle BiS goals are STRATEGY notes, not ACTIONS", () => {
    // Kayle 2★ with gear so itemNotes emits BUILD … for Kayle (missing Rageblade / JG / Deathcap).
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.kayle = [{ kind: "comp", id: "sword" }, null, null];
    const s = fx.st({
      level: "8", gold: "50", stage: "4-2",
      stars: { kayle: 2, sejuani: 2, varus: 2, aphelios: 2, leona: 2 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "varus", pos: [2, 5], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 2 },
        { id: "leona", pos: [0, 4], stars: 2 },
      ],
    });
    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    const noteBlob = mistakes
      .map((n) => (typeof n === "string"
      ? n
      : n.text || ""))
      .join(" | ");
    assert.match(noteBlob, /BUILD .+ for Kayle/);
    assert.match(noteBlob, /Rageblade|Guinsoo/i);
    assert.match(noteBlob, /Jeweled Gauntlet|Deathcap/i);

    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    // Mirror coachView.actionSection: BUILD is STRATEGY, not the ASAP ACTIONS list.
    function lineSection(text: string | undefined): "strategy" | "actions" {
      const t = String(text || "").replace(/^\s+/, "");
      return (/^STRATEGY:/i.test(t))
        ? "strategy"
        : (/^(SAVE|STAY|KEEP|HOLD|PIVOT|PLAY|BUILD)\b/.test(t))
        ? "strategy"
        : (/^Need\b/.test(t))
        ? "strategy"
        : (/Eclipse is already on/.test(t))
        ? "strategy"
        : (/Spend all gold/.test(t) && !/^ROLL\b/.test(t) && !/Under \d+ HP/.test(t))
        ? "strategy"
        : "actions";
    }
    const buildLines = fx
      .texts(actions)
      .filter((t) => /^BUILD\b/.test(t));
    assert.ok(buildLines.length, "BUILD should surface for the STRATEGY callout");
    for (const t of buildLines) {
      assert.equal(lineSection(t), "strategy");
    }
    const asap = actions.filter((a) => lineSection(typeof a === "string"
      ? a
      : a.text) === "actions");
    assert.ok(!fx
      .texts(asap)
      .some((t) => /^BUILD\b/.test(t)), "BUILD must not appear under ACTIONS");
    // True ASAP item work may still be present; BUILD itself is not a craft/place row.
    for (const a of actions) {
      if (typeof a === "string" || !/^BUILD\b/.test(a.text || ""))
        continue;

      assert.equal(a.craft, null);
      assert.equal(a.place, null);
    }
  });

  it("artifact + 2 top BiS fills Kayle — no BUILD third item or MOVE onto her", () => {
    // Kayle wears generic artifact + Rageblade + JG (2 of top 3). Artifact credit covers Deathcap.
    // Bar is full — STRATEGY must not Need/BUILD Deathcap; ACTIONS must not MOVE/PLACE onto her.
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.kayle = [
      { kind: "item", id: "artifact" },
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
    ];
    // Tempting Deathcap parked on Aphelios — must not MOVE onto full Kayle.
    gear.aphelios = [{ kind: "item", id: "dcap" }, null, null];
    const s = fx.st({
      level: "8", gold: "50", stage: "4-2",
      stars: { kayle: 2, sejuani: 2, varus: 2, aphelios: 2, leona: 2 },
      comps: { rod: 2 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "varus", pos: [2, 5], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 2 },
        { id: "leona", pos: [0, 4], stars: 2 },
      ],
    });
    assert.deepEqual(JSON.parse(JSON.stringify(c.coach.gear.remainingBisNeed(s, "kayle", 3))), []);
    assert.equal(c.coach.gear.freeSlots(s, "kayle"), 0);

    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    const noteBlob = mistakes
      .map((n) => (typeof n === "string"
      ? n
      : n.text || ""))
      .join(" | ");
    assert.doesNotMatch(noteBlob, /BUILD .+ for Kayle/i, noteBlob);

    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    assert.ok(!(built.builds || []).some((b) => b.unit === "kayle" && b.item && b
      .item
      .id === "dcap"));
    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const lines = fx.texts(actions);
    assert.ok(!lines.some((t) => /^BUILD\b/.test(t) && /for Kayle/.test(t)), lines.join(" | "));
    assert.ok(!lines.some((t) => /^Need\b/.test(t) && /Deathcap/i.test(t)), lines.join(" | "));
    // Deathcap may still MOVE onto Varus (open carry); it must not target full Kayle.
    assert.ok(!lines.some((t) => /\bonto Kayle\b/.test(t)), lines.join(" | "));
    assert.ok(!lines.some((t) => /^PLACE .+ on Kayle\b/.test(t)), lines.join(" | "));
    assert.ok(!lines.some((t) => /COMBINE .+ place it on Kayle\b/.test(t)), lines.join(" | "));
  });

  it("Kayle is in the back-row corner [3,6] and adjacent to a Lunar in STD and DBL", () => {
    const std = fx.st({
      level: "8", stage: "4-2",
      stars: { kayle: 3, varus: 2, aphelios: 2, sejuani: 2, leona: 2, shen: 2 },
    });
    const stdPos = c
      .coach
      .sets
      .suggestPositions([], std);
    assert.deepEqual(fx.posOf(stdPos, "kayle"), [3, 6]);
    const kayle = stdPos.find((p) => p.id === "kayle");
    const lunar = stdPos.find((p) => p.id === "aphelios" || p.id === "alune");
    assert.ok(lunar, "a Lunar should be on the standard board when owned");
    assert.ok(c.coach.board.areAdj(kayle.pos, lunar.pos), "Kayle must be adjacent to Lunar");
    assert.deepEqual(fx.posOf(stdPos, "varus"), [2, 6], "with Kayle, Varus stays on the Kayle-adjacent hex");

    const dbl = fx.st({
      level: "8", stage: "5-1",
      stars: { kayle: 3, varus: 2, aphelios: 2, alune: 1, sejuani: 2, leona: 2, shen: 2, diana: 2 },
    });
    const dblPos = c
      .coach
      .sets
      .suggestPositions([], dbl);
    assert.deepEqual(fx.posOf(dblPos, "kayle"), [3, 6]);
    const k2 = dblPos.find((p) => p.id === "kayle");
    for (const lid of ["aphelios", "alune"]) {
      const lp = dblPos.find((p) => p.id === lid);
      assert.ok(lp, `${lid  } should be placed in Double Lunar`);
      assert.ok(c.coach.board.areAdj(k2.pos, lp.pos), `Kayle must touch ${  lid  } in Double Lunar`);
    }
    assert.deepEqual(fx.posOf(dblPos, "varus"), [2, 5], "with Kayle, Double Lunar keeps Varus at [2,5]");
  });

  it("without Aphelios, Alune sits adjacent to Kayle/Varus (no ghost Aphelios gap)", () => {
    // Screenshot repro: Kayle + Varus + Alune on board, Aphelios not owned — Alune must not
    // keep POS_STD [3,4] which reserves [3,5] for missing Aphelios.
    const s = fx.st({
      level: "7", stage: "4-2",
      stars: { kayle: 2, varus: 1, alune: 1, leona: 2, sejuani: 2, shen: 2, amumu: 1 },
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    const kayle = placed.find((p) => p.id === "kayle");
    const varus = placed.find((p) => p.id === "varus");
    const alune = placed.find((p) => p.id === "alune");
    assert.ok(kayle, "Kayle should be placed");
    assert.ok(varus, "Varus should be placed");
    assert.ok(alune, "Alune should be placed");
    assert.ok(!placed.some((p) => p.id === "aphelios"), "Aphelios must not be on the board");
    assert.deepEqual(fx.posOf(placed, "alune"), [3, 5], "Alune takes Aphelios's Kayle-adjacent hex");
    assert.notDeepEqual(fx.posOf(placed, "alune"), [3, 4], "do not leave Alune on the Aphelios-reserved offset");
    assert.ok(c.coach.board.areAdj(alune.pos, kayle.pos), "Alune must be adjacent to Kayle");
    assert.ok(c.coach.board.areAdj(alune.pos, varus.pos), "Alune should also touch Varus in the Kayle clump");
  });

  it("with Aphelios + Alune, Double Lunar keeps Aphelios beside Kayle and Alune on the other touch hex", () => {
    const s = fx.st({
      level: "8", stage: "4-5",
      stars: { kayle: 2, varus: 1, aphelios: 1, alune: 1, leona: 2, sejuani: 2, shen: 2 },
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    assert.deepEqual(fx.posOf(placed, "aphelios"), [3, 5], "Aphelios keeps the Kayle-adjacent STD hex");
    assert.deepEqual(fx.posOf(placed, "alune"), [2, 6], "Alune uses the other Kayle-touch hex (POS_DBL)");
    const kayle = placed.find((p) => p.id === "kayle");
    const aph = placed.find((p) => p.id === "aphelios");
    const alune = placed.find((p) => p.id === "alune");
    assert.ok(kayle && aph && alune);
    assert.ok(c.coach.board.areAdj(kayle.pos, aph.pos), "Aphelios adjacent to Kayle");
    assert.ok(c.coach.board.areAdj(kayle.pos, alune.pos), "Alune adjacent to Kayle");
  });

  it("without Kayle, Varus is on the back row (row 3), not stranded on row 2", () => {
    const s = fx.st({
      level: "3", gold: "8", stage: "2-1",
      stars: { varus: 2, shen: 1, leona: 1 }, // no Kayle — early board like the screenshot
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    const varus = placed.find((p) => p.id === "varus");
    assert.ok(varus, "Varus should be placed");
    assert.equal(varus.pos[0], 3, "without Kayle, Varus belongs on the back row");
    assert.notEqual(varus.pos[0], 2, "do not leave Varus alone on the Kayle-clump row-2 hex");
    assert.deepEqual(fx.posOf(placed, "varus"), [3, 3], "solo backliner packs at center col");
  });

  it("early game, few/no tanks: Leona is suggested on the front row, never moved to row 1", () => {
    const s = fx.st({
      level: "5", gold: "20", stage: "2-4",
      stars: { leona: 2, kayle: 1 }, // no Sejuani / Shen / Amumu
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    const leona = placed.find((p) => p.id === "leona");
    assert.ok(leona, "Leona should be placed");
    assert.equal(leona.pos[0], 0, "Leona belongs on the front row, even with no other tanks");
    const notes = (c
      .coach
      .sets
      .placementNotes(placed, s)
      .notes || []).join(" ");
    assert.doesNotMatch(notes, /MOVE Leona to row 1|second row/i);
  });

  it("solo tank (only Leona): suggestPositions places her on front-row center [0, 3]", () => {
    const s = fx.st({
      level: "3", gold: "10", stage: "2-1",
      stars: { leona: 1 },
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    assert.equal(placed.length, 1);
    assert.deepEqual(fx.posOf(placed, "leona"), [0, 3]);
  });

  it("two frontliners (Leona 1★ + Shen 2★): pack adjacent on centered cols [2, 3], no hole", () => {
    const s = fx.st({
      level: "3", gold: "10", stage: "2-2",
      stars: { leona: 1, shen: 2, kayle: 1 },
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    const leona = placed.find((p) => p.id === "leona");
    const shen = placed.find((p) => p.id === "shen");
    assert.ok(leona, "Leona should be placed");
    assert.ok(shen, "2★ Shen should be preferred onto the board");
    assert.equal(leona.pos[0], 0, "Leona on front row");
    assert.equal(shen.pos[0], 0, "Shen on front row");
    assert.deepEqual(fx.posOf(placed, "leona"), [0, 2]);
    assert.deepEqual(fx.posOf(placed, "shen"), [0, 3]);
    const cols = [leona.pos[1], shen.pos[1]].sort((a, b) => a - b);
    assert.equal(cols[1] - cols[0], 1, "no empty col between the two tanks");
    const kayle = placed.find((p) => p.id === "kayle");
    if (kayle)
      assert.notEqual(kayle.pos[0], 0, "Kayle stays off the front row");
  });

  it("frontliners stay on row 0; carries are never suggested on the front row", () => {
    const s = fx.st({
      level: "8", stage: "4-5",
      stars: { kayle: 3, varus: 2, sejuani: 2, leona: 2, shen: 2, amumu: 1, diana: 2, aphelios: 2, alune: 1 },
    });
    const placed = c
      .coach
      .sets
      .suggestPositions([], s);
    const front = ["leona", "sejuani", "shen", "amumu", "diana"];
    const carries = ["kayle", "varus", "aphelios", "alune", "xayah"];
    for (const id of front) {
      const p = placed.find((x) => x.id === id);
      if (p)
        assert.equal(p.pos[0], 0, `${id  } must be on row 0`);
    }
    for (const id of carries) {
      const p = placed.find((x) => x.id === id);
      if (p)
        assert.notEqual(p.pos[0], 0, `${id  } must not be on the front row`);
    }
    const notes = (c
      .coach
      .sets
      .placementNotes(placed, s)
      .notes || []).join(" ");
    assert.doesNotMatch(notes, /MOVE (Leona|Sejuani|Shen|Amumu|Diana) to row 1|second row/i);
  });

  it("level 6 with 5 placed + owned Amumu: positions/actions ADD Amumu for the empty slot", () => {
    // Screenshot repro: leveled to 6, Eclipse core on board, Amumu 2★ owned but not placed;
    // Lunars kept on bench — coaching must name the 6th unit to ADD (not "No immediate actions").
    const placed: PlacedUnit[] = [
      { id: "kayle", pos: [3, 6], stars: 2 },
      { id: "sejuani", pos: [0, 3], stars: 2 },
      { id: "leona", pos: [0, 2], stars: 2 },
      { id: "shen", pos: [0, 4], stars: 2 },
      { id: "varus", pos: [2, 6], stars: 2 },
    ];
    const s = fx.st({
      level: "6", gold: "47", hp: "64", stage: "3-3", xp: "0",
      stars: {
        kayle: 2, sejuani: 2, leona: 2, shen: 2, varus: 2, amumu: 2,
        diana: 2, aphelios: 2, alune: 2,
      },
      placed,
    });
    assert.equal(c.coach.board.boardCap(s), 6);
    assert.equal(placed.length, 5);

    const ideal = c
      .coach
      .sets
      .suggestPositions(placed, s);
    assert.ok(ideal.some((p) => p.id === "amumu"), "suggestPositions must include Amumu as the 6th");
    assert.equal(ideal.length, 6);

    const spots = c
      .coach
      .sets
      .placementNotes(placed, s);
    const noteBlob = (spots.notes || []).join(" | ");
    assert.match(noteBlob, /ADD Amumu to row \d+, column \d+/i, noteBlob);

    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const actionBlob = fx
      .texts(actions)
      .join(" | ");
    assert.match(actionBlob, /ADD Amumu to row \d+, column \d+/i, actionBlob);
  });

  it("setLevel 5→6 with owned Amumu off-board places him on suggestPositions ideal", () => {
    // Mirrors CoachApp.setLevel / fitBoard (level seg click / level-inc): cap rises, owned
    // ideal (Amumu) must land on the same hex UPDATE/suggestPositions would use.
    const placed: PlacedUnit[] = [
      { id: "kayle", pos: [1, 0], stars: 2 },
      { id: "sejuani", pos: [1, 1], stars: 2 },
      { id: "leona", pos: [1, 2], stars: 2 },
      { id: "shen", pos: [1, 3], stars: 2 },
      { id: "varus", pos: [1, 4], stars: 2 },
    ];
    const s5 = fx.st({
      level: "5", gold: "47", hp: "64", stage: "3-3", xp: "4",
      stars: {
        kayle: 2, sejuani: 2, leona: 2, shen: 2, varus: 2, amumu: 2,
        diana: 2, aphelios: 2, alune: 2,
      },
      placed,
    });
    assert.equal(c.coach.board.boardCap(s5), 5);
    assert.equal(placed.length, 5);
    assert.ok(!placed.some((p) => p.id === "amumu"));

    // Same transition as setLevel("6"): new level + xp reset, then fitBoard fill.
    const nextLv = Object.assign({}, s5, { level: "6", xp: "0" });
    assert.equal(c.coach.board.boardCap(nextLv), 6);
    const ideal = c
      .coach
      .sets
      .suggestPositions(placed, nextLv);
    const filled = c
      .coach
      .board
      .fillEmptyFromSuggest(placed, nextLv);
    const synced = c
      .coach
      .state
      .syncBoard(nextLv, filled);

    assert.equal(synced.level, "6");
    assert.equal(synced
      .placed
      .length, 6);
    assert.ok(synced.placed.some((p) => p.id === "amumu"), "Amumu must appear on the board after level-up");
    assert.equal(synced
      .stars
      .amumu, 2);

    // New unit hex matches suggestPositions ideal (same layout UPDATE applies).
    assert.deepEqual(fx.posOf(synced.placed, "amumu"), fx.posOf(ideal, "amumu"));
    for (const p of ideal) {
      assert.deepEqual(fx.posOf(synced.placed, p.id), [p.pos[0], p.pos[1]], `${p.id} hex`);
    }
  });

  it("does not strip Shojin/Deathcap off Aphelios to a silent bench when Kayle is full", () => {
    // Screenshot: REMOVE off Aphelios left Deathcap+Shojin on bench with no PLACE (Kayle full BiS
    // incl. Deathcap; Alune owned but not yet on the playable board plan at 7).
    const placed: PlacedUnit[] = [
      { id: "kayle", pos: [3, 6], stars: 3 },
      { id: "aphelios", pos: [3, 5], stars: 2 },
      { id: "leona", pos: [0, 2], stars: 2 },
      { id: "diana", pos: [0, 5], stars: 2 },
      { id: "sejuani", pos: [0, 3], stars: 2 },
      { id: "shen", pos: [0, 4], stars: 2 },
      { id: "varus", pos: [2, 6], stars: 2 },
    ];
    const stars = {
      kayle: 3, aphelios: 2, leona: 2, diana: 2, sejuani: 2, shen: 2, varus: 2, alune: 1,
    };
    function actionsFor(s: CoachState): SuggestedAction[] {
      const focus = c
        .coach
        .sets
        .decide(s);
      const built = c
        .coach
        .sets
        .suggestBuilds(s, focus.eclipse);
      const spots = c
        .coach
        .sets
        .placementNotes(s.placed, s);
      const mistakes = c
        .coach
        .sets
        .itemNotes(s);
      return c
        .coach
        .sets
        .suggestedActions(s, focus, spots, mistakes, built);
    }
    function moveBlob(actions: CoachNote[]): string {
      return actions
        .map((a) => {
          const t = typeof a === "string"
            ? a
            : (a && a.text) || "";
          const m = a && typeof a === "object"
            ? a.move
            : null;
          return t + (m
            ? ` ${JSON.stringify(m)}`
            : "");
        })
        .join(" | ");
    }

    // State A: items still on Aphelios — must not REMOVE/MOVE them to bench with no holder.
    const gearA = c
      .coach
      .state
      .emptyGear();
    gearA.kayle = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "dcap" }];
    gearA.varus = [{ kind: "item", id: "ie" }, { kind: "item", id: "db" }, { kind: "item", id: "lw" }];
    gearA.aphelios = [{ kind: "item", id: "shojin" }, { kind: "item", id: "dcap" }, null];
    gearA.leona = [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "sunfire" }, { kind: "item", id: "warmog" }];
    const stateA = fx.st({
      level: "7", gold: "0", hp: "2", stage: "5-3", xp: "0",
      stars, gear: gearA, loot: [], placed,
    });
    // With Eclipse activation prio, Alune is on the suggested 7 — Shojin may move to Alune (her #1),
    // but neither item may strip silently to the bench. Deathcap stays (not Alune-ranked).
    const shojinDest = c
      .coach
      .sets
      .itemDest(c
      .gameData
      .ITEM
      .shojin, "aphelios", stateA, c.coach.state.eclOf(stateA), {});
    assert.ok(shojinDest === null || shojinDest === "alune", `Shojin dest should be Alune or stay, got: ${shojinDest}`);
    assert.equal(c.coach.sets.itemDest(c
      .gameData
      .ITEM
      .dcap, "aphelios", stateA, c.coach.state.eclOf(stateA), {}), null);
    const blobA = moveBlob(actionsFor(stateA));
    assert.doesNotMatch(blobA, /MOVE Spear of Shojin off Aphelios to the bench/i, blobA);
    assert.doesNotMatch(blobA, /MOVE Rabadon'?s Deathcap off Aphelios to the bench/i, blobA);
    assert.doesNotMatch(blobA, /REMOVE .+Spear of Shojin.+Aphelios.+bench/i, blobA);
    assert.doesNotMatch(blobA, /REMOVE .+Rabadon.?s Deathcap.+Aphelios.+bench/i, blobA);
    assert.doesNotMatch(blobA, /MOVE Rabadon'?s Deathcap off Aphelios onto /i, blobA);

    // State B: after the buggy strip — items on bench, Aphelios empty → must PLACE somewhere.
    const gearB = c
      .coach
      .state
      .emptyGear();
    gearB.kayle = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "dcap" }];
    gearB.varus = [{ kind: "item", id: "ie" }, { kind: "item", id: "db" }, { kind: "item", id: "lw" }];
    gearB.aphelios = [null, null, null];
    gearB.leona = [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "sunfire" }, { kind: "item", id: "warmog" }];
    const stateB = fx.st({
      level: "7", gold: "0", hp: "2", stage: "5-3", xp: "0",
      stars, gear: gearB,
      loot: [{ kind: "item", id: "dcap" }, { kind: "item", id: "shojin" }],
      placed,
    });
    const blobB = fx
      .texts(actionsFor(stateB))
      .join(" | ");
    assert.match(blobB, /PLACE (Rabadon'?s Deathcap on Aphelios|Spear of Shojin on (Aphelios|Alune))/i, blobB);
    assert.doesNotMatch(blobB, /PLACE (Bloodthirster|Thief'?s Gloves) on (Sejuani|Leona)/i, blobB);
  });

  it("does not flip-flop Void Staff between Alune and Aphelios", () => {
    // Screenshot / angry-user case: coach said MOVE Void Aphelios→Alune, then Alune→Aphelios
    // (and onto a full Aphelios with Lunar Emblem). Void is ranked on Alune — keep it there.
    const placed: PlacedUnit[] = [
      { id: "kayle", pos: [3, 6], stars: 2 },
      { id: "aphelios", pos: [3, 5], stars: 2 },
      { id: "alune", pos: [3, 4], stars: 2 },
      { id: "sejuani", pos: [0, 3], stars: 2 },
      { id: "diana", pos: [0, 5], stars: 2 },
      { id: "leona", pos: [0, 2], stars: 2 },
      { id: "shen", pos: [0, 4], stars: 2 },
    ];
    const stars = {
      kayle: 2, aphelios: 2, alune: 2, sejuani: 2, diana: 2, leona: 2, shen: 2, varus: 2,
    };
    function actionsFor(s: CoachState): SuggestedAction[] {
      const focus = c
        .coach
        .sets
        .decide(s);
      const built = c
        .coach
        .sets
        .suggestBuilds(s, focus.eclipse);
      const spots = c
        .coach
        .sets
        .placementNotes(s.placed, s);
      const mistakes = c
        .coach
        .sets
        .itemNotes(s);
      return c
        .coach
        .sets
        .suggestedActions(s, focus, spots, mistakes, built);
    }
    function voidMoves(blob: string): string[] {
      return blob
        .split(" | ")
        .filter((t) => /Void Staff/i.test(t) && /MOVE .+ off .+ onto /i.test(t));
    }

    // Carries full so overflow park is the only itemDest path (mirrors late Eclipse board).
    const fullCarries = (): GearTable => {
      const gear = c
        .coach
        .state
        .emptyGear();
      gear.kayle = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "dcap" }];
      gear.varus = [{ kind: "item", id: "ie" }, { kind: "item", id: "db" }, { kind: "item", id: "lw" }];
      gear.sejuani = [{ kind: "item", id: "warmog" }, { kind: "item", id: "bramble" }, { kind: "item", id: "claw" }];
      return gear;
    };

    // State A: Void on Aphelios, Alune has room → one-way MOVE to Alune (ranked holder) is OK.
    const gearA = fullCarries();
    gearA.aphelios = [{ kind: "item", id: "void" }, { kind: "item", id: "db" }, null];
    gearA.alune = [{ kind: "item", id: "sunfire" }, { kind: "item", id: "spark" }, null];
    const stateA = fx.st({
      level: "7", gold: "51", hp: "40", stage: "5-5", xp: "46",
      stars, gear: gearA, placed,
    });
    const ecl = c
      .coach
      .state
      .eclOf(stateA);
    assert.equal(
      c.coach.sets.itemDest(c
        .gameData
        .ITEM
        .void, "aphelios", stateA, ecl, {}),
      "alune",
      "Void on Aphelios should relocate once onto ranked Alune"
    );
    const blobA = fx
      .texts(actionsFor(stateA))
      .join(" | ");
    assert.match(blobA, /MOVE Void Staff off Aphelios onto Alune/i, blobA);
    assert.doesNotMatch(blobA, /MOVE Void Staff off Alune onto Aphelios/i, blobA);

    // State B: Void already on Alune, Aphelios has a free slot — must NOT bounce back.
    const gearB = fullCarries();
    gearB.aphelios = [{ kind: "item", id: "db" }, { kind: "item", id: "kraken" }, null];
    gearB.alune = [{ kind: "item", id: "void" }, { kind: "item", id: "sunfire" }, { kind: "item", id: "spark" }];
    const stateB = fx.st({
      level: "7", gold: "51", hp: "40", stage: "5-5", xp: "46",
      stars, gear: gearB, placed,
    });
    assert.equal(
      c.coach.sets.itemDest(c
        .gameData
        .ITEM
        .void, "alune", stateB, c.coach.state.eclOf(stateB), {}),
      null,
      "Void already on Alune must stay (no Aphelios park bounce)"
    );
    const blobB = fx
      .texts(actionsFor(stateB))
      .join(" | ");
    assert.doesNotMatch(blobB, /MOVE Void Staff off Alune onto Aphelios/i, blobB);
    assert.equal(voidMoves(blobB).length, 0, `no Void MOVE tips when stable on Alune, got: ${blobB}`);

    // State C: screenshot — Void on Alune, Aphelios full (Deathblade / Hurricane / Lunar Emblem).
    const gearC = fullCarries();
    gearC.aphelios = [{ kind: "item", id: "db" }, { kind: "item", id: "kraken" }, { kind: "item", id: "lunar" }];
    gearC.alune = [{ kind: "item", id: "void" }, { kind: "item", id: "sunfire" }, { kind: "item", id: "spark" }];
    const stateC = fx.st({
      level: "7", gold: "51", hp: "40", stage: "5-5", xp: "46",
      stars, gear: gearC, placed,
    });
    assert.equal(
      c.coach.sets.itemDest(c
        .gameData
        .ITEM
        .void, "alune", stateC, c.coach.state.eclOf(stateC), {}),
      null
    );
    const blobC = fx
      .texts(actionsFor(stateC))
      .join(" | ");
    assert.doesNotMatch(blobC, /MOVE Void Staff off Alune onto Aphelios/i, blobC);

    // Across the flip-flop pair: never emit opposing Void MOVE tips for the same decide path.
    const opposing = voidMoves(blobA).some((a) => /off Aphelios onto Alune/i.test(a))
      && voidMoves(blobB).some((b) => /off Alune onto Aphelios/i.test(b));
    assert.equal(opposing, false, "must not advise Aphelios→Alune then Alune→Aphelios across stable states");
  });

  it("does not PLACE↔REMOVE bounce Bloodthirster / Thief's Gloves when carries are full", () => {
    // Screenshot loop: carries full → PLACE BT on Sejuani / TG on Leona → MOVE back to bench → PLACE again.
    const placed: PlacedUnit[] = [
      { id: "kayle", pos: [3, 6], stars: 3 },
      { id: "varus", pos: [2, 6], stars: 2 },
      { id: "leona", pos: [0, 2], stars: 2 },
      { id: "sejuani", pos: [0, 3], stars: 2 },
      { id: "shen", pos: [0, 4], stars: 2 },
      { id: "amumu", pos: [0, 1], stars: 2 },
    ];
    const stars = { kayle: 3, varus: 2, leona: 2, sejuani: 2, shen: 2, amumu: 2 };
    function actionsFor(s: CoachState): SuggestedAction[] {
      const focus = c
        .coach
        .sets
        .decide(s);
      const built = c
        .coach
        .sets
        .suggestBuilds(s, focus.eclipse);
      const spots = c
        .coach
        .sets
        .placementNotes(s.placed, s);
      const mistakes = c
        .coach
        .sets
        .itemNotes(s);
      return c
        .coach
        .sets
        .suggestedActions(s, focus, spots, mistakes, built);
    }
    function cloneGear(gear: unknown): GearTable {
      return c
        .coach
        .state
        .sanitizeGear(gear);
    }
    function applyItemMoves(s: CoachState, moves: Array<MoveAction | null | undefined>): CoachState {
      const gear = cloneGear(s.gear);
      const loot = c
        .coach
        .state
        .sanitizeLoot(s.loot)
        .slice();
      for (const move of moves) {
        if (!move || move.kind !== "item")
          continue;

        const row = gear[move.from];
        if (!row)
          continue;

        const si = row.findIndex((e) => e && e.kind === "item" && e.id === move.item);
        if (si < 0)
          continue;

        const eq = row[si];
        row[si] = null;

        if (move.to == null) {
          if (eq)
            loot.push(eq);

          continue;
        }

        const di = gear[move.to].findIndex((e) => !e);
        if (di < 0)
          continue;

        gear[move.to][di] = eq;
      }
      return fx.st(Object.assign({}, s, { gear, loot, stars: s.stars, placed: s.placed }));
    }

    // State A: items already on the parking tanks the buggy PLACE targeted.
    const gearA = c
      .coach
      .state
      .emptyGear();
    gearA.kayle = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "hoj" }];
    gearA.varus = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "bramble" }];
    gearA.leona = [{ kind: "item", id: "tg" }, null, null];
    gearA.sejuani = [{ kind: "item", id: "shojin" }, { kind: "item", id: "db" }, { kind: "item", id: "bt" }];
    gearA.shen = [{ kind: "item", id: "bramble" }, { kind: "item", id: "claw" }, null];
    gearA.amumu = [{ kind: "item", id: "bramble" }, { kind: "item", id: "claw" }, null];
    const stateA = fx.st({
      level: "6", gold: "0", hp: "35", stage: "4-2",
      stars, gear: gearA, loot: [], placed,
    });
    const actionsA = actionsFor(stateA);
    const benchMoves = actionsA
      .map((a) => a && a.move)
      .filter((m) => m && m.kind === "item" && m.to == null
        && ((m.item === "bt" && m.from === "sejuani") || (m.item === "tg" && m.from === "leona")));

    // Apply remove-to-bench when present; otherwise manually bench (same net state the user hit).
    let afterRemove = stateA;

    if (benchMoves.length) {
      afterRemove = applyItemMoves(stateA, benchMoves);
    } else {
      const gearBenched = cloneGear(stateA.gear);
      const lootBenched = [];
      const btSlot = gearBenched
        .sejuani
        .findIndex((e) => e && e.id === "bt");
      assert.ok(btSlot >= 0);
      lootBenched.push(gearBenched.sejuani[btSlot]);
      gearBenched.sejuani[btSlot] = null;
      const tgSlot = gearBenched
        .leona
        .findIndex((e) => e && e.id === "tg");
      assert.ok(tgSlot >= 0);
      lootBenched.push(gearBenched.leona[tgSlot]);
      gearBenched.leona[tgSlot] = null;
      afterRemove = fx.st(Object.assign({}, stateA, { gear: gearBenched, loot: lootBenched }));
    }

    const actionsAfter = actionsFor(afterRemove);
    const placeBlob = fx
      .texts(actionsAfter)
      .join(" | ");
    assert.doesNotMatch(placeBlob, /PLACE Bloodthirster on Sejuani/i,
      `must not PLACE BT back onto Sejuani after remove-to-bench: ${  placeBlob}`);
    assert.doesNotMatch(placeBlob, /PLACE Thief'?s Gloves on Leona/i,
      `must not PLACE TG back onto Leona after remove-to-bench: ${  placeBlob}`);

    // State B (screenshot): BT+TG already on bench, Sejuani has a free slot, Leona empty.
    const gearBench = c
      .coach
      .state
      .emptyGear();
    gearBench.kayle = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "hoj" }];
    gearBench.varus = [{ kind: "item", id: "warmog" }, { kind: "item", id: "gargoyle" }, { kind: "item", id: "bramble" }];
    gearBench.leona = [null, null, null];
    gearBench.sejuani = [{ kind: "item", id: "shojin" }, { kind: "item", id: "db" }, null];
    gearBench.shen = [{ kind: "item", id: "bramble" }, { kind: "item", id: "claw" }, null];
    gearBench.amumu = [{ kind: "item", id: "bramble" }, { kind: "item", id: "claw" }, null];
    const stateB = fx.st({
      level: "6", gold: "0", hp: "35", stage: "4-2",
      stars, gear: gearBench,
      loot: [{ kind: "item", id: "bt" }, { kind: "item", id: "tg" }],
      placed,
    });
    const blobB = fx
      .texts(actionsFor(stateB))
      .join(" | ");
    assert.doesNotMatch(blobB, /PLACE Bloodthirster on Sejuani/i, blobB);
    assert.doesNotMatch(blobB, /PLACE Thief'?s Gloves on Leona/i, blobB);
    // No empty carry for TG / no carry slot for BT — leave on bench rather than wrong-role PLACE.
    assert.doesNotMatch(blobB, /PLACE Bloodthirster on /i, blobB);
    assert.doesNotMatch(blobB, /PLACE Thief'?s Gloves on /i, blobB);
  });

  it("dead Eclipse with Alistar 2★ recommends Teemo; without Teemo/Alistar only PIVOT off Eclipse", () => {
    const withAli = fx.st({
      level: "8", gold: "40", stage: "4-2",
      // 2 Lunar, no emblem/spat+tear, level 8 without Alune → ecl false
      stars: { kayle: 3, sejuani: 2, leona: 2, varus: 2, shen: 2, diana: 2, aphelios: 1, alistar: 2 },
      comps: { spatula: 0, tear: 0 }
    });
    const f1 = c
      .coach
      .sets
      .decide(withAli);
    assert.equal(f1.eclipse, false);
    assert.match((f1.reasons || []).join(" | "), /PIVOT to Teemo Reroll: Eclipse is dead/);
    assert.match((f1.reasons || []).join(" | "), /PIVOT off Eclipse/);

    const noTeemo = fx.st({
      level: "8", gold: "40", stage: "4-2",
      stars: { kayle: 3, sejuani: 2, leona: 2, varus: 2, shen: 2, diana: 2, aphelios: 1 },
      comps: { spatula: 0, tear: 0 }
    });
    const f2 = c
      .coach
      .sets
      .decide(noTeemo);
    assert.equal(f2.eclipse, false);
    assert.match((f2.reasons || []).join(" | "), /PIVOT off Eclipse/);
    assert.doesNotMatch((f2.reasons || []).join(" | "), /PIVOT to Teemo Reroll/);
  });

  it("Kayle raw sword craft names Gunblade when bench also has sword+rod (not Deathblade)", () => {
    // Late-game: Kayle wears JG + Deathcap + BF Sword; bench has another sword and a rod.
    // COMP8 order would pair sword+sword → Deathblade first; ranked preference must pick
    // sword+rod → Hextech Gunblade (Kayle #4) for the craft-ready Raw ACTION.
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.kayle = [
      { kind: "item", id: "jg" },
      { kind: "item", id: "dcap" },
      { kind: "comp", id: "sword" }
    ];
    const s = fx.st({
      level: "6", gold: "20", stage: "4-1",
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, shen: 2, amumu: 1 },
      comps: { sword: 1, rod: 1, tear: 1, cloak: 1 },
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "leona", pos: [0, 4], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
        { id: "shen", pos: [0, 2], stars: 2 },
        { id: "amumu", pos: [0, 1], stars: 1 }
      ]
    });
    assert.equal(c
      .coach
      .craft
      .pairItem("sword", "rod")
      .id, "gb");
    assert.equal(c
      .coach
      .craft
      .pairItem("sword", "sword")
      .id, "db");
    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const mistakes = c
      .coach
      .sets
      .itemNotes(s, focus.eclipse);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const raw = fx
      .texts(actions)
      .find((t) => /Raw .+ on Kayle/.test(t));
    assert.ok(raw, fx.texts(actions).join(" | "));
    assert.match(raw, /craft into Hextech Gunblade/);
    assert.doesNotMatch(raw, /Deathblade/);
  });

  it("COMBINE Bramble on Leona click crafts when both vests are parked on Kayle", () => {
    // suggestBuilds plans COMBINE using board-wide comps; craftResult must pull them on click.
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.kayle = [
      { kind: "comp", id: "vest" },
      { kind: "comp", id: "vest" },
      null
    ];
    gear.sejuani = [
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "warmog" },
      { kind: "item", id: "visage" }
    ];
    gear.leona = [null, null, null];
    const s = fx.st({
      level: "8", gold: "30", stage: "4-1",
      stars: { kayle: 2, sejuani: 2, leona: 2, varus: 2, shen: 2, amumu: 1 },
      comps: {},
      gear,
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "sejuani", pos: [0, 3], stars: 2 },
        { id: "leona", pos: [0, 4], stars: 2 },
        { id: "varus", pos: [2, 6], stars: 2 },
        { id: "shen", pos: [0, 2], stars: 2 },
        { id: "amumu", pos: [0, 1], stars: 1 }
      ]
    });
    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const mistakes = c
      .coach
      .sets
      .itemNotes(s, focus.eclipse);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const combine = actions.find((a) => a.craft != null && /Bramble Vest/.test(a.text) && /Leona/.test(a.text));
    assert.ok(combine, fx.texts(actions).join(" | "));
    assert.equal(combine.why, "Leona #5");
    const row = built.builds[combine.craft as number];
    assert.ok(row);
    assert.equal(row.unit, "leona");
    assert.equal(row
      .item
      .id, "bramble");
    const made = c
      .coach
      .craft
      .craftResult(s, row.item, row.unit, row.off);
    assert.ok(made, "ACTION click must apply COMBINE when comps are worn elsewhere");
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.leona[0])), { kind: "item", id: "bramble" });
    assert.equal(made.gear.kayle[0], null);
    assert.equal(made.gear.kayle[1], null);
  });

  it("does not COMBINE Spirit Visage onto Leona when she already has it (bench belt+tear)", () => {
    // Screenshot / angry-user: ACTIONS said COMBINE Belt+Tear → Spirit Visage on Leona (Leona #3)
    // while Leona already wore Gargoyle + Warmog + Spirit Visage (full). Prefer another tank that
    // still needs Visage, or emit no Visage COMBINE if nobody does.
    const gear = c
      .coach
      .state
      .emptyGear();
    gear.kayle = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, null];
    gear.varus = [{ kind: "item", id: "rb" }, { kind: "item", id: "shojin" }, null];
    gear.sejuani = [
      { kind: "item", id: "claw" },
      { kind: "item", id: "vow" },
      { kind: "item", id: "bramble" }
    ];
    gear.leona = [
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "warmog" },
      { kind: "item", id: "visage" }
    ];
    gear.shen = [null, null, null];
    gear.amumu = [null, null, null];
    const placed: PlacedUnit[] = [
      { id: "kayle", pos: [3, 6], stars: 2 },
      { id: "varus", pos: [2, 6], stars: 2 },
      { id: "sejuani", pos: [0, 3], stars: 2 },
      { id: "leona", pos: [0, 2], stars: 2 },
      { id: "shen", pos: [0, 4], stars: 2 },
      { id: "amumu", pos: [0, 1], stars: 1 },
      { id: "diana", pos: [0, 5], stars: 2 },
      { id: "aphelios", pos: [3, 5], stars: 1 }
    ];
    const s = fx.st({
      level: "7", gold: "51", hp: "72", stage: "4-5",
      stars: { kayle: 2, varus: 2, sejuani: 2, leona: 2, shen: 2, amumu: 1, diana: 2, aphelios: 1 },
      comps: { belt: 1, tear: 1, bow: 1, vest: 1, cloak: 1 },
      gear,
      placed
    });
    assert.equal(c.coach.gear.freeSlots(s, "leona"), 0);
    assert.ok(c.coach.gear.worn(s, "leona").some((e) => e.kind === "item" && e.id === "visage"));

    const focus = c
      .coach
      .sets
      .decide(s);
    const built = c
      .coach
      .sets
      .suggestBuilds(s, focus.eclipse);
    const leonaVisage = built
      .builds
      .filter((b) => b.unit === "leona" && b.item && b
      .item
      .id === "visage");
    assert.equal(leonaVisage.length, 0, "suggestBuilds must not plan Visage on Leona when she owns it");

    const spots = c
      .coach
      .sets
      .placementNotes(s.placed, s);
    const mistakes = c
      .coach
      .sets
      .itemNotes(s);
    const actions = c
      .coach
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
    const blob = fx
      .texts(actions)
      .join(" | ");
    assert.doesNotMatch(blob, /Spirit Visage.*Leona|Leona.*Spirit Visage/i, blob);

    const visageBuilds = built
      .builds
      .filter((b) => b.item && b
      .item
      .id === "visage");

    if (visageBuilds.length) {
      // Belt+tear should go to a tank that still needs Visage (Sejuani), not a duplicate on Leona.
      assert.ok(visageBuilds.every((b) => b.unit !== "leona"));
      assert.ok(
        visageBuilds.some((b) => b.unit === "sejuani"),
        `expected Sejuani Visage craft when she lacks it, got: ${visageBuilds
          .map((b) => b.unit)
          .join(",")}`
      );
    }

    // Every ranked Visage holder already owns one → no Visage COMBINE at all.
    const gearFull = c
      .coach
      .state
      .emptyGear();
    gearFull.kayle = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "dcap" }];
    gearFull.varus = [{ kind: "item", id: "ie" }, { kind: "item", id: "db" }, { kind: "item", id: "lw" }];
    const tankVisage = [
      { kind: "item" as const, id: "gargoyle" },
      { kind: "item" as const, id: "warmog" },
      { kind: "item" as const, id: "visage" }
    ];
    gearFull.sejuani = tankVisage.slice();
    gearFull.leona = tankVisage.slice();
    gearFull.shen = tankVisage.slice();
    gearFull.amumu = tankVisage.slice();
    gearFull.diana = tankVisage.slice(); // Diana #4 is also Visage — must own it too
    const sNone = fx.st({
      level: "7", gold: "51", hp: "72", stage: "4-5",
      stars: { kayle: 2, varus: 2, sejuani: 2, leona: 2, shen: 2, amumu: 1, diana: 2, aphelios: 1 },
      comps: { belt: 1, tear: 1 },
      gear: gearFull,
      placed
    });
    const focusNone = c
      .coach
      .sets
      .decide(sNone);
    const builtNone = c
      .coach
      .sets
      .suggestBuilds(sNone, focusNone.eclipse);
    assert.equal(
      builtNone
        .builds
        .filter((b) => b.item && b
        .item
        .id === "visage")
        .length,
      0,
      "no Visage COMBINE when every ranked holder already has one"
    );
    const actionsNone = c
      .coach
      .sets
      .suggestedActions(
      sNone, focusNone, c.coach.sets.placementNotes(sNone.placed, sNone), c.coach.sets.itemNotes(sNone), builtNone
    );
    assert.doesNotMatch(fx.texts(actionsNone).join(" | "), /Spirit Visage/i);
  });
});
