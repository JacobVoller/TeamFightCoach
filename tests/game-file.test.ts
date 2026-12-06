import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadCoach } from "./harness";
import {
  applyGameFile,
  loadGameCase,
  loadGameCaseText,
  parseGameFile,
} from "./game-file";

const ctx = loadCoach();

describe("game-file regression harness", () => {
  it("parses header and action lines", () => {
    const parsed = parseGameFile(loadGameCaseText("hyperpop-tg-bench"));
    assert.equal(parsed.set, "set19");
    assert.equal(parsed.strategy, "hyperpop-reroll");
    assert.ok(parsed
      .actions
      .length >= 5);
    const verbs = parsed
      .actions
      .filter((a) => a.kind === "tokens")
      .map((a) => (a.kind === "tokens"
        ? a.tokens[0]
        : ""));
    assert.ok(verbs.includes("set-star"));
    assert.ok(verbs.includes("to-bench"));
  });

  it("applyGameFile loads hyperpop-tg-bench and suggestedActions runs", () => {
    const file = loadGameCase("hyperpop-tg-bench");
    const st = applyGameFile(ctx, file);

    assert.equal(st.set, "set19");
    assert.equal(st.strategy, "hyperpop-reroll");
    assert.equal(st
      .stars
      .ziggs, 2);
    assert.equal(st
      .comps
      .sword, 1);
    assert.equal(st.level, "5");
    assert.equal(st.gold, "30");
    assert.ok(st.loot.some((e) => e.kind === "item" && e.id === "tg"));

    const focus = ctx
      .coach
      .sets
      .decide(st);
    const built = ctx
      .coach
      .sets
      .suggestBuilds(st, ctx.coach.state.eclOf(st));
    const spots = ctx
      .coach
      .sets
      .placementNotes(st.placed, st);
    const mistakes = ctx
      .coach
      .sets
      .itemNotes(st);
    const actions = ctx
      .coach
      .sets
      .suggestedActions(st, focus, spots, mistakes, built);
    assert.ok(Array.isArray(actions));
    actions.forEach((a) => {
      assert.equal(typeof a.text, "string");
    });
  });

  it("Archangel's on Ziggs does not MOVE to Seraphine before Kobuko", () => {
    const st = applyGameFile(ctx, loadGameCase("hyperpop-ziggs-sera-item-flip"));
    assert.ok((st
      .gear
      .ziggs || []).some((e) => e && e.kind === "item" && e.id === "arch"));
    assert.equal(st
      .stars
      .kobuko || 0, 0);
    const mistakes = ctx
      .coach
      .sets
      .itemNotes(st);
    const flip = mistakes.find((n) => {
      const t = typeof n === "string"
        ? n
        : String((n as { text?: string }).text || "");
      const mv = typeof n === "object" && n && (n as { move?: { item?: string; from?: string; to?: string } }).move;
      return /Archangel|MOVE.*Ziggs.*Seraphine/i.test(t)
        || !!(mv && mv.item === "arch" && mv.from === "ziggs" && mv.to === "seraphine");
    });
    assert.equal(flip, undefined, JSON.stringify(flip));

    const focus = ctx
      .coach
      .sets
      .decide(st);
    const built = ctx
      .coach
      .sets
      .suggestBuilds(st, ctx.coach.state.eclOf(st));
    const actions = ctx
      .coach
      .sets
      .suggestedActions(
      st, focus, ctx.coach.sets.placementNotes(st.placed, st), mistakes, built
    );
    const bad = actions
      .map((a) => a.text)
      .find((t) => /MOVE.*Archangel.*Seraphine|MOVE.*Ziggs.*Seraphine/i.test(t));
    assert.equal(bad, undefined, bad || "no Ziggs→Seraphine Archangel MOVE");
  });

  it("vest parked on Ziggs does not flip to Seraphine", () => {
    const st = applyGameFile(ctx, loadGameCase("hyperpop-vest-ziggs-seraphine-flip"));
    assert.ok(
      (st
        .gear
        .ziggs || []).some((e) => e && e.kind === "comp" && e.id === "vest"),
      "fixture has vest on Ziggs"
    );
    const built = ctx
      .coach
      .sets
      .suggestBuilds(st, ctx.coach.state.eclOf(st));
    assert.equal(
      (built.places || []).some((p) => p.comp === "vest" && p.unit === "seraphine"),
      false,
      "must not PLACE vest on Seraphine"
    );
    const strat = (ctx as unknown as {
      set19HyperpopRerollStrategy: { bestHolder: (c: string, s: CoachState, e: null, slots: null) => string | null };
    }).set19HyperpopRerollStrategy;
    assert.equal(strat.bestHolder("vest", st, null, null), "ziggs");

    const focus = ctx
      .coach
      .sets
      .decide(st);
    const actions = ctx
      .coach
      .sets
      .suggestedActions(
      st,
      focus,
      ctx.coach.sets.placementNotes(st.placed, st),
      ctx.coach.sets.itemNotes(st),
      built
    );
    const flip = actions
      .map((a) => a.text)
      .find((t) => /PLACE.*Chain Vest.*Seraphine|MOVE.*Chain Vest.*Seraphine/i.test(t));
    assert.equal(flip, undefined, flip || "no vest→Seraphine action");
  });

  it("1★ Ziggs + random Swain: first craft banks on Ziggs for Kobuko unlock", () => {
    const st = applyGameFile(ctx, loadGameCase("hyperpop-1star-ziggs-before-swain"));
    assert.equal(st
      .stars
      .ziggs, 1);
    assert.equal(st
      .stars
      .swain, 1);
    assert.equal(st
      .comps
      .vest, 1);
    assert.equal(st
      .comps
      .tear, 1);

    const built = ctx
      .coach
      .sets
      .suggestBuilds(st, ctx.coach.state.eclOf(st));
    assert.ok(built
      .builds
      .length);
    assert.equal(built.builds[0].unit, "ziggs");
    assert.match(String(built.builds[0].note || ""), /Kobuko unlock/i);

    const focus = ctx
      .coach
      .sets
      .decide(st);
    const actions = ctx
      .coach
      .sets
      .suggestedActions(
      st,
      focus,
      ctx.coach.sets.placementNotes(st.placed, st),
      ctx.coach.sets.itemNotes(st),
      built
    );
    const craft = actions
      .map((a) => a.text)
      .find((t) => /^COMBINE\b|^PLACE\b/i.test(t));
    assert.ok(craft, "expected a COMBINE/PLACE action");
    assert.match(craft!, /Ziggs/i);
    assert.equal(/Swain/i.test(craft!), false);
  });

  it("Rageblade on Tristana moves to Ziggs once and does not bounce back", () => {
    const st = applyGameFile(ctx, loadGameCase("hyperpop-ziggs-trist-rb-flip"));
    st.reforger = "2";
    assert.ok((st
      .gear
      .tristana || []).some((e) => e && e.kind === "item" && e.id === "rb"));
    assert.ok((st
      .gear
      .ziggs || []).some((e) => e && e.kind === "item" && e.id === "flail"));

    const notes = ctx
      .coach
      .sets
      .itemNotes(st);
    const rbMove = notes.find((n) => {
      const mv = typeof n === "object" && n && (n as { move?: { item?: string; from?: string; to?: string } }).move;
      return !!(mv && mv.item === "rb" && mv.from === "tristana" && mv.to === "ziggs");
    });
    assert.ok(rbMove, "expected one-way MOVE Rageblade Tristana→Ziggs");

    const after = JSON.parse(JSON.stringify(st)) as CoachState;
    after
      .gear
      .ziggs = [
      { kind: "item", id: "flail" },
      { kind: "item", id: "rb" },
      null
    ];
    after
      .gear
      .tristana = [{ kind: "item", id: "artifact" }, null, null];
    const again = ctx
      .coach
      .sets
      .itemNotes(after);
    const ziggsTristMoves = again.filter((n) => {
      const mv = typeof n === "object" && n
        ? (n as { move?: { item?: string; from?: string; to?: string } }).move
        : null;
      if (!mv || !mv.from || !mv.to)
        return false;

      const pair = [mv.from, mv.to]
        .sort()
        .join("-");
      return pair === "tristana-ziggs";
    });
    assert.equal(ziggsTristMoves.length, 0, JSON.stringify(ziggsTristMoves));
  });

  it("two Ziggs BiS on Tristana both move onto Ziggs in one pass (no Lulu parking)", () => {
    const st = applyGameFile(ctx, loadGameCase("hyperpop-ziggs-trist-rb-flip"));
    st.reforger = "2";
    st
      .gear
      .ziggs = [{ kind: "item", id: "flail" }, null, null];
    st
      .gear
      .tristana = [
      { kind: "item", id: "rb" },
      { kind: "item", id: "jg" },
      { kind: "item", id: "artifact" }
    ];
    const texts = ctx
      .coach
      .sets
      .itemNotes(st)
      .map((n) => (typeof n === "string"
      ? n
      : n.text));
    assert.ok(texts.some((t) => /MOVE.*Rageblade.*Tristana.*Ziggs/i.test(t)));
    assert.ok(texts.some((t) => /MOVE.*Jeweled.*Tristana.*Ziggs/i.test(t)), texts.join(" | "));
    assert.equal(
      texts.find((t) => /MOVE.*Jeweled.*Tristana.*Lulu/i.test(t)),
      undefined,
      "JG must not park on Lulu while Ziggs still has a free slot"
    );
  });
});