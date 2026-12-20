import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/** Acceptance cases from req/set19-kda.md §13 (K/DA Reroll). */
class KdaSuite {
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
      .applyActiveFromState({ set: "set19", strategy: "kda" });
  }

  st(over: Partial<CoachState> & { hexes?: Record<string, PosCoord> }): CoachState {
    this.activate();
    const hexes = over.hexes || {};
    const rest = Object.assign({}, over);
    delete rest.hexes;
    const next = Object.assign({}, this.state.defaultState(), { set: "set19", strategy: "kda" }, rest);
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

  /** Every line the player would see. A trailing " (why)" from actionLabel is stripped. */
  lines(s: CoachState): string[] {
    const out = this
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
    out.forEach((t) => { assert.equal(/^PIVOT\b/.test(t), false, t); });
    return out;
  }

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

  hexMap(s: CoachState): Record<string, PosCoord> {
    const out: Record<string, PosCoord> = {};
    this
      .sets
      .suggestPositions(s.placed, s)
      .forEach((p) => { out[p.id] = [p.pos[0], p.pos[1]]; });
    return JSON.parse(JSON.stringify(out));
  }
}

const suite = new KdaSuite(loadCoach());

function slam(lines: string[], item: string, unit: string): boolean {
  return lines.some((t) => t.indexOf(item) >= 0 && t.indexOf(unit) >= 0 && (t.indexOf("COMBINE") === 0 || t.indexOf("PLACE") === 0));
}

describe("K/DA Reroll registration", () => {
  it("Case 31: strategy list, default, display name, roster, star helper", () => {
    // Guide: K-ACADEMY, K-BLITZ-GUIDE, K-NINJA, K-BLITZ-ARTICLE
    suite.activate();
    const ids = JSON.parse(JSON.stringify(suite
      .sets
      .strategiesForSet("set19")
      .map((s) => s.id)));
    assert.deepEqual(ids, ["hyperpop-reroll", "ionic", "jhin", "kda", "jaxdd", "renegade-reroll"]);
    assert.equal(ids[0], "hyperpop-reroll");
    assert.equal(suite
      .sets
      .resolveSetAndStrategy("set19", "default")
      .strategy, "hyperpop-reroll");
    const def = suite
      .sets
      .strategiesForSet("set19")
      .filter((s) => s.id === "kda")[0];
    assert.equal(def.name, "K/DA Reroll");
    assert.equal(Object.prototype.hasOwnProperty.call(def, "contested"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(suite
      .ctx
      .set19KdaStrategy, "contested"), false);

    const expectUnits: Record<string, { cost: number; traits: string[]; range: number; sprite: number }> = {
      lillia: { cost: 1, traits: ["K/DA", "Bodyguard"], range: 1, sprite: 63 },
      neeko: { cost: 1, traits: ["K/DA", "Encore", "Prodigy"], range: 4, sprite: 64 },
      gragas: { cost: 2, traits: ["K/DA", "Juggernaut"], range: 1, sprite: 65 },
      evelynn: { cost: 3, traits: ["K/DA", "Renegade"], range: 1, sprite: 66 },
      kaisa: { cost: 3, traits: ["K/DA", "Trickshot"], range: 5, sprite: 67 },
      ekko: { cost: 3, traits: ["True Damage", "Juggernaut", "Prodigy"], range: 1, sprite: 68 },
      akalikda: { cost: 5, traits: ["K/DA"], range: 1, sprite: 69 }
    };
    Object
      .keys(expectUnits)
      .forEach((id) => {
        const u = suite.ctx.UNIT[id];
        const want = expectUnits[id];
        assert.equal(u.cost, want.cost, id);
        assert.deepEqual(JSON.parse(JSON.stringify(u.traits)), want.traits, id);
        assert.equal(u.range, want.range, id);
        assert.equal(u.sprite, want.sprite, id);
        assert.equal(u.fallback, undefined, id);
      });

    const trait = (name: string): string[] => {
      const row = suite
        .ctx
        .set19Catalog
        .traits
        .filter((t) => t.name === name)[0];
      return row
        .ids
        .slice();
    };
    const kdaIds = JSON.parse(JSON.stringify(suite
      .ctx
      .set19Catalog
      .kda
      .slice()
      .sort()));
    assert.deepEqual(kdaIds, ["akalikda", "evelynn", "gragas", "kaisa", "leona19", "lillia", "neeko"]);
    assert.deepEqual(JSON.parse(JSON.stringify(trait("K/DA").slice().sort())), kdaIds);
    ["nasus", "tibbers", "ksante", "leona19", "lillia"].forEach((id) => { assert.ok(trait("Bodyguard").indexOf(id) >= 0); });
    ["jhin", "lucian", "yuumi", "neeko"].forEach((id) => { assert.ok(trait("Encore").indexOf(id) >= 0); });
    ["lux", "neeko", "ekko"].forEach((id) => { assert.ok(trait("Prodigy").indexOf(id) >= 0); });
    ["annie", "braum", "gragas", "ekko"].forEach((id) => { assert.ok(trait("Juggernaut").indexOf(id) >= 0); });
    ["aurora", "samira", "evelynn"].forEach((id) => { assert.ok(trait("Renegade").indexOf(id) >= 0); });
    ["samira", "kaisa"].forEach((id) => { assert.ok(trait("Trickshot").indexOf(id) >= 0); });
    assert.ok(trait("True Damage").indexOf("ekko") >= 0);

    const board17 = suite.st({
      stage: "4-1", level: "6",
      stars: { neeko: 3, lillia: 3, gragas: 2, evelynn: 1, seraphine: 2, ekko: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    });
    assert.equal(suite.ctx.set19KdaStrategy.kdaStarLevels(board17), 9);
    const benched = suite.st({
      stage: "4-1", level: "6",
      stars: { neeko: 3, lillia: 3, gragas: 2, evelynn: 1, seraphine: 2, ekko: 1 },
      hexes: { gragas: [0, 3], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    });
    assert.equal(suite.ctx.set19KdaStrategy.kdaStarLevels(benched), 6);
    const board18 = suite.st({
      stage: "4-5", level: "7",
      stars: { neeko: 3, lillia: 3, gragas: 3, evelynn: 2, leona19: 1, seraphine: 2, ekko: 1 },
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    });
    assert.equal(suite.ctx.set19KdaStrategy.kdaStarLevels(board18), 12);
    const empty = suite.st({ stage: "2-1", level: "3", stars: {}, hexes: {} });
    assert.equal(suite.ctx.set19KdaStrategy.kdaStarLevels(empty), 0);
    const emblem = suite.st({
      stage: "4-5", level: "7",
      stars: { neeko: 3, lillia: 3, gragas: 3, evelynn: 2, leona19: 1, seraphine: 2, ekko: 1 },
      gear: suite.gearOf({ seraphine: ["s19-kda"] }),
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    });
    assert.equal(suite.ctx.set19KdaStrategy.kdaStarLevels(emblem), 12);
    assert.equal(suite
      .ctx
      .SHEETS
      .unit
      .rows, 8);
    const state = suite
      .state
      .defaultState() as CoachState & { contested?: unknown };
    assert.equal(state.contested, undefined);
  });

  it("Case 30 sprite offsets stay on the 72px grid", () => {
    [0, 20, 44, 51, 53].forEach((index) => {
      const col = index % 10;
      const row = Math.floor(index / 10);
      const html = suite
        .ctx
        .coachView
        .sprite("unit", index, 72, "x", false);
      assert.ok(html.indexOf(`background-position:${-col * 72}px ${-row * 72}px`) >= 0, html);
    });
  });
});

describe("K/DA Reroll items", () => {
  it("Case 1: first slam is Shojin on Neeko", () => {
    // Guide: K-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { neeko: 1, lillia: 1, gragas: 1 },
      comps: { sword: 1, tear: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6] }
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Spear of Shojin, place it on Neeko$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Spear of Shojin", "Lillia"), false);
    assert.equal(slam(lines, "Spear of Shojin", "Gragas"), false);
    assert.equal(suite.section(lines.filter((t) => t.indexOf("Spear of Shojin") >= 0)[0]), "actions");
  });

  it("Case 2: first Gargoyle goes on Gragas", () => {
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { neeko: 1, lillia: 1, gragas: 1 },
      comps: { vest: 1, cloak: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6] }
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Gargoyle Stoneplate, place it on Gragas$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Gargoyle Stoneplate", "Lillia"), false);
  });

  it("Case 3: Gargoyle goes on Lillia before Gragas is owned", () => {
    // Guide: K-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "2-1", level: "3", gold: "10", hp: "100", players: "8",
      stars: { neeko: 1, lillia: 2 },
      comps: { vest: 1, cloak: 1 },
      hexes: { lillia: [0, 3], neeko: [3, 6] }
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Gargoyle Stoneplate, place it on Lillia$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Gargoyle Stoneplate", "Neeko"), false);
  });

  it("Case 4: move Gargoyle from Lillia to Gragas when a Reforger is in hand", () => {
    const lines = suite.lines(suite.st({
      stage: "3-2", level: "5", gold: "50", hp: "80", players: "8", reforger: "1",
      stars: { neeko: 2, lillia: 2, gragas: 1, seraphine: 1 },
      gear: suite.gearOf({ lillia: ["gargoyle"] }),
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(lines.some((t) => t.indexOf("MOVE Gargoyle Stoneplate off Lillia onto Gragas") === 0));
    assert.equal(lines.some((t) => t.indexOf("MOVE Gargoyle Stoneplate off Gragas") === 0), false);
  });

  it("Case 5: no clickable MOVE without a Reforger", () => {
    const lines = suite.lines(suite.st({
      stage: "3-2", level: "5", gold: "50", hp: "80", players: "8", reforger: "0",
      stars: { neeko: 2, lillia: 2, gragas: 1, seraphine: 1 },
      gear: suite.gearOf({ lillia: ["gargoyle"] }),
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(lines.some((t) => t.indexOf("BUILD Gragas: Gargoyle Stoneplate, Spirit Visage, Crownguard.") === 0));
    assert.ok(lines.some((t) => t.indexOf("STRATEGY: Move Gargoyle Stoneplate from Lillia to Gragas as soon as you get a Reforger") === 0));
    assert.equal(lines.some((t) => /^MOVE .+ off .+ onto /.test(t)), false);
    assert.equal(suite.section("STRATEGY: Move Gargoyle Stoneplate from Lillia to Gragas as soon as you get a Reforger"), "strategy");
  });

  it("Case 5 variant: the second move asks for another Reforger", () => {
    const lines = suite.lines(suite.st({
      stage: "3-2", level: "5", gold: "50", hp: "80", players: "8", reforger: "1",
      stars: { neeko: 2, lillia: 2, gragas: 1, seraphine: 1 },
      gear: suite.gearOf({ lillia: ["gargoyle", "warmog"] }),
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(lines.some((t) => t.indexOf("MOVE Gargoyle Stoneplate off Lillia onto Gragas") === 0));
    assert.ok(lines.some((t) => t.indexOf("another Reforger") >= 0));
  });

  it("Case 6: Jeweled Gauntlet goes on Evelynn, not off Neeko", () => {
    // Guide: K-ACADEMY late transfer is not implemented
    const lines = suite.lines(suite.st({
      stage: "4-5", level: "7", gold: "30", hp: "60", players: "6", reforger: "2",
      stars: { neeko: 3, lillia: 3, gragas: 3, seraphine: 2, evelynn: 2, leona19: 1 },
      comps: { rod: 1, gloves: 1 },
      gear: suite.gearOf({
        neeko: ["shojin", "jg", "flail"],
        seraphine: ["void", "morello", "shojin"],
        gragas: ["gargoyle", "visage", "crown"]
      }),
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Jeweled Gauntlet, place it on Evelynn$/.test(t)), lines.join(" | "));
    assert.equal(lines.some((t) => t.indexOf("off Neeko") >= 0), false);
    assert.equal(lines.some((t) => t.indexOf("BUILD Neeko") >= 0), false);
  });

  it("Case 7: Void Staff goes on Seraphine", () => {
    const lines = suite.lines(suite.st({
      stage: "3-5", level: "5", gold: "50", hp: "80", players: "8",
      stars: { neeko: 2, lillia: 2, gragas: 2, seraphine: 2 },
      comps: { bow: 1, tear: 1 },
      gear: suite.gearOf({ neeko: ["shojin"] }),
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(lines.some((t) => /^COMBINE .+ to make Void Staff, place it on Seraphine$/.test(t)), lines.join(" | "));
    assert.equal(slam(lines, "Void Staff", "Neeko"), false);
  });

  it("Case 8: Akali components wait and do not name Edge of Night", () => {
    const s = suite.st({
      stage: "4-2", level: "6", gold: "30", hp: "70", players: "7",
      stars: { neeko: 2, lillia: 2, gragas: 2, ekko: 1 },
      comps: { sword: 1, vest: 1 },
      gear: suite.gearOf({
        neeko: ["shojin", "jg", "flail"],
        gragas: ["gargoyle", "visage", "crown"],
        lillia: ["warmog", "gargoyle", "steadfast"]
      }),
      hexes: { gragas: [0, 3], lillia: [0, 4], ekko: [0, 5], neeko: [3, 6] }
    });
    const lines = suite.lines(s);
    const acts = suite.actions(s);
    assert.ok(lines.some((t) => t.indexOf("HOLD B.F. Sword on bench") === 0));
    assert.ok(lines.some((t) => t.indexOf("HOLD Chain Vest on bench") === 0));
    acts.forEach((a) => {
      const blob = `${a.text || ""} ${a.why || ""}`;
      assert.equal(blob.indexOf("Edge of Night") >= 0, false, blob);
    });
    assert.equal(lines.some((t) => /^(PLACE|BUILD|BENCH)\b/.test(t) && /Akali|Evelynn|Seraphine/.test(t)), false);
    assert.equal(lines.some((t) => /Ekko/.test(t) && /^(PLACE|MOVE|COMBINE|BUILD|HOLD)\b/.test(t)), false);
    assert.equal(suite.section(lines.filter((t) => t.indexOf("HOLD B.F. Sword") === 0)[0]), "strategy");
  });

  it("Case 9: K/DA Emblem goes on Seraphine and switches her BUILD line", () => {
    // Guide: K-MOBA-COMP, K-ACADEMY, K-TFTGUIDES
    const before = suite.lines(suite.st({
      stage: "4-1", level: "6", gold: "30", hp: "70", players: "7",
      stars: { neeko: 3, lillia: 3, gragas: 2, seraphine: 2, evelynn: 1, ekko: 1 },
      gear: suite.gearOf({ seraphine: ["void"] }),
      loot: [{ kind: "item", id: "s19-kda" }],
      hexes: { gragas: [0, 3], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(before.some((t) => t.indexOf("PLACE K/DA Emblem on Seraphine") === 0));
    assert.ok(before.some((t) => t.indexOf("BUILD Seraphine: Void Staff, Morellonomicon, Spear of Shojin.") === 0));
    assert.equal(before.some((t) => t.indexOf("PLACE K/DA Emblem on Neeko") >= 0), false);
    assert.equal(before.some((t) => t.indexOf("PLACE K/DA Emblem on Ekko") >= 0), false);
    const worn = suite.lines(suite.st({
      stage: "4-1", level: "6", gold: "30", hp: "70", players: "7",
      stars: { neeko: 3, lillia: 3, gragas: 2, seraphine: 2, evelynn: 1, ekko: 1 },
      gear: suite.gearOf({ seraphine: ["s19-kda", "void"] }),
      hexes: { gragas: [0, 3], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(worn.some((t) => t.indexOf("BUILD Seraphine: K/DA Emblem, Void Staff, Spear of Shojin.") === 0));
  });

  it("Case 20: Thief's Gloves go on empty Lillia", () => {
    // Guide: K-LACASITA, K-BLITZ-UNIT. Seraphine and Evelynn as extra candidates are unguided.
    const s = suite.st({
      stage: "2-5", level: "4", gold: "20", hp: "90", players: "8",
      stars: { neeko: 1, lillia: 1, gragas: 1, seraphine: 1 },
      loot: [{ kind: "item", id: "tg" }],
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6], seraphine: [3, 5] }
    });
    const lines = suite.lines(s);
    const tg = suite
      .actions(s)
      .filter((a) => String(a.text || "").indexOf("PLACE Thief's Gloves on Lillia") === 0)[0];
    assert.ok(tg);
    assert.equal(tg.why, "3 empty slots");
    assert.equal(lines.some((t) => t.indexOf("PLACE Thief's Gloves on Neeko") >= 0), false);
    assert.equal(lines.some((t) => t.indexOf("PLACE Thief's Gloves on Gragas") >= 0), false);
  });
});

describe("K/DA Reroll economy", () => {
  it("Case 10: stay at 5 and roll above 50 until both 1-costs are 3-star", () => {
    // Guide: K-ACADEMY, K-MOBA-COMP
    const lines = suite.lines(suite.st({
      stage: "3-5", level: "5", gold: "54", hp: "70", players: "8",
      stars: { neeko: 3, lillia: 2, gragas: 2, seraphine: 1, evelynn: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    const orders = suite.orders(lines);
    assert.ok(orders.some((t) => t.indexOf("Level 6 once Neeko and Lillia are 3★ — until then stay at 5 and only roll gold above 50") === 0));
    assert.ok(lines.some((t) => t.indexOf("STAY at level 5. Hold XP until Neeko and Lillia are 3-star") === 0));
    assert.ok(lines.some((t) => t.indexOf("ROLL above 50 gold for 3★ Lillia, Gragas and Seraphine. Stop at 50") === 0));
    assert.equal(lines.some((t) => t.indexOf("BUY XP to level 6") === 0), false);
    assert.equal(lines.some((t) => t.indexOf("LEVEL up to 6") === 0), false);
  });

  it("Case 11: buy XP to 6 once Neeko and Lillia are 3-star", () => {
    const lines = suite.lines(suite.st({
      stage: "3-5", level: "5", gold: "60", hp: "70", players: "8",
      stars: { neeko: 3, lillia: 3, gragas: 2, seraphine: 1, evelynn: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(suite.orders(lines).some((t) => t.indexOf("Level 6 — Neeko and Lillia are 3★") === 0));
    assert.ok(lines.some((t) => t.indexOf("BUY XP to level 6") === 0 || t.indexOf("LEVEL up to 6") === 0));
    assert.equal(lines.some((t) => t.indexOf("STAY at level 5") >= 0), false);
    assert.equal(lines.some((t) => t.indexOf("ROLL above 50 gold") === 0), false);
  });

  it("Case 12: level 6 deadline at 4-1 beats unfinished 3-stars", () => {
    // Guide: K-BLITZ-STATS
    const lines = suite.lines(suite.st({
      stage: "4-1", level: "5", gold: "40", hp: "70", players: "8",
      stars: { neeko: 2, lillia: 3, gragas: 2, seraphine: 1, evelynn: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(suite.orders(lines).some((t) => t.indexOf("Level 6 by 4-1 — level deadline beats unfinished 3★ units") === 0));
    assert.ok(lines.some((t) => t.indexOf("BUY XP to level 6") === 0));
    assert.equal(lines.some((t) => t.indexOf("STAY at level 5") >= 0), false);
    assert.equal(lines.some((t) => t.indexOf("ROLL above 50 gold") === 0), false);
  });

  it("Case 13: buy XP to 7 once Gragas is 3-star", () => {
    // Guide: K-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "4-2", level: "6", gold: "56", hp: "65", players: "7",
      stars: { neeko: 3, lillia: 3, gragas: 3, seraphine: 2, evelynn: 2, leona19: 1 },
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(suite.orders(lines).some((t) => t.indexOf("Level 7 — Gragas is 3★") === 0));
    assert.ok(lines.some((t) => t.indexOf("BUY XP to level 7") === 0));
    assert.equal(lines.some((t) => t.indexOf("STAY at level 6") >= 0), false);
  });

  it("Case 13 before-variant: stay and roll at 4-2, deadline at 4-5", () => {
    const early = suite.lines(suite.st({
      stage: "4-2", level: "6", gold: "56", hp: "65", players: "7",
      stars: { neeko: 3, lillia: 3, gragas: 2, seraphine: 2, evelynn: 2, leona19: 1 },
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(suite.orders(early).some((t) => t.indexOf("Level 7 once Gragas is 3★ — until then stay at 6 and only roll gold above 50") === 0));
    assert.ok(early.some((t) => t.indexOf("STAY at level 6. Hold XP until Gragas is 3-star") === 0));
    assert.ok(early.some((t) => t.indexOf("ROLL above 50 gold for 3★ Gragas and Seraphine. Stop at 50") === 0));
    const late = suite.lines(suite.st({
      stage: "4-5", level: "6", gold: "56", hp: "65", players: "7",
      stars: { neeko: 3, lillia: 3, gragas: 2, seraphine: 2, evelynn: 2, leona19: 1 },
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(suite.orders(late).some((t) => t.indexOf("Level 7 by 4-5 — level deadline beats unfinished 3★ units") === 0));
    assert.ok(late.some((t) => t.indexOf("BUY XP to level 7") === 0));
  });

  it("Case 14: do not roll at 50 gold", () => {
    const lines = suite.lines(suite.st({
      stage: "3-5", level: "5", gold: "50", hp: "70", players: "8",
      stars: { neeko: 3, lillia: 2, gragas: 2, seraphine: 1, evelynn: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(lines.some((t) => t.indexOf("STAY at level 5. Hold XP until Neeko and Lillia are 3-star") === 0));
    assert.equal(lines.some((t) => t.indexOf("ROLL above 50 gold") === 0), false);
    assert.equal(suite.section("STAY at level 5. Hold XP until Neeko and Lillia are 3-star"), "strategy");
  });

  it("Case 15: Evelynn stays locked while Gragas is only on the bench", () => {
    // Guide: K-NINJA, K-ACADEMY
    const lines = suite.lines(suite.st({
      stage: "2-2", level: "3", gold: "8", hp: "100", players: "8",
      stars: { neeko: 1, lillia: 1, gragas: 1 },
      hexes: { lillia: [0, 3], neeko: [3, 6] }
    }));
    const orders = suite.orders(lines);
    assert.ok(orders.some((t) => t.indexOf("Unlock Evelynn — field 3 different K/DA or Renegade champions") === 0));
    assert.ok(orders.some((t) => t.indexOf("Unlock Seraphine — 4 rerolls before the 2-4 carousel") === 0));
    assert.ok(orders.some((t) => t.indexOf("Do not buy XP before 2-3 (keep 10+ gold at 2-1)") === 0));
    assert.equal(orders.some((t) => t.indexOf("Unlock Evelynn — unlocked, buy from shop") === 0), false);
  });

  it("Case 16: Evelynn unlocks once three K/DA units are on the board", () => {
    // Guide: K-BLITZ-GUIDE
    const lines = suite.lines(suite.st({
      stage: "2-5", level: "4", gold: "20", hp: "90", players: "8",
      stars: { neeko: 1, lillia: 1, gragas: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6] }
    }));
    const orders = suite.orders(lines);
    assert.ok(orders.some((t) => t.indexOf("Unlock Evelynn — unlocked, buy from shop") === 0));
    assert.equal(orders.some((t) => t.indexOf("Unlock Evelynn — field") === 0), false);
    assert.equal(lines.some((t) => /^(PLACE|BUILD|BENCH)\b/.test(t) && t.indexOf("Evelynn") >= 0), false);
    assert.equal(orders.some((t) => t.indexOf("Unlock Seraphine") === 0), false);
  });

  it("Case 17: Akali unlock counts board K/DA stars only", () => {
    // Guide: K-BLITZ-ARTICLE. Seraphine and Ekko are not K/DA.
    const lines = suite.lines(suite.st({
      stage: "4-1", level: "6", gold: "30", hp: "60", players: "7",
      stars: { neeko: 3, lillia: 3, gragas: 2, evelynn: 1, seraphine: 2, ekko: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(suite.orders(lines).some((t) => t.indexOf("Unlock Akali — reach 12 K/DA star levels (now 9); do not cash in 320 True Damage Bling") === 0));
    assert.ok(lines.some((t) => t.indexOf("STRATEGY: K/DA is at 9 star levels — push to 13, then 15 (5 to 10 is the weakest place to stop)") === 0));
    assert.equal(suite.orders(lines).some((t) => t.indexOf("Unlock Akali — 12 K/DA star levels reached") === 0), false);
    assert.equal(lines.some((t) => /^(PLACE|BUILD|BENCH)\b/.test(t) && t.indexOf("Akali") >= 0), false);
    const bench = suite.lines(suite.st({
      stage: "4-1", level: "6", gold: "30", hp: "60", players: "7",
      stars: { neeko: 3, lillia: 3, gragas: 2, evelynn: 1, seraphine: 2, ekko: 1 },
      hexes: { gragas: [0, 3], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    assert.ok(suite.orders(bench).some((t) => t.indexOf("(now 6)") >= 0));
    assert.ok(bench.some((t) => t.indexOf("K/DA is at 6 star levels") >= 0));
  });

  it("Case 18: Akali is buyable at 12 K/DA star levels", () => {
    // Guide: K-BLITZ-GUIDE
    const lines = suite.lines(suite.st({
      stage: "4-5", level: "7", gold: "30", hp: "55", players: "6",
      stars: { neeko: 3, lillia: 3, gragas: 3, evelynn: 2, leona19: 1, seraphine: 2, ekko: 1 },
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    }));
    const orders = suite.orders(lines);
    assert.ok(orders.some((t) => t.indexOf("Unlock Akali — 12 K/DA star levels reached, buy her from the shop") === 0));
    assert.ok(lines.some((t) => t.indexOf("STRATEGY: K/DA is at 12 star levels — push to 13, then 15 (5 to 10 is the weakest place to stop)") === 0));
    assert.ok(orders.some((t) => t.indexOf("Level 8 at 5-2") === 0));
    assert.equal(orders.some((t) => t.indexOf("Unlock Akali — reach 12") === 0), false);
  });

  it("Case 19: bail out without a pivot", () => {
    // Guide: K-BLITZ-ARTICLE
    const s = suite.st({
      stage: "4-5", level: "7", gold: "20", hp: "45", players: "6", strategy: "kda",
      stars: { neeko: 2, lillia: 2, gragas: 2, seraphine: 2, evelynn: 1, leona19: 1, ekko: 1 },
      hexes: { gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5] }
    });
    const lines = suite.lines(s);
    const starAt = lines.findIndex((t) => t.indexOf("STRATEGY: K/DA is at 8 star levels") === 0);
    const bailAt = lines.findIndex((t) => t.indexOf("STRATEGY: K/DA 3★ units are not coming — keep K/DA at 3 and play your strongest board") === 0);
    assert.ok(starAt >= 0);
    assert.ok(bailAt > starAt);
    assert.equal(lines.some((t) => t.indexOf("PIVOT") === 0), false);
    assert.equal(s.strategy, "kda");
  });

  it("Case 21: GUIDANCE rows and PLAY", () => {
    const lines = suite.lines(suite.st({
      stage: "1-4", level: "3", gold: "4", hp: "100", players: "8",
      stars: { neeko: 1 },
      hexes: { neeko: [3, 6] }
    }));
    const guidance = lines.filter((t) => t.indexOf("GUIDANCE") === 0)[0];
    assert.ok(guidance);
    assert.equal(lines.filter((t) => suite.section(t) === "strategy")[0].indexOf("GUIDANCE"), 0);
    assert.ok(guidance.indexOf("tear → sword → gloves → rod → vest") >= 0, guidance);
    assert.ok(guidance.indexOf("shojin → jg → flail → gargoyle → dcap → arch → blue") >= 0, guidance);
    assert.ok(lines.some((t) => t.indexOf("PLAY") === 0 && t.indexOf("neeko: level 5 slow roll above 50 gold for 3★ Neeko, Lillia and Gragas, then push K/DA to 15 star levels") >= 0));
    assert.equal(lines.some((t) => t.indexOf("Preferred components") >= 0), false);
    assert.equal(lines.some((t) => /^Need\b/.test(t)), false);
  });
});

describe("K/DA Reroll positions", () => {
  function owned(ids: string[], level: string, stage: string): CoachState {
    const stars: Record<string, number> = {};
    const hexes: Record<string, PosCoord> = {};
    ids.forEach((id) => {
      stars[id] = 1;
      hexes[id] = [3, 3];
    });
    return suite.st({ stage: stage, level: level, gold: "30", hp: "80", players: "6", stars: stars, hexes: hexes });
  }

  it("Cases 22–29: computed hexes", () => {
    // Guide: K-BLITZ-GUIDE, K-ACADEMY. Lillia [0,4] and Ekko [0,5] are unguided.
    assert.deepEqual(suite.hexMap(owned(["lillia", "neeko"], "3", "2-1")), { lillia: [0, 3], neeko: [3, 6] });
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine"], "4", "2-5")), {
      gragas: [0, 3], lillia: [0, 4], neeko: [3, 6], seraphine: [3, 5]
    });
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn"], "5", "3-2")), {
      gragas: [0, 3], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5]
    });
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "evelynn", "ekko"], "5", "3-2")), {
      gragas: [0, 3], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], neeko: [3, 6]
    });
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19"], "6", "4-1")), {
      gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], evelynn: [0, 6], neeko: [3, 6], seraphine: [3, 5]
    });
    const full8: Record<string, PosCoord> = {
      gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], akalikda: [1, 6], neeko: [3, 6], seraphine: [3, 5]
    };
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "akalikda", "ekko"], "8", "5-2")), full8);
    const noAkali = Object.assign({}, full8);
    delete noAkali.akalikda;
    noAkali.kaisa = [3, 4];
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "kaisa", "ekko"], "8", "5-2")), noAkali);
    const full9 = Object.assign({}, full8, { kaisa: [3, 4] });
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "akalikda", "ekko", "kaisa"], "9", "6-2")), full9);
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "leona19", "seraphine"], "4", "2-5")), {
      leona19: [0, 3], lillia: [0, 2], neeko: [3, 6], seraphine: [3, 5]
    });
    assert.deepEqual(suite.hexMap(owned(["gragas", "lillia", "seraphine", "kaisa"], "4", "2-5")), {
      gragas: [0, 3], lillia: [0, 4], seraphine: [3, 6], kaisa: [3, 5]
    });
    assert.deepEqual(suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "nasus"], "5", "2-5")), {
      gragas: [0, 3], lillia: [0, 4], nasus: [0, 2], neeko: [3, 6], seraphine: [3, 5]
    });
  });

  it("Case 32: positions ignore input order and stay stable when units are added", () => {
    const base = ["neeko", "lillia", "gragas", "seraphine"];
    const s = owned(base, "4", "2-5");
    const first = suite.hexMap(s);
    const reversed = s
      .placed
      .slice()
      .reverse();
    const scrambled = reversed.map((p) => Object.assign({}, p, { pos: [1, 1] as PosCoord }));
    assert.deepEqual(suite.hexMap(Object.assign({}, s, { placed: reversed })), first);
    assert.deepEqual(suite.hexMap(Object.assign({}, s, { placed: scrambled })), first);
    assert.deepEqual(suite.hexMap(s), first);

    const c23 = suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine"], "4", "2-5"));
    const c24 = suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn"], "5", "3-2"));
    Object
      .keys(c23)
      .forEach((id) => { assert.deepEqual(c24[id], c23[id]); });
    assert.deepEqual(c24.evelynn, [0, 6]);

    const c26 = suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19"], "6", "4-1"));
    const c27 = suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "ekko", "akalikda"], "8", "5-2"));
    Object
      .keys(c26)
      .forEach((id) => { assert.deepEqual(c27[id], c26[id]); });
    assert.deepEqual(c27.ekko, [0, 5]);
    assert.deepEqual(c27.akalikda, [1, 6]);
  });

  it("Case 33: range rule, including a level 10 Nasus filler", () => {
    const boards = [
      owned(["lillia", "neeko"], "3", "2-1"),
      owned(["neeko", "lillia", "gragas", "seraphine"], "4", "2-5"),
      owned(["neeko", "lillia", "gragas", "seraphine", "evelynn"], "5", "3-2"),
      owned(["neeko", "lillia", "gragas", "evelynn", "ekko"], "5", "3-2"),
      owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19"], "6", "4-1"),
      owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "akalikda", "ekko"], "8", "5-2"),
      owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "akalikda", "ekko", "kaisa"], "9", "6-2"),
      owned(["neeko", "lillia", "leona19", "seraphine"], "4", "2-5"),
      owned(["gragas", "lillia", "seraphine", "kaisa"], "4", "2-5"),
      owned(["neeko", "lillia", "gragas", "seraphine", "nasus"], "5", "2-5"),
      owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "akalikda", "ekko", "kaisa", "nasus"], "10", "6-2")
    ];
    boards.forEach((s) => {
      const placed = suite
        .sets
        .suggestPositions(s.placed, s);
      const seen: Record<string, boolean> = {};
      placed.forEach((p) => {
        const key = `${p.pos[0]},${p.pos[1]}`;
        assert.equal(seen[key], undefined);
        seen[key] = true;
        const range = suite.ctx.UNIT[p.id].range;
        if (typeof range === "number" && range <= 1)
          assert.ok(p.pos[0] <= 2, p.id);
        else
          assert.ok(p.pos[0] >= 2 && p.pos[0] !== 0, p.id);

        if (p.id === "neeko") {
          assert.equal(p.pos[0], 3);
          assert.equal(p.pos[1], 6);
        }

      });
    });
    const ten = suite.hexMap(owned(["neeko", "lillia", "gragas", "seraphine", "evelynn", "leona19", "akalikda", "ekko", "kaisa", "nasus"], "10", "6-2"));
    assert.deepEqual(ten.nasus, [0, 1]);
  });

  it("Case 34: placement notes", () => {
    const bad = suite.st({
      stage: "2-5", level: "4",
      stars: { neeko: 1, lillia: 1, gragas: 1, seraphine: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], seraphine: [0, 5], neeko: [3, 0] }
    });
    const notes = suite
      .sets
      .placementNotes(bad.placed, bad);
    assert.ok(notes.notes.some((t) => t === "MOVE Seraphine to the back row"));
    assert.equal(notes
      .bad
      .seraphine, true);
    assert.ok(notes.notes.some((t) => t === "MOVE Neeko to row 4, column 7"));
    const good = suite.st({
      stage: "2-5", level: "4",
      stars: { neeko: 1, lillia: 1, gragas: 1, seraphine: 1 },
      hexes: { gragas: [0, 3], lillia: [0, 4], neeko: [3, 6], seraphine: [3, 5] }
    });
    const quiet = suite
      .sets
      .placementNotes(good.placed, good);
    assert.equal(quiet.notes.some((t) => t.indexOf("MOVE") === 0), false);
    const eight = suite.st({
      stage: "5-2", level: "8",
      stars: { neeko: 1, lillia: 1, gragas: 1, seraphine: 1, evelynn: 1, leona19: 1, akalikda: 1, ekko: 1 },
      hexes: {
        gragas: [0, 3], leona19: [0, 2], lillia: [0, 4], ekko: [0, 5], evelynn: [0, 6], akalikda: [1, 6], neeko: [3, 6], seraphine: [3, 5]
      }
    });
    const flank = suite
      .sets
      .placementNotes(eight.placed, eight);
    assert.equal(flank.notes.some((t) => t.indexOf("MOVE Akali to the front row") === 0), false);
  });
});

describe("other strategies keep their positioning", () => {
  function stateOf(set: string, strategy: string, over: Partial<CoachState>): CoachState {
    suite
      .state
      .defaultState();
    suite
      .sets
      .applyActiveFromState({ set: set, strategy: strategy });
    const next = Object.assign({}, suite.state.defaultState(), { set: set, strategy: strategy }, over);
    suite
      .sets
      .applyActiveFromState({ set: set, strategy: strategy });
    next.stars = Object.assign(suite.state.emptyStars(), over.stars || {});
    next.extras = suite
      .state
      .emptyExtras();
    next.gear = suite
      .state
      .emptyGear();
    return next;
  }

  function hexesOf(s: CoachState): Record<string, PosCoord> {
    const out: Record<string, PosCoord> = {};
    suite
      .sets
      .suggestPositions(s.placed || [], s)
      .forEach((p) => { out[p.id] = [p.pos[0], p.pos[1]]; });
    return JSON.parse(JSON.stringify(out));
  }

  function everyone(ids: string[]): { stars: Record<string, number>; placed: PlacedUnit[] } {
    const stars: Record<string, number> = {};
    ids.forEach((id) => { stars[id] = 1; });
    return { stars: stars, placed: ids.map((id) => ({ id: id, pos: [3, 3] as PosCoord, stars: 1 })) };
  }

  it("Jazz Jhin level 6 mixed board (jhin.test.ts Case 21)", () => {
    const b = everyone(["jhin", "thresh", "nasus", "mel", "katarina", "samira"]);
    assert.deepEqual(hexesOf(stateOf("set19", "jhin", { stage: "4-2", level: "6", stars: b.stars, placed: b.placed })), {
      thresh: [0, 3], nasus: [0, 4], katarina: [0, 2], jhin: [3, 6], mel: [3, 5], samira: [3, 4]
    });
  });

  it("Jazz Jhin level 9 full board (jhin.test.ts Case 27)", () => {
    const b = everyone(["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"]);
    assert.deepEqual(hexesOf(stateOf("set19", "jhin", { stage: "4-2", level: "9", stars: b.stars, placed: b.placed })), {
      thresh: [0, 3], nasus: [0, 4], ksante: [0, 2], galio: [0, 5], smeech: [0, 1],
      jhin: [3, 6], mel: [3, 5], vladimir: [3, 4], lucian: [3, 3]
    });
  });

  it("Ionic Spark level 8 board (ionic.test.ts positions)", () => {
    assert.deepEqual(hexesOf(stateOf("set19", "ionic", {
      level: "8", stars: { shyvana: 2, jinx: 2, tibbers: 1, annie: 2, gwen: 1 },
      placed: [
        { id: "shyvana", pos: [3, 0], stars: 2 }, { id: "jinx", pos: [0, 0], stars: 2 }, { id: "tibbers", pos: [0, 4], stars: 1 },
        { id: "annie", pos: [3, 6], stars: 2 }, { id: "gwen", pos: [3, 5], stars: 1 }
      ]
    })), { jinx: [3, 6], gwen: [3, 5], shyvana: [0, 2], tibbers: [0, 3], annie: [1, 3] });
  });

  it("Set 18 Eclipse level 6 board with Amumu as the sixth unit (eclipse.test.ts)", () => {
    assert.deepEqual(hexesOf(stateOf("set18", "eclipse", {
      level: "6", gold: "47", hp: "64", stage: "3-3", xp: "0",
      stars: { kayle: 2, sejuani: 2, leona: 2, shen: 2, varus: 2, amumu: 2, diana: 2, aphelios: 2, alune: 2 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 }, { id: "sejuani", pos: [0, 3], stars: 2 }, { id: "leona", pos: [0, 2], stars: 2 },
        { id: "shen", pos: [0, 4], stars: 2 }, { id: "varus", pos: [2, 6], stars: 2 }
      ]
    })), { kayle: [3, 6], varus: [2, 6], sejuani: [0, 3], leona: [0, 2], shen: [0, 4], amumu: [0, 1] });
  });

  it("Set 18 Teemo Reroll level 8 board (teemo.test.ts full board positions)", () => {
    assert.deepEqual(hexesOf(stateOf("set18", "teemo", {
      level: "8", stage: "5-1",
      stars: { teemo18: 3, alistar: 3, leblanc: 2, kobuko18: 2, veigar: 2, hecarim: 1, morgana: 1 }
    })), { teemo18: [3, 6], alistar: [0, 3], leblanc: [3, 5], kobuko18: [0, 2], veigar: [3, 3], hecarim: [0, 4], morgana: [3, 4] });
  });
});
