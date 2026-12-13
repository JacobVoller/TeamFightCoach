import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";
import { GuidanceFixtures } from "../guidance-fixtures";
import { allGoldenFixtures } from "../golden/fixtures";

/** GUIDANCE / PLAY / Unlock: encoder + decoder, the Components / Items ranking, the finalizer. */
describe("strategy guidance", () => {
  let ctx: CoachVm;
  let fx: GuidanceFixtures;

  const FIRST_EIGHT = ["flail", "visage", "gargoyle", "shojin", "morello", "void", "ie", "lw"];

  function heads(out: SuggestedAction[]): string[] {
    return Array.from(out, (a) => a.text.split("\n")[0]);
  }

  function items(s: CoachState): string[] {
    return fx
      .guide(fx.run(s))
      .items;
  }

  function comps(s: CoachState): string[] {
    return fx
      .guide(fx.run(s))
      .components;
  }

  before(() => {
    ctx = loadCoach();
    fx = new GuidanceFixtures(ctx);
  });

  describe("encoder / decoder", () => {
    it("GUIDANCE round trips (with components, and with 'builds are covered')", () => {
      const g = ctx.guidance;
      const full: GuidanceResult = { components: ["belt", "tear", "sword"], items: ["ie", "lw", "db"], componentsCovered: false };
      const text = g.encodeGuidance(full);
      assert.equal(text, "GUIDANCE\n- Components: belt \u2192 tear \u2192 sword\n- Items: ie \u2192 lw \u2192 db");
      const back = g.decodeGuidance(text);
      assert.deepEqual(JSON.parse(JSON.stringify(back)), full);
      const covered: GuidanceResult = { components: [], items: ["ie"], componentsCovered: true };
      const back2 = g.decodeGuidance(g.encodeGuidance(covered));
      assert.deepEqual(JSON.parse(JSON.stringify(back2)), covered);
      assert.equal(g.decodeGuidance("GUIDANCE"), null);
      assert.equal(g.decodeGuidance("Preferred components: belt"), null);
      assert.equal(g.decodeGuidance(null), null);
    });

    it("PLAY round trips, including entries merged from several producers", () => {
      const g = ctx.guidance;
      const entries: PlayEntry[] = [
        { unit: "swain", reason: "Frontman 2 is Kobuko + Swain" },
        { unit: "garen", reason: "Choreographer 2 is Lulu + Garen (Synthwave)" }
      ];
      const text = g.encodePlay(entries);
      assert.equal(text, "PLAY\n- swain: Frontman 2 is Kobuko + Swain\n- garen: Choreographer 2 is Lulu + Garen (Synthwave)");
      assert.deepEqual(JSON.parse(JSON.stringify(g.decodePlay(text))), entries);
      const merged = g.mergePlay([
        { unit: "aphelios", reason: "activates Eclipse" },
        { unit: "alune", reason: "activates Eclipse" },
        { unit: "aphelios", reason: "level 8" },
        { unit: "diana", reason: "level 7" }
      ]);
      assert.deepEqual(JSON.parse(JSON.stringify(merged)), [
        { unit: "aphelios", reason: "activates Eclipse" },
        { unit: "alune", reason: "activates Eclipse" },
        { unit: "diana", reason: "level 7" }
      ]);
      assert.deepEqual(JSON.parse(JSON.stringify(g.decodePlay(g.encodePlay(merged)))), JSON.parse(JSON.stringify(merged)));
      assert.equal(g.decodePlay("PLAY Swain and Garen"), null);
      assert.equal(g.decodePlay("PLAY\n"), null);
    });

    it("Unlock round trips (unit id → display name → unit id)", () => {
      const g = ctx.guidance;
      fx.state("set19", "hyperpop-reroll");
      const hint: UnlockHint = { unit: "teemo", how: "with 900 Hype for Hyperpop 5" };
      const text = g.encodeUnlock(hint);
      assert.equal(text, "Unlock Teemo with 900 Hype for Hyperpop 5");
      assert.deepEqual(JSON.parse(JSON.stringify(g.decodeUnlock(text))), hint);
      assert.equal(g.decodeUnlock("ORDER: Unlock Teemo — 900 Hype"), null);
      assert.equal(g.decodeUnlock("Unlock Nobody at all"), null);
    });

    it("kindOf classifies exactly the three shared kinds", () => {
      const g = ctx.guidance;
      assert.equal(g.kindOf("GUIDANCE\n- Components: belt\n- Items: ie"), "guidance");
      assert.equal(g.kindOf("PLAY\n- swain: x"), "play");
      assert.equal(g.kindOf("Unlock Teemo with 900 Hype"), "unlock");
      ["PLAY Swain and Garen", "HOLD Thief's Gloves on bench", "STRATEGY: x", "ORDER: Unlock Teemo — 900 Hype", "Preferred components: belt", ""].forEach((t) => {
        assert.equal(g.kindOf(t), null, t);
      });
    });
  });

  describe("Hyperpop screenshot state", () => {
    it("panel lines: GUIDANCE first, HOLD, PLAY, Unlock Teemo right after PLAY, then the STRATEGY lines", () => {
      const run = fx.run(fx.hyperpop());
      const texts = run
        .actions
        .map((a) => a.text);
      assert.equal(ctx.guidance.kindOf(texts[0]), "guidance");
      const play = texts.findIndex((t) => ctx
        .guidance
        .kindOf(t) === "play");
      const unlock = texts.findIndex((t) => ctx
        .guidance
        .kindOf(t) === "unlock");
      const hold = texts.findIndex((t) => /^HOLD Thief's Gloves on bench/.test(t));
      const strategy = texts.findIndex((t) => /^STRATEGY: Lock Hyperpop by 4-1/.test(t));
      assert.ok(hold > 0 && play > hold && unlock === play + 1 && strategy > unlock, texts.join(" | "));
      assert.equal(texts[unlock], "Unlock Teemo with 900 Hype for Hyperpop 5");
      assert.equal(texts
        .filter((t) => ctx
        .guidance
        .kindOf(t) === "guidance")
        .length, 1);
      assert.deepEqual(
        Array.from(ctx
          .guidance
          .decodePlay(texts[play]) || []).map((e) => `${e.unit}: ${e.reason}`),
        ["swain: Frontman 2 is Kobuko + Swain", "garen: Choreographer 2 is Lulu + Garen (Synthwave)"]
      );
      texts.forEach((t) => {
        assert.doesNotMatch(t, /\(not Garen\)|^Preferred components|^Need\b|^PLAY [A-Z]/, t);
      });
    });

    it("Components: first icon is belt (completes Visage with the held Tear, feeds Flail), max 5, no duplicates", () => {
      const c = comps(fx.hyperpop());
      assert.equal(c[0], "belt");
      assert.ok(c.length <= 5);
      assert.equal(new Set(c).size, c.length);
    });

    it("Items: first eight are flail, visage, gargoyle, shojin, morello, void, ie, lw; exactly 10; 9-10 come from tier 1-3", () => {
      const list = items(fx.hyperpop());
      assert.deepEqual(list.slice(0, 8), FIRST_EIGHT);
      assert.equal(list.length, 10);
      assert.equal(new Set(list).size, 10);
      assert.ok(FIRST_EIGHT.indexOf(list[8]) < 0 && FIRST_EIGHT.indexOf(list[9]) < 0);
    });

    it("Teemo owned (bench or board): his BiS enters after Kobuko and the Unlock line disappears", () => {
      const bench = fx.hyperpop();
      bench
        .stars
        .teemo = 1;
      const wanted = ["flail", "visage", "gargoyle", "nashor", "jg", "shojin", "morello", "void", "ie", "lw"];
      assert.deepEqual(items(bench), wanted);
      assert.ok(!fx
        .kinds(fx.run(bench))
        .includes("unlock"));
      const board = fx.hyperpop();
      board
        .stars
        .teemo = 1;
      board.placed = board
        .placed
        .concat([{ id: "teemo", pos: [3, 1], stars: 1 }]);
      assert.deepEqual(items(board), wanted);
      assert.ok(!fx
        .kinds(fx.run(board))
        .includes("unlock"));
    });
  });

  describe("GUIDANCE recomputes from the live state (no caching)", () => {
    it("a bench belt makes Visage craftable now: it moves to the end of tier 0, and belt leaves the Components lead", () => {
      const base = fx.hyperpop();
      assert.deepEqual(items(base).slice(0, 8), FIRST_EIGHT);
      const s = fx.hyperpop({ comps: { tear: 1, belt: 1 } });
      assert.deepEqual(items(s).slice(0, 8), ["flail", "gargoyle", "shojin", "morello", "void", "ie", "lw", "visage"]);
      assert.notEqual(comps(s)[0], "belt");
      // The very next call on the first state is unchanged: nothing was cached.
      assert.deepEqual(items(base).slice(0, 8), FIRST_EIGHT);
    });

    it("a bench sword makes Shojin craftable: it moves behind lw in tier 0", () => {
      const s = fx.hyperpop({ comps: { tear: 1, sword: 1 } });
      assert.deepEqual(items(s).slice(0, 8), ["flail", "visage", "gargoyle", "morello", "void", "ie", "lw", "shojin"]);
    });

    it("Ziggs completing his third item drops Flail (full holder contributes nothing)", () => {
      const gear = ctx
        .coach
        .state
        .emptyGear();
      gear.ziggs = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, { kind: "item", id: "flail" }];
      gear.tristana = [{ kind: "comp", id: "cloak" }, null, null];
      gear.seraphine = [{ kind: "comp", id: "rod" }, null, null];
      const list = items(fx.hyperpop({ gear: gear }));
      assert.equal(list[0], "visage");
      assert.ok(list.indexOf("flail") < 0 || list.indexOf("flail") > 7, "flail is no longer a tier-0 need");
    });

    it("Kobuko with 3 items contributes none of his own needs", () => {
      const gear = ctx
        .coach
        .state
        .emptyGear();
      gear.ziggs = [{ kind: "item", id: "rb" }, { kind: "item", id: "jg" }, null];
      gear.kobuko = [{ kind: "item", id: "warmog" }, { kind: "item", id: "claw" }, { kind: "item", id: "crown" }];
      gear.tristana = [{ kind: "comp", id: "cloak" }, null, null];
      gear.seraphine = [{ kind: "comp", id: "rod" }, null, null];
      const list = items(fx.hyperpop({ gear: gear }));
      assert.deepEqual(list.slice(0, 6), ["flail", "shojin", "morello", "void", "ie", "lw"]);
      assert.ok(list.indexOf("visage") < 0 || list.indexOf("visage") > 5, "visage is not a tier-0 need any more");
    });

    it("a late full board with every holder full: still exactly 10 items, Components covered or at most 5", () => {
      const gear = ctx
        .coach
        .state
        .emptyGear();
      ["ziggs", "kobuko", "lulu", "seraphine", "tristana", "teemo"].forEach((uid) => {
        gear[uid] = [{ kind: "item", id: "ie" }, { kind: "item", id: "lw" }, { kind: "item", id: "db" }];
      });
      const s = fx.hyperpop({
        gear: gear,
        stars: { ziggs: 3, kobuko: 3, lulu: 3, seraphine: 2, tristana: 2, teemo: 2 },
        comps: {}
      });
      const g = fx.guide(fx.run(s));
      assert.equal(g
        .items
        .length, 10);
      assert.ok(g.componentsCovered || g
        .components
        .length <= 5);
    });
  });

  describe("Jhin", () => {
    it("early board: Katarina's Infinity Edge covers Jhin's IE; Items start lw, db, gargoyle; one PLAY entry; no Unlock bullet", () => {
      const run = fx.run(fx.jhinEarly());
      const g = fx.guide(run);
      assert.deepEqual(g.components, ["gloves", "bow", "sword", "vest", "cloak"]);
      assert.deepEqual(g.items.slice(0, 3), ["lw", "db", "gargoyle"]);
      const kinds = fx.kinds(run);
      assert.ok(!kinds.includes("unlock"));
      const play = run
        .actions
        .map((a) => ctx
          .guidance
          .decodePlay(a.text))
        .find(Boolean);
      assert.deepEqual(
        Array.from(play).map((e) => `${e.unit}: ${e.reason}`),
        ["jhin: Fast 8: roll at level 8 for 2\u2605 Jhin and Thresh, level 9 once both are 2\u2605"]
      );
    });
  });

  describe("invariants", () => {
    function check(g: GuidanceResult, label: string): void {
      const pool = ctx
        .guidance
        .itemPool();
      assert.equal(g
        .items
        .length, 10, `${label}: exactly 10 items`);
      assert.equal(new Set(g.items).size, 10, `${label}: no duplicates`);
      g
        .items
        .forEach((id) => {
        assert.ok(pool.indexOf(id) >= 0, `${label}: ${id} is a candidate item`);
      });
      assert.ok(g
        .components
        .length <= 5, `${label}: at most 5 components`);
      assert.equal(new Set(g.components).size, g
        .components
        .length, `${label}: distinct components`);
      assert.equal(g.componentsCovered, g
        .components
        .length === 0);
    }

    it("the candidate pool is completed CARRY / TANK items only (no emblem, artifact, Tactician item or Thief's Gloves)", () => {
      const pool = ctx
        .guidance
        .itemPool();
      assert.ok(pool.length >= 10);
      assert.ok(pool.indexOf("tg") < 0);
      pool.forEach((id) => {
        const it = ctx.ITEM[id];
        assert.ok(it.role === "CARRY" || it.role === "TANK", id);
        assert.ok(!it.emblem, id);
      });
    });

    it("every strategy of every registered set: default state, every golden fixture, and a full-board late game", () => {
      ["set18", "set19"].forEach((setId) => {
        fx
          .strategyIds(setId)
          .forEach((stratId) => {
          check(fx.guide(fx.run(fx.state(setId, stratId))), `${setId}/${stratId} default`);
          const full = fx.state(setId, stratId, { level: "9", stage: "6-2", gold: "60", hp: "40" });
          Object
            .keys(ctx.UNIT)
            .forEach((id) => {
            full.stars[id] = 2;
          });
          check(fx.guide(fx.run(full)), `${setId}/${stratId} everything owned`);
          allGoldenFixtures(ctx).forEach((gf) => {
            if (gf.setId !== setId)
              return;

            const s = Object.assign({}, gf.state, { set: setId, strategy: stratId });
            check(fx.guide(fx.run(s)), `${gf.id} × ${stratId}`);
          });
        });
      });
    });

    it("a strategy with no guidance hooks still gets 10 items", () => {
      const stub: StrategyDef = {
        id: "bare",
        name: "Bare",
        rankOrder: [],
        decide: () => ({ action: "HOLD", reasons: [], eclipse: null, traits: [] }),
        suggestBuilds: () => ({ builds: [], places: [], pickLine: null }),
        placementNotes: () => ({ notes: [], bad: {} }),
        itemNotes: () => [],
        suggestedActions: () => [],
        suggestPositions: (placed) => (placed || []).slice(),
        eclipsePlan: () => null,
        hasLunarEmblem: () => false,
        relocateDest: () => null
      };
      ctx
        .coach
        .sets
        .registerStrategy("set50", stub);
      const s = fx.state("set50", "bare");
      const g = fx.guide(fx.run(s));
      check(g, "stub");
      assert.deepEqual(Array.from(fx.kinds(fx.run(s))), ["guidance"]);
    });

    it("an unknown strategy (none) still yields 10 items", () => {
      const g = ctx
        .guidance
        .compute(fx.state("set19", "hyperpop-reroll"), null, null);
      check(g, "no strategy");
    });
  });

  describe("finalizer", () => {
    const row = (text: string): SuggestedAction => ({ text: text, craft: null, place: null, move: null, why: null });

    it("drops stray Preferred / Need lines and keeps every other line (and its order)", () => {
      const s = fx.state("set19", "jhin");
      const strat = ctx
        .coach
        .sets
        .activeStrategy();
      const out = ctx
        .guidance
        .finalize(s, strat, null, [
        row("Preferred components: sword \u2192 gloves"),
        row("PLACE Tear of the Goddess on Jhin"),
        row("Need Complete: Giant's Belt; Pick: Tear of the Goddess"),
        row("Any component \u2014 builds are covered"),
        row("STRATEGY: keep going")
      ]);
      assert.deepEqual(heads(out),
        ["GUIDANCE", "PLACE Tear of the Goddess on Jhin", "STRATEGY: keep going"]
      );
    });

    it("turns focus.play / focus.unlocks into one PLAY row and one row per open Unlock hint, hidden once the unit is owned", () => {
      const s = fx.state("set19", "hyperpop-reroll");
      const strat = ctx
        .coach
        .sets
        .activeStrategy();
      const focus: DecideResult = {
        action: "HOLD",
        reasons: [],
        eclipse: true,
        traits: [],
        play: [{ unit: "swain", reason: "a" }, { unit: "garen", reason: "b" }, { unit: "swain", reason: "c" }],
        unlocks: [{ unit: "teemo", how: "with 900 Hype" }, { unit: "lulu", how: "with 10 casts" }]
      };
      const actions = [row("HOLD x on bench"), row("STRATEGY: s")];
      const open = ctx
        .guidance
        .finalize(s, strat, focus, actions);
      assert.deepEqual(heads(open),
        ["GUIDANCE", "HOLD x on bench", "PLAY", "Unlock Teemo with 900 Hype", "Unlock Lulu with 10 casts", "STRATEGY: s"]
      );
      assert.equal(open[2].text, "PLAY\n- swain: a\n- garen: b");
      s
        .stars
        .lulu = 1;
      const fewer = ctx
        .guidance
        .finalize(s, strat, focus, actions);
      assert.deepEqual(heads(fewer),
        ["GUIDANCE", "HOLD x on bench", "PLAY", "Unlock Teemo with 900 Hype", "STRATEGY: s"]
      );
    });

    it("without PLAY the Unlock rows sit right after HOLD (else right after GUIDANCE)", () => {
      const s = fx.state("set19", "hyperpop-reroll");
      const strat = ctx
        .coach
        .sets
        .activeStrategy();
      const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [], unlocks: [{ unit: "teemo", how: "with 900 Hype" }] };
      const withHold = ctx
        .guidance
        .finalize(s, strat, focus, [row("ROLL x"), row("HOLD y"), row("SAVE z")]);
      assert.deepEqual(heads(withHold),
        ["GUIDANCE", "ROLL x", "HOLD y", "Unlock Teemo with 900 Hype", "SAVE z"]
      );
      const noHold = ctx
        .guidance
        .finalize(s, strat, focus, [row("ROLL x")]);
      assert.deepEqual(heads(noHold),
        ["GUIDANCE", "Unlock Teemo with 900 Hype", "ROLL x"]
      );
    });

    it("hide-when-owned holds for every Unlock hint of every strategy (board or bench)", () => {
      const seen: Record<string, boolean> = {};
      ["set18", "set19"].forEach((setId) => {
        fx
          .strategyIds(setId)
          .forEach((stratId) => {
          const fixtures = allGoldenFixtures(ctx).filter((gf) => gf.setId === setId);
          fixtures
            .concat([{ id: "default", setId: setId, strategyId: stratId, state: fx.state(setId, stratId, { level: "8", stage: "5-1" }) }])
            .forEach((gf) => {
              const s = Object.assign({}, gf.state, { set: setId, strategy: stratId });
              const run = fx.run(s);
              (run
                .focus
                .unlocks || []).forEach((h) => {
                seen[`${stratId}:${h.unit}`] = true;
                const text = ctx
                  .guidance
                  .encodeUnlock(h);
                const owned = Object.assign({}, s, { stars: Object.assign({}, s.stars) });
                owned.stars[h.unit] = 1;
                const again = fx.run(owned);
                assert.ok(
                  again
                    .actions
                    .map((a) => a.text)
                    .indexOf(text) < 0,
                  `${stratId}: Unlock ${h.unit} hidden once owned`
                );
              });
            });
        });
      });
      assert.ok(seen["hyperpop-reroll:teemo"] || Object
        .keys(seen)
        .length > 0, "at least one strategy emitted an Unlock hint");
    });
  });

  describe("registry", () => {
    it("hyperpop-reroll is still the first (default) strategy of set19", () => {
      const ids = fx.strategyIds("set19");
      assert.equal(ids[0], "hyperpop-reroll");
    });
  });
});
