import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";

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
    // Row 3 of a 10×6 sheet: index 20 → Y = 2/5 = 40%.
    const ziggsHtml = suite
      .view
      .unitPortrait(suite
      .ctx
      .UNIT
      .ziggs, 72, true);
    assert.match(ziggsHtml, /background-position:[^;]*40(?:\.0+)?%/);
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
    // Row 2 of a 10×6 sheet: index 10 → background-position Y = 1/5 = 20%.
    assert.match(html, /background-position:[^;]*20(?:\.0+)?%/);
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

  it("holdRecipeIcons / needPairIcons / buildListIcons / entityIconOnly", () => {
    const hold = suite
      .view
      .holdRecipeIcons("Spatula + Tear of the Goddess → Lunar Emblem", 22);
    assert.ok(hold);
    assert.match(hold, /\+/);
    assert.equal(suite.view.holdRecipeIcons("only one entity Kayle", 22), null);

    const need = suite
      .view
      .needPairIcons("Complete: Giant's Belt; Pick: Tear of the Goddess → Chain Vest", null);
    assert.ok(need);
    assert.match(need, /Complete:/);
    assert.match(need, /Pick:/);
    assert.equal(suite.view.needPairIcons("not a need line", 22), null);
    assert.ok(suite.view.needPairIcons("Complete: Giant's Belt", 22));

    const preferred = suite
      .view
      .preferredComponentsIcons(
      "Preferred components: rod → belt → tear → bow → vest",
      18
    );
    assert.ok(preferred);
    assert.match(preferred!, /Preferred components/);
    assert.match(preferred!, /\u2014/);
    assert.match(preferred!, /tok/);
    assert.doesNotMatch(preferred!, /<strong>[^<]*(?:Rod|Belt|Tear|Bow|Vest)/);
    assert.equal(suite.view.preferredComponentsIcons("not preferred", 18), null);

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

  it("actionRichLine emphasizes verbs and HOLD/NEED/BUILD icon recipes", () => {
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
    const need = suite
      .view
      .actionRichLine(
      "NEED Complete: Giant's Belt; Pick: Tear of the Goddess",
      22,
      null
    );
    assert.match(need, /NEED/);
    const preferred = suite
      .view
      .actionRichLine(
      "Preferred components: rod → belt → tear",
      18,
      null
    );
    assert.doesNotMatch(preferred, /STRATEGY/);
    assert.match(preferred, /Preferred components/);
    assert.match(preferred, /\u2014/);
    assert.match(preferred, /tok/);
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
    const early = ["renata", "katarina", "samira"];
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
    assert.deepEqual(grid, boardPrio.concat(early));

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
    assert.deepEqual(picker, boardPrio.concat(early));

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
    assert.deepEqual(jhin.rankOrder, boardPrio.concat(early));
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
      { text: "ORDER: Level 4 at 2-1, 5 at 2-5, 6 at 3-2, 7 at 3-7.", craft: null, place: null, move: null, why: null },
      {
        text: "ORDER: Slam Infinity Edge and Last Whisper on Samira or Katarina, Gargoyle Stoneplate on Nasus.",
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
    const second = (orderBlock.match(/<li>[\s\S]*?<\/li>/g) || [])[1] || "";
    assert.ok(second.length > 0, "ORDER step #2 renders");
    assert.equal((second.match(/<img|class="item-icon|sprite/g) || []).length > 0, true, "item icons render");
    assert.doesNotMatch(second.replace(/title="[^"]*"/g, "").replace(/alt="[^"]*"/g, "").replace(/aria-label="[^"]*"/g, ""), /Infinity Edge|Last Whisper|Gargoyle Stoneplate/);
    assert.match(second, /Samira/);
    assert.match(second, /Nasus/);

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
      ["hyperpop-reroll", "ionic", "jhin"]
    );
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

  it("hex board shows the first-letter overlay only for Set 19 Hyperpop Reroll", () => {
    const focus: DecideResult = { action: "HOLD", reasons: [], eclipse: true, traits: [] };
    const spots: PlacementNotes = { notes: [], bad: {} };
    const hexPortraits = (html: string): string[] =>
      html.match(/<div[^>]*class="hex-portrait[^"]*"[^>]*>[\s\S]*?<\/div>/g) || [];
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
      return hexPortraits(suite.view.page(placed, focus, spots, []));
    };
    const letterOf = (hex: string): string | null => {
      const m = hex.match(/<span class="hex-letter" aria-hidden="true" style="--letter-cqw:(\d+(?:\.\d+)?)">([^<]*)<\/span>/);
      return m
        ? m[2]
        : null;
    };

    // Row-major board order (hexes render by row, then column).
    const placed19: PlacedUnit[] = [
      { id: "leona", pos: [2, 1], stars: 1 },
      { id: "ziggs", pos: [3, 4], stars: 1 }
    ];
    const hyperpop = render("set19", "hyperpop-reroll", placed19);
    assert.equal(hyperpop.length, 2);
    placed19.forEach((p, i) => {
      const name = suite.ctx.UNIT[p.id].name;
      assert.match(hyperpop[i], /hex-portrait--letter/);
      assert.equal(letterOf(hyperpop[i]), suite.view.esc(Array.from(name)[0]), p.id);
    });
    assert.equal(letterOf(hyperpop[0]), "L");
    assert.equal(letterOf(hyperpop[1]), "Z");
    // Sizing is per glyph: wide letters shrink so they stay inside the hex.
    const cqw = (letter: string): number => parseFloat(suite.view.hexLetterCqw(letter, 44, 18.5));
    assert.ok(cqw("W") < cqw("Z"), "wider glyphs get a smaller font so they stay inside the hex");
    assert.ok(cqw("Z") <= 100, "font never exceeds the portrait box");

    for (const strategy of ["ionic", "jhin"]) {
      const hexes = render("set19", strategy, placed19);
      assert.equal(hexes.length, 2, strategy);
      for (const hex of hexes) {
        assert.equal(letterOf(hex), null, strategy);
        assert.doesNotMatch(hex, /hex-portrait--letter|hex-letter/, strategy);
      }
    }

    const set18 = render("set18", "eclipse", [{ id: "kayle", pos: [3, 4], stars: 1 }]);
    assert.equal(set18.length, 1);
    assert.equal(letterOf(set18[0]), null);
    assert.doesNotMatch(set18[0], /hex-portrait--letter|hex-letter/);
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
