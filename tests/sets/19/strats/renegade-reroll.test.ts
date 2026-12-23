import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/** Acceptance cases from req/set19-renegade-reroll.md §13 (Renegade Reroll). */
class RenegadeRerollSuite {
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
      .applyActiveFromState({ set: "set19", strategy: "renegade-reroll" });
  }

  st(over: Partial<CoachState> & { hexes?: Record<string, PosCoord> }): CoachState {
    this.activate();
    const hexes = over.hexes || {};
    const rest = Object.assign({}, over);
    delete rest.hexes;
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "renegade-reroll" }, rest);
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

  actions(s: CoachState): SuggestedAction[] {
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
      .suggestedActions(s, focus, spots, mistakes, built);
  }

  lines(s: CoachState): string[] {
    return this
      .actions(s)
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

  hexMap(placed: PlacedUnit[], s: CoachState): Record<string, PosCoord> {
    const out: Record<string, PosCoord> = {};
    this
      .sets
      .suggestPositions(placed, s)
      .forEach((p) => { out[p.id] = [p.pos[0], p.pos[1]]; });
    return JSON.parse(JSON.stringify(out));
  }
}

const suite = new RenegadeRerollSuite(loadCoach());

function slam(lines: string[], item: string, unit: string): boolean {
  return lines.some((t) => t.indexOf(item) >= 0 && t.indexOf(unit) >= 0 && (t.indexOf("COMBINE") === 0 || t.indexOf("PLACE") === 0));
}

describe("Renegade Reroll registration", () => {
  it("Case 10: registers after JAXDD and keeps Hyperpop first", () => {
    suite.activate();
    const ids = JSON.parse(JSON.stringify(suite
      .sets
      .strategiesForSet("set19")
      .map((s) => s.id)));
    assert.deepEqual(ids, ["hyperpop-reroll", "ionic", "jhin", "kda", "jaxdd", "renegade-reroll"]);
    assert.equal(ids[0], "hyperpop-reroll");
    const def = suite
      .sets
      .strategiesForSet("set19")
      .filter((s) => s.id === "renegade-reroll")[0];
    assert.equal(def.name, "Renegade Reroll");
    assert.equal(suite
      .ctx
      .UNIT
      .qiyana
      .sprite, 74);
    assert.equal(suite
      .ctx
      .UNIT
      .graves
      .sprite, 75);
    assert.equal(suite
      .ctx
      .UNIT
      .pyke
      .sprite, 76);
    assert.equal(suite
      .ctx
      .UNIT
      .akalitd
      .sprite, 77);
    assert.equal(suite
      .ctx
      .UNIT
      .illaoi
      .sprite, 78);
    assert.equal(suite
      .ctx
      .UNIT
      .qiyana
      .fallback, undefined);
  });
});

describe("Renegade Reroll fixed copy", () => {
  it("ORDER sentences resolve in the UI copy table", () => {
    const lookup = (suite.ctx as unknown as { proseReasonCodeForText: (t: string) => string | null }).proseReasonCodeForText;
    const fixed = [
      "ORDER: Unlock Evelynn — field 3 different K/DA or Renegade champions",
      "ORDER: Unlock Evelynn — unlocked, buy from shop",
      "ORDER: Level 5 at 3-1 (30+ gold)",
      "ORDER: Level 6 at 3-2",
      "ORDER: Stage 3 at level 6 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50)",
      "ORDER: Level 7 once Qiyana and Gragas are 3★ — until then stay at 6 and only roll gold above 50",
      "ORDER: Level 7 — Qiyana and Gragas are 3★",
      "ORDER: Level 7 by 4-7 — level deadline beats unfinished 3★ units",
      "ORDER: Unlock Samira — put 2 items on a Classical, Renegade, or Trickshot champion",
      "ORDER: Unlock Samira — unlocked, buy from shop",
      "ORDER: Level 8 at 5-1",
      "ORDER: Level 8 by 5-7 — level deadline beats an unfinished Evelynn 3★",
      "ORDER: Unlock Pyke — level 7 and 85 gold at the end of combat",
      "ORDER: Unlock Akali — 320 True Damage Bling",
      "ORDER: Level 9 at 6-5"
    ];
    fixed.forEach((line) => {
      assert.ok(lookup(line), line);
    });
  });
});

describe("Renegade Reroll acceptance", () => {
  it("Case 1: first slam is Hand of Justice on Qiyana", () => {
    // Guide: RR-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { qiyana: 1, gragas: 1, kennen: 1 },
      comps: { gloves: 1, tear: 1 },
      hexes: { qiyana: [0, 0], gragas: [0, 1], kennen: [1, 6] }
    }));
    // Spec wrote gloves + sword. This repo's Hand of Justice recipe is tear + gloves (data/items.yaml; req/set19-kda.md).
    // Spec wrote PLACE Hand of Justice on Qiyana. The shared craft line is COMBINE … place it on Qiyana.
    assert.ok(lines.some((t) => /^COMBINE .+ to make Hand of Justice, place it on Qiyana$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Hand of Justice", "Gragas"), false);
  });

  it("Case 2: Evelynn stays locked", () => {
    // Guide: RR-NINJA-UNITS
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { qiyana: 1 },
      hexes: { qiyana: [0, 0] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Unlock Evelynn — field 3 different K/DA or Renegade champions") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => /buy Evelynn|field Evelynn|PLACE Evelynn/i.test(t)), false, lines.join(" | "));
  });

  it("Case 3: Evelynn unlock flips to buy from shop", () => {
    // Guide: RR-NINJA-UNITS, RR-MOBA-DUET
    const lines = suite.lines(suite.st({
      stage: "2-5", level: "5", gold: "32", hp: "90", players: "8",
      stars: { qiyana: 1, gragas: 1, lillia: 1 },
      hexes: { qiyana: [0, 0], gragas: [0, 1], lillia: [0, 3] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Unlock Evelynn — unlocked, buy from shop") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("Unlock Evelynn — field 3 different K/DA or Renegade champions") >= 0), false);
  });

  it("Case 4: level 6 slow roll above 50", () => {
    // Guide: RR-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "3-2", level: "6", gold: "54", hp: "70", players: "8",
      stars: { qiyana: 2, gragas: 2, evelynn: 2, kennen: 2, ekko: 1, ksante: 1 },
      hexes: { qiyana: [0, 0], gragas: [0, 1], evelynn: [2, 0], kennen: [1, 6], ekko: [3, 6], ksante: [0, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("ROLL for Qiyana and Gragas. Only spend gold above 50") >= 0), lines.join(" | "));
    assert.ok(lines.some((t) => t.indexOf("STAY at level 6. Hold XP until Qiyana and Gragas are 3-star") === 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("BUY XP to level 7") >= 0 || t.indexOf("LEVEL up to 7") >= 0), false, lines.join(" | "));
  });

  it("Case 5: level 7 after both 3-stars", () => {
    // Guide: RR-MOBA-DUET, RR-APEX, RR-TFTBUILD
    const lines = suite.lines(suite.st({
      stage: "4-1", level: "6", gold: "50", hp: "60", players: "7",
      stars: { qiyana: 3, gragas: 3, evelynn: 2, kennen: 2, ekko: 2, ksante: 1 },
      hexes: { qiyana: [0, 0], gragas: [0, 1], evelynn: [2, 0], kennen: [1, 6], ekko: [3, 6], ksante: [0, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Level 7 — Qiyana and Gragas are 3★") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("STAY at level 6") >= 0), false, lines.join(" | "));
  });

  it("Case 6: Hand of Justice moves from Gragas to Qiyana", () => {
    const lines = suite.lines(suite.st({
      stage: "3-2", level: "6", gold: "50", hp: "70", players: "8",
      stars: { qiyana: 2, gragas: 2, kennen: 1 },
      gear: suite.gearOf({ gragas: ["hoj"] }),
      reforger: "1",
      hexes: { qiyana: [0, 0], gragas: [0, 1], kennen: [1, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("MOVE Hand of Justice off Gragas onto Qiyana") >= 0), lines.join(" | "));
  });

  it("Case 7: goal hexes", () => {
    // Guide: RR-ACADEMY
    const stars = { qiyana: 3, gragas: 3, evelynn: 2, kennen: 2, ekko: 2, ksante: 2, aurora: 1, graves: 1 };
    const s = suite.st({
      stage: "4-2", level: "8", gold: "40", hp: "50", players: "6",
      stars: stars,
      hexes: {
        qiyana: [3, 3], gragas: [3, 3], evelynn: [3, 3], kennen: [3, 3],
        ekko: [3, 3], ksante: [3, 3], aurora: [3, 3], graves: [3, 3]
      }
    });
    const hexes = suite.hexMap(s.placed, s);
    assert.deepEqual(hexes.qiyana, [0, 0]);
    assert.deepEqual(hexes.gragas, [0, 1]);
    assert.deepEqual(hexes.ksante, [0, 6]);
    assert.deepEqual(hexes.kennen, [1, 6]);
    assert.deepEqual(hexes.evelynn, [2, 0]);
    assert.deepEqual(hexes.graves, [3, 0]);
    assert.deepEqual(hexes.aurora, [3, 1]);
    assert.deepEqual(hexes.ekko, [3, 6]);
  });

  it("Case 8: Samira stays locked", () => {
    // Guide: RR-NINJA-SAMIRA
    const lines = suite.lines(suite.st({
      stage: "3-1", level: "5", gold: "30", hp: "80", players: "8",
      stars: { qiyana: 1, kennen: 1 },
      hexes: { qiyana: [0, 0], kennen: [1, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Unlock Samira — put 2 items on a Classical, Renegade, or Trickshot champion") >= 0), lines.join(" | "));
  });

  it("Case 9: no pivot and strategy stays renegade-reroll", () => {
    const s = suite.st({
      stage: "4-2", level: "7", gold: "20", hp: "30", players: "6",
      stars: { qiyana: 2, kennen: 1 },
      hexes: { qiyana: [0, 0], kennen: [1, 6] }
    });
    const lines = suite.lines(s);
    assert.equal(lines.some((t) => /^PIVOT\b/.test(t)), false);
    suite
      .sets
      .decide(s);
    assert.equal(s.strategy, "renegade-reroll");
    assert.equal(suite
      .ctx
      .coach
      .sets
      .activeStrategy()!
      .id, "renegade-reroll");
  });
});

describe("Renegade Reroll item value", () => {
  const board6 = {
    stage: "3-2",
    level: "6",
    gold: "54",
    hp: "70",
    players: "8",
    stars: { qiyana: 2, gragas: 2, evelynn: 2, kennen: 2, ekko: 1, ksante: 1 },
    hexes: { qiyana: [0, 0] as PosCoord, gragas: [0, 1] as PosCoord, evelynn: [2, 0] as PosCoord, kennen: [1, 6] as PosCoord, ekko: [3, 6] as PosCoord, ksante: [0, 6] as PosCoord }
  };

  it("sends a second Hand of Justice to Evelynn when Qiyana already wears one", () => {
    // Guide: RR-ACADEMY Evelynn core is Jeweled Gauntlet, Deathcap, Hand of Justice.
    const lines = suite.lines(suite.st(Object.assign({}, board6, {
      gear: suite.gearOf({ qiyana: ["hoj"] }),
      loot: [{ kind: "item" as const, id: "hoj" }]
    })));
    assert.ok(lines.some((t) => t.indexOf("PLACE Hand of Justice on Evelynn") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("PLACE Hand of Justice on Qiyana") >= 0), false, lines.join(" | "));
  });

  it("crafts a second Hand of Justice onto Evelynn when Qiyana already wears one", () => {
    // Guide: RR-ACADEMY
    const lines = suite.lines(suite.st(Object.assign({}, board6, {
      gear: suite.gearOf({ qiyana: ["hoj"] }),
      comps: { gloves: 1, tear: 1 }
    })));
    assert.ok(lines.some((t) => /COMBINE .+ Hand of Justice, place it on Evelynn/.test(t)), lines.join(" | "));
    assert.equal(lines.some((t) => /COMBINE .+ Hand of Justice, place it on Qiyana/.test(t)), false, lines.join(" | "));
  });

  it("lets Qiyana wear a second Hand of Justice when Evelynn is not on the board", () => {
    // Guide: RR-HEXKEY, RR-CODEX second HoJ fallback.
    const lines = suite.lines(suite.st({
      stage: "3-2",
      level: "6",
      gold: "54",
      hp: "70",
      players: "8",
      stars: { qiyana: 2, gragas: 2, kennen: 2, ekko: 1, ksante: 1 },
      gear: suite.gearOf({ qiyana: ["hoj"] }),
      loot: [{ kind: "item" as const, id: "hoj" }],
      hexes: { qiyana: [0, 0], gragas: [0, 1], kennen: [1, 6], ekko: [3, 6], ksante: [0, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("PLACE Hand of Justice on Qiyana") >= 0), lines.join(" | "));
  });

  it("places two bench Hands of Justice on Qiyana and Evelynn in one pass", () => {
    const lines = suite.lines(suite.st(Object.assign({}, board6, {
      loot: [{ kind: "item" as const, id: "hoj" }, { kind: "item" as const, id: "hoj" }]
    })));
    assert.ok(lines.some((t) => t.indexOf("PLACE Hand of Justice on Qiyana") >= 0), lines.join(" | "));
    assert.ok(lines.some((t) => t.indexOf("PLACE Hand of Justice on Evelynn") >= 0), lines.join(" | "));
  });

  it("slams leftover Bloodthirster and Rageblade instead of holding them", () => {
    // UNGUIDED: completed leftovers go on a matching-line unit with a free slot.
    const lines = suite.lines(suite.st(Object.assign({}, board6, {
      loot: [{ kind: "item" as const, id: "bt" }, { kind: "item" as const, id: "rb" }]
    })));
    assert.ok(lines.some((t) => t.indexOf("PLACE Bloodthirster on Qiyana") >= 0), lines.join(" | "));
    assert.ok(lines.some((t) => /PLACE Guinsoo's Rageblade on (Qiyana|Evelynn)/.test(t)), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("HOLD Bloodthirster on bench") >= 0), false, lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("HOLD Guinsoo's Rageblade on bench") >= 0), false, lines.join(" | "));
  });

  it("places emblems on units that do not already have the trait", () => {
    // Guide: RR-HEXKEY Renegade, K/DA, and Prodigy emblems add a stack.
    const lines = suite.lines(suite.st(Object.assign({}, board6, {
      loot: [
        { kind: "item" as const, id: "s19-renegade" },
        { kind: "item" as const, id: "s19-kda" },
        { kind: "item" as const, id: "s19-prodigy" },
        { kind: "item" as const, id: "s19-truedamage" },
        { kind: "item" as const, id: "s19-bodyguard" }
      ]
    })));
    assert.ok(lines.some((t) => t.indexOf("PLACE Renegade Emblem on ") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("PLACE Renegade Emblem on Evelynn") >= 0 || t.indexOf("PLACE Renegade Emblem on Qiyana") >= 0), false, lines.join(" | "));
    assert.ok(lines.some((t) => t.indexOf("PLACE K/DA Emblem on ") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("PLACE K/DA Emblem on Gragas") >= 0 || t.indexOf("PLACE K/DA Emblem on Evelynn") >= 0), false, lines.join(" | "));
    assert.ok(lines.some((t) => t.indexOf("PLACE Prodigy Emblem on ") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("HOLD Prodigy Emblem on bench") >= 0), false, lines.join(" | "));
    assert.ok(lines.some((t) => t.indexOf("PLACE True Damage Emblem on ") >= 0), lines.join(" | "));
    assert.ok(lines.some((t) => t.indexOf("PLACE Bodyguard Emblem on ") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => /^HOLD .+ Emblem on bench/.test(t)), false, lines.join(" | "));
  });
});
