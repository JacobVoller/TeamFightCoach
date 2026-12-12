/**
 * Exhaustive GameState fixtures for behavior-lock snapshots.
 * Every fixture is run against every strategy registered on its set.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import type { CoachVm } from "../harness";
import { ROOT } from "../harness";
import { applyGameFile, GAME_CASES_DIR, parseGameFile } from "../game-file";

export interface GoldenFixture {
  id: string;
  setId: string;
  /** Base strategy for game-file cases; cross-product still overrides. */
  strategyId: string;
  state: CoachState;
}

function mergeState(
  ctx: CoachVm,
  setId: string,
  strategyId: string,
  over: Partial<CoachState>
): CoachState {
  const state = ctx
    .coach
    .state;
  ctx
    .coach
    .sets
    .applyActiveFromState({ set: setId, strategy: strategyId });
  const next = Object.assign({}, state.defaultState(), { set: setId, strategy: strategyId }, over);
  if (over.stars)
    next.stars = Object.assign(state.emptyStars(), over.stars);
  else
    next.stars = state.emptyStars();

  if (over.extras)
    next.extras = Object.assign(state.emptyExtras(), over.extras);
  else
    next.extras = state.emptyExtras();

  if (over.comps)
    next.comps = Object.assign(state.emptyComps(), over.comps);
  else
    next.comps = state.emptyComps();

  if (over.gear)
    next.gear = Object.assign(state.emptyGear(), over.gear);
  else
    next.gear = state.emptyGear();

  if (over.loot)
    next.loot = over
      .loot
      .slice();
  else
    next.loot = [];

  if (over.placed)
    next.placed = over
      .placed
      .slice();
  else
    next.placed = [];

  if (over.reforger != null)
    next.reforger = String(over.reforger);

  ctx
    .coach
    .sets
    .applyActiveFromState(next);
  return next;
}

/** Named boards used across hyperpop-actions / store-groups / strategy suites. */
function namedFixtures(ctx: CoachVm): GoldenFixture[] {
  const out: GoldenFixture[] = [];

  // Hyperpop case A board (reforger 0).
  {
    const g = ctx
      .coach
      .state
      .emptyGear();
    g.ziggs = [
      { kind: "item", id: "jg" },
      { kind: "item", id: "rb" },
      { kind: "item", id: "flail" }
    ];
    g.seraphine = [
      { kind: "item", id: "shojin" },
      { kind: "item", id: "morello" },
      { kind: "item", id: "dcap" }
    ];
    g.kobuko = [
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "gargoyle" },
      { kind: "item", id: "warmog" }
    ];
    g.tristana = [
      { kind: "item", id: "lw" },
      { kind: "item", id: "shojin" },
      null
    ];
    g.teemo = [{ kind: "item", id: "jg" }, null, null];
    out.push({
      id: "hyperpop-caseA-reforger0",
      setId: "set19",
      strategyId: "hyperpop-reroll",
      state: mergeState(ctx, "set19", "hyperpop-reroll", {
        stage: "5-2",
        level: "7",
        xp: "24",
        gold: "50",
        hp: "45",
        players: "8",
        reforger: "0",
        stars: {
          ziggs: 2, seraphine: 2, kobuko: 2, lulu: 2, tristana: 2, teemo: 1, swain: 1, garen: 1
        },
        comps: { sword: 1, cloak: 1 },
        gear: g,
        placed: [
          { id: "kobuko", pos: [0, 3], stars: 2 },
          { id: "swain", pos: [0, 4], stars: 1 },
          { id: "garen", pos: [0, 2], stars: 1 },
          { id: "ziggs", pos: [3, 0], stars: 2 },
          { id: "seraphine", pos: [3, 6], stars: 2 },
          { id: "lulu", pos: [3, 3], stars: 2 },
          { id: "tristana", pos: [3, 5], stars: 2 },
          { id: "teemo", pos: [3, 1], stars: 1 }
        ]
      })
    });
  }

  // Tear oscillation regression board.
  {
    const g = ctx
      .coach
      .state
      .emptyGear();
    g.seraphine = [{ kind: "item", id: "shojin" }, { kind: "item", id: "morello" }, null];
    g.tristana = [{ kind: "item", id: "ie" }, null, null];
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.kobuko = [{ kind: "item", id: "warmog" }, null, null];
    out.push({
      id: "hyperpop-tear-seraphine-bench",
      setId: "set19",
      strategyId: "hyperpop-reroll",
      state: mergeState(ctx, "set19", "hyperpop-reroll", {
        stage: "3-3",
        level: "5",
        gold: "51",
        hp: "60",
        reforger: "0",
        stars: { ziggs: 2, kobuko: 2, seraphine: 2, tristana: 2, lulu: 1 },
        comps: { tear: 1 },
        gear: g,
        placed: [
          { id: "kobuko", pos: [0, 3], stars: 2 },
          { id: "ziggs", pos: [3, 0], stars: 2 },
          { id: "seraphine", pos: [3, 6], stars: 2 },
          { id: "tristana", pos: [3, 5], stars: 2 },
          { id: "lulu", pos: [3, 3], stars: 1 }
        ]
      })
    });
  }

  // Vest → Kobuko early board.
  {
    const g = ctx
      .coach
      .state
      .emptyGear();
    g.ziggs = [{ kind: "item", id: "rb" }, null, null];
    g.seraphine = [{ kind: "item", id: "shojin" }, null, null];
    g.kobuko = [null, null, null];
    out.push({
      id: "hyperpop-vest-kobuko-empty",
      setId: "set19",
      strategyId: "hyperpop-reroll",
      state: mergeState(ctx, "set19", "hyperpop-reroll", {
        stage: "2-1",
        level: "3",
        gold: "0",
        hp: "100",
        reforger: "0",
        stars: { ziggs: 1, seraphine: 1, kobuko: 1 },
        comps: { vest: 1 },
        gear: g,
        placed: [
          { id: "kobuko", pos: [0, 3], stars: 1 },
          { id: "ziggs", pos: [3, 0], stars: 1 },
          { id: "seraphine", pos: [3, 6], stars: 1 }
        ]
      })
    });
  }

  // Store-groups / OTHER_ACTIONS boards.
  out.push({
    id: "ionic-store-snap",
    setId: "set19",
    strategyId: "ionic",
    state: mergeState(ctx, "set19", "ionic", {
      level: "7",
      stage: "4-2",
      gold: "40",
      hp: "60",
      stars: { shyvana: 2, jinx: 1, annie: 2 },
      comps: { vest: 1, cloak: 1, tear: 1 },
      placed: [
        { id: "shyvana", pos: [0, 3], stars: 2 },
        { id: "jinx", pos: [3, 6], stars: 1 },
        { id: "annie", pos: [1, 4], stars: 2 }
      ]
    })
  });

  out.push({
    id: "jhin-store-snap",
    setId: "set19",
    strategyId: "jhin",
    state: mergeState(ctx, "set19", "jhin", {
      level: "8",
      stage: "5-1",
      gold: "35",
      hp: "55",
      stars: { jhin: 2, thresh: 2, mel: 1 },
      comps: { bow: 1, gloves: 1 },
      placed: [
        { id: "jhin", pos: [3, 6], stars: 2 },
        { id: "thresh", pos: [0, 3], stars: 2 },
        { id: "mel", pos: [3, 4], stars: 1 }
      ]
    })
  });

  // Jazz Jhin copy coverage: every ORDER / STRATEGY / pivot / roll line the strategy can print.
  const jhinFull = {
    thresh: [0, 4], ksante: [2, 1], nasus: [2, 2], vladimir: [2, 3], galio: [2, 4], mel: [3, 0], lucian: [3, 4], jhin: [3, 6]
  } as Record<string, [number, number]>;
  const jhinPlaced = (stars: Record<string, number>): PlacedUnit[] => Object
    .keys(stars)
    .filter((id) => jhinFull[id])
    .map((id) => ({ id: id, pos: jhinFull[id], stars: stars[id] }));
  const jhinFixtures: Array<{ id: string; over: Partial<CoachState> }> = [
    {
      id: "jhin-early-classical",
      over: { level: "4", stage: "2-5", gold: "20", hp: "100", stars: { katarina: 1 }, comps: { sword: 1, gloves: 1 }, placed: [{ id: "katarina", pos: [3, 2], stars: 1 }] }
    },
    {
      id: "jhin-classical-off",
      over: { level: "6", stage: "3-5", gold: "50", hp: "90", stars: { katarina: 1, ksante: 1 }, placed: [{ id: "katarina", pos: [3, 2], stars: 1 }, { id: "ksante", pos: [0, 4], stars: 1 }] }
    },
    {
      id: "jhin-lvl8-roll",
      over: {
        level: "8", stage: "4-2", gold: "40", hp: "75", players: "6",
        stars: { jhin: 1, thresh: 2, mel: 1, nasus: 2, ksante: 1, galio: 1, lucian: 1 },
        placed: jhinPlaced({ jhin: 1, thresh: 2, mel: 1, nasus: 2, ksante: 1, galio: 1, lucian: 1 })
      }
    },
    {
      id: "jhin-lvl9-roll",
      over: {
        level: "9", stage: "5-1", gold: "50", hp: "60", players: "5",
        stars: { jhin: 2, thresh: 2, mel: 1, vladimir: 1, nasus: 2, ksante: 2, galio: 1, lucian: 1 },
        placed: jhinPlaced({ jhin: 2, thresh: 2, mel: 1, vladimir: 1, nasus: 2, ksante: 2, galio: 1, lucian: 1 })
      }
    },
    {
      id: "jhin-stabilize",
      over: { level: "6", stage: "3-7", gold: "40", hp: "90", players: "8", stars: { nasus: 2, katarina: 2 }, placed: [{ id: "nasus", pos: [0, 2], stars: 2 }, { id: "katarina", pos: [3, 2], stars: 2 }] }
    },
    {
      id: "jhin-play-board",
      over: {
        level: "9", stage: "5-3", gold: "30", hp: "70", players: "6",
        stars: { jhin: 2, thresh: 2, mel: 2, vladimir: 2, nasus: 2, ksante: 2, galio: 2, lucian: 2 },
        placed: jhinPlaced({ jhin: 2, thresh: 2, mel: 2, vladimir: 2, nasus: 2, ksante: 2, galio: 2, lucian: 2 })
      }
    },
    {
      id: "jhin-dead-ionic",
      over: { level: "6", stage: "4-1", gold: "30", hp: "60", players: "7", stars: { annie: 2, elise: 1 } }
    },
    {
      id: "jhin-dead-hyperpop",
      over: { level: "6", stage: "4-1", gold: "30", hp: "60", players: "7", stars: { ziggs: 2, kobuko: 1 } }
    }
  ];
  jhinFixtures.forEach((fx) => {
    out.push({
      id: fx.id,
      setId: "set19",
      strategyId: "jhin",
      state: mergeState(ctx, "set19", "jhin", fx.over)
    });
  });

  out.push({
    id: "eclipse-store-snap",
    setId: "set18",
    strategyId: "eclipse",
    state: mergeState(ctx, "set18", "eclipse", {
      level: "6",
      stage: "3-5",
      gold: "30",
      hp: "70",
      stars: { kayle: 2, leona: 2, aphelios: 1 },
      comps: { bow: 1, rod: 1 },
      placed: [
        { id: "kayle", pos: [3, 6], stars: 2 },
        { id: "leona", pos: [0, 3], stars: 2 },
        { id: "aphelios", pos: [3, 5], stars: 1 }
      ]
    })
  });

  out.push({
    id: "teemo-basic",
    setId: "set18",
    strategyId: "teemo",
    state: mergeState(ctx, "set18", "teemo", {
      level: "6",
      stage: "3-5",
      gold: "40",
      hp: "60",
      stars: { teemo18: 2, alistar: 2, kobuko18: 1 },
      comps: { rod: 1, bow: 1 },
      placed: [
        { id: "teemo18", pos: [3, 6], stars: 2 },
        { id: "alistar", pos: [0, 3], stars: 2 },
        { id: "kobuko18", pos: [0, 4], stars: 1 }
      ]
    })
  });

  out.push({
    id: "hyperpop-midgame",
    setId: "set19",
    strategyId: "hyperpop-reroll",
    state: mergeState(ctx, "set19", "hyperpop-reroll", {
      level: "7",
      stage: "4-2",
      gold: "40",
      hp: "60",
      stars: { ziggs: 2, kobuko: 2, lulu: 2 },
      comps: { bow: 1, rod: 1 },
      placed: [
        { id: "ziggs", pos: [3, 0], stars: 2 },
        { id: "kobuko", pos: [0, 3], stars: 2 },
        { id: "lulu", pos: [3, 3], stars: 2 }
      ]
    })
  });

  return out;
}

function gameCaseFixtures(ctx: CoachVm): GoldenFixture[] {
  return (!fs.existsSync(GAME_CASES_DIR))
    ? []
    : fs
      .readdirSync(GAME_CASES_DIR)
    .filter((f) => f.endsWith(".txt"))
    .sort()
    .map((file) => {
      const text = fs.readFileSync(path.join(GAME_CASES_DIR, file), "utf8");
      const parsed = parseGameFile(text);
      const st = applyGameFile(ctx, parsed);
      return {
        id: `game-case:${file.replace(/\.txt$/, "")}`,
        setId: st.set || parsed.set,
        strategyId: st.strategy || parsed.strategy,
        state: st
      };
    });
}

/** All fixtures for golden capture. */
export function allGoldenFixtures(ctx: CoachVm): GoldenFixture[] {
  return namedFixtures(ctx).concat(gameCaseFixtures(ctx));
}

/** Strategies registered for a set id. */
export function strategiesForSet(ctx: CoachVm, setId: string): string[] {
  return ctx
    .coach
    .sets
    .strategiesForSet(setId)
    .map((s) => s.id);
}

export const GOLDEN_JSON_PATH = path.join(ROOT, "tests", "golden", "recommendations.json");
