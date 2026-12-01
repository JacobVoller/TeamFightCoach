/* Set 19 — Hyperpop Reroll strategy (Comp A).
   Comp A from req/set19-strategy.md. Pivot tips are STRATEGY-only (never auto-switch).
   Contested checkbox is intentionally omitted — pivots use dead-opener / item signals. */
class Set19HyperpopRerollStrategy extends StrategyBase implements Strategy {
  id = "hyperpop-reroll";
  name = "Hyperpop Reroll";

  STAR3: string[] = ["ziggs", "kobuko", "lulu", "tristana"];
  BOARD_PRIO: string[] = ["ziggs", "kobuko", "tristana", "lulu", "teemo", "swain", "garen"];
  ITEM_PRIO: string[] = ["tristana", "kobuko", "teemo", "ziggs", "lulu", "swain", "garen"];
  FRONT: string[] = ["kobuko", "swain", "garen"];
  TANK_IDS: string[] = ["kobuko", "swain", "garen"];
  CARRY_IDS: string[] = ["tristana", "teemo"];
  EARLY_CARRY: string[] = ["ziggs"]; // tempo holder until Tristana / Teemo
  traitIds(name: string): string[] {
    const setDef = findSet("set19");
    const row = setDef && (setDef.traits || []).filter((t) => t.name === name)[0];
    return row ? row.ids.slice() : [];
  }
  HYPERPOP: string[] = this.traitIds("Hyperpop");
  FRONTMAN: string[] = this.traitIds("Frontman");

  POS_FRONT: PosMap = { kobuko: [0, 3], swain: [0, 2], garen: [0, 4] };
  POS_STD: PosMap = Object.assign({
    tristana: [3, 6],
    teemo: [3, 5],
    ziggs: [3, 4],
    lulu: [3, 3]
  }, this.POS_FRONT);

  TARGET_TRAITS: TargetTrait[] = [
    { name: "Hyperpop", ids: this.HYPERPOP, need: 5 },
    { name: "Frontman", ids: this.FRONTMAN, need: 2 }
  ];

  saveLine(gold: number, floor: number): string | null {
    const target = Math.min(50, Math.max(0, num(floor, 0)));
    if (!(target > 0) || gold >= target) return null;
    return `SAVE to ${  target  } gold.`;
  }
  buyXpLine(st: CoachState, target: number, opts?: BuyXpOpts): string | null {
    opts = opts || {};
    const level = Math.min(10, Math.max(3, num(st.level, 3)));
    const gold = Math.max(0, num(st.gold, 0));
    const goal = Math.min(10, Math.max(level, num(target, level + 1)));
    if (level >= goal) return null;
    const rem = xpToReach(level, st.xp, goal, !!st.cheapLevels);
    const cost = goldToBuyXp(rem);
    const noRoll = opts.noRoll !== false;
    if (rem <= 0) return `LEVEL up to ${  goal  }${noRoll ? ". Do not roll" : ""}`;
    if (gold >= cost || opts.spendAll) return `BUY XP to level ${  goal  } (${  cost  } gold)${  noRoll ? ". Do not roll" : ""}`;
    if (st.interestDisabled) return `BUY XP to level ${  goal  } (${  cost  } gold)${  noRoll ? ". Do not roll" : ""}`;
    return set19HyperpopRerollStrategy.saveLine(gold, cost);
  }
  rollUntilLine(unitName: string, floor: number, gold: number): string | null {
    if (gold > floor) {
      if (!(floor > 0)) return `ROLL for ${  unitName  }. Spend all gold`;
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

  /** Tank-item slam path toward Ionic Spark (vest/cloak/belt crafts or Annie 2★ / Shyvana). */
  ionicOpenerReady(st: CoachState): boolean {
    if ((st.stars.annie || 0) >= 2 || (st.stars.shyvana || 0) > 0) return true;
    const tankIds = ["gargoyle", "warmog", "visage", "crown", "bramble", "claw", "sunfire", "steadfast", "vow"];
    const holders = ["elise", "annie", "shyvana", "tibbers", "kobuko", "swain", "garen"];
    for (let i = 0; i < holders.length; i++) {
      const id = holders[i];
      if (!(st.stars[id] > 0)) continue;
      if (worn(st, id).some((e) => e.kind === "item" && tankIds.indexOf(e.id) >= 0)) return true;
    }
    const comps = st.comps || {};
    // Completed tank crafts already slam from vest/cloak/belt — also count owned pairs as slam signal
    if ((comps.vest || 0) + (comps.cloak || 0) + (comps.belt || 0) >= 2) return true;
    return false;
  }

  /** AD / Classical path toward Classical Jhin. */
  jhinOpenerReady(st: CoachState): boolean {
    if ((st.stars.jhin || 0) > 0 || (st.stars.thresh || 0) > 0) return true;
    const classical = set19HyperpopRerollStrategy.traitIds("Classical");
    const nClassical = classical.filter((id) => (st.stars[id] || 0) > 0).length;
    if (nClassical >= 2) return true;
    const adDone = ["lw", "ie", "db"];
    const holders = ownedIds(st.stars);
    for (let i = 0; i < holders.length; i++) {
      if (worn(st, holders[i]).some((e) => e.kind === "item" && adDone.indexOf(e.id) >= 0)) return true;
    }
    const comps = st.comps || {};
    if ((comps.sword || 0) + (comps.bow || 0) + (comps.gloves || 0) >= 2) return true;
    return false;
  }

  /**
   * STRATEGY-only pivot tip when Hyperpop opener is dead (ecl === false).
   * Contested input is intentionally ignored — use item / opener signals only.
   */
  pivotReason(st: CoachState, ecl: EclipsePlan): string | null {
    if (ecl !== false) return null;
    const stage = STAGES.indexOf(st.stage) >= 0 ? st.stage : "2-1";
    if (!stageGe(stage, "3-2")) return null;
    const ionic = set19HyperpopRerollStrategy.ionicOpenerReady(st);
    const jhin = set19HyperpopRerollStrategy.jhinOpenerReady(st);
    if (ionic && jhin) {
      // Prefer the line whose items were already slammed
      const tankLead = set19HyperpopRerollStrategy.ionicOpenerReady(st);
      if (tankLead && ((st.stars.annie || 0) >= 2 || (st.stars.shyvana || 0) > 0
        || worn(st, "shyvana").some((e) => e.kind === "item")
        || worn(st, "annie").some((e) => e.kind === "item"))) {
        return "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";
      }
      if ((st.stars.jhin || 0) > 0 || (st.stars.thresh || 0) > 0
        || worn(st, "jhin").some((e) => e.kind === "item")) {
        return "PIVOT to Classical Jhin: Hyperpop opener is dead (switch STRATEGY to Classical Jhin)";
      }
      return "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";
    }
    if (ionic) return "PIVOT to Ionic Spark: Hyperpop opener is dead (switch STRATEGY to Ionic Spark)";
    if (jhin) return "PIVOT to Classical Jhin: Hyperpop opener is dead (switch STRATEGY to Classical Jhin)";
    return null;
  }

  /** Commit flag: null = unlock clock, true = Hyperpop line, false = pivot notes only. */
  eclipsePlan(owned: string[], _spat: number, _tear: number, stage: string, _emblemWorn: boolean): EclipsePlan {
    const hasKobuko = owned.indexOf("kobuko") >= 0;
    const hasZiggs = owned.indexOf("ziggs") >= 0;
    if (hasKobuko) return true;
    if (stageGe(stage, "3-2") && hasZiggs) return true;
    if (!stageGe(stage, "4-1")) return null;
    if (hasZiggs) return true;
    return false;
  }

  traitCounts(owned: string[]): TraitCountRow[] {
    return set19HyperpopRerollStrategy.TARGET_TRAITS.map((r) => {
      const n = r.ids.filter((id) => owned.indexOf(id) >= 0).length;
      return { name: r.name, n: n, need: r.need, on: n >= r.need };
    });
  }

  selectForBoard(pool: PlacedUnit[], cap: number, prefer: string[]): PlacedUnit[] {
    const byId: Record<string, PlacedUnit | undefined> = {};
    pool.forEach((p) => { byId[p.id] = p; });
    const ids = sortByStars(pool.map((p) => p.id), byId, prefer || set19HyperpopRerollStrategy.BOARD_PRIO);
    return ids.slice(0, Math.max(0, cap)).map((id) => byId[id]);
  }
  suggestedBoardIds(st: CoachState | null | undefined): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    if (!st) return out;
    const pool = ownedPlacedPool(st, st.placed || []);
    set19HyperpopRerollStrategy.selectForBoard(pool, boardCap(st), set19HyperpopRerollStrategy.BOARD_PRIO).forEach((p) => { out[p.id] = true; });
    return out;
  }
  onSuggestedBoard(st: CoachState, id: string): boolean {
    const board = set19HyperpopRerollStrategy.suggestedBoardIds(st);
    if (!Object.keys(board).length) return (st.stars[id] || 0) > 0;
    return !!board[id];
  }

  suggestPositions(placed: PlacedUnit[], st: CoachState | null | undefined): PlacedUnit[] {
    const pool = st ? ownedPlacedPool(st, placed) : (placed || []).slice();
    const selected = st ? set19HyperpopRerollStrategy.selectForBoard(pool, boardCap(st), set19HyperpopRerollStrategy.BOARD_PRIO) : pool;
    const layout = set19HyperpopRerollStrategy.POS_STD;
    const out: PlacedUnit[] = [];
    const used: Record<string, boolean> = {};
    function placeAt(p: PlacedUnit, pos: PosCoord | null | undefined): boolean {
      if (!pos || used[`${pos[0]  },${  pos[1]}`]) return false;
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
      if (ca === undefined) ca = 3;
      if (cb === undefined) cb = 3;
      return cb - ca; // higher col first (back corner right)
    });
    const order = selected.slice().sort((a, b) => {
      let pa = set19HyperpopRerollStrategy.BOARD_PRIO.indexOf(a.id); if (pa < 0) pa = 99;
      let pb = set19HyperpopRerollStrategy.BOARD_PRIO.indexOf(b.id); if (pb < 0) pb = 99;
      return pa - pb;
    });
    order.forEach((p) => {
      const ideal = layout[p.id];
      if (set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0 && frontColById[p.id] !== undefined) {
        if (placeAt(p, [0, frontColById[p.id]])) return;
      }
      if (ideal && placeAt(p, ideal)) return;
      let row = set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0 ? 0 : 3;
      if (ideal) row = ideal[0];
      if (set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0) row = 0;
      if (set19HyperpopRerollStrategy.CARRY_IDS.indexOf(p.id) >= 0 || set19HyperpopRerollStrategy.EARLY_CARRY.indexOf(p.id) >= 0) {
        if (row === 0) row = 3;
      }
      let empty = firstEmpty(out, ideal || [row, 3]);
      if (empty) {
        if (set19HyperpopRerollStrategy.FRONT.indexOf(p.id) >= 0 && empty[0] !== 0) {
          empty = firstEmpty(out, [0, ideal ? ideal[1] : 3]) || empty;
        }
        if ((set19HyperpopRerollStrategy.CARRY_IDS.indexOf(p.id) >= 0 || set19HyperpopRerollStrategy.EARLY_CARRY.indexOf(p.id) >= 0) && empty[0] === 0) {
          empty = firstEmpty(out, [3, ideal ? ideal[1] : 3]) || empty;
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
    const cap = typeof st === "number" ? Math.max(3, num(st, 3)) : boardCap(st);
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
      notes.push(`BENCH ${  extra  }${extra === 1 ? " unit" : " units"  }. Board only has ${  cap  } slots`);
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
      if (!cur || !want || bad[id]) return;
      if (cur.pos[0] === want.pos[0] && cur.pos[1] === want.pos[1]) return;
      notes.push(`MOVE ${  UNIT[id].name  } to row ${  want.pos[0] + 1  }, column ${  want.pos[1] + 1}`);
      bad[id] = true;
    });
    return { notes: notes, bad: bad };
  }

  itemRank(uid: string, iid: string): number {
    return itemEquipRank(uid, iid);
  }
  upgradeOff(st: CoachState, uid: string, incomingId: string | null | undefined): string | null {
    if (!incomingId || !ITEM[incomingId] || incomingId === "tg" || holdsTg(st, uid)) return null;
    const held = worn(st, uid).filter((e) => e.kind === "item");
    if (held.length < 3) return null;
    const inRank = set19HyperpopRerollStrategy.itemRank(uid, incomingId);
    if (inRank >= 999) return null;
    let worst: string | null = null;
    let worstRank = -1;
    for (let i = 0; i < held.length; i++) {
      const iid = held[i].id;
      if (iid === incomingId) return null;
      const r = set19HyperpopRerollStrategy.itemRank(uid, iid);
      if (r > worstRank) {
        worstRank = r;
        worst = iid;
      }
    }
    if (!worst || inRank >= worstRank) return null;
    return worst;
  }
  itemDest(it: ItemDef | null | undefined, fromId: string | null, st: CoachState, _eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it) return null;
    const want = it.id === "tg" ? set19HyperpopRerollStrategy.CARRY_IDS
      : (it.role === "SPECIAL" ? set19HyperpopRerollStrategy.ITEM_PRIO
        : (it.role === "TANK" ? set19HyperpopRerollStrategy.TANK_IDS : set19HyperpopRerollStrategy.CARRY_IDS.concat(set19HyperpopRerollStrategy.EARLY_CARRY)));
    function ok(id: string): boolean {
      if (id === fromId || !(st.stars[id] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, id) || claimed[id]) return false;
      if (want.indexOf(id) < 0 && set19HyperpopRerollStrategy.ITEM_PRIO.indexOf(id) < 0) return false;
      if (holdsTg(st, id)) return false;
      if (it.id === "tg") return freeSlots(st, id) >= 3;
      if (worn(st, id).some((e) => e.kind === "item" && e.id === it.id)) return false;
      return freeSlots(st, id) > 0;
    }
    // Before Kobuko: craft first completed item onto 2★ Ziggs (unlock clock).
    if (!(st.stars.kobuko > 0) && (st.stars.ziggs || 0) >= 2 && ok("ziggs")) {
      if (it.role !== "SPECIAL" && it.id !== "tg") return "ziggs";
    }
    const ranked = set19HyperpopRerollStrategy.ITEM_PRIO.filter((id) => ok(id) && UNIT[id].ranked.indexOf(it.id) >= 0)[0];
    if (ranked) return ranked;
    const roleHit = want.filter(ok)[0];
    if (roleHit) return roleHit;
    return set19HyperpopRerollStrategy.ITEM_PRIO.filter(ok)[0] || null;
  }
  relocateDest(st: CoachState, it: ItemDef | null | undefined, fromId: string | null, eclipse: EclipsePlan, claimed: ClaimMap): string | null {
    claimed = claimed || {};
    if (!it) return null;
    const dest = set19HyperpopRerollStrategy.itemDest(it, fromId, st, eclipse, claimed);
    if (dest && dest !== fromId && freeSlots(st, dest) > 0 && !holdsTg(st, dest)) return dest;
    if (it.emblem) return null;
    for (let i = 0; i < set19HyperpopRerollStrategy.ITEM_PRIO.length; i++) {
      const id = set19HyperpopRerollStrategy.ITEM_PRIO[i];
      if (id === fromId || claimed[id] || !(st.stars[id] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, id) || holdsTg(st, id)) continue;
      if (it.id === "tg" ? freeSlots(st, id) >= 3 : freeSlots(st, id) > 0) return id;
    }
    return null;
  }
  bestHolder(compId: string, st: CoachState, _eclipse: EclipsePlan, slots: SlotMap | null | undefined): string | null {
    function holdsComp(uid: string): boolean {
      return worn(st, uid).some((e) => e.kind === "comp" && e.id === compId);
    }
    const keepParked = (st.comps[compId] || 0) <= 0;
    function open(uid: string): boolean {
      if (!(st.stars[uid] > 0)) return false;
      if (!set19HyperpopRerollStrategy.onSuggestedBoard(st, uid)) return false;
      if (holdsTg(st, uid)) return false;
      if (holdsComp(uid)) return false;
      if (slots) return (slots[uid] || 0) > 0;
      return freeSlots(st, uid) > 0;
    }
    const matches: RankMatch[] = [];
    set19HyperpopRerollStrategy.ITEM_PRIO.forEach((uid) => {
      const ranked = UNIT[uid].ranked;
      for (let j = 0; j < ranked.length; j++) {
        const it = ITEM[ranked[j]];
        if (!it || it.emblem) continue;
        if (it.a !== compId && it.b !== compId) continue;
        if (worn(st, uid).some((e) => e.kind === "item" && e.id === it.id)) continue;
        matches.push({ uid: uid, owned: (st.stars[uid] || 0) > 0, rank: j });
        break;
      }
    });
    matches.sort((a, b) => a.rank - b.rank);
    if (keepParked) {
      const parked = matches.filter((m) => m.owned && holdsComp(m.uid) && set19HyperpopRerollStrategy.onSuggestedBoard(st, m.uid) && !holdsTg(st, m.uid))[0];
      if (parked) return parked.uid;
    }
    // Unlock clock: park first component on 2★ Ziggs until Kobuko exists.
    if (!(st.stars.kobuko > 0) && (st.stars.ziggs || 0) >= 2 && open("ziggs")) return "ziggs";
    if (!matches.length) {
      const carryish: Record<string, number> = { sword: 1, bow: 1, rod: 1, gloves: 1, tear: 1 };
      const prefer = carryish[compId] ? set19HyperpopRerollStrategy.CARRY_IDS.concat(set19HyperpopRerollStrategy.EARLY_CARRY) : set19HyperpopRerollStrategy.TANK_IDS;
      return prefer.filter((id) => open(id))[0] || set19HyperpopRerollStrategy.ITEM_PRIO.filter(open)[0] || null;
    }
    const ownedOpen = matches.filter((m) => m.owned && open(m.uid))[0];
    if (ownedOpen) return ownedOpen.uid;
    const anyOpen = matches.filter((m) => open(m.uid))[0];
    if (anyOpen) return anyOpen.uid;
    return set19HyperpopRerollStrategy.ITEM_PRIO.filter(open)[0] || null;
  }

  decide(st: CoachState): DecideResult {
    const level = Math.min(10, Math.max(3, num(st.level, 3)));
    const gold = Math.max(0, num(st.gold, 0));
    const hp = Math.max(0, Math.min(100, num(st.hp, 100)));
    const stage = STAGES.indexOf(st.stage) >= 0 ? st.stage : "2-1";
    const players = Math.min(8, Math.max(2, num(st.players || "8", 8)));
    const allIn = players <= 3;
    const late = players === 4;
    const owned = ownedIds(st.stars);
    const ecl = set19HyperpopRerollStrategy.eclipsePlan(owned, st.comps.spatula, st.comps.tear, stage, false);
    const traits = set19HyperpopRerollStrategy.traitCounts(owned);
    const hpCut = allIn ? 101 : late ? 50 : 30;
    const bleed = hp < hpCut;
    const noInterest = !!st.interestDisabled;
    const lobby = allIn ? `${players  } players left. Spend all gold` : null;
    const ziggsStars = st.stars.ziggs || 0;
    const hasKobuko = (st.stars.kobuko || 0) > 0;
    const hyperN = traits.filter((t) => t.name === "Hyperpop")[0];
    function hpPressure(): string | null {
      if (!bleed) return null;
      if (hp < 30) return `Under ${  hp  } HP — spend everything to stabilize`;
      return `Under ${  hp  } HP — spend to stabilize`;
    }
    function interestSave(amount: number): string | null {
      if (noInterest) return null;
      return set19HyperpopRerollStrategy.saveLine(amount, nextInterest(amount) || 50);
    }
    function pack(action: string, list: Array<string | null | undefined>): DecideResult {
      let body = (list || []).filter(Boolean);
      if (lobby) body = body.filter((line) => String(line).indexOf("SAVE ") !== 0);
      const hpLine = hpPressure();
      if (hpLine && body.indexOf(hpLine) < 0) body = [hpLine].concat(body);
      const r = lobby ? [lobby].concat(body) : body;
      return { action: action, reasons: r.slice(0, lobby || hpLine ? 5 : 4), eclipse: ecl, traits: traits };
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

    // Unlock clock / early Hyperpop messaging
    if (!hasKobuko) {
      reasons.push("BUY every Ziggs");
      if (ziggsStars >= 2) {
        reasons.push("PUT one item on 2-star Ziggs — that unlocks Kobuko");
      } else {
        reasons.push("2-star Ziggs + one item unlocks Kobuko (Hyperpop chain starts when you field him)");
      }
    } else if (ecl === null || !stageGe(stage, "3-2")) {
      reasons.push("Field Kobuko with Ziggs to turn Hyperpop on, then unlock Lulu / Tristana / Teemo");
    }

    if (stageGe(stage, "3-2") && !stageGe(stage, "4-1")) {
      reasons.push("STRATEGY: Scout contested Hyperpop at 3-2 — if two others are already in, pivot to Jinx or Jhin");
    }
    if (stageGe(stage, "4-1") && ecl === true) {
      reasons.push("STRATEGY: Lock Hyperpop by 4-1 — craft remaining components; hold Teemo comps or strip via Hype removers later");
      reasons.push("STRATEGY: Augment when offered — prefer reroll.exe");
    }
    if (hyperN && hyperN.n >= 3 && hyperN.n < 5 && stageGe(stage, "4-1")) {
      // PROVISIONAL: PBE boards at 5 Hyperpop ~2.71 avg vs 3–4 at ~5.42 — refresh ~Dec 9
      reasons.push("STRATEGY: Need Hyperpop 5 (Teemo) — boards stuck at 3–4 Hyperpop placed much worse on PBE");
    }

    // Level 4 at 2-3
    if (level < 4) {
      if (stageGe(stage, "2-3") || allIn || bleed) {
        const cost4 = goldToBuyXp(xpToReach(level, st.xp, 4, !!st.cheapLevels));
        if (gold >= cost4 || bleed || allIn) {
          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 4, { spendAll: allIn || bleed }) || "BUY XP to level 4");
          return pack("LEVEL", reasons);
        }
        reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 4) || "BUY XP to level 4");
        return pack(noInterest ? "LEVEL" : "HOLD", reasons);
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
        return pack(noInterest ? "LEVEL" : "HOLD", reasons);
      }
      reasons.unshift(interestSave(gold));
      return pack("HOLD", reasons);
    }

    const miss = missing3(st.stars, set19HyperpopRerollStrategy.STAR3);
    // Stay 5 and roll above 50g until four Yordles are 3★ — do not level 6 while unfinished
    if (miss && level === 5) {
      const who = `${UNIT[miss].name  } 3`;
      const rollCut = allIn || noInterest ? 0 : late ? 30 : 50;
      const stay = "STAY at level 5. Hold XP until Ziggs, Kobuko, Lulu, and Tristana are 3-star";
      if (gold > rollCut || bleed || allIn) {
        reasons.unshift(stay);
        reasons.unshift(set19HyperpopRerollStrategy.rollUntilLine(who, rollCut, gold));
        return pack("ROLL", reasons);
      }
      reasons.unshift(stay);
      reasons.unshift(noInterest ? null : set19HyperpopRerollStrategy.saveLine(gold, rollCut || 50));
      return pack("HOLD", reasons);
    }
    if (miss && level > 5) {
      // Should not have leveled early — still roll for missing 3★
      const who = `${UNIT[miss].name  } 3`;
      const rollCut = allIn || noInterest ? 0 : late ? 30 : 50;
      reasons.unshift(`Do not push levels until ${  UNIT[miss].name  } is 3-star`);
      if (gold > rollCut || bleed || allIn) {
        reasons.unshift(set19HyperpopRerollStrategy.rollUntilLine(who, rollCut, gold));
        return pack("ROLL", reasons);
      }
      reasons.unshift(noInterest ? null : set19HyperpopRerollStrategy.saveLine(gold, rollCut || 50));
      return pack("HOLD", reasons);
    }

    // All STAR3 done — lv6 @ 4-1, lv7 @ 5-1; add Swain + Garen; push Teemo / Hyperpop 5
    if (!miss) {
      reasons.push("PLAY Swain and Garen (Frontman 2 is Kobuko + Swain). Unlock / buy Teemo for Hyperpop 5");
      if (level < 6) {
        if (stageGe(stage, "4-1") || allIn || bleed) {
          const cost6 = goldToBuyXp(xpToReach(level, st.xp, 6, !!st.cheapLevels));
          if (gold >= cost6 || bleed || allIn) {
            reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 6, { spendAll: allIn || bleed }) || "BUY XP to level 6");
            return pack("LEVEL", reasons);
          }
          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 6) || "BUY XP to level 6");
          return pack(noInterest ? "LEVEL" : "HOLD", reasons);
        }
        reasons.unshift(interestSave(gold));
        return pack("HOLD", reasons);
      }
      if (level < 7) {
        if (stageGe(stage, "5-1") || allIn || bleed) {
          const cost7 = goldToBuyXp(xpToReach(level, st.xp, 7, !!st.cheapLevels));
          if (gold >= cost7 || bleed || allIn) {
            reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 7, { spendAll: allIn || bleed }) || "BUY XP to level 7");
            return pack("LEVEL", reasons);
          }
          reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, 7) || "BUY XP to level 7");
          return pack(noInterest ? "LEVEL" : "HOLD", reasons);
        }
        reasons.unshift("Stabilize at 6 until 5-1, then level for Teemo / Frontman");
        reasons.unshift(interestSave(gold));
        return pack("HOLD", reasons);
      }
      if (level < 8 && (allIn || bleed || gold >= goldToBuyXp(xpToReach(level, st.xp, level + 1, !!st.cheapLevels)))) {
        reasons.unshift(set19HyperpopRerollStrategy.buyXpLine(st, level + 1, { spendAll: allIn || bleed }));
        return pack("LEVEL", reasons);
      }
      if (allIn && gold > 0) {
        reasons.unshift("ROLL. Spend all gold");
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
        if (!e || e.kind !== "comp") return;
        wornPool[u.id][e.id] = (wornPool[u.id][e.id] || 0) + 1;
        pool[e.id] = (pool[e.id] || 0) + 1;
      });
    });
    const prio = set19HyperpopRerollStrategy.ITEM_PRIO;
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
      if (!benchOnly && prefer && wornPool[prefer] && (wornPool[prefer][compId] || 0) > 0) {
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
      if (benchOnly && looseCount(compId) <= 0) return false;
      if ((pool[compId] || 0) <= 0 || looseCount(compId) <= 0) return false;
      pool[compId] -= 1;
      return null;
    }
    function give(uid: string, item: ItemDef, note: string, force?: boolean): boolean {
      if (!item || !UNIT[uid]) return false;
      if (!(st.stars[uid] > 0) && !force) return false;
      if (!set19HyperpopRerollStrategy.onSuggestedBoard(st, uid) && (st.stars[uid] || 0) > 0) return false;
      if (already(uid, item.id)) return false;
      if (!item.a || !item.b) return false;
      if (!canMake(pool, item.a, item.b)) return false;
      if (item.id === "tg") {
        if ((slots[uid] || 0) < 3) return false;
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
      const replaced = (srcA === uid ? 1 : 0) + (srcB === uid ? 1 : 0);
      const need = item.id === "tg" ? 3 : (replaced > 0 ? 0 : 1);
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
      if (srcA && srcA !== uid) slots[srcA] = (slots[srcA] || 0) + 1;
      if (srcB && srcB !== uid) slots[srcB] = (slots[srcB] || 0) + 1;
      if (item.id === "tg") slots[uid] = 0;
      else slots[uid] = (slots[uid] || 0) - (1 - replaced);
      builds.push({ unit: uid, unitName: UNIT[uid].name, have: (st.stars[uid] || 0) > 0, item: item, note: note, off: offId });
      return true;
    }
    function holdsOpen(id: string): boolean {
      return (st.stars[id] || 0) > 0 && set19HyperpopRerollStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0 && !holdsTg(st, id);
    }
    // Tactician items
    function tactHolder(): string | null {
      return prio.find((id) => (st.stars[id] || 0) > 0 && set19HyperpopRerollStrategy.onSuggestedBoard(st, id) && (slots[id] || 0) > 0) || null;
    }
    const boardFull = (st.placed || []).length >= boardCap(st);
    const wantSlot = boardFull || (st.placed || []).length >= Math.min(10, Math.max(3, num(st.level, 3)));
    const tactNote = wantSlot ? "+1 board slot (board at cap)" : "+1 board slot";
    [["tcrown", "spatula", "spatula"], ["tcape", "spatula", "pan"], ["tshield", "pan", "pan"]].forEach((row) => {
      if (!canMake(pool, row[1], row[2])) return;
      const th = tactHolder();
      if (th) give(th, ITEM[row[0]], tactNote);
    });
    // BiS first: Tristana → Kobuko → Teemo → Ziggs unlock craft
    prio.forEach((uid) => {
      const top = UNIT[uid].ranked[0];
      if (top && ITEM[top] && !ITEM[top].emblem) give(uid, ITEM[top], `${UNIT[uid].name  } #1`);
    });
    prio.forEach((uid) => {
      UNIT[uid].ranked.forEach((iid) => {
        if (!ITEM[iid] || ITEM[iid].emblem) return;
        give(uid, ITEM[iid], `${UNIT[uid].name  } #${  UNIT[uid].ranked.indexOf(iid) + 1}`);
      });
    });
    // Double Gargoyle for Kobuko when two vest+cloak crafts are available
    if ((st.stars.kobuko || 0) > 0 && holdsOpen("kobuko")) {
      const gargHeld = worn(st, "kobuko").filter((e) => e.kind === "item" && e.id === "gargoyle").length;
      const gargBuilt = builds.filter((b) => b.unit === "kobuko" && b.item.id === "gargoyle").length;
      if (gargHeld + gargBuilt < 2 && canMake(pool, "vest", "cloak")) {
        give("kobuko", ITEM.gargoyle, "Kobuko double Gargoyle");
      }
    }
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (let i = 0; i < prio.length; i++) {
        const uid = prio[i];
        if (!(st.stars[uid] > 0) || (slots[uid] || 0) <= 0) continue;
        for (let j = 0; j < UNIT[uid].ranked.length; j++) {
          const rid = UNIT[uid].ranked[j];
          if (!ITEM[rid] || ITEM[rid].emblem) continue;
          if (give(uid, ITEM[rid], `Leftover for ${  UNIT[uid].name}`)) { progressed = true; break; }
        }
        if (progressed) break;
      }
      if (progressed) continue;
      const preferTank = prio.find((id) => holdsOpen(id) && set19HyperpopRerollStrategy.TANK_IDS.indexOf(id) >= 0);
      const preferCarry = prio.find((id) => holdsOpen(id) && (set19HyperpopRerollStrategy.CARRY_IDS.indexOf(id) >= 0 || set19HyperpopRerollStrategy.EARLY_CARRY.indexOf(id) >= 0));
      const order = ITEMS.filter((it) => !it.emblem && it.role !== "SPECIAL");
      const destFor = function(it: ItemDef): string | null | undefined {
        return it.role === "TANK" ? (preferTank || preferCarry) : (preferCarry || preferTank);
      };
      for (let k = 0; k < order.length; k++) {
        const dest2 = destFor(order[k]);
        if (dest2 && give(dest2, order[k], `Pair leftover components — ${  order[k].short  } on ${  UNIT[dest2].name}`, true)) {
          progressed = true;
          break;
        }
      }
    }
    const places: PlaceRow[] = [];
    function addPlace(compId: string, unitId: string | null | undefined, why: string, lootIndex?: number): void {
      if (!compId || !unitId || !UNIT[unitId]) return;
      if (!(st.stars[unitId] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, unitId)) return;
      if ((slots[unitId] || 0) <= 0 || holdsTg(st, unitId)) return;
      if (worn(st, unitId).some((e) => e.kind === "comp" && e.id === compId)) return;
      if (places.some((p) => p.comp === compId)) return;
      const row: PlaceRow = { comp: compId, unit: unitId, why: why || "" };
      if (lootIndex != null) row.loot = lootIndex;
      places.push(row);
      slots[unitId] = (slots[unitId] || 0) - 1;
    }
    COMP8.concat(["spatula", "pan"]).forEach((c) => {
      if (!(pool[c] > 0)) return;
      addPlace(c, set19HyperpopRerollStrategy.bestHolder(c, st, null, slots), "");
    });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "comp") return;
      addPlace(eq.id, set19HyperpopRerollStrategy.bestHolder(eq.id, st, null, slots), "", i);
    });
    let pickLine: string | null = null;
    const leftoverIds = COMP8.filter((c) => pool[c] > 0);
    if (leftoverIds.length) {
      const picks: string[] = [];
      const addPick = function(id: string | null | undefined): void {
        if (!id || picks.length >= 3 || picks.indexOf(id) >= 0) return;
        picks.push(id);
      };
      prio.forEach((uid) => {
        UNIT[uid].ranked.forEach((iid) => {
          if (picks.length >= 3) return;
          const it = ITEM[iid];
          if (!it || it.emblem) return;
          if (worn(st, uid).some((e) => e.kind === "item" && e.id === iid)) return;
          leftoverIds.forEach((c) => {
            if (it.a !== c && it.b !== c) return;
            const other = it.a === c ? it.b : it.a;
            if (other !== c && (pool[other] || 0) > 0) return;
            if (other === c && (pool[c] || 0) >= 2) return;
            addPick(other);
          });
        });
      });
      const bits = leftoverIds.map((c) => {
        return `${pool[c]  }× ${  COMPS.find((x) => x.id === c).name}`;
      }).join(", ");
      const names = picks.map(compFull);
      const pickText = names.length === 0 ? ""
        : names.length === 1 ? ` Pick ${  names[0]}`
        : names.length === 2 ? ` Pick ${  names[0]  }, then ${  names[1]}`
        : ` Pick ${  names[0]  }, then ${  names[1]  }, then ${  names[2]}`;
      pickLine = `Need a second component to finish a pair from ${  bits  }.${  pickText}`;
    }
    return { builds: builds, places: places, pickLine: pickLine };
  }

  rankedWhy(uid: string, iid: string): string {
    const r = set19HyperpopRerollStrategy.itemRank(uid, iid);
    if (r >= 999 || !UNIT[uid]) return "";
    if (r === 0) return `BiS for ${  UNIT[uid].name}`;
    return `${UNIT[uid].name  } #${  r + 1}`;
  }
  placeCompWhy(compId: string, unitId: string, hint: string, st: CoachState): string {
    const h = String(hint || "").trim();
    if (h) return h;
    if (!unitId || !UNIT[unitId]) return "park until pair";
    if (unitId === "ziggs" && !(st.stars.kobuko > 0)) return "Kobuko unlock craft";
    const ranked = UNIT[unitId].ranked || [];
    for (let i = 0; i < ranked.length; i++) {
      const it = ITEM[ranked[i]];
      if (!it || it.emblem) continue;
      if (it.a !== compId && it.b !== compId) continue;
      if (worn(st, unitId).some((e) => e.kind === "item" && e.id === it.id)) continue;
      const label = it.short || it.name;
      if (i === 0) return `for BiS ${  label}`;
      return `for ${  label}`;
    }
    return "park until pair";
  }
  combineWhy(note: string | null | undefined, item: ItemDef | null | undefined, unitId: string | null | undefined): string {
    const n = String(note || "").trim();
    if (n) {
      const m = /^(.+) #(\d+)$/.exec(n);
      if (m) return m[2] === "1" ? `BiS for ${  m[1]}` : `${m[1]  } #${  m[2]}`;
      if (n.indexOf("Leftover for ") === 0) return `leftover for ${  n.slice(13)}`;
      if (n.indexOf("Pair leftover") === 0) return "craft ready";
      if (n.indexOf("double Gargoyle") >= 0) return "Kobuko double Gargoyle";
      if (n.length <= 40) return n;
    }
    if (item && unitId) {
      const r = set19HyperpopRerollStrategy.rankedWhy(unitId, item.id);
      if (r) return r;
    }
    return "";
  }
  placeItemWhy(it: ItemDef, dest: string | null, st: CoachState): string {
    if (!it || !dest || !UNIT[dest]) return "";
    const ranked = set19HyperpopRerollStrategy.rankedWhy(dest, it.id);
    if (ranked) return ranked;
    if (dest === "ziggs" && !(st.stars.kobuko > 0)) return "Kobuko unlock craft";
    if (it.id === "tg") return "empty carry for TG";
    if (it.role === "SPECIAL") return "+1 board slot";
    if (it.role === "TANK" && set19HyperpopRerollStrategy.TANK_IDS.indexOf(dest) >= 0) return "primary tank";
    if (it.role === "CARRY" && set19HyperpopRerollStrategy.CARRY_IDS.indexOf(dest) >= 0) return "free carry slot";
    return "free slot";
  }
  moveItemWhy(it: ItemDef, fromId: string, destId: string | null): string {
    if (!it) return "";
    if (!destId) return "wrong holder";
    const ranked = set19HyperpopRerollStrategy.rankedWhy(destId, it.id);
    if (ranked) return ranked;
    if (it.role === "TANK" && set19HyperpopRerollStrategy.CARRY_IDS.indexOf(fromId) >= 0) return "tank item off carry";
    if (it.role === "CARRY" && set19HyperpopRerollStrategy.TANK_IDS.indexOf(fromId) >= 0) return "carry item off tank";
    return "better holder";
  }
  swapOffClause(st: CoachState, uid: string, offId: string, eclipse: EclipsePlan): string {
    const it = ITEM[offId];
    const name = it ? it.name : offId;
    const dest = set19HyperpopRerollStrategy.relocateDest(st, it, uid, eclipse, {});
    if (dest) return `SWAP ${  name  } off ${  UNIT[uid].name  } onto ${  UNIT[dest].name}`;
    return `SWAP ${  name  } off ${  UNIT[uid].name  } to the bench`;
  }

  itemNotes(st: CoachState): CoachNote[] {
    const notes: CoachNote[] = [];
    const eclipse = eclOf(st);
    const claimed: ClaimMap = {};
    function claim(id: string | null | undefined): void {
      if (id) claimed[id] = true;
    }
    activeUnits().forEach((u) => {
      if (!(st.stars[u.id] > 0)) return;
      worn(st, u.id).forEach((e) => {
        if (e.kind !== "item" || !ITEM[e.id]) return;
        const it = ITEM[e.id];
        if (it.emblem || it.role === "SPECIAL") return;
        const dest = set19HyperpopRerollStrategy.itemDest(it, u.id, st, eclipse, claimed);
        if (!dest || dest === u.id) return;
        // Prefer moving carry loot onto Tristana/Teemo; tank loot onto Kobuko
        const betterRank = set19HyperpopRerollStrategy.itemRank(dest, it.id) < set19HyperpopRerollStrategy.itemRank(u.id, it.id);
        const wrongRole = (it.role === "CARRY" && set19HyperpopRerollStrategy.TANK_IDS.indexOf(u.id) >= 0)
          || (it.role === "TANK" && set19HyperpopRerollStrategy.CARRY_IDS.indexOf(u.id) >= 0);
        if (!betterRank && !wrongRole && UNIT[u.id].ranked.indexOf(it.id) >= 0) return;
        const why = set19HyperpopRerollStrategy.moveItemWhy(it, u.id, dest);
        const off = set19HyperpopRerollStrategy.upgradeOff(st, dest, it.id);
        if (freeSlots(st, dest) <= 0 || holdsTg(st, dest)) {
          if (!off) return;
          notes.push({
            text: `${set19HyperpopRerollStrategy.swapOffClause(st, dest, off, eclipse)  }. MOVE ${  it.name  } off ${  u.name  } onto ${  UNIT[dest].name}`,
            why: why,
            move: { kind: "steps", steps: [
              { kind: "item", from: dest, to: set19HyperpopRerollStrategy.relocateDest(st, ITEM[off], dest, eclipse, claimed), item: off },
              { kind: "item", from: u.id, to: dest, item: it.id }
            ] }
          });
        } else {
          notes.push({
            text: `MOVE ${  it.name  } off ${  u.name  } onto ${  UNIT[dest].name}`,
            why: why,
            move: { kind: "item", from: u.id, to: dest, item: it.id }
          });
        }
        claim(dest);
      });
    });
    // STRATEGY: Teemo item handoff via Hype removers
    if ((st.stars.teemo || 0) > 0 && (st.stars.tristana || 0) > 0) {
      const teemoComps = ["morello", "shojin", "void"];
      const onTrist = worn(st, "tristana").filter((e) => e.kind === "item" && teemoComps.indexOf(e.id) >= 0);
      if (onTrist.length && freeSlots(st, "teemo") > 0) {
        notes.push({
          text: "STRATEGY: Move Teemo BiS off Tristana with Hype Item Removers (450 Hype) when Teemo is ready",
          why: "Teemo second carry"
        });
      }
    }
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
      if (raw && typeof raw === "object") return String(raw.text || "");
      return String(raw || "");
    }
    function noteMove(raw: CoachNote | null | undefined): MoveAction | null {
      return raw && typeof raw === "object" && raw.move ? raw.move : null;
    }
    function noteWhy(raw: CoachNote | null | undefined): string {
      return raw && typeof raw === "object" && raw.why ? String(raw.why).trim() : "";
    }
    function classify(text: string, craft: number | null | undefined, place: PlaceAction | null | undefined): string {
      const t = String(text || "").replace(/^\s+/, "");
      if (/Under \d+ HP|spend everything|spend to stabilize/i.test(t)) return "hp";
      if (/^BENCH\b/.test(t) || /^MOVE .+ to (the )?(front|back) row/.test(t)
        || /^MOVE .+ to row \d/.test(t)) return "board";
      if (/^MOVE .+ off .+ onto /.test(t) || /^MOVE .+ off .+ to the bench/.test(t)
        || /^SWAP .+ off /.test(t) || /^REMOVE /.test(t)) return "items";
      if (craft != null || place || /^COMBINE\b/.test(t) || /^PLACE\b/.test(t)) return "craft";
      if (/^BUILD\b/.test(t) || /^STRATEGY:/i.test(t)) return "later";
      if (/^(ROLL|BUY XP|LEVEL|SAVE|HOLD)\b/.test(t) || /^STAY\b/.test(t) || /^BUY every/i.test(t)
        || /^PUT one item/i.test(t) || /^2-star Ziggs/i.test(t) || /^Field Kobuko/i.test(t)
        || /^PLAY Swain/i.test(t) || /^Do not push/i.test(t) || /^Stabilize at/i.test(t)
        || /^Play the board/i.test(t)) return "econ";
      return "later";
    }
    function add(text: string | null | undefined, craft?: number | null, place?: PlaceAction | null, move?: MoveAction | null, why?: string | null): void {
      const k = String(text || "").trim().replace(/\s+/g, " ").toLowerCase();
      if (!k || seen[k]) return;
      seen[k] = true;
      const whyText = why ? String(why).trim() : "";
      const row = {
        text: text,
        craft: craft == null ? null : craft,
        place: place || null,
        move: move || null,
        why: whyText || null
      };
      buckets[classify(text, craft, place)].push(row);
    }
    function craftText(b: BuildRow): string {
      const swap = b.off ? set19HyperpopRerollStrategy.swapOffClause(st, b.unit, b.off, focus.eclipse) : null;
      return craftLine(b.item, b.unitName, swap);
    }
    const reservedGear = sanitizeGear(st.gear);
    function reserveSlot(unitId: string, eq: Equip | null | undefined): void {
      const row = reservedGear[unitId];
      if (!row || !eq) return;
      if (eq.id === "tg") {
        reservedGear[unitId] = [{ kind: "item", id: "tg" }, null, null];
        return;
      }
      const empty = row.indexOf(null);
      if (empty >= 0) row[empty] = eq;
    }
    (built.builds || []).forEach((b, i) => {
      if (!b.have || !set19HyperpopRerollStrategy.onSuggestedBoard(st, b.unit)) return;
      add(craftText(b), i, null, null, set19HyperpopRerollStrategy.combineWhy(b.note, b.item, b.unit));
      if (!b.off && b.item) reserveSlot(b.unit, { kind: "item", id: b.item.id });
    });
    (built.places || []).forEach((p) => {
      if (!p.unit || !(st.stars[p.unit] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, p.unit) || holdsTg(st, p.unit) || freeSlots(st, p.unit) <= 0) return;
      const full = compFull(p.comp);
      const fromBench = (st.comps[p.comp] || 0) > 0;
      const fromLoot = p.loot != null;
      const canClick = (fromBench || fromLoot) && freeSlots(st, p.unit) > 0;
      const place = !canClick ? null
        : (fromLoot ? { loot: p.loot, unit: p.unit } : { comp: p.comp, unit: p.unit });
      if (worn(st, p.unit).some((e) => e.kind === "comp" && e.id === p.comp)) return;
      add(`PLACE ${  full  } on ${  UNIT[p.unit].name}`, null, place, null, set19HyperpopRerollStrategy.placeCompWhy(p.comp, p.unit, p.why, st));
      reserveSlot(p.unit, { kind: "comp", id: p.comp });
    });
    const virt = Object.assign({}, st, { gear: reservedGear });
    sanitizeLoot(st.loot).forEach((eq, i) => {
      if (!eq || eq.kind !== "item") return;
      const it = ITEM[eq.id];
      if (!it) return;
      const dest = set19HyperpopRerollStrategy.itemDest(it, null, virt, focus.eclipse, {});
      if (!dest || !(st.stars[dest] > 0) || !set19HyperpopRerollStrategy.onSuggestedBoard(st, dest)) return;
      if (holdsTg(virt, dest)) return;
      if (it.id === "tg" ? freeSlots(virt, dest) < 3 : freeSlots(virt, dest) <= 0) return;
      add(`PLACE ${  it.name  } on ${  UNIT[dest].name}`, null, { loot: i, unit: dest }, null, set19HyperpopRerollStrategy.placeItemWhy(it, dest, st));
      reserveSlot(dest, { kind: "item", id: it.id });
    });
    if (built.pickLine) add(built.pickLine, null);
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
