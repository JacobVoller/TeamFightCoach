/**
 * Independent spec-level oracle for the slot rule: simulate a suggestedActions batch in order and report
 * every CRAFT / PLACE / MOVE whose destination unit has no free slot when the action runs.
 * A unit holds at most 3 slots (items and components both count; Thief's Gloves fills all three).
 * Merging a component with a worn component, and crafting from components worn on the same unit, frees a slot.
 */
import type { CoachVm } from "./harness";
import type { CapacityViolation } from "./capacity-violation";

const SLOTS = 3;

function cloneGear(gear: GearTable): GearTable {
  const out: GearTable = {};
  Object
    .keys(gear)
    .forEach((id) => {
    out[id] = (gear[id] || []).map((e) => (e
      ? { kind: e.kind, id: e.id }
      : null));
  });
  return out;
}

function filled(row: (Equip | null)[]): number {
  return row
    .filter(Boolean)
    .length;
}

function holdsTg(row: (Equip | null)[]): boolean {
  return row.some((e) => !!e && e.kind === "item" && e.id === "tg");
}

function hasFree(row: (Equip | null)[] | undefined): boolean {
  return !!row && !holdsTg(row) && filled(row) < SLOTS;
}

function putFirst(row: (Equip | null)[], eq: Equip): void {
  const i = row.indexOf(null);
  if (i >= 0)
    row[i] = eq;
}

function takeWorn(row: (Equip | null)[] | undefined, id: string, kind?: EquipKind): boolean {
  if (!row)
    return false;

  for (let i = 0; i < SLOTS; i++) {
    const e = row[i];

    if (e && e.id === id && (!kind || e.kind === kind)) {
      row[i] = null;
      return true;
    }

  }
  return false;
}

function mergeSlot(ctx: CoachVm, row: (Equip | null)[], compId: string): number {
  for (let i = 0; i < SLOTS; i++) {
    const e = row[i];
    if (e && e.kind === "comp" && ctx.pairItem(compId, e.id))
      return i;
  }
  return -1;
}

export class CapacityOracle {
  ctx: CoachVm;
  gear: GearTable;
  comps: CompBag;
  loot: Equip[];
  lootUsed: Record<number, boolean> = {};

  constructor(ctx: CoachVm, st: CoachState) {
    this.ctx = ctx;
    this.gear = cloneGear(st.gear);
    this.comps = Object.assign({}, st.comps);
    this.loot = (st.loot || []).slice();
  }

  /** null when the action fits; otherwise a short reason. A full target may use its own worn partner component. */
  craft(b: BuildRow): string | null {
    const snap = { gear: cloneGear(this.gear), comps: Object.assign({}, this.comps), loot: this
      .loot
      .slice() };
    const first = this.craftOnce(b, false);
    if (!first)
      return null;

    this.gear = snap.gear;
    this.comps = snap.comps;
    this.loot = snap.loot;
    const retry = this.craftOnce(b, true);
    if (!retry)
      return null;

    this.gear = cloneGear(snap.gear);
    this.comps = Object.assign({}, snap.comps);
    this.loot = snap
      .loot
      .slice();
    return first;
  }

  /** Both recipe components are still reachable (bench or worn anywhere); otherwise the click cannot run at all. */
  supplied(a: string, b: string): boolean {
    return [a, b].every((c) => {
      const need = a === b
        ? 2
        : 1;
      let have = this.comps[c] || 0;
      Object
        .keys(this.gear)
        .forEach((uid) => {
        have += this.gear[uid]
          .filter((e) => !!e && e.kind === "comp" && e.id === c)
          .length;
      });
      return have >= need;
    });
  }

  craftOnce(b: BuildRow, wornFirst: boolean): string | null {
    const rec = this
      .ctx
      .recipeOf(b.item);
    const row = this.gear[b.unit];
    if (!rec || !row)
      return null;

    // A duplicate completed item the plan does not want is refused by the click for a reason other than capacity.
    const gearApi = this
      .ctx
      .coach
      .gear as unknown as { wantsBisItem(st: HasGear, uid: string, iid: string): boolean };
    const dup = row.some((e) => !!e && e.kind === "item" && e.id === b
      .item
      .id);
    if (dup && !gearApi.wantsBisItem({ gear: this.gear }, b.unit, b
      .item
      .id))
      return null;

    if (!this.supplied(rec.a, rec.b))
      return null;

    [rec.a, rec.b].forEach((c) => {
      if (wornFirst && takeWorn(row, c, "comp"))
        return;

      if (this.comps[c] > 0) {
        this.comps[c] -= 1;
        return;
      }

      if (takeWorn(row, c, "comp"))
        return;

      Object
        .keys(this.gear)
        .some((uid) => takeWorn(this.gear[uid], c, "comp"));
    });

    if (b
      .item
      .id === "tg") {
      if (filled(row))
        return `${b.unit} must be empty for TG`;

      row[0] = { kind: "item", id: "tg" };
      return null;
    }

    if (!hasFree(row)) {
      const off = b.off && takeWorn(row, b.off, "item");
      if (!off)
        return `${b.unit} is full (${filled(row)}/${SLOTS}) crafting ${b
          .item
          .id}`;

      this
        .loot
        .push({ kind: "item", id: b.off });
    }

    putFirst(row, { kind: "item", id: b
      .item
      .id });
    return null;
  }

  place(p: PlaceAction): string | null {
    const row = this.gear[p.unit];
    if (!row)
      return null;

    if (p.comp) {
      // A PLACE whose component an earlier action in the batch already consumed cannot run at all.

      if (p.from) {
        if (!takeWorn(this.gear[p.from], p.comp, "comp"))
          return null;
      } else if (this.comps[p.comp] > 0) {
        this.comps[p.comp] -= 1;
      } else {
        return null;
      }

      const m = mergeSlot(this.ctx, row, p.comp);

      if (m >= 0) {
        const made = this
          .ctx
          .pairItem(p.comp, (row[m] as Equip).id);
        row[m] = { kind: "item", id: made.id };
        return null;
      }

      if (!hasFree(row))
        return `${p.unit} is full (${filled(row)}/${SLOTS}) placing ${p.comp}`;

      putFirst(row, { kind: "comp", id: p.comp });
      return null;
    }

    if (p.loot == null || this.lootUsed[p.loot])
      return null;

    const eq = this.loot[p.loot];
    this.lootUsed[p.loot] = true;
    if (!eq)
      return null;

    if (eq.kind === "comp" && mergeSlot(this.ctx, row, eq.id) >= 0) {
      const m = mergeSlot(this.ctx, row, eq.id);
      const made = this
        .ctx
        .pairItem(eq.id, (row[m] as Equip).id);
      row[m] = { kind: "item", id: made.id };
      return null;
    }

    if (eq.id === "tg"
      ? filled(row) > 0
      : !hasFree(row))
      return `${p.unit} is full (${filled(row)}/${SLOTS}) placing ${eq.id}`;

    putFirst(row, eq);
    return null;
  }

  /** true = moved, string = blocked by a full destination, false = nothing to move. */
  moveOne(from: string, to: string | null, id: string): string | boolean {
    const src = this.gear[from];
    const dst = to
      ? this.gear[to]
      : null;
    const wearsIt = !!src && src.some((e) => !!e && e.id === id);
    if (!src || !wearsIt)
      return false;

    if (to && dst && from !== to && !hasFree(dst))
      return `${to} is full (${filled(dst)}/${SLOTS}) moving ${id} from ${from}`;

    const eq = src.filter((e) => !!e && e.id === id)[0] as Equip;
    takeWorn(src, id);
    if (to && dst && from !== to)
      putFirst(dst, eq);
    else
      this
        .loot
        .push(eq);

    return true;
  }

  hops(m: MoveAction): Array<{ from: string; to: string | null; item: string }> {
    return (m.kind === "item")
      ? [{ from: m.from, to: m.to, item: m.item }]
      : (m.kind === "extras")
      ? Array.from({ length: m.count }, () => ({ from: m.from, to: m.to, item: m.item }))
      : (m.kind === "steps")
      ? m
        .steps
        .map((s) => ({ from: s.from, to: s.to, item: s.item }))
      : (m.kind === "tank")
      ? (this.gear[m.from] || [])
        .filter((e) => !!e && e.kind === "item" && !!this.ctx.ITEM[e.id] && this.ctx.ITEM[e.id].role === "TANK" && e.id !== "tg")
        .map((e) => ({ from: m.from, to: m.to, item: (e as Equip).id }))
      : [];
  }

  /** The click moves what fits and refuses only when nothing moved because the destination was full. */
  move(m: MoveAction): string | null {
    let moved = 0;
    let why: string | null = null;
    this
      .hops(m)
      .forEach((h) => {
      const r = this.moveOne(h.from, h.to, h.item);
      if (r === true)
        moved += 1;
      else if (typeof r === "string" && !why)
        why = r;
    });
    return moved
      ? null
      : why;
  }
}

/** Every action in `actions` (in order) that has nowhere to go when it runs. */
export function capacityViolations(
  ctx: CoachVm,
  st: CoachState,
  built: SuggestBuildsResult,
  actions: SuggestedAction[]
): CapacityViolation[] {
  const sim = new CapacityOracle(ctx, st);
  const out: CapacityViolation[] = [];
  actions.forEach((a, index) => {
    let why: string | null = null;
    if (a.craft != null && built.builds[a.craft])
      why = sim.craft(built.builds[a.craft]);
    else if (a.place)
      why = sim.place(a.place);
    else if (a.move)
      why = sim.move(a.move);

    if (why) {
      out.push({
        index: index,
        text: String(ctx
          .coachView
          .actionLabel(a) || a.text || ""),
        why: why
      });
    }

  });
  return out;
}
