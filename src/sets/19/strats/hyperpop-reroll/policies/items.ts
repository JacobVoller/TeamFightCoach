/* Hyperpop Reroll items policy (Phase 3 Step 1b). */
class HyperpopItemsPolicy {
  itemPrioFor(st: CoachState): string[] {
    const core = ["ziggs", "kobuko"];
    const carries = ["seraphine", "tristana"];
    const rest = ["lulu", "swain", "garen"];
    return ((st
      .stars
      .teemo || 0) > 0)
      ? core.concat(["teemo"], carries, rest)
      : core.concat(carries, rest, ["teemo"]);
  }

  isPrimaryItemHolder(uid: string): boolean {
    return set19HyperpopRerollStrategy
      .PRIMARY_ITEM_HOLDERS
      .indexOf(uid) >= 0;
  }

  isCarryItemHolder(uid: string): boolean {
    return set19HyperpopRerollStrategy
      .CARRY_IDS
      .indexOf(uid) >= 0
      || set19HyperpopRerollStrategy
        .EARLY_CARRY
        .indexOf(uid) >= 0;
  }

  allowsDuplicateItem(uid: string, _iid: string): boolean {
    return !hyperpopItemsPolicy.isCarryItemHolder(uid);
  }

  maxItemCopies(uid: string, iid: string): number {
    if (!hyperpopItemsPolicy.allowsDuplicateItem(uid, iid))
      return 1;

    const ranked = (UNIT[uid] && UNIT[uid].ranked) || [];
    let n = 0;
    for (let i = 0; i < ranked.length; i++) {
      if (ranked[i] === iid)
        n += 1;
    }
    return Math.max(n, 1);
  }

  wornItemCopies(st: CoachState, uid: string, iid: string): number {
    return worn(st, uid)
      .filter((e) => e.kind === "item" && e.id === iid)
      .length;
  }

  completedItemCount(st: CoachState, uid: string): number {
    return worn(st, uid)
      .filter((e) => e.kind === "item")
      .length;
  }

  primariesFullForLeftovers(st: CoachState): boolean {
    const prio = hyperpopItemsPolicy.itemPrioFor(st);
    for (let i = 0; i < prio.length; i++) {
      const id = prio[i];
      if (!hyperpopItemsPolicy.isPrimaryItemHolder(id))
        continue;

      if (!(st.stars[id] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, id))
        continue;

      if (holdsTg(st, id))
        continue;

      if (hyperpopItemsPolicy.completedItemCount(st, id) < 3)
        return false;
    }
    return true;
  }

  /** Tank leftovers only wait on primary tanks (Kobuko), not damage carries. */
  primaryTanksFullForLeftovers(st: CoachState): boolean {
    const tanks = hyperpopRerollConstants.TANK_IDS;
    for (let i = 0; i < tanks.length; i++) {
      const id = tanks[i];
      if (!hyperpopItemsPolicy.isPrimaryItemHolder(id))
        continue;

      if (!(st.stars[id] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, id))
        continue;

      if (holdsTg(st, id))
        continue;

      if (hyperpopItemsPolicy.completedItemCount(st, id) < 3)
        return false;
    }
    return true;
  }

  unitAcceptsItem(st: CoachState, uid: string, iid?: string | null): boolean {
    if (!(st.stars[uid] > 0) || !set19HyperpopRerollStrategy.canReceiveItems(st, uid))
      return false;

    if (set19HyperpopRerollStrategy
      .LEFTOVER_ITEM_HOLDERS
      .indexOf(uid) < 0)
      return true;

    // Tank line: Swain/Garen take tank items once Kobuko is full, even if carries still have slots.
    const tankRole = !!iid && ((ITEM[iid] && ITEM[iid].role === "TANK")
      || hyperpopItemsPolicy.isTankItem(iid));
    const tankLeftover = hyperpopRerollConstants
      .TANK_IDS
      .indexOf(uid) >= 0 && tankRole;
    return tankLeftover
      ? hyperpopItemsPolicy.primaryTanksFullForLeftovers(st)
      : hyperpopItemsPolicy.primariesFullForLeftovers(st);
  }

  holdsItemAtCap(st: CoachState, uid: string, iid: string): boolean {
    return hyperpopItemsPolicy.wornItemCopies(st, uid, iid)
      >= hyperpopItemsPolicy.maxItemCopies(uid, iid);
  }

  isDamageItem(iid: string): boolean {
    return set19HyperpopRerollStrategy
      .DAMAGE_ITEM_IDS
      .indexOf(iid) >= 0;
  }

  isTankItem(iid: string): boolean {
    return set19HyperpopRerollStrategy
      .TANK_ITEM_IDS
      .indexOf(iid) >= 0;
  }

  assignItems(input: HyperpopAssignInput): HyperpopAssignRec[] {
    const strat = hyperpopItemsPolicy;
    const sell: Record<string, boolean> = {};
    (input.sell || []).forEach((id) => { sell[id] = true; });
    const board: Record<string, { stars: number; items: string[] }> = {};
    (input.board || []).forEach((u) => {
      if (!u || !u.id || sell[u.id])
        return;

      board[u.id] = { stars: Math.max(0, u.stars | 0), items: (u.items || []).slice() };
    });
    const benchIds: Record<string, HyperpopAssignUnit> = {};
    (input.bench || []).forEach((u) => {
      if (u && u.id)
        benchIds[u.id] = u;
    });
    const pool: CompBag = {};
    (input.components || []).forEach((c) => {
      if (!c)
        return;

      pool[c] = (pool[c] || 0) + 1;
    });
    const recs: HyperpopAssignRec[] = [];
    function onBoard(id: string): boolean {
      return !!(board[id] && board[id].stars > 0);
    }
    function openSlots(id: string): number {
      return board[id]
        ? Math.max(0, 3 - board[id]
          .items
          .length)
        : 0;
    }
    function copies(id: string, iid: string): number {
      return board[id]
        ? board[id]
          .items
          .filter((x) => x === iid)
          .length
        : 0;
    }
    function canTake(id: string, iid: string): boolean {
      if (!onBoard(id) || sell[id] || openSlots(id) <= 0)
        return false;

      const max = strat.maxItemCopies(id, iid);
      return copies(id, iid) < max;
    }
    function takeComps(a: string, b: string): boolean {
      if (!canMake(pool, a, b))
        return false;

      take(pool, a, b);
      return true;
    }
    function giveCraft(uid: string, iid: string, note: string, temporary?: boolean): boolean {
      const it = ITEM[iid];
      if (!it || !it.a || !it.b || !canTake(uid, iid))
        return false;

      if (!takeComps(it.a, it.b))
        return false;

      board[uid]
        .items
        .push(iid);
      const row: HyperpopAssignRec = { kind: "craft", item: iid, unit: uid, note: note };
      if (temporary)
        row.temporary = true;

      recs.push(row);
      return true;
    }
    function tryBisThenType(uid: string, type: "damage" | "tank"): boolean {
      const bis = (hyperpopRerollConstants.BIS[uid] || []).slice();
      for (let i = 0; i < bis.length; i++) {
        const iid = bis[i];
        if (type === "damage" && !strat.isDamageItem(iid))
          continue;

        if (type === "tank" && !strat.isTankItem(iid))
          continue;

        if (giveCraft(uid, iid, `${UNIT[uid]
          ? UNIT[uid].name
          : uid} BiS`))
          return true;
      }
      // Best craftable item of the holder's type. Never give an earlier open holder's BiS to a later
      // holder (that causes craft→immediate MOVE). Never give a later holder's exclusive BiS upward.
      const ids = type === "damage"
        ? hyperpopRerollConstants.DAMAGE_ITEM_IDS
        : hyperpopRerollConstants.TANK_ITEM_IDS;
      const line = type === "damage"
        ? (onBoard("teemo")
          ? ["teemo", "seraphine", "tristana"]
          : ["ziggs", "seraphine", "tristana"])
        : ["kobuko"];
      const at = line.indexOf(uid);
      for (let i = 0; i < ids.length; i++) {
        const iid = ids[i];
        const it = ITEM[iid];
        if (!it || !it.a || !it.b)
          continue;

        let blocked = false;
        for (let li = 0; li < line.length && !blocked; li++) {
          const other = line[li];
          if (other === uid || !onBoard(other) || openSlots(other) <= 0)
            continue;

          const otherBis = hyperpopRerollConstants.BIS[other] || [];
          if (otherBis.indexOf(iid) < 0)
            continue;

          // Earlier open holder still wants this BiS — do not spread it downward.
          if (at >= 0 && li < at)
            blocked = true;

          // Later open holder exclusively wants this BiS — do not park it upward.
          if (at >= 0 && li > at && (hyperpopRerollConstants.BIS[uid] || []).indexOf(iid) < 0)
            blocked = true;
        }
        if (blocked)
          continue;

        if (giveCraft(uid, iid, `${UNIT[uid]
          ? UNIT[uid].name
          : uid} ${type}`))
          return true;
      }
      return false;
    }
    function fillHolder(uid: string, type: "damage" | "tank"): void {
      if (!onBoard(uid))
        return;

      let guard = 0;
      while (openSlots(uid) > 0 && guard++ < 6) {
        if (!tryBisThenType(uid, type))
          break;
      }
    }
    function primaryHoldersFull(): boolean {
      for (let i = 0; i < hyperpopRerollConstants
        .PRIMARY_ITEM_HOLDERS
        .length; i++) {
        const id = hyperpopRerollConstants.PRIMARY_ITEM_HOLDERS[i];
        if (!onBoard(id))
          continue;

        if (openSlots(id) > 0)
          return false;
      }
      return true;
    }

    // Bench Ziggs → recommend fielding; never craft onto the bench.

    if (!onBoard("ziggs") && benchIds.ziggs && (benchIds
      .ziggs
      .stars || 0) > 0) {
      recs.push({
        kind: "field",
        unit: "ziggs",
        note: "Field Ziggs — then slam items on him"
      });
    }

    // Kobuko unlock slam: Ziggs with 0 finished items and no Kobuko yet — bank any craftable
    // finished item on Ziggs (2★ tip is the named slam; 1★ still banks so the quest can complete).

    if (onBoard("ziggs") && board
      .ziggs
      .items
      .length === 0 && !onBoard("kobuko")) {
      const unlockNote = board
        .ziggs
        .stars >= 2
        ? "Slam item on Ziggs — Kobuko unlock"
        : "Bank item on Ziggs — Kobuko unlock";
      let slammed = false;
      (hyperpopRerollConstants
        .BIS
        .ziggs || []).forEach((iid: string) => {
        if (slammed)
          return;

        if (giveCraft("ziggs", iid, unlockNote))
          slammed = true;
      });

      if (!slammed) {
        hyperpopRerollConstants
          .DAMAGE_ITEM_IDS
          .forEach((iid: string) => {
          if (slammed)
            return;

          if (giveCraft("ziggs", iid, unlockNote))
            slammed = true;
        });
      }

      if (!slammed) {
        // Any craftable finished item (e.g. vest+tear Vow) still banks the unlock.
        for (let i = 0; i < ITEMS.length && !slammed; i++) {
          const it = ITEMS[i];
          const skipUnlock = !it || it.emblem || it.role === "SPECIAL" || it.id === "tg";
          const missingRecipe = !it || !it.a || !it.b;
          if (skipUnlock || missingRecipe)
            continue;

          if (giveCraft("ziggs", it.id, unlockNote))
            slammed = true;
        }
      }

    }

    // Tank line: Kobuko first.
    fillHolder("kobuko", "tank");

    // Damage line: Ziggs first always; Teemo when owned; then Seraphine → Tristana (fill each to 3).
    const damageLine = onBoard("teemo")
      ? ["ziggs", "teemo", "seraphine", "tristana"]
      : ["ziggs", "seraphine", "tristana"];
    damageLine.forEach((uid) => { fillHolder(uid, "damage"); });

    // Leftovers only when every on-board primary is full.

    if (primaryHoldersFull()) {
      ["lulu", "garen", "swain"].forEach((uid) => {
        if (!onBoard(uid) || openSlots(uid) <= 0)
          return;

        // Prefer type by unit: Lulu parks damage; Garen/Swain take tank then any.
        if (uid === "lulu")
          fillHolder("lulu", "damage");
        else
          fillHolder(uid, "tank");

        if (openSlots(uid) > 0)
          fillHolder(uid, "damage");
      });
    } else if (!onBoard("ziggs") && !onBoard("kobuko") && !onBoard("teemo")) {
      const noCarryPrimaries = !onBoard("seraphine") && !onBoard("tristana");
      // No primary on board — temporary crafts on Garen/Swain so comps are not wasted.

      if (noCarryPrimaries) {
        ["garen", "swain"].forEach((uid) => {
          if (!onBoard(uid) || openSlots(uid) <= 0)
            return;

          const before = recs.length;
          tryBisThenType(uid, "tank");
          if (recs.length === before)
            tryBisThenType(uid, "damage");

          for (let i = before; i < recs.length; i++) {
            recs[i].temporary = true;
            recs[i].note = "temporary holder";
          }
        });
      }

    }

    return recs;
  }

  assignItemsFromState(st: CoachState, sellIds?: string[]): HyperpopAssignRec[] {
    const boardIds = set19HyperpopRerollStrategy.suggestedBoardIds(st);
    const board: HyperpopAssignUnit[] = [];
    const bench: HyperpopAssignUnit[] = [];
    const sell = sellIds || [];
    // Units the coach is BENCH-selling this round.
    const spots = set19HyperpopRerollStrategy.placementNotes(st.placed || [], st);
    (spots.notes || []).forEach((line) => {
      const m = /^BENCH (.+)$/.exec(line);
      if (!m || / unit/.test(m[1]))
        return;

      activeUnits().forEach((u) => {
        if (u.name === m[1] && sell.indexOf(u.id) < 0)
          sell.push(u.id);
      });
    });
    Object
      .keys(st.stars || {})
      .forEach((id) => {
      if (!((st.stars[id] || 0) > 0) || !UNIT[id])
        return;

      const items = worn(st, id)
        .filter((e) => e.kind === "item")
        .map((e) => e.id);
      const row: HyperpopAssignUnit = { id: id, stars: st.stars[id], items: items };
      const placed = (st.placed || []).some((p) => p.id === id);
      if (placed && boardIds[id])
        board.push(row);
      else if (!placed || !boardIds[id])
        bench.push(row);
    });
    const components: string[] = [];
    Object
      .keys(st.comps || {})
      .forEach((c) => {
      for (let n = 0; n < (st.comps[c] || 0); n++)
        components.push(c);
    });
    // Include worn components in the craft pool (same as suggestBuilds).
    activeUnits().forEach((u) => {
      worn(st, u.id).forEach((e) => {
        if (e.kind === "comp")
          components.push(e.id);
      });
    });
    return hyperpopItemsPolicy.assignItems({
      board: board,
      bench: bench,
      components: components,
      stage: String(st.stage || ""),
      sell: sell
    });
  }

  holderBisList(uid: string): string[] {
    return (hyperpopRerollConstants.BIS[uid] || []).slice();
  }

  /** True if iid is in the holder's BiS primary or fallback list. */
  itemInHolderBuild(uid: string, iid: string): boolean {
    return ((hyperpopRerollConstants.BIS[uid] || []).indexOf(iid) >= 0)
      ? true
      : uid === "seraphine" && iid === "dcap";
  }

  holderPriorityIndex(uid: string): number {
    const i = hyperpopRerollConstants
      .ITEM_PRIO
      .indexOf(uid);
    return i >= 0
      ? i
      : ITEM_PRIO_FALLBACK;
  }

  holderKeepsItem(uid: string, iid: string): boolean {
    return hyperpopItemsPolicy.itemInHolderBuild(uid, iid);
  }

  nextMissingBis(st: CoachState, uid: string): string | null {
    const bis = hyperpopItemsPolicy.holderBisList(uid);
    for (let i = 0; i < bis.length; i++) {
      const iid = bis[i];
      if (hyperpopItemsPolicy.wornItemCopies(st, uid, iid)
        < hyperpopItemsPolicy.maxItemCopies(uid, iid))
        return iid;
    }
    return null;
  }

  reforgerCount(st: CoachState): number {
    return Math.max(0, num(st.reforger, 0));
  }

  cloneEquipState(st: CoachState): CoachState {
    const gear: Record<string, (Equip | null)[]> = {};
    const src = sanitizeGear(st.gear);
    Object
      .keys(src)
      .forEach((id) => {
      gear[id] = src[id].map((e) => (e
        ? { kind: e.kind, id: e.id }
        : null));
    });
    return Object.assign({}, st, {
      comps: Object.assign({}, st.comps),
      loot: sanitizeLoot(st.loot).map((e) => (e
        ? { kind: e.kind, id: e.id }
        : null)),
      gear: gear,
      placed: (st.placed || []).map((p) => Object.assign({}, p, { pos: p.pos
        ? [p.pos[0], p.pos[1]]
        : p.pos })),
      stars: Object.assign({}, st.stars)
    });
  }

  applyCompPlace(st: CoachState, compId: string, unitId: string, lootIndex?: number | null): boolean {
    const row = st.gear[unitId] || [null, null, null];
    const empty = row.indexOf(null);
    if (empty < 0)
      return false;

    if (lootIndex != null) {
      const loot = sanitizeLoot(st.loot);
      const eq = loot[lootIndex];
      if (!eq || eq.kind !== "comp" || eq.id !== compId)
        return false;

      row[empty] = { kind: "comp", id: compId };
      loot[lootIndex] = null;
      st.loot = loot;
      st.gear[unitId] = row;
      return true;
    }

    if (!((st.comps[compId] || 0) > 0))
      return false;

    st.comps[compId] = (st.comps[compId] || 0) - 1;
    row[empty] = { kind: "comp", id: compId };
    st.gear[unitId] = row;
    return true;
  }

  applyGearMove(st: CoachState, fromId: string, toId: string | null, eqId: string): boolean {
    const src = st.gear[fromId] || [null, null, null];
    let si = -1;
    for (let i = 0; i < src.length; i++) {

      if (src[i] && src[i]!.id === eqId) {
        si = i;
        break;
      }

    }
    if (si < 0)
      return false;

    const eq = src[si]!;
    src[si] = null;
    st.gear[fromId] = src;
    if (!toId)
      return true;

    const dest = st.gear[toId] || [null, null, null];
    const empty = dest.indexOf(null);
    if (empty < 0)
      return false;

    dest[empty] = eq;
    st.gear[toId] = dest;
    return true;
  }

  canMoveItem(st: CoachState, fromId: string, toId: string, iid: string): boolean {
    if (!(st.stars[fromId] > 0) || !(st.stars[toId] > 0))
      return false;

    if (!set19HyperpopRerollStrategy.onSuggestedBoard(st, fromId)
      || !set19HyperpopRerollStrategy.onSuggestedBoard(st, toId))
      return false;

    if (set19HyperpopRerollStrategy
      .LEFTOVER_ITEM_HOLDERS
      .indexOf(toId) >= 0)
      return false;

    // Rule 2: item must be in the target's build (or fallback list).
    if (!hyperpopItemsPolicy.itemInHolderBuild(toId, iid))
      return false;

    const fromPrio = hyperpopItemsPolicy.holderPriorityIndex(fromId);
    const toPrio = hyperpopItemsPolicy.holderPriorityIndex(toId);
    const inFromBuild = hyperpopItemsPolicy.itemInHolderBuild(fromId, iid);

    // Rule 3: item not in source build/fallback, OR source is strictly lower priority than target.
    return (inFromBuild && !(fromPrio > toPrio))
      ? false
      : (hyperpopItemsPolicy.holdsItemAtCap(st, toId, iid))
      ? false
      : (freeSlots(st, toId) <= 0 || holdsTg(st, toId))
      ? false
      : (!ITEM[iid])
      ? false
      : (!inFromBuild)
      ? true
      : toPrio < fromPrio;
  }

  ziggsCompletedCount(st: CoachState): number {
    return worn(st, "ziggs")
      .filter((e) => e.kind === "item")
      .length;
  }

  needsKobukoUnlockItem(st: CoachState): boolean {
    return !(st
      .stars
      .kobuko > 0)
      && (st
        .stars
        .ziggs || 0) >= 1
      && hyperpopItemsPolicy.ziggsCompletedCount(st) === 0;
  }

  ziggsKeepsEarlyAp(st: CoachState): boolean {
    return !(st
      .stars
      .kobuko > 0) && (st
      .stars
      .ziggs || 0) >= 1;
  }

  kobukoCompletedCount(st: CoachState): number {
    return worn(st, "kobuko")
      .filter((e) => e.kind === "item")
      .length;
  }

  kobukoKeepsItemsUntilFull(st: CoachState): boolean {
    return (st
      .stars
      .kobuko || 0) > 0
      && hyperpopItemsPolicy.kobukoCompletedCount(st) < 3;
  }

  canHoldEmblemTrait(uid: string, it: ItemDef | null | undefined): boolean {
    return (!it || !it.emblem || !it.trait)
      ? true
      : !!UNIT[uid] && UNIT[uid]
        .traits
        .indexOf(it.trait) < 0;
  }

  emblemBonus(st: CoachState): TraitBonus {
    const extra: TraitBonus = {};
    activeUnits().forEach((u) => {
      if (!set19HyperpopRerollStrategy.onBoard(st, u.id))
        return;

      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id] || !ITEM[e.id].trait)
          return;

        const trait = ITEM[e.id].trait;
        if (u
          .traits
          .indexOf(trait) >= 0)
          return;

        extra[trait] = (extra[trait] || 0) + 1;
      });
    });
    return extra;
  }

  itemRank(uid: string, iid: string): number {
    return itemEquipRank(uid, iid);
  }

  upgradeOff(st: CoachState, uid: string, incomingId: string | null | undefined): string | null {
    if (!incomingId || !ITEM[incomingId] || incomingId === "tg" || holdsTg(st, uid))
      return null;

    const held = worn(st, uid).filter((e) => e.kind === "item");
    if (held.length < 3)
      return null;

    const inRank = hyperpopItemsPolicy.itemRank(uid, incomingId);
    if (inRank >= ITEM_RANK_NONE)
      return null;

    let worst: string | null = null;
    let worstRank = -1;
    for (let i = 0; i < held.length; i++) {
      const iid = held[i].id;
      if (iid === incomingId)
        return null;

      const r = hyperpopItemsPolicy.itemRank(uid, iid);

      if (r > worstRank) {
        worstRank = r;
        worst = iid;
      }

    }
    return (!worst || inRank >= worstRank)
      ? null
      : worst;
  }

  holderScore(uid: string, it: ItemDef, st: CoachState, fromId?: string | null, extraZiggs?: number): number {
    const prioIdx = set19HyperpopRerollStrategy
      .itemPrioFor(st)
      .indexOf(uid);
    const pIdx = prioIdx >= 0
      ? prioIdx
      : ITEM_PRIO_FALLBACK;
    // Tier 0: Kobuko unlock — first completed item on owned Ziggs before Kobuko.

    const ziggsUnlockItem = uid === "ziggs" && hyperpopItemsPolicy.needsKobukoUnlockItem(st);

    if (ziggsUnlockItem && it.role !== "SPECIAL" && !it.emblem && it.id !== "tg") {
      const zItems = hyperpopItemsPolicy.ziggsCompletedCount(st) + (extraZiggs || 0);
      if (uid === fromId && zItems <= 1)
        return 0;

      if (uid !== fromId && zItems === 0)
        return 0;
    }

    // Tier 0b: until Kobuko is owned, Ziggs keeps his own BiS / unlock bank (not Seraphine/Teemo BiS).
    const ziggsKeepsAp = uid === "ziggs" && hyperpopItemsPolicy.ziggsKeepsEarlyAp(st);

    if (ziggsKeepsAp && it.role === "CARRY" && !it.emblem && it.id !== "tg") {
      const ziggsBis = set19HyperpopRerollStrategy
        .BIS
        .ziggs || [];
      const unlockBank = hyperpopItemsPolicy.completedItemCount(st, "ziggs") === 0;

      if (ziggsBis.indexOf(it.id) >= 0 || unlockBank) {
        const rank = hyperpopItemsPolicy.itemRank(uid, it.id);
        return rank < ITEM_RANK_NONE
          ? rank
          : 5;
      }

    }

    // Park Teemo BiS on Lulu before Teemo unlocks (even while primary holders still have open slots).
    const luluTeemoPark = uid === "lulu" && !(st
      .stars
      .teemo > 0) && it.role === "CARRY" && it.id !== "tg"
      && UNIT
        .teemo
        .ranked
        .indexOf(it.id) >= 0;
    if (luluTeemoPark)
      return HOLDER_SCORE_TEEMO_PARK;

    if (!hyperpopItemsPolicy.unitAcceptsItem(st, uid, it.id))
      return HOLDER_SCORE_WRONG_ROLE + pIdx;

    const isTank = set19HyperpopRerollStrategy
      .TANK_IDS
      .indexOf(uid) >= 0;
    const isCarry = hyperpopItemsPolicy.isCarryItemHolder(uid);
    const wrongRole = (it.role === "CARRY" && isTank) || (it.role === "TANK" && isCarry);
    if (wrongRole)
      return HOLDER_SCORE_WRONG_ROLE + pIdx;

    // Fill-to-3 is enforced in suggestBuilds (fillHolder), not here — otherwise Tristana BiS
    // (IE) would incorrectly slam onto an unfinished Ziggs and flip-flop with Seraphine.

    const rank = hyperpopItemsPolicy.itemRank(uid, it.id);
    const stars = Math.max(0, st.stars[uid] || 0);
    // Ranked BiS: live itemPrioFor(st), in-unit BiS rank, then star level (more stars = lower/better score).

    if (rank < ITEM_RANK_NONE) {
      return HOLDER_SCORE_RANKED_BASE + pIdx * HOLDER_SCORE_PRIO_STEP + rank - stars * HOLDER_SCORE_STAR_STEP;
    }

    // Unranked damage: Ziggs first, then Teemo (if owned) → Seraphine → Tristana.

    if (hyperpopItemsPolicy.isDamageItem(it.id)) {
      const dmgLine = (st
        .stars
        .teemo || 0) > 0
        ? ["ziggs", "teemo", "seraphine", "tristana"]
        : ["ziggs", "seraphine", "tristana"];
      const dIdx = dmgLine.indexOf(uid);
      if (dIdx >= 0)
        return HOLDER_SCORE_UNRANKED + dIdx;
    }

    const roleList = it.role === "TANK"
      ? hyperpopRerollConstants.TANK_IDS
      : set19HyperpopRerollStrategy
        .CARRY_IDS
        .concat(hyperpopRerollConstants.EARLY_CARRY);
    const rIdx = roleList.indexOf(uid);
    return (rIdx >= 0)
      ? HOLDER_SCORE_UNRANKED + rIdx
      : HOLDER_SCORE_NEUTRAL + pIdx;
  }

  emblemCandidates(it: ItemDef, st: CoachState, fromId: string | null, claimed: ClaimMap, ignoreSlots: boolean): string[] {
    const strat = hyperpopItemsPolicy;
    const itemPrio = strat.itemPrioFor(st);
    const prio = it.trait === "Hyperpop"
      ? itemPrio
      : hyperpopRerollConstants
        .TANK_IDS
        .concat(itemPrio);
    const rest = activeUnits().map((u) => u.id);
    const seen: Record<string, boolean> = {};
    return prio
      .concat(rest)
      .filter((id) => {
      if (seen[id])
        return false;

      seen[id] = true;
      const claimedId = !!(claimed && claimed[id]);
      if (id === fromId || !(st.stars[id] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, id) || claimedId)
        return false;

      if (!strat.canHoldEmblemTrait(id, it))
        return false;

      if (holdsTg(st, id))
        return false;

      const _cb29 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
      return (_cb29)
        ? false
        : ignoreSlots || freeSlots(st, id) > 0;
    });
  }

  emblemAction(it: ItemDef, st: CoachState, lootIndex: number, eclipse: EclipsePlan): { text: string; why: string; place: PlaceAction | null } {
    const strat = hyperpopItemsPolicy;
    const dest = strat.itemDest(it, null, st, eclipse, {});

    if (dest) {
      return { text: `PLACE ${it.name} on ${UNIT[dest].name}`, why: strat.placeItemWhy(it, dest, st), place: { loot: lootIndex, unit: dest } };
    }

    const full = strat.emblemCandidates(it, st, null, {}, true)[0];

    return (full)
      ? {
        text: `PUT ${it.name} on ${UNIT[full].name} — no free slot, swap out the weakest item first`,
        why: strat.emblemWhy(it, full),
        place: null
      }
      : {
      text: `PARK ${it.name} on the bench — no unit on your board can use it yet`,
      why: it.trait
        ? `needs a board unit without ${it.trait}`
        : "no emblem holder",
      place: null
    };
  }

  completedLootAction(it: ItemDef, st: CoachState, lootIndex: number, eclipse: EclipsePlan): { text: string; why: string; place: PlaceAction | null } {
    const strat = hyperpopItemsPolicy;
    const dest = strat.itemDest(it, null, st, eclipse, {});
    const destReady = dest && (st.stars[dest] > 0) && set19HyperpopRerollStrategy.canReceiveItems(st, dest) && !holdsTg(st, dest)
      && (it.id === "tg"
        ? freeSlots(st, dest) >= 3
        : freeSlots(st, dest) > 0);

    if (destReady) {
      return {
        text: `PLACE ${it.name} on ${UNIT[dest].name}`,
        why: strat.placeItemWhy(it, dest, st),
        place: { loot: lootIndex, unit: dest }
      };
    }

    // Thief's Gloves needs a carrier with ALL slots empty. The state is known here, so never tell the player to wait:
    // either a unit has 3 empty slots now (PLACE above) or the gloves stay on the bench with the reason.

    if (it.id === "tg") {
      return {
        text: `HOLD ${it.name} on bench`,
        why: strat.thiefGlovesHoldWhy(st),
        place: null
      };
    }

    if (dest && (st.stars[dest] > 0) && set19HyperpopRerollStrategy.canReceiveItems(st, dest) && !holdsTg(st, dest)) {
      return {
        text: `PUT ${it.name} on ${UNIT[dest].name} — no free slot, swap out the weakest item first`,
        why: strat.placeItemWhy(it, dest, st),
        place: null
      };
    }

    // relocateDest only returns a unit that has a free slot right now, so this is a real PLACE, not a "when a slot opens" wait.
    const holder = strat.relocateDest(st, it, null, eclipse, {});

    return (holder)
      ? {
        text: `PLACE ${it.name} on ${UNIT[holder].name}`,
        why: strat.placeItemWhy(it, holder, st),
        place: { loot: lootIndex, unit: holder }
      }
      : {
      text: `PARK ${it.name} on the bench — no board holder yet`,
      why: "wait for a comp unit",
      place: null
    };
  }

  /** Thief's Gloves carriers in preference order: the damage carries (Kobuko/tanks, Ziggs's unlock bank and Lulu's Teemo park never take it). */
  thiefGlovesHolders(): string[] {
    return hyperpopRerollConstants
      .CARRY_IDS
      .slice();
  }

  /** Thief's Gloves carriers that are owned and on the suggested board (empty or not). */
  thiefGlovesPresent(st: CoachState): string[] {
    return hyperpopItemsPolicy
      .thiefGlovesHolders()
      .filter((id) => (st.stars[id] > 0) && set19HyperpopRerollStrategy.onSuggestedBoard(st, id));
  }

  /** "Tristana has 2 of 3 slots filled" / "Tristana holds Thief's Gloves" for the HOLD reason. */
  thiefGlovesUnitState(st: CoachState, uid: string): string {
    return holdsTg(st, uid)
      ? `${UNIT[uid].name} holds Thief's Gloves`
      : `${UNIT[uid].name} has ${worn(st, uid).length} of ${GEAR_SLOTS} slots filled`;
  }

  /** Why the gloves stay on the bench: which carriers are in play and what fills their slots. */
  thiefGlovesHoldWhy(st: CoachState): string {
    const present = hyperpopItemsPolicy.thiefGlovesPresent(st);
    const names = hyperpopItemsPolicy
      .thiefGlovesHolders()
      .map((id) => UNIT[id].name);
    const last = names.pop();
    const base = (present.length)
      ? `no unit has ${GEAR_SLOTS} free slots — ${present
        .map((id) => hyperpopItemsPolicy.thiefGlovesUnitState(st, id))
        .join(", ")}`
      : `no ${names.join(", ")} or ${last} on your board`;
    const spare = activeUnits().some((u) => holdsTg(st, u.id));
    return spare
      ? `extra copy — ${base}`
      : base;
  }

  /** PLACE reason for the gloves: a unit that is empty now, and which fuller carriers were skipped. */
  thiefGlovesPlaceWhy(st: CoachState, dest: string): string {
    const present = hyperpopItemsPolicy.thiefGlovesPresent(st);
    const skipped = present
      .slice(0, Math.max(0, present.indexOf(dest)))
      .map((id) => hyperpopItemsPolicy.thiefGlovesUnitState(st, id));
    return (skipped.length)
      ? `${UNIT[dest].name} is the next carrier with ${GEAR_SLOTS} empty slots — ${skipped.join(", ")}`
      : (present.length === 1)
      ? `only carrier with ${GEAR_SLOTS} empty slots`
      : `${GEAR_SLOTS} empty slots`;
  }

  emblemWhy(it: ItemDef, dest: string): string {
    const trait = it.trait || "";
    if (!trait)
      return "emblem holder";

    const tracked = set19HyperpopRerollStrategy
      .TARGET_TRAITS
      .some((t) => t.name === trait);
    return tracked
      ? `activates ${trait}`
      : `off-comp emblem — +1 ${trait} on ${UNIT[dest].name}`;
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    // Emblems: every emblem gets a holder derived from unit trait data + the strategy's board.
    // An emblem only adds a trait stack on a unit that does NOT already have that trait.

    if (it.emblem) {
      // Already on a valid non-trait holder — keep it there (never ping-pong).
      return (fromId != null && hyperpopItemsPolicy.canHoldEmblemTrait(fromId, it))
        ? null
        : hyperpopItemsPolicy.emblemCandidates(it, st, fromId, claimed, false)[0] || null;
    }

    const itemPrio = hyperpopItemsPolicy.itemPrioFor(st);
    const want = it.id === "tg"
      ? hyperpopRerollConstants.CARRY_IDS
      : it.role === "SPECIAL"
        ? itemPrio
        : it.role === "TANK"
          ? hyperpopRerollConstants.TANK_IDS
          : set19HyperpopRerollStrategy
            .CARRY_IDS
            .concat(hyperpopRerollConstants.EARLY_CARRY);
    function ok(id: string): boolean {
      if (id === fromId || claimed[id])
        return false;

      const luluPark = id === "lulu" && !(st
        .stars
        .teemo > 0) && it.role === "CARRY" && it.id !== "tg"
        && UNIT
          .teemo
          .ranked
          .indexOf(it.id) >= 0
        && (st
          .stars
          .lulu || 0) > 0
        && set19HyperpopRerollStrategy.canReceiveItems(st, id);
      return (!luluPark && !hyperpopItemsPolicy.unitAcceptsItem(st, id, it.id))
        ? false
        : (want.indexOf(id) < 0 && itemPrio.indexOf(id) < 0)
        ? false
        : (holdsTg(st, id))
        ? false
        : (it.id === "tg")
        ? freeSlots(st, id) >= 3
        : (hyperpopItemsPolicy.holdsItemAtCap(st, id, it.id))
        ? false
        : freeSlots(st, id) > 0;
    }

    if (it.id === "tg" || it.role === "SPECIAL") {
      return (fromId != null && want.indexOf(fromId) >= 0)
        ? null
        : want.filter(ok)[0] || null;
    }

    const stratDest = hyperpopItemsPolicy;
    function destRank(id: string, sc: number): number {
      const tie = hyperpopRerollConstants
        .HOLDER_TIEBREAK
        .indexOf(id);
      const tieN = tie >= 0
        ? tie
        : DEST_RANK_TIE_FALLBACK;
      return sc * DEST_RANK_SCORE_WEIGHT + tieN * DEST_RANK_TIE_WEIGHT + hyperpopComponentsPolicy.boardSlotKey(st, id);
    }
    const fromScore = fromId != null
      ? stratDest.holderScore(fromId, it, st, fromId)
      : HOLDER_SCORE_WRONG_ROLE;
    let bestId: string | null = null;
    let bestRank = HOLDER_SCORE_WRONG_ROLE * DEST_RANK_SCORE_WEIGHT;
    itemPrio.forEach((id) => {
      if (!ok(id))
        return;

      const sc = stratDest.holderScore(id, it, st, fromId);
      // Never route onto wrong-role. MOVEs need strictly better holderScore (stay put on ties).
      if (sc >= HOLDER_SCORE_WRONG_ROLE)
        return;

      if (fromId != null && sc >= fromScore)
        return;

      const rank = destRank(id, sc);
      if (rank >= bestRank)
        return;

      bestRank = rank;
      bestId = id;
    });
    return bestId;
  }

  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    const dest = hyperpopItemsPolicy.itemDest(it, fromId, st, eclipse, claimed);
    if (dest && dest !== fromId && freeSlots(st, dest) > 0 && !holdsTg(st, dest))
      return dest;

    if (it.emblem)
      return null;

    // Fallback for displaced SWAP items: pick best valid non-wrong-role open holder (never cross roles).
    const itemPrio = hyperpopItemsPolicy.itemPrioFor(st);
    let bestId: string | null = null;
    let bestScore = HOLDER_SCORE_WRONG_ROLE;
    for (let i = 0; i < itemPrio.length; i++) {
      const id = itemPrio[i];
      if (id === fromId)
        continue;

      if (claimed[id])
        continue;

      if (!hyperpopItemsPolicy.unitAcceptsItem(st, id, it.id))
        continue;

      if (holdsTg(st, id))
        continue;

      if (it.id === "tg"
        ? freeSlots(st, id) < 3
        : freeSlots(st, id) <= 0)
        continue;

      if (hyperpopItemsPolicy.holdsItemAtCap(st, id, it.id))
        continue;

      const sc = hyperpopItemsPolicy.holderScore(id, it, st, null);
      if (sc >= bestScore)
        continue;

      bestScore = sc;
      bestId = id;
    }
    return bestId;
  }

  rankedWhy(uid: string, iid: string): string {
    const r = hyperpopItemsPolicy.itemRank(uid, iid);
    return (r >= ITEM_RANK_NONE || !UNIT[uid])
      ? ""
      : (r === 0)
      ? `BiS for ${  UNIT[uid].name}`
      : `${UNIT[uid].name  } #${  r + 1}`;
  }

  placeItemWhy(it: ItemDef, dest: string | null, st: CoachState): string {
    if (!it || !dest || !UNIT[dest])
      return "";

    const ranked = hyperpopItemsPolicy.rankedWhy(dest, it.id);
    return (ranked)
      ? ranked
      : (it.emblem)
      ? hyperpopItemsPolicy.emblemWhy(it, dest)
      : (dest === "ziggs" && !(st
      .stars
      .kobuko > 0) && hyperpopItemsPolicy.ziggsCompletedCount(st) === 0)
      ? "Kobuko unlock craft"
      : (it.id === "tg")
      ? hyperpopItemsPolicy.thiefGlovesPlaceWhy(st, dest)
      : (it.role === "SPECIAL")
      ? "+1 board slot"
      : (it.role === "TANK" && dest === "kobuko")
      ? "primary tank"
      : (it.role === "TANK" && set19HyperpopRerollStrategy
        .TANK_IDS
        .indexOf(dest) >= 0)
      ? "leftover tank"
      : (it.role === "CARRY" && set19HyperpopRerollStrategy
        .CARRY_IDS
        .indexOf(dest) >= 0)
      ? "free carry slot"
      : "free slot";
  }

  moveItemWhy(it: ItemDef, fromId: string, destId: string | null): string {
    if (!it)
      return "";

    if (!destId)
      return "wrong holder";

    const ranked = hyperpopItemsPolicy.rankedWhy(destId, it.id);
    return (ranked)
      ? ranked
      : (it.emblem)
      ? hyperpopItemsPolicy.emblemWhy(it, destId)
      : (it.role === "TANK" && (set19HyperpopRerollStrategy
      .CARRY_IDS
      .indexOf(fromId) >= 0 || set19HyperpopRerollStrategy
      .EARLY_CARRY
      .indexOf(fromId) >= 0))
      ? "tank item off carry"
      : (it.role === "CARRY" && set19HyperpopRerollStrategy
        .TANK_IDS
        .indexOf(fromId) >= 0)
      ? "carry item off tank"
      : "better holder";
  }

  swapOffClause(st: CoachState, uid: string, offId: string, eclipse: EclipsePlan): string {
    const it = ITEM[offId];
    const name = it
      ? it.name
      : offId;
    const dest = hyperpopItemsPolicy.relocateDest(st, it, uid, eclipse, {});
    return (dest)
      ? `SWAP ${  name  } off ${  UNIT[uid].name  } onto ${  UNIT[dest].name}`
      : `SWAP ${  name  } off ${  UNIT[uid].name  } to the bench`;
  }

  /**
   * Completed tank items worn by a carry (Ziggs, Seraphine, Tristana, Teemo, ...) belong on a tank holder
   * (Kobuko first), even when the item is not in Kobuko's BiS list. `done` are MOVE notes already emitted
   * (they are skipped and already fill their destination slot).
   */
  tankOffCarryPlan(st: CoachState, done?: CoachNote[]): Array<{ from: string; to: string; item: string }> {
    const plan: Array<{ from: string; to: string; item: string }> = [];
    const eclipse = eclOf(st);
    const claimed: ClaimMap = {};
    const pendingIn: Record<string, number> = {};
    const handled: Record<string, boolean> = {};
    (done || []).forEach((n) => {
      if (typeof n !== "object" || !n.move || n
        .move
        .kind !== "item")
        return;

      handled[`${n
        .move
        .from}:${n
        .move
        .item}`] = true;
      if (n
        .move
        .to)
        pendingIn[n.move.to] = (pendingIn[n.move.to] || 0) + 1;
    });
    const carries = set19HyperpopRerollStrategy
      .CARRY_IDS
      .concat(set19HyperpopRerollStrategy.EARLY_CARRY);
    activeUnits().forEach((u) => {
      const fromCarry = carries.indexOf(u.id) >= 0 && st.stars[u.id] > 0 && set19HyperpopRerollStrategy.onSuggestedBoard(st, u.id);
      if (!fromCarry)
        return;

      worn(st, u.id).forEach((e) => {
        const it = e.kind === "item"
          ? ITEM[e.id]
          : null;
        if (!it || it.role !== "TANK" || it.emblem || it.id === "tg")
          return;

        if (handled[`${u.id}:${it.id}`])
          return;

        const dest = hyperpopItemsPolicy.itemDest(it, u.id, st, eclipse, claimed);
        const tankDest = !!dest && set19HyperpopRerollStrategy
          .TANK_IDS
          .indexOf(dest) >= 0 && set19HyperpopRerollStrategy.onSuggestedBoard(st, dest);
        if (!dest || !tankDest || freeSlots(st, dest) - (pendingIn[dest] || 0) <= 0)
          return;

        pendingIn[dest] = (pendingIn[dest] || 0) + 1;
        if (freeSlots(st, dest) - pendingIn[dest] <= 0)
          claimed[dest] = true;

        plan.push({ from: u.id, to: dest, item: it.id });
      });
    });
    return plan;
  }

  /**
   * No Reforger (or none left): tell the player which tank items sit on a carry and where they belong.
   * Plain MOVE line with no move payload (nothing to click, no reforger spent).
   */
  needReforgerNotes(st: CoachState, done?: CoachNote[]): CoachNote[] {
    const why = hyperpopItemsPolicy.reforgerCount(st) < 1
      ? "tank item off carry; needs a Reforger, you have 0"
      : "tank item off carry; needs another Reforger";
    return hyperpopItemsPolicy
      .tankOffCarryPlan(st, done)
      .map((p) => ({
      text: `MOVE ${ITEM[p.item].name} off ${UNIT[p.from].name} onto ${UNIT[p.to].name}`,
      why: why
    }));
  }
  itemNotes(st: CoachState): CoachNote[] {
    const notes: CoachNote[] = [];
    const strat = hyperpopItemsPolicy;
    const reforgers = strat.reforgerCount(st);
    // RULE: MOVE requires a reforger/remover. With 0, emit no clickable MOVE; only tell the player about
    // tank items stuck on a carry so they know what to fix once a Reforger arrives.
    if (reforgers < 1)
      return strat.needReforgerNotes(st);

    const eclipse = eclOf(st);
    const claimed: ClaimMap = {};
    const pendingIn: Record<string, number> = {};
    function openSlots(id: string): number {
      return Math.max(0, freeSlots(st, id) - (pendingIn[id] || 0));
    }
    function claimIncoming(id: string | null | undefined): void {
      if (!id)
        return;

      pendingIn[id] = (pendingIn[id] || 0) + 1;
      if (openSlots(id) <= 0)
        claimed[id] = true;
    }
    let movesLeft = reforgers;
    function alreadyMoved(fromId: string, toId: string | null, iid: string): boolean {
      return notes.some((n) => typeof n === "object" && n.move && n
        .move
        .kind === "item"
        && n
          .move
          .item === iid && n
          .move
          .from === fromId && n
          .move
          .to === toId);
    }
    function pushBisMove(fromId: string, toId: string, iid: string, why: string): void {
      if (movesLeft <= 0)
        return;

      if (!strat.canMoveItem(st, fromId, toId, iid))
        return;

      if (openSlots(toId) <= 0)
        return;

      if (alreadyMoved(fromId, toId, iid))
        return;

      const it = ITEM[iid];
      if (!it)
        return;

      // No-reversal: simulate MOVE; drop if dest would send it back / elsewhere.
      const sim = strat.cloneEquipState(st);
      if (!strat.applyGearMove(sim, fromId, toId, iid))
        return;

      if (hyperpopComponentsPolicy.reversesAfterEquip(sim, toId, iid, "item"))
        return;

      notes.push({
        text: `MOVE ${it.name} off ${UNIT[fromId].name} onto ${UNIT[toId].name}`,
        why: why,
        move: { kind: "item", from: fromId, to: toId, item: iid }
      });
      claimIncoming(toId);
      movesLeft -= 1;
    }

    // Priority 1: assignItems MOVE list (BiS-gated via canMoveItem; never Ziggs→lower).
    const assigned = strat.assignItemsFromState(st);
    assigned.forEach((rec) => {
      if (movesLeft <= 0)
        return;

      const isMove = rec.kind === "move" && !!rec.item && !!rec.from && !!rec.to;
      if (!isMove)
        return;

      pushBisMove(rec.from!, rec.to!, rec.item!, rec.note || "better BiS holder");
    });

    // Priority 2: emblem wrong-trait strips + BiS-legal completed-item relocates.
    const protectKobuko = strat.kobukoKeepsItemsUntilFull(st);
    activeUnits().forEach((u) => {
      if (movesLeft <= 0 || !(st.stars[u.id] > 0))
        return;

      worn(st, u.id).forEach((e) => {
        if (movesLeft <= 0 || e.kind !== "item" || !ITEM[e.id])
          return;

        const it = ITEM[e.id];
        if (it.role === "SPECIAL")
          return;

        // Never strip Kobuko until he holds 3 completed items (tank fill-first).
        if (protectKobuko && u.id === "kobuko")
          return;

        if (it.emblem) {
          // Only move an emblem worn by a unit that already has that trait (adds no stack there).
          if (strat.canHoldEmblemTrait(u.id, it))
            return;

          const eDest = strat.itemDest(it, u.id, st, eclipse, claimed);
          if (eDest === u.id)
            return;

          if (!eDest) {
            notes.push({
              text: `MOVE ${it.name} off ${u.name} to the bench`,
              why: `${u.name} already has ${it.trait}`,
              move: { kind: "item", from: u.id, to: null, item: it.id }
            });
            movesLeft -= 1;
            return;
          }

          if (openSlots(eDest) <= 0)
            return;

          notes.push({
            text: `MOVE ${it.name} off ${u.name} onto ${UNIT[eDest].name}`,
            why: strat.moveItemWhy(it, u.id, eDest),
            move: { kind: "item", from: u.id, to: eDest, item: it.id }
          });
          claimIncoming(eDest);
          movesLeft -= 1;
          return;
        }

        // Completed items: only to a higher-priority BiS holder (never non-BiS redirects).
        const prio = strat.itemPrioFor(st);
        for (let i = 0; i < prio.length && movesLeft > 0; i++) {
          const dest = prio[i];
          if (dest === u.id)
            continue;

          const before = notes.length;
          pushBisMove(u.id, dest, e.id, strat.moveItemWhy(it, u.id, dest));
          if (notes.length > before)
            break;
        }
      });
    });

    // Priority 3: tank items still worn by a carry go to Kobuko (a tank holder) even when not in his BiS list.
    strat
      .tankOffCarryPlan(st, notes)
      .forEach((p) => {
      if (movesLeft <= 0 || openSlots(p.to) <= 0)
        return;

      const sim = strat.cloneEquipState(st);
      if (!strat.applyGearMove(sim, p.from, p.to, p.item))
        return;

      notes.push({
        text: `MOVE ${ITEM[p.item].name} off ${UNIT[p.from].name} onto ${UNIT[p.to].name}`,
        why: strat.moveItemWhy(ITEM[p.item], p.from, p.to),
        move: { kind: "item", from: p.from, to: p.to, item: p.item }
      });
      claimIncoming(p.to);
      movesLeft -= 1;
    });

    // Worn components: MOVE only with reforger (already gated above) to a strictly better BiS holder.
    activeUnits().forEach((u) => {
      if (movesLeft <= 0)
        return;

      const canStrip = (st.stars[u.id] > 0) && set19HyperpopRerollStrategy.onSuggestedBoard(st, u.id);
      if (!canStrip)
        return;

      worn(st, u.id).forEach((e) => {
        if (movesLeft <= 0 || e.kind !== "comp")
          return;

        const dest = hyperpopComponentsPolicy.compMoveDest(e.id, u.id, st);
        if (!dest || openSlots(dest) <= 0)
          return;

        if (alreadyMoved(u.id, dest, e.id))
          return;

        // No-reversal: simulate MOVE; drop if dest would immediately send it elsewhere.
        const sim = strat.cloneEquipState(st);
        if (!strat.applyGearMove(sim, u.id, dest, e.id))
          return;

        if (hyperpopComponentsPolicy.reversesAfterEquip(sim, dest, e.id, "comp"))
          return;

        const full = compFull(e.id);
        const why = hyperpopComponentsPolicy.placeCompWhy(e.id, dest, "", st);
        notes.push({
          text: `MOVE ${full} off ${u.name} onto ${UNIT[dest].name}`,
          why: why,
          move: { kind: "item", from: u.id, to: dest, item: e.id }
        });
        claimIncoming(dest);
        movesLeft -= 1;
      });
    });

    // Tank items still stuck on a carry after the Reforgers are spent: say so (no payload, nothing to click).
    return notes.concat(strat.needReforgerNotes(st, notes));
  }

}
var hyperpopItemsPolicy = new HyperpopItemsPolicy();
