/* Gear slots, worn items, TG helpers. */
class Gear {

  isEquip(x: unknown): x is Equip {
    if (!x || typeof x !== "object")
      return false;

    const rec = x as { kind?: unknown; id?: unknown };
    if (rec.kind === "item" && typeof rec.id === "string" && ITEM[rec.id])
      return true;

    const isKnownComp = COMPS.some(c => c.id === rec.id);
    return (rec.kind === "comp" && typeof rec.id === "string" && isKnownComp)
      ? true
      : false;
  }

  /** Generic artifact store item — completed special, not a component recipe. */
  isArtifactItem(id: string | null | undefined): boolean {
    if (!id)
      return false;

    const it = ITEM[id];
    return !!(it && it.artifact);
  }

  /**
   * Equip quality rank for upgrade/BiS planning.
   * Equipped generic artifacts count as the best slot (rank 0).
   */
  itemEquipRank(uid: string, iid: string): number {
    if (isArtifactItem(iid))
      return 0;

    if (!UNIT[uid] || !UNIT[uid].ranked)
      return ITEM_RANK_NONE;

    const i = UNIT[uid]
      .ranked
      .indexOf(iid);
    return i < 0
      ? ITEM_RANK_NONE
      : i;
  }

  /** How many BiS-quality slots worn artifacts fill on this unit. */
  artifactBisCredit(st: HasGear | null | undefined, id: string): number {
    return worn(st, id)
      .filter((e) => e.kind === "item" && isArtifactItem(e.id))
      .length;
  }

  /**
   * Ranked item ids still needed for this unit's top BiS plan.
   * Equipped artifacts consume one top slot each (same credit as the recommended strip).
   */
  remainingBisNeed(st: HasGear | null | undefined, id: string, limit?: number): string[] {
    const cap = limit == null
      ? 3
      : Math.max(0, limit | 0);
    const ranked = (UNIT[id] && UNIT[id].ranked) || [];
    const top: string[] = [];
    for (let i = 0; i < ranked.length && top.length < cap; i++) {
      const iid = ranked[i];
      if (!ITEM[iid] || isArtifactItem(iid) || ITEM[iid].emblem)
        continue;

      top.push(iid);
    }
    const wornLeft: Record<string, number> = {};
    worn(st, id).forEach((e) => {
      if (e.kind === "item")
        wornLeft[e.id] = (wornLeft[e.id] || 0) + 1;
    });
    let credit = artifactBisCredit(st, id);
    const missing: string[] = [];
    for (let i = 0; i < top.length; i++) {
      const iid = top[i];

      if ((wornLeft[iid] || 0) > 0) {
        wornLeft[iid] -= 1;
        continue;
      }

      if (credit > 0) {
        credit -= 1;
        continue;
      }

      missing.push(iid);
    }
    return missing;
  }

  heldOf(p: { items?: unknown }): Equip[] {
    const items = Array.isArray(p.items)
      ? p.items
      : [];
    return items
      .filter(isEquip)
      .slice(0, 3);
  }

  gearSlots(st: HasGear | null | undefined, id: string): (Equip | null)[] {
    const g = st && st.gear && st.gear[id];
    const out: (Equip | null)[] = [null, null, null];
    if (!Array.isArray(g))
      return out;

    for (let i = 0; i < 3; i++) {
      const e = g[i];
      out[i] = e && isEquip(e)
        ? { kind: e.kind, id: e.id }
        : null;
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
    return (holdsTg(st, id))
      ? 0
      : Math.max(0, 3 - worn(st, id).length);
  }

  /**
   * True when this unit's top BiS plan still wants another copy of `itemId`
   * (supports duplicate BiS like Kobuko 2× Gargoyle Stoneplate).
   */
  wantsBisItem(st: HasGear | null | undefined, unitId: string, itemId: string): boolean {
    return (!unitId || !itemId)
      ? false
      : remainingBisNeed(st, unitId).indexOf(itemId) >= 0;
  }
}
