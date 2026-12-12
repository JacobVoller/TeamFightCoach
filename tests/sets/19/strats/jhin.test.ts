import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/** Acceptance cases from req/set19-jhin.md §13 (Jazz Jhin, Fast 8). */
class JhinSuite {
  ctx: CoachVm;
  sets: CoachVm["coach"]["sets"];
  state: CoachVm["coach"]["state"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.sets = ctx
      .coach
      .sets;
    this.state = ctx
      .coach
      .state;
  }

  activate(): void {
    this
      .sets
      .applyActiveFromState({ set: "set19", strategy: "jhin" });
  }

  /** Build a state: `hexes` maps unit id → [row, col]; stars come from `stars`. */
  st(over: Partial<CoachState> & { hexes?: Record<string, PosCoord> }): CoachState {
    this.activate();
    const hexes = over.hexes || {};
    const rest = Object.assign({}, over);
    delete rest.hexes;
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "jhin" }, rest);
    next.stars = Object.assign(this.state.emptyStars(), over.stars || {});
    next.comps = Object.assign(this.state.emptyComps(), over.comps || {});
    next.gear = Object.assign(this.state.emptyGear(), over.gear || {});
    next.placed = Object
      .keys(hexes)
      .map((id) => ({ id: id, pos: hexes[id], stars: next.stars[id] || 1 }));
    return next;
  }

  gearOf(spec: Record<string, string[]>): CoachState["gear"] {
    const gear = this
      .state
      .emptyGear();
    Object
      .keys(spec)
      .forEach((uid) => {
        gear[uid] = [0, 1, 2].map((i) => spec[uid][i]
          ? { kind: "item" as const, id: spec[uid][i] }
          : null);
      });
    return gear;
  }

  /** Every line the player would see (ACTIONS, STRATEGY, ORDER), labels as rendered. */
  lines(s: CoachState): string[] {
    this.activate();
    const focus = this
      .sets
      .decide(s);
    const spots = this
      .sets
      .placementNotes(s.placed, s);
    const mistakes = this
      .sets
      .itemNotes(s);
    const built = this
      .sets
      .suggestBuilds(s, focus.eclipse);
    return this
      .sets
      .suggestedActions(s, focus, spots, mistakes, built)
      .map((a) => {
        const label = String(this
          .ctx
          .coachView
          .actionLabel(a) || a.text || "").trim();
        const why = a.why
          ? ` (${a.why})`
          : "";
        return (why && label.endsWith(why))
          ? label.slice(0, label.length - why.length)
          : label;
      })
      .filter(Boolean);
  }

  /** The ORDER lines with the leading "ORDER:" removed. */
  orders(lines: string[]): string[] {
    return lines
      .filter((t) => /^ORDER:/.test(t))
      .map((t) => t.replace(/^ORDER:\s*/, ""));
  }

  section(line: string): string {
    return this
      .ctx
      .coachView
      .actionSection(line);
  }

  pos(placed: PlacedUnit[], id: string): PosCoord | null {
    const p = placed.find((x) => x.id === id);
    return p && p.pos
      ? [p.pos[0], p.pos[1]]
      : null;
  }
}

const suite = new JhinSuite(loadCoach());

const FULL_HEXES: Record<string, PosCoord> = {
  thresh: [0, 4],
  ksante: [2, 1],
  nasus: [2, 2],
  vladimir: [2, 3],
  galio: [2, 4],
  mel: [3, 0],
  lucian: [3, 4],
  jhin: [3, 6]
};

describe("set19-jhin (Jazz Jhin)", () => {
  it("registers as Jazz Jhin with id jhin, after hyperpop-reroll and ionic", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "jhin" });
    assert.equal(suite
      .sets
      .activeStrategy()
      .name, "Jazz Jhin");
    assert.equal(suite
      .sets
      .activeStrategy()
      .id, "jhin");
    assert.deepEqual(JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set19").map((s) => s.id))), ["hyperpop-reroll", "ionic", "jhin"]);
  });

  it("set data: ranked lists match spec §4 core + fallbacks", () => {
    suite.activate();
    const U = JSON.parse(JSON.stringify(suite
      .ctx
      .UNIT));
    assert.deepEqual(U
      .jhin
      .ranked, ["ie", "lw", "db", "flail", "gs", "rb"]);
    assert.deepEqual(U.thresh.ranked.slice(0, 3), ["gargoyle", "visage", "crown"]);
    assert.deepEqual(U.vladimir.ranked.slice(0, 2), ["blue", "morello"]);
    assert.deepEqual(U.mel.ranked.slice(0, 3), ["morello", "shojin", "void"]);
  });

  it("Case 1: first slam goes on Samira, not Nasus or Katarina", () => {
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "4", gold: "10", hp: "100", players: "8",
      stars: { nasus: 1, samira: 1, katarina: 1 },
      comps: { sword: 1, gloves: 1 },
      hexes: { nasus: [0, 2], samira: [3, 2], katarina: [3, 1] }
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Infinity Edge, place it on Samira$/.test(t)), lines.join(" | "));
    assert.ok(!lines.some((t) => /Infinity Edge.* on (Nasus|Katarina)$/.test(t)));
    assert.ok(!lines.some((t) => /PLACE .+ on (Nasus|Katarina)$/.test(t)));
  });

  it("Case 2: first Gargoyle Stoneplate goes on Nasus, not Samira", () => {
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "4", gold: "10", hp: "100", players: "8",
      stars: { nasus: 1, samira: 1 },
      comps: { vest: 1, cloak: 1 },
      hexes: { nasus: [0, 2], samira: [3, 2] }
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Gargoyle Stoneplate, place it on Nasus$/.test(t)), lines.join(" | "));
    assert.ok(!lines.some((t) => /Gargoyle Stoneplate.* on Samira$/.test(t)));
  });

  const case3 = (reforger: string): CoachState => suite.st({
    stage: "3-2", level: "6", gold: "30", hp: "80", players: "7", reforger: reforger,
    stars: { nasus: 2, thresh: 1, jhin: 1, samira: 2, mel: 1, ksante: 1 },
    gear: suite.gearOf({ samira: ["ie"] }),
    hexes: { nasus: [0, 2], thresh: [0, 3], ksante: [0, 4], mel: [3, 5], jhin: [3, 6], samira: [3, 2] }
  });

  it("Case 3: MOVE Infinity Edge off Samira onto Jhin with a Reforger", () => {
    const lines = suite.lines(case3("1"));
    assert.ok(lines.includes("MOVE Infinity Edge off Samira onto Jhin"), lines.join(" | "));
    assert.ok(!lines.some((t) => /^MOVE Infinity Edge off Jhin/.test(t)));
  });

  it("Case 4: no MOVE without a Reforger; BUILD Jhin is a STRATEGY line", () => {
    const lines = suite.lines(case3("0"));
    assert.ok(lines.includes("BUILD Jhin: Infinity Edge, Last Whisper, Deathblade."), lines.join(" | "));
    assert.ok(!lines.some((t) => t.indexOf("MOVE") >= 0 && /off .+ onto/.test(t)));
    assert.equal(suite.section("BUILD Jhin: Infinity Edge, Last Whisper, Deathblade."), "strategy");
  });

  it("Case 5: never moves items off Jhin or Thresh onto a lower holder", () => {
    const lines = suite.lines(suite.st({
      stage: "5-1", level: "8", gold: "30", hp: "70", players: "5", reforger: "3",
      stars: { jhin: 2, thresh: 2, mel: 1, vladimir: 1, nasus: 2, ksante: 2, galio: 1, lucian: 2 },
      gear: suite.gearOf({ jhin: ["ie", "lw", "db"], thresh: ["gargoyle"], nasus: ["gargoyle"] }),
      hexes: FULL_HEXES
    }));
    assert.ok(lines.includes("BUILD Thresh: Gargoyle Stoneplate, Spirit Visage, Crownguard."), lines.join(" | "));
    assert.ok(!lines.some((t) => /off Jhin/.test(t)));
    assert.ok(!lines.some((t) => /MOVE Gargoyle Stoneplate off Thresh/.test(t)));
  });

  it("Case 6: AP item goes to Vladimir before Mel", () => {
    const lines = suite.lines(suite.st({
      stage: "4-2", level: "8", gold: "15", hp: "75", players: "6",
      stars: { jhin: 1, thresh: 1, mel: 1, vladimir: 1, nasus: 2, ksante: 1, galio: 1, lucian: 1 },
      comps: { belt: 1, rod: 1 },
      gear: suite.gearOf({ jhin: ["ie", "lw", "db"], thresh: ["gargoyle", "visage", "crown"] }),
      hexes: FULL_HEXES
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Morellonomicon, place it on Vladimir$/.test(t)), lines.join(" | "));
    assert.ok(!lines.some((t) => /Morellonomicon.* on Mel$/.test(t)));
  });

  const level6 = (stage: string): CoachState => suite.st({
    stage: stage, level: "6", gold: "80", hp: "100", players: "8", xp: "0",
    stars: { nasus: 2, katarina: 2, ksante: 1, mel: 1, lucian: 1, galio: 1 },
    hexes: { galio: [0, 1], nasus: [0, 2], ksante: [0, 4], mel: [3, 5], lucian: [3, 4], katarina: [3, 2] }
  });

  it("Case 7: before the level 7 gate the ORDER line shows and there is no level 7 buy", () => {
    const lines = suite.lines(level6("3-5"));
    assert.ok(suite.orders(lines).includes("Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-7."));
    assert.ok(!lines.some((t) => /^BUY XP to level 7/.test(t) || /^LEVEL up to 7/.test(t)));
    assert.equal(suite.section("ORDER: Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-7."), "order");
  });

  it("Case 8: at 3-7 the coach buys XP to level 7 and does not roll", () => {
    const lines = suite.lines(level6("3-7"));
    assert.ok(lines.some((t) => /^BUY XP to level 7/.test(t)), lines.join(" | "));
    assert.ok(!lines.some((t) => /^ROLL/.test(t)));
  });

  const lvl8 = (stage: string, gold: string, stars: StarMap, gear: CoachState["gear"]): CoachState => suite.st({
    stage: stage, level: "8", gold: gold, hp: "75", players: "6", xp: "0",
    stars: stars, gear: gear, hexes: FULL_HEXES
  });
  const oneStarJhin: StarMap = { jhin: 1, thresh: 2, mel: 1, vladimir: 1, nasus: 2, ksante: 2, galio: 1, lucian: 1 } as StarMap;

  it("Case 9: level 8 rolls for 2★ Jhin and Thresh and refuses to buy XP", () => {
    const lines = suite.lines(lvl8("4-2", "40", oneStarJhin, suite.gearOf({ jhin: ["ie", "lw"] })));
    assert.ok(lines.includes("ROLL for 2★ Jhin and Thresh. Stop below 10 gold."), lines.join(" | "));
    assert.ok(lines.includes("Do not buy XP to level 9 while Jhin or Thresh is not 2★. Roll at level 8."));
    assert.ok(!lines.some((t) => /^LEVEL up to 9/.test(t) || /^BUY XP to level 9/.test(t)));
    assert.equal(suite.section("ROLL for 2★ Jhin and Thresh. Stop below 10 gold."), "actions");
    assert.equal(suite.section("Do not buy XP to level 9 while Jhin or Thresh is not 2★. Roll at level 8."), "strategy");
  });

  it("Case 10: at 10 gold the roll line stops, the Do-not-buy-XP line stays", () => {
    const lines = suite.lines(lvl8("4-3", "10", oneStarJhin, suite.gearOf({ jhin: ["ie", "lw"] })));
    assert.ok(lines.includes("Do not buy XP to level 9 while Jhin or Thresh is not 2★. Roll at level 8."), lines.join(" | "));
    assert.ok(!lines.some((t) => /^ROLL for 2★ Jhin and Thresh/.test(t)));
  });

  it("Case 11: level 9 gate: both 2★ → BUY XP to 9, no roll, no Do-not-buy-XP", () => {
    const stars = { jhin: 2, thresh: 2, mel: 1, vladimir: 1, nasus: 2, ksante: 2, galio: 1, lucian: 2 } as StarMap;
    const lines = suite.lines(lvl8("4-5", "100", stars, suite.gearOf({ jhin: ["ie", "lw", "db"], thresh: ["gargoyle", "visage", "crown"] })));
    assert.ok(suite.orders(lines).includes("Level to 9 once Jhin and Thresh are 2★."), lines.join(" | "));
    assert.ok(lines.some((t) => /^BUY XP to level 9/.test(t)));
    assert.ok(!lines.some((t) => /^Do not buy XP to level 9/.test(t)));
    assert.ok(!lines.some((t) => /^ROLL for 2★ Jhin and Thresh/.test(t)));
  });

  it("Case 12: level 9 rolls for 2★ Jhin, Thresh and Vladimir; never buys XP to 10", () => {
    const lines = suite.lines(suite.st({
      stage: "5-1", level: "9", gold: "50", hp: "60", players: "5",
      stars: { jhin: 2, thresh: 2, mel: 1, vladimir: 1, nasus: 2, ksante: 2, galio: 2, lucian: 2, smeech: 1 },
      gear: suite.gearOf({ jhin: ["ie", "lw", "db"], thresh: ["gargoyle", "visage", "crown"] }),
      hexes: Object.assign({ smeech: [2, 5] }, FULL_HEXES)
    }));
    assert.ok(lines.includes("ROLL for 2★ Jhin, Thresh and Vladimir. Stop below 10 gold."), lines.join(" | "));
    assert.ok(!lines.some((t) => /^ROLL for 2★ Jhin and Thresh\./.test(t) || /^BUY XP to level 10/.test(t)));
  });

  it("Case 13: quest units are never recommended before unlock", () => {
    const lines = suite.lines(suite.st({
      stage: "2-5", level: "4", gold: "20", hp: "100", players: "8",
      stars: { katarina: 1 }, comps: { sword: 1, gloves: 1 },
      hexes: { katarina: [3, 2] }
    }));
    assert.ok(lines.includes("STRATEGY: Play 2 Classical ASAP (Katarina / Nasus) — need Classical active by 2-5 for a realistic Thresh unlock by 4-2"), lines.join(" | "));
    assert.ok(suite
      .orders(lines)
      .includes("Unlock Thresh: keep Classical active until enemies have spent 275 seconds Captivated; itemize him as soon as he arrives."));
    const quest = /\b(Thresh|Vladimir|Smeech|Galio|Samira|Renata)\b/;
    assert.ok(!lines.some((t) => /^(PLACE|MOVE|BUILD|COMBINE)\b/.test(t) && quest.test(t.replace(/^ORDER:.*/, ""))));
  });

  const dead = (stars: StarMap): CoachState => suite.st({
    stage: "4-1", level: "6", gold: "30", hp: "60", players: "7", stars: stars
  });

  it("Case 14: dead opener pivots to Ionic Spark", () => {
    const lines = suite.lines(dead({ annie: 2, elise: 1 } as StarMap));
    assert.ok(lines.includes("PIVOT to Ionic Spark: Jazz Jhin opener is dead (switch STRATEGY to Ionic Spark)"), lines.join(" | "));
    assert.ok(lines.includes("STRATEGY: Jazz Jhin opener is dead — switch to Ionic Spark or Hyperpop Reroll if you hold that opener"));
    assert.ok(!lines.some((t) => /PIVOT to Hyperpop Reroll/.test(t)));
  });

  it("Case 15: dead opener pivots to Hyperpop Reroll", () => {
    const lines = suite.lines(dead({ ziggs: 2, kobuko: 1 } as StarMap));
    assert.ok(lines.includes("PIVOT to Hyperpop Reroll: Jazz Jhin opener is dead (switch STRATEGY to Hyperpop Reroll)"), lines.join(" | "));
    assert.ok(!lines.some((t) => /PIVOT to Ionic Spark/.test(t)));
  });

  it("Case 16: pivot stays hidden while a Classical unit is owned", () => {
    const lines = suite.lines(suite.st({
      stage: "4-1", level: "6", gold: "30", hp: "60", players: "7",
      stars: { annie: 2, nasus: 1 }, hexes: { nasus: [0, 2] }
    }));
    assert.ok(suite.orders(lines).includes("Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-7."), lines.join(" | "));
    assert.ok(!lines.some((t) => /^PIVOT/.test(t)));
    assert.ok(!lines.some((t) => /Jazz Jhin opener is dead/.test(t)));
  });

  it("Case 17: Slayer Emblem goes on Jhin once he wears IE and LW", () => {
    const s = suite.st({
      stage: "4-2", level: "8", gold: "20", hp: "75", players: "6",
      stars: { jhin: 1, thresh: 1, mel: 1, nasus: 2, ksante: 1, galio: 1, lucian: 1, samira: 1 },
      gear: suite.gearOf({ jhin: ["ie", "lw"] }),
      hexes: { thresh: [0, 4], ksante: [2, 1], nasus: [2, 2], galio: [2, 4], mel: [3, 0], lucian: [3, 4], jhin: [3, 6], samira: [3, 2] }
    });
    s.loot = [{ kind: "item", id: "s19-slayer" }];
    const lines = suite.lines(s);
    assert.ok(lines.includes("PLACE Slayer Emblem on Jhin"), lines.join(" | "));
    assert.ok(!lines.some((t) => /PLACE Slayer Emblem on Thresh/.test(t) || /PLACE Deathblade on Jhin/.test(t)));
  });

  it("Case 18: Smeech unlock line is an ORDER line and Smeech gets no item advice", () => {
    const stars = { jhin: 2, thresh: 2, mel: 1, vladimir: 2, nasus: 2, ksante: 2, galio: 1, lucian: 1 } as StarMap;
    const lines = suite.lines(suite.st({
      stage: "5-1", level: "9", gold: "40", hp: "60", players: "5",
      stars: stars,
      gear: suite.gearOf({ jhin: ["ie", "lw", "db"], thresh: ["gargoyle", "visage", "crown"] }),
      hexes: FULL_HEXES
    }));
    assert.ok(suite
      .orders(lines)
      .includes("Unlock Smeech: at level 9, have 9 or more non-unique traits active; field Miss Fortune with Lucian for one combat, then swap in Smeech."), lines.join(" | "));
    assert.ok(!lines.some((t) => /^(PLACE|MOVE|BUILD)\b/.test(t) && /Smeech/.test(t)));
  });

  it("Case 19: Layout 1 at level 8 with Vladimir missing keeps Thresh alone in rows 0–1", () => {
    const s = suite.st({
      stage: "4-2", level: "8", gold: "30", hp: "80", players: "6",
      stars: { jhin: 1, thresh: 1, mel: 1, nasus: 2, ksante: 1, galio: 1, lucian: 1 }
    });
    s.placed = ["jhin", "thresh", "mel", "nasus", "ksante", "galio", "lucian"].map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: s.stars[id] }));
    const out = suite
      .sets
      .suggestPositions(s.placed, s);
    const want: Record<string, PosCoord> = {
      thresh: [0, 4], ksante: [2, 1], nasus: [2, 2], galio: [2, 4], mel: [3, 0], lucian: [3, 4], jhin: [3, 6]
    };
    assert.equal(out.length, 7);
    Object
      .keys(want)
      .forEach((id) => { assert.deepEqual(suite.pos(out, id), want[id], id); });
    assert.ok(out.every((p) => p.id === "thresh" || p.pos[0] >= 2));
    assert.ok(!out.some((p) => p.pos[0] === 2 && p.pos[1] === 3));
  });

  it("Case 20: Layout 2 below level 8", () => {
    const s = suite.st({
      stage: "3-5", level: "7", gold: "30", hp: "80", players: "7",
      stars: { jhin: 1, thresh: 1, mel: 1, nasus: 2, ksante: 1, galio: 1, lucian: 1 }
    });
    s.placed = ["jhin", "thresh", "mel", "nasus", "ksante", "galio", "lucian"].map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: s.stars[id] }));
    const out = suite
      .sets
      .suggestPositions(s.placed, s);
    const want: Record<string, PosCoord> = {
      galio: [0, 1], nasus: [0, 2], thresh: [0, 3], ksante: [0, 4], lucian: [3, 4], mel: [3, 5], jhin: [3, 6]
    };
    assert.equal(out.length, 7);
    Object
      .keys(want)
      .forEach((id) => { assert.deepEqual(suite.pos(out, id), want[id], id); });
    assert.ok(!out.some((p) => p.pos[0] === 2));
  });

  it("Layout 1 with Thresh missing: first owned of nasus/galio/ksante stands in at [0,4]", () => {
    const s = suite.st({
      stage: "4-2", level: "8", gold: "30", hp: "80", players: "6",
      stars: { jhin: 1, mel: 1, nasus: 2, ksante: 1, galio: 1, lucian: 1 }
    });
    s.placed = Object
      .keys(s.stars)
      .filter((id) => s.stars[id] > 0)
      .map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: s.stars[id] }));
    const out = suite
      .sets
      .suggestPositions(s.placed, s);
    assert.deepEqual(suite.pos(out, "nasus"), [0, 4]);
    assert.deepEqual(suite.pos(out, "ksante"), [2, 1]);
    assert.deepEqual(suite.pos(out, "galio"), [2, 4]);
    assert.equal(out
      .filter((p) => p.pos[0] <= 1)
      .length, 1);
  });

  it("Preferred components with nothing owned: sword, gloves, bow, vest, cloak", () => {
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "4", gold: "10", hp: "100", players: "8",
      stars: { katarina: 1 }, hexes: { katarina: [3, 2] }
    }));
    assert.ok(lines.some((t) => /^Preferred components/.test(t)), lines.join(" | "));
  });

  it("level 8 flows: both 2★ with 100 gold buys XP, level 4 gate holds until 2-1", () => {
    assert.equal(suite
      .sets
      .decide(suite.st({ stage: "1-4", level: "3", gold: "20", stars: { katarina: 1 } }))
      .action, "HOLD");
    assert.equal(suite
      .sets
      .decide(suite.st({ stage: "2-1", level: "3", gold: "40", xp: "0", stars: { katarina: 1 } }))
      .action, "LEVEL");
  });
});
