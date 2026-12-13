/* Hyperpop Reroll components policy (Phase 3 Step 1b). */
class HyperpopComponentsPolicy {
  isTankComp(compId: string): boolean {
    return hyperpopRerollConstants
      .TANK_COMP_IDS
      .indexOf(compId) >= 0;
  }

  compBuildsAnyBis(st: CoachState, uid: string, compId: string): string | null {
    const strat = set19HyperpopRerollStrategy;
    const bis = strat.holderBisList(uid);
    let soonest: string | null = null;
    let first: string | null = null;
    for (let i = 0; i < bis.length; i++) {
      const iid = bis[i];
      if (strat.wornItemCopies(st, uid, iid) >= strat.maxItemCopies(uid, iid))
        continue;

      const it = ITEM[iid];
      if (!it || it.emblem)
        continue;

      if (it.a !== compId && it.b !== compId)
        continue;

      if (!first)
        first = iid;

      const other = it.a === compId
        ? it.b
        : it.a;
      const hasOther = worn(st, uid).some((e) => e.kind === "comp" && e.id === other)
        || (other === compId && worn(st, uid)
          .filter((e) => e.kind === "comp" && e.id === compId)
          .length >= 1);

      if (hasOther) {
        soonest = iid;
        break;
      }

    }
    return soonest || first;
  }

  /**
   * True when an auto-combine into `iid` on `uid` is what the plan wants: a BiS item the unit still needs, or any
   * finished item while Ziggs banks the Kobuko unlock craft. Anything else (emblems, off-build items) is a bad merge.
   */
  isIntendedResult(st: CoachState, uid: string, iid: string): boolean {
    const it = ITEM[iid];
    if (!it || it.emblem)
      return false;

    const items = hyperpopItemsPolicy;
    const unlockBank = uid === "ziggs" && items.needsKobukoUnlockItem(st) && it.role !== "SPECIAL" && it.id !== "tg";
    return unlockBank
      || (items.itemInHolderBuild(uid, iid) && !items.holdsItemAtCap(st, uid, iid));
  }

  /**
   * Auto-combine guard: the worn (or same-pass `pending`) component on `uid` that merges with `compId` into an
   * item the plan does not want, or null when placing `compId` there is safe.
   */
  placeClash(st: CoachState, uid: string, compId: string, pending?: Record<string, string[]> | null): { resident: string; result: string } | null {
    const resident = set19AutoCombine.residentComps(st, uid, pending);
    return set19AutoCombine.clash(compId, resident, (iid) => hyperpopComponentsPolicy.isIntendedResult(st, uid, iid));
  }

  /** STRATEGY reason a component is held because its BiS holder would auto-combine it wrongly. */
  clashHoldWhy(st: CoachState, uid: string, compId: string, clash: { resident: string; result: string }): string {
    const target = hyperpopComponentsPolicy.compBuildsAnyBis(st, uid, compId);
    const made = ITEM[clash.result];
    const who = UNIT[uid].name;
    const goal = target && ITEM[target]
      ? `for ${ITEM[target].name} on ${who} — `
      : "";
    return `${goal}${who} holds ${compFull(clash.resident)}, would auto-combine into ${made
      ? made.name
      : "an unintended item"}`;
  }

  compBuildsNextBis(st: CoachState, uid: string, compId: string): string | null {
    return hyperpopComponentsPolicy.compBuildsAnyBis(st, uid, compId);
  }

  compHolderPrio(st: CoachState, compId: string): string[] {
    return (hyperpopComponentsPolicy.isTankComp(compId))
      ? ["kobuko"]
      : ((st
        .stars
        .teemo || 0) > 0)
      ? ["teemo", "ziggs", "seraphine", "tristana"]
      : ["ziggs", "seraphine", "tristana"];
  }

  boardSlotKey(st: CoachState, uid: string): number {
    const placed = st.placed || [];
    for (let i = 0; i < placed.length; i++) {
      if (placed[i] && placed[i].id === uid && placed[i].pos)
        return (placed[i].pos[0] || 0) * 10 + (placed[i].pos[1] || 0);
    }
    return BOARD_SLOT_MISSING;
  }

  compHolderScore(st: CoachState, uid: string, compId: string): number {
    const target = hyperpopComponentsPolicy.compBuildsAnyBis(st, uid, compId);
    if (!target)
      return COMP_HOLDER_SCORE_NONE;

    // Live holder order beats in-unit BiS rank (Ziggs JG before Tristana IE).
    // Tank comps (vest/cloak/belt) keep the tank line first so Spirit Visage stays on Kobuko.
    const itemPrio = hyperpopItemsPolicy.itemPrioFor(st);
    const holderPrio = hyperpopComponentsPolicy.isTankComp(compId)
      ? hyperpopRerollConstants
        .TANK_IDS
        .concat(itemPrio)
      : itemPrio;
    const pIdx = holderPrio.indexOf(uid);
    const holderPart = pIdx < 0
      ? COMP_HOLDER_TIE_FALLBACK
      : pIdx;
    const bis = hyperpopItemsPolicy.holderBisList(uid);
    const bisIdx = bis.indexOf(target);
    const tie = set19HyperpopRerollStrategy
      .HOLDER_TIEBREAK
      .indexOf(uid);
    const tieN = tie >= 0
      ? tie
      : COMP_HOLDER_TIE_FALLBACK;
    const slot = hyperpopComponentsPolicy.boardSlotKey(st, uid);
    const bisPart = bisIdx < 0
      ? COMP_HOLDER_TIE_FALLBACK
      : bisIdx;
    return holderPart * COMP_HOLDER_PRIO_WEIGHT
      + bisPart * COMP_HOLDER_BIS_WEIGHT
      + tieN * COMP_HOLDER_TIE_WEIGHT
      + slot;
  }

  bestHolder(compId: string, st: CoachState, _eclipse: EclipsePlan, slots: SlotMap | null | undefined, pending?: Record<string, string[]> | null): string | null {
    const strat = set19HyperpopRerollStrategy;
    function holdsComp(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    }
    function onBoard(uid: string): boolean {
      return (st.stars[uid] || 0) > 0
        && strat.onSuggestedBoard(st, uid)
        && !holdsTg(st, uid)
        // Lulu / Garen / Swain never receive loose components.
        && strat
          .LEFTOVER_ITEM_HOLDERS
          .indexOf(uid) < 0;
    }
    function open(uid: string): boolean {
      return (!onBoard(uid))
        ? false
        : (holdsComp(uid))
        ? false
        // Never beside a resident component that would auto-combine into an unintended item.
        : (hyperpopComponentsPolicy.placeClash(st, uid, compId, pending))
        ? false
        : (slots)
        ? (slots[uid] || 0) > 0
        : freeSlots(st, uid) > 0;
    }
    // Unlock clock: park a non-tank component on Ziggs until Kobuko exists (tank comps wait for Kobuko).

    if (!strat.isTankComp(compId) && strat.needsKobukoUnlockItem(st)
      && (open("ziggs") || holdsComp("ziggs"))) {
      if (holdsComp("ziggs") && onBoard("ziggs"))
        return "ziggs";

      if (open("ziggs"))
        return "ziggs";
    }

    // PLACE on the best open BiS holder (score → HOLDER_TIEBREAK → board slot).
    let bestId: string | null = null;
    let bestScore = COMP_HOLDER_SCORE_NONE;
    const prio = strat.compHolderPrio(st, compId);
    const seen: Record<string, boolean> = {};
    prio
      .concat(strat.HOLDER_TIEBREAK)
      .forEach((uid) => {
      if (seen[uid] || !strat.isPrimaryItemHolder(uid) || !open(uid))
        return;

      seen[uid] = true;
      if (!strat.compBuildsAnyBis(st, uid, compId))
        return;

      const sc = strat.compHolderScore(st, uid, compId);

      if (sc < bestScore) {
        bestScore = sc;
        bestId = uid;
      }

    });
    if (bestId)
      return bestId;

    // Already worn somewhere and no BiS PLACE target: stay put (do not flip-flop / HOLD worn comps).

    if ((st.comps[compId] || 0) <= 0) {
      const parked = prio.filter((id) => holdsComp(id) && onBoard(id))[0]
        || activeUnits().map((u) => u.id).filter((id) => holdsComp(id) && onBoard(id)
          && strat
            .LEFTOVER_ITEM_HOLDERS
            .indexOf(id) < 0)[0]
        || null;
      if (parked)
        return parked;
    }

    return null;
  }

  compMoveDest(compId: string, fromId: string, st: CoachState): string | null {
    const strat = set19HyperpopRerollStrategy;
    if (!(st.stars[fromId] > 0) || !strat.onSuggestedBoard(st, fromId))
      return null;

    const fromScore = strat.compBuildsAnyBis(st, fromId, compId)
      ? strat.compHolderScore(st, fromId, compId)
      : COMP_HOLDER_SCORE_NONE;
    let bestId: string | null = null;
    let bestScore = fromScore;
    const seen: Record<string, boolean> = {};
    strat
      .compHolderPrio(st, compId)
      .concat(strat.HOLDER_TIEBREAK)
      .forEach((uid) => {
      if (seen[uid] || uid === fromId || !strat.isPrimaryItemHolder(uid))
        return;

      seen[uid] = true;
      if (!(st.stars[uid] > 0) || !strat.onSuggestedBoard(st, uid) || holdsTg(st, uid))
        return;

      if (strat
        .LEFTOVER_ITEM_HOLDERS
        .indexOf(uid) >= 0)
        return;

      if (freeSlots(st, uid) <= 0)
        return;

      const alreadyHoldsComp = worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
      if (alreadyHoldsComp)
        return;

      if (!strat.compBuildsAnyBis(st, uid, compId))
        return;

      // A MOVE lands beside the destination's resident components exactly like a PLACE does.
      if (hyperpopComponentsPolicy.placeClash(st, uid, compId))
        return;

      const sc = strat.compHolderScore(st, uid, compId);

      if (sc < bestScore) {
        bestScore = sc;
        bestId = uid;
      }

    });
    return bestId;
  }

  reversesAfterEquip(st: CoachState, destId: string, eqId: string, kind: "comp" | "item"): boolean {
    const strat = set19HyperpopRerollStrategy;
    if (strat.reforgerCount(st) < 1)
      return false;

    if (kind === "comp") {
      const bounce = strat.compMoveDest(eqId, destId, st);
      return !!(bounce && bounce !== destId);
    }

    const it = ITEM[eqId];
    if (!it || it.emblem || it.role === "SPECIAL")
      return false;

    const bounce = strat.itemDest(it, destId, st, eclOf(st), {});
    return !!(bounce && bounce !== destId && strat.canMoveItem(st, destId, bounce, eqId));
  }

  suggestBuilds(st: CoachState, _eclipse: EclipsePlan): SuggestBuildsResult {
    let pool = Object.assign({}, st.comps);
    let wornPool: Record<string, CompBag> = {};
    activeUnits().forEach((u) => {
      wornPool[u.id] = {} as CompBag;
      gearSlots(st, u.id).forEach((e) => {
        if (!e || e.kind !== "comp")
          return;

        wornPool[u.id][e.id] = (wornPool[u.id][e.id] || 0) + 1;
        pool[e.id] = (pool[e.id] || 0) + 1;
      });
    });
    const prio = hyperpopItemsPolicy.itemPrioFor(st);
    let slots: SlotMap = {};
    activeUnits().forEach((u) => { slots[u.id] = freeSlots(st, u.id); });
    const builds: BuildRow[] = [];
    function plannedCopies(uid: string, iid: string): number {
      return builds
        .filter((b) => b.unit === uid && b.item && b
        .item
        .id === iid)
        .length;
    }
    function already(uid: string, iid: string): boolean {
      const have = hyperpopItemsPolicy.wornItemCopies(st, uid, iid) + plannedCopies(uid, iid);
      return have >= hyperpopItemsPolicy.maxItemCopies(uid, iid);
    }
    function looseCount(compId: string): number {
      let wornN = 0;
      activeUnits().forEach((u) => { wornN += wornPool[u.id][compId] || 0; });
      return (pool[compId] || 0) - wornN;
    }
    function takeOne(compId: string, prefer: string | null, benchOnly?: boolean): string | null | false {
      const preferHasComp = !!(prefer && wornPool[prefer] && (wornPool[prefer][compId] || 0) > 0);

      if (!benchOnly && preferHasComp) {
        wornPool[prefer][compId] -= 1;
        pool[compId] -= 1;
        return prefer;
      }

      if (!benchOnly) {
        const roster = activeUnits();
        for (let i = 0; i < roster.length; i++) {
          const id = roster[i].id;

          if ((wornPool[id][compId] || 0) > 0) {
            wornPool[id][compId] -= 1;
            pool[compId] -= 1;
            return id;
          }

        }
      }

      if (benchOnly && looseCount(compId) <= 0)
        return false;

      if ((pool[compId] || 0) <= 0 || looseCount(compId) <= 0)
        return false;

      pool[compId] -= 1;
      return null;
    }
    function give(uid: string, item: ItemDef, note: string, force?: boolean, temporary?: boolean): boolean {
      if (!item || !UNIT[uid])
        return false;

      if (!(st.stars[uid] > 0) && !force)
        return false;

      if ((st.stars[uid] || 0) > 0) {
        if (!set19HyperpopRerollStrategy.onSuggestedBoard(st, uid) && !force)
          return false;

        // Temporary Garen/Swain crafts skip the leftover gate; normal crafts use unitAcceptsItem.
        if (!temporary && !hyperpopItemsPolicy.unitAcceptsItem(st, uid, item.id))
          return false;
      }

      if (already(uid, item.id))
        return false;

      if (!item.a || !item.b)
        return false;

      if (!canMake(pool, item.a, item.b))
        return false;

      if (item.id === "tg") {
        if ((slots[uid] || 0) < 3)
          return false;
      } else if (holdsTg(st, uid)) {
        return false;
      }

      const snapPool = Object.assign({}, pool);
      const snapWorn: Record<string, CompBag> = {};
      activeUnits().forEach((u) => { snapWorn[u.id] = Object.assign({}, wornPool[u.id]); });
      const snapSlots = Object.assign({}, slots);
      const srcA = takeOne(item.a, uid);
      const srcB = takeOne(item.b, uid);

      if (srcA === false || srcB === false) {
        pool = snapPool;
        wornPool = snapWorn;
        slots = snapSlots;
        return false;
      }

      const replaced = (srcA === uid
        ? 1
        : 0) + (srcB === uid
        ? 1
        : 0);
      const need = item.id === "tg"
        ? 3
        : replaced > 0
          ? 0
          : 1;
      let offId: string | null = null;

      if ((slots[uid] || 0) < need) {
        offId = hyperpopItemsPolicy.upgradeOff(st, uid, item.id);

        if (!offId) {
          pool = snapPool;
          wornPool = snapWorn;
          slots = snapSlots;
          return false;
        }

        slots[uid] = (slots[uid] || 0) + 1;
      }

      if (srcA && srcA !== uid)
        slots[srcA] = (slots[srcA] || 0) + 1;

      if (srcB && srcB !== uid)
        slots[srcB] = (slots[srcB] || 0) + 1;

      if (item.id === "tg")
        slots[uid] = 0;
      else
        slots[uid] = (slots[uid] || 0) - (1 - replaced);

      builds.push({ unit: uid, unitName: UNIT[uid].name, have: (st.stars[uid] || 0) > 0, item: item, note: note, off: offId });
      return true;
    }
    // Tactician items
    function tactHolder(): string | null {
      return prio.find((id) => hyperpopItemsPolicy.unitAcceptsItem(st, id) && (slots[id] || 0) > 0) || null;
    }
    const boardFull = (st.placed || []).length >= boardCap(st);
    const wantSlot = boardFull || (st.placed || []).length >= Math.min(10, Math.max(3, num(st.level, 3)));
    const tactNote = wantSlot
      ? "+1 board slot (board at cap)"
      : "+1 board slot";
    [["tcrown", "spatula", "spatula"], ["tcape", "spatula", "pan"], ["tshield", "pan", "pan"]].forEach((row) => {
      if (!canMake(pool, row[1], row[2]))
        return;

      const th = tactHolder();
      if (th)
        give(th, ITEM[row[0]], tactNote);
    });
    // Crafts come from assignItems (ALGORITHM above) — no pair-leftover spreading past fill-to-3.
    const assigned = hyperpopItemsPolicy.assignItemsFromState(st);
    assigned.forEach((rec) => {
      if (rec.kind !== "craft" || !rec.item || !rec.unit || !ITEM[rec.item])
        return;

      give(rec.unit, ITEM[rec.item], rec.note || `${UNIT[rec.unit].name} craft`, false, !!rec.temporary);
    });
    const places: PlaceRow[] = [];
    const pendingComps: Record<string, string[]> = {};
    function addPlace(compId: string, unitId: string | null | undefined, why: string, lootIndex?: number): void {
      if (!compId || !unitId || !UNIT[unitId])
        return;

      // Component parking (e.g. Teemo BiS on Lulu) may target leftover holders before primaries are full.
      if (!(st.stars[unitId] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, unitId))
        return;

      if ((slots[unitId] || 0) <= 0 || holdsTg(st, unitId))
        return;

      const _cb34 = worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId);
      if (_cb34)
        return;

      const _cb35 = places.some((p) => p.comp === compId);
      if (_cb35)
        return;

      // Never put a component beside a resident / same-pass one that would auto-combine into an unintended item.
      if (hyperpopComponentsPolicy.placeClash(st, unitId, compId, pendingComps))
        return;

      const row: PlaceRow = { comp: compId, unit: unitId, why: why || "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      pendingComps[unitId] = (pendingComps[unitId] || []).concat([compId]);
      slots[unitId] = (slots[unitId] || 0) - 1;
    }
    const heldComps: string[] = [];
    const heldWhy: Record<string, string> = {};
    const stratSb = set19HyperpopRerollStrategy;
    function rankedPlaceDests(c: string): string[] {
      const out: string[] = [];
      const seen: Record<string, boolean> = {};
      const tryAdd = function(uid: string | null): void {
        if (!uid || seen[uid])
          return;

        seen[uid] = true;
        out.push(uid);
      };
      tryAdd(stratSb.bestHolder(c, st, null, slots, pendingComps));
      stratSb
        .compHolderPrio(st, c)
        .concat(stratSb.HOLDER_TIEBREAK)
        .forEach((uid) => {
        if (!stratSb.isPrimaryItemHolder(uid) || !(st.stars[uid] > 0))
          return;

        if (!stratSb.onSuggestedBoard(st, uid) || holdsTg(st, uid))
          return;

        if (stratSb
          .LEFTOVER_ITEM_HOLDERS
          .indexOf(uid) >= 0)
          return;

        if ((slots[uid] || 0) <= 0)
          return;

        const holdsThisComp = worn(st, uid).some((e) => e.kind === "comp" && e.id === c);
        if (holdsThisComp)
          return;

        if (!stratSb.compBuildsAnyBis(st, uid, c))
          return;

        if (hyperpopComponentsPolicy.placeClash(st, uid, c, pendingComps))
          return;

        tryAdd(uid);
      });
      out.sort((a, b) => stratSb.compHolderScore(st, a, c) - stratSb.compHolderScore(st, b, c));
      return out;
    }
    function placeLooseComp(c: string, lootIndex?: number): void {
      // Only loose (bench/loot) components get PLACE. Worn comps relocate via MOVE + reforger.
      if (lootIndex == null && looseCount(c) <= 0)
        return;

      const dests = rankedPlaceDests(c);
      let placed = false;
      for (let di = 0; di < dests.length && !placed; di++) {
        const dest = dests[di];
        // No-reversal: simulate PLACE; skip if recomputed MOVE would yank it off dest.
        const sim = stratSb.cloneEquipState(st);
        if (!stratSb.applyCompPlace(sim, c, dest, lootIndex != null
          ? lootIndex
          : null))
          continue;

        if (stratSb.reversesAfterEquip(sim, dest, c, "comp"))
          continue;

        const targetId = stratSb.compBuildsAnyBis(st, dest, c);
        const why = targetId && ITEM[targetId]
          ? `for ${ITEM[targetId].name}`
          : "";
        addPlace(c, dest, why, lootIndex);
        placed = true;
      }

      if (!placed && (lootIndex != null || (st.comps[c] || 0) > 0)) {
        heldComps.push(c);
        const why = clashReason(c);
        if (why && !heldWhy[c])
          heldWhy[c] = why;
      }

    }
    /** Why a held component stayed on the bench when the only thing stopping its BiS holder is an auto-combine. */
    function clashReason(c: string): string {
      const holders = stratSb
        .compHolderPrio(st, c)
        .concat(stratSb.HOLDER_TIEBREAK);
      for (let i = 0; i < holders.length; i++) {
        const uid = holders[i];
        const live = stratSb.isPrimaryItemHolder(uid) && (st.stars[uid] || 0) > 0
          && stratSb.onSuggestedBoard(st, uid) && !holdsTg(st, uid) && (slots[uid] || 0) > 0;
        if (!live || !stratSb.compBuildsAnyBis(st, uid, c))
          continue;

        const clash = hyperpopComponentsPolicy.placeClash(st, uid, c, pendingComps);
        if (clash)
          return hyperpopComponentsPolicy.clashHoldWhy(st, uid, c, clash);
      }
      return "";
    }
    COMP8
      .concat(["spatula", "pan"])
      .forEach((c) => { placeLooseComp(c); });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "comp")
        return;

      placeLooseComp(eq.id, i);
    });
    // Stash bench-holds on the result via pickLine prefix? Prefer dedicated field — use places with unit "".
    heldComps.forEach((c) => {
      const alreadyHeld = places.some((p) => p.comp === c && !p.unit);
      if (alreadyHeld)
        return;

      places.push({ comp: c, unit: "", why: heldWhy[c]
        ? `HOLD on bench: ${heldWhy[c]}`
        : "HOLD on bench" });
    });
    let pickLine: string | null = null;
    let need: { held: string[]; picks: string[] } | undefined;
    const leftoverIds = COMP8.filter((c) => pool[c] > 0);

    if (leftoverIds.length) {
      const picks: string[] = [];
      const addPick = function(id: string | null | undefined): void {
        if (!id || picks.length >= 3 || picks.indexOf(id) >= 0)
          return;

        picks.push(id);
      };
      prio.forEach((uid) => {
        UNIT[uid]
          .ranked
          .forEach((iid) => {
          if (picks.length >= 3)
            return;

          const it = ITEM[iid];
          if (!it || it.emblem)
            return;

          if (hyperpopItemsPolicy.holdsItemAtCap(st, uid, iid))
            return;

          leftoverIds.forEach((c) => {
            if (it.a !== c && it.b !== c)
              return;

            const other = it.a === c
              ? it.b
              : it.a;
            if (other !== c && (pool[other] || 0) > 0)
              return;

            if (other === c && (pool[c] || 0) >= 2)
              return;

            addPick(other);
          });
        });
      });
      // Icon recipe line (Complete: held; Pick: a → b → c) — UI strips names.
      pickLine = needPairLine(leftoverIds, picks);
      need = { held: leftoverIds.slice(), picks: picks.slice() };
    }

    const result: SuggestBuildsResult = { builds: builds, places: places, pickLine: pickLine };

    if (need)
      result.need = need;

    return result;
  }

  placeCompWhy(compId: string, unitId: string, hint: string, st: CoachState): string {
    const h = String(hint || "").trim();
    if (h)
      return h;

    if (!unitId || !UNIT[unitId])
      return "park until pair";

    // Never BiS-label Lulu / Garen / Swain.
    if (set19HyperpopRerollStrategy
      .LEFTOVER_ITEM_HOLDERS
      .indexOf(unitId) >= 0)
      return "temporary holder";

    if (unitId === "ziggs" && !(st
      .stars
      .kobuko > 0))
      return "Kobuko unlock craft";

    const targetId = hyperpopComponentsPolicy.compBuildsAnyBis(st, unitId, compId);

    if (targetId && ITEM[targetId]) {
      const label = ITEM[targetId].name || ITEM[targetId].short;
      return `for ${  label}`;
    }

    return "park until pair";
  }

  combineWhy(note: string | null | undefined, item: ItemDef | null | undefined, unitId: string | null | undefined): string {
    const n = String(note || "").trim();

    if (n) {
      const m = /^(.+) #(\d+)$/.exec(n);
      if (m)
        return m[2] === "1"
          ? `BiS for ${  m[1]}`
          : `${m[1]  } #${  m[2]}`;

      if (n.indexOf("Leftover for ") === 0)
        return `leftover for ${  n.slice("Leftover for ".length)}`;

      if (n.indexOf("Pair leftover") === 0)
        return "craft ready";

      if (n.indexOf("double Gargoyle") >= 0)
        return "Kobuko double Gargoyle";

      if (n.length <= GOLD_ROLL_FLOOR)
        return n;
    }

    if (item && unitId) {
      const r = hyperpopItemsPolicy.rankedWhy(unitId, item.id);
      if (r)
        return r;
    }

    return "";
  }

}
var hyperpopComponentsPolicy = new HyperpopComponentsPolicy();
