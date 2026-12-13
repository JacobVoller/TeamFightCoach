/* Set 19 — Ionic Spark strategy (Comp B, Fast 9).
   Comp B from req/set19-strategy.md. Pivot tips are STRATEGY-only (never auto-switch).
   No scouting checkbox — pivots use dead-comp / opener signals. */
class Set19IonicStrategy extends StrategyBase implements Strategy {
  id = "ionic";
  name = "Ionic Spark";

  STAR3: string[] = []; // not a 3★ reroll
  BOARD_PRIO: string[] = ["jinx", "gwen", "shyvana", "tibbers", "annie", "aurora", "elise", "missfortune", "leona19"];
  ITEM_PRIO: string[] = ["shyvana", "jinx", "gwen", "tibbers", "leona19", "annie"];
  FRONT: string[] = ["shyvana", "tibbers", "elise", "leona19", "annie"];
  TANK_IDS: string[] = ["shyvana", "tibbers", "elise", "leona19", "annie"];
  CARRY_IDS: string[] = ["jinx", "gwen"];
  EARLY_CARRY: string[] = ["yunara"]; // tempo until Jinx
  CARRY_ITEMS: string[] = ["rb", "ie", "lw", "jg", "hoj", "eon", "gs", "db", "red", "flail"];
  TANK_ITEMS: string[] = ["gargoyle", "warmog", "visage", "crown", "steadfast", "claw", "bramble", "sunfire", "vow"];

  traitIds(name: string): string[] {
    const setDef = findSet("set19");
    const row = setDef && (setDef.traits || []).filter((t) => t.name === name)[0];
    return row
      ? row
        .ids
        .slice()
      : [];
  }
  IONIC: string[] = this.traitIds("Ionic Spark");
  HITMAKER: string[] = this.traitIds("Hitmaker");
  BODYGUARD: string[] = this.traitIds("Bodyguard");

  POS_FRONT: PosMap = { shyvana: [0, 3], tibbers: [0, 4], elise: [0, 2], leona19: [0, 1], annie: [1, 4] };
  POS_STD: PosMap = Object.assign({
    jinx: [3, 6],
    gwen: [3, 5],
    aurora: [3, 4],
    missfortune: [3, 3],
    yunara: [3, 2]
  }, this.POS_FRONT);

  TARGET_TRAITS: TargetTrait[] = [
    { name: "Ionic Spark", ids: this.IONIC, need: 7 },
    { name: "Hitmaker", ids: this.HITMAKER, need: 2 },
    { name: "Bodyguard", ids: this.BODYGUARD, need: 2 }
  ];

  saveLine(gold: number, floor: number): string | null {
    const target = Math.min(GOLD_INTEREST, Math.max(0, num(floor, 0)));
    return (!(target > 0) || gold >= target)
      ? null
      : `SAVE to ${  target  } gold.`;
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
    return (rem <= 0)
      ? `LEVEL up to ${  goal  }${noRoll
        ? ". Do not roll"
        : ""}`
      : (gold >= cost || opts.spendAll)
      ? `BUY XP to level ${  goal  } (${  cost  } gold)${  noRoll
        ? ". Do not roll"
        : ""}`
      : (st.interestDisabled)
      ? `BUY XP to level ${  goal  } (${  cost  } gold)${  noRoll
        ? ". Do not roll"
        : ""}`
      : set19IonicStrategy.saveLine(gold, cost);
  }
  rollUntilLine(unitName: string, floor: number, gold: number): string | null {

    return (gold > floor)
      ? (!(floor > 0))
        ? `ROLL for ${  unitName  }. Spend all gold`
        : `ROLL for ${  unitName  } until ${  floor  } gold`
      : set19IonicStrategy.saveLine(gold, floor);
  }

  onBoard(st: CoachState, id: string): boolean {
    return (st.placed || []).some((p) => p.id === id);
  }
  hasLunarEmblem(_st: CoachState): boolean {
    return false;
  }

  tankItemsOnIonicOrHitmaker(st: CoachState): number {
    const ionicHit = set19IonicStrategy
      .IONIC
      .concat(set19IonicStrategy.HITMAKER);
    let n = 0;
    ionicHit.forEach((id) => {
      if (!(st.stars[id] > 0))
        return;

      worn(st, id).forEach((e) => {
        if (e.kind === "item" && ITEM[e.id] && ITEM[e.id].role === "TANK")
          n += 1;
      });
    });
    return n;
  }

  /** true once Ionic is on / committed; false when dead at/after 4-1. */
  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean): EclipsePlan {
    const ionicN = set19IonicStrategy
      .IONIC
      .filter((id) => owned.indexOf(id) >= 0)
      .length;
    const hasShyvana = owned.indexOf("shyvana") >= 0;
    const annie2 = false; // stars checked via owned only here; decide uses full state for tips
    return (ionicN >= 2 || hasShyvana)
      ? true
      : (owned.indexOf("annie") >= 0 && stageGe(stage, "3-2"))
      ? true
      : (!stageGe(stage, "4-1"))
      ? null
      : (ionicN >= 1 || hasShyvana || annie2)
      ? true
      : false;
  }

  /** Commit with full state (tank-item slam / Annie 2★). */
  eclipsePlanState(st: CoachState): EclipsePlan {
    const owned = ownedIds(st.stars);
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    const ionicN = set19IonicStrategy
      .IONIC
      .filter((id) => owned.indexOf(id) >= 0)
      .length;
    return (ionicN >= 2 || owned.indexOf("shyvana") >= 0 || (st
      .stars
      .annie || 0) >= 2)
      ? true
      : (set19IonicStrategy.tankItemsOnIonicOrHitmaker(st) >= 3)
      ? true
      : (!stageGe(stage, "4-1"))
      ? null
      : (ionicN >= 1 || set19IonicStrategy.tankItemsOnIonicOrHitmaker(st) > 0)
      ? true
      : false;
  }

  hyperpopOpener(st: CoachState): boolean {
    return (st
      .stars
      .ziggs || 0) >= 2 || (st
      .stars
      .kobuko || 0) > 0;
  }
  jhinOpener(st: CoachState): boolean {
    const classical = set19IonicStrategy.traitIds("Classical");
    const n = classical
      .filter((id) => (st.stars[id] || 0) > 0)
      .length;
    return n >= 2 || (st
      .stars
      .jhin || 0) > 0 || (st
      .stars
      .thresh || 0) > 0;
  }

  /** STRATEGY pivot when Ionic is dead — board / stage state only. */
  pivotReason(st: CoachState, ecl: EclipsePlan): string | null {
    if (ecl !== false)
      return null;

    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    return (!stageGe(stage, "3-2"))
      ? null
      : (set19IonicStrategy.hyperpopOpener(st))
      ? "PIVOT to Hyperpop Reroll: Ionic Spark opener is dead (switch STRATEGY to Hyperpop Reroll)"
      : (set19IonicStrategy.jhinOpener(st))
      ? "PIVOT to Classical Jhin: Ionic Spark opener is dead (switch STRATEGY to Classical Jhin)"
      : null;
  }

  traitCounts(owned: string[]): TraitCountRow[] {
    return set19IonicStrategy
      .TARGET_TRAITS
      .map((r) => {
      const n = r
        .ids
        .filter((id) => owned.indexOf(id) >= 0)
        .length;
      return { name: r.name, n: n, need: r.need, on: n >= r.need };
    });
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || set19IonicStrategy.BOARD_PRIO);
    return ids
      .slice(0, Math.max(0, cap))
      .map((id) => byId[id]);
  }
  suggestedBoardIds(st: CoachState | null | undefined): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    if (!st)
      return out;

    const pool = ownedPlacedPool(st, st.placed || []);
    set19IonicStrategy
      .selectForBoard(pool, boardCap(st), set19IonicStrategy.BOARD_PRIO)
      .forEach((p) => { out[p.id] = true; });
    return out;
  }
  onSuggestedBoard(st: CoachState, id: string): boolean {
    const board = set19IonicStrategy.suggestedBoardIds(st);
    return (!Object
      .keys(board)
      .length)
      ? (st.stars[id] || 0) > 0
      : !!board[id];
  }

  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const pool = st
      ? ownedPlacedPool(st, placed)
      : (placed || []).slice();
    const selected = st
      ? set19IonicStrategy.selectForBoard(pool, boardCap(st), set19IonicStrategy.BOARD_PRIO)
      : pool;
    const layout = set19IonicStrategy.POS_STD;
    const out: PlacedUnit[] = [];
    const used: Record<string, boolean> = {};
    function placeAt(p: PlacedUnit, pos: PosCoord | null | undefined): boolean {
      if (!pos || used[`${pos[0]},${pos[1]}`])
        return false;

      used[`${pos[0]},${pos[1]}`] = true;
      out.push(Object.assign({}, p, { pos: [pos[0], pos[1]] }));
      return true;
    }
    // Annie dies first — place just in front of Tibbers (row 1 same col, else adjacent on row 0)
    const hasTibbers = selected.some((p) => p.id === "tibbers");
    const frontSelected = selected.filter((p) => set19IonicStrategy
      .FRONT
      .indexOf(p.id) >= 0 && p.id !== "annie");
    frontSelected.sort((a, b) => {
      const ca = (set19IonicStrategy.POS_FRONT[a.id] && set19IonicStrategy.POS_FRONT[a.id][1]) || 3;
      const cb = (set19IonicStrategy.POS_FRONT[b.id] && set19IonicStrategy.POS_FRONT[b.id][1]) || 3;
      return ca - cb;
    });
    const frontCols = colsCentered(frontSelected.length);
    const frontColById: Record<string, number> = {};
    frontSelected.forEach((p, i) => { frontColById[p.id] = frontCols[i]; });
    const order = selected
      .slice()
      .sort((a, b) => {
      let pa = set19IonicStrategy
        .BOARD_PRIO
        .indexOf(a.id);
      if (pa < 0)
        pa = BOARD_PRIO_NONE;

      let pb = set19IonicStrategy
        .BOARD_PRIO
        .indexOf(b.id);
      if (pb < 0)
        pb = BOARD_PRIO_NONE;

      return pa - pb;
    });
    order.forEach((p) => {

      if (p.id === "annie") {
        const tibCol = frontColById.tibbers !== undefined
          ? frontColById.tibbers
          : (layout.tibbers && layout.tibbers[1]) || 4;
        if (hasTibbers && placeAt(p, [1, tibCol]))
          return;

        if (hasTibbers && placeAt(p, [0, Math.max(0, tibCol - 1)]))
          return;

        if (placeAt(p, [0, tibCol]))
          return;
      }

      const ideal = layout[p.id];

      if (set19IonicStrategy
        .FRONT
        .indexOf(p.id) >= 0 && p.id !== "annie" && frontColById[p.id] !== undefined) {
        if (placeAt(p, [0, frontColById[p.id]]))
          return;
      }

      if (ideal && placeAt(p, ideal))
        return;

      let row = set19IonicStrategy
        .FRONT
        .indexOf(p.id) >= 0
        ? 0
        : 3;
      if (ideal)
        row = ideal[0];

      if (set19IonicStrategy
        .FRONT
        .indexOf(p.id) >= 0 && p.id !== "annie")
        row = 0;

      if (set19IonicStrategy
        .CARRY_IDS
        .indexOf(p.id) >= 0 || set19IonicStrategy
        .EARLY_CARRY
        .indexOf(p.id) >= 0) {
        if (row === 0)
          row = 3;
      }

      let empty = firstEmpty(out, ideal || [row, 3]);

      if (empty) {

        if (set19IonicStrategy
          .FRONT
          .indexOf(p.id) >= 0 && p.id !== "annie" && empty[0] !== 0) {
          empty = firstEmpty(out, [0, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        if ((set19IonicStrategy
          .CARRY_IDS
          .indexOf(p.id) >= 0 || set19IonicStrategy
          .EARLY_CARRY
          .indexOf(p.id) >= 0) && empty[0] === 0) {
          empty = firstEmpty(out, [3, ideal
            ? ideal[1]
            : 3]) || empty;
        }

        placeAt(p, empty);
      }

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
      set19IonicStrategy
        .suggestPositions(placed, st)
        .forEach((p) => { idealById[p.id] = p; });
    }

    const drop = placed.filter((p) => !idealById[p.id]);

    if (drop.length) {
      drop.forEach((p) => {
        notes.push(`BENCH ${UNIT[p.id].name}`);
        bad[p.id] = true;
      });
    } else if (placed.length > cap) {
      const extra = placed.length - cap;
      notes.push(`BENCH ${extra}${extra === 1
        ? " unit"
        : " units"}. Board only has ${cap} slots`);
    }

    set19IonicStrategy
      .CARRY_IDS
      .concat(set19IonicStrategy.EARLY_CARRY, ["aurora", "missfortune"])
      .forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] === 0) {
        notes.push(`MOVE ${UNIT[id].name} to the back row`);
        bad[id] = true;
      }

    });
    set19IonicStrategy
      .FRONT
      .filter((id) => id !== "annie")
      .forEach((id) => {
      const p = byId[id];

      if (p && p.pos[0] !== 0 && !bad[id]) {
        notes.push(`MOVE ${UNIT[id].name} to the front row`);
        bad[id] = true;
      }

    });
    // Annie must not sit in the Jinx corner
    const annie = byId.annie;
    const jinx = byId.jinx;

    if (annie && jinx && annie.pos[0] === jinx.pos[0] && annie.pos[1] === jinx.pos[1]) {
      notes.push("MOVE Annie in front of Tibbers (die first)");
      bad.annie = true;
    } else if (annie && annie.pos[0] >= 3) {
      notes.push("MOVE Annie in front of Tibbers (die first)");
      bad.annie = true;
    }

    Object
      .keys(idealById)
      .forEach((id) => {
      const cur = byId[id];
      const want = idealById[id];
      if (!cur || !want || bad[id])
        return;

      if (cur.pos[0] === want.pos[0] && cur.pos[1] === want.pos[1])
        return;

      notes.push(`MOVE ${UNIT[id].name} to row ${want.pos[0] + 1}, column ${want.pos[1] + 1}`);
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

    const inRank = set19IonicStrategy.itemRank(uid, incomingId);
    if (inRank >= ITEM_RANK_NONE)
      return null;

    let worst: string | null = null;
    let worstRank = -1;
    for (let i = 0; i < held.length; i++) {
      const iid = held[i].id;
      if (iid === incomingId)
        return null;

      const r = set19IonicStrategy.itemRank(uid, iid);

      if (r > worstRank) { worstRank = r; worst = iid; }

    }
    return (!worst || inRank >= worstRank)
      ? null
      : worst;
  }

  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    // Never put carry loot on tanks or tank loot on carries

    if (set19IonicStrategy
      .CARRY_ITEMS
      .indexOf(it.id) >= 0) {
      const want = st
        .stars
        .jinx > 0
        ? set19IonicStrategy.CARRY_IDS
        : set19IonicStrategy
          .CARRY_IDS
          .concat(set19IonicStrategy.EARLY_CARRY);
      const ok = function(id: string): boolean {
        if (id === fromId || !(st.stars[id] > 0) || !set19IonicStrategy.onSuggestedBoard(st, id) || claimed[id])
          return false;

        if (set19IonicStrategy
          .TANK_IDS
          .indexOf(id) >= 0)
          return false;

        if (holdsTg(st, id))
          return false;

        const _cb39 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
        return (_cb39)
          ? false
          : freeSlots(st, id) > 0;
      };
      if ((st
        .stars
        .jinx || 0) > 0 && ok("jinx") && UNIT
        .jinx
        .ranked
        .indexOf(it.id) >= 0)
        return "jinx";

      if ((st
        .stars
        .gwen || 0) > 0 && ok("gwen") && UNIT
        .gwen
        .ranked
        .indexOf(it.id) >= 0)
        return "gwen";

      const ranked = want.filter((id) => ok(id) && UNIT[id]
        .ranked
        .indexOf(it.id) >= 0)[0];
      return (ranked)
        ? ranked
        : want.filter(ok)[0] || null;
    }

    const want = it.id === "tg"
      ? set19IonicStrategy.CARRY_IDS
      : it.role === "SPECIAL"
        ? set19IonicStrategy.ITEM_PRIO
        : it.role === "TANK"
          ? set19IonicStrategy.TANK_IDS
          : set19IonicStrategy
            .CARRY_IDS
            .concat(set19IonicStrategy.EARLY_CARRY);
    function ok(id: string): boolean {
      if (id === fromId || !(st.stars[id] > 0) || !set19IonicStrategy.onSuggestedBoard(st, id) || claimed[id])
        return false;

      if (want.indexOf(id) < 0 && set19IonicStrategy
        .ITEM_PRIO
        .indexOf(id) < 0)
        return false;

      if (it.role === "TANK" && set19IonicStrategy
        .CARRY_IDS
        .indexOf(id) >= 0)
        return false;

      if (it.role === "CARRY" && set19IonicStrategy
        .TANK_IDS
        .indexOf(id) >= 0)
        return false;

      if (holdsTg(st, id))
        return false;

      if (it.id === "tg")
        return freeSlots(st, id) >= 3;

      const _cb40 = worn(st, id).some((e) => e.kind === "item" && e.id === it.id);
      return (_cb40)
        ? false
        : freeSlots(st, id) > 0;
    }
    const ranked = set19IonicStrategy.ITEM_PRIO.filter((id) => ok(id) && UNIT[id]
      .ranked
      .indexOf(it.id) >= 0)[0];
    if (ranked)
      return ranked;

    const roleHit = want.filter(ok)[0];
    return (roleHit)
      ? roleHit
      : set19IonicStrategy.ITEM_PRIO.filter(ok)[0] || null;
  }
  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it)
      return null;

    const dest = set19IonicStrategy.itemDest(it, fromId, st, eclipse, claimed);
    if (dest && dest !== fromId && freeSlots(st, dest) > 0 && !holdsTg(st, dest))
      return dest;

    if (it.emblem)
      return null;

    for (let i = 0; i < set19IonicStrategy
      .ITEM_PRIO
      .length; i++) {
      const id = set19IonicStrategy.ITEM_PRIO[i];
      if (id === fromId)
        continue;

      if (claimed[id])
        continue;

      if (!(st.stars[id] > 0))
        continue;

      if (!set19IonicStrategy.onSuggestedBoard(st, id))
        continue;

      if (holdsTg(st, id))
        continue;

      if (it.id === "tg"
        ? freeSlots(st, id) >= 3
        : freeSlots(st, id) > 0)
        return id;
    }
    return null;
  }
  /** Auto-combine into `iid` on `uid` is wanted only when it is a ranked item the unit does not wear yet. */
  intendedResult(st: CoachState, uid: string, iid: string): boolean {
    const it = ITEM[iid];
    return !!it && !it.emblem && !!UNIT[uid] && UNIT[uid]
      .ranked
      .indexOf(iid) >= 0 && !worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
  }

  /** Worn (or same-pass pending) component on `uid` that would auto-combine with `compId` into an unwanted item. */
  placeClash(st: CoachState, uid: string, compId: string, pending?: Record<string, string[]> | null): { resident: string; result: string } | null {
    const resident = set19AutoCombine.residentComps(st, uid, pending);
    return set19AutoCombine.clash(compId, resident, (iid) => set19IonicStrategy.intendedResult(st, uid, iid));
  }
  bestHolder(compId: string, st: CoachState, _eclipse: EclipsePlan, slots: SlotMap | null | undefined, pending?: Record<string, string[]> | null): string | null {
    function holdsComp(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    }
    const keepParked = (st.comps[compId] || 0) <= 0;
    function open(uid: string): boolean {
      return (!(st.stars[uid] > 0))
        ? false
        : (!set19IonicStrategy.onSuggestedBoard(st, uid))
        ? false
        : (holdsTg(st, uid))
        ? false
        : (holdsComp(uid))
        ? false
        : (set19IonicStrategy.placeClash(st, uid, compId, pending))
        ? false
        : (slots)
        ? (slots[uid] || 0) > 0
        : freeSlots(st, uid) > 0;
    }
    const matches: RankMatch[] = [];
    set19IonicStrategy
      .ITEM_PRIO
      .forEach((uid) => {
      const ranked = UNIT[uid].ranked;
      for (let j = 0; j < ranked.length; j++) {
        const it = ITEM[ranked[j]];
        if (!it || it.emblem)
          continue;

        if (it.a !== compId && it.b !== compId)
          continue;

        const _cb41 = worn(st, uid).some((e) => e.kind === "item" && e.id === it.id);
        if (_cb41)
          continue;

        matches.push({ uid: uid, owned: (st.stars[uid] || 0) > 0, rank: j });
        break;
      }
    });
    matches.sort((a, b) => a.rank - b.rank);

    if (keepParked) {
      const parked = matches.filter((m) => m.owned && holdsComp(m.uid) && set19IonicStrategy.onSuggestedBoard(st, m.uid) && !holdsTg(st, m.uid))[0];
      if (parked)
        return parked.uid;
    }

    if (!matches.length) {
      const carryish: Record<string, number> = { sword: 1, bow: 1, rod: 1, gloves: 1, tear: 1 };
      const prefer = carryish[compId]
        ? (st
          .stars
          .jinx > 0
          ? set19IonicStrategy.CARRY_IDS
          : set19IonicStrategy
            .CARRY_IDS
            .concat(set19IonicStrategy.EARLY_CARRY))
        : set19IonicStrategy.TANK_IDS;
      return prefer.filter((id) => open(id))[0] || set19IonicStrategy.ITEM_PRIO.filter(open)[0] || null;
    }

    const ownedOpen = matches.filter((m) => m.owned && open(m.uid))[0];
    if (ownedOpen)
      return ownedOpen.uid;

    const anyOpen = matches.filter((m) => open(m.uid))[0];
    return (anyOpen)
      ? anyOpen.uid
      : set19IonicStrategy.ITEM_PRIO.filter(open)[0] || null;
  }

  decide(st: CoachState): DecideResult {
    const level = Math.min(10, Math.max(3, num(st.level, 3)));
    const gold = Math.max(0, num(st.gold, 0));
    const hp = Math.max(0, Math.min(HP_FULL, num(st.hp, HP_FULL)));
    const stage = STAGES.indexOf(st.stage) >= 0
      ? st.stage
      : "2-1";
    const players = Math.min(8, Math.max(2, num(st.players || "8", 8)));
    const allIn = players <= 3;
    const late = players === 4;
    const owned = ownedIds(st.stars);
    const ecl = set19IonicStrategy.eclipsePlanState(st);
    const traits = set19IonicStrategy.traitCounts(owned);
    const hpCut = allIn
      ? HP_ALLIN_CUT
      : late
        ? HP_LATE_CUT
        : HP_CRITICAL;
    const bleed = hp < hpCut;
    const noInterest = !!st.interestDisabled;
    const lobby = allIn
      ? `${players} players left. Spend all gold`
      : null;
    function hpPressure(): string | null {
      return (!bleed)
        ? null
        : (hp < HP_CRITICAL)
        ? `Under ${hp} HP — spend everything to stabilize`
        : `Under ${hp} HP — spend to stabilize`;
    }
    function interestSave(amount: number): string | null {
      return (noInterest)
        ? null
        : set19IonicStrategy.saveLine(amount, nextInterest(amount) || GOLD_INTEREST);
    }
    // Structured STRATEGY-panel entries: the GUIDANCE finalizer turns them into the PLAY / Unlock bullets.
    const play: PlayEntry[] = [];
    const unlocks: UnlockHint[] = [];
    function pack(action: string, list: Array<string | null | undefined>): DecideResult {
      let body = (list || []).filter(Boolean);
      if (lobby)
        body = body.filter((line) => String(line).indexOf("SAVE ") !== 0);

      const hpLine = hpPressure();
      if (hpLine && body.indexOf(hpLine) < 0)
        body = [hpLine].concat(body);

      const tip = set19IonicStrategy.pivotReason(st, ecl);

      if (tip) {
        if (body.length)
          body.splice(1, 0, tip);
        else
          body.push(tip);
      }

      const r = lobby
        ? [lobby].concat(body)
        : body;
      const out: DecideResult = {
        action: action,
        reasons: r.slice(0, lobby || hpLine
          ? 5
          : 4),
        eclipse: ecl,
        traits: traits
      };

      if (play.length)
        out.play = play.slice();

      if (unlocks.length)
        out.unlocks = unlocks.slice();

      return out;
    }
    const reasons: Array<string | null> = [];

    if (ecl === false) {
      reasons.push("STRATEGY: Ionic Spark opener is dead — switch to Hyperpop if you hold Ziggs 2 / Kobuko, or Classical Jhin if Classical / AD is open");

      if (level < 7) {
        reasons.unshift(set19IonicStrategy.buyXpLine(st, Math.min(7, level + 1), { spendAll: allIn || bleed }) || "BUY XP");
        return pack("LEVEL", reasons);
      }

      return pack("PIVOT", reasons);
    }

    unlocks.push({ unit: "tibbers", how: "with a 2★ Annie holding 1 item" });
    reasons.push("STRATEGY: Slam three tank items on Shyvana (or Ionic/Hitmaker) for the Jinx quest");

    if (stageGe(stage, "3-2")) {
      reasons.push("STRATEGY: Augment — prefer Light up the Sky; named conditions include Ionic Spark Emblem / Rolling For Days / Slice of Life / Epic Rolldown / Knowledge Download II");
      reasons.push("STRATEGY: If Jazz pieces are open and 7 Ionic is far, prefer Jazz Jinx splash over forcing a weak vertical 7");
    }

    // Level 4 at 2-1

    if (level < 4) {

      if (stageGe(stage, "2-1") || allIn || bleed) {
        const cost4 = goldToBuyXp(xpToReach(level, st.xp, 4, !!st.cheapLevels));

        if (gold >= cost4 || bleed || allIn) {
          reasons.unshift(set19IonicStrategy.buyXpLine(st, 4, { spendAll: allIn || bleed }) || "BUY XP to level 4");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19IonicStrategy.buyXpLine(st, 4) || "BUY XP to level 4");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 5 at 2-5

    if (level < 5) {

      if (stageGe(stage, "2-5") || allIn || bleed) {
        const cost5 = goldToBuyXp(xpToReach(level, st.xp, 5, !!st.cheapLevels));

        if (gold >= cost5 || bleed || allIn) {
          reasons.unshift(set19IonicStrategy.buyXpLine(st, 5, { spendAll: allIn || bleed }) || "BUY XP to level 5");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19IonicStrategy.buyXpLine(st, 5) || "BUY XP to level 5");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 6 at 3-2

    if (level < 6) {

      if (stageGe(stage, "3-2") || allIn || bleed) {
        const cost6 = goldToBuyXp(xpToReach(level, st.xp, 6, !!st.cheapLevels));

        if (gold >= cost6 || bleed || allIn) {
          reasons.unshift(set19IonicStrategy.buyXpLine(st, 6, { spendAll: allIn || bleed }) || "BUY XP to level 6");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19IonicStrategy.buyXpLine(st, 6) || "BUY XP to level 6");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 7 at 3-6

    if (level < 7) {

      if (stageGe(stage, "3-6") || allIn || bleed) {
        const cost7 = goldToBuyXp(xpToReach(level, st.xp, 7, !!st.cheapLevels));

        if (gold >= cost7 || bleed || allIn) {
          reasons.unshift(set19IonicStrategy.buyXpLine(st, 7, { spendAll: allIn || bleed }) || "BUY XP to level 7");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19IonicStrategy.buyXpLine(st, 7) || "BUY XP to level 7");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    if (level >= 7) {
      const tankN = set19IonicStrategy.tankItemsOnIonicOrHitmaker(st);
      const shyItems = worn(st, "shyvana")
        .filter((e) => e.kind === "item")
        .length;

      if (tankN >= 3 || shyItems >= 3) {
        unlocks.push({ unit: "jinx", how: "ready: at level 7 with 3 items on an Ionic Spark or Hitmaker champion" });
      } else {
        unlocks.push({ unit: "jinx", how: "at level 7 with 3 items on an Ionic Spark or Hitmaker champion" });
      }

      // PROVISIONAL: Gwen unlocks after fans cheer 250 times while Ionic stays active
      unlocks.push({ unit: "gwen", how: "after fans cheer while Ionic Spark stays active (in-game text wins)" });
    }

    // Level 8 at 4-2

    if (level < 8) {

      if (stageGe(stage, "4-2") || allIn || bleed) {
        const cost8 = goldToBuyXp(xpToReach(level, st.xp, 8, !!st.cheapLevels));

        if (gold >= cost8 || bleed || allIn) {
          reasons.unshift(set19IonicStrategy.buyXpLine(st, 8, { spendAll: allIn || bleed }) || "BUY XP to level 8");
          return pack("LEVEL", reasons);
        }

        reasons.unshift(set19IonicStrategy.buyXpLine(st, 8) || "BUY XP to level 8");
        return pack(noInterest
          ? "LEVEL"
          : "HOLD", reasons);
      }

      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    // Level 8: stabilize / roll to ~10g if weak, else BUY XP to 9

    if (level === 8) {
      const has2Tank = set19IonicStrategy
        .TANK_IDS
        .some((id) => (st.stars[id] || 0) >= 2);
      const has2Carry = set19IonicStrategy
        .CARRY_IDS
        .some((id) => (st.stars[id] || 0) >= 2);
      const unstable = !has2Tank || !has2Carry;
      const cost9 = goldToBuyXp(xpToReach(level, st.xp, 9, !!st.cheapLevels));

      if (unstable || bleed) {
        const floor = allIn || noInterest
          ? 0
          : 10;

        if (gold > floor || bleed || allIn) {
          reasons.unshift(set19IonicStrategy.rollUntilLine("upgrades", floor, gold));
          return pack("ROLL", reasons);
        }

      }

      if (gold >= cost9 || allIn || bleed) {
        reasons.unshift(set19IonicStrategy.buyXpLine(st, 9, { spendAll: allIn || bleed }) || "BUY XP to level 9");
        return pack("LEVEL", reasons);
      }

      reasons.unshift(set19IonicStrategy.buyXpLine(st, 9) || "BUY XP to level 9");
      return pack(noInterest
        ? "LEVEL"
        : "HOLD", reasons);
    }

    // Level 9+
    play.push({ unit: "missfortune", reason: "level 9 board" });
    play.push({ unit: "leona19", reason: "level 9 board" });

    if (allIn && gold > 0) {
      reasons.unshift("ROLL. Spend all gold");
      return pack("ROLL", reasons);
    }

    reasons.unshift("Play the board");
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
    const prio = set19IonicStrategy.ITEM_PRIO;
    let slots: SlotMap = {};
    activeUnits().forEach((u) => { slots[u.id] = freeSlots(st, u.id); });
    const builds: BuildRow[] = [];
    function already(uid: string, iid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
    }
    function looseCount(compId: string): number {
      let wornN = 0;
      activeUnits().forEach((u) => { wornN += wornPool[u.id][compId] || 0; });
      return (pool[compId] || 0) - wornN;
    }
    function takeOne(compId: string, prefer: string | null, benchOnly?: boolean): string | null | false {
      const preferHasComp = !!(prefer && wornPool[prefer] && (wornPool[prefer][compId] || 0) > 0);

      if (!benchOnly && preferHasComp) {
        wornPool[prefer][compId] -= 1; pool[compId] -= 1; return prefer;
      }

      if (!benchOnly) {
        const roster = activeUnits();
        for (let i = 0; i < roster.length; i++) {
          const id = roster[i].id;

          if ((wornPool[id][compId] || 0) > 0) {
            wornPool[id][compId] -= 1; pool[compId] -= 1; return id;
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
    function give(uid: string, item: ItemDef, note: string, force?: boolean): boolean {
      if (!item || !UNIT[uid])
        return false;

      if (!(st.stars[uid] > 0) && !force)
        return false;

      if (!set19IonicStrategy.onSuggestedBoard(st, uid) && (st.stars[uid] || 0) > 0)
        return false;

      if (already(uid, item.id))
        return false;

      if (!item.a || !item.b)
        return false;

      if (item.emblem)
        return false;

      if (item.role === "CARRY" && set19IonicStrategy
        .TANK_IDS
        .indexOf(uid) >= 0)
        return false;

      if (item.role === "TANK" && set19IonicStrategy
        .CARRY_IDS
        .indexOf(uid) >= 0)
        return false;

      if (!canMake(pool, item.a, item.b))
        return false;

      if (item.id === "tg") {
        if ((slots[uid] || 0) < 3)
          return false;
      }
      else if (holdsTg(st, uid))
        return false;

      const snapPool = Object.assign({}, pool);
      const snapWorn: Record<string, CompBag> = {};
      activeUnits().forEach((u) => { snapWorn[u.id] = Object.assign({}, wornPool[u.id]); });
      const snapSlots = Object.assign({}, slots);
      const srcA = takeOne(item.a, uid);
      const srcB = takeOne(item.b, uid);

      if (srcA === false || srcB === false) {
        pool = snapPool; wornPool = snapWorn; slots = snapSlots; return false;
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
        offId = set19IonicStrategy.upgradeOff(st, uid, item.id);

        if (!offId) { pool = snapPool; wornPool = snapWorn; slots = snapSlots; return false; }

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
    function holdsOpen(id: string): boolean {
      return (st.stars[id] || 0) > 0 && set19IonicStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0 && !holdsTg(st, id);
    }
    function tactHolder(): string | null {
      return prio.find((id) => (st.stars[id] || 0) > 0 && set19IonicStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0) || null;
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
    prio.forEach((uid) => {
      const top = UNIT[uid].ranked[0];
      if (top && ITEM[top] && !ITEM[top].emblem)
        give(uid, ITEM[top], `${UNIT[uid].name} #1`);
    });
    prio.forEach((uid) => {
      UNIT[uid]
        .ranked
        .forEach((iid) => {
        if (!ITEM[iid] || ITEM[iid].emblem)
          return;

        give(uid, ITEM[iid], `${UNIT[uid].name} #${UNIT[uid]
          .ranked
          .indexOf(iid) + 1}`);
      });
    });
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (let i = 0; i < prio.length; i++) {
        const uid = prio[i];
        if (!(st.stars[uid] > 0) || (slots[uid] || 0) <= 0)
          continue;

        for (let j = 0; j < UNIT[uid]
          .ranked
          .length; j++) {
          const rid = UNIT[uid].ranked[j];
          if (!ITEM[rid] || ITEM[rid].emblem)
            continue;

          if (give(uid, ITEM[rid], `Leftover for ${UNIT[uid].name}`)) { progressed = true; break; }

        }
        if (progressed)
          break;
      }
      if (progressed)
        continue;

      const preferTank = prio.find((id) => holdsOpen(id) && set19IonicStrategy
        .TANK_IDS
        .indexOf(id) >= 0);
      const preferCarry = prio.find((id) => holdsOpen(id) && (set19IonicStrategy
        .CARRY_IDS
        .indexOf(id) >= 0 || set19IonicStrategy
        .EARLY_CARRY
        .indexOf(id) >= 0));
      const order = ITEMS.filter((it) => !it.emblem && it.role !== "SPECIAL");
      for (let k = 0; k < order.length; k++) {
        const dest2 = order[k].role === "TANK"
          ? preferTank || preferCarry
          : preferCarry || preferTank;

        if (dest2 && give(dest2, order[k], `Pair leftover components — ${order[k].short} on ${UNIT[dest2].name}`, true)) {
          progressed = true; break;
        }

      }
    }
    const places: PlaceRow[] = [];
    const pendingComps: Record<string, string[]> = {};
    function addPlace(compId: string, unitId: string | null | undefined, why: string, lootIndex?: number): void {
      if (!compId || !unitId || !UNIT[unitId])
        return;

      if (!(st.stars[unitId] > 0) || !set19IonicStrategy.onSuggestedBoard(st, unitId))
        return;

      if ((slots[unitId] || 0) <= 0 || holdsTg(st, unitId))
        return;

      const _cb42 = worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId);
      if (_cb42)
        return;

      const _cb43 = places.some((p) => p.comp === compId);
      if (_cb43)
        return;

      // Never put a component beside a resident / same-pass one that would auto-combine into an unintended item.
      if (set19IonicStrategy.placeClash(st, unitId, compId, pendingComps))
        return;

      const row: PlaceRow = { comp: compId, unit: unitId, why: why || "" };
      if (lootIndex != null)
        row.loot = lootIndex;

      places.push(row);
      pendingComps[unitId] = (pendingComps[unitId] || []).concat([compId]);
      slots[unitId] = (slots[unitId] || 0) - 1;
    }
    COMP8
      .concat(["spatula", "pan"])
      .forEach((c) => {
      if (!(pool[c] > 0))
        return;

      addPlace(c, set19IonicStrategy.bestHolder(c, st, null, slots, pendingComps), "");
    });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "comp")
        return;

      addPlace(eq.id, set19IonicStrategy.bestHolder(eq.id, st, null, slots, pendingComps), "", i);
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

          const _cb44 = worn(st, uid).some((e) => e.kind === "item" && e.id === iid);
          if (_cb44)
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

  rankedWhy(uid: string, iid: string): string {
    const r = set19IonicStrategy.itemRank(uid, iid);
    return (r >= ITEM_RANK_NONE || !UNIT[uid])
      ? ""
      : (r === 0)
      ? `BiS for ${UNIT[uid].name}`
      : `${UNIT[uid].name} #${r + 1}`;
  }
  placeCompWhy(compId: string, unitId: string, hint: string, st: CoachState): string {
    const h = String(hint || "").trim();
    if (h)
      return h;

    if (!unitId || !UNIT[unitId])
      return "park until pair";

    const ranked = UNIT[unitId].ranked || [];
    for (let i = 0; i < ranked.length; i++) {
      const it = ITEM[ranked[i]];
      if (!it || it.emblem)
        continue;

      if (it.a !== compId && it.b !== compId)
        continue;

      const _cb45 = worn(st, unitId).some((e) => e.kind === "item" && e.id === it.id);
      if (_cb45)
        continue;

      const label = it.short || it.name;
      return (i === 0)
        ? `for BiS ${label}`
        : `for ${label}`;
    }
    return "park until pair";
  }
  combineWhy(note: string | null | undefined, item: ItemDef | null | undefined, unitId: string | null | undefined): string {
    const n = String(note || "").trim();

    if (n) {
      const m = /^(.+) #(\d+)$/.exec(n);
      if (m)
        return m[2] === "1"
          ? `BiS for ${m[1]}`
          : `${m[1]} #${m[2]}`;

      if (n.indexOf("Leftover for ") === 0)
        return `leftover for ${n.slice("Leftover for ".length)}`;

      if (n.indexOf("Pair leftover") === 0)
        return "craft ready";

      if (n.length <= GOLD_ROLL_FLOOR)
        return n;
    }

    if (item && unitId) {
      const r = set19IonicStrategy.rankedWhy(unitId, item.id);
      if (r)
        return r;
    }

    return "";
  }
  placeItemWhy(it: ItemDef, dest: string | null, _st: CoachState): string {
    if (!it || !dest || !UNIT[dest])
      return "";

    const ranked = set19IonicStrategy.rankedWhy(dest, it.id);
    return (ranked)
      ? ranked
      : (it.id === "tg")
      ? "empty carry for TG"
      : (it.role === "SPECIAL")
      ? "+1 board slot"
      : (it.role === "TANK" && set19IonicStrategy
      .TANK_IDS
      .indexOf(dest) >= 0)
      ? "primary tank"
      : (it.role === "CARRY" && set19IonicStrategy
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

    const ranked = set19IonicStrategy.rankedWhy(destId, it.id);
    return (ranked)
      ? ranked
      : (it.role === "TANK" && set19IonicStrategy
      .CARRY_IDS
      .indexOf(fromId) >= 0)
      ? "tank item off carry"
      : (it.role === "CARRY" && set19IonicStrategy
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
    const dest = set19IonicStrategy.relocateDest(st, it, uid, eclipse, {});
    return (dest)
      ? `SWAP ${name} off ${UNIT[uid].name} onto ${UNIT[dest].name}`
      : `SWAP ${name} off ${UNIT[uid].name} to the bench`;
  }

  itemNotes(st: CoachState): CoachNote[] {
    const notes: CoachNote[] = [];
    const eclipse = eclOf(st);
    const claimed: ClaimMap = {};
    function claim(id: string | null | undefined): void {
      if (id)
        claimed[id] = true;
    }
    activeUnits().forEach((u) => {
      if (!(st.stars[u.id] > 0))
        return;

      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id])
          return;

        const it = ITEM[e.id];
        if (it.emblem || it.role === "SPECIAL")
          return;

        const dest = set19IonicStrategy.itemDest(it, u.id, st, eclipse, claimed);
        if (!dest || dest === u.id)
          return;

        const destWrongRole = (it.role === "CARRY" && set19IonicStrategy
          .TANK_IDS
          .indexOf(dest) >= 0)
          || (it.role === "TANK" && set19IonicStrategy
            .CARRY_IDS
            .indexOf(dest) >= 0);
        if (destWrongRole)
          return;

        const destRank = set19IonicStrategy.itemRank(dest, it.id);
        const curRank = set19IonicStrategy.itemRank(u.id, it.id);
        const betterRank = destRank < curRank;
        const wrongRole = (it.role === "CARRY" && set19IonicStrategy
          .TANK_IDS
          .indexOf(u.id) >= 0)
          || (it.role === "TANK" && set19IonicStrategy
            .CARRY_IDS
            .indexOf(u.id) >= 0);
        const prioOrder = set19IonicStrategy.ITEM_PRIO;
        const betterPrio = destRank === curRank && prioOrder.indexOf(dest) >= 0
          && (prioOrder.indexOf(u.id) < 0 || prioOrder.indexOf(dest) < prioOrder.indexOf(u.id));
        if (!betterRank && !wrongRole && !betterPrio)
          return;

        const why = set19IonicStrategy.moveItemWhy(it, u.id, dest);
        const off = set19IonicStrategy.upgradeOff(st, dest, it.id);

        if (freeSlots(st, dest) <= 0 || holdsTg(st, dest)) {
          if (!off)
            return;

          notes.push({
            text: `${set19IonicStrategy.swapOffClause(st, dest, off, eclipse)}. MOVE ${it.name} off ${u.name} onto ${UNIT[dest].name}`,
            why: why,
            move: { kind: "steps", steps: [
              { kind: "item", from: dest, to: set19IonicStrategy.relocateDest(st, ITEM[off], dest, eclipse, claimed), item: off },
              { kind: "item", from: u.id, to: dest, item: it.id }
            ] }
          });
        } else {
          notes.push({
            text: `MOVE ${it.name} off ${u.name} onto ${UNIT[dest].name}`,
            why: why,
            move: { kind: "item", from: u.id, to: dest, item: it.id }
          });
        }

        claim(dest);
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
      return (raw && typeof raw === "object")
        ? String(raw.text || "")
        : String(raw || "");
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
      return (/Under \d+ HP|spend everything|spend to stabilize/i.test(t))
        ? "hp"
        : (/^BENCH\b/.test(t) || /^MOVE .+ to (the )?(front|back) row/.test(t)
        || /^MOVE .+ to row \d/.test(t) || /^MOVE Annie/i.test(t))
        ? "board"
        : (/^MOVE .+ off .+ onto /.test(t) || /^MOVE .+ off .+ to the bench/.test(t)
        || /^SWAP .+ off /.test(t) || /^REMOVE /.test(t))
        ? "items"
        : (craft != null || place || /^COMBINE\b/.test(t) || /^PLACE\b/.test(t))
        ? "craft"
        : (/^BUILD\b/.test(t) || /^STRATEGY:/i.test(t) || /^PIVOT to /i.test(t))
        ? "later"
        : (/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/.test(t) || /^Play the board/i.test(t))
        ? "econ"
        : "later";
    }
    function add(text: string | null | undefined, craft?: number | null, place?: PlaceAction | null, move?: MoveAction | null, why?: string | null): void {
      const k = String(text || "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();
      if (!k || seen[k])
        return;

      seen[k] = true;
      const whyText = why
        ? String(why).trim()
        : "";
      buckets[classify(text, craft, place)].push({
        text: text, craft: craft == null
          ? null
          : craft, place: place || null, move: move || null, why: whyText || null
      });
    }
    function craftText(b: BuildRow): string {
      const swap = b.off
        ? set19IonicStrategy.swapOffClause(st, b.unit, b.off, focus.eclipse)
        : null;
      return craftLine(b.item, b.unitName, swap);
    }
    const reservedGear = sanitizeGear(st.gear);
    function reserveSlot(unitId: string, eq: Equip | null | undefined): void {
      const row = reservedGear[unitId];
      if (!row || !eq)
        return;

      if (eq.id === "tg") { reservedGear[unitId] = [{ kind: "item", id: "tg" }, null, null]; return; }

      const empty = row.indexOf(null);
      if (empty >= 0)
        row[empty] = eq;
    }
    (built.builds || []).forEach((b, i) => {
      if (!b.have || !set19IonicStrategy.onSuggestedBoard(st, b.unit))
        return;

      add(craftText(b), i, null, null, set19IonicStrategy.combineWhy(b.note, b.item, b.unit));
      if (!b.off && b.item)
        reserveSlot(b.unit, { kind: "item", id: b
          .item
          .id });
    });
    (built.places || []).forEach((p) => {
      if (!p.unit)
        return;

      if (!(st.stars[p.unit] > 0))
        return;

      if (!set19IonicStrategy.onSuggestedBoard(st, p.unit))
        return;

      if (holdsTg(st, p.unit))
        return;

      if (freeSlots(st, p.unit) <= 0)
        return;

      const full = compFull(p.comp);
      const fromBench = (st.comps[p.comp] || 0) > 0;
      const fromLoot = p.loot != null;
      const canClick = (fromBench || fromLoot) && freeSlots(st, p.unit) > 0;
      const place = !canClick
        ? null
        : fromLoot
          ? { loot: p.loot, unit: p.unit }
          : { comp: p.comp, unit: p.unit };
      const _cb46 = worn(st, p.unit).some((e) => e.kind === "comp" && e.id === p.comp);
      if (_cb46)
        return;

      // Defensive: reservedGear holds worn comps plus comps already advised in this pass; never pair two that auto-combine.
      const resident = (reservedGear[p.unit] || [])
        .filter((e): e is Equip => !!e && e.kind === "comp")
        .map((e) => e.id);
      const clash = set19AutoCombine.clash(p.comp, resident, (iid) => set19IonicStrategy.intendedResult(st, p.unit, iid));
      if (clash)
        return;

      add(`PLACE ${full} on ${UNIT[p.unit].name}`, null, place, null, set19IonicStrategy.placeCompWhy(p.comp, p.unit, p.why, st));
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "item")
        return;

      const it = ITEM[eq.id];
      if (!it)
        return;

      const dest = set19IonicStrategy.itemDest(it, null, virt, focus.eclipse, {});
      if (!dest || !(st.stars[dest] > 0) || !set19IonicStrategy.onSuggestedBoard(st, dest))
        return;

      if (holdsTg(virt, dest))
        return;

      if (it.id === "tg"
        ? freeSlots(virt, dest) < 3
        : freeSlots(virt, dest) <= 0)
        return;

      add(`PLACE ${it.name} on ${UNIT[dest].name}`, null, { loot: i, unit: dest }, null, set19IonicStrategy.placeItemWhy(it, dest, st));
      reserveSlot(dest, { kind: "item", id: it.id });
    });
    (mistakes || []).forEach((raw) => { add(noteText(raw), null, null, noteMove(raw), noteWhy(raw)); });
    ((spots && spots.notes) || []).forEach((line) => { add(line, null); });
    (focus.reasons || []).forEach((line) => { add(line, null); });
    return buckets
      .hp
      .concat(buckets.board, buckets.items, buckets.craft, buckets.econ, buckets.later);
  }
}
const set19IonicStrategy = new Set19IonicStrategy();

registerStrategy("set19", {
  id: "ionic",
  name: "Ionic Spark",
  rankOrder: set19IonicStrategy.BOARD_PRIO,
  itemPrio: set19IonicStrategy.ITEM_PRIO,
  star3: set19IonicStrategy.STAR3,
  front: set19IonicStrategy.FRONT,
  tankIds: set19IonicStrategy.TANK_IDS,
  carryIds: set19IonicStrategy.CARRY_IDS,
  posFront: set19IonicStrategy.POS_FRONT,
  posStd: set19IonicStrategy.POS_STD,
  targetTraits: set19IonicStrategy.TARGET_TRAITS,
  decide: set19IonicStrategy.decide,
  suggestBuilds: set19IonicStrategy.suggestBuilds,
  placementNotes: set19IonicStrategy.placementNotes,
  itemNotes: set19IonicStrategy.itemNotes,
  suggestedActions: set19IonicStrategy.suggestedActions,
  suggestPositions: set19IonicStrategy.suggestPositions,
  eclipsePlan: set19IonicStrategy.eclipsePlan,
  hasLunarEmblem: set19IonicStrategy.hasLunarEmblem,
  relocateDest: set19IonicStrategy.relocateDest,
  itemDest: set19IonicStrategy.itemDest,
  saveLine: set19IonicStrategy.saveLine,
  buyXpLine: set19IonicStrategy.buyXpLine
});
