import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/**
 * Hyperpop keeps a 50-gold interest floor: every gold-spending LEVEL / ROLL line states whether the
 * spend stays at 50+ or drops below it (with the gold left). Silent when INTEREST DISABLED.
 */

type LevelingPolicy = {
  buyXpLine: (st: CoachState, target: number, opts?: BuyXpOpts) => string | null;
  rollUntilLine: (unitName: string, floor: number, gold: number, interestOff?: boolean) => string | null;
};

type ReasonVm = {
  inferReasonFromSuggested: (a: SuggestedAction, kind: string) => { reasonCode: string; params: Record<string, unknown> };
  formatRecommendedActionText: (a: { kind: string; reasonCode: string; params: Record<string, unknown> }) => string;
};

describe("set19-hyperpop-gold-floor", () => {
  let ctx: CoachVm;
  let leveling: LevelingPolicy;
  let state: CoachVm["coach"]["state"];
  let sets: CoachVm["coach"]["sets"];

  before(() => {
    ctx = loadCoach();
    leveling = (ctx as unknown as { hyperpopLevelingPolicy: LevelingPolicy }).hyperpopLevelingPolicy;
    state = ctx
      .coach
      .state;
    sets = ctx
      .coach
      .sets;
  });

  function st(over?: Partial<CoachState>): CoachState {
    sets.applyActiveFromState({ set: "set19", strategy: "hyperpop-reroll" });
    const next = Object.assign({}, state.defaultState(), { set: "set19", strategy: "hyperpop-reroll" }, over);
    next.stars = Object.assign(state.emptyStars(), (over && over.stars) || {});
    next.extras = state.emptyExtras();
    next.comps = state.emptyComps();
    next.gear = state.emptyGear();
    return next;
  }

  /** Level 5 → 6 at 0 XP costs 20 gold. */
  function levelTo6(gold: number, over?: Partial<CoachState>): string {
    return String(leveling.buyXpLine(st(Object.assign({ level: "5", xp: "0", gold: String(gold) }, over)), 6) || "");
  }

  it("above 50: stays above 50 and shows the gold left", () => {
    assert.equal(levelTo6(80), "LEVEL to 6 now (20 gold), do not roll — stays above 50 (leaves 60 gold)");
  });

  it("exactly 50 left: stays at 50", () => {
    assert.equal(levelTo6(70), "LEVEL to 6 now (20 gold), do not roll — stays at 50 (leaves 50 gold)");
  });

  it("drops below 50: says so with the gold left", () => {
    assert.equal(levelTo6(60), "LEVEL to 6 now (20 gold), do not roll — drops you below 50 (leaves 40 gold)");
    // Exactly 50 before the buy still drops below once the level is paid for.
    assert.equal(levelTo6(50), "LEVEL to 6 now (20 gold), do not roll — drops you below 50 (leaves 30 gold)");
  });

  it("already below 50 before the buy: says already below, not 'drops'", () => {
    assert.equal(levelTo6(30), "LEVEL to 6 now (20 gold), do not roll — already below 50 (leaves 10 gold)");
    assert.equal(levelTo6(20), "LEVEL to 6 now (20 gold), do not roll — already below 50 (leaves 0 gold)");
  });

  it("interest disabled: the floor is irrelevant, no floor note", () => {
    const line = levelTo6(60, { interestDisabled: true });
    assert.equal(line, "LEVEL to 6 now (20 gold), do not roll — spend everything to level");
    assert.doesNotMatch(line, /below 50|stays/);
  });

  it("slam (low HP / all-in) keeps spend-everything and still reports the floor", () => {
    const line = String(leveling.buyXpLine(st({ level: "5", xp: "0", gold: "60" }), 6, { spendAll: true }) || "");
    assert.equal(line, "LEVEL to 6 now (20 gold), do not roll — spend everything to level — drops you below 50 (leaves 40 gold)");
  });

  it("partial buy keeps its explicit 50-gold stop (no extra note)", () => {
    const line = String(leveling.buyXpLine(st({ level: "7", xp: "0", gold: "55" }), 8) || "");
    assert.match(line, /^BUY XP to level 8 \(60 gold\)\. Do not roll — only buy XP down to 50 gold$/);
  });

  it("decide(): deadline LEVEL carries the note and is routed to ACTIONS", () => {
    const stars = { ziggs: 3, kobuko: 3, lulu: 3 };
    const focus = sets.decide(st({ level: "5", xp: "0", gold: "60", stage: "4-1", stars }));
    assert.equal(focus.action, "LEVEL");
    const line = (focus.reasons || []).find((r) => /^LEVEL to 6 now/.test(r)) || "";
    assert.equal(line, "LEVEL to 6 now (20 gold), do not roll — drops you below 50 (leaves 40 gold)");
    assert.equal(ctx.coachView.actionSection(line), "actions");
  });

  it("suggestedActions keeps the priced LEVEL line first in ACTIONS (hp bucket routing)", () => {
    const s = st({ level: "5", xp: "0", gold: "60", stage: "4-1", stars: { ziggs: 3, kobuko: 3, lulu: 3 } });
    const focus = sets.decide(s);
    const actions = sets.suggestedActions(s, focus, { notes: [] } as unknown as PlacementNotes, [], { builds: [], places: [] } as unknown as SuggestBuildsResult);
    const texts = actions.map((a) => a.text);
    const iLevel = texts.findIndex((t) => /^LEVEL to 6 now \(20 gold\), do not roll — drops you below 50/.test(t));
    const iPlay = texts.findIndex((t) => /^PLAY\n- swain: Frontman 2 is Kobuko \+ Swain/.test(t));
    assert.ok(iLevel >= 0 && iPlay >= 0, texts.join(" | "));
    assert.ok(iLevel < iPlay, `LEVEL stays ahead of econ tips: ${texts.join(" | ")}`);
  });

  it("decide(): interest disabled LEVEL has no floor note", () => {
    const stars = { ziggs: 3, kobuko: 3, lulu: 3 };
    const focus = sets.decide(st({ level: "5", xp: "0", gold: "60", stage: "4-1", stars, interestDisabled: true }));
    const line = (focus.reasons || []).find((r) => /^LEVEL to 6 now/.test(r)) || "";
    assert.equal(line, "LEVEL to 6 now (20 gold), do not roll — spend everything to level");
  });

  it("ROLL lines name the floor: until 50 is already explicit, below 50 and spend-all say so", () => {
    assert.equal(leveling.rollUntilLine("Ziggs 3", 50, 62), "ROLL for Ziggs 3 until 50 gold");
    assert.equal(
      leveling.rollUntilLine("Ziggs 3", 30, 62),
      "ROLL for Ziggs 3 until 30 gold — drops you below 50 (leaves ~30 gold)"
    );
    assert.equal(
      leveling.rollUntilLine("Ziggs 3", 0, 62),
      "ROLL for Ziggs 3. Spend all gold — drops you below 50 (leaves 0 gold)"
    );
    assert.equal(
      leveling.rollUntilLine("Ziggs 3", 0, 40),
      "ROLL for Ziggs 3. Spend all gold — already below 50 (leaves 0 gold)"
    );
    assert.equal(leveling.rollUntilLine("Ziggs 3", 0, 62, true), "ROLL for Ziggs 3. Spend all gold");
  });

  it("UI structured round-trip (reason code ⇄ text) preserves the note", () => {
    const vm = ctx as unknown as ReasonVm;
    const lines: Array<[string, string, string]> = [
      ["LEVEL to 6 now (20 gold), do not roll — stays above 50 (leaves 60 gold)", "level", "level.now_cost"],
      ["LEVEL to 6 now (20 gold), do not roll — stays at 50 (leaves 50 gold)", "level", "level.now_cost"],
      ["LEVEL to 6 now (20 gold), do not roll — drops you below 50 (leaves 40 gold)", "level", "level.now_cost"],
      ["LEVEL to 6 now (20 gold), do not roll — already below 50 (leaves 10 gold)", "level", "level.now_cost"],
      ["LEVEL to 6 now (20 gold), do not roll — spend everything to level", "level", "level.now_cost"],
      ["LEVEL to 6 now (20 gold), do not roll — spend everything to level — drops you below 50 (leaves 40 gold)", "level", "level.now_cost"],
      ["BUY XP to level 8 (60 gold). Do not roll — only buy XP down to 50 gold", "buyXp", "buy_xp"],
      ["ROLL for Ziggs 3 until 30 gold — drops you below 50 (leaves ~30 gold)", "roll", "roll.until"],
      ["ROLL for Ziggs 3. Spend all gold — already below 50 (leaves 0 gold)", "roll", "roll.spend_all"]
    ];
    lines.forEach(([text, kind, code]) => {
      const r = vm.inferReasonFromSuggested({ text: text }, kind);
      assert.equal(r.reasonCode, code, text);
      assert.equal(vm.formatRecommendedActionText({ kind: kind, reasonCode: r.reasonCode, params: r.params }), text);
    });
  });
});
