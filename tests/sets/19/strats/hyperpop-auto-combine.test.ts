import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { loadCoach, type CoachVm } from "../../../harness";

/**
 * Auto-combine guard for Set 19 component PLACE / MOVE advice (req/set19-jhin.md "Auto-combine rule",
 * req/strategy-template.md §5). Two components on one unit merge into whatever item they make, so a component is
 * never advised onto a unit that already wears (or is being advised) a component that makes an unintended item.
 *
 * Screenshot bug: Hyperpop, stage 2-1, level 4, gold 0, Reforger 0, Kobuko wearing one component and a Tear of the
 * Goddess on the bench -> ACTIONS said "PLACE Tear of the Goddess on Kobuko (for Spirit Visage)".
 */

type Gear = Record<string, Array<{ kind: "comp" | "item"; id: string } | null>>;
type Consts = { BIS: Record<string, string[]> };

const COMPS = ["sword", "bow", "rod", "tear", "vest", "cloak", "belt", "gloves"];

describe("set19-auto-combine", () => {
  let ctx: CoachVm & { hyperpopRerollConstants: Consts };
  let sets: CoachVm["coach"]["sets"];
  let state: CoachVm["coach"]["state"];
  let strategyId = "hyperpop-reroll";

  function activate(): void {
    sets.applyActiveFromState({ set: "set19", strategy: strategyId });
  }

  function st(over?: Partial<CoachState>): CoachState {
    state.defaultState();
    activate();
    const next = Object.assign({}, state.defaultState(), { set: "set19", strategy: strategyId }, over);
    activate();
    next.stars = Object.assign(state.emptyStars(), (over && over.stars) || {});
    next.extras = state.emptyExtras();
    if (over && over.comps)
      next.comps = Object.assign(state.emptyComps(), over.comps);

    next.gear = Object.assign(state.emptyGear(), (over && over.gear) || {});
    if (over && over.reforger != null)
      next.reforger = String(over.reforger);

    return next;
  }

  function actionsFor(s: CoachState): SuggestedAction[] {
    activate();
    sets.applyActiveFromState(s);
    const focus = sets.decide(s);
    const spots = sets.placementNotes(s.placed, s);
    const mistakes = sets.itemNotes(s);
    const built = sets.suggestBuilds(s, focus.eclipse);
    return sets.suggestedActions(s, focus, spots, mistakes, built);
  }

  function texts(actions: SuggestedAction[]): string[] {
    return actions
      .map((a) => String(ctx
        .coachView
        .actionLabel(a) || a.text || "").trim())
      .filter(Boolean);
  }

  function section(t: string): string {
    return String(ctx
      .coachView
      .actionSection(t));
  }

  function plain<T>(x: T): T {
    return JSON.parse(JSON.stringify(x)) as T;
  }

  function compName(id: string): string {
    return ctx
      .coach
      .craft
      .compFull(id);
  }

  function made(a: string, b: string): string | null {
    const it = ctx.pairItem(a, b, "set19");
    return it
      ? it.id
      : null;
  }

  function wornComps(s: CoachState, uid: string): string[] {
    return ctx
      .coach
      .gear
      .worn(s, uid)
      .filter((e) => e.kind === "comp")
      .map((e) => e.id);
  }

  /** Stage 2-1, level 4, gold 0, Reforger 0: Ziggs + Kobuko on the board, Kobuko wearing `resident`. */
  function screenshotBoard(resident: string[], bench: CompBag, over?: Partial<CoachState>, extraUnits?: string[]): CoachState {
    const g: Gear = state.emptyGear();
    g.kobuko = [null, null, null];
    resident.forEach((c, i) => { g.kobuko[i] = { kind: "comp", id: c }; });
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    const stars: StarMap = Object.assign(state.emptyStars(), { ziggs: 1, kobuko: 1 });
    const placed: PlacedUnit[] = [
      { id: "kobuko", pos: [0, 3], stars: 1 },
      { id: "ziggs", pos: [3, 0], stars: 1 }
    ];
    (extraUnits || []).forEach((id, i) => {
      stars[id] = 1;
      placed.push({ id: id, pos: [3, 6 - i], stars: 1 });
    });
    return st(Object.assign({
      stage: "2-1",
      level: "4",
      xp: "0",
      gold: "0",
      hp: "100",
      players: "8",
      reforger: "0",
      stars: stars,
      comps: bench,
      gear: g,
      placed: placed
    }, over || {}));
  }

  function placesOf(actions: SuggestedAction[], comp: string): string[] {
    return actions
      .filter((a) => a.place && (a
        .place
        .comp === comp || (a
        .place
        .loot != null)) && /^PLACE /.test(String(a.text)))
      .map((a) => String(a.place!.unit));
  }

  before(() => {
    ctx = loadCoach() as CoachVm & { hyperpopRerollConstants: Consts };
    sets = ctx
      .coach
      .sets;
    state = ctx
      .coach
      .state;
    strategyId = "hyperpop-reroll";
    activate();
  });

  describe("Hyperpop Reroll", () => {
    before(() => {
      strategyId = "hyperpop-reroll";
      activate();
    });

    it("recipe facts used below: Visage = belt + tear; cloak/vest/rod/gloves + tear make other items", () => {
      assert.equal(made("belt", "tear"), "visage");
      ["cloak", "vest", "rod", "gloves", "sword", "bow", "tear"].forEach((c) => {
        const r = made(c, "tear");
        assert.ok(r && r !== "visage", `${c}+tear -> ${r}`);
      });
    });

    it("screenshot: Kobuko wears Negatron Cloak, bench Tear -> no PLACE; HOLD with an auto-combine reason", () => {
      const s = screenshotBoard(["cloak"], { tear: 1 });
      assert.deepEqual(plain(wornComps(s, "kobuko")), ["cloak"]);
      const actions = actionsFor(s);
      const all = texts(actions);
      assert.ok(!all.some((t) => /^PLACE Tear of the Goddess/i.test(t)), `no PLACE Tear: ${all.join(" | ")}`);
      assert.ok(!all.some((t) => /^MOVE .+ off .+ onto /i.test(t)), `no MOVE: ${all.join(" | ")}`);
      const hold = actions.find((a) => /^HOLD Tear of the Goddess on bench/i.test(String(a.text)));
      assert.ok(hold, `expected HOLD Tear on bench: ${all.join(" | ")}`);
      assert.equal(section(String(hold!.text)), "strategy");
      assert.match(String(hold!.why), /Spirit Visage on Kobuko/);
      assert.match(String(hold!.why), /Kobuko holds Negatron Cloak, would auto-combine into Adaptive Helm/);
    });

    it("any resident component other than Giant's Belt blocks a Tear PLACE on Kobuko (7 residents)", () => {
      COMPS
        .filter((c) => c !== "belt")
        .forEach((resident) => {
        const s = screenshotBoard([resident], { tear: 1 });
        const actions = actionsFor(s);
        const all = texts(actions).join(" | ");
        assert.deepEqual(plain(placesOf(actions, "tear").filter((u) => u === "kobuko")), [], `${resident}: ${all}`);
        assert.ok(/HOLD Tear of the Goddess on bench/i.test(all) || /COMBINE .*Tear of the Goddess/i.test(all), `${resident}: ${all}`);
      });
    });

    it("intended pair stays valid: Giant's Belt worn + Tear on bench -> Spirit Visage COMBINE, no HOLD, no PLACE", () => {
      const s = screenshotBoard(["belt"], { tear: 1 });
      const all = texts(actionsFor(s));
      assert.ok(all.some((t) => /^COMBINE .*Spirit Visage.*Kobuko/i.test(t)), all.join(" | "));
      assert.ok(!all.some((t) => /HOLD Tear of the Goddess/i.test(t)), all.join(" | "));
      assert.ok(!all.some((t) => /^PLACE Tear of the Goddess/i.test(t)), all.join(" | "));
    });

    it("intended pair stays valid with the right reason: worn Chain Vest + bench Negatron Cloak -> Gargoyle", () => {
      const s = screenshotBoard(["vest"], { cloak: 1 });
      const all = texts(actionsFor(s));
      assert.ok(
        all.some((t) => /Gargoyle Stoneplate/i.test(t) && /Kobuko/i.test(t) && /^(PLACE|COMBINE)/i.test(t)),
        all.join(" | ")
      );
      assert.ok(!all.some((t) => /HOLD Negatron Cloak/i.test(t)), all.join(" | "));
    });

    it("unit with a completed item and an open slot (no resident comp) still takes the Tear for Spirit Visage", () => {
      const g: Gear = state.emptyGear();
      g.kobuko = [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "warmog" }, null];
      const s = screenshotBoard([], { tear: 1 }, { gear: g });
      const all = texts(actionsFor(s));
      assert.ok(all.some((t) => /^PLACE Tear of the Goddess on Kobuko \(for Spirit Visage\)/i.test(t)), all.join(" | "));
    });

    it("no free slot: nothing is PLACEd on a full Kobuko", () => {
      const g: Gear = state.emptyGear();
      g.kobuko = [{ kind: "item", id: "gargoyle" }, { kind: "item", id: "warmog" }, { kind: "comp", id: "cloak" }];
      const s = screenshotBoard([], { tear: 1 }, { gear: g });
      const actions = actionsFor(s);
      assert.deepEqual(plain(placesOf(actions, "tear").filter((u) => u === "kobuko")), []);
    });

    it("another valid holder is used when Kobuko would mis-combine (Seraphine takes the Tear for Spear of Shojin)", () => {
      const s = screenshotBoard(["cloak"], { tear: 1 }, undefined, ["seraphine"]);
      const actions = actionsFor(s);
      const all = texts(actions).join(" | ");
      const spots = placesOf(actions, "tear");
      assert.ok(!spots.includes("kobuko"), all);
      assert.deepEqual(plain(spots), ["seraphine"], all);
      assert.match(all, /PLACE Tear of the Goddess on Seraphine/);
    });

    it("two bench components never land on one unit together unless intended (same batch)", () => {
      // Kobuko empty; bench Negatron Cloak + Tear: both want Kobuko, but cloak + tear is Adaptive Helm.
      const s = screenshotBoard([], { cloak: 1, tear: 1 });
      const actions = actionsFor(s);
      const all = texts(actions).join(" | ");
      const onKobuko = ["cloak", "tear"].filter((c) => placesOf(actions, c).includes("kobuko"));
      assert.ok(onKobuko.length <= 1, `both comps PLACEd on Kobuko: ${all}`);
      const heldOne = /HOLD (Tear of the Goddess|Negatron Cloak) on bench/i.test(all);
      assert.ok(heldOne && /would auto-combine into Adaptive Helm/.test(all), `the loser is HELD with a reason: ${all}`);
    });

    it("Reforger 0 never produces a MOVE to fix a bad resident; Reforger 1 never MOVEs the Tear onto Kobuko", () => {
      const zero = texts(actionsFor(screenshotBoard(["cloak"], { tear: 1 }, { reforger: "0" })));
      assert.ok(!zero.some((t) => /^MOVE .+ off .+ onto /i.test(t)), zero.join(" | "));
      const one = texts(actionsFor(screenshotBoard(["cloak"], { tear: 1 }, { reforger: "1" })));
      assert.ok(!one.some((t) => /^MOVE Tear of the Goddess .+ onto Kobuko/i.test(t)), one.join(" | "));
      assert.ok(!one.some((t) => /^PLACE Tear of the Goddess on Kobuko/i.test(t)), one.join(" | "));
    });

    it("a Tear already worn elsewhere is never MOVEd onto a Kobuko that wears a clashing component (Reforger 1)", () => {
      const g: Gear = state.emptyGear();
      g.kobuko = [{ kind: "comp", id: "cloak" }, null, null];
      g.tristana = [{ kind: "item", id: "ie" }, { kind: "comp", id: "tear" }, null];
      g.ziggs = [{ kind: "item", id: "rb" }, null, null];
      const s = screenshotBoard([], {}, { gear: g, reforger: "1", stage: "3-3", level: "5" }, ["tristana"]);
      const all = texts(actionsFor(s)).join(" | ");
      assert.ok(!/MOVE Tear of the Goddess off Tristana onto Kobuko/i.test(all), all);
    });

    it("state factory + recommend path reports Kobuko's worn component and gives the same advice", () => {
      const s = screenshotBoard(["cloak"], { tear: 1 });
      const gs = ctx
        .gameStateFactory
        .fromCoachState(s);
      assert.deepEqual(JSON.parse(JSON.stringify(gs
        .gear
        .kobuko)), [{ kind: "comp", id: "cloak" }, null, null]);
      const back = ctx
        .gameStateFactory
        .toCoachState(gs);
      assert.deepEqual(plain(wornComps(back, "kobuko")), ["cloak"]);
      const rec = ctx
        .resolveStrategy("set19", "hyperpop-reroll")
        .recommend(gs);
      const formatted = ctx
        .coachFormatter
        .formatRecommendations(rec)
        .map((a) => String(a.text || ""));
      assert.ok(!formatted.some((t) => /^PLACE Tear of the Goddess on Kobuko/i.test(t)), formatted.join(" | "));
      assert.ok(formatted.some((t) => /HOLD Tear of the Goddess on bench/i.test(t)), formatted.join(" | "));
    });

    it("property sweep: no advised PLACE/MOVE ever creates an unintended auto-combine pair on a unit", () => {
      const bis = ctx
        .hyperpopRerollConstants
        .BIS;
      const benches: string[][] = [];
      for (let i = 0; i < COMPS.length; i++) {
        for (let j = i; j < COMPS.length; j++)
          benches.push([COMPS[i], COMPS[j]]);
      }

      let checked = 0;
      [[], ["seraphine", "tristana"]].forEach((extra) => {
        ["0", "1"].forEach((reforger) => {
          [null]
            .concat(COMPS as unknown as null[])
            .forEach((resident) => {
            benches.forEach((pair) => {
              const bag: CompBag = {};
              pair.forEach((c) => { bag[c] = (bag[c] || 0) + 1; });
              const s = screenshotBoard(resident
                ? [resident as unknown as string]
                : [], bag, { reforger: reforger }, extra);
              const actions = actionsFor(s);
              const units = ["kobuko", "ziggs"].concat(extra);
              const arrivals: Record<string, string[]> = {};
              const gone: Record<string, string[]> = {};
              actions.forEach((a) => {

                if (a.place && a
                  .place
                  .comp && a
                  .place
                  .unit) {
                  arrivals[a.place.unit] = (arrivals[a.place.unit] || []).concat([a
                    .place
                    .comp]);
                  if (a
                    .place
                    .from)
                    gone[a.place.from] = (gone[a.place.from] || []).concat([a
                      .place
                      .comp]);
                }

                if (a.move && a
                  .move
                  .kind === "item" && a
                  .move
                  .to && COMPS.includes(a
                  .move
                  .item)) {
                  arrivals[a.move.to] = (arrivals[a.move.to] || []).concat([a
                    .move
                    .item]);
                  gone[a.move.from] = (gone[a.move.from] || []).concat([a
                    .move
                    .item]);
                }

              });
              units.forEach((u) => {
                const arr = arrivals[u] || [];
                if (!arr.length)
                  return;

                const left = wornComps(s, u).slice();
                (gone[u] || []).forEach((c) => {
                  const at = left.indexOf(c);
                  if (at >= 0)
                    left.splice(at, 1);
                });
                const all = left.concat(arr);
                for (let i = 0; i < all.length; i++) {
                  for (let j = i + 1; j < all.length; j++) {

                    if (i >= left.length || j >= left.length) {
                      const m = made(all[i], all[j]);
                      assert.ok(
                        !m || (bis[u] || []).includes(m),
                        `${u} gets ${all[i]}+${all[j]} -> ${m} (resident ${resident}, bench ${pair}, rf ${reforger}): ${texts(actions).join(" | ")}`
                      );
                    }

                  }
                }
              });
              checked += 1;
            });
          });
        });
      });
      assert.ok(checked > 1000, `swept ${checked} states`);
    });
  });

  describe("Ionic Spark (same guard)", () => {
    before(() => {
      strategyId = "ionic";
      activate();
    });

    function ionicBoard(resident: string[], bench: CompBag, extra?: string[]): CoachState {
      const g: Gear = state.emptyGear();
      g.shyvana = [null, null, null];
      resident.forEach((c, i) => { g.shyvana[i] = { kind: "comp", id: c }; });
      const stars: StarMap = Object.assign(state.emptyStars(), { shyvana: 1, jinx: 1 });
      const placed: PlacedUnit[] = [
        { id: "shyvana", pos: [0, 3], stars: 1 },
        { id: "jinx", pos: [3, 5], stars: 1 }
      ];
      (extra || []).forEach((id, i) => {
        stars[id] = 1;
        placed.push({ id: id, pos: [i < 1
          ? 0
          : 3, i + 1], stars: 1 });
      });
      return st({
        stage: "3-2",
        level: "6",
        gold: "30",
        hp: "80",
        reforger: "0",
        stars: stars,
        comps: bench,
        gear: g,
        placed: placed
      });
    }

    it("Shyvana wearing a B.F. Sword is not offered a Tear (would auto-combine into Spear of Shojin)", () => {
      const s = ionicBoard(["sword"], { bow: 1, tear: 1 });
      const actions = actionsFor(s);
      const all = texts(actions).join(" | ");
      assert.ok(!placesOf(actions, "tear").includes("shyvana"), all);
      assert.ok(!/PLACE Tear of the Goddess on Shyvana/i.test(all), all);
    });

    it("property sweep: no PLACE creates an unintended auto-combine pair on a unit", () => {
      const ranked = (u: string): string[] => ctx.UNIT[u].ranked;
      let checked = 0;
      ([null] as Array<string | null>)
        .concat(COMPS)
        .forEach((resident) => {
        COMPS.forEach((first, i) => {
          COMPS
            .slice(i)
            .forEach((second) => {
            [[], ["gwen", "tibbers"]].forEach((extra) => {
              const bag: CompBag = {};
              bag[first] = (bag[first] || 0) + 1;
              bag[second] = (bag[second] || 0) + 1;
              const s = ionicBoard(resident
                ? [resident]
                : [], bag, extra);
              const actions = actionsFor(s);
              const landed: Record<string, string[]> = {};
              actions.forEach((a) => {
                if (a.place && a
                  .place
                  .comp && a
                  .place
                  .unit && !a
                  .place
                  .from)
                  landed[a.place.unit] = (landed[a.place.unit] || []).concat([a
                    .place
                    .comp]);
              });
              Object
                .keys(landed)
                .forEach((u) => {
                const all = wornComps(s, u).concat(landed[u]);
                const fresh = wornComps(s, u).length;
                for (let x = 0; x < all.length; x++) {
                  for (let y = x + 1; y < all.length; y++) {
                    if (y < fresh)
                      continue;

                    const m = made(all[x], all[y]);
                    assert.ok(
                      !m || ranked(u).includes(m),
                      `${u} gets ${all[x]}+${all[y]} -> ${m} (resident ${resident}, bench ${first},${second}): ${texts(actions).join(" | ")}`
                    );
                  }
                }
              });
              checked += 1;
            });
          });
        });
      });
      assert.ok(checked > 500, `swept ${checked} states`);
    });
  });
  it("names are stable for assertions", () => {
    assert.equal(compName("tear"), "Tear of the Goddess");
  });
});
