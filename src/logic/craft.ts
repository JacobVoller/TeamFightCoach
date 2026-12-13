/* Item craft, recipes, lex, worn-craft pairing. */
class ItemCraft {

  compFull(id: string | null | undefined): string {
    const c = COMPS.find(x => x.id === id);
    return c
      ? c.full || c.name
      : id as string;
  }

  craftLine(item: ItemDef, unitName: string, swapPrefix: string | null | undefined): string {
    const rec = recipeOf(item);
    const a = rec
      ? rec.a
      : item
        ? item.a
        : null;
    const b = rec
      ? rec.b
      : item
        ? item.b
        : null;
    // Generic artifacts are completed specials (no recipe); tacticians keep +1 board slot copy.
    const make = item && item.role === "SPECIAL" && !item.artifact
      ? `COMBINE ${  compFull(a)  } and ${  compFull(b)  } to make ${  item.name  } (+1 board slot), place it on ${  unitName}`
      : `COMBINE ${  compFull(a)  } and ${  compFull(b)  } to make ${  item.name  }, place it on ${  unitName}`;
    return swapPrefix
      ? `${swapPrefix  }. ${  make}`
      : make;
  }

  /**
   * "REMOVE Negatron Cloak from Kobuko": the component(s) a COMBINE needs that a unit other than the destination wears.
   * Informational (no payload): the COMBINE click itself takes the component off, see craftAttempt.
   * UI renders component icons (actionCompIconsOnly) and the unit name; parsed back by action-reason `remove.comp`.
   */
  removeCompLine(compIds: string[], unitName: string): string {
    return `REMOVE ${compIds
      .map((id) => compFull(id))
      .join(" and ")} from ${unitName}`;
  }

  /** HOLD coaching line for a two-component recipe. UI renders icons only (comp + comp → item). */
  holdRecipeLine(aId: string, bId: string, itemId: string): string {
    const item = ITEM[itemId];
    const name = item
      ? item.name
      : itemId;
    return `HOLD ${  compFull(aId)  } + ${  compFull(bId)  } \u2192 ${  name}`;
  }

  /** Need coaching line for leftover comps + preferred partners. UI renders icons only. */
  needPairLine(heldIds: string[], pickIds: string[]): string {
    const held = (heldIds || []).filter(Boolean);
    const picks = (pickIds || []).filter(Boolean);
    let line = `Need Complete: ${  held
      .map(compFull)
      .join(" + ")}`;

    if (picks.length) {
      line += `; Pick: ${  picks
        .map(compFull)
        .join(" \u2192 ")}`;
    }

    return line;
  }

  /**
   * Top components to chase for the active strategy (left = most valuable).
   * Hyperpop uses its live component-picks policy; other strategies keep the shared BiS scorer.
   */
  preferredComponentIds(st: CoachState, strat: StrategyDef | null | undefined, limit?: number): string[] {
    return (strat && strat.id === "hyperpop-reroll")
      ? hyperpopComponentPicksPolicy.preferredComponentIds(st, limit)
      : (strat && typeof strat.preferredComponentIds === "function")
      ? strat.preferredComponentIds(st, limit)
      : this.sharedPreferredComponentIds(st, strat, limit);
  }

  /** Shared scorer for non-Hyperpop strategies (pads to `limit` with COMP8). */
  sharedPreferredComponentIds(st: CoachState, strat: StrategyDef | null | undefined, limit?: number): string[] {
    const n = Math.max(1, Math.min(8, limit == null
      ? 5
      : limit));
    const prio = (strat && (strat.itemPrio || strat.rankOrder)) || [];
    const scores: Record<string, number> = {};
    COMP8.forEach((c) => { scores[c] = 0; });
    prio.forEach((uid, ui) => {
      const u = UNIT[uid];
      if (!u)
        return;

      const owned = (st.stars[uid] || 0) > 0;
      const unitW = (prio.length - ui) * (owned
        ? 2
        : 1);
      const ranked = u.ranked || [];
      let considered = 0;
      for (let ri = 0; ri < ranked.length && considered < 3; ri++) {
        const it = ITEM[ranked[ri]];
        if (!it || it.emblem || it.role === "SPECIAL")
          continue;

        if (!wantsBisItem(st, uid, it.id))
          continue;

        const rec = recipeOf(it) || { a: it.a, b: it.b };
        if (!rec || !rec.a || !rec.b)
          continue;

        considered += 1;
        const itemW = 4 - considered;
        const bump = unitW * itemW;
        if (Object
          .prototype
          .hasOwnProperty
          .call(scores, rec.a))
          scores[rec.a] += bump;

        if (Object
          .prototype
          .hasOwnProperty
          .call(scores, rec.b))
          scores[rec.b] += bump;
      }
    });
    const rankedComps = COMP8
      .slice()
      .sort((a, b) => {
      const d = scores[b] - scores[a];
      return (d)
        ? d
        : COMP8.indexOf(a) - COMP8.indexOf(b);
    });
    const positive = rankedComps.filter((c) => scores[c] > 0);
    if (positive.length >= n)
      return positive.slice(0, n);

    // Fill to n with remaining COMP8 so the tip always shows five icons when possible.
    const out = positive.slice();
    rankedComps.forEach((c) => {
      if (out.length >= n)
        return;

      if (out.indexOf(c) >= 0)
        return;

      out.push(c);
    });
    return out;
  }

  /**
   * STRATEGY tip line — UI renders as "Preferred components —" + icons (no STRATEGY verb).
   * Hyperpop: formatter builds copy from the live picks policy. Other strategies: shared scorer.
   */
  preferredComponentsLine(st: CoachState, strat: StrategyDef | null | undefined): string | null {

    if (strat && strat.id === "hyperpop-reroll") {
      // Display copy lives in the formatter (policy returns structured reason codes only).
      return typeof coachFormatter !== "undefined" && coachFormatter.formatHyperpopComponentPicksLine
        ? coachFormatter.formatHyperpopComponentPicksLine(hyperpopComponentPicksPolicy.rank(st))
        : null;
    }

    const own = strat && typeof strat.preferredComponentIds === "function";
    const ids = own
      ? this.preferredComponentIds(st, strat, 5)
      : this.sharedPreferredComponentIds(st, strat, 5);
    return (!ids.length)
      ? null
      : `Preferred components: ${ids.join(" \u2192 ")}`;
  }

  canMake(pool: CompBag, a: string | null | undefined, b: string | null | undefined): boolean {
    return (a === b)
      ? pool[a as string] >= 2
      : pool[a as string] >= 1 && pool[b as string] >= 1;
  }

  take(pool: CompBag, a: string, b: string): void {
    pool[a] -= 1;
    pool[b] -= 1;
  }

  /**
   * What clicking a COMBINE does. Components come from the bench first; when that leaves the target with no free
   * slot (and no `offId` swap), retry using the target's own worn components first — dragging a component onto a unit
   * that already wears its partner merges them in place, so a full unit can still take the product.
   */
  craftResult(st: CoachState, item: ItemDef | null | undefined, unitId: string | null | undefined, offId: string | null | undefined): CraftResult | null {
    return this.craftAttempt(st, item, unitId, offId, false) || this.craftAttempt(st, item, unitId, offId, true);
  }

  craftAttempt(st: CoachState, item: ItemDef | null | undefined, unitId: string | null | undefined, offId: string | null | undefined, wornFirst: boolean): CraftResult | null {
    if (!item || !unitId || !UNIT[unitId])
      return null;

    const setId = st && st.set
      ? resolveSetAndStrategy(st.set, st.strategy).set
      : undefined;
    const rec = recipeOf(item, setId);
    if (!rec)
      return null;

    const gear = sanitizeGear(st.gear);
    const slots = gear[unitId];
    if (!slots)
      return null;

    // Block duplicate completed items unless BiS still wants another copy (e.g. Kobuko 2× Gargoyle).
    const alreadyHas = slots.some(e => e && e.kind === "item" && e.id === item.id);
    if (alreadyHas && !wantsBisItem(st, unitId, item.id))
      return null;

    const holdsTgSlot = slots.some(e => e && e.kind === "item" && e.id === "tg");
    if (holdsTgSlot)
      return null;

    const need: CompBag = {};
    need[rec.a] = (need[rec.a] || 0) + 1;
    need[rec.b] = (need[rec.b] || 0) + 1;
    const comps = Object.assign({}, st.comps || {});
    // Prefer bench, then the named target's worn comps, then other units' worn comps.
    // (suggestBuilds can plan COMBINE using components parked on anyone; click must match.)
    const ids = Object.keys(need);
    const taken: CraftTake[] = [];
    const stripWorn = function(row: (Equip | null)[] | null | undefined, rowUnitId: string): void {
      if (!row)
        return;

      for (let i = 0; i < 3; i++) {
        const e = row[i];
        if (!e || e.kind !== "comp" || !(need[e.id] > 0))
          continue;

        need[e.id] -= 1;
        row[i] = null;
        taken.push({ unit: rowUnitId, comp: e.id });
      }
    }
    if (wornFirst)
      stripWorn(slots, unitId);

    ids.forEach(id => {
      const take = Math.min(need[id], comps[id] || 0);

      if (take > 0) {
        comps[id] -= take;
        need[id] -= take;
      }

    });
    stripWorn(slots, unitId);
    activeUnits().forEach((u) => {
      if (u.id === unitId)
        return;

      const needMet = ids.every((id) => !(need[id] > 0));
      if (needMet)
        return;

      stripWorn(gear[u.id], u.id);
    });
    for (let k = 0; k < ids.length; k++) {
      if (need[ids[k]] > 0)
        return null;

    }
    // After consuming worn comps, TG still needs a fully empty unit.
    if (item.id === "tg" && slots.some(Boolean))
      return null;

    let empty = slots.indexOf(null);
    let lootAdd: Equip | null = null;

    if (empty < 0) {
      if (!offId || item.id === "tg")
        return null;

      let oi = -1;
      for (let i = 0; i < 3; i++) {
        const slot = slots[i];

        if (slot && slot.kind === "item" && slot.id === offId) { oi = i; break; }

      }
      if (oi < 0)
        return null;

      const removed = slots[oi];
      slots[oi] = null;
      empty = oi;
      const stNext = Object.assign({}, st, { gear: gear });
      const toUnit = relocateDest(stNext, ITEM[offId], unitId, eclOf(st), {});

      if (toUnit && freeSlots(stNext, toUnit) > 0) {
        const destSlots = gear[toUnit];
        const di = destSlots.indexOf(null);
        if (di >= 0)
          destSlots[di] = removed;
        else
          lootAdd = removed;
      } else {
        lootAdd = removed;
      }

    }

    if (item.id === "tg") {
      slots[0] = { kind: "item", id: item.id };
      slots[1] = null;
      slots[2] = null;
    } else {
      slots[empty] = { kind: "item", id: item.id };
    }

    return { comps: comps, gear: gear, lootAdd: lootAdd, taken: taken };
  }

  isWordChar(ch: string | undefined): boolean {
    return !!ch && /[A-Za-z0-9']/.test(ch);
  }

  lex(text: string): LexToken[] {
    const dict: Array<{ kind: "unit" | "item" | "comp"; id: string; label: string }> = [];
    activeUnits().forEach(u => { dict.push({ kind: "unit", id: u.id, label: u.name }); });
    const itemPool = activeSet()
      ? activeItems()
      : ITEMS;
    itemPool.forEach(it => {
      dict.push({ kind: "item", id: it.id, label: it.name });
      if (it.short !== it.name)
        dict.push({ kind: "item", id: it.id, label: it.short });
    });
    COMPS.forEach(c => {
      dict.push({ kind: "comp", id: c.id, label: c.full || c.name });
      if (c.full && c.full !== c.name)
        dict.push({ kind: "comp", id: c.id, label: c.name });
    });
    dict.sort((a, b) => b
      .label
      .length - a
      .label
      .length);
    const out: LexToken[] = [];
    let i = 0;
    while (i < text.length) {
      const rest = text.slice(i);
      let found: { kind: "unit" | "item" | "comp"; id: string; label: string } | null = null;
      for (let d = 0; d < dict.length; d++) {
        if (rest.indexOf(dict[d].label) !== 0)
          continue;

        const before = i === 0
          ? ""
          : text[i - 1];
        const after = text[i + dict[d]
          .label
          .length];
        if (isWordChar(before) || isWordChar(after))
          continue;

        found = dict[d];
        break;
      }

      if (found) {
        out.push({ kind: found.kind, id: found.id, label: found.label });
        i += found
          .label
          .length;
      } else {
        const last = out[out.length - 1];
        if (last && last.kind === "text")
          last.text += text[i];
        else
          out.push({ kind: "text", text: text[i] });

        i += 1;
      }

    }
    return out;
  }

  placeCompResult(st: CoachState, compId: string | null | undefined, unitId: string | null | undefined): PlaceCompResult | null {
    if (!compId || !unitId || !UNIT[unitId])
      return null;

    if (!((st.comps[compId] || 0) > 0))
      return null;

    const gear = sanitizeGear(st.gear);
    const slots = gear[unitId];
    if (!slots)
      return null;

    const empty = slots.indexOf(null);
    if (empty < 0)
      return null;

    const comps = Object.assign({}, st.comps);
    comps[compId] -= 1;
    slots[empty] = { kind: "comp", id: compId };
    return { comps: comps, gear: gear };
  }

  /** Resolve the crafting recipe for an item (or item id) in the active or given set. */
  recipeOf(itemOrId: ItemDef | string | null | undefined, setId?: string): ItemRecipe | null {
    const id = typeof itemOrId === "string"
      ? itemOrId
      : itemOrId && itemOrId.id;
    if (!id)
      return null;

    const list = setId
      ? recipesForSet(setId)
      : activeSet()
        ? activeRecipes()
        : baseRecipes();
    for (let i = 0; i < list.length; i++) {
      if (list[i].result === id)
        return { a: list[i].a, b: list[i].b, result: list[i].result };

    }
    return null;
  }

  /** Look up the completed item produced by combining components `a` + `b` in the active or given set. */
  pairItem(a: string | null | undefined, b: string | null | undefined, setId?: string): ItemDef | undefined {
    if (a == null || b == null)
      return undefined;

    const list = setId
      ? recipesForSet(setId)
      : activeSet()
        ? activeRecipes()
        : baseRecipes();
    for (let i = 0; i < list.length; i++) {
      const r = list[i];

      const sameOrder = r.a === a && r.b === b;
      const swapped = r.a === b && r.b === a;

      if (sameOrder || swapped) {
        const base = ITEM[r.result];
        return (!base)
          ? undefined
          : Object.assign({}, base, { a: r.a, b: r.b });
      }

    }
    return undefined;
  }

  /* Prefer a worn component that pairs into a ranked item for the unit;
     otherwise the first matching gear slot. excludeSlot skips the drag source on same unit. */
  pickWornCraftPair(st: CoachState, unitId: string | null | undefined, incomingId: string | null | undefined, excludeSlot: number | null | undefined): WornCraftPick | null {
    if (!incomingId || !unitId || !UNIT[unitId])
      return null;

    const gear = st.gear || {};
    const slots = gear[unitId];
    if (!slots)
      return null;

    const setId = st && st.set
      ? resolveSetAndStrategy(st.set, st.strategy).set
      : undefined;
    const ranked = UNIT[unitId].ranked || [];
    let best: WornCraftPick | null = null;
    for (let i = 0; i < 3; i++) {
      if (excludeSlot != null && i === excludeSlot)
        continue;

      const e = slots[i];
      if (!e || e.kind !== "comp")
        continue;

      const item = pairItem(incomingId, e.id, setId);
      if (!item)
        continue;

      // Block duplicate completed items unless BiS plan still wants another copy (e.g. 2× Gargoyle).
      const alreadyHas = slots.some((x) => x && x.kind === "item" && x.id === item.id);
      if (alreadyHas && !wantsBisItem(st, unitId, item.id))
        continue;

      const rank = ranked.indexOf(item.id);

      if (!best) {
        best = { item: item, slotIndex: i, wornId: e.id, rank: rank };
        continue;
      }

      if (rank >= 0 && (best.rank < 0 || rank < best.rank)) {
        best = { item: item, slotIndex: i, wornId: e.id, rank: rank };
      }

    }
    return best;
  }

  /* Combine incoming component with one worn component on unitId. Does not consume the
     incoming from bench/store/slot — caller removes that source. */
  craftWornIncomingResult(st: CoachState, unitId: string | null | undefined, incomingId: string | null | undefined, excludeSlot: number | null | undefined): WornCraftResult | null {
    const pick = pickWornCraftPair(st, unitId, incomingId, excludeSlot);
    if (!pick)
      return null;

    const gear = sanitizeGear(st.gear);
    const slots = gear[unitId];
    if (!slots || holdsTg({ gear: gear }, unitId))
      return null;

    const othersBusy = slots.some((e, i) => e && i !== pick.slotIndex);
    if (pick
      .item
      .id === "tg" && othersBusy)
      return null;

    if (pick
      .item
      .id === "tg") {
      slots[0] = { kind: "item", id: pick
        .item
        .id };
      slots[1] = null;
      slots[2] = null;
      return { gear: gear, item: pick.item, slotIndex: 0 };
    }

    slots[pick.slotIndex] = { kind: "item", id: pick
      .item
      .id };
    return { gear: gear, item: pick.item, slotIndex: pick.slotIndex };
  }
}
