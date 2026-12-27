import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadCoach, ROOT, type CoachVm } from "../harness";

class ViewSuite {
  ctx: CoachVm;
  view: CoachVm["coachView"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.view = ctx.coachView;
    ctx
      .coach
      .state
      .defaultState();
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const st = Object.assign(ctx.coach.state.defaultState(), { set: "set18", strategy: "eclipse" });
    ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    st.stars = Object.assign(ctx.coach.state.emptyStars(), { kayle: 2, leona: 0 });
    ctx.coachApp = {
      st: st,
      pick: null,
      moving: false,
      dragOver: null,
      dragging: null,
      recipe: null,
      folded: { traits: true, artifacts: true },
      refTab: null
    };
  }
}

const suite = new ViewSuite(loadCoach());

describe("CoachView HTML helpers", () => {
  it("esc encodes HTML entities", () => {
    assert.equal(suite.view.esc(`a&b<"c">'`), "a&amp;b&lt;&quot;c&quot;&gt;&#39;");
  });

  it("unitPortrait uses monogram for fallback units", () => {
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const stub: UnitDef = {
      id: "stub-fallback",
      name: "Ziggs",
      cost: 1,
      traits: ["Hyperpop"],
      ranked: [],
      sprite: 0,
      fallback: true
    };
    const html = suite
      .view
      .unitPortrait(stub, 32);
    assert.match(html, /unit-mono/);
    assert.match(html, />Z</);
    assert.match(html, /--unit-border:#ff5ec8/);
    assert.doesNotMatch(html, /units\.png/);
    const fluid = suite
      .view
      .unitPortrait(stub, 72, true);
    assert.match(fluid, /aspect-ratio:1/);
    assert.doesNotMatch(fluid, /font-size:/);
  });

  it("unitPortrait uses Set 19 sprite sheet for strategy units (not monogram)", () => {
    const strategies = ["hyperpop-reroll", "ionic", "jhin"] as const;
    const sampleByStrat: Record<(typeof strategies)[number], string[]> = {
      "hyperpop-reroll": ["ziggs", "teemo", "tristana", "kobuko"],
      ionic: ["elise", "jinx", "gwen", "leona19"],
      jhin: ["jhin", "thresh", "samira", "vladimir"]
    };
    for (const strat of strategies) {
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy: strat });
      for (const id of sampleByStrat[strat]) {
        const u = suite.ctx.UNIT[id];
        assert.ok(u, `${strat}:${id}`);
        assert.equal(u.fallback, undefined, `${id} should not be fallback`);
        assert.ok(u.sprite >= 20 && u.sprite <= 50, `${id} sprite ${u.sprite}`);
        const html = suite
          .view
          .unitPortrait(u, 72, true);
        assert.match(html, /units\.png/);
        assert.doesNotMatch(html, /unit-mono/);
      }
    }
    // Full catalog: no Set 19 unit remains a monogram.
    const all = Object
      .values(suite
      .ctx
      .UNIT)
      .filter((u) => u && u.sprite >= 20 && u.sprite <= 50);
    assert.ok(all.length >= 31);
    for (const u of all) {
      assert.equal(u.fallback, undefined, u.id);
    }
    assert.equal(suite
      .ctx
      .UNIT
      .leona19?.id, "leona19");
    assert.equal(suite
      .ctx
      .UNIT
      .teemo?.id, "teemo");
    assert.equal(suite
      .ctx
      .UNIT
      .kobuko?.id, "kobuko");
    // Row 3 of a 10×8 sheet: index 20 → Y = 2/7 ≈ 28.5714%.
    const ziggsHtml = suite
      .view
      .unitPortrait(suite
      .ctx
      .UNIT
      .ziggs, 72, true);
    assert.match(ziggsHtml, /background-position:[^;]*28\.5714%/);
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  it("unitPortrait uses Set 18 sprite sheet for Xayah (not monogram)", () => {
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const xayah = suite
      .ctx
      .UNIT
      .xayah;
    assert.ok(xayah);
    assert.equal(xayah.fallback, undefined);
    const html = suite
      .view
      .unitPortrait(xayah, 72, true);
    assert.match(html, /units\.png/);
    assert.doesNotMatch(html, /unit-mono/);
  });

  it("unitPortrait uses Set 18 sprite sheet for Teemo Reroll units (not monogram)", () => {
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "teemo" });
    const teemo = suite
      .ctx
      .UNIT
      .teemo18;
    assert.ok(teemo);
    assert.equal(teemo.fallback, undefined);
    assert.equal(teemo.sprite, 10);
    const html = suite
      .view
      .unitPortrait(teemo, 72, true);
    assert.match(html, /units\.png/);
    assert.doesNotMatch(html, /unit-mono/);
    // Row 2 of a 10×8 sheet: index 10 → background-position Y = 1/7 ≈ 14.2857%.
    assert.match(html, /background-position:[^;]*14\.2857%/);
    const alistar = suite
      .ctx
      .UNIT
      .alistar;
    assert.ok(alistar && alistar.fallback === undefined && alistar.sprite === 11);
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  it("sprite / unitIcon / compIcon / itemIcon emit background CSS", () => {
    const fixed = suite
      .view
      .sprite("unit", 0, 32, "Kayle");
    assert.match(fixed, /class="sprite"/);
    assert.match(fixed, /background-image/);
    assert.match(fixed, /32px/);
    const fluid = suite
      .view
      .unitIcon(0, 40, "Kayle", true);
    assert.match(fluid, /aspect-ratio:1/);
    assert.match(suite.view.compIcon(0, 22, "Bow"), /sprite/);
    assert.match(suite.view.itemIcon(0, 28, "Rageblade"), /sprite/);
  });

  it("compMark / emblemMark / heldIcon cover mark and sprite paths", () => {
    const withSprite = suite
      .ctx
      .COMPS
      .find((c) => c.sprite != null)!;
    assert.match(suite.view.compMark(withSprite, 24), /sprite|comp-mark/);
    assert.equal(suite.view.compMark(null, 24), "");
    const noSprite = Object.assign({}, withSprite, { sprite: null, mark: "XX", full: "Full Name" });
    assert.match(suite.view.compMark(noSprite, 24), /comp-mark/);
    assert.match(suite.view.compMark(noSprite, 24, true), /aspect-ratio/);

    const emblem = suite
      .ctx
      .ITEM
      .lunar;
    assert.ok(emblem);
    assert.match(suite.view.emblemMark(emblem, 24), /emblem-mark/);
    assert.match(suite.view.emblemMark(emblem, 24, true), /aspect-ratio/);

    assert.match(suite.view.heldIcon({ kind: "item", id: "rb" }, 20), /sprite|emblem/);
    assert.match(suite.view.heldIcon({ kind: "comp", id: "bow" }, 20), /sprite|comp-mark/);
    assert.equal(suite.view.heldIcon({ kind: "item", id: "missing" }, 20), "");
  });

  it("unitOwnClass reflects coachApp stars", () => {
    assert.equal(suite.view.unitOwnClass("kayle"), "own");
    assert.equal(suite.view.unitOwnClass("leona"), "miss");
    assert.equal(suite.view.unitOwnClass("not-a-unit"), "");
  });

  it("richLine / markPlayList tint Play lists and icons", () => {
    const html = suite
      .view
      .richLine("Play Kayle, Leona, and Varus", 22, true);
    assert.match(html, /richline/);
    assert.match(html, /Kayle/);
    assert.match(html, /class="own"|class="miss"/);
    const hold = suite
      .view
      .richLine("HOLD Spatula + Tear of the Goddess → Lunar Emblem", null);
    assert.match(hold, /tok/);
  });

  it("holdRecipeIcons / guidanceIcons / buildListIcons / entityIconOnly", () => {
    const hold = suite
      .view
      .holdRecipeIcons("Spatula + Tear of the Goddess → Lunar Emblem", 22);
    assert.ok(hold);
    assert.match(hold, /\+/);
    assert.equal(suite.view.holdRecipeIcons("only one entity Kayle", 22), null);

    const icons = suite
      .view
      .guidanceIcons("comp", ["rod", "belt", "tear"], 18);
    assert.equal((icons.match(/class="tok"/g) || []).length, 3);
    assert.doesNotMatch(icons, /<strong>/);
    assert.equal(suite.view.guidanceIcons("item", [], 18), "");

    const build = suite
      .view
      .buildListIcons(
      "Guinsoo's Rageblade, Jeweled Gauntlet, and Rabadon's Deathcap for Kayle",
      18
    );
    assert.ok(build);
    assert.match(build, /tok/);
    assert.match(build, /Kayle/);
    // Names stay in title/alt tooltips only — not as visible <strong> labels.
    assert.doesNotMatch(build, /<strong>[^<]*(?:Rageblade|Gauntlet|Deathcap)/);
    assert.equal(suite.view.buildListIcons("for Kayle only", 18), null);

    assert.match(
      suite.view.entityIconOnly({ kind: "comp", id: "bow", label: "Bow" }, 18),
      /tok/
    );
    assert.match(
      suite.view.entityIconOnly({ kind: "item", id: "rb", label: "Rageblade" }, 18),
      /tok/
    );
  });

  it("actionRichLine emphasizes verbs, HOLD/BUILD icon recipes and the GUIDANCE / PLAY / Unlock lines", () => {
    assert.match(suite.view.actionRichLine("ROLL for Kayle", 22, "tempo"), /<strong>ROLL<\/strong>/);
    assert.match(suite.view.actionRichLine("ROLL for Kayle", 22, "tempo"), /rl-why/);
    const hold = suite
      .view
      .actionRichLine(
      "HOLD Spatula + Tear of the Goddess → Lunar Emblem",
      22,
      null
    );
    assert.match(hold, /HOLD/);
    const guide = suite
      .view
      .actionRichLine(suite.ctx.guidance.encodeGuidance({ components: ["rod", "belt"], items: ["ie", "lw"], componentsCovered: false }), 18, null);
    assert.match(guide, /<strong>GUIDANCE<\/strong>/);
    assert.match(guide, /<ul class="action-list guidance-list">/);
    assert.doesNotMatch(guide, /STRATEGY/);
    const play = suite
      .view
      .actionRichLine(suite.ctx.guidance.encodePlay([{ unit: "kayle", reason: "level 7" }]), 18, null);
    assert.match(play, /<ol class="action-list action-list--numbered">/);
    assert.match(play, /Kayle<\/strong>/);
    const unlock = suite
      .view
      .actionRichLine(suite.ctx.guidance.encodeUnlock({ unit: "kayle", how: "with 900 Hype" }), 18, null);
    assert.match(unlock, /<strong>Unlock<\/strong>/);
    assert.match(unlock, /with 900 Hype/);
    const build = suite
      .view
      .actionRichLine(
      "BUILD Guinsoo's Rageblade, Jeweled Gauntlet, and Rabadon's Deathcap for Kayle",
      18,
      null
    );
    assert.match(build, /<strong>BUILD<\/strong>/);
    assert.match(build, /Kayle/);
    assert.doesNotMatch(build, /<strong>[^<]*(?:Rageblade|Gauntlet|Deathcap)/);
    assert.match(suite.view.actionRichLine("PLAY Kayle and Leona", 22, null), /PLAY|Kayle/);
    assert.match(suite.view.actionRichLine("<strong>raw</strong>", 22, null), /richline|raw/);
    assert.equal(suite.view.actionLabel({ text: "ROLL", why: "fast" }), "ROLL (fast)");
    assert.equal(suite.view.actionLabel({ text: "ROLL (fast)", why: "fast" }), "ROLL (fast)");
    assert.equal(suite.view.actionLabel(null), "");
  });

  it("setSelect / strategySelect / hexGeom / render helpers", () => {
    assert.match(suite.view.setSelect(), /set-select/);
    assert.match(suite.view.setSelect(), /selected/);
    assert.match(suite.view.strategySelect(), /strategy-select/);
    assert.match(suite.view.strategySelect(), /Eclipse/);

    const g = suite
      .view
      .hexGeom();
    assert.equal(g.cols, 7);
    assert.equal(g.rows, 4);
    assert.ok(g.ctr(0, 0)[0] > 0);
    assert.match(g.hex(10, 10, 5), /,/);

    const board = suite
      .view
      .renderHexBoard(
      [{ id: "kayle", pos: [3, 6], stars: 2 }],
      { kayle: true }
    );
    assert.match(board, /hex-board/);
    assert.match(board, /kayle|Kayle/i);

    suite
      .ctx
      .coachApp!.recipe = "kayle-rb";
    assert.match(suite.view.renderRanks(), /ranks/);
    assert.match(suite.view.renderCraftGrid(), /craft-grid/);
  });

  it("page renders main chrome with actions and focus tone", () => {
    const html = suite
      .view
      .page(
      [{ id: "kayle", pos: [3, 6], stars: 2 }],
      { action: "ROLL", reasons: ["ROLL for Kayle"], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      [{ text: "ROLL for Kayle", craft: null, place: null, move: null, why: "econ" }]
    );
    assert.match(html, /ROLL|Kayle|Gold|HP/i);
    assert.match(html, /set-select|strategy-select/);
    // STRATEGY callout always present (empty state when no strategy tips).
    assert.match(html, /data-id="strategy"/);
    assert.match(html, />STRATEGY</);
    assert.match(html, /No strategy notes/);
  });

  it("actionSection routes STRATEGY: / BUILD / SAVE tips into STRATEGY callout DOM", () => {
    assert.equal(suite.view.actionSection("STRATEGY: Lock Hyperpop by 4-1"), "strategy");
    assert.equal(suite.view.actionSection("STRATEGY: Do not buy XP before 2-3 — level 4 at 2-3 (keep 10+ gold at 2-1)"), "strategy");
    assert.equal(suite.view.actionSection("Do not buy XP before 2-3 — level 4 at 2-3 (keep 10+ gold at 2-1)"), "strategy");
    assert.equal(suite.view.actionSection("BUILD Rageblade for Kayle"), "strategy");
    assert.equal(suite.view.actionSection("SAVE to 50 gold."), "strategy");
    assert.equal(suite.view.actionSection("ROLL for Ziggs"), "actions");

    const html = suite
      .view
      .page(
      [],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      [
        { text: "ROLL for Ziggs", craft: null, place: null, move: null, why: null },
        { text: "STRATEGY: Lock Hyperpop by 4-1 — craft remaining components", craft: null, place: null, move: null, why: null },
        { text: "BUILD Guinsoo's Rageblade for Kayle", craft: null, place: null, move: null, why: null }
      ]
    );
    assert.match(html, /data-id="actions"/);
    assert.match(html, /data-id="strategy"/);
    // STRATEGY tips must sit under the STRATEGY fold, not only under ACTIONS.
    const stratBlock = html.match(/data-id="strategy"[\s\S]*?<\/div><\/div>/);
    assert.ok(stratBlock, "STRATEGY fold markup present");
    assert.match(stratBlock![0], /STRATEGY: Lock Hyperpop|Lock Hyperpop/);
    assert.match(stratBlock![0], /BUILD|Rageblade|Guinsoo/);
    const actionsBlock = html.match(/data-id="actions"[\s\S]*?<\/div><\/div>/);
    assert.ok(actionsBlock, "ACTIONS fold markup present");
    assert.match(actionsBlock![0], /ROLL for Ziggs|Ziggs/);
    assert.doesNotMatch(actionsBlock![0], /Lock Hyperpop/);
  });

  it("ORDER: tips classify as order and render as a numbered callout above STRATEGY", () => {
    assert.equal(suite.view.actionSection("ORDER: Unlock Kobuko — 1 completed item on 2★ Ziggs"), "order");
    assert.equal(suite.view.actionSection("ORDER: Level 4 at 2-3"), "order");
    // Plain (unprefixed) tips are unchanged.
    assert.equal(suite.view.actionSection("Do not buy XP before 2-3 — level 4 at 2-3 (keep 10+ gold at 2-1)"), "strategy");

    const acts: SuggestedAction[] = [
      { text: "ROLL for Ziggs", craft: null, place: null, move: null, why: null },
      { text: "STRATEGY: Lock Hyperpop by 4-1 — craft remaining components", craft: null, place: null, move: null, why: null },
      { text: "ORDER: Do not buy XP before 2-3 (keep 10+ gold at 2-1)", craft: null, place: null, move: null, why: null },
      { text: "ORDER: Unlock Kobuko — 1 completed item on 2★ Ziggs", craft: null, place: null, move: null, why: null }
    ];
    const html = suite
      .view
      .page(
      [],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      acts
    );
    const iActions = html.indexOf('data-id="actions"');
    const iOrder = html.indexOf('data-id="order"');
    const iStrategy = html.indexOf('data-id="strategy"');
    assert.ok(iActions >= 0 && iOrder > iActions && iStrategy > iOrder, "ACTIONS, then ORDER, then STRATEGY in the DOM");
    assert.match(html, /data-id="order"[^>]*>(?:<span[^>]*><\/span>)?ORDER</);
    const orderBlock = html.match(/data-id="order"[\s\S]*?<\/ol>/);
    assert.ok(orderBlock, "ORDER fold with a numbered list");
    assert.match(orderBlock![0], /<ol class="action-list">/);
    assert.equal((orderBlock![0].match(/<li>/g) || []).length, 2);
    assert.match(orderBlock![0], /Do not buy XP before 2-3[\s\S]*Kobuko/);
    assert.doesNotMatch(orderBlock![0], /ORDER:/);
    const stratBlock = html.match(/data-id="strategy"[\s\S]*?<\/div><\/div>/);
    assert.ok(stratBlock);
    assert.doesNotMatch(stratBlock![0], /Do not buy XP|Kobuko/);
    assert.match(stratBlock![0], /Lock Hyperpop/);

    // Hidden when no ORDER tips (Set 18 / pivots); STRATEGY still always renders.
    const none = suite
      .view
      .page([], { action: "HOLD", reasons: [], eclipse: true, traits: [] }, { notes: [], bad: {} }, [acts[0]]);
    assert.doesNotMatch(none, /data-id="order"/);
    assert.match(none, /data-id="strategy"/);
  });

  it("Units strip follows active strategy rankOrder (not full set roster)", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };

    // defaultState() re-applies latest set; always applyActiveFromState after it.
    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set18",
      strategy: "eclipse"
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const eclipseHtml = suite
      .view
      .page([], focus, spots, []);
    assert.match(eclipseHtml, /data-unit="kayle"/);
    assert.match(eclipseHtml, /data-unit="alune"/);
    assert.doesNotMatch(eclipseHtml, /data-unit="teemo18"/);
    assert.doesNotMatch(eclipseHtml, /data-unit="alistar"/);
    assert.doesNotMatch(eclipseHtml, /data-unit="kobuko18"/);
    assert.doesNotMatch(eclipseHtml, /data-unit="xayah"/);

    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set18",
      strategy: "teemo"
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "teemo" });
    const teemoHtml = suite
      .view
      .page([], focus, spots, []);
    assert.match(teemoHtml, /data-unit="teemo18"/);
    assert.match(teemoHtml, /data-unit="alistar"/);
    assert.match(teemoHtml, /data-unit="kobuko18"/);
    assert.match(teemoHtml, /units\.png/);
    assert.doesNotMatch(teemoHtml, /unit-mono/);
    assert.doesNotMatch(teemoHtml, /data-unit="kayle"/);
    assert.doesNotMatch(teemoHtml, /data-unit="alune"/);

    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      stars: Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 2, leona: 0 })
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  it("Set 19 Jazz Jhin Units grid, board picker and ranks modal include the early Classical bodies", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const boardPrio = ["jhin", "thresh", "mel", "vladimir", "nasus", "ksante", "galio", "lucian", "smeech"];
    const strip = ["katarina", "samira", "nasus", "renata", "lucian", "ksante", "thresh", "galio", "jhin", "mel", "vladimir", "smeech"];
    const gridIds = (html: string): string[] => {
      const grid = html.slice(html.indexOf('class="unit-grid"'));
      return (grid.match(/data-drop="unit" data-unit="[^"]+"/g) || []).map((m) => m
        .replace(/^.*data-unit="/, "")
        .replace(/"$/, ""));
    };
    const pickerIds = (html: string): string[] => {
      return (html.match(/class="ghost"[^>]*data-act="put-hex" data-id="[^"]+"/g) || [])
        .map((m) => m
          .replace(/^.*data-id="/, "")
          .replace(/"$/, ""));
    };
    const use = (strategy: string): void => {
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set: "set19", strategy });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy });
    };

    use("jhin");
    suite
      .ctx
      .coachApp!.pick = null;
    const grid = gridIds(suite.view.page([], focus, spots, []));
    assert.deepEqual(grid, strip);

    // Smeech has no recommended items: his chip keeps invisible spacer rows so the portrait aligns with the others.
    const chipOf = (html: string, id: string): string => {
      const part = html
        .split('<div class="chip" data-drop="unit"')
        .find((p) => p.startsWith(` data-unit="${id}"`)) || "";
      return part.split('<div class="chip"')[0];
    };
    const layout = (chip: string): string[] => {
      return (chip.match(/class="(?:slot-row|rec-row|rec-comps)[^"]*"|class="ghost"/g) || [])
        .map((m) => m.replace(/class="|"/g, "").split(" ")[0]);
    };
    const gridHtml = suite
      .view
      .page([], focus, spots, []);
    const smeechChip = chipOf(gridHtml, "smeech");
    assert.match(smeechChip, /class="rec-row empty"/);
    assert.match(smeechChip, /class="rec-comps empty"/);
    assert.deepEqual(layout(smeechChip), layout(chipOf(gridHtml, "jhin")));

    suite
      .ctx
      .coachApp!.pick = [3, 3];
    const picker = pickerIds(suite.view.page([], focus, spots, []));
    suite
      .ctx
      .coachApp!.pick = null;
    assert.deepEqual(picker, strip);

    const ranks = suite
      .view
      .renderRanks();
    ["Renata", "Katarina", "Samira"].forEach((name) => {
      assert.match(ranks, new RegExp(name));
    });

    const jhin = JSON.parse(JSON.stringify(suite
      .ctx
      .coach
      .sets
      .strategiesForSet("set19")
      .find((s) => s.id === "jhin")));
    assert.deepEqual(jhin.rankOrder, strip);
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .ctx
        .set19JhinStrategy
        .BOARD_PRIO)),
      boardPrio
    );
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .ctx
        .resolveStrategy("set19", "jhin")
        .questUnitIds)),
      ["thresh", "vladimir", "smeech", "samira", "galio"]
    );

    // ORDER steps show item references as icons only (names stay in the tooltip, never as visible text).
    const orderActs: SuggestedAction[] = [
      {
        text: "ORDER: Leveling:\n- Level 4 at 2-1 — natural XP\n- Level 5 at 2-5 — buy XP (~4 gold)\n- Level 6 at 3-2 — buy XP (~12 gold)\n- Level 7 at 3-7 — buy XP (~24 gold)",
        craft: null,
        place: null,
        move: null,
        why: null
      },
      {
        text: "ORDER: Slam:\n- Infinity Edge + Last Whisper on Samira or Katarina\n- Gargoyle Stoneplate on Nasus",
        craft: null,
        place: null,
        move: null,
        why: null
      }
    ];
    const orderHtml = suite
      .view
      .page([], focus, spots, orderActs);
    const orderBlock = (orderHtml.match(/data-id="order"[\s\S]*?<\/ol>/) || [""])[0];
    // Step #1 is a "Leveling:" header plus a nested <ul> with four indented per-level sub-lines.
    const levelingAt = orderBlock.indexOf("Leveling:");
    assert.ok(levelingAt > 0, "ORDER step #1 renders the Leveling: header");
    const levelingEnd = orderBlock.indexOf("</ul></li>", levelingAt);
    const levelingSubs = (orderBlock
      .slice(levelingAt, levelingEnd)
      .match(/<li>[\s\S]*?<\/li>/g) || [])
      .map((h) => h.replace(/<[^>]+>/g, ""));
    assert.deepEqual(levelingSubs, [
      "Level 4 at 2-1 — natural XP",
      "Level 5 at 2-5 — buy XP (~4 gold)",
      "Level 6 at 3-2 — buy XP (~12 gold)",
      "Level 7 at 3-7 — buy XP (~24 gold)"
    ]);
    // Step #2 is a header ("Slam:") plus a nested <ul> with two indented sub-lines.
    const slamAt = orderBlock.indexOf("Slam:");
    assert.ok(slamAt > 0, "ORDER step #2 renders the Slam: header");
    const stepStart = orderBlock.lastIndexOf("<li>", slamAt);
    const stepEnd = orderBlock.indexOf("</ul></li>", slamAt) + "</ul></li>".length;
    const second = orderBlock.slice(stepStart, stepEnd);
    const stripNames = (h: string): string => h
      .replace(/title="[^"]*"/g, "")
      .replace(/alt="[^"]*"/g, "")
      .replace(/aria-label="[^"]*"/g, "");
    const head = second.slice(0, second.indexOf("<ul"));
    assert.match(head, /Slam:/);
    assert.doesNotMatch(head, /<img|item-icon|sprite/, "header carries no icons");
    const subs = second.match(/<ul class="action-list">([\s\S]*)<\/ul>/);
    assert.ok(subs, "sub-lines render in a nested action-list <ul>");
    const subItems = (subs![1].match(/<li>[\s\S]*?<\/li>/g) || []);
    assert.equal(subItems.length, 2, "exactly two indented sub-lines");
    const [first, last] = subItems;
    // Line 1: <item> + <item> on Samira or Katarina (icons only, " + " and " or " joins).
    assert.equal((first.match(/<img|class="item-icon|sprite/g) || []).length >= 2, true, "item icons render");
    assert.doesNotMatch(stripNames(first), /Infinity Edge|Last Whisper/);
    assert.match(first, /<span class="rl-text"> \+ <\/span>/);
    assert.match(first, /Samira/);
    assert.match(first, /<span class="rl-text"> or <\/span>/);
    assert.match(first, /Katarina/);
    assert.doesNotMatch(first, /Nasus/);
    // Line 2: <item> on Nasus.
    assert.equal((last.match(/<img|class="item-icon|sprite/g) || []).length >= 1, true, "item icon renders");
    assert.doesNotMatch(stripNames(last), /Gargoyle Stoneplate/);
    assert.match(last, /Nasus/);
    assert.doesNotMatch(last, /Samira|Katarina|\+/);

    // Regression: other Set 19 strategies keep their own strip and order.
    use("hyperpop-reroll");
    assert.deepEqual(
      gridIds(suite.view.page([], focus, spots, [])),
      ["ziggs", "seraphine", "kobuko", "lulu", "tristana", "teemo", "swain", "garen"]
    );
    assert.deepEqual(
      JSON.parse(JSON.stringify(suite
        .ctx
        .coach
        .sets
        .strategiesForSet("set19")
        .map((s) => s.id))),
      ["hyperpop-reroll", "ionic", "jhin", "kda", "jaxdd", "renegade-reroll"]
    );
  });

  it("Set 19 Jhin ORDER Slam sub-lines color unit names green/red by live ownership; nothing else recolored", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const use = (strategy: string, stars: Record<string, number>): void => {
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set: "set19", strategy });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy });
      suite
        .ctx
        .coachApp!
        .st
        .stars = Object.assign(suite.ctx.coach.state.emptyStars(), stars);
    };
    const act = (text: string): SuggestedAction => ({ text, craft: null, place: null, move: null, why: null });
    const slam = "ORDER: Slam:\n- Infinity Edge + Last Whisper on Samira or Katarina\n- Gargoyle Stoneplate on Nasus";
    const acts = [
      act(slam),
      act("ORDER: Level to 8 at 4-2, then roll for 2★ Jhin and Thresh."),
      act("ORDER: Other:\n- Samira or Katarina")
    ];
    const orderOf = (html: string): string => (html.match(/data-id="order"[\s\S]*?<\/ol>/) || [""])[0];
    const slamSubs = (html: string): string[] => {
      const o = orderOf(html);
      const at = o.indexOf("Slam:");
      const end = o.indexOf("</ul></li>", at);
      return o
        .slice(at, end)
        .match(/<li>[\s\S]*?<\/li>/g) || [];
    };
    const tag = (cls: "own" | "miss", name: string, state: string): string =>
      `<strong class="${cls}" title="${name} \u2014 ${state}" aria-label="${name} \u2014 ${state}">${name}</strong>`;

    use("jhin", { samira: 1, nasus: 2 });
    const html1 = suite
      .view
      .page([], focus, spots, acts);
    const [l1, l2] = slamSubs(html1);
    assert.ok(l1.includes(tag("own", "Samira", "owned")), "Samira owned is green");
    assert.ok(l1.includes(tag("miss", "Katarina", "not owned")), "Katarina not owned is red");
    assert.ok(l2.includes(tag("own", "Nasus", "owned")), "Nasus owned is green");

    // Ownership flips with state (colors are computed at render time, not baked into the text).
    use("jhin", { katarina: 1 });
    const html2 = suite
      .view
      .page([], focus, spots, acts);
    const [m1, m2] = slamSubs(html2);
    assert.ok(m1.includes(tag("miss", "Samira", "not owned")));
    assert.ok(m1.includes(tag("own", "Katarina", "owned")));
    assert.ok(m2.includes(tag("miss", "Nasus", "not owned")));

    // Wording unchanged: visible text of the Slam sub-lines is identical regardless of ownership.
    const plain = (h: string): string => h.replace(/<[^>]+>/g, "");
    assert.equal(plain(l1), plain(m1));
    assert.equal(plain(l2), plain(m2));

    // Nothing outside the Slam sub-lines is recolored (Jhin's other ORDER lines).
    const o1 = orderOf(html1);
    const slamStart = o1.indexOf("Slam:");
    const slamEnd = o1.indexOf("</ul></li>", slamStart) + "</ul></li>".length;
    const rest = o1.slice(0, slamStart) + o1.slice(slamEnd);
    assert.doesNotMatch(rest, /<strong class="(own|miss)"/);
    assert.doesNotMatch(rest, /— (owned|not owned)/);
    assert.match(rest, /Samira/, "other ORDER sub-list still shows unit names uncolored");

    // Hyperpop's ORDER rendering is unchanged (no ownership markers on the same text).
    use("hyperpop-reroll", { samira: 1, nasus: 2 });
    const hyper = orderOf(suite.view.page([], focus, spots, acts));
    assert.doesNotMatch(hyper, /<strong class="(own|miss)"/);
    assert.doesNotMatch(hyper, /— (owned|not owned)/);
    assert.match(hyper, /<strong>Samira<\/strong>/);
  });

  it("Set 19 Jhin rendered ORDER drops Leveling bullets at or below the level; numbering stays automatic", () => {
    const ctx = suite.ctx;
    const render = (level: string): string => {
      const st = Object.assign(ctx.coach.state.defaultState(), {
        set: "set19", strategy: "jhin", stage: "3-5", level, gold: "80", hp: "100", players: "8", xp: "0"
      });
      st.stars = Object.assign(ctx.coach.state.emptyStars(), { nasus: 1, samira: 1, katarina: 1 });
      ctx.coachApp!.st = st;
      ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy: "jhin" });
      const focus = ctx
        .coach
        .sets
        .decide(st);
      const spots = ctx
        .coach
        .sets
        .placementNotes(st.placed, st);
      const mistakes = ctx
        .coach
        .sets
        .itemNotes(st);
      const built = ctx
        .coach
        .sets
        .suggestBuilds(st, focus.eclipse);
      const acts = ctx
        .coach
        .sets
        .suggestedActions(st, focus, spots, mistakes, built);
      return suite
        .view
        .page([], focus, spots, acts);
    };
    const orderOf = (html: string): string => (html.match(/data-id="order"[\s\S]*?<\/ol>/) || [""])[0];
    const topSteps = (order: string): string[] => {
      // Strip nested <ul> sub-lists, then take the remaining top-level <li> step heads.
      const flat = order.replace(/<ul class="action-list">[\s\S]*?<\/ul>/g, "");
      return (flat.match(/<li>[\s\S]*?<\/li>/g) || []).map((h) => h
        .replace(/<[^>]+>/g, "")
        .trim());
    };
    const bullets = (order: string): string[] => {
      const at = order.indexOf("Leveling:");
      if (at < 0)
        return [];

      const end = order.indexOf("</ul></li>", at);
      return (order
        .slice(at, end)
        .match(/<li>[\s\S]*?<\/li>/g) || [])
        .map((h) => h.replace(/<[^>]+>/g, ""));
    };
    const all = [
      "Level 4 at 2-1 — natural XP",
      "Level 5 at 2-5 — buy XP (~4 gold)",
      "Level 6 at 3-2 — buy XP (~12 gold)",
      "Level 7 at 3-7 — buy XP (~24 gold)"
    ];
    // Rendered in this order, so the same page is re-rendered with a changed level each time.
    ["3", "4", "5", "6", "7", "5"].forEach((lvl) => {
      const order = orderOf(render(lvl));
      const want = all.slice(Math.max(0, Number(lvl) - 3));
      assert.deepEqual(bullets(order), want, `level ${lvl}: bullets`);
      const steps = topSteps(order);

      if (want.length > 0) {
        assert.match(steps[0], /^Leveling:/, `level ${lvl}: Leveling is the first step`);
        assert.match(steps[1] || "", /^Slam:/, `level ${lvl}: Slam follows`);
      } else {
        assert.doesNotMatch(order, /Leveling:/, `level ${lvl}: step omitted`);
        assert.ok(steps.length > 0, `level ${lvl}: ORDER still has other steps`);
      }

      // Numbering comes from the browser (<ol>), never from hard-coded numbers in the markup.
      assert.match(order, /<ol class="action-list">/);
      assert.doesNotMatch(topSteps(order).join("\n"), /^\s*\d+[.)]\s/m);
      assert.doesNotMatch(order, /\bvalue="\d+"|<ol[^>]*\bstart=/);
    });
    const at5 = orderOf(render("5"));
    assert.doesNotMatch(at5, /Level 4 at 2-1/);
    assert.doesNotMatch(at5, /Level 5 at 2-5/);
  });

  it("Set 19 Jhin ORDER unlock lines render as one inline line (no nested list/block wrapper, name + colon adjacent)", () => {
    const ctx = suite.ctx;
    const render = (strategy: string, stage: string, level: string, stars: Record<string, number>): string => {
      const st = Object.assign(ctx.coach.state.defaultState(), {
        set: "set19", strategy, stage, level, gold: "80", hp: "100", players: "8", xp: "0"
      });
      st.stars = Object.assign(ctx.coach.state.emptyStars(), stars);
      ctx.coachApp!.st = st;
      ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy });
      const focus = ctx
        .coach
        .sets
        .decide(st);
      const spots = ctx
        .coach
        .sets
        .placementNotes(st.placed, st);
      const mistakes = ctx
        .coach
        .sets
        .itemNotes(st);
      const built = ctx
        .coach
        .sets
        .suggestBuilds(st, focus.eclipse);
      const acts = ctx
        .coach
        .sets
        .suggestedActions(st, focus, spots, mistakes, built);
      return suite
        .view
        .page([], focus, spots, acts);
    };
    const orderOf = (html: string): string => (html.match(/data-id="order"[\s\S]*?<\/ol>/) || [""])[0];
    const lisOf = (order: string): string[] => order.match(/<li>[\s\S]*?<\/li>/g) || [];
    const text = (h: string): string => h
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const unlocks: Array<[string, string]> = [
      ["Thresh", "Unlock Thresh: keep Classical active until enemies have spent 275 seconds Captivated; itemize him as soon as he arrives."],
      ["Galio", "Unlock Galio: at level 7, have enough Bodyguard, Frontman or Juggernaut traits active."],
      ["Vladimir", "Unlock Vladimir: at level 8, fight once with only 1 champion in your front two rows."],
      ["Smeech", "Unlock Smeech: at level 9, have 9 or more non-unique traits active; field Miss Fortune with Lucian for one combat, then swap in Smeech."]
    ];
    const order = orderOf(render("jhin", "4-5", "9", {}));
    const lis = lisOf(order);

    unlocks.forEach(([name, want]) => {
      const li = lis.find((h) => h.includes(`Unlock </span><span class="tok"><strong>${name}</strong>`));
      assert.ok(li, `${name}: unlock line renders`);
      // No header/sub-list shape and no block-level wrapper: one <li> holding one inline .richline.
      assert.doesNotMatch(li!, /<ul|<ol|<div|<p[ >]|<br|<table/, `${name}: no nested list/block element`);
      assert.equal((li!.match(/<li>/g) || []).length, 1, `${name}: single <li>`);
      assert.match(li!, /^<li><span class="richline">[\s\S]*<\/span><\/li>$/, `${name}: li holds only the richline`);
      // Visible text is exactly the plain one-line text (name directly followed by the colon).
      assert.equal(text(li!), want, `${name}: visible text`);
      assert.match(li!, new RegExp(`<strong>${name}</strong></span><span class="rl-text">: `), `${name}: colon directly after name`);
      // Unit name is a bare inline <strong> inside .tok: no ownership class, no inline style, no block markup.
      assert.match(li!, new RegExp(`<span class="tok"><strong>${name}</strong></span>`));
      assert.doesNotMatch(li!, /style=|class="(own|miss)"/, `${name}: no inline style / ownership coloring outside Slam`);
    });
    assert.ok(lis.some((h) => text(h) === "Unlock Galio: at level 7, have enough Bodyguard, Frontman or Juggernaut traits active."));

    // Slam sub-lines keep ownership coloring and the nested list; the header itself is one line.
    const slamOrder = orderOf(render("jhin", "2-5", "5", { samira: 1 }));
    const slamAt = slamOrder.indexOf("Slam:");
    assert.ok(slamAt > 0, "Slam header renders");
    const slamStep = slamOrder.slice(slamOrder.lastIndexOf("<li>", slamAt), slamOrder.indexOf("</ul></li>", slamAt) + "</ul></li>".length);
    assert.match(slamStep, /^<li><span class="richline"><span class="rl-text">Slam:<\/span><\/span><ul class="action-list">/);
    assert.equal((slamStep.match(/<ul/g) || []).length, 1);
    assert.match(slamStep, /<strong class="own" title="Samira \u2014 owned"/);
    assert.match(slamStep, /<strong class="miss" title="Katarina \u2014 not owned"/);

    // Header + sub-lines is triggered only by the exact "\n- " shape: Hyperpop's Items-style step is unchanged,
    // and a mid-line colon (or a trailing colon without sub-lines) never becomes a header.
    const act = (t: string): SuggestedAction => ({ text: t, craft: null, place: null, move: null, why: null });
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    render("hyperpop-reroll", "2-1", "4", {});
    const hyper = orderOf(suite.view.page([], focus, spots, [
      act("ORDER: Items:\n- Samira on Jhin\n- Nasus on Garen"),
      act("ORDER: Unlock Galio: at level 7, keep going."),
      act("ORDER: Note:")
    ]));
    const itemsAt = hyper.indexOf("Items:");
    const itemsStep = hyper.slice(hyper.lastIndexOf("<li>", itemsAt), hyper.indexOf("</ul></li>", itemsAt) + "</ul></li>".length);
    assert.match(itemsStep, /^<li><span class="richline"><span class="rl-text">Items:<\/span><\/span><ul class="action-list"><li><span class="richline">/);
    assert.equal((itemsStep.match(/<li>/g) || []).length, 3, "header + two sub-lines");
    const galioAt = hyper.indexOf("Galio");
    const galioStep = hyper.slice(hyper.lastIndexOf("<li>", galioAt), hyper.indexOf("</li>", galioAt) + "</li>".length);
    assert.doesNotMatch(galioStep, /<ul/);
    assert.equal(text(galioStep), "Unlock Galio: at level 7, keep going.");
    const noteAt = hyper.indexOf("Note:");
    const noteStep = hyper.slice(hyper.lastIndexOf("<li>", noteAt), hyper.indexOf("</li>", noteAt) + "</li>".length);
    assert.doesNotMatch(noteStep, /<ul/);
    assert.equal(text(noteStep), "Note:");
  });

  it("ORDER callout CSS flows .richline inline (the global flex-wrap rule is what split name / colon / text)", () => {
    const css = fs.readFileSync(path.join(ROOT, "src", "styles.css"), "utf8");
    const rule = (sel: string): string => {
      const at = css.indexOf(`${sel} {`);
      assert.ok(at >= 0, `rule ${sel} exists`);
      return css.slice(at, css.indexOf("}", at));
    };
    // Root cause: base .richline is a wrapping flex row; each lexer segment is a flex item.
    assert.match(rule(".richline"), /display:\s*inline-flex/);
    assert.match(rule(".richline"), /flex-wrap:\s*wrap/);
    // ORDER overrides it to plain inline flow so text + unit names are one wrapped line.
    assert.match(rule(".order-callout .richline"), /display:\s*inline;/);
    assert.doesNotMatch(rule(".order-callout .richline > .rl-text"), /display:\s*(block|flex)/);
    assert.doesNotMatch(rule(".order-callout .richline .tok"), /display:\s*(block|flex)/);
    // The hook class is only on the ORDER callout; other callouts keep the base layout.
    const html = suite
      .view
      .page([], { action: "HOLD", reasons: [], eclipse: true, traits: [] }, { notes: [], bad: {} }, [
      { text: "ORDER: Unlock Galio: x", craft: null, place: null, move: null, why: null },
      { text: "PLAY Samira", craft: null, place: null, move: null, why: null }
    ]);
    assert.equal((html.match(/class="callout fold[^"]*order-callout"/g) || []).length, 1);
    assert.match(html, /class="callout fold order-callout"[^>]*><button[^>]*data-id="order"/);
  });

  it("Set 19 Jhin ACTIONS show components as icons only (names stay in aria-label); Hyperpop unchanged", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const use = (strategy: string): void => {
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set: "set19", strategy });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy });
    };
    const compName = (id: string): string => {
      const c = suite
        .ctx
        .COMPS
        .find((x) => x.id === id)!;
      return c.full || c.name;
    };
    const rod = compName("rod");
    const bow = compName("bow");
    const gloves = compName("gloves");
    const actions = (a: string, b: string): SuggestedAction[] => [
      { text: `PLACE ${rod} on ${a}`, why: "for Crownguard", craft: null, place: { comp: "rod", unit: "nasus" }, move: null },
      {
        text: `MOVE ${rod} off ${b} onto ${a}`,
        why: "better fit; Crownguard",
        craft: null,
        place: { comp: "rod", unit: "nasus", from: "renata" },
        move: null
      },
      { text: `COMBINE ${bow} and ${gloves} to make Last Whisper, place it on Jhin`, why: null, craft: 0, place: null, move: null }
    ];
    const visibleOf = (html: string): string => html
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
    const block = (html: string): string => (html.match(/data-id="actions"[\s\S]*?<\/ol>/) || [""])[0];

    use("jhin");
    const jhinBlock = block(suite.view.page([], focus, spots, actions("Nasus", "Renata")));
    assert.ok(jhinBlock.length > 0, "ACTIONS block renders");
    const jhinButtons = jhinBlock.match(/<button type="button" class="craft-btn"[\s\S]*?<\/button>/g) || [];
    assert.equal(jhinButtons.length, 3, "place / move-place / craft buttons render");
    const jhinVisible = visibleOf(jhinBlock);
    [rod, bow, gloves].forEach((name) => {
      assert.ok(!jhinVisible.includes(name), `${name} is not visible text`);
    });
    // Icons (with tooltip + role=img label) replace the names inside every button.
    jhinButtons.forEach((btn) => {
      assert.match(btn, /<span class="tok" title="[^"]+"><span class="sprite" role="img" aria-label="[^"]+"/);
    });
    assert.match(jhinButtons[0], /<span class="tok" title="Needlessly Large Rod">/);
    assert.match(jhinButtons[0], /aria-label="PLACE Needlessly Large Rod on Nasus \(for Crownguard\)"/);
    assert.match(jhinButtons[1], /aria-label="MOVE Needlessly Large Rod off Renata onto Nasus \(better fit; Crownguard\)"/);
    assert.match(jhinButtons[2], new RegExp(`aria-label="COMBINE ${bow} and ${gloves} to make Last Whisper, place it on Jhin"`));
    // Verb, unit names, completed item name and the why stay as visible text.
    assert.match(visibleOf(jhinButtons[0]), /PLACE\b.*Nasus.*\(for Crownguard\)/);
    assert.match(visibleOf(jhinButtons[1]), /MOVE\b.*Renata.*Nasus.*\(better fit; Crownguard\)/);
    assert.match(visibleOf(jhinButtons[2]), /COMBINE\b.*Last Whisper.*Jhin/);
    assert.equal(
      suite.view.actionLabel({ text: `PLACE ${rod} on Nasus`, why: "for Crownguard" }),
      `PLACE ${rod} on Nasus (for Crownguard)`,
      "plain text label keeps full names"
    );

    // Non-button ACTIONS line (no click payload) also shows the icon only.
    const plain = block(suite.view.page([], focus, spots, [{ text: `PLACE ${rod} on Nasus`, craft: null, place: null, move: null, why: null }]));
    assert.ok(!visibleOf(plain).includes(rod));
    assert.match(plain, /role="img" aria-label="Needlessly Large Rod"/);

    // Other sections stay unchanged (STRATEGY names are not touched by this opt-in).
    const strat = suite
      .view
      .actionRichLine(`PLACE ${rod} on Nasus`, 18, null);
    assert.ok(visibleOf(strat).includes(rod), "actionRichLine default still shows the name");

    // Hyperpop Reroll renders the same kind of line exactly as before: icon + visible component name.
    use("hyperpop-reroll");
    const hypBlock = block(suite.view.page([], focus, spots, actions("Ziggs", "Teemo")));
    const hypVisible = visibleOf(hypBlock);
    [rod, bow, gloves].forEach((name) => {
      assert.ok(hypVisible.includes(name), `${name} stays visible in Hyperpop`);
    });
    assert.match(hypBlock, /<span class="tok"><span class="sprite"[^>]*><\/span><strong>Needlessly Large Rod<\/strong><\/span>/);
    assert.doesNotMatch(hypBlock, /<span class="tok" title="Needlessly Large Rod">/);

    use("jhin");
  });

  it("ITEM EFFECTS modal lists finished items by stat, icons only", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    ["set19", "set18"].forEach((setId) => {
      const strategy = setId === "set19"
        ? "jhin"
        : "eclipse";
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set: setId, strategy });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: setId, strategy });
      suite
        .ctx
        .coachApp!.refTab = "effects";
      const html = suite
        .view
        .page([], focus, spots, []);
      suite
        .ctx
        .coachApp!.refTab = null;
      assert.match(html, /data-act="rail" data-id="effects"/);
      assert.match(html, /<h2 class="modal-h">ITEM EFFECTS<\/h2>/);
      const rowIds = (html.match(/class="effect-row" data-effect="[a-z]+"/g) || []).map((m) => m.replace(/^.*data-effect="|"$/g, ""));
      assert.deepEqual(rowIds, ["ad", "ap", "as", "crit", "mana", "hp", "armor", "mr"]);
      const row = (id: string): string => (html.match(new RegExp(`class="effect-row" data-effect="${id}"[\\s\\S]*?</div></div>`)) || [""])[0];
      const names = (id: string): string[] => (row(id).match(/class="effect-item" title="[^"]*"/g) || []).map((m) => m.replace(/^.*title="|"$/g, ""));
      assert.ok(names("ad").includes("Infinity Edge"));
      assert.ok(names("armor").includes("Gargoyle Stoneplate"));
      assert.ok(names("mr").includes("Gargoyle Stoneplate"));
      assert.ok(!names("hp").includes("Infinity Edge"));
      // Icons only: no item name as visible text anywhere in the effects body.
      const body = (html.match(/<div class="effects">[\s\S]*?<\/div><\/div><\/div>/) || [""])[0];
      const visible = body
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ");
      assert.doesNotMatch(visible, /Infinity Edge|Gargoyle|Deathblade|Last Whisper/);
      assert.ok((body.match(/class="effect-item"/g) || []).length > 20);
    });
  });

  it("Set 19 unit cards overlay the display name; Set 18 cards do not", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const overlayName = (ghost: string): string | null => {
      const m = ghost.match(/<span class="name" aria-hidden="true" style="--name-em:\d+(?:\.\d+)?">([^<]*)<\/span>/);
      return m
        ? m[1]
        : null;
    };
    const unitCardGhosts = (html: string): { id: string; ghost: string; chip: string }[] => {
      return html
        .split('<div class="chip" data-drop="unit"')
        .slice(1)
        .map((part) => {
        const id = (part.match(/data-unit="([^"]+)"/) || [])[1] || "";
        const ghost = (part.match(/<button type="button" class="ghost"[^>]*>([\s\S]*?)<\/button>/) || [])[1] || "";
        return { id, ghost, chip: part };
      });
    };

    suite
      .ctx
      .coachApp!.pick = null;
    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll"
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const set19Html = suite
      .view
      .page(
      [{ id: "ziggs", pos: [3, 4], stars: 1 }],
      focus,
      spots,
      []
    );
    const set19Cards = unitCardGhosts(set19Html);
    assert.ok(set19Cards.length >= 5, `expected Set 19 unit cards, got ${set19Cards.length}`);
    const ziggs = set19Cards.find((c) => c.id === "ziggs");
    assert.ok(ziggs, "Ziggs card in the units grid");
    for (const card of set19Cards) {
      const unit = suite.ctx.UNIT[card.id];
      assert.ok(unit, card.id);
      assert.equal(overlayName(card.ghost), suite.view.esc(unit.name), card.id);
    }
    assert.doesNotMatch(ziggs!.ghost, /class="item-prio"/, "priority # is not on the portrait image");
    assert.match(ziggs!.chip, /class="slot-row"[^>]*>\s*<span class="item-prio"[^>]*>1</, "Hyperpop shows Ziggs item priority #1 left of equipped slots");
    assert.match(ziggs!.chip, /--prio-bg:#7b6cf0|--prio-bg:#e07a5f|--prio-bg:#3db8a8|--prio-bg:#5b7c99/, "priority badge uses Store group color");
    const kobuko = set19Cards.find((c) => c.id === "kobuko");
    assert.ok(kobuko);
    assert.match(kobuko!.chip, /class="slot-row"[^>]*>\s*<span class="item-prio"[^>]*>2</, "Hyperpop shows Kobuko item priority #2 left of equipped slots");
    assert.match(kobuko!.chip, /--prio-bg:#5b7c99/, "Kobuko badge uses Tank Store color");
    const teemo = set19Cards.find((c) => c.id === "teemo");
    assert.ok(teemo);
    assert.match(teemo!.chip, /class="slot-row"[^>]*>\s*<span class="item-prio"[^>]*>3</, "Hyperpop plan shows Teemo item priority #3 left of equipped slots");
    const sera = set19Cards.find((c) => c.id === "seraphine");
    assert.ok(sera);
    assert.match(sera!.chip, /class="slot-row"[^>]*>\s*<span class="item-prio"[^>]*>4</, "Seraphine is item priority #4 left of equipped slots");
    const hexes = set19Html.match(/class="hex-portrait[^"]*"[^>]*>[\s\S]*?<\/div>/g) || [];
    assert.ok(hexes.length >= 1, "placed unit renders a hex portrait");
    for (const hex of hexes) assert.doesNotMatch(hex, /class="name"/);

    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      stars: Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 2, leona: 0 })
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const set18Html = suite
      .view
      .page([], focus, spots, []);
    const set18Cards = unitCardGhosts(set18Html);
    assert.ok(set18Cards.some((c) => c.id === "kayle"), "Kayle card in the Set 18 units grid");
    for (const card of set18Cards) {
      assert.equal(overlayName(card.ghost), null, card.id);
    }
    assert.doesNotMatch(set18Html, /class="name"/);
  });

  it("ARTIFACTS and TRAITS are the second and third rail icons and open as modals", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [{ name: "Hyperpop", n: 3, need: 5, on: true }] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const render = (refTab: string | null): string => {
      suite
        .ctx
        .coachApp!.pick = null;
      suite
        .ctx
        .coachApp!.refTab = refTab;
      suite
        .ctx
        .coachApp!.historyOpen = false;
      suite
        .ctx
        .coachApp!.loadOpen = false;
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
      return suite
        .view
        .page([], focus, spots, []);
    };

    const html = render(null);
    assert.doesNotMatch(html, /data-act="fold" data-id="traits"/);
    assert.doesNotMatch(html, /data-act="fold" data-id="artifacts"/);
    const railIds = [...html.matchAll(/data-act="rail" data-id="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(railIds.slice(0, 3), ["artifacts", "traits", "ranks"]);
    assert.match(html, /rail-artifacts\.png/);
    assert.match(html, /rail-traits\.png/);

    const artifacts = render("artifacts");
    assert.match(artifacts, /aria-label="ARTIFACTS"/);
    assert.match(artifacts, /<h2 class="modal-h">ARTIFACTS<\/h2>/);
    assert.match(artifacts, /class="artifact-list"/);

    const traits = render("traits");
    assert.match(traits, /aria-label="TRAITS"/);
    assert.match(traits, /<h2 class="modal-h">TRAITS<\/h2>/);
    assert.match(traits, /class="traits"/);
    assert.match(traits, /Hyperpop/);
    suite
      .ctx
      .coachApp!.refTab = null;
    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set: "set18", strategy: "eclipse" });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  it("AUGMENTS rail icon shows only when strategy.rankAugments exists; modal lists priority order", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const render = (set: string, strategy: string, refTab: string | null): string => {
      suite
        .ctx
        .coachApp!.pick = null;
      suite
        .ctx
        .coachApp!.refTab = refTab;
      suite
        .ctx
        .coachApp!.historyOpen = false;
      suite
        .ctx
        .coachApp!.loadOpen = false;
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set, strategy });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set, strategy });
      return suite
        .view
        .page([], focus, spots, []);
    };

    const hyperpop = render("set19", "hyperpop-reroll", null);
    assert.match(hyperpop, /data-act="rail" data-id="augments"/);
    assert.match(hyperpop, /rail-augments\.png/);
    // Augments button sits above GAME FILE (download).
    const augAt = hyperpop.indexOf('data-id="augments"');
    const dlAt = hyperpop.indexOf('data-act="history"');
    assert.ok(augAt >= 0 && dlAt > augAt, "AUGMENTS rail icon should be above download");

    const ionic = render("set19", "ionic", null);
    assert.doesNotMatch(ionic, /data-id="augments"/);

    const eclipse = render("set18", "eclipse", null);
    assert.doesNotMatch(eclipse, /data-id="augments"/);

    const modal = render("set19", "hyperpop-reroll", "augments");
    assert.match(modal, /aria-label="AUGMENTS"/);
    assert.match(modal, /class="augments-board"/);
    assert.match(modal, /augment-col--silver/);
    assert.match(modal, /augment-col--gold/);
    assert.match(modal, /augment-col--prismatic/);
    assert.match(modal, /class="augment-col-h">SILVER</);
    assert.match(modal, /class="augment-col-h">GOLD</);
    assert.match(modal, /class="augment-col-h">PRISMATIC</);
    // Within GOLD column, reroll.exe is priority #1 for Hyperpop.
    assert.match(modal, /augment-col--gold[\s\S]*?<strong class="augment-n">1\.<\/strong>[\s\S]*?reroll\.exe/i);
  });

  it("hex board shows the first-letter overlay for every strategy, colored like the Units card", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const hexPortraits = (html: string): string[] =>
      html.match(/<div[^>]*class="hex-portrait[^"]*"[^>]*>[\s\S]*?<\/div>/g) || [];
    /** unit id -> inline `background:` of its Units-section card (the unitBg(u) source of truth). */
    const cardBgs = (html: string): Record<string, string> => {
      const out: Record<string, string> = {};
      html
        .split('<div class="chip" data-drop="unit"')
        .slice(1)
        .forEach((part) => {
        const id = (part.match(/data-unit="([^"]+)"/) || [])[1];
        const bg = (part.match(/style="background:([^;]+);/) || [])[1];
        if (id && bg)
          out[id] = bg;
      });
      return out;
    };
    let lastCardBgs: Record<string, string> = {};
    const render = (set: string, strategy: string, placed: PlacedUnit[]): string[] => {
      suite
        .ctx
        .coachApp!.pick = null;
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), { set, strategy });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set, strategy });
      const html = suite
        .view
        .page(placed, focus, spots, []);
      lastCardBgs = cardBgs(html);
      return hexPortraits(html);
    };
    const letterOf = (hex: string): string | null => {
      const m = hex.match(/<span class="hex-letter" aria-hidden="true" style="--letter-cqw:(\d+(?:\.\d+)?);--letter-bg:([^;]+);--letter-fg:([^"]+)">([^<]*)<\/span>/);
      return m
        ? m[4]
        : null;
    };
    const letterColors = (hex: string): { bg: string; fg: string } => {
      const m = hex.match(/--letter-bg:([^;]+);--letter-fg:([^"]+)">/);
      assert.ok(m, "hex letter carries --letter-bg / --letter-fg");
      return { bg: m![1], fg: m![2] };
    };
    /** Every placed hex has the letter, and its colour traces back to the unit's card background. */
    const assertLetters = (label: string, hexes: string[], placed: PlacedUnit[], expectCards: string[]): void => {
      assert.equal(hexes.length, placed.length, label);
      placed.forEach((p, i) => {
        const u = suite.ctx.UNIT[p.id];
        const first = Array.from(u.name)[0].toUpperCase();
        assert.match(hexes[i], /hex-portrait--letter/, `${label} ${p.id}`);
        assert.equal(letterOf(hexes[i]), suite.view.esc(first), `${label} ${p.id}`);
        assert.equal(suite.view.hexLetterOf(u), first);
        const { bg, fg } = letterColors(hexes[i]);
        // Same source of truth as the card: unitBg(u), and the opaque fill derived from it.
        assert.equal(bg, suite.ctx.coach.state.unitBg(u), `${label} ${p.id} --letter-bg`);
        assert.equal(fg, suite.view.hexLetterColor(u), `${label} ${p.id} --letter-fg`);
        assert.match(fg, /^rgb\(\d+,\d+,\d+\)$/);
        if (expectCards.includes(p.id))
          assert.equal(bg, lastCardBgs[p.id], `${label} ${p.id}: letter bg equals Units card background`);
      });
      for (const id of expectCards)
        assert.ok(lastCardBgs[id], `${label}: ${id} has a Units card`);
    };

    // Row-major board order (hexes render by row, then column).
    const placed19: PlacedUnit[] = [
      { id: "leona", pos: [2, 1], stars: 1 },
      { id: "ziggs", pos: [3, 4], stars: 1 }
    ];
    const hyperpop = render("set19", "hyperpop-reroll", placed19);
    assertLetters("hyperpop", hyperpop, placed19, ["ziggs"]);
    assert.equal(letterOf(hyperpop[0]), "L");
    assert.equal(letterOf(hyperpop[1]), "Z");
    // Sizing is per glyph: wide letters shrink so they stay inside the hex.
    const cqw = (letter: string): number => parseFloat(suite.view.hexLetterCqw(letter, 44, 18.5));
    assert.ok(cqw("W") < cqw("Z"), "wider glyphs get a smaller font so they stay inside the hex");
    assert.ok(cqw("Z") <= 100, "font never exceeds the portrait box");

    // Jazz Jhin: Jhin, Thresh, Mel, Vladimir, Nasus, Galio all have distinct Units-card colors.
    const jhinPlaced: PlacedUnit[] = [
      { id: "vladimir", pos: [1, 2], stars: 1 },
      { id: "nasus", pos: [1, 4], stars: 1 },
      { id: "galio", pos: [2, 1], stars: 1 },
      { id: "thresh", pos: [2, 5], stars: 1 },
      { id: "mel", pos: [3, 2], stars: 1 },
      { id: "jhin", pos: [3, 4], stars: 1 }
    ];
    const jhin = render("set19", "jhin", jhinPlaced);
    assertLetters("jhin", jhin, jhinPlaced, jhinPlaced.map((p) => p.id));
    assert.deepEqual(jhin.map((h) => letterOf(h)), ["V", "N", "G", "T", "M", "J"]);

    const ionicPlaced: PlacedUnit[] = [
      { id: "shyvana", pos: [1, 3], stars: 1 },
      { id: "jinx", pos: [3, 3], stars: 1 }
    ];
    assertLetters("ionic", render("set19", "ionic", ionicPlaced), ionicPlaced, ionicPlaced.map((p) => p.id));

    const set18Placed: PlacedUnit[] = [
      { id: "leona", pos: [1, 3], stars: 1 },
      { id: "varus", pos: [3, 2], stars: 1 },
      { id: "kayle", pos: [3, 4], stars: 1 }
    ];
    const set18 = render("set18", "eclipse", set18Placed);
    assertLetters("eclipse", set18, set18Placed, set18Placed.map((p) => p.id));
    assert.deepEqual(set18.map((h) => letterOf(h)), ["L", "V", "K"]);
  });

  it("hex letter color is the Units card background (rgba flattened over the card backdrop)", () => {
    const u = suite
      .ctx
      .UNIT
      .kayle;
    const bg = suite
      .ctx
      .coach
      .state
      .unitBg(u);
    const m = bg.match(/^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/);
    assert.ok(m, bg);
    const a = parseFloat(m![4]);
    const expected = [m![1], m![2], m![3]].map((c) => Math.round(parseInt(c, 10) * a + 31 * (1 - a)));
    assert.equal(suite.view.hexLetterColor(u), `rgb(${expected.join(",")})`);
    const bare = Object.assign({}, u, { traits: [] });
    assert.equal(suite.view.hexLetterColor(bare), suite.view.hexLetterColor(Object.assign({}, u, { traits: ["no-such-trait"] })));
  });

  it("XP stepper wires + / +2 / +4 / RESET with stat-delta and caps", () => {
    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      level: "3",
      xp: "0"
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const html = suite
      .view
      .page(
      [],
      { action: "ROLL", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    // Level 3 → xpCap 6 → max xp 5 on controls.
    assert.match(
      html,
      /data-act="stat-delta" data-key="xp" data-d="1" data-min="0" data-max="5">\+/
    );
    assert.match(
      html,
      /data-act="stat-delta" data-key="xp" data-d="2" data-min="0" data-max="5"[^>]*>\+2/
    );
    assert.match(
      html,
      /data-act="stat-delta" data-key="xp" data-d="4" data-min="0" data-max="5"[^>]*>\+4/
    );
    assert.match(
      html,
      /data-act="stat-set" data-key="xp" data-v="0"[^>]*>RESET/
    );
    // +1 / +2 use same clamp ceiling the click handler applies for XP.
    const hi = Math.max(0, suite
      .ctx
      .coach
      .state
      .xpCap(3) - 1);
    assert.equal(hi, 5);
    assert.equal(suite.ctx.coach.state.clampXp(3, 0 + 1), 1);
    assert.equal(suite.ctx.coach.state.clampXp(3, 0 + 2), 2);
    assert.equal(suite.ctx.coach.state.clampXp(3, 0 + 4), 4);
    assert.equal(suite.ctx.coach.state.clampXp(3, 0), 0);
  });

  it("CHEAP LEVELS checkbox present; XP meta uses reduced cap when on", () => {
    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      level: "3",
      xp: "0",
      cheapLevels: false
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const offHtml = suite
      .view
      .page(
      [],
      { action: "ROLL", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    assert.match(offHtml, /id="chk-cheap-levels"/);
    assert.match(offHtml, /data-act="toggle-cheap-levels"/);
    assert.match(offHtml, /CHEAP LEVELS/);
    assert.match(offHtml, /0 \/ 6 XP/);
    assert.doesNotMatch(offHtml, /id="chk-cheap-levels"[^>]*checked/);

    suite
      .ctx
      .coachApp!
      .st
      .cheapLevels = true;
    const onHtml = suite
      .view
      .page(
      [],
      { action: "ROLL", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    assert.match(onHtml, /id="chk-cheap-levels"[^>]*checked/);
    // Level 3 cheap: cap 4, 0/4 XP, goldToBuyXp(4)=4
    assert.match(onHtml, /0 \/ 4 XP/);
    assert.match(onHtml, /data-act="stat-delta" data-key="xp" data-d="1" data-min="0" data-max="3">\+/);
  });

  it("unit extras lit colors: 3 silver / 1·2·4·5 bronze; 3★ disables extras", () => {
    suite
      .ctx
      .coachApp!
      .st
      .stars = Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 2, leona: 3 });
    suite
      .ctx
      .coachApp!
      .st
      .extras = Object.assign(suite.ctx.coach.state.emptyExtras(), { kayle: 3, leona: 2 });
    const html = suite
      .view
      .page(
      [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "leona", pos: [0, 3], stars: 3 }
      ],
      { action: "ROLL", reasons: ["ROLL for Kayle"], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    // 2★ with extras=3: lit segs use plain .seg.on (CSS paints 3 silver, 1/2/4/5 bronze) — not teal seg-secondary.
    assert.match(html, /class="seg on"[^>]*data-act="extras" data-id="kayle" data-extra="3"/);
    assert.doesNotMatch(html, /seg-secondary[^"]*"[^>]*data-act="extras"/);
    // 3★: extras controls disabled and not lit (extras forced off visually).
    assert.match(html, /data-act="extras" data-id="leona" data-extra="1" disabled/);
    assert.doesNotMatch(html, /class="seg on[^"]*"[^>]*data-act="extras" data-id="leona"/);
  });

  it("unowned unit keeps extras 1 enabled (click → ★1 in app handler)", () => {
    // stars default 0 / unowned: extras segs must stay clickable so extras "1" can activate ★1.
    suite
      .ctx
      .coachApp!
      .st
      .stars = suite
      .ctx
      .coach
      .state
      .emptyStars();
    suite
      .ctx
      .coachApp!
      .st
      .extras = suite
      .ctx
      .coach
      .state
      .emptyExtras();
    const html = suite
      .view
      .page(
      [],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    assert.match(html, /data-act="extras" data-id="kayle" data-extra="1"/);
    assert.doesNotMatch(html, /data-act="extras" data-id="kayle" data-extra="1" disabled/);
  });

  it("1★ unit keeps extras 2 enabled (click → ★2 in app handler)", () => {
    // 1★: extras "2" promotes to ★2 (clears extras); must stay clickable — not disabled.
    suite
      .ctx
      .coachApp!
      .st
      .stars = Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 1 });
    suite
      .ctx
      .coachApp!
      .st
      .extras = Object.assign(suite.ctx.coach.state.emptyExtras(), { kayle: 3 });
    const html = suite
      .view
      .page(
      [{ id: "kayle", pos: [3, 6], stars: 1 }],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    assert.match(html, /data-act="extras" data-id="kayle" data-extra="2"/);
    assert.doesNotMatch(html, /data-act="extras" data-id="kayle" data-extra="2" disabled/);
  });

  it("1★ unit keeps extras 3 enabled (setExtras → ★2)", () => {
    // 1★: extras reaching 3 promotes to ★2 and clears that unit's bench; control must stay clickable.
    suite
      .ctx
      .coachApp!
      .st
      .stars = Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 1 });
    suite
      .ctx
      .coachApp!
      .st
      .extras = suite
      .ctx
      .coach
      .state
      .emptyExtras();
    const html = suite
      .view
      .page(
      [{ id: "kayle", pos: [3, 6], stars: 1 }],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    assert.match(html, /data-act="extras" data-id="kayle" data-extra="3"/);
    assert.doesNotMatch(html, /data-act="extras" data-id="kayle" data-extra="3" disabled/);
  });

  it("store special row shows generic artifact to the right of pan", () => {
    const store = suite
      .ctx
      .coach
      .sets
      .activeStoreOrders();
    assert.deepEqual(JSON.parse(JSON.stringify(store.specialComps)), ["spatula", "pan"]);
    assert.equal(store.specialItems[0], "artifact");
    assert.ok(suite
      .ctx
      .ITEM
      .artifact && suite
      .ctx
      .ITEM
      .artifact
      .artifact);
    assert.equal(suite
      .ctx
      .ITEM
      .artifact
      .sprite, 59);

    const html = suite
      .view
      .page(
      [],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    assert.match(html, /special-pan/);
    assert.match(html, /data-drag="comp" data-id="spatula"/);
    assert.match(html, /data-drag="comp" data-id="pan"/);
    assert.match(html, /data-drag="item" data-id="artifact"/);
    // Artifact chip appears after pan inside the special-pan group.
    const panAt = html.indexOf('data-drag="comp" data-id="pan"');
    const artAt = html.indexOf('data-drag="item" data-id="artifact"');
    assert.ok(panAt >= 0 && artAt > panAt, "artifact should render to the right of pan");
  });

  it("equipped artifact is not listed in unit recommended / top items", () => {
    const kayle = suite
      .ctx
      .UNIT
      .kayle;
    assert.ok(kayle && kayle.ranked && kayle.ranked[0] === "rb");
    suite
      .ctx
      .coachApp!
      .st
      .stars = Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 2 });
    suite
      .ctx
      .coachApp!
      .st
      .gear = Object.assign(suite.ctx.coach.state.emptyGear(), {
      kayle: [{ kind: "item", id: "artifact" }, null, null]
    });
    const html = suite
      .view
      .page(
      [{ id: "kayle", pos: [3, 6], stars: 2 }],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    );
    // Artifact never appears as a recommended shortcut under the portrait.
    assert.doesNotMatch(
      html,
      /data-act="equip-rec"[^>]*data-unit="kayle"[^>]*data-item="artifact"/
    );
    // An equipped artifact must not change the recommended strip: it is the same with and without it.
    const recIds = (h: string): string[] => (h.match(/data-act="equip-rec"[^>]*data-unit="kayle"[^>]*data-item="[^"]+"/g) || [])
      .map((m) => m.replace(/^.*data-item="|"$/g, ""));
    const withArtifact = recIds(html);
    suite
      .ctx
      .coachApp!
      .st
      .gear = suite
        .ctx
        .coach
        .state
        .emptyGear();
    const without = recIds(suite
      .view
      .page(
      [{ id: "kayle", pos: [3, 6], stars: 2 }],
      { action: "HOLD", reasons: [], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      []
    ));
    assert.deepEqual(withArtifact, without);
    assert.deepEqual(withArtifact, JSON.parse(JSON.stringify(kayle.ranked!.slice(0, 3))));
  });

  it("Set 19 store emblem strip renders Bodyguard, K/DA, Hyperpop, Frontman emblems", () => {
    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set19",
      strategy: "hyperpop-reroll"
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const html = suite
      .view
      .page(
      [],
      { action: "HOLD", reasons: [], eclipse: null, traits: [] },
      { notes: [], bad: {} },
      []
    );
    assert.match(html, /class="strip-group emblem-group"/);
    assert.match(html, /data-drag="item" data-id="s19-bodyguard"/);
    assert.match(html, /data-drag="item" data-id="s19-kda"/);
    assert.match(html, /data-drag="item" data-id="s19-hyperpop"/);
    assert.match(html, /data-drag="item" data-id="s19-frontman"/);
    // Restore Set 18 state for any subsequent tests
    suite
      .ctx
      .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
      set: "set18",
      strategy: "eclipse",
      stars: Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 2, leona: 0 })
    });
    suite
      .ctx
      .coach
      .sets
      .applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  describe("unit card needed-components row", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };

    const render = (set: string, strategy: string, unitId: string, gear: (Equip | null)[]): string => {
      const st = Object.assign(suite.ctx.coach.state.defaultState(), { set, strategy });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set, strategy });
      st.stars = Object.assign(suite.ctx.coach.state.emptyStars(), { [unitId]: 1 });
      st.gear = Object.assign(suite.ctx.coach.state.emptyGear(), { [unitId]: gear });
      suite
        .ctx
        .coachApp!.pick = null;
      suite
        .ctx
        .coachApp!.st = st;
      return suite
        .view
        .page([], focus, spots, []);
    };
    const chipOf = (html: string, unitId: string): string => {
      const marker = `data-drop="unit" data-unit="${unitId}"`;
      const at = html.indexOf(marker);
      assert.ok(at >= 0, `unit card for ${unitId}`);
      const start = html.lastIndexOf("<div", at);
      const rest = html.slice(start);
      const first = rest.indexOf(marker);
      const nextChip = rest.indexOf("data-drop=\"unit\"", first + marker.length);
      return nextChip >= 0
        ? rest.slice(0, nextChip)
        : rest;
    };
    const compTitles = (chip: string): string[] =>
      Array
        .from(chip.matchAll(/class="rec-comp"[^>]*title="([^"]*)"/g))
        .map((m) => {
        const tip = m[1];
        const cut = tip.indexOf(" — click to equip");
        return cut >= 0
          ? tip.slice(0, cut)
          : tip;
      });
    const compName = (id: string): string => {
      const c = suite
        .ctx
        .COMPS
        .find((x) => x.id === id)!;
      return suite
        .view
        .esc(c.full || c.name);
    };
    const restore18 = (): void => {
      suite
        .ctx
        .coachApp!.st = Object.assign(suite.ctx.coach.state.defaultState(), {
        set: "set18",
        strategy: "eclipse",
        stars: Object.assign(suite.ctx.coach.state.emptyStars(), { kayle: 2, leona: 0 })
      });
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set18", strategy: "eclipse" });
    };

    it("shows each recipe component for un-equipped recommended items below the recommended row", () => {
      const chip = chipOf(render("set18", "eclipse", "kayle", [null, null, null]), "kayle");
      // Kayle top 3: rb (bow+rod), jg (gloves+rod), dcap (rod+rod) — one icon per slot, recipe order.
      assert.deepEqual(compTitles(chip), [
        compName("bow"), compName("rod"), compName("gloves"), compName("rod"), compName("rod"), compName("rod")
      ]);
      const compsAt = chip.indexOf('class="rec-comps"');
      const recAt = chip.indexOf('class="rec-row"');
      const slotAt = chip.indexOf('class="slot-row"');
      assert.ok(slotAt >= 0 && recAt > slotAt, "equipped slots render above the recommended row");
      assert.ok(compsAt >= 0 && compsAt > recAt, "components row renders below the recommended row");
      assert.match(
        chip,
        /data-act="equip-rec-comp"[^>]*data-unit="kayle"[^>]*data-comp="bow"/,
        "recommended components are clickable to equip"
      );
      restore18();
    });

    it("omits the components of an equipped recommended item", () => {
      const chip = chipOf(
        render("set18", "eclipse", "kayle", [{ kind: "item", id: "rb" }, null, null]),
        "kayle"
      );
      // rb equipped: jg + dcap still need gloves, rod, rod, rod.
      assert.deepEqual(compTitles(chip), [compName("gloves"), compName("rod"), compName("rod"), compName("rod")]);
      restore18();
    });

    it("duplicate BiS (Kobuko 2× Gargoyle): one equipped copy crosses off only one recommended slot", () => {
      suite
        .ctx
        .coach
        .sets
        .applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
      assert.deepEqual(
        JSON.parse(JSON.stringify(suite.ctx.UNIT.kobuko.ranked.slice(0, 3))),
        ["visage", "gargoyle", "gargoyle"]
      );
      const chip = chipOf(
        render("set19", "hyperpop-reroll", "kobuko", [
          { kind: "item", id: "gargoyle" },
          { kind: "item", id: "warmog" },
          null
        ]),
        "kobuko"
      );
      const recButtons = Array
        .from(
        chip.matchAll(/class="rec-item([^"]*)"[^>]*data-item="([^"]+)"/g)
      )
        .map((m) => ({ worn: /\bworn\b/.test(m[1]), item: m[2] }));
      assert.deepEqual(recButtons, [
        { worn: false, item: "visage" },
        { worn: true, item: "gargoyle" },
        { worn: false, item: "gargoyle" }
      ]);
      // Spirit Visage (belt+tear) + second Gargoyle (vest+cloak) still needed; Warmog is off-plan.
      assert.deepEqual(compTitles(chip), [
        compName("belt"), compName("tear"), compName("vest"), compName("cloak")
      ]);
      restore18();
    });

    it("removes one matching recommended component when that component is equipped", () => {
      const chip = chipOf(
        render("set18", "eclipse", "kayle", [{ kind: "comp", id: "rod" }, null, null]),
        "kayle"
      );
      // Full need: bow, rod, gloves, rod, rod, rod — one rod equipped leaves five icons.
      assert.deepEqual(compTitles(chip), [
        compName("bow"), compName("gloves"), compName("rod"), compName("rod"), compName("rod")
      ]);
      restore18();
    });

    it("keeps an empty components row when all recommended items are equipped", () => {
      const chip = chipOf(
        render("set18", "eclipse", "kayle", [
          { kind: "item", id: "rb" },
          { kind: "item", id: "jg" },
          { kind: "item", id: "dcap" }
        ]),
        "kayle"
      );
      assert.match(chip, /class="rec-comps"/);
      assert.deepEqual(compTitles(chip), []);
      assert.match(chip, /class="rec-row"/);
      restore18();
    });

    it("respects the active set's recipe table (Set 19 vs Set 18 Lunar Emblem)", () => {
      const varus = suite
        .ctx
        .UNIT
        .varus;
      const ziggs = suite
        .ctx
        .UNIT
        .ziggs;
      const varusRanked = varus.ranked;
      const ziggsRanked = ziggs.ranked;
      try {
        // Set 18: Lunar Emblem = Spatula + Tear.
        varus.ranked = ["lunar"];
        const chip18 = chipOf(render("set18", "eclipse", "varus", [null, null, null]), "varus");
        assert.deepEqual(compTitles(chip18), [compName("spatula"), compName("tear")]);
        // Set 19: Lunar has no recipe — empty comps row stays for layout, no Set 18 comps leak.
        ziggs.ranked = ["lunar"];
        const chip19 = chipOf(render("set19", "hyperpop-reroll", "ziggs", [null, null, null]), "ziggs");
        assert.match(chip19, /class="rec-comps"/);
        assert.deepEqual(compTitles(chip19), []);
        // Set 19 unit still resolves its own recipes (Striker's Flail = belt + gloves).
        ziggs.ranked = ["flail"];
        const flail = chipOf(render("set19", "hyperpop-reroll", "ziggs", [null, null, null]), "ziggs");
        assert.deepEqual(compTitles(flail), [compName("belt"), compName("gloves")]);
      } finally {
        varus.ranked = varusRanked;
        ziggs.ranked = ziggsRanked;
        restore18();
      }
    });
  });});
