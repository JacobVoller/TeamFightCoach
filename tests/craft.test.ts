import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "./harness";

class CraftSuite {
  ctx: CoachVm;
  craft: CoachVm["coach"]["craft"];
  state: CoachVm["coach"]["state"];
  gear: CoachVm["coach"]["gear"];
  sets: CoachVm["coach"]["sets"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.craft = ctx
      .coach
      .craft;
    this.state = ctx
      .coach
      .state;
    this.gear = ctx
      .coach
      .gear;
    this.sets = ctx
      .coach
      .sets;
  }

  st(over?: Partial<CoachState>): CoachState {
    this
      .state
      .defaultState(); // ensure registry defaults exist
    this
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const next = Object.assign({}, this.state.defaultState(), { set: "set18", strategy: "eclipse" }, over);
    this
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    if (over && over.stars)
      next.stars = Object.assign(this.state.emptyStars(), over.stars);

    if (over && over.extras)
      next.extras = Object.assign(this.state.emptyExtras(), over.extras);

    if (over && over.comps)
      next.comps = Object.assign(this.state.emptyComps(), over.comps);

    if (over && over.gear)
      next.gear = Object.assign(this.state.emptyGear(), over.gear);
    else
      next.gear = this
        .state
        .emptyGear();

    next.stars = Object.assign(this.state.emptyStars(), next.stars || {});
    next.extras = Object.assign(this.state.emptyExtras(), next.extras || {});
    return next;
  }
}

const suite = new CraftSuite(loadCoach());

describe("item craft helpers", () => {
  it("compFull / craftLine cover special and swap prefixes", () => {
    assert.equal(suite.craft.compFull("tear"), "Tear of the Goddess");
    assert.equal(suite.craft.compFull("nope"), "nope");
    const rb = suite
      .ctx
      .ITEM
      .rb;
    assert.match(suite.craft.craftLine(rb, "Kayle", null), /COMBINE .+ Rageblade, place it on Kayle/);
    assert.match(suite.craft.craftLine(rb, "Kayle", "SWAP X"), /^SWAP X\. COMBINE/);
    const crown = suite
      .ctx
      .ITEM
      .tcrown;
    assert.match(suite.craft.craftLine(crown, "Leona", null), /\(\+1 board slot\)/);
    const art = suite
      .ctx
      .ITEM
      .artifact;
    assert.ok(art && art.artifact);
    assert.doesNotMatch(suite.craft.craftLine(art, "Kayle", null), /\(\+1 board slot\)/);
    assert.equal(suite.craft.pairItem(null, null), undefined);
  });

  it("generic artifact ranks as BiS-quality equip and is not a component recipe", () => {
    assert.equal(suite.gear.isArtifactItem("artifact"), true);
    assert.equal(suite.gear.isArtifactItem("tcrown"), false);
    assert.equal(suite.gear.itemEquipRank("kayle", "artifact"), 0);
    assert.equal(suite.gear.itemEquipRank("kayle", "rb"), 0);
    assert.equal(suite.gear.itemEquipRank("kayle", "jg"), 1);
    const s = suite.st({
      stars: { kayle: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "item", id: "artifact" }, { kind: "item", id: "rb" }, null]
      })
    });
    assert.equal(suite.gear.artifactBisCredit(s, "kayle"), 1);
    assert.equal(suite.craft.craftResult(s, suite
      .ctx
      .ITEM
      .artifact, "kayle", null), null);
    // Artifact covers the next open top slot (JG); still need Deathcap while a slot is open.
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.gear.remainingBisNeed(s, "kayle", 3))),
      ["dcap"]
    );
    const full = suite.st({
      stars: { kayle: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [
          { kind: "item", id: "artifact" },
          { kind: "item", id: "rb" },
          { kind: "item", id: "jg" }
        ]
      })
    });
    // Artifact + 2 of top 3 ⇒ third BiS (Deathcap) is credited; plan is done.
    assert.deepEqual(JSON.parse(JSON.stringify(suite.gear.remainingBisNeed(full, "kayle", 3))), []);
  });

  it("remainingBisNeed counts duplicate ranked items separately", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.ctx.UNIT.kobuko.ranked.slice(0, 3))),
      ["visage", "gargoyle", "gargoyle"]
    );
    const oneGarg = Object.assign(suite.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: Object.assign(suite.state.emptyStars(), { kobuko: 2 }),
      gear: Object.assign(suite.state.emptyGear(), {
        kobuko: [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "warmog" }, null]
      })
    });
    suite
      .sets
      .applyActiveFromState(oneGarg);
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite.gear.remainingBisNeed(oneGarg, "kobuko", 3))),
      ["visage", "gargoyle"]
    );
    suite
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  it("take depletes a component pool; canMake handles doubles", () => {
    const pool = { bow: 2, rod: 1 };
    assert.equal(suite.craft.canMake(pool, "bow", "bow"), true);
    assert.equal(suite.craft.canMake(pool, "bow", "rod"), true);
    assert.equal(suite.craft.canMake(pool, "vest", "belt"), false);
    suite
      .craft
      .take(pool, "bow", "rod");
    assert.equal(pool.bow, 1);
    assert.equal(pool.rod, 0);
  });

  it("needPairLine without picks omits Pick clause", () => {
    assert.equal(suite.craft.needPairLine(["belt", "tear"], []), "Need Complete: Giant's Belt + Tear of the Goddess");
    assert.equal(suite.craft.needPairLine(null as unknown as string[], null as unknown as string[]), "Need Complete: ");
  });

  it("preferredComponentIds ranks five comps for shared scorer strategies (pads to 5)", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "ionic" });
    const strat = suite
      .sets
      .activeStrategy();
    assert.ok(strat);
    assert.notEqual(strat!.id, "hyperpop-reroll");
    const st = Object.assign(suite.state.defaultState(), {
      set: "set19",
      strategy: "ionic",
      stars: Object.assign(suite.state.emptyStars(), { shyvana: 2, jinx: 2 })
    });
    suite
      .sets
      .applyActiveFromState(st);
    const ids = suite
      .craft
      .preferredComponentIds(st, strat, 5);
    assert.equal(ids.length, 5);
    const known = ["sword", "bow", "rod", "tear", "vest", "cloak", "belt", "gloves"];
    ids.forEach((id) => assert.ok(known.indexOf(id) >= 0, id));
    // The panel shows the same order: GUIDANCE Components start from preferredComponentIds.
    const guide = suite
      .ctx
      .guidance
      .compute(st, strat, null);
    assert.ok(guide
      .components
      .length > 0 && guide
      .components
      .length <= 5);
    assert.equal(guide.components[0], ids[0]);
  });

  it("holdRecipeLine falls back to raw item id", () => {
    assert.match(suite.craft.holdRecipeLine("bow", "rod", "missing-item"), /→ missing-item$/);
  });

  it("placeCompResult parks a bench component onto an open slot", () => {
    const s = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1 },
      gear: Object.assign(suite.state.emptyGear(), { kayle: [null, null, null] })
    });
    assert.equal(suite.craft.placeCompResult(s, null, "kayle"), null);
    assert.equal(suite.craft.placeCompResult(s, "bow", null), null);
    assert.equal(suite.craft.placeCompResult(s, "bow", "nobody"), null);
    assert.equal(suite.craft.placeCompResult(s, "rod", "kayle"), null);
    const ok = suite
      .craft
      .placeCompResult(s, "bow", "kayle");
    assert.ok(ok);
    assert.equal(ok
      .comps
      .bow, 0);
    assert.deepEqual(JSON.parse(JSON.stringify(ok.gear.kayle[0])), { kind: "comp", id: "bow" });

    const full = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [
          { kind: "item", id: "rb" },
          { kind: "item", id: "gs" },
          { kind: "item", id: "nashor" }
        ]
      })
    });
    assert.equal(suite.craft.placeCompResult(full, "bow", "kayle"), null);
  });

  it("craftResult crafts from bench comps onto an empty slot", () => {
    const s = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1, rod: 1 },
      gear: Object.assign(suite.state.emptyGear(), { kayle: [null, null, null] })
    });
    assert.equal(suite.craft.craftResult(s, null, "kayle", null), null);
    assert.equal(suite.craft.craftResult(s, suite
      .ctx
      .ITEM
      .rb, null, null), null);
    const made = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .rb, "kayle", null);
    assert.ok(made);
    assert.equal(made
      .comps
      .bow, 0);
    assert.equal(made
      .comps
      .rod, 0);
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.kayle[0])), { kind: "item", id: "rb" });
  });

  it("craftResult on a full unit: bench comps would overflow, so it retries using the unit's worn partner (slot rule)", () => {
    const s = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1, rod: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "comp", id: "bow" }, { kind: "item", id: "gs" }, { kind: "item", id: "warmog" }]
      })
    });
    const made = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .rb, "kayle", null);
    assert.ok(made, "worn Bow + bench Rod merge in place, so a full unit can take the product");
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.kayle[0])), { kind: "item", id: "rb" });
    assert.equal(made
      .comps
      .bow, 1, "the bench Bow is not consumed");
    assert.equal(made
      .comps
      .rod, 0);
  });

  it("craftResult refuses a full unit that wears none of the recipe's components", () => {
    const s = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1, rod: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "item", id: "gs" }, { kind: "item", id: "warmog" }, { kind: "item", id: "dcap" }]
      })
    });
    assert.equal(suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .rb, "kayle", null), null);
  });

  it("craftResult pulls worn comps from the named target before other units", () => {
    const s = suite.st({
      stars: { kayle: 2, leona: 2 },
      comps: { rod: 1, bow: 0 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "comp", id: "bow" }, null, null],
        leona: [{ kind: "comp", id: "rod" }, null, null]
      })
    });
    const made = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .rb, "kayle", null);
    assert.ok(made);
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.kayle[0])), { kind: "item", id: "rb" });
    assert.equal(made
      .comps
      .rod, 0);
    // Bench covered the rod — other unit's worn rod stays.
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.leona[0])), { kind: "comp", id: "rod" });
  });

  it("craftResult prefers bench comps and does not strip another unit", () => {
    const s = suite.st({
      stars: { kayle: 2, leona: 2 },
      comps: { bow: 1, rod: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [null, null, null],
        leona: [{ kind: "comp", id: "bow" }, null, null]
      })
    });
    const made = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .rb, "kayle", null);
    assert.ok(made);
    assert.equal(made
      .comps
      .bow, 0);
    assert.equal(made
      .comps
      .rod, 0);
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.kayle[0])), { kind: "item", id: "rb" });
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.leona[0])), { kind: "comp", id: "bow" });
  });

  it("craftResult pulls a missing half from another unit (COMBINE click)", () => {
    const s = suite.st({
      stars: { kayle: 2, leona: 2 },
      comps: { bow: 1, rod: 0 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [null, null, null],
        leona: [{ kind: "comp", id: "rod" }, null, null]
      })
    });
    const made = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .rb, "kayle", null);
    assert.ok(made);
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.kayle[0])), { kind: "item", id: "rb" });
    assert.equal(made.gear.leona[0], null);
    assert.equal(made
      .comps
      .bow, 0);
  });

  it("craftResult COMBINE Bramble from comps parked on another unit", () => {
    // Mirrors ACTIONS "COMBINE … Bramble Vest, place it on Leona" when both vests sit on Kayle.
    const s = suite.st({
      level: "8",
      stars: { leona: 2, kayle: 2, sejuani: 2 },
      comps: {},
      gear: Object.assign(suite.state.emptyGear(), {
        leona: [null, null, null],
        kayle: [
          { kind: "comp", id: "vest" },
          { kind: "comp", id: "vest" },
          null
        ],
        sejuani: [
          { kind: "item", id: "gargoyle" },
          { kind: "item", id: "warmog" },
          { kind: "item", id: "visage" }
        ]
      })
    });
    const made = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .bramble, "leona", null);
    assert.ok(made, "click must craft even when components are worn elsewhere");
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.leona[0])), { kind: "item", id: "bramble" });
    assert.equal(made.gear.kayle[0], null);
    assert.equal(made.gear.kayle[1], null);
  });

  it("craftResult rejects non-BiS duplicate item, TG holder, or missing comps", () => {
    const dup = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1, rod: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "item", id: "rb" }, null, null]
      })
    });
    assert.equal(suite.craft.craftResult(dup, suite
      .ctx
      .ITEM
      .rb, "kayle", null), null);

    const tg = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1, rod: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "item", id: "tg" }, null, null]
      })
    });
    assert.equal(suite.craft.craftResult(tg, suite
      .ctx
      .ITEM
      .rb, "kayle", null), null);

    const poor = suite.st({
      stars: { kayle: 2 },
      comps: { bow: 1 },
      gear: Object.assign(suite.state.emptyGear(), { kayle: [null, null, null] })
    });
    assert.equal(suite.craft.craftResult(poor, suite
      .ctx
      .ITEM
      .rb, "kayle", null), null);
  });

  it("craftResult COMBINE allows a second BiS Gargoyle on Kobuko (ACTIONS click)", () => {
    // suite.st() defaults active set to set18; activate set19 after so sanitizeGear keeps Kobuko.
    const s = suite.st({
      set: "set19",
      strategy: "hyperpop-reroll",
      stars: { kobuko: 2 },
      comps: { vest: 1, cloak: 1 }
    });
    suite
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    s.gear = Object.assign(suite.state.emptyGear(), {
      kobuko: [
        { kind: "item", id: "gargoyle" },
        { kind: "item", id: "sunfire" },
        null
      ]
    });
    const next = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .gargoyle, "kobuko", null);
    assert.ok(next, "COMBINE click must craft a second Stoneplate when BiS still wants one");
    assert.equal(next!
      .comps
      .vest || 0, 0);
    assert.equal(next!
      .comps
      .cloak || 0, 0);
    assert.deepEqual(
      JSON.parse(JSON.stringify(next!
        .gear
        .kobuko)),
      [
        { kind: "item", id: "gargoyle" },
        { kind: "item", id: "sunfire" },
        { kind: "item", id: "gargoyle" }
      ]
    );
  });

  it("craftResult can displace an off item onto another unit or loot", () => {
    const s = suite.st({
      level: "7",
      stars: { kayle: 2, aphelios: 2 },
      comps: { bow: 1, rod: 1 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [
          { kind: "item", id: "gs" },
          { kind: "item", id: "nashor" },
          { kind: "item", id: "void" }
        ],
        aphelios: [null, null, null]
      }),
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 2 }
      ]
    });
    const made = suite
      .craft
      .craftResult(s, suite
      .ctx
      .ITEM
      .rb, "kayle", "void");
    assert.ok(made);
    assert.ok(made.gear.kayle.some((e) => e && e.kind === "item" && e.id === "rb"));
    const displaced = made
      .gear
      .aphelios
      .some((e) => e && e.kind === "item" && e.id === "void");
    assert.ok(displaced || (made.lootAdd && made
      .lootAdd
      .id === "void"));
  });

  it("craftResult builds Thief's Gloves only on a fully empty unit", () => {
    const empty = suite.st({
      stars: { kayle: 2 },
      comps: { gloves: 2 },
      gear: Object.assign(suite.state.emptyGear(), { kayle: [null, null, null] })
    });
    const tg = suite
      .craft
      .craftResult(empty, suite
      .ctx
      .ITEM
      .tg, "kayle", null);
    assert.ok(tg);
    assert.deepEqual(JSON.parse(JSON.stringify(tg
      .gear
      .kayle)), [{ kind: "item", id: "tg" }, null, null]);

    const busy = suite.st({
      stars: { kayle: 2 },
      comps: { gloves: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "comp", id: "bow" }, null, null]
      })
    });
    assert.equal(suite.craft.craftResult(busy, suite
      .ctx
      .ITEM
      .tg, "kayle", null), null);
  });

  it("pickWornCraftPair prefers higher-ranked recipes and respects excludeSlot", () => {
    const s = suite.st({
      stars: { kayle: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [
          { kind: "comp", id: "bow" },
          { kind: "comp", id: "sword" },
          null
        ]
      })
    });
    assert.equal(suite.craft.pickWornCraftPair(s, null, "rod", null), null);
    assert.equal(suite.craft.pickWornCraftPair(s, "kayle", null, null), null);
    const best = suite
      .craft
      .pickWornCraftPair(s, "kayle", "rod", null);
    assert.ok(best);
    assert.equal(best
      .item
      .id, "rb");
    assert.equal(best.slotIndex, 0);
    const skipped = suite
      .craft
      .pickWornCraftPair(s, "kayle", "rod", 0);
    assert.ok(skipped);
    assert.equal(skipped
      .item
      .id, "gb");
    assert.equal(skipped.slotIndex, 1);
  });

  it("craftWornIncomingResult writes the crafted item into the worn slot", () => {
    const s = suite.st({
      stars: { kayle: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [{ kind: "comp", id: "bow" }, null, null]
      })
    });
    const made = suite
      .craft
      .craftWornIncomingResult(s, "kayle", "rod", null);
    assert.ok(made);
    assert.equal(made
      .item
      .id, "rb");
    assert.equal(made.slotIndex, 0);
    assert.deepEqual(JSON.parse(JSON.stringify(made.gear.kayle[0])), { kind: "item", id: "rb" });

    const tgBusy = suite.st({
      stars: { kayle: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [
          { kind: "comp", id: "gloves" },
          { kind: "comp", id: "bow" },
          null
        ]
      })
    });
    assert.equal(suite.craft.craftWornIncomingResult(tgBusy, "kayle", "gloves", null), null);
  });

  it("craftWornIncomingResult puts Thief's Gloves in slot 0 from glove in slot 1 or 2", () => {
    const slot1 = suite.st({
      stars: { kayle: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [null, { kind: "comp", id: "gloves" }, null]
      })
    });
    const made1 = suite
      .craft
      .craftWornIncomingResult(slot1, "kayle", "gloves", null);
    assert.ok(made1);
    assert.equal(made1
      .item
      .id, "tg");
    assert.equal(made1.slotIndex, 0);
    assert.deepEqual(JSON.parse(JSON.stringify(made1
      .gear
      .kayle)), [{ kind: "item", id: "tg" }, null, null]);

    const slot2 = suite.st({
      stars: { kayle: 2 },
      gear: Object.assign(suite.state.emptyGear(), {
        kayle: [null, null, { kind: "comp", id: "gloves" }]
      })
    });
    const made2 = suite
      .craft
      .craftWornIncomingResult(slot2, "kayle", "gloves", null);
    assert.ok(made2);
    assert.equal(made2.slotIndex, 0);
    assert.deepEqual(JSON.parse(JSON.stringify(made2
      .gear
      .kayle)), [{ kind: "item", id: "tg" }, null, null]);
  });

  it("lex tokenizes units, items, comps and text with word boundaries", () => {
    suite
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const tokens = suite
      .craft
      .lex("HOLD Spatula + Tear of the Goddess → Lunar Emblem for Kayle");
    const kinds = tokens.map((t) => t.kind);
    assert.ok(kinds.includes("comp"));
    assert.ok(kinds.includes("item"));
    assert.ok(kinds.includes("unit"));
    assert.ok(kinds.includes("text"));
    const kayle = tokens.find((t) => t.kind === "unit" && t.id === "kayle");
    assert.ok(kayle);
    // Mid-word should not match.
    const glued = suite
      .craft
      .lex("Kaylex");
    assert.equal(glued.some((t) => t.kind === "unit"), false);
  });

  it("global craft facades mirror coach.craft", () => {
    assert.equal(typeof suite
      .ctx
      .lex, "function");
    assert.equal(typeof suite
      .ctx
      .craftResult, "function");
    assert.equal(typeof suite
      .ctx
      .placeCompResult, "function");
    assert.equal(typeof suite
      .ctx
      .pickWornCraftPair, "function");
    assert.equal(typeof suite
      .ctx
      .craftWornIncomingResult, "function");
    assert.equal(typeof suite
      .ctx
      .take, "function");
    assert.equal(typeof suite
      .ctx
      .craftLine, "function");
    assert.equal(typeof suite
      .ctx
      .isWordChar, "function");
    assert.equal(suite.ctx.isWordChar("A"), true);
    assert.equal(suite.ctx.isWordChar(" "), false);
    const pool = { sword: 2 };
    suite
      .ctx
      .take(pool, "sword", "sword");
    assert.equal(pool.sword, 0);
  });
});
