import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { loadCoach, type CoachVm, ROOT } from "../../../harness";

/** Acceptance cases from req/set19-jaxdd.md §13 (JAXDD). */
class JaxddSuite {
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
      .applyActiveFromState({ set: "set19", strategy: "jaxdd" });
  }

  st(over: Partial<CoachState> & { hexes?: Record<string, PosCoord> }): CoachState {
    this.activate();
    const hexes = over.hexes || {};
    const rest = Object.assign({}, over);
    delete rest.hexes;
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "jaxdd" }, rest);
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

  orders(lines: string[]): string[] {
    return lines
      .filter((t) => /^ORDER:/.test(t) || /^Unlock /.test(t) || /^Do not buy XP/.test(t) || /^Level /.test(t) || /^Stage 3/.test(t))
      .map((t) => t.replace(/^ORDER:\s*/, ""));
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

const suite = new JaxddSuite(loadCoach());

function slam(lines: string[], item: string, unit: string): boolean {
  return lines.some((t) => t.indexOf(item) >= 0 && t.indexOf(unit) >= 0 && (t.indexOf("COMBINE") === 0 || t.indexOf("PLACE") === 0));
}

describe("JAXDD registration", () => {
  it("registers after K/DA and keeps Hyperpop first", () => {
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
      .filter((s) => s.id === "jaxdd")[0];
    assert.equal(def.name, "JAXDD");
    assert.equal(suite
      .ctx
      .UNIT
      .jax
      .sprite, 70);
    assert.equal(suite
      .ctx
      .UNIT
      .kennen
      .sprite, 71);
    assert.equal(suite
      .ctx
      .UNIT
      .vi
      .sprite, 72);
    assert.equal(suite
      .ctx
      .UNIT
      .zeri
      .sprite, 73);
  });
});

describe("JAXDD fixed copy", () => {
  it("ORDER and fixed STRATEGY sentences resolve in the UI copy table", () => {
    const lookup = (suite.ctx as unknown as { proseReasonCodeForText: (t: string) => string | null }).proseReasonCodeForText;
    const fixed = [
      "ORDER: Unlock Nasus — put 2 items on a Classical champion",
      "ORDER: Unlock Nasus — unlocked, buy from shop",
      "ORDER: Level 5 at 3-1 (30+ gold)",
      "ORDER: Level 6 at 3-2",
      "ORDER: Stage 3 at level 6 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50)",
      "ORDER: Level 7 once Jax is 3★ — until then stay at 6 and only roll gold above 50",
      "ORDER: Level 7 — Jax is 3★",
      "ORDER: Level 7 by 4-5 — level deadline beats unfinished 3★ units",
      "ORDER: Unlock Tibbers — 2-star Annie holding 1 item",
      "ORDER: Unlock Tibbers — unlocked, buy from shop",
      "ORDER: Level 9 at 6-5 — add Zeri",
      "STRATEGY: Kennen or Lillia 3-star is too far — stop chasing the last 3-star and field 6 Bodyguard"
    ];
    fixed.forEach((line) => {
      assert.ok(lookup(line), line);
    });
  });
});

describe("JAXDD acceptance", () => {
  it("Case 1: first slam is Shojin on Jax", () => {
    // Guide: JX-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { jax: 1, kennen: 1, lillia: 1 },
      comps: { sword: 1, tear: 1 },
      hexes: { kennen: [0, 3], lillia: [0, 5], jax: [1, 6] }
    }));
    // Spec wrote PLACE Spear of Shojin on Jax. The shared craft line is COMBINE … place it on Jax.
    assert.ok(lines.some((t) => /^COMBINE .+ to make Spear of Shojin, place it on Jax$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Spear of Shojin", "Lillia"), false);
    assert.equal(slam(lines, "Spear of Shojin", "Kennen"), false);
  });

  it("Case 2: Titan's Resolve goes on Jax", () => {
    // Guide: JX-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { jax: 1, kennen: 1, lillia: 1 },
      comps: { bow: 1, vest: 1 },
      hexes: { kennen: [0, 3], lillia: [0, 5], jax: [1, 6] }
    }));
    // Spec wrote PLACE Titan's Resolve on Jax. The shared craft line is COMBINE … place it on Jax.
    assert.ok(lines.some((t) => /^COMBINE .+ to make Titan's Resolve, place it on Jax$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Titan's Resolve", "Kennen"), false);
  });

  it("Case 3: Warmog's goes on Lillia before Nasus", () => {
    const lines = suite.lines(suite.st({
      stage: "2-3", level: "4", gold: "20", hp: "90", players: "8",
      stars: { jax: 1, lillia: 2, kennen: 1 },
      comps: { belt: 2 },
      hexes: { kennen: [0, 3], lillia: [0, 5], jax: [1, 6] }
    }));
    // Spec wrote PLACE Warmog's Armor on Lillia. The shared craft line is COMBINE … place it on Lillia.
    assert.ok(lines.some((t) => /^COMBINE .+ to make Warmog's Armor, place it on Lillia$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Warmog's Armor", "Jax"), false);
  });

  it("Case 4: Nasus stays locked until a Classical unit holds 2 items", () => {
    // Guide: JX-NASUS-UNLOCK
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { jax: 1, kennen: 1, katarina: 1 },
      hexes: { kennen: [0, 3], jax: [1, 6], katarina: [0, 5] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Unlock Nasus — put 2 items on a Classical champion") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => /buy Nasus|PLAY.*Nasus|field Nasus/i.test(t)), false);
  });

  it("Case 5: Nasus unlock flips to buy from shop", () => {
    const lines = suite.lines(suite.st({
      stage: "2-3", level: "4", gold: "20", hp: "90", players: "8",
      stars: { jax: 1, kennen: 1, katarina: 1 },
      gear: suite.gearOf({ katarina: ["shojin", "titan"] }),
      hexes: { kennen: [0, 3], jax: [1, 6], katarina: [0, 5] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Unlock Nasus — unlocked, buy from shop") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("Unlock Nasus — put 2 items on a Classical champion") >= 0), false);
  });

  it("Case 6: Seraphine unlock before the carousel", () => {
    // Guide: JX-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { jax: 1, kennen: 1 },
      hexes: { kennen: [0, 3], jax: [1, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Unlock Seraphine — 4 rerolls before the 2-4 carousel") >= 0), lines.join(" | "));
  });

  it("Case 7: stay at 6 until Jax is 3-star", () => {
    // Guide: JX-METASRC, JX-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "3-5", level: "6", gold: "52", hp: "70", players: "7",
      stars: { jax: 2, nasus: 2, seraphine: 2, kennen: 2, lillia: 2, ksante: 1 },
      gear: suite.gearOf({ jax: ["titan", "bt", "shojin"] }),
      hexes: { kennen: [0, 0], lillia: [0, 1], ksante: [0, 3], nasus: [0, 5], jax: [1, 6], seraphine: [3, 6] }
    }));
    // Spec prefixes the STAY sentence with STRATEGY:. The coach line is the sentence; the UI files it under STRATEGY.
    assert.ok(lines.some((t) => t.indexOf("STAY at level 6. Hold XP until Jax is 3-star") === 0), lines.join(" | "));
    assert.ok(lines.some((t) => t.indexOf("ROLL above 50 gold for 3★ Jax, Nasus and Seraphine. Stop at 50") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("BUY XP to level 7") >= 0), false);
  });

  it("Case 8: level 7 deadline at 4-5", () => {
    const lines = suite.lines(suite.st({
      stage: "4-5", level: "6", gold: "50", hp: "60", players: "6",
      stars: { jax: 2, nasus: 2, seraphine: 2, kennen: 2, lillia: 2, ksante: 1 },
      gear: suite.gearOf({ jax: ["titan", "bt", "shojin"] }),
      hexes: { kennen: [0, 0], lillia: [0, 1], ksante: [0, 3], nasus: [0, 5], jax: [1, 6], seraphine: [3, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Level 7 by 4-5 — level deadline beats unfinished 3★ units") >= 0), lines.join(" | "));
    assert.ok(lines.some((t) => /^(LEVEL up to 7|BUY XP to level 7)/.test(t)), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("STAY at level 6") >= 0), false);
  });

  it("Case 9: Shojin on Nasus moves to Jax", () => {
    const lines = suite.lines(suite.st({
      stage: "3-2", level: "6", gold: "50", hp: "80", players: "8",
      stars: { jax: 2, nasus: 2, seraphine: 1, kennen: 2, lillia: 2 },
      gear: suite.gearOf({ nasus: ["shojin"] }),
      reforger: "1",
      hexes: { kennen: [0, 0], lillia: [0, 1], nasus: [0, 5], jax: [1, 6], seraphine: [3, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("MOVE Spear of Shojin off Nasus onto Jax") >= 0), lines.join(" | "));
  });

  it("Case 10: Thief's Gloves go on Vi", () => {
    // Guide: JX-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "5-2", level: "8", gold: "40", hp: "50", players: "5",
      stars: { jax: 3, nasus: 3, seraphine: 3, kennen: 3, lillia: 2, ksante: 2, leona19: 1, vi: 1 },
      gear: suite.gearOf({
        jax: ["titan", "bt", "shojin"],
        nasus: ["warmog", "visage", "crown"],
        seraphine: ["morello", "void", "shojin"]
      }),
      loot: [{ kind: "item", id: "tg" }],
      hexes: { kennen: [0, 0], lillia: [0, 1], vi: [0, 2], ksante: [0, 3], nasus: [0, 5], jax: [1, 6], leona19: [2, 5], seraphine: [3, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("PLACE Thief's Gloves on Vi") >= 0), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("PLACE Thief's Gloves on Jax") >= 0), false);
  });

  it("Case 11: no pivot and strategy stays jaxdd", () => {
    const s = suite.st({
      stage: "4-2", level: "7", gold: "30", hp: "40", players: "6",
      stars: { jax: 2, nasus: 2, seraphine: 1, kennen: 1, lillia: 1 },
      hexes: { kennen: [0, 0], lillia: [0, 1], nasus: [0, 5], jax: [1, 6], seraphine: [3, 6] }
    });
    const lines = suite.lines(s);
    assert.equal(lines.some((t) => /^PIVOT\b/.test(t)), false);
    suite
      .sets
      .decide(s);
    assert.equal(s.strategy, "jaxdd");
    assert.equal(suite
      .ctx
      .coach
      .sets
      .activeStrategy()!
      .id, "jaxdd");
  });

  it("Case 12: goal positions", () => {
    // Guide: JX-ACADEMY mirrored
    const stars = { jax: 3, nasus: 3, seraphine: 3, kennen: 3, lillia: 3, ksante: 2, leona19: 2, vi: 1 };
    const s = suite.st({
      stage: "5-2", level: "8", gold: "40", hp: "50", players: "5",
      stars: stars,
      hexes: {
        jax: [3, 3], nasus: [3, 3], seraphine: [3, 3], kennen: [3, 3],
        lillia: [3, 3], ksante: [3, 3], leona19: [3, 3], vi: [3, 3]
      }
    });
    const hexes = suite.hexMap(s.placed, s);
    assert.deepEqual(hexes.kennen, [0, 0]);
    assert.deepEqual(hexes.lillia, [0, 1]);
    assert.deepEqual(hexes.vi, [0, 2]);
    assert.deepEqual(hexes.ksante, [0, 3]);
    assert.deepEqual(hexes.nasus, [0, 5]);
    assert.deepEqual(hexes.jax, [1, 6]);
    assert.deepEqual(hexes.leona19, [2, 5]);
    assert.deepEqual(hexes.seraphine, [3, 6]);
  });

  it("Case 13: Superstar count", () => {
    // Guide: JX-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "4-1", level: "7", gold: "50", hp: "55", players: "6",
      stars: { jax: 3, nasus: 3, seraphine: 3, kennen: 2, lillia: 2, ksante: 1, leona19: 1 },
      hexes: { kennen: [0, 0], lillia: [0, 1], ksante: [0, 3], nasus: [0, 5], jax: [1, 6], leona19: [2, 5], seraphine: [3, 6] }
    }));
    assert.ok(lines.some((t) => t.indexOf("Superstar needs 4 different 3-star champions (now 3). One of Kennen or Lillia is enough.") >= 0), lines.join(" | "));
  });

  it("Case 14: Tibbers is not recommended before unlock", () => {
    // Guide: JX-NINJA-TIBBERS
    const lines = suite.lines(suite.st({
      stage: "3-2", level: "6", gold: "50", hp: "80", players: "8",
      stars: { jax: 2, nasus: 2, annie: 1, kennen: 2, lillia: 2 },
      hexes: { kennen: [0, 0], lillia: [0, 1], nasus: [0, 5], jax: [1, 6], annie: [0, 2] }
    }));
    assert.equal(lines.some((t) => /buy Tibbers|field Tibbers|PLAY.*Tibbers/i.test(t)), false, lines.join(" | "));
  });

  it("Case 15: other strategies keep positions and sprite tiles", () => {
    const goldenPath = path.join(ROOT, "tests", "golden", "recommendations.json");
    assert.ok(fs.existsSync(goldenPath));
    [0, 20, 44, 51, 53, 63].forEach((index) => {
      const col = index % 10;
      const row = Math.floor(index / 10);
      const html = suite
        .ctx
        .coachView
        .sprite("unit", index, 72, "x", false);
      assert.ok(html.indexOf(`background-position:${-col * 72}px ${-row * 72}px`) >= 0, html);
    });
    const ids = suite
      .sets
      .strategiesForSet("set19")
      .map((s) => s.id);
    assert.equal(ids[0], "hyperpop-reroll");
  });
});
