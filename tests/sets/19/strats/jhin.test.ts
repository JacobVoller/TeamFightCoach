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

/** Level 9 full board (Case 27): wall in row 0 (Smeech outside), ranged line along row 3. */
const FULL_HEXES: Record<string, PosCoord> = {
  thresh: [0, 3],
  nasus: [0, 4],
  ksante: [0, 2],
  galio: [0, 5],
  jhin: [3, 6],
  mel: [3, 5],
  vladimir: [3, 4],
  lucian: [3, 3]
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
    assert.deepEqual(JSON.parse(JSON.stringify(suite.sets.strategiesForSet("set19").map((s) => s.id))), ["hyperpop-reroll", "ionic", "jhin", "kda", "jaxdd", "renegade-reroll"]);
  });

  it("Units strip follows the most-likely-obtained order; fielding BOARD_PRIO is unchanged", () => {
    suite.activate();
    const strat = JSON.parse(JSON.stringify(suite
      .ctx
      .set19JhinStrategy));
    const strip: string[] = JSON.parse(JSON.stringify(suite
      .sets
      .activeStrategy()
      .rankOrder));
    assert.deepEqual(strip, [
      "katarina", "samira", "nasus", "renata", "lucian", "ksante",
      "thresh", "galio", "jhin", "mel", "vladimir", "smeech"
    ]);
    assert.deepEqual(strip, strat.STRIP_ORDER);
    assert.equal(new Set(strip).size, strip.length);
    assert.deepEqual(
      strat.BOARD_PRIO.concat(strat.EARLY_BODIES).slice().sort(),
      strip.slice().sort()
    );
    assert.deepEqual(strat.BOARD_PRIO, ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"]);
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
    const tip = "STRATEGY: Move Infinity Edge from Samira to Jhin as soon as you get a Reforger";
    assert.ok(lines.includes(tip), lines.join(" | "));
    assert.equal(suite.section(tip), "strategy");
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

  const L4 = "- Level 4 at 2-1 — natural XP";
  const L5 = "- Level 5 at 2-5 — buy XP (~4 gold)";
  const L6 = "- Level 6 at 3-2 — buy XP (~12 gold)";
  const L7 = "- Level 7 at 3-7 — buy XP (~24 gold)";
  const levelingBody = (...bullets: string[]): string => ["Leveling:"]
    .concat(bullets)
    .join("\n");
  /** Bullets expected at each player level (milestones at or below the level are dropped). */
  const EXPECTED_BULLETS: Record<string, string[]> = {
    "3": [L4, L5, L6, L7],
    "4": [L5, L6, L7],
    "5": [L6, L7],
    "6": [L7],
    "7": [],
    "8": []
  };
  const levelState = (level: string, stage = "3-5"): CoachState => suite.st({
    stage: stage, level: level, gold: "80", hp: "100", players: "8", xp: "0",
    stars: { nasus: 2, katarina: 2, ksante: 1, mel: 1, lucian: 1, galio: 1 },
    hexes: { galio: [0, 1], nasus: [0, 2], ksante: [0, 4], mel: [3, 5], lucian: [3, 4], katarina: [3, 2] }
  });
  const levelingStep = (s: CoachState): string | undefined => suite
    .lines(s)
    .find((t) => /^ORDER: Leveling:/.test(t));

  it("Case 7: before the level 7 gate the ORDER line shows and there is no level 7 buy", () => {
    const lines = suite.lines(level6("3-5"));
    assert.ok(suite.orders(lines).includes(levelingBody(L7)));
    assert.ok(!lines.some((t) => /^BUY XP to level 7/.test(t) || /^LEVEL up to 7/.test(t)));
    assert.equal(suite.section(`ORDER: ${levelingBody(L7)}`), "order");
  });

  it("Leveling ORDER is a 'Leveling:' header plus one sub-line per still-ahead level with natural-vs-buy wording", () => {
    const state = suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8", xp: "0",
      stars: { nasus: 1, samira: 1, katarina: 1 },
      hexes: { nasus: [0, 2], samira: [3, 3], katarina: [3, 2] }
    });
    const step = levelingStep(state);
    assert.ok(step, suite.lines(state).join(" | "));
    assert.equal(step, `ORDER: ${levelingBody(L4, L5, L6, L7)}`);
    assert.equal(suite.section(step!), "order");

    const body = step!
      .replace(/^ORDER:\s*/, "")
      .split("\n");
    assert.equal(body.length, 5, "header + four sub-lines");
    assert.equal(body[0], "Leveling:");
    assert.ok(body.slice(1).every((l) => l.startsWith("- ")), "sub-lines use the '- ' sub-list marker");
    assert.deepEqual(body.slice(1), [L4, L5, L6, L7]);
    assert.ok(!/Level 4 at 2-1, 5 at 2-5/.test(step!), "old single-line phrasing is gone");
  });

  it("Leveling ORDER drops every bullet at or below the player's level (levels 3-8)", () => {
    Object
      .keys(EXPECTED_BULLETS)
      .forEach((lvl) => {
      const step = levelingStep(levelState(lvl));
      const want = EXPECTED_BULLETS[lvl];

      if (want.length === 0) {
        assert.equal(step, undefined, `level ${lvl}: the whole Leveling step is omitted`);
        return;
      }

      assert.equal(step, `ORDER: ${levelingBody(...want)}`, `level ${lvl}`);
      assert.equal(suite.section(step!), "order");
      const shown = step!
        .split("\n")
        .slice(1);
      shown.forEach((b) => {
        const n = Number(/Level (\d)/.exec(b)![1]);
        assert.ok(n > Number(lvl), `level ${lvl}: bullet "${b}" is above the current level`);
      });
    });
    const at5 = levelingStep(levelState("5"))!;
    assert.ok(!/Level 4 at 2-1/.test(at5), "level 5 player no longer sees the Level 4 bullet");
    assert.ok(!/Level 5 at 2-5/.test(at5), "level 5 player no longer sees the Level 5 bullet");
    assert.ok(/Level 6 at 3-2/.test(at5) && /Level 7 at 3-7/.test(at5));
  });

  it("Leveling ORDER is a pure function of the level: it updates when the level changes", () => {
    const seq = ["3", "4", "5", "6", "7", "5", "3"];
    const got = seq.map((lvl) => levelingStep(levelState(lvl)));
    seq.forEach((lvl, i) => {
      const want = EXPECTED_BULLETS[lvl];
      assert.equal(got[i], want.length
        ? `ORDER: ${levelingBody(...want)}`
        : undefined, `level ${lvl} (render ${i})`);
    });
    // Same state object, level edited in place.
    const st = levelState("3");
    assert.equal(levelingStep(st), `ORDER: ${levelingBody(L4, L5, L6, L7)}`);
    st.level = "5";
    assert.equal(levelingStep(st), `ORDER: ${levelingBody(L6, L7)}`);
  });

  it("every Leveling ORDER variant has fixed-copy (action-copy) coverage so tooltips/copy resolve it", () => {
    const lookup = (suite.ctx as unknown as { proseReasonCodeForText: (t: string) => string | null }).proseReasonCodeForText;
    ["3", "4", "5", "6"].forEach((lvl) => {
      const step = levelingStep(levelState(lvl))!;
      assert.ok(lookup(step), `level ${lvl}: "${step}" has an action-copy entry`);
    });
  });

  it("Leveling ORDER falls back to level 3 behavior (all four bullets) for a missing/invalid level", () => {
    ["", "abc", "0", "-2"].forEach((bad) => {
      assert.equal(levelingStep(levelState(bad)), `ORDER: ${levelingBody(L4, L5, L6, L7)}`, `level "${bad}"`);
    });
  });

  it("Leveling ORDER labels match the economy model (level 3, 0 XP at 1-2; +2 XP per round; 4 XP = 4 gold)", () => {
    // Natural XP at the start of each checkpoint round vs the cumulative XP the level needs.
    const roundsBefore = (stage: string): number => {
      // Stage 1 contributes 1-2, 1-3, 1-4 (3 rounds); every later stage has 7 rounds.
      const [s, r] = stage
        .split("-")
        .map(Number);
      return 3 + 7 * (s - 2) + (r - 1);
    };
    const need = (to: number): number => suite
      .state
      .xpToReach(3, 0, to, false);
    const gold = (xp: number): number => suite
      .state
      .goldToBuyXp(xp);
    const checkpoints: Array<[number, string]> = [[4, "2-1"], [5, "2-5"], [6, "3-2"], [7, "3-7"]];
    let prevGold = 0;
    const labels = checkpoints.map(([lvl, stage]) => {
      const natural = 2 * roundsBefore(stage);
      const deficit = Math.max(0, need(lvl) - natural);
      const total = gold(deficit);
      const step = total - prevGold;
      prevGold = total;
      return deficit === 0
        ? `- Level ${lvl} at ${stage} — natural XP`
        : `- Level ${lvl} at ${stage} — buy XP (~${step} gold)`;
    });
    // Labels are the stable level-3 plan figures; dropping earlier bullets never rewrites the later ones.
    const state3 = suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8", xp: "0",
      stars: { nasus: 1, samira: 1, katarina: 1 },
      hexes: { nasus: [0, 2], samira: [3, 3], katarina: [3, 2] }
    });
    assert.deepEqual(levelingStep(state3)!.split("\n").slice(1), labels);
    [4, 5, 6].forEach((lvl) => {
      assert.deepEqual(
        levelingStep(levelState(String(lvl)))!.split("\n").slice(1),
        labels.slice(lvl - 3),
        `level ${lvl} keeps the remaining labels unchanged`
      );
    });
  });

  it("Leveling ORDER keeps its show/hide condition (hidden once level 7 or higher)", () => {
    const hasLeveling = (s: CoachState): boolean => suite
      .lines(s)
      .some((t) => /^ORDER: Leveling:\n- /.test(t));
    assert.equal(hasLeveling(level6("2-1")), true, "level 6 shows it");
    assert.equal(hasLeveling(suite.st({
      stage: "2-1", level: "4", gold: "10", hp: "100", players: "8", xp: "0",
      stars: { nasus: 1, samira: 1, katarina: 1 },
      hexes: { nasus: [0, 2], samira: [3, 3], katarina: [3, 2] }
    })), true, "level 4 still shows the step (bullets 5, 6, 7)");
    assert.equal(hasLeveling(suite.st({
      stage: "3-7", level: "7", gold: "80", hp: "100", players: "8", xp: "0",
      stars: { nasus: 2, katarina: 2, ksante: 1, mel: 1, lucian: 1, galio: 1 },
      hexes: { galio: [0, 1], nasus: [0, 2], ksante: [0, 4], mel: [3, 5], lucian: [3, 4], katarina: [3, 2] }
    })), false, "level 7 hides it");
    assert.equal(hasLeveling(lvl8("4-2", "40", oneStarJhin, suite.gearOf({ jhin: ["ie", "lw"] }))), false, "level 8 hides it");
  });

  it("Slam ORDER is a 'Slam:' header plus two sub-lines ('+' and 'or' joins) in the ORDER callout", () => {
    const state = suite.st({
      stage: "2-1", level: "4", gold: "10", hp: "100", players: "8", xp: "0",
      stars: { nasus: 1, samira: 1, katarina: 1 },
      hexes: { nasus: [0, 2], samira: [3, 3], katarina: [3, 2] }
    });
    const lines = suite.lines(state);
    const slam = lines.find((t) => /^ORDER: Slam:/.test(t));
    assert.ok(slam, lines.join(" | "));
    assert.equal(
      slam,
      "ORDER: Slam:\n- Infinity Edge + Last Whisper on Samira or Katarina\n- Gargoyle Stoneplate on Nasus"
    );
    assert.equal(suite.section(slam!), "order");

    const body = slam!
      .replace(/^ORDER:\s*/, "")
      .split("\n");
    assert.equal(body.length, 3, "header + two sub-lines");
    assert.equal(body[0], "Slam:");
    assert.ok(body.slice(1).every((l) => l.startsWith("- ")), "sub-lines use the '- ' sub-list marker");
    const [first, second] = body
      .slice(1)
      .map((l) => l.replace(/^- /, ""));
    assert.equal(first
      .split(" on ")
      .length, 2);
    const [items, units] = first.split(" on ");
    assert.deepEqual(items.split(" + "), ["Infinity Edge", "Last Whisper"]);
    assert.deepEqual(units.split(" or "), ["Samira", "Katarina"]);
    assert.deepEqual(second.split(" on "), ["Gargoyle Stoneplate", "Nasus"]);
    assert.ok(body.every((l) => l
      .trim()
      .length > 0 && !/\bon\s*$|\+\s*$|\bor\s*$/.test(l)), "no empty or dangling sub-line");
    assert.ok(!/ and /.test(slam!), "old 'and' phrasing is gone");
  });

  it("Slam ORDER keeps its show/hide conditions", () => {
    const hasSlam = (s: CoachState): boolean => suite
      .lines(s)
      .some((t) => /^ORDER: Slam:\n- /.test(t));
    assert.equal(hasSlam(level6("3-5")), true, "level 6, Jhin and Thresh unowned");
    assert.equal(hasSlam(lvl8("4-2", "40", oneStarJhin, suite.gearOf({ jhin: ["ie", "lw"] }))), false, "level 8 hides it");
    const owned = suite.st({
      stage: "3-5", level: "6", gold: "80", hp: "100", players: "8", xp: "0",
      stars: { jhin: 1, thresh: 1, nasus: 2, katarina: 2, ksante: 1, mel: 1, lucian: 1, galio: 1 },
      hexes: { galio: [0, 1], nasus: [0, 2], ksante: [0, 4], mel: [3, 5], lucian: [3, 4], katarina: [3, 2], jhin: [3, 3], thresh: [0, 3] }
    });
    assert.equal(hasSlam(owned), false, "Jhin and Thresh both owned hides it");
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
    const quest = /\b(Thresh|Vladimir|Smeech|Galio|Samira)\b/;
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
    assert.ok(suite.orders(lines).includes(levelingBody(L7)), lines.join(" | "));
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

  /** Level-`level` state with every id owned (1★) and placed on [3,3]; `gear` maps unit id → item ids. */
  function boardOf(level: string, ids: string[], gear?: Record<string, string[]>): { s: CoachState; out: PlacedUnit[] } {
    const stars: Record<string, number> = {};
    ids.forEach((id) => { stars[id] = 1; });
    const s = suite.st({
      stage: "4-2", level: level, gold: "30", hp: "80", players: "6", stars: stars,
      gear: gear
        ? suite.gearOf(gear)
        : undefined
    });
    s.placed = ids.map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 }));
    return { s: s, out: suite
      .sets
      .suggestPositions(s.placed, s) };
  }

  function assertHexes(out: PlacedUnit[], want: Record<string, PosCoord>): void {
    assert.equal(out.length, Object
      .keys(want)
      .length, out.map((p) => p.id).join(","));
    Object
      .keys(want)
      .forEach((id) => { assert.deepEqual(suite.pos(out, id), want[id], id); });
  }

  const rowsOf = (out: PlacedUnit[], rows: number[]): string[] => out
    .filter((p) => rows.indexOf(p.pos[0]) >= 0)
    .map((p) => p.id);

  it("Case 19: level 3 Nasus + Katarina + Renata — Katarina stands next to Nasus in the front row", () => {
    const { out } = boardOf("3", ["nasus", "katarina", "renata"]);
    assertHexes(out, { nasus: [0, 3], katarina: [0, 4], renata: [3, 6] });
    assert.ok(suite.pos(out, "katarina")![0] <= 1, "Katarina is melee: never row 3");
  });

  it("Case 20: level 5 Samira holding IE + LW takes the back corner, Renata follows", () => {
    const { out } = boardOf("5", ["nasus", "katarina", "samira", "renata"], { samira: ["ie", "lw"] });
    assertHexes(out, { nasus: [0, 3], katarina: [0, 4], samira: [3, 6], renata: [3, 5] });
  });

  it("Case 21: level 6 mixed board", () => {
    const { out } = boardOf("6", ["jhin", "thresh", "nasus", "mel", "katarina", "samira"]);
    assertHexes(out, { thresh: [0, 3], nasus: [0, 4], katarina: [0, 2], jhin: [3, 6], mel: [3, 5], samira: [3, 4] });
  });

  it("Case 22: level 7 without Vladimir — quest rule off, wall in row 0, nothing in row 2", () => {
    const { out } = boardOf("7", ["jhin", "thresh", "mel", "nasus", "ksante", "galio", "lucian"]);
    assertHexes(out, { thresh: [0, 3], nasus: [0, 4], ksante: [0, 2], galio: [0, 5], jhin: [3, 6], mel: [3, 5], lucian: [3, 4] });
    assert.equal(rowsOf(out, [2]).length, 0);
  });

  it("Case 23: level 8 without Vladimir — quest rule on, exactly one unit in rows 0–1", () => {
    const { out } = boardOf("8", ["jhin", "thresh", "mel", "nasus", "ksante", "galio", "lucian", "katarina"]);
    assertHexes(out, {
      thresh: [0, 3], nasus: [2, 3], ksante: [2, 4], galio: [2, 2], katarina: [2, 5], jhin: [3, 6], mel: [3, 5], lucian: [3, 4]
    });
    assert.equal(rowsOf(out, [0, 1]).length, 1);
  });

  it("Case 24: level 8 old Case 19 board — quest rule keeps Thresh alone in front", () => {
    const { out } = boardOf("8", ["jhin", "thresh", "mel", "nasus", "ksante", "galio", "lucian"]);
    assertHexes(out, { thresh: [0, 3], nasus: [2, 3], ksante: [2, 4], galio: [2, 2], jhin: [3, 6], mel: [3, 5], lucian: [3, 4] });
  });

  it("Case 25: level 8 without Thresh — Nasus is the lone front unit, the rest stand in row 2", () => {
    const { out } = boardOf("8", ["jhin", "mel", "nasus", "ksante", "galio", "lucian"]);
    assertHexes(out, { nasus: [0, 3], ksante: [2, 3], galio: [2, 4], jhin: [3, 6], mel: [3, 5], lucian: [3, 4] });
    assert.deepEqual(JSON.parse(JSON.stringify(rowsOf(out, [0, 1]))), ["nasus"]);
  });

  it("Case 26: level 8 with Vladimir owned — quest over, tanks in row 0", () => {
    const { out } = boardOf("8", ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian"]);
    assertHexes(out, {
      thresh: [0, 3], nasus: [0, 4], ksante: [0, 2], galio: [0, 5], jhin: [3, 6], mel: [3, 5], vladimir: [3, 4], lucian: [3, 3]
    });
  });

  it("Case 27: level 9 full board is the FULL_HEXES layout", () => {
    const { out } = boardOf("9", ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"]);
    assertHexes(out, Object.assign({ smeech: [0, 1] as PosCoord }, FULL_HEXES));
  });

  it("Case 28: stable — input order, input hexes and repeat calls change nothing; adding a unit leaves the back group alone", () => {
    const ids = ["jhin", "thresh", "nasus", "mel", "katarina", "samira"];
    const base = boardOf("6", ids);
    const want = JSON.stringify(base.out.map((p) => [p.id, p.pos]).sort());
    const again = (placed: PlacedUnit[]): string => JSON.stringify(suite
      .sets
      .suggestPositions(placed, base.s)
      .map((p) => [p.id, p.pos])
      .sort());

    assert.equal(again(base.s.placed.slice().reverse()), want, "reversed input");
    assert.equal(again(base.s.placed.map((p, i) => Object.assign({}, p, { pos: [i % 4, (i * 3) % 7] as PosCoord }))), want, "scrambled hexes");
    assert.equal(again(base
      .s
      .placed), want, "second call");

    const grown = boardOf("7", ids.concat("ksante"));
    ["jhin", "mel", "samira"].forEach((id) => {
      assert.deepEqual(suite.pos(grown.out, id), suite.pos(base.out, id), `${id} back hex unchanged`);
    });
  });

  it("Case 29: role rule — range <= 1 never stands in row 3, range >= 2 only in row 3", () => {
    const boards: Array<[string, string[]]> = [
      ["3", ["nasus", "katarina", "renata"]],
      ["5", ["nasus", "katarina", "samira", "renata"]],
      ["6", ["jhin", "thresh", "nasus", "mel", "katarina", "samira"]],
      ["7", ["jhin", "thresh", "mel", "nasus", "ksante", "galio", "lucian"]],
      ["8", ["jhin", "thresh", "mel", "nasus", "ksante", "galio", "lucian", "katarina"]],
      ["8", ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian"]],
      ["9", ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"]],
      ["10", ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech", "rell"]]
    ];
    boards.forEach(([level, ids]) => {
      const { out } = boardOf(level, ids);
      assert.equal(out.length, ids.length, `${level}: ${ids.join(",")}`);
      out.forEach((p) => {
        const range = suite.ctx.UNIT[p.id].range as number;
        if (range <= 1)
          assert.ok(p.pos[0] <= 2, `${p.id} (melee) at level ${level}: ${p.pos}`);
        else
          assert.equal(p.pos[0], 3, `${p.id} (ranged) at level ${level}`);
      });
    });
  });

  it("Case 30: placementNotes flags a melee unit in the back and nothing when she is in the front", () => {
    const s = suite.st({
      stage: "2-1", level: "4", gold: "10", hp: "100", players: "8",
      stars: { nasus: 1, katarina: 1, renata: 1 }
    });
    const at = (kat: PosCoord): PlacedUnit[] => [
      { id: "nasus", pos: [0, 3], stars: 1 },
      { id: "katarina", pos: kat, stars: 1 },
      { id: "renata", pos: [3, 6], stars: 1 }
    ];

    const wrong = suite
      .sets
      .placementNotes(at([3, 2]), s);
    assert.ok(wrong.notes.includes("MOVE Katarina to the front row"), wrong.notes.join(" | "));
    assert.equal(wrong
      .bad
      .katarina, true);

    const right = suite
      .sets
      .placementNotes(at([0, 4]), s);
    assert.equal(right
      .notes
      .filter((n) => /^MOVE/.test(n))
      .length, 0, right.notes.join(" | "));
    assert.equal(!!right
      .bad
      .katarina, false);
  });
  it("GUIDANCE Components with nothing owned: sword, gloves, bow, vest, cloak", () => {
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "4", gold: "10", hp: "100", players: "8",
      stars: { katarina: 1 }, hexes: { katarina: [3, 2] }
    }));
    assert.ok(lines.some((t) => suite
      .ctx
      .guidance
      .kindOf(t) === "guidance"), lines.join(" | "));
    assert.ok(!lines.some((t) => /^Preferred components|^Need\b/.test(t)), "legacy Preferred / Need lines are gone");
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

  describe("component already worn by another unit", () => {
    const board = (reforger: string, worn: string | null, bench: number): SuggestedAction[] => {
      const s = suite.st({
        stage: "2-1", level: "4", gold: "35", hp: "100", players: "8", reforger: reforger,
        stars: { nasus: 1, katarina: 1, renata: 1, samira: 1 },
        comps: bench
          ? { rod: bench }
          : {}
      });
      if (worn)
        s.gear[worn] = [{ kind: "comp", id: "rod" }, null, null];

      s.placed = ["nasus", "katarina", "renata", "samira"].map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 }));
      const focus = suite
        .sets
        .decide(s);
      return suite
        .sets
        .suggestedActions(
          s,
          focus,
          suite
            .sets
            .placementNotes(s.placed, s),
          suite
            .sets
            .itemNotes(s),
          suite
            .sets
            .suggestBuilds(s, focus.eclipse)
        );
    };
    const rodLines = (acts: SuggestedAction[]): SuggestedAction[] => acts.filter((a) => /Needlessly Large Rod/.test(a.text) && /^(PLACE|MOVE)/.test(a.text));

    it("rod on the bench: clickable PLACE on Nasus, reason unchanged", () => {
      const lines = rodLines(board("0", null, 1));
      assert.equal(lines.length, 1);
      assert.equal(lines[0].text, "PLACE Needlessly Large Rod on Nasus");
      assert.equal(lines[0].why, "for Crownguard");
      assert.equal(lines[0].place!.from, undefined);
    });

    it("rod worn by another unit, no Reforger: no relocate advice (it would need a Reforger)", () => {
      assert.equal(rodLines(board("0", "renata", 0)).length, 0);
    });

    it("rod worn by another unit, Reforger available: clickable MOVE with reason 'better fit; Crownguard'", () => {
      const lines = rodLines(board("1", "renata", 0));
      assert.equal(lines.length, 1);
      assert.equal(lines[0].text, "MOVE Needlessly Large Rod off Renata onto Nasus");
      assert.equal(lines[0].why, "better fit; Crownguard");
      assert.deepEqual(JSON.parse(JSON.stringify(lines[0].place)), { comp: "rod", unit: "nasus", from: "renata" });
    });

    it("rod already on its best holder: no advice", () => {
      assert.equal(rodLines(board("2", "nasus", 0)).length, 0);
    });
  });});

describe("set19-jhin GUIDANCE Components are live", () => {
  const item = (id: string): Equip => ({ kind: "item", id: id });
  const comp = (id: string): Equip => ({ kind: "comp", id: id });
  const base = { stage: "2-1", level: "4", gold: "10", hp: "100", players: "8" };
  const early = {
    stars: { katarina: 1, samira: 1, nasus: 1 },
    hexes: { katarina: [0, 3] as PosCoord, samira: [3, 3] as PosCoord, nasus: [0, 4] as PosCoord }
  };
  const late = {
    level: "8",
    stars: { jhin: 1, thresh: 1, mel: 1, vladimir: 1, katarina: 1 },
    hexes: { jhin: [3, 6] as PosCoord, thresh: [0, 3] as PosCoord, mel: [3, 5] as PosCoord, vladimir: [3, 4] as PosCoord, katarina: [0, 4] as PosCoord }
  };

  /** The GUIDANCE sub-bullets (Components and Items) of a state. */
  const guideOf = (s: CoachState): GuidanceResult => {
    const hit = suite
      .lines(s)
      .map((t) => suite
        .ctx
        .guidance
        .decodeGuidance(t))
      .find(Boolean);
    assert.ok(hit, "GUIDANCE line present");
    return { components: Array.from(hit.components), items: Array.from(hit.items), componentsCovered: hit.componentsCovered };
  };
  /** The component ids of the GUIDANCE Components sub-bullet (most valuable first). */
  const pref = (over: Partial<CoachState> & { hexes?: Record<string, PosCoord> }): string[] => guideOf(suite.st(Object.assign({}, base, over))).components;

  it("nothing owned: the static order sword, gloves, bow, vest, cloak", () => {
    assert.deepEqual(pref({}), ["sword", "gloves", "bow", "vest", "cloak"]);
  });

  it("early Katarina / Samira / Nasus board: still the static opening order", () => {
    assert.deepEqual(pref(early), ["sword", "gloves", "bow", "vest", "cloak"]);
  });

  it("Katarina already wears Infinity Edge: Jhin's IE is covered, so gloves lead", () => {
    assert.deepEqual(pref(Object.assign({}, early, { gear: suite.gearOf({ katarina: ["ie"] }) })), ["gloves", "bow", "sword", "vest", "cloak"]);
    assert.deepEqual(pref(Object.assign({}, early, { gear: suite.gearOf({ katarina: ["ie", "lw"] }) })), ["sword", "vest", "cloak"]);
  });

  it("Jhin owned and wearing Infinity Edge: asks for Last Whisper and Deathblade parts, not sword + gloves", () => {
    const got = pref(Object.assign({}, late, { gear: suite.gearOf({ jhin: ["ie"] }) }));
    assert.deepEqual(got, ["gloves", "bow", "sword", "vest", "cloak"]);
    assert.deepEqual(pref(Object.assign({}, late, { gear: suite.gearOf({ jhin: ["ie", "lw"] }) })).slice(0, 3), ["sword", "vest", "cloak"]);
  });

  it("Jhin wearing all of IE, LW, DB: moves on to Thresh's Gargoyle parts", () => {
    const got = pref(Object.assign({}, late, { gear: suite.gearOf({ jhin: ["ie", "lw", "db"] }) }));
    assert.deepEqual(got.slice(0, 2), ["vest", "cloak"]);
  });

  it("Thresh wearing Gargoyle Stoneplate: vest and cloak are no longer asked for", () => {
    const got = pref(Object.assign({}, late, { gear: suite.gearOf({ thresh: ["gargoyle"] }) }));
    assert.deepEqual(got, ["sword", "gloves", "bow", "belt", "tear"]);
  });

  it("Nasus wearing Gargoyle before Thresh is owned: the Gargoyle parts are covered", () => {
    const got = pref({
      stars: { katarina: 1, nasus: 1 },
      hexes: { katarina: [0, 3], nasus: [0, 4] },
      gear: suite.gearOf({ nasus: ["gargoyle"] })
    });
    assert.deepEqual(got, ["sword", "gloves", "bow"]);
  });

  it("a component already on the bench is satisfied: it drops down and its partner leads", () => {
    const empty = pref(late);
    assert.equal(empty[0], "sword");
    const withSword = pref(Object.assign({}, late, { comps: { sword: 1 } }));
    assert.deepEqual(withSword.slice(0, 2), ["gloves", "bow"]);
    assert.notEqual(withSword[0], "sword");
    assert.deepEqual(pref({ stars: { nasus: 1, katarina: 1 }, hexes: { nasus: [0, 4], katarina: [0, 3] }, comps: { vest: 1 } }), ["sword", "gloves", "bow", "cloak"]);
  });

  it("a component worn on a unit counts as in hand, like the bench", () => {
    assert.equal(pref(late)[0], "sword");
    const worn = suite.st(Object.assign({}, base, late));
    worn
      .gear
      .jhin = [comp("sword"), null, null];
    assert.deepEqual(guideOf(worn).components.slice(0, 2), ["gloves", "bow"]);
  });

  it("loot strip: a loose component counts as in hand and a finished item covers its need", () => {
    const lootComp = suite.st(Object.assign({}, base, late));
    lootComp.loot = [comp("sword")];
    assert.equal(guideOf(lootComp).components[0], "gloves");
    const lootItem = suite.st(Object.assign({}, base, late));
    lootItem.loot = [item("ie")];
    assert.deepEqual(guideOf(lootItem).components.slice(0, 2), ["gloves", "bow"]);
  });

  it("units that are not owned never add their components (no unlock-quest unit before it is owned)", () => {
    const got = pref(Object.assign({}, early, { gear: suite.gearOf({ katarina: ["ie", "lw", "db"] }) }));
    assert.deepEqual(got.filter((c) => c === "belt" || c === "tear" || c === "rod"), []);
  });

  it("the GUIDANCE sub-bullets change as the game progresses", () => {
    const a = pref(late);
    const b = pref(Object.assign({}, late, { gear: suite.gearOf({ jhin: ["ie", "lw", "db"] }) }));
    const c = pref(Object.assign({}, late, { gear: suite.gearOf({ jhin: ["ie", "lw", "db"], thresh: ["gargoyle", "visage", "crown"] }) }));
    assert.notDeepEqual(a, b);
    assert.notDeepEqual(b, c);
    assert.deepEqual(a, ["sword", "gloves", "bow", "vest", "cloak"]);
    assert.ok(c.indexOf("tear") >= 0 || c.indexOf("belt") >= 0);
  });
});

describe("set19-jhin never pairs auto-combining components on one unit", () => {
  const recipes = suite
    .ctx
    .recipesForSet("set19");
  const combines = (a: string, b: string): boolean => recipes.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
  const wornComp = (uid: string, ids: (string | null)[]): Equip[] => ids.map((c) => (c
    ? { kind: "comp" as const, id: c }
    : null) as Equip);

  const actionsFor = (comps: Record<string, number>, worn: Record<string, (string | null)[]>, units: string[], over?: Partial<CoachState>): SuggestedAction[] => {
    const s = suite.st(Object.assign({ stage: "2-1", level: "4", gold: "10", hp: "100", players: "8", comps: comps }, over || {}));
    s.stars = Object.assign(suite.state.emptyStars(), units.reduce((o: Record<string, number>, u) => { o[u] = 1; return o; }, {}));
    Object
      .keys(worn)
      .forEach((u) => { s.gear[u] = wornComp(u, worn[u])
      .concat([null, null, null])
      .slice(0, 3); });
    s.placed = units.map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 }));
    const focus = suite
      .sets
      .decide(s);
    return suite
      .sets
      .suggestedActions(
      s,
      focus,
      suite.sets.placementNotes(s.placed, s),
      suite.sets.itemNotes(s),
      suite.sets.suggestBuilds(s, focus.eclipse)
    );
  };
  const placesOf = (acts: SuggestedAction[]): { comp: string; unit: string }[] => acts
    .filter((a) => /^(PLACE|MOVE) /.test(a.text) && a.place && a
      .place
      .comp)
    .map((a) => ({ comp: a.place!.comp as string, unit: a.place!.unit as string }));

  it("recipe data: bow+rod is a craftable pair, bow+gloves too, bow+bow too (Spatula/Pan pairs excluded from COMP8)", () => {
    assert.ok(combines("bow", "rod"));
    assert.ok(combines("bow", "gloves"));
    assert.ok(combines("rod", "rod"));
  });

  it("(a) bench bow + rod with only Samira owned: no two PLACE lines for Samira", () => {
    const acts = actionsFor({ bow: 1, rod: 1 }, {}, ["samira"]);
    const onSamira = placesOf(acts).filter((p) => p.unit === "samira");
    assert.equal(onSamira.length, 1);
    assert.equal(onSamira[0].comp, "bow");
    assert.equal(acts
      .filter((a) => /Needlessly Large Rod/.test(a.text) && /^PLACE/.test(a.text))
      .length, 0);
  });

  it("(b) bench bow + rod with a tank owned: the rod goes to the other valid holder, not Samira", () => {
    const acts = actionsFor({ bow: 1, rod: 1 }, {}, ["samira", "katarina", "nasus", "renata"]);
    const ps = placesOf(acts);
    const bow = ps.filter((p) => p.comp === "bow");
    const rod = ps.filter((p) => p.comp === "rod");
    assert.equal(bow.length, 1);
    assert.equal(bow[0].unit, "samira");
    assert.equal(rod.length, 1);
    assert.notEqual(rod[0].unit, "samira");
  });

  it("(c) bow worn by Samira + bench rod: no PLACE of the rod on Samira", () => {
    const acts = actionsFor({ rod: 1 }, { samira: ["bow"] }, ["samira"]);
    assert.equal(placesOf(acts)
      .filter((p) => p.unit === "samira")
      .length, 0);
    const more = actionsFor({ rod: 1 }, { samira: ["bow"] }, ["samira", "katarina", "nasus", "renata"]);
    assert.equal(placesOf(more)
      .filter((p) => p.unit === "samira")
      .length, 0);
  });

  it("(d) bow worn by Samira + bench gloves: still the Last Whisper COMBINE", () => {
    const acts = actionsFor({ gloves: 1 }, { samira: ["bow"] }, ["samira", "katarina", "nasus", "renata"]);
    assert.ok(acts.some((a) => /^COMBINE Recurve Bow and Sparring Gloves to make Last Whisper, place it on Samira/.test(a.text)));
    assert.equal(placesOf(acts)
      .filter((p) => p.unit === "samira")
      .length, 0);
  });

  it("(e) property: worn comps + PLACE targets never form a craftable pair on one unit", () => {
    const rosters = [
      ["samira"],
      ["samira", "katarina"],
      ["samira", "katarina", "nasus", "renata"],
      ["katarina", "nasus"]
    ];
    const benches: Record<string, number>[] = [
      { bow: 1, rod: 1 },
      { bow: 2, rod: 1 },
      { bow: 1, rod: 2, gloves: 1 },
      { sword: 1, bow: 1, rod: 1, vest: 1 },
      { rod: 2, tear: 1, belt: 1, cloak: 1 },
      { bow: 1, gloves: 1, sword: 1, belt: 1, vest: 1 }
    ];
    const wornSets: Record<string, (string | null)[]>[] = [
      {},
      { samira: ["bow"] },
      { samira: ["rod"] },
      { katarina: ["sword"], samira: ["bow"] },
      { nasus: ["vest"] }
    ];
    let checked = 0;
    rosters.forEach((units) => {
      benches.forEach((bench) => {
        wornSets.forEach((worn) => {
          const w: Record<string, (string | null)[]> = {};
          Object
            .keys(worn)
            .forEach((u) => {
            if (units.indexOf(u) >= 0)
              w[u] = worn[u];
          });
          const acts = actionsFor(bench, w, units);
          const resident: Record<string, string[]> = {};
          Object
            .keys(w)
            .forEach((u) => { resident[u] = (w[u].filter(Boolean) as string[]); });
          placesOf(acts).forEach((p) => {
            const cur = resident[p.unit] || [];
            cur.forEach((c) => assert.ok(!combines(c, p.comp), `${p.comp} placed on ${p.unit} beside ${c} (${JSON.stringify({ units, bench, w })})`));
            resident[p.unit] = cur.concat([p.comp]);
          });
          checked++;
        });
      });
    });
    assert.ok(checked > 100);
  });
});

describe("set19-jhin every benched piece gets an action or an explicit HOLD line", () => {
  const spec = (units: string[], comps: Record<string, number>, worn: Record<string, (string | null)[]>, loot?: Equip[]): CoachState => {
    const s = suite.st({ stage: "2-1", level: "5", gold: "35", reforger: "0", hp: "100", players: "8", comps: comps });
    s.stars = Object.assign(suite.state.emptyStars(), units.reduce((o: Record<string, number>, u) => { o[u] = 1; return o; }, {}));
    Object
      .keys(worn)
      .forEach((u) => {
      s.gear[u] = worn[u]
        .map((e) => (e
          ? { kind: (e.indexOf("i:") === 0
            ? "item"
            : "comp") as "item" | "comp", id: e.replace(/^i:/, "") }
          : null) as Equip)
        .concat([null, null, null])
        .slice(0, 3);
    });
    s.placed = units.map((id, i) => ({ id: id, pos: [3, i] as PosCoord, stars: 1 }));
    s.loot = loot || [];
    return s;
  };
  const actionsOf = (s: CoachState): SuggestedAction[] => {
    suite.activate();
    const focus = suite
      .sets
      .decide(s);
    return suite
      .sets
      .suggestedActions(
      s,
      focus,
      suite.sets.placementNotes(s.placed, s),
      suite.sets.itemNotes(s),
      suite.sets.suggestBuilds(s, focus.eclipse)
    );
  };
  const holds = (acts: SuggestedAction[]): SuggestedAction[] => acts.filter((a) => /^HOLD .+ on bench$/.test(a.text));
  const FOUR = ["katarina", "samira", "nasus", "renata"];

  it("screenshot case: bench Negatron Cloak with Nasus unable to take it yields a STRATEGY hold line with a reason", () => {
    // Nasus holds a Rod (Rod + Cloak would auto-combine into Ionic Spark); nobody else wants a cloak.
    const acts = actionsOf(spec(FOUR, { cloak: 1 }, { nasus: ["rod"] }));
    assert.equal(acts
      .filter((a) => /^(PLACE|COMBINE)\b/.test(a.text) && /Negatron Cloak/.test(a.text))
      .length, 0);
    const hold = holds(acts).filter((a) => /Negatron Cloak/.test(a.text));
    assert.equal(hold.length, 1);
    assert.equal(hold[0].text, "HOLD Negatron Cloak on bench");
    assert.match(String(hold[0].why), /Nasus/);
    assert.match(String(hold[0].why), /auto-combine/);
    assert.equal(suite.section(hold[0].text), "strategy");
    assert.ok(suite
      .lines(spec(FOUR, { cloak: 1 }, { nasus: ["rod"] }))
      .indexOf("HOLD Negatron Cloak on bench") >= 0);
    assert.match(suite.ctx.coachView.actionLabel(hold[0]), /^HOLD Negatron Cloak on bench \(for Gargoyle Stoneplate on Nasus — Nasus holds Needlessly Large Rod, would auto-combine into Ionic Spark\)$/);
  });

  it("holders full: the hold reason names the unit the piece is waiting for", () => {
    const acts = actionsOf(spec(FOUR, { cloak: 1 }, { nasus: ["i:gargoyle", "i:visage", "i:crown"] }));
    const hold = holds(acts).filter((a) => /Negatron Cloak/.test(a.text));
    assert.equal(hold.length, 1);
    // Nasus is full, so the cloak is held for the Gargoyle Stoneplate the next tank (Thresh) will wear.
    assert.equal(hold[0].why, "for Gargoyle Stoneplate on Thresh — waiting for Thresh");
  });

  it("no owned holder wants it yet: the hold line names the unit it is waiting for", () => {
    const acts = actionsOf(spec(["samira"], { cloak: 1 }, {}));
    const hold = holds(acts).filter((a) => /Negatron Cloak/.test(a.text));
    assert.equal(hold.length, 1);
    assert.match(String(hold[0].why), /^for Gargoyle Stoneplate on Thresh — waiting for Thresh$/);
  });

  it("a bench component that has a PLACE line gets no hold line", () => {
    const acts = actionsOf(spec(["samira"], { bow: 1 }, {}));
    assert.ok(acts.some((a) => /^PLACE Recurve Bow on Samira/.test(a.text)));
    assert.equal(holds(acts)
      .filter((a) => /Recurve Bow/.test(a.text))
      .length, 0);
  });

  it("a bench component used by a COMBINE line gets no hold line", () => {
    const acts = actionsOf(spec(["samira"], { sword: 1, gloves: 1 }, {}));
    assert.ok(acts.some((a) => /^COMBINE B\.F\. Sword and Sparring Gloves to make Infinity Edge/.test(a.text)));
    assert.equal(holds(acts).length, 0);
  });

  it("an auto-combining pair: one is placed, the other gets the hold line", () => {
    const acts = actionsOf(spec(["samira"], { bow: 1, rod: 1 }, {}));
    assert.ok(acts.some((a) => /^PLACE Recurve Bow on Samira/.test(a.text)));
    const hold = holds(acts);
    assert.equal(hold.length, 1);
    assert.equal(hold[0].text, "HOLD Needlessly Large Rod on bench");
    assert.match(String(hold[0].why), /Samira holds Recurve Bow, would auto-combine into/);
  });

  it("the hold line vanishes once the component is placed or leaves the bench", () => {
    const before = actionsOf(spec(FOUR, { cloak: 1 }, { nasus: ["rod"] }));
    assert.equal(holds(before).length, 1);
    // Rod moved off Nasus: the cloak now has a PLACE line instead.
    const placed = actionsOf(spec(FOUR, { cloak: 1 }, {}));
    assert.ok(placed.some((a) => /^PLACE Negatron Cloak on Nasus/.test(a.text)));
    assert.equal(holds(placed).length, 0);
    // Cloak worn (no longer benched): nothing to hold.
    const gone = actionsOf(spec(FOUR, {}, { nasus: ["rod", "cloak"] }));
    assert.equal(holds(gone).length, 0);
  });

  it("a finished item on the loot strip with no valid holder gets a hold line with a reason", () => {
    const acts = actionsOf(spec(["nasus"], {}, {}, [{ kind: "item", id: "ie" }]));
    assert.ok(!acts.some((a) => /^PLACE Infinity Edge/.test(a.text)));
    const hold = holds(acts);
    assert.equal(hold.length, 1);
    assert.equal(hold[0].text, "HOLD Infinity Edge on bench");
    assert.ok(String(hold[0].why).length > 0);
    assert.equal(suite.section(hold[0].text), "strategy");
  });

  it("one hold line per distinct component id (duplicates on the bench do not repeat it)", () => {
    const acts = actionsOf(spec(FOUR, { cloak: 3 }, { nasus: ["rod"] }));
    assert.equal(holds(acts)
      .filter((a) => /Negatron Cloak/.test(a.text))
      .length, 1);
  });

  it("property: every benched component is covered by a PLACE / COMBINE / MOVE / HOLD line", () => {
    const names: Record<string, string> = {
      sword: "B.F. Sword", bow: "Recurve Bow", rod: "Needlessly Large Rod", tear: "Tear of the Goddess",
      vest: "Chain Vest", cloak: "Negatron Cloak", belt: "Giant's Belt", gloves: "Sparring Gloves"
    };
    const ids = Object.keys(names);
    const rosters = [["samira"], ["katarina", "nasus"], FOUR, FOUR.concat(["lucian", "ksante"]), ["jhin", "thresh", "katarina", "samira", "nasus"]];
    const wornSets: Record<string, (string | null)[]>[] = [
      {},
      { katarina: ["bow", "rod"], samira: ["gloves", "sword"], nasus: ["belt", "tear"], renata: ["vest"] },
      { katarina: ["sword", "bow", "rod"], samira: ["gloves", "sword", "bow"], nasus: ["belt", "tear", "vest"], renata: ["vest", "belt", "tear"] },
      { nasus: ["vest"] },
      { samira: ["i:ie", "i:lw", "i:db"], katarina: ["i:ie", "i:lw", "i:db"], nasus: ["i:gargoyle", "i:visage"] }
    ];
    let checked = 0;
    rosters.forEach((units) => {
      wornSets.forEach((worn) => {
        const w: Record<string, (string | null)[]> = {};
        Object
          .keys(worn)
          .forEach((u) => {
          if (units.indexOf(u) >= 0)
            w[u] = worn[u];
        });
        ids.forEach((a) => {
          ids.forEach((b) => {
            const bench: Record<string, number> = {};
            bench[a] = 1;
            bench[b] = 1;
            const acts = actionsOf(spec(units, bench, w));
            Object
              .keys(bench)
              .forEach((c) => {
              const covered = acts.some((x) => /^(PLACE|COMBINE|MOVE|HOLD)\b/.test(x.text) && x
                .text
                .indexOf(names[c]) >= 0);
              assert.ok(covered, `${c} uncovered (${JSON.stringify({ units, bench, w })})`);
            });
            checked++;
          });
        });
      });
    });
    assert.ok(checked > 200);
  });
});

describe("set19-jhin bench with items AND components: every piece gets a PLACE / COMBINE / MOVE or a HOLD with a purpose", () => {
  const NAMES: Record<string, string> = {
    sword: "B.F. Sword", bow: "Recurve Bow", rod: "Needlessly Large Rod", tear: "Tear of the Goddess",
    vest: "Chain Vest", cloak: "Negatron Cloak", belt: "Giant's Belt", gloves: "Sparring Gloves",
    ie: "Infinity Edge", lw: "Last Whisper", gargoyle: "Gargoyle Stoneplate", bramble: "Bramble Vest",
    shojin: "Spear of Shojin", visage: "Spirit Visage", morello: "Morellonomicon", warmog: "Warmog's Armor", crown: "Crownguard"
  };
  const SIX = ["katarina", "samira", "nasus", "renata", "lucian", "jhin"];
  const wornOf = (spec: Record<string, string[]>): CoachState["gear"] => {
    const gear = suite
      .state
      .emptyGear();
    Object
      .keys(spec)
      .forEach((u) => {
      gear[u] = [0, 1, 2].map((i) => {
        const e = spec[u][i];
        return e
          ? ({ kind: e.indexOf("c:") === 0
            ? "comp"
            : "item", id: e.replace(/^c:/, "") } as Equip)
          : null;
      });
    });
    return gear;
  };
  const bench = (units: string[], comps: Record<string, number>, loot: Equip[], worn: Record<string, string[]>, reforger = "0"): CoachState => {
    const hexes: Record<string, PosCoord> = {};
    units.forEach((u, i) => { hexes[u] = [3, i] as PosCoord; });
    const stars: Record<string, number> = {};
    units.forEach((u) => { stars[u] = 1; });
    return suite.st({ stage: "2-1", level: "6", gold: "63", hp: "100", players: "8", reforger: reforger, stars: stars, comps: comps, gear: wornOf(worn), hexes: hexes, loot: loot });
  };
  const actionsOf = (s: CoachState): SuggestedAction[] => {
    suite.activate();
    const focus = suite
      .sets
      .decide(s);
    return suite
      .sets
      .suggestedActions(s, focus, suite.sets.placementNotes(s.placed, s), suite.sets.itemNotes(s), suite.sets.suggestBuilds(s, focus.eclipse));
  };
  const covering = (acts: SuggestedAction[], id: string): SuggestedAction[] => acts.filter((a) => /^(PLACE|COMBINE|MOVE|HOLD)\b/.test(a.text) && a
    .text
    .indexOf(NAMES[id]) >= 0);
  const itemEq = (id: string): Equip => ({ kind: "item", id: id });
  const compEq = (id: string): Equip => ({ kind: "comp", id: id });
  const SCREENSHOT_WORN = { nasus: ["gargoyle", "warmog", "crown"], samira: ["ie"] };

  it("screenshot bench (cloak, bow, rod, Spear of Shojin, Spirit Visage, plus IE, LW, Gargoyle, Bramble): nothing is silently dropped", () => {
    const s = bench(SIX, { cloak: 1, bow: 1, rod: 1 }, ["shojin", "visage", "lw", "gargoyle", "bramble"].map(itemEq), SCREENSHOT_WORN);
    const acts = actionsOf(s);
    ["cloak", "bow", "rod", "shojin", "visage", "lw", "gargoyle", "bramble"].forEach((id) => {
      assert.ok(covering(acts, id).length > 0, `${id} has no PLACE / COMBINE / MOVE / HOLD line: ${acts
        .map((a) => a.text)
        .join(" | ")}`);
    });
    acts
      .filter((a) => /^HOLD .+ on bench$/.test(a.text))
      .forEach((a) => {
        assert.match(String(a.why), /^(for .+ on .+|no use yet)/, `${a.text} gives no purpose`);
        assert.equal(suite.section(a.text), "strategy");
      });
    const cloak = acts.filter((a) => /^HOLD Negatron Cloak on bench$/.test(a.text))[0];
    assert.match(String(cloak.why), /^for Gargoyle Stoneplate on /);
  });

  it("a held finished item says which unit it waits for; an unusable one says there is no use", () => {
    const acts = actionsOf(bench(SIX, {}, ["shojin", "bramble"].map(itemEq), SCREENSHOT_WORN));
    const shojin = acts.filter((a) => /^HOLD Spear of Shojin on bench$/.test(a.text))[0];
    assert.equal(shojin.why, "for Spear of Shojin on Mel — waiting for Mel");
    const bramble = acts.filter((a) => /^HOLD Bramble Vest on bench$/.test(a.text))[0];
    assert.match(String(bramble.why), /^no use yet/);
  });

  it("an unused emblem or artifact is held with a reason instead of being dropped", () => {
    const acts = actionsOf(bench(SIX, {}, [itemEq("s19-classical"), itemEq("artifact")], SCREENSHOT_WORN));
    const emblem = acts.filter((a) => /^HOLD Classical Emblem on bench$/.test(a.text) || /^HOLD .*Classical.* on bench$/.test(a.text))[0];
    assert.ok(emblem, acts.map((a) => a.text).join(" | "));
    assert.match(String(emblem.why), /^no use yet/);
    assert.ok(acts.some((a) => /^HOLD .+ on bench$/.test(a.text) && /^no use yet/.test(String(a.why)) && a !== emblem), "artifact held with a reason");
  });

  it("a component sitting on the loot strip (mis-sectioned bench) is advised exactly like one in the component bag", () => {
    const inBag = bench(SIX, { cloak: 1, bow: 1, rod: 1 }, ["shojin", "visage"].map(itemEq), SCREENSHOT_WORN);
    const inLoot = bench(SIX, { cloak: 1 }, [compEq("bow"), compEq("rod")].concat(["shojin", "visage"].map(itemEq)), SCREENSHOT_WORN);
    assert.deepEqual(suite.lines(inLoot), suite.lines(inBag));
    assert.deepEqual(
      JSON.parse(JSON.stringify(actionsOf(inLoot).map((a) => [a.text, a.why]))),
      JSON.parse(JSON.stringify(actionsOf(inBag).map((a) => [a.text, a.why])))
    );
  });

  it("a component on the loot strip still pairs with one in the bag (Chain Vest + Negatron Cloak make Gargoyle for Nasus)", () => {
    const four = ["katarina", "samira", "nasus", "renata"];
    const acts = actionsOf(bench(four, { vest: 1 }, [compEq("cloak")], {}));
    assert.ok(acts.some((a) => /^COMBINE Chain Vest and Negatron Cloak to make Gargoyle Stoneplate, place it on Nasus/.test(a.text)), acts.map((a) => a.text).join(" | "));
    assert.equal(covering(acts, "vest")
      .filter((a) => /^HOLD/.test(a.text))
      .length, 0);
    assert.equal(covering(acts, "cloak")
      .filter((a) => /^HOLD/.test(a.text))
      .length, 0);
  });

  it("a second copy of a placed component is not silently covered: it gets a HOLD line marked as an extra copy", () => {
    const acts = actionsOf(bench(["samira"], { bow: 2 }, [], {}));
    assert.ok(acts.some((a) => /^PLACE Recurve Bow on Samira/.test(a.text)));
    const hold = acts.filter((a) => /^HOLD Recurve Bow on bench$/.test(a.text));
    assert.equal(hold.length, 1);
    assert.match(String(hold[0].why), /^extra copy — /);
  });

  it("Reforger 0: no clickable MOVE and no ACTIONS 'MOVE ... off ... onto' line, with bench items and worn items on temporary holders", () => {
    const worn = { samira: ["ie", "lw"], katarina: ["db"], nasus: ["gargoyle"] };
    const acts = actionsOf(bench(["katarina", "samira", "nasus", "renata", "lucian", "jhin", "thresh"], { cloak: 1, bow: 1 }, ["visage", "shojin", "bramble"].map(itemEq), worn, "0"));
    assert.ok(!acts.some((a) => !!a.move));
    assert.ok(!acts.some((a) => /^MOVE .+ off .+ onto /.test(a.text)), acts.map((a) => a.text).join(" | "));
    ["cloak", "bow", "visage", "shojin", "bramble"].forEach((id) => {
      assert.ok(covering(acts, id).length > 0, `${id} dropped`);
    });
  });

  it("property: with items and components on the bench every piece is covered, no two combining components share a unit, and Reforger 0 never yields a MOVE", () => {
    const recipe = (a: string, b: string): boolean => !!suite
      .ctx
      .pairItem(a, b, "set19");
    const rosters = [["samira"], ["katarina", "nasus"], SIX, SIX.concat(["thresh", "mel"]), ["jhin", "thresh", "katarina", "samira", "nasus", "ksante"]];
    const benches: Array<{ comps: Record<string, number>; items: string[] }> = [
      { comps: { cloak: 1, bow: 1, rod: 1 }, items: ["shojin", "visage"] },
      { comps: { vest: 1, cloak: 1, belt: 1, tear: 1 }, items: ["ie", "lw", "gargoyle", "bramble"] },
      { comps: { sword: 1, gloves: 1, bow: 2 }, items: ["morello", "visage", "crown"] },
      { comps: { rod: 1, belt: 1, vest: 1 }, items: [] },
      { comps: {}, items: ["ie", "lw", "gargoyle", "visage", "shojin", "bramble", "warmog"] }
    ];
    const wornSets: Array<Record<string, string[]>> = [
      {},
      { samira: ["ie", "lw"], katarina: ["db"], nasus: ["gargoyle"] },
      { nasus: ["c:rod", "c:vest"], samira: ["c:bow", "c:sword"], katarina: ["c:belt"] },
      { nasus: ["gargoyle", "visage", "crown"], samira: ["ie", "lw", "db"], jhin: ["ie"] }
    ];
    let checked = 0;
    rosters.forEach((units) => {
      benches.forEach((b) => {
        wornSets.forEach((worn) => {
          const w: Record<string, string[]> = {};
          Object
            .keys(worn)
            .forEach((u) => {
            if (units.indexOf(u) >= 0)
              w[u] = worn[u];
          });
          const ctxLabel = JSON.stringify({ units, b, w });
          const acts = actionsOf(bench(units, b.comps, b.items.map(itemEq), w, "0"));
          Object
            .keys(b.comps)
            .concat(b.items)
            .forEach((id) => {
            assert.ok(covering(acts, id).length > 0, `${id} uncovered ${ctxLabel}`);
          });
          assert.ok(!acts.some((a) => /^MOVE .+ off .+ onto /.test(a.text)), `MOVE at Reforger 0 ${ctxLabel}`);
          acts
            .filter((a) => /^HOLD .+ on bench$/.test(a.text))
            .forEach((a) => assert.ok(String(a.why).length > 0, `HOLD without a reason: ${a.text} ${ctxLabel}`));
          const placed: Record<string, string[]> = {};
          Object
            .keys(w)
            .forEach((u) => { placed[u] = w[u]
            .filter((e) => e.indexOf("c:") === 0)
            .map((e) => e.slice(2)); });
          acts
            .filter((a) => a.place && a
              .place
              .comp)
            .forEach((a) => {
              const unit = a
                .place
                .unit;
              (placed[unit] || []).forEach((c) => assert.ok(!recipe(c, a
                .place
                .comp), `${a
                .place
                .comp} beside ${c} on ${unit} ${ctxLabel}`));
              placed[unit] = (placed[unit] || []).concat([a
                .place
                .comp]);
            });
          checked++;
        });
      });
    });
    assert.ok(checked >= 60);
  });
});

describe("set19-jhin: move Jhin's items off the temporary holders once he is owned", () => {
  const BASE = { stage: "2-1", level: "5", gold: "63", hp: "100", players: "8" };
  const HEXES: Record<string, PosCoord> = { nasus: [0, 3], thresh: [0, 4], katarina: [3, 2], samira: [3, 3], jhin: [3, 4] };
  const screenshot = (reforger: string, over?: Partial<CoachState> & { hexes?: Record<string, PosCoord> }): CoachState => suite.st(Object.assign({
    stage: BASE.stage, level: BASE.level, gold: BASE.gold, hp: BASE.hp, players: BASE.players, reforger: reforger,
    stars: { jhin: 1, katarina: 1, samira: 1, nasus: 1, renata: 1, lucian: 1, ksante: 1, thresh: 1, galio: 1 },
    gear: suite.gearOf({ samira: ["ie", "lw"], katarina: ["db"], nasus: ["gargoyle"] }),
    hexes: HEXES
  }, over || {}));
  const actionsOf = (s: CoachState): SuggestedAction[] => {
    suite.activate();
    const focus = suite
      .sets
      .decide(s);
    return suite
      .sets
      .suggestedActions(
      s, focus, suite.sets.placementNotes(s.placed, s), suite.sets.itemNotes(s), suite.sets.suggestBuilds(s, focus.eclipse)
    );
  };
  const moves = (acts: SuggestedAction[]): SuggestedAction[] => acts.filter((a) => /^MOVE .+ off .+ onto /.test(a.text));
  const advice = (acts: SuggestedAction[]): SuggestedAction[] => acts.filter((a) => /^STRATEGY: Move .+ from .+ to /.test(a.text));

  it("Reforger 0: STRATEGY advisory names the items and Samira/Katarina -> Jhin; no clickable MOVE and no MOVE..off..onto line", () => {
    const acts = actionsOf(screenshot("0"));
    assert.equal(moves(acts).length, 0, acts.map((a) => a.text).join(" | "));
    assert.ok(!acts.some((a) => !!a.move));
    const texts = advice(acts).map((a) => a.text);
    assert.ok(texts.includes("STRATEGY: Move Infinity Edge and Last Whisper from Samira to Jhin as soon as you get a Reforger"), texts.join(" | "));
    assert.ok(texts.includes("STRATEGY: Move Deathblade from Katarina to Jhin as soon as you get a Reforger"), texts.join(" | "));
    assert.ok(texts.includes("STRATEGY: Move Gargoyle Stoneplate from Nasus to Thresh as soon as you get a Reforger"), texts.join(" | "));
    advice(acts).forEach((a) => {
      assert.equal(a.move, null);
      assert.equal(suite.section(a.text), "strategy");
    });
    const lines = suite.lines(screenshot("0"));
    assert.ok(!lines.some((t) => t.indexOf("MOVE") >= 0 && /off .+ onto/.test(t)));
  });

  it("Reforger 1: clickable MOVE for Infinity Edge (core order), advisory for the rest", () => {
    const acts = actionsOf(screenshot("1"));
    const mv = moves(acts);
    assert.equal(mv.length, 1);
    assert.equal(mv[0].text, "MOVE Infinity Edge off Samira onto Jhin");
    assert.deepEqual(JSON.parse(JSON.stringify(mv[0].move)), { kind: "item", from: "samira", to: "jhin", item: "ie" });
    assert.equal(suite.section(mv[0].text), "actions");
    const texts = advice(acts).map((a) => a.text);
    assert.ok(texts.includes("STRATEGY: Move Last Whisper from Samira to Jhin as soon as you get another Reforger"), texts.join(" | "));
    assert.ok(texts.includes("STRATEGY: Move Deathblade from Katarina to Jhin as soon as you get another Reforger"), texts.join(" | "));
    assert.ok(texts.includes("STRATEGY: Move Gargoyle Stoneplate from Nasus to Thresh as soon as you get another Reforger"), texts.join(" | "));
  });

  it("Reforger 2: Infinity Edge and Last Whisper are both clickable, the rest is advisory", () => {
    const acts = actionsOf(screenshot("2"));
    assert.equal(
      moves(acts).map((a) => a.text).join(" | "),
      "MOVE Infinity Edge off Samira onto Jhin | MOVE Last Whisper off Samira onto Jhin"
    );
    assert.ok(moves(acts).every((a) => !!a.move && a
      .move
      .kind === "item" && a
      .move
      .to === "jhin"));
    assert.equal(
      advice(acts).map((a) => a
        .text
        .replace(/ as soon as.*$/, "")).join(" | "),
      "STRATEGY: Move Deathblade from Katarina to Jhin | STRATEGY: Move Gargoyle Stoneplate from Nasus to Thresh"
    );
  });

  it("Reforger 4: every move is clickable and no advisory is left", () => {
    const acts = actionsOf(screenshot("4"));
    assert.equal(moves(acts)
      .filter((a) => !!a.move)
      .length, 4);
    assert.equal(advice(acts).length, 0);
  });

  it("Jhin not owned: no advice to move his items (Samira / Katarina keep them)", () => {
    [ "0", "2" ].forEach((rf) => {
      const acts = actionsOf(screenshot(rf, {
        stars: { katarina: 1, samira: 1, nasus: 1, renata: 1 },
        hexes: { nasus: [0, 3], katarina: [3, 2], samira: [3, 3] }
      }));
      assert.ok(!moves(acts).some((a) => /onto Jhin/.test(a.text)), acts.map((a) => a.text).join(" | "));
      assert.equal(advice(acts).length, 0, acts.map((a) => a.text).join(" | "));
    });
  });

  it("Jhin only on the bench still gets the advice (owning him is enough; he is always on the suggested board)", () => {
    const acts = actionsOf(screenshot("0", { hexes: { nasus: [0, 3], thresh: [0, 4], katarina: [3, 2], samira: [3, 3] } }));
    assert.ok(advice(acts).some((a) => /^STRATEGY: Move Infinity Edge and Last Whisper from Samira to Jhin/.test(a.text)));
  });

  it("items already on Jhin: no advice for them", () => {
    const acts = actionsOf(screenshot("3", { gear: suite.gearOf({ jhin: ["ie", "lw", "db"], nasus: ["gargoyle"] }) }));
    const texts = moves(acts)
      .concat(advice(acts))
      .map((a) => a.text)
      .filter((t) => /Jhin/.test(t));
    assert.equal(texts.length, 0, texts.join(" | "));
  });

  it("Jhin with no free slot: no advice to move a fourth item onto him", () => {
    const acts = actionsOf(screenshot("3", { gear: suite.gearOf({ jhin: ["ie", "lw", "gs"], samira: ["db"] }) }));
    assert.ok(!acts.some((a) => /Deathblade.*(onto|to) Jhin/.test(a.text)), acts.map((a) => a.text).join(" | "));
  });

  it("the advice vanishes once the items are on Jhin (dynamic)", () => {
    const before = actionsOf(screenshot("0"));
    assert.ok(advice(before).length >= 1);
    const after = actionsOf(screenshot("0", { gear: suite.gearOf({ jhin: ["ie", "lw", "db"], nasus: ["gargoyle"] }) }));
    assert.ok(!advice(after).some((a) => /to Jhin/.test(a.text)));
  });

  it("never advises moving items off Jhin or Thresh onto a temporary holder", () => {
    [ "0", "3" ].forEach((rf) => {
      const acts = actionsOf(screenshot(rf, { gear: suite.gearOf({ jhin: ["ie", "lw", "db"], thresh: ["gargoyle"] }) }));
      assert.ok(!acts.some((a) => /from (Jhin|Thresh) to|off (Jhin|Thresh) onto/.test(a.text)), acts.map((a) => a.text).join(" | "));
    });
  });

  it("Thresh not owned: Nasus keeps his Gargoyle without advice", () => {
    const acts = actionsOf(screenshot("0", {
      stars: { jhin: 1, katarina: 1, samira: 1, nasus: 1 },
      hexes: { nasus: [0, 3], katarina: [3, 2], samira: [3, 3], jhin: [3, 4] }
    }));
    assert.ok(!acts.some((a) => /Gargoyle Stoneplate from Nasus/.test(a.text)));
  });
});

describe("set19-jhin units obtained for the first time are placed on the board this round", () => {
  /** Full pipeline → SuggestedAction rows (text + why), the same call the app makes. */
  function acts(s: CoachState): SuggestedAction[] {
    suite.activate();
    const focus = suite
      .sets
      .decide(s);
    const spots = suite
      .sets
      .placementNotes(s.placed, s);
    const mistakes = suite
      .sets
      .itemNotes(s);
    const built = suite
      .sets
      .suggestBuilds(s, focus.eclipse);
    return suite
      .sets
      .suggestedActions(s, focus, spots, mistakes, built);
  }
  // Array.from: the vm context's arrays are not reference-equal to this realm's under deepEqual.
  const boardLines = (list: SuggestedAction[]): string[] => Array
    .from(list)
    .map((a) => a.text)
    .filter((t) => /^(PLACE .+ on the board|BENCH\b)/.test(t));
  const find = (list: SuggestedAction[], re: RegExp): SuggestedAction | undefined => list.find((a) => re.test(a.text));
  const FULL3 = { nasus: [0, 3], katarina: [3, 2], samira: [3, 3] } as Record<string, PosCoord>;
  const STARS3 = { jhin: 1, nasus: 1, katarina: 1, samira: 1 };

  it("room on the board: PLACE <Unit> on the board, in ACTIONS, with the ideal row/column", () => {
    const s = suite.st({
      level: "4", stage: "2-1", acquired: { jhin: "2-1" },
      stars: { jhin: 1, nasus: 1, katarina: 1 },
      hexes: { nasus: [0, 3], katarina: [3, 2] }
    });
    const list = acts(s);
    const place = find(list, /^PLACE Jhin on the board$/);
    assert.ok(place, boardLines(list).join(" | "));
    assert.equal(suite.section(place.text), "actions");
    assert.match(String(place.why), /^row \d, column \d$/);
    assert.deepEqual(boardLines(list), ["PLACE Jhin on the board"], "no BENCH when there is room");
    assert.equal(list.indexOf(place) < list.findIndex((a) => /^SAVE\b/.test(a.text) || /^PLAY\b/.test(a.text)), true, "board line sorts into the ACTIONS bucket ahead of strategy lines");
  });

  it("board full and the new unit outranks a fielded unit: BENCH <lowest> then PLACE <new>", () => {
    const s = suite.st({ level: "3", stage: "2-1", acquired: { jhin: "2-1" }, stars: STARS3, hexes: FULL3 });
    const list = acts(s);
    assert.deepEqual(boardLines(list), ["BENCH Samira", "PLACE Jhin on the board"]);
    assert.equal(find(list, /^BENCH Samira$/)?.why, "Jhin takes the slot");
    assert.equal(suite.section("BENCH Samira"), "actions");
    assert.equal(suite.section("PLACE Jhin on the board"), "actions");
  });

  it("a new unit the suggested board does not want gets no line (board full, lower priority)", () => {
    const s = suite.st({
      level: "3", stage: "2-1", acquired: { lucian: "2-1" },
      stars: { jhin: 1, nasus: 1, katarina: 1, lucian: 1 },
      hexes: { jhin: [3, 6], nasus: [0, 3], katarina: [3, 3] }
    });
    assert.deepEqual(boardLines(acts(s)), []);
  });

  it("the lines vanish when the stage/round string changes, even if the player did nothing", () => {
    const base = { level: "3", acquired: { jhin: "2-1" }, stars: STARS3, hexes: FULL3 };
    assert.deepEqual(boardLines(acts(suite.st(Object.assign({ stage: "2-1" }, base)))), ["BENCH Samira", "PLACE Jhin on the board"]);
    ["2-2", "2-5", "3-1"].forEach((stage) => {
      const list = acts(suite.st(Object.assign({ stage }, base)));
      assert.ok(!find(list, /^PLACE Jhin on the board$/), `${stage}: ${boardLines(list).join(" | ")}`);
      const why = find(list, /^BENCH Samira$/);
      assert.ok(!why || why.why !== "Jhin takes the slot", "no new-unit reason after the round ends");
    });
  });

  it("the lines vanish once the player has done it (unit placed / other unit off the board)", () => {
    const placed = suite.st({
      level: "3", stage: "2-1", acquired: { jhin: "2-1" }, stars: STARS3,
      hexes: { nasus: [0, 3], katarina: [3, 2], jhin: [3, 4] }
    });
    assert.deepEqual(boardLines(acts(placed)), [], "Jhin is on the board and Samira is off it");
    const stillThere = suite.st({
      level: "3", stage: "2-1", acquired: { jhin: "2-1" }, stars: STARS3,
      hexes: { nasus: [0, 3], katarina: [3, 2], samira: [3, 3], jhin: [3, 4] }
    });
    const list = acts(stillThere);
    assert.ok(!find(list, /^PLACE Jhin on the board$/), "Jhin already placed: no PLACE line");
  });

  it("units owned before (acquired at an earlier round, or not tracked) get no line", () => {
    const earlier = suite.st({ level: "3", stage: "2-2", acquired: { jhin: "2-1" }, stars: STARS3, hexes: FULL3 });
    assert.ok(!find(acts(earlier), /^PLACE .+ on the board$/));
    const untracked = suite.st({ level: "3", stage: "2-1", stars: STARS3, hexes: FULL3 });
    assert.ok(!find(acts(untracked), /^PLACE .+ on the board$/));
    const notOwned = suite.st({
      level: "3", stage: "2-1", acquired: { jhin: "2-1" },
      stars: { nasus: 1, katarina: 1, samira: 1 }, hexes: FULL3
    });
    assert.ok(!find(acts(notOwned), /^PLACE .+ on the board$/), "acquired entry without stars (sold) does nothing");
  });

  it("units without an acquired entry produce exactly the same ACTIONS as before", () => {
    const withMap = suite.st({ level: "3", stage: "2-1", acquired: { lucian: "2-1" }, stars: STARS3, hexes: FULL3 });
    const without = suite.st({ level: "3", stage: "2-1", stars: STARS3, hexes: FULL3 });
    assert.deepEqual(acts(withMap), acts(without));
  });

  it("other strategies ignore state.acquired: Hyperpop output is identical with and without it", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const base = Object.assign({}, suite.state.defaultState(), { set: "set19", strategy: "hyperpop-reroll", level: "4", stage: "2-1" });
    base.stars = Object.assign(suite.state.emptyStars(), { ziggs: 1, jhin: 1, katarina: 1 });
    base.placed = [{ id: "katarina", pos: [3, 2], stars: 1 }];
    const tagged = Object.assign({}, base, { acquired: { jhin: "2-1", ziggs: "2-1" } });
    const run = (s: CoachState): string => {
      suite
        .sets
        .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
      const focus = suite
        .sets
        .decide(s);
      const spots = suite
        .sets
        .placementNotes(s.placed, s);
      const mistakes = suite
        .sets
        .itemNotes(s);
      const built = suite
        .sets
        .suggestBuilds(s, focus.eclipse);
      return JSON.stringify(suite.sets.suggestedActions(s, focus, spots, mistakes, built));
    };
    assert.equal(run(tagged), run(base));
    assert.ok(!/on the board/.test(run(tagged)));
  });
});
