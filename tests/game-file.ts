/**
 * Game-file regression helpers (Action History export format).
 *
 * Header:
 *   set: <setId>
 *   strategy: <strategyId>
 *   ---
 *
 * Action lines (one verb per line; `#` starts an end-of-line comment):
 *   set-star <unitId> <0-3>
 *   set-extras <unitId> <0-5>
 *   add-comp <compId> <delta>
 *   set-comp <compId> <count>
 *   set-stat <gold|hp|xp|level|stage|players|reforger> <value>
 *   toggle-flag <randomize|interestDisabled|cheapLevels|hideSeraphineStep> <on|off|true|false>
 *   bench-item <itemId> | to-bench item:<itemId>
 *   bench-comp <compId> | to-bench comp:<compId>   (adds one component to the comp bag)
 *   equip-unit <unitId> item:<itemId> | comp:<compId> | loot:<index>
 *   place-loot <lootIndex> <unitId>
 *   clear-loot
 *   suggest-layout
 *
 * Snapshot (optional): first body line `@snapshot` then a JSON object merged into state after actions
 * would run — prefer action lines for regression cases.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import type { CoachVm } from "./harness";
import { ROOT } from "./harness";

export const GAME_CASES_DIR = path.join(ROOT, "tests", "game-cases");

export interface ParsedGameFile {
  set: string;
  strategy: string;
  /** Action tokens per line, or snapshot payload. */
  actions: GameFileAction[];
}

export type GameFileAction =
  | { kind: "tokens"; tokens: string[] }
  | { kind: "snapshot"; state: Record<string, unknown> };

type GameDataMeta = {
  STAGES: string[];
  LEVELS: string[];
  PLAYERS: string[];
};

function splitLine(line: string): string[] {
  const hash = line.indexOf("#");
  const raw = (hash >= 0
    ? line.slice(0, hash)
    : line).trim();
  if (!raw)
    return [];

  return raw.split(/\s+/);
}

function parseBool(v: string): boolean {
  const x = v.toLowerCase();
  return x === "1" || x === "on" || x === "true" || x === "yes";
}

export function parseGameFile(text: string): ParsedGameFile {
  const lines = String(text || "").split(/\r?\n/);
  let set = "";
  let strategy = "";
  let i = 0;
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith("#"))
      continue;

    if (t === "---") {
      i++;
      break;
    }

    const mSet = /^set:\s*(.+)$/i.exec(t);

    if (mSet) {
      set = mSet[1].trim();
      continue;
    }

    const mStrat = /^strategy:\s*(.+)$/i.exec(t);

    if (mStrat) {
      strategy = mStrat[1].trim();
      continue;
    }

    throw new Error(`game-file: expected set:/strategy:/--- before actions, got: ${t}`);
  }

  const actions: GameFileAction[] = [];
  let snapshotPending = false;
  for (; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (!t || t.startsWith("#"))
      continue;

    if (t === "@snapshot" || t.toLowerCase() === "snapshot:") {
      snapshotPending = true;
      continue;
    }

    if (snapshotPending || t.startsWith("{")) {
      const jsonText = snapshotPending
        ? lines.slice(i).join("\n").trim()
        : t;
      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      actions.push({ kind: "snapshot", state: parsed });
      break;
    }

    const tokens = splitLine(line);
    if (tokens.length)
      actions.push({ kind: "tokens", tokens });
  }

  if (!set || !strategy) {
    throw new Error("game-file: missing set: or strategy: in header");
  }

  return { set, strategy, actions };
}

function firstEmptySlot(gear: GearTable, unitId: string): number {
  const slots = gear[unitId];
  if (!slots)
    return -1;

  for (let i = 0; i < 3; i++) {

    if (!slots[i])
      return i;

  }
  return -1;
}

function applySetStar(ctx: CoachVm, st: CoachState, id: string, s: number): CoachState {
  const state = ctx.coach.state;
  const board = ctx.coach.board;
  const stars = Object.assign({}, st.stars);
  stars[id] = s;
  const extras = Object.assign({}, st.extras || state.emptyExtras());
  extras[id] = 0;
  const next = Object.assign({}, st, { stars, extras });
  const placed = st.placed || [];

  if (s === 0) {
    return state.syncBoard(next, ctx.coach.sets.suggestPositions(board.removeUnit(placed, id), next));
  }

  return state.syncBoard(next, board.autoPlace(placed, id, s, next));
}

function applySetExtras(ctx: CoachVm, st: CoachState, id: string, n: number): CoachState {
  const state = ctx.coach.state;
  const board = ctx.coach.board;
  const extras = Object.assign({}, st.extras || state.emptyExtras());
  const star = st.stars[id] || 0;

  if (star === 0 || star >= 3) {
    extras[id] = 0;
    return Object.assign({}, st, { extras });
  }

  const cur = extras[id] || 0;
  const nextN = n === cur
    ? 0
    : Math.max(0, Math.min(5, Math.floor(n)));

  if (star === 1 && nextN === 3) {
    const stars = Object.assign({}, st.stars);
    stars[id] = 2;
    extras[id] = 0;
    const promoted = Object.assign({}, st, { stars, extras });
    return state.syncBoard(promoted, board.autoPlace(st.placed || [], id, 2, promoted));
  }

  extras[id] = nextN;
  return Object.assign({}, st, { extras });
}

function applySetStat(ctx: CoachVm, st: CoachState, key: string, value: string): CoachState {
  const state = ctx.coach.state;
  const gd = ctx.gameData as unknown as GameDataMeta;
  const next = Object.assign({}, st);
  const k = key.toLowerCase();

  if (k === "gold" || k === "hp" || k === "reforger") {
    next[k] = String(Math.max(0, Math.floor(Number(value))));
    if (k === "hp")
      next[k] = String(Math.min(100, Number(next[k])));

    return next;
  }

  if (k === "xp") {
    const cap = state.xpCap(Math.min(10, Math.max(1, state.num(st.level, 3))), !!st.cheapLevels);
    const hi = Math.max(0, cap - 1);
    next.xp = String(Math.max(0, Math.min(hi, Math.floor(Number(value)))));
    return next;
  }

  if (k === "level") {
    const lvl = gd.LEVELS.includes(value)
      ? value
      : st.level;
    const prev = state.num(st.level, 3);
    const nxt = state.num(lvl, prev);
    next.level = lvl;
    if (nxt > prev)
      next.xp = "0";
    else
      next.xp = String(state.clampXp(lvl, st.xp, !!st.cheapLevels));

    return next;
  }

  if (k === "stage") {
    next.stage = gd.STAGES.includes(value)
      ? value
      : st.stage;
    return next;
  }

  if (k === "players") {
    next.players = gd.PLAYERS.includes(value)
      ? value
      : st.players;
    return next;
  }

  throw new Error(`game-file: unknown set-stat key "${key}"`);
}

function applyBenchItem(st: CoachState, itemId: string): CoachState {
  const loot = (st.loot || []).map((e) => ({ kind: e.kind, id: e.id }));
  loot.push({ kind: "item", id: itemId });
  return Object.assign({}, st, { loot });
}

function applyAddComp(st: CoachState, compId: string, delta: number): CoachState {
  const comps = Object.assign({}, st.comps);
  comps[compId] = Math.max(0, Math.min(10, (comps[compId] || 0) + delta));
  return Object.assign({}, st, { comps });
}

function applySetComp(st: CoachState, compId: string, count: number): CoachState {
  const comps = Object.assign({}, st.comps);
  comps[compId] = Math.max(0, Math.min(10, Math.floor(count)));
  return Object.assign({}, st, { comps });
}

function applyEquipUnit(ctx: CoachVm, st: CoachState, unitId: string, spec: string): CoachState {
  const state = ctx.coach.state;
  const craft = ctx.coach.craft;
  const gear = state.sanitizeGear(st.gear);
  let loot = state.sanitizeLoot(st.loot);
  if (!gear[unitId])
    return st;

  const mLoot = /^loot:(\d+)$/.exec(spec);

  if (mLoot) {
    const li = Number(mLoot[1]);
    const taken = loot[li];
    if (!taken)
      return st;

    const idx = firstEmptySlot(gear, unitId);
    if (idx < 0)
      return st;

    if (taken.kind === "comp") {
      const crafted = craft.craftWornIncomingResult(st, unitId, taken.id, null);

      if (crafted) {
        loot = loot.slice();
        loot.splice(li, 1);
        return Object.assign({}, st, { gear: crafted.gear, loot });
      }

      if (ctx.coach.gear.holdsTg(st, unitId))
        return st;

      gear[unitId][idx] = { kind: "comp", id: taken.id };
      loot = loot.slice();
      loot.splice(li, 1);
      return Object.assign({}, st, { gear, loot });
    }

    if (taken.kind !== "item")
      return st;

    if (taken.id === "tg" && gear[unitId].some(Boolean))
      return st;

    if (ctx.coach.gear.holdsTg(st, unitId) && taken.id !== "tg")
      return st;

    gear[unitId][idx] = taken;
    loot = loot.slice();
    loot.splice(li, 1);
    return Object.assign({}, st, { gear, loot });
  }

  const mItem = /^item:(.+)$/.exec(spec);

  if (mItem) {
    const idx = firstEmptySlot(gear, unitId);
    if (idx < 0)
      return st;

    const itemId = mItem[1];
    if (itemId === "tg" && gear[unitId].some(Boolean))
      return st;

    if (ctx.coach.gear.holdsTg(st, unitId))
      return st;

    gear[unitId][idx] = { kind: "item", id: itemId };
    return Object.assign({}, st, { gear });
  }

  const mComp = /^comp:(.+)$/.exec(spec);

  if (mComp) {
    const compId = mComp[1];
    const crafted = craft.craftWornIncomingResult(st, unitId, compId, null);

    if (crafted) {
      return Object.assign({}, st, { gear: crafted.gear });
    }

    const placed = craft.placeCompResult(st, compId, unitId);
    if (!placed)
      return st;

    return Object.assign({}, st, { comps: placed.comps, gear: placed.gear });
  }

  throw new Error(`game-file: equip-unit spec must be item:, comp:, or loot: — got ${spec}`);
}

function applyTokens(ctx: CoachVm, st: CoachState, tokens: string[]): CoachState {
  const verb = tokens[0];

  if (verb === "set-star") {
    return applySetStar(ctx, st, tokens[1], Math.max(0, Math.min(3, Number(tokens[2]))));
  }

  if (verb === "set-extras") {
    return applySetExtras(ctx, st, tokens[1], Number(tokens[2]));
  }

  if (verb === "add-comp") {
    return applyAddComp(st, tokens[1], Number(tokens[2]));
  }

  if (verb === "set-comp") {
    return applySetComp(st, tokens[1], Number(tokens[2]));
  }

  if (verb === "set-stat") {
    return applySetStat(ctx, st, tokens[1], tokens[2]);
  }

  if (verb === "toggle-flag") {
    const key = tokens[1] as keyof CoachState;
    const on = parseBool(tokens[2] || "on");

    const isKnownFlag =
      key === "randomize" ||
      key === "interestDisabled" ||
      key === "cheapLevels" ||
      key === "hideSeraphineStep";

    if (!isKnownFlag) {
      throw new Error(`game-file: unknown toggle-flag ${tokens[1]}`);
    }

    const next = Object.assign({}, st, { [key]: on });

    if (key === "cheapLevels") {
      next.xp = String(ctx.coach.state.clampXp(next.level, next.xp, on));
    }

    return next;
  }

  if (verb === "bench-item") {
    return applyBenchItem(st, tokens[1]);
  }

  if (verb === "bench-comp") {
    return applyAddComp(st, tokens[1], 1);
  }

  if (verb === "to-bench") {
    const spec = tokens[1] || "";
    const mItem = /^item:(.+)$/.exec(spec);
    if (mItem)
      return applyBenchItem(st, mItem[1]);

    const mComp = /^comp:(.+)$/.exec(spec);
    if (mComp)
      return applyAddComp(st, mComp[1], 1);

    throw new Error(`game-file: to-bench needs item: or comp: prefix`);
  }

  if (verb === "equip-unit") {
    return applyEquipUnit(ctx, st, tokens[1], tokens[2]);
  }

  if (verb === "place-loot") {
    return applyEquipUnit(ctx, st, tokens[2], `loot:${tokens[1]}`);
  }

  if (verb === "clear-loot") {
    return Object.assign({}, st, { loot: [] });
  }

  if (verb === "suggest-layout") {
    return ctx.coach.state.syncBoard(
      st,
      ctx.coach.sets.suggestPositions(st.placed || [], st)
    );
  }

  throw new Error(`game-file: unknown action "${verb}"`);
}

function mergeSnapshot(ctx: CoachVm, st: CoachState, raw: Record<string, unknown>): CoachState {
  const state = ctx.coach.state;
  const next = Object.assign({}, st, raw) as CoachState;
  if (raw.stars)
    next.stars = state.sanitizeStars(raw.stars);

  if (raw.extras)
    next.extras = state.sanitizeExtras(raw.extras);

  if (raw.comps)
    next.comps = Object.assign(state.emptyComps(), raw.comps);

  if (raw.gear)
    next.gear = state.sanitizeGear(raw.gear, raw.placed);

  if (raw.loot)
    next.loot = state.sanitizeLoot(raw.loot);

  if (raw.placed)
    next.placed = state.sanitizePlaced(raw.placed);

  return next;
}

export function applyGameFile(ctx: CoachVm, file: ParsedGameFile | string): CoachState {
  const parsed = typeof file === "string"
    ? parseGameFile(file)
    : file;
  const state = ctx.coach.state;
  const sets = ctx.coach.sets;
  const resolved = sets.resolveSetAndStrategy(parsed.set, parsed.strategy);
  sets.applyActiveFromState(resolved);

  let st = state.defaultState();
  st.set = resolved.set;
  st.strategy = resolved.strategy;
  sets.applyActiveFromState(st);
  st = state.isolateRoster(st);

  for (const action of parsed.actions) {

    if (action.kind === "snapshot") {
      st = mergeSnapshot(ctx, st, action.state);
      continue;
    }

    st = applyTokens(ctx, st, action.tokens);
  }

  st = state.isolateRoster(st);
  st.placed = sets.suggestPositions(st.placed || [], st);
  return state.syncBoard(st, st.placed || []);
}

export function loadGameCaseText(slug: string): string {
  const filePath = path.join(GAME_CASES_DIR, `${slug}.txt`);
  return fs.readFileSync(filePath, "utf8");
}

export function loadGameCase(slug: string): ParsedGameFile {
  return parseGameFile(loadGameCaseText(slug));
}

/** Alias for UI/export tooling alignment — same as `loadGameCase`. */
export const loadGameFile = loadGameCase;