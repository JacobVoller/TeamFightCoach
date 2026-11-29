import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";

class ViewSuite {
  ctx: CoachVm;
  view: CoachVm["coachView"];

  constructor(ctx: CoachVm) {
    this.ctx = ctx;
    this.view = ctx.coachView;
    ctx.coach.state.defaultState();
    ctx.coach.sets.applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const st = Object.assign(ctx.coach.state.defaultState(), { set: "set18", strategy: "eclipse" });
    ctx.coach.sets.applyActiveFromState({ set: "set18", strategy: "eclipse" });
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
    suite.ctx.coach.sets.applyActiveFromState({ set: "set19", strategy: "default" });
    const ziggs = suite.ctx.UNIT.ziggs;
    assert.ok(ziggs && ziggs.fallback);
    const html = suite.view.unitPortrait(ziggs, 32);
    assert.match(html, /unit-mono/);
    assert.match(html, />Z</);
    assert.doesNotMatch(html, /units\.png/);
    suite.ctx.coach.sets.applyActiveFromState({ set: "set18", strategy: "eclipse" });
  });

  it("unitPortrait uses Set 18 sprite sheet for Xayah (not monogram)", () => {
    suite.ctx.coach.sets.applyActiveFromState({ set: "set18", strategy: "eclipse" });
    const xayah = suite.ctx.UNIT.xayah;
    assert.ok(xayah);
    assert.equal(xayah.fallback, undefined);
    const html = suite.view.unitPortrait(xayah, 72, true);
    assert.match(html, /units\.png/);
    assert.doesNotMatch(html, /unit-mono/);
  });

  it("sprite / unitIcon / compIcon / itemIcon emit background CSS", () => {
    const fixed = suite.view.sprite("unit", 0, 32, "Kayle");
    assert.match(fixed, /class="sprite"/);
    assert.match(fixed, /background-image/);
    assert.match(fixed, /32px/);
    const fluid = suite.view.unitIcon(0, 40, "Kayle", true);
    assert.match(fluid, /aspect-ratio:1/);
    assert.match(suite.view.compIcon(0, 22, "Bow"), /sprite/);
    assert.match(suite.view.itemIcon(0, 28, "Rageblade"), /sprite/);
  });

  it("compMark / emblemMark / heldIcon cover mark and sprite paths", () => {
    const withSprite = suite.ctx.COMPS.find((c) => c.sprite != null)!;
    assert.match(suite.view.compMark(withSprite, 24), /sprite|comp-mark/);
    assert.equal(suite.view.compMark(null, 24), "");
    const noSprite = Object.assign({}, withSprite, { sprite: null, mark: "XX", full: "Full Name" });
    assert.match(suite.view.compMark(noSprite, 24), /comp-mark/);
    assert.match(suite.view.compMark(noSprite, 24, true), /aspect-ratio/);

    const emblem = suite.ctx.ITEM.lunar;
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
    const html = suite.view.richLine("Play Kayle, Leona, and Varus", 22, true);
    assert.match(html, /richline/);
    assert.match(html, /Kayle/);
    assert.match(html, /class="own"|class="miss"/);
    const hold = suite.view.richLine("HOLD Spatula + Tear of the Goddess → Lunar Emblem", null);
    assert.match(hold, /tok/);
  });

  it("holdRecipeIcons / needPairIcons / entityIconOnly", () => {
    const hold = suite.view.holdRecipeIcons("Spatula + Tear of the Goddess → Lunar Emblem", 22);
    assert.ok(hold);
    assert.match(hold, /\+/);
    assert.equal(suite.view.holdRecipeIcons("only one entity Kayle", 22), null);

    const need = suite.view.needPairIcons("Complete: Giant's Belt; Pick: Tear of the Goddess → Chain Vest", null);
    assert.ok(need);
    assert.match(need, /Complete:/);
    assert.match(need, /Pick:/);
    assert.equal(suite.view.needPairIcons("not a need line", 22), null);
    assert.ok(suite.view.needPairIcons("Complete: Giant's Belt", 22));

    assert.match(
      suite.view.entityIconOnly({ kind: "comp", id: "bow", label: "Bow" }, 18),
      /tok/
    );
    assert.match(
      suite.view.entityIconOnly({ kind: "item", id: "rb", label: "Rageblade" }, 18),
      /tok/
    );
  });

  it("actionRichLine emphasizes verbs and HOLD/NEED icon recipes", () => {
    assert.match(suite.view.actionRichLine("ROLL for Kayle", 22, "tempo"), /<strong>ROLL<\/strong>/);
    assert.match(suite.view.actionRichLine("ROLL for Kayle", 22, "tempo"), /rl-why/);
    const hold = suite.view.actionRichLine(
      "HOLD Spatula + Tear of the Goddess → Lunar Emblem",
      22,
      null
    );
    assert.match(hold, /HOLD/);
    const need = suite.view.actionRichLine(
      "NEED Complete: Giant's Belt; Pick: Tear of the Goddess",
      22,
      null
    );
    assert.match(need, /NEED/);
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

    const g = suite.view.hexGeom();
    assert.equal(g.cols, 7);
    assert.equal(g.rows, 4);
    assert.ok(g.ctr(0, 0)[0] > 0);
    assert.match(g.hex(10, 10, 5), /,/);

    const board = suite.view.renderHexBoard(
      [{ id: "kayle", pos: [3, 6], stars: 2 }],
      { kayle: true }
    );
    assert.match(board, /hex-board/);
    assert.match(board, /kayle|Kayle/i);

    suite.ctx.coachApp!.recipe = "kayle-rb";
    assert.match(suite.view.renderRanks(), /ranks/);
    assert.match(suite.view.renderCraftGrid(), /craft-grid/);
  });

  it("page renders main chrome with actions and focus tone", () => {
    const html = suite.view.page(
      [{ id: "kayle", pos: [3, 6], stars: 2 }],
      { action: "ROLL", reasons: ["ROLL for Kayle"], eclipse: true, traits: [] },
      { notes: [], bad: {} },
      [{ text: "ROLL for Kayle", craft: null, place: null, move: null, why: "econ" }]
    );
    assert.match(html, /ROLL|Kayle|Gold|HP/i);
    assert.match(html, /set-select|strategy-select/);
  });
});
