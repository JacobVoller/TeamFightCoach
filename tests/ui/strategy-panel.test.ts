import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../harness";
import { GuidanceFixtures } from "../guidance-fixtures";
import { StrategyPanelDom, type PanelItem } from "../strategy-panel-dom";

/**
 * The STRATEGY callout: GUIDANCE (icon rows), numbered PLAY, Unlock bullets, then the strategy's own lines.
 * Rendered through the real `coachView.page`.
 */
describe("STRATEGY panel (GUIDANCE / PLAY / Unlock)", () => {
  let ctx: CoachVm;
  let fx: GuidanceFixtures;
  let dom: StrategyPanelDom;

  function strategyList(s: CoachState): PanelItem[] {
    return dom.strategyItems(dom.page(s));
  }

  function pick(list: PanelItem[], re: RegExp): PanelItem {
    const hit = list.filter((i) => re.test(lead(i)))[0];
    assert.ok(hit, `no ${re} in ${list
      .map(lead)
      .join(" | ")}`);
    return hit;
  }

  function lead(item: PanelItem): string {
    return dom.text(item.own);
  }

  before(() => {
    ctx = loadCoach();
    fx = new GuidanceFixtures(ctx);
    dom = new StrategyPanelDom(ctx, fx);
  });

  it("Hyperpop screenshot state: GUIDANCE, PLAY (numbered), Unlock Teemo, then STRATEGY lines", () => {
    const list = strategyList(fx.hyperpop());
    const heads = list.map(lead);
    assert.match(heads[0], /^GUIDANCE/);
    const play = heads.findIndex((h) => /^PLAY/.test(h));
    const hold = heads.findIndex((h) => /^HOLD/.test(h));
    assert.ok(hold > 0 && play > hold, heads.join(" | "));
    assert.match(heads[play + 1], /^Unlock Teemo with 900 Hype for Hyperpop 5/);
    assert.ok(heads.findIndex((h) => /^STRATEGY/.test(h)) > play + 1, heads.join(" | "));
    assert.ok(heads.some((h) => /Lock Hyperpop by 4-1/.test(h)));
  });

  it("GUIDANCE: a Components row (<= 5 icons) and an Items row (exactly 10 icons), icons only, tooltips carry the names", () => {
    const guide = strategyList(fx.hyperpop())[0];
    assert.equal(guide
      .sub
      .length, 2);
    const [comps, items] = guide.sub;
    assert.match(dom.text(comps.own), /^Components \u2014\s*$/);
    assert.match(dom.text(items.own), /^Items \u2014\s*$/);
    assert.ok(dom
      .icons(comps.own)
      .length >= 1 && dom
      .icons(comps.own)
      .length <= 5);
    assert.equal(dom
      .icons(items.own)
      .length, 10);
    const names = dom.icons(items.own);
    assert.equal(new Set(names).size, 10);
    assert.equal(names[0], ctx
      .ITEM
      .flail
      .name);
    const belt = ctx.COMPS.filter((c) => c.id === "belt")[0];
    assert.equal(dom.icons(comps.own)[0], belt.full || belt.name);
    assert.ok(!/<button/.test(guide.html), "GUIDANCE is never clickable");
  });

  it("GUIDANCE rows carry no unit / item / component names as visible text", () => {
    const guide = strategyList(fx.hyperpop())[0];
    const visible = dom.text(guide.html);
    Object
      .keys(ctx.ITEM)
      .forEach((id) => {
      assert.ok(visible.indexOf(ctx.ITEM[id].name) < 0, ctx.ITEM[id].name);
    });
  });

  it("PLAY is a nested numbered list with ownership tints: owned names are .own, missing .miss", () => {
    const play = pick(strategyList(fx.hyperpop()), /^PLAY/);
    assert.match(play.html, /<ol class="action-list action-list--numbered">/);
    assert.equal(play.listTag, "ol");
    assert.equal(play
      .sub
      .length, 2);
    assert.match(dom.text(play.sub[0].own), /^Swain: Frontman 2 is Kobuko \+ Swain$/);
    assert.match(dom.text(play.sub[1].own), /^Garen: Choreographer 2 is Lulu \+ Garen \(Synthwave\)$/);
    assert.match(play.sub[0].own, /<strong class="miss">Swain<\/strong>/);
    assert.match(play.sub[1].own, /<strong class="miss">Garen<\/strong>/);
    const owned = fx.hyperpop();
    owned
      .stars
      .swain = 1;
    const again = pick(strategyList(owned), /^PLAY/);
    assert.match(again.sub[0].own, /<strong class="own">Swain<\/strong>/);
  });

  it("Unlock is a plain top-level bullet with a tinted unit name; owning the unit removes it (bench or board)", () => {
    const unlock = pick(strategyList(fx.hyperpop()), /^Unlock Teemo/);
    assert.equal(unlock
      .sub
      .length, 0);
    assert.match(unlock.own, /<strong>Unlock<\/strong>/);
    assert.match(unlock.own, /<strong class="miss">Teemo<\/strong>/);
    assert.ok(!/<button/.test(unlock.html));
    const bench = fx.hyperpop();
    bench
      .stars
      .teemo = 1;
    assert.ok(!strategyList(bench).some((i) => /^Unlock Teemo/.test(lead(i))));
    const board = fx.hyperpop();
    board
      .stars
      .teemo = 1;
    board.placed = board
      .placed
      .concat([{ id: "teemo", pos: [3, 1], stars: 1 }]);
    assert.ok(!strategyList(board).some((i) => /^Unlock Teemo/.test(lead(i))));
  });

  it("the Items icons follow the live state when the page is re-rendered", () => {
    const before = dom.icons(strategyList(fx.hyperpop())[0].sub[1].own);
    const after = dom.icons(strategyList(fx.hyperpop({ comps: { tear: 1, belt: 1 } }))[0].sub[1].own);
    assert.notDeepEqual(after, before);
    assert.equal(after[7], ctx
      .ITEM
      .visage
      .name, "craftable Visage moved to the end of the first eight");
    assert.equal(dom.icons(strategyList(fx.hyperpop())[0].sub[1].own).join("|"), before.join("|"));
  });

  it("the ACTIONS and ORDER callouts never contain GUIDANCE / PLAY / Unlock rows", () => {
    const html = dom.page(fx.hyperpop());
    const outside = html
      .split('data-id="strategy"')[0];
    assert.ok(!/<strong>GUIDANCE<\/strong>/.test(outside));
    assert.ok(!/<strong>PLAY<\/strong>/.test(outside));
    assert.ok(!/<strong>Unlock<\/strong>/.test(outside));
  });

  it("Eclipse (set 18) and Jhin (set 19) share the same panel shape", () => {
    const jhin = strategyList(fx.jhinEarly());
    assert.match(lead(jhin[0]), /^GUIDANCE/);
    assert.equal(dom
      .icons(jhin[0].sub[1].own)
      .length, 10);
    assert.equal(dom
      .icons(jhin[0].sub[0].own)
      .length, 5, "Jhin: gloves, bow, sword, vest, cloak");
    const jhinPlay = pick(jhin, /^PLAY/);
    assert.equal(jhinPlay
      .sub
      .length, 1);
    const eclipse = strategyList(fx.state("set18", fx.strategyIds("set18")[0]));
    assert.match(lead(eclipse[0]), /^GUIDANCE/);
    assert.equal(dom
      .icons(eclipse[0].sub[1].own)
      .length, 10);
  });

  it("every registered strategy renders GUIDANCE first with exactly Components + Items rows (default and mid-game state)", () => {
    ["set18", "set19"].forEach((setId) => {
      fx
        .strategyIds(setId)
        .forEach((stratId) => {
        [fx.state(setId, stratId), fx.state(setId, stratId, { stage: "4-1", level: "8", gold: "50" })].forEach((s) => {
          const list = strategyList(s);
          const label = `${setId}/${stratId}`;
          assert.match(lead(list[0]), /^GUIDANCE/, label);
          assert.equal(list[0]
            .sub
            .length, 2, label);
          assert.equal(list[0].listTag, "ul", label);
          assert.ok(dom
            .icons(list[0].sub[0].own)
            .length <= 5, label);
          assert.equal(dom
            .icons(list[0].sub[1].own)
            .length, 10, label);
          assert.equal(list
            .filter((i) => /^GUIDANCE/.test(lead(i)))
            .length, 1, label);
        });
      });
    });
  });

  it("Eclipse level 6 board: PLAY lists Diana level 7, Aphelios level 8, Amumu level 8 as numbered sub-items", () => {
    const s = fx.state("set18", "eclipse", { stage: "3-2", level: "6", stars: { kayle: 3, sejuani: 3, leona: 3, shen: 3, varus: 3 } });
    const play = pick(strategyList(s), /^PLAY/);
    assert.deepEqual(play.sub.map((i) => dom.text(i.own)), ["Diana: level 7", "Aphelios: level 8", "Amumu: level 8"]);
    assert.equal(play.listTag, "ol");
  });

  it("Teemo (set 18) renders the Morgana PLAY entry (level 7: Morgana and Sentinel for Invoker 3)", () => {
    const plays = strategyList(fx.state("set18", "teemo", { stage: "4-1", level: "7", stars: { teemo18: 2, alistar: 2 } }))
      .filter((i) => /^PLAY/.test(lead(i)))
      .map((i) => i
        .sub
        .map((e) => dom.text(e.own))
        .join(" | "));
    assert.ok(plays.some((p) => /Morgana/.test(p)), plays.join(" || "));
  });

  it("Ionic: Unlock Tibbers shows until Tibbers is owned (board or bench)", () => {
    const open = fx.state("set19", "ionic", { stage: "3-2", level: "7" });
    assert.ok(strategyList(open).some((i) => /^Unlock Tibbers with a 2\u2605 Annie holding 1 item/.test(lead(i))));
    const bench = fx.state("set19", "ionic", { stage: "3-2", level: "7", stars: { tibbers: 1 } });
    assert.ok(!strategyList(bench).some((i) => /^Unlock Tibbers/.test(lead(i))));
    const board = fx.state("set19", "ionic", {
      stage: "3-2",
      level: "7",
      stars: { tibbers: 1 },
      placed: [{ id: "tibbers", pos: [0, 3], stars: 1 }]
    });
    assert.ok(!strategyList(board).some((i) => /^Unlock Tibbers/.test(lead(i))));
  });

  it("a PLAY panel with 5, 4 and 3 entries numbers every sub-bullet", () => {
    [5, 4, 3].forEach((n) => {
      const entries = ["swain", "garen", "lulu", "teemo", "ziggs"]
        .slice(0, n)
        .map((u, i) => ({ unit: u, reason: `r${i}` }));
      const html = ctx
        .coachView
        .actionRichLine(ctx.guidance.encodePlay(entries), 18, null);
      const parsed = dom.parseList(`<ol>${`<li>${  html  }</li>`}</ol>`)[0];
      assert.equal(parsed.listTag, "ol");
      assert.equal(parsed
        .sub
        .length, n);
      assert.match(html, /<ol class="action-list action-list--numbered">/);
    });
  });
});
