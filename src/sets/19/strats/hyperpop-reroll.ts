/* Set 19 — Hyperpop Reroll strategy (Comp A, "Hype Train").
   Comp A from req/set19-strategy.md. Pivot tips are STRATEGY-only (never auto-switch).
   No Contested field / checkbox — pivots use board / stage state plus a text scout line.
   PROVISIONAL: refresh ~Dec 15 (patch 19.2) with live MetaTFT / Blitz data.

   ITEM ASSIGNMENT ALGORITHM (assignItems — source of truth for crafts / handoff MOVEs):
   1. Only owned, unlocked units on the board can hold items. Bench never gets crafts; sell targets never get crafts.
   2. Holder priority: Ziggs > Kobuko > Teemo > Seraphine > Tristana. Lulu / Garen / Swain are leftovers —
      they receive items only when every higher-priority holder that is on the board already has 3 items.
   3. Fill a holder to 3 before the next holder of the same type:
        Damage line: Teemo if owned, else Ziggs → Seraphine → Tristana
        Tank line:   Kobuko first (then leftover tanks when primaries are full)
   4. Damage items (rb, jg, flail, nashor, dcap, shojin, morello, void, ie, lw) follow the damage line.
      Tank items (warmog, gargoyle, bramble, claw) go to Kobuko first.
   5. BiS (PROVISIONAL ~Dec 15 / 19.2): Ziggs rb/jg/flail; Kobuko warmog+2×gargoyle (fallback bramble/claw);
      Teemo nashor/jg/flail; Seraphine shojin/morello/void; Tristana ie/lw/shojin.
   6. Prefer crafting a holder's missing BiS when comps exist; else best craftable item of that type.
   7. Carries may not hold duplicates; Kobuko may (e.g. 2× Gargoyle).
   8. 2★ Ziggs with 0 finished items: top rec is slam any craftable finished item (unlocks Kobuko).
   9. When Teemo is owned and Ziggs holds JG or Flail, MOVE those to Teemo (remover / reforger).
  10. If Ziggs is only on the bench, recommend fielding him; Garen/Swain may hold a temporary craft only
      when no primary is on the board.
*/
class Set19HyperpopRerollStrategy extends StrategyBase implements Strategy {
  id = "hyperpop-reroll";
  name = "Hyperpop Reroll";

  // Tristana is a flex AD carry — not part of the 3★ gate (Mobalytics Dec 2).
  STAR3: string[] = ["ziggs", "kobuko", "lulu"];
  // Final board at 8: Teemo, Seraphine, Kobuko, Ziggs, Garen, Swain, Lulu, Tristana (Mobalytics, PROVISIONAL)
  BOARD_PRIO: string[] = ["ziggs", "seraphine", "kobuko", "lulu", "tristana", "teemo", "swain", "garen"];
  // Plan / portrait #: Ziggs → Kobuko → Teemo → Seraphine → Tristana → leftovers.
  ITEM_PRIO: string[] = ["ziggs", "kobuko", "teemo", "seraphine", "tristana", "lulu", "swain", "garen"];
  /** Fill these to 3 items before leftovers (Lulu / Swain / Garen). */
  PRIMARY_ITEM_HOLDERS: string[] = ["ziggs", "kobuko", "teemo", "seraphine", "tristana"];
  /** Only get leftover crafts after every owned primary holder is full. */
  LEFTOVER_ITEM_HOLDERS: string[] = ["lulu", "swain", "garen"];
  FRONT: string[] = ["kobuko", "swain", "garen"];
  TANK_IDS: string[] = ["kobuko", "swain", "garen"];
  CARRY_IDS: string[] = ["tristana", "teemo", "seraphine"];
  EARLY_CARRY: string[] = ["ziggs"]; // tempo holder until Teemo
  /** Damage item ids (carry / AP / AD) routed on the damage line. */
  DAMAGE_ITEM_IDS: string[] = ["rb", "jg", "flail", "nashor", "dcap", "shojin", "morello", "void", "ie", "lw"];
  /** Tank item ids routed to Kobuko first. */
  TANK_ITEM_IDS: string[] = ["warmog", "gargoyle", "bramble", "claw"];
  /** Loose components that follow the tank holder line (Kobuko first). */
  TANK_COMP_IDS: string[] = ["vest", "cloak", "belt"];
  /**
   * Deterministic tie-break when holders score equally for an item/component
   * (Ziggs > Kobuko > Teemo > Seraphine > Tristana). Independent of ownership.
   */
  HOLDER_TIEBREAK: string[] = ["ziggs", "kobuko", "teemo", "seraphine", "tristana"];
  /** PROVISIONAL: refresh ~Dec 15 (patch 19.2). */
  BIS: Record<string, string[]> = {
    ziggs: ["rb", "jg", "flail"],
    kobuko: ["warmog", "gargoyle", "gargoyle", "bramble", "claw"],
    teemo: ["nashor", "jg", "flail"],
    seraphine: ["shojin", "morello", "void"],
    tristana: ["ie", "lw", "shojin"]
  };
  /** JG / Flail move from Ziggs → Teemo once Teemo is unlocked (remover / reforger). */
  ZIGGS_TEEMO_HANDOFF: string[] = ["jg", "flail"];
  /** Live routing order for legacy holderScore paths: Teemo #3 once owned. */
  itemPrioFor(st: CoachState): string[] {
    const core = ["ziggs", "kobuko"];
    const carries = ["seraphine", "tristana"];
    const rest = ["lulu", "swain", "garen"];
    if ((st.stars.teemo || 0) > 0)
      return core.concat(["teemo"], carries, rest);

    return core.concat(carries, rest, ["teemo"]);
  }
  isPrimaryItemHolder(uid: string): boolean {
    return set19HyperpopRerollStrategy.PRIMARY_ITEM_HOLDERS.indexOf(uid) >= 0;
  }
  isCarryItemHolder(uid: string): boolean {
    return set19HyperpopRerollStrategy.CARRY_IDS.indexOf(uid) >= 0
      || set19HyperpopRerollStrategy.EARLY_CARRY.indexOf(uid) >= 0;
  }
  /** Anti-dupe for carries only; Kobuko / leftover tanks may repeat items (e.g. 2× Gargoyle). */
  allowsDuplicateItem(uid: string, _iid: string): boolean {
    return !set19HyperpopRerollStrategy.isCarryItemHolder(uid);
  }
  maxItemCopies(uid: string, iid: string): number {
    if (!set19HyperpopRerollStrategy.allowsDuplicateItem(uid, iid))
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
    return worn(st, uid).filter((e) => e.kind === "item" && e.id === iid).length;
  }
  completedItemCount(st: CoachState, uid: string): number {
    return worn(st, uid).filter((e) => e.kind === "item").length;
  }
  /** Leftover holders only after every owned primary on the board is full. */
  primariesFullForLeftovers(st: CoachState): boolean {
    const prio = set19HyperpopRerollStrategy.itemPrioFor(st);
    for (let i = 0; i < prio.length; i++) {
      const id = prio[i];
      if (!set19HyperpopRerollStrategy.isPrimaryItemHolder(id))
        continue;

      if (!(st.stars[id] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, id))
        continue;

      if (holdsTg(st, id))
        continue;

      if (set19HyperpopRerollStrategy.completedItemCount(st, id) < 3)
        return false;
    }
    return true;
  }
  /** Owned + on suggested board (BENCH / sell fodder is off the suggested board). Leftovers wait until primaries are full. */
  unitAcceptsItem(st: CoachState, uid: string): boolean {
    if (!(st.stars[uid] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, uid))
      return false;

    if (set19HyperpopRerollStrategy.LEFTOVER_ITEM_HOLDERS.indexOf(uid) >= 0
      && !set19HyperpopRerollStrategy.primariesFullForLeftovers(st))
      return false;

    return true;
  }
  holdsItemAtCap(st: CoachState, uid: string, iid: string): boolean {
    return set19HyperpopRerollStrategy.wornItemCopies(st, uid, iid)
      >= set19HyperpopRerollStrategy.maxItemCopies(uid, iid);
  }

  isDamageItem(iid: string): boolean {
    return set19HyperpopRerollStrategy.DAMAGE_ITEM_IDS.indexOf(iid) >= 0;
  }
  isTankItem(iid: string): boolean {
    return set19HyperpopRerollStrategy.TANK_ITEM_IDS.indexOf(iid) >= 0;
  }

  /**
   * Pure Hyperpop item assignment. See file-header ALGORITHM.
   * Tests call this directly; suggestBuilds / itemNotes consume the same recommendations.
   */
  assignItems(input: HyperpopAssignInput): HyperpopAssignRec[] {
    const strat = set19HyperpopRerollStrategy;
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
        ? Math.max(0, 3 - board[id].items.length)
        : 0;
    }
    function copies(id: string, iid: string): number {
      return board[id]
        ? board[id].items.filter((x) => x === iid).length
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

      board[uid].items.push(iid);
      const row: HyperpopAssignRec = { kind: "craft", item: iid, unit: uid, note: note };
      if (temporary)
        row.temporary = true;

      recs.push(row);
      return true;
    }
    function tryBisThenType(uid: string, type: "damage" | "tank"): boolean {
      const bis = (strat.BIS[uid] || []).slice();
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
        ? strat.DAMAGE_ITEM_IDS
        : strat.TANK_ITEM_IDS;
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

          const otherBis = strat.BIS[other] || [];
          if (otherBis.indexOf(iid) < 0)
            continue;

          // Earlier open holder still wants this BiS — do not spread it downward.
          if (at >= 0 && li < at)
            blocked = true;

          // Later open holder exclusively wants this BiS — do not park it upward.
          if (at >= 0 && li > at && (strat.BIS[uid] || []).indexOf(iid) < 0)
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
      for (let i = 0; i < strat.PRIMARY_ITEM_HOLDERS.length; i++) {
        const id = strat.PRIMARY_ITEM_HOLDERS[i];
        if (!onBoard(id))
          continue;

        if (openSlots(id) > 0)
          return false;
      }
      return true;
    }

    // Bench Ziggs → recommend fielding; never craft onto the bench.

    if (!onBoard("ziggs") && benchIds.ziggs && (benchIds.ziggs.stars || 0) > 0) {
      recs.push({
        kind: "field",
        unit: "ziggs",
        note: "Field Ziggs — then slam items on him"
      });
    }

    // Teemo handoff: MOVE JG / Flail off Ziggs onto Teemo.

    if (onBoard("teemo") && onBoard("ziggs")) {
      strat.ZIGGS_TEEMO_HANDOFF.forEach((iid) => {
        if (copies("ziggs", iid) <= 0 || openSlots("teemo") <= 0 || !canTake("teemo", iid))
          return;

        const at = board.ziggs.items.indexOf(iid);
        if (at < 0)
          return;

        board.ziggs.items.splice(at, 1);
        board.teemo.items.push(iid);
        recs.push({
          kind: "move",
          item: iid,
          from: "ziggs",
          to: "teemo",
          note: "Move to Teemo with Hype Item Remover / Reforger"
        });
      });
    }

    // Kobuko unlock slam: Ziggs with 0 finished items and no Kobuko yet — bank any craftable
    // finished item on Ziggs (2★ tip is the named slam; 1★ still banks so the quest can complete).

    if (onBoard("ziggs") && board.ziggs.items.length === 0 && !onBoard("kobuko")) {
      const unlockNote = board.ziggs.stars >= 2
        ? "Slam item on Ziggs — Kobuko unlock"
        : "Bank item on Ziggs — Kobuko unlock";
      let slammed = false;
      (strat.BIS.ziggs || []).forEach((iid) => {
        if (slammed)
          return;

        if (giveCraft("ziggs", iid, unlockNote))
          slammed = true;
      });

      if (!slammed) {
        strat.DAMAGE_ITEM_IDS.forEach((iid) => {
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

    // Damage line: Teemo if owned, else Ziggs → Seraphine → Tristana (fill each to 3).
    const damageLine = onBoard("teemo")
      ? ["teemo", "seraphine", "tristana"]
      : ["ziggs", "seraphine", "tristana"];
    // When Teemo is not owned, Ziggs is first. When Teemo is owned, Ziggs is off the damage craft line
    // (handoff already moved JG/Flail); still allow Ziggs fills only if Teemo is full and Ziggs has room
    // before Seraphine? Spec: Teemo if owned, otherwise Ziggs; then Seraphine; then Tristana.
    // So with Teemo owned, Ziggs does not receive new damage crafts ahead of Seraphine.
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

  /** Build assignItems input from live coach state (board = placed ∩ suggested; bench = owned not placed). */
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
    Object.keys(st.stars || {}).forEach((id) => {
      if (!((st.stars[id] || 0) > 0) || !UNIT[id])
        return;

      const items = worn(st, id).filter((e) => e.kind === "item").map((e) => e.id);
      const row: HyperpopAssignUnit = { id: id, stars: st.stars[id], items: items };
      const placed = (st.placed || []).some((p) => p.id === id);
      if (placed && boardIds[id])
        board.push(row);
      else if (!placed || !boardIds[id])
        bench.push(row);
    });
    const components: string[] = [];
    Object.keys(st.comps || {}).forEach((c) => {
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
    return set19HyperpopRerollStrategy.assignItems({
      board: board,
      bench: bench,
      components: components,
      stage: String(st.stage || ""),
      sell: sell
    });
  }

  traitIds(name: string): string[] {
    const setDef = findSet("set19");
    const row = setDef && (setDef.traits || []).filter((t) => t.name === name)[0];
    return row
      ? row.ids.slice()
      : [];
  }
  HYPERPOP: string[] = this.traitIds("Hyperpop");
  FRONTMAN: string[] = this.traitIds("Frontman");
  CHOREOGRAPHER: string[] = this.traitIds("Choreographer");
  ARCANIST: string[] = this.traitIds("Arcanist");

  // Positioning (PivotTFT / METAsrc Dec 2026, PROVISIONAL):
  // Front — Swain+Garen take center target fire; Kobuko off-center so he melees without eating all focus.
  // Back — Ziggs + Seraphine on opposite corners; Lulu/Tristana spread as dive/AoE bait; Teemo near Seraphine side.
  POS_FRONT: PosMap = { kobuko: [0, 1], swain: [0, 3], garen: [0, 4] };
  POS_STD: PosMap = Object.assign({
    ziggs: [3, 0],
    seraphine: [3, 6],
    lulu: [3, 2],
    tristana: [3, 4],
    teemo: [3, 5]
  }, this.POS_FRONT);

  TARGET_TRAITS: TargetTrait[] = [
    { name: "Hyperpop", ids: this.HYPERPOP, need: 5 },
    { name: "Frontman", ids: this.FRONTMAN, need: 2 },
    { name: "Choreographer", ids: this.CHOREOGRAPHER, need: 2 },
    { name: "Arcanist", ids: this.ARCANIST, need: 2 }
  ];

  saveLine(gold: number, floor: number): string | null {
    const target = Math.min(GOLD_INTEREST, Math.max(0, num(floor, 0)));
    if (!(target > 0) || gold >= target)
      return null;

    return `SAVE to ${  target  } gold.`;
  }
  buyXpLine(st: CoachState, target: number, opts?: BuyXpOpts): string | null {
    opts = opts || {};
    const level = Math.min(10, Math.max(3, num(st.level, 3)));
    const gold = Math.max(0, num(st.gold, 0));
    const goal = Math.min(10, Math.max(level, num(target, level + 1)));
    if (level >= goal)
      return null;

    const rem = xpToReach(level, st.xp, goal, !!st.cheapLevels);
    const cost = goldToBuyXp(rem);
    const noRoll = opts.noRoll !== false;
    if (rem <= 0)
      return `LEVEL to ${  goal  } now${noRoll
        ? ", do not roll"
        : ""}`;

    // Deadline / afford line: "LEVEL to 8 now (24 gold), do not roll"
    if (gold >= cost || opts.spendAll)
      return `LEVEL to ${  goal  } now (${  cost  } gold)${  noRoll
        ? ", do not roll"
        : ""}`;

    if (st.interestDisabled)
      return `BUY XP to level ${  goal  } (${  cost  } gold)${  noRoll
        ? ". Do not roll"
        : ""}`;

    return set19HyperpopRerollStrategy.saveLine(gold, cost);
  }

  /** BiS craft list for a holder (PROVISIONAL). Seraphine also "keeps" Deathcap if already held. */
  holderBisList(uid: string): string[] {
    return (set19HyperpopRerollStrategy.BIS[uid] || []).slice();
  }
  /** True when the holder should keep this completed item (never strip unless Teemo handoff). */
  holderKeepsItem(uid: string, iid: string): boolean {
    if ((set19HyperpopRerollStrategy.BIS[uid] || []).indexOf(iid) >= 0)
      return true;

    // PROVISIONAL: Deathcap is acceptable on Seraphine once held.
    if (uid === "seraphine" && iid === "dcap")
      return true;

    return false;
  }
  /** Next missing BiS item id for this holder, or null if full / unknown. */
  nextMissingBis(st: CoachState, uid: string): string | null {
    const bis = set19HyperpopRerollStrategy.holderBisList(uid);
    for (let i = 0; i < bis.length; i++) {
      const iid = bis[i];
      if (set19HyperpopRerollStrategy.wornItemCopies(st, uid, iid)
        < set19HyperpopRerollStrategy.maxItemCopies(uid, iid))
        return iid;
    }
    return null;
  }
  isTankComp(compId: string): boolean {
    return set19HyperpopRerollStrategy.TANK_COMP_IDS.indexOf(compId) >= 0;
  }
  /**
   * Component builds toward ANY missing BiS/fallback for this holder.
   * Prefers an item the holder can complete soonest (already holds the other half),
   * else the earliest missing BiS that uses the component.
   */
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
        || (other === compId && worn(st, uid).filter((e) => e.kind === "comp" && e.id === compId).length >= 1);

      if (hasOther) {
        soonest = iid;
        break;
      }

    }
    return soonest || first;
  }
  /** @deprecated Prefer compBuildsAnyBis — kept for call sites that mean "any missing". */
  compBuildsNextBis(st: CoachState, uid: string, compId: string): string | null {
    return set19HyperpopRerollStrategy.compBuildsAnyBis(st, uid, compId);
  }
  /** Holder priority for placing `compId`: tank comps → Kobuko; else damage line. */
  compHolderPrio(st: CoachState, compId: string): string[] {
    if (set19HyperpopRerollStrategy.isTankComp(compId))
      return ["kobuko"];

    // Teemo if owned, else Ziggs → Seraphine → Tristana.
    if ((st.stars.teemo || 0) > 0)
      return ["teemo", "ziggs", "seraphine", "tristana"];

    return ["ziggs", "seraphine", "tristana"];
  }
  /** Board slot key for deterministic ties (row-major); missing units sort last. */
  boardSlotKey(st: CoachState, uid: string): number {
    const placed = st.placed || [];
    for (let i = 0; i < placed.length; i++) {
      if (placed[i] && placed[i].id === uid && placed[i].pos)
        return (placed[i].pos[0] || 0) * 10 + (placed[i].pos[1] || 0);
    }
    return BOARD_SLOT_MISSING;
  }
  /**
   * Lower is better. Does not depend on whether `uid` currently holds `compId`
   * (stay-put is applied by callers via strict < comparisons).
   */
  compHolderScore(st: CoachState, uid: string, compId: string): number {
    const target = set19HyperpopRerollStrategy.compBuildsAnyBis(st, uid, compId);
    if (!target)
      return COMP_HOLDER_SCORE_NONE;

    const bis = set19HyperpopRerollStrategy.holderBisList(uid);
    const bisIdx = bis.indexOf(target);
    const tie = set19HyperpopRerollStrategy.HOLDER_TIEBREAK.indexOf(uid);
    const tieN = tie >= 0
      ? tie
      : COMP_HOLDER_TIE_FALLBACK;
    const slot = set19HyperpopRerollStrategy.boardSlotKey(st, uid);
    const bisPart = bisIdx < 0
      ? COMP_HOLDER_TIE_FALLBACK
      : bisIdx;
    return bisPart * COMP_HOLDER_BIS_WEIGHT + tieN * COMP_HOLDER_TIE_WEIGHT + slot;
  }
  /** Reforger/remover count from state. */
  reforgerCount(st: CoachState): number {
    return Math.max(0, num(st.reforger, 0));
  }
  /** Shallow clone of gear/comps/loot used for no-reversal simulation. */
  cloneEquipState(st: CoachState): CoachState {
    const gear: Record<string, (Equip | null)[]> = {};
    const src = sanitizeGear(st.gear);
    Object.keys(src).forEach((id) => {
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
  /** Apply a bench/loot PLACE of `compId` onto `unitId` (mutates clone). */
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
  /** Apply a MOVE of a worn component or finished item (mutates clone). */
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
  /**
   * Whether a MOVE of `iid` from → to is legal under Hyperpop ACTION rules.
   * Requires reforger budget (caller caps count). Dest must list the item in BiS;
   * source keeps BiS items except Ziggs→Teemo JG/Flail handoff; no carry duplicates.
   */
  canMoveItem(st: CoachState, fromId: string, toId: string, iid: string): boolean {
    if (!(st.stars[fromId] > 0) || !(st.stars[toId] > 0))
      return false;

    if (!set19HyperpopRerollStrategy.onSuggestedBoard(st, fromId)
      || !set19HyperpopRerollStrategy.onSuggestedBoard(st, toId))
      return false;

    if (set19HyperpopRerollStrategy.LEFTOVER_ITEM_HOLDERS.indexOf(toId) >= 0)
      return false;

    const destBis = set19HyperpopRerollStrategy.holderBisList(toId);
    if (destBis.indexOf(iid) < 0)
      return false;

    const handoff = fromId === "ziggs" && toId === "teemo"
      && set19HyperpopRerollStrategy.ZIGGS_TEEMO_HANDOFF.indexOf(iid) >= 0;
    if (set19HyperpopRerollStrategy.holderKeepsItem(fromId, iid) && !handoff)
      return false;

    if (set19HyperpopRerollStrategy.holdsItemAtCap(st, toId, iid))
      return false;

    if (freeSlots(st, toId) <= 0 || holdsTg(st, toId))
      return false;

    // Dest must outrank the current holder for this item (damage/tank lines + ITEM_PRIO).
    const it = ITEM[iid];
    if (!it)
      return false;

    return set19HyperpopRerollStrategy.holderScore(toId, it, st, fromId)
      < set19HyperpopRerollStrategy.holderScore(fromId, it, st, fromId);
  }
  rollUntilLine(unitName: string, floor: number, gold: number): string | null {

    if (gold > floor) {
      if (!(floor > 0))
        return `ROLL for ${  unitName  }. Spend all gold`;

      return `ROLL for ${  unitName  } until ${  floor  } gold`;
    }

    return set19HyperpopRerollStrategy.saveLine(gold, floor);
  }

  onBoard(st: CoachState, id: string): boolean {
    return (st.placed || []).some((p) => p.id === id);
  }
  hasLunarEmblem(_st: CoachState): boolean {
    return false;
  }

  /** Completed items currently worn by Ziggs (Kobuko unlock requires 2★ Ziggs + 1 completed item). */
  ziggsCompletedCount(st: CoachState): number {
    return worn(st, "ziggs").filter((e) => e.kind === "item").length;
  }

  /**
   * Bank the first completed item on Ziggs as soon as he is owned (even 1★).
   * Unlock still needs 2★ + item, but slamming that craft onto a random Swain/Garen first
   * burns the components Ziggs needs for the Kobuko quest.
   */
  needsKobukoUnlockItem(st: CoachState): boolean {
    return !(st.stars.kobuko > 0)
      && (st.stars.ziggs || 0) >= 1
      && set19HyperpopRerollStrategy.ziggsCompletedCount(st) === 0;
  }

  /** ORDER: Ziggs holds AP first; Seraphine only after Kobuko is unlocked. */
  ziggsKeepsEarlyAp(st: CoachState): boolean {
    return !(st.stars.kobuko > 0) && (st.stars.ziggs || 0) >= 1;
  }

  /** Completed items currently worn by Kobuko. */
  kobukoCompletedCount(st: CoachState): number {
    return worn(st, "kobuko").filter((e) => e.kind === "item").length;
  }

  /** Fill Kobuko to 3 items before ever MOVEing gear off him (Warmog's + double Gargoyle priority). */
  kobukoKeepsItemsUntilFull(st: CoachState): boolean {
    return (st.stars.kobuko || 0) > 0
      && set19HyperpopRerollStrategy.kobukoCompletedCount(st) < 3;
  }

  /** Emblem on a unit that already has ITEM[id].trait does not stack — never recommend that dest. */
  canHoldEmblemTrait(uid: string, it: ItemDef | null | undefined): boolean {
    if (!it || !it.emblem || !it.trait)
      return true;

    return !!UNIT[uid] && UNIT[uid].traits.indexOf(it.trait) < 0;
  }

  /** Extra trait stacks from worn Set 19 emblems on board units (only when unit lacks that trait). */
  emblemBonus(st: CoachState): TraitBonus {
    const extra: TraitBonus = {};
    activeUnits().forEach((u) => {
      if (!set19HyperpopRerollStrategy.onBoard(st, u.id))
        return;

      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id] || !ITEM[e.id].trait)
          return;

        const trait = ITEM[e.id].trait;
        if (u.traits.indexOf(trait) >= 0)
          return;

        extra[trait] = (extra[trait] || 0) + 1;
      });
    });
    return extra;
  }

  /**
   * Ordered ORDER callout steps (spec req/set19-strategy.md): XP / level gates, gold plan, and quest
   * unlocks in the order to do them. Each step is its own `ORDER:` line; done steps (unit owned, level
   * reached, stage passed) are omitted so the list always reads as what is next.
   */
  orderLines(st: CoachState, stage: string, level: number, opts: { noXpGate: boolean }): string[] {
    const lines: string[] = [];
    const hasKobuko = (st.stars.kobuko || 0) > 0;
    const hasSeraphine = (st.stars.seraphine || 0) > 0;
    const hasLulu = (st.stars.lulu || 0) > 0;
    const hasTristana = (st.stars.tristana || 0) > 0;
    const hasTeemo = (st.stars.teemo || 0) > 0;
    const ziggsStars = st.stars.ziggs || 0;
    const miss3 = missing3(st.stars, set19HyperpopRerollStrategy.STAR3);
    // Early level gates: no XP before 2-3, level 4 at 2-3.

    if (level < 4 && !stageGe(stage, "2-3") && opts.noXpGate) {
      lines.push("ORDER: Do not buy XP before 2-3 (keep 10+ gold at 2-1)");
    }

    if (level < 4)
      lines.push("ORDER: Level 4 at 2-3 (20+ gold)");

    // Quest unlocks in unlock order.

    if (!hasKobuko) {
      lines.push(
        ziggsStars >= 2 && set19HyperpopRerollStrategy.ziggsCompletedCount(st) >= 1
          ? "ORDER: Unlock Kobuko — unlocked, buy from shop"
          : "ORDER: Unlock Kobuko — 1 completed item on 2★ Ziggs"
      );
    }

    if (!hasSeraphine && !stageGe(stage, "2-4")) {
      lines.push("ORDER: Unlock Seraphine — 4 rerolls before the 2-4 carousel");
    }

    if (level < 5)
      lines.push("ORDER: Level 5 at 3-2");

    // Stage 3 level-5 econ: interest floor 50, then only spend excess each round.

    if (level >= 5 && !stageGe(stage, "4-1")) {
      lines.push("ORDER: Stage 3 at level 5 — hit 50 gold first; each round only spend gold above 50 (e.g. 58 → 4 rolls, stop at 50)");
      lines.push("ORDER: Low health — fine to drop below 50 to stabilize, then rebuild to 50");
    }

    if (!hasLulu)
      lines.push("ORDER: Unlock Lulu — 10 Hyperpop casts");

    if (!hasTristana)
      lines.push("ORDER: Unlock Tristana — 5 Hyperpop kills");

    if (!hasTeemo)
      lines.push("ORDER: Unlock Teemo — 900 Hype");

    // Item placement order (moved here from STRATEGY). Unit sub-bullets render under "Items" in the ORDER callout.

    if (!stageGe(stage, "3-2")) {
      lines.push([
        "ORDER: Items",
        "Ziggs — first completed item; Ability Power items first",
        "Seraphine — Ability Power items after Ziggs",
        "Tristana — Attack Damage items",
        "Kobuko — tank items only",
        "Lulu — hold Teemo's items until he arrives"
      ].join("\n- "));
    }

    // Later level gates (PROVISIONAL: Mobalytics Dec 2 — refresh ~Dec 9 with live MetaTFT data).
    // Stage 4+: level deadlines beat unfinished 3★ rolling.

    if (stageGe(stage, "4-1") && level < 8) {
      lines.push("ORDER: Stage 4+ gold — hit level deadlines (6 by 4-1, 7 by 4-5, 8 by 5-2); do not burn gold finishing 3★ units");
    }

    if (level < 6) {
      lines.push(
        miss3
          ? (stageGe(stage, "4-1")
            ? "ORDER: Level 6 by 4-1 — level deadline beats unfinished 3★ units"
            : "ORDER: Level 6 once Ziggs, Kobuko, and Lulu are 3★ — until then stay at 5 and only roll gold above 50")
          : "ORDER: Level 6 — Ziggs, Kobuko, and Lulu are 3★"
      );
    }

    if (level < 7)
      lines.push("ORDER: Level 7 at 4-5");

    if (level < 8)
      lines.push("ORDER: Level 8 at 5-2");

    if (level < 9)
      lines.push("ORDER: Level 9 at 6-2");

    return lines;
  }

  /** Tank-item slam path toward Ionic Spark (vest/cloak/belt crafts or Annie 2★ / Shyvana). */
  ionicOpenerReady(st: CoachState): boolean {
    if ((st.stars.annie || 0) >= 2 || (st.stars.shyvana || 0) > 0)
      return true;

    const tankIds = ["gargoyle", "warmog", "visage", "crown", "bramble", "claw", "sunfire", "steadfast", "vow"];
    const holders = ["elise", "annie", "shyvana", "tibbers", "kobuko", "swain", "garen"];
    for (let i = 0; i < holders.length; i++) {
      const id = holders[i];
      if (!(st.stars[id] > 0))
        continue;

      const _cb27 = worn(st, id).some((e) => e.kind === "item" && tankIds.indexOf(e.id) >= 0);
      if (_cb27)
        return true;
    }
    const comps = st.comps || {};
    // Completed tank crafts already slam from vest/cloak/belt — also count owned pairs as slam signal
    if ((comps.vest || 0) + (comps.cloak || 0) + (comps.belt || 0) >= 2)
      return true;

    return false;
  }

  /** AD / Classical path toward Classical Jhin. */
  jhinOpenerReady(st: CoachState): boolean {
    if ((st.stars.jhin || 0) > 0 || (st.stars.thresh || 0) > 0)
      return true;

    const classical = set19HyperpopRerollStrategy.traitIds("Classical");
    const nClassical = classical.filter((id) => (st.stars[id] || 0) > 0).length;
    if (nClassical >= 2)
      return true;

    const adDone = ["lw", "ie", "db"];
    const holders = ownedIds(st.stars);
    for (let i = 0; i < holders.length; i++) {
      const _cb28 = worn(st, holders[i]).some((e) => e.kind === "item" && adDone.indexOf(e.id) >= 0);
      if (_cb28)
        return true;
    }
    const comps = st.comps || {};
    if ((comps.sword || 0) + (comps.bow || 0) + (comps.gloves || 0) >= 2)
      return true;

    return false;
  }

  /**
   * STRATEGY-only pivot tip when Hyperpop opener is dead (ecl === false).
   * Only item / opener signals are used.
   */
  pivotReason(st: CoachState, ecl: EclipsePlan): string | null {
    if (ecl !== false)
      return null;

    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    if (!stageGe(stage, "3-2"))
      return null;

    const ionic = set19HyperpopRerollStrategy.ionicOpenerReady(st);
    const jhin = set19HyperpopRerollStrategy.jhinOpenerReady(st);

    if (ionic && jhin) {
      // Prefer the line whose items were already slammed
      const tankLead = set19HyperpopRerollStrategy.ionicOpenerReady(st);

      const annieLead = (st.stars.annie || 0) >= 2 || worn(st, "annie").some((e) => e.kind === "item");
      const shyvanaLead = (st.stars.shyvana || 0) > 0 || worn(st, "shyvana").some((e) => e.kind === "item");

      if (tankLead && (annieLead || shyvanaLead)) {
        return "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";
      }

      const hasJhinItem = worn(st, "jhin").some((e) => e.kind === "item");
      const jhinLead = (st.stars.jhin || 0) > 0 || (st.stars.thresh || 0) > 0 || hasJhinItem;

      if (jhinLead) {
        return "PIVOT to Classical Jhin: Hyperpop opener is dead (switch STRATEGY to Classical Jhin)";
      }

      return "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";
    }

    if (ionic)
      return "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";

    if (jhin)
      return "PIVOT to Classical Jhin: Hyperpop opener is dead (switch STRATEGY to Classical Jhin)";

    return null;
  }

  /** STRATEGY-only pivot: opener missed (no Ziggs, no Kobuko) from 3-2 on. Board / stage state only. */
  jazzPivotReason(st: CoachState): string | null {
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    if (!stageGe(stage, "3-2"))
      return null;

    if ((st.stars.ziggs || 0) > 0 || (st.stars.kobuko || 0) > 0)
      return null;

    return "PIVOT to Ionic Spark Jazz Jinx: Hyperpop opener missed — no Ziggs or Kobuko (switch STRATEGY to Ionic Spark Jazz Jinx)";
  }

  /**
   * Who to roll for when a STAR3 unit is still missing. Quest units (Kobuko, Lulu) are not in the shop
   * until their quest completes, so never tell the player to buy them before then.
   */
  star3Target(st: CoachState, miss: string): { who: string; note: string | null } {
    const have = (id: string): boolean => (st.stars[id] || 0) > 0;
    if (have(miss) || miss === "ziggs")
      return { who: `${UNIT[miss].name  } 3`, note: null };

    const alt = set19HyperpopRerollStrategy.STAR3.filter((id) => (st.stars[id] || 0) < 3 && (have(id) || id === "ziggs"))[0];
    const how = miss === "kobuko"
      ? "put a completed item on 2-star Ziggs"
      : "10 Hyperpop casts with Hyperpop active";
    return {
      who: alt
        ? `${UNIT[alt].name  } 3`
        : "upgrades",
      note: `${UNIT[miss].name  } is not unlocked yet — ${  how  }; not in the shop before then`
    };
  }

  /** Commit flag: null = unlock clock, true = Hyperpop line, false = pivot notes only. */
  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean): EclipsePlan {
    const hasKobuko = owned.indexOf("kobuko") >= 0;
    const hasZiggs = owned.indexOf("ziggs") >= 0;
    if (hasKobuko)
      return true;

    if (stageGe(stage, "3-2") && hasZiggs)
      return true;

    if (!stageGe(stage, "4-1"))
      return null;

    if (hasZiggs)
      return true;

    return false;
  }

  traitCounts(owned: string[], extra?: TraitBonus | null | undefined): TraitCountRow[] {
    extra = extra || {};
    const known: Record<string, boolean> = {};
    const out = set19HyperpopRerollStrategy.TARGET_TRAITS.map((r) => {
      known[r.name] = true;
      const n = r.ids.filter((id) => owned.indexOf(id) >= 0).length + (extra[r.name] || 0);
      return { name: r.name, n: n, need: r.need, on: n >= r.need };
    });
    Object.keys(extra).forEach((name) => {
      if (known[name] || !extra[name])
        return;

      out.push({ name: name, n: extra[name], need: 0, on: false });
    });
    return out;
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || set19HyperpopRerollStrategy.BOARD_PRIO);
    return ids.slice(0, Math.max(0, cap)).map((id) => byId[id]);
  }
  suggestedBoardIds(st: CoachState | null | undefined): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    if (!st)
      return out;

    const pool = ownedPlacedPool(st, st.placed || []);
    set19HyperpopRerollStrategy.selectForBoard(pool, boardCap(st), set19HyperpopRerollStrategy.BOARD_PRIO).forEach((p) => { out[p.id] = true; });
    return out;
  }
  onSuggestedBoard(st: CoachState, id: string): boolean {
    const board = set19HyperpopRerollStrategy.suggestedBoardIds(st);
    if (!Object.keys(board).length)
      return (st.stars[id] || 0) > 0;

    return !!board[id];
  }

  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const pool = st
      ? ownedPlacedPool(st, placed)
      : (placed || []).slice();
    const selected = st
      ? set19HyperpopRerollStrategy.selectForBoard(pool, boardCap(st), set19HyperpopRerollStrategy.BOARD_PRIO)
      : pool;
    const layout = set19HyperpopRerollStrategy.POS_STD;
    const out: PlacedUnit[] = [];
    const used: Record<string, boolean> = {};
    function placeAt(p: PlacedUnit, pos: PosCoord | null | undefined): boolean {
      if (!pos || used[`${pos[0]  },${  pos[1]}`])
        return false;

      used[`${pos[0]  },${  pos[1]}`] = true;
      out.push(Object.assign({}, p, { pos: [pos[0], pos[1]] }));
      return true;
    }
    const frontSelected = selected.filter((p) => set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0);
    frontSelected.sort((a, b) => {
      const ca = (set19HyperpopRerollStrategy.POS_FRONT[a.id] && set19HyperpopRerollStrategy.POS_FRONT[a.id][1]) || 3;
      const cb = (set19HyperpopRerollStrategy.POS_FRONT[b.id] && set19HyperpopRerollStrategy.POS_FRONT[b.id][1]) || 3;
      return ca - cb;
    });
    const frontCols = colsCentered(frontSelected.length);
    const frontColById: Record<string, number> = {};
    frontSelected.forEach((p, i) => { frontColById[p.id] = frontCols[i]; });
    const backSelected = selected.filter((p) => set19HyperpopRerollStrategy.FRONT.indexOf(p.id) < 0);
    backSelected.sort((a, b) => {
      let ca = (layout[a.id] && layout[a.id][1]);
      let cb = (layout[b.id] && layout[b.id][1]);
      if (ca === undefined)
        ca = 3;

      if (cb === undefined)
        cb = 3;

      return cb - ca; // higher col first (back corner right)
    });
    const order = selected.slice().sort((a, b) => {
      let pa = set19HyperpopRerollStrategy.BOARD_PRIO.indexOf(a.id);
      if (pa < 0)
        pa = BOARD_PRIO_NONE;

      let pb = set19HyperpopRerollStrategy.BOARD_PRIO.indexOf(b.id);
      if (pb < 0)
        pb = BOARD_PRIO_NONE;

      return pa - pb;
    });
    order.forEach((p) => {
      const ideal = layout[p.id];

      if (set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0 && frontColById[p.id] !== undefined) {
        if (placeAt(p, [0, frontColById[p.id]]))
          return;
      }

      if (ideal && placeAt(p, ideal))
        return;

      let row = set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0
        ? 0
        : 3;
      if (ideal)
        row = ideal[0];

      if (set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0)
        row = 0;

      if (set19HyperpopRerollStrategy.CARRY_IDS.indexOf(p.id) >= 0 || set19HyperpopRerollStrategy.EARLY_CARRY.indexOf(p.id) >= 0) {
        if (row === 0)
          row = 3;
      }

      let empty = firstEmpty(out, ideal || [row, 3]);

      if (empty) {

        if (set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0 && empty[0] !== 0) {
          empty = firstEmpty(out, [0, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        if ((set19HyperpopRerollStrategy.CARRY_IDS.indexOf(p.id) >= 0 || set19HyperpopRerollStrategy.EARLY_CARRY.indexOf(p.id) >= 0) && empty[0] === 0) {
          empty = firstEmpty(out, [3, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        placeAt(p, empty);
      }

      // No empty hex — leave unit owned via stars, do not stack on an occupied cell.
    });
    return out;
  }

  placementNotes(placed: PlacedUnit[], st: CoachState | number): PlacementNotes {
    const byId: Record<string, PlacedUnit | undefined> = {};
    placed.forEach((p) => { byId[p.id] = p; });
    const notes: string[] = [], bad: Record<string, boolean> = {};
    const cap = typeof st === "number"
      ? Math.max(3, num(st, 3))
      : boardCap(st);
    const idealById: Record<string, PlacedUnit | undefined> = {};

    if (typeof st === "object" && st) {
      set19HyperpopRerollStrategy.suggestPositions(placed, st).forEach((p) => { idealById[p.id] = p; });
    }

    const drop = placed.filter((p) => !idealById[p.id]);

    if (drop.length) {
      drop.forEach((p) => {
        notes.push(`BENCH ${  UNIT[p.id].name}`);
        bad[p.id] = true;
      });
    } else if (placed.length > cap) {
      const extra = placed.length - cap;
      notes.push(`BENCH ${  extra  }${extra === 1
        ? " unit"
        : " units"  }. Board only has ${  cap  } slots`);
    }

    set19HyperpopRerollStrategy.CARRY_IDS.concat(set19HyperpopRerollStrategy.EARLY_CARRY, ["lulu"]).forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] === 0) {
        notes.push(`MOVE ${  UNIT[id].name  } to the back row`);
        bad[id] = true;
      }

    });
    set19HyperpopRerollStrategy.FRONT.forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] !== 0 && !bad[id]) {
        notes.push(`MOVE ${  UNIT[id].name  } to the front row`);
        bad[id] = true;
      }

    });
    Object.keys(idealById).forEach((id) => {
      const cur = byId[id];
      const want = idealById[id];
      if (!cur || !want || bad[id])
        return;

      if (cur.pos[0] === want.pos[0] && cur.pos[1] === want.pos[1])
        return;

      notes.push(`MOVE ${  UNIT[id].name  } to row ${  want.pos[0] + 1  }, column ${  want.pos[1] + 1}`);
      bad[id] = true;
    });
    return { notes: notes, bad: bad };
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

    const inRank = set19HyperpopRerollStrategy.itemRank(uid, incomingId);
    if (inRank >= ITEM_RANK_NONE)
      return null;

    let worst: string | null = null;
    let worstRank = -1;
    for (let i = 0; i < held.length; i++) {
      const iid = held[i].id;
      if (iid === incomingId)
        return null;

      const r = set19HyperpopRerollStrategy.itemRank(uid, iid);

      if (r > worstRank) {
        worstRank = r;
        worst = iid;
      }

    }
    if (!worst || inRank >= worstRank)
      return null;

    return worst;
  }
  /**
   * Strict total-order holder quality score (lower is strictly better).
   * Guarantees acyclic, flip-flop-free item MOVEs: MOVE only fires when score(dest) < score(from).
   * Tiers: 0 = Kobuko unlock / early-AP on Ziggs before Kobuko, 100.. = ranked BiS
   * (100 + ITEM_PRIO×20 + rank − stars×35), 500 = Teemo item parked on Lulu,
   * 1000..1499 = role-fit unranked, 1500..1999 = neutral utility, 2000+ = wrong role.
   */
  holderScore(uid: string, it: ItemDef, st: CoachState, fromId?: string | null, extraZiggs?: number): number {
    const prioIdx = set19HyperpopRerollStrategy.itemPrioFor(st).indexOf(uid);
    const pIdx = prioIdx >= 0
      ? prioIdx
      : ITEM_PRIO_FALLBACK;
    // Tier 0: Kobuko unlock — first completed item on owned Ziggs before Kobuko.

    const ziggsUnlockItem = uid === "ziggs" && set19HyperpopRerollStrategy.needsKobukoUnlockItem(st);

    if (ziggsUnlockItem && it.role !== "SPECIAL" && !it.emblem && it.id !== "tg") {
      const zItems = set19HyperpopRerollStrategy.ziggsCompletedCount(st) + (extraZiggs || 0);
      if (uid === fromId && zItems <= 1)
        return 0;

      if (uid !== fromId && zItems === 0)
        return 0;
    }

    // Tier 0b: until Kobuko is owned, Ziggs keeps his own BiS / unlock bank (not Seraphine/Teemo BiS).
    const ziggsKeepsAp = uid === "ziggs" && set19HyperpopRerollStrategy.ziggsKeepsEarlyAp(st);

    if (ziggsKeepsAp && it.role === "CARRY" && !it.emblem && it.id !== "tg") {
      const ziggsBis = set19HyperpopRerollStrategy.BIS.ziggs || [];
      const unlockBank = set19HyperpopRerollStrategy.completedItemCount(st, "ziggs") === 0;

      if (ziggsBis.indexOf(it.id) >= 0 || unlockBank) {
        const rank = set19HyperpopRerollStrategy.itemRank(uid, it.id);
        return rank < ITEM_RANK_NONE
          ? rank
          : 5;
      }

    }

    // Once Teemo is unlocked, Ziggs is off the damage line — worse than Teemo/Seraphine/Tristana.
    const teemoOwnsDamage = (st.stars.teemo || 0) > 0
      && set19HyperpopRerollStrategy.isDamageItem(it.id)
      && !set19HyperpopRerollStrategy.needsKobukoUnlockItem(st);
    if (teemoOwnsDamage && uid === "ziggs")
      return HOLDER_SCORE_NEUTRAL + pIdx;

    // Park Teemo BiS on Lulu before Teemo unlocks (even while primary holders still have open slots).
    const luluTeemoPark = uid === "lulu" && !(st.stars.teemo > 0) && it.role === "CARRY" && it.id !== "tg"
      && UNIT.teemo.ranked.indexOf(it.id) >= 0;
    if (luluTeemoPark)
      return HOLDER_SCORE_TEEMO_PARK;

    if (!set19HyperpopRerollStrategy.unitAcceptsItem(st, uid))
      return HOLDER_SCORE_WRONG_ROLE + pIdx;

    const isTank = set19HyperpopRerollStrategy.TANK_IDS.indexOf(uid) >= 0;
    const isCarry = set19HyperpopRerollStrategy.isCarryItemHolder(uid);
    const wrongRole = (it.role === "CARRY" && isTank) || (it.role === "TANK" && isCarry);
    if (wrongRole)
      return HOLDER_SCORE_WRONG_ROLE + pIdx;

    // Fill-to-3 is enforced in suggestBuilds (fillHolder), not here — otherwise Tristana BiS
    // (IE) would incorrectly slam onto an unfinished Ziggs and flip-flop with Seraphine.

    const rank = set19HyperpopRerollStrategy.itemRank(uid, it.id);
    const stars = Math.max(0, st.stars[uid] || 0);
    // Ranked BiS: live itemPrioFor(st), in-unit BiS rank, then star level (more stars = lower/better score).

    if (rank < ITEM_RANK_NONE) {
      return HOLDER_SCORE_RANKED_BASE + pIdx * HOLDER_SCORE_PRIO_STEP + rank - stars * HOLDER_SCORE_STAR_STEP;
    }

    // Unranked damage: follow the damage line (Teemo if owned, else Ziggs → Seraphine → Tristana).

    if (set19HyperpopRerollStrategy.isDamageItem(it.id)) {
      const dmgLine = (st.stars.teemo || 0) > 0
        ? ["teemo", "seraphine", "tristana"]
        : ["ziggs", "seraphine", "tristana"];
      const dIdx = dmgLine.indexOf(uid);
      if (dIdx >= 0)
        return HOLDER_SCORE_UNRANKED + dIdx;
    }

    const roleList = it.role === "TANK"
      ? set19HyperpopRerollStrategy.TANK_IDS
      : set19HyperpopRerollStrategy.CARRY_IDS.concat(set19HyperpopRerollStrategy.EARLY_CARRY);
    const rIdx = roleList.indexOf(uid);
    if (rIdx >= 0)
      return HOLDER_SCORE_UNRANKED + rIdx;

    return HOLDER_SCORE_NEUTRAL + pIdx;
  }

  /**
   * Ordered unit ids that can take `it` (an emblem): owned, on the suggested board, lacking the emblem's
   * trait (so it actually adds a stack), not holding TG or the same emblem, and (unless ignoreSlots) with a
   * free slot. Ranking is a fixed list, so the first candidate is stable: Hyperpop emblem goes on
   * ITEM_PRIO units; every other emblem prefers the front line (TANK_IDS), then ITEM_PRIO, then any other
   * board unit.
   */
  emblemCandidates(it: ItemDef, st: CoachState, fromId: string | null, claimed: ClaimMap, ignoreSlots: boolean): string[] {
    const strat = set19HyperpopRerollStrategy;
    const itemPrio = strat.itemPrioFor(st);
    const prio = it.trait === "Hyperpop"
      ? itemPrio
      : strat.TANK_IDS.concat(itemPrio);
    const rest = activeUnits().map((u) => u.id);
    const seen: Record<string, boolean> = {};
    return prio.concat(rest).filter((id) => {
      if (seen[id])
        return false;

      seen[id] = true;
      const claimedId = !!(claimed && claimed[id]);
      if (id === fromId || !(st.stars[id] > 0) || !strat.onSuggestedBoard(st, id) || claimedId)
        return false;

      if (!strat.canHoldEmblemTrait(id, it))
        return false;

      if (holdsTg(st, id))
        return false;

      const _cb29 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
      if (_cb29)
        return false;

      return ignoreSlots || freeSlots(st, id) > 0;
    });
  }
  /**
   * ACTION line for an emblem on the bench / loot. Never silent: PLACE (clickable) on a board unit with a
   * free slot; else PUT on the best board unit and swap an item out; else PARK on the bench.
   */
  emblemAction(it: ItemDef, st: CoachState, lootIndex: number, eclipse: EclipsePlan): { text: string; why: string; place: PlaceAction | null } {
    const strat = set19HyperpopRerollStrategy;
    const dest = strat.itemDest(it, null, st, eclipse, {});

    if (dest) {
      return { text: `PLACE ${it.name} on ${UNIT[dest].name}`, why: strat.placeItemWhy(it, dest, st), place: { loot: lootIndex, unit: dest } };
    }

    const full = strat.emblemCandidates(it, st, null, {}, true)[0];

    if (full) {
      return {
        text: `PUT ${it.name} on ${UNIT[full].name} — no free slot, swap out the weakest item first`,
        why: strat.emblemWhy(it, full),
        place: null
      };
    }

    return {
      text: `PARK ${it.name} on the bench — no unit on your board can use it yet`,
      why: it.trait
        ? `needs a board unit without ${it.trait}`
        : "no emblem holder",
      place: null
    };
  }
  /**
   * ACTION line for a completed item on loot when PLACE is impossible or not clickable.
   * Never silent for Thief's Gloves or other loot items (mirrors emblemAction PUT/PARK fallback).
   */
  completedLootAction(it: ItemDef, st: CoachState, lootIndex: number, eclipse: EclipsePlan): { text: string; why: string; place: PlaceAction | null } {
    const strat = set19HyperpopRerollStrategy;
    const dest = strat.itemDest(it, null, st, eclipse, {});
    const destReady = dest && (st.stars[dest] > 0) && strat.onSuggestedBoard(st, dest) && !holdsTg(st, dest)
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

    if (dest && (st.stars[dest] > 0) && strat.onSuggestedBoard(st, dest) && !holdsTg(st, dest)) {
      return {
        text: `PUT ${it.name} on ${UNIT[dest].name} — no free slot, swap out the weakest item first`,
        why: strat.placeItemWhy(it, dest, st),
        place: null
      };
    }

    if (it.id === "tg") {
      const carry = strat.CARRY_IDS.find((id) => (st.stars[id] > 0) && strat.onSuggestedBoard(st, id));

      if (carry) {
        return {
          text: `PUT ${it.name} on ${UNIT[carry].name} when ${carry === "tristana"
            ? "she"
            : "they"} have 3 empty slots`,
          why: "Thief's Gloves needs 3 free item slots",
          place: null
        };
      }

      return {
        text: `PARK ${it.name} on the bench — no empty carry on board for Thief's Gloves`,
        why: "needs a carry with 3 open slots",
        place: null
      };
    }

    const holder = strat.relocateDest(st, it, null, eclipse, {});

    if (holder) {
      return {
        text: `PUT ${it.name} on ${UNIT[holder].name} when a slot opens`,
        why: strat.placeItemWhy(it, holder, st),
        place: null
      };
    }

    return {
      text: `PARK ${it.name} on the bench — no board holder yet`,
      why: "wait for a comp unit",
      place: null
    };
  }
  emblemWhy(it: ItemDef, dest: string): string {
    const trait = it.trait || "";
    if (!trait)
      return "emblem holder";

    const tracked = set19HyperpopRerollStrategy.TARGET_TRAITS.some((t) => t.name === trait);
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
      if (fromId != null && set19HyperpopRerollStrategy.canHoldEmblemTrait(fromId, it))
        return null;

      return set19HyperpopRerollStrategy.emblemCandidates(it, st, fromId, claimed, false)[0] || null;
    }

    const itemPrio = set19HyperpopRerollStrategy.itemPrioFor(st);
    const want = it.id === "tg"
      ? set19HyperpopRerollStrategy.CARRY_IDS
      : it.role === "SPECIAL"
        ? itemPrio
        : it.role === "TANK"
          ? set19HyperpopRerollStrategy.TANK_IDS
          : set19HyperpopRerollStrategy.CARRY_IDS.concat(set19HyperpopRerollStrategy.EARLY_CARRY);
    function ok(id: string): boolean {
      if (id === fromId || claimed[id])
        return false;

      const luluPark = id === "lulu" && !(st.stars.teemo > 0) && it.role === "CARRY" && it.id !== "tg"
        && UNIT.teemo.ranked.indexOf(it.id) >= 0
        && (st.stars.lulu || 0) > 0
        && set19HyperpopRerollStrategy.onSuggestedBoard(st, id);
      if (!luluPark && !set19HyperpopRerollStrategy.unitAcceptsItem(st, id))
        return false;

      if (want.indexOf(id) < 0 && itemPrio.indexOf(id) < 0)
        return false;

      if (holdsTg(st, id))
        return false;

      if (it.id === "tg")
        return freeSlots(st, id) >= 3;

      if (set19HyperpopRerollStrategy.holdsItemAtCap(st, id, it.id))
        return false;

      return freeSlots(st, id) > 0;
    }

    if (it.id === "tg" || it.role === "SPECIAL") {
      if (fromId != null && want.indexOf(fromId) >= 0)
        return null;

      return want.filter(ok)[0] || null;
    }

    const stratDest = set19HyperpopRerollStrategy;
    function destRank(id: string, sc: number): number {
      const tie = stratDest.HOLDER_TIEBREAK.indexOf(id);
      const tieN = tie >= 0
        ? tie
        : DEST_RANK_TIE_FALLBACK;
      return sc * DEST_RANK_SCORE_WEIGHT + tieN * DEST_RANK_TIE_WEIGHT + stratDest.boardSlotKey(st, id);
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

    const dest = set19HyperpopRerollStrategy.itemDest(it, fromId, st, eclipse, claimed);
    if (dest && dest !== fromId && freeSlots(st, dest) > 0 && !holdsTg(st, dest))
      return dest;

    if (it.emblem)
      return null;

    // Fallback for displaced SWAP items: pick best valid non-wrong-role open holder (never cross roles).
    const itemPrio = set19HyperpopRerollStrategy.itemPrioFor(st);
    let bestId: string | null = null;
    let bestScore = HOLDER_SCORE_WRONG_ROLE;
    for (let i = 0; i < itemPrio.length; i++) {
      const id = itemPrio[i];
      if (id === fromId)
        continue;

      if (claimed[id])
        continue;

      if (!set19HyperpopRerollStrategy.unitAcceptsItem(st, id))
        continue;

      if (holdsTg(st, id))
        continue;

      if (it.id === "tg"
        ? freeSlots(st, id) < 3
        : freeSlots(st, id) <= 0)
        continue;

      if (set19HyperpopRerollStrategy.holdsItemAtCap(st, id, it.id))
        continue;

      const sc = set19HyperpopRerollStrategy.holderScore(id, it, st, null);
      if (sc >= bestScore)
        continue;

      bestScore = sc;
      bestId = id;
    }
    return bestId;
  }
  bestHolder(compId: string, st: CoachState, _eclipse: EclipsePlan, slots: SlotMap | null | undefined): string | null {
    const strat = set19HyperpopRerollStrategy;
    function holdsComp(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    }
    function onBoard(uid: string): boolean {
      return (st.stars[uid] || 0) > 0
        && strat.onSuggestedBoard(st, uid)
        && !holdsTg(st, uid)
        // Lulu / Garen / Swain never receive loose components.
        && strat.LEFTOVER_ITEM_HOLDERS.indexOf(uid) < 0;
    }
    function open(uid: string): boolean {
      if (!onBoard(uid))
        return false;

      if (holdsComp(uid))
        return false;

      if (slots)
        return (slots[uid] || 0) > 0;

      return freeSlots(st, uid) > 0;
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
    prio.concat(strat.HOLDER_TIEBREAK).forEach((uid) => {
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
          && strat.LEFTOVER_ITEM_HOLDERS.indexOf(id) < 0)[0]
        || null;
      if (parked)
        return parked;
    }

    return null;
  }
  /**
   * Strictly better holder for a worn component (MOVE). Stay put wins ties.
   * Caller must enforce reforger budget.
   */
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
    strat.compHolderPrio(st, compId).concat(strat.HOLDER_TIEBREAK).forEach((uid) => {
      if (seen[uid] || uid === fromId || !strat.isPrimaryItemHolder(uid))
        return;

      seen[uid] = true;
      if (!(st.stars[uid] > 0) || !strat.onSuggestedBoard(st, uid) || holdsTg(st, uid))
        return;

      if (strat.LEFTOVER_ITEM_HOLDERS.indexOf(uid) >= 0)
        return;

      if (freeSlots(st, uid) <= 0)
        return;

      const alreadyHoldsComp = worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
      if (alreadyHoldsComp)
        return;

      if (!strat.compBuildsAnyBis(st, uid, compId))
        return;

      const sc = strat.compHolderScore(st, uid, compId);

      if (sc < bestScore) {
        bestScore = sc;
        bestId = uid;
      }

    });
    return bestId;
  }
  /**
   * True when placing/moving gear onto `destId` would be immediately undone by a MOVE off dest.
   * With Reforger 0, worn gear never moves — no reversal possible.
   */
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

  decide(st: CoachState): DecideResult {
    const level = Math.min(10, Math.max(3, num(st.level, 3)));
    const gold = Math.max(0, num(st.gold, 0));
    const hp = Math.max(0, num(st.hp, HP_FULL));
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    const players = Math.min(8, Math.max(2, num(st.players || "8", 8)));
    const allIn = players <= 3;
    const late = players === 4;
    const owned = ownedIds(st.stars);
    const ecl = set19HyperpopRerollStrategy.eclipsePlan(owned, st.comps.spatula, st.comps.tear, stage, false);
    const traits = set19HyperpopRerollStrategy.traitCounts(owned, set19HyperpopRerollStrategy.emblemBonus(st));
    const hpCut = allIn
      ? HP_ALLIN_CUT
      : late
        ? HP_LATE_CUT
        : HP_CRITICAL;
    const bleed = hp < hpCut;
    const noInterest = !!st.interestDisabled;
    const lobby = allIn
      ? `${players  } players left. Spend all gold`
      : null;
    const ziggsStars = st.stars.ziggs || 0;
    const ziggsHasItem = set19HyperpopRerollStrategy.ziggsCompletedCount(st) >= 1;
    const hasKobuko = (st.stars.kobuko || 0) > 0;
    const hasLulu = (st.stars.lulu || 0) > 0;
    const hasTristana = (st.stars.tristana || 0) > 0;
    const hyperN = traits.filter((t) => t.name === "Hyperpop")[0];
    function hpPressure(): string | null {
      if (!bleed)
        return null;

      if (hp < HP_CRITICAL)
        return `Under ${  hp  } HP — spend everything to stabilize`;

      return `Under ${  hp  } HP — spend to stabilize`;
    }
    function interestSave(amount: number): string | null {
      if (noInterest)
        return null;

      return set19HyperpopRerollStrategy.saveLine(amount, nextInterest(amount) || GOLD_INTEREST);
    }
    function pack(action: string, list: Array<string | null | undefined>): DecideResult {
      // ORDER steps are a full checklist: keep them out of the reasons slice below, append after.
      const orderBody = (list || []).filter((line) => /^ORDER:/.test(String(line || "")));
      let body = (list || []).filter((line) => line && !/^ORDER:/.test(String(line)));
      if (lobby)
        body = body.filter((line) => String(line).indexOf("SAVE ") !== 0);

      // Deadline LEVEL with "do not roll" must not also say "spend to stabilize".
      const noRoll = body.some((line) => /do not roll/i.test(String(line || "")));

      if (noRoll || action === "LEVEL") {
        body = body.filter((line) => !/spend to stabilize|spend everything to stabilize/i.test(String(line || "")));
      }

      const hpLine = (!noRoll && action !== "LEVEL")
        ? hpPressure()
        : null;
      if (hpLine && body.indexOf(hpLine) < 0)
        body = [hpLine].concat(body);

      // Opener missed (no Ziggs, no Kobuko) from 3-2: tip the Ionic Spark Jazz Jinx pivot (text only, never auto-switch).
      const hasPivotLine = body.some((line) => /^PIVOT to /.test(String(line)));
      const jazz = hasPivotLine
        ? null
        : set19HyperpopRerollStrategy.jazzPivotReason(st);
      if (jazz)
        body.splice(Math.min(1, body.length), 0, jazz);

      const r = lobby
        ? [lobby].concat(body)
        : body;
      return { action: action, reasons: r.slice(0, lobby || hpLine
        ? 8
        : 7).concat(orderBody as string[]), eclipse: ecl, traits: traits };
    }
    const reasons: Array<string | null> = [];

    if (ecl === false) {
      const tip = set19HyperpopRerollStrategy.pivotReason(st, ecl);

      if (tip) {
        reasons.push(tip);
      } else {
        reasons.push("STRATEGY: Hyperpop opener is dead — prefer Ionic Spark Jinx Fast 9 if you crafted tank items, or Classical Jhin if AD / Classical was open");
      }

      reasons.push("STRATEGY: Lock a Fast 9 plan by 4-1; do not sit a dead Hyperpop opener");

      if (level < 7) {
        const to7 = set19HyperpopRerollStrategy.buyXpLine(st, Math.min(7, level + 1), { spendAll: allIn || bleed });
        reasons.unshift(to7 || "BUY XP");
        return pack("LEVEL", reasons);
      }

      return pack("PIVOT", reasons);
    }

    // Ordered unlock / level steps belong in the ORDER callout (done steps are omitted);
    // ACTIONS below receives only the current unlock step.
    set19HyperpopRerollStrategy.orderLines(st, stage, level, { noXpGate: !allIn && !bleed }).forEach((line) => reasons.push(line));

    // Current unlock step only (ACTIONS)

    if (!hasKobuko) {
      if (ziggsStars < 1)
        reasons.push("BUY every Ziggs");

      if (ziggsStars >= 2 && !ziggsHasItem) {
        reasons.push("Slam a finished item on 2★ Ziggs — that unlocks Kobuko");
      } else if (ziggsStars >= 2 && ziggsHasItem) {
        reasons.push("BUY Kobuko from the next shop — unlock complete");
      } else {
        reasons.push("2-star Ziggs + one item unlocks Kobuko");
      }

    } else if (!hasLulu && (ecl === null || !stageGe(stage, "3-2"))) {
      if (ziggsStars < 1)
        reasons.push("Field Kobuko with Ziggs — keep Hyperpop active to unlock Lulu (10 casts; not in the shop before then)");
    } else if (!hasTristana && (ecl === null || !stageGe(stage, "3-2"))) {
      reasons.push("Keep Hyperpop active — get 5 kills to unlock Tristana (not in the shop before then)");
    }

    // Seraphine: time-gated Stage 2 quest (4 rerolls before the 2-4 carousel).

    if (!((st.stars.seraphine || 0) > 0) && !stageGe(stage, "2-4")) {
      reasons.push("Do 4 rerolls before the Stage 2 carousel to unlock Seraphine (not unlocked yet — not in the shop until then)");
    }

    if (stageGe(stage, "3-2") && !stageGe(stage, "4-1")) {
      reasons.push("STRATEGY: Scout: if two or more boards show Ziggs/Kobuko/Lulu, consider Ionic Spark Jazz Jinx.");
    }

    if (stageGe(stage, "4-1") && ecl === true) {
      reasons.push("STRATEGY: Lock Hyperpop by 4-1 — craft remaining components; hold Teemo comps or strip via Hype removers later");
    }

    if (hyperN && hyperN.n >= 3 && hyperN.n < 5 && stageGe(stage, "4-1")) {
      // PROVISIONAL: Mobalytics Dec 2 — Hyperpop 5 gives Teemo the 3x multiplier; refresh ~Dec 9 with live MetaTFT data
      reasons.push("STRATEGY: Need Hyperpop 5 for Teemo (3x multiplier at 5) — unlock him with 900 Hype");
    }

    // Level 3 at 2-1 (keep 10+ gold, no XP buys); level 4 at 2-3

    if (level < 4) {
      // "Do not buy XP before 2-3" / "Level 4 at 2-3" live in the ORDER callout (orderLines).

      if (stageGe(stage, "2-3") || allIn || bleed) {
        const cost4 = goldToBuyXp(xpToReach(level, st.xp, 4, !!st.cheapLevels));

        if (gold >= cost4 || bleed || allIn) {
          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 4, { spendAll: allIn || bleed }) || "BUY XP to level 4");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 4) || "BUY XP to level 4");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 5 at 3-2

    if (level < 5) {

      if (stageGe(stage, "3-2") || allIn || bleed) {
        const cost5 = goldToBuyXp(xpToReach(level, st.xp, 5, !!st.cheapLevels));

        if (gold >= cost5 || bleed || allIn) {
          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 5, { spendAll: allIn || bleed }) || "BUY XP to level 5");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 5) || "BUY XP to level 5");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    const miss = missing3(st.stars, set19HyperpopRerollStrategy.STAR3);
    // Stage 4+ level deadlines beat unfinished 3★ rolling (6 by 4-1, 7 by 4-5, 8 by 5-2, 9 by 6-2).
    const deadlineLevel =
      level < 6 && stageGe(stage, "4-1")
        ? 6
        : level < 7 && stageGe(stage, "4-5")
          ? 7
          : level < 8 && stageGe(stage, "5-2")
            ? 8
            : level < 9 && stageGe(stage, "6-2")
              ? 9
              : 0;
    // Stage 3 at level 5: hit 50g, then only spend excess (until the 4-1 level-6 deadline).

    if (miss && level === 5 && !deadlineLevel) {
      const target = set19HyperpopRerollStrategy.star3Target(st, miss);
      const who = target.who;
      const rollCut = allIn || noInterest
        ? 0
        : late
          ? GOLD_SAVE_MID
          : GOLD_INTEREST;
      const stay = "STAY at level 5. Hold XP until Ziggs, Kobuko, and Lulu are 3-star";
      if (target.note)
        reasons.push(target.note);

      if (bleed) {
        reasons.unshift(stay);
        reasons.unshift(set19HyperpopRerollStrategy.rollUntilLine(who, 0, gold) || "ROLL. Spend to stabilize");
        return pack("ROLL", reasons);
      }

      if (gold > rollCut || allIn) {
        reasons.unshift(stay);
        reasons.unshift(set19HyperpopRerollStrategy.rollUntilLine(who, rollCut, gold));
        return pack("ROLL", reasons);
      }

      reasons.unshift(stay);
      reasons.unshift(noInterest
        ? null
        : set19HyperpopRerollStrategy.saveLine(gold, rollCut || GOLD_INTEREST));
      return pack("HOLD", reasons);
    }

    if (miss && deadlineLevel) {
      const costD = goldToBuyXp(xpToReach(level, st.xp, deadlineLevel, !!st.cheapLevels));
      reasons.unshift(`Level ${deadlineLevel} deadline — do not burn gold finishing 3★ units`);

      if (gold >= costD || bleed || allIn) {
        reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, deadlineLevel, { spendAll: allIn || bleed }) || `BUY XP to level ${deadlineLevel}`);
        return pack("LEVEL", reasons);
      }

      reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, deadlineLevel) || `BUY XP to level ${deadlineLevel}`);
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    if (miss && level > 5) {
      // Between deadlines: soft-roll for missing 3★ above 50g (never block the next deadline).
      const target = set19HyperpopRerollStrategy.star3Target(st, miss);
      const who = target.who;
      const rollCut = allIn || noInterest
        ? 0
        : late
          ? GOLD_SAVE_MID
          : GOLD_INTEREST;
      if (target.note)
        reasons.push(target.note);

      reasons.unshift(`Still finishing ${UNIT[miss].name} 3★ — only spend gold above ${rollCut || GOLD_INTEREST}; level deadlines come first`);

      if (gold > rollCut || bleed || allIn) {
        reasons.unshift(set19HyperpopRerollStrategy.rollUntilLine(who, bleed || allIn
          ? 0
          : rollCut, gold));
        return pack("ROLL", reasons);
      }

      reasons.unshift(noInterest
        ? null
        : set19HyperpopRerollStrategy.saveLine(gold, rollCut || GOLD_INTEREST));
      return pack("HOLD", reasons);
    }

    // Ziggs / Kobuko / Lulu all 3★ — level 6 now (Mobalytics ~3-7; 4-1 is the latest allowed), 7 at 4-5, 8 at 5-2, 9 at 6-2 (PROVISIONAL)

    if (!miss) {
      reasons.push("PLAY Swain and Garen — Frontman 2 is Kobuko + Swain (not Garen), Choreographer 2 is Lulu + Garen (Synthwave). Unlock Teemo with 900 Hype for Hyperpop 5");

      if (level < 6) {
        const cost6 = goldToBuyXp(xpToReach(level, st.xp, 6, !!st.cheapLevels));

        if (gold >= cost6 || bleed || allIn) {
          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 6, { spendAll: allIn || bleed }) || "BUY XP to level 6");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 6) || "BUY XP to level 6");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      if (level < 7) {

        if (stageGe(stage, "4-5") || allIn || bleed) {
          const cost7 = goldToBuyXp(xpToReach(level, st.xp, 7, !!st.cheapLevels));

          if (gold >= cost7 || bleed || allIn) {
            reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 7, { spendAll: allIn || bleed }) || "BUY XP to level 7");
            return pack("LEVEL", reasons);
          }

          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 7) || "BUY XP to level 7");
          return pack(noInterest
            ? "LEVEL"
            : "HOLD", reasons);
        }

        reasons.unshift("Stabilize at 6 until 4-5, then level for Teemo (Hyperpop 5) / Swain (Frontman 2) / Garen (Choreographer 2)");
        reasons.unshift(interestSave(gold));
        return pack("HOLD", reasons);
      }

      if (level < 8) {

        if (stageGe(stage, "5-2") || allIn || bleed) {
          const cost8 = goldToBuyXp(xpToReach(level, st.xp, 8, !!st.cheapLevels));

          if (gold >= cost8 || bleed || allIn) {
            reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 8, { spendAll: allIn || bleed }) || "BUY XP to level 8");
            return pack("LEVEL", reasons);
          }

        } else {
          reasons.unshift("Stay at 7 until 5-2, then level to 8");
        }

      } else if (level < 9 && (stageGe(stage, "6-2") || allIn)) {
        // Level 9 deadline is 6-2 — do not push early on bleed; stabilize/roll instead.
        const cost9 = goldToBuyXp(xpToReach(level, st.xp, 9, !!st.cheapLevels));

        if (gold >= cost9 || allIn) {
          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 9, { spendAll: allIn }) || "BUY XP to level 9");
          return pack("LEVEL", reasons);
        }

      }

      if ((allIn || bleed) && gold > 0) {
        reasons.unshift(allIn
          ? "ROLL. Spend all gold"
          : "ROLL. Spend to stabilize");
        return pack("ROLL", reasons);
      }

      reasons.unshift("Play the board — craft Teemo BiS when he arrives");
      return pack("HOLD", reasons);
    }

    reasons.unshift(interestSave(gold));
    return pack("HOLD", reasons);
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
    const prio = set19HyperpopRerollStrategy.itemPrioFor(st);
    let slots: SlotMap = {};
    activeUnits().forEach((u) => { slots[u.id] = freeSlots(st, u.id); });
    const builds: BuildRow[] = [];
    function plannedCopies(uid: string, iid: string): number {
      return builds.filter((b) => b.unit === uid && b.item && b.item.id === iid).length;
    }
    function already(uid: string, iid: string): boolean {
      const have = set19HyperpopRerollStrategy.wornItemCopies(st, uid, iid) + plannedCopies(uid, iid);
      return have >= set19HyperpopRerollStrategy.maxItemCopies(uid, iid);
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
        if (!temporary && !set19HyperpopRerollStrategy.unitAcceptsItem(st, uid))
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
        offId = set19HyperpopRerollStrategy.upgradeOff(st, uid, item.id);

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
      return prio.find((id) => set19HyperpopRerollStrategy.unitAcceptsItem(st, id) && (slots[id] || 0) > 0) || null;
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
    const assigned = set19HyperpopRerollStrategy.assignItemsFromState(st);
    assigned.forEach((rec) => {
      if (rec.kind !== "craft" || !rec.item || !rec.unit || !ITEM[rec.item])
        return;

      give(rec.unit, ITEM[rec.item], rec.note || `${UNIT[rec.unit].name} craft`, false, !!rec.temporary);
    });
    const places: PlaceRow[] = [];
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

      const row: PlaceRow = { comp: compId, unit: unitId, why: why || "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      slots[unitId] = (slots[unitId] || 0) - 1;
    }
    const heldComps: string[] = [];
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
      tryAdd(stratSb.bestHolder(c, st, null, slots));
      stratSb.compHolderPrio(st, c).concat(stratSb.HOLDER_TIEBREAK).forEach((uid) => {
        if (!stratSb.isPrimaryItemHolder(uid) || !(st.stars[uid] > 0))
          return;

        if (!stratSb.onSuggestedBoard(st, uid) || holdsTg(st, uid))
          return;

        if (stratSb.LEFTOVER_ITEM_HOLDERS.indexOf(uid) >= 0)
          return;

        if ((slots[uid] || 0) <= 0)
          return;

        const holdsThisComp = worn(st, uid).some((e) => e.kind === "comp" && e.id === c);
        if (holdsThisComp)
          return;

        if (!stratSb.compBuildsAnyBis(st, uid, c))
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
      if (!placed && (lootIndex != null || (st.comps[c] || 0) > 0))
        heldComps.push(c);
    }
    COMP8.concat(["spatula", "pan"]).forEach((c) => { placeLooseComp(c); });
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

      places.push({ comp: c, unit: "", why: "HOLD on bench" });
    });
    let pickLine: string | null = null;
    const leftoverIds = COMP8.filter((c) => pool[c] > 0);

    if (leftoverIds.length) {
      const picks: string[] = [];
      const addPick = function(id: string | null | undefined): void {
        if (!id || picks.length >= 3 || picks.indexOf(id) >= 0)
          return;

        picks.push(id);
      };
      prio.forEach((uid) => {
        UNIT[uid].ranked.forEach((iid) => {
          if (picks.length >= 3)
            return;

          const it = ITEM[iid];
          if (!it || it.emblem)
            return;

          if (set19HyperpopRerollStrategy.holdsItemAtCap(st, uid, iid))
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
    }

    return { builds: builds, places: places, pickLine: pickLine };
  }

  rankedWhy(uid: string, iid: string): string {
    const r = set19HyperpopRerollStrategy.itemRank(uid, iid);
    if (r >= ITEM_RANK_NONE || !UNIT[uid])
      return "";

    if (r === 0)
      return `BiS for ${  UNIT[uid].name}`;

    return `${UNIT[uid].name  } #${  r + 1}`;
  }
  placeCompWhy(compId: string, unitId: string, hint: string, st: CoachState): string {
    const h = String(hint || "").trim();
    if (h)
      return h;

    if (!unitId || !UNIT[unitId])
      return "park until pair";

    // Never BiS-label Lulu / Garen / Swain.
    if (set19HyperpopRerollStrategy.LEFTOVER_ITEM_HOLDERS.indexOf(unitId) >= 0)
      return "temporary holder";

    if (unitId === "ziggs" && !(st.stars.kobuko > 0))
      return "Kobuko unlock craft";

    const targetId = set19HyperpopRerollStrategy.compBuildsAnyBis(st, unitId, compId);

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
      const r = set19HyperpopRerollStrategy.rankedWhy(unitId, item.id);
      if (r)
        return r;
    }

    return "";
  }
  placeItemWhy(it: ItemDef, dest: string | null, st: CoachState): string {
    if (!it || !dest || !UNIT[dest])
      return "";

    const ranked = set19HyperpopRerollStrategy.rankedWhy(dest, it.id);
    if (ranked)
      return ranked;

    if (it.emblem)
      return set19HyperpopRerollStrategy.emblemWhy(it, dest);

    if (dest === "ziggs" && !(st.stars.kobuko > 0) && set19HyperpopRerollStrategy.ziggsCompletedCount(st) === 0)
      return "Kobuko unlock craft";

    if (it.id === "tg")
      return "empty carry for TG";

    if (it.role === "SPECIAL")
      return "+1 board slot";

    if (it.role === "TANK" && set19HyperpopRerollStrategy.TANK_IDS.indexOf(dest) >= 0)
      return "primary tank";

    if (it.role === "CARRY" && set19HyperpopRerollStrategy.CARRY_IDS.indexOf(dest) >= 0)
      return "free carry slot";

    return "free slot";
  }
  moveItemWhy(it: ItemDef, fromId: string, destId: string | null): string {
    if (!it)
      return "";

    if (!destId)
      return "wrong holder";

    const ranked = set19HyperpopRerollStrategy.rankedWhy(destId, it.id);
    if (ranked)
      return ranked;

    if (it.emblem)
      return set19HyperpopRerollStrategy.emblemWhy(it, destId);

    if (it.role === "TANK" && (set19HyperpopRerollStrategy.CARRY_IDS.indexOf(fromId) >= 0 || set19HyperpopRerollStrategy.EARLY_CARRY.indexOf(fromId) >= 0))
      return "tank item off carry";

    if (it.role === "CARRY" && set19HyperpopRerollStrategy.TANK_IDS.indexOf(fromId) >= 0)
      return "carry item off tank";

    return "better holder";
  }
  swapOffClause(st: CoachState, uid: string, offId: string, eclipse: EclipsePlan): string {
    const it = ITEM[offId];
    const name = it
      ? it.name
      : offId;
    const dest = set19HyperpopRerollStrategy.relocateDest(st, it, uid, eclipse, {});
    if (dest)
      return `SWAP ${  name  } off ${  UNIT[uid].name  } onto ${  UNIT[dest].name}`;

    return `SWAP ${  name  } off ${  UNIT[uid].name  } to the bench`;
  }

  itemNotes(st: CoachState): CoachNote[] {
    const notes: CoachNote[] = [];
    const strat = set19HyperpopRerollStrategy;
    const reforgers = strat.reforgerCount(st);
    // RULE: MOVE requires a reforger/remover. With 0, emit no MOVE actions at all.
    if (reforgers < 1)
      return notes;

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
      return notes.some((n) => typeof n === "object" && n.move && n.move.kind === "item"
        && n.move.item === iid && n.move.from === fromId && n.move.to === toId);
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

      if (strat.reversesAfterEquip(sim, toId, iid, "item"))
        return;

      notes.push({
        text: `MOVE ${it.name} off ${UNIT[fromId].name} onto ${UNIT[toId].name}`,
        why: why,
        move: { kind: "item", from: fromId, to: toId, item: iid }
      });
      claimIncoming(toId);
      movesLeft -= 1;
    }

    // Priority 1: Teemo handoff — JG / Flail off Ziggs onto Teemo (only legal BiS strip exception).

    if ((st.stars.teemo || 0) > 0 && (st.stars.ziggs || 0) > 0) {
      strat.ZIGGS_TEEMO_HANDOFF.forEach((iid) => {
        if (movesLeft <= 0)
          return;

        if (strat.wornItemCopies(st, "ziggs", iid) <= 0)
          return;

        pushBisMove("ziggs", "teemo", iid, "Teemo handoff — use Hype Item Remover / Reforger");
      });
    }

    // Priority 2: assignItems MOVE list (BiS-gated via canMoveItem).
    const assigned = strat.assignItemsFromState(st);
    assigned.forEach((rec) => {
      if (movesLeft <= 0)
        return;

      const isMove = rec.kind === "move" && !!rec.item && !!rec.from && !!rec.to;
      if (!isMove)
        return;

      pushBisMove(rec.from!, rec.to!, rec.item!, rec.note || "better BiS holder");
    });

    // Priority 3: emblem wrong-trait strips + BiS-legal completed-item relocates.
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

    // Worn components: MOVE only with reforger (already gated above) to a strictly better BiS holder.
    activeUnits().forEach((u) => {
      if (movesLeft <= 0)
        return;

      const canStrip = (st.stars[u.id] > 0) && strat.onSuggestedBoard(st, u.id);
      if (!canStrip)
        return;

      worn(st, u.id).forEach((e) => {
        if (movesLeft <= 0 || e.kind !== "comp")
          return;

        const dest = strat.compMoveDest(e.id, u.id, st);
        if (!dest || openSlots(dest) <= 0)
          return;

        if (alreadyMoved(u.id, dest, e.id))
          return;

        // No-reversal: simulate MOVE; drop if dest would immediately send it elsewhere.
        const sim = strat.cloneEquipState(st);
        if (!strat.applyGearMove(sim, u.id, dest, e.id))
          return;

        if (strat.reversesAfterEquip(sim, dest, e.id, "comp"))
          return;

        const full = compFull(e.id);
        const why = strat.placeCompWhy(e.id, dest, "", st);
        notes.push({
          text: `MOVE ${full} off ${u.name} onto ${UNIT[dest].name}`,
          why: why,
          move: { kind: "item", from: u.id, to: dest, item: e.id }
        });
        claimIncoming(dest);
        movesLeft -= 1;
      });
    });

    return notes;
  }

  suggestedActions(
    st: CoachState,
    focus: DecideResult,
    spots: PlacementNotes,
    mistakes: CoachNote[],
    built: SuggestBuildsResult
  ): SuggestedAction[] {
    const buckets: Record<string, SuggestedAction[]> = { hp: [], board: [], items: [], craft: [], econ: [], later: [] };
    const seen: Record<string, boolean> = {};
    function noteText(raw: CoachNote | null | undefined): string {
      if (raw && typeof raw === "object")
        return String(raw.text || "");

      return String(raw || "");
    }
    function noteMove(raw: CoachNote | null | undefined): MoveAction | null {
      return raw && typeof raw === "object" && raw.move
        ? raw.move
        : null;
    }
    function noteWhy(raw: CoachNote | null | undefined): string {
      return raw && typeof raw === "object" && raw.why
        ? String(raw.why).trim()
        : "";
    }
    function classify(text: string, craft: number | null | undefined, place: PlaceAction | null | undefined): string {
      const t = String(text || "").replace(/^\s+/, "");
      if (/Under \d+ HP|spend everything|spend to stabilize/i.test(t))
        return "hp";

      if (/^BENCH\b/.test(t) || /^MOVE .+ to (the )?(front|back) row/.test(t)
        || /^MOVE .+ to row \d/.test(t))
        return "board";

      if (/^MOVE .+ off .+ onto /.test(t) || /^MOVE .+ off .+ to the bench/.test(t)
        || /^SWAP .+ off /.test(t) || /^REMOVE /.test(t))
        return "items";

      if (craft != null)
        return "craft";

      if (place)
        return "craft";

      if (/^COMBINE\b/.test(t))
        return "craft";

      if (/^PLACE\b/.test(t))
        return "craft";

      if (/^(PUT|PARK)\b/.test(t))
        return "craft";

      if (/^BUILD\b/.test(t) || /^STRATEGY:/i.test(t) || /^ORDER:/i.test(t))
        return "later";

      if (/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/.test(t))
        return "econ";

      if (/^STAY\b/.test(t))
        return "econ";

      if (/^BUY every/i.test(t))
        return "econ";

      if (/^PUT one item/i.test(t))
        return "econ";

      if (/^2-star Ziggs/i.test(t))
        return "econ";

      if (/^Field Kobuko/i.test(t))
        return "econ";

      if (/^PLAY Swain/i.test(t))
        return "econ";

      if (/^Do not (push|buy XP)/i.test(t))
        return "econ";

      if (/^Stabilize at/i.test(t))
        return "econ";

      if (/^Stay at 7/i.test(t))
        return "econ";

      if (/^Do \d+ rerolls/i.test(t))
        return "econ";

      if (/^Play the board/i.test(t))
        return "econ";

      return "later";
    }
    function add(text: string | null | undefined, craft?: number | null, place?: PlaceAction | null, move?: MoveAction | null, why?: string | null): void {
      const k = String(text || "").trim().replace(/\s+/g, " ").toLowerCase();
      if (!k || seen[k])
        return;

      seen[k] = true;
      const whyText = why
        ? String(why).trim()
        : "";
      const row = {
        text: text,
        craft: craft == null
          ? null
          : craft,
        place: place || null,
        move: move || null,
        why: whyText || null
      };
      buckets[classify(text, craft, place)].push(row);
    }
    function craftText(b: BuildRow): string {
      const swap = b.off
        ? set19HyperpopRerollStrategy.swapOffClause(st, b.unit, b.off, focus.eclipse)
        : null;
      return craftLine(b.item, b.unitName, swap);
    }
    const reservedGear = sanitizeGear(st.gear);
    function reserveSlot(unitId: string, eq: Equip | null | undefined): void {
      const row = reservedGear[unitId];
      if (!row || !eq)
        return;

      if (eq.id === "tg") {
        reservedGear[unitId] = [{ kind: "item", id: "tg" }, null, null];
        return;
      }

      const empty = row.indexOf(null);
      if (empty >= 0)
        row[empty] = eq;
    }
    const releaseWorn = function(unitId: string, eq: Equip | null | undefined): void {
      const row = reservedGear[unitId];
      if (!row || !eq)
        return;

      for (let i = 0; i < row.length; i++) {

        if (row[i] && row[i].kind === eq.kind && row[i].id === eq.id) { row[i] = null; return; }

      }
    };
    (built.builds || []).forEach((b, i) => {
      if (!b.have || !set19HyperpopRerollStrategy.onSuggestedBoard(st, b.unit))
        return;

      add(craftText(b), i, null, null, set19HyperpopRerollStrategy.combineWhy(b.note, b.item, b.unit));
      if (!b.off && b.item)
        reserveSlot(b.unit, { kind: "item", id: b.item.id });
    });
    (built.places || []).forEach((p) => {
      const full = compFull(p.comp);
      // No valid BiS target — HOLD the component on the bench (never PLACE on leftovers).

      if (!p.unit) {
        if (p.why && /HOLD on bench/i.test(p.why))
          add(`HOLD ${  full  } on bench`, null);

        return;
      }

      if (!(st.stars[p.unit] > 0))
        return;

      if (!set19HyperpopRerollStrategy.onSuggestedBoard(st, p.unit))
        return;

      if (holdsTg(st, p.unit))
        return;

      if (freeSlots(st, p.unit) <= 0)
        return;

      const holders: string[] = [];
      activeUnits().forEach((u) => {
        const _cb38 = worn(st, u.id).some((e) => e.kind === "comp" && e.id === p.comp);
        if (_cb38)
          holders.push(u.id);
      });
      const elsewhere = holders.filter((id) => id !== p.unit);
      const why = set19HyperpopRerollStrategy.placeCompWhy(p.comp, p.unit, p.why, st);
      const fromBench = (st.comps[p.comp] || 0) > 0;
      const fromLoot = p.loot != null;
      if (holders.indexOf(p.unit) >= 0)
        return;

      const doneSameLine = worn(st, p.unit).some((e) => {
        if (e.kind !== "item" || !ITEM[e.id])
          return false;

        const line = ITEM[e.id];
        return line.a === p.comp && line.b === p.comp;
      });

      if (elsewhere.length) {

        if (fromBench || fromLoot) {
          const place = fromLoot
            ? { loot: p.loot, unit: p.unit }
            : { comp: p.comp, unit: p.unit };
          add(`PLACE ${  full  } on ${  UNIT[p.unit].name}`, null, place, null, why);
          reserveSlot(p.unit, { kind: "comp", id: p.comp });
          return;
        }

        if (doneSameLine)
          return;

        // Worn component relocate is a MOVE — requires reforger (itemNotes emits these).
        // Never disguise a reforger-0 flip-flop as PLACE … from=…
        if (set19HyperpopRerollStrategy.reforgerCount(st) < 1)
          return;

        const fromId = elsewhere[0];
        const move: MoveAction = { kind: "item", from: fromId, to: p.unit, item: p.comp };
        add(`MOVE ${  full  } off ${  UNIT[fromId].name  } onto ${  UNIT[p.unit].name}`, null, null, move, why);
        releaseWorn(fromId, { kind: "comp", id: p.comp });
        reserveSlot(p.unit, { kind: "comp", id: p.comp });
        return;
      }

      const canClick = fromBench || fromLoot;
      const place = !canClick
        ? null
        : fromLoot
          ? { loot: p.loot, unit: p.unit }
          : { comp: p.comp, unit: p.unit };
      add(`PLACE ${  full  } on ${  UNIT[p.unit].name}`, null, place, null, why);
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "item")
        return;

      const it = ITEM[eq.id];
      if (!it)
        return;

      if (it.emblem) {
        // Every emblem on the bench gets an ACTION (PLACE / PUT / PARK) — never silent.
        const em = set19HyperpopRerollStrategy.emblemAction(it, virt, i, focus.eclipse);
        add(em.text, null, em.place, null, em.why);
        if (em.place)
          reserveSlot(em.place.unit, { kind: "item", id: it.id });

        return;
      }

      const advice = set19HyperpopRerollStrategy.completedLootAction(it, virt, i, focus.eclipse);
      add(advice.text, null, advice.place, null, advice.why);
      if (advice.place)
        reserveSlot(advice.place.unit, { kind: "item", id: it.id });
    });
    if (built.pickLine)
      add(built.pickLine, null);

    (mistakes || []).forEach((raw) => {
      add(noteText(raw), null, null, noteMove(raw), noteWhy(raw));
    });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return buckets.hp.concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
  }

}
const set19HyperpopRerollStrategy = new Set19HyperpopRerollStrategy();

registerStrategy("set19", {
  id: "hyperpop-reroll",
  name: "Hyperpop Reroll",
  rankOrder: set19HyperpopRerollStrategy.BOARD_PRIO,
  itemPrio: set19HyperpopRerollStrategy.ITEM_PRIO,
  star3: set19HyperpopRerollStrategy.STAR3,
  front: set19HyperpopRerollStrategy.FRONT,
  tankIds: set19HyperpopRerollStrategy.TANK_IDS,
  carryIds: set19HyperpopRerollStrategy.CARRY_IDS,
  posFront: set19HyperpopRerollStrategy.POS_FRONT,
  posStd: set19HyperpopRerollStrategy.POS_STD,
  targetTraits: set19HyperpopRerollStrategy.TARGET_TRAITS,
  decide: set19HyperpopRerollStrategy.decide,
  suggestBuilds: set19HyperpopRerollStrategy.suggestBuilds,
  placementNotes: set19HyperpopRerollStrategy.placementNotes,
  itemNotes: set19HyperpopRerollStrategy.itemNotes,
  suggestedActions: set19HyperpopRerollStrategy.suggestedActions,
  suggestPositions: set19HyperpopRerollStrategy.suggestPositions,
  eclipsePlan: set19HyperpopRerollStrategy.eclipsePlan,
  hasLunarEmblem: set19HyperpopRerollStrategy.hasLunarEmblem,
  relocateDest: set19HyperpopRerollStrategy.relocateDest,
  itemDest: set19HyperpopRerollStrategy.itemDest,
  saveLine: set19HyperpopRerollStrategy.saveLine,
  buyXpLine: set19HyperpopRerollStrategy.buyXpLine
});
