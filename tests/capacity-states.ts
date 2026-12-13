/**
 * Deterministic pseudo-random coach states for the capacity sweep.
 * Biased toward the interesting boards: units wearing 3 items / components, ranked BiS pieces,
 * bench components that craft into ranked items, and loot on the bench.
 */
import type { CoachVm } from "./harness";

const STAGES = ["2-1", "2-5", "3-2", "3-5", "4-1", "4-5", "5-1", "5-5", "6-2"];
const REFORGERS = ["0", "0", "1", "2"];
const FULL_ODDS = 0.45;
const ITEM_ODDS = 0.7;
const RANKED_ODDS = 0.6;
const MAX_UNITS = 9;
const MIN_UNITS = 3;
const MAX_STARS = 3;
const MAX_BENCH_COMPS = 5;
const MAX_LOOT = 3;
const LCG_MUL = 1664525;
const LCG_ADD = 1013904223;
const LCG_MOD = 4294967296;

export class Rng {
  s: number;

  constructor(seed: number) {
    this.s = seed >>> 0;
  }

  next(): number {
    this.s = (Math.imul(this.s, LCG_MUL) + LCG_ADD) >>> 0;
    return this.s / LCG_MOD;
  }

  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  pick<T>(list: T[]): T {
    return list[this.int(list.length)];
  }
}

function seedOf(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++)
    h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0;

  return h;
}

function randomGear(ctx: CoachVm, rng: Rng, uid: string, itemIds: string[], compIds: string[]): (Equip | null)[] {
  const ranked = ((ctx.UNIT[uid] && ctx.UNIT[uid].ranked) || []).filter((id) => !!ctx.ITEM[id]);
  const row: (Equip | null)[] = [null, null, null];
  const n = rng.next() < FULL_ODDS
    ? 3
    : rng.int(3);
  for (let i = 0; i < n; i++) {

    if (rng.next() < ITEM_ODDS) {
      const id = ranked.length && rng.next() < RANKED_ODDS
        ? rng.pick(ranked.slice(0, 5))
        : rng.pick(itemIds);
      row[i] = { kind: "item", id: id };
    } else {
      row[i] = { kind: "comp", id: rng.pick(compIds) };
    }

  }
  return row;
}

/** `count` reproducible states for a set + strategy. */
export function randomStates(ctx: CoachVm, setId: string, stratId: string, count: number): CoachState[] {
  const rng = new Rng(seedOf(`${setId}/${stratId}`));
  const out: CoachState[] = [];
  const sets = ctx
    .coach
    .sets;
  sets.applyActiveFromState({ set: setId, strategy: stratId });
  const roster = sets
    .activeUnits()
    .map((u) => u.id);
  const strat = sets.strategiesForSet(setId).filter((s) => s.id === stratId)[0];
  const focusIds = ((strat && (strat.itemPrio || strat.rankOrder)) || []).filter((id) => roster.indexOf(id) >= 0);
  const itemIds = sets
    .activeItems()
    .filter((it) => !it.emblem && it.role !== "SPECIAL")
    .map((it) => it.id);
  const emblemIds = sets
    .activeItems()
    .filter((it) => !!it.emblem)
    .map((it) => it.id);
  const compIds = ctx
    .COMPS
    .map((c) => c.id);

  for (let n = 0; n < count; n++) {
    const base = ctx
      .coach
      .state
      .defaultState();
    const st: CoachState = Object.assign({}, base, { set: setId, strategy: stratId });
    st.stage = rng.pick(STAGES);
    st.level = String(MIN_UNITS + 1 + rng.int(MAX_UNITS - MIN_UNITS));
    st.gold = String(rng.int(80));
    st.hp = String(10 + rng.int(90));
    st.players = String(2 + rng.int(7));
    st.reforger = rng.pick(REFORGERS);
    st.stars = ctx
      .coach
      .state
      .emptyStars();
    st.gear = ctx
      .coach
      .state
      .emptyGear();
    st.comps = ctx
      .coach
      .state
      .emptyComps();
    const want = MIN_UNITS + rng.int(MAX_UNITS - MIN_UNITS + 1);
    const pool = focusIds.concat(roster);
    let placed: PlacedUnit[] = [];
    for (let k = 0; k < want; k++) {
      const uid = k < focusIds.length && rng.next() < RANKED_ODDS
        ? focusIds[k]
        : rng.pick(pool);
      if (st.stars[uid] > 0)
        continue;

      st.stars[uid] = 1 + rng.int(MAX_STARS);
      st.gear[uid] = randomGear(ctx, rng, uid, itemIds, compIds);
      placed = ctx.autoPlace(placed, uid, st.stars[uid], st);
    }
    st.placed = placed;
    const benchN = rng.int(MAX_BENCH_COMPS + 1);
    for (let k = 0; k < benchN; k++)
      st.comps[rng.pick(compIds)] += 1;

    const lootN = rng.int(MAX_LOOT);
    const loot: Equip[] = [];
    for (let k = 0; k < lootN; k++) {
      const id = rng.next() < ITEM_ODDS || !emblemIds.length
        ? rng.pick(itemIds)
        : rng.pick(emblemIds);
      loot.push({ kind: "item", id: id });
    }
    st.loot = loot;
    out.push(st);
  }
  return out;
}
