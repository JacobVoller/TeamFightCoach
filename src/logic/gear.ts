/* Gear slots, worn items, TG helpers. */
class Gear {

  isEquip(x: unknown): x is Equip {
    if (!x || typeof x !== "object") return false;
    const rec = x as { kind?: unknown; id?: unknown };
    if (rec.kind === "item" && typeof rec.id === "string" && ITEM[rec.id]) return true;
    if (rec.kind === "comp" && typeof rec.id === "string" && COMPS.some(c => c.id === rec.id)) return true;
    return false;
  }

  heldOf(p: { items?: unknown }): Equip[] {
    const items = Array.isArray(p.items) ? p.items : [];
    return items.filter(isEquip).slice(0, 3);
  }

  gearSlots(st: HasGear | null | undefined, id: string): (Equip | null)[] {
    const g = st && st.gear && st.gear[id];
    const out: (Equip | null)[] = [null, null, null];
    if (!Array.isArray(g)) return out;
    for (let i = 0; i < 3; i++) {
      const e = g[i];
      out[i] = e && isEquip(e) ? { kind: e.kind, id: e.id } : null;
    }
    return out;
  }

  worn(st: HasGear | null | undefined, id: string): Equip[] {
    return gearSlots(st, id).filter((e): e is Equip => !!e);
  }

  holdsTg(st: HasGear | null | undefined, id: string): boolean {
    return worn(st, id).some(e => e.kind === "item" && e.id === "tg");
  }

  freeSlots(st: HasGear | null | undefined, id: string): number {
    if (holdsTg(st, id)) return 0;
    return Math.max(0, 3 - worn(st, id).length);
  }
}
